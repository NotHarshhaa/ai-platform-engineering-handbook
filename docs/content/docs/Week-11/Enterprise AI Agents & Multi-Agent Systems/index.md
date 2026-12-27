---
title: "Enterprise AI Agents & Multi-Agent Systems"
description: "Build specialized enterprise DevOps, SRE, and security agents coordinated in governed multi-agent topologies with human oversight."
weight: 100
toc: true
---

## The Big Picture First

In Week 8 you learned what an AI agent is: a model that runs in a loop, thinking, acting with tools, looking at the result, and deciding what to do next. In Week 9 you gave agents memory and tools. In Week 10 you learned how to watch them, guard them, and ship them safely.

This week asks a bigger question: **what does it take for agents to do real work inside a company?**

A demo agent that books a pretend meeting is easy. An agent that restarts a production database at 3am is a very different thing. In a company, mistakes cost money, security matters a lot, and every action may need to be explained to an auditor later.

Here's a helpful way to think about it. A **simple AI assistant is like a very smart reference book**: you ask, it answers, it stops. An **enterprise agent is more like a new employee**: it gets a job title, a set of keys (permissions), a manager who approves risky decisions, and a record of everything it did. This page covers how to design that "employee," the different jobs agents do in engineering teams, and how several agents can work together as a team.

---

## 1. Enterprise Agent Design

> **In short:** A company agent needs good tools, memory, limits enforced by code, logs, and a fit with existing rules.

As a quick reminder, an agent works in a loop: **think, act, observe, think again**, until it finishes the task or decides it can't. Enterprise agents use the same loop, often described as **sense → plan → act → evaluate**:

| Step | What the agent does | Example (a disk-full alert) |
|---|---|---|
| **Sense** | Reads data, logs, or system state | Reads the alert and checks disk usage on the server |
| **Plan** | Decides what to do and in what order | "Find the biggest folders, check if old logs can be deleted" |
| **Act** | Runs the actions against real systems | Compresses log files older than 7 days |
| **Evaluate** | Checks whether it worked | Disk usage dropped from 95% to 60%, so the task is done |

Getting this loop right in a company is hard, because company systems are connected to each other, and one wrong step can ripple outwards. Five design areas matter most.

**Tool design** is the most important part. Tools are how the agent touches the world: the APIs it calls, the databases it queries, the commands it runs (you met tool calling in Week 9). A badly designed tool causes mistakes even when the agent's reasoning is correct. Good enterprise tools:

- **Do one thing clearly.** `restart_service(name)` is better than `run_any_shell_command(cmd)`.
- **Have guardrails built in.** The tool itself refuses dangerous inputs, for example refusing to delete a production database.
- **Return clear, structured results.** The agent needs to understand what happened, such as `{"status": "restarted", "uptime_seconds": 4}`.
- **Fail safely and loudly.** A tool should say "I failed, and here's why" instead of quietly pretending it succeeded.

**Memory architecture** decides how the agent keeps track of long tasks. You saw these memory types in Week 9:

- **Working memory**: the current conversation and recent results.
- **Episodic memory**: what it did in past runs ("last Tuesday this same alert was caused by a log rotation bug").
- **Semantic memory**: facts about its environment ("the payments service depends on the orders database").
- **Procedural memory**: saved step-by-step routines for common tasks.

Good memory is what lets an agent handle tasks that last hours or days, not just seconds.

**Trust and safety boundaries** separate a production agent from a research toy. An enterprise agent needs:

- a clearly written list of what it is allowed to do (its **operating envelope**),
- human confirmation before anything that can't be undone,
- a complete audit log of what it did and why,
- a safe way to stop when a situation is outside its scope.

The key idea is that these limits must be **enforced by the system**, not just hoped for. You don't rely on the agent "deciding" not to delete things. You make sure it can't.

**Determinism and reproducibility** matter because AI models don't always give the same answer twice. So you can't just "re-run it" to see what went wrong. Instead, the agent must log its **full reasoning**: what it did, why, what information it used, and what other options it considered. In regulated industries like banking or healthcare, an agent that can't explain its decisions simply can't be used.

**Fitting into the organization** is the last piece. An enterprise agent should log in through the company's existing identity system, respect existing access rules, send alerts to existing monitoring tools, and follow existing change-approval processes. An agent with root access to everything that skips every approval is not useful, no matter how clever it is.

---

## 2. DevOps Agents

> **In short:** DevOps agents read and explain freely, but ask before they change production.

DevOps is the work of getting code built, deployed, and running reliably. A lot of it is repetitive pattern-matching: reading build logs, checking infrastructure, editing config files, triggering pipelines, and checking that things came up correctly. That makes DevOps a natural home for agents.

A **DevOps agent** takes over this repetitive operational work, either fully on its own or with a human approving key steps.

**CI/CD pipeline help.** (CI/CD means continuous integration and continuous delivery: the automated pipeline that builds, tests, and deploys code, which you met in Week 1.) When a build fails, an engineer usually scrolls through hundreds of log lines to find the cause. An agent can read the same log, spot the pattern, and either fix it or explain it:

```text
Build #482 failed.
Cause: test_payment_refund timed out after 30s.
Pattern: the same test timed out in 3 of the last 5 builds,
always when the staging database was under load.
Suggestion: this looks like a flaky test, not a code bug.
```

What might take a junior engineer 30 minutes can often be done in under a minute.

**Deployment health monitoring.** The agent watches deployments continuously, notices when success rates drop, and spots patterns, such as "deploys that touch the auth service fail twice as often." It looks for signs of trouble before something actually breaks.

**Infrastructure configuration help.** Terraform, Kubernetes YAML, and Helm charts (Weeks 1 and 4) all have correct patterns and common mistakes. An agent can review a config before it's applied, catch problems, and suggest fixes. The engineer still decides *what* to build. The agent helps with the mechanical details.

**On-call support** is probably the most valuable use. When an alert fires at 3am, a tired engineer has to understand a complex situation fast. An agent that has already checked which services are affected, pulled recent deployments, looked at resource usage, and found similar past incidents changes the experience from "start from zero in a fog" to "here's what I know so far, where do you want to look next?"

**The golden rule for DevOps agents is the human-in-the-loop policy.** Split actions into two groups:

| Type of action | Examples | Policy |
|---|---|---|
| **Read-only** | Reading logs, running queries, checking status | Agent can do these on its own |
| **Write** | Deploying, changing infrastructure, restarting services | Needs human approval, unless it's on a short pre-approved list (for example, "restarting the cache service is always OK") |

This keeps the agent useful without giving it unchecked power over production.

---

## 3. SRE Agents

> **In short:** SRE agents sort alerts, follow runbooks, and help find what's really broken.

Site Reliability Engineering (SRE) is about keeping large systems reliable, available, and fast. It includes **reactive** work (responding to incidents) and **proactive** work (preventing the next one). Agents help with both.

An **SRE agent** has access to observability data (metrics, logs, traces, and alerts, which you met in Week 1) and knows how to interpret it. Its job is to help answer four questions: *Is something wrong? What exactly? Why? What should we do?*

**Smarter alerting.** Real systems produce huge numbers of alerts. Many are low priority, duplicates, or missing context. An SRE agent can sort real problems from noise, group related alerts together, and rank the rest by actual impact. The goal: when a human gets paged, the page is worth waking up for and comes with useful context.

**Runbook automation.** A runbook is a written procedure for a common situation: "if this alert fires, check X, then do Y." An SRE agent doesn't just read the runbook, it **runs** it against real systems. A smarter agent also notices when a situation doesn't match any runbook and hands it to a human.

**Incident correlation.** When many alerts fire at once, some are the **cause** and most are **symptoms**. If the database goes down, every service that uses it starts failing too, so you might see 30 alerts at once. An experienced engineer knows the database alert is the real one. An agent that knows the **dependency map** (which service depends on which) can do the same: highlight the root cause and quiet the rest.

**SLO and burn-rate monitoring.** An SLO (Service Level Objective) is a reliability target, such as "99.9% of requests should succeed." The small amount of failure that target still allows is called the **error budget**, and the **burn rate** is how fast you're using it up.

Here's a quick example. With a 99.9% target over 30 days, you can afford about 43 minutes of failure per month. If you've already used 30 minutes by day 5, the burn rate is far too high, and you'll run out long before the month ends. An agent can watch burn rates across every service, warn early, point to which failures are eating the budget, and predict when it will run out.

**Post-incident write-ups.** After an incident, someone writes a post-mortem: what happened, the impact, the cause, what fixed it, and what to change. That means pulling together alert timelines, deploy records, chat logs, and graphs. An agent can gather all of it, put it in time order, and draft the document. A human then reviews and improves it. Starting from a fact-filled draft is much faster than starting from a blank page.

---

## 4. Security Agents

> **In short:** Security agents look through huge numbers of events and pass on the few that matter.

Security work involves scanning huge volumes of events for rare but important signals, which suits agents well. But mistakes are costly in both directions. Too many false alarms wear out the security team, and missed threats leave the company exposed.

A **security agent** reads security data (firewall logs, login records, endpoint alerts, network traffic, cloud API activity) and looks for signs of attacks, policy violations, or weaknesses.

**Threat detection and triage.** A security operations center (SOC) can receive millions of events a day, and almost all are harmless. Humans can only check a small fraction. An agent can look at all of them, connect signals from different sources, and pass along only the ones that need a human. The analyst still makes the final call. The agent solves the **volume** problem.

**Vulnerability management.** Every company runs some software with known security holes. The hard part is knowing which ones actually matter. An agent can match newly announced vulnerabilities against the company's software list and ask practical questions: *Is this service exposed to the internet? Can it reach sensitive systems?* Then it ranks the fix list by real risk.

**Identity and access anomaly detection.** Stolen passwords are one of the most common ways attackers get in. Normal users have habits: similar login times, similar locations, similar systems. If an account suddenly logs in from a new country at 4am and downloads 50 GB of data, that's a warning sign. The hard part is telling real attacks apart from normal changes, like an employee who is travelling or has started a new project.

**Policy compliance checking** is low-risk and very useful. Given rules like "no storage bucket may be public" or "every service account must have minimal permissions," an agent can scan cloud settings all the time, find violations, and open tickets or apply simple fixes. This replaces the occasional manual audit with always-on checking.

**Incident response orchestration.** A security incident needs fast, coordinated action: isolate affected machines, revoke stolen credentials, save evidence, and notify the right people. An agent can do the safe automatic steps (pulling logs, isolating a network segment) **while** showing options to human responders for the decisions that need judgment.

Because security agents have access to very sensitive systems, **least privilege** (give only the access that's truly needed) matters more here than anywhere else. Every action must be logged, partly because those logs may later be needed as evidence.

---

## 5. Platform Engineering Agents

> **In short:** A platform agent is a friendly help desk for developers.

In Week 4 you learned about Internal Developer Platforms (IDPs): shared tools that help developers build, deploy, and run software without reinventing everything. Platform engineers are constantly switching tasks: setting up infrastructure for one team, reviewing configs for another, fixing a pipeline for a third. Much of this follows patterns an agent can handle.

A **platform engineering agent** acts as a friendly front desk between developers and the platform. It handles routine requests, guides developers through harder ones, and keeps standards in place.

**Self-service requests** are the biggest win. Without an agent, a developer who needs a new database files a ticket and waits for a human. With an agent, the conversation might look like this:

> **Developer:** I need a Postgres database for the new invoices service.
>
> **Agent:** Sure. Is this for staging or production, and roughly how much data do you expect?
>
> **Developer:** Staging, under 10 GB.
>
> **Agent:** Done. I created `invoices-staging-db` from the approved template, added it to the service catalog, and sent the connection details to your team's secret store.

The platform engineer's time is freed for the unusual problems that really need a human.

**Documentation and guidance.** Developers often ask questions that are already answered somewhere in the docs, but finding the right page and applying it to their exact case is hard. An agent can answer in context: not just "see page X," but "for your service, change line 12 like this."

**Config review.** Before a developer applies a Terraform change or a Kubernetes manifest, the agent can check it for mistakes, policy violations, and security issues. It reviews consistently every time, which humans in a hurry often can't.

**Onboarding.** New engineers usually spend weeks learning tools, conventions, and where everything lives. An agent that knows the whole platform can answer their questions patiently and help them complete their first tasks correctly.

**Governance at scale.** Checking that hundreds of services all have correct labels, resource limits, monitoring, and security settings would take humans forever. An agent can check continuously, open tickets for problems, and auto-fix the low-risk ones.

---

## 6. Coding Agents

> **In short:** A coding agent writes code, runs the tests, and fixes its own errors. People still review the result.

Coding agents are one of the most mature and widely used kinds of enterprise agents. Software is where AI has advanced the furthest, and the results are easy to measure: the tests either pass or they don't.

The key difference between a **coding assistant** and a **coding agent** is that the agent **closes the loop**:

| Coding assistant | Coding agent |
|---|---|
| Suggests code | Writes the code |
| You copy, paste, and run the tests | Runs the tests itself |
| You read the error | Reads the error itself |
| You fix it and try again | Fixes it and repeats until tests pass |

That loop is what lets agents finish whole tasks instead of just speeding up single steps.

**Code from a specification.** Given a clear description ("write a function that validates an email address and returns True or False"), an agent can write it, write tests for it, and check it passes. Clear, well-bounded tasks go well. Vague tasks, or ones that need big architecture decisions, still need a lot of human input.

**Bug fixing.** Fixing a bug usually means reading the error, finding the code, understanding the cause, changing it, and checking nothing else broke. The fix might be one line. The diagnosis is what takes time. Agents can do the whole cycle for many kinds of bugs, and humans review the finished fix.

**Code review.** Here the agent only reviews human changes, so the risk is low. It can check for common mistakes, style rules, performance problems, security issues, missing tests, and logic that doesn't add up.

**Refactoring and cleanup.** Renaming confusing variables, removing copy-pasted code, updating old APIs, adding type hints, adding comments: valuable but boring work that teams keep postponing. Agents can work through a large codebase steadily.

**Test generation.** Teams almost always have fewer tests than they should. An agent can read existing code, write unit tests, integration tests, and edge-case tests, run them, and add them to the suite.

To use coding agents safely, you need:

- a **sandbox** where the agent can run code without touching production,
- connection to the CI/CD pipeline for running tests,
- version control access for reading and proposing code,
- access controls so it can't reach systems it shouldn't.

Most importantly, **agent code goes through the same pull request review as human code**. Being AI-written is never a reason to skip review.

---

## 7. Documentation Agents

> **In short:** Documentation agents keep docs written, correct, and up to date.

Everyone agrees documentation is important, and almost everyone under-invests in it. Writing docs takes time, and the effort rarely gets noticed. An agent that is patient, thorough, and always available is a good fit.

A **documentation agent** reads code, config files, diagrams, and existing docs, then writes and maintains documentation.

**Code docs.** Writing docstrings, comments, and READMEs from clear code is something language models do well. This can be built into the workflow, for example a pull request bot that suggests docs for new functions that don't have any.

**Architecture docs.** Architecture docs go stale fast: the system changes, the docs don't, and eventually the docs describe a system that no longer exists. An agent that reads the actual Terraform files and Kubernetes manifests can describe the real system as it is, making the docs **accurate by construction**.

**API docs.** Other teams need to know what an API offers and how to call it. An agent can read API definitions and schemas and produce docs with example requests, responses, errors, and auth rules, then regenerate them when the API changes.

**Runbooks.** Many important procedures live only in a few engineers' heads. An agent can interview engineers, watch how tasks are done, and write runbooks. Those runbooks then power the SRE and DevOps agents from earlier sections.

**Freshness checks.** Out-of-date docs can be worse than no docs, because they mislead people. An agent can compare docs with the real systems, flag mismatches, and fix simple ones or open tickets.

**Knowledge base clean-up.** Wikis collect duplicates, dead pages, and confusing structure over time. An agent can find outdated content, merge duplicates, and keep a map of what lives where.

The most important rule here: **accuracy beats completeness**. Wrong documentation actively causes mistakes. A careful agent that writes less but gets it right is better than one that writes a lot with occasional errors. For important operational docs, a human should review before publishing.

---

## 8. Incident Response Agents

> **In short:** During an incident, the agent gathers facts fast, and people decide what to change.

Incident response is the most time-pressured part of operations. While something is broken, users are affected and money is being lost. Engineers must diagnose quickly, communicate clearly, and fix things safely, all at once. That's exactly where an agent can help most.

An **incident response agent** wakes up when an incident starts, gathers information, helps diagnose, coordinates actions, handles communication, and helps write the post-mortem.

**Automatic triage.** The first minutes of an incident are usually spent gathering basics: which services are affected, when it started, any recent deploys, what the dashboards show. That's a checklist of queries. An agent can run them all **in parallel** in seconds and hand the on-call engineer a ready-made summary.

**Communication.** Stakeholders, customers, and leadership all want updates, right when engineers need to focus. An agent can draft status updates from what it knows, and the engineer just reviews and approves them.

**Timeline building.** The agent keeps a live timeline from alerts, deploy logs, tickets, and chat:

```text
14:15  Deploy v2.31 of checkout-service
14:23  Alert: checkout latency p95 > 2s
14:25  First customer reports of slow payments
14:31  Rollback to v2.30 started
14:36  Latency back to normal
```

This helps during diagnosis and becomes the factual record for the post-mortem. Just looking at it, you can already guess the deploy at 14:15 is the likely cause.

**Hypothesis generation.** The agent can suggest likely causes ("latency rose across several services that all use the same database, so this looks like a connection pool problem") and then check them or hand them to the engineer. It doesn't need to be right every time. It needs to help narrow down the search faster.

**Remediation help.** For well-understood problems, the agent can run the fix with approval: roll back, scale up, clear a cache. For harder ones, it prepares each step and runs it as the engineer approves.

**Post-incident docs.** Because the agent tracked everything, it can draft the post-mortem with timeline, actions, impact, and likely cause. The team adds the context only humans have.

**The tension to watch:** during an incident there's pressure to act fast, which tempts teams to give agents wide authority. That's dangerous, because the same pressure makes it harder to check whether an automatic action is correct. The safe model is: **machine speed for gathering information and drafting messages, human approval for changing production**, except for specific fixes that were approved in advance for well-understood failures.

---

## 9. Multi-Agent Collaboration

> **In short:** Several specialist agents can work as a team, led by one agent that hands out the tasks.

So far, each agent has had one specialty. **Multi-agent collaboration** is when several specialist agents work together on a task that spans many areas.

Why not build one agent that does everything? For the same reason hospitals have surgeons, nurses, and pharmacists instead of one person doing every job. A single agent that has to diagnose infrastructure, write code, write docs, talk to stakeholders, and analyze root causes would need to be an expert at everything at once. That's very hard to achieve with one prompt or one model. A team of focused specialists usually does better on complex, cross-area work. (You met multi-agent patterns like supervisor and debate in Week 8. Here we apply them to enterprise work.)

**The orchestrator–worker pattern** is the most common setup. An **orchestrator** agent takes a big goal, breaks it into smaller tasks, hands each one to the right **worker** agent, collects the results, and combines them.

Here's an example. A serious vulnerability is announced in a popular library:

| Agent | Task |
|---|---|
| Asset inventory agent | Find every service using the vulnerable version |
| Vulnerability agent | Check which of those are actually exploitable |
| Coding agent | Prepare patches |
| Documentation agent | Write fix guidance for teams |
| Communication agent | Draft stakeholder notices |
| SRE agent | Plan safe rollouts of the patches |

The orchestrator then combines these into one remediation plan.

**Handoffs** are the moments when one agent passes its work to another. A good handoff includes more than just the result. It includes the reasoning, the alternatives considered, the uncertain parts, and what the next agent should watch out for. Think of a hospital shift change: "Patient in bed 4, stable, but watch the blood pressure" is far more useful than "Patient in bed 4." Poor handoffs lose context, and errors pile up.

**Shared context and memory.** Agents working on the same incident or codebase need the same picture: the current state, the decisions already made. A shared memory store that all agents can read and write keeps them in sync. Without it, they work in silos and contradict each other.

**Conflict resolution.** What if two agents disagree? The security agent says "don't deploy, this adds a risk." The SRE agent says "deploy now, the current outage is worse." The system needs a clear rule: a priority order between agents, escalation to a human, or a defined way for them to negotiate.

**Agents checking agents.** One agent can review another's work. The security agent checks the coding agent's patch. The SRE agent checks whether the documentation agent's runbook would actually work. This catches many errors without a human reviewing every single output.

---

## 10. Workflow Orchestration

> **In short:** Orchestration runs the agents: it starts them, saves progress, handles errors, and keeps records.

Individual agents can do impressive things. But in a real company, they need to run reliably, recover from failures, connect to the right systems, follow policies, and leave an auditable record. **Workflow orchestration** is the layer that provides all that.

Think of it as the **operating system for your agents**. Just as an operating system handles memory, scheduling, and files so app developers don't have to, the orchestration layer handles scheduling, state, errors, and integrations so agent developers can focus on what their agent actually does.

**Triggers and schedules.** Some agents run on a timer: the vulnerability scanner runs nightly, the docs checker weekly. Others are triggered by events: an alert starts the incident agent, a new pull request starts the review agent. The orchestrator manages all of these.

**State management.** An incident response can last hours, and a big refactor can last days. The orchestrator saves what's done, what's in progress, what's left, and what was decided. If something crashes, the work resumes where it stopped instead of starting over.

**Error handling and retries.** Sometimes the agent did its job but the world didn't cooperate, for example the database it created failed to start. The orchestrator decides what happens next: retry after a pause, try another approach, ask a human, or mark the workflow failed with an explanation. These rules should be written into the workflow, not improvised.

**Human-in-the-loop checkpoints.** At key points, such as before irreversible actions or when choosing between risky options, the orchestrator **pauses** the workflow, shows the context to a human, waits for a decision, and then **resumes**. This pause-and-resume ability is what makes autonomous workflows safe enough for production.

**Auditability.** At any time, you should be able to answer: which agents ran, what they received, what they produced, what was decided and by whom, and what changed in which systems. Every action should go into an audit log that can't be edited afterwards. This matters for compliance, debugging, and building trust.

**Policy enforcement.** Even if an individual agent has a bug that makes it try something forbidden, the orchestrator can catch and block it. This is **defense in depth** (a term from Week 1's container security material): you don't have to trust every agent to be perfect, because there's another checkpoint.

**Cost and resource control.** A complex workflow can make hundreds of model calls. The orchestrator can set budgets ("no more than $5 of model calls for this workflow"), limit how many agents run at once, and send simple tasks to cheaper models.

Finally, the orchestration layer must **work with the company's existing tools**, not replace them. That means logging in through the existing single sign-on (SSO), creating tickets in the existing tracker (such as Jira), posting to existing chat channels (such as Slack), and following existing change-approval steps. Systems that fit in get adopted and trusted. Systems that fight existing processes get resisted.

---

## Putting It All Together

| Agent type | Main job | Can act alone on | Needs a human for |
|---|---|---|---|
| DevOps | Builds, deploys, configs | Reading logs, diagnosing failures | Deploys and infrastructure changes |
| SRE | Reliability and alerts | Triage, correlation, burn-rate tracking | Production fixes outside runbooks |
| Security | Threats and compliance | Scanning, flagging, simple fixes | Containment decisions, major changes |
| Platform | Developer self-service | Approved templates, reviews | Unusual or high-risk requests |
| Coding | Writing and fixing code | Code in a sandbox, running tests | Merging (always via pull request review) |
| Documentation | Writing and updating docs | Drafts and freshness checks | Publishing important runbooks |
| Incident response | Coordinating incidents | Gathering info, drafting updates | Changing production |

The thread connecting all of this: with enterprise agents, the question is never just "can this agent do the task?" It's "can it do the task **reliably, safely, auditably, and in a way that fits how the company already works**?" The agents that actually get trusted are the ones designed from day one with human oversight, clear boundaries, thorough logging, safe failure, and integration with existing systems.

Next, in **Enterprise AI Platform Architecture**, we'll zoom out from individual agents to the shared platform underneath them: the gateways, routing, caching, and cost tracking that let many teams run AI safely on one common foundation.
