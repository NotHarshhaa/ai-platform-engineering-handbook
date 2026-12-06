---
title: "Agent Frameworks"
description: "Evaluate and build with leading agent frameworks including LangChain, LangGraph, AutoGen, and CrewAI for single- and multi-agent workflows."
weight: 72
toc: true
---


*A note before you start: this is one of the fastest-moving areas covered in this course. Frameworks are renamed, merged, and retired quickly, so check each project's current documentation before choosing one for real work.*

## 1. LangChain

LangChain is one of the earliest and most widely known frameworks in this space. It is often the first name beginners meet when they start learning about building with language models. At its core, LangChain provides a large collection of standardized building blocks:

- A consistent way to connect to many different language models.
- A consistent way to define and use tools.
- A consistent way to work with document loading and retrieval (connecting back to the RAG concepts covered earlier).
- Pre-built patterns for common agent loops.

The real value LangChain offers is this standardization and breadth. Instead of learning a different way to connect to OpenAI's models, Anthropic's models, and Google's models, LangChain gives you one consistent interface that works across all of them. It also comes with hundreds of ready-made integrations to tools, databases, and services that other developers have already built and shared. This makes it a fast way to get an initial working prototype running, especially for beginners, because so much of the "glue code" connecting different pieces has already been written for you.

The tradeoff, which experienced developers often mention, is that LangChain's abstractions can feel like a lot of extra layers between you and what is happening underneath. That can make it harder to debug or customize once you need very precise control over your agent's behavior. Because of this, LangChain is often described as a good starting point for connecting models and tools together. More precise control over the agent's decision-making loop is increasingly handled by its sister framework, LangGraph, discussed next.

---

## 2. LangGraph

LangGraph is built by the same company as LangChain. It exists to solve a problem that LangChain's original, simpler approach struggled with. Real-world agent behavior is often not a simple, straight line from start to finish. It involves loops, branches, and decisions that depend on what happened earlier.

LangGraph's core idea is to represent an agent's entire workflow as a graph. Picture a flowchart made up of "nodes" (individual steps, like calling the language model, using a tool, or making a decision) connected by "edges" (the paths from one step to the next). Unlike a simple flowchart that only goes in one direction, LangGraph's graphs can loop back on themselves and branch conditionally based on what happened at an earlier step. An agent can revisit a decision, try something again, or take a different path depending on the results it sees. This mirrors how real, complex agent behavior needs to work.

LangGraph is considered a "low-level" framework. It gives you fine, precise control over how your agent's loop behaves, instead of hiding that logic behind convenient but less flexible shortcuts. It is particularly well regarded for building agents that need to:

- Run for a long time.
- Maintain their state reliably, even if something restarts partway through.
- Pause and wait for a human to review or approve a step before continuing (called "human-in-the-loop").
- Coordinate multiple agents working together.

Because of this focus on precise control and production reliability, LangGraph is widely used by companies building serious, production-grade agent systems. It reached its stable 1.0 release in October 2025. It does come with a steeper learning curve for beginners than some of the simpler frameworks covered here.

---

## 3. AutoGen

AutoGen is a framework developed by Microsoft. Its defining focus, from the start, has been multi-agent conversations. This means multiple separate AI agents talking to each other, back and forth, to solve a problem together, rather than a single agent working alone.

The central concept in AutoGen is representing each agent as a "conversational" participant, similar to participants in a group chat. For example:

- One agent might act as an "assistant" that writes code.
- Another might act as a "critic" that reviews and challenges that code.
- Another might act as a "user proxy" representing the human's interests.

These agents have an actual back-and-forth conversation, proposing solutions, critiquing them, and revising them, before arriving at a final result. This mimics how a team of human collaborators might hash out a problem through discussion, rather than each person working in isolation.

This design made AutoGen well suited to tasks that benefit from a debate-and-refine dynamic. Code generation and review is one example. A separate "critic" agent catching mistakes before an answer is finalized tends to produce more reliable results than a single agent generating code once and stopping.

**An important update:** AutoGen is no longer where new development happens. Microsoft has placed it in maintenance mode, which means it receives bug fixes and security patches but no new features. The recommended path for new projects is Microsoft Agent Framework, which combines AutoGen's multi-agent orchestration ideas with the enterprise features of Semantic Kernel (covered in the Semantic Kernel section below). Microsoft Agent Framework reached its 1.0 release in April 2026. The concepts you learn from AutoGen, such as agents with roles that converse and critique each other, still carry over to the newer framework.

---

## 4. CrewAI

CrewAI takes the general idea of multi-agent collaboration and wraps it in an approachable, role-based metaphor. Instead of thinking about "nodes and edges" or abstract conversational participants, CrewAI has you think about building a "crew" of AI agents. Each has a defined role, a specific goal, and a backstory, and they work together like a team of human employees with clearly assigned job responsibilities.

In CrewAI, you typically do the following:

1. Define each agent with a specific role (like "researcher" or "writer").
2. Give it a clear goal (like "find the most accurate and current statistics on this topic").
3. Give it a brief backstory that helps shape how it approaches its work (like "you are a meticulous, detail-oriented analyst who double-checks every fact").
4. Define the specific tasks that need to get done, and assign them to the appropriate agents in your crew.

The framework then handles coordinating each agent's output and passing it along to the next step in the process.

CrewAI has become popular particularly among developers who find this role-based, team-oriented way of thinking more intuitive and quicker to reason about than lower-level graph-based or conversation-based approaches. It maps naturally onto how people already think about organizing a team to accomplish a project. It is often chosen by developers who want a working multi-agent system up and running quickly, with less of the low-level configuration that a framework like LangGraph requires. The exchange is somewhat less fine-grained control over the exact underlying mechanics.

---

## 5. OpenAI Agents SDK

The OpenAI Agents SDK is OpenAI's own official framework, built to work smoothly with their models and their approach to tool-calling and agent behavior. Since it comes from the same company that built the underlying language models, it tends to have particularly tight, well-supported integration with OpenAI-specific features, like their built-in tools for web search, code execution, and file handling.

The design philosophy behind this SDK leans toward being lightweight and straightforward compared to larger, more sprawling frameworks like LangChain. It focuses on a small set of clean, well-documented core building blocks:

- **Agents.**
- **Tools.**
- **Handoffs** between multiple agents.
- **Guardrails** for checking inputs and outputs.

It avoids piling on a huge number of extra abstractions or third-party integrations. It also includes built-in support for tracing and debugging an agent's behavior. That is valuable for understanding what your agent did and why during a run, rather than treating it as an afterthought. A separate JavaScript/TypeScript version exists too.

Because it is built and maintained by OpenAI directly, this SDK is a natural choice for developers already committed to building on OpenAI's models, who want the most direct, well-supported path to OpenAI's agent-related features. Like most modern frameworks, it can generally be adapted to work with other model providers if needed.

---

## 6. Google ADK

Google ADK (Agent Development Kit) is Google's own official, open-source framework for building agents. It is designed with a particular emphasis on making agent development feel more like traditional, structured software engineering, rather than a looser, more experimental process. It is also the same underlying framework that powers some of Google's own production agent products, which speaks to it being built for serious, enterprise-scale use.

A distinctive feature of ADK is its clear support for different types of agents working together in defined structures. It explicitly distinguishes between:

- **"LLM agents,"** the reasoning "brains" that make decisions.
- **"Workflow agents,"** which follow more fixed, predictable sequences of steps.
- **Custom agents** that you define yourself.

It gives you structured ways to combine these into hierarchies, where a top-level agent can coordinate and delegate to more specialized sub-agents beneath it. It also comes with a built-in evaluation framework, letting you systematically test how well your agent is performing (connecting back to the RAG evaluation ideas discussed earlier, applied to agent behavior). It has strong support for artifact handling too, letting agents manage files, images, and other documents as part of their work.

ADK is optimized for, and works especially smoothly with, Google's Gemini models and Google Cloud infrastructure. But it is designed to be model-agnostic and can work with other model providers too. It is no longer Python-only, since it is also available in other languages such as Java, Go, and TypeScript. It is a strong choice for teams already building within the Google Cloud ecosystem, or teams that want a more structured, enterprise-oriented approach to organizing multi-agent hierarchies with built-in evaluation tooling.

---

## 7. Semantic Kernel

Semantic Kernel is Microsoft's other major entry in this space. It is distinct from AutoGen, covered above. Its most distinctive characteristic is that it is built to work across multiple programming languages, notably C#, Python, and Java. This sets it apart from many other frameworks in this list that are built primarily around a single language, usually Python.

This multi-language support made Semantic Kernel a natural fit for organizations, especially larger enterprises, that already have significant existing software in C# or Java and want to add AI agent capabilities into that codebase. They avoid introducing an entirely separate Python-based system alongside it. The core concepts in Semantic Kernel revolve around:

- **"Plugins,"** reusable pieces of functionality an agent can call, similar to tools in other frameworks.
- **"Planners,"** components that help figure out the sequence of steps needed to accomplish a goal.
- **"Connectors,"** standardized ways to link up to different AI models and external services.

Semantic Kernel was generally positioned as an enterprise-friendly framework, with a strong emphasis on security, compliance, and integration with existing enterprise software systems. That made it a natural choice for larger, more traditionally structured organizations building AI agents into established business software, particularly in Microsoft-centric technology environments.

**An important update:** Semantic Kernel is now in maintenance mode, like AutoGen. It receives critical fixes and security patches, but new capabilities are going into Microsoft Agent Framework instead. Microsoft describes Agent Framework as the successor to both Semantic Kernel and AutoGen, built by the same teams. Existing Semantic Kernel projects keep working, and Microsoft has said it plans no breaking changes, but new projects should generally start with Agent Framework. The ideas in this section, such as plugins, connectors, and enterprise integration, are still useful to understand, because they carry over into the newer framework.

---

## 8. PydanticAI

PydanticAI comes from the team behind Pydantic, a hugely popular Python library widely used for validating and structuring data. It makes sure the data flowing through your program is in the shape and format you expect, and catches errors early if it isn't. PydanticAI brings that same philosophy into building AI agents.

The core appeal of PydanticAI is type safety and structure. When you are building an agent, you often want to be very sure about the shape of data coming out of the language model. For example, you want to make sure a response is a valid, well-structured piece of data with the specific fields you expect, not loose, unstructured text that you have to hope is formatted correctly. PydanticAI leans on Pydantic's existing, well-established data validation approach to make this reliable and predictable. It catches structural problems clearly and early, rather than letting malformed data silently cause confusing bugs deeper in your application.

Because it is built by the same team behind such a widely trusted Python library, PydanticAI tends to appeal to developers who already value strong typing and predictable, well-validated data structures. They want that same rigor extended naturally into their agent-building work, rather than feeling bolted on as an afterthought.

---

## 9. SmolAgents

SmolAgents comes from Hugging Face, a company well known and respected in the open-source AI community. Its design philosophy is captured by its name. It aims to be small, simple, and minimal, in direct contrast to some of the larger, more feature-heavy frameworks discussed here.

One distinctive idea in SmolAgents is its emphasis on what are sometimes called "code agents." Instead of working by selecting from a fixed, predefined list of tools one at a time, a code agent has the language model write and execute actual code (usually Python) to accomplish its goal. The reasoning is that writing real code tends to be a more flexible and powerful way for an agent to solve problems. It isn't constrained to a fixed menu of predefined tool functions. Code can combine logic, loops, and calculations far more freely than a rigid, predefined tool-calling structure typically allows.

SmolAgents tends to appeal to developers who want to deeply understand what their agent framework is doing under the hood, without wading through a large, complex codebase full of layers of abstraction. It also appeals to those drawn to the more flexible, code-first approach to giving an agent real capability, instead of agents restricted to a narrower, more rigidly predefined set of tool calls. Because code agents run code the model writes, it is important to run them in a sandboxed environment, as discussed in the Tool Calling material.

---

## 10. Agno

Agno (previously known as Phidata, before it was rebranded) is a Python framework whose central selling point is a strong focus on being lightweight, fast, and simple to work with. Its own documentation and community discussions repeatedly emphasize that it avoids some of the more complex abstractions (like the graph-based structures used in LangGraph) in favor of writing agents using plain, straightforward Python.

Agno provides a broad set of built-in capabilities out of the box:

- **Many model providers,** so you are not locked into one company's models.
- **Built-in memory and knowledge management** (connecting back to the RAG concepts discussed earlier).
- **Multimodal support,** meaning native handling of content beyond text, like images, audio, and video.
- **Teams and workflows.** You can combine individual agents into coordinated "teams" that work together. You can also use more deterministic, rule-based "workflows" for situations where you want more predictable, structured control rather than letting an agent decide everything dynamically.

A big part of Agno's appeal, especially as it has grown in popularity, is its emphasis on production-readiness. It includes tooling for deploying, monitoring, and scaling agents once you have moved past the prototyping phase, instead of being purely a toolkit for quick experiments. This combination of a simple, minimal core developer experience with serious production infrastructure has made it an increasingly popular choice among developers who found some of the older, more established frameworks unnecessarily heavy or complicated for what they were trying to build.

---

## 11. DSPy

DSPy takes a different, more academically rooted approach than everything else on this list, and the underlying idea is worth understanding because it is quite clever. Most agent frameworks assume you will write your prompts (the instructions and wording given to the language model) mostly by hand, through trial and error, gradually tweaking the wording until you get good results. DSPy instead treats prompt-writing more like a machine learning problem that can be automatically optimized. It doesn't expect a human to painstakingly hand-tune it through guesswork.

With DSPy, you define what you want your agent or pipeline to accomplish in a more structured, declarative way. You specify the inputs, the desired outputs, and some examples of good performance. DSPy's underlying system then automatically experiments with and refines the prompt wording and structure sent to the language model. It searches for the version that produces the best measured results according to your criteria. You aren't manually guessing and rewriting prompts over and over.

This makes DSPy a particularly interesting choice when getting the best possible, most reliable performance on a specific, well-defined task really matters. It suits cases where you are willing to invest extra upfront effort in defining clear examples and evaluation criteria, in exchange for a more rigorous, systematic, and often more effective process than manual prompt tweaking. It tends to appeal more to developers and researchers with a background in machine learning practices, since its whole approach is about treating prompt design as something to be measured and optimized, rather than a hand-crafted, conversational style.

---

## 12. Mastra

Mastra fills a distinctive niche in this list for a simple but important reason. It is built specifically for TypeScript and the broader JavaScript ecosystem, whereas most of the other frameworks covered here (LangChain, CrewAI, Agno, DSPy, SmolAgents) are primarily Python-based. (Some others, like the OpenAI Agents SDK and Google ADK, now also offer TypeScript versions.) This matters in practice because a huge amount of real-world web application development happens in JavaScript and TypeScript. Teams building agents that need to plug into an existing web app, with real-time streaming responses and modern web deployment, often find a Python-based framework awkward alongside their existing codebase.

Mastra provides the now-familiar set of core agent-building pieces:

- **Agents** that can use tools and decide their own sequence of actions.
- **Workflows** for more structured, multi-step processes.
- **Built-in memory** for maintaining context across conversations.
- **Support for retrieval-augmented generation.**

It also puts a real emphasis on things especially relevant to web developers, like straightforward integration with popular frontend frameworks, real-time streaming of an agent's responses into a user interface, and deployment options tailored to common modern web hosting platforms.

Mastra has grown a meaningful, dedicated following, particularly among web development teams who want to build AI agents using the same language and tooling ecosystem they already use for the rest of their application. That means they don't need to introduce and maintain a separate Python-based service just to add agent capabilities to an otherwise all-JavaScript product.

---

## 13. Atomic Agents

Atomic Agents is a framework built around a design philosophy captured by its name. It breaks agent systems down into small, clearly defined, independent "atomic" pieces, instead of relying on large, monolithic, or heavily abstracted structures. The core idea is that each piece of an agent's functionality should be small, focused, well-defined, and easy to understand and test on its own. This is similar to good general software engineering practice around writing small, focused, single-purpose functions rather than large, tangled, do-everything ones.

This approach emphasizes clear, explicit, strongly typed interfaces between different components of an agent system. That way, the data flowing between one piece and the next is well defined and predictable. This reduces the kind of confusing, hard-to-debug behavior that can creep into agent systems where the flow of information between steps is loosely defined or unclear. Instead of encouraging you to reach for large, pre-built, catch-all abstractions, Atomic Agents encourages composing your agent's behavior out of smaller, individually well-understood, interchangeable building blocks.

This kind of framework tends to appeal particularly to developers who have had frustrating experiences with larger, more heavily abstracted frameworks becoming difficult to debug or customize as a project grows more complex. They value a smaller, more transparent, more explicitly structured foundation to build on. The exchange is that they may write somewhat more of the surrounding logic themselves, compared to a larger framework that handles more of it automatically.

---

## 14. Other Frameworks Worth Knowing

The landscape is wider than the frameworks covered above. A few other names you will see often in 2026 comparisons:

- **Claude Agent SDK,** Anthropic's own framework for building agents on Claude models.
- **AWS Strands Agents,** the natural pick for teams committed to AWS.
- **LangChain DeepAgents,** a pattern within the LangChain ecosystem for a planner with sub-agents and file-backed memory, so you don't have to assemble it yourself from LangGraph parts.
- **Vercel AI SDK,** a popular choice for TypeScript teams, alongside Mastra.
- **Microsoft Agent Framework,** the successor to AutoGen and Semantic Kernel, as described above.

Each model provider and cloud vendor now tends to ship its own agent framework. A good rule of thumb is that a framework tied to your vendor gives the smoothest path inside that ecosystem, while a vendor-neutral one keeps your options open.
