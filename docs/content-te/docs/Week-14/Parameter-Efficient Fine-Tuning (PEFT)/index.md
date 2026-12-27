---
title: "Parameter-Efficient Fine-Tuning (PEFT)"
description: "ఒక్క GPU మీదే పెద్ద models ని fine-tune చేద్దాం: PEFT, LoRA, QLoRA, adapters, 4-bit, 8-bit training, మంచి అలవాట్లు."
weight: 132
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page చివర్లో LoRA, parameter-efficient fine-tuning ని, fine-tuning ని చవక చేసే దారులుగా కొంచెం చూశాం. ఈ page లో ఆ ఆలోచనని సరిగ్గా విప్పి చూద్దాం. AI లో నిజంగా ఎక్కువ పనికొచ్చిన మార్పుల్లో ఇది ఒకటి. బాగా డబ్బున్న పెద్ద companies కే కాదు, మామూలు developers కి, చిన్న teams కి కూడా fine-tuning ని వీలు చేసింది.

PEFT తీర్చే సమస్య ఇది. కొత్త language model లో **billions** parameters ఉండొచ్చు. పాత పద్ధతి, **full fine-tuning**, ప్రతి ఒక్కదాన్నీ update చేస్తుంది. దానికి చాలా ఎక్కువ GPU memory కావాలి. Model ని పెట్టుకోవడానికి మాత్రమే కాదు, ఆ billions parameters ఒక్కొక్కటీ ఎలా మారాలో లెక్కేయడానికి కావాల్సిన అదనపు data కి కూడా.

Numbers లో చూద్దాం. మామూలుగా వాడే సుమారు లెక్క: model, దాని gradients, optimizer లెక్కలు అన్నీ కలిపితే full fine-tuning కి **parameter కి దాదాపు 16 bytes GPU memory** కావాలి. 7-billion-parameter model కి దాదాపు **112 GB**, చాలావరకు ఒక్క GPU లో పట్టనంత. ఈ page పద్ధతులతో అదే model ని, 24 GB కంటే బాగా తక్కువతో, ఒక్క GPU మీద fine-tune చేయొచ్చు.

దీన్ని వీలు చేసే తెలివైన పద్ధతుల కుటుంబమే PEFT. ఎలాగో చూద్దాం.

---

## 1. PEFT Fundamentals {#1-peft-fundamentals}

> **ఒక్క మాటలో:** Model లో చిన్న భాగాన్ని మాత్రమే train చేసి, మిగతాది freeze చేయండి. Memory చాలావరకు మిగులుతుంది.

**PEFT** అంటే Parameter-Efficient Fine-Tuning. ఈ page లోని ప్రతి పద్ధతి వెనక ఆలోచన సింపుల్: model లోని billions parameters అన్నిటినీ update చేయకుండా, **కొన్నిటినే** (లేదా కొన్ని కొత్తవాటినే) **update చేయండి**. అసలు model లో ఎక్కువ భాగాన్ని **freeze** చేయండి, అంటే అస్సలు మార్చకుండా ఉంచండి. ఇల్లంతా పడగొట్టి కట్టకుండా, ఒక గది మాత్రం మార్చుకున్నట్టు.

Memory ఇంత ఎందుకు మిగులుతుందో తెలియాలంటే, full fine-tuning ఎందుకు ఖరీదో చూడాలి. Training లో వీటికి memory కావాలి:

- **Model కి.**
- **Gradients కి:** ప్రతి parameter కి, ఎటు మారాలి, ఎంత మారాలి అని చెప్పే number.
- **Optimizer state కి:** training algorithm (ఎక్కువగా **Adam** అనేది) ప్రతి parameter కి అదనపు averages ఉంచుకుంటుంది, మామూలుగా parameter కి రెండు numbers.

Billions parameters ఉన్న model కి gradients, optimizer state కలిపితే **model కంటే కొన్ని రెట్లు ఎక్కువ memory** తీసుకోగలవు.

PEFT ఎంచుకుని చేస్తూ దీన్ని తప్పిస్తుంది. Parameters లో చిన్న భాగం, 0.5% అనుకోండి, మాత్రమే train చేస్తుంటే, ఆ 0.5% కే gradients, optimizer state కావాలి. Freeze చేసినవి దాచుకుంటే చాలు, గమనించక్కర్లేదు.

PEFT కి ఇంత పేరు తెచ్చిన ఆశ్చర్యం ఇది: parameters లో అతి కొంచెం train చేసినా, చాలా నిజమైన పనులకి ఇది **దాదాపు full fine-tuning అంత బాగా పనిచేస్తుంది**. కొంచెం ఖర్చుతో ఎక్కువ లాభం. అందుకే ఈరోజు చాలా నిజమైన fine-tuning కి PEFT యే మొదటి ఎంపిక అయింది.

---

## 2. LoRA {#2-lora}

> **ఒక్క మాటలో:** LoRA అసలు model ని ముట్టుకోదు, పక్కన ఒక చిన్న add-on ని train చేస్తుంది.

**LoRA** (Low-Rank Adaptation) అన్నిటికంటే ఎక్కువమంది వాడే PEFT పద్ధతి. దీని అసలు ఆలోచన మీదే ఇక్కడి వేరే పద్ధతులు కొన్ని నిలబడ్డాయి, కాబట్టి నిదానంగా అర్థం చేసుకుందాం.

**అసలు ఆలోచన.** LoRA model అసలు parameters ని అస్సలు మార్చదు. దానికి బదులు, model లోని కొన్ని weight matrices పక్కన కొన్ని **కొత్త** parameters కలుపుతుంది. ఈ కొత్తవాటినే train చేస్తారు, అసలు model freeze అయి ఉంటుంది. Model నడిచినప్పుడు output = freeze అయిన అసలు model output **+ కొత్త parameters నుంచి చిన్న సర్దుబాటు**. ప్రవర్తన దాదాపు అంతా ఇంకా అసలు model దే. ఆ చిన్న కలుపు, fine-tuning కోరుకున్న వైపు కొంచెం నెడుతుంది.

మీ phone camera ముందు చిన్న clip-on lens పెట్టినట్టు. Camera ని మళ్లీ తయారుచేయరు. ఫొటో వచ్చే తీరు మార్చే చిన్న ముక్క పెడతారు, ఎప్పుడైనా తీసేయొచ్చు, మార్చొచ్చు.

**"Low-rank" కిటుకు.** పేరు ఎక్కడి నుంచి వచ్చిందో, memory ఎందుకు ఇంత మిగులుతుందో ఇక్కడ ఉంది. Model లోపల చాలా parameters పెద్ద numbers grids గా ఉంటాయి, వాటిని **matrices** అంటారు. ఒక weight matrix 4,096 × 4,096 అనుకోండి. దాదాపు **16.8 million** numbers. Full fine-tune అన్నిటినీ train చేస్తుంది.

LoRA మాత్రం ఆ matrix లో **మార్పుని** రెండు సన్నని matrices గుణకారంగా చూపిస్తుంది: ఒకటి 4,096 × 8, ఇంకోటి 8 × 4,096. రెండిటినీ గుణిస్తే పూర్తి 4,096 × 4,096 సర్దుబాటు వస్తుంది. కానీ రెండిట్లో కలిపి 4,096 × 8 × 2 ≈ **65,500** numbers మాత్రమే, అసలుదానిలో దాదాపు **0.4%**. ఇక్కడి "8" ని **rank** అంటారు. మీరు ఎంచుకునే setting అది. Rank ఎక్కువైతే ఇంకా క్లిష్టమైన సర్దుబాట్లు వీలు, కానీ parameters ఎక్కువ.

LoRA వేసే పందెం, నిజంగా బాగా పనిచేస్తోంది కూడా: model ఎంత క్లిష్టమైనదైనా, fine-tuning కి కావాల్సిన **మార్పు** సింపుల్ గానే ఉంటుంది. అందుకే చిన్న, low-rank సర్దుబాటు సరిపోతుంది.

**నిజమైన లాభాలు.** Base model ఎప్పుడూ మారదు కాబట్టి, వేరు వేరు పనులకి వేరు వేరు LoRA adapters train చేయొచ్చు: customer support కి ఒకటి, legal drafting కి ఒకటి, SQL రాయడానికి ఒకటి, కావాల్సినప్పుడు మార్చుకోవచ్చు. పెద్ద model పూర్తి copies చాలా దాచే బదులు, అందరికీ **ఒకే** base model, దానితో కొన్ని చిన్న LoRA files దాస్తారు, ఒక్కొక్కటి తరచుగా పదుల megabytes మాత్రమే. Mixie ఒకటే, jars మార్చుకున్నట్టు. LoRA ఇంత ఎక్కువగా వాడటానికి ఈ వెసులుబాటు పెద్ద కారణం.

---

## 3. QLoRA {#3-qlora}

> **ఒక్క మాటలో:** Base model ని 4 bits కి కుదించి, దాని మీద LoRA చేస్తే అదే QLoRA. ఒక మామూలు GPU లో పడుతుంది.

**QLoRA** (Quantized LoRA) నేరుగా LoRA మీద కట్టింది. LoRA ని Week 13 Production AI Serving లో చూసిన **quantization** తో కలిపి, memory ని ఇంకా ఎక్కువ మిగులుస్తుంది.

ఆలోచన ఇది. కొన్ని కొత్త parameters నే update చేస్తుంది కాబట్టి LoRA **training** memory ని ఇప్పటికే బాగా తగ్గిస్తుంది. కానీ నడపడానికి, **freeze చేసిన base model మొత్తం** GPU memory లో ఎప్పుడూ ఉండాలి. 16-bit precision లో 7-billion-parameter model కి అది ఇంకా దాదాపు 14 GB.

మిగిలిన ఆ ఖర్చుని QLoRA, **freeze చేసిన base model ని 4 bits కి quantize చేసి** తగ్గిస్తుంది. Week 13 గుర్తుందా, quantization ఒక్కో number ని తక్కువ bits లో దాస్తుంది. 16 bits నుంచి 4 bits కి వెళ్తే base model memory దాదాపు నాలుగో వంతు అవుతుంది: 7-billion-parameter model కి సుమారు 3.5 GB. చిన్న LoRA parameters ని మాత్రం ఎక్కువ precision లోనే train చేస్తారు, training సరిగ్గా ఉండటానికి.

ఫలితం అద్భుతం. అసలు QLoRA research లో దాదాపు **65 billion parameters** ఉన్న model ని **ఒకే ఒక్క 48 GB GPU** మీద fine-tune చేశారు. లేకపోతే ఆ పనికి పెద్ద GPUs cluster మొత్తం కావాల్సి వచ్చేది. చిన్న models ని (7–13 billion parameters) QLoRA తో ఒక్క మామూలు gaming GPU మీద, ఉచిత cloud notebook GPUs మీద కూడా fine-tune చేయొచ్చు.

Fine-tuning ని అందరికీ అందుబాటులోకి తెచ్చిన అతి ముఖ్యమైన అడుగుల్లో QLoRA ఒకటి. ఒంటరిగా పనిచేసే researchers, చిన్న startups, సరదాగా నేర్చుకునేవాళ్లకి కూడా fine-tuning ని దగ్గర చేసింది.

---

## 4. Adapters {#4-adapters}

> **ఒక్క మాటలో:** Adapters అంటే model లోపల పెట్టే చిన్న అదనపు layers. LoRA కంటే ముందు వచ్చాయి.

**Adapters** PEFT కి కొంచెం ముందు వచ్చిన, దగ్గరి సంబంధం ఉన్న దారి. ఈ రంగం LoRA దాకా ఎలా వచ్చిందో వీటితో అర్థమవుతుంది.

ఆలోచన: ఇప్పటికే train అయిన model లో **ఉన్న layers మధ్యలో చిన్న కొత్త neural network layers దూర్చడం**. Fine-tuning లో ఈ దూర్చిన adapter layers నే train చేస్తారు, అసలు layers freeze అయి ఉంటాయి. తర్వాత LoRA మెరుగు చేసిన అదే ఆలోచన, వేరే తీరులో.

నిజమైన తేడా **కొత్త ముక్కలు ఎక్కడ ఉంటాయి, వేగం మీద ప్రభావం ఏంటి** అనేదే:

- **Adapters** అంటే data **వరుసగా** దాటి వెళ్లాల్సిన అదనపు layers. Training అయిపోయాక కూడా ప్రతి request కి కొంచెం అదనపు సమయం కలుస్తుంది. దారిలో ఇంకో toll gate పెట్టినట్టు.
- **LoRA** సర్దుబాటు ఉన్న weights **పక్కన** ఉంటుంది. Training తర్వాత దాన్ని ఆ weights లోకే **merge** చేయొచ్చు (సర్దుబాటుని వాటికి కూడితే చాలు). అప్పుడు చివరి model అసలుదాని వేగంతోనే నడుస్తుంది.

LoRA మొదటి ఎంపిక అవ్వడానికి ఆ వేగం కొంత కారణం. అయినా PEFT కుటుంబంలో adapters ముఖ్యమైన, బాగా అర్థమైన ఆలోచన. నిజానికి ఈరోజు "adapter" అనే మాటని LoRA తో సహా train చేసిన ఏ చిన్న అదనపు ముక్కకైనా వాడతారు, "a LoRA adapter" అన్నట్టు.

---

## 5. Prefix Tuning {#5-prefix-tuning}

> **ఒక్క మాటలో:** Prefix tuning model లో ప్రతి layer కీ, నేర్చుకున్న "virtual tokens" కలుపుతుంది.

**Prefix tuning** LoRA, adapters కి వేరే దారి. Model weights లోపల కొత్త ముక్కలు కలపకుండా, ప్రత్యేకంగా train చేసిన కొన్ని **"virtual tokens"** కలుపుతుంది. ఇవి లోపలే ఉన్న మొదటి మాటల్లా పనిచేసి, model ప్రవర్తనని నడిపిస్తాయి.

ఇలా ఊహించుకోండి. Week 6 లో చూశాం, model input ని tokens వరుసగా చూస్తుంది, ఒక్కో token లోపల numbers జాబితా (vector). Prefix tuning ఆ వరుస ముందు కొన్ని అదనపు **నేర్చుకున్న vectors** కలుపుతుంది. నిజమైన tokens లా కాకుండా, ఈ vectors **ఏ నిజమైన మాటకీ సరిపోవు**. Model ని కావాల్సిన వైపు నడిపించడానికే train చేసిన ఉత్త numbers. Prefix tuning లో ఈ నేర్చుకున్న vectors ని input దగ్గర మాత్రమే కాదు, model **ప్రతి layer** లో కలుపుతారు.

Fine-tuning లో ఈ prefix vectors నే train చేస్తారు, మిగతా model freeze. ఇవి చాలా కొన్నే కాబట్టి, వేరే దారిలో అయినా LoRA లాంటి memory ఆదా వస్తుంది.

నిజంగా చూస్తే prefix tuning కంటే LoRA కి ఎక్కువ పేరు వచ్చింది, రకరకాల పనుల్లో ఎక్కువ నమ్మకంగా పనిచేయడం కొంత కారణం. కానీ PEFT కుటుంబంలో prefix tuning ఇంకా బాగా తెలిసిన సభ్యురాలే.

---

## 6. Prompt Tuning {#6-prompt-tuning}

> **ఒక్క మాటలో:** Prompt tuning నేర్చుకున్న "virtual tokens" ని input మొదట్లో మాత్రమే కలుపుతుంది.

**Prompt tuning** prefix tuning కి చాలా దగ్గర, రెండిటినీ తరచుగా కలిపే మాట్లాడతారు. అసలు తేడా:

- **Prefix tuning** నేర్చుకున్న vectors ని model **ప్రతి layer** లో కలుపుతుంది.
- **Prompt tuning** నేర్చుకున్న vectors ని **input మొదట్లో ఒక్కసారి మాత్రమే** కలుపుతుంది.

అందుకే prompt tuning ఇంకా సింపుల్, తేలిక, train చేయాల్సిన parameters ఇంకా తక్కువ.

ఆలోచన ఒక **"soft prompt"** నేర్చుకోవడం: నిజమైన input ముందు పెట్టే, freeze అయిన model ని నడిపించే చిన్న నేర్చుకున్న vectors వరుస. Week 6 prompt engineering లో మీరు రాసిన prompts తో పోల్చండి. మామూలు ("hard") prompt లో మీరు చేత్తో ఎంచుకున్న నిజమైన మాటలు ఉంటాయి. Soft prompt లో training తనే కనిపెట్టిన numbers ఉంటాయి. నిజమైన మాటలు కావు, కానీ మీరు రాయగల ఏ మాటల కంటే కూడా model ని ఇంకా సరిగ్గా నడిపించగలవు.

ఆసక్తికరమైన విషయం: prompt tuning **పెద్ద models మీద చాలా బాగా పనిచేస్తుంది**. ఈనాటి అతి పెద్ద models మీద full fine-tuning దగ్గరికి రాగలదు. చిన్న models మీద మాత్రం LoRA లాంటివాటి కంటే గమనించేంత తక్కువగా ఉంటుంది.

---

## 7. IA3 {#7-ia3}

> **ఒక్క మాటలో:** IA3 కొన్ని "volume knobs" మాత్రమే నేర్చుకుంటుంది. అవి signals ని పెంచుతాయి, తగ్గిస్తాయి.

**IA3** (Infused Adapter by Inhibiting and Amplifying Inner Activations) కొత్తగా వచ్చిన PEFT పద్ధతి. **వీలైనంత తక్కువ parameters train చేయడం** వైపు ఇంకా ముందుకెళ్తుంది.

కొత్త ముక్కలు, కొత్త tokens కలపకుండా, IA3 కొన్ని **scaling factors** నేర్చుకుంటుంది: model లోపల ఇప్పటికే ప్రవహించే కొన్ని signals ని **పెంచే**, **తగ్గించే** సింపుల్ numbers. ఇప్పటికే పనిచేస్తున్న sound system అనుకోండి. కొత్త speakers పెట్టకుండా, సరైన చోట ఉన్న కొన్ని volume knobs తిప్పి, వినిపించే తీరు మార్చినట్టు.

ఈ కొన్ని numbers మాత్రమే నేర్చుకుంటుంది కాబట్టి, IA3 కి మామూలుగా **LoRA కంటే కూడా తక్కువ trainable parameters** చాలు. చాలా తేలిక, resources బాగా తక్కువ ఉన్నచోట సరిపోతుంది.

PEFT కుటుంబం అంతటా ఉండే బేరమే ఇక్కడా: వెసులుబాటు తక్కువైతే, కష్టమైన పనుల్లో LoRA కంటే **quality కొంచెం తక్కువ** ఉండొచ్చు. వీటిలో ఏది ఎంచుకోవాలి అనేది తరచుగా మీ పని మీద, మీ resources లోపల ప్రయత్నించి చూడటమే. మామూలుగా LoRA, QLoRA తో మొదలుపెడతారు. Resources మరీ తక్కువైతే IA3 లాంటివి ప్రయత్నించొచ్చు.

---

## 8. Quantization {#8-quantization}

> **ఒక్క మాటలో:** PEFT training ఖర్చు తగ్గిస్తుంది. Quantization, memory లో ఉంచాల్సిన model ని చిన్నది చేస్తుంది.

Models ని సమర్థంగా serve చేసే సందర్భంలో Week 13 Production AI Serving లో quantization చూశాం. PEFT కి, ముఖ్యంగా QLoRA కి అది ఎలా కలుస్తుందో చూద్దాం.

గుర్తుందా, quantization అంటే model numbers ని అసలు precision కంటే **తక్కువ bits** లో దాచడం, కొంచెం precision ఇచ్చి బోలెడు memory మిగుల్చుకోవడం. Fine-tuning లో ఇది PEFT కి **తోడుగా** ఉంటుంది, ఎందుకంటే ఒక్కొక్కటి memory సమస్యలో వేరు వేరు భాగాన్ని తగ్గిస్తుంది:

| పద్ధతి | ఏ memory తగ్గుతుంది? |
|---|---|
| **PEFT (ఉదా. LoRA)** | **Training** memory: train చేసే కొన్ని parameters కి మాత్రమే కావాల్సిన gradients, optimizer state |
| **Quantization** | **Freeze చేసిన base model ని పెట్టుకోవడానికే** కావాల్సిన memory |

**రెండూ** వాడే QLoRA కి అంత పెద్ద ఆదా రావడానికి కారణం సరిగ్గా ఇదే. Memory తినే రెండు పెద్ద చోట్లనీ ఒకేసారి తగ్గిస్తుంది.

---

## 9. 4-bit Training {#9-4-bit-training}

> **ఒక్క మాటలో:** Freeze అయిన model లో ఒక్కో number ని 4 bits లో దాచండి. Quality మామూలుగా చాలా దగ్గరగానే ఉంటుంది.

**4-bit training** precision ని గట్టిగా తగ్గించే ఒక రూపం, QLoRA మామూలుగా వాడేది ఇదే.

Model numbers మామూలుగా ఒక్కొక్కటి **16 లేదా 32 bits** లో ఉంటాయి. "4-bit" అంటే freeze చేసిన base model లో ఒక్కో number ని **4 bits** లోనే దాచడం. 4 bits తో ఒక్కో number కి 16 values లో ఒకటే వీలు, precision లో పెద్ద తగ్గుదల. బదులుగా memory, 16-bit లో దాదాపు నాలుగో వంతుకి పడిపోతుంది.

QLoRA చూపించిన ఆశ్చర్యం ఏంటంటే, ఇంత గట్టిగా తగ్గించినా, రెండు తెలివైన మెరుగులతో కలిపితే, ఎక్కువ precision fine-tuning కి **చాలా దగ్గర** ఫలితాలు వస్తాయి:

- **NF4 (4-bit NormalFloat):** ప్రత్యేకమైన 4-bit number format. Model parameters ఎక్కువ భాగం సున్నా దగ్గర గుమిగూడిన చిన్న numbers, సుమారుగా గంట ఆకారం (bell curve) లో. ఆ విషయం చుట్టూనే దీన్ని design చేశారు. నిజమైన parameters ఎక్కడ ఉన్నాయో అక్కడే NF4 తన 16 values పెడుతుంది, అందుకే సమాచారం వీలైనంత తక్కువ పోతుంది.
- **Double quantization:** quantization పనిచేయడానికి తనకే కొన్ని అదనపు "scaling" numbers కావాలి. Double quantization **వాటిని** కూడా చిన్నవి చేసి, ఇంకొంచెం memory మిగులుస్తుంది.

(గమనించండి, **freeze చేసిన base model** మాత్రమే 4 bits లో ఉంటుంది. Train అవుతున్న చిన్న LoRA parameters ఎక్కువ precision లోనే ఉంటాయి. Quality ఇంత బాగా నిలబడటానికి పెద్ద కారణం అదే.)

నిజంగా చూస్తే **bitsandbytes**, Hugging Face వాళ్ల **PEFT** లాంటి libraries ఇదంతా మీ కోసం చూసుకుంటాయి, తరచుగా కొన్ని lines configuration తోనే.

---

## 10. 8-bit Training {#10-8-bit-training}

> **ఒక్క మాటలో:** 8-bit మధ్య దారి: 4-bit కంటే ఎక్కువ memory, కొంచెం ఎక్కువ precision.

**8-bit training** precision ని కొంచెం తక్కువగా తగ్గిస్తుంది. ఒక్కో number కి 4 బదులు 8 bits, అయినా 16, 32 bits కంటే memory చాలా మిగులుతుంది.

రెండిటిలో ఏది అనేది తెలిసిన బేరమే:

| | 8-bit | 4-bit |
|---|---|---|
| 7B-parameter base model కి memory | ~7 GB | ~3.5 GB |
| Precision | ఎక్కువ | తక్కువ |
| Quality | కొన్నిసార్లు కొంచెం మెరుగు, కష్టమైన పనుల్లో ఎక్కువ స్థిరం | మామూలుగా చాలా దగ్గర, చిన్న తగ్గుదల ప్రమాదం కొంచెం ఎక్కువ |

నిజంగా చూస్తే మీ దగ్గర ఉన్న hardware, మీ పనికి చివరి బొట్టు quality ఎంత ముఖ్యం, ఈ రెండిటినీ తూచి ఎంచుకుంటారు. చాలా teams **4-bit తో మొదలుపెడతాయి** (QLoRA), అతి సులువు, చవక కాబట్టి. 4-bit తో కావాల్సిన quality రాకపోతేనే 8-bit కి, memory ఉంటే మామూలు 16-bit LoRA కి వెళ్తాయి.

---

## 11. Efficient GPU Utilization {#11-efficient-gpu-utilization}

> **ఒక్క మాటలో:** ఒకే GPU మీద train చేయాలంటే, memory తగ్గించే కొన్ని చిట్కాలు కలిపి వాడండి.

**Efficient GPU utilization** అంటే ఈ page లోని పద్ధతులని ఆలోచించి కలిపి, తక్కువ GPU resources నుంచి ఎక్కువ రాబట్టడం. ఇంకొన్ని పద్ధతులు కూడా తెలియడం మంచిది:

- **Gradient checkpointing:** కొంచెం ఎక్కువ computation సమయం ఇచ్చి, చాలా memory మిగుల్చుకుంటుంది. మామూలుగా training, forward pass మధ్య results ని చాలా దాస్తుంది, తర్వాత gradients లెక్కేయడానికి కావాలి కాబట్టి. Gradient checkpointing ముఖ్యమైన చోట్ల కొన్నిటినే దాచి, మిగతావి కావాల్సినప్పుడు **మళ్లీ లెక్కేస్తుంది**. Training కొంచెం slow అవుతుంది, తరచుగా 20–30% దాకా, కానీ memory బాగా తగ్గొచ్చు. (ముందు page లోని **model checkpoints** తో కలిపేసుకోకండి, అవి మొత్తం model ని save చేసిన photos.)
- **సరైన batch size ఎంచుకోవడం:** ముందు page hyperparameter section నుంచి. పెద్ద batches సమర్థంగా train అవుతాయి, కానీ memory ఎక్కువ కావాలి. మామూలు లక్ష్యం: GPU memory లో హాయిగా పట్టే అతి పెద్ద batch. ఇంకా పెద్ద batch ఫలితం కావాలంటే **gradient accumulation** (ఇది కూడా ముందు page లోదే).
- **Mixed precision:** ముందు page లో చూసినట్టు, training లెక్కల్లో ఎక్కువ భాగం 16-bit లో నడపడం.

ఒకే 24 GB GPU మీద 7-billion-parameter model ని fine-tune చేసే మామూలు recipe వీటిలో కొన్నిటిని కలుపుతుంది:

- QLoRA (4-bit base model, దానితో LoRA adapters).
- Gradient checkpointing.
- చిన్న batch size, దానితో gradient accumulation.
- Mixed precision.

ఈ page పెద్ద విషయం: model ని మొదటి నుంచి pretrain చేయడానికి కావాల్సిన భారీ infrastructure (Week 13 clusters) fine-tuning కి **అక్కర్లేదు**. PEFT, quantization, జాగ్రత్తగా memory వాడకం కలిపితే, కొన్నేళ్ల క్రితం కంటే ఇప్పుడు మామూలు developers కి, చిన్న teams కి నిజమైన fine-tuning చాలా దగ్గరైంది.

---

## 12. Fine-Tuning Best Practices {#12-fine-tuning-best-practices}

> **ఒక్క మాటలో:** ముందు prompting, RAG ప్రయత్నించండి. Fine-tune చేయాల్సిందే అంటే, LoRA లేదా QLoRA తో మొదలుపెట్టండి.

ఈ వారం రెండు fine-tuning pages ని ముగిస్తూ, మంచి అలవాట్లు చిన్నగా:

- **ముందు, అసలు fine-tuning కావాలా అని అడగండి.** Fine-tuning కావాలని team అనుకునేదాన్ని, మంచి prompt (Week 6) గానీ, బాగా design చేసిన RAG (Week 7) గానీ చాలా తక్కువ ఖర్చు, complexity తో తరచుగా చేసేయగలవు. అవి ముందు ప్రయత్నించండి. Prompting నమ్మకంగా ఇవ్వలేని ఒకేలాంటి ప్రవర్తన, style, format, లేదా ప్రత్యేక పనిలో మెరుగు కావాలంటే fine-tune చేయండి.
- **Dataset quality మీద గట్టిగా శ్రమ పెట్టండి.** ముందు page లో చెప్పినట్టు, జాగ్రత్తగా ఎంచిన చిన్న, మంచి dataset, పెద్ద చెత్త dataset ని నమ్మకంగా ఓడిస్తుంది.
- Full fine-tuning బదులు **మామూలుగా LoRA, QLoRA తో మొదలుపెట్టండి**. చాలా తక్కువ ఖర్చుతో full fine-tuning quality కి దగ్గరగా వస్తాయి, అందుకే చాలా పనులకి ఇదే సరైన మొదలు.
- **గట్టిగా evaluate చేయండి.** ఎప్పుడూ విడిగా validation set పక్కన పెట్టి, base model తో పోల్చండి. కొన్ని outputs కళ్లతో చూసి అంతా బాగుందనుకోకండి.
- **Overfitting గమనించండి.** Training data మీద అదరగొట్టి, కొత్త data మీద తడబడే model pattern నేర్చుకోలేదు, examples బట్టీ పట్టింది. Validation loss మీద కన్నేసి, checkpoints తో అతి మంచి version ఎంచుకోండి.
- **Fine-tuning ని tools లో ఒకటిగానే చూడండి**, మంత్రంలా కాదు. నిజమైన మంచి AI systems మంచి prompting, మంచి RAG, నిజంగా విలువ కలిపే చోట fine-tuning, గట్టి infrastructure అన్నిటినీ కలుపుతాయి.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **అసలు model ని కదపకండి, పక్కన చిన్న ముక్క train చేయండి. ఆ ఒక్క ఆలోచన fine-tuning ని అందరికీ అందుబాటులోకి తెచ్చింది.**

ఈ వారం ఇప్పటిదాకా fine-tuning అంటే model కి కొత్త **skills, formats, domains** నేర్పడం. తర్వాత **Human Feedback & Alignment** లో వేరే ప్రశ్న చూద్దాం: సాయపడేలా, నిజాయితీగా, safe గా, **జనం నిజంగా కోరుకునేలా** ప్రవర్తించడం model కి ఎలా నేర్పాలి?
