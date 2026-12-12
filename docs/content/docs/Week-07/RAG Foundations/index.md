---
title: "RAG Foundations"
description: "Build retrieval-augmented generation pipelines using dense vector embeddings, semantic chunking, and embedding models to ground LLM responses."
weight: 60
toc: true
---

## The Big Picture First

In Week 6 you learned how large language models work, how to call them through APIs, and how to write good prompts. But you probably noticed a big limitation.

A model like GPT or Claude is trained on a huge snapshot of text up to a certain date, and then its knowledge **freezes**. It doesn't know:

- your company's internal documents,
- anything that happened after its training ended,
- anything private or specific to you.

Ask it *"What's our refund policy?"* and it can only guess.

**RAG (Retrieval-Augmented Generation)** fixes this. It connects the model to **your own knowledge**, at the moment you ask a question, **without retraining the model**.

Here's the whole idea in one picture:

```text
            ┌──────────── PREPARE (once, and when docs change) ────────────┐
Documents ──► split into chunks ──► turn into embeddings ──► store in vector DB
            └──────────────────────────────────────────────────────────────┘

            ┌──────────── ANSWER (every question) ─────────────────────────┐
Question ──► embed question ──► search for similar chunks ──► top matches
                                                                  │
                     model ◄── question + retrieved chunks ◄──────┘
                       │
                       ▼
               grounded answer (with sources)
            └──────────────────────────────────────────────────────────────┘
```

Week 7 has four pages:

1. **RAG Foundations** (this page): every piece of that picture, one at a time.
2. **Advanced RAG**: techniques that make RAG work better on harder questions.
3. **Vector Databases**: the specialized databases that store and search embeddings.
4. **Document Processing & Data Ingestion**: turning messy real files into clean, up-to-date chunks.

---

## 1. What is RAG

**RAG** stands for **Retrieval-Augmented Generation**. Each word tells you what happens:

- **Retrieval:** fetch relevant information from somewhere, like pulling the right folders out of a filing cabinet.
- **Augmented:** add that information to what the model receives.
- **Generation:** the model writes its answer, as it normally would.

So with RAG, before the model answers, the system **searches** a knowledge base (documents, a database, web pages), finds the most relevant pieces, and hands them to the model **together with the question**. The model then answers using both its general knowledge and the specific information it was just given.

The best analogy is an **open-book exam**:

- Normally a model answers **closed-book**, purely from what it memorized during training.
- RAG makes it an **open-book exam**. Right before answering, the model gets to read the exact pages of the reference book that are relevant to the question.

Here's what the model actually receives:

```text
Use only the context below to answer. If the answer isn't there, say so.

Context:
[1] (Returns Policy, 2026) Customers may return items within 30 days...
[2] (Returns Policy, 2026) Refunds are processed within 14 days...

Question: How long do refunds take?
```

---

## 2. Why RAG Exists

RAG became one of the most widely used patterns in AI because it solves four separate problems at once.

| Problem | What goes wrong without RAG | How RAG helps |
|---|---|---|
| **1. Knowledge cutoff** | The model knows nothing after its training date | Retrieve current information at question time |
| **2. Private knowledge** | Internal docs, manuals, and notes were never in the training data | Feed exactly those documents in when needed |
| **3. Hallucination** | When the model doesn't know, it may confidently make things up | Give it real source material to base the answer on |
| **4. Cost of updating** | Retraining a big model is slow and very expensive | To "update" knowledge, just add or edit a document |

A little more on each:

- **Knowledge cutoff.** A model can't know about last week's announcement, because that text didn't exist when it was trained. RAG retrieves fresh information at the moment you ask.
- **Private knowledge.** Your company handbook was never published online, so the model never saw it. RAG lets you supply it on demand.
- **Hallucination.** A language model is a **text-prediction system**, not a database of verified facts. When it doesn't know, it may produce something plausible but false. Giving it real sources to work from greatly reduces this.
- **Cost of updating.** Retraining (or even partly retraining) a large model can take weeks and cost a lot. With RAG, updating what the model "knows" is as simple as adding a new document to the knowledge base.

Together, these explain why RAG is everywhere: it's **much cheaper and faster than retraining**, and it makes answers **more accurate and more current**.

---

## 3. Vector Embeddings

This sounds technical, but the idea is intuitive.

Computers are great with numbers but don't understand **meaning**. To a computer, "dog" and "puppy" are just two different strings of letters. **Vector embeddings** fix this by turning text into **long lists of numbers** (called **vectors**) in a way that captures meaning.

The key trick: **text with similar meaning gets similar numbers.**

- "dog" and "puppy" → vectors that are **close** together
- "dog" and "airplane" → vectors that are **far** apart

Picture a giant map where every word or sentence is a point. Similar ideas cluster together, like all the coffee shops in one neighborhood of a city. "King" and "queen" are near each other. "Car" and "vehicle" are near each other. The only difference from a real map is that this one has hundreds or thousands of dimensions instead of two.

```text
"dog"      → [0.21, -0.43, 0.88, 0.05, ...]   (e.g. 1,024 numbers)
"puppy"    → [0.19, -0.40, 0.85, 0.07, ...]   ← very similar
"airplane" → [-0.67, 0.31, -0.12, 0.94, ...]  ← very different
```

This numeric representation of meaning is called an **embedding**. It's the foundation of RAG, because it lets a computer measure how similar two pieces of text are **in meaning**, not just in exact wording.

---

## 4. Embedding Models

If embeddings are the numbers, **embedding models** are what **create** them. An embedding model is a specialized AI model whose only job is: **text in → vector out**.

They're different from chat models:

| Chat model (GPT, Claude) | Embedding model |
|---|---|
| Has conversations, generates new text | Generates **no** text, only a vector |
| Large and relatively expensive | Smaller, faster, much cheaper |
| Used to write the final answer | Used to make documents and questions searchable |

Many providers offer embedding models (OpenAI, Google, Cohere, Voyage, and others), and there are excellent open-source ones you can run yourself. They differ in:

- **Vector size:** shorter vectors are cheaper to store and search. Longer ones can capture more nuance.
- **Fit for your content:** some are tuned for general text, others for code, legal text, or many languages.
- **Cost and speed.**

Using one looks like this:

```python
from openai import OpenAI

client = OpenAI()
result = client.embeddings.create(
    model="text-embedding-3-small",
    input="How long do refunds take?",
)
vector = result.data[0].embedding     # a list of 1,536 numbers
```

> **Important rule:** you must use the **same embedding model** for your documents and for users' questions. Different models produce numbers on different "scales" that can't be compared. It's like measuring one distance in miles and another in kilometers, then comparing them without converting. If you switch embedding models, you must re-embed all your documents.

---

## 5. Semantic Search

The main use of embeddings is **semantic search**: searching by **meaning** instead of by exact words.

Traditional **keyword search** looks for documents that literally contain your words. Search for "car repair," and it looks for "car" and "repair." A perfect document titled "Automobile Maintenance Guide" might be missed entirely, because it doesn't contain those exact words.

Semantic search works differently:

1. Turn the query into a vector using an embedding model.
2. Find stored document vectors that are **closest** to it in "meaning space."

Since "car repair" and "automobile maintenance" mean nearly the same thing, their vectors are close, so the document is found even though **no words match**.

This is a big leap for search quality. It handles synonyms, different phrasings, and different ways of describing the same idea, without anyone manually programming in every synonym.

---

## 6. Similarity Search

**Similarity search** is the **math** that makes semantic search work. "Semantic search" describes the **goal** (find by meaning). "Similarity search" describes the **operation**: compare the query vector with stored vectors and find the closest ones.

The most common measure is **cosine similarity**. Without heavy math: it measures the **angle** between two vectors.

- Pointing in nearly the **same direction** → very similar meaning (score close to 1).
- Pointing in **different directions** → different meaning (lower score).

Here's a tiny example with 3-number vectors (real ones have hundreds or thousands):

```python
import numpy as np

def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

question = np.array([0.9, 0.1, 0.2])
chunk_a  = np.array([0.8, 0.2, 0.1])   # about refunds
chunk_b  = np.array([0.1, 0.9, 0.7])   # about shipping

cosine_similarity(question, chunk_a)    # ≈ 0.99  → very relevant
cosine_similarity(question, chunk_b)    # ≈ 0.30  → not relevant
```

A RAG system scores the stored chunks this way and returns the **top K** results, typically the top 3, 5, or 10. It doesn't hand the model everything, which would be slow, expensive, and unnecessary.

(Comparing against **every** stored vector gets slow with millions of them. Vector databases use clever shortcuts to make this fast, which you'll learn on the Vector Databases page.)

---

## 7. Chunking Strategies

Documents are often long: a 100-page handbook, a huge technical manual. You can't (and shouldn't) turn a whole document into **one** embedding:

- One vector for 100 pages becomes a blurry average that represents no part of it well.
- You don't want to hand the model 100 pages when only one paragraph answers the question.

So you split documents into smaller pieces, called **chunks**, and embed each chunk separately. When a question comes in, the system finds the specific chunk that's relevant.

How you split matters. Common strategies:

| Strategy | How it works | Pros | Cons |
|---|---|---|---|
| **Fixed-size** | Split every N words or tokens (e.g. every 500) | Simple | Can cut sentences and ideas in half |
| **Sentence / paragraph** | Split at natural boundaries | Keeps ideas intact | Chunk sizes vary |
| **Overlapping** | Each chunk repeats a little of the previous one | Ideas spanning a boundary aren't lost | Some duplicated storage |
| **Semantic** | Split where the topic changes | Each chunk is one coherent idea | More complex and slower to compute |

Overlapping chunks look like this:

```text
Chunk 1: [ ...words 1–500... ]
Chunk 2:              [ ...words 451–950... ]      ← 50-word overlap
Chunk 3:                          [ ...words 901–1400... ]
```

Choosing chunk size is a balance:

- **Too small:** a sentence pulled out of context can be confusing or misleading.
- **Too large:** the relevant part gets diluted by unrelated text, and retrieval becomes less precise.

A common starting point is a few hundred tokens per chunk with a small overlap, then adjusting based on evaluation results (covered on the Advanced RAG page).

---

## 8. Metadata Filtering

So far, everything has been about **meaning**. But often you also want to narrow results using **hard facts**. That's **metadata filtering**.

**Metadata** means "data about the data": extra structured information stored with each chunk, such as:

```json
{
  "text": "Employees receive 25 days of annual leave...",
  "source": "HR Handbook.pdf",
  "department": "HR",
  "updated": "2026-02-10",
  "language": "en",
  "access": "all-staff"
}
```

Metadata filtering applies **strict rules** alongside the meaning-based search. For example:

- only documents from the **HR** department,
- only documents **updated in the last year**,
- only documents this user is **allowed to see**.

Why is this needed? Semantic search is fuzzy. It can't **guarantee** "only show documents after January 2026," because a date isn't a matter of meaning. It's a **fact**. So:

- **Metadata filters** handle the hard, rule-based parts ("from HR," "after 2026," "user has access").
- **Semantic search** handles the fuzzy, meaning-based parts ("about parental leave").

Together they give far more precise results than either alone. Filtering by access permissions is also an important **security** practice: a user should never see retrieved content they aren't allowed to read.

---

## 9. Hybrid Search

**Hybrid search** combines **semantic search** with traditional **keyword search**, to get the strengths of both:

| | Semantic search | Keyword search |
|---|---|---|
| **Great at** | Meaning, synonyms, rephrasing | Exact terms: product IDs, error codes, names, rare acronyms |
| **Weak at** | Exact codes like `ERR-4021` or `SKU-88A1` | Different wording for the same idea |

Example: a user asks *"How do I fix error ERR-4021 when exporting?"*

- Keyword search reliably finds the doc that mentions `ERR-4021`.
- Semantic search finds docs about "export failures" even if they're worded differently.

Hybrid search runs **both** searches, then **merges and re-ranks** the results. A common merging method is **Reciprocal Rank Fusion (RRF)**, which rewards documents that rank highly in either list.

Real questions often mix general concepts with specific terms, so **many production RAG systems use hybrid search by default**.

---

## 10. Sparse vs Dense Retrieval

This is the more technical vocabulary for the two approaches above. You'll see these terms often.

**Dense retrieval** = the embedding-based, semantic approach. It's called **dense** because nearly every number in the vector has a meaningful value:

```text
dense:  [0.21, -0.43, 0.88, 0.05, -0.17, 0.62, ...]   (every value used)
```

**Sparse retrieval** = the keyword-based approach. Classic examples are **TF-IDF** and **BM25** (still very widely used). It's called **sparse** because the text is represented as a huge vector, one slot per word in the vocabulary, where **almost every value is zero**. Only the words actually in the document get a value:

```text
sparse: [0, 0, 0, 2.1, 0, 0, 0, ..., 0, 1.4, 0, ...]   (mostly zeros)
          ↑ only slots for words in the text are non-zero
```

Think of it as a checklist of every word in the language, where a document ticks only the words it contains. It's excellent at exact matching but understands nothing about meaning. To a sparse method, "car" and "automobile" are two unrelated entries.

So **hybrid search = dense retrieval + sparse retrieval, merged**. You get the conceptual understanding of dense search plus the precision of sparse search.

---

## 11. Context Assembly

After retrieval, you have a pile of relevant chunks. **Context assembly** is organizing them into a clean, well-structured package to send to the model with the user's question. It sounds simple, but it noticeably affects answer quality.

Key considerations:

- **Order matters.** Models sometimes pay less attention to information buried in the middle of a long input (often called the "lost in the middle" problem). Many systems put the most relevant chunks at the **start** or **end**.
- **Remove redundancy.** If three chunks say the same thing, including all three wastes space (and tokens cost money, Week 6) without adding value.
- **Fit the limit.** Chunks, question, and instructions together must fit within the model's **context window** (Week 6), with room left for the answer.
- **Label clearly.** Mark where each chunk starts and ends, and which source it came from, so the model can tell them apart and **cite** them.

A well-assembled context looks like this:

```text
You are a helpful assistant. Answer using ONLY the sources below.
Cite sources like [1]. If the answer isn't in the sources, say you don't know.

[1] Source: Returns Policy (updated 2026-01-15)
Customers may return most items within 30 days of delivery...

[2] Source: Returns Policy (updated 2026-01-15)
Refunds are issued to the original payment method within 14 days...

Question: I returned a jacket last week. When will I get my money back?
```

Context assembly is the **packaging step**: turning a pile of useful puzzle pieces into a clear, labeled bundle the model can use well.

---

## 12. Grounding AI Responses

Finally, **grounding**: the goal that everything on this page builds toward.

**Grounding** means making sure the model's answer is **based on real, verifiable source material**, not on its own fuzzy memory. It's the antidote to hallucination.

Every technique on this page (embeddings, chunking, metadata filtering, hybrid search, context assembly) exists to give the model the **right real sources** to ground its answer in. When RAG works well, every claim in the answer can be **traced back** to a specific retrieved chunk.

Grounding is reinforced in two main ways:

- **Explicit instructions:** "Answer **only** from the provided context. If the answer isn't there, say 'I don't know.'" It's much better for the model to admit it doesn't know than to invent something.
- **Citations:** ask the model to say which source each claim came from. Users can then check for themselves, and mistakes are much easier to catch.

Compare:

```text
❌ Ungrounded: "Refunds usually take 3–5 business days."   (sounds plausible, but made up)
✅ Grounded:   "Refunds are issued within 14 days to your original payment method [2]."
```

Grounding matters most where a confidently wrong answer could cause real harm: legal research, medical information, finance, and internal company policies. RAG moves a model from "impressively good at **sounding** right" toward "much more reliably **right**."

It doesn't eliminate mistakes entirely. Retrieval can still fetch the wrong chunk, and the model can still misread a source. That's why the **evaluation** techniques on the next page (and production monitoring in Week 10) still matter.

---

## Putting It All Together

| Step | Concept | Simple description |
|---|---|---|
| Prepare | **Chunking** | Split documents into focused pieces |
| Prepare | **Embedding models / embeddings** | Turn each chunk into a vector capturing its meaning |
| Prepare | **Metadata** | Attach facts like source, date, department, access |
| Search | **Semantic / similarity search** | Find chunks whose meaning is closest to the question |
| Search | **Hybrid search** (dense + sparse) | Combine meaning-based and keyword-based search |
| Search | **Metadata filtering** | Apply hard rules: date, department, permissions |
| Answer | **Context assembly** | Package the best chunks clearly, with labels |
| Answer | **Grounding** | Answer only from sources, with citations |

The key idea: **RAG turns a closed-book exam into an open-book exam**, giving the model the right pages at the right moment, so its answers are current, specific to you, and traceable to real sources.

Next, in **Advanced RAG**, we'll look at techniques for harder cases: questions that span many documents, better query handling, re-ranking, citations, images and diagrams, knowledge graphs, agent-driven retrieval, and how to measure whether your RAG system is actually working.
