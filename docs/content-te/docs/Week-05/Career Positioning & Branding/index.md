---
title: "Career Positioning & Branding"
description: "మీ నైపుణ్యాలని సరిగ్గా చూపించడం: resume, GitHub, LinkedIn, project కథలు, ఫలితం చూపించే వాక్యాలు, salary మాట్లాడటం."
weight: 40
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ week మొదటి మూడు pages platforms **కట్టడం** గురించి. ఈ page అంతే ముఖ్యమైన ఇంకో విషయం: **మీరు కట్టినవి సరైనవాళ్ల కంట పడేలా చేయడం.**

చాలామంది engineers అద్భుతంగా పని చేస్తారు, కానీ దాన్ని "ఇది చేశాను, అది చేశాను" అని పైపైన చెప్తారు. నైపుణ్యం గట్టిది, దాన్ని **చెప్పడం** బలహీనం. Career positioning దీన్ని సరిచేస్తుంది.

ఇలా ఊహించుకోండి: మీ shop లో చీరలు అద్భుతంగా ఉన్నాయి. కానీ బయట అద్దంలో ఏమీ పెట్టలేదు, board మీద "వస్తువులు" అని మాత్రమే ఉంది. ఎవరు వస్తారు? మీ resume, GitHub, LinkedIn ఆ అద్దం లాంటివి. మీ నైపుణ్యాన్ని మార్చవు, **కనిపించేలా** చేస్తాయి.

అన్నీ ఎలా కలుస్తాయో:

```text
           Resume ──► gets you the interview (the 30-second scan)
              │
     GitHub portfolio ──► proves you can actually build it
              │
         LinkedIn ──► makes recruiters find YOU
              │
   Project stories ──► win the interview
              │
  Salary negotiation ──► make sure you're paid fairly
```

| Section | విషయం |
|---|---|
| 1 | AI infrastructure ఉద్యోగాలకి resume ఎలా సర్దాలి |
| 2 | DevOps + MLOps అనుభవాన్ని చూపించడం |
| 3 | Platform engineer గా మిమ్మల్ని మీరు చూపించుకోవడం |
| 4–5 | Architecture projects చూపించడం, project summaries రాయడం |
| 6 | గట్టి GitHub portfolio |
| 7 | LinkedIn ని మెరుగుపరచడం |
| 8 | ఫలితం చూపించే వాక్యాలు రాయడం |
| 9 | Salary మాట్లాడటానికి సిద్ధం అవ్వడం |

Resume, LinkedIn, interview ఎక్కువగా English లోనే ఉంటాయి. అందుకే ఈ page లో మీరు నేరుగా వాడుకోగల examples ని English లోనే ఉంచాను, వాటి వెనక ఆలోచన Telugu లో.

---

## 1. Resume Structuring for AI Infrastructure Roles {#1-resume-structuring-for-ai-infrastructure-roles}

**Resume అంటే మీరు చేసిన అన్నిటి జాబితా కాదు. ఒకే పని ఉన్న advertisement: interview తెచ్చిపెట్టడం.** ప్రతి line ఆ పని చేయాలి.

Recruiters, hiring managers మొదటిసారి చూసేది చాలాసార్లు **15–30 seconds** మాత్రమే. DevOps, MLOps, platform engineering, SRE ఉద్యోగాలకి వాళ్లు కొన్ని విషయాలు వెతుకుతారు. అవి మీలో ఉన్నాయని **వెంటనే** కనిపించాలి.

పై నుంచి కిందకి, బాగా పనిచేసే వరుస:

| Section | ఏం పెట్టాలి? | చిట్కాలు |
|---|---|---|
| **Header** | పేరు, ఊరు, దేశం, email, LinkedIn URL, **GitHub URL** | Infrastructure ఉద్యోగాలకి GitHub ఉండాలని ఎదురుచూస్తారు. పూర్తి ఇంటి address అక్కర్లేదు |
| **Professional summary** | మీరెవరు, ఏం తెస్తారు, 2–4 వాక్యాల్లో | **మీ స్థానం చెప్పండి**, కోరిక కాదు ("seeking a challenging role..." వద్దు) |
| **Skills** | రకాల వారీగా | పైనే పెట్టండి. Recruiters, applicant tracking systems keywords వెతుకుతారు |
| **Experience** | Company, title, dates, ఒక్కో ఉద్యోగానికి ఫలితం చూపించే 4–6 bullets | చేసిన పని + technology + ఫలితం (Section 8) |
| **Projects** | పేరు, ఒక line వివరణ, tech stack, 2–3 bullets, GitHub link | మీ job title లో infrastructure పని కనిపించకపోతే ఇది చాలా ముఖ్యం |
| **Education, certifications** | Degrees. CKA, AWS/GCP/Azure, Terraform Associate లాంటి certifications | Infrastructure ఉద్యోగాల్లో certifications కి నిజంగా విలువ ఉంది |

**గట్టి summary ఇలా ఉంటుంది:**

```text
DevOps engineer with 4 years of experience building and running Kubernetes-based
ML infrastructure on AWS. Specialize in CI/CD automation, GitOps with Argo CD, and
MLOps tooling (MLflow, Kubeflow). Reduced model deployment time from 2 weeks to
4 hours for a team of 15 data scientists.
```

ఇంకా చదవకముందే మీరు **సరిగ్గా** ఎక్కడ సరిపోతారో చదివేవాళ్లకి తెలిసిపోతుంది. Job description లోని keywords వాడండి, కానీ **నిజాయితీగా**.

**బాగా సర్దిన skills section:**

```text
Cloud:            AWS (EKS, S3, IAM), GCP (GKE)
Containers:       Docker, Kubernetes, Helm
CI/CD & GitOps:   GitHub Actions, Argo CD, Argo Rollouts
MLOps:            MLflow, Kubeflow, KServe, Feast
IaC:              Terraform, Ansible
Observability:    Prometheus, Grafana, OpenTelemetry
Languages:        Python, Bash, Go
```

ఒక పొడవైన జాబితా కంటే గుంపులుగా ఉంటే చూడటం fast. పైగా మీరు **system** గా ఆలోచిస్తారని చూపిస్తుంది. Kirana shop లో పప్పులు ఒకచోట, నూనెలు ఒకచోట ఉన్నట్టు.

**Format rules:**

- **పొడవు:** దాదాపు 8 సంవత్సరాల కంటే తక్కువ అనుభవం అయితే ఒక page. ఆ తర్వాత గరిష్టంగా రెండు.
- **ATS కి అర్థమయ్యేలా:** Applicant Tracking Systems (ATS) resumes ని machine తో చదువుతాయి. Tables, text boxes, బొమ్మలు, రెండు columns వద్దు, అవి గందరగోళం అవుతాయి. శుభ్రమైన ఒకే column, మామూలు fonts.
- **చదవడానికి వీలుగా:** body 10–11 pt, headings 12–14 pt. వేరేగా అడగకపోతే **PDF** గా save చేయండి.
- **ప్రతి ఉద్యోగానికి మార్చండి:** summary ని, bullets వరుసని ఆ role కి తగ్గట్టు సర్దండి. Platform role కి, MLOps role కి ముందు పెట్టేవి వేరు.

---

## 2. Highlighting DevOps + MLOps Experience {#2-highlighting-devops--mlops-experience}

DevOps, MLOps దగ్గర చుట్టాలే, కానీ వేరు. **రెండిటిలోనూ గట్టివాళ్లు అరుదు.** మీరు అలాంటివాళ్లైతే ఆ కలయిక **కొట్టొచ్చినట్టు** కనిపించాలి, ఎందుకంటే ఎక్కువమంది ఒక వైపు నుంచే వస్తారు. మీ బలం అక్కడే.

మామూలుగా జరిగేది: మీ పని ఎక్కువగా DevOps (Kubernetes, CI/CD, infrastructure), కానీ ML teams తో దగ్గరగా పనిచేసి MLOps కూడా నేర్చుకున్నారు. లేదా మీ title "Data Engineer", కానీ infrastructure పని చాలా చేశారు. ఎలా అయినా, ఆ చుక్కలని మీరే **కలిపి చూపించాలి**. చదివేవాళ్లు మీ తరఫున ఊహించరు.

**1. Tools పేర్లు చెప్పండి, ఎక్కడ ఎలా వాడారో కూడా:**

```text
❌ "Built ML infrastructure."
✅ "Deployed and maintained an MLflow tracking server and model registry used by
   12 data scientists."
✅ "Built Kubeflow pipelines for automated training and deployment on GKE."
```

పేర్లు చెప్తే చేత్తో చేశారని తెలుస్తుంది. పైపైన చెప్తే పక్కనుంచి చూశారనిపిస్తుంది.

**2. వంతెన చూపించండి:** మీ DevOps నైపుణ్యం ML సమస్యని తీర్చిన చోటు.

```text
✅ "Extended our GitOps workflow (Argo CD + Helm) to deploy new model versions
   automatically when they're promoted in the MLflow registry."
```

"GitOps", "MLOps" అని విడిగా రాయడం కంటే ఇది చాలా ఎక్కువ చెప్తుంది. ఆసక్తికరమైనది ఆ వంతెనే.

**3. రెండు వైపులా చూపించండి:**

| Infrastructure వైపు | ML వైపు |
|---|---|
| Kubernetes, CI/CD, Terraform, observability | Training pipelines, model serving, experiment tracking, drift monitoring |

ఒక వైపు తక్కువ ఉంటే నిజం చెప్పండి. "దగ్గరగా పనిచేశాను, ఇప్పుడు నేర్చుకుంటున్నాను" అని చూపించండి (ఉదా. Section 6 లోని portfolio projects తో).

**4. ప్రత్యేకంగా కనిపించే MLOps పనులు:**

- Data scientists **నిజంగా వాడే** internal ML platform కట్టడం.
- Model deployment ని రోజుల నుంచి గంటలకి తగ్గించడం.
- Production metrics దెబ్బతినే **ముందే** drift ని పట్టుకున్న monitoring పెట్టడం.
- Teams అదే feature పని మళ్లీ మళ్లీ చేయకుండా feature store కట్టడం.

**5. MLOps ని ML research తో కలపకండి.** **ML engineering/science** models ని తయారుచేస్తుంది. **MLOps** వాటిని train, deploy, monitor చేసే systems కడుతుంది. MLOps లో గొప్పగా ఉండటానికి neural networks design చేయడం రానక్కర్లేదు. Car తయారుచేసేవాళ్లు వేరు, garage నడిపేవాళ్లు వేరు, రెండూ గౌరవమైన పనులే. మీరు ఏ వైపో స్పష్టంగా చెప్పండి. లేని modeling నైపుణ్యం ఉందని చెప్తే technical interview లో నిమిషాల్లో బయటపడుతుంది.

---

## 3. Positioning as Platform Engineer {#3-positioning-as-platform-engineer}

**Platform engineering** అంటే DevOps, infrastructure, **developer experience** కలిసే చోటు. Platform engineer **Internal Developer Platform** (Week 4) కడతారు: మిగతా engineers, data scientists తామే Kubernetes లేదా cloud నిపుణులు **అవ్వకుండానే** fast గా పని పంపగలిగే tools, workflows, self-service infrastructure.

ఇది మంచి దారి: ఈ ఉద్యోగాలకి demand ఎక్కువ, పని ఆసక్తికరం (నిజమైన users, నిజమైన feedback ఉన్న product). Kubernetes, CI/CD, automation అనుభవం ఉంటే మీరు **అనుకున్నదానికంటే దగ్గరగానే ఉన్నారు**.

**1. "నడిపాను" నుంచి "సాధ్యం చేశాను" కి మార్చండి:**

```text
Ops framing:       "Managed production Kubernetes cluster."
Platform framing:  "Built a self-service deployment platform on Kubernetes that let
                    40 engineers deploy independently, without infrastructure tickets."
```

పని అదే, కానీ రెండోది platform engineering.

**2. ఈ రంగంలో వాడే మాటలు వాడండి:**

| మాట | అర్థం |
|---|---|
| **Golden path / paved road** | మామూలు పనికి సిద్ధం చేసిన, సాయం ఉన్న మంచి దారి, సులువు చేసే tools తో |
| **Self-service** | Engineers tickets పెట్టకుండా కావాల్సింది (environments, databases, deployments) తెచ్చుకోవడం |
| **Developer portal** | Services, docs, ఎవరివి, deploy స్థితి అన్నీ దొరికే ఒకే చోటు |
| **Platform as a product** | లోపలి developers ని customers లా చూడటం: feedback తీసుకోవడం, ఎంతమంది వాడుతున్నారో కొలవడం |

**3. Users గురించి ఆలోచిస్తారని చూపించండి.** Platform engineering ఒక **product పని**. గట్టి రుజువులు:

- లోపలి users నుంచి feedback తీసుకుని, దాన్ని బట్టి మార్చడం,
- కొత్త teams కి **మొదటి deploy కి పట్టే సమయం** కొలవడం,
- మంచి tools, docs తో support tickets తగ్గించడం,
- platform ని ఎంతమంది వాడుతున్నారో గమనించడం.

**4. Tools తెలుసుకోండి.** **Backstage** (ఎక్కువమంది వాడే open source), **Port**, **Cortex** లాంటి developer portals platform teams లో మామూలు. వాడకపోయినా, అవి ఏం చేస్తాయో (service catalogs, project templates, deploy tracking) మాట్లాడగలిగేంత తెలుసుకోండి.

**5. Maturity models తెలుసుకోండి.** CNCF ఒక **platform engineering maturity model** ఇచ్చింది: companies ఎక్కడికక్కడ అతుకులు వేసిన tools నుంచి, పూర్తి product లాంటి platform దాకా ఎలా ఎదుగుతాయో. "మా పాత company ఈ దశలో ఉండేది, ముందుకి తీసుకెళ్లడానికి నేను ఇది కట్టాను" అని చెప్పగలిగితే interview లో బాగా ఆకట్టుకుంటుంది.

---

## 4. Showcasing Architecture Projects {#4-showcasing-architecture-projects}

**Senior** వాళ్లని మధ్య స్థాయి వాళ్ల నుంచి వేరు చేసేవి architecture projects. Tools జాబితా ఎవరైనా చెప్తారు. ఆ tools **ఎందుకు** ఎంచుకున్నారు, **ఏం వదులుకున్నారు**, system **failure** ని ఎలా తట్టుకుంటుంది, ఇవి చెప్పగలిగేవాళ్లు తక్కువ.

**Tools జాబితా architecture కథ కాదు:**

```text
❌ "Built a Kubernetes ML platform using Argo CD, MLflow, and Prometheus."
```

ఇది **ఏం** వాడారో చెప్తుంది. అసలు కథలో సమస్య, పరిమితులు, నిర్ణయాలు, ఫలితం ఉంటాయి. ఈ నాలుగు భాగాలు వాడండి:

| భాగం | ప్రశ్న | ఉదాహరణ (interview లో చెప్పేలా) |
|---|---|---|
| **1. Problem** | ముందు ఏం బాధగా ఉండేది? | "Data scientists deployed models by SSH-ing into servers, with no versioning, no rollback, and no monitoring. Going from a trained model to production took about 2 weeks." |
| **2. Constraints** | మీ చేతులు ఏది కట్టేసింది? | "A team of 3 platform engineers, an existing EKS cluster, 3 months, and a SOC 2 audit coming up." |
| **3. Decisions** | ఏం ఎంచుకున్నారు, **ఎందుకు**? | "We chose Argo CD over Spinnaker because the team already knew GitOps, and we needed something a small team could run, not a platform needing its own ops team." |
| **4. Outcome** | ఏం మారింది? (numbers తో) | "Deployment time fell from 2 weeks to 4 hours, deployment-related incidents fell by 70%, and data scientists could deploy without our help." |

ఆకట్టుకునేది **నిర్ణయాలు, వాటి వెనక ఆలోచన**. Tools తెలియడం కాదు, architect లా ఆలోచించడం కనిపిస్తుంది. సినిమా కథ చెప్పేటప్పుడు నటుల పేర్లు కాదు, ఏం జరిగిందో చెప్తాం కదా.

**బొమ్మ గీయండి.** Portfolio, README, slides లో architecture diagram పెట్టండి. Components, data ఎటు వెళ్తుందో పేర్లతో ఉన్న స్పష్టమైన బొమ్మ, పేరాల కంటే 30 seconds లో ఎక్కువ చెప్తుంది. Tools: **Excalidraw**, **draw.io**, **Mermaid** (GitHub లో నేరుగా కనిపిస్తుంది):

````markdown
```mermaid
flowchart LR
  DS[Data scientist] -->|registers model| MLflow
  MLflow -->|promotion triggers PR| Git
  Git -->|sync| ArgoCD
  ArgoCD -->|deploys| K8s[Kubernetes serving]
  K8s -->|metrics| Prometheus
```
````

**Failures గురించి మాట్లాడండి.** Feature store పడిపోతే? Registry దొరకకపోతే? System ఎలా తగ్గి నడుస్తుంది? Failure గురించి ఆలోచించడమే (ఈ week మొదటి రెండు pages) **architects** ని **చెప్పింది మాత్రమే కట్టేవాళ్ల** నుంచి వేరు చేస్తుంది. వాళ్లు అడిగేదాకా ఆగకండి, మీరే తీసుకురండి.

---

## 5. Writing Technical Project Summaries {#5-writing-technical-project-summaries}

**Technical project summary** అంటే ఒక project గురించి చిన్న వివరణ (దాదాపు 100–200 words): ఏంటది, ఎలా కట్టారు, ఎందుకు ముఖ్యం. Resume, LinkedIn, GitHub README, interviews అన్నిటికీ కావాలి.

**రెండు మామూలు తప్పులు:**

```text
Too vague:
"Built ML infrastructure platform using Kubernetes."

Too detailed:
"Configured Kubernetes namespaces with ResourceQuotas, LimitRanges, PodDisruption-
Budgets, HPAs with custom metrics adapters, integrated the Prometheus stack with
custom alerting rules, Argo CD ApplicationSets for multi-tenant serving..."
```

మొదటిదాంట్లో పట్టుకోవడానికి ఏమీ లేదు. రెండోది project **ఏంటో** చెప్పకముందే వివరాల్లో ముంచేస్తుంది.

**పనిచేసే వరుస:**

| భాగం | పొడవు | ఉదాహరణ |
|---|---|---|
| **Context (పరిస్థితి)** | 1 వాక్యం | "ML models were deployed manually, with no versioning or monitoring, causing frequent incidents and two-week release cycles." |
| **ఏం కట్టారు** | 1–2 వాక్యాలు | "Designed and built a GitOps-based ML deployment platform on Kubernetes, using Argo CD for deployments, MLflow for the model registry, and KServe for scalable serving with canary releases." |
| **ముఖ్యమైన నిర్ణయం** | 1 వాక్యం | "Chose KServe over custom Flask services to get autoscaling and canary support without rebuilding them ourselves." |
| **ఫలితం** | 1–2 వాక్యాలు | "Cut the deployment cycle from 14 days to under 4 hours. The platform now serves 23 production models, with automated rollback on performance drops." |

**సరైన లోతు ఎంచుకోండి.** Senior engineer కి technical లోతు కనిపించాలి, recruiter కి కూడా ఏం కట్టారో, ఎందుకు ముఖ్యమో అర్థం కావాలి. మంచి test: software గురించి మామూలుగా తెలిసిన ఎవరైనా చదివి, ఆ project ని మళ్లీ మీకు చెప్పగలరా?

**ప్రతి ముఖ్యమైన project కి మూడు రూపాలు సిద్ధం చేసుకోండి:**

1. Resume, LinkedIn కి **ఒక పేరా**.
2. GitHub కి **పూర్తి README** (కొన్ని పేరాలు, ఒక diagram).
3. Interviews కి **3–5 నిమిషాల మాట**.

కథ అదే, లోతు వేరు. Trailer, సినిమా, interview లో hero చెప్పే మాటలు లాగా. "Tell me about this project" అంటే ఎప్పుడూ తడబడరు.

---

## 6. Building a Strong GitHub Portfolio {#6-building-a-strong-github-portfolio}

AI infrastructure ఉద్యోగాలకి **GitHub కి resume అంత విలువ ఉండొచ్చు**, ఒక్కోసారి ఇంకా ఎక్కువ. Resume మీరు చేశానని **చెప్తుంది**, GitHub **చూపిస్తుంది**. చాలామంది hiring managers interview కి పిలవాలా వద్దా అనే ముందు దాన్ని చూస్తారు.

**ఎన్ని కాదు, ఎంత బాగున్నాయి.** సగంలో వదిలేసిన వంద experiments, tutorials, forks కంటే ఆరు అద్భుతమైన repos మంచివి.

- మీ profile ని ఒకసారి **చూసుకోండి**, మీకు పేరు తేని repos ని **archive** చేయండి.
- మంచివి 4–6 profile మీద **pin** చేయండి.
- మీరెవరు, ఏం కడతారో చెప్పే **profile README** పెట్టండి.

**ప్రతి repo కి అద్భుతమైన README.** అది మీ project కి product page. మంచి infrastructure README లో:

```markdown
# ML Deployment Platform on Kubernetes

## Problem
Why this exists, and what was painful before.

## Architecture
[diagram] + a short explanation of the components and data flow.

## Tech stack and why
Argo CD (GitOps), MLflow (registry), KServe (serving), Prometheus (metrics)...

## Getting started
Setup steps that actually work (test them on a clean machine!).

## Demo
Screenshots, example output, or a short GIF.

## What I'd do next
Known limitations and planned improvements.
```

**AI infrastructure నే చూపించండి.** మామూలు DevOps repos పర్వాలేదు, కానీ ప్రత్యేకంగా కనిపించవు. MLOps, platform ఉద్యోగాలకి ఇలాంటివి కట్టండి:

- మీ machine మీద **MLflow + Kubernetes** (ఉదా. kind లేదా minikube తో),
- AWS లేదా GCP లో ML infrastructure కి **Terraform module**,
- Model ని train చేసి deploy చేసే **CI/CD pipeline template**,
- ML metrics, drift alerts ఉన్న **monitoring stack**,
- **canary releases తో model serving** (ఈ week నేర్చుకున్నది),
- మంచి evaluation, ఖర్చు లెక్కలు, guardrails ఉన్న **LLM application** (Weeks 6–10 తర్వాత).

**నిజమైన సమస్యలు తీర్చండి.** అన్నిటికంటే ఆకట్టుకునే repos, మీకు నిజంగా వచ్చిన సమస్యని తీర్చినవి, tutorial చూసి చేసినవి కాదు. ఉదాహరణకి, తప్పు Kubernetes cluster మీద commands నడుపుతూ విసిగిపోయి ఒక tool కట్టినవాళ్లు ఇలా రాయొచ్చు:

> "I kept running commands against the wrong Kubernetes cluster, so I built a shell plugin that clearly shows the current context, and asks for confirmation before any change in production namespaces."

మీరు **engineer లా ఆలోచిస్తారని** ఇది చూపిస్తుంది.

**Professional గా కనిపించాలి:** license file, శుభ్రమైన folders, పనిచేసే setup steps, CI badges. ఇవి "వాడటానికి, చూసుకోవడానికి కట్టింది" అని చెప్తాయి.

**క్రమం తప్పకుండా.** ఉద్యోగం వెతికే ముందు ఒక్కసారిగా commits కురిపించడం కంటే, కాలంతో పాటు కొంచెం కొంచెం నమ్మకం కలిగిస్తుంది. రోజూ code రాయక్కర్లేదు. Exam ముందు రాత్రి చదవడం వేరు, ఏడాదంతా చదవడం వేరు.

**అన్నీ కలపండి.** Resume, LinkedIn projects నుంచి ఆ repos కి links ఇవ్వండి. మీ మాట, మీ రుజువు ఒకదాన్నొకటి చూపించాలి.

---

## 7. LinkedIn Optimization Strategy {#7-linkedin-optimization-strategy}

తమ గురించి తామే చెప్పుకోవడం చాలామంది engineers కి ఇబ్బంది. కానీ చాలా ఉద్యోగాలు, ముఖ్యంగా senior వి, job postings తో మాత్రమే కాదు, **recruiters LinkedIn లో వెతకడం** వల్ల, **referrals** వల్ల నిండుతాయి. Profile సరిగ్గా లేకపోతే మీరు వాళ్లకి కనిపించరు.

| Profile లో చోటు | ❌ బలహీనం | ✅ గట్టిది |
|---|---|---|
| **Headline** (ప్రతి search లో కనిపిస్తుంది) | "Senior DevOps Engineer at XYZ Corp" | "Platform Engineer \| Kubernetes \| MLOps \| Building ML Infrastructure at Scale \| AWS · GCP" |
| **About** | ఖాళీ, లేదా పెద్ద పెద్ద మాటల జాబితా | 3–4 చిన్న పేరాలు: ఏం చేస్తారు, ఎంత పెద్ద స్థాయిలో, ఏ ఫలితంతో, మీ ప్రత్యేకత, ఏ అవకాశాలకి రెడీ |
| **Experience** | బాధ్యతలు ("Responsible for clusters") | ఫలితం ("Ran 4 production Kubernetes clusters on AWS and GCP for 150 engineers, at 99.97% availability over 18 months") |
| **Featured** | వాడనే లేదు | మంచి GitHub project, ఒక technical blog, ఒక talk |

**Headline:** search లో అన్నిటికంటే ఎక్కువ బరువు దీనికే. Job title మాత్రమే పెడితే మీలో ప్రత్యేకత ఏంటో recruiter కి తెలియదు. వాళ్లు వెతికే **keywords** పెట్టండి.

**About:** మీ cover letter అనుకోండి. "నేను" అని మొదటి వ్యక్తిలో రాయండి, మీ గురించి అతి ఆసక్తికరమైనది ముందు పెట్టండి. చివర్లో ఏం కావాలో స్పష్టంగా, ఉదా. "Open to platform engineering and MLOps roles; happy to connect."

**Skills:** సంబంధం ఉన్న skills అన్నీ స్పష్టంగా రాయండి. Recruiters వెతికినప్పుడు, job postings కి మిమ్మల్ని కలపడానికి LinkedIn వీటినే వాడుతుంది. Endorsements ని మనుషులు పెద్దగా పట్టించుకోరు, కానీ ఆ కలపడానికి సాయపడొచ్చు.

**Featured:** చాలామంది వాడరు, కానీ చాలా విలువైనది. మీ **రుజువులు** (projects, articles, talks) profile పైనే కనిపిస్తాయి.

**అప్పుడప్పుడు పంచుకోండి.** Influencer అవ్వక్కర్లేదు. మీరు తీర్చిన ఒక సమస్య గురించి చిన్న post, వేరేవాళ్ల post మీద ఆలోచించి రాసిన comment, కొత్తగా నేర్చుకున్నదాని గురించి కొన్ని lines చాలు, మీరు కనిపిస్తూ ఉంటారు. కాలంతో మీ రంగంలో ఒక పేరు వస్తుంది. Recruiter మీ ఊరిలో "MLOps engineer" అని వెతికితే, ML infrastructure గురించి మీ ఈమధ్య posts మీరు నిజమైనవాళ్లని చెప్తాయి.

**ఆలోచించి connect అవ్వండి:** కలిసి పనిచేసినవాళ్లు, మీ రంగంలో ఉన్నవాళ్లు, మీకు నచ్చిన companies లోని engineers, మీలాంటి ఉద్యోగాలకి తీసుకునే recruiters. Hiring manager కి తెలిసిన ఒకరు మీకూ తెలిసి ఉండటం నిజంగా తేడా చూపిస్తుంది.

---

## 8. Preparing Impact-Based Project Descriptions {#8-preparing-impact-based-project-descriptions}

Resume, LinkedIn లో మీరు చేయగలిగే **అతి పెద్ద ప్రభావం ఉన్న మార్పు** బహుశా ఇదే. మర్చిపోయే profile కి, ఆకట్టుకునే profile కి తేడా చాలాసార్లు చేసిన పనిలో కాదు, **ఆ పనిని ఎలా చెప్పారో** లో ఉంటుంది.

**మార్పు ఇది: ఏం చేశారో చెప్పడం ఆపండి, మీరు చేయడం వల్ల ఏం మారిందో చెప్పండి.**

| "చేశాను" (పని) | "మారింది" (ఫలితం) |
|---|---|
| Managed Kubernetes cluster | Managed a Kubernetes cluster running 200+ microservices at 99.95% uptime over 18 months |
| Implemented CI/CD pipeline | Cut deployment lead time from 3 days to 45 minutes by automating CI/CD with GitHub Actions and Argo CD |
| Set up Prometheus and Grafana | Reduced mean time to detect incidents from 45 to 8 minutes with Prometheus alerting and Grafana dashboards covering 240 metrics |
| Worked on MLflow integration | Integrated the MLflow registry into deployments, enabling one-click rollback, and cutting recovery time for model incidents from 6 hours to 20 minutes |

"Cricket ఆడాను" అనడానికి, "చివరి over లో 18 పరుగులు కొట్టి match గెలిపించాను" అనడానికి ఉన్న తేడా.

**Formula: ఏం చేశారు + ఎలా + ఫలితం (Action + How + Result).**

```text
Reduced  │ deployment time from 3 days to 45 minutes │ by automating CI/CD with GitHub Actions and Argo CD
(action) │ (result)                                   │ (how)
```

ప్రతి bullet లో మూడూ ఉండక్కర్లేదు, కానీ ఈ ఆకారం కోసం ప్రయత్నించండి.

**"కానీ నా దగ్గర numbers లేవు."** మీరు అనుకున్నదానికంటే ఎక్కువే ఉన్నాయి. అడగండి:

- మీరు కట్టినదాన్ని ఎంతమంది engineers, ఎన్ని teams, ఎంతమంది data scientists వాడారు?
- ఎన్ని services, clusters, models, environments, regions?
- ముందు ఎంత తరచుగా deploy చేసేవాళ్లు, తర్వాత ఎంత?
- ఒక ముఖ్యమైన పనికి ముందు ఎంతసేపు, తర్వాత ఎంతసేపు?
- ఎన్ని incidents, tickets, చేత్తో చేసే steps తగ్గాయి?
- Uptime, latency numbers ఏంటి?

**దాదాపు numbers కూడా చాలు.** "About 60% faster deployments" అనేది "significantly faster deployments" కంటే మంచిది.

**నిజంగా number లేకపోతే కూడా స్పష్టంగా చెప్పండి:**

```text
❌ "Improved developer experience."
✅ "Removed the need for data scientists to file infrastructure tickets to deploy
   models; they now deploy themselves through a self-service workflow."
```

**ముందు, తర్వాత** చూపిస్తే మెరుగుదల కళ్లకి కడుతుంది:

> "Replaced a manual release process that needed 3 people coordinating over a call with an automated pipeline that any single engineer can run."

**నిజాయితీగా ఉండండి.** Numbers పెంచకండి, team చేసిన పని అంతా మీరొక్కరే చేశారని చెప్పకండి. Interviewers లోతుగా అడుగుతారు, పాత చోట కూడా కనుక్కుంటారు. "Led the infrastructure design within a team of 4 that…" నిజాయితీ కూడా, ఆకట్టుకుంటుంది కూడా.

---

## 9. Salary Negotiation Preparation {#9-salary-negotiation-preparation}

Salary మాట్లాడటం నేర్చుకోగల **అతి ఎక్కువ లాభం ఇచ్చే** నైపుణ్యాల్లో ఒకటి. ఒక్క మాటలో సరిగ్గా మాట్లాడితే సంవత్సరం జీతం బాగా పెరగొచ్చు, పైగా తర్వాత raises, offers చాలాసార్లు ఇప్పటి జీతం మీదే లెక్కిస్తారు కాబట్టి అది పెరుగుతూనే ఉంటుంది. చాలామంది engineers అసలు మాట్లాడకుండానే డబ్బు వదిలేస్తారు. కూరగాయల దగ్గర పది రూపాయలకి బేరం ఆడతాం, లక్షల దగ్గర మాత్రం మొహమాటపడతాం.

**1. ముందు మీ market విలువ తెలుసుకోండి.** మీ నైపుణ్యానికి **మీ ఊరిలో, మీ స్థాయిలో, ఇలాంటి company లో** ఎంత ఇస్తున్నారో ముందే చూడండి:

- **Levels.fyi** (tech జీతాలకి, equity తో సహా బాగుంటుంది), **Glassdoor**, **Blind**, **LinkedIn Salary**, స్థానిక salary surveys,
- నిజం చెప్పే మీ పరిచయస్తులు.

Company రకం (పెద్ద tech, startup, పాత కాలపు enterprise), ఊరు, ప్రత్యేకత బట్టి జీతాలు చాలా మారతాయి. ఒక్క number కాదు, కొన్ని చోట్ల చూసి ఒక **range** తయారుచేసుకోండి.

**2. మొదటి number మీరు చెప్పకుండా చూడండి.** మొదట చెప్పిన number చుట్టూనే మాటలు తిరుగుతాయి (**anchor**). వాళ్లు ₹35 LPA ఇవ్వడానికి రెడీగా ఉన్నప్పుడు మీరు ₹25 LPA అంటే, సంవత్సరానికి ₹10 LPA పోగొట్టుకున్నట్టే. ఎంత కావాలి అని అడిగితే:

> "I'm focused on finding the right role first. Could you share the budgeted range for this position?"

ఇంకా పట్టుబడితే **వెతికి తెలుసుకున్న range** చెప్పండి. మీకు నిజంగా కావాల్సింది ఆ range లో **కింది వైపు** ఉండాలి:

> "Based on market data for this level and my experience, I'm looking at X to Y, depending on the full package."

(కొన్ని చోట్ల companies salary range బయటపెట్టాలని, లేదా పాత జీతం అడగకూడదని చట్టం ఉంది. మీరు ఉన్నచోట ఏ rules ఉన్నాయో తెలుసుకోండి.)

**3. మొత్తం package అర్థం చేసుకోండి.** Base salary ఒక భాగం మాత్రమే:

| భాగం | అడగాల్సిన ప్రశ్నలు |
|---|---|
| **Base salary** | మీరు వెతికినదానికి సరిపోతోందా? |
| **Bonus** | ఇది target శాతమా? ఎలా నిర్ణయిస్తారు, నిజంగా ఎన్నిసార్లు ఇచ్చారు? |
| **Equity** (stock options లేదా RSUs) | విలువ ఎంత? ఎన్ని సంవత్సరాల్లో మీదవుతుంది (vesting), మొదటి భాగం ఎప్పుడు (cliff)? Options ఆ, RSUs ఆ? |
| **Benefits** | Health insurance, PF లాంటి retirement డబ్బు, సెలవులు |
| **ఇతరాలు** | నేర్చుకోవడానికి budget, laptop లాంటివి, remote లేదా hybrid, joining bonus |

Equity లేని ఎక్కువ base, ఎక్కువ equity ఉన్న తక్కువ base కంటే మంచిది కావొచ్చు, లేదా తిరగేసి. Company ఏ దశలో ఉంది, మీరు ఎంత risk తీసుకోగలరు అనేదాని మీద ఆధారపడుతుంది.

**4. అక్కడికక్కడే ఒప్పుకోకండి.**

> "Thank you, I'm really excited about this. Could I have a few days to review the details?"

మంచి companies సరే అంటాయి. ఆ సమయంలో offer ని మీరు వెతికినదానితో, వేరే offers తో పోల్చి, తిరిగి ఏం అడగాలో సిద్ధం చేసుకోండి.

**5. మర్యాదగా తిరిగి అడగండి (counter).** మొదటి offer లో మామూలుగా కొంచెం చోటు ఉంటుంది. కారణంతో, మర్యాదగా అడగడం మామూలే, వాళ్లూ ఎదురుచూస్తారు:

> "I was hoping for something closer to X, based on market data for this role and my experience building production Kubernetes and MLOps platforms. Is there flexibility there?"

**6. వేరే offers ని నిజాయితీగా వాడండి.** ఇంకో offer ఉండటం మీ అతి పెద్ద బలం. బెదిరించక్కర్లేదు:

> "This role is my first choice because of [a genuine, specific reason]. I do have another offer at X. If you're able to come closer to that, I'd be ready to accept."

లేని offer ఉందని ఎప్పుడూ చెప్పకండి. అబద్ధం, పైగా ఘోరంగా ఎదురు తగలొచ్చు.

**7. Base పెంచలేమంటే వేరేవి అడగండి.** Companies లో చాలాసార్లు గట్టి pay bands ఉంటాయి. ఇవి అడగండి:

- **joining (signing) bonus**, చాలాసార్లు base కంటే దీనిలో చోటు ఎక్కువ,
- **ఎక్కువ equity**,
- **పెద్ద title**, తర్వాత ఉద్యోగానికి అదే మొదలు,
- **అదనపు సెలవులు**, **remote** సౌలభ్యం,
- **నేర్చుకోవడానికి budget**,
- **ముందుగా salary review**: "If the base is fixed at X, could we agree on a review at 6 months instead of 12, with clear targets?"

**8. కారణాలు సిద్ధంగా ఉంచుకోండి.** Number మాత్రమే చెప్పకండి, ఎందుకో చెప్పండి:

> "With 5 years building ML infrastructure, hands-on production experience with Kubernetes, Argo CD, and MLflow, and market data showing this level pays X to Y, I'm targeting the upper part of that range."

ధైర్యం **సిద్ధం అవ్వడం** నుంచే వస్తుంది: వెతికి తెలుసుకున్నది, మీ ఫలితాలకి స్పష్టమైన రుజువు (Section 8).

**మనసులో ఇది ఉంచుకోండి:** జీతం గురించి మాట్లాడటం అత్యాశ కాదు, అమర్యాద కాదు. ఉద్యోగం ఇచ్చేటప్పుడు జరిగే మామూలు విషయం. Company తన కోసం మాట్లాడుతుంది, మీరు మీ కోసం అదే చేస్తున్నారు. **మర్యాదగా, స్పష్టంగా, ప్రశాంతంగా** ఉంటే చాలు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| ఏది? | దాని పని | ముఖ్యమైన ఆలోచన |
|---|---|---|
| **Resume** | Interview తేవడం | శుభ్రమైన వరుస, keywords, ఫలితం చూపించే bullets, ఒకటి రెండు pages |
| **DevOps + MLOps కథ** | ప్రత్యేకంగా కనిపించడం | Tools పేర్లు చెప్పండి, infrastructure కి ML కి మధ్య వంతెన చూపించండి |
| **Platform positioning** | Demand ఉన్న ఉద్యోగాలు | మీ పనిని మిగతా engineers కి **సాధ్యం చేయడం** గా చెప్పండి |
| **Architecture projects** | Senior ఆలోచన చూపించడం | సమస్య → పరిమితులు → నిర్ణయాలు → ఫలితం, failures కూడా |
| **Project summaries** | తొందరగా వివరించడం | పరిస్థితి, కట్టింది, నిర్ణయం, ఫలితం, మూడు పొడవుల్లో |
| **GitHub** | నిరూపించడం | కొన్నే, బాగా రాసిన, నిజమైన సమస్యలు తీర్చే repos |
| **LinkedIn** | కనిపించడం | Keywords ఉన్న headline, ఫలితం చూపించే bullets, Featured section |
| **Impact descriptions** | విలువ చూపించడం | ఏం చేశారు + ఎలా + ఫలితం, నిజమైన numbers తో |
| **Negotiation** | సరైన జీతం | వెతకండి, మొదటి number చెప్పకండి, మొత్తం package చూడండి, మర్యాదగా తిరిగి అడగండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **career positioning అనేది చెప్పడంలో ఉన్న సమస్య, అర్హతల్లో ఉన్న సమస్య కాదు.** మీ పని వల్ల ఏం **మారిందో** స్పష్టంగా, నిజాయితీగా చెప్పండి. సరైన అవకాశాలు దొరకడం చాలా సులువవుతుంది.

దీంతో Week 5, దానితో పాటు ఈ course లో platform engineering పునాది కూడా పూర్తయింది. ఇప్పుడు మీరు production ML platform ని కట్టగలరు, deploy చేయగలరు, కాపాడగలరు, చూపించగలరు. **Week 6** లో course **generative AI** వైపు తిరుగుతుంది: large language models ఎలా పనిచేస్తాయి, APIs తో వాటిని ఎలా పిలవాలి, మంచి prompts ఎలా రాయాలి. Platforms గురించి ఇప్పటిదాకా నేర్చుకున్నదాని మీదే ఆ AI systems కడతారు.
