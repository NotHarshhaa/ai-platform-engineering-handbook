---
title: "GPU Cluster Operations & AI FinOps"
description: "Run shared GPU clusters efficiently with MIG, Kueue, Karpenter, spot checkpoints, node health checks, and FinOps practices that control AI costs."
weight: 124
toc: true
---

## The Big Picture First

You now know how GPUs work, how to serve models on them, and how to spread work across many machines. This page covers the two questions you'll hear every week when you run a real cluster:

1. **"Why is my job still waiting?"** That's cluster operations.
2. **"Why is the bill so high?"** That's **FinOps**: engineers, finance, and product teams managing cloud costs together.

They're really the same question, because an idle GPU is both a waiting job somewhere else and money burning.

A helpful analogy is an **airline**. Planes are extremely expensive, and only earn money in the air with seats filled. An airline's success depends on scheduling, sharing seats wisely, maintenance, and knowing the cost per passenger. Replace planes with GPUs, and you have this page.

---

## 1. Know What You're Using

"Utilization" can mean three different things:

| Level | Question | Example |
|---|---|---|
| **Allocated** | Has a job reserved the GPU? | 90% |
| **Busy** | Is it running anything? | 60% |
| **Productive** | Is it doing **useful** work? | 35% |

A notebook someone left open has a GPU **allocated**, but 0% busy. Always track both.

Collect these with NVIDIA's `dcgm-exporter` and Prometheus (Week 1):

| What to watch | Why |
|---|---|
| GPU utilization | Roughly, is it busy? |
| GPU memory used | Could smaller GPUs, or sharing, work? |
| Power use | High utilization with low power can mean inefficient work |
| XID errors and memory (ECC) errors | Signs of failing hardware or drivers |
| Temperature | Overheating slows GPUs down |

> **Metric names differ between exporter versions.** Older versions use names like `DCGM_FI_DEV_GPU_UTIL` (0–100). Newer ones add units, such as `DCGM_FI_DEV_GPU_UTIL_RATIO` (0–1). Look at your own `/metrics` page before writing alerts.

One warning about plain "GPU utilization": it only says that **something** was running. A GPU can show 100% while using a fraction of its ability. For LLM serving, **tokens per second per GPU** is a much better measure.

---

## 2. Sharing One GPU

Many workloads, such as small models, notebooks, and development, don't need a whole GPU.

| Method | How it works | Isolation | Good for |
|---|---|---|---|
| **MIG** | The hardware is split into separate GPUs, each with its own memory | Strong | Production, several teams |
| **Time-slicing** | Jobs take turns | None: one job can use up all the memory | Notebooks, development |
| **MPS** | Processes run at the same time on one GPU | Limited | Several small, trusted processes |

MIG is like an apartment building: separate flats, with real walls. Time-slicing is like a shared desk: cheap, but someone else can leave a mess. MIG is only available on certain data-centre GPUs.

Before splitting hardware, consider serving several models from **one** server. For example, vLLM can load one base model with many small LoRA adapters (Week 14).

---

## 3. Queues & Fair Sharing With Kueue

Kubernetes wasn't designed for batch jobs. If ten teams submit training jobs to a full cluster, whoever is first wins, and a large job can sit half-started: four of its eight GPUs reserved, **doing nothing**, while it waits for the rest.

**Kueue** adds a queue. Jobs wait until everything they need is available, and then start **all together**:

```yaml
apiVersion: kueue.x-k8s.io/v1beta2
kind: ResourceFlavor
metadata:
  name: a100
spec:
  nodeLabels:
    gpu-type: a100                  # a label you put on those nodes
---
apiVersion: kueue.x-k8s.io/v1beta2
kind: ClusterQueue
metadata:
  name: research
spec:
  namespaceSelector: {}             # every namespace may use it; restrict this in production
  resourceGroups:
  - coveredResources: ["cpu", "memory", "nvidia.com/gpu"]
    flavors:
    - name: a100
      resources:
      - name: cpu
        nominalQuota: 128
      - name: memory
        nominalQuota: 1Ti
      - name: nvidia.com/gpu
        nominalQuota: 16            # this team's share
---
apiVersion: kueue.x-k8s.io/v1beta2
kind: LocalQueue
metadata:
  name: research-queue
  namespace: research
spec:
  clusterQueue: research
```

Using it takes one label:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: finetune-support-model
  namespace: research
  labels:
    kueue.x-k8s.io/queue-name: research-queue
spec:
  parallelism: 2
  completions: 2
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: train
        image: registry.example.com/train:1.4.0
        resources:
          requests: { cpu: "8", memory: 64Gi, nvidia.com/gpu: 4 }
          limits: { memory: 64Gi, nvidia.com/gpu: 4 }
```

(The two Pods here run independently. Training **across** Pods also needs a launcher such as Kubeflow Trainer or Ray, from the previous page.)

Teams can also **borrow** unused quota from each other, and give it back when the owner needs it. That's how you get both fairness and high utilization.

**A newer way to request GPUs:** Kubernetes' **Dynamic Resource Allocation (DRA)** lets a Pod describe the device it needs, such as "a GPU with at least 40 GB," instead of only counting GPUs. It's stable in recent versions, but check that your GPU driver and tools support it.

---

## 4. Adding & Removing GPU Nodes

Keep expensive nodes only while there's work for them. **Karpenter** creates nodes when Pods are waiting, and removes them afterwards:

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: gpu-training
spec:
  template:
    spec:
      taints:
      - key: nvidia.com/gpu
        effect: NoSchedule             # keeps ordinary Pods off expensive nodes
      requirements:
      - key: karpenter.sh/capacity-type
        operator: In
        values: ["spot", "on-demand"]
      - key: karpenter.k8s.aws/instance-family
        operator: In
        values: ["g5", "g6"]
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: gpu
  limits:
    nvidia.com/gpu: 16                 # a hard ceiling, so a bug can't buy 200 GPUs
  disruption:
    consolidationPolicy: WhenEmpty
    consolidateAfter: 5m
```

Two settings protect your budget: the **taint**, so a small web service can't keep a GPU node alive, and the **limit**. Your GPU Pods then need a matching **toleration** for `nvidia.com/gpu`, which is their permission to run on a tainted node.

**Starting up is slow.** A new GPU node may need several minutes: start the machine, download a large image, load the model. To speed this up:

- Keep images small, or store them on the nodes in advance.
- Keep model files on fast storage near the GPUs, not inside the image.
- Keep one spare warm server for live traffic.

---

## 5. Spot GPUs & Checkpoints

Spot machines are much cheaper, but can disappear with little warning. For training, the answer is to save **checkpoints**.

Is it worth it? Let's calculate (the prices are examples):

```python
def spot_cost(hours, price, interruptions, checkpoint_every_h, restart_h):
    lost = interruptions * (checkpoint_every_h / 2 + restart_h)   # on average, half an interval is lost
    total_hours = hours + lost
    return round(total_hours, 2), round(total_hours * price, 2)

print("on-demand:", 10 * 4.00)                                   # on-demand: 40.0
print("spot:     ", spot_cost(10, 1.60, interruptions=3, checkpoint_every_h=0.5, restart_h=0.2))
# spot:      (11.35, 18.16)
```

A little slower, and less than half the price. Without checkpoints, each interruption could mean starting again from zero.

Rules for spot: save to storage **outside** the machine, **test** that resuming really works, allow several machine types, and never use it for the only copy of a live service.

---

## 6. Keeping the Cluster Healthy

In a big training job, **one** faulty GPU can stop all the others. So hardware problems are normal events to plan for, not surprises.

| Sign | Likely meaning | Action |
|---|---|---|
| XID errors in the logs | A driver, hardware, or application fault. Look up the number | Stop sending work to the node, and check |
| Rising ECC memory errors | Failing memory | Drain the node, and replace it |
| One worker much slower | Overheating, or a bad cable or network | Compare it with the others |
| Pod can't see the GPU | Driver or device plugin problem | Check the GPU Operator's Pods |

```bash
kubectl cordon gpu-node-7                                              # no new work here
kubectl drain gpu-node-7 --ignore-daemonsets --delete-emptydir-data    # move the running work away
```

`--delete-emptydir-data` deletes temporary data in those Pods. Make sure checkpoints are saved elsewhere first.

**Upgrades.** Drivers, CUDA, and frameworks must match. Upgrade **one node**, run a short test job, and then continue in small groups. Never upgrade the whole cluster at once.

**A quick health test** before long jobs, such as a short GPU-to-GPU communication test, is far cheaper than finding a bad node six hours into training.

---

## 7. FinOps: Understanding the Bill

FinOps runs in a loop: **see** the costs, **improve** them, and **keep** them under control.

### Tag everything

A cost nobody owns never goes down. Require `team`, `project`, and `environment` on everything, and block resources without them (policy as code, Week 4).

| Approach | Meaning |
|---|---|
| **Showback** | Each team sees its costs |
| **Chargeback** | Each team pays from its own budget |

Start with showback. Simply seeing the number often changes behavior. In Kubernetes, **OpenCost** divides the bill by namespace and label. LLM API costs come from your AI gateway (Week 11).

### Unit costs

"We spent $40,000" doesn't say whether that's good. "**$0.03 per solved ticket**" does. If total cost doubles because customers tripled, that's excellent news.

The unit cost for self-hosted models depends strongly on how busy the GPU is:

```python
def cost_per_million_tokens(gpu_per_hour, tokens_per_second, busy):
    tokens_per_hour = tokens_per_second * 3600 * busy
    return round(gpu_per_hour / tokens_per_hour * 1_000_000, 2)

for busy in (1.0, 0.6, 0.1):
    print(f"{busy:.0%} busy: ${cost_per_million_tokens(2.50, 1500, busy)}")
# 100% busy: $0.46
# 60% busy: $0.77
# 10% busy: $4.63
```

The same GPU and the same model, at **ten times** the price. That's the honest answer to "is self-hosting cheaper?": only if you keep it busy. Add the engineers' time too.

---

## 8. Where the Savings Are

Work from the top. The first rows are easy and safe:

| Action | Effort | Typical effect |
|---|---|---|
| Turn off idle notebooks and test clusters | Low | Often the quickest win |
| Delete unused disks, old checkpoints, and old images | Low | Grows every month if ignored |
| Choose the right GPU size | Medium | Many jobs are on GPUs that are too big |
| Better batching, quantization | Medium | More requests per GPU |
| Spot for training and batch jobs | Medium | Large |
| Prompt caching and routing (Weeks 6 and 11) | Medium | Large for LLM APIs |
| Commitments for steady use | Low, but long-term | Large: do this **last** |

Why are commitments last? Because if you commit first and optimize later, you've signed up to pay for waste for years.

**Controls that stop costs returning:**

- Budget alerts at 50%, 80%, and 100%, sent to the **team**, not only to finance
- An alert for unusual **daily** spending, because a monthly one is too late
- Automatic shutdown for development GPUs at night
- A limit on the number of GPU nodes
- Cost per request shown next to speed and quality on each team's dashboard

---

## 9. A Weekly Routine

Thirty minutes, with the same questions each time:

1. Which GPUs were **allocated but idle**? Who owns them?
2. How long did jobs **wait**? Are the quotas fair?
3. Which nodes had **errors**?
4. What changed most in **cost**, and do we know why?
5. What's the cost **per unit** (request, ticket, training run), and which way is it moving?
6. Which **one** improvement will we make this week?

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Utilization** | Allocated, busy, and productive are three different things |
| **MIG, time-slicing, MPS** | Walls, taking turns, or sharing the room |
| **Kueue** | Fair queues, with jobs that start all together |
| **Karpenter** | Nodes appear when needed, up to a hard limit |
| **Spot and checkpoints** | Less than half the price, if you can resume |
| **Node health** | Drain the bad node before it ruins a big job |
| **Unit cost** | Cost per useful result, not just the total |
| **Order of savings** | Remove waste, then optimize, then commit |

The key idea: **the most expensive GPU is the one doing nothing.** Good operations and good cost control are the same habit.

That completes Week 13's picture of AI infrastructure: from a single GPU, to serving engines, to whole clusters that are shared, healthy, and affordable. Next, in **Week 14**, we'll use this infrastructure for something new: **changing the model itself**, through fine-tuning.
