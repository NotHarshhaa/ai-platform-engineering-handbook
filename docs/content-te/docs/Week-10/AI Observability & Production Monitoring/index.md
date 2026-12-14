---
title: "AI Observability & Production Monitoring"
description: "AI system నిజంగా ఏం చేస్తుందో చూద్దాం: tracing, metrics, cost, quality, OpenTelemetry, LangSmith, Langfuse, Phoenix, alerts."
weight: 90
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 6 నుంచి 9 దాకా AI applications ని ఎలా **కట్టాలో** నేర్చుకున్నాం: LLM APIs పిలవడం, prompts రాయడం, RAG systems కట్టడం, agents తయారుచేసి వాటికి memory, tools ఇవ్వడం. Week 10 అంతా release చేసిన **తర్వాత** సంగతి: మీ AI system ఏం చేస్తుందో చూడటం, safe గా ఉంచడం, ఏదీ పాడవ్వకుండా మార్చడం.

ఈ page **చూడటం** గురించి. Week 10 లో నాలుగు pages:

1. **AI Observability & Production Monitoring** (ఈ page): మీ AI system నిజంగా ఏం చేస్తుందో చూడటం.
2. **AI Safety, Guardrails & Governance**: హాని చేసే పనులు చేయకుండా ఆపడం.
3. **LLMOps Foundations & AI Delivery**: కాలంతో safe గా మార్చడం, మెరుగుపరచడం.
4. **LLM & Agent Evaluation**: నిజంగా బాగుందా, మార్పు సాయపడిందా అని కొలవడం.

AI కి విడిగా monitoring ఎందుకు? Week 1 లో మామూలు observability నేర్చుకున్నాం: *"Server పనిచేస్తుందా?"*, *"Requests కి ఎంతసేపు పడుతోంది?"* లాంటి ప్రశ్నలకి జవాబిచ్చే metrics, logs, traces. ఆ ప్రశ్నలు ఇప్పటికీ ముఖ్యమే. కానీ AI systems లో మామూలు tools కి కనిపించని కొత్త రకం failure ఉంది:

> ఒక request వచ్చింది. Server 1.2 seconds లో HTTP 200 తో, చక్కగా సర్దిన జవాబు ఇచ్చింది. ఎక్కడా errors లేవు. **కానీ ఆ జవాబు పూర్తిగా తప్పు.**

Retrieval step నిశ్శబ్దంగా సంబంధం లేని documents తేవడం మొదలుపెట్టి ఉండొచ్చు. Prompt లో చిన్న మార్పు జవాబులని పాడుచేసి ఉండొచ్చు. Server logs లో తేడాగా ఏమీ కనిపించదు.

Hotel లా ఊహించుకోండి: మామూలు monitoring అంటే వంటగది తెరిచి ఉందా, పొయ్యి వెలుగుతోందా, orders టైమ్ కి వెళ్తున్నాయా అని చూడటం. **AI observability కూర రుచి కూడా చూస్తుంది.**

---

## 1. AI Observability {#1-ai-observability}

**AI observability** అంటే production లో AI system ఎలా ప్రవర్తిస్తుందో చూసే పద్ధతి (దానికి వాడే tools కూడా). System నడుస్తుందా అని మాత్రమే కాదు, **ఒక్కో step లో ఏం చేస్తోంది, ఎంత బాగా చేస్తోంది** అని కూడా.

మంచి AI observability, AI systems కే ప్రత్యేకమైనవి రాసి ఉంచుతుంది:

| ఏం రాసి ఉంచాలి? | ఎందుకు ముఖ్యం? |
|---|---|
| Model కి పంపిన ఖచ్చితమైన prompt | Model ని నిజంగా ఏం అడిగారో చూడటానికి |
| Model ఇచ్చిన జవాబు | ఆ జవాబు ఎలా ఉందో చూడటానికి |
| ప్రతి tool call, retrieval step, inputs, outputs తో | ఏ step లో తప్పు జరిగిందో వెతకడానికి |
| వాడిన tokens, ఖర్చు | డబ్బు ఎక్కడికి పోతుందో తెలియడానికి |
| Quality గుర్తు (user rating లేదా automatic score) | జవాబు **బాగుందా** అని తెలియడానికి |

Week 7 లోని evaluation ఆలోచనలే (RAG evaluation), కానీ release ముందు ఒక్కసారి నడిపిన test set మీద కాదు, **నిజమైన traffic మీద ఎప్పుడూ**.

---

## 2. LangSmith {#2-langsmith}

**LangSmith** అంటే **LangChain**, **LangGraph** (Week 8 agent frameworks) కట్టిన company చేసిన observability, evaluation platform. దాని పెద్ద బలం ఆ సంబంధమే: LangChain, LangGraph apps కి చాలా సులువుగా కలిసిపోతుంది.

LangGraph agent కట్టే team కి LangSmith ఇచ్చేవి:

- **Tracing:** agent graph లో ప్రతి step.
- **State visibility:** ప్రతి node దగ్గర agent లోపలి state ఎలా మారింది.
- **Replay:** పాత trace తీసుకుని, వేరే model version మీద మళ్లీ నడిపి ఏం మారుతుందో చూడటం.
- **Prompt playground:** బాగా రాని trace తెరిచి, అక్కడే prompt మార్చి, మళ్లీ నడిపి సరైందా చూడటం.

**ఇబ్బంది:** ముందే LangChain, LangGraph వాడుతుంటేనే LangSmith అత్యుత్తమం. వేరే frameworks కి కూడా support ఉంది (ఎక్కువగా OpenTelemetry ద్వారా, కింద చూద్దాం). కానీ వేరే tools వాడే teams కి ఒక్కోసారి మిగతావి ఇంకా సహజంగా సరిపోతాయి.

**ఎవరికి మంచిది?** ముందే LangChain లేదా LangGraph మీద కడుతున్న teams కి.

---

## 3. Langfuse {#3-langfuse}

**Langfuse** బాగా పేరున్న **open-source** ఎంపికల్లో ఒకటి. ముఖ్యమైన లక్షణాలు: open source, **self-host చేసుకోవచ్చు**, **ఏ framework కైనా సరిపోతుంది**. అంటే మీరు ఏ agent framework వాడినా, అసలు ఏదీ వాడకపోయినా ఒకేలా పనిచేస్తుంది.

Self-host ఎందుకు ముఖ్యం? మీ AI traces లో నిజమైన prompts, నిజమైన జవాబులు ఉంటాయి, చాలాసార్లు customers data తో. Data ఏ దేశంలో ఉండాలనే rules వల్ల, చట్టాల వల్ల, లేదా కేవలం జాగ్రత్త కోసం, కొన్ని companies కి ఆ data బయటివాళ్ల servers లో ఉండటం ఇష్టం ఉండదు. Langfuse ని పూర్తిగా మీ సొంత infrastructure లోనే నడపొచ్చు. Hosted cloud version కూడా ఉంది, కాబట్టి self-host ఒక ఎంపిక, తప్పనిసరి కాదు.

Langfuse ని **OpenTelemetry** మీద కట్టారు, అందుకే దాదాపు ఏ LLM SDK, framework నుంచైనా traces తీసుకోగలదు.

**ఎవరికి మంచిది?** Open source కావాలి, data తమ చేతిలో ఉండాలి, ఒకే vendor కి ఇరుక్కోకూడదు అనుకునే teams కి.

---

## 4. Phoenix {#4-phoenix}

**Phoenix** అంటే **Arize** చేసిన open-source observability, evaluation tool. LLMs పేరు రాకముందు నుంచే Arize మామూలు (LLM కాని) machine learning models ని production లో monitor చేస్తోంది, ఆ అనుభవం ఇందులో కనిపిస్తుంది.

Phoenix ప్రత్యేక బలం **గట్టి evaluation, ముఖ్యంగా RAG కి**. Retrieval quality, faithfulness (Week 7) కొలవడానికి సాయపడుతుంది. **Embedding drift** ని కూడా పట్టుకుంటుంది: మీ data, users ప్రశ్నలు మారేకొద్దీ retrieval quality మెల్లగా తగ్గిపోతూ, బాగా నష్టం జరిగేదాకా ఎవరూ గమనించకపోవడం.

Phoenix వాడటం, self-host చేయడం ఉచితం. Arize విడిగా commercial enterprise platform (Arize AX) కూడా అమ్ముతుంది. Phoenix license ని కొన్నిసార్లు మామూలు open source అని కాకుండా **source-available** అంటారు, మీ company కి అది ముఖ్యమైతే terms చూసుకోండి.

**ఎవరికి మంచిది?** RAG ఎక్కువగా ఉన్న apps లో, కనిపించని retrieval సమస్యలని ముందే పట్టుకోవాలనుకునేవాళ్లకి.

---

## 5. Weights & Biases {#5-weights--biases}

**Weights & Biases (W&B)** చాలా ఏళ్లుగా machine learning **experiments** track చేయడానికి బాగా వాడే tool: ఒక model కి చాలా versions train చేసి పోల్చడం.

దాని LLM product **W&B Weave**, అదే experiments పద్ధతిని LLM apps కి తెస్తుంది. చాలా prompt versions, model settings, evaluation runs ని పక్కపక్కన పెట్టి పోల్చొచ్చు.

ఈ నేపథ్యం వల్ల W&B **experiments** వైపు బలంగా ఉంటుంది ("ఈ 12 prompts లో ఏది ఎక్కువ score?"). Production లో నడుస్తున్న agents ని లోతుగా trace చేయడం మీద అంత దృష్టి లేదు.

**ఎవరికి మంచిది?** చాలా structured experiments నడిపే research teams కి.

---

## 6. MLflow for LLMs {#6-mlflow-for-llms}

**MLflow** మామూలు MLOps నుంచి వచ్చింది, Week 3 లో చూశాం. Experiments track చేయడానికి, models package చేయడానికి, development నుంచి production దాకా model ప్రయాణం చూసుకోవడానికి కట్టారు.

LLM features ఆ పునాది మీదే:

- prompts, వాటి versions track చేయడం,
- evaluations నడిపి, రాసి ఉంచడం,
- LLM pipelines లో steps ని trace చేయడం.

MLflow అసలు ఆకర్షణ **ఉన్నదే కొనసాగడం**. మీ company ముందే మామూలు ML models కి MLflow వాడుతుంటే, LLM apps కి కూడా అదే వాడితే కొత్తగా నేర్చుకునేది తక్కువ, అన్ని models ఒకేచోట.

**ఎవరికి మంచిది?** ముందే MLflow మీద MLOps ఉన్న companies కి.

ఇప్పటిదాకా చూసిన tools పోలిక:

| Tool | Open source / self-host | పెద్ద బలం | ఎవరికి సరిపోతుంది? |
|---|---|---|---|
| **LangSmith** | Hosted (enterprise plans లో self-host) | LangChain/LangGraph తో లోతుగా కలుస్తుంది | LangChain/LangGraph teams |
| **Langfuse** | అవును | Open, ఏ framework కైనా, data మీదే | ఒకే vendor కి ఇరుక్కోకూడదనుకునే teams |
| **Phoenix** | అవును (source-available license) | గట్టి RAG evaluation, drift పట్టుకోవడం | RAG ఎక్కువ ఉన్న apps |
| **W&B Weave** | ఎక్కువగా hosted | Experiments పోల్చడం | Research teams |
| **MLflow** | అవును | ఉన్న MLOps తో కొనసాగడం | ముందే MLflow వాడే teams |

Tools చాలా ఉన్నాయి, తొందరగా మారతాయి. Helicone, Braintrust, TruLens, AgentOps పేర్లు కూడా తరచుగా వింటారు. కొన్ని request దారిలో proxy లా కూర్చుంటాయి, కొన్ని evaluation మీద, agents monitoring మీద దృష్టి పెడతాయి. ఎంచుకోవడానికి అన్నిటికంటే నమ్మకమైన దారి: **ఒక నిజమైన పని మీద చిన్న pilot**.

---

## 7. OpenTelemetry for AI {#7-opentelemetry-for-ai}

**OpenTelemetry (OTel)** పైవాటన్నిటికీ వేరు. ఇది product కాదు. Software తన observability data (traces, metrics, logs) ని ఎలా సేకరించాలి, ఏ format లో ఉంచాలి అని చెప్పే, **ఏ vendor కీ చెందని open standard**. Week 1 observability లో చూశారు. LLMs హడావుడికి చాలా ముందే మామూలు software కోసం తయారైంది.

AI కి ఎందుకు ఇంత ముఖ్యం? **ఒకే vendor కి ఇరుక్కోకుండా.** మీ app traces ని ఒక vendor సొంత format లో రాస్తే, తర్వాత vendor మారాలంటే అంతా మళ్లీ చేయాలి. OpenTelemetry format లో రాస్తే, అదే data ని Langfuse, Phoenix, LangSmith, Datadog, OTel అర్థమయ్యే ఇంకేదానికైనా పంపొచ్చు. Code మళ్లీ రాయకుండా మారొచ్చు. Number మారకుండా SIM company మార్చుకున్నట్టు:

```text
                          ┌──► Langfuse
Your AI app ──► OTel ─────┼──► Phoenix
 (instrumented once)      └──► Any other OTel-compatible backend
```

OpenTelemetry లో ఇప్పుడు **GenAI semantic conventions** కూడా ఉన్నాయి: model పేరు, input tokens, output tokens లాంటి AI fields కి అందరూ ఒప్పుకున్న పేర్లు. అప్పుడు వేరు వేరు tools అదే data ని ఒకేలా అర్థం చేసుకుంటాయి.

Langfuse, Phoenix ని OTel మీదే కట్టారు, LangSmith కూడా OTel data తీసుకోగలదు. **ఇప్పుడే మొదలుపెట్టే team కి, మొదటి రోజు నుంచే OpenTelemetry వాడటం మంచి default.** తర్వాత ఏ దారైనా తెరిచే ఉంటుంది.

---

## 8. AI Tracing {#8-ai-tracing}

**Tracing** అంటే ఒక్క request వెళ్లిన మొత్తం steps వరుస రాసి ఉంచడం. Input, చివరి output మాత్రమే కాదు, **మధ్యలో జరిగిందంతా**.

Agents కి ఇది అన్నిటికంటే ముఖ్యం. Week 8 లో చూశాం: జవాబు చెప్పే ముందు agent చాలాసార్లు loop తిరగొచ్చు, tools పిలవొచ్చు, documents తేవొచ్చు, model ని ఒకటికంటే ఎక్కువసార్లు పిలవొచ్చు. Tracing లేకపోతే debug చేసేటప్పుడు ప్రశ్న, చివరి జవాబు మాత్రమే కనిపిస్తాయి. మధ్యలోదంతా చీకటి.

Trace ని మామూలుగా **tree** లా చూపిస్తారు, ఎందుకంటే steps కొమ్మలుగా విడిపోయి (ఉదా. రెండు tool calls ఒకేసారి) మళ్లీ కలుస్తాయి. ప్రతి step ని **span** అంటారు. లోపలికి ఏం వెళ్లింది, బయటికి ఏం వచ్చింది, ఎంతసేపు పట్టింది, ఎన్ని tokens వాడింది అని దానిలో ఉంటుంది. Courier tracking లో పార్సిల్ ఎక్కడెక్కడ ఆగిందో చూసినట్టు:

```text
Trace: "What's the refund status of order 4512?"         total 3.4s · 2,140 tokens
├── llm: decide next step                     0.9s ·   610 tokens
├── tool: lookup_order(4512)                  0.3s
├── tool: search_policy("refund timeline")    0.4s
│     └── retrieved 3 chunks (top score 0.41)  ← low relevance!
└── llm: write final answer                   1.8s · 1,530 tokens
```

ఈ trace చూడగానే సమస్య తెలిసిపోతుంది: policy search అంతగా సంబంధం లేని chunks తెచ్చింది, కాబట్టి చివరి జవాబు బహుశా తప్పు సమాచారం మీద కట్టింది. Trace లేకపోతే "జవాబు తప్పు" అని మాత్రమే తెలుస్తుంది.

---

## 9. AI Metrics {#9-ai-metrics}

**Tracing** **ఒక్క request** ని దగ్గరగా చూస్తుంది. **Metrics** అంటే **చాలా requests మీద, కాలంతో** లెక్కపెట్టే numbers, మొత్తం ఆరోగ్యం, ఎటు వెళ్తోందో చూపిస్తాయి.

మంచి AI monitoring మూడు గుంపుల metrics కలిపి చూస్తుంది:

| గుంపు | ఉదాహరణలు | గమనిక |
|---|---|---|
| **Performance** | Latency (average, p95), error rate, uptime | ఏ software system కైనా ఇవే metrics (Week 1) |
| **Cost** | వాడిన tokens, ఖర్చైన dollars | Feature, user, model ప్రకారం విడదీస్తే మంచిది, **దేనివల్ల** ఖర్చో తెలుస్తుంది |
| **Quality** | Evaluation set మీద accuracy, thumbs up/down శాతం, LLM-as-judge scores, groundedness | AI కే ప్రత్యేకం. LLM-as-judge అంటే సమర్థమైన model తో జవాబులకి score వేయించడం, Week 7 RAG evaluation లో చూశారు |

Metrics విలువ **మెల్లగా వచ్చే మార్పులని** పట్టుకోవడంలో. ఉదాహరణకి thumbs-up శాతం మూడు వారాల్లో 82% నుంచి 74% కి తగ్గొచ్చు. ఏ ఒక్క trace చూసినా పెద్ద తప్పు కనిపించదు, కానీ ఏదో పాడవుతోందని ఆ దిశ స్పష్టంగా చెప్తుంది. రోజూ అద్దంలో చూసుకుంటే తెలియని బరువు, weighing machine లో కనిపించినట్టు.

---

## 10. Failure Analysis {#10-failure-analysis}

**Failure analysis** అంటే చెడు results ని ఒక పద్ధతిలో తవ్వి **ఎందుకు** వచ్చాయో అర్థం చేసుకోవడం. ముఖ్యంగా ఒక్కో చెడు జవాబుని విడిగా చూడకుండా **patterns** వెతకడం.

ముక్కలన్నీ ఇలా కలుస్తాయి:

1. **Metrics** మొత్తంగా ఏదో తప్పు ఉందని చెప్తాయి (quality తగ్గింది, complaints పెరిగాయి).
2. **Traces** తో ఒక్కో చెడు case ని లోపల చూడొచ్చు.
3. **Failure analysis** దీన్నే **పద్ధతిగా** చేయడం: చాలా failures పోగేసి, గుంపులు చేసి, మామూలు కారణాలు వెతకడం.

ఉదాహరణకి 50 thumbs-down జవాబులు చూశాక ఒక team ఇలా గుంపులు చేయొచ్చు:

| Failure రకం | ఎన్ని? | బహుశా కారణం |
|---|---|---|
| తప్పు policy వచ్చింది | 21 | "return", "refund" ప్రశ్నల మధ్య retrieval తికమకపడుతోంది |
| పాత సమాచారం | 12 | Knowledge base లో కొత్త 2026 ధరల document లేదు |
| Formatting సూచనలు పట్టించుకోలేదు | 9 | పోయిన వారం prompt మార్పు తర్వాత మొదలైంది |
| ప్రశ్నే నిజంగా అస్పష్టం | 8 | ఊహించడం కాదు, తిరిగి ప్రశ్న అడగాలి |

ఇప్పుడు ముందు ఏం సరిచేయాలో team కి తెలుసు. కొన్ని tools దీన్ని కొంత automatic గా చేస్తాయి: system ని కట్టని కొత్త రకం **ఒకేలాంటి ప్రశ్నల గుంపు** కనిపిస్తే గుర్తిస్తాయి (దీన్ని కొన్నిసార్లు input distribution shift అంటారు).

మంచి failure analysis అక్కడక్కడ జరిగిన తప్పులని శాశ్వత fixes గా మారుస్తుంది. ఈ వారం తర్వాత LLMOps page లో వచ్చే prompt testing, regression testing కి ప్రతి failure రకం కొత్త test cases అవుతుంది. అదే సమస్య నిశ్శబ్దంగా తిరిగి రాదు.

---

## 11. Production Monitoring {#11-production-monitoring}

**Production monitoring** అంటే ఈ page లోని అన్నిటినీ కలిపే, ఎప్పుడూ ఆగని పద్ధతి: నడుస్తున్న system ని ఎప్పుడూ చూస్తూ, ఏదైనా తప్పైతే సరైనవాళ్లకి తొందరగా చెప్పడం.

Testing కి దీనికి తేడా స్పష్టంగా తెలియాలి:

| | Testing, evaluation | Production monitoring |
|---|---|---|
| **ఎప్పుడు?** | మార్పు users ని చేరే **ముందు** | **తర్వాత**, నిజమైన users వాడుతుండగా |
| **Data** | ఎంచుకున్న test cases | నిజమైన, ఊహించలేని live traffic |
| **ఏం పట్టుకుంటుంది?** | మీరు test చేయాలని అనుకున్న సమస్యలు | ఎవరూ ఊహించని సమస్యలు |

రెండూ కావాలి. ఎంత మంచి test set అయినా నిజమైన users చేసేదంతా ముందే చెప్పలేదు.

గట్టి production monitoring లో ఉండేవి:

- **Tracing**, ఒక్కో case ని తవ్వడానికి.
- **Metrics**, మార్పులు, మెల్లగా పాడవడం గమనించడానికి.
- **Alerting**, సరైనవాళ్లకి తొందరగా చెప్పడానికి. ఉదా. "groundedness score 30 నిమిషాలుగా 0.7 కంటే తక్కువ", "నిన్నటితో పోలిస్తే ఒక్కో request ఖర్చు రెట్టింపు".
- **Failure analysis**, పట్టుకున్నవాటిని శాశ్వత మెరుగుదలగా మార్చడానికి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **AI observability** | AI నడిచిందా అని మాత్రమే కాదు, ఏం చేసింది, ఎంత బాగా చేసింది అని చూడటం |
| **Tools** (LangSmith, Langfuse, Phoenix, W&B, MLflow) | ఒక్కోదానికి ఒక్కో బలం. మీ framework, data rules, అవసరం బట్టి ఎంచుకోండి |
| **OpenTelemetry** | ఒకే standard format లో ఒక్కసారి పెట్టండి, vendor కి ఇరుక్కోకండి |
| **Tracing** | ఒక request ని ప్రతి step లో వెంబడించడం |
| **Metrics** | కాలంతో performance, cost, quality చూడటం |
| **Failure analysis** | Failures లో patterns వెతికి, కారణాలని సరిచేయడం |
| **Production monitoring** | Live traffic ని ఎప్పుడూ చూస్తూ, alerts పంపడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **AI system నిశ్శబ్దంగా fail అవ్వొచ్చు, నమ్మకంగా, చక్కగా సర్దిన తప్పు జవాబులు ఇస్తూ. దాన్ని పట్టుకునేది observability.** వాడకం మారుతుంది, providers models ని update చేస్తారు, కొత్త cases వస్తూనే ఉంటాయి. కాబట్టి చూడటం ఒక్కసారి పని కాదు, ఎప్పుడూ జరగాలి.

తర్వాత **AI Safety, Guardrails & Governance** లో సమస్యలని **చూడటం** నుంచి **ఆపడం** కి వెళ్దాం: హాని చేసే, రహస్యమైన, కల్పించిన content users ని చేరకుండా ఆపే checks.
