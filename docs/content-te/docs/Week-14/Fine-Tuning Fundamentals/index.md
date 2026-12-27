---
title: "Fine-Tuning Fundamentals"
description: "Model నే మార్చడం నేర్చుకుందాం: transfer learning, instruction tuning, dataset సిద్ధం చేయడం, hyperparameters, checkpoints, evaluation."
weight: 131
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ course లో ఎక్కువ భాగం language model ని **మారని వస్తువులా** చూశాం. API తో connect అవుతారు, తెలివిగా prompt రాస్తారు, చుట్టూ tools, RAG systems కడతారు, కానీ model ని మాత్రం ఎప్పుడూ మార్చరు.

**Fine-tuning** వేరు. ఇక్కడ model నే నిజంగా మారుస్తారు. దాని లోపల నేర్చుకున్న numbers ని సర్దుతారు, అప్పుడు ప్రతి prompt లో మళ్లీ చెప్పక్కర్లేకుండా, తర్వాత ప్రతి సంభాషణలో కొత్తగా ప్రవర్తిస్తుంది.

Prompting కి, fine-tuning కి తేడా ఇలా చూడండి:

- **Prompting** అంటే ప్రతి పని ముందు ఒకరికి వివరంగా సూచనలు ఇవ్వడం. పనిచేస్తుంది, కానీ ప్రతిసారీ మళ్లీ చెప్పాలి.
- **Fine-tuning** అంటే వాళ్లకి కొంతకాలం training ఇవ్వడం. ఆ కొత్త అలవాటు వాళ్ల పనిలో సహజంగా కలిసిపోతుంది, గుర్తు చేయక్కర్లేదు.

ఈ వారంలో నాలుగు pages:

1. **Fine-tuning fundamentals** (ఈ page): fine-tuning అంటే ఏంటి, మొత్తం ఎలా చేస్తారు.
2. **Parameter-efficient fine-tuning (PEFT):** fine-tuning ని అందుబాటు ధరకి తెచ్చే LoRA లాంటి పద్ధతులు.
3. **Human feedback & alignment:** జనం నిజంగా కోరుకునేలా ప్రవర్తించడం model కి నేర్పడం.
4. **RAG vs fine-tuning & knowledge distillation:** ఏది ఎప్పుడు వాడాలి, పెద్ద model తెలివిని చిన్న model కి ఎలా నేర్పాలి.

---

## 1. Transfer Learning {#1-transfer-learning}

> **ఒక్క మాటలో:** సున్నా నుంచి మొదలుపెట్టకండి. ఇప్పటికే చాలా తెలిసిన model ని తీసుకుని, ఇంకొంచెం నేర్పండి.

Fine-tuning అసలు వీలయ్యేలా చేసే ఆలోచన **transfer learning**, అందుకే ముందు దీన్ని చూద్దాం. ప్రతి కొత్త పనికి మొదటి నుంచి కొత్త model ని train చేయకుండా, **ఇప్పటికే చాలా నేర్చుకున్న model తో మొదలుపెట్టి**, ఆ తెలివిని మీ కొత్త పనికి మలుచుకుంటారు.

కారణం సులువుగా అర్థమవుతుంది. పెద్ద language model మొదట train అయినప్పుడు కొన్ని ప్రశ్నలకి జవాబులు మాత్రమే నేర్చుకోదు. దారిలో ఎక్కడైనా పనికొచ్చే బోలెడు విషయాలు నేర్చుకుంటుంది: grammar, భాష ఎలా పనిచేస్తాయి, ప్రపంచం గురించి మామూలు విషయాలు, సమస్యని ఎలా ఆలోచించాలి, సూచనలు ఎలా పాటించాలి. Model నేరుగా train అవ్వని పనులకి కూడా ఇది చాలా వరకు పనికొస్తుంది. Transfer learning అంటే ఆ తెలివిని పారేసి సున్నా నుంచి మొదలుపెట్టకుండా, **దాని మీదే కట్టడం**.

అనుభవం ఉన్న accountant ని మీ company లోకి తీసుకున్నారనుకోండి. కూడికలు, accounting మొదటి నుంచి నేర్పరు, అవన్నీ వాళ్లకి వచ్చు. **మీ** company systems, పద్ధతులు మాత్రమే నేర్పుతారు. అదే transfer learning.

ఇది చాలా ముఖ్యం, ఎందుకంటే పెద్ద language model ని మొదటి నుంచి train చేయడం చాలా చాలా ఖరీదు. వేల GPUs వారాలు, నెలలు నడవాలి (Week 13 infrastructure), దానికి తోడు trillions మాటల text కావాలి. Fine-tuning అంటే language models కి transfer learning వాడటమే. ఇప్పటికే train అయిన model ని తీసుకుని, దానిలో అతి కొంచెం data, computing తోనే ఇంకా మలుస్తుంది.

---

## 2. Fine-Tuning Fundamentals {#2-fine-tuning-fundamentals}

> **ఒక్క మాటలో:** Fine-tuning అంటే మీ సొంత examples తో model training ని కొనసాగించడం. దాని ప్రవర్తన మారుతుంది.

ఇప్పుడు కొంచెం స్పష్టంగా. **Fine-tuning** అంటే ఇప్పటికే train అయిన language model ని తీసుకుని, దాని ప్రవర్తనని ఒక వైపు నడిపించడానికి ఎంచుకున్న చిన్న, ఒకే దృష్టి ఉన్న dataset మీద **training ని కొనసాగించడం**.

లోపల నిజంగా జరిగేది ఇది. Model "తెలివి", "ప్రవర్తన" అంతా లెక్కలేనన్ని numbers లో ఉంటుంది, వాటిని **parameters** లేదా **weights** అంటారు. 7-billion-parameter model లో 7 billion numbers. మొదటి training లో, బోలెడంత text వాడి, model text ని బాగా ఊహించేదాకా ఈ numbers ని మళ్లీ మళ్లీ సర్దుతారు. Fine-tuning అలా సర్దిన numbers తోనే మొదలై, మీ dataset వాడి **వాటిని ఇంకొంచెం కదుపుతుంది**. ఇప్పటికే ఉన్న విశాలమైన తెలివి అలాగే ఉండి, ప్రవర్తన మీరు కోరుకున్న వైపు జరుగుతుంది. Tune అయిన వీణని కచేరీ ముందు ఇంకొంచెం సరిచేసినట్టు, కొత్త వీణ చేయడం కాదు.

మంచి prompts గురించి ఇంత మాట్లాడుకున్నాం కదా, fine-tune ఎందుకు? కొన్ని మంచి కారణాలు:

- **ఎప్పుడూ ఒకే style, tone.** ఉదా. ప్రతిసారీ మీ brand గొంతుతో జవాబు. దీన్ని prompt కంటే fine-tuning నమ్మకంగా చేయగలదు, ముఖ్యంగా పొడవైన సంభాషణల్లో.
- **ఎప్పుడూ ఒకే output format.** ఉదా. ప్రతి prompt లో format సూచనలు మళ్లీ రాయకుండా, ఎప్పుడూ ఒకే JSON ఆకారం.
- **ఒక చిన్న పనిలో మెరుగైన ఫలితం.** ఉదా. support tickets ని మీ company 40 categories లోకి విడదీయడం. ఇలాంటి ప్రత్యేక పనిలో, అన్ని పనులకీ పనికొచ్చే అసలు model కంటే fine-tuning గమనించేంత మెరుగు చేయగలదు.
- **చిన్న prompts, తరచుగా చిన్న model కూడా.** ప్రవర్తన లోపలే ఉంటే ప్రతి request లో పొడవైన సూచనలు అక్కర్లేదు. చిన్న fine-tuned model కొన్నిసార్లు మీ పనిలో చాలా పెద్ద మామూలు model తో సమానంగా చేయగలదు. ఖర్చు, సమయం మిగులుతాయి.

Fine-tuning బాగా చేయ**లేని** ముఖ్యమైన పని ఒకటి: model కి **కొత్త facts** నమ్మకంగా నేర్పడం, ముఖ్యంగా తరచుగా మారేవి. దానికి మామూలుగా RAG (Week 7) మంచి tool. కింద domain adaptation లో ఇంకా చూద్దాం.

---

## 3. Instruction Tuning {#3-instruction-tuning}

> **ఒక్క మాటలో:** "తర్వాత word ఊహించడం" మాత్రమే వచ్చిన model కి, చెప్పిన పని చేయడం instruction tuning నేర్పుతుంది.

**Instruction tuning** fine-tuning లో ఒక ప్రత్యేక రకం. మామూలు language models ని ఈరోజు వాడే, సాయం చేసే, మాట్లాడే assistants గా మార్చింది ఇదే.

తేడా ఇది. Model మొదటి training దశని **pretraining** అంటారు. Internet, వేరే చోట్ల నుంచి వచ్చిన బోలెడంత text మీద **తర్వాత మాట ఊహించడం** ఎక్కువగా నేర్పుతుంది. ఇంతవరకే train అయిన model (తరచుగా **base model** అంటారు) సాఫీగా, నిజంలా వినిపించే text బాగా రాస్తుంది. కానీ **సాయం చేయడం**, **సూచనలు పాటించడం**, assistant లా ప్రవర్తించడం దానికి నేర్పలేదు.

ఆ లోటుని instruction tuning తీరుస్తుంది. చాలా examples మీద model ని ఇంకా train చేస్తారు. ఒక్కో దానిలో ఒక సూచన గానీ, ప్రశ్న గానీ, దానికి మంచి, సాయపడే జవాబు జతగా ఉంటాయి.

ఫలితం చాలా పెద్దది. Base model ని "Explain photosynthesis" అని అడిగితే ఇలా చెప్పొచ్చు:

> Explain cellular respiration. Explain the water cycle. Explain the nitrogen cycle.

ఎందుకంటే internet లో అలాంటి line తర్వాత తరచుగా అలాంటివే ఇంకొన్ని ఉంటాయి, homework ప్రశ్నల జాబితా లాగా. Instruction-tuned model కి "Explain photosynthesis" అంటే **అడుగుతున్నారు** అని అర్థమై, నిజంగా photosynthesis ని వివరిస్తుంది.

Text ఊహించేదాని నుంచి సాయం చేసే assistant గా ఈ మార్పు ఎక్కువగా instruction tuning నుంచే వస్తుంది, దానికి ఈ వారం మూడో page లోని alignment పద్ధతులు తోడవుతాయి.

---

## 4. Domain Adaptation {#4-domain-adaptation}

> **ఒక్క మాటలో:** Law, medicine లాంటి ఒక రంగం model కి బాగా అలవాటయ్యేలా చేయడమే domain adaptation.

**Domain adaptation** అంటే law, medicine, finance లాంటి ఒక **ప్రత్యేక రంగంలో**, లేదా ఒక company సొంత మాటలు, పని తీరులో model ని మెరుగు చేయడానికి చేసే fine-tuning.

సమస్య ఇది. మామూలు model internet అంతటి text మీద train అవుతుంది. దాదాపు అన్నిటి గురించీ కొంచెం తెలుసు, కానీ ఏ ఒక్క ప్రత్యేక రంగంలోనూ లోతు ఉండకపోవచ్చు. Legal contract రాయమంటే, నిజమైన legal documents కి కావాల్సిన పద్ధతులు, మాటలు, style పాటించకపోవచ్చు. ఆ రంగం text మీద fine-tune చేసి domain adaptation దీన్ని సరిచేస్తుంది. ఉదా. వేల నిజమైన contracts మీద fine-tune చేస్తే legal భాష, పద్ధతులు model కి బాగా అలవాటవుతాయి.

RAG (Week 7) కి, దీనికి తేడా అర్థం చేసుకోవడం ముఖ్యం:

| | RAG | Domain adaptation (fine-tuning) |
|---|---|---|
| ఏం మారుస్తుంది? | ఒక్కో ప్రశ్నకి model **చూసే** సమాచారం | Model **తనే** ఎలా ప్రవర్తిస్తుందో |
| దేనికి మంచిది? | ప్రత్యేకమైన facts, తాజా సమాచారం, sources చూపించడం | Style, tone, మాటలు, format, ప్రత్యేక skills |
| Update చేయడం | Documents కలపండి, మార్చండి, అంతే | Model ని మళ్లీ train చేయాలి |

నిజంగా చూస్తే రెండిటినీ తరచుగా **కలుపుతారు**. Domain adaptation ఆ రంగం భాష, సరైన style ఇస్తే, ఒక్కో ప్రశ్నకి కావాల్సిన తాజా facts ని RAG ఇస్తుంది. పనికొచ్చే సూత్రం: **ప్రవర్తనకి fine-tune చేయండి, సమాచారానికి retrieve చేయండి.**

---

## 5. Dataset Preparation {#5-dataset-preparation}

> **ఒక్క మాటలో:** మీ examples నే పాఠం. కాబట్టి ఎక్కువ examples కంటే మంచి examples ముఖ్యం.

**Dataset preparation** అంటే model ని fine-tune చేయడానికి వాడే examples ని సిద్ధం చేసే పని. Fine-tuning project లో **ఎక్కువ సమయం తినేది** తరచుగా ఇదే, బహుశా అతి ముఖ్యమైనది కూడా. ఇది ముందే తెలియడం మంచిది.

Fine-tuning dataset మామూలుగా చాలా examples గుట్ట. ఒక్కో దానిలో ఒక **input** (ప్రశ్న, సూచన), దానికి model నేర్చుకుని రాయాలని మీరు కోరుకునే **output** జతగా ఉంటాయి. ఎక్కువగా JSONL files గా దాస్తారు, ఒక్కో line లో ఒక example:

```jsonl
{"messages": [{"role": "user", "content": "My order hasn't arrived and it's been 10 days."}, {"role": "assistant", "content": "I'm sorry your order is late. Could you share your order number? I'll check its status right away."}]}
{"messages": [{"role": "user", "content": "How do I reset my password?"}, {"role": "assistant", "content": "You can reset it from the login page: click 'Forgot password', enter your email, and follow the link we send you."}]}
```

ఈ examples quality చాలా చాలా ముఖ్యం. బాగా రాసిన, ఒకేలా ఉన్న, సరైన examples మీద fine-tune అయిన model, అలాంటి outputs రాయడం నేర్చుకుంటుంది. నిర్లక్ష్యంగా, తప్పులతో ఉన్నవాటి మీద fine-tune అయితే అవే తప్పులు నేర్చుకుంటుంది. పిల్లలు మనం చెప్పేది కాదు, చేసేది నేర్చుకున్నట్టు.

మంచి dataset preparation మూడిటిని సమానంగా చూస్తుంది:

- **అన్ని పరిస్థితులూ ఉండాలి.** నిజంగా వాడేటప్పుడు model కి ఎదురయ్యేవన్నీ ఉండాలి, చిన్న ముక్క మాత్రమే కాదు. నిజమైన users కొన్నిసార్లు కోపంగా రాస్తే, కోపం messages కూడా పెట్టండి.
- **రకరకాలు ఉండాలి.** వేరు వేరు మాటలు, సందర్భాలు ఉంటే, model కొన్ని examples బట్టీ పట్టకుండా అసలు pattern నేర్చుకుంటుంది.
- **సరిపోయేన్ని ఉండాలి.** మొదటి training కంటే fine-tuning కి చాలా తక్కువ data చాలు. ఒకే దృష్టి ఉన్న పనికి తరచుగా వందల నుంచి కొన్ని వేల మంచి examples సరిపోతాయి. కానీ మరీ చిన్న గుట్ట నుంచి వింత అలవాట్లు కాకుండా, నిజమైన pattern నేర్చుకునేంత ఉండాలి.

---

## 6. Dataset Cleaning {#6-dataset-cleaning}

> **ఒక్క మాటలో:** Train చేసే ముందు duplicates, తప్పులు, personal data తీసేయండి. చెత్త వేస్తే చెత్తే వస్తుంది.

**Dataset cleaning** preparation కి దగ్గరిదే, కానీ విడి step. Dataset ని పోగుచేయడం కాదు, దానిలో **సమస్యలు వెతికి సరిచేయడం, తీసేయడం** దీని పని.

Data పనిలో బాగా తెలిసిన మాట వల్ల ఇది ముఖ్యం: **"garbage in, garbage out"**, చెత్త వేస్తే చెత్తే వస్తుంది. Dataset లో తప్పు facts, ఒక్కోటి ఒక్కోలా ఉన్న format, మళ్లీ మళ్లీ వచ్చినవి, సంబంధం లేనివి ఉంటే, fine-tuned model సరిగ్గా అవే సమస్యలు చూపిస్తుంది.

Week 2 data cleaning తో చేసే కొన్ని పనులు:

- **Duplicates తీసేయడం.** అదే (లేదా దాదాపు అదే) example చాలాసార్లు ఉంటే, అంతే ముఖ్యమైన మిగతావాటి కంటే ఆ ఒక్క pattern కే model ఎక్కువ విలువ ఇస్తుంది.
- **Format తేడాలు సరిచేయడం.** Examples అన్నీ ఒకే ఆకారంలో ఉండాలి. లేకపోతే model అసలు పాఠం బదులు ఆ random format తేడాలు నేర్చుకోవచ్చు.
- **తప్పు, చెత్త examples తీసేయడం.** తప్పుదారి పట్టించేవి model ప్రవర్తనని మార్చే ముందే, మనుషులు గానీ, automatic గా గానీ జాగ్రత్తగా చూసి పట్టుకోవాలి.
- **రహస్య data తీసేయడం.** Customer పేర్లు, emails, phone numbers లాంటి సొంత వివరాలు తీసేయాలి, లేదా దాచాలి. Models training data ని గుర్తుపెట్టుకుని, తర్వాత చెప్పేయగలవు. Week 12 data privacy కి కలుస్తుంది.
- **Bias check చేయడం.** Week 12 governance లోని bias, fairness ఆలోచనల ప్రకారం, ఎప్పుడూ కొందరి వైపే మొగ్గే, లేదా కొన్ని గుంపులు తక్కువగా ఉన్న dataset, అలాగే మొగ్గే model ని ఇస్తుంది.

---

## 7. Tokenization for Training {#7-tokenization-for-training}

> **ఒక్క మాటలో:** ఎప్పుడూ base model సొంత tokenizer, సొంత chat format నే వాడండి.

Week 6 లో token usage, API ఖర్చులు మాట్లాడేటప్పుడు tokenization చూశాం. Fine-tuning లో కూడా దానికి ముఖ్యమైన పాత్ర ఉంది.

గుర్తుందా, **tokenization** text ని చిన్న ముక్కలుగా (tokens) విడదీసి, ఒక్కోదానికి ఒక number ఇస్తుంది, ఎందుకంటే models text తో కాదు, numbers తో పనిచేస్తాయి. Fine-tuning లో మీ dataset లోని ప్రతి example ని tokens గా మార్చాలి, అది కూడా base model మొదట train అయిన **సరిగ్గా అదే tokenizer** తో.

Training లో చూసుకోవాల్సినవి:

- **సరిపోయే tokenizer వాడండి.** Model తెలివంతా ఒకే tokenization పద్ధతి చుట్టూ కట్టి ఉంది. వేరే tokenizer, కొంచెం తేడా ఉన్న version వాడినా, ప్రతి మాట అర్థం హఠాత్తుగా మార్చేసినట్టే. నేర్చుకున్నది, వచ్చే input తో సరిపోదు. (Hugging Face Transformers లాంటి libraries సరిపోయే tokenizer ని తామే load చేస్తాయి, అదే అతి safe దారి.)
- **Length హద్దు పాటించండి.** ఒక్కో example, model maximum length లోపల, అంటే context window (Week 6) లోపల పట్టాలి. మరీ పొడవైనవాటిని **truncate** (కత్తిరించడం) చేయాలి, ముఖ్యమైనది పోవచ్చు. ఒక batch లో చిన్న examples ని **pad** చేస్తారు (ఖాళీ tokens తో నింపి) ఒకే length కి తెస్తారు.
- **Input ఏది, output ఏది అని గుర్తు పెట్టండి.** ఏ tokens **prompt** (model చదవాల్సినవి), ఏవి **response** (model రాయడం నేర్చుకోవాల్సినవి) అని training కి తెలియాలి. మామూలుగా model ని response tokens మీదే train చేస్తారు, అప్పుడే users ప్రశ్నలని అనుకరించకుండా జవాబు ఇవ్వడం నేర్చుకుంటుంది. **Chat templates** (ఒక్కో user, assistant turn ని గుర్తుపెట్టే ప్రత్యేక format) ఇది చూసుకుంటాయి, ఆ template base model అనుకునేదానితో సరిపోవాలి.

---

## 8. Hyperparameter Tuning {#8-hyperparameter-tuning}

> **ఒక్క మాటలో:** Training మొదలయ్యే ముందు మీరు ఎంచుకునే settings నే hyperparameters అంటారు, learning rate లాంటివి.

**Hyperparameters** అంటే **training ఎలా నడవాలో** చెప్పే settings. Model **parameters** (Fine-Tuning Fundamentals లో చూసిన నేర్చుకున్న weights) నుంచి వేరు. Parameters training లో నేర్చుకునేవి. Hyperparameters training మొదలయ్యే **ముందు** మనిషి తిప్పి పెట్టే knobs.

ప్రత్యేకంగా ముఖ్యమైనవి:

- **Learning rate:** model parameters ని సర్దిన ప్రతిసారీ training ఎంత పెద్ద అడుగు వేస్తుంది. గమ్యం వైపు నడిచేటప్పుడు మీ అడుగు పొడవు అనుకోండి. మరీ పెద్దదైతే దాటి వెళ్లిపోతూ ఉంటారు, training అదుపు తప్పుతుంది. మరీ చిన్నదైతే చేరడానికి ఎప్పటికీ పడుతుంది. Fine-tuning మామూలుగా చిన్న learning rate వాడుతుంది, ఎందుకంటే model ఇప్పటికే గమ్యం దగ్గరే ఉంది, పెద్ద అడుగులు ఉన్న తెలివిని పాడుచేయొచ్చు.
- **Epochs:** training మొత్తం dataset ని ఎన్నిసార్లు చూస్తుంది. మరీ తక్కువైతే pattern సరిగ్గా నేర్చుకోకపోవచ్చు. మరీ ఎక్కువైతే **overfitting** ప్రమాదం: అసలు pattern కాకుండా ఆ examples నే బట్టీ పట్టడం. Overfit అయిన model training examples మీద అదరగొడుతుంది, కొత్తవాటి మీద తడబడుతుంది. Subject అర్థం చేసుకోకుండా పోయిన ఏడాది paper జవాబులు బట్టీ పట్టిన student లా.
- **Batch size:** parameters update చేసే ముందు ఎన్ని examples కలిపి process చేస్తారు. పెద్ద batches సాఫీగా, స్థిరంగా update చేస్తాయి, కానీ GPU memory ఎక్కువ కావాలి.

మంచి కలయిక కనుక్కోవడం సగం science, సగం చేతి అలవాటు. అన్నిటికీ పనిచేసే ఒకే values లేవు. మామూలుగా వేరు వేరు settings తో కొన్నిసార్లు train చేసి, section 11 లోని evaluation పద్ధతులతో జాగ్రత్తగా పోల్చాలి.

---

## 9. Training Pipelines {#9-training-pipelines}

> **ఒక్క మాటలో:** Training pipeline శుభ్రమైన data నుంచి save అయిన model దాకా step by step తీసుకెళ్తుంది.

**Training pipeline** అంటే సిద్ధం చేసిన dataset నుంచి పూర్తయిన fine-tuned model దాకా తీసుకెళ్లే మొత్తం steps వరుస. ఈ page ముక్కలన్నిటినీ ఒకే system గా కలుపుతుంది, Week 3 ML pipelines లాగే.

మామూలు training pipeline లో ఉండే దశలు:

1. **Data load చేసి, సిద్ధం చేయడం.** శుభ్రం చేసిన dataset ని load చేసి, పైన చూసినట్టు tokenize చేయండి.
2. **Training loop.** Training గుండె ఇదే, చాలాసార్లు మళ్లీ మళ్లీ జరుగుతుంది:
   - ఒక batch examples ని model గుండా పంపండి.
   - Model outputs, కావాల్సిన outputs కి ఎంత దూరంలో ఉన్నాయో **loss function** తో కొలవండి ("model ఎంత తప్పు చేసింది?" ని ఒకే number గా మార్చే లెక్క, తక్కువైతే మంచిది).
   - Loss తగ్గే వైపు model parameters ని కొంచెం సర్దండి.
3. **మధ్య మధ్యలో evaluation.** Train చేయని, పక్కన పెట్టిన data (section 11) మీద model ఎలా చేస్తోందో అప్పుడప్పుడు చూడండి.
4. **Model save చేయడం.** పూర్తయిన fine-tuned model ని deploy కి సిద్ధంగా save చేయండి.

బాగా కట్టిన pipelines లో రక్షణలు కూడా ఉంటాయి: దారిలో progress ని తనంతట తనే save చేయడం (model checkpoints, తర్వాత section), fail అయితే మొదటి నుంచి కాకుండా కోలుకోవడం. Week 13 Distributed AI Infrastructure లో Ray Train section లో చూసినదే. Hugging Face Transformers, TRL libraries లాంటి tools సిద్ధంగా ఉన్న training pipelines ఇస్తాయి, అందుకే చాలా teams training loop ని తామే రాయక్కర్లేదు.

---

## 10. Model Checkpoints {#10-model-checkpoints}

> **ఒక్క మాటలో:** Checkpoint అంటే game లో save point. Training fail అయినా, పాడైనా అక్కడికి వెనక్కి వెళ్లొచ్చు.

**Model checkpoint** అంటే training లో ఒక సమయంలో model ఎలా ఉందో save చేసిన photo. ఎప్పుడూ మొదటి నుంచి కాకుండా, తర్వాత ఆ చోటికి తిరిగి వెళ్లొచ్చు. Video game లో save point లాంటిది.

రెండు ముఖ్యమైన కారణాలు:

- **Failures నుంచి రక్షణ.** Training గంటలు, రోజులు పట్టొచ్చు, మధ్యలో తప్పులు జరుగుతాయి: machine crash అవుతుంది, error వస్తుంది. తరచుగా checkpoints ఉంటే, చేసినదంతా పోకుండా చివరిదాని నుంచి కొనసాగిస్తారు.
- **అతి మంచి version ఎంచుకోవడం.** Hyperparameter section లో చూసినట్టు, ఎక్కువసేపు train చేస్తే overfitting వల్ల model **చెడిపోవచ్చు**. వేరు వేరు చోట్ల checkpoints ఉంటే, వాటిని పోల్చి, చివరిది కాకుండా, పక్కన పెట్టిన data మీద బాగా చేసినదాన్ని ఎంచుకోవచ్చు.

Teams మామూలుగా ప్రతి epoch తర్వాత, లేదా కొన్ని వందల training steps కి ఒకసారి checkpoints save చేస్తాయి. ఒక్కో checkpoint పెద్దది కావొచ్చు (full model అయితే parameters అన్నిటి పూర్తి copy). అందుకే ఎంత తరచుగా save చేయాలో storage ఖర్చుతో సరిచూసుకుంటాయి, తరచుగా చివరి కొన్ని, దానితో పాటు అతి మంచిది ఒకటి మాత్రమే ఉంచుతాయి.

---

## 11. Evaluation Metrics {#11-evaluation-metrics}

> **ఒక్క మాటలో:** Model ఎప్పుడూ చూడని examples మీద test చేసి, అసలు model తో పోల్చండి.

Week 10 లో AI evaluation ని లోతుగా చూశాం, ఎక్కువగా deploy అయిన systems కి. ఇక్కడ **evaluation metrics** అంటే **fine-tuning జరుగుతుండగా, అయిన వెంటనే** model ఎలా చేస్తోందో చెప్పే కొలతలు.

ప్రత్యేకంగా ముఖ్యమైన అలవాట్లు:

- **Validation data పక్కన పెట్టండి.** Dataset లో కొంత భాగం (తరచుగా 10–20%) తీసి పెట్టి, **దాని మీద ఎప్పుడూ train చేయకండి**. తర్వాత, model చూడని examples మీద test చేయడానికి వాడండి. అసలు pattern నేర్చుకుందా, లేక training examples బట్టీ పట్టిందా (overfitting) అని ఇది చూపిస్తుంది.
- **Training loss, validation loss రెండిటినీ కలిపి చూడండి.** Training loss, training data తో model ఎంత సరిపోతుందో కొలుస్తుంది. Validation loss, పక్కన పెట్టిన data మీద ఎలా చేస్తుందో కొలుస్తుంది. Training loss తగ్గుతూనే ఉండి, validation loss **పెరగడం** మొదలైతే, model overfit అవ్వడం మొదలైంది. ఆపమని, లేదా ముందు checkpoint వాడమని అదే గుర్తు.
- **పనికి తగ్గ metrics వాడండి.** సరైన కొలత పని బట్టి ఉంటుంది. Classification model ని **accuracy** (సరైన labels శాతం) తో కొలవొచ్చు. Text రాసే model కి ఇంకా లోతైన quality evaluation కావాలి, మనుషుల review, LLM judge లాంటివి, Week 7 RAG evaluation, Week 10 evaluation లో చూసినట్టు.
- **అసలు model తో పోల్చండి.** Fine-tuned model మీ పనిలో base model ని (బాగా prompt రాసిన base model ని కూడా) నిజంగా దాటుతోందా అని ఎప్పుడూ చూడండి. లేకపోతే fine-tuning కి అర్థం లేదు.

ఈ course అంతా వచ్చే మాటే: **సరిగ్గా కొలవకుండా fine-tuning పనిచేసిందో లేదో తెలుసుకోలేరు.** కొన్ని examples చూసి, "బాగానే ఉంది" అనిపించిందని ముందుకెళ్లే team, నేర్చుకోవాల్సింది నేర్చుకోని model ని, లేదా ఎవరూ check చేయని overfitting, bias లాంటి సమస్య పట్టిన model ని deploy చేసే ప్రమాదం ఉంది.

---

## 12. Training Optimization {#12-training-optimization}

> **ఒక్క మాటలో:** ఈ చిట్కాలతో training కి తక్కువ memory, తక్కువ సమయం, తక్కువ డబ్బు చాలు.

Fine-tuning ని fast గా, చవకగా, తక్కువ memory తో చేసే పద్ధతులన్నీ కలిపి **training optimization**. Week 13 GPU, infrastructure కి దగ్గరగా కలుస్తుంది.

ప్రత్యేకంగా ముఖ్యమైనవి:

- **Mixed precision training:** training లెక్కల్లో ఎక్కువ భాగానికి తక్కువ precision numbers వాడటం, 32-bit బదులు 16-bit లాంటివి, accuracy కి ముఖ్యమైన చోట మాత్రం ఎక్కువ precision ఉంచడం. ఆ లెక్కలకి memory దాదాపు సగం అవుతుంది, GPU tensor cores చాలా fast గా పనిచేస్తాయి, మామూలుగా quality లో గమనించేంత తేడా ఉండదు. Week 13 quantization కి దగ్గరిదే, కానీ వేరు. Quantization model **దాచిన** numbers ని చిన్నవి చేస్తుంది, mixed precision **training లెక్కల్లో** వాడే number format ని మారుస్తుంది.
- **Gradient accumulation:** పెద్ద batch GPU memory లో పట్టకపోయినా, పెద్ద batch size ఫలితం తెచ్చే దారి. Model చిన్న batches ని ఒక్కొక్కటిగా process చేసి, updates అన్నీ కూడి, చివర్లో ఒకేసారి apply చేస్తుంది. ఉదా. 8 examples batches నాలుగు, 32 ఉన్న ఒక batch లా పనిచేస్తాయి.
- **Parameter-efficient fine-tuning (PEFT):** అన్నిటికంటే ముఖ్యమైన దారి. Model లోని billions parameters లో **ప్రతి ఒక్కటీ** update చేయకుండా, **LoRA** (Low-Rank Adaptation) లాంటి పద్ధతులు కొన్ని అదనపు parameters నే train చేసి, అసలు model ని కదలకుండా ఉంచుతాయి. కావాల్సిన memory, లెక్కలు బాగా తగ్గుతాయి, ఫలితాలు తరచుగా మొత్తం model ని update చేసినదానికి దగ్గరగా ఉంటాయి.

GPUs ఎంత ఖరీదో చూస్తే, చిన్న team కి fine-tuning అందుబాటులో ఉంటుందా, అసలు అందదా అనే తేడా తరచుగా ఈ పద్ధతులే చేస్తాయి. PEFT ఎంత ముఖ్యమంటే, తర్వాత page మొత్తం దాని గురించే.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

ఈ page లో చూసిన మొత్తం fine-tuning దారి:

1. **అసలు fine-tune చేయాలా అని నిర్ణయించండి.** ప్రవర్తనకి (style, format, ప్రత్యేక skills) fine-tune. Facts కి RAG.
2. **మంచి pretrained model తో మొదలుపెట్టండి.** అదే transfer learning.
3. **మంచి dataset సిద్ధం చేసి, శుభ్రం చేయండి.** మామూలుగా అతి పెద్ద పని, అతి ముఖ్యమైనది కూడా.
4. Base model సొంత tokenizer, chat template తో **సరిగ్గా tokenize చేయండి**.
5. **Hyperparameters ఎంచుకోండి**: చిన్న learning rate, సరిపోయేన్ని epochs, memory లో పట్టే batch size.
6. దారిలో checkpoints save చేస్తూ **training pipeline నడపండి**.
7. **పక్కన పెట్టిన data మీద evaluate చేయండి**, overfitting గమనించండి, base model తో పోల్చండి.
8. Mixed precision, gradient accumulation, అన్నిటికంటే ముఖ్యంగా PEFT తో **optimize చేయండి**.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **fine-tuning అంటే కొత్త model కట్టడం కాదు, తెలివైన model కి మీ అలవాట్లు నేర్పడం. అది ఎంత బాగా నేర్చుకుంటుందో మీ examples quality నిర్ణయిస్తుంది.**

తర్వాత **Parameter-Efficient Fine-Tuning (PEFT)** లో LoRA, QLoRA లాంటి పద్ధతులు మామూలు, అందుబాటు ధర hardware మీదే fine-tuning ని ఎలా వీలు చేస్తాయో లోతుగా చూద్దాం.
