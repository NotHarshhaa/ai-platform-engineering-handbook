---
title: "Machine Learning System Design"
description: "Design production machine learning systems step by step, with worked designs for recommendations, fraud detection, and demand forecasting."
weight: 173
toc: true
---

## The Big Picture First

The first two pages this week were mostly about systems built on **large language models**. But much of the ML that earns companies money today is quieter: ranking a feed, stopping fraud, forecasting stock. This page applies the same design thinking to those systems.

A helpful analogy: training a model is like designing an engine. An **ML system** is the whole car: fuel supply, dashboard, brakes, and a service schedule. Interviewers, and users, care about the car.

We'll learn one method, then use it on three designs:

| Design | What makes it hard |
|---|---|
| **Recommendations** | Millions of items, and an answer in under 200 ms |
| **Fraud detection** | Rare events, an opponent who adapts, and answers that arrive late |
| **Demand forecasting** | Thousands of series, and nobody trusts a single number |

Then we'll look at how mature a team's MLOps should be. The building blocks come from Week 2 (Applied Machine Learning) and Week 3 (MLOps).

---

## 1. The Method

| Step | Questions |
|---|---|
| **1. Goal** | What decision changes? Which business number should move? |
| **2. ML problem** | What do we predict, for whom, and when? What's the baseline? |
| **3. Data and labels** | Where do correct answers come from? How late do they arrive? |
| **4. Features** | What's known at prediction time? How fresh must it be? |
| **5. Model** | What's the simplest option that could work? |
| **6. Evaluation** | Offline measure, then an online test |
| **7. Serving** | Batch or live? Speed, cost, and fallback |
| **8. Monitoring** | Drift, quality, retraining, rollback |

In interviews, many candidates jump straight to step 5. Strong ones spend real time on steps 1 to 3, because that's where projects usually succeed or fail.

### Two kinds of metric

| | Offline | Online |
|---|---|---|
| **Measured on** | Past data | Real users |
| **Examples** | Average precision, NDCG, error | Sales, fraud losses, waste |
| **Purpose** | Is it worth testing? | Is it really better? |

They can disagree. A recommender with a better offline score can still lose sales. So the **online test decides**, and offline results choose what to test. Add **guardrail metrics** too: things that must not get worse, such as speed or complaints.

### The method in action: five minutes at the whiteboard

The interviewer says: "Design a system that decides which push notification to send." Here's how a strong start sounds:

> "Before models, what decision are we changing? Today everyone gets the same message at 6 pm, right? And what's the goal: opened messages, or customers who stay? I'd choose people who are still active after 30 days, because you can raise open rates by shouting, and lose the customer."
>
> "So for each user and each possible message, I predict the chance of a useful visit within 24 hours. The simplest baseline is to send the most popular message of the week."
>
> "Labels: we know within a day whether they came. But there's a trap. People who switched off notifications disappear from our data, so I'd track that as a guardrail: **turned off notifications per 1,000 sent**."

Nobody has mentioned an algorithm yet. But the interviewer already knows three things: this person connects ML to the business, has a baseline, and looks for traps in the data.

If you have 45 minutes, a good split is about 10 for the goal, the prediction, and the labels, 15 for the overall picture, 15 for going deep in one or two places, and 5 for monitoring and questions. And draw early. A picture with five boxes guides the conversation better than any long explanation.

---

## 2. Batch or Live Predictions?

| Style | How | Use when |
|---|---|---|
| **Batch** | Calculate overnight, and store the results | Inputs change slowly, and you know who'll ask |
| **Live** | Calculate on request | Inputs are only known now, such as this payment |
| **Hybrid** | Heavy part overnight, light part live | Recommendations |

A quick calculation helps you choose:

```python
def batch_hours(users, per_second_per_worker, workers):
    return users / (per_second_per_worker * workers) / 3600

def workers_needed(requests_per_second, seconds_each, target_load=0.7):
    import math
    return math.ceil(requests_per_second * seconds_each / target_load)

print(f"{batch_hours(10_000_000, 500, 4):.1f} hours")    # 1.4 hours: easily done overnight
print(workers_needed(2_000, 0.020), "workers")           # 58 workers, always running
```

If only 10% of those users visit on a given day, batch does ten times more work than needed, but it's simple, and a crash at noon affects nobody. **Start with batch** unless the problem says otherwise.

### Where does 58 come from?

Walk through the second function slowly, because interviewers love this sum. 2,000 requests arrive each second, and each one keeps a worker busy for 0.020 seconds. So the work that arrives every second is 2,000 × 0.020 = **40 seconds of work**. You need at least 40 workers just to keep up.

But 40 workers would be 100% busy, and then the smallest wave creates a queue that never shrinks. So plan for 70% load: 40 ÷ 0.7 ≈ 57.1, which means **58**. This is called Little's law, and it works for supermarket checkouts as well.

### A budget for 100 ms

"Within 100 ms" isn't one number. It's a sum, and each part needs its share:

| Part | Budget |
|---|---|
| Network to us and back | 20 ms |
| Read features from the online store | 15 ms |
| Run the model | 10 ms |
| Rules and logging | 5 ms |
| **Left as reserve** | **50 ms** |

Why such a large reserve? Because you promise the speed of the **slow** requests, not of the average one. If a feature takes 15 ms on average but 60 ms once in a hundred times, that one customer in a hundred is still waiting. Set a time limit for each part, and decide in advance what to do when it runs out. For a missing feature, for example, use a default value.

---

## 3. Design 1: Recommendations

**Task:** show 20 products on the home page of a shop with 5 million products and 10 million users.

**Goal:** more purchases per visit. **Guardrails:** page speed and the return rate.

Scoring 5 million products for each visit would be far too slow. So use a **funnel**:

```text
5,000,000 products
     │  1. CANDIDATES    fast vector search, recently viewed, popular      ~20 ms
     ▼
    500
     │  2. RANKING       a careful model with many features               ~50 ms
     ▼
    100
     │  3. RULES         in stock? variety? already bought?                ~5 ms
     ▼
     20 shown
```

**Candidates** usually come from a **two-tower model**: one network turns a user into a vector, and another turns a product into one. They're trained so that users land near the products they like. Product vectors are calculated in advance and stored in a vector index (Week 7).

**Ranking** predicts the chance of a purchase using more detail: price compared with the user's usual spending, time of day, the current session.

| Decision | Choice and reason |
|---|---|
| **Label** | A purchase is the goal but rare; clicks are common but noisy. Combine them, with purchases counting for more |
| **New users** | Popular items for their country |
| **New products** | Use content (text and image embeddings), and guarantee some exposure |
| **Offline measure** | Recall@500 for candidates, NDCG@20 for ranking |
| **Online test** | An A/B test, split by **user** |
| **If ranking fails** | Show the popular list. Never an empty page |

**Two traps:**

- **Position bias.** Items at the top are clicked *because* they're at the top. Record the position, and account for it in training.
- **The feedback loop.** The model only learns about what it showed. Keep a small share of traffic for exploring.

**NDCG** sounds scary, but it just means: good items should be near the top.

```python
from math import log2

def ndcg(relevance):
    """relevance = how good each item was, in the order we showed them."""
    def dcg(values):
        return sum(v / log2(position + 2) for position, v in enumerate(values))
    ideal = dcg(sorted(relevance, reverse=True))
    return dcg(relevance) / ideal if ideal else 0.0

print(round(ndcg([3, 2, 0, 1]), 2))   # 0.99: the best items are first
print(round(ndcg([0, 1, 2, 3]), 2))   # 0.61: the best items are last
```

### One visit, followed through the funnel

Asha opens the shop app. She looked at running shoes yesterday.

1. **Candidates (20 ms).** The vector search brings 300 products near her taste. Another 100 come from "similar to what she viewed", and 100 from "popular in India today". Several simple sources are better than one clever source, because each one covers what the others miss.
2. **Ranking (50 ms).** For each of the 500, the model predicts the chance of a purchase. A pair of shoes in her usual price range gets 4%. A luxury pair gets 0.3%.
3. **Rules (5 ms).** Two are sold out. Eleven of the best twenty are blue running shoes, so the variety rule keeps three and lets other things in.
4. **Logging.** We store what was shown, **in which position**, and which model chose it. That's tomorrow's training data. Forget the position today, and you can't correct for it next month.

### How long should the A/B test run?

Say 3% of visitors buy, and you hope for 3.15%, a 5% improvement. To see such a small difference reliably, you need about 200,000 visitors **in each group**. With a million visitors a day, that's quick, but run it for at least one or two full weeks anyway. People shop differently on Sundays, and a new design always gets extra clicks at first, just because it's new.

---

## 4. Design 2: Fraud Detection

**Task:** approve, review, or block a card payment, within 100 ms.

```text
payment ──► rules (known stolen card → block)
        ──► features ──► model ──► score ──► low: approve │ middle: review │ high: block
              ▲
              ├── online store: "payments in the last 10 minutes" (streaming)
              └── online store: "usual spending over 90 days" (daily batch)
```

| Topic | Design choice |
|---|---|
| **Labels** | A customer may report fraud **weeks** later. Only train on payments old enough to have an answer |
| **Blocked payments** | You never learn whether they were really fraud. Let a tiny, low-value random share through, if the rules allow it |
| **Model** | Gradient boosting: fast, strong on tables, and explainable |
| **Thresholds** | Chosen from the cost of each mistake (Week 2) |
| **Explanations** | Store the main reasons with each decision. Reviewers need them, and regulations may too |
| **If the model is down** | Fall back to rules. Decide with the business: approve small payments, review large ones |
| **Retraining** | Often, because fraudsters change tactics |

**Monitoring without labels.** Since answers come weeks later, watch early signs: a shift in the scores, in the features (drift, Week 3), or in the share sent to review. If reviews jump from 1% to 6% overnight, something changed: either the world or your pipeline.

**Releasing safely.** Run the new model in **shadow mode** first (Week 5). It scores real payments, but its answer isn't used. Compare the two, then switch over gradually.

### What's the system worth?

Put the costs next to each other, because this is the conversation you'll have with the business. Say there are 100,000 payments a day, 0.2% of them are fraud, and a fraud costs $120 on average:

```python
payments, fraud_rate, loss = 100_000, 0.002, 120
def daily_cost(caught, reviewed, review_cost=3.0, blocked_good=0, lost_margin=8.0):
    missed = payments * fraud_rate * (1 - caught) * loss
    return round(missed + reviewed * review_cost + blocked_good * lost_margin)

print("no system:   ", daily_cost(caught=0.0, reviewed=0))
print("rules only:  ", daily_cost(caught=0.40, reviewed=800, blocked_good=300))
print("model + rules:", daily_cost(caught=0.75, reviewed=1000, blocked_good=150))
# no system:    24000
# rules only:   19200
# model + rules: 10200
```

Two details are easy to miss. **Reviews cost money**, so sending more payments to people isn't free. And **blocked good customers** are a real loss. Many systems never measure it, because those customers don't complain. They just don't come back.

With a table like this, a strange question gets a simple answer: should we catch 80% instead of 75%? Only if it costs less than about $1,200 a day in extra reviews and blocked customers.

---

## 5. Design 3: Demand Forecasting

**Task:** predict daily sales for 3,000 products in 400 shops, to decide how much to order.

That's 1.2 million forecasts, needed **once a day**. So this is a batch system, with no live service at all:

```text
sales, prices, holidays, weather ──► features ──► one global model ──► forecast + range
                                                                          │
                                         order suggestion ◄── stock rules ┘
                                                │
                                         planner can adjust (and we record why)
```

| Topic | Design choice |
|---|---|
| **One model or a million?** | One **global** model over all products learns shared patterns, and helps new products |
| **Baseline** | The same day last week |
| **Testing** | Move forward through time, never a random split |
| **Output** | A **range**. Running out of milk and throwing it away have different costs |
| **Hidden problem** | If a product was **sold out**, sales were 0 but demand wasn't. Mark those days |
| **Known future events** | Promotions and holidays are planned, so use them |
| **If it fails** | Use yesterday's forecast, and alert |

**People matter here.** If planners don't trust the numbers, they'll ignore them. Show the main reasons, record changes, and report who was closer, the model or the planner. That builds trust faster than any accuracy score.

### From a forecast to an order

Suppose the model says: "Tomorrow you'll sell about 40 litres of milk, and nine times out of ten between 28 and 55." How many should the shop order? Not 40. Look at what each mistake costs:

- One litre **too few**: a lost profit of $0.30, and perhaps an unhappy customer.
- One litre **too many**: $0.70 thrown away.

Throwing away hurts more than twice as much, so order a bit **below** the middle. The rule is simple: aim for the level that demand stays under with probability 0.30 ÷ (0.30 + 0.70) = **30%**. That's perhaps 36 litres. For batteries, which don't spoil, the same sum tells you to order far **above** the middle.

This is why a single number isn't enough. The forecast describes the **world**, and the range plus the costs make the **decision**.

### Zero isn't always zero

Your data says: Tuesday, 0 umbrellas sold. Was nobody interested? It rained all day, and the last umbrella was sold at 9 in the morning. If you train on that zero, the model learns "umbrellas don't sell when it rains", orders fewer, runs out earlier, and sees even more zeros. The system has talked itself into being wrong. Mark the sold-out days, and leave them out, or estimate what would have been sold.

---

## 6. How Mature Should Your MLOps Be?

| Level | Looks like | Right for |
|---|---|---|
| **0. Manual** | A notebook, and a model file sent by hand | A proof of concept |
| **1. Repeatable** | Code in Git, tracked experiments, a registry, basic monitoring | The first model in production |
| **2. Automated training** | Pipelines retrain and validate by themselves | Several models, or a changing world |
| **3. Automated everything** | CI/CD for the pipelines, feature store, automatic rollback | Many teams and many models |

Jumping to level 3 for a single model is a classic mistake. You'd spend a year on tools. Ask instead: **what hurts right now?** If nobody knows which data trained the live model, fix that first. A feature store can wait until several models share features.

**When should a model be retrained?**

| Trigger | Good | Risk |
|---|---|---|
| **On a schedule** | Simple | Wasted work, or too late |
| **When quality drops** | Precise | Needs labels, which may be late |
| **When data drifts** | Early | Drift doesn't always hurt quality |

Begin with a schedule plus a quality check, and never promote a new model automatically unless it **beats the current one** on recent data and on important groups.

### One team, step by step

- **January, level 0.** A data scientist trains a churn model in a notebook and emails the file to a developer. In March it behaves strangely, and nobody can say which data it was trained on.
- **April, level 1.** The code goes into Git, each run is recorded in MLflow, and the model gets a version number. This takes two weeks, and "which data was it?" is now answered in a minute.
- **September, level 2.** There are four models now, and retraining them by hand eats one day a week. A pipeline does it each Sunday and sends a report.
- **Level 3?** With four models and five people: not yet, and maybe never.

Each step answered a pain they really felt. That's the pattern to copy. And in an interview, "I'd start at level 1 and here's what would make me move up" is a far better answer than a diagram with fifteen tools.

### The gate before a new model goes live

Before the Sunday pipeline may replace the live model, all of these must hold:

1. The data passed its checks, with no sudden drop in rows.
2. The new model beats the current one on the **latest** month.
3. It isn't clearly worse for any important group, such as new customers or a country.
4. It's fast enough, and the file loads in the real serving environment.
5. Going back takes one command, and somebody has tried it.

If one of them fails, keep the old model and send a message. An old model that works is never an emergency.

---

## 7. ML Meets LLMs

The two worlds increasingly work together:

| Pattern | Example |
|---|---|
| **LLM creates features** | Read support messages, and extract "mentions cancelling" for a churn model |
| **LLM creates labels** | Label 50,000 examples, check a sample by hand, then train a small, cheap model (distillation, Week 14) |
| **Classic model routes** | A tiny classifier decides which LLM gets the question |
| **LLM explains** | Turn a forecast and its reasons into a short note for planners |

For 2,000 predictions a second on table data, a boosted tree costs a tiny fraction of an LLM, answers in milliseconds, and is usually **more** accurate. Saying so in an interview shows good judgment.

---

## 8. Design Review Checklist

- [ ] What's the baseline, and how much better must we be?
- [ ] Was every feature really known at prediction time?
- [ ] How late do the labels arrive?
- [ ] Do training and production calculate features with the same code?
- [ ] Are results checked for each important group, not only on average?
- [ ] What do users see if the model is down?
- [ ] How would we notice if it became slowly worse?
- [ ] How do we go back, and how long does it take?
- [ ] Does our system influence its own future training data?

### Practice

Take 30 minutes for each:

1. **Estimated delivery time** for a food app. *Which mistake is worse, too early or too late?*
2. **Which customers will leave?** *What will the company do with the list? Does that change what you predict?*
3. **Finding faulty parts** from factory photos, with only 200 pictures of faults. *Where does the model run if the factory's internet is slow?*

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Method** | Goal, problem, labels, features, model, evaluation, serving, monitoring |
| **Offline vs online** | Offline chooses what to test; online decides |
| **Batch first** | Simple and robust, unless the input is only known live |
| **Recommendations** | A funnel: find candidates, rank, apply rules |
| **Fraud** | Late labels, costs of mistakes, and a safe fallback |
| **Forecasting** | Global model, ranges, and people who trust it |
| **Maturity** | Fix what hurts now, instead of building everything |

The key idea: **most of an ML system isn't the model.** Labels, features, fallbacks, and feedback loops decide whether it works in real life.

Next come three pages for specific roles: **AI DevOps Engineer Interview Guide**, **ML & MLOps Engineer Interview Guide**, and **Agentic AI Engineer Interview Guide**. Read the one that fits your goal, or all three.
