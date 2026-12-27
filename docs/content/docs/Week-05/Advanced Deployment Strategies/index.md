---
title: "Advanced Deployment Strategies"
description: "Ship zero-downtime AI updates using blue-green cutovers, canary releases, progressive delivery controllers, and automated traffic splitting."
weight: 20
toc: true
---

## The Big Picture First

The previous page showed how a whole ML platform fits together. This page zooms in on one of the riskiest moments in any platform's life: **releasing a new version**.

Every release is a small gamble. The new model passed its tests, but will it behave well on **real** traffic? Will latency hold up? Will users actually like the new recommendations?

The naive approach is to stop the old version, start the new one, and hope. If the new one is broken, **every user** is affected, and getting back to the old version is slow.

Advanced deployment strategies replace "hope" with **controlled risk**. A helpful analogy is a restaurant changing its menu. A risky restaurant swaps the whole menu overnight. A careful one tries the new dish with the staff first (shadow testing), then offers it to a few tables (canary), watches the reactions, and keeps the old dish ready in case it flops (rollback).

| Strategy | Core idea | Covered in |
|---|---|---|
| **Blue-green** | Two environments; switch all traffic at once, switch back instantly | Section 1 |
| **Canary** | Send a small, growing percentage of traffic to the new version | Section 2 |
| **Progressive delivery** | Automate the gradual rollout, with metric-based gates | Section 3 |
| **Traffic splitting** | The mechanics of "X% here, Y% there" | Section 4 |
| **Feature flags** | Turn behavior on or off without redeploying | Section 5 |
| **A/B testing** | Prove which model is better for real outcomes | Section 6 |
| **Shadow deployment** | Test on real traffic with zero user impact | Section 7 |
| **Automated rollback** | Undo bad releases in seconds, automatically | Section 8 |

The rest of the page covers what makes these work in practice: zero-downtime design, scaling, load testing, chaos engineering, and deployment observability.

---

## 1. Blue-Green Deployment Strategy

**Blue-green deployment** keeps **two identical production environments**, called **Blue** and **Green**. At any time, one is live and the other is idle (or standing by).

```text
Step 1: Blue is live           Users ──► [BLUE v1]     [GREEN idle]
Step 2: Deploy v2 to Green     Users ──► [BLUE v1]     [GREEN v2] ← test it privately
Step 3: Switch traffic         Users ──────────────────► [GREEN v2]   [BLUE v1 still warm]
Step 4: Problem? Switch back   Users ──► [BLUE v1]     (back to v1 in seconds)
```

How it works:

1. **Blue** serves all traffic with the current version (v1).
2. Deploy the new version (v2) to **Green**. No users reach it yet.
3. **Test Green thoroughly**: smoke tests, API checks, confirm the model loads and produces sensible predictions. There's no risk, because no real users are on it.
4. When Green looks healthy, **switch the load balancer** (or DNS, or Kubernetes Service) so all traffic goes to Green. The switch itself is near-instant.
5. **If something goes wrong**, switch back to Blue. It's still running, still has v1 loaded, and is ready immediately.
6. Once Green has been stable for a while, Blue becomes the standby for the **next** release.

**Why it suits ML:** a model can pass every offline test and still behave strangely on real-world inputs you didn't anticipate. Blue-green gives you an **instant escape hatch**.

**The trade-offs:**

- **Cost:** you run (roughly) double the infrastructure during releases. For GPU-based model serving, that can be expensive.
- **All-or-nothing:** the switch moves **100%** of users at once. If there's a subtle problem, everyone sees it until you switch back. Canary deployment addresses this.
- **Shared state:** if both versions use the same database, schema changes need care (see the expand-contract pattern in Section 9).

---

## 2. Canary Deployment Strategy

Blue-green is binary: 0% or 100%. **Canary deployment** is **gradual**: a small slice of real users gets the new version first.

The name comes from coal mining. Miners took a canary underground. If toxic gas built up, the canary showed signs first, giving the miners time to get out. In software, the "canary" is a small group of users who get the new version first. If something's wrong, only they are affected, while you catch the problem.

A typical canary rollout:

```text
v2 traffic:  1%  ──►  5%  ──►  20%  ──►  50%  ──►  100%
             │        │        │         │
           watch    watch    watch     watch     (e.g. 30 minutes at each step)
             └──── any problem at any step? ──► send v2 back to 0% and investigate
```

At each step, watch:

| Type of metric | Examples |
|---|---|
| **Technical** | Error rate, latency (p95/p99), CPU/GPU use |
| **Model** | Prediction distribution, confidence scores, null or invalid outputs |
| **Business** | Conversion rate, click-through rate, support tickets |

If anything looks wrong, you **drain v2 back to 0%**. Only the users in the canary slice were ever exposed (1%, or 5%, or whatever step you'd reached), and you now have real production data to debug with.

**Why canary often beats blue-green for ML:** staging can never perfectly copy real traffic, real user behavior, or real edge cases. Canary validates on **reality**, step by step. And business metrics like "are people still completing purchases?" can **only** be measured with real users.

**Canary targeting:** instead of a random slice, you can choose **who** goes first:

- internal employees,
- beta testers who opted in,
- one region or market,
- or low-risk user segments.

(Section 4 shows how this traffic splitting actually works.)

---

## 3. Progressive Delivery Concepts

**Progressive delivery** is the broader approach that combines canary releases, traffic splitting, and feature flags into one idea: **release changes gradually, and let metrics decide whether to continue.**

The key insight is that **deploy** and **release** are different things:

| | Meaning |
|---|---|
| **Deploy** | Get the new code or model running on servers |
| **Release** | Actually expose it to users |

With progressive delivery, you can **deploy** to production without **releasing** to anyone, then release to 1%, then 10%, then particular segments, then everyone.

What makes it different from "doing canaries carefully by hand" is **automation**. Tools like **Argo Rollouts** (which pairs naturally with Argo CD from Week 4) and **Flagger** watch your metrics during a rollout and decide automatically:

```yaml
# Simplified Argo Rollouts canary strategy
strategy:
  canary:
    steps:
      - setWeight: 5
      - pause: {duration: 10m}
      - setWeight: 25
      - pause: {duration: 10m}
      - setWeight: 50
      - pause: {duration: 10m}
    analysis:
      templates:
        - templateName: error-rate-and-latency
      # e.g. abort and roll back if error rate > 0.5% or p99 latency > 200ms
```

If the analysis fails at any step, the rollout **halts and rolls back automatically**, with no human needed.

**Why this matters for ML:** model behavior is **statistical**. A new model might shift outputs slightly in ways that only show up across thousands of requests. Progressive delivery gives you the **time and traffic volume** to spot those differences safely.

---

## 4. Traffic Splitting Techniques

**Traffic splitting** is the mechanism behind canaries and A/B tests: "send X% of requests to version A and Y% to version B." There are several ways to decide **which** requests go where:

| Technique | How it works | Best for |
|---|---|---|
| **Random** | Each request is randomly assigned (e.g. 90/10) | Stateless APIs where consistency per user doesn't matter |
| **Sticky (user-based)** | Each **user** is consistently assigned, e.g. by hashing their user ID | User-facing features, A/B tests |
| **Header-based** | Route by a request header, e.g. `X-Beta-User: true` | Internal testing and QA |
| **Geography-based** | Route by region | Regional rollouts |
| **Weighted load balancing** | Backend pools get weights (90 vs. 10) | Simple infrastructure-level splits |

**Why sticky splitting matters:** with random splitting, the same user might get v1 for one request and v2 for the next. They might see different recommendations each time they refresh. Hashing the user ID keeps each user on one version:

```python
import hashlib

def assign_version(user_id: str, canary_percent: int) -> str:
    bucket = int(hashlib.sha256(user_id.encode()).hexdigest(), 16) % 100
    return "v2" if bucket < canary_percent else "v1"

assign_version("user-12345", 10)   # always the same answer for this user
```

**Geography-based example:** roll out first to a smaller market in an early time zone. If there's a problem, a smaller group is affected, and you can fix it before larger markets wake up.

**In Kubernetes**, traffic splitting is usually done with:

- **service mesh rules** (for example, an Istio `VirtualService` with weights),
- **Ingress or Gateway API** weight settings,
- or progressive delivery tools like **Argo Rollouts**, which configure these for you.

---

## 5. Feature Flags for ML Systems

A **feature flag** (or feature toggle) is a switch in your code that turns behavior **on or off without deploying new code**, like a light switch you can flip remotely.

```python
if flags.is_enabled("new-recommendation-model", user=current_user):
    model = models["recs-v2"]
else:
    model = models["recs-v1"]
```

The flag is controlled from a dashboard or configuration service. To "release" the new model, you just flip the flag, with no code change and no deployment.

For ML systems, flags are used in several ways:

| Use | What it does |
|---|---|
| **Model selection** | Choose which model serves which users, from a dashboard |
| **Gradual rollout** | 1% today, 5% tomorrow, 20% next week, handled by the flag system |
| **Kill switch** | One click sends 100% of users back to the old model, faster than any rollback, because nothing is redeployed |
| **User targeting** | Employees first, then beta testers, then everyone |
| **Experiments** | Enrolling a user in a flag also records them in an experiment, giving clean A/B test data |

**Infrastructure-level vs. application-level:** canary traffic splitting (Section 4) happens in the **network**: which server gets the request. Feature flags happen **inside the application**: which code path runs. Many teams use both.

Popular tools include **LaunchDarkly**, **Unleash**, **Flagsmith**, and the open standard **OpenFeature**. A simple Redis-backed flag store also works for small teams.

**One warning:** old flags pile up and make code confusing. Remove a flag once its rollout is finished.

---

## 6. Model A/B Testing Strategy

**A/B testing** answers the most important question: **is the new model actually better for real users?** Not better on a test dataset, but better at producing real outcomes.

**Why offline metrics aren't enough.** Say model v2 has 3% higher accuracy than v1 on your held-out test data. Will users be better served? Not necessarily:

- the improvement might be on rare cases that hardly matter,
- v2 might be slightly **worse** on the cases that matter most to your business,
- accuracy on historical data doesn't always translate into better real-world results.

**How an A/B test works:**

```text
Users split randomly (and stickily, Section 4):
  Group A (control)   → model v1
  Group B (treatment) → model v2

Run for days or weeks → compare BUSINESS outcomes:
  purchases, churn, support tickets, user ratings
```

**Measure business metrics, not just model metrics.** The question isn't "which model has higher precision?" It's "which model leads to more completed purchases, fewer cancellations, or happier users?"

**Statistical significance.** With small groups, random noise can easily look like a real difference. Statistical tests tell you how likely a difference this large would be **if the two models were actually equally good**. That probability is the **p-value**. The common convention is to treat **p < 0.05** (less than a 5% chance of seeing this difference from noise alone) as significant. Decide your sample size and test duration **before** you start, and don't stop early just because the numbers look good on day 2.

**Common traps:**

| Trap | What happens | How to avoid it |
|---|---|---|
| **Novelty effect** | Users engage more with anything new, just because it's new | Run long enough for the novelty to wear off |
| **Hidden segments** | v2 is better for new users but worse for loyal ones; the average hides it | Analyze results by segment |
| **Inconsistent assignment** | Users switch between versions | Sticky assignment by user ID |
| **Network effects** | One user's experience affects another's (e.g. marketplaces, social feeds) | Special designs, such as splitting by region instead of by user |

---

## 7. Shadow Deployment

**Shadow deployment** (also called dark launching or traffic mirroring) is one of the most underused, and most powerful, ways to validate a model before it ever affects a user.

**How it works:** the new model receives a **copy** of real production traffic, but its answers are **thrown away**. Users only ever see the production model's response.

```text
                    ┌──► Production model (v1) ──► response to user ✅
User request ──────►┤
                    └──► Shadow model (v2) ──► prediction logged, never returned
                          (copy sent asynchronously)
```

**What's the point?** You collect v2's predictions on **real** production data, and compare:

- **How often do v1 and v2 disagree?** And on which kinds of input?
- **When they disagree, which was right?** Check against the real outcome once it's known, for example whether a flagged transaction turned out to be fraud.
- **What is v2's latency** on real traffic?
- **Does v2 crash** on strange real-world inputs your tests never included: unusual characters, extreme lengths, missing fields?

All with **zero risk to users**. If the shadow model crashes on some input, nobody notices, because v1 handled that request.

**What you need to build it:**

- **Traffic mirroring** at the gateway or service mesh (Istio supports this).
- **Storage** for shadow predictions.
- **Comparison tooling** to analyze v1 vs. v2 at scale.
- **Strict isolation:** the shadow copy must be fully **asynchronous**, so it never slows down the real response.

**One caution:** if the model triggers **side effects** (sending emails, charging cards, writing to databases), make sure the shadow version **can't**. It should only predict and log.

A typical sequence is: **shadow for a few days → canary → full rollout**.

---

## 8. Automated Rollback Mechanisms

Deployments will sometimes go wrong. What matters is **how fast you notice and recover**.

**Manual rollback** looks like: someone gets paged, wakes up, logs in, works out what happened, and runs rollback commands. That can easily take 15–30 minutes, and users suffer the whole time. **Automated rollback** cuts this to seconds or a few minutes.

It has three parts:

**1. Collect the right metrics**, continuously during and after a deployment:

| Category | Examples |
|---|---|
| Technical | Error rate, latency p50/p95/p99 |
| Business | Conversions, sign-ups (if available in near real time) |
| ML-specific | Confidence distribution, output distribution, rate of null or invalid predictions |

ML-specific signals catch problems technical metrics miss. For example: a model that used to output scores centered around 0.5 suddenly centers around 0.8, or average confidence drops sharply. No errors are thrown, but something is clearly wrong.

**2. Define thresholds**, which describe what "bad" looks like:

```text
Roll back if, during the rollout:
  error rate          > 1%
  p99 latency         > 500 ms
  null prediction rate > 0.1%
```

Calibrate them carefully. **Too tight**, and normal noise triggers false rollbacks. **Too loose**, and real problems slip through. Base them on what's normal for **your** service (your SLOs from Week 1 are a good starting point).

**3. Execute automatically.** Tools like **Argo Rollouts**, **Flagger**, and **Spinnaker** can, when a threshold is crossed:

- halt the rollout,
- move traffic back to the last stable version,
- alert the team, with the metrics that triggered it.

A useful way to think about it: **monitoring without automatic action is incomplete.** A deployment without automated rollback is like a car with a warning light but no brakes. Automated rollback **closes the loop**.

---

## 9. Zero-Downtime Deployment Design

**Zero-downtime deployment** means users see **no errors, no interruptions, and no slowdown** during a release. Not "a little downtime at 2am," but literally none. It takes design at several levels.

**Application level: be stateless.** If a server stores user session data in its own memory, replacing that server loses the data. **Stateless** services keep state elsewhere (a database, Redis), so any instance can be replaced without anyone noticing.

**Load balancer level: connection draining.** When removing an old instance:

1. Stop sending it **new** requests.
2. Let its **in-flight** requests finish.
3. Only then shut it down.

No request is dropped halfway through.

**Kubernetes level: rolling updates.** By default, Kubernetes replaces pods gradually:

```text
Start:   [v1] [v1] [v1] [v1]
Step 1:  [v1] [v1] [v1] [v1] [v2 starting...]
Step 2:  [v1] [v1] [v1] [v2 ready ✅]        ← old pod removed only after new one is ready
...
End:     [v2] [v2] [v2] [v2]
```

Three Kubernetes features make this safe (Week 1):

- **Readiness probes:** no traffic goes to a pod until it reports it's ready.
- **PodDisruptionBudgets:** keep a minimum number of pods running while nodes are being upgraded or drained.
- **Graceful termination:** a shutdown period lets pods finish their work (connection draining).

**Data level: the expand-contract pattern.** Database changes are a classic cause of downtime. If new code needs a new column that old code doesn't know about, you can't switch everything at the same instant. Instead, change the schema in safe steps:

| Step | Change | Safe because… |
|---|---|---|
| 1. **Expand** | Add the new column as **optional** | Old code ignores it |
| 2. **Deploy new code** | It writes and reads the new column | Old and new versions both work during the rollout |
| 3. **Backfill** | Fill the new column for existing rows | Done in the background |
| 4. **Contract** | Make the column required, and remove old columns and code | Nothing old depends on them any more |

**ML level: warm models.** Large models can take seconds or minutes to load. So:

- **Load the model before accepting traffic.** The readiness probe should only pass once the model is loaded.
- **Pre-warm it:** send a few test requests first, so caches and GPU kernels are initialized and the first real user doesn't get a slow response.

---

## 10. Scaling Strategies (Horizontal & Vertical)

**Scaling** means increasing capacity to handle more load. There are two basic approaches:

| | **Vertical scaling (scale up)** | **Horizontal scaling (scale out)** |
|---|---|---|
| **Idea** | A **bigger** machine | **More** machines |
| **Example** | 8 CPUs / 32 GB → 32 CPUs / 128 GB; or a bigger GPU | 1 model server → 5 behind a load balancer |
| **Pros** | Simple, with no architecture change | Nearly limitless; failure of one instance isn't fatal |
| **Cons** | Hard ceiling (the biggest machine available); one machine is a single point of failure; resizing often needs a restart | The app must be **stateless**; more moving parts |

Vertical scaling is useful for a quick fix, or for workloads that genuinely need one large machine. But for serving, **horizontal scaling is the cloud-native default**: it keeps growing, and redundancy gives you fault tolerance for free.

**Autoscaling** automates horizontal scaling. In Kubernetes, the **Horizontal Pod Autoscaler (HPA)** adds and removes replicas based on metrics:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: model-server
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: model-server}
  minReplicas: 2
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 70}
```

For ML, CPU is often the wrong signal. GPU-based servers are better scaled on **GPU utilization**, **request queue depth**, or **requests per second**, using custom metrics (tools like **KEDA** make this easier). Also remember that **new GPU nodes and large models take time to start**, so scale up early, and keep a minimum number of warm replicas.

**Training vs. inference scale differently:**

- **Training** often scales **up** (one machine with 8 GPUs that talk to each other very quickly), or across a cluster with distributed training frameworks (Week 13).
- **Inference** almost always scales **out**: many independent replicas, each serving requests.

---

## 11. Load Testing Concepts

Before real users arrive, you need to know how your system behaves under pressure. **Load testing** means generating artificial traffic at controlled levels and watching what happens.

There are four types, each answering a different question:

| Test | Question | How |
|---|---|---|
| **Load test** | Does it handle **normal** traffic? | Simulate expected load (e.g. 500 requests/second), and check latency and errors |
| **Stress test** | **Where does it break**, and what breaks first? | Keep increasing (500 → 1,000 → 2,000 → 5,000 rps) until something fails |
| **Spike test** | What happens with a **sudden surge**? | Jump from 100 to 10,000 rps in seconds; does autoscaling react fast enough? |
| **Soak test** | Do problems appear **over time**? | Moderate load (e.g. 60%) for many hours, to reveal memory leaks and exhausted connection pools |

```text
Load       Stress            Spike              Soak
 ───       ╱‾‾‾ (break!)     __│‾‾│__           ─────────────────
           ╱                                     (hours or days)
```

**ML adds extra considerations:**

- **Performance can change suddenly.** A GPU might handle batch size 32 comfortably and then run out of memory at 33.
- **Input size matters.** A 50-word input and a 5,000-word input take very different amounts of time. For LLMs, output length matters too.
- **Use realistic inputs.** Testing with one tiny repeated request gives dangerously optimistic results.

Popular tools: **k6**, **Locust** (Python), **JMeter**, and **Gatling**. You write a script that behaves like real users, with realistic payloads and pacing, and the tool runs thousands of virtual users at once.

```python
# locustfile.py: simulated users calling a prediction endpoint
from locust import HttpUser, task, between

class PredictionUser(HttpUser):
    wait_time = between(0.5, 2)   # think time between requests

    @task
    def predict(self):
        self.client.post("/v1/predict", json={"text": "Order arrived late and damaged."})
```

---

## 12. Chaos Engineering Basics

Load testing asks "how does the system cope with **lots of traffic**?" **Chaos engineering** asks "how does it cope when **things break**?" It answers by **breaking things on purpose**, in a controlled way.

That sounds reckless, but it's a mature reliability practice, made famous by **Netflix's Chaos Monkey**, which randomly shuts down production servers. The logic: failures **will** happen. You can discover how your system reacts during a real crisis at 3am, or during a planned experiment while your team is watching and ready.

**The method** is like a science experiment:

1. **Hypothesis:** "If the feature store goes down, the prediction service will fall back to cached features, and the error rate will rise by less than 1%."
2. **Experiment:** make the feature store unavailable, carefully, with a way to stop immediately.
3. **Observe:** was the hypothesis right?
4. **Fix** whatever didn't behave as expected.

Common experiments for ML systems:

| Experiment | Question it answers |
|---|---|
| **Kill a model-serving pod** | Does Kubernetes replace it? Do users see errors in the meantime? |
| **Add 100 ms latency** to feature store calls | Do timeouts and fallbacks work, or does p99 latency explode? |
| **Make the model registry unavailable** | Do servers keep serving already-loaded models, or crash checking for updates? |
| **Fill the disk** on a training node | Does training fail cleanly, or leave a corrupted model in the registry? |
| **Send malformed inputs** | Validation error, crash, or, worst of all, a confident wrong prediction? |

**Start small:** run experiments in **staging** first, limit the **blast radius** (one pod, one zone, a small share of traffic), and move to production only as confidence grows. Tools such as **Chaos Mesh**, **LitmusChaos**, and **AWS Fault Injection Service** help run experiments safely.

The biggest value is **honesty**. Teams often discover that their "fault-tolerant" system is fragile in ways nobody considered. Far better to learn that in an experiment than in an outage.

---

## 13. Deployment Observability

You can't manage what you can't see. **Observability** is your ability to understand what's happening inside a system from the outside, especially when something goes wrong. You learned the foundations in Week 1. Here's how they apply to deployments, plus the extra layer ML needs.

**The three classic pillars, plus one for ML:**

| Pillar | What it is | Answers | Common tools |
|---|---|---|---|
| **Metrics** | Numbers measured over time | "How much? How fast?" (error rate, latency, replicas) | Prometheus, Grafana |
| **Logs** | Detailed records of events | "What exactly happened?" (which requests failed, and why) | Loki, ELK stack, Datadog |
| **Traces** | One request's journey across services, with timings | "Where is the time going?" | OpenTelemetry, Jaeger, Tempo |
| **ML monitoring** | Statistical behavior of the model | "Is the model still behaving well?" | Evidently, Arize, WhyLabs |

**ML monitoring** covers what general tools don't:

- **Prediction confidence:** is the model suddenly less sure of itself?
- **Data drift:** are incoming features different from the training data? (Week 3)
- **Concept drift:** even if inputs look the same, has the **relationship** between inputs and outcomes changed? For example, fraudsters changing tactics.
- **Model business metrics:** click-through rate for recommendations; false positive rate for fraud detection.

**Alerting** turns signals into action. Define what "wrong" looks like (error rate > 1%, p99 > 300 ms, drift score > 0.3), and page someone when it happens. A good alert includes **context**: which service, which metric, the current value vs. the threshold, and a link to the dashboard. Tools like **Alertmanager** and **PagerDuty** route alerts to the right people.

**Dashboards** give the at-a-glance view. A good deployment dashboard shows traffic, latency, errors, model metrics, resource use, active alerts, and, very importantly, **deployment markers on the timeline**:

```text
Error rate
  2% │                    ╭──╮
  1% │                   ╭╯  ╰╮
  0% │───────────────────┘    └─────
     └──────────────────┬───────────
                        ▲ deploy v2.18 (14:02)
```

That marker answers the first question in almost every incident: **"Did something change right before this started?"**

**The goal:** when someone is paged at 3am, they should get from "something is wrong" to "I know what's wrong and what to do" in **minutes, not hours**. Every investment in observability pays off as a lower **mean time to recovery (MTTR)**.

---

## Putting It All Together

| Strategy | Best for | Main cost |
|---|---|---|
| **Blue-green** | Instant switch and instant rollback | Double infrastructure; all users switch at once |
| **Canary** | Validating on real traffic, step by step | Needs good metrics and traffic splitting |
| **Progressive delivery** | Automating canaries with metric gates | Tooling setup (Argo Rollouts, Flagger) |
| **Feature flags** | Releasing without deploying; kill switches | Old flags pile up, so clean them up |
| **A/B testing** | Proving which model is better for the business | Takes time and enough traffic |
| **Shadow** | Zero-risk testing on real traffic | Extra compute; comparison tooling |
| **Automated rollback** | Recovering in seconds | Careful threshold tuning |

| Foundation | Key idea |
|---|---|
| **Zero downtime** | Stateless apps, connection draining, readiness probes, expand-contract, warm models |
| **Scaling** | Scale out for serving; autoscale on the right metric |
| **Load testing** | Load, stress, spike, and soak, with realistic inputs |
| **Chaos engineering** | Break things on purpose, carefully, to find weaknesses |
| **Observability** | Metrics, logs, traces, plus ML monitoring, and deployment markers |

A safe release often combines several of these: **shadow → canary with automated analysis → full rollout**, with a **feature flag kill switch** and **automated rollback** as safety nets.

The key idea: **good deployment strategy is risk management.** The goal isn't to prevent every failure. It's to make failures **small, quickly detected, and quickly reversed**.

Next, in **Security & Governance**, we'll look at protecting the platform itself: secure pipelines, hardened containers and clusters, secrets, policy as code, supply chain security, and Zero Trust.
