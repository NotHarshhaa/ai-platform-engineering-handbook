---
title: "Agent Frameworks"
description: "Agents కట్టడానికి libraries: LangChain, LangGraph, CrewAI, OpenAI Agents SDK, Google ADK, ఇంకా వేరేవి, మీకు ఏది సరిపోతుందో."
weight: 72
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ week మొదటి page లో agent అంటే గుండెలో ఒక loop అని చూశాం: model నిర్ణయిస్తుంది, tool నడుస్తుంది, result తిరిగి వెళ్తుంది, మళ్లీ. రెండో page లో agents ని సర్దే patterns చూశాం. ఇవన్నీ మామూలు Python లో మీరే కట్టొచ్చు, నేర్చుకోవడానికి ఒక్కసారైనా కట్టడం మంచిది.

కానీ నిజమైన agents కి ఇంకా చాలా కావాలి: వేరు వేరు model providers కి కలపడం, tools చెప్పడం, state దాచడం, మనిషి అనుమతి కోసం ఆగడం, ఏం జరిగిందో trace చేయడం, కొన్ని agents ని కలపడం. **Agent frameworks** ఈ plumbing పని చూసుకునే libraries, మీరు మీ agent అసలు పని మీద దృష్టి పెట్టొచ్చు.

ఇలా ఊహించుకోండి: website ని raw HTML, చేత్తో రాసిన server code తో కట్టొచ్చు, లేదా routing, requests, validation చూసుకునే Django, FastAPI (Week 2) లాంటి web framework వాడొచ్చు. Agents కి agent frameworks అదే పని చేస్తాయి.

> **ముఖ్యమైన గమనిక:** మొత్తం course లో **అతి వేగంగా మారే** విషయాల్లో ఇది ఒకటి. Frameworks పేర్లు మారతాయి, కలిసిపోతాయి, ఆగిపోతాయి. ఈ page తో **ఎవరెవరు ఉన్నారు, ఏది దేనికి మంచిది** అని అర్థం చేసుకోండి. నిజమైన పనికి ఎంచుకునే ముందు ఒక్కో project ప్రస్తుత docs చూడండి.

ఈ page లోని frameworks map:

| Framework | Language | తీరు | దేనికి పేరు? |
|---|---|---|---|
| **LangChain** | Python, JS | Building blocks | భారీ integrations library |
| **LangGraph** | Python, JS | Graph (low-level) | ఖచ్చితమైన నియంత్రణ, production నమ్మకం |
| **AutoGen** → **Microsoft Agent Framework** | Python, .NET | మాటలు / multi-agent | ఒకరితో ఒకరు మాట్లాడే agents |
| **CrewAI** | Python | పాత్రలతో teams | సులువైన multi-agent "crews" |
| **OpenAI Agents SDK** | Python, TS | తేలిక | Agents, handoffs, guardrails, tracing |
| **Google ADK** | Python, Go, TS, Java, Kotlin | వరుసైన hierarchies | Enterprise నిర్మాణం, లోపలే evaluation |
| **Semantic Kernel** → **Microsoft Agent Framework** | C#, Python, Java | Plugins | Enterprise, Microsoft ప్రపంచం |
| **PydanticAI** | Python | Type-safe | Validate అయిన, structured outputs |
| **SmolAgents** | Python | చాలా చిన్నది | "Code agents" |
| **Agno** | Python | తేలిక | సింపుల్, fast, production tools |
| **DSPy** | Python | Declarative | Prompts ని automatic గా మెరుగుపరచడం |
| **Mastra** | TypeScript | Web కోసం | JS/TS web apps లోపల agents |
| **Atomic Agents** | Python | చిన్న, స్పష్టమైన ముక్కలు | అన్నీ కనిపించడం, నియంత్రణ |

---

## 1. LangChain {#1-langchain}

**LangChain** మొదట్లో వచ్చిన, బాగా పేరున్న frameworks లో ఒకటి. కొత్తవాళ్లు చాలాసార్లు ముందు కలిసేది ఇదే. చాలా **ఒకేలాంటి building blocks** ఇస్తుంది:

- చాలా models కి కలవడానికి ఒకే పద్ధతి,
- tools చెప్పడానికి, వాడటానికి ఒకే పద్ధతి,
- documents load చేయడానికి, వెతకడానికి tools (RAG, Week 7),
- మామూలు agent loops కి రెడీగా ఉన్న patterns.

దీని పెద్ద విలువ **అన్నిటికీ ఒకే పద్ధతి, చాలా ఎంపికలు**. OpenAI, Anthropic, Google models ని పిలవడానికి ఒక్కోలా నేర్చుకోకుండా, అన్నిటికీ ఒకే తీరు. Tools, databases, services తో వందల రెడీ integrations కూడా ఉన్నాయి, prototype తొందరగా నడుస్తుంది. అన్ని రకాల plugs కి సరిపోయే universal adapter లాంటిది.

**ఇబ్బంది:** మీకు, అసలు జరుగుతున్నదానికి మధ్య LangChain చాలా పొరలు పెడుతుందని అనుభవం ఉన్న developers తరచుగా చెప్తారు. Debug, లోతైన మార్పులు కష్టమవ్వొచ్చు. ఈరోజుల్లో LangChain ని మామూలుగా models, tools కలపడానికి వాడతారు. Agent నిర్ణయాల loop ని ఖచ్చితంగా అదుపు చేయడానికి దాని చెల్లెలి framework **LangGraph**.

---

## 2. LangGraph {#2-langgraph}

**LangGraph** LangChain చేసిన company దే. LangChain మొదటి సింపుల్ పద్ధతి ఇబ్బందిపడిన సమస్యని ఇది తీరుస్తుంది: నిజమైన agent ప్రవర్తన నేరుగా ఉండే గీత కాదు. దానిలో ముందు results ని బట్టి **loops, branches, నిర్ణయాలు** ఉంటాయి.

LangGraph agent పనిని **graph** గా చూపిస్తుంది: **nodes** (steps: model పిలవడం, tool నడపడం, నిర్ణయం తీసుకోవడం), వాటిని కలిపే **edges** (steps మధ్య దారులు) ఉన్న flowchart. ఒకే దిక్కు వెళ్లే మామూలు flowchart లా కాదు, **వెనక్కి తిరగొచ్చు**, **షరతుని బట్టి వేరే దారి పట్టొచ్చు**:

```text
        ┌──────────────┐
  start ─►  call model  ├──── wants a tool? ──yes──► run tool ─┐
        └──────▲───────┘                                       │
               └───────────────────────────────────────────────┘
                              │ no
                              ▼
                             end
```

LangGraph **low-level** framework. Shortcuts వెనక logic దాచకుండా, ఖచ్చితమైన నియంత్రణ ఇస్తుంది. Gear ఉన్న bike లాంటిది, నేర్చుకోవాలి, కానీ పట్టు మీదే. ముఖ్యంగా ఇలాంటి agents కి బాగా పేరుంది:

- చాలాసేపు నడవాల్సినవి,
- **state ని నమ్మకంగా దాచి**, restart తర్వాత అక్కడి నుంచే కొనసాగాల్సినవి (దీన్ని checkpointing అంటారు),
- ముందుకి వెళ్లే ముందు **మనిషి అనుమతి కోసం ఆగాల్సినవి** (human-in-the-loop, ముందు page),
- కొన్ని agents ని కలపాల్సినవి (supervisor, hierarchical patterns లాంటివి).

ఈ నియంత్రణ, నమ్మకం వల్ల production agent systems కి LangGraph బాగా వాడతారు. October 2025 లో స్థిరమైన **1.0** వచ్చింది. ఇబ్బంది, సింపుల్ frameworks కంటే **నేర్చుకోవడం కష్టం**.

---

## 3. AutoGen {#3-autogen}

**AutoGen** **multi-agent మాటల** చుట్టూ కట్టిన Microsoft framework: WhatsApp group లో లాగా కొన్ని agents ఒకరితో ఒకరు మాట్లాడుకుని సమస్య తీరుస్తాయి.

ఉదాహరణకి:

- **assistant** agent code రాస్తుంది,
- **critic** agent చూసి, ప్రశ్నిస్తుంది,
- **user proxy** agent మనిషి తరఫున ఉంటుంది (code నడపగలదు కూడా).

Result వచ్చేదాకా చర్చించి, విమర్శించి, సరిచేస్తాయి. Code రాయడం, review లాంటి **వాదించి మెరుగుపరిచే** పనులకి బాగా సరిపోతుంది. ముందు page లోని Debate, Reflection patterns నే framework లో పెట్టినట్టు.

> **ముఖ్యమైన update:** AutoGen ఇప్పుడు **maintenance mode** లో ఉంది. Bug fixes, security patches వస్తాయి, కొత్త features రావు. కొత్త projects కి Microsoft చెప్పేది **Microsoft Agent Framework**. AutoGen multi-agent ఆలోచనలు, Semantic Kernel enterprise features రెండూ దానిలో కలిశాయి (కింద చూడండి). Agent Framework **1.0** April 2026 లో .NET, Python కి వచ్చింది. AutoGen నుంచి నేర్చుకున్న ఆలోచనలు (పాత్రలతో మాట్లాడుకుని, ఒకరినొకరు విమర్శించే agents) అలాగే పనికొస్తాయి.

---

## 4. CrewAI {#4-crewai}

**CrewAI** multi-agent పనిని సులువైన **పాత్రల** ఆలోచనలో చుడుతుంది. Graphs, conversations అని కాకుండా, ఒక **crew** కడతారు: ప్రతి agent కి ఉద్యోగంలో లాగా ఒక **role**, ఒక **goal**, ఒక **backstory** ఉన్న team.

చిన్న ఉదాహరణ:

```python
from crewai import Agent, Task, Crew

researcher = Agent(
    role="Researcher",
    goal="Find accurate, current statistics on electric bike sales",
    backstory="A meticulous analyst who double-checks every number.",
)
writer = Agent(
    role="Writer",
    goal="Turn research into a clear one-page summary",
    backstory="A plain-English writer who avoids jargon.",
)

research = Task(description="Research 2026 e-bike sales trends.",
                expected_output="Bullet list of key stats with sources.",
                agent=researcher)
summary = Task(description="Write a one-page summary from the research.",
               expected_output="A short, readable report.",
               agent=writer)

crew = Crew(agents=[researcher, writer], tasks=[research, summary])
result = crew.kickoff()
```

Steps: agents చెప్పండి (role, goal, backstory), పనులు చెప్పి అప్పగించండి, crew ని నడవనివ్వండి. ఒక agent output ని తర్వాతదానికి ఇవ్వడం CrewAI చూసుకుంటుంది.

Team ఆలోచన **సహజంగా అర్థమవుతుంది**, multi-agent system **తొందరగా** నడుస్తుంది, అందుకే బాగా వాడతారు. ఇబ్బంది, LangGraph లాంటి low-level framework తో పోలిస్తే **లోతైన నియంత్రణ తక్కువ**.

---

## 5. OpenAI Agents SDK {#5-openai-agents-sdk}

**OpenAI Agents SDK** OpenAI అధికారిక agent framework. Model తయారుచేసినవాళ్లదే కాబట్టి, web search, code నడపడం, file tools లాంటి OpenAI features తో బాగా కలుస్తుంది.

దీని ఆలోచన **తేలిక, సింపుల్**. కొన్ని ముఖ్యమైన building blocks మీదే దృష్టి:

- **Agents:** model, సూచనలు, tools కలిపి.
- **Tools:** agent పిలవగల Python functions.
- **Handoffs:** ఒక agent మాటని ఇంకో agent కి అప్పగించడం (ముందు page లో చెప్పిన OpenAI పాత Swarm ప్రయోగం నుంచి వచ్చిన ఆలోచన). Customer care లో "మీ call ని billing కి transfer చేస్తున్నా" లాగా.
- **Guardrails:** inputs, outputs మీద checks.

**Tracing లోపలే ఉంది**, మీ agent ఏం చేసిందో, ఎందుకో సరిగ్గా చూడొచ్చు. Basic agent కి ఎంత తక్కువ code కావాలో చూడండి:

```python
from agents import Agent, Runner, function_tool

@function_tool
def get_weather(city: str) -> str:
    """Get the current weather for a city."""
    return f"It's 18°C and cloudy in {city}."   # call a real API here

agent = Agent(
    name="Travel helper",
    instructions="Help users plan their day. Use tools for live data.",
    tools=[get_weather],
)

result = Runner.run_sync(agent, "Should I take an umbrella in Paris today?")
print(result.final_output)
```

OpenAI models మీద కట్టే teams కి సహజమైన ఎంపిక, వేరే providers తో కూడా పనిచేసేలా మార్చొచ్చు. JavaScript/TypeScript version కూడా ఉంది.

---

## 6. Google ADK {#6-google-adk}

**Google ADK (Agent Development Kit)** Google అధికారిక open-source agent framework. Agents కట్టడాన్ని **పద్ధతైన software engineering** లా చేయాలనేది దీని ఉద్దేశం. Google సొంత production agent products కొన్ని దీని మీదే నడుస్తాయి.

ADK **agents రకాలని** స్పష్టంగా వేరు చేస్తుంది:

- **LLM agents:** నిర్ణయాలు తీసుకునే ఆలోచన "మెదళ్లు".
- **Workflow agents:** fix అయిన, ఊహించగలిగే వరుసలు (ఒకదాని తర్వాత ఒకటి, పక్కపక్కన, లేదా loop లో).
- **Custom agents:** మీ సొంత logic.

వీటిని **hierarchies** గా కలుపుతారు, పైన ఉన్న agent కింది sub-agents కి పని అప్పగిస్తుంది (ముందు page లోని hierarchical pattern). Agent ప్రవర్తనని పద్ధతిగా test చేసే **evaluation framework లోపలే ఉంది** (Week 7 RAG evaluation లాంటి ఆలోచన), files, images లాంటి **artifacts** చూసుకోవడం కూడా బాగుంటుంది.

Google **Gemini** models, **Google Cloud** తో ADK చాలా సాఫీగా పనిచేస్తుంది, కానీ వేరే models తో కూడా పనిచేసేలా చేశారు. **Python, Go, TypeScript, Java, Kotlin** లో ఉంది. Google Cloud లో ఉన్న teams కి, లేదా లోపలే evaluation ఉన్న పద్ధతైన enterprise తీరు కావాలనుకునేవాళ్లకి గట్టి ఎంపిక.

---

## 7. Semantic Kernel {#7-semantic-kernel}

**Semantic Kernel** Microsoft ఇంకో పెద్ద framework, AutoGen కి వేరు. ప్రత్యేకత **చాలా languages**: C#, Python, Java. మిగతావి చాలావరకు ముందు Python కోసమే.

ఇప్పటికే పెద్ద **C# లేదా Java** code ఉన్న companies, విడిగా Python system తేకుండా AI agents కలపాలనుకుంటే అందుకే సహజంగా సరిపోయింది. ముఖ్యమైన ఆలోచనలు:

- **Plugins:** agent పిలవగల, మళ్లీ వాడుకునే functions (వేరే frameworks లో tools లాంటివి).
- **Planners:** లక్ష్యం చేరడానికి steps కనిపెట్టే భాగాలు.
- **Connectors:** వేరు వేరు AI models, services కి కలిసే పద్ధతులు.

Security, compliance, ఉన్న business systems తో కలయిక మీద గట్టి దృష్టితో, ముఖ్యంగా Microsoft వాడే చోట్ల enterprise కి తగ్గట్టు చేశారు.

> **ముఖ్యమైన update:** AutoGen లాగే Semantic Kernel కూడా ఇప్పుడు **maintenance mode** లో ఉంది: bug fixes, security patches, స్థిరత్వ updates వస్తాయి, కొత్త features రావు. **Semantic Kernel, AutoGen రెండిటికీ** వారసుడు **Microsoft Agent Framework** అని, అదే teams కట్టాయని Microsoft చెప్తోంది. ఇప్పటికే ఉన్న projects పాడయ్యే మార్పులు ప్లాన్ లో లేవని చెప్పింది, మారడానికి guides ఇస్తోంది. కొత్త projects మామూలుగా Agent Framework తో మొదలుపెట్టాలి. ఇక్కడి ఆలోచనలు (plugins, connectors, enterprise కలయిక) అలాగే పనికొస్తాయి.

---

## 8. PydanticAI {#8-pydanticai}

**PydanticAI** **Pydantic** చేసిన team దే. Data validate చేయడానికి అందరూ వాడే Python library అది (Week 2 లో వాడారు). అదే ఆలోచనని agents కి తెస్తుంది: **type safety, స్పష్టమైన ఆకారం**.

Agent output ని వేరే code వాడుకుంటే, దాని ఆకారం గురించి **ఖచ్చితంగా** తెలియాలి: సరైన fields, సరైన types. Format సరిగ్గా ఉంటుందిలే అని ఆశపడే text కాదు. PydanticAI లో మీకు ఏం కావాలో Pydantic models తో చెప్తారు, model output ని వాటితో validate చేస్తుంది. సమస్యలు ముందే, స్పష్టంగా దొరుకుతాయి, app లోపల ఎక్కడో వింత bugs గా కాదు.

```python
from pydantic import BaseModel

class Ticket(BaseModel):
    category: str        # "billing", "technical", ...
    urgent: bool
    summary: str

# A PydanticAI agent configured with Ticket as its output type
# returns a validated Ticket object, not free text.
```

**గట్టి typing, ఊహించగలిగే data** ఇష్టపడే, అది మొదటి నుంచే agent code లో ఉండాలనుకునే developers కి నచ్చుతుంది.

---

## 9. SmolAgents {#9-smolagents}

**SmolAgents** **Hugging Face** నుంచి. పేరులోనే ఉంది, పెద్ద, features నిండిన frameworks కి వ్యతిరేకంగా **చిన్నగా, సింపుల్ గా** ఉండాలనుకుంటుంది.

దీని ప్రత్యేకమైన ఆలోచన **code agents**. Fix అయిన జాబితా నుంచి ఒక్కోసారి ఒక tool ఎంచుకోకుండా, లక్ష్యం చేరడానికి model **Python code రాసి నడుపుతుంది**:

```python
# Instead of three separate tool calls, a code agent might write:
prices = [get_price(item) for item in ["apples", "bread", "milk"]]
total = sum(prices)
print(f"Total: {total:.2f}")
```

ఒక్కోసారి ఒక్క tool అనే గట్టి పద్ధతి కంటే, code లో logic, loops, లెక్కలు చాలా స్వేచ్ఛగా కలపొచ్చు.

పొరల వెనక్కి వెళ్లకుండా **సరిగ్గా ఏం జరుగుతోందో అర్థం చేసుకోవాలనుకునే**, code తో పనిచేసే agents వెసులుబాటు ఇష్టపడే developers కి నచ్చుతుంది.

> **Safety గమనిక:** code agents, model రాసిన code ని నడుపుతాయి. అందుకే ఎప్పుడూ **sandbox** (అందుబాటు కట్టడి చేసిన విడి చోటు) లో నడపండి. ఎందుకో Week 9 Tool Calling page లో వివరంగా.

---

## 10. Agno {#10-agno}

**Agno** (పాత పేరు **Phidata**) **తేలిక, fast, సింపుల్** మీద దృష్టి పెట్టిన Python framework. Graphs లాంటి క్లిష్టమైనవి వదిలి, agents ని మామూలు, నేరుగా ఉండే Python లో రాయనిస్తుంది.

Install చేయగానే వచ్చేవి:

- **చాలా model providers**, ఒక్కరికే కట్టుబడి ఉండక్కర్లేదు.
- **Memory, knowledge లోపలే** (RAG, Week 7).
- **Multimodal:** text మాత్రమే కాదు, images, audio, video.
- **Teams, workflows:** agents ని team గా కలపండి, లేదా నియంత్రణ కావాలంటే ఊహించగలిగే, rules తో నడిచే workflows వాడండి.

**Production కి రెడీగా ఉండటం** మీద దృష్టి కూడా పెద్ద ఆకర్షణ: agents ని deploy, monitor, scale చేసే tools ఉన్నాయి. సింపుల్ core, production ఏర్పాట్లు రెండూ కలిసి, పాత frameworks మరీ బరువు అనుకున్న developers కి బాగా నచ్చింది.

---

## 11. DSPy {#11-dspy}

**DSPy** పూర్తిగా వేరే, research వైపు పద్ధతి. వెనక ఆలోచన తెలివైనది.

చాలా frameworks prompts ని **మీరే** చేత్తో రాసి, మాటలు మారుస్తూ ప్రయత్నిస్తారని అనుకుంటాయి. DSPy prompt రాయడాన్ని **automatic గా మెరుగుపరచగలిగేది** గా చూస్తుంది, machine learning model train చేసినట్టు.

DSPy తో మీరు:

1. **ఏం** కావాలో చెప్తారు: inputs, outputs, చిన్న వివరణ (DSPy దీన్ని "signature" అంటుంది).
2. మంచి results **examples**, నాణ్యత కొలిచే ఒక **metric** ఇస్తారు.
3. DSPy **optimizer** ని వేరు వేరు prompt మాటలు, examples ఎంపికలు ప్రయత్నించనిస్తారు, మీ metric లో అతి ఎక్కువ score వచ్చింది ఉంచుతుంది.

```python
import dspy

# "Given a support email, produce a category and a short summary"
classify = dspy.Predict("email -> category, summary")
```

మీరు పని చెప్తారు, దానికి మంచి prompt ఏదో DSPy కనిపెడుతుంది, మీరు ఊహించక్కర్లేదు.

**స్పష్టంగా చెప్పగల పనిలో వీలైనంత మంచి result** కావాలి, ముందే examples, కొలతల మీద శ్రమ పెట్టడానికి సిద్ధం అయితే DSPy మెరుస్తుంది. Prompts ని **కొలిచి మెరుగుపరిచేవి** గా చూస్తుంది కాబట్టి machine learning తెలిసినవాళ్లకి ముఖ్యంగా నచ్చుతుంది. (కొలవగల prompt optimization ఆలోచన Week 10 LLMOps లో మళ్లీ.)

---

## 12. Mastra {#12-mastra}

**Mastra** **TypeScript, JavaScript ప్రపంచం** కోసం కట్టింది, ఇక్కడ చాలా frameworks ముందు Python కోసం. (OpenAI Agents SDK, Google ADK లాంటి కొన్నిటికి ఇప్పుడు TypeScript versions ఉన్నాయి.)

ఎందుకు ముఖ్యం? Web development లో చాలా భాగం JavaScript, TypeScript లోనే. ఉన్న web app కి agents కలిపే teams కి విడి Python service ఇబ్బందిగా ఉంటుంది.

Mastra లో తెలిసిన ముక్కలే:

- Tools వాడుతూ తమ steps తామే నిర్ణయించుకునే **agents**.
- వరుసైన, చాలా steps ఉన్న పనులకి **workflows**.
- మాటల మధ్య **memory లోపలే**.
- **RAG support.**

Web developers కి కావాల్సినవాటి మీద కూడా దృష్టి: ప్రసిద్ధ frontend frameworks తో సులువైన కలయిక, agent జవాబులని user interface లోకి అప్పటికప్పుడే **streaming**, మామూలు web hosting platforms కి deploy. Product మిగతా భాగం ఉన్న language లోనే agents కట్టాలనుకునే web teams కి గట్టి ఎంపిక.

---

## 13. Atomic Agents {#13-atomic-agents}

**Atomic Agents** సింపుల్ ఆలోచన మీద కట్టింది: పెద్ద, పొరలు నిండిన నిర్మాణాలు కాకుండా, agent systems ని **చిన్న, స్పష్టమైన, విడివిడి "atomic" ముక్కలుగా** చేయండి. Lego bricks లాగా. మంచి software engineering సూత్రమే ఇది: అన్నీ చేసే భారీ functions కంటే, ఒక్క పని చేసే చిన్న functions అర్థం చేసుకోవడం, test చేయడం సులువు.

భాగాల మధ్య **స్పష్టమైన, గట్టి types ఉన్న interfaces** ని గట్టిగా పాటిస్తుంది. ఒక ముక్క నుంచి ఇంకోదానికి వెళ్లే data స్పష్టంగా, ఊహించగలిగేలా ఉంటుంది. Steps మధ్య సమాచారం వదులుగా పోయినప్పుడు వచ్చే, debug కష్టమైన ప్రవర్తన తగ్గుతుంది.

Projects పెరిగేకొద్దీ పొరలు నిండిన frameworks debug కష్టమై విసిగిన developers కి నచ్చుతుంది. ఇబ్బంది: చుట్టూ ఉన్న logic కొంచెం ఎక్కువ మీరే రాస్తారు, బదులుగా **అన్నీ కనిపిస్తాయి, నియంత్రణ మీదే**.

---

## 14. Other Frameworks Worth Knowing {#14-other-frameworks-worth-knowing}

ఈ జాబితా కంటే ప్రపంచం పెద్దది. 2026 పోలికల్లో తరచుగా కనిపించే వేరే పేర్లు:

- **Claude Agent SDK:** Claude models మీద agents కట్టడానికి Anthropic framework.
- **AWS Strands Agents:** AWS కి కట్టుబడిన teams కి సహజమైన ఎంపిక.
- **LangChain Deep Agents:** LangChain ప్రపంచంలో రెడీ ఏర్పాటు: planner, sub-agents, files లో ఉండే memory తో. LangGraph ముక్కలతో మీరే కూర్చక్కర్లేదు.
- **Vercel AI SDK:** Mastra తో పాటు TypeScript teams బాగా వాడేది.
- **Microsoft Agent Framework:** పైన చెప్పిన AutoGen, Semantic Kernel వారసుడు.

చాలా model providers, cloud vendors ఇప్పుడు తమ సొంత agent framework ఇస్తున్నారు. పనికొచ్చే rule: **vendor సొంత framework ఆ vendor ప్రపంచంలో అతి సాఫీ దారి, ఏ vendor కీ కట్టుబడని framework మీ ఎంపికలు తెరిచి ఉంచుతుంది.**

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

"అన్నిటికంటే మంచి" framework ఒక్కటి లేదు. మీ పరిస్థితిని బట్టి ఎంచుకోండి:

| మీరు… | ఇది చూడండి… |
|---|---|
| ఖచ్చితమైన నియంత్రణ, production నమ్మకం కావాలంటే | **LangGraph** |
| తొందరగా, సులువుగా అర్థమయ్యే multi-agent team కావాలంటే | **CrewAI** |
| ఎక్కువగా OpenAI models మీద, తేలికైనది కావాలంటే | **OpenAI Agents SDK** |
| Google Cloud లో ఉంటే, లేదా evaluation లోపలే కావాలంటే | **Google ADK** |
| Microsoft లేదా .NET లో పనిచేస్తుంటే | **Microsoft Agent Framework** |
| Validate అయిన, types ఉన్న outputs అన్నిటికంటే ముఖ్యమైతే | **PydanticAI** |
| చాలా చిన్నది, అన్నీ కనిపించేది, లేదా code agents కావాలంటే | **SmolAgents**, **Atomic Agents** |
| సింపుల్ Python, production tools తో కావాలంటే | **Agno** |
| Prompts automatic గా మెరుగవ్వాలంటే | **DSPy** |
| Web కోసం TypeScript లో కడుతుంటే | **Mastra**, **Vercel AI SDK** |

కొత్తవాళ్లకి మూడు చిట్కాలు:

1. **ముందు ఒక agent loop ని చేత్తో కట్టండి** (ఈ week మొదటి page లో లాగా), ప్రతి framework లోపల ఏం చేస్తోందో అర్థమవుతుంది.
2. చాలావాటిని పోల్చే ముందు **ఒక framework ఎంచుకుని, చిన్నది ఏదైనా కట్టండి**.
3. **మార్పు వస్తుందని అనుకోండి.** ఆలోచనలు (loops, tools, state, handoffs, మనిషి అనుమతి) ఏ framework కంటే చాలా ఎక్కువ కాలం ఉంటాయి.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **framework మారొచ్చు, కింద ఉన్న ఆలోచన మారదు.** ముందు ఆలోచన నేర్చుకోండి, tool తర్వాత సులువు.

దీంతో Week 8 పూర్తయింది. తర్వాత **Week 9** లో agents కి నాలుగు ముఖ్యమైన సామర్థ్యాలు లోతుగా ఇద్దాం: గుర్తుంచుకోవడానికి **memory** systems, tools కి ఒకే పద్ధతిలో కలవడానికి **Model Context Protocol (MCP)**, నిజమైన పనులు safe గా చేయడానికి **tool calling**, వేరే agents తో మాట్లాడటానికి, computer ని నేరుగా వాడటానికి **interoperability & computer use**.
