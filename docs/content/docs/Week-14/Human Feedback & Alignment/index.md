---
title: "Human Feedback & Alignment"
description: "Align language models with human preferences using Reinforcement Learning from Human Feedback (RLHF), Direct Preference Optimization (DPO), and safety tuning."
weight: 133
toc: true
---

## The Big Picture First

The previous two pages this week focused on teaching a model new **knowledge, formats, or specialized skills**. This page tackles a different, and arguably more fundamental, question: **how do you teach a model to behave the way people want?** How do you make it helpful, honest, and safe, rather than just good at producing plausible-sounding text?

Instruction tuning, covered in Fine-Tuning Fundamentals, only partly answers this. A model can be instruction-tuned to follow the general shape of a request, and still give answers that are subtly unhelpful, misleading, or occasionally harmful. **Alignment** techniques (RLHF, DPO, and the others in this page) aim to close that remaining gap. They use real human judgment about what "good" looks like to steer the model's behavior.

A useful analogy: instruction tuning is like teaching a new employee **how to do the job**. Alignment is like teaching them **good judgment**: which answers are genuinely helpful, when to be careful, and when to say no.

---

## 1. RLHF

> **In short:** People compare answers, a second model learns their taste, and the main model learns to please it.

**RLHF** stands for **Reinforcement Learning from Human Feedback**. It's one of the key techniques that turned raw language models into the helpful, well-behaved assistants people use today. The name describes the technique piece by piece:

- **Human Feedback:** people judge the model's responses, saying which ones are better.
- **Reinforcement Learning:** a training method where a system learns by **trial and error**, getting a reward for good outcomes and gradually doing more of what earns rewards. It's like training a dog with treats.
- **From:** the rewards are based on that human feedback.

The process works in four steps:

1. **Generate responses.** An instruction-tuned model writes several different responses to the same prompt.
2. **Humans compare them.** Human reviewers look at the responses and rank them from best to worst. For example: "Response B is better than A, and A is better than C."
3. **Train a reward model.** Instead of using these rankings directly, a **separate** model, called a **reward model** (section 4), is trained on them. It learns to **predict** how a human would rate any new response.
4. **Improve the model with reinforcement learning.** The original model is then trained further. Over many rounds of trial and error, it learns to produce responses that the reward model scores highly. In effect, it learns to produce the kinds of responses humans prefer. (Training is also usually constrained so the model doesn't drift too far from its original behavior while chasing high scores.)

Why such a roundabout process? Because of a simple insight: **it's much easier for a person to compare two answers than to write a perfect answer from scratch.** Most of us can easily say which of two essays is better, even if we couldn't write either one ourselves. RLHF uses that easier task, comparison, to teach a model at scale to produce better, more preferred responses, far beyond what humans could achieve by writing every ideal answer by hand.

---

## 2. DPO

> **In short:** DPO learns directly from "this answer is better than that one," with no second model.

**DPO** stands for **Direct Preference Optimization**. It's a newer and much simpler way to achieve broadly the same goal as RLHF.

Here's why it's an improvement in several ways. RLHF needs several separate stages: train a reward model, then run a fairly complex reinforcement learning process. That works, but it's complicated to implement correctly, and it can be **unstable**: training can go wrong in ways that are hard to diagnose.

DPO's key insight is that you can **skip the reward model entirely**. Using some clever math, DPO takes the same human preference data (pairs of responses, with one marked as preferred) and uses it to **directly** adjust the model in a single, simpler training step. In plain terms, for each pair, it nudges the model to make the preferred response more likely and the rejected one less likely.

| | RLHF | DPO |
|---|---|---|
| Separate reward model needed? | Yes | No |
| Training steps | Several (reward model, then reinforcement learning) | One |
| Complexity | Higher | Lower |
| Stability | Can be tricky | Generally more stable |
| Compute needed | More | Less |

DPO often reaches comparable quality for many practical uses. Because of these advantages, it has become a popular default, especially for teams fine-tuning open models, and in many cases it now replaces traditional RLHF. Both remain in active use, though, and the right choice depends on a team's circumstances and resources.

---

## 3. Preference Optimization

> **In short:** It's easier to pick the better of two answers than to write a perfect one. These methods use that.

**Preference optimization** is the umbrella term that covers RLHF, DPO, and related techniques. It means adjusting a model's behavior using **human preferences, expressed by comparing responses**, rather than using single "correct answer" examples like the fine-tuning datasets in the first page this week.

Why use comparisons? Because for many tasks, there **isn't** one single correct answer. Think of a request for a short story, a friendly email, or a balanced take on a complex topic. There are many good answers and many bad ones, but no one "right" one. It's much more practical to ask a person "which of these do you prefer?" than to pretend there's one correct answer to train on.

Here's what a single piece of preference data looks like:

```json
{
  "prompt": "Explain what a VPN is to my grandmother.",
  "chosen": "A VPN is like a private tunnel for your internet. Normally, what you do online travels along a public road where others could peek in. A VPN wraps it in a secure tunnel so it stays private.",
  "rejected": "A VPN establishes an encrypted tunnel using protocols such as IPsec or WireGuard to route traffic through a remote endpoint."
}
```

Both answers are technically correct, but the first is clearly better **for this request**. That's the kind of judgment preference data captures.

Beyond RLHF and DPO, this family includes several newer variations, such as **IPO**, **KTO**, and **ORPO**. Each uses preference data in a slightly different way. For example, KTO can learn from simple thumbs-up or thumbs-down ratings on single responses, rather than needing pairs. Another related idea is **RLAIF** (Reinforcement Learning from **AI** Feedback), where a capable AI model, guided by a written set of principles, provides some of the preference judgments, supplementing human reviewers and making feedback cheaper to collect at scale.

**When a program can judge.** For maths and code, you don't need anyone's opinion: run the tests, or compare the final number. Training with such **verifiable rewards** is how many reasoning models (Week 6) are made, often with a method called **GRPO** (Group Relative Policy Optimization):

1. The model writes several answers to the same question, for example eight.
2. A checker scores each one: right or wrong.
3. Answers that beat the **group's average** are reinforced, and the others are discouraged.

No separate reward model is needed, which makes it simpler than classic RLHF. DeepSeek made it widely known with its R1 model. The weak point is the checker. If a test can be passed by cheating, the model will find out how. That's called **reward hacking**.

The preference methods above all share the same goal: using judgments about which responses are better to steer a model's behavior, at scale.

---

## 4. Reward Models

> **In short:** A reward model gives each answer a score, standing in for a human reviewer.

Reward models came up in the RLHF section. They deserve their own section, because they're so central to how RLHF works.

A **reward model** is a separate AI model that takes a **prompt and a response** as input, and outputs a **single score** for how good that response is. In effect, it learns to predict how a human reviewer would rate the response, based on many examples of real human comparisons.

Why have a separate model instead of always asking humans? **Scale.** RLHF training needs to score an enormous number of responses, often millions. Having a person judge every one would be impossibly slow and expensive. A reward model is trained **once**, on a manageable amount of human preference data, and can then score vast numbers of new responses quickly and cheaply. It's an automated stand-in for human judgment.

Because everything else in RLHF depends on it, the **reward model's quality matters enormously**. If it learns a subtly wrong idea of what "good" means, the final model will learn that same flaw, at scale. A classic example is that reward models can learn to **favor longer answers**, simply because longer answers often look more thorough to reviewers. The model being trained then learns to pad its answers with unnecessary length. More generally, when a model finds ways to score highly on the reward model without actually being better, that's called **reward hacking**. Guarding against it is a constant concern in RLHF.

---

## 5. Human Feedback Collection

> **In short:** Good feedback needs the right reviewers, clear rules, and fair treatment of those people.

**Human feedback collection** is the practical work of gathering the human judgments that RLHF, DPO, and the rest of the preference family depend on. It involves several important considerations:

- **Choosing the right reviewers.** Reviewers need expertise relevant to the task. Judging whether medical advice is correct needs people with medical knowledge. Judging code needs programmers.
- **Writing clear guidelines.** Reviewers need to know exactly what to judge, such as helpfulness, accuracy, safety, and tone, and how to weigh them against each other. Without clear guidelines, each person applies their own personal standard, and the data becomes inconsistent.
- **Keeping reviewers consistent.** Large projects use many reviewers. Making sure they all apply broadly the same standards is a real challenge. A common check is to have several people rate the same examples, and measure how often they agree.

There's also an important **ethical** side, connecting to the AI ethics material from the Week 12 governance page. Human reviewers are real people. Teams doing this work have a responsibility to **pay them fairly**, and to **protect them** from excessive exposure to disturbing or harmful content. That kind of content often comes up in safety work (next section), where reviewers must read harmful requests and responses in order to judge them.

---

## 6. Safety Alignment

> **In short:** Teach the model to avoid real harm, without refusing normal requests.

**Safety alignment** is a specific and especially important use of the techniques in this page. It focuses on teaching a model to **reliably avoid harmful, dangerous, or inappropriate output**. It connects directly to the guardrails material from Week 10 and the security material from Week 12. Guardrails add protection **around** a model, while safety alignment builds better judgment **into** the model itself. Real systems use both.

The same RLHF and DPO techniques can be used with **safety** as the goal. Reviewers judge responses not just for helpfulness, but for questions like:

- Does the model appropriately decline genuinely harmful requests?
- Does it avoid giving out dangerous information, such as instructions for causing serious harm?
- Does it handle sensitive topics, such as health, self-harm, or personal crises, with appropriate care?

There's a real tension here, and it's important to be honest about it:

- **Too cautious:** a model that refuses legitimate requests out of excessive caution becomes frustrating and less useful. For example, it might refuse to explain how a common medication works because it mentions "dosage," or refuse to help write a crime novel.
- **Not cautious enough:** a model that goes along with genuinely harmful requests can cause real harm.

Finding the right balance is difficult and ongoing. The AI industry keeps refining its approach, and this problem has never been solved once and for all.

---

## 7. Model Alignment

> **In short:** Alignment means the model does what people actually want, not just what sounds likely.

**Model alignment** is the broadest term in this page. It's the umbrella that RLHF, DPO, preference optimization, and safety alignment all sit under.

At its core, alignment means making sure an AI system's **goals and behavior match what people actually want and value**. The risk alignment guards against is a model that optimizes for something narrower or different, something that looks similar on the surface but isn't what people really intended.

Here's why this is a real issue. A model's original pretraining goal is simply: **"predict the next word."** That goal, on its own, has nothing to do with being helpful, honest, or safe. A model trained only on it can become extremely good at producing convincing text, including confident-sounding nonsense, or text that imitates the worst parts of the internet, because that is also "likely text."

The whole alignment process, with instruction tuning, then RLHF or DPO, then safety alignment, is the effort to close this gap. It takes a model that is already extremely capable at predicting text, and shapes that raw ability toward being **helpful, honest, and harmless**, in ways that reflect real human values and intentions.

---

## 8. Evaluation Pipelines

> **In short:** After alignment, check three things: more helpful, safer, and not worse at anything else.

AI evaluation has come up throughout this course, especially in Week 10, and in the Fine-Tuning Fundamentals page this week. In the context of alignment, an **evaluation pipeline** is a systematic, repeatable process for checking whether an alignment effort actually worked.

A good pipeline checks several things together:

- **Helpfulness:** did the model actually get more helpful? This uses held-out test prompts, scored by humans or by an LLM judge (the evaluation methods from Week 10).
- **Safety:** did its safety behavior actually improve? This uses dedicated sets of adversarial test prompts, connecting to the red teaming material from Week 12. It should also check **over-refusal**: does the model now wrongly refuse harmless requests?
- **No unintended damage:** critically, did alignment accidentally make the model **worse** at things it used to do well, such as coding, math, or factual accuracy? This side effect is sometimes called the **"alignment tax"**: improvements in safety or helpfulness that come at a cost to raw capability elsewhere.

Running these checks **regularly throughout** the alignment process, not just once at the end, lets a team catch problems early. This is the same idea as the CI/CD and regression testing practices from the Week 10 LLMOps material, applied to alignment.

---

## 9. Benchmarking

> **In short:** Benchmarks are shared exams for models. They're useful, but a high score isn't the whole truth.

**Benchmarking** means testing a model on **standardized, widely recognized tests**, so its results can be compared fairly with other models. The alternative is every team testing its own way, which makes comparisons meaningless.

There are a few broad kinds of benchmarks:

- **General knowledge and reasoning:** for example, **MMLU**, which tests knowledge across dozens of academic subjects.
- **Specific skills:** for example, **HumanEval** for writing code, or **GSM8K** for grade-school math word problems.
- **Safety and alignment:** for example, how reliably a model refuses harmful requests, how truthful it is, or how much bias it shows.

The value of benchmarks is **comparability**. A shared yardstick lets the whole industry compare models, and lets a single team track its own model's progress over time. It's similar in spirit to how the OWASP Top 10 list (from the Week 12 security material) gives security teams a shared vocabulary.

But benchmarks have real limits. A model can be tuned to score well on a specific benchmark without actually getting better in real use. This is called **benchmark gaming** or **benchmark overfitting**. Sometimes benchmark questions also leak into a model's training data, so the model has effectively seen the answers in advance (called **contamination**). It's like a student who memorizes the answers to a well-known practice exam: a great score, but not real understanding.

That's why careful teams combine standard benchmarks with their own **task-specific evaluations**, built from realistic examples of how their model will actually be used.

---

## 10. Fine-Tuned Model Deployment

> **In short:** Release a fine-tuned model slowly, watch it, and record exactly how it was made.

Once a model has been fine-tuned, aligned, evaluated, and benchmarked, it still has to be **deployed**: made available for real use. This connects to the serving material from Week 13.

A few things are specific to deploying a fine-tuned model:

- **How to serve LoRA adapters.** If the model was fine-tuned with LoRA (previous page), there are two options:
  - **Merge** the adapter into the base model permanently, creating one combined model. This is simple to serve and runs at full speed.
  - **Keep them separate** and apply the adapter at request time. This lets **one** shared base model serve **many** different adapters at once, for example a different adapter for each customer or task. Serving engines such as vLLM support this ("multi-LoRA serving"), and it's much cheaper than running a separate full model for each.
- **Rolling out carefully.** Release the new model gradually, using the canary deployment ideas from the Week 5 advanced deployment strategies material. Compare it against the previous model on real traffic before switching everyone over.
- **Ongoing monitoring.** Set up monitoring for the newly fine-tuned model (Week 10 observability). Some problems only show up once the model meets real, live traffic, which is far more varied than any test set.
- **Version tracking.** Record which base model, which dataset, and which training settings produced the deployed model, using a model registry (Week 10 LLMOps). That way, any behavior can be traced back to its source, and the team can roll back if needed.

---

## 11. Continuous Improvement

> **In short:** Alignment is a loop: release, watch, collect feedback, train again.

Finally, **continuous improvement** ties this page together.

Alignment is **never a one-time, finished task**. Once an aligned model is live, real users will inevitably bring situations that training and evaluation never anticipated: new kinds of questions, new ways of phrasing requests, and new attempts at misuse.

So alignment becomes a **cycle**:

1. **Deploy** the model.
2. **Monitor** how it behaves in real use (Week 10 observability and failure analysis).
3. **Collect feedback**, both from users (thumbs-up and thumbs-down ratings, complaints) and from reviewing failures.
4. **Turn that feedback into new training data**, such as new preference pairs and new safety examples.
5. **Re-train, re-evaluate, and re-deploy.**
6. Repeat.

This cycle connects to almost every major theme of the course so far: **building** a system well, **operating** it reliably (LLMOps), **securing** it (security and red teaming), **running** it on efficient infrastructure, and **refining** its behavior over time (this week). You'll see the same feedback-loop idea again in Week 16, applied to whole AI products.

The key takeaway: building a good, responsible AI system is never a single achievement. It's an ongoing discipline of learning, improving, and re-aligning the system's behavior with real human needs and values, over time.

---

## Putting It All Together

Here's how the pieces of alignment fit together:

| Concept | In one line |
|---|---|
| RLHF | Humans compare responses → train a reward model → reinforce high-scoring behavior |
| DPO | Use the same comparisons to adjust the model directly, with no reward model |
| Preference optimization | The family of methods that learn from "this is better than that" |
| Reward model | An automated stand-in for human judgment (watch out for reward hacking) |
| Feedback collection | Expert reviewers, clear guidelines, consistency, and fair treatment |
| Safety alignment | Avoid harm without refusing legitimate requests |
| Evaluation and benchmarks | Check helpfulness, safety, and the "alignment tax," beyond benchmark scores |
| Deployment and improvement | Serve carefully, monitor, and keep improving in a cycle |

You've now seen how to change a model: fine-tuning it for new skills, doing so affordably with PEFT, and aligning it with what people actually want. Next, in **RAG vs Fine-Tuning & Knowledge Distillation**, we answer the practical question of which approach to use when, and see how to pass a large model's skills on to a small, cheap one.
