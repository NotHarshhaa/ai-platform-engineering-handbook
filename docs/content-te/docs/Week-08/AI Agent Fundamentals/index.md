---
title: "AI Agent Fundamentals"
description: "జవాబు చెప్పడమే కాదు, పనులు చేసే AI: agent loop, reasoning, planning, tools, memory, single, multi-agent systems, సింపుల్ గా."
weight: 70
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ course లో ఇప్పటిదాకా AI ఎక్కువగా **జవాబులే చెప్పింది**. Week 6 లో LLM APIs పిలిచి, prompts రాశారు. Week 7 లో RAG తో, జవాబు ముందు model కి సరైన documents ఇచ్చారు. రెండిటిలోనూ కథ ఒకటే: ప్రశ్న లోపలికి, జవాబు బయటికి, అయిపోయింది.

Week 8 లో **agents** చూద్దాం: జవాబు చెప్పడమే కాదు, ఒక లక్ష్యం చేరడానికి **పనులు చేసే** AI systems.

రోజువారీ ఉదాహరణ:

- **Chatbot** అంటే బాగా తెలిసిన స్నేహితుడికి phone చేసి ప్రశ్న అడగడం. తెలిసింది చెప్తారు, అంతే.
- **Agent** అంటే పని తెలిసిన assistant కి **ఒక పని పూర్తి చేయమని** చెప్పడం. వాళ్లు వివరాలు వెతుకుతారు, కొన్ని calls చేస్తారు, calendar చూస్తారు, ఏదో తప్పుందని గమనిస్తారు, ఇంకో దారి ప్రయత్నిస్తారు, పని అయ్యాక తిరిగి వస్తారు.

Week 8 లో నాలుగు pages:

1. **AI Agent Fundamentals** (ఈ page): agent అంటే ఏంటి, లోపల ఎలా పనిచేస్తుంది.
2. **Agent Patterns**: agents ని సర్దడానికి పనిచేస్తాయని తేలిన designs (ReAct, planner/executor, router, supervisor, ఇంకా).
3. **Agent Frameworks**: agents కట్టడానికి వాడే libraries (LangGraph, CrewAI, OpenAI Agents SDK, ఇంకా).
4. **Building an AI Agent Step by Step**: మీరే ఒకటి రాస్తారు, ముందు మామూలు Python తో, తర్వాత LangGraph తో.

---

## 1. What is an AI Agent {#1-what-is-an-ai-agent}

**AI agent** అంటే ఒక ప్రశ్నకి ఒక జవాబు ఇవ్వడం మాత్రమే కాకుండా, **లక్ష్యం చేరడానికి తనంతట తానే పనులు చేయగల** AI system. "తనంతట తానే" అన్నదే ముఖ్యం: ప్రతి step మనిషి చెప్పరు, తర్వాత ఏం చేయాలో system నిర్ణయిస్తుంది.

ఉదాహరణకి మీరు *"రేపు వాతావరణం ఎలా ఉంటుంది?"* అని అడిగారు.

- **మామూలు chatbot** training data నుంచే చెప్పగలదు. వాతావరణం రోజూ మారుతుంది, కాబట్టి నమ్మకమైన జవాబు ఇవ్వలేదు.
- **Agent** తనకి ఇప్పటి forecast తెలియదని గమనిస్తుంది, weather tool వాడాలని **నిర్ణయిస్తుంది**, live weather service ని పిలుస్తుంది, result చదివి, నిజమైన, తాజా వివరాలతో జవాబు చెప్తుంది.

Chatbot కాకుండా agent అనడానికి కారణాలు:

| లక్షణం | అర్థం | ఉదాహరణ |
|---|---|---|
| **పనులు చేస్తుంది** | Text రాయడమే కాదు, **చేస్తుంది** | వెతుకుతుంది, లెక్కిస్తుంది, software ని పిలుస్తుంది |
| **Tools వాడుతుంది** | తనకి తెలిసినదాన్ని దాటి సామర్థ్యాలు | Calculator, search engine, code runner, company database |
| **నిర్ణయాలు తీసుకుంటుంది** | ఏ steps, ఏ వరుసలో అని ఎంచుకుంటుంది | వాతావరణం కంటే **ముందు** calendar చూడాలని నిర్ణయించడం |

"Agent" అనే మాటకి అందరూ ఒప్పుకున్న ఒకే అర్థం లేదు. ఒకటి రెండు tools ఉన్న సింపుల్ systems నీ, పెద్ద projects ప్లాన్ చేసి, నెలలపాటు గుర్తుపెట్టుకుని, వేరే agents తో పనిచేసే పెద్ద systems నీ అలాగే పిలుస్తారు. అన్నిటిలో ఉమ్మడి విషయం: **లక్ష్యం వైపు నిజమైన పనులు చేసే AI**.

---

## 2. AI Agent Architecture {#2-ai-agent-architecture}

Agent లోపల ఏముంటుంది? మధ్యలో **language model**, "మెదడు": లక్ష్యం అర్థం చేసుకుంటుంది, ఏం చేయాలో నిర్ణయిస్తుంది, results అర్థం చేసుకుంటుంది. కానీ model ఒక్కటే text మాత్రమే రాయగలదు. చుట్టూ సాయం చేసే భాగాలు కావాలి. మెదడు ఒక్కటే చాలదు, చేతులు, కళ్లు, జ్ఞాపకం కూడా ఉండాలి కదా:

```text
                ┌──────────────────────────────┐
                │   ORCHESTRATION / CONTROL     │
                │  (runs the loop, decides when │
                │   to call model vs. tools)    │
                └──────────────┬───────────────┘
                               │
     ┌─────────────┐    ┌──────┴──────┐    ┌──────────────┐
     │   MEMORY    │◄──►│  LANGUAGE   │◄──►│    TOOLS     │
     │ (what's     │    │   MODEL     │    │ (search, run │
     │  happened)  │    │  ("brain")  │    │  code, email)│
     └─────────────┘    └─────────────┘    └──────┬───────┘
                                                  │
                                           ┌──────┴───────┐
                                           │ ENVIRONMENT  │
                                           │ (browser,    │
                                           │  files, APIs)│
                                           └──────────────┘
```

- **Tools layer:** agent చేయడానికి అనుమతి ఉన్న పనులు: "web వెతుకు", "file చదువు", "code నడుపు", "email పంపు". ప్రతి tool కి స్పష్టమైన వివరణ ఉంటుంది, ఎప్పుడు, ఎలా వాడాలో model కి తెలియడానికి. (Week 9 లో tool calling లోతుగా.)
- **Memory:** పనిలో ఇప్పటిదాకా ఏం జరిగిందో, కొన్నిసార్లు పనుల మధ్య కూడా గుర్తుంచుకుంటుంది. లక్ష్యం మర్చిపోకుండా, చేసిందే మళ్లీ చేయకుండా. (Week 9 లో memory లోతుగా.)
- **Orchestration (control layer):** అన్నిటినీ నడిపే "wiring". Model ని ఎప్పుడు పిలవాలి, tool ఎప్పుడు నడపాలి, results ఎప్పుడు తిరిగి ఇవ్వాలి, పని ఎప్పుడు అయిపోయిందో నిర్ణయిస్తుంది.
- **Environment:** agent పనిచేసే ప్రపంచం: browser, file system, company systems, లేదా sandbox లో ఉన్న coding చోటు.

ఇవన్నీ కలిస్తే మామూలు model చేయలేనిది agent చేయగలదు: training data దాటి సమాచారం తెచ్చుకోవడం, ఏం చేయాలో నిర్ణయించడం, **చేయడం**, ఏం జరిగిందో చూడటం, దాన్ని బట్టి తర్వాత step నిర్ణయించడం.

---

## 3. Agent Loop {#3-agent-loop}

**Agent loop** అంటే పనిచేసేటప్పుడు agent మళ్లీ మళ్లీ తిరిగే చక్రం. ప్రతి agent గుండె చప్పుడు ఇదే, ఈ page లో మిగతావి దాదాపు అన్నీ దీని లోపల ఎక్కడో సరిపోతాయి.

```text
   ┌──► Observe (goal + what's happened so far)
   │        │
   │        ▼
   │     Decide (what to do next)
   │        │
   │        ▼
   │     Act (call a tool)
   │        │
   │        ▼
   └─── Observe the result
            │
   (repeat until the goal is done or a limit is hit)
```

లక్ష్యం చేరిందని agent అనుకున్నప్పుడు, లేదా safety హద్దు (గరిష్ట steps లాంటిది) తగిలినప్పుడు loop ఆగుతుంది, ఎప్పటికీ తిరుగుతూ ఉండకుండా.

ఉదాహరణ. మీరు అడిగారు: *"నా flight కి ఎన్ని రోజులు ఉంది, అక్కడ jacket కావాలా?"*

| Step | Agent ఆలోచన | పని | Result |
|---|---|---|---|
| 1 | "ముందు flight తేదీ కావాలి." | `check_calendar("flight")` | 24 March న Oslo కి flight, ఇంకా 12 రోజులు |
| 2 | "ఇప్పుడు ఆ సమయంలో Oslo వాతావరణం కావాలి." | `get_forecast("Oslo", "24 March")` | 2°C, గాలి |
| 3 | "కావాల్సినవన్నీ ఉన్నాయి." | చివరి జవాబు రాయడం | "మీ flight కి ఇంకా 12 రోజులు. వెచ్చని jacket పెట్టుకోండి, Oslo లో దాదాపు 2°C ఉంటుంది." |

Chatbot కి జవాబు చెప్పడానికి **ఒక్కటే ఛాన్స్**. Agent ఎన్నిసార్లు కావాలంటే అన్నిసార్లు సమాచారం తెచ్చుకుని, చేసి, చూసి, మార్చుకోవచ్చు.

Code లో అసలు loop ఎంత సింపుల్ గా ఉంటుందో చూడండి:

```python
def run_agent(goal, max_steps=10):
    history = [{"role": "user", "content": goal}]
    for step in range(max_steps):               # safety limit
        decision = llm.decide(history, tools=TOOLS)
        if decision.is_final_answer:
            return decision.text                # goal reached
        result = run_tool(decision.tool, decision.args)
        history.append(decision.as_message())   # what it decided
        history.append(tool_result(result))     # what happened
    return "Stopped: step limit reached."
```

మూడో page లోని ప్రతి agent framework లోపల, దీనికే ఇంకా శక్తివంతమైన version ఉంటుంది.

---

## 4. Perception {#4-perception}

**Perception** అంటే agent తన పరిస్థితి గురించి సమాచారం ఎలా తీసుకుంటుందో. Agent కి కళ్లు, చెవులు ఇవే.

Agent కి తెలిసేవి:

- User ఇచ్చిన **లక్ష్యం లేదా సూచన**.
- **Tool results:** search result, file లోని విషయం, API జవాబు.
- **Environment ఇప్పుడు ఎలా ఉందో:** repository లోని code, లేదా చూస్తున్న web page లో ఏముందో.

ముఖ్యమైన విషయం: agent కి తెలిసేది **మనిషి కంటే చాలా తక్కువ**. మనిషికి చుట్టూ ఉన్నవి ఎప్పుడూ తెలుస్తూ ఉంటాయి: పక్కవాళ్ల మాటలు, టైమ్ ఎంతైంది, గదిలో వాతావరణం. Agent కి స్పష్టంగా ఇచ్చింది, లేదా తను కావాలని తెచ్చుకున్నది **మాత్రమే** తెలుసు.

Debug చేసేటప్పుడు ఇది చాలా పనికొస్తుంది:

> Agent చెడ్డ నిర్ణయం తీసుకుంటే, చాలాసార్లు కారణం **ఆలోచించలేకపోవడం** కాదు, మనిషికి సహజంగా తెలిసే ఏదో సమాచారం దానికి **లేకపోవడం**.

ఉదాహరణకి, scheduling agent వేరే time zone లో ఉన్న colleague కి ఉదయం 9 కి meeting పెట్టింది. దీన్ని సరిచేయడానికి, ప్రతి ఒక్కరి time zone చెప్పే tool ఇస్తే చాలొచ్చు.

---

## 5. Reasoning {#5-reasoning}

**Reasoning** అంటే ఏం చేయాలో నిర్ణయించే ముందు agent సమస్య గురించి ఆలోచించడం: logic చూడటం, ఎంపికలు తూచడం, ఒక ముగింపుకి రావడం. తెలుసుకున్నదాన్ని, తర్వాత చేసేదానితో కలిపేది ఇదే.

LLM agents లో మామూలుగా model తన ఆలోచనని step by step రాసి, తర్వాత పని చేస్తుంది. ఇదే **chain of thought**. నేరుగా జవాబుకి దూకకుండా ముందు logic చూస్తే models చాలా మెరుగైన నిర్ణయాలు తీసుకుంటాయి:

```text
Thought: The user asked if the API outage affected EU customers.
         The status page says the outage was in us-east-1 only.
         But EU customers might call services hosted in us-east-1.
         I should check which region the EU checkout service uses
         before answering.
```

(చాలా కొత్త **reasoning models** జవాబు ముందు ఈ step by step ఆలోచనని లోపలే చేస్తాయి, కానీ ఆలోచన అదే.)

మంచి reasoning అంటే:

- క్లిష్టమైన పరిస్థితిని చిన్న ముక్కలుగా చేయడం,
- తర్వాత చేయగల పనులని పోల్చడం,
- అనుకోనిది, ఒకదానికొకటి సరిపోనిది జరిగితే గమనించి, ఎందుకో కనిపెట్టడం,
- లక్ష్యం, తెలుసుకున్నది, తర్వాత జరగాల్సింది, అన్నిటినీ కలపడం.

**Reasoning, planning తేడా:** reasoning అంటే **తర్వాత** step గురించి అప్పటికప్పుడు ఆలోచించడం. Planning అంటే ముందే **steps వరుస** గీసుకోవడం. అదే ఇప్పుడు.

---

## 6. Planning {#6-planning}

**Planning** అంటే ఎప్పుడూ తర్వాత ఒక్క పని మాత్రమే నిర్ణయించడం కాకుండా, లక్ష్యం చేరడానికి కావాల్సిన steps ని ముందే ఆలోచించి పెట్టుకోవడం.

రెండు పద్ధతులు పోల్చండి:

| Plan లేకుండా (reactive) | Plan తో |
|---|---|
| ప్రతిసారీ తర్వాత step మాత్రమే నిర్ణయిస్తుంది | ముందు మొత్తం దారి గీసుకుంటుంది |
| ముందుకి వెనక్కి తిరగొచ్చు, ఒక step ని ఆలస్యంగా గుర్తుచేసుకోవచ్చు | ఏం కావాలి, ఏ వరుసలో అని తెలుసు |
| Map లేకుండా ప్రతి మలుపు దగ్గర నిర్ణయిస్తూ నడపడం | బయల్దేరే ముందే దారి, ఆగే చోట్లు అనుకోవడం |

Planning వల్ల agent వరుసగా ఉంటుంది, అనవసరమైన పనులు తగ్గుతాయి, **ఏది దేని మీద ఆధారపడిందో** గమనిస్తుంది. ఉదా. రెండు data sources తెచ్చేదాకా report రాయలేమని తెలుస్తుంది.

కానీ మంచి plan అంటే రాతి మీద గీత కాదు. మధ్యలో కొత్త విషయం తెలిస్తే agent **plan మార్చుకోవాలి**. మంచి agents plan ని మార్చుకోగల దారిగా చూస్తాయి, ఏం జరిగినా పాటించాల్సిన ఆజ్ఞగా కాదు. ఆ వెసులుబాటు **reflection** నుంచి వస్తుంది, కాసేపట్లో చూద్దాం.

---

## 7. Acting {#7-acting}

**Acting** అంటే ఆలోచన **పనిగా** మారే step: నిజంగా ఒక tool ని పిలవడం. Search నడుస్తుంది, code నడుస్తుంది, file రాస్తుంది, email వెళ్తుంది. ఇప్పటిదాకా అంతా లోపలి ఆలోచనే. Acting కి agent బయట నిజమైన ప్రభావం ఉంటుంది.

రెండు ముఖ్యమైన విషయాలు:

- **పనులు స్పష్టంగా చెప్పి ఉండాలి.** ప్రతి tool కి inputs ఏ format లో, అది ఏం చేస్తుందో స్పష్టమైన వివరణ ఉంటేనే model సరిగ్గా వాడగలదు. మసక tool అంటే మసక, fail అయ్యే పనులు.
- **అన్ని పనుల ప్రమాదం ఒకేలా ఉండదు:**

  | తక్కువ ప్రమాదం (వెనక్కి తీసుకోవడం సులువు, లేదా ప్రభావం లేదు) | ఎక్కువ ప్రమాదం (వెనక్కి తీసుకోవడం కష్టం, లేదా అసాధ్యం) |
  |---|---|
  | Web వెతకడం | Email పంపడం |
  | File చదవడం | File delete చేయడం |
  | చదవడానికి మాత్రమే ఉన్న database query | కొనడం, డబ్బు కట్టడం |

మంచి agents ఎక్కువ ప్రమాదం ఉన్న పనులకి అదనపు రక్షణ పెడతాయి, చాలాసార్లు ముందు **మనిషి ఒప్పుకోవాలి** అని. ఒక తప్పు వాక్యం చిన్న సమస్య. వెనక్కి తీసుకోలేని ఒక తప్పు పని నిజమైన నష్టం.

---

## 8. Reflection {#8-reflection}

**Reflection** అంటే agent ఇప్పటిదాకా చేసినదాన్ని వెనక్కి తిరిగి చూసి అడగడం: *ఇది పనిచేస్తోందా? నా plan ఇంకా సరైనదేనా? నిజంగా అయిపోయిందా?*

Reflection లేకపోతే agents ఈ ఉచ్చుల్లో పడతాయి:

- fail అయిన అదే పనిని మళ్లీ మళ్లీ చేయడం,
- స్పష్టంగా పనిచేయని plan నే పట్టుకుని వెళ్లడం,
- పని పూర్తవ్వకుండానే "అయిపోయింది!" అనడం.

మామూలుగా model తనని తానే ఇలా అడుగుతుంది:

- చివరి పని నేను అనుకున్న result ఇచ్చిందా?
- నిజంగా ముందుకి వెళ్తున్నానా, ఇరుక్కుపోయానా?
- తెలుసుకున్నదాన్ని బట్టి plan మార్చాలా?
- లక్ష్యం **పూర్తిగా** చేరానా?

```text
Reflection: I searched for "Q3 revenue" three times and got the same
            press release each time. Repeating the search won't help.
            I should query the finance database directly instead.
```

కొన్ని agents లో **దీనికోసమే విడి steps** ఉంటాయి, కొన్ని పనుల తర్వాత ఆగి ఎంతవరకు వచ్చామో చూసుకుంటాయి. పొడవైన, క్లిష్టమైన పనుల్లో ఇది నమ్మకాన్ని బాగా పెంచుతుంది. (తర్వాత page లో ఇదే **Reflection pattern**.)

---

## 9. Memory {#9-memory}

**Memory** అంటే కాలంతో సమాచారాన్ని ఉంచుకుని వాడుకోగలగడం. రెండు పెద్ద రకాలు:

| రకం | ఏం ఉంటుంది? | ఉదాహరణ |
|---|---|---|
| **Short-term (working) memory** | **ఇప్పటి** పని గురించి అంతా: లక్ష్యం, చేసిన పనులు, results | "Logs ముందే చూశా, timeout కనిపించింది." |
| **Long-term memory** | వేరు వేరు sessions **మధ్య** ఉంచుకున్నది | "ఈ user కి చిన్న జవాబులు ఇష్టం." |

Short-term memory లేకపోతే పని సగంలోనే ఏం చేస్తున్నామో మర్చిపోతుంది. Long-term memory వల్ల మాటల మధ్య పనికొచ్చేవి గుర్తుంటాయి, రోజూ వచ్చే customer కి ఏ tea ఇష్టమో గుర్తున్న tea shop లాగా.

Long-term memory ని చాలాసార్లు Week 7 లో RAG కి నేర్చుకున్న **vector database, semantic search** పద్ధతులతోనే కడతారు. Agent తన పాత విషయాల్లో వెతికి, సంబంధం ఉన్నవి మాత్రం తెచ్చుకుంటుంది, అన్నీ మోసుకుని తిరగదు.

ఎంత ఉంచాలో ఒక balance:

- **మరీ తక్కువ** memory → మర్చిపోయే, చెప్పిందే చెప్పే agents.
- Prompt లో **మరీ ఎక్కువ** memory కుక్కితే → context window హద్దులు, ఎక్కువ token ఖర్చు (Week 6), ముఖ్యమైనవి చెత్తలో దాగిపోవడం.

Week 9 లో memory systems చాలా లోతుగా.

---

## 10. Environment {#10-environment}

**Environment** అంటే agent పనిచేసే ప్రపంచం: ఏం చూడగలదు, దేని మీద పనిచేయగలదు.

| Agent రకం | దాని environment |
|---|---|
| Coding agent | Code repository, terminal: files చదవడం, code రాయడం, commands నడపడం |
| Web browsing agent | నిజమైన browser: links click చేయడం, forms నింపడం, pages చదవడం |
| Customer service agent | Support tickets system, knowledge base |
| Research agent | Internet, search, pages చదివే tools ద్వారా |

ఇది చాలా ముఖ్యం, ఎందుకంటే **environment ఎంత అనుమతిస్తే agent అంతే చేయగలదు**. తన code ని **నడిపి test చేయగల** coding agent తన పని తనే check చేసుకుంటుంది. చేయలేనిది ఆలోచన మీద మాత్రమే ఆధారపడాలి, అది పెద్ద లోటు.

అదే సమయంలో, అవసరమైన చోట environments ని **sandbox** లో పెట్టాలి, కట్టడి చేయాలి. అప్పుడు తప్పులు ఆ పని దాటి నష్టం చేయవు. Driving నేర్చుకునేవాళ్లని ముందు ఖాళీ ground లో నడపనిచ్చినట్టు. ఉదా. coding agent production systems కి అందకుండా ఒక container (Week 1) లో పనిచేయొచ్చు.

---

## 11. Agent Lifecycle {#11-agent-lifecycle}

**Agent loop** అంటే observe → decide → act ఒక్క చక్రం. **Agent lifecycle** దూరం నుంచి చూసి, ఒక పని మొదలు నుంచి చివరిదాకా చూపిస్తుంది:

1. **Initialization.** Agent కి లక్ష్యం, context, tools, environment అందుతాయి.
2. **Working phase.** Agent loop మళ్లీ మళ్లీ నడుస్తుంది (perceive, reason, plan, act, reflect), memory పెరుగుతూ.
3. **Termination.** వీటిలో ఏదో కారణంతో పని ముగుస్తుంది:
   - ✅ లక్ష్యం చేరిందని agent నిర్ణయించింది.
   - ⏱️ హద్దు తగిలింది (గరిష్ట steps, సమయం, budget).
   - ❌ కోలుకోలేని error వచ్చింది.
   - 🧑 మనిషి ఆపారు, దారి సరిచేయడానికి, లేదా ఇంత చాలు అని.
4. **Wrap-up.** ఏం చేసిందో చెప్పి, results చూపించి, పనికొచ్చేది long-term memory లో దాచొచ్చు.

ముఖ్యమైన పాఠం: **అంతా బాగా జరిగినప్పుడే కాదు, తప్పు జరిగినప్పుడు ఏం అవ్వాలో కూడా design చేయండి.** ఎప్పుడూ హద్దులు (steps, సమయం, ఖర్చు), "అయిపోయింది" అంటే ఏంటో స్పష్టంగా పెట్టండి. అప్పుడు తికమకపడిన agent ఎప్పటికీ నడుస్తూ, నిశ్శబ్దంగా డబ్బు తగలబెట్టదు.

---

## 12. Single Agent Systems {#12-single-agent-systems}

**Single agent system** లో ఒకే agent పనిని మొదటి నుంచి చివరిదాకా చేస్తుంది, తన ఆలోచన, tools, memory తో, వేరే agents లేకుండా.

ఇదే **అతి సింపుల్, అతి మామూలు** design, చాలామంది అనుకున్నదానికంటే ఎక్కువ పనులకి సరిపోతుంది. మంచి tools ఉన్న ఒక్క agent web వెతికి research ప్రశ్నలకి జవాబు చెప్పగలదు, code రాసి debug చేయగలదు, చాలా steps ఉన్న పని నడపగలదు.

ఇక్కడే ఎందుకు మొదలుపెట్టాలి?

- నిర్ణయాలన్నీ తీసుకునే **ఒకే "మెదడు"**.
- చూడటానికి **ఒకే వరుస** ఆలోచన, memory.
- **Debug చాలా సులువు:** ఏదైనా తప్పైతే చూడాల్సిన చోటు ఒక్కటే.

చాలా నిజమైన apps కి, మంచి tools తో బాగా design చేసిన ఒక్క agent చాలు.

---

## 13. Multi-Agent Systems {#13-multi-agent-systems}

**Multi-agent system** లో కొన్ని agents కలిసి పనిచేస్తాయి. ఒక్కోదానికి తన పాత్ర, దృష్టి, tools, అందరూ కలిసి పెద్ద లక్ష్యం వైపు.

మనుషులు పెద్ద పనులు చేసే తీరే ఇది. ఇల్లు కట్టడానికి ఒక్కరే అన్నీ చేయరు: మేస్త్రీ, electrician, plumber, painter వేరు వేరు.

మామూలుగా ఒక **manager (coordinator) agent** లక్ష్యాన్ని చిన్న పనులుగా చేసి, నిపుణులకి ఇస్తుంది:

```text
                Manager agent: "Write a market report on electric bikes"
               /                    |                         \
   Research agent           Writing agent              Fact-check agent
  (finds data and sources)  (drafts the report)        (verifies every claim)
```

వేరే designs లో agents **సమానంగా** పనిచేస్తాయి: నేరుగా మాట్లాడుకోవడం, వాదించుకోవడం, ఒకరి పని ఒకరు చూడటం. (తర్వాత page లో ఈ patterns వివరంగా.)

| లాభాలు | ఖర్చులు |
|---|---|
| **నైపుణ్యం:** ఒకే పని మీద దృష్టి ఉన్న agents చాలాసార్లు బాగా చేస్తాయి | **కలిసి పనిచేయడంలో ఇబ్బంది:** ఒకరినొకరు తప్పుగా అర్థం చేసుకోవచ్చు, తలా ఒక దిక్కు వెళ్లొచ్చు |
| **ఒకేసారి పని:** చిన్న పనులు పక్కపక్కనే నడుస్తాయి | **ఎక్కువ ఖర్చు:** చాలా ఎక్కువ model calls |
| | **Debug కష్టం:** చూడటానికి ఒకే స్పష్టమైన ఆలోచన వరుస లేదు |

**సులువైన rule:** ఒక్క agent తో మొదలుపెట్టండి. నైపుణ్యాలు, లేదా ఒకేసారి పని నిజంగా లాభం ఇస్తేనే చాలా agents కి వెళ్లండి. Multi-agent మొదటి ఎంపిక కాకూడదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Agent** | జవాబులు మాత్రమే కాదు, లక్ష్యం వైపు పనులు చేసే AI |
| **Architecture** | Model (మెదడు) + tools + memory + orchestration + environment |
| **Agent loop** | Observe → decide → act → result చూడు, మళ్లీ మళ్లీ |
| **Perception** | ఇచ్చింది, తెచ్చుకున్నది మాత్రమే agent కి తెలుసు |
| **Reasoning** | చేసే ముందు step by step ఆలోచన |
| **Planning** | Steps ముందే గీసుకోవడం, అవసరమైతే మార్చడం |
| **Acting** | నిజమైన ప్రభావం ఉంటుంది, ప్రమాదమైన పనులకి రక్షణ పెట్టండి |
| **Reflection** | "ఇది పనిచేస్తోందా? నిజంగా అయిపోయిందా?" |
| **Memory** | ఈ పనికి short-term, sessions మధ్య long-term |
| **Environment** | Agent చూడగలిగేది, ముట్టుకోగలిగేది, అవసరమైన చోట sandbox |
| **Lifecycle** | మొదలు → loop → ఆగడం (హద్దులతో) → ముగింపు |
| **Single vs. multi-agent** | సింపుల్ గా మొదలు, నిజంగా లాభం ఉంటేనే ఇంకా agents |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **agent అంటే tools, memory, హద్దులు ఉన్న ఒక loop లో నడిచే model.** ఈ బొమ్మ మనసులో ఉంటే ఏ agent ని చూసినా అర్థమవుతుంది.

తర్వాత **Agent Patterns** లో agents ని సర్దడానికి పనిచేస్తాయని తేలిన, మళ్లీ మళ్లీ వాడుకోగల దారులు చూద్దాం: ReAct, planner/executor, router, supervisor, human-in-the-loop. ప్రతి design ని మొదటి నుంచి మీరే కనిపెట్టక్కర్లేదు.
