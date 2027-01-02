---
title: "Deploying an LLM on Kubernetes"
description: "ఒక open model ని step by step production కి తీసుకెళ్లడం: memory లెక్క, vLLM deployment, probes, access, load test, autoscaling, downtime లేని updates."
weight: 125
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ వారం ఒక్కో భాగాన్ని విడివిడిగా చూశారు: GPUs, serving engines, clusters, ఖర్చులు. ఇప్పుడు అన్నీ కలుపుదాం. ఒక open model తీసుకుని, మొదటి లెక్క నుంచి downtime లేని update దాకా, production కి తీసుకెళ్దాం.

పెద్ద piano ని flat లోకి మార్చడం ఊహించుకోండి. మోయడం చిన్న problem. ముందు తలుపు కొలుస్తారు. తర్వాత దారి plan చేస్తారు, నేల తట్టుకుంటుందో చూస్తారు, ఒకరోజు దాన్ని బయటికి ఎలా తేవాలో ఆలోచిస్తారు. కొలవడం వదిలేసినవాళ్లు piano తో మెట్ల మీద నిలబడతారు.

| Step | ప్రశ్న |
|---|---|
| 1 | Model GPU లో పడుతుందా? |
| 2 | Files అక్కడికి వేగంగా ఎలా చేరతాయి? |
| 3–4 | Deployment ఎలా ఉంటుంది, అది ఎప్పుడు ready? |
| 5 | ఎవరు వాడొచ్చు? |
| 6 | ఎంత తట్టుకోగలదు? |
| 7–8 | ఎలా పెరుగుతుంది, ఏ request ఎవరికి? |
| 9 | ఎవరినీ ఆపకుండా update ఎలా చేయాలి? |
| 10 | పాడైతే ఏం చేయాలి? |

> **మన ఉదాహరణ:** `Qwen/Qwen3-8B`, 8 billion parameters ఉన్న open model, 24 GB GPU ఒకదాని మీద, **vLLM** తో. వేరే models కి కూడా ఇవే steps. Numbers మాత్రమే మారతాయి.

GPU node, GPU Operator ఉన్న cluster కావాలి (Distributed AI Infrastructure page). GPU లేదా? అది లేకుండా practise చేసే దారి Section 3 లో ఉంది.

---

## 1. Measure First: Does It Fit? {#1-measure-first-does-it-fit}

> **ఒక్క మాటలో:** weights పట్టాలి, conversations కి కూడా చోటు మిగలాలి.

GPU memory రెండిటికి వాడతారు. **Weights** ఎప్పుడూ ఒకే size. **KV cache**, అంటే నడుస్తున్న conversations కోసం model short-term memory, ఒక్కో user తో, ఒక్కో token తో పెరుగుతుంది.

రెండూ లెక్కేయొచ్చు. Numbers Hugging Face లో model `config.json` లో ఉంటాయి:

```python
def weights_gb(billion_params: float, bits: int = 16) -> float:
    return billion_params * bits / 8

def kv_bytes_per_token(layers: int, kv_heads: int, head_dim: int, bytes_each: int = 2) -> int:
    return 2 * layers * kv_heads * head_dim * bytes_each        # 2 = one key and one value

weights = weights_gb(8.2)                                        # Qwen3-8B
per_token = kv_bytes_per_token(layers=36, kv_heads=8, head_dim=128)
usable = 24 * 0.90 - 1.0                                         # vLLM may use 90%, about 1 GB is overhead
room = usable - weights

print(f"weights {weights:.1f} GB, left for conversations {room:.1f} GB")
print(f"{per_token / 1000:.0f} KB per token -> {room * 1e9 / per_token:,.0f} tokens")
print(f"about {room * 1e9 / per_token / 3000:.0f} conversations of 3,000 tokens at the same time")
# weights 16.4 GB, left for conversations 4.2 GB
# 147 KB per token -> 28,483 tokens
# about 9 conversations of 3,000 tokens at the same time
```

పట్టింది, కానీ ఒకేసారి పొడవైన conversations తొమ్మిది మాత్రమే. ఏదైనా rent కి తీసుకోక **ముందే** ఇది తెలిసింది. ఏం చేయొచ్చు?

| దారి | ఫలితం | ధర |
|---|---|---|
| Model 4-bit version వాడటం | Weights దాదాపు 5 GB కి తగ్గుతాయి, చాలా చోటు మిగులుతుంది | కొంచెం quality. మీ సొంత examples తో test చేయండి |
| Context కి హద్దు (`--max-model-len`) | ఒక్క user అంతా నింపేయలేరు | చాలా పొడవైన documents పనిచేయవు |
| 48 GB GPU | Conversations కి దాదాపు ఆరు రెట్ల చోటు | డబ్బు |
| రెండో copy కలపడం | రెట్టింపు users | రెట్టింపు డబ్బు |

మూడో line చూడండి. రెట్టింపు memory, **ఆరు** రెట్ల చోటు ఇస్తుంది, ఎందుకంటే weights కి ఒక్కసారే చోటు పోతుంది. ఇది చాలామందిని ఆశ్చర్యపరుస్తుంది, పెద్ద GPU నే చవకైన ఎంపిక అవ్వొచ్చు.

---

## 2. Getting 16 GB to the Right Place {#2-getting-16-gb-to-the-right-place}

> **ఒక్క మాటలో:** ఒక్కసారే download చేయండి, ప్రతి start కి కాదు.

Container ప్రతి start కి model ని download చేస్తే, ప్రతి start కి నిమిషాలు పడుతుంది, internet slow అయినప్పుడల్లా fail అవుతుంది. మీ ముందున్న దారులు:

| దారి | మంచి | అంత మంచిది కాదు |
|---|---|---|
| **ప్రతి start కి download** | Setup ఏమీ లేదు | Slow, వేరేవాళ్ల మీద ఆధారం |
| **Volume (PVC)** | సింపుల్, రెండో start నుంచి వేగం | చాలా disks ఒకే node కి కలుస్తాయి |
| **Shared file system** | ప్రతి node కి అవే files కనిపిస్తాయి | ఖర్చు ఎక్కువ, వేగంగా ఉండాలి |
| **మీ సొంత object storage** (S3, GCS) | Versions మీ చేతిలో | Load చేసే step కావాలి |
| **Node సొంత disk మీద** | అన్నిటికంటే వేగం | ముందే నింపి పెట్టాలి |

మొదలుపెట్టడానికి volume చాలు:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: model-cache
  namespace: ai
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 50Gi
```

**Model version ని కూడా pin చేయండి.** Hugging Face లో owner అదే పేరు కింద files ని ఎప్పుడైనా మార్చొచ్చు. `--revision` తో commit ID ఇస్తే, రేపు కూడా సరిగ్గా అవే files వస్తాయి. Production కోసం చాలా companies model ని తమ storage లోకి copy చేసుకుంటాయి. అప్పుడు అది మాయమవ్వదని, licence ఎవరో ఒకరు చూశారని కూడా తెలుస్తుంది.

---

## 3. The Deployment {#3-the-deployment}

> **ఒక్క మాటలో:** మామూలు Deployment, AI కోసం ఐదు ప్రత్యేకతలతో.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: assistant
  namespace: ai
spec:
  replicas: 1
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: assistant
  template:
    metadata:
      labels:
        app: assistant
    spec:
      terminationGracePeriodSeconds: 90          # time to finish running answers
      tolerations:
        - key: nvidia.com/gpu
          operator: Exists
          effect: NoSchedule
      containers:
        - name: vllm
          image: vllm/vllm-openai:v0.36.0        # a fixed version, never "latest"
          args:
            - Qwen/Qwen3-8B
            - --served-model-name=assistant
            - --max-model-len=16384
            - --gpu-memory-utilization=0.90
            - --shutdown-timeout=60
          env:
            - name: VLLM_API_KEY
              valueFrom:
                secretKeyRef:
                  name: assistant-key
                  key: key
          ports:
            - name: http
              containerPort: 8000
          resources:
            requests:
              cpu: "4"
              memory: 24Gi
            limits:
              memory: 24Gi
              nvidia.com/gpu: 1
          startupProbe:
            httpGet: { path: /health, port: http }
            periodSeconds: 10
            failureThreshold: 60                 # up to 10 minutes for loading
          readinessProbe:
            httpGet: { path: /health, port: http }
            periodSeconds: 5
          livenessProbe:
            httpGet: { path: /health, port: http }
            periodSeconds: 20
            failureThreshold: 3
          lifecycle:
            preStop:
              exec:
                command: ["/bin/sleep", "5"]
          volumeMounts:
            - name: cache
              mountPath: /root/.cache/huggingface
            - name: shm
              mountPath: /dev/shm
      volumes:
        - name: cache
          persistentVolumeClaim:
            claimName: model-cache
        - name: shm
          emptyDir:
            medium: Memory
            sizeLimit: 2Gi
```

ఐదు ప్రత్యేకతలు:

1. **`nvidia.com/gpu: 1`** మొత్తం GPU ని reserve చేస్తుంది. **Toleration** Pod ని GPU nodes మీదకి రానిస్తుంది, అవి మామూలుగా మిగతా అన్నిటికీ మూసి ఉంటాయి.
2. **`/dev/shm`** అంటే shared memory. Containers కి అది మామూలుగా చాలా తక్కువ ఉంటుంది, vLLM కి ఎక్కువ కావాలి, ముఖ్యంగా చాలా GPUs ఉన్నప్పుడు.
3. **`--served-model-name=assistant`** model కి మామూలు పేరు ఇస్తుంది. మీ apps "assistant" ని అడుగుతాయి, ఒక్క app ని కూడా ముట్టుకోకుండా వెనక ఉన్న model ని మార్చొచ్చు.
4. **Startup probe** model load అవ్వడానికి సమయం ఇస్తుంది (తర్వాతి section).
5. `preStop`, `--shutdown-timeout`, పొడవైన grace period తో **ప్రశాంతంగా ఆగడం** (section 9).

Secret ని ముందు తయారుచేయండి. Git లో పెట్టకండి:

```bash
kubectl create namespace ai
kubectl create secret generic assistant-key -n ai --from-literal=key="$(openssl rand -hex 24)"
```

### Practising without a GPU {#practising-without-a-gpu}

vLLM కి CPU images కూడా ఉన్నాయి. వాటిలో ఒకటి తీసుకుని, `Qwen/Qwen3-0.6B` లాంటి చాలా చిన్న model తో, GPU line, toleration తీసేయండి. Slow గా ఉంటుంది, కానీ probes, services, updates, permissions అన్నీ అలాగే పనిచేస్తాయి. ఈ page లో 80% laptop మీదే నేర్చుకోవచ్చు. ఇప్పటి image పేర్లు vLLM documentation లో "Using Kubernetes" కింద ఉన్నాయి.

---

## 4. When Is It Really Ready? {#4-when-is-it-really-ready}

> **ఒక్క మాటలో:** load అవుతున్న model కి జబ్బు చేయలేదు. ఆ తేడా Kubernetes కి చెప్పండి.

LLMs తో కొత్తవాళ్లు ఎక్కువగా చేసే తప్పు ఇదే. Pod మొదలవుతుంది, మూడు నిమిషాలు load అవుతుంది, ఒక నిమిషం తర్వాత Kubernetes "జవాబివ్వట్లేదు, అంటే చచ్చిపోయింది" అని restart చేస్తుంది. Loading మళ్లీ మొదలు. ఎప్పటికీ పూర్తవ్వదు, log లో వింతగా ఏమీ ఉండదు.

```python
def allowed_seconds(period: int, failures: int) -> int:
    return period * failures

def loading_seconds(gb: float, gb_per_second: float, warm_up: int = 60) -> float:
    return gb / gb_per_second + warm_up

for disk, speed in (("network disk", 0.2), ("fast local disk", 2.0)):
    print(f"{disk}: {loading_seconds(16.4, speed):.0f} s to load, allowed: {allowed_seconds(10, 60)} s")
# network disk: 142 s to load, allowed: 600 s
# fast local disk: 68 s to load, allowed: 600 s
```

మీ సొంత loading సమయం కొలిచి, దానికి దాదాపు **మూడు రెట్లు** ఇవ్వండి. మొదటి start ఇంకా slow, files download అవ్వాలి కదా, busy రోజుల్లో disks కూడా slow అవుతాయి.

మూడు probes కలిసి ఇలా పనిచేస్తాయి:

| Probe | ప్రశ్న | "కాదు" అయితే |
|---|---|---|
| **startup** | మొదలవ్వడం పూర్తయిందా? | ఆగుతూ ఉండండి. మిగతా రెండూ ఆగి ఉంటాయి |
| **readiness** | ఇప్పుడు requests తీసుకోగలదా? | Traffic లేదు, కానీ restart కూడా లేదు |
| **liveness** | ఇరుక్కుపోయిందా? | Restart |

`/health` అంటే server నడుస్తోందని మాత్రమే, జవాబులు బాగున్నాయని కాదు. అందుకే ప్రతి release తర్వాత ఒక నిజమైన ప్రశ్న పంపి, జవాబు చూడండి. దీన్ని **smoke test** అంటారు, పది సెకన్లు పడుతుంది.

---

## 5. A Door With a Lock {#5-a-door-with-a-lock}

> **ఒక్క మాటలో:** cluster లోపల ఒక Service, ఒక key, ఒక network rule.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: assistant
  namespace: ai
spec:
  selector:
    app: assistant
  ports:
    - name: http
      port: 80
      targetPort: http
```

```bash
kubectl port-forward svc/assistant 8080:80 -n ai
KEY=$(kubectl get secret assistant-key -n ai -o jsonpath='{.data.key}' | base64 -d)

curl http://localhost:8080/v1/chat/completions \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"model": "assistant", "messages": [{"role": "user", "content": "Say hello in one sentence."}], "max_tokens": 200}'
```

vLLM, OpenAI API భాషే మాట్లాడుతుంది, అందుకే మీ code అలాగే పనిచేస్తుంది. Address, key, model పేరు మాత్రమే మారతాయి.

**ఈ Service ని నేరుగా internet లో ఎప్పుడూ పెట్టకండి.** తెరిచి ఉన్న model servers కోసం రోజంతా వెతికే bots ఉన్నాయి, మీ ఖర్చు మీద ఉచితంగా వాడుకుంటాయి. ఈ rule మీ gateway ని మాత్రమే దాని దగ్గరికి రానిస్తుంది:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: only-the-gateway
  namespace: ai
spec:
  podSelector:
    matchLabels:
      app: assistant
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: gateway
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: monitoring        # Prometheus needs the metrics
      ports:
        - port: 8000
```

మొదలుపెట్టడానికి అందరికీ ఒకే key చాలు. కానీ **ఎవరు** ఎంత వాడుతున్నారో అది చెప్పలేదు. అది Week 11 లోని AI gateway పని: ఒక్కో team కి సొంత key, సొంత budget, model server key మాత్రం gateway కే తెలుసు.

---

## 6. How Much Can It Take? {#6-how-much-can-it-take}

> **ఒక్క మాటలో:** users కి తెలిసేదాకా load ని మెల్లగా పెంచండి. ఆ number రాసి పెట్టుకోండి.

Users కి అనిపించేదాన్ని రెండు numbers చెప్తాయి:

- **TTFT** (time to first token): ఏదైనా కనిపించడానికి ఎంతసేపు? ఒక second లోపు అయితే వేగంగా అనిపిస్తుంది.
- **Time per token**: text ఎంత వేగంగా వస్తోంది? జనం సెకనుకి దాదాపు 5 పదాలు చదువుతారు, అందుకే సెకనుకి 20 tokens హాయిగా ఉంటుంది.

చిన్న load test ఇది. ఒకేసారి చాలా requests పంపి, మొదటి token కి, మొత్తానికి పట్టిన సమయం కొలుస్తుంది:

```python
import asyncio, httpx, os, time

URL = os.environ.get("URL", "http://localhost:8080/v1/chat/completions")
HEADERS = {"Authorization": f"Bearer {os.environ.get('KEY', 'none')}"}

async def one(client) -> tuple[float, float]:
    start, first = time.perf_counter(), None
    body = {"model": "assistant", "stream": True, "max_tokens": 200,
            "messages": [{"role": "user", "content": f"Tell me a short story about a robot. ({start})"}]}
    async with client.stream("POST", URL, json=body, headers=HEADERS) as response:
        response.raise_for_status()
        async for line in response.aiter_lines():
            if line.startswith("data: ") and first is None:
                first = time.perf_counter() - start
    return first, time.perf_counter() - start

async def level(users: int) -> None:
    async with httpx.AsyncClient(timeout=120) as client:
        results = await asyncio.gather(*(one(client) for _ in range(users)))
    firsts = sorted(r[0] for r in results)
    print(f"{users:3} users: first token {firsts[len(firsts) // 2]:.2f} s, slowest {firsts[-1]:.2f} s")

async def main():
    for users in (1, 4, 8, 16, 32):
        await level(users)

if __name__ == "__main__":
    asyncio.run(main())
```

ఒక్కో ప్రశ్నలో వేరే number ఉంది, దానికి కారణం ఉంది. ముందు చూసిన prompts మొదలుని vLLM గుర్తుపెట్టుకుంటుంది (**prefix caching**). ఎప్పుడూ అదే text పంపితే మీరు కొలిచేది cache ని, పనిని కాదు. ఫలితం నమ్మలేనంత బాగుంటుంది, నిజం కాదు కూడా.

మామూలుగా ఫలితాలు ఇలా ఉంటాయి: ఒక స్థాయి దాకా పెద్దగా ఏమీ మారదు. తర్వాత ఆగే సమయం ఒక్కసారి ఎగురుతుంది. ఆ వంపే మీ హద్దు. Busy నిమిషానికి చోటు ఉండేలా **దానిలో 70% కి plan చేయండి**. గట్టి కొలతలకి `vllm bench serve`, GuideLLM లాంటి ready-made tool వాడండి, మీ నిజమైన ప్రశ్నలంత పొడవు ఉన్నవాటితో.

---

## 7. Growing With Demand {#7-growing-with-demand}

> **ఒక్క మాటలో:** CPU ని చూడకండి. ఎన్ని requests ఆగి ఉన్నాయో చూడండి.

GPU పూర్తి బలంతో పనిచేస్తున్నప్పుడు CPU దాదాపు ఖాళీగా ఉంటుంది. అందుకే CPU మీద autoscaling ఎప్పుడూ ఏమీ చేయదు. vLLM `/metrics` దగ్గర మంచి numbers ఇస్తుంది:

| Metric | ఏం చెప్తుంది |
|---|---|
| `vllm:num_requests_running` | ఇప్పుడు ఎన్నిటికి జవాబు ఇస్తోంది |
| `vllm:num_requests_waiting` | Queue లో ఎన్ని నిలబడ్డాయి |
| `vllm:kv_cache_usage_perc` | Short-term memory ఎంత నిండింది (0 నుంచి 1) |
| `vllm:time_to_first_token_seconds` | Users కి అనిపించేది |

**KEDA** ఈ numbers ని Prometheus నుంచి అడిగి copies కలపగలదు:

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: assistant
  namespace: ai
spec:
  scaleTargetRef:
    name: assistant
  minReplicaCount: 1
  maxReplicaCount: 4                  # also the limit for your bill
  cooldownPeriod: 600
  triggers:
    - type: prometheus
      metadata:
        serverAddress: http://prometheus.monitoring:9090
        query: sum(vllm:num_requests_waiting{namespace="ai"})
        threshold: "5"
  advanced:
    horizontalPodAutoscalerConfig:
      behavior:
        scaleDown:
          stabilizationWindowSeconds: 600      # don't give up a warm GPU too quickly
```

(ఒకటి కంటే ఎక్కువ copies అయితే, section 2 లోని volume ని చాలా nodes నుంచి చదవగలగాలి, లేదా ఒక్కో copy కి సొంతది కావాలి.)

### The problem with minutes {#the-problem-with-minutes}

Web server రెండు సెకన్లలో వచ్చేస్తుంది. మీ model కి కొత్త GPU node (కొన్ని నిమిషాలు), image (చాలా GB), తర్వాత loading కావాలి. ఐదు నుంచి పది నిమిషాలు మామూలే. అప్పటికి busy సమయం అయిపోయి ఉండొచ్చు.

| సాయపడేది | ఎలా |
|---|---|
| కావాల్సినదానికంటే ఒక copy ఎక్కువ ఉంచడం | డబ్బు ఖర్చు, కానీ users కి ఏమీ తెలియదు |
| గడియారం చూసి scale చేయడం | 8:30 నుంచి ఇంకో రెండు, ఎందుకంటే అందరూ 9 కి మొదలుపెడతారు |
| Image, model ని node మీదే ఉంచడం | ఆగడంలో ఎక్కువ భాగం తప్పుతుంది |
| రెండో దారి | Queue నిండితే provider API కి పంపండి |

---

## 8. Who Gets the Next Request? {#8-who-gets-the-next-request}

> **ఒక్క మాటలో:** మామూలు Service చూడకుండా requests పంచేస్తుంది. LLMs కి ఇంకొంచెం తెలివైనది కావాలి.

మూడు copies ఉంటే, Service ఒక్కో కొత్త request ని ఏదో ఒకదానికి ఇస్తుంది. Web pages కి అది బాగానే ఉంటుంది, అన్నిటికీ దాదాపు ఒకే సమయం పడుతుంది కాబట్టి. కానీ ఒక LLM request లో 50 tokens, తర్వాతిదానిలో 15,000. ఒక copy మునిగిపోతుంటే, పక్కది పని కోసం ఎదురుచూస్తుంది.

Cache కూడా ఉంది. మీ legal team పొడవైన system prompt ఇప్పటికే copy 2 memory లో ఉంటే, తర్వాతి legal ప్రశ్న copy 2 కే వెళ్లాలి. వేరే ఎక్కడికి వెళ్లినా మొదటి నుంచి మళ్లీ చదవాలి.

దీనికోసం Kubernetes లో **Gateway API Inference Extension** ఉంది. మీ copies ని `InferencePool` గా రాస్తారు:

```yaml
apiVersion: inference.networking.k8s.io/v1
kind: InferencePool
metadata:
  name: assistant
  namespace: ai
spec:
  selector:
    matchLabels:
      app: assistant
  targetPorts:
    - number: 8000
  endpointPickerRef:
    name: assistant-epp
    port:
      number: 9002
```

**Endpoint picker** ఒక్కో copy queue, cache చూసి, ఒక్కో request కి మంచిదాన్ని ఎంచుకుంటుంది. Restaurant లో మంచి host లాంటిది: పక్క table చూపించేసి ఊరుకోరు, ఏ waiter ఖాళీగా ఉన్నారో వాళ్లకి తెలుసు. దీన్ని ఆ project Helm chart తో install చేస్తారు, మీ gateway కూడా దీన్ని support చేయాలి.

ఒకటి రెండు copies ఉంటే ఇది ఇప్పుడే అక్కర్లేదు. దాదాపు మూడు నుంచి, లేదా పొడవైన ఒకే prompts ఉంటే, test చేయడానికి విలువ ఉంది.

---

## 9. Updating Without Interrupting Anybody {#9-updating-without-interrupting-anybody}

> **ఒక్క మాటలో:** ముందు కొత్త copy, తర్వాత పాతదాన్ని మెల్లగా మూయండి. దానికి ఒక ఖాళీ GPU కావాలి.

`maxSurge: 1`, `maxUnavailable: 0` తో Kubernetes ముందు కొత్త copy మొదలుపెట్టి, అది ready అయ్యేదాకా ఆగి, తర్వాతే పాతదాన్ని ఆపుతుంది. అందుకు కొన్ని నిమిషాలు **ఇంకో GPU** ఖాళీగా ఉండాలి. లేకపోతే కొత్త Pod `Pending` లోనే ఉండి update ఆగిపోతుంది. అప్పుడు మీరు నిర్ణయించాలి: కాసేపు ఒకటి rent కి తీసుకోవడమా, లేదా `maxSurge: 0`, `maxUnavailable: 1` తో చిన్న విరామానికి ఒప్పుకోవడమా.

(Disk కి కూడా ఇదే: `ReadWriteOnce` volume ఒకేసారి రెండు nodes కి కలవదు.)

### Answers that are still running {#answers-that-are-still-running}

ఒక జవాబుకి 40 సెకన్లు పట్టొచ్చు. Pod ని ఊరికే ఆపేస్తే sentence మధ్యలో ఆగిపోతుంది. ప్రశాంతమైన దారి ఇది:

```text
 0 s   Kubernetes removes the Pod from the Service, and preStop waits 5 seconds
 5 s   SIGTERM: vLLM takes no new requests, and finishes the running ones
65 s   at the latest: --shutdown-timeout is over
90 s   terminationGracePeriodSeconds: now it would be ended by force
```

Numbers ఒకదానితో ఒకటి కలవాలి: **5 + 60, కొంచెం మిగులు, మొత్తం 90 కంటే తక్కువ**. ఇక్కడ దాగి ఉన్న గొయ్యి ఒకటి ఉంది. vLLM ని shell ద్వారా మొదలుపెడితే (`command: ["/bin/sh", "-c", "vllm serve ..."]`), SIGTERM shell కి వస్తుంది, అది ముందుకి పంపదు. అప్పుడు ఏదీ ప్రశాంతంగా పూర్తవ్వదు. మన deployment నేరుగా `args` వాడుతోంది, అందుకే signal చేరుతుంది.

### A new model is more than a new version {#a-new-model-is-more-than-a-new-version}

Engine కొత్త version అదే జవాబులు ఇవ్వాలి. **కొత్త model** వేరేలా జవాబిస్తుంది. అందుకే దాన్ని బాధ్యత తీసుకుంటున్న కొత్త colleague లా చూడండి: ముందు మీ సొంత examples తో పరీక్ష (Week 10), తర్వాత పాతదాని పక్కన కొంచెం traffic, ఆ తర్వాతే మొత్తం. పాత Deployment ని కొన్ని రోజులు `replicas: 0` తో ఉంచండి. అప్పుడు వెనక్కి వెళ్లడం ఒక్క command, పాత files లో వెతకడం కాదు.

---

## 10. When Something Goes Wrong {#10-when-something-goes-wrong}

| కనిపించేది | మామూలుగా | ఇది చేయండి |
|---|---|---|
| `Pending`, "Insufficient nvidia.com/gpu" | ఖాళీ GPU లేదు | `kubectl describe node`: ఎవరి దగ్గర ఉంది? |
| `Pending`, "untolerated taint" | Toleration లేదు | కలపండి |
| Loading మధ్యలో restarts | Startup probe మరీ strict | `failureThreshold` పెంచండి |
| మొదట్లోనే "CUDA out of memory" | GPU మీద ఇంకో program ఉంది, లేదా model మరీ పెద్దది | Node మీద `nvidia-smi`. Section 1 లెక్క చేయండి |
| "No available memory for the cache blocks" | Weights పట్టాయి, conversations కి చోటు లేదు | చిన్న `--max-model-len`, లేదా 4-bit model |
| 401 | Key తప్పు, లేదా లేదు | Secret తో పోల్చండి |
| 404 "model does not exist" | Request లో పేరు తప్పు | `curl .../v1/models` సరైనది చూపిస్తుంది |
| Exit code 137 | మామూలు memory తక్కువ (GPU memory కాదు) | `memory` పెంచండి |
| అన్నీ green, కానీ జవాబులు వింతగా | తప్పు model, లేదా తప్పు chat template | Smoke test, model card తో పోల్చండి |

### Before real users come {#before-real-users-come}

- [ ] Image version, model revision pin అయ్యాయి
- [ ] Load test అయింది, హద్దు రాసి ఉంది
- [ ] ఆగి ఉన్న requests కి, మొదటి token సమయానికి alert
- [ ] Key లేకుండా ఎవరూ server ని చేరుకోలేరు
- [ ] Load test **నడుస్తుండగా** update ప్రయత్నించారు, జవాబులు తెగలేదు
- [ ] వెనక్కి వెళ్లడం కూడా ప్రయత్నించారు
- [ ] Copies కి పై హద్దు, budget alert ఉన్నాయి

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Weights + KV cache** | Rent కి తీసుకునే ముందు రెండూ లెక్కేయండి |
| **Volume మీద model** | ఒక్కసారి download, చాలాసార్లు start |
| **Startup probe** | Load అవ్వడానికి సమయం, కొలిచినదానికి దాదాపు మూడు రెట్లు |
| **మామూలు model పేరు** | Apps మార్చకుండా model మార్చండి |
| **Key, NetworkPolicy** | తెలియనివాళ్లు మీ GPU వాడలేరు |
| **Load test** | వంపు కనిపెట్టి, 70% కి plan చేయండి |
| **ఆగి ఉన్న requests** | Scaling కి సరైన signal |
| **Endpoint picker** | ఒక్కో request ని మంచి copy కి పంపుతుంది |
| **ప్రశాంతంగా ఆగడం** | preStop, timeout, grace period కలవాలి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **LLM నడపడం అంటే పెద్ద numbers ఉన్న మామూలు Kubernetes పనే. అన్నీ పెద్దవి, slow, ఖరీదైనవి, అందుకే ముందే plan చేస్తే ఎక్కువ లాభం.**

దీంతో Week 13 లో AI infrastructure మొత్తం చూశాం: ఒక్క GPU నుంచి, serving engines, అందరూ పంచుకునే ఆరోగ్యకరమైన clusters, ఇప్పుడు production లో మీ సొంత model దాకా. తర్వాత **Week 14** లో ఈ infrastructure ని కొత్తదానికి వాడదాం: fine-tuning తో **model నే మార్చడం**.
