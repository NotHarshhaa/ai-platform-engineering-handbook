---
title: "ML Lifecycle & Experiment Tracking"
description: "ML project మొదటి నుంచి చివరి దాకా: problem, data, features, training, metrics, MLflow తో experiments, DVC తో data versions, model versioning."
weight: 10
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 1 లో Git, CI/CD, Docker, Kubernetes, observability చూశాం. Week 2 లో Python, FastAPI, Pydantic, pytest చూశాం. Week 3 లో machine learning వస్తుంది. మిమ్మల్ని data scientist చేయడం ఈ వారం లక్ష్యం కాదు. ML పని ఎలా **చేస్తారు, pack చేస్తారు, automate చేస్తారు, గమనిస్తారు** అనేది అర్థం చేసుకోవడం. అప్పుడే ML teams వాడే platforms ని మీరు కట్టగలరు. ఈ పనినే **MLOps** అంటారు.

ముందు ఒక్క మాటలో: **machine learning model** అంటే rules ని మనం రాయకుండా, **examples చూసి తనే నేర్చుకున్న** program. `if amount > 5000 and country != home_country: fraud = True` అని మీరు రాయరు. "Fraud", "fraud కాదు" అని రాసి ఉన్న వేల పాత transactions చూపిస్తారు, model తన rules తనే కనిపెడుతుంది. ఇది చాలా శక్తివంతమైనది, కానీ కొత్త సమస్యలు తెస్తుంది: ఇప్పుడు result **data** మీద ఆధారపడుతుంది, కొంచెం **అదృష్టం (randomness)** కూడా ఉంటుంది, ప్రపంచం మారేకొద్దీ model చప్పుడు లేకుండా పాడవుతుంది.

ML పనిని **science lab** లా ఊహించుకోండి. Scientists చాలా experiments చేస్తారు. ఏం కలిపారు, ఎంత వేడి, ఎంతసేపు, అన్నీ record book లో రాస్తారు. మళ్లీ చేయగలిగిన result నే బయటపెడతారు. Record book లేకపోతే, ఎంత గొప్ప result వచ్చినా మళ్లీ తీసుకురాలేరు. ML engineer కి ఆ record book ఏ **experiment tracking**.

Week 3 లో ఐదు pages ఉన్నాయి, ఒక model ప్రయాణంలాగా:

| Page | ప్రయాణంలో ఏ దశ? | ముఖ్యమైన tools |
|---|---|---|
| **1. ML Lifecycle & Experiment Tracking** (ఈ page) | Model కట్టడం, track చేయడం | scikit-learn, MLflow, DVC |
| **2. Model Packaging & Serving** | దాన్ని API గా మార్చడం | FastAPI, BentoML, Docker |
| **3. CI/CD for Machine Learning** | Training, deployment ని automate చేయడం | Kubeflow Pipelines, GitHub Actions |
| **4. Data Engineering & Orchestration for ML** | నమ్మదగిన data అందించడం | Spark, dbt, Kafka, Airflow |
| **5. Data Validation & Monitoring** | Production లో ఆరోగ్యంగా ఉంచడం | Great Expectations, feature stores, drift detection |

---

## 1. Machine Learning Lifecycle Overview {#1-machine-learning-lifecycle-overview}

> **ఒక్క మాటలో:** Model train చేయడం పనిలో చిన్న భాగమే. మొత్తం ఒక చక్రం: సమస్య అర్థం చేసుకో, data సిద్ధం చేయి, train, evaluate, deploy, monitor, మళ్లీ మొదటికి.

ఒక ML project ఆలోచన నుంచి production దాకా ఎలా వెళ్తుందో ముందు మొత్తం బొమ్మ చూద్దాం. కొత్తవాళ్లు ఇలా అనుకుంటారు: data తెచ్చాం, model train చేశాం, అయిపోయింది. నిజానికి అది మొత్తం పనిలో దాదాపు 10% మాత్రమే. మిగతాది ఆగకుండా తిరిగే ఒక చక్రం.

ఇది ఎందుకు కావాలి? ML projects మామూలు software లాగా fail అవ్వవు. మామూలు feature పనిచేస్తుంది, లేదా పనిచేయదు. ML model అలా కాదు: run అవుతుంది, జవాబు ఇస్తుంది, ఏ error రాదు, కానీ జవాబు తప్పు కావచ్చు. అది ఆరు నెలల తర్వాత production లో బయటపడొచ్చు. దీన్ని పద్ధతిగా చూసుకోవడమే lifecycle.

ఒక్కో దశ చూద్దాం.

**Problem Framing:** అన్నీ ఇక్కడే మొదలవుతాయి, fail అయ్యే projects ఎక్కువగా ఇక్కడే దారి తప్పుతాయి. Business సమస్యని ML సమస్యగా మార్చడం ఇది. "Customers వెళ్లిపోకుండా చూడాలి" అనేది business సమస్య. "Customer చివరి 30 రోజుల వాడకం చూసి, వచ్చే 14 రోజుల్లో subscription ఆపేస్తారా అని చెప్పాలి, 70% కంటే ఎక్కువ అవకాశం ఉన్నవాళ్లతో మాట్లాడాలి" అనేది ML సమస్య. ఇది తప్పితే, తప్పు సమస్యకి perfect model కడతారు.

**Data Collection and Understanding:** Train చేయడానికి data వెతకడం, దాన్ని బాగా అర్థం చేసుకోవడం. సరైన data ఉందా? Labels ఉన్నాయా? ఎంత ఉంది? Quality ఎలా ఉంది? ఒకవైపుకి వంగి ఉందా (bias)? చాలాసార్లు ఇక్కడే "ఉన్న data తో ఇది అవ్వదు" అని తెలిసి, మళ్లీ మొదటి దశకి వెళ్లాల్సి వస్తుంది. దీనికి అందరూ అనుకున్న దానికంటే ఎక్కువ టైమ్ పడుతుంది.

**Data Preprocessing and Feature Engineering:** Raw data ని model నేర్చుకోగలిగే రూపంలోకి మార్చడం. శుభ్రం చేయడం (లేని values, మరీ వింత values), మార్చడం (scaling, categories ని numbers చేయడం), కొత్త features తయారుచేయడం. చాలాసార్లు ఏ model వాడారన్న దానికంటే, features ఎంత బాగున్నాయన్నదే ముఖ్యం.

**Experimentation:** రకరకాల పద్ధతులు, settings, features try చేసి ఏది పనిచేస్తుందో చూడటం. పదులు, వందల experiments చేస్తారు. సరిగ్గా రాసుకోకపోతే మంచి ఆలోచనలు ఆ గుట్టలో పోతాయి.

**Training and Validation:** Data తో model ని train చేసి, ఎంత బాగుందో కొలవడం. Data ని భాగాలు చేయడం, సరైన metric ఎంచుకోవడం, కొత్త data మీద కూడా పనిచేస్తుందా చూడటం ఇందులోకే వస్తాయి. ML అనగానే అందరికీ గుర్తొచ్చేది ఇదే, కానీ ఇది పెద్ద ప్రయాణంలో మధ్యలో ఒక దశ మాత్రమే.

**Model Evaluation and Selection:** మార్కులు బాగున్నాయి, కానీ production కి రెడీనా? Business కి ఉపయోగపడుతుందా? అందరు users కి న్యాయంగా ఉందా? అరుదైన సందర్భాల్లో కూడా పనిచేస్తుందా? ఇక్కడ చాలాసార్లు మనిషి కూడా చూడాలి.

**Deployment:** Model ని నిజమైన users కి అందించడం: packaging, serving, data systems తో కలపడం, canary testing. ఇక్కడ fail అయ్యేది ఎక్కువగా model కాదు, చుట్టూ ఉన్న infrastructure. విడిగా బాగానే ఉంటుంది, production data కొంచెం వేరేగా ఉండటంతో తేడా కొడుతుంది.

**Monitoring and Maintenance:** ఇది ఎప్పటికీ ముగియదు. ప్రపంచం మారుతుంది, users అలవాట్లు మారతాయి, model పాతబడుతుంది. Monitoring అది పట్టుకుని, చక్రాన్ని మళ్లీ మొదలుపెడుతుంది: కొత్త data, మళ్లీ training, మళ్లీ deploy.

```text
 Problem framing ──► Data collection ──► Preprocessing & features ──► Experimentation
        ▲                                                                    │
        │                                                                    ▼
 Monitoring & maintenance ◄── Deployment ◄── Evaluation & selection ◄── Training & validation
        │
        └──── drift or new data detected → start the loop again
```

ముఖ్యమైన విషయం: ఇది తిన్నని గీత కాదు, **చక్రం**. ఒకసారి తిరిగి అయిపోయింది అనుకోలేం. వ్యవసాయం లాంటిది: ఒక పంట కోశాక మళ్లీ దున్నాలి. Data pipelines, experiment tracking, model registry, monitoring, ఇవన్నీ ఆ చక్రం fast గా, నమ్మకంగా తిరగడానికి కట్టేవి. MLOps అంటే అసలు ఇదే.

---

## 2. Problem Framing & Business Understanding {#2-problem-framing--business-understanding}

> **ఒక్క మాటలో:** Code రాసే ముందే ఒప్పుకోండి: model ఏ నిర్ణయానికి సాయం చేస్తుంది, పనిచేసిందని ఎలా తెలుస్తుంది?

మొత్తం lifecycle లో అన్నిటికంటే ఎక్కువ ఫలితం ఇచ్చేది ఇదే, అందరూ తక్కువగా చూసేది కూడా ఇదే. తప్పు సమస్యని గొప్పగా పరిష్కరించే model వల్ల రూపాయి లాభం ఉండదు. సరైన సమస్యని మామూలుగా పరిష్కరించేది కూడా చాలా మార్పు తేగలదు. తప్పు address కి first class లో వెళ్లినా లాభం లేదు కదా.

కష్టం ఎక్కడంటే, ఇద్దరి భాష వేరు. Business వాళ్లు revenue, users గురించి మాట్లాడతారు. ML వాళ్లు precision, recall, features గురించి మాట్లాడతారు. మధ్యలో అనువదించేటప్పుడు ముఖ్యమైన విషయాలు పోతాయి.

**Business లక్ష్యం స్పష్టంగా చెప్పండి.** "Recommendations బాగుచేయాలి" అనేది లక్ష్యం కాదు, కోరిక. "Recommendations వల్ల ఒక్కో user మీద వచ్చే సగటు revenue 15% పెరగాలి, కానీ వాటి గురించి వచ్చే support tickets, clicks లో 2% దాటకూడదు" అనేది లక్ష్యం. ఇలా చెప్తేనే గెలిచామో లేదో తెలుస్తుంది.

**దాన్ని ML లక్ష్యంగా మార్చండి.** ఏ ML పని దీనికి సహాయం చేస్తుంది? ఇది అనుకున్నంత సులువు కాదు. Clicks పెంచే model పెడితే, users కి చివరికి విసుగు రావొచ్చు. Purchases పెంచే model ఖరీదైనవి చూపిస్తే, అవి return రావొచ్చు. కొలవడానికి సులువుగా ఉందని తప్పు లక్ష్యం ఎంచుకోకండి.

ఇందులో కొన్ని నిర్ణయాలు తీసుకోవాలి:

**Task type:** Classification ఆ (ఏ category?), regression ఆ (ఎంత?), ranking ఆ (ఏ వరుసలో?), clustering ఆ (ఏవి ఒకేలా ఉన్నాయి?), generation ఆ (కొత్తది తయారుచేయాలా?). ఒక్కోసారి వెంటనే తెలియదు. "Customer వెళ్లిపోతారా?" అనేది classification లాగా ఉంటుంది. కానీ "ఎప్పుడు వెళ్తారు?" (survival analysis) లేదా "ముందు ఎవరికి phone చేయాలి?" (ranking) అని అడగడం ఇంకా మంచిది కావచ్చు.

**Prediction target:** Model సరిగ్గా ఏం చెప్పాలి? "Churn" అంటే ఏంటో తేల్చండి. Free plan కి మారినవాళ్లు వెళ్లిపోయినట్టేనా? కొన్నాళ్లు ఆపినవాళ్లు? Business ఉద్దేశంతో ఇది కలవాలి.

**Input features:** చెప్పే సమయానికి model దగ్గర ఏ సమాచారం ఉంటుంది? Customer చివరి 90 రోజుల history వాడాలని ఉండొచ్చు. కానీ ఇప్పుడే account తెరిచినవాళ్లకి history ఎక్కడిది?

**Success criteria:** ఎంత బాగుంటే deploy చేస్తాం? ఇది experiments **ముందే** నిర్ణయించండి, results చూశాక కాదు. లేకపోతే వచ్చిన దాన్నే "ఇది చాలు" అని సర్దిచెప్పుకుంటాం. AUC 5% పెరిగితే business కి ఎంత లాభం అనేది కూడా చెప్పగలగాలి.

**Feasibility assessment:** ఉన్న data తో ఇది అవుతుందా? సరిపడా labels ఉన్నాయా? Data లో నిజంగా ఆ సమాచారం ఉందా? కొన్ని సమస్యలు ML తో అవ్వవు. ఆరు నెలల తర్వాత తెలుసుకోవడం కంటే, రెండు వారాల్లో తెలుసుకోవడం మేలు.

**Baseline establishment:** Model కి ముందు, ML లేకుండా ఏం జరుగుతుందో కొలవండి. ఇప్పుడున్న rules ఎంత పట్టుకుంటున్నాయి? ఒక సింపుల్ ఊహ ఎంత దాకా వస్తుంది? మీ model దీన్ని **స్పష్టంగా** ఓడించాలి. లేకపోతే దాన్ని చూసుకునే ఖర్చు దండగ.

---

## 3. Data Collection & Data Versioning {#3-data-collection--data-versioning}

> **ఒక్క మాటలో:** Model తన data అంత మంచిదే అవుతుంది. ప్రతి model కి ఏ data version వాడారో save చేయండి, "ఇది దేనితో train అయింది?" కి ఎప్పుడైనా జవాబు ఉండాలి.

ML కి పునాది data. Code ని మనం రాస్తాం, కాబట్టి అందులో ఏముందో తెలుసు. Data అలా కాదు, బయటి ప్రపంచం నుంచి వస్తుంది, ఆ గజిబిజి అంతా తనతో తెస్తుంది. దాన్ని ఎలా సేకరించారు, ఎలా చూసుకున్నారు అనేదే మీ model ఎంత నమ్మదగినదో చెప్తుంది.

**Data collection:** ముందు data ఎక్కడెక్కడ ఉందో చూడండి: మీ databases (transactions, user logs), బయటి data (కొన్నవి, public datasets, websites నుంచి తీసినవి), ఈ project కోసమే సేకరించేవి (surveys, labeling, A/B test logs).

ఇక్కడ అన్నిటికంటే ముఖ్యం: data ని సేకరించిన పరిస్థితి, model ని వాడే పరిస్థితి **ఒకేలా ఉండాలి**. ఉదాహరణకి, మనుషులు తీరిగ్గా check చేసిన transactions మీద fraud model train చేశారు. వాళ్ల దగ్గర ఎక్కువ టైమ్, ఎక్కువ సమాచారం ఉంది. దాన్ని real-time లో పెడితే ఆ సమాచారం ఉండదు, model తేడా కొడుతుంది. దీన్ని **training-serving skew** అంటారు. Production లో models fail అవ్వడానికి ఇది చాలా పెద్ద కారణం. ఈత నేర్చుకునేది swimming pool లో, దిగేది సముద్రంలో అన్నట్టు.

**Labeling:** సరైన జవాబు ఏంటో ఎవరో ఒకరు ప్రతి example కి రాయాలి. ఇది ఖరీదు, టైమ్ పడుతుంది. మూడు దారులు: చాలామంది మామూలు మనుషులతో (MTurk, Scale AI, Labelbox), నిపుణులతో (medical images, legal documents), లేదా rules రాసి automatic గా (కొంచెం తప్పులు ఉంటాయి, Snorkel పద్ధతి). Labels తప్పైతే model కూడా తప్పు నేర్చుకుంటుంది. అందరూ ఒకేలాంటి తప్పు చేస్తే, దాన్ని కనిపెట్టడం కూడా కష్టం.

**Data versioning** అంటే ఏ model ని ఏ data తో train చేశామో గుర్తుపెట్టుకోవడం. ఈరోజు train చేసి deploy చేశారు. వచ్చే నెల కొత్త data తో train చేస్తే model చెడిపోయింది. పాతది మళ్లీ సరిగ్గా అలాగే చేయాలంటే, పాత data కావాలి. Versioning లేకపోతే అది ఇప్పటికే మారిపోయి ఉంటుంది.

Code కంటే ఇది కష్టం, ఎందుకంటే data పెద్దది, ఎప్పుడూ మారుతుంది. కొన్ని పద్ధతులు:

**Snapshot versioning:** Training సమయంలో మొత్తం data ని copy తీసి, మార్చకుండా దాచడం. నమ్మకమైనది, కానీ చోటు ఎక్కువ ఖర్చు.

**Hash-based versioning:** Data కి ఒక hash (వేలిముద్ర లాంటిది) తీయడం. ఒక్క record మారినా hash మారుతుంది. DVC (Data Version Control) ఇదే వాడుతుంది: hash Git లో, అసలు data వేరే storage లో.

**Pointer versioning:** Data ని ఎలా తయారుచేశామో రాసుకోవడం: ఏ queries, ఏ మార్పులు, ఏ dates. Data కాదు, recipe దాచినట్టు. చాలా చవక, కానీ అసలు system లో data మారిపోతే మళ్లీ అదే రాదు.

**Partition versioning:** Data ని మారని ముక్కలుగా పెట్టడం. కొత్త data కొత్త ముక్కలోకి. ఏ ముక్కలు వాడామో training job చెప్తుంది. Apache Iceberg, Delta Lake తో ఇది సహజంగా కుదురుతుంది.

కనీసం ఇవి ప్రతి training job కి రాసుకోండి: data ఎక్కడిది, ఏ version (hash లేదా query), train/validation/test ఎలా విడదీశారు, ఏ dates దాకా.

---

## 4. Data Preprocessing Pipelines {#4-data-preprocessing-pipelines}

> **ఒక్క మాటలో:** Data ని శుభ్రం చేసి, model వాడగల numbers గా మార్చండి. ఆ rules ని training data నుంచే నేర్చుకుని, save చేసి, production లో కూడా అవే వాడండి.

Raw data నేరుగా model కి ఇవ్వలేం. Values ఉండవు, formats వేరు వేరుగా ఉంటాయి, ఒక column పదుల్లో, ఇంకోటి లక్షల్లో ఉంటుంది. దాన్ని శుభ్రమైన features గా మార్చడమే preprocessing.

అందరూ తప్పు చేసే ముఖ్యమైన rule: **training లో చేసిన ప్రతి మార్పు, predict చేసేటప్పుడు కూడా సరిగ్గా అలాగే చేయాలి.** Training data తో mean, standard deviation లెక్కించి normalize చేశారనుకోండి. కొత్త data వచ్చినప్పుడు **అవే** numbers వాడాలి, కొత్తగా లెక్కించకూడదు. అంటే: training data మీద fit చేయి, ఆ numbers దాచుకో, అన్ని చోట్లా వాటినే వాడు. ఒకే scale తో అందరి height కొలవాలి కదా, మనిషికో scale కాదు.

**లేని values (missing values)** ని ఎలా చూసుకోవాలి?

**తీసేయడం (deletion):** ఆ rows తీసేయండి. ఊరికే అక్కడక్కడ లేకపోతే, data సరిపడా ఉంటే పర్వాలేదు. కానీ ఒక కారణం వల్ల లేకపోతే తీసేయకండి. ఉదా. కొంతమంది కావాలనే survey లో ఒక ప్రశ్న వదిలేస్తే, ఆ వదిలేయడమే ఒక సమాచారం.

**నింపడం (imputation):** Mean లేదా median తో నింపడం సింపుల్, కానీ data లో ఉన్న సహజమైన తేడాలు పోతాయి. Forward-fill (ముందున్న value నే వాడటం) time series కి బాగుంటుంది. ఇంకో model తో ఊహించి నింపడం ఎక్కువ accurate, కానీ ఖరీదు.

**గుర్తు పెట్టడం (indicator variables):** "ఇక్కడ value లేదు" అని చెప్పే ఒక column కలపడం. చాలాసార్లు నింపి, ఈ గుర్తు కూడా పెడతారు. అప్పుడు లేకపోవడం ముఖ్యమా కాదా అనేది model ఏ నేర్చుకుంటుంది.

**Outliers:** మరీ పెద్ద లేదా మరీ చిన్న values model ని తప్పుదారి పట్టిస్తాయి. Mean నుంచి 3 standard deviations దాటినవి, లేదా 1st/99th percentile బయట ఉన్నవి చూసి కనిపెట్టొచ్చు. తీసేయాలా, హద్దు పెట్టాలా (cap/clip), మార్చాలా అనేది ఆ రంగం తెలిసినవాళ్లే చెప్పాలి. $1,000,000 transaction typing తప్పు కావచ్చు, నిజంగా పెద్ద customer కూడా కావచ్చు.

**Scaling, normalization:** Features అన్నిటినీ ఒకే స్థాయికి తేవడం. "age" 20 నుంచి 80, "income" 10,000 నుంచి 500,000. Distances లేదా gradients వాడే models కి (k-nearest neighbors, linear, logistic regression, neural networks) income పెద్ద number కాబట్టి అదే ముఖ్యం అనిపిస్తుంది. Scaling రెండిటినీ సమానం చేస్తుంది. (Random forests, gradient boosting లాంటి tree models ఒక్కో feature ని విడిగా చూస్తాయి, వాటికి మామూలుగా అక్కర్లేదు.) మూడు పద్ధతులు:

- **Standard scaling (z-score):** mean తీసేసి, standard deviation తో భాగించడం. Result కి mean 0, standard deviation 1. Data bell-curve లా ఉంటే బాగుంటుంది.
- **Min-max scaling:** minimum తీసేసి, range తో భాగించడం. Result [0, 1] మధ్య. హద్దు కావాలంటే ఇది.
- **Robust scaling:** median తీసేసి, interquartile range తో భాగించడం. ఒక్క పెద్ద value ఉన్నా మిగతావి పాడవ్వవు.

**Categorical encoding:** మాటలని numbers గా మార్చడం:

- **One-hot encoding:** ఒక్కో category కి ఒక column. "Color: red/green/blue" అంటే is_red, is_green, is_blue. కొన్ని categories కి బాగుంటుంది, వేలల్లో ఉంటే columns ఎక్కువైపోతాయి.
- **Label encoding:** ఒక్కో category కి ఒక number. వరుస ఉన్నవాటికి సరిపోతుంది (small/medium/large → 1/2/3). వరుస లేనివాటికి పెడితే, లేని వరుస ఉన్నట్టు model అనుకుంటుంది.
- **Target encoding:** category బదులు, దాని target సగటు పెట్టడం. చాలా categories ఉన్నప్పుడు శక్తివంతమైనది, కానీ leakage జరగొచ్చు. Training data నుంచి మాత్రమే లెక్కించండి.
- **Embedding encoding:** ఒక్కో category కి ఒక vector నేర్పడం. NLP, recommendations లో ఎక్కువగా వాడతారు.

**Pipeline frameworks:** scikit-learn Pipeline, Apache Beam, Spark MLlib ఈ steps అన్నిటినీ ఒకే object గా చేస్తాయి. Training data మీద fit చేసి, అన్ని చోట్లా అదే వాడతారు. Fit చేసిన pipeline ని model తో పాటే దాచుకుంటే, మార్పులు ఎప్పుడూ ఒకటే ఉంటాయి.

scikit-learn తో ఇలా ఉంటుంది:

```python
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression

numeric = ["amount", "account_age_days"]
categorical = ["country", "merchant_category"]

preprocess = ColumnTransformer([
    ("num", Pipeline([
        ("impute", SimpleImputer(strategy="median", add_indicator=True)),  # fill gaps + flag them
        ("scale", StandardScaler()),
    ]), numeric),
    ("cat", OneHotEncoder(handle_unknown="ignore"), categorical),  # unseen categories won't crash
])

model = Pipeline([("preprocess", preprocess), ("classifier", LogisticRegression())])

model.fit(X_train, y_train)          # medians, means and categories learned from TRAINING data only
predictions = model.predict(X_new)   # the SAME learned values are reused here
```

Preprocessing, model కలిపి ఒకే object. కాబట్టి రెండిటినీ కలిపే save చేసి, కలిపే deploy చేస్తారు. ఈ ఒక్క అలవాటు training-serving skew bugs చాలావరకు రాకుండా ఆపుతుంది.

---

## 5. Feature Engineering Fundamentals {#5-feature-engineering-fundamentals}

> **ఒక్క మాటలో:** Feature అంటే model కి ఇచ్చే ఒక input. మంచి features పనికొచ్చే విషయాన్ని నేరుగా చెప్తాయి, model దాన్ని తనే వెతుక్కోనక్కర్లేదు.

Feature engineering అంటే raw data నుంచి model కి పనికొచ్చే సమాచారం తయారుచేయడం. మంచి features ఉంటే సింపుల్ model కూడా, చెడ్డ features ఉన్న పెద్ద model ని ఓడిస్తుంది. మంచి కూరగాయలు ఉంటే మామూలు వంట కూడా రుచిగా ఉంటుంది కదా.

లక్ష్యం ఏంటంటే: దాగి ఉన్న విషయాన్ని **నేరుగా చెప్పడం**. "చివరిసారి కొని ఎన్ని రోజులైంది" ముఖ్యమని model ఎప్పటికో కనిపెట్టొచ్చు. దాన్ని మీరే లెక్కించి ఇస్తే, తక్కువ data తో, తొందరగా నేర్చుకుంటుంది.

**Temporal features:** Date, time ని అలాగే ఇస్తే model కి పెద్దగా అర్థం కాదు. దాని నుంచి తీసినవి బాగా పనిచేస్తాయి: వారంలో ఏ రోజు (0-6), ఏ గంట (0-23), వారాంతమా, చివరి event నుంచి ఎన్ని రోజులు, account తెరిచి ఎన్నాళ్లు, contract ముగియడానికి ఎన్ని రోజులు, పండుగ సీజనా.

**Aggregation features:** ఒక customer పాత అలవాట్లని ఒక్క number గా చెప్పడం: చివరి 7 రోజుల్లో ఎన్ని purchases, చివరి 30 రోజుల్లో సగటు order, చివరి 90 రోజుల్లో పొడవైన session. వీటిని "rolling window features" అంటారు. మనుషుల అలవాట్లని ఊహించడానికి ఇవి చాలా బలమైనవి. పెద్ద data మీద వీటిని తేలిగ్గా రాస్తే చాలా slow అవుతుంది, జాగ్రత్తగా రాయాలి.

**Interaction features:** రెండు features ని కలపడం. "price" × "quantity" = revenue. "Open చేసిన emails" ÷ "పంపిన emails" = open rate. ఏవి కలిపితే అర్థం వస్తుందో మీకు ఆ రంగం గురించి తెలిసి ఉండాలి.

**Text features:** Text ని నేరుగా ఇవ్వలేం. సింపుల్ గా: ఎన్ని పదాలు, ఒక పదం ఉందా, ఎంత పొడవు. ఇంకా బాగా: TF-IDF vectors (ముఖ్యమైన పదాలకి ఎక్కువ బరువు), లేదా language model ఇచ్చే embeddings (అర్థాన్ని పట్టుకుంటాయి).

**Feature crosses:** రెండు categories ని కలిపి కొత్తది చేయడం. "City × Category" అంటే "New York లో coffee shop". విడివిడిగా చెప్పలేనిది, కలిపితే చెప్తుంది.

**Target leakage:** Feature engineering లో అతి పెద్ద తప్పు. Predict చేసే సమయానికి **తెలియని** సమాచారం వాడటం. Transaction fraud ఆ కాదా అని చెప్పడానికి, "వచ్చే 24 గంటల్లో దీన్ని వెనక్కి తీసుకున్నారా?" అనే feature పెడితే, అది భవిష్యత్తు సమాచారం. Training లో 100% వస్తుంది, production లో ఘోరంగా fail అవుతుంది. ప్రతి feature కి అడగండి: "ఆ క్షణంలో ఇది నాకు నిజంగా తెలుసా?"

**Feature selection:** పనికొచ్చేవే ఉంచి మిగతావి తీసేయడం. మూడు దారులు: ఒకేలా ఉన్నవాటిలో ఒకటి తీసేయడం (correlation), model కి ఏవి ముఖ్యమో చూసి మిగతావి తీసేయడం (importance), లేదా L1 regularization తో పనికిరాని వాటి weights ని సున్నా చేయడం.

**Feature stores:** Company లో చాలా models ఉంటే, "చివరి 30 రోజుల purchases" ని ప్రతి team విడిగా లెక్కించడం దండగ. Feature store ఒక్కసారి లెక్కించి అందరికీ ఇస్తుంది. అందరికీ ఒకటే number, training లో, real-time లో ఒకే logic, కాబట్టి training-serving skew కూడా తగ్గుతుంది. అందరికీ ఒకే central kitchen ఉన్నట్టు.

---

## 6. Training & Validation Strategies {#6-training--validation-strategies}

> **ఒక్క మాటలో:** Data ని మూడు భాగాలు చేయండి. Training set తో model నేర్చుకుంటుంది, validation set తో మీరు ఎంచుకుంటారు, test set ని చివర్లో ఒక్కసారే తెరుస్తారు.

Model నేర్చుకునేది ఇక్కడే, నిజంగా నేర్చుకుందో లేదో తెలిసేది కూడా ఇక్కడే. Data ని ఎలా విడదీస్తారన్నదే మీ మార్కులు నిజాయితీగా ఉన్నాయో లేదో చెప్తుంది.

**Train/validation/test splitting:** Data ని మూడు భాగాలు చేస్తాం, ఒక్కోదానికి ఒక్కో పని.

**Training set:** model నేర్చుకునే data.

**Validation set:** నిర్ణయాలు తీసుకోవడానికి: ఏ model, ఏ settings, ఎప్పుడు ఆపాలి. దీన్ని చూసి మనం నిర్ణయాలు తీసుకుంటాం కాబట్టి, ఇది కూడా model ని కొంచెం ప్రభావితం చేస్తుంది. ఒకే validation set మీద చాలాసార్లు tune చేస్తే, దానికే overfit అయిపోతాం.

**Test set:** అన్నీ అయిపోయేదాకా ముట్టుకోకూడదు. చివర్లో **ఒక్కసారే** వాడి, ఆ number నే అందరికీ చెప్పాలి. మళ్లీ మళ్లీ వాడి నిర్ణయాలు మారిస్తే, అది ఇంకో validation set అయిపోతుంది, మీ మార్కులు నిజం కంటే ఎక్కువ కనిపిస్తాయి.

మామూలుగా: training 70-80%, validation 10-15%, test 10-15%. Data లక్షల్లో ఉంటే validation కి 1% కూడా చాలు.

సులువుగా గుర్తుపెట్టుకోండి: training set అంటే **textbook**, validation set అంటే **practice exams**, test set అంటే **final exam**. Final paper ముందే చూసేస్తే, మార్కులు మీరు ఎంత నేర్చుకున్నారో చెప్పవు.

```python
from sklearn.model_selection import train_test_split

# First split off the test set (15%), then split the rest into train and validation
X_temp, X_test, y_temp, y_test = train_test_split(
    X, y, test_size=0.15, stratify=y, random_state=42)
X_train, X_val, y_train, y_val = train_test_split(
    X_temp, y_temp, test_size=0.15, stratify=y_temp, random_state=42)
```

(`stratify=y` ప్రతి భాగంలో fraud శాతం ఒకేలా ఉంచుతుంది. కింద వివరంగా ఉంది.)

**Cross-validation:** ఒక్కసారి విడదీస్తే అదృష్టం మీద ఆధారపడొచ్చు. K-fold లో training data ని K ముక్కలు చేసి, K సార్లు train చేస్తాం, ప్రతిసారీ వేరే ముక్క మీద check చేసి, సగటు తీస్తాం. అప్పుడు result నిలకడగా ఉంటుంది.

Time ఉన్న data కి random split పనికిరాదు, భవిష్యత్తు చూసి గతం చెప్పినట్టు అవుతుంది. **Time-series cross-validation** (walk-forward) ఎప్పుడూ గతం చూసి భవిష్యత్తు చెప్తుంది. వచ్చే నెల ఎవరు వెళ్లిపోతారో చెప్పాలంటే, validation నెలలు training నెలల **తర్వాత** ఉండాలి.

**Stratified splitting:** ప్రతి భాగంలో classes శాతం ఒకేలా ఉంచడం. 1% మాత్రమే fraud ఉంటే, random గా విడదీస్తే ఒక భాగంలో fraud అసలు లేకపోవచ్చు. Stratified తో ప్రతి భాగంలో దాదాపు 1% ఉంటుంది.

**Hyperparameter tuning:** Model data నుంచి నేర్చుకోని settings ని మనం వెతకడం: learning rate, regularization ఎంత, tree ఎంత లోతు, ఎన్ని layers. మూడు దారులు:

- **Grid search:** ఇచ్చిన ప్రతి combination try చేయడం. నమ్మకమైనది, కానీ settings పెరిగేకొద్దీ విపరీతంగా ఎక్కువైపోతుంది.
- **Random search:** random గా కొన్ని try చేయడం. వింతగా, ఇదే చాలాసార్లు మంచిది. 5 settings లో 2 మాత్రమే నిజంగా ముఖ్యమైతే, grid search పనికిరాని combinations మీద టైమ్ పోగొడుతుంది. Random ముఖ్యమైనవాటిలో ఎక్కువ values చూస్తుంది.
- **Bayesian optimization:** ముందు results చూసి, తర్వాత ఏది try చేయాలో తెలివిగా ఎంచుకోవడం. Training చాలా ఖరీదైనప్పుడు బాగుంటుంది.

**Early stopping:** Validation loss పెరగడం మొదలైతే training ఆపేయడం, training loss ఇంకా తగ్గుతున్నా సరే. అట్టు మాడకముందే దించేసినట్టు. చివరి epoch ని కాదు, validation లో best వచ్చిన epoch ని save చేసుకోండి.

---

## 7. Model Evaluation Metrics {#7-model-evaluation-metrics}

> **ఒక్క మాటలో:** తప్పు జరిగితే ఎంత నష్టమో దానికి సరిపోయే metric ఎంచుకోండి. Accuracy ఒక్కటే మోసం చేయొచ్చు, ముఖ్యంగా ఒక class చాలా అరుదుగా ఉన్నప్పుడు.

ఏ metric ఎంచుకుంటారన్నది ML లో చాలా పెద్ద నిర్ణయం. తప్పు metric ఎంచుకుంటే, model కాగితం మీద గొప్పగా, production లో ఘోరంగా ఉంటుంది.

**Classification metrics** (ఏ category అని చెప్పే models కి).

**Accuracy:** ఎన్ని సరిగ్గా చెప్పింది. ఒకటి చాలా తక్కువ ఉన్నప్పుడు మోసం చేస్తుంది. 1% మాత్రమే fraud ఉంటే, "fraud ఏమీ లేదు" అని ఎప్పుడూ చెప్పినా 99% వస్తుంది. ఆ 99% కి అర్థమే లేదు.

**Precision:** Model "fraud" అన్నవాటిలో నిజంగా ఎన్ని fraud? తక్కువ ఉంటే, తప్పుడు alarms ఎక్కువ.

**Recall:** నిజమైన fraud లో ఎన్ని పట్టుకుంది? తక్కువ ఉంటే, చాలా fraud తప్పించుకుపోతోంది.

Numbers తో చూద్దాం. 1,000 transactions, అందులో 20 నిజంగా fraud. Model 25 ని fraud అంది, వాటిలో 15 సరైనవి:

| | Model fraud అంది | Model OK అంది |
|---|---|---|
| **నిజంగా fraud (20)** | 15 ✅ true positives | 5 ❌ false negatives (తప్పించుకున్నవి) |
| **నిజంగా OK (980)** | 10 ❌ false positives (తప్పుడు alarms) | 970 ✅ true negatives |

- **Precision** = 15 / 25 = **60%** (25 alarms లో 60% నిజమైనవి)
- **Recall** = 15 / 20 = **75%** (మొత్తం fraud లో 75% పట్టుకున్నాం)
- **Accuracy** = (15 + 970) / 1,000 = **98.5%**. వినడానికి గొప్పగా ఉంది, కానీ తప్పించుకున్న 5 frauds ని దాచేస్తోంది. ఏదీ పట్టుకోని model కి కూడా 98% వస్తుంది!

ఒకటి పెంచితే ఇంకోటి మామూలుగా తగ్గుతుంది. అన్నిటినీ "fraud" అంటే recall 100%, కానీ precision ఘోరం. చాలా నమ్మకం ఉన్నప్పుడే "fraud" అంటే precision బాగుంటుంది, కానీ చాలావి తప్పించుకుంటాయి. చేపల వల లాంటిది: వల కళ్లు చిన్నవైతే అన్నీ పడతాయి చెత్తతో సహా, పెద్దవైతే కొన్ని చేపలు తప్పించుకుంటాయి.

**F1 score:** Precision, recall ని కలిపి ఒక్క number (harmonic mean). ఒకటి మరీ తక్కువ ఉంటే F1 కూడా తగ్గుతుంది. Accuracy కంటే మంచిది, కానీ రెండిటినీ ఒకటి చేస్తుంది కాబట్టి, వివరాలు దాగిపోవచ్చు.

**AUC-ROC:** నిజమైన fraud ని, మామూలువాటి కంటే పైన పెడుతుందా అని అన్ని thresholds మీద చూడటం. 1.0 అంటే perfect, 0.5 అంటే బొమ్మ బొరుసు. Fraud మరీ తక్కువ ఉన్నప్పుడు **AUC-PR** ఇంకా మంచిది, ఎందుకంటే అది ఆ చిన్న గుంపు మీదే దృష్టి పెడుతుంది.

**Regression metrics** (number చెప్పే models కి).

- **MAE** (Mean Absolute Error): సగటున ఎంత తప్పింది. మీ target units లోనే ఉంటుంది, అర్థం చేసుకోవడం సులువు. మరీ పెద్ద తప్పులకి అంతగా కదలదు.
- **MSE** (Mean Squared Error): తప్పుల square సగటు. పెద్ద తప్పులకి చాలా పెద్ద శిక్ష.
- **RMSE:** MSE కి square root. మళ్లీ మామూలు units లోకి వస్తుంది. Regression లో ఎక్కువగా చెప్పేది ఇదే.
- **R²:** target లో ఉన్న మార్పుల్లో model ఎంత వివరించగలిగింది. R² = 1 అంటే perfect. R² = 0 అంటే ఎప్పుడూ సగటు చెప్పినట్టే. సగటు కంటే చెడ్డగా ఉంటే minus కూడా వస్తుంది.

**ప్రత్యేకమైన పనులకి metrics.**

- Ranking (recommendations, search): **NDCG** సరైనవి పైన ఉన్నాయా చూస్తుంది. **MRR** మొదటి సరైనది ఎక్కడ ఉందో చూస్తుంది. **Precision@K** మొదటి K లో ఎన్ని సరైనవో చూస్తుంది.
- NLP: translation కి BLEU, summarization కి ROUGE, language models కి perplexity.
- Images లో వస్తువులు పట్టుకోవడానికి: **mAP**, ఏంటో సరిగ్గా చెప్పిందా, ఎక్కడ ఉందో సరిగ్గా చూపించిందా రెండూ కొలుస్తుంది.

**Business metrics, ML metrics:** మనం కొలిచేది ఒకటి, మనకి కావాల్సింది ఇంకోటి. ఈ తేడాలోనే models fail అవుతాయి. NDCG బాగున్న recommendation model, ఎక్కువగా return అయ్యే వస్తువులు చూపిస్తే revenue పెరగదు. ML metric పెరిగితే business నిజంగా బాగుపడుతోందా అని ఎప్పుడూ check చేయండి.

**Offline, online evaluation:** Deploy కి ముందు పాత data మీద కొలిచేది **offline**. Deploy అయ్యాక నిజమైన users మీద కొలిచేది **online**, A/B tests లేదా canary తో (రెండూ Week 5 లో Advanced Deployment Strategies లో ఉన్నాయి). Net practice లో బాగా ఆడినవాళ్లు match లో కూడా ఆడతారని గ్యారంటీ లేదు. Data మారిపోవడం, slow అవ్వడం, feedback loops లాంటి కారణాలు ఉంటాయి. అందరికీ ఇచ్చే ముందు online లో తప్పకుండా చూడండి.

---

## 8. Overfitting & Underfitting Concepts {#8-overfitting--underfitting-concepts}

> **ఒక్క మాటలో:** Overfitting అంటే జవాబులు బట్టీ కొట్టడం. Underfitting అంటే సరిపడా నేర్చుకోకపోవడం. మనకి మధ్యది కావాలి: విషయం అర్థం చేసుకున్న model.

కొత్త data మీద model fail అవ్వడానికి రెండు దారులు ఉన్నాయి: overfitting, underfitting. Production లో నిజంగా పనిచేసే models కి ఇవి అర్థమవ్వాలి.

**అసలు సమస్య:** Model కొంచెం data చూసి నేర్చుకుంటుంది, కానీ production లో ఇంతవరకు చూడని data ఎంతైనా రావచ్చు. Training data మీద మార్కులు మనకి ముఖ్యం కాదు, అది practice మాత్రమే. దాన్ని బట్టీ పట్టి కొత్తదాని మీద fail అయ్యే model వల్ల ఏ ఉపయోగమూ లేదు.

**Underfitting:** Model మరీ సింపుల్, అసలు విషయమే పట్టుకోలేదు. Book తెరవకుండా exam కి వెళ్లిన student లాగా, practice లో fail, final లో fail.

గుర్తులు: training accuracy తక్కువ, validation accuracy కూడా తక్కువ, loss ఎక్కువ దగ్గరే ఆగిపోతుంది.

కారణాలు: మరీ సింపుల్ model, మరీ ఎక్కువ regularization, తొందరగా ఆపేయడం, సరిపడా features లేకపోవడం.

ఏం చేయాలి: పెద్ద model, తక్కువ regularization, ఎక్కువ epochs, మంచి features.

**Overfitting:** Model మరీ complicated, అసలు విషయం బదులు training data లో ఉన్న చిన్న చిన్న శబ్దాన్ని (noise) కూడా నేర్చుకుంది. బట్టీ పట్టిన student: పాత paper లో 100, కొత్త paper లో fail.

గుర్తులు: training accuracy చాలా ఎక్కువ, validation చాలా తక్కువ, training జరిగేకొద్దీ రెండిటి మధ్య దూరం పెరుగుతుంది.

కారణాలు: తక్కువ data కి మరీ పెద్ద model, తక్కువ regularization, validation loss పెరుగుతున్నా ఆపకపోవడం.

ఏం చేయాలి: చిన్న model, ఎక్కువ regularization (L1/L2, dropout, batch normalization), ఎక్కువ data, data augmentation (ఉన్న data ని కొంచెం మార్చి పెంచడం), ముందే ఆపేయడం.

**Bias-variance tradeoff:** Model తప్పులో మూడు భాగాలు ఉంటాయి. **Bias** అంటే సగటున ఎంత తప్పు (underfitting లో ఎక్కువ). **Variance** అంటే training data మారితే జవాబు ఎంత మారుతుంది (overfitting లో ఎక్కువ). మూడోది ఎవరూ తీసేయలేని సహజమైన randomness. Dart ఆటలో: bias అంటే అన్నీ ఒకేచోట పడతాయి కానీ మధ్యలో కాదు. Variance అంటే అన్నీ చెల్లాచెదురుగా పడతాయి.

సింపుల్ models కి bias ఎక్కువ, variance తక్కువ. పెద్ద models కి bias తక్కువ, variance ఎక్కువ. రెండిటి మధ్య సరైన చోటు వెతకాలి.

**Regularization techniques** (overfitting ఆపే tools):

- **L2 (Ridge):** weights square ని బట్టి శిక్ష. అన్నిటినీ సున్నా వైపు నెడుతుంది, కానీ సరిగ్గా సున్నా చేయదు. ఏ ఒక్క feature ఆధిపత్యం చేయకుండా ఆపుతుంది.
- **L1 (Lasso):** weights సైజుని బట్టి శిక్ష. చాలా weights ని సరిగ్గా సున్నా చేస్తుంది, అంటే పనికిరాని features ని తనే తీసేస్తుంది.
- **Dropout:** neural networks కి. Training లో కొన్ని neurons ని random గా ఆపేయడం. అప్పుడు ఏ ఒక్కదాని మీదా ఆధారపడదు. Predict చేసేటప్పుడు dropout ఆపేస్తారు, అన్నీ పనిచేస్తాయి. (PyTorch లాంటివి training లోనే లెక్క సరిచేస్తాయి, కాబట్టి తర్వాత ఏమీ మార్చక్కర్లేదు.)
- **Batch normalization:** ప్రతి layer లో values ని సర్దడం. Training నిలకడగా ఉంటుంది, learning rate పెంచొచ్చు, కొంచెం regularization లా కూడా పనిచేస్తుంది.

ఏ సమస్య ఉందో తొందరగా తెలుసుకోండి:

| Training score | Validation score | సమస్య | ముందు ఇది try చేయండి |
|---|---|---|---|
| తక్కువ | తక్కువ | Underfitting | ఇంకా శక్తి ఉన్న model లేదా మంచి features |
| ఎక్కువ | చాలా తక్కువ | Overfitting | ఎక్కువ data, ఎక్కువ regularization, సింపుల్ model |
| ఎక్కువ | Training కి దగ్గర | బాగుంది | Test set చూసి, production కి పంపండి |

**Learning curves:** Data పెరిగేకొద్దీ training, validation మార్కులు ఎలా మారుతున్నాయో గీసిన graph. రెండూ మంచి చోట కలిస్తే బాగుంది. Training ఎక్కువ, validation తక్కువ, data పెంచినా కలవకపోతే overfitting. రెండూ తక్కువ దగ్గర కలిస్తే underfitting, ఇంకా పెద్ద model లేదా మంచి features కావాలి.

---

## 9. Experiment Tracking Concepts {#9-experiment-tracking-concepts}

> **ఒక్క మాటలో:** ప్రతి experiment ని automatic గా రాసుకోండి: settings, data version, result. పదో run తర్వాత మీ బుర్రకి గుర్తుండదు.

ML లో గుండె లాంటిది experimentation. వేరు వేరు models, settings, features, preprocessing try చేస్తారు. తర్వాత వాటిని పోల్చాలి, మంచిదాన్ని మళ్లీ చేయగలగాలి, ఏది మారితే result మారిందో తెలియాలి.

రాసుకోకపోతే అంతా గందరగోళం. 50 experiments తర్వాత, దేనికి ఏ settings, ఏ data వాడారో గుర్తుండదు. Best result మళ్లీ రాదు. పొరపాటున ఆ notebook delete చేసేస్తారు. ఆరు నెలల తర్వాత ఎవరైనా "ఇలా ఎందుకు చేశారు?" అంటే జవాబు ఉండదు.

Experiment tracking అంటే ప్రతి run గురించి అన్నీ పద్ధతిగా రాయడం. అప్పుడు మళ్లీ చేయొచ్చు, పోల్చొచ్చు, వెతకొచ్చు.

**ప్రతి run కి ఏం రాయాలి?**

- **Code version:** ఏ repository, ఏ commit? కనీసం Git commit SHA ఉండాలి.
- **Data version:** ఏ dataset, ఏ version, ఎలా విడదీశారు? అదే code, వేరే data అయితే వేరే result.
- **Environment:** Python version, library versions, hardware (CPU/GPU, ఏ GPU). GPU మారినా result కొంచెం మారొచ్చు.
- **Hyperparameters:** learning rate, batch size, layers, regularization, loss function, optimizer. మీకు ముఖ్యం అనిపించినవే కాదు, **అన్నీ** రాయండి.
- **Metrics:** చివరి number మాత్రమే కాదు, ప్రతి epoch కి. అప్పుడే training ఎలా జరిగిందో graph లో కనిపిస్తుంది.
- **Artifacts:** model files, preprocessing pipelines, config files. ఆ result ఇచ్చిన అసలు file తిరిగి దొరకాలి.
- **System metrics:** GPU వాడకం, memory, ఎంత టైమ్ పట్టింది. ఖర్చు ఎంతో, ఎక్కడ తగ్గించొచ్చో తెలుస్తుంది.

**Experiments ని సర్దడం:** పైన ఒక **experiment** (ఒక సమస్య లేదా ఒక model రకం). దాని లోపల చాలా **runs** (ఒక్కో settings తో ఒక్కో training). Folder, దాని లోపల files లాగా. అప్పుడు ఒక experiment లో అన్ని runs ని పోల్చి మంచిది ఎంచుకోవచ్చు.

**బొమ్మల్లో చూడటం:** 50 runs ని numbers table లో పోల్చడం విసుగు. మంచి tools graphs చూపిస్తాయి, ఏ setting ఎలా పనిచేసిందో పోల్చనిస్తాయి, ఏ metric తో అయినా sort, filter చేయనిస్తాయి.

**ఎందుకు చేశామో కూడా రాయండి:** Numbers కి కథ ఉండదు. ఈ దారి ఎందుకు try చేశారు? ఏం ఊహించారు? ఏం నేర్చుకున్నారు? తర్వాత ఏంటి? Notes లేదా tags లో రాయండి. ఆరు నెలల తర్వాత మీకే ఇది బంగారంలా పనికొస్తుంది.

---

## 10. Reproducibility in ML {#10-reproducibility-in-ml}

> **ఒక్క మాటలో:** అదే code + అదే data + అవే settings + అదే environment = అదే result రావాలి. నాలుగూ save చేయండి.

**Reproducibility** అంటే అవే పరిస్థితుల్లో మళ్లీ చేస్తే, అదే result రావడం. మామూలు software లో ఇది సహజం. ML లో మనం కష్టపడి తెచ్చుకోవాలి, ఎందుకంటే randomness చాలా చోట్ల ఉంటుంది.

ఎందుకు ముఖ్యం? మంచి result వచ్చింది, దాన్ని ఇంకా బాగుచేయాలి. మళ్లీ అదే రాకపోతే, తర్వాత వచ్చిన మార్పు నిజమైన improvement ఆ, అదృష్టమా తెలియదు.

**Result ఎందుకు మారుతుంది?**

**Random seeds:** Weights మొదట్లో random, data కలపడం random, dropout random. Seed fix చేయకపోతే ప్రతిసారీ వేరే result. Python, NumPy, PyTorch/TensorFlow, CUDA, అన్నిటికీ seeds పెట్టి, వాటిని రాసుకోండి.

```python
import random
import numpy as np
import torch

def set_seeds(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False
```

**Hardware:** GPU లో చాలా లెక్కలు ఒకేసారి జరుగుతాయి, వరుస మారితే చివరి అంకెల్లో చిన్న తేడా వస్తుంది. `torch.backends.cudnn.deterministic = True` పెడితే ఆ తేడా తగ్గుతుంది, కానీ కొంచెం slow అవ్వొచ్చు.

**Library versions:** అదే code, అదే seed అయినా, PyTorch 2.0.0 లో ఒక result, 2.1.0 లో ఇంకోటి రావచ్చు. అన్ని versions fix చేయండి.

**Data:** Data మారుతూ ఉండే database నుంచి చదివితే, రెండు runs వేరు వేరు data చూస్తాయి. Data versioning దీనికి పరిష్కారం.

**Distributed training:** చాలా GPUs, machines మీద train చేస్తే, gradients ఏ వరుసలో కలిశాయో దాన్ని బట్టి result కొంచెం మారొచ్చు.

**ఎంత దాకా ఒకేలా ఉండాలి?** GPU training లో ప్రతి అంకె ఒకటే రావాలంటే చాలా కష్టం. **దాదాపు ఒకటే** వస్తే చాలు: అదే నిర్ణయం తీసుకునేంత దగ్గరగా. ముఖ్యమైన production models కి, మళ్లీ train చేస్తే దాదాపు అదే performance వచ్చేంత సమాచారం రాసి ఉంచండి.

**Containers తో:** Week 1 లో చూసినట్టు, Docker container లో OS, system libraries, Python, అన్ని packages ఉంటాయి. requirements.txt ఒక్కటే ఇవ్వడం కంటే Docker image ఇవ్వడం చాలా నమ్మకం. Recipe ఇవ్వడం కంటే వంటగది మొత్తం ఇచ్చినట్టు.

**Data pipelines కూడా:** Data ని విడదీసే ముందు sort చేస్తే, sort ప్రతిసారీ ఒకే వరుస ఇవ్వాలి. Random sampling వాడితే seed పెట్టండి. Fit చేసిన scalers, encoders ని model తో పాటే దాచండి, predict చేసేటప్పుడు సరిగ్గా అవే వాడతారు.

---

## 11. Model Artifact Management {#11-model-artifact-management}

> **ఒక్క మాటలో:** Model file ఒక్కటే కాదు, prediction ఇవ్వడానికి కావాల్సినవన్నీ save చేయండి, అన్నీ ఒకేచోట పద్ధతిగా.

**Model artifact** అంటే predict చేయడానికి కావాల్సిన అన్నీ: weights, preprocessing pipeline, config files, metadata.

ఒక్కరే పని చేసేటప్పుడు shared folder లో పెట్టుకుంటే చాలు. Team అయ్యాక ప్రశ్నలు మొదలవుతాయి: ఎవరు పెట్టారు? Production లో ఏది ఉంది? దీన్ని మళ్లీ train చేయగలమా? దీని preprocessing ఎక్కడ? "final_model_v2_NEW_final.pkl" లాంటి files మీరు చూసే ఉంటారు కదా.

**పూర్తి artifact లో ఏం ఉండాలి?** Weights ఒక్కటే చాలదు:

- **Model architecture:** model ఆకారం చెప్పే code లేదా config. అది లేకపోతే weights కి అర్థం లేదు.
- **Trained weights:** నేర్చుకున్న numbers.
- **Preprocessing pipeline:** fit చేసిన scalers, encoders. Training data నుంచి తీసిన numbers model తో పాటే వెళ్లాలి.
- **Feature definition:** ఏ features, ఏ వరుసలో, ఏ types.
- **Config, metadata:** ఏ version, ఎలాంటి input రావాలి, ఎంత performance, ఏ SLO.

**ఏ format లో save చేయాలి?**

**Framework సొంత formats** (PyTorch `.pt`/`.pth`, TensorFlow SavedModel): అదే framework లో సులువు, వేరే దాంట్లో పనిచేయవు.

**ONNX:** ఏ framework కి అయినా పనిచేసే format. PyTorch లో train చేసి, ONNX గా మార్చి, PyTorch లేకుండానే ఎక్కడైనా నడపొచ్చు. ఏ phone కి అయినా పనిచేసే USB-C charger లాంటిది.

**PMML, PFA:** linear models, decision trees లాంటి పాత models కి XML/JSON formats. పెద్ద companies tools వీటిని support చేస్తాయి.

**Pickle** (దాని మీద కట్టిన `joblib` కూడా): scikit-learn models ని ఎక్కువమంది ఇలాగే save చేస్తారు. సులువు, కానీ రెండు risks: **pickle file తెరిస్తే అందులో ఉన్న ఏ code అయినా run అవ్వొచ్చు**, library version మారితే పనిచేయకపోవచ్చు. `.pkl` files అన్ని చోట్లా కనిపిస్తాయి (ఈ page లో కూడా). కాబట్టి రెండు rules: నమ్మే చోటు నుంచి వచ్చినవే తెరవండి, library versions పక్కనే రాసి ఉంచండి. అందరితో పంచుకునే models కి ONNX, లేదా scikit-learn కి `skops` వాడండి. తర్వాత page లో ఈ formats లోతుగా ఉన్నాయి.

**ఎక్కడ దాచాలి?**

**Object storage** (S3, GCS, Azure Blob): చవక, పోదు, ఎంత పెద్దదైనా పడుతుంది. ఒక్కోదానికి ఒక address (URI), versions కూడా ఉంటాయి.

**Model registry** (MLflow Model Registry, SageMaker Model Registry, Vertex AI Model Registry): storage మీద models కి కావాల్సినవి కలుపుతుంది: "champion", "production" లాంటి labels, ఏ experiment నుంచి వచ్చిందో link, ముందుకు పంపే ముందు approval, ఎక్కడ deploy అయిందో.

**Artifact lineage:** దీని వంశవృక్షం. ఏ run దీన్ని చేసింది, ఏ data, ఏ commit, ఎవరు production కి పంపారు, ఎంత performance. నెలల తర్వాత "production లో ఈ జవాబు ఎందుకు వస్తోంది?" అని అడిగితే, జవాబు ఇచ్చేది ఇదే.

---

## 12. ML Metadata Management {#12-ml-metadata-management}

> **ఒక్క మాటలో:** Metadata అంటే డబ్బా మీద label: లోపల ఏముంది, ఎవరు చేశారు, ఎప్పుడు, దేనితో.

**Metadata** అంటే data గురించి సమాచారం. Library లో book కాదు, book గురించి card: పేరు, రచయిత, ఏ rack. దీనివల్లే ML system లో వెతకొచ్చు, ఆధారాలు చూపించొచ్చు.

ఇది తొందరగా పెద్దదవుతుంది. ఒక team రోజుకి 10 experiments చేస్తే, సంవత్సరంలో 3,650 runs. ఒక్కోదానికి datasets, settings, metrics, models, deployments. సర్దకపోతే ఇదంతా గుట్ట.

**రకాలు:**

- **Dataset metadata:** columns, types, statistics (mean, standard deviation), ఎక్కడి నుంచి వచ్చింది, ఏ మార్పులు జరిగాయి, ఎన్ని values లేవు, version, size, dates.
- **Experiment metadata:** hyperparameters, ఎంత టైమ్, ఎంత GPU, seeds, code version, data version, environment.
- **Model metadata:** architecture, ఎన్ని parameters, metrics, ఏ data తో, feature importance, size, ఎంత fast, అందరికీ న్యాయంగా ఉందా.
- **Pipeline metadata:** ఏ steps, ఏ వరుసలో, ఏ settings తో, మధ్యలో ఏం వచ్చింది.
- **Deployment metadata:** ఏ version, ఎక్కడ, ఎప్పుడు, ఎవరు, ఎంత traffic, ఎలా పనిచేసింది, ఎప్పుడు తీసేశారు.

**ఎందుకు కష్టం?** ఒక్కోటి ఒక్కో tool లో ఉంటుంది. Experiments MLflow లో, data versions DVC లో, infrastructure Terraform లో, deployments CI/CD లో. వీటిని కలిపే ఒక common ID ఉండదు.

MLflow run #847, registry లో "fraud-model-v3.2" అయింది, దాన్ని CI/CD run #1234 deploy చేసింది, "production" namespace లో జనవరి నుంచి మార్చి దాకా నడిచింది. ఈ links ముందే రాసి లేకపోతే, ఈ కథ తెలుసుకోవడానికి detective పని చేయాలి.

**Standards:** **ML Metadata (MLMD)** అనేది Google open-source library. ఇందులో నాలుగు మాటలు: Artifact (version ఉన్న వస్తువు), Execution (ఒక step run అవ్వడం), Context (ఒక గుంపు, ఉదా. experiment), Events (ఏ step ఏది చదివింది, ఏది తయారుచేసింది). Kubeflow Pipelines లోపల ఇదే వాడుతుంది.

**పెద్ద system లేకపోయినా ఇవి చేయొచ్చు:**

- **అన్నిటికీ ఒకే IDs పెట్టండి.** Model file పేరులో experiment ID, deployment record లో model version.
- **ఒకేచోట రాయండి.** Model పేరు, version, experiment ID, data version, metrics, deployment status ఉన్న ఒక సింపుల్ database table కూడా, files, emails, chats లో చెల్లాచెదురుగా ఉండటం కంటే వంద రెట్లు మేలు.
- **Metadata support ఉన్న registry వాడండి.** MLflow, Weights & Biases, SageMaker Model Registry అన్నిటిలో మీకు కావాల్సిన metadata పెట్టొచ్చు.

---

## 13. MLflow Tracking & Registry {#13-mlflow-tracking--registry}

> **ఒక్క మాటలో:** MLflow అంటే తనే రాసుకునే lab notebook. **Tracking** experiments ని రాస్తుంది. ఏ model version official ఓ **Registry** రాస్తుంది.

ML experiments track చేయడానికి ఎక్కువమంది వాడే open-source tool **MLflow**. ఇందులో విడివిడిగా వాడగలిగే భాగాలు ఉన్నాయి: Tracking (experiments), Models (ఒకే model format), Model Registry (models జీవితం), Projects (ML code packaging). కొత్త version (MLflow 3) LLM apps కి tracing, evaluation కూడా ఇస్తుంది, Week 10 లో చూద్దాం. ఇక్కడ Tracking, Registry మీద దృష్టి పెడదాం, రోజూ వాడేవి ఇవే.

మీ machine లోనే try చేయొచ్చు: `pip install mlflow`, script run చేయండి, తర్వాత `mlflow ui` కొట్టి `http://localhost:5000` తెరవండి.

**MLflow Tracking:** Parameters, metrics, files ని log చేయడానికి API, చూడటానికి UI. ముఖ్యమైన పదం **run**: మీ ML code ఒకసారి నడవడం. మొదలైన, ముగిసిన సమయం, git commit తనే రాస్తుంది. మిగతావి మీరు చెప్తారు.

```python
import mlflow
import mlflow.sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, roc_auc_score
import pandas as pd

# Set the experiment - runs are organized by experiment
mlflow.set_experiment("fraud-detection-model")

with mlflow.start_run(run_name="rf-depth20-estimators200"):
    # Log hyperparameters
    params = {
        "n_estimators": 200,
        "max_depth": 20,
        "min_samples_split": 5,
        "random_state": 42
    }
    mlflow.log_params(params)
    
    # Train model
    model = RandomForestClassifier(**params)
    model.fit(X_train, y_train)
    
    # Log metrics (compare runs on the VALIDATION set; keep the test set for the very end)
    y_pred = model.predict(X_val)
    y_prob = model.predict_proba(X_val)[:, 1]
    
    mlflow.log_metric("val_accuracy", accuracy_score(y_val, y_pred))
    mlflow.log_metric("val_auc_roc", roc_auc_score(y_val, y_prob))
    mlflow.log_metric("training_samples", len(X_train))
    
    # For models that train in epochs (e.g. neural networks), log a metric
    # at each step to get a learning curve in the UI:
    # for epoch, val_loss in enumerate(validation_losses):
    #     mlflow.log_metric("val_loss", val_loss, step=epoch)
    
    # Log the model itself with its signature (the expected input/output schema)
    signature = mlflow.models.infer_signature(X_train, model.predict(X_train))
    model_info = mlflow.sklearn.log_model(
        model,
        name="model",               # older MLflow 2.x code uses artifact_path="model"
        signature=signature,
        input_example=X_train.iloc[:5]
    )
    
    # Log additional artifacts (files your script has already saved to disk)
    mlflow.log_artifact("feature_importance.png")
    mlflow.log_artifact("preprocessing_pipeline.pkl")
    mlflow.log_dict({"feature_names": list(X_train.columns)}, "features.json")
    
    # Set tags for organizing/filtering runs
    mlflow.set_tags({
        "model_type": "random_forest",
        "data_version": "v2024-01-15",
        "team": "ml-platform"
    })
    
    print(f"Run ID: {mlflow.active_run().info.run_id}")
```

MLflow UI లో (`mlflow ui` తో, లేదా మీ company server లో) అన్ని runs ఒక table లో కనిపిస్తాయి. AUC తో sort చేసి best run వెతకండి, మొదటి 5 runs settings పోల్చండి, learning curves చూడండి.

**Autologging:** Popular frameworks కి అన్నీ MLflow తనే log చేస్తుంది:

```python
mlflow.sklearn.autolog()  # Logs all sklearn params, metrics, and the model
mlflow.pytorch.autolog()  # Logs training metrics, model checkpoints
mlflow.tensorflow.autolog()  # Logs TensorFlow/Keras training history
```

పని తగ్గుతుంది, కానీ సరిగ్గా ఏం log అవ్వాలో మీ చేతిలో తక్కువ ఉంటుంది.

**MLflow Model Registry:** Production models ని చూసుకోవడానికి. ఒకే పేరుతో register చేసిన ప్రతిసారీ కొత్త **version number** వస్తుంది (1, 2, 3...). ఏ version ఏ పని చేస్తోందో చెప్పడానికి **aliases** పెడతారు: `champion` (production లో ఉన్నది), `challenger` (పరీక్షలో ఉన్నది). Alias ని sticky note అనుకోండి. `champion` note ని v3 నుంచి తీసి v4 మీద పెడితే promotion. వెనక్కి పెడితే rollback.

```python
from mlflow import MlflowClient

# Register the model logged above (model_info came from log_model)
result = mlflow.register_model(
    model_uri=model_info.model_uri,
    name="fraud-detection-model"
)

client = MlflowClient()

# Add a description and tags
client.update_model_version(
    name="fraud-detection-model",
    version=result.version,
    description="Trained with 6 months of data, improved recall on international transactions"
)
client.set_model_version_tag("fraud-detection-model", result.version, "validation_status", "pending")

# Mark it as the challenger while it's being evaluated
client.set_registered_model_alias("fraud-detection-model", "challenger", result.version)

# After validation passes, promote it: move the "champion" alias to this version
client.set_registered_model_alias("fraud-detection-model", "champion", result.version)

# Serving code always loads whatever version currently holds the "champion" alias
production_model = mlflow.pyfunc.load_model("models:/fraud-detection-model@champion")
```

> **Online లో కనిపించే పాత code:** MLflow 2.9 కి ముందు fixed **stages** (`None`, `Staging`, `Production`, `Archived`) ఉండేవి, `client.transition_model_version_stage(...)`, `models:/fraud-detection-model/Production` లాంటివి వాడేవాళ్లు. ఇప్పుడు వాటి బదులు aliases, tags వాడాలి. మీకు నచ్చిన పేరు పెట్టుకోవచ్చు.

**Company లో MLflow:** మూడు భాగాలు కావాలి: metadata కి database (PostgreSQL లేదా MySQL), files కి storage (S3, GCS, లేదా Azure Blob), UI చూపించి logs తీసుకునే tracking server. Server ని training జరిగే cloud లోనే పెట్టండి, files తొందరగా upload అవుతాయి.

---

## 14. DVC for Data Version Control {#14-dvc-for-data-version-control}

> **ఒక్క మాటలో:** Git code కి, DVC పెద్ద files కి. Git లో ఒక్కో dataset కి చిన్న "రసీదు" ఉంటుంది. ఆ రసీదు చూపిస్తే DVC అసలు file తెస్తుంది.

Git code కి గొప్పది, కానీ పెద్ద data files కి పనికిరాదు. 10GB dataset ని Git లో పెడితే, ప్రతి పని భరించలేనంత slow అవుతుంది.

**DVC (Data Version Control)** ఈ సమస్య తీరుస్తుంది. పెద్ద files Git బయట (S3, GCS, Azure Blob), వాటి గురించి చెప్పే చిన్న file Git లోపల. Cloakroom token లాంటిది: bag counter లో ఉంటుంది, మీ జేబులో చిన్న token. Token చూపిస్తే సరిగ్గా అదే bag తిరిగి వస్తుంది.

**ఎలా పనిచేస్తుంది?**

`dvc add` కొడితే DVC ఆ file కి hash తీస్తుంది, hash, size, పేరు ఉన్న చిన్న `.dvc` file చేస్తుంది, data copy ని మీ machine లో cache లో పెడుతుంది. తర్వాత `dvc push` ఆ copy ని remote storage కి పంపుతుంది. `.dvc` file మాత్రం Git లోకి.

```bash
# Initialize DVC in a Git repository
git init
dvc init
git commit -m "Initialize DVC"

# Configure remote storage
dvc remote add -d myremote s3://my-ml-data-bucket/project-name
git commit .dvc/config -m "Configure DVC remote"

# Add a dataset to DVC tracking
dvc add data/training_dataset.csv
# Creates data/training_dataset.csv.dvc and adds data/training_dataset.csv to data/.gitignore

# Commit the metadata file to Git
git add data/training_dataset.csv.dvc data/.gitignore
git commit -m "Add training dataset v1"

# Push the actual data to remote storage
dvc push
```

ఇప్పుడు ఎవరైనా repository clone చేస్తే `.dvc` files వస్తాయి. `dvc pull` కొడితే అసలు data వస్తుంది. పాత commit కి వెళ్లి `dvc pull` కొడితే, ఆ రోజు data ఎలా ఉందో అలాగే వస్తుంది.

**DVC pipelines:** Raw data నుంచి model దాకా steps ని కూడా DVC చూసుకుంటుంది. ప్రతి step కి inputs, outputs, command చెప్తారు:

```yaml
# dvc.yaml
stages:
  preprocess:
    cmd: python src/preprocess.py
    deps:
      - src/preprocess.py
      - data/raw/transactions.csv
    outs:
      - data/processed/features.csv
    params:
      - params.yaml:
        - preprocessing.min_date
        - preprocessing.max_date
  
  train:
    cmd: python src/train.py
    deps:
      - src/train.py
      - data/processed/features.csv
    outs:
      - models/fraud_model.pkl
    params:
      - params.yaml:
        - training.n_estimators
        - training.max_depth
        - training.random_state
    metrics:
      - metrics/eval.json:
          cache: false
```

`dvc repro` కొడితే steps వరుసగా నడుస్తాయి, inputs మారని step ని **వదిలేస్తుంది**. ఏదీ మారకపోతే వెంటనే అయిపోతుంది, మళ్లీ train చేయదు.

**DVC, MLflow కలిపి:** ఇవి పోటీ కాదు, జోడీ. DVC data, pipelines versions చూసుకుంటుంది. MLflow experiments, model registry చూసుకుంటుంది. రెండిటినీ కలపడానికి, data version ని (ఉదాహరణకి `.dvc` file ఉన్న Git commit) MLflow run కి tag గా పెట్టండి. అప్పుడు ఏ model అయినా ఏ data తో తయారైందో వెంటనే దొరుకుతుంది.

**Models కి కూడా DVC:** ఎక్కువ teams కి MLflow Registry ఏ ముఖ్యం. కానీ వేరే server వద్దు, అన్నీ Git తోనే కావాలి అనుకునే teams కి, DVC తో models versions కూడా సింపుల్ గా చూసుకోవచ్చు.

---

## 15. Model Versioning Strategies {#15-model-versioning-strategies}

> **ఒక్క మాటలో:** Train చేసిన ప్రతి model కి version number ఇవ్వండి, పాతవి ఉంచండి, ఏది live లో ఉందో ఎప్పుడూ తెలియాలి. అప్పుడే rollback చేయగలరు.

Model versions ని పద్ధతిగా ఉంచకపోతే: ఏది deploy అయిందో తెలియదు, వెనక్కి వెళ్లలేం, model ఎలా మారుతూ వచ్చిందో తెలియదు.

**ఒక version అంటే ఏంటి?** ఒక data, ఒక code, ఒక settings తో train అయిన ఒక model. "Fraud model" రెండు versions అంటే రెండు files మాత్రమే కాదు, వేరే training, వేరే data, వేరే ప్రవర్తన కావచ్చు.

**Semantic versioning** (MAJOR.MINOR.PATCH) models కి ఇలా:

- **MAJOR:** model వాడే పద్ధతే మారింది (input లేదా output schema మారింది, model పూర్తిగా వేరే). వాడేవాళ్లు తమ code మార్చాలి.
- **MINOR:** బాగుపడింది, పద్ధతి మారలేదు (కొత్త data తో train, అదే schema). వాడేవాళ్లు ఏమీ మార్చక్కర్లేదు.
- **PATCH:** చిన్న fix (preprocessing bug, చిన్న setting మార్పు).

అప్పుడు వాడేవాళ్లు "v2" అని పెట్టుకుంటే చిన్న improvements తనే వస్తాయి, పెద్ద మార్పులు వాళ్లు రెడీ అయ్యేదాకా రావు.

**Lifecycle labels:** ఒక version ఇప్పుడు ఏ దశలో ఉందో చెప్పేవి. MLflow లో aliases, tags తో చేస్తారు, వేరే registries లో stages అంటారు:

| Status | అర్థం | MLflow లో |
|---|---|---|
| **Experimental** | ఇప్పుడే register అయింది, ఇంకా check చేయలేదు | Alias లేదు |
| **Candidate / Staging** | Offline checks pass, staging లో చూస్తున్నాం | `@challenger` alias |
| **Production** | నిజమైన users కి ఒప్పుకున్నాం (A/B tests, canaries లో ఒకటి కంటే ఎక్కువ ఉండొచ్చు) | `@champion` alias |
| **Archived** | పాతది, rollback కోసం, history కోసం ఉంచాం | Tag `status=archived` |

**Champion-challenger pattern:** Champion ఎక్కువ traffic తీసుకుంటుంది. Challenger కి చిన్న భాగం (5-10%) ఇస్తారు. సరిపడా data వచ్చాక, నిజమైన లెక్కల్లో (clicks, conversion, business KPIs) challenger గెలిస్తే, అదే కొత్త champion. Boxing title లాగా, ring లో గెలిచి తీసుకోవాలి.

**Rollback versioning:** ప్రతి promotion ని వెనక్కి తీసుకోగలగాలి. పాత version ని వెంటనే తీసేయకండి, files, settings రెడీగా ఉంచండి. కొత్తది తేడా కొడితే traffic ని పాతదానికి తిప్పితే చాలు. Monitoring చూసి automatic గా ఇది జరగడం ఇంకా మంచిది (ఈ వారం CI/CD for Machine Learning page లో చూద్దాం).

**Compliance కోసం lineage:** Banks, hospitals లాంటి చోట్ల, సంవత్సరాల తర్వాత "ఈ loan ఎందుకు కాదన్నారు?" అని అడగొచ్చు. ఆ నిర్ణయం ఏ model version, ఏ data, ఏ preprocessing, ఏ code నుంచి వచ్చిందో చూపించగలగాలి. దీన్ని delete అయ్యే అవకాశం ఉన్న experiment logs లో కాకుండా, గట్టి చోట దాచండి.

**Shadow versioning:** Shadow model production పక్కనే నడుస్తుంది, అవే requests చూస్తుంది, కానీ దాని జవాబులు users కి వెళ్లవు (Week 5 Advanced Deployment Strategies లో ఉంది). Dubbing artist పక్కన కూర్చుని practice చేసినట్టు. దీని version, ఎప్పుడు మొదలైంది, ఎంత traffic చూసింది అనేవి కూడా registry లో రాయండి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **ML lifecycle** | ఒక చక్రం: frame → data → features → experiment → train → evaluate → deploy → monitor |
| **Problem framing** | Business లక్ష్యాన్ని స్పష్టమైన target, metric, baseline గా మార్చడం |
| **Data and data versioning** | ఏ data తో ఏ model train అయిందో సరిగ్గా తెలియడం |
| **Preprocessing** | Training data మీదే fit చేయండి, predict లో అవే వాడండి (pipelines) |
| **Feature engineering** | దాగి ఉన్నదాన్ని నేరుగా చెప్పండి, భవిష్యత్తు సమాచారం వాడకండి |
| **Training and validation** | Train / validation / test. Time ఉంటే time ని బట్టి విడదీయండి |
| **Evaluation metrics** | Precision, recall, AUC, RMSE, ఎప్పుడూ business కి కలపండి |
| **Over/underfitting** | Training, validation మార్కులు పోల్చండి. Regularize చేయండి లేదా model పెంచండి |
| **Experiment tracking** | ప్రతి run కి code, data, parameters, metrics, artifacts రాయండి |
| **Reproducibility** | Seeds, fix చేసిన versions, containers, versions ఉన్న data |
| **Artifacts and metadata** | మొత్తం package (model + preprocessing + schema), దాని వంశవృక్షంతో |
| **MLflow** | Tracking UI, versions, aliases ఉన్న registry (`@champion`) |
| **DVC** | పెద్ద data files కి Git, మళ్లీ నడపగలిగే pipelines |
| **Model versioning** | Version numbers, lifecycle labels, champion-challenger, సులువైన rollback |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ML అంటే experiments, కాబట్టి experiments ని పద్ధతిగా చేయండి.** ప్రతి run రాసి ఉంటే, ప్రతి data కి version ఉంటే, ప్రతి model ఎక్కడి నుంచి వచ్చిందో తెలిస్తే, "production లో ఇప్పుడు ఏం నడుస్తోంది, ఎందుకు?" అనే ప్రశ్నకి ఎప్పుడూ జవాబు ఉంటుంది.

తర్వాత **Model Packaging & Serving** లో, train చేసిన model ని notebook లోంచి బయటికి తెచ్చి నిజమైన service చేద్దాం: Docker container లో FastAPI app, వేరే systems పిలిచి predictions అడగొచ్చు.
