---
title: "Enterprise AI Agents & Multi-Agent Systems"
description: "Company లో నిజమైన పని చేసే agents: DevOps, SRE, security, coding, incident agents, multi-agent teams, workflow orchestration, మనిషి అనుమతులు."
weight: 100
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 8 లో AI agent అంటే ఏంటో చూశాం: ఒక loop లో ఆలోచించి, tools తో పని చేసి, result చూసి, తర్వాత ఏం చేయాలో నిర్ణయించే model. Week 9 లో agents కి memory, tools ఇచ్చాం. Week 10 లో వాటిని గమనించడం, కాపాడటం, safe గా release చేయడం నేర్చుకున్నాం.

ఈ వారం ఇంకా పెద్ద ప్రశ్న: **ఒక company లోపల agents నిజమైన పని చేయాలంటే ఏం కావాలి?**

ఉత్తుత్తి meeting book చేసే demo agent సులువు. రాత్రి 3 గంటలకి production database ని restart చేసే agent పూర్తిగా వేరే సంగతి. Company లో తప్పులకి డబ్బు పోతుంది, security చాలా ముఖ్యం, ప్రతి పనినీ తర్వాత auditor కి వివరించాల్సి రావొచ్చు.

ఇలా ఆలోచించండి. **సింపుల్ AI assistant చాలా తెలివైన పుస్తకం లాంటిది**: అడుగుతారు, చెప్తుంది, ఆగిపోతుంది. **Enterprise agent కొత్తగా చేరిన ఉద్యోగి లాంటిది**: ఒక job title, కొన్ని తాళాలు (permissions), ప్రమాదమైన నిర్ణయాలకి ఒప్పుకునే manager, చేసిన ప్రతిదానికీ రికార్డు. ఈ page లో ఆ "ఉద్యోగి" ని ఎలా design చేయాలి, engineering teams లో agents చేసే వేరు వేరు పనులు, చాలా agents ఒక team లా ఎలా కలిసి పనిచేస్తాయి అని చూద్దాం.

---

## 1. Enterprise Agent Design {#1-enterprise-agent-design}

> **ఒక్క మాటలో:** Company agent కి మంచి tools, memory, code తో పెట్టిన హద్దులు, logs కావాలి. ఇప్పటికే ఉన్న rules కి సరిపోవాలి.

ఒకసారి గుర్తుచేసుకుందాం, agent ఒక loop లో పనిచేస్తుంది: **ఆలోచించు, చేయి, చూడు, మళ్లీ ఆలోచించు**, పని అయిపోయేదాకా, లేదా చేయలేనని తేల్చుకునేదాకా. Enterprise agents కూడా అదే loop వాడతాయి. దీన్ని తరచుగా **sense → plan → act → evaluate** అంటారు:

| Step | Agent ఏం చేస్తుంది? | ఉదాహరణ (disk నిండిపోయిన alert) |
|---|---|---|
| **Sense** | Data, logs, system పరిస్థితి చదువుతుంది | Alert చదివి, server లో disk వాడకం చూస్తుంది |
| **Plan** | ఏం చేయాలి, ఏ వరుసలో అని నిర్ణయిస్తుంది | "పెద్ద folders వెతుకు, పాత logs delete చేయొచ్చా చూడు" |
| **Act** | నిజమైన systems మీద పనులు నడుపుతుంది | 7 రోజుల కంటే పాత log files ని compress చేస్తుంది |
| **Evaluate** | పనిచేసిందా అని చూస్తుంది | Disk వాడకం 95% నుంచి 60% కి తగ్గింది, పని అయిపోయింది |

Company లో ఈ loop ని సరిగ్గా చేయడం కష్టం. ఎందుకంటే company systems ఒకదానికొకటి కలిసి ఉంటాయి, ఒక తప్పు step ప్రభావం చాలా దూరం వెళ్లొచ్చు. ఐదు design విషయాలు అన్నిటికంటే ముఖ్యం.

**Tool design** అతి ముఖ్యమైన భాగం. Agent ప్రపంచాన్ని తాకేది tools తోనే: పిలిచే APIs, అడిగే databases, నడిపే commands (tool calling Week 9 లో చూశారు). Agent సరిగ్గా ఆలోచించినా, చెడ్డగా design చేసిన tool తప్పులు చేయిస్తుంది. మంచి enterprise tools:

- **ఒక్క పని స్పష్టంగా చేస్తాయి.** `run_any_shell_command(cmd)` కంటే `restart_service(name)` మంచిది.
- **లోపలే guardrails ఉంటాయి.** ప్రమాదమైన inputs ని tool తనే కాదంటుంది, ఉదా. production database delete చేయనని.
- **స్పష్టమైన, structured results ఇస్తాయి.** ఏం జరిగిందో agent కి అర్థం కావాలి, `{"status": "restarted", "uptime_seconds": 4}` లాగా.
- **Safe గా, గట్టిగా fail అవుతాయి.** అయినట్టు నిశ్శబ్దంగా నటించకుండా "fail అయ్యాను, కారణం ఇదీ" అని చెప్పాలి.

పొడవైన పనులని agent ఎలా గుర్తుంచుకుంటుందో **memory architecture** నిర్ణయిస్తుంది. ఈ రకాలు Week 9 లో చూశారు:

- **Working memory**: ఇప్పటి మాటలు, ఇప్పుడే వచ్చిన results.
- **Episodic memory**: ముందు runs లో ఏం చేసింది ("పోయిన మంగళవారం ఇదే alert కి కారణం log rotation bug").
- **Semantic memory**: తన పరిసరాల గురించి facts ("payments service, orders database మీద ఆధారపడుతుంది").
- **Procedural memory**: మామూలు పనులకి దాచి ఉంచిన ఒక్కో step పద్ధతులు.

మంచి memory వల్లే agent seconds కాదు, గంటలు, రోజులు పట్టే పనులు చూసుకోగలదు.

**నమ్మకం, safety హద్దులు** production agent ని, ప్రయోగాల బొమ్మ నుంచి వేరుచేస్తాయి. Enterprise agent కి కావాల్సినవి:

- ఏం చేయొచ్చో స్పష్టంగా రాసిన జాబితా (దాని **operating envelope**),
- వెనక్కి తీసుకోలేని ఏ పని ముందైనా మనిషి ఒప్పుకోవడం,
- ఏం చేసింది, ఎందుకు చేసింది అని పూర్తి audit log,
- తన పరిధి దాటిన పరిస్థితిలో safe గా ఆగే దారి.

అసలు విషయం, ఈ హద్దులని **system అమలు చేయాలి**, జరుగుతాయని ఆశపడటం కాదు. Delete చేయకూడదని agent "నిర్ణయిస్తుంది" అని నమ్ముకోరు. అసలు చేయలేకుండా చూస్తారు.

**Determinism, reproducibility** కూడా ముఖ్యం, ఎందుకంటే AI models రెండుసార్లు ఎప్పుడూ ఒకే జవాబు ఇవ్వవు. ఏం తప్పైందో చూడటానికి "మళ్లీ నడుపుదాం" అంటే కుదరదు. అందుకే agent తన **మొత్తం ఆలోచనని** log చేయాలి: ఏం చేసింది, ఎందుకు, ఏ సమాచారం వాడింది, ఇంకా ఏ దారులు చూసింది. Banking, healthcare లాంటి కట్టడి ఉన్న industries లో, తన నిర్ణయాలు వివరించలేని agent ని అసలు వాడలేరు.

**Company లో సరిపోవడం** చివరి ముక్క. Enterprise agent ఉన్న identity system తోనే login అవ్వాలి, ఉన్న access rules పాటించాలి, ఉన్న monitoring tools కి alerts పంపాలి, ఉన్న change-approval పద్ధతి అనుసరించాలి. అన్నిటికీ root access ఉండి, ఏ అనుమతీ అడగని agent ఎంత తెలివైనదైనా పనికిరాదు.

---

## 2. DevOps Agents {#2-devops-agents}

> **ఒక్క మాటలో:** DevOps agents ఏదైనా చదవొచ్చు, వివరించొచ్చు. Production ని మార్చే ముందు మాత్రం అడగాలి.

Code ని build చేయించి, deploy చేయించి, నమ్మకంగా నడిపించే పని DevOps. చాలావరకు మళ్లీ మళ్లీ అదే pattern: build logs చదవడం, infrastructure చూడటం, config files మార్చడం, pipelines మొదలుపెట్టడం, అన్నీ సరిగ్గా లేచాయా చూడటం. అందుకే agents కి DevOps సహజమైన చోటు.

**DevOps agent** ఈ మళ్లీ మళ్లీ వచ్చే పనిని తీసుకుంటుంది, పూర్తిగా తనే, లేదా ముఖ్యమైన steps కి మనిషి ఒప్పుకుంటూ.

**CI/CD pipeline సాయం.** (CI/CD అంటే continuous integration, continuous delivery: code ని build, test, deploy చేసే automatic pipeline, Week 1 లో చూశారు.) Build fail అయితే engineer మామూలుగా వందల log lines చూసి కారణం వెతుకుతారు. Agent అదే log చదివి, pattern గుర్తించి, సరిచేస్తుంది లేదా వివరిస్తుంది:

```text
Build #482 failed.
Cause: test_payment_refund timed out after 30s.
Pattern: the same test timed out in 3 of the last 5 builds,
always when the staging database was under load.
Suggestion: this looks like a flaky test, not a code bug.
```

Junior engineer కి 30 నిమిషాలు పట్టేది చాలాసార్లు ఒక నిమిషం లోపు అయిపోతుంది.

**Deployment ఆరోగ్యం చూడటం.** Agent deployments ని ఎప్పుడూ చూస్తూ, success శాతం తగ్గితే గమనిస్తుంది, "auth service ని తాకే deploys రెండు రెట్లు ఎక్కువ fail అవుతున్నాయి" లాంటి patterns పట్టుకుంటుంది. నిజంగా ఏదైనా పాడవ్వకముందే గుర్తులు వెతుకుతుంది.

**Infrastructure configuration సాయం.** Terraform, Kubernetes YAML, Helm charts (Weeks 1, 4) అన్నిటికీ సరైన patterns, అందరూ చేసే తప్పులు ఉంటాయి. Config ని apply చేసే ముందు agent చూసి, సమస్యలు పట్టుకుని, fixes చెప్పొచ్చు. *ఏం* కట్టాలో engineer నిర్ణయిస్తారు. చిన్న చిన్న వివరాల్లో agent సాయపడుతుంది.

**On-call సాయం** బహుశా అతి విలువైన వాడకం. రాత్రి 3 గంటలకి alert వస్తే, నిద్రమత్తులో ఉన్న engineer కష్టమైన పరిస్థితిని తొందరగా అర్థం చేసుకోవాలి. ఏ services దెబ్బతిన్నాయో, ఇటీవల ఏ deploys జరిగాయో, resources వాడకం, ఇలాంటి పాత incidents అన్నీ ముందే చూసిన agent ఉంటే, "ఏమీ తెలియకుండా మొదలుపెట్టడం" కాస్తా "ఇప్పటిదాకా నాకు తెలిసింది ఇదీ, తర్వాత ఎటు చూద్దాం?" గా మారుతుంది.

**DevOps agents కి బంగారు rule, human-in-the-loop policy.** పనులని రెండు గుంపులు చేయండి:

| పని రకం | ఉదాహరణలు | Policy |
|---|---|---|
| **Read-only** | Logs చదవడం, queries నడపడం, status చూడటం | Agent తనంతట తనే చేయొచ్చు |
| **Write** | Deploy చేయడం, infrastructure మార్చడం, services restart | మనిషి అనుమతి కావాలి, ముందే ఒప్పుకున్న చిన్న జాబితాలో ఉంటే తప్ప (ఉదా. "cache service restart ఎప్పుడైనా OK") |

దీనివల్ల agent పనికొస్తుంది, production మీద హద్దు లేని అధికారం ఉండదు.

---

## 3. SRE Agents {#3-sre-agents}

> **ఒక్క మాటలో:** SRE agents alerts ని సర్దుతాయి, runbooks పాటిస్తాయి, నిజంగా ఏం పాడైందో కనుక్కోవడానికి సాయం చేస్తాయి.

Site Reliability Engineering (SRE) అంటే పెద్ద systems ని నమ్మకంగా, అందుబాటులో, fast గా ఉంచడం. ఏదైనా జరిగాక స్పందించే **reactive** పని, తర్వాతది రాకుండా చూసే **proactive** పని రెండూ ఉంటాయి. Agents రెండిటిలో సాయపడతాయి.

**SRE agent** కి observability data (metrics, logs, traces, alerts, Week 1 లో చూశారు) అందుబాటులో ఉంటుంది, దాన్ని ఎలా అర్థం చేసుకోవాలో తెలుసు. నాలుగు ప్రశ్నలకి జవాబు వెతకడంలో సాయపడటం దాని పని: *ఏదైనా తప్పు ఉందా? సరిగ్గా ఏంటి? ఎందుకు? ఏం చేయాలి?*

**తెలివైన alerting.** నిజమైన systems లెక్కలేనన్ని alerts పంపుతాయి. చాలావి అంత ముఖ్యం కాదు, ఒకటే రెండుసార్లు, లేదా వివరం లేకుండా. SRE agent నిజమైన సమస్యలని చప్పుడు నుంచి వేరుచేసి, సంబంధం ఉన్నవి కలిపి, మిగతావాటిని నిజమైన ప్రభావం బట్టి వరుస పెడుతుంది. లక్ష్యం: మనిషిని నిద్రలేపితే, లేవడానికి తగిన కారణం, పనికొచ్చే వివరాలు ఉండాలి.

**Runbook automation.** Runbook అంటే మామూలు పరిస్థితికి రాసిన పద్ధతి: "ఈ alert వస్తే X చూడు, తర్వాత Y చేయి." SRE agent దాన్ని చదవడమే కాదు, నిజమైన systems మీద **నడుపుతుంది**. ఇంకా తెలివైన agent, పరిస్థితి ఏ runbook కీ సరిపోకపోతే గమనించి మనిషికి అప్పగిస్తుంది.

**Incident correlation.** ఒకేసారి చాలా alerts వస్తే, కొన్ని **కారణం**, ఎక్కువ **లక్షణాలు**. Database పడిపోతే దాన్ని వాడే ప్రతి service fail అవ్వడం మొదలవుతుంది, ఒకేసారి 30 alerts కనిపించొచ్చు. వీధి transformer పోతే ప్రతి ఇంటి నుంచీ "current లేదు" అని call వచ్చినట్టు. అనుభవం ఉన్న engineer కి అసలైనది database alert అని తెలుసు. **Dependency map** (ఏ service దేని మీద ఆధారపడుతుంది) తెలిసిన agent కూడా అదే చేయగలదు: అసలు కారణం చూపించి, మిగతావి నిశ్శబ్దం చేయడం.

**SLO, burn-rate monitoring.** SLO (Service Level Objective) అంటే నమ్మకానికి లక్ష్యం, "99.9% requests success అవ్వాలి" లాంటిది. ఆ లక్ష్యం ఇంకా ఒప్పుకునే కొంచెం failure ని **error budget** అంటారు. దాన్ని ఎంత వేగంగా ఖర్చు చేస్తున్నారో **burn rate**.

ఉదాహరణ చూద్దాం. 30 రోజులకి 99.9% లక్ష్యం అంటే నెలకి దాదాపు 43 నిమిషాల failure ఒప్పుకోవచ్చు. 5 వ రోజుకే 30 నిమిషాలు వాడేస్తే burn rate మరీ ఎక్కువ, నెల అయిపోకముందే అయిపోతుంది. నెల మొదటి వారంలోనే జీతం మొత్తం ఖర్చు చేసినట్టు. Agent ప్రతి service burn rate చూస్తూ, ముందే హెచ్చరించి, ఏ failures budget తింటున్నాయో చూపించి, ఎప్పుడు అయిపోతుందో చెప్పగలదు.

**Incident తర్వాత రాసేవి.** Incident అయ్యాక ఎవరో post-mortem రాస్తారు: ఏం జరిగింది, ప్రభావం, కారణం, దేనితో సరైంది, ఏం మార్చాలి. అంటే alerts వరుస, deploy రికార్డులు, chat logs, graphs అన్నీ పోగేయాలి. Agent అన్నీ సేకరించి, టైమ్ వరుసలో పెట్టి, draft రాయగలదు. తర్వాత మనిషి చూసి మెరుగుపరుస్తారు. ఖాళీ page కంటే, వివరాలతో నిండిన draft నుంచి మొదలుపెట్టడం చాలా fast.

---

## 4. Security Agents {#4-security-agents}

> **ఒక్క మాటలో:** Security agents లక్షల events చూసి, ముఖ్యమైన కొన్నిటిని మాత్రమే మనిషికి ఇస్తాయి.

Security పని అంటే లక్షల events లో అరుదైన, ముఖ్యమైన గుర్తులు వెతకడం, agents కి బాగా సరిపోతుంది. కానీ రెండు వైపులా తప్పులు ఖరీదు. దొంగ alarms ఎక్కువైతే security team అలసిపోతుంది, నిజమైన ప్రమాదం వదిలేస్తే company కి దెబ్బ.

**Security agent** security data (firewall logs, login records, endpoint alerts, network traffic, cloud API పనులు) చదివి, attacks, policy తప్పడం, బలహీనతల గుర్తులు వెతుకుతుంది.

**Threat detection, triage.** Security operations center (SOC) కి రోజుకి లక్షల events రావొచ్చు, దాదాపు అన్నీ హాని లేనివే. మనుషులు చిన్న భాగమే చూడగలరు. Agent అన్నీ చూసి, వేరు వేరు చోట్ల గుర్తులని కలిపి, మనిషి చూడాల్సినవి మాత్రం పంపుతుంది. చివరి నిర్ణయం analyst దే. Agent తీర్చేది **సంఖ్య** సమస్య.

**Vulnerability management.** ప్రతి company లో తెలిసిన security లోపాలు ఉన్న software కొంత నడుస్తూనే ఉంటుంది. నిజంగా ఏవి ముఖ్యమో తెలియడమే కష్టం. కొత్తగా ప్రకటించిన vulnerabilities ని company software జాబితాతో agent పోల్చి, పనికొచ్చే ప్రశ్నలు అడుగుతుంది: *ఈ service internet కి తెరిచి ఉందా? ముఖ్యమైన systems ని చేరగలదా?* తర్వాత నిజమైన ప్రమాదం బట్టి వరుస పెడుతుంది.

**Identity, access లో తేడాలు పట్టుకోవడం.** Attackers లోపలికి వచ్చే అతి మామూలు దారుల్లో ఒకటి దొంగిలించిన passwords. మామూలు users కి అలవాట్లు ఉంటాయి: దాదాపు అదే login సమయం, అదే చోటు, అవే systems. ఒక account హఠాత్తుగా ఉదయం 4 గంటలకి కొత్త దేశం నుంచి login అయి 50 GB data download చేస్తే అది హెచ్చరిక. Trip లో ఉన్న, కొత్త project మొదలుపెట్టిన ఉద్యోగి లాంటి మామూలు మార్పులని నిజమైన attacks నుంచి వేరుచేయడమే కష్టం.

**Policy compliance checking** తక్కువ ప్రమాదం, చాలా ఉపయోగం. "ఏ storage bucket కూడా public కాకూడదు", "ప్రతి service account కి తక్కువ permissions ఉండాలి" లాంటి rules ఇస్తే, agent cloud settings ని ఎప్పుడూ చూస్తూ, తప్పినవి పట్టుకుని, tickets పెడుతుంది లేదా సింపుల్ fixes చేస్తుంది. అప్పుడప్పుడు చేత్తో చేసే audit బదులు ఎప్పుడూ ఆగని check.

**Incident response ని నడిపించడం.** Security incident కి వేగంగా, కలిసికట్టుగా పని కావాలి: దెబ్బతిన్న machines ని విడదీయడం, దొంగిలించిన credentials రద్దు చేయడం, ఆధారాలు దాచడం, సరైనవాళ్లకి చెప్పడం. Agent safe automatic steps (logs తీయడం, network భాగం విడదీయడం) చేస్తూ, **అదే సమయంలో** ఆలోచించి తీసుకోవాల్సిన నిర్ణయాలకి మనుషులకి దారులు చూపించగలదు.

Security agents కి చాలా ముఖ్యమైన systems అందుబాటులో ఉంటాయి కాబట్టి, **least privilege** (నిజంగా కావాల్సిన అందుబాటు మాత్రమే) ఇక్కడ అన్నిచోట్ల కంటే ముఖ్యం. ప్రతి పనినీ log చేయాలి, తర్వాత ఆ logs ఆధారాలుగా కావాల్సి రావొచ్చు.

---

## 5. Platform Engineering Agents {#5-platform-engineering-agents}

> **ఒక్క మాటలో:** Platform agent అంటే developers కి ఎప్పుడూ ఓపిగ్గా ఉండే help desk.

Week 4 లో Internal Developer Platforms (IDPs) నేర్చుకున్నాం: developers అన్నీ మళ్లీ కనిపెట్టకుండా build, deploy, run చేయడానికి అందరూ వాడే tools. Platform engineers ఎప్పుడూ ఒక పని నుంచి ఇంకోదానికి మారుతూ ఉంటారు: ఒక team కి infrastructure, ఇంకో team కి config review, మూడో team కి pipeline fix. దీనిలో చాలా భాగం agent చూసుకోగల patterns.

**Platform engineering agent** developers కి, platform కి మధ్య స్నేహంగా ఉండే reception లా పనిచేస్తుంది. మామూలు requests చూసుకుంటుంది, కష్టమైనవాటిలో దారి చూపిస్తుంది, standards పాటించేలా చూస్తుంది.

**Self-service requests** పెద్ద లాభం. Agent లేకపోతే, కొత్త database కావాల్సిన developer ticket పెట్టి మనిషి కోసం ఎదురుచూడాలి. Agent ఉంటే మాటలు ఇలా ఉండొచ్చు:

> **Developer:** కొత్త invoices service కి Postgres database కావాలి.
>
> **Agent:** సరే. Staging కా, production కా? దాదాపు ఎంత data ఉంటుంది?
>
> **Developer:** Staging, 10 GB లోపు.
>
> **Agent:** అయిపోయింది. ఒప్పుకున్న template నుంచి `invoices-staging-db` తయారుచేశా, service catalog లో కలిపా, connection వివరాలు మీ team secret store కి పంపా.

నిజంగా మనిషి కావాల్సిన అరుదైన సమస్యలకి platform engineer సమయం మిగులుతుంది.

**Documentation, సలహాలు.** Developers అడిగే ప్రశ్నలకి చాలాసార్లు docs లో ఎక్కడో జవాబు ఉంటుంది. కానీ సరైన page వెతికి, తమ పరిస్థితికి సరిపెట్టుకోవడం కష్టం. Agent సందర్భానికి తగ్గట్టు చెప్పగలదు: "page X చూడండి" అని మాత్రమే కాదు, "మీ service కి line 12 ఇలా మార్చండి" అని.

**Config review.** Developer Terraform మార్పు గానీ, Kubernetes manifest గానీ apply చేసే ముందు, తప్పులు, policy తప్పడం, security సమస్యలు agent చూడగలదు. ప్రతిసారీ ఒకేలా చూస్తుంది, తొందరలో ఉన్న మనుషులు చాలాసార్లు చూడలేరు.

**Onboarding.** కొత్త engineers కి tools, పద్ధతులు, ఏది ఎక్కడ ఉందో తెలియడానికి మామూలుగా వారాలు పడుతుంది. మొత్తం platform తెలిసిన agent వాళ్ల ప్రశ్నలకి ఓపికగా జవాబు చెప్పి, మొదటి పనులు సరిగ్గా చేయడానికి సాయపడుతుంది.

**పెద్ద స్థాయిలో governance.** వందల services కి సరైన labels, resource limits, monitoring, security settings ఉన్నాయా అని మనుషులు చూడాలంటే ఎప్పటికీ అవ్వదు. Agent ఎప్పుడూ check చేస్తూ, సమస్యలకి tickets పెట్టి, ప్రమాదం తక్కువ ఉన్నవి తనే సరిచేస్తుంది.

---

## 6. Coding Agents {#6-coding-agents}

> **ఒక్క మాటలో:** Coding agent code రాసి, tests run చేసి, తన errors తనే సరిచేసుకుంటుంది. Review మాత్రం మనుషులే చేయాలి.

Enterprise agents లో బాగా ఎదిగిన, ఎక్కువగా వాడే రకాల్లో coding agents ఒకటి. AI అన్నిటికంటే ముందుకి వెళ్లింది software లోనే, results కొలవడం కూడా సులువు: tests pass అవుతాయి, లేదా అవ్వవు.

**Coding assistant** కి, **coding agent** కి అసలు తేడా, agent **loop ని పూర్తి చేస్తుంది**:

| Coding assistant | Coding agent |
|---|---|
| Code సలహా ఇస్తుంది | Code రాస్తుంది |
| మీరు copy, paste చేసి tests నడుపుతారు | Tests తనే నడుపుతుంది |
| Error మీరు చదువుతారు | Error తనే చదువుతుంది |
| మీరు సరిచేసి మళ్లీ ప్రయత్నిస్తారు | సరిచేసి, tests pass అయ్యేదాకా మళ్లీ చేస్తుంది |

ఒక్కో step ని fast చేయడమే కాకుండా మొత్తం పనులు పూర్తి చేయగలిగేది ఆ loop వల్లే.

**వివరణ నుంచి code.** స్పష్టంగా చెప్తే ("write a function that validates an email address and returns True or False"), agent రాసి, tests రాసి, pass అవుతుందో చూస్తుంది. స్పష్టమైన, హద్దులు ఉన్న పనులు బాగా అవుతాయి. మసకగా ఉన్నవి, పెద్ద architecture నిర్ణయాలు కావాల్సినవి ఇంకా మనుషుల సాయం చాలా అడుగుతాయి.

**Bugs సరిచేయడం.** Error చదివి, code వెతికి, కారణం అర్థం చేసుకుని, మార్చి, ఇంకేదీ పాడవ్వలేదని చూడటం. Fix ఒక్క line కావొచ్చు. వెతకడానికే సమయం పడుతుంది. చాలా రకాల bugs కి agents మొత్తం చేయగలవు, పూర్తయిన fix ని మనుషులు review చేస్తారు.

**Code review.** ఇక్కడ మనుషుల మార్పులని agent చూస్తుంది, అంతే, అందుకే ప్రమాదం తక్కువ. మామూలు తప్పులు, style rules, performance, security, లేని tests, సరిపోని logic చూడగలదు.

**Refactoring, శుభ్రం చేయడం.** తికమక పెట్టే variables పేర్లు మార్చడం, copy-paste code తీసేయడం, పాత APIs update చేయడం, type hints, comments కలపడం: విలువైనదే కానీ bore కొట్టే పని, teams వాయిదా వేస్తూనే ఉంటాయి. Agents పెద్ద codebase లో ఒకే వేగంతో చేసుకుంటూ వెళ్తాయి.

**Tests తయారుచేయడం.** Teams కి దాదాపు ఎప్పుడూ ఉండాల్సినదానికంటే తక్కువ tests ఉంటాయి. Agent ఉన్న code చదివి, unit tests, integration tests, edge-case tests రాసి, నడిపి, కలపగలదు.

Coding agents ని safe గా వాడటానికి కావాల్సినవి:

- production ని తాకకుండా code నడపగల **sandbox**,
- tests నడపడానికి CI/CD pipeline తో connection,
- code చదివి, మార్పులు ప్రతిపాదించడానికి version control access,
- చేరకూడని systems ని చేరకుండా access controls.

అన్నిటికంటే ముఖ్యం, **మనుషుల code లాగే agent code కూడా అదే pull request review గుండా వెళ్తుంది**. AI రాసింది అనేది review వదిలేయడానికి ఎప్పుడూ కారణం కాదు.

---

## 7. Documentation Agents {#7-documentation-agents}

> **ఒక్క మాటలో:** Documentation agents docs ని రాసి, సరిగ్గా, పాతబడకుండా ఉంచుతాయి.

Documentation ముఖ్యమని అందరూ ఒప్పుకుంటారు, దాదాపు ఎవరూ తగినంత చేయరు. Docs రాయడానికి సమయం పడుతుంది, ఆ కష్టాన్ని ఎవరూ పెద్దగా గమనించరు. ఓపికగా, పూర్తిగా, ఎప్పుడూ అందుబాటులో ఉండే agent దీనికి బాగా సరిపోతుంది.

**Documentation agent** code, config files, diagrams, ఉన్న docs చదివి, documentation రాసి, update చేస్తూ ఉంటుంది.

**Code docs.** స్పష్టమైన code నుంచి docstrings, comments, READMEs రాయడం language models బాగా చేస్తాయి. దీన్ని రోజూ పనిలోనే కలపొచ్చు, ఉదా. docs లేని కొత్త functions కి సలహా ఇచ్చే pull request bot.

**Architecture docs.** ఇవి తొందరగా పాతబడతాయి: system మారుతుంది, docs మారవు, చివరికి ఇప్పుడు లేని system గురించి చెప్తూ ఉంటాయి. నిజమైన Terraform files, Kubernetes manifests చదివే agent, ఇప్పుడు ఉన్న system ని ఉన్నట్టే చెప్పగలదు. Docs నిజమైనదాని నుంచే వస్తాయి కాబట్టి **తయారీలోనే సరిగ్గా** ఉంటాయి.

**API docs.** ఒక API ఏం ఇస్తుంది, ఎలా పిలవాలి అని వేరే teams కి తెలియాలి. Agent API definitions, schemas చదివి, requests, responses, errors, auth rules ఉదాహరణలతో docs తయారుచేసి, API మారినప్పుడు మళ్లీ తయారుచేస్తుంది.

**Runbooks.** చాలా ముఖ్యమైన పద్ధతులు కొందరు engineers బుర్రల్లోనే ఉంటాయి. Agent వాళ్లని అడిగి, పనులు ఎలా చేస్తున్నారో చూసి, runbooks రాయగలదు. ఆ runbooks పైన చెప్పిన SRE, DevOps agents కి పనికొస్తాయి.

**తాజాగా ఉన్నాయా అని చూడటం.** పాతబడిన docs, అసలు docs లేకపోవడం కంటే ఘోరం, ఎందుకంటే తప్పుదారి పట్టిస్తాయి. మారిపోయిన రోడ్డుకి పాత map లాగా. Agent docs ని నిజమైన systems తో పోల్చి, తేడాలు చూపించి, సింపుల్ వి సరిచేసి, లేదా tickets పెడుతుంది.

**Knowledge base శుభ్రం.** కాలంతో wikis లో రెండుసార్లు రాసినవి, ఎవరూ చూడని pages, గందరగోళం పోగవుతాయి. Agent పాతవి వెతికి, రెండుసార్లు ఉన్నవి కలిపి, ఏది ఎక్కడ ఉందో map ఉంచగలదు.

ఇక్కడ అతి ముఖ్యమైన rule: **పూర్తిగా ఉండటం కంటే సరిగ్గా ఉండటం ముఖ్యం**. తప్పు documentation నిజంగా తప్పులు చేయిస్తుంది. అప్పుడప్పుడు తప్పులతో ఎక్కువ రాసే agent కంటే, తక్కువ రాసినా సరిగ్గా రాసే జాగ్రత్త agent మంచిది. ముఖ్యమైన operational docs ని publish చేసే ముందు మనిషి చూడాలి.

---

## 8. Incident Response Agents {#8-incident-response-agents}

> **ఒక్క మాటలో:** Incident సమయంలో agent వివరాలు fast గా పోగుచేస్తుంది. ఏం మార్చాలో మనుషులు నిర్ణయిస్తారు.

Operations లో అతి ఎక్కువ సమయం ఒత్తిడి ఉన్న భాగం incident response. ఏదైనా పాడై ఉన్నంతసేపు users ఇబ్బందిపడతారు, డబ్బు పోతుంది. Engineers ఒకేసారి తొందరగా కారణం వెతకాలి, స్పష్టంగా చెప్పాలి, safe గా సరిచేయాలి. సరిగ్గా ఇక్కడే agent అన్నిటికంటే ఎక్కువ సాయపడగలదు.

**Incident response agent** incident మొదలవ్వగానే లేచి, సమాచారం పోగేసి, కారణం వెతకడంలో సాయపడి, పనులని కలిపి నడిపి, మాటలు చూసుకుని, post-mortem రాయడంలో సాయపడుతుంది.

**Automatic triage.** మొదటి నిమిషాలు మామూలుగా ప్రాథమిక విషయాలు పోగేయడానికే పోతాయి: ఏ services దెబ్బతిన్నాయి, ఎప్పుడు మొదలైంది, ఇటీవల deploys ఏమైనా ఉన్నాయా, dashboards ఏం చూపిస్తున్నాయి. అది queries జాబితా. Agent అన్నీ **ఒకేసారి** seconds లో నడిపి, on-call engineer కి సిద్ధంగా ఉన్న summary ఇస్తుంది.

**మాటలు చూసుకోవడం.** సరిగ్గా engineers దృష్టి పెట్టాల్సిన సమయంలోనే customers, పెద్దవాళ్లు, మిగతావాళ్లు అందరూ updates అడుగుతారు. Agent తనకి తెలిసినదాన్నుంచి updates draft చేస్తుంది, engineer చూసి ఒప్పుకుంటే చాలు.

**Timeline కట్టడం.** Alerts, deploy logs, tickets, chat నుంచి agent live timeline ఉంచుతుంది:

```text
14:15  Deploy v2.31 of checkout-service
14:23  Alert: checkout latency p95 > 2s
14:25  First customer reports of slow payments
14:31  Rollback to v2.30 started
14:36  Latency back to normal
```

కారణం వెతికేటప్పుడు ఇది సాయపడుతుంది, post-mortem కి నిజమైన రికార్డు అవుతుంది. చూడగానే 14:15 deploy బహుశా కారణమని ఊహించగలరు.

**కారణాలు ఊహించడం.** Agent సాధ్యమైన కారణాలు చెప్పగలదు ("ఒకే database వాడే చాలా services లో latency పెరిగింది, connection pool సమస్యలా ఉంది"), తర్వాత వాటిని check చేస్తుంది లేదా engineer కి ఇస్తుంది. ప్రతిసారీ సరిగ్గా ఉండక్కర్లేదు. వెతకాల్సిన చోటుని తొందరగా తగ్గిస్తే చాలు.

**సరిచేయడంలో సాయం.** బాగా అర్థమైన సమస్యలకి, అనుమతితో agent fix నడపగలదు: roll back, scale up, cache clear. కష్టమైనవాటికి ఒక్కో step సిద్ధం చేసి, engineer ఒప్పుకుంటూ ఉంటే నడుపుతుంది.

**Incident తర్వాత docs.** అన్నీ గమనించింది కాబట్టి, timeline, చేసిన పనులు, ప్రభావం, బహుశా కారణంతో post-mortem draft రాయగలదు. మనుషులకి మాత్రమే తెలిసిన సందర్భం team కలుపుతుంది.

**జాగ్రత్తగా చూడాల్సిన ఇబ్బంది:** incident లో తొందరగా చేయాలనే ఒత్తిడి ఉంటుంది, అందుకే agents కి ఎక్కువ అధికారం ఇవ్వాలనిపిస్తుంది. అది ప్రమాదం, ఎందుకంటే అదే ఒత్తిడి వల్ల automatic పని సరైనదా అని చూడటం కష్టం. Safe పద్ధతి: **సమాచారం పోగేయడానికి, messages draft చేయడానికి machine వేగం, production మార్చడానికి మనిషి అనుమతి**. బాగా అర్థమైన failures కి ముందే ఒప్పుకున్న fixes మాత్రం దీనికి మినహాయింపు.

---

## 9. Multi-Agent Collaboration {#9-multi-agent-collaboration}

> **ఒక్క మాటలో:** ఒక్కో పనిలో నిపుణులైన agents ఒక team లా పనిచేస్తాయి. పనులు పంచేది ఒక lead agent.

ఇప్పటిదాకా ప్రతి agent కి ఒక ప్రత్యేకత. చాలా రంగాలు కలిసిన పనిని, కొన్ని ప్రత్యేక agents కలిసి చేస్తే అది **multi-agent collaboration**.

అన్నీ చేసే ఒకే agent ఎందుకు కట్టకూడదు? Hospital లో ఒక్కరే అన్నీ చేయకుండా surgeons, nurses, pharmacists ఉన్న కారణమే. Infrastructure లో కారణం వెతకడం, code రాయడం, docs రాయడం, మనుషులతో మాట్లాడటం, అసలు కారణాలు తేల్చడం అన్నీ చేయాల్సిన ఒకే agent ఒకేసారి అన్నిటిలో expert అవ్వాలి. ఒకే prompt, ఒకే model తో అది చాలా కష్టం. ఒక్కో పని మీద దృష్టి ఉన్న ప్రత్యేక agents team, కష్టమైన, చాలా రంగాలు కలిసిన పనుల్లో మామూలుగా బాగా చేస్తుంది. (Supervisor, debate లాంటి multi-agent patterns Week 8 లో చూశారు. ఇక్కడ వాటిని enterprise పనికి వాడదాం.)

**Orchestrator–worker pattern** అతి మామూలు అమరిక. **Orchestrator** agent పెద్ద లక్ష్యం తీసుకుని, చిన్న పనులుగా విడదీసి, ఒక్కోదాన్ని సరైన **worker** agent కి ఇచ్చి, results పోగేసి కలుపుతుంది. పెళ్లి పనులు వంటవాళ్లకి, decoration వాళ్లకి, photographer కి పంచి, అన్నీ చూసుకునే పెద్ద మనిషిలా.

ఉదాహరణ. బాగా వాడే library లో పెద్ద vulnerability ప్రకటించారు:

| Agent | పని |
|---|---|
| Asset inventory agent | ఆ version వాడే ప్రతి service వెతకడం |
| Vulnerability agent | వాటిలో నిజంగా attack చేయగలిగేవి ఏవో చూడటం |
| Coding agent | Patches సిద్ధం చేయడం |
| Documentation agent | Teams కి ఎలా సరిచేయాలో రాయడం |
| Communication agent | అందరికీ చెప్పే messages draft చేయడం |
| SRE agent | Patches ని safe గా release చేసే plan |

తర్వాత orchestrator వీటన్నిటినీ ఒకే plan గా కలుపుతుంది.

**Handoffs** అంటే ఒక agent తన పనిని ఇంకోదానికి అప్పగించే క్షణాలు. మంచి handoff లో result మాత్రమే కాదు, ఎందుకలా ఆలోచించింది, ఇంకా ఏ దారులు చూసింది, ఏది ఖచ్చితం కాదు, తర్వాత agent దేని మీద కన్ను వేయాలి అన్నీ ఉంటాయి. Hospital లో shift మారడం ఊహించుకోండి: "4 వ bed patient, బాగానే ఉన్నారు, కానీ BP మీద కన్ను వేయండి" అనేది "4 వ bed patient" అనేదానికంటే చాలా మేలు. సరిగ్గా లేని handoffs వల్ల సందర్భం పోయి, తప్పులు పేరుకుపోతాయి.

**అందరికీ ఒకే context, memory.** ఒకే incident, ఒకే codebase మీద పనిచేసే agents కి ఒకే బొమ్మ కావాలి: ఇప్పటి పరిస్థితి, ముందే తీసుకున్న నిర్ణయాలు. అందరూ చదివి, రాయగల memory store వాటిని కలిపి ఉంచుతుంది. లేకపోతే విడివిడిగా పనిచేస్తూ ఒకదానికొకటి వ్యతిరేకంగా చెప్తాయి.

**గొడవలు తీర్చడం.** రెండు agents ఒప్పుకోకపోతే? Security agent "deploy వద్దు, ఇది ప్రమాదం" అంటుంది. SRE agent "ఇప్పుడే deploy చేయండి, ఇప్పటి outage ఇంకా ఘోరం" అంటుంది. System లో స్పష్టమైన rule ఉండాలి: agents మధ్య ఎవరి మాట ముందు, మనిషికి అప్పగించడం, లేదా మాట్లాడి తేల్చుకునే ఒక పద్ధతి.

**Agents ని agents చూడటం.** ఒక agent ఇంకో agent పనిని review చేయగలదు. Coding agent patch ని security agent చూస్తుంది. Documentation agent రాసిన runbook నిజంగా పనిచేస్తుందా అని SRE agent చూస్తుంది. ప్రతి output ని మనిషి చూడకుండానే చాలా తప్పులు దొరుకుతాయి.

---

## 10. Workflow Orchestration {#10-workflow-orchestration}

> **ఒక్క మాటలో:** Orchestration అంటే agents ని నడపడం: start చేయడం, progress save చేయడం, errors చూసుకోవడం, రికార్డులు ఉంచడం.

ఒక్కో agent అద్భుతమైన పనులు చేయగలదు. కానీ నిజమైన company లో అవి నమ్మకంగా నడవాలి, failures నుంచి కోలుకోవాలి, సరైన systems కి కలవాలి, policies పాటించాలి, audit చేయగల రికార్డు వదలాలి. ఇవన్నీ ఇచ్చే పొర **workflow orchestration**.

దీన్ని **మీ agents కి operating system** అనుకోండి. App developers చేయక్కర్లేకుండా memory, scheduling, files ని operating system చూసుకున్నట్టే, scheduling, state, errors, integrations ని orchestration పొర చూసుకుంటుంది. Agent developers తమ agent అసలు పని మీద దృష్టి పెట్టొచ్చు.

**Triggers, schedules.** కొన్ని agents టైమర్ మీద నడుస్తాయి: vulnerability scanner ప్రతి రాత్రి, docs checker ప్రతి వారం. మిగతావి ఏదైనా జరిగినప్పుడు: alert వస్తే incident agent, కొత్త pull request వస్తే review agent. వీటన్నిటినీ orchestrator చూసుకుంటుంది.

**State management.** Incident response గంటలు పట్టొచ్చు, పెద్ద refactor రోజులు పట్టొచ్చు. ఏది అయింది, ఏది నడుస్తోంది, ఏది మిగిలింది, ఏం నిర్ణయించారు అని orchestrator save చేస్తుంది. ఏదైనా crash అయితే మొదటి నుంచి కాకుండా ఆగిన చోటి నుంచి కొనసాగుతుంది.

**Errors, retries.** ఒక్కోసారి agent తన పని చేసింది, కానీ బయట కుదరలేదు, ఉదా. అది తయారుచేసిన database start అవ్వలేదు. తర్వాత ఏం జరగాలో orchestrator నిర్ణయిస్తుంది: ఆగి మళ్లీ ప్రయత్నం, వేరే దారి, మనిషిని అడగడం, లేదా వివరణతో fail అని గుర్తు పెట్టడం. ఈ rules ని workflow లో ముందే రాయాలి, అప్పటికప్పుడు అనుకోవడం కాదు.

**Human-in-the-loop checkpoints.** ముఖ్యమైన చోట్ల, వెనక్కి తీసుకోలేని పనుల ముందు, ప్రమాదమైన దారుల్లో ఒకటి ఎంచుకునేటప్పుడు, orchestrator workflow ని **ఆపి**, సందర్భం మనిషికి చూపించి, నిర్ణయం కోసం ఆగి, తర్వాత **కొనసాగిస్తుంది**. తనంతట తాను నడిచే workflows ని production కి తగినంత safe చేసేది ఈ ఆగి, కొనసాగే సామర్థ్యమే.

**Auditability.** ఏ సమయంలోనైనా ఇవి చెప్పగలగాలి: ఏ agents నడిచాయి, వాటికి ఏం అందింది, ఏం ఇచ్చాయి, ఏం నిర్ణయించారు, ఎవరు, ఏ systems లో ఏం మారింది. ప్రతి పని తర్వాత మార్చలేని audit log లోకి వెళ్లాలి. Compliance కి, debug చేయడానికి, నమ్మకం పెరగడానికి ఇది ముఖ్యం.

**Policy అమలు.** ఒక agent లో bug ఉండి, చేయకూడనిది చేయబోయినా, orchestrator పట్టుకుని ఆపగలదు. ఇది **defense in depth** (Week 1 container security లోని మాట): ప్రతి agent పర్ఫెక్ట్ అని నమ్మక్కర్లేదు, ఇంకో checkpoint ఉంది.

**ఖర్చు, resources కట్టడి.** కష్టమైన workflow వందల model calls చేయొచ్చు. Orchestrator budgets పెట్టొచ్చు ("ఈ workflow కి model calls $5 దాటకూడదు"), ఒకేసారి ఎన్ని agents నడవాలో హద్దు పెట్టొచ్చు, సులువైన పనులని చవక models కి పంపొచ్చు.

చివరిగా, orchestration పొర company లో **ఉన్న tools తో కలిసి పనిచేయాలి**, వాటి బదులు రాకూడదు. అంటే ఉన్న single sign-on (SSO) తో login, ఉన్న tracker (Jira లాంటిది) లో tickets, ఉన్న chat (Slack లాంటిది) లో messages, ఉన్న change-approval steps పాటించడం. కలిసిపోయే systems ని తీసుకుంటారు, నమ్ముతారు. ఉన్న పద్ధతులతో గొడవపడేవాటిని వద్దంటారు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Agent రకం | ముఖ్యమైన పని | తనంతట తానే చేయగలిగేవి | మనిషి కావాల్సినవి |
|---|---|---|---|
| DevOps | Builds, deploys, configs | Logs చదవడం, failures కి కారణం వెతకడం | Deploys, infrastructure మార్పులు |
| SRE | Reliability, alerts | Triage, correlation, burn-rate చూడటం | Runbooks లో లేని production fixes |
| Security | Threats, compliance | Scanning, గుర్తించడం, సింపుల్ fixes | విడదీసే నిర్ణయాలు, పెద్ద మార్పులు |
| Platform | Developers self-service | ఒప్పుకున్న templates, reviews | అరుదైన, ప్రమాదం ఎక్కువ ఉన్న requests |
| Coding | Code రాయడం, సరిచేయడం | Sandbox లో code, tests నడపడం | Merge చేయడం (ఎప్పుడూ pull request review తో) |
| Documentation | Docs రాయడం, update చేయడం | Drafts, తాజాగా ఉన్నాయా అని చూడటం | ముఖ్యమైన runbooks publish చేయడం |
| Incident response | Incidents ని కలిపి నడిపించడం | సమాచారం పోగేయడం, updates draft చేయడం | Production మార్చడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **"ఈ agent ఈ పని చేయగలదా?" అనేది మాత్రమే ప్రశ్న కాదు. "నమ్మకంగా, safe గా, audit చేయగలిగేలా, company ఇప్పటికే పనిచేసే తీరుకి సరిపోయేలా చేయగలదా?" అనేదే అసలు ప్రశ్న.** మనుషుల oversight, స్పష్టమైన హద్దులు, పూర్తి logging, safe గా fail అవ్వడం, ఉన్న systems తో కలవడం మొదటి రోజు నుంచే design చేసిన agents నే నిజంగా నమ్ముతారు.

తర్వాత **Enterprise AI Platform Architecture** లో ఒక్కో agent నుంచి, కింద అందరూ వాడే platform కి వెళ్దాం: చాలా teams ఒకే పునాది మీద AI ని safe గా నడపనిచ్చే gateways, routing, caching, ఖర్చు లెక్కలు.
