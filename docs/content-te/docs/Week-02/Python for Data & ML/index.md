---
title: "Python for Data & ML"
description: "NumPy arrays, Pandas tables, data శుభ్రం చేయడం, scikit-learn తో మీ మొదటి ML model train చేయడం, సింపుల్ గా."
weight: 30
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఇప్పటిదాకా Python ని మామూలు language గా, database నుంచి data తేవడానికి SQL ని చూశాం. ఈ page లో, దాదాపు ప్రతి data, machine learning project వాడే మూడు libraries చూద్దాం:

| Library | ఏం చేస్తుంది? | దేనిలాంటిది? |
|---|---|---|
| **NumPy** | పెద్ద number arrays మీద fast లెక్కలు | పది లక్షల numbers మీద ఒకేసారి పనిచేసే calculator |
| **Pandas** | Data tables: load, clean, filter, group, join | Excel లాంటిదే, కానీ code లో. లక్షల rows కూడా చూసుకుంటుంది |
| **scikit-learn** | Classic machine learning: train, evaluate, predict | రెడీగా ఉన్న ML algorithms toolbox, అన్నీ ఒకేలా వాడొచ్చు |

ఈ course LLMs గురించి కదా, మరి ఇవి ఎందుకు?

- **Data పని ఎప్పటికీ పోదు.** RAG కి documents శుభ్రం చేయడం (Week 7), fine-tuning datasets తయారుచేయడం (Week 14), LLM ఖర్చులు, evaluation results చూడటం (Week 10) అన్నీ Pandas పనే.
- **Embeddings అంటే NumPy arrays ఏ.** Semantic search (Week 7) వెనక ఉండేది numbers list. వాటిని పోల్చడం NumPy లెక్క.
- **చాలా సమస్యలకి LLM అక్కర్లేదు.** Fraud పట్టుకోవడం, ఏ customer వెళ్లిపోతారో చెప్పడం (churn), ఎంత demand ఉంటుందో చెప్పడం, ఇవన్నీ classic ML తో fast గా, తక్కువ ఖర్చుతో, నమ్మకంగా అవుతాయి. Week 3 లో అలాంటి model చుట్టూ పూర్తి production pipeline కడతాం.

Data ని కూరగాయలు అనుకోండి. **Pandas** కడిగి, తరిగే చోటు. **NumPy** కింద ఉన్న కచ్చితమైన తూకం. **scikit-learn** ప్రతి వంటకి settings రెడీగా ఉన్న oven.

```text
raw CSV / database ──► Pandas: load, clean, transform ──► NumPy arrays ──► scikit-learn: train, evaluate ──► predictions
```

అన్నీ virtual environment లో install చేయండి (ఈ వారం మొదటి page):

```bash
pip install numpy pandas scikit-learn
```

---

## 1. NumPy Fundamentals {#1-numpy-fundamentals}

**NumPy** (Numerical Python) మనకి **array** ఇస్తుంది: అన్నీ ఒకే type ఉన్న numbers, memory లో దగ్గర దగ్గరగా పెట్టిన grid. Pandas, scikit-learn, PyTorch లాంటివి దీని మీద, దీని ఆలోచన మీద నిలబడ్డాయి.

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

`shape` అంటే ఎన్ని rows, ఎన్ని columns అని. ML లో సగం errors shape తప్పవ్వడం వల్లే వస్తాయి, అందుకే ఇది print చేసి చూసుకోవడం అలవాటు చేసుకోండి.

Arrays చేయడానికి సులువైన దారులు:

```python
np.zeros((3, 4))                 # 3×4 array of zeros
np.ones(5)                       # [1. 1. 1. 1. 1.]
np.arange(0, 10, 2)              # [0 2 4 6 8]
np.linspace(0, 1, 5)             # [0.   0.25 0.5  0.75 1.  ]  (5 evenly spaced values)
rng = np.random.default_rng(42)  # random generator with a fixed seed: same "random" numbers every run
rng.normal(size=3)               # 3 random numbers from a normal (bell-curve) distribution
```

**Python list ఉంది కదా, array ఎందుకు?** List లో ఏదైనా పెట్టొచ్చు (numbers, text, వేరే lists). కాబట్టి Python ప్రతిదాని type ఒక్కొక్కటిగా చూడాలి. Array లో అన్నీ ఒకే type అని NumPy కి ముందే తెలుసు, అందుకే మొత్తం పనిని fast compiled code కి ఇచ్చేస్తుంది. పెద్ద data మీద చాలాసార్లు **10 నుంచి 100 రెట్లు fast**, memory కూడా చాలా తక్కువ.

Images, audio, embeddings అన్నీ arrays ఏ. Color image అంటే `(height, width, 3)` array. Embedding అంటే వందలు, వేల floats ఉన్న 1-D array.

---

## 2. Arrays & Vectorization {#2-arrays--vectorization}

**Vectorization** అంటే ఒక్కొక్కటిగా loop చేయకుండా, **మొత్తం array** మీద ఒకేసారి పని చెప్పడం. ఒక్కో ఇడ్లీ విడిగా కాకుండా, ఇడ్లీ పాత్రలో అన్నీ ఒకేసారి పెట్టినట్టు.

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

కూడటం, పోల్చడం, math functions అన్నీ ఒక్కో element మీద పనిచేస్తాయి:

```python
a = np.array([1, 2, 3])
b = np.array([10, 20, 30])

a + b                   # [11 22 33]
a * b                   # [10 40 90]
np.sqrt(b)              # [3.16 4.47 5.48]

prices > 40             # [False False  True  True]  (a "boolean mask")
prices[prices > 40]     # [102.   47.25]             (keep only matching elements)
```

`prices > 40` ఇచ్చే True/False list ని **boolean mask** అంటారు. దాన్ని brackets లో పెడితే True ఉన్నవే మిగులుతాయి.

Array మొత్తాన్ని ఒక number గా కూడా చేయొచ్చు. ఏ దిశలో చేయాలో **axis** చెప్తుంది:

```python
scores = np.array([[0.9, 0.7, 0.8],     # 2 students × 3 exams
                   [0.6, 0.95, 0.85]])

scores.mean()           # 0.8      (all values)
scores.mean(axis=0)     # [0.75 0.825 0.825]  (down the rows: average per exam)
scores.mean(axis=1)     # [0.8  0.8 ]         (across the columns: average per student)
```

**Broadcasting** అంటే వేరు వేరు shapes ఉన్న arrays ని కలపడానికి, చిన్నదాన్ని NumPy "సాగదీయడం". ఉదా. table లో ప్రతి column ని ఒకేసారి normalize చేయడం:

```python
data = np.array([[1.0, 200.0],
                 [2.0, 400.0],
                 [3.0, 600.0]])

normalized = (data - data.mean(axis=0)) / data.std(axis=0)   # the (2,) means/stds stretch over all 3 rows
```

### Embeddings లెక్క, మొదటి రుచి {#a-first-taste-of-embeddings-math}

Week 7 లో text ని embedding vectors గా మారుస్తాం. "ఈ రెండు texts ఎంత దగ్గరగా ఉన్నాయి?" అనే ప్రశ్న **cosine similarity** అవుతుంది. అది పూర్తిగా NumPy లెక్కే:

```python
def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))

cat = np.array([0.9, 0.1, 0.3])
kitten = np.array([0.85, 0.15, 0.35])
car = np.array([0.1, 0.9, 0.2])

print(cosine_similarity(cat, kitten))   # ≈ 0.996 (very similar)
print(cosine_similarity(cat, car))      # ≈ 0.27  (not similar)
```

Cat, kitten దాదాపు 1 (చాలా దగ్గర). Cat, car చాలా తక్కువ. Semantic search వెనక ఉన్న రహస్యం ఇంతే.

---

## 3. Pandas DataFrames {#3-pandas-dataframes}

**Pandas** లో **DataFrame** అంటే పేర్లున్న columns ఉన్న table. ఒక్కో column ఒక్కో type ఉండొచ్చు. ఒక్క column ని **Series** అంటారు.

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

నిజమైన పనిలో data ని file లేదా database నుంచి తెస్తారు:

```python
df = pd.read_csv("customers.csv")
df = pd.read_parquet("customers.parquet")     # Parquet: faster and smaller than CSV, keeps types
df = pd.read_json("events.jsonl", lines=True) # one JSON object per line
```

### కొత్త dataset వస్తే ముందు ఇవి చూడండి {#first-look-at-any-dataset}

```python
df.head()            # first 5 rows
df.shape             # (5, 5): rows, columns
df.info()            # column names, types, and non-null counts
df.describe()        # count, mean, min, max, quartiles for numeric columns
df["plan"].value_counts()   # how many of each category
```

### ఎంచుకోవడం, filter చేయడం {#selecting-and-filtering}

```python
df["plan"]                                   # one column (a Series)
df[["customer_id", "plan"]]                  # several columns (a DataFrame)

df[df["support_tickets"] > 1]                # rows matching a condition
df[(df["plan"] == "pro") & (df["churned"] == 0)]   # combine with & (and) / | (or), with parentheses

df.loc[df["plan"] == "basic", ["customer_id", "monthly_spend"]]   # rows by condition, columns by name
df.iloc[0:2]                                 # rows by position
```

Conditions కలిపేటప్పుడు `and`, `or` కాదు, `&`, `|` వాడాలి. ప్రతి condition చుట్టూ brackets తప్పనిసరి.

### Columns కలపడం, group చేయడం, sort చేయడం {#adding-columns-grouping-sorting}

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

ఇదే table SQL database లో ఉండొచ్చు. `groupby` అంటే SQL లో `GROUP BY`. `merge` అంటే SQL లో `JOIN`:

```python
plans = pd.DataFrame({"plan": ["basic", "pro", "enterprise"], "price": [20, 99, 499]})
df = df.merge(plans, on="plan", how="left")
```

> **Rows మీద loop వేయకండి** (`for i, row in df.iterrows()`). పెద్ద tables మీద చాలా slow. దాదాపు అన్నీ column మొత్తం మీద ఒకేసారి చేయొచ్చు.

---

## 4. Data Cleaning & Transformation {#4-data-cleaning--transformation}

నిజమైన data ఎప్పుడూ గజిబిజిగా ఉంటుంది. Data scientists ఎక్కువ టైమ్ శుభ్రం చేయడంలోనే గడుపుతారని అంటారు. చెడ్డ data ML systems ని శబ్దం లేకుండా ఎలా పాడుచేస్తుందో Week 3 లో చూద్దాం. మామూలుగా వచ్చే సమస్యలు, వాటి పరిష్కారాలు:

| సమస్య | ఎలా కనిపెట్టాలి? | ఎలా సరిచేయాలి? |
|---|---|---|
| Values లేకపోవడం | `df.isna().sum()` | `fillna(...)` లేదా `dropna()` |
| ఒకే row రెండుసార్లు | `df.duplicated().sum()` | `drop_duplicates()` |
| తప్పు type (numbers text గా ఉండటం) | `df.dtypes` | `pd.to_numeric(..., errors="coerce")` |
| ఒకటే పదం రకరకాలుగా (`"Pro"`, `" pro "`) | `value_counts()` | `.str.strip().str.lower()` |
| అసాధ్యమైన values (వయసు 250, price minus లో) | `describe()` | తీసేయండి, లేదా missing గా పెట్టండి |
| Dates text గా ఉండటం | `df.dtypes` | `pd.to_datetime(...)` |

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

(`lambda` అంటే పేరు లేని ఒక్క line చిన్న function. ఇక్కడ `lambda d: ...` DataFrame తీసుకుని కొత్త column ఇస్తుంది.)

### Categories ని numbers గా మార్చడం {#turning-categories-into-numbers}

ML models కి numbers మాత్రమే అర్థమవుతాయి. Text categories ని **encode** చేయాలి. **One-hot encoding** ప్రతి category కి ఒక 0/1 column చేస్తుంది:

```python
pd.get_dummies(clean["plan"], prefix="plan", dtype=int)
#    plan_basic  plan_pro  plan_unknown
# 0           0         1             0
# 1           1         0             0
# ...
```

> **లేని values నింపేటప్పుడు ఆలోచించండి.** Median తో నింపడం మామూలే, కానీ అది **ఎందుకు** లేదో ముందు చూడండి. కొత్త customer ఇంకా ఖర్చు పెట్టలేదా? లేక pipeline పాడై data రాలేదా? రెండూ వేరు వేరు. కొన్నిసార్లు "value లేదు" అనేదే model కి పనికొచ్చే సమాచారం.

---

## 5. Scikit-learn Fundamentals {#5-scikit-learn-fundamentals}

**scikit-learn** (`sklearn`) **classic machine learning** కి అందరూ వాడే library. ఇవి tables లో patterns నేర్చుకునే models, LLMs వెనక ఉన్న పెద్ద neural networks కాదు.

ఎక్కువగా చేసే పనులు:

| పని | ఏ ప్రశ్నకి జవాబు? | Algorithms |
|---|---|---|
| **Classification** | ఏ category? (అవును/కాదు, spam/కాదు) | Logistic regression, random forest, gradient boosting |
| **Regression** | ఎంత? (price, demand, time) | Linear regression, random forest regressor |
| **Clustering** | ఏవి ఒకేలా ఉన్నాయి? | K-means, DBSCAN |

దీని పెద్ద గొప్ప ఏంటంటే, **ప్రతి model ని ఒకేలా వాడతాం**:

| Method | ఏం చేస్తుంది? |
|---|---|
| `model.fit(X, y)` | Training data నుంచి నేర్చుకుంటుంది |
| `model.predict(X)` | కొత్త data కి జవాబు చెప్తుంది |
| `model.predict_proba(X)` | ఎంత probability ఓ చెప్తుంది (classifiers కి) |
| `model.score(X, y)` | ఎంత బాగుందో తొందరగా చూడటం |

అందరూ పాటించే అలవాటు: **`X`** అంటే inputs table (**features**), **`y`** అంటే మనం చెప్పాల్సిన జవాబు (**target**). Question paper, answer key లాగా.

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

(ఆరు rows తో నిజమైన model రాదు. ఎలా వాడాలో చూపించడానికే ఇది.)

> **Classic ML ఎప్పుడు, LLM ఎప్పుడు?** Table లో data, స్పష్టమైన target ఉంటే (fraud, churn, pricing), classic ML తక్కువ ఖర్చు, fast (milliseconds లో), వివరించడం సులువు, చాలాసార్లు ఎక్కువ accurate. Text, మామూలు భాష, reasoning కావాలంటే LLM. చాలా నిజమైన systems రెండూ వాడతాయి.

---

## 6. ML Data Pipelines {#6-ml-data-pipelines}

Data సిద్ధం చేయడంలో చాలా steps: లేని values నింపడం, numbers scale చేయడం, categories encode చేయడం. Training లో ఎలా చేశామో, production లో కూడా **సరిగ్గా అలాగే** చేయాలి. రెండు చోట్ల చేత్తో రాస్తే తేడాలు వస్తాయి. Week 3 లో వచ్చే "training-serving skew" ఇదే.

scikit-learn **Pipeline** steps ని, model ని కలిపి **ఒకే object** చేస్తుంది. అమ్మ చేతి recipe ని కాగితం మీద రాసి ఇచ్చినట్టు, ఎక్కడ వండినా అదే రుచి:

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

ఇప్పుడు `pipeline.fit(X_train, y_train)` medians, scaling, categories ని **training data నుంచి మాత్రమే** నేర్చుకుని, తర్వాత model ని train చేస్తుంది. `pipeline.predict(new_data)` అవే steps ని తనే వేస్తుంది. మొత్తాన్ని **ఒకే file** గా దాచి, API లో load చేసుకోవచ్చు:

```python
import joblib
joblib.dump(pipeline, "churn_pipeline.joblib")
pipeline = joblib.load("churn_pipeline.joblib")
```

ఇలాంటి models ని సరిగ్గా save, version, serve చేయడం (MLflow, ONNX, containers) Week 3 లో ఉంది. నమ్మే model files నే ఎందుకు load చేయాలో కూడా అక్కడే చూద్దాం.

---

## 7. Model Training & Evaluation {#7-model-training--evaluation}

బంగారం లాంటి rule: **నేర్చుకున్న data మీదే model కి మార్కులు వేయకండి.** Model దాన్ని బట్టీ పట్టొచ్చు. అక్కడ 100% వస్తుంది, కొత్త data మీద తప్పులు చేస్తుంది. దీన్నే **overfitting** అంటారు.

అందుకే కొంత data ని **test set** గా పక్కన పెడతాం. Model training లో దాన్ని అసలు చూడదు. Final exam paper ని student కి ముందే చూపించనట్టు:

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

### ఏ metric చూడాలి? {#which-metric}

**Accuracy** (ఎన్ని సరిగ్గా చెప్పింది) అర్థం చేసుకోవడం సులువు, కానీ మోసం చేయొచ్చు. 2% customers మాత్రమే వెళ్లిపోతారనుకోండి. "ఎవరూ వెళ్లరు" అని ఎప్పుడూ చెప్పే model కి 98% accuracy వస్తుంది, కానీ దానితో ఏ ఉపయోగమూ లేదు. అందుకే ఇవి కూడా చూస్తారు:

| Metric | ఏ ప్రశ్నకి జవాబు? | ఎప్పుడు ముఖ్యం? |
|---|---|---|
| **Precision** | మనం "వెళ్తారు" అన్నవాళ్లలో, నిజంగా ఎంతమంది వెళ్లారు? | తప్పుడు alarm ఖరీదైనప్పుడు |
| **Recall** | నిజంగా వెళ్లినవాళ్లలో, ఎంతమందిని పట్టుకున్నాం? | ఒకటి miss అయితే నష్టం ఎక్కువైనప్పుడు (fraud, జబ్బు) |
| **F1** | Precision, recall రెండిటి balance | రెండిటికీ కలిపి ఒక్క number కావాలంటే |
| **ROC AUC** | నిజమైనవాటిని మిగతావాటికంటే పైన పెడుతోందా? | Threshold తో పని లేకుండా models ని పోల్చడానికి |
| **MAE / RMSE** | మనం చెప్పిన number మామూలుగా ఎంత దూరంలో ఉంది? | Regression కి |

### Cross-validation {#cross-validation}

ఒక్కసారి split చేస్తే అదృష్టం కొద్దీ మంచి మార్కులు రావచ్చు, లేదా చెడ్డవి రావచ్చు. **Cross-validation** training data ని, ఉదాహరణకి, 5 ముక్కలు చేసి, 5 సార్లు train చేస్తుంది. ప్రతిసారీ వేరే ముక్క మీద test చేసి, సగటు తీస్తుంది. ఒక్క exam కాకుండా ఐదు exams average చూసినట్టు:

```python
scores = cross_val_score(pipeline, X_train, y_train, cv=5, scoring="f1")
print(f"F1: {scores.mean():.3f} ± {scores.std():.3f}")
```

"±" చిన్నగా ఉంటే model నిలకడగా ఉంది. పెద్దగా ఉంటే, ఏ data చూసిందో దాన్ని బట్టి result మారిపోతోంది.

Week 3 లో ఇంకా లోతుగా వెళ్తాం: confusion matrix ని చేత్తో లెక్కించడం, overfitting, underfitting, MLflow తో experiments, model ని production service చేయడం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **NumPy arrays** | ఒకే type numbers ఉన్న fast grids. అన్నిటికీ పునాది |
| **Vectorization** | Loop బదులు మొత్తం array మీద ఒకేసారి |
| **Pandas DataFrames** | పేర్లున్న columns tables: load, filter, group, join |
| **Data cleaning** | Model కంటే ముందు, లేని values, duplicates, types, text సరిచేయడం |
| **scikit-learn** | చాలా algorithms కి ఒకే `fit` / `predict` పద్ధతి |
| **Pipelines** | Preprocessing, model ఒకే object. Training లో, production లో ఒకటే |
| **Training & evaluation** | Test set పక్కన పెట్టండి. తప్పుల ఖర్చుని బట్టి metric ఎంచుకోండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మంచి model రావాలంటే మంచి data, నిజాయితీగా వేసిన మార్కులు కావాలి.** Pandas, NumPy data ని సరిచేస్తాయి. Pipelines preprocessing ని ఒకేలా ఉంచుతాయి. Test set కొత్త data మీద model ఎలా ఉంటుందో నిజం చెప్తుంది.

తర్వాత **Math & Machine Learning Foundations** లో, `fit()` లోపల అసలు ఏం జరుగుతుందో డబ్బా తెరిచి చూద్దాం: loss, gradients, ముఖ్యమైన algorithms వెనక ఆలోచనలు.
