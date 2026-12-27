---
title: "Python for GenAI Applications"
description: "FastAPI, REST APIs, LLM calls, structured outputs, embeddings, vector databases, async, pytest తో నిజమైన GenAI service కట్టడం."
weight: 40
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 2 లో ఇది చివరి page. ఇప్పటిదాకా నేర్చుకున్న Python అంతా కలిపి ఒక నిజమైన పనికి వాడదాం: **GenAI application** నడిపే code. మామూలుగా ఇలా ఉంటుంది:

```text
 User / frontend
      │  HTTP request (JSON)
      ▼
 ┌────────────── Your FastAPI service ──────────────┐
 │ 1. Validate the request          (Pydantic)      │
 │ 2. Find relevant documents       (embeddings +   │
 │                                   vector DB)     │
 │ 3. Call the LLM                  (provider SDK,  │
 │                                   async)         │
 │ 4. Validate the LLM's answer     (structured     │
 │                                   output)        │
 │ 5. Return JSON                                   │
 └──────────────────────────────────────────────────┘
      ▲
      └── tested automatically with pytest in CI (Week 1)
```

మీ service ని hotel front desk అనుకోండి. Orders ఒకే పద్ధతిలో తీసుకుంటుంది (API), అవి సరిగ్గా ఉన్నాయా చూస్తుంది (validation), వేరు వేరు kitchens కి పంపుతుంది (LLM provider, vector database), వచ్చినదాన్ని వడ్డించే ముందు check చేస్తుంది, ఒకేసారి చాలామందిని చూసుకుంటుంది (async).

ఈ page లో ప్రతి section అందులో ఒక ముక్క:

| Section | Application లో ఏ భాగం? |
|---|---|
| 1. FastAPI | Users పిలిచే web API |
| 2. REST API integration | వేరే services ని HTTP ద్వారా పిలవడం |
| 3. JSON handling | అందరూ మాట్లాడుకునే data format |
| 4. LLM API integration | Language model ని పిలవడం |
| 5. Structured outputs | LLM నుంచి నమ్మదగిన, సరైన ఆకారం ఉన్న data తీసుకోవడం |
| 6. Embeddings & vector DBs | మీ documents ని అర్థాన్ని బట్టి వెతకడం |
| 7. Async LLM applications | ఒకేసారి చాలా users, చాలా calls |
| 8. Testing with pytest | అన్నీ పనిచేస్తున్నాయని automatic గా నిరూపించడం |

ఇది చేత్తో చేసి చూసే **మొదటి పరిచయం**. తర్వాత వారాల్లో ఒక్కోటి లోతుగా వస్తుంది: LLM APIs, prompting Week 6 లో, RAG, vector databases Week 7 లో, agents Week 8 లో, tool calling Week 9 లో. Week 3 లో ML model ని serve చేయడానికి కూడా FastAPI వాడతాం.

```bash
pip install fastapi "uvicorn[standard]" httpx pydantic openai chromadb pytest pytest-asyncio
```

---

## 1. FastAPI {#1-fastapi}

Web APIs కట్టడానికి **FastAPI** ఒక కొత్త తరం Python framework. AI services కి ఎక్కువమంది ఇదే వాడతారు. ఎందుకంటే:

- **Type hints, Pydantic** (ముందు pages) వాడి requests ని తనే check చేస్తుంది.
- **Async** ని బాగా support చేస్తుంది, slow LLM calls కి ఇది కావాలి.
- **Documentation page** ని free గా తయారుచేస్తుంది.

```python
# main.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Summary Service")

class SummarizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20_000)
    max_words: int = Field(default=50, ge=10, le=300)

class SummarizeResponse(BaseModel):
    summary: str
    word_count: int

@app.get("/health")
def health() -> dict:
    return {"status": "ok"}

@app.post("/summarize", response_model=SummarizeResponse)
def summarize(req: SummarizeRequest) -> SummarizeResponse:
    words = req.text.split()
    if len(words) < 5:
        raise HTTPException(status_code=422, detail="Text is too short to summarize")
    summary = " ".join(words[: req.max_words])      # placeholder: a real service would call an LLM
    return SummarizeResponse(summary=summary, word_count=len(summary.split()))
```

Run చేసి చూడండి:

```bash
uvicorn main:app --reload          # or: fastapi dev main.py
# Open http://127.0.0.1:8000/docs for interactive docs where you can send test requests

curl -X POST http://127.0.0.1:8000/summarize \
  -H "Content-Type: application/json" \
  -d '{"text": "Kubernetes schedules containers across a cluster of machines.", "max_words": 10}'
```

`/docs` page తెరిస్తే, browser నుంచే test requests పంపొచ్చు. తప్పకుండా try చేయండి.

FastAPI మీ కోసం ఏం చేస్తుంది?

| మీరు రాసేది | FastAPI చేసేది |
|---|---|
| `req: SummarizeRequest` | JSON చదివి check చేస్తుంది, తప్పైతే స్పష్టమైన **422** error ఇస్తుంది |
| `response_model=SummarizeResponse` | మీరు తిరిగి ఇచ్చేదాన్ని కూడా check చేసి, document చేస్తుంది |
| `raise HTTPException(...)` | మీ message తో సరైన HTTP error ఇస్తుంది |
| అన్ని చోట్లా type hints | `/docs` page ని తనే తయారుచేస్తుంది |

`/health` endpoint అలంకారం కోసం కాదు. Service బతికే ఉందా అని Week 1 లో చూసిన Kubernetes probes పిలిచేది దీన్నే.

---

## 2. REST API Integration {#2-rest-api-integration}

మీ service కూడా వేరే services ని **పిలుస్తుంది**: weather API, company లోపలి user service, LLM provider. ఎక్కువ services **REST** వాడతాయి: ఒక URL కి HTTP request పంపితే, JSON తిరిగి వస్తుంది.

| Method | అర్థం | Example |
|---|---|---|
| `GET` | చదవడం | `GET /users/42` |
| `POST` | కొత్తది చేయడం, లేదా ఒక పని నడపడం | `POST /summarize` |
| `PUT` / `PATCH` | మొత్తం మార్చడం / కొంచెం మార్చడం | `PATCH /users/42` |
| `DELETE` | తీసేయడం | `DELETE /users/42` |

ఏం జరిగిందో status code చెప్తుంది:

| Code | అర్థం | ఏం చేయాలి? |
|---|---|---|
| `200`–`299` | బాగానే జరిగింది | Response వాడుకోండి |
| `400`, `422` | మీ request తప్పు | Request సరిచేయండి. మళ్లీ అదే పంపితే లాభం లేదు |
| `401`, `403` | Login లేదు / అనుమతి లేదు | API key, permissions చూడండి |
| `404` | దొరకలేదు | URL లేదా ID చూడండి |
| `429` | చాలా ఎక్కువ requests (rate limit) | కొంచెం ఆగి మళ్లీ try చేయండి |
| `500`–`599` | అవతలి server లో సమస్య | ఆగి ఆగి మళ్లీ try చేయండి, తాత్కాలికం కావచ్చు |

సులువుగా గుర్తుపెట్టుకోండి: **4xx అంటే ఎక్కువగా మన తప్పు, 5xx అంటే వాళ్ల తప్పు.**

**`httpx`** ఒక కొత్త తరం HTTP library. మామూలు code, async code రెండిటికీ పనిచేస్తుంది. (పాత, బాగా popular అయిన `requests` లో async లేదు.)

```python
import os
import httpx

def get_user(user_id: int) -> dict:
    response = httpx.get(
        f"https://api.example.com/users/{user_id}",
        headers={"Authorization": f"Bearer {os.environ['EXAMPLE_API_KEY']}"},   # secrets from env vars
        timeout=10.0,                       # never wait forever
    )
    response.raise_for_status()             # turn 4xx/5xx into an exception
    return response.json()                  # parse the JSON body into a dict
```

తాత్కాలిక సమస్యలకి **exponential backoff** తో మళ్లీ try చేయండి (1s, 2s, 4s అని ఆగుతూ). Phone busy వస్తే వెంటనే మళ్లీ మళ్లీ కొట్టకుండా, కొంచెం కొంచెం ఎక్కువ ఆగి చేసినట్టు:

```python
import time

RETRYABLE = {429, 500, 502, 503, 504}

def get_with_retry(url: str, attempts: int = 4) -> dict:
    for attempt in range(attempts):
        try:
            r = httpx.get(url, timeout=10.0)
            if r.status_code not in RETRYABLE:
                r.raise_for_status()        # a 400/401/404 won't get better by retrying
                return r.json()
        except (httpx.ConnectError, httpx.ReadTimeout):
            pass                            # network problem: worth retrying
        if attempt < attempts - 1:
            time.sleep(2 ** attempt)        # wait 1, 2, then 4 seconds between tries
    raise RuntimeError(f"Gave up on {url} after {attempts} attempts")
```

> **వేరే services పిలిచేటప్పుడు మూడు rules:** ఎప్పుడూ **timeout** పెట్టండి. **తాత్కాలికమైన** errors కే మళ్లీ try చేయండి. API keys ని code లో కానీ Git లో కానీ ఎప్పుడూ పెట్టకండి (environment variables లేదా secrets manager నుంచి తీసుకోండి).

---

## 3. JSON & API Handling {#3-json--api-handling}

**JSON** (JavaScript Object Notation) దాదాపు ప్రతి API వాడే text format. Python types కి నేరుగా సరిపోతుంది:

| JSON | Python |
|---|---|
| `{"key": "value"}` (object) | `dict` |
| `[1, 2, 3]` (array) | `list` |
| `"text"` | `str` |
| `42`, `3.14` | `int`, `float` |
| `true` / `false` | `True` / `False` |
| `null` | `None` |

```python
import json

text = '{"model": "gpt-5-mini", "usage": {"input_tokens": 12, "output_tokens": 30}, "tags": ["faq"]}'

data = json.loads(text)                     # JSON text → Python dict  ("load string")
print(data["usage"]["output_tokens"])       # 30

data["cached"] = False
print(json.dumps(data, indent=2))           # Python dict → pretty JSON text  ("dump string")

with open("result.json", "w") as f:
    json.dump(data, f)                      # write to a file (no "s")
```

`loads`, `dumps` చివర్లో ఉన్న "s" అంటే string. Text తో పని అయితే "s" ఉంటుంది, file తో అయితే ఉండదు.

నిజమైన responses ని జాగ్రత్తగా చదవడం:

```python
usage = data.get("usage", {})                       # a missing key gives a default, not a crash
total = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
```

ముఖ్యమైన వాటికి, మామూలు dictionary ని నమ్మకండి, **Pydantic తో check చేయండి**. ఒకే line చదువుతుంది, check కూడా చేస్తుంది:

```python
from pydantic import BaseModel

class Usage(BaseModel):
    input_tokens: int
    output_tokens: int

class ApiResult(BaseModel):
    model: str
    usage: Usage
    tags: list[str] = []

result = ApiResult.model_validate_json(text)   # raises ValidationError if the shape is wrong
print(result.usage.output_tokens)              # 30, with editor autocomplete
```

రెండు చిన్న traps: JSON లో **double quotes** తప్పనిసరి (`{'a': 1}` సరైన JSON కాదు). `datetime` లాంటి కొన్ని Python types ని `json.dumps` నేరుగా మార్చలేదు. Pydantic `model_dump_json()` వాటిని మీ కోసం చూసుకుంటుంది.

---

## 4. LLM API Integration {#4-llm-api-integration}

LLM ని పిలవడం అంటే మామూలు REST call ఏ, పైన సులువైన ఒక **SDK** (software development kit) ఉంటుంది. ఎక్కువ providers ఒకేలాంటి **chat format** వాడతాయి: messages list, ఒక్కోదానికి ఒక **role**.

| Role | దేనికి? |
|---|---|
| `system` | Model ఎలా ప్రవర్తించాలో instructions |
| `user` | మనిషి అడిగింది |
| `assistant` | Model ఇంతకు ముందు చెప్పింది (మాటలు కొనసాగడానికి) |

```python
from openai import OpenAI

client = OpenAI()      # reads the OPENAI_API_KEY environment variable automatically

response = client.chat.completions.create(
    model="gpt-5-mini",             # example model name; check the provider's current list
    messages=[
        {"role": "system", "content": "You are a concise DevOps tutor. Answer in 2 sentences."},
        {"role": "user", "content": "What is a Docker image?"},
    ],
)

print(response.choices[0].message.content)
print(response.usage)               # token counts: this is what you pay for
```

వేరే providers (Anthropic, Google, Mistral, Ollama తో మీ సొంత machine లో models) SDKs కూడా ఇలాగే ఉంటాయి. చాలామంది OpenAI-compatible endpoint కూడా ఇస్తారు. Week 6 లో వీటిని పోలుస్తాం.

### Conversation అంటే ఒక list మాత్రమే {#conversations-are-just-lists}

రెండు calls మధ్య API కి **ఏమీ గుర్తుండదు**. ప్రతిసారీ కొత్త మనిషితో మాట్లాడినట్టే. అందుకే conversation కావాలంటే, ప్రతిసారీ పాత మాటలన్నీ పంపాలి:

```python
history = [{"role": "system", "content": "You are a helpful assistant."}]

def chat(user_text: str) -> str:
    history.append({"role": "user", "content": user_text})
    reply = client.chat.completions.create(model="gpt-5-mini", messages=history)
    answer = reply.choices[0].message.content
    history.append({"role": "assistant", "content": answer})
    return answer
```

Chat పొడవయ్యేకొద్దీ ఖర్చు పెరిగేది ఇందుకే. ప్రతి call లో పాత messages అన్నీ input tokens గా మళ్లీ వెళ్తాయి.

### Streaming {#streaming}

పూర్తి జవాబు కోసం ఆగకుండా, వస్తుండగానే చూపించొచ్చు. SDK ఒక **iterator** ఇస్తుంది (Advanced Python page లో చూసిన generators ఆలోచనే):

```python
stream = client.chat.completions.create(
    model="gpt-5-mini",
    messages=[{"role": "user", "content": "Explain Kubernetes in 3 short paragraphs."}],
    stream=True,
)
for chunk in stream:
    piece = chunk.choices[0].delta.content
    if piece:
        print(piece, end="", flush=True)
```

Production కి కావాల్సినవి (Week 6 లో లోతుగా చూస్తాం): `429` వస్తే ఆగి మళ్లీ try చేయండి (కొన్ని errors కి SDK తనే చేస్తుంది), timeouts పెట్టండి, tokens, ఖర్చు గమనించండి. API key ని browser కి కానీ mobile app కి కానీ ఎప్పుడూ ఇవ్వకండి, calls **మీ** backend నుంచే వెళ్లాలి.

---

## 5. Structured Outputs {#5-structured-outputs}

Chat కి మామూలు text సరిపోతుంది. కానీ code కి **data** కావాలి. Ticket priority అడిగితే, ఒక paragraph కాదు, ఒక field లో `"high"` అని రావాలి. తెల్ల కాగితం మీద రాయమనకుండా, గళ్లు ఉన్న form ఇచ్చి నింపమన్నట్టు. **Structured outputs** తో model మీరు చెప్పిన schema ప్రకారమే JSON ఇస్తుంది. ఆ schema ని **Pydantic model** తో చెప్తారు:

```python
from typing import Literal
from openai import OpenAI
from pydantic import BaseModel

class TicketTriage(BaseModel):
    category: Literal["billing", "bug", "feature_request", "other"]
    priority: Literal["low", "medium", "high"]
    summary: str

client = OpenAI()

completion = client.chat.completions.parse(      # older SDK versions: client.beta.chat.completions.parse
    model="gpt-5-mini",
    messages=[
        {"role": "system", "content": "Classify the support ticket."},
        {"role": "user", "content": "I was charged twice this month and need a refund ASAP!"},
    ],
    response_format=TicketTriage,                 # the SDK turns the Pydantic model into a JSON schema
)

message = completion.choices[0].message
if message.refusal:                               # the model can decline to answer
    print("Refused:", message.refusal)
else:
    triage: TicketTriage = message.parsed         # a real, validated Pydantic object
    print(triage.category, triage.priority)       # billing high
```

| పద్ధతి | ఎంత నమ్మొచ్చు? |
|---|---|
| Prompt లో "దయచేసి JSON ఇవ్వు" అనడం | ❌ చాలాసార్లు పక్కాగా రాదు: అదనపు text, లేని fields, తప్పు types |
| JSON mode | ⚠️ సరైన JSON ఏ, కానీ **మీ** fields ఉంటాయని గ్యారంటీ లేదు |
| **Schema తో structured outputs** | ✅ మీ schema కి సరిపోతుంది, తర్వాత Pydantic check చేస్తుంది |

అయినా check చేయడం ఆపకండి. **ఆకారం** కి గ్యారంటీ ఉంది, కానీ **లోపల ఉన్నది** తప్పు అవ్వొచ్చు (సరైన field లో కల్పించిన value). `Literal[...]`, `Field(...)` తో ఏ values రావొచ్చో హద్దు పెట్టొచ్చు. **Tool calling** కి కూడా ఇదే పునాది: మీ function కి కావాల్సిన arguments ని model నింపుతుంది (Week 9).

---

## 6. Embeddings & Vector Database Integration {#6-embeddings--vector-database-integration}

LLM కి తన training data లో ఉన్నదే తెలుసు. **మీ** documents గురించి అడగాలంటే, సరిపోయే ముక్కలు వెతికి prompt లో పెట్టాలి. దీన్నే **RAG** (retrieval-augmented generation) అంటారు, Week 7 అంతా దీని గురించే. దానికి రెండు ముక్కలు కావాలి:

- **Embedding:** ఒక text **అర్థాన్ని** చెప్పే numbers list (vector). అర్థం దగ్గరగా ఉంటే vectors కూడా దగ్గరగా ఉంటాయి, ఒక్క పదం కలవకపోయినా ("reset my password" ≈ "I forgot my login").
- **Vector database:** ఆ vectors ని దాచి, మీ ప్రశ్నకి దగ్గరగా ఉన్నవి తొందరగా వెతుకుతుంది.

```text
Indexing (once):   documents ──► embedding model ──► vectors ──► vector DB
Query (each time): question ──► embedding model ──► vector ──► "find nearest" ──► top documents ──► LLM prompt
```

Embeddings చేయడం:

```python
from openai import OpenAI
client = OpenAI()

docs = [
    "To reset your password, open Settings > Security and click 'Reset password'.",
    "Invoices are emailed on the first day of each month.",
    "Our API rate limit is 100 requests per minute per key.",
]

result = client.embeddings.create(model="text-embedding-3-small", input=docs)
vectors = [item.embedding for item in result.data]
print(len(vectors[0]))      # 1536 numbers per text for this model
```

వాటిని **Chroma** లో దాచి వెతుకుదాం. ఇది మీ Python program లోపలే నడిచే సింపుల్ open-source vector database:

```python
import chromadb

db = chromadb.Client()                                  # in-memory; PersistentClient(path=...) saves to disk
collection = db.get_or_create_collection("help_center")

collection.add(
    ids=["doc1", "doc2", "doc3"],
    documents=docs,
    embeddings=vectors,                                 # (Chroma can also compute embeddings itself)
)

question = "I forgot my login, what do I do?"
q_vec = client.embeddings.create(model="text-embedding-3-small", input=[question]).data[0].embedding

hits = collection.query(query_embeddings=[q_vec], n_results=1)
print(hits["documents"][0])     # ["To reset your password, open Settings > Security ..."]
```

ప్రశ్నలో "password" అనే పదమే లేదు, అయినా సరైన document దొరికింది. అదే embeddings గొప్పతనం.

RAG లో చివరి step: దొరికిన text ని prompt లో పెట్టి ("ఈ context మాత్రమే వాడి జవాబు చెప్పు: …"), section 4 లో లాగే LLM ని పిలవడం. Documents ని ముక్కలు చేయడం, embedding models ఎంచుకోవడం, production vector databases (Qdrant, pgvector, Pinecone లాంటివి), search ఎంత బాగుందో కొలవడం, ఇవన్నీ Week 7 లో.

> **ఒక్క rule గుర్తుంచుకోండి:** documents కి, questions కి ఎప్పుడూ **ఒకే** embedding model వాడండి. వేరు వేరు models vectors ని పోల్చలేం. ఒకటి కిలోమీటర్లలో, ఇంకోటి కిలోల్లో కొలిచినట్టు ఉంటుంది.

---

## 7. Async LLM Applications {#7-async-llm-applications}

LLM call కి కొన్ని seconds పడుతుంది, ఎక్కువ సమయం network కోసం **ఎదురుచూడటమే**. Advanced Python page లో చూసినట్టు, `async` తో ఒకే program చాలా calls కోసం ఒకేసారి ఎదురుచూడగలదు. ఎక్కువ SDKs లో async client ఉంటుంది:

```python
import asyncio
from openai import AsyncOpenAI

client = AsyncOpenAI()
limit = asyncio.Semaphore(5)          # at most 5 calls in flight, to respect rate limits

async def summarize(text: str) -> str:
    async with limit:
        r = await client.chat.completions.create(
            model="gpt-5-mini",
            messages=[{"role": "user", "content": f"Summarize in one sentence:\n\n{text}"}],
        )
        return r.choices[0].message.content

async def main():
    articles = ["...article 1...", "...article 2...", "...article 3..."]
    summaries = await asyncio.gather(*(summarize(a) for a in articles))
    for s in summaries:
        print("-", s)

asyncio.run(main())
```

ఇక్కడ 5 calls దాకా ఒకేసారి నడుస్తాయి. అంటే కొన్ని articles ఉంటే, అన్నిటికీ కలిపి పట్టే సమయం దాదాపు అన్నిటికంటే slow గా ఉన్న ఒక్కదాని సమయమే. 5 కంటే ఎక్కువ ఉంటే మిగతావి తమ వంతు కోసం ఆగుతాయి, అయినా ఒక్కొక్కటిగా చేయడం కంటే చాలా fast.

### FastAPI లోపల async {#async-inside-fastapi}

FastAPI `async def` endpoints ని event loop మీద నడుపుతుంది. అందుకే ఒకే server process, LLM కోసం ఎదురుచూస్తున్న చాలా users ని ఒకేసారి చూసుకోగలదు:

```python
from fastapi import FastAPI
from openai import AsyncOpenAI
from pydantic import BaseModel

app = FastAPI()
client = AsyncOpenAI()

class Question(BaseModel):
    text: str

@app.post("/ask")
async def ask(q: Question) -> dict:
    r = await client.chat.completions.create(
        model="gpt-5-mini",
        messages=[{"role": "user", "content": q.text}],
    )
    return {"answer": r.choices[0].message.content}
```

Async apps లో ఎక్కువమంది చేసే తప్పు:

| ❌ `async def` లోపల ఇవి | ఎందుకు తప్పు? | ✅ దీని బదులు |
|---|---|---|
| `OpenAI()` (sync client), `requests.get()`, `time.sleep()` | Event loop మొత్తం ఆగిపోతుంది, మిగతా users అందరూ ఆగాలి | `AsyncOpenAI()`, `httpx.AsyncClient()`, `await asyncio.sleep()` |
| CPU ఎక్కువ వాడే పని (ఉదా. local model నడపడం) | అదే సమస్య: ఇంకేదీ నడవదు | మామూలు `def` endpoint (FastAPI దాన్ని thread pool లో నడుపుతుంది), లేదా విడి worker |

---

## 8. Testing with `pytest` {#8-testing-with-pytest}

ఏదైనా మార్చాక service ఇంకా పనిచేస్తోందని ఎలా తెలుస్తుంది? **Automated tests** తో. Week 1 లో చూసిన CI pipelines ప్రతి push కి వీటిని నడుపుతాయి. Python లో అందరూ వాడే testing tool **pytest**: `test_` తో మొదలయ్యే functions రాయండి, మామూలు `assert` వాడండి, `pytest` అని కొట్టండి.

```python
# test_text_utils.py
import pytest
from text_utils import clean_text

def test_clean_text_collapses_whitespace():
    assert clean_text("  Hello    WORLD ") == "hello world"

@pytest.mark.parametrize("raw, expected", [      # one test, many cases
    ("A", "a"),
    ("  spaced  out  ", "spaced out"),
    ("", ""),
])
def test_clean_text_cases(raw, expected):
    assert clean_text(raw) == expected

def test_temperature_validation():
    from pydantic import ValidationError
    from models import ChatRequest
    with pytest.raises(ValidationError):          # assert that an error IS raised
        ChatRequest(prompt="hi", temperature=5)
```

```bash
pytest -v            # run all tests, showing each one
pytest -k clean      # only tests whose names contain "clean"
```

### FastAPI app ని test చేయడం {#testing-the-fastapi-app}

FastAPI `TestClient` తో నిజమైన server మొదలుపెట్టకుండానే requests పంపొచ్చు:

```python
# test_main.py
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}

def test_summarize_rejects_empty_text():
    r = client.post("/summarize", json={"text": ""})
    assert r.status_code == 422                    # Pydantic validation kicked in
```

### Unit tests లో నిజమైన LLM ని పిలవకండి {#dont-call-the-real-llm-in-unit-tests}

నిజమైన LLM calls slow, డబ్బు ఖర్చు, CI లో secrets కావాలి, **ప్రతిసారీ వేరే జవాబు** వస్తుంది. అందుకే unit tests లో LLM బదులు ఎప్పుడూ ఒకే జవాబు ఇచ్చే **fake** పెట్టండి. సినిమా fight లో నిజమైన కత్తి కాకుండా అట్ట కత్తి వాడినట్టు. దీనికి pytest `monkeypatch` fixture వాడతాం:

```python
# app.py
def call_llm(prompt: str) -> str:
    ...                                   # the real API call

def answer_question(question: str) -> dict:
    answer = call_llm(f"Answer briefly: {question}")
    return {"question": question, "answer": answer.strip()}
```

```python
# test_app.py
import app

def test_answer_question_strips_whitespace(monkeypatch):
    monkeypatch.setattr(app, "call_llm", lambda prompt: "  Paris  ")   # fake LLM
    result = app.answer_question("Capital of France?")
    assert result == {"question": "Capital of France?", "answer": "Paris"}
```

Async functions ని `pytest-asyncio` plugin తో test చేయొచ్చు: test మీద `@pytest.mark.asyncio` పెట్టి, `async def` గా రాయండి.

| Test రకం | ఏం చూస్తుంది? | నిజమైన LLM ని పిలుస్తుందా? |
|---|---|---|
| **Unit tests** | మీ సొంత logic: parsing, validation, prompt తయారీ | ❌ లేదు, fakes వాడండి |
| **API tests** | Endpoints, status codes, errors | ❌ లేదు, fakes వాడండి |
| **Evaluations ("evals")** | LLM **జవాబు ఎంత బాగుంది**? | ✅ అవును, fix చేసిన examples మీద, automatic గా మార్కులు |

LLM జవాబు మారుతూ ఉంటుంది కాబట్టి, evaluations అనేవి unit tests కంటే వేరే విద్య. Week 10 లో లోతుగా చూద్దాం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **FastAPI** | Types తో, తనే check చేసే, తనే document చేసే web APIs |
| **REST integration** | `httpx`, timeouts, `raise_for_status`, తాత్కాలిక errors కి retries |
| **JSON handling** | `json.loads` / `json.dumps`, Pydantic తో check |
| **LLM APIs** | Roles ఉన్న messages list ఇస్తే, text, token usage వస్తాయి |
| **Structured outputs** | Pydantic schema ఇస్తే, check చేసిన Python object వస్తుంది |
| **Embeddings & vector DBs** | Documents ని అర్థాన్ని బట్టి వెతకడం, RAG కి గుండె |
| **Async LLM apps** | `AsyncOpenAI`, `gather`, semaphores, `async def` endpoints |
| **pytest** | LLM బదులు fakes తో automated tests, జవాబు quality కి evals |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **GenAI application అంటే ఎక్కువ భాగం మామూలు, బాగా రాసిన Python ఏ, మధ్యలో ఒక model call.** Validation, error handling, async, tests, ఇవే ఒక demo ని జనం నమ్మే service గా మారుస్తాయి.

Week 2 అయిపోయింది! ఇప్పుడు మీరు Python రాయగలరు, database ని ప్రశ్నలు అడగగలరు, data తో పని చేయగలరు, models ఎలా నేర్చుకుంటాయో చెప్పగలరు, చిన్న AI API కట్టగలరు. **Week 3** లో ఒక machine learning model ని మొదటి నుంచి production దాకా తీసుకెళ్దాం: MLflow తో experiments, FastAPI, containers తో serving, ML కి CI/CD, data validation, drift detection తో monitoring.
