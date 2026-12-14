---
title: "Vector Databases"
description: "Vectors ని దాచి, milliseconds లో వెతికే databases: Pinecone, Qdrant, Chroma, pgvector, index రకాలు, ANN search, storage పొదుపు."
weight: 62
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

RAG Foundations page లో document chunks ని **embeddings** గా (అర్థం పట్టుకునే numbers జాబితా) మార్చి, ప్రశ్నకి అతి దగ్గరవి వెతికాం. కానీ ఆ millions vectors నిజంగా **ఎక్కడ ఉంటాయి**? Milliseconds లో ఎలా వెతుకుతారు?

ఆ పని **vector database** ది: vectors ని **దాచడానికి**, **అతి దగ్గరవాటిని fast గా వెతకడానికి** తయారైన database.

మామూలు database ఎందుకు సరిపోదు? మామూలు database ఖచ్చితమైన ప్రశ్నలకి అద్భుతం: *"ID 4512 ఉన్న customer ని వెతుకు."* Vector database పూర్తిగా వేరే రకం ప్రశ్నకి జవాబు చెప్తుంది: *"ఈ ప్రశ్నకి **అర్థంలో** అతి దగ్గరగా ఉన్న 5 chunks వెతుకు."* Millions vectors లో దీన్ని fast గా చేయడానికి ప్రత్యేకమైన పద్ధతులు కావాలి.

ఇలా ఊహించుకోండి: మామూలు database **phone book** లాంటిది, ఖచ్చితమైన పేరు వెతుకుతారు. Vector database అంటే **librarian** ని "ఇలాంటి పుస్తకాలు ఇంకా చూపించండి" అని అడగడం. Librarian ప్రతి పుస్తకం చూడరు. ఏ అల్మారాల దగ్గరికి వెళ్లాలో తెలుసు.

ఈ page లో:

- **Vector databases లోపల ఎలా పనిచేస్తాయి** (architecture).
- **ప్రసిద్ధమైనవి**: Pinecone, Qdrant, Chroma, Weaviate, Milvus, FAISS, pgvector లాంటి ప్రత్యామ్నాయాలు.
- **Search ని fast చేసే కిటుకులు**: index రకాలు, approximate nearest neighbor (ANN) search.
- మీ data ని **design చేయడం, మెరుగుపరచడం**: collections, storage తగ్గించడం.

> **గమనిక:** vector databases చాలా వేగంగా మారే రంగం. ధరలు, features, ఏ products ఉన్నాయి అనేది కూడా తరచుగా మారుతుంది. నిజమైన నిర్ణయం తీసుకునే ముందు ఒక్కో vendor ప్రస్తుత docs చూడండి.

---

## 1. Vector Database Architecture {#1-vector-database-architecture}

ప్రతి vector database మూడు ముఖ్యమైన పనులు చేస్తుంది:

| పని | అర్థం |
|---|---|
| **Store** | Millions vectors దాకా దాచడం, అసలు text, metadata (source, తేదీ, department...) తో సహా |
| **Index** | Vectors ని **ముందుగానే** తెలివిగా సర్దిపెట్టడం, search ప్రతి vector ని చూడక్కర్లేకుండా (Section 8) |
| **Search** | ప్రశ్న vector ఇస్తే, అతి దగ్గర vectors ని తొందరగా ఇవ్వడం |

వీటి చుట్టూ production vector database లో మామూలుగా ఇవి కూడా ఉంటాయి:

- Vectors పక్కనే **metadata store**. "HR documents మాత్రమే", "2026 తర్వాత update అయినవి" లాంటి filters (metadata filtering, RAG Foundations page) search ని తొందరగా తగ్గించడానికి.
- మీ app వాడే **API**: "ఈ vector పెట్టు", "అతి దగ్గరవి వెతుకు", "ఈ vector తీసేయ్".
- **Distributed design.** వందల millions vectors కి ఒక machine memory, శక్తి సరిపోవు. Data ని చాలా machines మధ్య పంచుతారు (**shard**), ఒక్కోటి తన భాగం వెతుకుతుంది, results ని **కలుపుతారు**.
- **Persistence.** Data disk లో save అవుతుంది, restart, crash అయినా ఉంటుంది. వేగవంతమైన కానీ తాత్కాలికమైన memory లో మాత్రమే కాదు.
- **Updates.** Documents మారతాయి, కాబట్టి అన్నీ మొదటి నుంచి కట్టకుండానే vectors కలపాలి, మార్చాలి, తీసేయాలి.

---

## 2. Pinecone {#2-pinecone}

**Pinecone** బాగా పేరున్న vector databases లో ఒకటి. **Fully managed**: servers అన్నీ Pinecone నడుపుతుంది, మీరు internet ద్వారా కలుస్తారు, LLM API పిలిచినట్టే. Install లేదు, servers లేవు, scaling గురించి ఆలోచన లేదు.

- **Vector search కోసం మాత్రమే కట్టింది**, అందుకే ఈ ఒక్క పనికి బాగా మెరుగుపరిచారు.
- వేల నుంచి millions vectors కి పెరిగినా **తనంతట తానే scale** అవుతుంది.

**ఇబ్బందులు:** సౌకర్యానికి డబ్బు ఇస్తారు, లోపలి నియంత్రణ తక్కువ, మీరే నడిపేదానితో పోలిస్తే data పెరిగేకొద్దీ ఖర్చు పెరగొచ్చు.

**ఎవరికి మంచిది?** Infrastructure నిపుణులు లేకుండానే, నమ్మకమైన RAG system తొందరగా నడవాలనుకునే teams కి.

---

## 3. Qdrant {#3-qdrant}

**Qdrant** ("quadrant" అని పలుకుతారు) కూడా vector search కోసమే కట్టింది, కానీ **open source**: ఎవరైనా code చూడొచ్చు, వాడొచ్చు, free గా నడపొచ్చు. **మీరే నడపొచ్చు** (మీ servers లేదా laptop లో), లేదా **Qdrant Cloud** వాడొచ్చు (managed, Pinecone లాగా).

- **Fast, memory పొదుపు**, కొంతవరకు **Rust** లో రాయడం వల్ల, అది వేగవంతమైన software కి పేరున్న language.
- **అద్భుతమైన filtering**: metadata filters ని vector search తో కలపడంలో ప్రత్యేకంగా మంచిది.

**ఎవరికి మంచిది?** ఎక్కువ నియంత్రణ కావాలి, పెరిగే subscription ఖర్చు వద్దు, లేదా privacy, compliance కోసం data అంతా సొంత servers లోనే ఉండాలి అనుకునే teams కి.

---

## 4. ChromaDB {#4-chromadb}

**ChromaDB** ("Chroma") **మొదలుపెట్టడం చాలా సులువు** అని పేరున్న open-source vector database. **RAG నేర్చుకోవడానికి, prototypes కి, చిన్న projects కి** అందరూ ముందు ఇదే తీసుకుంటారు.

Python script లోనే కొన్ని lines తో నడుస్తుంది, server లేదు, account లేదు. Memory లో నడుస్తుంది, లేదా మీ folder లో save చేస్తుంది:

```python
import chromadb

client = chromadb.Client()                       # in-memory, nothing to set up
docs = client.create_collection("company_docs")

docs.add(
    ids=["1", "2", "3"],
    documents=[
        "Refunds are issued within 14 days.",
        "Employees get 25 days of annual leave.",
        "Our office is closed on public holidays.",
    ],
    metadatas=[{"dept": "support"}, {"dept": "hr"}, {"dept": "hr"}],
)

results = docs.query(query_texts=["How much holiday do I get?"], n_results=1)
print(results["documents"])   # [['Employees get 25 days of annual leave.']]
```

మామూలుగా వచ్చే embedding model తో Chroma మీ కోసం embeddings కూడా తయారుచేస్తుంది. నేర్చుకునేటప్పుడు విడి step అక్కర్లేదు.

**ఇబ్బంది:** సింపుల్ రూపంలో ఇది Pinecone, లేదా బాగా set చేసిన Qdrant, Milvus cluster లాంటి భారీ, ఎక్కువ traffic స్థాయికి తయారవలేదు.

**అందరూ వెళ్లే మంచి దారి:** Chroma తో కట్టి ప్రయోగాలు చేయండి, మీ స్థాయికి **నిజంగా** అవసరమైతే పెద్ద system కి వెళ్లండి. ముందు cycle నేర్చుకుని తర్వాత bike కొన్నట్టు.

---

## 5. Weaviate {#5-weaviate}

**Weaviate** open-source vector database (మీరే నడపొచ్చు, managed cloud కూడా ఉంది), మొదటి నుంచే AI features లోపల కలిపి కట్టింది.

ప్రత్యేకతలు:

- **Embeddings తనే తయారుచేస్తుంది.** చాలా databases కి embeddings మీరే తయారుచేసి పంపాలి. Weaviate మీ కోసం embedding model provider ని తనే పిలవగలదు, కలపాల్సిన ముక్కలు తక్కువ.
- **Hybrid search లోపలే ఉంది.** Semantic, keyword search (RAG Foundations page) ని install చేయగానే కలిపి ఇస్తుంది.
- **వరుసైన data model.** Properties ఉన్న object రకాలు ("collections") చెప్తారు, మామూలు database లో tables, columns లాగా. మామూలు text తో పాటు structured data కూడా ఉంటే బాగా పనికొస్తుంది.

**ఎవరికి మంచిది?** Hybrid search, embeddings తయారీ లోపలే కావాలనుకునే, లేదా బాగా structured data ఉన్న teams కి.

---

## 6. Milvus {#6-milvus}

**Milvus** **భారీ స్థాయి** కోసం కట్టిన open-source vector database: కష్టమైన, ఎక్కువ traffic ఉన్న production systems లో **billions** vectors. ఇది LF AI & Data Foundation (Linux Foundation లో భాగం) project, open-source vector databases లో బాగా పాతది, పరీక్షకి నిలబడినది, ముఖ్యంగా పెద్ద companies లో.

- భారీ data ని చాలా machines మీద పరిచే **distributed architecture**.
- **చాలా index రకాలు** (Section 8), వేగం, ఖచ్చితత్వం, memory మధ్య balance మీద బాగా నియంత్రణ.

**ఇబ్బంది:** నేర్చుకోవడం కష్టం, బాగా నడపడానికి infrastructure అనుభవం ఎక్కువ కావాలి. Chroma సులువుకి పూర్తిగా వ్యతిరేకం.

**ఎవరికి మంచిది?** నిజంగా పెద్ద స్థాయి అవసరాలు, distributed system నడిపే నైపుణ్యం ఉన్న పెద్ద engineering teams కి. (Managed version, Zilliz Cloud కూడా ఉంది.)

---

## 7. FAISS {#7-faiss}

**FAISS** (Facebook AI Similarity Search) ని Meta తయారుచేసింది. పైన ఉన్న అన్నిటికంటే వేరు: **FAISS ఒక library, database కాదు**.

| పూర్తి vector database (Pinecone, Qdrant, ...) | FAISS |
|---|---|
| మీరు కలిసే network API | మీ program లోపలే పిలిచే code |
| Data save చేయడం లోపలే ఉంది | Save, load మీరే చూసుకోవాలి |
| Metadata filtering లోపలే ఉంది | మీరే కట్టుకోవాలి |
| వాడటానికి రెడీ | ఒక ఇటుక మాత్రమే |

FAISS అంటే అసలు లెక్క సమస్య కోసం బాగా మెరుగుపరిచిన algorithms toolkit: **భారీ సంఖ్యలో vectors ని fast గా వెతకడం**. ఎంత మంచిదంటే, కొన్ని పూర్తి vector databases లోపల FAISS నే (లేదా దాని ఆలోచనలని) వాడతాయి. రెడీ car కాదు, గట్టి engine మాత్రమే.

**ఎవరికి మంచిది?** గరిష్ట నియంత్రణ, అసలైన వేగం కావాలి, storage, metadata, network మీరే కట్టుకోగలరు అనుకునే researchers, developers కి. "నాకు RAG system నడిస్తే చాలు" అనేవాళ్లు నేరుగా దీన్ని తీసుకోవడం తక్కువ.

---

## 8. Index Types {#8-index-types}

Vector databases fast గా వెతకడానికి అసలు రహస్యం indexing, కాబట్టి లోపలికి వెళ్దాం.

10 million vectors దాచారు, కొత్త ప్రశ్న వచ్చింది అనుకోండి. సింపుల్ దారి, ప్రశ్నని **10 million తో** ఒక్కోటిగా పోల్చడం. దీన్ని **flat** లేదా **brute-force** search అంటారు. ఎప్పుడూ ఖచ్చితంగా అతి దగ్గరవే దొరుకుతాయి, కానీ ఎక్కువ ఉంటే **చాలా నెమ్మది**.

**Index** అంటే **ముందుగానే** కట్టిన తెలివైన నిర్మాణం. Search చాలా vectors ని వదిలేసి వెళ్లగలదు. మామూలు రకాలు:

| Index | ఎలా (సింపుల్ గా)? | వేగం | ఖచ్చితత్వం | Memory |
|---|---|---|---|---|
| **Flat** | ప్రతి vector తో పోల్చడం | ఎక్కువ ఉంటే నెమ్మది | పూర్తిగా | ఎక్కువ |
| **IVF** (Inverted File) | Vectors ని గుంపులు చేసి, దగ్గర గుంపులు కొన్నిటిలోనే వెతకడం | Fast | చాలా బాగు | మధ్యస్థం |
| **HNSW** (Hierarchical Navigable Small World) | Vectors మధ్య "shortcut" links ఉన్న పొరల వల | చాలా fast | అద్భుతం | కొంచెం ఎక్కువ |
| **PQ** (Product Quantization) | చాలా తక్కువ memory వాడేలా vectors ని compress చేయడం | Fast | బాగు | చాలా తక్కువ |

ఒక్కోటి మనసులో బొమ్మగా:

- **IVF** అంటే supermarket ని sections గా సర్దినట్టు. Biscuits కావాలంటే అన్ని అల్మారాలు చూడకుండా నేరుగా snacks section కి వెళ్తారు.
- **HNSW** అంటే highways, ఊరి రోడ్లు కలిపి ప్రయాణం చేసినట్టు. పై పొరల్లో కొన్ని దూరపు links తొందరగా సరైన ప్రాంతానికి చేరుస్తాయి, కింది పొరల్లో చాలా చిన్న links సరైన ఇంటి దగ్గరికి. వేగం, ఖచ్చితత్వం మధ్య అద్భుతమైన balance, అందుకే modern vector databases లో **ఎక్కువగా ఇదే default**.
- **PQ** **memory పొదుపు** కోసం: ప్రతి number ని పూర్తి ఖచ్చితత్వంతో కాకుండా, vector ని దాదాపుగా దాస్తుంది. Vectors మరీ ఎక్కువై memory లో పట్టనప్పుడు IVF తో **కలిపి** ("IVF-PQ") వాడతారు.

చాలా vector databases లో index రకాన్ని మీరే ఎంచుకోవచ్చు. మీకు ఏది ముఖ్యమో దాన్ని బట్టి: వేగం, ఖచ్చితత్వం, memory.

---

## 9. ANN Search {#9-ann-search}

**ANN** అంటే **Approximate Nearest Neighbor**. Billions vectors లో కూడా vector search అంత fast అవ్వడానికి కారణం ఇదే.

- **Nearest neighbor** search **నిజంగా** అతి దగ్గర vectors వెతుకుతుంది. Flat search ఇచ్చేది ఇదే, పూర్తి ఖచ్చితత్వంతో.
- **Approximate** nearest neighbor search, అతి దగ్గరవాటిలో **దాదాపు తప్పకుండా** ఉండే results ని ఒప్పుకుంటుంది, కానీ ప్రతిసారీ ఖచ్చితంగా అవే అని **హామీ లేదు**.

"దాదాపు" తో ఎందుకు సరిపెట్టుకోవాలి? ఎందుకంటే ఈ బేరంలో లాభం మనదే:

| | Exact (flat) search | ANN (ఉదా. HNSW) |
|---|---|---|
| ఖచ్చితత్వం | 100% | మామూలుగా నిజమైన top results లో 95–99% |
| Millions vectors మీద వేగం | Seconds (లేదా ఇంకా ఎక్కువ) | Milliseconds |

ముందు section లోని IVF, HNSW రెండూ ANN పద్ధతులే.

నిజమైన apps లో (RAG, recommendations, image search) ఆ చిన్న తేడా దాదాపు ఎప్పుడూ తెలియదు. గణితం ప్రకారం సరైన 3వ, 4వ chunks బదులు 4వ, 5వ వచ్చినా, చివరి జవాబు మామూలుగా అంతే బాగుంటుంది. కానీ వేగం తేడా వల్ల app **వెంటనే** స్పందించినట్టు, లేదా **పాడైపోయినట్టు** అనిపిస్తుంది. దగ్గరలో ATM వెతికేటప్పుడు, ఊళ్లో అన్నీ కొలవకుండా దగ్గరగా కనిపించినదానికి వెళ్లినట్టు.

ఈ balance మార్చడానికి చాలా vector databases ఒక **knob** ఇస్తాయి. ఉదా. HNSW లో ఎంతమంది అభ్యర్థులని చూడాలో చెప్పే setting (మామూలుగా `ef` అంటారు): ఎక్కువైతే ఖచ్చితం కానీ నెమ్మది, తక్కువైతే fast కానీ కొంచెం తక్కువ ఖచ్చితం.

---

## 10. Collection Design {#10-collection-design}

**Collection** అంటే vector database లో ఒక పేరున్న vectors గుంపు, మామూలు database లో **table** లాంటిది. (కొన్ని databases దీన్ని "index" లేదా "namespace" అంటాయి. ఇది తికమకే, ఎందుకంటే Section 8 లోని search నిర్మాణాన్ని కూడా "index" అనే అంటారు.)

**Collection design** అంటే మీ data ని ఎలా సర్దాలో ప్లాన్ చేయడం. మూడు ముఖ్యమైన నిర్ణయాలు:

**1. ఎన్ని collections, data ని ఎలా పంచాలి?** Company documents అన్నీ ఒకే collection లోనా, లేదా HR, engineering, sales కి విడివిడిగానా?

| ఒకే పెద్ద collection | ఒక్కో విభాగానికి విడి collection |
|---|---|
| ✅ అన్నిటిలో కలిపి వెతకడం సులువు | ✅ చిన్న, fast, దృష్టి పెట్టిన searches |
| ✅ చూసుకోవడం సింపుల్ | ✅ అనుమతులు సులువు (HR docs HR కి మాత్రమే) |
| ❌ అనుమతులు పూర్తిగా metadata filters మీదే | ❌ ఒక ప్రశ్నకి కొన్ని విభాగాలు కావాలంటే కష్టం |

అందరికీ సరిపోయే ఒకే జవాబు లేదు. మీ అవసరాన్ని బట్టి.

**2. ఏ metadata దాచాలి?** మీకు కావాల్సిన filters ముందే ఆలోచించండి (తేదీ? రాసినవాళ్లు? department? document రకం? అనుమతి స్థాయి?), **మొదటి రోజు నుంచే** దాచండి. తర్వాత ఒక field కలపాలంటే చాలాసార్లు **ప్రతి document ని మళ్లీ process చేయాలి**.

**3. Data ఎలా మారుతుంది?** రోజూ documents కలుస్తాయా? మారతాయా? తీసేస్తారా? మొదటి నుంచే మార్పుకి design చేయండి. మారని IDs వాడండి (ఉదా. `"hr-handbook-v3-chunk-12"`), document update అయినప్పుడు దాని chunks వెతికి మార్చొచ్చు.

---

## 11. Vector Storage Optimization {#11-vector-storage-optimization}

Millions vectors వచ్చాక వాటిని పొదుపుగా **దాచడమే** ఒక సవాలు. ఎందుకో సింపుల్ లెక్క:

```text
1,000,000 vectors × 1,536 dimensions × 4 bytes per number
  ≈ 6.1 GB of memory, just for the raw vectors
```

దీన్ని అదుపులో ఉంచే పద్ధతులు:

- **Quantization:** ప్రతి number ని **తక్కువ ఖచ్చితత్వంతో** దాచడం. పైన చూసిన PQ index కి దగ్గర బంధువు.

  | Format | పై ఉదాహరణకి memory | ఖచ్చితత్వం మీద ప్రభావం |
  |---|---|---|
  | 32-bit floats (పూర్తి ఖచ్చితత్వం) | ~6.1 GB | పోల్చడానికి మొదటిది |
  | 8-bit integers (scalar quantization) | ~1.5 GB (4× చిన్నది) | మామూలుగా చాలా తక్కువ |
  | 1-bit (binary quantization) | ~0.2 GB (32× చిన్నది) | తెలుస్తుంది, అందుకే top results కి పూర్తి ఖచ్చితత్వంతో మళ్లీ marks వేస్తారు |

- **సరైన vector size ఎంచుకోండి.** పొడవైన vectors చిన్న తేడాలు పట్టుకుంటాయి, కానీ దాచడానికి, వెతకడానికి ఖర్చు ఎక్కువ. కొన్ని embedding models **చిన్న** vectors అడగనిస్తాయి. అలవాటుగా అతి పెద్దది కాకుండా, మీ పనికి నిజంగా కావాల్సింది ఎంచుకోండి.
- **Tiered storage.** తరచుగా వాడే vectors ని fast memory (RAM) లో, అరుదుగా వాడేవాటిని చౌకైన, నెమ్మదైన storage (disk) లో ఉంచి, కావాల్సినప్పుడే load చేయండి. రోజూ వేసుకునే బట్టలు బయట, పెళ్లి బట్టలు అటక మీద పెట్టినట్టు.
- **ఎప్పటికప్పుడు శుభ్రం చేయడం, duplicates తీసేయడం.** కాలంతో పాతవి, duplicates, ఎవరికీ చెందని vectors పేరుకుపోతాయి. ఉదా. document update అయింది, పాత version తీసేయలేదు. చోటు వృథా మాత్రమే కాదు, అవి **results లో వచ్చి** జవాబులని తికమకపెడతాయి, RAG Foundations page లోని grounding ని పాడుచేస్తాయి. తరచుగా శుభ్రం చేయండి.

ఇవన్నీ vector databases అంతా కనిపించే అవే మూడు విషయాలని balance చేస్తాయి: **వేగం, ఖచ్చితత్వం, ఖర్చు**.

---

## 12. Do You Need a Separate Vector Database at All? {#12-do-you-need-a-separate-vector-database-at-all}

పైన చూసినవన్నీ **దీనికోసమే కట్టిన** vector databases. కానీ ఇప్పుడు చాలా **మామూలు** databases లో కూడా vector search ఉంది, చాలా teams కి అదే సులువైన ఎంపిక:

- **pgvector**, **PostgreSQL** కి vector search కలుపుతుంది. మీరు ఇప్పటికే నడుపుతున్న database లో, మామూలు rows పక్కనే vectors ఉంటాయి. కొత్త system నడపక్కర్లేదు, మామూలు SQL filters, joins తో vector search కలపడం సులువు:

  ```sql
  SELECT title, content
  FROM documents
  WHERE department = 'HR'
  ORDER BY embedding <=> '[0.12, -0.48, ...]'   -- <=> means cosine distance
  LIMIT 5;
  ```

  ఇప్పటికే Postgres వాడుతూ, vectors మరీ ఎక్కువ లేని teams కి ఇది చాలాసార్లు మంచి మొదటి ఎంపిక. చాలా పెద్ద, కష్టమైన పనులకి ఇంకా tuning, లేదా దీనికోసమే ఉన్న engine కావొచ్చు.

- **Search engines, document databases** (**Elasticsearch, OpenSearch, MongoDB Atlas**) చాలావాటిలో ముందే ఉన్న keyword search పక్కనే vector search ఇస్తాయి, **hybrid search** సులువవుతుంది.
- **LanceDB**, **Turbopuffer** లాంటి **కొత్తవి** కూడా ఉన్నాయి. ఒక్కో పోలిక ఒక్కోదాన్ని పొగుడుతుంది, అంటే ఈ రంగం ఇంకా మారుతోంది.

**సులువైన rule:** మీరు ఇప్పటికే నడుపుతున్న database, మీ స్థాయికి సరిపడా vector search చేస్తే **అక్కడే మొదలుపెట్టండి**. అది సరిపోనప్పుడు, లేదా ప్రత్యేకమైన బలాలు కావాల్సినప్పుడు (చాలా పెద్ద స్థాయి, గట్టి filtering, పూర్తిగా managed) దీనికోసమే ఉన్న vector database కి వెళ్లండి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| ఎంపిక | రకం | దేనికి మంచిది? |
|---|---|---|
| **Pinecone** | Fully managed | తొందరగా మొదలు, infrastructure పని లేదు |
| **Qdrant** | Open source + cloud | వేగం, గట్టి filtering, మీరే నడపడం |
| **Chroma** | Open source, తేలిక | నేర్చుకోవడం, prototypes, చిన్న apps |
| **Weaviate** | Open source + cloud | Hybrid search, embeddings తయారీ లోపలే |
| **Milvus** | Open source, distributed | పెద్ద companies లో billions vectors |
| **FAISS** | Library | సొంత systems, research, గరిష్ట నియంత్రణ |
| **pgvector / Elasticsearch / OpenSearch / MongoDB** | Vector search ఉన్న మామూలు databases | తక్కువ systems నడపాలనుకునే teams |

| Concept | ఒక్క line లో |
|---|---|
| **Index** | Search చాలా vectors ని వదిలేసేలా ముందే కట్టిన నిర్మాణం |
| **HNSW** | అందరూ వాడే default: పొరల shortcuts, fast, ఖచ్చితం |
| **ANN** | కొంచెం ఖచ్చితత్వం ఇచ్చి, చాలా వేగం తీసుకోవడం |
| **Collections** | Vectors ని ఎలా సర్దుతారో. Metadata, updates ముందే ప్లాన్ చేయండి |
| **Quantization** | తక్కువ ఖచ్చితత్వంతో దాచి, చాలా memory మిగుల్చుకోవడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **vector database "దగ్గర అర్థం" ఉన్నవాటిని fast గా వెతకగలదు, ఎందుకంటే vectors ని ముందే తెలివిగా సర్దుతుంది, "పూర్తిగా సరైనది" బదులు "దాదాపు సరైనది" తో సరిపెట్టుకుంటుంది.**

తర్వాత **Document Processing & Data Ingestion** లో ఈ database కి ఏదైనా చేరే ముందు జరగాల్సింది చూద్దాం: గందరగోళమైన PDFs చదవడం, text శుభ్రం చేయడం, అనుమతులు కాపాడటం, documents మారినప్పుడు అన్నీ ఒకేలా ఉంచడం.
