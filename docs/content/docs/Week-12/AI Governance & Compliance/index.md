---
title: "AI Governance & Compliance"
description: "Establish responsible AI governance frameworks, risk management controls, audit trails, and regulatory compliance for enterprise AI systems."
weight: 114
toc: true
---

## The Big Picture First

The first three pages of Week 12 were about technical security: attacks, defenses, and testing. This final page of the week moves up a layer, to the **organizational, ethical, and legal rules** that sit above all that technical work.

Here's a helpful distinction:

| Security asks… | Governance and compliance ask… |
|---|---|
| "**Can** something go wrong?" | "**Should** we be doing this at all, and this way?" |
| Can this system be hacked, tricked, or misused? | Is it fair? Is it legal? Is it responsible? Who is accountable? |

A perfectly secure AI system can still be a serious failure. Imagine a hiring tool that nobody can hack, but that quietly rejects more applicants from one group than another. Or a chatbot that's well protected, but stores people's personal data without permission. These are a different kind of failure from a hack, but they're failures all the same.

A simple analogy: security is the **locks and alarms** on a car. Governance and compliance are the **driving license, traffic laws, and insurance**. You need both to drive safely on public roads.

---

## 1. Responsible AI

**Responsible AI** is the overall commitment to building AI that is safe, fair, and good for the people it affects, not just technically working or profitable. Think of it as the **values** that everything else on this page is built on.

Most companies break it down into similar core principles:

| Principle | What it means | Simple example |
|---|---|---|
| **Fairness** | Don't systematically disadvantage groups of people (bias detection from Week 10) | A loan model approves equally qualified applicants at similar rates regardless of gender |
| **Transparency** | People can understand, at a reasonable level, how and why the AI decided something | A rejected applicant is told the main reasons |
| **Accountability** | A clear answer to "who is responsible if this goes wrong?" | A named owner signs off on each AI system |
| **Safety** | Protection against misuse and against causing harm by accident | Everything from the previous two pages of this week |

To be honest, "responsible AI" can become an empty, feel-good phrase if it stays as words in a mission statement. That's why the rest of this page exists: frameworks, regulations, model cards, and audits are the **practical tools** that turn the idea into real work.

---

## 2. AI Governance Frameworks

In Week 10 you met **AI governance**: a company's internal structure for overseeing its AI systems. **AI governance frameworks** are published, structured models a company can adopt so it doesn't have to invent its governance approach from scratch.

Two common reference points:

- **NIST AI Risk Management Framework (AI RMF).** Published by the US National Institute of Standards and Technology. It gives a structured way to identify, measure, and manage AI risk, organized around four functions: **Govern, Map, Measure, Manage**. It's **voluntary guidance**, not a law.
- **ISO/IEC 42001.** An international standard for **AI management systems**, similar in spirit to ISO 27001 for information security. Companies can get **certified** against it by an outside auditor.

Both cover familiar ground (risk assessment, monitoring, clear accountability) but in a standard, recognized form.

Why adopt one instead of building your own? **Credibility and consistency.** Telling a customer or regulator "we follow NIST AI RMF" or "we're ISO 42001 certified" means much more than "we have our own process," which outsiders can't easily judge.

---

## 3. AI Compliance

**AI compliance** means meeting the external laws and regulations that apply to AI. You met it briefly in Week 10. Here we go into more detail.

The key thing to know: this area is **changing fast**. The most important regulation right now is the **EU AI Act**. It takes a **risk-based approach**, meaning the stricter the possible harm, the stricter the rules:

| Risk level | Examples | What's required |
|---|---|---|
| **Unacceptable (banned)** | Social scoring of citizens, manipulative techniques that exploit vulnerable people | Not allowed at all |
| **High risk** | AI used in hiring, education, credit scoring, law enforcement, medical devices | Strict requirements: risk management, data quality, documentation, human oversight, accuracy |
| **Limited risk** | Chatbots, AI-generated content | Transparency, such as telling people they're talking to an AI or that content is AI-generated |
| **Minimal risk** | Spam filters, AI in video games | Few or no extra requirements |

**The timeline has moved.** The original deadline for most high-risk systems was August 2026. Then the EU adopted an amending law, the **Digital Omnibus on AI**, which entered into force on **27 July 2026**. It moved the deadlines to:

- **2 December 2027** for standalone high-risk systems (such as those used in hiring, education, and credit scoring),
- **2 August 2028** for high-risk AI built into regulated products (such as medical devices).

This is a **delay, not a cancellation**. The bans on prohibited practices, the rules for general-purpose AI models, and most transparency duties remain in place. Because these dates have already shifted once, always check the current official timeline.

**Penalties are serious.** For the worst violations (such as using banned practices), fines can reach **€35 million or 7% of a company's worldwide annual revenue, whichever is higher**, with lower tiers for other violations.

The bigger takeaway: AI compliance is no longer optional or "future" work. It's a real, enforced legal requirement, especially in high-stakes areas. And because the rules keep changing, **check current, official sources** instead of relying on what you learned once.

---

## 4. AI Ethics

**AI ethics** covers the broader questions of right and wrong in building and using AI. It's related to compliance but not the same, because something can be **legal but unethical**, or the other way round.

Questions that come up again and again:

- **Whose values does the system reflect?** Models learn from data, and data reflects certain perspectives and cultures. Ask whose viewpoint the system might be favoring, and whether that fits its purpose. For example, a medical advice bot trained mostly on data from one country may give advice that doesn't fit patients elsewhere.
- **What about people whose work changes?** AI can replace or reshape jobs. Companies can't solve this alone, but they should think it through seriously, for example by retraining staff whose tasks are automated.
- **Inform or influence?** How much should an AI shape people's beliefs and choices, versus helping them think for themselves? Well-designed systems handle contested topics in a balanced way, presenting different views fairly rather than steering people.

Ethics doesn't come with a neat checklist, and thoughtful people often disagree. That's exactly why companies should **deliberately make room** for these conversations, for example through ethics reviews for new AI features, instead of only checking the easily measured legal and technical boxes.

---

## 5. Model Cards

A **model card** is a standard document that comes with an AI model and describes what it is, how it was built, and where it falls short. Think of it as a **nutrition label** for a model: before you "consume" it, you can see what's inside.

A good model card covers:

- **Intended use:** what it was designed and tested for (and what it should **not** be used for).
- **Training data:** what kind of data it learned from, and importantly what it was **not** trained on.
- **Performance:** results on relevant benchmarks and evaluations (evaluation from Week 10), ideally broken down by group, so you can spot uneven performance.
- **Limitations and biases:** where it may perform poorly or unfairly.

A short example:

```markdown
# Model Card: support-intent-classifier v3

**Intended use:** Route English customer-support emails into 12 categories.
**Not for:** Legal, medical, or non-English messages.
**Training data:** 180k anonymized support emails (2023–2025), English only.
**Performance:** 94% accuracy overall; 88% on emails under 20 words.
**Known limitations:** Struggles with sarcasm and with mixed-language emails.
**Owner:** ML Platform team · **Last reviewed:** 2026-11
```

Why it matters: instead of picking a model by reputation, teams can make an **informed decision** and plan around known weaknesses up front, instead of discovering them in production.

---

## 6. Data Privacy

In Week 10 you saw privacy from a technical angle: detecting and removing **PII** (personally identifiable information). Here we look at privacy as a broader **governance** concern, covering the whole life of personal data:

- **Should we collect this data at all?** (Collect only what you need. This is called **data minimization**.)
- **How long do we keep it?**
- **Who can access it?**
- **What rights does the person have?** For example, to see what data you hold about them, or to ask for it to be deleted.

AI makes this harder. In a normal database, one person's data sits in specific rows you can find and delete. But data used to **train** a model gets blended into the model's learned parameters, like an egg mixed into a cake. You can't easily take it back out. This tension between people's privacy rights and how models work is still an **unsolved technical and legal challenge**. It's one more reason to clean and anonymize data **before** training (the previous page on security covered this).

---

## 7. GDPR for AI

**GDPR** (General Data Protection Regulation) is the EU's main data privacy law. It came years before today's large language models, but it applies fully to AI. It covers any system that processes personal data of people in the EU, **wherever the company is based**.

Key GDPR requirements for AI:

- **A lawful basis.** You need a valid reason to process someone's personal data, such as their consent or a properly documented legitimate interest, including for training a model on it.
- **Rights around automated decisions.** In some situations, people have the right not to be subject to a **purely automated** decision that significantly affects them (like being automatically rejected for a loan), and to get meaningful information about the logic involved. This is often loosely called a "**right to explanation**," though lawyers still debate exactly how far it goes. It links to explainable AI, covered next.
- **Data Protection Impact Assessments (DPIAs).** Formal assessments required before certain high-risk data processing, documenting the privacy risks and how they're reduced.

GDPR and the EU AI Act are designed to **work together**. A high-risk AI system that processes personal data may need both a GDPR DPIA **and** an AI Act **fundamental rights impact assessment** (which applies to certain deployers). Companies are encouraged to combine them into one review instead of doing the work twice.

---

## 8. Explainable AI (XAI)

**Explainable AI** is about making an AI system's decisions understandable to people. It tackles a real problem: many powerful AI systems behave like a **black box**, where even their builders can't fully explain why a particular output came out.

Why it matters:

- **Trust:** people rely more on systems they can understand.
- **Debugging:** to fix a wrong answer, you need to know why it happened (failure analysis from Week 10).
- **Law:** in areas like loans and hiring, people may be legally entitled to a meaningful explanation (see GDPR above).

For **simpler models**, explanations can be quite direct: "the loan was declined mainly because of a high debt-to-income ratio and a short credit history." For **large language models**, true explainability is still an open research problem.

In practice, teams use two practical approaches:

1. **Ask the model to explain its reasoning** in its answer (chain-of-thought, from Week 6's Prompt Engineering).
2. **Show sources** using citation and grounding from the RAG pages in Week 7: "This answer is based on Policy Doc 4, section 2."

Both help, but be careful: a model's written explanation is **not guaranteed** to match what actually happened inside it. It's a useful window, not a perfect X-ray.

---

## 9. AI Auditing

**AI auditing** means systematically and **independently** checking that an AI system does what it claims and meets the rules that apply to it. It builds on evaluation and monitoring, but with a formal, verification-focused approach.

The key word is **independent**. Audits are most credible when done by someone separate from the builders, such as a separate internal team or an outside firm. A team that's proud of its system naturally has blind spots, just as it's hard to proofread your own writing.

A thorough audit checks:

- Does real **performance** match what's claimed (for example, in the model card)?
- Is there evidence of **unfair bias** (Week 10)?
- Are the **security safeguards** from this week's first three pages actually in place?
- Does it **comply** with the laws that apply?

Audits should be **regular**, not a one-time check before launch. AI systems can drift over time even when nobody changes anything: user behavior shifts, data changes, providers update models.

---

## 10. AI Risk Management

The first page of this week covered **risk assessment**: finding and ranking risks. **AI risk management** is the bigger, ongoing cycle that assessment fits into:

```text
   Identify ──► Mitigate ──► Monitor ──► Respond
      ▲                                    │
      └────────────────────────────────────┘
```

| Stage | What happens | Where you learned it |
|---|---|---|
| **Identify** | Find the relevant risks | Risk assessment (AI Security Fundamentals, this week) |
| **Mitigate** | Put measures in place to reduce them | Guardrails (Week 10), red teaming and defenses (this week) |
| **Monitor** | Keep checking that risks stay under control | Observability (Week 10) |
| **Respond** | Act when a risk turns into a real incident | AI incident response (Red Teaming page, this week) |

The key idea: risk management is a **cycle, not a one-time task**. Risks change as systems change, as new attacks appear, and as laws evolve.

---

## 11. Enterprise AI Policies

**Enterprise AI policies** are the concrete internal rules a company sets for how AI is used. They turn the big ideas on this page into everyday rules for employees.

Common policy areas:

| Policy | Covers | Example rule |
|---|---|---|
| **Acceptable use** | What employees may do with AI tools | "Don't paste confidential customer data into external AI tools that aren't company-approved." |
| **Data handling** | How sensitive data may be used with AI | "Customer data may only be sent to models hosted in approved regions." |
| **Approval and review** | What a new AI feature must pass before launch | "High-risk AI features need security, legal, and ethics sign-off." (Governance from Week 10) |
| **Vendors and third parties** | Standards external AI tools must meet | "Vendors must not train on our data and must have a security certification." (Supply chain, this week) |

Why write them down? **Consistency and accountability.** Everyone knows what's expected, and when questions come up, there's a clear rule to point to instead of everyone guessing.

---

## 12. AI Security Best Practices

To finish Week 12, here's a short summary of the ideas worth carrying forward from all four pages:

- **Build security in from the start**, not at the end (secure development lifecycle).
- **Use defense in depth:** layer input checks, output checks, guardrails, and human review.
- **Never fully trust model output or user input**, and remember that retrieved documents and tool results are input too.
- **Give minimum power:** least privilege for every tool and agent.
- **Test continuously** with red teaming and automated security tests, not just once before launch.
- **Monitor in production** (Week 10). Some problems only show up after launch.
- **Have an incident response plan ready** before you need it.
- **Treat governance and compliance as part of the system**, not an optional add-on. Fairness, transparency, and legal compliance matter as much as technical security.

---

## Putting It All Together

| Topic | Key idea in one line |
|---|---|
| **Responsible AI** | Fairness, transparency, accountability, and safety as core values |
| **Governance frameworks** | Use recognized structures like NIST AI RMF and ISO 42001 |
| **Compliance** | Follow the law (EU AI Act, GDPR), and check the dates, because they change |
| **Ethics** | Make room for the hard "should we?" questions |
| **Model cards** | A nutrition label for every model |
| **Data privacy** | Collect less, protect more, respect people's rights |
| **Explainability** | Help people understand decisions, but know its limits |
| **Auditing** | Independent, regular checks |
| **Risk management** | Identify → mitigate → monitor → respond, on repeat |
| **Policies** | Clear written rules for everyone |

The main lesson of Week 12: a good AI system isn't just one that works. It has to stay **secure**, stay **responsible**, and stay **compliant** over time, even as models evolve, new threats appear, and the rules change.

Next, in **Week 13**, we go down to the hardware level: GPUs, how models are served efficiently in production, and how to run AI across many machines with distributed infrastructure.
