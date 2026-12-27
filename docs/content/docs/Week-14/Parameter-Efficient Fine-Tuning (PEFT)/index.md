---
title: "Parameter-Efficient Fine-Tuning (PEFT)"
description: "Fine-tune large language models on modest GPU budgets using PEFT methods, Low-Rank Adaptation (LoRA), and quantized QLoRA."
weight: 132
toc: true
---

## The Big Picture First

At the end of the previous page, we briefly met LoRA and parameter-efficient fine-tuning as ways to make fine-tuning more affordable. This page unpacks that idea properly. It's one of the most practically important developments in AI, because it made fine-tuning possible for ordinary developers and small teams, not just the largest, best-funded companies.

Here's the problem PEFT solves. A modern language model can have **billions** of parameters. Traditional **full fine-tuning** updates every single one. That needs an enormous amount of GPU memory, not just to hold the model itself, but also to hold the extra bookkeeping data needed to work out how each of those billions of parameters should change.

To get a feel for the numbers: a common rule of thumb is that full fine-tuning needs roughly **16 bytes of GPU memory per parameter** once you count the model, its gradients, and the optimizer's bookkeeping. For a 7-billion-parameter model, that's around **112 GB**, more than most single GPUs hold. Using the techniques in this page, the same model can be fine-tuned on a single GPU with well under 24 GB.

PEFT is a family of clever techniques that make this possible. Let's see how.

---

## 1. PEFT Fundamentals

> **In short:** Train a tiny part of the model and freeze the rest. You save most of the memory.

**PEFT** stands for Parameter-Efficient Fine-Tuning. The idea behind every technique in this page is simple to state: instead of updating all of a model's billions of parameters, **update only a small number of them** (or a small number of new ones), and keep the vast majority of the original model **frozen**, completely unchanged.

To see why this saves so much memory, consider why full fine-tuning is so expensive. During training, you need memory for:

- **The model itself.**
- **Gradients:** for every parameter, a number saying which direction it should change, and by how much.
- **Optimizer state:** the training algorithm (commonly one called **Adam**) keeps extra running averages for every parameter, usually two numbers per parameter.

For a model with billions of parameters, the gradients and optimizer state together can take **several times more memory than the model itself**.

PEFT sidesteps this by being selective. If only a small fraction of parameters is being trained, say 0.5%, you only need gradients and optimizer state for that 0.5%. The frozen parameters just need to be stored, not tracked.

The surprising discovery behind PEFT's popularity is that this **works nearly as well as full fine-tuning** for most practical tasks, despite training only a tiny fraction of the parameters. You get most of the benefit for a small fraction of the cost. That's why PEFT has become the default approach for most real-world fine-tuning today.

---

## 2. LoRA

> **In short:** LoRA leaves the model alone and trains a small add-on next to it.

**LoRA** (Low-Rank Adaptation) is the most popular PEFT technique. It's worth taking time to understand, because its core idea underlies several other techniques here.

**The core idea.** LoRA doesn't modify the model's original parameters at all. Instead, it adds a small set of **new** parameters alongside some of the model's existing weight matrices. Only these new parameters are trained, while the original model stays frozen. When the model runs, its output is the original frozen model's output **plus a small adjustment** from the new parameters. The original model still provides almost all of the behavior. The small addition nudges it in the direction the fine-tuning was aiming for.

Think of it like putting a thin, adjustable lens in front of an expensive camera. You don't rebuild the camera. You just add a small attachment that changes how the picture comes out, and you can take it off or swap it any time.

**The "low-rank" trick.** Here's where the name comes from, and why it saves so much memory. Inside a model, many parameters are arranged in large grids of numbers, called **matrices**. Suppose one weight matrix is 4,096 × 4,096. That's about **16.8 million** numbers. A full fine-tune would train all of them.

LoRA instead represents the **change** to that matrix as the product of two thin matrices: one 4,096 × 8, and one 8 × 4,096. Multiplied together, they produce a full 4,096 × 4,096 adjustment. But together they contain only 4,096 × 8 × 2 ≈ **65,500** numbers, about **0.4%** of the original. The "8" here is called the **rank**. It's a setting you choose. Higher ranks allow more complex adjustments, but use more parameters.

The bet LoRA makes, which turns out to hold up well in practice, is that the **change** needed for fine-tuning is fairly simple, even though the model itself is complex. So a compact, low-rank adjustment is enough to capture it.

**Practical benefits.** Because the base model never changes, you can train several different LoRA adapters for different purposes, for example one for customer support, one for legal drafting, and one for SQL generation, and swap between them as needed. Instead of storing several full copies of a large model, you store **one** shared base model plus several small LoRA files, each often only tens of megabytes. That flexibility is a big reason LoRA has become so widely used.

---

## 3. QLoRA

> **In short:** QLoRA is LoRA on top of a base model squeezed to 4 bits, so it fits on one ordinary GPU.

**QLoRA** (Quantized LoRA) builds directly on LoRA. It combines LoRA with **quantization**, covered in the Week 13 Production AI Serving material, to push memory savings even further.

Here's the reasoning. LoRA already slashes the memory needed for **training**, because only a small number of new parameters are being updated. But you still need to hold the **entire frozen base model** in GPU memory throughout, just to run it. For a 7-billion-parameter model at 16-bit precision, that's still about 14 GB.

QLoRA tackles that remaining cost by **quantizing the frozen base model to 4 bits**. Recall from Week 13 that quantization stores each number in fewer bits. Going from 16 bits to 4 bits cuts the base model's memory to about a quarter: roughly 3.5 GB for a 7-billion-parameter model. The small LoRA parameters are still trained at higher precision, which keeps training accurate.

The result is remarkable. In the original QLoRA research, a model with about **65 billion parameters** was fine-tuned on a **single 48 GB GPU**, a job that would otherwise have needed a whole cluster of high-end GPUs. Smaller models (7–13 billion parameters) can be fine-tuned with QLoRA on a single consumer gaming GPU, or even on free cloud notebook GPUs.

QLoRA is one of the most significant steps in making fine-tuning accessible. It brought fine-tuning within reach of individual researchers, small startups, and hobbyists.

---

## 4. Adapters

> **In short:** Adapters are small extra layers placed inside the model. They came before LoRA.

**Adapters** are an earlier, closely related approach to PEFT. Understanding them helps show how the field evolved toward LoRA.

The idea is to **insert small new neural network layers in between the existing layers** of an already-trained model. During fine-tuning, only these inserted adapter layers are trained, while the original layers stay frozen. It's the same broad philosophy LoRA later refined, implemented differently.

The main practical difference is **where the new parts go and how they affect speed**:

- **Adapters** are extra layers that data must pass through **in sequence**. That adds a little extra processing time to every request, even after training is finished.
- **LoRA's** adjustment sits **alongside** existing weights. After training, it can be **merged** directly into those weights (by simply adding the adjustment to them), so the final model runs at exactly the same speed as the original.

That speed advantage is part of why LoRA became the more popular default. Still, adapters remain an important, well-understood idea in the PEFT family. In fact, today the word "adapter" is often used loosely to mean any small trained add-on, including LoRA, as in "a LoRA adapter."

---

## 5. Prefix Tuning

> **In short:** Prefix tuning adds learned "virtual tokens" at every layer of the model.

**Prefix tuning** takes a different approach from LoRA and adapters. Instead of adding new components inside the model's weights, it adds a small number of specially trained **"virtual tokens"** that act like a built-in preamble, steering the model's behavior.

Here's how to picture it. Recall from Week 6 that a model processes its input as a sequence of tokens, each represented internally as a list of numbers (a vector). Prefix tuning adds a small, fixed number of extra **learned vectors** in front of that sequence. Unlike real tokens, these vectors **don't correspond to any real words**. They're pure numbers, trained specifically to steer the model in the desired direction. In prefix tuning, these learned vectors are added at **every layer** of the model, not just at the input.

During fine-tuning, only these prefix vectors are trained, and the rest of the model stays frozen. Because there are so few of them, prefix tuning gets memory savings similar to LoRA's, through a different mechanism.

In practice, LoRA has become more popular than prefix tuning, partly because it tends to perform more reliably across tasks. But prefix tuning remains a well-known member of the PEFT family.

---

## 6. Prompt Tuning

> **In short:** Prompt tuning adds learned "virtual tokens" only at the start of the input.

**Prompt tuning** is closely related to prefix tuning, and the two are often discussed together. Here's the key difference:

- **Prefix tuning** adds learned vectors at **every layer** of the model.
- **Prompt tuning** adds learned vectors **only once, at the very beginning of the input.**

That makes prompt tuning even simpler and lighter, with even fewer parameters to train.

The idea is to learn a **"soft prompt"**: a short sequence of learned vectors, placed before the real input, that steers the frozen model's behavior. Compare it with the prompts you wrote in the Week 6 prompt engineering material. A normal ("hard") prompt is made of real words you choose by hand. A soft prompt is made of numbers found automatically by training. They aren't real words, but they can steer the model more precisely than any words you could write.

One interesting finding: prompt tuning works **much better on larger models**. On today's largest models, it can come close to full fine-tuning. On smaller models, it tends to be noticeably less effective than techniques like LoRA.

---

## 7. IA3

> **In short:** IA3 only learns a few "volume knobs" that turn signals up or down.

**IA3** (Infused Adapter by Inhibiting and Amplifying Inner Activations) is a more recent PEFT technique that pushes even further toward **training as few parameters as possible**.

Instead of adding new components or new tokens, IA3 learns a small set of **scaling factors**: simple numbers that **amplify** (turn up) or **inhibit** (turn down) certain signals already flowing through the model. Think of a sound system that's already built and working. Instead of adding new speakers, you just adjust a few carefully placed volume knobs to change how it sounds.

Because it only learns these few scaling numbers, IA3 usually needs **even fewer trainable parameters than LoRA**, which makes it very lightweight and well suited to tight resource limits.

The trade-off, common across the PEFT family, is that less flexibility can mean **somewhat lower quality** than LoRA on more complex tasks. Choosing among these techniques often comes down to experimenting on your own task, within your own resource limits. In practice, LoRA or QLoRA is the usual starting point, and techniques like IA3 are worth trying when resources are especially tight.

---

## 8. Quantization

> **In short:** PEFT shrinks the cost of training. Quantization shrinks the model you have to hold in memory.

Quantization was covered in the Week 13 Production AI Serving material, in the context of serving models efficiently. Here's how it connects to PEFT, and especially to QLoRA.

Recall that quantization means storing a model's numbers using **fewer bits** than the original full precision, trading a little precision for a big memory saving. In fine-tuning, it plays a role that **complements** PEFT, because each one tackles a different part of the memory problem:

| Technique | What memory it reduces |
|---|---|
| **PEFT (e.g. LoRA)** | The memory for **training**: gradients and optimizer state, only needed for the few trainable parameters |
| **Quantization** | The memory to **hold the frozen base model** in the first place |

That's exactly why QLoRA, which uses **both**, achieves such dramatic savings. It tackles both major sources of memory use at once.

---

## 9. 4-bit Training

> **In short:** Store each number of the frozen model in 4 bits. Quality usually stays very close.

**4-bit training** is a concrete, aggressive form of precision reduction, and it's what QLoRA usually uses.

A model's numbers are normally stored with **16 or 32 bits** each. "4-bit" means storing each number of the frozen base model with only **4 bits**. With 4 bits, each number can only take one of 16 possible values, a huge drop in precision. In exchange, memory use drops to about a quarter of 16-bit.

The remarkable finding from QLoRA is that this aggressive reduction, combined with a couple of clever refinements, gives results **very close** to higher-precision fine-tuning:

- **NF4 (4-bit NormalFloat):** a special 4-bit number format designed around the fact that most of a model's parameters are small numbers clustered near zero, roughly following a bell-shaped curve. NF4 places its 16 possible values where the real parameters actually are, so it loses as little information as possible.
- **Double quantization:** quantization itself needs a few extra "scaling" numbers to work. Double quantization compresses **those** numbers too, saving a bit more memory.

(Note that only the **frozen base model** is stored in 4 bits. The small LoRA parameters being trained are kept at higher precision, which is a big part of why quality holds up so well.)

In practice, libraries like **bitsandbytes** and Hugging Face's **PEFT** handle all of this for you, often with just a few lines of configuration.

---

## 10. 8-bit Training

> **In short:** 8-bit is the middle choice: more memory than 4-bit, a little more precision.

**8-bit training** is a more moderate level of precision reduction. It uses 8 bits per number instead of 4, while still being much more memory-efficient than 16 or 32 bits.

Choosing between them is a familiar trade-off:

| | 8-bit | 4-bit |
|---|---|---|
| Memory for a 7B-parameter base model | ~7 GB | ~3.5 GB |
| Precision | Higher | Lower |
| Quality | Sometimes slightly better, or more stable for demanding tasks | Usually very close, with slightly more risk of a small drop |

In practice, the choice comes down to your available hardware, weighed against how much the last bit of quality matters for your task. Many teams **start with 4-bit** (QLoRA), because it's the most accessible and affordable. They then move up to 8-bit, or to regular 16-bit LoRA if they have the memory, only if 4-bit doesn't reach the quality they need.

---

## 11. Efficient GPU Utilization

> **In short:** Combine several memory-saving tricks to train on a single GPU.

**Efficient GPU utilization** is the practice of combining the techniques in this page thoughtfully, to get the most out of limited GPU resources. A few more techniques are worth knowing:

- **Gradient checkpointing:** trades a little extra computation time for a lot less memory. Normally, training stores lots of intermediate results from the forward pass, because they're needed later to calculate gradients. Gradient checkpointing stores only some of them, at key points, and **recalculates** the rest when needed. Training gets somewhat slower, often around 20–30%, but memory use can drop dramatically. (Don't confuse this with the **model checkpoints** from the previous page, which are saved snapshots of the whole model.)
- **Choosing the right batch size:** from the hyperparameter section of the previous page. Larger batches train more efficiently but need more memory. A common goal is the largest batch that fits comfortably in GPU memory, with **gradient accumulation** (also from the previous page) used to reach a larger effective batch size if needed.
- **Mixed precision:** running most training calculations in 16-bit, as covered in the previous page.

A typical memory-efficient recipe for fine-tuning a 7-billion-parameter model on a single 24 GB GPU combines several of these together:

- QLoRA (a 4-bit base model plus LoRA adapters).
- Gradient checkpointing.
- A small batch size with gradient accumulation.
- Mixed precision.

The big theme of this page is that fine-tuning **doesn't** need the enormous infrastructure that pretraining a model from scratch requires (the clusters from Week 13). By combining PEFT, quantization, and careful memory management, meaningful fine-tuning has become far more accessible to ordinary developers and small teams than it was just a few years ago.

---

## 12. Fine-Tuning Best Practices

> **In short:** Try prompting and RAG first. If you do fine-tune, start with LoRA or QLoRA.

To wrap up both fine-tuning pages this week, here's a practical summary of good fine-tuning practice:

- **First, ask whether you need fine-tuning at all.** A well-crafted prompt (Week 6) or a well-designed RAG system (Week 7) can often achieve what a team assumes requires fine-tuning, at much lower cost and complexity. Try those first. Fine-tune when you need consistent behavior, style, or format, or better performance on a specialized task, that prompting can't reliably deliver.
- **Invest seriously in dataset quality.** As the previous page stressed, a smaller, carefully curated, high-quality dataset reliably beats a larger, sloppy one.
- **Start with LoRA or QLoRA by default,** rather than full fine-tuning. They usually come close to full fine-tuning's quality at a fraction of the cost, which makes them the sensible starting point for most use cases.
- **Evaluate rigorously.** Always hold out a separate validation set, and compare against the base model. Don't just eyeball a handful of outputs and assume all is well.
- **Watch for overfitting.** A model that does great on its training data but poorly on new data hasn't learned the pattern. It has memorized its examples. Keep an eye on validation loss, and use checkpoints to pick the best version.
- **Treat fine-tuning as one tool in the toolkit,** not a magic solution. The best real-world AI systems combine good prompting, good RAG, targeted fine-tuning where it adds real value, and solid infrastructure.

So far this week, fine-tuning has been about teaching a model new **skills, formats, or domains**. The next page tackles a different question: how do you teach a model to behave the way **people actually want**, so that it's helpful, honest, and safe?
