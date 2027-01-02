---
title: "Python Programming Fundamentals"
description: "Build core Python fluency covering data types, collections, control flow, functions, error handling, and clean coding habits for AI systems."
weight: 10
toc: true
---

## The Big Picture First

In Week 1 you built the DevOps foundation: Git, CI/CD pipelines, containers, Kubernetes, and monitoring. From here on, most of what runs **inside** those containers is written in **Python**: the ML training code in Week 3, the model APIs, the LLM applications from Week 6, the RAG systems in Week 7, and the agents in Week 8.

Python became the main language of AI for practical reasons:

- **It reads almost like English**, so it's approachable for beginners.
- **It has a huge library ecosystem**: NumPy, Pandas, scikit-learn, PyTorch, FastAPI, and the SDKs of every AI provider.
- **You get working results quickly**, without fighting low-level details like memory management.

A helpful analogy: learning Python is like learning to cook before opening a restaurant. This page teaches you the basic techniques (chopping, heating, seasoning). Later pages and weeks show you how to combine them into full dishes.

Week 2 has ten pages, each building on the last:

| Page | What you'll learn |
|---|---|
| **Python Programming Fundamentals** (this page) | Syntax, data structures, loops, functions, errors, packages, type hints |
| **Advanced Python for AI** | Classes, dataclasses, generators, decorators, context managers, async, Pydantic |
| **SQL & Databases for AI** | Queries, joins, indexes, logging LLM calls, safe text-to-SQL |
| **Python for Data & ML** | NumPy, Pandas, scikit-learn, and a first ML model |
| **Math & Machine Learning Foundations** | Vectors, probability, loss, gradient descent, the main algorithms |
| **Applied Machine Learning** | Boosting, rare events, thresholds, forecasting, recommendations |
| **Unsupervised Learning & Anomaly Detection** | Clustering, PCA, and finding what does not fit |
| **Deep Learning with PyTorch** | Neural networks, backpropagation, and a full training loop |
| **Natural Language Processing (NLP)** | TF-IDF, BERT, finding names in text, choosing small models or LLMs |
| **Python for GenAI Applications** | FastAPI, calling APIs and LLMs, structured outputs, embeddings, pytest |

> **How to practice:** install Python 3.12 or newer, then type the examples into a file (e.g. `practice.py`) and run `python practice.py`, or try them line by line in the interactive interpreter (just type `python`). Typing code yourself teaches far more than reading it.

---

## 1. Python Syntax & Data Types

**Syntax** is the set of rules for writing valid Python, just as grammar is the set of rules for writing valid English sentences.

The most distinctive rule: **Python uses indentation to show structure.** Many languages use curly braces `{ }` to group code. Python uses the spaces at the start of each line (the standard is 4 spaces). Indentation isn't just style here; wrong indentation means broken code.

```python
temperature = 30

if temperature > 25:
    print("It's hot")        # indented: runs only when the condition is true
    print("Drink water")     # also inside the if-block
print("Done")                # not indented: always runs
```

Comments start with `#` and are ignored by Python. Use them to explain **why** code does something.

### Variables and the basic data types

A **variable** is a name that points to a value. You create one with `=`:

| Type | Example | Used for |
|---|---|---|
| `int` | `42`, `-7` | Whole numbers (counts, IDs) |
| `float` | `3.14`, `0.7` | Decimal numbers (scores, probabilities, temperatures) |
| `str` | `"hello"`, `'GPU'` | Text (prompts, model responses, file paths) |
| `bool` | `True`, `False` | Yes/no decisions |
| `None` | `None` | "No value yet" or "nothing here" |

```python
model_name = "fraud-detector"     # str
max_tokens = 500                  # int
temperature = 0.7                 # float
streaming = True                  # bool
last_error = None                 # NoneType

print(type(temperature))          # <class 'float'>
```

Strings are especially important in AI work, because prompts, documents, and model responses are all text. **f-strings** let you insert values into text, and you'll use them constantly:

```python
user = "Asha"
tokens_used = 1234
print(f"{user} used {tokens_used} tokens")          # Asha used 1234 tokens
print(f"Cost: ${tokens_used * 0.000002:.4f}")       # Cost: $0.0025  (.4f = 4 decimal places)
```

### Types decide which operations make sense

Python knows the type of every value and refuses operations that don't make sense:

```python
count = 5
label = "items: "

print(label + str(count))   # ✅ "items: 5"  (convert the int to text first)
print(label + count)        # ❌ TypeError: can only concatenate str (not "int") to str
print(int("42") + 1)        # ✅ 43  (convert text to a number)
```

This strictness is a good thing: Python stops you with a clear error instead of silently producing nonsense.

---

## 2. Lists, Tuples, Sets & Dictionaries

These four **data structures** hold many values together. Choosing the right one makes code simpler and faster.

| Structure | Syntax | Ordered? | Changeable? | Duplicates? | Think of it as… |
|---|---|---|---|---|---|
| **List** | `[1, 2, 3]` | Yes | Yes | Allowed | A to-do list |
| **Tuple** | `(1, 2, 3)` | Yes | No | Allowed | A sealed envelope |
| **Set** | `{1, 2, 3}` | No | Yes | Not allowed | A bag of unique tags |
| **Dictionary** | `{"a": 1}` | Yes (insertion order) | Yes | Keys must be unique | A phone book |

### Lists

An ordered collection you can change. Positions (**indexes**) start at **0**.

```python
models = ["gpt-5-mini", "claude-sonnet", "llama-3"]

print(models[0])        # "gpt-5-mini"  (first item)
print(models[-1])       # "llama-3"     (last item)
print(models[0:2])      # ["gpt-5-mini", "claude-sonnet"]  (a "slice": items 0 and 1)

models.append("mistral")    # add to the end
models.remove("llama-3")    # remove by value
print(len(models))          # 3
```

### Tuples

Like a list, but **cannot be changed** after creation. Use them for values that belong together and shouldn't be modified, like coordinates or a fixed pair of settings.

```python
image_size = (224, 224)
width, height = image_size      # "unpacking": width = 224, height = 224
image_size[0] = 512             # ❌ TypeError: tuples can't be changed
```

### Sets

A collection of **unique** items with no guaranteed order. Great for removing duplicates and for fast "is this in here?" checks.

```python
tags = ["ml", "python", "ml", "docker", "python"]
unique_tags = set(tags)
print(unique_tags)              # {'ml', 'python', 'docker'}  (order may vary)

allowed = {"admin", "ml-engineer"}
print("admin" in allowed)       # True (very fast, even for huge sets)
```

### Dictionaries

**Key → value** pairs. You look values up by key instead of by position. This is the most important structure for AI work, because JSON (the format almost every API uses, including LLM APIs) maps directly onto Python dictionaries.

```python
response = {
    "model": "gpt-5-mini",
    "text": "Kubernetes is a container orchestrator.",
    "usage": {"input_tokens": 12, "output_tokens": 8},   # dictionaries can nest
}

print(response["text"])                         # look up by key
print(response["usage"]["output_tokens"])       # 8
print(response.get("finish_reason", "unknown")) # .get() returns a default instead of crashing

response["latency_ms"] = 230                    # add or update a key
for key, value in response.items():             # loop over pairs
    print(key, "→", value)
```

> **Rule of thumb:** use a **list** for an ordered sequence, a **dict** to look things up by name, a **set** for uniqueness, and a **tuple** for small fixed groups.

---

## 3. Conditions & Loops

Without conditions and loops, a program would run the same fixed steps every time. **Conditions** let it make decisions; **loops** let it repeat work.

### Conditions: `if`, `elif`, `else`

Like everyday decisions: "if it's raining, take an umbrella; otherwise, don't."

```python
cpu_usage = 85

if cpu_usage > 90:
    print("CRITICAL: scale up now")
elif cpu_usage > 70:
    print("WARNING: getting busy")
else:
    print("OK")
```

Conditions can be combined with `and`, `or`, and `not`:

```python
if status_code == 429 or status_code >= 500:
    print("Temporary error: retry later")
```

### `for` loops: once per item

```python
documents = ["intro.md", "setup.md", "faq.md"]

for doc in documents:
    print(f"Processing {doc}")

for i in range(3):        # range(3) gives 0, 1, 2
    print(f"Attempt {i + 1}")
```

### `while` loops: as long as a condition is true

```python
attempts = 0
success = False

while not success and attempts < 3:
    attempts += 1                          # same as: attempts = attempts + 1
    print(f"Calling the API (attempt {attempts})")
    success = attempts == 2                # pretend the second attempt works
```

Two keywords control loops: `break` exits the loop early, and `continue` skips to the next item.

```python
for line in ["ok", "", "ok", "ERROR", "ok"]:
    if line == "":
        continue          # skip empty lines
    if line == "ERROR":
        print("Found an error, stopping")
        break             # stop the whole loop
    print(line)
```

You'll use loops everywhere in AI work: processing every document for a RAG system (Week 7), going through every training example, or retrying a failed API call.

> **Watch out for infinite loops:** a `while` loop whose condition never becomes `False` runs forever. Always make sure something inside the loop moves it toward stopping (like the `attempts < 3` limit above). Press `Ctrl+C` to stop a runaway program.

---

## 4. Functions

A **function** is a named, reusable block of code that does one job. Write it once, then call it by name wherever you need it.

Why it matters: imagine copying the same 10 lines into five places. When you find a bug, you must fix all five copies (and you'll probably miss one). With a function, you fix it once.

```python
def estimate_tokens(text: str) -> int:
    """Roughly estimate how many tokens a piece of text uses.
    Rule of thumb for English: about 4 characters per token."""
    return max(1, len(text) // 4)

print(estimate_tokens("Hello, how are you today?"))   # 6
```

The parts:

- `def` starts the definition, followed by the function's name.
- **Parameters** (here `text`) are the inputs, listed in the parentheses.
- The text in triple quotes is the **docstring**, which explains what the function does.
- `return` sends a result back to the caller. A function without `return` gives back `None`.

### Default and keyword arguments

```python
def call_model(prompt: str, model: str = "gpt-5-mini", temperature: float = 0.7) -> str:
    return f"[{model} @ {temperature}] answer to: {prompt}"

call_model("Hi")                               # uses the defaults
call_model("Hi", temperature=0.0)              # keyword argument: override just one
call_model(prompt="Hi", model="llama-3")       # keywords make calls self-explanatory
```

> **A classic beginner trap:** never use a changeable value like `[]` or `{}` as a default (`def f(items=[])`). The same list is shared between calls and keeps growing. Use `items=None` and create the list inside the function instead.

A good habit: each function should do **one clear thing** and have a name that says what that is (`load_config`, `clean_text`, `send_alert`). Small, well-named functions are easier to test, reuse, and debug.

---

## 5. Modules & Packages

A **module** is simply a Python file. Anything defined in it (functions, variables, classes) can be **imported** into another file.

```python
# text_utils.py
def clean_text(text: str) -> str:
    return " ".join(text.split()).lower()
```

```python
# main.py
from text_utils import clean_text

print(clean_text("  Hello    WORLD  "))   # "hello world"
```

A **package** is a folder of related modules. Python ships with a large **standard library** of built-in modules, and you can install hundreds of thousands of third-party packages from **PyPI** (the Python Package Index).

```python
import json                       # standard library: read/write JSON
import os                         # standard library: environment variables, files
from pathlib import Path          # standard library: file paths
from datetime import datetime     # standard library: dates and times

api_key = os.environ.get("OPENAI_API_KEY")   # read secrets from environment variables, never hard-code them
config = json.loads(Path("config.json").read_text())
```

Third-party packages you'll meet in this course include `numpy`, `pandas`, `scikit-learn`, `fastapi`, `pydantic`, `requests`/`httpx`, `openai`, and `torch`. This huge ecosystem is the main reason Python dominates AI: you almost never build things completely from scratch.

> **A useful pattern:** code under `if __name__ == "__main__":` runs only when you execute the file directly (`python main.py`), not when another file imports it. It's how a file can be both a reusable module and a runnable script.

---

## 6. Exception Handling

Things go wrong while programs run: a file doesn't exist, the network drops, an API returns an error, a user types something unexpected. When this happens, Python **raises an exception**. If nothing handles it, the program stops immediately and prints an error (a "traceback").

**Exception handling** with `try` / `except` lets you decide what to do instead of crashing:

```python
import json

def load_config(path: str) -> dict:
    try:
        with open(path) as f:          # "with" closes the file automatically (see the next page)
            return json.load(f)
    except FileNotFoundError:
        print(f"{path} not found, using defaults")
        return {"temperature": 0.7}
    except json.JSONDecodeError as e:
        raise ValueError(f"{path} is not valid JSON: {e}") from e
```

The full structure:

```python
try:
    result = 10 / int(user_input)       # code that might fail
except ValueError:
    print("Please enter a number")      # runs if that specific error happens
except ZeroDivisionError:
    print("Can't divide by zero")
else:
    print(f"Result: {result}")          # runs only if nothing failed
finally:
    print("Always runs")                # cleanup, success or failure
```

Good practices:

| ❌ Avoid | ✅ Prefer |
|---|---|
| `except:` or `except Exception: pass` (hides every bug, even typos) | Catch the **specific** errors you expect |
| Silently ignoring errors | Log them, or re-raise with a clearer message |
| Wrapping your whole program in one giant `try` | Small `try` blocks around the risky lines only |

You can also raise your own exceptions when something is wrong:

```python
def set_temperature(value: float) -> float:
    if not 0.0 <= value <= 2.0:
        raise ValueError(f"temperature must be between 0 and 2, got {value}")
    return value
```

Production AI systems depend on this: a well-built application handles a failed API call or a malformed response gracefully (retry, fall back, or show a helpful error) instead of crashing for every user.

---

## 7. List & Dictionary Comprehensions

A **comprehension** builds a new list or dictionary in one compact line, replacing a short loop.

```python
numbers = [1, 2, 3, 4, 5]

# The loop way
doubled = []
for n in numbers:
    doubled.append(n * 2)

# The comprehension way: same result
doubled = [n * 2 for n in numbers]               # [2, 4, 6, 8, 10]
```

Read it left to right: "give me `n * 2` for each `n` in `numbers`." You can add a filter with `if`:

```python
evens = [n for n in numbers if n % 2 == 0]       # [2, 4]

chunks = ["  Intro text ", "", "  Setup guide  ", "   "]
clean_chunks = [c.strip() for c in chunks if c.strip()]   # ["Intro text", "Setup guide"]
```

**Dictionary comprehensions** work the same way, with `key: value`:

```python
models = ["gpt-5-mini", "llama-3", "mistral"]
name_lengths = {m: len(m) for m in models}       # {'gpt-5-mini': 10, 'llama-3': 7, 'mistral': 7}

scores = {"doc1": 0.91, "doc2": 0.42, "doc3": 0.78}
relevant = {doc: s for doc, s in scores.items() if s > 0.5}   # {'doc1': 0.91, 'doc3': 0.78}
```

Comprehensions are considered very "Pythonic" and you'll see them constantly in real code. One caution: if a comprehension gets long or has nested loops and several conditions, a normal loop is easier to read. **Readability beats cleverness.**

---

## 8. Virtual Environments & `pip`

**`pip`** is Python's package installer. It downloads packages from PyPI:

```bash
pip install requests
pip install "fastapi==0.115.*"     # pin a version range
pip list                           # what's installed?
```

### The problem virtual environments solve

Project A needs `pandas 1.5`. Project B needs `pandas 2.2`. If both install into the same global Python, one of them breaks. A **virtual environment** ("venv") is an isolated folder with its own Python packages, one per project. It's the same idea as containers from Week 1, at a smaller scale.

```bash
# Create a virtual environment in a folder named .venv
python -m venv .venv

# Activate it
source .venv/bin/activate          # macOS / Linux
.venv\Scripts\Activate.ps1         # Windows PowerShell

# Now pip installs only into this project
pip install requests pandas

# Record exact versions so others (and your CI pipeline, and your Dockerfile) can reproduce them
pip freeze > requirements.txt

# Recreate the same environment elsewhere
pip install -r requirements.txt

# Leave the environment
deactivate
```

Habits that save hours of debugging:

- Create a venv **at the start of every project**.
- Add `.venv/` to `.gitignore`; commit `requirements.txt` (or `pyproject.toml`) instead.
- Pin versions, so a new release of some library can't silently break your build. This is also part of supply-chain security, which you saw with image scanning in Week 1.

> **Modern tooling:** many teams now use **`uv`**, a very fast drop-in tool that creates environments and installs packages (`uv venv`, `uv pip install ...`, `uv add ...`). Poetry is another popular option. They all solve the same problem as `venv` + `pip`.

---

## 9. Type Hints

Python doesn't force you to declare types. That's flexible, but it makes it hard to know what a function expects just by reading it. **Type hints** are optional labels that say what type each parameter and return value should be:

```python
def count_words(text: str) -> int:
    return len(text.split())

def average(scores: list[float]) -> float:
    return sum(scores) / len(scores)

def find_user(user_id: int) -> dict | None:     # returns a dict, or None if not found
    ...
```

Common forms:

| Hint | Meaning |
|---|---|
| `str`, `int`, `float`, `bool` | Basic types |
| `list[str]` | A list of strings |
| `dict[str, float]` | A dict with string keys and float values |
| `tuple[int, int]` | A tuple of exactly two ints |
| `str \| None` | A string or `None` (Python 3.10+) |

**Important:** Python itself does **not** enforce type hints at runtime. Passing the wrong type isn't stopped at the call. The error only appears later, inside the function:

```python
count_words(123)   # ❌ AttributeError: 'int' object has no attribute 'split'  (the hint didn't stop us)
```

The value comes from **tools** that read the hints:

- **Your editor** (VS Code, PyCharm) shows autocomplete and underlines mistakes as you type.
- **Type checkers** like `mypy` or `pyright` scan the whole project and catch bugs before the code runs. Many teams run them in their CI pipeline (Week 1).
- **Libraries** like Pydantic and FastAPI (next pages) actually **use** type hints to validate data at runtime.

As codebases grow, type hints become documentation that never goes out of date.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Syntax & types** | Indentation defines structure; `int`, `float`, `str`, `bool`, `None` |
| **Data structures** | List (ordered), tuple (fixed), set (unique), dict (key → value) |
| **Conditions & loops** | `if`/`elif`/`else` to decide; `for`/`while` to repeat |
| **Functions** | Reusable, named blocks with parameters and return values |
| **Modules & packages** | Import code from other files, the standard library, and PyPI |
| **Exceptions** | `try`/`except` to handle specific failures gracefully |
| **Comprehensions** | One-line lists and dicts, with optional filtering |
| **venv & pip** | An isolated set of packages per project, with pinned versions |
| **Type hints** | Labels that editors, checkers, and libraries like Pydantic use |

Here's a tiny program that uses almost everything on this page:

```python
import json

def summarize_usage(records: list[dict]) -> dict[str, int]:
    """Total tokens per model, skipping malformed records."""
    totals: dict[str, int] = {}
    for record in records:
        try:
            model = record["model"]
            tokens = int(record["tokens"])
        except (KeyError, ValueError):
            print(f"Skipping bad record: {record}")
            continue
        totals[model] = totals.get(model, 0) + tokens
    return totals

raw = '[{"model": "gpt-5-mini", "tokens": 120}, {"model": "llama-3", "tokens": "80"}, {"model": "gpt-5-mini"}]'
usage = summarize_usage(json.loads(raw))
expensive = [m for m, t in usage.items() if t > 100]
print(usage)       # {'gpt-5-mini': 120, 'llama-3': 80}
print(expensive)   # ['gpt-5-mini']
```

The key idea: **these basics are the vocabulary for everything else.** Every library, framework, and AI system in this course is built from these same pieces.

Next, in **Advanced Python for AI**, we'll look at the features that real AI frameworks are built on: classes, dataclasses, generators, decorators, context managers, async code, and Pydantic.
