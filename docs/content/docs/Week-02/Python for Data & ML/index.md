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

### What "shape" and "dtype" really tell you

Whenever something goes wrong in NumPy, print these two first. They solve most mysteries.

- `shape` answers "how many, in each direction?" A `(1000, 384)` array might be 1,000 sentences, each described by 384 numbers.
- `dtype` answers "what kind of number?" If it says `object` or `<U5` (text), your numbers were loaded as text, and arithmetic will fail or do something strange.

You can work out memory from these two: 1,000,000 embeddings × 384 numbers × 4 bytes (`float32`) is about 1.5 GB. With `float64`, NumPy's default for decimals, it's double. For embeddings, `float32` is precise enough, so converting with `.astype("float32")` halves your memory in one line.

### A trap: slices share memory

Taking a slice of a list makes a copy. Taking a slice of an **array** gives you a window onto the same numbers:

```python
stock = np.array([10, 20, 30, 40])
first_two = stock[:2]
first_two[0] = 999
print(stock)                  # [999  20  30  40]

safe = stock[:2].copy()
safe[0] = 1
print(stock[0])               # 999
```

NumPy does this on purpose, because copying a 5 GB array for every slice would be terribly slow. Just remember: if you plan to **change** a slice, add `.copy()`.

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

### Getting `axis` right

`axis` confuses almost everyone. Here's a way to remember it: **the axis you name is the one that disappears.**

Our `scores` table has shape `(2, 3)`: 2 students, 3 exams.

- `mean(axis=0)` removes the 2. You're left with 3 numbers, one per exam.
- `mean(axis=1)` removes the 3. You're left with 2 numbers, one per student.

If you're unsure, check the shape of the result. Did you want one number per student? Then the result must have as many entries as there are students.

### A real use: searching with NumPy

Semantic search sounds grand, but for a few thousand texts it's three lines. Suppose each row is the embedding of one help article:

```python
articles = np.array([[0.9, 0.1, 0.2],     # "Reset your password"
                     [0.1, 0.8, 0.3],     # "Refund policy"
                     [0.8, 0.2, 0.1]])    # "Change your login email"
question = np.array([0.85, 0.15, 0.2])    # "I can't sign in"

unit = articles / np.linalg.norm(articles, axis=1, keepdims=True)
similarity = unit @ (question / np.linalg.norm(question))
print(similarity.round(3))                # [0.998 0.348 0.992]
print(np.argsort(similarity)[::-1][:2])   # [0 2]
```

Line by line: make every vector length 1, take all the dot products at once with `@`, and sort from best to worst. The two login articles win. `keepdims=True` keeps the lengths as a `(3, 1)` column, so broadcasting divides each row by its own length.

A vector database (Week 7) does this same job, with tricks to stay fast on millions of rows.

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

### What `groupby` does, step by step

People call it **split, apply, combine**:

1. **Split** the table into piles, one per plan: basic, pro, enterprise.
2. **Apply** a calculation to each pile: count, average, sum.
3. **Combine** the answers into a new, small table.

It's what you'd do with paper forms on a desk. Most business questions have this shape: cost **per** team, errors **per** day, rating **per** product. When you hear "per", think `groupby`.

### The merge that quietly multiplies your rows

`merge` has one famous trap. If the key appears more than once in the table you're joining, rows get **duplicated**:

```python
orders = pd.DataFrame({"customer": ["Asha", "Ben"], "amount": [100, 50]})
emails = pd.DataFrame({"customer": ["Asha", "Asha", "Ben"], "email": ["a@x.com", "asha@y.com", "b@x.com"]})

joined = orders.merge(emails, on="customer")
print(orders["amount"].sum(), joined["amount"].sum())    # 150 250
```

Asha has two email addresses, so her order now appears twice, and the revenue report is wrong by 100. Nothing crashed, and no warning was shown.

Two habits protect you. Compare `len(df)` before and after every merge. And say what you expect with `validate`, so that Pandas raises an error when it isn't true:

```python
try:
    orders.merge(emails, on="customer", validate="one_to_one")
except pd.errors.MergeError:
    print("emails has the same customer twice")
```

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

### Clean like a detective, not like a vacuum cleaner

It's tempting to run `dropna()` and move on. But each gap in the data has a story, and the story decides the fix:

| What you find | Possible story | What to do |
|---|---|---|
| 30% of `phone` is missing | The field is optional | Keep the rows, and add a "has phone" column |
| `monthly_spend` is missing only in March | A broken export | Ask for the data again. Don't invent it |
| Age 999 appears 400 times | An old system's code for "unknown" | Turn it into a missing value |
| One customer with 5,000 orders a day | A test account, or a bot | Exclude it, and write down that you did |

That last habit, **writing it down**, separates professional work from guesswork. Six months later someone will ask why your total differs from finance's. Keep cleaning steps in code, never in hand-edited Excel files, and always keep the original file untouched.

### Count what you lose

Filters hide their own mistakes, so make each step report what it removed:

```python
def keep(df, condition, why):
    print(f"{why}: removed {(~condition).sum()} of {len(df)} rows")
    return df[condition]

ages = pd.DataFrame({"age": [34, 29, 999, 41, -3]})
ages = keep(ages, ages["age"].between(0, 120), "impossible age")
# impossible age: removed 2 of 5 rows
```

If a filter you expected to remove a handful of rows suddenly removes 60%, you want to hear about it today and not after the model has been trained.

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

### What happens in `fit` and `predict`

Think of `fit` as studying and `predict` as the exam. During `fit`, the model looks at the questions (`X`) together with the answers (`y`) and adjusts its internal numbers. During `predict` it gets only the questions.

You can see what it learned. For logistic regression that's one weight per column:

```python
model = LogisticRegression().fit(X, y)
print(model.coef_.round(2))
```

A positive weight pushes towards "churned", and a negative one pushes away from it. Here the weight for support tickets is positive: in our six rows, the people who left were the ones who kept asking for help. The weight for spend is negative, because the bigger spenders stayed.

Being able to read the model like this is a real advantage. You can show it to someone who knows the business and ask, "does that make sense?" When the answer is "no, that's backwards", you've probably found a data problem, and you found it before your customers did.

### Choosing your first model

| Your situation | Start with |
|---|---|
| You need to explain every decision | Logistic or linear regression |
| You want a good result with almost no tuning | Random forest |
| You want the best result on a table, and have time to tune | Gradient boosting |
| You have 200 rows | Something simple. Complex models will memorize them |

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

### The bug this prevents

Here's how it goes wrong without a pipeline. You fill missing spend with the median of the **whole** table, then split into training and test. It looks harmless. But that median was calculated using the test rows too, so a little information from the exam has slipped into the textbook. Your test score is now slightly too good, and you can't tell by how much.

Then comes production. A colleague rewrites the preparation in the API, and fills missing spend with 0, because nobody told them about the median. The model was trained on one world and is asked about another. It doesn't crash. It just gives worse answers, quietly, for months.

With a pipeline, both bugs are impossible: the median is learned inside `fit`, from training rows only, and it travels in the same file as the model.

### Adding your own step

Any function that takes a table and returns a table can become a step:

```python
from sklearn.preprocessing import FunctionTransformer

def add_ratio(df):
    return df.assign(tickets_per_month=df["support_tickets"] / df["tenure_months"].clip(lower=1))

print(add_ratio(pd.DataFrame({"support_tickets": [6], "tenure_months": [3]})))
#    support_tickets  tenure_months  tickets_per_month
# 0                6              3                2.0
step = FunctionTransformer(add_ratio)
```

Put `("ratio", step)` in front of `"preprocess"`, and add the new column's name to `numeric_cols`. Now nobody can forget it in production.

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

### Reading the confusion matrix

`confusion_matrix` prints four numbers in a square. Suppose you get this:

```text
[[290  20]
 [ 30  60]]
```

Rows are the truth, columns are the prediction. So:

| | Model said "stays" | Model said "leaves" |
|---|---|---|
| **Really stayed** | 290 correct | 20 false alarms |
| **Really left** | 30 missed | 60 caught |

Now work out the scores yourself:

- **Accuracy:** (290 + 60) ÷ 400 = 88%
- **Precision:** of the 80 people flagged, 60 really left = 75%
- **Recall:** of the 90 people who left, 60 were caught = 67%

And now turn it into a sentence that anyone can use: "If you call the 80 people on this list, 60 of them really were about to leave. But we'll miss another 30." That sentence is more useful in a meeting than any score.

### Which mistakes does your model make?

After the numbers, look at real rows. This habit improves models faster than anything else:

```python
mistakes = X_test.assign(truth=y_test, guess=predictions).query("truth != guess")
print(mistakes.head())
```

Read twenty of them, and look for a pattern. Are they all new customers? All from one region? Each pattern is a to-do item: a missing column, a wrong label, or a group that needs more examples.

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
