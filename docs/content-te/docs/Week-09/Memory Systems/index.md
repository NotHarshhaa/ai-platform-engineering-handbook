---
title: "Agent Memory Systems"
description: "AI agents ఎలా గుర్తుంచుకుంటాయి: short-term, long-term, episodic, semantic memory, vector memory, compression, retrieval, సింపుల్ గా."
weight: 80
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 8 లో agent అంటే ఏంటో చూశాం: ఒక loop లో ఆలోచించి, పని చేసి, result చూసి, తర్వాత ఏం చేయాలో నిర్ణయించే model. Week 9 లో agents కి నాలుగు ముఖ్యమైన upgrades ఇద్దాం:

1. **Memory Systems** (ఈ page): agents ఎలా గుర్తుంచుకుంటాయి.
2. **Model Context Protocol (MCP)**: బయట tools, data కి agents ని కలిపే ఒకే పద్ధతి.
3. **Tool Calling**: agents నిజంగా పనులు ఎలా చేస్తాయి.
4. **Agent Interoperability & Computer Use**: వేరే agents తో, API లేని software తో agents ఎలా పనిచేస్తాయి.

Memory తో మొదలుపెడదాం, Week 6 లో మొదటిసారి చూసిన ఒక ఆశ్చర్యకరమైన విషయంతో:

> **Language model కి సొంత జ్ఞాపకం లేదు.** ప్రతి API call కొత్తగానే మొదలవుతుంది. మీరు మళ్లీ పంపితే తప్ప మీ ముందు message గానీ, ఇంకేదీ గానీ దానికి గుర్తుండదు.

అంటే మూడు messages ముందు మీరు చెప్పింది chatbot కి "గుర్తున్నట్టు" అనిపిస్తే, గుర్తుపెట్టుకున్నది model కాదు. మాటలని దాచి, ప్రతిసారీ model కి మళ్లీ పంపేది **మీ application**.

కాబట్టి memory అనేది model చుట్టూ **మీరు design చేసి, కట్టేది**. Ghajini సినిమా గుర్తుందా? Hero కి కొత్త విషయాలు గుర్తుండవు, అందుకే notes, photos, ఒంటి మీద tattoos చూసి ఏం జరుగుతోందో తెలుసుకుంటాడు. Language model కూడా అంతే. ప్రతి step ముందు అది చదివే notebook ఏ memory system.

ఈ page లోని memory రకాల map:

| Memory రకం | ఏ ప్రశ్నకి జవాబు? | ఉదాహరణ |
|---|---|---|
| **Short-term** | ఈ పనిలో ఇప్పుడు ఏం జరుగుతోంది? | "Logs ముందే చూశా, timeout కనిపించింది." |
| **Long-term** | పాత sessions నుంచి నాకు ఏం తెలుసు? | "ఈ user కి చిన్న జవాబులు ఇష్టం." |
| **Episodic** | ముందు ఏం **జరిగింది**? | "పోయిన మంగళవారం deploy tool, error 503 తో fail అయింది." |
| **Semantic** | నాకు ఏ **facts** తెలుసు? | "ఈ user కి పల్లీలు పడవు." |
| **Conversation** | ఈ chat లో ఏం మాట్లాడుకున్నాం? | "User తన పేరు Alex అని చెప్పారు." |
| **Knowledge** | ఏ సమాచారం చూసుకోవచ్చు? | Company product manuals |

తర్వాత వీటిని ఎలా **దాస్తారు** (vector memory), ఎలా **చిన్నగా ఉంచుతారు** (compression), ఎలా **మళ్లీ వెతుకుతారు** (retrieval), **restart అయినా పోకుండా** ఎలా చూస్తారు (persistence) చూద్దాం.

---

## 1. Short-term Memory {#1-short-term-memory}

**Short-term memory** అంటే **ఇప్పటి పనిలో, మాటల్లో** agent గుర్తుంచుకోవాల్సింది. పని ఉన్నంతసేపు ఉంటే చాలు.

దీనిలో ఉండేవి:

- user అసలు లక్ష్యం లేదా ప్రశ్న,
- agent ఇప్పటిదాకా చేసిన ప్రతి పని,
- వచ్చిన ప్రతి result,
- ఇప్పటిదాకా మాటల వరుస.

ఇది లేకపోతే, ప్రతి ముప్పై seconds కి అన్నీ మర్చిపోతూ puzzle చేసే మనిషిలా ఉంటుంది. చేసినవే మళ్లీ చేస్తుంది, తనతో తానే విభేదిస్తుంది, లక్ష్యం మర్చిపోతుంది.

చాలా LLM agents లో ఇది చాలా సింపుల్: జరిగిందంతా ఒక జాబితాలో ఉంచి, **ప్రతి step లో మొత్తం జాబితా model కి పంపడం**:

```python
messages = [
    {"role": "system", "content": "You are a helpful DevOps agent."},
    {"role": "user", "content": "Why is the checkout service slow?"},
    {"role": "assistant", "content": "Let me check the latency metrics."},
    {"role": "tool", "content": "p95 latency: 4.2s (normal: 0.3s)"},
    # ... every new step is appended here, and the whole list is sent again
]
```

కనిపించే హద్దు **context window** (Week 6): ఒక్క call లో model చూడగలిగే గరిష్ట text. Short-term memory ఎప్పటికీ పెరుగుతూ ఉండలేదు, ప్రతి అదనపు token కి డబ్బు కూడా. అందుకే పొడవైన పనులకి **memory compression** (ఈ page లోనే తర్వాత) ముఖ్యం.

---

## 2. Long-term Memory {#2-long-term-memory}

**Long-term memory** అంటే **ఇప్పటి పని దాటి** agent ఉంచుకునేది: వేరు వేరు మాటలు, రోజులు, వారాలు, ఇంకా ఎక్కువ.

తేడా ఇలా ఊహించుకోండి. ఒక personal AI assistant ని నెలలుగా వాడుతున్నారు:

- **Short-term memory** వల్ల ఈరోజు మాటలు అర్థం చేసుకుంటుంది.
- **Long-term memory** వల్ల, వారాల తర్వాత కూడా మీరు vegetarian అని, చిన్న జవాబులు ఇష్టమని, "Atlas" అనే project మీద పనిచేస్తున్నారని గుర్తుంటుంది, అవన్నీ పూర్తిగా వేరే మాటల్లో చెప్పినా.

Long-term memory, short-term లా పనిచేయ**లేదు**. Agent చూసిందంతా ప్రతి request తో పంపితే context window దాదాపు వెంటనే నిండిపోతుంది, చాలావరకు సంబంధం కూడా ఉండదు.

అందుకే రెండు steps:

1. గుర్తుంచుకోవాల్సింది శాశ్వతమైన storage లో (మామూలుగా vector database, కింద చూద్దాం) **save** చేయడం.
2. కావాల్సినప్పుడు సంబంధం ఉన్న కొన్ని ముక్కలే **తెచ్చుకోవడం**.

Agent తన చరిత్రంతా మోసుకుని తిరగదు. కావాల్సినప్పుడు **వెతుక్కుంటుంది**, RAG (Week 7) లాగే, కానీ తన సొంత జ్ఞాపకాల కోసం.

---

## 3. Episodic Memory {#3-episodic-memory}

**Episodic memory** అంటే **జరిగిన సంఘటనలు** గుర్తుంచుకోవడం: ఏం జరిగింది, ఎప్పుడు, ఏ సందర్భంలో. పేరు psychology నుంచి. మీ college మొదటి రోజు గుర్తుండటం (ఆ అనుభవమే) episodic memory.

Agent కి ఇలా ఉండొచ్చు:

- "3 March న user Japan trip plan చేయడానికి సాయం అడిగారు. Kyoto, Osaka అనుకున్నాం, ఉదయం 9 కి ముందు flights వద్దన్నారు."
- "పోయినసారి `deploy_service` ని `region=eu-west` తో పిలిచినప్పుడు permissions error వచ్చింది."

ఎందుకు పనికొస్తుంది?

- **అనుభవం నుంచి నేర్చుకోవడం.** ఇలాంటి పరిస్థితిలో ముందు ఒక దారి fail అయితే, అది గుర్తొచ్చి అదే తప్పు మళ్లీ చేయదు.
- **Users తో కొనసాగింపు.** "పోయినసారి మాట్లాడినప్పుడు మీరు చెప్పారు కదా…" అంటే agent పట్టించుకుంటున్నట్టు ఉంటుంది, ప్రతిసారీ కొత్తవాళ్లని కలిసినట్టు కాదు.

---

## 4. Semantic Memory {#4-semantic-memory}

**Semantic memory** అంటే ఏ సంఘటనకీ ముడిపడని **మామూలు facts, జ్ఞానం**. (ఇది కూడా psychology మాట. France రాజధాని Paris అని మీకు తెలుసు, కానీ అది ఎప్పుడు నేర్చుకున్నారో గుర్తుండదు.)

Episodic కి తేడా:

| Episodic memory | Semantic memory |
|---|---|
| "పోయిన మంగళవారం మాటల్లో, తనకి పల్లీలు పడవని user చెప్పారు." | "ఈ user కి పల్లీలు పడవు." |
| ఒక **సంఘటన**, టైమ్, సందర్భంతో | ఒక **fact**, ఎప్పుడు తెలిసిందో సంబంధం లేకుండా |

కాలంతో ఆ సంఘటన అవసరం లేకపోవచ్చు, delete కూడా అవ్వొచ్చు. కానీ దానిలోంచి తీసిన fact పనికొస్తూనే ఉంటుంది.

మంచి memory systems సంఘటనల్లోంచి facts ని automatic గా **తీస్తాయి**. మాటలు అయ్యాక system అడుగుతుంది: *"ఎప్పటికీ పనికొచ్చే facts, ఇష్టాలు ఏమైనా తెలిశాయా?"* వాటిని చిన్న, విడివిడి facts గా దాస్తుంది, తర్వాత సులువుగా దొరికేలా:

```jsonl
{ "user_id": "u_381", "fact": "Allergic to peanuts", "source": "chat 2026-03-11" }
{ "user_id": "u_381", "fact": "Prefers metric units", "source": "chat 2026-04-02" }
```

మనుషుల జ్ఞాపకం కూడా ఇంతే: మీ స్నేహితుడు coffee తాగరని ఎప్పుడు తెలిసిందో మర్చిపోతారు, ఆ fact మాత్రం గుర్తుంటుంది.

---

## 5. Conversation Memory {#5-conversation-memory}

**Conversation memory** అంటే నడుస్తున్న chat లో అటూ ఇటూ మాటలని గుర్తుంచుకోవడం, తర్వాత messages ముందువాటి మీద కట్టుకునేలా.

Users కి అన్నిటికంటే ఎక్కువగా తెలిసే memory ఇదే. ఇది లేకపోతే:

```text
User: My name is Alex.
AI:   Nice to meet you, Alex!
User: What's my name?
AI:   I'm sorry, I don't know your name.   ← no conversation memory
```

ఇది ఉంటే ముందు చెప్పినవి ప్రస్తావించొచ్చు, మళ్లీ చెప్పకుండానే తర్వాత ప్రశ్నలు అడగొచ్చు, మీకు ఏం కావాలో AI కి మెల్లగా పూర్తిగా అర్థమవుతుంది.

అతి సింపుల్ దారి Section 1 లోని short-term పద్ధతే: మొత్తం మాటలు ఉంచి, ప్రతి కొత్త message తో పంపడం. చాలా పొడవైన మాటలకి చివరికి context window సరిపోదు (ఖరీదు కూడా). అప్పుడు **పాత భాగాలని summary చేయడం** వస్తుంది (కింద Memory Compression చూడండి).

---

## 6. Knowledge Memory {#6-knowledge-memory}

**Knowledge memory** అంటే agent చూసుకోగల సమాచారం నిల్వ. ఒక user కి, ఒక మాటకి ముడిపడని, agent పనిచేసే రంగానికి సంబంధించిన మామూలు జ్ఞానం.

నిజానికి ఇది Week 7 RAG లోని **knowledge base** ఏ, agent memory లో భాగంగా చూస్తున్నాం:

- Support agent కి: company product docs, policies.
- Coding agent కి: codebase documentation, library docs.
- Research agent కి: ఎంచుకున్న papers, నమ్మకమైన sources.

మిగతా రకాలకి అసలు తేడా, ఇది మామూలుగా **అందరిదీ, పెద్దగా మారదు**:

| | సొంత memory (మాటలు, episodes, user facts) | Knowledge memory |
|---|---|---|
| **ఎవరిది?** | ఒక్క user ది | Agent వాడే అందరిదీ |
| **ఎప్పుడు మారుతుంది?** | ఎప్పుడూ, ప్రతి chat తో | అప్పుడప్పుడు, docs update అయినప్పుడు |
| **ఉదాహరణ** | "Alex కి చిన్న జవాబులు ఇష్టం" | "Refunds కి 14 రోజులు పడుతుంది" |

---

## 7. Vector Memory {#7-vector-memory}

**Vector memory** అంటే long-term memory ని (చాలాసార్లు episodic, semantic, knowledge కూడా) **నిజంగా కట్టడానికి** అతి మామూలు దారి. Week 7 లో నేర్చుకున్న **embeddings**, **vector databases** వాడుతుంది.

ఎలా?

1. **Store.** ప్రతి జ్ఞాపకం (fact, మాటల్లో ముక్క, ఇష్టం) ని **embedding** గా, అంటే అర్థాన్ని చూపించే numbers జాబితాగా మార్చి vector database లో దాస్తారు.
2. **Search.** Agent కి ఏదైనా గుర్తుచేసుకోవాలంటే, ఇప్పటి పరిస్థితిని లేదా ప్రశ్నని కూడా embedding చేసి, **దగ్గర అర్థం** ఉన్న జ్ఞాపకాలు వెతుకుతుంది.
3. **Retrieve.** బాగా సంబంధం ఉన్న కొన్ని మాత్రమే వచ్చి prompt కి కలుస్తాయి.

```text
Current question: "Can you suggest a snack for my hike?"
        │ embed
        ▼
Vector search over this user's memories
        │
        ▼
Top matches:
  • "Allergic to peanuts"           (very relevant!)
  • "Enjoys outdoor activities"
  • "Prefers vegetarian food"
```

ఈరోజు మాటల్లో ఏదీ చెప్పకపోయినా, agent ఇప్పుడు పల్లీలు లేని vegetarian snack చెప్పగలదు.

Long-term memory అసలు సమస్య దీనితో తీరుతుంది: మొత్తం చరిత్ర ప్రతిసారీ పంపలేనంత పెద్దది, కాబట్టి ముఖ్యమైనది **వెతుకుతారు**. "అన్నీ పెట్టకు, సంబంధం ఉన్నది వెతుకు" అనే RAG ఆలోచనే, documents బదులు agent **సొంత** చరిత్ర మీద.

---

## 8. Memory Compression {#8-memory-compression}

**Memory compression** అంటే దాచిన memory ని (పొడవైన మాటలు, పాత episodes కుప్ప) ముఖ్యమైనది పోకుండా చిన్నది చేయడం.

ఎందుకు? మూడు కారణాలు:

- **Context windows కి హద్దు ఉంది.**
- **Tokens కి డబ్బు** (Week 6). ప్రతి అదనపు token ని ప్రతి step లో మళ్లీ పంపి, మళ్లీ కడతారు.
- **మరీ ఎక్కువ వివరాలు agent ని పాడుచేయొచ్చు.** ముఖ్యమైనవి చెత్తలో దాగిపోతాయి.

మామూలు పద్ధతులు:

- **Summarization.** మొత్తం మాటలు ఉన్నవి ఉన్నట్టు కాకుండా ముఖ్యమైన points చిన్న summary. ఉదా. 40 messages మాటలు ఇలా అవుతాయి: *"User slow checkout service ని debug చేస్తున్నారు. Database బాగానే ఉందని తేలింది, payment API మీద అనుమానం. శుక్రవారం release కి ముందే fix కావాలి."*
- **Selective retention.** సంబంధం, ప్రాముఖ్యత, ఎంత కొత్తది అని చూసి అసలు ఏది ఉంచాలో నిర్ణయించి, మిగతావి పూర్తిగా తీసేయడం.
- **Hierarchical compression.** ఎంత పాతదైతే అంత గట్టిగా చిన్నది చేయడం: కొత్త messages పూర్తిగా, గత గంట summary, నిన్నటిది ఒక్క line. మనుషుల జ్ఞాపకం లాగే: నిన్న తిన్నది స్పష్టంగా, పోయిన నెలది మసకగా.

```text
[Full detail]    last 10 messages
[Summary]        earlier today: "debugged checkout latency, found slow payment API"
[One-liner]      last week: "set up monitoring alerts for checkout"
```

లక్ష్యం ఎప్పుడూ ఒకటే: **పనికొచ్చేది ఉంచు, చెత్త తీసేయ్.**

---

## 9. Memory Retrieval {#9-memory-retrieval}

**Memory retrieval** అంటే **సరైన** సమయంలో **సరైన** జ్ఞాపకాలు బయటికి తీయడం. ఎంత పెద్ద, ఎంత బాగా సర్దిన నిల్వ ఉన్నా, కావాల్సింది దొరకకపోతే వృథా. ఇంట్లో ఎక్కడో పెట్టి, కావాల్సినప్పుడు కనిపించని తాళంచెవిలా.

చాలావరకు **semantic similarity** (vector search, Section 7) వాడతారు. కానీ మంచి systems కొన్ని గుర్తులు కలిపి చూస్తాయి:

| గుర్తు | ఆలోచన | ఉదాహరణ |
|---|---|---|
| **Relevance** | ఇప్పటి విషయానికి ఎంత దగ్గర? | Trekking ప్రశ్న → "బయట తిరగడం ఇష్టం" |
| **Recency** | కొత్త జ్ఞాపకాలు మామూలుగా ఎక్కువ పనికొస్తాయి | రెండేళ్ల కిందటి ఇష్టం కంటే నిన్నటిది |
| **Importance** | కొన్ని జ్ఞాపకాలు మిగతావాటికంటే ముఖ్యం | "పల్లీలు పడవు", "ఒకసారి నీలం రంగు నచ్చింది" కంటే పైన |

వీటిని కలపడానికి సింపుల్ దారి, ఒక్కోదానికి ఒక బరువు ఇచ్చి score:

```text
score = 0.6 × relevance + 0.2 × recency + 0.2 × importance
```

తర్వాత score లో పైన ఉన్న కొన్ని తీసుకోండి.

Retrieval రెండు వ్యతిరేక రకాలుగా fail అవ్వొచ్చు:

- **మరీ తక్కువ, లేదా తప్పు జ్ఞాపకాలు.** Storage లో ఉన్నా, agent కి అసలు తెలియనట్టు ప్రవర్తిస్తుంది.
- **మరీ ఎక్కువ.** విలువ లేని జ్ఞాపకాలు context నింపేసి, compression తో తీసేయాలనుకున్న ఉబ్బు, చెత్త మళ్లీ వస్తాయి.

మంచి retrieval అంటే ఈ రెండిటి మధ్య ఎప్పుడూ balance.

---

## 10. Memory Persistence {#10-memory-persistence}

**Memory persistence** అంటే memory **నిలబడటం**: session అయిపోయినా, program restart అయినా, server crash అయినా తర్వాత కూడా అక్కడే ఉండటం.

మామూలు విషయంలా అనిపిస్తుంది, కానీ తనంతట తానే జరగదు. Memory program పనిచేసే RAM లో మాత్రమే ఉంటే, ఆ process ఆగగానే మాయం. Save చేయకుండా current పోయిన Word file లాగా. Agent ప్రతిసారీ అన్నీ మర్చిపోయి లేస్తుంది.

నిలబడాలంటే **గట్టి storage** లో దాచాలి:

| ఏం దాస్తున్నారు? | మామూలు storage |
|---|---|
| Long-term, episodic, semantic జ్ఞాపకాలు (అర్థంతో వెతికేవి) | Vector database |
| Structured facts (user settings, ఇష్టాలు) | మామూలు database (PostgreSQL లాంటిది) |
| ఇప్పుడు నడుస్తున్న session state (fast, తాత్కాలికం) | Redis లాంటి fast store, గడువుతో |
| చిన్న, సింపుల్ prototypes | Disk మీద files |

ఈ storage restarts, crashes, deployments అన్నీ తట్టుకోవాలి, agent తనకి తెలిసింది మళ్లీ load చేసి కొనసాగేలా.

నిజమైన systems కి రెండు ముఖ్యమైనవి:

- **Privacy:** దాచిన జ్ఞాపకాల్లో చాలాసార్లు సొంత వివరాలు ఉంటాయి. ఎవరు చూడొచ్చో కట్టడి కావాలి, తమ గురించి ఏం గుర్తుందో చూడటానికి, delete చేయడానికి users కి దారి ఉండాలి (Week 10 లో PII చూసుకోవడం).
- **Backups:** agent నెలలుగా పోగేసిన memory పోతే నిజమైన నష్టం. వేరే ముఖ్యమైన data లాగే backup తీయండి.

నిజమైన users కి ఎక్కువకాలం సాయం చేయాల్సిన ఏ agent కైనా, నమ్మకమైన persistence **కనీస అవసరం**, తర్వాత కలుపుకునేది కాదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | పని | మామూలుగా ఎలా కడతారు? |
|---|---|---|
| **Short-term memory** | ఇప్పటి పని గుర్తుంచుకోవడం | ప్రతి step లో పంపే messages జాబితా |
| **Conversation memory** | ఇప్పటి chat అర్థం చేసుకోవడం | మొత్తం మాటలు, పొడవైతే summary |
| **Long-term memory** | Sessions మధ్య గుర్తుంచుకోవడం | Save చేసి, సంబంధం ఉన్నది తెచ్చుకోవడం |
| **Episodic memory** | జరిగిన సంఘటనలు | టైమ్, సందర్భంతో దాచిన episodes |
| **Semantic memory** | ఎప్పటికీ ఉండే facts | Episodes నుంచి తీసిన facts |
| **Knowledge memory** | అందరికీ పనికొచ్చే సమాచారం | RAG knowledge base |
| **Vector memory** | అర్థంతో జ్ఞాపకాలు వెతకడం | Embeddings + vector database |
| **Memory compression** | చిన్నగా, పనికొచ్చేలా ఉంచడం | Summaries, ఎంచుకుని ఉంచడం, పాతవి ఎక్కువ కుదించడం |
| **Memory retrieval** | సరైన జ్ఞాపకాలు వెతకడం | Relevance + recency + importance |
| **Memory persistence** | Restarts తట్టుకోవడం | Databases, vector stores, backups |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **model కి ఏమీ గుర్తుండదు. Memory అనేది దాని చుట్టూ మీరు కట్టే system.** ఏం దాచాలి, ఎలా చిన్నగా ఉంచాలి, ఎలా మళ్లీ వెతకాలి, ఎలా కాపాడాలి అని మీరే నిర్ణయిస్తారు.

తర్వాత **Model Context Protocol (MCP)** లో బయట tools, data sources కి agents ని కలిపే ఒకే పద్ధతి చూద్దాం, ఒక్కోదానికి విడిగా integration కట్టక్కర్లేకుండా.
