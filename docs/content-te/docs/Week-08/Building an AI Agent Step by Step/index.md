---
title: "Building an AI Agent Step by Step"
description: "మామూలు Python తో agent ని మనమే కడదాం, నిజమైన model లేకుండా test చేద్దాం, తర్వాత LangGraph తో saved state, మనిషి అనుమతి కలుపుదాం."
weight: 73
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Agent అంటే ఏంటో, ఏ patterns ఉన్నాయో, ఏ frameworks వాడతారో తెలుసు. ఈ page లో మీరే **ఒకటి కడతారు**: ముందు మామూలు Python తో, తర్వాత LangGraph తో.

Frameworks ఉండగా చేత్తో ఎందుకు కట్టాలి? Driving నేర్చుకోవడంలా ఊహించుకోండి. Automatic car తో మొదలుపెట్టొచ్చు. కానీ clutch అర్థమైనవాళ్లకి car కుదుపులు ఇస్తే సమస్య ఎక్కడో తెలుస్తుంది. Framework లోని agent తప్పుగా ప్రవర్తిస్తే ఎక్కడ చూడాలో మీకు తెలుస్తుంది, ఎందుకంటే ఆ భాగం మీరే ఒకసారి రాశారు.

> **మన ఉదాహరణ:** చిన్న shop కి support agent. Orders చూస్తుంది, refunds ఇస్తుంది.

| Step | ఏం కలుపుతాం? | ఎందుకు? |
|---|---|---|
| 1 | Tools | Agent పనులు చేయగలగాలి |
| 2 | Tool descriptions | ఏం వాడొచ్చో model కి తెలియాలి |
| 3 | Loop | ఒక్క step చాలాసార్లు చాలదు |
| 4 | నిజమైన model లేకుండా test | ఉచితంగా, ఒక్క second లో check చేయడానికి |
| 5 | నిజమైన model | ఇప్పుడు ఆలోచించగలదు |
| 6–7 | LangGraph, మనిషి అనుమతి | పెద్ద refunds కి మనిషి కావాలి, program restart అయినా పని పోకూడదు |

1 నుంచి 4 దాకా steps కి Python చాలు. అన్నీ ఒకే file లో, `agent.py` లో పెట్టండి.

---

## 1. Write the Tools {#1-write-the-tools}

**Tool** అంటే మామూలు function యే. నిజమైన shop లో database ఉండే చోట, ఇక్కడ ఒక dictionary వాడుతున్నాం:

```python
import json

ORDERS = {"A17": {"status": "delivered", "total": 40}}
REFUNDS = {}

def get_order(order_id: str) -> dict:
    if order_id not in ORDERS:
        raise ValueError(f"No order {order_id}. Ask the customer to check the number.")
    return ORDERS[order_id]

def issue_refund(order_id: str, amount: float) -> dict:
    if not 0 < amount <= get_order(order_id)["total"]:
        raise ValueError("The refund must be above 0 and no more than the order total.")
    REFUNDS[order_id] = amount              # అదే order రెండుసార్లు = ఒకే refund
    return {"refunded": amount}

TOOLS = {"get_order": get_order, "issue_refund": issue_refund}
```

మూడు మంచి అలవాట్లు ఇక్కడే కనిపిస్తున్నాయి:

- **Rule code లో ఉంది, prompt లో కాదు.** ఎవరైనా మాటలతో model ని $4,000 refund కి ఒప్పించినా, function ఒప్పుకోదు.
- **Error messages model కి సాయపడతాయి.** "Ask the customer to check the number" అంటే తర్వాత ఏం చేయాలో తెలుస్తుంది. "KeyError" అంటే తెలియదు.
- **రెండుసార్లు నడిపినా నష్టం లేదు.** Agents చేసిందే మళ్లీ చేస్తుంటాయి, అందుకే ఇది ముఖ్యం.

### Try the tools by hand first {#try-the-tools-by-hand-first}

AI రాకముందే ఆ functions ని మీరే పిలవండి, మంచి input తో, **చెత్త** input తో కూడా:

```python
print(get_order("A17"))                       # {'status': 'delivered', 'total': 40}

for order_id, amount in [("A71", 40), ("A17", 400), ("A17", -5)]:
    try:
        issue_refund(order_id, amount)
    except ValueError as error:
        print(order_id, amount, "->", error)
# A71 40 -> No order A71. Ask the customer to check the number.
# A17 400 -> The refund must be above 0 and no more than the order total.
# A17 -5 -> The refund must be above 0 and no more than the order total.
```

ఇంత సింపుల్ దానికి ఎందుకులే అనిపిస్తుంది. కానీ తర్వాత agent తేడాగా ప్రవర్తిస్తే, problem tools లో లేదని మీకు ఖచ్చితంగా తెలుసు. వెతకాల్సింది సగం తగ్గినట్టే.

### How big should one tool be? {#how-big-should-one-tool-be}

Tool ని machine మీద ఒక button అనుకోండి. `issue_refund` మంచి button: ఒకే స్పష్టమైన పని, కొన్ని inputs. `run_sql(query)` ప్రమాదకరం, ఎందుకంటే అది ఏదైనా చేయగలదు. `set_order_field(order, field, value)` తికమక పెడుతుంది: మీ column పేర్లన్నీ model కి తెలియాలి.

**ఆ ఉద్యోగం చేసే మనిషి** చెప్పే మాటల్లా tools ఉండాలి: "order చూడు", "refund ఇవ్వు", "message పంపు". Button ఎప్పుడు నొక్కాలో చెప్పడానికి ఒక paragraph కావాలంటే, దాన్ని రెండు చేయండి.

---

## 2. Describe the Tools to the Model {#2-describe-the-tools-to-the-model}

Model కి మీ Python code ఎప్పుడూ కనిపించదు. పేరు, description, inputs మాత్రమే కనిపిస్తాయి:

```python
def schema(name, description, properties):
    return {"type": "function", "function": {
        "name": name, "description": description,
        "parameters": {"type": "object", "properties": properties, "required": list(properties)}}}

SCHEMAS = [
    schema("get_order", "Get the status and total of one order by its ID, e.g. 'A17'.",
           {"order_id": {"type": "string"}}),
    schema("issue_refund", "Refund a customer. Always call get_order first.",
           {"order_id": {"type": "string"}, "amount": {"type": "number"}}),
]
```

కొత్తగా చేరిన colleague కి పని వివరించినట్టు description రాయండి. Agent తప్పు tool ఎంచుకుంటే, **ముందు description సరిచేయండి**. అంతకంటే చవకైన fix లేదు.

### A weak description, and a strong one {#a-weak-description-and-a-strong-one}

ఈ sentences లో చిన్న తేడాలు, దాదాపు మిగతా అన్నిటికంటే ఎక్కువగా agent ప్రవర్తనని మారుస్తాయి:

| | Description |
|---|---|
| ❌ | "Gets order." |
| ✅ | "Get the status and total of one order by its ID, e.g. 'A17'. Use this when the customer mentions an order. If they haven't given an ID, ask for it. Don't guess." |

మంచిది నాలుగు ప్రశ్నలకి జవాబు చెప్తుంది: **ఏం** చేస్తుంది, **ఎప్పుడు** వాడాలి, input **ఎలా ఉంటుంది**, ఏదైనా **లేకపోతే** ఏం చేయాలి? చివరి sentence లేకపోతే చాలా models సంతోషంగా ఒక order number కల్పించేస్తాయి, సాయం చేయాలన్న ఆత్రంతో.

Types కూడా వాడుకోండి. ఒక value మూడు పదాల్లో ఒకటే కావాలంటే `enum` తో చెప్పండి: `{"type": "string", "enum": ["damaged", "late", "wrong_item"]}`. అప్పుడు మీ database లోకి "కొంచెం పగిలి వచ్చింది" లాంటివి రావు.

Tools సంఖ్య గురించి ఒక హెచ్చరిక. 5 tools ఉంటే models బాగా ఎంచుకుంటాయి. 50 ఉంటే ఒకేలా ఉన్నవాటిని కలిపేస్తాయి, పైగా ఆ 50 descriptions ప్రతి step లో వెళ్తాయి (డబ్బు కూడా). ఒక్కో agent కి దాని పనికి కావాల్సినవే ఇవ్వండి.

---

## 3. Write the Loop {#3-write-the-loop}

ముందు, అడిగిన tool ని నడిపే function. ఏ సమస్య వచ్చినా దాన్ని model చదవగలిగే text గా మారుస్తుంది:

```python
def run_tool(call: dict) -> str:
    name = call["function"]["name"]
    if name not in TOOLS:
        return f"Error: there is no tool called {name}."
    try:
        arguments = json.loads(call["function"]["arguments"])
        return json.dumps(TOOLS[name](**arguments))
    except (ValueError, TypeError) as error:
        return f"Error: {error}"             # model ఇది చదివి మళ్లీ ప్రయత్నించగలదు
```

ఇదిగో అసలు agent:

```python
def run_agent(goal: str, call_model, max_steps: int = 8) -> str:
    messages = [
        {"role": "system", "content": "You are a support agent for a small shop. Be brief."},
        {"role": "user", "content": goal},
    ]
    for step in range(max_steps):
        reply = call_model(messages)
        messages.append(reply)
        if not reply.get("tool_calls"):
            return reply["content"]           # tool అక్కర్లేదు: ఇదే జవాబు
        for call in reply["tool_calls"]:
            result = run_tool(call)
            print(f"step {step + 1}: {call['function']['name']} -> {result}")
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    return "Stopped: step limit reached."
```

ఇది పూర్తి agent. ఈ week మొదటి page లో చదివినదంతా ఇక్కడే ఉంది:

| ఆలోచన | Code లో |
|---|---|
| **Short-term memory** | `messages` list |
| **Reasoning** | `call_model(messages)` |
| **Acting** | `run_tool(call)` |
| **Observing** | Result ని `messages` లో కలపడం |
| **ఎప్పుడు ఆపాలో తెలియడం** | Tool అక్కర్లేదన్నప్పుడు, లేదా `max_steps` చేరినప్పుడు |

`max_steps` ఎప్పుడూ వదిలేయకండి. హద్దు లేని agent రాత్రంతా ఒకే call మళ్లీ మళ్లీ చేయగలదు, ప్రతిదానికీ మీరే డబ్బు కడతారు. Tap తిప్పి మర్చిపోయినట్టు.

### What's in `messages` at the end? {#whats-in-messages-at-the-end}

Agent మొత్తం ఆ ఒక్క list లోనే ఉంది, అందుకే ఒకసారి చూడాలి. Refund సరిగ్గా అయ్యాక ఇలా ఉంటుంది (కొంచెం కుదించాం):

```text
1. system     You are a support agent for a small shop. Be brief.
2. user       My order A17 arrived broken. I want my money back.
3. assistant  (no text)  wants: get_order(order_id="A17")           id: call_1
4. tool       {"status": "delivered", "total": 40}                  for: call_1
5. assistant  (no text)  wants: issue_refund(order_id="A17", amount=40)   id: call_2
6. tool       {"refunded": 40}                                      for: call_2
7. assistant  I've refunded $40 for order A17.
```

ఇది చూస్తే మూడు విషయాలు అర్థమవుతాయి:

- **Model ఎప్పుడూ ఏదీ run చేయదు.** Line 3 లో ఒక కోరిక రాసింది, అంతే. జరిగేలా చేసింది మీ code.
- **IDs ప్రశ్నని, జవాబుని కలుపుతాయి.** Model ఒకేసారి రెండు tools అడిగితే, ఏ result ఏ కోరికకి చెందిందో IDs చెప్తాయి. ఒకటి పోతే API error ఇస్తుంది.
- **List పెరుగుతూ ఉంటుంది.** Step 7 లో model పైన ఉన్న ఆరు lines చదివింది. Week 6 లో చూసినట్టు, పొడవైన పనులు నెమ్మదిగా, ఖరీదుగా అవ్వడానికి కారణం ఇదే.

ఏదైనా తేడా కొడితే ఈ list print చేయండి. **మొదటి** వింత line వెతకండి. దాని తర్వాతవన్నీ మామూలుగా దాని ఫలితాలే.

---

## 4. Test It Without a Real Model {#4-test-it-without-a-real-model}

`run_agent` కి model ని బయటి నుంచి ఇస్తున్నాం. కాబట్టి test లో, ముందే రాసిపెట్టిన జవాబులు చెప్పే **నకిలీ** model ఇవ్వొచ్చు:

```python
def scripted_model(replies):
    """A fake model that plays back prepared replies, one per call."""
    remaining = iter(replies)
    return lambda messages: next(remaining)

def wants(name, **arguments):
    return {"role": "assistant", "tool_calls": [{"id": f"call_{name}", "type": "function",
            "function": {"name": name, "arguments": json.dumps(arguments)}}]}

fake = scripted_model([
    wants("get_order", order_id="A71"),           # type తప్పు: tool error ఇస్తుంది
    wants("get_order", order_id="A17"),           # model తనే సరిచేసుకుంది
    wants("issue_refund", order_id="A17", amount=40),
    {"role": "assistant", "content": "I've refunded $40 for order A17."},
])
print(run_agent("My order A17 arrived broken. I want my money back.", fake))
assert REFUNDS == {"A17": 40}                     # చెప్పింది కాదు, జరిగింది చూడండి
```

```text
step 1: get_order -> Error: No order A71. Ask the customer to check the number.
step 2: get_order -> {"status": "delivered", "total": 40}
step 3: issue_refund -> {"refunded": 40}
I've refunded $40 for order A17.
```

ఇంకో test, అతి చెడ్డ పరిస్థితికి, ఎప్పటికీ ఆగని model:

```python
stuck = lambda messages: wants("get_order", order_id="A17")
assert run_agent("Hello", stuck, max_steps=3).startswith("Stopped")
```

ఈ tests ఉచితం, milliseconds లో అయిపోతాయి, ప్రతిసారీ ఒకే జవాబు ఇస్తాయి. కాబట్టి ప్రతి commit కి నడపొచ్చు. ఇవి **మీ code** ని check చేస్తాయి. నిజమైన model మంచి నిర్ణయాలు తీసుకుంటుందా అనేది వేరే ప్రశ్న, దానికి evals కావాలి (Week 10).

### More tests worth having {#more-tests-worth-having}

మీరు ఊహించగలిగే ప్రతి వింత విషయం, scripted model తో మూడు lines అవుతుంది:

```python
REFUNDS.clear()

greedy = scripted_model([
    wants("issue_refund", order_id="A17", amount=4000),
    {"role": "assistant", "content": "Sorry, I can't refund that much."},
])
run_agent("Refund me $4,000!", greedy)
assert REFUNDS == {}                              # the rule in the code held

confused = scripted_model([
    wants("delete_everything"),
    {"role": "assistant", "content": "Let me try another way."},
])
run_agent("Hello", confused)                      # an invented tool doesn't crash the program
```

```text
step 1: issue_refund -> Error: The refund must be above 0 and no more than the order total.
step 1: delete_everything -> Error: there is no tool called delete_everything.
```

మొదటి test నిజంగా ఏం నిరూపిస్తోందో గమనించండి. Model పూర్తిగా మోసపోయిందని **అనుకున్నాం**, అయినా shop నుంచి డబ్బు బయటికి పోలేదు. "అలా చేయొద్దని prompt లో చెప్పాం" కంటే ఇది చాలా గట్టి హామీ.

---

## 5. Connect a Real Model {#5-connect-a-real-model}

ఒక్క చిన్న function మాత్రమే మిగిలింది. Week 2 లోని OpenAI SDK తో:

```python
from openai import OpenAI

client = OpenAI()          # OPENAI_API_KEY ని environment నుంచి తీసుకుంటుంది

def call_model(messages):
    response = client.chat.completions.create(
        model="gpt-5-mini",                    # ఉదాహరణ పేరు; మీ provider ఇప్పటి జాబితా చూడండి
        messages=messages,
        tools=SCHEMAS,
    )
    return response.choices[0].message.model_dump(exclude_none=True)

print(run_agent("My order A17 arrived broken. I want my money back.", call_model))
```

Provider మార్చాలంటే ఈ function ఒక్కటే మారుతుంది. Tools, loop, tests అన్నీ అలాగే ఉంటాయి.

ఇప్పుడు ఆడుకోండి. లేని order గురించి అడగండి. $400 refund అడగండి. ఒక కవిత రాయమనండి. ప్రతిసారీ print అయిన steps చదవండి. ఒక గంట ఇలా చేస్తే, ఏ article కంటే ఎక్కువ వస్తుంది.

### When the real model behaves strangely {#when-the-real-model-behaves-strangely}

ప్రవర్తిస్తుంది, తప్పదు. మామూలుగా వచ్చే problems, ఎక్కడ సరిచేయాలో:

| మీకు కనిపించేది | బహుశా కారణం | ఏం చేయాలి |
|---|---|---|
| ఏ tool పిలవకుండా జవాబిస్తోంది | అవసరం లేదనుకుంటోంది | System prompt లో చెప్పండి: "Never state an order's status without calling get_order" |
| Order ID కల్పిస్తోంది | ID లేకపోతే ఏం చేయాలో description చెప్పట్లేదు | "If you don't have the ID, ask" |
| అదే tool మళ్లీ మళ్లీ పిలుస్తోంది | Result దానికి పనికిరావట్లేదు | స్పష్టమైన result లేదా error message ఇవ్వండి |
| "Refunded" అంటోంది, ఏమీ జరగలేదు | Tool వదిలేసింది | Text కాదు, database చూడండి |
| పదిలో తొమ్మిదిసార్లు పనిచేస్తోంది | Models అంతే | Evals తో కొలిచి (Week 10), తర్వాత బాగుచేయండి |

ఒకసారికి **ఒక్కటే** మార్చండి, ప్రతి మార్పు తర్వాత అవే ఐదు ప్రశ్నలు run చేయండి. లేకపోతే ఒకటి సరిచేసి ఇంకోటి పాడుచేస్తారు, ఏ మార్పు వల్లో తెలియదు.

### What did that cost? {#what-did-that-cost}

అన్ని steps లో `response.usage` కలిపి, ప్రతి run చివర్లో print చేయండి. చిన్న support పనికి నాలుగు model calls పట్టొచ్చు. మొత్తం ఒక cent అయితే ఏం పర్వాలేదు, కానీ 10,000 మంది customers వాడకముందే తెలుసుకోవడం మంచిది.

---

## 6. When the Simple Loop Isn't Enough {#6-when-the-simple-loop-isnt-enough}

రెండు కొత్త కోరికలు వచ్చాయి:

1. $100 దాటిన refunds కి **మనిషి అనుమతి** కావాలి, ఆ మనిషి రేపు జవాబు చెప్పొచ్చు.
2. ఈలోపు server restart అయినా **ఏదీ పోకూడదు**.

ఇది మీరే రాసుకోవచ్చు: messages save చేయడం, ఆపడం, మళ్లీ వెతకడం, కొనసాగించడం. సరిగ్గా ఆ పనే **LangGraph** మీ కోసం చేస్తుంది. Steps ని graph గా చెప్తారు, ప్రతి step తర్వాత state ని అది save చేస్తుంది:

```text
                    ┌── over $100 ──► ask_human ──┬─ yes ──► refund ──► end
start ──► look_up ──┤                             └─ no ───► decline ─► end
                    └── up to $100 ─► refund ──► end
```

| పదం | అర్థం |
|---|---|
| **State** | ప్రతి step చదివి, రాసే ఉమ్మడి notebook |
| **Node** | ఒక step: మామూలు function |
| **Edge** | తర్వాత ఏంటి. **Conditional** edge state చూసి నిర్ణయిస్తుంది |
| **Checkpointer** | ప్రతి step తర్వాత state ని save చేస్తుంది |
| **Thread** | ఒక సంభాషణ, లేదా ఒక case, దాని సొంత ID తో |

### Do you really need the framework? {#do-you-really-need-the-framework}

అదే support agent కి నిజాయితీ పోలిక:

| మీకు కావాల్సింది… | మీ సొంత loop | LangGraph |
|---|---|---|
| కొన్ని tools, సెకన్లలో జవాబు | ✅ 40 lines, అన్నీ మీకు అర్థమవుతాయి | అవసరానికి మించి |
| మనిషి కోసం రేపటిదాకా ఆగడం | దాచడం, మళ్లీ load చేయడం మీరే రాయాలి | ✅ ముందే ఉంది |
| Crash తర్వాత కొనసాగడం | మళ్లీ అదే శ్రమ | ✅ ముందే ఉంది |
| స్పష్టమైన rules తో చాలా దారులు | పెరుగుతూ పోయే `if` statements | ✅ గీసి చూపించగలిగే graph |
| Bug తొందరగా వెతకడం | ✅ అంతా మీ code ఏ | Framework కూడా తెలిసి ఉండాలి |

ఎడమ column లో ఉండటం తప్పేం కాదు. నిజమైన companies లో చాలా మంచి agents, మంచి tools ఉన్న ఒక సింపుల్ loop ఏ. **మీరే ఒక framework కడుతున్నట్టు** అనిపించినప్పుడు మారండి: states దాచడం, మళ్లీ మొదలుపెట్టడం, colleagues కోసం steps ని whiteboard మీద గీయడం.

మారడం అంటే మొదటి నుంచి మొదలుపెట్టడం కాదు. మీ tools, వాటి descriptions, tests అన్నీ మీతోనే వస్తాయి.

---

## 7. The Same Idea in LangGraph {#7-the-same-idea-in-langgraph}

`pip install langgraph` తో install చేయండి. ఈ example కి model, API key ఏవీ అక్కర్లేదు, కాబట్టి అసలు పనితీరు స్పష్టంగా కనిపిస్తుంది:

```python
from typing import TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt

class RefundState(TypedDict, total=False):
    order_id: str
    amount: float
    approved: bool
    result: str

def look_up(state: RefundState) -> dict:
    return {"amount": 250.0}                          # ఇక్కడ database call ఉందనుకోండి

def ask_human(state: RefundState) -> dict:
    answer = interrupt(f"Refund ${state['amount']:.0f} for {state['order_id']}?")   # ఇక్కడ ఆగుతుంది
    return {"approved": answer == "yes"}

def refund(state: RefundState) -> dict:
    return {"result": f"refunded ${state['amount']:.0f}"}

def decline(state: RefundState) -> dict:
    return {"result": "refund declined"}

graph = StateGraph(RefundState)
graph.add_node("look_up", look_up)
graph.add_node("ask_human", ask_human)
graph.add_node("refund", refund)
graph.add_node("decline", decline)

graph.add_edge(START, "look_up")
graph.add_conditional_edges("look_up", lambda s: "ask_human" if s["amount"] > 100 else "refund",
                            ["ask_human", "refund"])
graph.add_conditional_edges("ask_human", lambda s: "refund" if s["approved"] else "decline",
                            ["refund", "decline"])
graph.add_edge("refund", END)
graph.add_edge("decline", END)
```

ప్రతి node తను **మార్చింది** మాత్రమే return చేస్తుంది, LangGraph దాన్ని state లో కలుపుతుంది. ఇప్పుడు నడిపి, మధ్యలో ఆపి, కొనసాగిద్దాం:

```python
app = graph.compile(checkpointer=InMemorySaver())     # ప్రతి step తర్వాత state save అవుతుంది
config = {"configurable": {"thread_id": "customer-42"}}

paused = app.invoke({"order_id": "A17"}, config)
print(paused["__interrupt__"][0].value)               # Refund $250 for A17?

finished = app.invoke(Command(resume="yes"), config)  # నిమిషాలు, లేదా రోజుల తర్వాత
print(finished["result"])                             # refunded $250
```

సరైన case ని LangGraph మళ్లీ వెతికేది `thread_id` తోనే. Production ముందు రెండు విషయాలు తెలియాలి:

- Program ఆగగానే `InMemorySaver` అంతా మర్చిపోతుంది. PostgreSQL లాంటి **database** checkpointer వాడండి.
- ఆగిన తర్వాత ఆ node **మొదటి line నుంచి** మళ్లీ నడుస్తుంది. కాబట్టి `interrupt` line కి పైన email పంపకండి, card నుంచి డబ్బు తీయకండి, లేకపోతే రెండుసార్లు జరుగుతుంది.

పూర్తి agent కట్టాలంటే: ఒక node model ని పిలుస్తుంది, ఇంకోటి tools నడుపుతుంది, ఒక edge వెనక్కి తిరుగుతుంది. Section 3 లోని మీ loop యే, graph గా గీసింది.

### The run, in slow motion {#the-run-in-slow-motion}

Graph లో తిరుగుతున్నప్పుడు notebook (అంటే **state**) ని చూద్దాం:

| దీని తర్వాత | State |
|---|---|
| మొదలు | `order_id="A17"` |
| `look_up` | `order_id="A17", amount=250.0` |
| *edge చూస్తుంది: 250 > 100, కాబట్టి `ask_human` కి* | |
| `ask_human` ఆగుతుంది | అదే, **దాచి ఉంది**, జవాబు కోసం ఎదురుచూస్తోంది |
| "yes" తో కొనసాగింపు | `order_id="A17", amount=250.0, approved=True` |
| `refund` | ..., `result="refunded $250"` |

మనిషి వద్దంటే? కొత్త `thread_id` తో ఇంకో దారిలో వెళ్లి చూడండి:

```python
other = {"configurable": {"thread_id": "customer-43"}}
app.invoke({"order_id": "A17"}, other)
print(app.get_state(other).next)                              # ('ask_human',)
print(app.invoke(Command(resume="no"), other)["result"])      # refund declined
```

ఒక case ఎక్కడ ఆగి ఉందో `get_state` చూపిస్తుంది. నిజమైన shop లో, approval కోసం ఆగిన refunds అన్నీ చూపించే page ని ఇలాగే కడతారు.

Beginners మామూలుగా చేసే తప్పు: వేరే customer కి అదే `thread_id` వాడటం. అప్పుడు కొత్త case పాత notebook తో మొదలవుతుంది, పాత `approved=True` తో సహా. ఒక case కి ఒక ID.

---

## 8. From Demo to Something You'd Trust {#8-from-demo-to-something-youd-trust}

| ఇంకా లేని భాగం | ఎక్కడ నేర్చుకుంటారు? |
|---|---|
| సంభాషణల మధ్య customers ని గుర్తుంచుకోవడం | Week 9: Memory Systems |
| మెరుగైన tools, retries, timeouts | Week 9: Tool Calling |
| Apps మధ్య tools పంచుకోవడం | Week 9: Model Context Protocol |
| మంచి నిర్ణయాలు తీసుకుంటుందో కొలవడం | Week 10: LLM & Agent Evaluation |
| Production లో ప్రతి step చూడటం | Week 10: AI Observability |
| చాలామంది users కి నడపడం | Week 11: Production-Ready Agentic System Design |
| Attackers నుంచి కాపాడటం | Week 12: Securing AI Agents |

**Exercises**, సులువు నుంచి కష్టానికి:

1. `get_shipping_status` అనే tool, దానికి ఒక test కలపండి.
2. `max_steps` పక్కన ఖర్చు హద్దు కూడా పెట్టండి.
3. అదే tool ని అవే arguments తో మూడుసార్లు అడిగితే agent ని ఆపండి.
4. అనుమతి step ని చేత్తో రాసిన మీ agent లోకి తెండి. LangGraph ఎంత పని చేస్తోందో గమనించండి.
5. `InMemorySaver` బదులు database పెట్టి, మధ్యలో ఆగినప్పుడు program ని మూసేసి, తర్వాత కొనసాగించండి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Tool** | మామూలు function, దాని rules దాని లోపలే |
| **Tool description** | మీ tool గురించి model కి తెలిసింది ఇదొక్కటే |
| **Agent loop** | Model ని అడుగు, tool నడుపు, result కలుపు, మళ్లీ |
| **Step limit** | చిన్న bug కి, పెద్ద bill కి మధ్య తేడా |
| **Scripted model** | మీ code ని ఉచితంగా, ప్రతిసారీ ఒకేలా test చేస్తుంది |
| **State, checkpoints** | ఈరోజు ఆపి, రేపు కొనసాగించడం |
| **Interrupt** | Agent ఆగి మనిషిని అడుగుతుంది |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **agent అంటే model చుట్టూ ఉన్న చిన్న loop. అసలు engineering అంతా tools, హద్దులు, tests లో ఉంది.**

దీంతో Week 8 పూర్తయింది. తర్వాత **Week 9** లో agents కి నాలుగు ముఖ్యమైన సామర్థ్యాలు లోతుగా ఇద్దాం: గుర్తుంచుకోవడానికి **memory** systems, tools కి ఒకే పద్ధతిలో కలవడానికి **Model Context Protocol (MCP)**, నిజమైన పనులు safe గా చేయడానికి **tool calling**, వేరే agents తో మాట్లాడటానికి, computer ని నేరుగా వాడటానికి **interoperability & computer use**.
