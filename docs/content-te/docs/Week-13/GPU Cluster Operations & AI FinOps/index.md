---
title: "GPU Cluster Operations & AI FinOps"
description: "GPU cluster ని రోజూ నడుపుదాం: GPU sharing, Kueue, Karpenter, spot checkpoints, node health, AI ఖర్చు అదుపు."
weight: 124
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

GPUs ఎలా పనిచేస్తాయి, వాటి మీద models ని ఎలా serve చేయాలి, పనిని చాలా machines మీదకి ఎలా పంచాలి, ఇవన్నీ ఇప్పుడు తెలుసు. నిజమైన cluster నడిపితే ప్రతి వారం వినే రెండు ప్రశ్నలు ఈ page లో చూద్దాం:

1. **"నా job ఇంకా ఎందుకు ఆగి ఉంది?"** ఇది cluster operations.
2. **"Bill ఎందుకు ఇంత ఎక్కువ?"** ఇది **FinOps**: engineers, finance, product teams కలిసి cloud ఖర్చు చూసుకోవడం.

నిజానికి రెండూ ఒకే ప్రశ్న. ఖాళీగా ఉన్న GPU అంటే, ఒకవైపు ఎక్కడో ఆగిన job, ఇంకోవైపు కాలిపోతున్న డబ్బు.

**Airline** అనుకోండి. విమానాలు చాలా ఖరీదైనవి, సీట్లు నిండి గాల్లో ఉన్నప్పుడే డబ్బు సంపాదిస్తాయి. Airline గెలవాలంటే scheduling, సీట్లు తెలివిగా పంచడం, maintenance, ఒక్కో ప్రయాణికుడికి ఎంత ఖర్చో తెలియడం కావాలి. విమానాల బదులు GPUs పెట్టండి, అదే ఈ page.

---

## 1. Know What You're Using {#1-know-what-youre-using}

"Utilization" కి మూడు వేరు వేరు అర్థాలు ఉండొచ్చు:

| స్థాయి | ప్రశ్న | ఉదాహరణ |
|---|---|---|
| **Allocated** | ఏదైనా job GPU ని reserve చేసిందా? | 90% |
| **Busy** | ఏదైనా నడుస్తోందా? | 60% |
| **Productive** | **పనికొచ్చే** పని జరుగుతోందా? | 35% |

ఎవరో తెరిచి వదిలేసిన notebook కి GPU **allocated**, కానీ 0% busy. రుమాలు వేసి ఆపుకున్న bus సీటు లాంటిది: సీటు పోయింది, కూర్చున్నవాళ్లు లేరు. ఎప్పుడూ రెండూ గమనించండి.

వీటిని NVIDIA `dcgm-exporter`, Prometheus (Week 1) తో పోగుచేయండి:

| ఏం గమనించాలి? | ఎందుకు? |
|---|---|
| GPU utilization | సుమారుగా, busy గా ఉందా? |
| వాడిన GPU memory | చిన్న GPUs, లేదా పంచుకోవడం సరిపోతుందా? |
| Power వాడకం | Utilization ఎక్కువ, power తక్కువ అంటే పని సమర్థంగా లేకపోవచ్చు |
| XID errors, memory (ECC) errors | Hardware, drivers చెడిపోతున్న గుర్తులు |
| వేడి | మరీ వేడెక్కితే GPUs slow అవుతాయి |

> **Exporter version బట్టి metric పేర్లు మారతాయి.** పాత versions `DCGM_FI_DEV_GPU_UTIL` (0–100) లాంటి పేర్లు వాడతాయి. కొత్తవి units కలుపుతాయి, `DCGM_FI_DEV_GPU_UTIL_RATIO` (0–1) లాంటివి. Alerts రాసే ముందు మీ సొంత `/metrics` page చూడండి.

సాదా "GPU utilization" గురించి ఒక హెచ్చరిక: **ఏదో ఒకటి** నడుస్తోందని మాత్రమే అది చెప్తుంది. తన శక్తిలో కొంచెమే వాడుతూ కూడా GPU 100% చూపించొచ్చు. LLM serving కి **ఒక్కో GPU కి second కి ఎన్ని tokens** అనేది చాలా మంచి కొలత.

### Turning percentages into money {#turning-percentages-into-money}

Percentages వింటే ఏం కాదనిపిస్తుంది, అందుకే డబ్బులోకి మార్చండి. గంటకి $2.50 ఉన్న 32 GPUs అనుకుందాం:

```python
gpus, price, hours = 32, 2.50, 730
bill = gpus * price * hours
for name, share in [("allocated", 0.90), ("busy", 0.60), ("productive", 0.35)]:
    print(f"{name:10} {share:.0%}   ${bill * share:,.0f} of ${bill:,.0f} a month")
# allocated  90%   $52,560 of $58,400 a month
# busy       60%   $35,040 of $58,400 a month
# productive 35%   $20,440 of $58,400 a month
```

అంటే నెలకి $38,000 కి పనికొచ్చేది ఏమీ రావట్లేదు. ఒక్కో ఖాళీకి **వేరే** కారణం, వేరే పరిష్కారం:

| ఖాళీ | మామూలు కారణం | పరిష్కారం |
|---|---|---|
| Allocate అవ్వలేదు (10%) | పని లేదు, లేదా మిగిలిన చోటులో jobs పట్టట్లేదు | తక్కువ nodes, లేదా బాగా సర్దడం |
| Allocate అయింది, busy కాదు (30 points) | మర్చిపోయిన notebooks, data కోసం ఆగిన jobs | తనంతట తానే shutdown, వేగంగా data loading |
| Busy, కానీ ఉపయోగం లేదు (25 points) | చిన్న batches, పదే పదే fail అయ్యే runs | Batching, checkpoints |

100% కోసం ప్రయత్నించకండి. పూర్తిగా నిండిన cluster కి పొడవైన queue ఉంటుంది, అత్యవసరమైన job కి చోటు ఉండదు. చాలా teams కి 70 నుంచి 85% allocated హాయిగా ఉంటుంది.

---

## 2. Sharing One GPU {#2-sharing-one-gpu}

చిన్న models, notebooks, development లాంటి చాలా పనులకి మొత్తం GPU అక్కర్లేదు.

| పద్ధతి | ఎలా పనిచేస్తుంది? | Isolation | దేనికి మంచిది? |
|---|---|---|---|
| **MIG** | Hardware నే విడివిడి GPUs గా ముక్కలు చేస్తారు, ఒక్కోదానికి సొంత memory | గట్టిది | Production, కొన్ని teams |
| **Time-slicing** | Jobs వంతులవారీగా వాడతాయి | లేదు: ఒక job memory అంతా తినేయొచ్చు | Notebooks, development |
| **MPS** | Processes ఒకే GPU మీద ఒకేసారి నడుస్తాయి | కొంతవరకు | కొన్ని చిన్న, నమ్మకమైన processes |

MIG apartment లాంటిది: విడివిడి flats, మధ్యలో నిజమైన గోడలు. Time-slicing అందరూ పంచుకునే బల్ల లాంటిది: చవక, కానీ వేరేవాళ్లు చెత్త వదిలి వెళ్లొచ్చు. MIG కొన్ని data-centre GPUs లో మాత్రమే ఉంటుంది.

Hardware ని ముక్కలు చేసే ముందు, **ఒకే** server నుంచి కొన్ని models serve చేయొచ్చేమో చూడండి. ఉదా. vLLM ఒక base model ని, దానితో చాలా చిన్న LoRA adapters ని (Week 14) load చేయగలదు.

### Choosing, for three real cases {#choosing-for-three-real-cases}

**ఎనిమిది మంది data scientists, ఒక్కొక్కరికి notebook.** Type చేస్తారు, ఆలోచిస్తారు, గంటకి రెండు నిమిషాలు బరువైనది run చేస్తారు. ఎనిమిది పూర్తి GPUs అయితే రోజంతా నిద్రపోతాయి. రెండు GPUs మీద **time-slicing** చాలు: ఎవరైనా memory నింపేస్తే colleague కి error వస్తుంది, టీ దగ్గర మాట్లాడుకుని సరిచేసుకుంటారు.

**వేరే వేరే customers కోసం production లో మూడు చిన్న models.** ఒకటి ఇంకోదాన్ని ఎప్పుడూ ఇబ్బంది పెట్టకూడదు. గోడలు కావాలి: **MIG**, ఒక్కోదానికి ఒక ముక్క. ఒక model పిచ్చిగా చేసినా మిగతా రెండిటికీ తెలియదు.

**ఒకే model కి, ఇరవై మంది customers కోసం fine-tune చేసిన ఇరవై versions.** Hardware ని పంచకండి. **Model** ని పంచండి: base ఒక్కసారి load చేసి, ఇరవై చిన్న LoRA adapters కలపండి. 16 GB model ఇరవై copies కి 320 GB కావాలి. ఒక base + adapters ఒకే card లో పడతాయి.

మూడిటి వెనక ప్రశ్న ఒక్కటే: **ఒకటి తేడాగా ప్రవర్తిస్తే ఏమవుతుంది?** "Office లో చిన్న మాట" అయితే హాయిగా పంచుకోండి. "Customer ఫోన్ చేస్తారు" అయితే గోడలు కావాలి.

---

## 3. Queues & Fair Sharing With Kueue {#3-queues--fair-sharing-with-kueue}

Kubernetes ని batch jobs కోసం design చేయలేదు. పది teams నిండిన cluster కి training jobs పంపితే, ముందు వచ్చినవాళ్లదే. పెద్ద job సగం మొదలై ఆగిపోవచ్చు: కావాల్సిన ఎనిమిది GPUs లో నాలుగు reserve చేసుకుని, మిగతావాటి కోసం ఆగుతూ, **ఏమీ చేయకుండా**.

**Kueue** ఒక queue కలుపుతుంది. కావాల్సినవన్నీ దొరికేదాకా jobs ఆగుతాయి, తర్వాత **అన్నీ కలిసి** మొదలవుతాయి:

```yaml
apiVersion: kueue.x-k8s.io/v1beta2
kind: ResourceFlavor
metadata:
  name: a100
spec:
  nodeLabels:
    gpu-type: a100                  # a label you put on those nodes
---
apiVersion: kueue.x-k8s.io/v1beta2
kind: ClusterQueue
metadata:
  name: research
spec:
  namespaceSelector: {}             # every namespace may use it; restrict this in production
  resourceGroups:
  - coveredResources: ["cpu", "memory", "nvidia.com/gpu"]
    flavors:
    - name: a100
      resources:
      - name: cpu
        nominalQuota: 128
      - name: memory
        nominalQuota: 1Ti
      - name: nvidia.com/gpu
        nominalQuota: 16            # this team's share
---
apiVersion: kueue.x-k8s.io/v1beta2
kind: LocalQueue
metadata:
  name: research-queue
  namespace: research
spec:
  clusterQueue: research
```

వాడటానికి ఒక్క label చాలు:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: finetune-support-model
  namespace: research
  labels:
    kueue.x-k8s.io/queue-name: research-queue
spec:
  parallelism: 2
  completions: 2
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: train
        image: registry.example.com/train:1.4.0
        resources:
          requests: { cpu: "8", memory: 64Gi, nvidia.com/gpu: 4 }
          limits: { memory: 64Gi, nvidia.com/gpu: 4 }
```

(ఇక్కడి రెండు Pods విడివిడిగా నడుస్తాయి. Pods **మధ్య** కలిపి train చేయాలంటే ముందు page లోని Kubeflow Trainer, Ray లాంటి launcher కూడా కావాలి.)

Teams వాడని quota ని ఒకరి నుంచి ఒకరు **అప్పు** కూడా తీసుకోవచ్చు, అసలు team కి అవసరమైనప్పుడు తిరిగి ఇచ్చేస్తారు. న్యాయం, ఎక్కువ utilization రెండూ అలాగే వస్తాయి.

**GPUs అడగడానికి కొత్త దారి:** Kubernetes **Dynamic Resource Allocation (DRA)** తో, GPUs లెక్కపెట్టడం మాత్రమే కాకుండా, Pod తనకి కావాల్సిన device ని వివరించొచ్చు, "కనీసం 40 GB ఉన్న GPU" లాంటిది. కొత్త versions లో ఇది stable, కానీ మీ GPU driver, tools దీన్ని support చేస్తాయా అని చూసుకోండి.

### Why half-started jobs are so harmful {#why-half-started-jobs-are-so-harmful}

8 GPUs ఖాళీగా ఉన్న cluster, ఒక్కోదానికి 8 కావాల్సిన రెండు jobs ఊహించుకోండి:

```text
Without a queue                          With Kueue
job A gets 4 GPUs, waits for 4 more      job A gets all 8 and runs
job B gets 4 GPUs, waits for 4 more      job B waits, holding nothing
→ both wait forever, 8 GPUs idle         → A finishes, then B runs
```

ఎడమవైపు ఉన్నదాన్ని **deadlock** అంటారు. ఇద్దరూ ఒక్కో chopstick పట్టుకుని, మర్యాదగా ఇంకొకరి కోసం ఆగుతున్నారు. Dashboard లో cluster 100% allocated అని కనిపిస్తుంది, వారాంతం అంతా ఏమీ జరగదు.

### "Why is my job still waiting?" {#why-is-my-job-still-waiting}

ప్రతి వారం ఇది అడుగుతారు, ఒక్క నిమిషంలో జవాబు చెప్పడం నేర్చుకోండి:

```bash
kubectl get workloads -n research                       # is it admitted, or still waiting?
kubectl describe workload <name> -n research            # the reason is in the conditions
kubectl get clusterqueue research -o yaml               # how much of the quota is used?
```

మామూలు కారణాలు: team తన వాటా వాడేసింది, job అడిగింది quota **ఎప్పటికీ** ఇవ్వలేనిది (16 లో 17 GPUs అంటే ఎప్పటికీ ఆగాల్సిందే), లేదా queue పేరున్న label లేదు, అందుకే ఆ job సంగతే Kueue కి తెలియదు.

---

## 4. Adding & Removing GPU Nodes {#4-adding--removing-gpu-nodes}

పని ఉన్నంతసేపే ఖరీదైన nodes ఉంచండి. Pods ఆగి ఉంటే **Karpenter** nodes తయారుచేస్తుంది, తర్వాత తీసేస్తుంది:

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: gpu-training
spec:
  template:
    spec:
      taints:
      - key: nvidia.com/gpu
        effect: NoSchedule             # keeps ordinary Pods off expensive nodes
      requirements:
      - key: karpenter.sh/capacity-type
        operator: In
        values: ["spot", "on-demand"]
      - key: karpenter.k8s.aws/instance-family
        operator: In
        values: ["g5", "g6"]
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: gpu
  limits:
    nvidia.com/gpu: 16                 # a hard ceiling, so a bug can't buy 200 GPUs
  disruption:
    consolidationPolicy: WhenEmpty
    consolidateAfter: 5m
```

మీ budget ని రెండు settings కాపాడతాయి: **taint**, చిన్న web service ఒకటి GPU node ని బతికించి ఉంచకుండా, ఇంకా **limit**. (Taint ఉన్న node మీదకి వెళ్లాలంటే మీ GPU Pods కి `nvidia.com/gpu` కోసం సరిపోయే **toleration** ఉండాలి.)

**మొదలవ్వడం నెమ్మది.** కొత్త GPU node కి కొన్ని నిమిషాలు పట్టొచ్చు: machine మొదలవ్వాలి, పెద్ద image download అవ్వాలి, model load అవ్వాలి. తొందర చేయాలంటే:

- Images చిన్నవిగా ఉంచండి, లేదా nodes మీద ముందే పెట్టండి.
- Model files ని image లోపల కాకుండా, GPUs దగ్గర fast storage లో పెట్టండి.
- Live traffic కోసం ఒక అదనపు server ని సిద్ధంగా, నడుస్తూ ఉంచండి.

---

## 5. Spot GPUs & Checkpoints {#5-spot-gpus--checkpoints}

Spot machines చాలా చవక, కానీ పెద్దగా చెప్పకుండానే మాయమవ్వొచ్చు. Training కి దీనికి జవాబు **checkpoints** save చేయడం. Game లో level దాటగానే save చేసినట్టు: చనిపోయినా అక్కడి నుంచే మొదలు.

లాభమేనా? లెక్కేద్దాం (ధరలు ఉదాహరణకే):

```python
def spot_cost(hours, price, interruptions, checkpoint_every_h, restart_h):
    lost = interruptions * (checkpoint_every_h / 2 + restart_h)   # on average, half an interval is lost
    total_hours = hours + lost
    return round(total_hours, 2), round(total_hours * price, 2)

print("on-demand:", 10 * 4.00)                                   # on-demand: 40.0
print("spot:     ", spot_cost(10, 1.60, interruptions=3, checkpoint_every_h=0.5, restart_h=0.2))
# spot:      (11.35, 18.16)
```

కొంచెం నెమ్మది, కానీ సగం కంటే తక్కువ ధర. Checkpoints లేకపోతే, ఆగిన ప్రతిసారీ సున్నా నుంచి మొదలుపెట్టాల్సి రావొచ్చు.

Spot కి rules: machine **బయట** ఉన్న storage లో save చేయండి, అక్కడి నుంచి కొనసాగడం నిజంగా పనిచేస్తోందా అని **test చేయండి**, కొన్ని రకాల machines ఒప్పుకోండి, live service కి ఉన్న ఒకే ఒక్క copy కి ఎప్పుడూ వాడకండి.

### How often should you save? {#how-often-should-you-save}

దాచడానికి కూడా సమయం పడుతుంది, అందుకే సమతూకం కావాలి. ఒక checkpoint రాయడానికి training 1 నిమిషం ఆగుతుంది, spot machine దాదాపు 5 గంటలకోసారి మాయమవుతుంది అనుకుందాం:

```python
def wasted_minutes_per_hour(every_min: float, save_min: float = 1.0, hours_between_losses: float = 5.0) -> float:
    saving = 60 / every_min * save_min
    repeating = (every_min / 2) / hours_between_losses
    return round(saving + repeating, 1)

for every in (5, 25, 60, 240):
    print(f"every {every:3} min: {wasted_minutes_per_hour(every)} minutes wasted per hour")
# every   5 min: 12.5 minutes wasted per hour
# every  25 min: 4.9 minutes wasted per hour
# every  60 min: 7.0 minutes wasted per hour
# every 240 min: 24.2 minutes wasted per hour
```

మరీ తరచుగా అయితే దాచడం తప్ప ఏమీ చేయరు. మరీ అరుదుగా అయితే గంటల పని మళ్లీ చేస్తారు. ఇక్కడ మంచి చోటు దాదాపు 25 నిమిషాలకోసారి. మీ సొంత numbers పెట్టి చూడండి.

### What belongs in a checkpoint? {#what-belongs-in-a-checkpoint}

Model weights మాత్రమే కాదు. ఏమీ జరగనట్టు కొనసాగాలంటే optimizer state, learning rate schedule, step number, data లో ఎక్కడిదాకా వచ్చామో కూడా కావాలి. ఒక్కటి లేకపోయినా training "కొనసాగుతుంది", కానీ loss ఒక్కసారిగా పెరుగుతుంది, ఎందుకో ఎవరికీ తెలియదు.

మామూలు మంగళవారం test చేయండి: కావాలనే job ని ఆపేసి, మళ్లీ మొదలుపెట్టి, loss curves పోల్చండి. ఎప్పుడూ restore చేసి చూడని checkpoint, ఎవరూ check చేయని fire extinguisher లాంటిది.

---

## 6. Keeping the Cluster Healthy {#6-keeping-the-cluster-healthy}

పెద్ద training job లో **ఒక్క** పాడైన GPU మిగతావన్నిటినీ ఆపేయగలదు. అందుకే hardware సమస్యలు ఆశ్చర్యాలు కాదు, ముందే plan చేయాల్సిన మామూలు విషయాలు.

| గుర్తు | బహుశా అర్థం | ఏం చేయాలి? |
|---|---|---|
| Logs లో XID errors | Driver, hardware, లేదా application లోపం. ఆ number వెతికి చూడండి | Node కి పని పంపడం ఆపి, check చేయండి |
| పెరుగుతున్న ECC memory errors | Memory చెడిపోతోంది | Node ని drain చేసి, మార్చండి |
| ఒక worker చాలా నెమ్మది | మరీ వేడెక్కడం, లేదా cable, network పాడవ్వడం | మిగతావాటితో పోల్చండి |
| Pod కి GPU కనిపించట్లేదు | Driver, device plugin సమస్య | GPU Operator Pods చూడండి |

```bash
kubectl cordon gpu-node-7                                              # no new work here
kubectl drain gpu-node-7 --ignore-daemonsets --delete-emptydir-data    # move the running work away
```

`--delete-emptydir-data` ఆ Pods లోని తాత్కాలిక data ని delete చేస్తుంది. ముందు checkpoints వేరేచోట save అయ్యాయో లేదో చూసుకోండి.

**Upgrades.** Drivers, CUDA, frameworks ఒకదానితో ఒకటి సరిపోవాలి. **ఒక్క node** upgrade చేసి, చిన్న test job నడిపి, తర్వాత చిన్న గుంపులుగా ముందుకెళ్లండి. Cluster మొత్తాన్నీ ఒకేసారి ఎప్పుడూ upgrade చేయకండి.

పెద్ద jobs ముందు **చిన్న health test**, ఉదా. కాసేపు GPU-to-GPU communication test. Training లో ఆరు గంటలు గడిచాక పాడైన node కనుక్కోవడం కంటే ఇది చాలా చవక. దూర ప్రయాణం ముందు tyres లో గాలి చూసుకున్నట్టు.

### A morning with a slow job {#a-morning-with-a-slow-job}

8 machines మీద training ఒక్కసారిగా 40% నెమ్మదైంది. ఏదీ crash అవ్వలేదు. కారణం ఇలా వెతకండి:

1. **అన్ని machines నెమ్మదా, ఒక్కటేనా?** ఈ రకం training లో workers అందరూ అన్నిటికంటే slow ఉన్నదాని కోసం ఆగుతారు. అందుకే **ఒక్కో worker** step సమయం పోల్చండి. ఏడిటికి 0.8 s, ఒకదానికి 1.3 s. దొరికింది.
2. **దానిలో తేడా ఏంటి?** gpu-node-7 లో `nvidia-smi` చూస్తే 88 °C, clock speed తగ్గిపోయింది. మిగతా nodes 65 °C.
3. **చేయండి:** checkpoint దాచి, node ని `cordon` చేసి, బాగున్న node మీద job మళ్లీ మొదలుపెట్టండి.
4. **తర్వాత బాగుచేయండి:** fan పాడైంది. Node తిరిగి వచ్చే ముందు చిన్న test pass అవ్వాలి.

కొన్ని dollars fan ఒకటి 64 GPUs ని నెమ్మది చేసింది. గంటకి $2.50 చొప్పున, ఎవరూ చూడని **ప్రతి గంటా** దాదాపు $64 వృథా. అందుకే "ఒక worker మిగతావాటి కంటే చాలా slow" అనే alert మొదటి రోజే తన ఖర్చు రాబడుతుంది.

ఒక్కో node కి చిన్న list పెట్టండి: తేదీ, problem, ఏం చేశారు. కొన్ని machines కి అదృష్టం ఉండదు. నెలలో మూడో entry వస్తే vendor కి తిరిగి పంపమని అర్థం.

---

## 7. FinOps: Understanding the Bill {#7-finops-understanding-the-bill}

FinOps ఒక చక్రంలా నడుస్తుంది: ఖర్చులు **చూడండి**, **మెరుగు చేయండి**, **అదుపులో ఉంచండి**.

### ప్రతిదానికీ tag పెట్టండి {#tag-everything}

ఎవరిదో తెలియని ఖర్చు ఎప్పటికీ తగ్గదు. ప్రతిదాని మీదా `team`, `project`, `environment` తప్పనిసరి చేయండి, అవి లేని resources ని ఆపేయండి (policy as code, Week 4).

| పద్ధతి | అర్థం |
|---|---|
| **Showback** | ఒక్కో team తన ఖర్చు చూస్తుంది |
| **Chargeback** | ఒక్కో team తన సొంత budget నుంచి కడుతుంది |

Showback తో మొదలుపెట్టండి. Number కనిపిస్తే చాలు, తరచుగా ప్రవర్తన మారుతుంది. Kubernetes లో **OpenCost** bill ని namespace, label ప్రకారం విడదీస్తుంది. LLM API ఖర్చులు మీ AI gateway (Week 11) నుంచి వస్తాయి.

### Unit costs: ఒక్కోదానికి ఎంత? {#unit-costs}

"మేం $40,000 ఖర్చు చేశాం" అంటే మంచిదో కాదో తెలియదు. "**తీర్చిన ఒక్కో ticket కి $0.03**" అంటే తెలుస్తుంది. Customers మూడు రెట్లు అయినందుకు మొత్తం ఖర్చు రెట్టింపు అయితే, అది చాలా మంచి వార్త.

Self-hosted models కి unit cost, GPU ఎంత busy గా ఉందో దాని మీద గట్టిగా ఆధారపడుతుంది:

```python
def cost_per_million_tokens(gpu_per_hour, tokens_per_second, busy):
    tokens_per_hour = tokens_per_second * 3600 * busy
    return round(gpu_per_hour / tokens_per_hour * 1_000_000, 2)

for busy in (1.0, 0.6, 0.1):
    print(f"{busy:.0%} busy: ${cost_per_million_tokens(2.50, 1500, busy)}")
# 100% busy: $0.46
# 60% busy: $0.77
# 10% busy: $4.63
```

అదే GPU, అదే model, **పది రెట్ల** ధర. "Self-hosting చవకా?" అనేదానికి నిజాయితీ జవాబు అదే: busy గా ఉంచితేనే. Engineers సమయం కూడా కలపండి.

### From a big number to a useful one {#from-a-big-number-to-a-useful-one}

నెల bill $32,000 నుంచి $40,000 అయింది. చెడ్డదా? సరిగ్గా చూద్దాం:

| | పోయిన నెల | ఈ నెల |
|---|---|---|
| మొత్తం ఖర్చు | $32,000 | $40,000 |
| పరిష్కరించిన tickets | 800,000 | 1,330,000 |
| **ఒక ticket కి ఖర్చు** | **$0.040** | **$0.030** |

Bill 25% పెరిగింది, కానీ ఒక ticket కి ఖర్చు 25% **తగ్గింది**. చివరి line లేకపోతే "ఖర్చు problem" గురించి ఎవరినో సంజాయిషీ అడిగేవారు.

మంచి unit ఎలా ఎంచుకోవాలి? **వ్యాపారం** ఇప్పటికే లెక్కపెట్టేది అయ్యుండాలి: పరిష్కరించిన ticket, process చేసిన document, active user. Engineers కి "tokens" మంచి unit ఏ, కానీ అక్కర్లేని token కి ఏ customer కూడా ఇష్టంగా డబ్బు కట్టరు. **సరిగ్గా అయినవే** లెక్కపెట్టండి. అన్ని ప్రయత్నాలూ లెక్కపెడితే, ticket కి ఐదుసార్లు ప్రయత్నించే bot అద్భుతంగా చవకగా కనిపిస్తుంది.

---

## 8. Where the Savings Are {#8-where-the-savings-are}

పై నుంచి మొదలుపెట్టండి. మొదటి rows సులువు, safe:

| ఏం చేయాలి? | శ్రమ | మామూలుగా వచ్చే ఫలితం |
|---|---|---|
| ఖాళీ notebooks, test clusters ఆపేయడం | తక్కువ | తరచుగా అతి తొందరగా దొరికే లాభం |
| వాడని disks, పాత checkpoints, పాత images delete చేయడం | తక్కువ | పట్టించుకోకపోతే ప్రతి నెలా పెరుగుతుంది |
| సరైన GPU size ఎంచుకోవడం | మధ్యస్థం | చాలా jobs అవసరం కంటే పెద్ద GPUs మీద ఉంటాయి |
| మంచి batching, quantization | మధ్యస్థం | ఒక్కో GPU కి ఎక్కువ requests |
| Training, batch jobs కి spot | మధ్యస్థం | ఎక్కువ |
| Prompt caching, routing (Weeks 6, 11) | మధ్యస్థం | LLM APIs కి ఎక్కువ |
| ఎప్పుడూ ఉండే వాడకానికి commitments | తక్కువ, కానీ దీర్ఘకాలం | ఎక్కువ: ఇది **చివర్లో** చేయండి |

Commitments ఎందుకు చివర్లో? ముందే commit అయి, తర్వాత optimize చేస్తే, వృథాకి ఏళ్ల తరబడి డబ్బు కడతామని సంతకం చేసినట్టే.

**ఖర్చులు మళ్లీ పెరగకుండా ఆపేవి:**

- 50%, 80%, 100% దగ్గర budget alerts, finance కి మాత్రమే కాదు, **team** కి కూడా
- వింతగా పెరిగిన **రోజువారీ** ఖర్చుకి alert, నెలకి ఒకసారి వస్తే అప్పటికే ఆలస్యం
- Development GPUs రాత్రి తమంతట తామే ఆగిపోవడం
- GPU nodes లెక్కకి ఒక హద్దు
- ఒక్కో team dashboard మీద వేగం, quality పక్కనే ఒక్కో request కి ఖర్చు

---

## 9. A Weekly Routine {#9-a-weekly-routine}

ముప్పై నిమిషాలు, ప్రతిసారీ అవే ప్రశ్నలు:

1. ఏ GPUs **allocated అయి ఖాళీగా** ఉన్నాయి? అవి ఎవరివి?
2. Jobs ఎంతసేపు **ఆగాయి**? Quotas న్యాయంగా ఉన్నాయా?
3. ఏ nodes లో **errors** వచ్చాయి?
4. **ఖర్చు**లో ఎక్కువగా మారింది ఏది, ఎందుకో మనకి తెలుసా?
5. **ఒక్కోదానికి** (request, ticket, training run) ఖర్చు ఎంత, ఎటు వెళ్తోంది?
6. ఈ వారం చేసే **ఒక్క** మెరుగు ఏది?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Utilization** | Allocated, busy, productive మూడూ వేరు |
| **MIG, time-slicing, MPS** | గోడలు, వంతులు, లేదా ఒకే గది పంచుకోవడం |
| **Kueue** | న్యాయమైన queues, jobs అన్నీ కలిసి మొదలవుతాయి |
| **Karpenter** | కావాల్సినప్పుడు nodes వస్తాయి, గట్టి హద్దు దాకా |
| **Spot, checkpoints** | కొనసాగించగలిగితే సగం కంటే తక్కువ ధర |
| **Node health** | పెద్ద job ని పాడుచేసే ముందే చెడ్డ node ని drain చేయండి |
| **Unit cost** | మొత్తం మాత్రమే కాదు, ఒక్కో పనికొచ్చే ఫలితానికి ఖర్చు |
| **ఆదా వరుస** | వృథా తీసేయండి, తర్వాత optimize, తర్వాత commit |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **అన్నిటికంటే ఖరీదైన GPU, ఏమీ చేయకుండా కూర్చున్నదే.** మంచి operations, మంచి ఖర్చు అదుపు రెండూ ఒకే అలవాటు.

దీంతో Week 13 పూర్తయింది. ఒక్క GPU నుంచి, serving engines, అందరూ పంచుకునే, ఆరోగ్యంగా, అందుబాటు ధరలో ఉండే మొత్తం clusters దాకా AI infrastructure చూశాం. తర్వాత **Week 14** లో ఈ infrastructure ని కొత్త పనికి వాడదాం: fine-tuning తో **model నే మార్చడం**.
