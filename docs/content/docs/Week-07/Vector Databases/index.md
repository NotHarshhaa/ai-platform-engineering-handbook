---
title: "Vector Databases"
description: "Understand vector indexing internals and operate production vector stores including Pinecone, Qdrant, and ChromaDB with metadata filtering."
weight: 62
toc: true
---

## The Big Picture First

On the RAG Foundations page, you turned document chunks into **embeddings** (lists of numbers that capture meaning) and found the most similar ones to a question. But where do those millions of vectors actually **live**, and how do you search them in milliseconds?

That's the job of a **vector database**: a database designed to **store** vectors and **find the most similar ones fast**.

Why not just use a normal database? A regular database is great at exact questions: *"find the customer with ID 4512."* A vector database answers a very different kind of question: *"find the 5 chunks whose **meaning** is closest to this question."* Doing that quickly across millions of vectors needs special techniques.

A helpful analogy: a regular database is like a **phone book**, where you look up an exact name. A vector database is like asking a **librarian** to "find me books similar to this one." The librarian doesn't check every book in the building. They know which shelves to go to.

This page covers:

- **How vector databases work inside** (architecture).
- **Popular options**: Pinecone, Qdrant, Chroma, Weaviate, Milvus, FAISS, and alternatives like pgvector.
- **The tricks that make search fast**: index types and approximate nearest neighbor (ANN) search.
- **Designing and optimizing** your data: collections, and storage optimization.

> **Note:** vector databases are a fast-moving product category. Pricing, features, and even which products exist change often, so check each vendor's current documentation before making a real decision.

---

## 1. Vector Database Architecture

Every vector database does three core jobs:

| Job | What it means |
|---|---|
| **Store** | Keep potentially millions of vectors, plus the original text and metadata (source, date, department, and so on) |
| **Index** | Organize vectors into a clever structure **ahead of time**, so searches don't have to check every vector (Section 8) |
| **Search** | Given a query vector, quickly return the most similar stored vectors |

Around those core jobs, a production vector database usually also has:

- **A metadata store** next to the vectors, so filters like "only HR documents" or "updated after 2026" (metadata filtering, from the RAG Foundations page) can narrow the search quickly.
- **An API** your application uses: "insert this vector," "search for the closest matches," "delete this vector."
- **A distributed design.** With hundreds of millions of vectors, one machine doesn't have enough memory or power. The data is split (**sharded**) across many machines, each searches its part, and the results are **merged**.
- **Persistence.** Data is saved to disk, so it survives restarts and crashes, not just kept in fast but temporary memory.
- **Updates.** Documents change, so vectors must be added, updated, and deleted without rebuilding everything from scratch.

---

## 2. Pinecone

**Pinecone** is one of the best-known vector databases. It's **fully managed**: Pinecone runs all the servers, and you connect over the internet, much like calling an LLM API. Nothing to install, no servers to manage, no scaling to worry about.

- **Built only for vector search**, so it's highly optimized for this one job.
- **Scales automatically** as you grow from thousands to millions of vectors.

**Trade-offs:** you pay for the convenience, you get less low-level control, and costs can grow with your data compared to self-hosting.

**Best for:** teams that want a reliable RAG system running quickly, without infrastructure specialists.

---

## 3. Qdrant

**Qdrant** (pronounced "quadrant") is also built only for vector search, but it's **open source**: anyone can inspect, use, and run the code for free. You can **self-host** it (on your own servers or laptop) or use **Qdrant Cloud** (managed, like Pinecone).

- **Fast and memory-efficient**, partly because it's written in **Rust**, a language known for high-performance software.
- **Excellent filtering**: it's particularly good at combining metadata filters with vector search.

**Best for:** teams that want more control, want to avoid growing subscription costs, or must keep all data on their own servers for privacy or compliance reasons.

---

## 4. ChromaDB

**ChromaDB** ("Chroma") is an open-source vector database known for being **extremely easy to start with**. It's the go-to choice for **learning RAG, prototyping, and small projects**.

You can run it inside a Python script with a few lines, with no server and no account. It runs in memory or saves to a local folder:

```python
import chromadb

client = chromadb.Client()                       # in-memory, nothing to set up
docs = client.create_collection("company_docs")

docs.add(
    ids=["1", "2", "3"],
    documents=[
        "Refunds are issued within 14 days.",
        "Employees get 25 days of annual leave.",
        "Our office is closed on public holidays.",
    ],
    metadatas=[{"dept": "support"}, {"dept": "hr"}, {"dept": "hr"}],
)

results = docs.query(query_texts=["How much holiday do I get?"], n_results=1)
print(results["documents"])   # [['Employees get 25 days of annual leave.']]
```

Chroma even creates the embeddings for you with a default embedding model, so you don't need a separate step while learning.

**Trade-off:** in its simplest form, it isn't built for the same massive, high-traffic scale as Pinecone or a well-configured Qdrant or Milvus cluster.

**A common, sensible path:** build and experiment with Chroma, then move to a heavier system **if** your scale truly requires it.

---

## 5. Weaviate

**Weaviate** is an open-source vector database (self-hosted or managed cloud) built with AI features deeply integrated from the start.

Standout features:

- **Built-in embedding generation.** With most databases, you create embeddings yourself and send the vectors. Weaviate can call an embedding model provider **for you**, so there are fewer pieces to wire together.
- **Built-in hybrid search.** It combines semantic and keyword search (from the RAG Foundations page) out of the box.
- **A structured data model.** You define object types ("collections") with properties, a bit like tables and columns in a regular database. That's handy when you have structured data alongside unstructured text.

**Best for:** teams that want hybrid search and embedding generation built in, or have richly structured data.

---

## 6. Milvus

**Milvus** is an open-source vector database built for **massive scale**: **billions** of vectors in demanding, high-traffic production systems. It's a project of the LF AI & Data Foundation (part of the Linux Foundation) and has one of the most mature, battle-tested track records among open-source vector databases, especially at large companies.

- **Distributed architecture** that spreads enormous datasets across many machines.
- **Many index types** (Section 8), giving fine control over the trade-offs between speed, accuracy, and memory.

**Trade-off:** a steeper learning curve, and it needs more infrastructure expertise to run well. It's the opposite of Chroma's simplicity.

**Best for:** larger engineering teams with clearly demanding, large-scale requirements and the skills to operate a distributed system. (A managed version, Zilliz Cloud, is also available.)

---

## 7. FAISS

**FAISS** (Facebook AI Similarity Search) was created by Meta. It's different from everything above: **FAISS is a library, not a database**.

| Full vector database (Pinecone, Qdrant, ...) | FAISS |
|---|---|
| Network API you connect to | Code you call inside your own program |
| Built-in persistence | You handle saving and loading |
| Built-in metadata filtering | You build it yourself |
| Ready to use | A building block |

FAISS is a toolkit of highly optimized algorithms for the core math problem: **searching huge numbers of vectors fast**. It's so well optimized and trusted that some full vector databases use FAISS (or ideas from it) internally.

**Best for:** researchers and developers who want maximum control and raw performance, and are comfortable building storage, metadata handling, and network access themselves. It's less common as the direct choice for "I just want a RAG system running."

---

## 8. Index Types

Indexing is the key to how vector databases search fast, so let's dig in.

Imagine 10 million stored vectors and a new query. The simplest approach is to compare the query with **all 10 million**, one by one. This is called **flat** or **brute-force** search. It always finds the exact best matches, but it's **very slow** at scale.

An **index** is a smart structure, built **ahead of time**, that lets a search skip most of the vectors. The common types:

| Index | How it works (simple version) | Speed | Accuracy | Memory |
|---|---|---|---|---|
| **Flat** | Compare with every vector | Slow at scale | Perfect | High |
| **IVF** (Inverted File) | Group vectors into clusters, and search only the closest few clusters | Fast | Very good | Medium |
| **HNSW** (Hierarchical Navigable Small World) | A layered network of "shortcut" links between vectors | Very fast | Excellent | Higher |
| **PQ** (Product Quantization) | Compress vectors so they use far less memory | Fast | Good | Very low |

A bit more intuition for each:

- **IVF** is like sorting a library into sections. To find a cookbook, you go straight to the cooking section instead of checking every shelf in the building.
- **HNSW** is like travelling with a mix of motorways and local roads. The top layers have a few long-distance links that get you to the right area quickly, and the lower layers have many short links to zoom in on the exact spot. It offers an excellent balance of speed and accuracy, which is why it's **the most common default** in modern vector databases.
- **PQ** is about **saving memory**: it stores an approximation of each vector instead of every number at full precision. It's often **combined** with IVF (as "IVF-PQ") when you have so many vectors that full precision won't fit in memory.

Most vector databases let you choose the index type. The right choice depends on your priorities: speed, accuracy, and memory.

---

## 9. ANN Search

**ANN** stands for **Approximate Nearest Neighbor**. It's the reason vector search can be so fast, even across billions of vectors.

- **Nearest neighbor** search finds the **truly** closest vectors. That's what flat search gives you, with perfect accuracy.
- **Approximate** nearest neighbor search accepts results that are **almost certainly** among the closest, but **not guaranteed** to be the exact perfect matches every time.

Why accept "almost"? Because the trade is enormously in your favor:

| | Exact (flat) search | ANN (e.g. HNSW) |
|---|---|---|
| Accuracy | 100% | Often around 95–99% of the true top results |
| Speed on millions of vectors | Seconds (or worse) | Milliseconds |

IVF and HNSW from the previous section are both ANN techniques.

In real applications (RAG, recommendations, image search), the tiny accuracy loss is almost never noticeable. If your search returns the 4th and 5th best chunks instead of the mathematically perfect 3rd and 4th, the final answer is usually just as good. But the speed difference can be the difference between an app that feels **instant** and one that feels **broken**.

Most vector databases give you a **dial** to adjust this trade-off. For example, HNSW has a setting (often called `ef`) that controls how many candidates it explores: higher is more accurate but slower, and lower is faster but slightly less accurate.

---

## 10. Collection Design

A **collection** is a named group of vectors inside a vector database, similar to a **table** in a regular database. (Some databases call it an "index" or a "namespace," which is confusing, since "index" also means the search structure from Section 8.)

**Collection design** is planning how to organize your data. Three key decisions:

**1. How many collections, and how to split the data.** Should all company documents live in one collection, or separate ones for HR, engineering, and sales?

| One big collection | Separate collections per area |
|---|---|
| ✅ Easy to search across everything | ✅ Smaller, faster, more focused searches |
| ✅ Simpler to manage | ✅ Easy access control (HR docs only for HR) |
| ❌ Access control relies entirely on metadata filters | ❌ Harder when one question needs several areas |

There's no universal right answer. It depends on your use case.

**2. What metadata to store.** Think ahead about the filters you'll need (date? author? department? document type? access level?) and store them **from day one**. Adding a field later often means **reprocessing every document**.

**3. How the data will change.** Will documents be added daily? Updated? Deleted? Design for change from the start. Use stable IDs (for example, `"hr-handbook-v3-chunk-12"`) so you can find and replace a document's chunks when it's updated.

---

## 11. Vector Storage Optimization

Once you have millions of vectors, **storing** them efficiently becomes its own challenge. Here's why, using simple math:

```text
1,000,000 vectors × 1,536 dimensions × 4 bytes per number
  ≈ 6.1 GB of memory, just for the raw vectors
```

Techniques to keep this manageable:

- **Quantization:** store each number with **less precision**. This is closely related to the PQ index above.

  | Format | Memory for the example above | Accuracy impact |
  |---|---|---|
  | 32-bit floats (full precision) | ~6.1 GB | Baseline |
  | 8-bit integers (scalar quantization) | ~1.5 GB (4× smaller) | Usually very small |
  | 1-bit (binary quantization) | ~0.2 GB (32× smaller) | Noticeable, so often combined with re-scoring the top results at full precision |

- **Choose the right vector size.** Longer vectors capture more nuance but cost more to store and search. Some embedding models let you request **shorter** vectors. Pick what your use case actually needs instead of defaulting to the biggest.
- **Tiered storage.** Keep frequently used vectors in fast memory (RAM), and move rarely used ones to cheaper, slower storage (disk), loading them only when needed.
- **Regular cleanup and deduplication.** Over time, outdated, duplicate, or orphaned vectors pile up, like the old version of a document that was updated but never deleted. Besides wasting space, these can be **retrieved** and confuse answers, undermining the grounding from the RAG Foundations page. Clean them up regularly.

All of these balance the same three things that run through all of vector database design: **speed, accuracy, and cost**.

---

## 12. Do You Need a Separate Vector Database at All?

Everything above is a **purpose-built** vector database. But vector search is now available in many **general-purpose** databases too, and for many teams that's the simpler choice:

- **pgvector** adds vector search to **PostgreSQL**. Vectors sit right next to your normal rows, in a database you may already run. There's no new system to operate, and it's easy to combine vector search with normal SQL filters and joins:

  ```sql
  SELECT title, content
  FROM documents
  WHERE department = 'HR'
  ORDER BY embedding <=> '[0.12, -0.48, ...]'   -- <=> means cosine distance
  LIMIT 5;
  ```

  It's often a sensible default for teams already using Postgres with a moderate number of vectors. Very large or demanding workloads may need more tuning, or a dedicated engine.

- **Search engines and document databases** such as **Elasticsearch, OpenSearch, and MongoDB Atlas** offer vector search alongside the keyword search many of them already do, which makes **hybrid search** straightforward.
- **Newer options** such as **LanceDB** and **Turbopuffer** also exist. Different comparisons highlight different ones, which shows the field is still evolving.

**Rule of thumb:** if a database you already run supports vector search well enough for your scale, **start there**. Move to a dedicated vector database when you outgrow it, or when you need its specific strengths: very large scale, advanced filtering, or fully managed operation.

---

## Putting It All Together

| Option | Type | Best for |
|---|---|---|
| **Pinecone** | Fully managed | Fast start, no infrastructure work |
| **Qdrant** | Open source + cloud | Performance, rich filtering, self-hosting |
| **Chroma** | Open source, lightweight | Learning, prototypes, small apps |
| **Weaviate** | Open source + cloud | Built-in hybrid search and embedding generation |
| **Milvus** | Open source, distributed | Billions of vectors at large companies |
| **FAISS** | Library | Custom systems, research, maximum control |
| **pgvector / Elasticsearch / OpenSearch / MongoDB** | Existing databases with vector search | Teams that want fewer systems to run |

| Concept | One-line summary |
|---|---|
| **Index** | A structure built ahead of time so search skips most vectors |
| **HNSW** | The popular default: layered shortcuts, fast and accurate |
| **ANN** | Trade a tiny bit of accuracy for a huge gain in speed |
| **Collections** | How you organize vectors, so plan metadata and updates up front |
| **Quantization** | Store vectors with less precision to save lots of memory |

The key idea: **a vector database finds "similar meaning" fast by organizing vectors cleverly ahead of time, and accepting "almost perfect" instead of "perfect."**

That wraps up Week 7. You now know how to give a model the right knowledge at the right moment. In **Week 8**, we move from answering questions to **taking action**: AI agents that plan, use tools, and work step by step toward a goal.
