---
title: "Site Reliability & Incident Management"
description: "Systems ని నమ్మకంగా నడపడం, పాడైనప్పుడు ప్రశాంతంగా ఉండటం: SLOs, error budgets, on-call, incident పాత్రలు, postmortems, fallbacks, game days."
weight: 50
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

System కట్టడం, పంపడం, నడపడం, గమనించడం ఇప్పుడు మీకు వచ్చు. ఒక్క ప్రశ్న మిగిలింది, అది **మనుషుల** గురించి: పాడైనప్పుడు ఏం చేయాలి, తక్కువసార్లు పాడయ్యేలా ఎలా చేయాలి?

అదే **Site Reliability Engineering (SRE)** పని. ఈ ఆలోచన Google నుంచి వచ్చింది, చెప్పడం సులువు: reliability ని అదృష్టానికి, హీరోలకి వదిలేయకుండా, numbers తో, code తో **engineering problem** లాగా చూడండి.

Fire brigade ని ఊహించుకోండి. వాళ్లు అరుస్తూ అటూ ఇటూ పరిగెత్తరు. ప్రతి ఒక్కరికీ ఒక పాత్ర ఉంటుంది, పొద్దునే పరికరాలు check చేస్తారు, మంటలు లేనప్పుడే practise చేస్తారు, ప్రతి fire తర్వాత ఏం మెరుగుపరచాలో మాట్లాడుకుంటారు. ఆ ప్రశాంతత పుట్టుకతో వచ్చింది కాదు. ముందే సిద్ధమవడం వల్ల వచ్చింది.

| ముందు | జరుగుతున్నప్పుడు | తర్వాత |
|---|---|---|
| Target ఒప్పుకోవడం (SLO) | స్పష్టమైన పాత్రలు | ఏం జరిగిందో రాయడం |
| On-call rules ఒప్పుకోవడం | ముందు నొప్పి ఆపడం | మనిషిని కాదు, కారణాన్ని సరిచేయడం |
| Practise | జనానికి ఏం జరుగుతోందో చెప్పడం | నిజంగా పూర్తయిందో చూడటం |

> **AI కి ఇది ఎందుకు ముఖ్యం:** AI feature "నడుస్తూనే" ఉండి పనికిరాకుండా పోవచ్చు, జవాబులు తప్పు కావడం వల్ల, లేదా model provider slow గా ఉండటం వల్ల. అందుకే reliability కి ఇక్కడ కొన్ని కొత్త ఆలోచనలు కావాలి.

Observability page లో SLIs, SLOs, error budgets, alerts చూశాం. ఇక్కడ వాటిని పనిలో పెడదాం.

---

## 1. Choosing a Target That Makes Sense {#1-choosing-a-target-that-makes-sense}

> **ఒక్క మాటలో:** users కి తెలిసేదానితో మొదలుపెట్టండి, వాళ్లు హాయిగా ఉండే అతి తక్కువ target ఎంచుకోండి.

"మాకు 100% కావాలి." అది ఎవరూ ఇవ్వలేరు, ఇచ్చినా ఎవరికీ తెలియదు. User phone, Wi-Fi దానికంటే ఎక్కువసార్లు fail అవుతాయి. ప్రతి కొత్త nine కి ముందుదానికంటే చాలా ఎక్కువ ఖర్చు:

```python
def allowed_minutes(target: float, days: int = 30) -> float:
    return round((1 - target) * days * 24 * 60, 1)

for target in (0.99, 0.995, 0.999, 0.9999):
    print(f"{target:.2%} -> {allowed_minutes(target)} minutes of failure a month")
# 99.00% -> 432.0 minutes of failure a month
# 99.50% -> 216.0 minutes of failure a month
# 99.90% -> 43.2 minutes of failure a month
# 99.99% -> 4.3 minutes of failure a month
```

చివరి line చూడండి. 4.3 నిమిషాల్లో ఒక మనిషి laptop తెరిచి, login అయ్యి, problem అర్థం చేసుకోవడం కూడా అవ్వదు. అంటే 99.99% కావాలంటే అన్నీ **machines** ఏ తమంతట తామే సరిచేయాలి. దానికి డబ్బు పెట్టలేకపోతే మాట ఇవ్వకండి.

### How to find the right number {#how-to-find-the-right-number}

మూడు ప్రశ్నలు అడగండి:

1. **User ఇక్కడ ఏం చేస్తున్నారు?** Recommendations చూడటం కంటే డబ్బు కట్టడం ముఖ్యం.
2. **Fail అయితే ఏమవుతుంది?** "మళ్లీ button నొక్కుతారు" ఆ, "sale పోతుంది" ఆ?
3. **ఈరోజు మనం ఎంత బాగున్నాం?** ముందు ఒక నెల కొలవండి. ఈరోజు number కంటే చాలా పైన ఉన్న target కోరిక మాత్రమే.

ఒక shop చివరికి ఇలా పెట్టుకోవచ్చు:

| Journey | SLO | ఎందుకు |
|---|---|---|
| Checkout | 99.9% పనిచేయాలి, 95% ఒక second లోపు | ప్రతి failure కి డబ్బు పోతుంది |
| Search | 99.5% పనిచేయాలి | జనం మళ్లీ ప్రయత్నిస్తారు |
| AI assistant | 99% కి 8 సెకన్లలోపు జవాబు | రెండో దారిగా మామూలు help page ఉంది |
| రాత్రి report | 95% రోజులు ఉదయం 7 కల్లా ready | రాత్రి 3 కి ఎవరూ చదవరు |

నాలుగు journeys, నాలుగు వేరే targets. "System" మొత్తానికి ఒకే number పెడితే నాలుగిటికీ తప్పే.

### AI needs a second kind of SLO {#ai-needs-a-second-kind-of-slo}

రెండు సెకన్లలో పిచ్చి జవాబు ఇచ్చే AI assistant కి availability perfect. అందుకే **quality** target కూడా పెట్టండి, ఉదాహరణకి "check చేసిన జవాబుల్లో 90% కి మన documents లో ఆధారం ఉండాలి". ప్రతి జవాబూ check చేయలేరు, అందుకే రోజూ కొన్ని తీసి చూస్తారు. ఎలాగో Week 10 లో ఉంది.

---

## 2. An Error Budget Needs Rules {#2-an-error-budget-needs-rules}

> **ఒక్క మాటలో:** చెడ్డ రోజుల్లో ఏం చేయాలో మంచి రోజుల్లోనే నిర్ణయించండి.

Target 99.9% అంటే 0.1% fail అవ్వొచ్చు. అదే మీ **error budget**. అది అయిపోతున్నప్పుడు ఏదైనా **జరిగితేనే** దానికి విలువ. Developers, operations కలిసి, ప్రశాంతమైన రోజు rules రాసుకోండి:

```python
def budget_left(good: int, total: int, target: float) -> float:
    allowed = (1 - target) * total
    return 1 - (total - good) / allowed

def what_now(left: float) -> str:
    if left > 0.5:
        return "release freely, try new things"
    if left > 0.1:
        return "release carefully, small steps only"
    if left > 0:
        return "only bug fixes and reliability work"
    return "stop: fix reliability first"

for good in (9_997_000, 9_993_000, 9_990_500, 9_985_000):
    left = budget_left(good, 10_000_000, 0.999)
    print(f"{left:6.0%} left -> {what_now(left)}")
#    70% left -> release freely, try new things
#    30% left -> release carefully, small steps only
#     5% left -> only bug fixes and reliability work
#   -50% left -> stop: fix reliability first
```

ఇలాంటి rule లేకపోతే జరిగేది: product manager కి కొత్త feature కావాలి, operations కి ప్రశాంతత కావాలి, గట్టిగా మాట్లాడినవాళ్లు గెలుస్తారు. Rule ఉంటే ఇద్దరూ ఒకే number చూస్తారు. ఇది **రెండు** వైపులా పనిచేస్తుంది. ప్రతి నెలాఖరుకి 90% budget మిగిలిపోతుంటే, మీరు మరీ జాగ్రత్తగా ఉన్నారు, ఇంకా వేగంగా release చేయొచ్చు.

---

## 3. On-Call Without Burning Out {#3-on-call-without-burning-out}

> **ఒక్క మాటలో:** on-call న్యాయంగా, ప్రశాంతంగా ఉండాలి, దాన్ని పట్టించుకోవాలి. లేకపోతే మీ మంచి మనుషులు వెళ్లిపోతారు.

**On-call** అంటే ఒక మనిషి దగ్గర phone ఉంటుంది, ఏదైనా పాడైతే వాళ్లు స్పందిస్తారు. మంచి teams వీటికి ఒప్పుకుంటాయి:

| Rule | ఎందుకు |
|---|---|
| కనీసం 5–6 మంది పంచుకోవాలి | ఆరు వారాల్లో ఒక వారం బాగానే ఉంటుంది. వారం విడిచి వారం అంటే అది జీవితం కాదు |
| Backup గా రెండో మనిషి | మొదటివాళ్లు train లో ఉండొచ్చు, నిద్రలో ఉండొచ్చు |
| ప్రతి page కి మనిషి **ఇప్పుడే** కావాలి | మిగతావన్నీ tickets |
| ప్రతి page లో runbook link | రాత్రి 3 కి ఎవరికీ బుర్ర సరిగ్గా పనిచేయదు |
| చెడ్డ రాత్రి తర్వాత పొద్దున సెలవు | అలసిపోయినవాళ్ల వల్లే తర్వాతి incident |
| కట్టిన team ఏ phone కూడా పట్టుకోవాలి | అప్పుడే విసిగించే alerts బాగవుతాయి |

Pages లెక్కపెట్టండి. **ఒక్కో shift కి ఎప్పుడూ రెండు కంటే ఎక్కువ వస్తుంటే**, తప్పు system లో, లేదా alerts లో ఉంది, మనిషిలో కాదు. ఖర్చు లాగే ఆ number ని కూడా ప్రతి నెల meeting లో పెట్టండి.

### A runbook that works at 3 am {#a-runbook-that-works-at-3-am}

ఎక్కువ runbooks పనికిరాకపోవడానికి కారణం, బాగా మెలకువగా ఉన్నవాళ్లు రాయడం. మంచిది చిన్నగా ఉంటుంది, copy చేయగలిగే commands తో ఉంటుంది:

```markdown
# Alert: checkout error rate above 5%

**What users see:** "Payment failed". Each minute costs about $300.

1. Did we release something? `kubectl rollout history deployment/checkout -n shop`
   → Yes, in the last hour: `kubectl rollout undo deployment/checkout -n shop`. Done? Go to step 4.
2. Is the payment provider down? Look at their status page: [link]
   → Yes: switch on the flag `payments-fallback`.
3. Neither? Call the payments team (number in the on-call tool). Don't search alone for more than 15 minutes.
4. Watch the graph for 10 minutes: [link]. Write in the incident channel that it's over.
```

మూడో step చూడండి. **సాయం అడగడమే సరైన పని** అని అలసిపోయిన మనిషికి చెప్తోంది. కొత్త colleagues అది చదవాలి.

---

## 4. Running an Incident {#4-running-an-incident}

> **ఒక్క మాటలో:** ఒకరు నడిపిస్తారు, మిగతావాళ్లు బాగుచేస్తారు, ఎవరు ఏంటో అందరికీ తెలుసు.

పాత్రలు లేకపోతే ఆరుగురు తెలివైనవాళ్లు call లో చేరతారు, అందరూ ఒకేసారి ఏదో మారుస్తారు, customers కి ఎవరూ చెప్పరు. అరగంట తర్వాత ఏ మార్పు వల్ల బాగైందో ఎవరికీ తెలియదు.

| పాత్ర | చేసేది | చేయనిది |
|---|---|---|
| **Incident commander** | నడిపిస్తారు, నిర్ణయిస్తారు, "అది ఎవరు చేస్తున్నారు?" అని అడుగుతారు | Commands type చేయరు |
| **Operations** | వెతికి బాగుచేస్తారు | Customers కి రాయరు |
| **Communication** | Customers, support, managers కి చెప్తారు | బాగుచేసేవాళ్లని ఆపరు |
| **Scribe** | సమయాలు, చేసిన పనులు రాస్తారు | |

చిన్న team లో ఒకరికే రెండు పాత్రలు ఉంటాయి. పర్వాలేదు, ఒకరు గట్టిగా **"ఇది నేను నడిపిస్తున్నా"** అంటే చాలు. Commander అందరికంటే senior అవ్వక్కర్లేదు. ప్రశాంతమైన బుర్ర, గట్టి గొంతు కావాలి.

### How bad is it? {#how-bad-is-it}

Levels ముందే నిర్ణయించండి, అందరికీ అర్థమయ్యే మాటల్లో:

| Level | అర్థం | ఏం చేయాలి |
|---|---|---|
| **SEV1** | ఎక్కువమంది users ముఖ్యమైన పని చేయలేకపోతున్నారు, లేదా data బయటికి పోతోంది | జనాన్ని లేపండి, call, ప్రతి 30 నిమిషాలకి update |
| **SEV2** | ముఖ్యమైన భాగం పాడైంది, లేదా చాలామంది users కి ఇబ్బంది | పగలైతే ఇప్పుడే, రాత్రైతే on-call |
| **SEV3** | చిరాకు, కానీ వేరే దారి ఉంది | Ticket, తర్వాతి పని రోజు |

సందేహంగా ఉంటే **పై** level ఎంచుకోండి. తర్వాత తగ్గించడం సులువు. ఎవరినో లేపాల్సింది అని రెండు గంటల తర్వాత తెలిస్తే ఇబ్బందిగా ఉంటుంది.

### The first ten minutes {#the-first-ten-minutes}

1. **ఇది incident అని చెప్పి**, ఒక channel తెరవండి. తొందరగా చెప్పినందుకు ఎవరి ఉద్యోగం పోలేదు.
2. **ఎవరు నడిపిస్తున్నారు?**
3. **Users కి ఏం కనిపిస్తోంది, ఎప్పటి నుంచి?**
4. **ఏం మారింది?** Releases, settings, flags, prompts, models, certificates.
5. **నొప్పి ఆపండి.** Rollback, feature ని ఆపేయడం, traffic ని వేరే చోటికి పంపడం.
6. ఆ తర్వాతే: కారణం వెతకండి.

6 కంటే ముందు 5 అనేది engineers కి కష్టం, ఎందుకంటే కారణం వెతకడం ఎంతో సరదాగా ఉంటుంది. కానీ మీ ఇంటి పైకప్పు నుంచి నీళ్లు కారుతున్నాయి అనుకోండి. ముందు main valve మూసేస్తారు, పగిలిన pipe తర్వాత వెతుకుతారు.

### An example with an AI feature {#an-example-with-an-ai-feature}

*10:02: assistant ఉన్నట్టుండి లేని 50% discount గురించి customers కి చెప్తోంది.* Dashboards అన్నీ green: errors లేవు, వేగం మామూలే. ఇది incident ఆ? **అవును**, పెద్దదే, ఎందుకంటే ఆ మాట నిలబెట్టుకోవాల్సి రావొచ్చు.

- **నొప్పి ఆపడం:** assistant ని ఆపేసి, మామూలు help page చూపించండి. రెండు నిమిషాలు.
- **ఏం మారింది?** Release ఏమీ లేదు. కానీ 9:50 కి ఎవరో marketing draft ని documents folder లో పెట్టారు, index దాన్ని తీసుకుంది.
- **బాగుచేయడం:** ఆ document తీసేసి, index లో ఆ భాగాన్ని మళ్లీ కట్టండి.
- **మళ్లీ రాకుండా:** approve అయిన documents మాత్రమే index లోకి, discounts గురించి రోజూ ఒక test ప్రశ్న.

ఇక్కడ "release" ఒక **document** అని గమనించండి. AI systems లో prompts, documents, model versions కూడా మార్పులే, అందుకే మీ "ఏం మారింది?" list లో అవీ ఉండాలి.

---

## 5. Telling People What's Going On {#5-telling-people-whats-going-on}

> **ఒక్క మాటలో:** చెడ్డ వార్త కంటే మౌనమే జనానికి ఎక్కువ కోపం తెప్పిస్తుంది.

మంచి update లో నాలుగు భాగాలు: **ఏం పాడైంది, ఎవరికి ఇబ్బంది, మేం ఏం చేస్తున్నాం, మళ్లీ ఎప్పుడు చెప్తాం.**

```text
10:15  Some customers can't pay at the moment. Your basket is safe, and nobody is charged twice.
       We're going back to the previous version. Next update at 10:45.
```

దీన్ని "We are experiencing technical difficulties" తో పోల్చండి. జనానికి నిజంగా ఉన్న ప్రశ్నల్లో ఒక్కదానికీ అది జవాబు చెప్పదు: *రెండుసార్లు డబ్బు కట్టానా? ఆగాలా?*

మూడు rules సాయపడతాయి:

- **చెప్పిన సమయానికి చెప్పండి**, కొత్తది ఏమీ లేకపోయినా. "ఇంకా పనిచేస్తున్నాం, తర్వాతి update 11:15 కి" కూడా మంచి message ఏ.
- బయటికి **కారణాన్ని ఊహించి చెప్పకండి**. తర్వాత మాట మార్చుకోవాల్సి వస్తుంది.
- **అయిపోయినప్పుడు చెప్పండి**, జనం ఇంకా ఏమైనా చేయాలంటే అది కూడా.

ఇక్కడ AI బాగా సాయపడుతుంది: incident channel చూసి update draft రాస్తుంది. బయటికి వెళ్లే ముందు ఒక మనిషి చదవాలి, ఎప్పుడూ.

---

## 6. The Postmortem: Learning Without Blame {#6-the-postmortem-learning-without-blame}

> **ఒక్క మాటలో:** "ఇది ఎలా జరిగింది?" అని అడగండి, "ఎవరు చేశారు?" అని ఎప్పుడూ కాదు.

Ravi తప్పు database table ని delete చేశారు. "Ravi ఇంకా జాగ్రత్తగా ఉండాలి" అని రాయొచ్చు. Team ఏం నేర్చుకుంటుంది? తప్పుల్ని దాచడం.

లేదా ఇలా అడగొచ్చు: *అది అంత సులువుగా ఎలా జరిగింది?* Test, live environments చూడటానికి ఒకేలా ఉన్నాయి. వాళ్ల account కి production లో delete చేసే హక్కు ఉంది. రెండోసారి అడగడం లేదు. అలసిపోయిన ఏ మధ్యాహ్నమైనా ఎవరైనా ఇలా చేసేవారు. **మనిషి తప్పు అనేది విచారణకి మొదలు, ముగింపు కాదు.** **Blameless** అంటే ఇదే.

పూర్తి చిన్న postmortem ఇది:

```markdown
# Checkout down for 41 minutes, 12 March

**Impact:** about 2,300 failed payments, roughly $12,000 of lost sales.
**How we noticed:** a customer called, 9 minutes after it started. No alert.

## Timeline
14:02  payments v2.14 released
14:03  error rate goes from 0.2% to 100%
14:11  first call from a customer
14:19  incident opened, Maya leads
14:31  cause suspected: a missing database column
14:38  rolled back
14:43  back to normal

## Why did it happen?
The new version expected a column that didn't exist yet. The database change runs in a
separate pipeline, which was waiting for approval. Nothing checks that the two fit together.

## What went well
The rollback took 5 minutes, as we had practised.

## What we'll change
| Action | Who | Until | Type |
|---|---|---|---|
| Alert when checkout errors are above 5% for 2 minutes | Ravi | 15 March | notice sooner |
| Release pipeline checks the database version first | Lin | 29 March | prevent |
| Canary: 5% of traffic for 10 minutes | Maya | 12 April | smaller damage |
```

### What makes it a good one {#what-makes-it-a-good-one}

Lines **మధ్య** సమయం చూడండి. Incident తెరవడానికి 17 నిమిషాలు పట్టింది, కారణం అనుమానించడానికి ఇంకో 12 మాత్రమే. అంటే ఎక్కువ లాభం **alert** తోనే, వేగంగా వెతకడం వల్ల కాదు. సమయాలు రాయకపోతే ఇది ఎవరికీ కనిపించదు.

Actions కూడా చూడండి. ఒక్కోదానికి పేరు, తేదీ ఉన్నాయి. "Monitoring మెరుగుపరచాలి" అనేది action కాదు, కోరిక. తర్వాత పట్టించుకోండి కూడా: ఎవరూ పూర్తిచేయని list అంటే అదే incident మళ్లీ వస్తుంది, అప్పుడు **నిజంగా** సిగ్గుగా ఉంటుంది. పూర్తవ్వని పన్నెండు కంటే పూర్తయిన మూడు మేలు.

---

## 7. When You Depend on Others {#7-when-you-depend-on-others}

> **ఒక్క మాటలో:** మీ system, తనకి కావాల్సినవాటికంటే reliable గా ఉండలేదు, అవి fail అయితే ఏం చేయాలో plan చేయకపోతే.

AI feature చాలాసార్లు model provider, vector database, ఒక API లాంటివాటి మీద ఆధారపడుతుంది. **అన్నీ** కావాలంటే వాటి failures కలుస్తాయి:

```python
from math import prod

needs = {"our API": 0.999, "database": 0.9995, "vector search": 0.999, "model provider": 0.995}
print(f"all must work: {prod(needs.values()):.2%}")

two_providers = 1 - (1 - 0.995) * (1 - 0.995)
with_fallback = prod(v for k, v in needs.items() if k != "model provider") * two_providers
print(f"with a second provider: {with_fallback:.2%}")
# all must work: 99.25%
# with a second provider: 99.75%
```

ఒక్కోటి విడిగా చూస్తే బాగుంది. కలిపితే 99.25%, అంటే నెలకి ఐదు గంటలకి పైగా failure. రెండో model provider ఉంటే దాదాపు రెండు గంటలు. (రెండు providers ఒకే కారణంతో ఒకేసారి fail అవ్వవని ఈ లెక్క అనుకుంటోంది. అందుకే అవి ఒకే data centre లో నడవట్లేదని చూసుకోండి.)

వేరేవాళ్ల failures తో బతకడానికి నాలుగు tools:

| Tool | రోజువారీ ఉదాహరణ |
|---|---|
| **Timeout** | ఆలస్యమైన friend కోసం ఎప్పటికీ ఆగరు |
| **Retry, పెరిగే విరామాలతో** | Line busy: ప్రతి సెకను కాదు, ఒక నిమిషం తర్వాత మళ్లీ చేయండి |
| **Circuit breaker** | ఐదుసార్లు కలవకపోతే కాసేపు call చేయడం ఆపేస్తారు |
| **Fallback** | Restaurant మూసేశారు, ఇంట్లో తింటారు |

పూర్తిగా అర్థమయ్యేంత చిన్న circuit breaker ఇది:

```python
class CircuitBreaker:
    def __init__(self, max_failures=3, pause=30):
        self.max_failures, self.pause, self.failures, self.opened_at = max_failures, pause, 0, None

    def call(self, action, fallback, now: float):
        if self.opened_at is not None and now - self.opened_at < self.pause:
            return fallback()                       # don't even try, give them time to recover
        try:
            result = action()
            self.failures, self.opened_at = 0, None
            return result
        except Exception:
            self.failures += 1
            if self.failures >= self.max_failures:
                self.opened_at = now
            return fallback()

calls = 0
def broken_provider():
    global calls
    calls += 1
    raise TimeoutError

breaker = CircuitBreaker()
for second in range(10):
    answer = breaker.call(broken_provider, lambda: "Here's our help page instead.", now=second)
print(answer, "| real calls:", calls)
# Here's our help page instead. | real calls: 3
```

పది requests వచ్చాయి, మూడే పాడైన provider కోసం నిజంగా ఆగాయి. మిగతా ఏడిటికి వెంటనే help page వచ్చింది. Breaker లేకపోతే ఒక్కోటీ timeout దాకా వేలాడుతుంది, మీ servers ఆగిన requests తో నిండిపోతాయి, **వాళ్ల** outage **మీ** outage అవుతుంది.

---

## 8. Practise Before It Burns {#8-practise-before-it-burns}

> **ఒక్క మాటలో:** emergency plan ని మొదటిసారి ప్రయత్నించేది emergency లో కాకూడదు.

**Game day** అంటే ముందే అనుకుని చేసే exercise. నెలకోసారి "ఇలా అయితే ఏమవుతుంది?" అనే ప్రశ్న ఒకటి ఎంచుకోండి:

- …model provider slow అయి, ఒక్కో జవాబుకి 30 సెకన్లు పడితే?
- …ఒక node, లేదా మొత్తం zone పోతే?
- …ఈ రాత్రి certificate గడువు అయిపోతే?
- …database గురించి తెలిసిన మనిషి సెలవులో ఉంటే?

తర్వాత నిజంగా చేయండి, ముందు test environment లో. మొదలుపెట్టే ముందు **ఏం జరుగుతుందనుకుంటున్నారో అందరూ రాయాలి**. అనుకున్నదానికి, జరిగినదానికి మధ్య తేడానే ఆ రోజు దొరికే అతి విలువైనది.

| Step | ఉదాహరణ |
|---|---|
| **అనుకోవడం** | "Provider slow అయితే, 8 సెకన్ల తర్వాత users కి help page కనిపిస్తుంది" |
| **చేయడం** | Provider address కి 30 సెకన్ల ఆలస్యం కలపండి |
| **చూడటం** | Users 30 సెకన్లు ఆగి, తర్వాత error చూశారు |
| **నేర్చుకోవడం** | Timeout తప్పు చోట పెట్టారు. పది నిమిషాల్లో బాగైంది |

ఇది **chaos engineering** కి అతి సింపుల్ రూపం. Kubernetes లో Chaos Mesh, LitmusChaos లాంటి tools దీన్ని తామే చేస్తాయి, కానీ మామూలు `kubectl delete pod` తో కూడా చాలా నేర్చుకోవచ్చు. Exercise ని వెంటనే ఆపే దారి ఎప్పుడూ ఉంచుకోండి, ముందే అందరికీ చెప్పండి.

### Will we have enough? {#will-we-have-enough}

Reliability అంటే పెరగడానికి చోటు ఉండటం కూడా. పోయిన నెలలు చూడండి, ముందు వచ్చేవి చూడండి: sale, పెద్ద customer, TV ad. ఆ number కి కొంచెం మిగులు కలిపి **load test** చేయండి. GPUs కి అయితే ముందే మొదలుపెట్టండి, కొత్తవి చాలాసార్లు ఒక్క రాత్రిలో దొరకవు.

---

## 9. Your First 30 Days {#9-your-first-30-days}

మొదలుపెట్టడానికి పెద్ద SRE team అక్కర్లేదు. ముగ్గురితో ఇది కుదురుతుంది:

| Week | ఇది చేయండి | మీ దగ్గర ఉండేది |
|---|---|---|
| **1** | అతి ముఖ్యమైన user journey ఎంచుకుని కొలవండి | Graph తో ఒక SLO |
| **2** | ఎవరికీ అక్కర్లేని alerts delete చేసి, ఒక మంచి runbook రాయండి | ప్రశాంతమైన రాత్రులు |
| **3** | పాత్రలు, levels ఒప్పుకుని ఒక page లో రాయండి | మొదటి పది నిమిషాలకి plan |
| **4** | ఒక game day, ఒక **చిన్న** problem మీద postmortem | ఒత్తిడి లేకుండా practise |

మొదటి postmortem ని చిన్న problem తో చేయడం మంచి కిటుకు. ఎవరూ భయపడరు, పెద్దదానికి కావాల్సినప్పుడు ఆ పద్ధతి అలవాటై ఉంటుంది.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **SLO** | Users హాయిగా ఉండే అతి తక్కువ target |
| **Error budget policy** | చెడ్డ రోజుల కోసం మంచి రోజుల్లో రాసిన rules |
| **On-call** | న్యాయంగా, తక్కువ pages, ఒక్కోదానికి runbook |
| **Incident commander** | ఒకరు నడిపిస్తారు, type చేయరు |
| **ముందు నొప్పి ఆపండి** | తర్వాత కారణం వెతకండి |
| **Updates** | ఏంటి, ఎవరికి, ఏం చేస్తున్నాం, మళ్లీ ఎప్పుడు |
| **Blameless postmortem** | ఎలా జరిగింది? Actions కి పేర్లు, తేదీలు |
| **Circuit breaker, fallback** | వాళ్ల outage మీది అవ్వదు |
| **Game day** | ప్రశాంతంగా ఉన్నప్పుడే practise |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **reliable systems అంటే ఎప్పుడూ fail అవ్వనివి కాదు. తర్వాత ఏం చేయాలో అందరికీ తెలిసినవి.**

దీంతో Week 1 పూర్తయింది. ఇప్పుడు మీ దగ్గర DevOps పునాది మొత్తం ఉంది: Linux, version control, automated pipelines, containers, Kubernetes, observability, చెడ్డ రోజుల్ని ప్రశాంతంగా ఎదుర్కొనే పద్ధతి. తర్వాత **Week 2** లో ఎక్కువ AI systems రాసే language నేర్చుకుందాం: **Python**, basics నుంచి data, ML libraries దాకా, మీ మొదటి AI API కట్టేదాకా.
