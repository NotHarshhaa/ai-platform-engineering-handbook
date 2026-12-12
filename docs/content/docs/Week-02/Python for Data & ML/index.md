---
title: "Python for Data & ML"
description: "Work efficiently with NumPy arrays, vectorized computation, Pandas DataFrames, and data preprocessing pipelines for machine learning workflows."
weight: 30
toc: true
---

## The Big Picture First

The previous pages covered Python as a general-purpose language, and SQL for getting data out of databases. This page introduces the three libraries that almost every data and machine learning project is built on:

| Library | What it does | Think of it as… |
|---|---|---|
| **NumPy** | Fast math on large arrays of numbers | A calculator that works on a million numbers at once |
| **Pandas** | Tables of data: load, clean, filter, group, join | Excel, but in code, repeatable, and able to handle millions of rows |
| **scikit-learn** | Classic machine learning: train, evaluate, predict | A toolbox of ready-made ML algorithms with one consistent interface |

Why learn this in a course that later focuses on large language models (LLMs)?

- **Data work never goes away.** Cleaning documents for RAG (Week 7), preparing fine-tuning datasets (Week 14), and analyzing LLM costs and evaluation results (Week 10) are all Pandas work.
- **Embeddings are NumPy arrays.** The vectors that power semantic search (Week 7) are lists of numbers, and comparing them is NumPy math.
- **Many real problems don't need an LLM.** Fraud detection, churn prediction, and demand forecasting on tables of data are usually solved faster, cheaper, and more reliably with classic ML. Week 3 builds a complete production pipeline around exactly that kind of model.

A helpful analogy: if data is the raw ingredients, **Pandas** is the prep station where you wash and chop, **NumPy** is the precise kitchen scale underneath everything, and **scikit-learn** is the oven with standard settings for each type of dish.

```text
raw CSV / database ──► Pandas: load, clean, transform ──► NumPy arrays ──► scikit-learn: train, evaluate ──► predictions
```

Install everything inside a virtual environment (first page this week):

```bash
pip install numpy pandas scikit-learn
```

---

## 1. NumPy Fundamentals

**NumPy** (Numerical Python) provides the **array**: a grid of numbers that all have the same type, stored compactly in memory. Pandas, scikit-learn, PyTorch, and most other data libraries are built on top of it.

```python
import numpy as np          # "np" is the universal nickname

prices = np.array([19.99, 5.49, 102.00, 47.25])
print(prices.dtype)         # float64  (every element has the same type)
print(prices.shape)         # (4,)     (1 dimension, 4 elements)

matrix = np.array([[1, 2, 3],
                   [4, 5, 6]])
print(matrix.shape)         # (2, 3)   (2 rows, 3 columns)
print(matrix[1, 2])         # 6        (row 1, column 2; counting from 0)
print(matrix[:, 0])         # [1 4]    (every row, column 0)
```

Handy ways to create arrays:

```python
np.zeros((3, 4))                 # 3×4 array of zeros
np.ones(5)                       # [1. 1. 1. 1. 1.]
np.arange(0, 10, 2)              # [0 2 4 6 8]
np.linspace(0, 1, 5)             # [0.   0.25 0.5  0.75 1.  ]  (5 evenly spaced values)
rng = np.random.default_rng(42)  # random generator with a fixed seed: same "random" numbers every run
rng.normal(size=3)               # 3 random numbers from a normal (bell-curve) distribution
```

**Why arrays instead of Python lists?** A list can hold anything (numbers, text, other lists), so Python checks each item's type one at a time. A NumPy array knows every element is, say, a 64-bit float, so it hands the whole job to fast compiled code. On large data, that's often **10 to 100 times faster**, and it uses far less memory.

Images, audio, and embeddings are all arrays too: a color image is a `(height, width, 3)` array, and an embedding is a 1-D array of hundreds or thousands of floats.

---

## 2. Arrays & Vectorization

**Vectorization** means writing operations on **whole arrays** instead of looping over elements one by one.

```python
prices = np.array([19.99, 5.49, 102.00, 47.25])

# ❌ Loop style (slow on big data)
with_tax = []
for p in prices:
    with_tax.append(p * 1.2)

# ✅ Vectorized: one line, runs in fast compiled code
with_tax = prices * 1.2                 # multiplies every element
print(with_tax)                         # [ 23.988   6.588 122.4    56.7  ]
```

Arithmetic, comparisons, and math functions all work element by element:

```python
a = np.array([1, 2, 3])
b = np.array([10, 20, 30])

a + b                   # [11 22 33]
a * b                   # [10 40 90]
np.sqrt(b)              # [3.16 4.47 5.48]

prices > 40             # [False False  True  True]  (a "boolean mask")
prices[prices > 40]     # [102.   47.25]             (keep only matching elements)
```

Aggregations summarize an array, optionally along one **axis**:

```python
scores = np.array([[0.9, 0.7, 0.8],     # 2 students × 3 exams
                   [0.6, 0.95, 0.85]])

scores.mean()           # 0.8      (all values)
scores.mean(axis=0)     # [0.75 0.825 0.825]  (down the rows: average per exam)
scores.mean(axis=1)     # [0.8  0.8 ]         (across the columns: average per student)
```

**Broadcasting** lets arrays of different shapes work together by "stretching" the smaller one. For example, normalizing every column of a table at once:

```python
data = np.array([[1.0, 200.0],
                 [2.0, 400.0],
                 [3.0, 600.0]])

normalized = (data - data.mean(axis=0)) / data.std(axis=0)   # the (2,) means/stds stretch over all 3 rows
```

### A first taste of embeddings math

In Week 7, text is turned into embedding vectors, and "how similar are these two texts?" becomes **cosine similarity**, which is pure NumPy:

```python
def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))

cat = np.array([0.9, 0.1, 0.3])
kitten = np.array([0.85, 0.15, 0.35])
car = np.array([0.1, 0.9, 0.2])

print(cosine_similarity(cat, kitten))   # ≈ 0.996 (very similar)
print(cosine_similarity(cat, car))      # ≈ 0.27  (not similar)
```

---

## 3. Pandas DataFrames

**Pandas** works with **DataFrames**: tables with named columns, where each column can have its own type. A single column is a **Series**.

```python
import pandas as pd

df = pd.DataFrame({
    "customer_id": [101, 102, 103, 104, 105],
    "plan":        ["basic", "pro", "pro", "basic", "enterprise"],
    "monthly_spend": [20.0, 99.0, 99.0, None, 499.0],
    "support_tickets": [0, 3, 1, 5, 2],
    "churned":     [0, 0, 0, 1, 0],
})
```

In practice you usually load data from a file or database:

```python
df = pd.read_csv("customers.csv")
df = pd.read_parquet("customers.parquet")     # Parquet: faster and smaller than CSV, keeps types
df = pd.read_json("events.jsonl", lines=True) # one JSON object per line
```

### First look at any dataset

```python
df.head()            # first 5 rows
df.shape             # (5, 5): rows, columns
df.info()            # column names, types, and non-null counts
df.describe()        # count, mean, min, max, quartiles for numeric columns
df["plan"].value_counts()   # how many of each category
```

### Selecting and filtering

```python
df["plan"]                                   # one column (a Series)
df[["customer_id", "plan"]]                  # several columns (a DataFrame)

df[df["support_tickets"] > 1]                # rows matching a condition
df[(df["plan"] == "pro") & (df["churned"] == 0)]   # combine with & (and) / | (or), with parentheses

df.loc[df["plan"] == "basic", ["customer_id", "monthly_spend"]]   # rows by condition, columns by name
df.iloc[0:2]                                 # rows by position
```

### Adding columns, grouping, sorting

```python
df["tickets_per_dollar"] = df["support_tickets"] / df["monthly_spend"]   # vectorized, like NumPy

summary = (
    df.groupby("plan")
      .agg(customers=("customer_id", "count"),
           avg_spend=("monthly_spend", "mean"),
           churn_rate=("churned", "mean"))
      .sort_values("avg_spend", ascending=False)
)
print(summary)
```

The same table could live in a SQL database; `groupby` is Pandas' version of SQL's `GROUP BY`, and `merge` is its `JOIN`:

```python
plans = pd.DataFrame({"plan": ["basic", "pro", "enterprise"], "price": [20, 99, 499]})
df = df.merge(plans, on="plan", how="left")
```

> **Avoid looping over rows** (`for i, row in df.iterrows()`). It's very slow on large tables. Almost everything can be written as a vectorized column operation instead.

---

## 4. Data Cleaning & Transformation

Real data is messy. It's often said that data scientists spend most of their time cleaning data, and Week 3 explains why bad data is "the silent killer" of ML systems. The usual problems and their Pandas fixes:

| Problem | Find it | Fix it |
|---|---|---|
| Missing values | `df.isna().sum()` | `fillna(...)` or `dropna()` |
| Duplicate rows | `df.duplicated().sum()` | `drop_duplicates()` |
| Wrong types (numbers stored as text) | `df.dtypes` | `pd.to_numeric(..., errors="coerce")` |
| Inconsistent text (`"Pro"`, `" pro "`) | `value_counts()` | `.str.strip().str.lower()` |
| Impossible values (age 250, negative price) | `describe()` | Filter, or set to missing |
| Dates stored as text | `df.dtypes` | `pd.to_datetime(...)` |

```python
raw = pd.DataFrame({
    "customer_id": [1, 2, 2, 3, 4],
    "plan": [" Pro", "basic", "basic", "PRO ", None],
    "monthly_spend": ["99", "20", "20", "n/a", "35"],
    "signup_date": ["2025-01-15", "2025-02-01", "2025-02-01", "2025-03-10", "2025-04-22"],
})

clean = (
    raw.drop_duplicates()                                                    # remove the repeated row
       .assign(
           plan=lambda d: d["plan"].str.strip().str.lower().fillna("unknown"),
           monthly_spend=lambda d: pd.to_numeric(d["monthly_spend"], errors="coerce"),  # "n/a" → NaN
           signup_date=lambda d: pd.to_datetime(d["signup_date"]),
       )
)
clean["monthly_spend"] = clean["monthly_spend"].fillna(clean["monthly_spend"].median())
clean["signup_month"] = clean["signup_date"].dt.month         # a new feature derived from the date
```

(A `lambda` is a small, unnamed one-line function. Here, `lambda d: ...` receives the DataFrame and returns the new column.)

### Turning categories into numbers

ML models need numbers, so text categories must be **encoded**. **One-hot encoding** creates one 0/1 column per category:

```python
pd.get_dummies(clean["plan"], prefix="plan", dtype=int)
#    plan_basic  plan_pro  plan_unknown
# 0           0         1             0
# 1           1         0             0
# ...
```

> **Be careful when filling missing values.** Filling with the median is a common choice, but think about **why** data is missing first. Missing spend for new customers is a different story from missing spend caused by a broken pipeline. Sometimes "was missing" is itself a useful feature.

---

## 5. Scikit-learn Fundamentals

**scikit-learn** (`sklearn`) is the standard library for **classic machine learning**: models that learn patterns from tables of data, as opposed to the huge neural networks behind LLMs.

Common tasks:

| Task | Question it answers | Example algorithms |
|---|---|---|
| **Classification** | Which category? (yes/no, spam/not spam) | Logistic regression, random forest, gradient boosting |
| **Regression** | What number? (price, demand, time) | Linear regression, random forest regressor |
| **Clustering** | Which items naturally group together? | K-means, DBSCAN |

Its great strength is that **every model has the same interface**:

| Method | What it does |
|---|---|
| `model.fit(X, y)` | Learn from training data |
| `model.predict(X)` | Predict labels or values for new data |
| `model.predict_proba(X)` | Predict class probabilities (classifiers) |
| `model.score(X, y)` | Quick quality check |

By convention, **`X`** is the table of input **features** (the columns used to predict) and **`y`** is the **target** (the answer you want to predict).

```python
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier

X = [[20, 0], [99, 3], [99, 1], [35, 5], [499, 2], [20, 6]]   # [monthly_spend, support_tickets]
y = [0, 0, 0, 1, 0, 1]                                         # churned?

model = LogisticRegression()
model.fit(X, y)
print(model.predict([[25, 5]]))          # e.g. [1]: likely to churn
print(model.predict_proba([[25, 5]]))    # e.g. [[0.3 0.7]]: 70% churn probability

# Swapping algorithms is a one-line change: same fit/predict interface
model = RandomForestClassifier(n_estimators=100, random_state=42).fit(X, y)
```

(Six rows is far too little data for a real model; this just shows the interface.)

> **When to use classic ML vs an LLM:** for structured, tabular data with a clear target (fraud, churn, pricing), classic ML is usually cheaper, faster (milliseconds per prediction), easier to explain, and more accurate. LLMs shine with unstructured text, open-ended language tasks, and reasoning. Many real systems use both.

---

## 6. ML Data Pipelines

Preparing data involves several steps: fill missing values, scale numbers, encode categories. These steps must run **exactly the same way** during training and when the model makes predictions in production. Doing them by hand in two different places is how bugs (and Week 3's "training-serving skew") creep in.

A scikit-learn **Pipeline** chains the steps and the model into **one object**:

```python
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression

numeric_cols = ["monthly_spend", "support_tickets", "tenure_months"]
categorical_cols = ["plan", "region"]

preprocess = ColumnTransformer([
    ("num", Pipeline([
        ("impute", SimpleImputer(strategy="median")),   # fill missing numbers
        ("scale", StandardScaler()),                    # put numbers on a similar scale
    ]), numeric_cols),
    ("cat", Pipeline([
        ("impute", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),   # a new, unseen category won't crash predictions
    ]), categorical_cols),
])

pipeline = Pipeline([
    ("preprocess", preprocess),
    ("model", LogisticRegression(max_iter=1000)),
])
```

Now `pipeline.fit(X_train, y_train)` learns the medians, scaling, and categories **from the training data only**, then trains the model. And `pipeline.predict(new_data)` applies the identical steps automatically. You can save the whole thing as **one file** and load it in an API:

```python
import joblib
joblib.dump(pipeline, "churn_pipeline.joblib")
pipeline = joblib.load("churn_pipeline.joblib")
```

Week 3 covers saving, versioning, and serving models like this properly (MLflow, ONNX, containers, and why you should only load model files you trust).

---

## 7. Model Training & Evaluation

The golden rule: **never judge a model on the data it learned from.** A model can memorize its training data and look perfect there, yet fail on new data. This is called **overfitting**.

So you hold back a **test set** the model never sees during training, like keeping the final exam questions secret from a student:

```python
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

# A synthetic dataset so this example runs on its own
rng = np.random.default_rng(42)
n = 2000
df = pd.DataFrame({
    "monthly_spend": rng.normal(80, 30, n).clip(5),
    "support_tickets": rng.poisson(2, n),
    "tenure_months": rng.integers(1, 60, n),
    "plan": rng.choice(["basic", "pro", "enterprise"], n, p=[0.5, 0.4, 0.1]),
    "region": rng.choice(["eu", "us", "apac"], n),
})
churn_score = 0.4 * df["support_tickets"] - 0.05 * df["tenure_months"] + rng.normal(0, 1, n)
df["churned"] = (churn_score > 0.5).astype(int)

X = df.drop(columns="churned")
y = df["churned"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.2,        # 80% to learn from, 20% for the final exam
    stratify=y,           # keep the same churn ratio in both parts
    random_state=42,      # same split every run (reproducibility)
)

pipeline.fit(X_train, y_train)            # the pipeline from section 6
predictions = pipeline.predict(X_test)

print("Accuracy:", accuracy_score(y_test, predictions))
print(confusion_matrix(y_test, predictions))
print(classification_report(y_test, predictions))   # precision, recall, F1 per class
```

### Which metric?

**Accuracy** (the share of correct predictions) is easy to understand but can be misleading. If only 2% of customers churn, a model that always says "won't churn" is 98% accurate and completely useless. That's why you also look at:

| Metric | Question it answers | Matters most when… |
|---|---|---|
| **Precision** | Of the customers we flagged, how many really churned? | False alarms are expensive |
| **Recall** | Of the customers who churned, how many did we catch? | Missing a case is expensive (fraud, disease) |
| **F1** | A balance of precision and recall | You need one number for both |
| **ROC AUC** | How well does the model rank positives above negatives? | Comparing models, independent of threshold |
| **MAE / RMSE** | How far off are the predicted numbers, on average? | Regression tasks |

### Cross-validation

A single split can be lucky or unlucky. **Cross-validation** splits the training data into, say, 5 parts, trains 5 times (each time testing on a different part), and averages the results:

```python
scores = cross_val_score(pipeline, X_train, y_train, cv=5, scoring="f1")
print(f"F1: {scores.mean():.3f} ± {scores.std():.3f}")
```

A small "±" means the model performs consistently; a large one means results depend heavily on which data it sees.

Week 3 goes much deeper: confusion matrices worked through by hand, overfitting and underfitting, experiment tracking with MLflow, and turning a trained model into a production service.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **NumPy arrays** | Fast, typed grids of numbers; the foundation of the data stack |
| **Vectorization** | Operate on whole arrays at once instead of looping |
| **Pandas DataFrames** | Named-column tables: load, filter, group, join |
| **Data cleaning** | Fix missing values, duplicates, types, and messy text before modeling |
| **scikit-learn** | One `fit` / `predict` interface for many classic ML algorithms |
| **Pipelines** | Preprocessing + model in one object, identical in training and production |
| **Training & evaluation** | Hold out a test set; choose metrics that match the business cost of mistakes |

The key idea: **good models come from good data and honest evaluation.** Pandas and NumPy get the data right; scikit-learn pipelines keep preprocessing consistent; a held-out test set tells you the truth about how the model will behave on new data.

Next, in **Math & Machine Learning Foundations**, we'll open the box and see what actually happens inside `fit()`: loss, gradients, and the ideas behind the main algorithms.
