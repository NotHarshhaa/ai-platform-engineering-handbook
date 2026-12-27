---
title: "End-to-End AI Platform Architecture"
description: "ఇప్పటిదాకా నేర్చుకున్నవన్నీ కలిపి ఒక పూర్తి AI platform: microservices, events, gateways, model registry, real-time, batch, తట్టుకునే design."
weight: 10
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

గడిచిన నాలుగు weeks లో ఒక్కో ఇటుక విడిగా నేర్చుకున్నాం:

- **Week 1:** Git, CI/CD, Docker, Kubernetes, observability.
- **Week 2:** Python, APIs, data తో పని.
- **Week 3:** MLOps: ML కి CI/CD, data validation, MLflow తో ML lifecycle, model packaging, serving.
- **Week 4:** Cloud platforms, Terraform, GitOps, Internal Developer Platforms.

Week 5 లో **అన్నిటినీ కలుపుతాం**. Kubernetes, MLflow, Kafka, ArgoCD ఒక్కోటి ఏం చేస్తాయో తెలియడం ఒక నైపుణ్యం. అవన్నీ కలిసి ఒకే నమ్మకమైన system గా **ఎలా అమరుతాయో** తెలియడం ఇంకోటి. Platform engineer లో companies వెతికేది ఈ రెండోదాన్నే.

ఒక **ఊరిని** ఊహించుకోండి. Buildings (services), roads (networking), కరెంటు, నీళ్లు (infrastructure), traffic lights (gateways) విడివిడిగా మీకు తెలుసు. ఈ page **town planning** గురించి: అన్నీ ఎలా కలిస్తే ఊరు సాఫీగా నడుస్తుంది?

ML platform మొత్తం ఒక్క బొమ్మలో:

```text
           ┌─────────────────────── DATA ───────────────────────┐
Sources ──►│  Ingest → Validate → Transform → Feature Store     │
           └─────────────────────────┬──────────────────────────┘
                                     ▼
           ┌────────────────── MODEL LIFECYCLE ─────────────────┐
           │  Train → Validate → Register (model registry)      │
           └─────────────────────────┬──────────────────────────┘
                                     ▼  (GitOps: change a version in Git)
           ┌────────────────────── SERVING ─────────────────────┐
Users ────►│  API Gateway → Model services (on Kubernetes)      │
           │        ↔ service mesh ↔ feature store              │
           └─────────────────────────┬──────────────────────────┘
                                     ▼
           ┌───────────────────── OPERATIONS ───────────────────┐
           │  Monitoring, drift detection → retrain             │
           └────────────────────────────────────────────────────┘
     All built on: cloud infrastructure (Terraform) + CI/CD + security
```

Week 5 లో నాలుగు pages:

1. **End-to-End AI Platform Architecture** (ఈ page): మొత్తం system ఎలా అమరుతుంది.
2. **Advanced Deployment Strategies**: కొత్త models ని safe గా బయటికి వదలడం (blue-green, canary, shadow, rollback).
3. **Security & Governance**: platform ని కాపాడటం.
4. **Career Positioning & Branding**: ఈ నైపుణ్యాలని companies కి చూపించడం.

---

## 1. Cloud-Native AI System Architecture {#1-cloud-native-ai-system-architecture}

**Cloud రాకముందు** software నడపాలంటే company servers కొనాలి, ఒక గదిలో పెట్టాలి, చూసుకోవడానికి మనుషులు కావాలి. Traffic ఒక్కసారి రెట్టింపు అయితే ఇంకో server అప్పటికప్పుడు రాదు.

**Cloud దీన్ని మార్చేసింది.** AWS, Google Cloud, Azure computing power ని **అడిగినప్పుడు** అద్దెకి ఇస్తాయి. కావాలంటే పెంచుకోండి, వద్దంటే తగ్గించుకోండి, వాడినంతకే డబ్బు.

**"Cloud-native"** అంటే **మొదటి రోజు నుంచే** దీన్ని వాడుకునేలా design చేసిన system. పాత system ని అలాగే తీసుకెళ్లి cloud servers మీద పడేయడం ("lift and shift") కాదు. పనిలో ఇలా ఉంటుంది:

| Cloud-native అలవాటు | ML platform లో ఉదాహరణ |
|---|---|
| **Elastic compute** | 6 గంటల training కి GPUs తెచ్చుకుని, అయ్యాక ఆపేయడం |
| **Automatic scaling** | Traffic పెరిగితే prediction service తనే replicas పెంచుకుంటుంది |
| **Managed storage** | Datasets, model files object storage లో (S3, GCS, Azure Blob) |
| **Self-healing** | Server పోతే Kubernetes పనిని వేరే చోటికి మారుస్తుంది, users కి తెలియను కూడా తెలియదు |
| **Infrastructure as code** | మొత్తం environment Terraform లో రాసి ఉంటుంది (Week 4) |

**ఆలోచన మారాలి:** **ఏ machine** అని కాదు, **ఎంత resources** అని ఆలోచించండి. "నా model ని server 42 మీద నడుపు" అనరు. "నాకు 4 GPUs, 32 GB RAM కావాలి" అంటారు, ఎక్కడ నడపాలో platform చూసుకుంటుంది. Ola లో cab కావాలంటారు, ఏ driver అని అడగరు కదా. Kubernetes resource requests కూడా సరిగ్గా ఇలాగే పనిచేస్తాయి (Week 1).

**AI కి ఇది ఎందుకు ఇంకా ముఖ్యం?** ML పని **ఒక్కసారిగా పెరిగి, ఒక్కసారిగా తగ్గుతుంది**. 6 గంటలు 100 GPUs కావాలి, తర్వాత వారం రోజులు ఒక్కటి కూడా వద్దు. సొంతంగా కొంటే ఎక్కువ సమయం ఖాళీగా ఉన్నవాటికి డబ్బు పెట్టినట్టే. పెళ్లికి function hall అద్దెకి తీసుకుంటాం, కొనం.

---

## 2. Microservices Architecture for ML Systems {#2-microservices-architecture-for-ml-systems}

ఒక hotel లో **ఒక్కరే** వంట, order తీసుకోవడం, లెక్కలు, శుభ్రం అన్నీ చేస్తున్నారు అనుకోండి. పని ఎక్కువ, జ్వరం వస్తే hotel మూతే. బదులుగా వంటవాళ్లు, waiter, cashier, cleaner, ఒక్కొక్కరికి ఒక పని.

**Microservices** అంటే software లో ఈ రెండో పద్ధతి. అన్నీ చేసే ఒకే పెద్ద application (**monolith**) బదులు, ఒక్కో పనిని బాగా చేసే **చిన్న చిన్న services**.

ML platform ని services గా విడగొడితే:

| Service | దాని ఒక్క పని |
|---|---|
| **Data ingestion** | Databases, APIs, event streams నుంచి raw data తేవడం |
| **Feature engineering** | Raw data ని model కి కావాల్సిన features గా మార్చడం |
| **Training** | Models ని train చేయడం |
| **Model registry** | Trained models ని versions తో దాచడం (ఉదా. MLflow, Week 3) |
| **Prediction (inference)** | API ద్వారా predictions ఇవ్వడం |
| **Monitoring** | Performance, drift గమనించడం |

ఒక్కోటి **తన సొంత container** లో, తన resources తో నడుస్తుంది. **APIs** లేదా **message queues** తో మాట్లాడుకుంటాయి.

**లాభాలు:**

- **విడిగా పెంచొచ్చు.** Predictions కి traffic ఎక్కువైతే ఆ service ని మాత్రమే పెంచండి, మొత్తాన్ని కాదు.
- **విడిగా deploy చేయొచ్చు.** Training, prediction ఆపకుండా feature engineering ని update చేయొచ్చు.
- **ఎవరిది ఏది స్పష్టం.** ఒక్కో service కి ఒక్కో team, వాళ్ల సమయం ప్రకారం release.
- **దెబ్బ పరిమితం.** ఒకటి పాడైతే అన్నీ పడిపోవు (అలా design చేస్తే, Section 15).

**బదులుగా కష్టం పెరుగుతుంది.** ఒకటి బదులు పది services అంటే, వాటి మధ్య మాటలు, failures, monitoring అన్నీ చూసుకోవాలి. చిన్న స్థాయిలో బాగా సర్దిన monolith చాలాసార్లు సరిపోతుంది. Teams, traffic పెరిగేకొద్దీ microservices లాభం చూపిస్తాయి. ఈ page లో మిగతాదంతా దాదాపు ఆ కష్టాన్ని ఎలా చూసుకోవాలో.

---

## 3. ML Training → Validation → Deployment Flow {#3-ml-training--validation--deployment-flow}

ప్రతి ML model జీవితం ఇదే, Week 3 లో చూశాం. ఇప్పుడు platform మొత్తంలో ఎలా ఉంటుందో చూద్దాం.

**1. Training: model కి నేర్పడం.** జవాబులు తెలిసిన examples చాలా ఇస్తారు. అది guess చేస్తుంది, ఎంత తప్పిందో చూసుకుంటుంది, తన లోపలి parameters ని కొంచెం సరిచేసుకుంటుంది. చాలాసార్లు ఇదే. చివరికి వచ్చేది **model artifact**: నేర్చుకున్న parameters ఉన్న file. ఖర్చు, సమయం రెండూ ఎక్కువే, పెద్ద models కి చాలా GPUs మీద రోజులు పట్టొచ్చు.

**2. Validation: నిజంగా నేర్చుకుందా?** ఇక్కడ ఉచ్చు **overfitting**: model training data ని బట్టీ పట్టేయొచ్చు. చూసినవాటికి full marks, కొత్తది వస్తే సున్నా. పోయిన సంవత్సరం question paper జవాబులు బట్టీ పట్టిన student లాగా. అందుకే **model ఎప్పుడూ చూడని వేరే data** మీద test చేస్తారు. ఏదైనా ఒక ముఖ్యమైన group కి తక్కువగా పనిచేస్తోందా, పక్షపాతం (bias) ఉందా అని కూడా చూస్తారు.

**3. Deployment: పనిలో పెట్టడం.** Model ని serving container లో పెట్టి, API ఇచ్చి, load కి తగ్గట్టు scale చేసి, monitoring కలుపుతారు (Week 3 model packaging, serving). ఎక్కువ engineering శ్రమ ఇక్కడే.

**4. Monitoring, drift: పని అయిపోలేదు.** ప్రపంచం మారుతుంది. December లో జనం కొనేది వేరు, July లో వేరు. మోసాల పద్ధతులు మారతాయి. Live data, training data నుంచి దూరం జరిగేకొద్దీ model నాణ్యత మెల్లగా తగ్గుతుంది. ఇదే **drift**. కనిపెట్టి మళ్లీ train చేయాలి.

అంటే ఇది గీత కాదు, **చక్రం**:

```text
   ┌──► Train ──► Validate ──► Deploy ──► Monitor ──┐
   │                                                 │
   └────────────── Retrain ◄── Drift detected ◄──────┘
```

ఈ చక్రాన్ని నమ్మకంగా, ప్రతిసారీ ఒకేలా, తనంతట తానే తిరిగేలా చేయడమే MLOps.

---

## 4. Event-Driven Architecture for ML Pipelines {#4-event-driven-architecture-for-ml-pipelines}

ముందు దీనికి వ్యతిరేకం చూద్దాం. **Polling** అంటే ఏమైనా జరిగిందా అని మళ్లీ మళ్లీ వెళ్లి చూడటం. Car లో వెనక కూర్చున్న పిల్లలు ప్రతి 30 seconds కి "వచ్చేశామా?" అని అడిగినట్టు. చాలావరకు వృథా.

**Event-driven** దీనికి తిరగేసి: **చెప్పేదాకా ఆగుతారు**. ఏదైనా జరిగితే (కొత్త data వచ్చింది, training అయిపోయింది) ఒక **event** బయటికి వస్తుంది, దానితో పని ఉన్న service స్పందిస్తుంది.

Event-driven ML pipeline:

```text
New data lands in storage
   └─► event: "data.arrived"
         └─► Feature service transforms it
               └─► event: "features.ready"
                     └─► Training service: "enough new data? start retraining"
                           └─► event: "training.completed"
                                 └─► Validation service runs checks
                                       └─► event: "model.validated"
                                             └─► Deployment begins
```

Pipeline అంతా **data ఏ** నడిపిస్తుంది. ప్రతి step ని చేత్తో మొదలుపెట్టక్కర్లేదు, "ఎందుకైనా మంచిది" అని సమయానికి jobs నడపక్కర్లేదు.

**ముఖ్యమైన tool: message broker.** **Kafka** (ఎక్కువమంది వాడేది), RabbitMQ, AWS SQS, Google Pub/Sub. **Producers** నుంచి events తీసుకుని, **consumers** కి నమ్మకంగా అందిస్తుంది. మధ్యలో **నిల్వ** కూడా: feature service కాసేపు slow అయినా events పోవు, queue లో ఆగుతాయి. Post office లాంటిది, మీరు ఇంట్లో లేకపోయినా ఉత్తరం పోదు.

**పెద్ద లాభం: ఒకరి మీద ఒకరు ఆధారపడరు (decoupling).** Ingestion service కి training service ఉందని కూడా తెలియక్కర్లేదు. "కొత్త data వచ్చింది" అని చాటింపు వేస్తుంది, అంతే. రేపు ఇంకో కొత్త service (ఉదా. data quality dashboard) అదే event వినొచ్చు, **ఇప్పటికే పనిచేస్తున్నవాటిని ముట్టుకోకుండా**.

(అన్నీ event-driven అవ్వక్కర్లేదు. "రోజూ రాత్రి 2 గంటలకి" అని సహజంగా నడిచే పనికి Airflow లాంటి scheduled job (Section 10) చాలాసార్లు సింపుల్.)

---

## 5. API Gateway & Traffic Management {#5-api-gateway--traffic-management}

Services ఎక్కువైతే ఒక సమస్య: బయటివాళ్లకి ఏ service ని పిలవాలో ఎలా తెలుస్తుంది? 15 వేరు వేరు URLs ఇస్తారా? ప్రతి service తన login check తనే రాసుకోవాలా?

**API gateway** అంటే బయటి traffic అంతటికీ **ఒకే ముందు తలుపు**. ప్రతి request ముందు ఇక్కడికే వస్తుంది, తర్వాత ఎక్కడికి వెళ్లాలో ఇది చెప్తుంది. పెద్ద office లో reception లాగా.

```text
                         ┌──► /v1/predict/image ──► image-model service
Clients ──► API GATEWAY ─┼──► /v1/predict/text  ──► text-model service
          (auth, limits, └──► /v1/models        ──► registry API
           routing, logs)
```

ఇది చూసుకునే పనులు:

| పని | అంటే ఏంటి? | ఉదాహరణ |
|---|---|---|
| **Authentication, authorization** | ఎవరు పిలుస్తున్నారు, వాళ్లకి ఏం చేసే హక్కు ఉంది | సరైన API key లేదా JWT లేని requests ని service దాకా వెళ్లకముందే ఆపడం |
| **Routing** | ప్రతి request ని సరైన service కి పంపడం | `/predict/image` image model కి వెళ్తుంది |
| **Rate limiting** | Services మీద మరీ భారం పడకుండా | ఒక client కి second కి 100 requests మించకుండా |
| **Load balancing** | Requests ని replicas మధ్య పంచడం | 10 prediction replicas traffic పంచుకుంటాయి |
| **Traffic splitting** | కొంత శాతం కొత్త version కి | 95% model v1 కి, 5% model v2 కి |

Traffic splitting ML కి చాలా ముఖ్యం. కొత్త model ని కొద్దిపాటి నిజమైన traffic మీద test చేసేది ఇలాగే. తర్వాత page లో (canary deployments) వివరంగా చూద్దాం.

బాగా వాడేవి: **Kong**, **AWS API Gateway**, **NGINX**. Kubernetes లో **Ingress controller** లేదా కొత్తదైన **Gateway API** ఇలాంటి పనే చేస్తాయి.

(LLM apps కి **AI gateway** అనే ప్రత్యేక రకం ఉంది: model routing, token limits, ఖర్చు లెక్కలు కలుపుతుంది. Week 11 లో చూద్దాం.)

---

## 6. Service Mesh Fundamentals {#6-service-mesh-fundamentals}

API gateway **బయటి నుంచి లోపలికి** వచ్చే traffic చూసుకుంటుంది. కానీ microservices లో ఎక్కువ traffic **లోపలి services మధ్యే**: prediction feature store ని పిలుస్తుంది, training registry ని, monitoring అందరినీ.

**Service mesh** ఈ **service నుంచి service కి** వెళ్లే traffic ని చూసుకునే పొర. ప్రతి service తన encryption, retries, timeouts తనే రాసుకోకుండా, mesh చూసుకుంటుంది.

**ఎలా?** ప్రతి service పక్కన ఒక చిన్న **proxy** ఉంటుంది (మామూలుగా అదే pod లో "sidecar" container). Network traffic అంతా దాని ద్వారానే. Service తను నేరుగా ఇంకో service తో మాట్లాడుతున్నా అనుకుంటుంది, కానీ మధ్యలో proxies పని చేస్తాయి. ఒక్కో boss కి ఒక PA ఉండి, PAs మాట్లాడుకున్నట్టు.

```text
┌─────────── Pod A ───────────┐            ┌─────────── Pod B ───────────┐
│ Prediction svc ─► proxy  ───┼─ mTLS ─────┼──► proxy ─► Feature store   │
└─────────────────────────────┘ (encrypted, └─────────────────────────────┘
                                 retried, traced)
```

Code రాయకుండానే వచ్చేవి:

| Feature | ఏం చేస్తుంది? |
|---|---|
| **Mutual TLS (mTLS)** | Services మధ్య traffic అంతా encrypt అవుతుంది, **పైగా** రెండు వైపులా తమ గుర్తింపు చూపించాలి. దొంగ service అసలుదానిలా నటించలేదు |
| **Retries, timeouts** | Fail అయిన calls ని తనే మళ్లీ ప్రయత్నిస్తుంది, సరైన హద్దులతో |
| **Circuit breaking** | Fail అవుతున్న service కి traffic ఆపి, ఒకదాని వెనక ఒకటి పడిపోకుండా చూస్తుంది (Section 15) |
| **Distributed tracing** | ఒక request ఏ ఏ services గుండా వెళ్లిందో, ఎంతసేపో రాస్తుంది (Week 1 observability) |
| **Traffic policies** | "10% traffic v2 కి", "training feature store ని second కి 100 సార్లకి మించి పిలవకూడదు" లాంటి rules |

Kubernetes లో ఎక్కువమంది వాడేది **Istio**. **Linkerd** తేలికైనది, సింపుల్. (Istio లో ప్రతి pod కి sidecar అవసరం లేని కొత్త "ambient" mode కూడా ఉంది.)

**మీకు ఎప్పుడు కావాలి?** కొద్ది services ఉంటే బహుశా వద్దు, నడపడానికి అదనపు కష్టం. పదుల services ఉంటే, లేదా అన్నిచోట్లా encryption తప్పనిసరి అయితే చాలా విలువైనది. **Zero Trust** security కి కూడా ముఖ్యమైన ఇటుక (Security & Governance page).

---

## 7. Scalable Inference Architecture {#7-scalable-inference-architecture}

Model ని train చేయడం ఒక సవాలు. **నిజమైన users కి పెద్ద స్థాయిలో అందించడం** వేరే సవాలు, చాలాసార్లు ఇంకా కష్టం. Inference ఇలా ఉండాలి:

- **fast** (users ఆగరు),
- **చౌకగా** (GPUs ఖరీదు),
- **సాగేలా** (1 user అయినా, 1 million అయినా).

ముఖ్యమైన techniques:

| Technique | ఆలోచన | లాభం |
|---|---|---|
| **Horizontal scaling** | Model server copies చాలా నడపడం | 10 replicas ≈ 10× traffic. Kubernetes తనే కలుపుతుంది, తీసేస్తుంది |
| **Request batching** | కొన్ని requests ని కలిపి ఒకేసారి GPU కి | GPU బాగా వాడుకుంటాం, ఎక్కువ requests అవుతాయి |
| **Quantization** | Weights ని తక్కువ bits లో (16 → 8 → 4) | చిన్నది, fast, చౌక. Accuracy కొంచెం తగ్గొచ్చు |
| **Response caching** | అదే ప్రశ్నకి దాచిన జవాబు | మళ్లీ వచ్చినవాటికి ఖర్చు దాదాపు సున్నా |
| **Async inference** | పని తీసుకుని job ID ఇచ్చి, వెనక చేయడం | బరువైన పనుల వల్ల users ఆగరు |

Batching గురించి కొంచెం ఎక్కువ, ఎందుకంటే వెంటనే అర్థం కాదు. GPU ఒకేసారి చాలా లెక్కలు **పక్కపక్కనే** చేయడానికి తయారైంది. ఒక్కో request ఇస్తే ఎక్కువ భాగం ఖాళీ, 50 seats ఉన్న bus లో ఒక్కరినే తీసుకెళ్లినట్టు. Batching seats నింపుతుంది:

```text
Without batching: req1 → GPU, req2 → GPU, req3 → GPU ...   (GPU mostly idle)
With batching:    [req1..req32] → GPU in one pass           (GPU well used)
```

బదులుగా batch నిండేదాకా కొంచెం ఆగాలి. అందుకే batch size, ఆగే సమయం, latency target దాటకుండా జాగ్రత్తగా పెడతారు.

**Async inference** పనిలో ఇలా ఉంటుంది:

```text
POST /analyze-document  →  202 Accepted  {"job_id": "a81f"}
... processing in the background ...
GET  /jobs/a81f         →  {"status": "done", "result": {...}}
```

ఇవన్నీ చాలావరకు రెడీగా ఇచ్చే serving frameworks ఉన్నాయి: **NVIDIA Triton**, **KServe**, **BentoML**, LLMs కి **vLLM**. (పాత projects లో **TorchServe** కూడా కనిపిస్తుంది, కానీ దాన్ని ఇప్పుడు ఎవరూ పెద్దగా maintain చేయట్లేదు.) Week 13 లో GPU serving లోతుగా చూద్దాం.

---

## 8. Batch vs Real-Time ML Architecture {#8-batch-vs-real-time-ml-architecture}

ఏ ML system లో అయినా అతి ముఖ్యమైన ప్రశ్నల్లో ఒకటి: **prediction ఇప్పుడే కావాలా, ఆగొచ్చా?**

| | **Real-time (online) inference** | **Batch (offline) inference** |
|---|---|---|
| **ఎప్పుడు?** | Request రాగానే | ఒక సమయానికి, చాలా inputs కి ఒకేసారి |
| **ఉదాహరణలు** | Card payment లో fraud check (~200 ms లో చెప్పాలి), scroll చేస్తుంటే recommendations, search లో type చేస్తుంటే సలహాలు | రోజూ ఉదయం 5 million users కి emails, వారానికోసారి అన్ని loans కి risk scores, రాత్రిపూట product recommendations |
| **దేనికి ప్రాధాన్యం?** | **Latency** (ఒక్కో request వేగం) | **Throughput**, ఖర్చు (గంటకి ఎన్ని) |
| **Infrastructure** | ఎప్పుడూ నడిచే servers (చాలాసార్లు GPUs), fast serving | చౌకైన spot instances, Spark లాంటివి, నడిచి ఆగిపోతాయి |
| **Results** | అడిగినవాళ్లకి నేరుగా | Database లేదా table లో దాచి, తర్వాత చూసుకోవడం |

రెండూ కలిపిన **hybrid designs** చాలా మామూలు. బరువైన లెక్కలు **batch** లో ముందే, తర్వాత fast గా **real-time** లో వాటికి తాజా వివరాలు కలుపుతారు:

```text
Nightly batch:  compute "average spend over 90 days" for every customer → feature store
Real-time:      at payment time, combine that stored feature
                + live signals (amount, location, time) → fraud model → decision in ~50 ms
```

Hotel లో పిండి, మసాలా రాత్రే రెడీ చేసి, order రాగానే దోసె వేసినట్టు. (ఇది **Lambda architecture** అనే ఆలోచనకి దగ్గర: పూర్తి కానీ నెమ్మదైన results కి batch layer, తాజా కానీ పాక్షిక results కి speed layer, రెండూ కలిపే serving layer.)

**సులువైన rule:** జవాబు కోసం ఎవరూ ఎదురుచూడకపోతే batch వాడండి. సింపుల్, చాలా చౌక.

---

## 9. Model Registry Integration Patterns {#9-model-registry-integration-patterns}

Platform పెరిగేకొద్దీ పదుల models: కొన్ని experiments, కొన్ని సిద్ధంగా, కొన్ని production లో, కొన్ని retire. సర్దకపోతే గందరగోళం. Production లో ఏది? ఏ data మీద train అయింది? ఎవరు ఒప్పుకున్నారు? వెనక్కి వెళ్లగలమా?

**Model registry** (Week 3 లో MLflow ది వాడాం) అంటే **models కి Git** లాంటిది. ప్రతి model ని వివరాలతో దాస్తుంది: train చేసిన తేదీ, dataset version, hyperparameters, metrics, ఎవరు ఒప్పుకున్నారు, ఎక్కడ deploy అయింది.

అసలు విలువ మిగతా platform తో **ఎలా కలుస్తుందో** లో ఉంది:

```text
Training job ──registers──► REGISTRY ◄──reads "production" version── Deployment (GitOps)
                              │  ▲
                     approve ─┘  └─ rollback: mark v6 as production again
```

| కలయిక | ఏం జరుగుతుంది? |
|---|---|
| **Training తో** | Training అవ్వగానే model, metrics తనే registry లో చేరతాయి. చేత్తో upload చేయక్కర్లేదు. |
| **Approval** | Production ముందు ఎవరో ఒకరు ఇప్పుడున్న model తో metrics పోల్చి ఒప్పుకుంటారు. Test చేయని models దూరలేవు. |
| **Stages** | Models దశలు దాటతాయి (ఉదా. candidate → staging → production). ఎవరు, ఎప్పుడు, ఎందుకు అన్నీ రాసి ఉంటాయి. హద్దు అందుకోకపోతే automatic checks ఆపగలవు. |
| **Deployment తో** | Production లో ఏ version ఉండాలో deployment system registry ని అడుగుతుంది. Registry ఏ **ఏకైక నిజం**. |
| **Rollback** | v7 తేడా కొడితే production ని మళ్లీ v6 కి చూపించండి, deployment దాన్ని అనుసరిస్తుంది. |

బాగా తెలిసిన registries: **MLflow**, **Weights & Biases**, cloud platforms లో ఉండేవి (SageMaker, Vertex AI, Azure ML).

---

## 10. Data Pipeline Integration {#10-data-pipeline-integration}

**Data ఎంత బాగుంటే model అంతే బాగుంటుంది.** Data పుట్టిన చోటు నుంచి model వాడే చోటు దాకా జరిగేదంతా data pipeline.

నిజమైన data శుభ్రంగా ఉండదు: ఖాళీలు, వేరు వేరు formats, typos, విచిత్రమైన numbers. Pipeline దాన్ని శుభ్రమైన, model కి రెడీగా ఉన్న features చేస్తుంది. Market నుంచి తెచ్చిన కూరగాయలు కడిగి, తరిగి, వంటకి రెడీ చేసినట్టు:

```text
Ingest ──► Validate ──► Transform ──► Feature Store ──► Training & Serving
  │           │             │
sources   "does this    feature
          look right?"  engineering
                  (all scheduled and coordinated by an orchestrator, e.g. Airflow)
```

| దశ | ఏం చేస్తుంది? | ఉదాహరణ |
|---|---|---|
| **Ingestion** | Data ఎక్కడ ఉందో అక్కడి నుంచి తేవడం | Databases, APIs, event streams, upload చేసిన files |
| **Validation** | వాడే **ముందే** data సరిగ్గా ఉందా చూడటం (Week 3) | Null values హఠాత్తుగా 5× పెరిగాయా? Schema మారిందా? హద్దు దాటిన values? ఆపి alert. |
| **Transformation** | Feature engineering | Timestamp → "ఏ గంట", "ఏ రోజు". "30 రోజుల సగటు కొనుగోలు". ఖాళీలు నింపడం |
| **Feature store** | Features ని దాచి, ఒకేలా అందించడం | Training లో, live serving లో **రెండిటికీ** అదే feature definition |
| **Orchestration** | Steps ఎప్పుడు, ఏ వరుసలో | "A అయ్యాకే B. B fail అయితే 3 సార్లు మళ్లీ ప్రయత్నించు, తర్వాత team కి చెప్పు" (Apache Airflow లాంటివి) |

**Feature store ఎందుకు అంత ముఖ్యం?** Training లో (పాత data), serving లో (live data) **అవే features, అదే పద్ధతిలో** లెక్కించాలి. Training లో "సగటు ఖర్చు" 30 రోజులకి, serving లో 7 రోజులకి లెక్కిస్తే, model ఎప్పుడూ చూడని numbers అందుకుంటుంది. దీన్ని **training-serving skew** అంటారు. దొంగ bug: ఏ error రాదు, predictions మాత్రం నిశ్శబ్దంగా పాడవుతాయి. Feature store (ఉదా. Feast) ఒక feature ని ఒక్కసారే define చేసి రెండిటికీ ఇవ్వడంతో ఇది రాదు.

---

## 11. CI/CD + MLOps Integration Architecture {#11-cicd--mlops-integration-architecture}

మామూలు software లో **CI/CD** అంటే ప్రతి code మార్పు తనంతట తానే build, test అయి, pass అయితే deploy అవ్వడం. Week 1 లో పెట్టాం.

**ML లో ఒక మెలిక:** మీరు పంపేది code మాత్రమే కాదు, code **తో పాటు model** కూడా. Model బాగుందా అనేది "tests pass అయ్యాయా?" తో తేలదు, **statistical metrics** తో తేలుతుంది. (Week 3 లో ML కి CI/CD చూశాం.)

రెండూ కలిసిన pipeline:

```text
Code push
  └─► CI: lint, unit tests, data/feature tests, quick training on a small sample
        └─► Full training run
              └─► Model quality gates  ◄── the ML-specific part
                    ├─ better than the current production model on held-out data?
                    ├─ latency within target?
                    └─ fairness checks pass?
                          └─► CD: package → deploy to staging → integration tests
                                └─► gradual production rollout (next page)
```

| దశ | ఏం చూస్తుంది? |
|---|---|
| **Continuous integration** | Code నాణ్యత, transformations మీద unit tests, training అసలు **నడుస్తుందా** (చిన్న, చౌకైన data మీద) |
| **Model quality gates** | కొత్త model నిజంగా **మెరుగా**, సరిపడా fast ఆ, న్యాయంగా ఉందా? |
| **Continuous delivery** | Package చేసి, staging కి పంపి, నిజమైన requests తో చూసి, తర్వాత మెల్లగా ముందుకి |

**లక్ష్యం:** "data scientist మార్పు commit చేశారు" నుంచి "check అయిన model production లో జవాబులిస్తోంది" దాకా దారి **తనంతట తానే, రికార్డుతో, ప్రతిసారీ ఒకేలా** నడవాలి. Model files ని ఎవరూ చేత్తో copy చేయకూడదు.

---

## 12. GitOps-Driven ML Deployments {#12-gitops-driven-ml-deployments}

Week 4 లో **GitOps** చూశాం: ఏం నడవాలో చెప్పే **ఏకైక నిజం Git**, **Argo CD** లాంటి tool cluster ని Git కి సరిపోయేలా ఉంచుతుంది.

ML లో అంటే, **"ఏ model version ఎక్కడ నడుస్తోంది"** కూడా Git లోనే:

```yaml
# deploy/production/fraud-model.yaml
model:
  name: fraud-detector
  version: "12"          # ← change this line to deploy a new model
replicas: 5
resources:
  limits:
    nvidia.com/gpu: 1
```

Deploy ఇలా అవుతుంది:

1. ఒక pull request లో `version: "12"` ని `version: "13"` చేయండి.
2. చూపించి, approval తీసుకోండి.
3. Merge చేయండి.
4. Git కి, cluster కి తేడా చూసి Argo CD v13 ని **తనే deploy చేస్తుంది**.

| లాభం | ఎందుకు? |
|---|---|
| **పూర్తి రికార్డు** | ప్రతి production మార్పు ఒక commit: ఎవరు, ఏం, ఎప్పుడు, ఎందుకు |
| **సులువైన rollback** | Commit ని revert చేయండి, Argo CD పాతదాన్ని తెస్తుంది |
| **Review లోపలే ఉంది** | Pull request approval ఏ production కి gate |
| **ప్రమాదం నుంచి కోలుకోవడం** | కొత్త cluster కట్టి, Argo CD కి repo చూపిస్తే అన్నీ తిరిగి వస్తాయి |

ఎవరో తమ laptop నుంచి `kubectl apply` చేయడంతో పోల్చండి: review లేదు, రికార్డు లేదు. ML లో model మార్పులు, config మార్పులు, infrastructure మార్పులు అన్నీ **ఒకే** దారిలో, అందరూ చూసేలా వెళ్తాయి.

---

## 13. Infrastructure + Application Layer Integration {#13-infrastructure--application-layer-integration}

ప్రతి platform లో రెండు పొరలు ఉంటాయి. వాటి మధ్య గీత స్పష్టంగా ఉంటే జీవితం సులువు:

| పొర | ఏం ఉంటుంది? | దేనితో చూసుకుంటారు? |
|---|---|---|
| **Infrastructure** | Networks, Kubernetes clusters, GPU nodes, databases, storage, load balancers, DNS | Terraform (Week 4) |
| **Application** | Model servers, training jobs, data pipelines, APIs, dashboards | Containers, Helm లేదా Kustomize, GitOps |

**సమస్య ఎక్కడ?** Apps కి infrastructure వివరాలు కావాలి (database address, endpoints, credentials). కానీ వాటిని code లోనే రాసేస్తే (**hardcoding**) ఇబ్బంది. Database మారితే, దాన్ని వాడే ప్రతి app ని మార్చి మళ్లీ deploy చేయాలి. స్నేహితుడి number phone లో save చేయకుండా గోడ మీద రాసినట్టు.

మామూలుగా వాడే దారులు:

- **Environment variables:** app మొదలయ్యేటప్పుడు `DATABASE_URL` చదువుకుంటుంది, code లో ఉండదు.
- **ConfigMaps, Secrets:** Kubernetes settings, credentials ని దాచి containers లోకి పంపుతుంది. (Secrets కి ఇంకా జాగ్రత్త కావాలి, Security & Governance page లో.)
- **Service discovery:** IP address బదులు app `http://feature-store` అని పిలుస్తుంది, అది ఇప్పుడు ఎక్కడ ఉందో Kubernetes DNS చూసుకుంటుంది.

```python
import os
DATABASE_URL = os.environ["DATABASE_URL"]           # ✅ injected at runtime
# DATABASE_URL = "postgres://10.0.3.17:5432/prod"   # ❌ hardcoded
```

**లాభం:** ఒక్కో పొర విడిగా మారగలదు. Platform team app code ముట్టుకోకుండా infrastructure మార్చొచ్చు. App teams infrastructure ముట్టుకోకుండా కొత్త features ఇవ్వొచ్చు.

---

## 14. Multi-Environment Architecture Design {#14-multi-environment-architecture-design}

నిజమైన users ఉన్నచోటే కొత్తవి test చేయడం అంటే ప్రమాదాన్ని పిలిచినట్టే. అందుకే **వేరు వేరు environments**:

| Environment | ఎందుకు? | ఎలా ఉంటుంది? |
|---|---|---|
| **Development** | ఆడుకునే చోటు, స్వేచ్ఛగా ప్రయత్నించండి | చిన్న data, చౌక resources, ఏ హామీ లేదు. పాడైనా పర్వాలేదు |
| **Staging** | Users కంటే ముందే సమస్యలు పట్టుకోవడానికి **production కి అద్దం** | Production లాంటి settings, నిజమైనట్టు ఉండే (చాలాసార్లు పేర్లు తీసేసిన) data. ప్రతి మార్పు ఇక్కడ pass అవ్వాలి |
| **Production** | నిజమైన users | Approvals, పూర్తి monitoring, alerts, మెల్లగా rollout |

"నా machine లో పనిచేసింది, production లో పాడైంది" అనేది పాత కథే. దాన్ని పట్టుకోవడానికే staging, అందుకే అది production కి వీలైనంత దగ్గరగా ఉండాలి. నాటకానికి ముందు పూర్తి makeup తో rehearsal లాగా.

**ML లో ఇవి విడిగా** ఉంచండి:

- **Model registry stages, లేదా వేరు registries:** experiments production versions తో కలవకుండా.
- **Feature data:** staging features staging data నుంచే.
- **Monitoring:** dev లో జరిగే గోలకి production alerts ఎప్పుడూ మోగకూడదు.

**తేడాలు ఎలా చూసుకోవాలి?** చాలా settings అన్నిచోట్లా ఒకటే, కొన్ని మాత్రమే మారతాయి. **Helm** (values files), **Kustomize** (overlays) తో **ఒకే base** ఉంచి, మారేవి మాత్రం మార్చొచ్చు:

```text
base/                    ← shared: image, ports, probes
overlays/dev/            ← replicas: 1,  small resources,  log level: debug
overlays/staging/        ← replicas: 2,  prod-like resources
overlays/production/     ← replicas: 10, full resources,    log level: warn
```

---

## 15. High Availability & Fault Tolerance Design {#15-high-availability--fault-tolerance-design}

ఏ పెద్ద system లో అయినా **ఏదో ఒకటి fail అవుతుంది**: servers పడిపోతాయి, network తప్పుతుంది, disks నిండుతాయి. ప్రతి failure ని ఆపడం లక్ష్యం కాదు. అవి **అందరికీ కనిపించే outage అవ్వకుండా** చూడటం లక్ష్యం.

**High availability (HA)** అంటే కొన్ని భాగాలు పోయినా నడుస్తూ ఉండటం. ముఖ్యమైన పద్ధతి **redundancy**: ప్రతిదానికి కొన్ని copies, వేరు వేరు machines మీద, వేరు వేరు **availability zones** లో (ఒకే region లో ఉన్న వేరు data centers).

```text
Region
├── Zone A: prediction replicas 1, 2
├── Zone B: prediction replicas 3, 4
└── Zone C: prediction replica 5
If Zone A loses power, replicas 3–5 keep serving.
```

**Fault tolerance** అంటే failure వచ్చిన **క్షణంలో** తడబడకుండా చూసుకోవడం. ముఖ్యమైన patterns:

| Pattern | ఏం చేస్తుంది? | ఉదాహరణ |
|---|---|---|
| **Timeouts** | ఇంకో service కోసం ఎప్పటికీ ఆగకండి | Feature store 500 ms దాటితే వదిలేసి fallback వాడండి |
| **Retries with exponential backoff** | మళ్లీ ప్రయత్నించండి, ప్రతిసారీ ఎక్కువసేపు ఆగి | 1s, 2s, 4s ఆగి, తర్వాత వదిలేయండి. కష్టపడుతున్న service మీద ఇంకా భారం వేయకుండా |
| **Circuit breakers** | Fail అవుతూనే ఉన్న service ని కాసేపు పిలవకండి | 5 failures తర్వాత "trip", 30 seconds వెంటనే fail, తర్వాత మళ్లీ ప్రయత్నం |
| **Graceful degradation** | Error బదులు ఏదో ఒక ఉపయోగపడేది ఇవ్వండి | Personalization model పడిపోయిందా? అందరికీ popular items చూపించండి |
| **Health checks, auto-restart** | పాడైనవాటిని కనిపెట్టి మార్చండి | Kubernetes liveness, readiness probes (Week 1) |

Circuit breaker అంటే మన ఇంట్లో **MCB** లాంటిదే: తేడా వస్తే కరెంటు ఆపి మిగతావన్నీ కాపాడుతుంది.

```text
CLOSED (normal) ──too many failures──► OPEN (fail fast, don't call)
      ▲                                        │
      └──── test call succeeds ◄── HALF-OPEN ◄─┘ (after a cool-down, try one call)
```

ML లో **graceful degradation** కి ప్రత్యేక శ్రద్ధ పెట్టండి. కొంచెం తక్కువ accurate prediction (సింపుల్ features లేదా సింపుల్ model నుంచి) error page కంటే దాదాపు ఎప్పుడూ మంచిదే. బిర్యానీ అయిపోతే fried rice ఇవ్వడం, hotel మూసేయడం కంటే మంచిది.

---

## 16. Performance Optimization Strategies {#16-performance-optimization-strategies}

ML systems నడపడం ఖరీదు, users కి ఓపిక తక్కువ. మెరుగుపరచడం మూడు స్థాయిల్లో జరుగుతుంది.

### Model స్థాయి: model ని చౌకగా నడిచేలా చేయడం {#model-level-make-the-model-cheaper-to-run}

| Technique | ఆలోచన | మామూలుగా వచ్చే ఫలితం |
|---|---|---|
| **Quantization** | Weights ని తక్కువ bits లో (32 → 16 → 8-bit) | 16-bit memory ని సగం చేస్తుంది, accuracy దాదాపు అలాగే. 8-bit చాలాసార్లు 2–4× fast, accuracy కొంచెం తగ్గుతుంది |
| **Pruning** | తక్కువ ఉపయోగపడే weights తీసేయడం | చాలాసార్లు పెద్ద భాగమే తీసేయొచ్చు, accuracy పెద్దగా తగ్గదు. కానీ జాగ్రత్తగా test చేయాలి |
| **Knowledge distillation** | పెద్ద "teacher" ని చూసి నేర్చుకునేలా చిన్న "student" model ని train చేయడం | చాలా చిన్న model, teacher తెలివిలో ఎక్కువ భాగం దానికి వస్తుంది |

### System స్థాయి: serving ని తెలివిగా నడపడం {#system-level-run-serving-more-efficiently}

- **Batching:** requests ని కలిపి GPU ని పూర్తిగా వాడండి (Section 7).
- **Caching:** మళ్లీ మళ్లీ వచ్చే జవాబులు (లేదా embeddings) ఒక్కసారి లెక్కించి వాడుకోండి.
- **Async processing:** బరువైన పనులకి users ని ఆపకండి. Job ID ఇచ్చి, అయ్యాక చెప్పండి.

### Infrastructure స్థాయి: సరైన hardware, సరైన ధర {#infrastructure-level-right-hardware-right-price}

- **Spot instances:** cloud లో మిగిలిపోయిన machines, పెద్ద discount తో (చాలాసార్లు 60–90% తక్కువ). కానీ cloud ఎప్పుడైనా వెనక్కి తీసుకోవచ్చు, ముందు కొద్ది సమయమే చెప్తుంది (AWS లో దాదాపు 2 నిమిషాలు). Training కి అద్భుతం, **కానీ** ఎప్పటికప్పుడు **checkpoints** save చేయాలి, అప్పుడే మధ్యలో ఆగినా మొదటి నుంచి కాకుండా అక్కడి నుంచే మొదలవుతుంది.
- **Autoscaling:** తెల్లవారుజామున 3 కి 2 replicas, ఉదయం 9 కి 20, తనంతట తానే (Kubernetes HPA, Week 1). వాడినంతకే డబ్బు.
- **Right-sizing:** చిన్న regression model ని అతి ఖరీదైన GPU మీద నడపకండి. ఒక్క cover ఇవ్వడానికి లారీ పంపినట్టు. Model కి ఎంత కావాలో కొలిచి, latency target అందుకునే అతి చిన్న hardware వాడండి.

**ముందు కొలవండి.** సమయం, డబ్బు నిజంగా ఎక్కడ పోతున్నాయో చూశాకే మార్చండి. చాలాసార్లు అడ్డంకి మీరు అనుకోని చోట ఉంటుంది, ఉదాహరణకి model కాదు, నెమ్మదైన feature lookups.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ముఖ్యమైన ఆలోచన |
|---|---|
| **Cloud-native** | Machines కాదు, resources గా ఆలోచించండి. కావాల్సినప్పుడు పెంచండి, తగ్గించండి |
| **Microservices** | ఒక్కో పనికి చిన్న services, విడిగా scale, విడిగా deploy |
| **Lifecycle loop** | Train → validate → deploy → monitor → retrain |
| **Event-driven** | Message broker ద్వారా events కి స్పందిస్తాయి, ఒకదాని మీద ఒకటి ఆధారపడవు |
| **API gateway** | ఒకే ముందు తలుపు: login, routing, limits, traffic splitting |
| **Service mesh** | Services మధ్య traffic safe గా, నమ్మకంగా, కనిపించేలా |
| **Scalable inference** | Replicas, batching, quantization, caching, async |
| **Batch vs real-time** | ఎవరూ ఎదురుచూడకపోతే batch |
| **Model registry** | Models కి Git: ఏది deploy అయిందో చెప్పే నిజం |
| **Data pipelines** | ముందే validate చేయండి. Feature store training-serving skew ని ఆపుతుంది |
| **CI/CD + MLOps** | Model quality gates ఉన్న automatic pipelines |
| **GitOps** | Model versions Git లో, Argo CD deploy చేస్తుంది |
| **Infra / app layers** | Settings బయటి నుంచి ఇవ్వండి, code లో రాయకండి |
| **Environments** | Dev → staging → production, ఒకే base config తో |
| **HA, fault tolerance** | Redundancy, timeouts, retries, circuit breakers, graceful degradation |
| **Performance** | ముందు కొలిచి, తర్వాత model, system, infrastructure మెరుగుపరచండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ML systems ఎందుకు కష్టం అంటే, మీరు deploy చేసే software data మీద ఆధారపడుతుంది, అంచనాలు ఇస్తుంది, కాలంతో మెల్లగా పాడవుతుంది.** ఈ page లో ప్రతి pattern, అందులో ఒక్కో సమస్యకి జవాబు.

తర్వాత **Advanced Deployment Strategies** లో, platform లో అతి ప్రమాదకరమైన క్షణాల్లో ఒకదాన్ని దగ్గరగా చూద్దాం: **కొత్త model version ని బయటికి వదలడం**. Blue-green, canary, shadow deployments, A/B tests, automatic rollback నేర్చుకుందాం.
