---
title: "Agentic AI Engineer Interview Guide"
description: "Agentic AI Engineer interviews కి సిద్ధమవుదాం: tools, state, evaluation, security ప్రశ్నలు, scenarios, design, portfolio project."
weight: 176
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

**పనులు చేసే** AI systems కట్టేవాళ్లే **Agentic AI Engineer**: ఆ systems tools వాడతాయి, కొన్ని steps వేస్తాయి, పని పూర్తి చేస్తాయి. ఈ పేరు కొత్తది, companies దీన్ని రకరకాలుగా వాడతాయి, కాబట్టి job description జాగ్రత్తగా చదవండి.

| | AI Engineer | Agentic AI Engineer | AI/ML Engineer |
|---|---|---|---|
| **ముఖ్యమైన ప్రశ్న** | జవాబు బాగుందా? | పని పూర్తయిందా, safe గా? | Model బాగా ఊహిస్తోందా? |
| **రోజూ పని** | Prompts, RAG, LLM apps | Tools, loops, state, permissions | Data, features, training, fine-tuning |
| **మామూలుగా వచ్చే తప్పు** | తప్పు జవాబు | తప్పు **పని** | మెల్లగా పాడయ్యే model |
| **Interviews లో దృష్టి** | RAG, evals, ఖర్చు | Tool design, reliability, security | ML basics, coding, ML system design |

ఒక పోలిక: AI/ML engineer ఆటగాడికి training ఇస్తారు. AI engineer అతను బాగా మాట్లాడేలా చేస్తారు. Agentic AI engineer అతన్ని ground లోకి దింపుతారు: rules, umpire, పక్కనే doctor తో సహా.

Interviewers చూసేది **మీ తీర్పు**. Demo agent చాలామంది కట్టగలరు. ఎప్పుడు కట్ట**కూడదో**, రాత్రి 3 గంటలకి అది తప్పు చేస్తే ఏం జరుగుతుందో చెప్పగలిగేవాళ్లు తక్కువ.

> **ఈ page ఎలా వాడాలి:** జవాబుని మూసి, మీ జవాబు గట్టిగా చెప్పి, తర్వాత పోల్చండి. Interview మామూలుగా English లోనే ఉంటుంది కాబట్టి ప్రశ్నలని English లోనే ఉంచాం. AI/ML Engineer కి apply చేస్తున్నారా? ముందు page **ML & MLOps Engineer Interview Guide**, LLM ప్రశ్నలకి తర్వాత page చూడండి.

---

## 1. Topic Map {#1-topic-map}

మీరు చదవాల్సిన వరుస కూడా ఇదే:

| విషయం | ఎక్కడ చదవాలి? |
|---|---|
| Python, async, APIs, tests | Week 2 |
| Prompting, context engineering, reasoning models | Week 6 |
| RAG, agentic RAG తో సహా | Week 7 |
| Agent loop, patterns, frameworks | Week 8 |
| మీరే ఒకటి కట్టడం, LangGraph | Week 8: Building an AI Agent Step by Step |
| Memory, tool calling, MCP, A2A, computer use | Week 9 |
| Evals, tracing, guardrails | Week 10 |
| Multi-agent systems, reliability, gateways | Week 11 |
| Agent security | Week 12: Securing AI Agents |
| System design, case studies | Week 18 |

Week 1 నుంచి Docker, Git, CI/CD కూడా కలపండి. కట్టినదాన్ని release చేయమని కూడా అడుగుతారు.

---

## 2. Core Concepts {#2-core-concepts}

**"What is an agent?"**

Tools, ఒక లక్ష్యం ఉన్న, loop లో నడిచే model. ఇప్పటిదాకా చూసినదాన్ని బట్టి తర్వాతి step తనే ఎంచుకుంటుంది, లక్ష్యం చేరినప్పుడు లేదా హద్దు వచ్చినప్పుడు ఆగుతుంది.

**"When would you *not* use an agent?"**

Steps ముందే గీయగలిగితే. అప్పుడు workflow చవక, వేగం, test చేయడం సులువు. తప్పులు ఖరీదై, వెనక్కి తీసుకోలేనివైతే కూడా, మనిషి అనుమతి లేకుండా agent వాడను. ముందు ఒక్క model call, తర్వాత workflow, అవి చాలకపోతేనే agent.

**"One agent or several?"**

మామూలుగా ఒక్కటే. భాగాలకి **వేరు వేరు permissions** కావాలంటే, **ఒకేసారి** నడపగలిగితే, లేదా ఒకే context లో tools, సమాచారం మరీ ఎక్కువైతే విడగొడతాను. Agents ఎక్కువైతే ఖర్చు ఎక్కువ, చేతులు మారిన ప్రతిసారీ కొంత సమాచారం పోతుంది.

**"How does an agent remember?"**

Short-term memory అంటే messages list. Long-term memory బయట save అవుతుంది, సంబంధం ఉన్న భాగాలే లోపలికి తెస్తాం. పొడవైన పనుల్లో పాత steps ని కుదిస్తాను, notes ని file లో ఉంచుతాను, పెద్ద చిన్న-పనులకి సొంత context ఇస్తాను.

**"A task has ten steps, and each works 95% of the time. What happens?"**

0.95¹⁰ ≈ 0.60, అంటే దాదాపు 60% సార్లే పూర్తవుతుంది. Prompt ఒక్కటే సరిచేయడం కాదు: steps తగ్గిస్తాను, మధ్యలో results check చేస్తాను, తప్పు జరిగినా కోలుకునేలా చేస్తాను.

**"Framework or plain code?"**

సింపుల్ loop కి మామూలు code, ఎందుకంటే చదవడం, debug చేయడం సులువు. State save చేయడం, అనుమతి కోసం ఆగడం, క్లిష్టమైన దారులు కావాలంటే LangGraph లాంటి framework. Tools, prompts ని framework కి విడిగా ఉంచుతాను, అప్పుడు తర్వాత మార్చగలను.

---

## 3. Tools, MCP & State {#3-tools-mcp--state}

**"How do you design a good tool?"**

ఒకే స్పష్టమైన పని, చూడగానే అర్థమయ్యే పేరు, తక్కువ inputs, example ఉన్న description. కావాల్సిందే return చేస్తుంది, తర్వాత ఏం చేయాలో చెప్పే errors ఇస్తుంది, permissions తనే check చేస్తుంది. ప్రశ్నలు అడగలేని colleague కోసం API design చేస్తున్నట్టు ఆలోచిస్తాను.

**"The agent has 80 tools and picks badly. What now?"**

ఒకేలాంటివి కలిపేస్తాను, ఇప్పటి రకం పనికి కావాల్సిన tools మాత్రమే ఇస్తాను, లేదా agent నే tools కోసం search చేయనిస్తాను. తర్వాత మళ్లీ కొలుస్తాను, ఎందుకంటే tools ఎక్కువైతే ప్రతి call లో tokens కూడా ఎక్కువే.

**"Why MCP, if function calling already works?"**

Function calling అంటే model tool ని **అడిగే** పద్ధతి. MCP అంటే చాలా apps కి tools ని ఒకే పద్ధతిలో **ఇచ్చే** దారి. మూడు tools ఉన్న ఒక్క app కి MCP కలపను.

**"A tool call timed out. Did the payment go through?"**

తెలియదు, అసలు విషయం అదే. ప్రతి పనికి ఒక idempotency key ఇస్తాను, retry లో కూడా అదే ఉంటుంది, కాబట్టి రెండోసారి డబ్బు కట్టడం జరగదు. ఆ service దీన్ని support చేయకపోతే, మళ్లీ ప్రయత్నించే ముందు status చూస్తాను.

**"The server restarts in the middle of a 40-minute task."**

ప్రతి step తర్వాత state save అవుతుంది, కాబట్టి అక్కడి నుంచే కొనసాగుతుంది. అయిపోయిన పనులు మళ్లీ జరగవు, అవే keys వల్ల. పొడవైన పనులు web request లో కాదు, background worker లో నడుస్తాయి.

---

## 4. Evaluation & Reliability {#4-evaluation--reliability}

**"How do you evaluate an agent?"**

ప్రతిసారీ మొదటికి తెచ్చే sandbox లో నిజమైన పనులు. **చివరి state** check చేస్తాను, ఉదా. refund database లో ఉందా. తర్వాత దారి చూస్తాను: చేయకూడని steps, ఎన్ని steps, ఖర్చు. ప్రతి పని కొన్నిసార్లు నడుపుతాను, production లో వచ్చిన తప్పులు కొత్త tests అవుతాయి.

**"Your agent passes 87.5% of the time. Is that good?"**

తప్పులు ఎక్కడ ఉన్నాయో బట్టి. నేను రెండు numbers చెప్తాను:

```python
def pass_rates(runs: dict[str, list[bool]]) -> tuple[float, float]:
    """runs: task name -> did each attempt succeed?"""
    attempts = [ok for results in runs.values() for ok in results]
    average = sum(attempts) / len(attempts)                        # ఒక్క ప్రయత్నం
    every_time = sum(all(r) for r in runs.values()) / len(runs)    # అన్ని ప్రయత్నాలూ
    return average, every_time

print(pass_rates({
    "refund":  [True, True, True, True],
    "address": [True, False, True, True],
    "cancel":  [True, True, True, False],
    "invoice": [True, True, True, True],
}))
# (0.875, 0.5)
```

చూడటానికి 87.5%, కానీ ప్రతిసారీ పనిచేసేవి **సగం** పనులే. Customers రోజూ వాడేదానికి రెండో number ఎక్కువ ముఖ్యం. పది సార్లలో తొమ్మిది సార్లే start అయ్యే bike ని నమ్మి office కి వెళ్లం కదా.

**"Do public benchmarks help?"**

Models ని వడపోయడానికి సాయపడతాయి: coding కి SWE-bench, tools తో customer service కి τ-bench, general assistants కి GAIA. కానీ వాటికి నా tools, rules, users తెలియవు. నా సొంత 50 పనులే నిర్ణయిస్తాయి.

**"How do you reduce cost and waiting time?"**

ఒక్కో call కి కాదు, **పూర్తయిన ఒక్కో పనికి** కొలుస్తాను. తర్వాత: తక్కువ steps, సులువైనవాటికి చిన్న model, మొదలు మారకుండా ఉంచి prompt caching, ఒకదాని మీద ఒకటి ఆధారపడని tools ని ఒకేసారి పిలవడం, చిన్న tool results.

---

## 5. Security {#5-security}

**"How do you prevent prompt injection?"**

పూర్తిగా ఆపలేను, కాబట్టి నష్టానికి హద్దు పెడతాను: అతి తక్కువ permissions, ప్రతి tool ముందు code లో check, ప్రమాదమైన పనులకి అనుమతి, మూసి ఉన్న network. అన్నిటికంటే ముఖ్యంగా, నమ్మలేని text, private data, బయటికి పంపే దారి, ఈ మూడూ ఒకేచోట ఉండనివ్వను.

**"Whose permissions does the agent use?"**

User వి. వాళ్లు ఎవరో login నుంచి వస్తుంది, model నుంచి ఎప్పుడూ కాదు, tool దాన్ని check చేస్తుంది. Background agents కి సొంత చిన్న account.

**"Would you let it run without human approval?"**

రెండు విషయాల మీద ఆధారపడుతుంది: వెనక్కి తీసుకోవచ్చా, తప్పు ఎంత పెద్దది? చదవడం, draft రాయడం స్వేచ్ఛగా చేయొచ్చు. డబ్బు, delete, customers కి messages అనుమతితో మొదలవుతాయి. కొలిచిన results బట్టి మెల్లమెల్లగా సడలిస్తాను.

---

## 6. Scenario Questions {#6-scenario-questions}

ప్రతిసారీ ఇదే వరుస: **నష్టం ఆపు, trace చూడు, కారణం సరిచెయ్, test కలుపు.**

**"Costs tripled overnight."**

ముందు హద్దు పెడతాను. తర్వాత traces పోలుస్తాను: users ఎక్కువయ్యారా, ఒక్కో పనికి steps ఎక్కువయ్యాయా, contexts పొడవయ్యాయా? చాలాసార్లు ఒక tool fail అవ్వడం మొదలై, agent మళ్లీ మళ్లీ ప్రయత్నిస్తుంటుంది. ఒక్కో పనికి హద్దు, ఒక alert పెట్టి, ఆ tool error message సరిచేస్తాను.

**"The agent says 'Done!', but nothing happened."**

తను రాసిన మాటలనే నమ్మింది. Tool call అసలు జరగలేదా, fail అయిందా అని trace లో చూస్తాను. తర్వాత "done" ని ఒప్పుకునే ముందు result ని code తో check చేయిస్తాను.

**"It worked well until the model was upgraded."**

Pin చేసి ఉంచిన పాత version కి తిరిగి వెళ్తాను. రెండిటి మీదా evals నడిపి, మారిన పనులు చదువుతాను. మామూలుగా కొన్ని tool descriptions, prompts సర్దాలి. వచ్చేసారి upgrade కి ముందే evals.

**"The agent emailed one customer's data to another."**

ఇది security incident. పంపడం ఆపేసి, logs భద్రపరిచి, security, privacy teams కి చెప్పి, ఎవరెవరి మీద ప్రభావం పడిందో వెతుకుతాను. Model ఇచ్చిన ID ని tool నమ్మడమే చాలావరకు కారణం. Tool లోపల permission check, దానికి ఒక test, అదే fix.

**"Leadership wants a fully autonomous agent in six weeks."**

Result కొలవగలిగే ఒక్క చిన్న పని ఎంచుకుని, **suggestion mode** లో నడుపుతాను: agent సూచిస్తుంది, మనుషులు నిర్ణయిస్తారు. కొన్ని వారాల్లో ఎన్నిసార్లు ఒప్పుకుంటున్నారో తెలుస్తుంది, ముందు safe cases ని automate చేయొచ్చు.

---

## 7. Design Question {#7-design-question}

**"Design an agent that handles refunds for an online shop."**

| నిమిషాలు | ఏం చేయాలి? | ఈ ఉదాహరణకి |
|---|---|---|
| 0–8 | అడగండి | రోజుకి ఎన్ని? Policy ఏంటి? ఏ తప్పులు పర్వాలేదు? |
| 8–13 | గెలుపు అంటే ఏంటో చెప్పండి | సరైన refunds, మిగిలిన సమయం, policy దాటిన refunds సున్నా |
| 13–25 | గీయండి | కింద చూడండి |
| 25–38 | లోతుకి వెళ్లండి | Permissions, idempotency, తర్వాత evals |
| 38–45 | తప్పులు | Payment service ఆగిపోయింది, దాచిన సూచనలు, model provider ఆగిపోయింది |

```text
customer ──► API (login) ──► agent loop ──► tool gate ──► get_order, get_policy
                               │    ▲           ├────────► issue_refund (idempotency key)
                               ▼    │           └────────► over $100: a person approves
                         saved state (database)
                               │
                               └──► traces ──► evals, alerts, cost per refund
```

అడగకుండానే చెప్పాల్సిన బలమైన విషయాలు:

- **Policy హద్దు code లో ఉంది**. Model policy ని వివరిస్తుంది, అమలు చేసేది అది కాదు.
- Customer message **నమ్మలేని text**.
- సింపుల్ cases కి agent అక్కర్లేకపోవచ్చు: "అసలు రాలేదు, $20 లోపు" ని ఒక rule చూసుకుంటుంది.
- ఏది fail అయినా customer, జరిగినదాని సారాంశంతో సహా, ఒక **మనిషి** దగ్గరికి చేరతారు.

---

## 8. Practical Tests {#8-practical-tests}

మామూలుగా ఇచ్చే పనులు, ఒకటి నుంచి నాలుగు గంటలు:

- **Framework లేకుండా** agent loop రాయడం
- ఉన్న agent కి, tests తో సహా, ఒక tool కలపడం
- Agent ఎందుకు fail అయిందో trace చూసి కనిపెట్టడం
- చిన్న MCP server కట్టడం
- వాళ్లు ఇచ్చిన agent కి evals రాయడం

Reviewers చూసేవి: steps కి, ఖర్చుకి హద్దులు, సాయపడే tool errors, నిజమైన model అక్కర్లేని tests, ఏం మిగిలిపోయిందో ఒప్పుకునే README. **Building an AI Agent Step by Step** (Week 8) తో, చూడకుండా loop రాయగలిగేదాకా ప్రాక్టీస్ చేయండి.

---

## 9. A Portfolio Project {#9-a-portfolio-project}

**నిజమైన పని చేసే ఒక్క agent** కట్టండి: GitHub issues వేరు చేయడం, invoices ని orders తో పోల్చడం, sources చూపించే research assistant.

1. 3–6 స్పష్టమైన tools ఉన్న loop లేదా graph, వాటిలో ఒకటి MCP server గా
2. Restart అయినా పోని state
3. Tool gate, కనీసం ఒక పనికి మనిషి అనుమతి
4. CI లో 30 లేదా ఎక్కువ evaluation పనులు, ఒక్కోటి కొన్నిసార్లు
5. Traces, పూర్తయిన ఒక్కో పనికి ఖర్చు
6. ఐదు injection attacks, ఏం జరిగిందో
7. చిన్న video, results, **అది ఏం చేయలేదో** చెప్పే README

మిమ్మల్ని గుర్తుండిపోయేలా చేసేది ఏడోది. "Scan చేసిన invoices దగ్గర fail అవుతుంది, కారణం ఇది" అన్నది engineer మాటలా ఉంటుంది.

**Resume లో:**

- ❌ "Built autonomous AI agents using LangGraph and MCP"
- ✅ "Built an invoice-checking agent that handles 70% of 400 weekly invoices without help, at $0.04 each, with approval for every payment"

మీరు నిజంగా కొలిచిన numbers మాత్రమే రాయండి, ఎలా కొలిచారో చెప్పడానికి సిద్ధంగా ఉండండి.

---

## 10. Your Four-Week Plan {#10-your-four-week-plan}

| Week | దృష్టి | ఎలా నిరూపించుకోవాలి? |
|---|---|---|
| **1** | Loop, tools, patterns | చూడకుండా, tests తో సహా agent రాయడం |
| **2** | State, memory, MCP | Restart అయినా కొనసాగే agent |
| **3** | Evals, tracing, security | 30 పనులు, తట్టుకున్న ఐదు attacks |
| **4** | Design, scenarios | 45 నిమిషాల mock interviews మూడు |

**వాళ్లని అడగడానికి మంచి ప్రశ్నలు:**

- What can your agents do today without approval?
- How do you know whether a new version is better?
- What was the last thing an agent did wrong, and what changed afterwards?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ఏం చూపించాలి? |
|---|---|
| **తీర్పు** | Workflow, లేదా ఒక rule ఎప్పుడు చాలో మీకు తెలుసు |
| **Tools** | చిన్నవి, స్పష్టమైనవి, permissions తామే check చేసేవి |
| **Reliability** | హద్దులు, save అయిన state, safe retries |
| **Evaluation** | చెప్పింది కాదు, జరిగింది, అదీ కొన్నిసార్లు check చేస్తారు |
| **Security** | Model మోసపోతుందనే అనుకుని మొదలుపెడతారు |
| **నిరూపణ** | పనిచేసే ఒక్క agent, నిజాయితీ ఉన్న numbers |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ఒక్కసారి పనిచేసే agent ని ఎవరైనా చూపించగలరు. సోమవారం ఉదయం, నిజమైన users తో పనిచేసి, తప్పు జరిగినా safe గా ఆగేదాన్ని కట్టగలిగితేనే ఉద్యోగం వస్తుంది.**

తర్వాత **Interview Preparation & Capstone** లో, ప్రతి AI interview లో వచ్చే GenAI ప్రశ్నలు చూసి, మీ చివరి project plan చేద్దాం.
