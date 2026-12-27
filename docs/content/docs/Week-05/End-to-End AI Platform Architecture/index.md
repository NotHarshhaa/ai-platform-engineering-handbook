---
title: "End-to-End AI Platform Architecture"
description: "Architect cloud-native AI platforms integrating microservices, event-driven ML pipelines, training orchestration, validation, and model serving."
weight: 10
toc: true
---

## The Big Picture First

Over the last four weeks you learned the building blocks one at a time:

- **Week 1:** Git and CI/CD, Docker, Kubernetes, and observability.
- **Week 2:** Python, including APIs and data handling.
- **Week 3:** MLOps: CI/CD for ML, data validation, the ML lifecycle with MLflow, and model packaging and serving.
- **Week 4:** cloud platforms, Terraform, GitOps, and Internal Developer Platforms.

Week 5 is about **putting all of it together**. Knowing what Kubernetes, MLflow, Kafka, and ArgoCD each do is one skill. Knowing how they **fit together** into one reliable system is another, and it's what employers look for in a platform engineer.

A helpful analogy is a **city**. You already know about individual buildings (services), roads (networking), power and water (infrastructure), and traffic lights (gateways). This page is about **city planning**: how all of those connect so the city works as a whole.

Here's the end-to-end picture of an ML platform:

```text
           ┌─────────────────────── DATA ───────────────────────┐
Sources ──►│  Ingest → Validate → Transform → Feature Store     │
           └─────────────────────────┬──────────────────────────┘
                                     ▼
           ┌────────────────── MODEL LIFECYCLE ─────────────────┐
           │  Train → Validate → Register (model registry)      │
           └─────────────────────────┬──────────────────────────┘
                                     ▼  (GitOps: change a version in Git)
           ┌────────────────────── SERVING ─────────────────────┐
Users ────►│  API Gateway → Model services (on Kubernetes)      │
           │        ↔ service mesh ↔ feature store              │
           └─────────────────────────┬──────────────────────────┘
                                     ▼
           ┌───────────────────── OPERATIONS ───────────────────┐
           │  Monitoring, drift detection → retrain             │
           └────────────────────────────────────────────────────┘
     All built on: cloud infrastructure (Terraform) + CI/CD + security
```

Week 5 has four pages:

1. **End-to-End AI Platform Architecture** (this page): how the whole system fits together.
2. **Advanced Deployment Strategies**: releasing new models safely (blue-green, canary, shadow, rollback).
3. **Security & Governance**: protecting the platform.
4. **Career Positioning & Branding**: presenting these skills to employers.

---

## 1. Cloud-Native AI System Architecture

**Before the cloud,** a company that wanted to run software had to buy physical servers, put them in a room, and hire people to look after them. If traffic suddenly doubled, there was no spare hardware.

**The cloud changed this.** Providers like AWS, Google Cloud, and Azure rent out computing power **on demand**: scale up when you need more, scale down when you don't, and pay for what you use.

**"Cloud-native"** means a system is **designed from day one** to take advantage of this. It's not an old system awkwardly moved onto cloud servers ("lift and shift"). In practice:

| Cloud-native practice | Example in an ML platform |
|---|---|
| **Elastic compute** | Spin up GPUs for a 6-hour training run, then shut them down |
| **Automatic scaling** | The prediction service adds replicas when traffic rises |
| **Managed storage** | Datasets and model files live in object storage (S3, GCS, Azure Blob) |
| **Self-healing** | If a server dies, Kubernetes moves the work elsewhere, and users don't notice |
| **Infrastructure as code** | The whole environment is defined in Terraform (Week 4) |

**The key mindset shift:** stop thinking about **specific machines** and think about **resources**. You don't say "run my model on server 42." You say "I need 4 GPUs and 32 GB of RAM," and the platform decides where it runs. That's exactly how Kubernetes resource requests work (Week 1).

**Why this matters especially for AI:** ML workloads are extremely **bursty**. You might need 100 GPUs for 6 hours, then none for a week. Owning that hardware would mean paying for idle machines most of the time. The cloud lets you rent exactly what you need, exactly when you need it.

---

## 2. Microservices Architecture for ML Systems

Imagine running a restaurant with **one person** who cooks, takes orders, does the accounts, and cleans. They're overloaded, and if they're ill, everything stops. The alternative is a team of a chef, a waiter, an accountant, and a cleaner, each focused on one job.

**Microservices** apply the second approach to software. Instead of one giant application that does everything (a **monolith**), you build **small, focused services** that each do one job well.

A typical ML platform split into services:

| Service | Its one job |
|---|---|
| **Data ingestion** | Pull raw data from databases, APIs, and event streams |
| **Feature engineering** | Turn raw data into model-ready features |
| **Training** | Train models |
| **Model registry** | Store and version trained models (e.g. MLflow, Week 3) |
| **Prediction (inference)** | Serve predictions through an API |
| **Monitoring** | Watch performance and drift |

Each runs in its **own container**, with its own resources, and they communicate through **APIs** or **message queues**.

**The benefits:**

- **Scale independently.** If predictions get heavy traffic, scale only the prediction service, not the whole system.
- **Deploy independently.** Update feature engineering without stopping training or prediction.
- **Clear ownership.** Different teams own different services, and release on their own schedules.
- **Contained failures.** One broken service doesn't take everything down (if you design for it, Section 15).

**The trade-off is complexity.** Ten services instead of one means managing how they communicate, handling failures between them, and monitoring all of them. At small scale, a well-structured monolith is often fine. As teams and traffic grow, microservices usually pay off. The rest of this page is largely about managing that complexity.

---

## 3. ML Training → Validation → Deployment Flow

This is the basic lifecycle of every ML model, which you met in Week 3. Here's how it looks across a whole platform.

**1. Training: teaching the model.** You feed it many labeled examples. It makes predictions, measures how wrong they were, and adjusts its internal parameters to be less wrong. This repeats many times. The output is a **model artifact**: a file containing the learned parameters. Training is expensive and slow; large models can take days on many GPUs.

**2. Validation: checking it actually learned.** The trap is **overfitting**: a model can memorize its training data, scoring perfectly on examples it has seen but failing on anything new. It's like a student who memorized last year's exam answers without understanding the subject. So you test on **separate data the model has never seen**. Validation also checks for problems like poor performance on one important group of inputs, or unfair bias.

**3. Deployment: putting it to work.** The model is packaged in a serving container, exposed through an API, scaled for load, and connected to monitoring (Week 3's model packaging and serving). This is usually where most of the engineering effort goes.

**4. Monitoring and drift: the work isn't done.** The real world changes. What people buy in December differs from July. Fraud patterns evolve. As live data moves away from the training data, model quality slowly degrades. This is **drift**. You need to detect it and retrain.

So the "flow" is really a **loop**:

```text
   ┌──► Train ──► Validate ──► Deploy ──► Monitor ──┐
   │                                                 │
   └────────────── Retrain ◄── Drift detected ◄──────┘
```

Automating this loop, reliably and repeatably, is what MLOps is all about.

---

## 4. Event-Driven Architecture for ML Pipelines

First, the alternative: **polling** means repeatedly checking whether something has happened. It's like a child in the back of the car asking "are we there yet?" every 30 seconds. Most checks are wasted.

**Event-driven** is the opposite: you **wait to be told**. When something happens (new data arrives, training finishes), an **event** is published, and any service that cares about it reacts.

An event-driven ML pipeline:

```text
New data lands in storage
   └─► event: "data.arrived"
         └─► Feature service transforms it
               └─► event: "features.ready"
                     └─► Training service: "enough new data? start retraining"
                           └─► event: "training.completed"
                                 └─► Validation service runs checks
                                       └─► event: "model.validated"
                                             └─► Deployment begins
```

The whole pipeline is triggered **by the data itself**. Nobody has to start each step by hand, and you don't run jobs on a fixed schedule just in case.

**The key technology is a message broker**, such as **Kafka** (the most popular), RabbitMQ, AWS SQS, or Google Pub/Sub. It reliably receives events from **producers** and delivers them to **consumers**. It also acts as a **buffer**: if the feature service is slow for a while, events wait in the queue instead of being lost.

**The big benefit is decoupling.** The ingestion service doesn't need to know the training service exists. It just announces "new data is here." Later, you can add a new service (say, a data quality dashboard) that listens to the same event, **without changing anything that already works**.

(Not everything should be event-driven. Scheduled jobs, for example with Airflow, Section 10, are often simpler when a process naturally runs "every night at 2am.")

---

## 5. API Gateway & Traffic Management

With many services, you hit a problem: how do outside clients know which service to call? Do you hand out 15 different URLs? Does every service implement its own login checks?

An **API gateway** is the **single front door** for all external traffic. Every request goes through it first, and it decides what happens next.

```text
                         ┌──► /v1/predict/image ──► image-model service
Clients ──► API GATEWAY ─┼──► /v1/predict/text  ──► text-model service
          (auth, limits, └──► /v1/models        ──► registry API
           routing, logs)
```

What it handles:

| Job | What it means | Example |
|---|---|---|
| **Authentication and authorization** | Check who's calling, and what they're allowed to do | Reject requests without a valid API key or JWT before they reach any service |
| **Routing** | Send each request to the right service | `/predict/image` goes to the image model |
| **Rate limiting** | Protect services from overload | Max 100 requests per second per client |
| **Load balancing** | Spread requests across replicas | 10 prediction replicas share the traffic |
| **Traffic splitting** | Send a percentage to a new version | 95% to model v1, 5% to model v2 |

Traffic splitting is especially important for ML. It's how you test a new model on a small slice of real traffic, which you'll study in detail on the next page (canary deployments).

Popular options include **Kong**, **AWS API Gateway**, and **NGINX**. In Kubernetes, an **Ingress controller**, or the newer **Gateway API**, plays a similar role.

(For LLM applications, a specialized version called an **AI gateway** adds model routing, token-based limits, and cost tracking. You'll meet it in Week 11.)

---

## 6. Service Mesh Fundamentals

The API gateway handles traffic coming **in from outside**. But most traffic in a microservices system is **between services inside**: prediction calls the feature store, training calls the registry, monitoring calls everything.

A **service mesh** is an infrastructure layer that manages this **service-to-service** traffic. Instead of every service implementing its own encryption, retries, and timeouts, the mesh handles them.

**How it works:** each service gets a small **proxy** next to it (traditionally a "sidecar" container in the same pod). All the service's network traffic goes through its proxy. The service thinks it's calling another service directly, but the proxies handle the networking in between.

```text
┌─────────── Pod A ───────────┐            ┌─────────── Pod B ───────────┐
│ Prediction svc ─► proxy  ───┼─ mTLS ─────┼──► proxy ─► Feature store   │
└─────────────────────────────┘ (encrypted, └─────────────────────────────┘
                                 retried, traced)
```

What you get without writing any code:

| Feature | What it does |
|---|---|
| **Mutual TLS (mTLS)** | All service-to-service traffic is encrypted, **and** each side proves its identity, so a rogue service can't pretend to be a real one |
| **Retries and timeouts** | Failed calls are retried automatically, with sensible limits |
| **Circuit breaking** | Stops sending traffic to a failing service, preventing cascading failures (Section 15) |
| **Distributed tracing** | Records a request's path across many services, with timings (Week 1's observability) |
| **Traffic policies** | Rules like "send 10% of traffic to v2" or "training may call the feature store at most 100 times per second" |

**Istio** is the most widely used service mesh in Kubernetes. **Linkerd** is a lighter, simpler alternative. (Istio also offers a newer "ambient" mode that avoids a sidecar in every pod.)

**When do you need one?** With a handful of services, probably not; it adds operational complexity. With dozens of services, or strict requirements for encryption everywhere, it becomes very valuable. It's also a key building block of **Zero Trust** security (Security & Governance page).

---

## 7. Scalable Inference Architecture

Training a model is one challenge. **Serving it to real users at scale** is a different, often harder, problem. Inference needs to be:

- **fast** (users expect quick responses),
- **cheap** (GPUs are expensive),
- **elastic** (handle 1 user or 1 million).

The key techniques:

| Technique | Idea | Benefit |
|---|---|---|
| **Horizontal scaling** | Run many copies of the model server | 10 replicas ≈ 10× the traffic; Kubernetes adds and removes them automatically |
| **Request batching** | Group several requests into one GPU pass | Much better GPU use and throughput |
| **Quantization** | Store weights with fewer bits (16 → 8 → 4) | Smaller, faster, cheaper; small accuracy cost |
| **Response caching** | Return stored answers for repeated inputs | Repeats cost almost nothing |
| **Async inference** | Accept the job, return a job ID, process in the background | Heavy jobs don't block users |

A bit more on batching, since it's the least obvious. GPUs are built to do many calculations **in parallel**. Processing one request at a time leaves most of the GPU idle, like running a 50-seat bus for one passenger. Batching fills the seats:

```text
Without batching: req1 → GPU, req2 → GPU, req3 → GPU ...   (GPU mostly idle)
With batching:    [req1..req32] → GPU in one pass           (GPU well used)
```

The trade-off is a small wait while a batch fills up, so batch sizes and wait times are tuned to stay within latency targets.

And **async inference** in practice:

```text
POST /analyze-document  →  202 Accepted  {"job_id": "a81f"}
... processing in the background ...
GET  /jobs/a81f         →  {"status": "done", "result": {...}}
```

Dedicated serving frameworks handle many of these optimizations for you: **NVIDIA Triton**, **KServe**, **BentoML**, and, for LLMs, **vLLM**. (You may also see **TorchServe** in older projects, but it's no longer actively maintained.) Week 13 goes deep into GPU serving.

---

## 8. Batch vs Real-Time ML Architecture

One of the most important design questions in any ML system: **does the prediction need to happen right now, or can it wait?**

| | **Real-time (online) inference** | **Batch (offline) inference** |
|---|---|---|
| **When** | The moment a request arrives | On a schedule, for many inputs at once |
| **Examples** | Fraud check during a card payment (must decide in ~200 ms); recommendations as you scroll; search autocomplete | Personalized emails for 5 million users every morning; weekly risk scores for all loans; overnight product recommendations |
| **Optimize for** | **Latency** (speed per request) | **Throughput** and cost (volume per hour) |
| **Infrastructure** | Always-on servers (often GPUs), low-latency serving | Cheap spot instances, Spark or similar, runs then shuts down |
| **Results** | Returned directly to the caller | Stored in a database or table, looked up later |

**Hybrid designs** are very common. Heavy computations run in **batch**, and a fast **real-time** step combines those results with fresh signals:

```text
Nightly batch:  compute "average spend over 90 days" for every customer → feature store
Real-time:      at payment time, combine that stored feature
                + live signals (amount, location, time) → fraud model → decision in ~50 ms
```

You get the richness of heavy batch processing with the speed of real-time serving. (This idea is related to what's called the **Lambda architecture**: a batch layer for complete but slower results, a speed layer for fresh but partial results, and a serving layer that combines both.)

**Rule of thumb:** if nobody is waiting for the answer, use batch. It's simpler and much cheaper.

---

## 9. Model Registry Integration Patterns

As a platform matures, you'll have dozens of models in different states: experiments, candidates, production, retired. Without organization, it's chaos. Which model is in production? What data was it trained on? Who approved it? Can we roll back?

A **model registry** (you used MLflow's in Week 3) is like **Git for models**. It stores each trained model with its metadata: training date, dataset version, hyperparameters, metrics, approver, and where it's deployed.

The value comes from **how it connects** to the rest of the platform:

```text
Training job ──registers──► REGISTRY ◄──reads "production" version── Deployment (GitOps)
                              │  ▲
                     approve ─┘  └─ rollback: mark v6 as production again
```

| Integration | What happens |
|---|---|
| **Training integration** | Every completed training run registers its model and metrics automatically. No manual uploads. |
| **Approval workflow** | Before production, someone reviews the metrics against the current model and approves. Untested models can't slip through. |
| **Stage promotion** | Models move through stages (for example: candidate → staging → production), with each promotion recorded: who, when, and why. Automated checks can block promotions that miss thresholds. |
| **Deployment integration** | The deployment system asks the registry which model version should be in production. The registry is the **single source of truth**. |
| **Rollback** | If v7 misbehaves, point production back to v6, and the deployment system follows. |

Popular registries include **MLflow**, **Weights & Biases**, and the built-in registries of cloud ML platforms (SageMaker, Vertex AI, Azure ML).

---

## 10. Data Pipeline Integration

**A model is only as good as its data.** A data pipeline covers everything that happens to data between where it's created and where the model uses it.

Real-world data is messy: missing values, inconsistent formats, typos, outliers. The pipeline turns it into clean, consistent, model-ready features:

```text
Ingest ──► Validate ──► Transform ──► Feature Store ──► Training & Serving
  │           │             │
sources   "does this    feature
          look right?"  engineering
                  (all scheduled and coordinated by an orchestrator, e.g. Airflow)
```

| Stage | What it does | Example |
|---|---|---|
| **Ingestion** | Pull data from where it lives | Databases, APIs, event streams, uploaded files |
| **Validation** | Check the data makes sense **before** using it (Week 3) | Null values suddenly 5× higher? Schema changed? Values out of range? Stop and alert. |
| **Transformation** | Feature engineering | Timestamp → "hour of day" and "day of week"; "average purchase over 30 days"; fill missing values |
| **Feature store** | Store and serve features consistently | The same feature definition used in training **and** in live serving |
| **Orchestration** | Schedule steps and manage dependencies | "Run B after A succeeds; if B fails, retry 3 times, then alert the team" (Apache Airflow and similar) |

**Why the feature store matters so much:** a model needs the **same features, computed the same way**, at training time (historical data) and at serving time (live data). If training computed "average spend" over 30 days but serving computes it over 7 days, the model gets inputs it never learned from. This is **training-serving skew**, a sneaky bug: everything runs without errors, but predictions are quietly worse. A feature store (for example, Feast) prevents this by defining each feature once and serving it to both.

---

## 11. CI/CD + MLOps Integration Architecture

In normal software, **CI/CD** means every code change is automatically built, tested, and (if it passes) deployed. You set this up in Week 1.

**ML adds a twist:** you're not only shipping code. You're shipping code **plus a model**, and a model's quality is judged by **statistical metrics**, not just "do the tests pass?" (Week 3 covered CI/CD for ML.)

An integrated pipeline:

```text
Code push
  └─► CI: lint, unit tests, data/feature tests, quick training on a small sample
        └─► Full training run
              └─► Model quality gates  ◄── the ML-specific part
                    ├─ better than the current production model on held-out data?
                    ├─ latency within target?
                    └─ fairness checks pass?
                          └─► CD: package → deploy to staging → integration tests
                                └─► gradual production rollout (next page)
```

| Stage | What it checks |
|---|---|
| **Continuous integration** | Code quality, unit tests on transformations, and that training **runs** at all (on a small, cheap data sample) |
| **Model quality gates** | Is the new model actually **better**, fast enough, and fair? |
| **Continuous delivery** | Package, deploy to staging, run real requests against it, then promote gradually |

**The goal:** the path from "a data scientist commits a change" to "a validated model serves production traffic" is **automated, auditable, and repeatable**. Nobody copies model files around by hand.

---

## 12. GitOps-Driven ML Deployments

You learned **GitOps** in Week 4: **Git is the single source of truth** for what should be running, and a tool like **Argo CD** keeps the cluster matching Git.

For ML, this means **"which model version runs where"** also lives in Git:

```yaml
# deploy/production/fraud-model.yaml
model:
  name: fraud-detector
  version: "12"          # ← change this line to deploy a new model
replicas: 5
resources:
  limits:
    nvidia.com/gpu: 1
```

The deployment workflow becomes:

1. Change `version: "12"` to `version: "13"` in a pull request.
2. Get it reviewed and approved.
3. Merge.
4. Argo CD notices the difference between Git and the cluster, and **automatically deploys** v13.

| Benefit | Why |
|---|---|
| **Full audit trail** | Every production change is a commit: who, what, when, and why |
| **Easy rollback** | Revert the commit, and Argo CD puts the old version back |
| **Built-in review** | Pull request approvals act as a gate for production |
| **Disaster recovery** | Rebuild a cluster, point Argo CD at the repo, and everything comes back |

Compare this with someone running `kubectl apply` from their laptop, which leaves no review and no record. For ML, model promotions, config changes, and infrastructure changes all flow through the **same** reviewed, auditable process.

---

## 13. Infrastructure + Application Layer Integration

Every platform has two layers, and a clean boundary between them makes life much easier:

| Layer | What it includes | Managed with |
|---|---|---|
| **Infrastructure** | Networks, Kubernetes clusters, GPU nodes, databases, storage, load balancers, DNS | Terraform (Week 4) |
| **Application** | Model servers, training jobs, data pipelines, APIs, dashboards | Containers, Helm or Kustomize, GitOps |

**The integration challenge:** applications need infrastructure details (database addresses, service endpoints, credentials), but **hardcoding** them creates problems. If the database address is baked into the code, moving the database means changing and redeploying every application that uses it.

The common patterns:

- **Environment variables:** the app reads `DATABASE_URL` at startup, instead of having it in the source code.
- **ConfigMaps and Secrets:** Kubernetes stores configuration and credentials, and injects them into containers. (Secrets need extra protection, covered on the Security & Governance page.)
- **Service discovery:** instead of an IP address, the app calls `http://feature-store`, and Kubernetes DNS finds the current location.

```python
import os
DATABASE_URL = os.environ["DATABASE_URL"]           # ✅ injected at runtime
# DATABASE_URL = "postgres://10.0.3.17:5432/prod"   # ❌ hardcoded
```

**The payoff:** each layer can change independently. The platform team can upgrade or move infrastructure without touching application code, and application teams can ship features without touching infrastructure.

---

## 14. Multi-Environment Architecture Design

Testing new things in the same place real users are served is a recipe for disaster. So platforms run **separate, isolated environments**:

| Environment | Purpose | Characteristics |
|---|---|---|
| **Development** | The sandbox: experiment freely | Small data, cheap resources, no guarantees; breaking things is fine |
| **Staging** | A **mirror of production**, to catch problems before users do | Same configuration and setup as prod, with realistic (often anonymized) data; every change must pass here |
| **Production** | Real users | Formal approvals, full monitoring and alerting, gradual rollouts |

"It worked on my machine but broke in production" is a classic problem. Staging exists to catch it, because it's as close to production as possible.

**For ML specifically**, keep environment-specific parts **separate**:

- **Model registry stages or separate registries,** so experiments don't pollute production versions.
- **Feature data:** staging features computed from staging data.
- **Monitoring:** production alerts must never be triggered by dev noise.

**Managing the differences.** Most configuration is the same across environments; only a few values differ. Tools like **Helm** (values files) and **Kustomize** (overlays) let you keep **one base configuration** and override just what changes:

```text
base/                    ← shared: image, ports, probes
overlays/dev/            ← replicas: 1,  small resources,  log level: debug
overlays/staging/        ← replicas: 2,  prod-like resources
overlays/production/     ← replicas: 10, full resources,    log level: warn
```

---

## 15. High Availability & Fault Tolerance Design

In any complex system, **things will fail**: servers crash, networks drop packets, disks fill up. The goal isn't to prevent every failure. It's to make sure failures **don't become outages**.

**High availability (HA)** means staying up even when parts fail. The core technique is **redundancy**: run several copies of everything, spread across multiple machines and multiple **availability zones** (separate data centers in the same region).

```text
Region
├── Zone A: prediction replicas 1, 2
├── Zone B: prediction replicas 3, 4
└── Zone C: prediction replica 5
If Zone A loses power, replicas 3–5 keep serving.
```

**Fault tolerance** means handling failures gracefully **as they happen**. The key patterns:

| Pattern | What it does | Example |
|---|---|---|
| **Timeouts** | Never wait forever for another service | If the feature store takes more than 500 ms, give up and use a fallback |
| **Retries with exponential backoff** | Retry failures, waiting longer each time | Wait 1s, 2s, 4s, then give up, so a struggling service isn't hammered |
| **Circuit breakers** | Stop calling a service that keeps failing, for a while | After 5 failures, "trip," and fail fast for 30 seconds before trying again |
| **Graceful degradation** | Return something useful instead of an error | Personalization model down? Show popular items to everyone |
| **Health checks and auto-restart** | Detect and replace broken instances | Kubernetes liveness and readiness probes (Week 1) |

A circuit breaker works like the one in your house: when something goes wrong, it cuts off the flow to protect everything else.

```text
CLOSED (normal) ──too many failures──► OPEN (fail fast, don't call)
      ▲                                        │
      └──── test call succeeds ◄── HALF-OPEN ◄─┘ (after a cool-down, try one call)
```

**Graceful degradation** deserves special attention in ML. A slightly less accurate prediction (from simpler fallback features, or a simpler fallback model) is almost always better than an error page.

---

## 16. Performance Optimization Strategies

ML systems are expensive to run, and users are impatient. Optimization happens at three levels.

### Model level: make the model cheaper to run

| Technique | Idea | Typical result |
|---|---|---|
| **Quantization** | Store weights with fewer bits (32 → 16 → 8-bit) | 16-bit halves memory with almost no accuracy loss; 8-bit often runs 2–4× faster with a small accuracy loss |
| **Pruning** | Remove the weights that contribute least | Often a large share of weights can be removed with little accuracy loss, though it needs careful testing |
| **Knowledge distillation** | Train a small "student" model to imitate a large "teacher" | A much smaller model that keeps most of the teacher's ability |

### System level: run serving more efficiently

- **Batching:** group requests to use the GPU fully (Section 7).
- **Caching:** compute repeated answers (or repeated embeddings) once, and reuse them.
- **Async processing:** don't make users wait for heavy jobs. Return a job ID and notify them when it's done.

### Infrastructure level: right hardware, right price

- **Spot instances:** spare cloud capacity at large discounts (often 60–90% off), but the provider can take it back at short notice (about 2 minutes on AWS). Perfect for training **if** you save **checkpoints** regularly, so an interrupted job resumes instead of starting over.
- **Autoscaling:** 2 replicas at 3am, 20 at 9am, scaled automatically (Kubernetes HPA, Week 1), so you pay only for what you use.
- **Right-sizing:** don't run a small regression model on a top-end GPU. That's like using a freight lorry to deliver one envelope. Measure your model's needs, and use the smallest hardware that meets your latency target.

**Always measure first.** Profile where time and money actually go before optimizing. The bottleneck is often somewhere unexpected, like slow feature lookups rather than the model itself.

---

## Putting It All Together

| Area | Key idea |
|---|---|
| **Cloud-native** | Think in resources, not machines; scale elastically |
| **Microservices** | Small, focused services that scale and deploy independently |
| **Lifecycle loop** | Train → validate → deploy → monitor → retrain |
| **Event-driven** | Services react to events through a message broker; decoupled |
| **API gateway** | One front door: auth, routing, limits, traffic splitting |
| **Service mesh** | Secure, reliable, traced service-to-service traffic |
| **Scalable inference** | Replicas, batching, quantization, caching, async |
| **Batch vs real-time** | If nobody's waiting, use batch |
| **Model registry** | Git for models: the source of truth for what's deployed |
| **Data pipelines** | Validate early; the feature store prevents training-serving skew |
| **CI/CD + MLOps** | Automated pipelines with model quality gates |
| **GitOps** | Model versions in Git; Argo CD deploys them |
| **Infra / app layers** | Inject configuration; never hardcode |
| **Environments** | Dev → staging → production, with one base config |
| **HA and fault tolerance** | Redundancy, timeouts, retries, circuit breakers, graceful degradation |
| **Performance** | Optimize the model, the system, and the infrastructure, after measuring |

The key idea: **ML systems are hard because you're deploying software that depends on data, produces statistical results, and degrades over time.** Every pattern on this page is an answer to one specific problem that complexity creates.

Next, in **Advanced Deployment Strategies**, we'll zoom in on one of the riskiest moments in any platform: **releasing a new model version**. You'll learn blue-green, canary, shadow deployments, A/B tests, and automated rollback.
