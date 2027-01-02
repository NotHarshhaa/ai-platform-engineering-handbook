---
title: "AIOps & AI-Assisted DevOps"
description: "Use AI to run systems better with anomaly detection, alert grouping, root cause analysis, safe automatic fixes, and AI coding assistants in CI/CD."
weight: 103
toc: true
---

## The Big Picture First

So far, most of this course has been about **DevOps for AI**: using good engineering to run AI systems. This page turns it around. It's about **AI for DevOps**: using AI to run **all** your systems better.

| | DevOps **for** AI | AI **for** DevOps |
|---|---|---|
| **Question** | How do we run AI reliably? | How can AI help us run everything? |
| **Examples** | Serving models, GPUs, LLMOps | Grouping alerts, finding causes, reviewing code |
| **Where** | Weeks 3, 10, and 13 | This page |

An **AI DevOps Engineer** does both.

A helpful analogy is a hospital emergency room. Monitors produce constant noise. A good **triage nurse** groups related symptoms, spots what's urgent, and prepares the facts, so the doctor can decide quickly. That's what AI should do for an on-call engineer: **prepare the decision, not secretly make it.**

The first page this week introduced DevOps, SRE, and incident agents. Here we look at how to build and control that kind of help in practice.

---

## 1. What AIOps Is

**AIOps** means using data analysis and AI on operational data (metrics, logs, traces, events, and changes) to find and fix problems faster.

```text
metrics ┐
logs    ├──► detect ──► group ──► investigate ──► suggest ──► (approve) ──► act
traces  │    something   related   gather          a cause     a person      safely
changes ┘    is odd      alerts    evidence        and a fix   decides
```

Not every step needs an LLM:

| Step | Best tool |
|---|---|
| Detecting unusual numbers | **Simple statistics**: fast, cheap, explainable |
| Grouping alerts | Rules: same service, same time, known dependencies |
| Reading logs and explaining | An **LLM**: it's good with messy text |
| Acting | Ordinary automation, with limits |

Sending every metric to an LLM would be slow and expensive, and worse than a ten-line formula.

**Good data comes first.** AIOps can't fix missing tracing, inconsistent service names, or unknown owners. If people can't follow the data, AI can't either. Start with Week 1's observability page.

### The same incident, twice

It's 2:03 at night. The checkout of a shop is failing.

| Time | Without help | With a good assistant |
|---|---|---|
| 2:03 | 41 alerts arrive on Ravi's phone | One message: "Checkout is failing. 41 related alerts" |
| 2:10 | Opens the laptop, and looks for the right dashboard | Reads the summary: a payments release at 1:58, a new error, and a link to both |
| 2:16 | Still looking at dashboards | Checks the evidence, agrees, and presses "approve rollback" |
| 2:20 | Finds the error in the logs | Checkout works again |
| 2:35 | Asks in chat who released something | Asleep |
| 2:50 | Rolls back | Still asleep |

Look at what the assistant did **not** do. It didn't fix anything by itself, and it found nothing that Ravi couldn't have found. It did the boring half hour of collecting, and left the decision to a person.

That's also how to explain the value to a manager. It isn't "AI runs our systems". It's "we recover in under 20 minutes instead of 50, and our engineers sleep".

---

## 2. Anomaly Detection

A fixed rule such as "alert above 500 ms" doesn't suit systems whose normal level changes. **Anomaly detection** asks: *is this unusual compared with recent history?*

The obvious method uses the average, but a single huge spike distorts it. The **median** is much harder to fool:

```python
from statistics import median

def is_anomaly(history: list[float], value: float, threshold: float = 4.0) -> bool:
    """Compare a value with recent history, using the median so old spikes don't confuse us."""
    center = median(history)
    spread = median(abs(x - center) for x in history) * 1.4826    # similar to a standard deviation
    if spread == 0:
        return value != center
    return abs(value - center) / spread > threshold

latency_ms = [120, 118, 125, 122, 119, 900, 121, 123, 117, 124]   # one old spike
print(is_anomaly(latency_ms, 126))   # False
print(is_anomaly(latency_ms, 180))   # True
```

**Daily patterns matter.** Monday at 9am is busy and Sunday at 3am is quiet. Compare with the **same hour in previous weeks**, not just the last ten minutes.

**Don't page someone for every anomaly.** Unusual isn't the same as harmful. Keep paging on what users feel, such as SLOs and error budgets (Week 1), and use anomalies as **clues** during an investigation.

### How the formula thinks

Let's do the example above by hand. The sorted latencies are 117, 118, 119, 120, 121, 122, 123, 124, 125, and 900.

- The **median** is 121.5, right in the middle. The crazy 900 doesn't move it at all. The **average** would be 199, a value that never happened.
- Typical distance from the middle: about 2.5 ms. Multiplied by 1.4826, that's a spread of 3.7.
- 126 is 4.5 above the middle, or 1.2 spreads. Normal.
- 180 is 58.5 above the middle, or nearly 16 spreads. Very odd.

The threshold of 4 is a dial. At 3, you hear about more real problems and also about more false ones. Choose it by replaying last month: how many alerts would you have received, and how many of them mattered?

### When the whole level changes

After a successful marketing campaign, traffic doubles and stays there. The formula shouts "anomaly" until the history catches up. That's not a mistake, the world did change. But it's a good reason to show planned events, such as releases, campaigns, and holidays, right on the same chart. Then a person understands in one second what the formula can't know.

---

## 3. Reducing Alert Noise

One broken database can cause 60 alerts. An engineer needs **one** incident with 60 pieces of evidence.

```python
def group_alerts(alerts: list[dict], depends_on: dict[str, str], window: int = 300) -> list[dict]:
    """Group alerts that are close in time and share the same underlying service."""
    def root(service: str) -> str:
        seen = set()
        while service in depends_on and service not in seen:
            seen.add(service)
            service = depends_on[service]
        return service

    incidents = []
    for alert in sorted(alerts, key=lambda a: a["time"]):
        key = root(alert["service"])
        for incident in incidents:
            if incident["root"] == key and alert["time"] - incident["last"] <= window:
                incident["alerts"].append(alert["service"])
                incident["last"] = alert["time"]
                break
        else:
            incidents.append({"root": key, "last": alert["time"], "alerts": [alert["service"]]})
    return incidents

depends_on = {"checkout": "payments", "payments": "orders-db"}      # who relies on whom
alerts = [
    {"service": "orders-db", "time": 0},
    {"service": "payments", "time": 40},
    {"service": "checkout", "time": 65},
    {"service": "search", "time": 70},
]
for incident in group_alerts(alerts, depends_on):
    print(incident["root"], incident["alerts"])
# orders-db ['orders-db', 'payments', 'checkout']
# search ['search']
```

Four alerts became two incidents, and the first already points at the likely cause. (Real dependency maps have branches. Tracing data can build them for you.)

Alertmanager's `group_by` and inhibition rules do a basic version of this, so use those first. Also **delete alerts nobody acts on**. That beats any AI.

### A clean-up week for alerts

Before you buy any tool, print last month's alerts and give each one a label:

| Label | Meaning | What to do |
|---|---|---|
| **Acted** | Somebody had to do something | Keep it |
| **Informed** | Nice to know, no action | Move it to a dashboard or a daily summary |
| **Fixed itself** | Gone within minutes | Make it wait longer, for example "only after 10 minutes" |
| **Ignored** | Everyone knows that it's wrong | Delete it today |

Teams that do this are often shocked: of 600 alerts, perhaps 40 needed a person. And the other 560 did real harm, because people learn to swipe them away, including the one that mattered. That's called **alert fatigue**.

A good page answers three questions in its text: what is broken **for users**, how bad is it, and what's the first thing to try? "CPU above 80% on node-7" answers none of them. "12% of checkouts are failing (normally 0.1%). Runbook: [link]" answers all three.

---

## 4. Finding the Cause With an LLM

When an incident starts, people do the same things each time: check recent deployments, read errors, compare dashboards. An assistant can do this in seconds.

**Give it tools that return short answers, not raw data:**

| Tool | Returns |
|---|---|
| `recent_changes(service, minutes)` | Deployments, config, and feature flag changes |
| `top_errors(service, minutes)` | The 5 most common error types, with counts and one example each |
| `compare_metrics(service)` | What changed compared with the same time last week |
| `find_runbook(alert)` | The matching runbook (RAG, Week 7) |
| `similar_incidents(summary)` | Past incidents, and how they were solved |

**"What changed?" is the most valuable of these.** A large share of incidents begin with a change.

Ask for evidence, so that people can check quickly:

```text
Suspected cause: deployment payments v2.14 at 14:02 (confidence: medium)

Evidence
- Errors rose from 0.2% to 11% at 14:03           [metrics link]
- New error: "column currency_code does not exist" [log link]
- v2.14 includes a change to the payments table    [commit link]

Against this theory
- Two of the six Pods show no errors

Suggested next step: roll back payments to v2.13 (needs approval)
```

The **"against this theory"** part is deliberate. LLMs write convincing stories, and a confident wrong answer at 3am is dangerous.

For Kubernetes, the open-source tool **K8sGPT** follows the same idea: built-in checks find problems, and an LLM explains them.

```bash
k8sgpt analyze                          # find problems with built-in checks, no LLM needed
k8sgpt analyze --explain --anonymize    # add an explanation, masking names before sending
```

Check which data is masked before sending anything from a real cluster to an outside provider.

### What should a tool return?

The difference between a helpful and a useless assistant is often in the **size** of what its tools return. Compare two answers to "show me the errors":

- 50,000 raw log lines. They don't fit in the context. If you cut them, the important line may be the one you cut.
- A short summary that ordinary code has prepared:

```python
from collections import Counter
import re

def top_errors(lines: list[str], limit: int = 3) -> list[tuple[str, int]]:
    """Group errors that differ only in their numbers and IDs."""
    shapes = [re.sub(r"\d+", "#", line) for line in lines if "ERROR" in line]
    return Counter(shapes).most_common(limit)

logs = [
    "ERROR order 4512: column currency_code does not exist",
    "ERROR order 4513: column currency_code does not exist",
    "INFO health check ok",
    "ERROR timeout after 3000 ms",
    "ERROR order 4520: column currency_code does not exist",
]
print(top_errors(logs))
# [('ERROR order #: column currency_code does not exist', 3), ('ERROR timeout after # ms', 1)]
```

Replacing the numbers by `#` is the whole trick. Three different lines turn out to be **one** problem. 50,000 lines often shrink to ten, and now the model, or a tired person, can see what's going on.

---

## 5. Automatic Fixes, Safely

| Level | What AI does | Good for |
|---|---|---|
| **0. Explain** | Summarizes | Everywhere, from day one |
| **1. Recommend** | Suggests a command | Most services |
| **2. Act after approval** | Runs it once a person agrees | Rollbacks, scaling |
| **3. Act alone** | Runs a short list of safe actions | Well-understood, reversible problems |

Put these limits in **code**, not in a prompt:

```python
ALLOWED = {"restart_pod": 1, "scale_up": 2}      # action: most times per incident

def decide(action: str, history: list[str], error_budget_left: float) -> str:
    if action not in ALLOWED:
        return "needs approval"
    if history.count(action) >= ALLOWED[action]:
        return "stop: tried already, call a person"
    if error_budget_left < 0.10:
        return "needs approval"                   # be careful when there's little room for mistakes
    return "run"

print(decide("restart_pod", [], 0.6))                  # run
print(decide("restart_pod", ["restart_pod"], 0.6))     # stop: tried already, call a person
print(decide("drop_table", [], 0.6))                   # needs approval
```

Also essential: an **off switch**, a record of every action, and the smallest permissions that work. Logs can contain text written by attackers, so treat them as untrusted input (Week 12).

### When is an action safe enough for level 3?

Ask four questions. All four need a "yes":

1. **Can it be undone?** Restarting a Pod: yes. Deleting a disk: no.
2. **Is the damage small, if it's wrong?** One Pod of ten: yes. All ten at the same time: no.
3. **Do we understand the problem?** A person has done exactly this fix at least ten times, and it worked.
4. **Will we notice if it didn't help?** The bot checks the error rate after five minutes, and calls a person if nothing has changed.

"Restart one Pod when it stops answering" passes all four. "Scale up when traffic grows" does too, as long as there's an upper limit. "Roll back the last release" usually fails question 1 when the release also changed the database. So it stays at level 2, where a person looks first.

Move **one action at a time** to the next level. And write down who can move it back. The day a bot restarts things in a circle is not the day to discuss responsibilities.

---

## 6. AI Coding Assistants for Infrastructure

Tools such as Claude Code, GitHub Copilot, and Cursor are now part of everyday DevOps work.

| Works well | Needs extra care |
|---|---|
| Explaining unfamiliar Terraform or Helm | Permissions: it often suggests more than needed |
| First drafts of pipelines and Dockerfiles | Versions: it may suggest old or invented ones |
| Turning a repeated task into a script | Deleting or replacing resources |
| Writing tests and runbooks | Network and security rules |

### Tell it your rules

Most assistants read an instruction file from the repository, such as `AGENTS.md` or `CLAUDE.md`:

```markdown
# Infrastructure repository

- Terraform modules live in `modules/`. Reuse one before writing a new one.
- Run `terraform fmt -check`, `terraform validate`, and `tflint` before you finish.
- NEVER run `terraform apply` or `destroy`. Changes are applied only by CI.
- Every resource needs the tags `team`, `environment`, and `cost-center`.
- Never write secrets. Read them from the secrets manager.
```

Instructions are **guidance, not protection**. The real protection is that the assistant's credentials **can't** apply changes.

### The safe path for AI-written infrastructure

```text
AI writes ──► pull request ──► format, validate, security scan ──► terraform plan
                                                                       │
                                         a person reads the PLAN ◄─────┘
                                                  │
                                                  ▼
                                           merge ──► CI applies
```

Read the plan, not just the code. In particular, look for **`destroy`** and **`must be replaced`**. Replacing a database can mean losing its data.

### Reading a plan: the line that matters

An assistant changes a database name to make it "consistent". The code review looks harmless, just one word. The plan tells the truth:

```text
  # aws_db_instance.orders must be replaced
-/+ resource "aws_db_instance" "orders" {
      ~ identifier = "orders" -> "acme-orders"   # forces replacement
    }

Plan: 1 to add, 0 to change, 1 to destroy.
```

`-/+` means: destroy the old one, and create a new, **empty** one. The word "destroy" in the last line should stop everybody. Many teams let CI check for it, and ask for a second person whenever the number of destroyed resources isn't zero. For databases, `prevent_destroy` in the Terraform code is an extra lock.

### How to ask for infrastructure code

"Write Terraform for an S3 bucket" gives you something average from the internet. Say what you'd tell a new colleague: what it's **for**, which module to **reuse**, what's **not allowed**, and how you'll **check** it. For example: "A bucket for model files. Use `modules/bucket`. Only the role `model-api` may read it. No public access. Run `terraform validate`, and show me the plan." Five sentences save three rounds of corrections.

---

## 7. AI in the CI/CD Pipeline

| Use | Value | Keep in mind |
|---|---|---|
| **Review of pull requests** | Finds bugs early, never gets tired | It supports a human reviewer; it doesn't replace one |
| **Explaining failed builds** | Saves minutes on every failure | Remove secrets from logs first |
| **Suggesting tests** | Better coverage | Check that the tests can actually fail |
| **Release notes** | Less boring work | Someone should read them |
| **Dependency updates** | Explains breaking changes | Tests must still pass |

**Security of AI in CI.** A pull request is **text written by someone else**. It can contain hidden instructions aimed at your AI reviewer. So:

- Give the job **read-only** access, plus permission to comment.
- **Never** run it with secrets on pull requests from outside (Week 1's `pull_request_target` warning).
- Never let an AI review alone approve or merge a change.
- Set a spending limit, and a size limit for very large changes.

**Is it helping?** Measure the share of its comments that developers act on. If most are ignored, the tool is creating noise, so narrow it to a few things it does well.

---

## 8. SRE Practices That Make This Work

**SRE** (Site Reliability Engineering) gives AIOps its goals.

**Toil** is manual, repeated work that brings no lasting improvement, such as restarting the same job every Monday. Many SRE teams aim to keep it below half of their time. Choose what to automate by **value**:

```python
tasks = [
    {"name": "rotate certificates",   "minutes": 30, "per_month": 12, "build_hours": 8},
    {"name": "explain failed builds", "minutes": 10, "per_month": 150, "build_hours": 20},
    {"name": "yearly audit report",   "minutes": 240, "per_month": 0.083, "build_hours": 40},
]
for t in tasks:
    hours_saved = t["minutes"] * t["per_month"] / 60
    print(f"{t['name']}: pays back in {t['build_hours'] / hours_saved:.1f} months")
# rotate certificates: pays back in 1.3 months
# explain failed builds: pays back in 0.8 months
# yearly audit report: pays back in 120.5 months
```

Fix the **cause** before automating the workaround. A bot that restarts a leaking service forever is only hiding a bug.

**Blameless postmortems.** AI can build the timeline from chat, alerts, and deployments. People should still write the "why" and choose the actions, because the discussion is where the learning happens.

**SLOs for AI services** need an extra part. Besides speed and availability, include quality: "95% of sampled answers pass the faithfulness check" (Week 10).

---

## 9. Measuring Success

| Measure | Meaning |
|---|---|
| **MTTA / MTTR** | Average time to acknowledge / to recover |
| **Alerts per on-call shift** | Noise: lower is better |
| **Correct cause in the top 3** | Quality of the AI's investigation |
| **Suggestions accepted** | Do engineers trust it? |
| **Harmful actions** | Should be zero |

**Test before you trust.** Replay old incidents where the cause is known, and let the assistant investigate with only the data available **at that time**. That's your golden dataset (Week 10).

**A sensible first 90 days:**

```text
Month 1   Clean up alerts. Add deploy events to dashboards. AI explains failed builds.
Month 2   AI gathers evidence during incidents, read-only. Replay 30 old incidents.
Month 3   One or two approved actions, such as rolling back. Review the results together.
```

### Does it really help? A small, honest calculation

Say that before the assistant, 20 incidents took 50 minutes each on average. Afterwards, 20 incidents took 32 minutes. That's 6 hours less downtime in a month. It sounds great, so now ask the uncomfortable questions:

- **Were they the same type of incident?** Compare like with like. A quiet month with easy problems looks like success.
- **Is the average hiding something?** Nineteen short incidents and one of eight hours give a strange average. Look at the median too.
- **What did it cost?** Model calls, the time spent building it, and the minutes lost following wrong suggestions.
- **Would the engineers miss it?** Switch it off for a week and ask them. That's the most honest test of all.

Keep a list of the assistant's **wrong** suggestions as well, with the reason for each. Usually a few reasons explain most of them: missing deployment events, an outdated runbook, two services with the same name. Each one is a clear task for next week, and the fix helps your people just as much as it helps the AI.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **AIOps** | AI that helps you run systems |
| **Anomaly detection** | Simple statistics first, as clues rather than pages |
| **Alert grouping** | One incident, many pieces of evidence |
| **AI investigation** | "What changed?", with evidence for and against |
| **Automatic fixes** | A short list of reversible actions, limited by code |
| **Coding assistants** | Great first drafts; people read the plan, and CI applies it |
| **AI in CI** | Read-only, no secrets, never the only reviewer |
| **Toil** | Automate what pays back, and fix causes first |

The key idea: **let AI do the gathering and explaining, let code enforce the limits, and let people make the decisions that matter.**

That wraps up Week 11. In **Week 12**, we switch to thinking like an attacker: how AI systems get attacked (prompt injection, jailbreaks, data poisoning), how to test and defend against those attacks, and the governance and compliance rules that keep AI responsible and legal.
