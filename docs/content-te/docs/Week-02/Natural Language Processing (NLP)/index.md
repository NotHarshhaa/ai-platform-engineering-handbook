---
title: "Natural Language Processing (NLP)"
description: "Text ని classify చేద్దాం, అందులో పేర్లు వెతుకుదాం: TF-IDF, embeddings, BERT లాంటి models, చిన్న model ఎప్పుడు LLM కంటే మేలో."
weight: 38
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Company కి తెలిసినదాంట్లో చాలా భాగం రాసి ఉంటుంది: emails, tickets, contracts, reviews. ఆ text తో పనిచేసే AI భాగమే **natural language processing (NLP)**.

ఈ రోజుల్లో ప్రతి వాక్యాన్నీ LLM కి పంపేయొచ్చు. కొన్నిసార్లు అదే సరైనది. కానీ రోజుకి ఇరవై లక్షల support tickets కి "billing", "bug", "question" అని label పెట్టాలి అనుకోండి. చిన్న model ఆ పని milliseconds లో, దాదాపు ఉచితంగా, మీ సొంత server మీద చేస్తుంది. LLM కూడా చేస్తుంది, కానీ నెమ్మదిగా, చాలా ఎక్కువ ఖర్చుతో.

ఒక పోలిక: LLM అంటే ఏదైనా చేయగల గొప్ప consultant. ఉత్తరాలు వేరు చేయడానికి consultant ని పెట్టుకోరు కదా.

ఈ page లో పదాలు లెక్కపెట్టడం నుంచి చిన్న transformers దాకా **అన్ని tools** చూసి, ఎలా ఎంచుకోవాలో నేర్చుకుందాం.

| Sections | ప్రశ్న |
|---|---|
| 1 | NLP ఏ పనులు చేస్తుంది? |
| 2–3 | Text numbers గా ఎలా మారుతుంది, పనిచేసే అతి సింపుల్ దారి ఏది? |
| 4–5 | చిన్న transformer models అదనంగా ఏం ఇస్తాయి? |
| 6–7 | ఎలా కొలవాలి, ఏ tool ఎంచుకోవాలి? |

---

## 1. The Common Jobs {#1-the-common-jobs}

| పని | Input → output | ఉదాహరణ |
|---|---|---|
| **Text classification** | Text → ఒక label | Ticket → "billing" |
| **Sentiment analysis** | Text → భావం | Review → negative |
| **Named entity recognition (NER)** | Text → అందులో ఉన్న పేర్లు | "Asha from Acme" → మనిషి, company |
| **Semantic similarity** | రెండు texts → అర్థం ఎంత దగ్గర | ఒకే విషయం మీద వచ్చిన tickets వెతకడం |
| **Extraction** | Text → fields | Invoice → number, date, total |
| **Translation, summarization** | Text → కొత్త text | పెద్ద report → మూడు వాక్యాలు |

మొదటి నాలుగింటికి మామూలుగా చిన్న, చవకైన దారి ఉంటుంది. చివరి రెండిటిలో **రాయడం**, లేదా రకరకాల input ఉంటాయి. LLMs బలం అక్కడే.

---

## 2. Turning Text Into Numbers {#2-turning-text-into-numbers}

Models కి numbers కావాలి. దీనికి మూడు తరాల జవాబులు ఉన్నాయి, మూడూ ఇప్పటికీ వాడుతున్నారు:

| దారి | "the bank was closed" ని ఎలా చూస్తుంది? | "refund" ≈ "money back" అని తెలుసా? |
|---|---|---|
| **పదాల లెక్క (TF-IDF)** | ఏ పదాలు ఉన్నాయి, ఒక్కోటి ఎంత అరుదు | తెలియదు |
| **Word vectors (Word2Vec)** | ఒక్కో పదానికి ఎప్పుడూ ఒకే vector | తెలుసు, కానీ "bank" కి ఒకే అర్థం |
| **Transformer embeddings** | మొత్తం వాక్యం బట్టి మారే vector | తెలుసు, నది గట్టు bank ని, డబ్బు bank ని వేరు చేయగలదు |

**TF-IDF** పేరు భయపెడుతుంది కానీ సింపుల్. ఒక పదం **ఈ text లో తరచుగా**, **మిగతా texts లో అరుదుగా** వస్తే అది ముఖ్యం. "The" అన్నిచోట్లా ఉంటుంది, కాబట్టి దాదాపు విలువ లేదు. "Invoice" కొన్ని tickets లోనే ఉంటుంది, కాబట్టి చాలా చెప్తుంది.

పాత tutorials text శుభ్రం చేయడానికి చాలా సమయం పెడతాయి: lowercase చేయడం, మామూలు పదాలు ("stop words") తీసేయడం, పదాన్ని మూలానికి కత్తిరించడం ("running" → "run"). పదాల లెక్కకి ఇది కొంచెం సాయపడొచ్చు. Transformers కి **ఇవి చేయకండి**. అవి మామూలు వాక్యాల మీదే train అయ్యాయి. పైగా "not" కూడా stop word యే, అది తీసేస్తే అర్థమే తిరగబడుతుంది.

---

## 3. A Strong, Simple Baseline {#3-a-strong-simple-baseline}

పదాల లెక్క, దాని మీద logistic regression. తొందరగా కట్టొచ్చు, ఎక్కడైనా నడుస్తుంది, దీన్ని ఓడించడం అనుకున్నంత సులువు కాదు:

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

texts = [
    "I was charged twice this month", "please refund my last payment", "the invoice amount is wrong",
    "my card was charged but no receipt", "the app crashes when I open it", "login page shows an error",
    "the screen freezes after the update", "export button does nothing", "how do I change my password",
    "where can I download the report", "can I add another user", "how do I invite my team",
]
labels = ["billing"] * 4 + ["bug"] * 4 + ["question"] * 4

model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression(max_iter=1000))
model.fit(texts, labels)
print(model.predict(["I was charged for a payment I did not make", "the app shows an error"]))
# ['billing' 'bug']
```

`ngram_range=(1, 2)` అంటే ఒక్కో పదాన్నీ, **పక్కపక్కనున్న జతలనీ** లెక్కపెడుతుంది. అందుకే "not working" ఒకే ముక్కగా కనిపిస్తుంది. పన్నెండు examples ఆలోచన చూపించడానికే. నిజమైన project ని ఒక్కో label కి కొన్ని వందలతో మొదలుపెట్టండి.

లోపల చూసి, ఏ పదాలు "billing" వైపు నెడుతున్నాయో కూడా తెలుసుకోవచ్చు. Transformer తో అది కష్టం, "ఎందుకు ఇలా చెప్పింది?" అని ఎవరైనా అడిగితే ఇది బాగా పనికొస్తుంది.

దీని బలహీనత: "give me my money back" ఎప్పుడూ చూడలేదు, కాబట్టి దాన్ని "refund" తో కలపలేదు.

---

## 4. Small Transformers: the BERT Family {#4-small-transformers-the-bert-family}

Transformers గురించి Week 6 లో వివరంగా చూద్దాం. ప్రస్తుతానికి రెండు ముఖ్యమైన కుటుంబాలు ఉన్నాయని తెలిస్తే చాలు:

| | **Encoder** (BERT, RoBERTa, ModernBERT) | **Decoder** (GPT, Claude, Llama) |
|---|---|---|
| **ఎలా చదువుతుంది?** | మొత్తం వాక్యం ఒకేసారి, రెండు వైపులా | ఎడమ నుంచి కుడికి |
| **దేనికి train చేశారు?** | దాచిన పదాలు పూరించడానికి | తర్వాతి పదం ఊహించడానికి |
| **దేంట్లో బలం?** | అర్థం చేసుకోవడం: labels, పేర్లు, search | రాయడం, సూచనలు పాటించడం |
| **మామూలు size** | వందల megabytes | Gigabytes, ఇంకా పైన |

Encoder కి భాష ముందే వచ్చు. మీరు మీ labels మాత్రమే నేర్పుతారు, దాన్నే **fine-tuning** అంటారు (Week 14). దీనికి మామూలుగా కొన్ని వందల నుంచి కొన్ని వేల examples కావాలి.

Fine-tuning అక్కర్లేని ఇంకా సులువైన దారి ఉంది: రెడీగా ఉన్న **embedding model** తో ప్రతి text ని vector గా మార్చి, ఆ vectors మీద logistic regression train చేయండి.

```python
from sentence_transformers import SentenceTransformer

encoder = SentenceTransformer("all-MiniLM-L6-v2")        # చిన్నది, laptop లో నడుస్తుంది
classifier = LogisticRegression(max_iter=1000).fit(encoder.encode(texts), labels)
print(classifier.predict(encoder.encode(["give me my money back"])))
```

ఒక్క పదం కూడా కలవకపోయినా "money back" ఇక్కడ "refund" దగ్గరికి చేరుతుంది. పైన ఉన్న model ఎక్కువగా English కే. తెలుగు లాంటి వేరే భాషలకి **multilingual** model ఎంచుకుని, మీ సొంత text మీద test చేయండి.

---

## 5. Finding Names and Fields {#5-finding-names-and-fields}

Text లోని మనుషులు, companies, ఊళ్లు, dates ని గుర్తించడమే **named entity recognition**. Personal data దాచడానికి, database నింపడానికి, documents లో search చేయడానికి వాడతారు.

```python
from transformers import pipeline

ner = pipeline("ner", model="dslim/bert-base-NER", aggregation_strategy="simple")
for entity in ner("Asha Rao joined Acme Ltd in Hyderabad."):
    print(entity["entity_group"], entity["word"])        # PER = మనిషి, ORG = company, LOC = ఊరు
```

మీరు వెతికేది ఎంత ఒకే తీరుగా ఉంటుందో బట్టి ఎంచుకోండి:

| మీకు కావాల్సింది | ఏది వాడాలి? |
|---|---|
| ఎప్పుడూ ఒకే తీరు: emails, order numbers | **Regular expression**. ఉచితం, వెంటనే, కచ్చితం |
| మామూలు పేర్లు: మనుషులు, companies, ఊళ్లు | రెడీగా ఉన్న NER model (spaCy, Hugging Face) |
| మీ సొంత రకాలు: మందుల పేర్లు, part numbers | Fine-tune చేసిన NER model |
| రకరకాల documents, చాలా fields | Structured outputs తో LLM (Week 6) |

చాలా systems వీటిని కలిపి వాడతాయి: order number కి regular expression, "customer కి ఏం కావాలి?" కి LLM.

---

## 6. Measuring Quality {#6-measuring-quality}

ఒక్క accuracy number ఏ labels కలగలిసిపోతున్నాయో దాచేస్తుంది. **Confusion matrix** అది చూపిస్తుంది. Rows అసలు labels, columns model చెప్పినవి:

```python
from sklearn.metrics import classification_report, confusion_matrix

names = ["billing", "bug", "question"]
actual    = ["billing"] * 10 + ["bug"] * 10 + ["question"] * 10
predicted = (["billing"] * 9 + ["question"]) + (["bug"] * 6 + ["question"] * 4) + ["question"] * 10

print(confusion_matrix(actual, predicted, labels=names))
# [[ 9  0  1]
#  [ 0  6  4]      <- 10 bugs లో 4 ని question అంది
#  [ 0  0 10]]
print(classification_report(actual, predicted, labels=names))
```

మొత్తం accuracy 83%, వినడానికి బాగానే ఉంది. కానీ 40% bugs అసలు engineers దాకా చేరట్లేదు. Model ని ముట్టుకునే ముందు ఆ నాలుగు tickets చదవండి. చాలాసార్లు labels యే స్పష్టంగా ఉండవు: "why does export do nothing?" అనేది bug ఆ, question ఆ? ముందు ఇద్దరు మనుషులు ఒక rule మీద ఒప్పుకోవాలి.

| పని | కొలత |
|---|---|
| **Classification** | **ఒక్కో label కి** precision, recall, F1. అరుదైన labels కి కూడా సమాన విలువ ఉండేలా **macro** average |
| **NER** | పూర్తి పేర్ల మీద F1: జవాబు "Acme Ltd" అయితే, "Acme" మాత్రమే దొరికితే తప్పే |
| **Summaries, translation** | BLEU, ROUGE కలిసిన పదాలు లెక్కపెడతాయి, కాబట్టి వేరే మాటల్లో బాగా రాసినా గుర్తించవు. మనుషుల checks, లేదా LLM judge (Week 10) కలపండి |

---

## 7. Choosing the Right Tool {#7-choosing-the-right-tool}

| | TF-IDF + logistic regression | Embeddings + classifier | Fine-tuned encoder | Prompt తో LLM |
|---|---|---|---|---|
| **Labelled examples** | వందలు | పదులు నుంచి వందలు | వందలు నుంచి వేలు | అక్కర్లేదు, లేదా కొన్ని |
| **వేగం** | అతి వేగం | వేగం | వేగం, GPU ఉంటే మేలు | అతి నెమ్మది |
| **ఒక్కో text ఖర్చు** | దాదాపు సున్నా | చాలా తక్కువ | తక్కువ | అతి ఎక్కువ |
| **వేరే మాటల్లో చెప్తే అర్థమవుతుందా?** | లేదు | అవును | అవును | అవును |
| **Labels మార్చాలంటే** | మళ్లీ train | తొందరగా మళ్లీ train | మళ్లీ train | Prompt మార్చండి |

నిజంగా బాగా పనిచేసే దారి:

1. **LLM prompt తో మొదలుపెట్టండి.** Labels కి అర్థం ఉందో లేదో ఒక్క రోజులో తెలుస్తుంది.
2. మనుషులు check చేసిన కొన్ని వందల texts తో **test set** తయారుచేయండి.
3. **సంఖ్య, ఖర్చు పెరిగితే**, LLM తో వేల examples కి label పెట్టించండి, కొన్ని check చేయండి, వాటి మీద చిన్న model train చేయండి. (దీన్నే distillation అంటారు, Week 14. మీ provider నియమాలు దీన్ని ఒప్పుకుంటాయో ముందు చూడండి.)
4. **కష్టమైనవి మాత్రమే LLM కి పంపండి**: చిన్న model కి నమ్మకం లేనివి.

Step 4 తో చాలాసార్లు దాదాపు LLM అంత quality, చాలా తక్కువ ధరకి వస్తుంది. చిన్న జ్వరానికి దగ్గరి clinic, పెద్ద సమస్యకే specialist అన్నట్టు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **TF-IDF** | ఇక్కడ తరచుగా, వేరేచోట అరుదుగా వచ్చే పదాలు |
| **Embeddings** | అర్థం numbers గా, కాబట్టి వేరే మాటల్లో చెప్పినా కలుస్తుంది |
| **Encoder vs decoder** | ఒకటి అర్థం చేసుకుంటుంది, ఇంకోటి రాస్తుంది |
| **NER** | Text లో పేర్లు, companies, dates వెతకడం |
| **Confusion matrix** | **ఏ** labels కలగలిసిపోతున్నాయో చూపిస్తుంది |
| **Macro F1** | అరుదైనదైనా సరే, ప్రతి label కి ఒకే విలువ |
| **ముందు చిన్న model, మిగతావి LLM** | దాదాపు అంతే quality, చాలా తక్కువ ఖర్చు |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **సరిపోయే అతి చిన్న tool వాడండి, నిజంగా అవసరమైన texts కే LLM ఉంచండి.**

తర్వాత **Python for GenAI Applications** లో, models ని కట్టడం నుంచి models **తో** కట్టడానికి వెళ్దాం: APIs, LLM calls, structured outputs, embeddings, tests.
