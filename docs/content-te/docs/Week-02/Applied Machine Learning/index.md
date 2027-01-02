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

### Why this table saves projects {#why-this-table-saves-projects}

ఈ table లేకపోతే ఎలా తప్పుతుందో చూడండి. ఏ customers వెళ్లిపోతారో చెప్పే model ని ఒక team కట్టింది. రెండు నెలల తర్వాత 85% accuracy వచ్చింది, గర్వంగా customer team కి చూపించారు. "బాగుంది, దీనితో మేం ఏం చేయాలి?" అన్నారు వాళ్లు. Discount ఇవ్వాలంటే manager ఒప్పుకోవాలి. పైగా customer వెళ్లిపోయే రోజే prediction వస్తోంది, ఫోన్ చేసినా లాభం లేదు.

Algorithm బాగానే ఉంది. **Framing** తప్పు: ఏ నిర్ణయం లేదు, సమయం కూడా తప్పు. ఈ table తో పది నిమిషాలు గడిపితే రెండూ ముందే తెలిసేవి.

Problem సరిగ్గా పెట్టుకున్నామా అని చూడటానికి మూడు చిన్న పరీక్షలు:

1. **ఈ sentence పూర్తి చేయండి:** "Score ఎక్కువ ఉంటే, *[ఎవరు]* *[ఎంత సమయంలో]* *[ఏం చేస్తారు]*."
2. **అదే సమాచారంతో మనిషి చేయగలడా?** అవే columns చూసి expert కూడా ఊహించాల్సి వస్తే, model కూడా అంతే.
3. **Perfect model ఉంటే ఎంత లాభం?** ప్రతి fraud పట్టుకున్నా ఏడాదికి $2,000 మాత్రమే మిగిలితే, ఒక సింపుల్ rule చాలు.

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

### Boosting, one step at a time {#boosting-one-step-at-a-time}

"ప్రతి tree మిగిలిన తప్పుని సరిచేస్తుంది" అనేది numbers తో చూస్తే తేలిక. Delivery సమయం చెప్పాలి, ఒక order కి నిజంగా **50 నిమిషాలు** పట్టింది అనుకుందాం:

| Step | ఇప్పటిదాకా prediction | ఇంకా ఎంత తక్కువ | తర్వాతి చిన్న tree కలిపేది |
|---|---|---|---|
| Average తో మొదలు | 30 | 20 | +6 |
| Tree 1 తర్వాత | 36 | 14 | +4 |
| Tree 2 తర్వాత | 40 | 10 | +3 |
| Tree 3 తర్వాత | 43 | 7 | … |

ప్రతి tree **ఇంకా మిగిలినదాన్ని** మాత్రమే చూసి, అందులో కొంత భాగమే సరిచేస్తుంది. ఆ భాగమే learning rate. చిన్న చిన్న సవరణలు కాబట్టి ఏ ఒక్క tree కూడా పెద్ద నష్టం చేయలేదు, వందల trees కలిస్తే చాలా ఖచ్చితంగా వస్తుంది. ఒక వ్యాసాన్ని పది మంది editors చూసినట్టు: ఎవరూ మొత్తం తిరిగి రాయరు, ఒక్కొక్కరూ కొన్ని తప్పులు దిద్దుతారు, చివరికి బాగా తయారవుతుంది.

Tables మీద ఇది neural networks ని ఎందుకు దాటేస్తుంది? Columns రకరకాలుగా ఉంటాయి (dollars, దేశాలు, రోజులు). పనికొచ్చే patterns కూడా "$900 పైన **ఇంకా** కొత్త account" లాగా ఒక్కసారిగా మారేవి. Trees అడిగేది సరిగ్గా ఇలాంటి yes/no ప్రశ్నలే.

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

### One row, before and after {#one-row-before-and-after}

ఒక్క payment pipeline లోంచి ఎలా వెళ్తుందో చూద్దాం:

| Column | ముందు | తర్వాత |
|---|---|---|
| `amount` | 250 | 1.8 (సగటు payment కంటే 1.8 standard deviations పైన) |
| `account_age_days` | లేదు | 0 (median, scale అయ్యాక), **దాంతో పాటు** కొత్త column: "లేదు" = 1 |
| `country` | "IN" | "country = IN" column లో 1, మిగతా దేశాలన్నిటిలో 0 |
| `device` | "smart fridge" (ఎప్పుడూ చూడలేదు) | అన్ని device columns లో 0 |

దేశాలకి 1, 2, 3 అని numbers ఎందుకు ఇవ్వం అనేది మూడో row చెప్తుంది. అలా ఇస్తే linear model, country 3 అంటే country 1 కి "మూడు రెట్లు" అనుకుంటుంది. అర్థం లేని మాట. One-hot encoding అన్నిటినీ సమానంగా, విడిగా ఉంచుతుంది.

### Where good features come from {#where-good-features-come-from}

కొత్త algorithm కంటే కొత్త columns ఎక్కువ సాయపడతాయి. అనుభవం ఉన్న మనిషి ఏం చూస్తాడో అడగండి. Fraud పట్టుకునే ఆయన ఇలా అంటాడు: "మామూలుగా $20 ఖర్చుపెట్టే మనిషి ఒక్కసారిగా $900 పెడితే వింతే." అదే column చేయండి:

- `amount ÷ ఈ customer సగటు amount`
- గత గంటలో ఎన్ని payments
- Delivery దేశం, card దేశం వేరా?
- Password మార్చి ఎన్ని నిమిషాలైంది

ఒక్కోటి మనిషి అనుభవాన్ని number గా మారుస్తుంది. ఒక్కోదానికి సమయం మాత్రం చూసుకోండి: "గత గంటలో payments" అంటే ఈ payment కంటే **ముందు** జరిగినవి మాత్రమే లెక్కపెట్టాలి.

---

## 4. Rare Events (Class Imbalance) {#4-rare-events-class-imbalance}

Fraud 2% మాత్రమే ఉంటే, దాన్ని పట్టించుకోకుండానే model మంచి మార్కులు తెచ్చుకోవచ్చు. ఈ వరుసలో try చేయండి:

1. **సరైన కొలత వాడండి:** precision, recall, average precision. చాలాసార్లు ఇదొక్కటే చాలు.
2. **Decision threshold మార్చండి** (section 6).
3. **అరుదైనవాటికి ఎక్కువ weight ఇవ్వండి**, ఉదా. `class_weight="balanced"`.
4. **Resample చేయండి:** మామూలువి తగ్గించండి, లేదా అరుదైనవి పెంచండి. SMOTE ఉన్న examples ని కలిపి కొత్త అరుదైన examples తయారుచేస్తుంది.

3, 4 **probabilities ని పాడుచేస్తాయి**. ఆ తర్వాత "30%" అంటే నిజంగా 30% కాదు. ఇంకోటి, **training data ని మాత్రమే** resample చేయండి. ఒకే example copies training లో, test లో రెండిట్లో ఉంటే మీ score కట్టుకథ.

### See the distortion yourself {#see-the-distortion-yourself}

Rare class కి ఎక్కువ weight ఇచ్చినప్పుడు, ఇవ్వనప్పుడు అదే model ని చూద్దాం:

```python
for weight in (None, "balanced"):
    m = HistGradientBoostingClassifier(class_weight=weight, random_state=42).fit(X_train, y_train)
    p = m.predict_proba(X_val)[:, 1]
    print(f"{str(weight):9} average probability {p.mean():.3f}   average precision {average_precision_score(y_val, p):.2f}")
print("real fraud rate", round(y_val.mean(), 3))
# None      average probability 0.019   average precision 0.42
# balanced  average probability 0.186   average precision 0.35
# real fraud rate 0.024
```

సగటు probability ని నిజమైన fraud శాతంతో పోల్చండి. మామూలు model దానికి దగ్గరగా ఉంది. Weight ఇచ్చిన model మాత్రం fraud నిజం కంటే దాదాపు పది రెట్లు ఎక్కువ అనుకుంటోంది, మనమే అలా చెప్పాం కాబట్టి. Payments ని వరుసలో పెట్టడం (average precision) కూడా మెరుగవ్వలేదు. ఇక్కడ ఇంకా తగ్గింది.

అంటే ఇక్కడ weight ఇస్తే model తెలివైనది అవ్వలేదు. Probabilities ని పైకి జరిపింది, అంతే. Threshold తగ్గించినా ఎక్కువ fraud దొరుకుతుంది, అది వివరించడం కూడా తేలిక. అందుకే list లో weights కంటే ముందు threshold ఉంది.

### When you have almost no rare cases {#when-you-have-almost-no-rare-cases}

మొత్తం 40 frauds ఏ ఉంటే ఏ పద్ధతీ కాపాడదు. మెరుగైన దారులు:

- **ఇంకా పోగుచేయండి:** ఇంకా వెనక్కి వెళ్లి చూడండి, లేదా investigation team ని పాత cases అడగండి.
- కొన్ని వందల cases వచ్చేదాకా experts చెప్పిన **rules** వాడండి.
- **Anomalies** వెతకండి (తర్వాతి page), దానికి fraud labels ఏ అక్కర్లేదు.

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

### A sensible two-day plan {#a-sensible-two-day-plan}

Model ని బాగుచేయడానికి రెండు రోజులు ఉంటే, సమయం ఇలా పెట్టాలి:

| ఎప్పుడు | ఏం చేయాలి | మామూలుగా వచ్చే లాభం |
|---|---|---|
| మొదటి రోజు పొద్దున | Model చేసిన ఘోరమైన 50 తప్పులు చదవండి | చాలాసార్లు అన్నిటికంటే ఎక్కువ: తప్పు labels, లేని columns దొరుకుతాయి |
| మొదటి రోజు మధ్యాహ్నం | మూడు నుంచి ఐదు కొత్త features | ఎక్కువ |
| రెండో రోజు పొద్దున | Random search, 30 నుంచి 50 సార్లు | కొద్దిగా నుంచి మధ్యస్థం |
| రెండో రోజు మధ్యాహ్నం | ఒక్కో group కి results చూసి, నేర్చుకున్నది రాయండి | నమ్మకం |

**Early stopping** గురించి రెండు మాటలు, ఎందుకంటే మీరు ఊహించాల్సిన ఒక setting ని ఇది తీసేస్తుంది. Training లో library కొంచెం data పక్కన పెట్టి, ప్రతి కొత్త tree తర్వాత score చూస్తుంది. వరుసగా 10 trees దాకా score పెరగకపోతే ఆపేస్తుంది. Trees తక్కువైతే సరిగ్గా నేర్చుకోలేదు, ఎక్కువైతే బట్టీ పడుతోంది. ఆ మధ్యలో సరైన చోటు ఇదే కనిపెడుతుంది. Scikit-learn లో `early_stopping=True` పెట్టి, `max_iter=1000` తో చాలా trees కి అవకాశం ఇవ్వండి.

Average score ఒక్కటే కాదు, folds మధ్య **తేడా** కూడా చూడండి. Setting A 0.42, setting B 0.43 ఇచ్చి, ఒక్కోటి fold కి fold కి 0.03 మారుతుంటే, మీకు దొరికింది మంచి setting కాదు, noise. సింపుల్ గా ఉన్నదే ఉంచండి.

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

### A shortcut for the threshold {#a-shortcut-for-the-threshold}

మంచి threshold ని ఒక్క line లెక్కతో అంచనా వేయొచ్చు. వదిలేస్తే వచ్చే నష్టం, check చేసే ఖర్చు కంటే ఎక్కువైతేనే flag చేయడంలో అర్థం ఉంది:

```text
probability × $500  >  (1 − probability) × $10
probability  >  10 ÷ (10 + 500)  =  about 0.02
```

Probabilities పూర్తిగా సరైనవైతే 2% పైన ఉన్నవన్నీ flag చేయాలి. మన search 0.04 ఇచ్చింది, ఎందుకంటే నిజమైన model probabilities ఎప్పుడూ perfect కాదు. రెండూ చెప్పేది మాత్రం ఒక్కటే: ఇక్కడ 0.5 పూర్తిగా తప్పు.

Meetings లో ఈ లెక్కని చిన్న పరీక్ష లాగా వాడండి. ఒక case మిస్ అయితే false alarm కంటే 50 రెట్లు నష్టం అంటే, threshold 1/50 దగ్గర ఉండాలి. రెండు తప్పులకీ ఒకే నష్టం అయితే, 0.5 ఏ సరైనది.

### Three zones instead of one line {#three-zones-instead-of-one-line}

నిజమైన systems లో ఒక్క గీత ఉండటం అరుదు:

| Score | ఏం చేయాలి |
|---|---|
| 0.04 కంటే తక్కువ | తనంతట అదే approve |
| 0.04 నుంచి 0.60 | ఫోన్ కి code పంపడం లాంటి రెండో check |
| 0.60 పైన | ఆపేసి, మనిషికి పంపడం |

మధ్యలో ఉన్న zone చాలా విలువైనది. నిజాయితీ ఉన్న customer ని code అడగడం చవక, మోసగాడు మామూలుగా చెప్పలేడు.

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

### Checking calibration by hand {#checking-calibration-by-hand}

Predictions ని buckets లో వేసి, model **చెప్పింది**, నిజంగా **జరిగింది** పోల్చండి:

```python
edges = [0, 0.02, 0.05, 0.2, 0.5, 1.0]
for low, high in zip(edges, edges[1:]):
    inside = (val_scores >= low) & (val_scores < high)
    print(f"{low:.2f}-{high:.2f}: {inside.sum():5} payments, "
          f"said {val_scores[inside].mean():.1%}, really {y_val[inside].mean():.1%}")
# 0.00-0.02:  3524 payments, said 0.6%, really 0.9%
# 0.02-0.05:   290 payments, said 3.0%, really 3.4%
# 0.05-0.20:   126 payments, said 9.4%, really 18.3%
# 0.20-0.50:    28 payments, said 32.9%, really 39.3%
# 0.50-1.00:    32 payments, said 77.4%, really 65.6%
```

ఒక్కో line ని weather forecast లాగా చదవండి. యాభై వేరే వేరే రోజుల్లో "వాన పడే అవకాశం 20%" అన్నారంటే, దాదాపు పది రోజులు వాన పడాలి. ప్రతి bucket లో "said", "really" దగ్గరగా ఉంటే ఆ probability ని లెక్కల్లో వాడొచ్చు. దూరంగా ఉంటే వరుసలో పెట్టడానికి మాత్రమే వాడండి.

మన model తక్కువ scores దగ్గర నిజాయితీగా ఉంది. మూడో line లో మాత్రం తేలిగ్గా తీసుకుంది: 9% అంది, నిజంగా 18% fraud. పైన కొంచెం ఎక్కువ నమ్మకంతో ఉంది. కానీ చివరి రెండు buckets లో దాదాపు 30 payments చొప్పునే ఉన్నాయి. చిన్న buckets అనుకోకుండా అటూ ఇటూ ఊగుతాయి, వాటిని మరీ సీరియస్ గా తీసుకోకండి.

### Explaining one decision to a person {#explaining-one-decision-to-a-person}

తన payment ఎందుకు ఆపారని customer అడిగారు అనుకోండి. "Model 0.71 అంది" అనేది జవాబు కాదు. SHAP ఇలాంటిది ఇస్తుంది:

| Feature | ఎటు లాగింది |
|---|---|
| Amount ఈ customer సగటుకి 12 రెట్లు | +0.38 |
| కొత్త device | +0.21 |
| Delivery దేశం, card దేశం ఒకటే | -0.05 |

ఇప్పుడు మీ colleague ఇలా చెప్పగలరు: "కొత్త device నుంచి మామూలు కంటే చాలా పెద్ద payment వచ్చింది. అది మీరేనా?" అప్పులు ఇవ్వడం లాంటి కొన్ని రంగాల్లో ముఖ్యమైన కారణాలు చెప్పడం మర్యాద మాత్రమే కాదు, చట్టం.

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

### How to hunt for leakage {#how-to-hunt-for-leakage}

Production కి వెళ్లగానే మాయమయ్యే అద్భుతమైన score కి ఎక్కువసార్లు కారణం leakage ఏ. అందుకే ఒక వరుస పెట్టుకోండి:

1. **అన్నిటికంటే బలమైన feature చూడండి.** ఒక్క column ఏ దాదాపు పని అంతా చేస్తుంటే అనుమానించండి. ఆ column ని **ఎప్పుడు** నింపుతారో నింపే మనిషిని అడగండి.
2. **ఆ column ఒక్కదానితోనే train చేయండి.** ఒక్కటే 0.95 తెస్తే, జవాబు దానిలోనే ఉందేమో.
3. **ఒక పాత case ని చేతితో మళ్లీ కట్టండి.** పోయిన March లో ఒక payment తీసుకోండి. అది జరిగిన సెకనులో మీ database లో నిజంగా ఏం ఉంది? Training data లో ఉన్న row తో పోల్చండి.
4. **కొత్త నెల మీద test చేయండి.** Random split కంటే score బాగా పడిపోతే, భవిష్యత్తులోది ఏదో సాయం చేస్తోంది.

### A true-to-life story {#a-true-to-life-story}

X-ray images చూసి pneumonia ని అద్భుతంగా పట్టే model ఒకటి ఉండేది. తర్వాత తెలిసింది: అప్పటికే బాగా జబ్బుగా ఉన్నవాళ్లకి మంచం దగ్గరే **portable** machine తో X-ray తీసేవారు, ఆ images మీద ఒక చిన్న label print అయ్యేది. Model ఆ label చదవడం నేర్చుకుంది. వేరే hospital images ఇస్తే కుప్పకూలింది.

ఎవరూ మోసం చేయలేదు, tests అన్నీ green ఏ. "కానీ దానికి **ఎలా** తెలుసు?" అని అడిగిన మనిషి వల్లే దొరికింది. Result చూసి సంతోషంగా ఉన్నప్పుడు మరీ ముఖ్యంగా ఆ ప్రశ్న అడుగుతూ ఉండండి.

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

తర్వాత **Unsupervised Learning & Anomaly Detection** లో జవాబులు తీసేద్దాం: ఎవరూ label పెట్టని data లో groups ని, వింత cases ని ఎలా వెతకాలో చూద్దాం.
