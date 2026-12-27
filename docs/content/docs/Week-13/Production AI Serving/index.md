---
title: "Production AI Serving"
description: "Maximize inference throughput and minimize latency using continuous batching, PagedAttention, vLLM, TensorRT, and TensorRT-LLM."
weight: 122
toc: true
---

## The Big Picture First

The previous page covered the raw hardware: GPUs, CUDA, and memory. But powerful hardware alone doesn't mean you can serve an AI model efficiently to lots of real users at once.

Here's the problem this page tackles. Running a language model just for yourself, one question at a time, is fairly simple. Running the same model **in production** is much harder. You might have thousands of users at once, each sending requests of very different lengths, while you try to keep expensive GPUs busy rather than idle.

**Production AI serving** is the discipline built around this problem. It's a collection of specialized software (called **serving engines** or **inference servers**) and clever techniques designed to squeeze the maximum useful work out of expensive GPUs while handling real, live traffic.

Think of a restaurant kitchen. A great chef (the GPU) is expensive, so you want them cooking constantly, not waiting around. Production serving is like the kitchen's system for taking orders, cooking several dishes at once, and sending each plate out the moment it's ready.

A note on the order of this page: the first half introduces the main serving tools (sections 1–7), and the second half explains the key techniques those tools use under the hood (sections 8–11). If a term like "KV cache" appears before it's explained, don't worry: it's explained properly in the second half.

---

## 1. vLLM

> **In short:** vLLM is the popular default for serving open models. It wastes very little GPU memory.

vLLM was introduced briefly in the Week 6 LLM APIs material as a tool for serving models efficiently. It's worth a deeper look, because it's one of the most influential and widely used serving engines today.

vLLM's defining innovation is called **PagedAttention**. To see why it matters, you need to know the problem it solves. While a model generates a response, it has to store a growing amount of working data for each request, called the **KV cache** (explained in section 9). Older serving approaches reserved one big, unbroken block of GPU memory for each request, sized for the **longest** response it might ever produce. Most requests never use all of that space, so lots of expensive GPU memory sat reserved but empty.

It's like a car park that reserves an entire row of spaces for every car, just in case it turns out to be a very long limousine.

PagedAttention borrows an idea from how operating systems manage memory. It splits the KV cache into small, fixed-size chunks (**pages**) and hands them out **only as they're actually needed**, wherever there's free space. That's like giving each car one space at a time, as it needs it.

The payoff is big. With far less memory wasted, the same GPU can handle many more requests at once, which means much higher **throughput** (total requests served per second). vLLM is also open-source, free, and fairly easy to start with. You can often serve a model downloaded from Hugging Face with a single command. That's why vLLM has become a common default choice for serving open-source language models in production.

---

## 2. TensorRT

> **In short:** TensorRT makes a trained model run faster on NVIDIA GPUs, in exchange for more setup.

**TensorRT** is NVIDIA's general-purpose toolkit for making trained AI models run as fast as possible on NVIDIA GPUs. It's the broader foundation underneath TensorRT-LLM (next section), and it works with many kinds of models, not just language models.

The core idea is that once a model is fully trained, it can be **optimized further for the exact hardware it will run on**. For example, TensorRT can:

- **Combine several separate operations into one** (called "layer fusion"), so data doesn't have to be shuffled back and forth to memory between them.
- **Use lower numerical precision** for some calculations, where that doesn't noticeably hurt the result (related to quantization, section 11).

TensorRT takes a trained model and rebuilds it into an optimized, hardware-specific form, called an **engine**, that runs much faster on NVIDIA chips.

The trade-off is **flexibility and setup effort**. Building an engine needs careful upfront configuration, and the result is tied closely to the specific GPU type and model settings it was built for. So TensorRT isn't a quick "point it at a model and go" tool like vLLM. It's best for squeezing out the last bit of performance once a team has settled on its exact model and hardware, and is willing to invest the setup time.

---

## 3. TensorRT-LLM

> **In short:** TensorRT-LLM is the same idea, built for language models.

**TensorRT-LLM** is NVIDIA's version of TensorRT tailored specifically for **large language models**.

Building on everything TensorRT provides, it adds optimizations specific to how language models work. Examples include highly optimized KV cache handling (section 9) and support for advanced techniques such as speculative decoding (section 10). The goal is the same as TensorRT's: the maximum possible performance from NVIDIA hardware, now focused on LLMs.

In practice, TensorRT-LLM is usually the choice for teams that are **fully committed to NVIDIA hardware** and have the expertise and time for a more involved setup. Getting it running well usually takes more work than a tool like vLLM. (Newer versions run directly on PyTorch, which makes setup easier than the older "build an engine first" approach.) In return, teams typically get the best raw performance available on NVIDIA GPUs. The costs are more complexity and tighter lock-in to NVIDIA's ecosystem.

---

## 4. Ollama

> **In short:** Ollama is great on your own laptop, but not for serving thousands of users.

Ollama was covered in the Week 6 LLM APIs material as a tool for running models **locally on your own computer**. It's worth revisiting briefly to clarify where it fits alongside the production tools in this page.

The other tools here (vLLM, TensorRT-LLM, SGLang, and so on) are built to serve **many users at once** as efficiently as possible. Ollama's focus is different: it's built for **ease of use on a single personal machine**. It's very simple to install, and one command downloads and runs a model. That makes it excellent for local development, experiments, and personal use. But it's generally **not** the right tool for serving a production application with many simultaneous users.

This is a common point of confusion for beginners. A tool that's excellent for one job isn't automatically right for another. Ollama and vLLM both "run an AI model," but running one for yourself and serving thousands of users are very different jobs. It's like the difference between a home kitchen and a restaurant kitchen: both cook food, but they're built for different scales.

---

## 5. Hugging Face TGI

> **In short:** TGI was an early favourite. For new projects, choose vLLM or SGLang instead.

**TGI** (Text Generation Inference) is Hugging Face's production serving framework. It's worth knowing both its history and its current status.

Historically, TGI was one of the first widely adopted serving engines for language models. It powered some of Hugging Face's own products and helped push the industry toward properly optimized serving, instead of simply calling a model from plain Python code. It integrates closely with the Hugging Face ecosystem of models.

However, there's an important current development to be aware of. Hugging Face moved TGI into **maintenance mode** in December 2025. It now receives only minor bug fixes, not new features, and Hugging Face itself recommends **vLLM or SGLang** for new projects. One practical consequence is that TGI doesn't gain support for newer model architectures, while vLLM and SGLang usually add support soon after new models are released.

An existing, well-tested TGI deployment can keep running, but a new project should generally choose vLLM or SGLang instead. This is also a useful lesson about this field: **tools rise and fall quickly**. Always check current, up-to-date sources before committing to a tool for serious production use.

---

## 6. SGLang

> **In short:** SGLang is strong when many requests start with the same text, as in chat and agents.

**SGLang** is a newer serving framework that has quickly become popular. Its core technique is called **RadixAttention**, which is especially good for a kind of workload that has become very common: **multi-turn conversations, RAG applications, and AI agents**. In all of these, much of the prompt is **repeated** from one request to the next.

Here's the insight. In a multi-turn chat, each new request contains the whole conversation so far, plus one new message. In an agent, each step contains the same system prompt and growing history, plus one new tool result. Most of each new prompt is identical to something the system processed moments ago. RadixAttention **keeps the already-processed results for shared prompt beginnings** (prefixes) and reuses them, so the system doesn't redo the same work from scratch every time.

For example, if 1,000 requests all start with the same 2,000-token system prompt, SGLang can process that system prompt once and reuse the result for all 1,000.

Benchmarks suggest SGLang can outperform vLLM, sometimes by a meaningful margin, on these shared-context workloads. Results vary by workload and hardware, though. For general chat serving, the two are often comparable, and vLLM has added its own prefix caching too.

The takeaway is that SGLang is an especially strong choice for the conversational, RAG, and agent applications covered throughout this course, exactly where lots of prompt content repeats.

---

## 7. LMDeploy

> **In short:** LMDeploy focuses on high throughput, especially for compressed (quantized) models.

**LMDeploy** is a serving and model-compression toolkit from the InternLM project. Its core engine is called **TurboMind**. Its focus is getting the **maximum throughput per GPU**, especially when serving **quantized** models (section 11).

LMDeploy uses its own versions of the techniques in the second half of this page, including its own "persistent batching" (similar to continuous batching, section 8) and its own block-based KV cache management (section 9). In some benchmarks, it has achieved higher throughput than vLLM, especially for 4-bit quantized versions of certain popular model families.

LMDeploy tends to suit teams that want maximum efficiency from **quantized models**. These are models compressed to use much less memory and computation than their originals, in exchange for a small, usually acceptable drop in quality. Like several tools in this page, it represents a trade-off: a team accepts some extra setup and a narrower focus in exchange for top performance in that specific use case.

---

## 8. Continuous Batching

> **In short:** New requests join the batch right away and finished ones leave, so the GPU never waits.

Now for the techniques that make these tools fast. **Continuous batching** (also called **in-flight batching**) is one of the most important. It explains much of why dedicated serving engines are so much faster than a naive approach.

First, the background. As the previous page described, GPUs are at their best when doing the same calculation on lots of data at once. For serving, that means processing many users' requests **together**, in a **batch**.

The complication is that requests arrive at different times and finish at different times. One user wants a one-line answer, while another wants a 2,000-word essay. The older approach, **static batching**, collects a batch of requests, then must wait for **every** request in it to finish before starting the next batch. The GPU ends up waiting on the slowest request, while short requests sit finished and new requests wait in line.

**Continuous batching** works differently:

- New requests **join** the running batch as soon as there's room.
- Finished requests **leave** immediately, freeing their space.
- The batch never waits for everyone to finish together.

Think of a bus versus an escalator. With static batching, the bus waits until every passenger has reached their stop before it returns to pick anyone new up. Continuous batching is like an escalator: people step on and off continuously, and it never stops moving.

This keeps the GPU constantly busy, and it's one of the biggest reasons engines like vLLM are so much more efficient than simply calling a model one request at a time.

---

## 9. KV Cache

> **In short:** The KV cache is the model's saved notes about earlier tokens. It saves time, but uses GPU memory.

The **KV cache** (key-value cache) is working data a language model stores while generating a response. Understanding it explains why GPU memory becomes such a critical limit when serving models.

Without going deep into the math, here's the idea. A model generates its response **one token at a time**. To choose each new token, it needs to look back at **everything** that came before: the whole prompt, plus every token it has generated so far. Recalculating all of that from scratch for every single new token would be hugely wasteful. So the model **saves** certain intermediate values (the "keys" and "values" from its attention calculations) for every previous token, and reuses them. That saved store is the KV cache.

The catch is that the KV cache uses real GPU memory, and it **grows with every token** in the conversation. It grows for every request being served at the same time, too. A long conversation can need hundreds of megabytes, sometimes gigabytes, of KV cache on its own. That's exactly the problem vLLM's PagedAttention (section 1) manages so efficiently, letting one GPU serve more users without running out of memory.

The KV cache also explains, in hardware terms, why **longer conversations and longer responses cost more** to serve: they take more memory, and they hold onto it for longer.

---

## 10. Speculative Decoding

> **In short:** A small model guesses the next few words, and the big model checks them all at once.

**Speculative decoding** is a clever technique for making a model generate its response faster, without changing what it generates.

Normally, a large model must produce its response **one token at a time**, with each token depending on all the ones before it. That step-by-step process is slow, because every single token requires a full pass through the large model.

Speculative decoding adds a **small, fast "draft" model** alongside the large one:

1. The draft model quickly **guesses** the next several tokens, say five.
2. The large model **checks all five guesses at once**, in a single pass.
3. Every guess up to the first wrong one is **accepted**. At the first wrong guess, the large model uses its own token instead.
4. Repeat from there.

The speed-up comes from the fact that checking five tokens in one pass takes about the same time as generating one. When the draft model guesses well, which happens often for predictable text like common phrases or code boilerplate, you get several tokens for roughly the price of one.

It's like a junior writer drafting the next sentence and a senior editor approving it at a glance. That's much faster than the editor writing every word themselves, and the editor still has the final say.

Importantly, when implemented with proper verification, speculative decoding **doesn't change the quality** of the output. The large model still decides every token. In the worst case, when the draft model keeps guessing wrong, you simply gain little speed.

---

## 11. Model Quantization

> **In short:** Quantization stores each number with fewer bits, so the model gets smaller and often faster.

Quantization has come up several times in this page, so here it is as its own topic. **Quantization** means storing a model's parameters using **fewer bits per number** than the original.

Here's the intuition. A model's parameters are normally stored with fairly high precision, commonly 16 bits per number. Quantization converts them to a lower-precision format, such as 8 bits or even 4 bits. It's a bit like rounding 3.14159265 to 3.14: you lose a little precision, but the number stays very close to the original.

The memory savings are easy to see. For a 7-billion-parameter model:

| Precision | Bytes per parameter | Memory for parameters |
|---|---|---|
| 16-bit | 2 | ~14 GB |
| 8-bit | 1 | ~7 GB |
| 4-bit | 0.5 | ~3.5 GB |

The payoff:

- A quantized model takes **much less GPU memory**. A model that needed an expensive data-center GPU might fit on a much cheaper one.
- It often runs **faster**, because there's less data to move around.

The trade-off is a possible **small drop in output quality**. Well-designed quantization methods often achieve big memory and speed savings with only a barely noticeable quality loss, which is why quantization is so widely used. It lets teams run larger, more capable models on more affordable hardware, or serve more users from the same hardware. As always, it's worth testing the quantized model on your own task before relying on it.

---

## 12. AI Serving Optimization

> **In short:** Pick a serving engine that fits your workload, then combine the techniques above.

To finish, let's pull these individual techniques together into one practical picture.

Good serving optimization means **combining** several techniques, not relying on just one:

- **Pick the right serving engine for your workload:**
  - **vLLM:** a strong, well-rounded general-purpose default.
  - **SGLang:** excels when prompts share a lot of content, as in chat, RAG, and agents.
  - **TensorRT-LLM:** the best raw performance on NVIDIA hardware, for teams willing to invest the setup effort.
  - **LMDeploy:** maximum throughput for quantized models.
  - **Ollama:** local development, not production.
- **Quantize where it makes sense,** to cut memory and cost with only a small quality trade-off.
- **Rely on continuous batching and efficient KV cache management** to keep GPUs busy. Modern engines do this for you, which is a big part of why you should use one.
- **Consider speculative decoding** where response speed matters, since it speeds up generation without lowering quality.

The broader takeaway is that serving a model efficiently at scale is an engineering discipline in its own right, and just as important as the prompting, RAG, and agent work covered elsewhere in this course. A brilliant AI application can still feel frustratingly slow, and cost far more than necessary, if the serving layer underneath hasn't been optimized.

So far, we've mostly assumed one GPU, or a few on one machine. The next page looks at what happens when a workload needs **many machines** working together.
