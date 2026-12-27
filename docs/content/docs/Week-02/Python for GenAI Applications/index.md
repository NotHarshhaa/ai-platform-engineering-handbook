---
title: "Python for GenAI Applications"
description: "Build production GenAI services with FastAPI, REST API integrations, structured JSON handling, async clients, and vector database workflows."
weight: 40
toc: true
---

## The Big Picture First

This last page of Week 2 is where the Python skills come together into something practical: the code that powers a **GenAI application**. A typical one looks like this:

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

A helpful analogy: your service is a **restaurant front desk**. It takes orders in a standard format (the API), checks they make sense (validation), passes them to specialist kitchens (the LLM provider, the vector database), checks what comes back before serving it, and handles many customers at once (async).

Every section on this page is one of those pieces:

| Section | Piece of the application |
|---|---|
| 1. FastAPI | The web API your users call |
| 2. REST API integration | Calling other services over HTTP |
| 3. JSON handling | The data format everything speaks |
| 4. LLM API integration | Calling a language model |
| 5. Structured outputs | Getting reliable, typed data out of an LLM |
| 6. Embeddings & vector DBs | Searching your own documents by meaning |
| 7. Async LLM applications | Serving many users and calls at once |
| 8. Testing with pytest | Proving it all works, automatically |

This page is a hands-on **first look**. Later weeks go deep on each topic: LLM APIs and prompting in Week 6, RAG and vector databases in Week 7, agents in Week 8, and tool calling in Week 9. You'll also use FastAPI again in Week 3 to serve an ML model.

```bash
pip install fastapi "uvicorn[standard]" httpx pydantic openai chromadb pytest pytest-asyncio
```

---

## 1. FastAPI

**FastAPI** is a modern Python framework for building web APIs. It's the most popular choice for AI services because:

- It uses **type hints and Pydantic** (previous pages) to validate requests automatically.
- It supports **async** natively, which suits slow LLM calls.
- It generates **interactive documentation** for free.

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

Run it and try it:

```bash
uvicorn main:app --reload          # or: fastapi dev main.py
# Open http://127.0.0.1:8000/docs for interactive docs where you can send test requests

curl -X POST http://127.0.0.1:8000/summarize \
  -H "Content-Type: application/json" \
  -d '{"text": "Kubernetes schedules containers across a cluster of machines.", "max_words": 10}'
```

What FastAPI does for you:

| You write | FastAPI does |
|---|---|
| `req: SummarizeRequest` | Parses the JSON body and validates it; sends a clear **422** error if invalid |
| `response_model=SummarizeResponse` | Validates and documents what you return |
| `raise HTTPException(...)` | Returns a proper HTTP error with your message |
| Type hints everywhere | Builds the `/docs` page automatically |

The `/health` endpoint isn't decoration: it's what the Kubernetes probes from Week 1 call to check that the service is alive.

---

## 2. REST API Integration

Your service will also **call** other services: a weather API, an internal user service, an LLM provider. Most use **REST**: you send an HTTP request to a URL and get back JSON.

| Method | Meaning | Example |
|---|---|---|
| `GET` | Read something | `GET /users/42` |
| `POST` | Create something or run an action | `POST /summarize` |
| `PUT` / `PATCH` | Replace / update something | `PATCH /users/42` |
| `DELETE` | Remove something | `DELETE /users/42` |

Status codes tell you what happened:

| Code | Meaning | What to do |
|---|---|---|
| `200`–`299` | Success | Use the response |
| `400`, `422` | Your request was invalid | Fix the request; retrying won't help |
| `401`, `403` | Not authenticated / not allowed | Check your API key and permissions |
| `404` | Not found | Check the URL or ID |
| `429` | Too many requests (rate limited) | Wait and retry |
| `500`–`599` | Server-side error | Retry with backoff; it may be temporary |

**`httpx`** is a modern HTTP library that supports both normal and async code (the older, very popular `requests` library is sync only):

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

Retrying temporary failures with **exponential backoff** (wait 1s, 2s, 4s, …):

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

> **Three rules for calling other services:** always set a **timeout**, only retry errors that can be **temporary**, and never put API keys in your code or Git repository (load them from environment variables or a secrets manager).

---

## 3. JSON & API Handling

**JSON** (JavaScript Object Notation) is the text format almost every API uses. It maps directly onto Python types:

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

Handling real responses safely:

```python
usage = data.get("usage", {})                       # a missing key gives a default, not a crash
total = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
```

For anything important, **validate with Pydantic** instead of trusting the raw dictionary. One line both parses and checks:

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

Two common gotchas: JSON requires **double quotes** (`{'a': 1}` is not valid JSON), and some Python types (like `datetime`) can't be converted by `json.dumps` without help. Pydantic's `model_dump_json()` handles those for you.

---

## 4. LLM API Integration

Calling an LLM is just a REST call with a convenient **SDK** (software development kit) on top. Most providers use a similar **chat format**: a list of messages, each with a **role**.

| Role | Purpose |
|---|---|
| `system` | Instructions for how the model should behave |
| `user` | What the person asked |
| `assistant` | What the model answered before (for multi-turn conversations) |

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

Other providers (Anthropic, Google, Mistral, local models via Ollama) have very similar SDKs, and many offer an OpenAI-compatible endpoint. Week 6 compares them.

### Conversations are just lists

The API **doesn't remember** anything between calls. To have a conversation, you send the whole history each time:

```python
history = [{"role": "system", "content": "You are a helpful assistant."}]

def chat(user_text: str) -> str:
    history.append({"role": "user", "content": user_text})
    reply = client.chat.completions.create(model="gpt-5-mini", messages=history)
    answer = reply.choices[0].message.content
    history.append({"role": "assistant", "content": answer})
    return answer
```

This is also why long conversations get more expensive: every call resends all previous messages as input tokens.

### Streaming

Instead of waiting for the full answer, you can show text as it's generated. The SDK returns an **iterator** (the generators idea from the previous page):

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

Production essentials, covered in depth in Week 6: handle `429` rate limits with backoff (the SDK retries some errors automatically), set timeouts, track token usage and cost, and never expose your API key to a browser or mobile app (calls go through **your** backend).

---

## 5. Structured Outputs

Free text is fine for chat, but code needs **data**: if you ask an LLM to extract a ticket's priority, you want `"high"` in a field, not a paragraph. **Structured outputs** make the model return JSON that matches a schema you define, and you describe that schema with a **Pydantic model**:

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

| Approach | Reliability |
|---|---|
| "Please reply in JSON" in the prompt | ❌ Often almost-JSON: extra text, missing fields, wrong types |
| JSON mode | ⚠️ Valid JSON, but not necessarily **your** fields |
| **Structured outputs with a schema** | ✅ Output matches your schema, then Pydantic validates it |

Even with structured outputs, keep validating: the **shape** is guaranteed, but the **content** can still be wrong (a hallucinated value in a perfectly valid field). `Literal[...]` and `Field(...)` constraints help keep values within allowed options. Structured outputs are also the foundation of **tool calling**, where the model fills in the arguments for one of your functions (Week 9).

---

## 6. Embeddings & Vector Database Integration

LLMs only know what was in their training data. To answer questions about **your** documents, you need to find the relevant pieces and put them in the prompt. That's **RAG** (retrieval-augmented generation), the subject of Week 7. Its two building blocks:

- An **embedding** is a list of numbers (a vector) that represents the **meaning** of a text. Texts with similar meanings get similar vectors, even if they share no words ("reset my password" ≈ "I forgot my login").
- A **vector database** stores those vectors and quickly finds the ones closest to a query vector.

```text
Indexing (once):   documents ──► embedding model ──► vectors ──► vector DB
Query (each time): question ──► embedding model ──► vector ──► "find nearest" ──► top documents ──► LLM prompt
```

Creating embeddings:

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

Storing and searching them with **Chroma**, a simple open-source vector database that runs inside your Python process:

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

The final RAG step is to put the retrieved text into the prompt ("Answer using only this context: …") and call the LLM as in section 4. Week 7 covers chunking documents, choosing embedding models, production vector databases (Qdrant, pgvector, Pinecone and others), and measuring retrieval quality.

> **One rule to remember:** always embed the documents and the queries with the **same** embedding model. Vectors from different models live in different "spaces" and can't be compared.

---

## 7. Async LLM Applications

An LLM call takes seconds, mostly spent **waiting** on the network. As the previous page showed, `async` lets one program wait on many calls at once. Most SDKs ship an async client:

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

These three articles take about as long as the slowest one, not three times as long. With ten articles, the limit of 5 means they run in roughly two rounds, which is still far faster than one by one.

### Async inside FastAPI

FastAPI runs `async def` endpoints on an event loop, so one server process can handle many users waiting on LLM calls at the same time:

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

The most common mistake in async apps:

| ❌ Inside `async def` | Why it's bad | ✅ Use instead |
|---|---|---|
| `OpenAI()` (sync client), `requests.get()`, `time.sleep()` | Blocks the whole event loop; every other user waits | `AsyncOpenAI()`, `httpx.AsyncClient()`, `await asyncio.sleep()` |
| Heavy CPU work (e.g. running a local model) | Same problem: nothing else runs | Use a plain `def` endpoint (FastAPI runs it in a thread pool) or a separate worker |

---

## 8. Testing with `pytest`

How do you know your service still works after a change? **Automated tests**, run on every push by the CI pipelines from Week 1. **pytest** is Python's standard testing tool: write functions whose names start with `test_`, use plain `assert`, and run `pytest`.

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

### Testing the FastAPI app

FastAPI's `TestClient` sends requests to your app without starting a real server:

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

### Don't call the real LLM in unit tests

Real LLM calls are slow, cost money, need secrets in CI, and give **different answers each time**. In unit tests, replace the LLM with a **fake** that returns a fixed answer, using pytest's `monkeypatch` fixture:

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

Async functions can be tested with the `pytest-asyncio` plugin by marking a test `@pytest.mark.asyncio` and writing it as `async def`.

| Kind of test | What it checks | Calls the real LLM? |
|---|---|---|
| **Unit tests** | Your own logic: parsing, validation, prompt building | ❌ No, use fakes |
| **API tests** | Endpoints, status codes, error handling | ❌ No, use fakes |
| **Evaluations ("evals")** | Is the LLM's **answer quality** good enough? | ✅ Yes, on a fixed set of examples, scored automatically |

Evaluations are a different discipline from unit tests, because LLM output varies; Week 10 covers them in depth.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **FastAPI** | Typed, auto-validated, auto-documented web APIs |
| **REST integration** | `httpx` with timeouts, `raise_for_status`, and retries for temporary errors |
| **JSON handling** | `json.loads` / `json.dumps`, validated with Pydantic |
| **LLM APIs** | A list of role-tagged messages in, text and token usage out |
| **Structured outputs** | A Pydantic schema in, a validated Python object out |
| **Embeddings & vector DBs** | Search your documents by meaning, the core of RAG |
| **Async LLM apps** | `AsyncOpenAI`, `gather`, semaphores, and `async def` endpoints |
| **pytest** | Automated tests with fakes for the LLM; evals for answer quality |

The key idea: **a GenAI application is mostly ordinary, well-engineered Python around a model call.** Validation, error handling, async I/O, and tests are what turn a demo into a service people can rely on.

That wraps up Week 2. You can now write Python, query databases, work with data, explain how models learn, and build a small AI-powered API. In **Week 3**, we'll put a machine learning model through its full production life: tracking experiments with MLflow, packaging and serving it with FastAPI and containers, automating it with CI/CD for ML, and monitoring it with data validation and drift detection.
