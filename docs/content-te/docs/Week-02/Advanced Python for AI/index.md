---
title: "Advanced Python for AI"
description: "AI frameworks లో ఎప్పుడూ కనిపించే Python features: classes, dataclasses, generators, decorators, context managers, async, Pydantic."
weight: 20
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో Python basics నేర్చుకున్నాం. ఈ page లో, **నిజమైన AI code** తెరవగానే కనిపించే features చూద్దాం. LLM SDKs, FastAPI, agent frameworks (Week 8), ML libraries అన్నీ వీటితోనే కట్టారు.

చిన్న script రాయడానికి ఇవి అక్కర్లేదు. కానీ production code చదవాలన్నా, అందులో పని చేయాలన్నా తప్పకుండా కావాలి.

Basics అంటే సుత్తి, రంపం వాడటం. ఈ page అంటే **power tools**: ఒకేలాంటి పనిని automatic చేసేవి (decorators), ఒక్కో వస్తువు చేతికి ఇచ్చే conveyor belt (generators), పని అయ్యాక machine ని తప్పకుండా ఆపే switch (context managers).

| Feature | ఏ సమస్య తీరుస్తుంది? | AI code లో ఎక్కడ? |
|---|---|---|
| **Classes (OOP)** | Data ని, దాని పనులని ఒకేచోట పెట్టడం | SDK clients, agents, models |
| **Dataclasses** | Data పెట్టుకోవడానికి సింపుల్ classes | Configs, documents ముక్కలు |
| **Generators** | పెద్ద data ని ఒక్కొక్కటిగా చూడటం | LLM streaming, పెద్ద datasets |
| **Decorators** | Function లోపల మార్చకుండా retry, logging, caching కలపడం | FastAPI routes, `@tool`, `@lru_cache` |
| **Context managers** | Error వచ్చినా శుభ్రం చేయడం | Files, DB connections, HTTP clients, traces |
| **`asyncio`, `async`/`await`** | చాలా slow network calls ఒకేసారి | API servers, ఒకేసారి చాలా LLM calls |
| **Pydantic** | బయటి నుంచి వచ్చే data ని check చేయడం | FastAPI, structured LLM outputs |

---

## 1. Object-Oriented Programming {#1-object-oriented-programming}

**OOP** అంటే data ని, ఆ data తో పని చేసే functions ని కలిపి ఒక **object** గా పెట్టడం.

- **Class** అంటే blueprint. ఇంటి plan లాంటిది.
- **Object** (లేదా **instance**) అంటే ఆ plan తో కట్టిన ఒక ఇల్లు. ఒకే plan తో ఎన్ని ఇళ్లైనా కట్టొచ్చు.
- **Attributes** అంటే object data. **Methods** అంటే దాని functions.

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

`__init__` అనేది object చేసినప్పుడు run అవుతుంది. `self` అంటే "ఈ object" అని. పైన రెండు bots కి వేరు వేరు history ఉండటం గమనించండి.

### Inheritance {#inheritance}

ఉన్న class నుంచి అన్నీ తీసుకుని, కొత్తవి కలిపి ఇంకో class చేయడమే **inheritance**. అమ్మానాన్నల నుంచి వచ్చినవి మనకి ఉంటాయి, మన సొంత skills కూడా ఉంటాయి కదా:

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

మీకు తెలియకుండానే classes రోజూ వాడుతున్నారు. `client = OpenAI()` ఒక object చేస్తుంది, `client.chat.completions.create(...)` దాని method ని పిలుస్తుంది.

> **Inheritance ఎక్కువ వాడకండి.** A → B → C → D అని పొడవైతే ఎవరికీ అర్థం కాదు. అనుభవం ఉన్నవాళ్లు ఎక్కువగా **composition** వాడతారు: ఒక object లోపల వేరే objects **ఉండటం**. ఉదా. `Agent` లో ఒక `Memory`, కొన్ని `Tool`s ఉంటాయి. Car లో engine ఉన్నట్టు, car engine రకం కాదు కదా.

### What is `self`, really? {#what-is-self-really}

`self` మొదట్లో దాదాపు అందరినీ తికమక పెడుతుంది. కిటుకు ఇది: ఈ రెండు lines ఒకే పని చేస్తాయి.

```python
support_bot.send_message("Hello")
Agent.send_message(support_bot, "Hello")
```

Class లో `send_message` function **ఒక్క** copy ఏ ఉంటుంది. Object ద్వారా పిలిస్తే, Python ఆ object ని మొదటి argument గా పంపుతుంది. దానికి అలవాటుగా `self` అని పేరు పెడతాం. అంటే `self.history` అంటే "ఇప్పుడు ఏ agent గురించి పిలిచామో ఆ agent history" అని.

### Composition in practice {#composition-in-practice}

ఇంకో objects ని తనలో **పెట్టుకున్న** objects మంచివని పైన చెప్పాం. అది ఇలా ఉంటుంది:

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

Inheritance కంటే ఇది ఎందుకు మేలు? భాగాలని మార్చుకోవచ్చు. Production లో database లో దాచే memory ఇవ్వండి. Test లో చిన్న fake memory ఇవ్వండి. `SupportAgent` అసలు మారదు. Week 8 లో చూసే agent frameworks ఎక్కువగా ఈ పద్ధతిలోనే ఉంటాయి.

---

## 2. Dataclasses {#2-dataclasses}

చాలా classes **data పెట్టుకోవడానికి** మాత్రమే ఉంటాయి. ప్రతిసారీ `__init__`, print అయ్యే పద్ధతి, పోల్చే పద్ధతి రాయడం విసుగు. `@dataclass` పెడితే అవన్నీ తనే రాసేస్తుంది:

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

ఇది లేకపోతే `__init__`, `__repr__` (print కి), `__eq__` (పోల్చడానికి) మీరే రాయాలి.

పనికొచ్చే option:

```python
@dataclass(frozen=True)       # frozen: fields can't be changed after creation (safer for configs)
class ModelConfig:
    name: str
    temperature: float = 0.7
    max_tokens: int = 500
```

> **Dataclass ఆ, Pydantic ఆ?** Dataclass types ని **check చేయదు**. `DocumentChunk(text=123, source=None)` అన్నా ఒప్పేసుకుంటుంది. మీ program లోపల **మీరు** చేసే data కి dataclass. **బయటి నుంచి** వచ్చే data కి (users, APIs, files, LLM జవాబులు) **Pydantic** (section 8).

### Why `field(default_factory=dict)`? {#why-fielddefault_factorydict}

వింతగా కనిపించే ఆ line, Python లో చాలా famous అయిన ఒక గొయ్యి నుంచి కాపాడుతుంది. మామూలు function తో ఏమవుతుందో చూడండి:

```python
def add_tag(tag, tags=[]):      # the same list is reused on every call!
    tags.append(tag)
    return tags

print(add_tag("urgent"))        # ['urgent']
print(add_tag("billing"))       # ['urgent', 'billing']   <- surprise
```

Default value ని Python function చదివినప్పుడు **ఒక్కసారే** తయారుచేస్తుంది, తర్వాత ప్రతి call అదే వాడుతుంది. Dataclass లో ఇలా జరిగితే, మీ document chunks అన్నీ ఒకే `metadata` dictionary ని పంచుకుంటాయి: ఒకటి మారిస్తే అన్నీ మారతాయి. ఇక్కడ Python మిమ్మల్ని కాపాడుతుంది, `metadata: dict = {}` రాస్తే error ఇస్తుంది. `default_factory=dict` అంటే "ప్రతిసారీ `dict()` పిలిచి కొత్తది తయారుచేయి" అని.

మామూలు functions లో `None` వాడండి:

```python
def add_tag(tag, tags=None):
    tags = [] if tags is None else tags
    tags.append(tag)
    return tags
```

### Changing a frozen object {#changing-a-frozen-object}

Frozen dataclass ని మార్చలేం, అసలు ఉద్దేశం అదే: program నడుస్తుండగా మారిపోయే config ని debug చేయడం చాలా కష్టం. కొంచెం తేడాగా కావాలంటే, మార్చిన copy తీసుకోండి:

```python
from dataclasses import replace

base = ModelConfig("gpt-5-mini")
creative = replace(base, temperature=1.0)
print(base.temperature, creative.temperature)    # 0.7 1.0
```

---

## 3. Iterators & Generators {#3-iterators--generators}

50 GB training file ఉంది అనుకోండి. ఒకేసారి memory లోకి తెస్తే machine పడిపోతుంది. **కొంచెం కొంచెంగా** చూడాలి. Tank లో నీళ్లన్నీ ఒకేసారి బకెట్లో పోయలేం, కానీ కుళాయి తిప్పితే కావాల్సినంత వస్తుంది.

**Iterator** అంటే ఒక్కొక్కటిగా ఇచ్చేది. ప్రతి `for` loop లోపల ఇదే ఉంటుంది.

**Generator** అంటే మీ సొంత iterator చేసుకోవడానికి సులువైన దారి. Function లాగే ఉంటుంది, కానీ `return` బదులు `yield`. ఒక value ఇచ్చి **అక్కడే ఆగుతుంది**. తర్వాతది అడిగితే మళ్లీ అక్కడి నుంచి మొదలవుతుంది:

```python
def read_lines(path: str):
    with open(path) as f:
        for line in f:           # files are read lazily, line by line
            yield line.strip()   # hand out one line, then pause here

for line in read_lines("huge_dataset.jsonl"):
    process(line)                # only ONE line is in memory at a time
```

Memory తేడా చూడండి:

```python
squares_list = [n * n for n in range(10_000_000)]   # builds all 10 million values now (~hundreds of MB)
squares_gen  = (n * n for n in range(10_000_000))   # parentheses: a generator, computes values on demand (tiny)

print(sum(squares_gen))                              # works the same in a loop or sum()
```

Generators ని ఒకదాని తర్వాత ఒకటి కలపొచ్చు, factory line లాగా:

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

(Python 3.12 లో `itertools.batched` ఇదే పని చేస్తుంది, కానీ lists బదులు tuples ఇస్తుంది.)

AI లో మీరు రోజూ చూసేది **streaming**. ChatGPT లో జవాబు ఒక్కో పదంగా వస్తుంది కదా? SDK ఒక్కో ముక్క ఇస్తుంటే, మీరు loop లో తీసుకుంటారు. GenAI page లో, Week 6 లో మళ్లీ చూస్తాం.

> **ఒక విషయం:** Generator ని **ఒక్కసారే** వాడగలం. ఒకసారి loop అయ్యాక ఖాళీ అయిపోతుంది. మళ్లీ కావాలంటే కొత్తది చేయండి, లేదా list లో దాచుకోండి.

### Watching a generator pause {#watching-a-generator-pause}

"ఆగుతుంది" అంటే ఏంటో కళ్లతో చూస్తే నమ్మకం వస్తుంది. `next()` generator ని ఒక్క value అడుగుతుంది:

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

`countdown()` పిలిస్తే లోపలి code **ఏదీ** నడవదు. Generator object మాత్రమే వస్తుంది. ప్రతి `next()` తర్వాతి `yield` దాకా నడిచి, value ఇచ్చి, అక్కడే ఆగిపోతుంది. తన variables అన్నీ గుర్తుంటాయి. `for` loop చేసేది కూడా ఇంతే: అయిపోయేదాకా మీ బదులు `next()` పిలుస్తుంది.

చాలామందికి వచ్చే ఒక ఆశ్చర్యానికి ఇదే కారణం: generator లోపల error, దాన్ని తయారుచేసిన చోట కాదు, దాని మీద **loop** వేసిన చోట వస్తుంది.

### Which one should I use? {#which-one-should-i-use}

| పరిస్థితి | ఏది వాడాలి |
|---|---|
| కొన్ని వేల items, చాలాసార్లు వాడాలి | List. సింపుల్, లోపల ఏముందో చూడొచ్చు |
| చాలా పెద్ద file, లేదా అంతం లేని stream | Generator |
| ఎన్ని ఉన్నాయో కావాలి, లేదా 500వ item కావాలి | List |
| మధ్యలోనే ఆపేస్తారేమో ("మొదటిది దొరికితే చాలు") | Generator: మిగతా పని అసలు చేయదు |

---

## 4. Decorators {#4-decorators}

**Decorator** ఒక function లోపల ఏమీ మార్చకుండా, దాని **ముందు కానీ తర్వాత కానీ** కొత్త పని కలుపుతుంది. Phone కి cover వేసినట్టు: phone అదే, కానీ ఇప్పుడు కింద పడినా పగలదు. Function పైన `@name` అని రాస్తాం.

దీని వెనక ఆలోచన: Python లో functions కూడా values ఏ. ఒక function ని ఇంకో function కి ఇవ్వొచ్చు, కొత్త function ని తిరిగి తీసుకోవచ్చు.

ఏ function కి అయినా ఎంతసేపు పట్టిందో చెప్పే decorator:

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

ఇంకొంచెం నిజమైన example, fail అయిన API call ని **మళ్లీ try చేయడం**:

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

ఇది మొదట్లో తల తిరిగేలా ఉంటుంది, పర్లేదు. ఎక్కువసార్లు మీరు వేరేవాళ్లు రాసిన decorators ని **వాడతారు**, రాయరు:

| Decorator | ఎక్కడిది? | ఏం కలుపుతుంది? |
|---|---|---|
| `@app.get("/health")` | FastAPI | Function ని web endpoint చేస్తుంది |
| `@functools.lru_cache` | Standard library | అదే input మళ్లీ వస్తే, దాచిన జవాబు ఇస్తుంది |
| `@pytest.fixture` | pytest | Tests కి కావాల్సిన setup |
| `@dataclass` | Standard library | Class లో రాయాల్సినవి తనే రాస్తుంది |
| `@tool` | Agent frameworks (Week 8) | LLM పిలవగలిగే tool గా మారుస్తుంది |
| `@ray.remote` | Ray (Week 13) | చాలా machines ఉన్న cluster మీద run చేస్తుంది |

### Following one call through a decorator {#following-one-call-through-a-decorator}

ఒక్క call ని అనుసరిస్తే decorators మాయాజాలం లాగా అనిపించవు. Python ఇది చదివినప్పుడు:

```python
@timed
def summarize(text): ...
```

మూడు పనులు చేస్తుంది:

1. మీ అసలు `summarize` function తయారుచేస్తుంది.
2. `timed(summarize)` పిలుస్తుంది, అది `wrapper` ని కట్టి ఇస్తుంది.
3. `summarize` అనే పేరుని ఆ `wrapper` కి పెడుతుంది.

ఇక మీరు `summarize("...")` అని పిలిస్తే, నిజంగా పిలిచేది `wrapper` ని. అది సమయం చూసుకుని, మీ అసలు function పిలిచి, మళ్లీ సమయం చూసి, తేడా print చేసి, result ఇచ్చేస్తుంది. మీ function కి ఈ సంగతే తెలియదు.

సొంతంగా రాసిన decorators లో ఎక్కువ bugs ఈ రెండిటి వల్లే:

- **`return result` మర్చిపోవడం.** Function నడుస్తుంది, కానీ పిలిచిన ప్రతిఒక్కరికీ `None` వస్తుంది.
- **`@wraps(func)` మర్చిపోవడం.** అన్నీ పనిచేస్తాయి, కానీ ప్రతి function తన పేరు "wrapper" అంటుంది. Error messages పాడవుతాయి. పేరు, docstring చదివే agent tools లాంటివి కూడా పాడవ్వచ్చు.

### What should you retry? {#what-should-you-retry}

`retry` example లో `ConnectionError` ఒక్కటే పట్టుకున్నాం, కావాలనే. Problem **తాత్కాలికం** అయితేనే retry పనికొస్తుంది: network ఒక్క క్షణం పోవడం, server busy, rate limit. API key తప్పైతే, prompt మరీ పొడవైతే పనికిరాదు. అదే request అలాగే fail అవుతుంది, మూడు రెట్లు నెమ్మదిగా.

ప్రతిసారీ అర సెకను ఆగడంలో కూడా ఒక బలహీనత ఉంది. వెయ్యి programs ఒకేసారి fail అయితే, అన్నీ ఒకేసారి తిరిగి వచ్చి server ని మళ్లీ పడేస్తాయి. అందుకే నిజమైన code ప్రతిసారీ ఎక్కువసేపు, కొంచెం randomness తో ఆగుతుంది: దాదాపు 1 సెకను, తర్వాత 2, తర్వాత 4. దీన్ని **exponential backoff with jitter** అంటారు. Week 6 లో మళ్లీ వస్తుంది.

---

## 5. Context Managers {#5-context-managers}

కొన్నిటిని వాడాక **తప్పకుండా మూసేయాలి**: files, database connections, locks, GPU memory. సమస్య ఏంటంటే, మధ్యలో error వస్తే మూసే line దాకా రాదు.

**`with`** వాడితే, బాగా అయినా, error వచ్చినా శుభ్రం చేయడం **తప్పకుండా** జరుగుతుంది. Automatic door లాంటిది, మీరు మర్చిపోయినా తనే మూసుకుంటుంది:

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

ముందు page లో చూసిన `try` / `finally` ఆలోచనే ఇది, మర్చిపోలేని రూపంలో.

మీ సొంతది కూడా చేయొచ్చు. `yield` కి ముందున్నది setup, తర్వాతది cleanup:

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

AI code లో ఇవి ఎక్కడ కనిపిస్తాయి:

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

### What happens when something breaks inside {#what-happens-when-something-breaks-inside}

Error వచ్చినప్పుడు ఏ వరుసలో ఏం జరుగుతుందో చూడండి. ఒకసారి run చేస్తే మొత్తం అర్థమైపోతుంది:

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

Error మీ `except` దాకా వెళ్లే **ముందే** "close" print అయింది. కంగారుగా బయటికి పరిగెత్తినా, వెళ్తూ తలుపు వేసేస్తుంది.

మీ సొంత context manager లో `try` / `finally` మర్చిపోతే, సరిగ్గా కావాల్సినప్పుడే cleanup జరగదు. Code reviews లో వెతకాల్సిన తప్పు ఇదే.

### Why this matters more on a server {#why-this-matters-more-on-a-server}

File మూయడం మర్చిపోయిన script కి ఏం కాదు, అది అయిపోగానే అన్నీ శుభ్రం అవుతాయి. Server వారాల తరబడి నడుస్తుంది. ప్రతి request ఒక database connection ని వదిలేస్తే, database 100 వరకే ఒప్పుకుంటే, 101వ request ఆగిపోతుంది. రాత్రి 3 గంటలకి app "ఎందుకో తెలియదు" కానీ పడిపోతుంది. ఇలాంటివి `with` తో ఆపడం తేలిక, తర్వాత వెతకడం నరకం.

---

## 6. Async Python (`asyncio`) {#6-async-python-asyncio}

AI apps ఎక్కువ సమయం **ఆగి ఎదురుచూస్తూ** ఉంటాయి: LLM జవాబు కోసం, database కోసం, వేరే API కోసం. ఆ సమయంలో CPU ఖాళీగా ఉంటుంది.

**`asyncio`** తో చాలా పనులు **ఒకేసారి మొదలుపెట్టి**, ఒకటి ఎదురుచూస్తుంటే ఇంకోదానికి వెళ్లొచ్చు.

Hotel లో server ని ఊహించుకోండి. **మామూలు (synchronous)** server table 1 order తీసుకుని, kitchen దగ్గరే **నిలబడి** ఉంటారు. వంట అయ్యాక ఇచ్చి, అప్పుడు table 2 కి వెళ్తారు. **Async** server table 1 order kitchen లో ఇచ్చి, వంట అవుతుండగానే table 2 order తీసుకుంటారు. మనిషి ఒక్కరే, కానీ చాలా ఎక్కువ tables.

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

ఎక్కడ పనికొస్తుంది, ఎక్కడ రాదు:

| పని | asyncio ఉపయోగమా? | ఎందుకు? |
|---|---|---|
| **I/O-bound**: API calls, database, downloads | ✅ చాలా | ఎక్కువగా network కోసం ఎదురుచూడటమే |
| **CPU-bound**: model training, పెద్ద లెక్కలు | ❌ లేదు | CPU మొత్తం టైమ్ busy. చాలా processes లేదా GPU వాడండి |

ఒకటి గుర్తుంచుకోండి: async లో ఒకే సమయంలో రెండు లెక్కలు జరగవు. **ఒకే thread** మీద, ఒకటి ఆగినప్పుడు ఇంకోటి నడుస్తుంది. Network ఎక్కువ వాడే AI apps కి సరిగ్గా ఇదే కావాలి.

### What's going on behind the scenes {#whats-going-on-behind-the-scenes}

మీ program లోపల **event loop** అనే manager ఉంటుంది. దాని దగ్గర పనుల list ఉంటుంది. ఎప్పటికీ ఇదే చేస్తుంటుంది:

1. సిద్ధంగా ఉన్న ఒక పని తీసుకుని నడిపించు.
2. ఆ పని "network కోసం ఆగుతున్నా" (`await`) అంటే పక్కన పెట్టు.
3. సిద్ధంగా ఉన్న ఇంకో పని తీసుకో.
4. Network జవాబు రాగానే, ఆగిన పనిని మళ్లీ సిద్ధంగా ఉందని గుర్తు పెట్టు.

ఇక్కడ నిజంగా ఒకేసారి ఏమీ జరగట్లేదు. ఒకే మనిషి పనుల మధ్య వేగంగా తిరుగుతున్నాడు. ప్రతి పని ఎక్కువ సమయం ఆగడంలోనే ఉంటుంది కాబట్టి ఇది కుదురుతుంది. LLM call కి 3 సెకన్లు పట్టొచ్చు, కానీ అందులో మీ program పనిచేసేది కొన్ని milliseconds: request పంపడం, జవాబు చదవడం.

Async లో అన్నిటికంటే బాధపెట్టే bug కూడా దీనితో అర్థమవుతుంది. ఒక పని 5 సెకన్లు పెద్ద లెక్క చేస్తే, లేదా ఆగలేని slow పనిని పిలిస్తే, manager దానితోనే ఇరుక్కుపోతాడు, **ప్రతి** user ఆగాలి. Restaurant లో ఒక customer waiter చెయ్యి పట్టుకుని వదలట్లేదు అన్నట్టు.

### When you can skip async {#when-you-can-skip-async}

అన్ని చోట్లా వాడాల్సిన అవసరం లేదు. ఒక్క call చేసే script, notebook, తొందర లేని రాత్రి job, వీటికి మామూలు Python రాయడం, debug చేయడం తేలిక. **ఒకేసారి చాలా ఆగడాలు** ఉన్నప్పుడే async పనికొస్తుంది: చాలామంది users ఉన్న web server, లేదా ఈరోజే 500 LLM జవాబులు కావాల్సిన program.

---

## 7. `async` / `await` {#7-async--await}

`asyncio` code రాయడానికి వాడే పదాలు ఇవి:

- `async def` ఒక **coroutine** చేస్తుంది: మధ్యలో ఆగి, తర్వాత మళ్లీ మొదలవ్వగలిగే function.
- `await` అంటే "దీని కోసం ఆగుతాను, ఈలోపు మిగతా పనులు చేసుకోండి."
- `asyncio.gather(...)` చాలా coroutines ని ఒకేసారి నడిపి, అన్ని results ఇస్తుంది.
- `asyncio.run(...)` మామూలు code నుంచి అంతా మొదలుపెడుతుంది.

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

కొత్తవాళ్లు తడబడే చోట్లు:

| తప్పు | ఏమవుతుంది? | సరైనది |
|---|---|---|
| `await` లేకుండా `call_model("x")` | Result రాదు, coroutine object వస్తుంది (warning తో) | `await call_model("x")` |
| మామూలు `def` లో `await` | `SyntaxError` | Function ని `async def` చేయండి |
| Async code లో `time.sleep()` లేదా `requests.get()` | **అన్నిటినీ ఆపేస్తుంది** | `await asyncio.sleep()`, `httpx.AsyncClient` లాంటి async libraries |
| ఒకేసారి 10,000 calls | API rate limit దాటిపోతారు | `asyncio.Semaphore` తో హద్దు పెట్టండి |

ఒకేసారి ఎన్ని calls వెళ్లాలో హద్దు పెట్టడం (parking lot లో 5 cars కే చోటు ఉన్నట్టు):

```python
semaphore = asyncio.Semaphore(5)          # at most 5 calls in flight

async def limited_call(prompt: str) -> str:
    async with semaphore:                 # an async context manager
        return await call_model(prompt)

async def main():
    prompts = [f"question {i}" for i in range(50)]
    answers = await asyncio.gather(*(limited_call(p) for p in prompts))
```

FastAPI, చాలా LLM SDKs (`AsyncOpenAI`, `AsyncAnthropic`), agent frameworks అన్నీ async ని support చేస్తాయి. ఈ pattern course అంతా కనిపిస్తుంది.

### When one of fifty calls fails {#when-one-of-fifty-calls-fails}

మామూలుగా `gather` మొదటి error రాగానే అదే పైకి ఇస్తుంది, మిగతా 49 జవాబులు మీకు కనిపించవు. ఎక్కువ calls కలిపి చేసేటప్పుడు, బాగా వచ్చినవి ఉంచుకోవాలి కదా:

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

`return_exceptions=True` పెడితే, errors కూడా list లో మామూలు items లాగా, తమ తమ స్థానాల్లోనే వస్తాయి. ఏ ప్రశ్నలు మళ్లీ పంపాలో సరిగ్గా తెలుస్తుంది.

### Always set a time limit {#always-set-a-time-limit}

కొన్నిసార్లు call fail అవ్వదు. అసలు తిరిగి రాదు, అంతే. Limit లేకపోతే మీ user ఎప్పటికీ తిరుగుతున్న చక్రాన్ని చూస్తూ కూర్చుంటారు:

```python
async def main():
    try:
        async with asyncio.timeout(0.05):
            await asyncio.sleep(10)          # a call that hangs
    except TimeoutError:
        print("Sorry, that took too long. Please try again.")

asyncio.run(main())
```

(`asyncio.timeout` కి Python 3.11 లేదా కొత్తది కావాలి. పాతవాటిలో `asyncio.wait_for` వాడండి.)

Network దాటే దేనికైనా మంచి నియమం: **సమయ పరిమితి**, **కొన్ని retries మాత్రమే**, ఆ రెండూ అయిపోతే **plan B**.

---

## 8. Pydantic & Data Validation {#8-pydantic--data-validation}

**బయటి నుంచి** వచ్చే data ని నమ్మలేం: user నింపిన form, JSON request, config file, LLM జవాబు. Number రావాల్సిన చోట text వస్తుంది, ఉండాల్సిన field ఉండదు.

**Pydantic** gate దగ్గర security guard లాంటిది. Data ఎలా ఉండాలో ఒక class లో చెప్తారు. వచ్చిన ప్రతిదాన్నీ అది **check చేస్తుంది**, కుదిరితే సరైన type లోకి మారుస్తుంది, సరిపోకపోతే స్పష్టమైన error ఇస్తుంది:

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

JSON ని నేరుగా model లోకి మార్చడం, మీ సొంత rules పెట్టడం:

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

AI engineering లో Pydantic ఎందుకు అంత ముఖ్యం?

- **FastAPI** ప్రతి request ని దీనితోనే check చేస్తుంది (GenAI page).
- **Structured LLM output**: మీకు కావాల్సిన JSON ఆకారాన్ని Pydantic model గా చెప్పి, LLM జవాబుని నమ్మే ముందు check చేస్తారు (GenAI page, Week 6).
- **Settings**: `pydantic-settings` environment variables నుంచి config తెచ్చి check చేస్తుంది.
- **Agent frameworks** (Week 8) tools inputs ని దీనితోనే చెప్తాయి.

> **Version గమనిక:** ఇక్కడ **Pydantic v2** వాడాం (`model_dump`, `model_validate_json`, `field_validator`). పాత tutorials లో `.dict()`, `parse_raw()`, `@validator` కనిపిస్తాయి. అవి v1 వి, ఇప్పుడు వాడకూడదు.

### Pydantic as the guard at the door {#pydantic-as-the-guard-at-the-door}

మీరు దీన్ని ఎక్కువగా వాడే సందర్భం ఇదే. LLM ని JSON అడిగారు, అది **దాదాపు** సరైనది ఇచ్చింది:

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

Validation లేకపోతే "super urgent" మీ database లోకి వెళ్లిపోయి, మూడు systems తర్వాత ఏదో వింత bug గా బయటపడుతుంది. Validation ఉంటే తలుపు దగ్గరే దొరుకుతుంది, ఏం తప్పో కూడా చెప్తుంది.

ఆ message కి ఇంకో ఉపయోగం ఉంది. దాన్ని **model కే తిరిగి పంపండి**: "మీ జవాబు కుదరదు: priority low, medium లేదా high ఉండాలి. సరిచేయండి." స్పష్టంగా చెప్పిన తప్పుని models బాగా సరిచేస్తాయి, చాలాసార్లు ఒక్క retry చాలు. రెండు మూడు సార్లకి మించొద్దు, తర్వాత మనిషికి ఇవ్వండి.

### How strict should you be? {#how-strict-should-you-be}

అర్థం ఉన్న values ని Pydantic మారుస్తుంది, `"0.2"` అనే text ని 0.2 number గా చేసినట్టు. Web forms కి ఇది బాగుంటుంది. చెప్పకుండా మార్చడం ప్రమాదం అనుకున్నప్పుడు గట్టిగా ఉండటానికి రెండు settings:

| Setting | ఏం చేస్తుంది |
|---|---|
| `Field(strict=True)` | ఏం మార్చదు: number కావాల్సిన చోట `"5"` అనే text ని ఒప్పుకోదు |
| `model_config = ConfigDict(extra="forbid")` | మీరు అడగని fields ని ఒప్పుకోదు, `temprature` లాంటి spelling తప్పులు కూడా |

రెండోది ఒక చెత్త రకం bug ని పట్టుకుంటుంది. మామూలుగా తెలియని fields ని పట్టించుకోదు. అంటే config file లో spelling తప్పు రాస్తే, మీ setting చెప్పకుండా ఏమీ చేయదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Classes (OOP)** | Data (attributes), పనులు (methods) కలిపిన blueprints |
| **Dataclasses** | Data కి సింపుల్ classes (check చేయవు) |
| **Generators** | `yield` తో ఒక్కొక్కటిగా. చాలా తక్కువ memory |
| **Decorators** | `@` తో retry, timing, caching, routing కలపడం |
| **Context managers** | ఎప్పుడూ శుభ్రం చేసే `with` blocks |
| **asyncio** | ఒకే program, ఎదురుచూసే calls చాలా ఒకేసారి |
| **async / await** | రాసే పద్ధతి: `async def`, `await`, `asyncio.gather` |
| **Pydantic** | నమ్మలేని data ని type hints తో check చేసి మార్చడం |

నిజమైన code లో ఇవి కలిసే వస్తాయి. ఒక చిన్న example:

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

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Professional Python code fast గా, safe గా, మళ్లీ వాడుకునేలా ఉండేది వీటివల్లే.** ఇప్పుడు ఏ AI library code తెరిచినా, ఈ patterns మీరు గుర్తుపడతారు.

తర్వాత **SQL & Databases for AI** లో, ప్రతి AI app వెనక ఉండే data ని safe గా, fast గా ఎలా దాచాలో, ఎలా అడగాలో నేర్చుకుందాం.
