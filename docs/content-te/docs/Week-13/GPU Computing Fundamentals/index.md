---
title: "GPU Computing Fundamentals"
description: "AI కి GPUs ఎందుకు కావాలి: CPU vs GPU, CUDA, GPU memory లెక్కలు, tensor cores, driver పొరలు, NCCL, GPU scheduling."
weight: 121
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఇప్పటిదాకా మాట్లాడిన RAG, agents, LLMOps, security, వీటన్నిటి కింద ఎక్కడో నిజమైన hardware models ని నడిపే బరువు పని చేస్తోందని అనుకున్నాం. Week 13 లో చివరికి bonnet ఎత్తి, hardware స్థాయిలో ఏం జరుగుతోందో చూద్దాం.

ఈ వారంలో నాలుగు భాగాలు:

1. **GPU computing fundamentals** (ఈ page): hardware, దాన్ని వాడేలా చేసే software పొరలు.
2. **Production AI serving:** చాలామంది users కి models ని సమర్థంగా serve చేసే tools, పద్ధతులు.
3. **Distributed AI infrastructure:** చాలా machines, GPUs ని కలిపి పనిచేయించడం.
4. **GPU cluster operations, AI FinOps:** cluster ని న్యాయంగా పంచుకోవడం, ఆరోగ్యంగా ఉంచడం, ఖర్చు అదుపులో పెట్టడం.
5. **Deploying an LLM on Kubernetes:** ఒక నిజమైన model తో step by step అన్నీ కలపడం.

ఈ page లో దాదాపు అన్నిటినీ వివరించే ఒక్క నిజం ఇది. పెద్ద language models ని train చేయడం, నడపడం అంటే **లెక్కలేనన్ని సింపుల్ లెక్కలు**, ఎక్కువగా గుణించడం, కూడటం, కోట్ల సార్లు మళ్లీ మళ్లీ. మామూలు computer processors శక్తివంతమైనవే, ఏ పనైనా చేస్తాయి, కానీ ఇలా ఒకే పని మళ్లీ మళ్లీ చేయడానికి అవి సరైన tool కాదు. వేరే రకం processor, **GPU**, దీనిలో చాలా చాలా మెరుగు. ఎందుకో అర్థమైతే ఈ వారం మొత్తానికి పునాది పడినట్టే.

---

## 1. AI Infrastructure Overview {#1-ai-infrastructure-overview}

> **ఒక్క మాటలో:** AI infrastructure అంటే అంతస్తులు: కింద hardware, మధ్యలో drivers, libraries, పైన మీ code.

AI models ని పెద్ద స్థాయిలో train చేసి, నడపడానికి కావాల్సిన hardware, దానికి తోడు software, మొత్తం కలిపి AI infrastructure. కింద లెక్కలు చేసే chips నుంచి, hardware వివరాలన్నీ తెలియకుండానే developer AI code రాయనిచ్చే software దాకా.

దీన్ని **పొరల దొంతర** లా ఊహించుకోండి, ఒక్కో పొర కింద పొర మీద కడుతుంది:

```
┌─────────────────────────────────────────────┐
│ Your AI code (training scripts, apps)       │
├─────────────────────────────────────────────┤
│ Frameworks: PyTorch, TensorFlow             │
├─────────────────────────────────────────────┤
│ Libraries: CUDA toolkit, cuDNN, NCCL        │
├─────────────────────────────────────────────┤
│ NVIDIA driver                               │
├─────────────────────────────────────────────┤
│ Hardware: GPUs, memory, networking          │
└─────────────────────────────────────────────┘
```

- **Hardware (అడుగు పొర):** ప్రత్యేకమైన processors, వాటి memory, machines ని కలిపే networking.
- **Low-level software:** programs ఆ hardware ని నిజంగా వాడేలా చేసే driver, libraries. ఒక్కొక్కటి ఈ page లో తర్వాత చూద్దాం.
- **Frameworks:** PyTorch, TensorFlow లాంటి tools. చాలా AI developers రోజూ ఈ స్థాయిలోనే పనిచేస్తారు, కింద ఏముందో పెద్దగా ఆలోచించరు.

ఎందుకు ముఖ్యం? ఒక్కో పొరలో తీసుకునే నిర్ణయాలే model **ఎంత fast** గా train అవుతుంది, నడపడానికి **ఎంత ఖర్చు**, **ఎంతమంది users** కి serve చేయగలదు అని నేరుగా నిర్ణయిస్తాయి. ఈ పొరలు అర్థమైన team, ఏ hardware కొనాలి, అద్దెకి తీసుకోవాలి, ఎలా పెట్టాలి అని చాలా మంచి నిర్ణయాలు తీసుకుంటుంది. అర్థం కాని black box లా చూసే team కి అది కుదరదు.

---

## 2. GPU Architecture {#2-gpu-architecture}

> **ఒక్క మాటలో:** GPU వేల చిన్న లెక్కలని ఒకేసారి చేస్తుంది. AI కి కావాల్సింది సరిగ్గా అదే.

**GPU** అంటే Graphics Processing Unit. AI కి ఇంత ముఖ్యం ఎందుకు అయిందో తెలియాలంటే, ఎక్కడి నుంచి వచ్చిందో చూడాలి. GPUs ని మొదట **video games, graphics** కోసం తయారుచేశారు. కదిలే బొమ్మ smooth గా చూపించాలంటే, computer screen మీద లక్షల pixels రంగుని ప్రతి second కి పదుల సార్లు లెక్కేయాలి.

అసలు విషయం ఇక్కడ ఉంది. ఒక pixel రంగు లెక్క **చిన్నది, సింపుల్**. ముఖ్యంగా, ఒక pixel లెక్క మామూలుగా **వేరే pixel మీద ఆధారపడదు**. అంటే ఈ లక్షల లెక్కలు ఒకదాని తర్వాత ఒకటి కాకుండా **ఒకేసారి, parallel గా** జరగొచ్చు.

GPU designers తమ chips ని ఈ ఆలోచన చుట్టూనే కట్టారు:

- **CPU** లో కొన్నే, కానీ చాలా శక్తివంతమైన cores ఉంటాయి.
- **GPU** లో **వేల** చిన్న, సింపుల్ cores ఉంటాయి, అన్నీ ఒకేసారి పనిచేస్తాయి.

AI ది కూడా సరిగ్గా ఇదే స్వభావం. Neural network లోపల అసలు పని **matrix multiplication**: పెద్ద పెద్ద numbers grids ని గుణించడం. Pixels గీయడం లాగే, ఇది కూడా parallel గా జరగగల, ఒకదానితో ఒకటి సంబంధం లేని చిన్న లెక్కలుగా విడిపోతుంది. Games కోసం తయారైన GPUs, AI కి ఇంత బాగా సరిపోవడానికి కారణం అదే.

---

## 3. CPU vs GPU {#3-cpu-vs-gpu}

> **ఒక్క మాటలో:** రకరకాల, step-by-step పనులకి CPU. అదే చిన్న లెక్క లక్షల సార్లు చేయాలంటే GPU.

ఏ పనికి ఏది వాడాలో తెలియడం AI infrastructure అర్థం చేసుకోవడంలో ముఖ్యమైన భాగం. రెండిటినీ నేరుగా పోల్చి చూద్దాం.

**CPU** (Central Processing Unit) computer కి అన్ని పనులు చేసే "మెదడు". రకరకాల పనులు, క్లిష్టమైన steps ఒకదాని తర్వాత ఒకటి చేయడానికి design చేశారు. మామూలు CPU లో కొన్ని శక్తివంతమైన cores ఉంటాయి (తరచుగా 4 నుంచి 64 మధ్య, పెద్ద servers లో ఇంకా ఎక్కువ). ఒక్కో core క్లిష్టమైన, రకరకాల logic చూసుకుని, తొందరగా నిర్ణయాలు తీసుకోగలదు.

**GPU** లో వేల కొద్దీ చాలా సింపుల్ cores ఉంటాయి. అన్నీ ఒకే రకం సింపుల్ లెక్కని, చాలా data మీద, మళ్లీ మళ్లీ, ఒకేసారి చేయడానికి సిద్ధం చేసినవి.

ఇలా చూడండి:

- **CPU** అంటే ఇద్దరు ముగ్గురు పెద్ద experts ఉన్న చిన్న team. ఒక్కొక్కరూ రకరకాల కష్టమైన సమస్యలని ఒకదాని తర్వాత ఒకటి తీర్చగలరు.
- **GPU** అంటే వేలమంది ఉన్న పెద్ద గుంపు. ఒక్కొక్కరికీ సింపుల్ కూడికలే వచ్చు, కానీ అందరూ ఒకే క్షణంలో చేయగలరు.

ఒక్క చిక్కు puzzle తీర్చాలంటే experts గెలుస్తారు. పది లక్షల జతల numbers కూడాలంటే గుంపు సులువుగా గెలుస్తుంది.

అంటే:

- website logic, operating system నడపడం లాంటి **క్లిష్టమైన, రకరకాల, step-by-step** పనికి **CPU** మంచిది.
- AI model ని train చేయడం, నడపడం లాంటి **ఒకే సింపుల్ లెక్కని లెక్కలేనన్ని సార్లు** చేసే పనికి **GPU** చాలా fast, తరచుగా పదుల రెట్లు, అంతకంటే ఎక్కువ.

నిజంగా రెండూ కలిసి పనిచేస్తాయి. CPU మొత్తం program నడుపుతూ, బరువైన లెక్కలని GPU కి అప్పగిస్తుంది.

---

## 4. CUDA Fundamentals {#4-cuda-fundamentals}

> **ఒక్క మాటలో:** మీ code GPU ని వాడుకునేలా చేసే NVIDIA software నే CUDA.

GPUs AI కి మంచివని తెలియడం ఒక విషయం. కానీ మీ AI code ని ఎలా నడపాలో GPU కి తనంతట తనకి తెలియదు. **CUDA** (మొదట్లో Compute Unified Device Architecture కి short form) అనేది **NVIDIA** తయారుచేసిన platform. AI కి GPUs తయారుచేసేవాళ్లలో ఇప్పుడు NVIDIA దే పెద్ద చేయి. GPU parallel hardware ని పూర్తిగా వాడుకునే code రాయడానికి CUDA developers కి సాయపడుతుంది.

CUDA తీర్చే సమస్య ఇది. ఒక పనిని వేల cores మధ్య సరిగ్గా పంచి, తర్వాత results అన్నీ కలిపే code రాయడం, CPU కి step-by-step code రాయడం కంటే వేరు, కష్టం కూడా. Chip లోపలి ప్రతి వివరం తెలియకుండానే ఇలాంటి parallel code రాయడానికి CUDA ఒక పద్ధతి, మంచి documentation ఇస్తుంది.

AI industry మొత్తంలో CUDA చాలా ముఖ్యమైపోయింది:

- PyTorch లాంటి పెద్ద AI frameworks చాలా వరకు CUDA support తోనే కట్టారు.
- ప్రపంచంలోని చాలా AI code, tools, CUDA ఉందనే అనుకుంటాయి.

NVIDIA GPUs AI లో ముందుండటానికి పెద్ద కారణం ఇదే. Hardware బాగుండటం మాత్రమే కాదు (బాగుంటుంది కూడా). CUDA, దాని చుట్టూ ఉన్న tools, libraries industry software అంతా లోతుగా పాతుకుపోయాయి. AMD GPUs కి AMD ఇచ్చే ROCm platform లాంటి వేరే దారులు ఉన్నాయి, కానీ CUDA చాలా ముందు మొదలైంది.

---

## 5. CUDA Cores {#5-cuda-cores}

> **ఒక్క మాటలో:** CUDA cores అంటే GPU లో ఉన్న చిన్న చిన్న పనివాళ్లు. ఎక్కువ ఉంటే మామూలుగా fast, కానీ అదొక్కటే కాదు.

**CUDA cores** అంటే NVIDIA GPU లోపల నిజంగా ఉండే ఒక్కో processing unit. CUDA అనే software platform, మీ code ని వాడనిచ్చే అసలు hardware ఇదే.

CPU vs GPU లో చెప్పిన "వేలమంది సింపుల్ పనివాళ్లు" నిజ రూపం ఇదే. కొత్త, పెద్ద NVIDIA GPU లో model బట్టి **పది వేలకి** పైగా CUDA cores ఉండొచ్చు. ఒక్కొక్కటి విడిగా సింపుల్, అంత శక్తి ఉండదు. కానీ వేల cores కలిసి parallel గా పనిచేస్తే GPU కి అంత పెద్ద శక్తి వస్తుంది.

కానీ GPU performance అంటే CUDA cores లెక్క మాత్రమే కాదు. వేరేవి కూడా ముఖ్యం:

- ఒక్కో core ఎంత fast, ఎంత సమర్థం (కొత్త తరం cores ఒక్కొక్కటీ ఎక్కువ పని చేస్తాయి).
- Chip తన memory కి data ని ఎంత తొందరగా పంపగలదు, తేగలదు (తర్వాత GPU memory చూడండి).
- **Tensor cores** లాంటి ప్రత్యేక hardware (కాసేపట్లో చూద్దాం).

అయినా GPU parallel శక్తికి CUDA cores లెక్క పనికొచ్చే సుమారు కొలత. GPUs ని పోల్చేటప్పుడు తరచుగా చెప్తారు.

---

## 6. GPU Memory {#6-gpu-memory}

> **ఒక్క మాటలో:** Model GPU memory లో పట్టాలి. సులువైన లెక్క: parameters (billions లో) × 2 = 16-bit కి కావాల్సిన GB.

**GPU memory** ని తరచుగా **VRAM** అంటారు (video RAM, graphics cards రోజుల నుంచి మిగిలిన పేరు). GPU మీదే ఉండి, ఇప్పుడు పనిచేస్తున్న data ని పెట్టుకునే memory ఇది. CPU వాడే computer main memory (RAM) నుంచి వేరు. Data-center GPUs మామూలుగా **HBM** (High Bandwidth Memory) అనే fast, ప్రత్యేక రకం వాడతాయి.

GPU memory ఎందుకు అంత ముఖ్యం? కారణం సింపుల్: GPU ఒక model ని అసలు వాడాలంటే, **ఆ model, అది పనిచేసే data రెండూ GPU memory లో పట్టాలి**. వంట బల్ల మీద చోటు లాంటిది: ఎంత fast గా వండినా, గిన్నెలు బల్ల మీద పట్టకపోతే పని సాగదు.

Model కి ఎంత memory కావాలో అంచనా వేయడానికి సులువైన లెక్క. ఒక్కో parameter ఒక number. మామూలుగా వాడే 16-bit precision లో ఒక్కో number కి **2 bytes**. అంటే:

- **7-billion-parameter** model కి parameters పెట్టుకోవడానికే దాదాపు 7 billion × 2 bytes ≈ **14 GB**.
- **70-billion-parameter** model కి దాదాపు **140 GB**, చాలావరకు ఒక్క GPU లో పట్టనంత. (అతి కొత్త data-center GPUs కొన్నిటికి మాత్రం 200 GB దాకా, ఇంకా ఎక్కువ కూడా ఉంటుంది.)

Model ని నిజంగా నడపడానికి కావాల్సిన అదనపు working memory, KV cache (తర్వాత page లో) లాంటివి, లెక్కపెట్టక **ముందే** ఇది.

Model ఒక్క GPU లో పట్టకపోతే మూడు ముఖ్యమైన దారులు:

- **ఎక్కువ memory ఉన్న GPU వాడండి.**
- Quantization తో **model ని చిన్నది చేయండి** (తర్వాత page లో), ఒక్కో number ని తక్కువ bits లో పెడుతుంది.
- **Model ని చాలా GPUs మధ్య పంచండి.** ఇది విడిగా నిజమైన technical సవాలు. కింద NCCL కి, ఈ వారం తర్వాత వచ్చే distributed infrastructure page కి కలుస్తుంది.

ఇప్పటి AI లో ఎక్కువగా **అడ్డుపడేది** memory size. Cores ఎంత fast ఉన్నా, memory తక్కువైతే ఆ పెద్ద model ని GPU అసలు నడపలేదు. అందుకే పెద్ద AI పనికి GPUs పోల్చేటప్పుడు మామూలుగా మొదట చూసేది memory size.

---

## 7. Tensor Cores {#7-tensor-cores}

> **ఒక్క మాటలో:** Tensor cores అంటే GPU లో matrix multiplication ఒక్కటే, చాలా fast గా చేసే ప్రత్యేక భాగాలు.

**Tensor cores** కొత్త NVIDIA GPUs లో, మామూలు CUDA cores పక్కనే ఉండే ఇంకా ప్రత్యేకమైన processing units. ఇవి ఒక్క పనినే అతి fast గా చేయడానికి కట్టినవి: **matrix multiplication**, GPU Architecture లో చెప్పిన neural networks అసలు పని.

మామూలు CUDA cores ఈ లెక్కలకి ఇప్పటికే మంచివి. Tensor cores ఇంకా ముందుకెళ్తాయి. చిన్న చిన్న numbers blocks ని ఒకే step లో గుణించడానికి ప్రత్యేకంగా design చేశారు, ముఖ్యంగా AI లో మామూలైన తక్కువ precisions లో (16-bit, 8-bit numbers లాంటివి). AI models ఆధారపడే లెక్కలకి, CUDA cores ఒక్కటే ఉన్నదానికంటే చాలా రెట్లు fast అవ్వొచ్చు.

Hardware design లో ఒక పెద్ద మార్పుని ఇది చూపిస్తుంది. అన్ని పనులకీ పనికొచ్చే శక్తి పెంచడం మాత్రమే కాకుండా, chip designers **బాగా ఎక్కువగా వచ్చే పనులకి ప్రత్యేక hardware** కడుతున్నారు. వంటింట్లో కత్తి ఉన్నా, రోజూ పచ్చడికి mixie కొన్నట్టు. ఈనాటి AI కి matrix multiplication అంత ముఖ్యం కాబట్టి tensor cores కి అర్థం ఉంది. నిజానికి కొత్త AI GPU వేగం ఎక్కువ భాగం tensor cores నుంచే వస్తుంది.

---

## 8. NVIDIA Driver Stack {#8-nvidia-driver-stack}

> **ఒక్క మాటలో:** Operating system, GPU తో మాట్లాడేది driver ద్వారానే. `nvidia-smi` తో check చేయండి.

**Driver** అంటే, మామూలుగా, computer operating system ఒక hardware తో మాట్లాడి, దాన్ని నడిపేలా చేసే software. Computer లో పెట్టిన NVIDIA GPU ని అసలు గుర్తుపట్టి, వాడేలా చేసేది **NVIDIA driver**.

పనిచేసే driver లేకపోతే operating system కి GPU తో మాట్లాడే దారి లేదు. Chip లోపల పెట్టి ఉండొచ్చు, కానీ మిగతా computer దాన్ని వాడలేదు. అన్నిటికంటే కింది స్థాయి మాటలు driver చూసుకుంటుంది: GPU కి పని పంపడం, results వెనక్కి తేవడం.

AI infrastructure పెట్టేవాళ్లకి మొదట్లో ఎక్కువగా వచ్చే తలనొప్పి **సరైన driver version**. ఒక్కో పొర పక్క పొరలతో సరిపోవాలి. ఉదా. కొత్త CUDA toolkit (తర్వాత section) కి driver కనీసం ఒక version ఉండాలి. Driver, CUDA toolkit, framework versions సరిపోకపోవడమే, GPU setup అర్థం కాని errors తో fail అవ్వడానికి ఎక్కువగా ఉండే కారణాల్లో ఒకటి.

ఏ NVIDIA machine మీదైనా మొదట నడపాల్సిన command `nvidia-smi`. Driver కి GPU కనిపిస్తోందా, ఏ driver version ఉంది, ఎంత memory వాడుతోంది, GPU ఎంత busy గా ఉందో చూపిస్తుంది.

---

## 9. CUDA Toolkit {#9-cuda-toolkit}

> **ఒక్క మాటలో:** Driver పైన ఉండే tools, libraries గుంపే CUDA toolkit.

**CUDA toolkit** అంటే developers CUDA code కట్టి, నడపడానికి NVIDIA ఇచ్చే tools, code libraries, documentation అన్నీ కలిపి. Driver కి ఒక పొర పైన ఉంటుంది.

Chip తో నేరుగా మాట్లాడటం driver చూసుకుంటే, developers నిజంగా వాడేవి toolkit ఇస్తుంది:

- **Compiler**, మనిషి రాసిన code ని GPU నడపగల instructions గా మారుస్తుంది.
- మామూలుగా వచ్చే బరువైన లెక్కలకి **సిద్ధంగా ఉన్న libraries**, matrix math కి cuBLAS లాంటివి. ఈ క్లిష్టమైన code ని developers మొదటి నుంచి రాయక్కర్లేదు.

చాలా developers PyTorch లాంటి framework వాడతారు, అదే వెనక CUDA ని చూసుకుంటుంది. మామూలు developer నేరుగా CUDA code ఎప్పుడూ రాయరు. అయినా సరిపోయే CUDA version కింద ఉండాల్సిందే, ఈ frameworks దాని మీదే కట్టారు. (PyTorch install చేసేటప్పుడు తరచుగా "built for CUDA 12.x" version ఎంచుకునేది సరిగ్గా ఇందుకే.)

---

## 10. cuDNN {#10-cudnn}

> **ఒక్క మాటలో:** cuDNN అంటే రెడీగా ఉన్న, చాలా fast deep learning operations library. PyTorch దాన్ని మీ కోసం వాడుకుంటుంది.

**cuDNN** (CUDA Deep Neural Network library) ఇంకో NVIDIA library, CUDA toolkit మీద కట్టింది. Neural network layers లోపలి లెక్కల్లాంటి, deep learning లో మళ్లీ మళ్లీ వచ్చే పనుల కోసమే దీన్ని వేగంగా చేశారు. మామూలు CUDA toolkit మాత్రం deep learning ఒక్కటే కాదు, చాలా రకాల parallel computing కి.

CUDA cores, tensor cores మధ్య ఉన్న సంబంధం లాంటిదే:

- **CUDA (మామూలుది)** అన్ని రకాల parallel computing చేయనిస్తుంది.
- **cuDNN (ప్రత్యేకమైనది)** deep learning ఎక్కువగా వాడే పనుల నుంచి ఇంకొంచెం వేగం పిండుతుంది.

CUDA toolkit లాగే, చాలా developers cuDNN ని నేరుగా ఎప్పుడూ పిలవరు. PyTorch, వేరే frameworks కింద నిశ్శబ్దంగా పనిచేస్తుంది. కానీ సరిపోయే version ఉంటే, models train అయ్యే, నడిచే వేగంలో నిజమైన తేడా ఉంటుంది.

---

## 11. NCCL {#11-nccl}

> **ఒక్క మాటలో:** చాలా GPUs తమ results ని fast గా పంచుకోవడానికి NCCL సాయం చేస్తుంది.

**NCCL** ("nickel" అని పలుకుతారు, NVIDIA Collective Communications Library కి short form) **చాలా GPUs కలిసి పనిచేయాల్సి** రాగానే వచ్చే సమస్యని తీరుస్తుంది. ఇప్పటి models ఎంత పెద్దవో చూస్తే (GPU memory section చూడండి), ఇది రోజూ ఉండే పరిస్థితే.

Model ని చాలా GPUs మీద train చేసినా, నడిపినా, మొత్తం system ఒకే సరైన జవాబుకి రావాలంటే ఆ GPUs తమ **సగం సగం results ని ఎప్పుడూ పంచుకుని, కలపాలి**. ఉదా. training లో, ఒక్కో GPU తన వంతు data చూసి model parameters ఎలా మారాలో లెక్కేస్తుంది. తర్వాత ఆ మార్పులని GPUs అన్నిటి మీదా average చేయాలి, అప్పుడే model ప్రతి copy ఒకేలా ఉంటుంది.

సరిగ్గా ఈ గుంపు మాటల కోసం NCCL fast, నమ్మకమైన, సిద్ధంగా ఉన్న tools ఇస్తుంది. GPUs మధ్య ఉన్న అతి fast connection ని తనే వాడుకుంటుంది: NVLink (ఒకే machine లోని GPUs మధ్య వేగమైన direct link), లేదా machines మధ్య high-speed networking. ఈ క్లిష్టమైన logic ని developers రాసుకోక్కర్లేదు.

పని పెరిగేకొద్దీ దీని విలువ పెరుగుతుంది. ఈనాటి అతి పెద్ద models train చేయడానికి **వేల** GPUs కావొచ్చు. ఆ స్థాయిలో, ఒక్కో GPU ఎంత fast గా లెక్కేస్తుందో ఎంత ముఖ్యమో, GPUs ఒకదానితో ఒకటి ఎంత తొందరగా మాట్లాడుకుంటాయో కూడా అంతే ముఖ్యం. Connection slow అయితే ఖరీదైన GPUs data కోసం ఎదురుచూస్తూ ఖాళీగా కూర్చుంటాయి.

---

## 12. GPU Scheduling {#12-gpu-scheduling}

> **ఒక్క మాటలో:** ఏ job కి ఏ GPU, ఎప్పుడు ఇవ్వాలో GPU scheduling నిర్ణయిస్తుంది.

**GPU scheduling** అంటే **ఏ job కి ఏ GPU, ఎప్పుడు** అని నిర్ణయించడం. చాలామంది users, teams, applications ఉన్న కొన్ని GPUs నే పంచుకునే చోట ఇది ఎక్కువ ముఖ్యం.

అసలు సమస్య: శక్తివంతమైన GPUs ఖరీదైనవి. ప్రతి team కి, project కి విడిగా GPUs కొంటే చాలా వరకు ఖాళీగానే ఉంటాయి. దానికి బదులు company ఒక **shared pool** పెట్టుకుంటుంది, ఎవరికి ఏది ఇవ్వాలో scheduler నిర్ణయిస్తుంది. Office లో meeting rooms booking లాంటిది.

మంచి scheduler ఒకదానితో ఒకటి పోటీపడే కొన్ని లక్ష్యాలని సర్దుతుంది:

- **Utilization:** GPUs ని వీలైనంత busy గా ఉంచడం. ఖాళీగా ఉన్న ఖరీదైన GPU అంటే వృథా డబ్బు.
- **న్యాయం:** మొత్తం pool ని ఒకే team, ఒకే user పట్టేయకుండా చూడటం.
- **Priority:** అర్జెంటు పని ముందు. సులువుగా ఆగగల research పని కంటే, live production request ముందు వెళ్లాలి.

Week 11 enterprise platform architecture లోని rate limiting, cost allocation ఆలోచనే ఇది: తక్కువగా ఉన్న, విలువైన వస్తువుని చాలామంది మధ్య న్యాయంగా, సమర్థంగా పంచడం. తేడా ఏంటంటే, ఇక్కడ పంచేది API calls కాదు, నిజమైన hardware. Kubernetes మీద GPU scheduling నిజంగా ఎలా పనిచేస్తుందో ఈ వారం తర్వాత Distributed AI Infrastructure page లో చూస్తారు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

మొత్తం బొమ్మ ఒకేచోట:

- **GPUs** AI కి ఎందుకు fast? వేల సింపుల్ లెక్కలని parallel గా చేస్తాయి, AI ఎక్కువగా matrix multiplication, అంటే సరిగ్గా ఆ రకం పనే.
- **CUDA cores, tensor cores** లెక్కలు చేసే hardware. Tensor cores matrix multiplication కోసమే ప్రత్యేకం.
- **GPU memory** ఏ models అసలు నడుస్తాయో నిర్ణయిస్తుంది. సుమారు లెక్క: 16-bit precision లో parameter కి 2 bytes.
- **Software పొరలు** (driver → CUDA toolkit → cuDNN → framework) ఒకదానితో ఒకటి సరిపోయే versions లో ఉండాలి.
- **NCCL** చాలా GPUs ని సమర్థంగా కలిసి పనిచేయిస్తుంది.
- **GPU scheduling** ఖరీదైన GPUs ని న్యాయంగా పంచి, busy గా ఉంచుతుంది.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **GPU గెలిచేది ఒక్కో core తెలివి వల్ల కాదు, వేల cores ఒకేసారి పనిచేయడం వల్ల. ఏ model నడుస్తుందో మాత్రం memory నిర్ణయిస్తుంది.**

తర్వాత **Production AI Serving** లో ఈ hardware ని వాడి, చాలామంది నిజమైన users కి ఒకేసారి **models ని సమర్థంగా ఎలా serve చేయాలో** చూద్దాం.
