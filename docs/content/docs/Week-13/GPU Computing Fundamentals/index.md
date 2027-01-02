---
title: "GPU Computing Fundamentals"
description: "Understand GPU architecture, CUDA execution models, memory bandwidth bottlenecks, and CPU-vs-GPU tradeoffs for AI workloads."
weight: 121
toc: true
---

## The Big Picture First

Everything we've discussed so far (RAG, agents, LLMOps, security) has assumed that somewhere underneath it all, physical hardware is doing the heavy lifting of running the models. Week 13 finally opens the hood and looks at what's happening at the hardware level.

This week has five pages:

1. **GPU computing fundamentals** (this page): the hardware and the software layers that make it usable.
2. **Production AI serving:** the tools and tricks for serving models efficiently to many users.
3. **Distributed AI infrastructure:** coordinating many machines and GPUs together.
4. **GPU cluster operations and AI FinOps:** sharing a cluster fairly, keeping it healthy, and controlling its cost.
5. **Deploying an LLM on Kubernetes:** putting it all together with one real model, step by step.

Here is the one fact that explains almost everything in this page. Training and running large language models involves an **enormous number of simple calculations**, mostly multiplying and adding numbers, repeated billions of times. Regular computer processors are powerful and flexible, but they aren't the best tool for this kind of repetitive work. A different kind of processor, the **GPU**, turns out to be dramatically better at it. Understanding why is the foundation for this whole week.

---

## 1. AI Infrastructure Overview

> **In short:** AI infrastructure is a stack: hardware at the bottom, drivers and libraries in the middle, your code on top.

AI infrastructure is the complete stack of hardware and supporting software that makes it possible to train and run AI models at meaningful scale. It runs from the physical chips doing the calculations, all the way up to the software that lets a developer write AI code without understanding every hardware detail.

It helps to picture it as a **layered stack**, where each layer builds on the one below:

```
┌─────────────────────────────────────────────┐
│ Your AI code (training scripts, apps)       │
├─────────────────────────────────────────────┤
│ Frameworks: PyTorch, TensorFlow             │
├─────────────────────────────────────────────┤
│ Libraries: CUDA toolkit, cuDNN, NCCL        │
├─────────────────────────────────────────────┤
│ NVIDIA driver                               │
├─────────────────────────────────────────────┤
│ Hardware: GPUs, memory, networking          │
└─────────────────────────────────────────────┘
```

- **Hardware (bottom layer):** the specialized processors, their memory, and the networking that connects machines together.
- **Low-level software:** the driver and libraries that let programs actually use that hardware. We'll cover each piece later in this page.
- **Frameworks:** tools like PyTorch and TensorFlow. Most AI developers work at this level day to day, without thinking much about what's underneath.

Why does this matter? Because the choices made at each layer directly decide **how fast** a model trains, **how much** it costs to run, and **how many users** it can serve. A team that understands this stack can make much better decisions about what hardware to buy or rent, and how to set it up, than a team that treats it as a mysterious black box.

---

## 2. GPU Architecture

> **In short:** A GPU does thousands of small calculations at the same time. AI needs exactly that.

**GPU** stands for Graphics Processing Unit. To understand why it became so central to AI, it helps to know where it came from. GPUs were originally built for **video games and graphics**. To draw a smooth, moving image, a computer must calculate the color of millions of pixels on the screen, dozens of times every second.

Here's the key insight. Calculating one pixel's color is a **small, simple** math task. And crucially, one pixel's calculation usually **doesn't depend on any other pixel's**. That means millions of these calculations can all happen **at the same time, in parallel**, instead of one after another.

GPU designers built their chips around this idea:

- A **CPU** has a small number of very powerful processing units (cores).
- A **GPU** has **thousands** of smaller, simpler cores, all working at once.

It turns out that AI has exactly the same character. The core operation inside a neural network is **matrix multiplication**: multiplying large grids of numbers together. Like drawing pixels, it breaks down into a huge number of small, independent calculations that can run in parallel. That's why GPUs, originally built for games, turned out to be so well suited to AI.

---

## 3. CPU vs GPU

> **In short:** Use a CPU for varied, step-by-step work. Use a GPU for the same simple math repeated millions of times.

Let's compare CPUs and GPUs directly, since knowing which to use for which job is an important part of understanding AI infrastructure.

A **CPU** (Central Processing Unit) is the general-purpose "brain" of a computer. It's designed to be flexible and good at a wide range of tasks, often handling complex steps one after another. A typical CPU has a modest number of powerful cores (often somewhere between 4 and 64, and more in high-end servers). Each core can handle complicated, varied logic and make quick decisions.

A **GPU** has thousands of much simpler cores, all optimized for doing the same kind of simple calculation, over and over, on lots of different data at once.

A helpful analogy:

- A **CPU** is like a small team of a few brilliant specialists. Each one can tackle a wide range of complex problems, one after another.
- A **GPU** is like a huge crowd of thousands of people who can each only do simple arithmetic, but who can all do it at the same moment.

If you need to solve one tricky puzzle, the specialists win. If you need to add up a million pairs of numbers, the crowd wins easily.

So:

- For **complex, varied, step-by-step** work, such as running a website's application logic or an operating system, a **CPU** is the better tool.
- For doing **the same simple calculation an enormous number of times**, such as training or running an AI model, a **GPU** is dramatically faster, often tens of times faster or more.

In practice, the two work together. The CPU runs the overall program and hands the heavy number-crunching to the GPU.

---

## 4. CUDA Fundamentals

> **In short:** CUDA is NVIDIA's software that lets your code use the GPU.

Knowing that GPUs are good at AI is one thing. But a GPU doesn't automatically know how to run your AI code. **CUDA** (originally short for Compute Unified Device Architecture) is a platform created by **NVIDIA**, currently the dominant maker of GPUs for AI. It lets developers write code that runs on, and makes full use of, a GPU's parallel hardware.

Here's the problem CUDA solves. Writing code that correctly splits a task across thousands of cores, then coordinates and combines all their results, is a different and harder kind of programming than writing normal step-by-step code for a CPU. CUDA gives developers a structured, well-documented way to write this kind of parallel code, without having to understand every low-level detail of the chip.

CUDA has become hugely important across the whole AI industry:

- Most major AI frameworks, like PyTorch, are built with deep CUDA support.
- A massive amount of the world's AI code and tooling assumes CUDA is available.

This is a big part of why NVIDIA GPUs dominate AI. It's not only that the hardware is good (though it is). It's that CUDA and its surrounding ecosystem of tools and libraries have become deeply embedded throughout the industry's software. Alternatives do exist, such as AMD's ROCm platform for AMD GPUs, but CUDA has a large head start.

---

## 5. CUDA Cores

> **In short:** CUDA cores are the GPU's many small workers. More is usually faster, but it isn't the whole story.

**CUDA cores** are the individual processing units physically inside an NVIDIA GPU. They're the actual hardware that CUDA, the software platform, lets your code use.

They are the concrete version of the "thousands of simple workers" idea from the CPU vs GPU section. A modern high-end NVIDIA GPU can contain well over **ten thousand** CUDA cores, depending on the model. Each one is fairly simple and not very powerful on its own. But thousands of them working in parallel give the GPU its enormous total computing power.

The number of CUDA cores isn't the whole story of a GPU's performance, though. Other things matter too:

- How fast and efficient each core is (newer generations do more per core).
- How quickly the chip can move data to and from its memory (see GPU memory, next).
- Specialized hardware such as **tensor cores** (covered shortly).

Still, the CUDA core count is a useful rough indicator of a GPU's raw parallel power, and it's often quoted when comparing GPUs.

---

## 6. GPU Memory

> **In short:** The model must fit in the GPU's memory. Quick estimate: billions of parameters × 2 = GB needed at 16-bit.

**GPU memory**, often called **VRAM** (video RAM, a name left over from graphics cards' original purpose), is memory that sits directly on the GPU and holds the data the GPU is currently working on. It's separate from the computer's main memory (RAM), which the CPU uses. Data-center GPUs usually use a faster, specialized type called **HBM** (High Bandwidth Memory).

GPU memory matters enormously, for a simple reason: **the model, plus the data it's working on, has to fit in the GPU's memory** for the GPU to use it at all.

Here's a handy rule of thumb for estimating how much memory a model needs. Each parameter is a number, and at the common 16-bit precision, each number takes **2 bytes**. So:

- A **7-billion-parameter** model needs about 7 billion × 2 bytes ≈ **14 GB**, just to hold its parameters.
- A **70-billion-parameter** model needs about **140 GB**, which is more than most single GPUs hold. (A few of the newest, most expensive data-center GPUs have around 200 GB or more.)

And that's **before** counting the extra working memory needed to actually run the model, such as the KV cache (covered in the next page).

If a model doesn't fit on one GPU, you have three main options:

- **Use a GPU with more memory.**
- **Shrink the model** using quantization (covered in the next page), which stores each number in fewer bits.
- **Split the model across several GPUs** working together. This is a real technical challenge in its own right, and it connects to NCCL (below) and to the distributed infrastructure page later this week.

Memory capacity has become one of the most common **limiting factors** in modern AI. A GPU with blazing-fast cores but too little memory simply can't run a given large model, however fast it is. That's why memory size is usually one of the first things people check when comparing GPUs for serious AI work.

---

## 7. Tensor Cores

> **In short:** Tensor cores are special parts of the GPU that only do matrix multiplication, very fast.

**Tensor cores** are a more specialized kind of processing unit found on newer NVIDIA GPUs, alongside the general-purpose CUDA cores. They are built to do one thing extremely fast: **matrix multiplication**, the core operation of neural networks mentioned in the GPU Architecture section.

Regular CUDA cores are already good at this math. Tensor cores go further. They are designed specifically to multiply small blocks of numbers in a single step, especially at the lower precisions common in AI (such as 16-bit and 8-bit numbers). For the calculations AI models depend on, they can be many times faster than CUDA cores alone.

This illustrates a broader trend in hardware design. Instead of only adding more general-purpose power, chip designers increasingly build **dedicated hardware for especially common jobs**. Matrix multiplication is so central to modern AI that tensor cores are a clear, well-justified example. Most of the speed of a modern AI GPU actually comes from its tensor cores.

---

## 8. NVIDIA Driver Stack

> **In short:** The driver lets the operating system talk to the GPU. Check it with `nvidia-smi`.

A **driver**, in general, is the software that lets a computer's operating system talk to and control a specific piece of hardware. The **NVIDIA driver** is what lets a computer recognize and use an installed NVIDIA GPU in the first place.

Without a working driver, the operating system has no way to communicate with the GPU. The chip might be physically installed, but the rest of the computer can't use it. The driver handles the lowest-level communication: sending work to the GPU and getting results back.

For anyone setting up AI infrastructure, getting the **right driver version** is one of the most common early frustrations. Each layer of the stack must be compatible with the layers around it. For example, a newer CUDA toolkit (next section) requires a driver that is at least a certain version. A version mismatch between the driver, the CUDA toolkit, and the framework is one of the most common reasons a GPU setup fails with confusing errors.

A useful first command on any NVIDIA machine is `nvidia-smi`. It shows whether the driver can see the GPU, which driver version is installed, how much memory is in use, and how busy the GPU is.

---

## 9. CUDA Toolkit

> **In short:** The CUDA toolkit is the set of tools and libraries that sits on top of the driver.

The **CUDA toolkit** is the collection of tools, code libraries, and documentation NVIDIA provides so developers can build and run CUDA code. It sits one layer above the driver.

While the driver handles the raw communication with the chip, the toolkit provides what developers actually work with:

- **A compiler**, which translates human-written code into instructions the GPU can execute.
- **Pre-built libraries** for common heavy calculations, such as cuBLAS for matrix math, so developers don't have to write this complex code from scratch.

Most developers use a framework like PyTorch, which handles the CUDA interaction behind the scenes. A typical developer never writes raw CUDA code. But the right, compatible CUDA version still has to be present underneath, because these frameworks are built on top of it. (When you install PyTorch, you often pick a version "built for CUDA 12.x" for exactly this reason.)

---

## 10. cuDNN

> **In short:** cuDNN is a library of ready-made, very fast deep learning operations. PyTorch uses it for you.

**cuDNN** (CUDA Deep Neural Network library) is another NVIDIA library, built on top of the CUDA toolkit. It's specifically optimized for the operations that come up again and again in deep learning, such as the calculations inside a neural network's layers. The general CUDA toolkit, by contrast, supports many kinds of parallel computing, not just deep learning.

The relationship is similar to CUDA cores versus tensor cores:

- **CUDA (general)** lets you do all kinds of parallel computing.
- **cuDNN (specialized)** squeezes extra speed out of the specific operations deep learning uses most.

As with the CUDA toolkit, most developers never call cuDNN directly. It works quietly underneath PyTorch and other frameworks. But having a compatible version installed makes a real difference to how fast models train and run.

---

## 11. NCCL

> **In short:** NCCL helps many GPUs share their results quickly.

**NCCL** (pronounced "nickel," short for NVIDIA Collective Communications Library) solves a problem that appears as soon as **several GPUs need to work together**. Given how large modern models are (see the GPU memory section), this is an everyday situation.

When a model is trained or run across several GPUs, those GPUs must constantly **share and combine their partial results** so the whole system arrives at one correct answer. For example, during training, each GPU calculates how the model's parameters should change based on its own share of the data. Those changes then have to be averaged across all GPUs, so every copy of the model stays in sync.

NCCL provides fast, reliable, ready-made tools for exactly this kind of group communication. It automatically uses the fastest available connection between GPUs, such as NVLink (a high-speed direct link between GPUs in the same machine) or high-speed networking between machines. Developers don't have to write this complicated coordination logic themselves.

This matters more and more as workloads grow. Training today's largest models can involve **thousands** of GPUs. At that scale, how quickly GPUs can talk to each other becomes as important as how fast each GPU computes. A slow connection leaves expensive GPUs sitting idle, waiting for data.

---

## 12. GPU Scheduling

> **In short:** GPU scheduling decides which job gets which GPU, and when.

**GPU scheduling** means deciding **which job gets to use which GPU, and when**. It matters most in shared environments, where many users, teams, or applications all need GPUs from a limited pool.

The practical problem is that powerful GPUs are expensive. An organization doesn't want to buy dedicated GPUs for every team and project, many of which would sit idle much of the time. Instead, it keeps a **shared pool**, and a scheduler decides who gets what. It works a bit like a shared office's meeting-room booking system.

A good scheduler balances several competing goals:

- **Utilization:** keep the GPUs as busy as possible. An expensive GPU sitting idle is wasted money.
- **Fairness:** don't let one team or user monopolize the whole pool.
- **Priority:** handle urgent work first. A live production request should go ahead of an experimental research job that can easily wait.

This is the same basic idea as the rate limiting and cost allocation concepts from the Week 11 enterprise platform architecture material: sharing a limited, valuable resource fairly and efficiently among many users. The difference is that here, the resource is physical hardware rather than API calls. You'll see how GPU scheduling works in practice on Kubernetes in the Distributed AI Infrastructure page later this week.

---

## Putting It All Together

Here's the whole picture in one place:

- **GPUs** are fast at AI because they run thousands of simple calculations in parallel, and AI is mostly matrix multiplication, which is exactly that kind of work.
- **CUDA cores and tensor cores** are the hardware doing the math. Tensor cores are specialized for matrix multiplication.
- **GPU memory** decides which models can run at all. A rough estimate is 2 bytes per parameter at 16-bit precision.
- **The software stack** (driver → CUDA toolkit → cuDNN → framework) must be installed with compatible versions.
- **NCCL** lets many GPUs cooperate efficiently.
- **GPU scheduling** shares expensive GPUs fairly and keeps them busy.

With the hardware foundations in place, the next page looks at how to use that hardware to **serve models efficiently** to many real users at once.
