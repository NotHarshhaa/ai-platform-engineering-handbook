---
title: "Interview Preparation & Capstone"
description: "Prepare for GenAI and AI engineer interviews with clear answers, system design practice, debugging scenarios, and a portfolio capstone."
weight: 177
toc: true
---

## The Big Picture First

This page helps you turn what you've learned into clear, confident interview answers. It covers the topics that come up again and again in GenAI and AI Engineer interviews, then system design, debugging questions, and a capstone project to prove your skills.

A helpful analogy: knowing the material is like knowing a city. An interview is being asked for **directions**. You need to give the route clearly, in the right order, without describing every street.

### How to answer well

For most questions, this shape works:

```text
1. Say what it is, in one sentence
2. Say why it matters, or what problem it solves
3. Give a concrete example
4. Name a trade-off, and when you would NOT use it
```

Step 4 is what most candidates skip, and it's what shows real experience.

> **How to practice:** cover the answer, say yours **out loud** in under two minutes, then compare. Don't memorize the wording. Interviewers notice, and their next question will be a follow-up.

> **Applying for a specific role?** This page covers GenAI and AI Engineer questions. This week also has an **AI DevOps Engineer**, an **ML & MLOps Engineer**, and an **Agentic AI Engineer Interview Guide**.

### Topic map

| # | Topic | Study it in |
|---|---|---|
| 1 | Transformer architecture | Week 6, Week 2 (Deep Learning with PyTorch) |
| 2 | Knowledge distillation | Week 14 |
| 3 | RAG vs fine-tuning | Week 14 |
| 4 | Embeddings | Weeks 6 and 7 |
| 5 | Chunking strategies | Week 7 |
| 6 | Types of RAG | Week 7 |
| 7 | MCP, APIs, and AI agents | Weeks 8 and 9 |
| 8 | Agentic workflows | Week 8 |
| 9 | Evals and guardrails | Week 10 |
| 10 | Latency and cost | Weeks 6, 10, and 13 |
| 11 | Prompt, context, and harness engineering | Weeks 6 and 9 |
| 12 | Context window optimization | Week 6 |

---

## 1. Transformer Architecture

**Q: Explain the transformer architecture.**

A transformer is a neural network that processes all tokens in a sequence together, using **attention** to let each token gather information from the others. Text is split into tokens, each becomes a vector, and **positional information** is added, because attention alone doesn't know word order. The vectors then pass through many identical blocks. Each block has two main parts: **self-attention**, where tokens exchange information, and a **feed-forward network**, which processes each token separately. **Residual connections** and **layer normalization** keep training stable. At the end, softmax gives a probability for every possible next token.

**Q: What are query, key, and value?**

Think of a library search. The **query** is what I'm looking for, the **key** is the label on each book, and the **value** is what's inside. The model compares a token's query with every key to get scores, and uses them to take a weighted mix of the values:

```text
Attention(Q, K, V) = softmax(Q · Kᵀ / √d) · V
```

Dividing by `√d` stops the scores from growing so large that softmax puts nearly all the weight on one token.

**Likely follow-ups**

| Question | Short answer |
|---|---|
| Why multiple attention heads? | Each can learn a different kind of relationship, such as grammar or what "it" refers to |
| Why did transformers replace RNNs? | Parallel training, and direct access to distant words |
| Encoder vs decoder? | Encoders read in both directions (BERT, embeddings). Decoders generate left to right (GPT-style models) |
| What is a causal mask? | It stops a token from seeing later tokens, so the model can't cheat during training |
| What is the KV cache? | Saved keys and values from earlier tokens, so they aren't recomputed for each new token |
| How does cost grow with length? | Standard attention compute grows with the square of the sequence length |

---

## 2. Knowledge Distillation

**Q: What is knowledge distillation, and when would you use it?**

It trains a small **student** model to imitate a large **teacher**. I'd use it when a large model already does a **narrow, high-volume** task well, but is too slow or expensive. The teacher labels thousands of realistic inputs, I filter out the bad ones, fine-tune the student, and compare both on a human-checked evaluation set. The trade-off is that the student is weaker outside that task, copies the teacher's mistakes, and has to be retrained when the task changes.

**Likely follow-ups**

| Question | Short answer |
|---|---|
| What are soft labels? | The teacher's full probabilities. They show that a cat looks more like a dog than a car |
| Distillation vs quantization? | Distillation trains a **new, smaller** model. Quantization stores the **same** model with fewer bits |
| What could go wrong? | License restrictions, copied bias, and test data that the teacher also labelled |

---

## 3. RAG vs Fine-Tuning

**Q: When would you choose RAG, and when fine-tuning?**

RAG changes what the model **sees**. Fine-tuning changes how it **behaves**. If it's missing knowledge, especially knowledge that changes, needs sources, or has access rules, I'd use RAG. If it has the facts but the style, format, or task skill is wrong, I'd improve the prompt first, and then consider fine-tuning. They also work well together.

**Example:** a support bot gets current policies through RAG, and is fine-tuned to follow the company's tone and ticket format.

**Likely follow-ups**

| Question | Short answer |
|---|---|
| Why not fine-tune on our documents? | It learns facts unreliably, can't cite them, and goes out of date |
| Why not put everything in a long context? | Fine for a small, stable set. For large ones: cost, speed, missed facts, and no per-user access |
| What is LoRA? | Training small added matrices while the original model stays frozen |

---

## 4. Embeddings

**Q: What is an embedding?**

A list of numbers that represents meaning, so that similar things end up close together. "Reset my password" and "I can't log in" share almost no words, but their vectors are close. That makes semantic search, clustering, duplicate detection, and recommendations possible.

**Likely follow-ups**

| Question | Short answer |
|---|---|
| How do you compare them? | Usually cosine similarity: the angle between vectors |
| How do you choose a model? | Language, domain, text length, vector size, cost, and Recall@k on **my own** data |
| Are bigger vectors better? | Not always. They need more storage and slow down search |
| Can you change the model later? | Yes, but you must re-embed everything: vectors from different models can't be compared |
| Where do embeddings struggle? | Exact codes and names, negation ("not refundable"), and numbers. Add keyword search |

---

## 5. Chunking Strategies

**Q: How do you decide on a chunking strategy?**

I start from the documents and the questions people will ask. If there's structure, I split at headings and keep the heading path with each chunk. Otherwise, I'd start with a few hundred tokens and a small overlap. Then I **measure**: I take real questions with known source passages, and compare Recall@k for a few settings. There's no single best size.

| Strategy | Choose it when |
|---|---|
| Fixed size with overlap | You need a quick baseline |
| By structure (headings) | Policies, manuals, documentation |
| Semantic | Long text with no structure |
| Parent-child | You need precise search but full context for the answer |
| Contextual | Chunks don't make sense on their own |

**Follow-up: what about tables?** Keep small ones whole. For large ones, repeat the column names in each piece. If people ask for totals, use SQL instead.

---

## 6. Types of RAG

**Q: What types of RAG do you know?**

| Type | How it works | Use it when |
|---|---|---|
| **Naive** | Embed, search, answer | Baselines, simple FAQs |
| **Advanced** | Adds query rewriting, hybrid search, re-ranking | Most production systems |
| **Graph** | Uses entities and their relationships | Questions that connect many documents |
| **Agentic** | An agent decides what to search, and when to search again | Complex, multi-step questions |
| **Corrective** | Checks the results and tries another source if they're poor | Wrong answers are costly |
| **Multimodal** | Also searches images, tables, and diagrams | Manuals, slides, scans |

The strong answer ends like this: "I'd start with advanced RAG, because hybrid search and re-ranking fix most problems. I'd add a graph or an agent only if my evals showed a kind of question it couldn't handle, since both add cost and delay."

---

## 7. MCP, APIs & AI Agents

**Q: What's the difference between an API, MCP, and an AI agent?**

They're layers, not alternatives. An **API** is how programs talk to each other. **MCP** is a standard way to offer those abilities to any AI application, so you don't write a custom connection for each pair. An **agent** is a model working in a loop: it decides which tools to use, looks at the results, and continues until the goal is reached. An agent often calls an MCP server, which calls an API.

**Likely follow-ups**

| Question | Short answer |
|---|---|
| Does the model run the function? | No. It outputs a request, and **your code** checks it and runs it |
| When is MCP unnecessary? | One app with a few tools: plain function calling is simpler |
| MCP vs A2A? | MCP connects an agent to tools. A2A connects an agent to another agent |
| What are the MCP security risks? | Untrusted servers, hidden instructions in tool descriptions or results, too many permissions |

---

## 8. Agentic Workflows

**Q: What's the difference between a workflow and an agent?**

In a **workflow**, the developer writes the path in code, and the model fills in certain steps. In an **agent**, the model chooses the path. Workflows are cheaper, easier to predict, and easier to test. Agents are more flexible. I use the simplest one that works, and an agent only when the steps can't be known in advance.

Know these patterns: **prompt chaining, routing, running in parallel, orchestrator with workers, and evaluator with optimizer.** Be ready to give an example of each (Week 8).

**Follow-up: how do you make an agent reliable?** Few, clear tools. Limits on steps and cost. Checks done by code. Human approval for risky actions. Saved progress, tracing, and evals on full runs. Mention the maths too: ten steps at 95% each succeed only about 60% of the time.

---

## 9. Evals & Guardrails

**Q: How do you know your LLM application is good?**

I begin by reading real failures and grouping them. From those, I build a golden dataset. I use code checks wherever the answer is objective, and an LLM judge with narrow pass/fail questions for the rest, after checking the judge against human labels. The evals run in CI, and I watch real traffic after release. Every new failure becomes a new test.

**Q: What's the difference between evals and guardrails?**

| | Evals | Guardrails |
|---|---|---|
| **Purpose** | **Measure** quality | **Block** or fix bad behavior |
| **When** | Before release, and on samples afterwards | Live, on every request |
| **Example** | "92% of answers are faithful" | "This answer contains a card number: hide it" |

**Follow-up: how do you stop prompt injection?** You can't fully stop it with a prompt, so I limit the damage: least-privilege tools, outside content treated as untrusted, approval for risky actions, and checks on output.

**Follow-up: how do you reduce hallucinations?** Ground answers in retrieved sources, require citations, allow "I don't know," and measure faithfulness.

---

## 10. Latency & Cost

**Q: Your LLM feature is too slow and too expensive. What do you do?**

Measure first: where do the time and tokens go? Then:

| Lever | Helps speed | Helps cost |
|---|---|---|
| Smaller model for easy requests (routing) | ✅ | ✅ |
| Shorter prompts, fewer retrieved chunks | ✅ | ✅ |
| Shorter answers | ✅ Big effect | ✅ Output tokens cost the most |
| Prompt caching | ✅ | ✅ |
| Caching repeated answers | ✅ | ✅ |
| Running steps in parallel | ✅ | — |
| Streaming | ✅ It **feels** faster | — |
| Batch API for non-urgent work | ❌ | ✅ |
| Lower reasoning effort | ✅ | ✅ |

Know these terms: **time to first token (TTFT)** is how long until the first word appears, and **tokens per second** is how fast the rest arrives. Always report p95, not only the average.

**Practice the calculation.** 100,000 requests a month, each with 2,000 input and 500 output tokens, at $1 per million input and $4 per million output (example prices):

```text
input:  100,000 × 2,000 = 200M tokens × $1 = $200
output: 100,000 × 500   =  50M tokens × $4 = $200
total:  $400 per month
```

Output is only a fifth of the tokens, but half the bill.

---

## 11. Prompt, Context & Harness Engineering

**Q: What's the difference between prompt, context, and harness engineering?**

| | The question it answers | Example |
|---|---|---|
| **Prompt engineering** | How do I word the instructions? | Clear rules, examples, output format |
| **Context engineering** | What should the model see right now? | The right documents, tools, and history |
| **Harness engineering** | What software surrounds the model? | Permissions, retries, limits, verification |
| **LLMOps** | How do we run and improve it over time? | Versioning, evals in CI, monitoring, rollback |

Each one wraps around the one before. A perfect prompt can't make up for a missing document, and a perfect context can't stop an agent from paying an invoice twice.

**Follow-up: how do you manage prompts in production?** Like code: in version control, reviewed, tested against evals, released gradually, and easy to roll back.

---

## 12. Context Window Optimization

**Q: Your conversations are getting longer than the context window. What do you do?**

First I'd set a budget for each part: system prompt, tools, documents, history, and room for the answer. Then I'd combine techniques: keep the latest messages word for word, **summarize** older ones while protecting decisions and IDs, clear old tool results, **retrieve** only what's relevant, and store long-term facts **outside** the context. Finally, I'd test that the assistant still remembers important early details.

**Follow-up: why not just use a model with a bigger window?** Cost and delay rise, and accuracy can still drop, because facts get lost in the middle. More context isn't better context.

**Follow-up: how does this relate to prompt caching?** Caching reuses an **identical beginning**. So stable content goes first, and I avoid changing old messages on every turn.

---

## 13. AI System Design Interviews

**"Design a support assistant for a company with 50,000 documents."**

Use the same steps every time (the first page this week explains them in depth, with the sizing maths):

```text
1. Clarify    Who uses it? How many requests? What must never go wrong?
2. Define     What does success mean, and how will we measure it?
3. Sketch     Draw the simplest version that could work
4. Go deeper  Pick the 2 or 3 hardest parts
5. Protect    Safety, permissions, failures, cost
6. Improve    Evals, monitoring, what comes next
```

A first sketch:

```text
documents ──► parse ──► chunk + permissions ──► embed ──► index
                                                            │
user ──► API (login, rate limit) ──► hybrid search (filtered by user) ──► re-rank
                                                            │
              answer with sources ◄── guardrails ◄── LLM ◄──┘
                     │
                     └──► tracing, feedback, evals
```

Points that earn credit:

- Filter by **user permissions** during the search.
- Update and **delete** documents, not only add them.
- Decide what happens when it **doesn't know**: hand over to a person.
- Plan for the LLM provider being **down**: timeouts, a fallback model, a clear message.
- Estimate the cost out loud.

### Trade-offs to have an opinion on

| Choice | A sensible starting view |
|---|---|
| API model vs self-hosted | API first. Self-host for privacy, or steady high volume |
| pgvector vs a dedicated vector database | pgvector if you already run Postgres. Move when scale or features demand it |
| Framework vs plain code | Plain code for simple flows. A framework for saved state and complex graphs |
| One agent vs many | One first. Split when tools or context get out of hand |

---

## 14. Debugging Production AI Systems

Interviewers love these, because they're hard to fake. In every case, **look at a trace first**.

| Symptom | Where to look |
|---|---|
| RAG gives wrong answers | Was the right chunk retrieved? If not, fix search. If so, fix the prompt or model |
| Quality dropped, with no code change | Did the provider update the model? Did the documents or the users' questions change? |
| Cost doubled overnight | Retry loops, longer histories, a broken prompt cache, or an agent going in circles |
| Good average speed, terrible p95 | Long outputs, rate-limit retries, one slow tool |
| The agent repeats the same step | Unclear tool errors. Improve them, and limit the steps |
| Works in the demo, fails with real users | The test set is too clean. Add real, messy examples |

---

## 15. Capstone, Portfolio & Resume

One finished, measured project is worth more than ten tutorials. Pick a problem you understand, and build it properly:

| Requirement | Shows |
|---|---|
| RAG or an agent that does something useful | Core GenAI skills (Weeks 6–9) |
| A golden dataset with results before and after a change | Evaluation: the rarest and most valued skill (Week 10) |
| Guardrails and a short threat list | Security (Weeks 10 and 12) |
| Docker, CI/CD, and a live link | Engineering (Week 1) |
| Tracing, plus cost and speed numbers | Production thinking (Week 10) |
| A README with a diagram, trade-offs, and **what didn't work** | Communication and honesty |

**Ideas:** an incident-response assistant that reads logs and runbooks, a documentation assistant with citations, a code-review helper for one language, or a tool that turns invoices into structured data.

On your resume, describe **results you measured**:

```text
❌ "Built a chatbot using LangChain and GPT."

✅ "Built a documentation assistant over 1,200 pages. Raised Recall@5 from 71% to 89%
    with hybrid search and re-ranking, and cut cost per question by 45% with caching."
```

Only use numbers you actually measured. You'll be asked how.

---

## 16. A Four-Week Study Plan

| Week | Focus | Practice |
|---|---|---|
| **1** | Sections 1–5: foundations | Explain each topic out loud in two minutes |
| **2** | Sections 6–12: applications | Build a small RAG app with evals |
| **3** | Sections 13–14: design and debugging | One system design every day, with a timer |
| **4** | Mock interviews and your project story | Ask a friend to interrupt you with "why?" |

**Also prepare for coding.** Many interviews include Python questions such as: write a retry with backoff, chunk a text, compute cosine similarity, stream a response, or call several APIs at once with a limit. Weeks 2 and 6 cover all of these.

**When you don't know:** say so, then reason. "I haven't used that, but I'd expect it to work like X, and I'd check Y" is a strong answer. Bluffing isn't.

**Good questions to ask them:**

- How do you measure the quality of your AI features today?
- What was your last production AI failure, and what changed afterwards?
- How much of this role is experimenting, and how much is running systems?

---

## Putting It All Together

| Remember | |
|---|---|
| **Answer shape** | What it is, why it matters, an example, a trade-off |
| **Start simple** | The simplest design first. Add complexity only when the evals demand it |
| **Measure** | Nearly every good answer includes "and I'd check that by…" |
| **Protect** | Permissions, limits, and human approval |
| **Be honest** | Say what you don't know, and what didn't work |

The key idea: **interviewers aren't looking for someone who has memorized every term. They want someone who makes sensible choices, can explain them simply, and checks whether they worked.**

You've come a long way, from Git and containers to designing, evaluating, and running AI systems. Pick one capstone, finish it, and share it. Good luck!
