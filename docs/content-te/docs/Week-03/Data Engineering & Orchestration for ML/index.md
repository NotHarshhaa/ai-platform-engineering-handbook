---
title: "Data Engineering & Orchestration for ML"
description: "ML కి నమ్మదగిన data ఎలా అందించాలి: lakehouse, Spark, dbt, Kafka, Airflow, మళ్లీ నడిపినా తేడా రాని pipelines, leakage లేని features."
weight: 35
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో training ని automate చేశాం. కానీ ప్రతి training pipeline ఒక అమాయకమైన step తో మొదలవుతుంది: *data load చేయి*. ఆ data ఎక్కడి నుంచి వస్తుంది? ఎవరు సిద్ధం చేస్తారు? నిన్న రాత్రి job fail అయితే ఏమవుతుంది?

Hotel కి సరుకు ఎలా వస్తుందో ఊహించుకోండి. తినేవాళ్లకి chef (model) మాత్రమే కనిపిస్తారు. వెనక పొలాలు, lorries, cold storage, ఒక timetable ఉంటాయి. చేపలు ఆలస్యంగా వచ్చినా, పాడై వచ్చినా, ప్రపంచంలో గొప్ప chef కూడా ఆ సాయంత్రాన్ని కాపాడలేరు.

```text
sources ──► ingest ──► store raw ──► clean ──► features ──► train / predict
(apps, databases,       (bronze)     (silver)    (gold)
 events, partners)
     └────────────── an orchestrator runs each step, in order, every day ──────────────┘
```

ఈ page ఆ వెనక ఉన్న ప్రపంచం గురించి:

| Sections | విషయం |
|---|---|
| 1–3 | Data ఎక్కడ ఉంటుంది, ఎలా సర్దుతారు |
| 4–5 | Batch, streaming tools: Spark, dbt, Kafka |
| 6–7 | సమయానికి నడపడం: Airflow తో orchestration |
| 8–9 | సరిగ్గా చేయడం: మళ్లీ నడిపినా తేడా రాకపోవడం, leakage లేని features |

---

## 1. Where Data Lives {#1-where-data-lives}

| Storage | దేనిలాంటిది? | Examples | దేనికి మంచిది? |
|---|---|---|---|
| **Operational database** | Shop లో cash counter | PostgreSQL, MySQL | App నడపడం |
| **Data warehouse** | చక్కగా సర్దిన library | BigQuery, Snowflake, Redshift | SQL తో analysis |
| **Data lake** | పెద్ద godown | S3, GCS, Blob లో files | ఏ రకం file అయినా, చవకగా |
| **Lakehouse** | Librarian ఉన్న godown | Delta Lake, Apache Iceberg | నమ్మదగిన tables లా ప్రవర్తించే files |

**App నడిచే live database నుంచి ఎప్పుడూ నేరుగా train చేయకండి.** ఒక్క బరువైన query నిజమైన app ని slow చేసేస్తుంది. రద్దీ సమయంలో cash counter దగ్గర నిలబడి సంవత్సరం లెక్కలు అడిగినట్టు. ముందు data ని బయటికి copy చేసుకోండి.

### Parquet {#parquet}

Data lakes లో tables ని మామూలుగా **Parquet** files గా పెడతారు. CSV ఒక్కో row ని text గా దాస్తుంది. Parquet **ఒక్కో column ని** కలిపి, కుదించి, types తో దాస్తుంది. 200 columns లో 3 కావాలంటే, ఆ 3 మాత్రమే చదువుతుంది. చాలాసార్లు ఎన్నో రెట్లు fast, చిన్నది కూడా.

### Lakehouse ఏం కలుపుతుంది? {#what-a-lakehouse-adds}

ఊరికే Parquet files ఉన్న folder తో సమస్యలు ఉన్నాయి: సగం files రాశాక job పడిపోతే? **Iceberg**, **Delta Lake** లాంటివి ఇవి కలుపుతాయి:

- **Transactions:** చదివేవాళ్లకి మార్పు మొత్తం కనిపిస్తుంది, లేదా అసలు కనిపించదు. సగం ఎప్పుడూ కనిపించదు.
- **Safe schema మార్పులు:** మొత్తం మళ్లీ రాయకుండానే column కలపొచ్చు, పేరు మార్చొచ్చు.
- **Time travel:** ఒక తేదీన table **ఎలా ఉందో** అలాగే చదవొచ్చు. ML లో దీని అర్థం, పాత model ఏ data తో train అయిందో సరిగ్గా అదే తిరిగి తెచ్చుకోవచ్చు (పాత versions ఉంచినంతకాలం).

### Why columns beat rows for analysis {#why-columns-beat-rows-for-analysis}

200 columns, 100 GB ఉన్న payments table తీసుకుందాం. మీకు **ఒక్క** column average కావాలి.

- **Row by row (CSV):** ప్రతి row లో amount దాకా వెళ్లాలంటే చుట్టూ ఉన్నవన్నీ చదవాలి: మొత్తం 100 GB.
- **Column by column (Parquet):** amounts అన్నీ పక్కపక్కనే ఉంటాయి. ఆ ఒక్క ముక్క, దాదాపు 0.5 GB చదివి మిగతాది వదిలేయండి.

ఒకేలాంటి values పక్కపక్కనే ఉంటే బాగా compress అవుతాయి కూడా. "IN, IN, IN, US, US" ని "3 × IN, 2 × US" గా దాచొచ్చు. అందుకే అదే CSV కంటే Parquet files చాలాసార్లు ఎన్నో రెట్లు చిన్నగా ఉంటాయి.

App database దీనికి ఉల్టా చేస్తుంది, దానికి మంచి కారణం ఉంది. ఒక order తెరిస్తే దాని **అన్ని** columns ఒకేసారి కావాలి. అంటే: shop నడపడానికి rows, దాన్ని అర్థం చేసుకోవడానికి columns.

### Split files by day {#split-files-by-day}

Lakes లో files ని మామూలుగా `payments/day=2026-03-15/` లాంటి folders లో పెడతారు. దీన్ని **partitioning** అంటారు. ఒక రోజు కావాలంటే మూడేళ్ల files బదులు ఒక్క folder తెరిస్తే చాలు. మీరు ఎక్కువగా filter చేసే column ఎంచుకోండి, అది దాదాపు ఎప్పుడూ date ఏ. మరీ చిన్నగా విడగొట్టకండి: customer కి ఒక folder పెడితే లక్షల చిన్న files వస్తాయి, చదవడం కంటే తెరవడానికే ఎక్కువ సమయం పడుతుంది.

---

## 2. Bronze, Silver, Gold {#2-bronze-silver-gold}

చాలా teams data ని మెట్టు మెట్టుగా బాగుచేస్తాయి:

| Layer | ఏం ఉంటుంది? | Rule |
|---|---|---|
| **Bronze** | వచ్చిన data వచ్చినట్టే | ఎప్పుడూ మార్చకండి. ఇదే మీ "undo" button |
| **Silver** | శుభ్రం చేసినది, duplicates లేవు, types సరైనవి | ప్రతిదానికీ నమ్మదగిన ఒకే version |
| **Gold** | వాడటానికి రెడీ: features, reports | ఒక్క పని కోసం తయారుచేసింది |

బియ్యం లాగా: పొలం నుంచి వచ్చిన వడ్లు (bronze), శుభ్రం చేసిన బియ్యం (silver), వండిన అన్నం (gold).

Raw data ఎందుకు ఉంచాలి? ఎప్పుడో ఒకరోజు మీ cleaning code లో bug దొరుకుతుంది. Bronze ఉంటే code సరిచేసి మళ్లీ నడిపితే చాలు. లేకపోతే అసలు data ఎప్పటికీ పోయినట్టే.

### One payment's journey {#one-payments-journey}

ఒక్క payment ని మూడు layers లోంచి అనుసరిద్దాం:

| Layer | మీకు కనిపించేది |
|---|---|
| **Bronze** | `{"id":"p-91","amt":"1,250.00","ctry":"in","ts":"15/03/2026 23:58"}`, అదే line **రెండుసార్లు**, ఎందుకంటే phone మళ్లీ పంపింది |
| **Silver** | ఒకే row: `payment_id=p-91, amount=1250.00, country=IN, paid_at=2026-03-15 18:28 UTC` |
| **Gold** | **Customer** కి ఒక row: `payments_90d=14, average_amount_90d=310.50` |

Silver step లో ఎంత జరిగిందో చూడండి: text number అయింది, country code standard రూపంలోకి వచ్చింది, local time UTC అయింది, duplicate పోయింది. Payments వాడే ప్రతి team కి సరిగ్గా ఈ పనే కావాలి. Silver layer లేకపోతే ఐదు teams ఐదు రకాలుగా చేసి, తర్వాత ఎవరి revenue number సరైనదో వాదించుకుంటాయి.

Gold వేరు. అది **ఒక్క పని కోసం** తయారుచేసింది. ఒకే silver table నుంచి చాలా gold tables రావడం మామూలే, మంచిదే.

---

## 3. Data Contracts {#3-data-contracts}

Pipelines చాలాసార్లు ఎందుకు పాడవుతాయంటే, **ముందున్న** team ఎవరో "చిన్న" మార్పు చేశారు: column పేరు మార్చారు, లేదా cents ని dollars చేశారు.

**Data contract** అంటే data ఇచ్చేవాళ్లకి, వాడేవాళ్లకి మధ్య రాతపూర్వకమైన ఒప్పందం. పాలవాడు రోజూ ఆరు గంటలకి రెండు లీటర్లు ఇస్తానని రాసి ఇచ్చినట్టు:

```yaml
table: payments
owner: payments-team
freshness: updated by 02:00 UTC every day
columns:
  payment_id: { type: string, unique: true }
  amount:     { type: decimal, unit: USD, min: 0 }
  country:    { type: string, description: two-letter code }
changes: announce breaking changes 14 days ahead
```

దీన్ని **data ఇచ్చేవాళ్ల** CI లోనే automatic గా check చేయండి. అప్పుడు పాడుచేసే మార్పు ఎవరికీ చేరకముందే ఆగిపోతుంది. Data ని check చేసే Great Expectations లాంటి tools తర్వాత page లో ఉన్నాయి.

**Lineage** అంటే ఏది దేని నుంచి వచ్చిందో చెప్పే map: ఈ model ఆ feature వాడింది, అది ఆ tables నుంచి వచ్చింది. ఒక table తప్పని తెలిస్తే, ఏ models కి దెబ్బ తగిలిందో lineage చెప్తుంది. **OpenLineage** దీనికి ఎక్కువగా వాడే open standard.

### The change that broke nothing, and everything {#the-change-that-broke-nothing-and-everything}

Payments team `amount` ని dollars నుంచి cents కి మార్చింది. అర్థం ఉన్న మార్పే, వాళ్ల tests అన్నీ pass. ఆ రాత్రి మీ pipeline ఒక్క error లేకుండా నడిచింది. Column పేరు అదే, ఇంకా number ఏ. కానీ ఇప్పుడు fraud model కి $12 coffee, $1,200 లాగా కనిపిస్తోంది. పొద్దునకి వేల మంది మంచి customers ని block చేసేసింది.

ఏదీ **crash అవ్వలేదు**. Code problems కి, data problems కి తేడా ఇదే. అందుకే పైన contract లో రకం మాత్రమే కాదు, **unit** కూడా రాశాం.

Check కి కొన్ని lines చాలు. ఇది ఈరోజుని మామూలు రోజులతో పోలుస్తుంది:

```python
def check_amounts(amounts: list[float], usual_average: float) -> list[str]:
    problems = []
    average = sum(amounts) / len(amounts)
    if min(amounts) < 0:
        problems.append("negative amounts")
    if not 0.5 < average / usual_average < 2:
        problems.append(f"average is {average / usual_average:.0f}x the usual value")
    return problems

print(check_amounts([1200, 4500, 3100], usual_average=29))
# ['average is 101x the usual value']
```

మామూలు కంటే దాదాపు 100 రెట్లు అంటే "dollars cents అయ్యాయి" అనడానికి గుర్తు. Pipeline అక్కడే ఆపి, నిన్నటి features ఉంచుకుని, మనిషిని పిలవండి. తప్పు features కంటే కొంచెం పాత features ఎంతో మేలు.

---

## 4. Batch Processing {#4-batch-processing}

**Batch** అంటే చాలా data ని, ఒక సమయం పెట్టుకుని, ఒకేసారి process చేయడం. పనిచేసే **అతి చిన్న** tool ఎంచుకోండి:

| Data ఎంత? | Tool |
|---|---|
| Memory లో పడుతుంది | Pandas లేదా Polars |
| ఎక్కువే, కానీ ఒక machine disk లో పడుతుంది | **DuckDB** లేదా Polars |
| ఇప్పటికే warehouse లో ఉంది | SQL, **dbt** తో సర్ది |
| ఒక machine కి సరిపోదు | **Spark** |

చాలా teams అవసరం లేకుండానే Spark కి వెళ్లిపోతాయి. సరైన tool ఉంటే ఇప్పటి ఒక్క machine వందల GB చూసుకోగలదు.

### Spark {#spark}

**Spark** table ని **partitions** గా ముక్కలు చేస్తుంది, చాలా machines ఒక్కోటి కొన్ని ముక్కలు చూస్తాయి. పెద్ద పొలంలో పదిమంది కలిసి కోత కోసినట్టు:

```python
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("customer-features").getOrCreate()

payments = spark.read.parquet("s3://acme-lake/silver/payments/")

features = (
    payments
    .where(F.col("day").between("2026-01-01", "2026-03-31"))      # filter early
    .groupBy("customer_id")
    .agg(
        F.count("*").alias("payments_90d"),
        F.avg("amount").alias("average_amount_90d"),
    )
)

features.write.mode("overwrite").parquet("s3://acme-lake/gold/customer_features/snapshot=2026-03-31/")
```

Spark ప్రవర్తన అర్థం అవ్వడానికి రెండు విషయాలు చాలు:

- **ఇది బద్ధకంగా ఉంటుంది (lazy).** Result అడిగేదాకా (ఉదా. `write`) ఏమీ చేయదు. అప్పుడు మొత్తం చూసి, చవకైన దారి ఎంచుకుంటుంది.
- **Shuffles slow.** `groupBy` లేదా join చేస్తే data machines మధ్య తిరుగుతుంది. ఒక్క customer కి మిగతావాళ్ల కంటే లక్షల రెట్లు ఎక్కువ rows ఉంటే, ఒక machine మీదే పని అంతా పడుతుంది, మిగతావి ఖాళీగా కూర్చుంటాయి. దీన్ని **data skew** అంటారు.

### dbt {#dbt}

**dbt** లో ప్రతి table ని ఒక `SELECT` గా రాస్తారు. ఏది ముందు నడపాలో అదే కనిపెట్టి, నడిపి, results ని test చేస్తుంది:

```sql
-- models/silver/payments.sql
select
    payment_id,
    customer_id,
    cast(amount as decimal(12, 2)) as amount,
    paid_at
from {{ source('app', 'raw_payments') }}
where payment_id is not null
```

`source()`, `ref()` తో ఏ table దేని మీద ఆధారపడుతుందో dbt కి తెలుస్తుంది. మీ SQL కి కూడా మామూలు code లాగే version control, tests, documentation వస్తాయి.

### Seeing skew with numbers {#seeing-skew-with-numbers}

10 కోట్ల rows, 10 machines అనుకుందాం. సమానంగా పంచితే ఒక్కోదానికి కోటి rows, 5 నిమిషాల్లో అయిపోతుంది. కానీ ఒక పెద్ద customer, marketplace లాంటిది, 4 కోట్ల rows కలిగి ఉంది. `groupBy("customer_id")` ఒక customer rows అన్నిటినీ **ఒకే** machine కి పంపుతుంది.

తొమ్మిది machines దాదాపు 4 నిమిషాల్లో అయిపోతాయి. పదోదానికి 20 లేదా ఎక్కువ కావాలి. పది machines కి డబ్బు కడుతున్నారు, తొమ్మిది టీ తాగుతున్నాయి. Machines పెంచినా లాభం లేదు: ఆ slow దాని దగ్గర 4 కోట్ల rows అలాగే ఉంటాయి.

ఎలా కనిపెట్టాలి? Spark web page లో ఒక stage లో ఒక్క task మిగతావాటి కంటే చాలాసేపు నడుస్తుంది. పనికొచ్చేవి:

- **ముందే filter చేసి తగ్గించండి**, కదలాల్సిన data ఏ తగ్గుతుంది.
- **Data కదిలే ముందు ఒక్కో machine తన భాగం కలుపుకోనివ్వండి.** Counts, sums కి Spark తనే చేస్తుంది. "అన్నీ ఒక list లో పెట్టు" అంటే చేయలేదు.
- **ఆ పెద్ద customer ని విడిగా**, చిన్న job గా చేయండి.
- **Adaptive query execution on లో ఉంచండి.** కొత్త Spark లో అదే default, బాగా skew ఉన్న joins ని తనే విడగొడుతుంది.

### Do you need a cluster at all? {#do-you-need-a-cluster-at-all}

ఎంచుకునే ముందు లెక్కేయండి. 5 కోట్ల rows × 10 columns × 8 bytes = **4 GB**. Laptop లో పడుతుంది. Memory కంటే పెద్ద data ఉన్నా DuckDB disk వాడి పనిచేయగలదు. Cluster అంటే మొదలవ్వడానికి సమయం, ఖర్చు, fail అవ్వడానికి కొత్త దారులు. నిజంగా అవసరం ఉంటేనే తీసుకోండి.

---

## 5. Streaming {#5-streaming}

కొన్నిసార్లు రేపు అంటే చాలా ఆలస్యం. Fraud ని **ఇప్పుడే** పట్టుకోవాలి.

**Kafka** అంటే events వెళ్లే conveyor belt. Producers దాని మీద events పెడతారు, ఎంతమంది consumers అయినా తమ వేగంతో తాము చదువుకుంటారు:

```text
payment app ──► [ topic: payments ] ──► fraud features ──► online feature store
                                    └──► data lake (history for training)
```

| పదం | అర్థం |
|---|---|
| **Topic** | పేరున్న ఒక stream, ఉదా. `payments` |
| **Partition** | Topic లో ఒక ముక్క. వరుస ఒక partition **లోపల** మాత్రమే గ్యారంటీ |
| **Key** | ఏ partition కి వెళ్లాలో చెప్తుంది. ఒక customer events వరుస తప్పవు |
| **Consumer group** | చదివే పనిని పంచుకునే workers |
| **Lag** | Consumer ఎంత వెనకబడి ఉంది. **దీని మీద alert పెట్టండి** |

కొత్తవాళ్లకి ఆశ్చర్యం కలిగించే రెండు విషయాలు:

- **ఒకే event రెండుసార్లు రావచ్చు.** వచ్చినా నష్టం లేకుండా రాయండి (section 8).
- **Events ఆలస్యంగా రావచ్చు.** Signal లేని phone ఒక గంట తర్వాత పంపుతుంది. **Flink** లాంటి tools, event ఎప్పుడు **చేరింది** అని కాదు, ఎప్పుడు **జరిగింది** అని చూసి గుంపు చేస్తాయి, ఆలస్యంగా వచ్చేవాటి కోసం కొంత సమయం ఆగుతాయి.

### Batch ఆ, streaming ఆ? {#batch-or-streaming}

| ప్రశ్న | అవును అయితే |
|---|---|
| Data కొత్తగా ఉంటే **నిమిషాల్లో** నిర్ణయం మారుతుందా? | Streaming |
| నిన్నటి data సరిపోతుందా? | **Batch** |

Streaming కట్టడం, test చేయడం, బాగుచేయడం అన్నీ కష్టం. Batch తో మొదలుపెట్టండి. నిజంగా fresh గా ఉండాల్సిన features ని మాత్రమే streaming కి మార్చండి.

### Why events arrive twice {#why-events-arrive-twice}

ఒక్కో workers group ఎంతదాకా చదివిందో Kafka గుర్తుంచుకుంటుంది. ఆ స్థానాన్ని **offset** అంటారు. Worker రెండు పనులు చేస్తుంది: event ని process చేయడం, తర్వాత కొత్త offset చెప్పడం. ఈ రెండిటి **మధ్యలో** current పోయింది అనుకోండి. Worker తిరిగి వచ్చాక, Kafka కి పాత offset మాత్రమే తెలుసు, అదే event మళ్లీ ఇస్తుంది. దీన్ని **at-least-once** delivery అంటారు.

దీనికి మందు, రెండోసారి వచ్చినా ఏం కాకుండా చేయడం. ప్రతి event కి ID ఇచ్చి, అయిపోయినవి గుర్తుంచుకోండి:

```python
seen, total = set(), 0
for event in [{"id": "p1", "amount": 50}, {"id": "p2", "amount": 20}, {"id": "p1", "amount": 50}]:
    if event["id"] in seen:
        continue                     # already counted
    seen.add(event["id"])
    total += event["amount"]
print(total)                         # 70, not 120
```

నిజంగా `seen` ఒక database లో ఉంటుంది, మామూలుగా `UNIQUE` column గా. అప్పుడు restart అయినా పోదు.

### When does an hour end? {#when-does-an-hour-end}

"10:00 నుంచి 11:00 మధ్య payments" లెక్కపెట్టడం తేలిక అనిపిస్తుంది. కానీ 11:00 కి కొన్ని ఇంకా దారిలో ఉన్నాయి, tunnel లో ఉన్న phones నుంచి. వెంటనే గంట మూసేస్తే అవి మిస్. ఎప్పటికీ ఆగితే జవాబే రాదు. అందుకే stream processors మనం చెప్పినంతసేపు, 5 నిమిషాలు అనుకుందాం, ఆగి 11:05 కి window మూసేస్తాయి. ఆ కదిలే గీతని **watermark** అంటారు. ఇంకా ఆలస్యంగా వచ్చినవి వదిలేస్తారు, లేదా సవరణలుగా తీసుకుంటారు. ఇది **వ్యాపార** నిర్ణయం: ఇంకా పూర్తి number కోసం ఎంతసేపు ఆగొచ్చు?

---

## 6. Orchestration {#6-orchestration}

Linux లో ఉండే సింపుల్ scheduler `cron` తో jobs నడపొచ్చు. కానీ step 2 కి step 1 కావాలని cron కి తెలియదు. Fail అయితే తెలివిగా మళ్లీ try చేయదు. పోయిన మంగళవారం ఏం జరిగిందో చూపించదు.

**Orchestrator** steps ని సరైన వరుసలో నడుపుతుంది, fail అయితే మళ్లీ try చేస్తుంది, history చూపిస్తుంది. ఆ steps కలిసి ఒక **DAG** (directed acyclic graph) అవుతాయి. అంటే బాణాలు ముందుకే వెళ్తాయి, తిరిగి మొదటికి రావు, అంతే.

| Tool | దేనికి సరిపోతుంది? |
|---|---|
| **Airflow** | ఎక్కువమంది వాడేది. సమయానికి నడిచే data pipelines |
| **Dagster** | Tasks కాదు, తయారయ్యే data చుట్టూ కట్టింది. Testing బాగుంటుంది |
| **Prefect** | తేలిక, మామూలు Python |
| **Kubeflow Pipelines** | Kubernetes మీద ML steps containers గా (ముందు page) |
| **Argo Workflows** | Kubernetes మీద ఏ containers అయినా |

చాలామంది వాడే జోడీ: Airflow రోజూ **data** pipeline నడిపి, తర్వాత **training** కోసం ML pipeline ని మొదలుపెడుతుంది.

### One bad night, with and without an orchestrator {#one-bad-night-with-and-without-an-orchestrator}

మూడు cron jobs: 01:00 కి extract, 02:00 కి features, 03:00 కి train. నెలల తరబడి బాగానే ఉంది. ఒక రాత్రి extract slow అయ్యి 02:20 కి అయింది.

- **Cron తో:** features job 02:00 కి టైమ్ కి మొదలై, సగం data చదివి, success అంది. చెత్త features మీద training కూడా success. మూడు green lights, ఒక పాడైన model. గురువారం customer చెప్తే తెలిసింది.
- **Orchestrator తో:** features step గడియారం కోసం కాదు, extract **అయిపోవడం** కోసం ఆగుతుంది. అన్నీ 20 నిమిషాలు late, కానీ సరిగ్గా ఉన్నాయి. Extract fail అయితే మూడుసార్లు ప్రయత్నిస్తుంది, తర్వాత ఎవరికో message వెళ్తుంది, దాని తర్వాతవి ఏవీ నడవవు.

తేడా ఒక్క మాటలో: cron కి **టైమ్** ఎంతో తెలుసు, orchestrator కి ఏం **జరిగిందో** తెలుసు.

Orchestrator ని తేలిగ్గా ఉంచండి. బరువైన పని Spark, warehouse, లేదా Kubernetes job చేత చేయించాలి. Violin వాయించని conductor లాగా. Airflow worker లోపలే 50 GB నమిలితే, ఒక్క అత్యాశ task వల్ల company లోని మిగతా pipelines అన్నీ నెమ్మదిస్తాయి.

---

## 7. A Pipeline in Airflow {#7-a-pipeline-in-airflow}

```python
import pendulum
from airflow.sdk import dag, task


@dag(
    schedule="0 2 * * *",                                   # every day at 02:00
    start_date=pendulum.datetime(2026, 1, 1, tz="UTC"),
    catchup=False,                                          # don't run all the missed past days
    max_active_runs=1,
    default_args={"retries": 3, "retry_delay": pendulum.duration(minutes=5)},
    tags=["ml", "fraud"],
)
def fraud_features():

    @task
    def extract(ds: str | None = None) -> str:              # Airflow fills in ds: this run's date, "2026-03-15"
        path = f"s3://acme-lake/bronze/payments/day={ds}/"
        # copy that day's payments to `path`
        return path

    @task
    def validate(path: str) -> str:
        # raise an error if rows are missing or values are impossible
        return path

    @task
    def build_features(path: str, ds: str | None = None) -> str:
        output = f"s3://acme-lake/gold/fraud_features/day={ds}/"
        # read `path`, calculate the features, and replace `output`
        return output

    build_features(validate(extract()))


fraud_features()
```

ఇందులో గమనించాల్సినవి:

- **Functions ని పిలవడం graph ని తయారుచేస్తుంది.** ఆ క్షణంలో అవి నడవవు. Airflow తర్వాత నడుపుతుంది.
- **Tasks మధ్య వెళ్లేది file path, data కాదు.** Airflow ఈ చిన్న messages ని (**XComs** అంటారు) తన database లో పెడుతుంది. మొత్తం table ని ఇలా ఎప్పుడూ పంపకండి. Lorry సరుకుని post లో పంపరు, address రాసి పంపుతారు కదా.
- **Validation విడి step.** అది fail అయితే తర్వాతవి నడవవు, చెడ్డ data features దాకా వెళ్లదు.
- **తేదీ Airflow ఇస్తుంది** (`ds`), "ఈరోజు" కాదు. ఇది ఎందుకు అంత ముఖ్యమో తర్వాత section లో చూద్దాం.

సమయానికే కాదు, **data రాగానే** కూడా pipeline మొదలుపెట్టొచ్చు. ఆ feature పేరు **Assets** (Airflow 2 లో "Datasets" అనేవాళ్లు).

> ఈ example **Airflow 3** ది. పాత tutorials లో `airflow.decorators` నుంచి import చేస్తారు, అది Airflow 2 పద్ధతి.

### Which day is this run about? {#which-day-is-this-run-about}

ఈ ప్రశ్న నిజమైన bugs తెస్తుంది, మెల్లగా చూద్దాం. పైన pipeline March 16 న 02:00 కి మొదలవుతుంది. ఏ payments చూడాలి? March 16 వి కాదు: ఆ రోజుకి రెండు గంటలే అయింది. మీకు కావాల్సింది **నిన్న**, చివరి పూర్తి రోజు.

Airflow 3 లో మనలాంటి మామూలు cron schedule, run **మొదలైన** రోజు date ఇస్తుంది. అంటే `ds` = `2026-03-16`. దానికి ముందు పూర్తి రోజు కోసం tasks లోపల ఒక రోజు వెనక్కి వెళ్లండి:

```python
import pendulum

def day_to_process(ds: str) -> str:
    """The last complete day before this run's date."""
    return pendulum.parse(ds).subtract(days=1).to_date_string()

print(day_to_process("2026-03-16"))    # 2026-03-15
print(day_to_process("2026-03-01"))    # 2026-02-28
```

Paths కట్టేటప్పుడు `ds` బదులు `day_to_process(ds)` వాడండి. Result ఇప్పటికీ ఆ run date మీదే ఆధారపడుతుంది, అందుకే పాత రోజుని మళ్లీ run చేసినా సరిగ్గా వస్తుంది.

Airflow 2 లో ఇదే schedule తనంతట తానే **నిన్నటి** date ఇచ్చేది. పాత pipelines ని version 3 కి మారుస్తుంటే ముందు ఇది చూడండి. ఏ error లేకుండా ఒక రోజు తేడా వచ్చేస్తుంది. (`CronDataIntervalTimetable` ఎంచుకుంటే Airflow 3 కూడా పాత పద్ధతిలో పనిచేస్తుంది.)

### What a failure looks like {#what-a-failure-looks-like}

మంగళవారం సగం rows లేవని `validate` fail అయింది అనుకుందాం. Airflow 5 నిమిషాలు ఆగి మళ్లీ ప్రయత్నిస్తుంది, మూడుసార్ల దాకా. చిన్న network problems దీనితో పోతాయి. అయినా fail అయితే task ఎర్రగా మారుతుంది, `build_features` "upstream failed" అయ్యి అసలు నడవదు. మీరు source సరిచేసి, fail అయిన task మీద **Clear** నొక్కితే, అక్కడి నుంచే కొనసాగుతుంది. Extract మళ్లీ చేయదు. ఒక్క పెద్ద step కంటే చాలా చిన్న steps మేలు అనేది ఇందుకే.

---

## 8. Pipelines You Can Run Again {#8-pipelines-you-can-run-again}

Jobs fail అవుతాయి. మళ్లీ నడపాలి. కాబట్టి రెండుసార్లు నడిపినా, ఒకసారి నడిపినట్టే **అదే result** రావాలి. దీన్ని **idempotency** అంటారు. Lift button పదిసార్లు నొక్కినా lift ఒక్కసారే వస్తుంది కదా.

❌ `INSERT` మళ్లీ rows కలుపుతుంది. రెండోసారి నడిపితే sales రెట్టింపు అవుతాయి.

❌ Task లోపల `today()`: పోయిన సోమవారం job ఈరోజు మళ్లీ నడిపితే, తప్పు రోజు తీసుకుంటుంది.

✅ Orchestrator ఇచ్చిన తేదీ వాడి, **ఆ రోజు data మొత్తాన్ని మార్చేయండి**.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE daily_sales (day TEXT, shop TEXT, total REAL)")

def load_day(day, rows):
    with db:                                                       # both steps succeed, or neither
        db.execute("DELETE FROM daily_sales WHERE day = ?", (day,))
        db.executemany("INSERT INTO daily_sales VALUES (?, ?, ?)", [(day, *row) for row in rows])

rows = [("north", 120.0), ("south", 80.0)]
load_day("2026-03-15", rows)
load_day("2026-03-15", rows)                                       # run it again

print(db.execute("SELECT COUNT(*), SUM(total) FROM daily_sales").fetchone())   # (2, 200.0)
```

రెండుసార్లు నడిపాం, అయినా రెండే rows.

ఇలా రాస్తే **backfill** సులువు: bug సరిచేశాక, లేదా కొత్త feature కలిపాక, పాత తేదీలన్నిటికీ మళ్లీ నడపడం. ఒకేసారి ఎన్ని రోజులు నడపాలో హద్దు పెట్టండి, లేకపోతే ఈరోజు పని slow అవుతుంది.

**Pipelines ని కూడా ఒక product లాగే గమనించండి:**

| Check | ఏం పట్టుకుంటుంది? |
|---|---|
| **Freshness** | "ఆదివారం నుంచి table మారలేదు" |
| **Volume** | "ఈరోజు 200 rows మాత్రమే, మామూలుగా 50,000" |
| **Schema** | "ఒక column మాయమైంది" |
| **Values** | "20% amounts minus లో ఉన్నాయి" |

సున్నా rows తో pass అయిన job, fail అయిన job కంటే చెడ్డది. ఎందుకంటే ఎవరూ గమనించరు.

---

## 9. Features Without Time Travel {#9-features-without-time-travel}

ML data లో అందరూ చేసే అతి పెద్ద bug ఇది. March 10 న జరిగిన payment మీద fraud model train చేస్తున్నారు. కానీ దానికి customer వివరాలు **ఈరోజు ఎలా ఉన్నాయో** అవి కలిపారు. ఈరోజు record లో "fraud వల్ల account మూసేశాం" అని ఉంది. Testing లో model అద్భుతం, production లో పనికిరాదు. Exam రాసేటప్పుడు జవాబు పత్రం పక్కనే ఉన్నట్టు.

Rule: ప్రతి training example కి, **ఆ క్షణానికి** తెలిసినవి మాత్రమే వాడండి. దీన్నే **point-in-time join** అంటారు:

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
    CREATE TABLE labels (customer TEXT, event_time TEXT, is_fraud INTEGER);
    CREATE TABLE features (customer TEXT, valid_from TEXT, complaints INTEGER);
    INSERT INTO labels VALUES ('c1', '2026-03-10', 1);
    INSERT INTO features VALUES ('c1', '2026-03-01', 0), ('c1', '2026-03-20', 4);
""")

print(db.execute("""
    SELECT l.customer, l.event_time,
           (SELECT f.complaints FROM features f
            WHERE f.customer = l.customer AND f.valid_from <= l.event_time
            ORDER BY f.valid_from DESC LIMIT 1) AS complaints_then,
           (SELECT f.complaints FROM features f
            WHERE f.customer = l.customer
            ORDER BY f.valid_from DESC LIMIT 1) AS complaints_now
    FROM labels l
""").fetchone())
# ('c1', '2026-03-10', 0, 4)
```

March 10 న ఆ customer కి complaints **0**. జాగ్రత్త లేని join **4** అంటుంది, అది భవిష్యత్తు నుంచి వచ్చిన సమాచారం.

అందుకే features కి **history** కావాలి: పాత value మీద కొత్తది రాసేయకుండా, ఏ తేదీ నుంచి ఏ value నిజమో ఉంచండి. Feast లాంటి **feature store** (తర్వాత page) ఈ join మీ కోసం చేస్తుంది, production కి కూడా అవే features ఇస్తుంది.

### How a team discovers this bug {#how-a-team-discovers-this-bug}

మామూలుగా ఇలా జరుగుతుంది. Model offline లో 0.97 తెచ్చింది, అందరూ సంతోషం. Production లో బొమ్మా బొరుసా లాగా పనిచేస్తోంది. చివరికి ఎవరో **ఒక్క** customer ని చేతితో పోల్చారు: March 10 కి training table ఏం అంటోంది, ఆ రోజు live system నిజంగా ఏం చూసింది. రెండు rows కలవలేదు.

ఆ పోలిక launch కి **ముందే** చేయండి. 20 random training rows తీసుకుని, ఒక్కోదాన్ని raw history నుంచి మళ్లీ కట్టండి. గంటసేపు విసుగు పని, కానీ ML లో అందరి ముందూ తలదించుకునే failure ని ఆపుతుంది.

భవిష్యత్తు దాక్కునే మూడు చోట్లు:

| ఎక్కడ | ఉదాహరణ |
|---|---|
| **మీదనే రాసేసే tables** | `customers.status` ఈరోజు status చూపిస్తుంది, పోయిన నెలది ఎప్పుడూ కాదు |
| **అన్నిటి మీద మొత్తాలు** | "ఈ customer సగటు ఖర్చు", event *తర్వాత* చేసిన payments కూడా కలిపి |
| **ఆలస్యంగా వచ్చిన data** | March 9 తేదీ complaint, March 12 న చేరింది. March 10 న దాని సంగతి ఎవరికీ తెలియదు |

మూడోది అన్నిటికంటే మోసపూరితం. ప్రతి విషయానికీ **రెండు** dates దాచండి: ఎప్పుడు జరిగింది, **మీకు ఎప్పుడు తెలిసింది**. Training కి రెండోది వాడండి.

---

## 10. A Complete Picture {#10-a-complete-picture}

మన fraud model కి మొత్తం ఇలా ఉంటుంది:

```text
payment app ──► Kafka ──┬──► stream: "payments in the last 10 min" ──► online store ──► live model
                        │
                        └──► lake (bronze) ──► silver ──► gold features ──► training
                                     └── Airflow, daily at 02:00, with checks ──┘
```

Streaming లో **ఒక్క** feature మాత్రమే ఉంది, ఎందుకంటే అదొక్కటే fresh గా ఉండాలి. మిగతావన్నీ సింపుల్, చవకైన, రోజువారీ batch.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Warehouse, lake, lakehouse** | Library, godown, librarian ఉన్న godown |
| **Parquet** | Columns గా దాచే files: చిన్నవి, fast గా చదవొచ్చు |
| **Bronze, silver, gold** | Raw, శుభ్రం, రెడీ. Raw ని ఎప్పుడూ మార్చకండి |
| **Data contracts** | ముందు teams నుంచి surprises రాకుండా ఒప్పందాలు |
| **Spark** | ఒక machine కి సరిపోని data కి, అంతకు ముందు కాదు |
| **dbt** | Tests, version control ఉన్న SQL tables |
| **Kafka** | Events కి conveyor belt. Lag గమనించండి |
| **Orchestrator** | సరైన వరుస, retries, history తో |
| **Idempotency** | రెండుసార్లు నడిపినా ఒకసారి నడిపినట్టే |
| **Point-in-time join** | Model కి భవిష్యత్తు ఎప్పుడూ చూపించకండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Model కి తిండి పెట్టే pipeline ఎంత నమ్మదగినదో, model కూడా అంతే నమ్మదగినది.** ప్రతి step ని మళ్లీ నడిపినా తేడా రాకుండా రాయండి, data వెళ్తుండగా check చేయండి, సమయాన్ని గౌరవించండి.

తర్వాత **Data Validation & Monitoring** లో, models ని ఆరోగ్యంగా ఎలా ఉంచాలో లోతుగా చూద్దాం: data quality, drift, feature stores, production monitoring, explainability, responsible AI.
