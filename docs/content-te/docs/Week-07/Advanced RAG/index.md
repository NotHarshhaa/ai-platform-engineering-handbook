---
title: "Advanced RAG"
description: "కష్టమైన ప్రశ్నలకి RAG ని మెరుగుపరచడం: parent-child retrieval, query transformation, re-ranking, citations, Graph RAG, evaluation."
weight: 61
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో **basic RAG** కట్టాం: documents ని chunks చేయడం, embed చేయడం, ప్రశ్నకి దగ్గర chunks వెతకడం, model కి ఇవ్వడం. *"మా refund policy ఏంటి?"* లాంటి సింపుల్, ఒక్క విషయం అడిగే ప్రశ్నలకి ఇది బాగా పనిచేస్తుంది.

కానీ నిజమైన users కష్టమైనవి అడుగుతారు:

- *"మా Q1, Q3 sales పోల్చు."* జవాబు **కొన్ని documents** లో చెల్లాచెదురుగా ఉంది.
- *"ఆ refund సంగతి ఏంటి"* అనేది **స్పష్టంగా లేని** ప్రశ్న, దీనితో వెతికితే సరిగ్గా దొరకదు.
- *"Part X wiring diagram చూపించు."* జవాబు text కాదు, **బొమ్మ**.
- *"ఆ regulatory case లోని vendor తో ఏ suppliers కి సంబంధం ఉంది?"* దీనికి ఒకేలాంటి text కాదు, **సంబంధాలు** కావాలి.

Basic RAG వీటన్నిటితో ఇబ్బందిపడుతుంది. **Advanced RAG** అంటే pipeline లో ప్రతి దశని మెరుగుపరిచే పద్ధతుల toolbox:

| దశ | సమస్య | ఈ page లోని పద్ధతులు |
|---|---|---|
| **వెతకడానికి ముందు** | ప్రశ్న స్పష్టంగా లేదు, లేదా క్లిష్టం | Query transformation |
| **వెతికేటప్పుడు** | జవాబులు చాలా documents లో, లేదా context కావాలి | Multi-document RAG, parent-child retrieval, recursive retrieval, Graph RAG, multi-modal RAG |
| **వెతికాక** | Results వరుస సరిగ్గా లేదు, లేదా మరీ పొడవు | Re-ranking, context compression |
| **జవాబు** | Users check చేసుకోలేరు | Citation generation |
| **మొత్తం pipeline** | Fix అయిన steps పరిస్థితికి మారలేవు | Agentic RAG |
| **కొలవడం** | "ఇది నిజంగా పనిచేస్తోందా?" | RAG evaluation |
| **ఎంచుకోవడం** | "నాకు ఏ రకం RAG కావాలి?" | RAG రకాల పోలిక |

ప్రతి పద్ధతీ మీకు అక్కర్లేదు. Basic RAG తో మొదలుపెట్టి, **కొలిచి** (Section 11), నిజంగా కనిపించిన సమస్యని తీర్చే పద్ధతులే కలపండి.

---

## 1. Multi-Document RAG {#1-multi-document-rag}

RAG గురించి సింపుల్ గా చెప్పేటప్పుడు ఒకే పెద్ద text కుప్పలో వెతుకుతున్నట్టు అనిపిస్తుంది. నిజంగా పనికొచ్చే RAG systems **వందలు, వేల విడి documents** లో వెతుకుతాయి, చాలా జవాబులకి **కొన్ని documents** నుంచి ముక్కలు కావాలి.

ఉదాహరణ: *"మా Q1, Q3 sales పోల్చు."* జవాబుకి **Q1 report**, **Q3 report** రెండూ కావాలి. మొత్తంలో top 5 chunks మాత్రం తీసుకునే system, Q3 నుంచి 5, Q1 నుంచి సున్నా ఇవ్వొచ్చు, ఎందుకంటే Q3 chunks కి కొంచెం ఎక్కువ score వచ్చింది. అప్పుడు పోల్చడం అసాధ్యం.

దీన్ని బాగా చేయాలంటే కావాలని ఇలా చేయాలి:

- సంబంధం ఉన్న documents **అన్నిటి నుంచీ results వచ్చేలా** చూడండి, మొత్తంలో top కొన్ని మాత్రమే కాదు. ఉదా. **ప్రతి** document నుంచి top 3. జట్టులో batsmen మాత్రమే కాదు, bowlers కూడా ఉండేలా ఎంచుకున్నట్టు.
- **ప్రశ్నని చిన్న ప్రశ్నలుగా విడగొట్టండి** (query decomposition, Section 4): "Q1 sales figures", "Q3 sales figures", ఒక్కోదానికి విడి search.
- **ప్రతి chunk ఏ document నుంచి వచ్చిందో రాయండి**, అప్పుడు model sources ని కలిపేయకుండా "Q1 report ఇలా చెప్తుంది, Q3 report అలా చెప్తుంది" అనగలదు.

---

## 2. Parent-Child Retrieval {#2-parent-child-retrieval}

Chunks size లో ఉన్న చిక్కు ముందు page లో చూశాం:

- **చిన్న chunks** → search ఖచ్చితం (ఒకే విషయం ఉన్న chunk కి స్పష్టమైన embedding), కానీ model బాగా జవాబు చెప్పడానికి **context సరిపోదు**.
- **పెద్ద chunks** → context చాలు, కానీ search **మసక**.

**Parent-child retrieval** రెండిటి మంచినీ తీసుకుంటుంది, **వెతకడానికి ఒక chunk, జవాబుకి ఇంకో chunk** వాడుతూ:

1. Documents ని **చిన్న "child" chunks** గా చేసి (2–3 వాక్యాలు), వెతకడానికి వాటిని embed చేయండి.
2. ప్రతి child కి దాని **పెద్ద "parent"** ఏదో గుర్తుపెట్టుకోండి: అది వచ్చిన పూర్తి పేరా, section, లేదా page.
3. చిన్న children తో **వెతకండి**. కానీ model కి ఆ child ఉన్న **parent ఇవ్వండి**.

```text
Parent (whole section on "Refunds"):
┌───────────────────────────────────────────────────────────┐
│ child 1: Refunds go to the original payment method.       │
│ child 2: Processing takes up to 14 days.   ◄── best match │
│ child 3: Gift cards are refunded as store credit.         │
└───────────────────────────────────────────────────────────┘
Search matches child 2 precisely → the model receives the whole parent section.
```

పుస్తకం వెనక index లో ఒక్క word చూసి, ఆ page మొత్తం చదివినట్టు. ఖచ్చితంగా దొరికింది **తో పాటు** చుట్టూ ఉన్న context కూడా model కి అందుతుంది, gift card మినహాయింపు లాంటివి.

---

## 3. Recursive Retrieval {#3-recursive-retrieval}

**Recursive retrieval** ఒక్క search తో ఆగదు. కొన్ని rounds చేస్తుంది, ప్రతి round ముందు round లో తెలిసినదాన్ని వాడుతుంది.

మనిషి research చేసేది ఇలాగే: వెతుకు, చదువు, ముఖ్యమైన ఇంకో విషయం కనిపిస్తే **దాన్ని** వెతుకు, పూర్తి బొమ్మ వచ్చేదాకా మళ్లీ. Detective ఒక clue నుంచి ఇంకో clue కి వెళ్లినట్టు.

ఉదాహరణ:

```text
Question: "What security certification does our payment vendor have?"

Round 1: search "payment vendor" → finds "Our payment processor is PayCo (see vendor list)"
Round 2: search "PayCo vendor profile" → finds "PayCo: ISO 27001 certified, PCI DSS Level 1"
Answer:  "PayCo, our payment vendor, is ISO 27001 certified and PCI DSS Level 1 compliant."
```

మొదటి search ఒక్కదానితో ఈ జవాబు ఎప్పటికీ వచ్చేది కాదు, ఎందుకంటే certification అనేది "payment vendor" ఉన్నచోట రాయలేదు.

**ఒకదానిలో ఒకటి ఉండే** content కి ఇది బాగా పనికొస్తుంది, chapters, sub-sections ఉన్న manual లాంటివి. అన్నిటినీ ఒకే స్థాయిలో వెతక్కుండా, ముందు సరైన **chapter** వెతికి, తర్వాత ఆ chapter **లోపల** సరైన sub-section వెతకండి.

---

## 4. Query Transformation {#4-query-transformation}

Users ప్రశ్నలు type చేసే తీరు, వెతకడానికి మంచి తీరు చాలాసార్లు **ఒకటి కాదు**. **Query transformation** వెతకడానికి **ముందే** ప్రశ్నని మెరుగుపరుస్తుంది. మామూలు పద్ధతులు:

| పద్ధతి | ఏం చేస్తుంది? | ఉదాహరణ |
|---|---|---|
| **Query rewriting** | స్పష్టంగా లేని, మామూలుగా అడిగిన ప్రశ్నని స్పష్టంగా మారుస్తుంది | "what about the refund thing" → "What is the company's refund policy?" |
| **Query expansion** | కొన్ని రకాలుగా రాసి, అన్నిటితో వెతికి, results కలుపుతుంది | "laptop won't charge" → "notebook battery not charging," "power adapter fault" తో కూడా |
| **Query decomposition** | క్లిష్టమైన ప్రశ్నని సింపుల్ చిన్న ప్రశ్నలుగా | "Compare Europe vs Asia marketing spend and ROI" → (1) Europe ఖర్చు, (2) Asia ఖర్చు, (3) ఒక్కోదాని ROI |
| **HyDE** | ఊహించిన జవాబు రాసి, **దానితో** వెతుకుతుంది | కింద చూడండి |

**HyDE (Hypothetical Document Embeddings)** తెలివైన ఆలోచన. User చిన్న ప్రశ్నని embed చేయకుండా, ముందు model తో ఒక **కల్పిత ఉదాహరణ జవాబు** రాయించి, ఆ జవాబు embedding తో వెతుకుతారు:

```text
Question: "Can I bring my dog to the office?"

Hypothetical answer (written by the model, may be wrong!):
  "Our pet policy allows well-behaved dogs in designated areas on
   Fridays, provided they are vaccinated and registered with Facilities."

→ Embed THIS text and search with it.
```

ఎందుకు పనిచేస్తుంది? నిజమైన policy document, చిన్న మామూలు ప్రశ్నలా కాదు, ఆ కల్పిత జవాబులాగే ఉంటుంది, అందుకే embeddings దగ్గరవుతాయి. కనిపించకుండా పోయిన మనిషిని వెతకడానికి పోలికలు విని గీసిన బొమ్మ లాంటిది: సరిగ్గా అలాగే ఉండకపోయినా వెతకడానికి చాలు. కల్పిత జవాబు **వెతకడానికి మాత్రమే**. చివరి జవాబు నిజంగా దొరికిన documents నుంచే.

---

## 5. Re-ranking {#5-re-ranking}

**Re-ranking** మొదటి search **తర్వాత**, model చూసే **ముందు** ఒక నాణ్యత check కలుపుతుంది.

సమస్య ఏంటంటే, vector databases వాడే fast search పద్ధతులు (approximate nearest neighbor search, తర్వాత page లో) **వేగం** కోసం తయారయ్యాయి, millions vectors ని milliseconds లో వెతకడానికి. పైన వచ్చిన results మామూలుగా సంబంధం ఉన్నవే, కానీ **వరుస సరిగ్గా ఉండదు**.

Re-ranking రెండు దశల్లో:

1. **Fast search** ఎక్కువమంది అభ్యర్థులని తెస్తుంది. ఉదా. top 5 కాదు, **top 50**.
2. నెమ్మదైన, జాగ్రత్తైన **re-ranker** model (చాలాసార్లు **cross-encoder**) ఒక్కోదాన్ని **ప్రశ్నతో కలిపి** చదివి, నిజంగా ఎంత బాగా జవాబు చెప్తుందో marks వేస్తుంది.
3. మళ్లీ marks వేశాక **మంచివి కొన్ని** మాత్రమే model కి వెళ్తాయి.

```python
from sentence_transformers import CrossEncoder

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

question = "How long do refunds take?"
candidates = vector_db.search(question, top_k=50)        # fast, rough
scores = reranker.predict([(question, c.text) for c in candidates])
best = [c for _, c in sorted(zip(scores, candidates), key=lambda p: p[0], reverse=True)][:5]
```

ఉద్యోగానికి వేల resumes ని తొందరగా వడపోసి 50 చేసి, ఆ 50 మందిని interview చేసినట్టు.

జాగ్రత్తైన పద్ధతినే అన్నిటికీ ఎందుకు వాడరు? Millions documents మీద చాలా నెమ్మది, చాలా ఖరీదు. చిన్న జాబితా మీదే కుదురుతుంది. అంటే: **fast search millions ని పదుల్లోకి తెస్తుంది, జాగ్రత్తైన re-ranking మంచివి కొన్ని ఎంచుతుంది.** (Cohere, Voyage లాంటి providers ఇచ్చే re-ranking APIs కూడా బాగా వాడతారు.)

---

## 6. Context Compression {#6-context-compression}

ప్రతి model కి **context window** హద్దు ఉంది (Week 6). హద్దు లోపల ఉన్నా, పొడవైన, ఉబ్బిన context కి ఎక్కువ ఖర్చు, నాణ్యత కూడా **తగ్గొచ్చు**, ఎందుకంటే ముఖ్యమైనవి దాగిపోతాయి.

**Context compression** తెచ్చిన chunks ని model కి చేరే **ముందే** చిన్నవి చేస్తుంది, **ఈ** ప్రశ్నకి సంబంధం ఉన్నది మాత్రం ఉంచుతూ.

రెండు మామూలు పద్ధతులు:

- **Extractive compression:** ముఖ్యమైన వాక్యాలు ఉంచి, మిగతావి తీసేయడం.

  ```text
  Retrieved chunk (6 sentences about returns, shipping, warranties, and refunds)
        ↓ keep only what answers "How long do refunds take?"
  "Refunds are issued to the original payment method within 14 days."
  ```

- **చిన్న model తో summary:** చౌకైన, fast model ఒక్కో chunk ని ముఖ్యమైన points కి తగ్గిస్తుంది, తర్వాత అసలు (ఎక్కువ ఖరీదైన) model జవాబు రాస్తుంది. Summary కి అయ్యే చిన్న ఖర్చు కంటే, చివరి prompt చిన్నదై మిగిలేది చాలాసార్లు ఎక్కువ.

లక్ష్యం మంచి **signal-to-noise ratio**: పనికొచ్చే సమాచారం వీలైనంత ఎక్కువ, సంబంధం లేనిది వీలైనంత తక్కువ.

---

## 7. Citation Generation {#7-citation-generation}

ముందు page లో grounding భాగంగా citations చూశాం. **నమ్మదగిన** RAG కి అవి గుండెకాయ, అందుకే బాగా ఎలా చేయాలో చూద్దాం.

**Citation generation** అంటే ప్రతి మాటకి ఏ source (వీలైతే ఏ భాగం) ఆధారమో model స్పష్టంగా చెప్పడం, వ్యాసం కింద footnotes లాగా.

ఎందుకు ముఖ్యం?

- **నమ్మకం.** Users click చేసి check చేసుకోవచ్చు. Sources లేని జవాబుని నమ్మడం చాలా కష్టం.
- **తప్పులు పట్టుకోవడం.** Model source ని తప్పుగా చదివితే, citations వల్ల సులువుగా కనిపిస్తుంది.
- **మెరుగైన grounding.** ప్రతి మాటకి ఆధారం చూపించాల్సిన model, కల్పించే వైపు వెళ్లకుండా sources కి దగ్గరగా ఉంటుంది.

బాగా చేయడానికి రెండు steps:

1. **Context assembly** లో ప్రతి chunk కి ఒక ID, source పెట్టండి (`[1] Returns Policy, p.2`).
2. ప్రతి మాట పక్కన ఆ IDs పెట్టమని model కి **చెప్పండి**, citations ని ఇష్టం ఉంటేనే అని వదిలేయకండి.

```text
Answer: You can return items within 30 days of delivery [1], and refunds
        reach your original payment method within 14 days [2]. Gift cards
        are refunded as store credit instead [3].

Sources:
[1] Returns Policy (2026), section 1
[2] Returns Policy (2026), section 3
[3] Gift Card Terms (2025), section 4
```

చాలా teams citations ని automatic గా కూడా **check చేస్తాయి**: chunk [2] నిజంగా "14 days" అని చెప్తోందా? Week 10 లో మళ్లీ కలిసే groundedness checking ఇదే.

---

## 8. Multi-Modal RAG {#8-multi-modal-rag}

ఇప్పటిదాకా అంతా **text** అనుకున్నాం. కానీ చాలా విలువైన సమాచారం **images, charts, diagrams, tables, scan చేసిన PDFs, audio, video** లో ఉంటుంది. **Multi-modal RAG** వాటికి కూడా RAG ని విస్తరిస్తుంది.

ముఖ్యమైన ముడిసరుకు **multi-modal embedding models**. ఇవి images ని (ఇంకా వేరేవాటిని) text ఉన్న **అదే అర్థాల map** లోకి vectors గా మారుస్తాయి. అప్పుడు **text** ప్రశ్నతో సంబంధం ఉన్న **image** దొరుకుతుంది, image తో text కూడా:

```text
Query: "wiring diagram for the X200 power board"
        │ embed (text)
        ▼
Shared meaning space ──► closest match: [image] X200_power_wiring.png
```

రెండు మామూలు పద్ధతులు:

| పద్ధతి | ఎలా? |
|---|---|
| **Images ని నేరుగా embed చేయడం** | Multi-modal embedding model బొమ్మనే embed చేస్తుంది |
| **ముందు text గా మార్చడం** | Vision model ఒక్కో image, chart ని words లో వివరిస్తుంది ("Bar chart showing Q3 revenue up 12%..."), ఆ వివరణని మామూలు text లా embed చేస్తారు |

ఉదాహరణ: technical manuals మీద ఉన్న RAG system, *"ఈ part wiring diagram చూపించు"* అంటే దాని గురించి రాసిన పేరాలు కాదు, నిజమైన diagram నే వెతికి ఇవ్వగలదు.

Text RAG కంటే ఇది కష్టం:

- మంచి multi-modal embedding models ఇంకా పూర్తిగా పరిణతి చెందలేదు, ఎక్కువ ప్రత్యేకమైనవి,
- text, images కలిసిన context ని model ఆలోచించగలిగేలా సర్దడం ఇంకా క్లిష్టం.

కానీ ప్రాముఖ్యత పెరుగుతోంది, ఎందుకంటే పనికొచ్చే జ్ఞానం చాలా diagrams, screenshots, charts, scan చేసిన documents లోనే ఉంది. (Week 15 లో multimodal AI లోతుగా.)

---

## 9. Graph RAG {#9-graph-rag}

**Graph RAG** జ్ఞానాన్ని వేరేలా సర్దుతుంది. విడివిడి text chunks కుప్ప మాత్రమే కాదు, ఒక **knowledge graph** కడుతుంది: **entities** (మనుషులు, companies, products, ఊళ్లు) ని **పేరున్న సంబంధాలతో** ("works for", "supplies", "is located in") కలిపిన వల. కుటుంబ వంశవృక్షం లాంటిది, ఎవరు ఎవరికి ఏమవుతారో చూడగానే తెలుస్తుంది.

```text
 [Acme Corp] ──supplies──► [Globex Ltd] ──involved_in──► [2026 Safety Recall]
      │                          ▲
  located_in                 subsidiary_of
      ▼                          │
  [Germany]                [Initech Group]
```

Vector search అంత బాగా పనిచేస్తుంటే ఇది ఎందుకు? Vector search **"X గురించి text ఏం చెప్తుంది?"** కి అద్భుతం. **"వీటికి ఒకదానితో ఒకటి ఏం సంబంధం?"** కి ఇబ్బందిపడుతుంది, ఇలాంటివి:

> *"ఈమధ్య జరిగిన ఆ recall లో ఉన్న vendor తో మా suppliers లో ఎవరికి సంబంధం ఉంది?"*

ఒక్క chunk లో ఈ జవాబు లేదు. చాలా విషయాల మధ్య **సంబంధాలని వెంబడించాలి**. Graph RAG graph లో **నడుచుకుంటూ వెళ్లి** (Acme, Globex కి supply చేస్తుంది, Globex recall లో ఉంది) కనిపెట్టగలదు.

Graph ని మామూలుగా **automatic** గా కడతారు: AI model మీ documents చదివి entities, సంబంధాలు తీస్తుంది. అసలు **ఇబ్బంది** కూడా ఇదే: graph కట్టడానికి, చూసుకోవడానికి అదనపు డబ్బు, సమయం. మీ పనికి సంబంధాల ప్రశ్నలే ముఖ్యమైతే విలువైనది: company నిర్మాణాలు, supply chains, విచారణలు, గట్టిగా ముడిపడిన సమాచారం మీద research.

---

## 10. Agentic RAG {#10-agentic-rag}

**Agentic RAG** అంటే RAG తో **AI agents** (Week 8) కలపడం: తమ steps తామే నిర్ణయించుకునే AI systems.

Basic RAG ఒక **fix అయిన pipeline**: ఒక్కసారి వెతుకు, తీసుకురా, జవాబు చెప్పు, అయిపోయింది. Agentic RAG లో ప్రతి step లో ఏం చేయాలో **model నిర్ణయిస్తుంది**:

- "ఈ results సరిపోవు, ఇంకా మంచి query తో మళ్లీ వెతుకుతా."
- "ఈ ప్రశ్నకి HR, finance knowledge bases **రెండూ** కావాలి."
- "ఇది నాకు బాగా తెలుసు, వెతకక్కర్లేదు."
- "దీనికి document search కాదు, **లెక్క** లేదా **live database** చూడాలి."

```text
Question: "Is our refund rate higher than last year, and why?"

Agent: search refund policy docs ──► not enough
       query analytics DB: refund rate 2025 vs 2026 ──► 4.1% → 6.3%
       search support tickets about refunds in 2026 ──► many mention "late delivery"
       answer: "Yes, up from 4.1% to 6.3%. Support tickets suggest late deliveries
                are the main driver [ticket summary]."
```

ఈ page లోని మిగతా పద్ధతులని agent tools గా వాడుకోగలదు: ప్రశ్న మార్చడానికి query transformation, తర్వాత ప్రశ్నలకి recursive retrieval, results ఎంత బాగున్నాయో చూడటానికి re-ranking. అసలు తేడా, ఈ ఎంపికలు developer ముందే fix చేయలేదు, **model అప్పటికప్పుడు చేస్తుంది**.

**ఇబ్బందులు:** క్లిష్టమైన, చాలా steps ఉన్న ప్రశ్నలకి చాలా సౌకర్యం, కానీ **ఏం చేస్తుందో ఊహించడం కష్టం**, ఒక్కసారి నడిచే సింపుల్ pipeline కంటే మామూలుగా **నెమ్మది, ఖరీదు**. మీ ప్రశ్నలకి నిజంగా అవసరమైతేనే వాడండి.

---

## 11. RAG Evaluation {#11-rag-evaluation}

ఇన్ని భాగాలు కదులుతుంటే, మీ RAG system నిజంగా బాగుందో ఎలా తెలుస్తుంది? "నాలుగు ప్రశ్నలు అడిగి కళ్లతో చూడటం" బదులు పద్ధతిగా కొలవడమే **RAG evaluation**.

RAG system **వేరు వేరు దశల్లో** fail అవ్వొచ్చు, అందుకే ఒక్కోదాన్ని కొలవాలి. Car మొరాయిస్తే battery, petrol, engine విడివిడిగా చూసినట్టు:

| ఏం కొలవాలి? | ఏ ప్రశ్నకి జవాబు? | తక్కువగా ఉంటే… |
|---|---|---|
| **Retrieval quality** | సరైన chunks దొరికాయా? | Chunking, embeddings, hybrid search, re-ranking సరిచేయండి |
| **Faithfulness** (groundedness) | జవాబు sources చెప్పినదానికే కట్టుబడి ఉందా? | Prompts, grounding సూచనలు సరిచేయండి |
| **Answer relevance** | జవాబు నిజంగా అడిగినదానికేనా? | Query చూసుకునే తీరు, prompts సరిచేయండి |

Retrieval quality ని ఎక్కువగా ఈ metrics తో కొలుస్తారు:

- **Recall@k:** దొరకాల్సిన chunks లో ఎంత భాగం top k లో వచ్చాయి?
- **Precision@k:** top k లో వచ్చినవాటిలో ఎంత భాగం నిజంగా సంబంధం ఉన్నవి?
- **MRR (Mean Reciprocal Rank):** మొదటి సరైన chunk జాబితాలో ఎంత పైన ఉంది?

ఉదాహరణకి, సరైన chunk ఒక ప్రశ్నకి 1వ స్థానంలో, ఇంకోదానికి 2వ స్థానంలో, మూడోదానికి అసలు రాలేదు. అంటే retrieval కొన్నిసార్లు పనిచేస్తోంది, ఎక్కడ చూడాలో మూడో ప్రశ్న సరిగ్గా చూపిస్తోంది.

కొలవడానికి మూడు మామూలు దారులు:

| పద్ధతి | మంచి | చెడు |
|---|---|---|
| **మనుషులు చూడటం** | అన్నిటికంటే నమ్మకం | నెమ్మది, ఖరీదు |
| **LLM-as-judge**: గట్టి model స్పష్టమైన కొలతలతో faithfulness, relevance కి marks వేస్తుంది | వేల జవాబులకి చేయొచ్చు | జాగ్రత్తగా చూసే మనుషుల కంటే కొంచెం తక్కువ నమ్మకం |
| **Benchmark test sets**: fix అయిన ప్రశ్నలు, తెలిసిన జవాబులు, తెలిసిన సరైన sources | మళ్లీ మళ్లీ చేయొచ్చు, మార్పుకి ముందు, తర్వాత పోల్చొచ్చు | కట్టడానికి శ్రమ, ఎప్పటికప్పుడు update చేయాలి |

Ragas లాంటి open-source tools, Week 10 లో చూడబోయే observability platforms దీన్ని automatic చేయడానికి సాయపడతాయి.

ఎందుకంత ముఖ్యం? Chunking, embedding model, retrieval పద్ధతి, re-ranking, prompts అన్నీ ఒకదాని మీద ఒకటి ప్రభావం చూపిస్తాయి. కొలవకపోతే ఏ భాగం fail అవుతోందో తెలియదు, ఒక మార్పు (embedding model మార్చడం, re-ranking కలపడం) నిజంగా **సాయపడిందో**, నిశ్శబ్దంగా పాడుచేసిందో కూడా తెలియదు.

---

## 12. Types of RAG at a Glance {#12-types-of-rag-at-a-glance}

"RAG రకాలు" అని చాలామంది మాట్లాడతారు. చాలావరకు పైన చూసిన పద్ధతుల కలయికలే, ఒక పేరు పెట్టి:

| రకం | ఎలా? | ఎప్పుడు ఎంచుకోవాలి? |
|---|---|---|
| **Naive RAG** | Embed, వెతుకు, జవాబు | పోల్చడానికి మొదటిది కావాలి, లేదా సింపుల్ FAQ |
| **Advanced RAG** | Query rewriting, hybrid search, re-ranking కలుపుతుంది | చాలా production systems |
| **Modular RAG** | విడివిడిగా మార్చుకోగల steps, sources మధ్య ఎంచుకునే router | మీ దగ్గర కొన్ని data sources ఉన్నాయి |
| **Graph RAG** | Entities మధ్య సంబంధాలని వెంబడిస్తుంది | ప్రశ్నలు చాలా documents ని కలుపుతాయి |
| **Agentic RAG** | ఏం వెతకాలి, మళ్లీ వెతకాలా అని agent నిర్ణయిస్తుంది | ప్రశ్నలకి కొన్ని steps కావాలి |
| **Corrective RAG (CRAG)** | తెచ్చిన chunks కి marks వేసి, బాగోకపోతే ఇంకో source ప్రయత్నిస్తుంది | Search తరచుగా తప్పుతుంది, తప్పు జవాబులు ఖరీదు |
| **Self-RAG** | వెతకాలా వద్దా model నిర్ణయించి, తన జవాబు తనే check చేసుకుంటుంది | అనవసరమైన searches వద్దు (అసలు version ప్రత్యేకంగా train చేసిన model వాడుతుంది) |
| **Multimodal RAG** | Images, charts, tables కూడా వెతుకుతుంది | Manuals, slides, scan చేసిన files |

Corrective ఆలోచనని ఏ pipeline కైనా సులువుగా కలపొచ్చు:

```text
question ──► search ──► are these chunks relevant?
                          ├─ yes ──► answer with sources
                          └─ no ───► rewrite the question, or try another source
                                        └─ still nothing ──► say "I don't know"
```

Table లో కిందకి వెళ్లేకొద్దీ మామూలుగా ఖర్చు, ఆలస్యం, పాడయ్యే భాగాలు పెరుగుతాయి. పోల్చుకోవడానికి ముందు **naive RAG** కట్టండి. చాలా production systems చివరికి **advanced RAG** దగ్గర ఆగుతాయి. అది చేయలేని ప్రశ్నల రకం evaluation లో కనిపిస్తేనే ఇంకా ముందుకి వెళ్లండి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| పద్ధతి | ఏం సరిచేస్తుంది? | ఒక్క line లో |
|---|---|---|
| **Multi-document RAG** | చాలా files లో చెల్లాచెదురైన జవాబులు | అన్నిటి నుంచీ తెచ్చి, sources పేర్లు పెట్టండి |
| **Parent-child retrieval** | Search ఖచ్చితం కానీ context తక్కువ | చిన్నదానితో వెతికి, చుట్టూ ఉన్న పెద్ద section తో జవాబు |
| **Recursive retrieval** | ఒక్క search చాలదు | వెతుకు, చదువు, మళ్లీ వెతుకు |
| **Query transformation** | స్పష్టంగా లేని, క్లిష్టమైన ప్రశ్నలు | తిరగరాయండి, విస్తరించండి, విడగొట్టండి, లేదా HyDE |
| **Re-ranking** | Results వరుస బాలేదు | 50 కి fast search, జాగ్రత్తగా 5 కి re-rank |
| **Context compression** | పొడవైన, చెత్త కలిసిన context | సంబంధం ఉన్న వాక్యాలే ఉంచండి |
| **Citation generation** | Check చేయలేని జవాబులు | Chunks కి పేర్లు పెట్టి, citations తప్పనిసరి చేయండి |
| **Multi-modal RAG** | Images, charts లో ఉన్న జ్ఞానం | Images ని embed చేయండి, లేదా text లో వివరించండి |
| **Graph RAG** | "వీటికి ఏం సంబంధం?" ప్రశ్నలు | Knowledge graph లో సంబంధాలని వెంబడించండి |
| **Agentic RAG** | Fix అయిన pipelines మారలేవు | ఎప్పుడు, ఎలా వెతకాలో agent ని నిర్ణయించనివ్వండి |
| **RAG evaluation** | "ఇది పనిచేస్తోందా?" | Retrieval, faithfulness, relevance కొలవండి |
| **RAG రకాలు** | "నాకు ఏది కావాలి?" | Naive తో మొదలు, advanced కి వెళ్లండి, evals అడిగితేనే ఇంకా కలపండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **సింపుల్ గా మొదలుపెట్టండి, కొలవండి, తర్వాత నిజంగా కనిపించిన సమస్యని తీర్చే పద్ధతే కలపండి.**

తర్వాత **Vector Databases** లో embeddings ని పెద్ద స్థాయిలో దాచి, వెతికే ప్రత్యేకమైన databases చూద్దాం: లోపల ఎలా పనిచేస్తాయి, ప్రసిద్ధమైనవి (Pinecone, Qdrant, Chroma, Weaviate, Milvus, FAISS, pgvector), millions vectors ని milliseconds లో వెతకడానికి indexing కిటుకులు.
