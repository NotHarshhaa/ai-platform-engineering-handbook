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
