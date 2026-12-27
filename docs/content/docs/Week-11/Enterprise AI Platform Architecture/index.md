---
title: "Enterprise AI Platform Architecture"
description: "Design organization-wide AI platforms with centralized AI gateways, multi-model routing, rate limiting, and shared AI service meshes."
weight: 101
toc: true
---

## The Big Picture First

The previous page looked at individual agents and how they work together. This page zooms out to the **shared foundation underneath all of them**.

Imagine a company where ten different teams each build an AI feature. Without any shared plan, each team:

- connects to model providers (OpenAI, Anthropic, Google, and so on) in its own way,
- writes its own security checks,
- tracks its own costs (or doesn't),
- builds its own monitoring.

The result is a lot of duplicated work, uneven safety standards, and nobody can answer simple questions like *"How much are we spending on AI in total?"* or *"Which teams are sending customer data to which providers?"*

**Enterprise AI platform architecture** fixes this by building one shared foundation that every team can use. Think of it like the plumbing and electricity in an office building. Each team decorates its own office however it likes, but nobody runs their own power cable from the power station.

Here's the overall picture you'll build up on this page:

```text
 Team A app     Team B app     Team C agent
      \             |             /
       \            |            /
   ┌────────────────────────────────────┐
   │          SHARED AI PLATFORM        │
   │  auth · routing · caching · rate   │
   │  limits · sessions · cost tracking │
   └────────────────────────────────────┘
       /            |            \
  OpenAI        Anthropic     Self-hosted model
```

Every section below is one piece of that middle box.

---

## 1. Enterprise AI Architecture

**Enterprise AI architecture** is the big-picture design of how all of a company's AI systems fit together. It's not about one app. It's about how many apps, built by many teams, share common infrastructure.

A good design separates things into layers:

| Layer | Who owns it | What it does |
|---|---|---|
| **Shared platform layer** | A central platform team | Model access, security, routing, caching, cost tracking |
| **Application layer** | Individual product teams | Their own business features, built on top of the platform |

This is the same idea as the Internal Developer Platform from Week 4, applied to AI. The platform team builds the paved road once, and product teams drive on it. The rest of this page is about the shared platform layer.

---

## 2. AI Gateway

An **AI gateway** is a central service that sits between all of a company's AI apps and the model providers. Instead of each app calling providers directly, every app calls the gateway, and the gateway calls the provider.

Think of a hotel's front desk. Guests don't wander around the building looking for housekeeping, the kitchen, or maintenance. They call the front desk, and the front desk sends the request to the right place. It also keeps a record of every request and can say "sorry, the kitchen is closed, but room service from the café is available."

For an app developer, the change is often tiny. Instead of pointing at the provider, you point at the gateway:

```python
from openai import OpenAI

# Before: each app talks to the provider directly
# client = OpenAI(api_key="sk-provider-key")

# After: every app talks to the company's gateway
client = OpenAI(
    base_url="https://ai-gateway.internal.example.com/v1",
    api_key="team-invoices-key",   # identifies the team, not the provider
)

reply = client.chat.completions.create(
    model="default-chat",          # the gateway decides which real model this means
    messages=[{"role": "user", "content": "Summarize this invoice..."}],
)
```

(Many gateways accept the OpenAI-style API format, which is why the same client library works. You met these client libraries in Week 6.)

Why is this so useful? Because everything else on this page (authentication, routing, rate limits, caching, cost tracking) can be done **once, in one place**. When a new security rule arrives or a new provider is added, you change the gateway, and every app benefits right away without any of them changing their code.

---

## 3. Multi-Model Routing

**Multi-model routing** means the gateway sends each request to the best model for it, instead of sending everything to one fixed model.

You first saw model selection in Week 6 (LLM APIs) and the Router agent pattern in Week 8. The difference here is **where** it happens. Instead of each app writing its own routing logic, the shared platform does it for everyone.

Some examples of routing rules:

- Short, simple requests (like "classify this ticket as billing or technical") go to a small, cheap, fast model.
- Long, complex requests (like "analyze this 40-page contract") go to a larger, more capable model.
- If Provider A is having an outage, traffic automatically moves to a similar model at Provider B.

Because the logic lives in one place, an improvement (a new provider, a smarter routing rule) helps every app at once.

---

## 4. AI Service Mesh

A **service mesh** comes from regular software architecture. In a **microservices** system, a big application is split into many small services that constantly talk to each other. A service mesh handles that service-to-service communication in a standard way: retries, encryption, access rules, and monitoring. Individual services don't have to build any of it themselves. (Popular examples include Istio and Linkerd, which run on Kubernetes from Week 1.)

An **AI service mesh** applies the same idea to AI services that call **each other** inside the company.

Here's an example. A team builds a document-summarization service. The legal app, the support app, and a research agent all call it. The mesh makes sure those calls are encrypted, retried if they fail, allowed only for approved callers, and fully traced.

The difference from the gateway:

| | AI gateway | AI service mesh |
|---|---|---|
| Traffic it handles | Apps → external model providers | Internal AI service → internal AI service |
| Typical direction | Leaving the company | Staying inside the company |

This becomes important once you have multi-agent systems (from the previous page and Week 8's patterns) where many AI services pass work to one another.

---

## 5. AI API Gateway

The name sounds almost identical to "AI gateway," so let's be clear about the difference in focus:

- An **AI gateway** mainly manages **outbound** traffic: your apps calling external model providers.
- An **AI API gateway** mainly manages **inbound** traffic: other teams (or customers) calling **your own** AI services.

For example, one team builds a great document-classification service, and five other teams want to use it. The AI API gateway handles how those teams find it, authenticate, get rate-limited, and get monitored. The classification team builds the capability once, and the whole company can reuse it safely.

> **Beginner note:** In real products these two roles are often combined, and people use the names loosely. One product may handle both directions. Splitting them here is just a helpful way to see that there are two different jobs being done.

---

## 6. Model Routing

We've touched on routing a few times, so let's pull it together. **Model routing** is simply the logic that decides **which model handles a given request**.

Inside one app, this might just be "small model for easy tasks, big model for hard ones." On a shared platform, routing can consider many things at once:

| Factor | Example rule |
|---|---|
| **Task difficulty** | Short classification → small model. Long reasoning → large model. |
| **Who is asking** | The research team may use premium models. An internal FAQ bot uses a budget model. |
| **Provider health** | Provider A has slow responses right now → send to Provider B. |
| **Compliance** | Requests marked as containing health data → only models hosted in an approved region. |
| **Budget** | Team has used 95% of its monthly budget → switch to cheaper models. |

A routing rule might look something like this in a gateway's config:

```yaml
routes:                            # checked from top to bottom: the first match wins
  - match: { data_class: "health" }
    model: eu-hosted-model        # stays within approved region, so this rule comes first
  - match: { team: "support-bot" }
    model: small-fast-model
  - match: { default: true }
    model: general-model
    fallback: backup-provider-model
```

The order matters. If the support-bot rule came first, a support request containing health data would match it and go to the wrong model.

The key insight: one well-designed, central routing system is easier to monitor, improve, and keep consistent than dozens of separate copies spread across teams.

---

## 7. Caching Strategies

You first met caching in Week 6 (prompt caching and cost optimization in LLM APIs). On a shared platform, caching becomes more powerful, because **one cache can serve many apps**.

A **cache** stores the result of earlier work so that, if the same (or a very similar) request comes again, you can return the saved answer instead of paying to compute it again. On an AI platform, this can mean:

- **Response caching:** saving the full answer to a common question. If the matching is done by **meaning** rather than exact wording, it's called **semantic caching**. For example, "How do I reset my password?" and "I forgot my password, what do I do?" can return the same cached answer.
- **Prompt caching:** reusing the processed version of a long shared prompt prefix (like a big system prompt) so the provider doesn't reprocess it every time.

Why is a shared cache better? If ten apps all ask similar questions, one shared cache can answer all ten from a single stored result, which lowers both cost and waiting time across the company.

> **Important caution:** A shared cache must respect access rules. If an answer was built from one team's private documents, or one customer's data, it must **never** be served to someone who isn't allowed to see that data. Good platforms include the user's or team's permissions in the cache key, so results are only reused where it's safe.

---

## 8. Session Management

**Session management** means keeping track of an ongoing conversation or task over time, so the AI remembers what already happened instead of treating every message as brand new.

You learned about conversation memory in Week 9 (Memory Systems). On a shared platform, session management becomes a **common service** that every app can use. It:

- stores the conversation history,
- links each request to the right user and the right session,
- expires sessions after a period of inactivity.

At company scale, there are extra challenges a small app might not face:

- **Many sessions at once.** The platform may handle thousands of active conversations at the same time.
- **Survives server changes.** In the cloud, the next message in a conversation may land on a different server. So session data must live in a shared store (such as Redis or a database), not in one server's memory.
- **Strict separation.** One user's session data must never leak into another user's session.

Think of it like a coat check. You get a ticket number (the session ID). Whichever staff member is on duty can use that number to find exactly your coat, and never someone else's.

---

## 9. Rate Limiting

In Week 6 you saw rate limiting from the outside: model providers limit how much each customer can send. On a shared platform, the company applies the **same idea internally**, controlling how much each team and app can use from the company's shared capacity.

Why? Because the company's total capacity is limited, by provider limits, by budget, or both. Without internal limits, one app with a sudden traffic spike (or a bug stuck in a loop) could use up everything, and every other team's apps would slow down or fail.

A good platform sets limits at several levels at once:

| Level | Purpose | Example |
|---|---|---|
| **Per user** | Stop one person (or a bug, or an attacker) from overloading the system | 30 requests per minute per user |
| **Per application** | Each app gets its fair share | Support bot: 2,000 requests per minute |
| **Organization-wide** | Stay within provider contracts and budget | 50,000 requests per minute total |

When a limit is hit, the gateway usually returns an HTTP `429 Too Many Requests` error, and well-built apps wait a moment and retry.

---

## 10. Cost Allocation

**Cost allocation** means tracking how much of the company's AI spending belongs to each team, app, or feature.

If every team paid its own provider bill, this would be easy. But once everyone shares one gateway, the provider sends **one big bill**. Without extra work, nobody knows who spent what.

The fix is to **tag every request** with who sent it, then add it all up:

```json
{
  "request_id": "req_7f3a",
  "team": "customer-support",
  "app": "help-chatbot",
  "feature": "refund-questions",
  "model": "small-fast-model",
  "input_tokens": 1200,
  "output_tokens": 300,
  "cost_usd": 0.0021
}
```

From thousands of records like this, the platform can produce reports such as "the support team spent $4,200 this month, and 60% of it came from refund questions."

This connects to the cost tracking you saw in Week 10 (observability and LLMOps): **you can't improve what you can't measure**. Good cost allocation helps teams and leadership answer questions like "is this feature worth what it costs?" and "where should we optimize first?" Some companies go a step further and **charge back** the costs to each team's budget, which encourages everyone to use AI efficiently.

---

## Putting It All Together

| Piece | Simple description | Main benefit |
|---|---|---|
| **AI gateway** | One front door to all model providers | Rules and changes applied once for everyone |
| **Multi-model routing** | Pick the right model per request | Lower cost, higher reliability |
| **AI service mesh** | Standard plumbing between internal AI services | Secure, traced internal calls |
| **AI API gateway** | Front door to your own AI services | Safe reuse of AI capabilities across teams |
| **Caching** | Reuse earlier answers and prompts | Lower cost and latency |
| **Session management** | Remember ongoing conversations | Continuity across servers, safely separated |
| **Rate limiting** | Fair-share limits on usage | One spike can't break everyone else |
| **Cost allocation** | Tag and total every request's cost | Know who spends what, and optimize |

The main idea of this whole page: **build the common pieces once, centrally, so every team gets them for free and they're applied consistently.** That saves duplicated effort, makes safety and cost rules consistent, and gives the company a clear view of everything happening with AI.

Next, in **Production-Ready Agentic System Design**, we'll bring the agents from the first page and the platform from this page together, and look at what it really takes to run an agentic system reliably in production: deployment, scaling, fault tolerance, disaster recovery, and architecture reviews.
