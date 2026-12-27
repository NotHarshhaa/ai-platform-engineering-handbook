---
title: "LLM APIs"
description: "మీ code నుంచి LLMs ని పిలవడం: OpenAI, Claude, Gemini, Ollama, vLLM, tokens, ఖర్చు, streaming, rate limits, సరైన model ఎంపిక."
weight: 52
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో large language models లోపల ఎలా పనిచేస్తాయో చూశాం. ఈ page లో వాటిని మీ code నుంచి **ఎలా వాడాలో** చూద్దాం.

సొంత LLM ని ఎవరో కొద్దిమందే train చేస్తారు. మిగతా అందరూ **API ద్వారా పిలుస్తారు**: మీ app text పంపుతుంది, model text తిరిగి పంపుతుంది. Weather API, payments API పిలవడం లాంటిదే, Week 2 లో REST, JSON తో చేశారు కదా.

```text
Your app ──► HTTPS request (model name + messages) ──► LLM provider
         ◄── response (generated text + token usage) ◄──
```

Model దొరకడానికి మూడు ముఖ్యమైన దారులు:

| దారి | ఉదాహరణలు | మీరు చూసుకోవాల్సింది |
|---|---|---|
| **Model provider APIs** | OpenAI, Anthropic, Google Gemini | దాదాపు ఏమీ లేదు: API keys, code మాత్రమే |
| **Cloud platforms, routers** | Azure OpenAI, AWS Bedrock, Google Vertex AI, OpenRouter | మీ cloud account, లేదా అందరికీ కలిపి ఒకే account |
| **మీరే నడిపే open-weight models** | Ollama (మీ laptop లో), vLLM (servers లో) | Hardware, serving, scaling |

ఒక్కోటి చూసి, తర్వాత ప్రతి LLM app కి కావాల్సిన నైపుణ్యాలు చూద్దాం: **tokens, ఖర్చు, streaming, rate limits, ఖర్చు తగ్గించడం, సరైన model ఎంచుకోవడం**.

> **గమనిక:** model పేర్లు, ధరలు, limits చాలా తరచుగా మారతాయి. కింది code లో ఉన్నవి ఉదాహరణ పేర్లు మాత్రమే. మీకు ఏ models దొరుకుతాయో ఎప్పుడూ provider docs లో చూడండి.

---

## 1. OpenAI APIs {#1-openai-apis}

ChatGPT, GPT models వెనక ఉన్న company **OpenAI**. శక్తివంతమైన LLM ని సింపుల్ API తో developers కి ముందుగా ఇచ్చినవాళ్లలో ఒకరు. ChatGPT ని నడిపే రకం models నే "raw" గా ఇస్తుంది, మీరు మీ products లో పెట్టుకోవచ్చు.

ఇంతమంది ఎందుకు వాడతారు?

- **ముందుగా వచ్చింది.** అందుకే దాని చుట్టూ tutorials, libraries, examples, products అన్నీ చాలా ఉన్నాయి.
- **చాలా చేయగలదు.** Text తో పాటు images, audio, web search, code నడపడం లాంటి built-in tools, మీ code లోని functions ని నడపమని అడిగే **tool calling** (Week 9).
- **అందరూ పాటించే format.** Ollama, vLLM, OpenRouter, ఇంకా చాలా **OpenAI-compatible** API ఇస్తాయి. ఈ format ఒక్కసారి నేర్చుకుంటే చాలా systems తో మాట్లాడొచ్చు. అందరి phones కి ఒకే USB-C charger లాంటిది.

Official Python SDK తో ఒక సింపుల్ call:

```python
# pip install openai
from openai import OpenAI

client = OpenAI()   # reads your key from the OPENAI_API_KEY environment variable

response = client.chat.completions.create(
    model="gpt-5-mini",   # example name; check the current model list
    messages=[
        {"role": "system", "content": "You are a concise DevOps assistant."},
        {"role": "user", "content": "What does a Kubernetes readiness probe do?"},
    ],
)

print(response.choices[0].message.content)
print(response.usage)   # input and output token counts, which is what you pay for
```

(OpenAI దగ్గర built-in tools, state ఉన్న కొత్త **Responses API** కూడా ఉంది. కానీ వేరే providers ఎక్కువగా అనుసరించేది పైన ఉన్న Chat Completions format ఏ.)

**ఇబ్బందులు:** ఒకే company ధరలు, rules మీద ఆధారపడతారు. ప్రతి closed model లాగే, ఎలా train అయిందో చూడలేరు. Input ఇస్తే output వచ్చే "black box".

> **API keys ని code లో గానీ, Git లో గానీ ఎప్పుడూ పెట్టకండి.** Environment variables లేదా secrets manager నుంచి తీసుకోండి. ఎందుకు, ఎలా అనేది Week 5 Security & Governance page లో చూశాం.

---

## 2. Anthropic APIs {#2-anthropic-apis}

**Claude** models తయారుచేసే company **Anthropic**, తన సొంత API ఇస్తుంది. 2021 లో OpenAI లో పనిచేసిన కొందరు researchers మొదలుపెట్టారు. AI safety, నమ్మకం మీద గట్టి దృష్టి.

Claude ని ఎక్కువగా వాడేవి:

- **పొడవైన documents:** పెద్ద contracts, reports, codebases ని ఒకే request లో.
- **Coding:** coding assistants, coding agents కి బాగా వాడతారు.
- **జాగ్రత్తగా ఆలోచించడం, మంచి రాత.**

ఒక సింపుల్ call:

```python
# pip install anthropic
import anthropic

client = anthropic.Anthropic()   # reads ANTHROPIC_API_KEY from the environment

message = client.messages.create(
    model="claude-sonnet-5-6",   # example name; check the current model list
    max_tokens=4000,             # required: the maximum output, including any thinking
    system="You are a concise DevOps assistant.",
    messages=[
        {"role": "user", "content": "What does a Kubernetes readiness probe do?"},
    ],
)

# The reply is a list of blocks. Newer models may "think" first, so pick out the text.
print("".join(block.text for block in message.content if block.type == "text"))
print(message.usage)   # input_tokens and output_tokens
```

OpenAI format కి చిన్న తేడాలు గమనించండి: system prompt విడిగా ఇస్తాం, `max_tokens` తప్పనిసరి, జవాబు **blocks** list గా వస్తుంది, అందులో text ఉన్నవే తీసుకోవాలి. చిన్నవే, కానీ వీటి వల్లే teams చాలా providers ముందు ఒక పల్చని పొర, లేదా **AI gateway** (Week 11) పెట్టుకుంటాయి.

Claude చుట్టూ ఉన్న tools, users బాగా పెరిగారు. ముఖ్యంగా coding, agents, పొడవైన documents కి గట్టి production వాడకంలో ఇది ముఖ్యమైన ఎంపికల్లో ఒకటి.

---

## 3. Gemini APIs {#3-gemini-apis}

**Gemini** Google models. Google కి సహజమైన బలం: భారీ infrastructure, తన products, Google Cloud తో గట్టి కలయిక.

Gemini ప్రత్యేకత, అది **మొదటి నుంచే multimodal** గా తయారైంది: **text, images, audio, video** అన్నీ కలిపి చూడగలదు. ఇలాంటి పనులకి సహజంగా సరిపోతుంది:

- "ఈ video చూసి 2వ నిమిషంలో ఏం జరిగిందో చెప్పు."
- "ఈ circuit board photo చూసి ఏది పాడైందో చూపించు."

**చాలా పెద్ద context windows**, పోటీ ధరలు, ఎక్కువ పనికి చిన్న, చౌకైన రకాలు కూడా ఉన్నాయి.

```python
# pip install google-genai
from google import genai

client = genai.Client()   # reads GEMINI_API_KEY from the environment

response = client.models.generate_content(
    model="gemini-2.5-flash",   # example name; check the current model list
    contents="Explain a Kubernetes readiness probe in two sentences.",
)
print(response.text)
```

ఇప్పటికే Google Cloud లో ఉన్న teams కి Gemini **Vertex AI** ద్వారా కూడా దొరుకుతుంది, అంటే ఇంకో company తో విడిగా ఒప్పందం అక్కర్లేదు.

---

## 4. Azure OpenAI (and Other Cloud Platforms) {#4-azure-openai-and-other-cloud-platforms}

కొత్తవాళ్లు ఇక్కడ తికమకపడతారు, సింపుల్ గా చెప్తా: **Azure OpenAI లో దొరికేది OpenAI models ఏ, కానీ నేరుగా OpenAI నుంచి కాదు, Microsoft Azure cloud ద్వారా.** (ఇప్పుడు ఇది వేరే companies models కూడా ఇచ్చే పెద్ద **Azure AI Foundry** platform లో భాగం.)

**నేరుగా OpenAI కి ఎందుకు వెళ్లరు?** Banks, hospitals, ప్రభుత్వాలు లాంటి పెద్ద సంస్థలు చాలాసార్లు అన్నీ Azure లోనే నడుపుతాయి. అప్పుడు Azure OpenAI వాడితే:

| లాభం | నిజంగా ఏంటి? |
|---|---|
| **ఒకే bill, ఒకే contract** | AI ఖర్చు ఉన్న Azure account లోనే కనిపిస్తుంది |
| **ఇప్పటికే ఉన్న compliance** | ముందే ఉన్న security certifications, audits వాడుకుంటారు |
| **Data ఎక్కడ ఉండాలి** | Data ఏ region లో process అవ్వాలో ఎంచుకోవచ్చు, గట్టి rules ఉన్న రంగాలకి ముఖ్యం |
| **Enterprise networking** | Private network, company లో ఇప్పటికే ఉన్న login system (Microsoft Entra ID) |

ఇలా ఊహించుకోండి: **engine తయారుచేసేది OpenAI, Microsoft authorized dealer**. Security, compliance, support కలిపి పెద్ద companies కి కావాల్సినట్టు అమ్ముతుంది.

వేరే clouds లో కూడా ఇదే:

- **AWS Bedrock:** Anthropic, Meta, Mistral, Amazon, ఇంకా వేరేవాళ్ల models AWS లోపల.
- **Google Vertex AI:** Gemini, వేరే providers models కూడా Google Cloud లోపల.

**సులువైన rule:** మీ company ఒక cloud కి కట్టుబడి ఉంటే, ముందు ఆ cloud AI platform చూడండి. Security reviews, కొనుగోలు పనులు చాలాసార్లు సులువవుతాయి.

---

## 5. Ollama {#5-ollama}

**Ollama** పూర్తిగా వేరే రకం: internet లో ఎవరి servers కో పంపడం కాదు, **model ని download చేసి మీ computer లోనే నడుపుతారు**. Online లో సినిమా చూడటం కాదు, download చేసుకుని చూసినట్టు.

మొదలుపెట్టడానికి రెండు commands:

```bash
ollama pull llama3.2        # download a small open-weight model
ollama run llama3.2         # chat with it in your terminal
```

Ollama మీ machine మీద **OpenAI-compatible API** కూడా ఇస్తుంది. Section 1 లోని అదే OpenAI SDK code local model తో పనిచేస్తుంది. రెండు lines మాత్రమే మారతాయి:

```python
from openai import OpenAI

client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # key is ignored

response = client.chat.completions.create(
    model="llama3.2",
    messages=[{"role": "user", "content": "Explain Docker volumes in one sentence."}],
)
print(response.choices[0].message.content)
```

ఎందుకు వాడతారు?

- **Privacy:** data మీ machine దాటి వెళ్లదు.
- **Request కి ఖర్చు లేదు:** మీ సొంత hardware.
- Model download అయ్యాక **internet లేకుండా** పనిచేస్తుంది.
- **నేర్చుకోవడానికి, prototype కి అద్భుతం.**

**ఇబ్బంది: సామర్థ్యం, స్థాయి.** Laptop లో నడిచే models, data centers లోని పెద్ద models కంటే చాలా చిన్నవి, కాబట్టి కష్టమైన పనుల్లో వెనకబడతాయి. Ollama ఒకరికి లేదా కొద్దిమందికి, వేలమందికి ఒకేసారి కాదు. దానికే vLLM.

---

## 6. vLLM {#6-vllm}

**vLLM** తెర వెనక పనిచేసే tool: **open-weight models ని చాలామంది users కి ఒకేసారి, తెలివిగా అందించడం**. App developers మామూలుగా దీన్ని నేరుగా ముట్టుకోరు, platform, ML engineering teams నడుపుతాయి.

**ఏ సమస్య తీరుస్తుంది?** Provider కి request కి ఇంత ఇవ్వకుండా company తన model తనే నడపాలనుకుంటే, చాలామంది ఒకేసారి వచ్చినా నెమ్మదవ్వకుండా, ఖరీదైన GPU memory వృథా చేయకుండా చూసుకునే software కావాలి. దానికి ఎక్కువమంది వాడేవాటిలో vLLM ఒకటి. ప్రసిద్ధమైన పద్ధతులు:

- **PagedAttention:** model KV cache (ముందు page) ని చిన్న చిన్న blocks గా చూసుకుంటుంది, operating system memory pages ని చూసుకున్నట్టు. GPU memory చాలా తక్కువ వృథా.
- **Continuous batching:** batch మొత్తం అయ్యేదాకా ఆగకుండా, చోటు దొరకగానే కొత్త requests చేరతాయి. GPU ఎప్పుడూ ఖాళీగా ఉండదు. Share auto లో ఒకరు దిగగానే ఇంకొకరు ఎక్కినట్టు.

```bash
pip install vllm
vllm serve Qwen/Qwen2.5-7B-Instruct     # starts an OpenAI-compatible server on port 8000
```

Ollama లాగే ఇది కూడా **OpenAI-compatible format** మాట్లాడుతుంది, కాబట్టి మీ app code దాదాపు మారదు. `base_url` ని `http://your-server:8000/v1` కి పెట్టండి.

రెండిటికీ తేడా:

| | Ollama | vLLM |
|---|---|---|
| **దేనిలా?** | మీకు, ఇద్దరు స్నేహితులకి ఇంట్లో వంట | వందలమందికి వండే పెద్ద hotel వంటగది |
| **ఎక్కడ నడుస్తుంది?** | Laptops, desktops | GPU servers, మామూలుగా Kubernetes మీద |
| **ఎవరి కోసం?** | ఒక user, development, offline వాడకం | Production లో ఒకేసారి చాలామంది users |

vLLM లాంటి tools తో GPU serving Week 13 లో చాలా లోతుగా.

---

## 7. OpenRouter {#7-openrouter}

**OpenRouter** ఒక రోజువారీ చిరాకు తీరుస్తుంది. చాలా companies models ప్రయత్నించాలంటే మామూలుగా ఒక్కోదానికి విడి account, API key, bill కావాలి.

OpenRouter **వందల models కి ఒకే gateway**: ఒక account, ఒక key, ఒక bill. Swiggy లాంటిది, ఒకే app లో ఎన్నో hotels. ఇది కూడా OpenAI-compatible format ఏ, కాబట్టి model మార్చడం చాలాసార్లు పేరు మార్చడమే:

```python
from openai import OpenAI
import os

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
)

for model in ["openai/gpt-5-mini", "anthropic/claude-sonnet-5.6", "meta-llama/llama-3.3-70b-instruct"]:
    reply = client.chat.completions.create(
        model=model,   # example names; check OpenRouter's model list
        messages=[{"role": "user", "content": "Summarize what a canary deployment is in one line."}],
    )
    print(model, "→", reply.choices[0].message.content)
```

ఎక్కువగా వాడేవి:

- మీ సొంత పని మీద **models ని పక్కపక్కన పోల్చడం**.
- **Fallbacks:** ఒక provider పడిపోతే ఇంకోదానికి.
- చాలా accounts లేకుండా **ధర, performance పోల్చి ఎంచుకోవడం**.

**ఇబ్బందులు:** మధ్యలో ఇంకొకరు వస్తారు. కొంచెం latency కలవొచ్చు, మీ data ఇంకో company దాటి వెళ్తుంది, కాబట్టి వాళ్ల data policies మీకు సరిపోతాయో చూడండి. పెద్ద companies ఇదే లాభం కోసం తమ **సొంత** gateway నడుపుతాయి (Week 11 లో AI gateways).

---

## 8. Token Usage {#8-token-usage}

ముందు page లో చూసినట్టు models **tokens** చదువుతాయి, రాస్తాయి, words కాదు. English లో **ఒక token దాదాపు ¾ word**, అంటే:

```text
100 words  ≈ 130–140 tokens
1 page     ≈ 500–700 tokens
```

**ఎందుకు ముఖ్యం? దాదాపు ప్రతి LLM API tokens లెక్కనే bill వేస్తుంది.** మీరు డబ్బు ఇచ్చేది:

- **Input tokens:** మీరు పంపేదంతా: system prompt, పాత మాటలు, documents, ప్రశ్న.
- **Output tokens:** model రాసేదంతా. Input కంటే ఇవి మామూలుగా **కొన్ని రెట్లు ఖరీదు**.

ఒక ఉదాహరణ లెక్క, **ఊహించిన** ధరలతో (అసలు ధరలు model ని బట్టి, కాలాన్ని బట్టి మారతాయి):

```text
Assume: $1.00 per 1 million input tokens, $5.00 per 1 million output tokens

One request:  3,000 input tokens + 500 output tokens
  Input:  3,000 / 1,000,000 × $1.00 = $0.003
  Output:   500 / 1,000,000 × $5.00 = $0.0025
  Total ≈ $0.0055 per request

At 100,000 requests per day ≈ $550 per day ≈ $16,500 per month
```

Request కి చిన్న ఖర్చు పెద్ద స్థాయిలో పెద్దదవుతుంది. రెండు మామూలు ఉచ్చులు:

1. **అదే పెద్ద document ని ప్రతిసారీ పంపడం.** 20 pages document ని ప్రతి ప్రశ్నకీ పెడితే, అవే input tokens కి ప్రతిసారీ డబ్బు.
2. **పొడవైన మాటలు ఖరీదవుతూ పోతాయి.** Model కి **requests మధ్య జ్ఞాపకం లేదు**. "గుర్తుంచుకోవాలంటే" మీ app ప్రతిసారీ **మొత్తం history** మళ్లీ పంపాలి. అందుకే 50వ message, మొదటిదానికంటే చాలా ఖరీదు. ప్రతి రోజూ serial మొదటి episode నుంచి చెప్పాకే ఈరోజు కథ చెప్పినట్టు.

```text
Message 1:   system + Q1                                  →     300 input tokens
Message 10:  system + Q1..Q10 + A1..A9                    →   6,000 input tokens
Message 50:  system + Q1..Q50 + A1..A49                   →  30,000 input tokens
```

ప్రతి జవాబులో సరైన token లెక్కలు ఉన్న **usage** field ఉంటుంది. దాన్ని log చేయండి, డబ్బు ఎక్కడ పోతోందో తెలుస్తుంది. (Week 10 observability tools దీన్ని పెద్ద స్థాయిలో చేస్తాయి.)

**Context window** హద్దు కూడా tokens లోనే (ముందు page): input, output కలిపి model గరిష్టం లోపల ఉండాలి.

---

## 9. Streaming Responses {#9-streaming-responses}

జవాబు అందుకోవడానికి రెండు దారులు:

- **Blocking (streaming లేకుండా):** model **మొత్తం** జవాబు పూర్తి చేసేదాకా ఆగి, ఒకేసారి అందుకుంటారు. పెద్ద జవాబుకి 10–30 seconds తిరుగుతున్న చక్రం చూస్తూ కూర్చోవాలి.
- **Streaming:** జవాబు **తయారవుతుండగానే ముక్కలు ముక్కలుగా** వస్తుంది. Chat apps లో కనిపించే "typing" ఇదే.

Model నిజంగానే ఒక్కో token రాస్తుంది కాబట్టి (ముందు page) ఇది కుదురుతుంది. చివరిదాకా దాచకుండా, ఒక్కోటి రెడీ అవ్వగానే API పంపుతుంది, మామూలుగా HTTP మీద **Server-Sent Events (SSE)** తో.

```python
stream = client.chat.completions.create(
    model="gpt-5-mini",
    messages=[{"role": "user", "content": "Write a short poem about Kubernetes."}],
    stream=True,
)

for chunk in stream:
    piece = chunk.choices[0].delta.content
    if piece:
        print(piece, end="", flush=True)   # show each piece immediately
```

**ఎందుకు ముఖ్యం?**

- **చాలా fast గా అనిపిస్తుంది.** మొత్తం సమయం దాదాపు అంతే, కానీ user కి ఒక second లోపే ఏదో కనిపిస్తుంది. Hotel లో main course కి ముందు starters వచ్చినట్టు.
- **వెంటనే చదవడం మొదలుపెట్టొచ్చు**, తప్పు దారిలో వెళ్తుంటే **ఆపేయొచ్చు**, output tokens కూడా మిగులుతాయి.

తెలుసుకోవాల్సిన రెండు numbers: **time to first token (TTFT)**, మొదటి ముక్క ఎంత తొందరగా వస్తుంది, **tokens per second**, మిగతాది ఎంత వేగంగా. Production లో రెండూ గమనిస్తారు (Week 10).

---

## 10. Rate Limits {#10-rate-limits}

**Rate limits** అంటే ఒక సమయంలో ఎంత పంపొచ్చో హద్దు. మామూలుగా:

- **RPM:** నిమిషానికి requests (ఉదా. 500 RPM).
- **TPM:** నిమిషానికి tokens (ఉదా. 200,000 TPM).

ఏదైనా తగలొచ్చు. కొన్ని భారీ requests RPM కి చాలా ముందే TPM అయిపోయేలా చేస్తాయి.

**ఎందుకు ఉంటాయి?**

- **న్యాయం:** ఒక customer అందరి servers ని ముంచేయకూడదు.
- **సామర్థ్యం:** ఎంత పెద్ద data center అయినా GPUs కి హద్దు ఉంది.
- **మిమ్మల్ని కాపాడటానికి:** infinite loop లాంటి bug నిమిషాల్లో భారీ bill తేకుండా.

Limits మామూలుగా మీ **account tier** మీద. కొత్త accounts కి తక్కువ, ఎక్కువ ఖర్చుపెట్టేకొద్దీ లేదా అడిగితే పెరుగుతాయి.

హద్దు దాటితే API **HTTP 429 "Too Many Requests"** ఇస్తుంది. మంచి app వెంటనే fail అవ్వదు, server ని బాదదు. **ఆగి మళ్లీ ప్రయత్నిస్తుంది**, **exponential backoff, jitter** (కొంచెం యాదృచ్ఛికం) తో. Phone engage వస్తే వెంట వెంటనే చేయకుండా, కాసేపు ఆగి చేసినట్టు:

```python
import random, time
from openai import OpenAI, RateLimitError

client = OpenAI()

def ask_with_retry(messages, max_attempts=5):
    for attempt in range(max_attempts):
        try:
            return client.chat.completions.create(model="gpt-5-mini", messages=messages)
        except RateLimitError:
            wait = (2 ** attempt) + random.uniform(0, 1)   # ~1s, 2s, 4s, 8s... plus jitter
            print(f"Rate limited. Retrying in {wait:.1f}s")
            time.sleep(wait)
    raise RuntimeError("Still rate limited after several attempts")
```

(Official SDKs కొన్ని errors ని తామే మళ్లీ ప్రయత్నిస్తాయి. అయినా pattern తెలుసుకోండి, ఎన్నిసార్లు ప్రయత్నించాలో మీ చేతిలో ఉంచుకోండి.)

చాలామంది users ఉన్న apps కి rate limits కి ప్లాన్ చేయడం నిజమైన engineering పని:

- Requests ని **queue** లో పెట్టి, స్థిరమైన వేగంతో పంపండి.
- పెద్ద launch ముందే provider ని **ఎక్కువ limits అడగండి**.
- **Load ని కొన్ని models, providers మధ్య పంచండి**, ఉదా. gateway ద్వారా కొంత traffic ఇంకో provider కి.
- అత్యవసరం కాని పనికి **batch APIs** వాడండి (తర్వాత section).

---

## 11. API Cost Optimization {#11-api-cost-optimization}

LLM bills తొందరగా పెరుగుతాయి. నాణ్యత తగ్గకుండా ఖర్చు తగ్గించే ముఖ్యమైన మార్గాలు:

| మార్గం | డబ్బు ఎలా మిగులుతుంది? | మామూలు ప్రభావం |
|---|---|---|
| **Prompt ని తగ్గించడం** | కావాల్సిందే పంపండి, చిన్న జవాబులు అడగండి | Input, output tokens తక్కువ |
| **Prompt caching** | మళ్లీ మళ్లీ వచ్చే ఒకేలాంటి prompt మొదటి భాగానికి పెద్ద discount | Cache అయిన భాగం మీద ~90% దాకా తక్కువ |
| **సరైన size model** | సింపుల్ పనులకి చిన్న, చౌకైన models | Token కి చాలాసార్లు 10–50× చౌక |
| **Batch APIs** | అత్యవసరం కాని jobs కొన్ని గంటల్లో నడిచేలా ఇవ్వడం | మామూలుగా ~50% తక్కువ |
| **Response caching** | అవే ప్రశ్నలకి జవాబులు మీ app లోనే దాచడం | మళ్లీ వచ్చిన ప్రశ్నలకి ఖర్చు సున్నా |

**1. Prompt ని తగ్గించండి.** ఒక section మాత్రమే కావాలంటే మొత్తం 50 pages manual పెట్టకండి. ఆ భాగం మాత్రమే తెచ్చుకోండి, అదే RAG (Week 7). Output tokens అన్నిటికంటే ఖరీదు కాబట్టి చిన్నగా చెప్పమనండి: "Answer in at most 3 sentences."

**2. Prompt caching.** చాలా requests **ఒకేలాంటి** పొడవైన మొదటి భాగంతో మొదలవుతాయి: పెద్ద system prompt, tool definitions, ఒక document. Provider మొదటి request తర్వాత దాన్ని దాచుకుని, మళ్లీ వాడినప్పుడు చాలా తక్కువ తీసుకుంటుంది. లాభం కావాలంటే **మారనిది ముందు, మారేది చివర్లో** పెట్టండి:

```text
✅ Cache-friendly:  [long system prompt][reference document][user's question]
❌ Not cacheable:   [user's question][long system prompt][reference document]
```

కొన్ని providers తామే cache చేస్తాయి, కొన్నిటికి ఏది cache చేయాలో మీరు గుర్తు పెట్టాలి. Docs చూడండి.

**3. సరైన size model.** "ఈ email spam ఆ?" అని చెప్పడానికి అతి శక్తివంతమైన model అంటే, ఉత్తరాలు వేరు చేయడానికి senior architect ని పెట్టినట్టు. చిన్న model కూడా అంతే బాగా, చాలా తక్కువ ఖర్చుతో చేస్తుంది. (తర్వాత section లో ఇంకా.)

**4. Batch APIs.** ఎవరూ ఎదురుచూడని పనికి (రాత్రిపూట 100,000 support tickets ని వేరు చేయడం, product వివరణలు రాయడం) providers **batch APIs** ఇస్తాయి. చాలా requests ఒకేసారి ఇస్తారు, ఒక గడువులో (మామూలుగా 24 గంటల దాకా) అవుతాయి, ధర బాగా తక్కువ.

**5. Response caching.** చాలామంది అదే ప్రశ్న అడిగితే ("మీరు ఎన్ని గంటలకి తెరుస్తారు?"), జవాబు దాచి model ని పిలవకుండానే ఇవ్వండి.

చివరిగా: **ముందు కొలవండి, తర్వాత తగ్గించండి.** ప్రతి request token వాడకాన్ని feature లేదా team పేరుతో log చేయండి, మీ app లో ఏ భాగం నిజంగా ఎక్కువ తింటోందో తెలుస్తుంది.

---

## 12. Model Selection Strategies {#12-model-selection-strategies}

ప్రతి పనికి అతి పెద్ద, అతి ఖరీదైన model అక్కర్లేదు. **పనికి సరిపోయే model ఎంచుకోవడం** LLMs తో కట్టడంలో అతి విలువైన నైపుణ్యాల్లో ఒకటి. పక్క వీధికి scooter చాలు, lorry అక్కర్లేదు.

**సామర్థ్యం ↔ వేగం ↔ ఖర్చు** మధ్య వేరు వేరు చోట్ల ఉండే models కుటుంబాలని providers ఇస్తాయి:

| స్థాయి | దేనికి మంచిది? | పనుల ఉదాహరణలు |
|---|---|---|
| **చిన్న / fast** | సింపుల్, స్పష్టమైన, ఎక్కువసార్లు వచ్చే పనులు | Classification, data తీయడం, routing, చిన్న summaries |
| **మధ్యస్థ** | రోజువారీ app పనుల్లో చాలావరకు | Chat assistants, RAG జవాబులు, drafts, మామూలు coding |
| **పెద్ద / reasoning** | కష్టమైన, అస్పష్టమైన, చాలా steps ఉన్న సమస్యలు | క్లిష్టమైన coding, లోతైన analysis, planning, చిక్కు ఆలోచన |

**Model routing.** చాలా apps ఒకటి కాదు, **కొన్ని** models వాడతాయి:

```text
                     ┌─► simple ("reset my password")   → small, cheap model
User request ─► Router
                     └─► complex ("compare these 3 contracts") → large model
```

చౌక model ఎక్కువ traffic చూసుకుంటుంది, కష్టమైనవి మాత్రమే పెద్ద model కి. (ఇదే Router pattern, Week 8 లో మళ్లీ చూద్దాం.)

**Size కాకుండా చూడాల్సినవి:**

- **Latency:** live chat కి fast జవాబు కావాలి, రాత్రిపూట jobs కి అక్కర్లేదు.
- **Context window:** పొడవైన documents కి పెద్ద window.
- **Modalities:** images, audio, video కావాలా?
- **Data, compliance:** data ఎక్కడ process అవుతుంది, మీ network దాటొచ్చా? (దీనివల్ల cloud platform లేదా మీరే నడిపే model వైపు వెళ్లాల్సి రావొచ్చు.)
- **మీ సొంత ఫలితాలు:** వేరు వేరు models కి నిజంగా వేరు వేరు బలాలు ఉన్నాయి. General benchmarks, పేరు నమ్మకుండా **మీ నిజమైన examples మీద test చేయండి**. 50–100 నిజమైన examples చాలాసార్లు స్పష్టమైన తేడా చూపిస్తాయి. (తర్వాత page Prompt Engineering లో prompt evaluation గా చూద్దాం.)

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| దారి | దేనికి మంచిది? |
|---|---|
| **OpenAI / Anthropic / Gemini APIs** | అతి మంచి models కి అతి fast దారి |
| **Azure OpenAI / AWS Bedrock / Vertex AI** | ఉన్న cloud security, billing, compliance కావాల్సిన పెద్ద companies |
| **OpenRouter** | ఒకే account తో చాలా models ప్రయత్నించడం, మార్చడం |
| **Ollama** | మీ machine లో development, privacy, offline, నేర్చుకోవడం |
| **vLLM** | Production లో open-weight models ని చాలామందికి అందించడం |

| నైపుణ్యం | ముఖ్యమైన ఆలోచన |
|---|---|
| **Tokens** | Token కి ఇంత. History, documents ప్రతిసారీ మళ్లీ వెళ్తాయి |
| **Streaming** | మొత్తం సమయం అంతే, కానీ చాలా fast గా అనిపిస్తుంది |
| **Rate limits** | 429 errors వస్తాయనుకోండి, backoff, jitter తో మళ్లీ ప్రయత్నించండి |
| **ఖర్చు తగ్గించడం** | Prompts కోయండి, మొదటి భాగం cache చేయండి, batch, సరైన size model |
| **Model ఎంపిక** | పని బాగా చేసే అతి చిన్న model, కష్టమైనవి పెద్దదానికి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **LLM ని పిలవడం సులువు. పెద్ద స్థాయిలో నమ్మకంగా, fast గా, తక్కువ ఖర్చుతో పిలవడమే engineering నైపుణ్యం.**

తర్వాత **Prompt Engineering** లో మీరు **ఏం పంపుతారు** అనేదాని మీద దృష్టి పెడదాం: సరైన, ఒకేలాంటి, మంచి format లో, safe గా ఉండే జవాబులు వచ్చేలా prompts రాయడం.
