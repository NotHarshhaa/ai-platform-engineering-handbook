---
title: "Internal Developer Platform (IDP)"
description: "Teams తమంతట తామే వాడుకునే platform కట్టడం: golden paths, Backstage, templates, policy as code, విజయాన్ని కొలవడం."
weight: 30
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 4 లో రెండు శక్తివంతమైన tools చూశాం: infrastructure కట్టే **Terraform**, apps deploy చేసే **GitOps (Argo CD, Helm)**. Weeks 1–3 లో చూసిన Docker, Kubernetes, CI/CD, observability, MLflow, model serving కూడా కలిపితే, నేర్చుకోవాల్సినవి చాలా ఉన్నాయి.

ఇప్పుడు ఒక data scientist ని ఊహించుకోండి. Fraud model ఒకటి deploy చేయాలి, అంతే. దానికోసం ముందు Terraform, Helm, Argo CD, Prometheus, IAM అన్నీ నేర్చుకోవాలా? ఈ page తీర్చే సమస్య ఇదే.

పెద్ద **hotel వంటగది** ని ఊహించుకోండి. Chefs వంట మీద దృష్టి పెడతారు. Stove బిగించడం, gas line వేయడం, సరుకు బేరం చేయడం వాళ్ల పని కాదు. ఆ పనంతా ఒక kitchen team ఒక్కసారి సరిగ్గా, safe గా చేసి పెడుతుంది. Chefs వచ్చి వండుకుంటారు. **Platform team** ఆ kitchen team. **Internal Developer Platform (IDP)** వాళ్లు కట్టిన వంటగది.

```text
         Data scientist / developer
                    │  fills in a form: "new model service, GPU, team=fraud"
                    ▼
   ┌──────────── Developer Portal (Backstage) ────────────┐
   │ Service catalog · Templates · Docs · Status pages    │
   └───────────────────────────┬──────────────────────────┘
                               │  the platform does the work
     ┌──────────────┬──────────┴───────┬──────────────────┐
     ▼              ▼                  ▼                  ▼
 Git repo +     CI/CD pipeline    Terraform module   GitOps config +
 code skeleton  (reusable)        (infrastructure)   Helm chart (deploy)
                               │
                               ▼
               Policy checks (OPA) on everything
```

Developer కి నిమిషాల్లో పనిచేసే, monitoring ఉన్న, safe service వస్తుంది. Company లో ప్రతి service ఒకే సరైన పద్ధతిలో తయారవుతుంది.

---

## 1. Platform Engineering Fundamentals {#1-platform-engineering-fundamentals}

> **ఒక్క మాటలో:** ఒక team మిగతా teams అందరికీ మంచి tools కడుతుంది. అప్పుడు అదే infrastructure సమస్యని ఎవరూ రెండోసారి తీర్చక్కర్లేదు.

ఇది ఎందుకు పుట్టింది?

DevOps మొదట్లో ఒక మంచి మాట చెప్పింది: "you build it, you run it", అంటే కట్టినవాళ్లే నడపాలి. ప్రతి team తమ infrastructure, CI/CD, monitoring, security అన్నీ తామే చూసుకోవడం మొదలుపెట్టింది. Code రాసి గోడ అవతలికి విసిరేసే పాత పద్ధతి కంటే చాలా మంచిది.

కానీ company పెద్దదయ్యేసరికి కొత్త సమస్య వచ్చింది. **అందరూ ఒకే సమస్యని విడివిడిగా తీరుస్తున్నారు.** Team A ఒక pipeline కట్టింది, Team B కొంచెం తేడాతో ఇంకోటి, Team C ఇంకోటి. ప్రతి engineer తన పనితో పాటు Kubernetes, cloud, monitoring, security అన్నీ నేర్చుకోవాలి. Apartment లో ప్రతి flat తన సొంత lift కట్టుకున్నట్టు.

ఇంకా ఘోరం, ML engineer తన సమయంలో 30% Kubernetes limits, monitoring పెట్టడానికి పోతే, ఆ 30% machine learning కి ఏ సంబంధం లేని పని.

**Platform engineering** అంటే వేరే teams వేగంగా, నమ్మకంగా software ఇవ్వడానికి కావాల్సిన internal platform ని కట్టి నడపడం, కింద ఉన్న కష్టాన్ని దాచేయడం. Platform team ఒక **product team**, వాళ్ల customers తోటి engineers.

ఆలోచన మారాలి: **service కాదు, product**. Service అంటే ticket పెడితే పని చేసిపెట్టడం. Product అంటే అందరూ తమంతట తామే వాడుకునేది కట్టడం: golden paths, portals, templates. Ticket counter కాదు, ATM.

**లాభం గుణించుకుంటుంది.** ఒక platform engineer చేసిన tool వల్ల 100 మంది engineers కి వారానికి 2 గంటలు మిగిలితే, వారానికి 200 గంటలు మిగిలినట్టు. ఒక్కరి పని వల్ల.

ML companies కి ఇది ఇంకా ముఖ్యం. Data scientists, ML engineers నైపుణ్యం చాలా ప్రత్యేకమైనది. వాళ్లు Kubernetes తో కుస్తీ పట్టే ప్రతి గంట, మంచి models చేయని గంట.

---

## 2. DevOps vs Platform Engineering {#2-devops-vs-platform-engineering}

> **ఒక్క మాటలో:** DevOps "ఎవరు కట్టింది వాళ్లే నడపాలి" అంటుంది. Platform engineering వాళ్లకి మంచి tools ఇస్తుంది, అప్పుడే అది నిజంగా కుదురుతుంది.

రెండూ దగ్గర చుట్టాలే, కానీ ఒకటి కాదు.

**DevOps** ఒక సంస్కృతి, కొన్ని అలవాట్లు. Code రాసేవాళ్లు, నడిపేవాళ్లు వేరు వేరు కాదు. ఒకే team మొదటి నుంచి production దాకా చూసుకుంటుంది. Deploy వేగం పెరిగింది, నమ్మకం పెరిగింది, "తప్పు మీది, మాది కాదు" అనే గొడవలు తగ్గాయి.

కానీ అందరికీ infrastructure నడిపే తెలివి, సమయం ఉన్నాయని అనుకుంది. Cloud, Kubernetes, monitoring, security, పెరుగుతూనే ఉన్నాయి. Company పెద్దదైతే బుర్ర వేడెక్కిపోవడం, ఎవరికి వాళ్లు వేరుగా చేయడం, అదే పని పదిసార్లు చేయడం మొదలైంది.

**Platform Engineering** దీనికి జవాబు. అందరికీ కావాల్సిన సమస్యలని ఒక team ఒక్కసారి తీర్చి, అందరూ వాడుకునేలా ఇస్తుంది.

ముఖ్యమైన తేడాలు:

**ఏం చూసుకుంటారు?** DevOps team తన service కి సంబంధించినవన్నీ. Platform team అందరూ వాడే tools ని, ఒక్కో service ని కాదు.

**Customer ఎవరు?** DevOps లో చివరి user. Platform లో company లోని developer.

**ఎలా పని చేస్తారు?** DevOps product teams లోపలే ఉండే అలవాటు. Platform ఒక విడి team, దానికి roadmap, customers తో మాటలు, ఎంతమంది వాడుతున్నారనే లెక్కలు ఉంటాయి.

**విజయం అంటే?** DevOps లో GitOps page లో చూసిన DORA metrics: deployment frequency, lead time, time to restore service, change failure rate. Platform లో: ఎంతమంది వాడుతున్నారు, developers సంతోషంగా ఉన్నారా, కొత్త service production కి ఎంత తొందరగా వెళ్తుంది.

**కలిసి పనిచేసే తీరు:** DevOps operations ఆలోచనని ప్రతి team లోకి తెస్తుంది. Platform అందరి దగ్గర ఉన్న ఉమ్మడి పనిని బయటికి తీసి, ఒకచోట తీర్చి, తిరిగి అందరికీ ఇస్తుంది.

ఒక్క చూపులో:

| | DevOps | Platform Engineering |
|---|---|---|
| **ఏంటిది?** | సంస్కృతి, కొన్ని అలవాట్లు | ఒక product కట్టే ప్రత్యేక team |
| **Customer** | Software వాడే users | Company లోని developers |
| **చూసుకునేది** | తమ సొంత service, మొదటి నుంచి చివరి దాకా | ప్రతి team వాడే ఉమ్మడి tools |
| **విజయం కొలిచేది** | DORA metrics | ఎంతమంది వాడుతున్నారు, సంతృప్తి, production కి సమయం |
| **పెద్దదైతే వచ్చే సమస్య** | ప్రతి team అదే infrastructure మళ్లీ కడుతుంది | ఎవరూ వాడని platform కట్టడం |

నిజానికి **రెండూ కావాలి**. Platform DevOps ని తీసేయదు, పెద్ద స్థాయిలో సాధ్యం చేస్తుంది. Platform team roads వేస్తుంది, product teams వాటి మీద తమ బండి తాము నడుపుతాయి.

Platform engineer అంటే అందరికీ DevOps పని చేసిపెట్టేవాళ్లు కాదు. Infrastructure తో పాటు API design, automation, ముఖ్యంగా **product ఆలోచన** కావాలి.

---

## 3. Internal Developer Platform (IDP) Concepts {#3-internal-developer-platform-idp-concepts}

> **ఒక్క మాటలో:** IDP అంటే platform team కట్టే product: వెనక ఉన్న గజిబిజి machinery ని దాచేసే సులువైన ముందు భాగం.

Platform engineering అనేది పని, team. **Internal Developer Platform (IDP)** వాళ్లు కట్టే product.

Developer కి, కింద ఉన్న కష్టానికి మధ్య ఒక పొర. Developer UI, CLI, API, template తో చెప్తారు. IDP దాన్ని నిజమైన పనులుగా మారుస్తుంది: namespace చేయడం, pipeline పెట్టడం, monitoring, secrets, security.

కొన్ని tools గుట్టగా ఉంటే IDP అయిపోదు. ఈ ఐదు ఉండాలి:

**Self-service:** Ticket పెట్టి ఆగక్కర్లేదు. Service కావాలా? Template వాడండి. Database కావాలా? Form నింపండి. మధ్యలో మనిషి లేరు.

**Opinionated:** "ఇక్కడ ఇలా చేస్తాం" అని platform కి ఒక అభిప్రాయం ఉంటుంది. అంతులేని ఎంపికలు కాదు, బాగా ఆలోచించిన కొన్ని ఎంపికలు. మంచి tiffin center లో 5 రకాలే ఉంటాయి, అన్నీ బాగుంటాయి. అన్నీ ఇస్తే ప్రతి team వేరేగా చేస్తుంది.

**Abstracted:** ML engineer చెప్పాల్సింది: ఏ model, ఎంత resources, ఏ environment. Deployment, Service, Ingress, ServiceMonitor, HPA అన్నీ IDP చూసుకుంటుంది.

**Composable:** చిన్న ముక్కలు కలిపి పెద్దవి. Service template అంటే pipeline template, Kubernetes template, monitoring template, secrets template కలిసినది.

**Governed:** Company rules లోపలే ఉంటాయి. దీని ద్వారా ఏది తయారైనా security, limits, పేర్లు సరిగ్గానే ఉంటాయి. Rules ఆపే gate కాదు, road లోనే భాగం.

**మామూలుగా ఉండే భాగాలు:**

- **Developer portal** (చాలాసార్లు Backstage): అందరూ చూసే ముఖం. Services జాబితా, templates, docs.
- **Service templates:** సింపుల్ వివరాల నుంచి పూర్తి service.
- **CI/CD automation:** Build, test, deploy కి standard pipelines.
- **Infrastructure automation:** Cloud resources, Kubernetes, monitoring, security తనే పెట్టడం.
- **Internal API:** వీటన్నిటికీ ఒకే తలుపు, portal కి, CLI కి, scripts కి.
- **Software catalog:** ఏ services ఉన్నాయి, ఎవరివి, దేని మీద ఆధారపడతాయి, బాగున్నాయా. Company మొత్తానికి map.

---

## 4. Golden Path Strategy {#4-golden-path-strategy}

> **ఒక్క మాటలో:** Golden path అంటే ఒక మామూలు పని చేయడానికి రెడీగా ఉన్న, మంచిదని చెప్పిన దారి. సులువైనది అదే, సరైనదీ అదే.

Platform engineering లో అతి ముఖ్యమైన ఆలోచనల్లో ఇది ఒకటి.

తిరుమల కొండ ఎక్కడం ఊహించుకోండి. మెట్ల దారి ఉంది: శుభ్రంగా, lights తో, మంచినీళ్లతో, safe గా. అడవిలోంచి కూడా వెళ్లొచ్చు, ఎవరూ ఆపరు. కానీ దాదాపు అందరూ మెట్ల దారే ఎంచుకుంటారు, ఎందుకంటే ఎవరో ముందే మంచి దారి కనిపెట్టి, చూసుకుంటున్నారు.

**Golden path** అంటే మామూలు పనులకి platform team సిద్ధం చేసి, రాసి, చూసుకునే దారి: కొత్త service కట్టడం, model deploy చేయడం, monitoring, secrets. అది **ఒక్కటే** దారి కాదు, కానీ అన్నిటికంటే fast, safe.

Team ఏం చేస్తుంది? అందరూ ఎక్కువగా చేసే పనులు గుర్తించి, ఒక్కోదానికి మంచి దారి వేసి, docs రాసి, సాయం చేస్తుంది.

**మంచి golden path ఎలా ఉండాలి?**

**Fast గా.** సొంతంగా చేయడం కంటే ఎక్కువ సమయం పడితే ఎవరూ వాడరు.

**సులువుగా.** Kubernetes, networking తెలియకపోయినా model deploy చేయగలగాలి. కష్టం అంతా లోపల దాగాలి.

**పూర్తిగా.** 80% ఇచ్చి మిగతా 20% మీరే చూసుకోండి అంటే ఇంకా చిరాకు. Service కావాలంటే CI/CD, monitoring, logging, secrets, security అన్నీ కలిసి రావాలి. తలుపులు లేని ఇల్లు ఇవ్వకూడదు.

**ఎప్పుడూ తాజాగా.** Kubernetes మారినా, security rules మారినా దారిని update చేయాలి. వాడేవాళ్లందరికీ ఆ మెరుగుదల తనే వస్తుంది. ఒక్కసారి పెట్టిన పని ఎప్పటికీ వడ్డీ ఇస్తుంది.

**బయటపడగలిగేలా.** ఇది default, జైలు కాదు. నిజంగా వేరే అవసరం ఉన్న team పక్క దారిలో వెళ్లొచ్చు. కానీ అక్కడ సాయం తక్కువ అని నిజాయితీగా చెప్పాలి.

**ML platform కి golden paths:**

- కొత్త model train చేయడం: compute, experiment tracking, data access.
- Model ని production కి పంపడం: serving, monitoring, autoscaling, model registry.
- కొత్త data pipeline: processing, scheduling, observability.
- కొత్త ML project: repo, CI/CD, experiment tracking.

---

## 5. Self-Service Infrastructure {#5-self-service-infrastructure}

> **ఒక్క మాటలో:** Ticket పెట్టి రోజుల తరబడి ఆగడం బదులు, form నింపి నిమిషాల్లో కావాల్సినది తెచ్చుకోండి.

కావాల్సిన infrastructure ని **ఎవరినీ అడగకుండా**, కావాల్సినప్పుడు తెచ్చుకోవడం.

పాత పద్ధతి: database కావాలి, ticket పెట్టండి. ఎవరో చూస్తారు, ప్రశ్నలు అడుగుతారు, ఒప్పుకుంటారు, రోజులు, వారాలు. కొత్త పద్ధతి: form నింపండి, నిమిషాల్లో company rules ప్రకారం తయారైన database రెడీ. Ration office line కి, online order కి ఉన్న తేడా.

ఆగిన ప్రతిసారీ ఏమవుతుంది? పని ఆగుతుంది, ఆలోచన తెగుతుంది, వేరే పనికి వెళ్లి మళ్లీ రావాలి. వందల engineers, పదుల requests, లెక్క వేసుకోండి.

**ఇది ఎలా సాధ్యం?** Infrastructure as Code (ఎన్నిసార్లైనా తయారుచేయొచ్చు), cloud APIs (అడగగానే ఇస్తాయి), వాటి మీద సులువైన తలుపు, rules పెట్టే platform.

**Self-service అంటే ఏదైనా సరే కాదు.** ఏ databases, ఏ sizes, ఏ regions అనే menu ని platform team తయారుచేస్తుంది. ఆ menu నుంచి ఎంచుకుంటారు. Rules లోపలే ఉంటాయి కాబట్టి, తెచ్చుకున్నది తనంతట తానే సరైనదే.

**మధ్యలో పొర ముఖ్యం.** Engineers Terraform రాయక్కర్లేదు. Backstage form, CLI command, లేదా API తో ఏం కావాలో చెప్తారు, కింద అది Terraform గా మారుతుంది. Terraform ని platform team చూసుకుంటుంది.

**ML teams కి** ఇది ఇంకా ఉపయోగం, ఎందుకంటే వాళ్ల అవసరాలు దశ దశకీ మారతాయి: ముందు GPU ఉన్న notebook, తర్వాత training cluster, తర్వాత evaluation environment, చివరికి serving endpoint. ప్రతిదానికి ticket అంటే చాలా ఆలస్యం. Self-service లో కావాల్సినప్పుడు తీసుకుని, అయ్యాక వదిలేస్తారు.

**ఖర్చు జాగ్రత్త.** హద్దు లేకపోతే bill ఆకాశంలో. Quotas పెట్టండి, కొన్ని గంటలు వాడని dev environments ని తనే తీసేసేలా చేయండి, ప్రతి team కి తమ ఖర్చు చూపించండి, పెద్ద requests కి approval పెట్టండి. Buffet ఉండొచ్చు, కానీ ఆహారం వృథా చేస్తే fine అన్నట్టు.

---

## 6. Developer Experience (DevEx) Principles {#6-developer-experience-devex-principles}

> **ఒక్క మాటలో:** మీ పని చేసుకోవడం ఎంత సులువుగా, ఎంత చిరాకుగా ఉందో అదే developer experience (DevEx). దాన్ని సులువు చేయడమే platform team పని.

**DevEx** అంటే మీ company లో engineer గా పని చేయడం **ఎలా అనిపిస్తుంది**. బాగుంటే ఎక్కువ సమయం నిజమైన, ఆసక్తికరమైన పనికి. బాలేకపోతే tools తో గొడవ, ఆగడం, చిరాకు. Platform team కట్టే అసలు product ఇదే.

కొన్ని సూత్రాలు:

**రోజూ చేసేవాటిని fast చేయండి.** Deploy చేయడం, status చూడటం, logs చదవడం, రోజుకి పదులసార్లు జరుగుతాయి. ఒక్కోదాంట్లో 2 నిమిషాలు తగ్గిస్తే చాలా మిగులుతుంది. ఎప్పుడో ఒకసారి చేసేవి కొంచెం కష్టమైనా పర్వాలేదు.

**సరైన పని సులువుగా, తప్పు పని కష్టంగా.** Secrets ని సరిగ్గా దాచే దారి అన్నిటికంటే సులువైన దారి అవ్వాలి. Code లో రాయడం అంటే ఎక్కువ steps, warnings. బద్ధకంగా చేసినా సరైనదే జరగాలి. చెత్తబుట్ట దగ్గరలో ఉంటే రోడ్డు మీద వేయరు కదా.

**తొందరగా జవాబు.** చిన్న typo గురించి చెప్పడానికి CI 45 నిమిషాలు తీసుకుంటే అది failure. Push చేసిన 2 నిమిషాల్లో health dashboard కనిపిస్తే అది మంచి DevEx. ప్రతి దశలో ఒకటే ప్రశ్న: నేను చేసింది పనిచేసిందో లేదో ఎంత తొందరగా తెలుస్తుంది?

**అర్థమయ్యే errors.** "Error: validation failed" ఘోరం. "Error: resource requests (cpu: 0) must be greater than zero. See docs.company.com/platform/resources for guidance on setting appropriate resource requests" అద్భుతం: ఏం తప్పు, ఎలా సరిచేయాలో చెప్పింది. అర్థంకాని error ని ఒక bug లాగే చూడండి.

**కష్టాన్ని మెల్లగా చూపించండి.** కొత్తవాళ్లు అన్ని options తెలియకుండానే మొదటి service deploy చేయగలగాలి. అనుభవం ఉన్నవాళ్లకి లోతైన settings అందుబాటులో ఉండాలి. Phone camera లో auto mode, pro mode లాగా.

**Docs కూడా product ఏ.** "ఇది ఎలా చేయాలి?" అని platform team ని అడగాల్సిన అవసరం రాకూడదు. Docs లో ఉండాల్సిన ప్రశ్నలు ఇంకా ఎన్ని వస్తున్నాయో చూస్తే docs ఎంత బాగున్నాయో తెలుస్తుంది.

**Engineers కి ముఖ్యమైనవి కొలవండి:** సంతృప్తి surveys, కొత్తవాళ్లు మొదటి deploy చేయడానికి ఎంతసేపు, platform పనికి పోయే సమయం, ఎన్ని tickets, ఎంతసేపు ఆగుతున్నారు.

---

## 7. Backstage Architecture Overview {#7-backstage-architecture-overview}

> **ఒక్క మాటలో:** Backstage అంటే మీ engineers కోసం ఒక website. ప్రతి service, దాని owner, అది ఎలా ఉందో చూపిస్తుంది. కొత్తవి చేయడానికి forms కూడా ఉంటాయి.

**Backstage** అంటే developer portal కట్టడానికి open-source framework. Spotify తయారుచేసి 2020 లో CNCF కి ఇచ్చింది. ఇప్పుడు దాదాపు అందరూ portal అంటే దీన్నే వాడతారు.

**గుండె: software catalog**

Company లో ఉన్న ప్రతి software కి ఒక జాబితా: services, libraries, APIs, docs, pipelines, ML models. ఒక్కోదానికి ఒక YAML file, ఆ team Git repo లోనే: ఏ రకం, ఎవరిది, దేని మీద ఆధారపడుతుంది, docs, dashboards ఎక్కడ.

```yaml
# catalog-info.yaml stored in service's repository
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: fraud-detection-model
  description: Real-time fraud detection model serving API
  tags:
    - ml
    - production
    - fraud-detection
  annotations:
    github.com/project-slug: myorg/fraud-detection-model
    prometheus.io/alert: fraud_detection
    grafana/dashboard-selector: model-server
    backstage.io/techdocs-ref: dir:.
    argocd/app-name: fraud-detection-production
  links:
    - url: https://grafana.company.com/d/fraud-model
      title: Monitoring Dashboard
    - url: https://mlflow.company.com/models/fraud-detection
      title: MLflow Registry
spec:
  type: ml-model
  lifecycle: production
  owner: group:ml-platform
  system: fraud-detection
  dependsOn:
    - component:feature-store
    - component:transaction-api
  providesApis:
    - fraud-detection-api
```

Backstage repos ని వెతికి (లేదా మీరు చెప్తే) ఈ files తెచ్చి, అందరూ వెతుక్కునే ఒక directory చేస్తుంది. Company కి phone book.

**భాగాలు:**

**Frontend:** React app. Catalog, service pages, templates, docs, plugins అన్నీ చూపించే ముఖం.

**Backend:** Node.js app. Catalog database, repos వెతకడం (catalog-info.yaml కోసం), login, permissions, APIs.

**Plugins:** Backstage అసలు శక్తి. మొదట్లో ఉండేవి catalog, search, docs మాత్రమే. GitHub, ArgoCD, Kubernetes, Prometheus, ఖర్చులు, incidents అన్నీ plugins. Community లో చాలా ఉన్నాయి, మీ సొంతవి కూడా రాసుకోవచ్చు. Phone లో apps లాగా.

**Software Templates (Scaffolder):** Form నింపితే కొత్త service తయారయ్యే plugin. Files తయారుచేయడం, GitHub repo, CI/CD, catalog లో చేర్చడం అన్నీ వరుసగా తనే చేస్తుంది.

**TechDocs:** Repos లో ఉన్న Markdown docs ని portal లో చదివేలా చూపిస్తుంది. Docs code పక్కనే ఉంటాయి, కానీ అందరికీ ఒకేచోట దొరుకుతాయి.

**నిజమైన లాభం, అన్నీ ఒకేచోట:** Code కి GitHub, deploy కి ArgoCD, metrics కి Grafana, incidents కి PagerDuty, models కి MLflow, ఐదు tabs తిరగక్కర్లేదు. మీ fraud model page తెరిస్తే అన్నీ అక్కడే: ArgoCD నుంచి deploy స్థితి, Prometheus నుంచి health, GitHub Actions నుంచి builds, PagerDuty నుంచి ఈరోజు ఎవరు on-call, MLflow నుంచి model version.

---

## 8. Service Templates & Scaffolding {#8-service-templates--scaffolding}

> **ఒక్క మాటలో:** ఒక form నింపితే, కొన్ని నిమిషాల్లో repository, pipeline, monitoring, docs తో పనిచేసే service రెడీ.

మంచి IDP లో అన్నిటికంటే ప్రభావం చూపేది ఇదే. ఒక చిన్న form నింపితే పూర్తి, production కి రెడీగా ఉన్న service వస్తుంది.

Template లేకపోతే అనుభవం ఉన్నవాళ్లకి కూడా 1-2 రోజులు: repo, folders, pipeline, Kubernetes files, monitoring, logging, model registry, catalog, docs. Template తో 5 నిమిషాలు, పైగా ఏదీ మర్చిపోరు.

**Backstage Software Template లో ఏం ఉంటుంది?**

ఒక YAML file, మూడు భాగాలు: parameters (form లో అడిగేవి), steps (తనే చేసే పనులు), output (అయ్యాక చూపించే links).

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: ml-model-serving-template
  title: ML Model Serving Service
  description: Create a new ML model serving service with complete infrastructure
  tags:
    - ml
    - model-serving
    - recommended
spec:
  owner: group:ml-platform
  type: service
  
  parameters:
    - title: Service Information
      required: [name, description, owner]
      properties:
        name:
          title: Service Name
          type: string
          description: Unique name for this model serving service
          pattern: '^[a-z][a-z0-9-]*[a-z0-9]$'
          ui:autofocus: true
        description:
          title: Description
          type: string
          description: Brief description of what this model serves
        owner:
          title: Owner Team
          type: string
          description: Team responsible for this service
          ui:field: OwnerPicker
          ui:options:
            allowedKinds: [Group]
    
    - title: Model Configuration
      properties:
        modelType:
          title: Model Type
          type: string
          enum: [classification, regression, embedding, llm]
          enumNames: [Classification, Regression, Embedding, Large Language Model]
        gpuRequired:
          title: GPU Required
          type: boolean
          default: false
        framework:
          title: ML Framework
          type: string
          enum: [pytorch, tensorflow, sklearn, onnx]
    
    - title: Infrastructure Configuration
      properties:
        environment:
          title: Initial Environment
          type: string
          enum: [development, staging, production]
          default: development
        replicaCount:
          title: Initial Replica Count
          type: integer
          minimum: 1
          maximum: 20
          default: 2
        memoryRequest:
          title: Memory Request
          type: string
          enum: [2Gi, 4Gi, 8Gi, 16Gi]
          default: 4Gi
  
  steps:
    - id: fetch-template
      name: Fetch Service Template
      action: fetch:template
      input:
        url: ./skeleton            # Template files directory
        values:
          name: ${{ parameters.name }}
          owner: ${{ parameters.owner }}
          modelType: ${{ parameters.modelType }}
          gpuRequired: ${{ parameters.gpuRequired }}
          framework: ${{ parameters.framework }}
    
    - id: publish-github
      name: Create GitHub Repository
      action: publish:github
      input:
        description: ${{ parameters.description }}
        repoUrl: github.com?owner=myorg&repo=${{ parameters.name }}
        defaultBranch: main
        requireCodeOwnerReviews: true
        repoVisibility: private
        topics: ['ml', 'model-serving', '${{ parameters.modelType }}']
    
    # Note: actions like `argocd:create-resources` and `http:backstage:request`
    # come from community plugins (e.g. Roadie's). Install them first; names
    # and inputs can differ between plugin versions.
    - id: create-argocd-app
      name: Register in ArgoCD
      action: argocd:create-resources
      input:
        appName: ${{ parameters.name }}-${{ parameters.environment }}
        argoInstance: production
        projectName: ml-platform
        repoUrl: ${{ steps.publish-github.output.remoteUrl }}
        path: gitops/${{ parameters.environment }}
        namespace: ml-${{ parameters.environment }}
    
    - id: trigger-ci
      name: Trigger Initial CI Pipeline
      action: github:actions:dispatch
      input:
        repoUrl: github.com?owner=myorg&repo=${{ parameters.name }}
        workflowId: ci.yml
        branchOrTagName: main
    
    - id: register-catalog
      name: Register in Service Catalog
      action: catalog:register
      input:
        repoContentsUrl: ${{ steps.publish-github.output.repoContentsUrl }}
        catalogInfoPath: /catalog-info.yaml
    
    - id: create-mlflow-experiment
      name: Create MLflow Experiment
      action: http:backstage:request
      input:
        method: POST
        path: /api/mlflow/experiments
        body:
          name: ${{ parameters.name }}
          artifact_location: s3://mlflow-artifacts/${{ parameters.name }}
  
  output:
    links:
      - title: View Repository
        url: ${{ steps.publish-github.output.remoteUrl }}
      - title: View in ArgoCD
        url: https://argocd.company.com/applications/${{ parameters.name }}-${{ parameters.environment }}
      - title: Service Dashboard
        url: https://backstage.company.com/catalog/default/component/${{ parameters.name }}
      - title: MLflow Experiment
        url: https://mlflow.company.com/experiments/${{ parameters.name }}
```

**Skeleton** అంటే మీ జవాబులతో నింపడానికి రెడీగా ఉన్న files folder:

```
skeleton/
├── .github/
│   └── workflows/
│       └── ci.yml
├── src/
│   ├── server.py
│   ├── predictor.py
│   └── config.py
├── gitops/
│   ├── development/
│   │   └── values.yaml
│   ├── staging/
│   │   └── values.yaml
│   └── production/
│       └── values.yaml
├── Dockerfile
├── requirements.txt
├── catalog-info.yaml
└── README.md
```

ప్రతి file లో `${{ values.name }}`, `${{ values.gpuRequired }}` లాంటి ఖాళీలు ఉంటాయి, form లో ఇచ్చినవి అక్కడ పడతాయి. (Backstage **Nunjucks** అనే template భాష వాడుతుంది, చూడటానికి Jinja2 లాగే ఉంటుంది. Files పేర్లు మామూలుగానే ఉంటాయి, ప్రత్యేకమైన extension అక్కర్లేదు.)

ఉదాహరణకి skeleton లో `catalog-info.yaml` ఇలా ఉండొచ్చు:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: ${{ values.name }}
spec:
  type: ml-model
  owner: ${{ values.owner }}
  lifecycle: experimental
```

`name = fraud-detection-v2` అని ఇస్తే, కొత్త repo లో `name: fraud-detection-v2` అని నిజమైన file వస్తుంది.

**చివరికి:** Engineer 3 pages form నింపి, Create నొక్కుతారు. 2 నిమిషాల్లో: పనిచేసే FastAPI model server ఉన్న GitHub repo, CI/CD pipeline, GitOps config, monitoring, catalog entry, MLflow experiment. అన్నిటికీ సరైన పేర్లు, company rules ప్రకారం, పని మొదలుపెట్టడానికి రెడీ.

---

## 9. CI/CD Template Automation {#9-cicd-template-automation}

> **ఒక్క మాటలో:** Pipeline ఒకసారి రాయండి, అన్ని teams వాడుకోనివ్వండి, మెరుగుపరచాలంటే ఒకేచోట.

ప్రతి team తమ pipeline తామే రాస్తే, కొంచెం కొంచెం తేడాతో వందల files. ప్రతిదాన్నీ విడిగా చూసుకోవాలి, update చేయాలి.

Platform team ఒక మంచి standard pipeline రాస్తుంది: caching, security scans, tests, deploy. Teams దాన్ని వాడుకుంటాయి. Platform team కొత్త scan కలిపితే, అందరికీ తనే వస్తుంది. ఒకే అమ్మ చేసిన పచ్చడి, ఇంట్లో అందరి plate లో.

GitHub వాడే companies లో దీనికి **reusable GitHub Actions workflows** వాడతారు. Platform team `.github` అనే repo లో వీటిని ఉంచుతుంది:

```yaml
# .github/workflows/ml-service-ci.yml in the platform .github repo
name: ML Service CI/CD
on:
  workflow_call:
    inputs:
      service-name:
        required: true
        type: string
      image-registry:
        required: true
        type: string
      deploy-environment:
        required: false
        type: string
        default: staging
    secrets:
      ecr-push-role:
        required: true
      gitops-token:
        required: true

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    - name: Set up Python
      uses: actions/setup-python@v5
      with:
        python-version: "3.11"
        cache: pip
    
    - name: Install dependencies
      run: pip install -r requirements.txt -r requirements-dev.txt
    
    - name: Run tests with coverage
      run: |
        pytest tests/ \
          --junitxml=test-results.xml \
          --cov=src \
          --cov-report=xml \
          --cov-fail-under=80
    
    - name: Upload test results
      uses: actions/upload-artifact@v4
      with:
        name: test-results
        path: test-results.xml
  
  security-scan:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - name: Run bandit security scan
      run: pip install bandit && bandit -r src/ -f json -o bandit-results.json
    - name: Run dependency vulnerability scan
      run: pip install pip-audit && pip-audit -r requirements.txt
  
  build-push:
    needs: [test, security-scan]
    if: github.event_name == 'push'   # pull requests only run the tests and scans
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read
    outputs:
      image-digest: ${{ steps.build.outputs.digest }}
    steps:
    - uses: actions/checkout@v4
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v4
      with:
        role-to-assume: ${{ secrets.ecr-push-role }}
        aws-region: us-east-1
    
    - name: Build, scan, push
      id: build
      uses: myorg/.github/.github/actions/build-scan-push@v2
      with:
        image: ${{ inputs.image-registry }}/${{ inputs.service-name }}
        tag: ${{ github.sha }}
    
    - name: Install cosign
      uses: sigstore/cosign-installer@v3

    - name: Sign image (keyless, using the job's OIDC identity)
      run: |
        cosign sign --yes \
          ${{ inputs.image-registry }}/${{ inputs.service-name }}@${{ steps.build.outputs.digest }}
  
  update-gitops:
    needs: build-push
    runs-on: ubuntu-latest
    steps:
    - name: Update GitOps repository
      uses: myorg/.github/.github/actions/update-gitops@v2
      with:
        service: ${{ inputs.service-name }}
        environment: ${{ inputs.deploy-environment }}
        image-tag: ${{ github.sha }}
        token: ${{ secrets.gitops-token }}
```

Service team తమ repo లో ఇంతే రాస్తుంది:

```yaml
# .github/workflows/ci.yml in the service repository
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]


permissions:            # a reusable workflow can't have more rights than its caller gives it
  contents: read
  id-token: write       # needed for OIDC login to AWS and for signing
jobs:
  pipeline:
    uses: myorg/.github/.github/workflows/ml-service-ci.yml@main
    with:
      service-name: fraud-detection-model
      image-registry: 123456789.dkr.ecr.us-east-1.amazonaws.com
      deploy-environment: staging
    secrets:
      ecr-push-role: ${{ secrets.ECR_PUSH_ROLE }}
      gitops-token: ${{ secrets.GITOPS_TOKEN }}
```

Team file దాదాపు 20 lines. బరువైన పనంతా platform team file లో. తప్పనిసరి security scan కొత్తది వస్తే, అక్కడ ఒక్కచోట కలిపితే చాలు, ప్రతి service కి తర్వాత run నుంచి వచ్చేస్తుంది.

**Versions పెట్టండి:** Git tags తో, teams ఒక version కి fix అవ్వగలగాలి:

```yaml
uses: myorg/.github/.github/workflows/ml-service-ci.yml@v3
```

`@main` అని పెడితే ప్రతి మెరుగుదల వెంటనే వస్తుంది, కానీ ప్రతి తప్పు కూడా వెంటనే వస్తుంది. `@v3` పెడితే safe: platform team v4 లో పెద్ద మార్పులు చేసినా, v3 లో ఉన్నవాళ్లవి పనిచేస్తూనే ఉంటాయి, తీరిగ్గా మారొచ్చు. ఏం మారిందో ఒక changelog, ఎలా మారాలో ఒక guide ఇవ్వండి.

**అందరూ వాడుతున్నారా?** Repos ని scan చేసి, platform templates వాడని pipelines ని గుర్తించొచ్చు. Security scans ని, approvals ని ఎవరూ తప్పించుకోకుండా.

---

## 10. Infrastructure Template Automation {#10-infrastructure-template-automation}

> **ఒక్క మాటలో:** Cloud resources కి కూడా అదే ఆలోచన: company rules లోపలే ఉన్న రెడీ Terraform modules.

అదే ఆలోచన, ఇప్పుడు databases, queues, storage, compute కి. Teams మొదటి నుంచి Terraform రాయకుండా, platform ఇచ్చిన modules వాడతాయి.

ఆ modules లో company మంచి అలవాట్లన్నీ ముందే ఉంటాయి: encryption, ఖర్చు తెలియడానికి tags, security groups, backups, monitoring. వాడేవాళ్లకి ఇవి కావాలని తెలియక్కర్లేదు కూడా, తనే వచ్చేస్తాయి.

**ML కి ఒక platform module:**

```hcl
# modules/ml-training-environment/main.tf

variable "environment" {
  type        = string
  description = "Environment name (development, staging, production)"
  
  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be development, staging, or production."
  }
}

variable "team_name" {
  type        = string
  description = "Team name for resource ownership and cost allocation"
}

variable "team_email" {
  type        = string
  description = "Where budget alerts are sent"
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type"
  default     = "g4dn.xlarge"
  
  validation {
    condition     = can(regex("^[gp][0-9]+", var.instance_type))
    error_message = "Instance type must be a GPU instance (g or p family)."
  }
}

# The module creates all required resources with correct configuration
resource "aws_eks_node_group" "training" {
  cluster_name    = data.aws_eks_cluster.main.name
  node_group_name = "${var.team_name}-${var.environment}-training"
  # (node_role_arn, subnet_ids and the data sources/locals are omitted for brevity)
  
  # Mandatory tagging for cost allocation - not optional
  tags = merge(local.mandatory_tags, {
    Environment = var.environment
    Team        = var.team_name
    Purpose     = "ml-training"
    ManagedBy   = "platform-terraform"
  })
  
  # Platform-chosen default: enough disk for large datasets and model files
  disk_size = 200
  
  scaling_config {
    min_size     = 0   # Can scale to zero when not training
    max_size     = 20
    desired_size = 0
  }
  
  instance_types = [var.instance_type]
  
  # The cluster autoscaler changes desired_size at runtime;
  # tell Terraform not to "fix" that back to 0 on every apply
  lifecycle {
    ignore_changes = [scaling_config[0].desired_size]
  }
}

# Platform-enforced: always create a budget alert
resource "aws_budgets_budget" "training_budget" {
  name         = "${var.team_name}-training-budget"
  budget_type  = "COST"
  limit_amount = local.budget_by_environment[var.environment]
  limit_unit   = "USD"
  time_unit    = "MONTHLY"
  
  # Count only this team's costs (matches the Team tag above)
  cost_filter {
    name   = "TagKeyValue"
    values = [format("user:Team$%s", var.team_name)]
  }
  
  notification {
    comparison_operator       = "GREATER_THAN"
    threshold                 = 80
    threshold_type            = "PERCENTAGE"
    notification_type         = "ACTUAL"
    subscriber_email_addresses = [var.team_email]
  }
}

# Platform-enforced: CloudWatch log group with retention
resource "aws_cloudwatch_log_group" "training_logs" {
  name              = "/ml-training/${var.team_name}/${var.environment}"
  retention_in_days = local.retention_by_environment[var.environment]
  kms_key_id        = data.aws_kms_key.platform.arn
  tags              = local.mandatory_tags
}
```

Team ఇలా వాడుతుంది:

```hcl
# In team's infrastructure repository
module "training_environment" {
  source = "git::https://github.com/myorg/platform-terraform//modules/ml-training-environment?ref=v2.1.0"
  
  environment   = "production"
  team_name     = "fraud-detection"
  team_email    = "fraud-ml@company.com"
  instance_type = "g5.2xlarge"
}
```

Team ఇచ్చింది నాలుగు values. Tags, budget alerts, CloudWatch logs, security groups, IAM roles, encryption అన్నీ module చూసుకుంది.

**Backstage నుంచి కూడా:** Form అడుగుతుంది: ఏం కావాలి (database, queue, training environment), ఏ environment, ఎంత పెద్దది, ఏ team. వెనక Terraform నడుస్తుంది, state దాచుకుంటుంది, catalog లో చేరుతుంది. Engineer Terraform ని చూడనే చూడరు.

**తీసేయడం కూడా సులువు అవ్వాలి:** తెచ్చుకోవడం ఎంత సులువో, వదిలేయడం అంత సులువుగా ఉండాలి. కొంతకాలం వాడని dev environments తనే పోవాలి. లేకపోతే వెలుగుతున్న lights ఎవరూ ఆపని ఇల్లులా bill పెరుగుతూ ఉంటుంది.

---

## 11. Kubernetes Resource Templates {#11-kubernetes-resource-templates}

> **ఒక్క మాటలో:** మంచి settings అన్నీ ఒక common Helm chart లోపలే ఉంటాయి. Teams తమ service లో వేరేగా ఉన్నవి మాత్రమే నింపుతాయి.

Deployment, Service, HPA, PodDisruptionBudget, ServiceMonitor, ప్రతి team మొదటి నుంచి రాయక్కర్లేదు. ఒక్కో రకం పనికి సరిగ్గా set చేసిన templates platform ఇస్తుంది.

Rules లోపలే ఉంటాయి: resource requests, limits తప్పనిసరి, liveness, readiness probes తప్పనిసరి, non-root గానే నడవాలి, ఎవరిది, ఖర్చు ఎవరిదో చెప్పే labels తప్పనిసరి. Team తమకి ప్రత్యేకమైనవి మాత్రమే ఇస్తుంది.

**Helm chart గా:** Model serving కి platform chart:

```yaml
# Chart defaults - all represent platform best practices
# templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "ml-serving.fullname" . }}
  labels:
    {{- include "ml-serving.labels" . | nindent 4 }}
    # Mandatory labels for cost allocation and ownership
    platform.company.com/team: {{ required "team is required" .Values.team }}
    platform.company.com/cost-center: {{ required "costCenter is required" .Values.costCenter }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      {{- include "ml-serving.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "ml-serving.selectorLabels" . | nindent 8 }}   # must match the selector
    spec:
      # Platform-enforced: non-root execution
      securityContext:
        runAsNonRoot: true
        runAsUser: 1001
        fsGroup: 1001
        seccompProfile:
          type: RuntimeDefault
      
      containers:
      - name: {{ .Chart.Name }}
        image: "{{ .Values.image.repository }}:{{ required "image.tag is required" .Values.image.tag }}"
        ports:
        - name: http
          containerPort: {{ .Values.containerPort | default 8080 }}
        
        # Platform-enforced: resource requests are required
        resources:
          requests:
            memory: {{ required "resources.requests.memory is required" .Values.resources.requests.memory }}
            cpu: {{ required "resources.requests.cpu is required" .Values.resources.requests.cpu }}
          limits:
            # Memory limit defaults to the request (e.g. "4Gi") so the pod can't
            # grow without bound. Values are strings like "4Gi", so we can't do math on them here.
            memory: {{ .Values.resources.limits.memory | default .Values.resources.requests.memory }}
        
        # Platform-enforced: probes required for all services
        livenessProbe:
          httpGet:
            path: /health
            port: http
          initialDelaySeconds: {{ .Values.probes.liveness.initialDelaySeconds | default 30 }}
          periodSeconds: 30
          failureThreshold: 3
        
        readinessProbe:
          httpGet:
            path: /ready
            port: http
          periodSeconds: 10
          failureThreshold: 3
        
        startupProbe:
          httpGet:
            path: /health
            port: http
          failureThreshold: {{ .Values.probes.startup.failureThreshold | default 60 }}
          periodSeconds: 10
        
        # Platform-enforced: read-only root filesystem
        securityContext:
          readOnlyRootFilesystem: true
          allowPrivilegeEscalation: false
          capabilities:
            drop: [ALL]
```

ఇందులో `required` ఒక మంచి కాపలా: ఎవరైనా `team` లేదా `image.tag` మర్చిపోతే, పాడైనది deploy అవ్వకుండా, `helm template` వెంటనే `Error: team is required` లాంటి స్పష్టమైన message తో ఆగిపోతుంది. (ఈ probes, resources, security settings Week 1 Kubernetes, Docker security pages లో చూశాం.)

**Kustomize components:** చిన్న ముక్కలుగా కూడా ఇవ్వొచ్చు, teams కలుపుకుంటాయి:

```yaml
# base/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

components:
- github.com/myorg/platform-components//components/standard-monitoring?ref=v1.0
- github.com/myorg/platform-components//components/network-policy-default?ref=v1.0

resources:
- deployment.yaml
- service.yaml
```

`standard-monitoring` కలిపితే Prometheus కి ServiceMonitor, alert rules తనే వస్తాయి. `network-policy-default` కలిపితే gateway నుంచి లోపలికి, కావాల్సిన services కి బయటికి మాత్రమే దారి ఇచ్చే network policy వస్తుంది.

**OPA తో check:** Templates తయారయ్యాక, deploy కి ముందు rules చూస్తాయి:

```rego
# policy: all-deployments-must-have-resource-limits.rego
package kubernetes.admission

# Rego v1 syntax (OPA 1.0+): rules use `contains` and `if`
deny contains msg if {
    input.request.kind.kind == "Deployment"
    some container in input.request.object.spec.template.spec.containers
    not container.resources.limits
    msg := sprintf("Container %v in Deployment %v must have resource limits defined",
        [container.name, input.request.object.metadata.name])
}

deny contains msg if {
    input.request.kind.kind == "Deployment"
    not input.request.object.metadata.labels["platform.company.com/team"]
    msg := "Deployment must have platform.company.com/team label"
}
```

ఎలా చదవాలి? ప్రతి `deny` rule ఒక conditions జాబితా. `{ }` లోపల ఉన్నవన్నీ నిజమైతే, ఆ message `deny` set లో చేరుతుంది. Set లో ఒక్కటైనా ఉంటే request ఒప్పుకోరు.

ఇది admission controller లో నడుస్తుంది (OPA, లేదా తర్వాత section లో చూసే కొంచెం వేరే format లో OPA Gatekeeper). Limits, labels లేని Deployment ని ఎవరు పెట్టినా, Helm, kubectl, ArgoCD దేనితో పెట్టినా ఆపేస్తుంది.

> **Online లో కనిపించే పాత పద్ధతి:** OPA 1.0 (December 2024) కి ముందు rules `deny[msg] { ... }` అని, `if` లేకుండా రాసేవాళ్లు. ఇప్పుడు అది మామూలుగా పనిచేయదు, ఇక్కడ చూపించిన `contains ... if` పద్ధతే వాడండి.

---

## 12. Policy as Code Concepts {#12-policy-as-code-concepts}

> **ఒక్క మాటలో:** Company rules ని code గా రాయండి. మూడు నెలలకి ఒకసారి ఒక మనిషి చూడటం బదులు, ప్రతిసారీ ఒక program check చేస్తుంది.

OPA మళ్లీ Week 5 Security & Governance page లో security tool గా వస్తుంది. ఇక్కడ platform కోణంలో చూద్దాం: company rules ని తనంతట తానే అమలు చేసే పద్ధతిగా.

**Policy as Code** అంటే rules ని document లో కాదు, code గా రాయడం. Git లో versions, tests, automatic అమలు. Security, ఖర్చు, చట్టాలు, quality, ఏ rule అయినా.

పెద్ద మార్పు ఏంటంటే: ముందు ఇష్టం వచ్చినట్టు కట్టి, మూడు నెలలకి audit లో తప్పులు చూసేవాళ్లు. ఇప్పుడు తప్పుగా ఉన్నది **లోపలికే రాదు**. Exam అయ్యాక తప్పులు చెప్పడం కాదు, రాస్తుండగానే చెప్పడం.

**ఎక్కడెక్కడ check అవుతుంది?**

**IDE plugin:** రాస్తుండగానే. Limits మర్చిపోతే అక్కడే గీత. వేగం ఏమాత్రం తగ్గదు.

**Pre-commit hook:** Commit ముందు OPA లేదా Conftest నడిచి, తప్పు ఉంటే ఆపుతుంది.

**CI gate:** ప్రతి run లో తయారైన files అన్నిటి మీద `conftest test` (ఉదా. `helm template . | conftest test -`). తప్పైతే pipeline fail.

**Admission controller:** Cluster గుమ్మం దగ్గర. OPA Gatekeeper ప్రతి request ని తన rules (ConstraintTemplates) తో చూసి, తప్పైతే తిప్పి పంపుతుంది, ఎలా వచ్చినా సరే. (**Kyverno** కూడా చాలామంది వాడతారు, దాంట్లో Rego బదులు YAML లోనే rules రాయొచ్చు.)

| Layer | ఎప్పుడు? | ఎంత తొందరగా చెప్తుంది? | తప్పించుకోవచ్చా? |
|---|---|---|---|
| IDE plugin | Type చేస్తుండగా | వెంటనే | అవును (సలహా మాత్రమే) |
| Pre-commit hook | `git commit` లో | Seconds | అవును (`--no-verify`) |
| CI gate | ప్రతి PR లో | నిమిషాలు | Admins మాత్రమే |
| Admission controller | Cluster కి apply చేసినప్పుడు | Deploy సమయంలో | లేదు, ఇదే చివరి రక్షణ |
| Continuous scanning | ఒక సమయానికి | గంటలు | వర్తించదు (కనిపెడుతుంది, ఆపదు) |

Continuous scanning ఇప్పటికే నడుస్తున్నవాటిని మళ్లీ మళ్లీ చూసి, rules నుంచి జారినవాటిని పట్టుకుంటుంది.

**OPA/Rego లో policy:**

```rego
# Policy: ML model serving deployments must have GPU limits if they request GPUs
package platform.ml

# Rego v1: `in`, `contains`, `if` and `every` are built in (no imports needed)

# List of GPU resource types
gpu_resources := {
    "nvidia.com/gpu",
    "amd.com/gpu",
}

# `violation` with a {"msg": ...} object is the format OPA Gatekeeper expects
violation contains {"msg": msg} if {
    input.review.kind.kind == "Deployment"
    some container in input.review.object.spec.template.spec.containers
    
    # Container requests a GPU
    some resource_key in object.keys(container.resources.requests)
    resource_key in gpu_resources
    
    # But doesn't set a limit for it
    not container.resources.limits[resource_key]
    
    msg := sprintf(
        "Container '%v' requests GPU resource '%v' but must also set a limit",
        [container.name, resource_key]
    )
}

# Policy: Production deployments must have at least 2 replicas
violation contains {"msg": msg} if {
    input.review.kind.kind == "Deployment"
    input.review.object.metadata.namespace == "ml-production"
    replicas := input.review.object.spec.replicas
    replicas < 2
    msg := sprintf(
        "Production deployment '%v' must have at least 2 replicas, has %v",
        [input.review.object.metadata.name, replicas]
    )
}
```

**Policies కి కూడా tests:**

```rego
# policy_test.rego
package platform.ml

test_gpu_request_without_limit_denied if {
    count(violation) > 0 with input as {
        "review": {
            "kind": {"kind": "Deployment"},
            "object": {
                "metadata": {"namespace": "ml-production"},
                "spec": {
                    "replicas": 3,
                    "template": {"spec": {"containers": [{
                        "name": "model-server",
                        "resources": {
                            "requests": {"nvidia.com/gpu": "1"},
                            "limits": {}  # Missing GPU limit
                        }
                    }]}}
                }
            }
        }
    }
}

test_valid_gpu_deployment_allowed if {
    count(violation) == 0 with input as {
        "review": {
            "kind": {"kind": "Deployment"},
            "object": {
                "metadata": {"namespace": "ml-production"},
                "spec": {
                    "replicas": 3,
                    "template": {"spec": {"containers": [{
                        "name": "model-server",
                        "resources": {
                            "requests": {"nvidia.com/gpu": "1"},
                            "limits": {"nvidia.com/gpu": "1"}  # Limit set
                        }
                    }]}}
                }
            }
        }
    }
}
```

`opa test . -v` తో నడపండి, Week 2 లో `pytest` నడిపినట్టే. Tests ఉంటే policy ని భయం లేకుండా మార్చొచ్చు. ఏం ఒప్పుకుంటుంది, ఏం ఒప్పుకోదో కూడా ఆ tests చూస్తే తెలుస్తుంది.

---

## 13. Standardization & Governance {#13-standardization--governance}

> **ఒక్క మాటలో:** అన్నిచోట్లా ఒకే పద్ధతిలో చేయండి. Rules ని platform తనే చూసుకోనివ్వండి, ఎవరూ forms నింపక్కర్లేదు.

Golden paths, templates, policies అన్నీ కలిసి ఇచ్చేవి ఈ రెండు.

**Standardization:** ఒకేలాంటి పనులు company అంతా ఒకేలా జరగడం. అన్ని model services కి ఒకే Helm chart ఆకారం, అన్ని pipelines కి అవే scans, అన్ని resources కి అవే labels, secrets అన్నీ ఒకేచోట. అన్ని bank ATMs దాదాపు ఒకేలా ఉన్నట్టు, ఏ ఊరు వెళ్లినా వాడగలరు.

లాభం కాలంతో పెరుగుతుంది. కొత్త security సమస్య వచ్చింది, అన్ని services మార్చాలి. Standard ఉంటే ఒక template మార్చాలి. లేకపోతే వంద services లో వంద మార్పులు. కొత్తగా చేరినవాళ్లు ఒకటి నేర్చుకుంటే అన్నీ తెలిసినట్టే.

**Governance:** Software, infrastructure company rules పాటిస్తున్నాయా: security, చట్టాలు, ఖర్చు, quality. మంచి governance **కనిపించదు**: developers స్వేచ్ఛగా కడతారు, platform తనే సరిగ్గా ఉండేలా చూస్తుంది. చెడ్డ governance అంటే ప్రతి మార్పుకి form, ప్రతి deploy కి సంతకం.

Platform దారి: rules ని automation లో పెట్టేయడం. ప్రతి deploy కి security form బదులు CI లో, cluster లో check. ప్రతి resource కి ఖర్చు approval బదులు budget alerts, automatic cleanup.

**విచిత్రం ఏంటంటే:** Developers గమనించని governance ఏ అన్నిటికంటే బాగా పనిచేస్తుంది. వాళ్లు ఎప్పుడూ దాన్ని తప్పించుకునే దారులు వెతుకుతుంటే, అది fail అయినట్టే. Seat belt పెట్టుకోకపోతే car నే మోగుతుంది, police అక్కర్లేదు.

**మినహాయింపులకి దారి:** కొన్ని teams కి నిజంగా వేరే అవసరం ఉంటుంది. అడిగే పద్ధతి స్పష్టంగా ఉండాలి, రాసి ఉండాలి, కొంత కాలానికే ఇవ్వాలి, ముఖ్యంగా **fast గా** ఉండాలి. 3 వారాలు పడితే అందరూ దొంగదారి వెతుక్కుంటారు. 2 పని రోజులు అయితే సరైన దారిలోనే వస్తారు.

**Company మొత్తంలో ఏం నడుస్తోంది?** ఏ services, ఏ libraries వాడుతున్నాయి, ఒక library లో సమస్య వస్తే ఎవరికి దెబ్బ. దీన్ని Software Bill of Materials ఆలోచన అంటారు, ఆహారం packet మీద పదార్థాల జాబితా లాంటిది. మంచి catalog ఉంటే ఈ జవాబు నిమిషాల్లో దొరుకుతుంది.

---

## 14. Platform API Design Concepts {#14-platform-api-design-concepts}

> **ఒక్క మాటలో:** Platform చేయగలిగే ప్రతిదీ ఒకే API తో కూడా కుదరాలి. Website, command line దాన్ని వాడుకునే రెండు దారులు మాత్రమే.

Platform అంటే tools గుట్ట కాదు, **API ఉన్న product**. Portal లో చేయగలిగేదంతా API తో కూడా చేయగలగాలి: infrastructure, pipelines, deploy, status, secrets. Portal, CLI, scripts, రేపు రాబోయే tools అన్నీ దీని మీదే నిలబడతాయి.

**ఎందుకు?** లేకపోతే ఒక్కోటి ఒక్కో తలుపు: GitHub API, Terraform CLI, kubectl, ఒక్కోదానికి వేరే login. అన్నీ కలిపే CLI రాయాలంటే అరడజను APIs నేర్చుకోవాలి. Platform API వాటన్నిటికీ ఒకే తలుపు. Single window office లాంటిది.

**API ముందు, UI తర్వాత.** UI కూడా API వాడే ఇంకో client మాత్రమే. UI లో చేయగలిగింది API లో కూడా చేయగలగాలి.

**మంచి design సూత్రాలు:**

**Resources గా ఆలోచించండి:** Service, database, pipeline run, ఒక్కోటి ఒక resource. మామూలు REST: `GET /services/{id}`, `POST /services`, `PUT /services/{id}`.

**Asynchronous:** Infrastructure కట్టడానికి సమయం పడుతుంది. అడగగానే ఒక ID ఇవ్వండి, దాంతో తర్వాత ఎంతవరకు వచ్చిందో చూసుకుంటారు. WebSockets లేదా SSE తో live గా కూడా చూపించొచ్చు. Zomato order number లాంటిది.

```
POST /v1/services
{ "name": "fraud-detection", "template": "ml-serving", "team": "ml-platform" }

→ 202 Accepted
{
  "operationId": "op-a8f3b291",
  "status": "in_progress",
  "estimatedDuration": "5m",
  "statusUrl": "/v1/operations/op-a8f3b291"
}

GET /v1/operations/op-a8f3b291
→ 200 OK
{
  "status": "completed",
  "result": {
    "serviceId": "svc-9c7d2e11",
    "repositoryUrl": "https://github.com/myorg/fraud-detection",
    "dashboardUrl": "https://backstage.company.com/catalog/fraud-detection"
  }
}
```

**Versions, నిలకడ:** API మారితే portal, CLI, scripts అన్నీ పాడవుతాయి. మొదటి రోజు నుంచే version పెట్టండి. పెద్ద మార్పు చేస్తే కనీసం ఒక పాత version నడపండి, మారడానికి సమయం, దారి ఇవ్వండి.

**సాయం చేసే errors:** ఏం తప్పు, ఎలా సరిచేయాలి రెండూ చెప్పండి:

```json
{
  "error": {
    "code": "RESOURCE_QUOTA_EXCEEDED",
    "message": "GPU quota exceeded for team ml-platform in production",
    "details": {
      "requested": 8,
      "available": 4,
      "teamQuota": 16,
      "currentUsage": 12
    },
    "links": {
      "requestIncrease": "https://platform.company.com/quotas/request",
      "currentUsage": "https://platform.company.com/quotas/ml-platform"
    }
  }
}
```

**Login, permissions:** Company SSO తో కలపండి. Team తమ services ని మార్చగలగాలి, వేరేవాళ్లవి చూడగలగాలి కానీ మార్చలేకూడదు, platform admin లోకి అసలు వెళ్లలేకూడదు. Scripts కి కొన్ని పనులకే పనికొచ్చే tokens, మనుషులకి OIDC.

**SDKs తనే తయారవ్వాలి:** OpenAPI specification ఉంటే, Python (ML వాళ్లకి), TypeScript (frontend వాళ్లకి), Go (infrastructure వాళ్లకి) clients తనే తయారుచేయొచ్చు. API మారితే అవి కూడా మారతాయి.

---

## 15. Scaling Engineering Teams with IDP {#15-scaling-engineering-teams-with-idp}

> **ఒక్క మాటలో:** Platform లేకపోతే కొత్త team వచ్చినప్పుడల్లా గందరగోళం పెరుగుతుంది. ఉంటే, కొత్త teams వచ్చి plug పెట్టుకుంటే చాలు.

IDP అంటే సౌకర్యం మాత్రమే కాదు. Company **పెరగడానికి** దారి. దీని మీద డబ్బు పెట్టడానికి అసలు కారణం ఇదే.

Platform లేకుండా పెరిగితే, teams రెట్టింపు అయితే కష్టం రెట్టింపు **కంటే ఎక్కువ** అవుతుంది: ఇంకా ఎక్కువ రకాల settings, security రంధ్రాలు, నేర్చుకోవాల్సినవి, మాట్లాడుకోవాల్సినవి. ఎంతమందిని చేర్చుకున్నా company ఇంకా slow అవుతుంది. Traffic కి roads పెంచకుండా cars మాత్రమే పెంచినట్టు.

**కొత్తవాళ్లు తొందరగా పనిలోకి:** Platform లేకపోతే మొదటి చిన్న deploy కే వారం: access, CI/CD, Kubernetes, monitoring నేర్చుకోవాలి. మంచి platform ఉంటే మొదటి రోజే deploy. పూర్తిగా పని చేయగలగడానికి వారాలు కాదు, రోజులు.

**కొద్దిమంది, చాలామందికి:** Platform ఉంటే ఒక platform engineer 20 మంది లేదా ఎక్కువమందికి సరిపోవచ్చు (20:1). లేకపోతే 5:1 లేదా ఇంకా తక్కువ, ఎందుకంటే ప్రతి request ని చేత్తో చేయాలి. Self-service వల్లే ఇది సాధ్యం.

**బుర్రలో బరువు:** Team Topologies అనే పుస్తకం చెప్పేది: ప్రతి team కి బుర్రలో కొంత చోటే ఉంటుంది. Infrastructure తో నిండిపోతే అసలు పనికి చోటు ఉండదు. Platform ఆ బరువు తీసేస్తుంది.

**Teams మారడం సులువు:** Fraud team నుంచి recommendations team కి మారిన ML engineer కి, అక్కడ deploy, monitoring ఎలా ఉంటాయో ముందే తెలుసు. అన్నిచోట్లా ఒకే పద్ధతి.

**Incidents తగ్గుతాయి:** Production సమస్యల్లో చాలావరకు settings తప్పుల వల్లే: limits లేవు, health checks తప్పు, security మరీ తెరిచి ఉంది, monitoring లేదు. Template ఒక్కసారి సరిగ్గా చేస్తే, అదే తప్పు వంద చోట్ల జరగదు.

**తిరిగే చక్రం:** ఎక్కువమంది వాడితే ఎక్కువ feedback. Feedback తో platform బాగుపడుతుంది. బాగుపడితే ఇంకా ఎక్కువమంది వస్తారు. మంచి hotel కి జనం పెరిగేకొద్దీ ఇంకా బాగుపడినట్టు.

---

## 16. Measuring Platform Success Metrics {#16-measuring-platform-success-metrics}

> **ఒక్క మాటలో:** Engineers కి platform నచ్చిందా, దాంతో fast గా release చేస్తున్నారా, అది నమ్మకంగా పనిచేస్తోందా, ఈ మూడూ కొలవండి.

Platform కి సమయం, డబ్బు పడుతుంది. అది నిజంగా పనికొస్తోందా, తర్వాత ఎక్కడ పెట్టాలి అని తెలియాలంటే కొలవాలి. మూడు రకాలు: developers కి ఎలా అనిపిస్తోంది, ఫలితాలు ఏంటి, platform తనే బాగుందా.

**Developer experience:**

- **సంతృప్తి (DevEx score):** మూడు నెలలకి ఒక survey. "1-10 లో మీ tools తో ఎంత సంతోషంగా ఉన్నారు?" ఒక్క ప్రశ్న కూడా కాలంతో పోల్చడానికి చాలు. లోతుగా కావాలంటే CI/CD, deploy, docs విడివిడిగా అడగండి.
- **కొత్తవాళ్ల మొదటి deploy కి సమయం:** చేరిన రోజు నుంచి staging కి మొదటి మార్పు దాకా. మొత్తం onboarding ని ఒక్క number లో చెప్తుంది. మంచి platform లో మొదటి ఒకటి రెండు రోజుల్లోనే.
- **Infrastructure రావడానికి సమయం:** Dev కి నిమిషాలు. Approval ఉన్న production కి గంటలు, రోజులు కాదు.
- **Platform team కి వచ్చే tickets:** కాలంతో తగ్గాలి. హఠాత్తుగా పెరిగితే, ఏదో self-service లో లేదు, లేదా docs లో లేదు.

**ఫలితాలు:**

- **Deployment frequency:** Teams ఎంత తరచుగా production కి పంపుతున్నాయి? సులువుగా ఉంటే పెరగాలి.
- **Lead time for changes:** Commit నుంచి production దాకా. తగ్గాలి.
- **Change failure rate:** ఎంత శాతం deploys తేడా కొట్టాయి? Checks వల్ల తగ్గాలి.
- **Mean time to recovery (MTTR):** తేడా వస్తే బాగవ్వడానికి ఎంతసేపు? Standard runbooks, ఒక్క click rollback, మంచి dashboards తగ్గిస్తాయి.

**Platform ఆరోగ్యం:**

- **Availability:** Backstage, ArgoCD, CI/CD పడిపోతే company అంతా ఆగుతుంది.
- **Template adoption:** ఎంత శాతం services templates వాడుతున్నాయి? తక్కువైతే, అవి జనానికి సరిపోవట్లేదు.
- **Policy compliance:** ఎంత శాతం services rules పాటిస్తున్నాయి?
- **Self-service శాతం:** Platform team ముట్టుకోకుండా ఎన్ని requests పూర్తవుతున్నాయి? మంచి platform లో >90%.

**డబ్బు భాషలో చెప్పండి:**

200 engineers కి వారానికి 3 గంటలు మిగిలితే, వారానికి 600 గంటలు, అంటే 15 మంది engineers కి సమానం. ఒక్కొక్కరికి సంవత్సరానికి $200k అయితే, $3M విలువ, 3-4 platform engineers నుంచి. Surveys నుంచి నిజమైన numbers తీసుకుని ఈ లెక్క పెద్దవాళ్లకి చూపించండి.

ఆపిన incidents కూడా లెక్కించండి. Policies 15 security సమస్యలని deploy ముందే పట్టుకున్నాయి, ఒక్కోటి 20 గంటల పని తినేది అనుకుంటే, 300 గంటలు మిగిలాయి. కొలవడం కష్టమే, కానీ విలువ నిజం.

**ఏ దశలో ఏది?** Platform కొత్తదైతే ఒకటే ప్రశ్న: ఎవరైనా వాడుతున్నారా, నచ్చిందా? పాతబడి బాగా నడుస్తుంటే: company నిజంగా వేగంగా వెళ్తోందా, risk తగ్గిందా?

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Platform engineering** | తోటి engineers కోసం internal tools ని product లా కట్టే team |
| **DevOps vs platform engineering** | DevOps సంస్కృతి. Platform దాన్ని పెద్ద స్థాయిలో సాధ్యం చేస్తుంది |
| **IDP** | Self-service, opinionated, abstracted, composable, governed |
| **Golden path** | మామూలు పనులకి fast, సాయం ఉన్న, సిద్ధం చేసిన దారి |
| **Self-service infrastructure** | నిమిషాల్లో కావాల్సింది, హద్దులు, quotas లోపల |
| **Developer experience** | తొందరగా జవాబు, స్పష్టమైన errors, మంచి docs, సింపుల్ defaults |
| **Backstage** | Developer portal: catalog, templates, docs, plugins |
| **Service templates** | ఒక form → repo, CI/CD, GitOps config, catalog entry |
| **CI/CD templates** | ఒక్కచోట చూసుకునే workflows, ప్రతి team వాడుతుంది |
| **Infrastructure templates** | Tags, budgets, encryption ముందే ఉన్న Terraform modules |
| **Kubernetes templates** | Probes, resources, security తప్పనిసరి చేసే Helm charts |
| **Policy as code** | Rego (OPA) లేదా Kyverno లో rules, IDE నుంచి cluster దాకా |
| **Governance** | Automation లోనే, మినహాయింపులకి fast దారి |
| **Platform API** | Async, versions, resources, సాయం చేసే errors |
| **Scaling** | బుర్రలో బరువు తక్కువ, కొత్తవాళ్లు తొందరగా, తప్పులు తక్కువ |
| **Metrics** | సంతృప్తి, ఎంతమంది వాడుతున్నారు, DORA, self-service శాతం, డబ్బు విలువ |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **IDP ఒక product, దాని customers engineers.** Week 4 లో చూసినవన్నీ (Terraform, GitOps, Helm, policies) golden paths గా మారుస్తుంది. Infrastructure నిపుణులు అవ్వకుండానే teams కి safe, ఒకేలాంటి, production కి రెడీగా ఉన్న services వస్తాయి.

దీంతో Week 4 అయిపోయింది. ఇప్పుడు మీరు infrastructure ని code తో కట్టగలరు, GitOps తో deploy చేయగలరు, అన్నిటినీ self-service platform గా చుట్టగలరు. **Week 5** లో Weeks 1–4 ని కలిపి పూర్తి **end-to-end AI platform architecture** చేద్దాం. తర్వాత advanced deployment strategies (canary, blue-green, A/B testing), security, governance, ఇవన్నీ మీ career లో ఎలా చూపించుకోవాలో లోతుగా చూద్దాం.
