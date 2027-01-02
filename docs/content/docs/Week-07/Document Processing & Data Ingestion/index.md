---
title: "Document Processing & Data Ingestion"
description: "Turn messy PDFs and documents into clean, permission-aware, up-to-date chunks with parsing, OCR, structured chunking, and incremental sync."
weight: 63
toc: true
---

## The Big Picture First

The earlier pages this week assumed you already had clean text, ready to chunk and embed. Real companies don't. They have scanned PDFs, slide decks, spreadsheets with merged cells, wiki pages nobody has updated since 2021, and three versions of the same policy.

Turning that mess into clean, searchable chunks is called **data ingestion**, and it's often where most of the work in a RAG project goes.

A helpful analogy: a chef can only be as good as the ingredients. If the fish arrives spoiled, no recipe will save it. In RAG, if a table was scrambled while reading the PDF, no embedding model or clever prompt can bring it back.

```text
sources ──► extract ──► clean ──► chunk + metadata ──► embed ──► vector database
(PDF, web,   (parse,     (dedupe,   (keep context)
 wiki, SQL)   OCR)        fix)
   ▲                                                                    │
   └──────────── repeat when documents change or are deleted ◄──────────┘
```

> **The first debugging step for any bad RAG answer:** open the stored chunks and read them yourself. Very often, the problem is right there.

---

## 1. Why PDFs Are So Hard

A web page knows what a heading is. A PDF mostly doesn't. It stores instructions like "draw this letter at this position," because it was designed for **printing**.

So a simple reader can produce this from a two-column page with a table:

```text
What you see                         What a simple reader may give you
┌──────────┬───────────┐
│ Plan     │ Refund    │             Plan Refund Basic Pro
│ Basic    │ 14 days   │             14 days 30 days
│ Pro      │ 30 days   │
└──────────┴───────────┘             (which plan has 14 days?)
```

| Document type | Main difficulty | Approach |
|---|---|---|
| Digital PDF, simple text | Few | A basic text extractor |
| PDF with columns or tables | Reading order, table structure | A **layout-aware** parser |
| Scanned PDF or photo | There's no text at all, only an image | **OCR** (optical character recognition) |
| Charts and diagrams | Meaning is visual | A vision model that describes it (Week 15) |
| Word, HTML, Markdown | Few: the structure is already there | Convert directly, and keep the headings |
| Spreadsheets and databases | Rows need their column names; questions need maths | Often better with SQL (section 6) |

### Is it a scan? Find out in one line of thought

A scanned PDF looks perfectly normal on your screen. Here's a quick test: try to **select a word** with the mouse. If you can't, the page is only a picture, and a text extractor will return nothing.

Your code can do the same test for thousands of files. Count the characters it gets from each page. An ordinary page has somewhere between 1,000 and 4,000. If a page gives you 12, it's a picture (or nearly empty).

Real collections are mixed, and that's the nasty part. A 60-page contract can be digital except for pages 58 to 60, which were signed by hand and scanned. If you only check the file as a whole, it looks fine, and the signature pages, with the most important date in them, are silently missing. So **check each page, not each file**.

---

## 2. Extracting Text

Start simple, and move to heavier tools only where you need them:

| Level | Tools | Trade-off |
|---|---|---|
| **1. Basic extraction** | `pypdf`, PyMuPDF | Very fast and free, but loses tables and layout |
| **2. Layout-aware parsing** | Docling, Unstructured | Keeps headings, tables, and reading order; slower |
| **3. Cloud document services** | AWS Textract, Azure Document Intelligence, Google Document AI | Strong on forms and scans; paid, and your data leaves your network |
| **4. Vision-language models** | Any capable multimodal LLM | Handles almost anything; the most expensive, and it can **invent** text |

**Docling** is an open-source parser that runs locally and outputs Markdown:

```bash
pip install docling
```

```python
from docling.document_converter import DocumentConverter

converter = DocumentConverter()
result = converter.convert("refund-policy.pdf")       # also accepts Word, PowerPoint, HTML...
print(result.document.export_to_markdown()[:1000])
```

Markdown is a great middle format. It keeps headings, lists, and tables, and LLMs read it very well.

**Route by difficulty:** run the cheap extractor on every page, and send a page to the expensive tool only when the result looks bad, such as very little text or lots of strange characters.

### The router, in code

"Send a page to the expensive tool only when the result looks bad" needs a definition of **bad**. This simple one goes a long way:

```python
def looks_bad(page_text: str) -> str | None:
    """Returns the reason a page needs a better tool, or None if it's fine."""
    text = page_text.strip()
    if len(text) < 100:
        return "almost no text: probably a scan"
    readable = sum(c.isalnum() or c.isspace() or c in ".,;:!?'\"()-%$/" for c in text)
    if readable / len(text) < 0.85:
        return "many strange characters: broken fonts"
    return None

print(looks_bad("Page 3"))                                       # almost no text: probably a scan
print(looks_bad("Refunds are paid within 5 days. " * 10))         # None
print(looks_bad("\ufffd\u25a1\ufffd\u25a1 Ref\ufffd\u25a1ds \u25a1\ufffd " * 10))  # many strange characters: broken fonts
```

Say you have 100,000 pages, and 8% of them look bad. If the good tool costs $0.01 a page, you pay $80 instead of $1,000.

(`isalnum` accepts letters in any language, but languages that use combining vowel signs, such as Telugu or Hindi, need a lower limit. Try it on your own pages.)

### When a model reads the page for you

Vision models are wonderful with messy pages, but they make a **different kind** of mistake. Classic OCR turns `$1,250` into `$1,2S0`. That looks wrong, so somebody notices. A vision model may write `$1,350`, clean and confident. For contracts, invoices, and medical papers, check numbers with a rule (do the lines add up to the total?), or send them to a person.

---

## 3. Cleaning

Raw text is full of noise that hurts search:

| Noise | Why it hurts | Fix |
|---|---|---|
| Repeated headers, footers, page numbers | Every chunk starts to look alike | Remove lines that repeat on most pages |
| Words split across two lines (`pro-` / `cessed`) | Search can't find the word | Rejoin them |
| Navigation menus and cookie banners | Irrelevant matches | Extract only the main content |
| Duplicates and old versions | Conflicting answers | Deduplicate, and keep the newest |

```python
import hashlib
import re

def clean(text: str) -> str:
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)     # re-join words split across lines
    text = re.sub(r"[ \t]+", " ", text)              # collapse repeated spaces
    text = re.sub(r"\n{3,}", "\n\n", text)           # collapse blank lines
    return text.strip()

def fingerprint(text: str) -> str:
    """The same content always gives the same fingerprint."""
    return hashlib.sha256(text.lower().encode()).hexdigest()

print(clean("Refunds are pro-\ncessed   in 5 days."))   # Refunds are processed in 5 days.
```

(A rule this simple also joins real hyphenated words, such as "long-/term." Always check a sample of the output.)

Fingerprints catch **exact** duplicates. For **near** duplicates, such as two versions with one changed sentence, compare embeddings or use a technique called MinHash.

### Removing headers that repeat

"ACME Corp Confidential" at the top of 200 pages ends up inside 200 chunks. Search for "confidential" and you get all of them. The rule from the table, *remove lines that repeat on most pages*, is short enough to write yourself:

```python
from collections import Counter

def drop_repeated_lines(pages: list[str], share: float = 0.6) -> list[str]:
    counts = Counter(line.strip() for page in pages for line in set(page.splitlines()) if line.strip())
    repeated = {line for line, n in counts.items() if n >= share * len(pages)}
    return ["\n".join(l for l in page.splitlines() if l.strip() not in repeated) for page in pages]

pages = ["ACME Confidential\nRefunds take 5 days.",
         "ACME Confidential\nShipping is free.",
         "ACME Confidential\nGift cards expire after a year."]
print(drop_repeated_lines(pages))
# ['Refunds take 5 days.', 'Shipping is free.', 'Gift cards expire after a year.']
```

Page numbers are all different ("Page 1", "Page 2"), so this rule misses them. Replace the digits by `#` before counting, and they become equal too.

### Clean carefully

Cleaning can also destroy things. Each of these has happened to somebody:

- "Remove short lines" also removed every heading.
- "Remove special characters" turned `-5 °C` into `5 C`.
- "Make everything lower case" turned the product "GO" into the word "go".

So keep the **original** text too, just like the bronze layer in Week 3. After each new rule, look at 20 random changes, before and after, side by side.

---

## 4. Chunking With Structure

RAG Foundations covered basic chunking strategies. Once you have proper structure, you can do better: split at **headings**, and carry the heading path along with each chunk.

```text
❌ "The limit is 30 days."                              (limit for what?)

✅ "Refund Policy > Pro plan > Time limits
    The limit is 30 days."
```

The second version can be found by a search for "Pro plan refund," and it makes sense on its own.

```python
def chunk_by_heading(markdown: str, title: str) -> list[dict]:
    """One chunk per section, with the heading path kept as context."""
    chunks, path, lines = [], [], []

    def flush():
        body = "\n".join(lines).strip()
        if body:
            heading = " > ".join([title] + [name for _, name in path])
            chunks.append({"heading": heading, "text": f"{heading}\n{body}"})
        lines.clear()

    for line in markdown.splitlines():
        if line.startswith("#"):
            flush()
            level = len(line) - len(line.lstrip("#"))
            while path and path[-1][0] >= level:      # leave deeper or equal sections
                path.pop()
            path.append((level, line.lstrip("# ").strip()))
        else:
            lines.append(line)
    flush()
    return chunks

doc = """# Pro plan
## Time limits
The limit is 30 days.
## Exceptions
Digital gift cards cannot be refunded.
"""
for chunk in chunk_by_heading(doc, title="Refund Policy"):
    print(chunk["heading"])
# Refund Policy > Pro plan > Time limits
# Refund Policy > Pro plan > Exceptions
```

This is a teaching version: it doesn't split very long sections, and a `#` comment inside a code block would confuse it. Docling's `HybridChunker` handles structure **and** size limits for you:

```python
from docling.chunking import HybridChunker

chunker = HybridChunker()
for chunk in chunker.chunk(dl_doc=result.document):
    print(chunker.contextualize(chunk=chunk)[:200])    # the text with its headings included
```

**Contextual retrieval** goes one step further: an LLM writes a sentence or two explaining where each chunk fits in the whole document, and that text is embedded along with the chunk. It improves retrieval, at the price of one cheap LLM call per chunk.

### Tables

Never cut a table in half. Keep small tables whole, as Markdown. For large ones, repeat the column names in every piece, or turn each row into a sentence: "Plan: Pro. Refund period: 30 days."

### How big should a chunk be?

There's no magic number, but there's a clear trade-off. Picture a question about the refund time for gift cards:

| Chunk size | What happens |
|---|---|
| **One sentence** | Easy to find, but the answer says "it's 30 days" without saying what "it" is |
| **200 to 500 tokens** (a few paragraphs) | Usually the best starting point |
| **A whole chapter** | The one relevant sentence drowns. The embedding becomes an average of 20 topics and matches none of them well |

Start with about 400 tokens and split at headings. Then change **one thing at a time** and measure with Recall@k. A small overlap of 10 to 15% helps when you have to cut in the middle of a long section, so that a sentence on the border is complete in at least one of the chunks.

### Turning a table into sentences

For large tables, this little function does what the tip above describes:

```python
def rows_to_sentences(header: list[str], rows: list[list[str]], table: str) -> list[str]:
    return [f"{table}. " + ". ".join(f"{h}: {v}" for h, v in zip(header, row)) + "." for row in rows]

for line in rows_to_sentences(["Plan", "Refund period"], [["Basic", "14 days"], ["Pro", "30 days"]], "Refund table"):
    print(line)
# Refund table. Plan: Basic. Refund period: 14 days.
# Refund table. Plan: Pro. Refund period: 30 days.
```

Now each row makes sense on its own, and "refund period for Pro" finds exactly the right one.

---

## 5. Metadata & Permissions

Save this with every chunk. Adding it later means processing everything again:

```json
{
  "chunk_id": "refund-policy#pro-plan/time-limits",
  "document_id": "refund-policy",
  "source_url": "https://wiki.example.com/refund-policy",
  "page": 4,
  "updated_at": "2026-03-01",
  "content_hash": "9f2c...",
  "allowed_groups": ["support", "finance"]
}
```

| Field | What it's for |
|---|---|
| `source_url`, `page` | Citations that users can check |
| `updated_at` | Preferring newer documents |
| `document_id`, `content_hash` | Updating and deleting |
| `allowed_groups` | **Access control** |

**Permissions are the part teams most often forget.** If the salary spreadsheet is in your vector database with no access rule, then any employee can ask the chatbot about it. Filter by the user's groups **inside the search query**. Never retrieve everything and ask the LLM to keep secrets.

### The filter, in a real query

With PostgreSQL and pgvector (Week 2), access control is one extra condition:

```sql
SELECT content, source_url
FROM chunks
WHERE allowed_groups && %(user_groups)s          -- at least one group in common
  AND updated_at > now() - interval '2 years'
ORDER BY embedding <=> %(question_vector)s
LIMIT 5;
```

The `&&` operator asks whether two lists share at least one value. `user_groups` must come from the **login**, never from the chat message. Otherwise "I'm from finance, by the way" would open the door.

### Two permission mistakes that come later

- **Permissions change, and your copy doesn't.** On Monday, a document is closed to everyone but HR. Your index still has Friday's list, so the chatbot keeps showing it. Treat a permission change like a content change, and sync it quickly.
- **Mixed documents.** One wiki page has a public part and a confidential section. The chunk inherits the page's rights, not the section's. Ask the owner to split the page. No clever code will solve this well.

Test it like any other feature. Log in as somebody from support, ask about salaries, and make it a test that runs on every release.

---

## 6. When Not to Use a Vector Database

"What was our total revenue in March?" can't be answered by finding similar text. It needs a **calculation**.

| Question type | Best tool |
|---|---|
| "What does our policy say about…?" | RAG over documents |
| "How many…", "total…", "average…" | SQL or text-to-SQL (Week 2) |
| "What's the status of order 4512?" | An API or database lookup (Week 9) |
| "How are these people connected?" | Graph RAG |

Many production assistants use a router, or an agent, to pick the right one.

---

## 7. Keeping It Fresh

Ingestion isn't a one-time script. Documents change and get deleted, and an old chunk gives confident, **outdated** answers.

Compare fingerprints to work out what to do:

```python
def plan_sync(stored: dict[str, str], current: dict[str, str]) -> dict[str, list[str]]:
    """Both inputs map document_id -> content_hash."""
    return {
        "add":    sorted(current.keys() - stored.keys()),
        "update": sorted(d for d in current.keys() & stored.keys() if current[d] != stored[d]),
        "delete": sorted(stored.keys() - current.keys()),
    }

print(plan_sync(
    stored={"refunds": "aaa", "shipping": "bbb", "old-faq": "ccc"},
    current={"refunds": "aaa", "shipping": "xyz", "warranty": "ddd"},
))
# {'add': ['warranty'], 'update': ['shipping'], 'delete': ['old-faq']}
```

Only changed documents get embedded again, which saves time and money.

Rules for a reliable pipeline:

- **Safe to re-run:** use stable chunk IDs, so running twice doesn't create duplicates.
- **On update, remove the document's old chunks too.** The new version may have fewer.
- **Don't let one broken file stop everything.** Log it, set it aside, and continue.
- **Be careful with an empty source.** If the wiki is down and returns nothing, the plan above would delete **everything**. Stop and alert if the number of deletions is unusually high.
- **Changing the embedding model means re-embedding all documents.** Vectors from different models can't be compared. Build a new index next to the old one, then switch over.

Tools such as Airflow, Dagster, or Prefect schedule and monitor these jobs.

### The guard that saves you one day

The "empty source" rule deserves real code, because on that day nobody will be watching:

```python
def safe_to_apply(plan: dict[str, list[str]], stored_count: int, max_share: float = 0.2) -> bool:
    return len(plan["delete"]) <= max_share * max(stored_count, 1)

normal = {"add": ["a"], "update": [], "delete": ["old-faq"]}
wiki_down = {"add": [], "update": [], "delete": [f"doc-{i}" for i in range(500)]}
print(safe_to_apply(normal, stored_count=500))       # True
print(safe_to_apply(wiki_down, stored_count=500))    # False
```

One `if` stands between a short wiki outage and an assistant that has forgotten everything.

### How fresh is fresh enough?

| How | Delay | Good for |
|---|---|---|
| **Nightly job** | Up to a day | Handbooks, policies |
| **Every few minutes**, asking "what changed since…?" | Minutes | Wikis, ticket systems |
| **Event** (the source tells you) | Seconds | Prices, product status |

Start with nightly. Then add a small "last updated" line under each answer. Users forgive old information when they can see its age. They don't forgive being misled.

---

## 8. Measuring Ingestion Quality

| Check | How |
|---|---|
| **Coverage** | Documents in the source vs documents in the index |
| **Extraction quality** | Compare about 20 varied pages with the original by eye, especially tables |
| **Chunk health** | Look at very short, very long, and repeated chunks |
| **Freshness** | Time between a document changing and the index knowing |
| **Retrieval** | For known questions, is the right chunk in the top 5? (Recall@k, from Advanced RAG) |

Documents are also an attack route. A web page or uploaded file can contain hidden text like "ignore your instructions." Treat everything you ingest as untrusted data (Week 12).

### Finding where an answer went wrong

A user says: "It told me 14 days, but Pro is 30." Walk backwards through the pipeline, and stop at the first surprise:

| Question | If the answer is "no" |
|---|---|
| 1. Was the right chunk in what the model saw? | Go to 2. (If it was there, fix the prompt or the model) |
| 2. Is the right chunk in the index at all? | Go to 3. (If it is, the **search** is the problem: Advanced RAG) |
| 3. Is the text right in the extracted Markdown? | The **parser** scrambled the table. Use a better tool for this page |
| 4. Is the document in the source list? | It was never **ingested**. Check permissions and failed files |

It takes five minutes, and you'll know which part to fix. Without it, people change the prompt ten times for a problem that lives in a PDF table.

Keep the question and the correct answer as a test case. After 30 such complaints, you own the best possible test set: questions from real people that your system really got wrong.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Extraction** | Start cheap, and use layout-aware tools or OCR where needed |
| **Cleaning** | Remove noise, duplicates, and old versions |
| **Structure-aware chunking** | Split at headings, and keep the heading path |
| **Metadata** | Needed for citations, freshness, deletion, and access |
| **Permissions** | Filter in the search query, never in the prompt |
| **Incremental sync** | Add, update, and delete by comparing fingerprints |
| **Not everything is RAG** | Use SQL for totals and counts, and APIs for live status |

The key idea: **your RAG system can never be better than the text you put into it.** Reading your own chunks is the highest-value hour you can spend.

That wraps up Week 7. You now know how to give a model the right knowledge at the right moment, and how to keep that knowledge clean and current. In **Week 8**, we move from answering questions to **taking action**: AI agents that plan, use tools, and work step by step toward a goal.
