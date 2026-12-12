---
title: "Context Engineering & Reasoning Models"
description: "Optimize the context window with token budgets, compaction, and caching, and use reasoning models with the right level of effort."
weight: 54
toc: true
---

## The Big Picture First

Prompt engineering, on the previous page, is about **how you phrase the request**. But in a real application, your instructions are only a small part of what the model reads. There's also the conversation history, retrieved documents, tool definitions, tool results, and memory.

**Context engineering** is deciding **what goes into the context window, in what order, and what stays out**, so the model has exactly what it needs for the next step.

A helpful analogy: imagine briefing a brilliant consultant who has **no memory** and **one small desk**. Prompt engineering is asking the question clearly. Context engineering is choosing which papers go on the desk. Too few, and they guess. Too many, and they miss the page that matters.

```text
┌────────────────── context window (a fixed budget) ──────────────────┐
│ system     │ tool        │ memory │ retrieved │ history │ user      │ room for
│ prompt     │ definitions │        │ documents │         │ question  │ the answer
└─────────────────────────────────────────────────────────────────────┘
  stable, rarely changes  ◄──────────────────────────►  changes every turn
```

This page covers two connected topics:

- **Sections 1–6:** using the context window well.
- **Sections 7–9:** **reasoning models**, which spend part of that window *thinking* before they answer.

---

## 1. Prompt Engineering vs Context Engineering

| | Prompt engineering | Context engineering |
|---|---|---|
| **Question** | How do I word this? | What should the model see right now? |
| **Covers** | Instructions, examples, format | Instructions **plus** documents, history, tools, memory |
| **Changes** | When you edit the prompt | On **every** request, built by code |
| **Typical bug** | Vague instructions | The right fact was missing, or buried |

When an AI application gives a bad answer, ask this first: **could a smart human have answered correctly using only what was in the context?** If not, rewording the prompt won't help. Fix the context.

---

## 2. How Context Goes Wrong

A bigger window doesn't solve everything. Quality often drops long before the window is full, an effect sometimes called **context rot**. Four common problems:

| Problem | What happens | Example |
|---|---|---|
| **Lost in the middle** | Facts buried in a long context get missed | The key clause is on page 47 of 100 |
| **Distraction** | Irrelevant text pulls the model off course | 20 search results when 3 were useful |
| **Conflict** | Two sources disagree | Old and new refund policies both retrieved |
| **Poisoning** | An early mistake gets repeated as if it were fact | An agent's wrong guess stays in the history |

The goal, then, is **the smallest set of high-quality information that lets the model do the job**.

---

## 3. Giving Each Part a Budget

Treat the window like money: decide the split before spending it.

| Part | Example budget | If it's too big |
|---|---|---|
| System prompt | 1,500 tokens | Shorten it, and remove rules nobody needs |
| Tool definitions | 2,000 | Offer only the tools relevant to this task |
| Retrieved documents | 6,000 | Re-rank, and keep the top few (Week 7) |
| Conversation history | 4,000 | Trim or summarize |
| Reserved for the answer | 2,000 | Never let the input eat this |

A simple way to keep history inside its budget is to keep the newest messages that fit:

```python
def count_tokens(text: str) -> int:
    return max(1, len(text) // 4)      # a rough estimate for English; use a real tokenizer in production

def trim_history(messages: list[dict], budget: int) -> list[dict]:
    """Keep the most recent messages that fit within the budget."""
    kept, used = [], 0
    for message in reversed(messages):              # start from the newest
        cost = count_tokens(message["content"])
        if used + cost > budget:
            break
        kept.append(message)
        used += cost
    return list(reversed(kept))                     # back to normal order

history = [
    {"role": "user", "content": "a" * 400},         # about 100 tokens
    {"role": "assistant", "content": "b" * 400},
    {"role": "user", "content": "c" * 400},
]
print(len(trim_history(history, budget=250)))       # 2
```

Keep the system prompt **outside** this function, so your rules are never trimmed away. And never separate a tool call from its result: most APIs reject that.

---

## 4. Context Window Optimization Techniques

| Technique | What it does | Best for |
|---|---|---|
| **Select** | Retrieve only what's relevant (RAG) | Large knowledge bases |
| **Trim** | Drop the oldest messages | Short, casual chats |
| **Compact** | Replace old history with a summary | Long tasks |
| **Clear tool results** | Remove bulky old outputs you no longer need | Agents |
| **Offload** | Save details to a file or database, and keep only a pointer | Very long tasks |
| **Isolate** | Give a sub-agent its own clean window, and return only its conclusion | Research, multi-part tasks (Week 8) |
| **Load just in time** | Keep file names or links in context; open them when needed | Codebases, document sets |

**Compaction** deserves extra care, because a summary permanently loses detail. Tell the model what must survive:

```text
Summarize this conversation so another assistant can continue the work.
Keep exactly: the user's goal, decisions made and why, IDs, amounts and dates,
errors seen, and unfinished steps.
Leave out: greetings, repeated text, and raw tool output.
```

Then test it. After compaction, can the assistant still answer questions about the early conversation?

---

## 5. Ordering & Structure

Two simple habits improve both quality and cost.

**Label each part clearly**, so the model can tell instructions from data:

```text
<instructions>Answer using only the documents. If the answer isn't there, say so.</instructions>

<documents>
  <document id="1" source="Refund Policy" updated="2026-03-01">...</document>
  <document id="2" source="Shipping FAQ" updated="2026-01-15">...</document>
</documents>

<question>Can I return an opened item?</question>
```

**Put the question last.** With long documents, placing them first and the question at the end usually gives better answers.

---

## 6. Prompt Caching: Order Saves Money

The LLM APIs page introduced **prompt caching**: when a request starts with **exactly** the same text as a recent one, the provider can reuse its earlier work at a large discount, and respond faster.

The match works from the **start** and stops at the first difference. So order from most stable to least stable:

```text
✅ [system prompt] [tool definitions] [reference docs] [history] [new question]
❌ [current time: 14:03:27] [system prompt] ...       ← one changing line at the top breaks everything after it
```

This affects context design too. Editing or re-summarizing old messages on every turn breaks the cache each time. It's usually cheaper to let history grow, then compact **once** when you reach a limit.

---

## 7. What Reasoning Models Are

You met chain-of-thought prompting on the previous page: asking a model to think step by step. A **reasoning model** is **trained** to do this by itself. It writes hidden "thinking" tokens first, where it can try approaches and check its own work, and then gives its answer.

```text
Standard model:    question ──► answer
Reasoning model:   question ──► thinking: try, check, fix ──► answer
```

This is also called **test-time compute**: instead of only making models bigger, you let them spend more effort on each question.

| Great for | Usually unnecessary for |
|---|---|
| Multi-step maths and logic | Classification |
| Difficult coding and debugging | Extracting fields from text |
| Planning and agent decisions | Short summaries |
| Comparing complex documents | Simple lookups and small talk |

---

## 8. Controlling Reasoning Effort

Many models let you choose how hard to think. With OpenAI's API:

```python
from openai import OpenAI

client = OpenAI()

response = client.chat.completions.create(
    model="gpt-5-mini",
    reasoning_effort="low",              # more effort = better on hard problems, but slower and costlier
    max_completion_tokens=4000,          # includes the hidden thinking tokens
    messages=[{"role": "user", "content": "A shop gives 20% off, then 10% off the new price. What's the total discount?"}],
)

print(response.choices[0].message.content)                              # should say 28%
print(response.usage.completion_tokens_details.reasoning_tokens)        # tokens spent thinking
```

The allowed values and the defaults differ between models, and other providers use different names (such as a thinking budget), so check the documentation.

Three things that surprise people:

1. **You pay for thinking tokens** as output tokens, even when you can't see them.
2. **Thinking counts towards the output limit.** Set it too low and you can get an **empty answer**, because the model used its whole allowance thinking.
3. **More isn't always better.** On easy tasks, high effort adds cost and waiting time with no gain.

---

## 9. Prompting a Reasoning Model

| Do | Avoid |
|---|---|
| State the goal, the constraints, and what "done" looks like | Dictating every thinking step |
| Give it all the relevant facts | "Let's think step by step" (it already does) |
| Ask it to check its answer against your criteria | Piling on examples before trying without them |
| Raise effort only when your evals show it helps | Maximum effort everywhere |

Also remember that the visible reasoning, or a summary of it, is **not proof**. A model can give convincing reasoning for a wrong answer. Check the result itself.

### A practical setup: route by difficulty

```text
                   ┌─► easy   ──► small model, low effort
request ──► router ┤
                   └─► hard   ──► reasoning model, higher effort
```

Most traffic is easy, so this often cuts cost and waiting time sharply without hurting quality. Use an evaluation set (Week 10) to prove it.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Context engineering** | Choosing what the model sees at each step |
| **Context rot** | More text can mean worse answers |
| **Token budget** | Plan the split, and reserve room for the answer |
| **Compaction** | Summarize old history, protecting key facts |
| **Offload and isolate** | Keep details outside, or in a sub-agent's own window |
| **Caching order** | Stable content first, changing content last |
| **Reasoning models** | Think before answering: better on hard tasks, slower and costlier |
| **Effort control** | Match the thinking to the difficulty |

The key idea: **the model can only be as good as what's on its desk.** Give it the right information, clearly labelled, and as little else as possible.

Next, in **Open-Source Models with Hugging Face**, we'll go beyond provider APIs: finding open models, running them in your own Python code, and choosing one that fits your hardware and licence needs.
