---
title: "Cloud Platforms for AI"
description: "AI కోసం AWS, Azure, Google Cloud: permissions, networking, storage, compute ఎంచుకోవడం, రెడీగా ఉన్న AI services, ఖర్చు."
weight: 5
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 3 లో models train చేసి deploy చేశాం. కానీ ఏ machines మీద? చాలా teams servers కొనవు. Computers, storage, రెడీగా ఉన్న AI services అన్నీ cloud company నుంచి **అద్దెకి** తీసుకుంటాయి: **AWS**, **Microsoft Azure**, లేదా **Google Cloud**.

భోజనం ఎలా తెచ్చుకుంటామో అలాగే ఆలోచించండి:

| Cloud model | దేనిలాంటిది? | మీరు చూసుకునేది | Example |
|---|---|---|---|
| **IaaS** (infrastructure) | వంటగది అద్దెకి తీసుకోవడం | Hardware పైన దాదాపు అన్నీ | GPU ఉన్న virtual machine |
| **PaaS / managed service** | అన్నీ కోసి ఇచ్చిన వంట kit | మీ app, data | Managed Kubernetes లేదా PostgreSQL |
| **AI model API** | Hotel | మీ order మాత్రమే | Amazon Bedrock లో Claude |

కిందికి వెళ్లేకొద్దీ పని తగ్గుతుంది, మన చేతిలో నియంత్రణ కూడా తగ్గుతుంది. ఏ భాగానికి ఏ row సరైనదో ఎంచుకోవడమే cloud architecture లో సగం పని.

ఈ page లో **ఆలోచనలు** నేర్చుకుందాం, అవి అన్ని clouds లో ఒకటే. పేర్లకి ఒక table ఉంది. ఒక cloud బాగా నేర్చుకుంటే మిగతావి సులువు.

> **భయం లేకుండా practice చేయండి:** మూడు clouds లోనూ free credits లేదా free tier ఉన్నాయి. ఏదైనా create చేసే ముందు **budget alert** పెట్టండి. ఆపడం మర్చిపోయిన ఒక్క GPU machine, ఒక్క రోజులో మంచి dinner కంటే ఎక్కువ bill వేయగలదు. Free tier లో GPUs దాదాపు ఉండవు.

---

## 1. Regions & Zones {#1-regions--zones}

- **Region** అంటే ఒక ప్రదేశం, ఉదా. Ireland, Virginia.
- **Availability zone** అంటే ఆ region లో విడిగా ఉండే ఒకటి లేదా ఎక్కువ data centres.

Region ఒక ఊరు అనుకుంటే, zones ఆ ఊరిలో వేరు వేరు వీధులు. ఒక వీధిలో current పోయినా ఇంకో వీధిలో ఉంటుంది.

| నిర్ణయం | ఎందుకు ముఖ్యం? |
|---|---|
| **ఏ region?** | Users ఎంత దూరం, data ఎక్కడ ఉండాలో చట్టం ఏం చెప్తోంది, ధర, **మీకు కావాల్సిన GPU లేదా model అక్కడ ఉందా** |
| **ఎన్ని zones?** | రెండు లేదా ఎక్కువ. ఒకటి పడిపోయినా మీ app ఆగదు |

AI కి అయితే **ముందు** అక్కడ దొరుకుతుందా చూడండి. కొత్త GPUs, కొత్త models మొదట కొన్ని regions లోనే వస్తాయి. మీ account లో GPU **quota** సున్నా కూడా ఉండొచ్చు. పెంచమని ముందే అడగండి, ఒప్పుకోవడానికి రోజులు పట్టొచ్చు.

### Choosing a region, worked through {#choosing-a-region-worked-through}

ముంబైలో ఒక hospital, patient notes ని summarize చేసే assistant కావాలంటోంది. ప్రశ్నలు వరుసగా చూద్దాం:

1. **ముందు చట్టం, contract.** Patient data India లోనే ఉండాలా? అవును అంటే చాలా regions ఇప్పటికే పోయాయి. ధర తక్కువని దీన్ని వదులుకోలేం.
2. **ఆ service అక్కడ ఉందా?** మీకు కావాల్సిన model ఆ region లో ఉందా? Provider region table తెరిచి చూడండి. ఉందని అనుకోకండి.
3. **దూరం.** ముంబై నుంచి Virginia వెళ్లి రావడానికి దాదాపు 200 ms. 3 సెకన్లు పట్టే chat జవాబుకి ఎవరూ గమనించరు. వరుసగా 20 చిన్న calls చేసే screen కి అది 4 సెకన్లు.
4. **ధర.** అదే GPU ఒక region లో ఇంకోదాని కంటే బాగా ఎక్కువ ఉండొచ్చు.

Model APIs లో **cross-region** options తో జాగ్రత్త. కొన్ని requests ని వేరే region కి పంపి ఎక్కువ capacity ఇస్తాయి. సౌకర్యమే, కానీ మొదటి ప్రశ్నకి మీరిచ్చిన జవాబుని చెప్పకుండా పాడుచేయొచ్చు.

### What does a zone failure look like? {#what-does-a-zone-failure-look-like}

ఒక data centre కి current పోయింది. మీ servers అన్నీ ఆ zone లోనే ఉంటే, అది తిరిగి వచ్చేదాకా మీరు offline, గంటలు పట్టొచ్చు. సగం ఇంకో zone లో ఉంటే, load balancer కొన్ని సెకన్లలో గమనించి అందరినీ అటు పంపుతుంది. కానీ ఆ మిగిలిన సగం **మొత్తం** traffic మోయాలి. అందుకే కొంచెం ఖాళీ ఉంచుకోండి, లేదా వేగంగా తనంతట తానే scale అయ్యేలా పెట్టండి.

---

## 2. The Same Ideas, Three Sets of Names {#2-the-same-ideas-three-sets-of-names}

| ఏం కావాలి? | AWS | Azure | Google Cloud |
|---|---|---|---|
| Virtual machines | EC2 | Virtual Machines | Compute Engine |
| Kubernetes | EKS | AKS | GKE |
| Servers చూసుకోకుండా containers | ECS on Fargate | Container Apps | Cloud Run |
| Functions | Lambda | Functions | Cloud Run functions |
| Object storage | S3 | Blob Storage | Cloud Storage |
| Managed PostgreSQL | RDS, Aurora | Azure Database for PostgreSQL | Cloud SQL, AlloyDB |
| Data warehouse | Redshift | Microsoft Fabric | BigQuery |
| Queue / events | SQS, EventBridge | Service Bus, Event Grid | Pub/Sub |
| Secrets | Secrets Manager | Key Vault | Secret Manager |
| Permissions | IAM | Entra ID, Azure RBAC | IAM |
| Container images | ECR | Container Registry | Artifact Registry |
| **ML platform** | SageMaker AI | Azure Machine Learning | Agent Platform (పాత పేరు Vertex AI) |
| **Foundation models** | Bedrock | Microsoft Foundry | Agent Platform (పాత పేరు Vertex AI) |

Cloud AI products కి పేర్లు తరచుగా మారతాయి. ఉదాహరణకి 2026 లో Google, **Vertex AI** ని **Gemini Enterprise Agent Platform** లో కలిపేసింది. పాత పేర్లు job ads లో, పాత docs లో, code లో ఇంకా ఏళ్ల తరబడి కనిపిస్తాయి. ఒక service **ఏం చేస్తుందో** తెలుసుకోండి, అప్పుడు పేరు పెద్ద విషయం కాదు. ఊరి పేరు మారినా దారి మారదు కదా.

---

## 3. Identity & Access {#3-identity--access}

Cloud లో అన్నిటికంటే ముఖ్యమైనది permissions. చాలా పెద్ద ప్రమాదాల వెనక ఉండేది కూడా ఇదే.

ప్రతి permission ఒకే ప్రశ్నకి జవాబు: **ఎవరు**, **ఏం** చేయొచ్చు, **దేని మీద**?

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadModelsOnly",
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::acme-models/fraud/*"
    }
  ]
}
```

ఈ AWS policy తో model server fraud models ని **చదవగలదు**, అంతే. Delete చేయలేదు, వేరే teams files చూడలేదు. Hotel room card లాంటిది: మీ room తలుపు మాత్రమే తెరుస్తుంది.

| ❌ ఇలా వద్దు | ✅ ఇలా చేయండి |
|---|---|
| `"Action": "*"`, `"Resource": "*"` | సరిగ్గా కావాల్సిన పనులు, కావాల్సిన వాటి మీద మాత్రమే |
| Code లో, laptop లో access keys | Role నుంచి వచ్చే కొద్దిసేపటి credentials |
| అందరూ వాడే ఒకే admin account | ఎవరి login వాళ్లది, multi-factor authentication తో |
| Kubernetes Secrets లో దాచిన keys | **Workload identity**: ప్రతి Pod కి తన సొంత cloud role |

**Workload identity** పేరు గుర్తుంచుకోండి, ప్రతి cloud లో ఇది ఉంటుంది: AWS లో EKS Pod Identity లేదా IRSA, Azure, Google Cloud లో Workload Identity. Pod తనెవరో నిరూపించుకుంటుంది, కొద్దిసేపే పనిచేసే credentials తీసుకుంటుంది. దొంగిలించడానికి key అసలు ఉండదు. Week 1 లో CI pipeline లో చూసిన OIDC ఆలోచనే ఇది.

### How a request is judged {#how-a-request-is-judged}

మీ code ఒక file అడిగితే, cloud rules ని ఈ వరుసలో చూస్తుంది:

```text
1. Does any rule say DENY?      yes ──► refused, whatever else is written
2. Does any rule say ALLOW?     yes ──► permitted
3. Nothing matches              ───► refused
```

అంటే default "కాదు", "deny" ఎప్పుడూ గెలుస్తుంది. Companies దీనితో పైనుంచే గట్టి హద్దులు పెడతాయి. "ఎవరూ storage ని public చేయకూడదు" లాంటివి ఏ ఒక్క team తీసేయలేదు.

### Solving "Access Denied" {#solving-access-denied}

Model load చేసేటప్పుడు మీ Pod కి `AccessDenied` వచ్చింది. `"*"` పెట్టేయాలన్న కోరిక ఆపుకోండి. ఈ వరుసలో చూడండి:

1. **నిజంగా నేను ఎవరు?** AWS లో Pod లోపల `aws sts get-caller-identity` run చేయండి. చాలాసార్లు మీరనుకున్న role కాదు.
2. **Message చదవండి.** ఏ action, ఏ resource అనేది పేరు పెట్టి చెప్తుంది, `acme-models` మీద `s3:ListBucket` లాగా.
3. **చిన్న తేడాలు గమనించండి.** File చదవడం, folder లో ఏముందో **list** చేయడం రెండు వేరే permissions. Files అంటే `acme-models/*`, bucket అంటే star లేకుండా `acme-models`.
4. **File ని ప్రత్యేక key తో encrypt చేశారా?** అయితే ఆ key కి కూడా permission కావాలి.

సరిగ్గా లేని action మాత్రమే కలిపి మళ్లీ ప్రయత్నించండి. Star పెట్టడం కంటే రెండు నిమిషాలు ఎక్కువ పడుతుంది. కానీ leak అయితే ఒక్క model పోతుందా, company మొత్తం పోతుందా అనే తేడా అదే.

---

## 4. Networking for AI Workloads {#4-networking-for-ai-workloads}

**VPC** (Azure లో VNet) అంటే cloud లో మీ సొంత private network. Gate ఉన్న apartment లాంటిది:

```text
┌───────────────────────── VPC 10.0.0.0/16 ─────────────────────────┐
│  PUBLIC subnets            PRIVATE subnets                        │
│  load balancer  ─────────► Kubernetes nodes ──► database          │
│                            GPU nodes        ──► private endpoint ─┼──► storage, model APIs
└───────────────────────────────────────────────────────────────────┘
```

- Internet నుంచి చేరుకోగలిగేది load balancer ని మాత్రమే.
- **Private endpoint** ఉంటే మీ servers, storage, model API లాంటి cloud services ని **public internet దాటకుండానే** వాడతాయి. Prompts లో సున్నితమైన data ఉంటే ఇది ముఖ్యం. డబ్బు కూడా ఆదా అవ్వొచ్చు: TB ల కొద్దీ model files ని NAT gateway ద్వారా పంపితే bill ఆశ్చర్యపోయేంత వస్తుంది.
- Compute, data **ఒకే region** లో ఉంచండి. Regions మధ్య, లేదా internet కి వెళ్లే data కి మామూలుగా ప్రతి GB కి డబ్బు తీసుకుంటారు.

### The NAT bill, with numbers {#the-nat-bill-with-numbers}

Internet చేరాల్సిన private servers **NAT gateway** ద్వారా వెళ్తాయి. అది ప్రతి gigabyte కి డబ్బు తీసుకుంటుంది. 20 GPU nodes, ఒక్కోటి 50 GB model download, నెలకి 10 releases అనుకుందాం:

```text
20 nodes × 50 GB × 10 releases = 10,000 GB
10,000 GB × about $0.045       = about $450 a month, just for passing through the gate
```

Model అదే region లో object storage లో ఉంటే, private endpoint వల్ల ఆ traffic NAT gateway దగ్గరికి వెళ్లదు. AWS లో S3 gateway endpoint ఉచితం. నెలకి $450 కోసం ఒక చిన్న configuration. (ధరలు మారుతుంటాయి, region బట్టి వేరుగా ఉంటాయి, మీవి చూసుకోండి.)

### Security groups in one minute {#security-groups-in-one-minute}

**Security group** అంటే ఒక server లేదా service చుట్టూ firewall. ఇందులో పనికొచ్చే కిటుకు: rule లో address బదులు **ఇంకో group** పేరు పెట్టొచ్చు: "database port 5432 ని *app* group నుంచి ఒప్పుకుంటుంది". తర్వాత పది app servers కలిపినా, మార్చినా rule అలాగే సరిపోతుంది. Addresses చేతితో రాస్తే ప్రతిసారీ మార్చాలి.

Cloud లో connection "timed out" అయితే ముందు security group చూడండి. వద్దనుకున్న traffic ని చెప్పకుండా పడేస్తుంది. Week 1 లో గుర్తుపట్టడం నేర్చుకున్న నిశ్శబ్దం ఇదే.

---

## 5. Storage {#5-storage}

| రకం | దేనిలాంటిది? | దేనికి వాడాలి? |
|---|---|---|
| **Object storage** (S3, Blob, GCS) | పేర్లు రాసిన డబ్బాలు ఉన్న, అంతులేని godown | Datasets, model files, backups, logs |
| **Block storage** (EBS, Managed Disks) | ఒక machine కి తగిలించిన hard disk | Databases |
| **Shared file storage** (EFS, Azure Files, Filestore) | Office లో అందరూ వాడే shared folder | చాలా Pods కి కలిపి కావాల్సిన files |
| **Parallel file systems** (managed Lustre) | వందలమంది ఒకేసారి చదవడానికి కట్టిన disk | పెద్ద training jobs |

**Training కి fast storage ఎందుకు?** Storage సరిపడా వేగంగా data ఇవ్వకపోతే, ఖరీదైన GPU ఖాళీగా కూర్చుంటుంది. Chef రెడీ, కూరగాయలు కోసేవాళ్లు slow. Training లో GPU వాడకం తక్కువగా కనిపిస్తే, చాలాసార్లు సమస్య GPU కాదు, **data load అవ్వడం**.

మంచి అలవాట్లు: public access ఆపండి, model files కి versioning పెట్టండి, పాత data ని చవకైన storage కి మార్చే లేదా delete చేసే **lifecycle rules** పెట్టండి.

### Is storage slowing down your GPU? {#is-storage-slowing-down-your-gpu}

చిన్న లెక్కతో చూడొచ్చు. ఒక image model సెకనుకి 3,000 images తో train అవుతుంది, ఒక్కో image 150 KB:

```text
3,000 × 150 KB = 450 MB per second, without a break
```

మీ storage అంత ఇవ్వగలదా? మామూలు cloud disk సెకనుకి 125 నుంచి 250 MB ఇస్తుంది. అంటే GPU కి కావాల్సినదాంట్లో మహా అయితే సగం దొరుకుతుంది, మిగతా సమయం ఆగుతుంది. సగం పనికి పూర్తి డబ్బు కడుతున్నారు.

ఏం చేయాలి, చవక నుంచి ఖరీదైనదాని దాకా:

1. **చిన్న files ని పెద్దవాటిలో కలపండి.** 10 లక్షల చిన్న files తెరవడం, 1,000 పెద్దవి చదవడం కంటే చాలా నెమ్మది.
2. **Parallel గా load చేయండి**, GPU busy గా ఉన్నప్పుడు ఎక్కువ workers తర్వాతి batch సిద్ధం చేయాలి.
3. Job మొదలయ్యేటప్పుడు data ని GPU machine మీద ఉన్న **వేగమైన local disk కి copy చేయండి**.
4. చాలా machines ఒకే పెద్ద dataset చదువుతుంటే **parallel file system వాడండి**.

ఇదే మీ problem ఆ అని తెలుసుకోవాలంటే, memory లో ఉన్న ఉత్తుత్తి data తో కొన్ని steps run చేయండి. Training ఒక్కసారిగా వేగం పెరిగితే, అడ్డు storage ఏ.

---

## 6. Choosing Compute {#6-choosing-compute}

| Option | దేనికి బాగుంటుంది? | జాగ్రత్త |
|---|---|---|
| **Functions** | Event వస్తే నడిచే చిన్న jobs | సమయానికి హద్దు, మామూలుగా GPU ఉండదు, పెద్ద models కి slow |
| **Serverless containers** | ఒక్కోసారి ఎక్కువ, ఒక్కోసారి తక్కువ traffic ఉండే APIs | Cold starts. కొన్నిటిలో GPUs ఉన్నాయి, చూసుకోండి |
| **Managed Kubernetes** | చాలా services, పూర్తి నియంత్రణ | అది తెలిసిన team కావాలి |
| **Virtual machines** | ప్రత్యేక అవసరాలు, చిన్న experiments | Updates మీరే చేసుకోవాలి |
| **Managed ML platform** | Training jobs, model endpoints | గంటకి ఖర్చు ఎక్కువ, ఒకే cloud కి కట్టుబడిపోతారు |

**డబ్బు కట్టే దారులు:**

| Option | ఎంత ఆదా? | దేనికి బాగుంటుంది? |
|---|---|---|
| **On-demand** | ఏమీ లేదు | కొద్దిసేపటి, ముందే ఊహించలేని పని |
| **Commitment** (1–3 సంవత్సరాలు) | ఎక్కువ | ఎప్పుడూ నడిచే పని |
| **Spot** | చాలాసార్లు అన్నిటికంటే ఎక్కువ | మధ్యలో ఆగినా పర్వాలేని jobs, ఉదా. checkpoints ఉన్న training |

Auto లో వెళ్లడం on-demand, monthly bus pass commitment, చివరి నిమిషంలో ఖాళీ seat చవకగా దొరకడం spot.

Spot machine ని ఎప్పుడైనా వెనక్కి తీసుకుంటారు, హెచ్చరిక చాలా తక్కువ: AWS లో దాదాపు రెండు నిమిషాలు, Azure, Google Cloud లో దాదాపు 30 seconds. Live service కి ఉన్న ఒక్కగానొక్క copy ని ఎప్పుడూ దీని మీద పెట్టకండి.

Clouds **తమ సొంత AI chips** కూడా చేస్తాయి: AWS Trainium, Google TPU. చవక అవ్వొచ్చు, కానీ మీ software వాటి మీద నడవాలి. పెద్దగా దిగే ముందు test చేయండి.

### What does one GPU really cost? {#what-does-one-gpu-really-cost}

గంటకి $4 GPU machine తీసుకుందాం (ఉదాహరణ ధర):

| ఎలా నడుపుతారు | నెలకి గంటలు | ఖర్చు |
|---|---|---|
| ఎప్పుడూ on | 730 | $2,920 |
| పని గంటల్లో మాత్రమే (8 h × 22 రోజులు) | 176 | $704 |
| ఎప్పుడూ on, 1 ఏడాది commitment తో 35% తగ్గింపు | 730 | $1,898 |
| 40 గంటల training job, spot లో 65% తగ్గింపు | 40 | $56 |

ఇందులో రెండు పాఠాలు ఉన్నాయి. మొదటిది, **ఆపేయడం ఏ discount కంటేనైనా మేలు**: "35% తగ్గింపు" ధర కంటే $704 చాలా తక్కువ. రెండోది, machine నిజంగా ఎక్కువ సమయం నడిస్తేనే commitment కి అర్థం. 35% తగ్గింపుకి, 65% కంటే ఎక్కువ గంటలు వాడితేనే నష్టం లేకుండా ఉంటుంది.

అందుకే ఏదైనా sign చేసే ముందు మూడు నెలల నిజమైన వాడకం చూడండి. **ఎప్పుడూ** ఉండే భాగానికి మాత్రమే commit అవ్వండి. Peaks ని on-demand లేదా spot తో చూసుకోండి.

### Cold starts {#cold-starts}

Serverless అద్భుతంగా అనిపిస్తుంది: ఎవరూ రాకపోతే ఖర్చు లేదు. కానీ ఖాళీగా ఉన్న గంట తర్వాత మొదటి మనిషి వస్తే, machine మొదలవ్వాలి, container download అవ్వాలి, model load అవ్వాలి. చిన్న API కి ఒకటి రెండు సెకన్లు. 15 GB model కి నిమిషాలు పట్టొచ్చు, అప్పటికి ఆ మనిషి వెళ్లిపోతారు. **ఒక్క** copy ఎప్పుడూ సిద్ధంగా ఉంచడం అందరూ చేసే సర్దుబాటు.

---

## 7. Managed AI Services vs Building Your Own {#7-managed-ai-services-vs-building-your-own}

Cloud లో AI వాడటానికి నాలుగు దారులు, తక్కువ పని నుంచి ఎక్కువ పని దాకా:

```text
Ready-made AI API   →   Foundation model API   →   Managed ML platform   →   Your own Kubernetes + GPUs
(read text in          (Bedrock, Foundry,         (SageMaker AI,            (vLLM, KServe, Ray)
 images, translate)     Agent Platform)            Azure ML)
      least work  ◄──────────────────────────────────────────────────►  most control
```

| ఏది? | ఎప్పుడు? |
|---|---|
| **Ready-made API** | అందరికీ ఉండే పని: bills చదవడం, మాటని text చేయడం, అనువాదం |
| **Foundation model API** | LLM app కడుతున్నారు. ఇప్పటికే ఉన్న cloud contract, permissions, private network తోనే చాలా models కావాలి |
| **Managed ML platform** | మీ సొంత models train చేస్తారు, platform team చిన్నది |
| **Your own platform** | పెద్ద, నిలకడైన traffic, ప్రత్యేక అవసరాలు, నడిపే మనుషులు ఉన్నారు |

### Cloud ద్వారా model ని పిలవడం {#calling-a-model-through-the-cloud}

Amazon Bedrock **Converse** API తో ఒక model call ఇదిగో. గమనించండి, ఇక్కడ **API key లేదు**: code తన cloud role వాడుకుంటుంది.

```python
import os
import boto3

client = boto3.client("bedrock-runtime", region_name="eu-west-1")

response = client.converse(
    modelId=os.environ["BEDROCK_MODEL_ID"],      # copy the exact ID from the Bedrock console
    messages=[{"role": "user", "content": [{"text": "Summarize: the deploy failed at 14:02."}]}],
    inferenceConfig={"maxTokens": 200},
)

print(response["output"]["message"]["content"][0]["text"])
print(response["usage"])                          # tokens, for cost tracking
```

Model చేసే company ని నేరుగా పిలవకుండా ఇలా ఎందుకు?

- ఒకే bill, ఒకే contract
- ఇప్పటికే ఉన్న permissions, audit logs
- Traffic private network లోనే ఉంటుంది
- Data నియమాలకి సరిపోయే region ఎంచుకోవచ్చు

నష్టం ఏంటంటే, కొత్త models, features ఇక్కడికి ఒక్కోసారి ఆలస్యంగా వస్తాయి, limits కూడా వేరుగా ఉండొచ్చు.

### API or your own GPU? Do the sum {#api-or-your-own-gpu-do-the-sum}

మీ assistant రోజుకి 10,000 ప్రశ్నలకి జవాబిస్తుంది, ఒక్కోదానికి మొత్తం దాదాపు 1,500 tokens అనుకుందాం. API పది లక్షల tokens కి $0.50, అలాంటి open model నడిపే GPU గంటకి $4:

```python
tokens_per_day = 10_000 * 1_500
api_per_day = tokens_per_day / 1_000_000 * 0.50
gpu_per_day = 4 * 24
print(f"API ${api_per_day:.2f} a day, own GPU ${gpu_per_day} a day")
print(f"Break-even at {gpu_per_day / 0.50:.0f} million tokens a day")
# API $7.50 a day, own GPU $96 a day
# Break-even at 192 million tokens a day
```

మీ సొంత GPU కి సరిపోవాలంటే దాదాపు **13 రెట్లు** ఎక్కువ traffic కావాలి. అది కూడా దాన్ని నడిపే మనుషుల జీతాలు, మొదటిది పాడైతే కావాల్సిన రెండో GPU లెక్కలోకి తీసుకోకుండానే. మీ సొంత numbers పెట్టి చూడండి. ధరలు వేరుగా ఉంటాయి, ఆశ్చర్యం మాత్రం మామూలుగా ఇదే.

సొంతంగా నడపడానికి ఖర్చు ఒక్కటే కారణం కాదు. Building దాటకూడని data, లేదా మీరే train చేసిన model ఉంటే, ఏ లెక్కా లేకుండానే నిర్ణయం అయిపోతుంది.

---

## 8. A Reference Architecture {#8-a-reference-architecture}

మధ్య size company కి ఒక LLM application. పేర్లు ఏ cloud కీ సంబంధం లేకుండా రాశాం:

```text
users ──► CDN + firewall ──► load balancer ──► app (Kubernetes or serverless containers)
                                                 │
            ┌────────────────────────────────────┼─────────────────────────┐
            ▼                                    ▼                         ▼
   PostgreSQL + pgvector                 AI gateway (Week 11)          object storage
   (private, with a standby)                     │                     (documents)
                                                 ▼                         │
                                  foundation model API              queue ──► ingestion workers
                                  (private endpoint)

Everywhere: workload identity · secrets manager · logs and traces · budgets and tags
```

ఎక్కడా GPU లేదు చూశారా? కావాలనే అలా ఉంది. ఇక్కడ మొదలుపెట్టండి. ఖర్చు, privacy, లేదా ప్రత్యేక అవసరం స్పష్టంగా ఉన్నప్పుడే మీ సొంత models నడపండి.

### Follow one question through the picture {#follow-one-question-through-the-picture}

Asha "What's our travel policy for Japan?" అని type చేసి Enter నొక్కింది:

1. **Firewall** కనిపించే attacks ని ఆపుతుంది, **load balancer** బాగున్న ఒక app copy ని ఎంచుకుంటుంది.
2. **App** Asha ఎవరో, ఏ documents చూడొచ్చో చూస్తుంది.
3. **PostgreSQL + pgvector** ఆ permissions తో filter చేసి ఐదు మంచి passages వెతుకుతుంది.
4. **AI gateway** team budget చూసి, log రాసి, prompt ని **private endpoint** ద్వారా model కి పంపుతుంది.
5. జవాబు stream అవుతూ వస్తుంది, **object storage** లో ఉన్న అసలు PDFs links తో సహా.

ఈలోపు బొమ్మకి ఇంకో వైపు, ఎవరో కొత్త policy upload చేశారు. **Queue** లోకి ఒక message వెళ్తుంది. ఒక **worker** ఆ file చదివి, ముక్కలు చేసి, దాచుతుంది. దీనికోసం Asha ఎప్పుడూ ఆగదు. 5,000 documents ఒకేసారి వచ్చినా queue పొడవు పెరుగుతుంది, chat మాత్రం fast గానే ఉంటుంది. Queue ఉన్నదే దానికోసం.

ఇప్పుడు ఏ architecture బొమ్మ గురించైనా అడగాల్సిన మంచి ప్రశ్న అడగండి: **"ఈ box పాడైతే ఏమవుతుంది?"** Workers ఆగాయా? కొత్త documents ఆలస్యంగా కనిపిస్తాయి, అంతే. Model API పోయిందా? Gateway ఇంకో model ప్రయత్నిస్తుంది. Database పోయిందా? Standby తీసుకుంటుంది. ఏదో ఒక box కి "అన్నీ ఆగిపోతాయి, customers చెప్తే తెలుస్తుంది" అనేది జవాబు అయితే, వచ్చే వారం పని దొరికినట్టే.

---

## 9. One Cloud or Several? {#9-one-cloud-or-several}

| దారి | మంచి కారణం | కనిపించని ఖర్చు |
|---|---|---|
| **ఒకే cloud** | సింపుల్, లోతైన నైపుణ్యం, మంచి discounts | ఒకే company మీద ఆధారపడతారు |
| **చాలా clouds** | చట్టం, ఇంకో company ని కొనడం, GPUs దొరకకపోవడం, ప్రత్యేక service | నైపుణ్యాలు, networking, security పని రెట్టింపు |
| **Hybrid** (cloud + మీ సొంత data centre) | బయటికి పంపలేని data, ఇప్పటికే కొన్న hardware | నడపడం అన్నిటికంటే కష్టం |

మంచి మధ్య దారి: **ఒకే cloud** లో ఉండండి, కానీ తలుపులు తెరిచి ఉంచండి: containers, Kubernetes, PostgreSQL, Terraform, మీ models ముందు ఒక AI gateway. రేపు మారాలంటే పని ఉంటుంది, కానీ సాధ్యం అవుతుంది.

---

## 10. A Safe Start Checklist {#10-a-safe-start-checklist}

- [ ] ప్రతి account కి multi-factor authentication. Root లేదా owner account ని తాళం వేసి పక్కన పెట్టండి
- [ ] **Budget alerts** పెట్టండి
- [ ] Development కి, production కి వేరు వేరు accounts, subscriptions, లేదా projects
- [ ] అన్నీ Terraform తో (తర్వాత page), click చేసి కాదు
- [ ] అన్నిటికీ tags: `team`, `environment`, `cost-center`
- [ ] Storage private గా, encrypt చేసి, audit logs on చేసి
- [ ] Development machines, ముఖ్యంగా GPUs, తమంతట తామే ఆగిపోవాలి
- [ ] GPU quota ని project కి అవసరం రాక **ముందే** అడగండి

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Regions and zones** | Users, నియమాలు, GPU దొరకడం చూసి ఎంచుకోండి |
| **Service names** | ఒకే ఆలోచనలకి వేరు వేరు labels |
| **IAM** | ఎవరు, ఏం, దేని మీద. ఎంత తక్కువైతే అంత మంచిది |
| **Workload identity** | దాచిన keys బదులు కొద్దిసేపటి credentials |
| **Private endpoints** | Public internet దాటకుండా cloud services |
| **Object storage** | Datasets కి, models కి ఇల్లు |
| **Spot** | చాలా చవక, మధ్యలో ఆగినా పర్వాలేని పనికి |
| **Foundation model APIs** | మీ cloud contract, permissions తోనే models |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మిమ్మల్ని ప్రత్యేకంగా చేయనివి అద్దెకి తీసుకోండి, ప్రత్యేకంగా చేసేవాటి మీద మీ శక్తి పెట్టండి.**

తర్వాత **Infrastructure as Code (Terraform Advanced)** లో, ఇవన్నీ click చేసి కాకుండా code తో తయారుచేద్దాం. అప్పుడు review చేయొచ్చు, మళ్లీ చేయొచ్చు, మొత్తం పోయినా తిరిగి కట్టొచ్చు.
