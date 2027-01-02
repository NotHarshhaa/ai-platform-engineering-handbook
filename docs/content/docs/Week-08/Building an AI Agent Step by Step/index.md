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

### Try the tools by hand first

Before any AI is involved, call the functions yourself, with good **and** bad input:

```python
print(get_order("A17"))                       # {'status': 'delivered', 'total': 40}

for order_id, amount in [("A71", 40), ("A17", 400), ("A17", -5)]:
    try:
        issue_refund(order_id, amount)
    except ValueError as error:
        print(order_id, amount, "->", error)
# A71 40 -> No order A71. Ask the customer to check the number.
# A17 400 -> The refund must be above 0 and no more than the order total.
# A17 -5 -> The refund must be above 0 and no more than the order total.
```

It looks too simple to bother with. But when the agent misbehaves later, you'll know for sure that the tools aren't the problem, and that halves the search.

### How big should one tool be?

Think of the tool as a button on a machine. `issue_refund` is a good button: one clear job, a few inputs. `run_sql(query)` is a dangerous one, because it can do anything. `set_order_field(order, field, value)` is confusing: the model has to know all your column names.

Aim for tools that match what a **person in that job** would say: "look up the order", "give a refund", "send a message". If you'd need a paragraph to explain when to press the button, split it.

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

### A weak description, and a strong one

Small differences in these sentences change the agent's behavior more than almost anything else:

| | Description |
|---|---|
| ❌ | "Gets order." |
| ✅ | "Get the status and total of one order by its ID, e.g. 'A17'. Use this when the customer mentions an order. If they haven't given an ID, ask for it. Don't guess." |

The strong one answers four questions: **what** does it do, **when** should I use it, what does the input **look like**, and what if something is **missing**? Without the last sentence, many models happily invent an order number, because they want to be helpful.

Use the types to help, too. If a value can only be one of three words, say so with an `enum`: `{"type": "string", "enum": ["damaged", "late", "wrong_item"]}`. Then you don't get "it arrived a bit broken" in your database.

One warning about numbers of tools. With 5 tools, models choose well. With 50, they start to mix up similar ones, and all 50 descriptions are sent (and paid for) on every step. Give each agent only what its job needs.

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

### What's in `messages` at the end?

The whole agent lives in that one list, so it's worth seeing it once. After a successful refund, it looks like this (shortened):

```text
1. system     You are a support agent for a small shop. Be brief.
2. user       My order A17 arrived broken. I want my money back.
3. assistant  (no text)  wants: get_order(order_id="A17")           id: call_1
4. tool       {"status": "delivered", "total": 40}                  for: call_1
5. assistant  (no text)  wants: issue_refund(order_id="A17", amount=40)   id: call_2
6. tool       {"refunded": 40}                                      for: call_2
7. assistant  I've refunded $40 for order A17.
```

Three things become clear when you look at it:

- **The model never runs anything.** In line 3 it only writes a wish. Your code made it happen.
- **The IDs connect question and answer.** If the model asks for two tools at once, the IDs say which result belongs to which wish. Lose one, and the API returns an error.
- **The list grows.** In step 7, the model read all six lines above. That's why long tasks get slower and more expensive, as you saw in Week 6.

When something goes wrong, print this list. Find the **first** strange line. Everything after it is usually just a result of that one.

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

### More tests worth having

Each strange thing you can imagine becomes three lines with the scripted model:

```python
REFUNDS.clear()

greedy = scripted_model([
    wants("issue_refund", order_id="A17", amount=4000),
    {"role": "assistant", "content": "Sorry, I can't refund that much."},
])
run_agent("Refund me $4,000!", greedy)
assert REFUNDS == {}                              # the rule in the code held

confused = scripted_model([
    wants("delete_everything"),
    {"role": "assistant", "content": "Let me try another way."},
])
run_agent("Hello", confused)                      # an invented tool doesn't crash the program
```

```text
step 1: issue_refund -> Error: The refund must be above 0 and no more than the order total.
step 1: delete_everything -> Error: there is no tool called delete_everything.
```

Notice what the first test really proves. We **assumed** that the model was completely fooled, and no money left the shop anyway. That's a much stronger promise than "our prompt tells it not to".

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

### When the real model behaves strangely

It will. Here are the usual problems, and where to fix them:

| What you see | Likely reason | Fix |
|---|---|---|
| It answers without calling any tool | It doesn't see a need | Say in the system prompt: "Never state an order's status without calling get_order" |
| It invents an order ID | The description doesn't say what to do when it's missing | "If you don't have the ID, ask" |
| It calls the same tool again and again | The result doesn't help it | Return a clearer result or error message |
| It says "refunded", but nothing happened | It skipped the tool | Check the database, not the text |
| It works nine times out of ten | That's how models are | Measure it with evals (Week 10), then improve |

Change **one** thing at a time, and run the same five questions after each change. Otherwise you'll fix one problem, cause another, and not know which change did it.

### What did that cost?

Add up `response.usage` over all steps, and print it at the end of each run. A small support task may take four model calls. That's perfectly fine at one cent, and worth knowing **before** 10,000 customers use it.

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

### Do you really need the framework?

An honest comparison, for the same support agent:

| You need… | Your own loop | LangGraph |
|---|---|---|
| A few tools, answers within seconds | ✅ 40 lines, and you understand all of them | More than you need |
| To pause for a person until tomorrow | You write the saving and loading yourself | ✅ Built in |
| To continue after a crash | The same work again | ✅ Built in |
| Several paths with clear rules | `if` statements that grow and grow | ✅ A graph you can draw and show |
| To find a bug quickly | ✅ It's all your code | You also have to know the framework |

There's no shame in the left column. Plenty of useful agents in real companies are a simple loop with good tools. Move when you notice that you're **building a framework yourself**: saving states, resuming, drawing the steps on a whiteboard for colleagues.

And moving isn't starting over. Your tools, their descriptions, and your tests come with you.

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

### The run, in slow motion

Let's watch the notebook (the **state**) as it travels through the graph:

| After | State |
|---|---|
| Start | `order_id="A17"` |
| `look_up` | `order_id="A17", amount=250.0` |
| *the edge checks: 250 > 100, so go to `ask_human`* | |
| `ask_human` pauses | The same, **saved**, waiting for an answer |
| Resume with "yes" | `order_id="A17", amount=250.0, approved=True` |
| `refund` | ..., `result="refunded $250"` |

What if the person says no? Use a new `thread_id`, and take the other path:

```python
other = {"configurable": {"thread_id": "customer-43"}}
app.invoke({"order_id": "A17"}, other)
print(app.get_state(other).next)                              # ('ask_human',)
print(app.invoke(Command(resume="no"), other)["result"])      # refund declined
```

`get_state` shows where a case is waiting. In a real shop, that's how you'd build the page that lists all refunds waiting for approval.

A classic beginner mistake is to reuse the same `thread_id` for a different customer. The new case would then start with the old notebook, including the old `approved=True`. One case, one ID.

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
