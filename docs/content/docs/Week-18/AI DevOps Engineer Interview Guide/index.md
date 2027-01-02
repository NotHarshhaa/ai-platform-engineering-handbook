---
title: "AI DevOps Engineer Interview Guide"
description: "Prepare for AI DevOps Engineer interviews with questions on Linux, Kubernetes, GPUs, LLM operations, incident scenarios, design, and a portfolio project."
weight: 174
toc: true
---

## The Big Picture First

An **AI DevOps Engineer** keeps AI systems running: reliably, securely, and at a sensible cost. They also use AI to run everything else better. Other common titles for similar work are AI Platform Engineer, AI Infrastructure Engineer, and LLMOps Engineer. Read the job description, because the titles overlap.

A helpful analogy: if the AI engineer is the **chef**, you run the **kitchen**: ovens that work, deliveries that arrive, safety rules, and a plan for when the gas goes out.

Interviewers usually check four things:

| They ask themselves | They test it with |
|---|---|
| Are the foundations solid? | Linux, networking, Kubernetes, and CI/CD questions |
| Do you understand what's **different** about AI? | GPUs, tokens, evals, and slow starts |
| Can you stay calm when things break? | "The service is down. What do you do?" |
| Do you think about risk and cost? | Design questions and trade-offs |

> **How to use this page:** cover the answer, say yours out loud, then compare. For general GenAI topics (transformers, RAG, agents), use **Interview Preparation & Capstone**, the last page this week.

---

## 1. Topic Map

| Topic | Study it in |
|---|---|
| Linux, shell, networking | Week 1: Linux, Shell & Networking Fundamentals |
| Git, CI/CD, containers, Kubernetes, observability | Week 1 |
| Kubernetes troubleshooting, operators | Week 1: Kubernetes Troubleshooting & Operators |
| SLOs, on-call, incidents, postmortems | Week 1: Site Reliability & Incident Management |
| Model packaging, serving, and CI/CD for ML | Week 3 |
| Cloud, Terraform, Ansible, GitOps, internal platforms | Week 4 |
| Deployment strategies and security | Week 5 |
| LLM observability, guardrails, LLMOps, evals | Week 10 |
| AI gateway, AIOps, AI in CI/CD, DevOps assistants | Week 11 |
| AI security | Week 12 |
| GPUs, model serving, LLMs on Kubernetes, FinOps | Week 13 |

---

## 2. Foundations

**"A website returns 502. Walk me through it."**
A 502 means the proxy works, but got a bad answer from the app behind it. So DNS, network, and TLS are probably fine. I'd check whether the app is running, read its logs, look for a recent deployment, and check that the port and health check match. If a release caused it, I'd roll back first and investigate afterwards.

**"What's the difference between 'connection refused' and 'connection timed out'?"**
Refused: I reached the machine, but nothing is listening on that port. Timed out: no answer at all, often because a firewall is dropping the traffic.

**"A container exits with code 137. What happened?"**
It received SIGKILL (128 + 9), usually for using too much memory. I'd confirm it with `kubectl describe pod`, which shows `OOMKilled`, and then decide whether the limit is too low or there's a memory leak.

**"Liveness vs readiness probe?"**
Readiness decides whether a Pod gets **traffic**. Liveness decides whether it gets **restarted**. A model that takes five minutes to load also needs a **startup** probe, or liveness will keep killing it before it's ready.

**"A Pod is stuck in Pending. Why?"**
The scheduler can't place it. `kubectl describe pod` gives the reason: not enough CPU, memory, or GPU; a taint with no toleration; a node selector that matches nothing; or a disk that can't be attached.

**"All Pods are Running, but the Service doesn't answer. Where do you look?"**
I'd look at the endpoints first: `kubectl get endpointslices`. If the list is empty, the Service's selector doesn't match the Pod labels. If the Pods are there but not ready, the readiness probe is failing. If both are fine, I'd compare `targetPort` with the port the app listens on, and then check NetworkPolicies.

**"What's an operator, and when would you write one?"**
A custom resource plus a program that keeps making reality match it. I'd use existing operators for databases or certificates. I'd write my own only if people repeat the same steps, in the right order with checks, by hand every week. Helm is enough when only the values differ.

**"Terraform or Ansible?"**
Both, for different jobs. Terraform creates the infrastructure and remembers it in its state. Ansible configures what's inside the machines. In the cloud, I'd often bake an image with both, and replace servers instead of changing them.

**"What's an error budget for?"**
It turns an argument into a number. With a 99.9% target, 0.1% may fail. While there's budget left, we release normally. When it's used up, reliability work comes first. We agree on that rule on a calm day, not during an incident.

**"How do you manage secrets?"**
Never in Git or images. They're kept in a secrets manager and given to workloads at runtime. Better still, avoid long-lived secrets completely, using workload identity and OIDC.

---

## 3. What's Different About AI

**"How is running an LLM service different from a normal web service?"**

| | Web service | LLM service |
|---|---|---|
| **Request time** | Milliseconds | Seconds, and it depends on the length |
| **Scaling signal** | CPU | Queue length, or requests in progress |
| **Start-up** | Seconds | Minutes: large files to load into GPU memory |
| **Cost** | Small per request | Noticeable per request |
| **"Working"** | No errors | No errors **and** good answers |

**"How do you put prompt changes through CI/CD?"**
Prompts are versioned like code. A pull request runs an evaluation against a golden dataset, and the pipeline fails if quality drops below a set level. Then a canary release, watching quality, cost, and speed, with a quick way back.

**"How would you deploy a new model version safely?"**
Offline evals first. Then shadow traffic, if possible, and a canary of a few percent. I'd compare quality signals, not only errors. The old version stays warm, so going back takes seconds and not a ten-minute model load.

**"What would you monitor for an LLM application?"**
Four groups: **speed** (time to first token, total time), **cost** (tokens per request and per team), **reliability** (errors, rate limits, fallbacks), and **quality** (sampled evals, user feedback). And a trace for every request.

**"The provider starts returning 429s. What now?"**
That's a rate limit. Immediately: back off with jitter, and use the fallback model. Then find out why. Is one team using everything? Did prompts get longer? Long term: limits per team at the gateway, caching, smaller prompts, a higher quota.

---

## 4. GPUs & Serving

**"Why does GPU memory matter so much?"**
The whole model must fit in it. A 7-billion-parameter model at 16 bits needs about 14 GB just for its weights. The **KV cache** for active conversations comes on top, and grows with context length and the number of users.

```python
def weights_gb(billion_parameters, bits):
    return billion_parameters * bits / 8

print(weights_gb(7, 16))    # 14.0
print(weights_gb(70, 16))   # 140.0
print(weights_gb(70, 4))    # 35.0
```

**"What does vLLM do that a simple server doesn't?"**
**Continuous batching**: new requests join as soon as others finish, instead of waiting for the whole group. And **PagedAttention**, which stores the KV cache in small blocks so little memory is wasted. The result is many more requests from the same GPU.

**"GPU utilization is 100%, but throughput is low. Why?"**
That number only says something was running. I'd check batch size, power use, whether the CPU or data loading is the bottleneck, and KV cache usage. For LLMs, I'd judge by tokens per second.

**"MIG or time-slicing?"**
MIG splits the GPU in hardware, with separate memory, so it suits production and several teams. Time-slicing takes turns and has no memory protection, so it's fine for notebooks.

**"How do you update a model server without cutting off anyone's answer?"**
Start the new copy first (`maxSurge: 1`, `maxUnavailable: 0`), which needs a free GPU for a few minutes. Then end the old one calmly: a short `preStop` wait, a shutdown timeout in the engine, and a grace period longer than both together. And I'd make sure the engine really receives the SIGTERM, because a shell in between swallows it.

**"How do you scale GPU workloads?"**
On queue length or requests in progress, not CPU. I'd keep a minimum of warm servers because starting is slow, set a hard maximum for cost, and put batch work in a queue such as Kueue.

---

## 5. Scenario Questions

Use the same shape each time: **limit the damage → gather facts → find the cause → prevent it**.

**"Latency of our AI assistant doubled this morning."**

1. *Limit the damage:* is it everyone, or one group? Did we deploy anything? If so, roll back.
2. *Facts:* open a trace. Which step became slower: search, tools, waiting in a queue, or the model?
3. *Cause, for example:* prompts doubled in length because a change began sending ten documents instead of five.
4. *Prevent:* an alert on tokens per request, and a token limit check in CI.

**"The monthly LLM bill tripled."**
Split it by team, feature, and model using the gateway's data. Compare tokens per request with the number of requests, to see whether we have **more use** or **more waste**. Common causes: an agent loop with no limit, retries multiplying, a test left running, or a switch to a larger model. Then add budgets, alerts, and step limits.

**"Dashboards are green, but users say the answers are bad."**
Monitoring covers the system, not the quality. I'd read recent traces with bad feedback, look for a date when it began, and compare prompt, model, and index versions. An empty search result is a common silent cause. Then add sampled evals and an alert on them.

**"A training job fails after 9 hours."**
Is it one node? Check for XID errors and slow workers. Move the job off that node, and continue from the last checkpoint. If there were no checkpoints, that's the first thing to fix.

**"Checkout is down, and six people have joined the call. What do you do?"**
I'd say, "I'm leading this", and give out the roles: one person looks for the problem, one writes to customers, one keeps notes. Then I'd ask what changed, and stop the pain first, usually with a rollback. We send an update every 30 minutes, even without news. Afterwards, we write a blameless postmortem with a name and a date for each action.

**"Someone committed an API key."**
**Revoke it first.** Deleting the commit isn't enough, because the key may already be copied. Check its usage logs, create a new one, and then add secret scanning before commits and in CI.

---

## 6. Design Questions

**"Design a platform where ten teams can use LLMs safely."**

```text
apps ──► AI gateway (identity · budgets · routing · fallback · logs)
              ├──► provider APIs
              └──► self-hosted models (vLLM on Kubernetes, GPU nodes)
delivery:    Git ──► CI (tests + evals) ──► GitOps ──► canary
operations:  traces · cost per team · quality · on-call runbooks
```

Say what you'd build **first**: the gateway, because it gives control of keys and cost. Add self-hosting only when the numbers support it. The full method, with sizing maths, is on this week's first page.

**"Design CI/CD for a RAG application."**
There are **three** things to release: code, prompts, and the **index**. Code gets normal tests. Prompts get evals. A new index is built next to the old one, tested with search questions, and switched over through an alias, so going back is instant.

**"How would you use AI to help the on-call team?"**
Start read-only: group alerts, collect recent changes, and suggest a cause with evidence. Test on past incidents. Then allow a few reversible actions after approval. The limits are in code and permissions, not in the prompt (Week 11).

**"How would you add AI to a CI/CD pipeline without creating a new risk?"**
Ordinary code decides, and AI explains. I'd start with explaining failed builds, because it can't break anything. Secrets are removed from the logs first. The job that runs code from a pull request never sees the model key, and the job with the key never runs that code. AI comments, but a person approves. For Terraform, a small script blocks the deletion of databases, with no AI involved.

**"What may a DevOps assistant do in your cluster?"**
Read, and nothing else. It gets its own ServiceAccount without access to secrets, and I'd prove that with `kubectl auth can-i`. For repairs, it writes a request. Another person approves it within ten minutes, for exactly those arguments, and a separate small program carries it out.

---

## 7. Practical Tests

You may be asked to **do** something. Practice these until they're comfortable:

- [ ] Write a Dockerfile for a Python API: small, not running as root, with dependencies cached
- [ ] Fix a broken Kubernetes manifest (wrong label, port, or probe)
- [ ] Write a Terraform module for a private storage bucket
- [ ] Write an Ansible playbook that shows `changed=0` on the second run
- [ ] Write a bash or Python script that finds the most common errors in a log
- [ ] Add an evaluation step to a GitHub Actions workflow
- [ ] Read a Grafana dashboard and explain what's wrong

**Think aloud.** Interviewers give credit for a clear process even when the final answer is unfinished.

---

## 8. A Portfolio Project

One complete project beats ten tutorials. **"A small LLM platform":**

1. An API that answers questions, in a container
2. Infrastructure in Terraform, deployed through GitOps
3. CI with tests, a security scan, and an **evaluation gate**
4. A gateway with a budget and a fallback model
5. A dashboard: speed, cost, errors, and quality
6. **A written incident report.** Break it on purpose, then explain what happened

It runs on a laptop with `kind` and a small model, so it needs no expensive GPU. Number 6 is what people remember, because hardly anyone does it.

---

## 9. Your Four-Week Plan

| Week | Focus | Prove it by |
|---|---|---|
| **1** | Linux, networking, Kubernetes troubleshooting | Breaking and fixing five things in a local cluster |
| **2** | CI/CD, Terraform, GitOps, evals in the pipeline | A pull request that fails because quality dropped |
| **3** | GPUs, serving, gateways, cost | Explaining your sizing calculation on one page |
| **4** | Scenarios and design, out loud | Three mock interviews, and a finished README |

**Good questions to ask them:**

- How does a prompt or model change reach production today?
- How do you find out that quality has dropped?
- Who's on call for AI features, and what was the last incident?

---

## Putting It All Together

| Area | What to show |
|---|---|
| **Foundations** | You follow the path of a request, and don't guess |
| **AI differences** | Slow starts, token costs, and quality as a signal |
| **GPUs** | Memory sizing, batching, sharing |
| **Incidents** | Limit the damage first, then find the cause |
| **Design** | Start small, with a way back and a budget |
| **Proof** | One project, including a failure and what you learned |

The key idea: **companies don't hire AI DevOps engineers because they know every tool. They hire them because things stay up, stay safe, and stay affordable.**

Next, in **ML & MLOps Engineer Interview Guide**, we'll do the same for people who build and run machine learning models.
