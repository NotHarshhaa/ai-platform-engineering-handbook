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

### Following it by hand {#following-it-by-hand}

చేతితో ఒకసారి చేసి చూస్తే నమ్మకం వస్తుంది. ఆరుగురు customers, ఒక్కొక్కరికి ఒక number, సంవత్సరానికి orders: `1, 2, 3, 10, 11, 12`. రెండు groups కావాలి. Centres 1, 2 దగ్గర మొదలయ్యాయి అనుకుందాం. ఇది చెత్త మొదలు.

| Round | Centres | ఎవరు ఏ centre కి? | కొత్త centres (ప్రతి group average) |
|---|---|---|---|
| 1 | 1, 2 | {1}, {2, 3, 10, 11, 12} | 1, 7.6 |
| 2 | 1, 7.6 | {1, 2, 3}, {10, 11, 12} | 2, 11 |
| 3 | 2, 11 | ముందులాగే | ఏం మారలేదు, ఆపేయాలి |

మొదలు బాగాలేకపోయినా, మూడు rounds లో సరైన రెండు groups దొరికాయి.

ప్రతిసారీ ఇంత బాగా అవ్వదు. Real data లో మొదలు సరిగ్గా పడకపోతే, రెండు centres ఒకే పెద్ద group ని పంచుకోవచ్చు, ఇంకో group కి centre ఏ ఉండకపోవచ్చు. అందుకే ఈ page code లో `n_init=10` ఉంది: వేరే వేరే చోట్ల మొదలుపెట్టి మొత్తం పదిసార్లు చేసి, మంచి result ఉంచుకో అని. "మంచి" అంటే points కి, వాటి centres కి మధ్య మొత్తం దూరం తక్కువ ఉండటం. దీన్ని scikit-learn **inertia** అంటుంది.

### What k-means quietly assumes {#what-k-means-quietly-assumes}

- **ప్రతి group దాదాపు గుండ్రంగా, ఒకే సైజులో ఉంటుంది.** పొడుగ్గా వంకరగా ఉన్న group ని ముక్కలు చేసేస్తుంది.
- **Average కి అర్థం ఉంటుంది.** 20, 30 orders average బాగానే ఉంటుంది. "ఎరుపు", "నీలం" average కి అర్థం లేదు. అందుకే k-means కి నిజమైన numbers కావాలి.
- **ప్రతి point ఏదో ఒక group లో ఉండాలి.** 5,000 orders ఉన్న ఒక్క customer centre ని అందరి నుంచి దూరంగా లాగేయగలరు. ముందు అలాంటి extreme values వెతకండి (section 5).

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

### What the score actually measures {#what-the-score-actually-measures}

ఒక customer కి silhouette score రెండు దూరాలు పోలుస్తుంది:

- **a**: తన group లో మిగతావాళ్లకి సగటు దూరం
- **b**: దగ్గర్లో ఉన్న వేరే group వాళ్లకి సగటు దూరం

Score = `(b − a) ÷ (రెండింటిలో పెద్దది)`. ఒక customer తన group కి 2 దూరంలో, పక్క group కి 10 దూరంలో ఉన్నారు అనుకుందాం: (10 − 2) ÷ 10 = **0.8**. సరైన చోటే ఉన్నారు. రెండు దూరాలూ 5 అయితే score **0**, అంటే సరిగ్గా సరిహద్దు మీద. Negative వస్తే, తన group కంటే వేరే group కే దగ్గరగా ఉన్నారని అర్థం.

పైన print అయ్యింది అందరి customers average. ఒక అంచనా: 0.5 పైన ఉంటే groups స్పష్టంగా ఉన్నట్టు, 0.3 నుంచి 0.5 అయితే బలహీనంగా, అంతకంటే తక్కువైతే అసలు groups ఏ లేకపోవచ్చు.

**Elbow method** అనే మాట కూడా వింటారు: ప్రతి k కి inertia గీసి, ఇంకో group కలిపినా పెద్దగా లాభం లేని వంపు ఎక్కడుందో చూడటం. తొందరగా అయిపోతుంది, కానీ చాలాసార్లు స్పష్టమైన వంపు కనిపించదు. దాన్ని ఒక సూచనగా తీసుకోండి, రుజువుగా కాదు.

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

### Seeing the difference {#seeing-the-difference}

విమానం నుంచి రాత్రి lights చూస్తున్నట్టు DBSCAN, HDBSCAN ఆలోచిస్తాయి. ఎక్కువ lights ఒకచోట ఉంటే ఊరు, మధ్యలో చీకటి అంటే పొలాలు. ఊరు ఏ ఆకారంలో అయినా ఉండొచ్చు. దూరంగా ఒంటరిగా ఉన్న ఇల్లు ఏ ఊరికీ చెందదు.

రెండు అర్ధచంద్రాలు ఒకదాన్ని ఒకటి చుట్టుకున్నట్టున్న groups చూద్దాం:

```python
from sklearn.cluster import HDBSCAN
from sklearn.datasets import make_moons
from sklearn.metrics import adjusted_rand_score

moons, truth = make_moons(n_samples=400, noise=0.06, random_state=42)

by_kmeans = KMeans(n_clusters=2, n_init=10, random_state=42).fit_predict(moons)
by_hdbscan = HDBSCAN(min_cluster_size=20).fit_predict(moons)

print("k-means:", round(adjusted_rand_score(truth, by_kmeans), 2))
print("HDBSCAN:", round(adjusted_rand_score(truth, by_hdbscan), 2))
# k-means: 0.25
# HDBSCAN: 0.98
```

(`adjusted_rand_score` మన groups ని అసలు groups తో పోలుస్తుంది: 1 అంటే పూర్తిగా సరిపోయింది, 0 దగ్గర అంటే గుడ్డిగా ఊహించినట్టే. Data మనమే తయారుచేశాం కాబట్టే ఇక్కడ వాడగలిగాం.)

k-means కి తెలిసింది "దగ్గర్లో ఉన్న centre" ఒక్కటే, అందుకే రెండు చంద్రాల మధ్యలోంచి straight line గీసేస్తుంది. HDBSCAN మాత్రం points ఎక్కువగా ఉన్న వంపుని చివరిదాకా అనుసరిస్తుంది.

HDBSCAN కి ఎన్ని groups అని చెప్పం. Group కనీసం ఎంత పెద్దది ఉండాలో `min_cluster_size` తో చెప్తాం. ఎక్కడా సరిపోని points కి **-1** label వస్తుంది. వాటిని చూడకుండా పారేయకండి. ఒక్కోసారి అసలు విషయం అక్కడే ఉంటుంది: ఇప్పటిదాకా ముగ్గురు customers కే వచ్చిన కొత్త problem లాంటివి.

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

### What PCA does to your columns {#what-pca-does-to-your-columns}

ఒక table లో ప్రతి మనిషి ఎత్తు centimetres లో **ఇంకా** inches లో కూడా ఉంది అనుకోండి. Columns రెండు, కానీ సమాచారం ఒక్కటే. ఈ రెండూ ఎప్పుడూ కలిసే పెరుగుతున్నాయని PCA గమనించి, వాటి బదులు "ఎత్తు" అనే ఒక్క కొత్త column పెడుతుంది. Real data కూడా ఇంతే, కొంచెం గజిబిజిగా ఉంటుంది. జీతం, ఇంటి అద్దె, card limit కూడా కలిసే పెరుగుతుంటాయి. PCA వాటిని కలిపి "ఖర్చుపెట్టే శక్తి" లాంటి ఒక దిశ చేయొచ్చు.

ఈ కొత్త columns ని **principal components** అంటారు. ముఖ్యమైనది ముందు వస్తుంది. ఒక్కోటి ఎంత variation మోస్తుందో అడగొచ్చు:

```python
pca = PCA(n_components=5).fit(digits)
print(pca.explained_variance_ratio_.round(2))       # [0.15 0.14 0.12 0.08 0.06]
print(round(pca.explained_variance_ratio_.sum(), 2))  # 0.54
```

64 numbers బదులు ఐదు numbers ఏ, ఈ images మధ్య తేడాల్లో సగం కంటే ఎక్కువ చెప్పేశాయి.

దీనికి మనం ఇచ్చే ధర: అర్థం పోతుంది. "Component 2" అంటే 64 pixels కలిసిన మిశ్రమం. "సంవత్సరానికి orders" లాగా manager కి వివరించలేరు. ఒక మంచి పద్ధతి: result ని **computer** చదివితే PCA వాడండి (చిన్నది, fast, noise తక్కువ). **మనిషి** చదవాలంటే అసలు columns ఏ ఉంచండి.

Text కి ఎక్కువగా వాడే పద్ధతిలో ఈ page మొత్తం ఉంది: tickets ని embeddings చేయండి, 1,000 numbers ని PCA లేదా UMAP తో 5 నుంచి 50 కి తగ్గించండి, తర్వాత HDBSCAN తో cluster చేయండి. ముందు తగ్గించడం ఎందుకంటే, మరీ ఎక్కువ dimensions లో అన్ని points దాదాపు ఒకే దూరంలో ఉన్నట్టు కనిపిస్తాయి. అప్పుడు "దగ్గర" అనే మాటకి అర్థం ఉండదు.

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

### Why false alarms decide everything {#why-false-alarms-decide-everything}

ఏ detector అయినా on చేసే ముందు ఈ చిన్న లెక్క వేయండి. 500 servers ని నిమిషానికి ఒకసారి check చేస్తున్నారు అనుకుందాం. అంటే 500 × 60 × 24 = **రోజుకి 720,000 checks**. Detector "1% మాత్రమే" flag చేసినా రోజుకి 7,200 alarms. 7,200 alarms ఎవరూ చదవరు. వారంలో ఆ channel ని mute చేసేస్తారు. అప్పుడు నిజంగా ముఖ్యమైన ఒక్క alarm కూడా వాటితో పాటే పోతుంది.

అందుకే teams మూడు పనులు చేస్తాయి:

1. **కొంతసేపు అలాగే ఉందా చూడటం.** వరుసగా ఐదు checks లో వింతగా ఉంటేనే alert. ఊరికే వచ్చి పోయేవి చాలావరకు మాయమవుతాయి.
2. **సంబంధం ఉన్న alarms ని కలపడం.** ఒక switch పాడై దాని వెనక 40 servers కి problem వస్తే, అది ఒక్క problem, నలభై కాదు.
3. **గీత గీయకుండా వరుసలో పెట్టడం.** `detector.score_samples(...)` ప్రతి point ఎంత వింతగా ఉందో score ఇస్తుంది, తక్కువైతే ఎక్కువ వింత. గీత దాటినవన్నీ కాకుండా, అన్నిటికంటే వింతైన పది చూపించండి.

### Comparing like with like {#comparing-like-with-like}

పైన చెప్పిన Monday ఆలోచన code లో ఇలా ఉంటుంది. ప్రతి కొత్త value ని ముందు వారాల్లో అదే గంటతో పోలుస్తాం:

```python
history = {("Mon", 9): [820, 790, 845, 810], ("Sun", 3): [40, 35, 52, 44]}   # logins per hour

def is_odd(day, hour, value, tolerance=0.5):
    usual = np.median(history[(day, hour)])
    return bool(abs(value - usual) > tolerance * usual)

print(is_odd("Mon", 9, 400))   # True
print(is_odd("Sun", 3, 50))    # False
print(is_odd("Sun", 3, 400))   # True
```

400 logins అంటే Monday పొద్దున కి అనుమానంగా **తక్కువ**, Sunday రాత్రి కి అనుమానంగా **ఎక్కువ**. వారం మొత్తానికి ఒకే limit పెడితే ఈ రెండూ ఎప్పటికీ పట్టుకోలేం.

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

### See for yourself: groups in pure noise {#see-for-yourself-groups-in-pure-noise}

ఆ table లో "clusters నిజం అని నమ్మడం" అనే తప్పుని చూపించాల్సిందే. అసలు ఏ groups లేని 300 random points ఇవి:

```python
noise = np.random.default_rng(0).uniform(size=(300, 3))
labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(noise)
print(np.bincount(labels))                            # [ 85  96 119]
print(round(silhouette_score(noise, labels), 2))      # 0.28
```

k-means సంతోషంగా మూడు అందమైన groups ఇచ్చేసింది. మంచి పేర్లు పెట్టి slide మీద పెడితే ఎవరికీ అనుమానం రాదు. తక్కువ silhouette score ఒక్కటే (0.28, మన నిజమైన customers కి 0.85) ఇక్కడ ఏమీ లేదని చెప్తోంది.

### A small project, start to finish {#a-small-project-start-to-finish}

"మన customers ని groups చేయండి" అని manager అంటే, ఈ ముక్కలన్నీ ఇలా కలుస్తాయి:

1. **తర్వాత ఏం చేస్తారో అడగండి.** "ఒక్కో group కి వేరే email పంపుతాం" అంటే మూడు నుంచి ఐదు groups చాలు, marketing వాళ్ల మాటల్లో చెప్పగలగాలి.
2. **ఆ నిర్ణయానికి పనికొచ్చే కొన్ని columns ఎంచుకోండి.** యాభై ఏవో columns కంటే ఐదు మంచివి మేలు. IDs వదిలేయండి, మీరు వాడకూడని వివరాలు కూడా వదిలేయండి.
3. **Clean చేసి scale చేయండి.** Extreme values result ని వంచేయకముందే చూడండి.
4. **కొన్ని k values try చేయండి.** Silhouette score, group సైజులు చూడండి.
5. **ప్రతి group ని మాటల్లో చెప్పండి.** అసలు units లో averages చూసి, ఒక్కో group నుంచి పది మంది నిజమైన customers ని చదవండి.
6. **నిలకడగా ఉందా చూడండి.** ఇంకో random seed తో, పోయిన నెల data తో మళ్లీ చేయండి.
7. **Result కొలవండి.** ప్రతి group లో సగం మందికి కొత్త email, మిగతా సగానికి పాతది పంపండి. ఏం తేడా లేకపోతే groups అందంగా ఉన్నాయి కానీ పనికిరాలేదు.

1, 5, 7 steps లో algorithm ఏ లేదు. కానీ project గెలుస్తుందా లేదా నిర్ణయించేవి అవే.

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
