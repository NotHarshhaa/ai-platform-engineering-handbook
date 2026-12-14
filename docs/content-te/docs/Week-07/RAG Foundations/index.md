---
title: "RAG Foundations"
description: "మీ సొంత documents చూసి జవాబు చెప్పే AI: embeddings, semantic search, chunking, hybrid search, grounding, సింపుల్ గా."
weight: 60
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 6 లో large language models ఎలా పనిచేస్తాయి, APIs తో ఎలా పిలవాలి, మంచి prompts ఎలా రాయాలి నేర్చుకున్నాం. కానీ ఒక పెద్ద లోపం మీరు గమనించే ఉంటారు.

GPT, Claude లాంటి model ఒక తేదీ దాకా ఉన్న భారీ text మీద train అవుతుంది. తర్వాత దాని జ్ఞానం **అక్కడే ఆగిపోతుంది**. దానికి తెలియనివి:

- మీ company లోపలి documents,
- training అయిపోయాక జరిగినవి,
- మీకు మాత్రమే సంబంధించిన private విషయాలు.

*"మా refund policy ఏంటి?"* అని అడిగితే ఊహించి చెప్పడమే.

**RAG (Retrieval-Augmented Generation)** దీన్ని సరిచేస్తుంది. మీరు ప్రశ్న అడిగిన క్షణంలోనే model ని **మీ సొంత సమాచారానికి** కలుపుతుంది, **మళ్లీ train చేయకుండానే**.

మొత్తం ఆలోచన ఒక్క బొమ్మలో:

```text
            ┌──────────── PREPARE (once, and when docs change) ────────────┐
Documents ──► split into chunks ──► turn into embeddings ──► store in vector DB
            └──────────────────────────────────────────────────────────────┘

            ┌──────────── ANSWER (every question) ─────────────────────────┐
Question ──► embed question ──► search for similar chunks ──► top matches
                                                                  │
                     model ◄── question + retrieved chunks ◄──────┘
                       │
                       ▼
               grounded answer (with sources)
            └──────────────────────────────────────────────────────────────┘
```

Week 7 లో నాలుగు pages:

1. **RAG Foundations** (ఈ page): ఆ బొమ్మలోని ప్రతి భాగం, ఒక్కోటిగా.
2. **Advanced RAG**: కష్టమైన ప్రశ్నలకి RAG ని మెరుగుపరిచే పద్ధతులు.
3. **Vector Databases**: embeddings ని దాచి, వెతికే ప్రత్యేకమైన databases.
4. **Document Processing & Data Ingestion**: గందరగోళంగా ఉన్న నిజమైన files ని శుభ్రమైన, తాజా chunks గా మార్చడం.

---

## 1. What is RAG {#1-what-is-rag}

**RAG** అంటే **Retrieval-Augmented Generation**. ఒక్కో word ఏం జరుగుతుందో చెప్తుంది:

- **Retrieval:** సంబంధం ఉన్న సమాచారాన్ని ఎక్కడి నుంచో తెచ్చుకోవడం. బీరువాలోంచి సరైన file తీసినట్టు.
- **Augmented:** model కి ఇచ్చేదానికి దాన్ని కలపడం.
- **Generation:** model ఎప్పటిలాగే జవాబు రాయడం.

అంటే RAG లో, model జవాబు చెప్పేముందు system ఒక knowledge base లో (documents, database, web pages) **వెతుకుతుంది**. బాగా సంబంధం ఉన్న ముక్కలు తీసి, **ప్రశ్నతో పాటు** model కి ఇస్తుంది. Model తన మామూలు జ్ఞానం, ఇప్పుడే ఇచ్చిన సమాచారం రెండూ వాడి జవాబు చెప్తుంది.

దీనికి సరిగ్గా సరిపోయే ఉదాహరణ **open-book exam**:

- మామూలుగా model **closed-book** exam రాస్తుంది, training లో గుర్తుపెట్టుకున్నదాంతోనే.
- RAG దాన్ని **open-book exam** చేస్తుంది. జవాబు రాసేముందు, ఆ ప్రశ్నకి కావాల్సిన pages నే చదవనిస్తుంది.

Model కి నిజంగా అందేది ఇదీ:

```text
Use only the context below to answer. If the answer isn't there, say so.

Context:
[1] (Returns Policy, 2026) Customers may return items within 30 days...
[2] (Returns Policy, 2026) Refunds are processed within 14 days...

Question: How long do refunds take?
```

---

## 2. Why RAG Exists {#2-why-rag-exists}

AI లో RAG ఇంతగా వాడటానికి కారణం, ఒకేసారి నాలుగు వేరు వేరు సమస్యలు తీరుస్తుంది.

| సమస్య | RAG లేకపోతే ఏం తప్పవుతుంది? | RAG ఎలా సాయపడుతుంది? |
|---|---|---|
| **1. Knowledge cutoff** | Training తేదీ తర్వాత ఏమీ తెలియదు | అడిగినప్పుడే తాజా సమాచారం తెస్తుంది |
| **2. Private సమాచారం** | లోపలి docs, manuals, notes training data లో ఎప్పుడూ లేవు | అవసరమైనప్పుడు సరిగ్గా ఆ documents నే ఇస్తుంది |
| **3. Hallucination** | తెలియనప్పుడు ధీమాగా కల్పించి చెప్పొచ్చు | జవాబుకి ఆధారంగా నిజమైన sources ఇస్తుంది |
| **4. Update ఖర్చు** | పెద్ద model ని మళ్లీ train చేయడం నెమ్మది, చాలా ఖరీదు | జ్ఞానం "update" అంటే ఒక document కలపడం లేదా మార్చడం మాత్రమే |

ఒక్కోటి కొంచెం వివరంగా:

- **Knowledge cutoff.** పోయిన వారం వచ్చిన ప్రకటన model కి తెలియదు, అది train అయినప్పుడు ఆ text అసలు లేదు. RAG మీరు అడిగిన క్షణంలో తాజాది తెస్తుంది.
- **Private సమాచారం.** మీ company handbook online లో ఎప్పుడూ పెట్టలేదు, model దాన్ని చూడలేదు. RAG తో కావాల్సినప్పుడు ఇవ్వొచ్చు.
- **Hallucination.** Language model అంటే **text ఊహించే system**, నిజాల database కాదు. తెలియనప్పుడు నమ్మేలా అనిపించే తప్పు చెప్పొచ్చు. పని చేయడానికి నిజమైన sources ఇస్తే ఇది బాగా తగ్గుతుంది.
- **Update ఖర్చు.** పెద్ద model ని మళ్లీ train చేయడానికి (కొంచెమైనా) వారాలు, చాలా డబ్బు. RAG లో knowledge base కి కొత్త document కలిపితే చాలు.

అందుకే RAG అన్నిచోట్లా కనిపిస్తుంది: **మళ్లీ train చేయడం కంటే చాలా చౌక, fast**, జవాబులు **ఎక్కువ సరైనవి, ఎక్కువ తాజావి**.

---

## 3. Vector Embeddings {#3-vector-embeddings}

పేరు technical గా ఉంది, కానీ ఆలోచన సులువు.

Computers కి numbers బాగా వచ్చు, **అర్థం** తెలియదు. Computer కి "dog", "puppy" రెండు వేరు వేరు అక్షరాల వరుసలు మాత్రమే. **Vector embeddings** text ని అర్థం పట్టుకునేలా **పొడవైన numbers జాబితా** గా (**vectors**) మారుస్తాయి.

అసలు కిటుకు: **దగ్గర అర్థం ఉన్న text కి దగ్గర numbers వస్తాయి.**

- "dog", "puppy" → **దగ్గరగా** ఉండే vectors
- "dog", "airplane" → **దూరంగా** ఉండే vectors

ప్రతి word, ప్రతి వాక్యం ఒక చుక్కగా ఉన్న పెద్ద map ఊహించుకోండి. ఒకేలాంటి ఆలోచనలు ఒకేచోట గుంపుగా ఉంటాయి, ఊళ్లో బంగారం shops అన్నీ ఒకే వీధిలో ఉన్నట్టు. "King", "queen" పక్కపక్కన. "Car", "vehicle" పక్కపక్కన. నిజమైన map కి తేడా ఒక్కటే, దీనికి రెండు కాదు, వందలు లేదా వేల dimensions.

```text
"dog"      → [0.21, -0.43, 0.88, 0.05, ...]   (e.g. 1,024 numbers)
"puppy"    → [0.19, -0.40, 0.85, 0.07, ...]   ← very similar
"airplane" → [-0.67, 0.31, -0.12, 0.94, ...]  ← very different
```

అర్థాన్ని ఇలా numbers లో చూపించడమే **embedding**. RAG కి పునాది ఇదే, ఎందుకంటే రెండు text ముక్కలు **అర్థంలో** ఎంత దగ్గరో computer కొలవగలదు, అవే words ఉన్నాయా అని మాత్రమే కాదు.

---

## 4. Embedding Models {#4-embedding-models}

Embeddings అంటే numbers అయితే, వాటిని **తయారుచేసేవి** **embedding models**. ఒకే పని చేసే ప్రత్యేకమైన AI model: **text లోపలికి → vector బయటికి**.

Chat models కి వీటికి తేడా:

| Chat model (GPT, Claude) | Embedding model |
|---|---|
| మాట్లాడుతుంది, కొత్త text రాస్తుంది | Text **అసలు** రాయదు, vector మాత్రమే |
| పెద్దది, కొంచెం ఖరీదు | చిన్నది, fast, చాలా చౌక |
| చివరి జవాబు రాయడానికి | Documents, ప్రశ్నలని వెతకగలిగేలా చేయడానికి |

చాలా providers embedding models ఇస్తారు (OpenAI, Google, Cohere, Voyage, ఇంకా). మీరే నడుపుకోగల మంచి open-source వి కూడా ఉన్నాయి. తేడాలు ఇక్కడ:

- **Vector size:** చిన్న vectors దాచడానికి, వెతకడానికి చౌక. పొడవైనవి చిన్న తేడాలు కూడా పట్టుకోగలవు.
- **మీ content కి సరిపోవడం:** కొన్ని మామూలు text కి, కొన్ని code, legal text, చాలా భాషలకి.
- **ఖర్చు, వేగం.**

వాడటం ఇలా:

```python
from openai import OpenAI

client = OpenAI()
result = client.embeddings.create(
    model="text-embedding-3-small",
    input="How long do refunds take?",
)
vector = result.data[0].embedding     # a list of 1,536 numbers
```

> **ముఖ్యమైన rule:** మీ documents కి, users ప్రశ్నలకి **ఒకే embedding model** వాడాలి. వేరు వేరు models ఇచ్చే numbers వేరు వేరు "కొలతల్లో" ఉంటాయి, పోల్చలేం. ఒక దూరాన్ని miles లో, ఇంకోదాన్ని kilometers లో కొలిచి, మార్చకుండా పోల్చినట్టు. Embedding model మార్చితే documents అన్నిటినీ మళ్లీ embed చేయాలి.

---

## 5. Semantic Search {#5-semantic-search}

Embeddings ని ఎక్కువగా వాడేది **semantic search** కి: అవే words కాకుండా **అర్థం** చూసి వెతకడం.

పాత పద్ధతి **keyword search**, మీరు రాసిన words ఉన్న documents నే వెతుకుతుంది. "car repair" అని వెతికితే "car", "repair" కోసం చూస్తుంది. "Automobile Maintenance Guide" అనే సరిగ్గా సరిపోయే document, ఆ words లేవు కాబట్టి అసలు దొరకకపోవచ్చు.

Semantic search వేరేలా:

1. Embedding model తో ప్రశ్నని vector గా మార్చండి.
2. "అర్థాల map" లో దానికి **అతి దగ్గరగా** ఉన్న document vectors వెతకండి.

"car repair", "automobile maintenance" అర్థం దాదాపు ఒకటే, vectors దగ్గరగా ఉంటాయి. అందుకే **ఒక్క word కూడా కలవకపోయినా** document దొరుకుతుంది. Medical shop లో "తలనొప్పి మందు" అంటే, మందు పేరు చెప్పకపోయినా సరైనది తీసి ఇచ్చినట్టు.

Search నాణ్యతలో ఇది పెద్ద ముందడుగు. ఒకే అర్థం ఉన్న words, వేరు వేరుగా అడగడం, వేరు వేరుగా వివరించడం అన్నీ చూసుకుంటుంది, ఎవరూ ప్రతి word కి synonyms జాబితా రాయక్కర్లేదు.

---

## 6. Similarity Search {#6-similarity-search}

**Similarity search** అంటే semantic search ని నడిపే **లెక్క**. "Semantic search" **లక్ష్యం** చెప్తుంది (అర్థంతో వెతకడం). "Similarity search" **చేసే పని** చెప్తుంది: ప్రశ్న vector ని దాచిన vectors తో పోల్చి, అతి దగ్గరవి తీయడం.

ఎక్కువగా వాడే కొలత **cosine similarity**. పెద్ద లెక్కలు వద్దు: ఇది రెండు vectors మధ్య **కోణాన్ని** కొలుస్తుంది.

- దాదాపు **ఒకే దిక్కు** చూస్తుంటే → చాలా దగ్గర అర్థం (score 1 కి దగ్గర).
- **వేరు వేరు దిక్కులు** చూస్తుంటే → వేరే అర్థం (తక్కువ score).

3 numbers ఉన్న చిన్న vectors తో ఉదాహరణ (నిజమైనవాటిలో వందలు, వేలు ఉంటాయి):

```python
import numpy as np

def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

question = np.array([0.9, 0.1, 0.2])
chunk_a  = np.array([0.8, 0.2, 0.1])   # about refunds
chunk_b  = np.array([0.1, 0.9, 0.7])   # about shipping

cosine_similarity(question, chunk_a)    # ≈ 0.99  → very relevant
cosine_similarity(question, chunk_b)    # ≈ 0.30  → not relevant
```

RAG system దాచిన chunks కి ఇలా marks వేసి, **top K** results ఇస్తుంది, మామూలుగా top 3, 5, లేదా 10. అన్నీ model కి ఇవ్వదు, అది నెమ్మది, ఖరీదు, అనవసరం.

(దాచిన **ప్రతి** vector తో పోల్చడం millions ఉన్నప్పుడు నెమ్మది. Vector databases తెలివైన shortcuts తో fast చేస్తాయి, Vector Databases page లో చూద్దాం.)

---

## 7. Chunking Strategies {#7-chunking-strategies}

Documents చాలాసార్లు పొడవుగా ఉంటాయి: 100 pages handbook, భారీ technical manual. మొత్తం document ని **ఒకే** embedding చేయలేరు, చేయకూడదు:

- 100 pages కి ఒకే vector అంటే, ఏ భాగాన్నీ సరిగ్గా చూపించని మసక సగటు.
- ఒక్క పేరాలో జవాబు ఉంటే model కి 100 pages ఇవ్వకూడదు.

అందుకే documents ని **chunks** అనే చిన్న ముక్కలుగా చేసి, ఒక్కోదాన్ని విడిగా embed చేస్తారు. ప్రశ్న రాగానే system సరిగ్గా కావాల్సిన chunk వెతుకుతుంది.

ఎలా విడగొడతారనేది ముఖ్యం. మామూలు పద్ధతులు:

| పద్ధతి | ఎలా? | మంచి | చెడు |
|---|---|---|---|
| **Fixed-size** | ప్రతి N words లేదా tokens కి కోయడం (ఉదా. ప్రతి 500) | సింపుల్ | వాక్యాలు, ఆలోచనలు మధ్యలో తెగొచ్చు |
| **Sentence / paragraph** | సహజంగా ఆగే చోట్ల కోయడం | ఆలోచనలు తెగవు | Chunk sizes ఒక్కోటి ఒక్కోలా |
| **Overlapping** | ప్రతి chunk, ముందుదానిలో కొంచెం మళ్లీ తీసుకుంటుంది | సరిహద్దు మీద ఉన్న ఆలోచనలు పోవు | కొంచెం storage రెండుసార్లు |
| **Semantic** | విషయం మారే చోట కోయడం | ఒక్కో chunk ఒకే పూర్తి ఆలోచన | ఎక్కువ క్లిష్టం, లెక్కించడం నెమ్మది |

Overlapping chunks ఇలా ఉంటాయి. TV serial లో ముందు episode చివరి సీన్ తో మొదలుపెట్టినట్టు:

```text
Chunk 1: [ ...words 1–500... ]
Chunk 2:              [ ...words 451–950... ]      ← 50-word overlap
Chunk 3:                          [ ...words 901–1400... ]
```

Chunk size ఎంచుకోవడం ఒక balance:

- **మరీ చిన్నది:** సందర్భం లేకుండా ఒక్క వాక్యం తికమకపెట్టొచ్చు, తప్పు దారి పట్టించొచ్చు.
- **మరీ పెద్దది:** కావాల్సిన భాగం సంబంధం లేని text లో కలిసిపోతుంది, వెతకడం సరిగ్గా జరగదు.

మామూలు మొదలు: chunk కి కొన్ని వందల tokens, కొంచెం overlap. తర్వాత evaluation results చూసి మార్చుకోండి (Advanced RAG page లో).

---

## 8. Metadata Filtering {#8-metadata-filtering}

ఇప్పటిదాకా అంతా **అర్థం** గురించే. కానీ చాలాసార్లు **గట్టి వివరాలతో** కూడా results తగ్గించాలి. అదే **metadata filtering**.

**Metadata** అంటే "data గురించిన data": ప్రతి chunk తో పాటు దాచే అదనపు వివరాలు:

```json
{
  "text": "Employees receive 25 days of annual leave...",
  "source": "HR Handbook.pdf",
  "department": "HR",
  "updated": "2026-02-10",
  "language": "en",
  "access": "all-staff"
}
```

Metadata filtering, అర్థంతో వెతకడంతో పాటు **గట్టి rules** పెడుతుంది. ఉదాహరణకి:

- **HR** department documents మాత్రమే,
- **గత సంవత్సరంలో update అయినవి** మాత్రమే,
- ఈ user **చూడటానికి అనుమతి ఉన్నవి** మాత్రమే.

ఎందుకు కావాలి? Semantic search కొంచెం మసకగా పనిచేస్తుంది. "January 2026 తర్వాత documents మాత్రమే" అని **హామీ** ఇవ్వలేదు, ఎందుకంటే తేదీ అనేది అర్థానికి సంబంధించింది కాదు, **వాస్తవం**. Online shopping లో "red shirt" అని వెతికి, size, ధర filters పెట్టినట్టు:

- **Metadata filters** గట్టి, rules భాగం చూసుకుంటాయి ("HR నుంచి", "2026 తర్వాత", "user కి అనుమతి ఉంది").
- **Semantic search** అర్థం భాగం చూసుకుంటుంది ("parental leave గురించి").

రెండూ కలిస్తే, విడివిడిగా కంటే చాలా సరైన results. అనుమతుల బట్టి filter చేయడం ముఖ్యమైన **security** అలవాటు కూడా: చదవడానికి అనుమతి లేనిది user కి ఎప్పుడూ కనిపించకూడదు.

---

## 9. Hybrid Search {#9-hybrid-search}

**Hybrid search** అంటే **semantic search**, పాత **keyword search** రెండూ కలిపి, రెండిటి బలాలు తీసుకోవడం:

| | Semantic search | Keyword search |
|---|---|---|
| **దేనిలో గట్టి?** | అర్థం, ఒకే అర్థం ఉన్న words, వేరేలా అడగడం | ఖచ్చితమైన పదాలు: product IDs, error codes, పేర్లు, అరుదైన పొట్టి పేర్లు |
| **దేనిలో బలహీనం?** | `ERR-4021`, `SKU-88A1` లాంటి ఖచ్చితమైన codes | ఒకే ఆలోచనకి వేరే words |

ఉదాహరణ: ఒక user *"How do I fix error ERR-4021 when exporting?"* అని అడిగారు.

- Keyword search, `ERR-4021` ఉన్న doc ని తప్పకుండా వెతుకుతుంది.
- Semantic search, వేరే words లో రాసినా "export failures" గురించిన docs వెతుకుతుంది.

Hybrid search **రెండిటినీ** నడిపి, results ని **కలిపి మళ్లీ వరుసలో పెడుతుంది**. ఎక్కువగా వాడే పద్ధతి **Reciprocal Rank Fusion (RRF)**, ఏ జాబితాలోనైనా పైన ఉన్న documents కి ఎక్కువ marks ఇస్తుంది.

నిజమైన ప్రశ్నల్లో మామూలు ఆలోచనలు, ప్రత్యేకమైన పదాలు కలిసే ఉంటాయి. అందుకే **చాలా production RAG systems మామూలుగానే hybrid search వాడతాయి**.

---

## 10. Sparse vs Dense Retrieval {#10-sparse-vs-dense-retrieval}

పైన చూసిన రెండు పద్ధతులకే ఇవి ఎక్కువ technical పేర్లు. తరచుగా వినిపిస్తాయి.

**Dense retrieval** = embeddings తో చేసే semantic పద్ధతి. Vector లో దాదాపు ప్రతి number కి అర్థం ఉన్న value ఉంటుంది, అందుకే **dense** (దట్టం):

```text
dense:  [0.21, -0.43, 0.88, 0.05, -0.17, 0.62, ...]   (every value used)
```

**Sparse retrieval** = keywords పద్ధతి. పాత, ప్రసిద్ధమైనవి **TF-IDF**, **BM25** (ఇప్పటికీ బాగా వాడతారు). Text ని భారీ vector గా చూపిస్తుంది, vocabulary లోని ప్రతి word కి ఒక గడి, **దాదాపు అన్నీ సున్నాలు**. Document లో నిజంగా ఉన్న words కే value. అందుకే **sparse** (పల్చన):

```text
sparse: [0, 0, 0, 2.1, 0, 0, 0, ..., 0, 1.4, 0, ...]   (mostly zeros)
          ↑ only slots for words in the text are non-zero
```

భాషలోని అన్ని words ఉన్న పెద్ద checklist లో, document తనలో ఉన్న words కే tick పెట్టినట్టు. ఖచ్చితంగా పోల్చడంలో అద్భుతం, అర్థం మాత్రం అసలు తెలియదు. దానికి "car", "automobile" సంబంధం లేని రెండు గడులు.

అంటే **hybrid search = dense retrieval + sparse retrieval, కలిపి**. Dense లోని అర్థం, sparse లోని ఖచ్చితత్వం రెండూ.

---

## 11. Context Assembly {#11-context-assembly}

వెతికాక మీ దగ్గర సంబంధం ఉన్న chunks కుప్ప ఉంటుంది. **Context assembly** అంటే వాటిని శుభ్రంగా, వరుసగా సర్ది, user ప్రశ్నతో పాటు model కి ఇచ్చే package చేయడం. చిన్న పనిలా అనిపిస్తుంది, కానీ జవాబు నాణ్యత మీద బాగా ప్రభావం చూపిస్తుంది.

చూసుకోవాల్సినవి:

- **వరుస ముఖ్యం.** పొడవైన input మధ్యలో ఉన్నదాన్ని models ఒక్కోసారి తక్కువ పట్టించుకుంటాయి ("lost in the middle" సమస్య). అందుకే చాలా systems అతి ముఖ్యమైన chunks ని **మొదట్లో** లేదా **చివర్లో** పెడతాయి.
- **ఒకేలాంటివి తీసేయండి.** మూడు chunks ఒకటే చెప్తుంటే, మూడూ పెట్టడం చోటు వృథా (tokens కి డబ్బు కూడా, Week 6), లాభం లేదు.
- **హద్దులో ఉంచండి.** Chunks, ప్రశ్న, సూచనలు అన్నీ model **context window** (Week 6) లో పట్టాలి, జవాబుకి చోటు మిగలాలి.
- **స్పష్టంగా పేరు పెట్టండి.** ప్రతి chunk ఎక్కడ మొదలు, ఎక్కడ ముగింపు, ఏ source నుంచి అని రాయండి. అప్పుడు model వాటిని వేరు చేసి **cite** చేయగలదు.

బాగా సర్దిన context ఇలా ఉంటుంది:

```text
You are a helpful assistant. Answer using ONLY the sources below.
Cite sources like [1]. If the answer isn't in the sources, say you don't know.

[1] Source: Returns Policy (updated 2026-01-15)
Customers may return most items within 30 days of delivery...

[2] Source: Returns Policy (updated 2026-01-15)
Refunds are issued to the original payment method within 14 days...

Question: I returned a jacket last week. When will I get my money back?
```

Context assembly అంటే **సర్దే step**: పనికొచ్చే ముక్కల కుప్పని, model బాగా వాడుకోగల, పేర్లు పెట్టిన చక్కని కట్టగా మార్చడం.

---

## 12. Grounding AI Responses {#12-grounding-ai-responses}

చివరిగా **grounding**: ఈ page లోని అన్నీ చేరాలనుకునే లక్ష్యం.

**Grounding** అంటే model జవాబు తన మసక జ్ఞాపకం నుంచి కాదు, **check చేయగల నిజమైన sources ఆధారంగా** ఉండేలా చూడటం. Hallucination కి మందు ఇదే.

ఈ page లోని ప్రతి పద్ధతి (embeddings, chunking, metadata filtering, hybrid search, context assembly) model కి జవాబుకి ఆధారంగా **సరైన నిజమైన sources** ఇవ్వడానికే. RAG బాగా పనిచేస్తే, జవాబులోని ప్రతి మాట ఏ chunk నుంచి వచ్చిందో **వెనక్కి వెళ్లి చూపించొచ్చు**.

Grounding ని గట్టిచేసే రెండు ముఖ్యమైన దారులు:

- **స్పష్టమైన సూచనలు:** "ఇచ్చిన context నుంచి **మాత్రమే** జవాబు చెప్పు. అక్కడ లేకపోతే 'I don't know' అని చెప్పు." కల్పించడం కంటే తెలియదని ఒప్పుకోవడమే చాలా మంచిది.
- **Citations:** ప్రతి మాట ఏ source నుంచి వచ్చిందో చెప్పమనండి. Users తామే check చేసుకోవచ్చు, తప్పులు సులువుగా దొరుకుతాయి.

పోల్చండి:

```text
❌ Ungrounded: "Refunds usually take 3–5 business days."   (sounds plausible, but made up)
✅ Grounded:   "Refunds are issued within 14 days to your original payment method [2]."
```

ధీమాగా చెప్పిన తప్పు నిజంగా హాని చేసే చోట grounding అతి ముఖ్యం: చట్టం, వైద్యం, డబ్బు, company లోపలి rules. RAG వల్ల model "సరైనదిలా **అనిపించడంలో** గొప్ప" నుంచి "నిజంగా **సరైనది** చెప్పడం" వైపు వెళ్తుంది.

తప్పులు పూర్తిగా పోవు. తప్పు chunk రావొచ్చు, model source ని తప్పుగా చదవొచ్చు. అందుకే తర్వాత page లోని **evaluation** పద్ధతులు (Week 10 లో production monitoring కూడా) ఇంకా ముఖ్యం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Step | Concept | సింపుల్ గా |
|---|---|---|
| Prepare | **Chunking** | Documents ని ఒక్కో విషయం ఉన్న ముక్కలుగా చేయడం |
| Prepare | **Embedding models / embeddings** | ప్రతి chunk ని అర్థం పట్టుకున్న vector గా మార్చడం |
| Prepare | **Metadata** | Source, తేదీ, department, అనుమతి లాంటి వివరాలు కలపడం |
| Search | **Semantic / similarity search** | ప్రశ్నకి అర్థంలో అతి దగ్గర chunks వెతకడం |
| Search | **Hybrid search** (dense + sparse) | అర్థంతో, keywords తో వెతకడం కలపడం |
| Search | **Metadata filtering** | గట్టి rules పెట్టడం: తేదీ, department, అనుమతులు |
| Answer | **Context assembly** | మంచి chunks ని పేర్లతో, స్పష్టంగా సర్దడం |
| Answer | **Grounding** | Sources నుంచి మాత్రమే జవాబు, citations తో |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **RAG, closed-book exam ని open-book exam గా మారుస్తుంది.** సరైన సమయంలో సరైన pages ఇస్తుంది కాబట్టి జవాబులు తాజాగా, మీకు సంబంధించినవిగా, నిజమైన sources దాకా చూపించగలిగేలా ఉంటాయి.

తర్వాత **Advanced RAG** లో కష్టమైన సందర్భాలు చూద్దాం: చాలా documents లో ఉన్న జవాబులు, ప్రశ్నలని మెరుగుపరచడం, re-ranking, citations, images, diagrams, knowledge graphs, agents తో వెతకడం, మీ RAG system నిజంగా పనిచేస్తోందో కొలవడం.
