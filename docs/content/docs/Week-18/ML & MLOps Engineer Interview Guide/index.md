---
title: "ML & MLOps Engineer Interview Guide"
description: "Prepare for ML and MLOps Engineer interviews with questions on ML basics, coding, pipelines, drift, production scenarios, and a portfolio project."
weight: 175
toc: true
---

## The Big Picture First

These two roles work side by side, and in small companies they're often one person:

| | ML Engineer | MLOps Engineer |
|---|---|---|
| **Main question** | Does the model solve the problem? | Can we run it reliably, again and again? |
| **Daily work** | Features, training, evaluation | Pipelines, registry, deployment, monitoring |
| **Interviews focus on** | ML basics, coding, ML system design | Pipelines, Kubernetes, CI/CD, failures |

A helpful analogy is a **car company**. The ML engineer designs the engine. The MLOps engineer builds the factory that produces it, the quality checks, and the recall process.

Read both halves of this page. An ML engineer who understands deployment, or an MLOps engineer who understands leakage, stands out immediately.

> **How to use this page:** cover the answer, say yours aloud, then compare. For LLM topics, use **Interview Preparation & Capstone**, the last page this week.

> **Applying as an "AI/ML Engineer"?** That title usually means this page **plus** LLMs. Prepare the ML half here, then RAG, fine-tuning, and evals in **Interview Preparation & Capstone**.

---

## 1. Topic Map

| Topic | Study it in |
|---|---|
| Python, SQL, statistics, algorithms | Week 2 |
| Framing, imbalance, tuning, thresholds | Week 2: Applied Machine Learning |
| Clustering, PCA, anomaly detection | Week 2: Unsupervised Learning & Anomaly Detection |
| Neural networks | Week 2: Deep Learning with PyTorch |
| Text classification, NER, BERT | Week 2: Natural Language Processing (NLP) |
| Experiment tracking, registry, versioning | Week 3: ML Lifecycle & Experiment Tracking |
| Serving and CI/CD for ML | Week 3 |
| Pipelines, Airflow, Spark, Kafka | Week 3: Data Engineering & Orchestration for ML |
| Drift, feature stores, explainability | Week 3: Data Validation & Monitoring |
| Canary, shadow, A/B tests | Week 5 |
| Distributed training, KServe, Kubeflow | Week 13 |
| Fine-tuning, LoRA, distillation | Week 14 |
| ML design questions | Week 18: Machine Learning System Design |

---

## 2. Machine Learning Basics

**"Explain the bias–variance trade-off."**
A model that's too simple misses the pattern: high bias, bad on training and test data. One that's too flexible memorizes noise: high variance, great on training data and poor on test data. We look for the middle, using validation data, regularization, and more data.

**"Your training score is 99% and your test score is 75%. What do you do?"**
That looks like overfitting. But first I'd check that the two sets come from the same kind of data. Then: more data, a simpler model, regularization, early stopping, fewer weak features.

**"Precision or recall?"**
It depends on which mistake costs more. For cancer screening, a missed case is terrible, so recall matters more. For a spam filter, losing a real email is worse, so precision matters more.

```python
tp, fp, fn, tn = 40, 20, 10, 930          # 1,000 cases, 50 of them truly positive

precision = tp / (tp + fp)                # of those we flagged, how many were right?
recall = tp / (tp + fn)                   # of the real ones, how many did we find?
f1 = 2 * precision * recall / (precision + recall)
accuracy = (tp + tn) / 1000

print(f"{precision:.2f} {recall:.2f} {f1:.2f} {accuracy:.2f}")   # 0.67 0.80 0.73 0.97
```

Accuracy is 97%, yet a third of our alarms are false, and a fifth of the real cases were missed.

**"How do you handle imbalanced data?"**
First the right measure, such as average precision. Then the threshold, based on costs. Then class weights or resampling, only on the training data, remembering that these distort the probabilities.

**"What's data leakage? Give an example."**
When training uses information that isn't available at prediction time. For instance, a "cancellation reason" column in a model that predicts cancellations. A suspiciously high score is the usual sign.

**"Random forest vs gradient boosting?"**
A forest trains many trees **independently** and averages them: robust, with little tuning. Boosting trains trees **one after another**, each fixing earlier mistakes: usually more accurate, but easier to overfit.

**"L1 vs L2 regularization?"**
Both punish large weights. L1 can push some to exactly zero, which removes features. L2 makes them all smaller.

**"How do you choose k in k-means?"**
I compare a few values with the silhouette score, and check that the groups stay the same with other random seeds. Then I ask whether people can describe and use each group. And I scale the columns first, because k-means measures distance.

**"How would you detect anomalies without labels?"**
I learn what normal looks like: a robust threshold based on the median for one number, or an isolation forest for several together. I set the alarm rate to what the team can check, and label those checks, so that later I can train a proper classifier.

**"Would you use an LLM to classify two million texts a day?"**
To start and to create labels, yes. For the full volume, probably not. I'd train a small model on checked labels, such as embeddings with logistic regression or a fine-tuned BERT-style model, and send only the unsure cases to the LLM.

**"How do you know a difference between two models is real?"**
Compare them on the same test examples, and calculate a confidence interval, for example by bootstrapping. A 0.5% gain on 200 examples is probably luck (Week 2).

---

## 3. Coding & SQL

Expect ordinary Python, some SQL, and sometimes "write this algorithm from scratch." Common requests: k-nearest neighbours, k-means, logistic regression, precision and recall, or a train/test split.

```python
from collections import Counter
from math import dist

def knn_predict(examples, labels, point, k=3):
    """Find the k nearest examples, and let them vote."""
    nearest = sorted(range(len(examples)), key=lambda i: dist(examples[i], point))[:k]
    return Counter(labels[i] for i in nearest).most_common(1)[0][0]

examples = [(1, 1), (1, 2), (2, 1), (8, 8), (9, 8)]
labels = ["cat", "cat", "cat", "dog", "dog"]
print(knn_predict(examples, labels, (2, 2)))   # cat
```

Afterwards, talk about its weaknesses without being asked: it's slow with many examples, sensitive to scale, and unclear about ties.

A typical SQL question is **"each customer's latest order"**, using a window function:

```sql
SELECT customer_id, order_id, amount
FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) AS position
    FROM orders
) AS ranked
WHERE position = 1;
```

---

## 4. MLOps

**"What's different between MLOps and DevOps?"**
In DevOps, code changes. In ML, **code, data, and models** all change. So we also version data and models, test their quality, and keep monitoring after release, because a model can get worse without any change to the code.

**"What must you record to reproduce a model?"**
The code version, the exact data version, the parameters, the environment (container image), and the random seed. GPU training may still have tiny differences.

**"Explain training-serving skew."**
Features are calculated one way in training and another way in production, such as Pandas in one and Java in the other. The model then sees data it never trained on. The fix is shared code or a feature store, plus comparing logged production features with the training ones.

**"Data drift vs concept drift?"**
Data drift: the **inputs** change, such as more young customers. Concept drift: the **relationship** changes, so the same behavior now means something different. Data drift can be seen without labels. Concept drift usually can't.

**"What does a feature store do?"**
It gives one definition of each feature for both training and serving, correct values for past dates, and fast lookups live. It's worth it when several models share features. For a single model, it's often too much.

**"How would you design retraining?"**
A scheduled pipeline: validate the data, train, evaluate, and compare with the live model on recent data and on important groups. Promote only if it's better, then release through a canary. Keep the old one ready.

**"How do you test an ML system?"**

| Test | Example |
|---|---|
| **Data** | No negative prices, expected number of rows |
| **Code** | Unit tests for each feature |
| **Model** | Beats the baseline, also for each important group |
| **Behavior** | Changing only the name doesn't change a loan decision |
| **Service** | Correct format, fast enough, handles missing values |

**"Batch or real-time?"**
Batch, if the inputs change slowly and I know who needs a prediction. Real-time, if the input exists only at that moment, like a payment.

**"An Airflow task ran twice. Is that a problem?"**
It shouldn't be. Tasks should be idempotent: replace that day's data, instead of adding to it, and use the run's date, never "today".

---

## 5. Scenario Questions

**"The model was great offline, but the A/B test shows no improvement."**
I'd check, in order: Was the test big enough? Is there leakage offline? Do production features match the training ones? Was the offline metric connected to the business goal? Did the prediction actually change what users saw?

**"Predictions suddenly look strange. Nothing was deployed."**
The data probably changed. I'd compare today's features with last week's: missing values, ranges, and new categories. Often one source table arrived late or a unit changed. I'd go back to a safe default or the last good features, fix it, and add a validation check so that it stops the pipeline next time.

**"The nightly training job takes 14 hours and must finish in 6."**
Measure first: is it loading data, calculating features, or training? Then fix the biggest part: Parquet and fewer columns, only processing new data, a GPU or more machines. I'd also ask whether it needs to run every night at all.

**"Labels only arrive after 60 days. How do you monitor?"**
Watch what's available now: feature drift, the distribution of scores, and the share of each decision. Label a small sample by hand every week. Measure real quality as soon as the labels arrive, with that delay clearly shown.

**"A business leader wants an LLM for churn prediction."**
I'd ask what decision it supports. For predicting from tables, gradient boosting is cheaper, faster, and usually better. An LLM can help by reading support messages and turning them into features. I'd show a small comparison instead of arguing.

---

## 6. ML System Design

Use the method from **Machine Learning System Design**: goal, problem, labels, features, model, evaluation, serving, monitoring. A 45-minute plan:

| Minutes | Do |
|---|---|
| 0–8 | Ask questions. Agree on the goal and the metric |
| 8–13 | Baseline, labels, and data |
| 13–25 | Draw the whole system, simply |
| 25–38 | Go deeper into two parts |
| 38–45 | Failures, monitoring, and what you'd do next |

Questions you should be ready for: recommendations, fraud, search ranking, forecasting, ad clicks, delivery times, and content moderation.

---

## 7. A Portfolio Project

Choose a problem with data that **changes over time**, so that retraining makes sense: bike rentals, weather, energy use, or flight delays.

1. A daily pipeline (Airflow, Prefect, or Dagster) that's safe to re-run
2. Data checks that **stop** the pipeline
3. Tracked experiments, a registry, and a simple baseline to beat
4. An API in a container, deployed by CI/CD
5. A drift report, and automatic retraining that only promotes better models
6. A README with the results, the trade-offs, and **what went wrong**

Something small and complete is worth more than a huge notebook with a high score.

**On your resume**, describe results and scale, honestly:

- ❌ "Worked on ML pipelines using Airflow and MLflow"
- ✅ "Built a daily retraining pipeline for 12 forecasting models, cutting release time from 2 weeks to 1 day"

---

## 8. Your Four-Week Plan

| Week | Focus | Prove it by |
|---|---|---|
| **1** | ML basics, metrics, imbalance, leakage | Explaining each one aloud in 90 seconds |
| **2** | Python, SQL, algorithms from scratch | Two exercises a day |
| **3** | Pipelines, serving, monitoring | A project that retrains itself |
| **4** | System design and scenarios | Three mock interviews of 45 minutes |

**Good questions to ask them:**

- How long does it take to bring a new model to production?
- How do you find out that a model is getting worse?
- Who owns a model after launch?

---

## Putting It All Together

| Area | What to show |
|---|---|
| **ML basics** | Clear explanations, and the cost of each mistake |
| **Leakage** | You suspect results that look too good |
| **MLOps** | Code, data, and models are all versioned and tested |
| **Scenarios** | You check the data before blaming the model |
| **Design** | Goal and labels first, model later |
| **Proof** | A small project that runs by itself, every day |

The key idea: **anyone can train a model in an afternoon. Companies hire people who can make it useful, and keep it useful.**

Next, in **Agentic AI Engineer Interview Guide**, we'll prepare for the newest of these roles: building AI that doesn't only predict or answer, but acts.
