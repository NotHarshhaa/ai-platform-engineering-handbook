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
