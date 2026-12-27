---
title: "Production Deployment & Customer Integration"
description: "Transition validated AI prototypes into resilient customer cloud environments with enterprise API, security, and SSO integration."
weight: 163
toc: true
---

## The Big Picture First

The previous page covered rapid prototyping: getting something real and working in front of a customer quickly. This page covers what happens **after** a prototype has proven itself: turning it into something that lives permanently inside the customer's real, live production environment, handling real business traffic reliably, day after day.

This is a different kind of challenge from prototyping:

- A **prototype** only needs to work well enough to prove a point, in a controlled setting, for a limited time.
- A **production deployment** needs to keep working well indefinitely, inside the customer's real infrastructure, under their real constraints, often without the forward deployed engineer there to watch over it.

Think of the difference between a model bridge built for an engineering competition and a real bridge that thousands of cars cross every day. Both use the same basic design ideas. But the real bridge needs safety checks, inspections, maintenance plans, and a way to handle bad weather. Let's go through what it takes to make that transition well.

---

## 1. Production Readiness

> **In short:** Before going live, fix everything the prototype skipped.

Production readiness means carefully checking that a solution is truly ready to handle real, live customer traffic reliably. It builds on the production deployment material from Week 16, now applied to a solution that will run inside, or connect closely to, a customer's environment.

Getting from a working prototype to a production-ready system usually means **closing the gaps the prototype deliberately left open**. As the previous page described, a prototype often skips thorough error handling, security hardening, and monitoring in order to move quickly. Production readiness means going back and properly addressing each of those gaps, using the secure development practices from Week 12 and the production best practices from Week 16.

A useful practice is a formal **production readiness review**: a structured checklist that the team walks through before a solution goes live. A simplified version might ask:

- Is every external call protected by error handling, timeouts, and retries?
- Has the solution passed a security review?
- Are monitoring and alerts in place, and does someone know who responds to them?
- Is there a tested way to roll back to the previous version?
- Is the data backed up, and has restoring it been tested?

Skipping this review to save time risks the customer's very first real experience with the solution being an unexpected failure. That can badly damage the trust that the discovery and prototyping work spent so long building.

---

## 2. Cloud Deployment

> **In short:** Decide where it runs: your cloud, the customer's cloud, or their own servers.

This course has covered plenty of infrastructure: Kubernetes and containers in Week 1, and distributed infrastructure and AI serving in Week 13. Cloud deployment, here, means the practical decisions involved in getting a solution running somewhere the customer can reliably use it.

One decision is especially important in forward deployed engineering: **where will the solution actually run?** There are three common options:

- **On your company's infrastructure.** The solution runs in your own cloud account, and the customer accesses it remotely. This is often called a "hosted" or SaaS deployment.
- **In the customer's own cloud account.** The solution runs inside the customer's AWS, Azure, or Google Cloud environment. This is often called a "customer-hosted" deployment.
- **On-premises.** The solution runs on servers in the customer's own data centers, not in a public cloud at all.

The second and third options are often required because of the customer's **data residency** rules (laws or policies about where data is allowed to be stored) or their security policies, which connects back to the enterprise AI policies from the Week 12 governance material.

This choice has real consequences. When the solution runs in the customer's environment, the forward deployed engineer needs to know that customer's cloud provider and internal processes. They also usually have **less direct visibility and control** over the running system than they would on their own infrastructure. That challenge comes back later in this page, under troubleshooting customer environments.

---

## 3. Enterprise API Integration

> **In short:** A production integration must survive expired logins, rate limits, and outages.

The previous page covered connecting to enterprise systems during prototyping. Enterprise API integration, here, means hardening that same integration work until it is reliable enough for production. It builds on the API integration and error handling patterns from Week 2.

The difference between a prototype integration and a production integration comes down to **robustness**. A production integration must handle every realistic way an enterprise system can misbehave:

- **Expired authentication tokens,** which need to be refreshed automatically.
- **Rate limits,** which mean slowing down and retrying, rather than failing.
- **Temporary outages,** which mean retrying with sensible waits in between.
- **Unexpected changes to an API's response format,** which should be detected clearly, rather than silently producing wrong results.

This uses the retry and error-recovery patterns from Week 2 and Week 9. A prototype can get away with simply failing when something unexpected happens. A production system has to handle the same situation gracefully, without disrupting the customer's business.

Another practical skill is **managing integrations over time**. Enterprise systems change: an API gets a new version, or a field gets renamed. Just as the Week 10 LLMOps material described versioning prompts and keeping a model registry, a well-maintained integration needs a deliberate way to track which version of each system it depends on and to notice changes early, so it doesn't silently break the moment the customer updates something on their side.

---

## 4. Authentication & Authorization

> **In short:** Authentication asks "who are you?" Authorization asks "what may you do?"

These two words sound alike, but they mean different things, and both matter a great deal in a customer deployment:

- **Authentication** answers: *who is this user?* (for example, logging in).
- **Authorization** answers: *what is this user allowed to do or see?*

A helpful analogy is a hotel. Showing your ID at the front desk is authentication: it proves who you are. The key card you then receive is authorization: it opens your room and the gym, but not other guests' rooms.

Week 16 covered authentication for AI products, and Week 5 covered role-based access control (RBAC), which is one common way of handling authorization.

Authorization is especially important in enterprise deployments, connecting back to the access control ideas from the Week 12 governance material. An enterprise customer has many employees who need different levels of access. A customer support employee might need the RAG system to search customer service documentation, while a finance employee needs separate financial documentation. Neither should be able to see the other's sensitive information through the AI system. In a RAG system, that means permissions have to be respected **at retrieval time**: the system should only ever retrieve documents the current user is allowed to see.

There is also a practical rule: **integrate with the customer's existing login system** instead of building a separate one just for your solution. Most enterprises use **single sign-on (SSO)**, which lets employees use one company login for many different applications. Plugging into SSO means employees don't need yet another username and password, and the customer's existing permission structure carries over naturally into your solution.

---

## 5. Data Security

> **In short:** Know exactly where the customer's data goes, and be able to explain it.

Data security and privacy have been covered from several angles in this course, most notably in Week 12. In a production customer deployment, the same rigor has to be kept up every day, because the solution is now handling the customer's real, sensitive data.

A key part of this is knowing **exactly where the customer's data flows** through your solution, which connects back to the AI attack surface idea from Week 12. A forward deployed engineer should be able to answer clearly:

- Is the customer's sensitive data sent to an external AI model provider?
- Is it stored in a vector database (the Week 7 vector database material)?
- Is any of it written into logs (see the observability section below)?

Many enterprise customers have strict rules about where their data may go. So every one of these data flows should be clearly documented and honestly explained to the customer.

This also connects to the AI compliance material from Week 12. A customer in a regulated industry, such as healthcare or banking, will often require formal documentation and guarantees about how their data is handled **before** they will allow a new AI solution into their production environment at all.

---

## 6. Observability

> **In short:** See enough to fix problems, without logging private data.

Observability was covered in depth in Week 10. In a customer deployment, there is an extra complication: the solution may run inside, or depend on, the customer's environment, rather than only on your company's infrastructure.

The practical challenge is **keeping visibility into how the solution is behaving** even when it runs partly or fully in the customer's infrastructure. The OpenTelemetry standard from Week 10 helps here. Because it is an open, vendor-neutral way of collecting logs, metrics, and traces, it works wherever the solution happens to run, and the data can be sent to whichever monitoring tools the customer or your team uses.

There is a balance to strike. Your team needs enough visibility to troubleshoot problems and maintain the solution. But that visibility must not come at the cost of exposing the customer's sensitive data, as covered in the data security section above. In practice, this means being careful about **what gets logged in the first place**. For example, you might log that a request took 2.3 seconds and retrieved 5 documents, without logging the full text of the user's question or the documents themselves.

---

## 7. Performance Optimization

> **In short:** Find out what "fast enough" means for **this** customer.

Performance has come up several times in this course, most directly in the Week 13 AI serving material. In a customer deployment, performance work is shaped by **this specific customer's real usage** and expectations.

The key skill is understanding the customer's actual performance needs, using the product requirements ideas from Week 16, instead of applying one generic standard to everyone. For example:

- A customer whose employees use the solution **interactively**, while waiting at their screens, needs fast responses: every second of delay is noticeable.
- A customer who processes a **large batch of documents overnight** cares much more about total throughput and cost than about the speed of any single request. This is where the batching ideas from Week 13 become useful.

Performance work also has to fit within the customer's infrastructure, which connects back to the constraints and trade-offs discussion in the first Week 17 page. The customer's environment might have real limits, such as no GPUs available, or a network connection between systems that adds delay. A skilled forward deployed engineer works honestly within those limits, rather than promising performance the infrastructure can't support.

---

## 8. Reliability & Fault Tolerance

> **In short:** When one part fails, keep offering something useful instead of nothing.

Reliability and fault tolerance were covered in the Week 5 deployment material and the Week 16 production scaling material, including horizontal scaling and disaster recovery. In a customer-facing deployment, the stakes are especially high.

Here's why. An unreliable solution isn't just a technical problem. It **damages the trust** that the discovery, scoping, and prototyping work spent so long building. A customer who put real faith in a new AI solution, and then sees it fail once it goes live, often becomes skeptical of AI projects in general, not just this one.

A key approach is designing for **graceful degradation**, an idea from the Week 11 production-ready agentic system design material. A well-built production system doesn't collapse completely the moment one part goes wrong. Instead, it keeps offering reduced, but still useful, functionality. For example:

- If the AI model provider is temporarily down, a support assistant could fall back to showing the most relevant help articles using plain search, instead of showing an error page.
- If a slow re-ranking step times out, the system could still answer using the un-re-ranked search results.

The goal is to avoid an all-or-nothing design, where one failing component takes the whole solution offline.

---

## 9. Troubleshooting Customer Environments

> **In short:** You often can't log in to the customer's systems, so build in tools that collect the facts.

Troubleshooting customer environments means diagnosing and fixing problems in a solution that runs inside a customer's environment, usually with **far less direct access** than you would have in your own company's systems.

This makes troubleshooting distinctly harder. When a problem happens in your own infrastructure, you can log in and investigate immediately, using the monitoring tools from Week 10. When it happens inside a customer's environment, you often have to work **through the customer's own team**: asking them to run specific diagnostic commands, share specific log files, or take screenshots, and then piecing together what happened indirectly. It is a bit like a doctor diagnosing a patient over the phone instead of in person.

The best defense is to **build diagnostic tools into the solution from the start**, connecting back to the observability section above. For example, a single "collect diagnostics" command that gathers recent errors, configuration settings, and version numbers into one file (with sensitive data removed) that the customer can easily send to you. Without something like this, even a simple problem can turn into days of back-and-forth just to gather the basic information needed to begin.

---

## 10. Incident Resolution

> **In short:** During a problem, clear and regular updates matter as much as the fix.

Incident management was covered in Week 16. Incident resolution, here, means applying that same discipline in a customer-facing setting, where **clear communication with the customer** matters just as much as the technical fix.

A customer experiencing a live problem wants to know three things:

- What is happening?
- Roughly how long will it take to fix?
- What should they do in the meantime?

A skilled forward deployed engineer gives clear, honest, regular updates throughout an incident, even when the update is simply "we're still investigating; next update in 30 minutes." Going quiet leaves the customer anxious and imagining the worst.

The **postmortem** practice from Week 16 matters especially here. After the incident, sharing an honest, clear account of what happened, why it happened, and what specific changes will prevent it from happening again helps rebuild and even strengthen trust. Without one, the customer is left wondering whether the underlying problem was ever really fixed.

---

## 11. Deployment & Rollback Strategies

> **In short:** Always have a quick, tested way back to the last good version.

Deployment strategies such as blue-green, canary, and rolling deployments were covered in Week 5 and Week 16. In a customer-facing setting, it is especially important to have a **reliable rollback plan** ready at all times.

A **rollback** means quickly returning to the previous, known-good version when a new release causes problems. Because a problem in a customer's live environment carries such high stakes, a forward deployed engineer needs a fast, dependable way to undo a bad change the moment it is spotted. That means always keeping the previous working version ready to restore. This should cover not just the application code, but also the exact model version (tracked in a model registry, from Week 10), the prompts, and the configuration. That way, nobody is scrambling to rebuild an old version in the middle of a live incident.

An important habit is **testing the rollback process itself**, regularly and ahead of time, just like the disaster recovery testing from Week 16. A well-prepared team doesn't find out whether its rollback works during a real emergency. It checks, in advance, through deliberate practice. Think of it like a fire drill: you practice the evacuation route before there's a fire, not during one.

---

## 12. Production Support

> **In short:** Launch day is the start of the work, not the end.

Production support is the ongoing responsibility of keeping a deployed solution working well for the customer over a long period, well beyond launch day.

Here is the key idea: **going live is not the finish line.** A successful production deployment is never a one-time event that can be marked "done." Real production support means continuously:

- **Monitoring** how the solution actually behaves in the real world (see the observability section above).
- **Gathering and acting on customer feedback** (the customer feedback loops from the previous page).
- **Making small, steady improvements** that keep the solution working well as the customer's needs, data, and usage patterns change over time.

This is the same continuous-improvement mindset that has appeared throughout this course, from the monitoring material in Week 10 to the alignment material in Week 14 and the production material in Week 16.

---

## Putting It All Together

Production deployment is where a proven idea becomes something a customer's business can depend on. Here is the flow this page walked through:

- **Check production readiness** and close the gaps the prototype left open.
- **Decide where the solution runs,** and understand what that means for access and control.
- **Harden integrations, authentication, and authorization** so they work with the customer's real systems and permissions.
- **Protect the customer's data** and know exactly where it flows.
- **Keep visibility** through observability, without exposing sensitive data.
- **Tune performance** to this customer's actual usage.
- **Design for reliability,** with graceful degradation and tested rollbacks.
- **Handle problems well,** through good diagnostics, honest incident communication, and postmortems.
- **Keep supporting and improving** the solution after launch.

There is one more piece that holds all of this together: the human side. Even the best-built system only succeeds if the customer understands it, trusts it, and can keep it running. That is the subject of the final page of this week, Customer Engineering & Communication.
