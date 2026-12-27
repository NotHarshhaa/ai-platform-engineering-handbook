---
title: "Advanced Deployment Strategies"
description: "కొత్త models ని భయం లేకుండా బయటికి వదలడం: blue-green, canary, shadow, A/B tests, feature flags, automatic rollback."
weight: 20
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో ML platform మొత్తం ఎలా అమరుతుందో చూశాం. ఈ page లో ఏ platform కి అయినా అతి ప్రమాదకరమైన క్షణాల్లో ఒకదాన్ని దగ్గరగా చూద్దాం: **కొత్త version ని బయటికి వదలడం**.

ప్రతి release ఒక చిన్న జూదం. కొత్త model tests pass అయింది, సరే. కానీ **నిజమైన** traffic లో బాగా నడుస్తుందా? Latency నిలబడుతుందా? కొత్త recommendations users కి నచ్చుతాయా?

అమాయకపు పద్ధతి: పాతది ఆపు, కొత్తది పెట్టు, దేవుడి మీద భారం వేయి. కొత్తది పాడైతే **ప్రతి user** కి దెబ్బ, పాతదానికి వెళ్లడం కూడా నెమ్మది.

మంచి deployment strategies "దేవుడి మీద భారం" బదులు **మన చేతిలో ఉన్న risk** ఇస్తాయి. ఒక hotel menu మారుస్తోంది అనుకోండి. తొందరపడే hotel రాత్రికి రాత్రి మొత్తం menu మార్చేస్తుంది. జాగ్రత్త ఉన్న hotel కొత్త వంటని ముందు staff కి పెడుతుంది (shadow testing), తర్వాత కొన్ని tables కి ఇస్తుంది (canary), ఎలా స్పందిస్తున్నారో చూస్తుంది, నచ్చకపోతే ఇవ్వడానికి పాత వంట రెడీగా ఉంచుతుంది (rollback).

| Strategy | అసలు ఆలోచన | ఎక్కడ? |
|---|---|---|
| **Blue-green** | రెండు environments. Traffic మొత్తం ఒకేసారి మార్చు, కావాలంటే వెంటనే వెనక్కి | Section 1 |
| **Canary** | కొత్తదానికి కొద్ది శాతం traffic, మెల్లగా పెంచు | Section 2 |
| **Progressive delivery** | మెల్లగా పెంచడాన్ని metrics చూసి తనే చేసేలా | Section 3 |
| **Traffic splitting** | "ఇక్కడికి X%, అక్కడికి Y%" అసలు ఎలా జరుగుతుంది | Section 4 |
| **Feature flags** | మళ్లీ deploy చేయకుండా on/off | Section 5 |
| **A/B testing** | నిజమైన ఫలితాల్లో ఏ model మంచిదో నిరూపించడం | Section 6 |
| **Shadow deployment** | Users కి ఏమీ తెలియకుండా నిజమైన traffic మీద test | Section 7 |
| **Automated rollback** | చెడ్డ release ని seconds లో, తనంతట తానే వెనక్కి | Section 8 |

మిగతా page లో ఇవి నిజంగా పనిచేయడానికి కావాల్సినవి: zero-downtime design, scaling, load testing, chaos engineering, deployment observability.

---

## 1. Blue-Green Deployment Strategy {#1-blue-green-deployment-strategy}

**Blue-green deployment** లో **ఒకేలాంటి రెండు production environments** ఉంటాయి: **Blue**, **Green**. ఎప్పుడూ ఒకటి live, ఇంకోటి ఖాళీగా (లేదా రెడీగా) ఉంటుంది.

```text
Step 1: Blue is live           Users ──► [BLUE v1]     [GREEN idle]
Step 2: Deploy v2 to Green     Users ──► [BLUE v1]     [GREEN v2] ← test it privately
Step 3: Switch traffic         Users ──────────────────► [GREEN v2]   [BLUE v1 still warm]
Step 4: Problem? Switch back   Users ──► [BLUE v1]     (back to v1 in seconds)
```

ఎలా పనిచేస్తుంది:

1. **Blue** ఇప్పుడున్న version (v1) తో traffic అంతా చూసుకుంటోంది.
2. కొత్త version (v2) ని **Green** లో పెడతారు. ఇంకా users ఎవరూ రారు.
3. **Green ని బాగా test చేయండి**: smoke tests, API checks, model load అయిందా, సరైన predictions ఇస్తోందా. Risk లేదు, అక్కడ నిజమైన users లేరు కాబట్టి.
4. Green బాగుంటే **load balancer ని మార్చండి** (లేదా DNS, Kubernetes Service). Traffic అంతా Green కి. మార్పు దాదాపు వెంటనే.
5. **ఏదైనా తేడా వస్తే** మళ్లీ Blue కి మార్చండి. అది ఇంకా నడుస్తోంది, v1 load అయి ఉంది, రెడీ.
6. Green కొంతకాలం బాగా నడిచాక, **తర్వాత** release కి Blue standby అవుతుంది.

ఇంట్లో inverter లాంటిది: కరెంటు పోగానే switch.

**ML కి ఎందుకు బాగుంటుంది?** Model అన్ని offline tests pass అయినా, మీరు ఊహించని నిజమైన inputs మీద విచిత్రంగా ప్రవర్తించొచ్చు. Blue-green **వెంటనే బయటపడే దారి** ఇస్తుంది.

**ఇబ్బందులు:**

- **ఖర్చు:** release సమయంలో దాదాపు రెట్టింపు infrastructure. GPUs తో model serving అయితే బాగా ఖరీదు.
- **అంతా లేదా ఏమీ లేదు:** ఒకేసారి **100%** users మారతారు. చిన్న సమస్య ఉన్నా వెనక్కి మార్చేదాకా అందరికీ కనిపిస్తుంది. దీనికి జవాబు canary.
- **ఉమ్మడి data:** రెండు versions ఒకే database వాడితే schema మార్పులు జాగ్రత్తగా చేయాలి (Section 9 లో expand-contract pattern చూడండి).

---

## 2. Canary Deployment Strategy {#2-canary-deployment-strategy}

Blue-green అంటే 0% లేదా 100%. **Canary deployment** **మెల్లగా**: నిజమైన users లో కొద్దిమందికి ముందు కొత్త version.

పేరు బొగ్గు గనుల నుంచి వచ్చింది. Miners ఒక canary పిట్టని లోపలికి తీసుకెళ్లేవాళ్లు. విషవాయువు వస్తే ముందు పిట్టకి తెలిసేది, మనుషులు బయటపడటానికి సమయం దొరికేది. Software లో ఆ "canary" అంటే ముందుగా కొత్త version అందుకునే కొద్దిమంది users. తేడా ఉంటే వాళ్లకే, మీరు ఈలోపు పట్టుకుంటారు. అన్నం ఉడికిందా అని ఒక్క మెతుకు పట్టుకుని చూసినట్టు.

మామూలు canary rollout:

```text
v2 traffic:  1%  ──►  5%  ──►  20%  ──►  50%  ──►  100%
             │        │        │         │
           watch    watch    watch     watch     (e.g. 30 minutes at each step)
             └──── any problem at any step? ──► send v2 back to 0% and investigate
```

ప్రతి step లో చూడాల్సినవి:

| Metric రకం | ఉదాహరణలు |
|---|---|
| **Technical** | Error rate, latency (p95/p99), CPU/GPU వాడకం |
| **Model** | Predictions ఎలా పంచుకుంటున్నాయి, confidence scores, ఖాళీ లేదా తప్పు outputs |
| **Business** | ఎంతమంది కొన్నారు, ఎంతమంది click చేశారు, support tickets |

ఏదైనా తేడాగా అనిపిస్తే **v2 ని 0% కి దించేయండి**. ఆ step లో ఉన్న కొద్ది శాతమే (1% లేదా 5%, ఎక్కడ దాకా వెళ్లారో అంత) చూశారు. పైగా వెతకడానికి మీ దగ్గర ఇప్పుడు నిజమైన production data ఉంది.

**ML కి blue-green కంటే canary చాలాసార్లు ఎందుకు మంచిది?** Staging ఎంత బాగా కట్టినా నిజమైన traffic, నిజమైన మనుషుల ప్రవర్తన, విచిత్రమైన cases ని పూర్తిగా copy చేయలేదు. Canary **నిజం** మీదే check చేస్తుంది, ఒక్కో step. ఇంకా "జనం ఇంకా కొంటున్నారా?" లాంటి business metrics నిజమైన users తో **మాత్రమే** కొలవగలం.

**ఎవరిని ముందు పంపాలి?** యాదృచ్ఛికంగా కాకుండా, ఎంచుకోవచ్చు:

- మీ company ఉద్యోగులు,
- తమంతట తామే ఒప్పుకున్న beta testers,
- ఒక region లేదా market,
- లేదా risk తక్కువ ఉన్న users.

(Traffic నిజంగా ఎలా విడిపోతుందో Section 4 లో.)

---

## 3. Progressive Delivery Concepts {#3-progressive-delivery-concepts}

**Progressive delivery** అంటే canary, traffic splitting, feature flags అన్నీ కలిపిన పెద్ద ఆలోచన: **మార్పులని మెల్లగా వదలండి, ముందుకి వెళ్లాలా వద్దా metrics చెప్పనివ్వండి.**

ముఖ్యమైన విషయం: **deploy**, **release** రెండూ వేరు:

| | అర్థం |
|---|---|
| **Deploy** | కొత్త code లేదా model servers మీద నడవడం మొదలవ్వడం |
| **Release** | నిజంగా users కి చూపించడం |

కొత్త shop లో సామాను సర్దడం deploy, shutter ఎత్తడం release. ఎవరికీ **release** చేయకుండానే production కి **deploy** చేయొచ్చు. తర్వాత 1% కి, 10% కి, కొన్ని groups కి, చివరికి అందరికీ.

"చేత్తో జాగ్రత్తగా canary చేయడం" కి దీనికి తేడా **automation**. **Argo Rollouts** (Week 4 లోని Argo CD కి చక్కని జోడీ), **Flagger** లాంటివి rollout సమయంలో metrics చూస్తూ తామే నిర్ణయిస్తాయి:

```yaml
# Simplified Argo Rollouts canary strategy
strategy:
  canary:
    steps:
      - setWeight: 5
      - pause: {duration: 10m}
      - setWeight: 25
      - pause: {duration: 10m}
      - setWeight: 50
      - pause: {duration: 10m}
    analysis:
      templates:
        - templateName: error-rate-and-latency
      # e.g. abort and roll back if error rate > 0.5% or p99 latency > 200ms
```

ఏ step లో analysis fail అయినా rollout **ఆగి, తనే వెనక్కి వెళ్తుంది**. మనిషి అక్కర్లేదు.

**ML కి ఎందుకు ముఖ్యం?** Model ప్రవర్తన **అంచనాల** మీద ఉంటుంది. కొత్త model outputs కొద్దిగా జరగొచ్చు, అది వేల requests చూస్తేనే తెలుస్తుంది. ఆ తేడాలని safe గా పట్టుకోవడానికి కావాల్సిన **సమయం, traffic** రెండూ progressive delivery ఇస్తుంది.

---

## 4. Traffic Splitting Techniques {#4-traffic-splitting-techniques}

Canary, A/B tests వెనక ఉన్న యంత్రం **traffic splitting**: "requests లో X% version A కి, Y% version B కి". **ఏ** request ఎక్కడికి వెళ్లాలో నిర్ణయించడానికి కొన్ని దారులు:

| Technique | ఎలా? | ఎక్కడ మంచిది? |
|---|---|---|
| **Random** | ప్రతి request కి చీటీ తీసినట్టు (ఉదా. 90/10) | ఒకే user కి ఒకేలా ఉండక్కర్లేని stateless APIs |
| **Sticky (user-based)** | ఒక్కో **user** ఎప్పుడూ ఒకే version, ఉదా. user ID ని hash చేసి | Users కి కనిపించే features, A/B tests |
| **Header-based** | Request header చూసి, ఉదా. `X-Beta-User: true` | మన లోపలి testing, QA |
| **Geography-based** | Region బట్టి | Region ల వారీగా rollout |
| **Weighted load balancing** | Server groups కి బరువులు (90 vs. 10) | సింపుల్, infrastructure స్థాయిలో |

**Sticky ఎందుకు ముఖ్యం?** Random అయితే అదే user కి ఒకసారి v1, ఇంకోసారి v2. Refresh చేసిన ప్రతిసారీ వేరే recommendations, గందరగోళం. User ID ని hash చేస్తే ఒక్కో user ఎప్పుడూ ఒకే version లో ఉంటారు:

```python
import hashlib

def assign_version(user_id: str, canary_percent: int) -> str:
    bucket = int(hashlib.sha256(user_id.encode()).hexdigest(), 16) % 100
    return "v2" if bucket < canary_percent else "v1"

assign_version("user-12345", 10)   # always the same answer for this user
```

**Geography ఉదాహరణ:** ముందు చిన్న market లో, ఉదయం ముందుగా వచ్చే time zone లో వదలండి. సమస్య వస్తే తక్కువమందికే, పెద్ద markets నిద్ర లేచేలోపు సరిచేయొచ్చు.

**Kubernetes లో** ఇది మామూలుగా:

- **service mesh rules** (ఉదా. weights ఉన్న Istio `VirtualService`),
- **Ingress లేదా Gateway API** weights,
- లేదా వీటిని మీ కోసం set చేసే **Argo Rollouts** లాంటి tools.

---

## 5. Feature Flags for ML Systems {#5-feature-flags-for-ml-systems}

**Feature flag** (feature toggle అని కూడా) అంటే code లో ఒక switch. **కొత్త code deploy చేయకుండానే** ఏదైనా on/off చేయొచ్చు. Remote తో fan on/off చేసినట్టు.

```python
if flags.is_enabled("new-recommendation-model", user=current_user):
    model = models["recs-v2"]
else:
    model = models["recs-v1"]
```

ఆ flag ని ఒక dashboard లేదా configuration service నుంచి మారుస్తారు. కొత్త model ని "release" చేయాలంటే flag తిప్పితే చాలు, code మార్పు లేదు, deploy లేదు.

ML లో flags ఇలా వాడతారు:

| వాడకం | ఏం చేస్తుంది? |
|---|---|
| **Model ఎంచుకోవడం** | ఏ users కి ఏ model, dashboard నుంచే |
| **మెల్లగా rollout** | ఈరోజు 1%, రేపు 5%, వచ్చే వారం 20%, flag system చూసుకుంటుంది |
| **Kill switch** | ఒక్క click తో 100% users పాత model కి. ఏ rollback కంటే fast, ఎందుకంటే ఏదీ మళ్లీ deploy అవ్వదు |
| **ఎవరికి ముందు** | ఉద్యోగులు, తర్వాత beta testers, తర్వాత అందరూ |
| **Experiments** | User flag లోకి వస్తే experiment లో కూడా రాసుకుంటుంది, A/B test data శుభ్రంగా వస్తుంది |

**Traffic splitting కి తేడా?** Canary traffic splitting (Section 4) **network** లో జరుగుతుంది: request ఏ server కి వెళ్లాలి. Feature flags **app లోపల**: ఏ code దారి నడవాలి. చాలా teams రెండూ వాడతాయి.

బాగా తెలిసినవి: **LaunchDarkly**, **Unleash**, **Flagsmith**, open standard **OpenFeature**. చిన్న teams కి Redis తో సింపుల్ flag store కూడా చాలు.

**ఒక హెచ్చరిక:** పాత flags పేరుకుపోతే code గందరగోళం అవుతుంది. Rollout అయిపోగానే flag తీసేయండి.

---

## 6. Model A/B Testing Strategy {#6-model-ab-testing-strategy}

**A/B testing** అతి ముఖ్యమైన ప్రశ్నకి జవాబు చెప్తుంది: **కొత్త model నిజమైన users కి నిజంగా మెరుగా?** Test dataset మీద కాదు, నిజమైన ఫలితాల్లో.

**Offline metrics ఎందుకు చాలవు?** Test data మీద v2 accuracy v1 కంటే 3% ఎక్కువ అనుకోండి. Users కి మేలు జరుగుతుందా? తప్పనిసరి కాదు:

- ఆ మెరుగుదల ఎప్పుడో వచ్చే, పెద్దగా పట్టని cases లో ఉండొచ్చు,
- మీ business కి ముఖ్యమైన cases లో v2 కొంచెం **వెనకబడి** ఉండొచ్చు,
- పాత data మీద accuracy, నిజ జీవితంలో మంచి ఫలితంగా ఎప్పుడూ మారదు.

Practice match లో బాగా ఆడినవాళ్లు అసలు match లో కూడా ఆడతారని హామీ లేదు కదా.

**A/B test ఎలా?**

```text
Users split randomly (and stickily, Section 4):
  Group A (control)   → model v1
  Group B (treatment) → model v2

Run for days or weeks → compare BUSINESS outcomes:
  purchases, churn, support tickets, user ratings
```

**Business metrics కొలవండి, model metrics మాత్రమే కాదు.** ప్రశ్న "ఏ model precision ఎక్కువ?" కాదు. "ఏ model తో ఎక్కువమంది కొంటున్నారు, తక్కువమంది వదిలి వెళ్తున్నారు, ఎవరు సంతోషంగా ఉన్నారు?"

**Statistical significance.** చిన్న groups లో అదృష్టం కూడా నిజమైన తేడాలా కనిపిస్తుంది. Coin 4 సార్లు వేస్తే 3 సార్లు బొమ్మ పడినంత మాత్రాన coin లో మోసం ఉందని కాదు. Statistical tests చెప్పేది: **రెండు models నిజానికి సమానమే అయితే**, ఇంత పెద్ద తేడా కనిపించే అవకాశం ఎంత? ఆ అవకాశమే **p-value**. మామూలుగా **p < 0.05** (అదృష్టం వల్ల మాత్రమే ఇలా కనిపించే అవకాశం 5% కంటే తక్కువ) అయితే తేడా నిజమని తీసుకుంటారు. ఎంతమంది users, ఎన్ని రోజులు అని **మొదలుపెట్టకముందే** నిర్ణయించండి. Day 2 న numbers బాగున్నాయని ముందే ఆపకండి.

**మామూలుగా పడే ఉచ్చులు:**

| ఉచ్చు | ఏం జరుగుతుంది? | ఎలా తప్పించుకోవాలి? |
|---|---|---|
| **Novelty effect** | కొత్తది కాబట్టే జనం ఎక్కువ వాడతారు | కొత్తదనం తగ్గేదాకా నడపండి |
| **దాగిన groups** | v2 కొత్త users కి మంచిది, పాతవాళ్లకి చెడ్డది. సగటు దీన్ని దాచేస్తుంది | Group ల వారీగా చూడండి |
| **మారిపోయే users** | Users ఒక version నుంచి ఇంకోదానికి మారుతున్నారు | User ID తో sticky |
| **Network effects** | ఒకరి అనుభవం ఇంకొకరి మీద ప్రభావం చూపిస్తుంది (ఉదా. marketplaces, social feeds) | ప్రత్యేక design, ఉదా. user బదులు region బట్టి విడగొట్టడం |

---

## 7. Shadow Deployment {#7-shadow-deployment}

**Shadow deployment** (dark launching, traffic mirroring అని కూడా) ఒక్క user మీద కూడా ప్రభావం పడకముందే model ని check చేసే శక్తివంతమైన దారి. విచిత్రంగా, చాలా తక్కువమంది వాడతారు.

**ఎలా?** కొత్త model కి నిజమైన production traffic **copy** వస్తుంది, కానీ దాని జవాబులు **పారేస్తారు**. Users కి కనిపించేది production model జవాబు మాత్రమే. కొత్త డ్రైవర్ పక్క సీట్లో కూర్చుని "నేనైతే ఇప్పుడు brake వేసేవాణ్ని" అని మనసులో అనుకున్నట్టు, steering మాత్రం పాత డ్రైవర్ చేతిలోనే.

```text
                    ┌──► Production model (v1) ──► response to user ✅
User request ──────►┤
                    └──► Shadow model (v2) ──► prediction logged, never returned
                          (copy sent asynchronously)
```

**లాభం ఏంటి?** **నిజమైన** data మీద v2 predictions పోగేసి పోలుస్తారు:

- **v1, v2 ఎంత తరచుగా విభేదిస్తాయి?** ఏ రకం inputs మీద?
- **విభేదించినప్పుడు ఎవరు సరైనవాళ్లు?** అసలు ఫలితం తెలిశాక చూడండి, ఉదా. అనుమానించిన transaction నిజంగా మోసమేనా.
- నిజమైన traffic మీద **v2 latency ఎంత**?
- మీ tests లో లేని వింత inputs కి **v2 crash అవుతుందా**: విచిత్రమైన అక్షరాలు, మరీ పొడవైనవి, ఖాళీ fields?

ఇదంతా **users కి సున్నా risk** తో. Shadow model crash అయినా ఎవరికీ తెలియదు, ఆ request v1 చూసుకుంది.

**కట్టడానికి కావాల్సినవి:**

- **Traffic mirroring:** gateway లేదా service mesh లో (Istio లో ఉంది).
- **Storage:** shadow predictions దాచడానికి.
- **పోల్చే tools:** v1, v2 ని పెద్ద స్థాయిలో పోల్చడానికి.
- **పూర్తిగా వేరు:** shadow copy పూర్తిగా **asynchronous** గా ఉండాలి, అసలు జవాబుని ఎప్పుడూ ఆలస్యం చేయకూడదు.

**ఒక జాగ్రత్త:** Model వల్ల నిజమైన పనులు జరిగితే (emails పంపడం, card నుంచి డబ్బు తీయడం, database లో రాయడం), shadow version అవి **చేయలేకుండా** చూడండి. Predict చేసి రాసుకోవాలి, అంతే.

మామూలు వరుస: **కొన్ని రోజులు shadow → canary → పూర్తి rollout**.

---

## 8. Automated Rollback Mechanisms {#8-automated-rollback-mechanisms}

Deployments అప్పుడప్పుడు తేడా కొడతాయి. ముఖ్యమైనది **ఎంత తొందరగా గమనించి కోలుకుంటారు** అనేది.

**Manual rollback:** ఎవరికో phone మోగుతుంది, నిద్ర లేస్తారు, login అవుతారు, ఏం జరిగిందో అర్థం చేసుకుంటారు, commands నడుపుతారు. సులువుగా 15–30 నిమిషాలు, అప్పటిదాకా users కష్టపడుతూనే ఉంటారు. **Automated rollback** దీన్ని seconds లేదా కొన్ని నిమిషాలకి తగ్గిస్తుంది.

మూడు భాగాలు:

**1. సరైన metrics పోగేయండి**, deploy సమయంలో, తర్వాత కూడా:

| రకం | ఉదాహరణలు |
|---|---|
| Technical | Error rate, latency p50/p95/p99 |
| Business | కొనుగోళ్లు, sign-ups (దాదాపు real time లో దొరికితే) |
| ML కి ప్రత్యేకం | Confidence, outputs ఎలా పంచుకుంటున్నాయి, ఖాళీ లేదా తప్పు predictions ఎన్ని |

ML signals, technical metrics వదిలేసినవి పట్టుకుంటాయి. ఉదాహరణ: scores 0.5 చుట్టూ ఉండే model హఠాత్తుగా 0.8 చుట్టూ ఇస్తోంది, లేదా confidence బాగా పడిపోయింది. Error ఏమీ లేదు, కానీ ఏదో తేడా ఉందని స్పష్టం.

**2. హద్దులు పెట్టండి:** "చెడ్డది" అంటే ఏంటి?

```text
Roll back if, during the rollout:
  error rate          > 1%
  p99 latency         > 500 ms
  null prediction rate > 0.1%
```

జాగ్రత్తగా పెట్టండి. **మరీ దగ్గరగా** పెడితే మామూలు గోలకే అనవసరంగా rollback. **మరీ దూరంగా** పెడితే నిజమైన సమస్యలు జారిపోతాయి. **మీ** service కి ఏది మామూలో దాన్ని బట్టి పెట్టండి (Week 1 లోని SLOs మంచి మొదలు).

**3. తనంతట తానే చేయనివ్వండి.** **Argo Rollouts**, **Flagger**, **Spinnaker** లాంటివి హద్దు దాటగానే:

- rollout ఆపుతాయి,
- traffic ని చివరి మంచి version కి మళ్లిస్తాయి,
- ఏ metric వల్ల జరిగిందో చెప్తూ team కి message పంపుతాయి.

గుర్తుంచుకోండి: **monitoring ఉండి, దానంతట అదే పని చేయకపోతే సగం పనే.** Automated rollback లేని deployment, warning light ఉండి brakes లేని car లాంటిది. Automated rollback **చక్రాన్ని పూర్తి చేస్తుంది**.

---

## 9. Zero-Downtime Deployment Design {#9-zero-downtime-deployment-design}

**Zero-downtime** అంటే release సమయంలో users కి **errors లేవు, ఆగడం లేదు, నెమ్మదవ్వడం లేదు**. "రాత్రి 2 గంటలకి కొంచెం ఆగుతుంది" కాదు, అసలు సున్నా. నడుస్తున్న train లో bogie మార్చినట్టు. దీనికి కొన్ని స్థాయిల్లో design కావాలి.

**App స్థాయి: stateless గా ఉండండి.** Server తన memory లో user session దాచుకుంటే, ఆ server మారిస్తే data పోతుంది. **Stateless** services ఆ data ని వేరే చోట (database, Redis) ఉంచుతాయి, కాబట్టి ఏ server ని మార్చినా ఎవరికీ తెలియదు.

**Load balancer స్థాయి: connection draining.** పాత server తీసేటప్పుడు:

1. దానికి **కొత్త** requests ఆపండి.
2. **మధ్యలో ఉన్నవి** పూర్తి కానివ్వండి.
3. అప్పుడే ఆపేయండి.

ఏ request సగంలో తెగదు. Bank లో 4 గంటలకి తలుపు మూస్తారు, కానీ లోపల ఉన్నవాళ్ల పని పూర్తి చేస్తారు.

**Kubernetes స్థాయి: rolling updates.** మామూలుగా Kubernetes pods ని మెల్లగా మారుస్తుంది:

```text
Start:   [v1] [v1] [v1] [v1]
Step 1:  [v1] [v1] [v1] [v1] [v2 starting...]
Step 2:  [v1] [v1] [v1] [v2 ready ✅]        ← old pod removed only after new one is ready
...
End:     [v2] [v2] [v2] [v2]
```

దీన్ని safe గా చేసే మూడు Kubernetes features (Week 1):

- **Readiness probes:** pod "నేను రెడీ" అనేదాకా traffic వెళ్లదు.
- **PodDisruptionBudgets:** nodes ని upgrade చేస్తున్నప్పుడు, ఖాళీ చేస్తున్నప్పుడు (drain) కూడా కనీసం ఇన్ని pods నడుస్తూ ఉండేలా చూస్తాయి.
- **Graceful termination:** ఆగే ముందు pods పని పూర్తి చేసుకోవడానికి సమయం (connection draining).

**Data స్థాయి: expand-contract pattern.** Downtime కి database మార్పులు పాత కారణం. కొత్త code కి కొత్త column కావాలి, పాత code కి అది తెలియదు. అన్నీ ఒకే క్షణంలో మార్చలేరు. అందుకే safe steps లో:

| Step | మార్పు | ఎందుకు safe? |
|---|---|---|
| 1. **Expand** | కొత్త column ని **optional** గా కలపండి | పాత code పట్టించుకోదు |
| 2. **కొత్త code deploy** | కొత్త column లో రాస్తుంది, చదువుతుంది | Rollout లో పాత, కొత్త versions రెండూ పనిచేస్తాయి |
| 3. **Backfill** | పాత rows కి కొత్త column నింపండి | వెనక నుంచి మెల్లగా |
| 4. **Contract** | Column ని తప్పనిసరి చేసి, పాత columns, code తీసేయండి | ఇప్పుడు పాతవాటి మీద ఎవరూ ఆధారపడలేదు |

**ML స్థాయి: model ని ముందే వేడి చేయండి.** పెద్ద models load అవ్వడానికి seconds లేదా నిమిషాలు పట్టొచ్చు. కాబట్టి:

- **Traffic తీసుకునే ముందే model load చేయండి.** Model load అయ్యాకే readiness probe pass అవ్వాలి.
- **Pre-warm చేయండి:** ముందు కొన్ని test requests పంపండి. Caches, GPU kernels రెడీ అవుతాయి, మొదటి నిజమైన user కి నెమ్మదైన జవాబు రాదు. Bike ని ఉదయం కాసేపు start చేసి ఉంచినట్టు.

---

## 10. Scaling Strategies (Horizontal & Vertical) {#10-scaling-strategies-horizontal--vertical}

**Scaling** అంటే ఎక్కువ load తట్టుకోవడానికి సామర్థ్యం పెంచడం. రెండు దారులు:

| | **Vertical scaling (scale up)** | **Horizontal scaling (scale out)** |
|---|---|---|
| **ఆలోచన** | **పెద్ద** machine | **ఎక్కువ** machines |
| **ఉదాహరణ** | 8 CPUs / 32 GB → 32 CPUs / 128 GB, లేదా పెద్ద GPU | 1 model server → load balancer వెనక 5 |
| **మంచి** | సింపుల్, architecture మార్చక్కర్లేదు | దాదాపు హద్దు లేదు, ఒకటి పోయినా ప్రమాదం లేదు |
| **చెడు** | ఒక హద్దు ఉంది (దొరికే అతి పెద్ద machine). అది పోతే అన్నీ పోతాయి. Size మార్చడానికి చాలాసార్లు restart కావాలి | App **stateless** గా ఉండాలి, చూసుకోవాల్సిన భాగాలు ఎక్కువ |

ఒక auto బదులు lorry తీసుకోవడం vertical, ఒక auto బదులు ఐదు autos తీసుకోవడం horizontal. అప్పటికప్పుడు సరిచేయడానికి, లేదా నిజంగా ఒకే పెద్ద machine కావాల్సిన పనికి vertical పనికొస్తుంది. కానీ serving కి **cloud లో default horizontal ఏ**: పెరుగుతూనే ఉంటుంది, copies ఎక్కువ కాబట్టి ఒకటి పోయినా నడుస్తుంది.

**Autoscaling** దీన్ని తనంతట తానే చేస్తుంది. Kubernetes లో **Horizontal Pod Autoscaler (HPA)** metrics చూసి replicas కలుపుతుంది, తీసేస్తుంది:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: model-server
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: model-server}
  minReplicas: 2
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 70}
```

ML కి CPU చాలాసార్లు తప్పు signal. GPU servers ని **GPU వాడకం**, **queue లో ఎన్ని requests ఆగాయి**, లేదా **second కి ఎన్ని requests** బట్టి scale చేయడం మంచిది, custom metrics తో (**KEDA** దీన్ని సులువు చేస్తుంది). ఇంకా గుర్తుంచుకోండి: **కొత్త GPU nodes, పెద్ద models మొదలవ్వడానికి సమయం పడుతుంది**. కాబట్టి ముందుగానే పెంచండి, ఎప్పుడూ కొన్ని replicas రెడీగా ఉంచండి.

**Training, inference వేరుగా scale అవుతాయి:**

- **Training** చాలాసార్లు **up** (ఒకదానితో ఒకటి చాలా fast గా మాట్లాడే 8 GPUs ఉన్న ఒకే machine), లేదా distributed training frameworks తో cluster మీద (Week 13).
- **Inference** దాదాపు ఎప్పుడూ **out**: ఎవరికి వాళ్లు requests చూసుకునే చాలా replicas.

---

## 11. Load Testing Concepts {#11-load-testing-concepts}

నిజమైన users రాకముందే, ఒత్తిడిలో మీ system ఎలా ఉంటుందో తెలియాలి. **Load testing** అంటే కృత్రిమ traffic ని కావాల్సినంత పంపి ఏం జరుగుతుందో చూడటం. వంతెన తెరవకముందే దాని మీద బరువైన లారీలు నిలబెట్టి చూసినట్టు.

నాలుగు రకాలు, ఒక్కోటి ఒక్కో ప్రశ్నకి:

| Test | ప్రశ్న | ఎలా? |
|---|---|---|
| **Load test** | **మామూలు** traffic తట్టుకుంటుందా? | అనుకున్న load ఇచ్చి (ఉదా. 500 requests/second), latency, errors చూడండి |
| **Stress test** | **ఎక్కడ విరుగుతుంది**, ముందు ఏది? | ఏదో ఒకటి fail అయ్యేదాకా పెంచండి (500 → 1,000 → 2,000 → 5,000 rps) |
| **Spike test** | **హఠాత్తుగా** జనం వస్తే? | Seconds లో 100 నుంచి 10,000 rps కి. Autoscaling తగినంత fast గా స్పందిస్తుందా? |
| **Soak test** | **కాలంతో** సమస్యలు వస్తాయా? | మధ్యస్థ load (ఉదా. 60%) చాలా గంటలు. Memory leaks, connections అయిపోవడం బయటపడతాయి |

```text
Load       Stress            Spike              Soak
 ───       ╱‾‾‾ (break!)     __│‾‾│__           ─────────────────
           ╱                                     (hours or days)
```

**ML లో అదనంగా చూడాల్సినవి:**

- **Performance ఒక్కసారిగా పడిపోవచ్చు.** GPU కి batch size 32 హాయిగా ఉంటుంది, 33 కి memory అయిపోవచ్చు.
- **Input size ముఖ్యం.** 50 words కి, 5,000 words కి పట్టే సమయం చాలా వేరు. LLMs లో output పొడవు కూడా ముఖ్యం.
- **నిజమైనట్టు ఉండే inputs వాడండి.** ఒకే చిన్న request మళ్లీ మళ్లీ పంపి test చేస్తే, ప్రమాదకరంగా మంచి numbers వస్తాయి.

బాగా తెలిసిన tools: **k6**, **Locust** (Python), **JMeter**, **Gatling**. నిజమైన users లాగా ప్రవర్తించే script రాస్తారు, tool అలాంటి వేల users ని ఒకేసారి నడుపుతుంది.

```python
# locustfile.py: simulated users calling a prediction endpoint
from locust import HttpUser, task, between

class PredictionUser(HttpUser):
    wait_time = between(0.5, 2)   # think time between requests

    @task
    def predict(self):
        self.client.post("/v1/predict", json={"text": "Order arrived late and damaged."})
```

---

## 12. Chaos Engineering Basics {#12-chaos-engineering-basics}

Load testing అడిగేది "**జనం ఎక్కువైతే** ఎలా?" **Chaos engineering** అడిగేది "**ఏదైనా విరిగితే** ఎలా?" జవాబు కోసం **కావాలనే విరగ్గొడతారు**, కానీ జాగ్రత్తగా.

పిచ్చి పనిలా అనిపిస్తుంది, కానీ ఇది పరిణతి ఉన్న అలవాటు. Production servers ని ఎప్పుడు పడితే అప్పుడు ఆపేసే **Netflix Chaos Monkey** దీన్ని ప్రసిద్ధి చేసింది. ఆలోచన ఇది: failures **వస్తాయి**. మీ system ఎలా స్పందిస్తుందో తెల్లవారుజామున 3 గంటలకి నిజమైన ప్రమాదంలో తెలుసుకోవచ్చు, లేదా team అంతా రెడీగా చూస్తుండగా తెలుసుకోవచ్చు. School లో fire drill ఎందుకు చేస్తారో అందుకే.

**పద్ధతి** science experiment లాంటిది:

1. **అంచనా:** "Feature store పడిపోతే prediction service దాచిన features వాడుతుంది, error rate 1% కంటే తక్కువే పెరుగుతుంది."
2. **ప్రయోగం:** feature store ని జాగ్రత్తగా ఆపండి, వెంటనే ఆపేసే దారి ఉంచుకుని.
3. **చూడండి:** అంచనా నిజమైందా?
4. అనుకున్నట్టు జరగనిదాన్ని **సరిచేయండి**.

ML systems కి మామూలు ప్రయోగాలు:

| ప్రయోగం | ఏ ప్రశ్నకి జవాబు? |
|---|---|
| **Model-serving pod ని చంపడం** | Kubernetes కొత్తది పెడుతుందా? ఈలోపు users కి errors కనిపిస్తాయా? |
| Feature store calls కి **100 ms ఆలస్యం కలపడం** | Timeouts, fallbacks పనిచేస్తాయా, లేక p99 latency ఆకాశానికి వెళ్తుందా? |
| **Model registry దొరకకుండా చేయడం** | Load అయిన models తో servers నడుస్తూనే ఉంటాయా, లేక update కోసం చూసి crash అవుతాయా? |
| Training node లో **disk నింపేయడం** | Training శుభ్రంగా fail అవుతుందా, లేక పాడైన model ని registry లో వదులుతుందా? |
| **పాడైన inputs పంపడం** | Validation error ఆ, crash ఆ, లేక అన్నిటికంటే ఘోరంగా, ధీమాగా తప్పు prediction ఆ? |

**చిన్నగా మొదలుపెట్టండి:** ముందు **staging** లో. **Blast radius** (ఎంత భాగం మీద ప్రభావం) తక్కువ ఉంచండి: ఒక pod, ఒక zone, కొద్ది traffic. నమ్మకం పెరిగాకే production కి. **Chaos Mesh**, **LitmusChaos**, **AWS Fault Injection Service** లాంటివి దీన్ని safe గా చేయడానికి సాయపడతాయి.

పెద్ద లాభం **నిజాయితీ**. "ఏం జరిగినా తట్టుకుంటుంది" అనుకున్న system ఎవరూ ఊహించని చోట బలహీనంగా ఉందని teams కి తరచుగా తెలుస్తుంది. అది నిజమైన outage లో కంటే ప్రయోగంలో తెలియడం చాలా మంచిది.

---

## 13. Deployment Observability {#13-deployment-observability}

కనిపించనిదాన్ని చూసుకోలేం. **Observability** అంటే system లోపల ఏం జరుగుతోందో బయటి నుంచి అర్థం చేసుకోగలగడం, ముఖ్యంగా తేడా వచ్చినప్పుడు. పునాదులు Week 1 లో చూశాం. ఇప్పుడు deployments కి ఎలా వాడాలో, ML కి కావాల్సిన ఇంకో పొర ఏంటో చూద్దాం.

**మూడు పాత స్తంభాలు, ML కి ఇంకోటి:**

| స్తంభం | ఏంటిది? | ఏ ప్రశ్నకి జవాబు? | మామూలు tools |
|---|---|---|---|
| **Metrics** | కాలంతో కొలిచే numbers | "ఎంత? ఎంత fast?" (error rate, latency, replicas) | Prometheus, Grafana |
| **Logs** | జరిగినవాటి వివరమైన రికార్డు | "సరిగ్గా ఏం జరిగింది?" (ఏ requests fail, ఎందుకు) | Loki, ELK stack, Datadog |
| **Traces** | ఒక request services మధ్య చేసిన ప్రయాణం, సమయాలతో | "సమయం ఎక్కడ పోతోంది?" | OpenTelemetry, Jaeger, Tempo |
| **ML monitoring** | Model ప్రవర్తన, అంకెల్లో | "Model ఇంకా బాగానే ప్రవర్తిస్తోందా?" | Evidently, Arize, WhyLabs |

**ML monitoring** మామూలు tools చూడనివి చూస్తుంది:

- **Prediction confidence:** model కి హఠాత్తుగా నమ్మకం తగ్గిందా?
- **Data drift:** వచ్చే features training data కంటే వేరుగా ఉన్నాయా? (Week 3)
- **Concept drift:** inputs అలాగే ఉన్నా, inputs కి ఫలితాలకి మధ్య **సంబంధం** మారిందా? ఉదా. మోసగాళ్లు పద్ధతి మార్చారు.
- **Model business metrics:** recommendations కి ఎంతమంది click చేశారు, fraud detection లో ఎన్నిసార్లు అనవసరంగా అనుమానించింది.

**Alerting** signals ని పనిగా మారుస్తుంది. "తప్పు" అంటే ఏంటో చెప్పండి (error rate > 1%, p99 > 300 ms, drift score > 0.3), అలా జరిగితే ఎవరికో phone మోగాలి. మంచి alert లో **పూర్తి వివరం** ఉంటుంది: ఏ service, ఏ metric, ఇప్పుడు ఎంత, హద్దు ఎంత, dashboard link. **Alertmanager**, **PagerDuty** సరైనవాళ్లకి పంపుతాయి.

**Dashboards** ఒక చూపులో అంతా చూపిస్తాయి. మంచి deployment dashboard లో traffic, latency, errors, model metrics, resources, alerts, ఇంకా చాలా ముఖ్యంగా **timeline మీద deploy గుర్తులు**:

```text
Error rate
  2% │                    ╭──╮
  1% │                   ╭╯  ╰╮
  0% │───────────────────┘    └─────
     └──────────────────┬───────────
                        ▲ deploy v2.18 (14:02)
```

దాదాపు ప్రతి incident లో మొదటి ప్రశ్నకి ఆ గుర్తు జవాబు చెప్తుంది: **"ఇది మొదలవ్వడానికి ముందు ఏమైనా మార్చారా?"**

**లక్ష్యం:** తెల్లవారుజామున 3 కి ఎవరికైనా phone మోగితే, "ఏదో తేడా" నుంచి "ఏం తేడానో, ఏం చేయాలో తెలుసు" దాకా **గంటల్లో కాదు, నిమిషాల్లో** వెళ్లాలి. Observability మీద పెట్టిన ప్రతి శ్రమ తక్కువ **mean time to recovery (MTTR)** గా తిరిగి వస్తుంది.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Strategy | దేనికి మంచిది? | ముఖ్యమైన ఖర్చు |
|---|---|---|
| **Blue-green** | వెంటనే మార్పు, వెంటనే వెనక్కి | రెట్టింపు infrastructure, అందరూ ఒకేసారి మారతారు |
| **Canary** | నిజమైన traffic మీద, ఒక్కో step check | మంచి metrics, traffic splitting కావాలి |
| **Progressive delivery** | Metrics gates తో canary ని automatic చేయడం | Tools పెట్టాలి (Argo Rollouts, Flagger) |
| **Feature flags** | Deploy లేకుండా release, kill switches | పాత flags పేరుకుపోతాయి, శుభ్రం చేయాలి |
| **A/B testing** | Business కి ఏ model మంచిదో నిరూపించడం | సమయం, సరిపడా traffic కావాలి |
| **Shadow** | నిజమైన traffic మీద సున్నా risk test | అదనపు compute, పోల్చే tools |
| **Automated rollback** | Seconds లో కోలుకోవడం | హద్దులు జాగ్రత్తగా పెట్టాలి |

| పునాది | ముఖ్యమైన ఆలోచన |
|---|---|
| **Zero downtime** | Stateless apps, connection draining, readiness probes, expand-contract, ముందే వేడిచేసిన models |
| **Scaling** | Serving కి scale out, సరైన metric మీద autoscale |
| **Load testing** | Load, stress, spike, soak, నిజమైనట్టు ఉండే inputs తో |
| **Chaos engineering** | బలహీనతలు కనిపెట్టడానికి జాగ్రత్తగా, కావాలనే విరగ్గొట్టండి |
| **Observability** | Metrics, logs, traces, వాటితో ML monitoring, deploy గుర్తులు |

Safe release లో చాలాసార్లు ఇవి కొన్ని కలుస్తాయి: **shadow → automatic analysis ఉన్న canary → పూర్తి rollout**, కింద వలలా **feature flag kill switch**, **automated rollback**.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మంచి deployment strategy అంటే risk ని చూసుకోవడం.** ప్రతి failure ని ఆపడం లక్ష్యం కాదు. Failures **చిన్నవిగా, తొందరగా కనిపించేలా, తొందరగా వెనక్కి తీసుకోగలిగేలా** చేయడం లక్ష్యం.

తర్వాత **Security & Governance** లో platform ని కాపాడటం చూద్దాం: secure pipelines, గట్టిపరిచిన containers, clusters, secrets, policy as code, supply chain security, Zero Trust.
