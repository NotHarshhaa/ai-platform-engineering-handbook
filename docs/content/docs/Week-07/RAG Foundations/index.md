---
title: "RAG Foundations"
description: "Build retrieval-augmented generation pipelines using dense vector embeddings, semantic chunking, and embedding models to ground LLM responses."
weight: 60
toc: true
---


## The Big Picture First

Before diving into each piece, it helps to understand the core problem RAG is trying to solve. Large language models like GPT or Claude are trained on a huge snapshot of text up to a certain point in time, and then that training essentially "freezes." The model doesn't automatically know about your company's internal documents. It doesn't know about events that happened after its training ended. It doesn't know about anything private or specific to you.

RAG is the technique the industry developed to fix this gap. It lets you connect a language model to your own external knowledge, in real time, without retraining the model itself. With that framing in mind, let's go through each concept one at a time.

---

## 1. What is RAG

RAG stands for Retrieval-Augmented Generation. That's a mouthful, so let's break the phrase into its three pieces, because each word tells you exactly what is happening:

- **"Retrieval"** means fetching relevant information from somewhere. Think of it like searching through a filing cabinet or a library to pull out the specific pages relevant to a question.
- **"Augmented"** means enhanced or added to. The information you retrieved gets added into the mix.
- **"Generation"** refers to the AI model writing a response, the way it normally would.

Put together, RAG is a technique where, before the AI model answers your question, the system first searches through a knowledge base (like a collection of documents, a database, or a set of web pages). It finds the most relevant pieces of information, and then hands those pieces to the AI model along with your original question. The model then generates its answer using both its own general knowledge and the specific information it was just handed.

Think of it like an open-book exam versus a closed-book exam. A language model normally answers questions "closed-book," purely from what it memorized during training. RAG turns it into an "open-book exam." Right before answering, it gets to flip through the exact right pages of a reference book that are relevant to the question. It then writes its answer using what it just read, combined with what it already knew.

---

## 2. Why RAG Exists

To appreciate why RAG became such a widely used technique, it helps to understand the specific problems it solves. There are several distinct ones.

**Problem one: knowledge cutoffs.** Every AI model has a training cutoff date, a point in time after which it has no information, because it hasn't seen any text written after that. If you ask a model about something that happened last week, it has no way of knowing, because that event didn't exist yet when the model was trained. RAG solves this by retrieving current information (like a fresh news article or an updated webpage) at the moment you ask. The model can then incorporate up-to-date facts even though its own training is frozen in the past.

**Problem two: private or specific knowledge.** A company's internal documents, a person's personal notes, a specific product's technical manual: none of this was part of the model's training data, because it is private and was never published on the public internet. RAG lets you feed exactly this kind of private information to the model at the moment of asking. You don't need to retrain the entire model, which would be extraordinarily expensive and slow, every time a document changes.

**Problem three: hallucination.** This is a well-known weakness of language models. When they don't know something, instead of saying "I don't know," they sometimes confidently generate an answer that sounds correct but is made up. This happens because the model is fundamentally a text-prediction system, not a database of verified facts. RAG reduces this problem significantly, because the model is explicitly given real source material to base its answer on, instead of relying purely on its fuzzy, compressed memory of its training data.

**Problem four: cost and speed of updating knowledge.** Retraining a large language model from scratch (or even partially) every time new information becomes available is incredibly expensive and time-consuming. It can take weeks and cost millions of dollars for the largest models. RAG sidesteps this entirely. Updating the model's effective "knowledge" is as simple as adding a new document to the knowledge base it searches through. No retraining is required.

Together, these four problems explain why RAG became one of the most widely adopted patterns in real-world AI applications. It is dramatically cheaper and faster than retraining, and it makes answers more accurate and current.

---

## 3. Vector Embeddings

This is one of the more technical-sounding concepts, but the core idea is intuitive once you see it laid out.

Computers are good at working with numbers, not with the *meaning* of words. If you give a computer the word "dog" and the word "puppy," it doesn't inherently know these words are closely related in meaning. To a computer, they are just two different sequences of letters. Vector embeddings solve this by converting words, sentences, or entire documents into long lists of numbers (called "vectors") in such a way that the numbers capture the *meaning* of the text.

Here is the key trick. The conversion is designed so that pieces of text with similar meanings end up with similar numbers, and pieces of text with very different meanings end up with very different numbers. So the vector for "dog" and the vector for "puppy" end up quite close to each other, while the vector for "dog" and the vector for "airplane" end up quite far apart.

You can think of this as plotting every word or sentence as a point in space. Imagine an enormous multi-dimensional map, with far more dimensions than the three we can visualize, often hundreds or even thousands. On this map, similar concepts naturally cluster near each other, like how all the coffee shops on a real map might cluster in one part of a city. "King" and "Queen" would land near each other on this conceptual map. "Car" and "vehicle" would land near each other too. This numeric representation of meaning is called an embedding. It is the foundational building block that makes the rest of RAG possible, because it gives computers a way to mathematically compare how similar two pieces of text are in meaning, not just in exact wording.

---

## 4. Embedding Models

If vector embeddings are the numeric representation of meaning, embedding models are the AI systems that create those numbers. An embedding model is a specialized type of AI model whose entire job is to take a piece of text as input and output a vector (that list of numbers) representing its meaning.

It's worth understanding that embedding models are different from general chat-style language models like GPT or Claude:

- A chat model's job is to have a conversation and generate new text.
- An embedding model's job is much narrower and more specialized. It doesn't generate any new text at all. It reads text and converts it into that meaningful numeric vector.

Because the job is narrower, embedding models tend to be smaller, faster, and much cheaper to run than full conversational AI models.

There are many embedding models available from different providers. OpenAI has its own embedding models, as do Google and Cohere, and there are many high-quality open-source options you can run yourself. Embedding models vary in a few important ways:

- **Vector size.** Some produce shorter lists of numbers, and some produce longer ones. Longer generally captures more nuance but costs more to store and search.
- **How well they fit your content.** Some are better tuned for general text, while others are specialized for code, legal documents, or multiple languages.
- **Cost and speed.**

An important practical detail: whichever embedding model you choose to convert your documents into vectors, you must use that exact same model later when converting a user's question into a vector. Different embedding models produce numbers on different "scales" that aren't directly comparable. It would be like comparing a distance measured in miles to a distance measured in kilometers without converting between them first.

---

## 5. Semantic Search

Now that we understand embeddings, we can talk about what they are used for. The biggest use case is something called semantic search.

Traditional search, the kind you might be used to from a basic search box, generally works by matching exact keywords. If you search for "car repair" in a traditional keyword search system, it looks for documents that literally contain the words "car" and "repair." If a highly relevant document instead uses the words "automobile maintenance," a simple keyword search might miss it entirely. It talks about exactly the same topic, but it doesn't contain those exact keywords.

Semantic search solves this problem directly, using the embeddings we just discussed. Instead of matching exact words, semantic search converts your query into a vector (using an embedding model). It then finds documents whose vectors are closest to it in that numeric "meaning space." Since "car repair" and "automobile maintenance" have very similar meanings, their vectors end up close together. Semantic search therefore finds the relevant document even though not a single word matches exactly.

This is a big leap forward for search quality, because the system is searching based on *what you mean*, not just the literal words you typed. It handles synonyms naturally. It handles different phrasings of the same underlying question. It even works reasonably well across different ways of describing the same concept. All of this happens without anyone having to manually program in every possible synonym or rephrasing.

---

## 6. Similarity Search

Similarity search is closely related to semantic search. In fact, it is the underlying mechanical process that makes semantic search work. "Semantic search" describes the overall goal, which is finding results based on meaning. "Similarity search" describes the specific mathematical operation being performed behind the scenes.

Here is what is happening. You have a big collection of vectors stored somewhere, where each one represents the meaning of a chunk of text. You also have a new vector representing your search query. Similarity search is the process of mathematically comparing your query vector against every stored vector, to figure out which ones are closest, or most "similar," to it.

There are a few common mathematical methods for measuring this "closeness." The most common is called cosine similarity. Without getting too deep into the math, the basic idea is that it measures the angle between two vectors. If two vectors point in almost exactly the same direction in that multi-dimensional space, they are considered highly similar. If they point in very different directions, they are considered dissimilar. The output is typically a score, often between 0 and 1 (or -1 and 1, depending on the method), where a higher score means more similar meaning.

In practice, when a RAG system searches through thousands or even millions of stored document chunks, it calculates a similarity score for each one against your question. It then returns the ones with the highest scores. This is usually the "top K" results, meaning something like the top 3, 5, or 10 most similar chunks. Handing the AI model everything would be slow, expensive, and unnecessary.

---

## 7. Chunking Strategies

Here is a practical problem that comes up quickly once you start building a RAG system: documents are often really long. Think of a 100-page company handbook, or a lengthy technical manual. You generally can't, and shouldn't, convert an entire massive document into a single embedding vector. A single vector trying to represent an enormous amount of varied content ends up being a vague, blurry average that doesn't represent any single part of it well. It also isn't practical to hand a model an entire document when only one paragraph is relevant to the question asked.

The solution is chunking. This means breaking documents down into smaller, more manageable pieces before converting each piece into its own embedding vector. When someone asks a question, the system can then find the one specific chunk that is relevant, rather than the whole giant document.

But how should you break a document into pieces? This is trickier than it sounds. There are several common strategies, each with tradeoffs:

- **Fixed-size chunking** is the simplest approach. You split the text every certain number of words or characters, like every 500 words, regardless of where sentences or paragraphs naturally end. It's easy to implement, but it can cut a sentence or an idea in half between two chunks, losing important context.
- **Sentence-based or paragraph-based chunking** splits text along natural boundaries instead, at the end of sentences or paragraphs. That way you don't slice an idea in half mid-thought. This tends to preserve meaning better than purely fixed-size chunking.
- **Overlapping chunks** is a technique often combined with the above. Each chunk shares a little text with the chunk before and after it. For example, the last 50 words of one chunk are repeated as the first 50 words of the next. This helps make sure an idea spanning the boundary between two chunks isn't lost or split awkwardly, in a way that neither chunk fully captures it.
- **Semantic chunking** is a more sophisticated approach. Instead of splitting by a fixed rule, the system tries to detect where the topic naturally shifts in the text, and splits there. This keeps each chunk focused on one coherent idea, even if the chunks end up being different sizes.

Choosing the right chunk size is itself a balancing act:

- Chunks that are **too small** might lose important surrounding context. A sentence pulled completely out of context can be confusing or misleading.
- Chunks that are **too large** run back into the original problem. They dilute the relevant information among a lot of less relevant surrounding text, and make retrieval less precise.

---

## 8. Metadata Filtering

So far we've talked entirely about searching based on meaning. But in many real-world situations, you also want to narrow your search using more concrete, structured facts. That is what metadata filtering is for.

Metadata simply means "data about the data." It is extra structured information attached to each chunk of text, beyond its content. For example, alongside a chunk of text, you might also store metadata like:

- Which document it came from.
- The date it was written or last updated.
- The author.
- The department it belongs to.
- Its language.
- Its category or tag.

Metadata filtering means narrowing your search results using this structured information, in combination with the semantic search discussed earlier. For example, imagine you're building a RAG system for a company's internal knowledge base. You might want to search only within documents from the HR department. You might want only documents updated in the last year. Or you might want only documents marked "publicly shareable," excluding anything confidential from certain users. Metadata filtering lets you apply these precise, rule-based restrictions before or alongside the fuzzy, meaning-based similarity search.

This combination is powerful because pure semantic search alone doesn't understand strict rules well. It can't reliably guarantee "only show me things from after January 2024," because that isn't a matter of meaning. It is a matter of a specific fact. Metadata filtering handles the parts of a query that are about hard facts and structured constraints. Semantic search handles the parts that are about fuzzy, conceptual relevance. Using both together tends to produce far more precise, useful results than either one alone.

---

## 9. Hybrid Search

Hybrid search is what it sounds like. It combines two different search approaches to get the benefits of both, rather than relying on just one. Specifically, it usually means combining semantic search (the meaning-based approach discussed above) with traditional keyword search (the exact-word-matching approach).

Why would you want both? Each has situations where it clearly outperforms the other, and combining them covers each other's weaknesses:

- **Semantic search** is great at understanding intent, synonyms, and rephrasing. But it can struggle with very specific, exact terms, like a product ID number, an error code, a person's name, or a rare technical acronym. These specific terms don't necessarily have a rich, well-defined "meaning" in the numeric embedding space the way a common concept like "car repair" does.
- **Traditional keyword search** is extremely reliable at finding exact matches for specific terms like that. But it misses relevant results that don't use the exact same wording.

Hybrid search runs both types of search at the same time, and then combines and re-ranks the results from each. You get the conceptual flexibility of semantic search, plus the precision of exact keyword matching. In practice, many production RAG systems today use hybrid search as their default approach, rather than relying purely on semantic search. Real-world questions often contain a mix of general concepts and specific, exact terms that both need to be handled well.

---

## 10. Sparse vs Dense Retrieval

This topic is closely related to hybrid search. It is a more technical way of describing the same two underlying approaches we just discussed, but it's worth understanding the terminology, since you'll see it used a lot in RAG discussions.

**Dense retrieval** is the semantic, embedding-based search approach described throughout this explanation. It is called "dense" because the vectors involved are dense. Nearly every number (every dimension) in that long list holds some meaningful value, contributing in a small way to representing the overall meaning of the text. Dense retrieval powers semantic search, and it is excellent at understanding conceptual similarity and intent.

**Sparse retrieval** is the more traditional, keyword-based method. Classic examples include TF-IDF and the more modern, refined BM25, which is still very widely used today. It is called "sparse" because text is represented as a vector where most of the values are literally zero, and only the words that appear in the document have a non-zero value. Think of it like a checklist of every possible word in the language. A document gets a mark next to only the words it actually contains, and every other word on that enormous checklist is left blank (zero). This is very good at exact matching, but it has no real understanding of meaning or synonyms. To a sparse method, "car" and "automobile" are two unrelated entries on the checklist.

Understanding this distinction clarifies what hybrid search does under the hood. It combines a dense (meaning-based) retrieval method with a sparse (exact keyword-based) retrieval method, and merges their results. The final results benefit from both the conceptual understanding of dense retrieval and the precision of sparse retrieval.

---

## 11. Context Assembly

Once your system has found the most relevant chunks of information, whether through semantic search, hybrid search, metadata filtering, or some combination, there is still an important step before you can hand things to the AI model. That step is context assembly.

Context assembly is the process of taking all those separately retrieved chunks and organizing them into a single, well-structured package. That package is sent to the language model along with the user's original question. This might sound simple, but doing it well matters a lot for getting good-quality answers.

A few important considerations come into play:

- **Ordering matters.** The sequence in which you present the retrieved chunks can influence how well the model uses them. Some approaches deliberately put the most relevant chunks at the very beginning or the very end of the context, since models sometimes pay less attention to information buried in the middle of a long input.
- **Avoiding redundancy matters.** If several retrieved chunks say largely the same thing, including all of them wastes valuable space without adding much new value. Remember that longer inputs cost more, and there is a limit to how much text you can include at all. Some systems deliberately filter out near-duplicate chunks.
- **Fitting within limits matters.** Every language model has a maximum amount of text it can process in one go. Context assembly needs to make sure the total size of the retrieved chunks, plus the user's question, plus any additional instructions, fits within that limit.
- **Clear formatting matters.** Well-built systems often explicitly label each piece of retrieved information. For example, they mark where one document chunk ends and another begins, and cite which source each one came from. That way the model can distinguish between different pieces of retrieved context. Importantly, it can then accurately cite its sources back to the user afterward.

Essentially, context assembly is the "packaging" step. It takes a pile of individually useful puzzle pieces and arranges them into a clear, organized, well-labeled bundle. That sets the AI model up to use them effectively, instead of getting confused by a messy jumble of disconnected text.

---

## 12. Grounding AI Responses

Finally, let's talk about grounding, which is the whole point that everything covered so far is building toward.

"Grounding" means making sure an AI model's response is based on, or tied to, real, verifiable information. The alternative is the model generating something that sounds plausible purely from its own internal, sometimes fuzzy memory. It is essentially the antidote to hallucination, which we touched on earlier: the tendency of language models to confidently state things that aren't true.

Everything discussed in this document exists to serve this one ultimate purpose. That includes retrieving relevant chunks, filtering by metadata, combining sparse and dense search, and carefully assembling the retrieved context. They all give the model real, specific, verified source material to "ground" its answer in, instead of letting it rely on guesswork from its training. When a RAG system works well, the AI model's final answer should be traceable directly back to specific pieces of the retrieved content. It should not be an ungrounded, made-up response.

In well-designed RAG systems, grounding is often reinforced in two ways:

- **Explicit instructions.** The model is told directly to answer only based on the provided context. If the retrieved chunks don't contain an answer, it should clearly say "I don't know" or "this isn't covered in the available information," instead of making something up to avoid seeming unhelpful.
- **Citations.** The model is asked to reference exactly which source document or chunk it pulled each piece of information from. This improves user trust, since people can verify the answer themselves by checking the original source. It also makes it much easier to catch and correct cases where the grounding didn't work as intended.

Ultimately, grounding is the reason RAG matters so much in real-world, production AI applications. This is especially true for use cases like legal research, medical information, financial data, or internal company knowledge, where a confidently wrong, ungrounded answer isn't just unhelpful. It can be genuinely harmful. RAG, done well, moves a language model from being "impressively good at sounding right" toward being much more reliably right, anchored in real source material instead of a fuzzy, unverifiable memory. It doesn't eliminate mistakes entirely, which is why the evaluation and monitoring practices covered later in this course still matter.
