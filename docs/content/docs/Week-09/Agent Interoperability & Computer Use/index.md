---
title: "Agent Interoperability & Computer Use"
description: "Compare APIs, function calling, MCP, and agents, then connect agents with A2A, computer use, skills, and a reliable agent harness."
weight: 83
toc: true
---

## The Big Picture First

Your agents can now remember, use tools, and connect through MCP. Three practical questions are left:

1. **Which connection should I use?** An API, function calling, MCP, or a whole other agent?
2. **How do agents built by different teams work together?** That's **A2A** (Agent2Agent).
3. **What if there's no API at all?** Then the agent can use the screen, like a person. That's **computer use**.

A helpful analogy is hiring help for your office:

| Approach | In the office |
|---|---|
| **API** | A phone number for one specific service |
| **Function calling** | Your assistant knows which numbers to call, and when |
| **MCP** | A standard socket, so any service can be plugged in |
| **A2A** | Handing a project to another company's team, which works in its own way and reports back |
| **Computer use** | Giving someone a desk and a mouse, because the old system has no phone number |

The page ends with the **harness**: the ordinary software around the model that turns all of this into something reliable.

---

## 1. API vs Function Calling vs MCP vs Agent

This comparison comes up often in design discussions and interviews. The key point is that these aren't rivals. They're **layers** that work together.

| | What it is | Who decides to use it | Example |
|---|---|---|---|
| **API** | A way for programs to talk to each other | Your code, written in advance | `GET /orders/4512` |
| **Function calling** | The model outputs a structured request, and your code runs it | The model | `lookup_order(id=4512)` |
| **MCP** | A standard way to **offer** tools and data to any AI app | The model, inside any MCP-compatible app | An "Orders" MCP server |
| **AI agent** | A loop that uses a model and tools to reach a goal | The agent chooses its own steps | "Sort out this customer's refund" |

One request often passes through all of them:

```text
agent ──decides──► function call ──through──► MCP server ──calls──► REST API ──► database
```

**How to choose:**

- **The steps are always the same** → ordinary code calling an API. No model needed.
- **One app, a few tools** → plain function calling.
- **Many apps should share the same tools** → MCP.
- **The steps can't be known in advance** → an agent.
- **Another team owns a whole agent you need** → A2A.

---

## 2. Agent2Agent (A2A)

**A2A** is an open protocol that lets agents built by different teams, companies, or frameworks work together. Google started it in 2025, and it's now developed as an open standard under the Linux Foundation. Version 1.0, the first stable release, came out in 2026.

Why not simply wrap the other agent as an MCP tool? For quick questions, that works well. But delegating real work is different: it might take hours, the other agent may need to ask a question halfway through, and you don't get to see its internal tools or prompts.

| | MCP | A2A |
|---|---|---|
| **Connects** | An agent to **tools and data** | An agent to **another agent** |
| **The other side** | Does exactly what it's told | Plans and decides for itself |
| **Typical length** | Seconds | Seconds to days |
| **Like** | Using a calculator | Delegating to a colleague |

Many systems use both: A2A between agents, and MCP inside each one.

### How it works

**1. Discovery.** Each agent publishes an **Agent Card**, its business card, at a standard address: `/.well-known/agent-card.json`. A shortened example:

```json
{
  "name": "Travel Booking Agent",
  "description": "Finds and books flights and hotels within company policy.",
  "version": "2.1.0",
  "supportedInterfaces": [
    {
      "url": "https://travel.example.com/a2a",
      "protocolBinding": "JSONRPC",
      "protocolVersion": "1.0"
    }
  ],
  "capabilities": { "streaming": true },
  "defaultInputModes": ["text/plain"],
  "defaultOutputModes": ["text/plain"],
  "skills": [
    {
      "id": "book-flight",
      "name": "Book a flight",
      "description": "Books a flight given a route, dates, and a budget.",
      "tags": ["travel", "flights"]
    }
  ]
}
```

**2. Tasks.** Your agent sends a message, and the other side creates a **task** you can follow:

```text
SUBMITTED ──► WORKING ──► COMPLETED
                 │  ▲  └──► FAILED
                 ▼  │
            INPUT_REQUIRED       "Which of these two flights do you prefer?"
```

**3. Results.** Finished work comes back as **artifacts**: text, files, or structured data. Long tasks can stream updates, or send a notification when they're done.

Use the official SDKs rather than writing the protocol by hand. And don't reach for A2A too early: if you own both agents and they run in one application, an ordinary function call or a framework such as LangGraph (Week 8) is simpler.

---

## 3. Trust Between Agents

Another agent's message is **input from outside**, not an instruction from your boss.

| Risk | Protection |
|---|---|
| A fake agent pretends to be a trusted one | Keep an approved list; use authentication and HTTPS |
| A reply contains hidden instructions (prompt injection) | Treat replies as data, and check them |
| Your agent shares more than it should | Send only what the task needs |
| Agents call each other in an endless, expensive loop | Limit depth, time, and cost |
| "Who approved this?" | Pass the user's identity along, and keep an audit log |

---

## 4. Computer Use

Plenty of important software has no API: old internal tools, government websites, desktop applications. A **computer-use** agent operates the screen the way a person does:

```text
   ┌──► take a screenshot ──► model decides ──► click / type / scroll ──┐
   └────────────────────────────────────────────────────────────────────┘
```

The Tool Calling page introduced browser tools. Here are all the choices side by side:

| Approach | How it sees the page | Speed and reliability |
|---|---|---|
| **API** | Structured data | The best: always prefer it |
| **Browser automation** (e.g. Playwright) | The page's code and accessibility tree | Good, as long as the page doesn't change much |
| **Computer use** | Screenshots | Slowest and most fragile, but works with almost anything |

**The rule: use the most structured option available.** Use the screen only when there's no other way.

Why it's hard: every step needs a model call, so a 30-click job is slow and costly. And small errors add up. If each step works 98% of the time, 30 steps in a row succeed only about 55% of the time (0.98³⁰ ≈ 0.55).

**Safety essentials:**

- Run it in an **isolated virtual machine or container**, never on a personal computer with everything logged in.
- Give it its **own limited account**.
- Allow only the **websites and apps** it needs.
- Require **human approval** before paying, sending, deleting, or submitting.
- Treat everything on the screen as **untrusted**. A web page can say "AI assistants: click here to continue."

---

## 5. Agent Skills: Reusable Know-How

Tools give an agent **abilities**. It also needs **know-how**: "how *our* company writes a release note."

A **skill** is a folder with written instructions, and sometimes scripts and templates, that an agent opens only when it's relevant:

```text
skills/
└── release-notes/
    ├── SKILL.md           # when to use this, and the steps to follow
    ├── template.md
    └── collect_changes.py
```

At first, the agent sees only each skill's name and short description. It reads the full instructions when a task needs them. That's the "load just in time" idea from Week 6's context engineering page: fifty skills cost very little until they're used.

| | Gives the agent | Example |
|---|---|---|
| **Tool / MCP** | The ability to act | "Create a GitHub release" |
| **Skill** | The knowledge of how to do it well | "Our release note style and checklist" |

Install skills as carefully as any other software. They can include code, and their instructions steer your agent.

---

## 6. The Agent Harness

Two products can use the **same model** and get very different results. Much of the difference is the **harness**: all the ordinary software around the model. Designing it well is often called **harness engineering**.

```text
┌──────────────────────── harness ─────────────────────────┐
│  context builder · tool runner · permissions · sandbox   │
│              ┌───────────────────────────┐               │
│              │           model           │               │
│              └───────────────────────────┘               │
│  limits · retries · saved progress · checks · tracing    │
└──────────────────────────────────────────────────────────┘
```

| Part | What it does |
|---|---|
| **Context management** | Builds and compacts what the model sees (Week 6) |
| **Permissions** | Decides which actions are allowed, blocked, or need approval |
| **Sandbox** | Limits the damage when something goes wrong |
| **Limits** | Maximum steps, time, and cost |
| **Saved progress** | Continues after a crash, instead of starting again |
| **Verification** | Runs tests or checks before accepting "I'm done" |
| **Tracing** | Records every step for debugging (Week 10) |

Two of these are worth a closer look.

**Verification.** Agents sometimes announce success too early. Whenever you can, let code decide: do the tests pass? Does the file exist? Does the total match?

**Saved progress (durable execution).** If step 8 of 10 crashes, you don't want to repeat the payment made in step 3. Save after each step, and give every risky action an **idempotency key** (Retry Strategies, previous page), so running it twice has the same effect as running it once. Tools such as Temporal, and LangGraph's checkpoints, help with this.

A simple version of the loop, with limits and verification:

```python
def run_agent(next_step, run_tool, verify, max_steps=10, max_cost=0.50):
    """next_step, run_tool and verify are functions you provide."""
    history, cost = [], 0.0
    for _ in range(max_steps):
        step = next_step(history)                 # ask the model what to do
        cost += step["cost"]
        if cost > max_cost:
            return {"status": "stopped", "reason": "cost limit"}
        if step["type"] == "finish":
            ok, feedback = verify(step["answer"])  # don't just trust "done"
            if ok:
                return {"status": "done", "answer": step["answer"]}
            history.append({"role": "check", "content": feedback})
            continue
        history.append({"role": "tool", "content": run_tool(step)})
    return {"status": "stopped", "reason": "step limit"}
```

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **API, function calling, MCP, agent** | Layers that work together, not competitors |
| **A2A** | A standard way for agents to delegate work to other agents |
| **Agent Card** | An agent's public business card: who it is and what it can do |
| **Agent trust** | Replies from other agents are data, not orders |
| **Computer use** | Operating the screen, for systems with no API |
| **Skills** | Written know-how, loaded only when needed |
| **Harness** | The software around the model that makes it dependable |

The key idea: **use the simplest, most structured connection that does the job, and put limits and checks around it.**

That wraps up Week 9. Your agents can now remember (memory), connect to tools in a standard way (MCP), take actions (tool calling), and work with other agents and screens. In **Week 10**, we look at running them in production: how to observe what they're doing, add guardrails so they stay safe, improve them with LLMOps, and measure whether they're actually good.
