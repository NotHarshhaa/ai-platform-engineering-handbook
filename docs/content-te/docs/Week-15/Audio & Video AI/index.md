---
title: "Audio & Video AI"
description: "AI ఎలా వింటుంది, మాట్లాడుతుంది, video చూస్తుంది: speech-to-text, text-to-speech, voice cloning, video understanding, real-time streaming."
weight: 142
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

కదలని బొమ్మలతో AI ఎలా పనిచేస్తుందో ముందు page లో చూశాం. ఈ page అవే multimodal ఆలోచనలని రెండు కొత్త వైపులకి పెంచుతుంది: **శబ్దం**, **సమయం**.

- **Audio** కొత్త రకం data: pixels గడుల్లా కాకుండా, ఆగకుండా సాగే sound wave.
- **Video** బొమ్మలని సమయంతో కలుపుతుంది. నిజానికి అది సమయంతో మారే బొమ్మల వరుస (వాటిని **frames** అంటారు), మామూలుగా audio కూడా ఉంటుంది.

ఇవి కలిస్తే AI systems **వినగలవు, మాట్లాడగలవు, చూడగలవు**. మనుషుల నిజమైన మాటల్లో ఎక్కువ భాగం ఇలాంటి చోట్లే ఉంటుంది: phone calls, meetings, videos, podcasts.

---

## 1. Speech-to-Text {#1-speech-to-text}

> **ఒక్క మాటలో:** Speech-to-text మాట్లాడిన మాటలని text గా మారుస్తుంది.

Speech-to-text (**automatic speech recognition**, **ASR** అని కూడా అంటారు) మాట్లాడిన audio ని రాసిన text గా మారుస్తుంది. ముందు page లోని OCR కి audio రూపం అనుకోండి. రెండూ ముడి signal ని (sound waves, లేదా pixels) language model పనిచేయగల text గా మారుస్తాయి.

సుమారుగా ఇలా పనిచేస్తుంది:

1. **Sound wave తో మొదలు.** Audio recording అంటే గాలి ఒత్తిడి సమయంతో ఎలా మారుతోందో చూపించే signal, second కి వేల సార్లు కొలుస్తారు.
2. **శబ్దాన్ని బొమ్మగా మార్చడం.** Audio ని మామూలుగా **spectrogram** గా మారుస్తారు: ఒక్కో క్షణంలో ఏ pitches ఉన్నాయో చూపించే, బొమ్మలాంటి chart.
3. **చిన్న సమయం ముక్కలుగా కోయడం.** Vision transformer image ని patches గా కోసినట్టే, spectrogram ని చిన్న ముక్కలుగా కోస్తారు.
4. **మాటలు గుర్తుపట్టడం.** Transformer model (ముందు page లోని అదే రకం architecture) ఏ శబ్దం తీరు ఏ మాటకి సరిపోతుందో నేర్చుకుని, text రాస్తుంది.

**మాట్లాడేది ఏదైనా** మొదటి step ఇదే కాబట్టి, AI engineering లో speech-to-text చాలా ముఖ్యం. ఉదా. గొంతుతో నడిచే customer support system, caller మాటలని ముందు text గా మార్చాలి, అప్పుడే language model కి అర్థమవుతుంది. (Customer support agents ని ఒక application category గా Week 16 లో చూస్తారు.)

నిజ ప్రపంచంలో కష్టమైన పరిస్థితులు ఉంటాయి: వెనక శబ్దం, రకరకాల యాసలు, ఒకరి మీద ఒకరు మాట్లాడటం, చెడ్డ phone line. రద్దీ bus stand నుంచి phone చేసినవాళ్ల మాట పట్టుకున్నట్టు. వీటిని ఎంత బాగా తట్టుకుంటుందో, మొత్తం application ఎంత పనికొస్తుందో ఎక్కువగా అదే నిర్ణయిస్తుంది. Text తప్పైతే, దాని మీద కట్టినదంతా తప్పే.

---

## 2. Text-to-Speech {#2-text-to-speech}

> **ఒక్క మాటలో:** Text-to-speech text ని సహజమైన గొంతుతో చదువుతుంది.

Text-to-speech (**TTS**) దీనికి తిరగేసి: రాసిన text ని సహజంగా వినిపించే మాటగా మారుస్తుంది.

అర్థమయ్యే audio ఇవ్వడం మాత్రమే కాదు అసలు సవాలు. మంచి TTS **సహజంగా** వినిపించాలి:

- **స్వరం ఎత్తు, దిగు:** ప్రశ్న చివర్లో, మనిషి గొంతులా స్వరం పైకి లేవాలి.
- **ఆగడం:** సరైన చోట్ల, commas దగ్గర, వాక్యాల మధ్య.
- **భావం:** సంతోషంగా ఉన్న వాక్యం హుషారుగా, బాధగా ఉన్నది మెల్లగా వినిపించాలి.

ఇప్పటి TTS ఆశ్చర్యపోయేంత బాగుంది. AI మాటా, నిజమైన మనిషి మాటా అని చెప్పడం తరచుగా కష్టమవుతోంది.

TTS చాలా చోట్ల వాడతారు:

- తిరిగి మాట్లాడే **voice assistants**.
- **Accessibility tools**, చూపు సమస్య ఉన్నవాళ్లకి screen readers లాంటివి. బొమ్మలకి image captioning చేసే పనిని, text కి ఇది చేస్తుంది.
- AI agents, assistants కి **real-time voice interfaces**, Week 16 లో చూడబోయే copilots, assistants లో ఇవి పెరుగుతున్నాయి.

TTS ఇంత మనిషిలా వినిపించడం పెద్ద ఆందోళన కూడా తెస్తుంది, అది నేరుగా కింద voice cloning కి తీసుకెళ్తుంది.

---

## 3. Speaker Recognition {#3-speaker-recognition}

> **ఒక్క మాటలో:** Speaker recognition "ఎవరు మాట్లాడుతున్నారు?" కి జవాబు, "ఏం మాట్లాడారు?" కి కాదు.

Speaker recognition audio లో **ఎవరు** మాట్లాడుతున్నారో గుర్తిస్తుంది. **ఏం** మాట్లాడారు అనేది చూసే speech-to-text కి ఇది వేరు.

తేడా ఎందుకు ముఖ్యమో చూద్దాం. ఐదుగురు ఉన్న meeting recording అనుకోండి. Speech-to-text ఒక్కటే అయితే మొత్తం text వస్తుంది, కానీ ఏ మాట ఎవరు అన్నారో తెలియదు. Speaker recognition ఒక్కొక్కరి గొంతు ప్రత్యేకతలు (pitch, tone, మాట్లాడే తీరు) చూసి దీన్ని తీరుస్తుంది. అవి కొంచెం **గొంతు వేలిముద్ర** లాంటివి. వెనక నుంచి పిలిచినా, గొంతు విని స్నేహితులు ఎవరో చెప్పేస్తాం కదా.

రెండు వేరు వేరు పనులకి వాడతారు:

- **Speaker diarization** "ఎవరు ఎప్పుడు మాట్లాడారు?" అని చెప్తుంది. చాలామంది ఉన్న recording ని, మాట్లాడినవాళ్ల label తో ముక్కలు చేస్తుంది. ఉదా.:

  ```
  Speaker A: Let's review the Q3 numbers.
  Speaker B: Revenue was up 8%.
  Speaker A: Great, what about costs?
  ```

  Meeting notes కి, customer support call transcripts కి ఇది చాలా పనికొస్తుంది.

- **Speaker verification** "వీళ్లు చెప్పుకుంటున్న మనిషి నిజంగా వీళ్లేనా?" అని చెప్తుంది. గొంతుతో నడిచే కొన్ని security systems లో వాడతారు, ఉదా. phone లో గొంతు బట్టి customers ని గుర్తుపట్టే banks.

ముఖ్యమైన హెచ్చరిక: voice cloning (తర్వాత section) మెరుగయ్యేకొద్దీ voice verification ని **నమ్మడం తగ్గింది**. దీన్ని ఒక్కదాన్నే కాకుండా, one-time code (OTP) లాంటి వేరే check తో పాటు వాడటం మంచిది.

---

## 4. Voice Cloning {#4-voice-cloning}

> **ఒక్క మాటలో:** Voice cloning ఒక మనిషి గొంతుని copy చేస్తుంది. వాళ్లు స్పష్టంగా ఒప్పుకుంటేనే చేయండి.

Voice cloning అంటే text-to-speech system తో **ఒక ప్రత్యేకమైన మనిషి గొంతుని** అలాగే తెప్పించడం, తరచుగా వాళ్ల నిజమైన మాట చిన్న sample తోనే. Mimicry artist లా, కానీ ఎవరైనా చేయగలిగేంత సులువుగా.

దీన్ని చాలా జాగ్రత్తగా వాడాలి. గొంతు మనిషి గుర్తింపుతో ముడిపడి ఉంటుంది, Week 12 governance లోని ethics మాటలు ఇక్కడ నేరుగా వర్తిస్తాయి. ఒకరి గొంతుని వాళ్లకి తెలిసి, ఒప్పుకోకుండా నమ్మేలా copy చేస్తే పెద్ద హాని జరగొచ్చు:

- **మోసం:** ఉదా. మోసగాళ్లు అచ్చం CEO గొంతుతో company finance team కి phone చేసి, అర్జెంటుగా డబ్బు పంపమనడం.
- **పేరు చెడగొట్టడం:** ఒకరు ఎప్పుడూ అనని మాటలు వాళ్లు అన్నట్టు చేయడం.

మంచి, విలువైన వాడకాలు కూడా ఉన్నాయి. ఉదా. జబ్బు వల్ల గొంతు పోతున్నవాళ్లు, ఇంకా మాట్లాడగలిగినప్పుడే samples record చేసుకుని, తర్వాత కూడా తమలాగే వినిపించే గొంతుతో మాట్లాడొచ్చు.

బాధ్యత గల providers, Week 10 safety guardrails లాంటి రక్షణలు పెడతారు:

- ఎవరి గొంతు clone చేస్తున్నారో వాళ్ల **నిర్ధారించిన అనుమతి**.
- **Watermarks:** తయారైన audio లో దాచిన, పట్టుకోగల గుర్తులు, తర్వాత అది AI చేసిందని తెలిసేలా.

---

## 5. Audio Embeddings {#5-audio-embeddings}

> **ఒక్క మాటలో:** Sounds numbers lists గా మారతాయి, అప్పుడు వాటిని వెతకొచ్చు, సర్దొచ్చు.

Week 7 లో text కి, ముందు page లో images కి embeddings చూశాం. **Audio embeddings** అదే ఆలోచనని శబ్దానికి వాడతాయి. ఒక audio ముక్క numbers జాబితా అవుతుంది, **ఒకేలా వినిపించేవాటికి ఒకేలాంటి numbers** వచ్చేలా.

దీనితో పనికొచ్చేవి:

- **ఒకేలాంటి audio వెతకడం.** Week 7 semantic search ఆలోచనతో, ఒకేలా వినిపించే పాటలు వెతకొచ్చు, లేదా ఒక రకం complaint వచ్చిన ప్రతి customer call ని కనుక్కోవచ్చు.
- **Audio classification.** ముందు page లోని image classification లాగే audio ముక్కలకి labels వేయొచ్చు: ఇది సంగీతమా, మాటా? అది smoke alarm శబ్దమా, గాజు పగలడమా, కుక్క మొరగడమా?

Audio embeddings ని Week 7 లోని అవే vector databases లో దాచి, వెతుకుతారు. ఒక multimodal system text, image, audio embeddings ని అదే vector database infrastructure లో పక్కపక్కనే ఉంచగలదు. Week 7 Advanced RAG లోని multimodal RAG కి పునాది ఇదే.

---

## 6. Video Understanding {#6-video-understanding}

> **ఒక్క మాటలో:** Video అర్థం కదలికలో ఉంటుంది. కాబట్టి AI కొన్ని frames ని వరుసలో చూడాలి.

Video understanding అంటే video లో ఏం జరుగుతోందో చూసి అర్థం చేసుకోవడం. ముందు page లోని image understanding కి కొత్త వైపు కలుపుతుంది: **సమయం**, సమయంతో విషయాలు ఎలా మారతాయి.

ఒక్కో frame మీద విడిగా image understanding నడిపితే చాలదా? Video లో **అర్థం తరచుగా కదలికలో ఉంటుంది**. ఒకరు చేయి ఎత్తడం, దించడం అనుకోండి. చేయి సగంలో ఉన్న ఒక్క frame రెండిట్లోనూ ఒకేలా ఉంటుంది. Frames ని వరుసగా చూస్తేనే ఏ పని జరుగుతోందో తెలుస్తుంది. Run out అయ్యారా లేదా అని third umpire ఒక్క photo కాకుండా replay చూసినట్టు.

నిజమైన ఖర్చు ప్రశ్న కూడా ఉంది. Video లో మామూలుగా **second కి** 24 నుంచి 60 frames ఉంటాయి, ఒక గంట video లో 100,000 పైన frames ఉండొచ్చు. ప్రతి ఒక్కటీ process చేస్తే చాలా చాలా ఖర్చు (Week 13 GPU computing). అందుకే నిజమైన systems మామూలుగా మధ్య మధ్యలో **frames sample** చేస్తాయి, ఉదా. second కి ఒకటి, రెండు, ముఖ్యమైన క్షణాల మీద మాత్రం లోతుగా చూస్తాయి.

Video understanding వాడకాలు:

- Video platforms కి **content moderation** (Week 10 safety, guardrails).
- **Security footage చూడటం.**
- ఒక పని ఎలా చేశారో అర్థం చేసుకోవడానికి **AI agents కి screen recording చూపించడం**.

---

## 7. Video Captioning {#7-video-captioning}

> **ఒక్క మాటలో:** Video captioning దృశ్యంలో ఏం ఉందో మాత్రమే కాదు, ఏం జరుగుతోందో చెప్తుంది.

Video captioning అంటే video లో **ఏం జరుగుతుందో** text లో రాయడం. ముందు page లోని image captioning ని పెంచుతుంది, కానీ ఒక్క కదలని దృశ్యం కాదు, **సమయంతో జరిగే పనులు, మార్పులు** చెప్పాలి.

ఒకే clip కి ఈ రెండు వర్ణనలు పోల్చండి:

- **కదలని వర్ణన:** "ఒక మనిషి, fridge ఉన్న వంటగది."
- **మంచి video caption:** "ఒక మనిషి వంటగదిలోకి వచ్చి, fridge తెరిచి, పాల packet బయటికి తీశారు."

నిజంగా జరిగింది చెప్పేది రెండోది. దీనికి video captioning system, video understanding (పైన) ని, ఈ course అంతా వాడిన text రాసే శక్తితో కలుపుతుంది.

(ఇక్కడ "captioning" అంటే video ని **వివరించడం**. మాట్లాడిన మాటలు రాసే **subtitles** వేరు, అది speech-to-text పని.)

Video captioning కి నిజమైన వాడకాలు:

- **Accessibility:** చూపు లేనివాళ్లకి, తక్కువ ఉన్నవాళ్లకి video లో ఏముందో చెప్పడం.
- **Video search:** పెద్ద video library కి text వర్ణనలు ఉంటే, మామూలు మాటలతో వెతకొచ్చు (Week 7 semantic search).
- **Video summarization:** పొడవైన recording కి చిన్న summary రాయడం.

---

## 8. Video Generation {#8-video-generation}

> **ఒక్క మాటలో:** Video generation కూడా image generation లాంటిదే, కానీ ప్రతి frame ముందు దానికి సరిపోవాలి.

Video generation అంటే కొత్త video తయారుచేయడం, మామూలుగా text వర్ణన నుంచి. ముందు page లోని image generation, diffusion models మీద కట్టి, అదే denoising ని **సమయం** మీదకి పెంచుతుంది.

Image generation కంటే ఇది ఎందుకు అంత కష్టం? Image model **ఒక్క** సరైన బొమ్మ ఇస్తే చాలు. Video model **ఒకదానితో ఒకటి సరిపోయే చాలా frames** ఇవ్వాలి. మనిషి ముఖం, వస్తువు ఆకారం, వెలుతురు video అంతా అలాగే ఉండాలి, frame నుంచి frame కి మారిపోకూడదు, మిణుకు మిణుకు అనకూడదు. సినిమాలో ఒక shot లో ఎర్ర చొక్కా, తర్వాత shot లో నీలం చొక్కా ఉంటే continuity తప్పింది అంటాం కదా, అలాంటిది. కదలిక కూడా నిజంలా ఉండాలి: పైకి విసిరిన బంతి కిందికి రావాలి.

ఈనాటి AI లో అతి ఎక్కువ computing తినే రంగాల్లో video generation ఒకటి (Week 13 GPU, infrastructure).

Image generation ethics ప్రశ్నలన్నీ ఇక్కడా వస్తాయి, ఇంకొన్ని కొత్తవి కూడా. నమ్మేలా ఉండే fake videos, తరచుగా **deepfakes** అంటారు, నిజమైన మనుషులు ఎప్పుడూ చేయని పనులు, అనని మాటలు చూపించగలవు. సమాజానికి ఇది పెద్ద, ఇంకా మారుతూ ఉన్న సమస్య. Week 12 security లో చూసిన LLM applications OWASP Top 10 జాబితాలోని **misinformation** ప్రమాదానికి కలుస్తుంది.

---

## 9. Real-Time Streaming AI {#9-real-time-streaming-ai}

> **ఒక్క మాటలో:** Sound, video చివరి దాకా ఆగకుండా, వస్తున్నప్పుడే process చేయండి.

రాస్తూ ఉండగానే text చూపించే **streaming** ని Week 6 LLM APIs లో చూశాం. Real-time streaming AI అదే ఆలోచనని audio, video కి వాడుతుంది. మొత్తం recording అయ్యేదాకా ఆగకుండా, వస్తూ ఉన్న **live stream** ని అప్పటికప్పుడు process చేస్తుంది.

ఎందుకు ముఖ్యం? మీరు పూర్తిగా మాట్లాడేదాకా ఆగి, తర్వాత అంతా text గా మార్చి, తర్వాత ఆలోచించి, తర్వాత మొత్తం జవాబు తయారుచేసి, అప్పుడే మాట్లాడటం మొదలుపెట్టే voice assistant ఊహించుకోండి. ప్రతి వాక్యం తర్వాత కొన్ని seconds ఇబ్బందిగా నిశ్శబ్దం. Real-time streaming systems **మీరు ఇంకా మాట్లాడుతుండగానే** మీ మాటని process చేస్తాయి, మీరు ఆపగానే దాదాపు వెంటనే జవాబు మొదలుపెట్టగలవు. అప్పుడే మాటలు సహజంగా అనిపిస్తాయి. (Week 16 లోని మంచి AI UX ఈ తొందర స్పందన మీద చాలా ఆధారపడుతుంది.)

Real-time streaming ముందు చూసిన కొన్ని విషయాలు వాడుతుంది:

- **Asynchronous programming** (Week 2 లోని `asyncio`, `async`/`await`). Data ఆగకుండా వస్తూ ఉండగానే, వచ్చినదాని మీద పని కూడా చేయాలి.
- **Latency.** Text chat కంటే live మాటల్లో second లో ప్రతి చిన్న భాగం చాలా ముఖ్యం. Week 10 latency monitoring ఇక్కడ అత్యవసరం. సహజంగా అనిపించాలంటే వినడం, ఆలోచించడం, మాట్లాడటం మొదలుపెట్టడం మొత్తం మామూలుగా ఒక second లోపల ఉండాలి.

---

## 10. Multimodal APIs {#10-multimodal-apis}

> **ఒక్క మాటలో:** ఇప్పుడు ఒకే API, చాలాసార్లు ఒకే model, text, images, sound మూడిటినీ చూసుకోగలదు.

ముందు page లో vision APIs చూశాం. **Multimodal APIs** దాని పెద్ద రూపం: provider ఇచ్చే text, image, audio, video శక్తులని, ఈ course అంతా వాడిన అదే API తీరులో అందుకోవడం.

ఇక్కడ ముఖ్యమైన మార్పు ఉంది. **పాత దారి:** developers కొన్ని ప్రత్యేక models ని చేత్తో కుట్టేవాళ్లు. ఉదా. voice assistant కి:

1. User మాటలని text చేయడానికి speech-to-text model.
2. జవాబు ఆలోచించడానికి language model.
3. జవాబు మాట్లాడటానికి text-to-speech model.

**కొత్త దారి:** AI providers (Week 6 LLM APIs చూడండి) ఇప్పుడు ఎక్కువగా **కొన్ని modalities ని నేరుగా తీసుకుని, ఇచ్చే ఒకే model** అందిస్తున్నారు. ఒకే model user గొంతు విని, వాళ్లు పంపిన బొమ్మ చూసి, మాటల్లో జవాబు చెప్పగలదు.

Multimodal applications కట్టడం దీనితో చాలా సింపుల్ అవుతుంది. కలపాల్సిన విడి systems తక్కువ, ఒక model నుంచి ఇంకోదానికి వెళ్లేటప్పుడు పోయే సమాచారం కూడా తక్కువ. (ఉదా. text గా మారిస్తే మాట్లాడినవాళ్ల గొంతులోని భావం పోతుంది, audio ని నేరుగా వినే model కి పోదు. WhatsApp message కి, voice note కి ఉన్న తేడా.) Share చేసిన screen చూసి, మాట్లాడిన ప్రశ్న విని, బయటికి జవాబు చెప్పే voice assistant ని, ఒకే integration తో developer కట్టొచ్చు. ఇలాంటివి పెద్ద application architectures లో ఎలా సరిపోతాయో Week 16 లో చూస్తారు.

---

## 11. Audio Processing Pipelines {#11-audio-processing-pipelines}

> **ఒక్క మాటలో:** Audio pipeline అంటే raw recording నుంచి పనికొచ్చే result దాకా ఒక వరుసలో ఉన్న steps.

Week 2 (ML data pipelines), Week 3 (ML training, CI/CD pipelines) లో pipelines చూశాం. **Audio processing pipeline** అదే ఆలోచనని, నమ్మకమైన steps వరుసని, audio కి వాడుతుంది, ముడి input నుంచి పనికొచ్చే output దాకా.

మామూలు audio pipeline ఇలా ఉంటుంది:

1. ముడి audio ని **record చేయడం, లేదా అందుకోవడం**, ఉదా. record అయిన phone call.
2. **సిద్ధం చేయడం:** వెనక శబ్దం తగ్గించడం, volume సమానం చేయడం, standard format కి మార్చడం, పొడవైన recordings ని చిన్న ముక్కలుగా కోయడం.
3. **అసలు పని నడపడం:** speech-to-text, speaker recognition, application కి కావాల్సింది ఏదైనా.
4. Result ని **సరైన రూపంలో ఇవ్వడం**, తరచుగా structured data గా (Week 2, Week 9 structured outputs). ఉదా.: మాట్లాడినవాళ్ల labels తో transcript, summary, చేయాల్సిన పనుల జాబితా.

ఇది నమ్మకంగా కట్టడానికి Week 3 CI/CD for ML, Week 10 production reliability అలవాట్లు వాడతారు. లక్ష్యం **ఎప్పుడూ ఒకేలా** నడిచే pipeline: పాడైన files, support లేని formats, శబ్దమే లేని recordings లాంటి నిజమైన ఇబ్బందులు వస్తే, అనుకోనిది తగలగానే crash అవ్వకుండా, పద్ధతిగా చూసుకోవాలి.

---

## 12. Video Processing Pipelines {#12-video-processing-pipelines}

> **ఒక్క మాటలో:** Video pipeline బొమ్మలని, sound ని కలిపి చూసుకుంటుంది, డబ్బు ఆదా కోసం కొన్ని frames వదిలేస్తుంది.

Video processing pipelines అదే పద్ధతిని video కి వాడతాయి. Video లో బొమ్మలు, శబ్దం రెండూ ఉంటాయి కాబట్టి, ఈ page లో ఉన్న దాదాపు అన్నీ ఇక్కడ వాడకంలోకి వస్తాయి.

మామూలు video pipeline రెండు data streams ని కలిపి చూసుకుంటుంది:

- **కనిపించే frames**, video understanding, video captioning (పైన) తో.
- **Audio track**, speech-to-text, speaker recognition (పైన) తో.

రెండిటినీ **sync లో** కూడా ఉంచాలి, అప్పుడు అన్న మాట, ఆ క్షణంలో కనిపించినదానితో సరిపోతుంది. ఉదా. "ఈ chart లో చూస్తే" అని మాట్లాడినవాళ్లు అన్నది, screen మీద chart వచ్చిన సరిగ్గా ఆ క్షణంలోనే అని తెలియాలి. Dubbing తప్పిన సినిమాలా పెదాలు ఒకటి, మాట ఇంకోటి కాకూడదు.

నిజంగా అతి పెద్ద ఆందోళన **ఖర్చు**, Week 13 infrastructure, cost కి కలుస్తుంది. Text కంటే, audio కంటే కూడా video చాలా పెద్దది, process చేయడం చాలా ఖరీదు. బాగా design చేసిన pipeline, video లో ఎంత భాగానికి నిజంగా లోతైన పని కావాలో ఆలోచించి ఎంచుకుంటుంది. Video understanding లోని frame-sampling తో, ఎక్కువసేపు కొన్ని seconds కి ఒక frame చూసి, ఏదైనా ముఖ్యమైనది మారితేనే దగ్గరగా చూడొచ్చు, ఉదా. record చేసిన presentation లో కొత్త slide రావడం. పనికి అవసరం లేనప్పుడు ప్రతి frame ని పూర్తి వివరంగా process చేయదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

ఈ page లోని audio, video శక్తులు చిన్నగా:

| శక్తి | ఏం చేస్తుంది? |
|---|---|
| Speech-to-text | మాట్లాడిన మాటలని text గా మారుస్తుంది |
| Text-to-speech | Text ని సహజమైన మాటగా మారుస్తుంది |
| Speaker recognition | ఎవరు మాట్లాడుతున్నారో చెప్తుంది (diarization), లేదా వాళ్లే అని నిర్ధారిస్తుంది |
| Voice cloning | ఒక మనిషి గొంతుని అలాగే తెస్తుంది (అనుమతి, రక్షణలు కావాలి) |
| Audio embeddings | Audio ని వెతకడానికి, విడదీయడానికి వీలు చేస్తుంది |
| Video understanding | సమయంతో జరిగే పనులు, మార్పులు అర్థం చేసుకుంటుంది |
| Video captioning | Video లో ఏం జరుగుతుందో చెప్తుంది |
| Video generation | Text నుంచి కొత్త video తయారుచేస్తుంది |
| Real-time streaming | Live audio, video ని వస్తూ ఉండగానే process చేస్తుంది |
| Multimodal APIs | ఒకే model, API కొన్ని modalities చూసుకుంటుంది |
| Audio, video pipelines | ముడి input నుంచి పనికొచ్చే output దాకా, నమ్మకంగా, ఖర్చు చూసుకుంటూ |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **text, images, audio, video అన్నిటికీ కింద అవే పునాదులు (embeddings, transformers), అందుకే అన్నిటినీ ఒకే application లో కలపొచ్చు.** Engineering అలవాట్లు కూడా అవే: జాగ్రత్తగా pipelines, ఖర్చు, evaluation, ethics చూసుకోవడం.

తర్వాత **Production Multimodal Systems** లో ఈ శక్తులన్నీ నిజమైన production systems లో ఎలా కలుస్తాయో చూద్దాం.
