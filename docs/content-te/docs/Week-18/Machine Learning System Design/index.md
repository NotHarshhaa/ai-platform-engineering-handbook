---
title: "Machine Learning System Design"
description: "Production ML systems ని step by step గా design చేద్దాం: recommendations, fraud detection, demand forecasting."
weight: 173
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ వారం మొదటి రెండు pages ఎక్కువగా **large language models** మీద కట్టిన systems గురించి. కానీ ఈరోజు companies కి డబ్బు సంపాదించి పెట్టే ML లో చాలా భాగం చప్పుడు లేకుండా పనిచేస్తుంది: feed ని వరుసలో పెట్టడం, మోసం ఆపడం, stock ఎంత కావాలో ఊహించడం. ఈ page అదే design ఆలోచనని ఆ systems కి వాడుతుంది.

ఒక పోలిక: model train చేయడం engine design చేయడం లాంటిది. **ML system** అంటే మొత్తం car: fuel, dashboard, brakes, servicing schedule. Interviewers కి, users కి కావాల్సింది car.

ఒక పద్ధతి నేర్చుకుని, మూడు designs మీద వాడదాం:

| Design | ఎందుకు కష్టం? |
|---|---|
| **Recommendations** | లక్షల కొద్దీ items, 200 ms లోపల జవాబు |
| **Fraud detection** | అరుదైన సంఘటనలు, తీరు మార్చుకునే ప్రత్యర్థి, ఆలస్యంగా వచ్చే సరైన జవాబులు |
| **Demand forecasting** | వేల series, ఒకే number ని ఎవరూ నమ్మరు |

తర్వాత ఒక team MLOps ఎంత ఎదిగి ఉండాలో చూద్దాం. పునాదులు Week 2 (Applied Machine Learning), Week 3 (MLOps) నుంచి వస్తాయి.

---

## 1. The Method {#1-the-method}

| Step | ప్రశ్నలు |
|---|---|
| **1. Goal** | ఏ నిర్ణయం మారుతుంది? ఏ business number కదలాలి? |
| **2. ML problem** | ఏం, ఎవరికి, ఎప్పుడు predict చేస్తాం? Baseline ఏంటి? |
| **3. Data and labels** | సరైన జవాబులు ఎక్కడి నుంచి వస్తాయి? ఎంత ఆలస్యంగా? |
| **4. Features** | Predict చేసే సమయానికి ఏం తెలుసు? ఎంత తాజాగా ఉండాలి? |
| **5. Model** | పనిచేయగల అతి సింపుల్ దారి ఏది? |
| **6. Evaluation** | Offline కొలత, తర్వాత online test |
| **7. Serving** | Batch గానా, live గానా? వేగం, ఖర్చు, fallback |
| **8. Monitoring** | Drift, quality, retraining, rollback |

Interviews లో చాలామంది నేరుగా step 5 కి దూకేస్తారు. బాగా చేసేవాళ్లు steps 1 నుంచి 3 మీద నిజంగా సమయం పెడతారు, ఎందుకంటే projects మామూలుగా success అయ్యేది, fail అయ్యేది అక్కడే.

### రెండు రకాల metric {#two-kinds-of-metric}

| | Offline | Online |
|---|---|---|
| **దేని మీద కొలుస్తారు** | పాత data | నిజమైన users |
| **ఉదాహరణలు** | Average precision, NDCG, error | Sales, fraud నష్టాలు, వృథా |
| **దేనికి** | Test చేయడం విలువైనదా? | నిజంగా మెరుగైందా? |

ఈ రెండూ ఒప్పుకోకపోవచ్చు. Offline score బాగున్న recommender కూడా sales పోగొట్టొచ్చు. కాబట్టి **online test నిర్ణయిస్తుంది**, ఏది test చేయాలో offline results ఎంచుకుంటాయి. Net practice లో బాగా ఆడితే team లోకి తీసుకుంటారు, కానీ నిజం match లోనే తెలుస్తుంది అన్నట్టు. **Guardrail metrics** కూడా చేర్చండి: వేగం, complaints లాంటి, చెడిపోకూడనివి.

---

## 2. Batch or Live Predictions? {#2-batch-or-live-predictions}

| తీరు | ఎలా | ఎప్పుడు వాడాలి? |
|---|---|---|
| **Batch** | రాత్రి లెక్కించి, results దాచడం | Inputs నెమ్మదిగా మారతాయి, ఎవరు అడుగుతారో తెలుసు |
| **Live** | అడిగినప్పుడు లెక్కించడం | Inputs ఇప్పుడే తెలుస్తాయి, ఉదా. ఈ payment |
| **Hybrid** | బరువైన భాగం రాత్రి, తేలికైనది live | Recommendations |

ఒక చిన్న లెక్క ఎంచుకోవడానికి సాయపడుతుంది:

```python
def batch_hours(users, per_second_per_worker, workers):
    return users / (per_second_per_worker * workers) / 3600

def workers_needed(requests_per_second, seconds_each, target_load=0.7):
    import math
    return math.ceil(requests_per_second * seconds_each / target_load)

print(f"{batch_hours(10_000_000, 500, 4):.1f} hours")    # 1.4 hours: easily done overnight
print(workers_needed(2_000, 0.020), "workers")           # 58 workers, always running
```

ఒక రోజు ఆ users లో 10% మాత్రమే వస్తే, batch అవసరానికి పది రెట్లు ఎక్కువ పని చేస్తుంది. కానీ సింపుల్, మధ్యాహ్నం crash అయినా ఎవరికీ తగలదు. సమస్య వేరుగా చెప్తే తప్ప **batch తో మొదలుపెట్టండి**.

---

## 3. Design 1: Recommendations {#3-design-1-recommendations}

**పని:** 5 million products, 10 million users ఉన్న shop home page లో 20 products చూపించడం.

**లక్ష్యం:** ఒక్కో visit కి ఎక్కువ కొనుగోళ్లు. **Guardrails:** page వేగం, తిరిగి ఇచ్చేసే వస్తువుల శాతం.

ఒక్కో visit కి 5 million products కి score ఇవ్వడం మరీ నెమ్మది. కాబట్టి **funnel** వాడండి. బియ్యం జల్లెడ పట్టినట్టు, ఒక్కో మెట్టులో కొన్ని మాత్రమే మిగులుతాయి:

```text
5,000,000 products
     │  1. CANDIDATES    fast vector search, recently viewed, popular      ~20 ms
     ▼
    500
     │  2. RANKING       a careful model with many features               ~50 ms
     ▼
    100
     │  3. RULES         in stock? variety? already bought?                ~5 ms
     ▼
     20 shown
```

**Candidates** మామూలుగా **two-tower model** నుంచి వస్తాయి: ఒక network user ని vector గా, ఇంకోటి product ని vector గా మారుస్తుంది. Users తమకి నచ్చే products దగ్గర ఉండేలా వాటిని train చేస్తారు. Product vectors ముందే లెక్కించి, vector index (Week 7) లో దాస్తారు.

**Ranking** ఇంకా ఎక్కువ వివరాలతో కొనే అవకాశాన్ని predict చేస్తుంది: user మామూలుగా ఖర్చు పెట్టేదానితో పోలిస్తే ధర, రోజులో ఏ సమయం, ఇప్పటి session.

| నిర్ణయం | ఎంపిక, కారణం |
|---|---|
| **Label** | కొనడమే లక్ష్యం, కానీ అరుదు; clicks ఎక్కువ, కానీ నమ్మలేం. రెండిటినీ కలపండి, కొనడానికి ఎక్కువ విలువ ఇచ్చి |
| **కొత్త users** | వాళ్ల దేశంలో ఎక్కువమంది కొనేవి |
| **కొత్త products** | Content వాడండి (text, image embeddings), కొంత కనిపించే అవకాశం తప్పకుండా ఇవ్వండి |
| **Offline కొలత** | Candidates కి Recall@500, ranking కి NDCG@20 |
| **Online test** | **User** బట్టి విడదీసిన A/B test |
| **Ranking fail అయితే** | ఎక్కువమంది కొనేవి చూపించండి. ఖాళీ page ఎప్పుడూ వద్దు |

**రెండు ఉచ్చులు:**

- **Position bias.** పైన ఉన్నవి *పైన ఉన్నందుకే* ఎక్కువ clicks తెచ్చుకుంటాయి. Position ని రాసుకుని, training లో లెక్కలోకి తీసుకోండి.
- **Feedback loop.** Model తను చూపించినవాటి గురించే నేర్చుకుంటుంది. కొత్తవి ప్రయత్నించడానికి కొంచెం traffic ఉంచండి.

**NDCG** వినడానికి భయంగా ఉంటుంది, కానీ అర్థం ఇంతే: మంచి items పైన ఉండాలి.

```python
from math import log2

def ndcg(relevance):
    """relevance = how good each item was, in the order we showed them."""
    def dcg(values):
        return sum(v / log2(position + 2) for position, v in enumerate(values))
    ideal = dcg(sorted(relevance, reverse=True))
    return dcg(relevance) / ideal if ideal else 0.0

print(round(ndcg([3, 2, 0, 1]), 2))   # 0.99: the best items are first
print(round(ndcg([0, 1, 2, 3]), 2))   # 0.61: the best items are last
```

---

## 4. Design 2: Fraud Detection {#4-design-2-fraud-detection}

**పని:** Card payment ని 100 ms లోపల ఒప్పుకోవాలి, review కి పంపాలి, లేదా ఆపేయాలి.

```text
payment ──► rules (known stolen card → block)
        ──► features ──► model ──► score ──► low: approve │ middle: review │ high: block
              ▲
              ├── online store: "payments in the last 10 minutes" (streaming)
              └── online store: "usual spending over 90 days" (daily batch)
```

| విషయం | Design ఎంపిక |
|---|---|
| **Labels** | Customer మోసం గురించి **వారాల** తర్వాత చెప్పొచ్చు. జవాబు వచ్చేంత పాత payments మీదే train చేయండి |
| **ఆపేసిన payments** | అవి నిజంగా మోసమో కాదో ఎప్పుడూ తెలియదు. Rules ఒప్పుకుంటే, తక్కువ విలువ ఉన్న కొన్నిటిని random గా వెళ్లనివ్వండి |
| **Model** | Gradient boosting: fast, tables మీద బలం, వివరించొచ్చు |
| **Thresholds** | ఒక్కో తప్పు ఖర్చు బట్టి ఎంచుకున్నవి (Week 2) |
| **వివరణలు** | ప్రతి నిర్ణయంతో ముఖ్యమైన కారణాలు దాచండి. Review చేసేవాళ్లకి కావాలి, చట్టాలకి కూడా కావొచ్చు |
| **Model ఆగిపోతే** | Rules కి మారండి. Business తో కలిసి నిర్ణయించండి: చిన్న payments ఒప్పుకోండి, పెద్దవి review చేయండి |
| **Retraining** | తరచుగా, ఎందుకంటే మోసగాళ్లు తీరు మార్చుకుంటారు |

**Labels లేకుండా monitoring.** జవాబులు వారాల తర్వాత వస్తాయి కాబట్టి, ముందస్తు గుర్తులు చూడండి: scores లో మార్పు, features లో మార్పు (drift, Week 3), review కి వెళ్లే భాగంలో మార్పు. Reviews రాత్రికి రాత్రి 1% నుంచి 6% కి పెరిగితే, ఏదో మారింది: ప్రపంచం గానీ, మీ pipeline గానీ.

**Safe గా release చేయడం.** కొత్త model ని ముందు **shadow mode** (Week 5) లో నడపండి. నిజమైన payments కి score ఇస్తుంది, కానీ దాని జవాబు వాడరు. రెండిటినీ పోల్చి, తర్వాత మెల్లగా మారండి.

---

## 5. Design 3: Demand Forecasting {#5-design-3-demand-forecasting}

**పని:** ఎంత order చేయాలో నిర్ణయించడానికి, 400 shops లో 3,000 products రోజూ sales ని predict చేయడం.

అంటే 1.2 million forecasts, **రోజుకి ఒకసారే** కావాలి. కాబట్టి ఇది batch system, live service అసలు లేదు:

```text
sales, prices, holidays, weather ──► features ──► one global model ──► forecast + range
                                                                          │
                                         order suggestion ◄── stock rules ┘
                                                │
                                         planner can adjust (and we record why)
```

| విషయం | Design ఎంపిక |
|---|---|
| **ఒక model చాలా, million కావాలా?** | అన్ని products మీదా ఒకే **global** model ఒకేలాంటి తీరులు నేర్చుకుంటుంది, కొత్త products కి సాయపడుతుంది |
| **Baseline** | గత వారం అదే రోజు |
| **Testing** | కాలంతో ముందుకి వెళ్తూ test చేయండి, ఎప్పుడూ random గా విడదీయకండి |
| **Output** | ఒక **range**. పాలు అయిపోవడం, పాలు పారేయడం, రెండిటి ఖర్చు వేరు |
| **దాగిన సమస్య** | Product **అయిపోయి** ఉంటే, sales 0, కానీ demand 0 కాదు. ఆ రోజులని గుర్తు పెట్టండి |
| **ముందే తెలిసిన సంఘటనలు** | Offers, పండగలు ముందే plan చేసినవి, కాబట్టి వాడండి |
| **Fail అయితే** | నిన్నటి forecast వాడండి, alert పంపండి |

**ఇక్కడ మనుషులు ముఖ్యం.** Planners కి numbers మీద నమ్మకం లేకపోతే పట్టించుకోరు. ముఖ్యమైన కారణాలు చూపించండి, మార్పులు రాసుకోండి, model దగ్గరగా ఉందా, planner దగ్గరగా ఉన్నారా అని చెప్పండి. ఏ accuracy score కంటే కూడా అది తొందరగా నమ్మకం పెంచుతుంది.

---

## 6. How Mature Should Your MLOps Be? {#6-how-mature-should-your-mlops-be}

| Level | ఎలా ఉంటుంది? | ఎవరికి సరిపోతుంది? |
|---|---|---|
| **0. Manual** | ఒక notebook, చేత్తో పంపే model file | Proof of concept |
| **1. Repeatable** | Git లో code, track చేసిన experiments, registry, మామూలు monitoring | Production లో మొదటి model |
| **2. Automated training** | Pipelines తామే retrain చేసి, check చేస్తాయి | కొన్ని models, లేదా మారుతూ ఉండే ప్రపంచం |
| **3. Automated everything** | Pipelines కి CI/CD, feature store, automatic rollback | చాలా teams, చాలా models |

ఒక్క model కోసం level 3 కి దూకడం అందరూ చేసే తప్పు. Tools మీదే ఏడాది పోతుంది. దాని బదులు అడగండి: **ఇప్పుడు ఏది బాధ పెడుతోంది?** Live model ని ఏ data తో train చేశారో ఎవరికీ తెలియకపోతే, ముందు అది సరిచేయండి. కొన్ని models features పంచుకునేదాకా feature store ఆగొచ్చు.

**Model ని ఎప్పుడు retrain చేయాలి?**

| ఎప్పుడు | మంచి | ప్రమాదం |
|---|---|---|
| **Schedule ప్రకారం** | సింపుల్ | వృథా పని, లేదా ఆలస్యం |
| **Quality తగ్గినప్పుడు** | సూటిగా ఉంటుంది | Labels కావాలి, అవి ఆలస్యం అవ్వొచ్చు |
| **Data drift అయినప్పుడు** | ముందే తెలుస్తుంది | Drift వల్ల ప్రతిసారీ quality తగ్గదు |

Schedule, దానితో ఒక quality check తో మొదలుపెట్టండి. ఈమధ్య data మీద, ముఖ్యమైన గుంపుల మీద **ఇప్పుడున్నదాన్ని ఓడిస్తే తప్ప** కొత్త model ని ఎప్పుడూ automatic గా పైకి తేకండి.

---

## 7. ML Meets LLMs {#7-ml-meets-llms}

ఈ రెండు ప్రపంచాలు ఇప్పుడు ఎక్కువగా కలిసి పనిచేస్తున్నాయి:

| Pattern | ఉదాహరణ |
|---|---|
| **LLM features తయారుచేస్తుంది** | Support messages చదివి, churn model కోసం "cancel చేయడం గురించి మాట్లాడారు" అని తీయడం |
| **LLM labels వేస్తుంది** | 50,000 examples కి label వేసి, కొన్నిటిని చేత్తో చూసి, తర్వాత చిన్న, చవకైన model ని train చేయడం (distillation, Week 14) |
| **మామూలు model దారి చూపిస్తుంది** | ప్రశ్న ఏ LLM కి వెళ్లాలో చిన్న classifier నిర్ణయిస్తుంది |
| **LLM వివరిస్తుంది** | Forecast ని, దాని కారణాలని planners కి చిన్న note గా మార్చడం |

Table data మీద second కి 2,000 predictions కి, boosted tree కి LLM ఖర్చులో చాలా చిన్న భాగమే అవుతుంది, milliseconds లో జవాబిస్తుంది, మామూలుగా **ఇంకా ఎక్కువ** accurate. Interview లో ఈ మాట చెప్తే మీ ఆలోచన బాగుందని తెలుస్తుంది.

---

## 8. Design Review Checklist {#8-design-review-checklist}

- [ ] Baseline ఏంటి, దానికంటే ఎంత మెరుగ్గా ఉండాలి?
- [ ] ప్రతి feature predict చేసే సమయానికి నిజంగా తెలుసా?
- [ ] Labels ఎంత ఆలస్యంగా వస్తాయి?
- [ ] Training, production రెండూ అదే code తో features లెక్కిస్తాయా?
- [ ] సగటు మాత్రమే కాకుండా, ప్రతి ముఖ్యమైన గుంపుకీ results చూశామా?
- [ ] Model ఆగిపోతే users కి ఏం కనిపిస్తుంది?
- [ ] మెల్లగా చెడిపోతుంటే ఎలా గమనిస్తాం?
- [ ] ఎలా వెనక్కి వెళ్తాం, ఎంతసేపు పడుతుంది?
- [ ] మన system తన సొంత భవిష్యత్తు training data ని మారుస్తోందా?

### ప్రాక్టీస్ {#practice}

ఒక్కోదానికి 30 నిమిషాలు తీసుకోండి:

1. Food app కి **delivery సమయం అంచనా**. *ఏ తప్పు ఎక్కువ చెడ్డది, మరీ ముందు చెప్పడమా, మరీ ఆలస్యం చెప్పడమా?*
2. **ఏ customers వదిలి వెళ్తారు?** *Company ఆ జాబితాతో ఏం చేస్తుంది? దానివల్ల మీరు predict చేసేది మారుతుందా?*
3. Factory ఫొటోల నుంచి **పాడైన parts కనుక్కోవడం**, లోపాల ఫొటోలు 200 మాత్రమే. *Factory internet నెమ్మదైతే model ఎక్కడ నడుస్తుంది?*

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **పద్ధతి** | Goal, problem, labels, features, model, evaluation, serving, monitoring |
| **Offline, online** | ఏది test చేయాలో offline ఎంచుకుంటుంది, online నిర్ణయిస్తుంది |
| **ముందు batch** | సింపుల్, గట్టిది, input live లోనే తెలిస్తే తప్ప |
| **Recommendations** | ఒక funnel: candidates కనుక్కోండి, rank చేయండి, rules వాడండి |
| **Fraud** | ఆలస్యమైన labels, తప్పుల ఖర్చు, safe fallback |
| **Forecasting** | Global model, ranges, నమ్మే మనుషులు |
| **Maturity** | అన్నీ కట్టే బదులు, ఇప్పుడు బాధ పెట్టేది సరిచేయండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ML system లో ఎక్కువ భాగం model కాదు.** Labels, features, fallbacks, feedback loops, అది నిజ జీవితంలో పనిచేస్తుందా లేదా అని నిర్ణయిస్తాయి.

తర్వాత ప్రత్యేక roles కి మూడు pages: **AI DevOps Engineer Interview Guide**, **ML & MLOps Engineer Interview Guide**, **Agentic AI Engineer Interview Guide**. మీ లక్ష్యానికి సరిపోయేది చదవండి, లేదా మూడూ.
