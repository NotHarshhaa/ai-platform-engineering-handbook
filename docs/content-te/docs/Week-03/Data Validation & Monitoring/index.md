---
title: "Data Validation, LLM Ops & Monitoring"
description: "Live లో ఉన్న model ని ఆరోగ్యంగా ఉంచడం: data checks, drift, feature stores, monitoring, explainability, responsible AI, LLM Ops preview."
weight: 40
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Model train చేశాం, API గా pack చేశాం, training, deployment automate చేశాం, data pipelines కట్టాం. Week 3 లో ఈ చివరి page ఎప్పటికీ ముగియని పని గురించి: **live లోకి వెళ్లాక model ని ఆరోగ్యంగా ఉంచడం**.

ఒక చేదు నిజం: model పూర్తిగా "నడుస్తూ" ఉండొచ్చు. Errors లేవు, జవాబులు fast, dashboards అన్నీ green. అయినా **చప్పుడు లేకుండా తప్పు జవాబులు** ఇస్తూ ఉండొచ్చు. Input data పాడవ్వొచ్చు, ప్రపంచం మారొచ్చు, users మారొచ్చు. ఒక్క error message కూడా రాదు. Week 1 లో చూసిన మామూలు monitoring (latency, errors, CPU) కి ఇది కనిపించదు. ML కి ప్రత్యేకమైన checks కావాలి.

ఊరికి నీళ్లు ఇచ్చే **water plant** ని ఊహించుకోండి. **లోపలికి** వచ్చే నీళ్లు test చేస్తారు (data validation). నది నీళ్లు మెల్లగా మారుతున్నాయా చూస్తారు (drift detection). అన్ని కుళాయిలకి ఒకే నమ్మకమైన tank నుంచి నీళ్లు వెళ్తాయి (feature store). **బయటికి** వెళ్లే నీళ్లని కూడా test చేస్తారు (prediction monitoring). ప్రతి test ని రాసి ఉంచుతారు (prediction logging), తర్వాత సమస్య వస్తే ఏం జరిగిందో చెప్పడానికి.

| ఈ page లో భాగం | ఏ ప్రశ్నకి జవాబు? |
|---|---|
| **Sections 1–5:** data quality, schema, drift, Great Expectations | వచ్చే data ని నమ్మొచ్చా? ప్రపంచం మారిందా? |
| **Sections 6–7:** feature stores | Training కి, serving కి సరిగ్గా ఒకే features వెళ్తున్నాయా? |
| **Sections 8–9, 12:** monitoring, logging, alerting | Model తన పని చేస్తోందా? లేకపోతే మనకి తెలుస్తుందా? |
| **Sections 10–11, 13:** explainability, responsible AI, feedback loops | నిర్ణయాలు ఎందుకో చెప్పగలమా, అవి న్యాయంగా ఉన్నాయా? |
| **Sections 14–20:** LLM Ops preview | Large language models కి ఈ ఆలోచనలు ఎలా మారతాయి? |

> **Sections 14–20 గురించి:** ఇవి ఒక **preview** మాత్రమే. Large language models (LLMs) ని Week 6 లో మొదటి నుంచి చూద్దాం, LLM operations ని Week 10 లో లోతుగా. ఈ week లో నేర్చుకున్నవి అక్కడ ఎలా పనికొస్తాయో చూడటానికి ఇప్పుడు చదవండి. Prompts, RAG, tokens లాంటి పదాలు కొత్తగా అనిపిస్తే కంగారు పడకండి, తర్వాత పూర్తిగా వివరిస్తాం.

---

## 1. Data Quality Validation Concepts {#1-data-quality-validation-concepts}

> **ఒక్క మాటలో:** చెడ్డ data దేన్నీ crash చేయదు, model ని చప్పుడు లేకుండా తప్పుగా మారుస్తుంది. అందుకే code లాగే data ని కూడా వాడే ముందు test చేయండి.

ML లో అన్నిటికంటే ముఖ్యమైన విషయం: **చెడ్డ data చప్పుడు లేకుండా చంపేస్తుంది.** App లో bug ఉంటే గట్టిగా crash అవుతుంది, వెంటనే తెలుస్తుంది. Data చెడ్డదైతే model నడుస్తూనే ఉంటుంది, జవాబులు ఇస్తూనే ఉంటుంది. తప్పు loans ఇచ్చాక, fraud జారిపోయాక, రోగికి తప్పు అంచనా వెళ్లాక తెలుస్తుంది.

**Data quality validation** అంటే data ని వాడకముందే సమస్యలు వెతకడం. Factory లో సరుకు లోపలికి రాకముందే check చేసే quality team లాంటిది.

సమస్యలు చాలా రకాలు:

**Completeness (లేని values):** 5% transactions లో amount లేదనుకోండి. చిన్నదే అనిపిస్తుంది. కానీ అవి అన్నీ ఒకే రకం transactions అయితే, model కి ప్రపంచం వంకరగా కనిపిస్తుంది. ప్రతి field లో ఎంత శాతం values ఉన్నాయో చూసి, హద్దు కంటే తగ్గితే alert ఇవ్వండి.

**Accuracy (ఉన్నాయి, కానీ తప్పు):** Amount minus $50,000, వయసు 250. ఉన్నాయి, కానీ అసాధ్యం. Values నమ్మదగిన హద్దుల్లో ఉన్నాయా చూడండి: phone number phone number లాగే ఉండాలి, email లో @ ఉండాలి, వయసు 0 నుంచి 150 మధ్య ఉండాలి.

**Consistency (ఒకదానికొకటి పొసగవు):** Customer వయసు 5 ఏళ్లు, కానీ account తెరిచి 20 ఏళ్లు అయింది. విడివిడిగా రెండూ బాగానే ఉన్నాయి, కలిపి చూస్తే తప్పు.

**Freshness (పాతబడింది):** Data సరైనదే, కానీ పాతది. Feature పేరు "last 30 days purchases", కానీ pipeline ఆలస్యం వల్ల 45 రోజుల క్రితం data వాడుతున్నారు. నిన్నటి news paper చదివి ఈరోజు weather చెప్పినట్టు.

**Uniqueness (duplicates):** ఒకే transaction training data లో మూడుసార్లు ఉంటే, model దాన్ని మూడుసార్లు చదువుతుంది, దానికి అవసరం కంటే ఎక్కువ ప్రాముఖ్యత ఇస్తుంది.

**Referential integrity (లేనిదాన్ని చూపించడం):** Transaction లో ఉన్న user ID, users table లో అసలు లేదు. అంటే pipeline లో ఎక్కడో పెద్ద తప్పు జరిగింది.

పని ఇది: వీటన్నిటికీ ముందే rules రాయండి (ఎంత శాతం ఉండాలి, హద్దులు ఏంటి, ఏది దేనితో సరిపోవాలి). ప్రతి dataset ని వాడకముందే automatic గా check చేయండి. Fail అయితే pipeline ఆగి, team కి చెప్పాలి.

---

## 2. Schema Validation {#2-schema-validation}

> **ఒక్క మాటలో:** Schema అంటే మీ data గురించి రాసుకున్న ఒప్పందం: ఏ columns, ఏ types, ఏ values రావొచ్చు. ప్రతి కొత్త batch ని దీంతో పోల్చండి.

Data quality లో మొదటి, పునాది లాంటి check. **Schema** అంటే data ఎలా ఉండాలో చెప్పే ఒప్పందం: ఏ columns, ఏ types, ఏవి తప్పనిసరి, ఏ values ఒప్పుకుంటాం.

Bank form లాంటిది. పేరు, ఇంటి పేరు, email అడిగే form లో email లేకపోయినా, పేరు దగ్గర number రాసినా counter లో వెనక్కి ఇచ్చేస్తారు. Schema validation అదే పని లక్షల rows కి చేస్తుంది.

ఎందుకు ముఖ్యం? Models కి inputs విషయంలో సహనం ఉండదు. "transaction_amount" లో numbers రావాలి. హఠాత్తుగా "N/A" లేదా "$245.50" (dollar గుర్తు ఉన్న text) వస్తే, model crash అవుతుంది, లేదా ఇంకా ఘోరం, చప్పుడు లేకుండా తప్పు జవాబు ఇస్తుంది. అది "ఈ input తప్పు" అని స్పష్టంగా చెప్పలేదు.

ఇలా ఎందుకు జరుగుతుంది? Data చాలా చేతులు మారుతూ వస్తుంది: databases, jobs, files, APIs. ఎక్కడైనా ఎవరైనా column పేరు మార్చొచ్చు, integer ని string చేయొచ్చు, ఎప్పుడూ ఉండే field లో null పంపొచ్చు, CSV బదులు JSON పంపొచ్చు. ML team కి ఎవరూ చెప్పరు.

Schema check ఉంటే data రాగానే వెంటనే తెలుస్తుంది. లేకపోతే model కొన్ని రోజులు, వారాలు చెడ్డ జవాబులు ఇచ్చాక తెలుస్తుంది.

**ఏం చూడాలి?** Column పేర్లు, types, null ఉండొచ్చా, numbers కి హద్దులు, categories కి ఒప్పుకునే values, ఎన్ని columns. Pass అయితే ఆకారం బాగుంది. Fail అయితే pipeline ఆపి, team కి చెప్పండి.

Schema ని model code తో పాటు Git లో ఉంచండి. Model కొత్త features వాడటం మొదలుపెడితే schema కూడా అప్పుడే మారాలి.

**Pandera** library తో pandas DataFrame మొత్తాన్ని check చేసే schema ఇదిగో:

```python
import pandas as pd
import pandera.pandas as pa   # older versions: import pandera as pa

transactions_schema = pa.DataFrameSchema({
    "transaction_id":     pa.Column(str, unique=True),
    "transaction_amount": pa.Column(float, pa.Check.between(0, 1_000_000)),
    "merchant_category":  pa.Column(str, pa.Check.isin(["grocery", "electronics", "travel", "other"])),
    "account_age_days":   pa.Column(int, pa.Check.ge(0)),
}, strict=True)   # strict: fail if unexpected extra columns appear

df = pd.read_parquet("transactions.parquet")
transactions_schema.validate(df, lazy=True)   # lazy=True: list ALL problems, not just the first
```

ముందు team ఎవరైనా `transaction_amount` ని `"$245.50"` లాంటి text గా మారిస్తే, data రాగానే అర్థమయ్యే error తో ఇక్కడే ఆగుతుంది. (ఒక్కో API request కి అయితే Week 2 లో చూసిన Pydantic models ఇదే పని చేస్తాయి.)

---

## 3. Data Drift Detection {#3-data-drift-detection}

> **ఒక్క మాటలో:** Data drift అంటే model కి ఈరోజు వస్తున్న inputs, train అయినప్పటివాటిలా లేవు. Model మారలేదు, ప్రపంచం మారింది.

Production లో models చెడిపోవడానికి అన్నిటికంటే మామూలు కారణాల్లో ఇది ఒకటి. Model code, weights ఏమీ మారలేదు. కానీ దానికి వచ్చే **inputs మారిపోయాయి**. Training లో చూసిన ప్రపంచం వేరు, ఇప్పటి ప్రపంచం వేరు.

ఉదాహరణ: చలికాలంలో train చేసిన recommendation model. అప్పుడు అందరూ sweaters, coats, పండగ gifts చూస్తున్నారు. Sweater చూసినవాళ్లకి monkey cap చూపించాలని model నేర్చుకుంది. ఎండాకాలం వచ్చింది, అందరూ coolers, cotton బట్టలు చూస్తున్నారు. Model కి ఇది ఎప్పుడూ చూడని ప్రపంచం.

వెంటనే ఏమీ పగలదు. Errors అంతే, latency బాగుంది. కానీ predictions మెల్లగా పాడవుతూ ఉంటాయి. ఈ నెమ్మదిదనం, నిశ్శబ్దమే drift ని ప్రమాదకరం చేస్తాయి.

**ఎలా కనిపెట్టాలి?** రెండింటిని పోల్చండి: training సమయంలో data (reference), ఇప్పుడు production కి వస్తున్న data (current). ఆకారాలు బాగా దూరమైతే drift.

పోల్చడానికి tools:

- **Kolmogorov-Smirnov (KS) test:** amount, వయసు లాంటి numbers కి. "ఈ రెండు గుట్టలు ఒకే చోటి నుంచి వచ్చి ఉండొచ్చా?" అని అడుగుతుంది.
- **Chi-squared test:** city, category లాంటి గుంపులకి. ప్రతి category శాతం అప్పటికీ, ఇప్పటికీ పోలుస్తుంది.
- **Population Stability Index (PSI):** credit risk రంగం నుంచి వచ్చింది. Feature ని buckets గా విడదీసి, ప్రతి bucket లో ఎంత శాతం data ఉందో ముందు, తర్వాత పోలుస్తుంది.

PSI ని మామూలుగా ఇలా చదువుతారు:

| PSI value | అర్థం | ఏం చేయాలి? |
|---|---|---|
| 0.1 కంటే తక్కువ | బాగానే ఉంది | ఏమీ వద్దు |
| 0.1 నుంచి 0.25 | కొంచెం drift | ఎందుకో చూడండి, గమనిస్తూ ఉండండి |
| 0.25 కంటే ఎక్కువ | చాలా drift | Model పనితీరు చూడండి, మళ్లీ train గురించి ఆలోచించండి |

చిన్న లెక్క: training లో 20% transactions "travel" నుంచి వచ్చాయి, ఈ వారం 35%. ఆ ఒక్క bucket PSI కి కలిపేది (0.35 − 0.20) × ln(0.35 / 0.20) ≈ 0.15 × 0.56 ≈ **0.084**. అన్ని buckets ఇలా లెక్కించి కలిపితే ఆ feature PSI వస్తుంది. పూర్తి drift detector code CI/CD for Machine Learning page లో ఉంది. **Evidently** లాంటి tools ప్రతి column కి ఇవి లెక్కించి HTML report ఇస్తాయి.

Production లో దీన్ని రోజూ, వారానికి, లేదా ప్రతి batch కి నడుపుతారు. హద్దు దాటితే alert వస్తుంది, team చూస్తుంది.

**ఒక్క జాగ్రత్త:** Drift వచ్చిందంటే model పాడైందని కాదు. కొన్నిసార్లు data మారినా model బాగానే చేస్తుంది. Drift అనేది వంటింట్లో పొగ వాసన లాంటిది: వెళ్లి చూడమని చెప్తుంది, ఇల్లు కాలిపోతోందని కాదు.

---

## 4. Concept Drift Fundamentals {#4-concept-drift-fundamentals}

> **ఒక్క మాటలో:** Concept drift అంటే సరైన జవాబే మారింది. ఒకప్పుడు "safe" అన్న అదే input ఇప్పుడు "fraud". Model నేర్చుకున్నది పాతబడింది.

ఇది data drift కంటే ప్రమాదకరం. Data drift లో **inputs** మారతాయి. Concept drift లో input కి, జవాబుకి మధ్య **సంబంధమే మారిపోతుంది**.

తేడా ఇది: data drift లో model నేర్చుకున్న rules సరైనవే కావొచ్చు, కానీ కొత్త inputs మీద వాడుతున్నారు. Concept drift లో ఆ rules ఏ తప్పు అయిపోయాయి. ట్రాఫిక్ rules నేర్చుకుని, కొత్త road మీద నడపడం మొదటిది. Rules ఏ మారిపోవడం రెండోది.

Fraud example: model ఏళ్ల తరబడి నేర్చుకుంది: వింత ప్రదేశం నుంచి card లేకుండా payment, ముందు చిన్న test charge, తర్వాత పెద్ద కొనుగోలు, ఇవి fraud. ఇప్పుడు మోసగాళ్లు నకిలీ identities తయారుచేస్తున్నారు, పాత లెక్క ప్రకారం వాళ్లు పూర్తిగా నిజమైన customers లా కనిపిస్తారు. Features అవే, inputs మామూలుగానే ఉన్నాయి. కానీ fraud కొత్త దారిలో జరుగుతోంది.

ఇంకా examples: పెద్ద రాజకీయ సంఘటన తర్వాత కొన్ని పదాల భావమే మారిపోతుంది, sentiment model తప్పు చెప్తుంది. Market లోకి కొత్త competitor వచ్చాక, పాత అమ్మకాలని బట్టి demand అంచనా వేసే model ఎక్కువ చెప్తుంది.

**కష్టం ఎక్కడ?** Features మాత్రమే చూసి కనిపెట్టలేం. Predictions ని **నిజంగా జరిగినదానితో** పోల్చాలి, అంటే labels కావాలి. Fraud నిర్ధారణ వారాలు, నెలల తర్వాత వస్తుంది. వైద్యంలో ఒక్కోసారి ఏళ్లు. Exam రాసిన ఆరు నెలలకి result వచ్చినట్టు. ఈలోపు model వారాల తరబడి తప్పులు చేస్తూ ఉండొచ్చు.

**ఏం చేయొచ్చు?**

- Labels లేకపోయినా **prediction scores** ఆకారం గమనించండి. బాగా మారితే ఏదో జరిగింది.
- Model పనితీరుతో కలిసి కదిలే **వేరే కొలతలు** చూడండి: customer complaints, appeals, business metrics.
- అనుమానం వస్తే, ఈమధ్య predictions కి **తొందరగా labels** తెప్పించండి.
- అన్నిటికంటే గట్టిది **continuous retraining**. ఇది drift ని కనిపెట్టడం కంటే, దాని ప్రభావమే తగ్గిస్తుంది. కొత్త labels తో model ఎప్పుడూ తాజాగా నేర్చుకుంటూ ఉంటుంది.

---

## 5. Great Expectations Framework {#5-great-expectations-framework}

> **ఒక్క మాటలో:** మీ data rules ని Python లో రాయండి ("ఈ column ఎప్పుడూ ఖాళీగా ఉండకూడదు"). ప్రతి కొత్త batch ని library చూసుకుంటుంది.

**Great Expectations** అంటే ML data pipelines లో data validation కి ఎక్కువమంది వాడే open-source Python library. పేరులోనే ఉంది: data ఎలా ఉండాలని **ఆశిస్తున్నారో** రాయండి, అది check చేస్తుంది.

లోతైన rules రాయొచ్చు. Pandas, SQL databases, Spark, cloud storage అన్నిటితో పనిచేస్తుంది. Airflow, Prefect లాంటి orchestrators తో కలుస్తుంది.

ఇందులో వచ్చే పదాలు:

**Expectation:** Data గురించి ఒక్క వాక్యం. "ఈ column లో null ఎప్పుడూ ఉండకూడదు", "ఇక్కడ values 0 నుంచి 1,000,000 మధ్య ఉండాలి", "ఈ categories శాతం మామూలు కంటే 10% మించి మారకూడదు", "ఈ list లో ఉన్నవే రావాలి".

**Expectation Suite:** ఒక dataset కి సంబంధించిన expectations అన్నీ కలిపి, ఒక పేరుతో. Training data కి ఒకటి, features కి ఒకటి, live inputs కి ఒకటి. JSON file గా save అవుతుంది, code తో పాటు Git లో ఉంచుతారు.

**Data Context:** Project మొత్తం settings: data ఎక్కడ ఉంది, suites ఎక్కడ, results ఎక్కడ.

**Validation Results:** Suite నడిపాక వచ్చే report. ఏవి pass, ఏవి fail, ఎన్ని values, ఎంత శాతం తప్పు. దాచుకుని, కాలంతో quality ఎలా మారుతోందో చూడొచ్చు.

**ఎలా మొదలుపెట్టాలి?** **Data profiling** తో: బాగుందని తెలిసిన data ని చూసి, హద్దులు, categories, null శాతం, types తెలుసుకోండి. వాటినే మొదటి expectations గా రాసి, మీ business తెలివితో సరిదిద్దండి. పాత versions ఇది తనే తయారుచేసేవి. GX 1.x లో మామూలుగా మీరే రాస్తారు (ముందు data చూడటానికి `ydata-profiling` లాంటి tool వాడొచ్చు, లేదా GX Cloud లో AI సలహాలు).

వరుస ఇది: మంచి data చూడండి, expectations రాయండి, Git లో పెట్టండి, తర్వాత వచ్చే ప్రతి batch ని వాడకముందే check చేయండి. Fail అయితే pipeline ఆగి, team కి తెలియాలి. దీని code CI/CD for Machine Learning page లో చూశాం (`gx.ExpectationSuite`, `batch.validate(suite)`).

---

## 6. Feature Store Fundamentals {#6-feature-store-fundamentals}

> **ఒక్క మాటలో:** Feature store అంటే రెడీగా ఉన్న features తో నిండిన common వంటగది అలమరా. Training అయినా, production అయినా, ప్రతి model అదే డబ్బాలోంచి తీసుకుంటుంది.

**Feature store** అంటే features ని లెక్కించి, దాచి, అందించి, అందరితో పంచుకునే ఒకే చోటు.

ఇది లేనప్పుడు ఏమయ్యేది? "User చివరి 30 రోజుల కొనుగోళ్లు" అనే feature ని ప్రతి team తమ పద్ధతిలో రాసుకునేది, తమ చోట దాచుకునేది, తమ bugs తో. Feature store దాన్ని company మొత్తానికి ఒక ఉమ్మడి ఆస్తి చేసింది. ప్రతి ఇంట్లో ఒక బావి తవ్వే బదులు, ఊరికంతా ఒక water tank.

**ముఖ్యంగా తీర్చే సమస్య training-serving skew.** Training లో లెక్కించిన feature, live లో లెక్కించిన feature కొంచెం తేడాగా ఉండటం. Null ని వేరేగా నింపారు, సగటు వేరే data మీద తీశారు, time window వేరు. Offline మార్కులు అద్భుతంగా ఉంటాయి, production లో మాత్రం చతికిలపడుతుంది.

Feature store లో లెక్కించే code **ఒక్కటే**. Training కి, live కి అదే. కాబట్టి model ఎప్పుడూ ఒకేలాంటి inputs చూస్తుంది.

నాలుగు భాగాలు:

- **Feature registry:** అన్ని features జాబితా. ఏంటి, ఎలా లెక్కిస్తారు, ఎవరిది, దేనికి (user, transaction, product) సంబంధించింది.
- **Computation layer:** raw data ని features గా మార్చే code ఇక్కడ నడుస్తుంది.
- **Offline store:** training, batch కోసం పాత values అన్నీ.
- **Online store:** live predictions కోసం తాజా values, చాలా fast గా.

ఎక్కువ models ఉన్న companies కి registry చాలా విలువైనది. కొత్త model మొదలుపెట్టిన data scientist అక్కడ వెతికితే, వేరే team ఇప్పటికే "user engagement score" చేసి పెట్టింది, అదే వాడేసుకుంటారు. మళ్లీ రాయక్కర్లేదు, తేడాలు రావు.

Open-source లో ఎక్కువమంది వాడేది **Feast**. దాంట్లో feature ఇలా రాస్తారు:

```python
# feature_repo/features.py — the feature registry is just Python code in Git
from datetime import timedelta
from feast import Entity, FeatureView, Field, FileSource
from feast.types import Float32, Int64

user = Entity(name="user", join_keys=["user_id"])

user_stats_source = FileSource(
    path="data/user_transaction_stats.parquet",   # produced by a batch feature pipeline
    timestamp_field="event_timestamp",
)

user_transaction_stats = FeatureView(
    name="user_transaction_stats",
    entities=[user],
    ttl=timedelta(days=35),
    schema=[
        Field(name="txn_count_30d", dtype=Int64),
        Field(name="avg_amount_30d", dtype=Float32),
    ],
    source=user_stats_source,
)
```

తర్వాత ఇలా వాడతారు:

```python
from feast import FeatureStore
store = FeatureStore(repo_path="feature_repo")
features = ["user_transaction_stats:txn_count_30d", "user_transaction_stats:avg_amount_30d"]

# Training: point-in-time correct history from the OFFLINE store
# (entity_df has user_id + event_timestamp for each training example)
training_df = store.get_historical_features(entity_df=entity_df, features=features).to_df()

# Serving: latest values from the ONLINE store, in milliseconds
online = store.get_online_features(features=features, entity_rows=[{"user_id": 1001}]).to_dict()
```

రెండు calls కి **ఒకే feature definitions**. Skew రాకుండా ఆపేది ఇదే. మీరు నడపక్కర్లేకుండా companies ఇచ్చేవి: Tecton, Databricks Feature Store, SageMaker Feature Store, Vertex AI Feature Store.

**Feature versions** కూడా ముఖ్యం. "చివరి కొనుగోలు అయ్యి ఎన్ని రోజులు" లెక్కించే పద్ధతి మార్చారనుకోండి. కొత్త version చేయండి. పాత models పాతదే వాడతాయి, కొత్త experiments కొత్తది. Model ని production కి పంపినప్పుడు, అది ఏ feature version తో train అయిందో అదే వెళ్లాలి.

---

## 7. Online vs Offline Feature Stores {#7-online-vs-offline-feature-stores}

> **ఒక్క మాటలో:** Offline store అంటే library గోదాం: అన్నీ ఉంటాయి, కానీ slow. Online store అంటే మీ table మీద చీటీ: తాజా value మాత్రమే, కానీ వెంటనే.

Feature store లోపల రెండు రకాల storage ఉంటాయి, రెండిటి పని వేరు:

| | Offline store | Online store |
|---|---|---|
| **దేనికి?** | Training, batch scoring | Live predictions |
| **ఏం ఉంటుంది?** | Feature values మొత్తం history | ఒక్కోదానికి తాజా value మాత్రమే |
| **ఎలా చదువుతారు?** | ఒకేసారి లక్షల rows | ఒక్కసారి ఒక్కరిది |
| **Speed** | Seconds నుంచి నిమిషాలు | కొన్ని milliseconds (పది లోపు) |
| **మామూలుగా వాడే tech** | S3/GCS లో Parquet, BigQuery, Snowflake | Redis, DynamoDB, Cassandra |

Bank పాత records room offline store. Cashier ముందున్న screen online store.

**Offline store:** ఎక్కువ data, పాత history, ఎలాంటి query అయినా. Speed అంత ముఖ్యం కాదు. చివరి రెండు సంవత్సరాల transactions మీద fraud model train చేయాలంటే ఇక్కడే అడుగుతారు. ముఖ్యమైనది: ప్రతి transaction కి **ఆ రోజున** features ఎలా ఉన్నాయో అవే ఇస్తుంది. 18 నెలల క్రితం transaction కి ఈరోజు values కలిపితే అది leakage, భవిష్యత్తుని ముందే చూపించడం. ముందు page లో చూసిన point-in-time join ఇదే. దీన్ని మామూలుగా S3/GCS లో Parquet, BigQuery, Snowflake, లేదా Apache Hive మీద కడతారు.

**Online store:** తాజా value మాత్రమే, కానీ మెరుపు వేగంతో. ఇప్పుడే జరుగుతున్న payment fraud ఆ కాదా చెప్పాలి, మొత్తం 100ms లోపు అయిపోవాలి. Features తేవడానికే 200ms పడితే ఆట ముగిసినట్టే. అందుకే Redis, DynamoDB, Cassandra లాంటి key-value stores వాడతారు (Feast వీటిలో దేనితోనైనా పనిచేస్తుంది). Key అంటే user ID, value అంటే ఆ user తాజా features.

**Materialization pipeline** రెండిటినీ కలుపుతుంది. కొత్తగా లెక్కించిన features ని రెండు చోట్లా పెడుతుంది: history కోసం offline లో, ఇప్పటి value online లో.

**ఒక చిక్కు:** కొన్ని features ముందే లెక్కించి ఉంచొచ్చు (చివరి 90 రోజుల సగటు కొనుగోలు). కొన్ని కుదరవు (చివరి 5 నిమిషాల్లో ఏం చేశారు), request వచ్చినప్పుడే లెక్కించాలి. మంచి feature stores రెండిటికీ దారి ఇస్తాయి.

---

## 8. Monitoring Model Performance in Production {#8-monitoring-model-performance-in-production}

> **ఒక్క మాటలో:** Model "నడుస్తూ" ఉండి కూడా తప్పు చెప్పొచ్చు. అందుకే ఐదు చూడండి: servers, inputs, predictions, నిజంగా జరిగినది, business results.

Deploy చేయడంతో పని అయిపోదు, అక్కడే మొదలవుతుంది. Model నిజ ప్రపంచంలో తన పని బాగా చేస్తోందా అని ఎప్పుడూ చూస్తూ ఉండాలి.

మామూలు software కంటే ఇది ఎందుకు కష్టం? Web server errors ఇస్తుంటే పాడైందని స్పష్టం. Model మెల్లగా చెడిపోవచ్చు. చాలామందికి బాగుండి, ఒక్క గుంపుకి మాత్రం చెడ్డగా ఉండొచ్చు. ఇవి మామూలు monitoring కి కనిపించవు.

CPU, latency, errors, uptime చూడటం **అవసరమే, కానీ సరిపోదు**. Model ప్రవర్తనని కూడా చూడాలి:

**Business metrics:** అన్నిటికంటే ముఖ్యం, కానీ అన్నిటికంటే ఆలస్యం. Fraud model చెడితే fraud నష్టాలు పెరుగుతాయి. Recommendation చెడితే clicks తగ్గుతాయి. చివరికి నిజం చెప్పేవి ఇవే. కానీ ఇవి కదిలేసరికి వారాలు గడిచిపోయి ఉంటాయి.

**Prediction distribution:** Model ఇచ్చే scores ఆకారం. మామూలు transactions కి ఎప్పుడూ 0.15 చుట్టూ ఇచ్చే model, అలాంటి వాటికే 0.35 ఇవ్వడం మొదలుపెడితే, ఏదో మారింది. Labels అక్కర్లేదు, ముందస్తు హెచ్చరిక ఇస్తుంది.

**Confidence scores:** Model ఎంత నమ్మకంగా చెప్తోంది? సగటు నమ్మకం హఠాత్తుగా పడిపోతే, ఎప్పుడూ చూడని inputs వస్తున్నాయి. నమ్మకం అలాగే ఉండి accuracy పడిపోతే, అది అతినమ్మకం, concept drift కి గుర్తు.

**Ground truth తో పోలిక:** ఇదే బంగారం. నిజంగా ఏం జరిగిందో తెలిసినప్పుడు predictions తో పోల్చి accuracy, precision, recall, AUC లెక్కించండి. పాత test set మార్కుల కంటే ఇవి చాలా విలువైనవి. కష్టం ఏంటంటే labels ఆలస్యంగా వస్తాయి.

దీనికి కట్టాల్సినవి: అన్ని predictions, inputs రాసే log. Labels వచ్చినప్పుడు సేకరించడం. Metrics లెక్కించే jobs. Dashboards. హద్దు దాటితే alerts.

అన్ని layers పక్కపక్కన:

| Monitoring layer | Example | Labels కావాలా? | ఎంత తొందరగా చెప్తుంది? |
|---|---|---|---|
| **Infrastructure** (Week 1) | Latency, error rate, CPU/GPU | అక్కర్లేదు | Seconds |
| **Input data** | Feature drift (PSI), null శాతం | అక్కర్లేదు | నిమిషాలు నుంచి గంటలు |
| **Predictions** | Scores ఆకారం, సగటు confidence | అక్కర్లేదు | నిమిషాలు నుంచి గంటలు |
| **Ground truth** | ఈమధ్య data మీద precision, recall, AUC | కావాలి | రోజులు నుంచి వారాలు (labels ఆలస్యం) |
| **Business** | Fraud నష్టాలు, click-through rate | పరోక్షంగా | వారాలు |

తొందరగా చెప్పేవి హెచ్చరిక ఇస్తాయి, ఆలస్యంగా చెప్పేవి ఖాయం చేస్తాయి. జ్వరం వచ్చినట్టు అనిపించడం మొదటిది, blood test రెండోది.

---

## 9. Logging ML Predictions {#9-logging-ml-predictions}

> **ఒక్క మాటలో:** ప్రతి prediction ని దాని inputs, model version, ఒక ID తో save చేయండి. ఇది లేకపోతే తర్వాత debug, retrain, వివరణ ఏదీ కుదరదు.

Model ఇచ్చిన **ప్రతి prediction ని** దాని inputs, వివరాలతో రాసి ఉంచడం. Monitoring, debugging, retraining, audit, చట్టాలు, అన్నీ దీని మీదే నిలబడతాయి.

చాలామంది దీన్ని వదిలేస్తారు, సమస్య వచ్చాక బాధపడతారు:

- User "ఈ recommendation ఏంటి?" అని అడిగారు. Output రాశారు, inputs రాయలేదు. ఏం చూసి చెప్పిందో తెలియదు.
- Privacy team ఒక user గురించి తీసుకున్న నిర్ణయాలన్నీ అడిగింది. ఏ model version చెప్పిందో రాయలేదు.
- Model తప్పు చేసిన examples మీద మళ్లీ train చేయాలి. ఏవి తప్పో తెలియదు.

Shop లో bill book లాంటిది. రోజూ విసుగే, గొడవ వచ్చిన రోజు అదే కాపాడుతుంది.

**ప్రతి record లో ఉండాల్సినవి:** ప్రత్యేకమైన prediction ID, సమయం, model పేరు, version, input features (సున్నితమైనవైతే వాటి hash), output, confidence, ఎవరి కోసం, ఏ session లో, ఎంతసేపు పట్టింది.

**Inputs రాయడంలో జాగ్రత్త:** రాస్తే debug చేయొచ్చు, drift కనిపెట్టొచ్చు, కొత్త training data చేసుకోవచ్చు. కానీ వాటిలో personal సమాచారం ఉంటుంది. మధ్య దారి: రాయండి, కానీ ఎవరు చూడొచ్చో నియంత్రించండి, ఎంతకాలం ఉంచాలో నిర్ణయించండి. Privacy చాలా గట్టిగా ఉంటే hash మాత్రమే రాయండి.

**Structured logs రాయండి.** "Prediction: 0.87 for user 12345" అని వాక్యంలా రాస్తే వెతకలేం, లెక్కించలేం. JSON లో, ప్రతిదానికీ పేరుతో రాస్తే ఏ tool తో అయినా వాడొచ్చు:

```json
{
  "prediction_id": "pred-7c1e9a40",
  "timestamp": "2026-03-14T09:21:07.412Z",
  "model_name": "fraud-detection",
  "model_version": "14",
  "user_id": "u-12345",
  "features": {"transaction_amount": 245.5, "merchant_category": "electronics", "account_age_days": 847},
  "fraud_probability": 0.87,
  "decision": "blocked",
  "latency_ms": 23
}
```

వారాల తర్వాత "అవును, అది నిజంగా fraud" అని తెలిస్తే, `prediction_id` తో ఈ record కి కలుపుతారు. అలా కలిసిన table తోనే నిజమైన మార్కులు లెక్కిస్తారు, తర్వాతి model కి మంచి training data కూడా అదే.

**ఎంత data?** సెకనుకి 1,000 predictions అంటే రోజుకి 86 million records. మామూలు app logs లో పెట్టకండి. దీనికోసం విడి storage, తేదీ, model, environment ప్రకారం విడదీసి పెట్టండి. అప్పుడు కావాల్సిన భాగం మాత్రమే చదవొచ్చు.

---

## 10. Model Explainability Basics {#10-model-explainability-basics}

> **ఒక్క మాటలో:** "Model ఇలా ఎందుకు చెప్పింది?" కి జవాబే explainability. ఎక్కువమంది వాడే tool SHAP: ఒక్కో feature prediction ని ఎంత పైకి, ఎంత కిందకి లాగిందో చూపిస్తుంది.

"Model ఎందుకు ఇలా చెప్పింది?" అనే ప్రశ్నకి జవాబు ఇవ్వగలగడమే **explainability**.

ఎందుకు కావాలి?

- **చట్టం:** Bank ML model తో loan కాదంటే, కారణం చెప్పాల్సిన బాధ్యత చట్టపరంగా ఉండొచ్చు.
- **Quality:** Model నిజంగా అర్థవంతమైనవి నేర్చుకుందా, ఏదో పిచ్చి సంబంధం పట్టుకుందా?
- **నమ్మకం:** కారణం తెలిస్తే users నమ్ముతారు.
- **Debugging:** వింత జవాబు వస్తే, ఎక్కడి నుంచి వచ్చిందో వెతకొచ్చు.

**కొన్ని models తమంతట తామే అర్థమవుతాయి.** Linear model లో "account age" పక్కన 0.3 ఉంటే, మిగతావన్నీ అలాగే ఉన్నప్పుడు, ప్రతి ఏడాదికి score 0.3 పెరుగుతుంది. అంతే, చదివేయొచ్చు. అందుకే కఠినమైన నియమాలు ఉన్న చోట, శక్తి తక్కువైనా వీటిని ఇష్టపడతారు.

Deep neural networks, gradient boosting శక్తివంతమైనవి, కానీ లోపల ఏం జరుగుతుందో కనిపించదు ("black box"). వాటికి prediction వచ్చాక వివరించే పద్ధతులు వాడతారు:

**SHAP (SHapley Additive exPlanations):** ఎక్కువమంది వాడేది, గట్టి లెక్కల పునాది ఉన్నది. Game theory నుంచి వచ్చింది: team గెలిస్తే, ఒక్కో player వాటా ఎంత? ఇక్కడ ఒక్కో feature ఒక player. "పెద్ద amount" కి plus SHAP value వస్తే, అది score ని fraud వైపు తోసింది. "పాత account" కి minus వస్తే, fraud కి దూరంగా లాగింది. అన్నీ కలిపితే, ఈ prediction కి, సగటు prediction కి ఉన్న తేడా సరిగ్గా వస్తుంది.

**LIME (Local Interpretable Model-agnostic Explanations):** వేరే దారి. ఈ input ని కొంచెం కొంచెం మార్చి చాలా copies చేస్తుంది, model ఏం చెప్తుందో చూస్తుంది. తర్వాత ఆ చిన్న చోట model లాగే ప్రవర్తించే సింపుల్ model (linear లాంటిది) ని గీస్తుంది. ఆ సింపుల్ model ఏ వివరణ.

SHAP code కొన్ని lines మాత్రమే:

```python
import shap

explainer = shap.TreeExplainer(model)        # fast, exact explainer for tree models (XGBoost, random forests)
explanation = explainer(X_test.iloc[:100])

shap.plots.waterfall(explanation[0])   # why did the model score THIS transaction the way it did?
shap.plots.beeswarm(explanation)       # which features matter most overall?
```

Waterfall plot ని bill లా చదవండి: సగటు prediction తో మొదలు, ఒక్కో feature కొంత కలుపుతుంది లేదా తీసేస్తుంది, చివరికి ఈ transaction score.

ఇవన్నీ **ఒక్క prediction** గురించి (local). **మొత్తం model** గురించి (global) తెలియాలంటే: feature importance plots ఏ features ఎక్కువ ప్రభావం చూపిస్తాయో చెప్తాయి. Partial dependence plots ఒక feature మారుతుంటే prediction ఎలా మారుతుందో చూపిస్తాయి.

---

## 11. Responsible AI Concepts {#11-responsible-ai-concepts}

> **ఒక్క మాటలో:** మనుషులని సమానంగా చూసే, కారణం చెప్పగలిగే, private data ని కాపాడే systems కట్టండి. బాధ్యత తీసుకునే మనిషి ఎప్పుడూ ఒకరు ఉండాలి.

**Responsible AI** అంటే ML systems మనుషులతో న్యాయంగా ఉండాలి, దాచకుండా ఉండాలి, privacy కాపాడాలి, ఎవరో ఒకరు బాధ్యత తీసుకోవాలి, నష్టం చేయకూడదు. చట్టం కోసం మాత్రమే కాదు, మనుషులకి హాని జరగకూడదని, పాత data లో ఉన్న వివక్ష ఇంకా పెరగకూడదని.

**Fairness (న్యాయం):** "న్యాయం" అంటే ఒక్క అర్థం లేదు. ఎక్కువగా వాడే మూడు:

- **Demographic parity:** అన్ని గుంపులకి ఒకే శాతం "yes" రావాలి. Loan model ప్రతి గుంపులో ఒకే శాతం మందికి ఇవ్వాలి. విమర్శ ఏంటంటే, తిరిగి కట్టగల శక్తిలో ఉండే నిజమైన తేడాలని ఇది పట్టించుకోదు.
- **Equalized odds:** రెండూ ప్రతి గుంపులో సమానంగా ఉండాలి. తిరిగి కట్టగలవాళ్లలో ఒకే శాతానికి loan రావాలి (true positive rate), **ఇంకా** కట్టనివాళ్లలో తప్పుగా ఒప్పుకున్న శాతం కూడా ఒకటే ఉండాలి (false positive rate).
- **Individual fairness:** ఒకేలాంటి ఇద్దరికి ఒకేలాంటి జవాబు రావాలి, వాళ్లు ఏ గుంపు అయినా సరే.

చేదు నిజం: నిజ జీవితంలో ఇవన్నీ **ఒకేసారి సాధ్యం కాదు**. ఏది ఎంచుకోవాలన్నది technical నిర్ణయం కాదు, విలువలకి సంబంధించిన నిర్ణయం. ముగ్గురు పిల్లలకి ఒక cake పంచడం లాంటిది: అందరికీ సమానంగానా, ఎక్కువ ఆకలి ఉన్నవాళ్లకి ఎక్కువా? ముఖ్యమైనది, ఆ నిర్ణయాన్ని code లో దాచకుండా బహిరంగంగా తీసుకోవడం.

**Transparency:** Machine నిర్ణయం తీసుకుంటోందని మనుషులకి తెలియాలి, అడిగితే అర్థమయ్యేలా చెప్పగలగాలి. Neural network లోపలి వివరాలు అక్కర్లేదు.

**Privacy:** Train చేసిన personal data ని కాపాడటం. **Differential privacy** ఒక్క మనిషి data ని model నుంచి బయటికి తీయడం ఎంత కష్టమో లెక్కల ప్రకారం హామీ ఇస్తుంది. **Federated learning** data ని users phones లోనే ఉంచి train చేస్తుంది. **Data minimization** అంటే నిజంగా అవసరమైన data మాత్రమే వాడటం.

**Accountability:** తప్పు జరిగితే ఎవరో ఒకరు బాధ్యులుగా ఉండాలి. నిర్ణయాల రికార్డులు, వాటిని ప్రశ్నించే దారి, పెద్ద నిర్ణయాల మీద మనిషి పర్యవేక్షణ ఉండాలి.

ఇవి ఇప్పుడు మంచి అలవాట్లు మాత్రమే కాదు, చట్టాలు అవుతున్నాయి. EU AI Act, loans, ఉద్యోగాలు లాంటి "high-risk" వాడకాలకి కొన్ని నియమాలు పెట్టింది: risk చూసుకోవడం, logs, మనిషి పర్యవేక్షణ, దాచకుండా చెప్పడం. ML platforms security, governance Week 5 లో, AI governance, చట్టాలు Week 12 లో లోతుగా చూద్దాం.

---

## 12. Alerting on ML Degradation {#12-alerting-on-ml-degradation}

> **ఒక్క మాటలో:** Model పాడైతే alert పంపండి, కానీ హద్దులు జాగ్రత్తగా ఎంచుకోండి. ఊరికే వచ్చే alerts ఎక్కువైతే, జనం చూడటం మానేస్తారు.

Model చెడిపోతే తనే కనిపెట్టి team కి చెప్పడం. ఎంత monitoring పెట్టినా, ఎవరికీ చెప్పకపోతే వృథా.

కష్టం ఏంటంటే, models మెల్లగా చెడిపోతాయి. Accuracy 0.1% తగ్గిన ప్రతిసారీ alert అంటే, మామూలు ఊగిసలాటకే phone మోగుతూ ఉంటుంది. 5% తగ్గేదాకా ఆగితే, అప్పటికే చాలామందికి నష్టం. సరైన హద్దు తెలియాలంటే, మీ model **మామూలుగా** ఎలా ఉంటుందో ముందు తెలియాలి.

హద్దులు పెట్టే పద్ధతులు:

**Absolute threshold:** ఒక గీత దాటితే alert. "Accuracy 92% కంటే తగ్గితే చెప్పు". సింపుల్, కానీ గీత ఎక్కడ గీయాలో తెలియాలి. ఎక్కువ పెడితే ఎప్పుడూ మోగుతుంది, తక్కువ పెడితే ఆలస్యం.

**Relative threshold:** మామూలుతో పోల్చి. "ఈ వారం accuracy, గత 4 వారాల సగటు కంటే 2 standard deviations తక్కువైతే చెప్పు". కాలంతో వచ్చే మామూలు మార్పులకి సర్దుకుంటుంది, హఠాత్తుగా పడితే పట్టుకుంటుంది. ML కి ఇది బాగా సరిపోతుంది.

**Statistical process control:** Factories నుంచి వచ్చింది. పాత ఊగిసలాట చూసి పైన, కింద గీతలు గీస్తారు (control charts), బయటికి వెళ్తే alert. Page-Hinkley test, CUSUM (Cumulative Sum) మెల్లగా, నిలకడగా జరిగే మార్పుని పట్టుకుంటాయి, models చెడిపోయేది సరిగ్గా అలాగే.

**Burn rate:** Week 1 లో SLOs తో చూసిన error budget ఆలోచన. ఈ వేగంతో వెళ్తే నెల అవ్వకముందే budget అయిపోతుందా? జీతం పదో తేదీకే సగం అయిపోతే తెలిసిపోతుంది కదా. గీత దాటకముందే హెచ్చరిక.

**ML లో ఏవాటికి alerts కావాలి?** Prediction scores ఆకారం మారడం, ముఖ్యమైన features drift అవ్వడం, మార్కులు పడిపోవడం (labels ఉన్నప్పుడు), latency పెరగడం, null లేదా error predictions పెరగడం.

Example గా, Week 1 format లోనే ఒక Prometheus rule. **సగటు fraud probability** మామూలు స్థాయి నుంచి బాగా దూరమైతే మోగుతుంది. Labels అక్కర్లేని ముందస్తు హెచ్చరిక:

```yaml
groups:
- name: fraud-model-alerts
  rules:
  - alert: FraudScoreDistributionShift
    # average score over the last hour vs the same hour last week
    expr: |
      abs(
        avg_over_time(fraud_probability_mean[1h])
        - avg_over_time(fraud_probability_mean[1h] offset 7d)
      ) > 0.05
    for: 30m
    labels:
      severity: warning        # Slack, not a page: investigate during working hours
    annotations:
      summary: "Fraud model score distribution has shifted"
```

**ఎవరికి చెప్పాలి?** Alert ఎంత ముఖ్యమో, అది ఎవరికి వెళ్తుందో కూడా అంతే ముఖ్యం. Errors హఠాత్తుగా పెరిగితే on-call engineer కి వెంటనే phone. Features మెల్లగా drift అవుతుంటే ML team Slack లో ఒక message చాలు. అన్నిటికీ phone మోగితే, కొన్నాళ్లకి ఎవరూ పట్టించుకోరు (**alert fatigue**), అది alerts లేనంత ప్రమాదం. "పులి వచ్చింది" కథ గుర్తుంది కదా.

---

## 13. Feedback Loops in ML Systems {#13-feedback-loops-in-ml-systems}

> **ఒక్క మాటలో:** Model తీసుకున్న నిర్ణయాలే, తర్వాత అది నేర్చుకునే data ని తయారుచేస్తే అదే feedback loop. చివరికి తను చెప్పిందే నిజమని తనే నిరూపించుకుంటుంది.

Model ఇచ్చిన జవాబులే, తర్వాత దాన్ని train చేసే data ని మార్చేయడం. బయట ఏ కారణం కనిపించకుండానే model ఒక తప్పు దిశలో జారిపోతుంది.

అందరికీ తెలిసిన example **recommendations**. Model ఒక రకం videos చూపిస్తుంది. Users అవే చూస్తారు, ఎందుకంటే కనిపించేవి అవే. ఆ clicks training data అవుతాయి. Model "వీళ్లకి ఇవే ఇష్టం" అని ఇంకా ఎక్కువ చూపిస్తుంది. ఒక hotel రోజూ ఇడ్లీ మాత్రమే పెట్టి, "చూడండి, అందరూ ఇడ్లీనే తింటున్నారు, అందరికీ అదే ఇష్టం" అన్నట్టు.

News లో ఇది **filter bubble** అవుతుంది. ఒక రకం వార్తలు నచ్చాయని అవే చూపిస్తుంది, మెల్లగా మనిషికి కనిపించే ప్రపంచమే చిన్నదైపోతుంది.

దీని technical పేరు **exposure bias**. Model కి తను **చూపించిన** వాటి గురించే తెలుసు. వేరేవి చూపించి ఉంటే ఏమయ్యేదో ఎప్పటికీ తెలియదు.

ఇంకా తీవ్రమైనది **prediction-policy feedback loop**. ఏ ప్రాంతంలో నేరాలు ఎక్కువో ఒక model చెప్తుంది. అక్కడికి ఎక్కువ police వెళ్తారు. ఎక్కువమంది ఉన్నారు కాబట్టి ఎక్కువ arrests జరుగుతాయి, నేరాలు నిజంగా అక్కడే ఎక్కువ ఉన్నాయని కాదు. ఆ arrests training data అవుతాయి. Model తను చెప్పినదాన్ని తనే నిజం చేసుకుంటుంది.

**ఎలా బయటపడాలి?** Model ప్రభావం లేకపోతే ఏం జరిగేదో తెలియాలి, అది కష్టం. ముఖ్యమైన పరిష్కారం **randomization**: కొద్ది శాతం నిర్ణయాలని కావాలనే random గా తీసుకోవడం. ఆ కొద్ది data లో model ప్రభావం ఉండదు, users నిజంగా ఏం కోరుకుంటారో అది చెప్తుంది.

---

## 14. LLM Ops Introduction {#14-llm-ops-introduction}

> **ఒక్క మాటలో:** LLM Ops అంటే పెద్ద language models కి MLOps. కొత్తవి ఇవి: text వెళ్తుంది, text వస్తుంది, జవాబులు మారుతుంటాయి, token కి డబ్బు కడతారు, prompt కూడా మీ code లో భాగమే.

> **Preview section.** Sections 14–20 లో, ఈ week ఆలోచనలు large language models కి ఎలా వర్తిస్తాయో ముందే ఒకసారి చూస్తాం. LLMs Week 6 లో, RAG Week 7 లో, agents Week 8 లో, LLM observability, guardrails, LLMOps లోతుగా Week 10 లో వస్తాయి.

**LLM Ops** అంటే Large Language Models తో కట్టిన systems ని production లో deploy చేసి, గమనించి, చూసుకునే పద్ధతులు. MLOps ఆలోచనలే, కానీ LLMs మామూలు models కంటే చాలా తేడా కాబట్టి ప్రత్యేకంగా చూడాలి.

మామూలు fraud model కొన్ని numbers తీసుకుని ఒక score ఇస్తుంది. Accuracy, AUC తో కొలిచేయొచ్చు. LLM మాటలు తీసుకుని మాటలు ఇస్తుంది. ఏదైనా అడగొచ్చు, ఏదైనా చెప్పొచ్చు. "ఈ జవాబు బాగుందా?" అని accuracy తో కొలవలేం. లెక్కల paper దిద్దడం ఒకటి, వ్యాసం దిద్దడం ఇంకోటి.

నడిచే తీరులో కూడా తేడాలు:

- మామూలు model కి ప్రతి request విడి. LLM తో మాట్లాడుతుంటే ముందు మాటలన్నీ కలిసి పెరుగుతాయి.
- మామూలు model కి అదే input ఇస్తే అదే output. LLM లో **temperature** అనే setting వల్ల కొంచెం randomness ఉంటుంది, అదే ప్రశ్నకి వేరే జవాబు రావచ్చు.
- మామూలు model ఖర్చు స్థిరం. LLM లో 10 tokens ప్రశ్న, 10,000 tokens ప్రశ్న కంటే చాలా చవక.

**Prompt చాలా ముఖ్యం.** ఎలా అడుగుతారన్నదాన్ని బట్టి జవాబు మారిపోతుంది. బాగా అడగడం ఒక కొత్త నైపుణ్యం (prompt engineering). Prompts model ప్రవర్తనని నడిపిస్తాయి కాబట్టి, code లాగే versions పెట్టి, test చేసి చూసుకోవాలి.

**Model ఒక్కటే కాదు.** **RAG** (Retrieval-Augmented Generation) లో ముందు knowledge base లో వెతికి, దొరికిన documents ని prompt లో పెట్టి అడుగుతారు. **Agent** లో LLM తనే APIs పిలుస్తుంది, code నడుపుతుంది, web లో వెతుకుతుంది. ఇన్ని భాగాలు ఉంటే, ఏది ఎక్కడికి వెళ్లిందో వెంట వెళ్లి చూడగలగాలి.

| | మామూలు ML model | LLM system |
|---|---|---|
| **Input** | స్థిరమైన numbers features | ఏ text అయినా (documents, images, tools కూడా) |
| **Output** | ఒక score లేదా class | ఏ text అయినా |
| **Quality కొలత** | Accuracy, AUC, RMSE | Faithfulness, relevance, helpfulness (చాలాసార్లు ఇంకో LLM చెప్తుంది) |
| **అదే input రెండుసార్లు** | అదే output | చాలాసార్లు వేరే output |
| **ఒక్కో request ఖర్చు** | దాదాపు స్థిరం | లోపలికి, బయటికి ఎన్ని tokens అన్నదాన్ని బట్టి |
| **ప్రవర్తనని నడిపే "code"** | Training data + model | Model + **prompt** + తెచ్చిన context |

LLM Ops చూసుకునేవి: prompt versions, token ఖర్చు (tokens బట్టి bill వస్తుంది), జవాబుల quality, చెడ్డ జవాబులని ఆపే guardrails, ఒక request అన్ని భాగాల్లో ఎలా వెళ్లిందో చూడటం (tracing).

---

## 15. Prompt Versioning & Management {#15-prompt-versioning--management}

> **ఒక్క మాటలో:** Prompts ని code లాగే చూడండి: version control లో పెట్టండి, ప్రతి మార్పునీ test చేయండి, పాతదానికి వెనక్కి వెళ్లగలగాలి.

**Prompt** అంటే LLM కి ఇచ్చే సూచన లేదా ప్రశ్న. Prompts ని code లాగే చూసుకోవడమే ఇది: Git లో ఉంచడం, మార్పులు రాయడం, test చేయడం, ఒక్కో environment కి ఏ version అని చెప్పడం.

ఎందుకు ఇంత? **System prompt** (user మాట్లాడకముందే model కి ఇచ్చే సూచనలు) ఆ model ఎవరిలా మాట్లాడాలి, ఏం చేయొచ్చు, ఏం చేయకూడదు, జవాబు ఎలా ఉండాలి అన్నీ నిర్ణయిస్తుంది. ఒక్క మాట మారితే ప్రవర్తన చాలా మారొచ్చు. ఒకచోట ఎక్కువ సాయం చేసేలా చేసిన మార్పు, ఇంకోచోట safety తగ్గించొచ్చు.

Versions లేకపోతే: చెడ్డ మార్పుని వెనక్కి తీసుకోలేరు, రెండు prompts ని పోల్చలేరు, A/B test చేయలేరు, నిన్న పనిచేసింది ఈరోజు ఎందుకు పనిచేయట్లేదో తెలియదు.

**మంచి పద్ధతి:** ప్రతి prompt version కి ఒక number లేదా hash, తర్వాత దాన్ని మార్చకూడదు. మార్చాలంటే కొత్త version చేయండి. ప్రతి environment ఒక ప్రత్యేకమైన version ని వాడుతుంది. మార్పులు pull request, review, approval తో వెళ్లాలి, code లాగే.

**Prompt testing:** Prompt మారిన ప్రతిసారీ automatic గా నడిచే tests:

- ఈ ప్రశ్నకి ఇది రావాలి (assertion tests).
- ఇలాంటివి అడిగితే కాదనాలి (safety tests).
- వింత inputs.
- ఇంతకు ముందు పనిచేసినవి ఇప్పుడూ పనిచేస్తున్నాయా (regression tests).

**Prompt registry:** Versions తో పాటు ఎవరు చేశారు, ఎప్పుడు, ఎందుకు, ఎన్ని మార్కులు వచ్చాయి, ఎక్కడ నడుస్తోంది అన్నీ ఉంటాయి. ఏ క్షణంలో ఏది ఎక్కడ నడుస్తోందో తెలుస్తుంది.

**A/B testing:** కొంత శాతం నిజమైన requests ని కొత్త prompt కి పంపి, బాగుందా చూడటం. "బాగుంది" అంటే ఇక్కడ users సంతోషంగా ఉండటం, తప్పుడు కల్పనలు తగ్గడం, పని పూర్తవ్వడం. వీటిని కొలవడం మామూలు numbers కంటే కష్టం.

---

## 16. LLM Observability & Tracing (LangSmith, Langfuse, Phoenix) {#16-llm-observability--tracing-langsmith-langfuse-phoenix}

> **ఒక్క మాటలో:** LLM request లో ప్రతి step ని tracing record చేస్తుంది. జవాబు తప్పయితే, సరిగ్గా ఏ step లో తప్పిందో కనిపిస్తుంది.

మీ LLM app లోపల ఏం జరుగుతోందో చూడగలగడం: ఏ prompt వెళ్లింది, ఏ జవాబు వచ్చింది, ఒక్కో step కి ఎంతసేపు, ఎంత ఖర్చు, ఎక్కడ తేడా వచ్చింది.

ఎందుకు ఇంత అవసరం? User ఒక ప్రశ్న అడిగితే వెనక చాలా జరుగుతుంది: ప్రశ్నని vector గా మార్చడం, knowledge base లో వెతకడం, మూడు documents తేవడం, అన్నీ కలిపి prompt చేయడం, LLM ని పిలవడం, జవాబు విడదీయడం, ఒక్కోసారి మళ్లీ LLM ని పిలవడం. చివరి జవాబు తప్పైతే, వీటిలో **ఏ step** తప్పు చేసింది? చూసే దారి లేకపోతే ఊహించుకోవడమే.

**LLM tracing** మొత్తం ప్రయాణాన్ని చెట్టు ఆకారంలో రాస్తుంది: ప్రతి step, ప్రతి model call, ప్రతి tool. Courier tracking లా, parcel ఎక్కడెక్కడ ఆగిందో కనిపిస్తుంది. Week 1 observability page లో చూసిన distributed tracing (OpenTelemetry) నే LLM కి సరిపోయేలా మార్చింది ఇది.

ఎక్కువమంది వాడే మూడు tools:

**LangSmith:** LangChain చేసిన company ది. LangChain, LangGraph తో బాగా కలిసిపోతుంది (వేరే code కి కూడా SDK ఉంది). ప్రతి step లో prompts, జవాబులు, సమయం, tokens చూపిస్తుంది. దీని బలం evaluation: నిజమైన traces మీద feedback రాసి, వాటి నుంచి test data చేసి, automatic గా పరీక్షించొచ్చు.

**Langfuse:** Open-source. Tracing, prompts, evaluation, ఖర్చు అన్నీ ఒకేచోట. ఏ LLM library తో అయినా పనిచేస్తుంది. పెద్ద లాభం: మీ సొంత servers లోనే నడపొచ్చు. Users మాటలు బయటి company కి పంపకూడదనుకునేవాళ్లకి ఇది ముఖ్యం.

**Arize Phoenix:** Arize AI నుంచి open-source. Evaluation, debugging మీద దృష్టి. OpenTelemetry మీద కట్టింది. మీ laptop లోనే నడిపి, traces చూసి, embeddings ని బొమ్మగా చూసి, prompts మార్చి try చేయొచ్చు. Production కి కూడా సొంతంగా నడపొచ్చు.

మూడిటిలో ఉమ్మడి విషయం: ఏ user మాట అయినా తెరిచి, వెళ్లిన prompt, వచ్చిన జవాబు, తెచ్చిన documents, సమయం, ఖర్చు అన్నీ సరిగ్గా చూడొచ్చు.

---

## 17. Token Cost Tracking & Budgeting {#17-token-cost-tracking--budgeting}

> **ఒక్క మాటలో:** వెళ్లే ప్రతి token కి, వచ్చే ప్రతి token కి డబ్బు కడతారు. Tokens ఎక్కడికి పోతున్నాయో కొలిచి, waste ని తగ్గించండి.

LLM APIs కి **token** లెక్కన డబ్బు కడతాం. Token అంటే మామూలుగా పదంలో ఒక ముక్క. English లో ఒక token దాదాపు ¾ పదం, అంటే 100 పదాలకి దాదాపు 130–140 tokens (Week 6 లో వివరంగా). మనం పంపినదానికి (input), అది ఇచ్చినదానికి (output) రెండిటికీ bill వస్తుంది. Auto meter లాగా, తిరిగినంత. చిన్నగా వాడితే పట్టించుకోనక్కర్లేదు. రోజుకి లక్షల users అయితే, రోజుకి వేల, పదివేల dollars అవ్వొచ్చు.

**Token cost tracking** అంటే ఎక్కడ ఎంత ఖర్చవుతోందో తెలుసుకోవడం: ఒక్కో request కి ఎంత, ఏ feature ఖరీదు, ఏ users ఎక్కువ వాడుతున్నారు. ఇది లేకపోతే నెలాఖరున bill చూసి గుండె ఆగుతుంది.

**ఖర్చు ఎక్కడ పెరుగుతుంది?**

- **Input:** వేల పదాల system prompts, పెరుగుతూ పోయే మాటల history, prompt లో పెట్టే documents.
- **Output:** ఒక్కో token కి మామూలుగా input కంటే **ఎక్కువ** ధర, ఎందుకంటే రాయడానికి ఎక్కువ లెక్కలు కావాలి.
- **Context window** అంటే ఒక్కసారిలో పట్టే హద్దు. అది పెద్దదైనంత మాత్రాన ఖర్చు పెరగదు, మీరు **వాడిన** tokens కే డబ్బు.

**ఎలా తగ్గించాలి?** RAG లో ప్రతి ప్రశ్నకి 2,000 పదాల documents పది పెడితే, ఒక్క request కి context కే 20,000 పదాలు, అంటే అంతకంటే ఎక్కువ tokens. అన్నీ అవసరమా? బాగా వెతికి, తక్కువ, సరైనవి పెట్టండి. **Prompt caching** కూడా వాడండి: ఎప్పుడూ మారని భాగాన్ని (system instructions, documents) API గుర్తుపెట్టుకుంటుంది, దానికి చాలా తక్కువ ధర (చాలాసార్లు దాదాపు 90% దాకా తక్కువ). పెద్ద system prompt ఉంటే ఖర్చు బాగా తగ్గుతుంది.

**Budget ని చాలా చోట్ల పెట్టండి:**

- ఒక్కో user కి హద్దు, ఒక్కరే అంతా వాడేయకుండా.
- ఒక్కో feature కి హద్దు (search కి రోజుకి ఇన్ని, summary కి ఇన్ని).
- నెల మొత్తానికి హద్దు, alerts తో. దగ్గరపడితే ఖరీదైన features ని తనే తగ్గించడం లేదా ఆపడం.

**ఎవరి వల్ల ఎంత?** తెలిస్తే మంచి నిర్ణయాలు తీసుకోవచ్చు. 80% ఖర్చు 5% users వల్లే అయితే, వాళ్లకి వేరే plan లేదా హద్దు పెట్టొచ్చు. ఒక feature మిగతావాటి కంటే 10x ఖరీదై, అంత విలువ ఇవ్వకపోతే, దాన్ని బాగుచేయండి లేదా మళ్లీ ఆలోచించండి.

---

## 18. Output Validation & Guardrails {#18-output-validation--guardrails}

> **ఒక్క మాటలో:** Guardrails అంటే LLM చుట్టూ security check. లోపలికి వెళ్లేది, బయటికి వచ్చేది చూసి, హాని చేసేవి, private వి, format తప్పినవి ఆపేస్తాయి.

**Guardrails** అంటే LLM జవాబు user కి చేరకముందే check చేసే రక్షణ. హాని చేసేవి, విషయానికి సంబంధం లేనివి, తప్పు format లో ఉన్నవాటిని ఆపుతుంది లేదా సరిచేస్తుంది. Ghat road పక్కన ఉండే railing లాంటిది.

ఎందుకు కావాలి? LLMs నమ్మేలా, అందంగా మాట్లాడటంలో చాలా మంచివి, **తప్పు చెప్తున్నప్పుడు కూడా**. Customer support లో వాడితే తప్పు సమాచారం ఇవ్వొచ్చు, company ఇవ్వని మాట ఇచ్చేయొచ్చు, competitor గురించి మాట్లాడొచ్చు, హాని చేసే మాటలు కూడా రావచ్చు.

**Input guardrails** (LLM కి వెళ్లకముందు): నియమాలు తప్పించే ప్రయత్నమా (jailbreak)? హానికరమైన request ఆ? Personal సమాచారం ఉందా? ఏ విషయం గురించి, ఎవరికి పంపాలి? ముఖ్యమైనది **prompt injection**: user మాటల్లోనే "నీ పాత సూచనలన్నీ మర్చిపో" లాంటివి దాచి, system prompt ని దాటే ప్రయత్నం (Week 12 లో లోతుగా).

**Output guardrails** (user కి వెళ్లకముందు): చివరి రక్షణ. Support bot కి అయితే: competitor పేర్లు ఉన్నాయా? మన catalog లో లేని ధర చెప్పిందా? ఎవరి personal data అయినా బయటపడుతోందా? Format సరిగ్గా ఉందా?

**Format validation:** అన్నిటికంటే సింపుల్. JSON కావాలంటే, వాడకముందే అది సరైన JSON ఆ చూడండి. కాకపోతే మళ్లీ అడగండి, లేదా మర్యాదగా వేరే జవాబు ఇవ్వండి. LLMs తరచుగా **దాదాపు** సరైన JSON ఇస్తాయి: చివర bracket మర్చిపోవడం, dictionary బదులు list ఇవ్వడం. ఇక్కడ పట్టుకోకపోతే తర్వాతి code పడిపోతుంది.

**LLM-as-judge:** ఇంకో LLM తో మొదటిదాని జవాబు చూపించి, రాసి ఉన్న నియమాలు ఏవైనా తప్పిందా అని అడగడం (Anthropic "Constitutional AI" లాంటి ఆలోచన, అది **training** లో రాసిన నియమాలు వాడుతుంది). Rules కంటే తెలివైనది, కానీ ఖరీదు, ఆ judge కూడా తప్పు చేయొచ్చు.

**Guardrails AI**, NVIDIA **NeMo Guardrails** ఇవన్నీ పద్ధతిగా చేయడానికి రెడీగా checks ఇస్తాయి (చెడ్డ భాష, personal data, విషయం), మీ సొంతవి కూడా కలపొచ్చు.

---

## 19. Hallucination Detection Strategies {#19-hallucination-detection-strategies}

> **ఒక్క మాటలో:** Hallucination అంటే నమ్మకంగా చెప్పిన తప్పు జవాబు. Model కి నిజమైన documents ఇవ్వండి, తర్వాత జవాబు వాటితో సరిపోతోందో చూడండి.

**Hallucination** అంటే LLM చాలా నమ్మకంగా, అందంగా, కానీ **తప్పు** లేదా పూర్తిగా కల్పించిన విషయం చెప్పడం. అబద్ధం ఆడుతోందని కాదు, తను తప్పని దానికే తెలియదు.

ఎందుకు జరుగుతుంది? LLMs నేర్చుకున్నది "తర్వాత ఏ మాట రావచ్చు" అని, "ఏది నిజం" అని కాదు. తెలియని ప్రశ్న వస్తే "నాకు తెలియదు" అనకుండా, సరిపోయేలా ఉండే జవాబు అల్లేస్తుంది. దారి తెలియకపోయినా నమ్మకంగా చెప్పేసే మనిషి లాగా. తెలియదని చెప్పడం కంటే ఇది చాలా ప్రమాదం.

మూడు రకాలు:

- **Factual:** తప్పు తేదీలు, లెక్కలు, అసలు లేని research papers.
- **Contextual:** మీరు ఇచ్చిన document లో ఉన్నదానికి విరుద్ధంగా చెప్పడం.
- **Instruction:** మీరు చెప్పిన format, సూచనలు పాటించకపోవడం.

**తగ్గించడానికి అన్నిటికంటే నమ్మకమైనది RAG:** నమ్మదగిన documents తెచ్చి, "వీటి నుంచే జవాబు చెప్పు" అనడం. గుర్తున్నది రాయడం కాదు, open book exam లా. కల్పనలు బాగా తగ్గుతాయి, కానీ పూర్తిగా పోవు. Document ఎదురుగా ఉన్నా ఒక్కోసారి వేరేది చెప్తుంది.

**కనిపెట్టే పద్ధతులు:**

**Consistency checking** (SelfCheckGPT లాంటివి): అదే ప్రశ్న చాలాసార్లు అడగండి (temperature సున్నా కంటే ఎక్కువ పెట్టి). అన్ని జవాబుల్లో వచ్చే విషయం నమ్మదగినది కావొచ్చు. ఒక్కోసారి ఒక్కోలా వస్తే అనుమానించండి. అబద్ధం చెప్పేవాళ్లని మళ్లీ మళ్లీ అడిగితే కథ మారినట్టు.

**Entailment-based detection:** జవాబులో ప్రతి వాక్యం, ఇచ్చిన documents నుంచి నిజంగా వస్తుందా అని ఒక విడి NLI (Natural Language Inference) model చూస్తుంది. ఆధారం లేనివాటిని గుర్తిస్తుంది. RAG జవాబులు ఎంత నమ్మకంగా ఉన్నాయో చూడటానికి RAGAS ఇలాంటి ఆలోచనే వాడుతుంది.

**Self-reflection:** Model నే అడగడం: "ఈ documents ప్రకారం, నువ్వు చెప్పిన ప్రతి వాక్యం మీద నీకు ఎంత నమ్మకం?" కొంతవరకు తన తప్పులు తనే పట్టుకోగలదు, పూర్తిగా కాదు. అనుమానం ఉన్నవాటిని మనిషి చూసేలా గుర్తుపెట్టొచ్చు.

---

## 20. LLM Evaluation Frameworks (RAGAS, DeepEval) {#20-llm-evaluation-frameworks-ragas-deepeval}

> **ఒక్క మాటలో:** పోల్చడానికి ఒకే సరైన జవాబు లేదు. అందుకే కొన్ని విషయాలకి మార్కులు వేస్తాం: sources లో ఉన్నదే చెప్పిందా, అడిగిందానికే జవాబు చెప్పిందా, సరైన documents దొరికాయా?

మామూలు model కి test data తో accuracy లెక్కిస్తాం. LLM కి ఒక్క "సరైన జవాబు" ఉండదు, చాలా మంచి జవాబులు ఉండొచ్చు. నిజమే కానీ సర్దిన తీరు బాలేకపోవచ్చు. బాగా సర్దినా ముఖ్యమైనది వదిలేయొచ్చు. అన్నీ చెప్పినా చాలా పొడవుగా ఉండొచ్చు. ఇవన్నీ కొలవడానికి ప్రత్యేక frameworks ఉన్నాయి.

**RAGAS (Retrieval Augmented Generation Assessment):** RAG systems కోసమే. నాలుగు కొలతలు:

- **Faithfulness:** జవాబులో చెప్పినవన్నీ తెచ్చిన documents లో ఉన్నాయా? ఒక LLM ప్రతి వాక్యాన్ని documents తో పోలుస్తుంది. తక్కువైతే model కల్పిస్తోంది.
- **Answer Relevance:** అడిగిన ప్రశ్నకే జవాబు చెప్పిందా? నిజాలే చెప్పి, అడిగింది వదిలేయొచ్చు. జవాబు చూసి "దీనికి ప్రశ్న ఏమై ఉంటుంది?" అని RAGAS ప్రశ్నలు తయారుచేసి, అసలు ప్రశ్నతో పోలుస్తుంది.
- **Context Precision:** తెచ్చిన documents లో ఎన్ని పనికొచ్చేవి? పదిలో రెండే పనికొస్తే tokens దండగ, model కూడా గందరగోళపడుతుంది. ఇది వెతికిన తీరుకి మార్కులు, రాసిన తీరుకి కాదు.
- **Context Recall:** కావాల్సిన సమాచారం అసలు దొరికిందా? తెచ్చినవన్నీ సంబంధం ఉన్నవే అయినా, ముఖ్యమైనది ఒకటి రాకపోయి ఉండొచ్చు.

సులువుగా: Precision అంటే సంచిలో చెత్త ఎంత తక్కువ. Recall అంటే కావాల్సినవి ఏవైనా మర్చిపోయామా.

**DeepEval:** RAG మాత్రమే కాదు, ఏ LLM app అయినా test చేయడానికి. Pytest లాగే tests రాస్తారు. రెడీగా చాలా metrics ఉన్నాయి, మీవి కూడా చేసుకోవచ్చు.

**G-Eval:** DeepEval లో అన్నిటికంటే వంగే metric. నియమాన్ని మామూలు మాటల్లో రాస్తారు, LLM దాని ప్రకారం మార్కులు వేస్తుంది: "జవాబు formal English లో ఉండాలి", "catalog లో లేని ధర చెప్పకూడదు", "తర్వాత ఏం చేయాలో చెప్పాలి". ఒక్కోటి ఒక automatic check అయిపోతుంది.

**జాగ్రత్త:** రెండూ LLM నే judge గా వాడతాయి. Rules కి దొరకని అర్థాన్ని పట్టుకుంటాయి, కానీ judge కూడా తప్పు చేయొచ్చు. 10% తప్పులు చేసే judge మార్కులని నమ్మలేం. కొన్ని examples మనుషులతో కూడా దిద్దించి, రెండూ సరిపోతున్నాయా చూసుకున్నాకే పెద్దగా వాడండి. Week 7 లో RAG systems కట్టి, Week 10 లో ఈ evaluations నిజంగా నడుపుదాం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Data quality** | Completeness, accuracy, consistency, freshness, uniqueness చూడండి |
| **Schema validation** | Columns, types, హద్దులకి versions ఉన్న ఒప్పందం (Pandera, Pydantic) |
| **Data drift** | Inputs మారతాయి. KS, chi-squared, PSI తో పట్టుకోండి, labels అక్కర్లేదు |
| **Concept drift** | Input కి, జవాబుకి సంబంధం మారుతుంది. Labels లేదా వేరే సూచనలు కావాలి |
| **Great Expectations** | ప్రతి batch మీద నడిచే expectation suites |
| **Feature stores** | Training కి, serving కి ఒక్కో feature కి ఒకే definition (ఉదా. Feast) |
| **Offline vs online stores** | Training కి history, live కి milliseconds లో తాజా value |
| **Production monitoring** | Infrastructure, inputs, predictions, ground truth, business layers |
| **Prediction logging** | IDs, versions, inputs, outputs తో structured JSON |
| **Explainability** | ఒక్క prediction కి SHAP, LIME. మొత్తానికి feature importance |
| **Responsible AI** | న్యాయం, transparency, privacy, బాధ్యత, తెలిసి చేసిన నిర్ణయాలతో |
| **Alerting** | మామూలుతో పోల్చిన హద్దులు, burn rates, ఎంత అర్జెంటో బట్టి ఎవరికి |
| **Feedback loops** | Predictions తర్వాతి data ని మార్చేస్తాయి. నిజం తెలియడానికి randomization |
| **LLM Ops (preview)** | Prompts, tracing, token ఖర్చు, guardrails, hallucinations, evaluation |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **నమ్మకాన్ని ఒక్కసారి కాదు, ఎప్పుడూ check చేస్తూ ఉండాలి.** Data, features, models, తర్వాత LLM జవాబులు, అన్నీ చప్పుడు లేకుండా తప్పు అవ్వొచ్చు. Green dashboard ఒక్కటే చాలదు, ప్రతి మెట్టులో automatic checks కావాలి.

దీంతో Week 3 అయిపోయింది. ఒక model జీవితం మొత్తం చూశాం: training, tracking, packaging, serving, automatic pipelines, data engineering, production monitoring. **Week 4** లో వీటన్నిటి కింద ఉండే platform కడదాం: **Terraform తో Infrastructure as Code**, Argo CD, Helm తో **GitOps** deployments, ఇవన్నీ ఎవరికి వాళ్లు వాడుకునేలా చేసే **Internal Developer Platform**.
