---
title: "Open-Source Models with Hugging Face"
description: "Find, evaluate, quantize, and run open models with the Hugging Face Hub, Transformers, chat templates, datasets, and Gradio demos."
weight: 55
toc: true
---

## The Big Picture First

So far this week, you've used models through a provider's API. That's like eating at a restaurant: quick, excellent, and someone else runs the kitchen. This page is about **cooking at home**: downloading open models and running them in your own code.

**Hugging Face** is where most of that happens. The simplest description is "**GitHub for AI models**." It has two halves:

| Part | What it is |
|---|---|
| **The Hub** | A website hosting models, datasets, and demo apps |
| **The libraries** | Python packages for using them: `transformers`, `datasets`, `peft`, and more |

```text
 Hugging Face Hub ──download──► your machine or server ──► transformers ──► your app
 (models, datasets)             (cached after first use)
```

Why bother, when APIs are so easy?

- **Privacy:** data never leaves your servers.
- **Control:** the model doesn't change unless you change it.
- **Specialists:** small models for embeddings, re-ranking, or classification can be fast and cheap.
- **Fine-tuning:** Week 14 starts from an open model.

> **How to practice:** the examples on this page use small models. They run on an ordinary laptop, though generating text without a GPU is slow. A free Google Colab notebook with a GPU also works well.

```bash
pip install torch transformers accelerate datasets sentence-transformers gradio
```

---

## 1. Finding a Model on the Hub

Every model has a name like `organization/model-name`, for example `Qwen/Qwen2.5-0.5B-Instruct`. Reading one:

| Part of the name | Meaning |
|---|---|
| `Qwen/` | Who published it |
| `0.5B` | Size: 0.5 billion parameters |
| `Instruct` (or `it`, `chat`) | Trained to follow instructions. Without it, you have a **base** model that only continues text |
| `GGUF`, `AWQ`, `FP8` | A compressed (quantized) version |

### Read the model card first

The **model card** is the model's README. Before using a model, check:

| Check | Why |
|---|---|
| **License** | Not every "open" model allows commercial use |
| **Intended use and limitations** | It may be wrong for your task or language |
| **Context length** | Will your documents fit? |
| **Training data and cut-off** | What it knows, and possible privacy concerns |
| **Who published it** | Prefer the original organization over an unknown re-upload |

### Download safely

- Prefer **safetensors** files. Older pickle-based files can run code when they're loaded.
- Be careful with `trust_remote_code=True`: it runs Python code from the model's repository on **your** machine. Only use it after reading that code.
- In production, **pin a revision** (a specific commit) with `revision="..."`, so the model can't change under you.

Some models are **gated**: you accept the terms on the website, then run `hf auth login` with an access token. Treat that token like a password.

---

## 2. Pipelines: The Easiest Start

A **pipeline** wraps the three steps (prepare the text, run the model, read the output) into one call:

```python
from transformers import pipeline

classifier = pipeline(
    "text-classification",
    model="distilbert/distilbert-base-uncased-finetuned-sst-2-english",
)
print(classifier("The new dashboard is wonderful!"))
# [{'label': 'POSITIVE', 'score': 0.99...}]
```

This model is tiny, quick even on a CPU, and costs nothing per call. For simple, high-volume classification, that can beat calling a large LLM.

For chat models, use `text-generation` and pass messages, just like with an API:

```python
from transformers import pipeline

chat = pipeline(
    "text-generation",
    model="Qwen/Qwen2.5-0.5B-Instruct",
    dtype="auto",             # use the number format the model was saved in
    device_map="auto",        # use a GPU if there is one
)

messages = [{"role": "user", "content": "Explain Docker in one sentence."}]
result = chat(messages, max_new_tokens=80)
print(result[0]["generated_text"][-1]["content"])
```

> **Following an older tutorial?** Transformers version 5 removed the old `summarization`, `translation`, and `question-answering` pipelines. Use `text-generation` with a chat model instead. It also prefers `dtype` over the older `torch_dtype`.

---

## 3. What Happens Inside: Tokenizer + Model

Now the same thing, step by step:

```python
from transformers import AutoModelForCausalLM, AutoTokenizer

name = "Qwen/Qwen2.5-0.5B-Instruct"
tokenizer = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, dtype="auto", device_map="auto")

messages = [
    {"role": "system", "content": "You are a concise teacher."},
    {"role": "user", "content": "What is Kubernetes?"},
]

# 1. Messages → the exact text format this model was trained on → token IDs
inputs = tokenizer.apply_chat_template(
    messages,
    add_generation_prompt=True,      # "now it's the assistant's turn"
    return_dict=True,
    return_tensors="pt",
).to(model.device)

# 2. Generate new token IDs
output = model.generate(**inputs, max_new_tokens=100)

# 3. Token IDs → text, skipping the prompt part
new_tokens = output[0][inputs["input_ids"].shape[1]:]
print(tokenizer.decode(new_tokens, skip_special_tokens=True))
```

### Chat templates matter

Each model family marks up conversations in its own way, with special tokens such as `<|im_start|>`. `apply_chat_template` uses the correct format automatically. Writing it by hand, or mixing up formats, is a very common cause of "this open model is terrible." The model isn't bad; it's reading a format it has never seen.

---

## 4. Will It Fit? Memory & Quantization

A model's weights need roughly:

```text
memory (GB) ≈ parameters (billions) × bytes per parameter
```

| Precision | Bytes per parameter | 7B model | 70B model |
|---|---|---|---|
| 16-bit | 2 | ~14 GB | ~140 GB |
| 8-bit | 1 | ~7 GB | ~70 GB |
| 4-bit | 0.5 | ~3.5 GB | ~35 GB |

Add at least 20% for working memory, and more for long contexts or many users at once (the KV cache, Week 13).

**Quantization** stores each number with fewer bits. It's like saving a photo as a smaller JPEG: slightly less exact, usually hard to notice. 8-bit is nearly always safe. 4-bit is often fine, but test it on **your** task.

To load in 4-bit (this needs `pip install bitsandbytes`, and works best with an NVIDIA GPU):

```python
import torch
from transformers import AutoModelForCausalLM, BitsAndBytesConfig

model = AutoModelForCausalLM.from_pretrained(
    "Qwen/Qwen2.5-7B-Instruct",
    quantization_config=BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_compute_dtype=torch.bfloat16,
    ),
    device_map="auto",
)
```

---

## 5. Embedding & Re-ranking Models

Many of the most useful open models don't generate text at all. An **embedding** model turns text into a vector:

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

docs = ["Reset your password in Settings.", "Our office is in Berlin."]
doc_vectors = model.encode(docs)
query_vector = model.encode("I can't log in")

print(model.similarity(query_vector, doc_vectors))   # the first document should score higher
```

There are no API costs and no data leaves your machine. You'll use models like this, plus **re-rankers** that sort search results more carefully, in Week 7.

---

## 6. Datasets

The `datasets` library loads public or private data in one line:

```python
from datasets import load_dataset

reviews = load_dataset("stanfordnlp/imdb", split="train[:100]")   # the first 100 rows
print(reviews[0]["text"][:80], reviews[0]["label"])

short = reviews.filter(lambda row: len(row["text"]) < 1000)
print(len(short))
```

For very large datasets, add `streaming=True` to read rows as you need them instead of downloading everything. Datasets have licenses and cards too, so check them before training on the data.

---

## 7. Choosing a Model

**Step 1: filter by your hard limits.** License, language, context length, and the memory you have.

**Step 2: shortlist with benchmarks, carefully.**

| Benchmark type | Tells you | Be careful because |
|---|---|---|
| General knowledge (e.g. MMLU-Pro) | Broad ability | Test questions may have leaked into training data |
| Coding (e.g. SWE-bench) | Solving real code issues | Results depend heavily on the agent setup around the model |
| Human preference (e.g. LMArena) | Which answers people like | People may prefer style over accuracy |
| Embeddings (MTEB) | Search and similarity quality | Pick the score for **your** task, not the average |

**Step 3: test the final 2 or 3 on your own examples.** A model that's third on a leaderboard may be first on your data. Week 10 shows how to build that test.

---

## 8. Sharing a Demo with Gradio

**Gradio** turns a Python function into a web page. It's perfect for showing a colleague something today:

```python
import gradio as gr
from transformers import pipeline

chat = pipeline("text-generation", model="Qwen/Qwen2.5-0.5B-Instruct", dtype="auto", device_map="auto")

def as_text(content):
    """Gradio may give a plain string or a list of parts, so handle both."""
    if isinstance(content, str):
        return content
    return "".join(part.get("text", "") for part in content)

def respond(message, history):
    past = [{"role": m["role"], "content": as_text(m["content"])} for m in history]
    messages = past + [{"role": "user", "content": message}]
    return chat(messages, max_new_tokens=200)[0]["generated_text"][-1]["content"]

gr.ChatInterface(respond, title="My first open-model chatbot").launch()
```

Run it and open the local address it prints. You can host it for free on **Hugging Face Spaces**, which makes a good portfolio piece. (**Streamlit** is a popular alternative for data-heavy dashboards.)

Demo tools are for demos. For real users, build a proper frontend and API (Weeks 2 and 16).

---

## 9. From Notebook to Production

| Tool | Best for |
|---|---|
| **transformers** | Learning, experiments, fine-tuning |
| **Ollama** | Running models on your own computer |
| **vLLM / SGLang** | Serving many users quickly on GPUs (Week 13) |
| **Hosted inference providers** | Open models through an API, with no servers to run |

`transformers` isn't designed to serve hundreds of users at the same time. vLLM is, and because it offers an OpenAI-compatible API, your application code barely changes.

**Is self-hosting cheaper?** Only if you keep the GPU busy. A GPU costs the same per hour whether it handles one request or ten thousand. For low or uneven traffic, paying per token usually wins.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **The Hub** | GitHub for models, datasets, and demos |
| **Model card** | Check the license, limits, and publisher before anything else |
| **Pipeline** | The quickest way to run a model |
| **Chat template** | The exact conversation format a model expects |
| **Quantization** | Fewer bits per number, so much less memory |
| **sentence-transformers** | Free, local embeddings |
| **Choosing a model** | Hard limits, then benchmarks, then your own tests |
| **Gradio and Spaces** | Share a working demo in minutes |

The key idea: **open models give you control and privacy, in exchange for running things yourself.** Good engineers are comfortable with both open models and APIs, and choose based on the problem.

That wraps up Week 6. You now understand how LLMs work, how to call them, how to instruct them, how to manage what they see, and how to run open ones yourself. But a model still only knows its training data and what's in its context. In **Week 7**, you'll fix that with **RAG (Retrieval-Augmented Generation)**: connecting models to your own documents, so they can answer accurately about things they were never trained on.
