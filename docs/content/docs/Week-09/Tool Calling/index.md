---
title: "Tool Calling"
description: "Enable reliable function calling, dynamic tool selection, schema-constrained structured outputs, and resilient external API integrations."
weight: 82
toc: true
---

## The Big Picture First

The previous page showed how MCP delivers tools to an AI app in a standard way. This final page of Week 9 explains how a model actually **uses** tools: how it asks for them, what kinds of tools agents typically get, and what to do when tools fail.

Without tools, a language model can only **talk**. It can't check today's weather, look up your order, run a calculation exactly, or create a ticket. It only knows what was in its training data, and it can only produce text.

**Tools turn a talker into a doer.** A helpful analogy: the model is like a smart manager sitting in an office with no computer. It can't do anything itself, but it can write clear instructions on a form, such as "Please look up order 4512," and hand them to an assistant (your application). The assistant does the work and brings back the result, and the manager uses it to decide what to do next.

In Week 8 you saw that agents work in a loop: **think → act → observe**. Tool calling is the **act** step.

---

## 1. Function Calling

**Function calling** is the basic mechanism that makes all tool use possible.

Instead of only replying with plain text, the model can reply with a structured message that says: **"I want to call this function, with these inputs."**

Here's how it works, step by step:

**Step 1: You describe the available tools to the model.** Each tool gets a name, a description, and an exact specification of its inputs (usually written as JSON Schema):

```json
{
  "name": "get_weather",
  "description": "Get the current weather for a city.",
  "input_schema": {
    "type": "object",
    "properties": {
      "city":  { "type": "string", "description": "City name, e.g. 'Paris'" },
      "units": { "type": "string", "enum": ["celsius", "fahrenheit"] }
    },
    "required": ["city"]
  }
}
```

**Step 2: The model decides a tool would help**, and instead of a normal reply, it outputs a structured request:

```json
{ "type": "tool_use", "name": "get_weather", "input": { "city": "Paris", "units": "celsius" } }
```

**Step 3: Your application runs the real function** and sends the result back to the model.

**Step 4: The model uses the result** to write its final answer: "It's 18°C and cloudy in Paris right now."

In code, the whole loop looks roughly like this:

```python
while True:
    response = call_model(messages, tools=TOOLS)

    if response.wants_tool:                      # the model asked for a tool
        result = run_tool(response.tool_name, response.tool_input)   # YOUR code runs it
        messages.append(response.as_message())
        messages.append(tool_result_message(result))
    else:
        print(response.text)                     # final answer
        break
```

**The detail that trips up many beginners:** the model **never runs anything itself**. It only produces text, a special structured kind of text that says "please call this." **Your application** decides whether to run it, runs it, and reports back. (Some providers offer built-in tools they run for you, such as web search, but even then the model is only producing the request.)

That separation is very important for **safety**. Between the model's request and the real action, there's always a checkpoint where your code can **inspect, validate, or block** the call. The model has no direct, unchecked power over the world.

---

## 2. Tool Selection

**Tool selection** is the agent figuring out **which** tool to use, or whether to use one at all. With two tools it's easy. With twenty, it gets hard.

Imagine an agent with a web search tool, a calculator, a database lookup, a weather tool, a calendar tool, and fifteen more. A user asks something slightly ambiguous. The model must pick the right tool (or none), and picking wrong leads straight to a wrong answer.

What helps:

- **Clear, specific tool descriptions.** This matters more than almost anything else:

  | ❌ Vague | ✅ Clear |
  |---|---|
  | `lookup` — "Looks things up." | `get_order_status` — "Get the shipping status of a customer order by its order ID (e.g. 'ORD-4512'). Does not return payment details." |

- **Not too many tools at once.** Like a person facing a wall of 50 buttons, a model given too many tools (especially overlapping ones) chooses less reliably. One solution is the **Router pattern** from Week 8: first decide which **area** the request belongs to, then show only the tools for that area.
- **Examples and guidance in the prompt**, such as "Use `search_docs` for policy questions, and `get_order_status` for anything about a specific order."

---

## 3. Structured Outputs

**Structured outputs** means getting the model to answer in a **precise, predictable format**, with exact field names and data types, instead of free-flowing text. You met this idea in Week 2 with Pydantic.

Why does tool calling need it? Your code needs to know **exactly** what inputs the model wants to send. It can't work with "the model seems to want weather for Paris, I think." It needs:

```json
{ "city": "Paris", "units": "celsius" }
```

Structured outputs are useful beyond tools too: any time a model's output feeds directly into other software. For example, extracting data from an email:

```python
from pydantic import BaseModel

class SupportTicket(BaseModel):
    customer_email: str
    category: str          # e.g. "billing", "shipping", "technical"
    urgent: bool
    summary: str

# Many LLM APIs can enforce this schema directly, so the reply is
# guaranteed to parse into a SupportTicket instead of free text.
```

Many modern APIs offer features that **enforce** the schema, so the output is guaranteed to match. That's far more reliable than asking nicely in the prompt and hoping the format comes out right.

---

## 4. API Integration

**API integration** means connecting an agent to external **APIs**: the standard interfaces that software services offer so other programs can request data or trigger actions. You learned about APIs in Week 2 (building them with FastAPI) and Week 6 (calling LLM APIs).

The difference with agents: instead of a developer hard-coding "call this API at this exact moment," the **agent decides** when and how to call it, through function calling.

Turning an API into a good agent tool involves:

- **A clear tool description** of what the API does and what inputs it needs.
- **Secure authentication.** Many APIs need a secret key or token. Keep it in your application's configuration or a secret manager, **never** in the prompt, and never let the model see it.
- **Cleaning up the response.** Raw API responses are often huge and full of fields the model doesn't need. Trim them down to what matters:

```python
def get_order_status(order_id: str) -> dict:
    raw = orders_api.get(f"/orders/{order_id}")      # 200 fields of JSON
    return {                                         # just what the model needs
        "status": raw["fulfillment"]["status"],
        "eta": raw["fulfillment"]["estimated_delivery"],
        "carrier": raw["shipping"]["carrier_name"],
    }
```

Smaller, cleaner results mean fewer tokens, lower cost, and less chance of the model getting confused.

---

## 5. REST Tools

**REST** is the most common style for designing web APIs. Knowing it makes a huge number of real-world tools feel familiar.

REST is built around **resources** (things like "a customer," "an order," "a product"), each with its own web address, and a small set of standard actions:

| HTTP method | Meaning | Example | Risk for an agent |
|---|---|---|---|
| **GET** | Read | `GET /orders/4512` | Low: only reads data |
| **POST** | Create | `POST /tickets` | Medium: creates something |
| **PUT / PATCH** | Update | `PATCH /orders/4512` | Higher: changes data |
| **DELETE** | Remove | `DELETE /orders/4512` | Highest: often irreversible |

**REST tools** are agent tools that wrap these API calls, for example "fetch a customer's order history" (GET) or "create a support ticket" (POST).

Notice the last column. Many teams give agents **GET tools freely**, but require **human approval** for DELETE (or don't offer DELETE tools at all). That's the human-in-the-loop idea from Week 8, applied tool by tool.

---

## 6. Database Tools

**Database tools** let an agent read from, and sometimes write to, a structured database.

This is very powerful, because so much important business information lives in databases: customers, inventory, orders, analytics. A database tool lets the agent answer precise questions like **"How many units of product X are in stock right now?"**, which neither the model's training data nor a document-based RAG system could answer reliably.

But database tools need careful design:

- **Read vs. write access matters enormously.** Read-only access is far safer. Many production systems deliberately give agents **read-only** access, so a reasoning mistake can't corrupt or delete real data.
- **Query safety matters.** If the agent writes its own SQL, it might write a query that's too broad, too slow, or harmful, especially if someone manipulates it with a crafted input. Safer designs include:
  - **Specific tools** instead of open-ended SQL: `get_stock_level(product_id)` rather than `run_any_sql(query)`.
  - A **read-only database user** with access only to the tables the agent needs.
  - **Limits** on rows returned and query run time.

```python
def get_stock_level(product_id: str) -> int:
    # Parameterized query: the input can't change the SQL itself
    row = db.execute(
        "SELECT quantity FROM inventory WHERE product_id = %s", (product_id,)
    ).fetchone()
    return row[0] if row else 0
```

---

## 7. Search Tools

**Search tools** let an agent look up **current** information, most often by searching the web, or by searching a specific document collection (semantic search from Week 7).

This tackles one of the biggest limits of language models, which you saw when RAG was introduced in Week 7: a model's knowledge **stops at its training cutoff date**. It can't know today's news, current prices, or the latest version of a library. A search tool lets the agent fetch fresh information exactly when it needs it.

A typical search tool:

1. takes a text query that the agent writes,
2. sends it to a search engine or knowledge source,
3. returns a list of results (titles, snippets, links) for the agent to read and use.

The advanced RAG techniques from Week 7 apply here too:

- **Query transformation:** rewrite a vague question into a better search query ("that new python thing for packages" → "uv Python package manager").
- **Re-ranking:** reorder the results so the most relevant ones come first.

The difference is that here, the **agent itself** decides when to search and what to search for, as part of a larger task.

---

## 8. Browser Tools

**Browser tools** let an agent control a real web browser. A search tool **reads** pages. A browser tool can **interact** with them: click buttons, fill in and submit forms, scroll, log in, and move from page to page, just like a person.

This greatly expands what an agent can do: submit a contact form, add an item to a basket, or work through a multi-step process on a website that has no API.

But browser tools add real challenges:

- **Websites are messy and change often.** The agent must reliably find the right button or field, even when the page layout changes. (Libraries like Playwright are commonly used under the hood to control the browser.)
- **Real-world consequences.** A browser agent can make real purchases or change real account settings. So **human approval** before important actions (Week 8's human-in-the-loop pattern) is especially important here.
- **Untrusted content.** Web pages can contain hidden text written specifically to trick AI agents (prompt injection, covered in Week 12). Everything a browser agent reads should be treated as untrusted.

---

## 9. File System Tools

**File system tools** let an agent read, create, edit, move, and organize files and folders.

They're essential for agents that work with documents or code. A coding agent reads source files, edits them, and creates new ones. A document-processing agent reads through a folder of reports, summarizes them, and organizes them.

As with database tools, **scope** matters a lot. A well-designed system limits which files and folders the agent can touch, for example **only the project folder**, not the whole computer:

```python
from pathlib import Path

PROJECT_ROOT = Path("/workspace/my-project").resolve()

def safe_path(user_path: str) -> Path:
    path = (PROJECT_ROOT / user_path).resolve()
    if not path.is_relative_to(PROJECT_ROOT):          # blocks tricks like "../../etc/passwd"
        raise PermissionError("Access outside the project folder is not allowed")
    return path
```

This protects against both honest mistakes by the agent and deliberate attempts to trick it into reading or changing something it shouldn't.

---

## 10. Code Execution

**Code execution tools** let an agent **write and run real code** and see the actual result, instead of only reasoning about what the code would do.

Why is this so useful? Language models aren't calculators. They generate text based on patterns, so they can make small mistakes in arithmetic and multi-step logic, because they're **guessing** the answer instead of **computing** it. With code execution, the agent can write a script and get an exact, verified answer:

```text
User: What's the average order value for these 2,000 orders? (CSV attached)

Without code execution: the model "estimates" — often wrong.
With code execution:    the model writes
                          import pandas as pd
                          df = pd.read_csv("orders.csv")
                          print(df["total"].mean())
                        → 47.83   (exact)
```

Code execution must always run in a **sandbox**: an isolated, restricted environment (like a locked-down container, Week 1) with limited CPU, memory, time, file access, and network access. That's because unrestricted code could, in principle, do almost anything on the machine running it. Code execution is one of the **most powerful and most risky** tools you can give an agent, so containment is essential.

---

## 11. Error Recovery

In real systems, tools fail **all the time**: a website is down, an API returns an error, a search finds nothing, or code the agent wrote has a bug.

A badly designed agent crashes or gets stuck. A well-designed agent **expects** failures and handles them calmly.

Good error recovery needs two things:

**1. Recognizing what kind of result came back.** These are very different:

| Result | What it means | Sensible reaction |
|---|---|---|
| `[]` (no results) | The tool worked. There's just nothing there. | Try a different search, or tell the user nothing was found |
| `503 Service Unavailable` | The tool failed, probably temporarily | Wait and retry |
| `400 Invalid order ID format` | The agent sent a bad input | Fix the input and try again |
| `403 Forbidden` | The agent isn't allowed to do this | Don't retry. Explain or escalate to a human |

**2. Deciding what to do next.** Try a different approach, retry, or honestly tell the user that this part can't be done right now. What it should **never** do is quietly give up, or worse, **make up an answer** to hide the failure.

A useful habit is to return errors to the model as **clear, readable messages**, not crashes, so it can reason about them:

```python
try:
    result = get_order_status(order_id)
except OrderNotFound:
    result = {"error": f"No order found with ID {order_id}. Ask the user to check it."}
```

This connects to the **Reflection pattern** from Week 8: after each action, the agent checks whether it actually worked, and uses that to decide its next step, instead of charging ahead as if everything went to plan.

---

## 12. Retry Strategies

**Retry strategies** answer a specific question: **when, and how, should a failed action be tried again?**

Not every failure deserves a retry:

- **Transient failures** are temporary and will probably succeed if you try again shortly. Examples: a briefly overloaded service (`503`), a rate limit (`429`), a network blip, or a timeout.
- **Persistent failures** won't change no matter how many times you retry. Examples: invalid input (`400`), missing permissions (`403`), or something the tool simply can't do.

Good practice:

- **Only retry transient failures.**
- **Use exponential backoff:** wait longer after each attempt (for example 1s, then 2s, then 4s) so you don't hammer a struggling service. Adding a little random "jitter" stops many clients from retrying at exactly the same moment.
- **Cap the number of attempts**, so a permanently broken action doesn't loop forever, burning time and money.

```python
import random
import time

RETRYABLE = {429, 500, 502, 503, 504}

def call_with_retry(fn, max_attempts=4):
    for attempt in range(max_attempts):
        try:
            return fn()
        except ApiError as e:
            if e.status not in RETRYABLE or attempt == max_attempts - 1:
                raise                                   # persistent error, or out of attempts
            time.sleep(2 ** attempt + random.random())  # backoff: ~1s, 2s, 4s (+ jitter)
```

**One important caution:** be careful retrying actions that **change** things, such as creating an order, sending an email, or charging a payment. If the first attempt actually succeeded but the confirmation got lost, a retry could create a **duplicate**. The fix is to design such operations to be **idempotent**, meaning doing them twice has the same effect as doing them once (often by sending a unique request ID the server can recognize). You'll see this idea again in Week 11's production agentic system design.

---

## Putting It All Together

| Concept | Key idea |
|---|---|
| **Function calling** | The model asks for a tool in a structured way. Your code runs it and can check it first. |
| **Tool selection** | Clear descriptions and fewer, focused tools lead to better choices |
| **Structured outputs** | Exact, schema-checked formats that software can trust |
| **API integration** | Secure keys, trimmed responses, clear descriptions |
| **REST tools** | GET is low risk. DELETE needs care or approval. |
| **Database tools** | Prefer read-only, specific tools, and parameterized queries |
| **Search tools** | Fresh information beyond the training cutoff |
| **Browser tools** | Real interaction, so real risk: use human approval |
| **File system tools** | Restrict access to the folders the agent actually needs |
| **Code execution** | Exact answers, but only inside a sandbox |
| **Error recovery** | Recognize the error type and never make up an answer |
| **Retry strategies** | Retry only transient errors, with backoff and a cap, and beware duplicates |

The key idea: **tools give agents real power, so every tool needs a clear purpose, a limited scope, and a plan for when it fails.**

That wraps up Week 9. Your agents can now remember (memory), connect to tools in a standard way (MCP), and take actions (tool calling). In **Week 10**, we look at running them in production: how to observe what they're doing, add guardrails so they stay safe, and use LLMOps practices to improve them without breaking things.
