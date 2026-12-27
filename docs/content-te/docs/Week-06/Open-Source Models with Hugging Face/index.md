---
title: "Open-Source Models with Hugging Face"
description: "Open models ని మీరే వెతకడం, ఎంచుకోవడం, నడపడం: Hugging Face Hub, Transformers, chat templates, quantization, datasets, Gradio demos."
weight: 55
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ week ఇప్పటిదాకా models ని provider API ద్వారా వాడాం. అది hotel లో తినడం లాంటిది: fast, బాగుంటుంది, వంటగది ఇంకొకరు చూసుకుంటారు. ఈ page **ఇంట్లో వండుకోవడం** గురించి: open models ని download చేసి మీ code లో నడపడం.

ఇది ఎక్కువగా జరిగే చోటు **Hugging Face**. సింపుల్ గా "**AI models కి GitHub**". రెండు భాగాలు:

| భాగం | ఏంటిది? |
|---|---|
| **The Hub** | Models, datasets, demo apps ఉండే website |
| **Libraries** | వాటిని వాడటానికి Python packages: `transformers`, `datasets`, `peft`, ఇంకా |

```text
 Hugging Face Hub ──download──► your machine or server ──► transformers ──► your app
 (models, datasets)             (cached after first use)
```

APIs అంత సులువుగా ఉంటే ఇదంతా ఎందుకు?

- **Privacy:** data మీ servers దాటి వెళ్లదు.
- **నియంత్రణ:** మీరు మార్చితే తప్ప model మారదు.
- **ప్రత్యేకమైన models:** embeddings, re-ranking, classification కి చిన్న models fast గా, చౌకగా ఉంటాయి.
- **Fine-tuning:** Week 14 open model నుంచే మొదలవుతుంది.

> **ఎలా ప్రాక్టీస్ చేయాలి?** ఈ page లో examples చిన్న models వాడతాయి. మామూలు laptop లో నడుస్తాయి, కానీ GPU లేకపోతే text రాయడం నెమ్మది. GPU ఉన్న free Google Colab notebook కూడా బాగా పనిచేస్తుంది.

```bash
pip install torch transformers accelerate datasets sentence-transformers gradio
```

---

## 1. Finding a Model on the Hub {#1-finding-a-model-on-the-hub}

ప్రతి model పేరు `organization/model-name` లా ఉంటుంది, ఉదా. `Qwen/Qwen2.5-0.5B-Instruct`. పేరు ఎలా చదవాలి:

| పేరులో భాగం | అర్థం |
|---|---|
| `Qwen/` | ఎవరు పెట్టారు |
| `0.5B` | Size: 0.5 billion parameters |
| `Instruct` (లేదా `it`, `chat`) | సూచనలు పాటించేలా train అయింది. ఇది లేకపోతే text ని కొనసాగించడం మాత్రమే తెలిసిన **base** model |
| `GGUF`, `AWQ`, `FP8` | Compress చేసిన (quantized) version |

### ముందు model card చదవండి {#read-the-model-card-first}

**Model card** అంటే ఆ model README. మందు సీసా మీద label లాంటిది, వాడే ముందు చదవాలి. చూడాల్సినవి:

| చూడాల్సింది | ఎందుకు? |
|---|---|
| **License** | "Open" అన్న ప్రతి model వ్యాపార వాడకానికి ఒప్పుకోదు |
| **దేనికి వాడాలి, హద్దులు** | మీ పనికి, మీ భాషకి సరిపోకపోవచ్చు |
| **Context length** | మీ documents పడతాయా? |
| **Training data, ఎప్పటిదాకా** | దానికి ఏం తెలుసు, privacy సమస్యలు ఉండొచ్చా |
| **ఎవరు పెట్టారు** | ఎవరో తెలియనివాళ్లు మళ్లీ పెట్టినదాని కంటే అసలు organization ది మంచిది |

### Safe గా download చేయండి {#download-safely}

- **safetensors** files నే ఎంచుకోండి. పాత pickle రకం files load చేసేటప్పుడు code నడపగలవు.
- `trust_remote_code=True` తో జాగ్రత్త: model repository లోని Python code ని **మీ** machine లో నడుపుతుంది. ఆ code చదివాకే వాడండి.
- Production లో `revision="..."` తో **ఒక revision కి (ఒకే commit కి) కట్టేయండి**, అప్పుడు మీకు తెలియకుండా model మారదు.

కొన్ని models **gated**: website లో terms ఒప్పుకుని, తర్వాత access token తో `hf auth login` నడపాలి. ఆ token ని password లాగే చూసుకోండి.

---

## 2. Pipelines: The Easiest Start {#2-pipelines-the-easiest-start}

**Pipeline** మూడు steps ని (text రెడీ చేయడం, model నడపడం, output చదవడం) ఒకే call లో చుడుతుంది. Instant noodles లాంటిది:

```python
from transformers import pipeline

classifier = pipeline(
    "text-classification",
    model="distilbert/distilbert-base-uncased-finetuned-sst-2-english",
)
print(classifier("The new dashboard is wonderful!"))
# [{'label': 'POSITIVE', 'score': 0.99...}]
```

ఈ model చాలా చిన్నది, CPU మీద కూడా fast, ఒక్కో call కి ఖర్చు లేదు. సింపుల్ classification ఎక్కువగా చేయాలంటే, పెద్ద LLM ని పిలవడం కంటే ఇదే మెరుగవ్వొచ్చు.

Chat models కి `text-generation` వాడి, API లో లాగే messages ఇవ్వండి:

```python
from transformers import pipeline

chat = pipeline(
    "text-generation",
    model="Qwen/Qwen2.5-0.5B-Instruct",
    dtype="auto",             # use the number format the model was saved in
    device_map="auto",        # use a GPU if there is one
)

messages = [{"role": "user", "content": "Explain Docker in one sentence."}]
result = chat(messages, max_new_tokens=80)
print(result[0]["generated_text"][-1]["content"])
```

> **పాత tutorial చూస్తున్నారా?** Transformers version 5 లో పాత `summarization`, `translation`, `question-answering` pipelines తీసేశారు. వాటి బదులు chat model తో `text-generation` వాడండి. అలాగే పాత `torch_dtype` కంటే `dtype` ని ఇష్టపడుతుంది.

---

## 3. What Happens Inside: Tokenizer + Model {#3-what-happens-inside-tokenizer--model}

ఇప్పుడు అదే పని, ఒక్కో step గా:

```python
from transformers import AutoModelForCausalLM, AutoTokenizer

name = "Qwen/Qwen2.5-0.5B-Instruct"
tokenizer = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, dtype="auto", device_map="auto")

messages = [
    {"role": "system", "content": "You are a concise teacher."},
    {"role": "user", "content": "What is Kubernetes?"},
]

# 1. Messages → the exact text format this model was trained on → token IDs
inputs = tokenizer.apply_chat_template(
    messages,
    add_generation_prompt=True,      # "now it's the assistant's turn"
    return_dict=True,
    return_tensors="pt",
).to(model.device)

# 2. Generate new token IDs
output = model.generate(**inputs, max_new_tokens=100)

# 3. Token IDs → text, skipping the prompt part
new_tokens = output[0][inputs["input_ids"].shape[1]:]
print(tokenizer.decode(new_tokens, skip_special_tokens=True))
```

### Chat templates ఎందుకు ముఖ్యం? {#chat-templates-matter}

ప్రతి model కుటుంబం మాటలని తన పద్ధతిలో గుర్తు పెడుతుంది, `<|im_start|>` లాంటి special tokens తో. `apply_chat_template` సరైన format ని తనే వాడుతుంది. చేత్తో రాసినా, formats కలిపేసినా వచ్చే మాటే "ఈ open model అస్సలు బాలేదు." Model చెడ్డది కాదు, ఎప్పుడూ చూడని format చదువుతోంది. Telugu medium పిల్లలకి French లో question paper ఇచ్చినట్టు.

---

## 4. Will It Fit? Memory & Quantization {#4-will-it-fit-memory--quantization}

Model weights కి దాదాపు ఇంత కావాలి:

```text
memory (GB) ≈ parameters (billions) × bytes per parameter
```

| Precision | ఒక్కో parameter కి bytes | 7B model | 70B model |
|---|---|---|---|
| 16-bit | 2 | ~14 GB | ~140 GB |
| 8-bit | 1 | ~7 GB | ~70 GB |
| 4-bit | 0.5 | ~3.5 GB | ~35 GB |

పనిచేసే memory కోసం కనీసం 20% కలపండి. పొడవైన contexts, ఒకేసారి చాలామంది users ఉంటే ఇంకా ఎక్కువ (KV cache, Week 13).

**Quantization** ప్రతి number ని తక్కువ bits లో దాస్తుంది. Photo ని చిన్న JPEG గా save చేసినట్టు: కొంచెం తేడా, మామూలుగా కనిపించదు. 8-bit దాదాపు ఎప్పుడూ safe. 4-bit చాలాసార్లు బాగానే ఉంటుంది, కానీ **మీ** పని మీద test చేయండి.

4-bit లో load చేయడానికి (`pip install bitsandbytes` కావాలి, NVIDIA GPU ఉంటే బాగా పనిచేస్తుంది):

```python
import torch
from transformers import AutoModelForCausalLM, BitsAndBytesConfig

model = AutoModelForCausalLM.from_pretrained(
    "Qwen/Qwen2.5-7B-Instruct",
    quantization_config=BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_compute_dtype=torch.bfloat16,
    ),
    device_map="auto",
)
```

---

## 5. Embedding & Re-ranking Models {#5-embedding--re-ranking-models}

బాగా పనికొచ్చే open models లో చాలా వాటికి text రాయడమే రాదు. **Embedding** model text ని vector గా మారుస్తుంది:

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

docs = ["Reset your password in Settings.", "Our office is in Berlin."]
doc_vectors = model.encode(docs)
query_vector = model.encode("I can't log in")

print(model.similarity(query_vector, doc_vectors))   # the first document should score higher
```

API ఖర్చు లేదు, data మీ machine దాటదు. ఇలాంటి models, search results ని ఇంకా జాగ్రత్తగా వరుసలో పెట్టే **re-rankers** తో పాటు Week 7 లో వాడతారు.

---

## 6. Datasets {#6-datasets}

`datasets` library, public లేదా private data ని ఒకే line లో load చేస్తుంది:

```python
from datasets import load_dataset

reviews = load_dataset("stanfordnlp/imdb", split="train[:100]")   # the first 100 rows
print(reviews[0]["text"][:80], reviews[0]["label"])

short = reviews.filter(lambda row: len(row["text"]) < 1000)
print(len(short))
```

చాలా పెద్ద datasets కి `streaming=True` కలపండి. అన్నీ download చేయకుండా, కావాల్సినప్పుడు rows చదువుతుంది. Datasets కి కూడా licenses, cards ఉంటాయి, ఆ data మీద train చేసే ముందు చూడండి.

---

## 7. Choosing a Model {#7-choosing-a-model}

**Step 1: మీ గట్టి హద్దులతో వడపోయండి.** License, భాష, context length, మీ దగ్గర ఉన్న memory.

**Step 2: benchmarks తో కొన్నిటిని ఎంచుకోండి, జాగ్రత్తగా.**

| Benchmark రకం | ఏం చెప్తుంది? | జాగ్రత్త ఎందుకు? |
|---|---|---|
| General knowledge (ఉదా. MMLU-Pro) | మొత్తంగా సామర్థ్యం | Test ప్రశ్నలు training data లోకి leak అయ్యుండొచ్చు |
| Coding (ఉదా. SWE-bench) | నిజమైన code సమస్యలు తీర్చడం | Model చుట్టూ ఉన్న agent setup మీద results చాలా ఆధారపడతాయి |
| మనుషుల ఇష్టం (ఉదా. LMArena) | ఏ జవాబులు జనానికి నచ్చుతాయి | సరైనదాని కంటే style నచ్చొచ్చు |
| Embeddings (MTEB) | Search, పోలిక నాణ్యత | సగటు కాదు, **మీ** పనికి సంబంధించిన score చూడండి |

**Step 3: చివరి 2 లేదా 3 ని మీ సొంత examples మీద test చేయండి.** Leaderboard లో మూడో స్థానంలో ఉన్నది మీ data మీద మొదటిది అవ్వొచ్చు. Review చూసి కాదు, రుచి చూసి hotel ఎంచుకున్నట్టు. ఆ test ఎలా కట్టాలో Week 10 లో.

---

## 8. Sharing a Demo with Gradio {#8-sharing-a-demo-with-gradio}

**Gradio** ఒక Python function ని web page గా మారుస్తుంది. ఈరోజే office లో ఎవరికైనా చూపించాలంటే చాలా బాగుంటుంది:

```python
import gradio as gr
from transformers import pipeline

chat = pipeline("text-generation", model="Qwen/Qwen2.5-0.5B-Instruct", dtype="auto", device_map="auto")

def as_text(content):
    """Gradio may give a plain string or a list of parts, so handle both."""
    if isinstance(content, str):
        return content
    return "".join(part.get("text", "") for part in content)

def respond(message, history):
    past = [{"role": m["role"], "content": as_text(m["content"])} for m in history]
    messages = past + [{"role": "user", "content": message}]
    return chat(messages, max_new_tokens=200)[0]["generated_text"][-1]["content"]

gr.ChatInterface(respond, title="My first open-model chatbot").launch()
```

నడిపి, అది చూపించే local address తెరవండి. **Hugging Face Spaces** లో free గా పెట్టొచ్చు, మంచి portfolio అవుతుంది. (Data ఎక్కువ ఉన్న dashboards కి **Streamlit** కూడా బాగా వాడతారు.)

Demo tools demo కి మాత్రమే. నిజమైన users కి సరైన frontend, API కట్టండి (Weeks 2, 16).

---

## 9. From Notebook to Production {#9-from-notebook-to-production}

| Tool | దేనికి మంచిది? |
|---|---|
| **transformers** | నేర్చుకోవడం, ప్రయోగాలు, fine-tuning |
| **Ollama** | మీ సొంత computer లో models నడపడం |
| **vLLM / SGLang** | GPUs మీద చాలామంది users కి fast గా అందించడం (Week 13) |
| **Hosted inference providers** | Servers నడపకుండా, API ద్వారా open models |

`transformers` ఒకేసారి వందలమందికి అందించడానికి తయారవలేదు. vLLM దానికే తయారైంది. అది OpenAI-compatible API ఇస్తుంది కాబట్టి మీ app code దాదాపు మారదు.

**మీరే నడిపితే చౌక ఆ?** GPU ని ఎప్పుడూ పనిలో ఉంచితేనే. ఒక request వచ్చినా, పదివేలు వచ్చినా GPU గంటకి అంతే ఖర్చు. Traffic తక్కువగా, లేదా ఎప్పుడో ఒకప్పుడు వచ్చేలా ఉంటే, token కి ఇంత కట్టడమే మామూలుగా లాభం. నెలకి రెండుసార్లు తిరిగేవాళ్లు car కొనడం కంటే cab లో వెళ్లడమే చౌక కదా.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **The Hub** | Models, datasets, demos కి GitHub |
| **Model card** | అన్నిటికంటే ముందు license, హద్దులు, ఎవరు పెట్టారో చూడండి |
| **Pipeline** | Model నడపడానికి అతి fast దారి |
| **Chat template** | Model ఎదురుచూసే సరైన మాటల format |
| **Quantization** | Number కి తక్కువ bits, కాబట్టి చాలా తక్కువ memory |
| **sentence-transformers** | Free గా, మీ machine లోనే embeddings |
| **Model ఎంపిక** | ముందు గట్టి హద్దులు, తర్వాత benchmarks, తర్వాత మీ సొంత tests |
| **Gradio, Spaces** | నిమిషాల్లో పనిచేసే demo పంచుకోవడం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **open models నియంత్రణ, privacy ఇస్తాయి, బదులుగా నడిపే పని మీదే.** మంచి engineers కి open models, APIs రెండూ వచ్చు, సమస్యని బట్టి ఎంచుకుంటారు.

దీంతో Week 6 పూర్తయింది. LLMs ఎలా పనిచేస్తాయి, ఎలా పిలవాలి, ఎలా అడగాలి, అవి చూసేదాన్ని ఎలా చూసుకోవాలి, open models ని మీరే ఎలా నడపాలి, ఇప్పుడు మీకు తెలుసు. కానీ model కి ఇంకా training data, context లో ఉన్నది మాత్రమే తెలుసు. తర్వాత **Week 7** లో **RAG (Retrieval-Augmented Generation)** తో దాన్ని సరిచేద్దాం: models ని మీ సొంత documents కి కలిపి, ఎప్పుడూ train అవ్వని విషయాలకి కూడా సరైన జవాబులు చెప్పేలా చేయడం.
