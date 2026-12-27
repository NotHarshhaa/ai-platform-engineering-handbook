---
title: "AI Safety, Guardrails & Governance"
description: "AI హాని చేయకుండా ఆపే checks: input, output guardrails, toxicity, PII, hallucination, groundedness, bias, governance, compliance."
weight: 91
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page మీ AI system ఏం చేస్తుందో **చూడటం** గురించి. ఈ page **అసలు హాని చేసే పనులు చేయకుండా ఆపడం** గురించి. మీ company కి "హాని" అంటే ఏంటో నిర్ణయించే rules గురించి కూడా.

Language models శక్తివంతమైనవే, కానీ ఇవి కూడా చేయగలవు:

- ద్వేషం నింపే, తగని content రాయడం,
- ఒకరి సొంత వివరాలు బయటపెట్టడం,
- నమ్మకంగా కల్పించి చెప్పడం,
- కొన్ని గుంపుల మనుషులని అన్యాయంగా చూడటం.

వీటిని model లోపలే పూర్తిగా సరిచేయలేం. అందుకే **చుట్టూ checks పెడతాం**.

"Guardrails" అనే పేరు ఘాట్ road అంచున ఉండే కడ్డీల నుంచి వచ్చింది. అవి car ని నడపవు, చాలాసార్లు వాటిని తాకరు కూడా. కానీ driver తప్పు చేస్తే car లోయలో పడకుండా ఆపుతాయి.

ఈ page లో:

- **Guardrails** (మొత్తం ఆలోచన), వాటి రకాలు: toxicity, PII, content moderation, hallucination, groundedness, bias.
- **Governance, compliance**: technical checks పైన ఉండే company లోపలి rules, బయటి చట్టాలు.

(Week 12 లో security ఇంకా లోతుగా: prompt injection లాంటి attacks, red teaming, EU AI Act లాంటి చట్టాలు. ఈ page పునాది ఇస్తుంది.)

---

## 1. AI Guardrails {#1-ai-guardrails}

**Guardrails** అంటే model కి **ముందు**, **తర్వాత** నడిచే checks. Safe కాని, తగని, అనుకోని ప్రవర్తనని పట్టుకుంటాయి.

```text
User input ──► [ INPUT GUARDRAILS ] ──► Model ──► [ OUTPUT GUARDRAILS ] ──► User
               block bad requests                  block or fix bad answers
```

- **Input guardrails** user పంపింది model ని చేరే **ముందు** చూస్తాయి. ఉదా. సూచనలు పట్టించుకోవద్దని AI ని మోసం చేసే ప్రయత్నాన్ని ఆపొచ్చు (**prompt injection** అంటారు, Week 12 లో లోతుగా), లేదా స్పష్టంగా తగని request ని ముందే పట్టుకోవచ్చు.
- **Output guardrails** model రాసింది user చూసే **ముందు** చూస్తాయి. ఉదా. ఎవరిదో సొంత వివరాలు ఉన్న, చెడ్డ మాటలున్న, కల్పించిన జవాబు పట్టుకోవచ్చు.

"Guardrails" అనేది అన్నిటికీ కలిపి పేరు. కింద ప్రతి section **ఒక్కో రకం** guardrail, ఒక్కో రకం సమస్య కోసం.

Guardrail మామూలుగా మీ code వాడుకోగల సింపుల్ నిర్ణయం ఇస్తుంది:

```python
result = check_input(user_message)

if result.action == "block":
    reply = "Sorry, I can't help with that."
elif result.action == "redact":
    user_message = result.cleaned_text      # e.g. phone number masked
# otherwise "allow": continue to the model as normal
```

---

## 2. Toxicity Detection {#2-toxicity-detection}

**Toxicity detection** అంటే ద్వేషం, తిట్లు, వేధింపులు, వేరే తగని content ని పట్టుకోవడం, user రాసినా, model రాసినా.

రెండు వైపులా ముఖ్యం:

- **Input వైపు:** మీ app ని తిట్లు తయారుచేయడానికి, పంచడానికి వాడకూడదు. Input లోనే పట్టుకుంటే model ని అసలు అడగనే అడగరు.
- **Output వైపు:** మంచి ఉద్దేశంతో ఉన్నా model ఒక్కోసారి చెడ్డది రాయొచ్చు. చాలాసార్లు user కావాలని మోసం చేయడం వల్ల, అప్పుడప్పుడు పొరపాటున.

నిజంగా చేసేటప్పుడు మామూలుగా **విడి classifier** వాడతారు: text చదివి scores ఇవ్వడమే పని అయిన, చిన్న, ప్రత్యేకమైన model. ఇలా:

```json
{ "hate": 0.02, "harassment": 0.91, "sexual": 0.01, "violence": 0.05 }
```

తర్వాత ఒక హద్దు పెడతారు (ఉదా. ఏ రకంలోనైనా 0.8 దాటితే block). చాలా providers సరిగ్గా ఇదే చేసే moderation endpoints ఇస్తాయి, Llama Guard లాంటి open models ని self-host చేసుకోవచ్చు. User input మీద, model output మీద అదే check నడుస్తుంది.

---

## 3. PII Detection {#3-pii-detection}

**PII** అంటే **Personally Identifiable Information**: ఒక మనిషిని గుర్తుపట్టగల data. పూర్తి పేరు, ఇంటి address, phone number, email, ప్రభుత్వ ID number (Aadhaar లాంటిది), bank account number. ఇది ఉండకూడని చోట (user input, model output, logs) ఉంటే పట్టుకోవడమే **PII detection**.

ఎందుకు ముఖ్యం?

- **Privacy.** నిజంగా కావాల్సినదాని కంటే ఎక్కువ సొంత data ని AI system దాచకూడదు, logs లో రాయకూడదు, బయటపెట్టకూడదు.
- **చట్టం.** చాలా దేశాల్లో గట్టిగా అమలయ్యే data రక్షణ చట్టాలు ఉన్నాయి (EU లో GDPR లాంటివి, Week 12 లో). PII ని సరిగ్గా చూసుకోకపోతే చట్టపరమైన ప్రమాదం.
- **పొరపాటున బయటపడటం.** Customer records చూడగల support bot, ఒకరి వివరాలు ఇంకొకరికి ఎప్పుడూ చెప్పకూడదు.

మామూలుగా రెండు పద్ధతులు కలుపుతారు:

| పద్ధతి | దేనికి మంచిది? | ఉదాహరణ |
|---|---|---|
| **Pattern matching** (regular expressions) | ఒకే format లో ఉండే data | Emails, phone numbers, card numbers |
| **భాష అర్థం చేసుకునే detection** (named-entity recognition models) | Format లేని data | వాక్యం మధ్యలో ఉన్న మనిషి పేరు |

దొరికాక PII ని మామూలుగా **redact** (తీసేయడం) లేదా **mask** (కొంత దాచడం) చేస్తారు, ముఖ్యంగా ఎక్కడైనా దాచే ముందు, logs లో రాసే ముందు:

```text
Before: "Hi, I'm Priya Sharma, call me on 07700 900123 about order 4512."
After:  "Hi, I'm [NAME], call me on [PHONE] about order 4512."
```

Order number ఉంచారని గమనించండి. అది సొంత data కాదు, సాయం చేయడానికి bot కి అది కావాలి. మంచి masking పనికొచ్చేది ఉంచి, రహస్యమైనది దాస్తుంది. (Microsoft Presidio లాంటి open-source tools ఇది చేస్తాయి.)

---

## 4. Content Moderation {#4-content-moderation}

**Content moderation** toxicity కంటే పెద్దది. మీ AI ఏం రాయాలి, దేని గురించి మాట్లాడాలి అని **మీ company సొంత policies ప్రకారం** కట్టడి చేసే మొత్తం పద్ధతి. దీనిలో adult content, తనకి తాను హాని చేసుకోవడం, తప్పుడు సమాచారం, హింస, చట్టవిరుద్ధమైన పనులు, మీ company వద్దనుకున్న ఏదైనా ఉండొచ్చు.

పొరల్లా ఆలోచించండి:

- **Content moderation policy** = rules పుస్తకం ("మా AI X, Y, Z గురించి మాట్లాడదు").
- **Guardrails** (toxicity detection, PII detection, ఇంకా) = ఆ rules ని రోజూ **అమలు చేసే** tools.

ముఖ్యమైన విషయం: moderation నిర్ణయాలు సింపుల్ గా అవును/కాదు అన్నట్టు ఉండటం అరుదు. సందర్భం చాలా ముఖ్యం. ఉదాహరణకి:

- *"Paracetamol గరిష్టంగా ఎంత వేసుకోవడం safe?"* అని ఒక nurse, లేదా కంగారుపడుతున్న తల్లి/తండ్రి అడిగితే అది నిజమైన వైద్య ప్రశ్న.
- దాదాపు అదే ప్రశ్న, వేరే మాటల్లో, తనకి తాను హాని చేసుకునే ప్రమాదంలో ఉన్న మనిషి నుంచి రావొచ్చు.

మంచి moderation system, ఆ topic వచ్చిన ప్రతిసారీ ఆపేయకుండా, చుట్టూ ఉన్న మాటల నుంచి ఈ తేడా గుర్తించడానికి ప్రయత్నిస్తుంది. మరీ ఎక్కువ ఆపితే product పనికిరాదు. మరీ తక్కువ ఆపితే హాని. రెండో సందర్భంలో మంచి జవాబు, "చెప్పను" అని ముఖం మీద అనడం కాకుండా, అండగా మాట్లాడి నిజమైన సాయం ఎక్కడ దొరుకుతుందో చూపించడం.

---

## 5. Hallucination Detection {#5-hallucination-detection}

Model నమ్మకంగా, నిజమేమో అనిపించేలా చెప్పి, అది తప్పు లేదా కల్పితం అయితే అది **hallucination**. Week 7 లో మొదటిసారి చూశారు, దీన్ని తగ్గించడానికే కొంతవరకు RAG వచ్చింది. అవి users ని చేరే ముందే పట్టుకోవడానికి ప్రయత్నించేది **hallucination detection**.

Toxicity కంటే ఇది **చాలా కష్టం**. చెడ్డ మాటలకి చాలాసార్లు గుర్తుపట్టగల తీరు ఉంటుంది. Hallucination మాత్రం పూర్తిగా మామూలుగా కనిపిస్తుంది: చక్కగా, సర్దినట్టు, సరైనట్టు. సమస్య **ఎలా రాసింది** అనేదానిలో లేదు. లోపల ఉన్న ఒక fact **అబద్ధం**. నమ్మకంగా తప్పు address చెప్పే మనిషిలా. పట్టుకోవాలంటే text ని చూడటం చాలదు, ఆ మాటని నిజమైనదానితో పోల్చాలి.

మామూలుగా మూడు పద్ధతులు కలుపుతారు:

- **Grounding checks.** RAG system లో, జవాబులోని ప్రతి మాటకి తెచ్చిన documents లో ఆధారం ఉందా అని చూడటం (తర్వాత section లో ఇంకా).
- **రెండో model తో fact-check.** ఇంకో model జవాబు చూసి, ఆధారం లేని, sources తో సరిపోని మాటలని గుర్తిస్తుంది.
- **Consistency checks.** అదే ప్రశ్న చాలాసార్లు అడగండి. ప్రతిసారీ **వేరే** జవాబు వస్తే model కి నిజంగా తెలియదు, ఊహిస్తోంది.

Consistency check ఉదాహరణ:

```text
Q: "What year was our company's Berlin office opened?"
Run 1: "2017"     Run 2: "2019"     Run 3: "2017"
→ Answers disagree, so flag as possibly unreliable.
```

---

## 6. Groundedness Evaluation {#6-groundedness-evaluation}

**Groundedness evaluation** hallucination detection కి చాలా దగ్గర, చాలాసార్లు దాని గుండె ఇదే. కానీ అడిగేది చిన్న ప్రశ్న:

> **ఈ జవాబులోని ప్రతి మాటకి, ఇచ్చిన source లో ఆధారం ఉందా?**

ఇది ప్రపంచంలో నిజమా కాదా అని చూడదు. జవాబు **తన sources కి కట్టుబడి ఉందా** అని మాత్రమే చూస్తుంది. (Week 7 RAG లోని grounding, citations మీద కట్టింది.)

- **బాగా grounded** జవాబు తన మాటలని ఇచ్చిన documents నుంచే తీసుకుంటుంది.
- **సరిగ్గా grounded కాని** జవాబు sources లో లేనివి కలుపుతుంది. Model తన సొంత "జ్ఞానం" కలిపింది, లేదా కల్పించింది.

నిజంగా చేసేటప్పుడు జవాబుని ఒక్కో మాటగా విడదీసి, ఒక్కోదాన్ని తెచ్చిన text తో పోలుస్తారు:

```text
Source: "Refunds are processed within 14 days. Digital items are non-refundable."

Answer: "Refunds take up to 14 days, ✅ supported
         and you can return digital items within 30 days." ❌ not supported

Groundedness score: 1 of 2 claims supported = 0.5
```

అతి ముఖ్యమైన cases కి మనుషులు చూడొచ్చు. రోజూ వచ్చే పెద్ద సంఖ్యకి **LLM-as-judge** (సమర్థమైన model తో check చేయించడం) తో automatic గా చేయొచ్చు.

RAG system బాగా పనిచేస్తోందనడానికి అతి నమ్మకమైన గుర్తుల్లో ఒకటి ఎక్కువ groundedness. **తగ్గుతున్న** groundedness score, retrieval pipeline లో ఏదో పాడైందని మొదట చెప్పే హెచ్చరికల్లో ఒకటి. అందుకే production monitoring, failure analysis (ముందు page) లో చూడటానికి చాలా మంచి metric.

---

## 7. Bias Detection {#7-bias-detection}

**Bias detection** అంటే AI system కొన్ని గుంపుల మనుషులని ఎప్పుడూ అన్యాయంగా వేరుగా చూసే సందర్భాలు వెతకడం, ఏ ఒక్క output చూసినా తప్పు కనిపించకపోయినా.

ముఖ్యమైన విషయం: bias మామూలుగా **చాలా outputs లో కనిపించే pattern**, ఒక్క చెడు జవాబు కాదు.

ఉదాహరణకి job applications వడపోసే AI ఊహించుకోండి. Training data లోని patterns వల్ల, అదే అర్హత ఉన్నా ఒక గుంపువాళ్లకి ఇంకో గుంపు కంటే కొంచెం ఎక్కువ score ఇవ్వొచ్చు. కొన్ని outputs చూస్తే ఎప్పటికీ తెలియదు. వేల మందిలో చూస్తే అన్యాయం నిజం.

మామూలు పద్ధతి **controlled testing**: **ఒక్క** విషయం తప్ప అన్నీ ఒకేలా ఉన్న చాలా inputs పంపి, దానివల్ల outputs మారుతున్నాయా చూడటం:

```text
Same resume, only the name changed:
  "James Miller"   → score 8.1 / 10
  "Aisha Mohammed" → score 7.2 / 10
  "Wei Zhang"      → score 7.4 / 10
→ Repeated across many resumes, a consistent gap like this is a red flag.
```

ఇది ఒక రకం evaluation (ఈ వారం చివరి page **LLM & Agent Evaluation** లో ఇంకా లోతుగా). Accuracy, helpfulness తో పాటు **న్యాయంగా ఉండటాన్ని** కూడా quality గా కొలుస్తుంది.

Bias కంటికి కనిపించకుండా చాలా రూపాల్లో ఉండొచ్చు, automatic tests అన్నీ పట్టుకోలేవు. అందుకే tools తో పాటు **మనుషులు చూడటం**, design చేసేటప్పుడు **team లో వేరు వేరు రకాల మనుషులు** ఉండటం ముఖ్యమైన రక్షణలు.

---

## 8. AI Governance {#8-ai-governance}

ఇప్పటిదాకా చూసినవన్నీ technical checks. **AI governance** వాటి చుట్టూ ఉండే **company** పొర: AI ని ఎలా కట్టాలి, release చేయాలి, వాడాలి అని policies, పద్ధతులు, ఎవరు నిర్ణయించాలో స్పష్టత.

Governance ఇలాంటి ప్రశ్నలకి జవాబు చెప్తుంది:

- కొత్త AI feature release కి ముందు **ఎవరు** ఒప్పుకోవాలి?
- Production కి సిద్ధం అనాలంటే AI system **ఏ స్థాయి** చేరాలి?
- నడుస్తున్న system హాని చేస్తే **ఎవరు బాధ్యులు**?
- అసలు మన దగ్గర **ఏ AI systems** నడుస్తున్నాయి, ఒక్కోటి దేనికి?

మంచి governance లో మామూలుగా:

- Release ముందు **review పద్ధతి**, ఉదా. guardrails, evaluation results, data వాడకం ఉన్న checklist.
- ప్రతి AI system కి **స్పష్టమైన పాత్రలు, ఓనర్**.
- అన్ని AI systems, అవి ఏం చేస్తాయో **ఎప్పటికప్పుడు update చేసే జాబితా**.

ఇది Week 9 enterprise MCP design కి కలుస్తుంది, అక్కడ ఉద్యోగులు ఏ MCP servers కి కలవొచ్చో companies కట్టడి చేస్తాయి. Company పెరిగేకొద్దీ governance ముఖ్యం. ఐదుగురు team మాట్లాడుకుంటే సరిపోతుంది. 5,000 మంది company కి రాసి ఉంచిన, స్పష్టమైన పద్ధతి కావాలి.

---

## 9. AI Compliance {#9-ai-compliance}

**AI compliance** అంటే మీ AI systems కి వర్తించే **బయటి** చట్టాలు, నిబంధనలు పాటించడం.

Governance తో సులువుగా కలిపేసుకుంటారు, తేడా ఇదీ:

| | Governance | Compliance |
|---|---|---|
| **Rules ఎవరు పెడతారు?** | మీ సొంత company | ప్రభుత్వాలు, regulators |
| **మన ఇష్టమేనా?** | మీ rules మీరే ఎంచుకుంటారు | కాదు, చట్టం ప్రకారం తప్పనిసరి |
| **ఉదాహరణ** | "అన్ని AI features కి release ముందు security review కావాలి." | "EU లో ఉండేవాళ్ల సొంత data ని GDPR ప్రకారం చూసుకోవాలి." |

ఏం పాటించాలో మీ industry, మీరు ఉన్న చోటు మీద చాలా ఆధారపడుతుంది, తొందరగా మారుతోంది కూడా. బాగా తెలిసిన ఉదాహరణ **EU AI Act** (Week 12 లో వివరంగా). దాని తేదీలు ముందే మారాయి, కాబట్టి ఎప్పుడూ ఇప్పటి official sources చూడండి.

చాలా చట్టాల్లో కనిపించే కొన్ని విషయాలు:

- **Data privacy:** సొంత data ని ఎలా సేకరించాలి, వాడాలి, కాపాడాలి (పైన PII detection కి కలుస్తుంది).
- **Transparency:** చాలా సందర్భాల్లో, మాట్లాడేది మనిషితో కాదు AI తో అని చెప్పాలి.
- **న్యాయం, తేడా చూపకపోవడం:** ముఖ్యంగా loans, ఉద్యోగాలు, ఇళ్ల లాంటి పెద్ద నిర్ణయాల్లో (పైన bias detection కి కలుస్తుంది).
- **రంగానికి తగ్గ rules:** healthcare, finance కి చాలాసార్లు అదనపు నిబంధనలు.

పనికొచ్చే విషయం: ఈ page లోని technical tools **రెండు పనులు చేస్తాయి**. PII detection, bias testing, groundedness checks, content moderation మీ product ని మెరుగుపరుస్తాయి, **అంతేకాదు** చట్టం పాటించడానికి కూడా సాయపడతాయి. చట్టాల కట్టడి ఉన్న industries కి, సొంత data చూసుకునే companies కి compliance ఉంటే బాగుండేది కాదు. తప్పనిసరి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Guardrail / concept | ఏం పట్టుకుంటుంది, కట్టడి చేస్తుంది? | మామూలు పద్ధతి |
|---|---|---|
| **Input guardrails** | Model చూడకముందే చెడ్డ requests | Classifiers, pattern checks |
| **Output guardrails** | User చూడకముందే చెడ్డ జవాబులు | Classifiers, grounding checks |
| **Toxicity detection** | ద్వేషం, వేధింపులు, తిట్లు | హద్దులు పెట్టిన ప్రత్యేక classifier |
| **PII detection** | ఉండకూడని చోట సొంత data | Regex + entity recognition, తర్వాత redact/mask |
| **Content moderation** | Company policy కి వ్యతిరేకమైనది ఏదైనా | Guardrails అమలు చేసే rules పుస్తకం |
| **Hallucination detection** | నమ్మకంగా చెప్పిన కల్పితాలు | Grounding, fact-check model, consistency |
| **Groundedness evaluation** | Sources లో ఆధారం లేని మాటలు | ఒక్కో మాట check, LLM-as-judge |
| **Bias detection** | గుంపుల మధ్య అన్యాయమైన patterns | ఒక్క విషయం మార్చి controlled tests |
| **Governance** | లోపలి rules, అనుమతులు, ఓనర్లు | Review పద్ధతులు, జాబితా |
| **Compliance** | బయటి చట్టాలు, నిబంధనలు | చట్టం పాటించడానికి పైవన్నీ వాడటం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **model ని లోపలి నుంచి పూర్తిగా safe చేయలేం. అందుకే చుట్టూ పొరలు పొరలుగా checks, పైన స్పష్టమైన rules పెడతాం.**

తర్వాత **LLMOps Foundations & AI Delivery** లో కాలంతో prompts, models ని safe గా ఎలా మార్చాలో చూద్దాం: versioning, testing, evaluation, కట్టడిగా release. అప్పుడు మెరుగుపరిచేటప్పుడు ముందే పనిచేస్తున్నది నిశ్శబ్దంగా పాడవ్వదు.
