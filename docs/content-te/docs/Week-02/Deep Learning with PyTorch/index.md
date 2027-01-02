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

### One neuron, worked out by hand {#one-neuron-worked-out-by-hand}

ఒకటి లెక్కేసి చూద్దాం. గొడుగు తీసుకెళ్లాలా వద్దా అని ఒక neuron చెప్తుంది. Inputs రెండు: మబ్బులు (0 నుంచి 10), గాలి (0 నుంచి 10). మబ్బుల weight 0.6, గాలి weight -0.1, bias -3 అనుకుందాం:

| రోజు | లెక్క | మొత్తం | ReLU తర్వాత |
|---|---|---|---|
| మబ్బులు ఎక్కువ, గాలి లేదు: 9, 2 | 9 × 0.6 + 2 × (-0.1) - 3 | 2.2 | 2.2 (neuron "fire" అయింది) |
| ఎండ, గాలి ఎక్కువ: 1, 8 | 1 × 0.6 + 8 × (-0.1) - 3 | -3.2 | 0 (ఊరుకుంది) |

ప్రతి input ఎంత ముఖ్యం, ఏ వైపుకి అని **weights** చెప్తాయి. Neuron కదలాలంటే ఎంత బలమైన కారణం కావాలో **bias** చెప్తుంది. Bias -3 ఉంటే, కొన్ని మబ్బులు సరిపోవు.

ఈ numbers ని ఎవరూ ఎంచుకోరు. మొదట random గా ఉంటాయి, జవాబులు బాగా వచ్చేదాకా training వాటిని సర్దుతుంది.

### Counting parameters {#counting-parameters}

"ఈ model లో 7 billion parameters ఉన్నాయి" అంటే weights, biases అన్నీ కలిపి అని. మీరే లెక్కపెట్టొచ్చు. 2 inputs, 32 neurons ఉన్న layer లో 2 × 32 weights, 32 biases, మొత్తం 96 parameters. Section 4 లో train చేసే చిన్న network లో మూడు layers ఉన్నాయి:

| Layer | Weights | Biases | మొత్తం |
|---|---|---|---|
| 2 → 32 | 64 | 32 | 96 |
| 32 → 32 | 1,024 | 32 | 1,056 |
| 32 → 2 | 64 | 2 | 66 |
| **అన్నీ** | | | **1,218** |

LLM కి కూడా ఇదే లెక్క. కాకపోతే ఒక్కో layer వేల numbers వెడల్పు, అలాంటి layers డజన్లకొద్దీ.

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

### Reading shapes {#reading-shapes}

PyTorch లో beginners కి వచ్చే errors ఎక్కువగా shape errors. అందుకే shapes ని మాటల్లో చదవడం అలవాటు చేసుకోండి:

| Shape | ఇలా చదవండి |
|---|---|
| `(64, 2)` | 64 examples, ఒక్కోదానికి 2 numbers |
| `(64, 3, 224, 224)` | 64 images, 3 colour channels, 224 × 224 pixels |
| `(8, 512, 768)` | 8 texts, ఒక్కోదానిలో 512 tokens, ఒక్కో token కి 768 numbers |

మొదటి number దాదాపు ఎప్పుడూ **batch**: ఎన్ని examples కలిపి చేస్తున్నాం అని. ఒక్క example ఉన్నా models దీన్ని అడుగుతాయి. మీ దగ్గర `(3, 224, 224)` shape లో ఒక్క image ఉంటే, `image.unsqueeze(0)` తో తప్పిపోయిన dimension కలపండి. అప్పుడు `(1, 3, 224, 224)` అవుతుంది.

### Data types decide memory {#data-types-decide-memory}

ప్రతి number కి ఎన్ని bits వాడుతున్నామో `dtype` చెప్తుంది. అదే నేరుగా memory అవుతుంది:

| dtype | ఒక్కో number కి bytes | 7 billion parameters ఉన్న model కి |
|---|---|---|
| `float32` | 4 | 28 GB |
| `float16` / `bfloat16` | 2 | 14 GB |
| 8-bit | 1 | 7 GB |
| 4-bit | 0.5 | 3.5 GB |

**Quantization** అంటే ఇంతే: ప్రతి number ని తక్కువ bits తో దాచి, కొంచెం ఖచ్చితత్వం వదులుకోవడం. Weeks 13, 14 లో మళ్లీ చూస్తాం. ఇది కూడా weights పెట్టుకోవడానికి మాత్రమే. Training కి దీనికి చాలా రెట్లు కావాలి, ఎందుకంటే ప్రతి weight కి gradients, optimizer రాసుకునే వివరాలు కూడా PyTorch దాచుకుంటుంది.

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

### Where does -16 come from? {#where-does--16-come-from}

ఒక్కసారి చేతితో లెక్కేస్తే autograd మాయాజాలం లాగా అనిపించదు. మన లెక్కలో రెండు steps ఉన్నాయి:

1. `inside = w * 2 - 10`. w = 3 అయితే **-4**. w ఒకటి పెరిగితే `inside` **2** పెరుగుతుంది.
2. `loss = inside ** 2`. అంటే **16**. Square కి slope 2 × inside, అంటే **-8**.

Chain rule చెప్పేది ఒక్కటే: దారిలో ఉన్న slopes ని గుణించు. 2 × (-8) = **-16**. PyTorch print చేసింది కూడా అదే. వంద layers ఉన్న network అంటే పొడవైన chain, అంతే. పని మాత్రం అదే: "వెనక నుంచి ముందుకి slopes గుణించుకుంటూ రా".

### From gradient to learning {#from-gradient-to-learning}

Gradient దిశ మాత్రమే చెప్తుంది. నేర్చుకోవడం అంటే అడుగులు వేయడం:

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

నాలుగు steps లో `w` దాదాపు 5 కి చేరింది. అడుగులు వాటంతట అవే చిన్నవి అవుతున్నాయి చూడండి: లోయ అడుగు దగ్గర వాలు తక్కువ, అందుకే gradient కూడా చిన్నది.

ఇందులో రెండు lines చాలామందికి అర్థం కావు. `torch.no_grad()` అంటే "ఇది సర్దుబాటు మాత్రమే, లెక్కలో భాగం కాదు, track చేయకు" అని. `w.grad.zero_()` పాత gradient ని తుడిచేస్తుంది, ఎందుకంటే PyTorch కొత్త gradients ని పాతవాటికి **కలుపుతుంది**. నిజమైన code లో ఈ రెండు పనులూ optimizer చేసేస్తుంది, ఇప్పుడే చూద్దాం.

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

### What happened in there? {#what-happened-in-there}

Numbers వెంట వెళ్దాం. 1,600 training points, 64 చొప్పున batches. అంటే data మొత్తం ఒకసారి చూడటానికి 1,600 ÷ 64 = **25 batches**. ప్రతి batch కి ఒక చిన్న update. ఇరవై సార్లు (**epochs**) చూస్తే **500 updates**. ప్రతిసారీ 1,218 parameters అన్నీ కొంచెం కొంచెం కదులుతాయి.

మొత్తం data ఒకేసారి కాకుండా, లేదా ఒక్కో point కాకుండా, batches ఎందుకు?

| | ఒక్కో point | 64 batch | మొత్తం ఒకేసారి |
|---|---|---|---|
| **ప్రతి అడుగు దిశ** | అటూ ఇటూ ఊగుతుంది | సరిపోయేంత బాగుంటుంది | ఖచ్చితం |
| **ఒక pass లో అడుగులు** | 1,600 | 25 | 1 |
| **Memory** | చాలా తక్కువ | మధ్యస్థం | అసలు సరిపోకపోవచ్చు |

Batch అంటే మధ్య దారి: దిశ దాదాపు సరిగ్గా తెలుస్తుంది, అడుగులు ఎక్కువ పడతాయి, GPU ఖాళీగా ఉండదు.

**Raw scores.** ప్రతి point కి model చివర్లో `[-1.3, 2.1]` లాంటి రెండు మామూలు numbers ఇస్తుంది. ఇవి **logits**, probabilities కాదు. `CrossEntropyLoss` లోపలే softmax ఉంది. మీరు ఇంకోటి కలిపితే రెండుసార్లు అవుతుంది, నేర్చుకోవడం నెమ్మదిస్తుంది. ఏ error రాదు కాబట్టి ఈ bug చాలామందికి దొరకదు. మనిషికి probability చూపించాలనుకున్నప్పుడు మాత్రం `torch.softmax(model(point), dim=1)` వాడండి.

**Test set.** 400 points పక్కన పెట్టి చివర్లో మాత్రమే చూశాం. నిజమైన project లో మూడో భాగం కూడా ఉంటుంది: **validation** set. ప్రతి epoch తర్వాత దాన్ని చూస్తారు. Model అసలు విషయం నేర్చుకోవడం ఆపేసి, examples ని బట్టీ పట్టడం ఎప్పుడు మొదలుపెట్టిందో అలాగే తెలుస్తుంది.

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

### The learning rate comes first {#the-learning-rate-comes-first}

ఒక్క setting మాత్రమే మార్చే అవకాశం ఉంటే, ఇదే మార్చండి. పొగమంచులో కొండ దిగుతున్నట్టు ఊహించుకోండి. మరీ చిన్న అడుగులేస్తే వచ్చే ఏడాది చేరతారు. మరీ పెద్ద దూకులు దూకితే లోయ దాటేసి అవతలి వైపు ఇంకా ఎత్తులో పడతారు, మళ్లీ మళ్లీ. పై table లో `nan` వచ్చేది ఇలాగే.

మొదలుపెట్టడానికి మంచి values: చిన్న network ని మొదటి నుంచి AdamW తో train చేస్తే `0.001` దగ్గర, transformer fine-tuning కి `0.00002` (`2e-5` అని రాస్తారు) దగ్గర. Fine-tuning కి ఇంత చిన్నది ఎందుకంటే model కి ఇప్పటికే చాలా తెలుసు. పెద్ద అడుగులేస్తే అదంతా చెరిగిపోతుంది.

### How to debug a model that won't learn {#how-to-debug-a-model-that-wont-learn}

ఈ వరుసలో చూడండి. ఒక్కో step తొందరగా అయిపోతుంది, ఒక రకం problems మొత్తం పక్కన పెట్టేస్తుంది:

1. **Data చూడండి.** ఐదు examples, వాటి labels print చేయండి. Labels తారుమారు కావడమే అన్నిటికంటే ఎక్కువగా జరిగే తప్పు. ఏ setting తోనూ అది సరికాదు.
2. **మొదటి loss చూడండి.** రెండు classes, random weights అయితే 0.69 దగ్గర ఉండాలి (-log 0.5). 15 వచ్చిందంటే training మొదలవ్వకముందే ఏదో తప్పుంది.
3. **పది examples ని బట్టీ పట్టించండి.** పది examples తోనే కొన్ని వందల steps train చేయండి. Loss దాదాపు సున్నా కావాలి. కాకపోతే code లో bug ఉంది.
4. **మూడు learning rates try చేయండి:** 0.01, 0.001, 0.0001. Loss ఎలా తగ్గుతుందో పోల్చండి.
5. **అప్పుడు మాత్రమే** model సైజు, ఆకారం మార్చండి.

చాలామంది 5 తో మొదలుపెట్టి ఒక రోజు పోగొట్టుకుంటారు.

Table లో చెప్పిన **gradient clipping** అంటే `loss.backward()` కి, `optimizer.step()` కి మధ్యలో ఒక్క line. మరీ పొడవైన అడుగుని కుదిస్తుంది:

```python
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
```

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

### The same idea, three designs {#the-same-idea-three-designs}

ప్రతి architecture, తన data ఎలా ఉంటుందో అని వేసిన ఒక అంచనా.

**దగ్గర్లో ఉన్నవి కలిసి ఉంటాయని CNN అనుకుంటుంది.** Photo లో పైన ఎడమవైపు ఉన్నా, కింద కుడివైపు ఉన్నా కన్ను కన్నే. అందుకే CNN 3 × 3 pixels లాంటి ఒక చిన్న filter తీసుకుని image అంతా జరుపుతుంది. అన్ని చోట్లా అవే తొమ్మిది weights. 224 × 224 colour photo మీద MLP వాడితే, మొదటి layer లో **ఒక్కో neuron కే** దాదాపు 150,000 weights కావాలి.

**వరుస ముఖ్యం అని RNN అనుకుంటుంది.** చిన్న notepad పట్టుకుని చదివే మనిషి లాంటిది: ఒక పదం చదువు, note మార్చు, తర్వాతి పదం చదువు. 500వ పదం దగ్గరికి వచ్చేసరికి, మొదటి పదం గురించి రాసిన note వందలసార్లు మారిపోయి ఉంటుంది.

**Transformer లో ప్రతి పదం మిగతా పదాలన్నిటినీ చూస్తుంది.** ఈ sentence చూడండి:

> The trophy didn't fit in the suitcase because **it** was too big.

"It" అంటే ఏంటి? Trophy అని మీకు తెలుసు, పెద్దది కాబట్టే పట్టలేదు. అది తెలుసుకోవాలంటే model "it" ని "trophy", "suitcase", "fit", "big" తో ఒకేసారి కలపాలి. Attention చేసేది సరిగ్గా ఇదే: ప్రతి పదానికి, మిగతా పదాలు ఒక్కోటి ఎంత ముఖ్యమో లెక్కేసి, ఆ వాటాల ప్రకారం కలుపుతుంది. "Big" ని "small" అని మారిస్తే "it" అంటే suitcase అవుతుంది, మంచి model attention కూడా అటు మారుతుంది.

దీనికి ధర: 1,000 పదాలంటే 1,000 × 1,000 పోలికలు. Text రెట్టింపైతే పని దాదాపు నాలుగు రెట్లు. పొడవైన contexts ఖరీదు కావడానికి ఇది ఒక కారణం.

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

### One training step of an LLM {#one-training-step-of-an-llm}

ఇందులో దాచిన రహస్యం ఏదీ లేదని చూడటానికి, "The cat sat on the mat" అనే sentence మీద language model ఒక training step ఎలా చేస్తుందో చూద్దాం:

1. **Forward pass.** Model "The cat sat on the" చదివి, తనకి తెలిసిన ప్రతి token కి score ఇస్తుంది. Softmax వాటిని probabilities చేస్తుంది. "mat" కి 0.01, "floor" కి 0.30 వచ్చింది అనుకుందాం.
2. **Loss.** అసలు తర్వాతి పదం "mat". Cross-entropy -log(0.01) = **4.6**. Model కి పెద్ద ఆశ్చర్యం.
3. **Backward pass.** ఆ తక్కువ score కి కోట్ల weights లో ఒక్కోటి ఎంత కారణమో autograd లెక్కేస్తుంది.
4. **Update.** AdamW అన్నిటినీ కొంచెం కొంచెం జరుపుతుంది. ఈసారి "mat" కి 0.012 రావచ్చు.

Section 4 లో circle example ఏ ఇది. Weights ఎక్కువ, ప్రశ్న కష్టం, అంతే. కోట్ల కోట్ల పదాల మీద ఇదే మళ్లీ మళ్లీ చేస్తే, loss ఇంకా తగ్గించడానికి అన్నిటికంటే తేలికైన దారి grammar, నిజాలు, కొంత ఆలోచించడం నేర్చుకోవడమే అవుతుంది.

మనకి తెలిసిన ఒక విషయం కూడా దీనితో అర్థమవుతుంది. Model ని **వచ్చే అవకాశం ఉన్న** పదం చెప్పడానికి train చేశారు, **నిజమైన** పదం చెప్పడానికి కాదు. తెలియనప్పుడు కూడా నమ్మేలా ఉన్న జవాబుకి మంచి score వస్తుంది. Hallucinations వచ్చేది అక్కడి నుంచే (Week 6).

### What to practise next {#what-to-practise-next}

- Circle example ని మార్చండి: circle చిన్నది చేయండి, మూడో class కలపండి, 32 బదులు 8 neurons వాడండి. Run చేసే ముందు ఏమవుతుందో ఊహించండి.
- `optimizer.zero_grad()` తీసేసి loss ఏమవుతుందో చూడండి.
- 1,600 బదులు 50 points తో train చేసి, training accuracy ని test accuracy తో పోల్చండి. ఆ తేడానే overfitting. దాని గురించి చదవడం కంటే ఒక్కసారి చూస్తే ఎక్కువ అర్థమవుతుంది.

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
