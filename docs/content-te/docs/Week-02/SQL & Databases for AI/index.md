---
title: "SQL & Databases for AI"
description: "AI apps వెనక ఉండే data ని SQL తో అడగడం, కాపాడటం: joins, indexes, transactions, pgvector, LLM call logs, safe text-to-SQL."
weight: 25
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

దాదాపు ప్రతి AI app వెనక ఒక database ఉంటుంది. Chatbot చూసే customer వివరాలు, గుర్తుపెట్టుకునే పాత chats, RAG వాడే documents (Week 7), మీరు డబ్బు కట్టిన ప్రతి LLM call log, ఇవన్నీ ఎక్కడో ఒక table లో ఉంటాయి. ఆ tables ని ప్రశ్నలు అడిగే language **SQL** (Structured Query Language, చాలామంది "సీక్వెల్" అంటారు).

పెద్ద library ని ఊహించుకోండి. అన్నీ సర్ది ఉన్నాయి, ఒక librarian ఉన్నారు. మీరు rack rack తిరిగి వెతకరు. "ఈ రచయిత books అన్నీ, కొత్తవి ముందు" అని **ఏం కావాలో** చెప్తారు. **ఎలా** వెతకాలో librarian చూసుకుంటారు. SQL కూడా అంతే.

AI engineer గా SQL ని నాలుగు చోట్ల వాడతారు:

| ఎక్కడ? | Example |
|---|---|
| **Data సిద్ధం చేయడం** | Fine-tuning dataset కోసం పోయిన సంవత్సరం support tickets తీయడం |
| **App నడపడం** | Users, conversations, messages దాచడం |
| **Agent కి tools ఇవ్వడం** | Query run చేసే `lookup_order` tool (Week 9) |
| **కొలవడం** | ఏ feature కి ఎంత ఖర్చు, ఏ prompts slow, ఏ model కి ఎక్కువ thumbs-down |

> **ఎలా practice చేయాలి?** Python లోనే **SQLite** అనే చిన్న database ఉంటుంది, ఏమీ install చేయక్కర్లేదు. Sections 1, 2 లో Python code ని ఒకే file లో పెట్టి run చేయండి. Production లో ఎక్కువగా **PostgreSQL** కనిపిస్తుంది. ఇక్కడ నేర్చుకున్నది దాదాపు అంతా అక్కడ కూడా అలాగే పనిచేస్తుంది.

---

## 1. Tables, Rows & Keys {#1-tables-rows--keys}

Database లో **tables** ఉంటాయి. Table అంటే Excel sheet లాంటిదే, కానీ rules గట్టిగా ఉంటాయి: ప్రతి column కి ఒక పేరు, ఒక type ఉండాలి.

ఒక చిన్న AI chat app tables ఇవి:

```text
users                          messages
┌────┬────────┬──────┐         ┌────┬─────────┬───────────┬────────┬──────────┐
│ id │ name   │ plan │         │ id │ user_id │ model     │ tokens │ cost_usd │
├────┼────────┼──────┤         ├────┼─────────┼───────────┼────────┼──────────┤
│ 1  │ Asha   │ pro  │◄────────│ 1  │ 1       │ small     │ 500    │ 0.01     │
│ 2  │ Ben    │ free │         │ 2  │ 1       │ large     │ 2000   │ 0.20     │
└────┴────────┴──────┘         └────┴─────────┴───────────┴────────┴──────────┘
```

ఇందులో రెండు రకాల columns ముఖ్యం:

- **Primary key:** ప్రతి row కి ఒక ప్రత్యేకమైన ID (`users.id`). Aadhaar number లాగా, ఇద్దరికి ఒకటే ఉండదు.
- **Foreign key:** వేరే table లో row ని చూపించే column (`messages.user_id` అనేది `users.id` ని చూపిస్తుంది).

ఈ link ఉంది కాబట్టే ప్రతి message లో Asha పేరు copy చేయం. **ఒక్కసారి** దాచి, అక్కడికి చూపిస్తాం. Asha plan మారితే ఒక్క row మారిస్తే చాలు.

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

### Why keys save you from a mess {#why-keys-save-you-from-a-mess}

ఇదే data ఒక్క పెద్ద spreadsheet లో ఉందనుకోండి. Asha పేరు, email, plan ఆమె 3,000 messages లో ప్రతిదాని పక్కన రాసి ఉన్నాయి. ఆమె plan మార్చుకుంది. 3,000 cells మార్చాలి. మధ్యలో ఆగిపోతే Asha ఒకేసారి రెండు plans లో ఉంటుంది. ఏది నిజం? ఎవరికీ తెలియదు.

రెండు tables ఉంటే, ఆమె plan సరిగ్గా ఒక్క cell లో ఉంటుంది. ప్రతి విషయాన్ని ఒక్కసారే దాచేలా data ని విడగొట్టడాన్ని **normalization** అంటారు. Relational design లో ముఖ్యమైన ఆలోచన ఇదే.

Tables మధ్య సంబంధాలు మామూలుగా రెండు రకాలు:

| సంబంధం | ఉదాహరణ | ఎలా దాచాలి? |
|---|---|---|
| **One to many** | ఒక user కి చాలా messages | "Many" వైపు table లో foreign key |
| **Many to many** | ఒక message కి చాలా tags, ఒక tag కి చాలా messages | `message_tags` అనే మూడో table, ఒక్కో జతకి ఒక row |

### Rules the database enforces for you {#rules-the-database-enforces-for-you}

`CREATE TABLE` లో రాసే ప్రతి rule, ఇక ఎప్పటికీ రాని ఒక bug:

- `NOT NULL`: ఈ value తప్పకుండా ఉండాలి.
- `UNIQUE`: ఒకే email తో ఇద్దరు users ఉండకూడదు.
- `CHECK (tokens >= 0)`: అర్థంలేని values కుదరవు.
- `REFERENCES users(id)`: లేని user పేరుతో message రాదు. (SQLite లో `PRAGMA foreign_keys = ON` అన్న తర్వాతే ఇది పనిచేస్తుంది. PostgreSQL లో ఎప్పుడూ ఉంటుంది.)

మీ Python code కూడా ఇవి చూడాలి. కానీ code మారుతుంటుంది, ఒకే table లో ఐదు programs రాస్తుండొచ్చు. తలుపు దగ్గర చివరి కాపలా database ఏ.

ఒక value తో జాగ్రత్త. **NULL** అంటే "మనకి తెలియదు" అని. సున్నా కాదు, ఖాళీ text కూడా కాదు. NULL దేనికీ సమానం కాదు, ఇంకో NULL కి కూడా. అందుకే `WHERE plan = NULL` కి ఏమీ దొరకదు. `WHERE plan IS NULL` అని రాయండి.

---

## 2. Querying Data {#2-querying-data}

ప్రతి query ఆకారం ఒకటే: **ఏ columns, ఏ table నుంచి, ఏ conditions తో**.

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

అంటే: tokens 700 లేదా ఎక్కువ ఉన్నవి తీసుకుని, ఎక్కువ నుంచి తక్కువకి పెట్టి, మొదటి 2 ఇవ్వు.

### Grouping: ఒక్కో group కి ఒక జవాబు {#grouping-one-answer-per-group}

`GROUP BY` చాలా rows ని group కి ఒక్క row గా చేస్తుంది. నెల ఖర్చులని "కిరాణా, కరెంట్, petrol" అని విడదీసి మొత్తం వేసినట్టు. తర్వాత page లో వచ్చే Pandas `groupby` కూడా ఇదే.

```python
rows = db.execute("""
    SELECT model, COUNT(*) AS calls, SUM(tokens) AS total_tokens
    FROM messages
    GROUP BY model
    ORDER BY total_tokens DESC
""").fetchall()
print(rows)   # [('large', 2, 3000), ('small', 2, 1200)]
```

Group చేయడానికి **ముందు** rows ని filter చేయాలంటే `WHERE`. Group చేసిన **తర్వాత** filter చేయాలంటే `HAVING`.

### Joins: tables ని కలపడం {#joins-combining-tables}

**Join** రెండు tables లో ఉన్న rows ని keys ద్వారా కలుపుతుంది:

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

| Join | ఏవి ఉంచుతుంది? | ఎప్పుడు? |
|---|---|---|
| `INNER JOIN` | **రెండు** tables లో కలిసే rows మాత్రమే | "Messages పంపిన users" |
| `LEFT JOIN` | ఎడమ table లో **అన్నీ**, కలిసినా కలవకపోయినా | "అందరు users, ఏమీ పంపనివాళ్లతో సహా" |

Chen కి 0 వచ్చింది కదా, అది `LEFT JOIN` వల్ల. `INNER JOIN` వాడితే Chen list లోనే ఉండరు, మీకు తెలియను కూడా తెలియదు. Reports లో చాలామంది చేసే తప్పు ఇది.

### Window functions: rows పోకుండా rank ఇవ్వడం {#window-functions-rank-without-collapsing}

`GROUP BY` తో group కి ఒకే row మిగులుతుంది. **Window function** ఒక లెక్క కలుపుతుంది కానీ **ప్రతి row ని ఉంచుతుంది**. Class లో ప్రతి student marks పక్కన rank రాసినట్టు. ఇక్కడ ప్రతి user కి ఎక్కువ ఖర్చైన call వెతుకుతున్నాం:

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

`OVER (PARTITION BY u.id ORDER BY m.cost_usd DESC)` ని ఇలా చదవండి: "ప్రతి user కి, ఖర్చు ఎక్కువ నుంచి తక్కువకి 1, 2, 3 అని numbers వెయ్యి."

### The order things really happen in {#the-order-things-really-happen-in}

మీరు `SELECT` ముందు రాస్తారు, కానీ database దాన్ని దాదాపు చివర్లో చేస్తుంది:

```text
FROM / JOIN ──► WHERE ──► GROUP BY ──► HAVING ──► SELECT ──► ORDER BY ──► LIMIT
 get the rows    filter    make groups   filter      pick       sort       cut
                 rows                    groups     columns
```

తికమక పెట్టే చాలా errors కి ఈ ఒక్క line ఏ జవాబు. `COUNT(*) > 5` ని `WHERE` లో పెట్టలేరు, ఎందుకంటే అప్పటికి groups ఇంకా తయారవ్వలేదు. దానికోసమే `HAVING`:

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

### Name your steps with WITH {#name-your-steps-with-with}

పొడవైన queries చదవడం కష్టం. `WITH` తో మధ్యలో వచ్చే result కి పేరు పెట్టి, table లాగా వాడొచ్చు. దీన్ని **common table expression** (CTE) అంటారు:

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

రెండు sentences లాగా చదవండి: "ముందు ఒక్కో user ఖర్చు కలుపు. తర్వాత ప్రతి user ని ఆ ఖర్చుతో చూపించు." Chen కి messages లేవు కాబట్టి join NULL ఇస్తుంది. `COALESCE(p.cost, 0)` అంటే "లేకపోతే 0 వాడు" అని.

పొడవైన queries ని పేరు పెట్టిన చిన్న steps గా రాయండి, ఒక్కో step ని విడిగా run చేసి చూసుకుంటూ వెళ్లండి. Python లో చిన్న functions రాసే అలవాటు లాంటిదే ఇది.

---

## 3. Using SQL Safely from Python {#3-using-sql-safely-from-python}

Text ని అతికించి query ఎప్పుడూ తయారుచేయకండి:

```python
# ❌ Dangerous: the user's text becomes part of the SQL command
db.execute(f"SELECT * FROM users WHERE name = '{user_input}'")

# ✅ Safe: the value is sent separately and can never become a command
db.execute("SELECT * FROM users WHERE name = ?", (user_input,))
```

`user_input` లో ఎవరైనా `x' OR '1'='1` అని కొడితే, మొదటి పద్ధతిలో **అందరు** users వచ్చేస్తారు. దీన్నే **SQL injection** అంటారు. రెండోది safe. దాన్ని **parameterized query** అంటారు. (PostgreSQL driver `psycopg` లో `?` బదులు `%s` వాడతారు.)

AI apps లో ఇది ఇంకా ముఖ్యం. ఎందుకంటే ఆ "user input" ఒక **LLM** నుంచి రావచ్చు, LLM ని ఒక మోసపు document తో మభ్యపెట్టొచ్చు. Model రాసిన text ని, రోడ్డు మీద తెలియని మనిషి రాసిన text లాగే చూడండి.

### Transactions: అన్నీ జరగాలి, లేదా ఏదీ జరగకూడదు {#transactions-all-or-nothing}

Ben తన free plan అంతా వాడేశాడు అనుకోండి. ఆ చివరి message save చేసి, Ben ని trial plan కి మార్చాలి. మధ్యలో app పడిపోతే data తప్పుగా ఉండిపోతుంది. UPI లో మీ account నుంచి డబ్బు పోయి, అవతలివాళ్లకి చేరకపోతే ఎలా ఉంటుందో అలా. **Transaction** రెండిటినీ ఒక గుంపుగా చేస్తుంది: రెండూ జరుగుతాయి, లేదా ఏదీ జరగదు.

```python
with db:    # commits at the end, or rolls everything back if an error occurs
    db.execute("INSERT INTO messages VALUES (5, 2, 'small', 300, 0.01)")
    db.execute("UPDATE users SET plan = 'trial' WHERE id = 2")
```

### What the database actually receives {#what-the-database-actually-receives}

ఈ attack ని ఒకసారి కళ్లతో చూస్తే అర్థమవుతుంది. Dangerous version లో, మీరు type చేసిన పేరు command లో భాగం అయిపోతుంది:

```text
typed:     x' OR '1'='1
becomes:   SELECT * FROM users WHERE name = 'x' OR '1'='1'
```

`'1'='1'` ఎప్పుడూ నిజమే, అందుకే ప్రతి row వచ్చేస్తుంది. Safe version లో command, value విడివిడిగా వెళ్తాయి. `x' OR '1'='1` అనే పేరున్న మనిషి కోసం database వెతుకుతుంది, ఎవరూ దొరకరు.

Placeholders **values** కి మాత్రమే పనిచేస్తాయి. Table పేర్లు, column పేర్లు అలా పంపలేం. ఏ వరుసలో చూపించాలో user ఎంచుకోవచ్చు అంటే, మీరు రాసిన list నుంచే ఆ పేరు తీసుకోండి:

```python
def list_users(sort_by):
    allowed = {"name": "name", "plan": "plan"}
    column = allowed.get(sort_by, "name")
    return db.execute(f"SELECT name, plan FROM users ORDER BY {column}, name").fetchall()

print(list_users("plan; DROP TABLE users"))   # [('Asha', 'pro'), ('Ben', 'trial'), ('Chen', 'pro')]
```

Attack text మన list లో లేదు, అందుకే దాన్ని పట్టించుకోకుండా మామూలు వరుస వాడింది. f-string వాడినా ఇది safe, ఎందుకంటే user type చేసింది ఏదీ query దాకా వెళ్లదు.

ఇక్కడ Ben కి `trial` కనిపిస్తోంది, పైన transaction తన పని చేసింది కాబట్టి. `UPDATE` fail అయ్యుంటే, కొత్త message కూడా మాయమయ్యేది, Ben ఇంకా `free` లోనే ఉండేవాడు.

---

## 4. Indexes: Queries ని Fast చేయడం {#4-indexes-making-queries-fast}

ఏ సహాయం లేకపోతే, కావాల్సిన rows కోసం database **ప్రతి** row చదవాలి. **Index** అంటే book వెనక ఉండే index లాంటిది: ఆ విషయం ఏ page లో ఉందో నేరుగా చెప్తుంది.

```sql
CREATE INDEX idx_messages_user ON messages (user_id);
```

లక్షల rows ఉన్నప్పుడు, seconds పట్టే query ఇప్పుడు milliseconds లో అయిపోవచ్చు.

- **ఎక్కువగా filter, join, sort చేసే columns కి index పెట్టండి.** ఉదా. `user_id`, `created_at`.
- **అన్నిటికీ పెట్టకండి.** ప్రతి index చోటు తీసుకుంటుంది, data రాయడాన్ని slow చేస్తుంది.
- **Database ఏం చేస్తుందో దాన్నే అడగండి.** PostgreSQL లో slow query ముందు `EXPLAIN ANALYZE` పెట్టండి. పెద్ద table మీద "Seq Scan" కనిపిస్తే, ప్రతి row చదువుతోందని అర్థం.

ఇలాంటిదే ఇంకో trap **N+1 query problem**: 100 users కోసం ఒక query, తర్వాత ఒక్కో user messages కోసం ఇంకో 100 queries. కిరాణా కొట్టుకి ఒక్కో వస్తువు కోసం ఒక్కోసారి వెళ్లినట్టు. ఒక్క join తో ఒకే trip లో అయిపోతుంది.

### How does an index save so much time? {#how-does-an-index-save-so-much-time}

పది లక్షల పేర్లున్న phone book లో ఒక పేరు వెతకడం ఊహించుకోండి. మొదటి page నుంచి చదవరు. మధ్యలో తెరిచి, దాటిపోయాం అనుకుంటే మిగతా సగంలో మళ్లీ మధ్యలో చూస్తారు. ప్రతిసారీ మిగిలినదాంట్లో సగం పోతుంది. అందుకే పది లక్షల పేర్లకి దాదాపు **20 సార్లు** చూస్తే చాలు. వరుసలో లేకపోతే పది లక్షల దాకా చూడాల్సి రావచ్చు.

Database మనసు మార్చుకోవడం మీరే చూడొచ్చు:

```python
plan = "EXPLAIN QUERY PLAN SELECT * FROM messages WHERE user_id = 1"
print(db.execute(plan).fetchall()[0][3])    # SCAN messages
db.execute("CREATE INDEX idx_messages_user ON messages (user_id)")
print(db.execute(plan).fetchall()[0][3])    # SEARCH messages USING INDEX idx_messages_user (user_id=?)
```

"SCAN" అంటే మొత్తం చదవడం. "SEARCH ... USING INDEX" అంటే నేరుగా సరైన చోటికి వెళ్లడం.

**Index లో రెండు columns ఉంటే వరుస ముఖ్యం.** `(user_id, created_at)` index ముందు user, తర్వాత date వరుసలో ఉంటుంది. ఇంటిపేరు, తర్వాత పేరు వరుసలో ఉన్న phone book లాగా. "Asha చివరి 20 messages" కి ఇది బ్రహ్మాండంగా పనిచేస్తుంది. "మంగళవారం messages అన్నీ" కి పనికిరాదు. Phone book తో Ben అనే పేరున్న అందరినీ వెతకలేనట్టే.

కొన్నిసార్లు index ని వాడదు కూడా. `WHERE LOWER(email) = 'asha@example.com'` కి `email` మీద ఉన్న మామూలు index పనికిరాదు, ఎందుకంటే index లో అసలు text ఉంది. Email ని చిన్న అక్షరాల్లోనే దాచండి, లేదా `LOWER(email)` మీద index పెట్టండి.

### What N+1 looks like {#what-n1-looks-like}

Python లో ఇది తప్పులాగే కనిపించదు, అందుకే అందరూ చేస్తారు:

```python
for user_id, name in db.execute("SELECT id, name FROM users").fetchall():
    count = db.execute("SELECT COUNT(*) FROM messages WHERE user_id = ?", (user_id,)).fetchone()[0]
```

3 users ఉంటే 4 చిన్న queries. 10,000 users ఉండి, network మీద ఒక్కో trip కి 2 ms అయితే, 20 సెకన్లు ఊరికే ఆగాలి. Section 2 లో చూసిన `LEFT JOIN` ఒక్క trip లో అదే result ఇస్తుంది.

---

## 5. Choosing a Database for AI Applications {#5-choosing-a-database-for-ai-applications}

| రకం | Example | దేనికి బాగుంటుంది? |
|---|---|---|
| **Relational (SQL)** | PostgreSQL, MySQL | Users, orders, conversations. మామూలుగా ఇదే మొదటి choice |
| **Document** | MongoDB | JSON లాంటి, ఆకారం మారే records |
| **Key-value / cache** | Redis | Sessions, rate limits, దాచిన LLM జవాబులు |
| **Vector** | Qdrant, Pinecone, pgvector | అర్థాన్ని బట్టి వెతకడం (Week 7) |
| **Analytical** | BigQuery, Snowflake, DuckDB | కోట్ల rows మీద reports |
| **Graph** | Neo4j | సంబంధాలు, ఉదా. Graph RAG (Week 7) |

**ఏది తీసుకోవాలో తెలియకపోతే PostgreSQL తో మొదలుపెట్టండి.** `pgvector` extension తో మీ మామూలు data, embeddings రెండూ ఒకేచోట ఉంటాయి:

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

ఒకే query లో ఒక గట్టి rule (`department = 'HR'`), అర్థాన్ని బట్టి search రెండూ ఉన్నాయి. (`%(question_embedding)s` అనేది ఖాళీ స్థలం. Section 3 లో చూసినట్టు, అందులో value ని Python safe గా నింపుతుంది.) విడిగా vector database ఎప్పుడు అవసరమో Week 7 లో చూద్దాం.

### Choosing for a real app {#choosing-for-a-real-app}

Support chatbot కి ఒక్కో అవసరం చూస్తూ ఎంచుకుందాం:

1. **Users, tickets, conversations.** ఆకారం స్పష్టంగా ఉంది, డబ్బు విషయం కూడా ఉంది: PostgreSQL.
2. **200,000 help-article chunks లో అర్థం బట్టి వెతకడం.** pgvector ఉన్న PostgreSQL హాయిగా చేస్తుంది. ఒకే database, ఒకే backup, ఒకే permissions.
3. **"ఈ user నిమిషానికి 20 messages పంపొచ్చు."** ప్రతి సెకను మారుతూ, నిమిషం తర్వాత మర్చిపోయినా పర్వాలేని లెక్క: Redis.
4. **"రెండేళ్ల ఖర్చు దేశాల వారీగా చూపించు."** ఇప్పుడు చిన్నది, PostgreSQL చాలు. వందల కోట్ల rows అయితే analytical database కి copy చేయండి, అప్పుడు reports వల్ల app నెమ్మదించదు.

అంటే మొదటి రోజు ఒక్క database, కొన్నాళ్లకి cache, మిగతావి నిజంగా అవసరం వచ్చినప్పుడు. ప్రతి కొత్త database కి backup, monitoring, upgrades కావాలి, మిగతావాటితో సరిపోతూ ఉండాలి. కష్టమైనది చివరిదే. PostgreSQL లో document తీసేసి, విడిగా ఉన్న vector store లో మర్చిపోతే, మీ bot ఇప్పుడు లేని page నుంచి జవాబులు చెప్తూనే ఉంటుంది.

### Making vector search fast {#making-vector-search-fast}

పైన query ప్రశ్నని **ప్రతి** HR chunk తో పోలుస్తుంది. ఖచ్చితంగా ఉంటుంది, కొన్ని పదివేల rows దాకా బాగానే ఉంటుంది. అంతకంటే ఎక్కువైతే vector index పెట్టండి:

```sql
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
```

**HNSW** ప్రతి vector ని దాని పొరుగువాటితో కలుపుతుంది, స్నేహితుల network లాగా. అందరినీ చూడకుండా జవాబు వైపు గెంతుకుంటూ వెళ్తుంది. చాలా fast, కానీ **దాదాపు సరైనది** మాత్రమే: అప్పుడప్పుడు నిజమైన top ఐదులో ఒకటి మిస్ అవుతుంది. అది ఎలా కొలవాలో Week 7 లో చూద్దాం.

---

## 6. Logging LLM Calls {#6-logging-llm-calls}

LLM calls కోసం ఒక సింపుల్ table పెట్టుకుంటే, production లో team అడిగే చాలా ప్రశ్నలకి జవాబు దొరుకుతుంది:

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

ఇందులో `p95_latency_ms` అంటే: 95% calls ఈ సమయంలోపు అయిపోయాయి.

పూర్తి prompt, జవాబు దాచేటప్పుడు జాగ్రత్త. వాటిలో చాలాసార్లు personal data ఉంటుంది. దీనికి ప్రత్యేకమైన tools, PII ని ఎలా చూసుకోవాలో Week 10 లో ఉంది.

### The questions this table answers {#the-questions-this-table-answers}

మొదటి షాకిచ్చే bill వచ్చిన తర్వాత కాదు, మొదటి వారంలోనే ఈ table కట్టండి. ఎందుకంటే:

| ఎవరైనా అడిగితే… | మీరు చూసేది |
|---|---|
| "Bill రెట్టింపు ఎందుకైంది?" | `feature`, `model` బట్టి రోజువారీ ఖర్చు |
| "కొత్త prompt మెరుగ్గా ఉందా?" | `prompt_version` బట్టి thumbs-up శాతం |
| "App ఎందుకు slow గా ఉంది?" | `latency_ms` 95th percentile, slow calls లో `output_tokens` ఎక్కువగా ఉన్నాయా |
| "ఇంతగా ఎవరు వాడుతున్నారు?" | User కి ఎన్ని calls (`user_id` column కలపండి) |

రెండో ప్రశ్నకి query:

```sql
SELECT prompt_version,
       COUNT(*)                                             AS calls,
       COUNT(thumbs_up)                                     AS with_feedback,
       ROUND(100.0 * AVG(CASE WHEN thumbs_up THEN 1 WHEN NOT thumbs_up THEN 0 END), 1) AS percent_up
FROM llm_calls
WHERE feature = 'support_chat'
GROUP BY prompt_version;
```

`COUNT(*)` అన్ని rows లెక్కిస్తుంది. `COUNT(thumbs_up)` feedback ఇచ్చిన rows మాత్రమే, ఎందుకంటే NULLs ని వదిలేస్తుంది. రెండూ చూపించండి. 9,000 calls లో 12 మంది ఇచ్చిన "92% thumbs up" రుజువు కాదు. ఎందుకో **Math & Machine Learning Foundations** page లో చూద్దాం.

రెండు మంచి అలవాట్లు: user కి జవాబు ఇచ్చిన **తర్వాత** log రాయండి, insert slow అయినా జవాబు slow అవ్వదు. ఈ rows ఎన్నాళ్లు ఉంచాలో మొదటి రోజే నిర్ణయించండి. ఉదాహరణకి 90 రోజులు పూర్తి వివరాలు, తర్వాత రోజువారీ మొత్తాలు మాత్రమే.

---

## 7. Text-to-SQL: LLM తో Queries రాయించడం {#7-text-to-sql-letting-an-llm-write-queries}

**Text-to-SQL** ఉంటే మనుషులు మామూలు భాషలో అడగొచ్చు: "ఏ plan మనకి ఎక్కువ ఖర్చు పెట్టిస్తోంది?" LLM query రాస్తుంది, మీ app run చేస్తుంది, LLM result ని వివరిస్తుంది.

```text
question ──► LLM (given the table schema) ──► SQL ──► checks ──► database ──► LLM ──► answer
```

ఇలాంటి ప్రశ్నలకి RAG **పనికిరాదు**. Documents లో అర్థం వెతకడం వేరు, పది లక్షల rows కూడటం వేరు. SQL కూడగలదు.

కానీ risk కూడా ఉంది: model చూడటానికి సరిగ్గా ఉన్న తప్పు query రాయొచ్చు, లేదా హాని చేసేది రాయొచ్చు. అందుకే ఒకటి కాదు, చాలా layers లో కాపాడుకోండి:

| రక్షణ | ఎందుకు? |
|---|---|
| **Read-only database user**, కొన్ని tables లేదా views కే అనుమతి | అన్నిటికంటే ముఖ్యం. చెడ్డ query వచ్చినా, అనుమతి లేనిదాన్ని మార్చలేదు, చూపించలేదు |
| **Row-level security లేదా user కి విడి views** | ఒక customer data ఇంకొకరికి కనిపించదు |
| **Query timeout, row limit** | ఒక చెడ్డ query వల్ల database కుంగిపోదు |
| **స్పష్టమైన schema వివరాలు, example queries** | Accuracy పెరుగుతుంది. ఉదా. `status = 3` అంటే "refunded" అని చెప్పండి |
| **SQL ని user కి చూపించండి** | తప్పులు కంటికి కనిపిస్తాయి |

Text `SELECT` తో మొదలైందా అని చూసి ఊరుకోకండి. దాన్ని తప్పించుకోవడం చాలా సులువు. Rules ని **database permissions** తోనే పెట్టండి.

### An example, including how it goes wrong {#an-example-including-how-it-goes-wrong}

ఎవరో అడిగారు: "మనకి ఎంతమంది active customers ఉన్నారు?" Model ఇలా రాసింది:

```sql
SELECT COUNT(*) FROM users;
```

Run అయింది, నమ్మేలా ఉన్న number కూడా ఇచ్చింది: 48,210. కానీ తప్పు. ఈ company లో "active" అంటే "గత 30 రోజుల్లో message పంపినవాళ్లు". పైగా table లో తీసేసిన 9,000 test accounts కూడా ఉన్నాయి. Model తెలివితక్కువది కాదు. దానికి ఎవరూ చెప్పలేదు, అంతే.

Text-to-SQL లో అన్నిటికంటే కష్టం ఇదే: **తప్పు query మామూలుగా fail అవ్వదు.** నమ్మకంగా ఒక number ఇస్తుంది. అందుకే model కి ఏం చెప్తున్నామో అక్కడే ఎక్కువ శ్రమ పెట్టండి:

- **వ్యాపార పదాల చిన్న dictionary:** "Active customer: గత 30 రోజుల్లో కనీసం ఒక message, `is_test = false`."
- 200 raw tables బదులు `active_customers` లాంటి శుభ్రమైన పేర్లున్న **ready views**. ఎంత తక్కువ tables చూపిస్తే అంత తక్కువ తికమక.
- జనం నిజంగా అడిగే ప్రశ్నలు, వాటి సరైన queries **జతలుగా** ఇవ్వండి.

### Testing it {#testing-it}

నిజమైన 50 ప్రశ్నలు రాయండి. Data బాగా తెలిసిన మనిషి ఒక్కోదానికి సరైన query రాయాలి. తర్వాత రెండు queries run చేసి **results** పోల్చండి, text కాదు, ఎందుకంటే ఒకే query ని సరిగ్గా చాలా రకాలుగా రాయొచ్చు. Model SQL error ఇస్తే, ఆ error message ని ఒకసారి తిరిగి పంపి మళ్లీ ప్రయత్నించనివ్వండి. Column పేరు spelling తప్పు లాంటి చిన్నవి చాలావరకు ఇలా సరిపోతాయి.

చివరగా, జవాబుతో పాటు అర్థం కూడా చూపించండి: "1,204 active customers (గత 30 రోజుల్లో message పంపినవాళ్లు, test accounts కాకుండా)". రాసి ఉంటే, తప్పు అంచనాని మనిషి ఒక్క సెకనులో పట్టేస్తాడు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Tables and keys** | ప్రతి విషయం ఒక్కసారే దాచండి, primary, foreign keys తో కలపండి |
| **SELECT, WHERE, GROUP BY** | ఎంచుకోవడం, filter చేయడం, మొత్తం వేయడం |
| **Joins** | Tables ని కలపడం. `LEFT JOIN` కలవని rows ని కూడా ఉంచుతుంది |
| **Window functions** | Rows పోకుండా rank ఇవ్వడం, పోల్చడం |
| **Parameterized queries** | Values ని command నుంచి ఎప్పుడూ విడిగా ఉంచడం |
| **Transactions** | అన్ని మార్పులూ జరుగుతాయి, లేదా ఏదీ జరగదు |
| **Indexes** | మీ table కి book వెనక ఉండే index |
| **pgvector** | మామూలు data, embeddings ఒకే database లో |
| **Text-to-SQL** | లెక్కలకి చాలా బాగుంటుంది, read-only permissions ఉంటేనే safe |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **నమ్మదగిన నిజాలు system నుంచి తెచ్చేది SQL. మీరు ఇచ్చే నిజాలు ఎంత బాగుంటే, LLM అంత బాగా పనిచేస్తుంది.**

తర్వాత **Python for Data & ML** లో, ఇలాంటి data ని Python లోకి తెచ్చి, Pandas తో శుభ్రం చేసి, మన మొదటి machine learning model train చేద్దాం.
