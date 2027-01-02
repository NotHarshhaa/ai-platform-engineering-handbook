---
title: "Building an AI Agent Step by Step"
description: "Build a working AI agent in plain Python, test it without a real model, then add saved state and human approval with LangGraph."
weight: 73
toc: true
---

## The Big Picture First

You know what an agent is, which patterns exist, and which frameworks people use. On this page you **build one**: first in plain Python, then with LangGraph.

Why build it by hand, if frameworks exist? Think of learning to drive. You could start with an automatic car. But someone who understands the clutch knows what's wrong when the car jerks. When an agent in a framework misbehaves, you'll know where to look, because you've written that part yourself.

> **Our example:** a support agent for a small shop. It looks up orders and gives refunds.

| Step | We add | Because |
|---|---|---|
| 1 | Tools | The agent must be able to do things |
| 2 | Tool descriptions | The model must know what it can use |
| 3 | The loop | One step is rarely enough |
| 4 | A test without a real model | You want to check it for free, in a second |
| 5 | A real model | Now it can think |
| 6–7 | LangGraph, with human approval | Large refunds need a person, and the program must survive a restart |

Steps 1 to 4 need only Python. Put them in one file, `agent.py`.

---

## 1. Write the Tools

A **tool** is an ordinary function. These two use a dictionary where a real shop would use a database:

```python
import json

ORDERS = {"A17": {"status": "delivered", "total": 40}}
REFUNDS = {}

def get_order(order_id: str) -> dict:
    if order_id not in ORDERS:
        raise ValueError(f"No order {order_id}. Ask the customer to check the number.")
    return ORDERS[order_id]

def issue_refund(order_id: str, amount: float) -> dict:
    if not 0 < amount <= get_order(order_id)["total"]:
        raise ValueError("The refund must be above 0 and no more than the order total.")
    REFUNDS[order_id] = amount              # same order twice = one refund
    return {"refunded": amount}

TOOLS = {"get_order": get_order, "issue_refund": issue_refund}
```

Three habits are already visible here:

- **The rule lives in the code, not in the prompt.** Even if someone talks the model into refunding $4,000, the function refuses.
- **Error messages help the model.** "Ask the customer to check the number" tells it what to do next. "KeyError" doesn't.
- **Running it twice does no harm.** Agents repeat themselves, so this matters.

---

## 2. Describe the Tools to the Model

The model never sees your Python code. It sees only a name, a description, and the inputs:

```python
def schema(name, description, properties):
    return {"type": "function", "function": {
        "name": name, "description": description,
        "parameters": {"type": "object", "properties": properties, "required": list(properties)}}}

SCHEMAS = [
    schema("get_order", "Get the status and total of one order by its ID, e.g. 'A17'.",
           {"order_id": {"type": "string"}}),
    schema("issue_refund", "Refund a customer. Always call get_order first.",
           {"order_id": {"type": "string"}, "amount": {"type": "number"}}),
]
```

Write a description the way you'd explain the task to a new colleague. When an agent picks the wrong tool, **improve the description first**. It's the cheapest fix there is.

---

## 3. Write the Loop

First, a function that runs one requested tool, and turns every problem into text the model can read:

```python
def run_tool(call: dict) -> str:
    name = call["function"]["name"]
    if name not in TOOLS:
        return f"Error: there is no tool called {name}."
    try:
        arguments = json.loads(call["function"]["arguments"])
        return json.dumps(TOOLS[name](**arguments))
    except (ValueError, TypeError) as error:
        return f"Error: {error}"             # the model reads this and can try again
```

And here's the agent itself:

```python
def run_agent(goal: str, call_model, max_steps: int = 8) -> str:
    messages = [
        {"role": "system", "content": "You are a support agent for a small shop. Be brief."},
        {"role": "user", "content": goal},
    ]
    for step in range(max_steps):
        reply = call_model(messages)
        messages.append(reply)
        if not reply.get("tool_calls"):
            return reply["content"]           # no tool wanted: this is the answer
        for call in reply["tool_calls"]:
            result = run_tool(call)
            print(f"step {step + 1}: {call['function']['name']} -> {result}")
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    return "Stopped: step limit reached."
```

That's a complete agent. Everything you read about on the first page this week is here:

| Idea | In the code |
|---|---|
| **Short-term memory** | The `messages` list |
| **Reasoning** | `call_model(messages)` |
| **Acting** | `run_tool(call)` |
| **Observing** | Adding the result to `messages` |
| **Knowing when to stop** | No tool wanted, or `max_steps` reached |

Never leave out `max_steps`. An agent without a limit can repeat the same call all night, and you pay for every one.

---

## 4. Test It Without a Real Model

`run_agent` receives the model as an argument. So a test can hand it a **fake** one that plays back prepared replies:

```python
def scripted_model(replies):
    """A fake model that plays back prepared replies, one per call."""
    remaining = iter(replies)
    return lambda messages: next(remaining)

def wants(name, **arguments):
    return {"role": "assistant", "tool_calls": [{"id": f"call_{name}", "type": "function",
            "function": {"name": name, "arguments": json.dumps(arguments)}}]}

fake = scripted_model([
    wants("get_order", order_id="A71"),           # a typo: the tool returns an error
    wants("get_order", order_id="A17"),           # the model corrects itself
    wants("issue_refund", order_id="A17", amount=40),
    {"role": "assistant", "content": "I've refunded $40 for order A17."},
])
print(run_agent("My order A17 arrived broken. I want my money back.", fake))
assert REFUNDS == {"A17": 40}                     # check the result, not the claim
```

```text
step 1: get_order -> Error: No order A71. Ask the customer to check the number.
step 2: get_order -> {"status": "delivered", "total": 40}
step 3: issue_refund -> {"refunded": 40}
I've refunded $40 for order A17.
```

And a test for the worst case, a model that never stops:

```python
stuck = lambda messages: wants("get_order", order_id="A17")
assert run_agent("Hello", stuck, max_steps=3).startswith("Stopped")
```

These tests are free, take milliseconds, and give the same answer every time, so they can run on every commit. They check **your code**. Whether the real model makes good decisions is a different question, and that needs evals (Week 10).

---

## 5. Connect a Real Model

Only one small function is missing. This one uses the OpenAI SDK from Week 2:

```python
from openai import OpenAI

client = OpenAI()          # reads OPENAI_API_KEY from the environment

def call_model(messages):
    response = client.chat.completions.create(
        model="gpt-5-mini",                    # example name; check your provider's current list
        messages=messages,
        tools=SCHEMAS,
    )
    return response.choices[0].message.model_dump(exclude_none=True)

print(run_agent("My order A17 arrived broken. I want my money back.", call_model))
```

To change provider, you change only this function. The tools, the loop, and the tests stay the same.

Now play with it. Ask about an order that doesn't exist. Ask for a refund of $400. Ask for a poem. Read the printed steps each time. An hour of this teaches more than any article.

---

## 6. When the Simple Loop Isn't Enough

Two new wishes arrive:

1. Refunds over $100 need a **person's approval**, and that person may answer tomorrow.
2. If the server restarts in the meantime, **nothing may be lost**.

You could write this yourself: save the messages, stop, find them again, continue. That's exactly the work **LangGraph** does for you. You describe the steps as a graph, and it saves the state after each one:

```text
                    ┌── over $100 ──► ask_human ──┬─ yes ──► refund ──► end
start ──► look_up ──┤                             └─ no ───► decline ─► end
                    └── up to $100 ─► refund ──► end
```

| Word | Meaning |
|---|---|
| **State** | The shared notebook that every step reads and updates |
| **Node** | A step: an ordinary function |
| **Edge** | What comes next. A **conditional** edge decides using the state |
| **Checkpointer** | Saves the state after every step |
| **Thread** | One conversation or case, with its own ID |

---

## 7. The Same Idea in LangGraph

Install it with `pip install langgraph`. This example needs no model or API key, so you can see the mechanics clearly:

```python
from typing import TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt

class RefundState(TypedDict, total=False):
    order_id: str
    amount: float
    approved: bool
    result: str

def look_up(state: RefundState) -> dict:
    return {"amount": 250.0}                          # imagine a database call here

def ask_human(state: RefundState) -> dict:
    answer = interrupt(f"Refund ${state['amount']:.0f} for {state['order_id']}?")   # pauses here
    return {"approved": answer == "yes"}

def refund(state: RefundState) -> dict:
    return {"result": f"refunded ${state['amount']:.0f}"}

def decline(state: RefundState) -> dict:
    return {"result": "refund declined"}

graph = StateGraph(RefundState)
graph.add_node("look_up", look_up)
graph.add_node("ask_human", ask_human)
graph.add_node("refund", refund)
graph.add_node("decline", decline)

graph.add_edge(START, "look_up")
graph.add_conditional_edges("look_up", lambda s: "ask_human" if s["amount"] > 100 else "refund",
                            ["ask_human", "refund"])
graph.add_conditional_edges("ask_human", lambda s: "refund" if s["approved"] else "decline",
                            ["refund", "decline"])
graph.add_edge("refund", END)
graph.add_edge("decline", END)
```

Each node returns only what it **changed**, and LangGraph adds that to the state. Now run it, pause it, and continue:

```python
app = graph.compile(checkpointer=InMemorySaver())     # saves the state after each step
config = {"configurable": {"thread_id": "customer-42"}}

paused = app.invoke({"order_id": "A17"}, config)
print(paused["__interrupt__"][0].value)               # Refund $250 for A17?

finished = app.invoke(Command(resume="yes"), config)  # minutes or days later
print(finished["result"])                             # refunded $250
```

The `thread_id` is how LangGraph finds the right case again. Two things to know before production:

- `InMemorySaver` forgets everything when the program stops. Use a **database** checkpointer, such as the PostgreSQL one.
- After a pause, the node runs again **from its first line**. So don't send an email or charge a card above the `interrupt` line, or it will happen twice.

To build a full agent, one node calls the model, another runs the tools, and an edge loops back. It's your loop from section 3, drawn as a graph.

---

## 8. From Demo to Something You'd Trust

| Missing piece | Where you'll learn it |
|---|---|
| Remembering customers between conversations | Week 9: Memory Systems |
| Better tools, retries, and timeouts | Week 9: Tool Calling |
| Sharing tools between apps | Week 9: Model Context Protocol |
| Measuring whether it makes good decisions | Week 10: LLM & Agent Evaluation |
| Seeing every step in production | Week 10: AI Observability |
| Running it for many users | Week 11: Production-Ready Agentic System Design |
| Protecting it from attackers | Week 12: Securing AI Agents |

**Exercises**, from easy to hard:

1. Add a tool, `get_shipping_status`, and a test for it.
2. Add a cost limit next to `max_steps`.
3. Stop the agent if it asks for the same tool with the same arguments three times.
4. Move the approval step into your hand-written agent. Notice how much LangGraph was doing.
5. Replace `InMemorySaver` with a database, stop the program during the pause, and continue afterwards.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Tool** | A normal function, with its rules inside |
| **Tool description** | The only thing the model knows about your tool |
| **Agent loop** | Ask the model, run the tool, add the result, repeat |
| **Step limit** | The difference between a bug and a big bill |
| **Scripted model** | Tests your code for free, the same way every time |
| **State and checkpoints** | Pause today, continue tomorrow |
| **Interrupt** | The agent stops and asks a person |

The key idea: **an agent is a short loop around a model. Most of the engineering is in the tools, the limits, and the tests.**

That wraps up Week 8. In **Week 9**, we give agents four key capabilities in depth: **memory** systems so they can remember, the **Model Context Protocol (MCP)** for connecting to tools in a standard way, **tool calling** so they can take real actions safely, and **interoperability and computer use** so they can work with other agents and with ordinary apps.
