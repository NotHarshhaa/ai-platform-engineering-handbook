---
title: "Customer Engineering & Communication"
description: "Communicate complex AI architectures, tradeoffs, reliability metrics, and operational handoffs clearly to executive and engineering stakeholders."
weight: 164
toc: true
---

## The Big Picture First

This is the last page of Week 17, and it's worth pausing on why it comes last. Everything covered so far (the technical depth of the first sixteen weeks, plus the discovery, prototyping, and production deployment work from earlier this week) only delivers real value if the people on the customer's side can **understand it, trust it, and keep it running**.

Imagine a forward deployed engineer who builds a brilliant technical solution, but can't explain it clearly, doesn't document it well, and never builds real trust with the people who will depend on it. That brilliant work is at risk of never being properly understood, adopted, or maintained once the engineer moves on to another project.

This page is about that essential, and often underestimated, other half of the job: communication.

---

## 1. Technical Communication

> **In short:** Explain the same idea with more or less detail, depending on who is listening.

Technical communication is the skill of explaining technical ideas clearly to people with very different levels of technical background. Much of what makes an explanation good comes down to matching the level of detail and the vocabulary to whoever is listening.

Take one concept, such as how a RAG system works. It needs to be explained differently depending on the audience:

- **An engineer on the customer's team** might want precise details about the chunking strategy and the embedding model.
- **A business stakeholder** might only need to know that the system searches the company's documents to find relevant information before answering, and roughly how often it gets the answer right.

A skilled forward deployed engineer reads the audience and adjusts the explanation, **without watering down the substance**. Both explanations above are true. They just zoom in to different levels of detail.

A related skill is using **analogies and concrete examples** instead of abstract jargon. This course has used this technique throughout, such as the open-book exam analogy for RAG in Week 7, and the phone-and-apps analogy for MCP in Week 9. Good technical communication links a new, unfamiliar idea to something the listener already understands, rather than explaining one unfamiliar idea using even more unfamiliar vocabulary.

---

## 2. Explaining AI Systems to Customers

> **In short:** Be honest that AI is usually right, not always right.

Explaining AI systems is a special case of technical communication, and it is harder than explaining ordinary software. The reason is that AI systems behave differently from the traditional software customers are used to.

Most people expect software to be **deterministic**: the same input always produces the same output, and a feature either works or it doesn't. As the AI UX principles from Week 16 explained, AI systems don't behave quite like that. Explaining an AI system honestly means helping the customer understand that:

- It will sometimes make mistakes.
- Its answers can change a little depending on how a question is worded.
- "Accuracy" isn't a simple yes-or-no property. It is more like a percentage, which can be measured and improved, but rarely reaches 100%.

A useful comparison: traditional software is like a calculator, which always gives the same answer to the same sum. An AI system is more like a knowledgeable new colleague: usually very helpful, occasionally wrong, and best used with some sensible checking.

A skilled forward deployed engineer explains these realities honestly, and avoids two opposite mistakes:

- **Overselling** the system, which leads to disappointment later.
- **Underselling** it out of excessive caution, which can stop the customer from adopting a genuinely useful tool.

This draws on the safety and guardrails material from Week 10 and the alignment material from Week 14. The aim is to explain ideas like **groundedness** (whether an answer is actually supported by the source documents) in plain language, so the customer forms realistic expectations of how the system will behave.

---

## 3. Architecture Presentations

> **In short:** Start with the business problem, then the big picture, then the details.

An architecture presentation is where you present the structure and design of a solution, whether proposed or already built, to a customer audience. It builds on the solution architecture ideas from the first Week 17 page.

A good architecture presentation works **in layers**, from big picture to fine detail, rather than diving straight into the deepest technical details. It typically:

1. Opens with **the business problem** being solved.
2. Moves to a **high-level overview** of the approach.
3. Only then goes into **specific components**, such as the RAG pipeline, the agent design, and the integration points, for the people in the room who want or need that detail.

This is like showing someone a map. You start with the whole country, then zoom into the region, and only zoom down to street level when someone needs directions to a specific address.

**Clear, simple diagrams** help enormously. A diagram for a customer presentation should deliberately leave out low-level details that don't matter to the audience, so a non-technical stakeholder can follow it. At the same time, it must still represent the real system **accurately and honestly**. Simplifying is fine; misrepresenting is not.

---

## 4. Technical Documentation

> **In short:** Write for the people who will run it, use it, and change it later.

Technical documentation is the written material that describes a deployed solution: how it works, how to use it, and how to maintain it. (Week 16 covered *documentation agents*, AI tools that help produce documentation. Here, the focus is on the documentation itself and what makes it good.)

Good documentation in a customer setting has to serve several audiences at once:

- **The customer's technical team,** so they can maintain and troubleshoot the solution themselves (the troubleshooting challenge from the previous page).
- **The customer's end users,** so they can use the solution well (the AI UX principles from Week 16).
- **Future engineers,** from your company or the customer's, who will need to understand or change the solution long after the original forward deployed engineer has moved on.

An important habit is **keeping documentation up to date** as the solution changes. Out-of-date documentation isn't just unhelpful; it can be actively harmful. People trust documentation to describe how the system works **now**, and they will make decisions based on it. If it describes how the system worked six months ago, those decisions can be wrong.

---

## 5. Architecture Decision Records

> **In short:** An ADR is a short note that says what you decided and why.

An **Architecture Decision Record**, usually shortened to **ADR**, is a short, focused document that captures one significant technical decision: what was decided, why, and which alternatives were considered and rejected.

This matters because a real project involves many significant decisions. Examples include which vector database to use, which chunking strategy to choose, or whether to use an agent at all instead of a simpler approach. These come straight out of the scoping and trade-off discussions in the first Week 17 page.

Without a written record, the reasons behind these decisions fade over time. Later, an engineer working on the system might:

- **Waste effort** re-debating a decision that was already carefully thought through.
- **Accidentally undo a deliberate choice,** simply because they never knew why it was made.

A good ADR is short. It usually covers just four things:

- **The problem** being addressed.
- **The options** that were considered.
- **The decision** that was made.
- **The reasoning** behind it.

For example:

> **ADR-004: Use hybrid search instead of semantic search only**
>
> **Problem:** Support agents often search for exact product codes (such as "XR-2041"), which semantic search alone struggles to match.
>
> **Options considered:** Semantic search only; keyword search only; hybrid search.
>
> **Decision:** Hybrid search.
>
> **Reasoning:** In testing, hybrid search found the right document for 92% of product-code questions, compared with 61% for semantic search only, with only a small increase in response time.

Writing ADRs consistently throughout a project builds lasting **institutional memory**: knowledge that stays with the project, even when people leave. ADRs serve a similar purpose to the model cards from the Week 12 governance material, but they record decisions about a system's design rather than facts about a trained model.

---

## 6. Writing Implementation Guides

> **In short:** Give clear steps, and say why each one matters.

An implementation guide is practical, step-by-step documentation that walks a reader through setting up, configuring, or extending a deployed solution.

A guide written for a customer needs to be **more careful and more explicit** than internal notes written for your own team. The customer's team usually has far less background on the solution's design than the engineer who built it. So a good guide explains not just **what** to do at each step, but **why** that step matters. Then, if something doesn't go exactly as described, the reader understands enough to troubleshoot sensibly.

For example, instead of just writing:

> Set `MAX_CHUNK_SIZE=800`.

a better guide would say:

> Set `MAX_CHUNK_SIZE=800`. This controls how large each piece of a document is when it's stored for search. Larger values give the model more context per chunk, but can make search results less precise.

A very useful habit is **testing your own guide** by asking someone unfamiliar with the solution to follow it from start to finish. This is similar to the prompt testing approach from the Week 6 prompt engineering material: you only find out whether instructions really work by trying them out. A guide that only makes sense to someone who already understands the system isn't doing its job, because its whole purpose is to help someone who doesn't.

---

## 7. Managing Technical Trade-offs

> **In short:** Show the options, recommend one, and let the customer decide.

The first Week 17 page covered identifying constraints and trade-offs during scoping. Managing technical trade-offs, here, means the ongoing communication work of helping the customer make good, informed decisions about trade-offs **throughout the whole life of a project**, not only at the start.

This matters because trade-offs keep appearing long after scoping is done. A new requirement might come up halfway through that forces a choice between speed and accuracy. A budget might shrink, forcing an earlier decision to be revisited.

A skilled forward deployed engineer keeps bringing these trade-offs to the customer clearly as they arise. They don't quietly make important decisions on the customer's behalf without the customer knowing. A simple, effective format is:

1. **Here's the situation.**
2. **Here are the options, and what each one would mean for you.**
3. **Here's what I recommend, and why.**
4. **It's your call.**

This reflects a principle that has run throughout this course: present the real options and their real consequences honestly, and let the person who owns the decision make it with full information.

---

## 8. Stakeholder Communication

> **In short:** Tell every group the same facts, in the form that suits them.

**Stakeholders** are all the people who have a stake in how a project turns out. Stakeholder communication is the skill of keeping all of them appropriately informed, and it draws on every customer-facing skill in this week.

A real customer project usually involves several kinds of stakeholders, each needing a different style of communication:

- **Executive sponsors** (the senior leaders funding the project) need short, high-level updates focused on business outcomes. They mainly care whether the project is delivering value, using the business problem and impact measures covered in this week's material, not about deep technical detail.
- **Technical stakeholders** on the customer's team need much more technical detail, through the documentation and architecture presentations described above.
- **End users** need practical, usage-focused guidance: how to use the solution day to day, and what to do when something seems wrong (the AI UX principles from Week 16).

For example, the same week's progress might reach each group differently:

- **To the executive sponsor:** "Ticket response time is down 30% in the pilot team. We're on track to expand to two more teams next month."
- **To the customer's engineers:** "We switched to hybrid search and added a re-ranking step. Retrieval accuracy rose from 78% to 89%. Details are in ADR-007."
- **To end users:** "The assistant now handles product-code searches much better. If an answer looks wrong, click 'Report' so we can fix it."

The key rule: **tailor the format and level of detail for each audience, but keep the underlying facts the same for everyone.** Telling executives that everything is going perfectly while telling engineers about serious problems is a fast way to lose everyone's trust once the two groups compare notes.

---

## 9. Customer Feedback

> **In short:** Welcome criticism, and show that you acted on it.

The previous pages covered customer feedback loops during prototyping. Customer feedback, here, means the broader, ongoing practice of collecting and acting on feedback throughout the whole life of a project and the customer relationship. It builds on the AI analytics and user feedback loops ideas from Week 16, viewed through a more personal, relationship-focused lens.

An important skill is creating a **safe space for honest, even critical, feedback**. A customer who senses that their concerns will be brushed aside or argued with will simply stop sharing them, and then you lose your best source of information about what isn't working.

A skilled forward deployed engineer:

- **Welcomes criticism openly,** for example: "Thanks for flagging that. Can you show me an example?" rather than becoming defensive.
- **Shows, through visible follow-up action,** that feedback leads to real improvements.

---

## 10. Iterative Solution Improvement

> **In short:** Keep improving the solution after it goes live.

The second Week 17 page covered iterative development during early prototyping. Iterative solution improvement applies the same philosophy to a solution that is **already live** in the customer's production environment. It continues the iterative improvement themes from Week 16.

A healthy, long-term customer relationship treats a deployed solution as something that **keeps evolving**, not something that was finished the moment it went live. A skilled forward deployed engineer keeps watching how the solution performs in real use, using the AI analytics ideas from Week 16, and keeps bringing concrete improvement proposals back to the customer.

For example, by looking at which questions the system answers poorly, using the RAG evaluation methods from the Week 7 Advanced RAG material, an engineer might notice that questions about a recently launched product often fail. That leads to a concrete proposal: add the new product's documentation to the knowledge base and re-test.

This ongoing care directly strengthens the relationship. A customer who sees the engineer still improving their solution months after launch develops deep confidence. That is very different from an engineer who quietly disappears the moment the project is technically "complete."

---

## 11. Measuring Solution Impact

> **In short:** Compare the results with the goal you agreed at the start, using real numbers.

AI analytics was covered in Week 16 for products in general. Measuring solution impact, here, means checking, with real numbers, whether a deployed solution is delivering real value **for this specific customer**.

This closes the circle that began in the first Week 17 page. The project started with a specific business problem and a specific definition of success. Measuring impact means going back and **honestly checking whether that goal was achieved**, using concrete numbers such as:

- Support response time dropped from 4 hours to 90 minutes.
- Manual document processing went from 20 hours a week to 5.
- Customer satisfaction scores rose by 12 points.

These are the same kind of business impact metrics described in Week 16.

Measuring impact serves two important purposes:

- **Accountability.** In the spirit of the AI governance material from Week 12, it honestly confirms whether a significant investment of time and money paid off as intended. If it didn't, the measurements show where to improve.
- **Evidence for future investment.** A customer who can see clear, measured proof that their first AI project delivered value is far more likely to trust and fund the next one, compared with a customer who is just asked to take it on faith.

---

## 12. Building Long-Term Customer Trust

> **In short:** Trust grows slowly through honest, reliable work, and can be lost in a day.

To close out this week: long-term customer trust is the result of doing everything in this week's material well, consistently, over a long period of time.

Trust isn't built through one impressive moment. It is built gradually, through a steady pattern of:

- **Honest communication** (technical communication and explaining AI systems, from the start of this page).
- **Reliable execution** (production readiness and reliability, from the previous page).
- **Honest handling of problems when they happen** (incident resolution and postmortems, from the previous page).
- **Ongoing care for the customer's success,** long after the initial project is delivered (iterative solution improvement, above).

There's one more honest truth worth remembering: **trust takes a long time to build, but it can be lost very quickly**, sometimes through a single dishonest message or one badly handled failure.

That is why every practice in this week matters so much: honest communication, careful documentation, transparent trade-off discussions, and genuine responsiveness to feedback. These are not "soft skills" that sit separately from the real technical work. They are the **connecting tissue** that decides whether all the technical work from these seventeen weeks turns into a solution people actually use and rely on.

---

## Putting It All Together

This week followed one customer project from start to finish:

1. **Discovery & scoping:** work out the real problem and what to build.
2. **Rapid prototyping:** prove the idea quickly, on real data, with the customer involved.
3. **Production deployment:** turn the proven idea into a reliable, secure, live system.
4. **Customer engineering & communication:** explain it, document it, measure it, and keep improving it, building trust at every step.

This week also completes the main teaching part of the course. The first sixteen weeks gave you the technical foundation: models, RAG, agents, infrastructure, security, and fine-tuning. This week showed how to connect that foundation to a real customer's real problem.

Both halves are needed:

- An engineer with strong customer skills but a weak technical foundation will struggle to deliver a solution that actually works.
- An engineer with deep technical skills but weak discovery and communication skills will struggle to build the right thing, or to get the customer to trust and adopt it.

Real-world impact comes from combining the two: understanding a real human problem well, building something useful to solve it, deploying it reliably, and continuing to care for it, and for the people who depend on it, over time. That is the most important idea to carry forward from this course.

One step remains. In **Week 18**, you'll turn everything you've learned into clear interview answers, practice system design, and plan a capstone project that proves your skills.
