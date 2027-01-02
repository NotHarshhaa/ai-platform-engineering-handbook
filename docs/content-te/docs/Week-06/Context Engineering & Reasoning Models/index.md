---
title: "Context Engineering & Reasoning Models"
description: "Model కి ఏం చూపించాలి, ఎంత చూపించాలి: token budgets, compaction, caching, ముందు ఆలోచించి జవాబు చెప్పే reasoning models వాడటం."
weight: 54
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో చూసిన prompt engineering, **మీరు ఎలా అడుగుతారు** అనేదాని గురించి. కానీ నిజమైన app లో model చదివేదానిలో మీ సూచనలు చిన్న భాగమే. పాత మాటలు, తెచ్చిన documents, tool definitions, tool results, memory కూడా ఉంటాయి.

**Context engineering** అంటే **context window లోకి ఏం వెళ్లాలి, ఏ వరుసలో, ఏది బయటే ఉండాలి** అని నిర్ణయించడం. అప్పుడు తర్వాత step కి కావాల్సింది సరిగ్గా model దగ్గర ఉంటుంది.

ఇలా ఊహించుకోండి: చాలా తెలివైన consultant ఉన్నారు, కానీ **జ్ఞాపకశక్తి లేదు**, **చిన్న table ఒక్కటే** ఉంది. ప్రశ్న స్పష్టంగా అడగడం prompt engineering. ఆ table మీద ఏ కాగితాలు పెట్టాలో ఎంచుకోవడం context engineering. మరీ తక్కువ పెడితే ఊహించి చెప్తారు. మరీ ఎక్కువ పెడితే అసలు ముఖ్యమైన page మిస్ అవుతారు.

```text
┌────────────────── context window (a fixed budget) ──────────────────┐
│ system     │ tool        │ memory │ retrieved │ history │ user      │ room for
│ prompt     │ definitions │        │ documents │         │ question  │ the answer
└─────────────────────────────────────────────────────────────────────┘
  stable, rarely changes  ◄──────────────────────────►  changes every turn
```

ఈ page లో ఒకదానితో ఒకటి కలిసిన రెండు విషయాలు:

- **Sections 1–6:** context window ని బాగా వాడుకోవడం.
- **Sections 7–9:** **reasoning models**, జవాబు చెప్పే ముందు ఆ window లో కొంత *ఆలోచించడానికి* వాడేవి.

---

## 1. Prompt Engineering vs Context Engineering {#1-prompt-engineering-vs-context-engineering}

| | Prompt engineering | Context engineering |
|---|---|---|
| **ప్రశ్న** | దీన్ని ఎలా అడగాలి? | Model ఇప్పుడు ఏం చూడాలి? |
| **దేని గురించి?** | సూచనలు, examples, format | సూచనలు **తో పాటు** documents, history, tools, memory |
| **ఎప్పుడు మారుతుంది?** | మీరు prompt మార్చినప్పుడు | **ప్రతి** request కి, code తయారుచేస్తుంది |
| **మామూలు bug** | స్పష్టంగా లేని సూచనలు | కావాల్సిన విషయం లేదు, లేదా ఎక్కడో దాగిపోయింది |

AI app తప్పు జవాబు ఇస్తే ముందు ఇది అడగండి: **context లో ఉన్నది మాత్రమే చూసి తెలివైన మనిషి సరైన జవాబు చెప్పగలరా?** చెప్పలేకపోతే prompt మాటలు మార్చి లాభం లేదు. Context సరిచేయండి.

### The same question, two desks {#the-same-question-two-desks}

ఒక customer అడిగారు: "నా headphones ఇంకా return చేయొచ్చా?" అదే model, అవే instructions, context మాత్రం వేరు:

| Model కి కనిపించేది | ఏం చెప్తుంది |
|---|---|
| ప్రశ్న మాత్రమే | "చాలా shops 30 రోజుల్లో returns తీసుకుంటాయి." (ఊహ. మీ shop లో 14 రోజులు.) |
| 40 pages policy book మొత్తం | "Item తెరవకపోతే return చేయొచ్చు..." (31వ page లో software గురించి అది నిజం, headphones కి కాదు.) |
| Audio returns section, దాంతో పాటు "order date: 5 March, today: 12 March" | "చేయొచ్చు. 14 రోజులు ఉన్నాయి, అంటే 19 March దాకా." |

ఎవరూ prompt మార్చలేదు. మూడో desk మీద **సరైన రెండు కాగితాలు** ఉన్నాయి, అంతే. ఇంకోటి గమనించండి: order date ఏ policy లోనూ ఉండదు. మీ code తెచ్చి అక్కడ పెట్టాలి.

అందుకే debug చేసేటప్పుడు model కి వెళ్లిన **మొత్తం** text print చేసి, మీరే model అనుకుని చదవండి. ఈ రంగంలో అన్నిటికంటే వేగంగా debug చేసే అలవాటు ఇదే, అయినా చాలా తక్కువ మంది చేస్తారు.

---

## 2. How Context Goes Wrong {#2-how-context-goes-wrong}

పెద్ద window అన్నీ తీర్చదు. Window నిండడానికి చాలా ముందే నాణ్యత పడిపోతుంది. దీన్ని కొన్నిసార్లు **context rot** అంటారు. మామూలుగా వచ్చే నాలుగు సమస్యలు:

| సమస్య | ఏం జరుగుతుంది? | ఉదాహరణ |
|---|---|---|
| **Lost in the middle** | పొడవైన context మధ్యలో ఉన్న విషయాలు మిస్ అవుతాయి | ముఖ్యమైన clause, 100 లో 47వ page లో |
| **Distraction** | సంబంధం లేని text దారి తప్పిస్తుంది | 3 పనికొచ్చేవి ఉంటే 20 search results ఇవ్వడం |
| **Conflict** | రెండు sources వేరు వేరుగా చెప్తాయి | పాత, కొత్త refund policies రెండూ వచ్చాయి |
| **Poisoning** | మొదట్లో జరిగిన తప్పు నిజంలా మళ్లీ మళ్లీ వస్తుంది | Agent తప్పు ఊహ history లో అలాగే ఉండిపోతుంది |

అంటే లక్ష్యం: **పని పూర్తి చేయడానికి సరిపడే, మంచి నాణ్యత ఉన్న అతి తక్కువ సమాచారం**. Tour కి ఇల్లంతా కాదు, కావాల్సిన bag మాత్రమే సర్దుకున్నట్టు.

### Watch a poisoned context grow {#watch-a-poisoned-context-grow}

Slow గా ఉన్న web page సరిచేయమని ఒక agent కి చెప్పారు:

1. **Step 2:** ఊహించింది, "బహుశా database problem." ఇంకా ఏ రుజువు లేదు.
2. **Step 5:** తన history తనే చదివి ఇలా రాసింది, "ముందే తేలినట్టు, problem database ఏ."
3. **Step 9:** మూడు indexes పెట్టేసింది, database మొత్తం మార్చడానికి plan వేస్తోంది.
4. అసలు కారణం: page లో 12 MB బొమ్మ.

ఆ ఊహ desk మీదే ఉండిపోయింది కాబట్టే "నిజం" అయిపోయింది. మనుషులు కూడా ఇలాగే చేస్తారు లెండి.

ఏం సాయపడుతుంది, తక్కువ శ్రమ నుంచి:

- **ప్రతి మాటకీ status అడగండి:** "ఒక్కోదాన్ని *confirmed* (ఎలానో చెప్పు) లేదా *guess* అని గుర్తు పెట్టు."
- Agent ఇరుక్కుంటే **కొత్తగా మొదలుపెట్టండి**. లక్ష్యం, confirmed విషయాలు ఉంచి, fail అయినవి పారేయండి. చెత్తగా ఉన్న desk ఇరవై steps లో చేయలేనిది, శుభ్రమైన desk రెండిట్లో చేసేస్తుంది చాలాసార్లు.
- **గొడవలని model చూడకముందే తేల్చండి.** పాత policy, కొత్త policy రెండూ దొరికితే, date చూసి పాతదాన్ని మీ code ఏ తీసేయాలి. ఆ నిర్ణయం model కి వదలకండి.

---

## 3. Giving Each Part a Budget {#3-giving-each-part-a-budget}

Window ని డబ్బులా చూడండి: ఖర్చు చేసే ముందే దేనికి ఎంతో నిర్ణయించండి. నెల జీతం రాగానే అద్దె, కిరాణా, ఫీజులు వేరు చేసినట్టు.

| భాగం | ఉదాహరణ budget | మరీ పెద్దదైతే |
|---|---|---|
| System prompt | 1,500 tokens | చిన్నగా చేయండి, ఎవరికీ అక్కర్లేని rules తీసేయండి |
| Tool definitions | 2,000 | ఈ పనికి కావాల్సిన tools మాత్రమే ఇవ్వండి |
| తెచ్చిన documents | 6,000 | Re-rank చేసి, పైన ఉన్న కొన్నే ఉంచండి (Week 7) |
| పాత మాటలు (history) | 4,000 | కోయండి లేదా summary చేయండి |
| జవాబు కోసం ఉంచింది | 2,000 | Input దీన్ని ఎప్పుడూ తినకూడదు |

History ని budget లోపల ఉంచడానికి సింపుల్ దారి, పట్టినంత వరకు కొత్త messages మాత్రమే ఉంచడం:

```python
def count_tokens(text: str) -> int:
    return max(1, len(text) // 4)      # a rough estimate for English; use a real tokenizer in production

def trim_history(messages: list[dict], budget: int) -> list[dict]:
    """Keep the most recent messages that fit within the budget."""
    kept, used = [], 0
    for message in reversed(messages):              # start from the newest
        cost = count_tokens(message["content"])
        if used + cost > budget:
            break
        kept.append(message)
        used += cost
    return list(reversed(kept))                     # back to normal order

history = [
    {"role": "user", "content": "a" * 400},         # about 100 tokens
    {"role": "assistant", "content": "b" * 400},
    {"role": "user", "content": "c" * 400},
]
print(len(trim_history(history, budget=250)))       # 2
```

System prompt ని ఈ function **బయటే** ఉంచండి, అప్పుడు మీ rules ఎప్పుడూ కోతకి పోవు. Tool call ని దాని result నుంచి ఎప్పుడూ విడగొట్టకండి: చాలా APIs దాన్ని ఒప్పుకోవు.

### Why long chats get expensive {#why-long-chats-get-expensive}

API కి జ్ఞాపకం ఉండదు. ప్రతి turn లో **మొత్తం conversation మళ్లీ** పంపుతారు. ఒక్కో turn 500 tokens కలిపితే, మీరు కట్టేది ఇది:

```python
def total_input(turns: int, tokens_per_turn: int = 500) -> int:
    return sum(turn * tokens_per_turn for turn in range(1, turns + 1))

for turns in (5, 20, 60):
    print(turns, "turns:", f"{total_input(turns):,}", "input tokens")
# 5 turns: 7,500 input tokens
# 20 turns: 105,000 input tokens
# 60 turns: 915,000 input tokens
```

Turns మూడు రెట్లు అయితే ఖర్చు దాదాపు **తొమ్మిది** రెట్లు. అందుకే ఒక్క ఉత్సాహం ఉన్న user, వంద మంది మామూలు users కంటే ఎక్కువ ఖర్చు పెట్టించగలరు. History కి budget పెడితే తొందరగానే లాభం వస్తుంది.

తగ్గించే ముందు tokens నిజంగా ఎక్కడికి వెళ్తున్నాయో చూడండి. ఒక రోజు ఒక్కో భాగం size log చేయండి. Teams కి చాలాసార్లు ఆశ్చర్యం: ప్రతి "hello" తో 30 tool definitions వెళ్తున్నాయి, లేదా ఎవరూ ఏ rule తీసేయక system prompt 6,000 tokens అయిపోయింది.

---

## 4. Context Window Optimization Techniques {#4-context-window-optimization-techniques}

| పద్ధతి | ఏం చేస్తుంది? | దేనికి మంచిది? |
|---|---|---|
| **Select** | సంబంధం ఉన్నవి మాత్రమే తెస్తుంది (RAG) | పెద్ద knowledge bases |
| **Trim** | పాత messages తీసేస్తుంది | చిన్న, మామూలు మాటలు |
| **Compact** | పాత history బదులు summary పెడుతుంది | పొడవైన పనులు |
| **Clear tool results** | ఇక అక్కర్లేని పెద్ద పాత outputs తీసేస్తుంది | Agents |
| **Offload** | వివరాలు file లేదా database లో దాచి, ఎక్కడున్నాయో మాత్రమే ఉంచుతుంది | చాలా పొడవైన పనులు |
| **Isolate** | Sub-agent కి విడిగా శుభ్రమైన window ఇచ్చి, దాని ముగింపు మాత్రమే తీసుకుంటుంది | Research, చాలా భాగాలున్న పనులు (Week 8) |
| **Load just in time** | File పేర్లు, links మాత్రం ఉంచి, కావాల్సినప్పుడు తెరుస్తుంది | Codebases, documents గుంపులు |

**Compaction** లో ప్రత్యేక జాగ్రత్త కావాలి, ఎందుకంటే summary లో పోయిన వివరాలు మళ్లీ రావు. ఏది తప్పకుండా మిగలాలో model కి చెప్పండి:

```text
Summarize this conversation so another assistant can continue the work.
Keep exactly: the user's goal, decisions made and why, IDs, amounts and dates,
errors seen, and unfinished steps.
Leave out: greetings, repeated text, and raw tool output.
```

తర్వాత test చేయండి. Compaction అయ్యాక కూడా మొదట్లో మాట్లాడినవాటి గురించి అడిగితే assistant జవాబు చెప్పగలదా?

### Compaction, before and after {#compaction-before-and-after}

పోయిన parcel గురించి ఇరవై messages, దాదాపు 4,000 tokens, ఇలా అవ్వొచ్చు:

```text
Goal: customer wants a refund for order ORD-48213 (headphones, $89).
Done: confirmed the parcel was lost (carrier case 7719, opened 3 March).
Decided: refund, not replacement, because the customer travels on 10 March.
Open: refund not sent yet. Customer wants an email when it is.
Avoid: do not ask for the address again. The customer was annoyed about that.
```

దాదాపు 90 tokens, కొత్త colleague వెంటనే పని అందుకోవచ్చు. ఇప్పుడు చెత్త summary తో పోల్చండి: "Customer కి order లో ఏదో problem వచ్చింది, options మాట్లాడుకున్నాం." ఇంకా చిన్నదే, కానీ పూర్తిగా పనికిరాదు. ప్రతి number, ప్రతి నిర్ణయం పోయాయి.

### Notes that live outside {#notes-that-live-outside}

పొడవైన పనులకి agent ఒక **notes file** (`progress.md`) పెట్టుకుని, పనిచేస్తూ update చేసేలా చేయండి: plan, అయిపోయినవి, నేర్చుకున్నవి. Context ఖాళీ చేయాల్సి వస్తే, agent ఆ file చదివి కొనసాగుతుంది. శుక్రవారం office నుంచి వెళ్లే ముందు సోమవారం మొదటి పని రాసుకున్నట్టు. ఒక విషయంలో summary కంటే notes మేలు: విషయాలు **తాజాగా ఉన్నప్పుడే** రాస్తారు, తర్వాత గుర్తు తెచ్చుకుని కాదు.

---

## 5. Ordering & Structure {#5-ordering--structure}

రెండు సింపుల్ అలవాట్లు నాణ్యతని, ఖర్చుని రెండిటినీ మెరుగుపరుస్తాయి.

**ప్రతి భాగానికి స్పష్టంగా పేరు పెట్టండి**, అప్పుడు సూచన ఏదో, data ఏదో model కి తెలుస్తుంది. వంటింట్లో డబ్బాల మీద పేర్లు రాసినట్టు:

```text
<instructions>Answer using only the documents. If the answer isn't there, say so.</instructions>

<documents>
  <document id="1" source="Refund Policy" updated="2026-03-01">...</document>
  <document id="2" source="Shipping FAQ" updated="2026-01-15">...</document>
</documents>

<question>Can I return an opened item?</question>
```

**ప్రశ్న చివర్లో పెట్టండి.** పొడవైన documents ఉంటే, వాటిని ముందు, ప్రశ్నని చివర్లో పెడితే మామూలుగా మంచి జవాబులు వస్తాయి.

---

## 6. Prompt Caching: Order Saves Money {#6-prompt-caching-order-saves-money}

LLM APIs page లో **prompt caching** చూశాం: request మొదలు, ఈమధ్య పంపినదానితో **సరిగ్గా** ఒకేలా ఉంటే, provider ముందు చేసిన పనినే పెద్ద discount తో వాడుకుంటుంది, జవాబు కూడా fast.

పోల్చడం **మొదటి నుంచి** మొదలై, మొదటి తేడా దగ్గర ఆగిపోతుంది. అందుకే అసలు మారనివి ముందు, ఎక్కువగా మారేవి చివర్లో:

```text
✅ [system prompt] [tool definitions] [reference docs] [history] [new question]
❌ [current time: 14:03:27] [system prompt] ...       ← one changing line at the top breaks everything after it
```

ఇది context design ని కూడా మారుస్తుంది. ప్రతిసారీ పాత messages ని మార్చినా, మళ్లీ summary చేసినా, ప్రతిసారీ cache పోతుంది. History ని పెరగనిచ్చి, హద్దు దగ్గరికి రాగానే **ఒక్కసారి** compact చేయడం మామూలుగా చౌక.

### What caching saves, in numbers {#what-caching-saves-in-numbers}

మీ system prompt, tools, reference text కలిపి 8,000 tokens, రోజుకి 10,000 requests. పది లక్షల input tokens కి $0.25, cached tokens కి 90% తక్కువ అనుకుందాం (మీ provider నిజమైన numbers చూడండి):

| | రోజుకి tokens | రోజు ఖర్చు |
|---|---|---|
| Cache లేకుండా | 80 million | $20 |
| అన్నీ cache నుంచి | 80 million | $2 |

Prompt అదే, జవాబులు అవే. తేడా ఒక్కటే: మారే భాగాలు, మారని వాటి **తర్వాత** వస్తున్నాయా లేదా.

తెలియకుండా cache పోగొట్టుకునే దారులు:

- System prompt పైన timestamp, user పేరు, లేదా request ID.
- Tool definitions ప్రతిసారీ వేరే వరుసలో, unordered set నుంచి వస్తున్నాయి కాబట్టి.
- System prompt కి "చిన్న improvement" రోజుకి పదిసార్లు deploy చేయడం.
- మరీ తక్కువ traffic. చాలా providers దగ్గర cache కొన్ని నిమిషాలే ఉంటుంది. గంటకో request వస్తే మళ్లీ వాడటానికి ఏమీ మిగలదు.

పనిచేస్తోందని అనుకోకండి. ఎన్ని input tokens cache నుంచి వచ్చాయో API response చెప్తుంది. ఆ number ని dashboard లో పెట్టండి. Release తర్వాత ఒక్కసారిగా సున్నా అయితే, ఏం వెతకాలో మీకు తెలుసు.

---

## 7. What Reasoning Models Are {#7-what-reasoning-models-are}

ముందు page లో chain of thought చూశాం: model ని step by step ఆలోచించమని అడగడం. **Reasoning model** దీన్ని తనంతట తానే చేసేలా **train** అయింది. ముందు కనిపించని "thinking" tokens రాస్తుంది. అక్కడ దారులు ప్రయత్నించి, తన పని తనే check చేసుకుని, తర్వాత జవాబు ఇస్తుంది. Exam లో ముందు rough page లో చేసుకుని, తర్వాత answer sheet లో రాసినట్టు.

```text
Standard model:    question ──► answer
Reasoning model:   question ──► thinking: try, check, fix ──► answer
```

దీన్నే **test-time compute** అని కూడా అంటారు: models ని పెద్దవి చేయడం మాత్రమే కాదు, ఒక్కో ప్రశ్న మీద ఎక్కువ శ్రమ పెట్టనివ్వడం.

| చాలా మంచిది | మామూలుగా అక్కర్లేదు |
|---|---|
| చాలా steps ఉన్న లెక్కలు, logic | Classification |
| కష్టమైన coding, debugging | Text లోంచి fields తీయడం |
| Planning, agent నిర్ణయాలు | చిన్న summaries |
| క్లిష్టమైన documents పోల్చడం | సింపుల్ విషయాలు అడగడం, మామూలు కబుర్లు |

### See why thinking first helps {#see-why-thinking-first-helps}

ఈ చిన్న puzzle చూడండి: "Shirt, cap కంటే $20 ఎక్కువ. రెండూ కలిపి $30. Cap ఎంత?"

వెంటనే మనసులోకి వచ్చే జవాబు **$10**. అది తప్పు: అప్పుడు shirt $30, కలిపితే $40 అవుతుంది. వెంటనే జవాబిచ్చే model ఇందులో పడొచ్చు, చాలామంది మనుషులు పడ్డట్టే. ఆలోచించడానికి చోటు ఇస్తే ఇలా రాస్తుంది:

```text
cap = x, shirt = x + 20
x + x + 20 = 30  →  2x = 10  →  x = 5
check: 5 + 25 = 30 ✓
```

చివరి line లో ఉన్న **check** అన్నిటికంటే విలువైనది. మామూలు model జవాబుని ఎడమ నుంచి కుడికి రాసుకుంటూ పోతుంది, తప్పుగా మొదలుపెడితే వెనక్కి తీసుకోలేదు. ఆలోచించడం అంటే దానికి rough paper ఇచ్చినట్టు.

ఇప్పుడు పైన table లో ఇంకో column చూడండి: "ఈ email spam ఆ?" అక్కడ లెక్కేయాల్సింది ఏమీ లేదు. 800 tokens ఆలోచిస్తే, అదే జవాబు నెమ్మదిగా, ఖరీదుగా వస్తుంది, అంతే.

ఒక మంచి కొలత: **మనిషి** అయితే pen, paper తీసుకునే పని అయితే reasoning model వాడండి. చూడగానే చెప్పేసే పని అయితే వద్దు.

---

## 8. Controlling Reasoning Effort {#8-controlling-reasoning-effort}

ఎంత గట్టిగా ఆలోచించాలో చాలా models లో మీరే చెప్పొచ్చు. OpenAI API తో:

```python
from openai import OpenAI

client = OpenAI()

response = client.chat.completions.create(
    model="gpt-5-mini",
    reasoning_effort="low",              # more effort = better on hard problems, but slower and costlier
    max_completion_tokens=4000,          # includes the hidden thinking tokens
    messages=[{"role": "user", "content": "A shop gives 20% off, then 10% off the new price. What's the total discount?"}],
)

print(response.choices[0].message.content)                              # should say 28%
print(response.usage.completion_tokens_details.reasoning_tokens)        # tokens spent thinking
```

ఏ values ఇవ్వొచ్చు, మామూలుగా ఏది ఉంటుంది అనేది ఒక్కో model కి వేరు. వేరే providers వేరే పేర్లు వాడతారు (thinking budget లాంటివి). Docs చూడండి.

చాలామందిని ఆశ్చర్యపరిచే మూడు విషయాలు:

1. **Thinking tokens కి డబ్బు కట్టాలి**, output tokens లెక్కలోనే, మీకు కనిపించకపోయినా.
2. **ఆలోచన కూడా output limit లో లెక్క.** మరీ తక్కువ పెడితే **ఖాళీ జవాబు** రావొచ్చు, ఎందుకంటే ఇచ్చిందంతా ఆలోచనకే అయిపోయింది. Rough page లోనే exam టైమ్ అంతా అయిపోయినట్టు.
3. **ఎక్కువ అంటే ఎప్పుడూ మంచిది కాదు.** సులువైన పనులకి ఎక్కువ effort పెడితే ఖర్చు, ఎదురుచూపు పెరుగుతాయి, లాభం ఉండదు.

### The empty answer, and how to handle it {#the-empty-answer-and-how-to-handle-it}

మొదటిసారి ఇది అందరినీ తికమక పెడుతుంది. Call success, 4,000 tokens కి bill వచ్చింది, text మాత్రం **ఖాళీ**. Model మొత్తం limit ఆలోచించడానికే వాడేసింది, రాయడానికి ఏమీ మిగల్లేదు.

Finish reason చూస్తే response ఏ చెప్తుంది:

```python
def read_answer(text: str | None, finish_reason: str) -> str:
    if finish_reason == "length" and not text:
        return "RETRY: the limit was used up by thinking. Raise it, or lower the effort."
    if finish_reason == "length":
        return "CUT OFF: " + text
    return text or ""

print(read_answer("", "length"))
print(read_answer("The total discount is 28%.", "stop"))
# RETRY: the limit was used up by thinking. Raise it, or lower the effort.
# The total discount is 28%.
```

OpenAI API లో ఇది `response.choices[0].finish_reason` లో ఉంటుంది. ఏ రకం model అయినా, ప్రతి call లో చూడండి. మధ్యలో ఆగిపోయిన జవాబు, మీ program లో మిగతా భాగానికి మామూలుగానే కనిపిస్తుంది.

### Finding the right effort {#finding-the-right-effort}

ఊహించకండి. అవే 50 test ప్రశ్నలు ఒక్కో level లో run చేసి మూడు numbers రాసుకోండి: సరైన జవాబులు, సగటు ఖర్చు, సగటు సమయం. ఉదాహరణకి low లో 78%, medium లో 91%, high లో రెట్టింపు ధరకి 92% రావచ్చు. అప్పుడు medium ఏ మీ జవాబు, రుజువు కూడా ఉంది.

---

## 9. Prompting a Reasoning Model {#9-prompting-a-reasoning-model}

| ఇలా చేయండి | ఇలా వద్దు |
|---|---|
| లక్ష్యం, హద్దులు, "పూర్తయింది" అంటే ఎలా ఉండాలో చెప్పండి | ప్రతి ఆలోచన step ని మీరే చెప్పడం |
| కావాల్సిన వివరాలన్నీ ఇవ్వండి | "Let's think step by step" (అది ఎలాగూ చేస్తుంది) |
| జవాబుని మీ కొలతలతో check చేసుకోమనండి | ముందు అవి లేకుండా ప్రయత్నించకుండానే examples కుప్ప పోయడం |
| మీ evals లో లాభం కనిపిస్తేనే effort పెంచండి | అన్నిచోట్లా గరిష్ట effort |

ఇంకొకటి గుర్తుంచుకోండి: కనిపించే ఆలోచన, లేదా దాని summary, **రుజువు కాదు**. తప్పు జవాబుకి కూడా నమ్మేలా ఆలోచన చూపించగలదు. Result నే check చేయండి.

### ఆచరణలో: కష్టాన్ని బట్టి పంపించండి {#a-practical-setup-route-by-difficulty}

```text
                   ┌─► easy   ──► small model, low effort
request ──► router ┤
                   └─► hard   ──► reasoning model, higher effort
```

ఎక్కువ traffic సులువైనదే, కాబట్టి ఇది చాలాసార్లు నాణ్యత తగ్గకుండా ఖర్చు, ఎదురుచూపు బాగా తగ్గిస్తుంది. నిజంగా అలా జరిగిందో evaluation set (Week 10) తో నిరూపించుకోండి.

### A prompt, before and after {#a-prompt-before-and-after}

పాత, మామూలు model కోసం రాసిన prompt:

```text
You are a world-class database expert. Think step by step.
First look at the query. Then look at the indexes. Then think about joins.
Then think about the data size. Take a deep breath. Why is this query slow?
```

అదే పని reasoning model కోసం:

```text
This query takes 9 seconds. It should take less than 0.5.
<query>...</query>
<explain_output>...</explain_output>
<table_sizes>orders: 40 million rows, customers: 200,000</table_sizes>
Limits: we can add indexes, but we can't change the table structure.
Give the most likely cause, the evidence for it in the output above, and one fix.
If the output isn't enough to be sure, say what else you need.
```

రెండోది **ఎలా** ఆలోచించాలో చెప్పట్లేదు. "మంచి జవాబు" అంటే ఏంటో, ఏం చేయొచ్చో చెప్పి, నిజమైన రుజువులు ఇస్తోంది. చివరి sentence ని చాలా prompts లోకి copy చేసుకోవచ్చు: "నాకు తెలియదు" అని మర్యాదగా చెప్పే దారి ఇస్తుంది, అప్పుడు model ఏదో కల్పించాల్సిన అవసరం ఉండదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Context engineering** | ప్రతి step లో model ఏం చూడాలో ఎంచుకోవడం |
| **Context rot** | ఎక్కువ text అంటే ఒక్కోసారి చెడ్డ జవాబులు |
| **Token budget** | ముందే పంచి, జవాబుకి చోటు ఉంచండి |
| **Compaction** | ముఖ్యమైనవి కాపాడుతూ పాత history summary చేయడం |
| **Offload, isolate** | వివరాలు బయట, లేదా sub-agent సొంత window లో |
| **Caching వరుస** | మారనివి ముందు, మారేవి చివర్లో |
| **Reasoning models** | ముందు ఆలోచించి తర్వాత జవాబు: కష్టమైనవాటికి మెరుగు, కానీ నెమ్మది, ఖరీదు |
| **Effort control** | కష్టానికి తగ్గట్టు ఆలోచన |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **model ఎంత బాగా చేస్తుందనేది, దాని table మీద ఏముందో దాని మీదే.** సరైన సమాచారం, స్పష్టమైన పేర్లతో ఇవ్వండి. మిగతాది వీలైనంత తక్కువ.

తర్వాత **Open-Source Models with Hugging Face** లో provider APIs దాటి వెళ్దాం: open models వెతకడం, మీ Python code లో నడపడం, మీ hardware, licence కి సరిపోయేది ఎంచుకోవడం.
