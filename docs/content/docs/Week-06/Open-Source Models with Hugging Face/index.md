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

### A five-minute check, step by step

Say you need a small model that answers support questions in English and Hindi. You search the Hub and find a promising name with "8B-Instruct" in it. Before you download 16 GB, go through this:

1. **Who published it?** The original lab, or a stranger's copy? Open the organization's page.
2. **License.** Read the actual license, not only the word "open". Some allow commercial use only below a certain number of users. Some forbid certain uses.
3. **Languages.** Hindi is missing from the card? Then it may still "speak" Hindi, just badly. Test it.
4. **Size on disk.** Look at the **Files** tab and add up the `.safetensors` files. That's your download, and roughly the memory you'll need.
5. **Is anybody using it?** Many downloads and recent discussions mean that the problems are known, and often solved.

### Where do 16 GB go?

The first time you load a model, it's downloaded into a cache folder in your home directory (`~/.cache/huggingface`). Later loads read it from there. Two practical effects:

- Your disk fills up quietly. `hf cache` commands show what's stored, and you can move the folder with the environment variable `HF_HOME`.
- In a container, the cache is **gone** after a restart, so the model is downloaded again every time. Put the cache on a volume that survives.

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

### What does a score of 0.99 mean?

The model picks between the labels it was trained on, and the score says how strongly it prefers one. It's **not** a promise that the answer is right 99% of the time.

Try a sentence that fits neither label, such as "The meeting is at 3 pm." This model knows only POSITIVE and NEGATIVE, so it has to choose one of them, often with a high score. It has no way to say "neither". Before you trust any classifier, feed it a few sentences that **don't belong**, and see what happens.

### Send many texts at once

Calling the pipeline in a loop, one text at a time, wastes most of a GPU. Pass a list instead:

```python
texts = ["Love it", "Too slow", "Works as expected"] * 100
results = classifier(texts, batch_size=32)
print(len(results))       # 300
```

The GPU works on 32 texts side by side, nearly as fast as on one. If you run out of memory, use a smaller batch size. On a CPU the gain is small.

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

### What the model really reads

Your neat list of messages becomes one long text. For this Qwen model, it looks like this:

```text
<|im_start|>system
You are a concise teacher.<|im_end|>
<|im_start|>user
What is Kubernetes?<|im_end|>
<|im_start|>assistant
```

Look at the last line. The text stops right after "assistant", and the model does the only thing it can do: continue the text. That's what `add_generation_prompt=True` adds. Without it, the model may write another **user** question instead of an answer. When an open model behaves strangely, print this text first: `tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)`.

### The settings that change the answer

| Setting | Effect |
|---|---|
| `max_new_tokens` | The longest allowed answer. If sentences stop in the middle, raise it |
| `do_sample=False` | Always take the most likely token: the same answer every time. Good for tests and extraction |
| `do_sample=True, temperature=0.7` | More variety. Good for writing |
| `repetition_penalty=1.1` | Helps when a small model repeats itself again and again |

How does the model know when to stop? It produces a special "end" token, here `<|im_end|>`. Base models rarely do that. They just keep writing, which is one more sign that you've downloaded the wrong version.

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

### Working it out for your own GPU

You have a gaming card with 12 GB, and you'd like to run an 8B model:

| Option | Weights | With 20% extra | Fits in 12 GB? |
|---|---|---|---|
| 16-bit | 16 GB | 19 GB | ❌ |
| 8-bit | 8 GB | 9.6 GB | ✅ For short chats |
| 4-bit | 4 GB | 4.8 GB | ✅ With plenty of room for long texts |

What about a 70B model in 4-bit? About 42 GB. That needs two 24 GB cards, or one with 48 GB. Now you can read any model's size and know in ten seconds whether it's worth downloading.

### "CUDA out of memory"

Everyone meets this error. Try these in order, and stop as soon as it works:

1. **Is something else using the GPU?** Check `nvidia-smi`. An old notebook often still holds the previous model. Restart it.
2. **Shorten the work:** a smaller batch, a shorter prompt, and a lower `max_new_tokens`.
3. **Quantize** to 8-bit, then to 4-bit.
4. **Choose a smaller model.** A good 3B model at full precision can beat an 8B model that's been squeezed too hard.

With `device_map="auto"`, parts that don't fit are moved to the normal memory, or even to disk. It works, but it can be ten times slower or worse. If your answers arrive one word per second, this is probably why.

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

### Two traps with embedding models

**Texts that are too long are cut off.** The small model above reads only the first 256 tokens, roughly 200 English words. Give it a three-page document, and it silently ignores nearly all of it. No error, just poor search results. Look up `model.max_seq_length`, and keep your chunks below it.

**Some models want a label in front.** Certain families expect `query: ` before a question and `passage: ` before a document, because they were trained that way. Leave it out, and the quality drops without any warning. The model card tells you.

### Why two kinds of model?

An embedding model reads the question and the document **separately**, so all documents can be prepared in advance, and searching a million of them takes milliseconds. A **re-ranker** reads the question and one document **together**. It understands much better whether they match, but it has to run again for each pair.

So they work as a team, like hiring: the embedding model quickly sorts 10,000 CVs down to 50, and the re-ranker carefully interviews those 50.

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

### The three steps on a real case

**Task:** summarize customer calls inside a bank. The data may not leave the building, and there's one GPU with 24 GB.

1. **Hard limits.** The license must allow commercial use. Calls can be 10,000 tokens long, so at least a 16K context. In 24 GB, that means up to about 8B in 16-bit, or something larger in 4-bit. Out of thousands of models, perhaps ten are left.
2. **Shortlist.** Take the three best of those ten on summarizing and instruction following, and ignore their maths scores.
3. **Your own test.** Pick 30 real calls with the names removed. Let two colleagues compare the summaries **without knowing which model wrote which**. Count missing facts and invented facts.

Often the result of step 3 isn't the leaderboard's order. In this story, the second-ranked model wins because the "best" one keeps adding polite phrases the bank doesn't want.

Write down **why** you chose it, with the test results. A better model appears every few months, and then you only need to repeat step 3 with the same 30 calls.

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

### The same model on your laptop and in production

Here's how the tools hand over to each other in practice. On Monday you try a model in a notebook with `transformers`. On Tuesday you run it with Ollama on your laptop, to build the app without paying for anything. On release day, vLLM serves it on a GPU:

```bash
vllm serve Qwen/Qwen2.5-7B-Instruct --max-model-len 8192
```

```python
from openai import OpenAI

client = OpenAI(base_url="http://localhost:8000/v1", api_key="not-needed")
```

Ollama and vLLM both speak the OpenAI format, so only the `base_url` and the model name change. Keep those two in your configuration from the first day, and you can switch between a laptop, your own GPU, and a paid API without touching the code.

### What you take on when you self-host

With an API, somebody else gets up at night. With your own model, these become your jobs: updates and security fixes, a second GPU for when the first one fails, monitoring, and **content filtering**. Hosted APIs usually have safety filters around the model. An open model that you run yourself has only what you add (Week 10 covers guardrails).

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
