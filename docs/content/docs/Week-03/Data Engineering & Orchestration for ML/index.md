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

### Why columns beat rows for analysis

Take a payments table with 200 columns and 100 GB of data. You need the average of **one** column.

- **Row by row (CSV):** to get to the amount in each row, the computer has to read everything around it: all 100 GB.
- **Column by column (Parquet):** all the amounts are stored next to each other. Read that one piece, about 0.5 GB, and skip the rest.

Similar values next to each other also compress very well. "IN, IN, IN, US, US" can be stored as "3 × IN, 2 × US". That's why Parquet files are often several times smaller than the same CSV.

The app's database does the opposite, and for good reason. When you open one order, you need **all** of its columns at once. So: rows for running the shop, columns for studying it.

### Split files by day

Lakes usually sort files into folders, such as `payments/day=2026-03-15/`. This is called **partitioning**. A query for one day opens one folder instead of three years of files. Choose the column you filter by most, which is nearly always the date. And don't split too finely: a folder for each customer gives you millions of tiny files, and opening them takes longer than reading them.

---

## 2. Bronze, Silver, Gold

Most teams improve data in layers:

| Layer | Contains | Rule |
|---|---|---|
| **Bronze** | Raw data, exactly as it arrived | Never edit it. It's your "undo" button |
| **Silver** | Cleaned, without duplicates, with correct types | One trusted version of each thing |
| **Gold** | Ready to use: features, reports | Built for one purpose |

Why keep raw data? Because one day you'll find a bug in your cleaning code. With bronze, you fix the code and run it again. Without it, the original is gone forever.

### One payment's journey

Follow one payment through the three layers:

| Layer | What you'd see |
|---|---|
| **Bronze** | `{"id":"p-91","amt":"1,250.00","ctry":"in","ts":"15/03/2026 23:58"}`, and the same line **twice**, because the phone sent it again |
| **Silver** | One row: `payment_id=p-91, amount=1250.00, country=IN, paid_at=2026-03-15 18:28 UTC` |
| **Gold** | One row for the **customer**: `payments_90d=14, average_amount_90d=310.50` |

Look at how much happened in the silver step: the text became a number, the country code got its standard form, the local time became UTC, and the duplicate disappeared. Every team that uses payments needs exactly this work. Without a silver layer, five teams would each do it slightly differently, and then argue about whose revenue number is right.

Gold is different. It's made **for one purpose**, so having several gold tables built from the same silver table is normal and healthy.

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

### The change that broke nothing, and everything

A payments team switches `amount` from dollars to cents. It's a sensible change, and their own tests pass. That night, your pipeline runs without a single error. The column has the same name and it's still a number. But now the fraud model sees a $12 coffee as $1,200, and blocks thousands of good customers by morning.

Nothing **crashed**. That's what makes data problems different from code problems, and why the contract above records the **unit**, not only the type.

A check needs only a few lines. This one compares today with what's normal:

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

About 100 times the usual value is the typical fingerprint of "dollars became cents". Stop the pipeline there, keep yesterday's features, and call a person. Slightly old features are far better than wrong ones.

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

### Seeing skew with numbers

Say you have 100 million rows and 10 machines. In a fair split, each one gets 10 million rows and finishes in 5 minutes. But one big customer, a marketplace, owns 40 million of those rows, and `groupBy("customer_id")` sends all rows of one customer to the **same** machine.

Nine machines finish in about 4 minutes. The tenth needs 20 or more. You're paying for ten, and nine are drinking tea. Adding machines doesn't help: the slow one still has its 40 million rows.

How do you notice it? In Spark's web page, one task in a stage runs far longer than the rest. What helps:

- **Filter and shrink first**, so less data has to move at all.
- **Let Spark add up each machine's part before moving the data.** For counts and sums, it does this by itself. For "collect everything into a list", it can't.
- **Handle the giant customer separately**, as its own small job.
- **Keep adaptive query execution on.** It's the default in modern Spark, and it splits badly skewed joins automatically.

### Do you need a cluster at all?

Count before you choose. 50 million rows × 10 columns × 8 bytes is **4 GB**. That fits on a laptop. DuckDB can also work with data larger than memory, using the disk. A cluster adds starting time, cost, and many new ways to fail, so let it earn its place.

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

### Why events arrive twice

Kafka remembers how far each group of workers has read. That position is called the **offset**. A worker does two things: process the event, then report the new offset. Now imagine the power fails **between** the two. When the worker comes back, Kafka only knows the old offset, so it hands over the same event again. This is called **at-least-once** delivery.

The cure is to make the second time harmless. Give every event an ID, and remember the ones you've handled:

```python
seen, total = set(), 0
for event in [{"id": "p1", "amount": 50}, {"id": "p2", "amount": 20}, {"id": "p1", "amount": 50}]:
    if event["id"] in seen:
        continue                     # already counted
    seen.add(event["id"])
    total += event["amount"]
print(total)                         # 70, not 120
```

In real life, `seen` lives in a database, usually as a `UNIQUE` column, so that it survives a restart.

### When does an hour end?

Counting "payments between 10:00 and 11:00" sounds easy. But at 11:00 some of them are still on their way, from phones in tunnels. Close the hour at once, and you miss them. Wait forever, and you never get an answer. So stream processors wait for a chosen time, say 5 minutes, and close the window at 11:05. That moving line is called a **watermark**. Later events are dropped, or handled as corrections. It's a **business** choice: how much waiting is a more complete number worth?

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

### One bad night, with and without an orchestrator

Three cron jobs: extract at 01:00, build features at 02:00, train at 03:00. It works for months. Then one night the extract is slow and finishes at 02:20.

- **With cron:** the features job starts at 02:00 on time, reads half of the data, and succeeds. Training succeeds too, on bad features. Three green lights, one broken model. You find out on Thursday, from a customer.
- **With an orchestrator:** the features step is waiting for the extract to **finish**, not for a clock. Everything is 20 minutes late, and correct. If the extract fails, it's tried three times, then someone gets a message, and nothing after it runs.

That's the difference in one sentence: cron knows what **time** it is, and an orchestrator knows what has **happened**.

Keep the orchestrator itself light. It should tell Spark, the warehouse, or a Kubernetes job to do the heavy work, like a conductor who doesn't play the violin. If you crunch 50 GB inside an Airflow worker, one greedy task can slow down every other pipeline in the company.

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

### Which day is this run about?

This question causes real bugs, so look at it slowly. The pipeline above starts at 02:00 on 16 March. Which payments should it process? Not those of 16 March: that day is only two hours old. You want **yesterday**, the last complete day.

In Airflow 3, a simple cron schedule like ours gives the run the date on which it **started**, so `ds` is `2026-03-16`. To work on the complete day before it, step back one day inside the tasks:

```python
import pendulum

def day_to_process(ds: str) -> str:
    """The last complete day before this run's date."""
    return pendulum.parse(ds).subtract(days=1).to_date_string()

print(day_to_process("2026-03-16"))    # 2026-03-15
print(day_to_process("2026-03-01"))    # 2026-02-28
```

Then use `day_to_process(ds)` instead of `ds` when you build the paths. The result still depends only on the run's own date, so re-running an old day works correctly.

In Airflow 2, the same schedule gave you **yesterday's** date automatically. If you move old pipelines to version 3, check this first. It's easy to end up off by one day without any error. (Airflow 3 can still work the old way, if you choose the `CronDataIntervalTimetable`.)

### What a failure looks like

Say `validate` fails on Tuesday, because half of the rows are missing. Airflow waits 5 minutes and tries again, up to three times, which fixes short network problems. If it still fails, the task turns red, and `build_features` is marked "upstream failed" and never runs. You fix the source, press **Clear** on the failed task, and the run continues from there. Extract isn't repeated. That's why many small steps are better than one large one.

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

### How a team discovers this bug

It usually goes like this. The model scores 0.97 offline, and everyone is happy. In production it performs like a coin toss. Someone finally compares **one** customer by hand: what the training table says for 10 March, and what the live system really saw on 10 March. The two rows don't match.

Do that comparison **before** launch. Take 20 random training rows and rebuild each of them from the raw history. It's an hour of dull work, and it prevents the most embarrassing failure in ML.

Three places where the future hides:

| Hiding place | Example |
|---|---|
| **Overwritten tables** | `customers.status` shows today's status, never last month's |
| **Totals over everything** | "Average spend of this customer", calculated with payments made *after* the event |
| **Late data** | A complaint dated 9 March that arrived on 12 March. On 10 March, nobody knew about it |

The third is the sneakiest. For each fact, store **two** dates: when it happened, and when **you learned it**. For training, use the second one.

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
