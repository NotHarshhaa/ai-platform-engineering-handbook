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

### Why keys save you from a mess

Imagine the same data in one big spreadsheet, with Asha's name, email, and plan repeated on each of her 3,000 messages. She upgrades her plan. Now 3,000 cells must change, and if the update stops halfway, Asha is on two plans at once. Which one is true? Nobody knows.

With two tables, her plan lives in exactly one cell. Splitting data so that each fact is stored once is called **normalization**, and it's the main idea of relational design.

Tables relate to each other in two common ways:

| Relationship | Example | How to store it |
|---|---|---|
| **One to many** | One user has many messages | The "many" table holds the foreign key |
| **Many to many** | A message can have many tags, and a tag many messages | A third table, `message_tags`, with one row per pair |

### Rules the database enforces for you

Every rule in `CREATE TABLE` is a bug that can't happen:

- `NOT NULL`: this value must be there.
- `UNIQUE`: no two users with the same email address.
- `CHECK (tokens >= 0)`: no nonsense values.
- `REFERENCES users(id)`: no message from a user who doesn't exist. (SQLite checks this only after you run `PRAGMA foreign_keys = ON`. PostgreSQL always does.)

Your Python code should check these things too. But code changes, and there may be five programs writing to the same table. The database is the last guard at the door.

One value deserves special care. **NULL** means "we don't know", which isn't the same as zero or an empty text. Nothing is ever equal to NULL, not even another NULL, so `WHERE plan = NULL` finds nothing at all. Write `WHERE plan IS NULL`.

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

### The order things really happen in

You write `SELECT` first, but the database does it nearly last:

```text
FROM / JOIN ──► WHERE ──► GROUP BY ──► HAVING ──► SELECT ──► ORDER BY ──► LIMIT
 get the rows    filter    make groups   filter      pick       sort       cut
                 rows                    groups     columns
```

This one line explains several confusing errors. You can't put `COUNT(*) > 5` in `WHERE`, because the groups don't exist yet at that point. That's what `HAVING` is for:

```python
rows = db.execute("""
    SELECT u.name, ROUND(SUM(m.cost_usd), 2) AS cost
    FROM messages m
    JOIN users u ON u.id = m.user_id
    WHERE m.tokens >= 600              -- first drop the short calls
    GROUP BY u.id, u.name
    HAVING SUM(m.cost_usd) > 0.05      -- then drop the cheap users
""").fetchall()
print(rows)   # [('Asha', 0.3)]
```

### Name your steps with WITH

Long queries get hard to read. `WITH` lets you name an intermediate result and use it like a table. It's called a **common table expression**, or CTE:

```python
rows = db.execute("""
    WITH per_user AS (
        SELECT user_id, SUM(cost_usd) AS cost
        FROM messages
        GROUP BY user_id
    )
    SELECT u.name, ROUND(COALESCE(p.cost, 0), 2) AS cost
    FROM users u
    LEFT JOIN per_user p ON p.user_id = u.id
    ORDER BY u.id
""").fetchall()
print(rows)   # [('Asha', 0.31), ('Ben', 0.02), ('Chen', 0.0)]
```

Read it as two sentences: "First add up the cost per user. Then list every user with that cost." Chen has no messages, so the join gives NULL, and `COALESCE(p.cost, 0)` means "use 0 if it's missing".

Write long queries one named step at a time, and run each step alone while you build it. It's the same habit as writing small functions in Python.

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

### What the database actually receives

It helps to see the attack once. With the dangerous version, the name you typed becomes part of the command:

```text
typed:     x' OR '1'='1
becomes:   SELECT * FROM users WHERE name = 'x' OR '1'='1'
```

`'1'='1'` is always true, so every row matches. With the safe version, the command and the value travel separately. The database looks for a person whose name is literally `x' OR '1'='1`, and finds nobody.

Placeholders work only for **values**. Table and column names can't be sent that way. If a user may choose the sort order, pick the name from a list you wrote yourself:

```python
def list_users(sort_by):
    allowed = {"name": "name", "plan": "plan"}
    column = allowed.get(sort_by, "name")
    return db.execute(f"SELECT name, plan FROM users ORDER BY {column}, name").fetchall()

print(list_users("plan; DROP TABLE users"))   # [('Asha', 'pro'), ('Ben', 'trial'), ('Chen', 'pro')]
```

The attack text isn't in the list, so it's simply ignored, and the default order is used. This version is safe even though it uses an f-string, because nothing the user typed ever reaches the query.

Ben shows `trial` here because the transaction above did its job. If the `UPDATE` had failed, the new message would have disappeared too, and Ben would still be on `free`.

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

### How does an index save so much time?

Think of finding a name in a phone book with a million entries. You don't read from page 1. You open the middle, see that you've gone too far, and halve the remaining part. Each look throws away half of what's left, so about **20 looks** are enough for a million names. Without the sorted order, you'd need up to a million.

You can watch the database change its mind:

```python
plan = "EXPLAIN QUERY PLAN SELECT * FROM messages WHERE user_id = 1"
print(db.execute(plan).fetchall()[0][3])    # SCAN messages
db.execute("CREATE INDEX idx_messages_user ON messages (user_id)")
print(db.execute(plan).fetchall()[0][3])    # SEARCH messages USING INDEX idx_messages_user (user_id=?)
```

"SCAN" means reading everything. "SEARCH ... USING INDEX" means jumping straight to the right place.

**Order matters when an index has two columns.** An index on `(user_id, created_at)` is sorted by user first, then by date, like a phone book sorted by surname, then first name. It's perfect for "Asha's latest 20 messages". It doesn't help with "all messages from Tuesday", just as a phone book doesn't help you find everyone called Ben.

An index can also be ignored. `WHERE LOWER(email) = 'asha@example.com'` can't use a normal index on `email`, because the index holds the original text. Either store the email in lower case, or create the index on `LOWER(email)`.

### What N+1 looks like

It rarely looks like a mistake in Python, which is why it's so common:

```python
for user_id, name in db.execute("SELECT id, name FROM users").fetchall():
    count = db.execute("SELECT COUNT(*) FROM messages WHERE user_id = ?", (user_id,)).fetchone()[0]
```

With 3 users, that's 4 quick queries. With 10,000 users and a database across the network at 2 ms per trip, that's 20 seconds of waiting. The `LEFT JOIN` from section 2 gives the same result in one trip.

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

### Choosing for a real app

Let's choose for a support chatbot, one need at a time:

1. **Users, tickets, conversations.** Clear structure, and money is involved: PostgreSQL.
2. **Searching 200,000 help-article chunks by meaning.** PostgreSQL with pgvector handles that comfortably. One database, one backup, one set of permissions.
3. **"This user may send 20 messages a minute."** A counter that changes every second and can be forgotten after a minute: Redis.
4. **"Show me two years of costs by country."** Small today, so PostgreSQL is fine. At billions of rows, copy the data to an analytical database, so that reports don't slow down the app.

So the answer is one database on day one, a cache soon after, and the rest when a real number forces you. Every extra database has to be backed up, monitored, upgraded, and kept in step with the others. That last part is the painful one. Delete a document in PostgreSQL, forget the separate vector store, and your bot keeps quoting a page that no longer exists.

### Making vector search fast

The query above compares the question with **every** HR chunk. That's exact, and fine for some tens of thousands of rows. Beyond that, add a vector index:

```sql
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
```

**HNSW** links each vector to its neighbours, like a network of friends, and hops towards the answer instead of checking everyone. It's much faster, but **approximate**: now and then it misses one of the true top five. Week 7 shows how to measure that.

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

### The questions this table answers

Here's why it's worth building in the first week, and not after the first surprising bill:

| Someone asks… | You look at |
|---|---|
| "Why did the bill double?" | Cost per day, grouped by `feature` and `model` |
| "Is the new prompt better?" | Thumbs-up share per `prompt_version` |
| "Why is the app slow?" | 95th percentile of `latency_ms`, and whether slow calls have more `output_tokens` |
| "Who's using this so heavily?" | Calls per user (add a `user_id` column) |

The second one as a query:

```sql
SELECT prompt_version,
       COUNT(*)                                             AS calls,
       COUNT(thumbs_up)                                     AS with_feedback,
       ROUND(100.0 * AVG(CASE WHEN thumbs_up THEN 1 WHEN NOT thumbs_up THEN 0 END), 1) AS percent_up
FROM llm_calls
WHERE feature = 'support_chat'
GROUP BY prompt_version;
```

`COUNT(*)` counts rows, while `COUNT(thumbs_up)` counts only rows where feedback was given, because it skips NULLs. Always show both. "92% thumbs up" from 12 votes out of 9,000 calls isn't evidence, as the **Math & Machine Learning Foundations** page will show.

Two practical habits: write the log **after** you've answered the user, so that a slow insert never slows down the reply. And decide on day one how long you keep the rows, for example 90 days in detail, then only daily totals.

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

### An example, including how it goes wrong

Someone asks: "How many active customers do we have?" The model writes:

```sql
SELECT COUNT(*) FROM users;
```

It runs, and it returns a believable number: 48,210. And it's wrong. In this company, "active" means "sent a message in the last 30 days", and the table also holds 9,000 deleted test accounts. The model wasn't stupid. Nobody had told it.

That's the hardest thing about text-to-SQL: **a wrong query usually doesn't fail.** It gives you a confident number. So put most of your effort into what the model is told:

- **A short dictionary of business terms:** "Active customer: at least one message in the last 30 days, and `is_test = false`."
- **Prepared views** with clean names, such as `active_customers`, instead of 200 raw tables. The fewer tables the model sees, the fewer it can confuse.
- **Example pairs** of questions and correct queries, chosen from what people really ask.

### Testing it

Write 50 real questions, and let someone who knows the data write the correct query for each. Then run both queries and compare the **results**, not the text, because there are many right ways to write the same query. When the model's SQL fails with an error, send the error message back once and let it try again. That fixes many small mistakes, such as a misspelled column.

Finally, show the definition along with the answer: "1,204 active customers (sent a message in the last 30 days, test accounts excluded)". A person can spot a wrong assumption in one second when it's written down.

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
