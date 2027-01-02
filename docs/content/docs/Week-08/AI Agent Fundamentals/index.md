---
title: "AI Agent Fundamentals"
description: "Learn how autonomous AI agents combine perception, reasoning loops, planning, and action execution to accomplish multi-step goals."
weight: 70
toc: true
---

## The Big Picture First

So far in this course, the AI has mostly **answered**. In Week 6 you called LLM APIs and wrote prompts. In Week 7 you used RAG to give the model the right documents before it answers. In both cases, the flow is: question in, answer out, done.

Week 8 introduces **agents**: AI systems that don't just answer, but **take actions** to reach a goal.

Here's an everyday analogy:

- A **chatbot** is like asking a knowledgeable friend a question over the phone. They answer from what they know, and that's it.
- An **agent** is like asking a capable assistant to **get something done**. They might look things up, make a few calls, check a calendar, notice something's wrong, try another way, and come back when the job is finished.

Week 8 has four pages:

1. **AI Agent Fundamentals** (this page): what an agent is and how it works inside.
2. **Agent Patterns**: proven designs for organizing agents (ReAct, planner/executor, router, supervisor, and more).
3. **Agent Frameworks**: the libraries people use to build agents (LangGraph, CrewAI, OpenAI Agents SDK, and others).
4. **Building an AI Agent Step by Step**: you write one yourself, in plain Python and then with LangGraph.

---

## 1. What is an AI Agent

An **AI agent** is an AI system that can **take actions on its own to accomplish a goal**, instead of just generating one response to one question. "On its own" is the key part: the system decides what to do next, instead of a human telling it every step.

Here's a concrete example. You ask: *"What's the weather going to be like tomorrow?"*

- A **basic chatbot** can only answer from its training data. Weather changes every day, so it can't give a reliable answer.
- An **agent** realizes it doesn't know the current forecast, **decides** to use a weather tool, calls a live weather service, reads the result, and answers with real, current information.

What makes something an agent instead of a chatbot:

| Ingredient | Meaning | Example |
|---|---|---|
| **Takes actions** | It **does** things, not just writes text | Searches, calculates, calls software |
| **Uses tools** | Has capabilities beyond its built-in knowledge | Calculator, search engine, code runner, company database |
| **Makes decisions** | Chooses which steps to take and in what order | Decides to check the calendar **before** the weather |

"Agent" isn't a precise term with one agreed definition. People use it for simple systems with one or two tools, and also for sophisticated systems that plan long projects, remember things for months, and work with other agents. The common thread is **an AI that takes real actions toward a goal**.

---

## 2. AI Agent Architecture

What's inside an agent? At the center is a **language model**, the "brain" that understands the goal, decides what to do, and interprets results. But a model alone can only produce text. It needs supporting parts around it:

```text
                ┌──────────────────────────────┐
                │   ORCHESTRATION / CONTROL     │
                │  (runs the loop, decides when │
                │   to call model vs. tools)    │
                └──────────────┬───────────────┘
                               │
     ┌─────────────┐    ┌──────┴──────┐    ┌──────────────┐
     │   MEMORY    │◄──►│  LANGUAGE   │◄──►│    TOOLS     │
     │ (what's     │    │   MODEL     │    │ (search, run │
     │  happened)  │    │  ("brain")  │    │  code, email)│
     └─────────────┘    └─────────────┘    └──────┬───────┘
                                                  │
                                           ┌──────┴───────┐
                                           │ ENVIRONMENT  │
                                           │ (browser,    │
                                           │  files, APIs)│
                                           └──────────────┘
```

- **Tools layer:** the specific actions the agent is allowed to take, such as "search the web," "read a file," "run code," or "send an email." Each tool has a clear description so the model knows when and how to use it. (Week 9 covers tool calling in depth.)
- **Memory:** keeps track of what's happened so far in the task, and sometimes across tasks, so the agent doesn't lose track of its goal or repeat itself. (Week 9 covers memory in depth.)
- **Orchestration (control layer):** the "wiring" that runs everything. It decides when to call the model, when to run a tool, when to feed results back, and when the task is finished.
- **Environment:** the world the agent works in, such as a browser, a file system, a company's systems, or a sandboxed coding environment.

Together, these let an agent do what a plain model can't: get information beyond its training data, decide what to do, **do it**, see what happened, and use that to decide the next step.

---

## 3. Agent Loop

The **agent loop** is the repeating cycle an agent goes through while working. It's the heartbeat of every agent, and almost everything else on this page fits somewhere inside it.

```text
   ┌──► Observe (goal + what's happened so far)
   │        │
   │        ▼
   │     Decide (what to do next)
   │        │
   │        ▼
   │     Act (call a tool)
   │        │
   │        ▼
   └─── Observe the result
            │
   (repeat until the goal is done or a limit is hit)
```

The loop stops when the agent decides the goal is achieved, or when it hits a safety limit (like a maximum number of steps), so it can't loop forever.

Here's an example. You ask: *"How many days until my flight, and do I need a jacket at my destination?"*

| Step | Agent's thinking | Action | Result |
|---|---|---|---|
| 1 | "I need the flight date first." | `check_calendar("flight")` | Flight to Oslo on 24 March, which is 12 days away |
| 2 | "Now I need Oslo's weather around then." | `get_forecast("Oslo", "24 March")` | 2°C, windy |
| 3 | "I have everything I need." | Write the final answer | "Your flight is in 12 days. Pack a warm jacket, since Oslo will be around 2°C." |

A chatbot gets **one shot** to answer. An agent can gather information, act, observe, and adjust as many times as needed.

Here's how simple the core loop can be in code:

```python
def run_agent(goal, max_steps=10):
    history = [{"role": "user", "content": goal}]
    for step in range(max_steps):               # safety limit
        decision = llm.decide(history, tools=TOOLS)
        if decision.is_final_answer:
            return decision.text                # goal reached
        result = run_tool(decision.tool, decision.args)
        history.append(decision.as_message())   # what it decided
        history.append(tool_result(result))     # what happened
    return "Stopped: step limit reached."
```

Every agent framework on the third page is, underneath, a more powerful version of this loop.

---

## 4. Perception

**Perception** is how an agent takes in information about its situation. It's the agent's version of senses.

An agent perceives through:

- **The goal or instruction** from the user.
- **Tool results:** a search result, a file's contents, an API response.
- **The environment's current state:** the code in a repository, or what's on the web page it's looking at.

The important point: an agent's perception is **much narrower than a human's**. A person constantly soaks up background information, such as overheard conversations, the time of day, or the mood in the room. An agent knows **only** what's been explicitly given to it or what it explicitly fetched.

This has a very practical consequence for debugging:

> When an agent makes a poor decision, it's often because it **didn't have** some piece of information a human would naturally have, not because it **couldn't reason** about it.

For example, if a scheduling agent books a meeting at 9am for a colleague in another time zone, the fix might simply be giving it a tool that returns each person's time zone.

---

## 5. Reasoning

**Reasoning** is the agent thinking through a problem: working through the logic, weighing options, and drawing conclusions before deciding what to do. It connects what the agent perceived to what it does next.

For LLM-based agents, reasoning usually happens through the model writing out its thinking step by step before acting. This is called **chain of thought**. Models tend to make much better decisions when they work through the logic first, instead of jumping straight to an answer:

```text
Thought: The user asked if the API outage affected EU customers.
         The status page says the outage was in us-east-1 only.
         But EU customers might call services hosted in us-east-1.
         I should check which region the EU checkout service uses
         before answering.
```

(Many newer **reasoning models** do this kind of step-by-step thinking internally before they answer, but the idea is the same.)

Good reasoning involves:

- breaking a complex situation into smaller pieces,
- comparing possible next actions,
- noticing when something unexpected or contradictory happens, and figuring out why,
- connecting the goal, what's been learned, and what needs to happen next.

**Reasoning vs. planning:** reasoning is the moment-to-moment thinking about the **next** step. Planning is mapping out a **sequence** of steps ahead of time. That's next.

---

## 6. Planning

**Planning** is the agent thinking ahead and laying out the steps needed to reach its goal, instead of only ever deciding the single next action.

Compare two approaches:

| Reactive (no plan) | Planned |
|---|---|
| Decides only the next step each time | Sketches the full route first |
| May go back and forth, or forget a step until late | Sees what's needed and in what order |
| Like driving with no map, choosing each turn as it comes | Like planning a road trip's route and stops before leaving |

Planning helps an agent stay organized, avoid wasted actions, and notice **dependencies**. For example, it can see that the report can't be written until both data sources have been fetched.

But a good plan isn't a rigid script. If the agent learns something new partway through, it should **update the plan**. The best agents treat a plan as a flexible guide, not instructions to follow no matter what. That flexibility comes from **reflection**, covered shortly.

---

## 7. Acting

**Acting** is the step where thinking turns into **doing**: a tool actually gets called. A search runs, code executes, a file gets written, or an email gets sent. Until this step, everything was internal thinking. Acting has real effects outside the agent.

Two practical points:

- **Actions must be clearly defined.** Each tool has a specific format for its inputs and a clear description of what it does, so the model can use it correctly. A vague tool leads to vague, failing actions.
- **Actions have different levels of risk:**

  | Low risk (easy to undo, or no side effects) | High risk (hard or impossible to undo) |
  |---|---|
  | Searching the web | Sending an email |
  | Reading a file | Deleting a file |
  | Running a read-only database query | Making a purchase or payment |

Well-designed agents add extra safeguards for high-risk actions, often **requiring a human to confirm** first. A wrong sentence of text is a small problem. A wrong irreversible action can cause real harm.

---

## 8. Reflection

**Reflection** is the agent looking back at what it has done so far and asking: *Is this working? Does my plan still make sense? Am I actually done?*

Without reflection, agents fall into traps:

- repeating the same failed action again and again,
- following a plan that has clearly stopped working,
- declaring "done!" when the task isn't actually finished.

Reflection usually means the model explicitly asks itself questions like:

- Did that last action give the result I expected?
- Am I making real progress, or am I stuck?
- Does my plan need to change based on what I've learned?
- Have I **fully** achieved the goal?

```text
Reflection: I searched for "Q3 revenue" three times and got the same
            press release each time. Repeating the search won't help.
            I should query the finance database directly instead.
```

Some agents build in **dedicated reflection steps**, pausing after a few actions to review progress. This makes them noticeably more reliable on long, complex tasks. (The next page covers this as the **Reflection pattern**.)

---

## 9. Memory

**Memory** is the agent's ability to keep and use information over time. There are two broad kinds:

| Kind | What it holds | Example |
|---|---|---|
| **Short-term (working) memory** | Everything about the **current** task: the goal, actions taken, results | "I already checked the logs, and they showed a timeout." |
| **Long-term memory** | Information kept **across** separate sessions | "This user prefers short answers." |

Without short-term memory, an agent forgets what it was doing halfway through a task. Long-term memory lets it remember useful things between conversations.

Long-term memory is often built with the same **vector database and semantic search** techniques you learned for RAG in Week 7. The agent searches its own history and pulls back just the relevant pieces, instead of carrying everything around.

Getting the amount right is a balancing act:

- **Too little** memory → forgetful, repetitive agents.
- **Too much** memory crammed into the prompt → context window limits, higher token costs (Week 6), and important details buried in noise.

Week 9 covers memory systems in much more depth.

---

## 10. Environment

The **environment** is the world the agent works in: what it can perceive and what it can act on.

| Agent type | Its environment |
|---|---|
| Coding agent | A code repository and a terminal: read files, write code, run commands |
| Web-browsing agent | A real browser: click links, fill in forms, read pages |
| Customer service agent | The support ticket system and knowledge base |
| Research agent | The open internet, through search and page-reading tools |

The environment matters enormously, because **an agent can only be as capable as its environment allows**. A coding agent that can **run and test** its code can check its own work. One that can't must rely on reasoning alone, which is a big handicap.

At the same time, environments should be **sandboxed** or restricted where needed, so mistakes can't cause damage beyond the task. For example, a coding agent might work in a container (Week 1) with no access to production systems.

---

## 11. Agent Lifecycle

The **agent loop** is one cycle of observe → decide → act. The **agent lifecycle** zooms out to show a whole task, from start to finish:

1. **Initialization.** The agent receives its goal, plus its context, tools, and environment access.
2. **Working phase.** The agent loop runs again and again (perceive, reason, plan, act, reflect), building up memory as it goes.
3. **Termination.** The task ends for one of several reasons:
   - ✅ The agent decides the goal is achieved.
   - ⏱️ It hits a limit (maximum steps, time, or budget).
   - ❌ It hits an error it can't recover from.
   - 🧑 A human stops it, to correct course or because it's done enough.
4. **Wrap-up.** The agent summarizes what it did, presents results, and may save useful information to long-term memory.

The key lesson: **design for things going wrong, not just the happy path.** Always set limits (steps, time, cost) and clear "done" criteria, so a confused agent can't run forever or quietly burn money.

---

## 12. Single Agent Systems

A **single agent system** has one agent handling a task from start to finish, using its own reasoning, tools, and memory, without other agents.

This is the **simplest and most common** design, and it's enough for far more than people expect. One well-equipped agent can answer research questions with web search, write and debug code, or run a structured multi-step workflow.

Why start here?

- **One "brain"** making all decisions.
- **One stream** of reasoning and memory to follow.
- **Much easier to debug:** when something goes wrong, there's one place to look.

For many real applications, a well-designed single agent with good tools is all you need.

---

## 13. Multi-Agent Systems

A **multi-agent system** has several agents working together, each with its own role, focus, and tools, to reach a bigger goal.

The idea mirrors how people organize big projects: we don't expect one person to be an expert at everything, so we build a team of specialists.

A common setup is a **manager (coordinator) agent** that breaks the goal into sub-tasks and hands them to specialists:

```text
                Manager agent: "Write a market report on electric bikes"
               /                    |                         \
   Research agent           Writing agent              Fact-check agent
  (finds data and sources)  (drafts the report)        (verifies every claim)
```

Other designs have agents work as **peers**: talking directly, debating approaches, or reviewing each other's work. (The next page covers these patterns in detail.)

| Benefits | Costs |
|---|---|
| **Specialization:** focused agents often do better work | **Coordination problems:** agents can misunderstand each other or work at cross purposes |
| **Parallel work:** sub-tasks can run at the same time | **Higher cost:** many more model calls |
| | **Harder debugging:** no single, clear stream of reasoning to follow |

**Rule of thumb:** start with a single agent. Move to multiple agents only when the task truly benefits from specialization or parallel work. Multi-agent shouldn't be the default.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Agent** | An AI that takes actions toward a goal, not just answers |
| **Architecture** | Model (brain) + tools + memory + orchestration + environment |
| **Agent loop** | Observe → decide → act → observe the result, repeated |
| **Perception** | The agent knows only what it's given or fetches |
| **Reasoning** | Step-by-step thinking before acting |
| **Planning** | Mapping steps ahead, staying flexible |
| **Acting** | Real effects, so protect high-risk actions |
| **Reflection** | "Is this working? Am I really done?" |
| **Memory** | Short-term for the task, long-term across sessions |
| **Environment** | What the agent can see and touch, sandboxed where needed |
| **Lifecycle** | Start → loop → stop (with limits) → wrap up |
| **Single vs. multi-agent** | Start simple, and add agents only when it truly helps |

Next, in **Agent Patterns**, we'll look at proven, reusable ways to structure agents, such as ReAct, planner/executor, router, supervisor, and human-in-the-loop, so you don't have to invent every design from scratch.
