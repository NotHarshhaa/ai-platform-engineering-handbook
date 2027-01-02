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
