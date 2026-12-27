---
title: "Fine-Tuning Fundamentals"
description: "Master transfer learning, supervised instruction tuning, dataset curation, and evaluation strategies for customizing foundation models."
weight: 131
toc: true
---

## The Big Picture First

Throughout most of this course, we've treated the language model as a **fixed, unchanging thing**. You connect to it through an API, prompt it cleverly, and build tools and RAG systems around it, but you never change the model itself.

**Fine-tuning** is different. It means actually changing the model, by adjusting its internal learned numbers, so that it behaves differently in every future conversation, without needing to be told again in each prompt.

A useful way to compare prompting and fine-tuning:

- **Prompting** is like giving someone detailed instructions right before each task. It works, but you have to repeat the instructions every single time.
- **Fine-tuning** is like training and coaching that person over time, until the new behavior becomes a natural part of how they work, with no reminders needed.

This week has four pages:

1. **Fine-tuning fundamentals** (this page): what fine-tuning is, and the full process of doing it.
2. **Parameter-efficient fine-tuning (PEFT):** techniques like LoRA that make fine-tuning affordable.
3. **Human feedback & alignment:** teaching a model to behave the way people actually want.
4. **RAG vs fine-tuning & knowledge distillation:** choosing the right approach, and teaching a small model to copy a large one.

---

## 1. Transfer Learning

> **In short:** Don't start from zero. Take a model that already knows a lot and teach it a bit more.

**Transfer learning** is the idea that makes fine-tuning possible, so it's worth understanding first. Instead of training a brand-new model from scratch for every new task, you **start with a model that has already learned a lot**, and adapt that existing knowledge to your new purpose.

The reasoning is intuitive. When a large language model is first trained, it doesn't just learn to answer particular questions. Along the way, it learns a huge range of general, reusable things: how grammar and language work, general facts about the world, how to reason through a problem, and how to follow instructions. Much of that general knowledge is useful for all sorts of specific tasks, even ones the model never directly trained on. Transfer learning means **building on that existing knowledge**, rather than throwing it away and starting from zero.

Think of hiring an experienced accountant to work at your company. You don't teach them arithmetic or accounting from scratch. They already know all that. You just teach them **your** company's specific systems and conventions. That's transfer learning.

This matters enormously because training a large language model from scratch is extraordinarily expensive. It can take thousands of GPUs running for weeks or months (the infrastructure from Week 13), plus trillions of words of training text. Fine-tuning is transfer learning applied to language models. It takes an already-trained model and adapts it further, using a tiny fraction of the data and computing power.

---

## 2. Fine-Tuning Fundamentals

> **In short:** Fine-tuning continues a model's training on your own examples, so its behavior changes.

Now let's be specific. **Fine-tuning** means taking an already-trained language model and **continuing its training** on a smaller, focused dataset, chosen to push the model's behavior in a particular direction.

Here's what's physically happening. A model's entire "knowledge" and "behavior" is stored in an enormous number of internal numbers, called **parameters** or **weights**. A 7-billion-parameter model has 7 billion of them. During the model's original training, these numbers are adjusted over and over, using vast amounts of text, until the model becomes good at predicting text. Fine-tuning starts from those already-adjusted numbers and **nudges them a little further**, using your own focused dataset. That shifts the model's behavior in your chosen direction, while keeping the broad knowledge and ability it already has.

Why fine-tune, instead of just using good prompts, which we've spent much of this course discussing? A few good reasons:

- **Consistent style and tone.** For example, always answering in your brand's voice. Fine-tuning can do this more reliably than a prompt, especially across long conversations.
- **Consistent output format.** For example, always producing a specific JSON structure, without repeating formatting instructions in every prompt.
- **Better performance on a narrow task.** For example, classifying support tickets into your company's 40 specific categories. Fine-tuning can make a model noticeably better at a specialized task than the general-purpose original.
- **Shorter prompts, and often a smaller model.** Once the behavior is built in, you don't need long instructions in every request, and a small fine-tuned model can sometimes match a much larger general one on your specific task. That saves cost and time.

An important thing fine-tuning is **not** good at is reliably teaching a model **new facts**, especially facts that change often. For that, RAG (Week 7) is usually the better tool. There's more on this in the domain adaptation section below.

---

## 3. Instruction Tuning

> **In short:** Instruction tuning teaches a "predict the next word" model to follow requests.

**Instruction tuning** is a specific type of fine-tuning, and it's the kind that turned raw language models into the helpful, conversational assistants we use today.

Here's the distinction. A model's first stage of training, called **pretraining**, mostly teaches it to **predict the next word** across enormous amounts of general text from the internet and other sources. A model trained only this way (often called a **base model**) is very good at producing fluent, plausible-sounding text. But it isn't trained to be **helpful**, to **follow instructions**, or to behave like an assistant.

Instruction tuning fills that gap. The model is further trained on a large collection of examples, each showing an instruction or question paired with a good, helpful response.

The effect is dramatic. Ask a base model "Explain photosynthesis," and it might reply with:

> Explain cellular respiration. Explain the water cycle. Explain the nitrogen cycle.

That's because, on the internet, a line like that is often followed by more lines like it, for example in a list of homework questions. An instruction-tuned model understands that "Explain photosynthesis" is a **request**, and actually explains photosynthesis.

This change, from a text predictor into a helpful assistant, comes largely from instruction tuning, combined with the alignment techniques covered in the third page this week.

---

## 4. Domain Adaptation

> **In short:** Domain adaptation makes a model comfortable in one field, such as law or medicine.

**Domain adaptation** is fine-tuning aimed at making a model better within a **specialized field**, such as law, medicine, or finance, or within one company's own terminology and ways of working.

Here's the problem. A general-purpose model is trained on broad text from across the internet. It knows a little about almost everything, but may lack depth in any one specialized area. Asked to draft a legal contract, it may not follow the specific conventions, terms, and style real legal documents require. Domain adaptation fixes this by fine-tuning the model on text from the target field. For example, fine-tuning on thousands of real contracts improves the model's fluency with legal language and conventions.

It's important to understand how this differs from RAG (Week 7):

| | RAG | Domain adaptation (fine-tuning) |
|---|---|---|
| What it changes | What information the model **sees** for each question | How the model **itself** behaves |
| Best for | Specific facts, up-to-date information, citing sources | Style, tone, terminology, format, specialized skills |
| Updating it | Just add or edit documents | Retrain the model |

In practice, the two are often **combined**. Domain adaptation gives the model fluency and the right style in a specialized field, while RAG supplies the specific, current facts each question needs. A useful rule of thumb: **fine-tune for behavior, retrieve for knowledge.**

---

## 5. Dataset Preparation

> **In short:** Your examples are the lesson, so good examples matter more than many examples.

**Dataset preparation** is the practical work of assembling the examples used to fine-tune a model. It's worth knowing upfront that this is often the **most time-consuming** part of a fine-tuning project, and arguably the most important.

A fine-tuning dataset is usually a large set of individual examples. Each one pairs an **input** (such as a question or instruction) with the **desired output** you want the model to learn to produce. Datasets are commonly stored as JSONL files, with one example per line:

```jsonl
{"messages": [{"role": "user", "content": "My order hasn't arrived and it's been 10 days."}, {"role": "assistant", "content": "I'm sorry your order is late. Could you share your order number? I'll check its status right away."}]}
{"messages": [{"role": "user", "content": "How do I reset my password?"}, {"role": "assistant", "content": "You can reset it from the login page: click 'Forgot password', enter your email, and follow the link we send you."}]}
```

The quality of these examples matters enormously. A model fine-tuned on well-written, consistent, accurate examples learns to produce well-written, consistent, accurate outputs. A model fine-tuned on sloppy or error-filled examples learns to reproduce those same problems.

Good dataset preparation balances three things:

- **Representativeness.** The examples should cover the full range of situations the model will actually face once deployed, not just a narrow slice. If real users sometimes write angry messages, include angry messages.
- **Diversity.** A wide variety of phrasings and scenarios helps the model learn the general pattern, instead of memorizing a few specific examples.
- **Enough volume.** Fine-tuning needs far less data than original training. Often hundreds to a few thousand high-quality examples is enough for a focused task. But you still need enough for the model to learn the real pattern, rather than picking up quirks from a collection that's too small.

---

## 6. Dataset Cleaning

> **In short:** Remove duplicates, errors, and personal data before training. Garbage in, garbage out.

**Dataset cleaning** is closely related to preparation, but it's a separate step. It focuses on **finding and fixing or removing problems** in a dataset, rather than assembling it.

This step matters because of a well-known principle in data work: **"garbage in, garbage out."** If a fine-tuning dataset contains factual errors, inconsistent formatting, duplicates, or off-topic examples, the fine-tuned model will tend to reproduce exactly those problems.

Good dataset cleaning involves several practical tasks, using the data cleaning skills from Week 2:

- **Removing duplicates.** The same (or nearly the same) example repeated many times makes the model over-emphasize that one pattern, compared with other equally important ones.
- **Fixing formatting inconsistencies.** All examples should follow the same structure. Otherwise, the model may learn the random formatting differences instead of the actual lesson.
- **Removing incorrect or low-quality examples.** A careful manual or automated review should catch wrong or misleading examples before they shape the model's behavior.
- **Removing sensitive data.** Personal information, such as customer names, emails, and phone numbers, should be removed or masked, because models can memorize and later repeat their training data. This connects to the data privacy material from Week 12.
- **Checking for bias.** Following the bias and fairness ideas from the Week 12 governance material, a dataset that consistently favors certain perspectives, or under-represents certain groups, will tend to produce a similarly biased model.

---

## 7. Tokenization for Training

> **In short:** Always use the base model's own tokenizer and chat format.

Tokenization came up in Week 6, in the context of token usage and API costs. It plays an important role during fine-tuning too.

Recall that **tokenization** breaks text into smaller pieces (tokens), each mapped to a number, because models work with numbers rather than raw text. During fine-tuning, every example in your dataset must be converted into tokens, using **exactly the same tokenizer** the base model was originally trained with.

A few practical considerations matter during training:

- **Use the matching tokenizer.** The model's existing knowledge is built around one specific tokenization scheme. Using a different tokenizer, or even a slightly mismatched version, is like suddenly changing what every word means. The model's learned knowledge stops lining up with its inputs. (Libraries such as Hugging Face Transformers load the matching tokenizer for you, which is the safest approach.)
- **Respect the sequence length limit.** Each example must fit within the model's maximum length, its context window (Week 6). Examples that are too long must be **truncated** (cut off), which can lose important content. In a batch, shorter examples are **padded** (filled out with special blank tokens) to the same length.
- **Mark which part is input and which is output.** The training process needs to know which tokens are the **prompt**, which the model should read, and which are the **response**, which the model should learn to produce. Typically, the model is only trained on the response tokens, so it learns to answer, rather than to imitate user questions. **Chat templates** (special formatting that marks each user and assistant turn) handle this, and the template must match the one the base model expects.

---

## 8. Hyperparameter Tuning

> **In short:** Hyperparameters are the settings you choose before training starts, such as the learning rate.

**Hyperparameters** are the settings that control **how the training process runs**. They're different from the model's **parameters** (the learned weights described in the Fine-Tuning Fundamentals section). Parameters are learned during training. Hyperparameters are the knobs a person sets **before** training starts.

A few especially important ones:

- **Learning rate:** how big a step the training takes each time it adjusts the model's parameters. Think of it like the length of your stride when walking toward a destination. Too large, and you keep overshooting it, so training becomes unstable. Too small, and it takes forever to get there. Fine-tuning usually uses a fairly small learning rate, because the model is already close to where you want it, and large steps could damage what it already knows.
- **Epochs:** how many times training goes through the whole dataset. Too few, and the model may not learn the pattern well enough. Too many, and the model risks **overfitting**: memorizing the specific training examples instead of learning the general pattern. An overfitted model does great on its training examples but poorly on anything new, like a student who memorized last year's exam answers instead of understanding the subject.
- **Batch size:** how many examples are processed together before the model's parameters are updated. Larger batches give smoother, more stable updates, but need more GPU memory.

Finding a good combination is as much an art as a science. No single set of values works for every situation. It usually takes several training runs with different settings, compared carefully using the evaluation methods in section 11.

---

## 9. Training Pipelines

> **In short:** A training pipeline takes you from clean data to a saved model, step by step.

A **training pipeline** is the complete sequence of steps that takes a prepared dataset all the way to a finished, fine-tuned model. It connects all the pieces in this page into one system, much like the ML pipelines from Week 3.

A typical training pipeline includes these stages:

1. **Data loading and preprocessing.** Load the cleaned dataset and tokenize it, as described above.
2. **The training loop.** This is the heart of training, repeated many times:
   - Feed a batch of examples through the model.
   - Measure how far the model's outputs are from the desired outputs, using a **loss function** (a formula that turns "how wrong was the model?" into a single number, where lower is better).
   - Adjust the model's parameters slightly, in the direction that reduces the loss.
3. **Regular evaluation.** Every so often, check how well the model is doing on held-out data it hasn't trained on (section 11).
4. **Saving the model.** Save the finished fine-tuned model, ready to deploy.

Well-built pipelines also include reliability safeguards, such as automatically saving progress along the way (model checkpoints, next section) and recovering from failures without restarting from scratch. This is the same concern discussed in the Ray Train section of the Week 13 Distributed AI Infrastructure page. Tools such as Hugging Face's Transformers and TRL libraries provide ready-made training pipelines, so most teams don't need to write the training loop themselves.

---

## 10. Model Checkpoints

> **In short:** A checkpoint is a save point. You can return to it if training fails or gets worse.

A **model checkpoint** is a saved snapshot of a model's state at a particular point during training. It lets a team go back to that point later, instead of always starting training from the very beginning. It's like a save point in a video game.

Checkpoints matter for two main reasons:

- **Protection against failures.** Training runs can take hours or days, and things go wrong: a machine crashes, or an error occurs. With regular checkpoints, you resume from the most recent one, instead of losing all progress.
- **Picking the best version.** As the hyperparameter section explained, training too long can make a model **worse**, through overfitting. If you save checkpoints at different points, you can compare them and pick whichever performed best on held-out data, not just whichever came last.

Teams typically save checkpoints at regular intervals, such as after every epoch, or every few hundred training steps. Each checkpoint can be large (for a full model, a complete copy of all its parameters), so teams balance how often they save against storage costs, often keeping only the most recent few plus the best one.

---

## 11. Evaluation Metrics

> **In short:** Test on examples the model never saw, and compare it with the original model.

AI evaluation was covered in depth in Week 10, mainly for deployed systems. Here, **evaluation metrics** are the measurements used to judge how well a model is doing **during and right after fine-tuning**.

A few practices matter especially:

- **Hold out validation data.** Set aside part of your dataset (often 10–20%) and **never train on it**. Use it afterward to test the model on examples it hasn't seen. This shows whether the model learned the general pattern, or just memorized its training examples (overfitting).
- **Watch training loss and validation loss together.** Training loss measures how well the model fits its training data. Validation loss measures how well it does on the held-out data. If training loss keeps falling while validation loss starts **rising**, the model has begun overfitting. That's your signal to stop, or to use an earlier checkpoint.
- **Use task-specific metrics.** The right measurement depends on the task. A classification model can be measured with **accuracy** (the percentage of correct labels). A text-generation model needs richer quality evaluation, such as human review or an LLM judge, as discussed in the Week 7 RAG evaluation and Week 10 evaluation material.
- **Compare against the original model.** Always check that the fine-tuned model actually beats the base model (and a well-prompted base model) on your task. Otherwise, fine-tuning wasn't worth it.

The core point, repeated throughout this course: **you can't know whether fine-tuning succeeded without measuring it properly.** A team that just tries a few examples and goes with a gut feeling risks deploying a model that didn't learn what it was meant to, or that picked up an unintended problem, such as overfitting or bias, that nobody checked for.

---

## 12. Training Optimization

> **In short:** These tricks make training need less memory, less time, and less money.

**Training optimization** is the collection of techniques that make fine-tuning faster, cheaper, and more memory-efficient. It connects closely to the GPU and infrastructure material from Week 13.

A few especially important techniques:

- **Mixed precision training:** using lower-precision numbers, such as 16-bit instead of 32-bit, for most of the training calculations, while keeping higher precision where it matters for accuracy. This roughly halves memory use for those calculations and lets the GPU's tensor cores work much faster, usually with no noticeable loss in quality. It's related to quantization from Week 13, but different. Quantization compresses a model's **stored** numbers, while mixed precision changes the number format used **during training calculations**.
- **Gradient accumulation:** a way to get the effect of a large batch size even when a large batch won't fit in GPU memory. The model processes several small batches one at a time, adds up their updates, and only then applies them all together. For example, four batches of 8 examples act like one batch of 32.
- **Parameter-efficient fine-tuning (PEFT):** the most important approach of all. Instead of updating **every** one of a model's billions of parameters, techniques such as **LoRA** (Low-Rank Adaptation) train only a small number of extra parameters, and keep the original model frozen. This dramatically cuts the memory and computation needed, often with results close to updating the whole model.

Given how expensive GPUs are, these techniques often make the difference between fine-tuning being affordable for a small team and being completely out of reach. PEFT is so important that it gets the whole next page.

---

## Putting It All Together

Here's the full fine-tuning process this page walked through:

1. **Decide whether to fine-tune at all.** Fine-tune for behavior (style, format, specialized skills). Use RAG for facts.
2. **Start from a good pretrained model.** That's transfer learning.
3. **Prepare and clean a high-quality dataset.** This is usually the biggest job, and the most important one.
4. **Tokenize correctly,** with the base model's own tokenizer and chat template.
5. **Choose hyperparameters,** with a small learning rate, a sensible number of epochs, and a batch size that fits in memory.
6. **Run a training pipeline,** saving checkpoints along the way.
7. **Evaluate on held-out data,** watch for overfitting, and compare against the base model.
8. **Optimize** with mixed precision, gradient accumulation, and, above all, PEFT.

The next page dives into PEFT: how techniques like LoRA and QLoRA make fine-tuning possible on modest, affordable hardware.
