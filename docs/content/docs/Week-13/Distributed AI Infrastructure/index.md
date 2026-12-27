---
title: "Distributed AI Infrastructure"
description: "Scale model training and serving across multi-node GPU clusters with Ray, Ray Serve, Ray Train, and distributed scheduling."
weight: 123
toc: true
---

## The Big Picture First

So far this week, we've mostly assumed one GPU, or a handful of GPUs on one machine. But the biggest AI workloads, such as training a huge model or serving a massive volume of live traffic, routinely need **dozens, hundreds, or even thousands of machines**, each with its own GPUs, all working together as one system.

That brings a new set of engineering challenges:

- How do you write code that runs across many machines at once?
- How do you manage all that hardware reliably?
- How do you make the system scale up when demand rises, and back down when it falls, without someone adjusting it by hand?

This page covers the tools and ideas built to solve exactly these problems. They fall into two broad groups:

- **Ray and its libraries** (sections 1–3): a Python-friendly way to spread work across many machines.
- **Kubernetes and its AI tools** (sections 6–10): the industry-standard way to run and manage software across a cluster, extended for GPUs and AI.

In between, sections 4–5 explain the core ideas of distributed inference and training. The page ends with autoscaling and monitoring.

---

## 1. Ray Fundamentals

> **In short:** Ray lets you run normal Python functions on many machines by adding one line above them.

**Ray** is a distributed computing framework. The key thing to understand is the problem it solves. Writing code that correctly splits work across many machines is normally hard, specialized programming that needs real distributed-systems expertise. Ray's promise is that you can write **mostly ordinary Python code**, and Ray handles the hard work of running it across a whole cluster.

On the surface, it's refreshingly simple. You take a regular Python function and add a small marker above it, called a **decorator**:

```python
import ray

ray.init()

@ray.remote
def count_words(doc):
    return len(doc.split())      # imagine something much slower here

documents = ["first document text", "second document", "a third one"]

# Start one task per document. Ray runs them in parallel across the cluster.
futures = [count_words.remote(d) for d in documents]
print(ray.get(futures))          # [3, 2, 3]
```

A **future** is a promise of a result that isn't ready yet, and `ray.get` waits for it. The `@ray.remote` decorator tells Ray "this function can run anywhere in the cluster." Ray then takes care of the hard parts: deciding which machine runs each piece of work, sending the work there, and collecting the results. The same code can run on your laptop or on a cluster of hundreds of machines, without being rewritten.

Ray isn't only for AI. It's a general-purpose distributed Python framework. But it's especially popular in AI, because most AI code is already written in Python, and AI workloads benefit enormously from being spread across many machines. **Ray Serve** and **Ray Train**, covered next, are Ray's own libraries built for AI-specific work.

---

## 2. Ray Serve

> **In short:** Ray Serve runs models in production and can chain several models together.

**Ray Serve** is Ray's library for serving AI models in production. It takes Ray's general distributed computing ability and packages it for the serving challenges from the previous page.

Its main strength is **flexibility combined with built-in distributed scaling**. Because it's built on Ray, it can naturally spread a serving workload across many machines. It also supports more sophisticated serving patterns, such as:

- Chaining **several models together into one pipeline**. For example: a speech-to-text model, then a language model, then a text-to-speech model.
- Running custom serving logic made of **several cooperating components**, such as a router that sends each request to a small or large model depending on how hard it looks.

Single-purpose serving engines like vLLM or TensorRT-LLM (previous page) aren't designed for these patterns on their own.

In practice, Ray Serve is often used **together with** those engines, not instead of them. For example, Ray Serve handles the overall pipeline, routing, and scaling across machines, while vLLM does the actual token generation as efficiently as possible underneath. That way, the team gets vLLM's speed plus Ray Serve's flexible orchestration.

---

## 3. Ray Train

> **In short:** Ray Train spreads one training job across many GPUs and recovers when a machine fails.

**Ray Train** is Ray's library for **distributed training**. It helps a team train a model across many machines and GPUs, instead of being limited to one.

Training a large language model on a single GPU would take an impractically long time, potentially years for the biggest models, if it were possible at all. Distributed training splits the work across many GPUs, often on many separate machines, all working in close coordination. The same total work then gets done in a far more practical amount of time.

Ray Train handles much of the complexity involved:

- **Splitting the training data** across all the workers.
- **Combining results.** It regularly combines the workers' partial results, using fast GPU-to-GPU communication such as NCCL (from the GPU Computing Fundamentals page).
- **Handling failures.** If a worker machine crashes partway through a long training run, it can recover, usually by resuming from the most recent saved checkpoint, rather than restarting the whole job from scratch.

That failure handling matters enormously. Large training runs can last days or weeks across hundreds or thousands of machines. At that scale, it's almost certain that **at least one machine will fail** at some point. Without automatic recovery, every failure would waste huge amounts of time and money.

---

## 4. Distributed Inference

> **In short:** You need several GPUs for one of two reasons: too many users, or a model that's too big.

**Distributed inference** means running an already-trained model across **multiple GPUs or machines** to generate responses, instead of relying on a single GPU.

There are two quite different reasons you might need it:

- **Too many users (scale).** Serving a very large number of simultaneous users needs more total capacity than one GPU can provide. The solution is to run **multiple copies** of the model on different GPUs and spread requests across them, using a load balancer. Each copy can handle its requests on its own.
- **Too big a model (size).** Some models are too large to fit in one GPU's memory at all. Recall from the GPU Computing Fundamentals page that a 70-billion-parameter model needs about 140 GB at 16-bit precision. On GPUs with less memory than that, the model itself must be **split across several GPUs** just to run, however few users there are.

The second case brings extra complexity. When one model is split across GPUs, those GPUs must communicate **constantly**, for every single token generated, because different parts of the same calculation live on different GPUs. So how fast the GPUs can talk to each other (via NCCL and fast links such as NVLink) becomes a critical factor in how fast the model responds. That's why a split model works best on GPUs within the same machine, connected by very fast links.

---

## 5. Distributed Training

> **In short:** Either copy the model and split the data, or split the model itself. Big projects do both.

The Ray Train section introduced distributed training. Here's the broader idea, since it's what makes training today's largest models possible.

There are two main approaches:

- **Data parallelism.** Each GPU holds a **complete copy** of the model, and trains on its own different slice of the training data. After each training step, the GPUs **synchronize**: they average what they've learned, so all copies stay identical. This is like several students each studying different chapters of a textbook, then meeting to share notes so everyone knows everything.
- **Model parallelism.** The **model itself is split** across GPUs, as in distributed inference above. This is needed when the model is too large to fit on one GPU. There are a few variations, depending on whether the model is split layer by layer or within each layer.

Large real-world training setups usually **combine** both approaches.

The core challenge is the same whichever approach you use: **communication**. Every time GPUs synchronize, that communication takes time. If it isn't managed well, a team can hit a frustrating situation: they add many more GPUs to a training job, but it barely speeds up, because the extra GPUs spend most of their time **waiting** for data from each other. Doubling the GPUs rarely halves the training time. How close you get depends largely on how efficient the communication is.

---

## 6. Kubernetes for AI

> **In short:** Kubernetes already handles restarts, networking, and rollouts, so AI tools run on top of it.

**Kubernetes** is the widely used, general-purpose system for running containerized applications across a cluster of machines. You met it in Week 1 (Kubernetes Production Concepts), as the standard way to run containers reliably at scale. **Kubernetes for AI** means using that same tool to run AI workloads.

Why use Kubernetes instead of just Ray on its own? Because they **work well together**; they aren't competing alternatives. Kubernetes already provides a lot of mature infrastructure management:

- Scheduling work across many machines.
- Restarting things automatically when they fail.
- Managing networking and storage.
- Rolling out new versions safely.

AI workloads need all of this just as much as any other software. So instead of rebuilding it from scratch for AI, organizations run their AI tools (Ray, vLLM, and so on) **on top of** Kubernetes, and get all of this for free. There's even a dedicated tool, KubeRay, for running Ray clusters on Kubernetes.

The catch is that Kubernetes was originally designed for general software, **without GPUs in mind**. That's why the next few sections exist: they cover the tools that teach Kubernetes how to handle GPUs and AI workloads properly.

---

## 7. GPU Scheduling in Kubernetes

> **In short:** A device plugin tells Kubernetes which machines have GPUs. Then a Pod can ask for one.

GPU scheduling was introduced in the GPU Computing Fundamentals page: deciding which job gets which GPU. Making it work inside Kubernetes takes some extra setup.

Out of the box, Kubernetes understands ordinary resources like CPU and memory, and schedules workloads based on them. But it doesn't know about GPUs. To fix this, clusters use a component called a **device plugin**, which tells Kubernetes which machines (called **nodes**) have GPUs and how many. A workload can then ask for GPUs in its configuration, for example:

```yaml
resources:
  limits:
    nvidia.com/gpu: 1
```

Kubernetes will then place that workload only on a node with a free GPU, rather than on an ordinary machine without one.

More advanced GPU scheduling also handles:

- **GPU sharing.** A small job may only need part of a GPU, so several small jobs can share one. NVIDIA offers ways to do this, such as splitting one physical GPU into several smaller isolated pieces (called MIG, Multi-Instance GPU) or letting jobs take turns on it (time-slicing).
- **Gang scheduling.** A distributed training job might need, say, 32 GPUs **all at once**. Gang scheduling makes sure the job only starts when all 32 are available together ("all or nothing"). Otherwise, the job might grab 20 GPUs and then sit stuck, wasting them while it waits for the rest.

---

## 8. NVIDIA GPU Operator

> **In short:** The GPU Operator installs drivers and GPU software on every GPU node for you.

The **NVIDIA GPU Operator** automates setting up a Kubernetes cluster to work with NVIDIA GPUs. It connects directly to the driver, CUDA toolkit, and related software from the GPU Computing Fundamentals page.

Here's the problem it solves. As that page showed, a working GPU needs several software layers, all installed correctly and in compatible versions. Now imagine doing that **by hand** on hundreds of machines in a cluster, and keeping them all up to date. It would be tedious, slow, and error-prone.

The GPU Operator automates the whole thing:

- It **detects** which nodes in the cluster have NVIDIA GPUs.
- It **installs** the right driver and supporting software on them, including the device plugin from the previous section and monitoring tools.
- It **keeps** that software stack maintained over time.

This greatly reduces both the initial setup work and the ongoing maintenance burden of running GPU machines at scale. A new GPU machine added to the cluster becomes usable automatically.

---

## 9. KServe

> **In short:** KServe gives you one standard way to deploy models on Kubernetes.

**KServe** is a tool built on Kubernetes for **serving AI models**. It started as part of Kubeflow (next section) and was later spun out as its own project, but it still works closely with Kubeflow.

KServe's core idea is to give teams **one standard way** to deploy and manage model-serving endpoints on Kubernetes, whichever serving engine does the actual work (vLLM, TensorRT-LLM, or others). You describe, in a short configuration file, "here's my model, here's where it's stored, and here's how it should scale." KServe then handles much of the complexity of making that happen reliably.

One particularly valuable feature is **scale-to-zero** (available in its serverless mode). If nobody is using a model endpoint, KServe can shut down all its running copies, freeing the expensive GPU. When a new request arrives, it automatically starts a copy back up. This follows the cost-control thinking from the Week 11 enterprise platform architecture material: there's no reason to pay for an idle GPU serving a model nobody is using. (There is a trade-off with start-up time, covered in the autoscaling section below.)

---

## 10. Kubeflow

> **In short:** Kubeflow is a full ML platform on Kubernetes. It's powerful, but takes a team to run.

**Kubeflow** is a much broader **machine learning platform** that runs on Kubernetes. Instead of covering one piece of the ML lifecycle, it bundles several components together to cover the whole lifecycle in one package:

- **Kubeflow Pipelines** orchestrates multi-step workflows, such as prepare the data, then train a model, then evaluate it. This connects to the ML pipeline ideas from Week 3.
- **Training Operator** (called **Kubeflow Trainer** in newer versions) runs distributed training jobs (section 5).
- **KServe** (previous section) handles serving.

Together, they aim to provide one end-to-end platform for the whole ML lifecycle, all running natively on Kubernetes.

The trade-off, compared with lighter tools like Ray, is **operational complexity**. Running the full Kubeflow stack takes dedicated platform-engineering effort and expertise to keep running reliably. So Kubeflow tends to suit **larger organizations with dedicated platform teams** who want one unified ML platform, connecting to the internal developer platform ideas from Week 4. Smaller teams often prefer to assemble just the few specialized tools they need.

---

## 11. Autoscaling AI Workloads

> **In short:** Add capacity when demand rises and remove it when demand falls. Large models start slowly, so plan ahead.

**Autoscaling** means a system automatically adjusts how much computing capacity it uses, based on current demand: scaling **up** when demand rises, and **down** when it falls.

This matters a lot for AI, because demand often varies hugely. A customer-facing app might be busy during working hours and nearly idle at night. Without autoscaling, a team faces an uncomfortable choice:

- **Provision for the peak all the time.** There's always enough GPU capacity for the busiest moment, but expensive GPUs sit idle most of the day.
- **Provision for the average.** This is cheaper, but the service slows down or fails whenever demand spikes.

Autoscaling avoids that choice by matching capacity to demand as it changes.

AI adds an extra complication: **slow start-up**. A normal web server can start in seconds. A new GPU server serving a large model may need **minutes**: the machine must start, and then the model, which can be tens of gigabytes, must be loaded into GPU memory before it can answer a single request. This is often called a **cold start**.

So AI autoscaling has to plan ahead. That might mean scaling up a little **before** demand is expected to peak, or keeping a small number of copies always running. This is the trade-off behind KServe's scale-to-zero feature. Scaling all the way down saves the most money, but the first user to arrive after a quiet period may wait a long time for a reply. Teams choose based on what matters more for each model: cost or responsiveness.

The signals used for scaling decisions also differ for AI. Instead of CPU usage, AI systems usually scale on things like **the number of requests waiting in the queue** or **GPU utilization**.

---

## 12. AI Infrastructure Monitoring

> **In short:** Watch how busy, how full, and how healthy your GPUs are, and how long requests wait.

AI observability was covered in Week 10, which focused mainly on monitoring an AI application's **behavior and output quality**. **AI infrastructure monitoring** focuses on the layer underneath: how well the **GPUs, the cluster, and the serving systems** from this week are performing.

It usually tracks several things together:

- **GPU utilization:** how busy each GPU is. A GPU sitting mostly idle is wasted money, which connects to the cost allocation and optimization ideas from Week 11.
- **GPU memory usage:** how full each GPU's memory is (remember the GPU memory and KV cache discussions this week). Running constantly close to the limit risks failed requests.
- **Cluster health:** whether all machines, GPU drivers, and the CUDA software stack are working properly. Some failures, such as a GPU overheating or reporting memory errors, show up here first.
- **Queue depth and waiting time:** how long jobs and requests wait before they start, which tells you whether there's enough capacity (connecting to GPU scheduling and autoscaling).

Tools like NVIDIA's DCGM Exporter (often installed by the GPU Operator) collect these GPU measurements, so they can be shown on dashboards and used for alerts, alongside the monitoring tools from Week 1 and Week 10.

Why does this matter? Because of a theme that runs through this whole course: **you can't improve what you can't measure**. Without this visibility, a team has no reliable way to know whether it's getting good value from very expensive hardware, and no early warning when something starts to go wrong.

---

## Putting It All Together

Here's how the pieces of this page fit together:

| Need | Tool or idea |
|---|---|
| Spread Python work across many machines | Ray |
| Serve complex model pipelines at scale | Ray Serve (often with vLLM underneath) |
| Train across many GPUs | Ray Train, data and model parallelism |
| Run a model too big for one GPU | Model parallelism / distributed inference |
| Manage the cluster itself | Kubernetes |
| Make Kubernetes understand GPUs | Device plugin, GPU Operator |
| Standard model-serving endpoints | KServe |
| A full ML platform | Kubeflow |
| Match capacity to demand | Autoscaling (mindful of cold starts) |
| See what the hardware is doing | Infrastructure monitoring |

You've now seen AI infrastructure at every size, from a single GPU, to serving engines, to whole clusters. A good AI system isn't only about getting it to work once. It's about the ongoing discipline of keeping it working well at every layer, from the prompt all the way down to the physical chip.

Next, in **GPU Cluster Operations & AI FinOps**, we'll run such a cluster day to day: sharing GPUs fairly, keeping nodes healthy, and controlling the bill.
