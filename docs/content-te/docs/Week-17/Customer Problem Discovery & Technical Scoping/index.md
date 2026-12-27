---
title: "Customer Problem Discovery & Technical Scoping"
description: "Customer నిజమైన సమస్య కనుక్కుని, ఏం కట్టాలో నిర్ణయిద్దాం: discovery, requirements, scoping, trade-offs, feasibility."
weight: 161
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

పదహారు వారాలుగా ఈ course లో technical విషయాలు లోతుగా నేర్చుకున్నాం: models ఎలా పనిచేస్తాయి, RAG systems, agents ఎలా కట్టాలి, AI systems ని ఎలా secure చేయాలి, scale చేయాలి, fine-tune చేయాలి. ఈ వారం వేరే విషయానికి వెళ్దాం. Technical గా చాలా బాగున్న engineers కూడా తరచుగా చిన్నచూపు చూసే విషయం ఇది: నిజమైన customer కోసం **అసలు ఏం కట్టాలో** తెలుసుకోవడం.

నిజమైన customers స్పష్టమైన technical spec తో రారు. వాళ్లకి నిజమైన పరిమితులు, ఇప్పటికే నడుస్తున్న systems, సగం సగం చెప్పిన business అవసరాలు ఉంటాయి. ఆ చిందరవందర మొదలుని ఎవరో ఒకరు స్పష్టమైన plan గా మార్చాలి.

అదే **forward deployed engineer** పని. AI products చుట్టూ పెరిగిన role ఇది. AI systems, వాడేవాళ్ల data, పని తీరు, పరిమితుల మీద చాలా ఎక్కువగా ఆధారపడతాయి కాబట్టే ఇది పుట్టింది. అందుకే అసలు పనిలో చాలా భాగం, ఒక్క line code రాయకముందే జరుగుతుంది.

Week 17 ఒక customer project ప్రయాణాన్ని మొదటి నుంచి చివరిదాకా, నాలుగు pages లో చూపిస్తుంది:

1. **Discovery & scoping** (ఈ page): ఏం కట్టాలో కనుక్కోవడం.
2. **Rapid prototyping:** idea పనిచేస్తుందని నిరూపించడానికి, నిజమైనది ఏదో ఒకటి తొందరగా కట్టడం.
3. **Production deployment:** నిరూపించిన prototype ని నమ్మకంగా నడిచే live system గా మార్చడం.
4. **Customer engineering & communication:** వీటన్నిటినీ వివరించడం, రాసి పెట్టడం, నమ్మకం పెంచడం.

మొదటి నుంచి మొదలుపెడదాం.

---

## 1. Forward Deployed Engineering Fundamentals {#1-forward-deployed-engineering-fundamentals}

> **ఒక్క మాటలో:** Forward deployed engineer నేరుగా customer తో పనిచేసి, technology ని వాళ్లకి సరిపోయేలా చేస్తారు.

Forward deployed engineering అంటే, ఎవరో తెలియని పెద్ద market కోసం మీ company లోపల కూర్చుని మామూలు product కట్టకుండా, ఒక్కో customer తో నేరుగా పనిచేసే engineering role. ఒక్కొక్కరికి, వాళ్ల పరిస్థితికి సరిపోయేలా technology ని మార్చి, deploy చేయడానికి సాయపడతారు.

పేరు సైన్యం నుంచి వచ్చింది. "Forward deployed" అంటే మొదట్లో దూరంగా headquarters లో కాకుండా, ముందు వరసలో ఉండటం. Engineering కి ఈ ఆలోచన బాగా సరిపోతుంది:

- **మామూలు engineer** product ని ఎక్కువగా విడిగా కట్టి, తర్వాత sales, support teams కి అప్పగిస్తారు.
- **Forward deployed engineer** customer దగ్గరే ఉండి, వాళ్ల సమస్యలని స్వయంగా చూసి, సరిపోయే solution కట్టడంలో సాయపడతారు.

AI లో ఈ role ప్రత్యేకంగా ముఖ్యం, దానికి కారణం ఉంది. ఈ course అంతా గుర్తు చేసుకోండి: మంచి AI system తన సందర్భం మీద చాలా ఆధారపడుతుంది. RAG knowledge base, tool integrations, fine-tuning data అన్నీ వాడేవాళ్లకి ప్రత్యేకమైనవి. అందరికీ ఒకేలా చేసిన AI product, జాగ్రత్తగా మార్చకపోతే తరచుగా నిజమైన విలువ ఇవ్వలేదు. ఆ మార్చే పనిని, నిజమైన customer తో కలిసి, స్వయంగా చేయడానికే forward deployed engineering ఉంది.

సులువుగా ఊహించుకోవాలంటే: మామూలు product team, S, M, L sizes లో shirts కుట్టే బట్టల company లాంటిది. Forward deployed engineer, ఆ shirt తీసుకుని ఒక మనిషికి సరిగ్గా సరిపోయేదాకా సరిచేసే tailor లాంటివాళ్లు.

---

## 2. Customer Discovery {#2-customer-discovery}

> **ఒక్క మాటలో:** Solution చెప్పే ముందు, వాళ్లు అడిగినదాని వెనక అసలు సమస్య కనుక్కోండి.

ఏదైనా కట్టడం మొదలుపెట్టే **ముందే** customer ని బాగా అర్థం చేసుకోవడమే customer discovery. వాళ్లు కావాలని చెప్పేదే కాదు, నిజంగా ఏం అవసరమో, ఎందుకో కూడా అర్థం చేసుకోవాలి.

ఈ తేడా చాలా ముఖ్యం. Customer తరచుగా ముందే తయారైన కోరికతో వస్తారు, ఉదా. "మాకు chatbot కావాలి", "documents ని summary చేసే AI కావాలి". కానీ మామూలుగా అది, లోపల ఉన్న అసలు సమస్యని తమకి తెలిసిన మాటల్లో చెప్పే ప్రయత్నం.

ఉదా. "మాకు chatbot కావాలి" వెనక అసలు సమస్య "మా support team పని భారంలో మునిగిపోయింది, వచ్చే tickets ని అందుకోలేకపోతోంది" కావొచ్చు. Chatbot వాళ్లకి మొదట తట్టిన solution, అంతే. అది సరైన జవాబు కావొచ్చు, కాకపోవచ్చు. Support agents కి జవాబులు draft చేసి ఇచ్చే tool గానీ, tickets ని సరైన team కి తనంతట తనే పంపేది గానీ ఇంకా ఎక్కువ సాయపడొచ్చు.

మంచి doctor లా ఆలోచించండి. Patient వచ్చి "నాకు antibiotics కావాలి" అనొచ్చు. మంచి doctor వెంటనే రాసిచ్చేయరు. ముందు లక్షణాలు అడుగుతారు, ఎందుకంటే patient చెప్తున్నది solution, doctor కి అర్థం కావాల్సింది అసలు సమస్య.

మంచి customer discovery అంటే, technical solution చెప్పకముందే, అవును/కాదు తో అయిపోని ప్రశ్నలు చాలా అడిగి, జవాబులు జాగ్రత్తగా వినడం:

- ఈ సమస్య మీకు ఎందుకు ముఖ్యం?
- ఇప్పటిదాకా ఏం ప్రయత్నించారు, అది ఎందుకు పనిచేయలేదు?
- మీ వైపు నుంచి చూస్తే, success అంటే సరిగ్గా ఎలా ఉంటుంది?

---

## 3. Understanding Business Problems {#3-understanding-business-problems}

> **ఒక్క మాటలో:** ఆ సమస్య వల్ల business కి ఎంత నష్టమో అడగండి. Solution ఎంత పెద్దది ఉండాలో అదే చెప్తుంది.

Customer discovery అసలు సమస్యని బయటికి తెస్తుంది. Business problems అర్థం చేసుకోవడం ఇంకో అడుగు ముందుకి: **ఆ సమస్య business కి ఎందుకు ముఖ్యం**, దానివల్ల నిజంగా ఏం జరుగుతోంది అని అర్థం చేసుకోవడం.

మంచి forward deployed engineer technical ప్రశ్నలే కాదు, business ప్రశ్నలు కూడా అడుగుతారు:

- ఈ సమస్య వల్ల ఇప్పుడు business కి సరిగ్గా ఎంత నష్టం? పోయిన ఆదాయం, వృథా అయిన ఉద్యోగుల గంటలు, సంతోషంగా లేని customers కావొచ్చు.
- ఈ సమస్య నేరుగా ఎవరికి తగులుతోంది, వాళ్ల రోజూ పని ఎలా ఉంటుంది?
- ఈ సమస్య సరిగ్గా తీరితే business లో ఏం మారుతుంది?

ఈ జవాబులు ముఖ్యం, ఎందుకంటే ఎలాంటి solution సరిపోతుందో అవే నిర్ణయిస్తాయి. నెలకి కొంచెమే నష్టం తెచ్చే సమస్యకి చిన్న, చవకైన fix చాలు. పెద్ద customer contract నే పోగొట్టేలా ఉన్న సమస్యకి చాలా ఎక్కువ ఖర్చు పెట్టొచ్చు. కుళాయి కారుతుంటే washer మారుస్తాం, గోడ కూలేలా ఉంటే mason ని పిలుస్తాం.

Week 16 product requirements కి కూడా ఇది కలుస్తుంది. System తప్పు చేస్తే business కి నిజంగా ఎంత నష్టమో తెలిస్తే, స్పష్టమైన quality targets పెట్టడం, ఏ రకం తప్పులు పర్వాలేదు, ఏవి కుదరవు అని నిర్ణయించడం చాలా సులువవుతుంది.

---

## 4. Requirements Gathering {#4-requirements-gathering}

> **ఒక్క మాటలో:** తెలుసుకున్నదాన్ని స్పష్టమైన list గా రాయండి: తప్పకుండా కావాల్సినవి, ఉంటే బాగుండేవి.

Discovery లో తెలుసుకున్నదంతా తీసుకుని, solution ఏం చేయాలో స్పష్టమైన జాబితాగా జాగ్రత్తగా మార్చడమే requirements gathering. Week 16 product requirements మీద కడుతుంది, కానీ ఇక్కడ మీ company లోపల కాకుండా, బయటి customer తో కలిసి తయారుచేస్తారు.

ముఖ్యమైన skill, **customer అడిగేదాన్ని**, **నిజంగా అవసరమైనదాన్ని** విడదీయడం. Customer "real-time responses" అడిగారనుకోండి. లోతుగా అడిగితే, అసలు కావాల్సింది "మా support agents కి ఎదురుచూస్తున్నట్టు అనిపించనంత fast గా జవాబులు" అని తెలుస్తుంది. అంటే రెండు seconds లోపల ఏదైనా సరిపోవచ్చు. ఇది చాలా వేరే requirement, మామూలుగా చాలా సులువు, చవక కూడా.

మంచి requirements gathering లో **ఏది ముందు అని నిర్ణయించడం** కూడా ఉంటుంది. Customer కోరికల జాబితా, ఉన్న సమయం, budget లో ఇవ్వగలిగేదానికంటే దాదాపు ఎప్పుడూ ఎక్కువే ఉంటుంది. అన్నీ చేస్తామని మాట ఇవ్వకుండా, మంచి forward deployed engineer ఆ జాబితాని రెండుగా విడదీయడానికి customer కి సాయపడతారు:

- **Must-haves:** ఇవి లేకపోతే solution ఉపయోగమే లేదు.
- **Nice-to-haves:** ఉంటే బాగుంటుంది, కానీ తర్వాత version దాకా ఆగొచ్చు.

ఇల్లు కట్టేటప్పుడు కప్పు, తలుపులు must-haves, balcony లో ఊయల nice-to-have అన్నట్టు.

---

## 5. Technical Scoping {#5-technical-scoping}

> **ఒక్క మాటలో:** ఏం కడతారో, ఏం **కట్టరో** రెండూ రాసి ఒప్పుకోండి.

Project చుట్టూ స్పష్టమైన గీతలు గీయడమే technical scoping: సరిగ్గా ఏం కడతాం, అంతే ముఖ్యంగా, ఏం **కట్టం**. సమయం, budget, technical గా ఏది వీలవుతుంది అనే నిజమైన హద్దుల్లోనే ఉండాలి.

ఇది లేకపోతే projects కి **scope creep** వస్తుంది. సరైనదే అనిపించే ఒక్కో కోరికతో ("Emails కూడా చూసుకుంటుందా?", "వారానికోసారి reports కూడా ఇస్తుందా?") project హద్దులు మెల్లగా పెరిగి, మొదట ఒప్పుకున్నదానికంటే చాలా పెద్దదిగా, ఖరీదుగా, చిక్కుగా మారిపోతుంది. బాగా scope చేసిన project లో, customer, engineering team ఇద్దరూ ఒప్పుకున్న స్పష్టమైన హద్దులు ఉంటాయి, success అంటే ఏంటో కూడా స్పష్టంగా ఉంటుంది.

మంచి scoping అంటే పనిని సరైన వరుసలో పెట్టడం కూడా, Week 16 AI product lifecycle కి కలుస్తుంది. అన్ని features తో మొత్తం solution ఒకేసారి కట్టే బదులు, మంచి forward deployed engineer తరచుగా మెట్లు మెట్లుగా వెళ్దామంటారు:

1. చిన్నదే అయినా, నిజంగా పనికొచ్చే మొదటి version ఇవ్వడం.
2. జనం దాన్ని నిజంగా ఎలా వాడుతున్నారో చూసి నేర్చుకోవడం.
3. ఆ గట్టి, పనిచేసే పునాది నుంచి పెంచడం.

ఇంకా నిరూపించని, అంతా ఒకేసారి చేసే పెద్ద plan మీద బోలెడు సమయం, డబ్బు పందెం కాయడం ఇలా తప్పుతుంది.

---

## 6. Translating Business Requirements into Technical Solutions {#6-translating-business-requirements-into-technical-solutions}

> **ఒక్క మాటలో:** "జవాబులు fast గా కావాలి" ని నిజమైన technical ఎంపికలుగా మార్చి, మళ్లీ సులువుగా వాళ్లకి చెప్పండి.

మొత్తం role లో అతి ముఖ్యమైన skills లో ఇది ఒకటి. Discovery లో వచ్చిన business వైపు అవగాహనని, ఈ course లో చూసినవన్నీ వాడి, స్పష్టమైన technical నిర్ణయాలుగా మార్చడం.

ఒక ఉదాహరణ. Business requirement ఇదనుకోండి: *"మా support team, మా లోపలి documentation వాడి, customer ప్రశ్నలకి ఇంకా తొందరగా జవాబు చెప్పాలి."* ఆ ఒక్క వాక్యం, Week 7 RAG నుంచి వచ్చే కొన్ని technical నిర్ణయాలుగా మారుతుంది:

- ఈ documentation కి ఏ chunking strategy సరిపోతుంది?
- ఒక్కో chunk తో ఏ metadata (product పేరు, document తేదీ, department లాంటివి) ఉంచాలి?
- Hybrid search కావాలా? ఉదా. users మామూలు విషయాలతో పాటు ఖచ్చితమైన product codes కూడా వెతుకుతారా?
- నిజమైన support agents నమ్మి వాడే ముందు, బాగా పనిచేస్తుందని తెలుసుకోవడానికి system ని ఎలా evaluate చేయాలి?

Forward deployed engineer **రెండు వైపులా** మార్చి చెప్పగలగాలి:

- **Business → technical:** సమస్యని customer మాటల్లోనే అర్థం చేసుకుని, technical నిర్ణయాలుగా మార్చడం.
- **Technical → business:** technical హద్దులని, trade-offs ని business మాటల్లో చెప్పడం, technical తెలియనివాళ్లు కూడా అర్థం చేసుకుని నిర్ణయించేలా. ఉదా. "Re-ranking step చేరిస్తే జవాబులు గమనించేంత బాగా సరిగ్గా వస్తాయి, కానీ ఒక్కో జవాబుకి అర second ఎక్కువ పడుతుంది."

రెండు భాషలు తెలిసి, ఇద్దరి మధ్య మాట కలిపే మనిషిలా.

---

## 7. System Constraints & Trade-offs {#7-system-constraints--trade-offs}

> **ఒక్క మాటలో:** అన్నిటికంటే fast, చవక, మంచిది మూడూ ఒకేసారి దొరకవు. దారులని నిజాయితీగా చూపించండి.

ప్రతి నిజమైన project కి హద్దులు ఉంటాయి. ఆ హద్దులని, వాటి వల్ల వదులుకోవాల్సినవాటిని అర్థం చేసుకోవడం scoping లో ముఖ్యమైన భాగం. Customer projects లో మామూలుగా ఒకేసారి కొన్నిటిని సరిచూసుకోవాలి:

- **ఖర్చు.** Customer కి నిజమైన budget ఉంటుంది, Week 16 cost optimization కి కలుస్తుంది.
- **సమయం.** తరచుగా నిజమైన deadline ఉంటుంది, solution ఎంత పెద్దగా ఉండొచ్చో అది ఆపుతుంది.
- **ఇప్పటికే ఉన్న infrastructure.** Customer ఇప్పటి systems (తర్వాత section లో) బట్టే ఏ technical దారులు అసలు వీలవుతాయో తెలుస్తుంది.

ఇవన్నీ ఒకేసారి అత్యుత్తమంగా దొరకడం చాలా అరుదు. ఇలా ఊహించుకోండి: fast గా, చవకగా, అతి మంచి quality తో కట్టడం అంటే, ఒకే తాడుని మూడు వైపులా లాగడం. ఒక వైపు గట్టిగా లాగితే, మిగతావాటిలో కనీసం ఒకటి వదులవుతుంది.

మంచి forward deployed engineer ఈ trade-offs గురించి నిజాయితీగా ఉంటారు. అన్నీ చేస్తామని మాట ఇవ్వకుండా, నిజమైన దారులు ముందు పెడతారు: "ఇంకా తొందరగా కట్టొచ్చు, కానీ ఖర్చు ఎక్కువ", "చాలా చవకగా చేయొచ్చు, కానీ జవాబుల quality కొంచెం తగ్గుతుంది". సరైన సమాచారంతో customer నే ఎంచుకోనిస్తారు. నెలల తర్వాత, project మధ్యలో ఇవి బయటపడే బాధ ఉండదు.

---

## 8. Data & Integration Discovery {#8-data--integration-discovery}

> **ఒక్క మాటలో:** నిజమైన data, నిజమైన systems ని మీరే చూడండి. ఎవరో చెప్పినదాని మీద ఆధారపడకండి.

Customer దగ్గర సరిగ్గా ఏ data ఉంది, కొత్త AI solution సరిగ్గా ఏ systems తో కలవాలి అని స్వయంగా చూసి తెలుసుకోవడమే data and integration discovery. Week 2 API integration, Week 9 MCP నుంచి సాయం తీసుకుంటుంది.

ఈ step చాలా చాలా ముఖ్యం, ఎందుకంటే AI projects లో నిజమైన ప్రమాదం చాలా వరకు ఇక్కడే దాక్కుంటుంది:

- Customer తమ documentation "బాగా అమర్చి ఉంది" అనొచ్చు. దగ్గరగా చూస్తే, సంబంధం లేని కొన్ని systems లో చెల్లాచెదురుగా, రకరకాల formats లో, మధ్యలో ఖాళీలతో, పాతబడిన pages తో కనిపించొచ్చు.
- Customer తమ systems తో "కలపడం సులువు" అనొచ్చు. దగ్గరగా చూస్తే, పై మాటల్లో కనిపించని చిక్కైన authentication, గట్టి rate limits, data quality సమస్యలు బయటపడొచ్చు.

Customers కావాలని తప్పుగా చెప్తున్నారని కాదు. ఈ వివరాలు రోజూ వాళ్ల కంటికి కనిపించవు, అంతే.

అందుకే బంగారు సూత్రం: customer మాటల మీదే ఆధారపడకుండా, **అసలు data ని, అసలు systems ని మీరే చూడండి**. Week 2 data cleaning, preparation ఇక్కడ పనికొస్తాయి. Second-hand bike కొనేటప్పుడు "బాగా నడుస్తుంది" అన్న మాట నమ్మకుండా ఒక round వేసి చూసినట్టు. ఇలా స్వయంగా చూస్తే తరచుగా project scope ని, technical దారిని మార్చే ఆశ్చర్యాలు బయటపడతాయి. అందుకే ఇది చాలా కీలకమైన, కానీ తరచుగా ఎవరూ పట్టించుకోని మొదటి step.

---

## 9. Solution Architecture {#9-solution-architecture}

> **ఒక్క మాటలో:** ఈ customer సమస్యని తీర్చే వాటిలో సింపుల్ design ఎంచుకోండి.

Customer business సమస్యని తీర్చే పూర్తి technical దారిని design చేయడమే solution architecture. ఈ course లోని దాదాపు ప్రతి technical విషయాన్ని, ఈ ఒక్క customer కి సరిపోయేలా ఒకే design గా కలుపుతుంది.

మంచి solution architecture మొత్తం toolbox నుంచి తీసుకుంటుంది:

- Solution కి RAG కావాలా, agents తో tool use కావాలా, fine-tuning కావాలా, కొన్ని కలిపి కావాలా?
- Customer స్థాయికి, budget కి ఏ infrastructure సరిపోతుంది (Week 13 infrastructure)?
- Customer data ఎంత సున్నితమైనదో దానికి తగ్గ security, governance ఏవి (Week 12 security, governance)?

Customer తో పనిచేసేటప్పుడు అన్నిటికంటే ముఖ్యమైన లక్షణం ఒకటి: design **customer నిజమైన పరిస్థితికి సరిపోవాలి**. అతి గొప్పగా కనిపించేది, technical గా అతి ఆసక్తిగా ఉండేది అని వాడకూడదు. Week 11 లో అనవసరమైన multi-agent చిక్కు గురించి చెప్పిన హెచ్చరికలాగే, మంచి forward deployed engineer అవసరానికి మించి కట్టాలనే ఆశని ఆపుకుంటారు. లక్ష్యం, సమస్యని నిజంగా బాగా తీర్చే **అతి సింపుల్, అతి నమ్మకమైన design**. బాగా కట్టిన RAG system తో సమస్య తీరితే, కలిసి పనిచేసే ఐదు agents team అక్కర్లేదు.

---

## 10. Technical Feasibility Analysis {#10-technical-feasibility-analysis}

> **ఒక్క మాటలో:** ఆలోచన అసలు పనిచేస్తుందా అని మొదట్లోనే, నిజమైన data మీద చిన్న test తో చూడండి.

నిజమైన హద్దులు, ఈనాటి technology నిజంగా ఏం చేయగలదో చూసుకుని, అనుకున్న solution అసలు కట్టడం వీలవుతుందా అని నిజాయితీగా check చేయడమే technical feasibility analysis.

AI కి నిజమైన హద్దులు ఉన్నాయి కాబట్టి ఇది ముఖ్యం. వినడానికి గొప్పగా ఉండి, పని మొదలవగానే కూలిపోయేదాన్ని మాట ఇవ్వకుండా, customer కోరుకున్న ఫలితం వీలవుతుందా అని మంచి forward deployed engineer నిజాయితీగా అంచనా వేయాలి. Week 10 safety, guardrails లోని hallucination detection, groundedness కి ఇది కలుస్తుంది: AI system ఎంత నమ్మకంగా పనిచేయగలదో మీరు అర్థం చేసుకుని, స్పష్టంగా చెప్పాలి. System సరిగ్గా ఉండటం మీదే customer business ఆధారపడే పెద్ద పనులకి ఈ నిజాయితీ ఇంకా ముఖ్యం.

మంచి feasibility analysis లో తరచుగా, మొత్తం కట్టడానికి ఒప్పుకునే ముందే, **చిన్న, తొందరగా చేసే prototype** (కొన్నిసార్లు proof of concept అంటారు) కట్టి, customer నిజమైన data మీద test చేస్తారు. ఉదా. లోపలి 10,000 documents నుంచి ప్రశ్నలకి జవాబు చెప్పే AI ఇస్తామని మాట ఇచ్చే ముందు, వాటిలో 200 ని ఒక quick RAG prototype లో వేసి, సరైన జవాబు ఎన్నిసార్లు దొరుకుతుందో చూడొచ్చు. అన్నం ఉడికిందో లేదో ఒక్క మెతుకు పట్టి చూసినట్టు.

మొదటి నుంచే వీలు కాని project మీద నెలలు వృథా కాకుండా, ఈ ముందస్తు, నిజాయితీ check customer ని, engineering team ని ఇద్దరినీ కాపాడుతుంది. ఆ quick prototypes ని బాగా కట్టడమే తర్వాత page **Rapid Prototyping & AI Solution Development** విషయం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

బాగా కట్టడానికి సమయం పెట్టే ముందే, **సరైనదాన్ని** కడుతున్నామని చూసుకోవడమే discovery, scoping. ఈ page లో చూసిన దారి:

1. Customer కోరిక వెనక ఉన్న అసలు సమస్యని **కనుక్కోండి**.
2. అది business కి ఎందుకు ముఖ్యమో **అర్థం చేసుకోండి**.
3. స్పష్టమైన requirements **సేకరించి, ఏది ముందో నిర్ణయించండి**.
4. స్పష్టమైన హద్దులు, మెట్లు మెట్లుగా plan తో project ని **scope చేయండి**.
5. Business అవసరాలని technical నిర్ణయాలుగా, రెండు వైపులా **మార్చి చెప్పండి**.
6. హద్దులని, trade-offs ని నిజాయితీగా **తూచండి**.
7. అసలు data, systems ని మీరే **చూడండి**.
8. సమస్యని తీర్చే అతి సింపుల్ architecture ని **design చేయండి**.
9. చిన్న prototype తో వీలవుతుందా అని మొదట్లోనే **test చేయండి**.

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ఈ steps సరిగ్గా చేస్తే, తర్వాత వచ్చేదంతా (prototyping, deployment, చాలాకాలం support) గట్టి నేల మీద కట్టినట్టే.**
