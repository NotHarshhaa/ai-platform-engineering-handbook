---
title: "Model Context Protocol (MCP)"
description: "Connect AI applications to external tools and data sources using the standardized Model Context Protocol client-server architecture."
weight: 81
toc: true
---


## 1. MCP Fundamentals

At its core, MCP is an open protocol, meaning a publicly available, standardized set of rules. It defines a consistent way for AI applications to receive context and capabilities from external systems. The word "protocol" is doing important work here. HTTP is the standardized protocol that lets any web browser talk to any website, regardless of who built either one. In the same way, MCP is a standardized way for any AI application to talk to any external tool or data source, regardless of who built either side.

The problem MCP solves is often described with a simple, memorable analogy. Before a common standard existed, you might want to connect N different external tools to M different AI applications. That meant potentially building N times M custom integrations, because every tool needed its own special, one-off connection code for every AI application that wanted to use it. This is sometimes called the "M×N problem." MCP solves it the way a universal connector or a standard electrical outlet solves a similar problem in the physical world. Once both sides agree to speak the same protocol, any MCP-compatible tool can be plugged into any MCP-compatible AI application. No custom, one-off integration work is needed for every new pairing.

It's worth being clear about what MCP governs and what it doesn't. MCP is about the protocol for exchanging context and capabilities between an AI application and external systems. It does not dictate how the AI application internally uses a language model, or how it manages that context once it has it. It is a standard for the connection itself, not a standard for how the AI on the other end of the connection thinks or reasons.

---

## 2. MCP Architecture

MCP is built around a client-server architecture. This is a very common, well-established pattern throughout the software industry, so it's worth understanding its general shape before diving into MCP's specific pieces.

At a high level, there are three main roles:

- **The host** is the AI application the person is using, such as Claude Desktop, Claude Code, or another AI-powered tool. It is the outer application a real person interacts with.
- **The MCP client** lives inside the host application. Its job is to establish and manage a dedicated connection to one specific external system. A host application creates a separate MCP client for each external server it wants to connect to. So if your AI application is connected to a file system tool, a database tool, and a search tool, it is running three separate MCP clients under the hood. Each maintains its own connection to its own server.
- **The MCP server** is the external piece. It is an independent, often lightweight program that exposes a specific set of capabilities (tools, pieces of data, reusable prompt templates) through the standardized MCP interface.

A helpful way to picture the arrangement: the host application is like a person's phone. Each MCP client is like one specific app installed on that phone (a banking app, a messaging app, a maps app). Each MCP server is like the remote service that app connects to behind the scenes. The phone (host) can run several apps (clients) at once. Each keeps its own separate connection to its own separate remote service (server), and those connections don't need to know about each other at all.

---

## 3. MCP Client

The MCP client is the component inside the host application that handles the mechanics of talking to one specific MCP server. Its job is fairly focused. It establishes the connection to its server and handles the back-and-forth of the protocol itself, such as properly formatted requests and responses. In effect, it acts as the dedicated translator and messenger between the host application's needs and that one external server.

Each MCP client has a one-to-one relationship with its server. A single client is dedicated to talking with a single server, rather than one client juggling connections to several servers. This clean separation is part of what makes the architecture modular and easy to reason about. If you want to add a new external capability to your AI application, you simply add a new client-server pair. You don't need to modify any of your existing connections.

From a beginner's perspective, it helps to think of the MCP client as something you generally don't interact with directly. It is internal, behind-the-scenes plumbing inside whatever AI application you're using. As a user, you might see its effects, such as an AI application pulling information from your Google Drive or your GitHub account. But the client doing that connecting work operates quietly under the hood.

---

## 4. MCP Server

An MCP server is the other end of the connection. It is an independent program that exposes a specific, focused set of capabilities to any MCP client that connects to it, following the standardized MCP protocol. Each server typically covers one domain of responsibility. Examples include a server dedicated to a particular database, one for a company's internal ticketing system, or one for GitHub repository access.

An important design principle behind MCP servers is that they are meant to be modular and independently maintainable:

- The people who understand a particular external system best (say, the team that runs a company's internal database) can build and maintain the MCP server for that system. They don't need to know how any particular AI application will use it.
- Developers building an AI application don't need to understand the internal details of every external system they want to connect to. Their application just needs to speak the standard MCP protocol. It can then connect to any properly built MCP server, regardless of what happens behind the scenes on that server's side.

MCP servers can run in a couple of practical setups, which becomes important later when we cover the transport layer. Some run as local processes on the same computer as the host application, which is useful for things like accessing local files. Others run as remote services accessed over the internet, which is useful for connecting to a cloud-based company service.

---

## 5. MCP Resources

Resources are one of the core, standardized things an MCP server can expose to a connected client. They represent pieces of contextual data, such as documents, individual database records, file contents, or other information that the AI model might benefit from having as background context for the conversation.

Think of resources as answering the question "what information can this server make available for the AI to read and consider?" For example, a file-system-oriented MCP server might expose the contents of specific files as resources. A database-oriented MCP server might expose specific database records or query results. This connects directly back to the RAG and knowledge-memory concepts from earlier in this series. Resources are a standardized way for an MCP server to say "here's some relevant data you might want to pull into your context." They play a very similar role to the documents and chunks discussed in the RAG explanations, now exposed through a consistent, standardized MCP interface instead of a custom, one-off integration.

It's worth distinguishing resources from tools, covered next. Resources are about providing data and information for the AI to read and consider. Tools are about providing actions the AI can take and execute. Roughly speaking, resources are things to know, and tools are things to do.

---

## 6. MCP Prompts

Prompts, as an MCP concept, are reusable, pre-defined prompt templates that an MCP server can expose to a connected client. Instead of a developer or user writing a well-crafted prompt from scratch every time they want an AI to perform a common task well, a server can provide a ready-made, well-designed template for that task. The host application can then surface it and offer it to the user.

Think of this as a shared library of good, proven ways to ask an AI to do something specific within a particular server's domain. For example, a server built around code review might expose a carefully crafted prompt template that guides an AI through a thorough, well-structured code review. That saves each user from working out and writing a good code-review prompt on their own, every time they want one.

This MCP primitive is less central to everyday usage than tools and resources, but it serves a valuable purpose. It lets the people who deeply understand a particular domain, such as the maintainers of a specific service, share their accumulated expertise about how to prompt an AI effectively in that domain. That expertise is packaged and made available through the same standardized protocol, instead of living informally in someone's head or in a scattered set of tips and tricks.

---

## 7. MCP Tools

Tools are very likely the most commonly used and most immediately impactful of MCP's core primitives. They connect directly back to the earlier Tool Calling explanation. An MCP server can expose specific, executable tools, such as commands or actions, that the connected AI application can invoke. This uses the same fundamental function-calling mechanism described earlier, delivered through the standardized MCP interface instead of a custom integration.

Tools are the piece that turns MCP from being only about providing background information into something that lets an AI application take real, concrete actions. A GitHub-oriented MCP server, for example, might expose tools like "create a new issue," "search for a specific pull request," or "add a comment to an existing issue." These are real, executable actions with clearly defined inputs, exposed in a standardized way that any properly connected MCP client can discover and use correctly.

A powerful aspect of this design is dynamic discovery. An MCP client doesn't need hardcoded, advance knowledge of exactly which tools a server offers. Instead, it can ask the server at connection time, "what tools do you offer?" The server responds with a clear, structured description of each available tool. This means a server's tools can evolve and expand over time, and any connected client automatically becomes aware of new capabilities. It doesn't need to be reprogrammed or updated in advance.

---

## 8. Transport Layer

The transport layer is the part of MCP's design responsible for physically moving messages back and forth between a client and a server. It handles the practical mechanics of "how do these bytes of data get from one place to the other." This is separate from the "data layer," which defines what those messages mean and how they are structured.

This separation is a useful design choice, and it mirrors a similar separation in how the regular web works. The meaning and structure of a web request is defined somewhat independently from the network mechanism that carries it. By keeping these two concerns separate in MCP's design, the same core protocol (the same tools, resources, and prompts, structured in the same standardized way) can be delivered over different underlying transport mechanisms. Which one makes the most sense depends on the situation, such as whether the client and server are on the same computer, or talking across the internet.

Underneath all of the transport options, MCP messages are structured using a well-established, standard messaging format called JSON-RPC 2.0. It is a simple, widely used, easy-to-inspect and easy-to-debug way of formatting requests and responses as structured data. Knowing that this consistent, shared message format sits under every transport helps make clear that switching between transports is about "how the message physically travels," not "what the message contains or means."

---

## 9. stdio Transport

stdio transport (short for "standard input/output") is the transport option designed for situations where the MCP client and the MCP server both run locally, on the same computer. Instead of communicating over a network connection, they communicate through a computer's most basic input and output data streams. The client and server processes talk to each other very directly and locally, with no network involved at all.

This matters in practice for a couple of reasons:

- **Fast and simple.** There is no network communication, because everything happens directly between two programs on the same machine.
- **A natural fit for local resources.** It suits MCP servers that need access to local resources, such as a server that reads and writes to your local file system, or one that interacts with other software installed on your own computer. In this setup, the server runs right on your machine, alongside the host application.

The tradeoff is that stdio transport is inherently local only. It isn't designed for situations where the client and server need to communicate across the wider internet, connecting to a separate, remote computer or service. For that situation, a different transport option is needed, which brings us to the next topic.

---

## 10. SSE Transport (and Streamable HTTP)

SSE stands for Server-Sent Events. It is a transport that MCP originally used for situations where the client and server communicate over a network, meaning the server might run remotely, on a different machine from the client.

The core idea behind SSE is that it lets a server continuously push a stream of individual messages to a connected client over an ordinary web connection. This suits the ongoing, streaming communication that MCP interactions often involve. One example is streaming back the incremental progress or output of a longer-running tool call, instead of the client waiting in silence for one final, complete response.

It's important to know, as a beginner learning this space today, that this original SSE-based transport has since been replaced. A later revision of the MCP specification (the March 2025 version) replaced the old HTTP+SSE transport with a more flexible transport called **Streamable HTTP**. It has become the standard way of doing remote, network-based MCP communication. The old HTTP+SSE approach has been formally marked as deprecated, so new projects should use Streamable HTTP instead. Streamable HTTP uses a single, ordinary HTTP endpoint. It can still use streaming where it helps, but it works with standard web tools more easily, including standard authentication.

The specification has continued to evolve since then. A newer revision (from July 2026) changes Streamable HTTP further, making it stateless so that each request is self-contained. Since a protocol like this keeps changing, if you are building something with MCP transports today, check the current official MCP documentation directly. Don't rely only on a general understanding that may be out of date.

---

## 11. Authentication

Authentication is the process of an MCP client and server reliably verifying each other's identity. It specifically verifies that a client is authorized to access a server's capabilities and data, before any real communication or data exchange is allowed to proceed.

This matters enormously in practice, because MCP servers are very often gateways to sensitive systems and data, such as a company's private internal database, someone's personal email account, or a company's confidential file storage. Without a properly implemented authentication mechanism, anyone who managed to connect to a server could potentially gain access to information or capabilities they were never supposed to have. That would be a serious security problem.

For local, stdio-based connections, authentication is often less of a central concern. The whole communication is confined to a single computer, and being able to run a program on your own machine already implies a degree of trust. For remote, network-based connections, proper authentication becomes much more critical. MCP's design here draws on well-established, existing web authentication standards, instead of inventing something new. In particular, MCP's authorization framework is based on OAuth 2.1, the widely used standard behind "sign in with..." style permissions. This is a sensible choice, since these standards have been tested, refined, and validated over many years of real-world use across the software industry.

---

## 12. Security

Security, considered more broadly than authentication alone, covers the full range of considerations involved in making sure MCP connections can't be exploited or misused in harmful ways. It goes well beyond the narrower question of confirming who is on each end of a connection.

A few important security considerations are especially worth understanding in the MCP context:

- **Scope and permissions.** A well-designed MCP server should expose only the specific, narrow set of tools and data that a client legitimately needs. It shouldn't expose overly broad, unnecessarily powerful access as a matter of convenience.
- **Validating inputs carefully.** A connected AI model is ultimately the one deciding what inputs get sent to a tool call. So a well-designed server needs to validate those inputs itself, on its own end. It shouldn't blindly trust that whatever the model sends will always be safe, well-formed, and appropriate. This connects directly back to the prompt injection risk discussed in earlier explanations. An AI model can be tricked or manipulated, whether through cleverly crafted user input or through poisoned external content it reads, into requesting a harmful action through a tool call. A secure server needs real safeguards that don't rely solely on the AI model always behaving correctly.

There is also an important, broader trust question. MCP servers can, in principle, be built and published by anyone. Connecting your AI application to an unfamiliar, unvetted third-party MCP server therefore carries real risk. You are effectively granting that server's code some degree of access and trust. Just as installing an unfamiliar, unvetted app on your phone carries inherent risk, connecting to an unvetted MCP server carries a similar kind of risk. This is why it matters to use MCP servers from trusted, well-established, reputable sources, instead of casually connecting to any unfamiliar server you come across.

---

## 13. Enterprise MCP Design

Enterprise MCP design covers the additional considerations that come into play when a large organization wants to deploy and use MCP at meaningful scale, across many internal teams, systems, and users. This is different from one individual developer experimenting with a small handful of tools for personal use.

A few considerations become more important at this larger, organizational scale:

- **Centralized governance.** A large organization generally wants deliberate control and clear visibility over which MCP servers its employees are allowed to connect to. It doesn't want each employee independently connecting to whatever unvetted servers they happen to come across.
- **Access control scoped to each individual user.** A well-designed enterprise MCP setup ensures that an employee connecting through the organization's systems can only access the specific data and tools they are authorized to use for their role. They shouldn't automatically get identical, blanket access to everything a server exposes.
- **Auditability.** Being able to track and review which tools were called, by which user, and when, becomes important for both security oversight and regulatory compliance. This is especially true in larger, more heavily regulated organizations and industries.
- **Reliability and scalability.** An MCP server meant to serve an entire large organization needs to be built to handle a much higher, more sustained volume of simultaneous connections and requests, without breaking down or becoming unreliable under that load.

Taken together, these enterprise considerations reflect a familiar, recurring theme in this series. The same core technology or protocol that works well for a small, simple prototype often needs real, additional engineering discipline layered on top before it is robust enough for reliable, safe, large-scale production use within a serious organization.
