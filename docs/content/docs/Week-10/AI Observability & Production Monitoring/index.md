---
title: "AI Observability & Production Monitoring"
description: "Monitor LLM latency, token cost, retrieval quality, and trace trees in production using LangSmith, LangFuse, and Arize Phoenix."
weight: 90
toc: true
---

## The Big Picture First

In Weeks 6 to 9 you learned how to **build** AI applications: calling LLM APIs, writing prompts, building RAG systems, creating agents, and giving them memory and tools. Week 10 is about what happens **after** you ship: how to see what your AI system is doing, keep it safe, and change it without breaking things.

This page is about **seeing**. Week 10 has four pages:

1. **AI Observability & Production Monitoring** (this page): seeing what your AI system is actually doing.
2. **AI Safety, Guardrails & Governance**: stopping it from doing harmful things.
3. **LLMOps Foundations & AI Delivery**: changing and improving it safely over time.
4. **LLM & Agent Evaluation**: measuring whether it's actually good, and whether a change helped.

Why does AI need its own kind of monitoring? In Week 1 you learned traditional observability: metrics, logs, and traces that answer questions like *"Is the server up?"* and *"How long do requests take?"* Those questions still matter. But AI systems have a new kind of failure that traditional tools can't see:

> A request comes in. The server responds in 1.2 seconds with HTTP 200 and a perfectly formatted answer. No errors anywhere. **And the answer is completely wrong.**

Maybe the retrieval step quietly started pulling irrelevant documents. Maybe a small prompt change made answers worse. Server logs would show nothing unusual.

A helpful analogy: traditional monitoring is like checking that a restaurant's kitchen is open, the ovens are on, and orders go out on time. **AI observability also tastes the food.**

---

## 1. AI Observability

**AI observability** is the practice (and the set of tools) for seeing how an AI system behaves in production. It covers not only whether the system is running, but **what it is doing, step by step, and how well**.

Good AI observability records the things that are unique to AI systems:

| What to capture | Why it matters |
|---|---|
| The exact prompt sent to the model | So you can see what the model was actually asked |
| What the model returned | So you can judge the answer |
| Each tool call and retrieval step, with inputs and outputs | So you can find which step went wrong |
| Tokens used and the cost | So you know where money goes |
| A quality signal (a user rating or an automated score) | So you know whether the answer was **good** |

This takes the evaluation ideas from Week 7 (RAG evaluation) and applies them **continuously to real traffic**, instead of only to a fixed test set you ran once before launch.

---

## 2. LangSmith

**LangSmith** is an observability and evaluation platform made by the company behind **LangChain** and **LangGraph** (the agent frameworks from Week 8). Its biggest strength comes from that connection: it plugs into LangChain and LangGraph apps very smoothly.

For a team building a LangGraph agent, LangSmith offers:

- **Tracing** each step through the agent's graph.
- **State visibility:** how the agent's internal state changed at each node.
- **Replay:** take a past trace and re-run it against a different model version to see what would change.
- **Prompt playground:** open a bad trace, tweak the prompt right there, and re-run it to see if the fix helps.

**Trade-off:** LangSmith is at its best when you already use LangChain or LangGraph. It supports other frameworks too (largely through OpenTelemetry, covered below), but teams using other tools sometimes find other options fit more naturally.

**Best for:** teams already building on LangChain or LangGraph.

---

## 3. Langfuse

**Langfuse** is one of the most popular **open-source** options. Its key traits are being open source, **self-hostable**, and **framework-agnostic**, meaning it works the same whichever agent framework you use, or with none at all.

Why does self-hosting matter? Your AI traces contain real prompts and real answers, often with customer data inside. Some companies, because of data residency rules, regulations, or just caution, don't want that data on a third party's servers. Langfuse can run entirely on your own infrastructure. It also offers a hosted cloud version, so self-hosting is a choice, not a requirement.

Langfuse is built on **OpenTelemetry**, so it can receive traces from almost any LLM SDK or framework.

**Best for:** teams that want open source, control over their own data, and no lock-in to one vendor.

---

## 4. Phoenix

**Phoenix** is an open-source observability and evaluation tool from **Arize**. Arize was monitoring traditional (non-LLM) machine learning models in production long before LLMs took off, and that background shows.

Phoenix's standout strength is **rigorous evaluation, especially for RAG**. It helps measure retrieval quality and faithfulness (Week 7), and it helps catch **embedding drift**, where retrieval quality slowly gets worse as your data or users' questions change, and nobody notices until real harm has built up.

Phoenix is free to use and self-host. Arize also sells a separate commercial enterprise platform (Arize AX). Phoenix's license is sometimes described as **source-available** rather than traditional open source, so check the terms if that matters to your company.

**Best for:** RAG-heavy apps where you want to catch subtle retrieval problems early.

---

## 5. Weights & Biases

**Weights & Biases (W&B)** has been a popular tool for tracking machine learning **experiments** for years: training many versions of a model and comparing them.

Its LLM offering, **W&B Weave**, brings the same experiment-tracking approach to LLM apps. You can track and compare many prompt versions, model settings, and evaluation runs side by side.

Because of this background, W&B is strongest on the **experimentation** side ("which of these 12 prompt variants scores best?") and less focused on deep tracing of live production agents.

**Best for:** research-heavy teams that run lots of structured experiments.

---

## 6. MLflow for LLMs

**MLflow** comes from traditional MLOps, which you met in Week 3. It was built to track experiments, package models, and manage the model lifecycle from development to production.

Its LLM features extend that foundation:

- tracking prompts and their versions,
- running and recording evaluations,
- tracing the steps of LLM pipelines.

MLflow's main appeal is **continuity**. If your company already uses MLflow for traditional ML models, extending it to LLM apps means less new tooling to learn and one place to manage all models.

**Best for:** companies with an existing MLflow-based MLOps practice.

Here's a quick comparison of the tools so far:

| Tool | Open source / self-host | Biggest strength | Best fit |
|---|---|---|---|
| **LangSmith** | Hosted (self-host on enterprise plans) | Deep LangChain/LangGraph integration | LangChain/LangGraph teams |
| **Langfuse** | Yes | Open, framework-agnostic, own your data | Teams avoiding lock-in |
| **Phoenix** | Yes (source-available license) | Rigorous RAG evaluation, drift detection | RAG-heavy apps |
| **W&B Weave** | Mostly hosted | Experiment comparison | Research-heavy teams |
| **MLflow** | Yes | Continuity with existing MLOps | Teams already using MLflow |

The tool landscape is crowded and changes quickly. Other names you'll often see include Helicone, Braintrust, TruLens, and AgentOps. Some sit in the request path as a proxy, and others focus on evaluation or agent monitoring. The most reliable way to choose is a **short pilot on one real workflow**.

---

## 7. OpenTelemetry for AI

**OpenTelemetry (OTel)** is different from everything above. It's not a product. It's an **open, vendor-neutral standard** for how software collects and formats observability data (traces, metrics, and logs). You met it in Week 1's observability material. It was created for regular software long before the LLM boom.

Why does it matter so much for AI? **Avoiding vendor lock-in.** If your app records traces in one vendor's special format, switching vendors later means redoing all your instrumentation. If you record in OpenTelemetry format, you can send the same data to Langfuse, Phoenix, LangSmith, Datadog, or anything else that understands OTel, and switch later without rewriting your code.

```text
                          ┌──► Langfuse
Your AI app ──► OTel ─────┼──► Phoenix
 (instrumented once)      └──► Any other OTel-compatible backend
```

OpenTelemetry now also has **GenAI semantic conventions**: agreed names for AI-specific fields such as the model name, input tokens, and output tokens. That way different tools understand the same data in the same way.

Langfuse and Phoenix are built on OTel, and LangSmith can also accept OTel data. **For a team just starting out, instrumenting with OpenTelemetry from day one is a sensible default.** It keeps your options open.

---

## 8. AI Tracing

**Tracing** records the complete sequence of steps a single request went through, not just the input and the final output, but **everything in between**.

This matters most for agents. Recall from Week 8 that an agent may loop several times, calling tools, retrieving documents, and calling the model more than once before answering. Without tracing, all you see when debugging is the question and the final answer. Everything in the middle is a mystery.

A trace is usually shown as a **tree**, because steps can branch (for example, two tool calls running in parallel) and then come back together. Each step is called a **span**, and records what went in, what came out, how long it took, and how many tokens it used:

```text
Trace: "What's the refund status of order 4512?"         total 3.4s · 2,140 tokens
├── llm: decide next step                     0.9s ·   610 tokens
├── tool: lookup_order(4512)                  0.3s
├── tool: search_policy("refund timeline")    0.4s
│     └── retrieved 3 chunks (top score 0.41)  ← low relevance!
└── llm: write final answer                   1.8s · 1,530 tokens
```

Looking at this trace, you can see the problem straight away: the policy search returned weakly related chunks, so the final answer was probably built on the wrong information. Without the trace, you'd only know "the answer was wrong."

---

## 9. AI Metrics

**Tracing** looks closely at **one request**. **Metrics** are numbers tracked over **many requests and over time**, to show overall health and trends.

A good AI monitoring setup tracks three groups of metrics together:

| Group | Examples | Notes |
|---|---|---|
| **Performance** | Latency (average and p95), error rate, uptime | The same metrics as any software system (Week 1) |
| **Cost** | Tokens used, dollars spent | Ideally broken down by feature, user, and model, so you know **what** is driving cost |
| **Quality** | Accuracy on an evaluation set, thumbs up/down rates, LLM-as-judge scores, groundedness | Unique to AI. LLM-as-judge means using a capable model to score answers, as you saw in Week 7's RAG evaluation |

The value of metrics is spotting **slow changes**. For example, the thumbs-up rate might drop from 82% to 74% over three weeks. No single trace looks like an obvious failure, but the trend clearly says something is getting worse.

---

## 10. Failure Analysis

**Failure analysis** is the structured process of digging into bad results to understand **why** they happened, and especially to find **patterns** instead of treating each bad answer as a one-off.

Here's how the pieces fit together:

1. **Metrics** tell you something is wrong overall (quality dropped, complaints rose).
2. **Traces** let you inspect individual bad cases.
3. **Failure analysis** is doing this **systematically**: collecting many failures, grouping them, and finding the common causes.

For example, after reviewing 50 thumbs-down answers, a team might group them like this:

| Failure category | Count | Likely cause |
|---|---|---|
| Wrong policy retrieved | 21 | Retrieval struggles with questions mentioning "return" vs. "refund" |
| Outdated information | 12 | Knowledge base missing the new 2026 pricing doc |
| Ignored formatting instructions | 9 | Started after last week's prompt change |
| Genuinely ambiguous question | 8 | Needs a clarifying question, not a guess |

Now the team knows what to fix first. Some tools automate part of this by noticing when a new **cluster of similar questions** appears that the system wasn't built for (sometimes called input distribution shift).

Good failure analysis turns scattered incidents into lasting fixes. Each failure category becomes new test cases for the prompt testing and regression testing you'll meet on the LLMOps page later this week, so the same problem doesn't quietly return.

---

## 11. Production Monitoring

**Production monitoring** is the always-on practice that ties everything on this page together: continuously watching the live system and alerting the right people quickly when something goes wrong.

It's worth being clear about how it differs from testing:

| | Testing and evaluation | Production monitoring |
|---|---|---|
| **When** | **Before** a change reaches users | **After**, while real users are using it |
| **Data** | A curated set of test cases | Real, unpredictable live traffic |
| **Catches** | Problems you thought to test for | Problems nobody anticipated |

You need both. No test set, however good, can predict everything real users will do.

A solid production monitoring setup combines:

- **Tracing**, to dig into individual cases.
- **Metrics**, to spot trends and slow decline.
- **Alerting**, to notify the right people quickly. For example: "groundedness score below 0.7 for 30 minutes" or "cost per request doubled since yesterday."
- **Failure analysis**, to turn what you catch into lasting improvements.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **AI observability** | See what the AI did and how good it was, not just whether it ran |
| **Tools** (LangSmith, Langfuse, Phoenix, W&B, MLflow) | Different strengths, so pick based on your framework, data rules, and focus |
| **OpenTelemetry** | Instrument once in a standard format and avoid vendor lock-in |
| **Tracing** | Follow one request through every step |
| **Metrics** | Track performance, cost, and quality over time |
| **Failure analysis** | Find patterns in failures, then fix the causes |
| **Production monitoring** | Always-on watching and alerting on live traffic |

The key idea: an AI system can fail **silently**, returning confident, well-formatted, wrong answers. Observability is how you catch that. Usage changes, providers update models, and new edge cases keep appearing, so watching the system has to be ongoing, not a one-time task.

Next, in **AI Safety, Guardrails & Governance**, we move from **seeing** problems to **preventing** them: the checks that stop harmful, private, or made-up content from reaching users.
