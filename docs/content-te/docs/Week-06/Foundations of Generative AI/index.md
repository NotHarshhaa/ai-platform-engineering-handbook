---
title: "Foundations of Generative AI"
description: "LLMs లోపల ఎలా పనిచేస్తాయి: transformers, attention, tokens, embeddings, context window, temperature, hallucinations, సింపుల్ గా."
weight: 51
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

మొదటి ఐదు weeks లో **platform** నైపుణ్యాలు నేర్చుకున్నాం: Git, CI/CD, containers, Kubernetes, Python, MLOps, GitOps, Terraform, deployment strategies, security. Week 6 నుంచి course అసలు **generative AI** వైపు తిరుగుతుంది: ChatGPT, Claude, Gemini లాంటి tools వెనక ఉన్న large language models (LLMs).

వీటితో apps కట్టడానికి మీరు researcher అవ్వక్కర్లేదు. కానీ అవి ఎలా పనిచేస్తాయో మనసులో ఒక **స్పష్టమైన బొమ్మ** ఉండాలి. లేకపోతే అంతా వింతగా అనిపిస్తుంది: అదే ప్రశ్నకి ఒక్కోసారి ఒక్కో జవాబు ఎందుకు, లేని విషయాలు ఎందుకు కల్పిస్తుంది, పెద్ద documents కి అంత ఖర్చు ఎందుకు, ఒక word లో అక్షరాలు ఎందుకు లెక్కపెట్టలేదు. ఆ బొమ్మ ఉంటే ఇవన్నీ అర్థమవుతాయి, దానికి తగ్గట్టు design చేయొచ్చు.

LLM మొత్తం ఒక్క బొమ్మలో:

```text
"The cat sat on the"            ← your text (the prompt)
        │
        ▼
 Tokenizer: split into tokens   → ["The", " cat", " sat", " on", " the"]
        │
        ▼
 Embeddings: tokens → numbers   → lists of numbers that capture meaning
        │
        ▼
 Transformer (attention layers) → works out how every token relates to every other
        │
        ▼
 Probabilities for the next token:  " mat" 41%, " sofa" 18%, " floor" 12%, ...
        │
        ▼
 Pick one (temperature, top-p)  → " mat"
        │
        └──► append it, and repeat for the next token
```

మీ phone keyboard లో "ఎలా" అని type చేస్తే "ఉన్నావు" అని సలహా ఇస్తుంది కదా? LLM అదే పని చేస్తుంది, కానీ కొన్ని కోట్ల రెట్లు తెలివిగా.

Week 6 లో ఐదు pages:

1. **Foundations of Generative AI** (ఈ page): LLMs లోపల ఎలా పనిచేస్తాయి, tokens నుంచి text తయారయ్యేదాకా.
2. **LLM APIs**: code నుంచి ఈ models ని ఎలా పిలవాలి, ఖర్చు, వేగం, limits ఎలా చూసుకోవాలి.
3. **Prompt Engineering**: నమ్మకమైన, పనికొచ్చే జవాబులు వచ్చేలా ఎలా అడగాలి.
4. **Context Engineering & Reasoning Models**: model కి ఏం చూపించాలి, ఎప్పుడు ఎక్కువసేపు ఆలోచించనివ్వాలి.
5. **Open-Source Models with Hugging Face**: open models ని మీరే వెతకడం, నడపడం, ఎంచుకోవడం.

---

## 1. Evolution of AI → ML → Deep Learning → Generative AI {#1-evolution-of-ai--ml--deep-learning--generative-ai}

AI కథలో ప్రతి దశ, దాని ముందు దశలో ఉన్న ముఖ్యమైన లోపాన్ని సరిచేయడానికే వచ్చింది.

| దశ | అసలు ఆలోచన | ఉదాహరణ | ముఖ్యమైన లోపం |
|---|---|---|---|
| **Rule-based AI** (1950s నుంచి) | మనుషులే rules రాస్తారు | "Email లో 'FREE MONEY' ఉంటే spam" | ప్రతి పరిస్థితికి rules రాయలేం |
| **Machine Learning** | Machine **examples చూసి rules నేర్చుకుంటుంది** | 10,000 emails చూపిస్తే spam ఎలా ఉంటుందో నేర్చుకుంటుంది | దేన్ని చూడాలో (**features**) ఇంకా మనుషులే చెప్పాలి |
| **Deep Learning** (2010s) | చాలా layers ఉన్న neural networks **features ని తామే నేర్చుకుంటాయి** | Image model గీతలు → ఆకారాలు → ముఖాలు తనే నేర్చుకుంటుంది | ఎక్కువగా **గుర్తిస్తుంది, అంచనా వేస్తుంది**, కొత్తది తయారుచేయదు |
| **Generative AI** | Models **కొత్తవి తయారుచేస్తాయి** | వ్యాసం రాయడం, బొమ్మ వేయడం, code రాయడం | ధీమాగా తప్పు చెప్పగలదు (hallucinations, Section 13) |

ఒక్కోదాని గురించి కొంచెం:

- **Rule-based AI.** Programmers చేత్తో rules రాసేవాళ్లు: "input లో 'hello' ఉంటే greeting చెప్పు". ఈ **expert systems** చిన్న చిన్న రంగాల్లో పనిచేశాయి. కానీ మనిషి ఎన్ని రకాలుగా మాట్లాడతాడో అన్నిటికీ rules రాయడం ఎప్పటికీ అవ్వదు.
- **Machine Learning.** Rules బదులు **నేర్చుకునే algorithm** రాసి, examples ఇస్తారు. Rules అదే కనిపెడుతుంది. కానీ data లో ఏది ముఖ్యమో (email కి "ఎన్ని links", "subject లో ఏ words") మనిషే చెప్పాలి. దీన్నే **feature engineering** అంటారు.
- **Deep Learning.** "Deep" అంటే ఒకదాని మీద ఒకటి **చాలా layers**. ప్రతి layer కింది layer కంటే కొంచెం పెద్ద ఆలోచన నేర్చుకుంటుంది. 2010s లో మూడు కలిసి వచ్చాయి: **భారీ data** (internet), **శక్తివంతమైన GPUs**, మెరుగైన algorithms. బొమ్మలు గుర్తించడం, మాట, భాషలో records బద్దలయ్యాయి. కానీ అవి ఎక్కువగా **discriminative**: పేరు పెట్టేవి, సృష్టించేవి కాదు.
- **Generative AI.** ఇప్పుడు models **కొత్తవి తయారుచేస్తాయి**. పిల్లిని గుర్తించడం మాత్రమే కాదు, ఎప్పుడూ లేని పిల్లిని గీయగలదు. ముందే రాసిన జవాబుల్లోంచి ఎంచుకోదు, కొత్త వాక్యాలు రాస్తుంది. రెండు విషయాలు దీన్ని సాధ్యం చేశాయి: **Transformer** architecture (తర్వాత section), ఇంతకుముందెప్పుడూ లేని స్థాయిలో training, internet లో పెద్ద భాగం, పుస్తకాలు, code అన్నిటి మీద.

---

## 2. Transformer Architecture {#2-transformer-architecture}

GPT, Claude, Gemini, Llama, దాదాపు ప్రతి modern LLM వెనక ఉన్నది **Transformer**. 2017 లో *"Attention Is All You Need."* అనే research paper లో వచ్చింది.

**ఏ సమస్య తీర్చింది?** ముందు భాషని **Recurrent Neural Networks (RNNs)** చదివేవి: **ఒక్కో word, వరుసగా**, చిన్న "జ్ఞాపకం" ముందుకి మోస్తూ. పెద్ద నవల చదువుతూ ఇప్పటిదాకా జరిగిన కథ రెండు lines మాత్రమే గుర్తుంచుకున్నట్టు. Page 300 కి వచ్చేసరికి page 1 లో ఏం జరిగిందో మర్చిపోతారు.

**Transformer ఆలోచన.** ఒక్కో word కాకుండా **అన్ని words ని ఒకేసారి** చూస్తుంది. **ప్రతి word, ప్రతి ఇంకో word ని నేరుగా చూడగలదు**, ఎంత దూరంలో ఉన్నా. 1,000వ word మధ్యలో ఉన్న 998 words దాటకుండా నేరుగా 1వ word తో కలవగలదు. Chinese whispers ఆటలో మాట చెవి చెవి దాటడం బదులు, నేరుగా phone చేసినట్టు.

```text
RNN:          word1 → word2 → word3 → ... → word1000   (memory fades along the way)

Transformer:  word1000 ──────────────────────► word1     (direct connection)
              every word can "look at" every other word at once
```

**Encoder, decoder.** మొదటి Transformer లో రెండు సగాలు ఉండేవి:

| భాగం | ఏం చేస్తుంది? | ఎవరు వాడతారు? |
|---|---|---|
| **Encoder** | Input చదివి బాగా అర్థం చేసుకుంటుంది | అర్థం చేసుకునే పనులు, classification, search (ఉదా. BERT) |
| **Decoder** | Output text ని ఒక్కో token గా రాస్తుంది | Text రాయడం: GPT, Claude, Llama, చాలా chat LLMs |
| **రెండూ** | ఒక వరుసని ఇంకో వరుసగా మారుస్తుంది | Translation (ఉదా. T5) |

ఇప్పటి chat LLMs చాలావరకు **decoder-only**.

అసలైన **attention** (తర్వాత section) చుట్టూ సాయం చేసే భాగాలు ఉంటాయి: ఒక్కో స్థానాన్ని process చేసే **feed-forward layers**, training ని స్థిరంగా ఉంచే **layer normalization**, చాలా లోతైన networks లో కూడా నేర్చుకోవడం సాగేలా చేసే **residual connections**. వివరాలు అక్కర్లేదు. భారీ స్థాయిలో train చేయగలగడం వీటి వల్లే అని తెలిస్తే చాలు.

**అన్నిటికంటే ముఖ్యం: ఇది పెరుగుతుంది.** Transformers లో parameters, data, compute పెంచితే models నమ్మకంగా మెరుగయ్యాయి. అలా కొన్ని millions parameters నుంచి వందల billions కి, ఒక్క పని చేసే tools నుంచి అన్నీ చేసే assistants కి వచ్చాం.

---

## 3. Attention Mechanism {#3-attention-mechanism}

Transformer లోపల అసలు కొత్త ఆలోచన **attention**. అర్థం చేసుకోవడం సులువు.

ఈ వాక్యం చదవండి:

> "The trophy didn't fit in the suitcase because **it** was too big."

"It" అంటే ఏది? వెంటనే **trophy** అని తెలుస్తుంది, suitcase కాదు. పెద్దగా ఉంది కాబట్టే పట్టలేదు. మీ బుర్ర అర్థం చూసి "it" ని సరైన word తో కలిపింది. Model అదే పని చేసే పద్ధతే attention.

**సింపుల్ గా ఎలా?** ప్రతి word కి model అడుగుతుంది: *"ఇప్పుడు నన్ను అర్థం చేసుకోవడానికి మిగతా words లో ఏవి ముఖ్యం?"* ఒక్కోదానికి ఒక **weight** ఇస్తుంది (0 నుంచి 1 మధ్య). సంబంధం ఎక్కువ ఉన్నవి ఎక్కువ ప్రభావం చూపిస్తాయి, లేనివి తక్కువ. పెళ్లిలో అందరూ మాట్లాడుతున్నా, మీ పేరు చెప్పినవాళ్ల మాటే మీ చెవిలో పడినట్టు.

```text
Understanding "it":
   The      0.02
   trophy   0.71   ← strongly attended
   fit      0.05
   suitcase 0.15
   big      0.07
```

(ఒక చిన్న విషయం: GPT, Claude లాంటి chat models text ని ఎడమ నుంచి కుడికి రాస్తాయి. కాబట్టి ప్రతి token తన **ముందు** ఉన్న tokens నే చూడగలదు. కానీ model తర్వాత word రాసే సమయానికి మొత్తం వాక్యం చదివేసి ఉంటుంది.)

**Query, Key, Value.** లోపల ప్రతి token మూడు vectors తయారుచేస్తుంది. Library లో పుస్తకం వెతకడంలా ఊహించుకోండి:

| Vector | ఏ ప్రశ్నకి జవాబు? | Library లో |
|---|---|---|
| **Query** | "నేను ఏం వెతుకుతున్నా?" | మీరు అడిగే పుస్తకం |
| **Key** | "నా దగ్గర ఏముంది?" | పుస్తకం పక్కన రాసిన పేరు |
| **Value** | "నేను ఏ సమాచారం ఇస్తా?" | పుస్తకంలో ఉన్న అసలు విషయం |

ప్రతి token తన **Query** ని మిగతా tokens **Key** తో పోలుస్తుంది. బాగా కలిస్తే attention ఎక్కువ, అప్పుడు దాని **Value** ఎక్కువగా లోపలికి వస్తుంది. ముఖ్యమైనది: ఈ vectors ఎలా తయారుచేయాలో model training లో **తనే నేర్చుకుంటుంది**. వ్యాకరణం rules ఎవరూ రాయలేదు.

**Multi-head attention.** Attention ని ఒకేసారి చాలా "heads" లో నడుపుతుంది. ఒక్కో head ఒక్కో రకం సంబంధం నేర్చుకోవచ్చు: ఒకటి వ్యాకరణం (ఏ verb ఏ subject కి), ఒకటి "it" ఎవరో, ఒకటి విషయం ఏంటో. అన్నీ కలిస్తే words మధ్య సంబంధాల పూర్తి బొమ్మ. ఒకే match ని commentators అందరూ ఒక్కో కోణం నుంచి చూసినట్టు.

**ఎందుకు విప్లవం?** ఏ token అయినా ఏ token నైనా నేరుగా చూడగలదు, కాబట్టి దూరంగా ఉన్న సంబంధాలు నేర్చుకోవడం చాలా సులువైంది. నిజానికి చాలా పొడవైన inputs ని models ఇంకా పూర్తిగా సరిగ్గా వాడలేవు (Section 7 లో "lost in the middle" చూద్దాం). కానీ పాత designs చేయలేనిది attention సాధ్యం చేసింది.

---

## 4. Tokens & Tokenization {#4-tokens--tokenization}

LLMs అక్షరాలు చదవవు, పూర్తి words కూడా చదవవు. **Tokens** చదువుతాయి.

**Token** అంటే model ఒకే ముక్కగా చూసే text. పూర్తి word కావొచ్చు, word లో భాగం, ఒక గుర్తు, లేదా ముందు ఖాళీతో ఉన్న word. Text ని ముక్కలు చేసే **tokenizer** model training కి **ముందే** తయారవుతుంది, తర్వాత మారదు.

```text
Text:    "Tokenization is unbelievably useful!"
Tokens:  ["Token", "ization", " is", " un", "believ", "ably", " useful", "!"]
         8 tokens for 4 words
```

(ఒక్కో tokenizer ఒక్కోలా విడగొడుతుంది. చాలా providers కి text పెట్టి tokens చూడగలిగే online tool ఉంటుంది.)

**Vocabulary ఎలా తయారవుతుంది?** చాలా text చూసి **తరచుగా వచ్చే ముక్కలు** నేర్చుకుంటుంది. "the", " is" లాంటివి ఒక్క token. అరుదైన words చిన్న ముక్కలుగా. చాలా అరుదైనవి దాదాపు అక్షరం అక్షరంగా. ఇప్పటి tokenizers లో దాదాపు **30,000 నుంచి 250,000** tokens ఉంటాయి.

**Tokens గురించి ఎందుకు తెలియాలి?**

1. **Token అంటే word కాదు.** English లో ఒక token దాదాపు **¾ word**. అంటే 100 words దాదాపు **130–140 tokens**. Technical text, code, వింత పేర్లకి ఇంకా **ఎక్కువ**. ఎందుకు ముఖ్యం? **Context window, API ధరలు tokens లోనే లెక్కిస్తారు** (తర్వాత page LLM APIs లో).
2. **వేరే భాషలకి ఖర్చు ఎక్కువ.** ఎక్కువగా English చూసి నేర్చుకున్న tokenizers వేరే భాషలని సరిగ్గా ముక్కలు చేయలేవు. అదే వాక్యం Hindi, Japanese, Arabic లో English కంటే బాగా ఎక్కువ tokens తీసుకోవచ్చు. Telugu కి కూడా ఇదే కథ. అంటే ఎక్కువ ఖర్చు, context window లో తక్కువ చోటు. కొత్త tokenizers మెరుగయ్యాయి, కానీ తేడా ఇంకా ఉంటుంది.
3. **వింతగా కనిపించని చోట్లు.** "strawberry" లో ఎన్ని r లు ఉన్నాయి అని అడిగితే పాత models తరచుగా తప్పు చెప్పేవి. ఎందుకంటే అవి అక్షరాలు చూడవు, `["str", "aw", "berry"]` లాంటి ముక్కలు చూస్తాయి. ముక్కల నుంచి అక్షరాలు లెక్కపెట్టడం కనిపించేంత సులువు కాదు.

---

## 5. Embeddings {#5-embeddings}

Token అంటే ఒక **ID number** మాత్రమే. Token 5,847 అంటే ఏ అర్థం లేదు. **Embedding** ఆ ID ని **vector** గా మారుస్తుంది: దాని అర్థాన్ని పట్టుకునే వందల, వేల numbers జాబితా.

ముఖ్యమైన గుణం: **అర్థం దగ్గరగా ఉంటే vectors కూడా దగ్గరగా ఉంటాయి.**

```text
"king"   → [0.52, -0.18, 0.77, ...]
"queen"  → [0.49, -0.15, 0.81, ...]   ← close to "king"
"banana" → [-0.63, 0.44, -0.09, ...]  ← far away
```

Map మీద ఊళ్లలాగా ఊహించుకోండి: Vijayawada, Guntur పక్కపక్కన, Delhi దూరంగా. ఇక్కడ దగ్గర, దూరం అర్థంలో.

ఈ vectors ని ఎవరూ చేత్తో రాయరు, **training లో నేర్చుకుంటుంది**. చాలా text నుంచి నేర్చుకోవడం వల్ల సంబంధాలు **దిశలు** గా వస్తాయి. ప్రసిద్ధమైన ఉదాహరణ:

```text
vector("king") − vector("man") + vector("woman") ≈ vector("queen")
```

**రకాలు:**

| రకం | దేన్ని చూపిస్తుంది? | ఉదాహరణ |
|---|---|---|
| **Token embeddings** | ఒక్క token అర్థం, వాక్యం చూడకముందు | "bank" ఎప్పుడూ ఒకే vector తో మొదలవుతుంది |
| **Contextual embeddings** (Transformer layers తయారుచేసేవి) | **ఈ వాక్యంలో** token అర్థం | "river bank" లో, "bank account" లో "bank" కి చివరికి వేరు వేరు vectors |
| **Sentence / document embeddings** | మొత్తం వాక్యం లేదా పేరా అర్థం, ఒకే vector గా | Semantic search, RAG లో వాడతారు |

**మీకు ఎందుకు ముఖ్యం?** Sentence, document embeddings వల్లే **semantic search** పనిచేస్తుంది: అవే words కాదు, అర్థం చూసి వెతకడం. Week 7 లో కట్టబోయే **RAG (Retrieval-Augmented Generation)** కి ఇదే పునాది.

**Size (dimensionality).** ఒక vector లో ఎన్ని numbers ఉండాలి అనేది design నిర్ణయం. ఎక్కువైతే చిన్న చిన్న తేడాలు కూడా పట్టుకుంటుంది, కానీ memory, compute ఎక్కువ. ఉదాహరణకి GPT-3 లోపల 12,288 dimensions, search కి వాడే చాలా embedding models 384 నుంచి 3,072.

---

## 6. Positional Encoding {#6-positional-encoding}

Attention కి **వరుస అంటే ఏంటో తెలియదు**. అన్ని tokens ఒకదాన్నొకటి ఒకేసారి చూస్తాయి, కాబట్టి సాయం లేకపోతే ఈ రెండిటికీ తేడా తెలియదు:

```text
"Dog bites man"     vs.     "Man bites dog"
(same words, very different news story)
```

"రాముడు రావణుడిని చంపాడు", "రావణుడు రాముడిని చంపాడు". దాదాపు అవే పేర్లు, కథ మొత్తం మారిపోయింది.

**Positional encoding** ప్రతి token వరుసలో **ఎక్కడ** ఉందో model కి చెప్తుంది. అప్పుడు token **ఏంటో**, **ఎక్కడ** ఉందో రెండూ తెలుస్తాయి.

కాలంతో పద్ధతులు మారాయి:

| పద్ధతి | ఎలా? | ఎక్కడ వాడారు? |
|---|---|---|
| **Sinusoidal (fixed formula)** | ప్రతి స్థానానికి sine, cosine waves తో ఒక ప్రత్యేకమైన pattern, token embedding కి కలుపుతారు | 2017 మొదటి Transformer |
| **Learned position embeddings** | ఒక్కో స్థానానికి ఒక vector ని model నేర్చుకుంటుంది, ఒక గరిష్ట పొడవు దాకా | BERT, GPT-2, GPT-3 |
| **RoPE (Rotary Position Embedding)** | స్థానాన్ని attention లెక్కలోనే పెడుతుంది, స్థానాన్ని బట్టి vectors ని "తిప్పుతూ" | Llama, Mistral, Qwen, చాలా కొత్త open models |
| **ALiBi** | Tokens మధ్య దూరం పెరిగేకొద్దీ attention score ని తగ్గిస్తుంది | పొడవైన inputs కోసం చేసిన కొన్ని models |

కొత్త పద్ధతులు (RoPE, ALiBi) స్థానాన్ని నేరుగా **attention** లోనే పెడతాయి. దీనివల్ల training లో చూసినదానికంటే **పొడవైన** inputs కి model ని సాగదీయడం సులువు. Context windows ఇంత పెరగడానికి ఇది ఒక కారణం (తర్వాత section).

**గుర్తుంచుకోండి:** positional encoding లేకపోతే LLM కి **ఏ** words ఉన్నాయో తెలుస్తుంది, ఏ **వరుసలో** ఉన్నాయో తెలియదు. వ్యాకరణం, వాక్యం, ఒక్కో step ఆలోచన అన్నీ దీని మీదే.

---

## 7. Context Windows {#7-context-windows}

**Context window** అంటే ఒక్క request లో model చూడగలిగే గరిష్ట text: మీ సూచనలు, ఇప్పటిదాకా మాటలు, మీరు ఇచ్చిన documents, **ఇంకా** అది రాసే జవాబు, అన్నీ కలిపి. Model కి **పనిచేసే జ్ఞాపకం**, ఒకేసారి table మీద పరచగలిగే కాగితాలు.

**Tokens** లో కొలుస్తారు, బాగా పెరిగింది:

| కాలం | మామూలు context window | దాదాపు ఎంత? |
|---|---|---|
| మొదటి GPT-3 (2020) | ~2,000–4,000 tokens | కొన్ని pages |
| 2023 | 8,000–200,000 tokens | చిన్న report నుంచి పెద్ద పుస్తకం దాకా |
| 2025–2026 | మామూలుగా 128,000 నుంచి 1,000,000+ tokens | కొన్ని పుస్తకాలు, లేదా పెద్ద codebase |

(సరైన limits ఒక్కో model కి వేరు, తరచుగా మారతాయి. ఎప్పుడూ provider docs చూడండి.)

**పట్టకపోతే ఏం చేస్తారు?** మూడు దారులు:

- **Truncate:** ఈమధ్య మాటలు మాత్రం ఉంచి, పాతవి తీసేయడం.
- **Summarize:** పాత మాటలని చిన్న summary తో మార్చడం.
- **Retrieve:** పెద్ద document లోంచి ఈ ప్రశ్నకి కావాల్సిన ముక్కలే తీసుకోవడం. ఇదే RAG, Week 7.

**పెద్దది అంటే ఎప్పుడూ మంచిది కాదు.** మూడు విషయాలు:

1. **"Lost in the middle."** Models పొడవైన context లో **మొదట్లో, చివర్లో** ఉన్నవి బాగా వాడుకుంటాయి, **మధ్యలో** దాగినవి జారిపోవచ్చు. 100 pages లో 47వ page లో ఉన్న ముఖ్యమైన విషయం మిస్ అవ్వొచ్చు. పెద్ద lecture లో మొదలు, ముగింపు గుర్తుండి మధ్యలో నిద్రపోయినట్టు.
2. **ఖర్చు, వేగం.** ప్రతి input token కి, పంపిన ప్రతిసారీ డబ్బు. మామూలు attention లో లెక్క, పొడవు **square** లా పెరుగుతుంది: input రెట్టింపు అయితే attention పని దాదాపు నాలుగు రెట్లు. Providers చాలా optimizations చేస్తారు, అయినా పొడవైన contexts ఖరీదు, నెమ్మది.
3. **అన్నీ ఒకే చోటు కోసం పోటీ.** సూచనలు, examples, documents, పాత మాటలు, జవాబు అన్నీ అదే window లో. పెద్ద window ఉంటే ఎక్కువ ఇవ్వొచ్చు, కానీ అది ఇంకా జాగ్రత్తగా ఖర్చుపెట్టాల్సిన budget ఏ.

---

## 8. Prompt Completion {#8-prompt-completion}

LLM అసలు చేసేది ఒక్కటే: **తర్వాత token ఊహించడం**. Text ఇస్తే తర్వాత ఏం వస్తుందో ఊహించి, కలిపి, మళ్లీ అదే. మీరు ఇచ్చే text **prompt**. Model రాసేది **completion**.

జవాబులు, code, summaries, మాటలు, అన్నీ ఈ ఒక్క పని మీదే నిలబడ్డాయి.

Chat models దీన్ని వేరు వేరు roles ఉన్న **messages** గా చుడతాయి:

```text
[system]     You are a helpful assistant for a cooking website.
             Only answer cooking questions. Keep answers short.

[user]       How long should I boil an egg for a runny yolk?

[assistant]  About 6 minutes from the moment it goes into boiling water...
```

| Prompt లో భాగం | ఎందుకు? |
|---|---|
| **System prompt** | పాత్ర, ప్రవర్తన, rules పెడుతుంది |
| **Conversation history** | ఇప్పటిదాకా ఏం మాట్లాడుకున్నారో |
| **User instructions** | ఇప్పుడు ఏం కావాలో |
| **Reference material** | Model వాడాల్సిన documents (ఉదా. RAG నుంచి) |
| **Examples** | మీకు కావాల్సిన format, style చూపించడం (few-shot prompting) |

**ఎందుకు ముఖ్యం? Model కి prompt లో ఉన్నది మాత్రమే తెలుసు** (దానితో పాటు training లో నేర్చుకున్నది). ముఖ్యమైనది ఏదైనా చెప్పకపోతే, తన ఊహతో ఖాళీ నింపేస్తుంది. అది మీరు అనుకున్నది కాకపోవచ్చు. Tailor కి కొలతలు చెప్పకుండా shirt కుట్టమన్నట్టు.

మీరు **ఎలా అడిగారో** కూడా జవాబుని మారుస్తుంది. "Let's work through this carefully, step by step…" అని మొదలుపెడితే జాగ్రత్తగా ఆలోచిస్తుంది. "Quick answer:" అంటే చిన్నగా చెప్తుంది. Text ఏ దారిలో వెళ్తుంటే model అటే సాగుతుంది.

అందుకే **prompt engineering** (ఈ week మూడో page) అంత ముఖ్యమైన నైపుణ్యం.

---

## 9. Text Generation Process {#9-text-generation-process}

జవాబు రాసేటప్పుడు LLM **autoregressive generation** వాడుతుంది: **ఒక్కో token**, రాసిన ప్రతి token ని మళ్లీ లోపలికి తీసుకుని తర్వాతది ఊహిస్తుంది. అంత్యాక్షరి లాంటిది: ముందు వచ్చినదాన్ని బట్టే తర్వాతది.

```text
Prompt:   "The capital of France is"
Step 1 →  " Paris"     (most likely next token)
Step 2 →  "."
Step 3 →  " It"
Step 4 →  " is"
...
Stops when it produces a special "end" token, or hits a length limit.
```

ప్రతి step లో model:

1. ఇప్పటిదాకా ఉన్న text అంతా చూస్తుంది.
2. Vocabulary లోని **ప్రతి token కి ఒక అవకాశం** ఇస్తుంది ("' Paris' 92%, ' Lyon' 2%, ...").
3. ఒక token ని **ఎంచుకుంటుంది** (ఎలా అనేది temperature, top-p చెప్తాయి, తర్వాత sections).
4. దాన్ని కలిపి, మళ్లీ మొదటికి.

**దీనివల్ల ముఖ్యమైన విషయాలు:**

- **Streaming నిజం, గిమ్మిక్కు కాదు.** Chat app లో words ఒక్కోటిగా రావడం అసలైన తయారీ. ప్రతి token రెడీ అవ్వగానే పంపుతుంది. (LLM APIs page లో మీరే streaming చేస్తారు.)
- **సమయం పడుతుంది.** ప్రతి కొత్త token కి model మళ్లీ నడవాలి. అందుకే పెద్ద జవాబులకి ఎక్కువసేపు.
- **వెనక్కి వెళ్లి సరిచేయలేదు.** రాసిన token రాసినట్టే. మొదట్లో తప్పు దారి పడితే ఆ తప్పుకి తగ్గట్టే సాగుతుంది. అందుకే **జవాబు చెప్పే ముందు step by step ఆలోచించమంటే** చాలాసార్లు మెరుగవుతుంది: ఆ ఆలోచన చివరి జవాబుకి context అవుతుంది. (Prompt Engineering లో దీన్ని chain of thought అంటారు.)

**Prefill, decode.** తయారీలో రెండు దశలు. జవాబు సమయంలో రెండు భాగాలు ఎందుకో ఇవి చెప్తాయి:

| దశ | ఏం జరుగుతుంది? | వేగం |
|---|---|---|
| **Prefill** | మీ **మొత్తం prompt** ని ఒకేసారి చదువుతుంది | పక్కపక్కనే నడుస్తుంది కాబట్టి ఒక్కో token కి fast. పెద్ద prompts కి ఇంకా ఎక్కువసేపు. **మొదటి token కి పట్టే సమయం (time to first token)** దీని మీదే. |
| **Decode** | కొత్త tokens **ఒక్కోటిగా** రాస్తుంది | వరుసగానే, కాబట్టి text వస్తున్నప్పుడు కనిపించే **tokens per second** దీని మీదే |

ప్రతి కొత్త token కి అన్నీ మళ్లీ లెక్కించకుండా models ఒక **KV cache** ఉంచుతాయి (attention లోని Keys, Values దాచడం). Decode చాలా fast అవుతుంది, కానీ GPU memory తింటుంది. Week 13 లో serving గురించి మాట్లాడేటప్పుడు మళ్లీ కలుస్తుంది.

---

## 10. Temperature {#10-temperature}

**Temperature** అంటే model ఎంపికలు ఎంత **యాదృచ్ఛికంగా** లేదా ఎంత **ఊహించినట్టుగా** ఉండాలో చెప్పేది.

గుర్తుందా, ప్రతి step లో తర్వాత token కి అవకాశాలు వస్తాయి. ఎంచుకునే ముందు temperature వాటి ఆకారం మారుస్తుంది:

```text
Next-token probabilities for "My favorite fruit is":

                 temp 0.2      temp 1.0 (as-is)    temp 1.5
" apple"           93%             45%               38%
" mango"            5%             25%               26%
" banana"           2%             20%               22%
" durian"          ~0%             10%               14%
                 (sharper)                         (flatter)
```

- **తక్కువ (0 కి దగ్గర):** దాదాపు ప్రతిసారీ అతి అవకాశం ఉన్న token ఏ. Output **దృష్టి పెట్టినట్టు, ఒకేలా**.
- **Temperature 1.0:** model ఇచ్చిన అవకాశాలు అలాగే.
- **ఎక్కువ (1 కంటే):** అవకాశాలు దగ్గరవుతాయి, తక్కువ అవకాశం ఉన్నవి కూడా ఎక్కువసార్లు వస్తాయి. **ఎక్కువ రకాలు, కొత్త ఆలోచనలు**, కానీ దారి తప్పే ప్రమాదం కూడా.

పేరు physics నుంచి: చల్లగా ఉంటే కణాలు ప్రశాంతంగా వరుసలో, వేడెక్కితే ఇష్టం వచ్చినట్టు తిరుగుతాయి. ఎప్పుడూ అదే tiffin తినేవాళ్లు తక్కువ temperature, రోజూ కొత్తది ప్రయత్నించేవాళ్లు ఎక్కువ temperature.

**మామూలు settings:**

| పని | సలహా | ఎందుకు? |
|---|---|---|
| Data తీయడం, classification, code | 0 – 0.3 | ప్రతిసారీ అదే సరైన జవాబు కావాలి |
| మామూలు chat, వివరణలు | 0.5 – 0.8 | సహజంగా, కొంచెం మార్పుతో |
| Brainstorming, కథలు | 0.8 – 1.2 | రకరకాలుగా ఉండటమే కావాలి |

రెండు విషయాలు గుర్తుంచుకోండి:

- **Temperature model కి తెలిసినదాన్ని మార్చదు.** తక్కువ అంటే "తెలివి" కాదు, జాగ్రత్త. ఎక్కువ అంటే "తెలివి తక్కువ" కాదు, సాహసం.
- **Temperature 0 అయినా ప్రతిసారీ నూటికి నూరు ఒకేలా రాదు.** GPUs మీద చిన్న లెక్క తేడాలు, server లో batching వల్ల అప్పుడప్పుడు మారొచ్చు. అక్షరం కూడా మారకూడదు అనే నమ్మకం మీద systems కట్టకండి.

(చాలా కొత్త models, ముఖ్యంగా reasoning models, ఈ settings ని మార్చనివ్వవు, మారిస్తే error ఇస్తాయి. అప్పుడు జవాబు ఎలా ఉండాలో మీ instructions లో చెప్పండి. Provider docs చూడండి.)

---

## 11. Top-k Sampling {#11-top-k-sampling}

Temperature అవకాశాల ఆకారం మారుస్తుంది. **Top-k sampling** అసలు **ఏ tokens ని ఎంచుకోవడానికి అనుమతించాలో** కట్టడి చేస్తుంది.

రెండు చివర్లలోనూ సమస్యే:

| పద్ధతి | ఎలా? | సమస్య |
|---|---|---|
| **Pure sampling** | దాని అవకాశం బట్టి ఏ token అయినా రావొచ్చు | అప్పుడప్పుడు అర్థం లేని, అసలు అవకాశమే లేనిది వస్తుంది |
| **Greedy decoding** | ఎప్పుడూ అతి అవకాశం ఉన్నదే | విసుగు, అవే మాటలు మళ్లీ మళ్లీ, loop లో ఇరుక్కోవచ్చు |

**Top-k** మధ్య దారి: ప్రతి step లో **అతి అవకాశం ఉన్న k tokens** మాత్రం ఉంచి, వాటిలోంచి ఎంచుకుంటుంది.

```text
k = 3, next token after "I'd like a cup of":
   " tea"     40%  ✅ kept
   " coffee"  35%  ✅ kept
   " water"   10%  ✅ kept
   " soup"     4%  ❌ excluded
   " gravel"   0.01% ❌ excluded
```

- **చిన్న k** (ఉదా. 5): safe ఎంపికలు.
- **పెద్ద k** (ఉదా. 500): ఎక్కువ రకాలు, వింతవి కానీ ఆసక్తికరమైనవి కూడా.

**లోపం:** model ఎంత నమ్మకంగా ఉన్నా k **ఒకే number**.

- Model కి బాగా తెలిసినప్పుడు ("The capital of France is ___"), k = 50 అయితే 49 చెత్త ఎంపికలని కూడా లోపలికి రానిస్తుంది.
- చాలా జవాబులు సరైనవైనప్పుడు ("My weekend plan is to ___"), k = 50 మంచివాటిని కూడా కోసేయొచ్చు.

ఎంత మంది బాగా రాసినా, ఎంత మంది చెత్తగా రాసినా class లో ఎప్పుడూ 50 మందినే pass చేసినట్టు. తర్వాత చూసే top-p దీన్ని సరిచేస్తుంది.

---

## 12. Top-p Sampling {#12-top-p-sampling}

**Top-p sampling** (**nucleus sampling** అని కూడా) model ఎంత నమ్మకంగా ఉందో దాన్ని బట్టి మారుతుంది.

ఇన్ని tokens అని fix చేయకుండా, **అవకాశాలు కలిపితే కనీసం p వచ్చే అతి చిన్న గుంపు** (ఉదా. 0.9 = 90%) ఉంచి, దానిలోంచి ఎంచుకుంటుంది.

```text
Confident case: "The quick brown ___"   (p = 0.9)
   " fox"  85%   ✅
   " dog"   6%   ✅   ← running total 91%: stop here
   " cat"   2%   ❌
   → only 2 candidates

Uncertain case: "Tell me something interesting about ___"   (p = 0.9)
   " space" 6%, " octopuses" 5%, " history" 5%, " the ocean" 4%, ...
   → may need dozens of candidates to reach 90%
```

Model కి నమ్మకం ఉంటే గుంపు చిన్నది, దృష్టి ఉన్నది. అనుమానం ఉంటే గుంపు పెద్దదై రకాలకి చోటు ఇస్తుంది. అందుకే మామూలుగా top-k కంటే top-p ఇష్టపడతారు.

**పనిలో** temperature, top-p రెండూ కలిపి వాడతారు:

- **Temperature** మొత్తం అవకాశాల ఆకారం మారుస్తుంది (పదునుగా లేదా చదునుగా).
- **Top-p** తర్వాత అవకాశం లేని పొడవైన తోకని కోసేస్తుంది.

మామూలు మొదలు: **temperature 0.7, top-p 0.9**. చాలా providers రెండిటినీ ఒకేసారి కాకుండా, **ఏదో ఒకటే** మార్చమని చెప్తారు. అప్పుడే ఏ మార్పు వల్ల ఏం జరిగిందో తెలుస్తుంది.

---

## 13. Hallucinations {#13-hallucinations}

**Hallucination** అంటే model **ధీమాగా, చక్కగా, నమ్మేలా** చెప్పినది **తప్పు, లేదా పూర్తిగా కల్పితం** అవ్వడం. ముఖ్యమైన విషయాల్లో LLMs ని గుడ్డిగా నమ్మకూడదు అనడానికి అసలు కారణం ఇదే.

కష్టం ఎక్కడంటే, కల్పించిన జవాబు **సరైన జవాబులాగే కనిపిస్తుంది**. గొంతు మారదు, "ఇది నాకు సరిగ్గా తెలియదు" అనదు. దారి తెలియకపోయినా ధీమాగా "ఇటు వెళ్లండి" అని చెప్పే మనిషి లాంటిది.

**ఎందుకు జరుగుతుంది?** Model నేర్చుకున్నది గుర్తుందా: **నమ్మేలా అనిపించే text రాయడం**. లోపల నిజం చూసేది ఏదీ లేదు, database వెతకడం లేదు. బాగా తెలిసిన విషయంలో నమ్మేలా అనిపించేది, నిజం మామూలుగా ఒకటే. అరుదైన, కొత్త, చాలా వివరమైన విషయం అడిగితే కూడా నమ్మేలా **అనిపించేదే** రాస్తుంది, "తెలియదు" అనకుండా ఊహతో నింపేస్తుంది.

**ఎక్కువగా ఎక్కడ వస్తాయి?**

| Pattern | ఉదాహరణ |
|---|---|
| **దొంగ references** | నిజమైన పేరున్న paper, నిజమైన researcher, నిజమైన journal, కానీ ఆ paper ఎక్కడా లేదు |
| **సరైన numbers లాంటివి** | "A 2019 study found 73% of users..." అలాంటి study ఏ లేదు |
| **కొత్త సంఘటనలు** | Model training ఆగిన తర్వాత జరిగినవి |
| **అరుదైన వివరాలు** | ఎవరికీ పెద్దగా తెలియని చరిత్ర మనుషులు, చిన్న products వివరాలు, చిన్న company rules |
| **మీ రహస్య సమాచారం** | మీ company లోపలి పద్ధతులు, అది ఎప్పుడూ చూడలేదు |

**ఎలా తగ్గించాలి?**

- **నిజమైన sources ఇవ్వండి** RAG తో (Week 7), వాటి నుంచే జవాబు చెప్పమనండి.
- **"తెలియదు" అనడానికి అనుమతించండి.** అలా చెప్పినా పర్వాలేదని స్పష్టంగా చెప్పండి.
- **Citations అడగండి**, check చేయడానికి వీలుగా.
- **తనంతట తానే check** అయ్యేలా చేయండి, నమ్మకమైన data తో, production లో కూడా గమనిస్తూ (Week 10 guardrails, groundedness checks).
- ముఖ్యమైన నిర్ణయాల్లో (వైద్యం, చట్టం, డబ్బు) **మనిషిని ఉంచండి**.

---

## 14. Inference vs Training {#14-inference-vs-training}

Model జీవితంలో రెండు పూర్తిగా వేరు దశలు. Doctor చదువు, doctor practice లాగా.

| | **Training** | **Inference** |
|---|---|---|
| **ఏం జరుగుతుంది?** | తన parameters (weights) మార్చుకుంటూ నేర్చుకుంటుంది | రెడీ అయిన model ని **వాడతారు** |
| **ఎంత తరచుగా?** | అరుదు: ఒక్కసారి, లేదా అప్పుడప్పుడు update | ఎప్పుడూ: ఎవరైనా message పంపిన ప్రతిసారీ |
| **Compute** | భారీ: వేల GPUs, వారాలు లేదా నెలలు | ఒక్కో request కి చాలా తక్కువ, కానీ billions సార్లు |
| **ఖర్చు** | Frontier models కి పదుల నుంచి వందల millions dollars (GPT-4 training కి $100 million పైనే అని చెప్తారు) | Request కి ఇంత, లేదా మీరే నడిపితే GPU గంటకి ఇంత |
| **ఉదాహరణ** | ఒక lab కొత్త model train చేయడం | మీరు assistant తో మాట్లాడటం, మీ app API పిలవడం |

**Training కొంచెం లోతుగా.** Model భారీ text చదువుతుంది, తర్వాత token ఊహిస్తుంది, ఎంత తప్పిందో చూసుకుంటుంది. తర్వాత **gradients** లెక్కిస్తుంది (ఆ తప్పులో ఏ parameter వాటా ఎంత), ప్రతి parameter ని కొద్దిగా సరిచేస్తుంది. లక్షల కోట్ల సార్లు ఇదే.

Training కి inference కంటే **చాలా ఎక్కువ memory**. Weights తో పాటు gradients, optimizer అదనపు వివరాలు, మధ్యలో వచ్చే results అన్నీ దాచాలి. ఒక్కో parameter కి నడపడం కంటే కొన్ని రెట్లు ఎక్కువ.

**Inference** లో model ముందుకి మాత్రమే నడుస్తుంది: gradients లేవు, మార్పులు లేవు. అందుకే ఒక్క request చౌక. కానీ millions మంది వాడితే అది ఆగని పెద్ద ఖర్చు, అందుకే serving ని తెలివిగా చేయడం అంత ముఖ్యం (Week 13).

**Quantization** inference ని చౌక చేస్తుంది. Training మామూలుగా 16-bit లేదా 32-bit numbers తో. Inference లో weights ని చాలాసార్లు **8-bit లేదా 4-bit** లో దాచొచ్చు, నాణ్యత కొంచెమే తగ్గుతుంది:

```text
70-billion-parameter model:
  16-bit  → ~140 GB of GPU memory just for weights
   8-bit  → ~70 GB
   4-bit  → ~35 GB   (fits on far cheaper hardware)
```

పెద్ద photo ని compress చేసి WhatsApp లో పంపినట్టు: size చాలా తక్కువ, చూడటానికి దాదాపు అదే.

---

## 15. Foundation Models {#15-foundation-models}

**Foundation model** అంటే చాలా విస్తృతమైన data మీద train చేసిన పెద్ద, అన్ని పనులకి పనికొచ్చే model. తర్వాత దాన్ని చాలా పనులకి **మార్చుకోవచ్చు**. ఈ పేరు 2021 లో Stanford researchers పెట్టారు.

**ముందు:** ప్రతి పనికి విడి model. Spam filter ఒక project, దాని data, దాని training. News summarizer పూర్తిగా వేరే project. ప్రతిసారీ మొదటి నుంచి.

**ఇప్పుడు:** ఒక్క model ని ఒక్కసారి భారీ data (web, పుస్తకాలు, code, science papers) మీద train చేస్తారు. భాష, సూచనలు పాటించడం, ఆలోచించడం, ప్రపంచ జ్ఞానం అన్నీ నేర్చుకుంటుంది. తర్వాత మీ పనికి మూడు దారుల్లో ఒకదానితో **మార్చుకుంటారు**. Degree చదివినవాళ్లకి ఉద్యోగంలో training ఇచ్చినట్టు, A B C D నుంచి నేర్పక్కర్లేదు:

| పద్ధతి | ఎలా? | శ్రమ | ఎక్కడ? |
|---|---|---|---|
| **Prompting** | పని చెప్పండి, కావాలంటే examples ఇవ్వండి | అతి తక్కువ | ఈ week |
| **RAG** | ప్రశ్న అడిగినప్పుడు మీ documents ఇవ్వండి | మధ్యస్థం | Week 7 |
| **Fine-tuning** | మీ examples మీద model ని ఇంకొంచెం train చేయండి | అతి ఎక్కువ | Week 14 |

**ఎందుకు పనిచేస్తుంది?** భాష అర్థం చేసుకునే తెలివి అన్నిచోట్లా పనికొస్తుంది. Medical assistant భాష అంటే ఏంటో మొదటి నుంచి నేర్చుకోవక్కర్లేదు, ఉన్నదాని మీద వైద్యం మాత్రం నేర్చుకుంటే చాలు.

**Emergent abilities.** Models పెద్దవయ్యేకొద్దీ, ఎవరూ ప్రత్యేకంగా నేర్పని సామర్థ్యాలు కనిపిస్తాయి: కొన్ని steps ఆలోచించడం, code రాయడం, అరుదైన భాషల జంటల మధ్య translation. ఇవి ఎంత హఠాత్తుగా వస్తాయో researchers ఇంకా వాదించుకుంటున్నారు, కానీ పెద్దదైతే కొత్త సామర్థ్యాలు వస్తాయనేది బాగా తెలిసిన విషయం.

**Mixture of experts (MoE).** చాలా పెద్ద models ప్రతి token కి తమ weights అన్నీ వాడవు. లోపల చాలా చిన్న "expert" networks ఉంటాయి, ప్రతిసారీ ఒక చిన్న router వాటిలో కొన్నిటినే ఎంచుకుంటుంది. Hospital లో వంద మంది doctors ఉన్నా, మీరు ఇద్దరినే కలుస్తారు కదా.

| | Dense model | Mixture of experts |
|---|---|---|
| **ఒక్కో token కి వాడేది** | Weights అన్నీ | చిన్న భాగం మాత్రమే |
| **వేగం** | పూర్తి size బట్టి | మొత్తం size చూసి అనుకున్నదానికంటే చాలా వేగం |
| **Memory** | పూర్తి size | అయినా పూర్తి size యే, ఎందుకంటే ఏ expert అయినా కావాల్సి రావొచ్చు |

కాబట్టి "400 billion parameters, 20 billion active" అంటే: వేగం చాలా చిన్న model లా ఉంటుంది, కానీ memory మాత్రం పెద్దదానికి సరిపడా కావాలి.

GPT, Claude, Gemini, Llama, Mistral, Qwen, DeepSeek అన్నీ foundation models. Coding assistants, customer service bots, document analyzers లాంటి products వీటి **మీద** కట్టినవే.

---

## 16. Open-weight vs Closed Models {#16-open-weight-vs-closed-models}

LLMs తో కట్టేటప్పుడు అతి పెద్ద నిర్ణయాల్లో ఒకటి: API ద్వారా **closed (proprietary)** model వాడాలా, మీరే నడిపే **open-weight** model ఆ?

**Closed models** (ఉదా. OpenAI GPT models, Anthropic Claude, Google Gemini): company model weights ని రహస్యంగా ఉంచుతుంది. మీరు **వాళ్ల API** లేదా apps ద్వారానే, వాళ్ల షరతులు, ధరలతో వాడతారు.

**Open-weight models** (ఉదా. Meta Llama, Mistral, Alibaba Qwen, DeepSeek, Google Gemma, OpenAI gpt-oss): train అయిన **weights అందరికీ ఇస్తారు**, ఎవరైనా download చేసి నడపొచ్చు. చాలామంది "open-source" అంటారు, కానీ "**open-weight**" సరైన మాట. మామూలుగా weights ఇస్తారు, training data, code పూర్తిగా ఇవ్వరు. **Licenses కూడా వేరు వేరు**: కొన్ని చాలా స్వేచ్ఛ, కొన్ని వ్యాపార వాడకానికి షరతులు. ఎప్పుడూ license చదవండి.

Closed అంటే hotel లో తినడం, open-weight అంటే ఇంట్లో వండుకోవడం:

| | **Closed (API)** | **Open-weight (మీరే నడిపేది)** |
|---|---|---|
| **సామర్థ్యం** | Frontier లో మామూలుగా అతి గట్టివి | దగ్గరగా వెనకే, తేడా చాలా తగ్గింది |
| **మొదలుపెట్టడం** | చాలా సులువు: API key తీసుకుని పిలవండి | GPUs, serving software కావాలి |
| **Data privacy** | మీ data provider కి వెళ్తుంది (వాళ్ల data policies కింద) | Data మీ దగ్గర నుంచి బయటికి వెళ్లదు |
| **ఖర్చు** | Token కి ఇంత | Hardware కి. Token కి ఖర్చు లేదు |
| **మార్చుకోవడం** | API ఇచ్చేదాకా మాత్రమే | పూర్తి నియంత్రణ, fine-tuning తో సహా |
| **Internet లేకుండా** | ❌ | ✅ రక్షణ, ఆరోగ్యం, ప్రభుత్వంలో కొన్నిచోట్ల తప్పనిసరి |
| **నడపడం** | Scaling, uptime provider చూసుకుంటారు | Scaling, uptime, upgrades మీరే |
| **Safety controls** | Provider లోపలే పెడతారు | Guardrails పెట్టడం మీ బాధ్యత |

**ఎలా ఎంచుకోవాలి?**

- **Prototype, లేదా అతి గట్టి సామర్థ్యం కావాలంటే** → closed APIs fast, శక్తివంతం.
- **రహస్య data, గట్టి చట్టాలు, చాలా ఎక్కువ వాడకం, లోతైన మార్పులు** → open-weight చాలాసార్లు బాగా సరిపోతుంది.
- **అనుభవం ఉన్న చాలా teams రెండూ వాడతాయి:** గట్టి సామర్థ్యం కావాల్సిన చోట closed, privacy, ఖర్చు, నియంత్రణ ముఖ్యమైన చోట open-weight.

తర్వాత page లో రెండు రకాలూ పిలుస్తారు: closed models ని provider APIs తో, open-weight ని మీ machine లో Ollama తో, పెద్ద స్థాయిలో vLLM తో. GPUs మీద open-weight serving Week 13 లో లోతుగా.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **AI → ML → DL → GenAI** | చేత్తో రాసిన rules నుంచి, నేర్చుకున్న rules, నేర్చుకున్న features, చివరికి కొత్తవి సృష్టించడం దాకా |
| **Transformer** | అన్ని tokens ని ఒకేసారి చూస్తుంది, బాగా పెరుగుతుంది |
| **Attention** | ప్రతి token తనకి ఏ tokens ముఖ్యమో నిర్ణయించుకుంటుంది |
| **Tokens** | Models చదివే ముక్కలు, ఖర్చు, limits కి కొలత (దాదాపు ¾ word) |
| **Embeddings** | అర్థాన్ని పట్టుకునే numbers, దగ్గర అర్థాలు దగ్గరగా |
| **Positional encoding** | Tokens వరుస model కి చెప్తుంది |
| **Context window** | Model పనిచేసే జ్ఞాపకం. పెద్దది అంటే ఎప్పుడూ మంచిది కాదు |
| **Prompt completion** | అన్నీ "తర్వాత token ఊహించడమే" |
| **Generation** | ఒక్కో token. ముందు prefill, తర్వాత decode |
| **Temperature / top-k / top-p** | ఒకేలా, కొత్తగా మధ్య balance |
| **Hallucinations** | ధీమాగా తప్పు. నిజమైన sources, check తో తగ్గించండి |
| **Training vs inference** | ఒక్కసారి నేర్చుకోవడం (చాలా ఖరీదు), ఎప్పుడూ వాడటం (ఒక్కో request చౌక) |
| **Foundation models** | ఒకే general model, prompting, RAG, fine-tuning తో మార్చుకోవడం |
| **Open-weight vs closed** | నియంత్రణ, privacy ఒకవైపు, సౌకర్యం, గట్టి సామర్థ్యం ఇంకోవైపు |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **LLM అంటే తర్వాత token ని చాలా బాగా ఊహించే యంత్రం.** ఈ ఒక్క విషయం అర్థమైతే దాని బలాలు (చక్కగా రాస్తుంది, దేనికైనా మారుతుంది, చాలా తెలుసు), బలహీనతలు (నిజం check చేయలేదు, వెనక్కి వెళ్లలేదు, training లో, prompt లో ఉన్నదే తెలుసు) దాదాపు అన్నీ అర్థమవుతాయి.

తర్వాత **LLM APIs** లో దీన్ని పనిలో పెడదాం: OpenAI, Anthropic, Google, ఇంకా వేరేవాళ్ల models ని మీ code నుంచి పిలవడం, open-weight models ని మీ machine లో నడపడం, tokens, streaming, rate limits, ఖర్చు చూసుకోవడం.
