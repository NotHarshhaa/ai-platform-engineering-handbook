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

### One email, six jobs {#one-email-six-jobs}

ఈ పనులన్నీ ఒకే text మీద చూస్తే తేలిగ్గా అర్థమవుతాయి. ఈ email తీసుకోండి:

> Hi, this is Asha Rao from Acme Ltd. We were charged twice for order ORD-48213 on 3 March. This is the second time and I'm really annoyed. Please refund one of them.

| పని | ఏం ఇస్తుంది? |
|---|---|
| Classification | `billing` |
| Sentiment | Negative |
| NER | Asha Rao (person), Acme Ltd (company), 3 March (date) |
| Similarity | Ticket 1187 "double charge on one order" కి 92% దగ్గర |
| Extraction | `{"order": "ORD-48213", "action": "refund"}` |
| Summarization | "Customer ని రెండుసార్లు charge చేశారు, ఇది రెండోసారి, ఒక refund కావాలి." |

ఈ చిన్న చిన్న జవాబులు కలిస్తే support లో మొదటి step మొత్తం అయిపోతుంది: ticket సరైన team కి వెళ్తుంది, మళ్లీ మళ్లీ ఇబ్బంది పడి కోపంగా ఉన్నవాళ్లు ముందుకి వస్తారు, పోయిన వారం వచ్చిన అదే problem తో link అవుతుంది, refund form నిండుతుంది. ఏ ఒక్క పనీ గొప్పగా అనిపించదు. అన్నీ **కలిస్తేనే** గంటలు మిగులుతాయి.

"మన emails మీద AI వాడదాం" అని ఎవరైనా అంటే, ముందు దాన్ని ఈ list గా మార్చడమే మీరు చేయగలిగిన మంచి పని. ఒక్కో row ని విడిగా కట్టొచ్చు, test చేయొచ్చు, బాగుచేయొచ్చు.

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

### TF-IDF with real numbers {#tf-idf-with-real-numbers}

మీ దగ్గర 1,000 tickets ఉన్నాయి అనుకుందాం. "The" అన్ని 1,000 లో ఉంది, "invoice" 10 లో ఉంది. "వేరేచోట అరుదు" అనే భాగం అంటే *మొత్తం ÷ ఆ పదం ఉన్నవి* కి logarithm:

| పదం | ఎన్ని tickets లో ఉంది | లెక్క | Weight |
|---|---|---|---|
| the | 1,000 | log(1000 ÷ 1000) | 0 |
| refund | 100 | log(1000 ÷ 100) | 2.3 |
| invoice | 10 | log(1000 ÷ 10) | 4.6 |

ఈ ticket లో ఆ పదం ఎన్నిసార్లు వచ్చిందో దానితో గుణిస్తే TF-IDF score. (Scikit-learn కొంచెం మార్చిన లెక్క వాడుతుంది, numbers కొద్దిగా తేడా ఉంటాయి. ఆలోచన అదే.)

ప్రతి ticket ఒక పొడవైన row అవుతుంది, తెలిసిన ప్రతి పదానికి ఒక column. దాదాపు అన్నీ సున్నాలే. దీన్ని **sparse** vector అంటారు. Embedding దీనికి వ్యతిరేకం: చిన్నది, ప్రతి స్థానంలో ఏదో ఒక number ఉంటుంది, కానీ ఏ ఒక్క స్థానానికీ "ఇది దీని గురించి" అని పేరు పెట్టలేం.

### From words to tokens {#from-words-to-tokens}

Transformers పూర్తి పదాలు చదవవు. **Tokens** చదువుతాయి, అంటే పదాల్లో తరచుగా వచ్చే ముక్కలు: "unbelievable" ని "un", "believ", "able" చేయొచ్చు. దీని వల్ల "తెలియని పదం" అనేదే ఉండదు. కొత్త product పేరైనా, spelling తప్పైనా, తెలిసిన చిన్న ముక్కలుగా కోసేస్తుంది.

ఒక విషయం గుర్తుంచుకోండి. తెలుగు, హిందీ, Arabic text ఇంగ్లీష్ కంటే ఎక్కువ ముక్కలు అవుతుంది చాలాసార్లు. అందుకే అదే sentence కి LLM లో ఎక్కువ ఖర్చు, model length limit కూడా తొందరగా వచ్చేస్తుంది.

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

### Look inside, then look for trouble {#look-inside-then-look-for-trouble}

ఏ పదాలు ఏ label వైపు లాగుతున్నాయో model ని ఇలా అడగొచ్చు:

```python
words = model[0].get_feature_names_out()
for label, weights in zip(model[1].classes_, model[1].coef_):
    top = weights.argsort()[::-1][:4]
    print(label, [str(words[i]) for i in top])
# billing ['was', 'was charged', 'charged', 'the invoice']
# bug ['export', 'nothing', 'export button', 'does']
# question ['can', 'how', 'how do', 'do']
```

"Charged", "the invoice" సరే. కానీ billing కి అన్నిటికంటే బలమైన గుర్తు "was" ఏంటి? పన్నెండు examples ఏ ఉన్నాయి కాబట్టి అనుకోకుండా వచ్చింది. ఇలాంటి list మీ data కి free code review లాంటిది. "Bug" కి top పదం మీ colleague email signature అయితే, model నేర్చుకుంది bugs ని ఎవరు **forward** చేస్తారో, bug అంటే ఏంటో కాదు.

ఇప్పుడు ఎంత నమ్మకంగా ఉందో అడగండి:

```python
for text in ["I was charged for a payment I did not make", "give me my money back"]:
    chances = model.predict_proba([text])[0]
    print(model.classes_[chances.argmax()], chances.round(2))
# billing [0.5  0.26 0.24]
# question [0.36 0.27 0.36]
```

రెండో జవాబు తప్పు. కానీ numbers చూడండి: మూడూ దాదాపు సమానం అంటే "నాకు తెలియదు" అని చెప్తున్నట్టే. ఇది పనికొచ్చే విషయం. ఈ అనుమానంతో డబ్బు ఎలా ఆదా చేయాలో section 7 లో చూద్దాం.

### Good labels beat clever models {#good-labels-beat-clever-models}

వేల examples పోగుచేసే ముందు ఒక్క page లో **labelling guide** రాయండి. ప్రతి label ని ఒక sentence లో చెప్పండి, రెండు మామూలు examples, ఒక తికమక పెట్టే example ఇవ్వండి. తర్వాత ఇద్దరు మనుషులు, మాట్లాడుకోకుండా, అవే 100 tickets కి labels పెట్టాలి. వాళ్లిద్దరికీ 75 మాత్రమే కలిస్తే ఏ model కూడా 95 తేలేదు, ఎందుకంటే సరైన జవాబు ఏంటో ఎవరూ తేల్చలేదు. ముందు guide సరిచేయండి.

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

### The same word, two meanings {#the-same-word-two-meanings}

రెండు వైపులా చదవడం ఎందుకు అంత గొప్ప? ఈ రెండు sentences చూడండి:

- "I sat on the **bank** and watched the river."
- "I went to the **bank** to close my account."

పదం ఒక్కటే, కానీ దాని అర్థం తెలిసేది **తర్వాత** వచ్చే పదంతో: "river", లేదా "account". ఎడమవైపు మాత్రమే చూసే model కి "bank" దగ్గర ఆ clue ఇంకా కనిపించలేదు. Encoder sentence మొత్తం ఒకేసారి చూస్తుంది, అందుకే రెండు banks కి రెండు వేరే vectors వస్తాయి. Word2Vec అయితే రెండిటికీ ఒకే vector ఇస్తుంది: డబ్బు, నీళ్లు కలిసిన వింత average.

### What fine-tuning an encoder involves {#what-fine-tuning-an-encoder-involves}

పెద్ద project లాగా అనిపిస్తుంది, కానీ steps కొన్నే:

1. ముందే train అయిన encoder ని **load** చేసి, పైన ఒక చిన్న కొత్త classification layer పెట్టండి, ఒక్కో label కి ఒక output.
2. Labels ఉన్న texts ని **tokenize** చేయండి. మరీ పొడవైనవాటిని model limit కి కోయండి (పాత BERT models కి 512 tokens).
3. 2e-5 లాంటి చిన్న learning rate తో, data మీద రెండు నుంచి నాలుగు సార్లు **train** చేయండి. **Deep Learning with PyTorch** page లో చూసిన loop ఏ ఇది.
4. ఎప్పుడూ చూడని texts మీద, ఒక్కో label విడిగా **check** చేయండి.

మామూలు GPU మీద నిమిషాల నుంచి గంట పడుతుంది. అసలు సమయం పట్టేది దానికి ముందు step కి: నమ్మదగ్గ labels ఉన్న వెయ్యి texts పోగుచేయడం.

పొడవైన documents తో జాగ్రత్త. Limit దాటిన text ని చెప్పకుండా కోసేస్తుంది. మీ contracts లో ముఖ్యమైన మాట 9వ page లో ఉంటే, model దాన్ని ఎప్పటికీ చూడదు. Document ని భాగాలు చేసి, ఒక్కో భాగాన్ని classify చేసి, జవాబులు కలపండి.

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

### Start with a regular expression {#start-with-a-regular-expression}

చాలా "AI" projects చివరికి ఒక్క line pattern matching గా తేలతాయి. Order numbers, email addresses ఎప్పుడూ ఒకే ఆకారంలో ఉంటాయి. వాటికి దీన్ని మించింది లేదు:

```python
import re

text = "Hi, order ORD-48213 arrived broken. Mail me at asha@example.com or refund INV-2291."
print(re.findall(r"\b(?:ORD|INV)-\d+\b", text))          # ['ORD-48213', 'INV-2291']
print(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", text))      # ['asha@example.com']
```

మొదటి pattern ని ఇలా చదవండి: "ORD లేదా INV, తర్వాత ఒక గీత, తర్వాత ఒకటి లేదా ఎక్కువ అంకెలు." సెకనుకి లక్షల సార్లు నడుస్తుంది, లేని order number ని కల్పించదు, రోజూ అదే జవాబు ఇస్తుంది.

### Where NER goes wrong {#where-ner-goes-wrong}

NER models ఒక్కో token కి label పెట్టి, తర్వాత పక్కపక్కనున్నవాటిని కలుపుతాయి. అందుకే ఈ తప్పులు మామూలే:

| తప్పు | ఉదాహరణ |
|---|---|
| పేరు సగమే దొరికింది | "Asha Rao" బదులు "Rao" |
| రెండు పేర్లు కలిసిపోయాయి | "Acme Ltd and Birla" ఒకే company |
| రకం తప్పు | "Jordan" అనే మనిషిని ఊరు అనుకుంది |
| అలవాటు లేని పేర్లు | American news తో train అయిన model కి "Venkata Subbaiah" దొరకలేదు |

నిజంగా ఇబ్బంది పెట్టేది చివరిది. Ready-made models తాము నేర్చుకున్న text లాంటి దానిమీదే బాగా పనిచేస్తాయి. **Personal data తీసేయడానికి** దేన్నైనా నమ్మే ముందు, మన దేశం పేర్లు, addresses, ID numbers తో test చేయండి. ముందు **recall** చూడండి: ఒక్క phone number మిస్ అయినా privacy పోయినట్టే. అనవసరంగా ఒక పదం ఎక్కువ దాచితే కొంచెం చిరాకు, అంతే.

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

### Reading the numbers yourself {#reading-the-numbers-yourself}

ఆ confusion matrix కి scores చేతితో లెక్కేద్దాం. ఒక్కో label కి రెండు ప్రశ్నలు:

- **Recall:** నిజమైన bugs అన్నిటిలో ఎన్ని పట్టుకున్నాం? (Row వెంట చదవండి.)
- **Precision:** మనం bug అని **చెప్పినవాటిలో** నిజంగా ఎన్ని bugs? (Column వెంట చదవండి.)

| Label | Precision | Recall | F1 |
|---|---|---|---|
| billing | 9 లో 9 = 1.00 | 10 లో 9 = 0.90 | 0.95 |
| bug | 6 లో 6 = 1.00 | 10 లో 6 = 0.60 | 0.75 |
| question | 15 లో 10 = 0.67 | 10 లో 10 = 1.00 | 0.80 |

ఇప్పుడు కథ చెప్పొచ్చు. Model "bug" అంటే నమ్మొచ్చు. కానీ అలా చెప్పడానికి మొహమాట పడుతుంది, అనుమానం ఉన్నవన్నీ "question" లో పడేస్తుంది. అది చెత్తబుట్ట లాగా అయిపోయింది. చివరి column average ఏ **macro F1**: (0.95 + 0.75 + 0.80) ÷ 3 = **0.83**.

ఏ number పట్టించుకోవాలి? ఒక్కో తప్పుకి ఎంత నష్టమో అడగండి. Bug ని question లో వేస్తే తప్పు team దగ్గర మూడు రోజులు ఆగిపోతుంది. Question ని bug లో వేస్తే engineer కి రెండు నిమిషాలు వృథా. ఇక్కడ "bug" recall ముఖ్యం. దానికోసం precision కొంచెం తగ్గినా పర్వాలేదు.

### Keep the test set honest {#keep-the-test-set-honest}

నిజమైన tickets మళ్లీ మళ్లీ వస్తుంటాయి. ఒకే customer copy-paste చేసిన complaint training లో, test లో రెండిట్లో ఉంటే, model కి గుర్తుపెట్టుకుంటే చాలు. Split చేసే ముందు దాదాపు ఒకేలా ఉన్నవాటిని తీసేయండి. Test tickets ని training కంటే **తర్వాతి** నెల నుంచి తీసుకోండి, ఎందుకంటే model ని వాడేది కూడా అలాగే.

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

### What "only the difficult cases" looks like {#what-only-the-difficult-cases-looks-like}

తనకి అనుమానం ఎప్పుడు ఉందో section 3 లో చిన్న model ఏ చెప్పింది. దాన్ని ఒక rule గా మార్చడానికి ఐదు lines చాలు:

```python
def route(text, sure_enough=0.45):
    chances = model.predict_proba([text])[0]
    if chances.max() >= sure_enough:
        return str(model.classes_[chances.argmax()]), "small model"
    return None, "ask the LLM"

print(route("I was charged for a payment I did not make"))   # ('billing', 'small model')
print(route("give me my money back"))                         # (None, 'ask the LLM')
```

(సరిగ్గా train చేసిన model కి ఈ limit ఇంకా ఎక్కువ, 0.9 లాగా పెడతారు. **Applied Machine Learning** page లో చూసినట్టు validation data మీద ఎంచుకోండి.)

ఇప్పుడు డబ్బు లెక్క. రోజుకి 100,000 texts, ఒక LLM call కి $0.0005 అనుకుందాం:

| Design | రోజుకి LLM calls | రోజు ఖర్చు | ఏడాది ఖర్చు |
|---|---|---|---|
| అన్నీ LLM కి | 100,000 | $50 | దాదాపు $18,000 |
| అనుమానం ఉన్న 15% మాత్రమే | 15,000 | $7.50 | దాదాపు $2,700 |

చిన్న model జవాబులు milliseconds లో వస్తాయి, LLM provider పడిపోయినా పనిచేస్తూనే ఉంటాయి.

ఇంకో లాభం కూడా ఉంది. LLM కి వెళ్లిన ప్రతి text, మీ చిన్న model కి కష్టమైనదే. వాటిలో కొన్ని check చేసి training data లో కలిపి, నెలకోసారి మళ్లీ train చేయండి. ఆ 15% మెల్లగా తగ్గుతూ పోతుంది.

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
