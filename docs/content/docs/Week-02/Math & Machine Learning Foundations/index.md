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

### A matrix multiplication by hand

Two houses, three features each, and two things we want to know about each house: the price, and the monthly heating cost.

```text
houses (2 × 3)              weights (3 × 2)           results (2 × 2)
size  beds  age             price  heating            price  heating
120    3    15      @        2       1          =      255    138
 50    1     2              10       1                 108     53
                            -1       1
```

Take the first row and the first column: 120×2 + 3×10 + 15×(-1) = **255**. First row, second column: 120×1 + 3×1 + 15×1 = **138**. Every number in the result is one dot product: a row from the left with a column from the right.

That's the whole operation. A layer of a neural network is exactly this table, except that nobody writes the weights by hand.

### Distance or direction?

There are two ways to ask whether two vectors are similar:

| Measure | Asks | Example |
|---|---|---|
| **Euclidean distance** | How far apart are the end points? | Comparing houses, customers, sensor values |
| **Cosine similarity** | Do they point in the same direction? | Comparing texts |

For text, direction is usually what matters. A short note and a long report about cats should count as similar, even though one vector may be "longer" than the other. Cosine similarity ignores the length. It gives 1 for the same direction and 0 for unrelated. If the vectors are already scaled to length 1, as many embedding models do, the plain dot product gives the same answer and is faster.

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

### Softmax by hand

Let's redo that example slowly, with the scores 2.0, 1.0, and 0.1:

| Step | First | Second | Third | Total |
|---|---|---|---|---|
| Score | 2.0 | 1.0 | 0.1 | |
| e to the power of the score | 7.39 | 2.72 | 1.11 | 11.21 |
| Divide by the total | 0.66 | 0.24 | 0.10 | 1 |

Why the "e to the power of"? For two reasons. It makes every number positive, even for negative scores, and a probability can't be negative. And it exaggerates differences: a lead of 1 point becomes a lead of 2.7 times. So the winner stands out clearly, but the others keep a chance.

**Temperature** is one extra step: divide the scores by a number first. Dividing by 0.5 doubles every gap, and the favourite wins nearly always. Dividing by 2 halves the gaps, and unusual words get chosen more often:

```python
for temperature in (0.5, 1.0, 2.0):
    print(temperature, softmax([s / temperature for s in [2.0, 1.0, 0.1]]))
# 0.5 [0.864, 0.117, 0.019]
# 1.0 [0.659, 0.242, 0.099]
# 2.0 [0.502, 0.304, 0.194]
```

Now you know what that slider in every LLM playground really does.

### Probabilities multiply

If each step of an agent works 95% of the time, and a task needs ten steps, the chance that everything works is 0.95 multiplied by itself ten times: about **60%**. That one line of maths explains why long agent tasks fail so often, and why Week 8 puts so much effort into checks and retries.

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

### Average, median, and p95 in one story

Ten users asked your chatbot a question. Nine answers took 1 second, and one took 21 seconds.

- The **mean** is 3 seconds. Nobody actually waited 3 seconds.
- The **median** is 1 second. That's what a typical user felt.
- The **worst case** is 21 seconds, and it's the one that will show up in your reviews.

So for response times, teams report the median **and** a high percentile such as p95. The average hides both the normal experience and the painful one.

### See luck with your own eyes

Here are two prompts that are **equally good**: each one is right 85% of the time. We test both on the same number of questions, and repeat the whole comparison 1,000 times:

```python
import random

random.seed(1)
def score(n):
    return sum(random.random() < 0.85 for _ in range(n)) / n

for n in (50, 500):
    fooled = sum(abs(score(n) - score(n)) >= 0.05 for _ in range(1000))
    print(n, "questions: a gap of 5 points or more in", fooled, "of 1000 comparisons")
# 50 questions: a gap of 5 points or more in 485 of 1000 comparisons
# 500 questions: a gap of 5 points or more in 34 of 1000 comparisons
```

With 50 questions, two equally good prompts look at least 5 points apart almost **half the time**. With 500, it happens about 3 times in 100. So when somebody shows you "B is 5 points better" on 50 examples, the right question is: "What happens if we run it again?"

### Correlation isn't cause

Ice cream sales and drowning accidents rise together. Ice cream isn't dangerous. Hot weather causes both. The same trap appears at work: "customers who use feature X stay longer" may only mean that loyal customers try more features. The reliable way to find out is an **experiment**: give the feature to a random half, and compare.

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

### Why do we square the mistakes?

Say a model predicts delivery times, and two versions make these mistakes, in minutes:

| | Mistakes | Average mistake | Mean squared error |
|---|---|---|---|
| **Model A** | 5, 5, 5, 5 | 5 | 25 |
| **Model B** | 0, 0, 0, 20 | 5 | 100 |

On average both are 5 minutes off. But B was 20 minutes late once, and squaring makes that single mistake very expensive. Choose MSE when one big miss is worse than many small ones. If you'd rather treat every minute the same, use the **mean absolute error** (MAE), which calls A and B equal.

This is the important lesson about losses: **the loss is your instruction to the model.** It will optimize exactly what you wrote down, not what you meant.

### Loss versus metric

Beginners often mix these two up:

| | **Loss** | **Metric** |
|---|---|---|
| **Who is it for?** | The training algorithm | People |
| **Example** | Cross-entropy = 0.31 | 94% of tickets sorted correctly |
| **Must be** | Smooth, so that a tiny change in a weight changes it a little | Easy to understand |

Accuracy can't be used for training, because it doesn't change until a prediction flips from wrong to right. There's no slope to follow. Cross-entropy gives credit for moving from 30% sure to 40% sure, and that's the hint the next section needs.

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

### The very first step, by hand

Let's do one step of that loop on paper. Both numbers start at 0, so every prediction is 0, and the errors are -3, -5, -7, and -9:

1. **Loss:** (9 + 25 + 49 + 81) ÷ 4 = **41**. Terrible, as expected.
2. **Gradient for w:** 2 × (-3×1 - 5×2 - 7×3 - 9×4) ÷ 4 = **-35**. Negative, so w should go **up**.
3. **Gradient for b:** 2 × (-24) ÷ 4 = **-12**. Also up.
4. **Update:** w = 0 - 0.05 × (-35) = **1.75**, and b = 0 - 0.05 × (-12) = **0.6**.

After a single step, the model predicts 2.35 for x = 1 (the truth is 3) and 7.6 for x = 4 (the truth is 9). The loss fell from 41 to about **1.1**. The other 1,999 steps only polish.

That's typical of real training too: fast progress at first, then a long, flat stretch. So when you train something large, look at the loss curve early. If it isn't falling in the first few hundred steps, waiting all night won't help.

### Do we get stuck in the wrong valley?

A natural worry is that the fog hides a deeper valley next door. For our small example there's only one valley. For huge networks there are countless valleys, but most of the ones training reaches turn out to be about equally good. The randomness of mini-batches helps as well, by shaking the model out of small dips. In practice, a bad learning rate or bad data ruins far more training runs than bad valleys do.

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

### How a tree decides, and why a forest helps

Here's a small decision tree for "will this customer leave?":

```text
support tickets > 4?
├─ yes ─► customer for less than 6 months?
│          ├─ yes ─► leaves (80%)
│          └─ no  ─► stays  (60%)
└─ no  ─► stays (95%)
```

To build it, the algorithm tries every column and every possible cut, and keeps the one that separates the two groups best. Then it repeats the same search inside each branch. You can read the result aloud to anyone, and that's its charm.

Its weakness: change a few rows in the data, and you may get a quite different tree. And if you let it grow until every customer has a branch of their own, it has simply memorized the table.

A **random forest** fixes this the way a committee does. It grows hundreds of trees, and each one sees a random part of the rows and columns, so each makes different mistakes. Then they vote. The mistakes mostly cancel out, and what the trees agree on is usually true.

### Supervised, in everyday words

- **Supervised** learning is a teacher with an answer sheet: here are 1,000 emails, and these ones are spam.
- **Unsupervised** learning is a box of unsorted photos: nobody tells you what's in them, but you can still make piles.
- **Reinforcement** learning is training a dog: no instructions, only a treat when the result is good.

Most systems that earn money today are supervised. So the most valuable thing you can have usually isn't a clever algorithm. It's a good set of examples **with correct answers**.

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

### Watch it happen

Twelve noisy points that really follow a straight line. We fit a straight line (degree 1), and then a very bendy curve (degree 9):

```python
import numpy as np

rng = np.random.default_rng(3)
x = np.linspace(0, 1, 12)
y = 2 * x + 1 + rng.normal(0, 0.2, 12)
x_new = np.linspace(0.02, 0.98, 50)
y_new = 2 * x_new + 1 + rng.normal(0, 0.2, 50)

for degree in (0, 1, 9):
    curve = np.polynomial.Polynomial.fit(x, y, degree)
    train = np.mean((curve(x) - y) ** 2)
    test = np.mean((curve(x_new) - y_new) ** 2)
    print(f"degree {degree}: training error {train:.3f}, test error {test:.3f}")
# degree 0: training error 0.535, test error 0.336
# degree 1: training error 0.090, test error 0.038
# degree 9: training error 0.014, test error 0.122
```

Degree 0 is a flat line, too simple for the job, and bad on both (underfitting). Degree 1 does best on the new points. Degree 9 has the **best** training error, but on new points it's three times worse than the straight line: it bent itself through every random wobble. That's overfitting in three lines of output.

### What to do about it, in order

1. **Look at the gap** between the training score and the validation score. A big gap means overfitting. Two poor scores mean underfitting.
2. **Overfitting?** First try more data, then fewer or simpler features, then stronger regularization.
3. **Underfitting?** Do the opposite: better features, a more capable model, more training.
4. **Check the split.** Are there copies of the same customer on both sides? If so, neither score can be trusted.

Here's an everyday picture of regularization: you tell the model "you may use complicated explanations, but each one costs you something". It will still use them when they truly help, and drop them when they only explain noise.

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
