---
title: "Agent Memory Systems"
description: "Design short-term, long-term, episodic, and semantic memory layers that preserve context and personalization across agent sessions."
weight: 80
toc: true
---


## 1. Short-term Memory

Short-term memory is the information an agent needs to keep track of within its current, ongoing task or conversation. It covers everything that has happened so far in this particular session, held onto just long enough to be useful for the immediate work at hand. It doesn't need to be remembered forever afterward.

Here is what this includes in practice:

- The original goal or question the user gave the agent.
- Every action the agent has taken so far during this task.
- Every result or observation that came back from those actions.
- The general flow of back-and-forth up to this exact moment.

Without this, an agent working through a multi-step task would be a bit like someone solving a puzzle while suffering from amnesia every thirty seconds. It might repeat an action it already tried, contradict something it said a moment earlier, or lose track of what it was originally trying to accomplish.

For most language-model-based agents, short-term memory is implemented in a fairly direct way. The agent keeps a running record of everything that has happened so far in the current task, and includes that entire record in what gets sent to the language model with each new step. This connects back to something discussed in the earlier LLM API explanation: since a language model has no memory of its own between separate calls, the "memory" has to be recreated each time by resending the relevant history along with the new request. The obvious limitation is the context window discussed before. There is a maximum amount of text a model can process in one go, so short-term memory can't grow forever without hitting that ceiling. This is exactly why techniques like memory compression (covered shortly) become important for longer-running tasks.

---

## 2. Long-term Memory

Long-term memory is the counterpart to short-term memory. It is information an agent retains and can draw on well beyond the current task. It persists across entirely separate conversations and sessions, or even much longer stretches of time, sometimes indefinitely.

The distinction matters a lot in practice. Imagine you use a personal AI assistant regularly over many weeks. Short-term memory lets it keep track of what you're discussing right now, within today's conversation. Long-term memory is what lets it remember, days or weeks later, that you're vegetarian, that you prefer concise answers, or that you're working on a specific ongoing project. These are details shared at some earlier point, potentially in a completely separate conversation, but still useful going forward.

Short-term memory can reasonably be "everything that has happened so far in this session." Long-term memory can't work the same way. The total volume of everything an agent has ever encountered would quickly become far too large to include with every new request. It would blow past any context window almost immediately, and most of it wouldn't be relevant to what is being discussed anyway. So long-term memory systems need a more deliberate approach:

1. Information worth remembering is stored somewhere persistent, often in a vector database (which we'll connect to shortly).
2. When it is needed, only the specific relevant pieces are retrieved and pulled back in.

The agent doesn't try to carry its entire accumulated history around with it at all times.

---

## 3. Episodic Memory

Episodic memory is an agent remembering specific past events or experiences. These are particular things that happened at a particular point in time, often including details about the surrounding context. The term is borrowed directly from human psychology, where "episodic memory" describes your ability to recall a specific personal experience, like the actual event of your first day at a new job, as opposed to just abstractly knowing a general fact.

For an AI agent, episodic memory might look like remembering that "on this particular date, the user asked for help planning a trip to Japan, and here's the sequence of things we discussed and decided." Or it might be "the last time I tried to use this particular tool with these particular inputs, it failed with this specific error." This is different from knowing a general fact. It is remembering an actual occurrence, complete with its own details and context, that happened at a specific point in the agent's history.

This kind of memory is valuable for a few practical reasons:

- **Learning from past experience.** If a particular approach failed in a very similar past situation, recalling that specific episode can help the agent avoid repeating the same mistake.
- **Continuity with a user.** Being able to reference "last time we talked about this, you mentioned..." makes an agent feel more attentive and personalized. Otherwise, every interaction is a disconnected event with no sense of an ongoing shared history.

---

## 4. Semantic Memory

Semantic memory, again borrowing its name from human psychology, is the general knowledge and facts that an agent knows or has learned. It is not tied to any one specific past event. It is abstracted, general knowledge that holds true across many situations.

To make the distinction with episodic memory clear, consider this comparison:

- **Episodic memory:** "I remember the specific conversation last Tuesday where the user told me they're allergic to peanuts."
- **Semantic memory:** "This user is allergic to peanuts." This is the resulting general fact, now detached from that specific conversation.

The specific episode where that fact was learned might eventually fade in relevance, or even be discarded entirely. But the extracted, general fact remains and continues to be useful, independent of the moment it came from.

In practice, well-designed agent memory systems often deliberately extract semantic memory out of episodic experiences over time. They notice that a particular fact or preference has come up, pull it out as a standalone, general piece of knowledge, and store it so that it is easy to retrieve and apply later. It is kept separate from all the conversational detail of exactly when and how it was originally mentioned. This mirrors how human memory works. You probably don't remember the exact moment and conversation where you first learned that your friend doesn't like coffee. But you retain and use that general fact about them regardless, long after the memory of the original conversation has faded.

---

## 5. Conversation Memory

Conversation memory is an agent's ability to keep track of the back-and-forth history of an ongoing dialogue with a user. It remembers what has been said so far in this exchange, so later messages can build naturally on earlier ones. Without it, each new message would be a fresh, disconnected interaction with no awareness of what came before.

This is one of the most immediately noticeable and important forms of memory for anyone using an AI system conversationally. Without it, if you said "my name is Alex" in one message and asked "what's my name?" in your next message, the AI couldn't answer correctly. It would have no memory of your first message by the time it received your second one.

Conversation memory is what allows natural, flowing dialogue. You can reference something you said a few messages ago. You can ask a follow-up question without restating all the context every time. The AI can gradually build up a more complete and accurate understanding of what you're trying to accomplish as the conversation develops.

In its simplest and most common form, conversation memory is implemented by keeping the full transcript of the conversation so far, and including that entire transcript in what is sent to the language model with each new message, exactly as described in the short-term memory section above. For very long conversations, though, this simple approach can hit the practical limits of the context window discussed several times now. That is where techniques like summarizing or otherwise compressing older parts of the conversation become necessary to keep things manageable.

---

## 6. Knowledge Memory

Knowledge memory is a broader store of factual, reference-type information that an agent can draw on. It is not necessarily tied to any specific conversation or user. It is general, reusable knowledge relevant to whatever domain the agent operates in.

This connects directly back to the RAG explanations earlier in this series. Here are a few examples:

- A customer support agent's knowledge memory might be an entire company's product documentation and policy manuals.
- A coding assistant's knowledge memory might be a codebase's documentation, or a library's technical reference material.
- A research assistant's knowledge memory might be a curated collection of relevant academic papers or trusted reference sources.

This is the same underlying idea as the "knowledge base" discussed extensively in the RAG explanations. It is simply knowledge memory viewed through the lens of an agent's overall memory system, rather than as a separate, unrelated concept.

The important distinction is that knowledge memory is generally more static and shared than something like conversation memory or episodic memory. A specific user's conversation history or personal preferences are unique to that individual. An agent's knowledge memory, like a shared company manual or reference documentation, is typically the same underlying resource, drawn on and reused across many users and many conversations. It isn't personal to any one individual's interaction history with the agent.

---

## 7. Vector Memory

Vector memory is a specific, very common way of technically implementing long-term memory (and often episodic, semantic, and knowledge memory too). It uses the vector embeddings and vector databases covered in detail in the earlier explanations on RAG foundations and vector databases.

Here is how the pieces connect:

1. **Store.** Instead of keeping an agent's accumulated memories as a simple, ever-growing list of plain text, each memory (a fact, a past conversation snippet, a learned preference) is converted into a vector embedding, the numeric representation of its meaning discussed earlier. It is then stored in a vector database.
2. **Search.** When the agent needs to recall something relevant to its current situation, it doesn't scan through everything it has ever learned. It converts its current context or question into a vector too, and performs the same kind of similarity search discussed at length in the RAG explanations.
3. **Retrieve.** This quickly retrieves just the specific memories that are most relevant to what is happening right now.

This is one of the most practical and widely used solutions to the fundamental challenge with long-term memory: an agent's total accumulated history can become far too large to include in full with every request. Vector memory sidesteps this problem. It lets the agent efficiently search through a potentially enormous amount of accumulated history, and pull back only the small handful of memories that matter for the current moment. It applies the same "search for what's relevant rather than including everything" philosophy that underpins RAG in general, but here it is applied to an agent's own personal memory and history, rather than to a separate external document collection.

---

## 8. Memory Compression

Memory compression is the set of techniques used to shrink accumulated memory, such as a long ongoing conversation or a large collection of past episodic memories. The goal is for it to take up meaningfully less space, while still retaining the most important and useful information.

Why is this necessary? We've run into the same tension repeatedly throughout this explanation. Context windows are limited in size. Including too much raw, uncompressed information is expensive, since you're generally billed based on tokens, as discussed in the earlier LLM APIs explanation. It can also make an agent perform worse, because important details risk getting buried among a large amount of less critical history.

A few common approaches are used:

- **Summarization** is probably the most straightforward and widely used technique. Periodically, instead of keeping the full, exact, word-for-word history, the system generates a condensed summary that captures the key points and important details. It then continues using that shorter summary in place of the full original detail. This frees up a meaningful amount of space while preserving the essential information.
- **Selective retention** is another approach. Instead of summarizing everything indiscriminately, the system makes more deliberate decisions about which specific pieces of information are worth keeping at all, based on relevance, importance, or how recently they came up. It discards the rest entirely, rather than preserving some compressed version of everything regardless of importance.
- **Hierarchical compression** takes this idea a step further. It applies increasingly aggressive compression the further back in time something goes. Recent events might be kept in full detail, while older events are progressively more heavily summarized the further into the past they recede. This roughly mirrors how human memory retains vivid, detailed memories of recent events while gradually blurring and generalizing much older ones.

The core goal across all of these techniques is the same: preserve as much of the useful "signal" as possible, while shedding as much of the less important, space-consuming "noise" as you reasonably can. That way, an agent's memory stays manageable in size and still useful for informing its ongoing decisions and behavior.

---

## 9. Memory Retrieval

Memory retrieval is the process of pulling the right, relevant memories back out at the moment they are needed. It is the natural complement to everything discussed so far about storing and compressing memory. A large, well-organized, well-compressed store of memories is only useful if the agent can reliably find and surface the right pieces at the right moment.

This connects directly back to the vector memory and similarity search concepts covered above and in the earlier RAG explanations. In practice, memory retrieval very often works by converting the agent's current situation or question into a vector, and then searching the stored memory for the pieces whose embeddings are most similar in meaning. This is exactly like the semantic search described earlier.

But retrieval can also draw on other useful signals beyond pure semantic similarity:

- **Recency.** More recent memories can be weighted somewhat more heavily than very old ones, since recent context is often, though not always, more relevant to the current moment.
- **Importance.** Memories that have proven particularly important, or frequently useful, in the past can be weighted more heavily than ones that have rarely turned out to matter.

Getting memory retrieval right is a real and non-trivial design challenge. It helps to see the two ways it can fail:

- **Retrieving too little, or the wrong memories.** The agent effectively behaves as if it never had that information, even though it was in storage the whole time, simply because it was never surfaced when needed.
- **Retrieving too much, or retrieving many irrelevant, low-value memories alongside the useful ones.** You run straight back into the context-window bloat and "signal buried in noise" problems that compression was meant to solve.

Well-designed memory retrieval systems constantly try to strike a careful balance between these two competing failure modes.

---

## 10. Memory Persistence

Memory persistence means making sure that an agent's memory survives and remains available over time. It shouldn't be lost the moment a session ends, a program restarts, or the computer running the agent is shut down and later started again.

This might sound like an obvious, almost trivial requirement. But it is a real and important engineering consideration, and it doesn't happen automatically. If an agent's memory is only held in temporary, working computer memory (often called RAM) during a session, and is never deliberately saved somewhere more durable, then all of it vanishes the moment that session or process ends. The agent would wake up with total amnesia every time it is started back up, no matter how much useful context it had accumulated earlier.

Achieving memory persistence means deliberately saving an agent's memory to durable, longer-term storage. This is very often the vector database discussed earlier (for long-term, semantic, and episodic memory). It can also include more traditional databases for storing clearly structured facts, or simply saving data to files on disk for smaller, simpler systems. This durable storage needs to reliably survive restarts, crashes, and updates to the underlying system running the agent. That way, when the agent starts up again, it can reload and reconnect with everything it had previously learned and stored, instead of starting over from scratch.

For any production-grade agent system, one meant to provide ongoing value to real users over an extended period of time, reliable memory persistence is an essential, foundational requirement. It is not an optional nice-to-have to add later, as an afterthought, once everything else is already working well.
