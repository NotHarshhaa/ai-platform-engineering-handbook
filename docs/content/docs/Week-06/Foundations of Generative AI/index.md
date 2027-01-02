---
title: "Foundations of Generative AI"
description: "Trace the evolution from classical AI to transformers, self-attention mechanisms, tokenization, and modern large language model architectures."
weight: 51
toc: true
---

## The Big Picture First

For the first five weeks, you built the **platform** skills: Git and CI/CD, containers and Kubernetes, Python, MLOps, GitOps, Terraform, deployment strategies, and security. Week 6 is where the course turns to **generative AI** itself: the large language models (LLMs) behind tools like ChatGPT, Claude, and Gemini.

You don't need to become a researcher to build with these models. But you do need a clear **mental model** of how they work. Without one, their behavior looks random: why the same question gets different answers, why they sometimes invent facts, why long documents cost so much, or why they can't count letters in a word. With one, all of that makes sense, and you can design around it.

Here's the whole idea of an LLM in one picture:

```text
"The cat sat on the"            ← your text (the prompt)
        │
        ▼
 Tokenizer: split into tokens   → ["The", " cat", " sat", " on", " the"]
        │
        ▼
 Embeddings: tokens → numbers   → lists of numbers that capture meaning
        │
        ▼
 Transformer (attention layers) → works out how every token relates to every other
        │
        ▼
 Probabilities for the next token:  " mat" 41%, " sofa" 18%, " floor" 12%, ...
        │
        ▼
 Pick one (temperature, top-p)  → " mat"
        │
        └──► append it, and repeat for the next token
```

Week 6 has five pages:

1. **Foundations of Generative AI** (this page): how LLMs work inside, from tokens to text generation.
2. **LLM APIs**: how to actually call these models from code, and manage cost, speed, and limits.
3. **Prompt Engineering**: how to write instructions that get reliable, useful results.
4. **Context Engineering & Reasoning Models**: choosing what the model sees, and when to let it think longer.
5. **Open-Source Models with Hugging Face**: finding, running, and choosing open models yourself.

---

## 1. Evolution of AI → ML → Deep Learning → Generative AI

Each stage of AI history was built to fix the main limitation of the stage before it.

| Stage | Core idea | Example | Main limitation |
|---|---|---|---|
| **Rule-based AI** (from the 1950s) | Humans write explicit rules | "If the email contains 'FREE MONEY', mark it as spam" | Humans can't write rules for every situation |
| **Machine Learning** | The machine **learns rules from examples** | Show it 10,000 labeled emails, and it learns what spam looks like | Humans still have to choose the **features** (what to look at) |
| **Deep Learning** (2010s) | Neural networks with many layers **learn their own features** | An image model learns edges → shapes → faces by itself | Mostly **classifies or predicts**; doesn't create |
| **Generative AI** | Models **create new content** | Write an essay, generate an image, produce code | Can be confidently wrong (hallucinations, Section 13) |

A bit more on each:

- **Rule-based AI.** Programmers hand-coded rules: "if the input contains 'hello', respond with a greeting." These **expert systems** worked in narrow areas, but the world is too varied for hand-written rules. You'd never finish writing rules for everything a person might say.
- **Machine Learning.** Instead of writing rules, you write a **learning algorithm** and give it examples. The algorithm figures out the rules. The catch: a human still had to decide which aspects of the data mattered (for an email, maybe "number of links" or "words in the subject line"). This is called **feature engineering**.
- **Deep Learning.** "Deep" means **many layers** stacked on top of each other. Each layer learns slightly more abstract patterns from the one below. Three things arrived together in the 2010s to make this practical: **huge datasets** (the internet), **powerful GPUs**, and better algorithms. Deep learning broke records in image recognition, speech, and language. But it was mostly **discriminative**: it labeled things, rather than creating them.
- **Generative AI.** Models now **produce** new content. A generative image model doesn't just recognize cats; it can draw a cat that never existed. A language model doesn't pick from pre-written answers; it composes new sentences. Two things made this possible: the **Transformer** architecture (next section) and training at a scale never seen before, on a huge portion of the public internet, plus books and code.

---

## 2. Transformer Architecture

The **Transformer** is the architecture behind almost every modern LLM: GPT, Claude, Gemini, Llama, and the rest. It was introduced in the 2017 research paper *"Attention Is All You Need."*

**The problem it solved.** Before Transformers, language was usually processed by **Recurrent Neural Networks (RNNs)**, which read text **one word at a time, in order**, passing a small "memory" forward. It's like reading a long book where you can only remember a short summary of everything so far. By page 300, details from page 1 have mostly faded.

**The Transformer's idea.** Instead of reading word by word, a Transformer looks at **all the words at once**, and lets **every word look directly at every other word**, however far apart they are. The word at position 1,000 can connect directly to the word at position 1, without passing through the 998 words in between.

```text
RNN:          word1 → word2 → word3 → ... → word1000   (memory fades along the way)

Transformer:  word1000 ──────────────────────► word1     (direct connection)
              every word can "look at" every other word at once
```

**Encoder and decoder.** The original Transformer had two halves:

| Part | What it does | Used by |
|---|---|---|
| **Encoder** | Reads input and builds a rich understanding of it | Understanding tasks, like classification and search (e.g. BERT) |
| **Decoder** | Generates output text, one token at a time | Text generation: GPT, Claude, Llama, and most chat LLMs |
| **Both** | Converts one sequence into another | Translation (e.g. T5) |

Most chat LLMs today are **decoder-only**.

Around the core **attention** mechanism (next section), a Transformer has supporting parts: **feed-forward layers** that process each position, **layer normalization** that keeps training stable, and **residual connections** that help learning signals flow through very deep networks. You don't need the details. Just know these engineering choices are what make it possible to train Transformers at enormous scale.

**Why it matters most: it scales.** With Transformers, more parameters, more data, and more compute have reliably produced better models. That's how the field moved from models with millions of parameters to models with hundreds of billions, and from narrow single-task tools to broad, general-purpose assistants.

---

## 3. Attention Mechanism

**Attention** is the core innovation inside the Transformer, and the idea is intuitive.

Read this sentence:

> "The trophy didn't fit in the suitcase because **it** was too big."

What does "it" refer to? You instantly know it's the **trophy**, not the suitcase, because a big trophy is why it doesn't fit. Your brain connected "it" to the right earlier word using meaning and context. Attention is how a model does the same thing.

**How it works, simply.** For every word, the model asks: *"Which other words matter most for understanding me right now?"* It gives each other word a **weight** (a score between 0 and 1). Highly relevant words get high weights and strongly shape the current word's meaning. Irrelevant words get low weights.

```text
Understanding "it":
   The      0.02
   trophy   0.71   ← strongly attended
   fit      0.05
   suitcase 0.15
   big      0.07
```

(One detail: chat models such as GPT and Claude generate text from left to right, so each token can only attend to the tokens **before** it. By the time the model writes the next word, though, it has read the whole sentence.)

**Query, Key, Value.** Under the hood, each token produces three vectors. A good analogy is searching a library:

| Vector | Question it answers | Library analogy |
|---|---|---|
| **Query** | "What am I looking for?" | Your search request |
| **Key** | "What do I contain?" | The label on each book's spine |
| **Value** | "What information do I pass on?" | The book's actual content |

Each token compares its **Query** with every other token's **Key**. A strong match means high attention, so more of that token's **Value** flows into the current token's understanding. Importantly, the model **learns** how to produce these vectors during training. Nobody programs grammar rules in.

**Multi-head attention.** The model runs attention many times in parallel, in separate "heads." Each head can learn to track a different kind of relationship: one might follow grammar (which verb goes with which subject), another might track which pronoun refers to which noun, another might follow topic. The results are combined, giving a rich picture of how words relate.

**Why it was revolutionary.** Any token can directly attend to any other token, so long-distance connections became much easier to learn. In practice, models still don't use very long inputs perfectly. You'll see the "lost in the middle" problem in Section 7. But attention made long-range understanding practical in a way older designs couldn't.

---

## 4. Tokens & Tokenization

LLMs don't read characters or whole words. They read **tokens**.

A **token** is a chunk of text the model treats as one unit. It might be a whole word, part of a word, a punctuation mark, or a space plus a word. The **tokenizer** that splits text into tokens is built **before** the model is trained, and stays fixed afterwards.

```text
Text:    "Tokenization is unbelievably useful!"
Tokens:  ["Token", "ization", " is", " un", "believ", "ably", " useful", "!"]
         8 tokens for 4 words
```

(Exact splits differ between tokenizers. Many providers have an online tool where you can paste text and see the tokens.)

**How the vocabulary is built.** The tokenizer is trained on a large body of text and learns **common pieces**. Frequent words like "the" or " is" become single tokens. Rarer words are split into smaller parts. Very rare strings may be split almost character by character. Modern tokenizers typically have a vocabulary of roughly **30,000 to 250,000** tokens.

**Why tokens matter in practice:**

1. **Tokens ≠ words.** In English, one token is roughly **¾ of a word**, so 100 words is roughly **130–140 tokens**. Technical text, code, and unusual names usually use **more** tokens per word. This matters because **context windows and API prices are measured in tokens** (see LLM APIs, the next page).
2. **Other languages often cost more.** Tokenizers trained mostly on English text represent other languages less efficiently. The same sentence can take noticeably more tokens in, say, Hindi, Japanese, or Arabic than in English, which means higher cost and less room in the context window. Newer tokenizers have improved this, but the gap often remains.
3. **Strange "blind spots."** Ask a model how many r's are in "strawberry," and older models often got it wrong. Why? The model sees something like `["str", "aw", "berry"]`, not individual letters. Reasoning about characters from tokens is genuinely harder than it looks.

---

## 5. Embeddings

A token by itself is just an **ID number**. Token 5,847 means nothing on its own. An **embedding** converts that ID into a **vector**: a list of hundreds or thousands of numbers that capture its meaning.

The key property: **similar meanings get similar vectors.**

```text
"king"   → [0.52, -0.18, 0.77, ...]
"queen"  → [0.49, -0.15, 0.81, ...]   ← close to "king"
"banana" → [-0.63, 0.44, -0.09, ...]  ← far away
```

These vectors are **learned during training**, not hand-coded. Because they're learned from huge amounts of text, they capture relationships as **directions** in space. The famous example:

```text
vector("king") − vector("man") + vector("woman") ≈ vector("queen")
```

**Different kinds of embeddings:**

| Kind | What it represents | Example |
|---|---|---|
| **Token embeddings** | The meaning of a single token, before context | "bank" always starts with the same vector |
| **Contextual embeddings** (produced by the Transformer's layers) | A token's meaning **in this sentence** | "bank" in "river bank" vs. "bank account" ends up with different vectors |
| **Sentence / document embeddings** | The meaning of a whole sentence or passage as one vector | Used for semantic search and RAG |

**Why this matters for you:** sentence and document embeddings power **semantic search**, which finds text by meaning rather than exact words. That's the foundation of **RAG (Retrieval-Augmented Generation)**, which you'll build in Week 7.

**Size (dimensionality).** The number of values in each vector is a design choice. More dimensions can capture finer distinctions but cost more memory and compute. For example, GPT-3's internal vectors had 12,288 dimensions, while many embedding models used for search produce vectors of 384 to 3,072 dimensions.

---

## 6. Positional Encoding

Attention on its own has **no sense of order**. Every token looks at every other token at the same time, so without extra help the model couldn't tell these apart:

```text
"Dog bites man"     vs.     "Man bites dog"
(same words, very different news story)
```

**Positional encoding** fixes this by giving the model information about **where** each token sits in the sequence. Then the model knows both **what** a token means and **where** it is.

How this has been done has changed over time:

| Approach | How it works | Used in |
|---|---|---|
| **Sinusoidal (fixed formula)** | Each position gets a unique pattern of sine and cosine waves, added to the token's embedding | The original 2017 Transformer |
| **Learned position embeddings** | The model learns a vector for each position, up to a maximum length | BERT, GPT-2, GPT-3 |
| **RoPE (Rotary Position Embedding)** | Position is built into the attention calculation itself, by "rotating" vectors by an amount based on position | Llama, Mistral, Qwen, and most modern open models |
| **ALiBi** | Adds a penalty to attention scores that grows with distance between tokens | Some models designed for long inputs |

The newer approaches (RoPE and ALiBi) put position directly into **attention**, which makes it easier to stretch models to handle **longer** inputs than they saw during training. This is one reason context windows have grown so much (next section).

**The takeaway:** without positional encoding, an LLM would know **which** words are present but not their **order**. Positional encoding is what lets it understand grammar, sentence structure, and step-by-step logic.

---

## 7. Context Windows

The **context window** is the maximum amount of text a model can work with in a single request: your instructions, the conversation so far, any documents you included, **and** the answer it writes, all combined. Think of it as the model's **working memory**, everything it can "see" at once.

It's measured in **tokens**, and it has grown dramatically:

| Era | Typical context window | Roughly equivalent to |
|---|---|---|
| Early GPT-3 (2020) | ~2,000–4,000 tokens | A few pages |
| 2023 | 8,000–200,000 tokens | A short report up to a long book |
| 2025–2026 | Commonly 128,000 to 1,000,000+ tokens | Several books, or a large codebase |

(Exact limits vary by model and change often. Always check the provider's documentation.)

**What happens when text doesn't fit?** Systems use one of three strategies:

- **Truncate:** keep only the most recent part of the conversation, and drop the oldest messages.
- **Summarize:** periodically replace older conversation with a short summary.
- **Retrieve:** pick only the most relevant pieces of a large document for each question. This is RAG, Week 7.

**Bigger isn't automatically better.** Three things to know:

1. **"Lost in the middle."** Models tend to use information at the **beginning and end** of a long context more reliably than information buried in the **middle**. A key fact on page 47 of 100 can be missed.
2. **Cost and speed.** You pay for every input token, every time you send it. In the standard attention design, the compute grows roughly with the **square** of the sequence length: double the input, and the attention work roughly quadruples. Providers use many optimizations, but long contexts still cost more and respond more slowly.
3. **Everything competes for space.** Instructions, examples, reference documents, conversation history, and the answer all share the same window. A bigger window allows richer prompts, but it's still a budget to manage.

---

## 8. Prompt Completion

At its core, an LLM does one thing: **predict the next token**. Given some text, it predicts what comes next, adds that token, and repeats. The text you provide is the **prompt**. What the model writes is the **completion**.

Everything, including answering questions, writing code, summarizing, and chatting, is built on this one operation.

Chat models wrap this in a structure of **messages** with different roles:

```text
[system]     You are a helpful assistant for a cooking website.
             Only answer cooking questions. Keep answers short.

[user]       How long should I boil an egg for a runny yolk?

[assistant]  About 6 minutes from the moment it goes into boiling water...
```

| Part of the prompt | Purpose |
|---|---|
| **System prompt** | Sets the role, behavior, and rules |
| **Conversation history** | What's already been said |
| **User instructions** | What you want done now |
| **Reference material** | Documents the model should use (for example, from RAG) |
| **Examples** | Show the format and style you want (few-shot prompting) |

**Why this matters: the model only knows what's in the prompt** (plus what it learned in training). If something important is missing, it fills the gap with its best guess, which may not match what you wanted.

The **framing** of a prompt also shapes the completion. Starting with "Let's work through this carefully, step by step…" pushes the model toward careful reasoning. Starting with "Quick answer:" pushes it toward brevity. The model continues in whatever direction the text so far suggests.

That's why **prompt engineering** (the third page this week) is such an important skill.

---

## 9. Text Generation Process

When an LLM writes a response, it uses **autoregressive generation**: it produces **one token at a time**, and each new token is fed back in to help predict the next one.

```text
Prompt:   "The capital of France is"
Step 1 →  " Paris"     (most likely next token)
Step 2 →  "."
Step 3 →  " It"
Step 4 →  " is"
...
Stops when it produces a special "end" token, or hits a length limit.
```

At each step, the model:

1. Processes the whole text so far.
2. Produces a **probability for every token** in its vocabulary ("' Paris' 92%, ' Lyon' 2%, ...").
3. **Picks** one token (how it picks is controlled by temperature and top-p, in the next sections).
4. Appends it, and repeats.

**Important consequences:**

- **Streaming is real, not a trick.** When a chat app shows text appearing word by word, that's the actual generation process. Each token is sent as soon as it's ready. (You'll implement streaming on the LLM APIs page.)
- **Generation takes time.** Each new token requires running the model again, which is why long answers take longer.
- **The model can't go back and edit.** Once a token is written, it's committed. If the model starts down a wrong path early, it tends to continue consistently with that mistake. This is why asking it to **reason step by step before answering** often helps: the reasoning becomes context for the final answer. (Prompt Engineering covers this as chain of thought.)

**Prefill and decode.** Generation has two phases, which explain the two parts of response time:

| Phase | What happens | Speed |
|---|---|---|
| **Prefill** | The model processes your **whole prompt** at once | Fast per token, since it runs in parallel. Long prompts still take longer. This sets the **time to first token**. |
| **Decode** | The model generates new tokens **one by one** | Sequential, so it sets the **tokens per second** you see while text streams |

To avoid recomputing everything for each new token, models keep a **KV cache** (stored Keys and Values from attention). It speeds up decoding a lot, but uses GPU memory. You'll meet it again when we discuss serving in Week 13.

---

## 10. Temperature

**Temperature** controls how **random** or **predictable** the model's choices are.

Remember, at each step the model produces probabilities for the next token. Temperature reshapes those probabilities before one is picked:

```text
Next-token probabilities for "My favorite fruit is":

                 temp 0.2      temp 1.0 (as-is)    temp 1.5
" apple"           93%             45%               38%
" mango"            5%             25%               26%
" banana"           2%             20%               22%
" durian"          ~0%             10%               14%
                 (sharper)                         (flatter)
```

- **Low temperature (close to 0):** the most likely token wins almost every time. Output is **focused, consistent, and repeatable**.
- **Temperature 1.0:** the model's original probabilities are used as they are.
- **High temperature (above 1):** probabilities are flattened, so less likely tokens get picked more often. Output is **more varied and creative**, but also more likely to wander off.

The name comes from physics: at low temperature, particles settle into calm, ordered states, and at high temperature they move around more randomly.

**Typical settings:**

| Task | Suggested temperature | Why |
|---|---|---|
| Data extraction, classification, code | 0 – 0.3 | You want the same correct answer every time |
| General chat and explanations | 0.5 – 0.8 | Natural-sounding, with some variety |
| Brainstorming, creative writing | 0.8 – 1.2 | Variety is the goal |

Two things to remember:

- **Temperature doesn't change what the model knows.** A low temperature isn't "smarter," just more conservative. A high temperature isn't "dumber," just more adventurous.
- **Temperature 0 isn't perfectly deterministic in practice.** Small numerical differences on GPUs and server-side batching can still cause occasional variation. Don't build systems that depend on byte-for-byte identical outputs.

(Many newer models, especially reasoning models, **don't let you change these settings** and return an error if you try. With those, you control the style through your instructions instead. Check the provider's documentation.)

---

## 11. Top-k Sampling

Temperature reshapes the probabilities. **Top-k sampling** limits **which tokens are allowed to be picked at all**.

The two extremes both have problems:

| Approach | How it works | Problem |
|---|---|---|
| **Pure sampling** | Any token can be picked, according to its probability | Occasionally picks an absurd, very unlikely token |
| **Greedy decoding** | Always pick the single most likely token | Dull and repetitive, and can get stuck in loops |

**Top-k** is the middle ground: at each step, keep only the **k most likely tokens**, and pick from those.

```text
k = 3, next token after "I'd like a cup of":
   " tea"     40%  ✅ kept
   " coffee"  35%  ✅ kept
   " water"   10%  ✅ kept
   " soup"     4%  ❌ excluded
   " gravel"   0.01% ❌ excluded
```

- **Small k** (e.g. 5): focused, safe choices.
- **Large k** (e.g. 500): more variety, including unusual but possibly interesting options.

**The weakness:** k is a **fixed number**, no matter how confident the model is.

- When the model is very sure ("The capital of France is ___"), k = 50 still lets in 49 poor choices.
- When many options are reasonable ("My weekend plan is to ___"), k = 50 might cut off perfectly good ones.

Top-p sampling, next, fixes this.

---

## 12. Top-p Sampling

**Top-p sampling** (also called **nucleus sampling**) adapts to how confident the model is.

Instead of keeping a fixed number of tokens, it keeps the **smallest set of tokens whose probabilities add up to at least p** (for example, 0.9 = 90%), and picks from that set.

```text
Confident case: "The quick brown ___"   (p = 0.9)
   " fox"  85%   ✅
   " dog"   6%   ✅   ← running total 91%: stop here
   " cat"   2%   ❌
   → only 2 candidates

Uncertain case: "Tell me something interesting about ___"   (p = 0.9)
   " space" 6%, " octopuses" 5%, " history" 5%, " the ocean" 4%, ...
   → may need dozens of candidates to reach 90%
```

So when the model is confident, the candidate set is small and focused. When it's uncertain, the set grows to allow variety. That's why top-p is usually preferred over top-k.

**In practice**, temperature and top-p are often used together:

- **Temperature** shapes the overall probabilities (sharper or flatter).
- **Top-p** then cuts off the long tail of unlikely tokens.

A common general-purpose starting point is **temperature 0.7 with top-p 0.9**. Many providers recommend adjusting **either** temperature **or** top-p, not both at once, so you can tell which change had which effect.

---

## 13. Hallucinations

A **hallucination** is when a model produces something that sounds **confident, fluent, and plausible**, but is **wrong or completely made up**. It's the main reason LLMs can't be trusted blindly in high-stakes situations.

The tricky part: a hallucinated answer **looks exactly like a correct one**. There's no change in tone, no "I'm less sure about this bit." The model writes false information the same way it writes true information.

**Why does it happen?** Remember what the model is trained to do: **produce likely-sounding text**. It has no built-in fact-checker and no database lookup. When asked about something it knows well, likely text and true text usually match. When asked about something obscure, recent, or very specific, it still produces likely-**sounding** text, filling gaps with plausible guesses rather than saying "I don't know."

**Hallucinations follow patterns.** They're most common with:

| Pattern | Example |
|---|---|
| **Fake citations** | A real-sounding paper title, by a real researcher, in a real journal, but the paper doesn't exist |
| **Specific numbers** | "A 2019 study found 73% of users..." when no such study exists |
| **Recent events** | Anything after the model's training cutoff |
| **Obscure details** | Minor historical figures, niche product specs, a small company's policies |
| **Your private information** | Your company's internal processes, which it has never seen |

**How to reduce them:**

- **Ground the model in real sources** with RAG (Week 7), and tell it to answer only from those sources.
- **Allow "I don't know."** Explicitly tell the model it's fine to say it doesn't know.
- **Ask for citations**, so claims can be checked.
- **Verify automatically** against trusted data, and monitor in production (Week 10's guardrails and groundedness checks).
- **Keep humans in the loop** for high-stakes decisions (medical, legal, financial).

---

## 14. Inference vs Training

A model's life has two very different phases.

| | **Training** | **Inference** |
|---|---|---|
| **What happens** | The model learns by adjusting its parameters (weights) | The finished model is **used** to answer requests |
| **How often** | Rarely: once, or occasionally to update | Constantly: every time anyone sends a message |
| **Compute** | Enormous: thousands of GPUs for weeks or months | Much less per request, but happens billions of times |
| **Cost** | Tens to hundreds of millions of dollars for frontier models (GPT-4's training reportedly cost over $100 million) | Paid per request, or per GPU-hour if you self-host |
| **Example** | A lab training a new model | You chatting with an assistant, or your app calling an API |

**Training in a bit more detail.** The model reads huge amounts of text, predicts the next token, and checks how wrong it was. Then it calculates **gradients** (how much each parameter contributed to the error) and nudges every parameter to be slightly less wrong. Repeat trillions of times.

Training needs **far more memory** than inference. Besides the weights themselves, it must store the gradients, the optimizer's extra state, and intermediate results from each step. Altogether, training can need several times more memory per parameter than just running the model.

**Inference** only runs the model forward: no gradients and no updates. That's why one inference request is cheap compared to training. But at the scale of millions of users, inference becomes a huge ongoing cost, which is why serving efficiency matters so much (Week 13).

**Quantization** makes inference cheaper. Models are usually trained with 16-bit or 32-bit numbers. For inference, weights can often be stored with **8-bit or 4-bit** numbers instead, with only a small quality loss:

```text
70-billion-parameter model:
  16-bit  → ~140 GB of GPU memory just for weights
   8-bit  → ~70 GB
   4-bit  → ~35 GB   (fits on far cheaper hardware)
```

---

## 15. Foundation Models

A **foundation model** is a large, general-purpose model trained on very broad data, which can then be **adapted** to many different tasks. The term was coined by Stanford researchers in 2021.

**Before foundation models:** every task needed its own model. A spam filter was one project, with its own data and training. A news summarizer was a completely separate project. Every new task started from scratch.

**With foundation models:** one model is trained once on a huge, broad dataset (web text, books, code, scientific papers). It develops general skills: understanding language, following instructions, basic reasoning, and broad world knowledge. Then you **adapt** it to your task, in one of three main ways:

| Method | How it works | Effort | Covered in |
|---|---|---|---|
| **Prompting** | Describe the task, and maybe give examples | Lowest | This week |
| **RAG** | Give the model your own documents at question time | Medium | Week 7 |
| **Fine-tuning** | Continue training the model on your own examples | Highest | Week 14 |

**Why it works:** general language understanding transfers. A medical assistant doesn't need to learn what language is from scratch. It only needs medical knowledge and conventions on top of what the foundation model already understands.

**Emergent abilities.** As models get larger, some abilities appear that weren't explicitly trained, such as multi-step reasoning, writing code, or translating between language pairs rarely seen together. Researchers still debate exactly how sudden these jumps are, but the broad pattern, that scale unlocks new capabilities, is well established.

**Mixture of experts (MoE).** Many large models don't use all of their weights for every token. Inside, they have many smaller "expert" networks, and a small router picks a few of them each time. Think of a hospital: it has a hundred doctors, but you see only two.

| | Dense model | Mixture of experts |
|---|---|---|
| **Used for each token** | All the weights | Only a small part |
| **Speed** | Depends on the full size | Much faster than its total size suggests |
| **Memory** | The full size | Still the full size, because any expert may be needed |

So a description such as "400 billion parameters, 20 billion active" means: as quick as a much smaller model, but you still need the memory for the large one.

GPT, Claude, Gemini, Llama, Mistral, Qwen, and DeepSeek are all foundation models. Products like coding assistants, customer service bots, and document analyzers are built **on top** of them.

---

## 16. Open-weight vs Closed Models

One of the biggest choices when building with LLMs is whether to use a **closed (proprietary)** model through an API, or an **open-weight** model you run yourself.

**Closed models** (for example, OpenAI's GPT models, Anthropic's Claude, Google's Gemini): the company keeps the model weights private. You use the model **only through their API** or apps, under their terms and prices.

**Open-weight models** (for example, Meta's Llama, Mistral, Alibaba's Qwen, DeepSeek, Google's Gemma, OpenAI's gpt-oss): the trained **weights are published**, so anyone can download and run them. They're often called "open-source," but "**open-weight**" is more accurate. Usually the weights are released, but not the full training data or code. And **licenses vary**: some are very permissive, while others restrict certain commercial uses. Always read the license.

| | **Closed (API)** | **Open-weight (self-hosted)** |
|---|---|---|
| **Capability** | Usually the strongest at the frontier | Close behind, and the gap has narrowed a lot |
| **Getting started** | Very easy: get an API key and call it | You need GPUs and serving software |
| **Data privacy** | Your data goes to the provider (under their data policies) | Data never leaves your infrastructure |
| **Cost model** | Pay per token | Pay for hardware; no per-token fee |
| **Customization** | Limited to what the API offers | Full control, including fine-tuning |
| **Offline / air-gapped** | ❌ | ✅ Essential for some defense, health, and government uses |
| **Operations** | The provider handles scaling and uptime | You handle scaling, uptime, and upgrades |
| **Safety controls** | Built in by the provider | Your responsibility to add guardrails |

**How to choose:**

- **Prototyping, or when you need top capability** → closed APIs are fast and powerful.
- **Sensitive data, strict regulations, very high volume, or deep customization** → open-weight models are often the better fit.
- **Many mature teams use both:** closed models where frontier capability matters, and open-weight models where privacy, cost, or control matter more.

You'll call both kinds on the next page: closed models through provider APIs, and open-weight models locally with Ollama or at scale with vLLM. Week 13 goes deeper into serving open-weight models on GPUs.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **AI → ML → DL → GenAI** | From hand-written rules, to learned rules, to learned features, to creating content |
| **Transformer** | Processes all tokens at once, and scales extremely well |
| **Attention** | Each token decides which other tokens matter most to it |
| **Tokens** | The chunks models read, and the unit of cost and limits (about ¾ of a word) |
| **Embeddings** | Numbers that capture meaning, where similar meanings are close together |
| **Positional encoding** | Tells the model the order of tokens |
| **Context window** | The model's working memory; bigger isn't automatically better |
| **Prompt completion** | Everything is "predict the next token" |
| **Generation** | One token at a time; prefill then decode |
| **Temperature / top-k / top-p** | Control the balance between consistent and creative |
| **Hallucinations** | Confident but wrong; reduce them with grounding and verification |
| **Training vs inference** | Learn once (very expensive), use constantly (cheap per request) |
| **Foundation models** | One general model, adapted by prompting, RAG, or fine-tuning |
| **Open-weight vs closed** | Control and privacy vs. convenience and top capability |

The key idea: **an LLM is a very capable next-token predictor.** Understanding that one fact explains most of its strengths (fluent, flexible, broadly knowledgeable) and most of its weaknesses (it can't check facts, can't go back, and only knows what's in its training or its prompt).

Next, in **LLM APIs**, we'll put this into practice: calling models from OpenAI, Anthropic, Google, and others from your own code, running open-weight models locally, and managing tokens, streaming, rate limits, and cost.
