---
title: "SQL & Databases for AI"
description: "Query and protect the data behind AI applications with joins, indexes, transactions, pgvector, LLM call logging, and safe text-to-SQL."
weight: 25
toc: true
---

## The Big Picture First

Almost every AI application sits on top of a database. The customer records your chatbot looks up, the chat history it remembers, the documents behind your RAG system (Week 7), and the log of every LLM call you paid for: all of it lives in tables somewhere. **SQL** (Structured Query Language, often said "sequel") is how you ask those tables questions.

A helpful analogy: a database is a **huge, well-organized library**, and SQL is how you talk to the librarian. You don't walk the shelves yourself. You say *what* you want ("all books by this author, newest first"), and the librarian works out *how* to find it quickly.

You'll use SQL as an AI engineer in four common ways:

| Where | Example |
|---|---|
| **Preparing data** | Pull last year's support tickets to build a fine-tuning dataset |
| **Powering the app** | Store users, conversations, and messages |
| **Giving tools to an agent** | A `lookup_order` tool that runs a query (Week 9) |
| **Measuring** | Cost per feature, slowest prompts, thumbs-down rate per model |

> **How to practice:** Python includes a small database called **SQLite**, so there's nothing to install. Save the Python blocks in sections 1 and 2 to one file and run it. In production, you'll most often meet **PostgreSQL**, and nearly everything here works the same way there.

---

## 1. Tables, Rows & Keys

A database holds **tables**. Each table is like a spreadsheet with strict rules: every column has a name and a type.

Here are the tables for a tiny AI chat app:

```text
users                          messages
┌────┬────────┬──────┐         ┌────┬─────────┬───────────┬────────┬──────────┐
│ id │ name   │ plan │         │ id │ user_id │ model     │ tokens │ cost_usd │
├────┼────────┼──────┤         ├────┼─────────┼───────────┼────────┼──────────┤
│ 1  │ Asha   │ pro  │◄────────│ 1  │ 1       │ small     │ 500    │ 0.01     │
│ 2  │ Ben    │ free │         │ 2  │ 1       │ large     │ 2000   │ 0.20     │
└────┴────────┴──────┘         └────┴─────────┴───────────┴────────┴──────────┘
```

Two kinds of column make this work:

- **Primary key:** a unique ID for each row (`users.id`).
- **Foreign key:** a column that points to a row in another table (`messages.user_id` points to `users.id`).

That link is why we don't copy Asha's name into every message. We store it **once** and point to it. If Asha's plan changes, we update one row.

```python
import sqlite3

db = sqlite3.connect(":memory:")        # a temporary database in memory
db.executescript("""
CREATE TABLE users (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    plan TEXT NOT NULL
);
CREATE TABLE messages (
    id       INTEGER PRIMARY KEY,
    user_id  INTEGER NOT NULL REFERENCES users(id),
    model    TEXT NOT NULL,
    tokens   INTEGER NOT NULL,
    cost_usd REAL NOT NULL
);
INSERT INTO users VALUES (1, 'Asha', 'pro'), (2, 'Ben', 'free'), (3, 'Chen', 'pro');
INSERT INTO messages VALUES
    (1, 1, 'small',  500, 0.01),
    (2, 1, 'large', 2000, 0.20),
    (3, 2, 'small',  700, 0.02),
    (4, 1, 'large', 1000, 0.10);
""")
```

---

## 2. Querying Data

Every query follows the same shape: **which columns, from which table, under which conditions**.

```python
rows = db.execute("""
    SELECT model, tokens
    FROM messages
    WHERE tokens >= 700
    ORDER BY tokens DESC
    LIMIT 2
""").fetchall()
print(rows)   # [('large', 2000), ('large', 1000)]
```

### Grouping: one answer per group

`GROUP BY` collapses many rows into one summary row per group. It's the SQL twin of Pandas `groupby`, which you'll meet on the next page.

```python
rows = db.execute("""
    SELECT model, COUNT(*) AS calls, SUM(tokens) AS total_tokens
    FROM messages
    GROUP BY model
    ORDER BY total_tokens DESC
""").fetchall()
print(rows)   # [('large', 2, 3000), ('small', 2, 1200)]
```

Use `WHERE` to filter rows **before** grouping, and `HAVING` to filter groups **after** grouping.

### Joins: combining tables

A **join** matches rows from two tables using their keys:

```python
rows = db.execute("""
    SELECT u.name, COUNT(m.id) AS calls
    FROM users u
    LEFT JOIN messages m ON m.user_id = u.id
    GROUP BY u.id, u.name
    ORDER BY u.id
""").fetchall()
print(rows)   # [('Asha', 3), ('Ben', 1), ('Chen', 0)]
```

| Join | Keeps | Use it for |
|---|---|---|
| `INNER JOIN` | Only rows that match in **both** tables | "Users who sent messages" |
| `LEFT JOIN` | **All** rows from the left table, matched or not | "All users, including those who sent none" |

Chen appears with 0 because of the `LEFT JOIN`. With an `INNER JOIN`, Chen would silently disappear, which is a very common reporting mistake.

### Window functions: rank without collapsing

`GROUP BY` gives one row per group. A **window function** adds a calculation but **keeps every row**. Here we find each user's most expensive call:

```python
rows = db.execute("""
    SELECT name, model, cost_usd FROM (
        SELECT u.name, m.model, m.cost_usd,
               ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY m.cost_usd DESC) AS rank
        FROM messages m JOIN users u ON u.id = m.user_id
    ) AS ranked
    WHERE rank = 1
    ORDER BY name
""").fetchall()
print(rows)   # [('Asha', 'large', 0.2), ('Ben', 'small', 0.02)]
```

Read `OVER (PARTITION BY u.id ORDER BY m.cost_usd DESC)` as: "for each user, number the rows from most to least expensive."

---

## 3. Using SQL Safely from Python

Never build a query by gluing text together:

```python
# ❌ Dangerous: the user's text becomes part of the SQL command
db.execute(f"SELECT * FROM users WHERE name = '{user_input}'")

# ✅ Safe: the value is sent separately and can never become a command
db.execute("SELECT * FROM users WHERE name = ?", (user_input,))
```

If `user_input` is `x' OR '1'='1`, the first version returns **every** user. This attack is called **SQL injection**. The safe form is called a **parameterized query**. (PostgreSQL's Python driver, `psycopg`, uses `%s` as the placeholder instead of `?`.)

This matters even more in AI apps, because the "user input" may come from an **LLM**, which can be tricked by a malicious document. Treat text written by a model exactly like text written by a stranger.

### Transactions: all or nothing

Suppose Ben uses up the free plan. You save the message **and** move Ben to a trial. If the app crashes between the two steps, your data is wrong. A **transaction** groups them, so either both happen or neither does:

```python
with db:    # commits at the end, or rolls everything back if an error occurs
    db.execute("INSERT INTO messages VALUES (5, 2, 'small', 300, 0.01)")
    db.execute("UPDATE users SET plan = 'trial' WHERE id = 2")
```

---

## 4. Indexes: Making Queries Fast

Without help, the database must read **every** row to find the ones you want. An **index** is like the index at the back of a book: a sorted list that says exactly where to look.

```sql
CREATE INDEX idx_messages_user ON messages (user_id);
```

On millions of rows, this can turn a query that takes seconds into one that takes milliseconds.

- **Index columns you filter, join, or sort by often**, such as `user_id` and `created_at`.
- **Don't index everything.** Each index takes space and slows down writes.
- **Ask the database what it's doing.** In PostgreSQL, put `EXPLAIN ANALYZE` in front of a slow query. "Seq Scan" on a large table means it's reading every row.

A related trap is the **N+1 query problem**: running one query to get 100 users, then 100 more queries to get each user's messages. One join does the same work in a single trip.

---

## 5. Choosing a Database for AI Applications

| Type | Example | Good for |
|---|---|---|
| **Relational (SQL)** | PostgreSQL, MySQL | Users, orders, conversations: the default choice |
| **Document** | MongoDB | Flexible, nested JSON-like records |
| **Key-value / cache** | Redis | Sessions, rate limits, cached LLM answers |
| **Vector** | Qdrant, Pinecone, pgvector | Searching by meaning (Week 7) |
| **Analytical** | BigQuery, Snowflake, DuckDB | Reports over billions of rows |
| **Graph** | Neo4j | Relationships, such as Graph RAG (Week 7) |

**A good default: start with PostgreSQL.** With its `pgvector` extension, it can store your normal data **and** your embeddings together:

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE chunks (
    id         BIGSERIAL PRIMARY KEY,
    department TEXT NOT NULL,
    content    TEXT NOT NULL,
    embedding  VECTOR(1536)          -- must match your embedding model's size
);

-- The 5 HR chunks closest in meaning to the question (<=> is cosine distance)
SELECT content
FROM chunks
WHERE department = 'HR'
ORDER BY embedding <=> %(question_embedding)s
LIMIT 5;
```

(`%(question_embedding)s` is a placeholder that your Python code fills in safely, as in section 3.) One query combines a strict rule (`department = 'HR'`) with a search by meaning. Week 7 explains when a dedicated vector database is worth adding.

---

## 6. Logging LLM Calls

A simple table of LLM calls answers most of the questions your team will ask in production:

```sql
CREATE TABLE llm_calls (
    id             BIGSERIAL PRIMARY KEY,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    feature        TEXT NOT NULL,          -- 'support_chat', 'summarizer'
    model          TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    input_tokens   INTEGER NOT NULL,
    output_tokens  INTEGER NOT NULL,
    latency_ms     INTEGER NOT NULL,
    cost_usd       NUMERIC(12, 6) NOT NULL, -- exact decimals for money
    thumbs_up      BOOLEAN                  -- NULL = no feedback given
);

-- Cost and slowest typical response per feature, last 7 days
SELECT feature,
       SUM(cost_usd) AS cost,
       percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms) AS p95_latency_ms
FROM llm_calls
WHERE created_at > now() - INTERVAL '7 days'
GROUP BY feature
ORDER BY cost DESC;
```

Be careful about storing the full prompt and answer: they often contain personal data. Week 10 covers dedicated observability tools and PII handling.

---

## 7. Text-to-SQL: Letting an LLM Write Queries

**Text-to-SQL** lets people ask questions in plain language: "Which plan costs us the most?" The LLM writes the query, your app runs it, and the LLM explains the result.

```text
question ──► LLM (given the table schema) ──► SQL ──► checks ──► database ──► LLM ──► answer
```

It's useful because RAG is **bad** at this kind of question. Searching documents by meaning can't add up a million rows, but SQL can.

It's also risky: the model can write a wrong query that looks right, or a harmful one. Protect yourself in layers:

| Protection | Why |
|---|---|
| **Read-only database user**, limited to specific tables or views | The most important one: even a harmful query can't change or reveal what it has no access to |
| **Row-level security or per-user views** | One customer never sees another's data |
| **Query timeout and row limit** | One bad query can't overload the database |
| **Clear schema descriptions and example queries** | Better accuracy: explain that `status = 3` means "refunded" |
| **Show the SQL to the user** | Mistakes can be spotted |

Don't rely on checking whether the text starts with `SELECT`. That's easy to get around. Let **database permissions** enforce the rules.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Tables and keys** | Store each fact once, and link with primary and foreign keys |
| **SELECT, WHERE, GROUP BY** | Choose, filter, and summarize |
| **Joins** | Combine tables; `LEFT JOIN` keeps rows with no match |
| **Window functions** | Rank or compare rows without collapsing them |
| **Parameterized queries** | Keep values separate from commands, always |
| **Transactions** | All of the changes happen, or none do |
| **Indexes** | A back-of-the-book index for your table |
| **pgvector** | Normal data and embeddings in one database |
| **Text-to-SQL** | Powerful for numbers, safe only with read-only permissions |

The key idea: **SQL is how you get trustworthy facts out of a system, and LLMs are only as useful as the facts you give them.**

Next, in **Python for Data & ML**, we'll load data like this into Python, clean and reshape it with Pandas, and train a first machine learning model.
