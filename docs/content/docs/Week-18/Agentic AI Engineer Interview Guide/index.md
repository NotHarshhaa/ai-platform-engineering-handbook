---
title: "Agentic AI Engineer Interview Guide"
description: "Prepare for Agentic AI Engineer interviews with questions on tools, state, evaluation, security, scenarios, design, and a portfolio project."
weight: 176
toc: true
---

## The Big Picture First

An **Agentic AI Engineer** builds AI systems that **do** things: they use tools, follow several steps, and finish a task. The title is new, and companies use it loosely, so read the job description closely.

| | AI Engineer | Agentic AI Engineer | AI/ML Engineer |
|---|---|---|---|
| **Main question** | Is the answer good? | Was the job done, safely? | Does the model predict well? |
| **Daily work** | Prompts, RAG, LLM apps | Tools, loops, state, permissions | Data, features, training, fine-tuning |
| **Typical failure** | A wrong answer | A wrong **action** | A model that slowly gets worse |
| **Interviews focus on** | RAG, evals, cost | Tool design, reliability, security | ML basics, coding, ML system design |

A helpful analogy: the AI/ML engineer trains the athlete, the AI engineer coaches them to give good interviews, and the agentic AI engineer puts them on the field, with rules, a referee, and a doctor nearby.

What interviewers want to see is **judgment**. Many candidates can build a demo agent. Few can say when **not** to build one, and what happens when it goes wrong at 3 a.m.

> **How to use this page:** cover the answer, say yours aloud, then compare. Applying as an AI/ML Engineer? Use the previous page, **ML & MLOps Engineer Interview Guide**, and the next one for LLM questions.

---

## 1. Topic Map

This is also your study path, in order:

| Topic | Study it in |
|---|---|
| Python, async, APIs, tests | Week 2 |
| Prompting, context engineering, reasoning models | Week 6 |
| RAG, including agentic RAG | Week 7 |
| Agent loop, patterns, frameworks | Week 8 |
| Building one yourself, and LangGraph | Week 8: Building an AI Agent Step by Step |
| Memory, tool calling, MCP, A2A, computer use | Week 9 |
| Evals, tracing, guardrails | Week 10 |
| Multi-agent systems, reliability, gateways | Week 11 |
| Agent security | Week 12: Securing AI Agents |
| System design and case studies | Week 18 |

Add Docker, Git, and CI/CD from Week 1. You'll be asked to ship what you build.

---

## 2. Core Concepts

**"What is an agent?"**
A model in a loop, with tools and a goal. It chooses its next step from what it has seen so far, and stops when the goal or a limit is reached.

**"When would you *not* use an agent?"**
When I can draw the steps in advance. Then a workflow is cheaper, faster, and easier to test. I also avoid agents where mistakes are costly and can't be undone, unless a person approves. I'd start with one model call, then a workflow, and use an agent only if those fall short.

**"One agent or several?"**
One, by default. I'd split when parts need **different permissions**, when they can run **in parallel**, or when one context is overloaded with tools and information. Several agents cost more, and information gets lost at each handover.

**"How does an agent remember?"**
Short-term memory is the message list. Long-term memory is saved outside, and only relevant parts are loaded. For long tasks, I summarize old steps, keep notes in a file, and give big sub-tasks their own context.

**"A task has ten steps, and each works 95% of the time. What happens?"**
0.95¹⁰ ≈ 0.60, so it finishes about 60% of the time. I'd reduce the steps, check results along the way, and make errors recoverable, rather than only improving the prompt.

**"Framework or plain code?"**
Plain code for a simple loop, because it's easy to read and debug. A framework such as LangGraph when I need saved state, pauses for approval, or complex branching. I keep tools and prompts separate from the framework, so that changing it later is possible.

---

## 3. Tools, MCP & State

**"How do you design a good tool?"**
One clear job, a name that explains itself, few inputs, and a description with an example. It returns only what's needed, gives errors that say what to do next, and checks permissions itself. I design it like an API for a colleague who can't ask questions.

**"The agent has 80 tools and picks badly. What now?"**
Merge overlapping ones, load only the tools for the current kind of task, or let the agent search for tools. Then measure again, because more tools also means more tokens in every call.

**"Why MCP, if function calling already works?"**
Function calling is how a model **asks** for a tool. MCP is how tools are **offered** to many apps in a standard way. For one app with three tools, I wouldn't add it.

**"A tool call timed out. Did the payment go through?"**
Unknown, and that's the point. Each action gets an idempotency key that stays the same on a retry, so a second attempt can't pay twice. If the service doesn't support that, I check the status before trying again.

**"The server restarts in the middle of a 40-minute task."**
State is saved after each step, so the task continues from there. Completed actions aren't repeated, thanks to those same keys. Long tasks run in a background worker, not inside a web request.

---

## 4. Evaluation & Reliability

**"How do you evaluate an agent?"**
Real tasks in a sandbox that's reset each time. I check the **final state**, such as whether the refund exists in the database. Then I look at the path: forbidden steps, number of steps, cost. Every task runs several times, and failures from production become new test cases.

**"Your agent passes 87.5% of the time. Is that good?"**
It depends on how the failures are spread. I'd report two numbers:

```python
def pass_rates(runs: dict[str, list[bool]]) -> tuple[float, float]:
    """runs: task name -> did each attempt succeed?"""
    attempts = [ok for results in runs.values() for ok in results]
    average = sum(attempts) / len(attempts)                        # one try
    every_time = sum(all(r) for r in runs.values()) / len(runs)    # all tries
    return average, every_time

print(pass_rates({
    "refund":  [True, True, True, True],
    "address": [True, False, True, True],
    "cancel":  [True, True, True, False],
    "invoice": [True, True, True, True],
}))
# (0.875, 0.5)
```

It looks like 87.5%, but only **half** the tasks work every time. For something customers use daily, the second number matters more.

**"Do public benchmarks help?"**
They help to shortlist models: SWE-bench for coding, τ-bench for customer service with tools, GAIA for general assistants. But they don't know my tools, rules, or users. My own 50 tasks decide.

**"How do you reduce cost and waiting time?"**
Measure per **completed task**, not per call. Then: fewer steps, a smaller model for easy ones, prompt caching with a stable beginning, parallel calls for independent tools, and shorter tool results.

---

## 5. Security

**"How do you prevent prompt injection?"**
I can't prevent it completely, so I limit the damage: minimal permissions, a check in code before each tool, approval for risky actions, and a closed network. Above all, I avoid combining untrusted text, private data, and a way to send data out.

**"Whose permissions does the agent use?"**
The user's. The identity comes from the login, never from the model, and the tool checks it. Background agents get their own small account.

**"Would you let it run without human approval?"**
It depends on two things: can it be undone, and how bad is a mistake? Reading and drafting can run freely. Payments, deletions, and messages to customers start with approval. I'd relax that step by step, based on measured results.

---

## 6. Scenario Questions

Use the same order each time: **limit the damage, look at the trace, fix the cause, add a test.**

**"Costs tripled overnight."**
Set a limit first. Then compare traces: more users, more steps per task, or longer contexts? Often a tool started to fail and the agent kept retrying. I'd add a limit per task and an alert, and fix the tool's error message.

**"The agent says 'Done!', but nothing happened."**
It believed its own text. I'd check the trace for a missing or failed call, then let code verify the result before "done" is accepted.

**"It worked well until the model was upgraded."**
Return to the old version, which should be pinned. Run the evals on both, and read the tasks that changed. Usually some tool descriptions or prompts need adjusting. Next time, evals come before the upgrade.

**"The agent emailed one customer's data to another."**
This is a security incident. Switch off sending, keep the logs, inform the security and privacy teams, and find everyone affected. The likely cause is a tool that trusted an ID from the model. The fix is a permission check in the tool, plus a test for it.

**"Leadership wants a fully autonomous agent in six weeks."**
I'd choose one narrow task with a measurable result, and run it in **suggestion mode**: the agent proposes, people decide. After some weeks we know how often people agree, and can automate the safe cases first.

---

## 7. Design Question

**"Design an agent that handles refunds for an online shop."**

| Minutes | Do | For this example |
|---|---|---|
| 0–8 | Ask | How many per day? What's the policy? Which errors are acceptable? |
| 8–13 | Define success | Correct refunds, time saved, zero refunds outside the policy |
| 13–25 | Draw | See below |
| 25–38 | Go deeper | Permissions and idempotency, then evals |
| 38–45 | Failures | The payment service is down, injected text, the model provider is down |

```text
customer ──► API (login) ──► agent loop ──► tool gate ──► get_order, get_policy
                               │    ▲           ├────────► issue_refund (idempotency key)
                               ▼    │           └────────► over $100: a person approves
                         saved state (database)
                               │
                               └──► traces ──► evals, alerts, cost per refund
```

Strong points to mention without being asked:

- The **policy limit is in code**. The model explains the policy, but doesn't enforce it.
- The customer's message is **untrusted text**.
- Simple cases may not need an agent: a rule could handle "never delivered, under $20".
- If anything fails, the customer reaches a **person**, along with a summary.

---

## 8. Practical Tests

Common tasks, in one to four hours:

- Write an agent loop **without a framework**
- Add a tool to an existing agent, with tests
- Find out from a trace why an agent failed
- Build a small MCP server
- Write evals for an agent they give you

What reviewers look for: step and cost limits, helpful tool errors, tests that don't need a real model, and a README that admits what's missing. Practise with **Building an AI Agent Step by Step** (Week 8) until you can write the loop from memory.

---

## 9. A Portfolio Project

Build **one agent that does a real job**, such as sorting GitHub issues, checking invoices against orders, or a research assistant with sources.

1. A loop or graph with 3–6 clear tools, and one of them as an MCP server
2. State that survives a restart
3. A tool gate, with human approval for at least one action
4. 30 or more evaluation tasks, each run several times, in CI
5. Traces, and the cost per completed task
6. Five injection attacks, and what happened
7. A README with a short video, the results, and **what it can't do**

Point 7 makes you memorable. "It fails on scanned invoices, and here's why" sounds like an engineer.

**On your resume:**

- ❌ "Built autonomous AI agents using LangGraph and MCP"
- ✅ "Built an invoice-checking agent that handles 70% of 400 weekly invoices without help, at $0.04 each, with approval for every payment"

Use only numbers you measured, and be ready to explain how.

---

## 10. Your Four-Week Plan

| Week | Focus | Prove it by |
|---|---|---|
| **1** | The loop, tools, patterns | Writing an agent from memory, with tests |
| **2** | State, memory, MCP | An agent that survives a restart |
| **3** | Evals, tracing, security | 30 tasks, and five attacks it withstands |
| **4** | Design and scenarios | Three mock interviews of 45 minutes |

**Good questions to ask them:**

- What can your agents do today without approval?
- How do you know whether a new version is better?
- What was the last thing an agent did wrong, and what changed afterwards?

---

## Putting It All Together

| Area | What to show |
|---|---|
| **Judgment** | You know when a workflow or a rule is enough |
| **Tools** | Small, clear, and checking permissions themselves |
| **Reliability** | Limits, saved state, and safe retries |
| **Evaluation** | You check the result, several times, not the claim |
| **Security** | You assume the model will be fooled |
| **Proof** | One working agent, with honest numbers |

The key idea: **anyone can show an agent that works once. You get hired for one that works on Monday morning, with real users, and fails safely.**

Next, in **Interview Preparation & Capstone**, we'll cover the GenAI questions that come up in every AI interview, and plan your final project.
