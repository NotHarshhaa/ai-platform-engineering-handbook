---
title: "Production-Ready Agentic System Design"
description: "Architect end-to-end production agentic systems engineered for high availability, horizontal scalability, fault tolerance, and observability."
weight: 102
toc: true
---

## The Big Picture First

The first page this week covered enterprise agents. The second covered the shared platform under them. This page asks: **how do you take an agentic system from "it works on my laptop" to "it runs safely in production, every day, for thousands of users"?**

The tricky part is that agents behave differently from normal software:

| Regular software | Agentic system |
|---|---|
| Same input → same output, every time | Same input can lead to different steps and answers |
| You can trace every possible path through the code | The agent decides its path at runtime |
| Failures are usually loud (errors, crashes) | Failures can be quiet (the agent confidently does the wrong thing) |
| Changes come from code | Behavior also changes with prompts, models, and tool results |

This unpredictability isn't a bug. It's what lets agents handle open-ended tasks. But it means production design needs extra care. A helpful analogy: building normal software is like building a train, which runs on fixed tracks. Building an agent is like training a taxi driver, who picks their own route. You need different safety measures for a taxi driver: a defined service area, rules about what they may and may not do, a dispatcher they can call, and a record of every trip.

This page covers end-to-end design, deployment, scaling, reliability, fault tolerance, disaster recovery, high availability, and architecture reviews. It finishes with a capstone project and how to present your work in a portfolio.

---

## 1. End-to-End Agentic System Design

> **In short:** Make six decisions early: goal, tools, information, control flow, human approval, and feedback.

Six design decisions shape everything else. Make them early, and on purpose.

**1. The goal boundary.** Decide precisely what the agent should do, and just as importantly, what it must **not** do. This is where most teams make their biggest mistakes.

- An infrastructure-provisioning agent should not be able to edit application code.
- A security-log analysis agent should not be able to change firewall rules.
- A documentation-drafting agent should not be able to publish without review.

Narrow, clear boundaries make safe agents. Broad, fuzzy boundaries make agents that cause surprising harm.

**2. The tool inventory.** Every ability an agent has comes from its tools (Week 9). For each possible tool, ask:

- Does the agent actually **need** this to reach its goal?
- Could a wrong call cause **irreversible** harm?
- Could it affect systems **outside** the agent's intended area?
- Does using it require **human judgment** that shouldn't be handed to an agent?

The answers decide which tools to give freely, which to restrict, and which to put behind human approval.

**3. The information architecture.** This is what the agent knows and how it knows it: its system prompt (role, rules, context), its memory (Week 9), the knowledge it can search (RAG, Week 7), and the system data it can see. The goal is **just the right amount** of information. Too little leads to poor decisions from missing context. Too much irrelevant information leads to poor decisions from noise.

**4. The control flow.** How does the agent decide what to do next?

- **Simple and reactive:** receive request → gather info → act → respond. Good for small, bounded tasks.
- **Plan-and-execute:** make a plan, do one step, check the result, update the plan. Good for long, multi-step tasks, especially because humans can **see and interrupt** the plan. (This is the planner/executor pattern from Week 8.)

**5. The human-in-the-loop design.** This is a core part of the architecture, not an add-on. Decide:

- Which actions need approval before they run?
- How are approval requests shown, and with what context?
- What happens if nobody answers in time?
- What does the agent do if a human says no?

**6. The feedback loop.** Capture what the agent did, what happened, whether it was right, and what would have been better. This feeds improvements: better prompts, better tools, or fine-tuning (Week 14). Without a feedback loop, the agent stays frozen at whatever quality it had on launch day.

---

## 2. Production Deployment

> **In short:** Test with fake systems first, then release to a few users, and version your prompts like code.

**Environment parity.** Regular software needs dev, staging, and production environments that differ mainly in size. Agents also need environments that differ in **what the agent can touch**:

| Environment | What the agent's tools connect to |
|---|---|
| **Development** | Sandboxes and simulators: fake database, mocked APIs |
| **Staging** | Production-like systems with carefully controlled test data |
| **Production** | Real systems with real consequences |

It takes extra setup, but it's the only safe way to test agent behavior before it touches real systems.

**Staged rollout.** You learned canary deployments in Week 5: release a new version to a small share of traffic first, so problems show up before everyone is affected. For a web service you watch error rates and latency. For an agent you **also** need to check the quality of its decisions:

- Are its actions sensible?
- Is it doing the right thing in the right situations?
- Is it asking for human approval when it should?

These are judgment calls, so besides automatic metrics, humans should review a sample of agent sessions during the rollout.

**Cold starts.** Agents often need context before they can work well. A customer service agent needs product info and policies, and a DevOps agent needs the current infrastructure state. When the agent starts (or restarts), that context must load **before** it begins handling real requests. Don't let it work half-blind.

**Prompt and configuration management.** Changing a system prompt changes the agent's behavior, sometimes dramatically. So prompts should go through the same process as code: version control, testing, review, staged rollout, and the ability to roll back. You saw prompt versioning in Week 10's LLMOps material. A common mistake is treating prompts as casual settings anyone can edit at any time.

**Dependency management.** Agents depend on more than code libraries. They depend on the **model provider** and every **external service** their tools call. Plan for each one: what happens if the model API is slow? What if a tool's API is down? These should be handled gracefully, not crash the whole agent.

**Credentials.** Agents need credentials for many systems: the model API, every tool, logging, and monitoring. These must be stored in a secret manager, rotated regularly, and given the minimum privilege needed. The agent must never log them, include them in output, or keep them longer than necessary.

---

## 3. Scalability

> **In short:** Long agent sessions get expensive fast, so store state safely and keep the context short.

Scalability means the system keeps working well as users, concurrent sessions, task complexity, and data all grow. Agents make this harder because they hold more state, run longer, and use resources unevenly.

**Stateful sessions.** A normal REST API treats each request independently. An agent session builds up state as it works: history, plan, completed steps, and decisions. That state has to live somewhere:

- In the agent process's memory → you **can't** easily add more copies of the process (scale horizontally), because the state doesn't move with the user.
- In a shared store (like Redis or a database) → you **can** scale, but now that store must itself handle the load.

Most production systems choose the shared store and make sure it can scale.

**Model API throughput.** For a normal web service, more traffic means adding more servers. For agents, more traffic also needs more **model API capacity**, which is capped by your provider's rate limits. Hitting the limit slows down everyone sharing that capacity. Solutions include request queues, priorities (urgent tasks first), and spreading load across several providers (as the AI gateway on the previous page does).

**Context window growth.** Cost depends on tokens processed. In a long agent session, **every new turn re-sends everything that came before**. So the total cost grows much faster than the number of turns:

| Turn | Tokens sent that turn (if each turn adds ~1,000) | Running total |
|---|---|---|
| 1 | 1,000 | 1,000 |
| 5 | 5,000 | 15,000 |
| 10 | 10,000 | 55,000 |
| 20 | 20,000 | 210,000 |

Twenty turns cost about 14 times as much as five turns, not 4 times. A few users with very long sessions can eat a big share of your budget. Common fixes: summarize older parts of the conversation, keep only the important facts, and set a clear limit on session length. (Prompt caching from Week 6 also helps.)

**Parallel tool calls.** When an agent needs information from several places, it can often ask all of them **at once** instead of one after another. An incident agent checking five monitoring systems doesn't need to wait for the first before starting the second:

```python
import asyncio

async def gather_incident_context():
    metrics, logs, deploys, alerts, tickets = await asyncio.gather(
        get_metrics(), get_logs(), get_recent_deploys(),
        get_active_alerts(), get_open_tickets(),
    )
    return metrics, logs, deploys, alerts, tickets
```

(You learned `asyncio` in Week 2.) Five 2-second calls take about 2 seconds in parallel instead of 10 seconds one after another.

**Cost scaling.** Normal software costs grow mainly with compute and storage. Agents add model API costs, which are often the biggest part. A system that's affordable at 1,000 users per day may become unaffordable at 100,000 if the cost per session isn't controlled. Do the cost math **before** launch, not when the bill arrives.

---

## 4. Reliability

> **In short:** Define what success means, test many times, and let the agent say "I can't do this."

Reliability means the system consistently does what it's supposed to do, in the way it's supposed to, with predictable performance.

**Task completion rate.** For normal functions, success is yes-or-no. For agents, it's a spectrum. The agent might:

- complete the task correctly ✅
- complete it partly
- "complete" it but break an important rule along the way
- get stuck
- complete it **wrongly** without noticing

To measure reliability, you first need a precise definition of success for each task type.

**Behavioral consistency.** Give the same agent the same task twice and it may take different approaches. A bit of variation can be fine, but too much erodes trust and makes testing hard. To reduce it:

- use a low **temperature** (the setting that controls how random the model's output is), if your model has one. Some newer models no longer accept it, so there you rely on the other two,
- write strong system prompts that narrow the allowed approaches,
- test across many runs to see the range of behaviors.

**Graceful degradation.** This is what separates reliable agents from fragile ones. A reliable agent:

- says clearly "this is beyond what I can do" and hands off to a human, instead of guessing,
- when a tool is down, finds another way or says clearly it can't continue,
- when its reasoning conflicts with a safety rule, **follows the rule** instead of working around it.

Plan these behaviors up front for each kind of limit the agent might hit.

**Testing strategy.** You can't write one test with one expected answer. Instead:

- run the same task **many times** and look at the spread of outcomes,
- use **evaluators** that check quality criteria rather than exact matches (like LLM-as-judge from Week 10),
- have humans review samples,
- do **adversarial testing**: deliberately try to make the agent fail (more on this in Week 12's red teaming page).

This costs more than normal testing, which is why teams often skip it and pay later in production.

**Dependency reliability multiplies.** If a task needs three tools and each is available 99% of the time, the task can succeed only when all three are up:

```text
0.99 × 0.99 × 0.99 ≈ 0.97   →  about 97% availability
```

With ten tools at 99%, it drops to about 90%. So each tool needs a clear plan for errors, timeouts, and results that look wrong.

---

## 5. Fault Tolerance

> **In short:** Save progress, make repeated actions safe, and stop retrying when something is broken.

Fault tolerance is the ability to keep working, or to fail in a controlled, recoverable way, when parts break. It matters a lot for agents because their tasks are often long and can't just be restarted from scratch.

**Checkpoint and resume.** Save progress regularly so a crashed task can resume where it stopped, like a save point in a video game. If the agent crashes at step 7 of 20, it should restart at step 7, not step 1. You need to decide:

- **what** to save (plan, completed results, decisions),
- **where** (a durable store that survives restarts),
- **what to do if the saved state is stale** (the world changed while the agent was paused).

**Idempotency.** An operation is **idempotent** if doing it twice has the same effect as doing it once.

- "Set the server count to 5" → idempotent. Running it twice still gives 5.
- "Add 1 server" → **not** idempotent. Running it twice gives 2 extra.
- "Send the customer an email" → **not** idempotent. Running it twice sends two emails.

If all tool calls are idempotent, recovery is easy: just redo from the last checkpoint. If not, you must track which actions already happened. A common trick is an **idempotency key**: a unique ID sent with each action so the receiving system can say "I've already done this one, skipping it."

**Circuit breakers.** If a tool keeps failing and the agent keeps retrying, it can spin forever, wasting time and money. A circuit breaker works like the one in your home's fuse box:

1. **Closed (normal):** calls go through.
2. **Open (tripped):** after several failures in a row, calls are blocked for a while, giving the failing system time to recover.
3. **Half-open (testing):** after the wait, one test call is allowed. If it succeeds, the breaker closes again. If it fails, it stays open.

**Compensation and rollback.** The hardest problem: the agent did steps 1–3 successfully, then failed at step 4, and the whole task must be abandoned. What about the changes from steps 1–3? If it created three cloud servers before failing, those should be cleaned up, not left running (and costing money). This means designing a **compensating action** (an "undo") for each action, and running them in the right order when things fail.

**Detecting quiet failures.** Normal software fails loudly. Agents can fail **quietly**: they keep working, every individual action succeeds, but they're drifting away from the actual goal. To catch this, check whether the agent is making **real progress toward the goal**, not just whether each step returned "success." Examples: a step limit, a "progress check" step, or alerts when a task takes far longer than usual.

---

## 6. AI Disaster Recovery

> **In short:** Prepare for a bad model, an attack, slow quality loss, and lost memory before they happen.

Traditional disaster recovery (DR) is about getting back online after infrastructure failures: the data center goes down, you switch to a backup. AI disaster recovery includes that, **plus** AI-specific disasters:

**Model rollback.** A new model or fine-tuned version starts giving bad, unsafe, or very different answers. You need to switch back fast. That means keeping the previous version ready to serve, having a simple way to switch versions, and monitoring that spots the problem quickly. For hosted API models this is usually easy (change the model name you call). For self-hosted models it's harder, because the weights and serving infrastructure are tied together (Week 13).

**Prompt injection recovery.** A prompt injection is when malicious text inside data the agent reads contains instructions that change its behavior. It's similar to SQL injection, but in plain language. (Week 12 covers this in depth.) If it happens, you need to:

1. **Detect** it (monitor for unusual agent behavior),
2. **Contain** it (block affected sessions or tools),
3. **Investigate** (what did the agent do?),
4. **Fix** (add defenses against that technique).

Write this plan **before** it happens. Making it up during an attack is slow and messy.

**Slow quality decline.** Sometimes nothing breaks suddenly, and quality just slowly drifts down. Causes include changing user requests, external systems changing, or the provider updating the underlying model. Catching it needs continuous evaluation against quality benchmarks (Week 10). Fixing it means first finding where the problem is:

| Where the problem is | Example | Fix |
|---|---|---|
| Agent reasoning | Prompt no longer fits a new model version | Update the prompt or pin the model version |
| Tools | An external API changed its response format | Update the tool |
| Task mix | Users now ask for things the agent wasn't designed for | Redesign scope or add new capabilities |

**Agent memory backups.** If an agent has built up weeks of knowledge about customers or systems, losing it is a real setback. Back up memory stores with snapshots, replication, and point-in-time recovery, designed in from the start.

**Reputation recovery.** When an AI system fails **publicly**, for example by producing harmful content, making a costly mistake, or leaking sensitive information, fixing the technical issue isn't enough. You also need prepared communication plans, documentation of the safeguards that were in place, a clear plain-language explanation of what went wrong, and proof of what's changed. Organizations that plan this in advance recover faster and are believed more.

---

## 7. High Availability

> **In short:** Have a second option for the model, the data, and the tools, so one failure doesn't stop everything.

High availability (HA) means the system stays up even when individual parts fail. The usual web-service HA practices still apply: multiple copies behind a load balancer, automatic failover, and no single point of failure. Agents add some special challenges.

**Model provider availability.** If you use just one provider, **their uptime is your maximum uptime**. When they go down, every agent goes down. Options:

- redundancy **within** a provider (multiple regions or accounts),
- redundancy **across** providers (fail over from Provider A to Provider B).

Cross-provider failover is harder than it sounds. APIs differ, capabilities differ, and a prompt tuned for one model may work less well on another. Test your prompts on the backup model in advance, and accept that quality may dip a little during failover.

**State availability.** If the server running an agent crashes mid-task, the session must be recoverable. Store state in a durable, highly available store (not just memory), let another server pick up the session, and make sure the pickup doesn't **repeat** actions already done (idempotency again).

**Tool availability.** Even if the agent itself is healthy, a down tool can block tasks. Sort tools into two groups:

- **Critical path:** the task can't complete without it, so queue the task and retry later, or tell the user clearly.
- **Enhancement:** nice to have, so skip it and continue with reduced quality.

**Multiple regions.** Hosting in several regions protects against a whole region failing. For agents, also check tool locations. A database in one region may be unreachable, or too slow, from another.

**Partial availability.** The real test of an HA design is how it handles **partial** failure. If memory is down, can the agent still work without it? If one of five monitoring sources is down, can it continue with four? If the model returns one error, does it retry or give up? Clear, designed answers to these questions are what keep a system **mostly working** instead of **completely failing** when one piece has a problem.

---

## 8. AI Architecture Reviews

> **In short:** Before launch, walk through a checklist of safety, failures, privacy, cost, and monitoring.

An **AI architecture review** is a structured check of an AI system's design before (or during) production. It's like a normal software architecture review, with extra AI-specific questions. Here's a checklist you can actually use:

**Safety and boundaries** (the most important part)
- Are the agent's limits clearly defined **and enforced**?
- Does it have tools or access it doesn't need?
- Could two harmless tools be **combined** into something harmful? (For example, "read customer database" plus "send email" could leak data.)
- Are human approvals in the right places?
- Could a clever prompt talk the agent past its limits?

**Failure modes**
- Infrastructure failures: servers, networks, providers.
- **Cognitive** failures: wrong reasoning, loops, irreversible mistakes, harmful output.

**Data flow and privacy**
- What user data can the agent see?
- What gets sent to the model provider, and is that allowed?
- Do logs capture sensitive data they shouldn't?
- Could the output reveal data the user shouldn't see?

**Performance and cost**
- Realistic model usage per session and total cost at target scale.
- How sensitive is cost to changes in usage?
- Where are the latency bottlenecks in the tool-call chain?

**Observability**
- Can you tell when the agent is misbehaving?
- Can you explain **why** it made a particular decision from the logs?
- Can you replay a problem session?
- Will you notice slow quality decline?

**Organizational standards**
- Does it follow company policies on data, security, change management, and acceptable AI use?
- Has it been checked for bias and fairness where that matters?
- Have legal and compliance reviews been done? (Week 12 covers governance and compliance.)

---

## 9. Capstone Project

> **In short:** Build one focused project from start to finish, with clear goals you can measure.

A capstone project is where you bring all of this together and **build** something real. It turns "I've read about it" into "I've done it."

Why it's valuable:

- It shows which ideas you truly understand and which you only half-understand.
- It forces real design decisions with real trade-offs.
- It produces something concrete to show employers and colleagues.
- It builds the confidence that comes from actually building something complex.

**Choose the right scope.** Too small and it doesn't exercise enough. Too big and nothing gets done well. Aim for something that touches agent design, infrastructure, reliability, and safety, but is focused enough to do properly.

**An example capstone:** a DevOps agent that handles **one specific class** of production problem, such as "a pod is crash-looping in Kubernetes." It would include:

- a clear goal boundary (diagnose and suggest, restart only with approval),
- a small set of well-designed tools (read pod logs, describe pod, restart deployment),
- a human approval step before any restart,
- logging of every decision and action,
- failure handling (what if the logs are unavailable?),
- a test set of realistic crash scenarios.

**Write documentation as part of the project.** Explain your design decisions and why, the alternatives you rejected, the known limitations, and how to run and operate it. Writing this down often reveals gaps in your thinking that coding didn't.

**Set success criteria before you start.** Not "the agent works," but measurable targets such as:

- handles 80% of the test scenarios without human help,
- recovers to a healthy state within 2 minutes of a simulated failure,
- costs less than $0.10 per session,
- **always** asks for approval before high-risk actions.

---

## 10. Portfolio Preparation

> **In short:** Show real projects, explain your choices, and write a good README.

A portfolio shows what you've built, what you know, and what you can do. (Week 5 covered career planning more broadly. Here we focus on presenting AI and agent work.)

**Show, don't claim.** Anyone can write "experience with LLM systems" on a resume. Strong candidates show real GitHub repos, design docs, write-ups of the problems they solved and trade-offs they made, and ideally a live demo.

**Write for two audiences.**

| Technical reviewers want to know… | Non-technical reviewers want to know… |
|---|---|
| Why this memory design and not another? | What does this agent do? |
| How are tool failures handled? | What problem does it solve? |
| How are safety limits enforced? | What makes it production-ready, not just a demo? |
| What's the code and test quality like? | What would it take to use it in a real company? |

**The README matters enormously.** It's the first (and often only) thing people read. A good README covers:

```markdown
# Crash-Loop Fixer Agent
## What it does         (two sentences)
## Why it's interesting (the hard problem it solves)
## Architecture         (a simple diagram)
## Key design decisions (and the alternatives you rejected)
## Safety boundaries    (what it can and can't do)
## How to run it
## Results              (your success criteria and how it did)
## What I'd do next     (known limitations)
```

Many great projects get ignored because their README is one line long.

**Show your reasoning.** The most impressive projects walk through the journey: the problem, the options considered, the trade-offs, what worked, what didn't, and what you learned. A slightly rough project with thoughtful design notes often impresses more than a polished one with no explanation.

**Write beyond code.** Blog posts or articles, such as "memory trade-offs for conversational agents" or "comparing multi-agent coordination patterns," show you can think and communicate clearly, which matters a lot for senior roles.

**Mix breadth and depth.** A balanced AI engineering portfolio might include:

- an **infrastructure** project (deploying and scaling LLM systems),
- an **agent** project (a well-designed agent with careful safety boundaries),
- an **evaluation** project (tools to measure AI quality),
- an **exploration** project (digging into one hard problem, such as memory or multi-agent coordination).

**Keep it current.** AI moves fast, and techniques from 18 months ago may be outdated. Update old projects, or add an honest note: "built when X was standard, today I'd use Y." That shows awareness and growth.

**Tell a story.** Connect your projects into a clear professional story. Perhaps it's "reliability engineering for AI systems," or "from DevOps to AI-powered operations," or "safety and governance for enterprise AI." A clear story makes your portfolio memorable.

---

## Putting It All Together

| Area | Key question | Key techniques |
|---|---|---|
| **Design** | What exactly should this agent do and not do? | Goal boundary, tool inventory, human-in-the-loop, feedback loop |
| **Deployment** | How do we release it safely? | Environment parity, canary with human review, versioned prompts |
| **Scalability** | Will it work at 100× the users? | Shared state store, context management, parallel tools, cost math |
| **Reliability** | Does it consistently do the right thing? | Clear success criteria, narrow prompts, repeated tests, graceful degradation |
| **Fault tolerance** | What happens when a part breaks mid-task? | Checkpoints, idempotency, circuit breakers, compensation |
| **Disaster recovery** | How do we recover from big failures? | Model rollback, injection response plan, memory backups |
| **High availability** | Does it stay up when dependencies don't? | Multi-provider failover, critical vs. enhancement tools |
| **Architecture review** | Did we miss anything? | Safety, failure modes, privacy, cost, observability checklist |

The thread through all of this is **readiness**. Getting an agent to work is becoming easy. What separates production systems from impressive demos is the engineering discipline around them. The capstone and portfolio are how you **prove** you have that discipline.

Next, in **AIOps & AI-Assisted DevOps**, we'll point these skills at our own daily work: using AI to group alerts, investigate incidents, and review changes, safely.
