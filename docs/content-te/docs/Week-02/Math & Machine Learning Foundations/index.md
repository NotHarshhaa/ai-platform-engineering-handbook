---
title: "Math & Machine Learning Foundations"
description: "Models లోపల ఏం జరుగుతుందో భయం లేకుండా: vectors, probability, statistics, loss, gradient descent, ముఖ్యమైన ML algorithms, overfitting."
weight: 33
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో `model.fit(X, y)` అన్నాం, model వచ్చేసింది. ఈ page లో ఆ డబ్బా తెరిచి చూద్దాం: **`fit` లోపల అసలు ఏం జరుగుతుంది?**

AI engineer అవ్వడానికి maths degree అక్కర్లేదు. నాలుగు ఆలోచనలు బాగా అర్థమైతే చాలు. తర్వాత వచ్చే దాదాపు అన్నీ వీటితోనే అర్థమవుతాయి:

| ఆలోచన | ఏ ప్రశ్నకి జవాబు? | మళ్లీ ఎక్కడ వస్తుంది? |
|---|---|---|
| **Vectors, matrices** | వస్తువులని numbers గా ఎలా మార్చాలి? | Embeddings (Weeks 6–7), transformers (Week 6), GPUs (Week 13) |
| **Probability** | Model కి ఎంత నమ్మకం ఉంది? | తర్వాతి token చెప్పడం, temperature (Week 6) |
| **Statistics** | ఈ result నిజమా, అదృష్టమా? | Evaluation, A/B tests (Weeks 5, 10) |
| **Gradients** | బాగుపడాలంటే ఎటు మార్చాలి? | Training, fine-tuning (Week 14) |

Bike నడపడానికి engine తయారుచేయడం రానక్కర్లేదు. కానీ engine, brake, gear ఏం చేస్తాయో తెలిస్తే బాగా నడుపుతారు, ఏదైనా కొత్త శబ్దం వస్తే ఏంటో ఊహించగలరు. ఇది కూడా అంతే.

> కొన్ని formulas వస్తాయి. భయపడకండి. ప్రతిదానికీ మామూలు మాటలు, నిజమైన numbers ఉన్నాయి. ముందు మాటలు చదవండి.

---

## 1. Vectors, Matrices & the Dot Product {#1-vectors-matrices--the-dot-product}

**Vector** అంటే ఒక వస్తువు గురించి చెప్పే numbers list. ఒక ఇల్లు `[120, 3, 15]` అవ్వొచ్చు: 120 m², 3 bedrooms, 15 ఏళ్ల పాతది. **Embedding** కూడా ఇదే, కాకపోతే ఒక text గురించి వందలు, వేల numbers.

**Matrix** అంటే numbers grid: చాలా vectors ఒకదాని కింద ఒకటి. మీ dataset ఒక matrix, ఒక్కో row ఒక్కో example.

### Dot product {#the-dot-product}

**Dot product** అంటే రెండు vectors లో ఒకే చోట ఉన్నవాటిని గుణించి, అన్నీ కూడటం. కిరాణా bill లాంటిది: (బియ్యం kg × price) + (పప్పు kg × price) + ...

```python
features = [120, 3, 15]          # size, bedrooms, age
weights  = [2.0, 10.0, -1.0]     # thousand € per unit of each feature

price = sum(f * w for f, w in zip(features, weights))
print(price)   # 255.0   (240 + 30 - 15)
```

దీన్ని రెండు పనులకి ఎప్పుడూ వాడతారు:

1. **Weighted sum:** "ఏది ఎంత ముఖ్యమో చూసి, అన్నీ కలుపు." ప్రతి neuron చేసేది ఇదే.
2. **Similarity:** "ఈ రెండు vectors ఒకే వైపు చూస్తున్నాయా?" Semantic search ఇలాగే పనిచేస్తుంది. (ముందు page లో చూసిన cosine similarity అంటే, పొడవుని సరిచేసిన dot product.)

**Matrix multiplication** అంటే చాలా dot products ఒకేసారి చేయడం. `(rows × n)` ని `(n × columns)` తో గుణిస్తే, మధ్యలో ఉన్న `n` రెండూ ఒకటే ఉండాలి. Result `(rows × columns)` వస్తుంది:

```text
(1000 houses × 3 features)  @  (3 weights × 1)  =  (1000 prices × 1)
```

AI కి GPUs ఎందుకు కావాలో ఇప్పుడు అర్థమవుతుంది. LLM లోపల ఎక్కువగా ఉండేది పెద్ద పెద్ద matrix multiplications. GPU అలాంటి చిన్న లెక్కలని వేల కొద్దీ ఒకేసారి చేస్తుంది.

### A matrix multiplication by hand {#a-matrix-multiplication-by-hand}

రెండు ఇళ్లు, ఒక్కోదానికి మూడు features. ఒక్కో ఇంటి గురించి రెండు విషయాలు కావాలి: ధర, నెలకి heating ఖర్చు.

```text
houses (2 × 3)              weights (3 × 2)           results (2 × 2)
size  beds  age             price  heating            price  heating
120    3    15      @        2       1          =      255    138
 50    1     2              10       1                 108     53
                            -1       1
```

మొదటి row, మొదటి column తీసుకోండి: 120×2 + 3×10 + 15×(-1) = **255**. మొదటి row, రెండో column: 120×1 + 3×1 + 15×1 = **138**. Result లో ప్రతి number ఒక dot product: ఎడమ నుంచి ఒక row, కుడి నుంచి ఒక column.

మొత్తం పని ఇంతే. Neural network లో ఒక layer సరిగ్గా ఈ table ఏ. కాకపోతే weights ని ఎవరూ చేతితో రాయరు.

### Distance or direction? {#distance-or-direction}

రెండు vectors ఒకేలా ఉన్నాయా అని రెండు రకాలుగా అడగొచ్చు:

| కొలత | ఏం అడుగుతుంది | ఉదాహరణ |
|---|---|---|
| **Euclidean distance** | చివరి points ఎంత దూరంలో ఉన్నాయి? | ఇళ్లు, customers, sensor values పోల్చడం |
| **Cosine similarity** | ఒకే వైపు చూస్తున్నాయా? | Texts పోల్చడం |

Text కి మామూలుగా దిశ ముఖ్యం. పిల్లుల గురించి చిన్న note, పెద్ద report ఒకేలాంటివే, ఒకదాని vector "పొడవు" ఎక్కువున్నా సరే. Cosine similarity పొడవుని పట్టించుకోదు. ఒకే దిశ అయితే 1, సంబంధం లేకపోతే 0. చాలా embedding models vectors ని ముందే పొడవు 1 కి మారుస్తాయి. అప్పుడు మామూలు dot product కూడా అదే జవాబు ఇస్తుంది, ఇంకా fast గా.

---

## 2. Probability & Softmax {#2-probability--softmax}

**Probability** అంటే 0 (జరగదు) నుంచి 1 (తప్పకుండా జరుగుతుంది) మధ్య ఒక number. AI models "ఇది spam" అని చెప్పవు. "92% spam అవ్వొచ్చు" అంటాయి. ఎక్కడ గీత గీయాలో **మీరు** నిర్ణయిస్తారు.

### Conditional probability {#conditional-probability}

`P(A | B)` అంటే "B నిజమని **తెలిసినప్పుడు**, A జరిగే అవకాశం ఎంత?" ఆకాశంలో మబ్బులు ఉన్నాయని తెలిస్తే వాన పడే అవకాశం పెరుగుతుంది కదా? LLM అంటే ఇదే పని చేసే పెద్ద machine:

```text
P(next word | "The capital of France is")  →  "Paris": 0.95, "a": 0.01, ...
```

### అరుదైనవి మనల్ని ఎందుకు మోసం చేస్తాయి? {#why-rare-events-fool-people}

1% transactions మాత్రమే fraud అనుకోండి. మీ model 90% fraud ని పట్టుకుంటుంది. మామూలు transactions లో 5% ని తప్పుగా పట్టుకుంటుంది. ఇప్పుడు అది ఒకదాన్ని పట్టుకుంటే, అది నిజంగా fraud అయ్యే అవకాశం ఎంత?

| 10,000 transactions లో | ఎన్ని? | పట్టుకున్నవి |
|---|---|---|
| Fraud (1%) | 100 | 90 |
| మామూలువి (99%) | 9,900 | 495 |

పట్టుకున్న 585 లో 90 మాత్రమే fraud, అంటే దాదాపు **15%**. Model మంచిదే అనిపించినా, ఎక్కువ alerts తప్పుడువే. దీన్నే **Bayes' theorem** అంటారు. మీరు కట్టే ప్రతి guardrail, fraud detector కి ఇది వర్తిస్తుంది.

### Softmax: scores ని probabilities గా మార్చడం {#softmax-scores-into-probabilities}

Models ముందు మామూలు scores ఇస్తాయి, వాటిని **logits** అంటారు. **Softmax** వాటిని probabilities గా మారుస్తుంది, అన్నీ కూడితే 1 వస్తుంది:

```python
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]
    total = sum(exps)
    return [round(e / total, 3) for e in exps]

print(softmax([2.0, 1.0, 0.1]))   # [0.659, 0.242, 0.099]
```

ప్రతి LLM చివర్లో ఈ step ఉంటుంది. **Temperature** దీన్ని ఎలా మారుస్తుందో Week 6 లో చూద్దాం.

### Softmax by hand {#softmax-by-hand}

అదే example ని మెల్లగా మళ్లీ చేద్దాం. Scores 2.0, 1.0, 0.1:

| Step | మొదటిది | రెండోది | మూడోది | మొత్తం |
|---|---|---|---|---|
| Score | 2.0 | 1.0 | 0.1 | |
| e to the power of score | 7.39 | 2.72 | 1.11 | 11.21 |
| మొత్తంతో భాగించు | 0.66 | 0.24 | 0.10 | 1 |

"e to the power of" ఎందుకు? రెండు కారణాలు. Negative scores ఉన్నా ప్రతి number positive అవుతుంది, probability negative గా ఉండలేదు కదా. ఇంకోటి, తేడాలని పెంచి చూపిస్తుంది: 1 point ఆధిక్యం 2.7 రెట్లు అవుతుంది. అందుకే గెలిచింది స్పష్టంగా కనిపిస్తుంది, మిగతావాటికి కూడా కొంత అవకాశం ఉంటుంది.

**Temperature** అంటే ఇంకో చిన్న step: ముందు scores ని ఒక number తో భాగించడం. 0.5 తో భాగిస్తే ప్రతి తేడా రెట్టింపు, దాదాపు ఎప్పుడూ favourite ఏ గెలుస్తుంది. 2 తో భాగిస్తే తేడాలు సగం, అరుదైన పదాలు కూడా ఎక్కువగా వస్తాయి:

```python
for temperature in (0.5, 1.0, 2.0):
    print(temperature, softmax([s / temperature for s in [2.0, 1.0, 0.1]]))
# 0.5 [0.864, 0.117, 0.019]
# 1.0 [0.659, 0.242, 0.099]
# 2.0 [0.502, 0.304, 0.194]
```

ప్రతి LLM playground లో ఉండే ఆ slider నిజంగా ఏం చేస్తుందో ఇప్పుడు మీకు తెలుసు.

### Probabilities multiply {#probabilities-multiply}

Agent లో ప్రతి step 95% సార్లు పనిచేస్తుంది, పనికి పది steps కావాలి అనుకుందాం. అన్నీ సరిగ్గా అయ్యే అవకాశం: 0.95 ని పదిసార్లు గుణించాలి, దాదాపు **60%**. పొడవైన agent పనులు ఎందుకు అంత తరచుగా fail అవుతాయో ఈ ఒక్క line చెప్తుంది. Week 8 లో checks, retries మీద అంత శ్రమ పెట్టేది కూడా అందుకే.

---

## 3. Statistics: నిజమా, అదృష్టమా? {#3-statistics-signal-or-luck}

| Term | మామూలు మాటల్లో |
|---|---|
| **Mean** | సగటు (average). ఒక్క పెద్ద value ఉన్నా తేడా వచ్చేస్తుంది |
| **Median** | మధ్యలో ఉన్న value. అంత సులువుగా తేడా రాదు |
| **Standard deviation** | Values మామూలుగా ఎంత దూరం దూరంగా ఉన్నాయి |
| **Percentile (p95)** | 95% values దీనికంటే తక్కువ లేదా సమానం. Latency కి వాడతారు |
| **Correlation** | రెండూ కలిసి మారుతున్నాయి. ఒకటి ఇంకోదానికి కారణం అని **చెప్పదు** |

Mean, median తేడా: ఒక hotel లో పది మంది మామూలు ఉద్యోగులు ఉన్నారు, ఒక కోటీశ్వరుడు వచ్చారు. సగటు జీతం కోట్లలోకి వెళ్తుంది, కానీ median దాదాపు మారదు.

AI engineer కి అన్నిటికంటే పనికొచ్చే అలవాటు ఈ ప్రశ్న: **ఈ తేడా నిజమేనా?**

Prompt A కి 43/50, prompt B కి 47/50 వచ్చాయి. B మంచిదా? **95% confidence interval** తో ఒక అంచనా వేయొచ్చు:

```python
import math

def interval(correct, total):
    p = correct / total
    margin = 1.96 * math.sqrt(p * (1 - p) / total)
    return round(p - margin, 2), round(min(1, p + margin), 2)

print(interval(43, 50))      # (0.76, 0.96)
print(interval(47, 50))      # (0.87, 1)
print(interval(470, 500))    # (0.92, 0.96)
```

50 examples తో ranges ఒకదాని మీద ఒకటి పడుతున్నాయి. అంటే ఆ "improvement" అదృష్టం కూడా అవ్వొచ్చు. 500 examples తో range చాలా చిన్నది అయింది. Test set చిన్నదైతే **పెద్ద** improvements మాత్రమే కనిపిస్తాయి. Week 10 evaluation page లో ఇది మళ్లీ వాడతాం.

### Average, median, and p95 in one story {#average-median-and-p95-in-one-story}

పది మంది users మీ chatbot ని ప్రశ్న అడిగారు. తొమ్మిది జవాబులకి 1 సెకను, ఒకదానికి 21 సెకన్లు పట్టింది.

- **Mean** 3 సెకన్లు. నిజానికి ఎవరూ 3 సెకన్లు ఆగలేదు.
- **Median** 1 సెకను. మామూలు user కి అనిపించింది ఇదే.
- **అన్నిటికంటే చెత్త** 21 సెకన్లు. మీ reviews లో కనిపించేది ఇదే.

అందుకే response times కి teams median, **ఇంకా** p95 లాంటి పెద్ద percentile కూడా చెప్తాయి. Average మామూలు అనుభవాన్నీ దాస్తుంది, బాధపెట్టేదాన్నీ దాస్తుంది.

### See luck with your own eyes {#see-luck-with-your-own-eyes}

ఇవి **సమానంగా మంచివైన** రెండు prompts: రెండూ 85% సార్లు సరిగ్గా చెప్తాయి. రెండిటినీ అన్నే ప్రశ్నలతో test చేసి, ఈ పోలికని 1,000 సార్లు చేద్దాం:

```python
import random

random.seed(1)
def score(n):
    return sum(random.random() < 0.85 for _ in range(n)) / n

for n in (50, 500):
    fooled = sum(abs(score(n) - score(n)) >= 0.05 for _ in range(1000))
    print(n, "questions: a gap of 5 points or more in", fooled, "of 1000 comparisons")
# 50 questions: a gap of 5 points or more in 485 of 1000 comparisons
# 500 questions: a gap of 5 points or more in 34 of 1000 comparisons
```

50 ప్రశ్నలతో, సమానంగా ఉన్న prompts కూడా దాదాపు **సగం సార్లు** 5 points లేదా ఎక్కువ తేడా చూపిస్తాయి. 500 తో 100 లో 3 సార్లే. అందుకే 50 examples మీద "B 5 points మెరుగు" అని ఎవరైనా చూపిస్తే, అడగాల్సిన ప్రశ్న: "మళ్లీ run చేస్తే ఏమవుతుంది?"

### Correlation isn't cause {#correlation-isnt-cause}

Ice cream అమ్మకాలు, నీళ్లలో మునిగే ప్రమాదాలు కలిసే పెరుగుతాయి. Ice cream ప్రమాదం కాదు. రెండిటికీ కారణం ఎండ. పనిలో కూడా ఇదే గొయ్యి ఉంటుంది: "X feature వాడే customers ఎక్కువ రోజులు ఉంటారు" అంటే, నమ్మకంగా ఉండేవాళ్లు ఎక్కువ features try చేస్తారని మాత్రమే కావచ్చు. ఖచ్చితంగా తెలుసుకోవాలంటే **experiment** చేయాలి: random గా సగం మందికి ఆ feature ఇచ్చి పోల్చండి.

---

## 4. Loss Functions: ఎంత తప్పో కొలవడం {#4-loss-functions-measuring-wrong}

Model బాగుపడాలంటే, ఎంత తప్పు చేసిందో చెప్పే ఒక్క number కావాలి. అదే **loss**. తక్కువ ఉంటే మంచిది.

| Loss | దేనికి? | మామూలు మాటల్లో |
|---|---|---|
| **Mean squared error (MSE)** | Numbers చెప్పడానికి | (చెప్పింది − నిజం)² ల సగటు. పెద్ద తప్పులకి చాలా పెద్ద శిక్ష |
| **Cross-entropy** | Categories, తర్వాతి tokens చెప్పడానికి | సరైన జవాబు చూసి model ఎంత ఆశ్చర్యపోయింది? |

ఒక example కి cross-entropy అంటే `-log(probability given to the right answer)`. అంటే సరైన జవాబుకి model ఇచ్చిన probability ని log తీసి minus పెట్టడం:

```python
import math

for p in (0.95, 0.5, 0.01):
    print(p, round(-math.log(p), 2))
# 0.95 0.05     confident and right: tiny loss
# 0.5  0.69     unsure: medium loss
# 0.01 4.61     confident and wrong: huge loss
```

నమ్మకంగా తప్పు చెప్తే పెద్ద loss. "నాకు సరిగ్గా తెలియదు" అని తప్పు చెప్తే చిన్న loss.

LLMs ని train చేసేది సరిగ్గా ఇదే loss తో: నిజమైన తర్వాతి token చూసి తక్కువ ఆశ్చర్యపోయేలా చేయడం, లక్షల కోట్ల సార్లు.

### Why do we square the mistakes? {#why-do-we-square-the-mistakes}

Delivery సమయం చెప్పే model కి రెండు versions ఉన్నాయి, నిమిషాల్లో వాటి తప్పులు ఇవి:

| | తప్పులు | సగటు తప్పు | Mean squared error |
|---|---|---|---|
| **Model A** | 5, 5, 5, 5 | 5 | 25 |
| **Model B** | 0, 0, 0, 20 | 5 | 100 |

సగటున రెండూ 5 నిమిషాలు తప్పు. కానీ B ఒకసారి 20 నిమిషాలు late. Square చేయడం వల్ల ఆ ఒక్క తప్పు చాలా ఖరీదవుతుంది. చాలా చిన్న తప్పుల కంటే ఒక్క పెద్ద తప్పు దారుణం అనుకుంటే MSE వాడండి. ప్రతి నిమిషం ఒకటే అనుకుంటే **mean absolute error** (MAE) వాడండి, దానికి A, B సమానం.

Loss గురించి ముఖ్యమైన పాఠం: **loss అంటే మీరు model కి ఇచ్చే ఆదేశం.** మీరు రాసిందే చేస్తుంది, మీ మనసులో ఉన్నది కాదు.

### Loss versus metric {#loss-versus-metric}

Beginners ఈ రెండిటినీ కలిపేస్తుంటారు:

| | **Loss** | **Metric** |
|---|---|---|
| **ఎవరి కోసం?** | Training algorithm | మనుషులు |
| **ఉదాహరణ** | Cross-entropy = 0.31 | 94% tickets సరిగ్గా వెళ్లాయి |
| **ఎలా ఉండాలి** | Weight కొంచెం మారితే ఇది కూడా కొంచెం మారాలి | తేలిగ్గా అర్థం కావాలి |

Accuracy తో train చేయలేం, ఎందుకంటే ఒక prediction తప్పు నుంచి సరైనదిగా మారేదాకా అది కదలదు. అనుసరించడానికి వాలు ఉండదు. Cross-entropy మాత్రం 30% నమ్మకం నుంచి 40% కి వెళ్లినా మెచ్చుకుంటుంది. తర్వాతి section కి కావాల్సిన సూచన అదే.

---

## 5. Gradient Descent: Models ఎలా నేర్చుకుంటాయి? {#5-gradient-descent-how-models-learn}

ఇప్పుడు మొత్తం AI కి గుండె లాంటి ఆలోచన.

మీరు కొండ మీద ఉన్నారు, దట్టమైన పొగమంచు. కింద లోయకి వెళ్లాలి. దూరం కనిపించదు, కానీ కాలి కింద నేల ఎటు వాలుగా ఉందో తెలుస్తుంది. కిందకి ఒక చిన్న అడుగు వేస్తారు, మళ్లీ చూసుకుంటారు, మళ్లీ అడుగు.

- మీరు ఉన్న **చోటు** = model weights.
- మీరు ఉన్న **ఎత్తు** = loss.
- కాలి కింద **వాలు** = **gradient**.
- మీ **అడుగు సైజు** = **learning rate**.

```text
new weight = old weight − learning rate × gradient
```

ఇదిగో, ఏ library లేకుండా నిజంగా train చేద్దాం. Data వెనక `y = 2x + 1` అనే rule ఉంది. Model కి అది తెలియదు, కనిపెట్టాలి:

```python
xs = [1, 2, 3, 4]
ys = [3, 5, 7, 9]            # the hidden rule: y = 2x + 1

w, b = 0.0, 0.0              # start knowing nothing
learning_rate = 0.05

for step in range(2000):
    errors = [(w * x + b) - y for x, y in zip(xs, ys)]
    grad_w = 2 * sum(e * x for e, x in zip(errors, xs)) / len(xs)
    grad_b = 2 * sum(errors) / len(xs)
    w -= learning_rate * grad_w       # step downhill
    b -= learning_rate * grad_b

print(round(w, 3), round(b, 3))   # 2.0 1.0
```

కనిపెట్టేసింది! కోట్ల weights ఉన్న LLM ని train చేసేది కూడా **ఇదే loop**. Weights, data చాలా ఎక్కువ, అంతే తేడా.

**Learning rate ఎంత పెట్టాలి?**

| Learning rate | ఏమవుతుంది? |
|---|---|
| మరీ చిన్నది | సరిగ్గా నేర్చుకుంటుంది, కానీ నత్తనడక |
| సరిపడా | Loss తొందరగా తగ్గి, తర్వాత నిలకడగా ఉంటుంది |
| మరీ పెద్దది | లోయని దాటి అవతలికి దూకేస్తుంది. Loss పెరుగుతుంది లేదా `nan` అవుతుంది |

పైన code లో `learning_rate = 0.2` పెట్టి, ఎలా పేలిపోతుందో చూడండి. Week 14 లో fine-tuning చేసేటప్పుడు ఇదే సమస్య మళ్లీ కనిపిస్తుంది.

**Mini-batches:** ప్రతి అడుగుకీ మొత్తం data చూడటం slow. అందుకే చిన్న చిన్న గుంపులు (batches) తీసుకుంటారు. అన్నం ఉడికిందా అని చూడటానికి ఒక్క మెతుకు పట్టుకుంటాం కదా, అలా. మొత్తం data ఒకసారి చూడటం అయిపోతే దాన్ని ఒక **epoch** అంటారు.

### The very first step, by hand {#the-very-first-step-by-hand}

ఆ loop లో ఒక్క step ని paper మీద చేద్దాం. రెండు numbers 0 దగ్గర మొదలవుతాయి, అందుకే ప్రతి prediction 0. Errors: -3, -5, -7, -9:

1. **Loss:** (9 + 25 + 49 + 81) ÷ 4 = **41**. ఘోరం, అనుకున్నట్టే.
2. **w కి gradient:** 2 × (-3×1 - 5×2 - 7×3 - 9×4) ÷ 4 = **-35**. Negative, అంటే w **పెరగాలి**.
3. **b కి gradient:** 2 × (-24) ÷ 4 = **-12**. ఇది కూడా పెరగాలి.
4. **Update:** w = 0 - 0.05 × (-35) = **1.75**, b = 0 - 0.05 × (-12) = **0.6**.

ఒక్క step తర్వాత model x = 1 కి 2.35 చెప్తోంది (నిజం 3), x = 4 కి 7.6 (నిజం 9). Loss 41 నుంచి దాదాపు **1.1** కి పడింది. మిగతా 1,999 steps మెరుగు దిద్దడానికే.

నిజమైన training కూడా ఇలాగే ఉంటుంది: మొదట్లో వేగంగా, తర్వాత చాలాసేపు నెమ్మదిగా. అందుకే పెద్దది ఏదైనా train చేసేటప్పుడు loss ని మొదట్లోనే చూడండి. మొదటి కొన్ని వందల steps లో తగ్గకపోతే, రాత్రంతా ఆగినా లాభం లేదు.

### Do we get stuck in the wrong valley? {#do-we-get-stuck-in-the-wrong-valley}

పొగమంచు వెనక ఇంకా లోతైన లోయ ఉందేమో అని అనుమానం రావడం సహజం. మన చిన్న example కి ఒక్కటే లోయ. పెద్ద networks కి లెక్కలేనన్ని లోయలు, కానీ training చేరేవి చాలావరకు దాదాపు సమానంగా మంచివే. Mini-batches లో ఉండే randomness కూడా model ని చిన్న గుంటల నుంచి కదిలించి బయటికి తెస్తుంది. నిజానికి చెత్త లోయల కంటే, తప్పు learning rate, చెత్త data ఏ ఎక్కువ training runs ని పాడుచేస్తాయి.

---

## 6. The Main Machine Learning Algorithms {#6-the-main-machine-learning-algorithms}

నేర్చుకోవడానికి మూడు పెద్ద దారులు ఉన్నాయి:

| రకం | దేని నుంచి నేర్చుకుంటుంది? | Example |
|---|---|---|
| **Supervised** | జవాబులు ఉన్న examples | Spam ఆ కాదా |
| **Unsupervised** | జవాబులు లేని examples | ఒకేలా ఉన్న customers ని గుంపులు చేయడం |
| **Reinforcement** | చేసిన పనికి వచ్చే rewards | Games ఆడటం, RLHF (Week 14) |

తెలుసుకోవాల్సిన algorithms ఇవి:

| Algorithm | ఎలా ఆలోచిస్తుంది? | దేనికి మంచిది? |
|---|---|---|
| **Linear regression** | బాగా సరిపోయే గీత గీస్తుంది | Numbers చెప్పడం, ఎందుకో వివరించడం |
| **Logistic regression** | Weighted sum ని 0–1 మధ్యకి నొక్కుతుంది | సింపుల్, fast classification. మొదట ఇదే try చేయండి |
| **Decision tree** | అవును/కాదు ప్రశ్నల flowchart | వివరించడం సులువు, కానీ తొందరగా overfit అవుతుంది |
| **Random forest** | చాలా trees vote వేస్తాయి | పెద్దగా tune చేయకుండానే మంచి results |
| **Gradient boosting** (XGBoost, LightGBM) | ప్రతి కొత్త tree ముందువాటి తప్పులు సరిచేస్తుంది | Table data కి చాలాసార్లు ఇదే best |
| **k-nearest neighbours** | దగ్గరగా ఉన్న examples ని చూస్తుంది | సింపుల్ search. Vector search వెనక ఆలోచన ఇదే |
| **k-means** | k మధ్య points చుట్టూ గుంపులు చేస్తుంది | Customers, topics ని గుంపులు చేయడం |
| **PCA** | చాలా columns ని కొన్నిటికి తగ్గిస్తుంది | Embeddings ని బొమ్మగా చూడటం |

### LLM ఎప్పుడు వాడకూడదు? {#when-not-to-use-an-llm}

| పని | ముందు ఇది try చేయండి |
|---|---|
| Customer table నుంచి churn చెప్పడం | Gradient boosting: తక్కువ ఖర్చు, fast, test చేయడం సులువు |
| వచ్చే నెల sales అంచనా | Time-series లేదా regression model |
| దగ్గరగా ఉన్న 10 documents వెతకడం | Embeddings, vector search |
| Text ని కుదించడం, దాని మీద ప్రశ్నలకి జవాబు | LLM |

చిన్న tool సరిపోయే చోట చిన్న tool నే వాడటం అనుభవానికి గుర్తు. Interviews లో కూడా ఇది ఇష్టంగా అడుగుతారు.

### How a tree decides, and why a forest helps {#how-a-tree-decides-and-why-a-forest-helps}

"ఈ customer వెళ్లిపోతారా?" అనేదానికి ఒక చిన్న decision tree:

```text
support tickets > 4?
├─ yes ─► customer for less than 6 months?
│          ├─ yes ─► leaves (80%)
│          └─ no  ─► stays  (60%)
└─ no  ─► stays (95%)
```

దీన్ని కట్టడానికి algorithm ప్రతి column, ప్రతి cut try చేసి, రెండు groups ని బాగా విడగొట్టేదాన్ని ఉంచుకుంటుంది. తర్వాత ప్రతి కొమ్మ లోపల మళ్లీ అదే వెతుకుతుంది. ఎవరికైనా పైకి చదివి వినిపించొచ్చు. దీని అందం అదే.

బలహీనత: data లో కొన్ని rows మారిస్తే, పూర్తిగా వేరే tree రావచ్చు. ప్రతి customer కి సొంత కొమ్మ వచ్చేదాకా పెరగనిస్తే, table ని బట్టీ పట్టేసినట్టే.

**Random forest** దీన్ని ఒక కమిటీ లాగా సరిచేస్తుంది. వందల trees పెంచుతుంది, ఒక్కోటి కొన్ని rows, కొన్ని columns మాత్రమే చూస్తుంది, అందుకే ఒక్కోటి వేరే తప్పులు చేస్తుంది. తర్వాత vote వేస్తాయి. తప్పులు ఎక్కువగా ఒకదాన్ని ఒకటి కొట్టేసుకుంటాయి, అన్నీ ఒప్పుకున్నది మామూలుగా నిజమే అవుతుంది.

### Supervised, in everyday words {#supervised-in-everyday-words}

- **Supervised** learning అంటే జవాబుల పేపర్ ఉన్న teacher: ఇవి 1,000 emails, వీటిలో ఇవి spam.
- **Unsupervised** learning అంటే కలిసిపోయిన photos డబ్బా: అందులో ఏముందో ఎవరూ చెప్పరు, అయినా కుప్పలు పెట్టొచ్చు.
- **Reinforcement** learning అంటే కుక్కకి training: ఎలా చేయాలో చెప్పరు, బాగా చేస్తే బిస్కెట్ ఇస్తారు.

ఈరోజు డబ్బు సంపాదించే systems ఎక్కువగా supervised ఏ. అందుకే మీ దగ్గర ఉండగలిగే అత్యంత విలువైనది మామూలుగా గొప్ప algorithm కాదు. **సరైన జవాబులతో** ఉన్న మంచి examples.

---

## 7. Overfitting & the Bias–Variance Trade-off {#7-overfitting--the-biasvariance-trade-off}

పాత question papers బట్టీ పట్టిన student, పాత paper ఇస్తే 100 తెచ్చుకుంటారు. కొత్త paper ఇస్తే fail అవుతారు. అదే **overfitting**.

| | Training score | Test score | ఏం చేయాలి? |
|---|---|---|---|
| **Underfitting** (high bias) | చెడ్డది | చెడ్డది | ఇంకా శక్తి ఉన్న model, మంచి features, ఎక్కువ training |
| **Good fit** | మంచిది | మంచిది | Production కి పంపండి, తర్వాత గమనిస్తూ ఉండండి |
| **Overfitting** (high variance) | చాలా బాగుంది | చెడ్డది | ఎక్కువ data, సింపుల్ model, regularization, ముందే ఆపేయడం |

**Regularization** అంటే model మరీ complicated అవ్వకుండా చిన్న శిక్ష వేయడం. ఉదా. పెద్ద weights ఉంటే loss కి కొంచెం కలపడం.

Data ని ఎప్పుడూ మూడు భాగాలు చేయండి: **training** (నేర్చుకోవడానికి), **validation** (settings ఎంచుకోవడానికి), **test** (చివర్లో ఒక్కసారి, నిజాయితీగా చూడటానికి). Textbook, practice test, final exam అన్నట్టు.

**Data leakage** తో జాగ్రత్త. అంటే test set లో ఉన్న సమాచారం ఎలాగో training లోకి జారిపోవడం, question paper leak అయినట్టే. Results నమ్మలేనంత బాగుంటే, ముందు leakage నే అనుమానించండి.

### Watch it happen {#watch-it-happen}

నిజానికి straight line మీద ఉన్న, కొంచెం చెదిరిన పన్నెండు points. ముందు straight line (degree 1), తర్వాత బాగా వంగే గీత (degree 9) పెట్టి చూద్దాం:

```python
import numpy as np

rng = np.random.default_rng(3)
x = np.linspace(0, 1, 12)
y = 2 * x + 1 + rng.normal(0, 0.2, 12)
x_new = np.linspace(0.02, 0.98, 50)
y_new = 2 * x_new + 1 + rng.normal(0, 0.2, 50)

for degree in (0, 1, 9):
    curve = np.polynomial.Polynomial.fit(x, y, degree)
    train = np.mean((curve(x) - y) ** 2)
    test = np.mean((curve(x_new) - y_new) ** 2)
    print(f"degree {degree}: training error {train:.3f}, test error {test:.3f}")
# degree 0: training error 0.535, test error 0.336
# degree 1: training error 0.090, test error 0.038
# degree 9: training error 0.014, test error 0.122
```

Degree 0 అంటే అడ్డంగా ఉన్న గీత. ఈ పనికి మరీ సింపుల్, రెండు చోట్లా చెత్తగా ఉంది (underfitting). కొత్త points మీద Degree 1 అన్నిటికంటే బాగుంది. Degree 9 కి training error **అన్నిటికంటే తక్కువ**, కానీ కొత్త points మీద straight line కంటే మూడు రెట్లు చెత్తగా ఉంది: ప్రతి చిన్న కుదుపుకీ వంగిపోయింది. మూడు lines output లో overfitting అంటే ఇదే.

### What to do about it, in order {#what-to-do-about-it-in-order}

1. Training score కి, validation score కి మధ్య **తేడా చూడండి**. పెద్ద తేడా అంటే overfitting. రెండూ చెత్తగా ఉంటే underfitting.
2. **Overfitting ఆ?** ముందు ఎక్కువ data, తర్వాత తక్కువ లేదా సింపుల్ features, తర్వాత గట్టి regularization.
3. **Underfitting ఆ?** దానికి వ్యతిరేకం: మంచి features, ఇంకా శక్తి ఉన్న model, ఎక్కువ training.
4. **Split చూడండి.** ఒకే customer రెండు వైపులా ఉన్నారా? అయితే ఏ score నీ నమ్మలేం.

Regularization ని ఇలా ఊహించుకోండి: "కష్టమైన వివరణలు వాడొచ్చు, కానీ ఒక్కోదానికి కొంచెం ధర కట్టాలి" అని model కి చెప్పడం. నిజంగా పనికొస్తే వాడుతుంది, noise ని వివరించడానికే అయితే వదిలేస్తుంది.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Vectors and dot products** | వస్తువులని numbers గా చెప్పి, కలపడం లేదా పోల్చడం |
| **Probability and softmax** | Scores ని "ఏది ఎంత అవకాశం?" గా మార్చడం |
| **Bayes' lesson** | అరుదైన విషయం అయితే, ఎక్కువ alarms తప్పుడువే |
| **Confidence intervals** | చిన్న test sets పెద్ద improvements ని మాత్రమే నిరూపిస్తాయి |
| **Loss** | "ఎంత తప్పు?" కి ఒక్క number |
| **Gradient descent** | వాలు చూడు, కిందకి అడుగు వెయ్యి, మళ్లీ చెయ్యి |
| **Classic algorithms** | Tables లో data కి చాలాసార్లు LLM కంటే మంచివి |
| **Overfitting** | నేర్చుకోవడం బదులు బట్టీ పట్టడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Model ని train చేయడం అంటే మాయ కాదు. ఎంత తప్పో కొలిచి, numbers ని కొంచెం మార్చి, తప్పుని కొంచెం తగ్గించడం. అది చాలాసార్లు చేయడం, అంతే.**

తర్వాత **Applied Machine Learning** లో, ఈ algorithms ని నిజమైన సమస్యల మీద వాడదాం: అరుదుగా జరిగేవి, thresholds ఎంచుకోవడం, forecasting, recommendations.
