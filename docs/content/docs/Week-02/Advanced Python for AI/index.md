---
title: "Advanced Python for AI"
description: "Master OOP, dataclasses, iterators, generators, decorators, async programming, and typing patterns used across modern AI frameworks."
weight: 20
toc: true
---

## The Big Picture First

The previous page covered Python's basic building blocks: the vocabulary and grammar for writing working code. This page covers the features that show up constantly as soon as you open **real-world AI code**: the SDKs for LLM providers, web frameworks like FastAPI, agent frameworks (Week 8), and ML libraries.

You don't need these features to write a small script. You **do** need them to read and work with production code, because the libraries you'll use every day are built from them.

A helpful analogy: the basics are like knowing how to use a hammer, saw, and drill. This page is the set of **power tools and workshop habits**: jigs that make repeated work automatic (decorators), conveyor belts that hand you one piece at a time (generators), and safety switches that always turn the machine off (context managers).

| Feature | Problem it solves | Where you'll see it in AI code |
|---|---|---|
| **Classes (OOP)** | Bundle data and behavior together | SDK clients, agents, models |
| **Dataclasses** | Simple data containers without boilerplate | Configs, retrieved document chunks |
| **Generators** | Process huge or endless data one item at a time | Streaming LLM responses, large datasets |
| **Decorators** | Add behavior (retry, logging, caching) without editing a function | FastAPI routes, `@tool`, `@lru_cache` |
| **Context managers** | Guarantee cleanup, even after errors | Files, DB connections, HTTP clients, traces |
| **`asyncio`, `async`/`await`** | Do many slow network calls at the same time | API servers, parallel LLM calls |
| **Pydantic** | Validate data from the outside world | FastAPI, structured LLM outputs |

---

## 1. Object-Oriented Programming

**Object-oriented programming (OOP)** organizes code around **objects**: bundles of data plus the functions that work on that data.

- A **class** is a blueprint ("what is a chatbot agent, and what can it do?").
- An **object** (or **instance**) is one concrete thing built from the blueprint ("the support bot", "the coding bot").
- **Attributes** are an object's data. **Methods** are its functions.

```python
class Agent:
    def __init__(self, name: str, model: str):
        # __init__ runs when you create an object; "self" means "this particular object"
        self.name = name              # attribute
        self.model = model            # attribute
        self.history: list[str] = []  # each agent gets its own conversation memory

    def send_message(self, text: str) -> str:   # method
        self.history.append(text)
        return f"[{self.name} using {self.model}] received: {text}"

support_bot = Agent("SupportBot", "gpt-5-mini")
coding_bot = Agent("CodeBot", "claude-sonnet")

print(support_bot.send_message("My order is late"))
print(len(support_bot.history), len(coding_bot.history))   # 1 0  (separate memories)
```

### Inheritance

**Inheritance** creates a specialized class that gets everything from a parent class and adds or changes some behavior:

```python
class CodingAgent(Agent):                 # CodingAgent "is an" Agent
    def __init__(self, name: str, model: str, language: str):
        super().__init__(name, model)     # run the parent's setup first
        self.language = language

    def run_code(self, code: str) -> str: # a new ability only this class has
        return f"Running {self.language} code: {code!r}"

bot = CodingAgent("CodeBot", "claude-sonnet", "python")
bot.send_message("Write a function")      # inherited from Agent
bot.run_code("print('hi')")               # its own method
```

You already use classes constantly, even if you didn't notice: `client = OpenAI()` creates an object, and `client.chat.completions.create(...)` calls a method on it.

> **Don't overdo inheritance.** Deep chains (A → B → C → D) become hard to follow. Many experienced developers prefer **composition**: an object that *has* other objects (an `Agent` that has a `Memory` and a list of `Tool`s) rather than one that *is* a deeply inherited type.

### What is `self`, really?

`self` confuses nearly everyone at first. Here's the trick: these two lines do the same thing.

```python
support_bot.send_message("Hello")
Agent.send_message(support_bot, "Hello")
```

The class holds **one** copy of the function `send_message`. When you call it through an object, Python passes that object in as the first argument, and by habit we call it `self`. So `self.history` means "the history of whichever agent this call is about".

### Composition in practice

The note above recommends objects that **have** other objects. Here's what that looks like:

```python
class Memory:
    def __init__(self, limit: int = 3):
        self.limit = limit
        self.items: list[str] = []

    def add(self, text: str) -> None:
        self.items = (self.items + [text])[-self.limit:]   # keep only the newest

class SupportAgent:
    def __init__(self, memory: Memory):
        self.memory = memory                               # "has a" memory

    def send_message(self, text: str) -> int:
        self.memory.add(text)
        return len(self.memory.items)

bot = SupportAgent(memory=Memory(limit=2))
for text in ("Hi", "My order is late", "Order 48213"):
    bot.send_message(text)
print(bot.memory.items)    # ['My order is late', 'Order 48213']
```

Why is this better than inheriting? You can swap the parts. In production, you pass a memory that saves to a database. In a test, you pass a tiny fake one. `SupportAgent` doesn't change at all. This is the pattern behind most agent frameworks in Week 8.

---

## 2. Dataclasses

Many classes exist only to **hold data**. Writing `__init__`, a readable printout, and comparison methods by hand for each one is repetitive. The `@dataclass` decorator generates all of that from a simple list of fields:

```python
from dataclasses import dataclass, field

@dataclass
class DocumentChunk:
    text: str
    source: str
    score: float = 0.0                                   # default value
    metadata: dict = field(default_factory=dict)         # a fresh dict for each object

chunk = DocumentChunk(text="Pods are the smallest unit...", source="k8s.md", score=0.91)
print(chunk)
# DocumentChunk(text='Pods are the smallest unit...', source='k8s.md', score=0.91, metadata={})

print(chunk == DocumentChunk("Pods are the smallest unit...", "k8s.md", 0.91))   # True
```

Without `@dataclass`, you'd write the `__init__`, `__repr__` (the printout), and `__eq__` (the comparison) yourself.

Useful options:

```python
@dataclass(frozen=True)       # frozen: fields can't be changed after creation (safer for configs)
class ModelConfig:
    name: str
    temperature: float = 0.7
    max_tokens: int = 500
```

> **Dataclass or Pydantic?** A dataclass **doesn't check** types: `DocumentChunk(text=123, source=None)` is accepted without complaint. Use dataclasses for data **you** create inside your program. Use **Pydantic** (section 8) for data coming **from outside**: users, APIs, files, and LLM outputs.

### Why `field(default_factory=dict)`?

That strange-looking line avoids one of Python's most famous traps. Watch what happens with a plain function:

```python
def add_tag(tag, tags=[]):      # the same list is reused on every call!
    tags.append(tag)
    return tags

print(add_tag("urgent"))        # ['urgent']
print(add_tag("billing"))       # ['urgent', 'billing']   <- surprise
```

The default value is created **once**, when Python reads the function, and then shared by every call. In a dataclass, this would mean that all your document chunks share one `metadata` dictionary: change one, and you've changed them all. Python protects you here and refuses `metadata: dict = {}` with an error. `default_factory=dict` means "call `dict()` to make a fresh one each time".

For ordinary functions, use `None` instead:

```python
def add_tag(tag, tags=None):
    tags = [] if tags is None else tags
    tags.append(tag)
    return tags
```

### Changing a frozen object

You can't edit a frozen dataclass, and that's the point: a config that changes halfway through a run is very hard to debug. To get a variation, make a changed copy:

```python
from dataclasses import replace

base = ModelConfig("gpt-5-mini")
creative = replace(base, temperature=1.0)
print(base.temperature, creative.temperature)    # 0.7 1.0
```

---

## 3. Iterators & Generators

Imagine a 50 GB file of training examples. Loading it all into memory at once would crash most machines. You need to process it **one piece at a time**.

An **iterator** is anything that hands out items one by one. Every `for` loop uses one behind the scenes: lists, files, and dictionaries are all iterable.

A **generator** is the easiest way to make your own iterator. It looks like a function, but uses `yield` instead of `return`. Each `yield` hands out one value and **pauses** the function until the next value is requested:

```python
def read_lines(path: str):
    with open(path) as f:
        for line in f:           # files are read lazily, line by line
            yield line.strip()   # hand out one line, then pause here

for line in read_lines("huge_dataset.jsonl"):
    process(line)                # only ONE line is in memory at a time
```

Compare the memory use:

```python
squares_list = [n * n for n in range(10_000_000)]   # builds all 10 million values now (~hundreds of MB)
squares_gen  = (n * n for n in range(10_000_000))   # parentheses: a generator, computes values on demand (tiny)

print(sum(squares_gen))                              # works the same in a loop or sum()
```

Generators can be chained into pipelines, where each step processes one item and passes it on:

```python
def batched(items, size: int):
    """Group items into lists of `size`, e.g. to send 100 texts per API call."""
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch           # don't forget the last, partial batch

for batch in batched(read_lines("huge_dataset.jsonl"), 100):
    embed_texts(batch)        # e.g. create embeddings 100 at a time
```

(Python 3.12 added `itertools.batched`, which does the same job but gives you tuples instead of lists.)

The most visible use in AI: **streaming responses**. When an LLM shows text word by word, the SDK gives you an iterator of chunks, and you loop over it as pieces arrive. You'll see this on the GenAI page and again in Week 6.

> **One catch:** a generator can be used only **once**. After you loop through it, it's empty. If you need the values again, create a new generator or store them in a list.

### Watching a generator pause

The word "pauses" is easier to believe when you see it. `next()` asks a generator for one value:

```python
def countdown():
    print("starting")
    yield 2
    print("back again")
    yield 1
    print("done")

steps = countdown()      # nothing is printed yet!
print(next(steps))       # starting, then 2
print(next(steps))       # back again, then 1
```

Calling `countdown()` runs **none** of the code inside it. It only gives you a generator object. Each `next()` runs up to the following `yield`, hands over the value, and freezes there, with all its variables remembered. A `for` loop simply calls `next()` for you until there's nothing left.

That explains a common surprise: an error inside a generator appears when you **loop** over it, not where you created it.

### Which one should I use?

| Situation | Use |
|---|---|
| A few thousand items, used several times | A list. Simple, and you can look inside it |
| A huge file, or an endless stream | A generator |
| You need the length, or item number 500 | A list |
| You'll probably stop early ("find the first match") | A generator: it never does the rest of the work |

---

## 4. Decorators

A **decorator** wraps a function to add behavior **before or after** it runs, without changing the function's own code. You apply one with `@name` on the line above the function.

First, the key idea that makes decorators possible: in Python, functions are values. You can pass a function to another function, and return a new function.

Here's a decorator that times any function:

```python
import time
from functools import wraps

def timed(func):
    @wraps(func)                          # keeps the original name and docstring
    def wrapper(*args, **kwargs):         # *args, **kwargs: accept any arguments
        start = time.perf_counter()
        result = func(*args, **kwargs)    # call the original function
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.3f}s")
        return result
    return wrapper

@timed                     # same as writing: summarize = timed(summarize)
def summarize(text: str) -> str:
    time.sleep(0.5)        # pretend this is a slow LLM call
    return text[:20]

summarize("A long document about Kubernetes...")   # prints: summarize took 0.501s
```

A more realistic example is **retrying** a flaky API call:

```python
import random

def retry(times: int = 3, delay: float = 1.0):
    """A decorator *factory*: takes settings and returns the actual decorator."""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except ConnectionError as e:
                    if attempt == times:
                        raise                       # give up: re-raise the last error
                    print(f"Attempt {attempt} failed ({e}); retrying in {delay}s")
                    time.sleep(delay)
        return wrapper
    return decorator

@retry(times=3, delay=0.5)
def call_model(prompt: str) -> str:
    if random.random() < 0.5:
        raise ConnectionError("network blip")
    return "answer"
```

You'll mostly **use** decorators written by others:

| Decorator | From | What it adds |
|---|---|---|
| `@app.get("/health")` | FastAPI | Registers the function as a web endpoint |
| `@functools.lru_cache` | Standard library | Caches results for repeated inputs |
| `@pytest.fixture` | pytest | Provides reusable test setup |
| `@dataclass` | Standard library | Generates class boilerplate |
| `@tool` | Agent frameworks (Week 8) | Turns a function into a tool an LLM can call |
| `@ray.remote` | Ray (Week 13) | Runs a function on a distributed cluster |

### Following one call through a decorator

Decorators feel like magic until you follow a single call. When Python reads this:

```python
@timed
def summarize(text): ...
```

it does three things:

1. It creates your original `summarize` function.
2. It calls `timed(summarize)`, which builds and returns `wrapper`.
3. It gives the name `summarize` to `wrapper`.

From then on, when you call `summarize("...")`, you're really calling `wrapper`. It notes the time, calls your original function, notes the time again, prints the difference, and hands back the result. Your function never knows.

Two lines cause most of the bugs in home-made decorators:

- **Forgetting `return result`.** The function runs, but every caller gets `None`.
- **Forgetting `@wraps(func)`.** Everything works, but every function now says its name is "wrapper". That ruins error messages, and it can break frameworks that read the name and docstring, such as agent tools.

### What should you retry?

The `retry` example catches only `ConnectionError`, and that's deliberate. Retrying helps when the problem is **temporary**: a network blip, a busy server, a rate limit. It doesn't help when your API key is wrong or the prompt is too long. The same request will fail the same way, three times as slowly.

Waiting a fixed half second has a weakness too. If a thousand programs fail together, they all come back together and knock the server over again. So real code waits longer each time and adds a little randomness: about 1 second, then 2, then 4. That's called **exponential backoff with jitter**, and it returns in Week 6.

---

## 5. Context Managers

Many resources must be **cleaned up** after use: files must be closed, database connections returned, locks released, temporary GPU memory freed. The danger is that an error happens halfway through and the cleanup line never runs.

A **context manager**, used with the `with` keyword, guarantees the cleanup happens, whether the block succeeds or fails:

```python
# ❌ Without a context manager: if json.load() fails, f.close() never runs
f = open("config.json")
data = json.load(f)
f.close()

# ✅ With a context manager: the file is closed no matter what
with open("config.json") as f:
    data = json.load(f)
# f is closed here, even if json.load() raised an error
```

It's the same idea as `try` / `finally` from the previous page, packaged so you can't forget it.

You can write your own with `contextlib.contextmanager`. Code before `yield` is the setup; code after it is the cleanup:

```python
import time
from contextlib import contextmanager

@contextmanager
def timer(label: str):
    start = time.perf_counter()
    try:
        yield                                    # the body of the "with" block runs here
    finally:
        print(f"{label}: {time.perf_counter() - start:.2f}s")   # always runs

with timer("embedding batch"):
    embed_texts(batch)
```

Where you'll meet them in AI code:

```python
with httpx.Client(timeout=30) as client:          # reuses connections, closes them at the end
    r = client.get("https://api.example.com/health")

with torch.no_grad():                              # PyTorch: turn off gradient tracking during inference
    predictions = model(inputs)

with mlflow.start_run():                           # MLflow (Week 3): start and properly end a tracking run
    mlflow.log_metric("accuracy", 0.94)

with tracer.start_as_current_span("llm-call"):     # OpenTelemetry (Week 1): time one step in a trace
    answer = call_model(prompt)
```

### What happens when something breaks inside

Here's the order of events, with and without an error. Run it once and the whole idea becomes clear:

```python
@contextmanager
def connection():
    print("1. open")
    try:
        yield "db"
    finally:
        print("3. close")

try:
    with connection() as db:
        print("2. using", db)
        raise RuntimeError("query failed")
except RuntimeError as e:
    print("4. handled:", e)
# 1. open
# 2. using db
# 3. close
# 4. handled: query failed
```

"Close" is printed **before** the error reaches your `except`. The door is shut on the way out, even when you leave in a panic.

If you forget the `try` / `finally` inside your own context manager, the cleanup is skipped exactly when you need it most. That's the mistake to look for in code reviews.

### Why this matters more on a server

A script that forgets to close a file gets away with it, because everything is cleaned up when the script ends. A server runs for weeks. If each request leaks one database connection, and the database allows 100, then request number 101 hangs, and your app is "mysteriously" down at 3 a.m. Resource leaks like this are easy to prevent with `with`, and miserable to find later.

---

## 6. Async Python (`asyncio`)

Most AI applications spend their time **waiting**: for an LLM to reply, for a database, for another API. While waiting, the CPU is idle.

**`asyncio`** lets one Python program **start many waiting tasks at once** and switch between them, instead of finishing each one before starting the next.

A helpful analogy: a waiter in a restaurant. A **synchronous** waiter takes table 1's order, walks to the kitchen, **stands there** until the food is ready, serves it, and only then goes to table 2. An **asynchronous** waiter takes table 1's order, hands it to the kitchen, takes table 2's order while the first meal cooks, and serves each dish when it's ready. Same waiter, far more tables served.

```text
Sequential (3 LLM calls × 2s each):
call 1 ██████
call 2       ██████
call 3             ██████          total ≈ 6s

Concurrent with asyncio:
call 1 ██████
call 2 ██████
call 3 ██████                      total ≈ 2s
```

Important limits on what async helps with:

| Workload | Does asyncio help? | Why |
|---|---|---|
| **I/O-bound**: API calls, database queries, downloads | ✅ Yes, a lot | The program mostly waits on the network |
| **CPU-bound**: training a model, heavy number crunching | ❌ No | The CPU is busy the whole time; use multiple processes or a GPU instead |

Concurrency is not the same as parallelism: async runs on **one thread**, switching between tasks whenever one of them is waiting. That's exactly what network-heavy AI apps need.

### What's going on behind the scenes

There's a manager inside your program called the **event loop**. It keeps a list of tasks and does something very simple, forever:

1. Pick a task that's ready, and run it.
2. When that task says "I'm waiting for the network" (`await`), put it aside.
3. Pick the next ready task.
4. When the network answers, mark the waiting task as ready again.

Nothing here is truly simultaneous. One pair of hands moves quickly between jobs, and that works because each job is mostly waiting. An LLM call might take 3 seconds, but your program works for only a few milliseconds of that: sending the request and reading the answer.

This also explains the most painful async bug. If one task does heavy calculation for 5 seconds, or calls something slow that can't pause, the manager is stuck with it, and **every** user waits. In the restaurant, one customer has grabbed the waiter's arm and won't let go.

### When you can skip async

You don't have to use it everywhere. A script that makes one call, a notebook, or a nightly job that isn't in a hurry is easier to write and debug in plain Python. Async pays off when you have **many waits at the same time**: a web server with many users, or one program that needs 500 LLM answers today.

---

## 7. `async` / `await`

`async` and `await` are the keywords you use to write `asyncio` code.

- `async def` defines a **coroutine**: a function that can pause partway through and resume later.
- `await` marks the point where it pauses ("wait for this slow thing; meanwhile, let other tasks run").
- `asyncio.gather(...)` runs several coroutines concurrently and collects their results.
- `asyncio.run(...)` starts everything from normal (non-async) code.

```python
import asyncio
import time

async def call_model(prompt: str) -> str:
    await asyncio.sleep(2)            # stands in for a 2-second network call
    return f"answer to {prompt!r}"

async def main():
    start = time.perf_counter()
    answers = await asyncio.gather(   # all three run at the same time
        call_model("What is Docker?"),
        call_model("What is Kubernetes?"),
        call_model("What is Terraform?"),
    )
    print(answers)
    print(f"Took {time.perf_counter() - start:.1f}s")   # ~2.0s, not 6.0s

asyncio.run(main())
```

Rules beginners trip over:

| Mistake | What happens | Fix |
|---|---|---|
| Calling `call_model("x")` without `await` | You get a coroutine object, not the result (and a warning) | `await call_model("x")` |
| Using `await` in a normal `def` | `SyntaxError` | Make the function `async def` |
| `time.sleep()` or `requests.get()` inside async code | **Blocks** every task, so nothing runs concurrently | Use `await asyncio.sleep()` and async libraries like `httpx.AsyncClient` |
| Launching 10,000 calls at once | You hit the API's rate limits | Limit concurrency with `asyncio.Semaphore` |

Limiting how many calls run at once:

```python
semaphore = asyncio.Semaphore(5)          # at most 5 calls in flight

async def limited_call(prompt: str) -> str:
    async with semaphore:                 # an async context manager
        return await call_model(prompt)

async def main():
    prompts = [f"question {i}" for i in range(50)]
    answers = await asyncio.gather(*(limited_call(p) for p in prompts))
```

Web frameworks like FastAPI, most LLM SDKs (`AsyncOpenAI`, `AsyncAnthropic`), and agent frameworks all support async, so this pattern appears again on the GenAI page and throughout the rest of the course.

### When one of fifty calls fails

By default, `gather` raises the first error it sees, and you lose sight of the other 49 answers. For batch work, you usually want to keep the good ones:

```python
async def flaky(n: int) -> str:
    await asyncio.sleep(0.01)
    if n == 2:
        raise ConnectionError("network blip")
    return f"answer {n}"

async def main():
    results = await asyncio.gather(*(flaky(n) for n in range(4)), return_exceptions=True)
    good = [r for r in results if not isinstance(r, Exception)]
    failed = [i for i, r in enumerate(results) if isinstance(r, Exception)]
    print(good, "| try again:", failed)

asyncio.run(main())
# ['answer 0', 'answer 1', 'answer 3'] | try again: [2]
```

With `return_exceptions=True`, errors come back as ordinary items in the list, in their original places. So you know exactly which questions to send again.

### Always set a time limit

Sometimes a call doesn't fail. It just never comes back. Without a limit, your user stares at a spinner forever:

```python
async def main():
    try:
        async with asyncio.timeout(0.05):
            await asyncio.sleep(10)          # a call that hangs
    except TimeoutError:
        print("Sorry, that took too long. Please try again.")

asyncio.run(main())
```

(`asyncio.timeout` needs Python 3.11 or newer. On older versions, use `asyncio.wait_for`.)

A good rule for anything that crosses a network: give it a **time limit**, a **limited number of retries**, and a **plan B** for when both run out.

---

## 8. Pydantic & Data Validation

Data coming from **outside** your program can't be trusted to have the right shape: a user's form input, a JSON request body, a config file, or an LLM's response. A field you expect to be a number arrives as text; a required field is missing.

**Pydantic** lets you describe the expected shape with a class and type hints. When data comes in, it **validates** it, converts it where sensible, and raises a clear error if it doesn't fit:

```python
from pydantic import BaseModel, Field, ValidationError

class ChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=4000)
    model: str = "gpt-5-mini"
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)   # ge/le: >= and <=
    max_tokens: int = 500

# Valid data (note: "0.2" as text is converted to the float 0.2)
req = ChatRequest(prompt="Explain RAG", temperature="0.2")
print(req.temperature)          # 0.2
print(req.model_dump())         # back to a plain dict

# Invalid data: a clear error listing every problem
try:
    ChatRequest(prompt="", temperature=5)
except ValidationError as e:
    print(e)
    # 2 validation errors for ChatRequest
    # prompt
    #   String should have at least 1 character ...
    # temperature
    #   Input should be less than or equal to 2 ...
```

Parsing JSON straight into a model, and custom rules:

```python
from pydantic import field_validator

class Ticket(BaseModel):
    title: str
    priority: str
    tags: list[str] = []

    @field_validator("priority")
    @classmethod
    def check_priority(cls, value: str) -> str:
        value = value.lower()
        if value not in {"low", "medium", "high"}:
            raise ValueError("priority must be low, medium or high")
        return value

ticket = Ticket.model_validate_json('{"title": "GPU node down", "priority": "HIGH"}')
print(ticket.priority)   # "high"
```

Why Pydantic matters so much for AI engineering:

- **FastAPI** uses Pydantic models to validate every request automatically (the GenAI page).
- **Structured LLM output**: you describe the JSON you want as a Pydantic model, ask the LLM for it, and validate the response before trusting it (the GenAI page and Week 6).
- **Settings**: `pydantic-settings` loads and validates configuration from environment variables.
- **Agent frameworks** (Week 8) use Pydantic to define tool inputs.

> **Version note:** this page uses **Pydantic v2** (`model_dump`, `model_validate_json`, `field_validator`). Older tutorials use v1 names like `.dict()`, `parse_raw()` and `@validator`; those are deprecated.

### Pydantic as the guard at the door

Here's the situation where you'll use it most. You ask an LLM for JSON, and it returns something **almost** right:

```python
replies = [
    '{"title": "GPU node down", "priority": "high"}',
    '{"title": "Login slow", "priority": "super urgent"}',
    'Sure! Here is your ticket: {"title": "..."}',
]
for reply in replies:
    try:
        print("ok:", Ticket.model_validate_json(reply))
    except ValidationError as e:
        print("rejected:", e.errors()[0]["msg"])
# ok: title='GPU node down' priority='high' tags=[]
# rejected: Value error, priority must be low, medium or high
# rejected: Invalid JSON: expected value at line 1 column 1
```

Without validation, "super urgent" would travel into your database and surface as a strange bug three systems later. With it, the problem is caught at the door, with a message that says what's wrong.

That message has a second use. Send it **back to the model**: "Your answer was rejected: priority must be low, medium or high. Please correct it." Models are good at fixing a clear, specific mistake, so one retry often solves it. Limit it to two or three attempts, and then hand the case to a person.

### How strict should you be?

Pydantic converts sensible values, such as the text `"0.2"` into the number 0.2. That's handy for web forms. Two settings let you tighten things up when a silent conversion would be dangerous:

| Setting | Effect |
|---|---|
| `Field(strict=True)` | No conversion: the text `"5"` is refused where a number is expected |
| `model_config = ConfigDict(extra="forbid")` | Refuse fields you didn't ask for, such as a misspelled `temprature` |

The second one catches a nasty kind of bug. By default, unknown fields are ignored, so a typo in a config file means your setting quietly does nothing.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Classes (OOP)** | Blueprints that bundle data (attributes) and behavior (methods) |
| **Dataclasses** | Data-holding classes without boilerplate (no validation) |
| **Generators** | `yield` values one at a time; tiny memory, perfect for streams |
| **Decorators** | `@wrap` functions with retry, timing, caching, or routing |
| **Context managers** | `with` blocks that always clean up |
| **asyncio** | One program, many waiting network calls at once |
| **async / await** | The syntax: `async def`, `await`, `asyncio.gather` |
| **Pydantic** | Validate and convert untrusted data with type hints |

Many of these appear together in a single small piece of real code:

```python
import asyncio
from pydantic import BaseModel

class Answer(BaseModel):                        # Pydantic: validated output
    question: str
    text: str

@timed                                          # decorator from section 4 (works on the sync entry point)
def answer_all(questions: list[str]) -> list[Answer]:
    async def ask(q: str) -> Answer:
        await asyncio.sleep(1)                  # pretend LLM call
        return Answer(question=q, text=f"Answer to {q}")

    async def run() -> list[Answer]:
        return await asyncio.gather(*(ask(q) for q in questions))   # async: all at once

    return asyncio.run(run())

for a in answer_all(["What is a pod?", "What is a node?"]):
    print(a.model_dump())                       # finishes in ~1s, not ~2s
```

The key idea: **these features are how professional Python code stays fast, safe, and reusable.** When you read an AI library's source code or documentation, you'll now recognize the patterns.

Next, in **SQL & Databases for AI**, we'll learn how to store and query the data behind every AI application, safely and quickly.
