---
title: "Agent Patterns"
description: "Implement proven agentic architectures including ReAct, Planner-Executor, Router, and reflection loops for reliable task completion."
weight: 71
toc: true
---


## 1. ReAct Pattern

ReAct is one of the most foundational and widely used patterns in the agent world. Its name combines two words: "Reasoning" and "Acting." The core idea is simple once you see it. An agent could either think through a problem purely in its head with no real-world actions, or take actions with no real thinking behind them. ReAct has the agent alternate between the two, over and over, in a tight back-and-forth loop.

Here is what this looks like in practice:

1. **Reason.** The agent writes out a short piece of reasoning, thinking out loud about what it currently understands and what to do next. For example: "I need to find out the current weather in Paris before I can answer this question."
2. **Act.** Based on that reasoning, it takes a single action, like calling a weather-lookup tool.
3. **Observe.** It observes the result of that action, which is the actual weather data that comes back.
4. **Repeat.** The observation feeds into the next round of reasoning ("Okay, it's currently raining in Paris, so now I should check..."), and the cycle repeats.

Why does this alternating structure work so well? It closely mirrors how a thoughtful human works through an unfamiliar problem. You don't typically plan every step in advance with no regard for what you'll discover along the way. Instead, you think a little, act a little, see what happens, and adjust your thinking based on what you just learned. This makes ReAct agents noticeably more reliable and less prone to going down wrong paths than earlier, simpler designs. Those designs either tried to plan everything in one shot upfront, or took actions with no explicit reasoning behind them. Because the pattern works well and is easy to understand, ReAct became a foundational default. Many other, more advanced patterns are variations or extensions built on this same reason-then-act loop.

---

## 2. Planner Pattern

The Planner pattern addresses a limitation that can show up in a purely step-by-step approach like ReAct. Thinking only about the very next step, with no broader view of the whole task, can lead an agent to work inefficiently, backtrack unnecessarily, or miss dependencies between different parts of a larger task.

In the Planner pattern, before diving into execution, the agent (or a dedicated planning component) first produces a fuller plan. This is an explicit, ordered breakdown of the major steps it believes are needed to accomplish the overall goal. It is thought through upfront, before any of those steps are carried out. Picture the difference between wandering into a grocery store with no list and grabbing whatever catches your eye in each aisle, versus writing your shopping list at home first, organized by section. With the list, you know what you need and can move through the store efficiently without doubling back for something you forgot.

This upfront planning step tends to make an agent more effective at complex, multi-part tasks, because it surfaces the overall shape and dependencies of the problem early on. For example, it can recognize that a step can't be done until an earlier one is finished, or notice that two parts of the task are independent and don't need to happen in strict sequence. A well-designed Planner pattern isn't treated as a rigid, unchangeable script. The plan is usually revisited and adjusted as the agent learns new things during execution. But having that initial roadmap still provides valuable structure and direction, compared to figuring out each step from scratch as you go.

---

## 3. Executor Pattern

The Executor pattern is closely related to the Planner pattern above, and often directly paired with it. The two are frequently used together as a matched set, which is why it's worth understanding them side by side. The Planner's job is to figure out *what* needs to be done and in what order. The Executor's job is to *carry out* each of those individual steps.

This separation of responsibilities is a useful design choice, and it mirrors how human teams organize work. Think of a project manager who lays out the overall plan and sequence of tasks, versus the team members who do the hands-on work of each task. In an agent system built this way, a Planner component produces the ordered list of steps. A separate Executor component then takes each step from that plan and performs it. The Executor might even be a different, more specialized agent, or several specialized agents handling different types of steps. It calls the necessary tools, gathers the necessary information, and produces the result for that piece of the work.

The benefit of separating planning from execution is that each part can be optimized and reasoned about somewhat independently:

- **The Planner** can focus on the higher-level, strategic question of "what needs to happen and in what order," without getting bogged down in the messy details of how each step is carried out.
- **The Executor** can focus on reliably carrying out one specific, well-defined step at a time, without needing to hold the entire plan in its head.

This division of labor tends to make the overall system easier to build, easier to debug (since you can look separately at whether the plan was flawed or a step was executed poorly), and easier to extend over time.

---

## 4. Router Pattern

The Router pattern addresses a common situation: not every incoming request should be handled the same way. Sending every request down one identical processing path is often wasteful, or simply the wrong approach for certain types of requests.

The core idea is straightforward. A "router" component sits at the front of the system, looks at an incoming request, and decides which path, tool, or specialized agent is the right one to handle it, before sending it there. Think of a receptionist at a large office building who greets everyone coming in and directs them to the correct department based on what they need. Everyone isn't funneled through the same single desk, regardless of why they came.

A concrete example makes this clearer. Imagine a customer support agent system that needs to handle several very different kinds of questions: a simple question about store hours, a complex technical troubleshooting issue, and a billing dispute. A Router pattern would first decide which category each question falls into, and then send it to the appropriate path:

- A lightweight, fast response for the simple store-hours question, since it doesn't need heavy reasoning.
- A more capable, specialized troubleshooting agent for the technical issue.
- A different specialized agent for the billing dispute, perhaps one with access to different, more sensitive tools.

This pattern is valuable both for keeping costs and speed reasonable (not every request needs the most powerful, most expensive path) and for improving quality. A specialized path built for billing disputes will likely handle that type of request better than one generic, catch-all approach trying to handle everything equally well.

---

## 5. Supervisor Pattern

The Supervisor pattern is a specific way of organizing multiple agents working together. It maps onto a familiar structure: a manager overseeing a team of workers. The manager doesn't necessarily do the hands-on work, but is responsible for coordinating, delegating, and overseeing the work of others.

In this pattern, one central "supervisor" agent receives the overall goal. It breaks the goal down and delegates specific pieces of work to other, more specialized "worker" agents beneath it. This is similar in spirit to the manager-and-specialists metaphor seen with CrewAI in the previous explanation, though this is the general underlying pattern, rather than any one framework's particular implementation. The supervisor typically monitors the progress and results coming back from each worker. It decides what to do with those results, for example passing one worker's output along as input to another, or deciding that a piece of work needs to be redone. It ultimately assembles everything into a final, complete result once all the pieces have come together.

This pattern tends to work especially well for tasks that break down into clearly distinct areas of specialization. One coordinating "brain" tracking the overall goal and orchestrating the specialized pieces produces better, more coherent results than a single generalist agent doing everything itself. It also beats a looser group of agents with no clear coordinating authority. The tradeoff is that the supervisor itself becomes an important, central piece that the whole system depends on. If the supervisor makes a poor delegation decision, or fails to properly integrate the results from its workers, the quality of the entire system's output suffers. That is true even if each worker performed its own piece perfectly well.

---

## 6. Reflection Pattern

We touched on the general concept of reflection in the AI Agent Fundamentals explanation. It's worth covering here as a named, reusable pattern, because of how broadly useful and widely applied it has become across many types of agent systems.

The Reflection pattern involves building a dedicated self-review step into an agent's process. After producing some piece of work (an answer, a piece of code, a plan, a draft of some content), the agent pauses to evaluate that work against the original goal. Sometimes a separate, distinct "critic" component does this review. It actively looks for mistakes, gaps, or ways the work could be improved, before treating it as finished.

A simple, relatable comparison is the difference between dashing off a quick email and hitting send immediately, versus writing a first draft and rereading it once before sending. On the reread, you specifically look for typos, unclear phrasing, or a tone that doesn't quite land the way you intended. The Reflection pattern builds this same kind of structured second look directly into an agent's process. It doesn't treat whatever the agent produces on its first attempt as automatically good enough. In practice, this pattern often noticeably improves the quality of an agent's final output, particularly on more complex, nuanced tasks like writing or coding. It gives the system an explicit opportunity to catch and correct its own mistakes, instead of relying on getting everything exactly right on the first attempt.

---

## 7. Debate Pattern

The Debate pattern takes the general idea behind reflection and extends it into a multi-agent setting. Instead of one agent reviewing and critiquing its own work, you set up two or more separate agents to argue different positions or perspectives on a problem. The goal is to arrive, through this structured back-and-forth, at a better final answer than any single agent would likely reach alone.

Here is the general idea in practice. You might set up one agent to argue in favor of a particular answer or approach. A second, separate agent is tasked with challenging that position, poking holes in the reasoning, or proposing genuine alternatives. The two agents go back and forth over several rounds, each responding to and pushing back against the other's points. Then one of two things happens:

- A set number of rounds is run, and a final answer is settled on.
- A separate "judge" component (a third agent, or a human) reviews the full exchange and decides which position, or what combination of positions, is the strongest, best-supported final answer.

The reasoning behind this pattern is that a single agent working alone can sometimes settle too quickly and too confidently on an answer that seems reasonable on the surface but has real flaws or blind spots. Nothing forced it to seriously entertain a genuine counter-argument. Building in a structured, adversarial back-and-forth tends to surface weaknesses that a single agent working in isolation would likely have missed. It is similar to how a well-run human debate, or a rigorous peer review process, often produces a stronger, more carefully vetted conclusion than one person thinking through a problem alone with no pushback.

---

## 8. Human-in-the-Loop

Human-in-the-loop is a pattern where a real human is deliberately built into an agent's process at one or more specific points. The alternative is the agent running from start to finish entirely on its own, with no human involvement or oversight along the way.

This matters more than it might first seem. Fully autonomous agents, which make every decision and take every action on their own, carry real risk. This is especially true for actions that are irreversible, high-stakes, or hard to specify correct behavior for in advance (things we touched on in the "Acting" section of the agent fundamentals explanation). Human-in-the-loop patterns address this by building in specific checkpoints where the agent pauses and waits for explicit human review or approval before proceeding. For example, an agent might be allowed to search the web and draft an email entirely on its own. But it might be required to pause and get explicit human confirmation before the email is sent, since sending is a real-world, hard-to-undo action with real consequences.

There are a few common ways this is implemented in practice:

- **Approval before specific high-risk actions,** like the email-sending example above.
- **Periodic check-ins during a long, multi-step task.** These give a human the chance to review progress and redirect the agent if it is heading somewhere unintended. Otherwise, a problem might only be discovered after the entire task has finished.
- **Humans providing missing information or making a judgment call** that the agent isn't well equipped to make. For example, an agent handling a customer complaint might gather all the relevant facts and draft a proposed resolution on its own. It could still hand the final decision on whether to offer a refund to an authorized human, particularly when the call carries real financial or relationship consequences.

This pattern is a deliberate, thoughtful tradeoff. You give up some full autonomy and speed, in exchange for meaningfully greater safety, oversight, and trustworthiness. That matters most for tasks where a mistake would be costly or difficult to walk back.

---

## 9. Swarm Agents

The Swarm pattern is a different way of organizing multiple agents, compared to the more centrally coordinated approaches like the Supervisor pattern. Instead of one central, coordinating "brain" directing and overseeing everything, a swarm consists of many individual agents in a much more decentralized structure. Useful overall behavior emerges from the interaction of many simpler, more independent agents, rather than being explicitly directed from the top down by one central authority.

The name draws inspiration from swarm behavior in nature. Think of how a flock of birds or a colony of ants can accomplish surprisingly sophisticated, coordinated collective behavior, even though no single bird or ant directs the group's overall strategy. Each individual follows relatively simple local rules and reacts to its immediate neighbors. The sophisticated group-level behavior emerges from these many simple, local, decentralized interactions.

In an AI agent context, a swarm-based system typically involves many individual agents that can hand tasks off to each other fluidly and dynamically. They don't need approval or coordination from one fixed central supervisor for every decision or handoff. This structure can make a system more flexible and resilient in certain situations, since there is no single central bottleneck or point of failure that every decision must pass through. But it also tends to be considerably harder to predict and control precisely. It is correspondingly harder to debug when something goes wrong, since there isn't one clear, central place to look for why the system's collective behavior ended up the way it did. Because of this tradeoff, swarm-style patterns tend to be used selectively, for situations where flexibility and resilience are especially valuable. They aren't the default structure for most everyday multi-agent applications.

A note on terminology: the word "swarm" is used loosely in the AI world. OpenAI's experimental Swarm project, for example, was mainly about agents handing off tasks to each other, not about truly emergent, nature-style collective behavior. It has since been succeeded by the OpenAI Agents SDK (covered in the previous explanation), whose "handoffs" idea comes from it.

---

## 10. Hierarchical Agents

The Hierarchical pattern organizes multiple agents into distinct, structured layers, somewhat like an organizational chart in a traditional company. Higher-level agents oversee broader, more strategic goals. Lower-level agents handle narrower, more specific pieces of work, often several layers deep.

This extends the basic idea behind the Supervisor pattern, but goes further by letting multiple layers of the same structure stack on top of each other. For example, picture the following:

- A top-level agent is responsible for an overall broad goal.
- It delegates to several mid-level supervisor agents, each responsible for a distinct major sub-area of that goal.
- Each of those mid-level agents delegates further down to its own worker agents, handling narrow, specific tasks within its sub-area.

This is much like a large company, where a CEO oversees several department heads, each of whom oversees a team of specialists doing the hands-on work.

This layered structure becomes especially valuable for large, complex tasks or systems. A single flat structure, with one supervisor directly managing dozens of worker agents at once and no intermediate layers, would become unwieldy for that one supervisor to track and coordinate. By breaking things into layers, each agent at any level only needs to reason about and manage an appropriately scoped piece of the problem. A mid-level supervisor only needs to track its own sub-area and the handful of workers reporting to it. It doesn't need full visibility and direct control over the entire system's complexity. The tradeoff, as with real organizational hierarchies, is that information and decisions have to pass through more intermediate layers to move between the top and the bottom. That can add latency, and create more opportunities for something to get lost, distorted, or delayed along the longer chain, compared to a flatter, more directly coordinated structure.

---

## 11. Event-Driven Agents

The Event-Driven pattern is a different way of thinking about when and why an agent takes action, compared to the patterns discussed so far. An agent often runs in response to a direct, deliberate request, such as a user typing a question and waiting for a response. An event-driven agent instead sits and waits, continuously monitoring for specific events in its environment. It automatically springs into action whenever a relevant event occurs.

Think of the difference between a customer support agent that only responds when a customer directly types in a question, and a monitoring agent that constantly watches a company's systems in the background. The monitoring agent automatically kicks off an investigation the moment it detects something like a server error rate spiking, or a payment failing. Nobody has to ask it to check at that moment. The "events" that trigger this kind of agent can come from many sources:

- A new email arriving.
- A file being uploaded to a shared folder.
- A specific value in a database changing.
- A scheduled time being reached.
- A notification from some other software system.

This pattern is particularly well suited to tasks that involve ongoing monitoring, or reacting promptly to things that happen unpredictably. It is a poor fit for tasks that are naturally started by a direct, deliberate human request each time. It also has its own design considerations. An event-driven agent needs a reliable way to detect and correctly interpret the relevant events in the first place. Careful thought also needs to go into avoiding situations where the agent fires off actions too frequently, or on irrelevant or unimportant events. That could create unnecessary noise and cost, or even unhelpful, unwanted behavior, if the triggering and filtering logic isn't well designed and tuned to the specific situation.
