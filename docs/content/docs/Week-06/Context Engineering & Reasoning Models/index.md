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

### The same question, two desks

A customer asks: "Can I still return my headphones?" Same model, same instructions, but different context:

| What the model sees | What it answers |
|---|---|
| Only the question | "Most shops allow returns within 30 days." (A guess. Yours allows 14.) |
| The whole 40-page policy book | "Returns are possible if the item is unopened..." (True for software, on page 31, but not for headphones.) |
| The audio returns section, plus "order date: 5 March, today: 12 March" | "Yes. You have 14 days, so until 19 March." |

Nobody rewrote the prompt. The third desk simply had the **right two papers** on it. Notice the second one too: the date of the order isn't in any policy. Your code has to fetch it and put it there.

So when you debug, print the **complete** text that was sent to the model, and read it as if you were the model. It's the fastest debugging habit in this field, and surprisingly few people do it.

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

### Watch a poisoned context grow

An agent is asked to fix a slow web page:

1. **Step 2:** it guesses, "The database is probably the problem." No evidence yet.
2. **Step 5:** it reads its own history and writes, "As established, the database is the problem."
3. **Step 9:** it has added three indexes and is planning to move the whole database.
4. The real cause was a 12 MB picture on the page.

The guess turned into a "fact" only because it stayed on the desk. People do this too, by the way.

What helps, in order of effort:

- **Ask for the status of each claim:** "Mark each finding as *confirmed* (say how) or *guess*."
- **Start fresh** when an agent is stuck. Keep the goal and the confirmed facts, and throw away the failed attempts. A clean desk often solves in two steps what a messy one couldn't solve in twenty.
- **Settle conflicts before the model sees them.** If an old and a new policy are both found, your code should drop the old one by date. Don't leave that decision to the model.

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

### Why long chats get expensive

An API has no memory. On each turn you send the **whole conversation again**. If each turn adds 500 tokens, this is what you pay for:

```python
def total_input(turns: int, tokens_per_turn: int = 500) -> int:
    return sum(turn * tokens_per_turn for turn in range(1, turns + 1))

for turns in (5, 20, 60):
    print(turns, "turns:", f"{total_input(turns):,}", "input tokens")
# 5 turns: 7,500 input tokens
# 20 turns: 105,000 input tokens
# 60 turns: 915,000 input tokens
```

Three times as many turns costs nearly **nine** times as much. That's why one enthusiastic user can cost more than a hundred ordinary ones, and why a history budget pays for itself quickly.

Look at where your tokens really go before you optimize. Log the size of each part for a day. Teams often find a surprise: 30 tool definitions that are sent with every "hello", or a system prompt that has grown to 6,000 tokens because nobody ever deletes a rule.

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

### Compaction, before and after

Twenty messages about a lost parcel, about 4,000 tokens, can become this:

```text
Goal: customer wants a refund for order ORD-48213 (headphones, $89).
Done: confirmed the parcel was lost (carrier case 7719, opened 3 March).
Decided: refund, not replacement, because the customer travels on 10 March.
Open: refund not sent yet. Customer wants an email when it is.
Avoid: do not ask for the address again. The customer was annoyed about that.
```

About 90 tokens, and a new colleague could take over at once. Now compare it with a bad summary: "The customer had a problem with an order, and we discussed options." It's shorter, and completely useless, because every number and decision is gone.

### Notes that live outside

For long tasks, let the agent keep a **notes file** (`progress.md`) and update it as it works: the plan, what's finished, what it learned. If the context has to be cleared, the agent reads the file and continues. It's what you do when you write down Monday's first step before leaving work on Friday. Notes are also better than a summary in one way: they're written **while** the facts are fresh, not reconstructed afterwards.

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

### What caching saves, in numbers

Your system prompt, tools, and reference text add up to 8,000 tokens, and you get 10,000 requests a day. Say input costs $0.25 per million tokens, and cached tokens cost 90% less (check your provider's real numbers):

| | Tokens a day | Cost a day |
|---|---|---|
| No cache | 80 million | $20 |
| All of them from the cache | 80 million | $2 |

The prompt is the same and the answers are the same. The only difference is whether the changing parts come **after** the stable ones.

Common ways to lose the cache without noticing:

- A timestamp, user name, or request ID at the top of the system prompt.
- Tool definitions listed in a different order each time, for example because they come out of an unordered set.
- A "small improvement" to the system prompt deployed ten times a day.
- Too little traffic. A cache lasts only minutes at many providers, so if requests come once an hour, there's nothing left to reuse.

Don't assume that it works. The API response tells you how many input tokens were cached. Put that number on a dashboard. If it suddenly drops to zero after a release, you know what to look for.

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

### See why thinking first helps

Take this little puzzle: "A shirt costs $20 more than a cap. Together they cost $30. What does the cap cost?"

The answer that jumps out is **$10**. It's wrong: then the shirt would be $30, and together they'd cost $40. A model that answers immediately can fall for it, like many people do. With room to think, it writes something like:

```text
cap = x, shirt = x + 20
x + x + 20 = 30  →  2x = 10  →  x = 5
check: 5 + 25 = 30 ✓
```

The **check** in the last line is the valuable part. A standard model writes its answer from left to right and can't take back a wrong start. Thinking gives it scrap paper.

Now look at the other column of the table above: "Is this email spam?" There's nothing to work out there. Thinking for 800 tokens about it only makes the same answer slower and more expensive.

A good rule of thumb: if a **person** would reach for pen and paper, use a reasoning model. If a person would answer at a glance, don't.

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

### The empty answer, and how to handle it

This one confuses everybody the first time. The call succeeds, you're billed for 4,000 tokens, and the text is **empty**. The model used up the whole limit thinking, and had nothing left for writing.

The response tells you, if you look at the finish reason:

```python
def read_answer(text: str | None, finish_reason: str) -> str:
    if finish_reason == "length" and not text:
        return "RETRY: the limit was used up by thinking. Raise it, or lower the effort."
    if finish_reason == "length":
        return "CUT OFF: " + text
    return text or ""

print(read_answer("", "length"))
print(read_answer("The total discount is 28%.", "stop"))
# RETRY: the limit was used up by thinking. Raise it, or lower the effort.
# The total discount is 28%.
```

With OpenAI's API, you'll find it in `response.choices[0].finish_reason`. Check it on every call, for every kind of model. An answer that was cut off in the middle looks perfectly normal to the rest of your program.

### Finding the right effort

Don't guess. Run the same 50 test questions at each level, and write down three numbers: correct answers, average cost, and average waiting time. You may find, for example, 78% at low, 91% at medium, and 92% at high for twice the price. Then medium is your answer, and you can prove it.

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

### A prompt, before and after

Here's a prompt written for an older, standard model:

```text
You are a world-class database expert. Think step by step.
First look at the query. Then look at the indexes. Then think about joins.
Then think about the data size. Take a deep breath. Why is this query slow?
```

And the same request for a reasoning model:

```text
This query takes 9 seconds. It should take less than 0.5.
<query>...</query>
<explain_output>...</explain_output>
<table_sizes>orders: 40 million rows, customers: 200,000</table_sizes>
Limits: we can add indexes, but we can't change the table structure.
Give the most likely cause, the evidence for it in the output above, and one fix.
If the output isn't enough to be sure, say what else you need.
```

The second one doesn't tell the model **how** to think. It tells it what "good" means, what's allowed, and gives it the real evidence. The last sentence is worth copying into many prompts: it gives the model a polite way to say "I don't know", so it doesn't have to invent something.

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
