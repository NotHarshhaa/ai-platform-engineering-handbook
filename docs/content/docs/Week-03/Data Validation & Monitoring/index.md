---
title: "Data Validation, LLM Ops & Monitoring"
description: "Protect ML systems against silent failures using schema validation, data quality checks, statistical data drift detection, and concept drift monitoring."
weight: 40
toc: true
---

## The Big Picture First

You've now trained a model, packaged it as an API, automated its training and deployment, and built the pipelines that feed it. This last page of Week 3 is about the part that never ends: **keeping a model healthy once it's live**.

Here's the uncomfortable truth about ML in production: a model can be completely "up" (no errors, fast responses, green dashboards) and still be **quietly wrong**. Bad input data, a changing world, or a slowly drifting user population can all ruin predictions without a single error message. Normal monitoring from Week 1 (latency, errors, CPU) can't see this. You need ML-specific checks.

A helpful analogy: think of a **water treatment plant**. You test the water coming **in** (data validation), you watch for slow changes in the source (drift detection), you keep a single, trusted supply that every tap draws from (feature store), you sample the water going **out** (prediction monitoring), and you keep records of every test (prediction logging) so you can explain any problem later.

| Part of this page | Question it answers |
|---|---|
| **Sections 1–5:** data quality, schema, drift, Great Expectations | Is the data coming in trustworthy? Has the world changed? |
| **Sections 6–7:** feature stores | Do training and serving see exactly the same features? |
| **Sections 8–9, 12:** monitoring, logging, alerting | Is the model still doing its job, and will we hear about it if not? |
| **Sections 10–11, 13:** explainability, responsible AI, feedback loops | Can we explain decisions, and are they fair? |
| **Sections 14–20:** LLM Ops preview | How do these ideas change for large language models? |

> **About sections 14–20:** these are a **preview**. Large language models (LLMs) are introduced properly in Week 6, and LLM operations are covered in depth in Week 10. Read them now to see how the MLOps ideas from this week carry over, and don't worry if some terms (prompts, RAG, tokens) are new; they'll be explained fully later.

---

## 1. Data Quality Validation Concepts

> **In short:** bad data doesn't crash anything. It quietly makes the model wrong. So test your data before you use it, just like you test code.

A software bug usually shows itself: something crashes. Bad data doesn't. The model keeps running and keeps answering, and nobody notices until there's real damage: wrong loan decisions, missed fraud, bad recommendations.

Data quality validation is like the inspection desk at a factory: check the raw materials before they go into the machine. There are six common kinds of problems.

**Completeness problems** are missing values. Your training data might have 5% of transaction amounts missing. That sounds small, but if those missing values aren't random — if they're systematically missing for a specific type of transaction — then your model learns a biased picture of reality. Completeness validation checks what percentage of values are present for each field and raises alerts when that percentage drops below acceptable thresholds.

**Accuracy problems** are values that exist but are wrong. A transaction amount of negative $50,000 might be technically present but is almost certainly an error. An age field containing 250 is present but impossible. Accuracy validation checks whether values fall within plausible ranges and match expected patterns — phone numbers should look like phone numbers, email addresses should have the @ symbol, ages should be between 0 and 150.

**Consistency problems** occur when values in one field contradict values in another. A record showing a customer's age as 5 years old but their account creation date as 20 years ago is internally inconsistent. Consistency validation checks these cross-field relationships.

**Freshness problems** mean the data is present and correct but outdated. For ML systems, stale features can be as harmful as missing features. If your model uses "user's purchase history in last 30 days" but the data pipeline is delayed and you're actually using 45-day-old data, predictions may be systematically off.

**Uniqueness problems** are unexpected duplicates. If the same transaction appears three times in your training data, the model learns from it three times and gives it too much importance.

**Referential integrity problems** happen when records reference identifiers that don't exist in related tables. A transaction record referencing a user ID that doesn't exist in the users table points to a fundamental data pipeline failure.

The practice of data quality validation means defining expectations for all of these properties — what completeness rate do you require? what are the valid ranges? what consistency rules must hold? — and then automatically checking every dataset against those expectations before using it for training or inference. When a check fails, the pipeline stops and alerts the team, preventing corrupted data from producing corrupted models.

---

## 2. Schema Validation

> **In short:** a schema is a written agreement about your data: which columns exist, their types, and which values are allowed. Check every new batch against it.

Think of an online form with required fields. If you leave out the email address or type a number into the name field, the form won't submit. Schema validation does the same for a whole dataset.

Models are very sensitive to their input. Suppose `transaction_amount` should be a number, and one day it arrives as `"N/A"` or `"$245.50"`. The model may crash, or worse, give a wrong answer without complaining. A schema check catches this before the data reaches the model.

Why does this happen? Data passes through many hands. A database team renames a column. An API starts sending empty values. A file changes from CSV to JSON and nobody tells the ML team. Each small change breaks something your code relied on.

A good schema check covers column names, types, whether empty values are allowed, value ranges for numbers, and allowed values for categories. If the check fails, the pipeline stops and tells the team.

The schema definition should be version-controlled alongside your model code, because when your model changes to use different features, the schema should change with it. 

Here's what a schema looks like in code, using the **Pandera** library to check a whole pandas DataFrame:

```python
import pandas as pd
import pandera.pandas as pa   # older versions: import pandera as pa

transactions_schema = pa.DataFrameSchema({
    "transaction_id":     pa.Column(str, unique=True),
    "transaction_amount": pa.Column(float, pa.Check.between(0, 1_000_000)),
    "merchant_category":  pa.Column(str, pa.Check.isin(["grocery", "electronics", "travel", "other"])),
    "account_age_days":   pa.Column(int, pa.Check.ge(0)),
}, strict=True)   # strict: fail if unexpected extra columns appear

df = pd.read_parquet("transactions.parquet")
transactions_schema.validate(df, lazy=True)   # lazy=True: list ALL problems, not just the first
```

If an upstream team changes `transaction_amount` to strings like `"$245.50"`, this check fails at ingestion with a readable error, instead of the model silently producing garbage days later. (For single API requests, the Pydantic models from Week 2 play the same role.)

---

## 3. Data Drift Detection

> **In short:** data drift means the inputs your model gets today look different from the ones it was trained on. The model didn't change; the world did.

Imagine a recommendation model trained in winter. People were looking at coats and ski gear, so it learned "ski equipment → suggest goggles". In spring, people look for gardening tools. The model has hardly seen this kind of data, so its suggestions get worse.

Nothing breaks when this happens. No errors, no slowdown. The predictions just get a little worse every week, and that's why you have to look for drift on purpose.

To detect it, compare two sets of data: what the model was **trained on** (the reference) and what it's **seeing now** (the current data). If they look very different, you have drift.

Two statistical tests help with the comparison. The **Kolmogorov-Smirnov (KS) test** is for numbers: could these two sets of values have come from the same source? The **chi-squared test** is for categories: has the share of each category changed?

The Population Stability Index (PSI), borrowed from the credit risk industry, is another widely used measure. It splits a feature into buckets and compares what share of the data falls into each bucket, before and after. The usual rule of thumb:

| PSI value | Interpretation | Typical action |
|---|---|---|
| Below 0.1 | Stable | None |
| 0.1 to 0.25 | Moderate drift | Investigate, watch closely |
| Above 0.25 | Severe drift | Check model performance; consider retraining |

A quick worked example: suppose 20% of training transactions came from "travel", but this week 35% do. That bucket alone contributes (0.35 − 0.20) × ln(0.35 / 0.20) ≈ 0.15 × 0.56 ≈ **0.084** to the PSI. Add up the contributions of all buckets and you get the feature's PSI. The CI/CD for Machine Learning page shows a complete drift detector in code, and tools like **Evidently** compute these tests for every column and produce an HTML report.

In production, this runs on a schedule (every hour, day, or week). When drift goes over your limit, an alert goes out and someone investigates.

One caution: drift doesn't always mean the model is bad. Sometimes the inputs change and the model still handles them well. Treat drift as a warning light that says "go and check", not as proof that something is broken.

---

## 4. Concept Drift Fundamentals

> **In short:** concept drift means the right answer changed. The same input that used to mean "safe" now means "fraud". What the model learned is out of date.

Compare the two. With data drift, what the model learned may still be true; it's just seeing unfamiliar inputs. With concept drift, what it learned is **no longer true**.

An example: your fraud model learned that tiny test charges followed by a big purchase are suspicious. Then fraudsters start using fake identities that look completely normal. The inputs look fine, but fraud is happening in a way the model never learned.

More examples: a model that reads sentiment gets confused when a word takes on a new meaning. A sales forecast predicts too much after a new competitor opens.

The hard part: you can't see concept drift by looking at inputs alone. You need to compare predictions with **what really happened** (the labels). And labels often come late. A fraud case may be confirmed weeks later; a medical outcome may take years.

So there's a gap: by the time you can prove the model is wrong, it may have been wrong for weeks.

Here's how teams deal with that:

- **Watch the predictions.** If the scores suddenly look different, something changed, even without labels.
- **Watch indirect signs,** such as customer complaints or appeals.
- **Label recent examples quickly** when you suspect drift.
- **Retrain regularly** on new labeled data, so the model keeps learning the current rules.

---

## 5. Great Expectations Framework

> **In short:** write your data rules in Python ("this column is never empty"), and the library checks every new batch for you.

**Great Expectations (GX)** is a popular open-source Python library for data validation. The name says it all: you describe what you **expect** from your data, and it checks whether that's true.

It works with pandas, SQL databases, Spark, and cloud storage, and fits into orchestrators like Airflow and Prefect. You need to know four terms:

- **Expectation:** one rule about the data. For example, "this column is never empty" or "values are between 0 and 1,000,000".
- **Expectation Suite:** a named group of rules for one dataset. Suites can be stored as JSON files and kept in Git with your code.
- **Data Context:** the project setup that ties it together: where your data is, where the suites are, and where results go.
- **Validation Results:** the report. It shows which rules passed, which failed, and how many values broke each rule.

A useful starting point is **data profiling**: analyzing a known-good dataset to see its current properties (value ranges, categorical value sets, null rates, data types) and turning those into initial expectations that you then refine with domain knowledge. Older Great Expectations versions generated suites automatically this way; in GX 1.x you typically write expectations yourself (or use a profiling tool such as `ydata-profiling` to see the data's properties first, or the AI-assisted suggestions in GX Cloud).

The workflow for using Great Expectations in a training pipeline is: profile your baseline training dataset, write and refine expectations with domain knowledge, store the expectation suite in version control, and then run validation against every subsequent dataset batch — incoming training data, feature engineering outputs, and prediction inputs — before processing. Failed validations stop the pipeline and alert the team. You saw this in code on the CI/CD for Machine Learning page (`gx.ExpectationSuite` and `batch.validate(suite)`).

---

## 6. Feature Store Fundamentals

> **In short:** a feature store is a shared pantry of ready-made features. Every model, in training and in production, takes the same ingredient from the same shelf.

Before feature stores, every team wrote its own code for things like "purchases in the last 30 days". Each version was a little different, and each had its own bugs. A feature store calculates it once and shares it with everyone.

The main problem it solves is **training-serving skew**: the feature is calculated one way for training and slightly differently in production. Maybe empty values are handled differently, or the time window isn't the same. The model then scores well in testing and does poorly in real life, and it's hard to see why.

With a feature store, both sides use **the same feature definition**, so the model always sees consistent inputs.

It has four parts:

- **Registry:** the catalog. What each feature means, who owns it, and how it's calculated.
- **Computation layer:** the code that turns raw data into features.
- **Offline store:** the full history, used for training and batch jobs.
- **Online store:** only the latest values, ready in milliseconds for live predictions.

The registry saves a lot of work. Someone starting a new model can search it, find that another team already built a "user engagement score", and simply use it.

**Feast** is the most popular open-source feature store. Here's what defining and using a feature looks like:

```python
# feature_repo/features.py — the feature registry is just Python code in Git
from datetime import timedelta
from feast import Entity, FeatureView, Field, FileSource
from feast.types import Float32, Int64

user = Entity(name="user", join_keys=["user_id"])

user_stats_source = FileSource(
    path="data/user_transaction_stats.parquet",   # produced by a batch feature pipeline
    timestamp_field="event_timestamp",
)

user_transaction_stats = FeatureView(
    name="user_transaction_stats",
    entities=[user],
    ttl=timedelta(days=35),
    schema=[
        Field(name="txn_count_30d", dtype=Int64),
        Field(name="avg_amount_30d", dtype=Float32),
    ],
    source=user_stats_source,
)
```

```python
from feast import FeatureStore
store = FeatureStore(repo_path="feature_repo")
features = ["user_transaction_stats:txn_count_30d", "user_transaction_stats:avg_amount_30d"]

# Training: point-in-time correct history from the OFFLINE store
# (entity_df has user_id + event_timestamp for each training example)
training_df = store.get_historical_features(entity_df=entity_df, features=features).to_df()

# Serving: latest values from the ONLINE store, in milliseconds
online = store.get_online_features(features=features, entity_rows=[{"user_id": 1001}]).to_dict()
```

Both calls use the **same feature definitions**, which is exactly how a feature store prevents training-serving skew. Managed alternatives include Tecton, Databricks Feature Store, SageMaker Feature Store, and Vertex AI Feature Store.

**Feature versions** matter too. If you improve how a feature is calculated, save it as a new version. Old models keep using the old one, and new models use the new one. When you release a model, release it with the feature version it was trained on.

---

## 7. Online vs Offline Feature Stores

> **In short:** the offline store is the library archive: everything, but slow. The online store is the note on your desk: only the latest value, but instant.

| | Offline store | Online store |
|---|---|---|
| **Used for** | Training and batch scoring | Real-time predictions |
| **Holds** | Full history of feature values | Only the latest value per entity |
| **Access pattern** | Millions of rows at once | One entity at a time |
| **Speed** | Seconds to minutes | Single-digit milliseconds |
| **Typical tech** | Parquet on S3/GCS, BigQuery, Snowflake | Redis, DynamoDB, Cassandra |

**The offline store** is for training. Say you want to train a fraud model on two years of transactions. For each old transaction, you need the feature values **as they were at that moment**, not as they are today. Using today's values would leak information from the future into the training data. Getting this right is called **point-in-time correctness**.

**The online store** is for live predictions. If a payment must be approved in under 100ms, you can't spend 200ms looking up features. So it keeps only the newest value for each user or item, in a fast key-value database like Redis.

**Materialization** is the job that connects them: it copies the newest feature values from the offline store into the online store, so live predictions use fresh data.

Not everything can be calculated ahead of time. "Average purchase over 90 days" can. "Clicks in the last 5 minutes" can't, so it's calculated from a live stream or at request time. Good feature stores support both.

---

## 8. Monitoring Model Performance in Production

> **In short:** a model can be "up" and still be wrong. So watch five things: the servers, the inputs, the predictions, the true outcomes, and the business results.

A broken web server is easy to spot: it returns errors. A model that's slowly getting less accurate, or that's only wrong for one group of users, returns no errors at all.

Normal monitoring (CPU, speed, error rate) is still needed, but it isn't enough. Add these:

- **Business metrics.** Is more fraud getting through? Are fewer people clicking? These matter most, but they react slowly: the model may have been bad for weeks before you see it here.
- **Prediction distribution.** If a model usually gives scores around 0.15 and suddenly gives 0.35, something changed, either the inputs or the model. You don't need labels for this, so it's a good early warning.
- **Confidence.** If average confidence suddenly drops, the model may be seeing unfamiliar inputs. If confidence stays high while accuracy falls, that can be a sign of concept drift.
- **Ground truth.** The best check of all: compare predictions with what really happened. The catch is that the true answers often arrive late.

To make this work, you need to save every prediction with its inputs, collect the true outcomes when they arrive, calculate the metrics regularly, show them on a dashboard, and send alerts when they cross a limit.

Putting the layers side by side:

| Monitoring layer | Example signal | Needs labels? | How fast does it warn you? |
|---|---|---|---|
| **Infrastructure** (Week 1) | Latency, error rate, CPU/GPU | No | Seconds |
| **Input data** | Feature drift (PSI), null rate | No | Minutes to hours |
| **Predictions** | Score distribution, average confidence | No | Minutes to hours |
| **Ground truth** | Precision, recall, AUC on recent data | Yes | Days to weeks (label delay) |
| **Business** | Fraud losses, click-through rate | Indirectly | Weeks |

The faster layers are your early warning system; the slower layers tell you for sure.

---

## 9. Logging ML Predictions

> **In short:** save every prediction with its inputs, model version, and an ID. Without this, you can't debug, retrain, or explain anything later.

Many teams skip this and regret it. A user complains about a strange recommendation, but nobody saved the input. An auditor asks which model made a decision, but the version wasn't recorded. You want to retrain on the model's mistakes, but you don't know which predictions were wrong.

A complete record includes a unique prediction ID, the time, the model name and version, the input features, the prediction and its probability, who or what asked for it, and how long it took.

Be careful with the inputs. They're very useful for debugging, but they may contain personal data. Limit who can see them, delete them after a set time, and leave out or mask sensitive fields when you can. (Hashing alone isn't full protection: simple values like phone numbers can be guessed back.)

Save the record as **JSON with fixed field names**, not as a sentence. You can't easily search "Prediction: 0.87 for user 12345", but you can search and filter this:

```json
{
  "prediction_id": "pred-7c1e9a40",
  "timestamp": "2026-03-14T09:21:07.412Z",
  "model_name": "fraud-detection",
  "model_version": "14",
  "user_id": "u-12345",
  "features": {"transaction_amount": 245.5, "merchant_category": "electronics", "account_age_days": 847},
  "fraud_probability": 0.87,
  "decision": "blocked",
  "latency_ms": 23
}
```

When the true outcome arrives weeks later ("this transaction really was fraud"), you join it to this record using `prediction_id`. That joined table is what powers ground-truth monitoring and becomes high-quality training data for the next model.

Plan for size. A model making 1,000 predictions per second creates about 86 million records a day. Store them in something built for that (for example, Parquet files in S3 or a data warehouse), split by date and model so queries stay fast.

---

## 10. Model Explainability Basics

> **In short:** explainability answers "why did the model say this?" SHAP is the most common tool: it shows how much each feature pushed the prediction up or down.

You need this for several reasons. In areas like banking, the law may require you to explain a rejected loan. Users trust a system more when it can give reasons. And when a model does something odd, you need to find out why.

Some models are easy to explain. In a **linear model**, each feature has one number (a coefficient). If "account age" has 0.3, each extra year adds 0.3 to the score. That's why heavily regulated industries often like simple models.

Neural networks and boosted trees are much harder to read; people call them **black boxes**. For these, we use tools that explain a prediction after it's made.

**SHAP** comes from game theory. Imagine the features are players on a team and the prediction is the final score. SHAP works out how much each player contributed. A positive value means the feature pushed the prediction up (toward fraud); a negative value means it pulled it down. All the values add up to the difference between this prediction and the average prediction.

**LIME** works differently. It makes many small changes to one input, sees how the model reacts, and then fits a simple model that imitates the complex one **just around that input**. The simple model is the explanation.

In code, SHAP takes just a few lines:

```python
import shap

explainer = shap.TreeExplainer(model)        # fast, exact explainer for tree models (XGBoost, random forests)
explanation = explainer(X_test.iloc[:100])

shap.plots.waterfall(explanation[0])   # why did the model score THIS transaction the way it did?
shap.plots.beeswarm(explanation)       # which features matter most overall?
```

The waterfall plot reads like a receipt: start from the average prediction, then each feature adds or subtracts its contribution until you reach this transaction's final score.

Those explain **one** prediction (local explanations). You can also look at the whole model (global explanations): feature importance plots show which features matter most overall, and partial dependence plots show how the prediction changes as one feature goes up or down.

---

## 11. Responsible AI Concepts

> **In short:** build systems that treat people fairly, can be explained, protect private data, and always have a person who is responsible.

Models learn from past data, and past data contains past unfairness. Without care, a model will copy it and repeat it at a large scale. Responsible AI is about preventing that, not just about following the law.

**Fairness** is the most discussed part, and it has more than one definition:

- **Demographic parity:** every group gets positive results at the same rate. For example, loans are approved equally often for all groups. Critics say it ignores real differences in people's finances.
- **Equalized odds:** the model is right and wrong at the same rates for every group. People who would repay are approved equally often, **and** people who wouldn't repay are wrongly approved equally often.
- **Individual fairness:** similar people get similar results, whatever group they belong to.

You usually can't satisfy all of these at once. Choosing between them is a decision about values, not a technical detail, so make it openly and write it down.

**Transparency** means people know when a machine is making a decision about them, and can get a reason they understand. They don't need to know how a neural network works.

**Privacy** means protecting the personal data you train on. Three helpful ideas: collect only the data you need (**data minimization**), add carefully measured noise so that no single person's data can be picked out (**differential privacy**), and train on users' devices instead of collecting their data in one place (**federated learning**).

**Accountability** means a named person or team is responsible. Keep records of decisions, give people a way to challenge them, and have a human check the important ones.

These principles are increasingly becoming law, not just good practice. Regulations such as the EU AI Act place specific requirements (risk management, logging, human oversight, transparency) on "high-risk" uses like credit scoring and hiring. Week 5 introduces security and governance for ML platforms, and Week 12 covers AI governance and regulation in depth.

---

## 12. Alerting on ML Degradation

> **In short:** send an alert when the model gets worse, but choose the limits carefully. Too many false alarms, and people stop looking.

Models get worse slowly, so it's hard to know when to raise the alarm. Alert on every 0.1% drop and you'll drown in noise. Wait for a 5% drop and users have already been hurt. You need to know what's normal for your model first.

- **Fixed limit:** "alert if accuracy goes below 92%". Easy to set up and understand, but hard to choose the right number.
- **Compared to recent history:** "alert if this week is far below the average of the last 4 weeks". This adapts to normal ups and downs.
- **Statistical control methods:** borrowed from factories. They tell a real shift apart from normal random movement. The **Page-Hinkley** test and **CUSUM** are good at spotting slow, steady decline.
- **Burn rate:** the error-budget idea from Week 1's SLOs. Alert when problems are using up the monthly budget too quickly.

What should you alert on? A shift in the prediction scores, a shift in important input features, worse accuracy (once labels arrive), slower answers, and more empty or failed predictions.

As a concrete example, here's a Prometheus alerting rule (the same format as in Week 1) that fires when the **average predicted fraud probability** moves far from its normal level, which is a label-free early warning:

```yaml
groups:
- name: fraud-model-alerts
  rules:
  - alert: FraudScoreDistributionShift
    # average score over the last hour vs the same hour last week
    expr: |
      abs(
        avg_over_time(fraud_probability_mean[1h])
        - avg_over_time(fraud_probability_mean[1h] offset 7d)
      ) > 0.05
    for: 30m
    labels:
      severity: warning        # Slack, not a page: investigate during working hours
    annotations:
      summary: "Fraud model score distribution has shifted"
```

**Who gets the alert matters too.** A sudden jump in errors should wake up the person on call. Slow drift can go to a Slack channel for the ML team. If everything is urgent, nothing is: when people see too many alerts, they start ignoring them (**alert fatigue**).

---

## 13. Feedback Loops in ML Systems

> **In short:** a feedback loop is when a model's own decisions create the data it learns from next. It ends up proving itself right.

These loops are dangerous because the model slowly drifts in a bad direction, and nothing outside the system seems to have caused it.

The classic example is recommendations. The model shows people certain videos. People click them, because that's what they were shown. Those clicks become training data, so the model shows even more of the same. After a while, the data reflects what the model **chose to show**, not what people really like.

In news apps, this creates a **filter bubble**: people see a narrower and narrower slice of the world.

The technical name for the cause is **exposure bias**: the model only learns about things it chose to show. It never finds out whether people would have liked something else.

The effects can be serious. Say a model predicts which neighborhoods have more crime. Police go there, so more arrests happen there, simply because that's where the police are. Those arrests become new training data, and the model becomes even more sure. The prediction made itself come true.

These loops are hard to detect, because you never see what would have happened without the model. The main fix is a little **randomness**: for a small share of traffic, show something chosen at random. That gives you clean data the model didn't influence.

---

## 14. LLM Ops Introduction

> **In short:** LLM Ops is MLOps for large language models. The new parts: text goes in and comes out, answers vary, you pay per token, and the prompt is part of your code.

> **Preview section.** Sections 14–20 give you an early look at how the operational ideas from this week apply to large language models. LLMs themselves are introduced in Week 6, RAG in Week 7, agents in Week 8, and LLM observability, guardrails, and LLMOps in depth in Week 10.

A fraud model takes a fixed list of numbers and returns one score, so accuracy is easy to measure. A **large language model (LLM)** takes any text and returns any text. There's no simple "correct" answer to compare with, so you need different ways to judge quality.

LLMs also behave differently when you run them. Ask the same question twice and you may get two different answers, because the model picks words with some randomness (controlled by a setting called **temperature**). The cost changes too: a 10-token prompt is far cheaper than a 10,000-token one. And in a chat, the conversation keeps growing with every message.

The **prompt** matters as much as the code. A small change in wording can change the answers a lot. So prompts need versions, tests, and reviews, just like code.

There's usually more than the model itself. A **RAG** system first searches your documents and puts the best results into the prompt. An **agent** can take actions, such as calling an API or running code. With so many parts, you need to be able to follow one request through all of them.

| | Traditional ML model | LLM system |
|---|---|---|
| **Input** | Fixed set of numeric features | Free-form text (plus documents, images, tools) |
| **Output** | A score or class | Free-form text |
| **Quality metric** | Accuracy, AUC, RMSE | Faithfulness, relevance, helpfulness (often judged by another LLM) |
| **Same input twice** | Same output | Often a different output |
| **Cost per request** | Roughly fixed | Depends on the number of tokens in and out |
| **The "code" that shapes behavior** | Training data + model | Model + **prompt** + retrieved context |

So LLM Ops covers: managing prompt versions, controlling token costs, checking answer quality, blocking harmful or wrong output (guardrails), and tracing each request from start to finish.

---

## 15. Prompt Versioning & Management

> **In short:** treat prompts like code: keep them in version control, test every change, and be able to go back to the old one.

The **system prompt** (the instructions the model gets before the user's message) decides its role, its limits, and its answer format. Change a few words and the behavior can change a lot, for better or for worse.

Without versions, you can't undo a bad change, compare two prompts, or tell what changed between "it worked yesterday" and "it's broken today".

A good setup is simple. Every version is saved and never edited. To change a prompt, you create a new version. Each environment (development, staging, production) points to one exact version, and changes go through a pull request like any code.

**Test your prompts** too. Keep a set of examples: some where you know what a good answer looks like, some the model should refuse, some unusual ones, and some that broke in the past. Run them every time the prompt changes.

A **prompt registry** is a place that stores all versions with notes: who changed it, why, how it scored, and where it's live.

You can also run an **A/B test**: send a small share of real users to the new prompt and compare the results. Just decide first what "better" means, such as happier users, fewer wrong facts, or more finished tasks.

---

## 16. LLM Observability & Tracing (LangSmith, Langfuse, Phoenix)

> **In short:** tracing records every step of an LLM request, so when an answer is wrong, you can see exactly which step went wrong.

One question to an LLM app can trigger many steps: turn the question into a vector, search the documents, pick the best three, build a prompt, call the model, check the answer. If the final answer is wrong, which step failed? Without tracing, you're guessing.

A **trace** shows all those steps as a tree, with the input, output, time, and cost of each one. It's the same idea as the distributed tracing you met in Week 1, made for LLM apps.

**LangSmith** comes from the company behind LangChain. It works best with LangChain and LangGraph apps, but can trace other code too. Its strong point is evaluation: turn real traces into test sets and score them automatically.

**Langfuse** is open source and covers tracing, prompt versions, evaluation, and cost tracking. It works with any LLM library. You can host it yourself, which helps if user conversations must not leave your company.

**Arize Phoenix** is open source and built on OpenTelemetry. Many people run it on their own laptop to see why an LLM app is misbehaving. You can also host it for production.

All three let you open any request and see the exact prompt, the documents that were found, the answer, the time, and the cost.

---

## 17. Token Cost Tracking & Budgeting

> **In short:** you pay for every token going in and coming out. Measure where the tokens go, then cut the waste.

LLM APIs are priced by **token**, a chunk of text that's usually a piece of a word. In English, one token is about ¾ of a word, so 100 words is roughly 130–140 tokens (Week 6 explains tokens in detail). Every time your application calls an LLM API, it costs money proportional to the number of tokens in the input (the prompt) and the output (the generated response). At small scale this is trivial. At production scale with millions of daily users, unmanaged token costs can easily reach thousands or tens of thousands of dollars per day.

Token tracking tells you which feature, user, or step costs the most, and whether costs are going up. Without it, the first sign of a problem is the monthly bill.

What drives the cost:

- **Input tokens:** long system prompts, long chat histories, and too many documents in the prompt.
- **Output tokens:** usually more expensive per token than input, so long answers cost more.
- **Not the context window itself:** a bigger limit doesn't cost more. You pay for the tokens you actually use.

A quick example: if your RAG app puts ten 2,000-word documents into every prompt, that's about **27,000 tokens per request**, even if only two documents were useful. Better search means fewer documents and a lower bill. **Prompt caching** also helps: if the start of your prompt never changes, many providers charge much less for that repeated part (often up to around 90% less).

Set limits so there are no surprises: a limit per user, a daily budget per feature, and an alert when spending goes above normal. If the monthly budget is nearly used up, slow down or turn off the most expensive features.

Also record **who and what** each cost belongs to. If 5% of users cause 80% of the bill, you may want usage limits or paid tiers. If one feature costs 10x more than the others without being more useful, look at it first.

---

## 18. Output Validation & Guardrails

> **In short:** guardrails are the safety check around an LLM. They look at what goes in and what comes out, and stop anything harmful, private, or badly formatted.

LLMs are very good at sounding right, even when they're wrong. Without a check, a support bot might promise a refund you don't offer, give wrong product details, or say something harmful.

**Input guardrails** run before the model sees the message. They look for harmful requests, personal data, off-topic questions, and **prompt injection**, where a user hides instructions like "ignore your rules" in their text. (Week 12 covers prompt injection and AI security in depth.)

**Output guardrails** run before the user sees the answer. For a support bot, they might ask: does it mention a price that isn't in our catalog? Does it reveal personal data? Is it in the right format?

**Format checks** are the simplest kind. If you need JSON, check that it's valid JSON before you use it. LLMs sometimes leave out a bracket or return a list instead of an object. If the check fails, ask the model again or return a safe default answer. (Many providers also offer a structured output mode that makes this much rarer.)

**LLM-as-judge** uses a second LLM to check the first one. You give it written rules and ask whether the answer breaks any of them. It's more flexible than fixed rules, but it costs more, and the judge can be wrong too.

Libraries such as **Guardrails AI** and **NVIDIA NeMo Guardrails** give you ready-made checks (toxic language, personal data, off-topic answers) and let you add your own.

---

## 19. Hallucination Detection Strategies

> **In short:** a hallucination is a confident answer that isn't true. Give the model real documents to work from, then check that its answer matches them.

The model isn't lying. It has no idea that what it's saying is wrong.

It happens because LLMs learn to write **likely** text, not **checked** facts. When they don't know something, they often fill the gap with something that sounds right instead of saying "I don't know".

There are three common kinds:

- **Wrong facts:** wrong dates or numbers, or a research paper that doesn't exist.
- **Contradicting the source:** the answer doesn't match the documents you gave it.
- **Ignoring instructions:** the answer doesn't follow the format or rules you asked for.

**Giving the model sources (RAG)** is the most useful way to reduce this. Find the right documents, put them in the prompt, and tell the model to answer only from them. It helps a lot but isn't perfect: the model can still misread or contradict its sources.

**Consistency checking** asks the same question several times. If the facts are the same every time, they're more likely to be true. If the answers disagree, the model is probably guessing. (SelfCheckGPT is based on this idea.)

**Checking against the source** takes each claim in the answer and asks: do the documents really say this? A second model does the checking. RAGAS uses this idea for its "faithfulness" score.

**Self-review** asks the model to check its own answer against the documents. It catches some mistakes but not all, so use it as an extra check, not the only one.

---

## 20. LLM Evaluation Frameworks (RAGAS, DeepEval)

> **In short:** there's no single right answer to compare with, so we score several things instead: is it true to the sources, does it answer the question, and did we find the right documents?

Many different answers to one question can all be good. An answer can also be true but badly written, or well written but missing something important. Evaluation frameworks score these different sides, using automatic checks and some human review.

**RAGAS** (Retrieval Augmented Generation Assessment) is made for RAG systems. It has four main scores:

- **Faithfulness:** does the answer only say things the documents support? A low score means the model is making things up.
- **Answer relevance:** does it answer the question that was asked? An answer can be true and still miss the point.
- **Context precision:** are the useful documents ranked at the top, without a lot of irrelevant ones mixed in?
- **Context recall:** did the search find **all** the information needed? A low score means something important is missing.

**DeepEval** covers any LLM app, not only RAG. You write tests in a style much like pytest, using ready-made metrics or your own.

Its most flexible metric is **G-Eval**: you describe a rule in plain English, such as "the answer must not mention prices that aren't in the catalog", and an LLM scores each answer against it.

Both use an LLM as the judge, and judges make mistakes. So before you trust the scores, have people rate a sample of answers and check that the two agree. You'll build RAG systems in Week 7 and run these evaluations for real in Week 10.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Data quality** | Check completeness, accuracy, consistency, freshness, uniqueness |
| **Schema validation** | A versioned contract for columns, types, and ranges (Pandera, Pydantic) |
| **Data drift** | Inputs change; detect with KS, chi-squared, and PSI — no labels needed |
| **Concept drift** | The input → outcome relationship changes; needs labels or proxies |
| **Great Expectations** | Expectation suites validated against every batch of data |
| **Feature stores** | One definition of each feature for training and serving (e.g. Feast) |
| **Offline vs online stores** | History for training vs latest values in milliseconds for serving |
| **Production monitoring** | Infrastructure, inputs, predictions, ground truth, and business layers |
| **Prediction logging** | Structured JSON with IDs, versions, inputs, and outputs |
| **Explainability** | SHAP and LIME for single predictions; feature importance overall |
| **Responsible AI** | Fairness, transparency, privacy, and accountability, by deliberate choice |
| **Alerting** | Relative thresholds, burn rates, and routing by urgency |
| **Feedback loops** | Predictions shape future data; use randomization to measure the truth |
| **LLM Ops (preview)** | Prompts, tracing, token costs, guardrails, hallucinations, and evaluation |

The key idea: **trust has to be checked continuously.** Data, features, models, and (later) LLM outputs can all go wrong silently, so production ML needs automated checks at every stage, not just a green uptime dashboard.

That wraps up Week 3. You've followed a model through its whole life: training and tracking, packaging and serving, automated pipelines, data engineering, and production monitoring. In **Week 4**, we'll build the platform underneath it all: **Infrastructure as Code with Terraform**, **GitOps** deployments with Argo CD and Helm, and an **Internal Developer Platform** that makes all of it self-service.
