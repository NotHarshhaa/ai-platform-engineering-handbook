---
title: "Enterprise AI System Design"
description: "Enterprise AI systems ని ఒక పద్ధతిలో design చేద్దాం: size లెక్కలు, platforms, RAG, gateways, multi-agent, reliability, recovery."
weight: 171
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఇన్ని వారాల్లో విడి భాగాలు నేర్చుకున్నాం: RAG, agents, gateways, GPUs, guardrails, evals. వాటిలో మీకు ఏవి కావాలో ఎంచుకుని, వాటిని కలిపి, ఒకటి చెడిపోతే ఏం జరుగుతుందో తెలుసుకోవడమే **system design**.

ఒక పోలిక: ఇటుకలు, pipes, wiring గురించి తెలిసినంత మాత్రాన architect అయిపోరు. ఇంట్లో ఎవరు ఉంటారు, ఎంతమంది, budget ఎంత అని architect ముందు అడుగుతారు. **తర్వాతే** గీస్తారు.

ఈ page మళ్లీ మళ్లీ వాడుకోగల ఒక పద్ధతి ఇచ్చి, దాన్ని మొదటి నుంచి చివరిదాకా ఒకే ఉదాహరణ మీద వాడుతుంది:

> **మన ఉదాహరణ:** 20,000 మంది ఉద్యోగులు ఉన్న company కి లోపల వాడుకునే assistant కావాలి. 50,000 documents నుంచి ప్రశ్నలకి జవాబు చెప్పాలి, తర్వాత leave book చేయడం లాంటి చిన్న పనులు కూడా చేయాలి.

Week 18 లో ఏడు pages ఉన్నాయి:

1. **Enterprise AI System Design** (ఈ page): పద్ధతి, size లెక్కలు, ముఖ్యమైన designs.
2. **Enterprise AI Case Studies**: నిజంలా ఉండే పది పరిస్థితులు, నిర్ణయాలు, తప్పులు.
3. **Machine Learning System Design**: అదే ఆలోచన recommendations, fraud, forecasting కి.
4. **AI DevOps Engineer Interview Guide**,
5. **ML & MLOps Engineer Interview Guide**,
6. **Agentic AI Engineer Interview Guide**: ఆ roles కి ప్రశ్నలు, projects.
7. **Interview Preparation & Capstone**: ఇదంతా స్పష్టంగా చెప్పడం, ఒక project తో నిరూపించడం.

> **ఎలా ప్రాక్టీస్ చేయాలి:** ఒక్కో section చదివే ముందు, ఖాళీ కాగితం తీసుకుని మీ సొంత జవాబు గీయండి. తర్వాత పోల్చుకోండి.

---

## 1. AI System Design Fundamentals {#1-ai-system-design-fundamentals}

### ఆరు steps {#the-six-steps}

| Step | అడగాల్సింది | చేతికి వచ్చేది |
|---|---|---|
| **1. Clarify** | ఎవరు వాడతారు? దేనికి? ఏది ఎప్పుడూ జరగకూడదు? | చిన్న requirements జాబితా |
| **2. Estimate** | ఎన్ని requests, tokens, dollars? | సుమారు numbers |
| **3. Sketch** | పనిచేయగల అతి సింపుల్ design ఏది? | ఒక diagram |
| **4. Go deeper** | అతి కష్టమైన 2, 3 భాగాలు ఏవి? | వివరమైన ఎంపికలు, trade-offs |
| **5. Break it** | ఒక్కో భాగం fail అయితే, ఎవరైనా attack చేస్తే? | Fallbacks, limits |
| **6. Prove it** | పనిచేస్తుందని ఎలా తెలుస్తుంది? | Evals, metrics, rollout plan |

### రెండు రకాల requirements {#two-kinds-of-requirements}

- **Functional** requirements: ఏం చేస్తుంది. "HR ప్రశ్నలకి, sources తో జవాబు చెప్పాలి."
- **Non-functional** requirements: ఎంత బాగా చేస్తుంది. "95% requests కి మొదటి మాటలు 2 seconds లోపల రావాలి."

మామూలు software లో రాని కొన్ని ప్రశ్నలు AI systems లో వస్తాయి:

| ప్రశ్న | Design ని ఎందుకు మారుస్తుంది? |
|---|---|
| **తప్పు** జవాబు ఎంత చెడ్డది? | తప్పు సినిమా చెప్తే పర్వాలేదు. తప్పు మందు dose చెప్తే కుదరదు |
| జవాబుని **check** చేయొచ్చా? | Sources, లెక్కలు, లేదా ఒక మనిషి |
| **ఏ data** ఎవరు చూడొచ్చు? | Permissions search step దాకా వెళ్లాలి |
| Data company **బయటికి** వెళ్లొచ్చా? | API వాడాలా, self-hosting చేయాలా నిర్ణయిస్తుంది |
| **అసలు** AI కావాలా? | ఒక form, ఒక SQL query ఇంకా మంచిది కావొచ్చు |

### గీసే ముందే లెక్కేయండి {#estimate-before-you-draw}

మరీ పెద్దది గానీ, మరీ చిన్నది గానీ కట్టకుండా సుమారు numbers ఆపుతాయి:

```python
employees = 20_000
daily_users = employees * 0.30           # assume 30% use it on a working day
requests_per_day = daily_users * 8       # assume 8 questions each

average_rps = requests_per_day / (8 * 3600)     # spread over an 8-hour day
peak_rps = average_rps * 4                      # busy moments are often several times higher
in_flight = peak_rps * 5                        # each answer takes about 5 seconds

input_tokens, output_tokens = 4_000, 400        # per request
peak_tokens_per_minute = peak_rps * 60 * (input_tokens + output_tokens)

monthly = requests_per_day * 22                 # working days
cost = monthly * (input_tokens * 1 + output_tokens * 4) / 1_000_000   # example: $1 in, $4 out per million

print(f"{requests_per_day:,.0f} requests/day")               # 48,000 requests/day
print(f"{peak_rps:.1f} requests/second at peak")             # 6.7 requests/second at peak
print(f"{in_flight:.0f} requests running at once")           # 33 requests running at once
print(f"{peak_tokens_per_minute / 1e6:.2f}M tokens/minute")  # 1.76M tokens/minute
print(f"${cost:,.0f} per month")                             # $5,914 per month
```

ఈ numbers ఏం చెప్తున్నాయి:

- Web server కి **second కి 7 requests చిన్న విషయం**. డజన్ల కొద్దీ microservices అక్కర్లేదు.
- **నిమిషానికి 1.76 million tokens పెద్దది.** మొదటి అడ్డంకి బహుశా provider rate limit అవుతుంది, మొదటి రోజే అది చూసుకోండి.
- **నెలకి $5,914 తగ్గించడానికి కష్టపడటం మంచిదే**, కానీ నెలల తరబడి పని పెట్టేంత కాదు.

"Requests running at once" line **Little's law** వాడుతుంది: ఒకేసారి నడుస్తున్న requests = వచ్చే వేగం × ఒక్కోదానికి పట్టే సమయం. Tea కొట్టుకి కూడా ఇదే లెక్క: నిమిషానికి 5 మంది వచ్చి, ఒక్కొక్కరు 4 నిమిషాలు ఉంటే, ఎప్పుడు చూసినా 20 మంది ఉంటారు.

---

## 2. Enterprise AI Architecture {#2-enterprise-ai-architecture}

ఎక్కువ enterprise AI systems లో ఇవే layers ఉంటాయి:

```text
┌──────────────────────────────────────────────────────────────┐
│ 1. Experience     web chat · Slack/Teams · API · IDE         │
├──────────────────────────────────────────────────────────────┤
│ 2. Application    login · sessions · workflow or agent       │
├──────────────────────────────────────────────────────────────┤
│ 3. Knowledge      search · documents · tools (MCP) · memory  │
├──────────────────────────────────────────────────────────────┤
│ 4. AI gateway     routing · limits · caching · cost tracking │
├──────────────────────────────────────────────────────────────┤
│ 5. Models         provider APIs · self-hosted models         │
├──────────────────────────────────────────────────────────────┤
│ 6. Infrastructure Kubernetes · GPUs · databases · queues     │
└──────────────────────────────────────────────────────────────┘
   Across every layer:  identity · security · tracing · evals
```

రెండు rules ఈ diagram ని పనికొచ్చేలా చేస్తాయి:

1. **User ఎవరో అనే సమాచారం ప్రతి layer గుండా వెళ్లాలి.** Search step కి "assistant అడుగుతోంది" అని మాత్రమే తెలిస్తే, permissions వాడలేదు.
2. **ఒక్కో layer ని మార్చగలగాలి.** Model మార్చడం అంటే gateway settings మార్చడం అయ్యి ఉండాలి, ఇరవై applications మార్చడం కాదు.

### కట్టాలా, కొనాలా, రెండూనా? {#build-buy-or-both}

| భాగం | మామూలు ఎంపిక |
|---|---|
| Model | **కొనండి**, లేదా open model వాడండి |
| Gateway, tracing, vector database | ఉన్న product గానీ, open-source tool గానీ **తీసుకోండి** |
| మీ data pipeline, evals, business rules | **కట్టండి**: మీ అసలు బలం ఇక్కడే |

---

## 3. AI Platform Design {#3-ai-platform-design}

మన assistant ఒక application. తొందర్లోనే పది teams కి తమ సొంతది కావాలి. Plan లేకపోతే, ఒక్కొక్కరు సొంత provider ఎంచుకుని, సొంత API keys దాచుకుని, guardrails మళ్లీ మొదటి నుంచి కడతారు.

**AI platform** అందరికీ కావాల్సిన భాగాలని ఒక్కసారే ఇస్తుంది. Shopping mall లా ఆలోచించండి: ఒక్కో shop వేరు, కానీ current, security, parking అందరిదీ ఒకటే.

| Platform team ఇచ్చేవి | Product teams చూసుకునేవి |
|---|---|
| Gateway ద్వారా models అందుబాటు | తమ prompts, workflows |
| అందరికీ ఒకే ingestion, search | తమ documents, evaluation sets |
| Default guardrails, tracing | తమ ప్రత్యేక quality targets |
| కొత్త AI service కి templates (Week 4) | తమ users కి వచ్చే ఫలితం |

**మెట్లు మెట్లుగా పెంచండి:**

```text
Stage 1: gateway + cost tracking        (stops uncontrolled keys and spending)
Stage 2: tracing, evals, guardrails     (makes quality visible)
Stage 3: shared RAG and a tool catalogue (speeds up new teams)
Stage 4: self-hosted models, fine-tuning (only if the numbers justify it)
```

**అందరూ చేసే తప్పు**, ఎవరూ వాడకముందే పూర్తి platform కడుతూ ఏడాది గడపడం. **రెండు నిజమైన applications** తో కలిసి కట్టండి. ఒక్కటే ఉంటే నిజంగా అందరికీ కావాల్సింది ఏదో తెలియదు, ఒక్కటీ లేకపోతే ఊహే.

**Tenants ని వేరు చేయడం.** వేరు వేరు teams, customers కి, rules కి సరిపోయే అతి తేలికైన విభజన ఎంచుకోండి:

| విభజన | ఎలా | దేనికి మంచిది |
|---|---|---|
| **Shared** | ఒకే index, ప్రతి query కి tenant filter | Company లోపలి teams |
| **Split** | ఒక్కో tenant కి విడి index, schema | Business customers |
| **Fully isolated** | విడి database, keys, cluster | గట్టి చట్టాలు ఉన్న రంగాలు |

Shared index లో మర్చిపోయిన ఒక్క filter data ని బయటపెడుతుంది. అందుకే దాన్ని ప్రతి application లో కాకుండా **ఒకే మధ్య చోట** పెట్టండి, automatic గా test చేయండి.

---

## 4. Multi-Agent Architecture {#4-multi-agent-architecture}

మన assistant leave book చేయడం లాంటి పనులు **చేయాలి** కూడా. కొన్ని agents కావాలా?

పై నుంచి మొదలుపెట్టి, పనిచేసే మొదటి design దగ్గర ఆగండి:

| Design | ఎప్పుడు వాడాలి? |
|---|---|
| **1. Search తో ఒక LLM call** | ప్రశ్నలకి జవాబు చెప్పడం |
| **2. Fixed workflow** | Steps ముందే తెలుసు: balance చూడు, తేదీలు అడుగు, నిర్ధారించు, book చేయి |
| **3. Tools తో ఒక agent** | Steps మారుతూ ఉంటాయి |
| **4. Supervisor, కింద specialists** | ఒక agent కి మరీ ఎక్కువ tools, rules, లేదా భాగాలు వేరు వేరు teams వి |

Leave booking steps ముందే తెలుసు, కాబట్టి అది **workflow**. Agent అక్కర్లేదు.

తర్వాత assistant HR, IT, finance మూడిటినీ చూసుకుంటూ, ఒక్కోదానికి పది tools, సొంత rules ఉన్నాయనుకోండి. అప్పుడు specialists సరిపోతాయి:

```text
                      ┌──► HR agent       (HR tools only)
user ──► supervisor ──┼──► IT agent       (IT tools only)
                      └──► Finance agent  (read-only; a person approves payments)
```

విడదీసే ముందు దాని ఖర్చు తెలుసుకోండి:

- **ఎక్కువ tokens:** ప్రతి agent కి సొంత context కావాలి. Multi-agent systems ఒక్క agent కంటే కొన్ని రెట్లు ఎక్కువ వాడొచ్చు.
- **పోయే సమాచారం:** ఒకరి నుంచి ఇంకొకరికి అప్పగించే ప్రతిసారీ వివరాలు పోతాయి. Chat summary మాత్రమే కాకుండా IDs, limits, లక్ష్యం లాంటి structured data పంపండి.
- **Debugging కష్టం:** అన్ని agents కీ ఒకే trace ID వాడండి (Week 10).

**అతి ముఖ్యమైన safety rule:** ఒక్కో agent కి కావాల్సిన tools మాత్రమే ఇవ్వండి. Permissions ని నిజమైన user గుర్తింపుతో, **tool లోపల** check చేయండి. "Never approve payments" అని చెప్పే prompt ఒక విన్నపం. లేని permission ఒక గోడ.

---

## 5. RAG System Design {#5-rag-system-design}

ఇప్పుడు మన assistant అసలు భాగం. విడి విడిగా రెండు దారులు ఉన్నాయి:

```text
INGESTION (in the background, when documents change)
sources ──► queue ──► parse ──► chunk + permissions ──► embed ──► index

QUESTION (live, the user is waiting)
question ──► rewrite ──► hybrid search + permission filter ──► re-rank ──► LLM ──► check ──► answer
```

విడిగా ఉంచితే, పెద్ద documents గుట్ట ఎక్కిస్తున్నా users కి ఎప్పుడూ నెమ్మదవ్వదు. Restaurant లో సరుకులు వెనక తలుపు నుంచి, customers ముందు తలుపు నుంచి వచ్చినట్టు.

### Index ఎంత పెద్దది? {#sizing-the-index}

```python
documents = 50_000
chunks = documents * 20                  # about 20 chunks per document
dimensions = 1536
raw_gb = chunks * dimensions * 4 / 1e9   # 4 bytes per number

print(f"{chunks:,} chunks, {raw_gb:.1f} GB of vectors")   # 1,000,000 chunks, 6.1 GB of vectors
```

Index కి, text కి సుమారు రెట్టింపు అనుకోండి. Million chunks **PostgreSQL తో pgvector** లో హాయిగా సరిపోతాయి, కాబట్టి ఇక్కడ విడి vector database అవసరం లేదు.

### ఒక్కో step కి సమయం budget {#giving-each-step-a-time-budget}

మొదటి మాటలు 2 seconds లోపల రావాలనేది target:

| Step | Budget |
|---|---|
| Login, permissions చూడటం | 50 ms |
| ప్రశ్నని మళ్లీ రాయడం (చిన్న model) | 300 ms |
| Embed, search | 150 ms |
| Re-rank | 200 ms |
| LLM: మొదటి token దాకా | 900 ms |
| **మొత్తం** | **1,600 ms**, ఇంకా 400 ms మిగులు |

ఇలాంటి budget ఉంటే మాటలు స్పష్టంగా ఉంటాయి. జవాబు చెప్పే ముందు ఇంకో LLM check చేర్చాలా? మిగిలిన 400 ms లో సరిపోవాలి, లేదా ఇంకేదైనా తీసేయాలి. నెల జీతంలో కొత్త EMI పెట్టుకునే ముందు చూసుకున్నట్టే.

### కష్టమైన భాగాలు {#the-hard-parts}

| సమస్య | Design ఎంపిక |
|---|---|
| **Permissions** | Source నుంచి access groups copy చేసి, search చేస్తుండగానే filter చేయండి |
| **Permissions మారడం** | Content తో కలపకుండా, తరచుగా sync చేయండి. Access తీసేయడం అర్జెంటు, spelling తప్పు సరిచేయడం కాదు |
| **పాతబడిన documents** | తేదీలు, owners దాచండి, కొత్తవాటికి ముందు చోటు ఇవ్వండి, తీసేసినవి delete చేయండి |
| **మంచి result దొరకకపోతే** | ఆ మాట చెప్పండి, ఒక మనిషిని గానీ, form ని గానీ చూపించండి |
| **నమ్మకం** | ప్రతి జవాబుకీ source link ఇవ్వండి |

---

## 6. AI Gateway Design {#6-ai-gateway-design}

ప్రతి model call ఒకే gateway గుండా వెళ్తుంది (Week 11). ఒక్కో request కి అది ఒక చిన్న జాబితా చూసుకుంటూ వెళ్తుంది:

```text
request ──► who is it? ──► within budget? ──► cached? ──► choose a model ──► call
                                                                              │
              log tokens, cost, and speed ◄── retry or use a fallback ◄───────┘
```

| నిర్ణయం | సలహా |
|---|---|
| **Model పేర్లు** | Apps ఒక ప్రత్యేక model ని కాకుండా `chat-default` ని అడగాలి. అప్పుడు evals నడిపాక, ఒకే చోట upgrade చేయొచ్చు |
| **Limits** | ఒక్కో team కి, requests లో మాత్రమే కాకుండా tokens, dollars లో పెట్టండి |
| **Retries** | కొద్దిసేపటి errors కి మాత్రమే, పెరిగే wait తో, ఒక హద్దుతో. App లో కూడా retry చేయకండి, లేకపోతే ప్రయత్నాలు రెట్లు రెట్లు పెరుగుతాయి |
| **Fallback** | రెండో model ని మీ evals తో **ముందే** test చేయండి. Prompts అన్నిసార్లూ అలాగే పనిచేయవు |
| **Caching** | వేరు వేరు permissions ఉన్న users మధ్య దాచిన జవాబులు ఎప్పుడూ పంచకండి |
| **Logs** | Default గా sizes, ఖర్చులు, సమయాలు రాయండి. పూర్తి text స్పష్టమైన rules ఉంటేనే |

అన్నీ gateway మీదే ఆధారపడతాయి, కాబట్టి దాన్ని **సింపుల్ గా, stateless గా** ఉంచి, కొన్ని copies నడపండి. ఇక్కడ చేర్చిన ఒక నెమ్మదైన security check, company మొత్తాన్నీ నెమ్మది చేస్తుంది. Toll gate దగ్గర ఒక్క counter నెమ్మదైతే highway అంతా ఆగినట్టు.

---

## 7. AI Infrastructure Design {#7-ai-infrastructure-design}

### API వాడాలా, self-host చేయాలా? {#api-or-self-hosted}

| Provider API ఎంచుకోండి | Self-hosting ఎంచుకోండి |
|---|---|
| ఇప్పుడే మొదలుపెడుతున్నారు, లేదా traffic పెరుగుతూ తగ్గుతూ ఉంటుంది | Traffic ఎక్కువగా, ఒకేలా ఉంటుంది |
| అతి శక్తివంతమైన models కావాలి | చిన్న, లేదా fine-tuned model చాలు |
| చిన్న team | రాత్రి కూడా GPUs చూసుకునే మనుషులు ఉన్నారు |
| మీ data rules ని contracts చూసుకుంటాయి | Data మీ network దాటి వెళ్లకూడదు |

మన ఉదాహరణలో నెలకి సుమారు $6,000, office సమయంలోనే traffic. కాబట్టి **API** స్పష్టమైన ఎంపిక. అప్పుడప్పుడు ప్రయాణానికి సొంత car కొనకుండా cab వాడినట్టు.

### Self-host చేస్తే: ఎన్ని GPUs? {#if-you-do-self-host-how-many-gpus}

మీ speed target ని చేరుతూనే, ఒక server second కి ఎన్ని tokens ఇస్తుందో **కొలవండి**. తర్వాత లెక్కేయండి:

```python
import math

peak_output = 6.67 * 400                 # requests/second × output tokens = about 2,670 tokens/second
per_server = 1_500                       # measured on YOUR model, hardware, and prompts
target_load = 0.70                       # keep 30% free for bursts

needed = math.ceil(peak_output / (per_server * target_load))
print(needed, "servers, plus 1 spare =", needed + 1)   # 3 servers, plus 1 spare = 4
```

`per_server` ని marketing page నుంచి ఎప్పుడూ తీసుకోకండి. Prompt పొడవు, model, settings మీద అది చాలా ఆధారపడుతుంది (Week 13).

### వేరు వేరు పనులని విడిగా ఉంచండి {#separate-kinds-of-work}

| పని | ఎక్కడ నడుస్తుంది? |
|---|---|
| Live జవాబులు | ఎప్పుడూ on లో ఉండే servers, queue పొడవు బట్టి scale |
| రాత్రిపూట documents process | చవకైన, మధ్యలో ఆగిపోగల (spot) machines, progress save చేసుకుంటూ |
| Training, fine-tuning | సొంత pool, live users GPUs ని ఎప్పుడూ తీసుకోకుండా |

---

## 8. Scalability {#8-scalability}

**Servers చేర్చే ముందు అడ్డంకి ఎక్కడుందో కనుక్కోండి.** AI systems లో అది web servers అవ్వడం చాలా అరుదు:

| అడ్డంకి | గుర్తు | Fix |
|---|---|---|
| Provider rate limit | `429` errors | ఎక్కువ quota, చిన్న prompts, రెండో provider |
| GPU memory | Queue లో ఎదురుచూసే requests | ఇంకా servers, చిన్న contexts, quantization |
| Database connections | రద్దీ సమయంలో timeouts | Connection pool |
| నెమ్మదైన tools | p95 ఎక్కువ, CPU వాడకం తక్కువ | Timeouts, ఒకేసారి calls, caching |
| Ingestion | Documents గంటల కొద్దీ పాతవి | ఎక్కువ workers తో queue |

పనికొచ్చే అలవాట్లు:

- **Servers ని stateless గా ఉంచండి.** Conversations ని database లో దాచండి, ఏ server అయినా ఏ request కైనా జవాబు చెప్పేలా.
- **పొడవైన పనులకి queue వాడండి.** User connection ని ఐదు నిమిషాలు పట్టి ఉంచకుండా, వెంటనే job ID ఇచ్చేయండి. Passport office లో token ఇచ్చినట్టు.
- **సరైన గుర్తు చూసి scale చేయండి.** LLM కోసం ఎదురుచూస్తుంటే CPU తక్కువే ఉంటుంది. నడుస్తున్న requests, లేదా queue పొడవు వాడండి.
- **రద్దీలో system ని కాపాడండి.** అందరికీ నెమ్మదవ్వడం కంటే, కొద్దిమందికి "please try again" చెప్పడం మంచిది. దీన్ని **load shedding** అంటారు.

---

## 9. Reliability {#9-reliability}

ఒక request కొన్ని భాగాల గుండా వెళ్తుంది, **failures కలుస్తూ పోతాయి**. మూడు services కావాలి, ఒక్కోటి 99.9% సమయం పనిచేస్తుంది అనుకుంటే:

```python
hours = 30 * 24
one = 0.999
three = one ** 3
print(f"{three:.4f}, so about {(1 - three) * hours:.1f} hours down per month")
# 0.9970, so about 2.2 hours down per month

two_providers = 1 - (1 - 0.995) ** 2     # works if EITHER provider works
print(f"{two_providers:.6f}")            # 0.999975
```

Fallback చాలా సాయపడుతుంది, కానీ రెండూ నిజంగా **ఒకదాని మీద ఒకటి ఆధారపడనప్పుడే**. ఒకే cloud region లోని రెండు models కలిసే fail అవ్వొచ్చు.

| పద్ధతి | మామూలు మాటల్లో |
|---|---|
| **Timeout** | ఎప్పటికీ ఎదురుచూడకు |
| **Retry with backoff** | మళ్లీ ప్రయత్నించు, ప్రతిసారీ ఇంకొంచెం ఎక్కువ ఆగి |
| **Circuit breaker** | చాలాసార్లు fail అయ్యాక, కొద్దిసేపు పిలవడం ఆపు |
| **Fallback** | వేరే model, లేదా ఇంకా సింపుల్ జవాబు వాడు |
| **Idempotency key** | రెండుసార్లు చేసినా ఒకసారి చేసినట్టే |

### పద్ధతిగా fail అవ్వండి {#fail-gracefully}

ఏదైనా చెడితే users కి ఏం ఇవ్వాలో ముందే నిర్ణయించుకోండి:

```text
Everything works        → full answer with sources
Re-ranker is down       → answer from the basic search order
Main model is down      → the fallback model
All models are down     → show the matching documents, with no AI answer
Permission check fails  → no answer at all
```

చివరి line గమనించండి. తప్పనిసరి కాని భాగాలు **fail open** అవ్వొచ్చు, అంటే అవి లేకుండానే system ముందుకెళ్తుంది. Security మాత్రం **fail closed** అవ్వాలి: user ఏం చూడొచ్చో నిర్ధారించుకోలేకపోతే, ఏమీ చూపించం.

ఇంకో మాట గుర్తుంచుకోండి: AI system "నడుస్తూనే" తప్పుగా ఉండొచ్చు. **Quality** కి సొంత targets కావాలి, ఉదా. "చూసిన sample జవాబుల్లో కనీసం 95% కి వాటి sources లో ఆధారం ఉండాలి."

---

## 10. High Availability {#10-high-availability}

**High availability (HA)** అంటే ఒక భాగం fail అయినా నడుస్తూనే ఉండటం.

| Target | 30 రోజుల్లో ఆగగల సమయం | మామూలు design |
|---|---|---|
| 99% | 7.2 గంటలు | ఒక zone, తొందరగా restart |
| 99.9% | 43 నిమిషాలు | Zones అంతా కొన్ని copies |
| 99.99% | 4.3 నిమిషాలు | అన్ని చోట్లా automatic failover, తరచుగా కొన్ని regions |

ఒక్కో అదనపు తొమ్మిదికి ముందుదానికంటే చాలా ఎక్కువ ఖర్చు. Company లోపలి assistant కి **99.9% చాలా ఎక్కువే**.

నిజంగా చేయాల్సినవి:

- ప్రతి service కి కనీసం రెండు copies, **వేరు వేరు zones** లో.
- తనంతట తనే బాధ్యత తీసుకునే standby copy ఉన్న database.
- రద్దీ సమయంలో ఒక zone పోయినా సరిపడే ఖాళీ. మూడు zones ఒక్కోటి 90% మీద నడుస్తుంటే, ఒకటి పోతే మిగతా రెండిటి మీద మోయలేని భారం పడుతుంది.
- **నిజంగా అర్థం ఉన్నదాన్ని** చూసే health checks, కానీ LLM provider ఆగిందని ప్రతి server ని restart చేసేవి కాకూడదు (Week 1).

---

## 11. Disaster Recovery {#11-disaster-recovery}

చెడిన ఒక భాగాన్ని HA చూసుకుంటుంది. పెద్ద సంఘటనని **disaster recovery (DR)** చూసుకుంటుంది: region పోవడం, database delete అవ్వడం, attack.

Plan ని రెండు numbers నిర్ణయిస్తాయి:

- **RTO** (recovery time objective): ఎంతసేపు ఆగి ఉండొచ్చు?
- **RPO** (recovery point objective): ఈమధ్య data ఎంత పోయినా పర్వాలేదు?

| ఏది | పోతే | Plan |
|---|---|---|
| Conversations, settings | మళ్లీ తయారుచేయలేం | తరచుగా backups, వేరే region కి copy |
| Source documents | మొదటి system లో ఉంటాయి | అది నిజమేనా అని నిర్ధారించుకోండి |
| **Vector index** | మళ్లీ కట్టొచ్చు, కానీ **నెమ్మదిగా** | అయినా backup చేయండి |
| Prompts, configuration, infrastructure | అన్నీ Git లో ఉన్నాయి | మళ్లీ deploy |
| Evals, golden datasets | నెలల పని | Git లో, లేదా backup |
| Self-hosted model files | Online లో తీసేయొచ్చు | సొంత copy ఉంచుకోండి |

మళ్లీ కట్టడం సరిపడా తొందరగా అవుతుందా? Second కి 200 చొప్పున million chunks కి సుమారు 83 నిమిషాలు. Rate limit వల్ల second కి 20 అయితే, దాదాపు **14 గంటలు**. Index ని backup చేసేది అందుకే.

**ఎప్పుడూ తిరిగి తెచ్చి చూడని backup ఒక ఆశ మాత్రమే.** పూర్తి recovery ని ఏడాదికి కనీసం రెండుసార్లు ప్రాక్టీస్ చేయండి, ఒక్కో step రాసి పెట్టండి.

---

## 12. Performance Engineering {#12-performance-engineering}

ఈ వరుసలో పనిచేయండి: **కొలవండి, అతి పెద్ద భాగాన్ని సరిచేయండి, మళ్లీ కొలవండి.**

మామూలు request కి trace ఇలా చూపించొచ్చు:

```text
search 0.2 s │ re-rank 0.2 s │ first token 0.9 s │ writing the answer 4.0 s
                                                   └── 75% of the total time
```

Search ని రెండు రెట్లు fast చేస్తే 0.1 seconds మిగులుతుంది. జవాబుని సగం పొడవు చేస్తే 2 seconds మిగులుతాయి. **పొడవైన bar ని సరిచేయండి.** Hyderabad నుంచి Vijayawada ప్రయాణంలో, ఇంటి నుంచి బయటికి రావడం ఒక నిమిషం తగ్గించడం కంటే, highway మీద సమయం తగ్గించడమే లాభం అన్నట్టు.

| లక్ష్యం | మంచి tools |
|---|---|
| **మొదటి మాటలు తొందరగా** | చిన్న prompts, prompt caching, చిన్న model, streaming |
| **తొందరగా పూర్తి** | చిన్న జవాబులు, fast model, తక్కువ reasoning effort |
| **ఒక్కో GPU కి ఎక్కువ users** | Continuous batching, quantization (Week 13) |
| **తక్కువ ఖర్చు** | Routing, caching, రాత్రిపూట batch processing |

Launch కి ముందు, వేరు వేరు పొడవుల నిజమైన prompts తో **load test** నడపండి. ఒకే prompt ని మళ్లీ మళ్లీ పంపితే ఎక్కువగా మీ cache నే test చేసినట్టు. p95, p99 చూడండి, ఏదో ఒకటి తెగేదాకా traffic పెంచండి, అప్పుడే మీ నిజమైన హద్దు తెలుస్తుంది.

---

## 13. The Finished Design {#13-the-finished-design}

ఆరు steps తర్వాత మన assistant ఇదిగో:

```text
 Teams / web
     │ login (company SSO)
     ▼
 Assistant API ×3 ──► conversations (PostgreSQL + standby)
     │
     ├──► hybrid search + permission filter (pgvector) ──► re-ranker
     │         ▲
     │         └── ingestion workers ◄── queue ◄── SharePoint, wiki, HR system
     │
     ├──► leave-booking workflow ──► HR API (as the real user, with confirmation)
     │
     └──► AI gateway ×2 ──► main model (provider A)
                       └──► fallback   (provider B)

 Everything sends traces ──► monitoring, cost per team, evals on sampled answers
```

**Rollout plan:** evals pass అవ్వాలి → 50 మంది స్నేహపూర్వకమైన users → ఒక department → అందరూ. ఒక్కో step కి quality target, ఖర్చు limit, వెనక్కి వెళ్లే దారి ఉంటాయి.

**కావాలనే వదిలేసినవి:** చాలా agents, self-hosted models, విడి vector database, కొన్ని regions. మీరు ఏం **కట్టలేదో**, ఏం జరిగితే మనసు మార్చుకుంటారో చెప్పగలగడమే మంచి designer గుర్తు.

### Review checklist {#review-checklist}

- [ ] Model నమ్మకంగా తప్పు చెప్తే ఏం జరుగుతుంది?
- [ ] చూడకూడనిది ఏ user అయినా చూడగలరా?
- [ ] మోసపోయిన agent ఎక్కువలో ఎక్కువ ఎంత నష్టం చేయగలదు?
- [ ] Traffic 10 రెట్లు అయితే ముందు ఏది తెగుతుంది?
- [ ] ఒక్కో request కి ఎంత ఖర్చు, ఎవరు కడతారు?
- [ ] బయటి services ఒక్కోటి fail అయితే ఏం జరుగుతుంది?
- [ ] Quality తగ్గితే ఎలా గమనిస్తాం?
- [ ] ముందు version కి ఎలా వెనక్కి వెళ్తాం?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **పద్ధతి** | Clarify, estimate, sketch, go deeper, break it, prove it |
| **లెక్కేయడం** | కొన్ని గుణింతాలు చాలా ఖరీదైన తప్పులని ఆపుతాయి |
| **Platform** | అందరికీ కావాల్సింది పంచండి, నిజమైన applications తో కట్టండి |
| **Multi-agent** | Workflow, ఒక్క agent సరిపోనప్పుడే |
| **RAG** | Ingestion ని ప్రశ్నల నుంచి విడదీయండి, search లోనే permissions filter చేయండి |
| **Gateway** | ప్రతి model call కి ఒకే సింపుల్ ముందు తలుపు |
| **Reliability** | Failures కలుస్తాయి: తప్పనిసరి కానివి fail open, security fail closed |
| **HA, DR** | చెడిన భాగాన్ని తట్టుకోండి, పెద్ద disaster నుంచి తేరుకోండి |
| **Performance** | ముందు కొలవండి, తర్వాత పొడవైన bar సరిచేయండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మంచి design అంటే requirements ని చేరే అతి సింపుల్ system, ఏదైనా తప్పు జరిగితే ఏం చేయాలో స్పష్టమైన plan తో.**

తర్వాత **Enterprise AI Case Studies** లో ఈ పద్ధతి చిందరవందర నిజ జీవితాన్ని కలిస్తే ఏమవుతుందో చూద్దాం: పది పరిస్థితులు, teams ఏం ఎంచుకున్నాయి, ఏం తప్పు జరిగింది, ఏం నేర్చుకున్నాయి.
