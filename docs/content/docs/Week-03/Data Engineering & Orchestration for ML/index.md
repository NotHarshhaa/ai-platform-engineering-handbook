---
title: "Data Engineering & Orchestration for ML"
description: "Build reliable data pipelines for machine learning with lakehouses, Spark, dbt, Kafka, Airflow, safe re-runs, and point-in-time correct features."
weight: 35
toc: true
---

## The Big Picture First

On the previous page you automated training. But every training pipeline begins with an innocent-looking step: *load the data*. Where does that data come from, who prepares it, and what happens if last night's job failed?

A helpful analogy is a **restaurant supply chain**. Diners see the chef (the model). Behind the chef are farms, trucks, a cold store, and a schedule. If the fish arrives late, or spoiled, the best chef in the world can't save the evening.

```text
sources ──► ingest ──► store raw ──► clean ──► features ──► train / predict
(apps, databases,       (bronze)     (silver)    (gold)
 events, partners)
     └────────────── an orchestrator runs each step, in order, every day ──────────────┘
```

This page covers the supply chain:

| Sections | Topic |
|---|---|
| 1–3 | Where data lives, and how it's organized |
| 4–5 | Batch and streaming tools: Spark, dbt, Kafka |
| 6–7 | Running it on a schedule: orchestration with Airflow |
| 8–9 | Doing it correctly: safe re-runs, and features without leakage |

---

## 1. Where Data Lives

| Storage | Like… | Examples | Good for |
|---|---|---|---|
| **Operational database** | The shop's till | PostgreSQL, MySQL | Running the app |
| **Data warehouse** | A tidy library | BigQuery, Snowflake, Redshift | Analysis with SQL |
| **Data lake** | A huge storage unit | Files in S3, GCS, or Blob | Any kind of file, cheaply |
| **Lakehouse** | A storage unit with a librarian | Delta Lake, Apache Iceberg | Files that behave like reliable tables |

**Never train directly from the app's live database.** One heavy query can slow down the real product. Copy the data out first.

### Parquet

Data lakes usually store tables as **Parquet** files. CSV stores data row by row, as text. Parquet stores it **column by column**, compressed, with types included. If you need 3 columns out of 200, only those 3 are read. That's often many times faster and smaller.

### What a lakehouse adds

A folder of Parquet files has problems: what if a job crashes after writing half of them? Formats such as **Iceberg** and **Delta Lake** add:

- **Transactions:** readers see all of a change, or none of it.
- **Safe schema changes:** add or rename a column without rewriting everything.
- **Time travel:** read the table **as it was** on a date. For ML, that means you can reproduce the exact training data behind an old model (as long as old versions are kept).

---

## 2. Bronze, Silver, Gold

Most teams improve data in layers:

| Layer | Contains | Rule |
|---|---|---|
| **Bronze** | Raw data, exactly as it arrived | Never edit it. It's your "undo" button |
| **Silver** | Cleaned, without duplicates, with correct types | One trusted version of each thing |
| **Gold** | Ready to use: features, reports | Built for one purpose |

Why keep raw data? Because one day you'll find a bug in your cleaning code. With bronze, you fix the code and run it again. Without it, the original is gone forever.

---

## 3. Data Contracts

Pipelines often break because someone **upstream** made a harmless-looking change: a column renamed, or cents changed to dollars.

A **data contract** is a written agreement between the team that produces data and those who use it:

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

Check it automatically in **the producer's** CI pipeline, so a breaking change is stopped before it reaches anyone. The validation tools on the next page, such as Great Expectations, check the data itself.

**Lineage** is the map of what was built from what: this model used that feature, which came from those tables. When a table turns out to be wrong, lineage tells you which models are affected. **OpenLineage** is a common open standard for it.

---

## 4. Batch Processing

**Batch** means processing a lot of data at once, on a schedule. Choose the smallest tool that works:

| Data size | Tool |
|---|---|
| Fits in memory | Pandas or Polars |
| Larger, but fits on one machine's disk | **DuckDB** or Polars |
| Already in a warehouse | SQL, organized with **dbt** |
| Too big for one machine | **Spark** |

Many teams reach for Spark too early. A single modern machine can handle hundreds of gigabytes with the right tool.

### Spark

**Spark** splits a table into **partitions**, and many machines each process a few:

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

Two ideas explain most Spark behavior:

- **It's lazy.** Nothing runs until you ask for a result, such as `write`. Spark can then plan the cheapest way.
- **Shuffles are slow.** A `groupBy` or join moves data between machines. If one customer has a million times more rows than the others, one machine does nearly all the work while the rest wait. That's called **data skew**.

### dbt

**dbt** lets you write each table as one `SELECT`. It works out the order, runs them, and tests the results:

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

`source()` and `ref()` tell dbt how tables depend on each other. So your SQL gets version control, tests, and documentation, like any other code.

---

## 5. Streaming

Sometimes tomorrow is too late. Fraud must be caught **now**.

**Kafka** is like a conveyor belt of events. Producers put events on it, and any number of consumers read them at their own speed:

```text
payment app ──► [ topic: payments ] ──► fraud features ──► online feature store
                                    └──► data lake (history for training)
```

| Word | Meaning |
|---|---|
| **Topic** | A named stream, such as `payments` |
| **Partition** | A slice of a topic. Order is guaranteed **within** a partition |
| **Key** | Decides the partition, so one customer's events stay in order |
| **Consumer group** | Workers sharing the reading |
| **Lag** | How far behind a consumer is. **Alert on this** |

Two surprises for beginners:

- **The same event can arrive twice.** Design so that this does no harm (section 8).
- **Events can arrive late.** A phone without signal sends its events an hour later. Stream processors such as **Flink** group by when the event **happened**, and wait a set time for latecomers.

### Batch or streaming?

| Question | If yes |
|---|---|
| Does fresher data change the decision **within minutes**? | Streaming |
| Is yesterday's data good enough? | **Batch** |

Streaming is harder to build, test, and repair. Start with batch, and move only the features that truly need to be fresh.

---

## 6. Orchestration

You could run jobs with `cron`, the simple Linux scheduler. But cron doesn't know that step 2 needs step 1. It won't retry sensibly, and it won't show you what happened last Tuesday.

An **orchestrator** runs steps in the right order, retries failures, and shows the history. The steps form a **DAG** (directed acyclic graph), which just means arrows that never go round in a circle.

| Tool | Good fit |
|---|---|
| **Airflow** | The most widely used. Scheduled data pipelines |
| **Dagster** | Built around the data produced, not the tasks. Strong testing |
| **Prefect** | Light, ordinary Python |
| **Kubeflow Pipelines** | ML steps as containers on Kubernetes (previous page) |
| **Argo Workflows** | Any containers on Kubernetes |

A common combination: Airflow runs the daily **data** pipeline, then starts an ML pipeline for **training**.

---

## 7. A Pipeline in Airflow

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

What to notice:

- **Calling the functions builds the graph.** They don't run at that moment. Airflow runs them later.
- **Tasks pass file paths, not data.** Airflow stores these small messages (called **XComs**) in its database. Never send a whole table that way.
- **Validation is its own step.** If it fails, later steps don't run, so bad data never reaches your features.
- **The date comes from Airflow** (`ds`), not from "today". The next section explains why that's so important.

Airflow can also start a pipeline **when data arrives** instead of at a fixed time. This feature is called **Assets** (known as "Datasets" in Airflow 2).

> This example uses **Airflow 3**. Older tutorials import from `airflow.decorators`, which is the Airflow 2 style.

---

## 8. Pipelines You Can Run Again

Jobs fail. You'll need to run them again, so running twice must give the **same result** as running once. This is called **idempotency**.

- ❌ `INSERT` adds the rows again, so a second run doubles your sales.
- ❌ `today()` inside a task: re-running last Monday's job uses the wrong day.
- ✅ **Replace the whole day**, using the date given by the orchestrator.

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

Two runs, but still two rows.

With safe re-runs, a **backfill** becomes easy: run the pipeline for past dates, after fixing a bug or adding a feature. Limit how many days run at once, or the backfill may slow down today's work.

**Watch your pipelines like a product:**

| Check | Catches |
|---|---|
| **Freshness** | "The table hasn't been updated since Sunday" |
| **Volume** | "Only 200 rows today; normally 50,000" |
| **Schema** | "A column disappeared" |
| **Values** | "20% of amounts are negative" |

A job that succeeds with zero rows is worse than one that fails, because nobody notices.

---

## 9. Features Without Time Travel

This is the most common serious bug in ML data. You train a fraud model on a payment from 10 March, but join it to the customer's details **as they are today**. Today's record says "account closed for fraud." The model looks brilliant in testing, and useless in production.

The rule: for each training example, use only what was known **at that moment**. This is a **point-in-time join**:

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

On 10 March the customer had **0** complaints. The careless join says **4**, which is information from the future.

This is why features need **history**: keep the date each value became true, rather than overwriting it. A **feature store** such as Feast (next page) does this join for you, and gives production the same feature definitions.

---

## 10. A Complete Picture

For our fraud model:

```text
payment app ──► Kafka ──┬──► stream: "payments in the last 10 min" ──► online store ──► live model
                        │
                        └──► lake (bronze) ──► silver ──► gold features ──► training
                                     └── Airflow, daily at 02:00, with checks ──┘
```

Only **one** feature is streamed, because only that one needs to be fresh. Everything else is simple, cheap, daily batch.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Warehouse, lake, lakehouse** | A library, a storage unit, and a storage unit with a librarian |
| **Parquet** | Column-based files: small, and fast to read |
| **Bronze, silver, gold** | Raw, clean, ready to use. Never edit the raw data |
| **Data contracts** | Agreements that stop surprises from upstream |
| **Spark** | For data too big for one machine, and not before |
| **dbt** | SQL tables with tests and version control |
| **Kafka** | A conveyor belt of events. Watch the lag |
| **Orchestrator** | The right order, with retries and history |
| **Idempotency** | Running twice gives the same result as once |
| **Point-in-time join** | Never let a model see the future |

The key idea: **a model is only as reliable as the pipeline that feeds it.** Make each step safe to repeat, check the data as it flows, and respect time.

Next, in **Data Validation & Monitoring**, we'll go deeper into the "keep it healthy" side: data quality, drift, feature stores, monitoring models in production, explainability, and responsible AI.
