---
title: "Model Packaging & Serving"
description: "Train చేసిన model ని నిజమైన service గా మార్చడం: save చేయడం, pack చేయడం, FastAPI, BentoML, Docker, health checks, GPU, scaling."
weight: 20
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో model train చేసి, MLflow లో track చేశాం. కానీ ఇప్పుడు ఆ model ఒక Python process లోపలో, ఎవరిదో laptop లో file గానో ఉంది. ఇంకెవరూ వాడలేరు. ఈ page లో దాన్ని **service** గా మారుద్దాం: ఏ app అయినా network ద్వారా పిలిచి, నమ్మకంగా, fast గా prediction తీసుకోగలగాలి.

ఇంట్లో అమ్మ చేసిన అద్భుతమైన బిర్యానీని hotel లో వందలమందికి వడ్డించాలి అనుకోండి. రుచి ఒక్కటే చాలదు. Recipe ని కచ్చితంగా రాయాలి (**serialization**), సామాన్లు, గిన్నెలు కలిపి pack చేయాలి (**packaging**), orders తీసుకునే counter పెట్టాలి (**API**), ఎక్కడైనా ఒకేలా పనిచేసే వంటగది కావాలి (**container**), తెరిచే ముందు అన్నీ రెడీనా చూడాలి (**health checks**), రద్దీ సమయంలో ఇంకా వంటవాళ్లు కావాలి (**scaling**).

```text
 Trained model ──► Serialize ──► Package ──► Wrap in an API ──► Containerize ──► Deploy & scale
 (in memory)       (.onnx,       (model +     (FastAPI or        (Docker image)   (Kubernetes,
                    .joblib)      preprocessing BentoML)                            health probes, HPA)
                                  + schema)
```

Week 2 లో చూసిన Python, FastAPI, Pydantic, Week 1 లో చూసిన Docker, Kubernetes probes, HPA, Prometheus అన్నీ ఇక్కడ వాడతాం. Serve చేసేది ML model అయినప్పుడు **ఏం మారుతుందో** దాని మీద దృష్టి పెడదాం.

---

## 1. Model Serialization Techniques {#1-model-serialization-techniques}

> **ఒక్క మాటలో:** Serialization అంటే train అయిన model ని file గా save చేయడం, వేరే program తర్వాత తెరిచి వాడుకునేలా. ఎక్కడ, ఎలా నడపగలరో ఆ file format నిర్ణయిస్తుంది.

Model గంటల తరబడి train అయింది. చివరికి మిగిలింది కొన్ని numbers (parameters). అవి ఇప్పుడు memory లో మాత్రమే ఉన్నాయి. Process ఆగితే అన్నీ పోతాయి. వాటిని మళ్లీ తెరవగలిగేలా file గా save చేయడమే **serialization**. Game లో "save" కొట్టినట్టు.

కానీ ఏ format లో save చేస్తారన్నది ముఖ్యం. వేరే framework లో తెరవగలమా, library version మారితే పనిచేస్తుందా, ఎంత fast గా నడుస్తుంది, అన్నీ దాని మీదే ఆధారపడతాయి. తప్పుగా ఎంచుకుంటే నెలల తర్వాత తెలుస్తుంది.

**Pickle, Joblib:** Python లో ఏదైనా save చేసే tools. Scikit-learn models ని దాదాపు అందరూ ఇలాగే save చేస్తారు. పెద్ద NumPy arrays ఉంటే joblib మంచిది.

```python
import joblib
from sklearn.ensemble import RandomForestClassifier

# Save
model = RandomForestClassifier(n_estimators=100)
model.fit(X_train, y_train)
joblib.dump(model, 'model.joblib')

# Load
loaded_model = joblib.load('model.joblib')
predictions = loaded_model.predict(X_test)
```

Pickle తో పెద్ద సమస్య **security**. Pickle file తెరిస్తే అందులో ఉన్న code run అవుతుంది. తెలియనివాళ్లు ఇచ్చిన file మీ machine లో ఏదైనా చేయగలదు. నమ్మే files మాత్రమే తెరవండి. రెండో సమస్య **versions**: scikit-learn 1.1 తో save చేసింది 1.3 లో తెరుచుకోకపోవచ్చు. కొద్ది రోజుల పనికి పర్వాలేదు, సంవత్సరాల తర్వాత కూడా తెరవాల్సిన production models కి ఇది risk.

**PyTorch:** రెండు దారులు ఉన్నాయి. మొదటిది state dictionary, అంటే నేర్చుకున్న numbers మాత్రమే, model ఆకారం కాదు (`torch.save` తో):

```python
import torch

# Save only parameters
torch.save(model.state_dict(), 'model_weights.pth')

# Load requires having the model class definition available
model = MyModelClass(config)  # Must define architecture first
model.load_state_dict(torch.load('model_weights.pth', weights_only=True))  # load tensors only, no arbitrary code
model.eval()  # switch off training-only behavior such as dropout
```

PyTorch వాళ్లు చెప్పేది ఇదే. File చిన్నది, అందులో code ఉండదు. Load చేయాలంటే model class code మీ దగ్గర ఉండాలి. అది మంచిదే, ఆకారం మీ codebase లో స్పష్టంగా ఉంటుంది. కానీ deploy చేసే చోట కూడా ఆ code కావాలి.

రెండోది `torch.save(entire_model)`: అంతా కలిపి pickle తో save చేస్తుంది. సులువే, కానీ pickle సమస్యలన్నీ వస్తాయి.

**TensorFlow SavedModel:** Model మొత్తాన్ని ఒక folder గా save చేస్తుంది, లెక్కల graph, weights రెండూ. Python లేకుండానే TensorFlow Serving, TensorFlow Lite తో నడపొచ్చు.

```python
import tensorflow as tf

# Export a Keras model as a SavedModel directory (for TF Serving, TF Lite, etc.)
model.export('saved_model/my_model')

# Load it back (no Keras or model class code needed)
loaded = tf.saved_model.load('saved_model/my_model')
predictions = loaded.serve(input_batch)

# For saving/reloading in Keras itself, use the single-file .keras format:
model.save('my_model.keras')
reloaded = tf.keras.models.load_model('my_model.keras')
```

Python, Java, C++, Go నుంచి వాడొచ్చు, mobile, చిన్న devices మీద కూడా నడుస్తుంది.

**ONNX (Open Neural Network Exchange):** ఏ framework కి అయినా పనిచేసే format. PyTorch లేదా TensorFlow లో train చేసి ONNX గా మారిస్తే, **ONNX Runtime** అనే fast engine తో నడపొచ్చు. అసలు framework install చేయక్కర్లేదు. Training చేసే చోట complicated code ఉన్నా, serving చిన్నగా, fast గా ఉంటుంది.

```python
import torch.onnx

# Export PyTorch model to ONNX
dummy_input = torch.randn(1, input_size)  # Example input for tracing
torch.onnx.export(
    model,
    dummy_input,
    'model.onnx',
    export_params=True,
    opset_version=17,
    input_names=['features'],
    output_names=['predictions'],
    dynamic_axes={
        'features': {0: 'batch_size'},    # First dimension is variable
        'predictions': {0: 'batch_size'}
    }
)

# Load and run with ONNX Runtime
import onnxruntime as ort
session = ort.InferenceSession('model.onnx')
result = session.run(
    output_names=['predictions'],
    input_feed={'features': X_test_numpy}
)
```

> **కొత్త PyTorch:** ఈమధ్య versions మామూలుగా కొత్త ONNX exporter వాడతాయి (`dynamo=True`). అందులో మారే sizes ని `dynamic_axes` బదులు `dynamic_shapes` తో చెప్తారు. పైన ఉన్నది పాత పద్ధతి, ఇప్పటికీ ఎక్కువ code లో ఇదే కనిపిస్తుంది.

ONNX Runtime మీ hardware ని బట్టి తనే speed పెంచుకుంటుంది. అదే file CPU, NVIDIA GPU, Apple, ARM processors మీద నడుస్తుంది.

**MLflow Model format:** ఏ model ని అయినా ఒకే రకం కవర్ లో పెట్టినట్టు. లోపల model ఏ రకం, input/output schema, example input, ఏ environment కావాలి అన్నీ ఉంటాయి. అందుకే MLflow ఏ model ని అయినా ఒకే API తో serve చేయగలదు.

**ఏది ఎంచుకోవాలి?** మీరు ఎక్కడ నడుపుతారో దాన్ని బట్టి:

| పరిస్థితి | మంచి choice | జాగ్రత్త |
|---|---|---|
| scikit-learn, Python లోనే ఉంటుంది | joblib (పంచుకోవడానికి `skops` safe) | Library versions fix చేయండి, నమ్మే files నే తెరవండి |
| PyTorch, production speed కావాలి | ONNX (+ ONNX Runtime) | కొన్ని custom operations మారకపోవచ్చు |
| PyTorch, PyTorch లోనే ఉంటుంది | `state_dict` (`.pt`) | Load కి model class code కావాలి |
| Mobile, చిన్న devices | TensorFlow Lite లేదా ONNX | పట్టాలంటే quantize చేయాల్సి రావచ్చు |
| Registry గా MLflow వాడుతున్నారు | MLflow model format | లోపల పైవాటిలో ఒకటి ఉంటుంది |
| చాలా languages నుంచి వాడాలి | ONNX లేదా TF SavedModel | |
| LLM weights | `safetensors` | Week 13 లో చూద్దాం |

---

## 2. Model Packaging Strategies {#2-model-packaging-strategies}

> **ఒక్క మాటలో:** అన్నం, కూర, పెరుగు అన్నీ సర్దిన lunch carrier లాగా, model తో పాటు దానికి కావాల్సినవన్నీ ఒకే package లో పెట్టండి.

Model file ఒక్కటే చాలదు. దాంతో పాటు preprocessing, features, config, libraries, serving code అన్నీ కావాలి. వీటన్నిటినీ కలిపి ఒకేచోట పెట్టడమే packaging.

ఒకే rule: **raw input నుంచి prediction దాకా కావాల్సినవన్నీ package లో ఉండాలి.** ఇంకొకరికి ఇస్తే, "అయ్యో, ఇది కూడా కావాలి" అని మీకు phone రాకూడదు. Furniture కొంటే screws, tool, instructions అన్నీ box లోనే ఉండాలి కదా.

**పూర్తి package లో ఏం ఉండాలి?**

- **Model file:** మీరు ఎంచుకున్న format లో.
- **Preprocessing pipeline:** fit చేసిన transformers. ఎక్కువ తప్పులు ఇక్కడే జరుగుతాయి. Model save చేసి, StandardScaler, LabelEncoder, tokenizer మర్చిపోతారు. అప్పుడు inputs వేరేగా తయారవుతాయి, model చెత్త జవాబులు ఇస్తుంది.
- **Feature definitions:** ఏ features, ఏ వరుసలో, ఏ types, ఏ హద్దుల్లో. JSON Schema లేదా Pydantic లో రాస్తే, model దాకా వెళ్లకముందే తప్పు input ని ఆపొచ్చు.
- **Dependencies:** ఏ packages, ఏ versions. requirements.txt లేదా environment.yml లో సరిగ్గా fix చేసి.
- **Serving code:** request తీసుకుని, preprocess చేసి, model నడిపి, జవాబు ఇచ్చే code. FastAPI, Flask, లేదా వేరే tool.
- **Configuration:** model పేరు, version, batch size, timeout, device.

```
model_package/
├── model/
│   ├── weights.onnx           # Serialized model
│   ├── preprocessor.joblib    # Fitted preprocessing pipeline
│   ├── feature_schema.json    # Input feature definitions
│   └── model_config.json      # Model metadata
├── src/
│   ├── predictor.py           # Inference logic
│   ├── preprocessing.py       # Feature transformation code
│   └── postprocessing.py      # Output formatting
├── requirements.txt           # Pinned dependencies
└── Dockerfile                 # Container build specification
```

**MLflow pyfunc:** మీ సొంత logic ఉన్న ఏ Python model ని అయినా ఒకే పద్ధతిలో pack చేయడానికి. `mlflow.pyfunc.PythonModel` నుంచి class చేసి, `predict` method రాస్తే చాలు. మిగతాది MLflow చూసుకుంటుంది.

```python
import mlflow.pyfunc
import pandas as pd

class FraudDetectionModel(mlflow.pyfunc.PythonModel):
    def load_context(self, context):
        import joblib
        import onnxruntime as ort
        
        # Load artifacts from the MLflow artifact store
        self.preprocessor = joblib.load(
            context.artifacts["preprocessor"]
        )
        self.session = ort.InferenceSession(
            context.artifacts["onnx_model"]
        )
        
    def predict(self, context, model_input):
        # Apply preprocessing
        features = self.preprocessor.transform(model_input)
        
        # Run inference
        result = self.session.run(
            output_names=["probability"],
            input_feed={"features": features.astype("float32")}
        )
        
        return pd.DataFrame({
            "fraud_probability": result[0].flatten(),
            "is_fraud": result[0].flatten() > 0.7
        })

# Log the complete packaged model
with mlflow.start_run():
    mlflow.pyfunc.log_model(
        name="fraud_model",              # older MLflow 2.x code uses artifact_path=
        python_model=FraudDetectionModel(),
        artifacts={
            "preprocessor": "artifacts/preprocessor.joblib",
            "onnx_model": "artifacts/model.onnx"
        },
        pip_requirements=["onnxruntime", "scikit-learn", "pandas"],
        input_example=sample_input,
        signature=mlflow.models.infer_signature(sample_input, sample_output)
    )
```

**BentoML:** ఇలాంటిదే, production కి కావాల్సిన అదనపు features తో. **Service** అంటే requests ని ఎలా చూసుకోవాలో చెప్పే Python class. **Bento** అంటే అన్నీ కలిసిన package: code, models, dependencies, Dockerfile. చిన్న రుచి (Section 7 లో పూర్తిగా):

```python
import bentoml
import numpy as np

@bentoml.service
class FraudDetection:
    def __init__(self):
        # Load the model once, when the service starts
        self.session = bentoml.onnx.load_model("fraud_model:latest")

    @bentoml.api
    def predict(self, features: np.ndarray) -> np.ndarray:
        return self.session.run(None, {"features": features.astype(np.float32)})[0]
```

**అన్నీ ఉన్న Docker image:** Production కి ఇదే అన్నిటికంటే మంచిది. OS, libraries, Python, packages, code అన్నీ లోపలే. Docker ఉన్న ఎవరైనా నడపొచ్చు.

ఇక్కడ ఒక ఎంపిక ఉంది. అన్నీ image లోనే పెడితే ఎక్కడైనా ఒకేలా పనిచేస్తుంది, కానీ చిన్న మార్పుకి కూడా మళ్లీ build చేయాలి. Config ని బయట నుంచి తెస్తే మార్చడం సులువు, కానీ నడిచేటప్పుడు ఆ బయటి service కావాలి. Production ML కి **అన్నీ లోపల పెట్టడం** వైపే మొగ్గండి. ఒకేలా పనిచేయడం ఎక్కువ విలువైనది.

---

## 3. REST API for ML Inference {#3-rest-api-for-ml-inference}

> **ఒక్క మాటలో:** REST API మీ model ని ఒక web address వెనక పెడుతుంది. ఏ program అయినా JSON పంపి prediction తెచ్చుకోవచ్చు.

Model code ని నేరుగా పిలవాలంటే అదే language, అదే libraries కావాలి. **REST API** పెడితే HTTP request పంపగలిగే ఏ system అయినా, ఏ language నుంచి అయినా prediction అడగొచ్చు.

ML లో పద్ధతి సింపుల్: client ఒక HTTP POST request లో input పంపుతుంది, server model నడిపి జవాబు ఇస్తుంది. రెండు వైపులా JSON.

**API design** లో కొన్ని నిర్ణయాలు:

**Request ఎలా ఉండాలి?** ఒక్కో request లో ఒకటే example ఆ, చాలా ఆ? చాలా కలిపి పంపితే GPU బాగా వాడుకుంటుంది, కానీ client కి కొంచెం కష్టం. మంచి దారి: రెండూ support చేయండి. ఒక్కటి వస్తే దాన్ని లోపల "ఒకటే ఉన్న batch" గా చూడండి.

```text
// Single-item request
POST /v1/predict
{
  "features": {
    "transaction_amount": 245.50,
    "merchant_category": "electronics",
    "user_account_age_days": 847,
    "hour_of_day": 14
  }
}

// Batched request
POST /v1/predict/batch
{
  "instances": [
    {"transaction_amount": 245.50, "merchant_category": "electronics", ...},
    {"transaction_amount": 89.99, "merchant_category": "grocery", ...}
  ]
}
```

**Response ఎలా ఉండాలి?** కనీసం prediction. ఇంకా మంచిది: ఎంత నమ్మకమో కూడా. అన్నిటికంటే మంచిది: వీటితో పాటు request ID, ఎంతసేపు పట్టింది, ఏ model version జవాబు చెప్పింది.

```text
// Response
{
  "request_id": "req-9f7c3e2a",
  "model_version": "v2.1.0",
  "predictions": [
    {
      "fraud_probability": 0.87,
      "is_fraud": true,
      "confidence": "high"
    }
  ],
  "processing_time_ms": 23,
  "timestamp": "2024-01-15T14:23:41.123Z"
}
```

**API versioning:** Input, output ఆకారం మారితే, వాడేవాళ్ల code పాడవుతుంది. `/v1/predict`, `/v2/predict` అని పెడితే రెండూ ఒకేసారి నడుస్తాయి, వాళ్లు తీరిగ్గా మారొచ్చు.

**Input validation:** Model చూడకముందే data ని check చేయండి: కావాల్సిన fields ఉన్నాయా, types సరైనవా, values హద్దుల్లో ఉన్నాయా. తప్పైతే స్పష్టమైన message తో HTTP 422 ఇవ్వండి. లేకపోతే అర్థం కాని error, ఇంకా ఘోరం, error లేకుండా తప్పు జవాబు వస్తుంది.

**POST ఆ, GET ఆ?** ఎప్పుడూ POST. Input data body లో వెళ్లాలి, ప్రతి call కి logging, billing లాంటివి కూడా జరుగుతాయి. GET లో URL లో data పెట్టడం తప్పు.

**Errors ని ఒకేలా చెప్పండి:**

- HTTP 422: input తప్పు, ఏ field తప్పో చెప్పండి.
- HTTP 500: model లో సమస్య, request ID ఇవ్వండి.
- HTTP 504: చాలా ఎక్కువసేపు పట్టింది.
- HTTP 401: login లేదు.
- HTTP 429: హద్దు కంటే ఎక్కువ requests.

**OpenAPI specification:** మీ API గురించి పూర్తి document: endpoints, schemas, errors. FastAPI దీన్ని తనే తయారుచేస్తుంది. దీని నుంచి వాడేవాళ్లు client code కూడా automatic గా తయారుచేసుకోవచ్చు. Hotel లో menu card లాంటిది.

---

## 4. Batch vs Real-Time Inference {#4-batch-vs-real-time-inference}

> **ఒక్క మాటలో:** Real-time అంటే ఇప్పుడు ఒక customer కి వడ్డించే waiter. Batch అంటే రాత్రంతా 500 భోజనాలు వండే వంటగది. చాలా systems రెండూ వాడతాయి.

Model ని వాడటానికి రెండు పూర్తిగా వేరే దారులు: అడిగిన వెంటనే ఒక్క జవాబు, లేదా పెద్ద గుట్టని ఒకేసారి, సమయం పెట్టుకుని. Order చేస్తే వేసే దోసె ఒకటి, పెళ్లికి వెయ్యి మందికి వండటం ఇంకోటి.

| | Real-time (online) | Batch (offline) |
|---|---|---|
| **ఎవరు ఆగుతున్నారు?** | User లేదా system, ఇప్పుడే | ఎవరూ లేరు, results దాచుకుంటాం |
| **ఎంత సమయం?** | Milliseconds | నిమిషాలు నుంచి గంటలు |
| **ముఖ్యమైన కొలత** | Latency (p99) | ఎన్ని చేయగలం, ఒక్కోదానికి ఎంత ఖర్చు |
| **Model memory లో** | ఎప్పుడూ | Job నడిచేటప్పుడు మాత్రమే |
| **Example** | Card payment ఒప్పుకోవాలా, ఆపాలా | రాత్రి ప్రతి customer కి churn score |

**Real-time inference:** అడిగిన వెంటనే milliseconds లో జవాబు. Model ఎప్పుడూ రెడీగా ఉంటుంది. రెండు కొలతలు: ఒక్కో prediction ఎంత fast (latency), సెకనుకి ఎన్ని (throughput).

వెంటనే నిర్ణయం కావాల్సిన చోట వాడతారు: payment లో fraud చూడటం, app తెరవగానే ఏం చూపించాలో, type చేస్తుంటే suggestions.

దీనికి ఖర్చు ఎక్కువ. Model ఎప్పుడూ memory లో ఉండాలి, ఎవరూ అడగకపోయినా. GPU రెడీగా ఉండాలి, request వచ్చాక machine తెచ్చుకోవడం కుదరదు. Model load అయ్యే ఆలస్యం (cold start) user కి కనిపించకూడదు. రద్దీలో కూడా p99, p99.9 latency హద్దులో ఉండాలి.

**Batch inference:** చాలా examples ని ఒక సమయం పెట్టుకుని ఒకేసారి. ఎవరూ ఎదురుచూడరు. ముఖ్యమైనది గంటకి ఎన్ని చేయగలం, ఎంత ఖర్చు.

అందరికీ ఒకేసారి కావాల్సినవాటికి ఇది: అందరు users కి personalized emails, రాత్రి తయారుచేసే recommendations, ఈరోజు వచ్చిన loan applications అన్నిటికీ risk score.

ఇది చవక. Job కోసం model load చేసి, అయ్యాక తీసేయొచ్చు. తక్కువ ధర ఉన్న spot instances వాడొచ్చు. ఒక example తప్పుగా ఉంటే దాన్ని రాసుకుని వదిలేస్తే చాలు, మొత్తం ఆగదు.

**రెండూ కలిపి (hybrid):** చాలా నిజమైన systems ఇలాగే ఉంటాయి. బరువైన పని ముందే batch లో చేసి దాచుకుంటారు, అడిగినప్పుడు దాన్ని వాడుకుంటారు. ఉదాహరణకి, మీకు ఏం ఇష్టమో చివరి 30 రోజుల నుంచి రాత్రి లెక్కిస్తారు. మీరు app తెరవగానే ఆ result కి, ఇప్పుడు చేస్తున్నది కలిపి చూపిస్తారు. Hotel లో మసాలా ముందే రుబ్బి ఉంచి, order వచ్చాక కూర చేసినట్టు.

**Mini-batch inference:** మధ్య దారి. Server చాలా కొద్దిసేపు (10-50ms) ఆగి, వచ్చిన requests (16-32 దాకా) కలిపి GPU మీద ఒకేసారి నడుపుతుంది. Client కి ఏ తేడా తెలియదు, GPU మాత్రం చాలా బాగా వాడుకుంటుంది. TensorFlow Serving, NVIDIA Triton లోపల ఇలాగే చేస్తాయి. Lift కొన్ని seconds ఆగి అందరినీ ఎక్కించుకున్నట్టు.

---

## 5. Synchronous vs Asynchronous Serving {#5-synchronous-vs-asynchronous-serving}

> **ఒక్క మాటలో:** Synchronous అంటే phone call: జవాబు వచ్చేదాకా line లోనే ఉంటారు. Asynchronous అంటే hotel లో token: ఇప్పుడు number, తర్వాత భోజనం.

ప్రశ్న ఇది: client జవాబు కోసం **అక్కడే ఆగుతుందా**, తర్వాత తీసుకుంటుందా? Tiffin center లో నిలబడి తీసుకోవడం ఒకటి, token తీసుకుని పిలిచినప్పుడు వెళ్లడం ఇంకోటి.

**Synchronous serving:** Request పంపి, జవాబు వచ్చేదాకా ఆగడం. రాయడం సులువు, వాడటం సులువు.

సమస్య ఏంటంటే, model కి 500ms పడితే client కూడా 500ms ఆగాలి. 30 seconds, 5 నిమిషాలు పట్టే పనికి ఇది కుదరదు, connection మధ్యలోనే తెగిపోతుంది.

100-500ms లో అయిపోయే పనికి, జవాబు లేకుండా ముందుకు వెళ్లలేనప్పుడు, ఒక server చూసుకోగలిగేంత traffic ఉన్నప్పుడు ఇది సరిపోతుంది.

**Asynchronous serving:** Client data పంపగానే ఒక job ID వస్తుంది. పని వెనక జరుగుతుంది. తర్వాత result ని client వచ్చి అడుగుతుంది (polling), లేదా server ఏ చెప్తుంది (webhook).

```text
# Asynchronous inference API design

# Step 1: Submit inference job
POST /v1/predict/async
{
  "document_text": "This is a long document that takes 10 seconds to process..."
}

# Response immediately
{
  "job_id": "job-a8f3b291",
  "status": "queued",
  "estimated_completion_ms": 12000
}

# Step 2: Poll for result
GET /v1/predict/async/job-a8f3b291

# While processing
{
  "job_id": "job-a8f3b291",
  "status": "processing",
  "progress": 0.6
}

# When complete
{
  "job_id": "job-a8f3b291",
  "status": "complete",
  "result": {...},
  "processing_time_ms": 10847
}
```

ఎక్కువసేపు పట్టే పనులకి (documents, videos, చాలా steps ఉన్న పనులు), వెంటనే అవసరం లేనివాటికి, ఒక్కసారిగా గుంపుగా requests వచ్చేచోట ఇది బాగుంటుంది.

**Message queue తో:** ఎక్కువ traffic ఉన్న production లో ఇదే పద్ధతి. Requests ఒక queue లోకి (Kafka, SQS, RabbitMQ) వెళ్తాయి. **Workers** అక్కడి నుంచి తీసుకుని, model నడిపి, result ని job ID తో database లో పెడతాయి. రద్దీ పెరిగితే workers ని పెంచితే చాలు, API ని ముట్టుకోనక్కర్లేదు.

**Streaming (Server-Sent Events, WebSockets):** జవాబు ముక్కలు ముక్కలుగా తయారయ్యే models కి: LLM ఒక్కో token రాయడం, మాటలని text చేయడం. మొత్తం అయ్యేదాకా ఆగకుండా, వస్తున్నది వస్తున్నట్టే చూపించొచ్చు.

**ఎప్పుడు ఏది?** వెంటనే కావాలంటే (autocomplete, fraud, ranking) synchronous, దాన్ని బాగా fast చేయండి. User కి ఇప్పుడే అక్కర్లేనిది ఏదైనా (documents, వెనక జరిగే recommendations) asynchronous. అది సింపుల్, గట్టిది, చవక.

---

## 6. FastAPI for Model Serving {#6-fastapi-for-model-serving}

> **ఒక్క మాటలో:** FastAPI ఒక Python function ని web API గా మారుస్తుంది. Input ని తనే check చేస్తుంది, API docs ని తనే రాస్తుంది.

Week 2 లో వాడిన FastAPI ఏ, ML APIs కి కూడా ఎక్కువమంది వాడేది. Async ఉంది, fast గా ఉంటుంది, documentation తనే చేస్తుంది, Pydantic తో inputs ని check చేస్తుంది.

పూర్తి, production కి రెడీగా ఉన్న model API ఇదిగో:

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
import numpy as np
import onnxruntime as ort
import joblib
import time
import uuid
import logging
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

# The fixed list of categories the model was trained with.
# (Never use Python's built-in hash() for encoding: it changes every time the process restarts!)
CATEGORY_CODES = {"electronics": 0, "grocery": 1, "restaurant": 2, "travel": 3, "other": 4}

# Define input/output schemas with validation (Pydantic v2, as in Week 2)
class TransactionFeatures(BaseModel):
    transaction_amount: float = Field(..., gt=0, lt=1_000_000)
    merchant_category: str = Field(..., min_length=1, max_length=50)
    user_account_age_days: int = Field(..., ge=0, le=36500)
    hour_of_day: int = Field(..., ge=0, le=23)
    
    @field_validator("merchant_category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        if v not in CATEGORY_CODES:
            raise ValueError(f"Category must be one of {sorted(CATEGORY_CODES)}")
        return v

class PredictionRequest(BaseModel):
    instances: List[TransactionFeatures]
    model_version: Optional[str] = None

class PredictionResult(BaseModel):
    fraud_probability: float
    is_fraud: bool
    confidence: str

class PredictionResponse(BaseModel):
    request_id: str
    model_version: str
    predictions: List[PredictionResult]
    processing_time_ms: float

# Prometheus metrics
INFERENCE_REQUESTS = Counter(
    'inference_requests_total', 
    'Total inference requests',
    ['model_version', 'status']
)
INFERENCE_LATENCY = Histogram(
    'inference_duration_seconds',
    'Inference latency distribution',
    buckets=[0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5]
)

# Model loaded once at startup, not per request
class ModelServer:
    def __init__(self):
        self.session = None
        self.preprocessor = None
        self.model_version = None
        self.is_ready = False
    
    def load(self):
        try:
            self.preprocessor = joblib.load("artifacts/preprocessor.joblib")
            self.session = ort.InferenceSession(
                "artifacts/model.onnx",
                providers=['CUDAExecutionProvider', 'CPUExecutionProvider']
            )
            self.model_version = "v2.1.0"
            self.is_ready = True
            logging.info(f"Model {self.model_version} loaded successfully")
        except Exception as e:
            logging.error(f"Model loading failed: {e}")
            raise

model_server = ModelServer()

# Application lifecycle: code before `yield` runs at startup, code after it at shutdown
# (older tutorials use @app.on_event("startup"), which is deprecated)
@asynccontextmanager
async def lifespan(app: FastAPI):
    model_server.load()
    yield
    logging.info("Shutting down")

app = FastAPI(
    title="Fraud Detection API",
    version="2.1.0",
    description="Real-time fraud detection for payment transactions",
    lifespan=lifespan,
)

# Health and readiness endpoints (covered fully in section 10)
@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.get("/ready")
def readiness_check():
    if not model_server.is_ready:
        raise HTTPException(status_code=503, detail="Model not loaded")
    return {"status": "ready", "model_version": model_server.model_version}

# Main inference endpoint.
# Note: plain `def`, not `async def`. Model inference is CPU/GPU-heavy work that would
# block the async event loop; FastAPI automatically runs `def` endpoints in a thread pool.
@app.post("/v1/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest):
    request_id = str(uuid.uuid4())
    start_time = time.time()
    
    try:
        # Convert to feature matrix (same column order as in training!)
        features_list = []
        for instance in request.instances:
            features_list.append([
                instance.transaction_amount,
                instance.user_account_age_days,
                instance.hour_of_day,
                CATEGORY_CODES[instance.merchant_category]  # stable encoding
            ])
        
        features_array = np.array(features_list, dtype=np.float32)
        
        # Preprocess
        features_scaled = model_server.preprocessor.transform(features_array)
        
        # Inference
        result = model_server.session.run(
            output_names=["fraud_probability"],
            input_feed={"features": features_scaled.astype(np.float32)}
        )
        
        probabilities = result[0].flatten()
        
        # Format response
        predictions = []
        for prob in probabilities:
            predictions.append(PredictionResult(
                fraud_probability=float(prob),
                is_fraud=bool(prob > 0.7),
                confidence="high" if prob > 0.9 or prob < 0.1 else "medium"
            ))
        
        processing_time = (time.time() - start_time) * 1000
        
        INFERENCE_REQUESTS.labels(
            model_version=model_server.model_version, 
            status="success"
        ).inc()
        INFERENCE_LATENCY.observe(processing_time / 1000)
        
        return PredictionResponse(
            request_id=request_id,
            model_version=model_server.model_version,
            predictions=predictions,
            processing_time_ms=processing_time
        )
    
    except Exception as e:
        INFERENCE_REQUESTS.labels(
            model_version=model_server.model_version,
            status="error"
        ).inc()
        logging.error(f"Inference error for request {request_id}: {e}")
        raise HTTPException(status_code=500, detail="Inference failed")

# Metrics endpoint for Prometheus scraping
@app.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
```

పెద్దగా ఉంది కదా, భయపడకండి. ముక్కలుగా చూడండి: input/output schemas, metrics, మొదట్లో ఒక్కసారి model load చేయడం, health endpoints, అసలు predict endpoint.

`uvicorn server:app --port 8080` తో run చేసి, `http://localhost:8080/docs` తెరిచి browser లోనే try చేయండి. తప్పు category పంపితే, model దాకా వెళ్లకముందే Pydantic నుంచి స్పష్టమైన HTTP 422 వస్తుంది.

**Async endpoints:** `async def` తో చాలా requests ని ఒకేసారి చూసుకోవచ్చు, కానీ **లోపల ఉన్నవన్నీ ఆగని పనులు అయితేనే** (ఉదా. feature store కోసం `await`). Model నడపడం CPU/GPU ని పట్టుకుని కూర్చునే పని. రెండు మంచి దారులు:

```python
# Option 1 (simplest): a plain `def` endpoint, as above. FastAPI runs it in a thread pool.
@app.post("/v1/predict")
def predict(request: PredictionRequest):
    return run_inference(request)

# Option 2: an async endpoint that awaits other I/O, then pushes the
# blocking inference to a worker thread so the event loop stays free
import asyncio

@app.post("/v1/predict")
async def predict(request: PredictionRequest):
    features = await fetch_features_from_store(request)          # non-blocking I/O
    return await asyncio.to_thread(run_inference, features)       # blocking work in a thread
```

❌ ఈ తప్పు చేయకండి: `async def predict(...)` లోపల నేరుగా `model.predict(...)` పిలవడం. అప్పుడు ప్రతి request కి, model నడిచినంతసేపు server మొత్తం గడ్డకట్టిపోతుంది.

**Middleware:** ప్రతి request కి కావాల్సిన పనులు (logging, login check, CORS) ఒకేచోట రాయడానికి. Apartment gate లో ఒకే security guard అందరినీ చూసినట్టు, ప్రతి flat ముందు ఒకరు అక్కర్లేదు:

```python
from fastapi.middleware.cors import CORSMiddleware
import time

@app.middleware("http")
async def log_requests(request, call_next):
    start = time.time()
    response = await call_next(request)
    duration = time.time() - start
    logging.info(f"{request.method} {request.url.path} "
                f"status={response.status_code} "
                f"duration={duration:.3f}s")
    return response
```

---

## 7. BentoML Fundamentals {#7-bentoml-fundamentals}

> **ఒక్క మాటలో:** BentoML కూడా FastAPI లాంటిదే, కానీ models కోసమే. Model దాచడం, batching, container build చేయడం అది చూసుకుంటుంది.

**BentoML** ML models ని pack చేసి serve చేయడానికే తయారుచేసిన framework. FastAPI అన్ని రకాల web APIs కి. BentoML కి models, batching, GPU అంటే ఏంటో ముందే తెలుసు. ("Bento" అంటే Japanese lunch box: అన్నీ సర్ది ఒకే డబ్బాలో.)

BentoML 1.2 నుంచి ముఖ్యమైన మూడు:

**Model store:** models కి local గా versions తో ఒక చోటు. Save చేస్తే `fraud_detection:abc123` లాంటి tag ఇస్తుంది. `:latest` కొత్తదాన్ని చూపిస్తుంది.

**Services:** `@bentoml.service` పెట్టిన Python classes. `__init__` లో ఒక్కసారి model load అవుతుంది. `@bentoml.api` పెట్టిన ప్రతి method ఒక HTTP endpoint. CPU, GPU, memory, timeouts కూడా ఇక్కడే చెప్తారు.

**Bentos:** Docker image లాంటిది, కానీ ML services కోసం. Code, models, dependencies, Python environment, Dockerfile అన్నీ లోపల.

```python
# save_model.py — run once after training
import bentoml

bentoml.onnx.save_model(
    "fraud_detection",
    onnx_model,
    metadata={
        "description": "Fraud detection model v2.1",
        "training_data": "transactions_2024_q1",
        "auc_roc": 0.943
    }
)
```

```python
# service.py
import bentoml
import numpy as np
from pydantic import BaseModel

CATEGORY_CODES = {"electronics": 0, "grocery": 1, "restaurant": 2, "travel": 3, "other": 4}

class TransactionInput(BaseModel):
    transaction_amount: float
    merchant_category: str
    account_age_days: int

@bentoml.service(
    resources={"cpu": "2"},          # or {"gpu": 1} for GPU serving
    traffic={"timeout": 10},
)
class FraudDetection:
    def __init__(self):
        # Runs once when the service starts: load the ONNX model from the model store
        self.session = bentoml.onnx.load_model("fraud_detection:latest")

    # Friendly endpoint: one transaction in, one answer out
    @bentoml.api(route="/v1/predict")
    def predict(self, transaction: TransactionInput) -> dict:
        features = np.array([[
            transaction.transaction_amount,
            transaction.account_age_days,
            CATEGORY_CODES[transaction.merchant_category],
        ]], dtype=np.float32)
        probability = float(self.session.run(None, {"features": features})[0][0][0])
        return {"fraud_probability": probability, "is_fraud": probability > 0.7}

    # High-throughput endpoint with adaptive batching (explained below)
    @bentoml.api(batchable=True, max_batch_size=64, max_latency_ms=100)
    def predict_batch(self, features: np.ndarray) -> np.ndarray:
        return self.session.run(None, {"features": features.astype(np.float32)})[0]
```

`bentoml serve service:FraudDetection` తో run చేసి, `http://localhost:3000` తెరిస్తే తనే తయారుచేసిన UI కనిపిస్తుంది.

**Adaptive batching:** BentoML లో అన్నిటికంటే విలువైనది. `batchable=True` పెడితే, కొద్ది సమయంలో (`max_latency_ms` దాకా) వచ్చిన requests అన్నిటినీ **ఒకే array** గా చేసి (`max_batch_size` rows దాకా) మీ function కి ఇస్తుంది. తర్వాత results ని విడదీసి ఎవరిది వాళ్లకి పంపుతుంది.

ఇది లేకపోతే ఒకేసారి వచ్చిన 100 requests కి 100 GPU calls. ఉంటే ఒకటో రెండో. GPU మీద చాలాసార్లు పది రెట్ల దాకా ఎక్కువ పని అవుతుంది. ఒక్కో ప్రయాణికుడికి ఒక్కో bus కాదు, అందరికీ ఒకే bus.

> **Online లో కనిపించే పాత code:** BentoML 1.2 కి ముందు `bentoml.Service(...)`, **runners** (`.to_runner()`), `bentoml.io.JSON` ఉండేవి. ఆ పద్ధతి ఇప్పుడు పాతది. ఇక్కడ చూపించిన `@bentoml.service` class పద్ధతే వాడండి.

**Bento build చేయడం, deploy చేయడం:**

```bash
# Describe what goes into the Bento (service, files, Python packages) in bentofile.yaml:
#   service: "service:FraudDetection"
#   include: ["*.py"]
#   python:
#     packages: ["onnxruntime", "numpy", "pydantic"]

# Build the Bento (packages everything)
bentoml build

# The Bento is now in the local Bento store
bentoml list

# Containerize the Bento (builds a Docker image)
bentoml containerize fraud_detection:latest

# Run the containerized service
docker run -p 3000:3000 fraud_detection:latest

# Or deploy to BentoCloud (BentoML's managed platform)
bentoml deploy
```

**BentoML ఆ, FastAPI ఆ?** పోటీ కాదు, రెండూ కలిసి పనిచేయగలవు. Batching, packaging, GPU లాంటి ML పనులు BentoML తనే చూసుకుంటుంది. HTTP ని మీకు కావాల్సినట్టు పూర్తిగా నియంత్రించాలంటే, లేదా ఇప్పటికే FastAPI వాడుతుంటే FastAPI. కొత్తగా మొదలుపెడితే, సింపుల్ గా కావాలంటే BentoML చాలా బాగుంటుంది. BentoML service లోపల ఉన్న FastAPI app ని కూడా పెట్టొచ్చు.

---

## 8. Model Registry Concepts {#8-model-registry-concepts}

> **ఒక్క మాటలో:** Registry అంటే మీ models official list. Serving code ఒక file పేరు బదులు "champion ఇవ్వు" అని అడుగుతుంది.

ముందు page లో MLflow Model Registry చూశాం. ఇక్కడ serving తో అది ఎలా కలుస్తుందో చూద్దాం.

**Model registry** అంటే అధికారిక జాబితా: ఏ models ఉన్నాయి, వాటి వివరాలు, ఏ environment లో ఏ version నడవాలి. ఇది లేకపోతే "production లో ఇప్పుడు ఏ model ఉంది?" అనే ప్రశ్నకి servers చూడాలి, మనుషులని అడగాలి. ఉంటే ఒక్క query చాలు.

**Registry నుంచే deployment:** Serving system registry ని గమనిస్తూ ఉంటుంది. `champion` alias మారగానే కొత్త model ని deploy చేస్తుంది. అంటే: data scientist model register చేస్తారు, ML engineer check చేసి `champion` alias ని దాని మీదికి మారుస్తారు, మిగతాది తనే జరుగుతుంది. (పూర్తిగా Git తో చేసే ఇలాంటి పద్ధతి Week 4 లో చూద్దాం.)

**Environment కి ఒక alias:** Staging లో `@challenger`, production లో `@champion` load అవుతాయి. లేదా `@staging`, `@production` అని కూడా పెట్టుకోవచ్చు:

```python
import mlflow.pyfunc
from mlflow import MlflowClient

class ModelLoader:
    def __init__(self, model_name: str, alias: str = "champion"):
        self.model_name = model_name
        self.alias = alias
        self.model = None
        self.current_version = None
    
    def load(self):
        client = MlflowClient()
        
        # Find which version currently holds this alias
        version = client.get_model_version_by_alias(self.model_name, self.alias)
        
        # Load that exact version (pinning the number avoids a race if the alias moves mid-load)
        self.model = mlflow.pyfunc.load_model(f"models:/{self.model_name}/{version.version}")
        self.current_version = version.version
        
        print(f"Loaded {self.model_name} v{self.current_version} (@{self.alias})")
        return self
    
    def predict(self, features):
        return self.model.predict(features)
```

**Hot reload:** Service ఆపకుండా, ఒక్క request కూడా పోకుండా కొత్త model load చేయడం. నడుస్తున్న car కి tyre మార్చినట్టు, అందుకే జాగ్రత్తగా రాయాలి:

```python
import threading
import mlflow.pyfunc
from mlflow import MlflowClient

class HotReloadableModelServer:
    def __init__(self, model_name, alias="champion"):
        self.model_name = model_name
        self.alias = alias
        self._model = None
        self._version = None
        self._lock = threading.RLock()
    
    def reload_if_changed(self):
        """Call this periodically (e.g. every 60s) or from a webhook."""
        latest = MlflowClient().get_model_version_by_alias(self.model_name, self.alias)
        if latest.version == self._version:
            return  # nothing to do
        
        # Load the new model FIRST, while the old one keeps serving requests
        new_model = mlflow.pyfunc.load_model(f"models:/{self.model_name}/{latest.version}")
        
        # Then swap the reference in one quick step
        with self._lock:
            self._model = new_model
            self._version = latest.version
    
    def predict(self, features):
        with self._lock:
            model = self._model  # Grab the current model reference
        return model.predict(features)  # In-flight requests finish on whichever model they grabbed
```

Kubernetes లో ఇంకా సింపుల్, చాలాసార్లు ఇంకా safe అయిన దారి ఉంది: **hot reload అసలు చేయకండి**. Config లో model version మార్చి, rolling update తో pods ని ఒక్కొక్కటిగా మార్చనివ్వండి. కొత్త pod లో model load అయ్యేదాకా readiness probe traffic రానివ్వదు.

**Registry webhooks:** కొన్ని registries (Databricks MLflow, EventBridge ద్వారా SageMaker, కొత్త open-source MLflow versions) alias మారగానే మీ service కి చెప్తాయి. అప్పుడు మీరు పదే పదే అడగక్కర్లేదు, వాళ్లే phone చేస్తారు.

**Serving కి కావాల్సిన metadata:** Model తో పాటు ఇవి కూడా registry లో పెట్టండి: ఎంత latency ఉండాలి, ఎంత memory/GPU కావాలి, ఎంత కంటే తక్కువ నమ్మకం ఉంటే మనిషి చూడాలి, ఏ input schema. Serving system దీన్ని చూసి తనని తాను సర్దుకుంటుంది.

---

## 9. Containerizing ML Models {#9-containerizing-ml-models}

> **ఒక్క మాటలో:** Model code ని, libraries ని Docker image లో పెడితే ఎక్కడైనా ఒకేలా నడుస్తుంది. ML లో కష్టాలు రెండు: image size, GPU versions కుదరడం.

Model, dependencies, code అన్నీ ఒక Docker image లో పెట్టడం. Docker, container security Week 1 లో చూశాం. ఇక్కడ ML కి ప్రత్యేకమైన సమస్యలు చూద్దాం.

ML containers వేరే రకం: చాలా పెద్దవి (PyTorch, CUDA మాత్రమే కొన్ని GB), GPU driver తో సరిపోవాలి, పెద్ద weight files ఉంటాయి. మామూలుగా రాస్తే image భారీగా, slow గా వస్తుంది.

**GPU base images:** Container లో ఉన్న CUDA version, machine లో ఉన్న GPU driver తో **పనిచేయగలగాలి**. రెండూ సరిగ్గా ఒకటే అవ్వక్కర్లేదు, సరిపోతే చాలు. NVIDIA official images ఇస్తుంది:

```dockerfile
# Pick ONE base image (comments in a Dockerfile must be on their own line)

# GPU serving, NVIDIA's full PyTorch image (large, everything included):
FROM nvcr.io/nvidia/pytorch:24.10-py3

# GPU serving, minimal CUDA + cuDNN runtime (you install Python packages yourself):
FROM nvidia/cuda:12.6.3-cudnn-runtime-ubuntu24.04

# CPU-only serving, much smaller:
FROM python:3.12-slim
```

ఇవి కొన్ని GB ఉంటాయి. Production కి `cudnn-runtime` తీసుకోండి, `devel` కాదు. Serve చేసేటప్పుడు compilers అక్కర్లేదు.

**Multi-stage builds:** Build చేయడానికి చాలా tools కావాలి, నడపడానికి కొన్నే చాలు. ఇల్లు కట్టేటప్పుడు కర్రలు, crane కావాలి, కట్టాక వాటిని ఇంట్లో ఉంచుకోం కదా:

```dockerfile
# Stage 1: build wheels (compilers and build tools live only here)
FROM python:3.12-slim AS builder
WORKDIR /build

# Build dependencies for packages with native extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Turn every requirement into a ready-to-install wheel file
COPY requirements.txt .
RUN pip wheel --no-cache-dir -r requirements.txt -w /wheels

# Stage 2: runtime image (CUDA runtime + Python, no compilers)
FROM nvidia/cuda:12.6.3-cudnn-runtime-ubuntu24.04 AS runtime
WORKDIR /app

# Ubuntu 24.04 ships Python 3.12, matching the builder stage
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*

# Install the pre-built wheels into a virtual environment (no internet, no compiling)
COPY --from=builder /wheels /wheels
COPY requirements.txt .
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir --no-index --find-links=/wheels -r requirements.txt \
    && rm -rf /wheels
ENV PATH="/opt/venv/bin:$PATH"

# Copy model artifacts and serving code
COPY artifacts/ /app/artifacts/
COPY src/ /app/src/

# Non-root user (as in Week 1's container security)
RUN useradd --uid 1001 --create-home modelserver
USER 1001

EXPOSE 8080
# Docker-level health check (Kubernetes ignores this and uses its own probes)
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=3 \
    CMD python3 -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')" || exit 1

CMD ["uvicorn", "src.server:app", "--host", "0.0.0.0", "--port", "8080"]
```

మొదటి stage లో compilers ఉంటాయి (వందల MB). రెండో stage కి తయారైన packages మాత్రమే వెళ్తాయి. Image చిన్నది, దాడి చేసేవాళ్లకి దొరికే tools కూడా తక్కువ.

**Weights ని విడి layer లో పెట్టండి:** Dependencies అరుదుగా మారతాయి. Weights ప్రతి model version కి మారతాయి. Weights ని చివర్లో పెడితే, కొత్త model వచ్చినప్పుడు ఆ ఒక్క layer మాత్రమే మళ్లీ build అవుతుంది:

```dockerfile
# Dependencies (rarely change - cached after first build)
COPY requirements.txt .
RUN pip install -r requirements.txt

# Serving code (changes sometimes)
COPY src/ /app/src/

# Model weights (changes with every model version - always rebuilt)
COPY artifacts/model.onnx /app/artifacts/model.onnx
COPY artifacts/preprocessor.joblib /app/artifacts/preprocessor.joblib
```

**Weights ని బయట నుంచి తేవడం:** ఇంకో దారి: image లో code మాత్రమే. Container మొదలైనప్పుడు S3 లేదా GCS నుంచి model download చేసుకుంటుంది. ఏ version కావాలో environment variable చెప్తుంది. కొత్త model కి image మళ్లీ build చేయక్కర్లేదు.

```python
import boto3
import os

def download_model_artifacts():
    s3 = boto3.client('s3')
    model_version = os.environ['MODEL_VERSION']
    bucket = os.environ['MODEL_BUCKET']
    
    s3.download_file(bucket, f"{model_version}/model.onnx", "/app/artifacts/model.onnx")
    s3.download_file(bucket, f"{model_version}/preprocessor.joblib", 
                     "/app/artifacts/preprocessor.joblib")
```

నష్టం ఏంటంటే, పెద్ద files download కి మొదట్లో పదుల seconds ఎక్కువ పడుతుంది. Weights లోపలే పెడితే ఈ ఆలస్యం లేదు, కానీ ప్రతి version కి కొత్త image కావాలి.

**Kubernetes లో GPU అడగడం:**

```yaml
resources:
  requests:
    memory: "8Gi"
    cpu: "2"
    nvidia.com/gpu: "1"
  limits:
    memory: "16Gi"
    cpu: "4"
    nvidia.com/gpu: "1"
```

GPU ని `limits` లో చెప్తారు (`requests` లో కూడా రాస్తే రెండూ ఒకటే ఉండాలి). పూర్తి GPUs మాత్రమే అడగగలం, మామూలు scheduler లో `0.5` GPU కుదరదు. ఒక pod కి ఇచ్చిన GPU ఆ pod కే. పంచుకోవాలంటే వేరే setup కావాలి: NVIDIA MIG (ఒక GPU ని చిన్న ముక్కలు చేయడం) లేదా time-slicing (వంతులు వేసుకోవడం). Week 13 లో లోతుగా చూద్దాం.

---

## 10. Health & Readiness Endpoints for Models {#10-health--readiness-endpoints-for-models}

> **ఒక్క మాటలో:** "Server నడుస్తోంది" అంటే "model predict చేయగలదు" అని కాదు. Traffic రాకముందే model నిజంగా పనిచేస్తోందని readiness check నిరూపించాలి.

Week 1 లో liveness, readiness, startup probes చూశాం. ML containers లో ఇవి **ఏం చూడాలి** అనేది ఇక్కడ విషయం. మామూలు web service కంటే ఇక్కడ ఎక్కువ చూడాలి.

మళ్లీ ఒకసారి గుర్తుచేసుకుందాం:

| Probe | Kubernetes అడిగేది | Fail అయితే... |
|---|---|---|
| **Startup** | "మొదలవ్వడం అయిపోయిందా (model load అయిందా)?" | కొంతకాలం ఆగుతుంది, తర్వాత restart |
| **Liveness** | "బతికే ఉన్నావా, ఇరుక్కుపోయావా?" | Container restart చేస్తుంది |
| **Readiness** | "ఇప్పుడు predictions ఇవ్వగలవా?" | Traffic పంపడం ఆపేస్తుంది (restart చేయదు) |

మామూలు web service కి HTTP జవాబు వస్తే చాలు. ML container HTTP కి జవాబు ఇస్తూనే, predictions ఇవ్వలేని స్థితిలో ఉండొచ్చు: model load అవ్వలేదు, GPU లేదు, preprocessing లేదు, feature store దొరకట్లేదు. Shop తలుపు తెరిచి ఉంది, కానీ లోపల సరుకు లేదు.

**ఇది production లో చాలా ముఖ్యం.** Pod రెడీగా లేకపోయినా "రెడీ" అని చెప్తే, నిజమైన users కి errors వెళ్తాయి. సరిగ్గా "రెడీ కాదు" అని చెప్తే, సమస్య తీరేదాకా Kubernetes దాన్ని పక్కన పెడుతుంది.

**ML health endpoint ఇవి చూడాలి:**

- HTTP server నడుస్తోందా? (ఇది Kubernetes ఏ చూడగలదు)
- Model memory లో ఉందా?
- ఒక చిన్న prediction నిజంగా చేయగలదా?
- GPU అందుబాటులో ఉందా, పనిచేస్తోందా?
- Preprocessing pipeline load అయిందా?
- Feature schema అనుకున్నట్టే ఉందా?

```python
from fastapi import FastAPI, HTTPException
import onnxruntime as ort
import numpy as np
import time

app = FastAPI()

class ModelState:
    model_session: ort.InferenceSession = None
    preprocessor = None
    model_version: str = None
    load_time: float = None
    input_dim: int = 4   # number of input features the model expects
    
state = ModelState()   # filled in by the startup (lifespan) code that loads the model

@app.get("/health")
def health():
    """
    Liveness probe - is the service alive?
    Returns 200 if the process is running and HTTP server is functional.
    Only returns 500 if the service is in an unrecoverable state.
    """
    return {
        "status": "healthy",
        "timestamp": time.time()
    }

@app.get("/ready")
def readiness():
    """
    Readiness probe - is the service ready to serve traffic?
    Returns 503 if not ready to receive requests.
    """
    if state.model_session is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded yet"
        )
    
    if state.preprocessor is None:
        raise HTTPException(
            status_code=503,
            detail="Preprocessor not loaded"
        )
    
    # Verify the model can actually run inference
    # (for expensive models, cache this result — see ReadinessCache below)
    try:
        test_input = np.zeros((1, state.input_dim), dtype=np.float32)
        result = state.model_session.run(None, {"features": test_input})
        if result is None or len(result) == 0:
            raise ValueError("Model produced no output")
    except Exception as e:
        raise HTTPException(
            status_code=503,
            detail=f"Model inference check failed: {str(e)}"
        )
    
    return {
        "status": "ready",
        "model_version": state.model_version,
        "uptime_seconds": time.time() - state.load_time,
        "model_loaded": True,
        "gpu_available": "CUDAExecutionProvider" in state.model_session.get_providers()
    }

@app.get("/startup")
def startup_check():
    """
    Startup probe - is initialization complete?
    Used during slow startup (loading large models) to prevent premature
    liveness probe failures.
    """
    if state.model_session is None:
        raise HTTPException(
            status_code=503,
            detail="Still loading model"
        )
    return {"status": "started"}
```

**Kubernetes లో probes settings:**

```yaml
startupProbe:
  httpGet:
    path: /startup
    port: 8080
  failureThreshold: 60      # Allow up to 10 minutes for large model loading
  periodSeconds: 10          # Check every 10 seconds

livenessProbe:
  httpGet:
    path: /health
    port: 8080
  initialDelaySeconds: 0    # Start immediately after startup probe succeeds
  periodSeconds: 30
  failureThreshold: 3
  timeoutSeconds: 10

readinessProbe:
  httpGet:
    path: /ready
    port: 8080
  periodSeconds: 10
  failureThreshold: 3
  successThreshold: 1
  timeoutSeconds: 10
```

`failureThreshold: 60`, `periodSeconds: 10` అంటే model load అవ్వడానికి 600 seconds (10 నిమిషాలు) దాకా సమయం. పెద్ద language models, vision models కి ఇది చాలా అవసరం. లేకపోతే load అయ్యేలోపే Kubernetes దాన్ని మళ్లీ మళ్లీ restart చేస్తుంది.

**Readiness లో నిజమైన prediction చేయాలా?** చేస్తే నిజంగా పనిచేస్తోందని తెలుస్తుంది. కానీ ప్రతి 10 seconds కి model నడపడం ఖర్చు. Model బరువైనదైతే, result ని కొద్దిసేపు దాచుకుని (cache) వాడండి:

```python
class ReadinessCache:
    def __init__(self, ttl_seconds=30):
        self.is_ready = False
        self.last_check = 0
        self.ttl = ttl_seconds
    
    def check(self, model_session, input_dim: int) -> bool:
        now = time.time()
        if now - self.last_check < self.ttl:
            return self.is_ready   # reuse the recent answer
        
        try:
            test_input = np.zeros((1, input_dim), dtype=np.float32)
            model_session.run(None, {"features": test_input})
            self.is_ready = True
        except Exception:
            self.is_ready = False
        
        self.last_check = now
        return self.is_ready
```

---

## 11. Versioned Model Deployment {#11-versioned-model-deployment}

> **ఒక్క మాటలో:** ఒకటి కంటే ఎక్కువ model versions నడపండి, కొత్తదానికి కొంచెం traffic పంపండి, ప్రతి జవాబులో version number పెట్టండి.

Production లో ఒకేసారి చాలా versions ఉంటాయి: ఇప్పుడు నడిచేది, canary లో ఉన్న కొత్తది, పోల్చడానికి shadow, కొంతమంది పాత clients కోసం పాతది. వీటిని పద్ధతిగా పెట్టాలి.

**URL లో API version:** Input, output ఆకారం మారితే కొత్త URL: `/v1/predict`, `/v2/predict`. రెండూ ఎంతకాలమైనా కలిసి ఉండొచ్చు. ఇది **model version వేరు**: `/v1/predict` వెనక model v3 ఉండొచ్చు, v5 ఉండొచ్చు, client కి తెలియక్కర్లేదు. Hotel menu అదే, లోపల chef మారినట్టు.

**Model versions మధ్య traffic పంచడం:** A/B test లేదా canary కోసం, ఒకే API లో requests ని వేరు వేరు model versions కి పంపొచ్చు:

```python
from fastapi import FastAPI, Header
from typing import Optional
import random

app = FastAPI()

# Multiple model versions loaded simultaneously
models = {
    "v2.0": load_model("models:/fraud-model/2"),
    "v2.1": load_model("models:/fraud-model/3"),
}

# Traffic routing configuration
routing_config = {
    "default": "v2.0",         # 95% of traffic
    "canary": "v2.1",          # 5% of traffic
    "canary_percentage": 0.05
}

@app.post("/v1/predict")
def predict(
    request: PredictionRequest,
    x_model_version: Optional[str] = Header(None)
):
    # Explicit version request (for testing), e.g. header "X-Model-Version: v2.1"
    if x_model_version and x_model_version in models:
        model_key = "explicit"
        active_version = x_model_version
    # Canary routing: ~5% of requests go to the new version
    elif random.random() < routing_config["canary_percentage"]:
        model_key = "canary"
        active_version = routing_config["canary"]
    else:
        model_key = "default"
        active_version = routing_config["default"]
    
    model = models[active_version]
    
    result = model.predict(prepare_features(request))
    
    return PredictionResponse(
        predictions=format_predictions(result),
        model_version=active_version,
        routing_bucket=model_key
    )
```

**Kubernetes స్థాయిలో:** ఒక్కో version కి ఒక్కో Deployment:

```yaml
# Stable deployment (current production)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: model-server-v2
  labels:
    app: model-server
    version: v2
spec:
  replicas: 9   # 90% of pods
  selector:
    matchLabels:
      app: model-server
      version: v2
---
# Canary deployment (new version)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: model-server-v3
  labels:
    app: model-server
    version: v3
spec:
  replicas: 1   # 10% of pods
  selector:
    matchLabels:
      app: model-server
      version: v3
```

`app: model-server` ని చూసే ఒకే Service, మొత్తం 10 pods కి traffic పంపుతుంది. కాబట్టి దాదాపు 10% v3 కి వెళ్తుంది. Istio లేదా Argo Rollouts వాడితే pods సంఖ్య బట్టి కాకుండా, నేరుగా "5%" అని కచ్చితంగా చెప్పొచ్చు. Canary, blue-green, shadow లోతుగా Week 5 Advanced Deployment Strategies లో ఉన్నాయి.

**ప్రతి response లో model version పెట్టండి.** ఏ version ఎలా చేస్తోందో పోల్చొచ్చు, logs ని version తో వెతకొచ్చు. ఎవరైనా "ఈ జవాబు వింతగా ఉంది" అని phone చేస్తే, ఏ version చెప్పిందో చూసి మళ్లీ అదే చేసి చూడొచ్చు.

**పాత version ని మెల్లగా తీసేయండి.** ఒక్కసారిగా కాదు. ముందు, వాడుతున్నవాళ్లకి warnings ఇవ్వండి. తర్వాత కొత్త traffic ఆపండి, ఉన్నవి పూర్తవ్వనివ్వండి. అప్పుడు తీసేయండి. ఎవరైనా ముఖ్యమైనవాళ్లు ఇంకా వాడుతుంటే ఈలోపు తెలుస్తుంది.

---

## 12. API Performance Optimization {#12-api-performance-optimization}

> **ఒక్క మాటలో:** ముందు కొలవండి, తర్వాత అన్నిటికంటే slow భాగాన్ని సరిచేయండి. మామూలుగా పనిచేసేవి: batching, model warmup, caching, చిన్న (quantized) model.

API slow అయితే users కి విసుగు మాత్రమే కాదు, ఖర్చు పెరుగుతుంది, SLOs తప్పుతాయి. ముందు సమయం ఎక్కడ పోతోందో తెలియాలి: network లోనా, preprocessing లోనా, model లోనా, జవాబు తయారీలోనా?

**ముందు కొలవండి, తర్వాత బాగుచేయండి.** ఇదే బంగారం లాంటి rule. Load test పెట్టి, ఎక్కడ ఆగుతోందో చూడండి. Model slow అయితే preprocessing బాగుచేయడం దండగ. `py-spy`, `cProfile`, distributed tracing వాడండి. Doctor ముందు test రాసి తర్వాత మందు ఇచ్చినట్టు.

**Request batching:** GPU కి ఒక్కో example ఇస్తే, దాని శక్తిలో ఎక్కువ భాగం దండగ. 32 ఒకేసారి ఇస్తే దాదాపు అదే సమయంలో అన్నీ అయిపోతాయి.

Server లోపల dynamic batching ఎలా పనిచేస్తుందో సింపుల్ గా ఇది. అర్థం కోసమే. నిజమైన పనిలో BentoML, NVIDIA Triton, vLLM లో ఉన్నదే వాడండి, సొంతంగా రాయకండి.

```python
import asyncio
from collections import deque
import numpy as np

class BatchProcessor:
    """Create this inside FastAPI's lifespan (it needs a running event loop)."""
    def __init__(self, model_session, max_batch_size=32, max_wait_ms=50):
        self.session = model_session
        self.max_batch_size = max_batch_size
        self.max_wait_ms = max_wait_ms
        self.pending = deque()
        self.lock = asyncio.Lock()
        asyncio.create_task(self._process_loop())
    
    async def predict(self, features):
        future = asyncio.get_running_loop().create_future()
        async with self.lock:
            self.pending.append((features, future))
        return await future
    
    async def _process_loop(self):
        while True:
            await asyncio.sleep(self.max_wait_ms / 1000)
            async with self.lock:
                if not self.pending:
                    continue
                
                batch = []
                futures = []
                while self.pending and len(batch) < self.max_batch_size:
                    features, future = self.pending.popleft()
                    batch.append(features)
                    futures.append(future)
            
            if not batch:
                continue
            
            # Single GPU call for the entire batch (run in a thread so the event loop isn't blocked)
            batch_array = np.stack(batch, axis=0)
            results = (await asyncio.to_thread(
                self.session.run, None, {"features": batch_array}))[0]
            
            # Distribute results to waiting requests
            for future, result in zip(futures, results):
                future.set_result(result)
```

**Model warmup:** కొత్తగా load అయిన model కి మొదటి request ఎప్పుడూ slow. Memory సర్దుకోవాలి, GPU setup అవ్వాలి. అందుకే load అవ్వగానే కొన్ని నకిలీ requests నడపండి, నిజమైన మొదటి user కి ఆలస్యం ఉండదు. చలికాలం పొద్దున bike ని కొంచెం వేడెక్కించినట్టు:

```python
def warmup_model(session, input_shape, n_warmup_runs=10):
    dummy_input = np.zeros(input_shape, dtype=np.float32)
    for i in range(n_warmup_runs):
        session.run(None, {"features": dummy_input})
    print(f"Model warmup complete ({n_warmup_runs} runs)")
```

**Preprocessing:** చాలామంది దీన్ని మర్చిపోతారు. Python loops బదులు NumPy తో మొత్తం array మీద ఒకేసారి చేయండి. Feature store నుంచి ఒక్కొక్కటి కాకుండా అన్నీ ఒకేసారి తెచ్చుకోండి. మళ్లీ మళ్లీ వచ్చే inputs కి results దాచుకోండి.

```python
# Slow: Python loop
features = [preprocess_single(x) for x in inputs]

# Fast: vectorized NumPy
features = preprocess_batch(np.array(inputs))  # Single vectorized operation
```

**Response caching:** అదే input మళ్లీ మళ్లీ వస్తే, ఒక్కసారి లెక్కించి దాచుకోండి. 100 మంది ఒకే ప్రశ్న అడిగితే model ఒక్కసారి నడిస్తే చాలు:

```python
import hashlib
import json
import redis

cache = redis.Redis(host='redis-service', port=6379)
MODEL_VERSION = "v2.1.0"

def get_cached_prediction(features: dict):
    # Include the model version in the key, so a new model never returns old cached answers
    cache_key = MODEL_VERSION + ":" + hashlib.md5(
        json.dumps(features, sort_keys=True).encode()
    ).hexdigest()
    
    cached = cache.get(cache_key)
    if cached:
        return json.loads(cached), True  # (result, cache_hit)
    
    return None, False

def cache_prediction(features: dict, result: dict, ttl_seconds=300):
    cache_key = MODEL_VERSION + ":" + hashlib.md5(
        json.dumps(features, sort_keys=True).encode()
    ).hexdigest()
    cache.setex(cache_key, ttl_seconds, json.dumps(result))
```

**Connection pooling:** Feature store, database కి ప్రతి request కి కొత్త connection తెరవకండి. అది ఖరీదైన పని. తెరిచినవాటినే మళ్లీ మళ్లీ వాడండి.

**Model quantization:** 32-bit numbers ని 16-bit లేదా 8-bit గా మార్చడం. కొంచెం కచ్చితత్వం తగ్గొచ్చు, కానీ సరిపడే hardware మీద speed రెండు, నాలుగు రెట్లు పెరగొచ్చు. 3.14159 బదులు 3.14 వాడినట్టు:

```python
import onnxruntime as ort
from onnxruntime.quantization import quantize_dynamic, QuantType

# Quantize model to 8-bit integers (CPU inference)
quantize_dynamic(
    "model.onnx",
    "model_quantized.onnx",
    weight_type=QuantType.QInt8
)

# Quantized model is up to 4x smaller and often clearly faster on CPU (measure speed and accuracy!)
session = ort.InferenceSession("model_quantized.onnx")
```

**ONNX Runtime execution providers:** ఏ hardware మీద, ఏ వరుసలో try చేయాలో మీరు చెప్పొచ్చు. మొదటిది కుదరకపోతే తర్వాతది:

```python
session = ort.InferenceSession(
    "model.onnx",
    providers=[
        'TensorrtExecutionProvider',  # Best for NVIDIA GPU (requires TensorRT)
        'CUDAExecutionProvider',      # Good for NVIDIA GPU
        'CPUExecutionProvider'        # Fallback to CPU
    ]
)
```

TensorRT చాలాసార్లు మామూలు CUDA కంటే fast గా ఉంటుంది. బదులుగా మొదటిసారి నడిచినప్పుడు model ని compile చేయడానికి సమయం తీసుకుంటుంది. Caching on చేస్తే తర్వాత starts fast గా ఉంటాయి.

---

## 13. GPU vs CPU Serving Considerations {#13-gpu-vs-cpu-serving-considerations}

> **ఒక్క మాటలో:** పెద్ద models, ఆగని traffic ఉంటే GPU కి డబ్బు పెట్టొచ్చు. చిన్న models, తక్కువ traffic అయితే CPU చవక, చాలాసార్లు అంతే fast.

GPU ఎప్పుడూ మంచిది అనుకోకండి. తప్పుగా ఎంచుకుంటే చాలా డబ్బు దండగ. పక్క వీధికి వెళ్లడానికి lorry ఎందుకు?

**GPU ఎప్పుడు?**

- **పెద్ద models:** language models, పెద్ద vision models, వందల కోట్ల parameters ఉన్నవి. CPU మీద భరించలేనంత slow.
- **చాలా ఎక్కువ traffic:** సెకనుకి వేల requests. పెద్ద neural networks కి ఒక్క A100 GPU, పదుల CPU cores కంటే ఎక్కువ చేయగలదు.
- **పెద్ద model, వెంటనే జవాబు:** 175 billion parameters ఉన్న model కి 128 CPU cores ఇచ్చినా ఒక్కో request కి నిమిషాలు పడుతుంది. GPU తప్ప దారి లేదు.

**CPU ఎప్పుడు?**

- **చిన్న, మధ్య models:** XGBoost, LightGBM, logistic regression, 10 million parameters కంటే తక్కువ ఉన్న neural networks. CPU సరిపడా fast, చాలా చవక.
- **తక్కువ traffic:** GPU ఖాళీగా ఉన్నా డబ్బు తీసుకుంటుంది. నిమిషానికి 10 requests అయితే GPU దాదాపు నిద్రపోతుంది. CPU ని serverless తో సున్నా దాకా తగ్గించొచ్చు.
- **చిన్న, fast models:** CPU మీద 1-5ms లో అయిపోతే, GPU కి data పంపడానికే ఎక్కువ సమయం పడుతుంది.
- **ఖర్చు:** A100 లాంటి GPU machine, మామూలు CPU machine కంటే గంటకి 10-30x ఎక్కువ. CPU తో SLO అందుకుంటే CPU ఏ వాడండి.

**రెండూ కలిపి వాడే దారులు:**

**Batching ఉంటేనే GPU లాభం.** సెకనుకి 1 request అయితే GPU వాడకం <1%. సెకనుకి 100 అయితే batches నిండుతాయి, ఖర్చు సార్థకం అవుతుంది.

**Preprocessing CPU మీద, model GPU మీద.** ఎవరికి వచ్చిన పని వాళ్లకి. వరుసగా చేసే పనులు CPU కి, పెద్ద matrix లెక్కలు GPU కి.

**Model cascades:** ముందు చవకైన CPU model. దానికి నమ్మకం తక్కువ ఉంటేనే పెద్ద GPU model కి పంపండి. ముందు మామూలు doctor, అవసరమైతేనే specialist అన్నట్టు. GPU పని చాలా తగ్గుతుంది, quality అవసరమైన చోట అలాగే ఉంటుంది.

**ONNX Runtime తో GPU, CPU settings:**

```python
import onnxruntime as ort

# GPU session with CUDA optimization
session_options = ort.SessionOptions()
session_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
session_options.execution_mode = ort.ExecutionMode.ORT_PARALLEL

gpu_session = ort.InferenceSession(
    "model.onnx",
    sess_options=session_options,
    providers=[('CUDAExecutionProvider', {
        'device_id': 0,
        'arena_extend_strategy': 'kNextPowerOfTwo',
        'gpu_mem_limit': 8 * 1024 * 1024 * 1024,  # 8GB
        'cudnn_conv_algo_search': 'EXHAUSTIVE',
        'do_copy_in_default_stream': True,
    })]
)

# CPU session with parallelism (set options BEFORE creating the session)
cpu_options = ort.SessionOptions()
cpu_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
cpu_options.intra_op_num_threads = 8  # Use 8 CPU threads per inference
cpu_session = ort.InferenceSession(
    "model.onnx",
    sess_options=cpu_options,
    providers=['CPUExecutionProvider']
)
```

**GPU సరిగ్గా వాడుతున్నామా అని చూడటం:**

```promql
# GPU utilization should be high during serving hours
DCGM_FI_DEV_GPU_UTIL

# GPU memory utilization - if too close to limit, you risk a CUDA out-of-memory error
DCGM_FI_DEV_FB_USED / (DCGM_FI_DEV_FB_USED + DCGM_FI_DEV_FB_FREE)

# Requests per second, per GPU
sum(rate(inference_requests_total[5m])) / count(DCGM_FI_DEV_GPU_UTIL)
```

---

## 14. Scaling ML Inference Services {#14-scaling-ml-inference-services}

> **ఒక్క మాటలో:** Traffic పెరిగితే copies పెంచండి. CPU వాడకం చూసి కాదు, నిజమైన ఒత్తిడి (ఆగి ఉన్న requests, slow జవాబులు) చూసి scale చేయండి.

మామూలు web service కి load పెరిగితే ఇంకో copy పెడితే చాలు. ML కి అంత సులువు కాదు: GPUs ఖరీదు, దొరకడం కష్టం, models పెద్దవి, load అవ్వడానికి సమయం పడుతుంది.

**Horizontal scaling:** ఇంకా ఎక్కువ pods పెట్టడం. ప్రతి pod తన సొంత model copy తో నడుస్తుంది. Kubernetes HPA (Week 1) CPU, memory, లేదా మీ సొంత metrics చూసి pods పెంచుతుంది, తగ్గిస్తుంది.

GPU తో అయితే కొత్త pod అంటే కొత్త GPU machine, చాలా ఖరీదు. కాబట్టి కొత్తది పెట్టే ముందు, ఉన్న ప్రతి GPU ని బాగా వాడుకుంటున్నారా చూడండి.

**ఏది చూసి scale చేయాలి?**

- **CPU వాడకం:** GPU serving కి పనికిరాదు. పని GPU మీద జరుగుతుంది, CPU ఖాళీగానే కనిపిస్తుంది.
- **Request rate:** కొంచెం మంచిది. కానీ ఒక pod ఎన్ని చూసుకోగలదో ముందు కొలవాలి.
- **Queue లో ఎన్ని ఆగి ఉన్నాయి:** queue ఉంటే ఇది నేరుగా చెప్తుంది. Ticket counter ముందు line పొడవు చూసి కొత్త counter తెరిచినట్టు.
- **GPU వాడకం:** 80% పైన నిలకడగా ఉంటే పెంచండి, 20% కంటే తక్కువైతే తగ్గించండి. దీనికి dcgm-exporter, Prometheus Adapter కావాలి.
- **Latency:** p99 మీ SLO దాటితే పెంచండి. User అనుభవాన్ని నేరుగా కొలిచేది ఇదే, అందుకే అన్నిటికంటే నమ్మకమైనది.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: model-server-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: model-server
  minReplicas: 2
  maxReplicas: 20
  metrics:
  - type: External
    external:
      metric:
        name: inference_p99_latency_seconds
        selector:
          matchLabels:
            deployment: model-server
      target:
        type: Value
        value: "0.5"  # Scale up when P99 exceeds 500ms
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 70
```

**KEDA (Kubernetes Event-Driven Autoscaling):** HPA కి ఇంకా చాలా signals కలుపుతుంది: Kafka queue, SQS, Prometheus. Queue తో పనిచేసే async serving కి సరిగ్గా సరిపోతుంది:

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: model-worker-scaler
spec:
  scaleTargetRef:
    name: model-inference-worker
  minReplicaCount: 1
  maxReplicaCount: 50
  triggers:
  - type: prometheus
    metadata:
      serverAddress: http://prometheus:9090
      query: |
        sum(kafka_consumer_group_lag{topic="inference-requests"})
      threshold: "100"  # Aim for about 100 waiting messages per worker
```

`threshold: "100"` అంటే, 1,000 messages ఆగి ఉంటే KEDA దాదాపు 10 workers పెడుతుంది. Queue ఖాళీ అయితే సున్నా దాకా కూడా తగ్గించగలదు, మామూలు HPA అది చేయలేదు.

**Scaling కి తయారైన model servers:**

**NVIDIA Triton Inference Server** ఒకేసారి చాలా models ని, ఎక్కువ traffic తో నడపడానికి. లోపలే batching, ఒకేసారి చాలా models నడపడం, వివరమైన metrics ఉంటాయి. ఒకే infrastructure మీద చాలా models ఉంటే, లేదా GPU ని పూర్తిగా పిండుకోవాలంటే ఇది.

```python
# Triton client example
import tritonclient.http as httpclient
import numpy as np

client = httpclient.InferenceServerClient("triton:8000")

inputs = [
    httpclient.InferInput("features", [1, 10], "FP32")
]
inputs[0].set_data_from_numpy(np.zeros((1, 10), dtype=np.float32))

outputs = [httpclient.InferRequestedOutput("predictions")]

response = client.infer("fraud_model", inputs, outputs=outputs)
predictions = response.as_numpy("predictions")
```

**Vertical scaling:** ఇంకా పెద్ద GPU తీసుకోవడం. ఒక్కోసారి ఇదే సరైనది, ఎందుకంటే పెద్ద model చిన్న GPU లో అసలు పట్టదు. 20GB కావాల్సిన model కి 24GB ఉన్న L4 లేదా A10G, లేదా 40/80GB A100 కావాలి. రెండు T4s (ఒక్కోటి 16GB) పెట్టినా నేరుగా పనిచేయదు, model ని ముక్కలు చేస్తే తప్ప. రెండు చిన్న మంచాలు వేసినా ఒక పొడవైన మనిషికి సరిపోనట్టు.

**Model parallelism:** ఒక GPU లో పట్టనంత పెద్ద model ని చాలా GPUs మీద పంచడం. GPUs ఒకదానితో ఒకటి మాట్లాడుకోవాలి, కాబట్టి కష్టం పెరుగుతుంది. LLMs కి vLLM, TensorRT-LLM దీన్ని మీ కోసం చూసుకుంటాయి, Week 13 లో చూద్దాం.

**ఖర్చు తగ్గించడం** అంటే పైవన్నీ కలపడం: model చిన్నది చేయండి (quantize, distill), సరిపడా hardware మాత్రమే (CPU చాలితే CPU), నిజమైన అవసరాన్ని బట్టి pods, GPU నిండేలా batches, async పనులకి spot instances (70-90% దాకా తగ్గుతుంది, మధ్యలో ఆగిపోవచ్చు).

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Serialization** | సరైన format లో save: joblib, `state_dict`, SavedModel, ONNX |
| **Packaging** | Model + preprocessing + schema + dependencies + serving code, అన్నీ కలిపి |
| **REST API design** | JSON తో POST, URL లో version, response లో model version, request ID |
| **Batch vs real-time** | సమయం పెట్టుకుని అన్నీ ఒకేసారి, లేదా ఇప్పుడే జవాబు. చాలామంది రెండూ వాడతారు |
| **Sync vs async** | Client ఆగుతుంది, లేదా job ID తీసుకుంటుంది. పొడవైన పనికి queues |
| **FastAPI** | Pydantic checks, lifespan లో model load, `async def` లో ఆపేసే పని వద్దు |
| **BentoML** | `@bentoml.service` classes, adaptive batching, Bentos తో deploy |
| **Model registry** | `@champion` లాంటి alias ఎక్కడ ఉందో ఆ version serve అవుతుంది |
| **Containers** | Multi-stage builds, CUDA runtime images, non-root user |
| **Health checks** | Startup = model load అయింది, liveness = బతికే ఉంది, readiness = predict చేయగలదు |
| **Versioned deployment** | చాలా versions పక్కపక్కనే, canary routing, ప్రతి response లో version |
| **Performance** | ముందు కొలవండి. తర్వాత batching, warmup, caching, quantization, ONNX Runtime |
| **GPU vs CPU** | పెద్ద models, ఎక్కువ traffic కి GPU. చిన్న models, తక్కువ traffic కి CPU |
| **Scaling** | Latency లేదా queue చూసి HPA, queues కి KEDA, చాలా models కి Triton |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Model train చేయడం ముగింపు కాదు, మొదలు.** దాన్ని pack చేసి, నమ్మదగిన API తో ఇచ్చి, health checks తో గమనించి, సరైన ఖర్చుతో నిజమైన traffic కి scale చేసినప్పుడే దానికి విలువ.

తర్వాత **CI/CD for Machine Learning** లో, ఈ రెండు pages లో చేసినవన్నీ automate చేద్దాం: మళ్లీ train చేయడం, test చేయడం, deploy చేయడం, ఎవరూ చేత్తో చేయక్కర్లేకుండా.
