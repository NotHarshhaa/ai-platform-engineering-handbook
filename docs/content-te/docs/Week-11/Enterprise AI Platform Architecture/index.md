---
title: "Enterprise AI Platform Architecture"
description: "అన్ని teams కి ఒకే AI platform: AI gateway, model routing, service mesh, caching, sessions, rate limits, ఖర్చు లెక్కలు."
weight: 101
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో ఒక్కో agent ని, అవి కలిసి ఎలా పనిచేస్తాయో చూశాం. ఈ page లో కొంచెం వెనక్కి జరిగి, **వాటన్నిటి కింద అందరూ వాడే పునాది** చూద్దాం.

పది వేరు వేరు teams ఒక్కోటి ఒక AI feature కడుతున్న company ఊహించుకోండి. అందరికీ కలిపి plan లేకపోతే, ప్రతి team:

- model providers (OpenAI, Anthropic, Google, ఇంకా) కి తన పద్ధతిలో కలుస్తుంది,
- తన సొంత security checks రాస్తుంది,
- తన ఖర్చు తనే లెక్కపెడుతుంది (లేదా పెట్టదు),
- తన సొంత monitoring కడుతుంది.

ఫలితం: అదే పని చాలాసార్లు, safety ఒక్కోచోట ఒక్కోలా. *"మొత్తం AI మీద ఎంత ఖర్చు చేస్తున్నాం?"*, *"ఏ teams, customer data ని ఏ providers కి పంపుతున్నాయి?"* లాంటి సింపుల్ ప్రశ్నలకి ఎవరూ జవాబు చెప్పలేరు.

**Enterprise AI platform architecture** దీన్ని సరిచేస్తుంది: ప్రతి team వాడుకోగల ఒకే పునాది. Apartment లో నీళ్లు, current లాంటిది. ఎవరి ఇల్లు వాళ్లు ఇష్టం వచ్చినట్టు సర్దుకుంటారు, కానీ ఎవరూ substation నుంచి సొంత wire వేసుకోరు.

ఈ page లో కట్టబోయే మొత్తం బొమ్మ:

```text
 Team A app     Team B app     Team C agent
      \             |             /
       \            |            /
   ┌────────────────────────────────────┐
   │          SHARED AI PLATFORM        │
   │  auth · routing · caching · rate   │
   │  limits · sessions · cost tracking │
   └────────────────────────────────────┘
       /            |            \
  OpenAI        Anthropic     Self-hosted model
```

కింద ప్రతి section ఆ మధ్య box లో ఒక ముక్క.

---

## 1. Enterprise AI Architecture {#1-enterprise-ai-architecture}

**Enterprise AI architecture** అంటే company లోని AI systems అన్నీ ఎలా కలుస్తాయో చెప్పే పెద్ద బొమ్మ design. ఒక app గురించి కాదు. చాలా teams కట్టిన చాలా apps ఒకే infrastructure ని ఎలా పంచుకుంటాయి అనేది.

మంచి design పొరలుగా విడదీస్తుంది:

| పొర | ఎవరిది? | ఏం చేస్తుంది? |
|---|---|---|
| **Shared platform layer** | మధ్యలో ఉండే platform team | Model access, security, routing, caching, ఖర్చు లెక్కలు |
| **Application layer** | ఒక్కో product team | Platform మీద కట్టిన తమ business features |

Week 4 లోని Internal Developer Platform ఆలోచనే, AI కి. Platform team మంచి road ఒక్కసారి వేస్తుంది, product teams దాని మీద నడుపుకుంటాయి. మిగతా page అంతా shared platform layer గురించే.

---

## 2. AI Gateway {#2-ai-gateway}

**AI gateway** అంటే company AI apps అన్నిటికీ, model providers కి మధ్య కూర్చునే ఒకే service. ప్రతి app providers ని నేరుగా పిలవదు, gateway ని పిలుస్తుంది, gateway provider ని పిలుస్తుంది.

Hotel reception లా ఊహించుకోండి. Guests housekeeping కోసం, వంటగది కోసం, repair వాళ్ల కోసం building అంతా తిరగరు. Reception కి call చేస్తారు, వాళ్లు సరైన చోటికి పంపుతారు. ప్రతి request కి రికార్డు ఉంచుతారు, "sorry, వంటగది మూసేశారు, కానీ café నుంచి room service ఉంది" అని కూడా చెప్పగలరు.

App developer కి మార్పు చాలాసార్లు చాలా చిన్నది. Provider వైపు చూపించే బదులు gateway వైపు చూపిస్తారు:

```python
from openai import OpenAI

# Before: each app talks to the provider directly
# client = OpenAI(api_key="sk-provider-key")

# After: every app talks to the company's gateway
client = OpenAI(
    base_url="https://ai-gateway.internal.example.com/v1",
    api_key="team-invoices-key",   # identifies the team, not the provider
)

reply = client.chat.completions.create(
    model="default-chat",          # the gateway decides which real model this means
    messages=[{"role": "user", "content": "Summarize this invoice..."}],
)
```

(చాలా gateways OpenAI లాంటి API format ని ఒప్పుకుంటాయి, అందుకే అదే client library పనిచేస్తుంది. ఈ client libraries Week 6 లో చూశారు.)

ఎందుకు ఇంత ఉపయోగం? ఈ page లోని మిగతావన్నీ (authentication, routing, rate limits, caching, ఖర్చు లెక్కలు) **ఒక్కసారి, ఒకేచోట** చేయొచ్చు. కొత్త security rule వచ్చినా, కొత్త provider కలిసినా gateway ని మారుస్తారు, ఏ app code మార్చకుండానే అన్నిటికీ వెంటనే లాభం.

---

## 3. Multi-Model Routing {#3-multi-model-routing}

**Multi-model routing** అంటే అన్నిటినీ ఒకే model కి పంపకుండా, ఒక్కో request ని దానికి సరిపోయే model కి gateway పంపడం.

Model selection Week 6 (LLM APIs) లో, Router agent pattern Week 8 లో చూశారు. ఇక్కడ తేడా **ఎక్కడ** జరుగుతుంది అనేది. ప్రతి app తన routing logic రాయకుండా, అందరికీ platform చేస్తుంది.

Routing rules కి కొన్ని ఉదాహరణలు:

- చిన్న, సింపుల్ requests ("ఈ ticket billing ఆ, technical ఆ?" లాంటివి) చిన్న, చవక, fast model కి.
- పొడవైన, కష్టమైన requests ("ఈ 40 pages contract ని analyze చేయి" లాంటివి) పెద్ద, ఇంకా సమర్థమైన model కి.
- Provider A పడిపోతే, traffic automatic గా Provider B లో అలాంటి model కి.

Logic ఒకేచోట ఉంది కాబట్టి, ఒక మెరుగుదల (కొత్త provider, తెలివైన routing rule) అన్ని apps కి ఒకేసారి సాయపడుతుంది.

---

## 4. AI Service Mesh {#4-ai-service-mesh}

**Service mesh** మామూలు software architecture నుంచి వచ్చింది. **Microservices** system లో పెద్ద application ని చాలా చిన్న services గా విడదీస్తారు, అవి ఎప్పుడూ ఒకదానితో ఒకటి మాట్లాడుతూ ఉంటాయి. ఆ మాటలని ఒకే పద్ధతిలో service mesh చూసుకుంటుంది: retries, encryption, access rules, monitoring. ఒక్కో service దీన్ని తనే కట్టక్కర్లేదు. (పేరున్నవి Istio, Linkerd, Week 1 లోని Kubernetes మీద నడుస్తాయి.)

**AI service mesh** అదే ఆలోచనని, company లోపల **ఒకదాన్నొకటి** పిలుచుకునే AI services కి వాడుతుంది.

ఉదాహరణ. ఒక team documents summary చేసే service కట్టింది. Legal app, support app, research agent అన్నీ దాన్ని పిలుస్తాయి. ఆ calls encrypt అయ్యాయా, fail అయితే మళ్లీ ప్రయత్నించాయా, అనుమతి ఉన్నవాళ్లకే అందాయా, అన్నీ trace అయ్యాయా అని mesh చూసుకుంటుంది.

Gateway కి తేడా:

| | AI gateway | AI service mesh |
|---|---|---|
| చూసుకునే traffic | Apps → బయటి model providers | లోపలి AI service → లోపలి AI service |
| మామూలు దిశ | Company బయటికి | Company లోపలే |

చాలా AI services ఒకదానికొకటి పని అప్పగించే multi-agent systems (ముందు page, Week 8 patterns) వచ్చాక ఇది ముఖ్యం.

---

## 5. AI API Gateway {#5-ai-api-gateway}

పేరు "AI gateway" లాగే ఉంటుంది, కాబట్టి తేడా స్పష్టంగా చూద్దాం:

- **AI gateway** ఎక్కువగా **బయటికి వెళ్లే** traffic చూసుకుంటుంది: మీ apps బయటి model providers ని పిలవడం.
- **AI API gateway** ఎక్కువగా **లోపలికి వచ్చే** traffic చూసుకుంటుంది: వేరే teams (లేదా customers) **మీ సొంత** AI services ని పిలవడం.

ఉదాహరణకి ఒక team మంచి document-classification service కట్టింది, ఇంకో ఐదు teams కి కావాలి. వాళ్లు దాన్ని ఎలా వెతుక్కుంటారు, ఎలా login అవుతారు, ఎంత వాడొచ్చు, ఎలా గమనిస్తారు అన్నీ AI API gateway చూసుకుంటుంది. ఆ team ఒక్కసారి కడుతుంది, మొత్తం company safe గా మళ్లీ వాడుకుంటుంది.

> **కొత్తవాళ్లకి గమనిక:** నిజమైన products లో ఈ రెండు పాత్రలు తరచుగా కలిసే ఉంటాయి, పేర్లని కూడా అటూ ఇటూ వాడతారు. ఒకే product రెండు దిశలూ చూసుకోవచ్చు. రెండు వేరు వేరు పనులు జరుగుతున్నాయని తెలియడానికే ఇక్కడ విడదీశాం.

---

## 6. Model Routing {#6-model-routing}

Routing గురించి ఇప్పటికే కొన్నిసార్లు మాట్లాడాం, ఇప్పుడు కలిపి చూద్దాం. **Model routing** అంటే **ఒక request ని ఏ model చూసుకోవాలి** అని నిర్ణయించే logic, అంతే.

ఒక app లో ఇది "సులువైనవాటికి చిన్న model, కష్టమైనవాటికి పెద్దది" అంతే కావొచ్చు. అందరూ వాడే platform లో routing ఒకేసారి చాలా విషయాలు చూడగలదు:

| విషయం | Rule ఉదాహరణ |
|---|---|
| **పని కష్టం** | చిన్న classification → చిన్న model. పొడవైన ఆలోచన → పెద్ద model. |
| **ఎవరు అడుగుతున్నారు?** | Research team ఖరీదైన models వాడొచ్చు. లోపలి FAQ bot చవక model వాడుతుంది. |
| **Provider ఆరోగ్యం** | Provider A ఇప్పుడు నెమ్మదిగా ఉంది → Provider B కి పంపు. |
| **Compliance** | Health data ఉందని గుర్తు పెట్టిన requests → ఒప్పుకున్న region లోని models కే. |
| **Budget** | Team నెల budget లో 95% వాడేసింది → చవక models కి మారు. |

Gateway config లో routing rule ఇలా ఉండొచ్చు:

```yaml
routes:                            # checked from top to bottom: the first match wins
  - match: { data_class: "health" }
    model: eu-hosted-model        # stays within approved region, so this rule comes first
  - match: { team: "support-bot" }
    model: small-fast-model
  - match: { default: true }
    model: general-model
    fallback: backup-provider-model
```

ఇక్కడ వరుస ముఖ్యం. Support-bot rule ముందు ఉంటే, health data ఉన్న support request కూడా దానికే సరిపోయి, తప్పు model కి వెళ్లిపోతుంది.

అసలు విషయం: teams అంతా చల్లిన డజన్ల కొద్దీ విడి copies కంటే, బాగా design చేసిన ఒకే routing system ని గమనించడం, మెరుగుపరచడం, ఒకేలా ఉంచడం సులువు.

---

## 7. Caching Strategies {#7-caching-strategies}

Caching మొదట Week 6 లో చూశారు (LLM APIs లో prompt caching, cost optimization). అందరూ వాడే platform లో caching ఇంకా శక్తివంతం, ఎందుకంటే **ఒకే cache చాలా apps కి పనికొస్తుంది**.

**Cache** ముందు చేసిన పని result దాస్తుంది. అదే (లేదా చాలా దగ్గరి) request మళ్లీ వస్తే, మళ్లీ డబ్బు పెట్టి లెక్కించకుండా దాచిన జవాబు ఇస్తారు. AI platform లో ఇది:

- **Response caching:** తరచుగా వచ్చే ప్రశ్నకి పూర్తి జవాబు దాచడం. ఖచ్చితమైన మాటలు కాకుండా **అర్థం** బట్టి పోలిస్తే దాన్ని **semantic caching** అంటారు. ఉదా. "password ఎలా reset చేయాలి?", "password మర్చిపోయా, ఏం చేయాలి?" రెండిటికీ అదే దాచిన జవాబు.
- **Prompt caching:** అందరూ వాడే పొడవైన prompt మొదటి భాగాన్ని (పెద్ద system prompt లాంటిది) తిరిగి వాడుకోవడం, provider ప్రతిసారీ మళ్లీ process చేయకుండా.

అందరికీ ఒకే cache ఎందుకు మంచిది? పది apps దాదాపు అవే ప్రశ్నలు అడిగితే, దాచిన ఒకే result పదింటికీ సరిపోతుంది. Company అంతటా ఖర్చు, ఆగే సమయం రెండూ తగ్గుతాయి.

> **ముఖ్యమైన జాగ్రత్త:** అందరికీ ఉన్న cache, access rules ని పాటించాలి. ఒక team private documents నుంచి, లేదా ఒక customer data నుంచి వచ్చిన జవాబు, దాన్ని చూడటానికి అనుమతి లేనివాళ్లకి **ఎప్పుడూ** వెళ్లకూడదు. మంచి platforms user లేదా team permissions ని cache key లో కలుపుతాయి, safe గా ఉన్నచోటే results మళ్లీ వాడతారు.

---

## 8. Session Management {#8-session-management}

**Session management** అంటే నడుస్తున్న మాటలని, పనిని కాలంతో గుర్తుంచుకోవడం, AI ప్రతి message ని కొత్తదానిలా చూడకుండా.

Conversation memory Week 9 (Memory Systems) లో చూశారు. అందరూ వాడే platform లో session management ప్రతి app వాడుకోగల **ఒకే service** అవుతుంది. ఇది:

- మాటల చరిత్ర దాస్తుంది,
- ఒక్కో request ని సరైన user కి, సరైన session కి కలుపుతుంది,
- కాసేపు వాడకపోతే sessions ని ముగిస్తుంది.

Company స్థాయిలో చిన్న app కి రాని సవాళ్లు ఉంటాయి:

- **ఒకేసారి చాలా sessions.** Platform ఒకే సమయంలో వేల మాటలు చూసుకోవాల్సి రావొచ్చు.
- **Servers మారినా నిలబడాలి.** Cloud లో తర్వాత message వేరే server కి వెళ్లొచ్చు. అందుకే session data ఒక్క server memory లో కాదు, అందరూ చేరగల store (Redis లేదా database) లో ఉండాలి.
- **ఖచ్చితంగా విడివిడిగా.** ఒక user session data ఇంకొకరి session లోకి ఎప్పుడూ వెళ్లకూడదు.

గుడి దగ్గర చెప్పుల stand లా ఊహించుకోండి. మీకు ఒక token number (session ID) ఇస్తారు. Duty లో ఎవరున్నా ఆ number తో సరిగ్గా మీ చెప్పులే తెస్తారు, వేరేవాళ్లవి కాదు.

---

## 9. Rate Limiting {#9-rate-limiting}

Week 6 లో rate limiting ని బయటి నుంచి చూశారు: ఒక్కో customer ఎంత పంపొచ్చో model providers హద్దు పెడతారు. అందరూ వాడే platform లో company **అదే ఆలోచనని లోపల** వాడుతుంది: అందరి capacity లో ఒక్కో team, app ఎంత వాడొచ్చో కట్టడి.

ఎందుకు? Company మొత్తం capacity కి హద్దు ఉంది, provider హద్దుల వల్ల, budget వల్ల, లేదా రెండిటి వల్ల. లోపల హద్దులు లేకపోతే, హఠాత్తుగా traffic పెరిగిన (లేదా bug తో loop లో ఇరుక్కున్న) ఒక్క app అంతా వాడేసుకోవచ్చు, మిగతా teams apps నెమ్మదిస్తాయి లేదా fail అవుతాయి. Apartment tank నీళ్లన్నీ ఒక్క flat వాడేసినట్టు.

మంచి platform ఒకేసారి కొన్ని స్థాయిల్లో హద్దులు పెడుతుంది:

| స్థాయి | ఎందుకు? | ఉదాహరణ |
|---|---|---|
| **ఒక్కో user కి** | ఒక్కరు (లేదా bug, attacker) system ని ముంచకుండా | ఒక్కో user కి నిమిషానికి 30 requests |
| **ఒక్కో application కి** | ప్రతి app కి న్యాయమైన వాటా | Support bot: నిమిషానికి 2,000 requests |
| **మొత్తం company కి** | Provider contracts, budget లోపల ఉండటానికి | మొత్తం నిమిషానికి 50,000 requests |

హద్దు తగిలితే gateway మామూలుగా HTTP `429 Too Many Requests` error ఇస్తుంది, బాగా కట్టిన apps కాసేపు ఆగి మళ్లీ ప్రయత్నిస్తాయి.

---

## 10. Cost Allocation {#10-cost-allocation}

**Cost allocation** అంటే company AI ఖర్చులో ఒక్కో team, app, feature వాటా ఎంతో లెక్కపెట్టడం.

ప్రతి team తన provider bill తనే కడితే ఇది సులువు. కానీ అందరూ ఒకే gateway వాడితే provider **ఒకే పెద్ద bill** పంపుతుంది. అదనంగా ఏమీ చేయకపోతే ఎవరు ఎంత వాడారో ఎవరికీ తెలియదు.

దీనికి మందు: ఎవరు పంపారో **ప్రతి request కి tag** పెట్టి, తర్వాత కూడడం:

```json
{
  "request_id": "req_7f3a",
  "team": "customer-support",
  "app": "help-chatbot",
  "feature": "refund-questions",
  "model": "small-fast-model",
  "input_tokens": 1200,
  "output_tokens": 300,
  "cost_usd": 0.0021
}
```

ఇలాంటి వేల records నుంచి platform "support team ఈ నెల $4,200 ఖర్చు చేసింది, దానిలో 60% refund ప్రశ్నల వల్ల" లాంటి reports ఇవ్వగలదు.

ఇది Week 10 లోని ఖర్చు లెక్కలకి కలుస్తుంది (observability, LLMOps): **కొలవలేనిది మెరుగుపరచలేరు**. మంచి cost allocation తో teams, పెద్దవాళ్లు "ఈ feature దాని ఖర్చుకి తగినదేనా?", "ముందు ఎక్కడ తగ్గించాలి?" లాంటి ప్రశ్నలకి జవాబు చెప్పగలరు. కొన్ని companies ఇంకో అడుగు వేసి, ఖర్చుని ఒక్కో team budget కి **charge back** చేస్తాయి, అప్పుడు అందరూ AI ని పొదుపుగా వాడతారు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| ముక్క | సింపుల్ గా | ముఖ్యమైన లాభం |
|---|---|---|
| **AI gateway** | అన్ని model providers కి ఒకే ముందు తలుపు | Rules, మార్పులు అందరికీ ఒక్కసారే |
| **Multi-model routing** | ఒక్కో request కి సరైన model | తక్కువ ఖర్చు, ఎక్కువ నమ్మకం |
| **AI service mesh** | లోపలి AI services మధ్య ఒకేలాంటి plumbing | Safe గా, trace అయ్యే లోపలి calls |
| **AI API gateway** | మీ సొంత AI services కి ముందు తలుపు | Teams మధ్య safe గా మళ్లీ వాడుకోవడం |
| **Caching** | ముందు జవాబులు, prompts మళ్లీ వాడటం | తక్కువ ఖర్చు, తక్కువ latency |
| **Session management** | నడుస్తున్న మాటలు గుర్తుంచుకోవడం | Servers మారినా కొనసాగింపు, విడివిడిగా safe |
| **Rate limiting** | వాడకానికి న్యాయమైన హద్దులు | ఒక్క spike మిగతావాళ్లని పాడుచేయదు |
| **Cost allocation** | ప్రతి request ఖర్చుకి tag పెట్టి కూడడం | ఎవరు ఎంత ఖర్చు చేస్తున్నారో తెలిసి తగ్గించడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **అందరికీ కావాల్సిన ముక్కలని ఒక్కసారి, ఒకేచోట కట్టండి. ప్రతి team కి అవి ఉచితంగా అందుతాయి, అన్నిచోట్లా ఒకేలా ఉంటాయి.** అదే పని మళ్లీ మళ్లీ చేయడం తప్పుతుంది, safety, ఖర్చు rules ఒకేలా ఉంటాయి, AI తో జరిగేదంతా company కి స్పష్టంగా కనిపిస్తుంది.

తర్వాత **Production-Ready Agentic System Design** లో మొదటి page లోని agents ని, ఈ page లోని platform ని కలిపి, agentic system ని production లో నమ్మకంగా నడపడానికి నిజంగా ఏం కావాలో చూద్దాం: deployment, scaling, fault tolerance, disaster recovery, architecture reviews.
