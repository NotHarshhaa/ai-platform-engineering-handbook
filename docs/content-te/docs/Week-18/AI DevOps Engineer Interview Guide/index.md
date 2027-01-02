---
title: "AI DevOps Engineer Interview Guide"
description: "AI DevOps Engineer interviews కి సిద్ధపడదాం: Linux, Kubernetes, GPUs, LLM operations, incidents, design, portfolio project."
weight: 174
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

**AI DevOps Engineer** AI systems ని నమ్మకంగా, secure గా, సరైన ఖర్చులో నడుస్తూ ఉండేలా చూస్తారు. మిగతా అన్నిటినీ ఇంకా బాగా నడపడానికి AI ని కూడా వాడతారు. ఇలాంటి పనికి ఇంకా వాడే పేర్లు: AI Platform Engineer, AI Infrastructure Engineer, LLMOps Engineer. ఈ పేర్లు ఒకదానిలో ఒకటి కలిసిపోతాయి, కాబట్టి job description చదవండి.

ఒక పోలిక: AI engineer **chef** అయితే, మీరు **వంటగది** నడుపుతారు: పనిచేసే stoves, సమయానికి వచ్చే సరుకులు, safety rules, gas అయిపోతే ఏం చేయాలో plan.

Interviewers మామూలుగా నాలుగు విషయాలు చూస్తారు:

| వాళ్లు తమని తాము అడిగేది | దేనితో test చేస్తారు? |
|---|---|
| పునాదులు గట్టిగా ఉన్నాయా? | Linux, networking, Kubernetes, CI/CD ప్రశ్నలు |
| AI లో **తేడా** ఏంటో అర్థమైందా? | GPUs, tokens, evals, నెమ్మదైన starts |
| చెడిపోయినప్పుడు ప్రశాంతంగా ఉండగలరా? | "Service ఆగిపోయింది. ఏం చేస్తారు?" |
| ప్రమాదం, ఖర్చు గురించి ఆలోచిస్తారా? | Design ప్రశ్నలు, trade-offs |

> **ఈ page ఎలా వాడాలి:** జవాబుని మూసి, మీ జవాబు గట్టిగా చెప్పి, తర్వాత పోల్చండి. Interview మామూలుగా English లోనే ఉంటుంది కాబట్టి ప్రశ్నలని English లోనే ఉంచాం. జవాబు ఇక్కడ అర్థం చేసుకుని, English లో చెప్పడం ప్రాక్టీస్ చేయండి. మామూలు GenAI విషయాలకి (transformers, RAG, agents), ఈ వారం చివరి page **Interview Preparation & Capstone** చూడండి.

---

## 1. Topic Map {#1-topic-map}

| విషయం | ఎక్కడ చదవాలి? |
|---|---|
| Linux, shell, networking | Week 1: Linux, Shell & Networking Fundamentals |
| Git, CI/CD, containers, Kubernetes, observability | Week 1 |
| Kubernetes troubleshooting, operators | Week 1: Kubernetes Troubleshooting & Operators |
| SLOs, on-call, incidents, postmortems | Week 1: Site Reliability & Incident Management |
| Model packaging, serving, ML కి CI/CD | Week 3 |
| Cloud, Terraform, Ansible, GitOps, internal platforms | Week 4 |
| Deployment strategies, security | Week 5 |
| LLM observability, guardrails, LLMOps, evals | Week 10 |
| AI gateway, AIOps, AI in CI/CD, DevOps assistants | Week 11 |
| AI security | Week 12 |
| GPUs, model serving, LLMs on Kubernetes, FinOps | Week 13 |

---

## 2. Foundations {#2-foundations}

**"A website returns 502. Walk me through it."**

502 అంటే proxy పనిచేస్తోంది, కానీ వెనక ఉన్న app నుంచి చెడ్డ జవాబు వచ్చింది. కాబట్టి DNS, network, TLS బహుశా బాగానే ఉన్నాయి. App నడుస్తోందా చూస్తాను, logs చదువుతాను, ఈమధ్య deployment ఏమైనా ఉందా చూస్తాను, port, health check సరిపోతున్నాయా చూస్తాను. ఒక release వల్ల అయితే, ముందు rollback చేసి, తర్వాత కారణం వెతుకుతాను.

**"What's the difference between 'connection refused' and 'connection timed out'?"**

Refused: machine దాకా చేరాను, కానీ ఆ port లో ఎవరూ వినట్లేదు. Timed out: అసలు జవాబే లేదు, తరచుగా firewall traffic ని పడేస్తోంది. తలుపు కొడితే "ఎవరూ లేరు" అనడం మొదటిది, ఎంత కొట్టినా చప్పుడే లేకపోవడం రెండోది.

**"A container exits with code 137. What happened?"**

దానికి SIGKILL (128 + 9) వచ్చింది, మామూలుగా మరీ ఎక్కువ memory వాడినందుకు. `kubectl describe pod` తో నిర్ధారిస్తాను, అది `OOMKilled` చూపిస్తుంది. తర్వాత limit మరీ తక్కువా, memory leak ఉందా అని నిర్ణయిస్తాను.

**"Liveness vs readiness probe?"**

Pod కి **traffic** రావాలా అని readiness నిర్ణయిస్తుంది. **Restart** చేయాలా అని liveness నిర్ణయిస్తుంది. Load అవ్వడానికి ఐదు నిమిషాలు పట్టే model కి **startup** probe కూడా కావాలి, లేకపోతే సిద్ధం కాకముందే liveness దాన్ని చంపేస్తూ ఉంటుంది.

**"A Pod is stuck in Pending. Why?"**

Scheduler దాన్ని ఎక్కడా పెట్టలేకపోతోంది. `kubectl describe pod` కారణం చెప్తుంది: CPU, memory, GPU సరిపోవట్లేదు; toleration లేని taint; దేనికీ సరిపోని node selector; లేదా attach అవ్వని disk.

**"All Pods are Running, but the Service doesn't answer. Where do you look?"**

ముందు endpoints చూస్తాను: `kubectl get endpointslices`. List ఖాళీగా ఉంటే, Service selector కి Pod labels కలవట్లేదు. Pods ఉన్నా ready కాకపోతే, readiness probe fail అవుతోంది. రెండూ బాగుంటే, `targetPort` ని app వింటున్న port తో పోల్చి, తర్వాత NetworkPolicies చూస్తాను.

**"What's an operator, and when would you write one?"**

ఒక custom resource, దాంతో పాటు నిజాన్ని దానికి తగ్గట్టు ఎప్పుడూ సరిచేసే program. Databases, certificates కి ఇప్పటికే ఉన్న operators వాడతాను. జనం ప్రతి వారం అవే steps ని సరైన వరుసలో, check చేస్తూ చేతితో చేస్తుంటేనే సొంతది రాస్తాను. Values మాత్రమే వేరైతే Helm చాలు.

**"Terraform or Ansible?"**

రెండూ, వేరే వేరే పనులకి. Terraform infrastructure తయారుచేసి, state లో గుర్తుపెట్టుకుంటుంది. Machines లోపల ఉన్నదాన్ని Ansible సెట్ చేస్తుంది. Cloud లో అయితే చాలాసార్లు image కట్టి, servers ని మార్చే బదులు కొత్తవి పెడతాను.

**"What's an error budget for?"**

అది వాదనని number గా మారుస్తుంది. Target 99.9% అయితే 0.1% fail అవ్వొచ్చు. Budget మిగిలి ఉన్నంతవరకు మామూలుగా release చేస్తాం. అయిపోతే, reliability పని ముందు. ఆ rule ని incident మధ్యలో కాదు, ప్రశాంతమైన రోజు ఒప్పుకుంటాం.

**"How do you manage secrets?"**

Git లో, images లో ఎప్పుడూ కాదు. Secrets manager లో ఉంచి, నడిచేటప్పుడు workloads కి ఇస్తాం. ఇంకా మంచిది, workload identity, OIDC తో, చాలాకాలం ఉండే secrets నే లేకుండా చేయడం.

---

## 3. What's Different About AI {#3-whats-different-about-ai}

**"How is running an LLM service different from a normal web service?"**

| | Web service | LLM service |
|---|---|---|
| **Request సమయం** | Milliseconds | Seconds, పొడవు మీద ఆధారపడుతుంది |
| **Scale చేసే గుర్తు** | CPU | Queue పొడవు, లేదా నడుస్తున్న requests |
| **Start-up** | Seconds | నిమిషాలు: పెద్ద files GPU memory లోకి ఎక్కాలి |
| **ఖర్చు** | ఒక్కో request కి చిన్నది | ఒక్కో request కి గమనించేంత |
| **"పనిచేస్తోంది" అంటే** | Errors లేవు | Errors లేవు, **అలాగే** మంచి జవాబులు |

**"How do you put prompt changes through CI/CD?"**

Prompts కి code లాగే versions ఉంటాయి. Pull request, golden dataset మీద evaluation నడుపుతుంది, quality పెట్టుకున్న హద్దు కంటే తగ్గితే pipeline fail అవుతుంది. తర్వాత quality, ఖర్చు, వేగం చూస్తూ canary release, తొందరగా వెనక్కి వెళ్లే దారితో.

**"How would you deploy a new model version safely?"**

ముందు offline evals. తర్వాత వీలైతే shadow traffic, కొన్ని శాతం canary. Errors మాత్రమే కాదు, quality గుర్తులు పోల్చుతాను. పాత version ని సిద్ధంగా నడుస్తూ ఉంచుతాను, అప్పుడు వెనక్కి వెళ్లడానికి పది నిమిషాల model load కాకుండా seconds చాలు.

**"What would you monitor for an LLM application?"**

నాలుగు గుంపులు: **వేగం** (time to first token, మొత్తం సమయం), **ఖర్చు** (ఒక్కో request కి, team కి tokens), **reliability** (errors, rate limits, fallbacks), **quality** (sample evals, user feedback). అలాగే ప్రతి request కి ఒక trace.

**"The provider starts returning 429s. What now?"**

అది rate limit. వెంటనే: jitter తో ఆగి ఆగి ప్రయత్నించాలి, fallback model వాడాలి. తర్వాత ఎందుకో కనుక్కోవాలి. ఒక team అంతా వాడేస్తోందా? Prompts పొడవు పెరిగాయా? చాలాకాలానికి: gateway లో ఒక్కో team కి limits, caching, చిన్న prompts, ఎక్కువ quota.

---

## 4. GPUs & Serving {#4-gpus--serving}

**"Why does GPU memory matter so much?"**

మొత్తం model అందులో పట్టాలి. 16 bits లో 7-billion-parameter model కి, weights కే సుమారు 14 GB కావాలి. నడుస్తున్న conversations కి **KV cache** దానికి అదనం, context పొడవు, users సంఖ్యతో అది పెరుగుతుంది.

```python
def weights_gb(billion_parameters, bits):
    return billion_parameters * bits / 8

print(weights_gb(7, 16))    # 14.0
print(weights_gb(70, 16))   # 140.0
print(weights_gb(70, 4))    # 35.0
```

**"What does vLLM do that a simple server doesn't?"**

**Continuous batching**: మొత్తం గుంపు అయ్యేదాకా ఆగకుండా, ఒకటి అయిపోగానే కొత్త request చేరుతుంది. అలాగే **PagedAttention**, KV cache ని చిన్న blocks లో దాస్తుంది, memory చాలా తక్కువ వృథా అవుతుంది. ఫలితం, అదే GPU నుంచి చాలా ఎక్కువ requests. Hotel లో ఒక table ఖాళీ అవ్వగానే తర్వాతవాళ్లని కూర్చోబెట్టినట్టు.

**"GPU utilization is 100%, but throughput is low. Why?"**

ఆ number ఏదో నడుస్తోందని మాత్రమే చెప్తుంది. Batch size, power వాడకం, CPU గానీ data loading గానీ అడ్డంకా, KV cache వాడకం చూస్తాను. LLMs కి tokens per second తో కొలుస్తాను.

**"MIG or time-slicing?"**

MIG, GPU ని hardware లోనే, విడి memory తో విడదీస్తుంది, కాబట్టి production కి, కొన్ని teams కి సరిపోతుంది. Time-slicing వంతులవారీగా నడుపుతుంది, memory రక్షణ లేదు, కాబట్టి notebooks కి పర్వాలేదు.

**"How do you update a model server without cutting off anyone's answer?"**

ముందు కొత్త copy మొదలుపెడతాను (`maxSurge: 1`, `maxUnavailable: 0`), దానికి కొన్ని నిమిషాలు ఖాళీ GPU కావాలి. తర్వాత పాతదాన్ని ప్రశాంతంగా ఆపుతాను: చిన్న `preStop` ఆగడం, engine లో shutdown timeout, రెండూ కలిపిన దానికంటే పొడవైన grace period. SIGTERM నిజంగా engine కి చేరుతోందో చూస్తాను, మధ్యలో shell ఉంటే అది మింగేస్తుంది.

**"How do you scale GPU workloads?"**

CPU కాదు, queue పొడవు లేదా నడుస్తున్న requests బట్టి. Start అవ్వడం నెమ్మది కాబట్టి కనీసం కొన్ని servers సిద్ధంగా ఉంచుతాను, ఖర్చు కోసం గట్టి గరిష్ట హద్దు పెడతాను, batch పనిని Kueue లాంటి queue లో పెడతాను.

---

## 5. Scenario Questions {#5-scenario-questions}

ప్రతిసారీ అదే తీరు వాడండి: **నష్టం ఆపండి → వివరాలు సేకరించండి → కారణం కనుక్కోండి → మళ్లీ రాకుండా చేయండి**.

**"Latency of our AI assistant doubled this morning."**

1. *నష్టం ఆపండి:* అందరికీనా, ఒక గుంపుకేనా? ఏమైనా deploy చేశామా? చేసి ఉంటే, rollback.
2. *వివరాలు:* ఒక trace తెరవండి. ఏ step నెమ్మదైంది: search, tools, queue లో ఎదురుచూడటం, model?
3. *కారణం, ఉదా.:* ఒక మార్పు వల్ల ఐదు బదులు పది documents వెళ్లి, prompts పొడవు రెట్టింపు అయింది.
4. *మళ్లీ రాకుండా:* ఒక్కో request tokens మీద alert, CI లో token limit check.

**"The monthly LLM bill tripled."**

Gateway data తో team, feature, model బట్టి విడదీయండి. **ఎక్కువ వాడకమా**, **ఎక్కువ వృథానా** అని చూడటానికి, ఒక్కో request కి tokens ని requests సంఖ్యతో పోల్చండి. మామూలు కారణాలు: హద్దు లేని agent loop, రెట్లుగా పెరిగే retries, నడుస్తూ వదిలేసిన test, పెద్ద model కి మారడం. తర్వాత budgets, alerts, step limits పెట్టండి.

**"Dashboards are green, but users say the answers are bad."**

Monitoring system ని చూస్తోంది, quality ని కాదు. చెడ్డ feedback ఉన్న ఈమధ్య traces చదువుతాను, ఎప్పుడు మొదలైందో తేదీ వెతుకుతాను, prompt, model, index versions పోల్చుతాను. ఖాళీ search result, చప్పుడు లేని మామూలు కారణం. తర్వాత sample evals, వాటి మీద alert చేరుస్తాను.

**"A training job fails after 9 hours."**

ఒకే node లోనా? XID errors, నెమ్మదైన workers చూడండి. Job ని ఆ node నుంచి మార్చి, చివరి checkpoint నుంచి కొనసాగించండి. Checkpoints లేకపోతే, ముందు సరిచేయాల్సింది అదే.

**"Checkout is down, and six people have joined the call. What do you do?"**

"ఇది నేను నడిపిస్తున్నా" అని చెప్పి, పాత్రలు పంచుతాను: ఒకరు problem వెతుకుతారు, ఒకరు customers కి రాస్తారు, ఒకరు notes రాస్తారు. తర్వాత ఏం మారిందో అడిగి, ముందు నొప్పి ఆపుతాను, మామూలుగా rollback తో. కొత్తది ఏమీ లేకపోయినా ప్రతి 30 నిమిషాలకి update పంపుతాం. తర్వాత blameless postmortem రాస్తాం, ఒక్కో పనికి పేరు, తేదీ తో.

**"Someone committed an API key."**

**ముందు దాన్ని రద్దు చేయండి.** Commit delete చేస్తే చాలదు, key ని ఇప్పటికే ఎవరైనా copy చేసి ఉండొచ్చు. దాని usage logs చూడండి, కొత్తది తయారుచేయండి, తర్వాత commits ముందు, CI లో secret scanning చేర్చండి. ఇంటి తాళం పోతే ముందు తాళం మార్చినట్టు.

---

## 6. Design Questions {#6-design-questions}

**"Design a platform where ten teams can use LLMs safely."**

```text
apps ──► AI gateway (identity · budgets · routing · fallback · logs)
              ├──► provider APIs
              └──► self-hosted models (vLLM on Kubernetes, GPU nodes)
delivery:    Git ──► CI (tests + evals) ──► GitOps ──► canary
operations:  traces · cost per team · quality · on-call runbooks
```

**ముందు** ఏం కడతారో చెప్పండి: gateway, ఎందుకంటే keys, ఖర్చు మీద అదుపు ఇస్తుంది. Numbers ఒప్పుకుంటేనే self-hosting చేర్చండి. పూర్తి పద్ధతి, size లెక్కలతో, ఈ వారం మొదటి page లో ఉంది.

**"Design CI/CD for a RAG application."**

Release చేయాల్సినవి **మూడు**: code, prompts, **index**. Code కి మామూలు tests. Prompts కి evals. కొత్త index ని పాతదాని పక్కనే కట్టి, search ప్రశ్నలతో test చేసి, alias ద్వారా మారుస్తారు, కాబట్టి వెనక్కి వెళ్లడం వెంటనే అయిపోతుంది.

**"How would you use AI to help the on-call team?"**

ముందు చదివే access మాత్రమే: alerts ని కలపడం, ఈమధ్య మార్పులు సేకరించడం, ఆధారంతో కారణం సూచించడం. పాత incidents మీద test చేయడం. తర్వాత, అనుమతి తీసుకున్నాక, వెనక్కి తీసుకోగల కొన్ని పనులు. Limits prompt లో కాదు, code లో, permissions లో ఉంటాయి (Week 11).

**"How would you add AI to a CI/CD pipeline without creating a new risk?"**

నిర్ణయం మామూలు code ది, వివరించడం AI ది. Fail అయిన builds ని వివరించడంతో మొదలుపెడతాను, ఎందుకంటే అది దేన్నీ పాడుచేయలేదు. ముందు logs నుంచి secrets తీసేస్తాను. Pull request code నడిపే job కి model key కనిపించదు, key ఉన్న job ఆ code ని నడపదు. AI comments రాస్తుంది, approve చేసేది మనిషి. Terraform లో databases delete అవ్వడాన్ని AI లేని చిన్న script ఆపుతుంది.

**"What may a DevOps assistant do in your cluster?"**

చదవడం, అంతే. Secrets చూడలేని సొంత ServiceAccount ఇస్తాను, దాన్ని `kubectl auth can-i` తో నిరూపిస్తాను. బాగుచేయాలంటే request రాస్తుంది. వేరే మనిషి పది నిమిషాల్లోపు, సరిగ్గా ఆ arguments కే approve చేస్తారు, విడిగా ఉన్న చిన్న program ఆ పని చేస్తుంది.

---

## 7. Practical Tests {#7-practical-tests}

ఏదైనా **చేసి చూపించమని** అడగొచ్చు. ఇవి హాయిగా వచ్చేదాకా ప్రాక్టీస్ చేయండి:

- [ ] Python API కి Dockerfile రాయండి: చిన్నది, root గా నడవనిది, dependencies cache అయ్యేది
- [ ] చెడిపోయిన Kubernetes manifest సరిచేయండి (తప్పు label, port, probe)
- [ ] Private storage bucket కి Terraform module రాయండి
- [ ] రెండోసారి run చేస్తే `changed=0` చూపించే Ansible playbook రాయండి
- [ ] Log లో ఎక్కువగా వచ్చే errors కనుక్కునే bash, Python script రాయండి
- [ ] GitHub Actions workflow కి evaluation step చేర్చండి
- [ ] Grafana dashboard చదివి, ఏం తప్పో చెప్పండి

**ఆలోచిస్తూ బయటికి చెప్పండి.** చివరి జవాబు పూర్తి కాకపోయినా, స్పష్టమైన ఆలోచనకి interviewers marks ఇస్తారు. Maths exam లో steps కి marks ఇచ్చినట్టు.

---

## 8. A Portfolio Project {#8-a-portfolio-project}

పది tutorials కంటే ఒక పూర్తి project మంచిది. **"చిన్న LLM platform":**

1. Container లో, ప్రశ్నలకి జవాబు చెప్పే API
2. Terraform లో infrastructure, GitOps తో deploy
3. Tests, security scan, **evaluation gate** ఉన్న CI
4. Budget, fallback model ఉన్న gateway
5. Dashboard: వేగం, ఖర్చు, errors, quality
6. **రాసిన incident report.** కావాలని చెడగొట్టి, ఏం జరిగిందో వివరించండి

`kind`, చిన్న model తో laptop మీదే నడుస్తుంది, కాబట్టి ఖరీదైన GPU అక్కర్లేదు. జనానికి గుర్తుండిపోయేది ఆరోదే, ఎందుకంటే దాదాపు ఎవరూ చేయరు.

---

## 9. Your Four-Week Plan {#9-your-four-week-plan}

| వారం | దృష్టి | ఎలా నిరూపించాలి? |
|---|---|---|
| **1** | Linux, networking, Kubernetes troubleshooting | Local cluster లో ఐదు విషయాలు చెడగొట్టి, సరిచేయడం |
| **2** | CI/CD, Terraform, GitOps, pipeline లో evals | Quality తగ్గినందుకు fail అయ్యే pull request |
| **3** | GPUs, serving, gateways, ఖర్చు | మీ size లెక్కని ఒక page లో వివరించడం |
| **4** | Scenarios, design, గట్టిగా చెప్తూ | మూడు mock interviews, పూర్తయిన README |

**మీరు వాళ్లని అడగాల్సిన మంచి ప్రశ్నలు:**

- How does a prompt or model change reach production today?
- How do you find out that quality has dropped?
- Who's on call for AI features, and what was the last incident?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ఏం చూపించాలి? |
|---|---|
| **పునాదులు** | Request దారిని పట్టుకుని వెళ్తారు, ఊహించరు |
| **AI తేడాలు** | నెమ్మదైన starts, token ఖర్చులు, గుర్తుగా quality |
| **GPUs** | Memory లెక్క, batching, పంచుకోవడం |
| **Incidents** | ముందు నష్టం ఆపండి, తర్వాత కారణం కనుక్కోండి |
| **Design** | చిన్నగా మొదలు, వెనక్కి వెళ్లే దారి, budget తో |
| **నిరూపణ** | ఒక project, ఒక failure, దాని నుంచి నేర్చుకున్నదితో |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ప్రతి tool తెలుసని companies AI DevOps engineers ని తీసుకోవు. Systems నడుస్తూ, safe గా, భరించగల ఖర్చులో ఉండేలా చూస్తారని తీసుకుంటాయి.**

తర్వాత **ML & MLOps Engineer Interview Guide** లో, machine learning models కట్టి, నడిపేవాళ్ల కోసం ఇదే చేద్దాం.
