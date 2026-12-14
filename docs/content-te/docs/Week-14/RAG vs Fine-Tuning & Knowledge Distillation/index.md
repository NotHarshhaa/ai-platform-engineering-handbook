---
title: "RAG vs Fine-Tuning & Knowledge Distillation"
description: "Prompting, RAG, fine-tuning లో ఏది ఎప్పుడు వాడాలి, పెద్ద model skills ని చిన్న, చవకైన model కి ఎలా అందించాలి."
weight: 134
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Model మీ కోసం ఇంకా బాగా పనిచేసేలా చేసే దారులు ఇప్పుడు కొన్ని తెలుసు: prompting (Week 6), RAG (Week 7), fine-tuning (ఈ వారం). తర్వాత ప్రతి team అడిగే ప్రశ్నకి ఈ page జవాబు ఇస్తుంది: **వీటిలో ఏది వాడాలి?**

తర్వాత **knowledge distillation** చూద్దాం, పెద్ద, ఖరీదైన model skills ని చిన్న, చవకైన model కి అందించే దారి.

ఒకరిని కొత్త ఉద్యోగానికి సిద్ధం చేస్తున్నారనుకోండి:

| దారి | Office లో |
|---|---|
| **Prompting** | స్పష్టమైన సూచనలు ఇవ్వడం |
| **RAG** | చూసుకోవడానికి company handbook ఇవ్వడం |
| **Fine-tuning** | Training course కి పంపడం |
| **Distillation** | పెద్ద expert, ఒక junior కి ఒకే పనిని చాలా బాగా చేయడం నేర్పడం |

ఈరోజు office ఎన్ని గంటలకి తెరుస్తారో చెప్పడానికి ఒకరిని ఆరు నెలల course కి పంపరు. Timetable చేతికి ఇస్తారు. ఈ page లో ఎక్కువ భాగం ఆ ఒక్క వాక్యమే.

---

## 1. Knowledge or Behavior? {#1-knowledge-or-behavior}

అన్నిటికంటే పనికొచ్చే ప్రశ్న: **model కి తెలియట్లేదా, లేక తప్పుగా ప్రవర్తిస్తోందా?**

| లక్షణం | ఏది తక్కువైంది? | మొదట ఏం చేయాలి? |
|---|---|---|
| "మా refund policy దానికి తెలియదు" | Knowledge | **RAG** |
| "దాని సమాచారం పాతది" | Knowledge | **RAG** |
| "Sources చూపించాలి" | ఎక్కడిదో చూపించగల knowledge | **RAG** |
| "10 సార్లలో 1 సారి మా format పాటించదు" | ప్రవర్తన | మంచి prompt, structured outputs, తర్వాత **fine-tuning** |
| "మా brand లా మాట్లాడట్లేదు" | ప్రవర్తన | Examples తో prompt, తర్వాత **fine-tuning** |
| "బాగుంది, కానీ మరీ slow, మరీ ఖరీదు" | సమర్థత | చిన్న model, తర్వాత **distillation** |

చిన్నగా గుర్తుంచుకోవాల్సింది:

> **RAG, model చూసేదాన్ని మారుస్తుంది. Fine-tuning, model ప్రవర్తించే తీరుని మారుస్తుంది.**

---

## 2. RAG vs Fine-Tuning {#2-rag-vs-fine-tuning}

| | RAG | Fine-tuning |
|---|---|---|
| **దేనికి మంచిది?** | Facts, ముఖ్యంగా మారేవి | Style, format, ప్రత్యేక పనులు |
| **Update** | Document మార్చండి: నిమిషాల్లో సిద్ధం | Data సిద్ధం చేసి మళ్లీ train చేయాలి |
| **Sources** | చూపించగలదు | జవాబు ఎక్కడి నుంచో చెప్పలేదు |
| **Access control** | User బట్టి documents filter చేయొచ్చు | Model నేర్చుకున్నదంతా అందరికీ వెళ్తుంది |
| **Data delete చేయడం** | Document delete చేస్తే చాలు | చాలా కష్టం: మామూలుగా మళ్లీ train చేయాల్సిందే |
| **ముందు ఖర్చు** | Search pipeline | Training data, GPU సమయం, evaluation |
| **ఒక్కో request కి ఖర్చు** | ఎక్కువ: ప్రతి prompt లో అదనపు text | తక్కువ కావొచ్చు: చిన్న prompts, చిన్న model |
| **వేగం** | Search step ఒకటి కలుస్తుంది | Search step లేదు |
| **Hallucination** | Search బాగా పనిచేస్తే తగ్గుతుంది | Facts విషయంలో నమ్మకంగా తగ్గదు |

### Facts కలపడానికి fine-tuning ఎందుకు మంచి దారి కాదు? {#why-fine-tuning-is-a-poor-way-to-add-facts}

"మా documents మీద train చేస్తే దానికి తెలిసిపోతుంది" అనేది సహజంగా అనిపిస్తుంది. నిజంగా జరిగేది:

- Models కొన్ని examples నుంచి facts ని నమ్మకంగా నేర్చుకోవు, ఒకదానితో ఒకటి కలిపేయొచ్చు.
- Document మారిన వెంటనే ఆ facts పాతవైపోతాయి.
- నిజంగా తెలియని విషయాలకి కూడా నమ్మకంగా జవాబు ఇవ్వడం model కి నేర్పొచ్చు.

### రెండూ కలిపి వాడటం {#using-both}

రెండూ బాగా కలుస్తాయి. Support assistant ని company style లో రాసేలా, దాని పద్ధతి పాటించేలా **fine-tune** చేసి, ఇప్పటి policies ని **RAG** తో ఇవ్వొచ్చు. తెచ్చిన documents ని ఇంకా బాగా వాడేలా కూడా fine-tune చేయొచ్చు, ఉదా. వాటిలో జవాబు లేకపోతే "నాకు తెలియదు" అనేలా.

---

## 3. A Decision Path {#3-a-decision-path}

అతి చవకైనదానితో మొదలుపెట్టండి. అవసరమని మీ evals (Week 10) చూపించినప్పుడే ముందుకెళ్లండి. జలుబుకి మొదటి రోజే operation చేయరు కదా:

```text
1. Write a better prompt, with a few examples
        │ still not good enough?
        ▼
2. Is it missing facts? ──yes──► add RAG
        │ no, it's the behavior
        ▼
3. Try structured outputs, or a stronger model
        │ still not good enough?
        ▼
4. Do you have hundreds of good examples and a way to measure? ──no──► collect them first
        │ yes
        ▼
5. Fine-tune (start with LoRA)
        │ quality is good, but it's too slow or expensive?
        ▼
6. Distill into a smaller model
```

**చాలా పొడవైన context windows సంగతి?** మీ documents అన్నీ window లో పడితే, prompt caching తో వాటిని నేరుగా పెట్టేయడం RAG కంటే సులువు కావొచ్చు. Collection పెద్దదైనా, తరచుగా మారినా, ఒక్కో user కి access rules వేరైనా ఇది బాగా పనిచేయడం ఆగిపోతుంది.

మీకు వినిపించగల ఇంకో రెండు పద్ధతులు:

- **Continued pre-training:** legal, medical documents లాంటి, ఒక రంగం మామూలు text బోలెడంత తీసుకుని ఇంకా train చేయడం. శక్తివంతం, కానీ ఖరీదు.
- **Model merging:** కొన్ని fine-tuned models weights ని కలపడం. ప్రయత్నించడం చవక, ఫలితం ఎలా ఉంటుందో చెప్పలేం.

---

## 4. What Is Knowledge Distillation? {#4-what-is-knowledge-distillation}

**Knowledge distillation** పెద్ద **teacher** model ని అనుకరించేలా చిన్న **student** model ని train చేస్తుంది.

```text
 many inputs ──► large teacher ──► high-quality outputs ──► train small student
                 (slow, costly)                              (fast, cheap)
```

చిన్న model అంత బాగా ఎలా చేస్తుంది? ఎందుకంటే పెద్ద model కి కవిత్వం, chemistry, నలభై భాషలు వచ్చు. **మీ** పని support tickets ని విడదీయడం. Student ఆ ఒక్కటే నేర్చుకుంటే చాలు. ఊరంతా వంటలు తెలిసిన మాస్టారు అక్కర్లేదు, మీ బండికి దోసెలు బాగా వేసేవాళ్లు చాలు.

Teacher కి 1,000 requests కి $10, student కి $0.50 అనుకోండి. నెలకి million requests అయితే **$10,000 కి బదులు $500**. (ధరలు ఉదాహరణ కోసం ఊహించినవి.)

| | Teacher | Student |
|---|---|---|
| **Size** | పెద్దది | చిన్నది |
| **Skills** | చాలా రకాలు | ఒకే పనిలో మంచి |
| **వేగం, ఖర్చు** | Slow, ఖరీదు | Fast, చవక |
| **Phone, laptop మీద నడుస్తుందా?** | ❌ | ✅ తరచుగా |

---

## 5. Types of Distillation {#5-types-of-distillation}

| రకం | Student దేని నుంచి నేర్చుకుంటుంది? | ఏం కావాలి? |
|---|---|---|
| **Response-based** | Teacher చివరి **జవాబులు** | Teacher outputs మాత్రమే. LLMs తో ఎక్కువగా వాడేది |
| **Logit-based** (పాత, అసలు రూపం) | Teacher పూర్తి **probabilities** | Model లోపలికి access, మామూలుగా అదే tokenizer |
| **Feature-based** | Teacher **లోపలి layers** | రెండు models కి పూర్తి access |
| **Reasoning** | Teacher **step-by-step పరిష్కారాలు** | ఆలోచనని వాడుకోవడానికి అనుమతి ఉన్న teacher |

### Soft labels: తెలివైన భాగం {#soft-labels-the-clever-part}

మామూలు label "ఇది పిల్లి" అని మాత్రమే చెప్తుంది. Teacher probabilities చాలా ఎక్కువ చెప్తాయి:

```text
Hard label:    cat 1.00    dog 0.00    car 0.00
Teacher says:  cat 0.80    dog 0.19    car 0.01
```

ఈ పిల్లి **కొంచెం కుక్కలా ఉంది, కారులా అస్సలు లేదు** అని కూడా రెండోది నేర్పుతుంది. వీటిని **soft labels** అంటారు. ఆ అదనపు సమాచారం వల్ల student తక్కువ examples నుంచే నేర్చుకోగలదు.

ఆ చిన్న తేడాలు ఇంకా బాగా కనిపించేలా **temperature** చేస్తుంది:

```python
import math

def softmax(scores, temperature=1.0):
    exps = [math.exp(s / temperature) for s in scores]
    return [round(e / sum(exps), 2) for e in exps]

teacher_scores = [5.0, 3.0, 0.0]                  # cat, dog, car
print(softmax(teacher_scores))                    # [0.88, 0.12, 0.01]
print(softmax(teacher_scores, temperature=3.0))   # [0.59, 0.3, 0.11]
```

పాత, అసలు loss రెండు లక్ష్యాలని కలుపుతుంది: **teacher** తో సరిపోవడం, **సరైన జవాబు** చెప్పడం:

```python
import torch.nn.functional as F

def distillation_loss(student_logits, teacher_logits, labels, T=3.0, alpha=0.7):
    soft = F.kl_div(                              # how different from the teacher?
        F.log_softmax(student_logits / T, dim=-1),
        F.softmax(teacher_logits / T, dim=-1),
        reduction="batchmean",
    ) * T * T                                     # keeps the two parts on a similar scale
    hard = F.cross_entropy(student_logits, labels)  # is it correct?
    return alpha * soft + (1 - alpha) * hard
```

---

## 6. Distilling an LLM, Step by Step {#6-distilling-an-llm-step-by-step}

Response-based రకానికి ప్రత్యేకమైన maths అక్కర్లేదు. **మెరుగైన model రాసిన** training data తో చేసే fine-tuning అంతే:

1. **ఒక చిన్న పని స్పష్టంగా ఎంచుకుని**, మనుషులు label చేసిన, లేదా check చేసిన evaluation set కట్టండి. Teacher జవాబులనే ఏకైక నిజంగా తీసుకోకండి.
2. Teacher ని, train చేయని student ని **రెండిటినీ కొలవండి**. Student ఇప్పటికే సరిపోతే ఆపేయండి, పని అయిపోయింది.
3. **రకరకాల, నిజమైన inputs పోగుచేయండి**, తరచుగా కొన్ని వేలు, కష్టమైనవి కూడా.
4. **Teacher తో జవాబులు రాయించండి.**
5. **గట్టిగా filter చేయండి.** తప్పు, format సరిగ్గా లేని, duplicate జవాబులు తీసేయండి. అన్నిటికంటే ముఖ్యమైన step ఇదే, student తప్పులని కూడా copy చేస్తుంది కాబట్టి.
6. **Student ని fine-tune చేయండి**, మామూలుగా LoRA తో (PEFT page).
7. Evaluation set మీద quality, ఖర్చు, వేగం **పోల్చండి**.
8. **మెల్లగా release చేయండి, fallback తో:** student తడబడే cases ని teacher కి పంపండి.

Filter చేసే step చిన్న రూపంలో:

```python
def keep_good_examples(examples: list[dict], allowed_labels: set[str]) -> list[dict]:
    seen, kept = set(), []
    for ex in examples:
        key = ex["input"].strip().lower()
        if key in seen or ex["label"] not in allowed_labels:
            continue
        seen.add(key)
        kept.append(ex)
    return kept

raw = [
    {"input": "My card was charged twice", "label": "billing"},
    {"input": "my card was charged twice ", "label": "billing"},    # duplicate
    {"input": "App crashes on login", "label": "I think technical"}, # invalid label
]
print(len(keep_good_examples(raw, {"billing", "technical"})))   # 1
```

> **ముందు license చూడండి.** తమ model outputs తో వేరే models ని, ముఖ్యంగా పోటీ models ని train చేయడాన్ని చాలా AI providers terms కట్టడి చేస్తాయి. Open-weight licenses కూడా ఒక్కోటి ఒక్కోలా ఉంటాయి. Terms చదవండి, మీ examples నుంచి సొంత data తీసేయండి.

---

## 7. Distillation vs Quantization vs Pruning {#7-distillation-vs-quantization-vs-pruning}

మూడూ models ని నడపడం చవక చేస్తాయి, వేరు వేరు దారుల్లో:

| | ఏం చేస్తుంది? | Training కావాలా? | మామూలు వాడకం |
|---|---|---|---|
| **Quantization** | అదే model, ఒక్కో number కి తక్కువ bits | మామూలుగా లేదు | సులువైన మొదటి step |
| **Pruning** | అతి తక్కువ ముఖ్యమైన భాగాలు తీసేస్తుంది | తరచుగా, quality తిరిగి తేవడానికి | ప్రత్యేక వాడకం |
| **Distillation** | **వేరే**, చిన్న model ని train చేస్తుంది | అవును | ఒక చిన్న పనిలో పెద్ద ఆదా |

వీటిని కలపొచ్చు: ముందు distill చేసి, తర్వాత student ని quantize చేయండి.

Distillation కి హద్దులు కూడా ఉన్నాయి:

- Student మామూలుగా **తన పని బయట దేనిలోనైనా బలహీనం**.
- **Teacher తప్పులు, biases ని copy చేస్తుంది**.
- పని మారితే **మళ్లీ train చేయాలి**.
- వాడకం తక్కువైతే, మిగిలేది పెట్టిన శ్రమకి ఎప్పటికీ సరిపోదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Prompting** | ఎప్పుడూ మొదట ప్రయత్నించేది |
| **RAG** | Knowledge కి: తాజా, ఎక్కడిదో చూపించగల, access control ఉన్న |
| **Fine-tuning** | ప్రవర్తనకి: style, format, ప్రత్యేక skills |
| **రెండూ** | ప్రవర్తనని fine-tune చేయండి, facts ని retrieve చేయండి |
| **Distillation** | చిన్న student, పెద్ద teacher నుంచి ఒకే పని నేర్చుకుంటుంది |
| **Soft labels** | ఒకే సరైన జవాబు కంటే probabilities ఎక్కువ నేర్పుతాయి |
| **Quantization** | తక్కువ bits తో అదే model |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **మీది knowledge సమస్యా, ప్రవర్తన సమస్యా, ఖర్చు సమస్యా అని ముందు తేల్చుకోండి. ఒక్కోదానికి ఒక్కో పరిష్కారం.**

దీంతో Week 14 పూర్తయింది. Model ని మార్చే ప్రయాణం మొత్తం చూశారు: కొత్త skills కి fine-tune చేయడం, PEFT తో చవకగా చేయడం, జనం కోరుకునేదానికి align చేయడం, పెద్ద స్థాయిలో నడిపేంత చిన్నగా, చవకగా చేయడం. తర్వాత **Week 15** లో text దాటి, images, audio, video తో పనిచేసే, చూడగల, వినగల models వైపు వెళ్దాం.
