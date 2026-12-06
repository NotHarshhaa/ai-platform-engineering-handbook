---
title: "Advanced RAG"
description: "Scale RAG accuracy with multi-document retrieval, parent-child chunk hierarchies, recursive retrieval, query transformation, and re-ranking."
weight: 61
toc: true
---


## 1. Multi-Document RAG

Basic RAG, in its simplest form, is often explained as if you are searching through one big pile of text and pulling out a few relevant chunks. In reality, most useful RAG systems need to work across many separate documents, sometimes hundreds or thousands or more. The answer to a question might require pulling together pieces from several different documents at once.

Multi-document RAG is this more realistic, more complex scenario, along with the techniques built to handle it well. Imagine you ask a question like "compare our Q1 and Q3 sales performance." The answer isn't in a single document. It requires retrieving the Q1 sales report and the Q3 sales report separately, and then combining information from both. A naive RAG system that grabs the "most similar" handful of chunks overall might end up biased toward one document over the other. It might even miss one of the needed documents entirely, if its chunks don't score quite as highly in the similarity search.

Handling this well often involves being more deliberate about the retrieval process:

- **Retrieving a good spread** of results across multiple relevant documents, rather than just the top handful of chunks overall.
- **Breaking a complex question into smaller sub-questions** (which connects to query transformation, discussed below), so each sub-question can search for and retrieve the specific document it needs.
- **Tracking and labeling which document each chunk came from** in the final context handed to the model. This lets the model reason accurately about "the Q1 report says X, while the Q3 report says Y," instead of blending information from different sources together in a confusing, unattributed way.

---

## 2. Parent-Child Retrieval

This technique addresses a tension touched on in the earlier chunking discussion. Small chunks are great for precise search, because a short, focused chunk produces a more accurate embedding. But small chunks often lack enough surrounding context to be useful once you hand them to the AI model to generate an answer.

Parent-child retrieval solves this by separating the "chunk used for searching" from the "chunk used for the final answer." Here is how it works:

1. You break each document into small chunks (called "child" chunks). These are used to generate embeddings and run similarity search, since smaller, more focused chunks tend to produce more precise search matches.
2. Alongside each small child chunk, the system keeps track of a larger surrounding chunk (the "parent"). This might be the full paragraph, section, or even the whole page that the child chunk came from.
3. When a search happens, the system searches using the small, precise child chunks. But instead of handing just that tiny child chunk to the AI model, it retrieves and hands over the larger parent chunk that contains it.

This gives the model much richer surrounding context to work with. You get the best of both worlds: the precision of small-chunk search, combined with the richer context of larger passages, without compromising on either.

---

## 3. Recursive Retrieval

Recursive retrieval is a search process that doesn't stop after one round. It performs multiple rounds, where each round is informed by what was learned in the previous one. It searches, then searches again based on what was found, potentially several times, digging progressively deeper.

Think about how a human researcher works on a complicated question. They rarely find the complete answer from their very first search. More often, they do an initial search, read what comes back, and notice it references something else important. They then do a follow-up search about that new thing. This might repeat several times before they have gathered everything needed to answer the original question.

Recursive retrieval tries to mimic this behavior programmatically. A first search might retrieve a broad, general document or a high-level chunk. The system (or the AI model itself) then examines what was retrieved. If needed, it runs a follow-up, more specific search. For example, it might search for more detail on a term or reference that showed up in the first result, or drill down from a high-level document into one of its sub-sections.

This is particularly useful for hierarchical content, like a document with a table of contents, chapters, and sub-sections. A recursive approach might first retrieve the most relevant chapter, and then perform a second, more focused search within that chapter to find the most relevant sub-section. That is better than trying to search the entire document at one level of detail all at once.

---

## 4. Query Transformation

This technique is based on a simple but important observation: the way a user types their question is often not the best version of that question to use for searching a vector database. Query transformation is a family of techniques where, before running the retrieval, the system modifies, rewrites, or expands the user's original question to make the search more effective.

There are several common approaches:

- **Query rewriting** takes a vague, poorly worded, or overly casual question and rephrases it into something clearer and more specific before searching. For example, "what about the refund thing" becomes "what is the company's refund policy." This is likely to produce a much better embedding and better search results.
- **Query expansion** generates several different phrasings or related versions of the same underlying question, searches using all of them, and combines the results. This helps catch relevant documents that use different terminology than the user's exact wording. It addresses some of the same synonym-related weaknesses discussed with semantic search.
- **Query decomposition** breaks a complex question into simpler sub-questions. It is especially important for complicated, multi-part questions. If someone asks "how did our marketing spend in Europe compare to Asia last quarter, and which region had better ROI," this is really several questions bundled into one. Decomposing it into separate, simpler questions (the European spend, the Asian spend, and the ROI comparison), with a separate, focused search for each, tends to produce far more complete and accurate results than searching with the single bundled-up question.
- **Hypothetical Document Embeddings (HyDE)** is a clever and slightly different technique. Instead of directly embedding the user's question and searching with it, the system first asks the AI model to generate a hypothetical, made-up example of what a good answer might look like. It then embeds and searches using that hypothetical answer instead of the original question. This works because a hypothetical answer often has more overlap in phrasing and vocabulary with the real documents you are searching than a casually worded question does.

---

## 5. Re-ranking

Re-ranking adds an extra quality-control step after the initial retrieval, but before handing the final results to the AI model.

Here is the problem it solves. The fast similarity search techniques discussed earlier (the ANN search, HNSW indexes, and so on) are heavily optimized for speed, since they need to search through potentially millions of vectors in milliseconds. To achieve that speed, they make some sacrifices in how precisely they judge similarity. This means the top results from an initial fast search are usually good and relevant, but not necessarily ordered perfectly from most to least relevant.

Re-ranking addresses this with a two-step approach:

1. The fast initial search retrieves a somewhat larger batch of candidates than you will actually need. For example, it might retrieve the top 50 chunks instead of just the top 5.
2. A second, separate, more computationally thorough model (called a re-ranker, or sometimes a "cross-encoder") examines each of those 50 candidates one at a time. It compares each directly against the original question in much more detail than the fast search could afford, and re-scores them for relevance far more accurately.
3. Only the truly best few results, according to this more careful re-scoring, are passed along to the AI model.

Why not use this more careful method for the entire search from the start? It is too slow and computationally expensive to run against millions of documents. It is only practical against a much smaller shortlist. Re-ranking gives you the best of both worlds. Fast initial search narrows millions of documents down to dozens of candidates. A slower, more careful method, applied only to that smaller shortlist, then picks the best.

---

## 6. Context Compression

Context compression addresses a practical constraint touched on earlier. Every AI model has a limited context window, which is a maximum amount of text it can process in one request. Even within that limit, sending unnecessarily long, bloated context tends to increase cost. It can sometimes reduce answer quality too, since important details can get buried among less relevant text.

Context compression is a set of techniques for shrinking the retrieved chunks before handing them to the AI model. It keeps only the parts relevant to the specific question being asked, and discards the rest. Two common approaches are:

- **Extractive compression.** Out of a larger retrieved chunk, the system identifies and keeps only the sentences or passages directly relevant to the question, and trims away the rest. For example, if a retrieved chunk is a full paragraph but only one sentence in the middle answers the question, extractive compression keeps just that sentence (perhaps with a little surrounding context) instead of the entire paragraph.
- **Using a smaller, faster AI model to summarize** each retrieved chunk down to its most essential points, before handing it to the main, more expensive model that generates the final answer. This trades a small amount of extra processing time and cost (the extra summarization step) for a meaningfully smaller, more focused final context. That can reduce the cost of the main generation step, and sometimes improve answer quality by removing distracting, irrelevant material.

The overall goal is captured well by the phrase "signal-to-noise ratio." You want to maximize the amount of useful, relevant information the model sees, relative to the total amount of text it must process. You don't want to hand over everything you retrieved, regardless of how relevant each part is.

---

## 7. Citation Generation

We touched on citations briefly in the earlier discussion of grounding, but it's worth exploring more fully here, since it is such an important part of building trustworthy, production-quality RAG systems.

Citation generation is the practice of having the AI model explicitly reference which source document (and often which chunk or passage within it) supports each piece of information in its answer. It is similar to how an academic paper includes footnotes or citations pointing back to its sources.

This matters for a few reasons:

- **User trust.** When a user can see where a claim came from, and click through to verify it against the original source, they are much more likely to trust and rely on the answer. An answer that states things confidently with no way to check them is much harder to trust.
- **Accountability and error-catching.** If an AI model makes a mistake or misinterprets a source, clear citations make it much easier for anyone reviewing the answer to spot where things went wrong. In an unsourced answer, a subtle error might slip by unnoticed.
- **Grounding.** A model specifically instructed to cite its sources is nudged toward using the retrieved material, instead of drifting into ungrounded, made-up territory. It has to be able to point to where each claim came from.

Implementing good citation generation typically involves two things. First, each retrieved chunk is labeled with an identifiable source reference during the context assembly step, discussed in the earlier RAG explanation. Second, the AI model is explicitly instructed, in its prompt, to include these source labels alongside each claim in its final answer. Citation shouldn't be left as an optional afterthought that the model may or may not choose to include.

---

## 8. Multi-Modal RAG

Everything discussed so far has implicitly assumed we are working with plain text documents. But a huge amount of useful information isn't just text. It is images, charts, diagrams, tables, audio, and video. Multi-modal RAG extends the whole RAG approach to work across these different types of content, not just text.

The core challenge is that the embedding process (converting content into a numeric vector representing its meaning) needs a way to handle non-text content too. This is where multi-modal embedding models come in. They are specialized models trained to convert images (or other content types) into vectors that live in the same kind of "meaning space" discussed earlier. Sometimes this is done in a way that lets you compare an image's vector directly against a text vector. A text search query can then successfully find a relevant image, or vice versa.

A practical example: imagine a RAG system built over a company's technical manuals, which include a mix of written instructions and diagrams. Multi-modal RAG would let a user ask "show me the wiring diagram for this part." The system could search across both the text and the embedded images to find the specific diagram that is relevant. It wouldn't be limited to the written text, missing the visual content entirely.

Multi-modal RAG is a more complex and technically demanding area than plain text RAG, for two reasons:

- Good multi-modal embedding models are less mature and more specialized than text embedding models.
- Assembling a final, coherent context that mixes text and images for the AI model to reason over adds real complexity.

But it is an increasingly important area, since so much useful information is locked up in non-text formats like diagrams, screenshots, charts, and scanned documents.

---

## 9. Graph RAG

Graph RAG is a meaningfully different approach to organizing and retrieving knowledge, compared to everything else discussed so far. Instead of representing your knowledge base purely as a big collection of independent text chunks with embeddings, Graph RAG represents knowledge as a "graph." This is a network of specific entities (like people, places, companies, or concepts) connected to each other by specific, labeled relationships (like "works for," "located in," or "is a subsidiary of").

Why is this useful, given everything vector search already offers? Standard vector-based RAG is great at answering questions about a single, self-contained piece of information, such as "what is our refund policy." But it can struggle with questions that require understanding how multiple separate pieces of information relate to each other across a broader body of knowledge. An example is "which of our suppliers are also connected to the vendor that was involved in that recent regulatory issue." Answering this well requires understanding and traversing relationships between specific entities. It isn't enough to find chunks of text that happen to be similar in meaning to the question.

Graph RAG builds this network of entities and relationships. It is often extracted automatically from a document collection, using an AI model that reads the documents and identifies the key entities and how they relate. When answering a question, it can then search and "traverse" this graph structure, following relevant connections between entities. It doesn't rely purely on similarity search over isolated chunks. This makes Graph RAG particularly well suited to complex, relationship-heavy domains. Examples include understanding organizational structures, tracing connections in a large investigative research project, or answering questions in a heavily interconnected knowledge domain. In these cases, understanding "how things connect" matters as much as understanding "what a specific piece of text says."

One tradeoff to know about is that building and maintaining the graph adds extra cost and complexity, since it typically requires running an AI model over your documents to extract the entities and relationships. It tends to be worth it when relationship-style questions are central to your use case.

---

## 10. Agentic RAG

Agentic RAG combines RAG with the broader idea of an "AI agent." An agent is an AI system that doesn't just passively receive a question and immediately generate a response. Instead, it can make its own decisions about what steps to take, including when and how to search for information, in a more dynamic, multi-step way.

In basic RAG, the process is a fixed, predetermined pipeline: search once, retrieve chunks, hand them to the model, generate an answer, done. Agentic RAG makes this process much more flexible and dynamic. Instead of following one fixed sequence every time, the AI model itself decides, at each step, what to do next:

- It might decide the initial search results weren't good enough, and search again with a different, refined query.
- It might decide the question requires checking two different knowledge bases, and search both.
- It might decide it doesn't need to search at all, because it already knows the answer confidently.
- It might decide to use an entirely different tool, like doing a calculation or checking a live database, alongside or instead of a document search.

This connects closely to several of the earlier advanced techniques. An agentic system might use query transformation to decide how to rephrase its search, recursive retrieval to decide whether a follow-up search is needed, and re-ranking to evaluate whether its current results are good enough before moving on to generate a final answer. The key idea of "agentic" RAG is that these decisions aren't fixed in advance by the system's programmer. They are made dynamically, in real time, by the AI model itself, based on the situation it encounters. This gives the whole system much more flexibility to handle complex, unpredictable, multi-step questions well. The cost is that it is somewhat less predictable, and typically slower and more expensive, than a simple, fixed, single-pass RAG pipeline.

---

## 11. RAG Evaluation

With all these different techniques and moving pieces, an important practical question comes up: how do you know if your RAG system is working well? RAG evaluation is the set of methods and metrics used to systematically measure the quality of a RAG system. It replaces informally trying a few questions and eyeballing whether the answers seem reasonable.

Good RAG evaluation generally looks at quality from a few distinct angles, because a RAG system has several components that can each fail in their own way:

- **Retrieval quality** asks whether the system found the right, relevant chunks of information in the first place. If the retrieval step fails to find the relevant document, it doesn't matter how good the AI model is at generating text. It won't have the right information to work with. This is often measured with metrics that check whether the correct, known-relevant documents show up in the retrieved results, and how highly they are ranked.
- **Faithfulness** (also called groundedness) asks whether the final generated answer accurately reflects what the retrieved source material said, without adding unsupported claims or distorting the source. This directly measures how well the system avoids hallucination. An unfaithful answer might sound fluent and confident, but not align with the source material it was supposed to be grounded in.
- **Answer relevance** asks a related but distinct question: does the generated answer address what the user asked, even if it is perfectly faithful to the retrieved sources? An answer can be completely accurate relative to its sources, and still fail to address the user's specific question. This might happen because retrieval brought back subtly wrong information, or because the model wandered off-topic while generating its response.

In practice, teams evaluate these dimensions in a few common ways:

- **Human evaluation** has people manually review a sample of the system's answers and rate them. This tends to be the most reliable and trustworthy method, but it is slow and expensive to do at scale.
- **Using another, separate AI model as a judge** has become increasingly popular. A capable language model is given the question, the retrieved context, and the generated answer, and asked to score things like faithfulness and relevance against a clear set of criteria. This scales much better than pure human evaluation, though it is generally considered somewhat less reliable than careful human judgment.
- **Automated benchmark datasets** are made up of predefined questions with known correct answers and known relevant source documents. They allow consistent, repeatable testing as you change your system over time. They help you see whether a specific change, like switching to a different embedding model or adding re-ranking, improved things or made them worse. You aren't relying on a vague, subjective sense of "it feels better now."

Ultimately, RAG evaluation matters because a RAG system has many moving, interacting parts: chunking strategy, embedding model choice, retrieval method, re-ranking, and prompt design. Without systematic evaluation, it is hard to know which piece is working well, which is causing problems, and whether a change you are considering will make the overall system better or worse.
