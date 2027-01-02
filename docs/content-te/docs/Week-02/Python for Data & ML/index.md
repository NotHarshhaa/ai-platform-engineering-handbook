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

### What "shape" and "dtype" really tell you {#what-shape-and-dtype-really-tell-you}

NumPy లో ఏదైనా తేడా కొడితే ముందు ఈ రెండూ print చేయండి. చాలా సమస్యలు ఇక్కడే తేలిపోతాయి.

- `shape` అంటే "ఒక్కో దిశలో ఎన్ని?" `(1000, 384)` array అంటే 1,000 sentences, ఒక్కోదానికి 384 numbers కావచ్చు.
- `dtype` అంటే "ఎలాంటి number?" `object` లేదా `<U5` (text) అని ఉంటే, మీ numbers text లాగా load అయ్యాయి. లెక్కలు fail అవుతాయి, లేదా వింతగా వస్తాయి.

ఈ రెండిటితో memory కూడా లెక్కేయొచ్చు: 1,000,000 embeddings × 384 numbers × 4 bytes (`float32`) దాదాపు 1.5 GB. Decimals కి NumPy మామూలుగా వాడే `float64` అయితే రెట్టింపు. Embeddings కి `float32` చాలు. `.astype("float32")` అనే ఒక్క line తో memory సగం అవుతుంది.

### A trap: slices share memory {#a-trap-slices-share-memory}

List లో slice తీసుకుంటే copy వస్తుంది. **Array** లో slice తీసుకుంటే అవే numbers మీద ఒక కిటికీ వస్తుంది:

```python
stock = np.array([10, 20, 30, 40])
first_two = stock[:2]
first_two[0] = 999
print(stock)                  # [999  20  30  40]

safe = stock[:2].copy()
safe[0] = 1
print(stock[0])               # 999
```

NumPy కావాలనే ఇలా చేస్తుంది. ప్రతి slice కి 5 GB array ని copy చేస్తే చాలా నెమ్మది అయిపోతుంది. గుర్తుంచుకోండి: slice ని **మార్చాలంటే** `.copy()` కలపండి.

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

### Getting `axis` right {#getting-axis-right}

`axis` దాదాపు అందరినీ తికమక పెడుతుంది. ఇలా గుర్తుంచుకోండి: **మీరు చెప్పిన axis మాయమైపోతుంది.**

మన `scores` table shape `(2, 3)`: 2 students, 3 exams.

- `mean(axis=0)` ఆ 2 ని తీసేస్తుంది. 3 numbers మిగులుతాయి, ఒక్కో exam కి ఒకటి.
- `mean(axis=1)` ఆ 3 ని తీసేస్తుంది. 2 numbers మిగులుతాయి, ఒక్కో student కి ఒకటి.

అనుమానం ఉంటే result shape చూడండి. ఒక్కో student కి ఒక number కావాలా? అయితే result లో students ఎంతమందో అన్ని ఉండాలి.

### A real use: searching with NumPy {#a-real-use-searching-with-numpy}

Semantic search అంటే గొప్పగా వినిపిస్తుంది కానీ, కొన్ని వేల texts కి మూడు lines చాలు. ఒక్కో row ఒక help article embedding అనుకుందాం:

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

ఒక్కో line: ప్రతి vector పొడవుని 1 చేయి, `@` తో అన్ని dot products ఒకేసారి తీయి, మంచిదాని నుంచి వరుసలో పెట్టు. Login గురించి ఉన్న రెండు articles గెలిచాయి. `keepdims=True` వల్ల పొడవులు `(3, 1)` column గా ఉంటాయి, అప్పుడు broadcasting ప్రతి row ని దాని సొంత పొడవుతో భాగిస్తుంది.

Vector database (Week 7) చేసే పని కూడా ఇదే. లక్షల rows ఉన్నా fast గా ఉండటానికి కొన్ని tricks వాడుతుంది.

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

### What `groupby` does, step by step {#what-groupby-does-step-by-step}

దీన్ని **split, apply, combine** అంటారు:

1. **Split:** table ని plan బట్టి కుప్పలు చేయి: basic, pro, enterprise.
2. **Apply:** ప్రతి కుప్ప మీద ఒక లెక్క: count, average, sum.
3. **Combine:** జవాబులన్నీ కలిపి కొత్త చిన్న table చేయి.

Table మీద paper forms తో మీరు చేసేది కూడా ఇదే. వ్యాపారంలో చాలా ప్రశ్నలు ఇలాగే ఉంటాయి: **ఒక్కో** team కి ఖర్చు, **ఒక్కో** రోజు errors, **ఒక్కో** product కి rating. "ఒక్కో" అని వినిపిస్తే `groupby` గుర్తుకి రావాలి.

### The merge that quietly multiplies your rows {#the-merge-that-quietly-multiplies-your-rows}

`merge` లో అందరూ పడే ఒక గొయ్యి ఉంది. కలుపుతున్న table లో ఆ key ఒకటి కంటే ఎక్కువసార్లు ఉంటే, rows **రెట్టింపు** అవుతాయి:

```python
orders = pd.DataFrame({"customer": ["Asha", "Ben"], "amount": [100, 50]})
emails = pd.DataFrame({"customer": ["Asha", "Asha", "Ben"], "email": ["a@x.com", "asha@y.com", "b@x.com"]})

joined = orders.merge(emails, on="customer")
print(orders["amount"].sum(), joined["amount"].sum())    # 150 250
```

Asha కి రెండు emails ఉన్నాయి. అందుకే ఆమె order రెండుసార్లు వచ్చింది, revenue report 100 తప్పు. Crash అవ్వలేదు, warning కూడా రాలేదు.

రెండు అలవాట్లు కాపాడతాయి. ప్రతి merge కి ముందు, తర్వాత `len(df)` పోల్చండి. మీరు అనుకున్నది `validate` తో చెప్పండి, అది నిజం కాకపోతే Pandas error ఇస్తుంది:

```python
try:
    orders.merge(emails, on="customer", validate="one_to_one")
except pd.errors.MergeError:
    print("emails has the same customer twice")
```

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

### Clean like a detective, not like a vacuum cleaner {#clean-like-a-detective-not-like-a-vacuum-cleaner}

`dropna()` కొట్టి ముందుకెళ్లిపోవాలనిపిస్తుంది. కానీ data లో ప్రతి ఖాళీ వెనక ఒక కథ ఉంటుంది, ఏం చేయాలో ఆ కథే చెప్తుంది:

| మీకు దొరికింది | కథ ఇది కావచ్చు | ఏం చేయాలి |
|---|---|---|
| 30% `phone` లేవు | ఆ field తప్పనిసరి కాదు | Rows ఉంచి, "phone ఉందా" column కలపండి |
| `monthly_spend` March లో మాత్రమే లేదు | Export పాడైంది | Data మళ్లీ అడగండి. కల్పించకండి |
| Age 999 నాలుగొందల సార్లు | పాత system లో "తెలియదు" కి గుర్తు | Missing గా మార్చండి |
| ఒకే customer కి రోజుకి 5,000 orders | Test account, లేదా bot | తీసేయండి, తీసేశామని రాసుకోండి |

ఆ చివరి అలవాటు, **రాసుకోవడం**, అంచనాల పనికి, నిజమైన పనికి తేడా. ఆరు నెలల తర్వాత మీ మొత్తం, finance వాళ్ల మొత్తం ఎందుకు వేరుగా ఉందని ఎవరో అడుగుతారు. Cleaning steps ని code లోనే ఉంచండి, చేతితో మార్చిన Excel files లో కాదు. అసలు file ని ఎప్పుడూ ముట్టుకోకండి.

### Count what you lose {#count-what-you-lose}

Filters తమ తప్పులని తామే దాచేస్తాయి. అందుకే ప్రతి step ఎంత తీసేసిందో చెప్పేలా చేయండి:

```python
def keep(df, condition, why):
    print(f"{why}: removed {(~condition).sum()} of {len(df)} rows")
    return df[condition]

ages = pd.DataFrame({"age": [34, 29, 999, 41, -3]})
ages = keep(ages, ages["age"].between(0, 120), "impossible age")
# impossible age: removed 2 of 5 rows
```

కొన్ని rows తీసేస్తుందనుకున్న filter ఒక్కసారిగా 60% తీసేస్తే, ఆ సంగతి model train అయ్యాక కాదు, ఈరోజే తెలియాలి.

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

### What happens in `fit` and `predict` {#what-happens-in-fit-and-predict}

`fit` అంటే చదువుకోవడం, `predict` అంటే పరీక్ష అనుకోండి. `fit` లో model ప్రశ్నలని (`X`), జవాబులని (`y`) కలిపి చూసి తన లోపలి numbers సర్దుకుంటుంది. `predict` లో ప్రశ్నలు మాత్రమే ఇస్తాం.

ఏం నేర్చుకుందో చూడొచ్చు. Logistic regression కి ఒక్కో column కి ఒక weight:

```python
model = LogisticRegression().fit(X, y)
print(model.coef_.round(2))
```

Positive weight "churned" వైపు లాగుతుంది, negative దూరంగా లాగుతుంది. ఇక్కడ support tickets weight positive: మన ఆరు rows లో వెళ్లిపోయినవాళ్లు మళ్లీ మళ్లీ సాయం అడిగినవాళ్లే. Spend weight negative, ఎందుకంటే ఎక్కువ ఖర్చుపెట్టేవాళ్లు ఉండిపోయారు.

Model ని ఇలా చదవగలగడం నిజంగా ఒక లాభం. వ్యాపారం తెలిసిన మనిషికి చూపించి "ఇది సరిగ్గా అనిపిస్తోందా?" అని అడగొచ్చు. "లేదు, ఉల్టా ఉంది" అంటే, బహుశా data లో problem దొరికినట్టే. మీ customers కంటే ముందు మీకే దొరికింది.

### Choosing your first model {#choosing-your-first-model}

| మీ పరిస్థితి | దీనితో మొదలుపెట్టండి |
|---|---|
| ప్రతి నిర్ణయాన్నీ వివరించాలి | Logistic లేదా linear regression |
| పెద్దగా tuning లేకుండా మంచి result కావాలి | Random forest |
| Table మీద అన్నిటికంటే మంచి result కావాలి, tuning కి సమయం ఉంది | Gradient boosting |
| 200 rows ఏ ఉన్నాయి | ఏదైనా సింపుల్. Complex models వాటిని బట్టీ పట్టేస్తాయి |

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

### The bug this prevents {#the-bug-this-prevents}

Pipeline లేకపోతే ఎలా తప్పుతుందో చూడండి. లేని spend ని **మొత్తం** table median తో నింపి, తర్వాత training, test గా విడగొట్టారు. ఏం కాదనిపిస్తుంది. కానీ ఆ median లో test rows కూడా ఉన్నాయి, అంటే పరీక్ష పేపర్ లో కొంచెం పుస్తకంలోకి వచ్చేసింది. Test score నిజం కంటే కొంచెం ఎక్కువ కనిపిస్తుంది, ఎంతో చెప్పలేరు.

తర్వాత production. API లో ఇదే పనిని colleague మళ్లీ రాశారు, లేని spend ని 0 తో నింపారు, ఎందుకంటే median సంగతి ఎవరూ చెప్పలేదు. Model ఒక ప్రపంచంలో నేర్చుకుంది, ప్రశ్నలు ఇంకో ప్రపంచం నుంచి వస్తున్నాయి. Crash అవ్వదు. నెలల తరబడి చెప్పకుండా చెత్త జవాబులు ఇస్తుంది.

Pipeline ఉంటే ఈ రెండు bugs రావడమే కుదరదు: median ని `fit` లోపల, training rows నుంచి మాత్రమే నేర్చుకుంటుంది, model ఉన్న file లోనే ఉంటుంది.

### Adding your own step {#adding-your-own-step}

Table తీసుకుని table ఇచ్చే ఏ function అయినా ఒక step కావచ్చు:

```python
from sklearn.preprocessing import FunctionTransformer

def add_ratio(df):
    return df.assign(tickets_per_month=df["support_tickets"] / df["tenure_months"].clip(lower=1))

print(add_ratio(pd.DataFrame({"support_tickets": [6], "tenure_months": [3]})))
#    support_tickets  tenure_months  tickets_per_month
# 0                6              3                2.0
step = FunctionTransformer(add_ratio)
```

`("ratio", step)` ని `"preprocess"` ముందు పెట్టి, కొత్త column పేరుని `numeric_cols` లో కలపండి. ఇక production లో ఎవరూ మర్చిపోలేరు.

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

### Reading the confusion matrix {#reading-the-confusion-matrix}

`confusion_matrix` నాలుగు numbers ని చతురస్రంలో ఇస్తుంది. ఇలా వచ్చింది అనుకుందాం:

```text
[[290  20]
 [ 30  60]]
```

Rows నిజం, columns model చెప్పింది. అంటే:

| | Model "ఉంటారు" అంది | Model "వెళ్తారు" అంది |
|---|---|---|
| **నిజంగా ఉన్నారు** | 290 సరైనవి | 20 false alarms |
| **నిజంగా వెళ్లారు** | 30 మిస్ | 60 పట్టుకుంది |

ఇప్పుడు scores మీరే లెక్కేయండి:

- **Accuracy:** (290 + 60) ÷ 400 = 88%
- **Precision:** flag చేసిన 80 మందిలో నిజంగా వెళ్లినవాళ్లు 60 = 75%
- **Recall:** వెళ్లిపోయిన 90 మందిలో పట్టుకున్నది 60 = 67%

దీన్ని ఎవరికైనా అర్థమయ్యే మాటలో చెప్పండి: "ఈ list లో ఉన్న 80 మందికి ఫోన్ చేస్తే, 60 మంది నిజంగా వెళ్లిపోబోతున్నవాళ్లే. కానీ ఇంకో 30 మందిని మనం మిస్ అవుతాం." Meeting లో ఏ score కంటే ఈ మాటే ఎక్కువ పనికొస్తుంది.

### Which mistakes does your model make? {#which-mistakes-does-your-model-make}

Numbers తర్వాత నిజమైన rows చూడండి. Model ని అన్నిటికంటే తొందరగా బాగుచేసే అలవాటు ఇదే:

```python
mistakes = X_test.assign(truth=y_test, guess=predictions).query("truth != guess")
print(mistakes.head())
```

ఇరవై చదివి, ఏదైనా pattern ఉందా చూడండి. అందరూ కొత్త customers ఆ? అందరూ ఒకే region ఆ? ప్రతి pattern మీకు ఒక పని: లేని column, తప్పు label, లేదా ఎక్కువ examples కావాల్సిన group.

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
