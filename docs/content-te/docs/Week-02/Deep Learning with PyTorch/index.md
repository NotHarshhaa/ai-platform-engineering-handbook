---
title: "Deep Learning with PyTorch"
description: "Neural networks ని PyTorch తో కట్టి train చేయడం: tensors, backpropagation, optimizers, training loop, ముఖ్యమైన network రకాలు."
weight: 36
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

**Math & Machine Learning Foundations** లో `w`, `b` అనే రెండు numbers తో model train చేశాం. ఇప్పటి LLM లో అలాంటివి వందల కోట్లు ఉంటాయి. అంత పెద్ద models ని train చేయడం సాధ్యం చేసే ఆలోచనలనే **deep learning** అంటారు. ఎక్కువ AI models ని కట్టే Python library **PyTorch**.

ఆశ్చర్యం ఏంటంటే, training loop దాదాపు మారదు.

```text
        ┌──────────────────────────────────────────────┐
        ▼                                              │
 1. Forward pass  ──► 2. Loss  ──► 3. Backward pass ──► 4. Update weights
   make a guess      how wrong?    who is to blame?     adjust a little
```

ఒక kitchen team సాంబార్ చేస్తోంది అనుకోండి. వడ్డిస్తారు (**forward pass**). Judge మార్కులు వేస్తారు (**loss**). Head chef వెనక్కి వెళ్తూ ఎవరి వల్ల తేడా వచ్చిందో చూస్తారు: ఇక్కడ ఉప్పు ఎక్కువ, అక్కడ ముక్కలు ఉడకలేదు (**backward pass**). అందరూ కొంచెం సరిచేసుకుంటారు (**update**), మళ్లీ వండుతారు.

**నేను LLM APIs మాత్రమే వాడతాను, ఇది కావాలా?** ఇది లేకుండా మొదలుపెట్టొచ్చు. కానీ model documentation చదివేటప్పుడు, open models నడిపేటప్పుడు (Week 6), GPU memory error వచ్చినప్పుడు (Week 13), fine-tune చేసేటప్పుడు (Week 14) తప్పకుండా కావాలి. Interviews లో కూడా అడుగుతారు.

```bash
pip install torch        # see pytorch.org for the right command for your GPU
```

ఈ page లో ఉన్నవన్నీ GPU లేని మామూలు laptop లో నడుస్తాయి.

---

## 1. From One Neuron to a Network {#1-from-one-neuron-to-a-network}

ఒక **neuron** రెండు చిన్న పనులు చేస్తుంది:

1. Inputs ని weights తో గుణించి కూడుతుంది, దానికి ఒక **bias** (మొదట్లోనే ఉండే చిన్న number) కలుపుతుంది. **Math & Machine Learning Foundations** page లో చూసిన dot product ఇదే.
2. Result ని ఒక **activation function** గుండా పంపుతుంది.

```text
inputs × weights + bias  ──►  activation  ──►  output
```

పక్క పక్కన ఉన్న చాలా neurons ఒక **layer**. వరుసగా ఉన్న చాలా layers ఒక **neural network**. "Deep" అంటే layers ఎక్కువ ఉన్నాయి అని, అంతే:

```text
input layer      hidden layers                  output layer
 (pixels)   ──►  edges ──► shapes ──► parts ──►  "cat": 0.93
```

"Edges వెతుకు" అని ఎవరూ code రాయరు. మొదటి layers చిన్న patterns నేర్చుకుంటాయి, తర్వాతవి వాటిని కలుపుతాయి. ఎందుకంటే అలా చేస్తేనే loss తగ్గుతుంది.

### Activation functions ఎందుకు కావాలి? {#why-activation-functions-matter}

ఇవి లేకపోతే వంద layers కూడా ఒకే layer తో సమానం. తిన్నని గీత మీద తిన్నని గీత పెడితే మళ్లీ తిన్నని గీతే కదా. Activations **వంపులు** కలుపుతాయి, అప్పుడే network కష్టమైన patterns నేర్చుకోగలదు.

| Activation | ఏం చేస్తుంది? | ఎక్కడ కనిపిస్తుంది? |
|---|---|---|
| **ReLU** | Minus అయితే 0, plus అయితే అలాగే | Hidden layers కి పాతకాలం నుంచి మామూలు choice |
| **GELU / SiLU** | ReLU లాంటివే, కొంచెం నునుపుగా | Transformers, LLMs |
| **Sigmoid** | 0 నుంచి 1 మధ్యకి నొక్కుతుంది | అవును/కాదు outputs |
| **Softmax** | Scores → probabilities, అన్నీ కూడితే 1 | చాలావాటిలో ఒకటి ఎంచుకోవడం, ఉదా. తర్వాతి token |

---

## 2. Tensors {#2-tensors}

**Tensor** అంటే PyTorch లో NumPy array లాంటిది, రెండు అదనపు శక్తులతో: **GPU** మీద ఉండగలదు, **gradients ని గుర్తుపెట్టుకోగలదు**.

```python
import torch

x = torch.tensor([[1.0, 2.0, 3.0],
                  [4.0, 5.0, 6.0]])
print(x.shape)          # torch.Size([2, 3])
print(x.dtype)          # torch.float32

weights = torch.randn(3, 4)
print((x @ weights).shape)   # torch.Size([2, 4])   (2×3) @ (3×4)
```

ఉన్నవాటిలో మంచి hardware ని ఇలా వాడండి:

```python
device = (
    "cuda" if torch.cuda.is_available()              # NVIDIA GPU
    else "mps" if torch.backends.mps.is_available()  # Apple Silicon
    else "cpu"
)
x = x.to(device)
```

ప్రతి కొత్తవాళ్లకి వచ్చే రెండు errors:

| Error message | అర్థం | ఎలా సరిచేయాలి? |
|---|---|---|
| `mat1 and mat2 shapes cannot be multiplied` | మధ్యలో sizes సరిపోలేదు | Fail అయిన line ముందు `.shape` print చేయండి |
| `Expected all tensors to be on the same device` | ఒకటి CPU మీద, ఇంకోటి GPU మీద ఉంది | రెండిటినీ `.to(device)` తో ఒకేచోటికి తేండి |

---

## 3. Backpropagation & Autograd {#3-backpropagation--autograd}

**Math & Machine Learning Foundations** page లో రెండు weights కి gradient formulas మనమే రాసుకున్నాం. వందల కోట్ల weights కి ఎవరూ రాయలేరు.

**Backpropagation** దీనికి పరిష్కారం. Loss దగ్గర మొదలై, network లో **వెనక్కి** నడుస్తూ, ప్రతి weight వల్ల ఎంత తప్పు జరిగిందో లెక్కిస్తుంది (calculus లో chain rule వాడి). ఇదంతా PyTorch తనే చేస్తుంది. ఆ feature పేరు **autograd**:

```python
import torch

w = torch.tensor(3.0, requires_grad=True)   # "please track this one"
loss = (w * 2 - 10) ** 2                    # the loss is 0 when w = 5

loss.backward()                             # compute the gradient
print(w.grad)                               # tensor(-16.)
```

Gradient **minus** లో వచ్చింది. అంటే `w` పెంచితే loss తగ్గుతుంది. సరిగ్గానే ఉంది: `w` 3 నుంచి 5 వైపు వెళ్లాలి కదా.

---

## 4. A Complete Training Example {#4-a-complete-training-example}

తిన్నని గీత **చేయలేని** సమస్య మీద చిన్న network train చేద్దాం: ఒక point circle లోపల ఉందా, బయట ఉందా?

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

ఈ ఆకారాన్ని బాగా గుర్తుపెట్టుకోండి. Image model train చేసినా, LLM fine-tune చేసినా ఇవే నాలుగు భాగాలు: data, model, loop, evaluation.

| Line | మర్చిపోతే ఏమవుతుంది? |
|---|---|
| `optimizer.zero_grad()` | పాత gradients పేరుకుపోతాయి, training తప్పుదారి పడుతుంది |
| `model.train()` / `model.eval()` | Dropout లాంటి layers తప్పుగా పనిచేస్తాయి |
| `torch.no_grad()` | Evaluation లో చాలా memory దండగ |
| `shuffle=True` | Data ఉన్న వరుసని model నేర్చేసుకోవచ్చు |

### Save చేయడం, load చేయడం {#saving-and-loading}

```python
torch.save(model.state_dict(), "circle.pt")

model = CircleNet()
model.load_state_dict(torch.load("circle.pt", weights_only=True))
model.eval()
```

`weights_only=True` అనేది safety కోసం. పాత model files Python `pickle` format వాడతాయి, అవి తెరవగానే **code run చేయగలవు**. తెలియనివాళ్లు ఇచ్చిన parcel తెరిచినట్టే. Models పంచుకోవడానికి **safetensors** format వాడండి, నమ్మే files నే load చేయండి.

---

## 5. Optimizers & Training Tricks {#5-optimizers--training-tricks}

Gradients ని ఎలా వాడాలో **optimizer** నిర్ణయిస్తుంది:

| Optimizer | మామూలు మాటల్లో |
|---|---|
| **SGD** | కిందకి ఒక అడుగు వెయ్యి |
| **Momentum** | బంతి దొర్లినట్టు, అదే దిశలో దొర్లుతూ ఉండు |
| **Adam / AdamW** | Momentum, దాంతో పాటు ప్రతి weight కి సరిపోయే అడుగు సైజు. మామూలుగా ఇదే వాడతారు |

Training తేడా కొడితే, ఎందుకో మామూలుగా loss ఏ చెప్తుంది:

| మీకు ఏం కనిపిస్తోంది? | కారణం కావచ్చు | ఇది try చేయండి |
|---|---|---|
| Loss తగ్గట్లేదు | Learning rate తక్కువ, లేదా data లో bug | 10 examples ని బట్టీ పట్టగలదా చూడండి. అది కూడా రాకపోతే code లో bug ఉంది |
| Loss `nan` అయింది | Learning rate ఎక్కువ | 10× తగ్గించండి, gradients ని clip చేయండి |
| Training loss తగ్గుతోంది, validation loss పెరుగుతోంది | Overfitting | Early stopping, dropout, ఎక్కువ data |
| `CUDA out of memory` | Batch పెద్దది | చిన్న batch, mixed precision |

ఎక్కువగా వినిపించే నాలుగు పదాలు:

- **Dropout:** training లో కొన్ని neurons ని అక్కడక్కడ ఆపేయడం. Network ఏ ఒక్కదాని మీదా ఆధారపడదు. Team లో ఒకరు leave పెట్టినా పని నడిచేలా అలవాటు చేసినట్టు.
- **Early stopping:** validation loss తగ్గడం ఆగితే training ఆపేయడం.
- **Mixed precision:** పర్వాలేదు అనుకున్న చోట 16-bit numbers వాడటం. Fast, తక్కువ memory.
- **Learning-rate schedule:** మెల్లగా మొదలుపెట్టి, వేగం పెంచి, చివర్లో మళ్లీ తగ్గించడం. Bus నడిపినట్టు.

---

## 6. The Main Types of Neural Network {#6-the-main-types-of-neural-network}

| Architecture | అసలు ఆలోచన | దేనికి వాడతారు? |
|---|---|---|
| **MLP** (పైన చేసింది) | ప్రతి neuron తర్వాతి layer మొత్తానికి కలిసి ఉంటుంది | సింపుల్ data, ప్రతి transformer లోపల ఒక భాగం |
| **CNN** (convolutional) | చిన్న filters image మీద జరుగుతూ patterns వెతుకుతాయి | Images (Week 15) |
| **RNN / LSTM** | ఒక్కో step చదువుతూ, గుర్తు ఉంచుకుంటూ వెళ్తుంది | పాత language, speech models |
| **Transformer** | ప్రతి token మిగతా tokens ని ఒకేసారి చూస్తుంది (**attention**) | LLMs, ఇప్పుడు దాదాపు AI అంతా (Week 6) |
| **Diffusion** | Noise ని ఒక్కో step లో తీసేయడం నేర్చుకుంటుంది | Images, videos తయారుచేయడం (Week 15) |

**RNN ల బదులు transformers ఎందుకు వచ్చాయి?** రెండు కారణాలు గుర్తుంచుకోండి:

1. **ఒకేసారి training:** RNN పదం 1 చూడకుండా పదం 2 చూడలేదు. Transformer అన్ని పదాలనీ ఒకేసారి చూస్తుంది. GPU కి సరిగ్గా ఇదే కావాలి.
2. **దూరం గుర్తు:** RNN మొదటి పదాలని మెల్లగా మర్చిపోతుంది. Attention వల్ల చివరి పదం నేరుగా మొదటి పదాన్ని చూడగలదు.

---

## 7. From Here to LLMs {#7-from-here-to-llms}

LLM లో ఉండే ప్రతి ముక్కా ఇప్పుడు మీ దగ్గర ఉంది:

| మీరు నేర్చుకున్నది | LLM లో ఇది అవుతుంది |
|---|---|
| Vectors | Token embeddings |
| Dot products | Attention scores |
| Linear layers, activations | ప్రతి transformer block లో feed-forward భాగం |
| Softmax | తర్వాతి token probabilities |
| Cross-entropy loss | Training లక్ష్యం: తర్వాతి token చెప్పడం |
| AdamW, batches | Pre-training, fine-tuning |

పెద్ద model ని మొదటి నుంచి train చేసే అవసరం దాదాపు రాదు, కోట్లు ఖర్చవుతుంది. మామూలుగా **pre-trained** model తీసుకుని మన పనికి మార్చుకుంటాం. దీన్నే **transfer learning** అంటారు. Cycle వచ్చినవాళ్లు bike తొందరగా నేర్చుకున్నట్టు. ఎలాగో Week 14 లో చూద్దాం.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Neuron** | Weighted sum, bias, తర్వాత activation |
| **Activation functions** | కష్టమైన patterns నేర్చుకోవడానికి కావాల్సిన వంపులు |
| **Tensor** | GPU వాడగలిగే, gradients గుర్తుపెట్టుకునే array |
| **Backpropagation** | వెనక్కి వెళ్లి, ప్రతి weight తప్పు ఎంతో కనిపెట్టడం |
| **Training loop** | Forward, loss, backward, update |
| **AdamW** | మామూలుగా వాడే optimizer |
| **CNN, RNN, transformer** | Images, పాత sequence models, ఇప్పటి AI లో ఎక్కువ భాగం |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Neural network అంటే సింపుల్ లెక్కలే, చాలా చాలా ఎక్కువసార్లు. Training అంటే ఒక loop: ఊహించు, కొలువు, తప్పు ఎక్కడో కనిపెట్టు, సరిచెయ్యి.**

తర్వాత **Natural Language Processing (NLP)** లో text తో పనిచేద్దాం: పదాలు లెక్కపెట్టడం నుంచి చిన్న transformer models దాకా, ఏది ఎప్పుడు చాలో చూద్దాం.
