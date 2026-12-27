---
title: "Distributed AI Infrastructure"
description: "చాలా machines ని ఒకే system లా నడుపుదాం: Ray, distributed training, Kubernetes లో GPUs, KServe, Kubeflow, autoscaling, monitoring."
weight: 123
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ వారం ఇప్పటిదాకా ఒక GPU, లేదా ఒకే machine మీద కొన్ని GPUs అనుకున్నాం. కానీ అతి పెద్ద AI పనులకి, పెద్ద model ని train చేయడం, భారీ live traffic ని serve చేయడం లాంటివాటికి, **పదులు, వందలు, వేల machines** కూడా కావాలి. ఒక్కోదానికి సొంత GPUs, అన్నీ ఒకే system లా కలిసి పనిచేయాలి.

దీనితో కొత్త engineering సవాళ్లు వస్తాయి:

- ఒకేసారి చాలా machines మీద నడిచే code ఎలా రాయాలి?
- ఆ hardware అంతటినీ నమ్మకంగా ఎలా చూసుకోవాలి?
- ఎవరూ చేత్తో మార్చకుండా, అవసరం పెరిగితే system పెద్దది అవ్వాలి, తగ్గితే చిన్నది అవ్వాలి. ఎలా?

సరిగ్గా ఈ సమస్యలకి కట్టిన tools, ఆలోచనలు ఈ page లో చూద్దాం. రెండు పెద్ద గుంపులు:

- **Ray, దాని libraries** (sections 1–3): పనిని చాలా machines మీదకి పంచడానికి, Python వాళ్లకి సులువైన దారి.
- **Kubernetes, దాని AI tools** (sections 6–10): cluster మీద software ని నడిపి, చూసుకునే industry standard దారి, GPUs, AI కోసం పెంచింది.

మధ్యలో sections 4–5 distributed inference, training అసలు ఆలోచనలు చెప్తాయి. చివర్లో autoscaling, monitoring.

---

## 1. Ray Fundamentals {#1-ray-fundamentals}

> **ఒక్క మాటలో:** మామూలు Python function పైన ఒక line కలిపితే, Ray దాన్ని చాలా machines మీద నడుపుతుంది.

**Ray** ఒక distributed computing framework. అది తీర్చే సమస్య అర్థం చేసుకోవడం ముఖ్యం. పనిని చాలా machines మధ్య సరిగ్గా పంచే code రాయడం మామూలుగా కష్టం, దానికి distributed systems లో నిజమైన know-how కావాలి. Ray ఇచ్చే మాట: మీరు **దాదాపు మామూలు Python code** రాయండి, cluster అంతా నడిపే కష్టమైన పని Ray చూసుకుంటుంది.

పైకి చూస్తే హాయిగా సింపుల్. మామూలు Python function తీసుకుని, దాని పైన **decorator** అనే చిన్న గుర్తు పెడతారు:

```python
import ray

ray.init()

@ray.remote
def count_words(doc):
    return len(doc.split())      # imagine something much slower here

documents = ["first document text", "second document", "a third one"]

# Start one task per document. Ray runs them in parallel across the cluster.
futures = [count_words.remote(d) for d in documents]
print(ray.get(futures))          # [3, 2, 3]
```

**Future** అంటే ఇంకా రెడీ కాని result కి ఇచ్చిన మాట, token లాంటిది. `ray.get` ఆ result వచ్చేదాకా ఆగుతుంది. `@ray.remote` decorator, "ఈ function cluster లో ఎక్కడైనా నడవొచ్చు" అని Ray కి చెప్తుంది. కష్టమైన భాగాలు Ray చూసుకుంటుంది: ఏ machine ఏ పని చేయాలి, అక్కడికి పని పంపడం, results పోగుచేయడం. వంట బృందానికి order చెప్తే, ఎవరు ఏది వండాలో మేస్త్రీ చూసుకున్నట్టు. అదే code, మళ్లీ రాయకుండా, మీ laptop మీద గానీ, వందల machines cluster మీద గానీ నడుస్తుంది.

Ray AI కి మాత్రమే కాదు. అన్ని పనులకీ పనికొచ్చే distributed Python framework. కానీ AI లో ప్రత్యేకంగా పేరుంది, ఎందుకంటే చాలా AI code ఇప్పటికే Python లో ఉంది, AI పనులు చాలా machines మీదకి పంచితే బాగా లాభం. తర్వాత చూడబోయే **Ray Serve**, **Ray Train** AI పనుల కోసం Ray కట్టిన సొంత libraries.

---

## 2. Ray Serve {#2-ray-serve}

> **ఒక్క మాటలో:** Ray Serve production లో models నడుపుతుంది, కొన్ని models ని ఒకదాని తర్వాత ఒకటి కలపగలదు కూడా.

**Ray Serve** production లో AI models ని serve చేయడానికి Ray library. Ray distributed శక్తిని తీసుకుని, ముందు page లో చూసిన serving సవాళ్లకి సరిపోయేలా ఇస్తుంది.

దీని అసలు బలం **ఎలా కావాలంటే అలా మార్చుకోవడం, దానితో పాటు లోపలే ఉన్న distributed scaling**. Ray మీద కట్టారు కాబట్టి, serving పనిని చాలా machines మీదకి సహజంగా పంచగలదు. ఇంకా తెలివైన serving తీరులకి కూడా support ఉంది:

- **కొన్ని models ని ఒకే pipeline గా** కలపడం. ఉదా. speech-to-text model, తర్వాత language model, తర్వాత text-to-speech model.
- **కలిసి పనిచేసే కొన్ని ముక్కలతో** సొంత serving logic నడపడం. ఉదా. request ఎంత కష్టంగా కనిపిస్తోందో బట్టి చిన్న model కి గానీ, పెద్ద model కి గానీ పంపే router.

vLLM, TensorRT-LLM (ముందు page) లాంటి ఒకే పనికి కట్టిన serving engines విడిగా వీటి కోసం design చేసినవి కాదు.

నిజంగా చూస్తే, Ray Serve ని ఆ engines బదులు కాకుండా వాటితో **కలిపి** వాడతారు. ఉదా. మొత్తం pipeline, routing, machines మధ్య scaling Ray Serve చూసుకుంటే, కింద tokens ని సమర్థంగా రాసే పని vLLM చేస్తుంది. Team కి vLLM వేగం, Ray Serve వెసులుబాటు రెండూ దొరుకుతాయి.

---

## 3. Ray Train {#3-ray-train}

> **ఒక్క మాటలో:** Ray Train ఒక training job ని చాలా GPUs కి పంచుతుంది, ఒక machine పాడైనా తిరిగి కొనసాగిస్తుంది.

**Ray Train** అంటే **distributed training** కి Ray library. ఒక్క machine కే పరిమితం కాకుండా, చాలా machines, GPUs మీద model ని train చేయడానికి team కి సాయపడుతుంది.

పెద్ద language model ని ఒక్క GPU మీద train చేయాలంటే చాలా ఎక్కువ సమయం పడుతుంది. అతి పెద్ద models కి ఏళ్లు కూడా పట్టొచ్చు, అసలు వీలైతే. Distributed training పనిని చాలా GPUs మధ్య, తరచుగా వేరు వేరు machines మధ్య పంచుతుంది, అన్నీ దగ్గరగా కలిసి పనిచేస్తాయి. అదే మొత్తం పని చాలా తక్కువ సమయంలో అయిపోతుంది.

దీనిలో ఉండే చిక్కులని చాలా వరకు Ray Train చూసుకుంటుంది:

- **Training data ని** workers అందరి మధ్య **పంచడం**.
- **Results కలపడం.** Workers సగం సగం results ని తరచుగా కలుపుతుంది, NCCL (GPU Computing Fundamentals page) లాంటి fast GPU-to-GPU communication తో.
- **Failures చూసుకోవడం.** పొడవైన training మధ్యలో ఒక worker machine crash అయితే, job మొత్తం మొదటి నుంచి మొదలుపెట్టకుండా, మామూలుగా చివరిగా save చేసిన checkpoint నుంచి కొనసాగించగలదు.

ఆ failure handling చాలా చాలా ముఖ్యం. పెద్ద training వందల, వేల machines మీద రోజులు, వారాలు నడవొచ్చు. ఆ స్థాయిలో ఎప్పుడో ఒకప్పుడు **కనీసం ఒక machine fail అవ్వడం** దాదాపు ఖాయం. తనంతట తను కోలుకోలేకపోతే, ప్రతి failure తోనూ బోలెడంత సమయం, డబ్బు పోతుంది.

---

## 4. Distributed Inference {#4-distributed-inference}

> **ఒక్క మాటలో:** చాలా GPUs ఎందుకంటే రెండే కారణాలు: users మరీ ఎక్కువ, లేదా model మరీ పెద్దది.

**Distributed inference** అంటే ఇప్పటికే train అయిన model ని, ఒక్క GPU మీద కాకుండా **చాలా GPUs, machines మీద** నడిపి జవాబులు రాయించడం.

ఇది కావాల్సి రావడానికి రెండు చాలా వేరైన కారణాలు:

- **Users మరీ ఎక్కువ (scale).** ఒకేసారి చాలా ఎక్కువమంది users కి ఒక్క GPU శక్తి చాలదు. పరిష్కారం: model **copies చాలా** వేరు వేరు GPUs మీద నడిపి, load balancer తో requests ని వాటి మధ్య పంచడం. ఒక్కో copy తన requests ని తనే చూసుకోగలదు. రద్దీ పెరిగితే bank లో ఇంకొన్ని counters తెరిచినట్టు.
- **Model మరీ పెద్దది (size).** కొన్ని models ఒక్క GPU memory లో అసలు పట్టవు. GPU Computing Fundamentals లో చూశాం, 70-billion-parameter model కి 16-bit precision లో దాదాపు 140 GB కావాలి. అంతకంటే తక్కువ memory ఉన్న GPUs మీద, users ఎంత తక్కువైనా, అసలు నడపాలంటేనే ఆ model ని **చాలా GPUs మధ్య ముక్కలు చేయాలి**.

రెండో దానిలో చిక్కు ఎక్కువ. ఒకే model GPUs మధ్య ముక్కలైతే, ఒకే లెక్క వేరు వేరు భాగాలు వేరు వేరు GPUs మీద ఉంటాయి. కాబట్టి రాసే ప్రతి token కీ ఆ GPUs **ఎప్పుడూ** మాట్లాడుకోవాలి. GPUs ఎంత fast గా మాట్లాడుకోగలవో (NCCL, NVLink లాంటి fast links తో) model జవాబు వేగాన్ని నిర్ణయించే ముఖ్య విషయం అవుతుంది. అందుకే ముక్కలైన model, అతి fast links తో కలిపిన ఒకే machine లోని GPUs మీద బాగా పనిచేస్తుంది.

---

## 5. Distributed Training {#5-distributed-training}

> **ఒక్క మాటలో:** Model ని copy చేసి data ని పంచండి, లేదా model నే ముక్కలు చేయండి. పెద్ద projects రెండూ చేస్తాయి.

Ray Train section లో distributed training చూశాం. ఈనాటి అతి పెద్ద models train చేయగలగడానికి కారణం ఇదే, కాబట్టి అసలు ఆలోచన చూద్దాం.

రెండు ముఖ్యమైన దారులు:

- **Data parallelism.** ఒక్కో GPU దగ్గర model **పూర్తి copy** ఉంటుంది, training data లో తన సొంత వేరు ముక్క మీద train అవుతుంది. ఒక్కో training step తర్వాత GPUs **sync** అవుతాయి: నేర్చుకున్నదాన్ని average చేస్తాయి, copies అన్నీ ఒకేలా ఉంటాయి. కొందరు students ఒక్కొక్కరూ ఒక్కో chapter చదివి, తర్వాత కలిసి notes పంచుకుని, అందరికీ అంతా వచ్చేలా చేసుకున్నట్టు.
- **Model parallelism.** పైన distributed inference లో లాగా **model నే ముక్కలు చేసి** GPUs మధ్య పెడతారు. Model ఒక్క GPU లో పట్టనంత పెద్దదైతే ఇది కావాలి. Layer ప్రకారం ముక్కలు చేస్తారా, ఒక్కో layer లోపలే ముక్కలు చేస్తారా బట్టి కొన్ని రకాలు ఉన్నాయి.

నిజమైన పెద్ద training setups మామూలుగా రెండిటినీ **కలుపుతాయి**.

ఏ దారైనా అసలు సవాలు ఒకటే: **communication**. GPUs sync అయిన ప్రతిసారీ సమయం పడుతుంది. దీన్ని సరిగ్గా చూసుకోకపోతే చిరాకు తెప్పించే పరిస్థితి వస్తుంది: training కి ఇంకా చాలా GPUs కలుపుతారు, కానీ వేగం పెద్దగా పెరగదు, ఎందుకంటే కొత్త GPUs ఎక్కువసేపు ఒకదాని data కోసం ఇంకోటి **ఎదురుచూస్తూ** ఉంటాయి. GPUs రెట్టింపు చేస్తే training సమయం సగం అవ్వడం చాలా అరుదు. ఎంత దగ్గరికి వస్తారనేది ఎక్కువగా communication ఎంత సమర్థంగా ఉందో బట్టి ఉంటుంది.

---

## 6. Kubernetes for AI {#6-kubernetes-for-ai}

> **ఒక్క మాటలో:** Restarts, networking, rollouts ని Kubernetes ఇప్పటికే చూసుకుంటుంది. అందుకే AI tools దాని మీద నడుస్తాయి.

**Kubernetes** machines cluster మీద containerized applications నడపడానికి ఎక్కువమంది వాడే system. Containers ని పెద్ద స్థాయిలో నమ్మకంగా నడిపే standard దారిగా Week 1 (Kubernetes Production Concepts) లో చూశారు. **Kubernetes for AI** అంటే అదే tool తో AI పనులు నడపడం.

Ray ఒక్కటే చాలదా, Kubernetes ఎందుకు? అవి **కలిసి బాగా పనిచేస్తాయి**, ఒకదాని బదులు ఇంకోటి కాదు. Kubernetes ఇప్పటికే infrastructure చూసుకునే పని చాలా గట్టిగా చేస్తుంది:

- పనిని చాలా machines మధ్య schedule చేయడం.
- Fail అయినవాటిని తనంతట తనే restart చేయడం.
- Networking, storage చూసుకోవడం.
- కొత్త versions ని safe గా బయటికి పంపడం.

వేరే software లాగే AI పనులకి కూడా ఇవన్నీ కావాలి. అందుకే AI కోసం మొదటి నుంచి కట్టకుండా, companies తమ AI tools ని (Ray, vLLM, ఇంకా) Kubernetes **మీదే** నడుపుతాయి, ఇవన్నీ ఉచితంగా వస్తాయి. Kubernetes మీద Ray clusters నడపడానికి KubeRay అనే ప్రత్యేక tool కూడా ఉంది.

చిక్కు ఏంటంటే, Kubernetes ని మొదట మామూలు software కోసం, **GPUs ని దృష్టిలో పెట్టుకోకుండా** design చేశారు. తర్వాత కొన్ని sections అందుకే: GPUs ని, AI పనులని సరిగ్గా చూసుకోవడం Kubernetes కి నేర్పే tools.

---

## 7. GPU Scheduling in Kubernetes {#7-gpu-scheduling-in-kubernetes}

> **ఒక్క మాటలో:** ఏ machines లో GPUs ఉన్నాయో device plugin Kubernetes కి చెప్తుంది. అప్పుడు Pod ఒక GPU అడగగలదు.

GPU scheduling ని GPU Computing Fundamentals లో చూశాం: ఏ job కి ఏ GPU అని నిర్ణయించడం. Kubernetes లోపల ఇది పనిచేయాలంటే కొంచెం అదనపు setup కావాలి.

Kubernetes కి మొదట CPU, memory లాంటి మామూలు resources అర్థమవుతాయి, వాటి బట్టి పనులు schedule చేస్తుంది. GPUs గురించి మాత్రం తెలియదు. దీనికి clusters **device plugin** అనే ముక్క వాడతాయి. ఏ machines (వాటిని **nodes** అంటారు) లో GPUs ఉన్నాయి, ఎన్ని ఉన్నాయి అని అది Kubernetes కి చెప్తుంది. అప్పుడు ఒక workload తన configuration లో GPUs అడగొచ్చు, ఉదా.:

```yaml
resources:
  limits:
    nvidia.com/gpu: 1
```

Kubernetes ఆ workload ని GPU లేని మామూలు machine మీద కాకుండా, ఖాళీ GPU ఉన్న node మీదే పెడుతుంది.

ఇంకా ముందుకెళ్లిన GPU scheduling వీటిని కూడా చూసుకుంటుంది:

- **GPU sharing.** చిన్న job కి GPU లో కొంత భాగమే చాలు, కాబట్టి కొన్ని చిన్న jobs ఒక GPU ని పంచుకోవచ్చు. NVIDIA దీనికి దారులు ఇస్తుంది: ఒక GPU ని చిన్న, విడివిడి ముక్కలుగా చేయడం (MIG, Multi-Instance GPU), లేదా jobs వంతులవారీగా వాడటం (time-slicing).
- **Gang scheduling.** ఒక distributed training job కి 32 GPUs **ఒకేసారి** కావాలనుకోండి. 32 ఒకేసారి దొరికినప్పుడే job మొదలయ్యేలా gang scheduling చూస్తుంది ("అన్నీ, లేదంటే ఏదీ వద్దు"). లేకపోతే job 20 GPUs పట్టుకుని, మిగతావాటి కోసం ఆగిపోయి, వాటిని వృథా చేస్తుంది. Cricket team లో 11 మంది వచ్చాకే match మొదలుపెట్టినట్టు.

---

## 8. NVIDIA GPU Operator {#8-nvidia-gpu-operator}

> **ఒక్క మాటలో:** GPU Operator ప్రతి GPU node మీద drivers, GPU software ని మీ కోసం install చేస్తుంది.

Kubernetes cluster ని NVIDIA GPUs తో పనిచేసేలా సిద్ధం చేయడాన్ని **NVIDIA GPU Operator** automatic చేస్తుంది. GPU Computing Fundamentals లోని driver, CUDA toolkit, సంబంధం ఉన్న software కి నేరుగా కలుస్తుంది.

తీర్చే సమస్య ఇది. ఆ page లో చూసినట్టు, GPU పనిచేయాలంటే కొన్ని software పొరలు, ఒకదానితో ఒకటి సరిపోయే versions లో సరిగ్గా ఉండాలి. ఇప్పుడు cluster లోని వందల machines మీద అది **చేత్తో** చేయడం, అన్నిటినీ update చేస్తూ ఉండటం ఊహించుకోండి. విసుగు, నెమ్మది, తప్పులు ఎక్కువ.

GPU Operator మొత్తం automatic చేస్తుంది:

- Cluster లో ఏ nodes కి NVIDIA GPUs ఉన్నాయో **గుర్తిస్తుంది**.
- వాటి మీద సరైన driver, తోడు software **install చేస్తుంది**, ముందు section లోని device plugin, monitoring tools తో సహా.
- ఆ software పొరలని కాలంతో **చూసుకుంటూ ఉంటుంది**.

GPU machines ని పెద్ద స్థాయిలో నడపడానికి మొదటి setup పని, తర్వాత maintenance భారం రెండూ చాలా తగ్గుతాయి. Cluster లో కలిపిన కొత్త GPU machine తనంతట తనే వాడటానికి సిద్ధమవుతుంది.

---

## 9. KServe {#9-kserve}

> **ఒక్క మాటలో:** Kubernetes మీద models deploy చేయడానికి KServe ఒకే standard పద్ధతి ఇస్తుంది.

**KServe** Kubernetes మీద **AI models ని serve చేయడానికి** కట్టిన tool. మొదట Kubeflow (తర్వాత section) లో భాగంగా మొదలై, తర్వాత విడి project అయింది, కానీ ఇంకా Kubeflow తో దగ్గరగా పనిచేస్తుంది.

KServe అసలు ఆలోచన: కింద నిజంగా పనిచేసే serving engine ఏదైనా (vLLM, TensorRT-LLM, వేరేవి), Kubernetes మీద model-serving endpoints ని deploy చేసి, చూసుకోవడానికి teams కి **ఒకే standard దారి** ఇవ్వడం. చిన్న configuration file లో "ఇదిగో నా model, ఇక్కడ ఉంది, ఇలా scale అవ్వాలి" అని రాస్తారు. అది నమ్మకంగా జరిగేలా చేసే చిక్కులని చాలా వరకు KServe చూసుకుంటుంది.

ప్రత్యేకంగా విలువైన feature **scale-to-zero** (serverless mode లో ఉంటుంది). ఒక model endpoint ని ఎవరూ వాడకపోతే, నడుస్తున్న copies అన్నిటినీ KServe ఆపేసి, ఖరీదైన GPU ని ఖాళీ చేయగలదు. కొత్త request రాగానే తనంతట తనే ఒక copy మళ్లీ మొదలుపెడుతుంది. గదిలో ఎవరూ లేకపోతే fan ఆపేసి, రాగానే వేసినట్టు. Week 11 enterprise platform architecture లోని ఖర్చు ఆలోచనే ఇది: ఎవరూ వాడని model కోసం ఖాళీ GPU కి డబ్బు కట్టడంలో అర్థం లేదు. (మొదలవ్వడానికి పట్టే సమయంతో ఒక బేరం ఉంది, కింద autoscaling section లో చూద్దాం.)

---

## 10. Kubeflow {#10-kubeflow}

> **ఒక్క మాటలో:** Kubeflow అంటే Kubernetes మీద పూర్తి ML platform. చాలా శక్తి ఉంది, కానీ నడపడానికి ఒక team కావాలి.

**Kubeflow** Kubernetes మీద నడిచే చాలా పెద్ద **machine learning platform**. ML lifecycle లో ఒక్క ముక్క కాకుండా, మొత్తాన్నీ ఒకే package లో చూసుకోవడానికి కొన్ని ముక్కలని కలుపుతుంది:

- **Kubeflow Pipelines** చాలా steps ఉన్న workflows నడుపుతుంది: data సిద్ధం చేయడం, model train చేయడం, evaluate చేయడం. Week 3 ML pipeline ఆలోచనలకి కలుస్తుంది.
- **Training Operator** (కొత్త versions లో **Kubeflow Trainer** అంటారు) distributed training jobs (section 5) నడుపుతుంది.
- **KServe** (ముందు section) serving చూసుకుంటుంది.

కలిసి, మొత్తం ML lifecycle కి మొదటి నుంచి చివరి దాకా ఒకే platform ఇవ్వాలని చూస్తాయి, అన్నీ Kubernetes మీదే.

Ray లాంటి తేలికైన tools తో పోలిస్తే, బదులుగా వచ్చేది **నడపడంలో complexity**. Kubeflow మొత్తాన్నీ నమ్మకంగా నడపడానికి విడిగా platform engineering శ్రమ, know-how కావాలి. అందుకే ఒకే ML platform కావాలనుకునే, **విడిగా platform teams ఉన్న పెద్ద companies** కి Kubeflow సరిపోతుంది, Week 4 internal developer platform ఆలోచనలకి కలుస్తుంది. చిన్న teams తరచుగా తమకి కావాల్సిన కొన్ని ప్రత్యేక tools నే ఎంచుకుంటాయి.

---

## 11. Autoscaling AI Workloads {#11-autoscaling-ai-workloads}

> **ఒక్క మాటలో:** Demand పెరిగితే పెంచండి, తగ్గితే తగ్గించండి. పెద్ద models slow గా start అవుతాయి, కాబట్టి ముందే ప్లాన్ చేయండి.

**Autoscaling** అంటే ఇప్పుడు ఉన్న అవసరాన్ని బట్టి system తను వాడే computing శక్తిని తనంతట తనే మార్చుకోవడం: అవసరం పెరిగితే **పైకి**, తగ్గితే **కిందికి**.

AI కి ఇది చాలా ముఖ్యం, ఎందుకంటే అవసరం తరచుగా చాలా మారుతుంది. Customers వాడే app పని గంటల్లో busy గా, రాత్రి దాదాపు ఖాళీగా ఉండొచ్చు. Autoscaling లేకపోతే team కి రెండూ ఇబ్బందే:

- **ఎప్పుడూ peak కి సరిపడా పెట్టడం.** అతి రద్దీ క్షణానికి కూడా GPUs ఉంటాయి, కానీ ఖరీదైన GPUs రోజంతా ఎక్కువసేపు ఖాళీగా ఉంటాయి.
- **Average కి సరిపడా పెట్టడం.** చవక, కానీ రద్దీ ఒక్కసారి పెరిగినప్పుడల్లా service slow అవుతుంది, fail అవుతుంది.

అవసరం మారేకొద్దీ శక్తిని సరిపెడుతూ autoscaling ఈ ఇబ్బంది తప్పిస్తుంది. పండగకి RTC అదనపు buses వేసి, తర్వాత తీసేసినట్టు.

AI ఇంకో చిక్కు కలుపుతుంది: **మొదలవ్వడం నెమ్మది**. మామూలు web server seconds లో మొదలవుతుంది. పెద్ద model serve చేసే కొత్త GPU server కి **నిమిషాలు** పట్టొచ్చు: machine మొదలవ్వాలి, తర్వాత పదుల gigabytes ఉండగల model, ఒక్క request కి జవాబు ఇచ్చే ముందే GPU memory లోకి load అవ్వాలి. దీన్ని తరచుగా **cold start** అంటారు.

అందుకే AI autoscaling ముందే plan చేయాలి. రద్దీ peak కి వచ్చే **ముందే** కొంచెం పెంచడం, లేదా కొన్ని copies ని ఎప్పుడూ నడుపుతూ ఉంచడం. KServe scale-to-zero వెనక బేరం ఇదే. పూర్తిగా సున్నాకి తగ్గిస్తే డబ్బు ఎక్కువ మిగులుతుంది, కానీ నిశ్శబ్దం తర్వాత వచ్చిన మొదటి user జవాబు కోసం చాలాసేపు ఆగాల్సి రావొచ్చు. ఒక్కో model కి ఏది ఎక్కువ ముఖ్యమో, ఖర్చా, తొందర జవాబా, బట్టి teams ఎంచుకుంటాయి.

ఎప్పుడు scale చేయాలో చెప్పే గుర్తులు కూడా AI కి వేరు. CPU usage బదులు, AI systems మామూలుగా **queue లో ఎదురుచూస్తున్న requests లెక్క**, **GPU utilization** లాంటివి చూసి scale అవుతాయి.

---

## 12. AI Infrastructure Monitoring {#12-ai-infrastructure-monitoring}

> **ఒక్క మాటలో:** GPUs ఎంత busy, ఎంత నిండాయి, ఆరోగ్యంగా ఉన్నాయా, requests ఎంతసేపు ఆగుతున్నాయి: ఇవి చూడండి.

Week 10 లో AI observability చూశాం, అది ఎక్కువగా AI application **ప్రవర్తన, output quality** మీద. **AI infrastructure monitoring** దాని కింద పొర మీద: ఈ వారం చూసిన **GPUs, cluster, serving systems** ఎలా పనిచేస్తున్నాయి.

మామూలుగా కొన్నిటిని కలిపి గమనిస్తుంది:

- **GPU utilization:** ఒక్కో GPU ఎంత busy గా ఉంది. ఎక్కువగా ఖాళీగా ఉన్న GPU అంటే వృథా డబ్బు, Week 11 cost allocation, optimization కి కలుస్తుంది.
- **GPU memory usage:** ఒక్కో GPU memory ఎంత నిండింది (ఈ వారం GPU memory, KV cache గుర్తున్నాయా). ఎప్పుడూ హద్దు దగ్గరే నడిస్తే requests fail అయ్యే ప్రమాదం.
- **Cluster health:** machines, GPU drivers, CUDA software పొరలన్నీ సరిగ్గా పనిచేస్తున్నాయా. GPU మరీ వేడెక్కడం, memory errors చెప్పడం లాంటి కొన్ని failures ముందు ఇక్కడే కనిపిస్తాయి.
- **Queue depth, ఎదురుచూసే సమయం:** jobs, requests మొదలయ్యే ముందు ఎంతసేపు ఆగుతున్నాయి. శక్తి సరిపోతుందో లేదో ఇది చెప్తుంది (GPU scheduling, autoscaling కి కలుస్తుంది).

NVIDIA DCGM Exporter (తరచుగా GPU Operator install చేస్తుంది) లాంటి tools ఈ GPU కొలతలని పోగుచేస్తాయి. Week 1, Week 10 లోని monitoring tools పక్కనే dashboards మీద చూపించొచ్చు, alerts కి వాడొచ్చు.

ఎందుకు ముఖ్యం? ఈ course అంతా వచ్చే ఒక మాట వల్ల: **కొలవలేనిదాన్ని మెరుగు చేయలేరు**. ఇవి కనిపించకపోతే, చాలా ఖరీదైన hardware కి సరైన విలువ వస్తోందో లేదో తెలుసుకునే నమ్మకమైన దారి team కి ఉండదు, ఏదైనా చెడిపోవడం మొదలైతే ముందే హెచ్చరిక రాదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

ఈ page ముక్కలు ఇలా కలుస్తాయి:

| ఏం కావాలి? | Tool, ఆలోచన |
|---|---|
| Python పనిని చాలా machines మీదకి పంచడం | Ray |
| క్లిష్టమైన model pipelines ని పెద్ద స్థాయిలో serve చేయడం | Ray Serve (తరచుగా కింద vLLM తో) |
| చాలా GPUs మీద train చేయడం | Ray Train, data parallelism, model parallelism |
| ఒక GPU లో పట్టని model నడపడం | Model parallelism / distributed inference |
| Cluster నే చూసుకోవడం | Kubernetes |
| Kubernetes కి GPUs అర్థమయ్యేలా చేయడం | Device plugin, GPU Operator |
| Standard model-serving endpoints | KServe |
| పూర్తి ML platform | Kubeflow |
| అవసరానికి తగ్గ శక్తి | Autoscaling (cold starts గుర్తుంచుకోండి) |
| Hardware ఏం చేస్తోందో చూడటం | Infrastructure monitoring |

ఒక్క GPU నుంచి, serving engines, మొత్తం clusters దాకా AI infrastructure ని ప్రతి size లో చూశారు.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మంచి AI system అంటే ఒక్కసారి పనిచేయించడం కాదు. పైన prompt నుంచి కింద chip దాకా, ప్రతి పొరలో ఎప్పుడూ బాగా పనిచేసేలా చూసుకుంటూ ఉండటం.**

తర్వాత **GPU Cluster Operations & AI FinOps** లో ఇలాంటి cluster ని రోజూ ఎలా నడపాలో చూద్దాం: GPUs ని న్యాయంగా పంచుకోవడం, nodes ని ఆరోగ్యంగా ఉంచడం, bill అదుపులో పెట్టడం.
