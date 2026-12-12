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
