---
title: "Interview Preparation & Capstone"
description: "GenAI, AI Engineer interviews కి సిద్ధపడదాం: స్పష్టమైన జవాబులు, system design, debugging, capstone project."
weight: 177
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

నేర్చుకున్నదాన్ని స్పష్టమైన, నమ్మకమైన interview జవాబులుగా మార్చడానికి ఈ page సాయపడుతుంది. GenAI, AI Engineer interviews లో మళ్లీ మళ్లీ వచ్చే విషయాలు, తర్వాత system design, debugging ప్రశ్నలు, మీ skills నిరూపించే capstone project చూద్దాం.

ఒక పోలిక: విషయం తెలియడం అంటే ఒక ఊరు బాగా తెలిసినట్టు. Interview అంటే ఆ ఊళ్లో **దారి చెప్పమని** అడగడం. ప్రతి వీధి గురించి చెప్పకుండా, సరైన వరుసలో, స్పష్టంగా దారి చెప్పాలి.

### బాగా జవాబు ఎలా చెప్పాలి {#how-to-answer-well}

ఎక్కువ ప్రశ్నలకి ఈ తీరు పనిచేస్తుంది:

```text
1. Say what it is, in one sentence
2. Say why it matters, or what problem it solves
3. Give a concrete example
4. Name a trade-off, and when you would NOT use it
```

చాలామంది వదిలేసేది step 4. నిజమైన అనుభవం చూపించేది కూడా అదే.

> **ఎలా ప్రాక్టీస్ చేయాలి:** జవాబుని మూసి, మీ జవాబు రెండు నిమిషాల లోపల **గట్టిగా** చెప్పి, తర్వాత పోల్చండి. మాటలని బట్టీ పట్టకండి. Interviewers గమనిస్తారు, వాళ్ల తర్వాత ప్రశ్న దాని నుంచే వస్తుంది. Interview మామూలుగా English లోనే ఉంటుంది కాబట్టి ముఖ్యమైన ప్రశ్నలని English లోనే ఉంచాం. ఇక్కడ అర్థం చేసుకుని, English లో చెప్పడం ప్రాక్టీస్ చేయండి.

> **ప్రత్యేక role కి apply చేస్తున్నారా?** ఈ page GenAI, AI Engineer ప్రశ్నలకి. ఈ వారంలో **AI DevOps Engineer**, **ML & MLOps Engineer**, **Agentic AI Engineer Interview Guides** కూడా ఉన్నాయి.

### Topic map {#topic-map}

| # | విషయం | ఎక్కడ చదవాలి? |
|---|---|---|
| 1 | Transformer architecture | Week 6, Week 2 (Deep Learning with PyTorch) |
| 2 | Knowledge distillation | Week 14 |
| 3 | RAG vs fine-tuning | Week 14 |
| 4 | Embeddings | Weeks 6, 7 |
| 5 | Chunking strategies | Week 7 |
| 6 | RAG రకాలు | Week 7 |
| 7 | MCP, APIs, AI agents | Weeks 8, 9 |
| 8 | Agentic workflows | Week 8 |
| 9 | Evals, guardrails | Week 10 |
| 10 | Latency, ఖర్చు | Weeks 6, 10, 13 |
| 11 | Prompt, context, harness engineering | Weeks 6, 9 |
| 12 | Context window optimization | Week 6 |

---

## 1. Transformer Architecture {#1-transformer-architecture}

**Q: Explain the transformer architecture.**

Transformer అంటే వరుసలోని tokens అన్నిటినీ కలిపి process చేసే neural network. ఒక్కో token మిగతావాటి నుంచి సమాచారం తెచ్చుకోవడానికి **attention** వాడుతుంది. Text ని tokens గా విడదీస్తాం, ఒక్కోటి vector అవుతుంది, **positional information** కలుపుతాం, ఎందుకంటే attention కి ఒక్కదానికే మాటల వరుస తెలియదు. తర్వాత vectors ఒకేలా ఉన్న చాలా blocks గుండా వెళ్తాయి. ఒక్కో block లో రెండు ముఖ్యమైన భాగాలు: tokens సమాచారం పంచుకునే **self-attention**, ఒక్కో token ని విడిగా process చేసే **feed-forward network**. **Residual connections**, **layer normalization** training ని నిలకడగా ఉంచుతాయి. చివర్లో softmax, తర్వాత రాగల ప్రతి token కి ఒక probability ఇస్తుంది.

**Q: What are query, key, and value?**

Library లో వెతకడం లా ఆలోచించండి. నేను వెతుకుతున్నది **query**, ఒక్కో పుస్తకం మీద ఉన్న label **key**, లోపల ఉన్నది **value**. Model ఒక token query ని ప్రతి key తో పోల్చి scores తెచ్చుకుని, వాటి బట్టి values ని కలుపుతుంది:

```text
Attention(Q, K, V) = softmax(Q · Kᵀ / √d) · V
```

`√d` తో భాగించడం వల్ల scores మరీ పెద్దవి అవ్వవు. లేకపోతే softmax దాదాపు బరువంతా ఒకే token మీద పెడుతుంది.

**తర్వాత రాగల ప్రశ్నలు**

| ప్రశ్న | చిన్న జవాబు |
|---|---|
| Why multiple attention heads? | ఒక్కోటి వేరే రకం సంబంధం నేర్చుకోగలదు, ఉదా. grammar, "it" దేన్ని చెప్తోంది |
| Why did transformers replace RNNs? | ఒకేసారి training, దూరంగా ఉన్న మాటలని నేరుగా చూడటం |
| Encoder vs decoder? | Encoders రెండు వైపులా చదువుతాయి (BERT, embeddings). Decoders ఎడమ నుంచి కుడికి రాస్తాయి (GPT లాంటి models) |
| What is a causal mask? | Token తర్వాత వచ్చే tokens ని చూడకుండా ఆపుతుంది, training లో model copy కొట్టకుండా |
| What is the KV cache? | ముందు tokens keys, values ని దాచుకోవడం, ప్రతి కొత్త token కి మళ్లీ లెక్కించకుండా |
| How does cost grow with length? | మామూలు attention లెక్కలు వరుస పొడవు square తో పెరుగుతాయి |

---

## 2. Knowledge Distillation {#2-knowledge-distillation}

**Q: What is knowledge distillation, and when would you use it?**

చిన్న **student** model ని, పెద్ద **teacher** ని అనుకరించేలా train చేయడం. పెద్ద model ఇప్పటికే **ఒక చిన్న పనిని, చాలా ఎక్కువసార్లు** బాగా చేస్తూ, మరీ నెమ్మదిగా, ఖరీదుగా ఉంటే వాడతాను. Teacher వేల నిజమైన inputs కి labels వేస్తుంది, చెడ్డవి తీసేస్తాను, student ని fine-tune చేస్తాను, మనుషులు check చేసిన evaluation set మీద రెండిటినీ పోల్చుతాను. Trade-off: student ఆ పని బయట బలహీనం, teacher తప్పులని కూడా copy కొడుతుంది, పని మారితే మళ్లీ train చేయాలి.

**తర్వాత రాగల ప్రశ్నలు**

| ప్రశ్న | చిన్న జవాబు |
|---|---|
| What are soft labels? | Teacher ఇచ్చే పూర్తి probabilities. పిల్లి car కంటే కుక్కకి దగ్గరగా ఉంటుందని అవి చూపిస్తాయి |
| Distillation vs quantization? | Distillation **కొత్త, చిన్న** model ని train చేస్తుంది. Quantization **అదే** model ని తక్కువ bits లో దాస్తుంది |
| What could go wrong? | License హద్దులు, copy అయిన bias, teacher నే label వేసిన test data |

---

## 3. RAG vs Fine-Tuning {#3-rag-vs-fine-tuning}

**Q: When would you choose RAG, and when fine-tuning?**

RAG model కి **కనిపించేదాన్ని** మారుస్తుంది. Fine-tuning అది **ప్రవర్తించే తీరుని** మారుస్తుంది. సమాచారం లేకపోతే, ముఖ్యంగా మారేది, sources కావాల్సింది, access rules ఉన్నది అయితే, RAG వాడతాను. సమాచారం ఉండి, style, format, పని చేసే తీరు తప్పైతే, ముందు prompt మెరుగు చేసి, తర్వాత fine-tuning ఆలోచిస్తాను. రెండూ కలిసి కూడా బాగా పనిచేస్తాయి.

**ఉదాహరణ:** support bot ఇప్పటి policies ని RAG తో తెచ్చుకుంటుంది, company మాట తీరు, ticket format పాటించేలా fine-tune అయి ఉంటుంది.

**తర్వాత రాగల ప్రశ్నలు**

| ప్రశ్న | చిన్న జవాబు |
|---|---|
| Why not fine-tune on our documents? | వివరాలని నమ్మకంగా నేర్చుకోదు, source చూపించలేదు, పాతబడిపోతుంది |
| Why not put everything in a long context? | చిన్న, మారని set కి పర్వాలేదు. పెద్దవాటికి: ఖర్చు, వేగం, వదిలేసిన వివరాలు, ఒక్కో user కి విడి access లేదు |
| What is LoRA? | మొదటి model ని మార్చకుండా, చేర్చిన చిన్న matrices ని train చేయడం |

---

## 4. Embeddings {#4-embeddings}

**Q: What is an embedding?**

అర్థాన్ని చూపించే numbers జాబితా, ఒకేలాంటివి దగ్గర దగ్గరగా వచ్చేలా. "Reset my password", "I can't log in" లో దాదాపు ఒకే మాటలు లేవు, కానీ వాటి vectors దగ్గరగా ఉంటాయి. Semantic search, clustering, duplicates కనుక్కోవడం, recommendations దీనితోనే వీలవుతాయి.

**తర్వాత రాగల ప్రశ్నలు**

| ప్రశ్న | చిన్న జవాబు |
|---|---|
| How do you compare them? | మామూలుగా cosine similarity: vectors మధ్య కోణం |
| How do you choose a model? | భాష, రంగం, text పొడవు, vector size, ఖర్చు, **నా సొంత** data మీద Recall@k |
| Are bigger vectors better? | ఎప్పుడూ కాదు. ఎక్కువ storage కావాలి, search నెమ్మదవుతుంది |
| Can you change the model later? | అవును, కానీ అన్నీ మళ్లీ embed చేయాలి: వేరు వేరు models vectors ని పోల్చలేం |
| Where do embeddings struggle? | ఖచ్చితమైన codes, పేర్లు, "కాదు" అనే అర్థం ("not refundable"), numbers. Keyword search చేర్చండి |

---

## 5. Chunking Strategies {#5-chunking-strategies}

**Q: How do you decide on a chunking strategy?**

Documents నుంచి, జనం అడిగే ప్రశ్నల నుంచి మొదలుపెడతాను. ఆకారం ఉంటే, headings దగ్గర విడదీసి, ఒక్కో chunk తో heading దారి ఉంచుతాను. లేకపోతే, కొన్ని వందల tokens, చిన్న overlap తో మొదలుపెడతాను. తర్వాత **కొలుస్తాను**: సరైన source భాగం తెలిసిన నిజమైన ప్రశ్నలు తీసుకుని, కొన్ని settings కి Recall@k పోల్చుతాను. అన్నిటికీ సరిపోయే ఒకే size లేదు.

| Strategy | ఎప్పుడు ఎంచుకోవాలి? |
|---|---|
| Overlap తో fixed size | తొందరగా ఒక baseline కావాలి |
| ఆకారం బట్టి (headings) | Policies, manuals, documentation |
| Semantic | ఆకారం లేని పొడవైన text |
| Parent-child | సూటిగా search కావాలి, కానీ జవాబుకి పూర్తి context కావాలి |
| Contextual | Chunks ఒంటరిగా అర్థం కావు |

**Follow-up: what about tables?** చిన్నవాటిని మొత్తంగా ఉంచండి. పెద్దవాటికి, ఒక్కో ముక్కలో column పేర్లు మళ్లీ రాయండి. జనం మొత్తాలు అడిగితే, SQL వాడండి.

---

## 6. Types of RAG {#6-types-of-rag}

**Q: What types of RAG do you know?**

| రకం | ఎలా పనిచేస్తుంది? | ఎప్పుడు వాడాలి? |
|---|---|---|
| **Naive** | Embed, search, జవాబు | Baselines, సింపుల్ FAQs |
| **Advanced** | Query rewriting, hybrid search, re-ranking చేరుస్తుంది | ఎక్కువ production systems |
| **Graph** | Entities ని, వాటి సంబంధాలని వాడుతుంది | చాలా documents కలిపే ప్రశ్నలు |
| **Agentic** | ఏం వెతకాలో, ఎప్పుడు మళ్లీ వెతకాలో agent నిర్ణయిస్తుంది | చిక్కైన, చాలా steps ప్రశ్నలు |
| **Corrective** | Results check చేసి, బాగోకపోతే వేరే source ప్రయత్నిస్తుంది | తప్పు జవాబులు ఖరీదైనప్పుడు |
| **Multimodal** | Images, tables, diagrams కూడా వెతుకుతుంది | Manuals, slides, scans |

మంచి జవాబు ఇలా ముగుస్తుంది: "Advanced RAG తో మొదలుపెడతాను, ఎందుకంటే hybrid search, re-ranking ఎక్కువ సమస్యలు తీరుస్తాయి. అది చూసుకోలేని రకం ప్రశ్న ఉందని నా evals చూపిస్తేనే graph, agent చేరుస్తాను, రెండూ ఖర్చు, ఆలస్యం పెంచుతాయి కాబట్టి."

---

## 7. MCP, APIs & AI Agents {#7-mcp-apis--ai-agents}

**Q: What's the difference between an API, MCP, and an AI agent?**

అవి layers, ఒకదాని బదులు ఒకటి కాదు. Programs ఒకదానితో ఒకటి మాట్లాడుకునే దారి **API**. ఆ పనులని ఏ AI application కైనా ఇచ్చే ఒకేలాంటి దారి **MCP**, ఒక్కో జతకి విడి connection రాయక్కర్లేదు. Loop లో పనిచేసే model **agent**: ఏ tools వాడాలో నిర్ణయిస్తుంది, results చూస్తుంది, లక్ష్యం చేరేదాకా కొనసాగుతుంది. Agent తరచుగా MCP server ని పిలుస్తుంది, అది API ని పిలుస్తుంది.

**తర్వాత రాగల ప్రశ్నలు**

| ప్రశ్న | చిన్న జవాబు |
|---|---|
| Does the model run the function? | కాదు. అది ఒక request ఇస్తుంది, **మీ code** దాన్ని check చేసి నడుపుతుంది |
| When is MCP unnecessary? | కొన్ని tools ఉన్న ఒకే app: మామూలు function calling ఇంకా సింపుల్ |
| MCP vs A2A? | MCP agent ని tools తో కలుపుతుంది. A2A agent ని ఇంకో agent తో కలుపుతుంది |
| What are the MCP security risks? | నమ్మలేని servers, tool descriptions లో, results లో దాచిన instructions, మరీ ఎక్కువ permissions |

---

## 8. Agentic Workflows {#8-agentic-workflows}

**Q: What's the difference between a workflow and an agent?**

**Workflow** లో developer దారిని code లో రాస్తారు, model కొన్ని steps నింపుతుంది. **Agent** లో model దారి ఎంచుకుంటుంది. Workflows చవక, ఏం జరుగుతుందో ఊహించడం, test చేయడం సులువు. Agents కి స్వేచ్ఛ ఎక్కువ. పనిచేసే అతి సింపుల్ దాన్ని వాడతాను, steps ముందే తెలియనప్పుడే agent. Workflow train లాంటిది, పట్టాల మీదే వెళ్తుంది. Agent cab లాంటిది, దారి driver ఎంచుకుంటారు.

ఈ patterns తెలుసుకోండి: **prompt chaining, routing, running in parallel, orchestrator with workers, evaluator with optimizer.** ఒక్కోదానికి ఉదాహరణ చెప్పడానికి సిద్ధంగా ఉండండి (Week 8).

**Follow-up: how do you make an agent reliable?** కొన్ని, స్పష్టమైన tools. Steps, ఖర్చు మీద limits. Code తో checks. ప్రమాదం ఉన్న పనులకి మనిషి అనుమతి. Save చేసిన progress, tracing, పూర్తి runs మీద evals. లెక్క కూడా చెప్పండి: ఒక్కోటి 95% success అయ్యే పది steps, అన్నీ కలిపి సుమారు 60% సార్లే success అవుతాయి.

---

## 9. Evals & Guardrails {#9-evals--guardrails}

**Q: How do you know your LLM application is good?**

నిజమైన failures చదివి, గుంపులు చేయడంతో మొదలుపెడతాను. వాటి నుంచి golden dataset కడతాను. జవాబు స్పష్టంగా సరైనదో కాదో చెప్పగలిగిన చోటల్లా code checks, మిగతావాటికి చిన్న pass/fail ప్రశ్నలతో LLM judge, అదీ judge ని మనుషుల labels తో పోల్చి చూశాకే. Evals CI లో నడుస్తాయి, release తర్వాత నిజమైన traffic చూస్తాను. ప్రతి కొత్త failure ఒక కొత్త test అవుతుంది.

**Q: What's the difference between evals and guardrails?**

| | Evals | Guardrails |
|---|---|---|
| **దేనికి** | Quality ని **కొలవడం** | చెడ్డ ప్రవర్తనని **ఆపడం**, సరిచేయడం |
| **ఎప్పుడు** | Release కి ముందు, తర్వాత samples మీద | Live, ప్రతి request మీద |
| **ఉదాహరణ** | "92% జవాబులకి source లో ఆధారం ఉంది" | "ఈ జవాబులో card number ఉంది: దాచేయి" |

**Follow-up: how do you stop prompt injection?** Prompt తో పూర్తిగా ఆపలేం, కాబట్టి నష్టాన్ని తగ్గిస్తాను: అవసరమైనంతే permissions ఉన్న tools, బయటి content ని నమ్మకూడనిదిలా చూడటం, ప్రమాదం ఉన్న పనులకి అనుమతి, output మీద checks.

**Follow-up: how do you reduce hallucinations?** తెచ్చిన sources మీద జవాబులు నిలబెట్టండి, citations తప్పనిసరి చేయండి, "I don't know" చెప్పనివ్వండి, faithfulness కొలవండి.

---

## 10. Latency & Cost {#10-latency--cost}

**Q: Your LLM feature is too slow and too expensive. What do you do?**

ముందు కొలవాలి: సమయం, tokens ఎక్కడికి పోతున్నాయి? తర్వాత:

| ఏం చేయొచ్చు | వేగానికి | ఖర్చుకి |
|---|---|---|
| సులువైన requests కి చిన్న model (routing) | ✅ | ✅ |
| చిన్న prompts, తక్కువ chunks | ✅ | ✅ |
| చిన్న జవాబులు | ✅ పెద్ద ప్రభావం | ✅ Output tokens అతి ఖరీదైనవి |
| Prompt caching | ✅ | ✅ |
| మళ్లీ వచ్చే జవాబులని cache చేయడం | ✅ | ✅ |
| Steps ఒకేసారి నడపడం | ✅ | తేడా లేదు |
| Streaming | ✅ Fast గా **అనిపిస్తుంది** | తేడా లేదు |
| అర్జెంటు కాని పనికి Batch API | ❌ | ✅ |
| తక్కువ reasoning effort | ✅ | ✅ |

ఈ మాటలు తెలుసుకోండి: మొదటి మాట కనిపించేదాకా పట్టే సమయం **time to first token (TTFT)**, మిగతావి ఎంత fast గా వస్తాయో **tokens per second**. సగటు మాత్రమే కాకుండా, ఎప్పుడూ p95 చెప్పండి.

**లెక్క ప్రాక్టీస్ చేయండి.** నెలకి 100,000 requests, ఒక్కోటి 2,000 input, 500 output tokens, input million కి $1, output million కి $4 (ఉదాహరణ ధరలు):

```text
input:  100,000 × 2,000 = 200M tokens × $1 = $200
output: 100,000 × 500   =  50M tokens × $4 = $200
total:  $400 per month
```

Output tokens ఐదో వంతే, కానీ bill లో సగం.

---

## 11. Prompt, Context & Harness Engineering {#11-prompt-context--harness-engineering}

**Q: What's the difference between prompt, context, and harness engineering?**

| | జవాబు చెప్పే ప్రశ్న | ఉదాహరణ |
|---|---|---|
| **Prompt engineering** | Instructions ఎలా రాయాలి? | స్పష్టమైన rules, examples, output format |
| **Context engineering** | Model కి ఇప్పుడు ఏం కనిపించాలి? | సరైన documents, tools, history |
| **Harness engineering** | Model చుట్టూ ఏ software ఉంది? | Permissions, retries, limits, verification |
| **LLMOps** | కాలంతో ఎలా నడిపి, మెరుగు చేస్తాం? | Versioning, CI లో evals, monitoring, rollback |

ఒక్కోటి ముందుదాన్ని చుట్టుకుంటుంది. లేని document ని గొప్ప prompt తీర్చలేదు, agent ఒక invoice ని రెండుసార్లు కట్టకుండా గొప్ప context ఆపలేదు.

**Follow-up: how do you manage prompts in production?** Code లాగే: version control లో, review చేసి, evals తో test చేసి, మెల్లగా release చేసి, సులువుగా వెనక్కి వెళ్లేలా.

---

## 12. Context Window Optimization {#12-context-window-optimization}

**Q: Your conversations are getting longer than the context window. What do you do?**

ముందు ఒక్కో భాగానికి budget పెడతాను: system prompt, tools, documents, history, జవాబుకి చోటు. తర్వాత కొన్ని పద్ధతులు కలుపుతాను: చివరి messages ని అలాగే ఉంచడం, పాతవాటిని **summary చేయడం**, నిర్ణయాలు, IDs పోకుండా, పాత tool results తీసేయడం, సంబంధం ఉన్నవే **తెచ్చుకోవడం**, ఎప్పటికీ కావాల్సిన వివరాలని context **బయట** దాచడం. చివరగా, మొదట్లో చెప్పిన ముఖ్యమైన వివరాలు assistant కి ఇంకా గుర్తున్నాయా అని test చేస్తాను.

**Follow-up: why not just use a model with a bigger window?** ఖర్చు, ఆలస్యం పెరుగుతాయి, accuracy ఇంకా తగ్గొచ్చు, ఎందుకంటే మధ్యలోని వివరాలు తప్పిపోతాయి. ఎక్కువ context అంటే మంచి context కాదు.

**Follow-up: how does this relate to prompt caching?** Caching **అచ్చం ఒకేలా ఉన్న మొదటి భాగాన్ని** మళ్లీ వాడుతుంది. కాబట్టి మారని content ముందు పెడతాను, ప్రతి turn లో పాత messages మార్చకుండా చూస్తాను.

---

## 13. AI System Design Interviews {#13-ai-system-design-interviews}

**"Design a support assistant for a company with 50,000 documents."**

ప్రతిసారీ అవే steps వాడండి (ఈ వారం మొదటి page వాటిని size లెక్కలతో లోతుగా వివరిస్తుంది):

```text
1. Clarify    Who uses it? How many requests? What must never go wrong?
2. Define     What does success mean, and how will we measure it?
3. Sketch     Draw the simplest version that could work
4. Go deeper  Pick the 2 or 3 hardest parts
5. Protect    Safety, permissions, failures, cost
6. Improve    Evals, monitoring, what comes next
```

మొదటి బొమ్మ:

```text
documents ──► parse ──► chunk + permissions ──► embed ──► index
                                                            │
user ──► API (login, rate limit) ──► hybrid search (filtered by user) ──► re-rank
                                                            │
              answer with sources ◄── guardrails ◄── LLM ◄──┘
                     │
                     └──► tracing, feedback, evals
```

Marks తెచ్చే విషయాలు:

- Search చేస్తుండగానే **user permissions** తో filter చేయండి.
- Documents చేర్చడమే కాదు, update, **delete** కూడా చేయండి.
- **తెలియనప్పుడు** ఏం జరగాలో నిర్ణయించండి: మనిషికి అప్పగించండి.
- LLM provider **ఆగిపోతే** plan ఉంచండి: timeouts, fallback model, స్పష్టమైన message.
- ఖర్చుని గట్టిగా చెప్తూ లెక్కేయండి.

### మీకంటూ ఒక అభిప్రాయం ఉండాల్సిన trade-offs {#trade-offs-to-have-an-opinion-on}

| ఎంపిక | మొదలుపెట్టడానికి సరైన ఆలోచన |
|---|---|
| API model, self-hosted | ముందు API. Privacy కోసం, లేదా ఎప్పుడూ ఎక్కువ traffic ఉంటే self-host |
| pgvector, విడి vector database | Postgres ఇప్పటికే నడుపుతుంటే pgvector. స్థాయి, features అడిగినప్పుడు మారండి |
| Framework, మామూలు code | సింపుల్ పనులకి మామూలు code. Save చేసే state, చిక్కైన graphs కి framework |
| ఒక agent, చాలా agents | ముందు ఒకటి. Tools, context అదుపు తప్పినప్పుడు విడదీయండి |

---

## 14. Debugging Production AI Systems {#14-debugging-production-ai-systems}

Interviewers కి ఇవి చాలా ఇష్టం, ఎందుకంటే నటించడం కష్టం. ప్రతిసారీ **ముందు ఒక trace చూడండి**.

| లక్షణం | ఎక్కడ చూడాలి? |
|---|---|
| RAG తప్పు జవాబులు ఇస్తోంది | సరైన chunk వచ్చిందా? రాకపోతే search సరిచేయండి. వస్తే prompt, model సరిచేయండి |
| Code మారకుండానే quality పడిపోయింది | Provider model ని update చేశారా? Documents, users ప్రశ్నలు మారాయా? |
| రాత్రికి రాత్రి ఖర్చు రెట్టింపు | Retry loops, పొడవైన histories, చెడిన prompt cache, గుండ్రంగా తిరుగుతున్న agent |
| సగటు వేగం మంచిది, p95 ఘోరం | పొడవైన outputs, rate-limit retries, ఒక నెమ్మదైన tool |
| Agent అదే step మళ్లీ మళ్లీ చేస్తోంది | స్పష్టంగా లేని tool errors. వాటిని మెరుగు చేసి, steps కి limit పెట్టండి |
| Demo లో పనిచేస్తుంది, నిజమైన users తో fail | Test set మరీ శుభ్రంగా ఉంది. నిజమైన, చిందరవందర examples చేర్చండి |

---

## 15. Capstone, Portfolio & Resume {#15-capstone-portfolio--resume}

పది tutorials కంటే, పూర్తి చేసి కొలిచిన ఒక project విలువైనది. మీకు అర్థమైన సమస్య ఎంచుకుని, సరిగ్గా కట్టండి:

| కావాల్సింది | ఏం చూపిస్తుంది? |
|---|---|
| పనికొచ్చేది ఏదైనా చేసే RAG, లేదా agent | అసలు GenAI skills (Weeks 6–9) |
| ఒక మార్పుకి ముందు, తర్వాత results ఉన్న golden dataset | Evaluation: అతి అరుదైన, అతి విలువైన skill (Week 10) |
| Guardrails, ప్రమాదాల చిన్న జాబితా | Security (Weeks 10, 12) |
| Docker, CI/CD, live link | Engineering (Week 1) |
| Tracing, ఖర్చు, వేగం numbers | Production ఆలోచన (Week 10) |
| Diagram, trade-offs, **ఏది పనిచేయలేదో** ఉన్న README | Communication, నిజాయితీ |

**Ideas:** logs, runbooks చదివే incident-response assistant, citations ఇచ్చే documentation assistant, ఒక భాషకి code-review సాయం, invoices ని structured data గా మార్చే tool.

మీ resume లో **మీరు కొలిచిన results** రాయండి:

```text
❌ "Built a chatbot using LangChain and GPT."

✅ "Built a documentation assistant over 1,200 pages. Raised Recall@5 from 71% to 89%
    with hybrid search and re-ranking, and cut cost per question by 45% with caching."
```

మీరు నిజంగా కొలిచిన numbers మాత్రమే వాడండి. ఎలా కొలిచారని అడుగుతారు.

---

## 16. A Four-Week Study Plan {#16-a-four-week-study-plan}

| వారం | దృష్టి | ప్రాక్టీస్ |
|---|---|---|
| **1** | Sections 1–5: పునాదులు | ఒక్కో విషయం రెండు నిమిషాల్లో గట్టిగా వివరించండి |
| **2** | Sections 6–12: applications | Evals తో చిన్న RAG app కట్టండి |
| **3** | Sections 13–14: design, debugging | రోజుకి ఒక system design, timer పెట్టుకుని |
| **4** | Mock interviews, మీ project కథ | మధ్యలో "ఎందుకు?" అని ఆపమని స్నేహితులని అడగండి |

**Coding కి కూడా సిద్ధపడండి.** చాలా interviews లో ఇలాంటి Python ప్రశ్నలు ఉంటాయి: backoff తో retry రాయడం, text ని chunk చేయడం, cosine similarity లెక్కించడం, response ని stream చేయడం, ఒక limit తో కొన్ని APIs ని ఒకేసారి పిలవడం. ఇవన్నీ Weeks 2, 6 లో ఉన్నాయి.

**తెలియనప్పుడు:** ఆ మాట చెప్పి, తర్వాత ఆలోచించి చెప్పండి. "I haven't used that, but I'd expect it to work like X, and I'd check Y" గట్టి జవాబు. తెలిసినట్టు నటించడం కాదు.

**మీరు వాళ్లని అడగాల్సిన మంచి ప్రశ్నలు:**

- How do you measure the quality of your AI features today?
- What was your last production AI failure, and what changed afterwards?
- How much of this role is experimenting, and how much is running systems?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| గుర్తుంచుకోండి | |
|---|---|
| **జవాబు తీరు** | అది ఏంటి, ఎందుకు ముఖ్యం, ఒక ఉదాహరణ, ఒక trade-off |
| **సింపుల్ గా మొదలు** | ముందు అతి సింపుల్ design. Evals అడిగితేనే చిక్కు పెంచండి |
| **కొలవండి** | దాదాపు ప్రతి మంచి జవాబులో "దాన్ని ఇలా check చేస్తాను…" ఉంటుంది |
| **కాపాడండి** | Permissions, limits, మనిషి అనుమతి |
| **నిజాయితీగా ఉండండి** | తెలియనిది, పనిచేయనిది చెప్పండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ప్రతి మాటనీ బట్టీ పట్టినవాళ్ల కోసం interviewers వెతకట్లేదు. సరైన ఎంపికలు చేసి, వాటిని సింపుల్ గా వివరించి, పనిచేశాయా అని చూసుకునేవాళ్లు కావాలి.**

దీంతో Week 18, మొత్తం course పూర్తయింది. Git, containers నుంచి మొదలై, AI systems ని design చేసి, evaluate చేసి, నడిపేదాకా చాలా దూరం వచ్చారు. ఒక capstone ఎంచుకోండి, పూర్తి చేయండి, అందరితో పంచుకోండి. All the best!
