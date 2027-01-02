---
title: "Enterprise AI System Design"
description: "Design enterprise AI systems with a repeatable method covering sizing, platforms, RAG, gateways, multi-agent choices, reliability, and recovery."
weight: 171
toc: true
---

## The Big Picture First

Over the past weeks you've learned the parts: RAG, agents, gateways, GPUs, guardrails, evals. **System design** is choosing which parts you need, connecting them, and knowing what happens when one breaks.

A helpful analogy: knowing about bricks, pipes, and wiring doesn't make you an architect. An architect starts by asking who will live in the house, how many people, and what the budget is. **Then** they draw.

This page gives you one repeatable method and applies it to a single running example:

> **Our example:** a company with 20,000 employees wants an internal assistant. It should answer questions from 50,000 documents, and later perform simple tasks such as booking leave.

Week 18 has seven pages:

1. **Enterprise AI System Design** (this page): the method, the sizing maths, and the main designs.
2. **Enterprise AI Case Studies**: ten realistic situations, with decisions and mistakes.
3. **Machine Learning System Design**: the same thinking for recommendations, fraud, and forecasting.
4. **AI DevOps Engineer Interview Guide**,
5. **ML & MLOps Engineer Interview Guide**, and
6. **Agentic AI Engineer Interview Guide**: questions and projects for those roles.
7. **Interview Preparation & Capstone**: explaining all of this clearly, and proving it with a project.

> **How to practice:** before reading each section, take a blank page and sketch your own answer. Then compare.

---

## 1. AI System Design Fundamentals

### The six steps

| Step | Ask | Output |
|---|---|---|
| **1. Clarify** | Who uses it? For what? What must never happen? | A short list of requirements |
| **2. Estimate** | How many requests, tokens, and dollars? | Rough numbers |
| **3. Sketch** | What's the simplest design that could work? | One diagram |
| **4. Go deeper** | Which 2 or 3 parts are hardest? | Detailed choices and trade-offs |
| **5. Break it** | What if each part fails, or is attacked? | Fallbacks and limits |
| **6. Prove it** | How will we know it works? | Evals, metrics, a rollout plan |

### Two kinds of requirements

- **Functional** requirements: what it does. "Answer HR questions, with sources."
- **Non-functional** requirements: how well it does it. "First words within 2 seconds, for 95% of requests."

AI systems add some questions that ordinary software doesn't have:

| Question | Why it changes the design |
|---|---|
| How bad is a **wrong** answer? | A wrong film suggestion is fine. A wrong medicine dose isn't |
| Can the answer be **checked**? | Sources, calculations, or a person |
| Who may see **which data**? | Permissions must reach the search step |
| Can data **leave** the company? | Decides between an API and self-hosting |
| Is AI needed **at all**? | A form or a SQL query may be better |

### Estimate before you draw

Rough numbers stop you from building something far too big, or far too small:

```python
employees = 20_000
daily_users = employees * 0.30           # assume 30% use it on a working day
requests_per_day = daily_users * 8       # assume 8 questions each

average_rps = requests_per_day / (8 * 3600)     # spread over an 8-hour day
peak_rps = average_rps * 4                      # busy moments are often several times higher
in_flight = peak_rps * 5                        # each answer takes about 5 seconds

input_tokens, output_tokens = 4_000, 400        # per request
peak_tokens_per_minute = peak_rps * 60 * (input_tokens + output_tokens)

monthly = requests_per_day * 22                 # working days
cost = monthly * (input_tokens * 1 + output_tokens * 4) / 1_000_000   # example: $1 in, $4 out per million

print(f"{requests_per_day:,.0f} requests/day")               # 48,000 requests/day
print(f"{peak_rps:.1f} requests/second at peak")             # 6.7 requests/second at peak
print(f"{in_flight:.0f} requests running at once")           # 33 requests running at once
print(f"{peak_tokens_per_minute / 1e6:.2f}M tokens/minute")  # 1.76M tokens/minute
print(f"${cost:,.0f} per month")                             # $5,914 per month
```

What these numbers tell us:

- **7 requests per second is small** for a web server. We don't need dozens of microservices.
- **1.76 million tokens per minute is large.** The provider's rate limit is likely to be our first bottleneck, so check it on day one.
- **$5,914 a month is worth optimizing**, but not worth months of work.

The "requests running at once" line uses **Little's law**: requests in progress = arrival rate × time each one takes. It works for coffee shops too.

---

## 2. Enterprise AI Architecture

Most enterprise AI systems have the same layers:

```text
┌──────────────────────────────────────────────────────────────┐
│ 1. Experience     web chat · Slack/Teams · API · IDE         │
├──────────────────────────────────────────────────────────────┤
│ 2. Application    login · sessions · workflow or agent       │
├──────────────────────────────────────────────────────────────┤
│ 3. Knowledge      search · documents · tools (MCP) · memory  │
├──────────────────────────────────────────────────────────────┤
│ 4. AI gateway     routing · limits · caching · cost tracking │
├──────────────────────────────────────────────────────────────┤
│ 5. Models         provider APIs · self-hosted models         │
├──────────────────────────────────────────────────────────────┤
│ 6. Infrastructure Kubernetes · GPUs · databases · queues     │
└──────────────────────────────────────────────────────────────┘
   Across every layer:  identity · security · tracing · evals
```

Two rules make this diagram useful:

1. **The user's identity travels through every layer.** If the search step only knows "the assistant is asking," it can't apply permissions.
2. **Each layer can be replaced.** Changing a model should mean editing gateway settings, not twenty applications.

### Build, buy, or both?

| Part | Usual choice |
|---|---|
| The model | **Buy**, or use an open one |
| The gateway, tracing, vector database | **Adopt** an existing product or open-source tool |
| Your data pipeline, evals, and business rules | **Build**: this is where your advantage is |

---

## 3. AI Platform Design

Our assistant is one application. Soon, ten teams will want their own. Without a plan, each one picks its own provider, stores its own API keys, and reinvents guardrails.

An **AI platform** offers the shared parts once. Think of a shopping centre: every shop is different, but they share electricity, security, and parking.

| The platform team provides | Product teams own |
|---|---|
| Access to models through a gateway | Their prompts and workflows |
| Shared ingestion and search | Their documents and evaluation sets |
| Default guardrails and tracing | Their specific quality targets |
| Templates for a new AI service (Week 4) | The result for their users |

**Grow it in stages:**

```text
Stage 1: gateway + cost tracking        (stops uncontrolled keys and spending)
Stage 2: tracing, evals, guardrails     (makes quality visible)
Stage 3: shared RAG and a tool catalogue (speeds up new teams)
Stage 4: self-hosted models, fine-tuning (only if the numbers justify it)
```

**The classic mistake** is spending a year building a complete platform before anyone uses it. Build it together with **two real applications**. One isn't enough to show what's really shared, and zero is guessing.

**Separating tenants.** For different teams or customers, choose the weakest separation that meets the rules:

| Separation | How | Good for |
|---|---|---|
| **Shared** | Same index, with a tenant filter on every query | Internal teams |
| **Split** | A separate index or schema per tenant | Business customers |
| **Fully isolated** | Separate database, keys, or cluster | Regulated industries |

With a shared index, one forgotten filter leaks data. So apply it in **one central place**, not in every application, and test it automatically.

---

## 4. Multi-Agent Architecture

Our assistant should also **do** things, such as booking leave. Do we need several agents?

Start at the top and stop at the first design that works:

| Design | Use it when |
|---|---|
| **1. One LLM call with search** | Answering questions |
| **2. A fixed workflow** | The steps are known: check balance, ask dates, confirm, book |
| **3. One agent with tools** | The steps vary |
| **4. A supervisor with specialists** | Too many tools or rules for one agent, or different teams own the parts |

Booking leave has known steps, so it's a **workflow**. No agent is needed.

Suppose the assistant later covers HR, IT, and finance, each with ten tools and its own rules. Then specialists start to make sense:

```text
                      ┌──► HR agent       (HR tools only)
user ──► supervisor ──┼──► IT agent       (IT tools only)
                      └──► Finance agent  (read-only; a person approves payments)
```

Before splitting, know what it costs:

- **More tokens:** every agent needs its own context. Multi-agent systems can use several times more than a single one.
- **Lost information:** details disappear at each hand-off. Pass structured data such as IDs, limits, and the goal, not just a chat summary.
- **Harder debugging:** use one trace ID across all the agents (Week 10).

**The safety rule that matters most:** give each agent only the tools it needs, and check permissions **inside the tool**, using the real user's identity. A prompt that says "never approve payments" is a request. A missing permission is a wall.

---

## 5. RAG System Design

Now the core of our assistant. There are two separate flows:

```text
INGESTION (in the background, when documents change)
sources ──► queue ──► parse ──► chunk + permissions ──► embed ──► index

QUESTION (live, the user is waiting)
question ──► rewrite ──► hybrid search + permission filter ──► re-rank ──► LLM ──► check ──► answer
```

Keeping them separate means that a huge document import never slows down users.

### Sizing the index

```python
documents = 50_000
chunks = documents * 20                  # about 20 chunks per document
dimensions = 1536
raw_gb = chunks * dimensions * 4 / 1e9   # 4 bytes per number

print(f"{chunks:,} chunks, {raw_gb:.1f} GB of vectors")   # 1,000,000 chunks, 6.1 GB of vectors
```

Allow about double for the index and the text. A million chunks fits comfortably in **PostgreSQL with pgvector**, so a separate vector database isn't necessary here.

### Giving each step a time budget

The target is the first words within 2 seconds:

| Step | Budget |
|---|---|
| Login and permission lookup | 50 ms |
| Rewrite the question (small model) | 300 ms |
| Embed and search | 150 ms |
| Re-rank | 200 ms |
| LLM: time to first token | 900 ms |
| **Total** | **1,600 ms**, leaving 400 ms spare |

A budget like this makes discussions concrete. Want to add a second LLM check before answering? It has to fit in the remaining 400 ms, or something else has to go.

### The hard parts

| Problem | Design choice |
|---|---|
| **Permissions** | Copy access groups from the source, and filter during the search |
| **Permission changes** | Sync them often, separately from the content. Removing access is urgent; fixing a typo isn't |
| **Out-of-date documents** | Store dates and owners, prefer newer ones, and delete removed ones |
| **No good result** | Say so, and suggest a person or a form |
| **Trust** | Link every answer to its source |

---

## 6. AI Gateway Design

Every model call goes through one gateway (Week 11). For each request, it works through a short list:

```text
request ──► who is it? ──► within budget? ──► cached? ──► choose a model ──► call
                                                                              │
              log tokens, cost, and speed ◄── retry or use a fallback ◄───────┘
```

| Decision | Recommendation |
|---|---|
| **Model names** | Apps ask for `chat-default`, not a specific model. You can then upgrade centrally, after running the evals |
| **Limits** | Set them per team, in tokens and dollars, not only in requests |
| **Retries** | Only for temporary errors, with increasing waits and a maximum. Don't also retry in the app, or the attempts multiply |
| **Fallback** | Test the second model with your evals **beforehand**. Prompts don't always transfer well |
| **Caching** | Never share cached answers between users with different permissions |
| **Logs** | Record sizes, costs, and timings by default. Full text only with clear rules |

Everything depends on the gateway, so keep it **simple and stateless**, and run several copies. A slow security check added here slows down the whole company.

---

## 7. AI Infrastructure Design

### API or self-hosted?

| Choose a provider API | Choose self-hosting |
|---|---|
| Starting out, or traffic goes up and down | Traffic is steady and high |
| You need the strongest models | A small or fine-tuned model is enough |
| A small team | You have people to run GPUs at night |
| Contracts cover your data rules | Data must not leave your network |

For our example, at about $6,000 a month with traffic only in office hours, an **API** is the clear choice.

### If you do self-host: how many GPUs?

**Measure** how many tokens per second one server produces while still meeting your speed target. Then calculate:

```python
import math

peak_output = 6.67 * 400                 # requests/second × output tokens = about 2,670 tokens/second
per_server = 1_500                       # measured on YOUR model, hardware, and prompts
target_load = 0.70                       # keep 30% free for bursts

needed = math.ceil(peak_output / (per_server * target_load))
print(needed, "servers, plus 1 spare =", needed + 1)   # 3 servers, plus 1 spare = 4
```

Never take `per_server` from a marketing page. It depends heavily on prompt length, model, and settings (Week 13).

### Separate kinds of work

| Work | Runs on |
|---|---|
| Live answers | Always-on servers, scaled by queue length |
| Nightly document processing | Cheap interruptible (spot) machines, saving progress as it goes |
| Training and fine-tuning | Its own pool, so it can never take GPUs from live users |

---

## 8. Scalability

**Find the bottleneck before adding servers.** In AI systems, it's rarely the web servers:

| Bottleneck | Sign | Fix |
|---|---|---|
| Provider rate limit | `429` errors | Higher quota, smaller prompts, a second provider |
| GPU memory | Requests waiting in a queue | More servers, shorter contexts, quantization |
| Database connections | Timeouts at peak | A connection pool |
| Slow tools | High p95, low CPU use | Timeouts, parallel calls, caching |
| Ingestion | Documents hours out of date | A queue with more workers |

Useful habits:

- **Keep servers stateless.** Store conversations in a database, so any server can answer any request.
- **Use a queue for long jobs.** Return a job ID at once instead of keeping the user's connection open for five minutes.
- **Scale on the right signal.** CPU stays low while waiting for an LLM. Use requests in progress, or queue length.
- **Protect the system at peak.** It's better to tell a few users "please try again" than to become slow for everyone. This is called **load shedding**.

---

## 9. Reliability

A request passes through several parts, and **the failures add up**. If it needs three services, each working 99.9% of the time:

```python
hours = 30 * 24
one = 0.999
three = one ** 3
print(f"{three:.4f}, so about {(1 - three) * hours:.1f} hours down per month")
# 0.9970, so about 2.2 hours down per month

two_providers = 1 - (1 - 0.995) ** 2     # works if EITHER provider works
print(f"{two_providers:.6f}")            # 0.999975
```

A fallback helps enormously, but only if the two really are **independent**. Two models in the same cloud region may fail together.

| Technique | In plain words |
|---|---|
| **Timeout** | Never wait forever |
| **Retry with backoff** | Try again, waiting longer each time |
| **Circuit breaker** | After many failures, stop calling for a while |
| **Fallback** | Use another model, or a simpler answer |
| **Idempotency key** | Doing it twice has the same effect as doing it once |

### Fail gracefully

Decide in advance what users get when something breaks:

```text
Everything works        → full answer with sources
Re-ranker is down       → answer from the basic search order
Main model is down      → the fallback model
All models are down     → show the matching documents, with no AI answer
Permission check fails  → no answer at all
```

Notice the last line. Optional parts can **fail open**, meaning the system carries on without them. Security must **fail closed**: if we can't confirm what a user may see, we show nothing.

And remember that an AI system can be "up" and still wrong. **Quality** needs its own targets, such as "at least 95% of sampled answers are supported by their sources."

---

## 10. High Availability

**High availability (HA)** means staying up when one part fails.

| Target | Allowed downtime per 30 days | Typical design |
|---|---|---|
| 99% | 7.2 hours | One zone, quick restart |
| 99.9% | 43 minutes | Several copies across zones |
| 99.99% | 4.3 minutes | Automatic failover everywhere, often several regions |

Each extra nine costs far more than the one before. For an internal assistant, **99.9% is plenty**.

In practice:

- At least two copies of every service, in **different zones**.
- A database with a standby copy that takes over automatically.
- Enough spare room to lose one zone at peak time. If three zones each run at 90%, losing one overloads the other two.
- Health checks that test something **meaningful**, but that don't restart every server because the LLM provider is down (Week 1).

---

## 11. Disaster Recovery

HA handles a broken part. **Disaster recovery (DR)** handles the big event: a lost region, a deleted database, an attack.

Two numbers define the plan:

- **RTO** (recovery time objective): how long can we be down?
- **RPO** (recovery point objective): how much recent data can we lose?

| What | If it's lost | Plan |
|---|---|---|
| Conversations and settings | Can't be recreated | Frequent backups, copied to another region |
| Source documents | The original system has them | Make sure that's really true |
| **Vector index** | Can be rebuilt, **slowly** | Back it up anyway |
| Prompts, configuration, infrastructure | All in Git | Redeploy |
| Evals and golden datasets | Months of work | In Git, or backed up |
| Self-hosted model files | Might be removed online | Keep your own copy |

Is a rebuild fast enough? A million chunks at 200 per second takes about 83 minutes. At 20 per second, because of a rate limit, it takes nearly **14 hours**. That's why you back up the index.

**A backup you've never restored is only a hope.** Practise a full recovery at least twice a year, and write down each step.

---

## 12. Performance Engineering

Work in this order: **measure, fix the biggest part, measure again.**

For a typical request, a trace might show:

```text
search 0.2 s │ re-rank 0.2 s │ first token 0.9 s │ writing the answer 4.0 s
                                                   └── 75% of the total time
```

Making search twice as fast would save 0.1 seconds. Shortening the answer by half saves 2 seconds. **Fix the long bar.**

| Goal | Best tools |
|---|---|
| **First words sooner** | Shorter prompts, prompt caching, a smaller model, streaming |
| **Finish sooner** | Shorter answers, a faster model, less reasoning effort |
| **More users per GPU** | Continuous batching, quantization (Week 13) |
| **Lower cost** | Routing, caching, batch processing overnight |

Before launch, run a **load test** with realistic prompts of different lengths. Repeating one identical prompt mostly tests your cache. Watch p95 and p99, and increase the traffic until something breaks, so you know your real limit.

---

## 13. The Finished Design

Here's our assistant, after all six steps:

```text
 Teams / web
     │ login (company SSO)
     ▼
 Assistant API ×3 ──► conversations (PostgreSQL + standby)
     │
     ├──► hybrid search + permission filter (pgvector) ──► re-ranker
     │         ▲
     │         └── ingestion workers ◄── queue ◄── SharePoint, wiki, HR system
     │
     ├──► leave-booking workflow ──► HR API (as the real user, with confirmation)
     │
     └──► AI gateway ×2 ──► main model (provider A)
                       └──► fallback   (provider B)

 Everything sends traces ──► monitoring, cost per team, evals on sampled answers
```

**Rollout plan:** the evals pass → 50 friendly users → one department → everyone. Every step has a quality target, a cost limit, and a way back.

**What we left out on purpose:** multiple agents, self-hosted models, a separate vector database, several regions. Being able to explain what you **didn't** build, and what would change your mind, is the mark of a good designer.

### Review checklist

- [ ] What happens if the model is confidently wrong?
- [ ] Can any user see something they shouldn't?
- [ ] What's the most damage a tricked agent could do?
- [ ] What breaks first at 10 times the traffic?
- [ ] What does it cost per request, and who pays?
- [ ] What happens if each outside service fails?
- [ ] How do we notice if quality drops?
- [ ] How do we go back to the previous version?

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **The method** | Clarify, estimate, sketch, go deeper, break it, prove it |
| **Estimating** | A few multiplications prevent very expensive mistakes |
| **Platform** | Share what's common, and build it with real applications |
| **Multi-agent** | Only when a workflow or a single agent isn't enough |
| **RAG** | Separate ingestion from questions, and filter permissions in the search |
| **Gateway** | One simple front door for every model call |
| **Reliability** | Failures add up: optional parts fail open, security fails closed |
| **HA and DR** | Survive a broken part, and recover from a disaster |
| **Performance** | Measure first, then fix the longest bar |

The key idea: **good design is the simplest system that meets the requirements, with a clear plan for when things go wrong.**

Next, in **Enterprise AI Case Studies**, we'll see this method meet messy reality: ten situations, what the teams chose, what went wrong, and what they learned.
