---
title: "AI Governance & Compliance"
description: "AI ని బాధ్యతగా, చట్టం లోపల ఉంచుదాం: responsible AI, EU AI Act, GDPR, model cards, explainability, audits, policies."
weight: 113
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 12 మొదటి రెండు pages technical security గురించి: attacks, రక్షణలు, testing. ఈ వారం చివరి page ఒక పొర పైకి వెళ్తుంది, ఆ technical పని అంతటి మీద ఉండే **company rules, మంచి చెడు, చట్టం** దగ్గరికి.

తేడా ఇలా చూడండి:

| Security అడిగేది | Governance, compliance అడిగేది |
|---|---|
| "ఏదైనా తప్పు **జరగొచ్చా**?" | "అసలు దీన్ని, ఇలా **చేయొచ్చా**?" |
| ఈ system ని hack, మోసం, తప్పుగా వాడగలరా? | ఇది న్యాయమేనా? చట్టబద్ధమేనా? బాధ్యతగా ఉందా? జవాబు చెప్పాల్సింది ఎవరు? |

పూర్తిగా secure గా ఉన్న AI system కూడా పెద్ద failure కావొచ్చు. ఎవరూ hack చేయలేని, కానీ ఒక గుంపువాళ్లని ఇంకో గుంపు కంటే ఎక్కువ నిశ్శబ్దంగా తిరస్కరించే ఉద్యోగాల tool ఊహించుకోండి. లేదా బాగా కాపాడుకున్న, కానీ అనుమతి లేకుండా జనం సొంత data దాచే chatbot. ఇవి hack లాంటి failure కాదు, అయినా failures కిందే లెక్క.

సింపుల్ ఉదాహరణ: security అంటే car **తాళాలు, alarms**. Governance, compliance అంటే **driving license, traffic rules, insurance**. Road మీద safe గా నడపాలంటే రెండూ కావాలి.

---

## 1. Responsible AI {#1-responsible-ai}

**Responsible AI** అంటే technical గా పనిచేయడం, లాభం రావడం మాత్రమే కాకుండా, తాకే మనుషులకి safe గా, న్యాయంగా, మంచిగా ఉండే AI కట్టాలనే మొత్తం మాట ఇవ్వడం. ఈ page లోని మిగతావన్నీ కట్టిన **విలువలు** ఇవే అనుకోండి.

చాలా companies దీన్ని దాదాపు ఇవే సూత్రాలుగా విడదీస్తాయి:

| సూత్రం | అర్థం | సింపుల్ ఉదాహరణ |
|---|---|---|
| **Fairness** | ఏ గుంపు మనుషులకీ ఎప్పుడూ నష్టం చేయకపోవడం (Week 10 bias detection) | అదే అర్హత ఉన్నవాళ్లకి, ఆడ మగ తేడా లేకుండా loan model దాదాపు ఒకే శాతంలో ఒప్పుకుంటుంది |
| **Transparency** | AI ఎలా, ఎందుకు నిర్ణయించిందో జనం తగినంత అర్థం చేసుకోగలగడం | Loan కాదన్నవాళ్లకి ముఖ్యమైన కారణాలు చెప్తారు |
| **Accountability** | "తప్పైతే ఎవరు బాధ్యులు?" అనేదానికి స్పష్టమైన జవాబు | ప్రతి AI system కి పేరున్న ఓనర్ సంతకం చేస్తారు |
| **Safety** | తప్పుగా వాడటం నుంచి, పొరపాటున హాని చేయడం నుంచి రక్షణ | ఈ వారం ముందు రెండు pages లోనిదంతా |

నిజాయితీగా చెప్పాలంటే, company గోడ మీద మాటలుగా మిగిలిపోతే "responsible AI" ఖాళీగా, వినడానికి బాగుండే మాటే. ఈ page లోని మిగతా భాగం అందుకే: frameworks, చట్టాలు, model cards, audits, ఆ ఆలోచనని నిజమైన పనిగా మార్చే **పనికొచ్చే tools**.

---

## 2. AI Governance Frameworks {#2-ai-governance-frameworks}

Week 10 లో **AI governance** చూశారు: AI systems ని చూసుకోవడానికి company లోపలి పద్ధతి. **AI governance frameworks** అంటే ముందే రాసి publish చేసిన నమూనాలు. Company తన పద్ధతిని మొదటి నుంచి కనిపెట్టక్కర్లేకుండా వీటిని తీసుకోవచ్చు.

ఎక్కువగా చెప్పుకునే రెండు:

- **NIST AI Risk Management Framework (AI RMF).** US National Institute of Standards and Technology publish చేసింది. AI ప్రమాదాన్ని గుర్తించి, కొలిచి, చూసుకోవడానికి ఒక పద్ధతి ఇస్తుంది, నాలుగు పనుల చుట్టూ: **Govern, Map, Measure, Manage**. ఇది **ఇష్టమైతే పాటించే సలహా**, చట్టం కాదు.
- **ISO/IEC 42001.** **AI management systems** కి అంతర్జాతీయ standard, information security కి ISO 27001 లాంటిది. బయటి auditor చూసి companies కి **certificate** ఇవ్వగలరు.

రెండూ తెలిసిన విషయాలే చూస్తాయి (risk assessment, monitoring, స్పష్టమైన బాధ్యత), కానీ అందరూ గుర్తించే ఒకే రూపంలో.

సొంతది కట్టకుండా వీటినే ఎందుకు తీసుకోవాలి? **నమ్మకం, ఒకేలా ఉండటం.** "మాకు సొంత పద్ధతి ఉంది" అంటే బయటివాళ్లు సులువుగా అంచనా వేయలేరు. Customer కి, ప్రభుత్వానికి "మేం NIST AI RMF పాటిస్తాం", "మాకు ISO 42001 certificate ఉంది" అని చెప్పడం చాలా ఎక్కువ. బంగారం మీద hallmark లాంటిది.

---

## 3. AI Compliance {#3-ai-compliance}

**AI compliance** అంటే AI కి వర్తించే బయటి చట్టాలు, నిబంధనలు పాటించడం. Week 10 లో కొంచెం చూశారు. ఇక్కడ ఇంకా వివరంగా.

ముఖ్యంగా తెలియాల్సింది: ఈ రంగం **వేగంగా మారుతోంది**. ఇప్పుడు అతి ముఖ్యమైన చట్టం **EU AI Act**. ఇది **ప్రమాదం బట్టి** నడుస్తుంది, అంటే జరగగల హాని ఎంత ఎక్కువైతే rules అంత గట్టిగా:

| ప్రమాదం స్థాయి | ఉదాహరణలు | ఏం కావాలి? |
|---|---|---|
| **ఒప్పుకోలేనిది (నిషేధం)** | పౌరులకి social scoring, బలహీన స్థితిలో ఉన్నవాళ్లని వాడుకునే మోసపు పద్ధతులు | అస్సలు అనుమతి లేదు |
| **High risk** | ఉద్యోగాలు, చదువు, credit scoring, పోలీసు పని, వైద్య పరికరాల్లో AI | గట్టి నిబంధనలు: risk management, data quality, documentation, మనుషుల oversight, accuracy |
| **Limited risk** | Chatbots, AI తయారుచేసిన content | Transparency, ఉదా. మాట్లాడేది AI తో అని, content AI తయారుచేసిందని చెప్పడం |
| **Minimal risk** | Spam filters, video games లో AI | అదనపు నిబంధనలు తక్కువ, లేదా లేవు |

**తేదీలు మారాయి.** చాలా high-risk systems కి మొదటి గడువు August 2026. తర్వాత EU ఒక సవరణ చట్టం, **Digital Omnibus on AI** తెచ్చింది, అది **27 July 2026** న అమల్లోకి వచ్చింది. గడువులు ఇలా మారాయి:

- **2 December 2027**: విడిగా ఉండే high-risk systems (ఉద్యోగాలు, చదువు, credit scoring లో వాడేవి లాంటివి),
- **2 August 2028**: ముందే నిబంధనలు ఉన్న products (వైద్య పరికరాల్లాంటివి) లోపల కట్టిన high-risk AI.

ఇది **వాయిదా, రద్దు కాదు**. నిషేధించిన పద్ధతులు, general-purpose AI models కి rules, చాలా transparency బాధ్యతలు అలాగే ఉన్నాయి. ఈ తేదీలు ఇప్పటికే ఒకసారి మారాయి, కాబట్టి ఎప్పుడూ ఇప్పటి official తేదీలు చూడండి.

**జరిమానాలు పెద్దవి.** అతి ఘోరమైన తప్పులకి (నిషేధించిన పద్ధతులు వాడటం లాంటివి) **€35 million, లేదా company ప్రపంచవ్యాప్త సంవత్సర ఆదాయంలో 7%, ఏది ఎక్కువైతే అది** దాకా పడొచ్చు, మిగతావాటికి తక్కువ స్థాయిలు.

పెద్ద విషయం: AI compliance ఇక "ఇష్టమైతే", "తర్వాత చూద్దాం" పని కాదు. నిజంగా అమలయ్యే చట్టపరమైన అవసరం, ముఖ్యంగా పెద్ద నిర్ణయాలు ఉన్నచోట. Rules మారుతూ ఉంటాయి కాబట్టి, ఒకసారి నేర్చుకున్నదాని మీద ఆధారపడకుండా **ఇప్పటి official sources చూడండి**.

---

## 4. AI Ethics {#4-ai-ethics}

**AI ethics** అంటే AI కట్టడంలో, వాడటంలో మంచి చెడుల గురించి పెద్ద ప్రశ్నలు. Compliance కి దగ్గరిదే కానీ ఒకటి కాదు. ఒక పని **చట్టం ఒప్పుకున్నా తప్పు** కావొచ్చు, దానికి వ్యతిరేకంగా కూడా కావొచ్చు.

మళ్లీ మళ్లీ వచ్చే ప్రశ్నలు:

- **ఈ system ఎవరి విలువలు చూపిస్తోంది?** Models data నుంచి నేర్చుకుంటాయి, data లో కొందరి ఆలోచనలు, సంస్కృతులే ఉంటాయి. ఎవరి వైపు మొగ్గుతోంది, అది దాని పనికి సరిపోతుందా అని అడగండి. ఉదా. ఎక్కువగా ఒకే దేశం data తో train అయిన వైద్య సలహా bot, వేరే చోట patients కి సరిపోని సలహా ఇవ్వొచ్చు.
- **పని మారిపోయే మనుషుల సంగతి?** AI కొన్ని ఉద్యోగాలని తీసేయొచ్చు, మార్చొచ్చు. Companies ఒక్కరే దీన్ని తీర్చలేరు, కానీ గట్టిగా ఆలోచించాలి, ఉదా. పని automatic అయిపోయిన ఉద్యోగులకి కొత్త training ఇవ్వడం.
- **చెప్పడమా, ప్రభావితం చేయడమా?** జనం నమ్మకాలని, ఎంపికలని AI ఎంతవరకు మలచాలి, వాళ్లే ఆలోచించుకోవడానికి ఎంతవరకు సాయపడాలి? మంచి systems వివాదాల విషయాలని సమానంగా చూస్తాయి, ఒకవైపు లాగకుండా వేరు వేరు అభిప్రాయాలని న్యాయంగా చూపిస్తాయి.

Ethics కి చక్కని checklist లేదు, బాగా ఆలోచించే మనుషులు కూడా తరచుగా ఒప్పుకోరు. సరిగ్గా అందుకే companies ఈ మాటలకి **కావాలని చోటు ఇవ్వాలి**, ఉదా. కొత్త AI features కి ethics reviews, సులువుగా కొలవగల చట్టం, technical boxes మాత్రమే tick చేయకుండా.

---

## 5. Model Cards {#5-model-cards}

**Model card** అంటే AI model తో పాటు వచ్చే standard document. అది ఏంటి, ఎలా కట్టారు, ఎక్కడ తగ్గుతుంది అని చెప్తుంది. Biscuit packet వెనక ఉండే **nutrition label** లాంటిది: "తినే" ముందు లోపల ఏముందో చూడొచ్చు.

మంచి model card లో:

- **ఎందుకు వాడాలి?** దేనికి design చేసి, test చేశారు (దేనికి వాడ**కూడదు** కూడా).
- **Training data:** ఏ రకం data నుంచి నేర్చుకుంది, ముఖ్యంగా దేని మీద train చేయ**లేదు**.
- **Performance:** సంబంధం ఉన్న benchmarks, evaluations (Week 10) లో results, వీలైతే గుంపుల ప్రకారం విడదీసి, ఎక్కడ తక్కువగా ఉందో కనిపించేలా.
- **లోపాలు, biases:** ఎక్కడ బాగా చేయకపోవచ్చు, న్యాయంగా ఉండకపోవచ్చు.

చిన్న ఉదాహరణ:

```markdown
# Model Card: support-intent-classifier v3

**Intended use:** Route English customer-support emails into 12 categories.
**Not for:** Legal, medical, or non-English messages.
**Training data:** 180k anonymized support emails (2023–2025), English only.
**Performance:** 94% accuracy overall; 88% on emails under 20 words.
**Known limitations:** Struggles with sarcasm and with mixed-language emails.
**Owner:** ML Platform team · **Last reviewed:** 2026-11
```

ఎందుకు ముఖ్యం? పేరు చూసి model ఎంచుకోకుండా, teams **అన్నీ తెలుసుకుని నిర్ణయించొచ్చు**, తెలిసిన బలహీనతలకి production లో తగిలాక కాదు, ముందే plan చేయొచ్చు.

---

## 6. Data Privacy {#6-data-privacy}

Week 10 లో privacy ని technical వైపు నుంచి చూశారు: **PII** (personally identifiable information) పట్టుకుని తీసేయడం. ఇక్కడ privacy ని ఇంకా పెద్ద **governance** విషయంగా, సొంత data మొత్తం జీవితాన్ని చూద్దాం:

- **అసలు ఈ data తీసుకోవాలా?** (కావాల్సిందే తీసుకోండి. దీన్ని **data minimization** అంటారు.)
- **ఎంతకాలం ఉంచుకుంటాం?**
- **ఎవరు చూడొచ్చు?**
- **ఆ మనిషికి ఏ హక్కులు ఉన్నాయి?** ఉదా. తమ గురించి మీ దగ్గర ఏ data ఉందో చూడటం, delete చేయమని అడగడం.

AI తో ఇది కష్టమవుతుంది. మామూలు database లో ఒక మనిషి data కొన్ని rows లో ఉంటుంది, వెతికి delete చేయొచ్చు. కానీ model ని **train** చేయడానికి వాడిన data, model parameters లో కలిసిపోతుంది, పాలలో కలిసిన పంచదారలా. మళ్లీ సులువుగా బయటికి తీయలేరు. జనం privacy హక్కులకి, models పనిచేసే తీరుకి మధ్య ఈ ఇబ్బంది ఇంకా **తీరని technical, చట్టపరమైన సవాలు**. Training **ముందే** data ని శుభ్రం చేసి, ఎవరిదో తెలియకుండా చేయడానికి ఇది ఇంకో కారణం (ఈ వారం security page లో చూశాం).

---

## 7. GDPR for AI {#7-gdpr-for-ai}

**GDPR** (General Data Protection Regulation) EU లో ముఖ్యమైన data privacy చట్టం. ఇప్పటి పెద్ద language models కంటే ఏళ్ల ముందే వచ్చింది, కానీ AI కి పూర్తిగా వర్తిస్తుంది. EU లో ఉన్న మనుషుల సొంత data వాడే ఏ system కైనా వర్తిస్తుంది, **company ఎక్కడ ఉన్నా సరే**.

AI కి ముఖ్యమైన GDPR నిబంధనలు:

- **చట్టబద్ధమైన కారణం.** ఒకరి సొంత data వాడటానికి సరైన కారణం ఉండాలి, వాళ్ల అనుమతి, లేదా సరిగ్గా రాసి ఉంచిన legitimate interest లాంటివి. దానితో model train చేయడానికి కూడా.
- **Automatic నిర్ణయాల మీద హక్కులు.** కొన్ని సందర్భాల్లో, తమ మీద పెద్ద ప్రభావం చూపే నిర్ణయం **పూర్తిగా automatic** గా (loan ని automatic గా కాదనడం లాంటిది) తీసుకోకూడదనే హక్కు, దాని వెనక logic గురించి అర్థమయ్యే సమాచారం పొందే హక్కు జనానికి ఉంటుంది. దీన్ని తరచుగా "**right to explanation**" అంటారు, అది సరిగ్గా ఎంతవరకు వెళ్తుందో lawyers ఇంకా వాదించుకుంటున్నారు. తర్వాత వచ్చే explainable AI కి ఇది కలుస్తుంది.
- **Data Protection Impact Assessments (DPIAs).** ప్రమాదం ఎక్కువ ఉన్న కొన్ని రకాల data వాడకం ముందు తప్పనిసరిగా చేయాల్సిన అంచనా, privacy ప్రమాదాలు, వాటిని ఎలా తగ్గిస్తారో రాయడం.

GDPR, EU AI Act **కలిసి పనిచేసేలా** design చేశారు. సొంత data వాడే high-risk AI system కి GDPR DPIA, **దానితో పాటు** AI Act **fundamental rights impact assessment** (కొందరు deployers కి వర్తిస్తుంది) రెండూ కావాల్సి రావొచ్చు. అదే పని రెండుసార్లు చేయకుండా రెండిటినీ ఒకే review గా కలపమని companies కి చెప్తున్నారు.

---

## 8. Explainable AI (XAI) {#8-explainable-ai-xai}

**Explainable AI** అంటే AI system నిర్ణయాలని మనుషులకి అర్థమయ్యేలా చేయడం. ఇది తీర్చాలనుకునే నిజమైన సమస్య: చాలా శక్తివంతమైన AI systems **black box** లా ఉంటాయి. ఒక output ఎందుకు వచ్చిందో కట్టినవాళ్లు కూడా పూర్తిగా చెప్పలేరు.

ఎందుకు ముఖ్యం?

- **నమ్మకం:** అర్థమయ్యే systems మీద జనం ఎక్కువ ఆధారపడతారు.
- **Debug చేయడం:** తప్పు జవాబు సరిచేయాలంటే ఎందుకు వచ్చిందో తెలియాలి (Week 10 failure analysis).
- **చట్టం:** loans, ఉద్యోగాల లాంటి చోట్ల అర్థమయ్యే వివరణ చట్టం ప్రకారం జనం హక్కు కావొచ్చు (పైన GDPR చూడండి).

**సింపుల్ models** కి వివరణ సూటిగా ఉండొచ్చు: "ఆదాయంతో పోలిస్తే అప్పు ఎక్కువ, credit చరిత్ర చిన్నది, ముఖ్యంగా అందుకే loan కాదన్నారు." **పెద్ద language models** కి నిజమైన వివరణ ఇంకా తేలని research సమస్య.

నిజంగా teams రెండు పనికొచ్చే దారులు వాడతాయి:

1. **జవాబులో తన ఆలోచన వివరించమని model ని అడగడం** (Week 8 Agent Fundamentals లోని chain-of-thought).
2. Week 7 RAG pages లోని citation, grounding తో **sources చూపించడం**: "ఈ జవాబు Policy Doc 4, section 2 నుంచి."

రెండూ సాయపడతాయి, కానీ జాగ్రత్త: model రాసిన వివరణ, దాని లోపల నిజంగా జరిగినదానితో సరిపోతుందనే **guarantee లేదు**. పనికొచ్చే కిటికీ అది, పర్ఫెక్ట్ X-ray కాదు.

---

## 9. AI Auditing {#9-ai-auditing}

**AI auditing** అంటే AI system చెప్పినట్టే చేస్తోందా, వర్తించే rules పాటిస్తోందా అని పద్ధతిగా, **స్వతంత్రంగా** చూడటం. Evaluation, monitoring మీదే కడుతుంది, కానీ నిర్ధారించడం మీద దృష్టి పెట్టిన formal పద్ధతి.

అసలు మాట **స్వతంత్రంగా**. కట్టినవాళ్లు కాకుండా వేరేవాళ్లు, లోపల ఇంకో team గానీ, బయటి company గానీ చేస్తేనే audits ని ఎక్కువ నమ్ముతారు. తమ system చూసి గర్వపడే team కి కొన్ని కనిపించవు, మన పరీక్ష paper మనమే దిద్దుకున్నట్టు.

పూర్తి audit చూసేవి:

- నిజమైన **performance**, చెప్పినదానితో (ఉదా. model card లో) సరిపోతుందా?
- **అన్యాయమైన bias** కి (Week 10) ఆధారాలు ఉన్నాయా?
- ఈ వారం మొదటి రెండు pages లోని **security రక్షణలు** నిజంగా ఉన్నాయా?
- వర్తించే చట్టాలని **పాటిస్తోందా**?

Audits release ముందు ఒక్కసారి కాదు, **తరచుగా** జరగాలి. ఎవరూ ఏమీ మార్చకపోయినా AI systems కాలంతో జారిపోవచ్చు: users తీరు మారుతుంది, data మారుతుంది, providers models update చేస్తారు.

---

## 10. AI Risk Management {#10-ai-risk-management}

ఈ వారం మొదటి page లో **risk assessment** చూశాం: ప్రమాదాలు వెతికి, వరుస పెట్టడం. ఆ assessment సరిపోయే పెద్ద, ఆగని చక్రం **AI risk management**:

```text
   Identify ──► Mitigate ──► Monitor ──► Respond
      ▲                                    │
      └────────────────────────────────────┘
```

| దశ | ఏం జరుగుతుంది? | ఎక్కడ నేర్చుకున్నారు? |
|---|---|---|
| **Identify** | వర్తించే ప్రమాదాలు వెతకడం | Risk assessment (AI Security Fundamentals, ఈ వారం) |
| **Mitigate** | వాటిని తగ్గించే ఏర్పాట్లు చేయడం | Guardrails (Week 10), red teaming, రక్షణలు (ఈ వారం) |
| **Monitor** | ప్రమాదాలు కట్టడిలో ఉన్నాయా అని చూస్తూ ఉండటం | Observability (Week 10) |
| **Respond** | ప్రమాదం నిజమైన incident అయితే పని మొదలుపెట్టడం | AI incident response (Red Teaming page, ఈ వారం) |

అసలు విషయం: risk management **చక్రం, ఒక్కసారి పని కాదు**. Systems మారేకొద్దీ, కొత్త attacks వచ్చేకొద్దీ, చట్టాలు మారేకొద్దీ ప్రమాదాలు కూడా మారతాయి.

---

## 11. Enterprise AI Policies {#11-enterprise-ai-policies}

**Enterprise AI policies** అంటే AI ని ఎలా వాడాలో company పెట్టే స్పష్టమైన లోపలి rules. ఈ page లోని పెద్ద ఆలోచనలని ఉద్యోగులకి రోజువారీ rules గా మారుస్తాయి.

మామూలుగా ఉండే policies:

| Policy | దేని గురించి? | Rule ఉదాహరణ |
|---|---|---|
| **Acceptable use** | AI tools తో ఉద్యోగులు ఏం చేయొచ్చు | "Company ఒప్పుకోని బయటి AI tools లో customers రహస్య data paste చేయకండి." |
| **Data handling** | రహస్య data ని AI తో ఎలా వాడొచ్చు | "Customer data ని ఒప్పుకున్న regions లోని models కే పంపాలి." |
| **Approval, review** | కొత్త AI feature release ముందు ఏం దాటాలి | "ప్రమాదం ఎక్కువ ఉన్న AI features కి security, legal, ethics అనుమతి కావాలి." (Week 10 governance) |
| **Vendors, బయటివాళ్లు** | బయటి AI tools ఏ స్థాయి చేరాలి | "Vendors మా data తో train చేయకూడదు, security certificate ఉండాలి." (Supply chain, ఈ వారం) |

ఎందుకు రాయాలి? **అందరికీ ఒకేలా, స్పష్టమైన బాధ్యత.** ఏం చేయాలో అందరికీ తెలుస్తుంది. ప్రశ్నలు వస్తే, ఒక్కొక్కరూ ఊహించకుండా చూపించడానికి స్పష్టమైన rule ఉంటుంది.

---

## 12. AI Security Best Practices {#12-ai-security-best-practices}

Week 12 ముగించే ముందు, మూడు pages నుంచి వెంట తీసుకెళ్లాల్సిన ఆలోచనలు చిన్నగా:

- **Security ని మొదటి నుంచే కట్టండి**, చివర్లో కాదు (secure development lifecycle).
- **Defense in depth వాడండి:** input checks, output checks, guardrails, మనుషుల review పొరలుగా.
- **Model output ని గానీ, user input ని గానీ ఎప్పుడూ పూర్తిగా నమ్మకండి**, తెచ్చిన documents, tool results కూడా input అని గుర్తుంచుకోండి.
- **కనీస అధికారం ఇవ్వండి:** ప్రతి tool, agent కి least privilege.
- Release ముందు ఒక్కసారి కాదు, red teaming, automatic security tests తో **ఎప్పుడూ test చేయండి**.
- **Production లో గమనించండి** (Week 10). కొన్ని సమస్యలు release తర్వాతే కనిపిస్తాయి.
- అవసరం రాకముందే **incident response plan సిద్ధంగా ఉంచండి**.
- **Governance, compliance ని system లో భాగంగా చూడండి**, ఇష్టమైతే కలిపేదిలా కాదు. న్యాయం, transparency, చట్టం పాటించడం technical security అంత ముఖ్యం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ఒక్క line లో |
|---|---|
| **Responsible AI** | Fairness, transparency, accountability, safety అసలు విలువలుగా |
| **Governance frameworks** | NIST AI RMF, ISO 42001 లాంటి గుర్తింపు ఉన్న పద్ధతులు వాడండి |
| **Compliance** | చట్టం పాటించండి (EU AI Act, GDPR), తేదీలు చూడండి, అవి మారతాయి |
| **Ethics** | "ఇది చేయొచ్చా?" అనే కష్టమైన ప్రశ్నలకి చోటు ఇవ్వండి |
| **Model cards** | ప్రతి model కి nutrition label |
| **Data privacy** | తక్కువ తీసుకోండి, ఎక్కువ కాపాడండి, జనం హక్కులని గౌరవించండి |
| **Explainability** | నిర్ణయాలు అర్థమయ్యేలా చేయండి, దాని హద్దులు కూడా తెలుసుకోండి |
| **Auditing** | స్వతంత్రంగా, తరచుగా checks |
| **Risk management** | గుర్తించు → తగ్గించు → గమనించు → స్పందించు, మళ్లీ మళ్లీ |
| **Policies** | అందరికీ స్పష్టంగా రాసిన rules |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మంచి AI system అంటే పనిచేసేది మాత్రమే కాదు. Models మారినా, కొత్త ప్రమాదాలు వచ్చినా, rules మారినా, అది ఎప్పటికీ secure గా, బాధ్యతగా, చట్టం లోపల ఉండాలి.**

తర్వాత **Week 13** లో hardware స్థాయికి దిగుదాం: GPUs, production లో models ని సమర్థంగా ఎలా serve చేస్తారు, distributed infrastructure తో చాలా machines మీద AI ని ఎలా నడపాలి.
