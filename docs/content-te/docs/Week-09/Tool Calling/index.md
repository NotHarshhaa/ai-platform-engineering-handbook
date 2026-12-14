---
title: "Tool Calling"
description: "Agents నిజంగా పనులు ఎలా చేస్తాయి: function calling, tool selection, REST, database, browser, code tools, errors, retries."
weight: 82
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో MCP, AI app కి tools ని ఒకే పద్ధతిలో ఎలా అందిస్తుందో చూశాం. ఈ page లో model నిజంగా tools ని **ఎలా వాడుతుంది** అని చూద్దాం: ఎలా అడుగుతుంది, agents కి మామూలుగా ఏ రకం tools ఇస్తారు, tools fail అయితే ఏం చేయాలి.

Tools లేకపోతే language model **మాట్లాడగలదు**, అంతే. ఈరోజు వాతావరణం చూడలేదు, మీ order వెతకలేదు, లెక్క ఖచ్చితంగా చేయలేదు, ticket పెట్టలేదు. Training data లో ఉన్నదే తెలుసు, text మాత్రమే రాయగలదు.

**Tools, మాటలు చెప్పేదాన్ని పనులు చేసేదిగా మారుస్తాయి.** ఇలా ఊహించుకోండి: model అంటే computer లేని గదిలో కూర్చున్న తెలివైన manager. తనే ఏమీ చేయలేరు, కానీ "Order 4512 వివరాలు చూడండి" అని చీటీ మీద స్పష్టంగా రాసి assistant (మీ application) కి ఇవ్వగలరు. Assistant పని చేసి result తెస్తారు, manager దాన్ని చూసి తర్వాత ఏం చేయాలో నిర్ణయిస్తారు.

Week 8 లో agents ఒక loop లో పనిచేస్తాయని చూశాం: **think → act → observe**. Tool calling అంటే ఆ **act** step ఏ.

---

## 1. Function Calling {#1-function-calling}

Tools వాడకం అంతా సాధ్యం చేసే అసలు పద్ధతి **function calling**.

Model మామూలు text తో జవాబు చెప్పడమే కాదు, ఇలా ఒక structured message కూడా ఇవ్వగలదు: **"ఈ function ని, ఈ inputs తో పిలవాలి."**

ఒక్కో step గా:

**Step 1: ఏ tools ఉన్నాయో model కి చెప్తారు.** ప్రతి tool కి పేరు, వివరణ, inputs ఎలా ఉండాలో ఖచ్చితంగా (మామూలుగా JSON Schema లో):

```json
{
  "name": "get_weather",
  "description": "Get the current weather for a city.",
  "input_schema": {
    "type": "object",
    "properties": {
      "city":  { "type": "string", "description": "City name, e.g. 'Paris'" },
      "units": { "type": "string", "enum": ["celsius", "fahrenheit"] }
    },
    "required": ["city"]
  }
}
```

**Step 2: ఒక tool సాయపడుతుందని model నిర్ణయించి**, మామూలు జవాబు బదులు structured అభ్యర్థన ఇస్తుంది:

```json
{ "type": "tool_use", "name": "get_weather", "input": { "city": "Paris", "units": "celsius" } }
```

**Step 3: మీ application నిజమైన function నడిపి**, result ని model కి తిరిగి పంపుతుంది.

**Step 4: Model ఆ result వాడి** చివరి జవాబు రాస్తుంది: "Paris లో ఇప్పుడు 18°C, మబ్బుగా ఉంది."

Code లో మొత్తం loop దాదాపు ఇలా:

```python
while True:
    response = call_model(messages, tools=TOOLS)

    if response.wants_tool:                      # the model asked for a tool
        result = run_tool(response.tool_name, response.tool_input)   # YOUR code runs it
        messages.append(response.as_message())
        messages.append(tool_result_message(result))
    else:
        print(response.text)                     # final answer
        break
```

**కొత్తవాళ్లు చాలామంది తడబడే విషయం:** model **తనే ఎప్పుడూ ఏదీ నడపదు**. Text మాత్రమే రాస్తుంది, "దయచేసి దీన్ని పిలువు" అని చెప్పే ప్రత్యేకమైన structured text. నడపాలా అని నిర్ణయించి, నడిపి, తిరిగి చెప్పేది **మీ application**. (కొన్ని providers web search లాంటి built-in tools ని మీ కోసం తామే నడుపుతారు, అప్పుడు కూడా model అభ్యర్థన మాత్రమే రాస్తుంది.)

ఈ విడి **safety** కి చాలా ముఖ్యం. Model అభ్యర్థనకి, నిజమైన పనికి మధ్య ఎప్పుడూ ఒక checkpoint ఉంటుంది. అక్కడ మీ code ఆ call ని **చూడొచ్చు, validate చేయొచ్చు, ఆపొచ్చు**. ప్రపంచం మీద model కి నేరుగా, ఎవరూ చూడని అధికారం లేదు.

---

## 2. Tool Selection {#2-tool-selection}

**Tool selection** అంటే **ఏ** tool వాడాలి, అసలు వాడాలా అని agent తేల్చుకోవడం. రెండు tools ఉంటే సులువు. ఇరవై ఉంటే కష్టం.

Web search, calculator, database lookup, weather, calendar, ఇంకా పదిహేను tools ఉన్న agent ఊహించుకోండి. User కొంచెం అస్పష్టంగా అడిగారు. Model సరైన tool ఎంచుకోవాలి (లేదా ఏదీ వద్దు). తప్పు ఎంచుకుంటే నేరుగా తప్పు జవాబు.

ఏం సాయపడుతుంది?

- **స్పష్టమైన tool వివరణలు.** దాదాపు అన్నిటికంటే ఇదే ముఖ్యం:

  | ❌ మసక | ✅ స్పష్టం |
  |---|---|
  | `lookup`: "Looks things up." | `get_order_status`: "Get the shipping status of a customer order by its order ID (e.g. 'ORD-4512'). Does not return payment details." |

- **ఒకేసారి మరీ ఎక్కువ tools వద్దు.** 50 buttons ఉన్న గోడ ముందు నిలబడిన మనిషిలా, tools మరీ ఎక్కువైతే (ముఖ్యంగా ఒకేలాంటివి) model సరిగ్గా ఎంచుకోలేదు. ఒక దారి Week 8 లోని **Router pattern**: ముందు request ఏ **రంగానిది** అని తేల్చి, ఆ రంగం tools మాత్రమే చూపించండి.
- **Prompt లో examples, సలహాలు**, "Use `search_docs` for policy questions, and `get_order_status` for anything about a specific order." లాంటివి.

---

## 3. Structured Outputs {#3-structured-outputs}

**Structured outputs** అంటే model నుంచి ఇష్టం వచ్చినట్టు రాసిన text కాకుండా, ఖచ్చితమైన field పేర్లు, data types తో **ఊహించగలిగే format** లో జవాబు తీసుకోవడం. Week 2 లో Pydantic తో ఈ ఆలోచన చూశారు.

Tool calling కి ఎందుకు కావాలి? Model ఏ inputs పంపాలనుకుంటుందో మీ code కి **ఖచ్చితంగా** తెలియాలి. "Model కి Paris వాతావరణం కావాలనుకుంటా" అంటే పని జరగదు. ఇలా కావాలి:

```json
{ "city": "Paris", "units": "celsius" }
```

Tools కాకుండా వేరే చోట్ల కూడా పనికొస్తుంది: model output ని నేరుగా వేరే software వాడుకునే ప్రతిచోటా. ఉదా. email నుంచి data తీయడం:

```python
from pydantic import BaseModel

class SupportTicket(BaseModel):
    customer_email: str
    category: str          # e.g. "billing", "shipping", "technical"
    urgent: bool
    summary: str

# Many LLM APIs can enforce this schema directly, so the reply is
# guaranteed to parse into a SupportTicket instead of free text.
```

చాలా కొత్త APIs లో schema ని **తప్పనిసరి** చేసే features ఉన్నాయి, output తప్పకుండా సరిపోతుంది. Prompt లో మర్యాదగా అడిగి, format సరిగ్గా రావాలని కోరుకోవడం కంటే చాలా నమ్మకం.

---

## 4. API Integration {#4-api-integration}

**API integration** అంటే agent ని బయట **APIs** కి కలపడం: వేరే programs data అడగడానికి, పనులు చేయించడానికి software services ఇచ్చే దారులు. Week 2 లో (FastAPI తో కట్టడం), Week 6 లో (LLM APIs పిలవడం) చూశారు.

Agents తో తేడా: "ఈ API ని సరిగ్గా ఇప్పుడు పిలువు" అని developer code లో రాయరు. ఎప్పుడు, ఎలా పిలవాలో function calling ద్వారా **agent నిర్ణయిస్తుంది**.

API ని మంచి agent tool గా మార్చడానికి:

- API ఏం చేస్తుంది, ఏ inputs కావాలో **స్పష్టమైన tool వివరణ**.
- **Safe గా authentication.** చాలా APIs కి రహస్య key, token కావాలి. దాన్ని application configuration లేదా secret manager లో ఉంచండి, prompt లో **ఎప్పుడూ** కాదు, model కి ఎప్పుడూ కనిపించనివ్వకండి.
- **జవాబుని శుభ్రం చేయడం.** API జవాబులు చాలాసార్లు భారీగా, model కి అక్కర్లేని fields తో నిండి ఉంటాయి. ముఖ్యమైనవి మాత్రం ఉంచండి:

```python
def get_order_status(order_id: str) -> dict:
    raw = orders_api.get(f"/orders/{order_id}")      # 200 fields of JSON
    return {                                         # just what the model needs
        "status": raw["fulfillment"]["status"],
        "eta": raw["fulfillment"]["estimated_delivery"],
        "carrier": raw["shipping"]["carrier_name"],
    }
```

చిన్న, శుభ్రమైన results అంటే తక్కువ tokens, తక్కువ ఖర్చు, model తికమకపడే అవకాశం తక్కువ.

---

## 5. REST Tools {#5-rest-tools}

Web APIs design చేసే తీరుల్లో **REST** అతి మామూలు. ఇది తెలిస్తే చాలా నిజమైన tools తెలిసినవాటిలాగే అనిపిస్తాయి.

REST **resources** (customer, order, product లాంటివి) చుట్టూ ఉంటుంది. ఒక్కోదానికి ఒక web address, కొన్ని మామూలు పనులు:

| HTTP method | అర్థం | ఉదాహరణ | Agent కి ప్రమాదం |
|---|---|---|---|
| **GET** | చదవడం | `GET /orders/4512` | తక్కువ: data చదవడమే |
| **POST** | తయారుచేయడం | `POST /tickets` | మధ్యస్థం: ఏదో తయారవుతుంది |
| **PUT / PATCH** | మార్చడం | `PATCH /orders/4512` | ఎక్కువ: data మారుతుంది |
| **DELETE** | తీసేయడం | `DELETE /orders/4512` | అతి ఎక్కువ: చాలాసార్లు వెనక్కి రాదు |

**REST tools** అంటే ఈ API calls ని చుట్టిన agent tools: "customer orders చరిత్ర తీసుకురా" (GET), "support ticket తయారుచేయి" (POST).

చివరి column గమనించండి. చాలా teams agents కి **GET tools స్వేచ్ఛగా ఇస్తాయి**, DELETE కి **మనిషి అనుమతి** అడుగుతాయి (లేదా DELETE tools అసలు ఇవ్వవు). Week 8 లోని human-in-the-loop ఆలోచనే, ఒక్కో tool కి విడిగా.

---

## 6. Database Tools {#6-database-tools}

**Database tools** తో agent structured database నుంచి చదవగలదు, కొన్నిసార్లు రాయగలదు.

ఇది చాలా శక్తివంతం, ఎందుకంటే ముఖ్యమైన business సమాచారం చాలావరకు databases లోనే: customers, stock, orders, analytics. **"Product X ఇప్పుడు stock లో ఎన్ని ఉన్నాయి?"** లాంటి ఖచ్చితమైన ప్రశ్నలకి database tool తో జవాబు చెప్పొచ్చు. Model training data గానీ, documents మీద RAG గానీ దీన్ని నమ్మకంగా చెప్పలేవు.

కానీ జాగ్రత్తగా design చేయాలి:

- **చదవడం, రాయడం మధ్య తేడా చాలా ముఖ్యం.** చదవడానికి మాత్రమే అనుమతి చాలా safe. చాలా production systems కావాలనే agents కి **read-only** ఇస్తాయి, ఆలోచనలో తప్పు జరిగినా నిజమైన data పాడవ్వదు, పోదు.
- **Query safety ముఖ్యం.** Agent తనే SQL రాస్తే, మరీ పెద్దది, మరీ నెమ్మదిది, హాని చేసేది రాయొచ్చు, ముఖ్యంగా ఎవరైనా input తో మోసం చేస్తే. ఇంకా safe designs:
  - ఇష్టం వచ్చిన SQL బదులు **స్పష్టమైన tools**: `run_any_sql(query)` కాదు, `get_stock_level(product_id)`.
  - Agent కి కావాల్సిన tables మాత్రమే చూడగల **read-only database user**.
  - ఎన్ని rows రావాలి, query ఎంతసేపు నడవాలి అని **హద్దులు**.

```python
def get_stock_level(product_id: str) -> int:
    # Parameterized query: the input can't change the SQL itself
    row = db.execute(
        "SELECT quantity FROM inventory WHERE product_id = %s", (product_id,)
    ).fetchone()
    return row[0] if row else 0
```

---

## 7. Search Tools {#7-search-tools}

**Search tools** తో agent **తాజా** సమాచారం వెతుకుతుంది, ఎక్కువగా web లో, లేదా ఒక documents గుంపులో (Week 7 semantic search).

Week 7 లో RAG తో పాటు చూసిన పెద్ద లోపాన్ని ఇది తీరుస్తుంది: model జ్ఞానం **training ఆగిన తేదీ దగ్గర ఆగిపోతుంది**. ఈరోజు వార్తలు, ఇప్పటి ధరలు, library కొత్త version దానికి తెలియవు. Search tool తో కావాల్సినప్పుడే తాజా సమాచారం తెచ్చుకుంటుంది.

మామూలు search tool:

1. agent రాసిన text query తీసుకుంటుంది,
2. search engine కి లేదా knowledge source కి పంపుతుంది,
3. results జాబితా (titles, చిన్న ముక్కలు, links) ఇస్తుంది, agent చదివి వాడుకోవడానికి.

Week 7 advanced RAG పద్ధతులు ఇక్కడ కూడా పనికొస్తాయి:

- **Query transformation:** స్పష్టంగా లేని ప్రశ్నని మంచి search query గా మార్చడం ("that new python thing for packages" → "uv Python package manager").
- **Re-ranking:** బాగా సంబంధం ఉన్నవి ముందు వచ్చేలా results వరుస మార్చడం.

తేడా ఏంటంటే, పెద్ద పనిలో భాగంగా ఎప్పుడు వెతకాలి, ఏం వెతకాలి అని **agent తనే** నిర్ణయిస్తుంది.

---

## 8. Browser Tools {#8-browser-tools}

**Browser tools** తో agent నిజమైన web browser ని నడుపుతుంది. Search tool pages ని **చదువుతుంది**. Browser tool వాటితో **పనిచేస్తుంది**: buttons నొక్కడం, forms నింపి పంపడం, scroll, login, ఒక page నుంచి ఇంకో page కి వెళ్లడం, మనిషిలాగే.

Agent చేయగలవి చాలా పెరుగుతాయి: contact form పంపడం, basket లో వస్తువు పెట్టడం, API లేని website లో చాలా steps ఉన్న పని పూర్తి చేయడం.

కానీ నిజమైన సవాళ్లు ఉన్నాయి:

- **Websites గందరగోళం, తరచుగా మారతాయి.** Page layout మారినా సరైన button, field ని నమ్మకంగా వెతకాలి. (లోపల browser నడపడానికి మామూలుగా Playwright లాంటి libraries వాడతారు.)
- **నిజమైన ప్రభావం.** Browser agent నిజంగా కొనగలదు, నిజమైన account settings మార్చగలదు. అందుకే ముఖ్యమైన పనుల ముందు **మనిషి అనుమతి** (Week 8 human-in-the-loop) ఇక్కడ మరీ ముఖ్యం.
- **నమ్మలేని content.** AI agents ని మోసం చేయడానికే రాసిన దాచిన text web pages లో ఉండొచ్చు (prompt injection, Week 12). Browser agent చదివే ప్రతిదాన్నీ నమ్మలేనిదిగా చూడాలి.

---

## 9. File System Tools {#9-file-system-tools}

**File system tools** తో agent files, folders ని చదవగలదు, తయారుచేయగలదు, మార్చగలదు, జరపగలదు, సర్దగలదు.

Documents, code తో పనిచేసే agents కి ఇవి తప్పనిసరి. Coding agent source files చదివి, మార్చి, కొత్తవి తయారుచేస్తుంది. Documents agent reports folder చదివి, summary చేసి, సర్దుతుంది.

Database tools లాగే **హద్దు** చాలా ముఖ్యం. మంచి system, agent ఏ files, folders ముట్టుకోవచ్చో కట్టడి చేస్తుంది, ఉదా. **project folder మాత్రమే**, మొత్తం computer కాదు. ఇంటికి వచ్చిన plumber కి bathroom చూపిస్తారు, బీరువా తాళం ఇవ్వరు కదా:

```python
from pathlib import Path

PROJECT_ROOT = Path("/workspace/my-project").resolve()

def safe_path(user_path: str) -> Path:
    path = (PROJECT_ROOT / user_path).resolve()
    if not path.is_relative_to(PROJECT_ROOT):          # blocks tricks like "../../etc/passwd"
        raise PermissionError("Access outside the project folder is not allowed")
    return path
```

Agent తెలియక చేసే తప్పుల నుంచి, చూడకూడనిది చదివించాలని, మార్చాలని కావాలని చేసే మోసాల నుంచి రెండిటి నుంచీ కాపాడుతుంది.

---

## 10. Code Execution {#10-code-execution}

**Code execution tools** తో agent **నిజమైన code రాసి, నడిపి**, అసలు result చూస్తుంది. ఆ code ఏం చేస్తుందో ఊహించడం మాత్రమే కాదు.

ఎందుకు ఇంత పనికొస్తుంది? Language models calculators కావు. Patterns చూసి text రాస్తాయి. లెక్కల్లో, చాలా steps ఉన్న logic లో చిన్న తప్పులు చేస్తాయి, ఎందుకంటే జవాబు **లెక్కించడం** లేదు, **ఊహిస్తున్నాయి**. Code నడపగలిగితే script రాసి ఖచ్చితమైన, నిర్ధారించిన జవాబు తెస్తుంది. పెద్ద లెక్కని నోటితో కాకుండా calculator తో చేసినట్టు:

```text
User: What's the average order value for these 2,000 orders? (CSV attached)

Without code execution: the model "estimates" — often wrong.
With code execution:    the model writes
                          import pandas as pd
                          df = pd.read_csv("orders.csv")
                          print(df["total"].mean())
                        → 47.83   (exact)
```

Code ఎప్పుడూ **sandbox** లోనే నడవాలి: CPU, memory, సమయం, files, network అన్నిటికీ హద్దులు ఉన్న విడి చోటు (గట్టిగా కట్టడి చేసిన container లాంటిది, Week 1). కట్టడి లేని code ఆ machine మీద దాదాపు ఏదైనా చేయగలదు. Agent కి ఇవ్వగల tools లో ఇది **అతి శక్తివంతం, అతి ప్రమాదం** రెండూ, అందుకే కట్టడి తప్పనిసరి.

---

## 11. Error Recovery {#11-error-recovery}

నిజమైన systems లో tools **ఎప్పుడూ** fail అవుతూనే ఉంటాయి: website పడిపోయింది, API error ఇచ్చింది, search లో ఏమీ దొరకలేదు, agent రాసిన code లో bug ఉంది.

చెడ్డగా design చేసిన agent crash అవుతుంది, ఇరుక్కుపోతుంది. మంచి agent fail అవ్వడాన్ని **ముందే ఊహించి** ప్రశాంతంగా చూసుకుంటుంది.

రెండు విషయాలు కావాలి:

**1. ఏ రకం result వచ్చిందో గుర్తించడం.** ఇవి చాలా వేరు వేరు:

| Result | అర్థం | ఏం చేయాలి? |
|---|---|---|
| `[]` (ఏమీ లేదు) | Tool పనిచేసింది. అక్కడ ఏమీ లేదు, అంతే. | వేరేలా వెతకండి, లేదా ఏమీ దొరకలేదని user కి చెప్పండి |
| `503 Service Unavailable` | Tool fail అయింది, బహుశా కాసేపే | ఆగి మళ్లీ ప్రయత్నించండి |
| `400 Invalid order ID format` | Agent తప్పు input పంపింది | Input సరిచేసి మళ్లీ ప్రయత్నించండి |
| `403 Forbidden` | Agent కి దీనికి అనుమతి లేదు | మళ్లీ ప్రయత్నించకండి. వివరించండి లేదా మనిషికి చెప్పండి |

**2. తర్వాత ఏం చేయాలో నిర్ణయించడం.** వేరే దారి, మళ్లీ ప్రయత్నం, లేదా ఈ భాగం ఇప్పుడు చేయలేమని user కి నిజాయితీగా చెప్పడం. **ఎప్పుడూ చేయకూడనిది**: నిశ్శబ్దంగా వదిలేయడం, ఇంకా ఘోరంగా fail ని దాచడానికి **జవాబు కల్పించడం**.

మంచి అలవాటు: errors ని crash గా కాకుండా **స్పష్టమైన, చదవగల messages** గా model కి ఇవ్వండి, దాని గురించి ఆలోచించగలదు:

```python
try:
    result = get_order_status(order_id)
except OrderNotFound:
    result = {"error": f"No order found with ID {order_id}. Ask the user to check it."}
```

ఇది Week 8 **Reflection pattern** కి కలుస్తుంది: ప్రతి పని తర్వాత నిజంగా జరిగిందా అని చూసి, దాన్ని బట్టి తర్వాత step, అంతా అనుకున్నట్టే జరిగిందని ముందుకి దూసుకుపోకుండా.

---

## 12. Retry Strategies {#12-retry-strategies}

**Retry strategies** ఒక స్పష్టమైన ప్రశ్నకి జవాబు: **fail అయిన పనిని ఎప్పుడు, ఎలా మళ్లీ ప్రయత్నించాలి?**

ప్రతి failure కి మళ్లీ ప్రయత్నం అక్కర్లేదు:

- **Transient failures** తాత్కాలికం, కాసేపట్లో మళ్లీ చేస్తే బహుశా అవుతుంది: కాసేపు మునిగిపోయిన service (`503`), rate limit (`429`), network అంతరాయం, timeout.
- **Persistent failures** ఎన్నిసార్లు చేసినా మారవు: తప్పు input (`400`), అనుమతి లేదు (`403`), tool అసలు చేయలేనిది.

మంచి పద్ధతి:

- **Transient failures కే మళ్లీ ప్రయత్నించండి.**
- **Exponential backoff వాడండి:** ప్రతిసారీ ఎక్కువసేపు ఆగండి (ఉదా. 1s, తర్వాత 2s, తర్వాత 4s), ఇబ్బందిపడుతున్న service ని బాదకుండా. కొంచెం random "jitter" కలిపితే చాలామంది ఒకే క్షణంలో మళ్లీ రారు.
- **ఎన్నిసార్లు అని హద్దు పెట్టండి**, శాశ్వతంగా పాడైన పని ఎప్పటికీ తిరుగుతూ సమయం, డబ్బు తగలబెట్టకుండా.

```python
import random
import time

RETRYABLE = {429, 500, 502, 503, 504}

def call_with_retry(fn, max_attempts=4):
    for attempt in range(max_attempts):
        try:
            return fn()
        except ApiError as e:
            if e.status not in RETRYABLE or attempt == max_attempts - 1:
                raise                                   # persistent error, or out of attempts
            time.sleep(2 ** attempt + random.random())  # backoff: ~1s, 2s, 4s (+ jitter)
```

**ఒక ముఖ్యమైన జాగ్రత్త:** ఏదైనా **మార్చే** పనులని మళ్లీ ప్రయత్నించేటప్పుడు చూసుకోండి: order పెట్టడం, email పంపడం, డబ్బు తీసుకోవడం. మొదటిసారి నిజంగా అయిపోయి, కబురు మాత్రం పోయి ఉంటే, మళ్లీ చేస్తే **రెండోది** తయారవుతుంది. UPI లో "pending" అని చూపించాక మళ్లీ pay చేసి, రెండుసార్లు డబ్బు పోయినట్టు. దీనికి మందు, అలాంటి పనులని **idempotent** గా design చేయడం: రెండుసార్లు చేసినా ఒక్కసారి చేసిన ఫలితమే (మామూలుగా server గుర్తుపట్టగల ప్రత్యేకమైన request ID పంపడం). Week 11 production agentic system design లో ఈ ఆలోచన మళ్లీ.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ముఖ్యమైన ఆలోచన |
|---|---|
| **Function calling** | Model structured గా tool అడుగుతుంది. మీ code నడుపుతుంది, ముందు check చేయగలదు. |
| **Tool selection** | స్పష్టమైన వివరణలు, తక్కువ tools ఉంటే మంచి ఎంపికలు |
| **Structured outputs** | Software నమ్మగల, schema తో check చేసిన ఖచ్చితమైన formats |
| **API integration** | Keys safe గా, జవాబులు చిన్నగా, వివరణలు స్పష్టంగా |
| **REST tools** | GET ప్రమాదం తక్కువ. DELETE కి జాగ్రత్త లేదా అనుమతి. |
| **Database tools** | Read-only, స్పష్టమైన tools, parameterized queries |
| **Search tools** | Training ఆగిన తేదీ దాటిన తాజా సమాచారం |
| **Browser tools** | నిజమైన పని, నిజమైన ప్రమాదం: మనిషి అనుమతి వాడండి |
| **File system tools** | Agent కి నిజంగా కావాల్సిన folders కే కట్టడి |
| **Code execution** | ఖచ్చితమైన జవాబులు, కానీ sandbox లోపల మాత్రమే |
| **Error recovery** | Error రకం గుర్తించండి, జవాబు ఎప్పుడూ కల్పించకండి |
| **Retry strategies** | Transient errors కే, backoff, హద్దుతో. రెండుసార్లు జరగకుండా చూడండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **tools agents కి నిజమైన శక్తి ఇస్తాయి. కాబట్టి ప్రతి tool కి స్పష్టమైన పని, కట్టడి చేసిన హద్దు, fail అయితే ఏం చేయాలో plan ఉండాలి.**

తర్వాత **Agent Interoperability & Computer Use** లో APIs, function calling, MCP, agents ని పక్కపక్కన పోల్చి, A2A తో agents ని ఒకదానికొకటి కలిపి, API అసలు లేనప్పుడు screen నడపనిద్దాం.
