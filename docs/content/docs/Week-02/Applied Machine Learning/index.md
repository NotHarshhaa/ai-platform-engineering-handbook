---
title: "Applied Machine Learning"
description: "Apply machine learning to real problems: gradient boosting, imbalanced data, tuning, decision thresholds, calibration, forecasting, and recommendations."
weight: 34
toc: true
---

## The Big Picture First

You can train a model, and you know what happens inside `fit()`. This page is about the gap between a tutorial and a real job. In a tutorial, the data is clean, the classes are balanced, and the goal is a high score. At work, only 2% of your customers commit fraud, the data leaks the answer by accident, and nobody asked for a score. They asked to **lose less money**.

A helpful analogy: a cookery class hands you measured ingredients. A restaurant hands you a half-full fridge, a budget, and a hungry table. Both need cooking skills, but the second also needs **judgment**.

We'll follow one example, **finding fraudulent payments**, and then visit two other common problems: forecasting and recommendations.

| Sections | Question |
|---|---|
| 1–2 | What exactly are we predicting, and what's the simplest thing that works? |
| 3–5 | How do I handle messy columns, rare events, and tuning? |
| 6–7 | How do scores become decisions, and can I trust them? |
| 8–9 | What about forecasting and recommendations? |
| 10 | Why does my model fail in real life? |

The examples use scikit-learn: `pip install scikit-learn pandas`.

---

## 1. Frame the Problem First

Turn the business wish into something a model can predict:

| Question | Fraud example |
|---|---|
| What **decision** will change? | Send the payment to a person for review, or let it through |
| What are we predicting? | Will this payment be reported as fraud within 60 days? |
| **When** must we predict? | Before the payment is approved |
| What do we know **at that moment**? | Amount, country, history. *Not* the later complaint |
| What does each mistake cost? | Missed fraud: about $500. False alarm: about $10 of review time |
| How good is the current way? | Simple rules, catching around 40% |

That last row is your **baseline**. A model that doesn't beat the existing rules isn't worth running.

---

## 2. Start Simple, Then Use Boosting

For table-shaped data, a good order is:

1. **No model:** a rule, or "always predict the average"
2. **Logistic or linear regression:** fast, and easy to explain
3. **Gradient boosting:** usually the strongest choice for tables

Remember from the last page how **gradient boosting** works: it builds small trees one after another, and each new tree corrects the remaining mistakes. The popular libraries are **XGBoost**, **LightGBM**, and **CatBoost**. Scikit-learn's `HistGradientBoosting` models use the same idea, with nothing extra to install.

```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score
from sklearn.model_selection import train_test_split

# Synthetic "payments": only about 2% are fraud
X, y = make_classification(n_samples=20_000, n_features=20, n_informative=6,
                           weights=[0.98], class_sep=0.8, random_state=42)

# 60% to learn from, 20% to make choices with, 20% for one final check
X_train, X_rest, y_train, y_rest = train_test_split(X, y, test_size=0.4, stratify=y, random_state=42)
X_val, X_test, y_val, y_test = train_test_split(X_rest, y_rest, test_size=0.5, stratify=y_rest, random_state=42)

models = {
    "logistic regression": LogisticRegression(max_iter=1000),
    "gradient boosting": HistGradientBoostingClassifier(random_state=42),
}
for name, model in models.items():
    model.fit(X_train, y_train)
    scores = model.predict_proba(X_val)[:, 1]
    print(f"{name}: {average_precision_score(y_val, scores):.2f}")
# logistic regression: 0.33
# gradient boosting: 0.42
```

(Exact numbers may vary slightly between library versions.)

We used **average precision**, not accuracy. Here, guessing "never fraud" gives about 98% accuracy while catching nothing at all. Average precision rewards finding the rare cases, and random guessing would score only about 0.02.

---

## 3. Preparing Columns Properly

| Column type | Common treatment |
|---|---|
| Numbers | Fill in missing values. Scale them for linear models; trees don't need it |
| Few categories (country) | **One-hot encoding**: one yes/no column each |
| Many categories (shop ID) | Let the boosting library handle them, or use **target encoding** |
| Dates | Hour, weekday, days since the last event |
| Text | Embeddings (Week 6) |
| Missing value | Sometimes a signal in itself: add an "is missing" column |

**Target encoding** replaces a category with its average result, such as "shop 17 has 3% fraud." It's powerful, but if a row's own answer is used in that average, the answer leaks in. Use scikit-learn's `TargetEncoder`, which guards against this during training.

### Put preparation inside a pipeline

```python
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

prepare = ColumnTransformer([
    ("numbers", make_pipeline(SimpleImputer(strategy="median", add_indicator=True), StandardScaler()),
     ["amount", "account_age_days"]),
    ("categories", OneHotEncoder(handle_unknown="ignore"), ["country", "device"]),
])
pipeline = make_pipeline(prepare, LogisticRegression(max_iter=1000))
```

Now one object does everything. It prevents two classic bugs:

- **Leakage:** medians and averages are learned from training data only, even in cross-validation.
- **Training-serving skew:** production uses exactly the same steps (Week 3).

`handle_unknown="ignore"` means a new country in production won't crash the service.

---

## 4. Rare Events (Class Imbalance)

With 2% fraud, a model can do well by mostly ignoring it. Try these, in order:

1. **Use the right measure:** precision, recall, and average precision. Often this is all you need.
2. **Move the decision threshold** (section 6).
3. **Give rare cases more weight**, for example with `class_weight="balanced"`.
4. **Resample:** use fewer normal cases, or more rare ones. SMOTE invents new rare examples by blending existing ones.

Options 3 and 4 **distort the probabilities**. Afterwards, "30%" no longer means 30%. And resample **only the training data**. If copies of one example land in both training and test data, your score is fiction.

---

## 5. Tuning Without Wasting Days

**Hyperparameters** are the settings you choose before training. For gradient boosting, a few matter most:

| Setting | Effect |
|---|---|
| Learning rate | Smaller steps need more trees, but often give better results |
| Number of trees | Use **early stopping** to find it automatically |
| Tree size (leaves or depth) | Bigger trees learn more detail, and overfit sooner |
| Minimum samples per leaf | Higher is safer with noisy data |

```python
from sklearn.model_selection import RandomizedSearchCV

search = RandomizedSearchCV(
    HistGradientBoostingClassifier(random_state=42),
    param_distributions={
        "learning_rate": [0.03, 0.05, 0.1],
        "max_leaf_nodes": [15, 31, 63],
        "min_samples_leaf": [10, 20, 50],
    },
    n_iter=10, scoring="average_precision", cv=3, random_state=42, n_jobs=-1,
)
search.fit(X_train, y_train)
print(search.best_params_)
```

**Random search** usually beats trying every combination. **Optuna** goes further and uses earlier results to choose what to try next.

Keep tuning in proportion. Better **features** and cleaner labels usually help more than the perfect setting. And every choice you make using the validation data makes its score a little too optimistic, which is why the test set is used **once**, at the end.

---

## 6. From Scores to Decisions

The model gives a score between 0 and 1. Someone must decide where to draw the line. The default of 0.5 is just a habit, and here it's an expensive one:

```python
def total_cost(y_true, scores, threshold, missed=500, false_alarm=10):
    flagged = scores >= threshold
    return int(missed * ((y_true == 1) & ~flagged).sum()
               + false_alarm * ((y_true == 0) & flagged).sum())

model = models["gradient boosting"]
val_scores = model.predict_proba(X_val)[:, 1]
thresholds = np.linspace(0.01, 0.99, 99)
best = min(thresholds, key=lambda t: total_cost(y_val, val_scores, t))     # chosen on validation data

test_scores = model.predict_proba(X_test)[:, 1]                            # checked on test data
print(f"best threshold: {best:.2f}")                         # best threshold: 0.04
print("cost at 0.50:", total_cost(y_test, test_scores, 0.5)) # cost at 0.50: 35550
print("cost at best:", total_cost(y_test, test_scores, best))# cost at best: 20830
```

The **same model** now costs about 40% less. Nothing was retrained.

Why so low? Missing a fraud costs 50 times more than a false alarm, so it pays to check anything even slightly suspicious.

Real teams have limits too. If reviewers can handle only 100 payments a day, send them the **100 highest scores**.

---

## 7. Can You Trust the Probability?

A model is **calibrated** when its probabilities match reality: of all the payments it scores at 10%, about 10 in 100 really are fraud.

| You use the score to… | Is calibration needed? |
|---|---|
| Sort a list, or take the top 100 | Not really, the order is enough |
| Calculate expected cost: `probability × amount` | **Yes** |
| Show "80% likely" to a person | **Yes** |

Check it with scikit-learn's `CalibrationDisplay`, and correct it with `CalibratedClassifierCV`.

**Explaining a prediction.** **SHAP** (Week 3) shows how much each feature pushed a prediction up or down. Remember that it explains **the model**, not the world. If "owns an umbrella" predicts rain, banning umbrellas won't bring sunshine.

---

## 8. Forecasting

Forecasting predicts a number over **time**, such as tomorrow's sales. One thing is different: **order matters**.

❌ Random split: the model trains on Friday and is tested on Wednesday. It has seen the future.

✅ Time split: train on the past, test on the period after it, then move forward and repeat.

```text
train [Jan ─ Mar]  test [Apr]
train [Jan ─ Apr]  test [May]
train [Jan ─ May]  test [Jun]
```

Always begin with the **seasonal baseline**: "the same as last week." It's surprisingly hard to beat:

```python
def mae(actual, predicted):
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)

last_week = [100, 102, 98, 105, 130, 180, 170]      # Monday to Sunday
this_week = [104, 100, 101, 109, 128, 187, 174]

print(round(mae(this_week, last_week), 1))                         # 3.7   "same as last week"
print(round(mae(this_week, [sum(last_week) / 7] * 7), 1))          # 28.8  "last week's average"
```

Beyond that, gradient boosting with time features (values from 7 and 28 days ago, moving averages, holidays) works very well. Classical methods such as ARIMA and exponential smoothing suit single, regular series. There are also **pretrained forecasting models**, which are worth comparing against your baseline.

Predict a **range**, not just one number: "between 90 and 120" helps someone decide how much stock to order.

---

## 9. Recommendations

| Approach | Idea | Weakness |
|---|---|---|
| **Popular items** | Show what everyone likes | Not personal, but a strong baseline |
| **Content-based** | Similar to what you liked | Rarely surprises you |
| **Collaborative filtering** | People like you also liked… | New items and users have no history (**cold start**) |
| **Two stages** | Quickly find hundreds, then rank them carefully | More parts to run |

Here's the heart of collaborative filtering: two items are similar if the same people like both.

```python
from math import sqrt

likes = {
    "Asha":  {"tent", "boots", "stove"},
    "Ben":   {"tent", "boots"},
    "Chloe": {"tent", "stove"},
    "Dev":   {"novel", "lamp"},
}

def similarity(a, b):
    fans_a = {user for user, items in likes.items() if a in items}
    fans_b = {user for user, items in likes.items() if b in items}
    return len(fans_a & fans_b) / sqrt(len(fans_a) * len(fans_b))

def recommend(user, n=2):
    owned = likes[user]
    others = set().union(*likes.values()) - owned
    scored = {item: sum(similarity(item, mine) for mine in owned) for item in others}
    return sorted([item for item in scored if scored[item] > 0], key=lambda i: -scored[i])[:n]

print(recommend("Ben"))   # ['stove']
```

Large systems use the **two-stage** design, which looks very much like RAG with re-ranking (Week 7): a fast search over embeddings, then a careful ranking. We'll design one in Week 18.

Beware of the **feedback loop**: people can only click what you show them. So the model learns from its own choices. Show a small share of different items on purpose, to keep learning.

---

## 10. Why Good Models Fail in Real Life

| Problem | Example | Protection |
|---|---|---|
| **Leakage** | A "refund issued" column that's only filled in *after* fraud | For each feature ask: did we know this at prediction time? |
| **Wrong split** | The same customer in training and test data | Split by customer, or by time |
| **Wrong label** | "Not reported" isn't the same as "not fraud" | Wait long enough before labelling |
| **Average hides failure** | 90% overall, 55% for new customers | Measure **each group** separately |
| **Changing world** | Fraudsters adapt | Monitor and retrain (Week 3) |
| **No action** | Nobody uses the score | Agree on the decision before training |

**If a result looks too good to be true, look for leakage first.** An average precision of 0.99 on fraud isn't a triumph. It's a clue.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Framing** | Decide the decision, the moment, and the cost of mistakes |
| **Baselines** | Beat the simple rule, or don't ship |
| **Gradient boosting** | The usual winner for table-shaped data |
| **Pipelines** | Preparation and model in one object, with no leakage |
| **Imbalance** | Right measure first, then the threshold, then weights |
| **Threshold** | Chosen from costs, not left at 0.5 |
| **Calibration** | Needed when the probability itself is used |
| **Forecasting** | Never train on the future, and respect "same as last week" |
| **Recommendations** | Find candidates fast, then rank them carefully |

The key idea: **the model is one part of a decision.** Framing the problem, avoiding leakage, and choosing the right threshold often matter more than the algorithm.

Next, in **Deep Learning with PyTorch**, we'll move to the models behind images, speech, and language: neural networks, with PyTorch working out all the gradients for us.
