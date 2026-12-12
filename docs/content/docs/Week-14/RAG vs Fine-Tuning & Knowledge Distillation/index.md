---
title: "RAG vs Fine-Tuning & Knowledge Distillation"
description: "Choose between prompting, RAG, and fine-tuning, and use knowledge distillation to move large-model skills into small, affordable models."
weight: 134
toc: true
---

## The Big Picture First

You now know several ways to make a model work better for you: prompting (Week 6), RAG (Week 7), and fine-tuning (this week). This page answers the question every team asks next: **which one should we use?**

It then covers **knowledge distillation**, a way to pass the skills of a large, expensive model on to a small, cheap one.

A helpful analogy is preparing someone for a new job:

| Approach | At work |
|---|---|
| **Prompting** | Giving clear instructions |
| **RAG** | Giving them the company handbook to look things up in |
| **Fine-tuning** | Sending them on a training course |
| **Distillation** | Having a senior expert train a junior to do one job very well |

You wouldn't send someone on a six-month course so they can tell you today's opening hours. You'd give them the timetable. That's most of this page in one sentence.

---

## 1. Knowledge or Behavior?

The most useful question is: **is the model missing knowledge, or behaving the wrong way?**

| Symptom | What's missing | Best first fix |
|---|---|---|
| "It doesn't know our refund policy" | Knowledge | **RAG** |
| "Its information is out of date" | Knowledge | **RAG** |
| "It must show its sources" | Knowledge you can trace | **RAG** |
| "It ignores our format 1 time in 10" | Behavior | Better prompt, structured outputs, then **fine-tuning** |
| "It doesn't sound like our brand" | Behavior | Prompt with examples, then **fine-tuning** |
| "It's good, but too slow and expensive" | Efficiency | Smaller model, then **distillation** |

The short version to remember:

> **RAG changes what the model can see. Fine-tuning changes how the model behaves.**

---

## 2. RAG vs Fine-Tuning

| | RAG | Fine-tuning |
|---|---|---|
| **Best for** | Facts, especially ones that change | Style, format, and specialized tasks |
| **Updating** | Change the document: ready in minutes | Prepare data and train again |
| **Sources** | Can cite them | Can't say where an answer came from |
| **Access control** | Filter documents per user | Everyone gets everything the model learned |
| **Deleting data** | Delete the document | Very difficult: usually means retraining |
| **Cost up front** | A search pipeline | Training data, GPU time, and evaluation |
| **Cost per request** | Higher: extra text in every prompt | Can be lower: shorter prompts, smaller model |
| **Speed** | Adds a search step | No search step |
| **Hallucination** | Reduced, if search works well | Not reliably reduced for facts |

### Why fine-tuning is a poor way to add facts

It seems natural: "Train it on our documents, and it will know them." In practice:

- Models learn facts unreliably from a few examples, and may blend them together.
- The facts are out of date as soon as a document changes.
- It can teach the model to answer confidently about things it doesn't really know.

### Using both

They combine well. A support assistant might be **fine-tuned** to write in the company's style and follow its process, while **RAG** supplies the current policies. You can also fine-tune a model to use retrieved documents better, for example to say "I don't know" when they don't contain the answer.

---

## 3. A Decision Path

Start with the cheapest option, and move on only when your evals (Week 10) show you need to:

```text
1. Write a better prompt, with a few examples
        │ still not good enough?
        ▼
2. Is it missing facts? ──yes──► add RAG
        │ no, it's the behavior
        ▼
3. Try structured outputs, or a stronger model
        │ still not good enough?
        ▼
4. Do you have hundreds of good examples and a way to measure? ──no──► collect them first
        │ yes
        ▼
5. Fine-tune (start with LoRA)
        │ quality is good, but it's too slow or expensive?
        ▼
6. Distill into a smaller model
```

**What about very long context windows?** If all your documents fit in the window, simply including them, with prompt caching, can be easier than RAG. It stops working well when the collection is large, changes often, or has different access rules for each user.

Two more techniques you may hear about:

- **Continued pre-training:** more training on a large amount of raw domain text, such as legal or medical documents. Powerful, but expensive.
- **Model merging:** combining the weights of several fine-tuned models. Cheap to try, with unpredictable results.

---

## 4. What Is Knowledge Distillation?

**Knowledge distillation** trains a small **student** model to imitate a large **teacher** model.

```text
 many inputs ──► large teacher ──► high-quality outputs ──► train small student
                 (slow, costly)                              (fast, cheap)
```

Why would a small model do so well? Because a huge model knows poetry, chemistry, and forty languages, and **your** task is sorting support tickets. The student only has to learn that one thing.

Suppose the teacher costs $10 per 1,000 requests and the student costs $0.50. At a million requests a month, that's **$10,000 versus $500**. (The prices are invented for the example.)

| | Teacher | Student |
|---|---|---|
| **Size** | Large | Small |
| **Skills** | Broad | Good at one task |
| **Speed and cost** | Slow, expensive | Fast, cheap |
| **Can run on a phone or laptop** | ❌ | ✅ Often |

---

## 5. Types of Distillation

| Type | The student learns from | You need |
|---|---|---|
| **Response-based** | The teacher's final **answers** | Only the teacher's outputs. The most common with LLMs |
| **Logit-based** (the classic form) | The teacher's full **probabilities** | Access to the model's internals, and usually the same tokenizer |
| **Feature-based** | The teacher's **internal layers** | Full access to both models |
| **Reasoning** | The teacher's **step-by-step solutions** | A teacher whose reasoning you may use |

### Soft labels: the clever part

A normal label says only "this is a cat." A teacher's probabilities say much more:

```text
Hard label:    cat 1.00    dog 0.00    car 0.00
Teacher says:  cat 0.80    dog 0.19    car 0.01
```

The second version also teaches that this cat looks **a bit like a dog and nothing like a car**. These are called **soft labels**, and the extra information helps a student learn from fewer examples.

A **temperature** makes those small differences easier to see:

```python
import math

def softmax(scores, temperature=1.0):
    exps = [math.exp(s / temperature) for s in scores]
    return [round(e / sum(exps), 2) for e in exps]

teacher_scores = [5.0, 3.0, 0.0]                  # cat, dog, car
print(softmax(teacher_scores))                    # [0.88, 0.12, 0.01]
print(softmax(teacher_scores, temperature=3.0))   # [0.59, 0.3, 0.11]
```

The classic loss mixes two goals: match the **teacher**, and get the **right answer**:

```python
import torch.nn.functional as F

def distillation_loss(student_logits, teacher_logits, labels, T=3.0, alpha=0.7):
    soft = F.kl_div(                              # how different from the teacher?
        F.log_softmax(student_logits / T, dim=-1),
        F.softmax(teacher_logits / T, dim=-1),
        reduction="batchmean",
    ) * T * T                                     # keeps the two parts on a similar scale
    hard = F.cross_entropy(student_logits, labels)  # is it correct?
    return alpha * soft + (1 - alpha) * hard
```

---

## 6. Distilling an LLM, Step by Step

The response-based version needs no special maths. It's fine-tuning with training data **written by a better model**:

1. **Define one narrow task** and build an evaluation set, labelled or checked by people. Don't use the teacher's answers as the only truth.
2. **Measure both** the teacher and the untrained student. If the student is already good enough, stop: you're done.
3. **Collect varied, realistic inputs**, often a few thousand, including difficult ones.
4. **Generate answers with the teacher.**
5. **Filter hard.** Remove wrong, badly formatted, and duplicate answers. This step matters most, because the student copies mistakes too.
6. **Fine-tune the student**, usually with LoRA (PEFT page).
7. **Compare** quality, cost, and speed on the evaluation set.
8. **Release gradually, with a fallback:** send the cases the student struggles with to the teacher.

Here's the filtering step in miniature:

```python
def keep_good_examples(examples: list[dict], allowed_labels: set[str]) -> list[dict]:
    seen, kept = set(), []
    for ex in examples:
        key = ex["input"].strip().lower()
        if key in seen or ex["label"] not in allowed_labels:
            continue
        seen.add(key)
        kept.append(ex)
    return kept

raw = [
    {"input": "My card was charged twice", "label": "billing"},
    {"input": "my card was charged twice ", "label": "billing"},    # duplicate
    {"input": "App crashes on login", "label": "I think technical"}, # invalid label
]
print(len(keep_good_examples(raw, {"billing", "technical"})))   # 1
```

> **Check the license first.** Many AI providers' terms restrict using their model's outputs to train other models, especially competing ones. Open-weight licenses vary too. Read the terms, and remove personal data from your examples.

---

## 7. Distillation vs Quantization vs Pruning

All three make models cheaper to run, in different ways:

| | What it does | Needs training? | Typical use |
|---|---|---|---|
| **Quantization** | The same model, stored with fewer bits per number | Usually no | The easy first step |
| **Pruning** | Removes the parts that matter least | Often, to recover quality | Specialist use |
| **Distillation** | Trains a **different**, smaller model | Yes | Large savings on a narrow task |

You can combine them: distill first, then quantize the student.

Distillation also has limits:

- The student is usually **weaker on anything outside its task**.
- It **copies the teacher's mistakes and biases**.
- When the task changes, you have to **train again**.
- At low volume, the savings never repay the effort.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Prompting** | Always the first thing to try |
| **RAG** | For knowledge: current, traceable, and access-controlled |
| **Fine-tuning** | For behavior: style, format, and specialized skills |
| **Both** | Fine-tune the behavior, retrieve the facts |
| **Distillation** | A small student learns one job from a large teacher |
| **Soft labels** | Probabilities teach more than a single right answer |
| **Quantization** | The same model with fewer bits |

The key idea: **first work out whether you have a knowledge problem, a behavior problem, or a cost problem. Each one has a different solution.**

That wraps up Week 14. You've seen the full journey of changing a model: fine-tuning it for new skills, doing so affordably with PEFT, aligning it with what people want, and making it small and cheap enough to run at scale. In **Week 15**, we move beyond text, to models that can see, hear, and work with images, audio, and video.
