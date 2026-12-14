---
title: "Agent Interoperability & Computer Use"
description: "API, function calling, MCP, agents కి తేడా, A2A తో agents ని కలపడం, computer use, skills, నమ్మకమైన agent harness."
weight: 83
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

మీ agents ఇప్పుడు గుర్తుంచుకోగలవు, tools వాడగలవు, MCP తో కలవగలవు. ఇంకా మూడు ప్రశ్నలు మిగిలాయి:

1. **ఏ connection వాడాలి?** API ఆ, function calling ఆ, MCP ఆ, లేదా పూర్తిగా ఇంకో agent ఆ?
2. **వేరు వేరు teams కట్టిన agents కలిసి ఎలా పనిచేస్తాయి?** అదే **A2A** (Agent2Agent).
3. **API అసలు లేకపోతే?** అప్పుడు agent మనిషిలా screen వాడొచ్చు. అదే **computer use**.

Office కి సాయం పెట్టుకోవడంలా ఊహించుకోండి:

| దారి | Office లో |
|---|---|
| **API** | ఒకే service కి ఒక phone number |
| **Function calling** | ఏ number కి, ఎప్పుడు చేయాలో మీ assistant కి తెలుసు |
| **MCP** | ఏ service అయినా గుచ్చగల ఒకే రకం socket |
| **A2A** | ఇంకో company team కి project అప్పగించడం, వాళ్ల పద్ధతిలో చేసి మీకు చెప్తారు |
| **Computer use** | పాత system కి phone number లేదు కాబట్టి, ఒకరికి table, mouse ఇచ్చి కూర్చోబెట్టడం |

చివర్లో **harness** చూద్దాం: ఇదంతా నమ్మకంగా పనిచేసేలా చేసే, model చుట్టూ ఉన్న మామూలు software.

---

## 1. API vs Function Calling vs MCP vs Agent {#1-api-vs-function-calling-vs-mcp-vs-agent}

Design చర్చల్లో, interviews లో ఈ పోలిక తరచుగా వస్తుంది. ముఖ్యమైన విషయం, ఇవి ఒకదానికొకటి పోటీ కాదు. కలిసి పనిచేసే **పొరలు**.

| | ఏంటిది? | వాడాలని ఎవరు నిర్ణయిస్తారు? | ఉదాహరణ |
|---|---|---|---|
| **API** | Programs ఒకదానితో ఒకటి మాట్లాడే దారి | ముందే రాసిన మీ code | `GET /orders/4512` |
| **Function calling** | Model structured అభ్యర్థన ఇస్తుంది, మీ code నడుపుతుంది | Model | `lookup_order(id=4512)` |
| **MCP** | ఏ AI app కైనా tools, data **ఇచ్చే** ఒకే పద్ధతి | MCP తెలిసిన ఏ app లోపలైనా ఉన్న model | "Orders" MCP server |
| **AI agent** | లక్ష్యం చేరడానికి model, tools వాడే loop | Agent తన steps తనే ఎంచుకుంటుంది | "ఈ customer refund సంగతి చూడు" |

ఒకే request చాలాసార్లు అన్నిటి గుండా వెళ్తుంది:

```text
agent ──decides──► function call ──through──► MCP server ──calls──► REST API ──► database
```

**ఎలా ఎంచుకోవాలి?**

- **Steps ఎప్పుడూ ఒకటే** → API పిలిచే మామూలు code. Model అక్కర్లేదు.
- **ఒక app, కొన్ని tools** → మామూలు function calling.
- **అవే tools చాలా apps పంచుకోవాలి** → MCP.
- **Steps ముందే తెలియవు** → agent.
- **మీకు కావాల్సిన పూర్తి agent ఇంకో team ది** → A2A.

---

## 2. Agent2Agent (A2A) {#2-agent2agent-a2a}

**A2A** అంటే వేరు వేరు teams, companies, frameworks లో కట్టిన agents కలిసి పనిచేయడానికి open protocol. 2025 లో Google మొదలుపెట్టింది, ఇప్పుడు Linux Foundation కింద open standard గా అభివృద్ధి అవుతోంది. మొదటి స్థిరమైన version 1.0, 2026 లో వచ్చింది.

ఆ agent ని MCP tool గా చుట్టేస్తే చాలదా? చిన్న ప్రశ్నలకి అది బాగానే పనిచేస్తుంది. కానీ నిజమైన పని అప్పగించడం వేరు: గంటలు పట్టొచ్చు, మధ్యలో ఆ agent మిమ్మల్ని ఏదైనా అడగాల్సి రావొచ్చు, దాని లోపలి tools, prompts మీకు కనిపించవు.

| | MCP | A2A |
|---|---|---|
| **దేన్ని కలుపుతుంది?** | Agent ని **tools, data** కి | Agent ని **ఇంకో agent** కి |
| **అవతలి వైపు** | చెప్పింది సరిగ్గా చేస్తుంది | తనే ప్లాన్ చేసి నిర్ణయిస్తుంది |
| **మామూలుగా ఎంతసేపు?** | Seconds | Seconds నుంచి రోజుల దాకా |
| **దేనిలా?** | Calculator వాడటం | Colleague కి పని అప్పగించడం |

చాలా systems రెండూ వాడతాయి: agents మధ్య A2A, ఒక్కోదాని లోపల MCP.

### ఎలా పనిచేస్తుంది? {#how-it-works}

**1. Discovery.** ప్రతి agent తన visiting card లాంటి **Agent Card** ని ఒకే రకం address లో పెడుతుంది: `/.well-known/agent-card.json`. చిన్నగా చేసిన ఉదాహరణ:

```json
{
  "name": "Travel Booking Agent",
  "description": "Finds and books flights and hotels within company policy.",
  "version": "2.1.0",
  "supportedInterfaces": [
    {
      "url": "https://travel.example.com/a2a",
      "protocolBinding": "JSONRPC",
      "protocolVersion": "1.0"
    }
  ],
  "capabilities": { "streaming": true },
  "defaultInputModes": ["text/plain"],
  "defaultOutputModes": ["text/plain"],
  "skills": [
    {
      "id": "book-flight",
      "name": "Book a flight",
      "description": "Books a flight given a route, dates, and a budget.",
      "tags": ["travel", "flights"]
    }
  ]
}
```

**2. Tasks.** మీ agent message పంపుతుంది, అవతలి వైపు ఒక **task** తయారవుతుంది, అది ఎంతవరకు వచ్చిందో చూడొచ్చు:

```text
SUBMITTED ──► WORKING ──► COMPLETED
                 │  ▲  └──► FAILED
                 ▼  │
            INPUT_REQUIRED       "Which of these two flights do you prefer?"
```

**3. Results.** పూర్తయిన పని **artifacts** గా వస్తుంది: text, files, structured data. పొడవైన tasks మధ్య మధ్యలో updates stream చేయొచ్చు, లేదా అయిపోయాక కబురు పంపొచ్చు.

Protocol ని చేత్తో రాయకుండా official SDKs వాడండి. మరీ ముందుగా A2A కి వెళ్లకండి: రెండు agents మీవే, ఒకే application లో నడుస్తుంటే మామూలు function call, లేదా LangGraph (Week 8) లాంటి framework సులువు.

---

## 3. Trust Between Agents {#3-trust-between-agents}

ఇంకో agent message **బయటి నుంచి వచ్చిన input**, మీ boss ఇచ్చిన ఆజ్ఞ కాదు. తెలియని number నుంచి "నేను bank manager ని" అని call వచ్చినట్టే చూడండి.

| ప్రమాదం | రక్షణ |
|---|---|
| దొంగ agent నమ్మకమైనదానిలా నటిస్తుంది | అనుమతి ఉన్నవాటి జాబితా ఉంచండి, authentication, HTTPS వాడండి |
| జవాబులో దాచిన సూచనలు (prompt injection) | జవాబులని data గా చూడండి, check చేయండి |
| మీ agent అవసరం కంటే ఎక్కువ చెప్పేస్తుంది | పనికి కావాల్సిందే పంపండి |
| Agents ఒకరినొకరు ఎప్పటికీ పిలుచుకుంటూ డబ్బు తగలబెడతాయి | ఎంత లోతు, సమయం, ఖర్చు అని హద్దులు |
| "దీనికి ఎవరు ఒప్పుకున్నారు?" | User ఎవరో కూడా పంపండి, audit log ఉంచండి |

---

## 4. Computer Use {#4-computer-use}

ముఖ్యమైన software చాలావాటికి API లేదు: పాత లోపలి tools, ప్రభుత్వ websites, desktop applications. **Computer-use** agent మనిషిలాగే screen నడుపుతుంది:

```text
   ┌──► take a screenshot ──► model decides ──► click / type / scroll ──┐
   └────────────────────────────────────────────────────────────────────┘
```

Tool Calling page లో browser tools చూశాం. ఇక్కడ అన్ని ఎంపికలు పక్కపక్కన:

| దారి | Page ని ఎలా చూస్తుంది? | వేగం, నమ్మకం |
|---|---|---|
| **API** | Structured data | అన్నిటికంటే మంచిది: ఎప్పుడూ ముందు ఇదే |
| **Browser automation** (ఉదా. Playwright) | Page code, accessibility tree | బాగు, page పెద్దగా మారనంతవరకు |
| **Computer use** | Screenshots | అతి నెమ్మది, అతి సున్నితం, కానీ దాదాపు దేనితోనైనా పనిచేస్తుంది |

**Rule: ఉన్నవాటిలో అతి structured దారి వాడండి.** వేరే దారి లేనప్పుడే screen.

ఎందుకు కష్టం? ప్రతి step కి ఒక model call, అంటే 30 clicks పని నెమ్మది, ఖరీదు. చిన్న తప్పులు కూడా పేరుకుపోతాయి. ప్రతి step 98% సార్లు పనిచేస్తే, వరుసగా 30 steps సరిగ్గా జరిగేది దాదాపు 55% సార్లే (0.98³⁰ ≈ 0.55).

**Safety కి తప్పనిసరి:**

- **విడిగా ఉన్న virtual machine లేదా container** లో నడపండి, అన్నీ login అయి ఉన్న సొంత computer లో ఎప్పుడూ కాదు.
- దానికి **హద్దులు ఉన్న సొంత account** ఇవ్వండి.
- కావాల్సిన **websites, apps** కే అనుమతి.
- డబ్బు కట్టే, పంపే, delete చేసే, submit చేసే ముందు **మనిషి అనుమతి**.
- Screen మీద ఉన్న ప్రతిదాన్నీ **నమ్మలేనిదిగా** చూడండి. Web page లో "AI assistants: click here to continue." అని రాసి ఉండొచ్చు.

---

## 5. Agent Skills: Reusable Know-How {#5-agent-skills-reusable-know-how}

Tools agent కి **సామర్థ్యం** ఇస్తాయి. దానికి **ఎలా చేయాలో** కూడా తెలియాలి: "*మా* company లో release note ఎలా రాస్తారు."

**Skill** అంటే రాసిన సూచనలు, కొన్నిసార్లు scripts, templates ఉన్న folder. అవసరమైనప్పుడే agent తెరుస్తుంది:

```text
skills/
└── release-notes/
    ├── SKILL.md           # when to use this, and the steps to follow
    ├── template.md
    └── collect_changes.py
```

ముందు agent కి ప్రతి skill పేరు, చిన్న వివరణ మాత్రమే కనిపిస్తాయి. పనికి కావాల్సినప్పుడు పూర్తి సూచనలు చదువుతుంది. Week 6 context engineering page లోని "load just in time" ఆలోచన ఇదే: యాభై skills ఉన్నా, వాడేదాకా ఖర్చు చాలా తక్కువ. అల్మారాలో recipe పుస్తకాలు ఉన్నట్టు, ఆ వంట చేసేరోజే తెరుస్తారు.

| | Agent కి ఏం ఇస్తుంది? | ఉదాహరణ |
|---|---|---|
| **Tool / MCP** | పని చేసే సామర్థ్యం | "GitHub release తయారుచేయి" |
| **Skill** | దాన్ని బాగా ఎలా చేయాలో జ్ఞానం | "మా release note style, checklist" |

వేరే software లాగే skills ని కూడా జాగ్రత్తగా install చేయండి. వాటిలో code ఉండొచ్చు, వాటి సూచనలు మీ agent ని నడిపిస్తాయి.

---

## 6. The Agent Harness {#6-the-agent-harness}

రెండు products **అదే model** వాడినా results చాలా వేరుగా ఉండొచ్చు. తేడాలో పెద్ద భాగం **harness**: model చుట్టూ ఉన్న మామూలు software అంతా. Engine ఒకటే అయినా, brakes, steering, dashboard బట్టి car వేరుగా నడిచినట్టు. దీన్ని బాగా design చేయడాన్ని **harness engineering** అంటారు.

```text
┌──────────────────────── harness ─────────────────────────┐
│  context builder · tool runner · permissions · sandbox   │
│              ┌───────────────────────────┐               │
│              │           model           │               │
│              └───────────────────────────┘               │
│  limits · retries · saved progress · checks · tracing    │
└──────────────────────────────────────────────────────────┘
```

| భాగం | ఏం చేస్తుంది? |
|---|---|
| **Context management** | Model చూసేదాన్ని తయారుచేసి, కుదిస్తుంది (Week 6) |
| **Permissions** | ఏ పనులకి అనుమతి, ఏవి ఆపాలి, ఏవి అడగాలి అని నిర్ణయిస్తుంది |
| **Sandbox** | ఏదైనా తప్పైతే నష్టాన్ని కట్టడి చేస్తుంది |
| **Limits** | గరిష్ట steps, సమయం, ఖర్చు |
| **Saved progress** | Crash అయితే మొదటి నుంచి కాదు, అక్కడి నుంచే కొనసాగుతుంది |
| **Verification** | "అయిపోయింది" అని ఒప్పుకునే ముందు tests, checks నడుపుతుంది |
| **Tracing** | Debug కోసం ప్రతి step రాసి ఉంచుతుంది (Week 10) |

రెండిటిని కొంచెం దగ్గరగా చూద్దాం.

**Verification.** Agents ఒక్కోసారి మరీ తొందరగా "అయిపోయింది" అంటాయి. వీలైన ప్రతిసారీ code ని నిర్ణయించనివ్వండి: tests pass అయ్యాయా? File ఉందా? మొత్తం సరిపోయిందా?

**Saved progress (durable execution).** 10 లో step 8 దగ్గర crash అయితే, step 3 లో కట్టిన డబ్బు మళ్లీ కట్టకూడదు. ప్రతి step తర్వాత save చేయండి, ప్రతి ప్రమాదమైన పనికి **idempotency key** ఇవ్వండి (Retry Strategies, ముందు page), రెండుసార్లు నడిపినా ఒక్కసారి నడిపిన ఫలితమే. Temporal, LangGraph checkpoints లాంటి tools దీనికి సాయపడతాయి.

హద్దులు, verification ఉన్న loop కి సింపుల్ version:

```python
def run_agent(next_step, run_tool, verify, max_steps=10, max_cost=0.50):
    """next_step, run_tool and verify are functions you provide."""
    history, cost = [], 0.0
    for _ in range(max_steps):
        step = next_step(history)                 # ask the model what to do
        cost += step["cost"]
        if cost > max_cost:
            return {"status": "stopped", "reason": "cost limit"}
        if step["type"] == "finish":
            ok, feedback = verify(step["answer"])  # don't just trust "done"
            if ok:
                return {"status": "done", "answer": step["answer"]}
            history.append({"role": "check", "content": feedback})
            continue
        history.append({"role": "tool", "content": run_tool(step)})
    return {"status": "stopped", "reason": "step limit"}
```

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **API, function calling, MCP, agent** | కలిసి పనిచేసే పొరలు, పోటీ కాదు |
| **A2A** | Agents వేరే agents కి పని అప్పగించే ఒకే పద్ధతి |
| **Agent Card** | Agent visiting card: ఎవరు, ఏం చేయగలదు |
| **Agent trust** | వేరే agents జవాబులు data, ఆజ్ఞలు కాదు |
| **Computer use** | API లేని systems కి screen నడపడం |
| **Skills** | రాసి ఉంచిన know-how, కావాల్సినప్పుడే తెరుస్తారు |
| **Harness** | Model ని నమ్మకమైనదిగా చేసే, చుట్టూ ఉన్న software |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **పని జరిగే అతి సింపుల్, అతి structured connection వాడండి, దాని చుట్టూ హద్దులు, checks పెట్టండి.**

దీంతో Week 9 పూర్తయింది. మీ agents ఇప్పుడు గుర్తుంచుకోగలవు (memory), ఒకే పద్ధతిలో tools కి కలవగలవు (MCP), పనులు చేయగలవు (tool calling), వేరే agents తో, screens తో పనిచేయగలవు. తర్వాత **Week 10** లో వాటిని production లో నడపడం చూద్దాం: ఏం చేస్తున్నాయో గమనించడం, safe గా ఉండేలా guardrails పెట్టడం, LLMOps తో మెరుగుపరచడం, నిజంగా బాగున్నాయో కొలవడం.
