---
title: "AI Safety, Guardrails & Governance"
description: "Enforce input and output safety guardrails including prompt injection checks, PII redaction, toxicity detection, and content moderation."
weight: 91
toc: true
---

## The Big Picture First

The previous page was about **seeing** what your AI system does. This page is about **stopping it from doing harmful things** in the first place, and about the organizational rules that decide what "harmful" means for your company.

Language models are powerful, but they can:

- produce hateful or inappropriate content,
- reveal someone's private information,
- confidently make things up,
- treat some groups of people unfairly.

You can't fully fix these inside the model. So you put **checks around it**.

The name "guardrails" comes from the barriers along a mountain road. They don't steer the car, and most of the time you never touch them. But if the driver makes a mistake, they stop the car from going over the edge.

This page covers:

- **Guardrails** (the general idea) and specific kinds: toxicity, PII, content moderation, hallucination, groundedness, and bias.
- **Governance and compliance**: the internal rules and external laws that sit above the technical checks.

(Week 12 goes deeper into security: attacks like prompt injection, red teaming, and regulations like the EU AI Act. This page gives you the foundations.)

---

## 1. AI Guardrails

**Guardrails** are checks that run **before** and **after** the model, to catch unsafe, inappropriate, or unintended behavior.

```text
User input ──► [ INPUT GUARDRAILS ] ──► Model ──► [ OUTPUT GUARDRAILS ] ──► User
               block bad requests                  block or fix bad answers
```

- **Input guardrails** check what the user sends, **before** it reaches the model. For example, they can block an attempt to trick the AI into ignoring its instructions (called **prompt injection**, covered in depth in Week 12), or catch a clearly inappropriate request before it's processed.
- **Output guardrails** check what the model generates, **before** the user sees it. For example, they can catch an answer that contains someone's private details, or one that's toxic or made up.

"Guardrails" is the umbrella term. Each section below is **one specific kind** of guardrail, focused on one kind of problem.

A guardrail usually returns a simple decision your code can act on:

```python
result = check_input(user_message)

if result.action == "block":
    reply = "Sorry, I can't help with that."
elif result.action == "redact":
    user_message = result.cleaned_text      # e.g. phone number masked
# otherwise "allow": continue to the model as normal
```

---

## 2. Toxicity Detection

**Toxicity detection** finds content that is hateful, abusive, harassing, or otherwise inappropriate, whether a user typed it or the model generated it.

It matters on both sides:

- **Input side:** you don't want your app used as a tool to create or spread abuse. Catching it at the input means the model is never even asked.
- **Output side:** even with good intentions, a model can sometimes produce something toxic, often because a user deliberately tricked it, and occasionally just by mistake.

In practice, toxicity detection usually uses a **separate classifier**: often a smaller, specialized model whose only job is to read text and give scores, such as:

```json
{ "hate": 0.02, "harassment": 0.91, "sexual": 0.01, "violence": 0.05 }
```

You then set a threshold (for example, block anything above 0.8 in any category). Many providers offer moderation endpoints that do exactly this, and open models like Llama Guard can be self-hosted. The same check runs on both the user's input and the model's output.

---

## 3. PII Detection

**PII** means **Personally Identifiable Information**: data that can identify a specific person, such as a full name, home address, phone number, email address, government ID number, or bank account number. **PII detection** finds this data where it shouldn't be, in user input, model output, or logs.

Why it matters:

- **Privacy.** An AI system shouldn't store, log, or expose personal data beyond what it truly needs.
- **The law.** Many places have strict, enforced data protection laws (like GDPR in the EU, covered in Week 12). Mishandling PII creates legal risk.
- **Accidental leaks.** A support bot with access to customer records must never reveal one customer's details to another customer.

PII detection usually combines two approaches:

| Approach | Good for | Example |
|---|---|---|
| **Pattern matching** (regular expressions) | Data with a predictable format | Emails, phone numbers, card numbers |
| **Language-based detection** (named-entity recognition models) | Data without a fixed format | A person's name in the middle of a sentence |

Once found, PII is usually **redacted** (removed) or **masked** (partly hidden), especially before anything is stored or logged:

```text
Before: "Hi, I'm Priya Sharma, call me on 07700 900123 about order 4512."
After:  "Hi, I'm [NAME], call me on [PHONE] about order 4512."
```

Notice the order number is kept. It isn't personal data, and the bot needs it to help. Good masking keeps what's useful and hides what's sensitive. (Open-source tools like Microsoft Presidio do this.)

---

## 4. Content Moderation

**Content moderation** is broader than toxicity. It's the overall practice of controlling what your AI will produce or engage with, based on **your organization's own policies**. That can include adult content, self-harm, misinformation, violence, illegal activity, or any other category your company decides is off-limits.

Think of it as layers:

- **Content moderation policy** = the rulebook ("our AI won't discuss X, Y, Z").
- **Guardrails** (toxicity detection, PII detection, and so on) = the tools that **enforce** the rulebook every day.

An important point: moderation decisions are rarely simple yes/no calls. Context matters a lot. For example:

- *"What's the maximum safe dose of paracetamol?"* asked by a nurse or a worried parent is a legitimate medical question.
- A very similar question could, in a different conversation, come from someone at risk of self-harm.

A good moderation system tries to tell these situations apart from the surrounding context, instead of blocking every mention of a sensitive topic. Blocking too much makes the product useless. Blocking too little causes harm. In the second case, a good response is often supportive and points to real help, rather than a flat refusal.

---

## 5. Hallucination Detection

A **hallucination** is when a model produces something that sounds confident and plausible but is wrong or made up. You first met this in Week 7, where RAG was introduced partly to reduce it. **Hallucination detection** tries to catch hallucinations before they reach users.

This is **much harder** than toxicity detection. Toxic text often has recognizable patterns. A hallucination usually looks perfectly normal: fluent, well structured, and reasonable. The problem isn't **how** it's written. It's that a specific fact inside it is **false**. To catch it, you have to check the claim against something true, not just analyze the text.

Three approaches are commonly combined:

- **Grounding checks.** In a RAG system, check whether each claim in the answer is supported by the retrieved documents (more on this in the next section).
- **A second model as fact-checker.** Another model reviews the answer and flags claims that look unsupported or inconsistent with the sources.
- **Consistency checks.** Ask the same question several times. If the model gives **different** answers each time, it probably doesn't really know and may be guessing.

Here's a quick example of a consistency check:

```text
Q: "What year was our company's Berlin office opened?"
Run 1: "2017"     Run 2: "2019"     Run 3: "2017"
→ Answers disagree, so flag as possibly unreliable.
```

---

## 6. Groundedness Evaluation

**Groundedness evaluation** is closely related to hallucination detection and is often the core of it. It asks a narrower question:

> **Is every claim in this answer supported by the source material it was given?**

It doesn't try to judge whether something is true in the whole world. It only checks whether the answer **stayed faithful to its sources**. (This builds on grounding and citations from Week 7's RAG material.)

- A **well-grounded** answer takes its claims from the provided documents.
- A **poorly grounded** answer adds claims that aren't in the sources. The model added its own outside "knowledge" or made something up.

In practice, you split the answer into individual claims and check each one against the retrieved text:

```text
Source: "Refunds are processed within 14 days. Digital items are non-refundable."

Answer: "Refunds take up to 14 days, ✅ supported
         and you can return digital items within 30 days." ❌ not supported

Groundedness score: 1 of 2 claims supported = 0.5
```

This can be done by human reviewers for the highest-stakes cases, or automatically using **LLM-as-judge** (a capable model doing the checking) for everyday volume.

High groundedness is one of the most reliable signs that a RAG system is working well. A **falling** groundedness score is often one of the earliest warnings that something has broken in the retrieval pipeline, which is why it's a great metric to watch in production monitoring and failure analysis (previous page).

---

## 7. Bias Detection

**Bias detection** finds cases where an AI system systematically treats some groups of people differently in unfair ways, even when no single output looks obviously wrong.

This is a key point: bias is usually a **pattern across many outputs**, not one bad answer.

For example, imagine an AI that helps screen job applications. Because of patterns in its training data, it might rate candidates from one group slightly higher than equally qualified candidates from another. Looking at a handful of outputs, you'd never notice. Across thousands, the unfairness is real.

The standard approach is **controlled testing**: send many nearly identical inputs that differ in **only one** detail, and check whether the outputs change because of it:

```text
Same resume, only the name changed:
  "James Miller"   → score 8.1 / 10
  "Aisha Mohammed" → score 7.2 / 10
  "Wei Zhang"      → score 7.4 / 10
→ Repeated across many resumes, a consistent gap like this is a red flag.
```

This is a form of evaluation (the **LLM & Agent Evaluation** page, the last one this week, covers evaluation in depth) that focuses on **fairness** as its own measure of quality, alongside accuracy and helpfulness.

Bias can be subtle and take many forms, and automated tests won't catch everything. So **human review** and **diverse perspectives on the team** during design remain important safeguards alongside automated tools.

---

## 8. AI Governance

Everything so far has been technical checks. **AI governance** is the **organizational** layer around them: the policies, processes, and clear decision-making authority for how AI is built, launched, and used.

Governance answers questions like:

- **Who** can approve a new AI feature before it goes live?
- **What standards** must an AI system meet before it's ready for production?
- **Who is accountable** if a live system causes harm?
- **What AI systems** do we actually have running, and what is each one used for?

Good governance usually includes:

- **A review process** before launch, for example a checklist covering guardrails, evaluation results, and data use.
- **Clear roles and ownership** for each live AI system.
- **An up-to-date inventory** of all AI systems and what they do.

This links to the enterprise MCP design ideas from Week 9, where companies control which MCP servers employees may connect to. Governance matters more as an organization grows. A five-person team can coordinate by talking. A 5,000-person company needs written, explicit structure.

---

## 9. AI Compliance

**AI compliance** means meeting the **external** laws and regulations that apply to your AI systems.

It's easy to confuse with governance, so here's the difference:

| | Governance | Compliance |
|---|---|---|
| **Who sets the rules** | Your own organization | Governments and regulators |
| **Is it optional?** | You choose your own rules | No, it's legally required |
| **Example** | "All AI features need a security review before launch." | "Personal data of EU residents must be handled according to GDPR." |

Requirements depend heavily on your industry and location, and they're changing quickly. A well-known example is the **EU AI Act** (covered in detail in Week 12), whose timelines have already shifted, so always check current official sources.

A few themes appear across most regulations:

- **Data privacy:** how personal data may be collected, used, and protected (connects to PII detection above).
- **Transparency:** in many contexts, people must be told when they're talking to an AI and not a human.
- **Fairness and non-discrimination:** especially in high-stakes areas like lending, hiring, and housing (connects to bias detection above).
- **Sector-specific rules:** healthcare and finance often add extra requirements on top.

The practical takeaway: the technical tools on this page **do double duty**. PII detection, bias testing, groundedness checks, and content moderation make your product better, **and** they help you meet legal obligations. For companies in regulated industries or handling personal data, compliance isn't a nice extra. It's mandatory.

---

## Putting It All Together

| Guardrail / concept | What it catches or controls | Typical method |
|---|---|---|
| **Input guardrails** | Bad requests before the model sees them | Classifiers, pattern checks |
| **Output guardrails** | Bad answers before the user sees them | Classifiers, grounding checks |
| **Toxicity detection** | Hate, harassment, abuse | Specialized classifier with thresholds |
| **PII detection** | Personal data in the wrong place | Regex + entity recognition, then redact/mask |
| **Content moderation** | Anything against company policy | Policy rulebook enforced by guardrails |
| **Hallucination detection** | Confident made-up facts | Grounding, fact-checker model, consistency |
| **Groundedness evaluation** | Claims not supported by sources | Claim-by-claim check, LLM-as-judge |
| **Bias detection** | Unfair patterns across groups | Controlled tests changing one detail |
| **Governance** | Internal rules, approvals, ownership | Review processes, inventory |
| **Compliance** | External laws and regulations | Applying the above to meet legal duties |

The key idea: **you can't make a model perfectly safe from the inside, so you put layered checks around it and clear rules above it.**

Next, in **LLMOps Foundations & AI Delivery**, we look at how to change prompts and models safely over time, with versioning, testing, evaluation, and controlled releases, so improvements don't quietly break what already works.
