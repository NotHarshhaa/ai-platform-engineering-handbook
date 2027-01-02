---
title: "Python Programming Fundamentals"
description: "AI కోసం Python basics సింపుల్ గా నేర్చుకోండి: data types, lists, dictionaries, loops, functions, errors, packages, type hints."
weight: 10
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 1 లో DevOps పునాది వేసుకున్నాం: Git, CI/CD, containers, Kubernetes, monitoring. ఇప్పటినుంచి ఆ containers **లోపల** నడిచేది ఎక్కువగా **Python** లోనే రాస్తాం. Week 3 లో ML training code, model APIs, Week 6 నుంచి LLM apps, Week 7 లో RAG, Week 8 లో agents, అన్నీ Python ఏ.

AI కి అందరూ Python ఎందుకు వాడతారు?

- **దాదాపు English చదివినట్టు ఉంటుంది.** కొత్తవాళ్లకి సులువు.
- **కావాల్సిన libraries అన్నీ ఉన్నాయి**: NumPy, Pandas, scikit-learn, PyTorch, FastAPI, ప్రతి AI కంపెనీ SDK.
- **తొందరగా result వస్తుంది.** Memory లాంటి చిన్న చిన్న విషయాలతో కుస్తీ పట్టక్కర్లేదు.

Hotel పెట్టే ముందు వంట నేర్చుకోవాలి కదా? ఈ page లో కూరగాయలు తరగడం, తాలింపు వేయడం లాంటి basics నేర్చుకుంటాం. తర్వాత pages లో వాటితో పూర్తి వంటలు చేస్తాం.

Week 2 లో పది pages ఉన్నాయి. ఒక్కోటి ముందు దాని మీద ఆధారపడుతుంది:

| Page | ఏం నేర్చుకుంటారు? |
|---|---|
| **Python Programming Fundamentals** (ఈ page) | Syntax, data structures, loops, functions, errors, packages, type hints |
| **Advanced Python for AI** | Classes, dataclasses, generators, decorators, context managers, async, Pydantic |
| **SQL & Databases for AI** | Queries, joins, indexes, LLM calls ని log చేయడం, safe text-to-SQL |
| **Python for Data & ML** | NumPy, Pandas, scikit-learn, మీ మొదటి ML model |
| **Math & Machine Learning Foundations** | Vectors, probability, loss, gradient descent, ముఖ్యమైన algorithms |
| **Applied Machine Learning** | Boosting, అరుదుగా జరిగేవి, thresholds, forecasting, recommendations |
| **Unsupervised Learning & Anomaly Detection** | Clustering, PCA, మామూలుగా లేనివాటిని పట్టుకోవడం |
| **Deep Learning with PyTorch** | Neural networks, backpropagation, పూర్తి training loop |
| **Natural Language Processing (NLP)** | TF-IDF, BERT, text లో పేర్లు వెతకడం, చిన్న model ఆ, LLM ఆ |
| **Python for GenAI Applications** | FastAPI, APIs, LLMs ని పిలవడం, structured outputs, embeddings, pytest |

> **ఎలా practice చేయాలి?** Python 3.12 లేదా కొత్తది install చేయండి. Examples ని ఒక file లో (ఉదా. `practice.py`) type చేసి `python practice.py` కొట్టండి. లేదా `python` అని మాత్రమే కొట్టి, ఒక్కో line try చేయండి. చదవడం కంటే మీ చేత్తో type చేస్తేనే బాగా వస్తుంది.

---

## 1. Python Syntax & Data Types {#1-python-syntax--data-types}

**Syntax** అంటే code రాసే rules. Language కి grammar ఉన్నట్టు, Python కి syntax.

Python లో అన్నిటికంటే ప్రత్యేకమైన rule: **line ముందు ఉన్న spaces కి అర్థం ఉంటుంది.** వేరే languages లో code ని గుంపుగా చేయడానికి `{ }` వాడతారు. Python లో line ముందు spaces (మామూలుగా 4) వాడతారు. దీన్ని **indentation** అంటారు. ఇది అందం కోసం కాదు. తప్పుగా పెడితే code పనిచేయదు.

```python
temperature = 30

if temperature > 25:
    print("It's hot")        # indented: runs only when the condition is true
    print("Drink water")     # also inside the if-block
print("Done")                # not indented: always runs
```

`#` తో మొదలయ్యేవి comments. Python వాటిని పట్టించుకోదు. Code **ఏం** చేస్తుందో కాదు, **ఎందుకు** చేస్తుందో రాయడానికి వాడండి.

### Variables, ముఖ్యమైన data types {#variables-and-the-basic-data-types}

**Variable** అంటే ఒక value కి మనం పెట్టే పేరు. డబ్బా మీద label అంటించినట్టు. `=` తో చేస్తాం:

| Type | Example | దేనికి? |
|---|---|---|
| `int` | `42`, `-7` | పూర్తి numbers (లెక్కలు, IDs) |
| `float` | `3.14`, `0.7` | Point ఉన్న numbers (scores, probabilities) |
| `str` | `"hello"`, `'GPU'` | Text (prompts, model జవాబులు, file paths) |
| `bool` | `True`, `False` | అవును/కాదు |
| `None` | `None` | "ఇంకా ఏమీ లేదు" |

```python
model_name = "fraud-detector"     # str
max_tokens = 500                  # int
temperature = 0.7                 # float
streaming = True                  # bool
last_error = None                 # NoneType

print(type(temperature))          # <class 'float'>
```

AI లో strings చాలా ముఖ్యం. Prompts, documents, model జవాబులు అన్నీ text ఏ కదా. **f-strings** తో text మధ్యలో values పెట్టొచ్చు. ఇవి రోజూ వాడతారు:

```python
user = "Asha"
tokens_used = 1234
print(f"{user} used {tokens_used} tokens")          # Asha used 1234 tokens
print(f"Cost: ${tokens_used * 0.000002:.4f}")       # Cost: $0.0025  (.4f = 4 decimal places)
```

### Type ని బట్టే ఏం చేయొచ్చో తెలుస్తుంది {#types-decide-which-operations-make-sense}

ప్రతి value ఏ type ఓ Python కి తెలుసు. అర్థం లేని పని చెప్తే చేయదు:

```python
count = 5
label = "items: "

print(label + str(count))   # ✅ "items: 5"  (convert the int to text first)
print(label + count)        # ❌ TypeError: can only concatenate str (not "int") to str
print(int("42") + 1)        # ✅ 43  (convert text to a number)
```

ఇది మంచిదే. తప్పు జవాబు ఇచ్చి ఊరుకునే బదులు, స్పష్టమైన error ఇచ్చి ఆపేస్తుంది.

---

## 2. Lists, Tuples, Sets & Dictionaries {#2-lists-tuples-sets--dictionaries}

ఎక్కువ values ని ఒకేచోట పెట్టుకోవడానికి ఈ నాలుగు వాడతాం. సరైనది ఎంచుకుంటే code సింపుల్ గా, fast గా ఉంటుంది.

| Structure | ఎలా రాయాలి | వరుస ఉంటుందా? | మార్చొచ్చా? | ఒకటే రెండుసార్లు? | దేనిలాంటిది? |
|---|---|---|---|---|---|
| **List** | `[1, 2, 3]` | అవును | అవును | ఉండొచ్చు | To-do list |
| **Tuple** | `(1, 2, 3)` | అవును | కాదు | ఉండొచ్చు | Seal వేసిన కవర్ |
| **Set** | `{1, 2, 3}` | కాదు | అవును | ఉండదు | Guest list, ఒక పేరు ఒక్కసారే |
| **Dictionary** | `{"a": 1}` | అవును (పెట్టిన వరుస) | అవును | Keys ఒక్కసారే | Phone contacts |

### Lists {#lists}

వరుసగా ఉండేవి, మార్చగలిగేవి. Position (**index**) **0** నుంచి మొదలవుతుంది, 1 నుంచి కాదు. కొత్తవాళ్లు ఇక్కడ తడబడతారు.

```python
models = ["gpt-5-mini", "claude-sonnet", "llama-3"]

print(models[0])        # "gpt-5-mini"  (first item)
print(models[-1])       # "llama-3"     (last item)
print(models[0:2])      # ["gpt-5-mini", "claude-sonnet"]  (a "slice": items 0 and 1)

models.append("mistral")    # add to the end
models.remove("llama-3")    # remove by value
print(len(models))          # 3
```

### Tuples {#tuples}

List లాంటిదే, కానీ చేశాక **మార్చలేం**. కలిసి ఉండాల్సినవి, మారకూడనివి ఇందులో పెట్టండి. ఉదా. image width, height.

```python
image_size = (224, 224)
width, height = image_size      # "unpacking": width = 224, height = 224
image_size[0] = 512             # ❌ TypeError: tuples can't be changed
```

### Sets {#sets}

**ఒక్కోటి ఒక్కసారే** ఉంటుంది, వరుస ఉండదు. Duplicates తీసేయడానికి, "ఇది ఉందా?" అని fast గా చూడటానికి బాగుంటుంది.

```python
tags = ["ml", "python", "ml", "docker", "python"]
unique_tags = set(tags)
print(unique_tags)              # {'ml', 'python', 'docker'}  (order may vary)

allowed = {"admin", "ml-engineer"}
print("admin" in allowed)       # True (very fast, even for huge sets)
```

### Dictionaries {#dictionaries}

**Key → value** జంటలు. Position తో కాదు, పేరుతో వెతుకుతాం. Phone లో పేరు కొడితే number వచ్చినట్టు. AI పనిలో అన్నిటికంటే ముఖ్యమైనది ఇదే. ఎందుకంటే దాదాపు అన్ని APIs (LLM APIs కూడా) వాడే JSON, Python లో నేరుగా dictionary అవుతుంది.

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

> **సులువుగా గుర్తుపెట్టుకోండి:** వరుసగా ఉండాలంటే **list**, పేరుతో వెతకాలంటే **dict**, duplicates వద్దంటే **set**, మారకూడని చిన్న గుంపు అయితే **tuple**.

---

## 3. Conditions & Loops {#3-conditions--loops}

ఇవి లేకపోతే program ప్రతిసారీ అదే పని అదే వరుసలో చేస్తుంది. **Conditions** తో నిర్ణయాలు తీసుకుంటుంది. **Loops** తో పనిని మళ్లీ మళ్లీ చేస్తుంది.

### Conditions: `if`, `elif`, `else` {#conditions-if-elif-else}

"వాన పడుతుంటే గొడుగు తీసుకో, లేకపోతే వద్దు" అన్నట్టే:

```python
cpu_usage = 85

if cpu_usage > 90:
    print("CRITICAL: scale up now")
elif cpu_usage > 70:
    print("WARNING: getting busy")
else:
    print("OK")
```

`and`, `or`, `not` తో conditions ని కలపొచ్చు:

```python
if status_code == 429 or status_code >= 500:
    print("Temporary error: retry later")
```

### `for` loops: ఒక్కోదానికి ఒకసారి {#for-loops-once-per-item}

```python
documents = ["intro.md", "setup.md", "faq.md"]

for doc in documents:
    print(f"Processing {doc}")

for i in range(3):        # range(3) gives 0, 1, 2
    print(f"Attempt {i + 1}")
```

### `while` loops: condition నిజంగా ఉన్నంతసేపు {#while-loops-as-long-as-a-condition-is-true}

```python
attempts = 0
success = False

while not success and attempts < 3:
    attempts += 1                          # same as: attempts = attempts + 1
    print(f"Calling the API (attempt {attempts})")
    success = attempts == 2                # pretend the second attempt works
```

Loop ని control చేయడానికి రెండు ఉన్నాయి. `break` అంటే loop ఆపేయి. `continue` అంటే దీన్ని వదిలేసి తర్వాతదానికి వెళ్లు.

```python
for line in ["ok", "", "ok", "ERROR", "ok"]:
    if line == "":
        continue          # skip empty lines
    if line == "ERROR":
        print("Found an error, stopping")
        break             # stop the whole loop
    print(line)
```

AI పనిలో loops అన్ని చోట్లా ఉంటాయి: RAG కోసం ప్రతి document చదవడం (Week 7), training examples అన్నీ చూడటం, fail అయిన API call మళ్లీ try చేయడం.

> **ఆగని loops తో జాగ్రత్త:** `while` condition ఎప్పటికీ `False` అవ్వకపోతే, loop ఆగదు. లోపల ఏదో ఒకటి దాన్ని ఆపే వైపు తీసుకెళ్లాలి (పైన `attempts < 3` లాగా). ఇరుక్కుపోతే `Ctrl+C` కొట్టండి.

---

## 4. Functions {#4-functions}

**Function** అంటే ఒక పని చేసే code కి పేరు పెట్టి ఉంచడం. ఒకసారి రాసి, కావాల్సినప్పుడల్లా ఆ పేరుతో పిలవొచ్చు. Mixer లాంటిది: లోపల ఏం జరుగుతుందో ప్రతిసారీ ఆలోచించక్కర్లేదు, వేస్తే వస్తుంది.

ఎందుకు ముఖ్యం? అవే 10 lines ని ఐదు చోట్ల copy చేశారనుకోండి. Bug దొరికితే ఐదు చోట్లా సరిచేయాలి, ఒకటి మర్చిపోతారు కూడా. Function అయితే ఒక్కచోట సరిచేస్తే చాలు.

```python
def estimate_tokens(text: str) -> int:
    """Roughly estimate how many tokens a piece of text uses.
    Rule of thumb for English: about 4 characters per token."""
    return max(1, len(text) // 4)

print(estimate_tokens("Hello, how are you today?"))   # 6
```

ఇందులో భాగాలు:

- `def` తో మొదలవుతుంది, తర్వాత function పేరు.
- Brackets లో ఉన్నవి **parameters** (ఇక్కడ `text`). అంటే inputs.
- మూడు quotes మధ్య ఉన్నది **docstring**. ఇది ఏం చేస్తుందో చెప్తుంది.
- `return` result ని తిరిగి ఇస్తుంది. `return` లేకపోతే `None` వస్తుంది.

### Default, keyword arguments {#default-and-keyword-arguments}

```python
def call_model(prompt: str, model: str = "gpt-5-mini", temperature: float = 0.7) -> str:
    return f"[{model} @ {temperature}] answer to: {prompt}"

call_model("Hi")                               # uses the defaults
call_model("Hi", temperature=0.0)              # keyword argument: override just one
call_model(prompt="Hi", model="llama-3")       # keywords make calls self-explanatory
```

ఒక input ఇవ్వకపోతే default value వాడుకుంటుంది. పేరుతో ఇస్తే (`temperature=0.0`) చదివేవాళ్లకి కూడా స్పష్టంగా ఉంటుంది.

> **కొత్తవాళ్లు పడే trap:** Default గా `[]` లేదా `{}` ఎప్పుడూ పెట్టకండి (`def f(items=[])`). ప్రతి call కీ **అదే list** వాడుతుంది, పాతవి కూడా అందులో ఉండిపోతాయి. `items=None` పెట్టి, లోపల కొత్త list చేయండి.

ఒక function **ఒకే పని** చేయాలి, పేరు చూస్తే ఆ పని తెలియాలి (`load_config`, `clean_text`, `send_alert`). అలాంటివి test చేయడం, debug చేయడం సులువు.

---

## 5. Modules & Packages {#5-modules--packages}

**Module** అంటే ఒక Python file, అంతే. అందులో రాసినదాన్ని వేరే file లోకి **import** చేసుకోవచ్చు.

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

**Package** అంటే modules ఉన్న folder. Python తో పాటే చాలా modules వస్తాయి (**standard library**). ఇంకా కావాలంటే **PyPI** అనే store లో లక్షల packages ఉన్నాయి. Phone కి Play Store ఉన్నట్టు.

```python
import json                       # standard library: read/write JSON
import os                         # standard library: environment variables, files
from pathlib import Path          # standard library: file paths
from datetime import datetime     # standard library: dates and times

api_key = os.environ.get("OPENAI_API_KEY")   # read secrets from environment variables, never hard-code them
config = json.loads(Path("config.json").read_text())
```

ఈ course లో వచ్చే packages: `numpy`, `pandas`, `scikit-learn`, `fastapi`, `pydantic`, `requests`/`httpx`, `openai`, `torch`. AI లో Python ముందుండటానికి ముఖ్య కారణం ఇదే. ఏదీ మొదటి నుంచి కట్టక్కర్లేదు.

> **పనికొచ్చే pattern:** `if __name__ == "__main__":` కింద రాసిన code, ఆ file ని మీరు నేరుగా run చేసినప్పుడే (`python main.py`) పనిచేస్తుంది. వేరే file import చేస్తే run అవ్వదు. అలా ఒకే file ని module గా, script గా రెండు రకాలుగా వాడొచ్చు.

---

## 6. Exception Handling {#6-exception-handling}

Program నడుస్తుండగా ఏదో ఒకటి తేడా కొడుతుంది: file ఉండదు, network పోతుంది, API error ఇస్తుంది, user ఏదో తప్పు type చేస్తారు. అప్పుడు Python ఒక **exception** ఇస్తుంది. ఎవరూ పట్టుకోకపోతే program అక్కడే ఆగిపోయి, error (traceback) చూపిస్తుంది.

`try` / `except` తో, ఆగిపోకుండా ఏం చేయాలో మనమే చెప్పొచ్చు:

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

పూర్తి రూపం ఇది:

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

మంచి అలవాట్లు:

| ❌ వద్దు | ✅ ఇలా చేయండి |
|---|---|
| `except:` లేదా `except Exception: pass` (ప్రతి bug ని దాచేస్తుంది) | మీరు ఊహించే errors ని **పేరుతో** పట్టుకోండి |
| Error వస్తే ఊరుకోవడం | Log చేయండి, లేదా స్పష్టమైన message తో మళ్లీ raise చేయండి |
| మొత్తం program ని ఒకే పెద్ద `try` లో పెట్టడం | Fail అయ్యే lines చుట్టూ చిన్న `try` పెట్టండి |

ఏదైనా తప్పుగా ఉంటే మీరే exception ఇవ్వొచ్చు:

```python
def set_temperature(value: float) -> float:
    if not 0.0 <= value <= 2.0:
        raise ValueError(f"temperature must be between 0 and 2, got {value}")
    return value
```

Production AI systems కి ఇది చాలా అవసరం. ఒక API call fail అయితే మళ్లీ try చేయాలి, లేదా వేరే దారి చూడాలి, లేదా మంచి message చూపించాలి. అందరికీ app పడిపోకూడదు.

---

## 7. List & Dictionary Comprehensions {#7-list--dictionary-comprehensions}

చిన్న loop ని **ఒకే line** లో రాసే పద్ధతి ఇది.

```python
numbers = [1, 2, 3, 4, 5]

# The loop way
doubled = []
for n in numbers:
    doubled.append(n * 2)

# The comprehension way: same result
doubled = [n * 2 for n in numbers]               # [2, 4, 6, 8, 10]
```

ఎడమ నుంచి చదవండి: "`numbers` లో ఉన్న ప్రతి `n` కి, `n * 2` ఇవ్వు." `if` తో filter కూడా పెట్టొచ్చు:

```python
evens = [n for n in numbers if n % 2 == 0]       # [2, 4]

chunks = ["  Intro text ", "", "  Setup guide  ", "   "]
clean_chunks = [c.strip() for c in chunks if c.strip()]   # ["Intro text", "Setup guide"]
```

**Dictionary** కి కూడా ఇలాగే, `key: value` తో:

```python
models = ["gpt-5-mini", "llama-3", "mistral"]
name_lengths = {m: len(m) for m in models}       # {'gpt-5-mini': 10, 'llama-3': 7, 'mistral': 7}

scores = {"doc1": 0.91, "doc2": 0.42, "doc3": 0.78}
relevant = {doc: s for doc, s in scores.items() if s > 0.5}   # {'doc1': 0.91, 'doc3': 0.78}
```

Python code లో ఇవి ఎక్కడ చూసినా కనిపిస్తాయి. ఒక్క జాగ్రత్త: మరీ పొడవుగా, గజిబిజిగా అయితే మామూలు loop రాయండి. **తెలివిగా ఉండటం కంటే చదవగలిగేలా ఉండటం ముఖ్యం.**

---

## 8. Virtual Environments & `pip` {#8-virtual-environments--pip}

**`pip`** తో packages install చేస్తాం. PyPI నుంచి download చేస్తుంది:

```bash
pip install requests
pip install "fastapi==0.115.*"     # pin a version range
pip list                           # what's installed?
```

### Virtual environment ఎందుకు? {#the-problem-virtual-environments-solve}

Project A కి `pandas 1.5` కావాలి. Project B కి `pandas 2.2` కావాలి. రెండూ ఒకే Python లో install చేస్తే, ఏదో ఒకటి పాడవుతుంది. **Virtual environment** ("venv") అంటే ప్రతి project కి విడిగా ఒక packages folder. ఒకే వంటగది కాకుండా, ఇంటికొక వంటగది ఉన్నట్టు. Week 1 లో containers ఆలోచనే, చిన్న స్థాయిలో.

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

ఈ అలవాట్లు మీకు గంటల కొద్దీ టైమ్ మిగులుస్తాయి:

- **ప్రతి project మొదట్లోనే** ఒక venv చేయండి.
- `.venv/` ని `.gitignore` లో పెట్టండి. దాని బదులు `requirements.txt` (లేదా `pyproject.toml`) ని commit చేయండి.
- Versions ని fix చేయండి. లేకపోతే ఏదో library కొత్త version వచ్చి మీ project ఒక రోజు ఉన్నట్టుండి పాడవుతుంది. Week 1 లో చూసిన security కి కూడా ఇది మంచిది.

> **కొత్త tool:** చాలా teams ఇప్పుడు **`uv`** వాడుతున్నాయి. ఇది చాలా fast (`uv venv`, `uv pip install ...`, `uv add ...`). Poetry కూడా popular. అన్నీ చేసేది `venv` + `pip` పనే.

---

## 9. Type Hints {#9-type-hints}

Python లో variable ఏ type ఓ చెప్పాల్సిన పని లేదు. సులువే, కానీ ఒక function కి ఏం ఇవ్వాలో చూడగానే తెలియదు. **Type hints** అంటే "ఇక్కడ ఈ type రావాలి" అని రాసే labels:

```python
def count_words(text: str) -> int:
    return len(text.split())

def average(scores: list[float]) -> float:
    return sum(scores) / len(scores)

def find_user(user_id: int) -> dict | None:     # returns a dict, or None if not found
    ...
```

ఎక్కువగా వాడేవి:

| Hint | అర్థం |
|---|---|
| `str`, `int`, `float`, `bool` | మామూలు types |
| `list[str]` | Strings ఉన్న list |
| `dict[str, float]` | Keys strings, values floats |
| `tuple[int, int]` | సరిగ్గా రెండు ints |
| `str \| None` | String లేదా `None` (Python 3.10+) |

**ముఖ్యం:** Run అయ్యేటప్పుడు Python వీటిని **check చేయదు**. తప్పు type ఇచ్చినా function call దగ్గర ఎవరూ ఆపరు. Error తర్వాత, function లోపల ఎక్కడో వస్తుంది:

```python
count_words(123)   # ❌ AttributeError: 'int' object has no attribute 'split'  (the hint didn't stop us)
```

మరి ఉపయోగం ఏంటి? వీటిని చదివే **tools** ఉన్నాయి:

- **మీ editor** (VS Code, PyCharm) autocomplete ఇస్తుంది, type చేస్తుండగానే తప్పులు చూపిస్తుంది.
- `mypy`, `pyright` లాంటి **type checkers** run చేయకముందే bugs పట్టుకుంటాయి. చాలా teams వీటిని CI లో పెడతాయి (Week 1).
- **Pydantic, FastAPI** (తర్వాత pages) అయితే నిజంగా ఈ hints ని వాడి data ని check చేస్తాయి.

Project పెద్దదయ్యేకొద్దీ, type hints ఎప్పుడూ పాతబడని documentation లా పనికొస్తాయి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Syntax & types** | Line ముందు spaces ముఖ్యం. `int`, `float`, `str`, `bool`, `None` |
| **Data structures** | List (వరుస), tuple (మారదు), set (ఒక్కసారే), dict (key → value) |
| **Conditions & loops** | నిర్ణయానికి `if`/`elif`/`else`, మళ్లీ చేయడానికి `for`/`while` |
| **Functions** | పేరు పెట్టి మళ్లీ మళ్లీ వాడుకునే code |
| **Modules & packages** | వేరే files, standard library, PyPI నుంచి code తెచ్చుకోవడం |
| **Exceptions** | Errors ని `try`/`except` తో పట్టుకోవడం |
| **Comprehensions** | ఒకే line లో lists, dicts, filter తో కూడా |
| **venv & pip** | Project కి విడి packages, fix చేసిన versions |
| **Type hints** | Editors, checkers, Pydantic వాడుకునే labels |

ఈ page లో నేర్చుకున్న దాదాపు అన్నీ వాడే ఒక చిన్న program:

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

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మిగతా course అంతా ఈ basics తోనే కడతాం.** ప్రతి library, framework, AI system లోపల ఉండేది ఈ ముక్కలే.

తర్వాత **Advanced Python for AI** లో, నిజమైన AI frameworks వాడే features చూద్దాం: classes, dataclasses, generators, decorators, context managers, async, Pydantic.
