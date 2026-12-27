---
title: "Production AI Serving"
description: "ఖరీదైన GPUs ని busy గా ఉంచుతూ చాలామందికి models serve చేద్దాం: vLLM, SGLang, TensorRT-LLM, continuous batching, KV cache, quantization."
weight: 122
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో hardware చూశాం: GPUs, CUDA, memory. కానీ శక్తివంతమైన hardware ఉన్నంత మాత్రాన, చాలామంది నిజమైన users కి ఒకేసారి AI model ని సమర్థంగా serve చేయగలం అని కాదు.

ఈ page తీర్చే సమస్య ఇది. Language model ని మీ ఒక్కరి కోసం, ఒక్కో ప్రశ్న అడుగుతూ నడపడం సింపుల్. అదే model ని **production లో** నడపడం చాలా కష్టం. వేలమంది users ఒకేసారి, ఒక్కొక్కరిది ఒక్కో పొడవు request, మధ్యలో ఖరీదైన GPUs ఖాళీగా ఉండకుండా చూసుకోవాలి.

ఈ సమస్య చుట్టూ కట్టిన పని **production AI serving**. నిజమైన, live traffic చూసుకుంటూనే ఖరీదైన GPUs నుంచి వీలైనంత ఎక్కువ పని రాబట్టడానికి తయారుచేసిన ప్రత్యేక software (**serving engines**, **inference servers** అంటారు), తెలివైన పద్ధతులు అన్నీ కలిపి.

Hotel వంటగది అనుకోండి. మంచి వంట మాస్టారు (GPU) జీతం ఎక్కువ, అందుకే ఎప్పుడూ వండుతూ ఉండాలి, ఎదురుచూస్తూ కూర్చోకూడదు. Orders తీసుకోవడం, ఒకేసారి కొన్ని వంటలు వండటం, సిద్ధమైన plate ని వెంటనే బయటికి పంపడం, ఆ పద్ధతే production serving.

ఈ page వరుస గురించి ఒక మాట: మొదటి సగం ముఖ్యమైన serving tools (sections 1–7), రెండో సగం ఆ tools లోపల వాడే పద్ధతులు (sections 8–11). "KV cache" లాంటి మాట వివరించక ముందే కనిపిస్తే కంగారు పడకండి, ఈ page లోనే తర్వాత పూర్తిగా చూద్దాం.

---

## 1. vLLM {#1-vllm}

> **ఒక్క మాటలో:** Open models ని serve చేయడానికి ఎక్కువమంది మొదట ఎంచుకునేది vLLM. GPU memory ని చాలా తక్కువ waste చేస్తుంది.

Models ని సమర్థంగా serve చేసే tool గా vLLM ని Week 6 LLM APIs లో కొంచెం చూశాం. ఈరోజు ఎక్కువమంది వాడే, ఎక్కువ ప్రభావం చూపిన serving engines లో ఇది ఒకటి, కాబట్టి ఇంకా లోతుగా చూద్దాం.

vLLM కి పేరు తెచ్చిన కొత్త ఆలోచన **PagedAttention**. ఎందుకు ముఖ్యమో తెలియాలంటే అది తీర్చే సమస్య తెలియాలి. Model జవాబు రాసేటప్పుడు, ఒక్కో request కి పెరుగుతూ పోయే working data దాచుకోవాలి, దాన్ని **KV cache** అంటారు (section 9 లో). పాత పద్ధతులు ఒక్కో request కి GPU memory లో ఒక పెద్ద, విడిపోని block ని ముందే reserve చేసేవి, అది రాయగల **అతి పొడవైన** జవాబుకి సరిపోయేలా. చాలా requests అంత చోటు ఎప్పుడూ వాడవు. ఖరీదైన GPU memory చాలా వరకు reserve అయి, ఖాళీగా ఉండేది.

పెళ్లికి ఒక్కో కుటుంబం వస్తే, ఒకవేళ బంధువులంతా వస్తారేమో అని ఒక్కో కుటుంబానికి ఒక బంతి మొత్తం ఆపి ఉంచినట్టు.

PagedAttention operating systems memory చూసుకునే తీరు నుంచి ఒక ఆలోచన తీసుకుంది. KV cache ని చిన్న, ఒకే size ముక్కలుగా (**pages**) విడదీసి, ఎక్కడ ఖాళీ ఉంటే అక్కడ, **నిజంగా అవసరమైనప్పుడే** ఇస్తుంది. వచ్చినవాళ్లకి వచ్చినట్టు ఒక్కో ఆకు వేసినట్టు.

లాభం పెద్దది. Memory వృథా చాలా తగ్గి, అదే GPU ఒకేసారి ఇంకా ఎక్కువ requests చూసుకోగలదు, అంటే **throughput** (second కి serve చేసే మొత్తం requests) చాలా పెరుగుతుంది. vLLM open-source, ఉచితం, మొదలుపెట్టడం కూడా సులువే. Hugging Face నుంచి download చేసిన model ని తరచుగా ఒక్క command తో serve చేయొచ్చు. అందుకే production లో open-source language models కి చాలామంది ముందు ఎంచుకునేది vLLM.

---

## 2. TensorRT {#2-tensorrt}

> **ఒక్క మాటలో:** TensorRT train అయిన model ని NVIDIA GPUs మీద ఇంకా fast గా నడుపుతుంది, బదులుగా setup పని ఎక్కువ.

**TensorRT** అనేది train అయిన AI models ని NVIDIA GPUs మీద వీలైనంత fast గా నడపడానికి NVIDIA ఇచ్చే toolkit. తర్వాత section లోని TensorRT-LLM కి కింద ఉండే పునాది ఇదే. Language models మాత్రమే కాదు, చాలా రకాల models తో పనిచేస్తుంది.

అసలు ఆలోచన: model పూర్తిగా train అయ్యాక, **అది నడవబోయే ఆ hardware కోసమే ఇంకా మెరుగు చేయొచ్చు**. ఉదా. TensorRT:

- **విడివిడి పనులు కొన్నిటిని ఒకటిగా కలుపుతుంది** ("layer fusion" అంటారు), మధ్యలో data ని memory కి అటూ ఇటూ తిప్పక్కర్లేదు.
- Result కి పెద్దగా తేడా రాని చోట కొన్ని లెక్కలకి **తక్కువ precision వాడుతుంది** (quantization కి సంబంధం, section 11).

Train అయిన model ని తీసుకుని, ఆ hardware కి సరిపోయే, మెరుగు చేసిన రూపంగా మళ్లీ కడుతుంది. దాన్ని **engine** అంటారు, NVIDIA chips మీద చాలా fast గా నడుస్తుంది.

దీనికి బదులు పోయేది **వెసులుబాటు, setup శ్రమ**. Engine కట్టడానికి ముందే జాగ్రత్తగా settings పెట్టాలి. వచ్చేది ఆ GPU రకానికి, ఆ model settings కే కట్టుబడి ఉంటుంది. ఒకరి కొలతలకి కుట్టించిన చొక్కా లాంటిది: వాళ్లకి సరిగ్గా సరిపోతుంది, వేరేవాళ్లకి కాదు. అందుకే vLLM లా "model చూపించి నడిపేయ్" అనే tool కాదు. ఏ model, ఏ hardware అని team తేల్చేసుకున్నాక, setup కి సమయం పెట్టడానికి సిద్ధంగా ఉంటే, చివరి బొట్టు performance దాకా పిండటానికి మంచిది.

---

## 3. TensorRT-LLM {#3-tensorrt-llm}

> **ఒక్క మాటలో:** TensorRT-LLM కూడా అదే ఆలోచన, language models కోసం.

**TensorRT-LLM** అంటే **పెద్ద language models** కోసమే తయారుచేసిన TensorRT.

TensorRT ఇచ్చేవన్నీ ఉంటాయి, వాటి మీద language models పనిచేసే తీరుకి తగ్గ మెరుగులు కలుపుతుంది. ఉదా. బాగా వేగంగా చేసిన KV cache handling (section 9), speculative decoding (section 10) లాంటి పద్ధతులకి support. లక్ష్యం TensorRT దే: NVIDIA hardware నుంచి వీలైనంత ఎక్కువ performance, ఇప్పుడు LLMs మీద దృష్టితో.

నిజంగా చూస్తే, **పూర్తిగా NVIDIA hardware తోనే ఉండాలని** నిర్ణయించుకున్న, కష్టమైన setup కి know-how, సమయం ఉన్న teams మామూలుగా TensorRT-LLM ఎంచుకుంటారు. మామూలుగా దీనికి vLLM కంటే ఎక్కువ పని ఉంటుంది. కొత్త versions నేరుగా PyTorch మీద నడుస్తాయి, కాబట్టి "ముందు engine build చేయాలి" అనే పాత పద్ధతి కంటే ఇప్పుడు సులువు. బదులుగా NVIDIA GPUs మీద దొరికే అతి మంచి performance మామూలుగా వస్తుంది. ఖర్చు: ఎక్కువ complexity, NVIDIA ecosystem కి ఇంకా గట్టిగా కట్టుబడిపోవడం.

---

## 4. Ollama {#4-ollama}

> **ఒక్క మాటలో:** Ollama మీ laptop లో చాలా బాగుంటుంది, వేల మంది users కి serve చేయడానికి కాదు.

Models ని **మీ సొంత computer మీదే** నడిపే tool గా Ollama ని Week 6 LLM APIs లో చూశాం. ఈ page లోని production tools మధ్య ఇది ఎక్కడ సరిపోతుందో స్పష్టంగా చూద్దాం.

ఇక్కడి మిగతా tools (vLLM, TensorRT-LLM, SGLang, ఇంకా) **ఒకేసారి చాలామంది users** కి సమర్థంగా serve చేయడానికి కట్టారు. Ollama దృష్టి వేరు: **ఒకరి సొంత machine మీద సులువుగా వాడటం**. Install చాలా సింపుల్, ఒక్క command తో model download అయి నడుస్తుంది. Local development, ప్రయోగాలు, సొంత వాడకానికి చాలా బాగుంటుంది. కానీ ఒకేసారి చాలామంది users ఉన్న production application కి మామూలుగా ఇది సరైన tool **కాదు**.

కొత్తవాళ్లు ఎక్కువగా ఇక్కడే తికమక పడతారు. ఒక పనికి బాగున్న tool, వేరే పనికి కూడా బాగుంటుందని కాదు. Ollama, vLLM రెండూ "AI model ని నడుపుతాయి", కానీ మీ ఒక్కరి కోసం నడపడం, వేలమందికి serve చేయడం చాలా వేరు పనులు. ఇంటి వంటగది, hotel వంటగది తేడా: రెండిట్లోనూ వండుతారు, కానీ వేరు వేరు స్థాయిలకి కట్టినవి.

---

## 5. Hugging Face TGI {#5-hugging-face-tgi}

> **ఒక్క మాటలో:** TGI మొదట్లో చాలామందికి ఇష్టమైనది. కొత్త projects కి vLLM లేదా SGLang ఎంచుకోండి.

**TGI** (Text Generation Inference) Hugging Face production serving framework. దాని చరిత్ర, ఇప్పటి పరిస్థితి రెండూ తెలియడం మంచిది.

ఎక్కువమంది వాడిన మొదటి language model serving engines లో TGI ఒకటి. Hugging Face సొంత products కొన్నిటిని నడిపింది. మామూలు Python code నుంచి model ని పిలవడం బదులు, సరిగ్గా మెరుగు చేసిన serving వైపు industry ని నడిపించడానికి సాయపడింది. Hugging Face models ecosystem తో బాగా కలిసిపోతుంది.

కానీ ఇప్పుడు ముఖ్యంగా తెలియాల్సిన మార్పు ఉంది. Hugging Face, December 2025 లో TGI ని **maintenance mode** లోకి మార్చింది. ఇప్పుడు చిన్న bug fixes మాత్రమే వస్తాయి, కొత్త features రావు. కొత్త projects కి Hugging Face తనే **vLLM లేదా SGLang** వాడమంటోంది. దీని వల్ల, కొత్త model architectures కి TGI support రాదు. vLLM, SGLang అయితే కొత్త models వచ్చిన కొద్దిరోజులకే మామూలుగా support ఇస్తాయి.

ఇప్పటికే బాగా test చేసి నడుస్తున్న TGI అలాగే నడవొచ్చు, కానీ కొత్త project మామూలుగా vLLM గానీ, SGLang గానీ ఎంచుకోవాలి. ఈ రంగం గురించి ఇది మంచి పాఠం కూడా: **tools తొందరగా లేస్తాయి, తొందరగా పడతాయి**. Production కి ఒక tool ని ఖాయం చేసే ముందు ఎప్పుడూ ఇప్పటి, కొత్త సమాచారం చూడండి.

---

## 6. SGLang {#6-sglang}

> **ఒక్క మాటలో:** చాలా requests ఒకే text తో మొదలైతే (chat, agents లాంటివి) SGLang బలం కనిపిస్తుంది.

**SGLang** తొందరగా పేరు తెచ్చుకున్న కొత్త serving framework. దీని అసలు పద్ధతి **RadixAttention**. ఇప్పుడు చాలా మామూలైన ఒక రకం పనికి ఇది ప్రత్యేకంగా మంచిది: **చాలా turns ఉన్న సంభాషణలు, RAG applications, AI agents**. వీటన్నిటిలో prompt చాలా భాగం ఒక request నుంచి ఇంకోదానికి **మళ్లీ అదే** వస్తుంది.

అసలు విషయం ఇదిగో. చాలా turns ఉన్న chat లో, ఒక్కో కొత్త request లో ఇప్పటిదాకా మాట్లాడినదంతా, దానితో పాటు ఒక కొత్త message ఉంటుంది. Agent లో ఒక్కో step లో అదే system prompt, పెరుగుతున్న history, దానితో ఒక కొత్త tool result. కొత్త prompt లో ఎక్కువ భాగం, system కాసేపటి క్రితమే చూసిందే. RadixAttention **అందరికీ ఒకేలా ఉన్న prompt మొదటి భాగాల** (prefixes) results ని దాచి, మళ్లీ వాడుకుంటుంది. ప్రతిసారీ అదే పని మొదటి నుంచి చేయక్కర్లేదు. పొద్దున్నే ఒకసారి రుబ్బిన పిండితో రోజంతా దోసెలు వేసినట్టు.

ఉదా. 1,000 requests అన్నీ అదే 2,000-token system prompt తో మొదలైతే, SGLang ఆ system prompt ని ఒక్కసారి process చేసి, ఆ result ని 1,000 కీ వాడొచ్చు.

ఇలా context పంచుకునే పనుల్లో SGLang, vLLM ని దాటొచ్చని, కొన్నిసార్లు మంచి తేడాతోనే అని benchmarks చెప్తున్నాయి. కానీ results పని బట్టి, hardware బట్టి మారతాయి. మామూలు chat serving కి రెండూ తరచుగా దాదాపు సమానం, vLLM కూడా తన సొంత prefix caching కలిపింది.

గుర్తుంచుకోవాల్సింది: ఈ course అంతా చూసిన chat, RAG, agent applications కి, అంటే prompt content చాలా మళ్లీ మళ్లీ వచ్చే చోట, SGLang చాలా మంచి ఎంపిక.

---

## 7. LMDeploy {#7-lmdeploy}

> **ఒక్క మాటలో:** LMDeploy దృష్టి ఎక్కువ throughput మీద, ముఖ్యంగా కుదించిన (quantized) models కి.

**LMDeploy** InternLM project నుంచి వచ్చిన serving, model-compression toolkit. దీని అసలు engine పేరు **TurboMind**. దృష్టంతా **ఒక్కో GPU నుంచి వీలైనంత ఎక్కువ throughput** మీద, ముఖ్యంగా **quantized** models (section 11) serve చేసేటప్పుడు.

ఈ page రెండో సగంలోని పద్ధతులకి LMDeploy తన సొంత versions వాడుతుంది: "persistent batching" (continuous batching లాంటిదే, section 8), blocks తో KV cache management (section 9). కొన్ని benchmarks లో vLLM కంటే ఎక్కువ throughput చూపించింది, ముఖ్యంగా కొన్ని పేరున్న model families 4-bit quantized versions కి.

**Quantized models** నుంచి వీలైనంత ఎక్కువ సమర్థత కావాలనుకునే teams కి LMDeploy సరిపోతుంది. అసలు models కంటే చాలా తక్కువ memory, లెక్కలు వాడేలా చిన్నవి చేసిన models ఇవి, బదులుగా quality లో చిన్న, మామూలుగా పర్వాలేదనిపించే తగ్గుదల. ఈ page లోని చాలా tools లాగే ఇదీ ఒక బేరం: కొంచెం ఎక్కువ setup, తక్కువ పరిధి ఒప్పుకుంటే, ఆ పనిలో అతి మంచి performance.

---

## 8. Continuous Batching {#8-continuous-batching}

> **ఒక్క మాటలో:** కొత్త requests వెంటనే batch లో చేరతాయి, పూర్తయినవి వెళ్లిపోతాయి. GPU ఖాళీగా ఆగదు.

ఇప్పుడు ఈ tools ని fast చేసే పద్ధతులు చూద్దాం. **Continuous batching** (**in-flight batching** అని కూడా అంటారు) అతి ముఖ్యమైన వాటిలో ఒకటి. సాదాగా చేసేదానికంటే serving engines ఎందుకు అంత fast గా ఉంటాయో చాలా వరకు ఇదే చెప్తుంది.

ముందు కొంచెం వెనక్కి. ముందు page లో చూసినట్టు, చాలా data మీద ఒకే లెక్క ఒకేసారి చేసేటప్పుడే GPUs బాగా పనిచేస్తాయి. Serving లో అంటే, చాలా users requests ని **కలిపి**, ఒక **batch** గా process చేయడం.

ఇబ్బంది ఏంటంటే, requests వేరు వేరు సమయాల్లో వస్తాయి, వేరు వేరు సమయాల్లో అయిపోతాయి. ఒక user కి ఒక్క line జవాబు కావాలి, ఇంకొకరికి 2,000 మాటల essay. పాత పద్ధతి, **static batching**, కొన్ని requests ని ఒక batch గా పోగుచేసి, దానిలో **ప్రతి** request అయ్యేదాకా తర్వాత batch మొదలుపెట్టదు. చిన్న requests అయిపోయి కూర్చుంటాయి, కొత్తవి line లో ఆగుతాయి, GPU అతి నెమ్మదిగా ఉన్నదాని కోసం ఎదురుచూస్తుంది.

**Continuous batching** వేరుగా పనిచేస్తుంది:

- చోటు దొరకగానే కొత్త requests నడుస్తున్న batch లో **చేరతాయి**.
- అయిపోయిన requests వెంటనే **వెళ్లిపోతాయి**, చోటు ఖాళీ అవుతుంది.
- అందరూ కలిసి అయ్యేదాకా batch ఎప్పుడూ ఆగదు.

Bus కి, escalator కి ఉన్న తేడా. Static batching లో bus, ప్రతి ప్రయాణికుడూ దిగేదాకా కొత్తవాళ్లని ఎక్కించుకోవడానికి తిరిగి రాదు. Continuous batching escalator లాంటిది: జనం ఎక్కుతూ దిగుతూ ఉంటారు, అది ఎప్పుడూ ఆగదు.

దీని వల్ల GPU ఎప్పుడూ busy గా ఉంటుంది. ఒక్కో request కి model ని పిలవడం కంటే vLLM లాంటి engines అంత సమర్థంగా ఉండటానికి అతి పెద్ద కారణాల్లో ఇది ఒకటి.

---

## 9. KV Cache {#9-kv-cache}

> **ఒక్క మాటలో:** KV cache అంటే ముందు tokens గురించి model రాసుకున్న notes. టైమ్ ఆదా, కానీ GPU memory వాడుతుంది.

**KV cache** (key-value cache) అంటే language model జవాబు రాసేటప్పుడు దాచుకునే working data. Serve చేసేటప్పుడు GPU memory ఎందుకు అంత పెద్ద అడ్డంకి అవుతుందో ఇది అర్థమైతే తెలుస్తుంది.

లెక్కల్లోకి లోతుగా వెళ్లకుండా ఆలోచన చూద్దాం. Model జవాబుని **ఒక్కో token** రాస్తుంది. ఒక్కో కొత్త token ఎంచుకోవడానికి, ముందు వచ్చిన **అంతా** చూడాలి: prompt మొత్తం, ఇప్పటిదాకా తను రాసిన ప్రతి token. ప్రతి కొత్త token కి అదంతా మొదటి నుంచి లెక్కేస్తే చాలా వృథా. అందుకే model ముందు tokens అన్నిటికీ కొన్ని మధ్య values (attention లెక్కల్లోని "keys", "values") **దాచుకుని**, మళ్లీ వాడుకుంటుంది. ఆ దాచిన నిల్వే KV cache. పెద్ద లెక్క చేసేటప్పుడు మధ్యలో వచ్చిన మొత్తాలని పక్కన రాసుకున్నట్టు.

చిక్కు ఏంటంటే, KV cache నిజమైన GPU memory వాడుతుంది, సంభాషణలో **ప్రతి token తోనూ పెరుగుతుంది**. ఒకేసారి serve చేస్తున్న ప్రతి request కి కూడా పెరుగుతుంది. ఒక్క పొడవైన సంభాషణకే వందల megabytes, కొన్నిసార్లు gigabytes KV cache కావొచ్చు. vLLM PagedAttention (section 1) సమర్థంగా చూసుకునే సమస్య సరిగ్గా ఇదే, memory అయిపోకుండా ఒక GPU ఎక్కువమంది users కి serve చేసేలా.

**పొడవైన సంభాషణలు, పొడవైన జవాబులు serve చేయడానికి ఎక్కువ ఖర్చు** ఎందుకో కూడా KV cache hardware భాషలో చెప్తుంది: ఎక్కువ memory తీసుకుంటాయి, ఎక్కువసేపు పట్టుకుని ఉంటాయి.

---

## 10. Speculative Decoding {#10-speculative-decoding}

> **ఒక్క మాటలో:** చిన్న model తర్వాత కొన్ని words ఊహిస్తుంది, పెద్ద model వాటిని ఒకేసారి check చేస్తుంది.

Model ఏం రాస్తుందో మార్చకుండా, జవాబు తొందరగా రాసేలా చేసే తెలివైన పద్ధతి **speculative decoding**.

మామూలుగా పెద్ద model జవాబుని **ఒక్కో token** రాయాలి, ఒక్కో token ముందున్నవాటి మీద ఆధారపడుతుంది. ప్రతి token కి పెద్ద model మొత్తం ఒకసారి నడవాలి, అందుకే ఈ పద్ధతి నెమ్మది.

Speculative decoding పెద్ద model పక్కన ఒక **చిన్న, fast "draft" model** పెడుతుంది:

1. Draft model తర్వాత వచ్చే కొన్ని tokens ని తొందరగా **ఊహిస్తుంది**, ఐదు అనుకోండి.
2. పెద్ద model ఒకే pass లో **ఆ ఐదు ఊహలనీ ఒకేసారి check చేస్తుంది**.
3. మొదటి తప్పు ఊహ దాకా ఉన్నవన్నీ **ఒప్పుకుంటుంది**. మొదటి తప్పు దగ్గర పెద్ద model తన సొంత token వాడుతుంది.
4. అక్కడి నుంచి మళ్లీ మొదలు.

ఐదు tokens ని ఒకే pass లో check చేయడానికి, ఒక token రాయడానికి పట్టే సమయం దాదాపు ఒకటే. వేగం అక్కడి నుంచే వస్తుంది. Draft model బాగా ఊహిస్తే, మామూలు మాటలు, code boilerplate లాంటి ఊహించగల text కి ఇది తరచుగా జరుగుతుంది, దాదాపు ఒక token ధరకి కొన్ని tokens వస్తాయి.

Junior తర్వాత వాక్యం రాసి ఇస్తే, senior editor ఒక్క చూపులో ఒప్పుకున్నట్టు. ప్రతి మాట editor తనే రాయడం కంటే చాలా తొందర, చివరి మాట మాత్రం editor దే.

ముఖ్యంగా, సరైన check తో కడితే speculative decoding output **quality ని మార్చదు**. ప్రతి token ని ఇంకా పెద్ద model నిర్ణయిస్తుంది. అతి చెడ్డ పరిస్థితిలో, draft model తప్పు ఊహిస్తూనే ఉంటే, వేగం పెద్దగా పెరగదు, అంతే.

---

## 11. Model Quantization {#11-model-quantization}

> **ఒక్క మాటలో:** Quantization ఒక్కో number ని తక్కువ bits లో దాస్తుంది. Model చిన్నదవుతుంది, చాలాసార్లు fast కూడా.

Quantization ఈ page లో చాలాసార్లు వచ్చింది, ఇప్పుడు దాన్నే విడిగా చూద్దాం. **Quantization** అంటే model parameters ని అసలుదానికంటే **ఒక్కో number కి తక్కువ bits** తో దాచడం.

ఆలోచన సింపుల్. Model parameters మామూలుగా మంచి precision తో ఉంటాయి, ఎక్కువగా ఒక్కో number కి 16 bits. Quantization వాటిని 8 bits, 4 bits లాంటి తక్కువ precision కి మారుస్తుంది. 3.14159265 ని 3.14 గా రాసినట్టు: కొంచెం precision పోతుంది, కానీ number అసలుదానికి చాలా దగ్గరే.

Memory ఎంత మిగులుతుందో సులువుగా కనిపిస్తుంది. 7-billion-parameter model కి:

| Precision | Parameter కి bytes | Parameters కి memory |
|---|---|---|
| 16-bit | 2 | ~14 GB |
| 8-bit | 1 | ~7 GB |
| 4-bit | 0.5 | ~3.5 GB |

లాభం:

- Quantized model **చాలా తక్కువ GPU memory** తీసుకుంటుంది. ఖరీదైన data-center GPU కావాల్సిన model చాలా చవకైనదానిలో పట్టొచ్చు.
- తరచుగా **ఇంకా fast** గా నడుస్తుంది, కదిలించాల్సిన data తక్కువ కాబట్టి.

బదులుగా output **quality కొంచెం తగ్గొచ్చు**. బాగా design చేసిన quantization పద్ధతులు, తెలిసీ తెలియనంత తగ్గుదలతోనే memory, వేగం బాగా ఆదా చేస్తాయి, అందుకే ఎక్కువమంది వాడతారు. చవకైన hardware మీద పెద్ద, మంచి models నడపొచ్చు, లేదా అదే hardware తో ఎక్కువ users కి serve చేయొచ్చు. ఎప్పటిలాగే, దాని మీద ఆధారపడే ముందు quantized model ని మీ సొంత పని మీద test చేయండి.

---

## 12. AI Serving Optimization {#12-ai-serving-optimization}

> **ఒక్క మాటలో:** మీ పనికి సరిపోయే serving engine ఎంచుకోండి, తర్వాత పైన చూసిన పద్ధతులు కలపండి.

చివరిగా ఈ పద్ధతులన్నిటినీ ఒక పనికొచ్చే బొమ్మలో కలుపుదాం.

మంచి serving optimization అంటే ఒక్కదాని మీద ఆధారపడకుండా చాలా పద్ధతులని **కలపడం**:

- **మీ పనికి సరైన serving engine ఎంచుకోండి:**
  - **vLLM:** గట్టి, అన్నిటికీ సరిపోయే మొదటి ఎంపిక.
  - **SGLang:** chat, RAG, agents లాంటి prompts లో చాలా content ఒకేలా ఉన్నప్పుడు అదిరిపోతుంది.
  - **TensorRT-LLM:** setup శ్రమ పెట్టడానికి సిద్ధంగా ఉన్న teams కి, NVIDIA hardware మీద అతి మంచి performance.
  - **LMDeploy:** quantized models కి వీలైనంత ఎక్కువ throughput.
  - **Ollama:** local development కి, production కి కాదు.
- **అర్థం ఉన్నచోట quantize చేయండి**, quality లో చిన్న తగ్గుదలతో memory, ఖర్చు తగ్గుతాయి.
- GPUs ని busy గా ఉంచడానికి **continuous batching, సమర్థమైన KV cache management మీద ఆధారపడండి**. కొత్త engines ఇవి మీ కోసం చేసేస్తాయి, అవి వాడాలి అనడానికి పెద్ద కారణం అదే.
- జవాబు వేగం ముఖ్యమైన చోట **speculative decoding ఆలోచించండి**, quality తగ్గకుండా రాసే వేగం పెంచుతుంది.

పెద్ద విషయం: model ని పెద్ద స్థాయిలో సమర్థంగా serve చేయడం విడిగా ఒక engineering పని. ఈ course లో చూసిన prompting, RAG, agents అంత ముఖ్యం. కింద serving పొర సరిగ్గా లేకపోతే, అద్భుతమైన AI application కూడా చిరాకు తెప్పించేంత slow గా ఉండి, అవసరం కంటే చాలా ఎక్కువ ఖర్చవ్వొచ్చు.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **GPU ని ఎప్పుడూ busy గా ఉంచండి, memory ని వృథా చేయకండి. ఈ page లోని ప్రతి పద్ధతీ ఆ రెండిటి కోసమే.**

ఇప్పటిదాకా ఎక్కువగా ఒక GPU, లేదా ఒకే machine మీద కొన్ని అనుకున్నాం. తర్వాత **Distributed AI Infrastructure** లో ఒక పనికి **చాలా machines** కలిసి కావాల్సి వస్తే ఏం జరుగుతుందో చూద్దాం.
