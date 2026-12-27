---
title: "Agent Frameworks"
description: "Evaluate and build with leading agent frameworks including LangChain, LangGraph, AutoGen, and CrewAI for single- and multi-agent workflows."
weight: 72
toc: true
---

## The Big Picture First

On the first page this week you saw that an agent is, at its heart, a loop: the model decides, a tool runs, the result goes back, repeat. On the second page you saw patterns for organizing agents. You *could* build all of that yourself in plain Python, and for learning, it's worth doing once.

But real agents need more: connecting to different model providers, defining tools, saving state, pausing for human approval, tracing what happened, coordinating several agents, and so on. **Agent frameworks** are libraries that handle this plumbing so you can focus on what your agent actually does.

A helpful analogy: you can build a website with raw HTML and hand-written server code, or you can use a web framework like Django or FastAPI (Week 2) that handles routing, requests, and validation for you. Agent frameworks play the same role for agents.

> **Important note:** this is one of the **fastest-moving** areas in the whole course. Frameworks are renamed, merged, and retired quickly. Use this page to understand the **landscape and the trade-offs**, then check each project's current documentation before choosing one for real work.

Here's a map of the frameworks on this page:

| Framework | Language | Style | Best known for |
|---|---|---|---|
| **LangChain** | Python, JS | Building blocks | Huge library of integrations |
| **LangGraph** | Python, JS | Graph (low-level) | Precise control, production reliability |
| **AutoGen** → **Microsoft Agent Framework** | Python, .NET | Conversation / multi-agent | Agents that talk to each other |
| **CrewAI** | Python | Role-based teams | Easy multi-agent "crews" |
| **OpenAI Agents SDK** | Python, TS | Lightweight | Agents, handoffs, guardrails, tracing |
| **Google ADK** | Python, Go, TS, Java, Kotlin | Structured hierarchies | Enterprise structure, built-in evaluation |
| **Semantic Kernel** → **Microsoft Agent Framework** | C#, Python, Java | Plugins | Enterprise and Microsoft ecosystems |
| **PydanticAI** | Python | Type-safe | Validated, structured outputs |
| **SmolAgents** | Python | Minimal | "Code agents" |
| **Agno** | Python | Lightweight | Simple, fast, production tooling |
| **DSPy** | Python | Declarative | Automatically optimizing prompts |
| **Mastra** | TypeScript | Web-focused | Agents inside JS/TS web apps |
| **Atomic Agents** | Python | Small, explicit pieces | Transparency and control |

---

## 1. LangChain

**LangChain** is one of the earliest and best-known frameworks, and often the first one beginners meet. It provides a large set of **standardized building blocks**:

- one consistent way to connect to many different models,
- one consistent way to define and use tools,
- tools for loading documents and doing retrieval (RAG, Week 7),
- ready-made patterns for common agent loops.

Its biggest value is **standardization and breadth**. Instead of learning a different way to call OpenAI, Anthropic, and Google models, you use one interface for all of them. There are also hundreds of ready-made integrations with tools, databases, and services, so you can get a prototype running fast.

**The trade-off:** experienced developers often say LangChain's abstractions add many layers between you and what's actually happening, which can make debugging and fine-grained customization harder. These days, LangChain is commonly used for connecting models and tools, while precise control of the agent's decision loop is handled by its sister framework, **LangGraph**.

---

## 2. LangGraph

**LangGraph** comes from the same company as LangChain. It solves a problem LangChain's original, simpler approach struggled with: real agent behavior isn't a straight line. It has **loops, branches, and decisions** that depend on earlier results.

LangGraph represents an agent's workflow as a **graph**: a flowchart made of **nodes** (steps, such as calling the model, running a tool, or making a decision) connected by **edges** (paths between steps). Unlike a simple one-way flowchart, LangGraph's graphs can **loop back** and **branch conditionally**:

```text
        ┌──────────────┐
  start ─►  call model  ├──── wants a tool? ──yes──► run tool ─┐
        └──────▲───────┘                                       │
               └───────────────────────────────────────────────┘
                              │ no
                              ▼
                             end
```

LangGraph is a **low-level** framework. It gives you precise control instead of hiding logic behind shortcuts. It's especially well regarded for agents that need to:

- run for a long time,
- **save state reliably** and resume after a restart (often called checkpointing),
- **pause for human approval** before continuing (human-in-the-loop, from the previous page),
- coordinate multiple agents (such as the supervisor and hierarchical patterns).

Because of this focus on control and reliability, LangGraph is widely used for production agent systems. It reached its stable **1.0** release in October 2025. The trade-off is a **steeper learning curve** than simpler frameworks.

---

## 3. AutoGen

**AutoGen** is Microsoft's framework built around **multi-agent conversations**: several agents talking back and forth to solve a problem together, like participants in a group chat.

For example:

- an **assistant** agent writes code,
- a **critic** agent reviews and challenges it,
- a **user proxy** agent represents the human (and can run the code).

They discuss, critique, and revise until they reach a result. This suits tasks that benefit from **debate-and-refine**, like code generation and review. It's the Debate and Reflection patterns from the previous page, built into a framework.

> **Important update:** AutoGen is now in **maintenance mode**. It gets bug fixes and security patches, but no new features. Microsoft's recommended path for new projects is **Microsoft Agent Framework**, which combines AutoGen's multi-agent ideas with Semantic Kernel's enterprise features (see below). Agent Framework reached its **1.0** release in April 2026, for .NET and Python. The concepts you learn from AutoGen, such as role-based agents that converse and critique each other, carry straight over.

---

## 4. CrewAI

**CrewAI** wraps multi-agent collaboration in a friendly, **role-based** metaphor. Instead of thinking in graphs or conversations, you build a **crew**, a team where each agent has a **role**, a **goal**, and a **backstory**, like employees with job descriptions.

A minimal example:

```python
from crewai import Agent, Task, Crew

researcher = Agent(
    role="Researcher",
    goal="Find accurate, current statistics on electric bike sales",
    backstory="A meticulous analyst who double-checks every number.",
)
writer = Agent(
    role="Writer",
    goal="Turn research into a clear one-page summary",
    backstory="A plain-English writer who avoids jargon.",
)

research = Task(description="Research 2026 e-bike sales trends.",
                expected_output="Bullet list of key stats with sources.",
                agent=researcher)
summary = Task(description="Write a one-page summary from the research.",
               expected_output="A short, readable report.",
               agent=writer)

crew = Crew(agents=[researcher, writer], tasks=[research, summary])
result = crew.kickoff()
```

The steps are: define agents (role, goal, backstory), define tasks and assign them, then let the crew run. CrewAI handles passing each agent's output to the next.

CrewAI is popular because the team metaphor is **intuitive**, and you can get a multi-agent system running **quickly**. The trade-off is **less fine-grained control** than a low-level framework like LangGraph.

---

## 5. OpenAI Agents SDK

The **OpenAI Agents SDK** is OpenAI's official agent framework. Because it comes from the model maker, it integrates especially well with OpenAI's features, such as built-in web search, code execution, and file tools.

Its philosophy is **lightweight and simple**. It focuses on a small set of core building blocks:

- **Agents:** a model plus instructions plus tools.
- **Tools:** Python functions the agent can call.
- **Handoffs:** one agent passing the conversation to another (the idea it inherited from OpenAI's earlier Swarm experiment, mentioned on the previous page).
- **Guardrails:** checks on inputs and outputs.

It also has **built-in tracing**, so you can see exactly what your agent did and why. Here's how little code a basic agent needs:

```python
from agents import Agent, Runner, function_tool

@function_tool
def get_weather(city: str) -> str:
    """Get the current weather for a city."""
    return f"It's 18°C and cloudy in {city}."   # call a real API here

agent = Agent(
    name="Travel helper",
    instructions="Help users plan their day. Use tools for live data.",
    tools=[get_weather],
)

result = Runner.run_sync(agent, "Should I take an umbrella in Paris today?")
print(result.final_output)
```

It's a natural choice for teams building on OpenAI models, and it can be adapted to work with other providers. A JavaScript/TypeScript version also exists.

---

## 6. Google ADK

**Google ADK (Agent Development Kit)** is Google's official open-source agent framework. It aims to make agent development feel like **structured software engineering**, and it powers some of Google's own production agent products.

ADK clearly separates different **types of agents**:

- **LLM agents:** reasoning "brains" that make decisions.
- **Workflow agents:** follow fixed, predictable sequences (run in order, in parallel, or in a loop).
- **Custom agents:** your own logic.

You combine these into **hierarchies**, where a top-level agent delegates to sub-agents (the hierarchical pattern from the previous page). ADK also includes a **built-in evaluation framework** for systematically testing agent behavior (similar in spirit to RAG evaluation from Week 7), and good support for handling **artifacts** such as files and images.

ADK works especially smoothly with Google's **Gemini** models and **Google Cloud**, but it's designed to work with other models too. It's available in **Python, Go, TypeScript, Java, and Kotlin**. It's a strong choice for teams in the Google Cloud ecosystem, or anyone wanting a structured, enterprise-style approach with built-in evaluation.

---

## 7. Semantic Kernel

**Semantic Kernel** is Microsoft's other major framework, separate from AutoGen. Its standout feature is **multi-language support**: C#, Python, and Java. Most frameworks are Python-first.

That made it a natural fit for enterprises with large existing **C# or Java** codebases that wanted to add AI agents **without** introducing a separate Python system. Its core concepts:

- **Plugins:** reusable functions the agent can call (like tools in other frameworks).
- **Planners:** components that work out the steps needed to reach a goal.
- **Connectors:** standard ways to link to different AI models and services.

Semantic Kernel was positioned as enterprise-friendly, with a strong focus on security, compliance, and integration with existing business systems, especially in Microsoft-centric environments.

> **Important update:** like AutoGen, Semantic Kernel is now in **maintenance mode**: bug fixes, security patches, and stability updates, but no new features. Microsoft describes **Microsoft Agent Framework** as the successor to **both** Semantic Kernel and AutoGen, built by the same teams. Microsoft has said no breaking changes are planned for existing projects, and it provides migration guides. New projects should generally start with Agent Framework. The ideas here (plugins, connectors, enterprise integration) carry over directly.

---

## 8. PydanticAI

**PydanticAI** comes from the team behind **Pydantic**, the hugely popular Python library for validating data (which you used in Week 2). It brings the same philosophy to agents: **type safety and structure**.

When an agent's output feeds into other code, you want to be **sure** of its shape: the right fields and the right types, not loose text you hope is formatted correctly. PydanticAI uses Pydantic models to define exactly what you expect, and validates the model's output against them. Problems are caught early and clearly, instead of causing confusing bugs deeper in your app.

```python
from pydantic import BaseModel

class Ticket(BaseModel):
    category: str        # "billing", "technical", ...
    urgent: bool
    summary: str

# A PydanticAI agent configured with Ticket as its output type
# returns a validated Ticket object, not free text.
```

It appeals to developers who value **strong typing and predictable data** and want that rigor built into their agent code from the start.

---

## 9. SmolAgents

**SmolAgents** comes from **Hugging Face**. As the name suggests, it aims to be **small, simple, and minimal**, in contrast to larger, feature-heavy frameworks.

Its distinctive idea is **code agents**. Instead of picking one tool at a time from a fixed list, the model **writes and runs Python code** to reach its goal:

```python
# Instead of three separate tool calls, a code agent might write:
prices = [get_price(item) for item in ["apples", "bread", "milk"]]
total = sum(prices)
print(f"Total: {total:.2f}")
```

Code can combine logic, loops, and calculations far more freely than a rigid one-tool-at-a-time approach.

SmolAgents appeals to developers who want to **understand exactly what's happening** without wading through layers of abstraction, and who like the flexibility of code-first agents.

> **Safety note:** because code agents run code the model writes, always run them in a **sandbox** (an isolated environment with restricted access). Week 9's Tool Calling page explains why in more detail.

---

## 10. Agno

**Agno** (previously called **Phidata**) is a Python framework focused on being **lightweight, fast, and simple**. It avoids complex abstractions like graphs in favor of writing agents in plain, straightforward Python.

Out of the box, it provides:

- **Many model providers**, so you're not locked into one.
- **Built-in memory and knowledge** (RAG, Week 7).
- **Multimodal support:** images, audio, and video, not just text.
- **Teams and workflows:** combine agents into coordinated teams, or use more predictable, rule-based workflows when you want structured control.

A big part of its appeal is a focus on **production-readiness**, with tooling for deploying, monitoring, and scaling agents. This combination of a simple core with production infrastructure has made it popular with developers who found older frameworks too heavy.

---

## 11. DSPy

**DSPy** takes a very different, more research-oriented approach, and the idea behind it is clever.

Most frameworks assume **you** write the prompts by hand, tweaking wording through trial and error. DSPy treats prompt-writing as something that can be **automatically optimized**, like training a machine learning model.

With DSPy, you:

1. Declare **what** you want: the inputs, the outputs, and a short description (DSPy calls this a "signature").
2. Provide **examples** of good results and a **metric** to measure quality.
3. Let DSPy's **optimizer** automatically try different prompt wordings and example selections, keeping whatever scores best on your metric.

```python
import dspy

# "Given a support email, produce a category and a short summary"
classify = dspy.Predict("email -> category, summary")
```

You describe the task, and DSPy figures out the best prompt for it, instead of you guessing.

DSPy shines when you need the **best possible performance on a well-defined task** and are willing to invest upfront in examples and evaluation criteria. It especially appeals to people with a machine learning background, since it treats prompts as something to **measure and optimize**. (Week 10's LLMOps material returns to this idea of measurable prompt optimization.)

---

## 12. Mastra

**Mastra** is built for **TypeScript and the JavaScript ecosystem**, while most frameworks here are Python-first. (A few others, like the OpenAI Agents SDK and Google ADK, now also have TypeScript versions.)

This matters because a huge amount of web development happens in JavaScript and TypeScript. Teams adding agents to an existing web app often find a separate Python service awkward.

Mastra provides the familiar pieces:

- **Agents** that use tools and decide their own steps.
- **Workflows** for structured, multi-step processes.
- **Built-in memory** across conversations.
- **RAG support.**

It also focuses on things web developers care about: easy integration with popular frontend frameworks, **streaming** agent responses into the user interface in real time, and deployment to common web hosting platforms. It's a strong choice for web teams who want to build agents in the same language as the rest of their product.

---

## 13. Atomic Agents

**Atomic Agents** is built around a simple philosophy: break agent systems into **small, clearly defined, independent "atomic" pieces**, instead of large, heavily abstracted structures. It's the same principle as good general software engineering: small, focused, single-purpose functions are easier to understand and test than huge do-everything ones.

It emphasizes **explicit, strongly typed interfaces** between components, so the data flowing from one piece to the next is clearly defined and predictable. That reduces the hard-to-debug behavior that creeps in when information flows loosely between steps.

It appeals to developers who've been frustrated by heavily abstracted frameworks becoming hard to debug as projects grow. The trade-off: you write a bit more of the surrounding logic yourself, in exchange for **transparency and control**.

---

## 14. Other Frameworks Worth Knowing

The landscape is wider than this list. Other names you'll often see in 2026 comparisons:

- **Claude Agent SDK:** Anthropic's framework for building agents on Claude models.
- **AWS Strands Agents:** a natural pick for teams committed to AWS.
- **LangChain Deep Agents:** a ready-made setup in the LangChain ecosystem with a planner, sub-agents, and file-backed memory, so you don't have to assemble it yourself from LangGraph parts.
- **Vercel AI SDK:** popular with TypeScript teams, alongside Mastra.
- **Microsoft Agent Framework:** the successor to AutoGen and Semantic Kernel, described above.

Most model providers and cloud vendors now ship their own agent framework. A useful rule of thumb: **a vendor's own framework gives the smoothest path inside that vendor's ecosystem, while a vendor-neutral framework keeps your options open.**

---

## Putting It All Together

There's no single "best" framework. Choose based on your situation:

| If you… | Consider… |
|---|---|
| Want precise control and production reliability | **LangGraph** |
| Want a quick, intuitive multi-agent team | **CrewAI** |
| Build mainly on OpenAI models and want something lightweight | **OpenAI Agents SDK** |
| Work in Google Cloud, or want built-in evaluation | **Google ADK** |
| Work in a Microsoft or .NET environment | **Microsoft Agent Framework** |
| Care most about validated, typed outputs | **PydanticAI** |
| Want something tiny and transparent, or code agents | **SmolAgents**, **Atomic Agents** |
| Want simple Python with production tooling | **Agno** |
| Want prompts optimized automatically | **DSPy** |
| Build in TypeScript for the web | **Mastra**, **Vercel AI SDK** |

Three tips for beginners:

1. **Build one agent loop by hand first** (like the one on the first page this week), so you understand what every framework is doing underneath.
2. **Pick one framework and build something small** before comparing many.
3. **Expect change.** Concepts (loops, tools, state, handoffs, human approval) last much longer than any specific framework.

That wraps up Week 8. In **Week 9**, we give agents four key capabilities in depth: **memory** systems so they can remember, the **Model Context Protocol (MCP)** for connecting to tools in a standard way, **tool calling** so they can take real actions safely, and **interoperability and computer use** so they can work with other agents and with ordinary apps.
