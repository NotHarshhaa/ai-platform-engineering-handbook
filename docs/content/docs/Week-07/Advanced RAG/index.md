---
title: "Advanced RAG"
description: "Scale RAG accuracy with multi-document retrieval, parent-child chunk hierarchies, recursive retrieval, query transformation, and re-ranking."
weight: 61
toc: true
---

## The Big Picture First

The previous page built **basic RAG**: chunk your documents, embed them, find the closest chunks to a question, and hand them to the model. That works well for simple, single-fact questions like *"What's our refund policy?"*

But real users ask harder things:

- *"Compare our Q1 and Q3 sales."* The answer is spread across **several documents**.
- *"what about the refund thing"* is a **vague** question that searches badly.
- *"Show me the wiring diagram for part X."* The answer is an **image**, not text.
- *"Which suppliers are connected to the vendor in that regulatory case?"* This needs **relationships**, not similar text.

Basic RAG struggles with all of these. **Advanced RAG** is a toolbox of techniques that improve each stage of the pipeline:

| Stage | Problem | Techniques on this page |
|---|---|---|
| **Before search** | The question is vague or complex | Query transformation |
| **During search** | Answers span documents, or need context | Multi-document RAG, parent-child retrieval, recursive retrieval, Graph RAG, multi-modal RAG |
| **After search** | Results poorly ordered, or too long | Re-ranking, context compression |
| **Answer** | Users can't verify claims | Citation generation |
| **Whole pipeline** | Fixed steps can't adapt | Agentic RAG |
| **Measuring** | "Is it actually working?" | RAG evaluation |
| **Choosing** | "Which kind of RAG do I need?" | Types of RAG compared |

You don't need every technique. Start with basic RAG, **measure** it (Section 11), and add techniques that fix the problems you actually see.

---

## 1. Multi-Document RAG

Simple explanations of RAG make it sound like you're searching one big pile of text. In reality, useful RAG systems search across **hundreds or thousands of separate documents**, and many answers need pieces from **several** of them.

Here's an example. *"Compare our Q1 and Q3 sales performance."* The answer needs the **Q1 report** and the **Q3 report**. A naive system that grabs the overall top 5 chunks might return 5 chunks from Q3 and none from Q1, because Q3's chunks happened to score slightly higher. The comparison is then impossible.

Handling this well means being deliberate:

- **Get a good spread** of results across the relevant documents, not just the overall top few chunks. For example, retrieve the top 3 from **each** relevant document.
- **Break the question into sub-questions** (query decomposition, Section 4): "Q1 sales figures" and "Q3 sales figures," each with its own search.
- **Label which document each chunk came from**, so the model can say "the Q1 report says X, while the Q3 report says Y" instead of blending sources together.

---

## 2. Parent-Child Retrieval

The previous page described a chunking tension:

- **Small chunks** → precise search (a focused chunk gives a focused embedding), but **too little context** for the model to answer well.
- **Large chunks** → plenty of context, but **blurrier** search.

**Parent-child retrieval** gets the best of both by using **different chunks for searching and for answering**:

1. Split documents into **small "child" chunks** (say, 2–3 sentences) and embed those for searching.
2. For each child, remember its **larger "parent"**: the full paragraph, section, or page it came from.
3. **Search** using the small children. But **hand the model** the parent that contains the matching child.

```text
Parent (whole section on "Refunds"):
┌───────────────────────────────────────────────────────────┐
│ child 1: Refunds go to the original payment method.       │
│ child 2: Processing takes up to 14 days.   ◄── best match │
│ child 3: Gift cards are refunded as store credit.         │
└───────────────────────────────────────────────────────────┘
Search matches child 2 precisely → the model receives the whole parent section.
```

The model gets the precise match **plus** the surrounding context it needs, such as the gift card exception.

---

## 3. Recursive Retrieval

**Recursive retrieval** doesn't stop after one search. It does several rounds, where each round uses what was learned in the previous one.

That's how a human researcher works: search, read, notice a reference to something important, search for **that**, and repeat until they have the full picture.

Example:

```text
Question: "What security certification does our payment vendor have?"

Round 1: search "payment vendor" → finds "Our payment processor is PayCo (see vendor list)"
Round 2: search "PayCo vendor profile" → finds "PayCo: ISO 27001 certified, PCI DSS Level 1"
Answer:  "PayCo, our payment vendor, is ISO 27001 certified and PCI DSS Level 1 compliant."
```

The first search alone could never have answered this, because the certification wasn't mentioned in the same place as "payment vendor."

Recursive retrieval is especially useful for **hierarchical** content, such as a manual with chapters and sub-sections. Search first for the right **chapter**, then search **within** that chapter for the right sub-section, instead of searching everything at one level of detail.

---

## 4. Query Transformation

The way users type questions is often **not** the best way to search. **Query transformation** improves the question **before** searching. Common techniques:

| Technique | What it does | Example |
|---|---|---|
| **Query rewriting** | Turns a vague or casual question into a clear one | "what about the refund thing" → "What is the company's refund policy?" |
| **Query expansion** | Creates several phrasings, searches with all, and merges the results | "laptop won't charge" → also search "notebook battery not charging," "power adapter fault" |
| **Query decomposition** | Splits a complex question into simpler sub-questions | "Compare Europe vs Asia marketing spend and ROI" → (1) Europe spend, (2) Asia spend, (3) ROI of each |
| **HyDE** | Writes a hypothetical answer, then searches with **that** | See below |

**HyDE (Hypothetical Document Embeddings)** is a clever one. Instead of embedding the user's short question, you first ask the model to write a **made-up example answer**, then search using the embedding of that answer:

```text
Question: "Can I bring my dog to the office?"

Hypothetical answer (written by the model, may be wrong!):
  "Our pet policy allows well-behaved dogs in designated areas on
   Fridays, provided they are vaccinated and registered with Facilities."

→ Embed THIS text and search with it.
```

Why does it work? A real policy document reads much more like that hypothetical answer than like a short casual question, so their embeddings are closer. The made-up answer is **only used for searching**. The final answer still comes from the real retrieved documents.

---

## 5. Re-ranking

**Re-ranking** adds a quality-control step **after** the initial search and **before** the model sees the results.

The problem: the fast search methods vector databases use (called approximate nearest neighbor search, covered on the next page) are optimized for **speed**, searching millions of vectors in milliseconds. The top results are usually relevant, but **not perfectly ordered**.

Re-ranking is a two-stage approach:

1. **Fast search** retrieves a larger candidate list. For example, the **top 50** instead of the top 5.
2. A slower, more careful **re-ranker** model (often a **cross-encoder**) reads each candidate **together with the question** and scores how well it actually answers it.
3. Only the **best few** after re-scoring go to the model.

```python
from sentence_transformers import CrossEncoder

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

question = "How long do refunds take?"
candidates = vector_db.search(question, top_k=50)        # fast, rough
scores = reranker.predict([(question, c.text) for c in candidates])
best = [c for _, c in sorted(zip(scores, candidates), key=lambda p: p[0], reverse=True)][:5]
```

Why not use the careful method for everything? It's far too slow and expensive to run against millions of documents. It's only practical on a short list. So: **fast search narrows millions down to dozens, and careful re-ranking picks the best few.** (Hosted re-ranking APIs from providers such as Cohere and Voyage are also common.)

---

## 6. Context Compression

Every model has a limited **context window** (Week 6), and even within the limit, long bloated context costs more and can **lower** answer quality, because important details get buried.

**Context compression** shrinks retrieved chunks **before** they reach the model, keeping only what's relevant to **this** question.

Two common approaches:

- **Extractive compression:** keep only the sentences that matter, and drop the rest.

  ```text
  Retrieved chunk (6 sentences about returns, shipping, warranties, and refunds)
        ↓ keep only what answers "How long do refunds take?"
  "Refunds are issued to the original payment method within 14 days."
  ```

- **Summarization with a smaller model:** a cheap, fast model condenses each chunk to its key points before the main (more expensive) model writes the answer. The small extra cost of summarizing is often outweighed by a much smaller, cheaper, more focused final prompt.

The goal is a good **signal-to-noise ratio**: as much useful information as possible, with as little irrelevant text as possible.

---

## 7. Citation Generation

The previous page introduced citations as part of grounding. Here's how to do them well, because they're central to **trustworthy** RAG.

**Citation generation** means the model explicitly says which source (and ideally which passage) supports each claim, like footnotes in an article.

Why it matters:

- **Trust.** Users can click through and verify. An answer with no sources is much harder to trust.
- **Catching mistakes.** If the model misreads a source, citations make the error easy to spot.
- **Better grounding.** A model that must cite every claim is pushed to stay close to the sources instead of drifting into made-up territory.

Doing it well takes two steps:

1. During **context assembly**, label each chunk with an ID and its source (`[1] Returns Policy, p.2`).
2. **Instruct** the model to put those IDs next to each claim, and don't leave citations optional.

```text
Answer: You can return items within 30 days of delivery [1], and refunds
        reach your original payment method within 14 days [2]. Gift cards
        are refunded as store credit instead [3].

Sources:
[1] Returns Policy (2026), section 1
[2] Returns Policy (2026), section 3
[3] Gift Card Terms (2025), section 4
```

Many teams also **check** citations automatically: does chunk [2] really say "14 days"? This is the groundedness checking you'll meet again in Week 10.

---

## 8. Multi-Modal RAG

Everything so far assumed **text**. But a lot of valuable information is in **images, charts, diagrams, tables, scanned PDFs, audio, and video**. **Multi-modal RAG** extends RAG to these.

The key ingredient is **multi-modal embedding models**, which turn images (and other content) into vectors in the **same meaning space** as text. Then a **text** query can find a relevant **image**, and vice versa:

```text
Query: "wiring diagram for the X200 power board"
        │ embed (text)
        ▼
Shared meaning space ──► closest match: [image] X200_power_wiring.png
```

There are two common approaches:

| Approach | How it works |
|---|---|
| **Embed images directly** | A multi-modal embedding model embeds the image itself |
| **Convert to text first** | A vision model describes each image or chart in words ("Bar chart showing Q3 revenue up 12%..."), and that description is embedded like normal text |

Here's an example. A RAG system over technical manuals can answer *"Show me the wiring diagram for this part"* by finding the actual diagram, not just paragraphs that mention it.

Multi-modal RAG is harder than text RAG:

- good multi-modal embedding models are less mature and more specialized,
- assembling a context that mixes text and images for the model to reason over adds complexity.

But it's increasingly important, because so much useful knowledge lives in diagrams, screenshots, charts, and scanned documents. (Week 15 goes deeper into multimodal AI.)

---

## 9. Graph RAG

**Graph RAG** organizes knowledge differently. Instead of only a pile of independent text chunks, it builds a **knowledge graph**: a network of **entities** (people, companies, products, places) connected by **labeled relationships** ("works for," "supplies," "is located in").

```text
 [Acme Corp] ──supplies──► [Globex Ltd] ──involved_in──► [2026 Safety Recall]
      │                          ▲
  located_in                 subsidiary_of
      ▼                          │
  [Germany]                [Initech Group]
```

Why bother, when vector search works so well? Vector search is great for **"what does the text say about X?"** questions. It struggles with **"how are these things connected?"** questions, like:

> *"Which of our suppliers are connected to the vendor involved in that recent recall?"*

No single chunk contains that answer. You have to **follow relationships** across many facts. Graph RAG can **traverse** the graph (Acme supplies Globex, and Globex was involved in the recall) to find it.

The graph is usually built **automatically**: an AI model reads your documents and extracts entities and relationships. That's also the main **trade-off**: building and maintaining the graph costs extra time and money. It's worth it when relationship questions are central to your use case, such as organizational structures, supply chains, investigations, or research across tightly connected information.

---

## 10. Agentic RAG

**Agentic RAG** combines RAG with **AI agents** (Week 8): AI systems that decide their own steps.

Basic RAG is a **fixed pipeline**: search once, retrieve, answer, done. Agentic RAG lets the **model decide** what to do at each step:

- "These results aren't good enough, so I'll search again with a better query."
- "This question needs **both** the HR and finance knowledge bases."
- "I already know this confidently, so no search is needed."
- "I need a **calculation** or a **live database** lookup, not a document search."

```text
Question: "Is our refund rate higher than last year, and why?"

Agent: search refund policy docs ──► not enough
       query analytics DB: refund rate 2025 vs 2026 ──► 4.1% → 6.3%
       search support tickets about refunds in 2026 ──► many mention "late delivery"
       answer: "Yes, up from 4.1% to 6.3%. Support tickets suggest late deliveries
                are the main driver [ticket summary]."
```

The agent can use the other techniques on this page as tools: query transformation to rephrase, recursive retrieval for follow-ups, and re-ranking to judge result quality. The key difference is that these choices are made **dynamically by the model**, not fixed in advance by the developer.

**Trade-offs:** much more flexible for complex, multi-step questions, but **less predictable**, and usually **slower and more expensive** than a simple single-pass pipeline. Use it when your questions truly need it.

---

## 11. RAG Evaluation

With so many moving parts, how do you know your RAG system is actually good? **RAG evaluation** replaces "try a few questions and eyeball the answers" with systematic measurement.

A RAG system can fail at **different stages**, so you measure each one:

| What to measure | Question it answers | If it's low… |
|---|---|---|
| **Retrieval quality** | Did we find the right chunks? | Fix chunking, embeddings, hybrid search, re-ranking |
| **Faithfulness** (groundedness) | Does the answer stick to what the sources say? | Fix prompts and grounding instructions |
| **Answer relevance** | Does the answer actually address the question? | Fix query handling and prompts |

Retrieval quality is often measured with metrics such as:

- **Recall@k:** of the chunks that **should** have been found, what fraction appeared in the top k?
- **Precision@k:** of the top k chunks retrieved, what fraction were actually relevant?
- **MRR (Mean Reciprocal Rank):** how high up the list does the first correct chunk appear?

For example, if the correct chunk is ranked 1st for one question, 2nd for another, and missing for a third, retrieval is working sometimes, and the third question shows exactly where to look.

Three common ways to evaluate:

| Method | Pros | Cons |
|---|---|---|
| **Human evaluation** | Most trustworthy | Slow and expensive |
| **LLM-as-judge**: a capable model scores faithfulness and relevance using clear criteria | Scales to thousands of answers | Somewhat less reliable than careful humans |
| **Benchmark test sets**: fixed questions with known answers and known correct sources | Repeatable, so you can compare before and after a change | Takes effort to build, and must be kept up to date |

Open-source tools such as Ragas, and the observability platforms you'll meet in Week 10, help automate this.

Why it matters so much: chunking, embedding model, retrieval method, re-ranking, and prompts all interact. Without measurement, you can't tell which part is failing, or whether a change (like switching embedding models or adding re-ranking) actually **helped** or quietly made things worse.

---

## 12. Types of RAG at a Glance

People often talk about "types of RAG." Most are combinations of the techniques above, packaged under a name:

| Type | How it works | Choose it when |
|---|---|---|
| **Naive RAG** | Embed, search, answer | You need a baseline, or have a simple FAQ |
| **Advanced RAG** | Adds query rewriting, hybrid search, and re-ranking | Most production systems |
| **Modular RAG** | Separate, swappable steps, with a router choosing between sources | You have several data sources |
| **Graph RAG** | Follows relationships between entities | Questions connect many documents |
| **Agentic RAG** | An agent decides what to search, and whether to search again | Questions need several steps |
| **Corrective RAG (CRAG)** | Grades the retrieved chunks, and tries another source if they're poor | Search often misses, and wrong answers are costly |
| **Self-RAG** | The model decides whether it needs to search, and checks its own answer | You want to skip needless searches (the original version uses a specially trained model) |
| **Multimodal RAG** | Also searches images, charts, and tables | Manuals, slides, scanned files |

The corrective idea is easy to add to any pipeline:

```text
question ──► search ──► are these chunks relevant?
                          ├─ yes ──► answer with sources
                          └─ no ───► rewrite the question, or try another source
                                        └─ still nothing ──► say "I don't know"
```

Going down the table generally adds cost, delay, and things that can break. Build **naive RAG** first as your baseline. Most production systems then settle on **advanced RAG**. Go further only when evaluation shows a type of question it can't handle.

---

## Putting It All Together

| Technique | Fixes | One-line idea |
|---|---|---|
| **Multi-document RAG** | Answers spread across files | Retrieve a spread, and label sources |
| **Parent-child retrieval** | Precise search but too little context | Search small, answer with the big surrounding section |
| **Recursive retrieval** | One search isn't enough | Search, read, search again |
| **Query transformation** | Vague or complex questions | Rewrite, expand, decompose, or use HyDE |
| **Re-ranking** | Results poorly ordered | Fast search for 50, careful re-rank down to 5 |
| **Context compression** | Long, noisy context | Keep only the relevant sentences |
| **Citation generation** | Unverifiable answers | Label chunks, and require citations |
| **Multi-modal RAG** | Knowledge in images and charts | Embed images, or describe them as text |
| **Graph RAG** | "How are these connected?" questions | Follow relationships in a knowledge graph |
| **Agentic RAG** | Fixed pipelines can't adapt | Let an agent decide when and how to retrieve |
| **RAG evaluation** | "Is it working?" | Measure retrieval, faithfulness, and relevance |
| **Types of RAG** | "Which one do I need?" | Start with naive RAG, move to advanced RAG, and add more only when evals demand it |

The key idea: **start simple, measure, then add the technique that fixes the problem you actually see.**

Next, in **Vector Databases**, we'll look at the specialized databases that store and search embeddings at scale: how they work inside, the popular options (Pinecone, Qdrant, Chroma, Weaviate, Milvus, FAISS, pgvector), and the indexing tricks that make searching millions of vectors take milliseconds.
