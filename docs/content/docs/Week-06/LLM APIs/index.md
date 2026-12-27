---
title: "LLM APIs"
description: "Integrate production foundation models across OpenAI, Anthropic, Gemini, and Azure OpenAI APIs with streaming, retries, and cost controls."
weight: 52
toc: true
---

## The Big Picture First

The previous page explained how large language models work inside. This page is about **using** them from your own code.

Almost nobody trains their own LLM. Instead, you **call one over an API**: your application sends text to a model, and the model sends text back. It's the same idea as calling a weather API or a payments API, which you practised with REST and JSON in Week 2.

```text
Your app ──► HTTPS request (model name + messages) ──► LLM provider
         ◄── response (generated text + token usage) ◄──
```

There are three main ways to get access to a model:

| Option | Examples | You manage |
|---|---|---|
| **Model provider APIs** | OpenAI, Anthropic, Google Gemini | Almost nothing: just API keys and code |
| **Cloud platforms and routers** | Azure OpenAI, AWS Bedrock, Google Vertex AI, OpenRouter | Your cloud account, or one shared account across providers |
| **Self-hosted open-weight models** | Ollama (on your laptop), vLLM (on servers) | Hardware, serving, scaling |

This page covers each option, then the practical skills every LLM application needs: **tokens and cost, streaming, rate limits, cost optimization, and choosing the right model**.

> **Note:** model names, prices, and limits change very often. The code below uses example model names. Always check each provider's current documentation for the models available to you.

---

## 1. OpenAI APIs

**OpenAI** is the company behind ChatGPT and the GPT family of models. It was one of the first to offer a powerful LLM to developers through a simple API. The API gives developers the same kind of models that power ChatGPT, in "raw" form, so they can build them into their own products.

Why it's so widely used:

- **First-mover advantage.** Because it was early, a huge ecosystem grew around it: tutorials, libraries, examples, and many products built on it.
- **Breadth.** Beyond text, the API supports images, audio, built-in tools such as web search and code execution, and **tool calling**, which lets the model ask your code to run functions (Week 9).
- **The de facto standard format.** Many other providers and tools (Ollama, vLLM, OpenRouter, and others) offer an **OpenAI-compatible** API. Learn this format once, and you can talk to many systems.

A basic call with the official Python SDK:

```python
# pip install openai
from openai import OpenAI

client = OpenAI()   # reads your key from the OPENAI_API_KEY environment variable

response = client.chat.completions.create(
    model="gpt-5-mini",   # example name; check the current model list
    messages=[
        {"role": "system", "content": "You are a concise DevOps assistant."},
        {"role": "user", "content": "What does a Kubernetes readiness probe do?"},
    ],
)

print(response.choices[0].message.content)
print(response.usage)   # input and output token counts, which is what you pay for
```

(OpenAI also offers a newer **Responses API** with built-in tools and state. The Chat Completions format above remains the most widely copied by other providers.)

**Trade-offs:** you're depending on one company's pricing and policies, and, as with every closed model, you can't see how the model was trained. It's a "black box" you send input to and get output from.

> **Never put API keys in your code or in Git.** Load them from environment variables or a secrets manager. Week 5's Security & Governance page covered why, and how.

---

## 2. Anthropic APIs

**Anthropic** makes the **Claude** family of models and offers its own API. The company was founded in 2021 by former OpenAI researchers, with a strong focus on AI safety and reliability.

Claude models are widely used for:

- **Long documents:** analyzing large contracts, reports, or codebases in one request.
- **Coding:** Claude is a popular choice for coding assistants and coding agents.
- **Careful reasoning and writing quality.**

A basic call:

```python
# pip install anthropic
import anthropic

client = anthropic.Anthropic()   # reads ANTHROPIC_API_KEY from the environment

message = client.messages.create(
    model="claude-sonnet-5-6",   # example name; check the current model list
    max_tokens=4000,             # required: the maximum output, including any thinking
    system="You are a concise DevOps assistant.",
    messages=[
        {"role": "user", "content": "What does a Kubernetes readiness probe do?"},
    ],
)

# The reply is a list of blocks. Newer models may "think" first, so pick out the text.
print("".join(block.text for block in message.content if block.type == "text"))
print(message.usage)   # input_tokens and output_tokens
```

Notice the small differences from OpenAI's format: the system prompt is a separate parameter, `max_tokens` is required, and the response is a list of **blocks**, from which you take the text ones. These differences are minor, but they're exactly why teams often put a thin wrapper, or an **AI gateway** (Week 11), in front of several providers.

The ecosystem around Claude has grown enormously, and it's now one of the main choices for serious production use, especially for coding, agents, and work on long documents.

---

## 3. Gemini APIs

**Gemini** is Google's family of models. Google's natural advantages are huge infrastructure and tight integration with its products and Google Cloud.

Gemini's standout strength is that it was built **multimodal from the start**: it handles **text, images, audio, and video** together. Tasks like these are a natural fit:

- "Watch this video and tell me what happens at the 2-minute mark."
- "Look at this photo of a circuit board and point out the damaged component."

Gemini models also offer **very large context windows** and competitive pricing, and they include smaller, cheaper variants for high-volume work.

```python
# pip install google-genai
from google import genai

client = genai.Client()   # reads GEMINI_API_KEY from the environment

response = client.models.generate_content(
    model="gemini-2.5-flash",   # example name; check the current model list
    contents="Explain a Kubernetes readiness probe in two sentences.",
)
print(response.text)
```

For teams already on Google Cloud, Gemini is also available through **Vertex AI**, which means one less vendor relationship to manage.

---

## 4. Azure OpenAI (and Other Cloud Platforms)

This one confuses many beginners, so here's the plain version: **Azure OpenAI gives you OpenAI's models, but delivered through Microsoft's Azure cloud** instead of directly from OpenAI. (It's now part of Microsoft's broader **Azure AI Foundry** platform, which also offers models from other companies.)

**Why not just go to OpenAI directly?** Large organizations such as banks, hospitals, and governments often already run everything on Azure. Using Azure OpenAI means:

| Benefit | What it means in practice |
|---|---|
| **One bill, one contract** | AI usage appears on the existing Azure account |
| **Existing compliance** | Uses the security certifications and audits already in place |
| **Data residency** | Choose which region processes the data, which matters for regulated industries |
| **Enterprise networking** | Private network access, and the company's existing identity system (Microsoft Entra ID) |

Think of it like this: **OpenAI builds the engine, and Microsoft is an authorized distributor**, adding enterprise packaging for security, compliance, and support.

The same pattern exists on other clouds:

- **AWS Bedrock** offers models from Anthropic, Meta, Mistral, Amazon, and others inside AWS.
- **Google Vertex AI** offers Gemini, plus models from other providers, inside Google Cloud.

**Rule of thumb:** if your company has standardized on a cloud, check that cloud's AI platform first. It often makes security reviews and procurement much easier.

---

## 5. Ollama

**Ollama** is a completely different category: instead of sending requests over the internet to someone else's servers, you **download a model and run it on your own computer**.

Getting started takes two commands:

```bash
ollama pull llama3.2        # download a small open-weight model
ollama run llama3.2         # chat with it in your terminal
```

Ollama also exposes an **OpenAI-compatible API** on your machine, so the same OpenAI SDK code from Section 1 works with a local model. Only two lines change:

```python
from openai import OpenAI

client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # key is ignored

response = client.chat.completions.create(
    model="llama3.2",
    messages=[{"role": "user", "content": "Explain Docker volumes in one sentence."}],
)
print(response.choices[0].message.content)
```

Why people use it:

- **Privacy:** your data never leaves your machine.
- **No per-request cost:** you use your own hardware.
- **Works offline** once the model is downloaded.
- **Great for learning and prototyping.**

**The trade-off is capability and scale.** The models a laptop can run are much smaller than the frontier models in big data centers, so they're less capable on hard tasks. Ollama is also designed for one user or a few, not for serving thousands of users at once. That's what vLLM is for.

---

## 6. vLLM

**vLLM** is a behind-the-scenes tool for **serving open-weight models to many users at once, efficiently**. App developers don't usually interact with it directly. Platform and ML engineering teams run it.

**The problem it solves:** if a company decides to run its own model instead of paying per request to a provider, it needs serving software that can handle many simultaneous users without slowing to a crawl or wasting expensive GPU memory. vLLM is one of the most widely used tools for this. Its best-known techniques:

- **PagedAttention:** manages the model's KV cache (from the previous page) in small blocks, like an operating system manages memory pages, so far less GPU memory is wasted.
- **Continuous batching:** new requests join the batch the moment there's room, instead of waiting for the whole batch to finish. This keeps the GPU busy.

```bash
pip install vllm
vllm serve Qwen/Qwen2.5-7B-Instruct     # starts an OpenAI-compatible server on port 8000
```

Like Ollama, it speaks the **OpenAI-compatible format**, so your application code barely changes. Point `base_url` to `http://your-server:8000/v1`.

A helpful analogy:

| | Ollama | vLLM |
|---|---|---|
| **Like** | Cooking at home for yourself and a couple of friends | A professional restaurant kitchen serving hundreds of customers |
| **Runs on** | Laptops and desktops | GPU servers, usually on Kubernetes |
| **Built for** | One user, development, offline use | Many concurrent users in production |

Week 13 goes much deeper into GPU serving with tools like vLLM.

---

## 7. OpenRouter

**OpenRouter** solves a practical annoyance. To try models from many companies, you'd normally need a separate account, API key, and bill for each.

OpenRouter is a **single gateway to hundreds of models**: one account, one key, one bill. It also uses the OpenAI-compatible format, so switching models is often just a change of the model name:

```python
from openai import OpenAI
import os

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
)

for model in ["openai/gpt-5-mini", "anthropic/claude-sonnet-5.6", "meta-llama/llama-3.3-70b-instruct"]:
    reply = client.chat.completions.create(
        model=model,   # example names; check OpenRouter's model list
        messages=[{"role": "user", "content": "Summarize what a canary deployment is in one line."}],
    )
    print(model, "→", reply.choices[0].message.content)
```

Popular uses:

- **Comparing models** side by side on your own task.
- **Fallbacks:** if one provider is down, route to another.
- **Shopping for price and performance** without managing many accounts.

**Trade-offs:** you add a middleman. That can add a little latency, and your data passes through one more company, so check its data policies against your requirements. Large companies often run their **own** internal gateway for the same benefits (Week 11 covers AI gateways).

---

## 8. Token Usage

As you saw on the previous page, models read and write **tokens**, not words. In English, **one token is roughly ¾ of a word**, so:

```text
100 words  ≈ 130–140 tokens
1 page     ≈ 500–700 tokens
```

**Why this matters: almost every LLM API bills by tokens.** You pay for:

- **Input tokens:** everything you send, including the system prompt, conversation history, documents, and the question.
- **Output tokens:** everything the model writes back. These usually cost **several times more** than input tokens.

Here's a worked example, with **illustrative** prices (real prices vary by model and change often):

```text
Assume: $1.00 per 1 million input tokens, $5.00 per 1 million output tokens

One request:  3,000 input tokens + 500 output tokens
  Input:  3,000 / 1,000,000 × $1.00 = $0.003
  Output:   500 / 1,000,000 × $5.00 = $0.0025
  Total ≈ $0.0055 per request

At 100,000 requests per day ≈ $550 per day ≈ $16,500 per month
```

Small per-request costs become large at scale. Two common traps:

1. **Re-sending the same big document every time.** If you paste a 20-page document into every question, you pay for those same input tokens again on every request.
2. **Long conversations get more expensive.** The model has **no memory between requests**. To "remember" the conversation, your app re-sends the **whole history** each time, so message 50 costs much more than message 1.

```text
Message 1:   system + Q1                                  →     300 input tokens
Message 10:  system + Q1..Q10 + A1..A9                    →   6,000 input tokens
Message 50:  system + Q1..Q50 + A1..A49                   →  30,000 input tokens
```

Every response includes a **usage** field with the exact token counts. Log it, so you can see where your money goes. (Week 10's observability tools do this at scale.)

Tokens also set the **context window** limit (previous page): input plus output must fit within the model's maximum.

---

## 9. Streaming Responses

There are two ways to receive a response:

- **Blocking (non-streaming):** you wait until the model has finished the **whole** answer, then receive it all at once. For a long answer, that can mean 10–30 seconds of staring at a spinner.
- **Streaming:** the answer arrives **in small pieces as it's generated**, which is the familiar "typing" effect in chat apps.

Streaming works because the model really does generate one token at a time (previous page). Instead of holding the tokens until the end, the API sends each one as soon as it's ready, usually using **Server-Sent Events (SSE)** over HTTP.

```python
stream = client.chat.completions.create(
    model="gpt-5-mini",
    messages=[{"role": "user", "content": "Write a short poem about Kubernetes."}],
    stream=True,
)

for chunk in stream:
    piece = chunk.choices[0].delta.content
    if piece:
        print(piece, end="", flush=True)   # show each piece immediately
```

**Why it matters:**

- **It feels much faster.** The total time is about the same, but the user sees progress within a second, instead of waiting for the full answer.
- **Users can start reading** right away, or **cancel** a response that's going the wrong way, which also saves output tokens.

Two numbers to know: **time to first token (TTFT)**, how quickly the first piece appears, and **tokens per second**, how fast the rest streams in. You'll monitor both in production (Week 10).

---

## 10. Rate Limits

**Rate limits** cap how much you can send in a given period. They're usually measured as:

- **RPM:** requests per minute (for example, 500 RPM).
- **TPM:** tokens per minute (for example, 200,000 TPM).

You can hit either one. A few huge requests can exhaust your TPM long before you reach the RPM limit.

**Why they exist:**

- **Fairness:** one customer can't overwhelm shared servers and slow down everyone else.
- **Capacity:** even huge data centers have finite GPUs.
- **Protecting you:** a bug like an infinite loop can't run up a giant bill in minutes.

Limits usually depend on your **account tier**. New accounts start low, and limits rise as you spend more or request increases.

When you hit a limit, the API returns **HTTP 429 "Too Many Requests"**. A well-built application **waits and retries**, with **exponential backoff and jitter** (randomness), instead of failing immediately or hammering the server:

```python
import random, time
from openai import OpenAI, RateLimitError

client = OpenAI()

def ask_with_retry(messages, max_attempts=5):
    for attempt in range(max_attempts):
        try:
            return client.chat.completions.create(model="gpt-5-mini", messages=messages)
        except RateLimitError:
            wait = (2 ** attempt) + random.uniform(0, 1)   # ~1s, 2s, 4s, 8s... plus jitter
            print(f"Rate limited. Retrying in {wait:.1f}s")
            time.sleep(wait)
    raise RuntimeError("Still rate limited after several attempts")
```

(The official SDKs already retry some errors automatically, but you should know the pattern, and control how many retries happen.)

For applications serving many users, planning around rate limits is real engineering work:

- **Queue** requests and process them at a steady pace.
- **Request higher limits** from the provider before a big launch.
- **Spread load across models or providers**, for example routing some traffic to a second provider through a gateway.
- **Use batch APIs** for work that isn't urgent (next section).

---

## 11. API Cost Optimization

LLM bills can grow quickly. These are the main levers for cutting cost without cutting quality:

| Lever | How it saves money | Typical impact |
|---|---|---|
| **Prompt efficiency** | Send only what's needed; ask for concise answers | Fewer input and output tokens |
| **Prompt caching** | Repeated identical prompt prefixes are billed at a big discount | Up to ~90% off the cached portion |
| **Right-sized models** | Use small, cheap models for simple tasks | Often 10–50× cheaper per token |
| **Batch APIs** | Submit non-urgent jobs to run within hours | Commonly ~50% off |
| **Response caching** | Store answers to identical questions in your own app | Repeated questions cost nothing |

**1. Prompt efficiency.** Don't paste a whole 50-page manual when one section is relevant. Retrieve just the relevant part, which is RAG (Week 7). Since output tokens cost the most, also tell the model to be brief: "Answer in at most 3 sentences."

**2. Prompt caching.** Many requests start with the **same** long prefix: a big system prompt, tool definitions, or a reference document. With prompt caching, the provider stores that prefix after the first request, and charges much less to reuse it. To benefit, **put the stable content first and the changing content last**:

```text
✅ Cache-friendly:  [long system prompt][reference document][user's question]
❌ Not cacheable:   [user's question][long system prompt][reference document]
```

Some providers cache automatically. Others need you to mark what to cache. Check the docs.

**3. Right-sized models.** Using the most powerful model to decide "is this email spam?" is like hiring a senior architect to sort the post. A small model usually does it just as well, for a fraction of the cost. (More in the next section.)

**4. Batch APIs.** For work nobody is waiting on, like classifying 100,000 support tickets overnight or generating product descriptions, providers offer **batch APIs**. You upload many requests, they're processed within a time window (often up to 24 hours), and the price is significantly lower.

**5. Response caching.** If many users ask the exact same question ("What are your opening hours?"), store the answer and serve it again without calling the model.

Finally: **measure before optimizing.** Log the token usage of every request, tagged by feature or team, so you know which part of your application actually costs the most.

---

## 12. Model Selection Strategies

Not every task needs the biggest, most expensive model. **Matching the model to the task** is one of the most valuable skills in building with LLMs.

Providers offer families of models at different points on the **capability ↔ speed ↔ cost** trade-off:

| Tier | Good for | Examples of tasks |
|---|---|---|
| **Small / fast** | Simple, well-defined, high-volume tasks | Classification, extraction, routing, short summaries |
| **Medium** | Most everyday application work | Chat assistants, RAG answers, drafting, standard coding |
| **Large / reasoning** | Hard, ambiguous, multi-step problems | Complex coding, deep analysis, planning, tricky reasoning |

**Model routing.** Many applications use **several** models instead of one:

```text
                     ┌─► simple ("reset my password")   → small, cheap model
User request ─► Router
                     └─► complex ("compare these 3 contracts") → large model
```

The cheap model handles most traffic, and only the hard requests pay for the big model. (This is the Router pattern you'll see again in Week 8.)

**Other factors besides size:**

- **Latency:** real-time chat needs fast responses; overnight jobs don't.
- **Context window:** long documents need large windows.
- **Modalities:** do you need images, audio, or video?
- **Data and compliance:** where is the data processed, and can it leave your network? (This may point to a cloud platform or a self-hosted model.)
- **Your own results:** different models really do have different strengths. **Test candidates on your own real examples**, rather than trusting general benchmarks or reputation. A small test set of 50–100 real examples is often enough to see clear differences. (Prompt Engineering, next, covers this as prompt evaluation.)

---

## Putting It All Together

| Option | Best for |
|---|---|
| **OpenAI / Anthropic / Gemini APIs** | The fastest way to top-quality models |
| **Azure OpenAI / AWS Bedrock / Vertex AI** | Enterprises that need their existing cloud's security, billing, and compliance |
| **OpenRouter** | Trying and switching between many models with one account |
| **Ollama** | Local development, privacy, offline use, learning |
| **vLLM** | Serving open-weight models to many users in production |

| Practical skill | Key idea |
|---|---|
| **Tokens** | You pay per token; history and documents are re-sent each time |
| **Streaming** | Same total time, but feels much faster |
| **Rate limits** | Expect 429 errors; retry with backoff and jitter |
| **Cost optimization** | Trim prompts, cache prefixes, batch, right-size models |
| **Model selection** | Smallest model that does the job well; route hard cases up |

The key idea: **calling an LLM is easy; calling it reliably, quickly, and affordably at scale is the engineering skill.**

Next, in **Prompt Engineering**, we'll focus on **what** you send: how to write prompts that produce accurate, consistent, well-formatted, and safe results.
