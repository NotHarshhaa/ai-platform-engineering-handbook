---
title: "Agent Patterns"
description: "Agents ని సర్దే దారులు: ReAct, planner-executor, router, supervisor, reflection, human-in-the-loop, workflows కి agents కి తేడా."
weight: 71
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో agent అంటే ఏంటి, దాని loop ఎలా నడుస్తుందో చూశాం. ఈ page లో **agent patterns**: agents ని సర్దడానికి పనిచేస్తాయని తేలిన, మళ్లీ మళ్లీ వాడుకోగల దారులు.

Patterns ని వంట recipes లా ఊహించుకోండి. ప్రతి వంటకాన్ని మొదటి నుంచి కనిపెట్టొచ్చు, కానీ చాలామంది తెలిసినవాటితో (వేపుడు, పులుసు, పప్పు) మొదలుపెట్టి తమకి తగ్గట్టు మార్చుకుంటారు. Agents కూడా అంతే. కొత్త సమస్య వస్తే ఇలా అడగొచ్చు: *"ఇది router సమస్యా? Planner/executor సమస్యా? మధ్యలో మనిషి కావాలా?"*

ఈ page లోని patterns మూడు గుంపులు:

| గుంపు | Patterns | ఏ ప్రశ్నకి జవాబు? |
|---|---|---|
| **ఒక్క agent ఎలా ఆలోచిస్తుంది** | ReAct, Planner, Executor, Reflection | Agent పనిని ఎలా చేసుకుంటూ వెళ్లాలి? |
| **కొన్ని agents ఎలా కలిసి పనిచేస్తాయి** | Router, Supervisor, Debate, Swarm, Hierarchical | పనిని ఎలా పంచాలి, ఎలా కలపాలి? |
| **Agents ఎప్పుడు, ఎలా safe గా నడుస్తాయి** | Human-in-the-loop, Event-driven | మనిషి ఎప్పుడు రావాలి, agent ని ఏది మొదలుపెడుతుంది? |

Patterns ని **కలపొచ్చు** (చాలాసార్లు కలుపుతారు కూడా). ఉదా. ముందు router, దాని వెనక supervisor, దాని workers ReAct వాడుతూ, ప్రమాదమైన పనులకి మనిషి అనుమతి.

---

## 1. ReAct Pattern {#1-react-pattern}

**ReAct** అతి ముఖ్యమైన agent patterns లో ఒకటి. పేరులో **Re**asoning, **Act**ing రెండూ కలిశాయి. ఏ పనీ చేయకుండా ఆలోచించడమే కాదు, ఆలోచించకుండా చేయడమే కాదు, రెండిటినీ ఒక loop లో **మార్చి మార్చి** చేస్తుంది:

1. **Reason:** తర్వాత ఏం చేయాలో చిన్న ఆలోచన రాయడం.
2. **Act:** ఒక పని చేయడం, tool పిలవడం లాంటిది.
3. **Observe:** result చదవడం.
4. **Repeat:** చూసినదాన్ని తర్వాత ఆలోచనలో వాడటం.

ReAct trace ఇలా ఉంటుంది:

```text
Question: Is it a good day for a picnic in Paris?

Thought:  I need the current weather in Paris.
Action:   get_weather(city="Paris")
Observation: Light rain, 14°C, clearing after 3pm.

Thought:  It's raining now but clears later. An afternoon picnic might work.
          I'll check the hourly forecast to be sure.
Action:   get_hourly_forecast(city="Paris")
Observation: 3pm–7pm: dry, 17°C.

Thought:  I have enough to answer.
Answer:   Not this morning, since it's raining. But from 3pm it should be dry
          and around 17°C, so a late-afternoon picnic looks good.
```

ఎందుకు ఇంత బాగా పనిచేస్తుంది? తెలియని పనిని ఆలోచించే మనిషి చేసే తీరే ఇది: కొంచెం ఆలోచించు, ఏదో ప్రయత్నించు, ఏమైందో చూడు, మార్చుకో. కొత్త phone settings ఒక్కోటి నొక్కి చూసి నేర్చుకున్నట్టు. అందుకే result చూడకుండా అన్నీ ముందే ప్లాన్ చేసే, లేదా స్పష్టంగా ఆలోచించకుండా పనిచేసే పాత designs కంటే ReAct agents ఎక్కువ నమ్మకమైనవి.

అర్థం చేసుకోవడం సులువు, బాగా పనిచేస్తుంది, అందుకే అందరికీ **మొదటి ఎంపిక** అయింది. చాలా వేరే patterns కూడా ఈ ఆలోచించు, చేయి loop మీదే కట్టినవి.

---

## 2. Planner Pattern {#2-planner-pattern}

ReAct లాంటి step by step పద్ధతుల్లో ఉన్న ఒక బలహీనతని **Planner pattern** సరిచేస్తుంది. Agent ఎప్పుడూ **తర్వాత** step గురించే ఆలోచిస్తే, అటూ ఇటూ తిరగొచ్చు, వెనక్కి రావాల్సి రావొచ్చు, ఒక step ఇంకోదాని మీద ఆధారపడిందని గమనించకపోవచ్చు.

Planner pattern లో agent (లేదా దీనికోసమే ఉన్న planning భాగం) ఏదీ చేయకముందే **పూర్తి plan** రాస్తుంది:

```text
Goal: "Write a summary of last month's customer complaints, grouped by theme."

Plan:
  1. Fetch all complaint tickets from last month.
  2. Group them by theme (billing, shipping, product quality, other).
  3. Count tickets in each group, and pick 2 representative examples each.
  4. Write the summary.
```

ఇంటి దగ్గరే సరుకుల జాబితా రాసుకుని shop కి వెళ్లినట్టు. లేకపోతే కనిపించింది తీసుకుంటూ, మర్చిపోయినదాని కోసం మళ్లీ మళ్లీ వెనక్కి వస్తారు.

ముందే ప్లాన్ చేస్తే పని మొత్తం ఆకారం మొదట్లోనే కనిపిస్తుంది: ఏది దేని మీద ఆధారపడింది, ఏది విడిగా జరగొచ్చు. కానీ మంచి plan మారకూడనిది కాదు. పని జరుగుతూ కొత్తవి తెలిసేకొద్దీ మామూలుగా **మారుస్తారు**. Plan దిక్కు చూపించాలి, బోను కాకూడదు.

---

## 3. Executor Pattern {#3-executor-pattern}

**Executor pattern** Planner కి సహజమైన జోడీ. రెండూ కలిసే ఎక్కువగా వాడతారు, అందుకే **planner/executor** అని ఒకే pattern గా పిలుస్తారు:

- **Planner** **ఏం** చేయాలి, ఏ వరుసలో అని నిర్ణయిస్తుంది.
- **Executor** ఒక్కో step ని **చేసి చూపిస్తుంది**.

మనుషుల team లాంటిదే: project manager plan ఇస్తారు, team లో వాళ్లు పని చేస్తారు. Agent system లో planner steps జాబితా ఇస్తుంది, executor (ఒక్కోసారి వేరే ప్రత్యేకమైన agent, లేదా కొన్ని) ఒక్కో step తీసుకుని, కావాల్సిన tools పిలిచి, result ఇస్తుంది.

```text
Planner ──► [Step 1, Step 2, Step 3, Step 4]
                 │
                 ▼
          Executor runs Step 1 ──► result
          Executor runs Step 2 ──► result
          ...
                 │
                 ▼
     (Planner may revise the remaining steps based on results)
```

విడగొట్టడం వల్ల లాభాలు:

- **Planner** వివరాల్లో తప్పిపోకుండా వ్యూహం మీద దృష్టి పెడుతుంది ("ఏం జరగాలి?").
- **Executor** మొత్తం plan తలలో పెట్టుకోకుండా, స్పష్టమైన ఒక్క step ని నమ్మకంగా చేస్తుంది.
- **Debug సులువు:** "plan బాలేదా, లేక ఒక step సరిగ్గా చేయలేదా?" అని అడగొచ్చు.
- **ఖర్చు తగ్గొచ్చు:** కొన్ని teams planning కి గట్టి model, సింపుల్ steps కి చౌకైన, fast model వాడతాయి.

---

## 4. Router Pattern {#4-router-pattern}

ప్రతి request ని ఒకేలా చూడక్కర్లేదు. **Router pattern** ముందు ఒక "router" పెడుతుంది. వచ్చిన ప్రతి request చూసి **సరైన దారికి** పంపుతుంది: ఒక tool, ఒక ప్రత్యేకమైన agent, లేదా ఒక model.

పెద్ద hospital లో reception లాంటిది. అందరినీ ఒకే doctor దగ్గర నిలబెట్టకుండా, ఎవరు ఏ department కి వెళ్లాలో చెప్తారు.

ఉదాహరణ: customer support system కి మూడు పూర్తిగా వేరు ప్రశ్నలు వచ్చాయి:

```text
                        ┌──► "What are your opening hours?"
                        │      → Fast, cheap model answers from FAQ
                        │
Incoming ──► ROUTER ────┼──► "My router keeps dropping Wi-Fi"
question                │      → Technical troubleshooting agent (diagnostic tools)
                        │
                        └──► "I was charged twice this month"
                               → Billing agent (access to payment records, stricter rules)
```

Router మామూలుగా ఒక చిన్న, fast model call, లేదా classifier. `"faq"`, `"technical"`, `"billing"` లాంటి రకం పేరు తిరిగి ఇస్తుంది.

ఎందుకు విలువైనది?

- **ఖర్చు, వేగం:** సింపుల్ ప్రశ్నలకి అతి శక్తివంతమైన (ఖరీదైన) దారి అక్కర్లేదు.
- **నాణ్యత:** billing గొడవలని, అన్నీ చేసే మామూలు agent కంటే billing కోసమే ఉన్న agent బాగా చూస్తుంది.
- **Safety:** డబ్బు కట్టే tools billing దారికి మాత్రమే అందుతాయి.

---

## 5. Supervisor Pattern {#5-supervisor-pattern}

**Supervisor pattern** చాలా agents ని **manager, team** లాగా సర్దుతుంది. Supervisor తనే పని చేయక్కర్లేదు. కలుపుతుంది, పని అప్పగిస్తుంది, check చేస్తుంది.

ఎలా?

1. Supervisor కి మొత్తం లక్ష్యం వస్తుంది.
2. దాన్ని ముక్కలు చేసి, నిపుణులైన **worker** agents కి **అప్పగిస్తుంది**.
3. Results గమనిస్తుంది. ఒక worker ఇచ్చింది ఇంకొకరికి ఇవ్వొచ్చు, లేదా మళ్లీ చేయమని వెనక్కి పంపొచ్చు.
4. అన్నీ కలిపి చివరి result చేస్తుంది.

```text
                 SUPERVISOR
           (plans, delegates, checks)
           /          |           \
   Researcher      Coder       Tester
```

(తర్వాత page లో frameworks లో ఇదే చూస్తారు: CrewAI లో manager ఉన్న "crew", LangGraph supervisor examples. ఇక్కడ ఏ framework తోనూ సంబంధం లేని మామూలు pattern చూస్తున్నాం.)

పని స్పష్టంగా వేరు వేరు నైపుణ్యాలుగా విడిపోతే ఇది బాగా పనిచేస్తుంది. అన్నీ చేసే ఒక్కరి కంటే, ఎవరూ చూసుకోని గుంపు కంటే, అందరినీ కలిపే ఒక "మెదడు" ఉంటే result ఒకదానికొకటి సరిపోయేలా వస్తుంది. పెళ్లి పనుల్లో అందరికీ పని చెప్పే పెద్ద లాగా.

**ఇబ్బంది:** supervisor అతి కీలకం అవుతుంది. పని సరిగ్గా అప్పగించకపోయినా, results సరిగ్గా కలపకపోయినా, ప్రతి worker తన పని బాగా చేసినా చివరి output పాడవుతుంది.

---

## 6. Reflection Pattern {#6-reflection-pattern}

ముందు page లో reflection ని ఒక ఆలోచనగా చూశాం. **Reflection pattern** దాన్ని ఒక స్పష్టమైన, మళ్లీ వాడుకోగల design చేస్తుంది: agent ఏదైనా తయారుచేశాక **తన పని తనే చూసుకునే** విడి step.

పని అయ్యాక (జవాబు, code, plan, draft), agent, లేదా విడిగా ఉన్న **critic** భాగం, అసలు లక్ష్యంతో పోల్చి తప్పులు, ఖాళీలు, మెరుగుపరచగలిగేవి వెతుకుతుంది. తర్వాతే "పూర్తయింది" అంటుంది.

```text
Generate draft ──► Critique ──► Revise ──► (critique again?) ──► Final
```

సింపుల్ ఉదాహరణ:

```text
Draft:     "def average(nums): return sum(nums) / len(nums)"
Critique:  This crashes with ZeroDivisionError if nums is empty.
Revised:   "def average(nums): return sum(nums) / len(nums) if nums else 0.0"
```

Exam paper ఇచ్చే ముందు ఒకసారి మళ్లీ చదివినట్టు. అప్పుడే వదిలేసిన ప్రశ్న, తప్పు లెక్క కనిపిస్తాయి.

ముఖ్యంగా రాత, coding లో ఇది నాణ్యతని బాగా పెంచుతుంది. పోల్చడానికి స్పష్టమైనది ఏదైనా ఉంటే critique అతి బాగా పనికొస్తుంది: test results, style guide, అసలు అడిగినవి.

---

## 7. Debate Pattern {#7-debate-pattern}

**Debate pattern** reflection ని **చాలా agents** కి విస్తరిస్తుంది. ఒక్క agent తన పని తనే చూసుకోవడం కాదు, రెండు లేదా ఎక్కువ agents వేరు వేరు వైపుల నుంచి వాదిస్తాయి, ఒక్కరి కంటే మంచి జవాబు కోసం.

ఎలా?

1. Agent A ఒక జవాబు చెప్తుంది, లేదా ఒక దారి కోసం వాదిస్తుంది.
2. Agent B దాన్ని ప్రశ్నిస్తుంది, లోపాలు చూపిస్తుంది, వేరే దారులు చెప్తుంది.
3. కొన్ని rounds అటూ ఇటూ.
4. ఇన్ని rounds అని అయిపోయాక, లేదా **judge** (మూడో agent లేదా మనిషి) మొత్తం విని గట్టి జవాబు ఎంచుకున్నాక ముగుస్తుంది.

```text
Question: "Should we migrate our database to a managed cloud service?"

Advocate:  Yes. It removes backup and patching work and scales automatically.
Skeptic:   Cost will rise roughly 40% at our data volume, and we lose some
           tuning control. Our current setup is stable.
Advocate:  The ops time saved is about 2 engineer-days a month, which outweighs
           the cost increase.
Skeptic:   Only if migration risk is low. We have 3 legacy apps using
           unsupported features.
Judge:     Recommend migrating, but only after auditing the 3 legacy apps first.
```

ఎందుకు సాయపడుతుంది? ఒక్క agent **సరైనదిలా అనిపించే** జవాబుతో తొందరగా సరిపెట్టుకోవచ్చు, ఎందుకంటే ఎదురు వాదన చూడమని ఎవరూ అడగలేదు. Court లో రెండు వైపుల lawyers వాదించినట్టు, వరుసగా వాదిస్తే ఆ లోపాలు బయటపడతాయి.

**ఖర్చు గుర్తుంచుకోండి:** ప్రతి round కి కొన్ని model calls. నాణ్యత నిజంగా ముఖ్యమైన నిర్ణయాలకే వాడండి.

---

## 8. Human-in-the-Loop {#8-human-in-the-loop}

**Human-in-the-loop (HITL)** అంటే agent ని పూర్తిగా తనంతట తానే నడవనివ్వకుండా, కొన్ని చోట్ల కావాలని నిజమైన మనిషిని మధ్యలో పెట్టడం.

పూర్తిగా స్వతంత్రంగా నడిచే agents లో నిజమైన ప్రమాదం ఉంది, ముఖ్యంగా వెనక్కి తీసుకోలేని, పెద్ద ప్రభావం ఉన్న, ముందే సరిగ్గా చెప్పలేని పనుల్లో (ముందు page "Acting" section లోని ప్రమాదమైన పనులు). HITL **checkpoints** పెడుతుంది, అక్కడ agent ఆగి మనిషి చూసేదాకా, ఒప్పుకునేదాకా ఎదురుచూస్తుంది. Bank లో పెద్ద cheque కి manager సంతకం కావాల్సినట్టు.

ఉదాహరణ: agent తనంతట తానే web వెతికి, email **draft** రాయొచ్చు. కానీ **పంపే** ముందు అనుమతి కోసం ఆగాలి:

```text
Agent: I've drafted a reply to the customer offering a 20% refund.

       To: jordan@example.com
       Subject: About your recent order
       ...

       [Approve and send]   [Edit]   [Cancel]
```

HITL మామూలు రూపాలు:

| రూపం | ఎప్పుడు? | ఉదాహరణ |
|---|---|---|
| **ప్రమాదమైన పనుల ముందు అనుమతి** | వెనక్కి తీసుకోలేని, ఖరీదైన steps | Emails పంపడం, డబ్బు కట్టడం, data delete |
| **మధ్య మధ్యలో చెప్పడం** | పొడవైన, చాలా steps ఉన్న పనులు | "Step 5 తర్వాత ఇక్కడిదాకా వచ్చా. ముందుకి వెళ్లనా?" |
| **నిర్ణయం మనిషిదే** | Agent తీసుకోవడానికి సరిపోని నిర్ణయాలు | Billing గొడవ వివరాలు agent పోగేసి, పరిష్కారం draft చేస్తుంది. Refund ఇవ్వాలా అని అధికారం ఉన్న మనిషి నిర్ణయిస్తారు. |

HITL కావాలని చేసుకునే **బేరం**: కొంచెం వేగం, స్వేచ్ఛ వదులుకుని safety, పర్యవేక్షణ, నమ్మకం తీసుకుంటారు. తప్పులు ఖరీదైన, సరిచేయడం కష్టమైన చోట అతి ముఖ్యం.

---

## 9. Swarm Agents {#9-swarm-agents}

**Swarm pattern** supervisor కంటే చాలా **స్వేచ్ఛగా** ఉంటుంది: మధ్యలో అన్నీ చెప్పే ఒక మెదడు ఉండదు. చాలా agents స్వేచ్ఛగా కలిసి పనిచేస్తాయి, ఆ కలయిక నుంచి పనికొచ్చే ప్రవర్తన **తనంతట తానే వస్తుంది**.

పేరు ప్రకృతి నుంచి: పక్షుల గుంపు, చీమల పుట్ట అద్భుతంగా కలిసి పనిచేస్తాయి, ఏ ఒక్క పక్షీ, చీమా నాయకుడు కాదు. ఒక్కోటి సింపుల్ rules పాటిస్తూ, పక్కవాటిని చూసి స్పందిస్తుంది.

AI systems లో swarm అంటే మామూలుగా, ప్రతిసారీ supervisor ని అడగకుండా **ఒకరికొకరు నేరుగా పని అందించుకునే** చాలా agents.

```text
Supervisor style:            Swarm style:
     Boss                    A ⇄ B
   /  |  \                   ⇅   ⇅
  A   B   C                  C ⇄ D
(all go through the boss)   (agents hand off to each other directly)
```

| మంచి | చెడు |
|---|---|
| పరిస్థితికి తగ్గట్టు మారుతుంది | ఊహించడం, అదుపు చేయడం కష్టం |
| ఒకే చోట ఇరుక్కోదు, ఒకటి పడిపోతే అన్నీ పడవు | Debug కష్టం: చూడటానికి మధ్యలో ఒక చోటు లేదు |

అందుకే swarm designs ని **ఎంచుకుని మాత్రమే** వాడతారు, మార్పుకి తగ్గట్టు ఉండటం, పడినా నిలబడటం నిజంగా ముఖ్యమైన చోట. రోజువారీ ఎంపిక కాదు.

**పేరు గురించి:** AI లో "swarm" ని వదులుగా వాడతారు. OpenAI ప్రయోగాత్మక **Swarm** project ఎక్కువగా agents ఒకరికొకరు పని **అందించడం (handoff)** గురించే, ప్రకృతిలోలాంటి ప్రవర్తన కాదు. దాని బదులు ఇప్పుడు **OpenAI Agents SDK** వచ్చింది (తర్వాత page లో), "handoffs" ఆలోచన అలాగే ఉంది.

---

## 10. Hierarchical Agents {#10-hierarchical-agents}

**Hierarchical pattern** agents ని **పొరలుగా** సర్దుతుంది, company లో పదవుల చెట్టు లాగా. Supervisor pattern నే కొన్ని స్థాయిలు ఒకదాని మీద ఒకటి పెట్టినట్టు:

```text
                      Top-level agent
                   ("Launch the new product")
               /              |               \
      Marketing lead     Engineering lead     Support lead
       /       \           /        \            /      \
   Copywriter  Ads     Backend   Frontend     Docs    FAQ bot
```

- **పైన** ఉన్న agent పెద్ద లక్ష్యం చూసుకుంటుంది.
- **మధ్యలో** ఉన్న supervisors ఒక్కొక్కరు ఒక్కో పెద్ద విభాగం.
- **కింద** ఉన్న workers చిన్న, స్పష్టమైన పనులు.

పొరలు ఎందుకు? ఒకే supervisor నేరుగా పదుల workers ని చూసుకుంటే మునిగిపోతుంది. పొరలు ఉంటే ప్రతి agent **తన** ముక్క గురించే ఆలోచిస్తే చాలు. మధ్య supervisor తన విభాగం, తన కొద్దిమంది workers నే చూసుకుంటుంది, మొత్తం system ని కాదు.

**ఇబ్బంది** నిజమైన companies లోలాగే: సమాచారం ఎక్కువ పొరలు దాటాలి. ఆలస్యం, దారిలో ఏదో పోవడం, మారిపోవడం జరగొచ్చు, చెవిలో చెప్పుకుంటూ వెళ్లే ఆటలో చివరికి మాట మారిపోయినట్టు.

---

## 11. Event-Driven Agents {#11-event-driven-agents}

చాలా agents ఎవరైనా అడిగితే నడుస్తాయి. **Event-driven agent** వేరు: **ఎదురుచూస్తూ, గమనిస్తూ** ఉంటుంది. ఒక **event** జరగగానే తనంతట తానే పనిలోకి దిగుతుంది. Watchman లాగా.

పోల్చండి:

- Support chatbot **customer type చేసేదాకా** ఎదురుచూస్తుంది.
- Monitoring agent వెనక మీ systems ని **గమనిస్తూ**, errors పెరగగానే ఎవరూ అడగకుండానే విచారణ మొదలుపెడుతుంది.

Events చాలా చోట్ల నుంచి రావొచ్చు:

- కొత్త email వచ్చింది.
- Shared folder లో file upload అయింది.
- Database లో ఒక value మారింది.
- అనుకున్న టైమ్ అయింది (ఉదా. ప్రతి రోజూ ఉదయం 8).
- ఇంకో system కబురు పంపింది (webhook), "payment failed" లాంటిది.

```text
Event: "payment_failed" for order 8812
   │
   ▼
Agent wakes up ──► checks payment logs ──► finds an expired card
   │
   ▼
Drafts a friendly "please update your card" email ──► queues it for human approval
```

**గమనించడానికి**, ఊహించని events కి **తొందరగా స్పందించడానికి** ఇది అద్భుతం. సహజంగా మనిషి అడిగితేనే మొదలయ్యే పనులకి సరిపోదు.

Design లో చూసుకోవాల్సినవి:

- **Events ని నమ్మకంగా కనిపెట్టి**, సరిగ్గా అర్థం చేసుకోవాలి.
- **జాగ్రత్తగా filter చేయండి**, ప్రతి చిన్న, సంబంధం లేని event కి agent లేచి గోల, ఖర్చు, అనవసరమైన పనులు చేయకుండా.
- **అదే పని రెండుసార్లు చేయకుండా** చూడండి: అదే event రెండుసార్లు వచ్చినా agent ఒక్కసారే చేయాలి.

---

## 12. Agentic Workflows vs Agents {#12-agentic-workflows-vs-agents}

ఏ pattern అయినా ఎంచుకునే ముందు ఒక్క ప్రశ్న అడగండి: **తర్వాత step ఎవరు నిర్ణయిస్తారు, మీ code ఆ, model ఆ?**

- **Agentic workflow** లో దారిని మీరు code లో రాస్తారు, కొన్ని steps లోపల పని model చేస్తుంది.
- **Agent** లో దారిని model ఏ ఎంచుకుంటుంది.

Train పట్టాల మీదే వెళ్తుంది, auto driver ఏ సందులో నుంచైనా తీసుకెళ్తాడు. అదే తేడా:

```text
Workflow:  classify ──► look up order ──► write reply ──► check tone ──► send
           (always the same path)

Agent:     goal: "sort out this customer's problem"
           (the model chooses which tools to use, and in what order)
```

| | Agentic workflow | Agent |
|---|---|---|
| **దారి** | Code లో fix | Model ఎంచుకుంటుంది |
| **ఖర్చు, వేగం** | ముందే ఊహించొచ్చు | మారుతూ ఉంటాయి |
| **Testing** | సులువు: ఒక్కో step test చేయొచ్చు | కష్టం: ప్రతిసారీ వేరేలా నడవొచ్చు |
| **దేనికి మంచిది?** | తెలిసిన, మళ్లీ మళ్లీ వచ్చే పనులు | ఎలా వెళ్తుందో ముందే తెలియని పనులు |

ఐదు రకాల workflows చాలా అవసరాలు తీరుస్తాయి:

| ఆకారం | ఎలా? | ఉదాహరణ |
|---|---|---|
| **Prompt chaining** | ప్రతి step తర్వాతదానికి input | ముందు outline, తర్వాత draft, తర్వాత edit |
| **Routing** | రకం చూసి సరైన దారికి పంపడం | Billing లేదా technical support |
| **Parallelization** | Steps ఒకేసారి, లేదా అదే కొన్నిసార్లు నడిపి ఓటు | ఒక document లో ఐదు రకాల risks చూడటం |
| **Orchestrator, workers** | ఒక model పని పంచుతుంది, మిగతావి ఒక్కో భాగం చేస్తాయి | Codebase లో చాలా files మార్చడం |
| **Evaluator, optimizer** | ఒకటి రాస్తుంది, ఒకటి చూస్తుంది, మళ్లీ మళ్లీ | Translation ని మెరుగుపరచడం |

**Steps ముందే గీయగలిగితే workflow వాడండి. గీయలేకపోతే agent.** చాలా మంచి products ఒక workflow, దానిలో ఒక్క step లో మాత్రం చిన్న agent.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Pattern | అసలు ఆలోచన | ఎప్పుడు వాడాలి? |
|---|---|---|
| **ReAct** | ఆలోచించు, చేయి, చూడు, మళ్లీ | చాలా single agents కి మొదటి ఎంపిక |
| **Planner** | ముందు పూర్తి plan | ఒకదాని మీద ఒకటి ఆధారపడిన చాలా steps |
| **Executor** | చేయడాన్ని ప్లాన్ నుంచి వేరు చేయడం | Planner తో కలిపి, debug సులువైన workflows కి |
| **Router** | ప్రతి request ని సరైన దారికి | Requests రకం, కష్టం బాగా వేరుగా ఉంటే |
| **Supervisor** | Manager నిపుణులకి పని అప్పగిస్తుంది | పని స్పష్టమైన నైపుణ్యాలుగా విడిపోతే |
| **Reflection** | తన పని తనే చూసి సరిచేయడం | నాణ్యత ముఖ్యమైతే (రాత, code) |
| **Debate** | Agents వాదిస్తాయి, judge నిర్ణయిస్తారు | రెండు వైపులా బరువున్న ముఖ్యమైన నిర్ణయాలు |
| **Human-in-the-loop** | ముఖ్యమైన steps కి మనిషి ఒప్పుకోవాలి | ప్రమాదమైన, వెనక్కి తీసుకోలేని, మనిషి నిర్ణయం కావాల్సిన పనులు |
| **Swarm** | Agents నేరుగా పని అందించుకుంటాయి, boss లేరు | మార్పుకి తగ్గట్టు, పడినా నిలబడటం ముఖ్యమైతే |
| **Hierarchical** | Supervisors పొరలు | చాలా పెద్ద, క్లిష్టమైన పనులు |
| **Event-driven** | అడిగితే కాదు, event జరిగితే మొదలు | గమనించడం, తొందరగా స్పందించడం |
| **Agentic workflow** | దారి మీ code ది, steps లోపల పని model ది | Steps ముందే గీయగలిగితే |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మీ సమస్య తీర్చే అతి సింపుల్ pattern ఎంచుకోండి, తర్వాత అవసరాన్ని బట్టి కలపండి.** చాలా నిజమైన systems ReAct, human-in-the-loop తో మొదలవుతాయి. పని నిజంగా అడిగితేనే routers, supervisors కలుపుతాయి.

తర్వాత **Agent Frameworks** లో ఈ patterns ని మీ కోసం చేసిపెట్టే libraries చూద్దాం: LangGraph, CrewAI, OpenAI Agents SDK, ఇంకా వేరేవి, వాటిలో ఎలా ఎంచుకోవాలి.
