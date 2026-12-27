---
title: "Production-Ready Agentic System Design"
description: "Agents ని production కి సిద్ధం చేద్దాం: design, deployment, scaling, fault tolerance, disaster recovery, capstone, portfolio."
weight: 102
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ వారం మొదటి page లో enterprise agents, రెండోదానిలో కింద అందరూ వాడే platform చూశాం. ఈ page ప్రశ్న: **"నా laptop లో పనిచేస్తోంది" నుంచి, "వేలమంది users కి ప్రతిరోజూ production లో safe గా నడుస్తోంది" దాకా agentic system ని ఎలా తీసుకెళ్లాలి?**

కష్టం ఏంటంటే, agents మామూలు software లా ప్రవర్తించవు:

| మామూలు software | Agentic system |
|---|---|
| అదే input → ప్రతిసారీ అదే output | అదే input కి వేరు వేరు steps, జవాబులు రావొచ్చు |
| Code లో సాధ్యమైన ప్రతి దారీ చూడొచ్చు | నడుస్తున్నప్పుడు agent తన దారి తనే ఎంచుకుంటుంది |
| Failures మామూలుగా గట్టిగా తెలుస్తాయి (errors, crashes) | Failures నిశ్శబ్దంగా ఉండొచ్చు (agent నమ్మకంగా తప్పు పని చేస్తుంది) |
| మార్పులు code వల్లే | Prompts, models, tool results వల్ల కూడా ప్రవర్తన మారుతుంది |

ఇలా ఊహించలేకపోవడం bug కాదు. ముందే తెలియని పనులని agents చూసుకోగలిగేది దీనివల్లే. కానీ production design కి అదనపు జాగ్రత్త కావాలి. మామూలు software కట్టడం train లాంటిది, వేసిన పట్టాల మీదే నడుస్తుంది. Agent కట్టడం taxi driver కి training ఇవ్వడం లాంటిది, దారి తనే ఎంచుకుంటారు. Taxi driver కి వేరే రక్షణలు కావాలి: ఏ ప్రాంతం దాకా వెళ్లొచ్చు, ఏం చేయొచ్చు, ఏం చేయకూడదు, call చేయడానికి ఒక office, ప్రతి trip కి రికార్డు.

ఈ page లో మొత్తం design, deployment, scaling, reliability, fault tolerance, disaster recovery, high availability, architecture reviews చూద్దాం. చివర్లో capstone project, మీ పనిని portfolio లో ఎలా చూపించాలో.

---

## 1. End-to-End Agentic System Design {#1-end-to-end-agentic-system-design}

> **ఒక్క మాటలో:** ఆరు నిర్ణయాలు ముందే తీసుకోండి: goal, tools, information, control flow, మనిషి అనుమతి, feedback.

మిగతావన్నిటినీ నిర్ణయించే ఆరు design నిర్ణయాలు ఉన్నాయి. ముందే, ఆలోచించి తీసుకోండి.

**1. లక్ష్యం హద్దు.** Agent ఏం చేయాలో ఖచ్చితంగా నిర్ణయించండి, ఏం చేయ**కూడదో** కూడా అంతే ముఖ్యం. చాలా teams పెద్ద తప్పులు చేసేది ఇక్కడే.

- Infrastructure తయారుచేసే agent, application code మార్చగలగకూడదు.
- Security logs చూసే agent, firewall rules మార్చగలగకూడదు.
- Documentation draft చేసే agent, review లేకుండా publish చేయగలగకూడదు.

చిన్న, స్పష్టమైన హద్దులు safe agents ని చేస్తాయి. పెద్ద, మసక హద్దులు ఊహించని హాని చేసే agents ని చేస్తాయి.

**2. Tools జాబితా.** Agent చేయగలిగేదంతా దాని tools నుంచే (Week 9). ఒక్కో tool కి అడగండి:

- లక్ష్యం చేరడానికి agent కి ఇది నిజంగా **కావాలా**?
- తప్పుగా పిలిస్తే **వెనక్కి తీసుకోలేని** హాని జరుగుతుందా?
- Agent పనిచేయాల్సిన చోటు **బయట** systems ని తాకుతుందా?
- Agent కి అప్పగించకూడని **మనిషి ఆలోచన** దీనికి కావాలా?

ఏ tools స్వేచ్ఛగా ఇవ్వాలో, ఏవి కట్టడి చేయాలో, ఏవి మనిషి అనుమతి వెనక పెట్టాలో ఈ జవాబులు చెప్తాయి.

**3. సమాచారం అమరిక.** Agent కి ఏం తెలుసు, ఎలా తెలుసు: system prompt (పాత్ర, rules, context), memory (Week 9), వెతకగల knowledge (RAG, Week 7), చూడగల system data. లక్ష్యం **సరిగ్గా సరిపడా** సమాచారం. మరీ తక్కువైతే సందర్భం తెలియక తప్పు నిర్ణయాలు. సంబంధం లేనిది మరీ ఎక్కువైతే చెత్త వల్ల తప్పు నిర్ణయాలు.

**4. Control flow.** తర్వాత ఏం చేయాలో agent ఎలా నిర్ణయిస్తుంది?

- **సింపుల్, reactive:** request తీసుకో → సమాచారం పోగేయి → చేయి → జవాబు చెప్పు. చిన్న, హద్దులు ఉన్న పనులకి మంచిది.
- **Plan-and-execute:** plan చేయి, ఒక step చేయి, result చూడు, plan update చేయి. పొడవైన, చాలా steps ఉన్న పనులకి మంచిది, ముఖ్యంగా మనుషులు plan ని **చూసి, మధ్యలో ఆపగలరు** కాబట్టి. (Week 8 లోని planner/executor pattern ఇదే.)

**5. Human-in-the-loop design.** ఇది architecture లో అసలు భాగం, తర్వాత అతికించేది కాదు. నిర్ణయించండి:

- ఏ పనులకి ముందే అనుమతి కావాలి?
- అనుమతి అడగడం ఎలా చూపిస్తారు, ఏ వివరాలతో?
- సమయానికి ఎవరూ జవాబు ఇవ్వకపోతే ఏం జరుగుతుంది?
- మనిషి వద్దంటే agent ఏం చేస్తుంది?

**6. Feedback loop.** Agent ఏం చేసింది, ఏం జరిగింది, సరైనదేనా, ఇంకా ఏం చేస్తే బాగుండేది అని రాసి ఉంచండి. మెరుగుదల ఇక్కడి నుంచే: మంచి prompts, మంచి tools, లేదా fine-tuning (Week 14). Feedback loop లేకపోతే release రోజు ఎంత బాగుందో అక్కడే ఆగిపోతుంది.

---

## 2. Production Deployment {#2-production-deployment}

> **ఒక్క మాటలో:** ముందు fake systems తో test చేయండి, తర్వాత కొద్దిమంది users కి ఇవ్వండి. Prompts కి code లాగే versions పెట్టండి.

**Environments తేడా.** మామూలు software కి dev, staging, production environments ఎక్కువగా size లో తేడా. Agents కి **agent ఏం తాకగలదు** అనే తేడా కూడా కావాలి:

| Environment | Agent tools దేనికి కలుస్తాయి? |
|---|---|
| **Development** | Sandboxes, simulators: దొంగ database, ఉత్తుత్తి APIs |
| **Staging** | Production లాంటి systems, జాగ్రత్తగా ఉంచిన test data |
| **Production** | నిజమైన systems, నిజమైన ఫలితాలు |

కొంచెం అదనపు పని, కానీ నిజమైన systems ని తాకే ముందు agent ప్రవర్తనని test చేసే safe దారి ఇదొక్కటే.

**Staged rollout.** Week 5 లో canary deployments నేర్చుకున్నాం: కొత్త version ని ముందు traffic లో చిన్న భాగానికి ఇస్తే, అందరికీ తగిలే ముందే సమస్యలు కనిపిస్తాయి. Web service కి error rates, latency చూస్తారు. Agent కి దాని నిర్ణయాల quality **కూడా** చూడాలి:

- చేసే పనులు సరైనవేనా?
- సరైన పరిస్థితుల్లో సరైన పని చేస్తోందా?
- అడగాల్సినప్పుడు మనిషి అనుమతి అడుగుతోందా?

ఇవి ఆలోచించి చెప్పాల్సినవి. కాబట్టి automatic metrics తో పాటు, rollout సమయంలో కొన్ని agent sessions ని మనుషులు చూడాలి.

**Cold starts.** బాగా పనిచేయడానికి agents కి తరచుగా ముందే context కావాలి. Customer service agent కి product వివరాలు, policies కావాలి. DevOps agent కి ఇప్పటి infrastructure పరిస్థితి కావాలి. Agent మొదలైనప్పుడు (లేదా restart అయినప్పుడు) నిజమైన requests చూసే **ముందే** ఆ context load అవ్వాలి. సగం తెలిసి, సగం తెలియకుండా పనిచేయనివ్వకండి.

**Prompts, configuration చూసుకోవడం.** System prompt మారిస్తే agent ప్రవర్తన మారుతుంది, ఒక్కోసారి చాలా ఎక్కువగా. కాబట్టి prompts కూడా code లాగే వెళ్లాలి: version control, testing, review, staged rollout, వెనక్కి వెళ్లగలగడం. Prompt versioning Week 10 LLMOps లో చూశారు. అందరూ చేసే తప్పు: prompts ని ఎవరైనా, ఎప్పుడైనా మార్చుకునే మామూలు settings లా చూడటం.

**Dependencies చూసుకోవడం.** Agents, code libraries మీద మాత్రమే కాదు, **model provider** మీద, tools పిలిచే ప్రతి **బయటి service** మీద ఆధారపడతాయి. ఒక్కోదానికి plan చేయండి: model API నెమ్మదిస్తే? Tool API పడిపోతే? మొత్తం agent crash అవ్వకుండా ప్రశాంతంగా చూసుకోవాలి.

**Credentials.** Agents కి చాలా systems credentials కావాలి: model API, ప్రతి tool, logging, monitoring. వాటిని secret manager లో ఉంచాలి, తరచుగా మార్చాలి, కావాల్సిన కనీస అధికారం మాత్రమే ఇవ్వాలి. Agent వాటిని ఎప్పుడూ log చేయకూడదు, output లో పెట్టకూడదు, అవసరం కంటే ఎక్కువసేపు ఉంచుకోకూడదు.

---

## 3. Scalability {#3-scalability}

> **ఒక్క మాటలో:** పొడవైన agent sessions ఖర్చు వేగంగా పెరుగుతుంది. State ని safe గా దాచి, context ని చిన్నగా ఉంచండి.

Scalability అంటే users, ఒకేసారి నడిచే sessions, పనుల కష్టం, data అన్నీ పెరిగినా system బాగా పనిచేస్తూ ఉండటం. Agents ఎక్కువ state పట్టుకుంటాయి, ఎక్కువసేపు నడుస్తాయి, resources ని ఒకేలా వాడవు, అందుకే ఇంకా కష్టం.

**State ఉన్న sessions.** మామూలు REST API ప్రతి request ని విడిగా చూస్తుంది. Agent session పనిచేసేకొద్దీ state పెరుగుతుంది: చరిత్ర, plan, అయిపోయిన steps, నిర్ణయాలు. ఆ state ఎక్కడో ఉండాలి:

- Agent process memory లో → అలాంటి ఇంకో copies సులువుగా కలప**లేరు** (horizontal గా scale), ఎందుకంటే user తో పాటు state రాదు.
- అందరూ చేరగల store లో (Redis, database) → scale **చేయొచ్చు**, కానీ ఇప్పుడు ఆ store కూడా బరువు మోయాలి.

చాలా production systems అందరి store ని ఎంచుకుని, అది scale అయ్యేలా చూస్తాయి.

**Model API capacity.** మామూలు web service కి traffic పెరిగితే servers పెంచుతారు. Agents కి traffic పెరిగితే **model API capacity** కూడా కావాలి, దానికి provider rate limits హద్దు. హద్దు తగిలితే ఆ capacity పంచుకునే అందరూ నెమ్మదిస్తారు. దారులు: requests కి queues, priorities (అత్యవసరమైనవి ముందు), బరువుని చాలా providers మధ్య పంచడం (ముందు page AI gateway చేసినట్టు).

**Context window పెరగడం.** ఖర్చు tokens మీద. పొడవైన agent session లో **ప్రతి కొత్త turn ముందు వచ్చినదంతా మళ్లీ పంపుతుంది**. అందుకే turns కంటే మొత్తం ఖర్చు చాలా వేగంగా పెరుగుతుంది:

| Turn | ఆ turn లో పంపిన tokens (ఒక్కో turn ~1,000 కలిపితే) | మొత్తం |
|---|---|---|
| 1 | 1,000 | 1,000 |
| 5 | 5,000 | 15,000 |
| 10 | 10,000 | 55,000 |
| 20 | 20,000 | 210,000 |

20 turns ఖర్చు 5 turns కంటే 4 రెట్లు కాదు, దాదాపు 14 రెట్లు. చాలా పొడవైన sessions ఉన్న కొద్దిమంది users మీ budget లో పెద్ద వాటా తినేయొచ్చు. మామూలు fixes: పాత మాటలు summary చేయడం, ముఖ్యమైన facts మాత్రమే ఉంచడం, session length కి స్పష్టమైన హద్దు. (Week 6 prompt caching కూడా సాయపడుతుంది.)

**Tool calls ఒకేసారి.** Agent కి చాలా చోట్ల నుంచి సమాచారం కావాలంటే, ఒకదాని తర్వాత ఒకటి కాకుండా చాలాసార్లు **అన్నీ ఒకేసారి** అడగొచ్చు. ఐదు monitoring systems చూసే incident agent, మొదటిది అయ్యాకే రెండోది మొదలుపెట్టక్కర్లేదు:

```python
import asyncio

async def gather_incident_context():
    metrics, logs, deploys, alerts, tickets = await asyncio.gather(
        get_metrics(), get_logs(), get_recent_deploys(),
        get_active_alerts(), get_open_tickets(),
    )
    return metrics, logs, deploys, alerts, tickets
```

(`asyncio` Week 2 లో నేర్చుకున్నారు.) ఒక్కోటి 2 seconds పట్టే ఐదు calls, ఒకదాని తర్వాత ఒకటి అయితే 10 seconds, ఒకేసారి అయితే దాదాపు 2 seconds.

**ఖర్చు పెరగడం.** మామూలు software ఖర్చు ఎక్కువగా compute, storage తో పెరుగుతుంది. Agents దానికి model API ఖర్చు కలుపుతాయి, చాలాసార్లు అదే పెద్ద భాగం. ఒక్కో session ఖర్చు కట్టడి చేయకపోతే, రోజుకి 1,000 users కి భరించగల system, 100,000 కి భరించలేనిది కావొచ్చు. ఖర్చు లెక్కలు release కి **ముందే** చేయండి, bill వచ్చాక కాదు.

---

## 4. Reliability {#4-reliability}

> **ఒక్క మాటలో:** గెలుపు అంటే ఏంటో చెప్పండి, చాలాసార్లు test చేయండి, "ఇది నా వల్ల కాదు" అని చెప్పడానికి agent కి అవకాశం ఇవ్వండి.

Reliability అంటే system చేయాల్సింది, చేయాల్సిన తీరులో, ఊహించగల performance తో ప్రతిసారీ చేయడం.

**పని పూర్తి చేసే శాతం.** మామూలు functions కి success అవును లేదా కాదు. Agents కి మధ్యలో చాలా ఉన్నాయి. Agent:

- పనిని సరిగ్గా పూర్తి చేయొచ్చు ✅
- కొంతవరకే పూర్తి చేయొచ్చు
- "పూర్తి" చేసి, మధ్యలో ఒక ముఖ్యమైన rule తప్పొచ్చు
- ఇరుక్కుపోవచ్చు
- గమనించకుండా **తప్పుగా** పూర్తి చేయొచ్చు

Reliability కొలవాలంటే, ముందు ఒక్కో రకం పనికి success అంటే ఏంటో ఖచ్చితంగా రాయాలి.

**ఒకేలా ప్రవర్తించడం.** అదే పని రెండుసార్లు ఇస్తే agent వేరు వేరు దారులు పట్టొచ్చు. కొంచెం తేడా పర్వాలేదు, మరీ ఎక్కువైతే నమ్మకం పోతుంది, test చేయడం కష్టం. తగ్గించడానికి:

- తక్కువ **temperature** వాడండి (model output ఎంత random గా ఉండాలో చెప్పే setting). మీ model లో ఆ setting ఉంటేనే. కొన్ని కొత్త models దాన్ని ఒప్పుకోవు, అప్పుడు మిగతా రెండిటి మీద ఆధారపడండి,
- ఏ దారులు పట్టొచ్చో కుదించే గట్టి system prompts రాయండి,
- ఎన్ని రకాలుగా ప్రవర్తిస్తుందో చూడటానికి చాలా runs మీద test చేయండి.

**Graceful degradation.** నమ్మకమైన agents ని, సులువుగా విరిగేవాటి నుంచి వేరుచేసేది ఇదే. నమ్మకమైన agent:

- ఊహించకుండా "ఇది నా వల్ల కాదు" అని స్పష్టంగా చెప్పి మనిషికి అప్పగిస్తుంది,
- tool పడిపోతే వేరే దారి వెతుకుతుంది, లేదా కొనసాగలేనని స్పష్టంగా చెప్తుంది,
- తన ఆలోచన, safety rule రెండూ ఢీకొంటే, దాన్ని తప్పించుకోకుండా **rule ని పాటిస్తుంది**.

Agent కి తగలగల ఒక్కో రకం హద్దుకీ ఈ ప్రవర్తనలని ముందే plan చేయండి.

**Testing పద్ధతి.** ఒకే సరైన జవాబు ఉన్న ఒక్క test రాయలేరు. దానికి బదులు:

- అదే పనిని **చాలాసార్లు** నడిపి ఫలితాలు ఎలా చెల్లాచెదురయ్యాయో చూడండి,
- ఖచ్చితంగా సరిపోవాలని కాకుండా quality rules చూసే **evaluators** వాడండి (Week 10 LLM-as-judge లాంటివి),
- కొన్నిటిని మనుషులతో చూపించండి,
- **adversarial testing** చేయండి: కావాలనే agent ని fail చేయడానికి ప్రయత్నించడం (Week 12 red teaming page లో ఇంకా).

మామూలు testing కంటే దీనికి ఖర్చు ఎక్కువ, అందుకే teams చాలాసార్లు వదిలేసి, తర్వాత production లో కడతాయి.

**Dependencies నమ్మకం గుణించబడుతుంది.** ఒక పనికి మూడు tools కావాలి, ఒక్కోటి 99% సమయం అందుబాటులో ఉంటుంది అంటే, మూడూ లేచి ఉన్నప్పుడే పని అవుతుంది:

```text
0.99 × 0.99 × 0.99 ≈ 0.97   →  about 97% availability
```

99% ఉన్న పది tools తో అది దాదాపు 90% కి పడిపోతుంది. కాబట్టి ఒక్కో tool కి errors, timeouts, తప్పుగా కనిపించే results కి స్పష్టమైన plan కావాలి.

---

## 5. Fault Tolerance {#5-fault-tolerance}

> **ఒక్క మాటలో:** Progress save చేయండి, అదే పని రెండుసార్లు జరిగినా నష్టం లేకుండా చూడండి, ఏదైనా పాడైతే మళ్లీ మళ్లీ ప్రయత్నించడం ఆపండి.

Fault tolerance అంటే భాగాలు విరిగినా పనిచేస్తూ ఉండటం, లేదా కట్టడిగా, మళ్లీ కోలుకోగలిగేలా fail అవ్వడం. Agents పనులు తరచుగా పొడవైనవి, మొదటి నుంచి మళ్లీ మొదలుపెట్టలేనివి కాబట్టి ఇది చాలా ముఖ్యం.

**Checkpoint, resume.** Progress ని తరచుగా save చేయండి, crash అయిన పని ఆగిన చోటి నుంచే కొనసాగేలా, video game లో save point లాగా. 20 లో step 7 దగ్గర crash అయితే step 7 నుంచి మొదలవ్వాలి, step 1 నుంచి కాదు. నిర్ణయించాల్సినవి:

- **ఏం** save చేయాలి (plan, అయిపోయిన results, నిర్ణయాలు),
- **ఎక్కడ** (restarts తట్టుకునే గట్టి store),
- **save చేసింది పాతబడితే ఏం చేయాలి** (agent ఆగి ఉన్నప్పుడు బయట ఏదో మారింది).

**Idempotency.** ఒక పని రెండుసార్లు చేసినా ఒక్కసారి చేసిన ఫలితమే వస్తే అది **idempotent**.

- "Servers సంఖ్య 5 చేయి" → idempotent. రెండుసార్లు నడిపినా మొత్తం 5 మాత్రమే.
- "1 server కలుపు" → idempotent **కాదు**. రెండుసార్లు నడిపితే 2 అదనం.
- "Customer కి email పంపు" → idempotent **కాదు**. రెండుసార్లు నడిపితే రెండు emails.

Lift button లాంటిది: పదిసార్లు నొక్కినా lift ఒక్కసారే వస్తుంది. అన్ని tool calls idempotent అయితే కోలుకోవడం సులువు: చివరి checkpoint నుంచి మళ్లీ చేస్తే చాలు. కాకపోతే ఏవి ముందే జరిగాయో రాసి ఉంచాలి. మామూలు చిట్కా **idempotency key**: ఒక్కో పనితో పంపే ప్రత్యేకమైన ID. అందుకునే system "ఇది ముందే చేశా, వదిలేస్తున్నా" అని చెప్పగలదు.

**Circuit breakers.** ఒక tool fail అవుతూనే ఉంటే, agent మళ్లీ మళ్లీ ప్రయత్నిస్తూ ఉంటే, సమయం, డబ్బు తగలబెడుతూ ఎప్పటికీ తిరుగుతుంది. Circuit breaker మీ ఇంట్లో MCB లా పనిచేస్తుంది:

1. **Closed (మామూలు):** calls వెళ్తాయి.
2. **Open (పడిపోయింది):** వరుసగా కొన్ని failures తర్వాత, కాసేపు calls ఆపేస్తారు, ఆ system కోలుకోవడానికి సమయం ఇస్తూ.
3. **Half-open (పరీక్ష):** ఆగాక ఒక్క test call వెళ్లనిస్తారు. Success అయితే breaker మళ్లీ close. Fail అయితే open గానే ఉంటుంది.

**Compensation, rollback.** అతి కష్టమైన సమస్య: agent steps 1–3 సరిగ్గా చేసింది, step 4 దగ్గర fail అయింది, మొత్తం పని వదిలేయాలి. Steps 1–3 మార్పుల సంగతి? Fail అయ్యే ముందు మూడు cloud servers తయారుచేసి ఉంటే, వాటిని తీసేయాలి, నడుస్తూ (డబ్బు తింటూ) వదిలేయకూడదు. అంటే ఒక్కో పనికి **compensating action** (ఒక "undo") design చేసి, fail అయినప్పుడు సరైన వరుసలో నడపాలి.

**నిశ్శబ్ద failures పట్టుకోవడం.** మామూలు software గట్టిగా fail అవుతుంది. Agents **నిశ్శబ్దంగా** fail అవ్వొచ్చు: పనిచేస్తూనే ఉంటాయి, ఒక్కో పని success, కానీ అసలు లక్ష్యం నుంచి పక్కకి జారిపోతుంటాయి. పట్టుకోవాలంటే ఒక్కో step "success" అందా అని మాత్రమే కాదు, agent **లక్ష్యం వైపు నిజంగా వెళ్తోందా** అని చూడండి. ఉదా. steps కి హద్దు, మధ్యలో "progress check" step, మామూలు కంటే చాలా ఎక్కువసేపు పడితే alerts.

---

## 6. AI Disaster Recovery {#6-ai-disaster-recovery}

> **ఒక్క మాటలో:** Model పాడవడం, attack, quality మెల్లగా తగ్గడం, memory పోవడం: ఇవి జరగక ముందే సిద్ధంగా ఉండండి.

మామూలు disaster recovery (DR) అంటే infrastructure failures తర్వాత మళ్లీ online కి రావడం: data center పడిపోతే backup కి మారతారు. AI disaster recovery లో అది ఉంటుంది, **దానితో పాటు** AI కే ప్రత్యేకమైన ప్రమాదాలు:

**Model rollback.** కొత్త model, లేదా fine-tuned version, చెడ్డ, safe కాని, చాలా వేరైన జవాబులు ఇవ్వడం మొదలుపెట్టింది. తొందరగా వెనక్కి మారాలి. అంటే పాత version ని సిద్ధంగా ఉంచాలి, versions మార్చడానికి సింపుల్ దారి ఉండాలి, సమస్యని తొందరగా పట్టుకునే monitoring ఉండాలి. Hosted API models కి మామూలుగా సులువు (పిలిచే model పేరు మార్చడం). Self-hosted models కి కష్టం, weights, serving infrastructure ఒకదానికొకటి ముడిపడి ఉంటాయి (Week 13).

**Prompt injection నుంచి కోలుకోవడం.** Agent చదివే data లోపల ఉన్న చెడ్డ text, దాని ప్రవర్తనని మార్చే సూచనలు ఇస్తే అది prompt injection. SQL injection లాంటిదే, మామూలు భాషలో. (Week 12 లో లోతుగా.) జరిగితే:

1. **పట్టుకోండి** (agent వింత ప్రవర్తన గమనిస్తూ),
2. **కట్టడి చేయండి** (దెబ్బతిన్న sessions, tools ఆపండి),
3. **విచారించండి** (agent ఏం చేసింది?),
4. **సరిచేయండి** (ఆ పద్ధతికి రక్షణ కలపండి).

ఈ plan జరగక**ముందే** రాయండి. Attack మధ్యలో అప్పటికప్పుడు ఆలోచించడం నెమ్మది, గందరగోళం.

**మెల్లగా quality తగ్గడం.** ఒక్కోసారి ఏదీ హఠాత్తుగా పాడవదు, quality మెల్లగా జారుతుంది. Users requests మారడం, బయటి systems మారడం, provider కింద ఉన్న model ని update చేయడం కారణాలు. పట్టుకోవాలంటే quality ని ఎప్పుడూ కొలుస్తూ ఉండాలి (Week 10). సరిచేయాలంటే ముందు సమస్య ఎక్కడో వెతకాలి:

| సమస్య ఎక్కడ? | ఉదాహరణ | Fix |
|---|---|---|
| Agent ఆలోచన | Prompt కొత్త model version కి సరిపోవట్లేదు | Prompt update చేయండి, లేదా model version ని pin చేయండి |
| Tools | బయటి API జవాబు format మారింది | Tool update చేయండి |
| పనుల రకం | Agent ని design చేయనివి users ఇప్పుడు అడుగుతున్నారు | పరిధి మళ్లీ design చేయండి, లేదా కొత్త సామర్థ్యాలు కలపండి |

**Agent memory backups.** Agent వారాలుగా customers, systems గురించి పోగేసిన జ్ఞానం పోతే నిజమైన నష్టం. Snapshots, replication, point-in-time recovery తో memory stores ని backup చేయండి, మొదటి నుంచే design లో పెట్టండి.

**పేరు తిరిగి సంపాదించడం.** AI system **అందరి ముందు** fail అయితే, ఉదా. హానికరమైన content, ఖరీదైన తప్పు, రహస్య సమాచారం బయటపడటం, technical సమస్య సరిచేస్తే చాలదు. ముందే సిద్ధం చేసిన ప్రకటనలు, ఏ రక్షణలు ఉన్నాయో documentation, ఏం తప్పైందో మామూలు మాటల్లో స్పష్టమైన వివరణ, ఏం మారిందో రుజువు కూడా కావాలి. దీన్ని ముందే plan చేసిన companies తొందరగా కోలుకుంటాయి, జనం కూడా ఎక్కువ నమ్ముతారు.

---

## 7. High Availability {#7-high-availability}

> **ఒక్క మాటలో:** Model కి, data కి, tools కి రెండో దారి పెట్టుకోండి. అప్పుడు ఒక్కటి పాడైతే అంతా ఆగదు.

High availability (HA) అంటే ఒక్కో భాగం fail అయినా system లేచే ఉండటం. Web services కి వాడే మామూలు HA పద్ధతులు ఇక్కడ కూడా: load balancer వెనక చాలా copies, automatic failover, ఒకే చోట ఆధారపడకపోవడం. Agents కొన్ని ప్రత్యేక సవాళ్లు కలుపుతాయి.

**Model provider అందుబాటు.** ఒకే provider వాడితే **మీ uptime వాళ్ల uptime ని దాటలేదు**. వాళ్లు పడిపోతే ప్రతి agent పడిపోతుంది. దారులు:

- ఒకే provider **లోపల** అదనపు ఏర్పాటు (చాలా regions, accounts),
- చాలా providers **మధ్య** అదనపు ఏర్పాటు (Provider A నుంచి Provider B కి మారడం).

Providers మధ్య మారడం వినిపించినంత సులువు కాదు. APIs వేరు, సామర్థ్యాలు వేరు, ఒక model కి సరిచేసిన prompt ఇంకోదానిలో అంత బాగా పనిచేయకపోవచ్చు. Backup model మీద మీ prompts ని ముందే test చేయండి, మారినప్పుడు quality కొంచెం తగ్గొచ్చని ఒప్పుకోండి.

**State అందుబాటు.** Agent నడుపుతున్న server పని మధ్యలో crash అయితే session కోలుకోగలగాలి. State ని memory లో మాత్రమే కాకుండా గట్టి, ఎప్పుడూ అందుబాటులో ఉండే store లో పెట్టండి, ఇంకో server ఆ session ని తీసుకోగలగాలి, తీసుకున్నప్పుడు ముందే చేసిన పనులు **మళ్లీ చేయ**కూడదు (మళ్లీ idempotency).

**Tools అందుబాటు.** Agent బాగున్నా, పడిపోయిన tool పనులని ఆపొచ్చు. Tools ని రెండు గుంపులు చేయండి:

- **Critical path:** ఇది లేకపోతే పని అవ్వదు. పనిని queue లో పెట్టి తర్వాత ప్రయత్నించండి, లేదా user కి స్పష్టంగా చెప్పండి.
- **Enhancement:** ఉంటే బాగుంటుంది. వదిలేసి కొంచెం తక్కువ quality తో కొనసాగండి.

**చాలా regions.** కొన్ని regions లో పెడితే ఒక region మొత్తం పోయినా రక్షణ. Agents కి tools ఎక్కడ ఉన్నాయో కూడా చూడండి. ఒక region లోని database ఇంకో region నుంచి చేరలేకపోవచ్చు, మరీ నెమ్మదిగా ఉండొచ్చు.

**కొంత అందుబాటు.** HA design కి అసలు పరీక్ష, **కొంత** fail అయినప్పుడు ఎలా ఉంటుంది అనేది. Memory పడిపోతే అది లేకుండా agent పనిచేయగలదా? ఐదు monitoring sources లో ఒకటి పోతే నాలుగుతో కొనసాగగలదా? Model ఒక error ఇస్తే మళ్లీ ప్రయత్నిస్తుందా, వదిలేస్తుందా? ఈ ప్రశ్నలకి ముందే design చేసిన స్పష్టమైన జవాబులే, ఒక ముక్క పాడైనప్పుడు system ని **పూర్తిగా fail అవ్వకుండా**, **చాలావరకు పనిచేస్తూ** ఉంచుతాయి.

---

## 8. AI Architecture Reviews {#8-ai-architecture-reviews}

> **ఒక్క మాటలో:** Launch కి ముందు ఒక checklist చూడండి: safety, failures, privacy, ఖర్చు, monitoring.

**AI architecture review** అంటే production కి ముందు (లేదా మధ్యలో) AI system design ని ఒక పద్ధతిలో చూడటం. మామూలు software architecture review లాంటిదే, AI కి ప్రత్యేకమైన ప్రశ్నలు అదనం. మీరు నిజంగా వాడుకోగల checklist:

**Safety, హద్దులు** (అతి ముఖ్యమైన భాగం)

- Agent హద్దులు స్పష్టంగా రాశారా, **అమలు కూడా** అవుతున్నాయా?
- దానికి అక్కర్లేని tools, access ఉన్నాయా?
- హాని లేని రెండు tools ని **కలిపితే** హానికరం కావొచ్చా? (ఉదా. "customer database చదువు" + "email పంపు" = data బయటికి పోవొచ్చు.)
- మనిషి అనుమతులు సరైన చోట్ల ఉన్నాయా?
- తెలివైన prompt తో agent ని హద్దులు దాటించొచ్చా?

**ఎలా fail అవ్వొచ్చు?**

- Infrastructure failures: servers, networks, providers.
- **ఆలోచన** failures: తప్పు ఆలోచన, loops, వెనక్కి తీసుకోలేని తప్పులు, హానికరమైన output.

**Data ప్రయాణం, privacy**

- Agent ఏ user data చూడగలదు?
- Model provider కి ఏం పంపుతున్నారు, దానికి అనుమతి ఉందా?
- Logs లో ఉండకూడని రహస్య data పడుతోందా?
- User చూడకూడని data ని output బయటపెట్టొచ్చా?

**Performance, ఖర్చు**

- ఒక్కో session కి నిజమైన model వాడకం, లక్ష్య స్థాయిలో మొత్తం ఖర్చు.
- వాడకం మారితే ఖర్చు ఎంత మారుతుంది?
- Tool calls వరుసలో latency ఎక్కడ ఇరుక్కుంటోంది?

**Observability**

- Agent తప్పుగా ప్రవర్తిస్తే తెలుస్తుందా?
- ఒక నిర్ణయం **ఎందుకు** తీసుకుందో logs నుంచి చెప్పగలరా?
- సమస్య వచ్చిన session ని మళ్లీ నడిపి చూడగలరా?
- మెల్లగా quality తగ్గితే గమనిస్తారా?

**Company standards**

- Data, security, change management, AI వాడకం మీద company policies పాటిస్తుందా?
- అవసరమైనచోట bias, న్యాయం check చేశారా?
- Legal, compliance reviews అయ్యాయా? (Week 12 లో governance, compliance.)

---

## 9. Capstone Project {#9-capstone-project}

> **ఒక్క మాటలో:** కొలవగల goals తో, ఒక చిన్న project ని మొదటి నుంచి చివరి దాకా కట్టండి.

Capstone project లో ఇవన్నీ కలిపి నిజమైనది ఒకటి **కడతారు**. "దాని గురించి చదివా" ని "చేశా" గా మారుస్తుంది. Swimming గురించి చదవడానికి, నీళ్లలో దూకడానికి ఉన్న తేడా అది.

ఎందుకు విలువైనది?

- ఏ ఆలోచనలు నిజంగా అర్థమయ్యాయో, ఏవి సగమే అర్థమయ్యాయో చూపిస్తుంది.
- నిజమైన లాభనష్టాలు ఉన్న నిజమైన design నిర్ణయాలు తీసుకోవాల్సి వస్తుంది.
- Companies కి, colleagues కి చూపించగల నిజమైనది ఒకటి వస్తుంది.
- కష్టమైనది నిజంగా కట్టడం వల్ల వచ్చే ధైర్యం వస్తుంది.

**సరైన పరిధి ఎంచుకోండి.** మరీ చిన్నదైతే తగినంత నేర్చుకోరు. మరీ పెద్దదైతే ఏదీ బాగా అవ్వదు. Agent design, infrastructure, reliability, safety అన్నిటినీ తాకేది, కానీ సరిగ్గా పూర్తి చేయగలిగేంత చిన్నది ఎంచుకోండి.

**Capstone ఉదాహరణ:** production సమస్యల్లో **ఒక రకాన్ని** చూసుకునే DevOps agent, ఉదా. "Kubernetes లో ఒక pod crash-loop అవుతోంది". దీనిలో:

- స్పష్టమైన లక్ష్యం హద్దు (కారణం వెతికి చెప్పు, అనుమతితోనే restart),
- బాగా design చేసిన కొన్ని tools (pod logs చదువు, pod describe, deployment restart),
- ఏ restart ముందైనా మనిషి అనుమతి step,
- ప్రతి నిర్ణయం, పని logging,
- failures చూసుకోవడం (logs దొరకకపోతే?),
- నిజమైనవాటిలాంటి crash పరిస్థితుల test set.

**Documentation ని project లో భాగంగా రాయండి.** మీ design నిర్ణయాలు, ఎందుకు తీసుకున్నారు, వద్దనుకున్న దారులు, తెలిసిన లోపాలు, ఎలా నడపాలి అని వివరించండి. Code రాసేటప్పుడు కనిపించని ఆలోచన లోపాలు, రాసేటప్పుడు తరచుగా కనిపిస్తాయి.

**మొదలుపెట్టే ముందే గెలుపు rules పెట్టండి.** "Agent పనిచేస్తుంది" కాదు, కొలవగల లక్ష్యాలు:

- 80% test పరిస్థితులని మనిషి సాయం లేకుండా చూసుకుంటుంది,
- ఉత్తుత్తి failure తర్వాత 2 నిమిషాల్లో మళ్లీ ఆరోగ్యంగా వస్తుంది,
- ఒక్కో session కి $0.10 కంటే తక్కువ ఖర్చు,
- ప్రమాదం ఎక్కువ ఉన్న పనుల ముందు **ఎప్పుడూ** అనుమతి అడుగుతుంది.

---

## 10. Portfolio Preparation {#10-portfolio-preparation}

> **ఒక్క మాటలో:** నిజమైన projects చూపించండి, మీ ఎంపికలు ఎందుకో చెప్పండి, మంచి README రాయండి.

Portfolio మీరు ఏం కట్టారో, మీకు ఏం తెలుసో, ఏం చేయగలరో చూపిస్తుంది. (Week 5 లో career planning ఇంకా విస్తారంగా చూశాం. ఇక్కడ AI, agents పనిని ఎలా చూపించాలి అనేది.)

**చెప్పకండి, చూపించండి.** "experience with LLM systems" అని resume లో ఎవరైనా రాయొచ్చు. గట్టి candidates నిజమైన GitHub repos, design docs, తీర్చిన సమస్యల, ఎంచుకున్న దారుల వివరణలు, వీలైతే live demo చూపిస్తారు.

**రెండు రకాల మనుషుల కోసం రాయండి.**

| Technical వాళ్లకి కావాల్సింది | Technical కానివాళ్లకి కావాల్సింది |
|---|---|
| ఈ memory design ఎందుకు, ఇంకోటి ఎందుకు కాదు? | ఈ agent ఏం చేస్తుంది? |
| Tools fail అయితే ఎలా చూసుకుంటారు? | ఏ సమస్య తీరుస్తుంది? |
| Safety హద్దులు ఎలా అమలవుతాయి? | Demo కాదు, production కి సిద్ధం అని ఎందుకు అంటున్నారు? |
| Code, tests quality ఎలా ఉంది? | నిజమైన company లో వాడాలంటే ఏం కావాలి? |

**README చాలా చాలా ముఖ్యం.** జనం మొదట (చాలాసార్లు అదొక్కటే) చదివేది అదే. మంచి README లో:

```markdown
# Crash-Loop Fixer Agent
## What it does         (two sentences)
## Why it's interesting (the hard problem it solves)
## Architecture         (a simple diagram)
## Key design decisions (and the alternatives you rejected)
## Safety boundaries    (what it can and can't do)
## How to run it
## Results              (your success criteria and how it did)
## What I'd do next     (known limitations)
```

README ఒక్క line ఉన్నందుకే చాలా మంచి projects ని ఎవరూ చూడరు.

**మీ ఆలోచన చూపించండి.** బాగా ఆకట్టుకునే projects ప్రయాణం చెప్తాయి: సమస్య, చూసిన దారులు, లాభనష్టాలు, ఏది పనిచేసింది, ఏది పనిచేయలేదు, ఏం నేర్చుకున్నారు. వివరణ లేని మెరిసే project కంటే, ఆలోచించి రాసిన design notes ఉన్న కొంచెం గరుకు project చాలాసార్లు ఎక్కువ ఆకట్టుకుంటుంది.

**Code దాటి రాయండి.** "memory trade-offs for conversational agents", "comparing multi-agent coordination patterns" లాంటి blog posts మీరు స్పష్టంగా ఆలోచించి, చెప్పగలరని చూపిస్తాయి. Senior roles కి ఇది చాలా ముఖ్యం.

**విస్తారం, లోతు కలపండి.** సమానంగా ఉన్న AI engineering portfolio లో:

- **infrastructure** project (LLM systems ని deploy, scale చేయడం),
- **agent** project (జాగ్రత్తగా safety హద్దులు పెట్టిన, బాగా design చేసిన agent),
- **evaluation** project (AI quality కొలిచే tools),
- **exploration** project (memory, multi-agent coordination లాంటి ఒక కష్టమైన సమస్యలో లోతుగా).

**తాజాగా ఉంచండి.** AI వేగంగా మారుతుంది, 18 నెలల కిందటి పద్ధతులు పాతబడి ఉండొచ్చు. పాత projects update చేయండి, లేదా నిజాయితీగా రాయండి: "X మామూలుగా ఉన్నప్పుడు కట్టా, ఈరోజైతే Y వాడతా." మీరు గమనిస్తున్నారని, ఎదుగుతున్నారని అది చూపిస్తుంది.

**కథ చెప్పండి.** మీ projects ని ఒక స్పష్టమైన కథగా కలపండి. "AI systems కి reliability engineering" కావొచ్చు, "DevOps నుంచి AI తో నడిచే operations కి" కావొచ్చు, "enterprise AI కి safety, governance" కావొచ్చు. స్పష్టమైన కథ ఉంటే మీ portfolio గుర్తుండిపోతుంది.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ముఖ్యమైన ప్రశ్న | ముఖ్యమైన పద్ధతులు |
|---|---|---|
| **Design** | ఈ agent సరిగ్గా ఏం చేయాలి, ఏం చేయకూడదు? | లక్ష్యం హద్దు, tools జాబితా, human-in-the-loop, feedback loop |
| **Deployment** | Safe గా ఎలా release చేయాలి? | Environments తేడా, మనుషులు చూసే canary, versions ఉన్న prompts |
| **Scalability** | 100× users తో పనిచేస్తుందా? | అందరి state store, context చూసుకోవడం, ఒకేసారి tools, ఖర్చు లెక్కలు |
| **Reliability** | ప్రతిసారీ సరైన పని చేస్తుందా? | స్పష్టమైన గెలుపు rules, చిన్న స్పష్టమైన prompts, మళ్లీ మళ్లీ tests, graceful degradation |
| **Fault tolerance** | పని మధ్యలో ఒక భాగం విరిగితే? | Checkpoints, idempotency, circuit breakers, compensation |
| **Disaster recovery** | పెద్ద failures నుంచి ఎలా కోలుకోవాలి? | Model rollback, injection plan, memory backups |
| **High availability** | Dependencies పడిపోయినా లేచి ఉంటుందా? | Providers మధ్య failover, critical, enhancement tools |
| **Architecture review** | ఏమైనా వదిలేశామా? | Safety, failures, privacy, ఖర్చు, observability checklist |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **agent ని పనిచేయించడం సులువవుతోంది. ఆకట్టుకునే demos నుంచి production systems ని వేరుచేసేది వాటి చుట్టూ ఉన్న engineering discipline.** ఆ discipline మీకు ఉందని **నిరూపించేవి** capstone, portfolio.

తర్వాత **AIOps & AI-Assisted DevOps** లో ఇదే skills ని మన రోజువారీ పని వైపు తిప్పుదాం: alerts ని కలపడం, incidents విచారించడం, మార్పులు review చేయడం, AI తో safe గా.
