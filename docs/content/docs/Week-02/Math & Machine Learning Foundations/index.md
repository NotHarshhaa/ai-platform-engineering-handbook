---
title: "Math & Machine Learning Foundations"
description: "Understand vectors, probability, statistics, loss functions, gradient descent, core ML algorithms, and overfitting with beginner-friendly examples."
weight: 33
toc: true
---

## The Big Picture First

On the previous page you called `model.fit(X, y)` and a model appeared. This page opens the box: **what actually happens inside `fit`?**

You don't need a maths degree to be an AI engineer. You need a working feel for four ideas, because they explain almost everything you'll meet later:

| Idea | Simple question it answers | Where it returns |
|---|---|---|
| **Vectors and matrices** | How do we turn things into numbers? | Embeddings (Weeks 6–7), transformers (Week 6), GPUs (Week 13) |
| **Probability** | How sure is the model? | Next-token prediction, temperature (Week 6) |
| **Statistics** | Is this result real, or luck? | Evaluation and A/B tests (Weeks 5 and 10) |
| **Gradients** | Which way should we adjust to improve? | Training and fine-tuning (Week 14) |

A helpful analogy: learning to drive doesn't require building an engine. But knowing what the engine, brakes, and gearbox do helps you drive better and work out what that strange noise is.

> You'll see a few formulas. Each one comes with plain words and real numbers. Read the words first.

---

## 1. Vectors, Matrices & the Dot Product

A **vector** is a list of numbers describing one thing. A house might be `[120, 3, 15]`: 120 m², 3 bedrooms, 15 years old. An **embedding** is the same idea with hundreds or thousands of numbers describing a piece of text.

A **matrix** is a grid of numbers: many vectors stacked together. Your dataset is a matrix, with one row per example.

### The dot product

The **dot product** multiplies two vectors position by position and adds up the results:

```python
features = [120, 3, 15]          # size, bedrooms, age
weights  = [2.0, 10.0, -1.0]     # thousand € per unit of each feature

price = sum(f * w for f, w in zip(features, weights))
print(price)   # 255.0   (240 + 30 - 15)
```

It has two uses you'll see constantly:

1. **Weighted sum:** "combine these inputs, by importance." This is what every neuron does.
2. **Similarity:** "do these two vectors point the same way?" This is how semantic search works. (Cosine similarity, from the previous page, is a dot product adjusted for length.)

**Matrix multiplication** is just many dot products done at once. For `(rows × n)` times `(n × columns)`, the inner sizes must match, and the result is `(rows × columns)`:

```text
(1000 houses × 3 features)  @  (3 weights × 1)  =  (1000 prices × 1)
```

That's the reason AI needs GPUs: a language model is mostly enormous matrix multiplications, and GPUs do thousands of those small calculations at the same time.

---

## 2. Probability & Softmax

A **probability** is a number from 0 (impossible) to 1 (certain). AI models rarely say "this *is* spam." They say "92% likely to be spam," and **you** choose the cut-off.

### Conditional probability

`P(A | B)` means "the probability of A, **given that** B is true." A language model is one big conditional probability machine:

```text
P(next word | "The capital of France is")  →  "Paris": 0.95, "a": 0.01, ...
```

### Why rare events fool people

Suppose 1% of transactions are fraud. Your model catches 90% of fraud, and wrongly flags 5% of normal transactions. If it flags one, how likely is it to be fraud?

| Out of 10,000 transactions | Number | Flagged |
|---|---|---|
| Fraud (1%) | 100 | 90 |
| Normal (99%) | 9,900 | 495 |

Only 90 of the 585 flagged transactions are fraud: about **15%**. Most alerts are false alarms, even though the model sounds good. This is **Bayes' theorem** in action, and it applies to every guardrail and fraud detector you'll build.

### Softmax: scores into probabilities

Models produce raw scores called **logits**. **Softmax** turns them into probabilities that add up to 1:

```python
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]
    total = sum(exps)
    return [round(e / total, 3) for e in exps]

print(softmax([2.0, 1.0, 0.1]))   # [0.659, 0.242, 0.099]
```

Every LLM ends with this step. In Week 6 you'll see how **temperature** adjusts it.

---

## 3. Statistics: Signal or Luck?

| Term | Plain meaning |
|---|---|
| **Mean** | The average. One extreme value can distort it |
| **Median** | The middle value. Much harder to distort |
| **Standard deviation** | How spread out the values typically are |
| **Percentile (p95)** | 95% of values are at or below this. Used for latency |
| **Correlation** | Two things move together. It does **not** prove one causes the other |

The most useful habit for an AI engineer is asking: **is this difference real?**

Say prompt A scores 43/50 and prompt B scores 47/50. Is B better? A rough **95% confidence interval** for a success rate helps:

```python
import math

def interval(correct, total):
    p = correct / total
    margin = 1.96 * math.sqrt(p * (1 - p) / total)
    return round(p - margin, 2), round(min(1, p + margin), 2)

print(interval(43, 50))      # (0.76, 0.96)
print(interval(47, 50))      # (0.87, 1)
print(interval(470, 500))    # (0.92, 0.96)
```

With 50 examples, the ranges overlap a lot, so the "improvement" could easily be luck. With 500 examples, the range is much tighter. Small test sets can only detect **big** improvements. You'll use this again in Week 10's evaluation page.

---

## 4. Loss Functions: Measuring "Wrong"

To improve, a model needs one number that says how wrong it is. That's the **loss**. Lower is better.

| Loss | Used for | In plain words |
|---|---|---|
| **Mean squared error (MSE)** | Predicting numbers | Average of (prediction − truth)². Big mistakes hurt much more |
| **Cross-entropy** | Predicting categories, and next tokens | How surprised was the model by the correct answer? |

For one example, cross-entropy is `-log(probability given to the right answer)`:

```python
import math

for p in (0.95, 0.5, 0.01):
    print(p, round(-math.log(p), 2))
# 0.95 0.05     confident and right: tiny loss
# 0.5  0.69     unsure: medium loss
# 0.01 4.61     confident and wrong: huge loss
```

LLMs are trained with exactly this loss: make the real next token less surprising, trillions of times.

---

## 5. Gradient Descent: How Models Learn

Now the central idea of modern AI.

Imagine you're on a hill in thick fog and want to reach the valley. You can't see far, but you can feel which way the ground slopes. So you take a small step downhill, feel again, and repeat.

- Your **position** is the model's parameters (weights).
- Your **height** is the loss.
- The **slope** under your feet is the **gradient**.
- Your **step size** is the **learning rate**.

```text
new weight = old weight − learning rate × gradient
```

Here it is, training a real model with no libraries. The data follows the rule `y = 2x + 1`, and the model has to discover that:

```python
xs = [1, 2, 3, 4]
ys = [3, 5, 7, 9]            # the hidden rule: y = 2x + 1

w, b = 0.0, 0.0              # start knowing nothing
learning_rate = 0.05

for step in range(2000):
    errors = [(w * x + b) - y for x, y in zip(xs, ys)]
    grad_w = 2 * sum(e * x for e, x in zip(errors, xs)) / len(xs)
    grad_b = 2 * sum(errors) / len(xs)
    w -= learning_rate * grad_w       # step downhill
    b -= learning_rate * grad_b

print(round(w, 3), round(b, 3))   # 2.0 1.0
```

It found the rule. Training a billion-parameter LLM uses the **same loop**, just with far more weights and data.

**Choosing the learning rate:**

| Learning rate | What happens |
|---|---|
| Too small | Learns correctly but painfully slowly |
| About right | Loss falls quickly, then levels off |
| Too large | Jumps over the valley, and the loss grows or becomes `nan` |

Try `learning_rate = 0.2` in the code above and watch it blow up. You'll meet the same failure when fine-tuning in Week 14.

**Mini-batches:** computing the slope on all the data for every step is slow, so models use small random groups (batches) of examples. One full pass through the data is called an **epoch**.

---

## 6. The Main Machine Learning Algorithms

There are three broad ways to learn:

| Type | Learns from | Example |
|---|---|---|
| **Supervised** | Examples with correct answers | Spam or not spam |
| **Unsupervised** | Examples without answers | Group similar customers |
| **Reinforcement** | Rewards for actions | Game playing, and RLHF (Week 14) |

And these are the algorithms worth knowing:

| Algorithm | How it thinks | Good for |
|---|---|---|
| **Linear regression** | Draws the best straight line | Predicting numbers, explaining why |
| **Logistic regression** | Weighted sum, squeezed to 0–1 | Simple, fast classification: a great first baseline |
| **Decision tree** | A flowchart of yes/no questions | Easy to explain, but overfits easily |
| **Random forest** | Many different trees vote | Strong results with little tuning |
| **Gradient boosting** (XGBoost, LightGBM) | Each new tree fixes the last ones' mistakes | Often the best choice for table-shaped data |
| **k-nearest neighbours** | Looks at the most similar examples | Simple search: the idea behind vector search |
| **k-means** | Groups points around k centres | Finding customer segments or topic groups |
| **PCA** | Squeezes many columns into a few | Visualizing embeddings |

### When *not* to use an LLM

| Task | Better first choice |
|---|---|
| Predict churn from a customer table | Gradient boosting: cheaper, faster, easy to test |
| Forecast next month's sales | A time-series or regression model |
| Find the 10 most similar documents | Embeddings and vector search |
| Summarize or answer questions about text | An LLM |

Choosing the simple tool when it's enough is a sign of experience, and a popular interview question.

---

## 7. Overfitting & the Bias–Variance Trade-off

A student who memorizes past exam answers does brilliantly on old papers and fails the new one. That's **overfitting**.

| | Training score | Test score | Fix |
|---|---|---|---|
| **Underfitting** (high bias) | Poor | Poor | A more capable model, better features, longer training |
| **Good fit** | Good | Good | Ship it, then monitor it |
| **Overfitting** (high variance) | Excellent | Poor | More data, a simpler model, regularization, stopping earlier |

**Regularization** means gently punishing complexity, for example by adding a penalty for large weights to the loss.

Always split your data into three parts: **training** (to learn), **validation** (to choose settings), and **test** (one final, honest check). Watch out for **data leakage**, where information from the test set sneaks into training. If results look too good to be true, suspect leakage first.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Vectors and dot products** | Describe things with numbers, then combine or compare them |
| **Probability and softmax** | Turn raw scores into "how likely is each option?" |
| **Bayes' lesson** | When something is rare, most alarms are false |
| **Confidence intervals** | Small test sets can only prove big improvements |
| **Loss** | One number for "how wrong are we?" |
| **Gradient descent** | Feel the slope, step downhill, repeat |
| **Classic algorithms** | Often better than an LLM for data in tables |
| **Overfitting** | Memorizing instead of learning |

The key idea: **training a model means nothing more mysterious than measuring how wrong it is and nudging its numbers to be a little less wrong, many times.**

Next, in **Applied Machine Learning**, we'll use these algorithms on realistic problems: rare events, choosing thresholds, forecasting, and recommendations.
