---
title: "ML & MLOps Engineer Interview Guide"
description: "ML, MLOps Engineer interviews కి సిద్ధపడదాం: ML basics, coding, pipelines, drift, scenarios, portfolio project."
weight: 175
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ రెండు roles పక్కపక్కనే పనిచేస్తాయి, చిన్న companies లో తరచుగా ఒకే మనిషి చేస్తారు:

| | ML Engineer | MLOps Engineer |
|---|---|---|
| **ముఖ్యమైన ప్రశ్న** | Model సమస్యని తీరుస్తుందా? | దాన్ని మళ్లీ మళ్లీ నమ్మకంగా నడపగలమా? |
| **రోజూ పని** | Features, training, evaluation | Pipelines, registry, deployment, monitoring |
| **Interviews లో దృష్టి** | ML basics, coding, ML system design | Pipelines, Kubernetes, CI/CD, failures |

**Car company** తో పోల్చండి. ML engineer engine design చేస్తారు. దాన్ని తయారుచేసే factory, quality checks, లోపం ఉన్న cars ని వెనక్కి పిలిచే పద్ధతిని MLOps engineer కడతారు.

ఈ page రెండు సగాలూ చదవండి. Deployment అర్థమైన ML engineer, leakage అర్థమైన MLOps engineer వెంటనే ప్రత్యేకంగా కనిపిస్తారు.

> **ఈ page ఎలా వాడాలి:** జవాబుని మూసి, మీ జవాబు గట్టిగా చెప్పి, తర్వాత పోల్చండి. Interview మామూలుగా English లోనే ఉంటుంది కాబట్టి ప్రశ్నలని English లోనే ఉంచాం. జవాబు ఇక్కడ అర్థం చేసుకుని, English లో చెప్పడం ప్రాక్టీస్ చేయండి. LLM విషయాలకి, ఈ వారం చివరి page **Interview Preparation & Capstone** చూడండి.

> **"AI/ML Engineer" కి apply చేస్తున్నారా?** ఆ పేరుకి మామూలుగా అర్థం ఈ page **తో పాటు** LLMs కూడా. ML సగం ఇక్కడ, RAG, fine-tuning, evals ని **Interview Preparation & Capstone** లో సిద్ధం చేసుకోండి.

---

## 1. Topic Map {#1-topic-map}

| విషయం | ఎక్కడ చదవాలి? |
|---|---|
| Python, SQL, statistics, algorithms | Week 2 |
| Framing, imbalance, tuning, thresholds | Week 2: Applied Machine Learning |
| Clustering, PCA, anomaly detection | Week 2: Unsupervised Learning & Anomaly Detection |
| Neural networks | Week 2: Deep Learning with PyTorch |
| Text classification, NER, BERT | Week 2: Natural Language Processing (NLP) |
| Experiment tracking, registry, versioning | Week 3: ML Lifecycle & Experiment Tracking |
| Serving, ML కి CI/CD | Week 3 |
| Pipelines, Airflow, Spark, Kafka | Week 3: Data Engineering & Orchestration for ML |
| Drift, feature stores, explainability | Week 3: Data Validation & Monitoring |
| Canary, shadow, A/B tests | Week 5 |
| Distributed training, KServe, Kubeflow | Week 13 |
| Fine-tuning, LoRA, distillation | Week 14 |
| ML design ప్రశ్నలు | Week 18: Machine Learning System Design |

---

## 2. Machine Learning Basics {#2-machine-learning-basics}

**"Explain the bias–variance trade-off."**

మరీ సింపుల్ model అసలు తీరుని పట్టుకోలేదు: high bias, training, test data రెండిటి మీదా చెడ్డది. మరీ ఎక్కువ వంగే model noise ని బట్టీ పడుతుంది: high variance, training data మీద అద్భుతం, test data మీద చెడ్డది. Validation data, regularization, ఎక్కువ data తో మధ్య చోటు వెతుకుతాం. అసలు చదవని student, అర్థం కాకుండా బట్టీ పట్టిన student, ఇద్దరూ కొత్త ప్రశ్న వస్తే తడబడతారు అన్నట్టు.

**"Your training score is 99% and your test score is 75%. What do you do?"**

Overfitting లా ఉంది. కానీ ముందు రెండు sets ఒకే రకం data నుంచి వచ్చాయా అని చూస్తాను. తర్వాత: ఎక్కువ data, సింపుల్ model, regularization, early stopping, బలం లేని features తగ్గించడం.

**"Precision or recall?"**

ఏ తప్పు ఖరీదైనదో దాని మీద ఆధారపడుతుంది. Cancer screening లో ఒక case వదిలేయడం ఘోరం, కాబట్టి recall ఎక్కువ ముఖ్యం. Spam filter లో నిజమైన email పోవడం ఎక్కువ చెడ్డది, కాబట్టి precision ఎక్కువ ముఖ్యం.

```python
tp, fp, fn, tn = 40, 20, 10, 930          # 1,000 cases, 50 of them truly positive

precision = tp / (tp + fp)                # of those we flagged, how many were right?
recall = tp / (tp + fn)                   # of the real ones, how many did we find?
f1 = 2 * precision * recall / (precision + recall)
accuracy = (tp + tn) / 1000

print(f"{precision:.2f} {recall:.2f} {f1:.2f} {accuracy:.2f}")   # 0.67 0.80 0.73 0.97
```

Accuracy 97%, అయినా మన alarms లో మూడో వంతు తప్పుడువి, నిజమైన cases లో ఐదో వంతు వదిలేశాం.

**"How do you handle imbalanced data?"**

ముందు average precision లాంటి సరైన కొలత. తర్వాత ఖర్చుల బట్టి threshold. తర్వాత training data మీద మాత్రమే class weights, resampling, ఇవి probabilities ని వంకర చేస్తాయని గుర్తుంచుకుని.

**"What's data leakage? Give an example."**

Predict చేసే సమయానికి లేని సమాచారాన్ని training వాడటం. ఉదా. cancellations ని predict చేసే model లో "cancellation reason" column. అనుమానం వచ్చేంత ఎక్కువ score మామూలు గుర్తు. Exam కి ముందే question paper చూసినట్టు.

**"Random forest vs gradient boosting?"**

Forest చాలా trees ని **విడివిడిగా** train చేసి, వాటి సగటు తీసుకుంటుంది: గట్టిది, tuning తక్కువ. Boosting trees ని **ఒకదాని తర్వాత ఒకటి** train చేస్తుంది, ఒక్కోటి ముందు తప్పులు సరిచేస్తుంది: మామూలుగా ఎక్కువ accurate, కానీ overfit అవ్వడం సులువు.

**"L1 vs L2 regularization?"**

రెండూ పెద్ద weights కి శిక్ష వేస్తాయి. L1 కొన్నిటిని సరిగ్గా సున్నాకి తేగలదు, అప్పుడు ఆ features పోతాయి. L2 అన్నిటినీ చిన్నవి చేస్తుంది.

**"How do you choose k in k-means?"**

కొన్ని values ని silhouette score తో పోల్చి, వేరే random seeds తో కూడా అవే groups వస్తున్నాయా అని చూస్తాను. తర్వాత ఒక్కో group ని మనుషులు వివరించి, వాడగలరా అని అడుగుతాను. k-means దూరం కొలుస్తుంది కాబట్టి ముందు columns ని scale చేస్తాను.

**"How would you detect anomalies without labels?"**

మామూలుగా ఎలా ఉంటుందో నేర్చుకుంటాను: ఒక్క number కి median మీద ఆధారపడిన threshold, చాలా numbers కలిపి అయితే isolation forest. Team చూడగలిగినన్ని alarms వచ్చేలా సర్దుతాను. వాళ్లు చూసినవాటికి labels పెట్టిస్తాను, తర్వాత వాటితో అసలైన classifier train చేయొచ్చు.

**"Would you use an LLM to classify two million texts a day?"**

మొదలుపెట్టడానికి, labels తయారుచేయడానికి అవును. మొత్తం సంఖ్యకి బహుశా కాదు. Check చేసిన labels మీద చిన్న model train చేస్తాను, ఉదా. embeddings తో logistic regression, లేదా fine-tune చేసిన BERT లాంటి model. దానికి నమ్మకం లేనివి మాత్రమే LLM కి పంపుతాను.

**"How do you know a difference between two models is real?"**

అవే test examples మీద పోల్చి, confidence interval లెక్కించాలి, ఉదా. bootstrapping తో. 200 examples మీద 0.5% లాభం బహుశా అదృష్టమే (Week 2).

---

## 3. Coding & SQL {#3-coding--sql}

మామూలు Python, కొంచెం SQL, కొన్నిసార్లు "ఈ algorithm ని మొదటి నుంచి రాయండి" అని అడుగుతారు. తరచుగా అడిగేవి: k-nearest neighbours, k-means, logistic regression, precision, recall, train/test split.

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

తర్వాత, అడగకముందే దాని బలహీనతలు చెప్పండి: ఎక్కువ examples తో నెమ్మది, scale మీద ఆధారపడుతుంది, సమానంగా వస్తే ఏం చేయాలో స్పష్టంగా లేదు.

మామూలు SQL ప్రశ్న **"each customer's latest order"**, window function తో:

```sql
SELECT customer_id, order_id, amount
FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) AS position
    FROM orders
) AS ranked
WHERE position = 1;
```

---

## 4. MLOps {#4-mlops}

**"What's different between MLOps and DevOps?"**

DevOps లో code మారుతుంది. ML లో **code, data, models** అన్నీ మారతాయి. కాబట్టి data, models కి కూడా versions ఉంచుతాం, వాటి quality test చేస్తాం, release తర్వాత కూడా గమనిస్తూ ఉంటాం, ఎందుకంటే code లో మార్పే లేకుండా model చెడిపోవచ్చు.

**"What must you record to reproduce a model?"**

Code version, సరిగ్గా ఏ data version, parameters, environment (container image), random seed. GPU training లో అయినా చాలా చిన్న తేడాలు ఉండొచ్చు.

**"Explain training-serving skew."**

Training లో features ఒకలా, production లో ఇంకోలా లెక్కించడం, ఉదా. ఒకచోట Pandas, ఇంకోచోట Java. అప్పుడు model తను ఎప్పుడూ train అవ్వని data చూస్తుంది. Fix: ఒకే code, లేదా feature store, అలాగే production లో log చేసిన features ని training వాటితో పోల్చడం.

**"Data drift vs concept drift?"**

Data drift: **inputs** మారతాయి, ఉదా. ఎక్కువమంది చిన్న వయసు customers. Concept drift: **సంబంధం** మారుతుంది, అదే ప్రవర్తనకి ఇప్పుడు వేరే అర్థం. Data drift labels లేకుండా కనిపిస్తుంది. Concept drift మామూలుగా కనిపించదు.

**"What does a feature store do?"**

Training కి, serving కి ఒక్కో feature కి ఒకే నిర్వచనం, పాత తేదీలకి సరైన values, live లో fast గా చూసుకోవడం ఇస్తుంది. కొన్ని models features పంచుకుంటే విలువైనది. ఒక్క model కి తరచుగా మరీ ఎక్కువ.

**"How would you design retraining?"**

Schedule ప్రకారం నడిచే pipeline: data check చేయి, train చేయి, evaluate చేయి, ఈమధ్య data మీద, ముఖ్యమైన గుంపుల మీద live model తో పోల్చు. మెరుగ్గా ఉంటేనే పైకి తీసుకుని, canary ద్వారా release చేయి. పాతదాన్ని సిద్ధంగా ఉంచు.

**"How do you test an ML system?"**

| Test | ఉదాహరణ |
|---|---|
| **Data** | Minus ధరలు లేవు, అనుకున్నన్ని rows ఉన్నాయి |
| **Code** | ఒక్కో feature కి unit tests |
| **Model** | Baseline ని ఓడిస్తుంది, ప్రతి ముఖ్యమైన గుంపులో కూడా |
| **Behavior** | పేరు మాత్రమే మారిస్తే loan నిర్ణయం మారకూడదు |
| **Service** | సరైన format, సరిపడా fast, లేని values ని చూసుకుంటుంది |

**"Batch or real-time?"**

Inputs నెమ్మదిగా మారుతూ, prediction ఎవరికి కావాలో తెలిస్తే batch. Payment లా input ఆ క్షణంలోనే ఉంటే real-time.

**"An Airflow task ran twice. Is that a problem?"**

అవ్వకూడదు. Tasks idempotent గా ఉండాలి: ఆ రోజు data కి కలపకుండా, దాన్ని మార్చాలి. Run తేదీ వాడాలి, "ఈరోజు" ఎప్పుడూ కాదు.

---

## 5. Scenario Questions {#5-scenario-questions}

**"The model was great offline, but the A/B test shows no improvement."**

ఈ వరుసలో చూస్తాను: Test సరిపడా పెద్దదా? Offline లో leakage ఉందా? Production features training వాటితో సరిపోతున్నాయా? Offline metric business లక్ష్యంతో కలిసి ఉందా? Prediction వల్ల users కి కనిపించేది నిజంగా మారిందా?

**"Predictions suddenly look strange. Nothing was deployed."**

బహుశా data మారింది. ఈరోజు features ని గత వారం వాటితో పోల్చుతాను: లేని values, ranges, కొత్త categories. తరచుగా ఒక source table ఆలస్యంగా వచ్చి ఉంటుంది, లేదా ఒక unit మారి ఉంటుంది. Safe default కి గానీ, చివరిసారి బాగున్న features కి గానీ వెనక్కి వెళ్లి, సరిచేసి, వచ్చేసారి pipeline ని ఆపేలా validation check చేరుస్తాను.

**"The nightly training job takes 14 hours and must finish in 6."**

ముందు కొలవాలి: data load చేయడమా, features లెక్కించడమా, train చేయడమా? తర్వాత అతి పెద్ద భాగం సరిచేయాలి: Parquet, తక్కువ columns, కొత్త data మాత్రమే process చేయడం, GPU, ఎక్కువ machines. ప్రతి రాత్రీ అసలు నడవాలా అని కూడా అడుగుతాను.

**"Labels only arrive after 60 days. How do you monitor?"**

ఇప్పుడు అందేది చూడాలి: feature drift, scores ఎలా పంచుకున్నాయో, ఒక్కో నిర్ణయం ఎంత భాగమో. ప్రతి వారం చిన్న sample కి చేత్తో label వేయాలి. Labels రాగానే నిజమైన quality కొలవాలి, ఆ ఆలస్యాన్ని స్పష్టంగా చూపిస్తూ.

**"A business leader wants an LLM for churn prediction."**

ఏ నిర్ణయానికి ఇది సాయపడుతుందో అడుగుతాను. Tables నుంచి predict చేయడానికి gradient boosting చవక, fast, మామూలుగా ఇంకా మంచిది. Support messages చదివి, వాటిని features గా మార్చి LLM సాయపడొచ్చు. వాదించే బదులు, చిన్న పోలిక చేసి చూపిస్తాను.

---

## 6. ML System Design {#6-ml-system-design}

**Machine Learning System Design** లోని పద్ధతి వాడండి: goal, problem, labels, features, model, evaluation, serving, monitoring. 45-minute plan:

| నిమిషాలు | చేయాల్సింది |
|---|---|
| 0–8 | ప్రశ్నలు అడగండి. లక్ష్యం, metric ఒప్పుకోండి |
| 8–13 | Baseline, labels, data |
| 13–25 | మొత్తం system ని సింపుల్ గా గీయండి |
| 25–38 | రెండు భాగాల్లోకి లోతుగా వెళ్లండి |
| 38–45 | Failures, monitoring, తర్వాత ఏం చేస్తారో |

సిద్ధంగా ఉండాల్సిన ప్రశ్నలు: recommendations, fraud, search ranking, forecasting, ad clicks, delivery సమయాలు, content moderation.

---

## 7. A Portfolio Project {#7-a-portfolio-project}

**కాలంతో మారే** data ఉన్న సమస్య ఎంచుకోండి, అప్పుడే retraining కి అర్థం ఉంటుంది: bikes అద్దెకివ్వడం, వాతావరణం, current వాడకం, flight ఆలస్యాలు.

1. మళ్లీ నడిపినా పర్వాలేని రోజూ pipeline (Airflow, Prefect, లేదా Dagster)
2. Pipeline ని **ఆపేసే** data checks
3. Track చేసిన experiments, registry, ఓడించాల్సిన సింపుల్ baseline
4. CI/CD తో deploy అయ్యే, container లోని API
5. Drift report, మెరుగైన models నే పైకి తెచ్చే automatic retraining
6. Results, trade-offs, **ఏం తప్పు జరిగిందో** ఉన్న README

ఎక్కువ score ఉన్న పెద్ద notebook కంటే, చిన్నదే అయినా పూర్తయినది ఎక్కువ విలువైనది.

**మీ resume లో** results, స్థాయి నిజాయితీగా చెప్పండి:

- ❌ "Worked on ML pipelines using Airflow and MLflow"
- ✅ "Built a daily retraining pipeline for 12 forecasting models, cutting release time from 2 weeks to 1 day"

---

## 8. Your Four-Week Plan {#8-your-four-week-plan}

| వారం | దృష్టి | ఎలా నిరూపించాలి? |
|---|---|---|
| **1** | ML basics, metrics, imbalance, leakage | ఒక్కోటి 90 seconds లో గట్టిగా వివరించడం |
| **2** | Python, SQL, algorithms మొదటి నుంచి | రోజుకి రెండు exercises |
| **3** | Pipelines, serving, monitoring | తనంతట తనే retrain అయ్యే project |
| **4** | System design, scenarios | 45 నిమిషాల మూడు mock interviews |

**మీరు వాళ్లని అడగాల్సిన మంచి ప్రశ్నలు:**

- How long does it take to bring a new model to production?
- How do you find out that a model is getting worse?
- Who owns a model after launch?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ఏం చూపించాలి? |
|---|---|
| **ML basics** | స్పష్టమైన వివరణలు, ఒక్కో తప్పు ఖర్చు |
| **Leakage** | మరీ బాగున్న results ని అనుమానిస్తారు |
| **MLOps** | Code, data, models అన్నిటికీ versions, tests ఉన్నాయి |
| **Scenarios** | Model ని నిందించే ముందు data చూస్తారు |
| **Design** | ముందు లక్ష్యం, labels, తర్వాత model |
| **నిరూపణ** | ప్రతిరోజూ తనంతట తనే నడిచే చిన్న project |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ఒక మధ్యాహ్నంలో ఎవరైనా model train చేయగలరు. దాన్ని పనికొచ్చేలా చేసి, పనికొస్తూ ఉండేలా ఉంచగలవాళ్లనే companies తీసుకుంటాయి.**

తర్వాత **Agentic AI Engineer Interview Guide** లో, ఈ roles లో అన్నిటికంటే కొత్తదానికి సిద్ధమవుదాం: ఊహించడం, జవాబు చెప్పడం మాత్రమే కాదు, పనులు చేసే AI కట్టడం.
