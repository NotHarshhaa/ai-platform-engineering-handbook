---
title: "Customer Problem Discovery & Technical Scoping"
description: "Lead forward deployed technical scoping, customer discovery interviews, constraint mapping, and architecture specification for enterprise AI."
weight: 161
toc: true
---

## The Big Picture First

For sixteen weeks, this course has built up deep technical skill: how models work, how to build RAG systems and agents, and how to secure, scale, and fine-tune AI systems. This week shifts to something different, and something many technically strong engineers underestimate: working out **what to build in the first place**, for a real customer.

Real customers don't arrive with a clean, well-defined technical spec. They arrive with real constraints, real existing systems, and real business needs that are often only half-described. Somebody has to turn that messy starting point into a clear plan.

That is the job of a **forward deployed engineer**, a role that has grown up around AI products. It exists because AI systems are so deeply shaped by the specific data, workflows, and constraints of whoever uses them. As a result, a huge amount of the real work happens before any code is written at all.

Week 17 follows the journey of a customer project from start to finish, across four pages:

1. **Discovery & scoping** (this page): figuring out what to build.
2. **Rapid prototyping:** quickly building something real to prove the idea works.
3. **Production deployment:** turning the proven prototype into a reliable, live system.
4. **Customer engineering & communication:** explaining, documenting, and building trust around all of it.

Let's start at the beginning.

---

## 1. Forward Deployed Engineering Fundamentals

> **In short:** A forward deployed engineer works directly with a customer to make the technology fit them.

Forward deployed engineering is an engineering role where, instead of sitting inside your own company building a general product for a broad, anonymous market, you work directly with individual customers. You help each one successfully adapt and deploy a technology to fit their own particular situation.

The name comes from a military term. Being "forward deployed" originally meant being stationed out at the front lines, rather than back at a distant headquarters. Applied to engineering, it captures the idea well:

- A **traditional engineer** builds a product in relative isolation, then hands it off to separate sales or support teams.
- A **forward deployed engineer** is out with the customer, understanding their problems firsthand, and helping build the specific solution that fits.

This role matters especially in AI, for a specific reason. Think back over this course: a good AI system depends heavily on its context. Its RAG knowledge base, its tool integrations, and its fine-tuning data are all specific to whoever will use it. A generic, one-size-fits-all AI product often can't deliver real value without careful adaptation. Forward deployed engineering exists to do that adaptation work, hands-on, with the real customer.

A simple way to picture it: a traditional product team is like a clothing company making shirts in standard sizes. A forward deployed engineer is more like a tailor, who takes that shirt and adjusts it until it fits one specific person well.

---

## 2. Customer Discovery

> **In short:** Find the real problem behind the request before you suggest a solution.

Customer discovery is the process of understanding a customer well **before** you start building anything. That means understanding not just what they say they want, but what they actually need, and why.

This distinction matters a lot. A customer often comes to you with a request already formed, such as "we want a chatbot" or "we want an AI that summarizes documents." But that request is usually the customer's best attempt to describe a deeper problem, using whatever vocabulary they have.

For example, the real problem behind "we want a chatbot" might be "our support team is overwhelmed and can't keep up with ticket volume." A chatbot is simply the first solution the customer thought of. It might be the right answer, but it might not be. Perhaps a tool that drafts replies for human agents, or one that routes tickets to the right team automatically, would help more.

Think of it like a good doctor. A patient might walk in saying "I need antibiotics." A good doctor doesn't just write the prescription. They ask about the symptoms first, because the patient is describing a solution, and the doctor needs to understand the actual problem.

Good customer discovery means asking lots of open-ended questions and listening carefully to the answers, before proposing any technical solution:

- Why does this problem matter to you?
- What have you already tried, and why didn't it work?
- What would success concretely look like from your point of view?

---

## 3. Understanding Business Problems

> **In short:** Ask what the problem costs the business. That tells you how big the solution should be.

Customer discovery uncovers the real problem. Understanding business problems goes one step further: it means understanding **why that problem matters to the business** and what real consequences it has.

A skilled forward deployed engineer asks business questions, not only technical ones:

- What is this problem costing the business right now, in concrete terms? That might be lost revenue, wasted employee hours, or unhappy customers.
- Who experiences this problem most directly, and what does their day-to-day work look like?
- What would change for the business if this problem were properly solved?

These answers matter because they shape what an appropriate solution looks like. A problem costing the business a small amount each month deserves a modest, inexpensive fix. A problem that threatens a major customer contract deserves a much bigger investment.

This understanding also connects back to the product requirements material from Week 16. Once you know what a system's mistakes would actually cost the business, it becomes much easier to set clear quality targets and decide which kinds of failures are acceptable and which are not.

---

## 4. Requirements Gathering

> **In short:** Turn what you learned into a clear list, split into must-haves and nice-to-haves.

Requirements gathering is the careful process of taking everything learned during discovery and turning it into a clear, concrete list of what the solution must do. It builds on the product requirements ideas from Week 16, but here you work them out together with an external customer, rather than inside your own company.

A key skill is separating **what a customer asks for** from **what they actually need**. Suppose a customer asks for "real-time responses." When you dig in, you find that what they really need is "responses fast enough that our support agents don't feel like they're waiting," which might mean anything under a couple of seconds. That is a very different requirement, and usually a much easier and cheaper one to meet.

Good requirements gathering also involves **prioritizing**. A customer's wish list almost always contains more than can realistically be delivered within the available time and budget. Rather than promising everything, a skilled forward deployed engineer helps the customer sort their list into two groups:

- **Must-haves:** things the solution is useless without.
- **Nice-to-haves:** things that would be good, but can wait for a later version.

---

## 5. Technical Scoping

> **In short:** Agree in writing on what you will build, and what you **won't**.

Technical scoping means drawing clear boundaries around a project: exactly what will be built, and, just as importantly, exactly what **won't** be. It has to fit within the real limits of time, budget, and technical feasibility.

Scoping matters because, without it, projects suffer from **scope creep**. That is when a project's boundaries slowly expand, one reasonable-sounding request at a time ("could it also handle emails?", "could it also produce weekly reports?"), until the project is far larger, more expensive, and more complicated than anything originally agreed. A well-scoped project has explicit boundaries that both the customer and the engineering team have agreed on, including a clear definition of what success looks like.

Good scoping also means sequencing the work sensibly, which connects back to the AI product lifecycle from Week 16. Rather than building a complete, fully featured solution all at once, a skilled forward deployed engineer often proposes a staged approach:

1. Deliver a smaller, genuinely useful first version.
2. Learn from how people actually use it.
3. Expand from that solid, working foundation.

This avoids betting a large amount of time and money on a big, unproven, all-at-once plan.

---

## 6. Translating Business Requirements into Technical Solutions

> **In short:** Turn "we need faster answers" into real technical choices, and explain them back simply.

This is one of the most important skills in the whole role. It means taking the business-level understanding from discovery and converting it into concrete technical decisions, using everything covered in this course.

Here is a concrete example. Suppose the business requirement is: *"Our support team needs to answer customer questions faster, using our internal documentation."* That one sentence turns into a series of specific technical decisions, drawing on the RAG material from Week 7:

- What chunking strategy suits this particular documentation?
- What metadata (such as product name, document date, or department) should be captured with each chunk?
- Does the content need hybrid search, for example because users search for exact product codes as well as general topics?
- How will we evaluate the system, so we know it works well enough before real support agents rely on it?

A forward deployed engineer needs to be able to translate **in both directions**:

- **Business → technical:** understand the problem in the customer's own terms, and turn it into technical decisions.
- **Technical → business:** explain technical limits and trade-offs in business terms, so that a non-technical stakeholder can make an informed decision. For example, "adding a re-ranking step will make answers noticeably more accurate, but each answer will take about half a second longer."

---

## 7. System Constraints & Trade-offs

> **In short:** You can't have the fastest, cheapest, and best all at once, so show the options honestly.

Every real project has limits it must work within. Understanding those limits, and the trade-offs they force, is a core part of scoping. Customer projects usually involve balancing several competing concerns at once:

- **Cost.** The customer has a real budget, which connects back to the cost optimization material from Week 16.
- **Time.** The customer often has a real deadline, which limits how ambitious the solution can be.
- **Existing infrastructure.** The customer's current systems (explored in the next section) decide which technical approaches are even possible.

You can rarely maximize all of these at once. A useful way to picture it: building something fast, cheap, and of the highest quality is like pulling three ends of a rope. Pull harder on one, and at least one of the others usually gives way.

A skilled forward deployed engineer is honest about these trade-offs. Rather than promising everything, they lay out the real options, such as "we can build this faster, but it will cost more," or "we can make this much cheaper, but answer quality will be somewhat lower." Then they let the customer choose with accurate information, instead of discovering these trade-offs months later when the project is well underway.

---

## 8. Data & Integration Discovery

> **In short:** Look at the real data and real systems yourself. Don't rely on descriptions.

Data and integration discovery is the hands-on process of finding out exactly what data the customer has, and exactly which existing systems the new AI solution will need to connect to. It draws on the API integration material from Week 2 and the MCP material from Week 9.

This step matters enormously, because a lot of real AI project risk hides here:

- A customer might describe their documentation as "well organized." A closer look might reveal it is scattered across several disconnected systems, in inconsistent formats, with gaps and outdated pages.
- A customer might describe their systems as "easy to integrate with." A closer look might reveal complicated authentication, strict rate limits, or data-quality problems that were invisible from the high-level description.

This isn't because customers are being misleading. They often simply don't see these details day to day.

So the golden rule is: **look at the actual data and the actual systems yourself**, rather than relying only on the customer's verbal description. This uses the data cleaning and preparation skills from Week 2. Hands-on checking like this often uncovers surprises that change a project's scope and technical approach, which is why it is such a critical, and often underappreciated, early step.

---

## 9. Solution Architecture

> **In short:** Choose the simplest design that solves this customer's problem.

Solution architecture is designing the complete technical approach that will solve the customer's business problem. It brings together nearly every technical topic in this course into one coherent design, tailored to this particular customer.

A good solution architecture draws on the whole toolbox:

- Does the solution need RAG, agentic tool use, fine-tuning, or some combination?
- What infrastructure makes sense for the customer's scale and budget (the Week 13 infrastructure material)?
- What security and governance measures fit the sensitivity of the customer's data (the Week 12 security and governance material)?

One quality matters above all in a customer-facing setting: the design should **fit the customer's actual situation**. It shouldn't simply use the most impressive or most technically interesting approach available. A skilled forward deployed engineer resists the temptation to over-engineer, echoing the caution about unnecessary multi-agent complexity from Week 11. The goal is the **simplest, most reliable design** that genuinely solves the problem well. If a well-built RAG system solves the problem, there is no need for a team of five cooperating agents.

---

## 10. Technical Feasibility Analysis

> **In short:** Check early, with a small test on real data, whether the idea can work at all.

Technical feasibility analysis is the honest process of checking whether a proposed solution can realistically be built at all, given the real constraints and what today's technology can actually do.

This matters because AI capabilities have real limits. A skilled forward deployed engineer needs to assess honestly whether the customer's desired outcome is achievable, rather than promising something that sounds great but falls apart once hands-on work begins. This connects back to the hallucination detection and groundedness ideas from the Week 10 safety and guardrails material: you need to understand, and clearly communicate, how reliably an AI system can perform. That honesty matters most for high-stakes uses, where the customer's business depends on the system being right.

Good feasibility analysis often involves building a **small, quick prototype**, sometimes called a proof of concept, and testing it on the customer's real data before committing to a full build. For example, before promising an AI that answers questions from 10,000 internal documents, you might load 200 of them into a quick RAG prototype and check how often it finds the right answer.

This early, honest check protects both the customer and the engineering team from spending months on a project that turns out to have been unrealistic from the start. Building those quick prototypes well is exactly what the next page, Rapid Prototyping & AI Solution Development, is about.

---

## Putting It All Together

Discovery and scoping are about making sure you build **the right thing**, before you spend time building it well. Here is the flow this page walked through:

1. **Discover** the real problem behind the customer's request.
2. **Understand** why it matters to the business.
3. **Gather and prioritize** clear requirements.
4. **Scope** the project with clear boundaries and a staged plan.
5. **Translate** business needs into technical decisions, in both directions.
6. **Weigh** the constraints and trade-offs honestly.
7. **Check** the real data and systems yourself.
8. **Design** the simplest architecture that solves the problem.
9. **Test** feasibility early with a small prototype.

Get these steps right, and everything that follows (prototyping, deployment, and long-term support) is built on solid ground.
