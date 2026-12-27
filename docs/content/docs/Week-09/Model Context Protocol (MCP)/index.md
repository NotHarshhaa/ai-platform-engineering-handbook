---
title: "Model Context Protocol (MCP)"
description: "Connect AI applications to external tools and data sources using the standardized Model Context Protocol client-server architecture."
weight: 81
toc: true
---

## The Big Picture First

The previous page gave agents memory. This page is about connecting agents to the **outside world**: files, databases, GitHub, Slack, company systems, and much more.

Here's the problem. You want your AI app to use your company's ticketing system. You write custom code to connect them. Then you want it to use GitHub, so you write more custom code. Then another team builds a different AI app and wants the same connections, so they write it all again.

With 5 AI apps and 10 tools, that's up to **5 × 10 = 50** separate custom integrations. This is often called the **M×N problem**.

**MCP (Model Context Protocol)** fixes this with one standard way for AI apps and tools to talk to each other. Each tool builds **one** MCP server. Each AI app supports MCP **once**. Then any MCP app can use any MCP tool:

```text
Without MCP:  5 apps × 10 tools = 50 custom integrations
With MCP:     5 apps + 10 tools = 15 standard pieces
```

The best everyday analogy is **USB-C**. Before it, every device had its own charger and cable. Now one standard port works with many devices from many makers. MCP aims to be that standard port for connecting AI apps to tools and data.

A quick note on where MCP comes from: it was introduced by Anthropic in late 2024 as an open standard and quickly adopted across the industry. It's now developed in the open under the Linux Foundation's Agentic AI Foundation, and supported by many AI apps and tool vendors.

> **A note on page order:** MCP is mostly a standard way to deliver **tools** to an AI app. The next page, **Tool Calling**, explains in depth how a model actually decides to use a tool. For this page, you only need the basic idea: the model can output a structured request like "call `get_weather` with `city = Paris`," and the application runs it and gives the result back.

---

## 1. MCP Fundamentals

MCP is an **open protocol**: a publicly available, standardized set of rules for how AI applications get **context** (data) and **capabilities** (tools) from external systems.

The word "protocol" matters. **HTTP** is the protocol that lets any web browser talk to any website, no matter who built either. MCP does the same for AI apps and external tools.

It's also important to know what MCP **does not** cover:

| MCP **does** define | MCP **does not** define |
|---|---|
| How an AI app discovers what a tool server offers | Which language model the app uses |
| How requests and results are formatted and sent | How the model reasons or decides |
| How connections are authorized | How the app manages context internally |

MCP is a standard for the **connection**, not for how the AI on either end thinks.

---

## 2. MCP Architecture

MCP uses a **client-server architecture**, a very common pattern in software. There are three roles:

- **Host:** the AI application the person actually uses, such as Claude Desktop, Claude Code, an IDE with AI features, or your own agent app.
- **MCP client:** a component **inside** the host that manages a connection to **one** MCP server. The host creates one client per server. Connected to a file system server, a database server, and a search server? That's three clients running inside the host.
- **MCP server:** an external program that offers capabilities (tools, data, and prompt templates) through the MCP standard.

```text
┌──────────── HOST (e.g. Claude Desktop) ────────────┐
│                                                     │
│  MCP client A ──────────────► MCP server: Files     │
│  MCP client B ──────────────► MCP server: GitHub    │
│  MCP client C ──────────────► MCP server: Database  │
│                                                     │
└─────────────────────────────────────────────────────┘
```

A helpful picture: the **host is your phone**. Each **MCP client is an app** on the phone (banking, messaging, maps). Each **MCP server is the remote service** that app talks to. The phone runs many apps at once, and each app keeps its own separate connection to its own service. The apps don't need to know about each other.

---

## 3. MCP Client

The **MCP client** lives inside the host and handles the details of talking to **one** MCP server: opening the connection, sending correctly formatted requests, and receiving responses. It's the dedicated messenger between the host and that server.

Each client has a **one-to-one** relationship with its server. This keeps things modular. To add a new capability to your AI app, you add a new client-server pair, and your existing connections don't change at all.

As a user, you rarely deal with clients directly. They're behind-the-scenes plumbing. Usually you just add a server to your app's settings, and the app creates the client for you. In Claude Desktop, for example, that's a small JSON config:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/alex/projects"]
    }
  }
}
```

This tells the host: "start this file system server, limit it to the `projects` folder, and connect a client to it."

---

## 4. MCP Server

An **MCP server** is an independent program that offers a focused set of capabilities to any MCP client that connects. Each server usually covers **one area**: a particular database, a ticketing system, GitHub, a company's internal API, and so on.

The design goal is **modularity**:

- The people who know a system best (say, the team that runs the company database) build and maintain its MCP server, without needing to know which AI apps will use it.
- AI app developers don't need to know the internals of every system. They just speak MCP and can connect to any well-built server.

Building a simple server is surprisingly short. Here's an example using the official Python SDK:

```python
from mcp.server import MCPServer      # SDK version 2 and later

mcp = MCPServer("weather")

@mcp.tool()
def get_weather(city: str) -> str:
    """Get the current weather for a city."""
    # In a real server, call a weather API here
    return f"It is 18°C and cloudy in {city}."

if __name__ == "__main__":
    mcp.run()   # serves the tool over MCP
```

(Older tutorials write `from mcp.server.fastmcp import FastMCP`. That's version 1 of the SDK, where the same class had a different name. The rest of this example is unchanged.)

The function's name, type hints, and docstring are automatically turned into a tool description that any MCP client can discover.

Servers run in two main setups:

- **Local:** running on the same computer as the host (good for local files and local apps).
- **Remote:** running as a service over the internet (good for cloud and company services).

The **transport layer** section below explains how each setup communicates.

---

## 5. MCP Resources

An MCP server can offer three main kinds of things, often called **primitives**: **resources**, **prompts**, and **tools**. Let's start with resources.

**Resources** are pieces of **data** the AI can read as background context: file contents, database records, documents, query results, and so on. Each resource is identified by a URI, such as `file:///reports/q3.md` or `postgres://crm/customers/4512`.

Resources answer the question: **"What information can this server make available for the AI to read?"** They play a similar role to the documents and chunks in RAG (Week 7), just delivered in a standard MCP way instead of a custom integration.

---

## 6. MCP Prompts

**Prompts** in MCP are **reusable prompt templates** that a server offers. Instead of every user writing a good prompt from scratch, the server provides a well-designed template, and the host can show it to the user (often as a menu option or slash command).

For example, a code-review server might offer a `review_pull_request` prompt that walks the AI through a thorough, structured review: checking correctness, security, tests, and style. Users just pick it and fill in the pull request number.

This primitive is used less than tools and resources, but it's valuable: it lets the experts on a system **share their best way of prompting for it**, through the same standard protocol.

---

## 7. MCP Tools

**Tools** are the most widely used MCP primitive. They're **actions** the AI can take: creating a GitHub issue, searching tickets, running a database query, sending a message.

Here's the easy way to remember the difference:

| Primitive | Simple idea | Who usually decides to use it | Example |
|---|---|---|---|
| **Resources** | Things to **know** | The app or user picks them | Contents of `README.md` |
| **Prompts** | Ways to **ask** | The user picks them | "Review this pull request" template |
| **Tools** | Things to **do** | The model decides to call them | `create_issue(title, body)` |

A key feature is **dynamic discovery**. The client doesn't need to know in advance which tools a server has. It simply asks, and the server replies with a structured description of each tool:

```jsonc
// Client asks: what tools do you have?
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }

// Server replies:
{ "jsonrpc": "2.0", "id": 1, "result": { "tools": [
  { "name": "create_issue",
    "description": "Create a new GitHub issue in a repository",
    "inputSchema": { "type": "object",
      "properties": { "repo": {"type": "string"}, "title": {"type": "string"},
                      "body": {"type": "string"} },
      "required": ["repo", "title"] } }
]}}
```

Later, when the model decides to use it, the client sends a `tools/call` request with the arguments. Because tools are discovered at runtime, a server can add new tools, and connected apps can use them without being reprogrammed.

(How the model decides **which** tool to call, and with what inputs, is the subject of the next page.)

---

## 8. Transport Layer

MCP separates two concerns:

- **The data layer:** **what** the messages mean and how they're structured.
- **The transport layer:** **how** the messages physically travel between client and server.

This is like sending a letter: what you write in the letter doesn't change whether you post it, hand-deliver it, or courier it. Keeping these separate means the same tools, resources, and prompts can travel over different transports, depending on whether the server is local or remote.

Underneath every transport, MCP messages use **JSON-RPC 2.0**, a simple, widely used format for requests and responses written as JSON (you saw it in the `tools/list` example above). It's easy to read and debug, and it's the same no matter which transport carries it.

---

## 9. stdio Transport

**stdio transport** ("standard input/output") is for when the client and server run on the **same computer**. The host starts the server as a child process, then they talk through the process's basic input and output streams. There's no network involved at all.

Why use it?

- **Fast and simple:** no network, no ports, no web server.
- **A natural fit for local things:** reading and writing local files, controlling apps on your own machine.

The Claude Desktop config example earlier uses stdio: the host runs `npx ... server-filesystem` and talks to it directly.

**Trade-off:** stdio is **local only**. It can't connect to a server running on another machine. For that, you need the next transport.

---

## 10. SSE Transport (and Streamable HTTP)

For **remote** servers, MCP needs a network transport. This area has changed several times, so it helps to know the history:

| Spec version | Remote transport | Status |
|---|---|---|
| **2024-11-05** (original) | **HTTP + SSE** (Server-Sent Events: the server pushes a stream of messages over a normal web connection) | Now deprecated |
| **2025-03-26** | **Streamable HTTP**: one ordinary HTTP endpoint that can still stream responses when useful, and works well with standard web tooling and authentication | Became the standard |
| **2026-07-28** | Streamable HTTP made **stateless**: each request stands on its own, with no long-lived session | Latest revision |

The **2026-07-28** revision is a big change. It removed the old start-up handshake and session IDs, so every request is self-contained. It also added standard headers (such as `Mcp-Method`) so load balancers and gateways can route requests without reading the message body. This makes remote MCP servers much easier to scale behind load balancers, like any other stateless web service. It's a **breaking change**, though: newer servers and older clients may not work together.

What this means for you as a beginner:

- For **new** remote servers, use **Streamable HTTP**, not the old HTTP+SSE transport.
- MCP is still evolving quickly, so **check the official MCP specification and SDK docs** for the current version before building. Don't rely only on a tutorial that may be out of date.

---

## 11. Authentication

**Authentication** means the client and server confirm who they're dealing with, and that the client is **allowed** to use the server's tools and data, before anything sensitive is shared.

This matters a lot. MCP servers are often doorways to sensitive systems: a company database, someone's email, confidential files. Without proper authentication, anyone who could connect might reach things they were never meant to.

| Connection type | Authentication approach |
|---|---|
| **Local (stdio)** | Usually lighter. Everything runs on your own machine, and being able to start programs there already implies trust. Secrets like API keys are often passed in as environment variables. |
| **Remote (HTTP)** | Essential. MCP's authorization is based on **OAuth 2.1**, the same well-tested standard behind "Sign in with…" buttons. The user approves access, and the client receives a token with limited permissions. |

Using an established standard like OAuth, instead of inventing something new, is a sensible choice. It has been tested in real-world use for many years.

---

## 12. Security

Security is broader than authentication. Authentication answers "who are you?" Security also asks "even if you're allowed in, could this connection be misused?"

Key points:

- **Least privilege.** A server should expose only the tools and data a client actually needs. A reporting assistant needs `read_sales_data`, not `delete_table`.
- **Validate every input on the server.** The model decides what arguments to send to a tool, and models can be **tricked**. A malicious instruction might be hidden in a user message or in a document the agent reads (called **prompt injection**, covered in depth in Week 12). So a server must check inputs itself and never assume the model is always behaving correctly.
- **Be careful with tool results too.** Data returned from a server goes straight into the model's context, so a compromised or malicious server can try to inject instructions that way.
- **Ask a human for risky actions.** Many hosts ask the user to approve tool calls, especially ones that change or delete things.

There's also a bigger **trust** question. Anyone can publish an MCP server. Connecting to an unknown server is like installing an unknown app on your phone: you're giving its code some access and trust. Use servers from **trusted, reputable sources**, check what permissions they ask for, and be cautious with anything unfamiliar.

---

## 13. Enterprise MCP Design

When a large company uses MCP across many teams and thousands of employees, new needs appear that a single developer experimenting at home doesn't have:

| Need | What it means | Example |
|---|---|---|
| **Central governance** | The company controls which MCP servers are approved | An internal catalog of approved servers. Unknown servers are blocked. |
| **Per-user access control** | Each person gets only the access their role allows | A sales rep's agent can read their own accounts, not the whole CRM. |
| **Auditability** | Record which tools were called, by whom, and when | Needed for security investigations and compliance. |
| **Reliability and scale** | Servers must handle many users at once without failing | Run remote servers behind load balancers, made easier by the stateless 2026 transport. |

Many companies put an **MCP gateway** in front of their servers. It's a central point that handles authentication, permissions, logging, and rate limits for all MCP traffic, similar to the AI gateway you'll meet in Week 11.

This is a theme you'll see again and again in this course: a technology that's easy to try in a prototype needs extra **engineering discipline** (governance, access control, logging, scaling) before it's safe to run across a whole organization.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **MCP** | One open standard for connecting AI apps to tools and data, solving the M×N problem |
| **Host / client / server** | The app you use / its connector for one server / the external program offering capabilities |
| **Resources** | Data the AI can read |
| **Prompts** | Reusable prompt templates |
| **Tools** | Actions the AI can take, discovered at runtime |
| **JSON-RPC 2.0** | The message format under every transport |
| **stdio** | Local transport: same machine, no network |
| **Streamable HTTP** | Remote transport, stateless since the 2026-07-28 revision |
| **Authentication** | OAuth 2.1 for remote servers |
| **Security** | Least privilege, server-side validation, trusted sources only |
| **Enterprise design** | Governance, per-user access, audit logs, scale |

The key idea: **MCP lets you build a connection once and reuse it everywhere**, like a universal port for AI.

Next, in **Tool Calling**, we look at the other side of that connection: how a model actually decides to use a tool, how its requests are structured, the main kinds of tools agents use, and how to handle tool failures gracefully.
