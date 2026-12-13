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
