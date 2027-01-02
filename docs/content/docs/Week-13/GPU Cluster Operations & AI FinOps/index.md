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

### Turning percentages into money

Percentages sound harmless, so translate them. Say you have 32 GPUs at $2.50 an hour:

```python
gpus, price, hours = 32, 2.50, 730
bill = gpus * price * hours
for name, share in [("allocated", 0.90), ("busy", 0.60), ("productive", 0.35)]:
    print(f"{name:10} {share:.0%}   ${bill * share:,.0f} of ${bill:,.0f} a month")
# allocated  90%   $52,560 of $58,400 a month
# busy       60%   $35,040 of $58,400 a month
# productive 35%   $20,440 of $58,400 a month
```

So $38,000 a month buys nothing useful. Each gap has a **different** cause, and a different fix:

| Gap | Typical cause | Fix |
|---|---|---|
| Not allocated (10%) | Not enough work, or jobs that don't fit the free space | Fewer nodes, or better packing |
| Allocated, not busy (30 points) | Forgotten notebooks, jobs waiting for data | Automatic shutdown, faster data loading |
| Busy, not productive (25 points) | Tiny batches, repeated failed runs | Batching, checkpoints |

Don't aim for 100%. A cluster that's completely full has a long queue, and no room for an urgent job. Somewhere around 70 to 85% allocated is comfortable for many teams.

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

### Choosing, for three real cases

**Eight data scientists, each with a notebook.** They type, think, and run something heavy for two minutes an hour. Eight whole GPUs would sleep all day. **Time-slicing** on two GPUs is fine here: if somebody fills the memory, a colleague gets an error and they sort it out over coffee.

**Three small models in production for different customers.** One must never disturb another. That needs walls: **MIG**, with a fixed slice each. If one model goes crazy, the other two don't notice.

**Twenty versions of the same model, fine-tuned for twenty customers.** Don't share the hardware at all. Share the **model**: load the base once, and add twenty small LoRA adapters. Twenty copies of a 16 GB model would need 320 GB. One base with adapters fits on a single card.

The question behind all three is: **what happens when one of them misbehaves?** If the answer is "a short chat in the office", share freely. If it's "a customer calls", you need walls.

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

### Why half-started jobs are so harmful

Picture a cluster with 8 free GPUs and two jobs that need 8 each:

```text
Without a queue                          With Kueue
job A gets 4 GPUs, waits for 4 more      job A gets all 8 and runs
job B gets 4 GPUs, waits for 4 more      job B waits, holding nothing
→ both wait forever, 8 GPUs idle         → A finishes, then B runs
```

The left side is called a **deadlock**. Two people each hold one chopstick and wait politely for the other. The cluster looks 100% allocated on the dashboard, and nothing happens all weekend.

### "Why is my job still waiting?"

You'll be asked this every week, so learn to answer it in one minute:

```bash
kubectl get workloads -n research                       # is it admitted, or still waiting?
kubectl describe workload <name> -n research            # the reason is in the conditions
kubectl get clusterqueue research -o yaml               # how much of the quota is used?
```

The usual reasons are: the team has used up its share, the job asks for more than the quota could **ever** give (17 GPUs out of 16 will wait forever), or the label with the queue name is missing, so that Kueue doesn't know about the job at all.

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

### How often should you save?

Saving takes time too, so there's a balance. Say writing a checkpoint stops the training for 1 minute, and a spot machine disappears about once every 5 hours:

```python
def wasted_minutes_per_hour(every_min: float, save_min: float = 1.0, hours_between_losses: float = 5.0) -> float:
    saving = 60 / every_min * save_min
    repeating = (every_min / 2) / hours_between_losses
    return round(saving + repeating, 1)

for every in (5, 25, 60, 240):
    print(f"every {every:3} min: {wasted_minutes_per_hour(every)} minutes wasted per hour")
# every   5 min: 12.5 minutes wasted per hour
# every  25 min: 4.9 minutes wasted per hour
# every  60 min: 7.0 minutes wasted per hour
# every 240 min: 24.2 minutes wasted per hour
```

Too often, and you do nothing but save. Too rarely, and you repeat hours of work. The best point here is around every 25 minutes. Put in your own numbers.

### What belongs in a checkpoint?

More than the model's weights. To continue as if nothing had happened, you also need the optimizer's state, the learning rate schedule, the step number, and the position in the data. If one is missing, the training "resumes", but the loss jumps up, and nobody knows why.

And test it on a normal Tuesday: kill the job on purpose, restart it, and compare the loss curves. A checkpoint that you've never restored is like a fire extinguisher that nobody has ever checked.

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

### A morning with a slow job

A training run on 8 machines is suddenly 40% slower. Nothing has crashed. Here's how to find the reason:

1. **Is every machine slower, or just one?** In this type of training, all workers wait for the slowest. So compare the step time **per worker**. Seven take 0.8 s, and one takes 1.3 s. Found it.
2. **What's different about that one?** `nvidia-smi` on gpu-node-7 shows 88 °C and a reduced clock speed. The other nodes are at 65 °C.
3. **Act:** save a checkpoint, `cordon` the node, and restart the job on a healthy one.
4. **Then repair:** a broken fan. Before the node comes back, it has to pass a short test.

One broken fan for a few dollars slowed down 64 GPUs. At $2.50 an hour, that's about $64 wasted in **every hour** nobody looks. That's why an alert on "one worker is much slower than the others" pays for itself on the first day.

Keep a small list for each node: date, problem, and what was done. Some machines simply have bad luck, and the third entry within a month tells you to send it back to the vendor.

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

### From a big number to a useful one

The monthly bill says $40,000, up from $32,000. Is that bad? Let's look at it properly:

| | Last month | This month |
|---|---|---|
| Total cost | $32,000 | $40,000 |
| Solved tickets | 800,000 | 1,330,000 |
| **Cost per solved ticket** | **$0.040** | **$0.030** |

The bill went up by 25%, and the team got 25% **cheaper** per ticket. Without the last line, somebody would have been asked to explain the "cost problem".

How do you choose a good unit? It should be something the **business** already counts: a solved ticket, a processed document, an active user. "Tokens" is a fine unit for engineers, but no customer has ever paid for a token they didn't need. And count only **successful** results. If you count all attempts, a bot that needs five tries per ticket looks wonderfully cheap.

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
