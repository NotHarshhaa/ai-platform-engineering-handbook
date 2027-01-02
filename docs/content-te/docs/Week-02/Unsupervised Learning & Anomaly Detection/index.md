---
title: "Unsupervised Learning & Anomaly Detection"
description: "Labels లేని data లో groups, వింత cases వెతుకుదాం: k-means, HDBSCAN, PCA, UMAP, isolation forests, results కి అర్థం ఉందో లేదో చూడటం."
weight: 35
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో ప్రతి training example కి జవాబు ఉంది: fraud, లేదా fraud కాదు. కానీ చాలాసార్లు జవాబులు ఉండవు. మీ customers లో ఎవరు "నమ్మకమైనవాళ్లు", ఎవరు "వెళ్లిపోబోతున్నారు" అని ఎవరూ label పెట్టలేదు. Server ఎన్ని రకాలుగా పాడవగలదో ఎవరూ జాబితా రాయలేరు.

ఏం వెతకాలో చెప్పకుండానే data లో ఉన్న తీరుని కనిపెట్టడమే **unsupervised learning**. ఇది మామూలుగా మూడు ప్రశ్నలకి జవాబిస్తుంది:

| ప్రశ్న | Technique | ఉదాహరణ |
|---|---|---|
| ఏవి కలిసి ఉండాలి? | **Clustering** | Customer groups, ఒకేలాంటి support tickets |
| తక్కువ numbers తో చెప్పగలమా? | **Dimensionality reduction** | 1,000 numbers ఉన్న embeddings ని map గా గీయడం |
| ఏది సరిపోవట్లేదు? | **Anomaly detection** | పాడైన sensor, వింత login |

ఒక పోలిక: కలిసిపోయిన buttons ఉన్న డబ్బా మీకు ఇచ్చారు, ఏం చేయాలో చెప్పలేదు. Size బట్టో, రంగు బట్టో కుప్పలు పెడతారు. రెండూ సరైనవే, ఏదీ "ఒకే ఒక్క జవాబు" కాదు. తర్వాత మీరు చేయాలనుకున్న పనికి సాయపడితేనే ఆ కుప్పలు మంచివి.

ఈ page అంతా గుర్తుపెట్టుకోవాల్సింది అదే: **పోల్చడానికి జవాబులు లేవు కాబట్టి, result ఎంత పనికొస్తుందో చూసే తీర్పు చెప్పాలి.**

Examples కి scikit-learn కావాలి: `pip install scikit-learn`.

---

## 1. Clustering With k-means {#1-clustering-with-k-means}

మామూలుగా ముందు వాడేది **k-means**. ఎన్ని groups కావాలో (**k**) మీరు చెప్తారు, అది ఇలా చేస్తుంది:

1. k centres ని ఎక్కడో ఒకచోట పెడుతుంది.
2. ప్రతి point ని దగ్గర్లో ఉన్న centre కి ఇస్తుంది.
3. ప్రతి centre ని తన points మధ్యలోకి జరుపుతుంది.
4. ఏమీ మారనంతవరకు 2, 3 steps మళ్లీ మళ్లీ.

300 మంది customers, ఒక్కొక్కరికి మూడు numbers:

```python
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(42)
# columns: సంవత్సరానికి orders, సగటు basket (dollars), చివరి order అయి ఎన్ని రోజులు
customers = np.vstack([
    rng.normal([40, 25, 5], [6, 5, 3], size=(100, 3)),       # తరచుగా, చిన్న baskets
    rng.normal([6, 180, 40], [2, 30, 12], size=(100, 3)),    # అరుదుగా, పెద్ద baskets
    rng.normal([3, 30, 300], [1, 8, 40], size=(100, 3)),     # దాదాపు వెళ్లిపోయినవాళ్లు
])

X = StandardScaler().fit_transform(customers)
```

**ముందు scaling.** k-means దూరం కొలుస్తుంది. Scale చేయకపోతే "చివరి order అయి ఎన్ని రోజులు" (300 దాకా), "సంవత్సరానికి orders" (40 దాకా) ని మింగేస్తుంది. Numbers పెద్దవి కాబట్టి అంతే, ముఖ్యమైనది కాబట్టి కాదు.

---

## 2. How Many Groups? {#2-how-many-groups}

Points తమ group కి దగ్గరగా, వేరే groups కి దూరంగా ఉన్నాయా అని **silhouette score** చూస్తుంది. -1 నుంచి 1 దాకా ఉంటుంది, ఎక్కువైతే మంచిది:

```python
for k in range(2, 7):
    labels = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(X)
    print(k, round(silhouette_score(X, labels), 2))
# 2 0.59
# 3 0.85   <- అన్నిటికంటే స్పష్టమైన groups
# 4 0.71
# 5 0.6
# 6 0.47
```

నిజమైన data ఇంత శుభ్రంగా ఉండదు. చాలాసార్లు కొన్ని k values కి దాదాపు ఒకే score వస్తుంది. అప్పుడు మనుషులు **వాడగలిగేది** ఎంచుకోండి: marketing team నాలుగు రకాల emails రాయగలదు, పందొమ్మిది కాదు.

వివరించేదాకా cluster అనేది ఒక number మాత్రమే. ప్రతి group లో సగటు customer ని **అసలు** units లో చూడండి:

```python
labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(X)
for group in range(3):
    members = customers[labels == group]
    print(group, len(members), members.mean(axis=0).round().astype(int))
# 0 100 [  6 176  41]     అరుదుగా వస్తారు, బాగా ఖర్చుపెడతారు
# 1 100 [  3  30 294]     దాదాపు వెళ్లిపోయారు
# 2 100 [40 25  5]        రోజూ వచ్చేవాళ్లు
```

ఇప్పుడు ఒక్కో group కి ఏం చేయాలో తెలుస్తోంది: ముందుగా కొత్త products చూపించడం, తిరిగి రప్పించే offer, loyalty card.

---

## 3. Other Ways to Cluster {#3-other-ways-to-cluster}

| పద్ధతి | ఆలోచన | ఎప్పుడు? |
|---|---|---|
| **k-means** | దగ్గరి centre | గుండ్రంగా, దాదాపు ఒకే size లో ఉన్న groups, ఎక్కువ data |
| **DBSCAN / HDBSCAN** | జనం ఎక్కువున్న చోట్లు groups, మధ్యలో ఖాళీ | వింత ఆకారాలు, మిగిలినవాటిని noise అని గుర్తించాలి |
| **Hierarchical** | దగ్గరగా ఉన్న రెండు groups ని కలుపుతూ పోవడం | చిన్న data, groups కి వంశవృక్షం కావాలి |
| **Gaussian mixture** | ఒక్కో point కొంచెం కొంచెం కొన్ని groups కి చెందుతుంది | Groups ఒకదాని మీద ఒకటి ఉన్నప్పుడు |

k-means **ప్రతి** point ని ఏదో ఒక group లో పెట్టేస్తుంది, ఎక్కడా సరిపోనివాటిని కూడా. HDBSCAN "ఇది ఎక్కడా సరిపోదు" అని చెప్పగలదు, ఎన్ని groups ఉన్నాయో తనే కనిపెడుతుంది.

**Text ని groups చేయడం** దగ్గర ఇది LLMs తో కలుస్తుంది. 10,000 support tickets ని embeddings గా మార్చండి (Week 6), cluster చేయండి, తర్వాత ఒక్కో cluster నుంచి పది examples ఇచ్చి LLM ని పేరు పెట్టమనండి. ఒక్క మధ్యాహ్నంలో customers దేని గురించి ఫిర్యాదు చేస్తున్నారో తెలిసిపోతుంది. ఆ పేరు నమ్మే ముందు కొన్ని examples మీరే చదవండి.

---

## 4. Fewer Dimensions With PCA {#4-fewer-dimensions-with-pca}

Data లో చాలా columns దాదాపు ఒకే విషయం చెప్తుంటాయి. **PCA** (principal component analysis) data లోని తేడాలు వీలైనంత ఎక్కువ నిలిచే కొత్త దిశలు కనిపెట్టి, మిగతావి వదిలేస్తుంది. Cycle కి photo తీస్తున్నట్టు ఊహించుకోండి: పక్క నుంచి తీస్తే దాదాపు అంతా కనిపిస్తుంది, ముందు నుంచి తీస్తే పెద్దగా ఏమీ తెలియదు. PCA ఆ పక్క angle ని కనిపెడుతుంది.

```python
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA

digits = load_digits().data                      # 1,797 చిన్న images, ఒక్కోదానికి 64 pixels
pca = PCA(n_components=0.90).fit(digits)         # 90% తేడాలు ఉంచు
print(digits.shape[1], "->", pca.n_components_)  # 64 -> 21
```

మూడో వంతు numbers తోనే 90% తేడాలు నిలిచాయి. అంటే తక్కువ memory, వేగంగా training, చాలాసార్లు తక్కువ noise.

| Tool | దేనికి మంచిది? | జాగ్రత్త |
|---|---|---|
| **PCA** | కుదించడం, noise తీయడం, pipeline లో ఒక step | నేరుగా ఉన్న సంబంధాలే పట్టుకుంటుంది |
| **t-SNE, UMAP** | Embeddings కి 2-D maps గీయడం | దూరంగా ఉన్న groups **మధ్య** దూరానికి పెద్దగా అర్థం లేదు. Map చూడండి, scale పెట్టి కొలవకండి |

వేరే preparation steps లాగే PCA ని కూడా training data మీద మాత్రమే fit చేయండి. Columns units వేరుగా ఉంటే ముందు scale చేయండి.

---

## 5. Anomaly Detection {#5-anomaly-detection}

మామూలు తీరుకి సరిపోనిది **anomaly**. చెడ్డ cases కి labels ఉంటే classifier train చేయండి (ముందు page). లేకపోతే **మామూలుగా** ఎలా ఉంటుందో నేర్చుకుని, అలా లేనివాటిని పట్టుకోండి.

**ఒక్క number అయితే:** సింపుల్ గా మొదలుపెట్టండి. Average కాదు, **median** వాడండి. ఎందుకంటే ఒక్క భారీ value average ని తనవైపు లాగేసి, తన వింతతనాన్నే దాచేస్తుంది. పది మంది మామూలు జీతాలున్న గదిలోకి కోటీశ్వరుడు వస్తే "సగటు" అర్థం లేనిదైపోతుంది కదా:

```python
def robust_outliers(values, limit=3.5):
    values = np.asarray(values, dtype=float)
    middle = np.median(values)
    spread = np.median(np.abs(values - middle)) * 1.4826   # standard deviation తో పోల్చగలిగేలా
    return values[np.abs(values - middle) / spread > limit]

print(robust_outliers([210, 195, 205, 200, 190, 208, 900]))   # [900.]
```

**చాలా numbers కలిపి:** ఒక్కో column విడిగా చూస్తే బాగానే ఉంటుంది, **కలిపి చూస్తేనే** వింత. CPU 80% మామూలే. Traffic దాదాపు లేకుండా CPU 80% మామూలు కాదు. **Isolation forest** data ని మళ్లీ మళ్లీ ఎలా పడితే అలా ముక్కలు చేస్తుంది. వింత points కొన్ని ముక్కల్లోనే ఒంటరిగా మిగిలిపోతాయి:

```python
from sklearn.ensemble import IsolationForest

# columns: నిమిషానికి requests, CPU %. మామూలుగా రెండూ కలిసి పెరుగుతాయి
load = rng.uniform(100, 1000, size=1000)
normal = np.column_stack([load, load / 12 + rng.normal(0, 3, size=1000)])

detector = IsolationForest(contamination=0.01, random_state=42).fit(normal)
print(detector.predict([[500, 42], [150, 80], [900, 15]]))    # [ 1 -1 -1]
#                        బాగుంది    కారణం లేకుండా  load ఎక్కువున్నా
#                                  busy          ఖాళీగా ఉంది
```

`1` అంటే మామూలు, `-1` అంటే anomaly. `contamination=0.01` అంటే "training data లో దాదాపు 1% ని పట్టుకో", కాబట్టి ఎన్ని alarms వస్తాయో కూడా అదే నిర్ణయిస్తుంది. మీ team నిజంగా ఎన్ని alarms చూడగలదో బట్టి ఎంచుకోండి.

**సమయంతో మారే numbers** కి ఇంకో ఆలోచన కావాలి: ఒకేలాంటివాటితోనే పోల్చండి. సోమవారం ఉదయం 9 ని వేరే సోమవారాల ఉదయం 9 తో పోల్చాలి, ఆదివారం రాత్రితో కాదు. Week 11 లో alerts కి ఇదే వాడతాం.

---

## 6. Knowing Whether It Works {#6-knowing-whether-it-works}

Labels లేకపోతే accuracy score ఉండదు. బదులుగా ఇవి చూడండి:

| Check | ఎలా? |
|---|---|
| **స్థిరత్వం** | వేరే random seed తో, లేదా సగం data తో మళ్లీ నడపండి. అవే groups వస్తున్నాయా? |
| **అర్థం** | పక్కన ఉన్న colleague ఒక్కో group ని ఒక్క వాక్యంలో చెప్పగలరా? |
| **చిన్న labelled sample** | పట్టుకున్నవాటిలో 100 చేత్తో చూడండి. ఎన్ని నిజం? |
| **ఉపయోగం** | దాని ప్రకారం పని చేస్తే ఏమైనా మారిందా? ఉదా. ఎక్కువ customers తిరిగి వచ్చారా? |

| మామూలుగా చేసే తప్పు | బదులుగా |
|---|---|
| Scale చేయడం మర్చిపోవడం | దూరం కొలిచే ఏ పనికైనా ముందు scale చేయండి |
| Clusters "నిజమైనవి" అని నమ్మడం | పూర్తిగా noise ఇచ్చినా k-means k groups ఇచ్చి తీరుతుంది |
| Cluster number ని పరిమాణంలా వాడటం | Group 2 అంటే group 1 కంటే "ఎక్కువ" కాదు. One-hot encode చేయండి |
| Anomaly అంటే సమస్యే అనుకోవడం | అది **అరుదైనది** అని మాత్రమే. పండగ sale రోజు కూడా అరుదైనదే |

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Unsupervised learning** | ఎవరి దగ్గరా జవాబులు లేనప్పుడు తీరుని కనిపెట్టడం |
| **k-means** | దగ్గరి centre, centre ని జరుపు, మళ్లీ |
| **Silhouette score** | తన group కి దగ్గర, వేరేవాటికి దూరం |
| **HDBSCAN** | జనం ఉన్న చోట్లు వెతుకుతుంది, ఎక్కడా సరిపోనిదాన్ని ఒప్పుకుంటుంది |
| **PCA** | తక్కువ numbers, దాదాపు అంతే సమాచారం |
| **UMAP, t-SNE** | చూడటానికి maps, కొలవడానికి కాదు |
| **Isolation forest** | వింత points ని విడదీయడం సులువు |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **algorithm ఎప్పుడూ ఏదో ఒక జవాబు ఇస్తుంది. ఆ జవాబుకి అర్థం ఉందో లేదో చూడటం మీ పని.**

తర్వాత **Deep Learning with PyTorch** లో, images, మాటలు, భాష వెనక ఉన్న models చూద్దాం: neural networks. Gradients లెక్కలన్నీ PyTorch మన కోసం చేసేస్తుంది.
