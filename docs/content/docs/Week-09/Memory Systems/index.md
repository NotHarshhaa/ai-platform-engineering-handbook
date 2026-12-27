---
title: "Agent Memory Systems"
description: "Design short-term, long-term, episodic, and semantic memory layers that preserve context and personalization across agent sessions."
weight: 80
toc: true
---

## The Big Picture First

In Week 8 you learned what an agent is: a model that works in a loop, thinking, acting, observing the result, and deciding what to do next. Week 9 gives agents four important upgrades:

1. **Memory Systems** (this page): how agents remember things.
2. **Model Context Protocol (MCP)**: a standard way to plug agents into external tools and data.
3. **Tool Calling**: how agents actually take actions in the world.
4. **Agent Interoperability & Computer Use**: how agents work with other agents, and with software that has no API.

Let's start with memory, and with one surprising fact you first saw in Week 6:

> **A language model has no memory of its own.** Every API call starts completely fresh. The model doesn't remember your previous message, or anything else, unless you send it again.

So when a chatbot seems to "remember" what you said three messages ago, that's not the model remembering. It's the **application** saving the conversation and sending it back to the model every time.

That means memory is something **you design and build** around the model. A helpful analogy is the main character in a film who can't form new memories, so he relies on notes, photos, and tattoos to know what's going on. A language model is like that. The memory system is the notebook it reads before every step.

Here's a quick map of the memory types on this page:

| Memory type | Simple question it answers | Example |
|---|---|---|
| **Short-term** | What's happening in this task right now? | "I already checked the logs, and they showed a timeout." |
| **Long-term** | What do I know from past sessions? | "This user prefers short answers." |
| **Episodic** | What **happened** before? | "Last Tuesday, the deploy tool failed with error 503." |
| **Semantic** | What **facts** do I know? | "This user is allergic to peanuts." |
| **Conversation** | What has been said in this chat? | "The user said their name is Alex." |
| **Knowledge** | What reference information can I look up? | The company's product manuals |

The rest of the page covers how these are **stored** (vector memory), kept **small** (compression), **found again** (retrieval), and **kept safe across restarts** (persistence).

---

## 1. Short-term Memory

**Short-term memory** is what the agent needs to track **during the current task or conversation**. It only needs to last as long as the task.

It includes:

- the user's original goal or question,
- every action the agent has taken so far,
- every result that came back,
- the flow of the conversation up to now.

Without it, an agent would be like someone solving a puzzle who forgets everything every thirty seconds. It would repeat actions it already tried, contradict itself, and lose track of the goal.

For most LLM agents, short-term memory works very simply: keep a running list of everything that's happened, and **send the whole list to the model at every step**:

```python
messages = [
    {"role": "system", "content": "You are a helpful DevOps agent."},
    {"role": "user", "content": "Why is the checkout service slow?"},
    {"role": "assistant", "content": "Let me check the latency metrics."},
    {"role": "tool", "content": "p95 latency: 4.2s (normal: 0.3s)"},
    # ... every new step is appended here, and the whole list is sent again
]
```

The obvious limit is the **context window** (Week 6): the maximum amount of text a model can handle in one call. Short-term memory can't grow forever, and every extra token also costs money. That's why **memory compression** (later on this page) matters for long tasks.

---

## 2. Long-term Memory

**Long-term memory** is information the agent keeps **beyond the current task**: across separate conversations, days, weeks, or longer.

Here's the difference in practice. Imagine using a personal AI assistant for months:

- **Short-term memory** lets it follow today's conversation.
- **Long-term memory** lets it remember, weeks later, that you're vegetarian, that you like concise answers, or that you're working on a project called "Atlas," even though you mentioned those things in completely different conversations.

Long-term memory **can't** work like short-term memory. If you tried to send everything the agent has ever seen with every request, you'd blow past the context window almost immediately, and most of it would be irrelevant anyway.

So long-term memory works in two steps:

1. **Save** information worth remembering to persistent storage (often a vector database, covered below).
2. **Retrieve** only the few relevant pieces when they're needed.

The agent doesn't carry its whole history around. It **looks things up** when needed, a lot like RAG (Week 7), but for the agent's own memories.

---

## 3. Episodic Memory

**Episodic memory** means remembering **specific past events**: what happened, when, and in what context. The name comes from human psychology. Remembering your first day at a new job (the actual experience) is episodic memory.

For an agent, episodic memories might look like:

- "On 3 March, the user asked for help planning a trip to Japan. We chose Kyoto and Osaka, and they wanted to avoid flights before 9am."
- "The last time I called `deploy_service` with `region=eu-west`, it failed with a permissions error."

Why it's useful:

- **Learning from experience.** If an approach failed in a similar situation before, recalling that episode helps the agent avoid repeating the mistake.
- **Continuity with users.** "Last time we talked about this, you mentioned…" makes an agent feel attentive, instead of every interaction feeling like meeting a stranger.

---

## 4. Semantic Memory

**Semantic memory** is **general facts and knowledge**, not tied to any specific event. (Also a term from psychology. You know that Paris is the capital of France, but you probably don't remember the moment you learned it.)

The difference from episodic memory:

| Episodic memory | Semantic memory |
|---|---|
| "In last Tuesday's conversation, the user told me they're allergic to peanuts." | "This user is allergic to peanuts." |
| An **event**, with time and context | A **fact**, detached from when it was learned |

Over time, the episode may stop mattering, or even be deleted, but the extracted fact stays useful.

Well-designed memory systems often **extract** semantic facts from episodes automatically. After a conversation, the system asks: *"Did we learn any lasting facts or preferences?"* and saves them as short, standalone facts that are easy to find later:

```jsonl
{ "user_id": "u_381", "fact": "Allergic to peanuts", "source": "chat 2026-03-11" }
{ "user_id": "u_381", "fact": "Prefers metric units", "source": "chat 2026-04-02" }
```

This mirrors human memory: you forget the conversation where you learned your friend doesn't drink coffee, but you remember the fact.

---

## 5. Conversation Memory

**Conversation memory** is keeping track of the back-and-forth in an ongoing chat, so later messages can build on earlier ones.

It's the most noticeable kind of memory for users. Without it:

```text
User: My name is Alex.
AI:   Nice to meet you, Alex!
User: What's my name?
AI:   I'm sorry, I don't know your name.   ← no conversation memory
```

With it, you can refer back to earlier messages, ask follow-up questions without repeating context, and the AI gradually builds a fuller picture of what you need.

The simplest implementation is exactly the short-term memory approach from Section 1: keep the full transcript and send it with each new message. For very long conversations, the transcript eventually gets too big for the context window (and too expensive), which is where **summarizing older parts** of the conversation comes in (see Memory Compression below).

---

## 6. Knowledge Memory

**Knowledge memory** is a store of reference information the agent can draw on. It's general knowledge for the agent's domain, not tied to a particular user or conversation.

This is really the **knowledge base** from Week 7's RAG material, seen as part of an agent's memory:

- A support agent's knowledge memory: the company's product docs and policies.
- A coding agent's knowledge memory: a codebase's documentation or a library's reference docs.
- A research agent's knowledge memory: a curated set of papers and trusted sources.

The key difference from other memory types is that knowledge memory is usually **shared and fairly static**:

| | Personal memory (conversation, episodic, user facts) | Knowledge memory |
|---|---|---|
| **Belongs to** | One user | Everyone using the agent |
| **Changes** | Constantly, with every chat | Occasionally, when docs are updated |
| **Example** | "Alex prefers short answers" | "Refunds take 14 days" |

---

## 7. Vector Memory

**Vector memory** is the most common way to **implement** long-term memory (and often episodic, semantic, and knowledge memory too). It uses the **embeddings** and **vector databases** you learned about in Week 7.

Here's how it works:

1. **Store.** Each memory (a fact, a conversation snippet, a preference) is turned into an **embedding**, a list of numbers that represents its meaning, and saved in a vector database.
2. **Search.** When the agent needs to recall something, it turns its current situation or question into an embedding too, and searches for stored memories with **similar meaning**.
3. **Retrieve.** Only the handful of most relevant memories come back and are added to the prompt.

```text
Current question: "Can you suggest a snack for my hike?"
        │ embed
        ▼
Vector search over this user's memories
        │
        ▼
Top matches:
  • "Allergic to peanuts"           (very relevant!)
  • "Enjoys outdoor activities"
  • "Prefers vegetarian food"
```

The agent can now suggest a peanut-free vegetarian snack, even though none of that was mentioned in today's conversation.

This solves the core long-term memory problem: the full history is far too big to send every time, so you **search** for what matters. It's the same "find what's relevant instead of including everything" idea behind RAG, applied to the agent's **own** history instead of a document collection.

---

## 8. Memory Compression

**Memory compression** means shrinking stored memory, such as a long conversation or a pile of old episodes, so it takes less space but keeps the important information.

Why bother? Three reasons:

- **Context windows are limited.**
- **Tokens cost money** (Week 6). Every extra token is sent and billed again at every step.
- **Too much detail can make the agent worse.** Important facts get buried in noise.

Common approaches:

- **Summarization.** Replace the full, word-for-word history with a short summary of the key points. For example, a 40-message conversation becomes: *"User is debugging a slow checkout service. We confirmed the database is fine and suspect the payment API. User wants a fix before Friday's release."*
- **Selective retention.** Decide what's worth keeping at all, based on relevance, importance, or recency, and drop the rest completely.
- **Hierarchical compression.** Compress more aggressively the older something is: recent messages in full, last hour summarized, yesterday as a one-line note. This is a lot like human memory: vivid recent details, blurry old ones.

```text
[Full detail]    last 10 messages
[Summary]        earlier today: "debugged checkout latency, found slow payment API"
[One-liner]      last week: "set up monitoring alerts for checkout"
```

The goal is always the same: **keep the signal, drop the noise.**

---

## 9. Memory Retrieval

**Memory retrieval** is pulling the **right** memories back out at the **right** moment. A huge, well-organized memory store is useless if the agent can't find what it needs.

Most retrieval uses **semantic similarity** (vector search, from Section 7). But good systems often combine several signals:

| Signal | Idea | Example |
|---|---|---|
| **Relevance** | How closely does it match the current topic? | Hiking question → "enjoys outdoor activities" |
| **Recency** | Newer memories are often more relevant | Yesterday's preference beats one from two years ago |
| **Importance** | Some memories matter more than others | "Allergic to peanuts" outranks "liked the color blue once" |

A simple way to combine them is a weighted score:

```text
score = 0.6 × relevance + 0.2 × recency + 0.2 × importance
```

Then take the top few memories by score.

Retrieval can fail in two opposite ways:

- **Too little, or the wrong memories.** The agent acts as if it never knew something, even though it was in storage all along.
- **Too much.** Lots of low-value memories crowd the context, bringing back the bloat and noise that compression was meant to fix.

Good memory retrieval is a constant balancing act between these two.

---

## 10. Memory Persistence

**Memory persistence** means memory **survives**: when a session ends, a program restarts, or a server crashes, the memory is still there afterwards.

It sounds obvious, but it doesn't happen automatically. If memory lives only in the program's working memory (RAM), it disappears the moment the process stops. The agent wakes up with total amnesia every time.

To persist memory, save it to **durable storage**:

| What you're storing | Typical storage |
|---|---|
| Long-term, episodic, and semantic memories (searched by meaning) | A vector database |
| Structured facts (user settings, preferences) | A regular database (such as PostgreSQL) |
| Active session state (fast, temporary) | A fast store such as Redis, with an expiry time |
| Small, simple prototypes | Files on disk |

This storage must survive restarts, crashes, and deployments, so the agent can reload what it knew and carry on.

Two practical points for real systems:

- **Privacy:** stored memories often contain personal information, so they need access controls, and users may need a way to see or delete what's remembered about them (Week 10 covers PII handling).
- **Backups:** if an agent has built up months of useful memory, losing it is a real setback, so back it up like any other important data.

For any agent meant to help real users over time, reliable persistence is a **basic requirement**, not something to add later.

---

## Putting It All Together

| Concept | Role | Typical implementation |
|---|---|---|
| **Short-term memory** | Track the current task | Message list sent every step |
| **Conversation memory** | Follow the current chat | Transcript, summarized when long |
| **Long-term memory** | Remember across sessions | Save, then retrieve what's relevant |
| **Episodic memory** | Remember specific events | Stored episodes with time and context |
| **Semantic memory** | Remember lasting facts | Facts extracted from episodes |
| **Knowledge memory** | Shared reference info | RAG knowledge base |
| **Vector memory** | Search memories by meaning | Embeddings + vector database |
| **Memory compression** | Keep memory small and useful | Summaries, selective and hierarchical retention |
| **Memory retrieval** | Find the right memories | Relevance + recency + importance |
| **Memory persistence** | Survive restarts | Databases, vector stores, backups |

The key idea: **the model itself remembers nothing. Memory is a system you build around it**, deciding what to save, how to keep it small, how to find it again, and how to keep it safe.

Next, in **Model Context Protocol (MCP)**, we look at the standard way to connect agents to external tools and data sources, so you don't have to build a custom integration for every single one.
