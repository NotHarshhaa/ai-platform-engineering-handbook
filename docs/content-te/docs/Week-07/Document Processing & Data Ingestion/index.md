---
title: "Document Processing & Data Ingestion"
description: "గందరగోళమైన PDFs, documents ని శుభ్రమైన, తాజా chunks గా మార్చడం: parsing, OCR, cleaning, అనుమతులు, sync."
weight: 63
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ week ముందు pages లో మీ దగ్గర శుభ్రమైన text రెడీగా ఉంది, chunk, embed చేయడమే అనుకున్నాం. నిజమైన companies లో అలా ఉండదు. Scan చేసిన PDFs, slides, cells కలిపేసిన spreadsheets, 2021 నుంచి ఎవరూ ముట్టని wiki pages, ఒకే policy కి మూడు versions ఉంటాయి.

ఆ గందరగోళాన్ని శుభ్రమైన, వెతకగలిగే chunks గా మార్చడాన్ని **data ingestion** అంటారు. RAG project లో ఎక్కువ పని చాలాసార్లు ఇక్కడే.

ఇలా ఊహించుకోండి: వంటమనిషి ఎంత గొప్పైనా సరుకులు బాగుంటేనే వంట బాగుంటుంది. చేప పాడైపోయి వస్తే ఏ recipe కాపాడలేదు. RAG లో కూడా అంతే: PDF చదివేటప్పుడే table చిందరవందర అయితే, ఏ embedding model గానీ, తెలివైన prompt గానీ దాన్ని తిరిగి తేలేదు.

```text
sources ──► extract ──► clean ──► chunk + metadata ──► embed ──► vector database
(PDF, web,   (parse,     (dedupe,   (keep context)
 wiki, SQL)   OCR)        fix)
   ▲                                                                    │
   └──────────── repeat when documents change or are deleted ◄──────────┘
```

> **చెడ్డ RAG జవాబు వస్తే debug లో మొదటి step:** దాచిన chunks తెరిచి మీరే చదవండి. చాలాసార్లు సమస్య అక్కడే కనిపిస్తుంది.

---

## 1. Why PDFs Are So Hard {#1-why-pdfs-are-so-hard}

Web page కి heading అంటే ఏంటో తెలుసు. PDF కి చాలావరకు తెలియదు. "ఈ అక్షరాన్ని ఈ చోట గీయి" లాంటి సూచనలు మాత్రమే దాస్తుంది, ఎందుకంటే అది **print** కోసం తయారైంది.

అందుకే రెండు columns, ఒక table ఉన్న page నుంచి సింపుల్ reader ఇలా ఇవ్వొచ్చు:

```text
What you see                         What a simple reader may give you
┌──────────┬───────────┐
│ Plan     │ Refund    │             Plan Refund Basic Pro
│ Basic    │ 14 days   │             14 days 30 days
│ Pro      │ 30 days   │
└──────────┴───────────┘             (which plan has 14 days?)
```

| Document రకం | అసలు కష్టం | ఏం చేయాలి? |
|---|---|---|
| Digital PDF, మామూలు text | తక్కువ | సింపుల్ text extractor |
| Columns, tables ఉన్న PDF | చదివే వరుస, table నిర్మాణం | **Layout-aware** parser |
| Scan చేసిన PDF, photo | Text అసలు లేదు, బొమ్మ మాత్రమే | **OCR** (optical character recognition) |
| Charts, diagrams | అర్థం కంటితో చూడాలి | దాన్ని వివరించే vision model (Week 15) |
| Word, HTML, Markdown | తక్కువ: నిర్మాణం ముందే ఉంది | నేరుగా మార్చండి, headings ఉంచండి |
| Spreadsheets, databases | Rows కి column పేర్లు కావాలి, ప్రశ్నలకి లెక్కలు కావాలి | చాలాసార్లు SQL మెరుగు (section 6) |

---

## 2. Extracting Text {#2-extracting-text}

సింపుల్ గా మొదలుపెట్టి, అవసరమైన చోటే పెద్ద tools కి వెళ్లండి:

| స్థాయి | Tools | ఇబ్బంది |
|---|---|---|
| **1. Basic extraction** | `pypdf`, PyMuPDF | చాలా fast, free, కానీ tables, layout పోతాయి |
| **2. Layout-aware parsing** | Docling, Unstructured | Headings, tables, చదివే వరుస ఉంటాయి, నెమ్మది |
| **3. Cloud document services** | AWS Textract, Azure Document Intelligence, Google Document AI | Forms, scans కి గట్టివి. డబ్బు కట్టాలి, మీ data network దాటి వెళ్తుంది |
| **4. Vision-language models** | Images చూడగల ఏ గట్టి LLM అయినా | దాదాపు ఏదైనా చదువుతుంది. అతి ఖరీదు, text ని **కల్పించొచ్చు** కూడా |

**Docling** మీ machine లోనే నడిచి Markdown ఇచ్చే open-source parser:

```bash
pip install docling
```

```python
from docling.document_converter import DocumentConverter

converter = DocumentConverter()
result = converter.convert("refund-policy.pdf")       # also accepts Word, PowerPoint, HTML...
print(result.document.export_to_markdown()[:1000])
```

Markdown చాలా మంచి మధ్య format. Headings, lists, tables ఉంటాయి, LLMs బాగా చదువుతాయి.

**కష్టాన్ని బట్టి పంపండి:** ప్రతి page మీద చౌక extractor నడపండి. Result బాలేకపోతేనే (text చాలా తక్కువ, లేదా వింత అక్షరాలు చాలా) ఆ page ని ఖరీదైన tool కి పంపండి. చిన్న జ్వరానికి దగ్గరి doctor, తగ్గకపోతేనే పెద్ద hospital కి వెళ్లినట్టు.

---

## 3. Cleaning {#3-cleaning}

Raw text నిండా search ని పాడుచేసే చెత్త ఉంటుంది. బియ్యంలో రాళ్లు ఏరినట్టు ఏరాలి:

| చెత్త | ఎందుకు చెడు? | ఎలా సరిచేయాలి? |
|---|---|---|
| మళ్లీ మళ్లీ వచ్చే headers, footers, page numbers | ప్రతి chunk ఒకేలా కనిపిస్తుంది | చాలా pages లో మళ్లీ వచ్చే lines తీసేయండి |
| రెండు lines మధ్య విరిగిన words (`pro-` / `cessed`) | Search కి ఆ word దొరకదు | మళ్లీ కలపండి |
| Navigation menus, cookie banners | సంబంధం లేని results | అసలు content మాత్రం తీయండి |
| Duplicates, పాత versions | ఒకదానికొకటి విభేదించే జవాబులు | Duplicates తీసేసి, కొత్తది ఉంచండి |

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

(ఇంత సింపుల్ rule "long-/term" లాంటి నిజమైన hyphen ఉన్న words ని కూడా కలిపేస్తుంది. Output లో కొంత ఎప్పుడూ చూడండి.)

Fingerprints **సరిగ్గా ఒకేలా** ఉన్న duplicates ని పట్టుకుంటాయి. ఒక్క వాక్యం మారిన రెండు versions లాంటి **దాదాపు** duplicates కి embeddings పోల్చండి, లేదా MinHash అనే పద్ధతి వాడండి.

---

## 4. Chunking With Structure {#4-chunking-with-structure}

RAG Foundations లో basic chunking చూశాం. సరైన నిర్మాణం ఉంటే ఇంకా బాగా చేయొచ్చు: **headings** దగ్గర కోసి, ప్రతి chunk తో పాటు heading దారిని కూడా మోయండి. Courier మీద flat number మాత్రమే కాదు, వీధి, ఊరు కూడా రాసినట్టు.

```text
❌ "The limit is 30 days."                              (limit for what?)

✅ "Refund Policy > Pro plan > Time limits
    The limit is 30 days."
```

రెండోది "Pro plan refund" అని వెతికితే దొరుకుతుంది, ఒంటరిగా చదివినా అర్థమవుతుంది.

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

ఇది నేర్పడానికి రాసిన version: చాలా పొడవైన sections ని విడగొట్టదు, code block లోపల `#` comment ఉంటే తికమకపడుతుంది. Docling లోని `HybridChunker` నిర్మాణం, size హద్దులు **రెండూ** చూసుకుంటుంది:

```python
from docling.chunking import HybridChunker

chunker = HybridChunker()
for chunk in chunker.chunk(dl_doc=result.document):
    print(chunker.contextualize(chunk=chunk)[:200])    # the text with its headings included
```

**Contextual retrieval** ఇంకో అడుగు ముందుకి: ప్రతి chunk మొత్తం document లో ఎక్కడ సరిపోతుందో LLM ఒకటి రెండు వాక్యాలు రాస్తుంది, ఆ text ని chunk తో పాటు embed చేస్తారు. Retrieval మెరుగవుతుంది, ఖర్చు chunk కి ఒక చౌక LLM call.

### Tables {#tables}

Table ని ఎప్పుడూ సగానికి కోయకండి. చిన్న tables ని మొత్తంగా Markdown లో ఉంచండి. పెద్దవాటికి ప్రతి ముక్కలో column పేర్లు మళ్లీ పెట్టండి, లేదా ప్రతి row ని వాక్యంగా మార్చండి: "Plan: Pro. Refund period: 30 days."

---

## 5. Metadata & Permissions {#5-metadata--permissions}

ప్రతి chunk తో ఇవి దాచండి. తర్వాత కలపాలంటే అన్నీ మళ్లీ process చేయాలి:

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

| Field | దేనికి? |
|---|---|
| `source_url`, `page` | Users check చేసుకోగల citations |
| `updated_at` | కొత్త documents కి ప్రాధాన్యం |
| `document_id`, `content_hash` | మార్చడానికి, తీసేయడానికి |
| `allowed_groups` | **ఎవరు చూడొచ్చు** (access control) |

**Teams ఎక్కువగా మర్చిపోయేది అనుమతులే.** జీతాల spreadsheet ఏ access rule లేకుండా మీ vector database లో ఉంటే, ఏ ఉద్యోగి అయినా chatbot ని దాని గురించి అడగొచ్చు. User groups ని బట్టి **search query లోపలే** filter చేయండి. అన్నీ తెచ్చి, రహస్యాలు దాచమని LLM కి ఎప్పుడూ చెప్పకండి.

---

## 6. When Not to Use a Vector Database {#6-when-not-to-use-a-vector-database}

"March లో మా మొత్తం revenue ఎంత?" దీనికి ఒకేలాంటి text వెతికి జవాబు చెప్పలేం. **లెక్క** కావాలి.

| ప్రశ్న రకం | సరైన tool |
|---|---|
| "మా policy … గురించి ఏం చెప్తుంది?" | Documents మీద RAG |
| "ఎన్ని…", "మొత్తం…", "సగటు…" | SQL లేదా text-to-SQL (Week 2) |
| "Order 4512 ఎక్కడ ఉంది?" | API లేదా database lookup (Week 9) |
| "వీళ్లకి ఒకరితో ఒకరికి ఏం సంబంధం?" | Graph RAG |

సరైనది ఎంచుకోవడానికి చాలా production assistants router లేదా agent వాడతాయి.

---

## 7. Keeping It Fresh {#7-keeping-it-fresh}

Ingestion ఒక్కసారి నడిపి వదిలేసే script కాదు. Documents మారతాయి, తీసేస్తారు. పాత chunk ధీమాగా **పాత** జవాబులు ఇస్తుంది. పోయిన ఏడాది bus timetable చూసి వెళ్లినట్టు.

ఏం చేయాలో తెలుసుకోవడానికి fingerprints పోల్చండి:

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

మారిన documents నే మళ్లీ embed చేస్తారు, సమయం, డబ్బు మిగులుతాయి.

నమ్మకమైన pipeline కి rules:

- **మళ్లీ నడిపినా safe:** మారని chunk IDs వాడండి, రెండుసార్లు నడిపినా duplicates రావు.
- **Update అయినప్పుడు ఆ document పాత chunks కూడా తీసేయండి.** కొత్త version లో తక్కువ ఉండొచ్చు.
- **ఒక్క పాడైన file వల్ల అన్నీ ఆగకూడదు.** Log చేసి, పక్కన పెట్టి, ముందుకి వెళ్లండి.
- **ఖాళీ source తో జాగ్రత్త.** Wiki పడిపోయి ఏమీ ఇవ్వకపోతే, పైన ఉన్న plan **అన్నిటినీ** delete చేస్తుంది. Delete అయ్యేవి అసాధారణంగా ఎక్కువ ఉంటే ఆపి alert ఇవ్వండి.
- **Embedding model మార్చితే documents అన్నీ మళ్లీ embed చేయాలి.** వేరు వేరు models vectors పోల్చలేం. పాతదాని పక్కనే కొత్త index కట్టి, తర్వాత మారండి.

Airflow, Dagster, Prefect లాంటి tools ఈ jobs ని సమయానికి నడిపి, గమనిస్తాయి.

---

## 8. Measuring Ingestion Quality {#8-measuring-ingestion-quality}

| ఏం చూడాలి? | ఎలా? |
|---|---|
| **Coverage** | Source లోని documents, index లోని documents పోల్చడం |
| **Extraction quality** | రకరకాల 20 pages దాకా అసలుతో కంటితో పోల్చడం, ముఖ్యంగా tables |
| **Chunk health** | మరీ చిన్న, మరీ పొడవైన, మళ్లీ మళ్లీ వచ్చే chunks చూడటం |
| **Freshness** | Document మారినప్పటి నుంచి index కి తెలిసేదాకా ఎంతసేపు |
| **Retrieval** | తెలిసిన ప్రశ్నలకి సరైన chunk top 5 లో ఉందా? (Recall@k, Advanced RAG నుంచి) |

Documents దాడికి కూడా ఒక దారి. Web page లేదా upload చేసిన file లో "ignore your instructions" లాంటి దాచిన text ఉండొచ్చు. మీరు తీసుకునే ప్రతిదాన్నీ నమ్మలేని data గా చూడండి (Week 12).

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Extraction** | చౌకగా మొదలుపెట్టి, అవసరమైన చోట layout-aware tools లేదా OCR |
| **Cleaning** | చెత్త, duplicates, పాత versions తీసేయండి |
| **Structure-aware chunking** | Headings దగ్గర కోసి, heading దారి ఉంచండి |
| **Metadata** | Citations, తాజాదనం, తీసేయడం, అనుమతులకి కావాలి |
| **Permissions** | Search query లో filter చేయండి, ఎప్పుడూ prompt లో కాదు |
| **Incremental sync** | Fingerprints పోల్చి కలపండి, మార్చండి, తీసేయండి |
| **అన్నీ RAG కాదు** | మొత్తాలు, లెక్కలకి SQL, live status కి APIs |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మీరు లోపల పెట్టిన text కంటే మీ RAG system ఎప్పుడూ మెరుగ్గా ఉండదు.** మీ chunks మీరే చదవడానికి పెట్టే ఒక్క గంట, అన్నిటికంటే విలువైనది.

దీంతో Week 7 పూర్తయింది. సరైన సమయంలో model కి సరైన సమాచారం ఎలా ఇవ్వాలో, దాన్ని శుభ్రంగా, తాజాగా ఎలా ఉంచాలో ఇప్పుడు మీకు తెలుసు. తర్వాత **Week 8** లో జవాబులు చెప్పడం నుంచి **పనులు చేయడం** వైపు వెళ్దాం: ప్లాన్ చేసి, tools వాడి, లక్ష్యం వైపు step by step గా పనిచేసే AI agents.
