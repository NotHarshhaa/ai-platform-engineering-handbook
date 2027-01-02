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

### The method in action: five minutes at the whiteboard {#the-method-in-action-five-minutes-at-the-whiteboard}

Interviewer అన్నారు: "ఏ push notification పంపాలో నిర్ణయించే system design చేయండి." మంచి మొదలు ఇలా ఉంటుంది:

> "Models కంటే ముందు, మనం ఏ నిర్ణయం మారుస్తున్నాం? ఈరోజు అందరికీ సాయంత్రం 6 కి ఒకే message వెళ్తోంది, కదా? లక్ష్యం ఏంటి: message తెరవడమా, customers ఉండిపోవడమా? నేను 30 రోజుల తర్వాత కూడా active గా ఉన్నవాళ్లని ఎంచుకుంటా. ఎందుకంటే గట్టిగా అరిచి open rate పెంచొచ్చు, కానీ customer పోతారు."
>
> "అంటే ప్రతి user కి, ప్రతి message కి, 24 గంటల్లో పనికొచ్చే visit జరిగే అవకాశం predict చేస్తా. అన్నిటికంటే సింపుల్ baseline: ఈ వారం ఎక్కువ మందికి నచ్చిన message పంపడం."
>
> "Labels: వచ్చారా లేదా ఒక రోజులో తెలుస్తుంది. కానీ ఒక గొయ్యి ఉంది. Notifications ఆపేసినవాళ్లు మన data లోంచి మాయమవుతారు. అందుకే దాన్ని guardrail గా చూస్తా: **1,000 పంపితే ఎంతమంది notifications ఆపేశారు**."

ఇంకా ఎవరూ algorithm పేరు ఎత్తలేదు. కానీ interviewer కి మూడు విషయాలు తెలిసిపోయాయి: ఈ మనిషి ML ని వ్యాపారంతో కలుపుతారు, baseline ఉంది, data లో గొయ్యిల కోసం చూస్తారు.

45 నిమిషాలు ఉంటే మంచి విభజన: లక్ష్యం, prediction, labels కి దాదాపు 10, మొత్తం బొమ్మకి 15, ఒకటి రెండు చోట్ల లోతుగా వెళ్లడానికి 15, monitoring, ప్రశ్నలకి 5. తొందరగా గీయండి. ఏ పొడవైన వివరణ కంటే ఐదు boxes బొమ్మ మాటల్ని బాగా నడిపిస్తుంది.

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

### Where does 58 come from? {#where-does-58-come-from}

రెండో function ని మెల్లగా చూద్దాం, interviewers కి ఈ లెక్క అంటే ఇష్టం. సెకనుకి 2,000 requests, ఒక్కోటి ఒక worker ని 0.020 సెకన్లు busy గా ఉంచుతుంది. అంటే ప్రతి సెకను వచ్చే పని 2,000 × 0.020 = **40 సెకన్ల పని**. సరిపెట్టుకోవడానికే కనీసం 40 workers కావాలి.

కానీ 40 workers అయితే 100% busy. అప్పుడు చిన్న అల వచ్చినా ఎప్పటికీ తగ్గని queue తయారవుతుంది. అందుకే 70% load కి plan చేయండి: 40 ÷ 0.7 ≈ 57.1, అంటే **58**. దీన్ని Little's law అంటారు, supermarket counters కి కూడా ఇదే పనిచేస్తుంది.

### A budget for 100 ms {#a-budget-for-100-ms}

"100 ms లోపు" అనేది ఒక number కాదు. అది మొత్తం, ప్రతి భాగానికీ తన వాటా కావాలి:

| భాగం | Budget |
|---|---|
| మన దగ్గరికి network, మళ్లీ వెనక్కి | 20 ms |
| Online store నుంచి features చదవడం | 15 ms |
| Model నడపడం | 10 ms |
| Rules, logging | 5 ms |
| **మిగులుగా ఉంచుకున్నది** | **50 ms** |

అంత పెద్ద మిగులు ఎందుకు? ఎందుకంటే మీరు మాట ఇచ్చేది **slow** requests వేగానికి, సగటుకి కాదు. ఒక feature కి సగటున 15 ms, కానీ వందలో ఒకసారి 60 ms పడితే, ఆ వందలో ఒక customer ఇంకా ఆగుతూనే ఉన్నారు. ప్రతి భాగానికీ సమయ పరిమితి పెట్టి, అది అయిపోతే ఏం చేయాలో ముందే నిర్ణయించండి. ఉదాహరణకి feature రాకపోతే default value వాడండి.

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

### One visit, followed through the funnel {#one-visit-followed-through-the-funnel}

Asha shop app తెరిచింది. నిన్న running shoes చూసింది.

1. **Candidates (20 ms).** Vector search తన అభిరుచికి దగ్గరగా 300 products తెస్తుంది. "తను చూసినవాటిలాంటివి" నుంచి ఇంకో 100, "ఈరోజు India లో popular" నుంచి 100. ఒక్క తెలివైన source కంటే చాలా సింపుల్ sources మేలు, ఒకటి వదిలేసింది ఇంకోటి పట్టుకుంటుంది.
2. **Ranking (50 ms).** ఆ 500 లో ఒక్కోదానికి కొనే అవకాశాన్ని model చెప్తుంది. తన మామూలు ధరలో ఉన్న shoes కి 4%. Luxury వాటికి 0.3%.
3. **Rules (5 ms).** రెండు sold out. Top ఇరవైలో పదకొండు blue running shoes ఏ, అందుకే variety rule మూడు ఉంచి వేరేవాటికి చోటు ఇస్తుంది.
4. **Logging.** ఏం చూపించాం, **ఏ స్థానంలో**, ఏ model ఎంచుకుంది అనేవి దాచుతాం. రేపటి training data అదే. ఈరోజు స్థానం దాచడం మర్చిపోతే, వచ్చే నెల దాన్ని సరిచేయలేరు.

### How long should the A/B test run? {#how-long-should-the-ab-test-run}

3% visitors కొంటున్నారు, 3.15% కావాలి, అంటే 5% మెరుగుదల. ఇంత చిన్న తేడా నమ్మకంగా చూడాలంటే **ఒక్కో group లో** దాదాపు 200,000 visitors కావాలి. రోజుకి పది లక్షల మంది వస్తే తొందరగానే అవుతుంది, అయినా కనీసం ఒకటి రెండు పూర్తి వారాలు నడపండి. ఆదివారాలు జనం వేరేలా కొంటారు. కొత్త design కి మొదట్లో, కొత్తది కాబట్టే ఎక్కువ clicks వస్తాయి.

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

### What's the system worth? {#whats-the-system-worth}

ఖర్చుల్ని పక్కపక్కన పెట్టండి, వ్యాపారం వాళ్లతో మాట్లాడేది ఇదే. రోజుకి 100,000 payments, 0.2% fraud, ఒక fraud సగటున $120 నష్టం అనుకుందాం:

```python
payments, fraud_rate, loss = 100_000, 0.002, 120
def daily_cost(caught, reviewed, review_cost=3.0, blocked_good=0, lost_margin=8.0):
    missed = payments * fraud_rate * (1 - caught) * loss
    return round(missed + reviewed * review_cost + blocked_good * lost_margin)

print("no system:   ", daily_cost(caught=0.0, reviewed=0))
print("rules only:  ", daily_cost(caught=0.40, reviewed=800, blocked_good=300))
print("model + rules:", daily_cost(caught=0.75, reviewed=1000, blocked_good=150))
# no system:    24000
# rules only:   19200
# model + rules: 10200
```

రెండు విషయాలు తేలిగ్గా మిస్ అవుతాయి. **Reviews కి డబ్బు ఖర్చు**, అందుకే మనుషుల దగ్గరికి ఎక్కువ పంపడం ఉచితం కాదు. **ఆపేసిన మంచి customers** నిజమైన నష్టం. చాలా systems దాన్ని అసలు కొలవవు, ఎందుకంటే ఆ customers complaint చేయరు. తిరిగి రారు, అంతే.

ఇలాంటి table ఉంటే కష్టమైన ప్రశ్నకి సింపుల్ జవాబు వస్తుంది: 75% బదులు 80% పట్టుకోవాలా? ఎక్కువ reviews, ఆపేసిన customers వల్ల అయ్యే ఖర్చు రోజుకి దాదాపు $1,200 కంటే తక్కువైతేనే.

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

### From a forecast to an order {#from-a-forecast-to-an-order}

Model ఇలా అంది అనుకుందాం: "రేపు దాదాపు 40 litres పాలు అమ్ముడవుతాయి, పదిలో తొమ్మిదిసార్లు 28 నుంచి 55 మధ్య." Shop ఎన్ని order చేయాలి? 40 కాదు. ఒక్కో తప్పుకి నష్టం చూడండి:

- ఒక litre **తక్కువైతే**: $0.30 లాభం పోయింది, బహుశా ఒక customer కి చిరాకు.
- ఒక litre **ఎక్కువైతే**: $0.70 చెత్తబుట్టలోకి.

పారేయడం రెండు రెట్లకి పైగా బాధిస్తుంది, అందుకే మధ్య కంటే కొంచెం **తక్కువ** order చేయండి. Rule సింపుల్: demand దానికంటే తక్కువ ఉండే అవకాశం 0.30 ÷ (0.30 + 0.70) = **30%** అయ్యే స్థాయిని ఎంచుకోండి. అది బహుశా 36 litres. పాడవ్వని batteries కి అదే లెక్క, మధ్య కంటే చాలా **ఎక్కువ** order చేయమంటుంది.

ఒక్క number ఎందుకు చాలదో ఇదే చెప్తుంది. Forecast **ప్రపంచం** గురించి చెప్తుంది, range + ఖర్చులు కలిసి **నిర్ణయం** చెప్తాయి.

### Zero isn't always zero {#zero-isnt-always-zero}

Data అంటోంది: మంగళవారం, 0 గొడుగులు అమ్ముడయ్యాయి. ఎవరికీ అక్కర్లేదా? రోజంతా వాన పడింది, చివరి గొడుగు పొద్దున 9 కే అమ్ముడైపోయింది. ఆ సున్నా మీద train చేస్తే model "వాన పడితే గొడుగులు అమ్ముడవ్వవు" అని నేర్చుకుంటుంది, తక్కువ order చేస్తుంది, ఇంకా తొందరగా అయిపోతాయి, ఇంకా ఎక్కువ సున్నాలు కనిపిస్తాయి. System తనని తానే తప్పులోకి నెట్టుకుంది. Sold-out అయిన రోజుల్ని గుర్తు పెట్టి వదిలేయండి, లేదా ఎంత అమ్ముడయ్యేదో అంచనా వేయండి.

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

### One team, step by step {#one-team-step-by-step}

- **January, level 0.** Data scientist notebook లో churn model train చేసి, file ని developer కి email చేశారు. March లో అది వింతగా ప్రవర్తించింది, ఏ data తో train అయిందో ఎవరూ చెప్పలేకపోయారు.
- **April, level 1.** Code Git లోకి వెళ్లింది, ప్రతి run MLflow లో record అవుతుంది, model కి version number వచ్చింది. రెండు వారాలు పట్టింది. "ఏ data?" అనేదానికి ఇప్పుడు ఒక్క నిమిషంలో జవాబు.
- **September, level 2.** ఇప్పుడు నాలుగు models, చేతితో మళ్లీ train చేయడానికి వారానికి ఒక రోజు పోతోంది. ప్రతి ఆదివారం ఒక pipeline చేసి report పంపుతుంది.
- **Level 3?** నాలుగు models, ఐదుగురు మనుషులు: ఇప్పుడే కాదు, బహుశా ఎప్పటికీ వద్దు.

ప్రతి అడుగు వాళ్లకి నిజంగా ఉన్న బాధకి జవాబు. Copy చేయాల్సింది ఇదే. Interview లో "level 1 తో మొదలుపెడతా, ఇవి జరిగితే పైకి వెళ్తా" అనేది, పదిహేను tools ఉన్న బొమ్మ కంటే ఎంతో మంచి జవాబు.

### The gate before a new model goes live {#the-gate-before-a-new-model-goes-live}

ఆదివారం pipeline, live model ని మార్చే ముందు ఇవన్నీ నిజం అవ్వాలి:

1. Data checks pass అయ్యాయి, rows ఒక్కసారిగా తగ్గలేదు.
2. కొత్త model **చివరి** నెల మీద ఇప్పటిదానికంటే బాగుంది.
3. కొత్త customers, ఏదైనా దేశం లాంటి ముఖ్యమైన group కి స్పష్టంగా చెత్తగా లేదు.
4. తగినంత వేగంగా ఉంది, నిజమైన serving environment లో file load అవుతోంది.
5. వెనక్కి వెళ్లడానికి ఒక్క command చాలు, ఎవరో ఒకరు చేసి చూశారు.

ఒక్కటి fail అయినా పాత model ఉంచి message పంపండి. పనిచేసే పాత model ఎప్పుడూ emergency కాదు.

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
