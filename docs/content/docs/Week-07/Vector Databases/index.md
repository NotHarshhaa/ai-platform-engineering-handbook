---
title: "Vector Databases"
description: "Understand vector indexing internals and operate production vector stores including Pinecone, Qdrant, and ChromaDB with metadata filtering."
weight: 62
toc: true
---


*A note before you start: vector databases are a fast-moving product category. Pricing, features, and even which products are offered change often, so check each vendor's current documentation before making a real decision.*

## 1. Vector Database Architecture

Let's start by understanding, at a high level, what is happening inside a vector database. This foundation will make everything else in this guide easier to follow.

At its core, a vector database needs to do three main jobs:

- **Store** vectors. It needs to hold onto potentially millions of these long lists of numbers, along with the original text they represent and any extra metadata (like the document title, date, or category discussed in the RAG explanation).
- **Index** those vectors. This is a crucial step covered in more detail later. The short version is that the database organizes the vectors in a clever internal structure so that searching later is fast. Otherwise it would have to compare your query against every single vector one by one, which would be painfully slow at large scale.
- **Search.** When a new query vector comes in, it needs to rapidly find the already-stored vectors that are most similar to it, and return them.

Beyond these three core jobs, a well-built vector database architecture typically includes a few other important pieces:

- **A metadata store** sitting alongside the vectors. When you filter by things like date or category (as discussed with metadata filtering), the system can quickly narrow down candidates using these structured fields before or during the similarity search. It doesn't have to check every stored vector.
- **An API layer.** This is a set of instructions the database understands, like "insert this vector," "search for the closest matches to this vector," or "delete this vector." It is how your application talks to the database.
- **A distributed architecture,** in many production vector databases. Instead of running on a single computer, the data and workload are spread across many machines working together. This matters because when you have hundreds of millions of vectors, no single computer has enough memory or processing power to handle it all efficiently. The database intelligently splits ("shards") the data across multiple machines, and combines ("merges") results from each machine when a search is performed.

Finally, most vector databases also handle two more things:

- **Persistence.** This means making sure your data survives even if the computer it runs on restarts or crashes. It is usually done by regularly saving data to disk, instead of keeping everything only in fast but temporary memory.
- **Updates.** Documents in your knowledge base change over time. Old vectors need to be updated or deleted, and new ones added, without rebuilding the entire search index from scratch every time.

---

## 2. Pinecone

Pinecone is one of the most well-known vector databases. It is a "fully managed" service. Pinecone runs and maintains all the servers and infrastructure for you, and you connect to it over the internet, similar to how you'd use an LLM API. You never have to install anything, manage servers, or handle scaling yourself. You send your vectors to Pinecone and query them, and Pinecone handles everything behind the scenes.

This makes Pinecone a very popular choice for teams that want to get a RAG system running quickly, without hiring specialized infrastructure engineers to manage a database. It is built specifically and exclusively for vector search. (Some of the other options covered here started as general-purpose databases and added vector search later.) This tends to make it highly optimized and reliable for this use case. Pinecone also handles scaling automatically. As your data grows from thousands to millions of vectors, Pinecone manages the underlying complexity of spreading that data across more infrastructure, without you manually intervening.

The tradeoff is that, as a fully managed commercial service, you pay for convenience. Since you are not running the infrastructure yourself, you have less low-level control over how things are configured. Costs can also add up as your data grows, compared to some self-hosted alternatives. It is a strong choice for teams that value speed of development and reliability over maximum control or minimizing infrastructure costs.

---

## 3. Qdrant

Qdrant (pronounced "quadrant") is a vector database that, like Pinecone, is built specifically and exclusively for vector search. But there is an important difference. Qdrant is open source, meaning its code is publicly available for anyone to inspect, use, and even run themselves for free. Qdrant offers both a self-hosted option (you download it and run it on your own servers or computer) and a managed cloud option (where Qdrant runs it for you, similar to Pinecone, for those who want the convenience without the setup).

Qdrant is well known in the developer community for being fast and efficient. This is partly because it is built in a programming language called Rust, which is known for producing very high-performance, memory-efficient software. It also has a reputation for rich, flexible filtering. It is particularly good at combining metadata filtering (as discussed earlier) with vector similarity search, quickly and flexibly.

Because it offers a solid free, self-hosted option, Qdrant tends to appeal to developers and companies that:

- Want more control over their infrastructure.
- Want to avoid ongoing subscription costs as their data scales.
- Have specific requirements, such as keeping all data entirely within their own servers for privacy or compliance reasons, that a fully managed third-party service can't easily satisfy.

---

## 4. ChromaDB

ChromaDB (often just called "Chroma") is another open-source vector database. It is particularly well known and loved for being extremely easy and lightweight to get started with. Pinecone and Qdrant are often used for larger, production-scale systems. Chroma has built a strong reputation as the go-to choice for developers who are learning RAG for the first time, prototyping quickly, or building smaller-scale applications.

A big part of Chroma's appeal is its simplicity. You can get a vector database running with a few lines of code, directly inside a Python script. You don't need to set up a separate server or sign up for an account. It can run entirely in memory or save data locally to a file on your computer. That makes it perfect for experimentation, learning, small projects, or the early prototyping phase of a larger project, before you are ready to invest in heavier infrastructure.

The tradeoff is that Chroma, especially in its simplest form, isn't typically designed for the same massive scale or high-traffic, distributed, production-grade workloads as something like Pinecone or a well-configured Qdrant cluster. So a common, sensible pattern is to build and test your RAG application with Chroma because it is fast and simple to iterate with. Then, once you are ready to launch a large-scale production application, migrate to a heavier system if your scale genuinely requires it.

---

## 5. Weaviate

Weaviate is another open-source vector database. One thing that sets it apart is that it was built with AI and machine learning deeply integrated into its core design from the start, rather than added later. It offers both self-hosted and managed cloud options, similar to Qdrant.

One standout feature of Weaviate is its built-in support for automatically generating embeddings for you. With some other vector databases, you generate the vector embeddings yourself (using a separate embedding model, as discussed earlier) and hand the already-made vectors to the database. Weaviate can optionally handle that embedding-generation step internally, connecting directly to various embedding model providers. This can simplify the setup of a RAG pipeline, since you have fewer separate pieces to wire together yourself.

Weaviate also has strong support for hybrid search (combining semantic and keyword search, covered in the RAG explanation) built directly into the product. It supports a rich data model where you define structured "classes" or types of objects with defined properties, similar in spirit to defining tables and columns in a traditional database. This can make it a good fit for applications with more complex, structured data alongside unstructured text.

---

## 6. Milvus

Milvus is an open-source vector database built from the ground up with a strong focus on massive scale. It is designed to handle billions of vectors reliably in demanding, high-traffic production environments. It is part of a broader open-source foundation, and it has one of the more mature, battle-tested track records among open-source vector databases, particularly among larger companies with very large-scale AI infrastructure needs.

Milvus has a distributed architecture designed to spread enormous datasets across many machines efficiently. It supports a wide range of the index types discussed shortly, giving engineering teams fine-grained control over the tradeoffs between search speed, accuracy, and memory usage. Because of this focus on scale and configurability, Milvus tends to have a steeper learning curve and requires more infrastructure expertise to set up and manage well, compared to something like Chroma's beginner-friendly simplicity.

Milvus is generally the choice a larger engineering team reaches for once they have a clear, demanding, large-scale production requirement. They also need the technical expertise to configure and maintain a more complex distributed system, in exchange for the performance and scale it can deliver.

---

## 7. FAISS

FAISS stands for Facebook AI Similarity Search. It was originally developed by Meta, formerly known as Facebook. It is a bit different in category from everything else discussed so far. FAISS is not really a full "database" in the same sense as Pinecone, Qdrant, Weaviate, or Milvus. It doesn't have a network API you connect to, built-in persistence, or metadata filtering out of the box. Instead, FAISS is a software library. It is a toolkit of highly optimized algorithms for fast similarity search on vectors. Developers can use it as a building block inside their own applications, or even inside other vector databases.

In fact, some of the more full-featured vector databases use FAISS's algorithms, or ideas from them, as part of their own systems. FAISS is so well optimized and widely trusted for the core mathematical problem of searching through huge numbers of vectors quickly.

Because it is a lower-level library rather than a ready-to-use database, FAISS tends to be the choice for developers and researchers who want maximum control and top-tier raw performance. They need to be comfortable building the surrounding infrastructure (like storage, metadata handling, and network access) themselves, rather than getting it provided out of the box. It is a fantastic option for research projects, highly custom systems, or as the internal engine that powers a bigger, custom-built application. It is less commonly the direct choice for someone who just wants to quickly stand up a working RAG system without a lot of extra engineering.

---

## 8. Index Types

We've mentioned "indexing" a few times now, so let's dig into what it means. It is one of the most important concepts for understanding how vector databases achieve fast search.

Imagine you have ten million stored vectors, and someone sends in a new query vector. The most straightforward way to find the closest matches would be to compare the query against every one of those ten million vectors, one at a time, and see which are closest. This approach is often called a "flat" or "brute-force" search. It is guaranteed to find the truly correct, exact closest matches every time. But it is extremely slow at large scale, because you are doing millions of comparisons for every search.

An index is a cleverly organized internal data structure, built ahead of time, to make searches much faster by avoiding the need to compare against every stored vector. There are several common types of indexes used in vector databases, each with different tradeoffs:

- **Flat index** is the brute-force approach described above. It is simple and perfectly accurate, but slow once you have a lot of vectors. It is mainly practical for smaller datasets where speed isn't a major concern, or as a baseline for comparing the accuracy of faster methods.
- **IVF (Inverted File Index)** works by first grouping similar vectors together into clusters. Imagine sorting all your vectors into a set of buckets, where each bucket roughly represents a "neighborhood" of similar meaning. When a new search comes in, the system first figures out which few buckets are most likely to contain the closest matches. It only searches carefully within those buckets, which dramatically cuts the number of comparisons needed.
- **HNSW (Hierarchical Navigable Small World)** is one of the most popular and widely used index types in modern vector databases. Without getting too deep into the technical details, it builds a multi-layered network of connections between vectors, a bit like a web of shortcuts. A search can quickly "hop" through a small number of well-chosen connections to zero in on the closest neighborhood, instead of wandering through the whole dataset. HNSW is generally known for an excellent balance of speed and accuracy, which is why it has become such a common default choice.
- **PQ (Product Quantization)** is a different kind of technique, focused on compressing vectors to use much less memory. It approximates the numbers in each vector using a smaller set of representative values, instead of storing the full precision of every number. It is often combined with other index types (like IVF) when you have so many vectors that storing them all in full precision in memory would be prohibitively expensive.

In practice, most vector databases let you choose which index type to use. The right choice depends on your priorities around speed, accuracy, and memory usage, which brings us to the next topic.

---

## 9. ANN Search

ANN stands for Approximate Nearest Neighbor. Understanding this concept is key to understanding why vector search can be so fast even at massive scale.

Let's unpack the term. "Nearest Neighbor" search means finding the vectors that are truly the closest match, mathematically, to your query. This is what the brute-force flat index gives you, with perfect, guaranteed accuracy. "Approximate" means the system is willing to accept results that are very likely correct, or extremely close to correct, but not mathematically guaranteed to be the perfect, exact closest matches every single time.

Why would anyone deliberately accept slightly less-than-perfect accuracy? In exchange for giving up a tiny, often barely noticeable amount of accuracy, you can gain an enormous improvement in speed. You can often search through millions or billions of vectors in milliseconds, instead of the seconds or even minutes a perfectly exact brute-force search might take at that scale. All the index types just discussed (like HNSW and IVF) are examples of ANN techniques. They are designed to very quickly find results that are almost certainly among the true closest matches, without doing the exhaustive, expensive work of checking everything.

In the vast majority of real-world applications, such as RAG systems answering questions, product recommendation systems, or image search, this small tradeoff in perfect accuracy is unnoticeable in practice and well worth it for the gain in speed. Suppose your search returns the 4th and 5th closest matches instead of the mathematically perfect 3rd and 4th. The difference in the quality of the final AI-generated answer is usually negligible. But the speed difference between approximate and exact search at large scale can be the difference between an application that feels instant and one that feels painfully slow.

Most vector databases let you tune how "approximate" you are willing to be. This gives you a dial to adjust between faster-but-slightly-less-accurate and slower-but-more-accurate, depending on what your application needs.

---

## 10. Collection Design

A "collection" generally refers to a distinct, organized group of vectors within your vector database. It is conceptually similar to a "table" in a traditional database. (Depending on the database, it may also be called an "index" or a "namespace." This can get confusing, since we just used "index" to mean something else above.) Collection design is the thoughtful planning of how you organize and structure your data across one or more of these collections.

Getting collection design right matters more than beginners often expect. There are a few important decisions:

- **How many collections to use, and how to divide your data among them.** For example, should all your company's documents from every department live in one big collection? Or should you create separate collections for HR, engineering, and sales documents? There's no single universal right answer. It depends on your use case. Separate collections can improve search speed and relevance, since you are searching a smaller, more focused set of vectors. They can also make access control simpler, by giving different users permission to search only certain collections. But splitting things up too aggressively adds complexity, especially if a single user question sometimes needs to draw from multiple collections at once.
- **What metadata fields to include** alongside each vector. As discussed in the RAG section, well-chosen metadata enables precise filtering later. Good collection design means thinking ahead about the filtering you will need (by date? by author? by department? by document type?). That information should be captured as structured metadata from the start. Otherwise you may realize later that you need it, and have to go back and reprocess everything.
- **How the collection will grow and change over time.** Will new documents be added continuously? Will old documents need to be updated or removed? Good collection design anticipates this from the start. It isn't built only around a fixed, unchanging snapshot of data that becomes awkward to maintain once things inevitably change.

---

## 11. Vector Storage Optimization

As your collection of vectors grows into the millions, storing all that data efficiently becomes its own important challenge, separate from searching it quickly. Several established techniques keep storage costs and memory usage manageable:

- **Quantization** is one of the most important techniques, and it connects directly to the Product Quantization index type mentioned earlier. The core idea is to reduce the precision of the numbers stored in each vector. Instead of storing every number at maximum, full precision, which takes more memory, you store a slightly less precise, compressed approximation of each number. This can dramatically shrink the memory needed to store your vectors, sometimes by a factor of four, eight, or even more. It causes only a very small, often barely noticeable, reduction in search accuracy.
- **Choosing the right vector dimensionality** is another lever. Remember, the embedding model you choose determines how long each vector is, meaning how many numbers make up the list. Longer vectors generally capture more nuanced meaning, but take up more storage and are slower to search. Some embedding models offer smaller vector sizes as an option to help control this tradeoff. Choosing an embedding model sized for your actual needs, instead of defaulting to the largest available option, is an important optimization decision.
- **Tiered storage** means not all your data needs to sit in the fastest, most expensive type of memory at all times. Frequently accessed or recently added vectors might be kept in fast memory (RAM) for instant access. Older or less frequently accessed vectors get moved to slower, cheaper storage (like a hard drive), and are only loaded into fast memory when needed for a search. This mirrors a very common pattern across computer systems, applied here to vector data.
- **Regular cleanup and deduplication** matters more than people often expect. Over time, especially in systems where documents are updated frequently, it is easy to accumulate outdated, duplicate, or orphaned vectors. An example is old versions of a document that was since updated, where the old vector never got deleted. Periodically cleaning these up keeps both storage costs and search accuracy in good shape. Outdated or duplicate content in your collection can also occasionally get retrieved and confuse the final AI-generated answer, undermining the grounding discussed in the previous RAG explanation.

Taken together, all of these storage optimization techniques solve the same underlying tension that runs through almost every part of vector database design. They balance speed, accuracy, and cost against each other, and make deliberate, informed tradeoffs among the three based on what matters most for your application.

---

## 12. Other Options: Do You Need a Separate Vector Database at All?

The products covered above are all "purpose-built" vector databases. It's worth knowing that vector search is no longer limited to these. Many general-purpose databases and search engines now offer it too, and for many teams this is the simpler choice:

- **pgvector** is an extension that adds vector search to PostgreSQL. Your vectors sit right beside your regular rows, in the database you may already run. This means no new system to operate, and it makes it easy to combine vector search with ordinary filters and joins. It is often a sensible default for teams already using Postgres, particularly with a moderate number of vectors. Very large or very demanding workloads can need more tuning, or a dedicated engine.
- **Search engines and document databases** such as Elasticsearch, OpenSearch, and MongoDB Atlas also offer vector search, alongside the keyword search many of them are already used for. This makes hybrid search (covered in the RAG explanation) straightforward.
- **Newer and specialized options** also exist, such as LanceDB and Turbopuffer. Different comparisons highlight different ones, which is another sign the field is still changing.

A practical rule of thumb: if you already run a database that supports vector search well enough for your scale, start there. Reach for a dedicated vector database when you outgrow it, or when you need its specific strengths, such as very large scale, advanced filtering, or fully managed operation.
