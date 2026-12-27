---
title: "Computer Vision & Image Models"
description: "AI బొమ్మలని ఎలా చూస్తుంది, తయారుచేస్తుంది: vision transformers, CLIP, OCR, object detection, document understanding, diffusion models."
weight: 141
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ course లో ఎక్కువ భాగం text మీదే గడిపాం: మాటలు చదివి, రాసే language models. కానీ ప్రపంచంలో పనికొచ్చే సమాచారం చాలా వరకు text కాదు. ఫొటోలు, scan చేసిన documents, charts, diagrams, వైద్య scans, product బొమ్మలు. ఇలాంటి వేరే రకాల సమాచారంతో కూడా పనిచేసే AI systems కట్టే రంగమే **multimodal AI**.

ఈ వారం multimodal AI ని మూడు భాగాల్లో చూద్దాం:

1. **Computer vision & image models** (ఈ page): AI బొమ్మలని ఎలా చూస్తుంది, అర్థం చేసుకుంటుంది, తయారుచేస్తుంది.
2. **Audio & video AI:** AI ఎలా వింటుంది, మాట్లాడుతుంది, video ని అర్థం చేసుకుంటుంది.
3. **Production multimodal systems:** ఈ ముక్కలని కలిపి నిజమైన products ఎలా కడతారు.

మంచి వార్త ఏంటంటే, పునాదులు చాలా వరకు మీకు ఇప్పటికే తెలుసు. ఈ course అంతా చూసిన అవే ఆలోచనలు (embeddings, transformers, APIs) బొమ్మలకి కూడా, వేరే రకం data మీద వాడతారు, అంతే.

---

## 1. Multimodal AI Fundamentals {#1-multimodal-ai-fundamentals}

> **ఒక్క మాటలో:** Multimodal AI text తో మాత్రమే కాదు, images, audio, video తో కూడా పనిచేస్తుంది.

ఒకటి కంటే ఎక్కువ రకాల సమాచారంతో పనిచేయగల AI systems ని multimodal AI అంటారు. **Modality** అంటే ఒక రకం data: text, images, audio, video. Multimodal system ఒక్కదానికే పరిమితం కాకుండా, వీటిలో కొన్నిటిని అర్థం చేసుకోగలదు, కలపగలదు, తయారుచేయగలదు. మనం కూడా మనిషి మాట వింటూ, ముఖం చూస్తూ అర్థం చేసుకుంటాం కదా, అలాగే.

ఇది ఎలా వీలైంది? Week 6 Foundations of Generative AI గుర్తుందా, language model text ని **tokens** గా, తర్వాత తను పనిచేయగల numbers గా మారుస్తుంది. Multimodal AI వెనక అసలు విషయం: **images, వేరే data ని కూడా ఇలాగే numbers గా మార్చొచ్చు**. Image ని text tokens లా కనిపించే numbers గా మార్చాక, text కోసం కట్టిన అదే యంత్రం దాన్ని కూడా process చేయగలదు. కాబట్టి images కి పూర్తిగా వేరే AI అక్కర్లేదు, ఇప్పటి systems ఒకే model లోపల బొమ్మలని, మాటలని పక్కపక్కనే చూసుకోగలవు.

Multimodal శక్తులు రెండు పెద్ద రకాలు:

- Modalities ని **అర్థం చేసుకోవడం**: ఉదా. ఫొటో చూసి దాని గురించి ప్రశ్నకి జవాబు చెప్పడం ("ఈ ఫొటోలో ఎంతమంది ఉన్నారు?").
- Input కంటే వేరే modality లో **తయారుచేయడం**: ఉదా. text వర్ణన తీసుకుని సరికొత్త బొమ్మ ఇవ్వడం.

ఈ page లో రెండిటికీ ఉదాహరణలు చూద్దాం.

---

## 2. Vision Transformers (ViT) {#2-vision-transformers-vit}

> **ఒక్క మాటలో:** ViT ఒక image ని చిన్న ముక్కలు చేసి, వాక్యంలో words లా చదువుతుంది.

Language models కి engine లా ఉండే **transformer** architecture ని ఈ course అంతా చూశారు. **Vision Transformers**, చిన్నగా **ViT**, అదే architecture ని text బదులు images మీద వాడతాయి.

సవాలు ఇది. Transformer tokens **వరుసని** చూస్తుంది, ఒకదానితో ఒకటి ఎలా కలుస్తాయో గమనిస్తుంది. కానీ image వరుస కాదు. అడ్డంగా, నిలువుగా పరుచుకున్న pixels గడులు.

తెలివైన కిటుకు: **image ని చిన్న చదరపు ముక్కలుగా (patches) కోయడం**, ఫొటోని tiles గా విడగొట్టినట్టు. ఉదా. 224×224-pixel image ని, ఒక్కొక్కటి 16×16 pixels ఉన్న 196 patches గా కోయొచ్చు. ఒక్కో patch ని numbers జాబితాగా మార్చి, ఒక word token లా చూస్తారు (Week 6 tokenization ఆలోచన). తర్వాత transformer తన attention ని ఈ patches మీద వాడి, image లో ఏ భాగం దేనితో కలుస్తుందో నేర్చుకుంటుంది. ఉదా. చెవి కనిపించే patch, మీసం కనిపించే patch రెండూ ఒకే పిల్లివి అని నేర్చుకోగలదు. పిల్లలు jigsaw puzzle ముక్కలు చూసి, ఏది దేని పక్కన వస్తుందో కనిపెట్టినట్టు.

ఫలితం: language modeling ని మార్చేసిన architecture, చూడటానికి కూడా చాలా బాగా పనిచేస్తుంది. ఈ page లో తర్వాత వచ్చే చాలా vision శక్తులకి ViT పునాది అయింది. AI research లో మళ్లీ మళ్లీ కనిపించే విషయానికి ఇది మంచి ఉదాహరణ కూడా: ఒక సమస్యకి కనిపెట్టిన గొప్ప ఆలోచన, చాలా వేరే సమస్యకి కూడా ఆశ్చర్యంగా బాగా పనిచేస్తుంది.

---

## 3. CLIP {#3-clip}

> **ఒక్క మాటలో:** CLIP బొమ్మలని, text ని ఒకే "map" మీద పెడుతుంది. అప్పుడు words తో photos వెతకొచ్చు.

**CLIP** (Contrastive Language-Image Pre-training కి short form) మొదట OpenAI తయారుచేసిన, చాలా ప్రభావం చూపిన model. Week 7 RAG Foundations లోని embeddings ఆలోచన మీద కట్టి, **images ని, text ని కలిపి** అర్థం చేసుకోవడం నేర్చుకుంటుంది.

గుర్తుందా, **embedding** ఒక content ని numbers జాబితాగా మారుస్తుంది, ఒకేలాంటివాటికి ఒకేలాంటి numbers వచ్చేలా. CLIP దీన్ని ఒకేసారి రెండు modalities కి పెంచుతుంది:

- Text captions తో జతగా ఉన్న బోలెడన్ని images మీద train అవుతుంది.
- Image embedding ని, దానికి సరిపోయే caption embedding ని ఒకే "చోటులో" **దగ్గర దగ్గరగా** పెట్టడం నేర్చుకుంటుంది.
- సరిపోని image, caption జతలని **దూరంగా** నెట్టడం నేర్చుకుంటుంది.

ప్రతి image కి, ప్రతి మాటకీ ఒక చోటు ఉన్న పెద్ద map ఊహించుకోండి. ఆ map మీద మంచులో ఆడుతున్న కుక్క ఫొటో, "a dog playing in the snow" అనే మాట పక్కనే ఉంటుంది, "a bowl of soup" కి చాలా దూరంగా ఉంటుంది.

నిజమైన లాభం: **మామూలు text తో images ని వెతకొచ్చు**, దానికి తిరగేసి కూడా. Week 7 semantic search ఆలోచనే, రెండు modalities కి పెంచినది. ఫొటోల గుట్టలో "a dog playing in the snow" అని వెతికితే, ఏ ఫొటోకీ ఆ caption రాసి లేకపోయినా, CLIP సరిపోయేవి కనుక్కోవడానికి సాయపడుతుంది. Week 7 Advanced RAG లో చెప్పిన multimodal search, multimodal RAG కి పునాది ఇదే.

---

## 4. OCR Fundamentals {#4-ocr-fundamentals}

> **ఒక్క మాటలో:** OCR text ఉన్న photo ని నిజమైన text గా మారుస్తుంది.

**OCR** (Optical Character Recognition) అంటే image లో ఉన్న, చదవగల text ని వెతికి, బయటికి తీసే technology.

తీర్చే సమస్య ఇది. Computer కి scan చేసిన document గానీ, వీధి board ఫొటో గానీ రంగు pixels గడులు మాత్రమే. ఒక నల్ల pixels గుంపు "A" అనే అక్షరం అని, కొన్ని అక్షరాలు కలిస్తే "invoice" అని దానికి తెలియదు. OCR ఆ దూరం దాటిస్తుంది. Image లో text ఎక్కడ ఉందో వెతికి, మిగతా AI system వేరే text లాగే వాడుకునే మామూలు text గా మారుస్తుంది. Phone camera తో visiting card తీస్తే number దానంతట అదే save అయినట్టు.

నిజ ప్రపంచంలో OCR కి చాలా ఇబ్బందులు:

- రకరకాల fonts, చేతి రాత కూడా.
- చెడ్డ image quality, మసక ఫొటోలు, వెలిసిపోయిన scans.
- వంకరగా, తిరిగి ఉన్న text.
- చాలా columns, tables ఉన్న క్లిష్టమైన layouts.

ఇప్పటి OCR పాత pattern-matching బదులు ఎక్కువగా vision transformer పద్ధతులు (పైన చూసినవి) వాడుతోంది. దీని వల్ల నిజమైన, చిందరవందర documents మీద accuracy బాగా పెరిగింది. Scan చేసిన కాగితాల గుట్టలని శుభ్రమైన data గా మార్చడంలో చాలాసార్లు మొదటి step OCR, Week 2 data cleaning కి తోడుగా. ఈ page లో తర్వాత వచ్చే document understanding కి కూడా పునాది ఇదే.

---

## 5. Image Captioning {#5-image-captioning}

> **ఒక్క మాటలో:** Image captioning ఒక బొమ్మని ఒక వాక్యంలో వివరిస్తుంది.

Image captioning అంటే బొమ్మలో ఏముందో మామూలు మాటల్లో రాయడం. ఉదా. ఒక ఫొటో ఇస్తే ఇలా రాయొచ్చు: "A golden retriever catching a frisbee in a park."

Captioning system రెండు శక్తులని కలుపుతుంది:

1. **చూసి అర్థం చేసుకోవడం:** బొమ్మలో ఏముందో తెలుసుకోవడం, మామూలుగా vision transformer తో.
2. **భాష రాయడం:** కనిపించినదాన్ని సాఫీగా, సహజంగా రాయడం, language models text రాసినట్టే.

Image captioning చాలా చోట్ల పనికొస్తుంది:

- **Accessibility:** చూపు లేనివాళ్లకి, తక్కువ ఉన్నవాళ్లకి బొమ్మలని వివరించడం, ఉదా. screen reader ద్వారా.
- **వెతకగలగడం:** బొమ్మలకి text వర్ణన ఉంటే, మామూలు text search తో దొరుకుతాయి.
- **పెద్ద systems లోపల ఒక ముక్కగా.** ఉదా. పనిలో భాగంగా screenshot అందుకున్న agent (Week 8), screen వర్ణన చూసి తర్వాత ఏం చేయాలో నిర్ణయించొచ్చు.

Multimodal RAG (Week 7 Advanced RAG) పనిచేయించడానికి captioning కూడా ఒక మంచి దారి: బొమ్మలని text లో వివరిస్తే, మామూలు documents తో పాటే వాటినీ వెతకొచ్చు.

---

## 6. Object Detection {#6-object-detection}

> **ఒక్క మాటలో:** Object detection బొమ్మలో ఏం ఉందో, **ఎక్కడ ఉందో** కూడా చెప్తుంది.

Object detection బొమ్మలో **ఏ** వస్తువులు ఉన్నాయో, ఒక్కోటి **ఎక్కడ** ఉందో గుర్తిస్తుంది. చోటుని మామూలుగా ఒక్కో వస్తువు చుట్టూ గీసిన పెట్టెతో చూపిస్తారు, దాన్ని **bounding box** అంటారు.

తర్వాత section లోని image classification తో పోల్చితే బాగా అర్థమవుతుంది:

- **Image classification** జవాబు: *ఈ బొమ్మ మొత్తం ముఖ్యంగా దేని గురించి?* ఉదా.: "పిల్లి ఫొటో."
- **Object detection** జవాబు: *బొమ్మలో ఏ వస్తువులు ఉన్నాయి, ఒక్కోటి ఎక్కడ?* ఉదా.: "ఈ చోట్ల ముగ్గురు మనుషులు, ఇక్కడ ఒక car, అక్కడ ఒక కుక్క."

Object detection కి చాలా ముఖ్యమైన వాడకాలు:

- **Self-driving cars**, వేరే బండ్లు, నడిచేవాళ్లు, road signs ని అప్పటికప్పుడు గుర్తించాలి.
- **Shops**, ఉదా. shelf మీద ఏ products ఉన్నాయి, ఎక్కడ ఖాళీ అయి మళ్లీ నింపాలి అని చూడటం.
- **Factories**, ఉదా. production line మీద లోపాలు పట్టుకోవడం.
- **Security cameras.**

Object detection ని **మనుషులని** గుర్తించి, వెంబడించడానికి వాడితే నిజమైన privacy, ethics ప్రశ్నలు వస్తాయి, Week 12 governance లో చూశాం. అలాంటి system ని deploy చేసే ముందు వాటి గురించి జాగ్రత్తగా ఆలోచించాలి.

---

## 7. Image Classification {#7-image-classification}

> **ఒక్క మాటలో:** Image classification మొత్తం బొమ్మకి ఒక label, లేదా కొన్ని ఇస్తుంది.

Image classification అంటే ఒక బొమ్మని **ముందే నిర్ణయించిన categories** లో ఒకదానికి (కొన్నిసార్లు కొన్నిటికి) కేటాయించడం. Week 2 Python for Data & ML లోని classification ఆలోచనే, images మీద.

ఉదాహరణకి వైద్య scans గుట్ట ఉంది, ఒక్కోదానికి "ఈ జబ్బు లక్షణాలు ఉన్నాయి" లేదా "లేవు" అని label వేసే system కావాలి. అదే image classification: మొత్తం బొమ్మ లోపలికి వెళ్తుంది, ఒకటి గానీ, కొన్ని గానీ labels బయటికి వస్తాయి.

Computer vision లో అతి పాత, బాగా స్థిరపడిన పనుల్లో ఇది ఒకటి, ఇంకా చాలా చోట్ల వాడతారు:

- పెద్ద ఫొటోల గుట్టలని తనంతట తనే విడదీయడం (ఉదా. "beach," "city," "mountains").
- Content moderation కి తగని బొమ్మలు ఉండొచ్చని గుర్తు పెట్టడం (Week 10 safety, guardrails).
- మనుషులు ఇంకా దగ్గరగా చూడాల్సిన scans ని గుర్తు పెట్టి doctors కి సాయపడటం.

Week 12 governance లోని bias, fairness నుంచి ముఖ్యమైన హెచ్చరిక: image classifier దాని training data ఎంత మంచిదో అంతే మంచిది. Training images లో కొన్ని గుంపుల మనుషులు, skin tones, వెలుతురు, camera రకాలు తక్కువగా ఉంటే, కొందరికి బాగా, ఇంకొందరికి చెడ్డగా పనిచేయొచ్చు. నిజంగా ఎదురయ్యే పరిస్థితులన్నిటి మీదా జాగ్రత్తగా test చేయాలి.

---

## 8. Image Embeddings {#8-image-embeddings}

> **ఒక్క మాటలో:** Image ఒక numbers list గా మారుతుంది. ఒకేలాంటి images కి దగ్గరి numbers వస్తాయి.

Week 7 RAG Foundations లో text కి vector embeddings చూశాం. **Image embeddings** అదే ఆలోచనని బొమ్మలకి వాడతాయి: ఒక image numbers జాబితా అవుతుంది, **ఒకేలాంటి బొమ్మలకి ఒకేలాంటి numbers** వచ్చేలా. పైన చూసిన CLIP వాటిని తయారుచేసే ఒక దారి.

Text embeddings తో documents లో semantic search చేసినట్టే, image embeddings తో బొమ్మల్లో చేయొచ్చు. ఉదా.:

- చూడటానికి ఒకేలా ఉన్న బొమ్మలు వెతకడం.
- పెద్ద గుట్టలో duplicate, దాదాపు duplicate బొమ్మలు పట్టుకోవడం. పండగకి అందరూ పంపిన అదే "Good morning" బొమ్మలు phone లో పట్టుకున్నట్టు.
- Online shops లో "ఇలాంటివి చూపించు": ఉదా. నచ్చిన కుర్చీ ఫొటో తీస్తే, అమ్మకానికి ఉన్న అలాంటి కుర్చీలు చూపించడం.

Image embeddings ని Week 7 Vector Databases లోని అదే vector database technology తో దాచి, వెతుకుతారు, approximate nearest neighbor (ANN) search, storage optimization తో సహా. Multimodal RAG ఇంత సహజంగా పనిచేయడానికి సరిగ్గా ఇదే కారణం: text embeddings ఉన్న అదే vector database, image embeddings ని కూడా పెట్టుకోగలదు.

---

## 9. Document Understanding {#9-document-understanding}

> **ఒక్క మాటలో:** OCR words చదువుతుంది. వాటిలో total ఏ number ఓ document understanding కి కూడా తెలుసు.

Document understanding అంటే క్లిష్టమైన documents నుంచి అర్థవంతమైన, **structured** సమాచారం తీయడం. OCR మీద కడుతుంది, కానీ చాలా ముందుకెళ్తుంది.

తేడా ఇది. OCR text ని మాత్రం తీస్తుంది. కానీ invoices, contracts, వైద్య forms లాంటి నిజమైన documents కి అర్థం ఉన్న ఆకారం ఉంటుంది, ఉత్త text తీస్తే అది పోతుంది. Invoice లో vendor పేరు, తేదీ, వస్తువుల జాబితా, మొత్తం, అన్నీ అర్థం ఉన్న layout లో ఉంటాయి. Document understanding ఆ ఆకారాన్ని గుర్తిస్తుంది. ఒక చోట ఉన్న ఒక number, page మీద ఏదో number కాదు, అది **మొత్తం amount** అని తెలుసుకుంటుంది.

ఉదా. scan చేసిన invoice ఇలాంటి structured data గా మారొచ్చు:

```json
{
  "vendor": "Acme Office Supplies",
  "invoice_date": "2026-03-14",
  "total_amount": 482.50,
  "items": [
    {"description": "Printer paper (10 boxes)", "price": 320.00},
    {"description": "Ink cartridges (5)", "price": 162.50}
  ]
}
```

ఇది Week 2 Python for GenAI Applications లోని **structured outputs** ఆలోచన (తరచుగా Pydantic models తో), Week 9 tool calling వాడుతుంది. చిందరవందర invoice ఇలా శుభ్రమైన, structured data అయ్యాక, మిగతా application దానితో నమ్మకంగా పనిచేయగలదు.

చాలా enterprise applications ని document understanding నడుపుతుంది. కాగితాలు చదివి, వాటిలోది మళ్లీ type చేసే విసుగు పని తప్పిస్తుంది. Week 16 లో RAG application, workflow automation categories లో మళ్లీ చూస్తారు.

---

## 10. Image Generation {#10-image-generation}

> **ఒక్క మాటలో:** Image generation మీరు చెప్పినదాని నుంచి కొత్త బొమ్మ తయారుచేస్తుంది.

Image generation అంటే **సరికొత్త బొమ్మలు** తయారుచేయడం, మామూలుగా text వర్ణన నుంచి. ఈ page మొదట్లో చెప్పిన అర్థం చేసుకోవడం, తయారుచేయడం తేడాలో ఇది "తయారుచేయడం" వైపు.

ఇప్పటిదాకా ఈ page లో అన్నీ, ఉన్న బొమ్మతో మొదలై దాని నుంచి సమాచారం తీసేవి. Image generation తిరగేసి పనిచేస్తుంది. "A photorealistic red bicycle leaning against a brick wall" లాంటి ఒక వర్ణనతోనే మొదలై, ఇంతకుముందు ఎప్పుడూ లేని, ఆ వర్ణనకి వీలైనంత దగ్గరగా ఉండే కొత్త బొమ్మ ఇస్తుంది. మనం చెప్తూ ఉంటే artist గీసినట్టు.

ఇప్పటి image generation ఎక్కువగా **diffusion models** తో నడుస్తుంది, తర్వాత section లో.

Week 12 governance లో చూసిన ముఖ్యమైన ethics ప్రశ్నలు కూడా వస్తాయి, వాటి మీద ఇంకా వాదనలు నడుస్తున్నాయి:

- **ఎవరి సొంతం?** AI తయారుచేసిన బొమ్మ ఎవరిది? Training కి వాడిన బొమ్మల artists సంగతి?
- **అనుమతి:** ఒక మనిషి రూపాన్ని వాళ్ల అనుమతి లేకుండా తయారుచేయొచ్చా?
- **Training data copyright.**
- **తప్పుగా వాడటం:** ఉదా. నిజమైన మనుషులవి, సంఘటనలవి నమ్మేలా ఉండే fake బొమ్మలు తయారుచేయడం.

---

## 11. Diffusion Models {#11-diffusion-models}

> **ఒక్క మాటలో:** Diffusion model మొత్తం noise తో మొదలుపెట్టి, బొమ్మ కనిపించేదాకా step by step శుభ్రం చేస్తుంది.

ఈరోజు ముందున్న image generation systems చాలా వరకు diffusion models తో నడుస్తాయి. వెనక ఆలోచన తెలివైనది, మొదట కొంచెం వింతగా అనిపిస్తుంది, నిదానంగా చూద్దాం.

**Training: noise తీయడం నేర్చుకోవడం.** నిజమైన బొమ్మలకి కొంచెం కొంచెంగా, step by step, random "noise" కలుపుతూ చూపిస్తారు, చివరికి signal లేని పాత TV లా ఉత్త చుక్కలే మిగిలేదాకా. Model పని దీనికి **తిరగేసి** నేర్చుకోవడం: noise ఉన్న బొమ్మ ఇస్తే, కొంచెం తక్కువ noise తో ఎలా ఉండేదో ఊహించడం. లక్షల examples చూశాక ఈ "denoising" లో చాలా మెరుగవుతుంది.

**తయారుచేయడం: noise లోంచి బొమ్మ చెక్కడం.** కొత్త బొమ్మకి model **ఉత్త random noise** తో మొదలై, denoising ని మళ్లీ మళ్లీ, దాదాపు 20 నుంచి 50 సార్లు చేస్తుంది. ఒక్కో step తో ఆ చుక్కలు కొంచెం కొంచెం నిజమైన బొమ్మలా అవుతాయి, చివరికి స్పష్టమైన బొమ్మ కనిపిస్తుంది. శిల్పి రాయిలోంచి మెల్లగా విగ్రహం బయటికి తెచ్చినట్టు.

**Text తో నడిపించడం.** దానంతట అది వదిలేస్తే నిజంలా ఉండే ఏదో ఒక బొమ్మ వస్తుంది. మీరు **అడిగిన** బొమ్మ రావాలంటే, ఒక్కో denoising step ని మీ text వర్ణన నడిపిస్తుంది, text, images ని కలిపి అర్థం చేసుకునే CLIP లాంటి పద్ధతితో (పైన చూసింది). "A red bicycle against a brick wall" అంటే పిల్లి ఫొటో కాకుండా సరిగ్గా అదే రావడం అలాగే.

తయారీకి చాలా steps, ఒక్కో దానికి బోలెడన్ని లెక్కలు కావాలి కాబట్టి, ఒక బొమ్మకి నిజంగా సమయం, GPU శక్తి పడతాయి. Week 13 GPU computing కి కలుస్తుంది.

---

## 12. Vision APIs {#12-vision-apis}

> **ఒక్క మాటలో:** ఒకే API call లో బొమ్మ, ప్రశ్న పంపండి, జవాబు వస్తుంది.

Week 6 లో LLM APIs ని లోతుగా చూశాం. **Vision APIs** అదే పద్ధతి పాటిస్తాయి (internet మీద AI provider servers కి request పంపండి, result తీసుకోండి), images కూడా కలిపి.

నిజంగా చూస్తే, పెద్ద AI providers (Week 6 LLM APIs చూడండి) చాలామంది ఇప్పుడు vision ని తమ మామూలు API లోనే ఇస్తున్నారు. Text, image రెండూ **ఒకే request లో** పంపొచ్చు, model వాటిని ఒకే input గా చూస్తుంది. ఉదా. restaurant bill ఫొటో, దానితో "Tip తో కలిపి మొత్తం ఎంత?" అనే ప్రశ్న పంపొచ్చు.

వెనక model ఈ page లోని పద్ధతులే వాడుతుంది: image చూడటానికి vision transformers, దానిలోని text చదవడానికి OCR లాంటి శక్తి, వివరించడానికి captioning లాంటి శక్తి, అన్నీ మీకు తెలిసిన అదే API పద్ధతిలో.

Vision API ని బాగా వాడటానికి ముందు వారాల మంచి అలవాట్లే:

- **ఖర్చు చూసుకోండి.** Images చాలా tokens గా మారతాయి, అందుకే మామూలు text కంటే తరచుగా గమనించేంత ఎక్కువ ఖర్చు (Week 6 tokens ఆలోచన). పెద్ద images ని పంపే ముందు చిన్నవి చేస్తే డబ్బు మిగులుతుంది.
- **Errors, retries చూసుకోండి**, Week 2 Python for GenAI Applications లోని error handling తో.
- **Latency గమనించండి.** Text ఒక్కటే ఉన్నవాటి కంటే image requests మామూలుగా ఎక్కువ సమయం తీసుకుంటాయి. User అనుభవానికి అది ముఖ్యం (Week 10 observability, LLMOps లోని latency ఆలోచనలు).

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

ఈ page లోని vision శక్తులు చిన్నగా:

| శక్తి | ఏం చేస్తుంది? | ఉదాహరణ |
|---|---|---|
| Vision Transformer (ViT) | Images ని patches గా చేసి transformer తో చూస్తుంది | ఇప్పటి vision models కి వెన్నెముక |
| CLIP | Images, text ని ఒకే embedding చోటులో పెడుతుంది | వర్ణన type చేసి ఫొటోలు వెతకడం |
| OCR | Images నుంచి text తీస్తుంది | Scan చేసిన ఉత్తరం చదవడం |
| Image captioning | బొమ్మని మాటల్లో చెప్తుంది | Accessibility కి alt-text |
| Object detection | వస్తువులు, వాటి చోట్లు కనుక్కుంటుంది | Self-driving car కి నడిచేవాళ్లని గుర్తించడం |
| Image classification | మొత్తం బొమ్మకి ఒక category ఇస్తుంది | Review కి వైద్య scans గుర్తు పెట్టడం |
| Image embeddings | Images ని వెతకగల vectors గా మారుస్తుంది | "ఇలాంటి products చూపించు" |
| Document understanding | Documents నుంచి structured data తీస్తుంది | Invoices ని JSON గా మార్చడం |
| Diffusion / image generation | Text నుంచి కొత్త images తయారుచేస్తుంది | Product mock-ups తయారుచేయడం |
| Vision APIs | ఇవన్నీ మామూలు API call తో అందిస్తాయి | ఫొటో గురించి ప్రశ్న అడగడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **vision ఈ course నుంచి వేరే ప్రపంచం కాదు. అవే పునాదులు (tokens, embeddings, transformers, APIs), కొత్త రకం data మీద.**

తర్వాత **Audio & Video AI** లో ఇవే ఆలోచనలని శబ్దానికి, video కి పెంచుదాం.
