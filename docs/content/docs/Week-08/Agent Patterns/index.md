---
title: "Agent Patterns"
description: "Implement proven agentic architectures including ReAct, Planner-Executor, Router, and reflection loops for reliable task completion."
weight: 71
toc: true
---

## The Big Picture First

The previous page explained what an agent is and how its loop works. This page covers **agent patterns**: proven, reusable ways to structure agents.

Think of patterns like recipes. You *could* invent every dish from scratch, but most cooks start from known recipes ("stir-fry," "roast," "soup") and adapt them. Agent patterns work the same way. When you face a new problem, you can ask: *"Is this a router problem? A planner/executor problem? Does it need a human in the loop?"*

The patterns on this page fall into three groups:

| Group | Patterns | Question they answer |
|---|---|---|
| **How one agent thinks** | ReAct, Planner, Executor, Reflection | How should the agent work through a task? |
| **How several agents work together** | Router, Supervisor, Debate, Swarm, Hierarchical | How should work be split and coordinated? |
| **When and how agents run safely** | Human-in-the-loop, Event-driven | When should humans step in, and what triggers the agent? |

You can (and often will) **combine** patterns. For example, you might use a router in front of a supervisor whose workers use ReAct and need human approval for risky actions.

---

## 1. ReAct Pattern

**ReAct** is one of the most foundational agent patterns. The name combines **Re**asoning and **Act**ing. Instead of only thinking (with no actions) or only acting (with no thinking), the agent **alternates** between the two in a tight loop:

1. **Reason:** write a short thought about what to do next.
2. **Act:** take one action, such as calling a tool.
3. **Observe:** read the result.
4. **Repeat:** use the observation in the next thought.

Here's what a ReAct trace looks like:

```text
Question: Is it a good day for a picnic in Paris?

Thought:  I need the current weather in Paris.
Action:   get_weather(city="Paris")
Observation: Light rain, 14°C, clearing after 3pm.

Thought:  It's raining now but clears later. An afternoon picnic might work.
          I'll check the hourly forecast to be sure.
Action:   get_hourly_forecast(city="Paris")
Observation: 3pm–7pm: dry, 17°C.

Thought:  I have enough to answer.
Answer:   Not this morning, since it's raining. But from 3pm it should be dry
          and around 17°C, so a late-afternoon picnic looks good.
```

Why does it work so well? It mirrors how a thoughtful person tackles something unfamiliar: think a little, try something, see what happens, adjust. This makes ReAct agents more reliable than earlier designs that either planned everything upfront with no feedback, or acted with no explicit reasoning.

ReAct is easy to understand and works well, so it became a **default starting point**. Many other patterns are variations built on this same reason-then-act loop.

---

## 2. Planner Pattern

The **Planner pattern** fixes a weakness of pure step-by-step approaches like ReAct. If an agent only ever thinks about the **next** step, it can wander, backtrack, or miss that one step depends on another.

In the Planner pattern, the agent (or a dedicated planning component) first writes a **complete plan** before doing anything:

```text
Goal: "Write a summary of last month's customer complaints, grouped by theme."

Plan:
  1. Fetch all complaint tickets from last month.
  2. Group them by theme (billing, shipping, product quality, other).
  3. Count tickets in each group, and pick 2 representative examples each.
  4. Write the summary.
```

It's like writing a shopping list at home, organized by aisle, instead of wandering the supermarket grabbing whatever catches your eye and doubling back for things you forgot.

Upfront planning helps the agent see the overall shape of the task early: what depends on what, and what can happen independently. But a good plan isn't rigid. It's usually **revised** as the agent learns new things during execution. The plan gives direction without becoming a cage.

---

## 3. Executor Pattern

The **Executor pattern** is the natural partner of the Planner. They're so often used together that people usually talk about **planner/executor** as one pattern:

- The **Planner** decides **what** to do and in what order.
- The **Executor** **carries out** each step.

This mirrors a human team: a project manager lays out the plan, and team members do the hands-on work. In an agent system, the planner produces the step list, and an executor (sometimes a different, more specialized agent, or several of them) takes each step, calls the needed tools, and returns the result.

```text
Planner ──► [Step 1, Step 2, Step 3, Step 4]
                 │
                 ▼
          Executor runs Step 1 ──► result
          Executor runs Step 2 ──► result
          ...
                 │
                 ▼
     (Planner may revise the remaining steps based on results)
```

Benefits of separating them:

- **The planner** can focus on strategy ("what needs to happen?") without getting lost in details.
- **The executor** can focus on doing one well-defined step reliably, without holding the whole plan in its head.
- **Debugging is easier:** you can ask "was the plan bad, or was a step done badly?"
- **Cost can be lower:** some teams use a powerful model for planning and a cheaper, faster model for the simpler execution steps.

---

## 4. Router Pattern

Not every request should be handled the same way. The **Router pattern** puts a "router" at the front that looks at each incoming request and sends it to the **right path**: a specific tool, a specialized agent, or a particular model.

Think of a receptionist in a large office building who greets visitors and directs each one to the right department, instead of making everyone queue at one desk.

Here's an example. A customer support system receives three very different questions:

```text
                        ┌──► "What are your opening hours?"
                        │      → Fast, cheap model answers from FAQ
                        │
Incoming ──► ROUTER ────┼──► "My router keeps dropping Wi-Fi"
question                │      → Technical troubleshooting agent (diagnostic tools)
                        │
                        └──► "I was charged twice this month"
                               → Billing agent (access to payment records, stricter rules)
```

The router itself is often a small, fast model call or classifier that returns a category, such as `"faq"`, `"technical"`, or `"billing"`.

Why it's valuable:

- **Cost and speed:** simple questions don't need the most powerful (and expensive) path.
- **Quality:** a specialized billing agent handles billing disputes better than a generic catch-all agent.
- **Safety:** only the billing path gets access to sensitive payment tools.

---

## 5. Supervisor Pattern

The **Supervisor pattern** organizes multiple agents like a **manager and a team**. The supervisor doesn't necessarily do the hands-on work. It coordinates, delegates, and checks.

How it works:

1. The supervisor receives the overall goal.
2. It breaks the goal into pieces and **delegates** them to specialist **worker** agents.
3. It monitors the results. It may pass one worker's output to another, or send work back to be redone.
4. It assembles everything into the final result.

```text
                 SUPERVISOR
           (plans, delegates, checks)
           /          |           \
   Researcher      Coder       Tester
```

(On the next page you'll see this idea in frameworks: for example, CrewAI's "crew" with a manager, and LangGraph's supervisor examples. Here we're looking at the general pattern, independent of any framework.)

This works well when a task splits cleanly into distinct specialties. One coordinating "brain" tends to give more coherent results than either a single generalist doing everything or a loose group of agents with nobody in charge.

**The trade-off:** the supervisor becomes a critical point. If it delegates badly or combines results poorly, the final output suffers, even if every worker did its own piece perfectly.

---

## 6. Reflection Pattern

You met reflection as a general idea on the previous page. The **Reflection pattern** turns it into a specific, reusable design: a dedicated **self-review step** after the agent produces something.

After producing work (an answer, code, a plan, a draft), the agent, or a separate **critic** component, reviews it against the original goal, looking for mistakes, gaps, and improvements before calling it finished.

```text
Generate draft ──► Critique ──► Revise ──► (critique again?) ──► Final
```

A simple example:

```text
Draft:     "def average(nums): return sum(nums) / len(nums)"
Critique:  This crashes with ZeroDivisionError if nums is empty.
Revised:   "def average(nums): return sum(nums) / len(nums) if nums else 0.0"
```

It's like the difference between firing off an email immediately and rereading it once before sending. On the reread, you catch the typo, the unclear sentence, or the wrong tone.

The Reflection pattern often noticeably improves quality, especially for writing and coding. The critique is most useful when it has something concrete to check against, such as test results, a style guide, or the original requirements.

---

## 7. Debate Pattern

The **Debate pattern** extends reflection to **multiple agents**. Instead of one agent reviewing its own work, two or more agents argue different positions, aiming to reach a better answer than any single agent would alone.

How it works:

1. Agent A proposes an answer or argues for one approach.
2. Agent B challenges it, pokes holes, or proposes alternatives.
3. They go back and forth for a few rounds.
4. The debate ends either after a set number of rounds, or when a **judge** (a third agent or a human) reviews the exchange and picks the strongest answer.

```text
Question: "Should we migrate our database to a managed cloud service?"

Advocate:  Yes. It removes backup and patching work and scales automatically.
Skeptic:   Cost will rise roughly 40% at our data volume, and we lose some
           tuning control. Our current setup is stable.
Advocate:  The ops time saved is about 2 engineer-days a month, which outweighs
           the cost increase.
Skeptic:   Only if migration risk is low. We have 3 legacy apps using
           unsupported features.
Judge:     Recommend migrating, but only after auditing the 3 legacy apps first.
```

Why it helps: a single agent can settle too quickly on an answer that **sounds** reasonable but has blind spots, because nothing forced it to consider counter-arguments. A structured back-and-forth surfaces those weaknesses, much like peer review or a good team discussion.

**Cost to keep in mind:** debates use several model calls per round, so save them for decisions where quality really matters.

---

## 8. Human-in-the-Loop

**Human-in-the-loop (HITL)** means deliberately building a real person into the agent's process at specific points, instead of letting the agent run entirely on its own.

Fully autonomous agents carry real risk, especially for actions that are irreversible, high-stakes, or hard to define correctly in advance (the risky actions from the "Acting" section on the previous page). HITL adds **checkpoints** where the agent pauses and waits for human review or approval.

Here's an example. An agent may search the web and **draft** an email on its own, but must pause for approval before **sending** it:

```text
Agent: I've drafted a reply to the customer offering a 20% refund.

       To: jordan@example.com
       Subject: About your recent order
       ...

       [Approve and send]   [Edit]   [Cancel]
```

Common forms of HITL:

| Form | When it's used | Example |
|---|---|---|
| **Approval before risky actions** | Irreversible or costly steps | Sending emails, making payments, deleting data |
| **Periodic check-ins** | Long, multi-step tasks | "Here's my progress after step 5. Should I continue?" |
| **Human makes the judgment call** | Decisions the agent isn't suited to make | The agent gathers the facts of a billing dispute and drafts a resolution. An authorized person decides whether to refund. |

HITL is a deliberate **trade-off**: you give up some speed and autonomy in exchange for safety, oversight, and trust. It matters most where mistakes would be costly or hard to undo.

---

## 9. Swarm Agents

The **Swarm pattern** is much more **decentralized** than the supervisor pattern. Instead of one central brain directing everything, many agents interact more freely, and useful overall behavior **emerges** from those interactions.

The name comes from nature: a flock of birds or an ant colony shows impressive coordinated behavior, even though no single bird or ant is in charge. Each follows simple local rules and reacts to its neighbors.

In AI systems, a swarm usually means many agents that can **hand tasks to each other directly**, without asking a central supervisor each time.

```text
Supervisor style:            Swarm style:
     Boss                    A ⇄ B
   /  |  \                   ⇅   ⇅
  A   B   C                  C ⇄ D
(all go through the boss)   (agents hand off to each other directly)
```

| Pros | Cons |
|---|---|
| Flexible and adaptable | Harder to predict and control |
| No single bottleneck or point of failure | Harder to debug: no central place to look |

Because of these trade-offs, swarm-style designs are used **selectively**, where flexibility and resilience really matter, not as the everyday default.

**A note on naming:** "swarm" is used loosely in AI. OpenAI's experimental **Swarm** project was mainly about agents **handing off** tasks to each other, not true nature-style emergent behavior. It has since been replaced by the **OpenAI Agents SDK** (covered on the next page), which kept the "handoffs" idea.

---

## 10. Hierarchical Agents

The **Hierarchical pattern** organizes agents into **layers**, like a company org chart. It's the supervisor pattern stacked several levels deep:

```text
                      Top-level agent
                   ("Launch the new product")
               /              |               \
      Marketing lead     Engineering lead     Support lead
       /       \           /        \            /      \
   Copywriter  Ads     Backend   Frontend     Docs    FAQ bot
```

- The **top** agent owns the broad goal.
- **Mid-level** supervisors each own a major area.
- **Workers** at the bottom handle narrow, specific tasks.

Why layers? With one flat supervisor managing dozens of workers directly, the supervisor gets overwhelmed. With layers, each agent only has to reason about **its own** piece. A mid-level supervisor tracks its own area and its few workers, not the entire system.

**The trade-off** is the same as in real organizations: information has to pass through more layers. That adds delay, and more chances for something to get lost or distorted along the way, like a game of telephone.

---

## 11. Event-Driven Agents

Most agents run when someone asks them something. An **event-driven agent** works differently: it **waits and watches**, and springs into action automatically when a specific **event** happens.

Compare:

- A support chatbot **waits for a customer to type** a question.
- A monitoring agent **watches** your systems in the background and starts investigating the moment it sees an error spike, without anyone asking.

Events can come from many sources:

- A new email arrives.
- A file is uploaded to a shared folder.
- A value in a database changes.
- A scheduled time is reached (for example, every day at 8am).
- Another system sends a notification (a webhook), such as "payment failed."

```text
Event: "payment_failed" for order 8812
   │
   ▼
Agent wakes up ──► checks payment logs ──► finds an expired card
   │
   ▼
Drafts a friendly "please update your card" email ──► queues it for human approval
```

This pattern is great for **monitoring** and **reacting quickly** to unpredictable events. It's a poor fit for tasks that naturally start with a person asking.

Design considerations:

- **Detect events reliably** and interpret them correctly.
- **Filter carefully**, so the agent doesn't fire on every tiny or irrelevant event, creating noise, cost, and unwanted actions.
- **Avoid duplicate work**: if the same event arrives twice, the agent shouldn't act twice.

---

## 12. Agentic Workflows vs Agents

Before choosing any pattern, ask one question: **who decides the next step, your code or the model?**

- In an **agentic workflow**, you write the path in code, and the model does the work inside certain steps.
- In an **agent**, the model chooses the path itself.

```text
Workflow:  classify ──► look up order ──► write reply ──► check tone ──► send
           (always the same path)

Agent:     goal: "sort out this customer's problem"
           (the model chooses which tools to use, and in what order)
```

| | Agentic workflow | Agent |
|---|---|---|
| **Path** | Fixed in code | Chosen by the model |
| **Cost and speed** | Predictable | Varies |
| **Testing** | Easier: test each step | Harder: every run can differ |
| **Best for** | Known, repeated processes | Open-ended tasks |

Five workflow shapes cover most needs:

| Shape | How it works | Example |
|---|---|---|
| **Prompt chaining** | Each step feeds the next | Outline, then draft, then edit |
| **Routing** | Classify, then send to the right path | Billing or technical support |
| **Parallelization** | Run steps at the same time, or several times and vote | Check a document for five different risks |
| **Orchestrator and workers** | One model splits the job, others do the parts | Update many files in a codebase |
| **Evaluator and optimizer** | One writes, one reviews, and they repeat | Improving a translation |

**Use a workflow when you can draw the steps in advance. Use an agent when you can't.** Many good products are a workflow with one small agent inside a single step.

---

## Putting It All Together

| Pattern | Core idea | Use when… |
|---|---|---|
| **ReAct** | Think, act, observe, repeat | The default starting point for most single agents |
| **Planner** | Make a full plan first | Multi-step tasks with dependencies |
| **Executor** | Separate doing from planning | Pair with Planner for clean, debuggable workflows |
| **Router** | Send each request down the right path | Requests vary a lot in type or difficulty |
| **Supervisor** | A manager delegates to specialists | The task splits into clear specialties |
| **Reflection** | Review and revise your own work | Quality matters (writing, code) |
| **Debate** | Agents argue, and a judge decides | Important decisions with real trade-offs |
| **Human-in-the-loop** | A person approves key steps | Risky, irreversible, or judgment-heavy actions |
| **Swarm** | Agents hand off directly, no central boss | Flexibility and resilience matter most |
| **Hierarchical** | Layers of supervisors | Very large, complex tasks |
| **Event-driven** | Triggered by events, not requests | Monitoring and fast reactions |
| **Agentic workflow** | Your code fixes the path, and the model fills in the steps | You can draw the steps in advance |

The key idea: **pick the simplest pattern that solves your problem, then combine patterns as needed.** Most real systems start with ReAct plus human-in-the-loop, and add routers or supervisors only when the task truly calls for it.

Next, in **Agent Frameworks**, we'll look at the libraries that implement these patterns for you, such as LangGraph, CrewAI, the OpenAI Agents SDK, and others, and how to choose between them.
