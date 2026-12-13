---
title: "Applied Machine Learning"
description: "ML ని నిజమైన సమస్యలకి వాడటం: gradient boosting, అరుదైన events, tuning, thresholds, calibration, forecasting, recommendations."
weight: 34
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Model train చేయడం వచ్చు, `fit()` లోపల ఏం జరుగుతుందో కూడా తెలుసు. ఈ page tutorial కి, నిజమైన job కి మధ్య ఉన్న తేడా గురించి. Tutorial లో data శుభ్రంగా ఉంటుంది, classes సమానంగా ఉంటాయి, మంచి score వస్తే చాలు. Job లో 2% customers మాత్రమే fraud చేస్తారు, data లో జవాబు పొరపాటున leak అయి ఉంటుంది, score ఎవరూ అడగరు. **డబ్బు నష్టం తగ్గించమని** అడుగుతారు.

Cooking class లో అన్నీ కొలిచి చేతికి ఇస్తారు. ఇంట్లో అయితే fridge సగం ఖాళీ, budget తక్కువ, అందరూ ఆకలితో ఉన్నారు. రెండిటికీ వంట రావాలి, కానీ ఇంట్లో వండాలంటే **ఆలోచన** కూడా కావాలి.

**Fraud payments పట్టుకోవడం** అనే ఒకే example తో వెళ్దాం. తర్వాత forecasting, recommendations చూద్దాం.

| Sections | ప్రశ్న |
|---|---|
| 1–2 | అసలు ఏం చెప్పాలి? పనిచేసే అతి సింపుల్ దారి ఏది? |
| 3–5 | గజిబిజి columns, అరుదైనవి, tuning ఎలా? |
| 6–7 | Score నుంచి నిర్ణయం ఎలా? దాన్ని నమ్మొచ్చా? |
| 8–9 | Forecasting, recommendations సంగతేంటి? |
| 10 | నిజ జీవితంలో నా model ఎందుకు fail అవుతుంది? |

Examples scikit-learn తో ఉన్నాయి: `pip install scikit-learn pandas`.

---

## 1. Frame the Problem First {#1-frame-the-problem-first}

Business అడిగేదాన్ని, model చెప్పగలిగే ప్రశ్నగా మార్చండి:

| ప్రశ్న | Fraud example |
|---|---|
| ఏ **నిర్ణయం** మారుతుంది? | Payment ని మనిషి check చేయాలా, వదిలేయాలా |
| ఏం చెప్పాలి? | 60 రోజుల్లో ఈ payment ని ఎవరైనా fraud అని చెప్తారా? |
| **ఎప్పుడు** చెప్పాలి? | Payment ఒప్పుకోకముందే |
| **ఆ సమయానికి** మనకి ఏం తెలుసు? | Amount, country, పాత history. తర్వాత వచ్చే complaint *తెలియదు* |
| ఒక్కో తప్పుకి ఎంత ఖర్చు? | Fraud miss అయితే దాదాపు $500. తప్పుడు alarm అయితే దాదాపు $10 (check చేసే టైమ్) |
| ఇప్పుడున్న పద్ధతి ఎలా ఉంది? | సింపుల్ rules, 40% దాకా పట్టుకుంటున్నాయి |

చివరి row మీ **baseline**. ఇప్పుడున్న rules కంటే బాగా చేయని model ని నడపడం దండగ.

---

## 2. Start Simple, Then Use Boosting {#2-start-simple-then-use-boosting}

Table data కి ఈ వరుస బాగుంటుంది:

1. **Model లేకుండా:** ఒక rule, లేదా "ఎప్పుడూ average చెప్పు"
2. **Logistic లేదా linear regression:** fast, వివరించడం సులువు
3. **Gradient boosting:** tables కి మామూలుగా ఇదే అన్నిటికంటే బలమైనది

ముందు page గుర్తుందా? **Gradient boosting** చిన్న trees ని ఒకదాని తర్వాత ఒకటి కడుతుంది, ప్రతి కొత్త tree మిగిలిన తప్పులు సరిచేస్తుంది. Popular libraries: **XGBoost**, **LightGBM**, **CatBoost**. Scikit-learn లో ఉన్న `HistGradientBoosting` models కూడా ఇదే ఆలోచన, విడిగా ఏమీ install చేయక్కర్లేదు.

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

(Library version ని బట్టి numbers కొంచెం మారొచ్చు.)

ఇక్కడ accuracy కాదు, **average precision** వాడాం. ఎందుకంటే "ఎప్పుడూ fraud కాదు" అని చెప్పినా దాదాపు 98% accuracy వస్తుంది, ఒక్కటి కూడా పట్టుకోదు. Average precision అరుదైనవాటిని పట్టుకుంటేనే మార్కులు ఇస్తుంది. గుడ్డిగా ఊహిస్తే దాదాపు 0.02 మాత్రమే వస్తుంది.

---

## 3. Preparing Columns Properly {#3-preparing-columns-properly}

| Column రకం | మామూలుగా ఏం చేస్తారు? |
|---|---|
| Numbers | లేనివి నింపండి. Linear models కి scale చేయండి, trees కి అక్కర్లేదు |
| కొన్ని categories (country) | **One-hot encoding**: ఒక్కోదానికి ఒక అవును/కాదు column |
| చాలా categories (shop ID) | Boosting library కే వదిలేయండి, లేదా **target encoding** |
| Dates | గంట, వారం రోజు, పోయినసారి నుంచి ఎన్ని రోజులు |
| Text | Embeddings (Week 6) |
| Value లేకపోవడం | అదే ఒక్కోసారి signal. "లేదు" అని చెప్పే column కలపండి |

**Target encoding** అంటే category బదులు దాని average result పెట్టడం. ఉదా. "shop 17 లో 3% fraud." చాలా బాగా పనిచేస్తుంది. కానీ ఒక row సొంత జవాబు కూడా ఆ average లో ఉంటే, జవాబు leak అయినట్టే. Scikit-learn లో `TargetEncoder` వాడండి, training లో ఇది జరగకుండా చూసుకుంటుంది.

### Preparation ని pipeline లోపల పెట్టండి {#put-preparation-inside-a-pipeline}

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

ఇప్పుడు ఒక్క object అన్నీ చేస్తుంది. రెండు పాత bugs రాకుండా ఆపుతుంది:

- **Leakage:** medians, averages అన్నీ training data నుంచి మాత్రమే నేర్చుకుంటుంది, cross-validation లో కూడా.
- **Training-serving skew:** production లో కూడా సరిగ్గా అవే steps (Week 3).

`handle_unknown="ignore"` ఉంది కాబట్టి, production లో కొత్త country వచ్చినా service పడిపోదు.

---

## 4. Rare Events (Class Imbalance) {#4-rare-events-class-imbalance}

Fraud 2% మాత్రమే ఉంటే, దాన్ని పట్టించుకోకుండానే model మంచి మార్కులు తెచ్చుకోవచ్చు. ఈ వరుసలో try చేయండి:

1. **సరైన కొలత వాడండి:** precision, recall, average precision. చాలాసార్లు ఇదొక్కటే చాలు.
2. **Decision threshold మార్చండి** (section 6).
3. **అరుదైనవాటికి ఎక్కువ weight ఇవ్వండి**, ఉదా. `class_weight="balanced"`.
4. **Resample చేయండి:** మామూలువి తగ్గించండి, లేదా అరుదైనవి పెంచండి. SMOTE ఉన్న examples ని కలిపి కొత్త అరుదైన examples తయారుచేస్తుంది.

3, 4 **probabilities ని పాడుచేస్తాయి**. ఆ తర్వాత "30%" అంటే నిజంగా 30% కాదు. ఇంకోటి, **training data ని మాత్రమే** resample చేయండి. ఒకే example copies training లో, test లో రెండిట్లో ఉంటే మీ score కట్టుకథ.

---

## 5. Tuning Without Wasting Days {#5-tuning-without-wasting-days}

Training కి ముందు మీరు పెట్టే settings ని **hyperparameters** అంటారు. Gas మంట ఎంత, ఎన్ని నిమిషాలు అన్నట్టు. Gradient boosting కి కొన్నే ముఖ్యం:

| Setting | ఏం చేస్తుంది? |
|---|---|
| Learning rate | చిన్న అడుగులకి ఎక్కువ trees కావాలి, కానీ చాలాసార్లు result బాగుంటుంది |
| ఎన్ని trees | **Early stopping** వాడండి, తనే కనిపెడుతుంది |
| Tree సైజు (leaves లేదా depth) | పెద్ద trees ఎక్కువ నేర్చుకుంటాయి, తొందరగా overfit కూడా అవుతాయి |
| ఒక leaf లో కనీసం ఎన్ని samples | గజిబిజి data కి ఎక్కువ పెడితే safe |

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

ప్రతి combination try చేయడం కంటే **random search** మామూలుగా మంచిది. **Optuna** ఇంకో అడుగు ముందుకు వేస్తుంది: ముందు results చూసి, తర్వాత ఏది try చేయాలో ఎంచుకుంటుంది.

Tuning మీద మరీ ఎక్కువ టైమ్ పెట్టకండి. Perfect setting కంటే మంచి **features**, శుభ్రమైన labels ఎక్కువ సహాయం చేస్తాయి. ఇంకోటి, validation data చూసి మీరు చేసే ప్రతి choice వల్ల, దాని score నిజం కంటే కొంచెం బాగా కనిపిస్తుంది. అందుకే test set ని **ఒక్కసారే**, చివర్లో వాడతాం.

---

## 6. From Scores to Decisions {#6-from-scores-to-decisions}

Model 0 నుంచి 1 మధ్య score ఇస్తుంది. గీత ఎక్కడ గీయాలో ఎవరో ఒకరు నిర్ణయించాలి. 0.5 అనేది అలవాటు మాత్రమే, ఇక్కడ అది ఖరీదైన అలవాటు:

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

**అదే model**, కానీ ఖర్చు దాదాపు 40% తగ్గింది. మళ్లీ train చేయలేదు, గీత మార్చాం అంతే.

Threshold అంత తక్కువ ఎందుకు? Fraud miss అయితే తప్పుడు alarm కంటే 50 రెట్లు ఖర్చు. కాబట్టి కొంచెం అనుమానం వచ్చినా check చేయడమే లాభం.

నిజమైన teams కి హద్దులు కూడా ఉంటాయి. Check చేసేవాళ్లు రోజుకి 100 payments మాత్రమే చూడగలిగితే, **ఎక్కువ score ఉన్న 100** పంపండి.

---

## 7. Can You Trust the Probability? {#7-can-you-trust-the-probability}

Model చెప్పే probability నిజంతో సరిపోతే, దాన్ని **calibrated** అంటారు. 10% అని చెప్పిన payments లో, నిజంగా 100 కి దాదాపు 10 fraud అవ్వాలి. వాతావరణ శాఖ "70% వాన" అన్న రోజుల్లో, నిజంగా 10 లో 7 రోజులు వాన పడాలి కదా, అలా.

| Score తో మీరు ఏం చేస్తున్నారు? | Calibration కావాలా? |
|---|---|
| List ని sort చేయడం, top 100 తీసుకోవడం | అంతగా అక్కర్లేదు, వరుస సరిపోతుంది |
| ఎంత నష్టం రావచ్చో లెక్క: `probability × amount` | **కావాలి** |
| "80% అవకాశం" అని మనిషికి చూపించడం | **కావాలి** |

Scikit-learn లో `CalibrationDisplay` తో చూడండి, `CalibratedClassifierCV` తో సరిచేయండి.

**ఎందుకు అలా చెప్పిందో వివరించడం.** **SHAP** (Week 3) ప్రతి feature score ని ఎంత పైకి, కిందకి నెట్టిందో చూపిస్తుంది. కానీ అది **model** గురించి చెప్తుంది, ప్రపంచం గురించి కాదు. "గొడుగు ఉంది" అనే feature వాన ని బాగా చెప్తుంది. అలా అని గొడుగులు నిషేధిస్తే వాన ఆగదు కదా.

---

## 8. Forecasting {#8-forecasting}

Forecasting అంటే **కాలంతో** మారే number ని ముందే చెప్పడం, ఉదా. రేపటి sales. ఇక్కడ ఒక తేడా ఉంది: **వరుస ముఖ్యం**.

❌ Random split: model శుక్రవారం మీద train అయి, బుధవారం మీద test అవుతుంది. భవిష్యత్తు ముందే చూసేసింది.

✅ Time split: గతం మీద train, ఆ తర్వాత కాలం మీద test. ముందుకి జరిగి మళ్లీ చేయండి.

```text
train [Jan ─ Mar]  test [Apr]
train [Jan ─ Apr]  test [May]
train [Jan ─ May]  test [Jun]
```

ఎప్పుడూ **seasonal baseline** తో మొదలుపెట్టండి: "పోయిన వారం ఎంతో, ఈ వారం కూడా అంతే." దీన్ని ఓడించడం అనుకున్నంత సులువు కాదు:

```python
def mae(actual, predicted):
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)

last_week = [100, 102, 98, 105, 130, 180, 170]      # Monday to Sunday
this_week = [104, 100, 101, 109, 128, 187, 174]

print(round(mae(this_week, last_week), 1))                         # 3.7   "same as last week"
print(round(mae(this_week, [sum(last_week) / 7] * 7), 1))          # 28.8  "last week's average"
```

`mae` అంటే మనం చెప్పింది సగటున ఎంత తప్పింది అని. ఆదివారం sales ని పోయిన ఆదివారంతో పోల్చడం, వారం average తో పోల్చడం కంటే ఎంత బాగుందో చూడండి.

దీని తర్వాత, time features (7, 28 రోజుల క్రితం values, moving averages, పండుగలు) తో gradient boosting చాలా బాగా పనిచేస్తుంది. ఒకే ఒక regular series ఉంటే ARIMA, exponential smoothing లాంటి పాత పద్ధతులు సరిపోతాయి. ఇప్పుడు **pretrained forecasting models** కూడా ఉన్నాయి, వాటిని మీ baseline తో పోల్చి చూడండి.

ఒక్క number కాకుండా **range** చెప్పండి. "90 నుంచి 120 మధ్య" అంటే, ఎంత stock తెప్పించాలో నిర్ణయించడం సులువు.

---

## 9. Recommendations {#9-recommendations}

| పద్ధతి | ఆలోచన | బలహీనత |
|---|---|---|
| **Popular items** | అందరికీ నచ్చేది చూపించు | మీ కోసం అని ఉండదు, కానీ మంచి baseline |
| **Content-based** | మీకు నచ్చినదానిలాంటిది | కొత్తగా ఆశ్చర్యపరచదు |
| **Collaborative filtering** | మీలాంటివాళ్లకి ఇవి కూడా నచ్చాయి… | కొత్త items, కొత్త users కి history ఉండదు (**cold start**) |
| **రెండు stages** | తొందరగా వందలు వెతికి, తర్వాత జాగ్రత్తగా rank చేయి | నడపాల్సిన భాగాలు ఎక్కువ |

Collaborative filtering అసలు ఆలోచన ఇది: ఒకే మనుషులకి రెండూ నచ్చితే, ఆ రెండు items దగ్గరివి. ఒకే friends కి రెండు సినిమాలూ నచ్చినట్టు.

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

పెద్ద systems **two-stage** design వాడతాయి. ఇది re-ranking ఉన్న RAG (Week 7) లాగే ఉంటుంది: ముందు embeddings మీద fast search, తర్వాత జాగ్రత్తగా ranking. Week 18 లో ఒకటి design చేద్దాం.

**Feedback loop** తో జాగ్రత్త: మీరు చూపించినవే జనం click చేయగలరు. కాబట్టి model తన సొంత choices నుంచే నేర్చుకుంటుంది. ఒకే hotel కి రోజూ వెళ్తే, వేరే hotels బాగున్నాయో లేదో ఎప్పటికీ తెలియదు. అందుకే కావాలనే కొన్ని వేరే items చూపించండి.

---

## 10. Why Good Models Fail in Real Life {#10-why-good-models-fail-in-real-life}

| సమస్య | Example | ఎలా తప్పించుకోవాలి? |
|---|---|---|
| **Leakage** | Fraud జరిగిన *తర్వాతే* నింపే "refund issued" column | ప్రతి feature కి అడగండి: ఆ సమయానికి ఇది మనకి తెలుసా? |
| **తప్పు split** | ఒకే customer training లో, test లో కూడా | Customer ని బట్టి, లేదా time ని బట్టి split చేయండి |
| **తప్పు label** | "ఎవరూ చెప్పలేదు" అంటే "fraud కాదు" అని కాదు | Label పెట్టే ముందు సరిపడా కాలం ఆగండి |
| **Average తప్పుని దాచడం** | మొత్తం 90%, కొత్త customers కి 55% | **ప్రతి గుంపు** ని విడిగా కొలవండి |
| **ప్రపంచం మారడం** | మోసగాళ్లు కొత్త దారులు వెతుకుతారు | గమనిస్తూ ఉండండి, మళ్లీ train చేయండి (Week 3) |
| **ఎవరూ వాడకపోవడం** | Score వస్తుంది, ఎవరూ చూడరు | Training కి ముందే ఏ నిర్ణయానికి వాడతారో ఒప్పుకోండి |

**Result నమ్మలేనంత బాగుంటే, ముందు leakage కోసం వెతకండి.** Fraud మీద 0.99 average precision వస్తే పండగ చేసుకోకండి. అది ఏదో తేడా ఉందని చెప్పే clue.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Framing** | ఏ నిర్ణయం, ఏ సమయం, తప్పుకి ఎంత ఖర్చు, ముందే తేల్చుకోండి |
| **Baselines** | సింపుల్ rule ని ఓడించకపోతే production కి పంపకండి |
| **Gradient boosting** | Table data కి మామూలుగా గెలిచేది ఇదే |
| **Pipelines** | Preparation, model ఒకే object, leakage లేకుండా |
| **Imbalance** | ముందు సరైన కొలత, తర్వాత threshold, తర్వాత weights |
| **Threshold** | ఖర్చులని బట్టి ఎంచుకోండి, 0.5 దగ్గర వదిలేయకండి |
| **Calibration** | Probability నే నేరుగా వాడితే కావాలి |
| **Forecasting** | భవిష్యత్తు మీద train చేయకండి, "పోయిన వారం లాగే" ని తక్కువ అనుకోకండి |
| **Recommendations** | తొందరగా కొన్ని వెతికి, జాగ్రత్తగా rank చేయండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Model అనేది ఒక నిర్ణయంలో ఒక భాగం మాత్రమే.** సమస్యని సరిగ్గా అర్థం చేసుకోవడం, leakage రాకుండా చూడటం, సరైన threshold ఎంచుకోవడం, ఇవి చాలాసార్లు algorithm కంటే ముఖ్యం.

తర్వాత **Deep Learning with PyTorch** లో, images, మాటలు, భాష వెనక ఉన్న models చూద్దాం: neural networks. Gradients లెక్కలన్నీ PyTorch మన కోసం చేసేస్తుంది.
