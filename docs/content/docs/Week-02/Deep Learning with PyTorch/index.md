---
title: "Deep Learning with PyTorch"
description: "Build and train neural networks with PyTorch, covering tensors, backpropagation, optimizers, training loops, and the main network architectures."
weight: 36
toc: true
---

## The Big Picture First

In **Math & Machine Learning Foundations**, we trained a model with two numbers, `w` and `b`. A modern LLM has billions. **Deep learning** is the set of ideas that makes it possible to train models that big, and **PyTorch** is the Python library most AI models are built with.

Here's the surprising part: the training loop barely changes.

```text
        ┌──────────────────────────────────────────────┐
        ▼                                              │
 1. Forward pass  ──► 2. Loss  ──► 3. Backward pass ──► 4. Update weights
   make a guess      how wrong?    who is to blame?     adjust a little
```

A helpful analogy: imagine a kitchen team making soup. They serve it (**forward pass**), and a judge scores it (**loss**). The head chef works backwards to find out who contributed to the problem: too much salt here, undercooked carrots there (**backward pass**). Everyone adjusts slightly (**update**) and they cook again.

**Do you need this if you only call LLM APIs?** You can start without it. But you'll want it the moment you read a model's documentation, run open models (Week 6), debug a GPU memory error (Week 13), or fine-tune (Week 14). It's also standard interview material.

```bash
pip install torch        # see pytorch.org for the right command for your GPU
```

Everything on this page runs fine on a normal laptop without a GPU.

---

## 1. From One Neuron to a Network

An artificial **neuron** does two small things:

1. Computes a weighted sum of its inputs, plus a **bias** (a starting offset). That's the dot product from the **Math & Machine Learning Foundations** page.
2. Passes the result through an **activation function**.

```text
inputs × weights + bias  ──►  activation  ──►  output
```

A **layer** is many neurons side by side. A **neural network** is several layers in a row. "Deep" simply means many layers:

```text
input layer      hidden layers                  output layer
 (pixels)   ──►  edges ──► shapes ──► parts ──►  "cat": 0.93
```

Nobody programs "find edges." Early layers learn simple patterns and later layers combine them, because that's what reduces the loss.

### Why activation functions matter

Without them, a hundred layers collapse into one: a straight line of a straight line is still a straight line. Activations add the **bends** that let networks learn complicated patterns.

| Activation | What it does | Where you see it |
|---|---|---|
| **ReLU** | Negative → 0, positive stays the same | The classic default for hidden layers |
| **GELU / SiLU** | Smoother versions of ReLU | Transformers and LLMs |
| **Sigmoid** | Squeezes to between 0 and 1 | Yes/no outputs |
| **Softmax** | Scores → probabilities that sum to 1 | Choosing one of many, such as the next token |

### One neuron, worked out by hand

Let's calculate one. A neuron decides whether to bring an umbrella from two inputs: clouds (0 to 10) and wind (0 to 10). Suppose its weights are 0.6 for clouds and -0.1 for wind, and its bias is -3:

| Day | Calculation | Sum | After ReLU |
|---|---|---|---|
| Cloudy, calm: clouds 9, wind 2 | 9 × 0.6 + 2 × (-0.1) - 3 | 2.2 | 2.2 (the neuron "fires") |
| Clear, windy: clouds 1, wind 8 | 1 × 0.6 + 8 × (-0.1) - 3 | -3.2 | 0 (stays quiet) |

The **weights** say how much each input matters, and in which direction. The **bias** says how much evidence is needed before the neuron reacts at all. With a bias of -3, a few clouds aren't enough.

Nobody chooses these numbers. They start out random, and training adjusts them until the answers are good.

### Counting parameters

When people say a model has "7 billion parameters", they mean weights plus biases. You can count them yourself. A layer with 2 inputs and 32 neurons has 2 × 32 weights and 32 biases, so 96 parameters. The small network we train in section 4 has three layers:

| Layer | Weights | Biases | Total |
|---|---|---|---|
| 2 → 32 | 64 | 32 | 96 |
| 32 → 32 | 1,024 | 32 | 1,056 |
| 32 → 2 | 64 | 2 | 66 |
| **All** | | | **1,218** |

An LLM uses the same counting, only with layers thousands of numbers wide and dozens of layers deep.

---

## 2. Tensors

A **tensor** is PyTorch's version of a NumPy array, with two superpowers: it can live on a **GPU**, and it can **track gradients**.

```python
import torch

x = torch.tensor([[1.0, 2.0, 3.0],
                  [4.0, 5.0, 6.0]])
print(x.shape)          # torch.Size([2, 3])
print(x.dtype)          # torch.float32

weights = torch.randn(3, 4)
print((x @ weights).shape)   # torch.Size([2, 4])   (2×3) @ (3×4)
```

Use the best hardware available:

```python
device = (
    "cuda" if torch.cuda.is_available()              # NVIDIA GPU
    else "mps" if torch.backends.mps.is_available()  # Apple Silicon
    else "cpu"
)
x = x.to(device)
```

The two errors every beginner meets:

| Error message | Meaning | Fix |
|---|---|---|
| `mat1 and mat2 shapes cannot be multiplied` | Inner sizes don't match | Print `.shape` before the failing line |
| `Expected all tensors to be on the same device` | One is on the CPU, the other on the GPU | Move both with `.to(device)` |

### Reading shapes

Most beginner errors in PyTorch are shape errors, so get into the habit of saying shapes out loud:

| Shape | Read it as |
|---|---|
| `(64, 2)` | 64 examples, 2 numbers each |
| `(64, 3, 224, 224)` | 64 images, 3 colour channels, 224 × 224 pixels |
| `(8, 512, 768)` | 8 texts, 512 tokens each, 768 numbers per token |

The first number is nearly always the **batch**: how many examples you process together. Models expect it even for a single example. If you have one image of shape `(3, 224, 224)`, add the missing dimension with `image.unsqueeze(0)`, which gives `(1, 3, 224, 224)`.

### Data types decide memory

`dtype` is how many bits each number uses. That turns directly into memory:

| dtype | Bytes per number | A 7-billion-parameter model needs |
|---|---|---|
| `float32` | 4 | 28 GB |
| `float16` / `bfloat16` | 2 | 14 GB |
| 8-bit | 1 | 7 GB |
| 4-bit | 0.5 | 3.5 GB |

That's the whole idea behind **quantization**, which you'll meet again in Weeks 13 and 14: store each number with fewer bits, and accept a little less precision. And that's only for holding the weights. Training needs several times more, because PyTorch also keeps the gradients and the optimizer's notes for every weight.

---

## 3. Backpropagation & Autograd

On the **Math & Machine Learning Foundations** page we worked out the gradient formulas by hand, for two weights. Nobody can do that for billions.

**Backpropagation** solves it. It starts at the loss and walks **backwards** through the network, using the chain rule from calculus to work out how much each weight contributed to the error. PyTorch does this for you, and the feature is called **autograd**:

```python
import torch

w = torch.tensor(3.0, requires_grad=True)   # "please track this one"
loss = (w * 2 - 10) ** 2                    # the loss is 0 when w = 5

loss.backward()                             # compute the gradient
print(w.grad)                               # tensor(-16.)
```

The gradient is **negative**, which means that increasing `w` reduces the loss. That's correct: `w` should move from 3 towards 5.

### Where does -16 come from?

It's worth checking once by hand, so autograd doesn't feel like magic. Our calculation is a chain of two steps:

1. `inside = w * 2 - 10`. With w = 3 that's **-4**. If w grows by 1, `inside` grows by **2**.
2. `loss = inside ** 2`. That's **16**. The slope of a square is 2 × inside, so **-8**.

The chain rule says: multiply the slopes along the chain. 2 × (-8) = **-16**, exactly what PyTorch printed. A network with a hundred layers is a longer chain, and the work is still "multiply the slopes, from the back to the front".

### From gradient to learning

A gradient only tells you the direction. Learning means taking steps:

```python
w = torch.tensor(3.0, requires_grad=True)

for step in range(4):
    loss = (w * 2 - 10) ** 2
    loss.backward()
    with torch.no_grad():
        w -= 0.1 * w.grad
    w.grad.zero_()
    print(step, round(w.item(), 3))
# 0 4.6
# 1 4.92
# 2 4.984
# 3 4.997
```

In four steps, `w` is almost at 5. Notice that the steps get smaller by themselves: near the bottom of the valley the slope is gentle, so the gradient is small too.

Two lines there often puzzle people. `torch.no_grad()` says "this is an adjustment, not part of the calculation, so don't track it". And `w.grad.zero_()` clears the old gradient, because PyTorch **adds** new gradients to the ones already there. In real code an optimizer does both jobs for you, as you'll see next.

---

## 4. A Complete Training Example

Let's train a small network on a problem that a straight line **cannot** solve: is a point inside a circle?

```python
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

torch.manual_seed(42)

# 1. Data: 2,000 random points. Label 1 if inside the circle, otherwise 0
X = torch.rand(2000, 2) * 2 - 1
y = ((X ** 2).sum(dim=1) < 0.5).long()

train_loader = DataLoader(TensorDataset(X[:1600], y[:1600]), batch_size=64, shuffle=True)
X_test, y_test = X[1600:], y[1600:]

# 2. Model
class CircleNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.layers = nn.Sequential(
            nn.Linear(2, 32),    # 2 inputs  → 32 neurons
            nn.ReLU(),
            nn.Linear(32, 32),
            nn.ReLU(),
            nn.Linear(32, 2),    # 32 → 2 scores, one per class
        )

    def forward(self, x):
        return self.layers(x)

model = CircleNet()
loss_fn = nn.CrossEntropyLoss()          # takes raw scores: don't add softmax yourself
optimizer = torch.optim.AdamW(model.parameters(), lr=0.01)

# 3. Training loop
for epoch in range(20):
    model.train()
    for batch_X, batch_y in train_loader:
        loss = loss_fn(model(batch_X), batch_y)   # forward pass, then loss
        optimizer.zero_grad()                     # clear the old gradients
        loss.backward()                           # backward pass
        optimizer.step()                          # update the weights

# 4. Evaluation on points the model has never seen
model.eval()
with torch.no_grad():                             # no gradients needed: faster, less memory
    accuracy = (model(X_test).argmax(dim=1) == y_test).float().mean().item()
print(f"Test accuracy: {accuracy:.1%}")           # should be well above 90%
```

Learn this shape well. Training an image model or fine-tuning an LLM has the same four parts: data, model, loop, evaluation.

| Line | If you forget it… |
|---|---|
| `optimizer.zero_grad()` | Old gradients pile up, and training goes wrong |
| `model.train()` / `model.eval()` | Layers such as dropout behave incorrectly |
| `torch.no_grad()` | Evaluation wastes a lot of memory |
| `shuffle=True` | The model may learn from the order of your data |

### Saving and loading

```python
torch.save(model.state_dict(), "circle.pt")

model = CircleNet()
model.load_state_dict(torch.load("circle.pt", weights_only=True))
model.eval()
```

`weights_only=True` is a safety setting. Older model files use Python's `pickle` format, which can **run code** when opened. For sharing models, prefer the **safetensors** format, and only load files you trust.

### What happened in there?

Let's follow the numbers. We had 1,600 training points in batches of 64, so each pass over the data is 1,600 ÷ 64 = **25 batches**. Every batch gives one small update. Twenty passes (**epochs**) makes **500 updates**, and each one nudges all 1,218 parameters a little.

Why batches, instead of all the data at once, or one point at a time?

| | One point at a time | Batch of 64 | Everything at once |
|---|---|---|---|
| **Direction of each step** | Very jumpy | Good enough | Exact |
| **Steps per pass** | 1,600 | 25 | 1 |
| **Memory** | Tiny | Moderate | May not fit at all |

A batch is the practical middle: a good guess at the right direction, many steps, and a size that keeps a GPU busy.

**Raw scores.** The model ends with two plain numbers per point, such as `[-1.3, 2.1]`. These are **logits**, not probabilities. `CrossEntropyLoss` applies softmax itself, so adding your own softmax does it twice and slows down learning. It's a common bug, because nothing crashes. When you want to show a probability to a person, apply it then: `torch.softmax(model(point), dim=1)`.

**The test set.** We kept 400 points aside and looked at them only at the end. In a real project you'd keep a third part too, the **validation** set, and check it after every epoch. That's how you notice the moment when the model stops learning the pattern and starts memorizing the examples.

---

## 5. Optimizers & Training Tricks

An **optimizer** decides how to use the gradients:

| Optimizer | In plain words |
|---|---|
| **SGD** | Take a step downhill |
| **Momentum** | Keep rolling in the same direction, like a ball |
| **Adam / AdamW** | Momentum, plus a suitable step size for each weight: the usual default |

When training goes wrong, the loss usually tells you why:

| What you see | Likely cause | Try |
|---|---|---|
| Loss doesn't fall | Learning rate too low, or a data bug | Check that the model can memorize 10 examples |
| Loss becomes `nan` | Learning rate too high | Lower it by 10×, and clip gradients |
| Training loss falls, validation loss rises | Overfitting | Early stopping, dropout, more data |
| `CUDA out of memory` | Batch too large | Smaller batch, mixed precision |

Four terms you'll meet often:

- **Dropout:** randomly switch off some neurons during training, so the network doesn't depend on any single one.
- **Early stopping:** stop when the validation loss stops improving.
- **Mixed precision:** use 16-bit numbers where it's safe. Faster, with less memory.
- **Learning-rate schedule:** start gently, speed up, then slow down near the end.

### The learning rate comes first

If you can tune only one setting, tune this one. Think of walking down a hill in fog. With tiny steps you'll arrive next year. With giant leaps you'll jump across the valley and land higher on the other side, again and again, and that's the `nan` in the table above.

Good starting points: about `0.001` for a small network trained from scratch with AdamW, and about `0.00002` (written `2e-5`) for fine-tuning a transformer. Fine-tuning uses such small steps because the model already knows a lot, and big steps would wipe that out.

### How to debug a model that won't learn

Work through these in order. Each step is quick, and rules out a whole group of problems:

1. **Look at the data.** Print five examples with their labels. Mixed-up labels are the most common cause, and no setting can fix them.
2. **Check the first loss.** With two classes and random weights, it should be near 0.69 (that's -log of 0.5). If it's 15, something is wrong before training even starts.
3. **Overfit ten examples.** Train on ten examples only, for a few hundred steps. The loss should go almost to zero. If it doesn't, your code has a bug.
4. **Try three learning rates,** such as 0.01, 0.001, and 0.0001, and compare the loss curves.
5. **Only then** change the size or shape of the model.

Most people begin with step 5 and lose a day.

**Gradient clipping**, mentioned in the table, is one line between `loss.backward()` and `optimizer.step()`. It shortens any step that's far too long:

```python
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
```

---

## 6. The Main Types of Neural Network

| Architecture | Core idea | Used for |
|---|---|---|
| **MLP** (the one above) | Every neuron connects to the next layer | Simple data, and a part inside every transformer |
| **CNN** (convolutional) | Small filters slide across an image looking for patterns | Images (Week 15) |
| **RNN / LSTM** | Reads a sequence one step at a time, carrying a memory | Older language and speech models |
| **Transformer** | Every token looks at every other token at once (**attention**) | LLMs, and now most of AI (Week 6) |
| **Diffusion** | Learns to remove noise, step by step | Image and video generation (Week 15) |

**Why did transformers replace RNNs?** Two reasons worth remembering:

1. **Parallel training:** an RNN has to process word 1 before word 2. A transformer processes all the words at once, which suits GPUs perfectly.
2. **Long-range memory:** an RNN's memory of early words fades. Attention lets the last word look directly at the first.

### The same idea, three designs

Each architecture is a guess about how its data is organized.

**A CNN assumes that nearby things belong together.** An eye is an eye whether it's in the top left or the bottom right of a photo. So a CNN uses one small filter, perhaps 3 × 3 pixels, and slides it over the whole image. The same nine weights are used everywhere. An MLP on a 224 × 224 colour photo would need about 150,000 weights for **every single neuron** in its first layer.

**An RNN assumes that order matters.** It reads like a person with a small notepad: read a word, update the note, read the next word. By word 500, the note about word 1 has been rewritten hundreds of times.

**A transformer lets every word look at every other word.** Take this sentence:

> The trophy didn't fit in the suitcase because **it** was too big.

What does "it" mean? You know it's the trophy, because big trophies don't fit. To work that out, the model has to connect "it" with "trophy", "suitcase", "fit", and "big" at the same time. Attention does exactly this: for each word, it calculates how much every other word matters, and blends them using those shares. Change "big" to "small", and "it" becomes the suitcase, and a good model shifts its attention too.

The price is that 1,000 words mean 1,000 × 1,000 comparisons. Twice the text costs about four times the work, and that's one reason long contexts are expensive.

---

## 7. From Here to LLMs

You now have every building block of an LLM:

| You learned | In an LLM it becomes |
|---|---|
| Vectors | Token embeddings |
| Dot products | Attention scores |
| Linear layers and activations | The feed-forward part of every transformer block |
| Softmax | Next-token probabilities |
| Cross-entropy loss | The training goal: predict the next token |
| AdamW and batches | Pre-training and fine-tuning |

You'll rarely train a large model from scratch, because it costs millions. The usual path is to start from a **pre-trained** model and adapt it, which is called **transfer learning**. Week 14 shows how.

### One training step of an LLM

To see that there's no secret extra ingredient, let's walk through one training step of a language model on the sentence "The cat sat on the mat":

1. **Forward pass.** The model reads "The cat sat on the" and gives every token in its vocabulary a score. Softmax turns the scores into probabilities. Say "mat" gets 0.01 and "floor" gets 0.30.
2. **Loss.** The real next word was "mat". Cross-entropy is -log(0.01) = **4.6**, a big surprise.
3. **Backward pass.** Autograd works out how each of the billions of weights contributed to that low score.
4. **Update.** AdamW nudges them all a little. Next time, "mat" might get 0.012.

That's the circle example from section 4, with more weights and a harder question. Repeat it over trillions of words, and the cheapest way to keep lowering the loss turns out to be learning grammar, facts, and a good deal of reasoning.

It also explains some familiar behaviour. The model was trained to produce a **likely** next word, not a **true** one. When it doesn't know something, a likely-sounding answer still scores well, and that's where hallucinations come from (Week 6).

### What to practise next

- Change the circle example: make the circle smaller, add a third class, or use 8 neurons instead of 32, and guess the result before you run it.
- Delete `optimizer.zero_grad()` and watch what happens to the loss.
- Train on 50 points instead of 1,600, and compare training accuracy with test accuracy. That gap is overfitting, and seeing it once teaches more than reading about it.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Neuron** | Weighted sum, plus bias, then an activation |
| **Activation functions** | The bends that let networks learn complex patterns |
| **Tensor** | An array that can use a GPU and track gradients |
| **Backpropagation** | Work backwards to find each weight's share of the blame |
| **Training loop** | Forward, loss, backward, update |
| **AdamW** | The usual default optimizer |
| **CNN, RNN, transformer** | Images, older sequence models, and most of modern AI |

The key idea: **a neural network is simple arithmetic repeated at enormous scale, and training is a loop of guess, measure, blame, adjust.**

Next, in **Natural Language Processing (NLP)**, we'll work with text: from simply counting words to small transformer models, and when each one is enough.
