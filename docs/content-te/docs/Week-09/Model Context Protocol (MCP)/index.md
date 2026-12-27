---
title: "Model Context Protocol (MCP)"
description: "AI apps ని tools, data కి కలిపే ఒకే పద్ధతి: MCP host, client, server, resources, prompts, tools, transports, authentication, security."
weight: 81
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో agents కి memory ఇచ్చాం. ఈ page లో agents ని **బయట ప్రపంచానికి** కలుపుదాం: files, databases, GitHub, Slack, company systems, ఇంకా చాలా.

సమస్య ఇదీ. మీ AI app మీ company tickets system వాడాలి. కలపడానికి custom code రాశారు. తర్వాత GitHub వాడాలి, ఇంకొంచెం custom code. తర్వాత ఇంకో team వేరే AI app కట్టింది, అవే connections కావాలి, మళ్లీ అన్నీ రాశారు.

5 AI apps, 10 tools ఉంటే, **5 × 10 = 50** విడి integrations దాకా. దీన్ని **M×N problem** అంటారు.

**MCP (Model Context Protocol)** దీన్ని సరిచేస్తుంది: AI apps, tools మాట్లాడుకోవడానికి ఒకే పద్ధతి. ప్రతి tool **ఒక్క** MCP server కడుతుంది. ప్రతి AI app MCP ని **ఒక్కసారి** support చేస్తుంది. అప్పుడు ఏ MCP app అయినా ఏ MCP tool అయినా వాడొచ్చు:

```text
Without MCP:  5 apps × 10 tools = 50 custom integrations
With MCP:     5 apps + 10 tools = 15 standard pieces
```

సరిగ్గా సరిపోయే ఉదాహరణ **USB-C**. ముందు ఒక్కో phone కి ఒక్కో charger, ఒక్కో wire. ఇప్పుడు ఒకే port, చాలా companies చాలా devices కి. AI apps ని tools, data కి కలిపే అలాంటి port అవ్వాలనేదే MCP ఉద్దేశం.

ఎక్కడి నుంచి వచ్చింది? 2024 చివర్లో Anthropic open standard గా తెచ్చింది, industry అంతా తొందరగా తీసుకుంది. ఇప్పుడు Linux Foundation లోని Agentic AI Foundation కింద అందరి ముందూ అభివృద్ధి అవుతోంది, చాలా AI apps, tool vendors support చేస్తున్నాయి.

> **Pages వరుస గురించి:** MCP ఎక్కువగా AI app కి **tools** అందించే పద్ధతి. Tool వాడాలని model నిజంగా ఎలా నిర్ణయిస్తుందో తర్వాత page **Tool Calling** లో లోతుగా. ఈ page కి ఈ చిన్న ఆలోచన చాలు: model "`get_weather` ని `city = Paris` తో పిలువు" లాంటి structured అభ్యర్థన ఇవ్వగలదు, application దాన్ని నడిపి result తిరిగి ఇస్తుంది.

---

## 1. MCP Fundamentals {#1-mcp-fundamentals}

MCP ఒక **open protocol**: AI applications బయట systems నుంచి **context** (data), **capabilities** (tools) ఎలా తీసుకోవాలో చెప్పే, అందరికీ అందుబాటులో ఉన్న ఒకేలాంటి rules.

"Protocol" అనే మాట ముఖ్యం. **HTTP** అనే protocol వల్ల ఏ web browser అయినా ఏ website తోనైనా మాట్లాడగలదు, ఎవరు కట్టినా సరే. AI apps, బయట tools కి MCP అదే చేస్తుంది.

MCP **చూసుకోనివి** కూడా తెలియాలి:

| MCP **చెప్పేవి** | MCP **చెప్పనివి** |
|---|---|
| Tool server దగ్గర ఏమున్నాయో AI app ఎలా తెలుసుకోవాలి | App ఏ language model వాడాలి |
| Requests, results ఏ format లో, ఎలా పంపాలి | Model ఎలా ఆలోచించాలి, నిర్ణయించాలి |
| Connections కి అనుమతి ఎలా | App లోపల context ని ఎలా చూసుకోవాలి |

MCP **connection** కి standard, రెండు చివర్ల AI ఎలా ఆలోచిస్తుందో దానికి కాదు.

---

## 2. MCP Architecture {#2-mcp-architecture}

MCP **client-server architecture** వాడుతుంది, software లో చాలా మామూలు pattern. మూడు పాత్రలు:

- **Host:** మనిషి నిజంగా వాడే AI application: Claude Desktop, Claude Code, AI features ఉన్న IDE, లేదా మీ సొంత agent app.
- **MCP client:** host **లోపల** ఉండే భాగం, **ఒక్క** MCP server తో connection చూసుకుంటుంది. Host ప్రతి server కి ఒక client తయారుచేస్తుంది. File system server, database server, search server కి కలిశారా? Host లోపల మూడు clients.
- **MCP server:** MCP పద్ధతిలో సామర్థ్యాలు (tools, data, prompt templates) ఇచ్చే బయటి program.

```text
┌──────────── HOST (e.g. Claude Desktop) ────────────┐
│                                                     │
│  MCP client A ──────────────► MCP server: Files     │
│  MCP client B ──────────────► MCP server: GitHub    │
│  MCP client C ──────────────► MCP server: Database  │
│                                                     │
└─────────────────────────────────────────────────────┘
```

ఇలా ఊహించుకోండి: **host మీ phone**. ప్రతి **MCP client ఒక app** (banking, messaging, maps). ప్రతి **MCP server ఆ app మాట్లాడే దూరపు service**. Phone ఒకేసారి చాలా apps నడుపుతుంది, ఒక్కోటి తన service తో తన సొంత connection ఉంచుకుంటుంది. Apps కి ఒకదాని గురించి ఇంకోదానికి తెలియక్కర్లేదు.

---

## 3. MCP Client {#3-mcp-client}

**MCP client** host లోపల ఉండి **ఒక్క** MCP server తో మాట్లాడే వివరాలన్నీ చూసుకుంటుంది: connection తెరవడం, సరైన format లో requests పంపడం, జవాబులు అందుకోవడం. Host కి, ఆ server కి మధ్య ప్రత్యేకమైన కబురు మోసేది ఇదే.

ప్రతి client కి తన server తో **ఒకటికి ఒకటి** సంబంధం. అందుకే అన్నీ విడివిడిగా ఉంటాయి. AI app కి కొత్త సామర్థ్యం కావాలంటే కొత్త client-server జంట కలిపితే చాలు, ఉన్నవి అస్సలు మారవు.

User గా clients ని నేరుగా చూడటం అరుదు, తెర వెనక plumbing అవి. మామూలుగా app settings లో server కలుపుతారు, client ని app తనే తయారుచేస్తుంది. ఉదా. Claude Desktop లో ఇది చిన్న JSON config:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/alex/projects"]
    }
  }
}
```

ఇది host కి చెప్పేది: "ఈ file system server మొదలుపెట్టు, `projects` folder కి మాత్రమే కట్టడి చేయి, దానికి ఒక client కలుపు."

---

## 4. MCP Server {#4-mcp-server}

**MCP server** అంటే కలిసిన ఏ MCP client కైనా కొన్ని స్పష్టమైన సామర్థ్యాలు ఇచ్చే విడి program. ఒక్కో server మామూలుగా **ఒకే రంగం** చూసుకుంటుంది: ఒక database, tickets system, GitHub, company లోపలి API.

Design లక్ష్యం **విడివిడిగా ఉండటం**:

- ఒక system ని బాగా తెలిసినవాళ్లే (ఉదా. company database నడిపే team) దాని MCP server కట్టి చూసుకుంటారు, ఏ AI apps వాడతాయో తెలియక్కర్లేదు.
- AI app developers కి ప్రతి system లోపల ఎలా ఉందో తెలియక్కర్లేదు. MCP మాట్లాడితే చాలు, బాగా కట్టిన ఏ server కైనా కలవొచ్చు.

సింపుల్ server కట్టడం ఆశ్చర్యంగా చిన్నది. Official Python SDK తో ఉదాహరణ:

```python
from mcp.server import MCPServer      # SDK version 2 and later

mcp = MCPServer("weather")

@mcp.tool()
def get_weather(city: str) -> str:
    """Get the current weather for a city."""
    # In a real server, call a weather API here
    return f"It is 18°C and cloudy in {city}."

if __name__ == "__main__":
    mcp.run()   # serves the tool over MCP
```

(పాత tutorials లో `from mcp.server.fastmcp import FastMCP` అని కనిపిస్తుంది. అది SDK version 1. అదే class, పేరు మాత్రం వేరు. మిగతా example అంతా అలాగే ఉంటుంది.)

Function పేరు, type hints, docstring automatic గా tool వివరణగా మారతాయి, ఏ MCP client అయినా చూడొచ్చు.

Servers రెండు రకాలుగా నడుస్తాయి:

- **Local:** host ఉన్న అదే computer లో (మీ files, మీ apps కి మంచిది).
- **Remote:** internet మీద service గా (cloud, company services కి మంచిది).

ఒక్కోటి ఎలా మాట్లాడుతుందో కింద **transport layer** section లో.

---

## 5. MCP Resources {#5-mcp-resources}

MCP server మూడు ముఖ్యమైన రకాల వస్తువులు ఇవ్వగలదు, వీటిని **primitives** అంటారు: **resources**, **prompts**, **tools**. ముందు resources.

**Resources** అంటే AI వెనక context గా చదవగల **data** ముక్కలు: files లో విషయం, database records, documents, query results. ప్రతి resource కి ఒక URI address ఉంటుంది, `file:///reports/q3.md` లేదా `postgres://crm/customers/4512` లాగా.

ఈ ప్రశ్నకి జవాబు resources: **"AI చదవడానికి ఈ server ఏ సమాచారం ఇవ్వగలదు?"** RAG (Week 7) లోని documents, chunks లాంటి పాత్రే, custom integration బదులు MCP ఒకే పద్ధతిలో.

---

## 6. MCP Prompts {#6-mcp-prompts}

MCP లో **prompts** అంటే server ఇచ్చే **మళ్లీ వాడుకోగల prompt templates**. ప్రతి user మొదటి నుంచి మంచి prompt రాయకుండా, బాగా design చేసిన template ని server ఇస్తుంది, host దాన్ని user కి చూపించొచ్చు (మామూలుగా menu లో, లేదా slash command గా).

ఉదాహరణకి code review server `review_pull_request` prompt ఇవ్వొచ్చు. సరిగ్గా ఉందా, security, tests, style అన్నీ వరుసగా చూసేలా AI ని నడిపిస్తుంది. Users దాన్ని ఎంచుకుని pull request number ఇస్తే చాలు.

Tools, resources కంటే ఇది తక్కువ వాడతారు, కానీ విలువైనది: ఒక system experts **దాని గురించి అడిగే మంచి పద్ధతిని** అదే protocol తో పంచుకోవచ్చు. అమ్మ చేతి వంట recipe ని అందరికీ ఇచ్చినట్టు.

---

## 7. MCP Tools {#7-mcp-tools}

**Tools** ఎక్కువగా వాడే MCP primitive. AI చేయగల **పనులు**: GitHub issue తయారుచేయడం, tickets వెతకడం, database query నడపడం, message పంపడం.

తేడా గుర్తుపెట్టుకోవడానికి:

| Primitive | సింపుల్ ఆలోచన | మామూలుగా ఎవరు నిర్ణయిస్తారు? | ఉదాహరణ |
|---|---|---|---|
| **Resources** | **తెలుసుకోవాల్సినవి** | App లేదా user ఎంచుకుంటారు | `README.md` లోని విషయం |
| **Prompts** | **అడిగే** తీరులు | User ఎంచుకుంటారు | "Review this pull request" template |
| **Tools** | **చేసేవి** | పిలవాలని model నిర్ణయిస్తుంది | `create_issue(title, body)` |

ముఖ్యమైన లక్షణం **dynamic discovery**. Server దగ్గర ఏ tools ఉన్నాయో client కి ముందే తెలియక్కర్లేదు. అడుగుతుంది, server ప్రతి tool కి structured వివరణ ఇస్తుంది. Hotel లో కూర్చుని menu అడిగినట్టు:

```jsonc
// Client asks: what tools do you have?
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }

// Server replies:
{ "jsonrpc": "2.0", "id": 1, "result": { "tools": [
  { "name": "create_issue",
    "description": "Create a new GitHub issue in a repository",
    "inputSchema": { "type": "object",
      "properties": { "repo": {"type": "string"}, "title": {"type": "string"},
                      "body": {"type": "string"} },
      "required": ["repo", "title"] } }
]}}
```

తర్వాత model వాడాలని నిర్ణయిస్తే, client arguments తో `tools/call` request పంపుతుంది. Tools నడుస్తున్నప్పుడే తెలుస్తాయి కాబట్టి, server కొత్త tools కలపొచ్చు, కలిసిన apps మళ్లీ program చేయకుండానే వాడుకుంటాయి.

(**ఏ** tool, ఏ inputs తో పిలవాలో model ఎలా నిర్ణయిస్తుంది అనేది తర్వాత page.)

---

## 8. Transport Layer {#8-transport-layer}

MCP రెండు విషయాలని వేరు చేస్తుంది:

- **Data layer:** messages **అర్థం ఏంటి**, ఎలా ఉంటాయి.
- **Transport layer:** client, server మధ్య messages **ఎలా ప్రయాణిస్తాయి**.

ఉత్తరం లాంటిది: post లో వేసినా, courier చేసినా, చేతికి ఇచ్చినా లోపల రాసింది మారదు. వేరుగా ఉంచడం వల్ల అవే tools, resources, prompts, server దగ్గరే ఉందా, దూరంగా ఉందా బట్టి వేరు వేరు transports మీద వెళ్లొచ్చు.

ప్రతి transport కింద MCP messages **JSON-RPC 2.0** వాడతాయి. JSON లో రాసే requests, జవాబుల సింపుల్, బాగా వాడే format (పైన `tools/list` ఉదాహరణలో చూశారు). చదవడం, debug చేయడం సులువు, ఏ transport అయినా ఒకేలా ఉంటుంది.

---

## 9. stdio Transport {#9-stdio-transport}

**stdio transport** ("standard input/output") client, server **ఒకే computer** లో ఉన్నప్పుడు. Host, server ని తన child process గా మొదలుపెడుతుంది, తర్వాత ఆ process input, output streams ద్వారా మాట్లాడుకుంటాయి. Network అసలు లేదు. ఒకే ఇంట్లో పక్క గదిలో ఉన్నవాళ్లతో phone లేకుండా మాట్లాడినట్టు.

ఎందుకు వాడాలి?

- **Fast, సింపుల్:** network లేదు, ports లేవు, web server లేదు.
- **దగ్గర ఉన్నవాటికి సహజం:** మీ files చదవడం, రాయడం, మీ machine లో apps నడపడం.

ముందు చూసిన Claude Desktop config stdio ఏ వాడుతుంది: host `npx ... server-filesystem` నడిపి నేరుగా మాట్లాడుతుంది.

**ఇబ్బంది:** stdio **ఒకే machine లో మాత్రమే**. ఇంకో machine లో ఉన్న server కి కలవలేదు. దానికి తర్వాత transport కావాలి.

---

## 10. SSE Transport (and Streamable HTTP) {#10-sse-transport-and-streamable-http}

**Remote** servers కి MCP కి network transport కావాలి. ఇది కొన్నిసార్లు మారింది, కాబట్టి చరిత్ర తెలిస్తే మంచిది:

| Spec version | Remote transport | ఇప్పుడు |
|---|---|---|
| **2024-11-05** (మొదటిది) | **HTTP + SSE** (Server-Sent Events: మామూలు web connection మీద server messages వరుసగా పంపుతుంది) | ఇప్పుడు వద్దంటున్నారు (deprecated) |
| **2025-03-26** | **Streamable HTTP**: ఒకే మామూలు HTTP endpoint, అవసరమైతే stream కూడా చేస్తుంది, మామూలు web tools, login తో బాగా పనిచేస్తుంది | Standard అయింది |
| **2026-07-28** | Streamable HTTP ని **stateless** చేశారు: ప్రతి request తనంతట తానే పూర్తి, ఎక్కువసేపు ఉండే session లేదు | కొత్త version |

**2026-07-28** మార్పు పెద్దది. పాత మొదలు handshake, session IDs తీసేశారు, ప్రతి request లో కావాల్సినవన్నీ ఉంటాయి. `Mcp-Method` లాంటి headers కూడా కలిపారు, load balancers, gateways message లోపల చదవకుండానే సరైన చోటికి పంపొచ్చు. వేరే stateless web service లాగే, remote MCP servers ని load balancers వెనక scale చేయడం చాలా సులువు. కానీ ఇది **breaking change**: కొత్త servers, పాత clients కలిసి పనిచేయకపోవచ్చు.

కొత్తవాళ్లకి దీని అర్థం:

- **కొత్త** remote servers కి **Streamable HTTP** వాడండి, పాత HTTP+SSE కాదు.
- MCP ఇంకా వేగంగా మారుతోంది. కట్టే ముందు **official MCP specification, SDK docs చూడండి**. పాతబడిపోయి ఉండగల tutorial మీద మాత్రమే ఆధారపడకండి.

---

## 11. Authentication {#11-authentication}

**Authentication** అంటే ముఖ్యమైనది ఏదైనా పంచుకునే ముందు, client, server ఎవరితో మాట్లాడుతున్నాయో నిర్ధారించుకోవడం, ఆ server tools, data వాడటానికి client కి **అనుమతి** ఉందని చూసుకోవడం.

ఇది చాలా ముఖ్యం. MCP servers చాలాసార్లు ముఖ్యమైన systems కి తలుపులు: company database, ఎవరిదో email, రహస్య files. సరైన authentication లేకపోతే, కలవగలిగిన ఎవరైనా తమకి సంబంధం లేనివి చూడొచ్చు.

| Connection రకం | Authentication ఎలా? |
|---|---|
| **Local (stdio)** | మామూలుగా తేలిక. అన్నీ మీ machine లోనే, అక్కడ programs మొదలుపెట్టగలరంటే నమ్మకం ఉన్నట్టే. API keys లాంటి రహస్యాలని చాలాసార్లు environment variables గా ఇస్తారు. |
| **Remote (HTTP)** | తప్పనిసరి. MCP అనుమతి **OAuth 2.1** మీద ఆధారపడింది, "Sign in with…" buttons వెనక ఉన్న, బాగా పరీక్షించిన standard. User ఒప్పుకుంటారు, client కి హద్దులు ఉన్న అనుమతులతో token వస్తుంది. |

కొత్తది కనిపెట్టకుండా OAuth లాంటి ఉన్న standard వాడటం తెలివైన పని. నిజమైన వాడకంలో చాలా ఏళ్లుగా పరీక్షకి నిలబడింది.

---

## 12. Security {#12-security}

Security, authentication కంటే పెద్దది. Authentication "మీరు ఎవరు?" అని అడుగుతుంది. Security "లోపలికి అనుమతి ఉన్నా, ఈ connection ని తప్పుగా వాడొచ్చా?" అని కూడా అడుగుతుంది.

ముఖ్యమైనవి:

- **Least privilege.** Client కి నిజంగా కావాల్సిన tools, data మాత్రమే server చూపించాలి. Reports రాసే assistant కి `read_sales_data` కావాలి, `delete_table` కాదు.
- **ప్రతి input ని server లో validate చేయండి.** Tool కి ఏ arguments పంపాలో model నిర్ణయిస్తుంది, models ని **మోసం చేయొచ్చు**. User message లో, లేదా agent చదివే document లో చెడ్డ సూచన దాగి ఉండొచ్చు (**prompt injection**, Week 12 లో లోతుగా). అందుకే server తనే inputs check చేయాలి, model ఎప్పుడూ సరిగ్గా ప్రవర్తిస్తుందని అనుకోకూడదు.
- **Tool results తో కూడా జాగ్రత్త.** Server నుంచి వచ్చిన data నేరుగా model context లోకి వెళ్తుంది. పాడైన, చెడ్డ server అలా సూచనలు దూర్చొచ్చు.
- **ప్రమాదమైన పనులకి మనిషిని అడగండి.** చాలా hosts tool calls కి user అనుమతి అడుగుతాయి, ముఖ్యంగా మార్చేవి, delete చేసేవి.

ఇంకా పెద్ద ప్రశ్న **నమ్మకం**. ఎవరైనా MCP server పెట్టొచ్చు. తెలియని server కి కలవడం అంటే phone లో తెలియని app install చేసినట్టు: దాని code కి కొంత అందుబాటు, నమ్మకం ఇస్తున్నారు. **నమ్మకమైన, పేరున్న చోట్ల నుంచే** servers వాడండి, ఏ అనుమతులు అడుగుతున్నాయో చూడండి, తెలియనివాటితో జాగ్రత్త.

---

## 13. Enterprise MCP Design {#13-enterprise-mcp-design}

పెద్ద company చాలా teams, వేలమంది ఉద్యోగులతో MCP వాడితే, ఇంట్లో ఒక్కరే ప్రయోగాలు చేసే developer కి లేని అవసరాలు వస్తాయి:

| అవసరం | అర్థం | ఉదాహరణ |
|---|---|---|
| **Central governance** | ఏ MCP servers కి అనుమతి ఉందో company నిర్ణయిస్తుంది | అనుమతి ఉన్న servers జాబితా లోపలే. తెలియని servers block. |
| **Per-user access control** | ఒక్కొక్కరికీ వాళ్ల పాత్రకి తగ్గ అందుబాటు మాత్రమే | Sales ఉద్యోగి agent తన accounts మాత్రమే చదవగలదు, మొత్తం CRM కాదు. |
| **Auditability** | ఏ tools ని, ఎవరు, ఎప్పుడు పిలిచారో రాసి ఉంచడం | Security విచారణలు, compliance కి కావాలి. |
| **Reliability, scale** | చాలామంది ఒకేసారి వాడినా servers పడిపోకూడదు | Remote servers ని load balancers వెనక నడపండి, stateless 2026 transport దీన్ని సులువు చేసింది. |

చాలా companies తమ servers ముందు **MCP gateway** పెడతాయి. MCP traffic అంతటికీ login, అనుమతులు, logging, rate limits చూసుకునే ఒకే చోటు. Apartment gate దగ్గర security లాంటిది. Week 11 లో కలిసే AI gateway లాంటిదే.

ఈ course లో మళ్లీ మళ్లీ కనిపించే విషయం ఇది: prototype లో సులువుగా ప్రయత్నించగల technology, మొత్తం company లో safe గా నడవాలంటే అదనపు **engineering discipline** (governance, access control, logging, scaling) కావాలి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **MCP** | AI apps ని tools, data కి కలిపే ఒకే open standard, M×N problem తీరుస్తుంది |
| **Host / client / server** | మీరు వాడే app / ఒక్క server కి దాని connector / సామర్థ్యాలు ఇచ్చే బయటి program |
| **Resources** | AI చదవగల data |
| **Prompts** | మళ్లీ వాడుకోగల prompt templates |
| **Tools** | AI చేయగల పనులు, నడుస్తున్నప్పుడే తెలుస్తాయి |
| **JSON-RPC 2.0** | ప్రతి transport కింద ఉన్న message format |
| **stdio** | Local transport: ఒకే machine, network లేదు |
| **Streamable HTTP** | Remote transport, 2026-07-28 నుంచి stateless |
| **Authentication** | Remote servers కి OAuth 2.1 |
| **Security** | Least privilege, server లోనే validation, నమ్మకమైన sources మాత్రమే |
| **Enterprise design** | Governance, ఒక్కొక్కరికి తగ్గ అనుమతి, audit logs, scale |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **MCP తో connection ని ఒక్కసారి కట్టి, అన్నిచోట్లా వాడుకోవచ్చు.** AI కి అందరికీ సరిపోయే port లాంటిది.

తర్వాత **Tool Calling** లో ఆ connection ఇంకో వైపు చూద్దాం: tool వాడాలని model నిజంగా ఎలా నిర్ణయిస్తుంది, దాని requests ఎలా ఉంటాయి, agents వాడే ముఖ్యమైన tools రకాలు, tools fail అయితే ప్రశాంతంగా ఎలా చూసుకోవాలి.
