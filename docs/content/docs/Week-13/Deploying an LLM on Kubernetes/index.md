---
title: "Deploying an LLM on Kubernetes"
description: "Take an open model to production step by step: memory sizing, vLLM deployment, probes, access, load tests, autoscaling, and updates without downtime."
weight: 125
toc: true
---

## The Big Picture First

This week you've met the parts one by one: GPUs, serving engines, clusters, and costs. Now you put them together. We take one open model and bring it to production, from the first calculation to an update without downtime.

Think of moving a grand piano into a flat. Carrying it is the smaller problem. First you measure the door. Then you plan the route, you make sure the floor holds, and you think about how it gets out again one day. People who skip the measuring stand on the stairs with a piano.

| Step | Question |
|---|---|
| 1 | Does the model fit on the GPU? |
| 2 | How do the files get there quickly? |
| 3–4 | What does the deployment look like, and when is it ready? |
| 5 | Who may use it? |
| 6 | How much can it take? |
| 7–8 | How does it grow, and who gets which request? |
| 9 | How do we update it without interrupting anybody? |
| 10 | What do we do when it breaks? |

> **Our example:** `Qwen/Qwen3-8B`, an open model with 8 billion parameters, on one GPU with 24 GB, served with **vLLM**. The same steps work for other models. Only the numbers change.

You need a cluster with a GPU node and the GPU Operator (from the Distributed AI Infrastructure page). No GPU? Section 3 shows a way to practise without one.

---

## 1. Measure First: Does It Fit?

> **In short:** the weights must fit, and there has to be room left for the conversations.

GPU memory is used for two things. The **weights** are always the same size. The **KV cache**, the model's short-term memory for running conversations, grows with each user and each token.

You can calculate both. The numbers are in the model's `config.json` on Hugging Face:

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

It fits, but only about nine longer conversations at once. Now you know this **before** you've rented anything. What could you do about it?

| Option | Effect | Price |
|---|---|---|
| Use a 4-bit version of the model | Weights shrink to about 5 GB, so there's far more room | A little quality. Test it with your own examples |
| Limit the context (`--max-model-len`) | One user can't fill everything | Very long documents don't work |
| A GPU with 48 GB | About six times as much room for conversations | Money |
| Add a second copy | Twice as many users | Twice the money |

Look at the third line. Twice the memory gives you **six** times the room, because the weights have to be paid for only once. This surprises many people, and it can make a larger GPU the cheaper choice.

---

## 2. Getting 16 GB to the Right Place

> **In short:** download once, and not at every start.

If the container downloads the model at each start, every start takes minutes, and it fails whenever the internet is slow. These are your choices:

| Way | Good | Not so good |
|---|---|---|
| **Download at every start** | Nothing to set up | Slow, and depends on others |
| **Volume (PVC)** | Simple, fast from the second start on | Many disks can be attached to only one node |
| **Shared file system** | Every node sees the same files | Costs more, and must be fast |
| **Your own object storage** (S3, GCS) | You control the versions | Needs a loading step |
| **On the node's own disk** | The fastest | You have to fill it beforehand |

For the beginning, a volume is fine:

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

**Pin the version of the model, too.** On Hugging Face, the owner can change the files under the same name at any time. With `--revision` and a commit ID, you get exactly the same files tomorrow. For production, many companies copy the model into their own storage. Then they also know that it can't disappear, and that someone has checked its licence.

---

## 3. The Deployment

> **In short:** an ordinary Deployment, with five special features for AI.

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

The five special features:

1. **`nvidia.com/gpu: 1`** reserves a whole GPU. The **toleration** lets the Pod onto GPU nodes, which are usually closed to everything else.
2. **`/dev/shm`** is shared memory. Containers get very little of it by default, and vLLM needs more, especially with several GPUs.
3. **`--served-model-name=assistant`** gives the model a neutral name. Your apps ask for "assistant", and you can change the model behind it without touching a single app.
4. **The startup probe** gives the model time to load (next section).
5. **Ending calmly** with `preStop`, `--shutdown-timeout`, and a longer grace period (section 9).

Create the secret first. Don't put it in Git:

```bash
kubectl create namespace ai
kubectl create secret generic assistant-key -n ai --from-literal=key="$(openssl rand -hex 24)"
```

### Practising without a GPU

vLLM also has CPU images. Take one of them with a very small model, such as `Qwen/Qwen3-0.6B`, and remove the GPU line and the toleration. It's slow, but probes, services, updates, and permissions work in the same way. You can learn 80% of this page on a laptop. The current image names are in vLLM's documentation under "Using Kubernetes".

---

## 4. When Is It Really Ready?

> **In short:** a model that's loading isn't ill. Tell Kubernetes the difference.

This is the most common beginner's mistake with LLMs. The Pod starts, loads for three minutes, and after one minute Kubernetes decides: "It doesn't answer, so it's dead", and restarts it. The loading begins again. It never finishes, and the log says nothing unusual.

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

Measure your own loading time, and allow about **three times** as much. The first start is slower, since the files have to be downloaded, and disks are slow on busy days.

Here's how the three probes work together:

| Probe | Question | If "no" |
|---|---|---|
| **startup** | Has it finished starting? | Keep waiting. The other two are paused |
| **readiness** | Can it take requests now? | No traffic, but no restart |
| **liveness** | Is it stuck? | Restart |

`/health` says only that the server is running, and not that the answers are good. So after each release, send one real question, and check the answer. That's a **smoke test**, and it takes ten seconds.

---

## 5. A Door With a Lock

> **In short:** a Service inside the cluster, a key, and a network rule.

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

vLLM speaks the same language as the OpenAI API, so your existing code works. Only the address, the key, and the model name change.

**Never put this Service directly on the internet.** There are bots that look for open model servers all day, and use them for free, on your electricity bill. This rule allows only your gateway to reach it:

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

One key for everybody is enough to begin with. But it can't tell you **who** is using how much. That's the job of the AI gateway from Week 11: each team gets its own key and its own budget, and only the gateway knows the key of the model server.

---

## 6. How Much Can It Take?

> **In short:** increase the load step by step, until users would notice. Write that number down.

Two numbers describe what users feel:

- **TTFT** (time to first token): how long until something appears? Under a second feels quick.
- **Time per token**: how fast does the text flow? People read about 5 words a second, so 20 tokens a second is comfortable.

Here's a small load test. It sends several requests at the same time, and measures the first token and the total:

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

Each question contains a different number, and there's a reason. vLLM remembers the beginning of prompts it has seen before (**prefix caching**). If you always send the same text, you measure the cache, and not the work. Your result would be too good to be true, and it wouldn't be.

Typical results look like this: up to a certain point, hardly anything changes. Then the waiting time jumps up. That bend is your limit. **Plan for about 70% of it**, so that there's room for a busy minute. For serious measurements, use a ready-made tool such as `vllm bench serve` or GuideLLM, with questions as long as your real ones.

---

## 7. Growing With Demand

> **In short:** don't look at the CPU. Look at how many requests are waiting.

While the GPU is working flat out, the CPU is nearly bored. So autoscaling on CPU never does anything. vLLM reports better numbers at `/metrics`:

| Metric | Tells you |
|---|---|
| `vllm:num_requests_running` | How many are being answered now |
| `vllm:num_requests_waiting` | How many are standing in the queue |
| `vllm:kv_cache_usage_perc` | How full the short-term memory is (0 to 1) |
| `vllm:time_to_first_token_seconds` | What users feel |

**KEDA** can ask Prometheus for these numbers, and add copies:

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

(With more than one copy, the volume from section 2 must be readable from several nodes, or each copy needs its own.)

### The problem with minutes

A web server is there in two seconds. Your model needs a new GPU node (a few minutes), the image (several GB), and then the loading. Five to ten minutes are normal. By then, the busy moment may be over.

| What helps | How |
|---|---|
| Keep one copy more than you need | Costs money, but users don't notice anything |
| Scale by the clock | Two more copies from 8:30, because everybody starts at 9 |
| Keep image and model on the node | Saves most of the waiting |
| A second way | If the queue is full, send it to a provider's API |

---

## 8. Who Gets the Next Request?

> **In short:** a normal Service shares requests out blindly. LLMs deserve something smarter.

With three copies, a Service gives each new request to any one of them. For web pages, that's fine, because all of them take about the same time. But one LLM request has 50 tokens, and the next has 15,000. One copy is drowning while its neighbour is waiting for work.

There's also the cache. If copy 2 already has the long system prompt of your legal team in its memory, the next legal question should go to copy 2. Anywhere else, it has to be read again from the beginning.

For this, Kubernetes has the **Gateway API Inference Extension**. You describe your copies as an `InferencePool`:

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

The **endpoint picker** looks at each copy's queue and cache, and chooses the best one for every request. It's like a good host in a restaurant who doesn't just point at the next table, but knows which waiter has time. You install it with the project's Helm chart, and your gateway has to support it.

With one or two copies, you don't need this yet. From about three, or with long shared prompts, it's worth a test.

---

## 9. Updating Without Interrupting Anybody

> **In short:** a new copy first, then close the old one gently. And you need a free GPU for it.

With `maxSurge: 1` and `maxUnavailable: 0`, Kubernetes first starts a new copy, waits until it's ready, and only then stops the old one. For that, **one more GPU** has to be free for a few minutes. If there isn't one, the new Pod stays `Pending` and the update hangs. Then you have to decide: rent one for a short time, or accept a short break with `maxSurge: 0` and `maxUnavailable: 1`.

(The same is true for the disk: a `ReadWriteOnce` volume can't be attached to two nodes at once.)

### Answers that are still running

An answer can take 40 seconds. If the Pod is simply switched off, the sentence stops in the middle. This is the calm way:

```text
 0 s   Kubernetes removes the Pod from the Service, and preStop waits 5 seconds
 5 s   SIGTERM: vLLM takes no new requests, and finishes the running ones
65 s   at the latest: --shutdown-timeout is over
90 s   terminationGracePeriodSeconds: now it would be ended by force
```

The numbers have to fit together: **5 + 60, plus a reserve, is less than 90**. And there's a hidden trap. If you start vLLM through a shell (`command: ["/bin/sh", "-c", "vllm serve ..."]`), the shell receives the SIGTERM and doesn't pass it on. Then nothing finishes calmly. Our deployment uses `args` directly, so the signal arrives.

### A new model is more than a new version

Another engine version should give the same answers. A **new model** answers differently. So treat it like a new colleague taking over: first the exam with your own examples (Week 10), then a small share of the traffic beside the old one, and only then everything. Keep the old Deployment for some days with `replicas: 0`. Then the way back is one command, and not a search through old files.

---

## 10. When Something Goes Wrong

| You see | Usually | Do this |
|---|---|---|
| `Pending`, "Insufficient nvidia.com/gpu" | No free GPU | `kubectl describe node`: who has it? |
| `Pending`, "untolerated taint" | The toleration is missing | Add it |
| Restarts during loading | The startup probe is too strict | Increase `failureThreshold` |
| "CUDA out of memory" at the start | Another program is on the GPU, or the model is too large | `nvidia-smi` on the node. Do the sum from section 1 |
| "No available memory for the cache blocks" | Weights fit, but there's no room for conversations | Smaller `--max-model-len`, or a 4-bit model |
| 401 | Wrong or missing key | Compare it with the secret |
| 404 "model does not exist" | Wrong name in the request | `curl .../v1/models` shows the right one |
| Exit code 137 | Too little normal memory (not GPU memory) | Raise `memory` |
| Everything is green, but the answers are strange | Wrong model, or wrong chat template | Smoke test, and compare with the model card |

### Before real users come

- [ ] Image version and model revision are fixed
- [ ] The load test is done, and the limit is written down
- [ ] An alert for waiting requests and for the time to the first token
- [ ] Nobody can reach the server without a key
- [ ] An update was tried **while** a load test was running, with no broken answers
- [ ] The way back was tried, too
- [ ] There's an upper limit for copies, and a budget alert

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Weights + KV cache** | Calculate both before renting |
| **Model on a volume** | Download once, start many times |
| **Startup probe** | Time to load, about three times what you measured |
| **Neutral model name** | Change the model without changing the apps |
| **Key and NetworkPolicy** | Strangers don't use your GPU |
| **Load test** | Find the bend, and plan for 70% |
| **Waiting requests** | The right signal for scaling |
| **Endpoint picker** | Sends each request to the best copy |
| **Calm shutdown** | preStop, timeout, and grace period fit together |

The key idea: **running an LLM is ordinary Kubernetes work with larger numbers. Everything is bigger, slower, and more expensive, so planning pays off more.**

That completes Week 13's picture of AI infrastructure: from a single GPU, to serving engines, to whole clusters that are shared, healthy, and affordable, and now to a model of your own in production. Next, in **Week 14**, we'll use this infrastructure for something new: **changing the model itself**, through fine-tuning.
