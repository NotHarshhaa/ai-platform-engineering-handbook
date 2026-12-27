---
title: "CI/CD for Machine Learning"
description: "ML కి CI/CD: automatic training, data checks, model tests, staging నుంచి production దాకా మెల్లగా deploy, drift, rollback, GitOps."
weight: 30
toc: true
slug: "cicd-for-machine-learning"
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు రెండు pages లో model train చేసి, track చేసి, container లో API గా pack చేశాం. ఒక్కసారి చేత్తో చేస్తే పర్వాలేదు. కానీ నిజమైన models ని మళ్లీ మళ్లీ **train చేయాలి**, ప్రతి release ముందు **test చేయాలి**, **జాగ్రత్తగా deploy చేయాలి**. చేత్తో చేస్తే slow, తప్పులు కూడా జరుగుతాయి. ఈ page లో మొత్తాన్ని automate చేద్దాం.

Week 1 లో మామూలు software కి CI/CD చూశాం: ప్రతి మార్పుకి build, test, deploy తనే జరుగుతుంది. ML కి అదంతా కావాలి, **ఇంకా కొన్ని** steps కూడా కావాలి. ఎందుకంటే ML లో మారేవి ఒకటి కాదు, మూడు:

| ఏం మారింది? | మామూలు software | ML system |
|---|---|---|
| **Code** | CI/CD నడుస్తుంది | CI/CD నడుస్తుంది |
| **Data** | (వర్తించదు) | Data check చేయాలి, మళ్లీ train చేయాల్సి రావచ్చు |
| **ప్రపంచం** (drift) | (వర్తించదు) | Drift కనిపెట్టాలి, మళ్లీ train, మళ్లీ పరీక్ష |

ఒక automatic **bakery** ని ఊహించుకోండి. సరుకు రాగానే check చేస్తారు (**data validation**). Machines recipe ని సరిగ్గా అలాగే చేస్తాయి (**training pipeline**). బయటికి పంపే ముందు ప్రతి batch రుచి చూస్తారు (**model evaluation**). కొత్త recipe ముందు కొన్ని shops కే వెళ్తుంది (**canary deployment**). Customers కి నచ్చకపోతే పాత recipe కి తిరిగి వెళ్తారు (**rollback**). ఎవరూ చేత్తో చేయరు, కానీ ఏ recipe ఒప్పుకోవాలో మనుషులే నిర్ణయిస్తారు.

```text
 New code / new data / drift detected
                │
                ▼
 ┌──── Training pipeline (CT) ────┐     ┌──── Deployment (CD) ────┐
 │ fetch → validate data →         │     │ register → staging →     │
 │ features → train → evaluate     │ ──► │ canary → production      │
 └─────────────────────────────────┘     └────────────┬────────────┘
                ▲                                      │
                └──────── monitoring & drift ◄─────────┘
```

ఈ page లో మూడు short forms వస్తాయి: **CI** (Continuous Integration: ప్రతి మార్పుకి code, data, models ని test చేయడం), **CT** (Continuous Training: automatic గా మళ్లీ train చేయడం), **CD** (Continuous Deployment: check అయిన models ని జాగ్రత్తగా release చేయడం).

---

## 1. ML Pipeline Architecture {#1-ml-pipeline-architecture}

> **ఒక్క మాటలో:** Pipeline అంటే raw data ని deploy అయిన model గా మార్చే automatic steps. ప్రతిసారీ ఒకేలా జరుగుతాయి, ఎవరూ scripts ని చేత్తో run చేయక్కర్లేదు.

ముందు, pipeline అంటే ఏంటి, కొన్ని scripts ఉంటే సరిపోదా?

మొదట్లో అందరూ ఇలాగే చేస్తారు: data download చేసి, notebook లో preprocessing రాసి, train చేసి, బాగుంటే ఎలాగో production కి పంపుతారు. Demo కి సరిపోతుంది. కానీ రోజూ మళ్లీ train చేయాలన్నా, చాలామంది కలిసి పని చేయాలన్నా, ఆరు నెలల క్రితం result మళ్లీ కావాలన్నా, వారానికో కొత్త version కావాలన్నా, ఇది కూలిపోతుంది.

**ML pipeline** అంటే raw data నుంచి deploy అయి గమనిస్తున్న model దాకా వరుసగా జరిగే automatic steps. ప్రతి step కి ఏం లోపలికి వస్తుంది, ఏం బయటికి వెళ్తుంది, fail అయితే ఏం చేయాలి, దేని మీద ఆధారపడుతుంది అన్నీ స్పష్టంగా ఉంటాయి. దాన్ని మొదలుపెట్టొచ్చు, గమనించొచ్చు, మళ్లీ నడపొచ్చు.

ఇందులో ఆరు layers ఉంటాయి, ఒక్కోటి ఒక్కో సమస్య తీరుస్తుంది:

**Data layer:** Data ఎక్కడి నుంచి వస్తుందో, ఎలా వస్తుందో. తెచ్చుకోవడం, check చేయడం, versions పెట్టడం. ఎవరూ మెచ్చుకోని పని, కానీ ఇది బాగుంటేనే మిగతావన్నీ బాగుంటాయి. ఇంటికి పునాది లాంటిది.

**Feature layer:** Raw data ని features గా మార్చే code. Training లో, serving లో ఒకేలా నడవాలి, లేకపోతే training-serving skew వస్తుంది. బరువైన features ని ఒక్కసారి లెక్కించి అందరూ వాడుకునేలా దాచుకుంటుంది కూడా.

**Training layer:** అసలు training. Features తీసుకుని, model train చేసి, అన్నీ log చేసి, model file ఇస్తుంది. Settings అన్నీ config నుంచి రావాలి, code మార్చకుండానే వేరు వేరు experiments నడపగలగాలి.

**Evaluation layer:** Model ముందుకు వెళ్లొచ్చా లేదా? Test data మీద కొలిచి, production model తో పోల్చి, న్యాయంగా ఉందా చూసి, pass/fail చెప్తుంది. చెడ్డ models ని users దాకా వెళ్లనివ్వని gate ఇది.

**Deployment layer:** Check అయిన model ని అందరికీ అందించడం: register చేయడం, staging, canary, production, traffic మళ్లించడం.

**Monitoring layer:** Deploy అయిన model ని ఎప్పుడూ గమనిస్తుంది. Data లేదా ప్రపంచం మారి తేడా కొడితే, మళ్లీ training మొదలుపెడుతుంది.

వీటన్నిటినీ కలిపేది ఒక **orchestrator**: Airflow, Kubeflow Pipelines, Prefect, Metaflow, Vertex AI Pipelines. ఏది ముందు, ఏది తర్వాత, fail అయితే ఏం చేయాలి, ఒకదాని నుంచి ఇంకోదానికి files పంపడం, అన్నీ ఇదే చూసుకుంటుంది. పెళ్లిలో అన్నీ దగ్గరుండి చూసుకునే పెద్దమనిషి లాగా.

కొంచెం పెద్ద ML system అయితే pipeline అనేది ఎంపిక కాదు, తప్పనిసరి.

---

## 2. Training Pipeline Automation {#2-training-pipeline-automation}

> **ఒక్క మాటలో:** ఒక్క trigger (schedule, code మార్పు, లేదా button) తో data తేవడం నుంచి model record చేయడం దాకా training మొత్తం జరగాలి.

కొత్త model version train చేయడం ఒక button నొక్కినంత సులువుగా ఉండాలి, లేదా తనే మొదలవ్వాలి.

చేత్తో చేస్తే సమస్యలు ఏంటి? ప్రతి step కి మనిషి కావాలి, కాబట్టి slow. తప్పులు జరుగుతాయి: పాత preprocessing code నడపడం, seed మర్చిపోవడం, తప్పు test data మీద కొలవడం. ఏం చేశారో సరిగ్గా రాసి ఉండదు. రోజూ experiments, మళ్లీ production models training, రెండూ చేత్తో చేయడం అసాధ్యం.

Automatic pipeline ఇవన్నీ తీరుస్తుంది. ఏదో ఒకటి మొదలుపెడితే (సమయం, code మార్పు, data పెరగడం, లేదా మనిషి), మొత్తం తనే నడిచి, అన్నీ రాసి, కొత్త model ఇస్తుంది.

**Kubeflow Pipelines తో నిజమైన example:**

```python
from kfp import dsl, compiler
from kfp.dsl import Artifact, Dataset, Model, Metrics, Input, Output

@dsl.component(
    base_image="python:3.11-slim",
    packages_to_install=["pandas", "pyarrow", "s3fs"]
)
def fetch_training_data(
    start_date: str,
    end_date: str,
    data_version: str,
    output_dataset: Output[Dataset]
):
    import pandas as pd
    # Fetch data for the specified date range (pandas uses s3fs to read from S3)
    df = pd.read_parquet(
        f"s3://ml-data/transactions/{start_date}_{end_date}.parquet"
    )
    
    # Save with version metadata
    df.to_parquet(output_dataset.path)
    output_dataset.metadata["row_count"] = len(df)
    output_dataset.metadata["date_range"] = f"{start_date}_{end_date}"
    output_dataset.metadata["data_version"] = data_version

@dsl.component(
    base_image="python:3.11-slim",
    packages_to_install=["pandas", "pyarrow", "great-expectations"]
)
def validate_data(
    input_dataset: Input[Dataset],
    validation_passed: Output[Dataset]
):
    import pandas as pd
    import great_expectations as gx   # GX 1.x API
    
    df = pd.read_parquet(input_dataset.path)
    
    # Point Great Expectations at the in-memory DataFrame
    context = gx.get_context()
    batch = (context.data_sources.add_pandas("pandas")
             .add_dataframe_asset(name="transactions")
             .add_batch_definition_whole_dataframe("full")
             .get_batch(batch_parameters={"dataframe": df}))
    
    # Run data quality checks
    for expectation in [
        gx.expectations.ExpectColumnValuesToNotBeNull(column="transaction_amount"),
        gx.expectations.ExpectColumnValuesToBeBetween(
            column="transaction_amount", min_value=0, max_value=1_000_000),
    ]:
        result = batch.validate(expectation)
        if not result.success:
            raise ValueError(f"Data validation failed: {result}")
    
    # Pass through validated data
    df.to_parquet(validation_passed.path)
    validation_passed.metadata.update(input_dataset.metadata)

@dsl.component(
    base_image="python:3.11-slim",
    packages_to_install=["pandas", "pyarrow", "joblib"]
)
def engineer_features(
    input_dataset: Input[Dataset],
    feature_dataset: Output[Dataset],
    preprocessors: Output[Artifact]
):
    import pandas as pd
    import joblib
    import numpy as np
    
    df = pd.read_parquet(input_dataset.path)
    
    # Feature engineering
    df['hour_of_day'] = pd.to_datetime(df['timestamp']).dt.hour
    df['day_of_week'] = pd.to_datetime(df['timestamp']).dt.dayofweek
    df['amount_log'] = np.log1p(df['transaction_amount'])
    
    # Encode categoricals with a fixed, saved mapping (serving must use the same one)
    categories = sorted(df['merchant_category'].unique())
    category_codes = {c: i for i, c in enumerate(categories)}
    df['merchant_category_encoded'] = df['merchant_category'].map(category_codes)
    
    # No scaling needed: tree models like XGBoost don't care about feature scale.
    # (If you do scale, fit the scaler on the TRAINING split only, to avoid leakage.)
    feature_columns = ['hour_of_day', 'day_of_week', 'amount_log',
                       'merchant_category_encoded', 'account_age_days']
    
    # Save preprocessing info for serving, as its own tracked pipeline artifact
    joblib.dump({'category_codes': category_codes,
                 'feature_columns': feature_columns}, preprocessors.path)
    
    df.to_parquet(feature_dataset.path)
    feature_dataset.metadata.update(input_dataset.metadata)
    feature_dataset.metadata['feature_columns'] = feature_columns

@dsl.component(
    base_image="python:3.11",
    packages_to_install=["pandas", "pyarrow", "scikit-learn", "mlflow", "xgboost"]
)
def train_model(
    feature_dataset: Input[Dataset],
    n_estimators: int,
    max_depth: int,
    learning_rate: float,
    random_seed: int,
    trained_model: Output[Model],
    training_metrics: Output[Metrics]
):
    import pandas as pd
    import xgboost as xgb
    import mlflow
    import joblib
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import roc_auc_score, average_precision_score
    
    df = pd.read_parquet(feature_dataset.path)
    
    feature_cols = feature_dataset.metadata.get('feature_columns', [])
    X = df[feature_cols]
    y = df['is_fraud']
    
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=random_seed, stratify=y
    )
    
    # MLflow server address comes from the MLFLOW_TRACKING_URI environment variable
    with mlflow.start_run() as run:
        # Log parameters
        mlflow.log_params({
            "n_estimators": n_estimators,
            "max_depth": max_depth,
            "learning_rate": learning_rate,
            "random_seed": random_seed,
            "training_samples": len(X_train),
            "validation_samples": len(X_val),
            "data_version": feature_dataset.metadata.get("data_version"),
        })
        
        # Train
        model = xgb.XGBClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            learning_rate=learning_rate,
            random_state=random_seed,
            eval_metric='auc',
            early_stopping_rounds=20   # stop if validation AUC stops improving
        )
        model.fit(
            X_train, y_train,
            eval_set=[(X_val, y_val)],
            verbose=False
        )
        
        # Evaluate
        val_proba = model.predict_proba(X_val)[:, 1]
        auc_roc = roc_auc_score(y_val, val_proba)
        auc_pr = average_precision_score(y_val, val_proba)
        
        mlflow.log_metrics({"val_auc_roc": auc_roc, "val_auc_pr": auc_pr})
        
        # Save
        joblib.dump(model, trained_model.path)
        trained_model.metadata["mlflow_run_id"] = run.info.run_id
        trained_model.metadata["val_auc_roc"] = auc_roc
        
        training_metrics.log_metric("val_auc_roc", auc_roc)
        training_metrics.log_metric("val_auc_pr", auc_pr)

@dsl.pipeline(
    name="fraud-detection-training",
    description="Complete training pipeline for fraud detection model"
)
def fraud_detection_training_pipeline(
    start_date: str = "2024-01-01",
    end_date: str = "2024-03-31",
    data_version: str = "v2024q1",
    n_estimators: int = 500,
    max_depth: int = 6,
    learning_rate: float = 0.05,
    random_seed: int = 42
):
    fetch_task = fetch_training_data(
        start_date=start_date,
        end_date=end_date,
        data_version=data_version
    )
    
    validate_task = validate_data(
        input_dataset=fetch_task.outputs["output_dataset"]
    )
    
    feature_task = engineer_features(
        input_dataset=validate_task.outputs["validation_passed"]
    )
    
    train_task = train_model(
        feature_dataset=feature_task.outputs["feature_dataset"],
        n_estimators=n_estimators,
        max_depth=max_depth,
        learning_rate=learning_rate,
        random_seed=random_seed
    )

# Compile the pipeline
compiler.Compiler().compile(
    pipeline_func=fraud_detection_training_pipeline,
    package_path="fraud_detection_pipeline.yaml"
)
```

ప్రతి step విడి container లో నడుస్తుంది, files అన్నీ track అవుతాయి, settings, metrics MLflow లోకి వెళ్తాయి, చివరికి train అయిన model వస్తుంది. (దాన్ని registry లో register చేయడం తర్వాత, gate దాటాక జరుగుతుంది, కింద Model Promotion చూడండి.) ఒక్క API call తో, లేదా ఒక సమయానికి తనే మొదలవుతుంది.

ఎలా చదవాలి? `@dsl.component` పెట్టిన ప్రతి function **ఒక container**, ఒక step. `Input[...]`, `Output[...]` తో steps ఒకదానికొకటి files ఇచ్చుకుంటాయి, మధ్యలో Kubeflow దాచిపెడుతుంది. `@dsl.pipeline` function వాటిని వరుసగా కలుపుతుంది (fetch → validate → features → train). Compile చేస్తే ఒక YAML file వస్తుంది, దాన్ని Kubeflow Pipelines (లేదా Vertex AI Pipelines) లో పెట్టి నడుపుతారు.

---

## 3. Continuous Training (CT) {#3-continuous-training-ct}

> **ఒక్క మాటలో:** మీరు code ముట్టుకోకపోయినా, ప్రపంచం మారేకొద్దీ model పాడవుతుంది. Continuous Training దాన్ని automatic గా మళ్లీ train చేస్తుంది.

**Continuous Training** అంటే model ని ఒక్కసారి train చేసి వదిలేయకుండా, automatic గా మళ్లీ మళ్లీ train చేయడం. CI ప్రతి code మార్పుకి tests నడిపినట్టే, CT అవసరమైనప్పుడల్లా model ని train చేసి పరీక్షిస్తుంది.

ఎందుకు కావాలి? Code ఏమీ మారకపోయినా ML models **పాతబడతాయి**. జనవరిలో train చేసిన fraud model సెప్టెంబర్ లో బాగా పనిచేయదు, మోసగాళ్లు కొత్త దారులు వెతుకుతారు. App లో పెద్ద మార్పు వచ్చాక పాత recommendation model తేడా కొడుతుంది.

మామూలు software కి ఈ సమస్య లేదు. జనవరిలో list ని సరిగ్గా sort చేసే function సెప్టెంబర్ లో కూడా సరిగ్గానే చేస్తుంది. Model మాత్రం train అయిన రోజు ప్రపంచాన్ని నేర్చుకుంది, ప్రపంచం ముందుకు వెళ్లిపోయింది. పోయిన సంవత్సరం Hyderabad map తో ఈరోజు drive చేసినట్టు.

**Scheduled retraining:** అన్నిటికంటే సింపుల్. వారానికి, నెలకి, మూడు నెలలకి ఒకసారి train చేసి, production model తో పోల్చి, మంచిదైతే (కనీసం చెడ్డది కాకపోతే) దాన్ని పెడతారు.

ఎంత తరచుగా? Model ఎంత తొందరగా పాతబడుతుందో దాన్ని బట్టి. News recommendations కి రోజూ కావచ్చు. Credit risk కి నెలకి ఒకసారి చాలు. Monitoring చూడండి: రెండు training ల మధ్యలోనే మార్కులు బాగా పడిపోతుంటే, ఇంకా తరచుగా చేయండి.

**Event-triggered retraining:** Calendar చూసి కాదు, నిజంగా అవసరమైనప్పుడు train చేయడం. కింద Trigger-Based Retraining లో వివరంగా ఉంది.

**CT free గా రాదు:** Training కి machines (ఖరీదైన GPUs కావచ్చు), data, models కి storage, orchestrator, ఇంకా automatic training వల్ల model చెడిపోతే పట్టుకోవడానికి మనుషులు కావాలి.

అందుకే అన్ని models కి CT అక్కర్లేదు. ప్రశ్న ఇది: కొత్త model వల్ల వచ్చే లాభం, training ఖర్చు కంటే ఎక్కువా? Fraud, pricing లాంటి విలువైన నిర్ణయాలకి అవును. వారానికి ఒక report ఇచ్చే model కి బహుశా కాదు.

**పాత పద్ధతికి తేడా:** పాత పద్ధతిలో మొదలు, ముగింపు ఉండేవి. CT లో ముగింపు లేదు. కాబట్టి నెలలు, సంవత్సరాలు ఆగకుండా నడిచే system కావాలి. Model నే కాదు, **training ని కూడా** గమనించాలి: pipelines pass అవుతున్నాయా, models నిజంగా బాగుపడుతున్నాయా? ప్రతిసారీ మనిషి ఆగి చూడక్కర్లేకుండానే చెడ్డ models ని ఆపే rules కావాలి.

---

## 4. Continuous Integration for ML {#4-continuous-integration-for-ml}

> **ఒక్క మాటలో:** ప్రతి మార్పుకి code, data, model మూడూ test చేయండి. Code లో bug ఉన్నా, ఒక్క error కూడా లేకుండా model train అయిపోవచ్చు.

మామూలు CI code ని build చేసి test చేస్తుంది. ML CI అదీ చేస్తుంది, దాంతో పాటు data ని, model ప్రవర్తనని, training pipeline ని కూడా check చేస్తుంది.

ఎందుకు తేడా? మీ Python code లో ఏ తప్పూ లేకపోవచ్చు, అన్ని unit tests pass అవ్వొచ్చు. అయినా model ఘోరంగా ఉండొచ్చు: feature లో చిన్న bug, train/test లో leakage, metric తప్పుగా లెక్కించడం. మామూలు CI వీటిని పట్టుకోలేదు.

**ML CI ఏం చూస్తుంది?**

**Code సరిగ్గా ఉందా:** linting, type checking, unit tests. ఇవి తప్పనిసరి.

**Data pipeline సరిగ్గా ఉందా:** ఈ input ఇస్తే ఈ feature రావాలి, columns, types సరిగ్గా ఉన్నాయా, serving సమయానికి తెలియని సమాచారం features లోకి జారిపోయిందా (leakage).

```python
# Unit test for feature engineering
import pytest
import pandas as pd
import numpy as np
from src.features import engineer_features

def test_amount_log_transformation():
    """Log transformation should handle zero values without error"""
    input_df = pd.DataFrame({
        'transaction_amount': [0, 1, 100, 10000],
        'timestamp': pd.to_datetime(['2024-01-01'] * 4),
        'account_age_days': [30, 365, 730, 1000],
        'merchant_category': ['grocery'] * 4
    })
    
    result = engineer_features(input_df)
    
    assert 'amount_log' in result.columns
    assert result['amount_log'].isna().sum() == 0  # No NaN from log(0)
    assert (result['amount_log'] >= 0).all()  # log1p gives non-negative values

def test_no_future_data_leakage():
    """Features should not use any future timestamp relative to the transaction"""
    # Create transactions with known timestamps
    input_df = pd.DataFrame({
        'transaction_id': [1, 2, 3],
        'timestamp': pd.to_datetime(['2024-01-01', '2024-01-02', '2024-01-03']),
        'transaction_amount': [100, 200, 300],
        'account_age_days': [30, 31, 32],
        'merchant_category': ['grocery'] * 3
    })
    
    result = engineer_features(input_df)
    
    # hour_of_day should be derived only from the transaction timestamp
    expected_hours = pd.to_datetime(input_df['timestamp']).dt.hour
    assert (result['hour_of_day'] == expected_hours).all()

def test_feature_schema():
    """Output features must have exactly the expected columns"""
    input_df = create_sample_transactions(n=100)
    result = engineer_features(input_df)
    
    expected_columns = {
        'hour_of_day', 'day_of_week', 'amount_log', 
        'merchant_category_encoded', 'account_age_days'
    }
    assert set(result.columns) == expected_columns
    assert result.dtypes['merchant_category_encoded'] == np.int64
    assert result.dtypes['amount_log'] == np.float64
```

**Training pipeline నడుస్తుందా:** చిన్న data తో మొత్తం training నడిపి, errors లేకుండా పూర్తవుతుందా చూడటం. దీన్ని **smoke test** అంటారు. కొత్త stove మీద ముందు నీళ్లు పెట్టి చూసినట్టు. తప్పు column పేరు, సరిపోని library, తప్పు file path లాంటివి unit tests కి దొరకవు, ఇక్కడ దొరుకుతాయి:

```yaml
# In GitHub Actions CI
- name: Run training pipeline smoke test
  run: |
    python -m scripts.run_pipeline \
      --config configs/ci_smoke_test.yaml \
      --max-samples 1000 \
      --fast-dev-run true
  env:
    MLFLOW_TRACKING_URI: ${{ secrets.MLFLOW_TRACKING_URI }}
```

`ci_smoke_test.yaml` లో చాలా చిన్న data (లక్షల బదులు 1000), చిన్న model (500 trees బదులు 10), బరువైన checks ఉండవు. CI లో 2-3 నిమిషాల్లో అయిపోతుంది.

**Model quality gates:** ఈ చిన్న data మీద కూడా కొన్ని చూడొచ్చు: గుడ్డి ఊహ కంటే (AUC 0.5) స్పష్టంగా మంచిదేనా, outputs సరైన హద్దుల్లో ఉన్నాయా, model save చేసి మళ్లీ తెరవగలమా:

```python
def test_trained_model_quality():
    """Model should beat random baseline on validation set"""
    # Train on small sample
    model = train_on_sample(n_samples=1000, seed=42)
    
    # Must beat random baseline significantly
    val_auc = evaluate_model(model, validation_set)
    assert val_auc > 0.65, f"Model AUC {val_auc} doesn't beat random baseline"
    
    # Must produce valid probabilities
    predictions = model.predict_proba(sample_features)
    assert predictions.min() >= 0
    assert predictions.max() <= 1
    assert not np.isnan(predictions).any()

def test_model_serialization():
    """Model must be serializable and produce identical predictions after loading"""
    model = train_on_sample(n_samples=500)
    predictions_before = model.predict_proba(sample_features)
    
    # Save and reload
    save_model(model, "/tmp/test_model.onnx")
    loaded_model = load_model("/tmp/test_model.onnx")
    predictions_after = loaded_model.predict_proba(sample_features)
    
    np.testing.assert_array_almost_equal(
        predictions_before, predictions_after, decimal=5
    )
```

**ML CI ఖరీదు:** Smoke test కూడా unit tests కంటే ఎక్కువ machine సమయం తీసుకుంటుంది. అందుకే విడదీయండి: ప్రతి PR కి ఏవి, main లో merge అయ్యాక ఏవి, రాత్రి ఏవి. మామూలు తప్పులు తొందరగా పట్టుకోవాలి, లోతైన checks తక్కువసార్లు చాలు.

---

## 5. Continuous Deployment for ML Models {#5-continuous-deployment-for-ml-models}

> **ఒక్క మాటలో:** అన్ని checks pass అయిన model automatic గా release అవుతుంది, కానీ చిన్న steps లో: ముందు staging, తర్వాత 5% users, తర్వాత అందరికీ.

**Continuous Deployment** అంటే అన్ని gates దాటిన model, మనిషి ప్రమేయం లేకుండా production కి (కనీసం staging కి) వెళ్లడం.

చేత్తో చేస్తే ఎలా ఉంటుంది? Data scientist script నడిపి, అయ్యేదాకా ఆగి, check చేసి, ticket పెట్టి, engineer చూసి, review అయి... రోజులు పడుతుంది. CD ఉంటే training అయిన గంటల్లోనే అయిపోవచ్చు.

కానీ ML లో ఒక ప్రత్యేకమైన కష్టం ఉంది. Software tests pass అయితే దాదాపు బాగానే ఉంటుంది. Model అన్ని tests pass అయినా, production లో ఉన్నదాని కంటే చిన్న చిన్న విషయాల్లో చెడ్డగా ఉండొచ్చు. చాలా నమ్మకంగా తప్పు చెప్పొచ్చు. అది నిజమైన users మీద, ఎక్కువ traffic లో మాత్రమే బయటపడుతుంది.

అందుకే ML CD లో కొత్త model కి ఒక్కసారిగా 100% traffic ఇవ్వరు. మెట్టు మెట్టుగా పెంచుతారు.

**పూర్తి ML CD pipeline:**

```yaml
# GitHub Actions workflow triggered after training pipeline completes
name: ML Model CD

on:
  workflow_dispatch:
    inputs:
      model_version:
        description: 'MLflow model version to deploy'
        required: true
      environment:
        description: 'Target environment'
        required: true
        default: 'staging'

jobs:
  validate-model:
    runs-on: ubuntu-latest
    outputs:
      deployment-approved: ${{ steps.gate.outputs.approved }}
    steps:
    - uses: actions/checkout@v4      # get the scripts/ folder (Python setup steps left out for brevity)
    
    - name: Download model artifacts
      run: |
        python scripts/download_model.py \
          --model-name fraud-detection \
          --version ${{ github.event.inputs.model_version }} \
          --output-dir /tmp/model
    
    - name: Run comprehensive model tests
      run: |
        python scripts/test_model.py \
          --model-path /tmp/model \
          --test-data data/held-out-test-set.parquet \
          --min-auc-roc 0.92 \
          --min-auc-pr 0.78 \
          --max-latency-p99-ms 200 \
          --output results/model_test_results.json
    
    - name: Compare against production baseline
      id: gate
      run: |
        # --minimum-improvement -0.005 allows at most 0.5% degradation.
        # (Wrapping the command in `if` matters: GitHub Actions stops a step at the
        # first failing command, so a separate `if [ $? -eq 0 ]` line would never run.)
        if python scripts/compare_models.py \
             --candidate-version ${{ github.event.inputs.model_version }} \
             --baseline-alias champion \
             --minimum-improvement -0.005; then
          echo "approved=true" >> $GITHUB_OUTPUT
        else
          echo "approved=false" >> $GITHUB_OUTPUT
        fi
  
  deploy-staging:
    needs: validate-model
    if: needs.validate-model.outputs.deployment-approved == 'true'
    runs-on: ubuntu-latest
    environment: staging
    steps:
    - uses: actions/checkout@v4
    
    - name: Deploy to staging
      run: |
        python scripts/deploy_model.py \
          --model-version ${{ github.event.inputs.model_version }} \
          --environment staging \
          --traffic-percentage 100
    
    - name: Wait for staging deployment health
      run: |
        python scripts/wait_for_health.py \
          --environment staging \
          --timeout-minutes 10
    
    - name: Run staging smoke tests
      run: |
        python scripts/smoke_test.py \
          --environment staging \
          --test-requests 100 \
          --max-error-rate 0.01
  
  deploy-production-canary:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production
    steps:
    - uses: actions/checkout@v4
    
    - name: Deploy canary (5% traffic)
      run: |
        python scripts/deploy_model.py \
          --model-version ${{ github.event.inputs.model_version }} \
          --environment production \
          --traffic-percentage 5 \
          --deployment-type canary
    
    - name: Monitor canary for 30 minutes
      run: |
        python scripts/monitor_canary.py \
          --environment production \
          --model-version ${{ github.event.inputs.model_version }} \
          --duration-minutes 30 \
          --max-error-rate 0.01 \
          --max-latency-p99-ms 300 \
          --min-prediction-confidence 0.6
    
    - name: Promote to full production
      run: |
        python scripts/deploy_model.py \
          --model-version ${{ github.event.inputs.model_version }} \
          --environment production \
          --traffic-percentage 100
    
    - name: Notify team
      run: |
        python scripts/notify_deployment.py \
          --model-version ${{ github.event.inputs.model_version }} \
          --status success \
          --slack-channel "#ml-deployments"
```

`environment: staging`, `environment: production` lines చూశారా? GitHub లో ఒక environment కి "ఈ మనుషులు ఒప్పుకుంటేనే నడవాలి" అని **manual approval** పెట్టొచ్చు. అలా ఎవరూ scripts నడపకుండానే, production ముందు ఒక మనిషి check ఉంటుంది. (Week 4 లో GitOps తో `deploy_model.py` scripts బదులు Git commit ఎలా వాడతారో, Week 5 లో canary లోతుగా చూద్దాం.)

**ML CD కి, software CD కి తేడా:** Software tests pass అవ్వగానే deploy అవుతుంది. ML లో మధ్యలో ఒక **గమనించే సమయం** ఉంటుంది (canary watch). కొత్త model నిజమైన traffic మీద నడుస్తుంటే, అనుకున్నట్టే ఉందా అని systems చూస్తాయి. కొత్త driver పక్కన కొన్నాళ్లు కూర్చున్నట్టు.

---

## 6. Model Testing Strategies {#6-model-testing-strategies}

> **ఒక్క మాటలో:** Model కి ఒకే సరైన జవాబు ఉండదు. కాబట్టి దాని ప్రవర్తన చూడండి: తెలిసిన cases లో, వింత inputs తో, వేరే వేరే groups కి, ఎంత fast గా.

Function test చేయడం సులువు: జవాబు సరైనదా, కాదా. Model ఇచ్చేది probability. కాబట్టి "సరిగ్గా ఇంత రావాలి" అని కాదు, "ఇలా ప్రవర్తించాలి" అని test చేస్తాం.

కొన్ని రకాల tests ఉన్నాయి, ఒక్కోటి ఒక్కో ప్రశ్నకి:

**Behavioral testing:** సరైన number ఎంతో తెలియకపోయినా, ఎలా **ప్రవర్తించాలో** మనకి తెలుసు. ఉదా. amount పెరిగితే fraud అవకాశం మామూలుగా పెరగాలి. ఇది Ribeiro బృందం చెప్పిన CheckList పద్ధతి నుంచి వచ్చింది:

```python
class FraudModelBehaviorTests:
    
    def test_high_amount_increases_fraud_probability(self):
        """Higher transaction amounts should generally increase fraud probability"""
        base_transaction = create_normal_transaction(amount=50)
        high_amount_transaction = base_transaction.copy()
        high_amount_transaction['amount'] = 10000
        
        base_prob = model.predict_proba([base_transaction])[0][1]
        high_prob = model.predict_proba([high_amount_transaction])[0][1]
        
        # High amounts should generally be riskier
        assert high_prob > base_prob, (
            f"High amount transaction ({high_prob:.3f}) should have higher "
            f"fraud probability than normal ({base_prob:.3f})"
        )
    
    def test_new_account_is_riskier(self):
        """Very new accounts should be considered riskier"""
        established = create_transaction(account_age_days=730)
        new_account = create_transaction(account_age_days=1)
        
        established_prob = model.predict_proba([established])[0][1]
        new_prob = model.predict_proba([new_account])[0][1]
        
        assert new_prob > established_prob
    
    def test_prediction_consistency(self):
        """Same input should always produce same output"""
        transaction = create_sample_transaction()
        
        predictions = [
            model.predict_proba([transaction])[0][1]
            for _ in range(10)
        ]
        
        assert len(set(round(p, 6) for p in predictions)) == 1, \
            "Model is non-deterministic"
    
    def test_invariance_to_irrelevant_features(self):
        """Changing irrelevant fields should not affect prediction"""
        transaction = create_sample_transaction()
        modified = transaction.copy()
        modified['internal_record_id'] = 99999  # Should not affect prediction
        
        original_prob = model.predict_proba([transaction])[0][1]
        modified_prob = model.predict_proba([modified])[0][1]
        
        assert abs(original_prob - modified_prob) < 1e-6
    
    def test_minimum_functionality(self):
        """Model must correctly classify obvious cases"""
        # Clear legitimate transactions
        legitimate = [create_normal_transaction() for _ in range(100)]
        # Clear fraud patterns  
        fraudulent = [create_fraud_transaction() for _ in range(100)]
        
        legitimate_probs = model.predict_proba(legitimate)[:, 1]
        fraud_probs = model.predict_proba(fraudulent)[:, 1]
        
        # On average, fraud transactions should score much higher
        assert fraud_probs.mean() > legitimate_probs.mean() + 0.3
```

**Robustness testing:** వింతగా ఉన్నా సరైన inputs ఇస్తే పడిపోకుండా ఉందా? Amount సున్నా, చాలా పెద్ద amount లాంటివి:

```python
def test_edge_case_inputs():
    """Model should handle edge cases without crashing"""
    edge_cases = [
        create_transaction(amount=0.01),          # Minimum amount
        create_transaction(amount=999999.99),      # Maximum amount
        create_transaction(account_age_days=0),    # Brand new account
        create_transaction(account_age_days=36500), # Very old account (100 years)
        create_transaction(hour_of_day=0),         # Midnight
        create_transaction(hour_of_day=23),        # 11pm
    ]
    
    for case in edge_cases:
        prob = model.predict_proba([case])[0][1]
        assert 0 <= prob <= 1, f"Invalid probability {prob} for edge case"
        assert not np.isnan(prob), f"NaN probability for edge case"

def test_small_changes_do_not_flip_prediction():
    """Model should not produce extreme outputs for slightly perturbed inputs"""
    base = create_normal_transaction()
    
    for feature in ['amount', 'account_age_days']:
        perturbed = base.copy()
        perturbed[feature] = base[feature] * 1.01  # 1% change
        
        base_prob = model.predict_proba([base])[0][1]
        perturbed_prob = model.predict_proba([perturbed])[0][1]
        
        # 1% input change should not cause >10% prediction change
        assert abs(base_prob - perturbed_prob) < 0.1, (
            f"Model too sensitive to small changes in {feature}"
        )
```

**Fairness testing:** ఏ గుంపు మనుషుల మీదా model ప్రత్యేకంగా చెడ్డగా ఉండకూడదు:

```python
def test_false_positive_rate_parity():
    """Model should not have a much higher false positive rate for any group"""
    for group in ['group_a', 'group_b', 'group_c']:
        group_data = test_data[test_data['demographic_group'] == group]
        
        # Compute false positive rate for this group
        legitimate = group_data[group_data['is_fraud'] == 0]
        probs = model.predict_proba(legitimate[feature_cols])[:, 1]
        fpr = (probs > 0.7).mean()  # Fraction of legitimate flagged as fraud
        
        # FPR should be within 2x of the overall FPR
        assert fpr <= overall_fpr * 2, (
            f"False positive rate for {group} ({fpr:.3f}) is more than 2x "
            f"overall rate ({overall_fpr:.3f})"
        )
```

ఇక్కడ "false positive rate" అంటే: ఒక గుంపులో నిజాయితీగా ఉన్న transactions లో, ఎన్నిటిని తప్పుగా fraud అన్నాం? ఒక గుంపు cards మిగతావాళ్ల కంటే రెండు రెట్లు ఎక్కువ block అవుతుంటే అది అన్యాయం, మొత్తం accuracy బాగున్నా సరే. (`overall_fpr` అందరికీ కలిపి లెక్కించిన rate.)

**Performance testing:** Model సరిపడా fast గా ఉందా:

```python
import time

def test_inference_latency():
    """Model must meet P99 latency SLO of 200ms"""
    sample_requests = generate_sample_requests(n=1000)
    latencies = []
    
    for request in sample_requests:
        start = time.perf_counter()
        model.predict_proba([request])
        latencies.append((time.perf_counter() - start) * 1000)
    
    p99_ms = np.percentile(latencies, 99)
    assert p99_ms < 200, f"P99 latency {p99_ms:.1f}ms exceeds 200ms SLO"
    
    # Also check for batch inference throughput
    batch_start = time.perf_counter()
    model.predict_proba(sample_requests[:100])
    batch_duration = (time.perf_counter() - batch_start) * 1000
    throughput = 100 / (batch_duration / 1000)
    
    assert throughput > 500, f"Batch throughput {throughput:.0f} req/s below 500 req/s target"
```

---

## 7. Data Validation in Pipelines {#7-data-validation-in-pipelines}

> **ఒక్క మాటలో:** Train చేసే ముందు data ని check చేయండి. చెడ్డ data error ఇవ్వదు, చప్పుడు లేకుండా చెడ్డ model ని ఇస్తుంది.

**Data validation** అంటే pipeline లో ప్రతి చోటా data బాగుందా అని automatic గా చూడటం. పాడైన data చప్పుడు లేకుండా చెడ్డ model తయారుచేయకుండా ఆపే safety net.

ఇది గుర్తుంచుకోండి: data సమస్యలు **చప్పుడు చేయవు**. Check లేకపోతే, pipeline పాడైన data మీద సంతోషంగా train చేస్తుంది, అంతే పాడైన test data మీద మంచి మార్కులు చూపిస్తుంది, deploy చేస్తుంది. Users కి దెబ్బ తగిలేదాకా ఎవరికీ తెలియదు. Validation ఆ చప్పుడు లేని తప్పుని గట్టిగా అరిచేలా చేస్తుంది.

**Schema validation:** మొదటి check. Columns, types, హద్దులు అనుకున్నట్టే ఉన్నాయా:

```python
import pandera.pandas as pa   # older versions: import pandera as pa
from pandera.pandas import Column, DataFrameSchema, Check

# Define the expected schema for training data
training_data_schema = DataFrameSchema({
    "transaction_id": Column(str, nullable=False),
    "timestamp": Column(pa.Timestamp, nullable=False),
    "transaction_amount": Column(
        float,
        checks=[
            Check.greater_than_or_equal_to(0),
            Check.less_than_or_equal_to(1_000_000),
        ],
        nullable=False
    ),
    "merchant_category": Column(
        str,
        checks=Check.isin(['grocery', 'electronics', 'restaurant', 
                           'travel', 'other']),
        nullable=False
    ),
    "account_age_days": Column(
        int,
        checks=[
            Check.greater_than_or_equal_to(0),
            Check.less_than_or_equal_to(36500),
        ],
        nullable=False
    ),
    "is_fraud": Column(
        bool,
        nullable=False
    ),
})

def validate_training_data(df: pd.DataFrame) -> pd.DataFrame:
    try:
        validated = training_data_schema.validate(df)
        logging.info(f"Schema validation passed: {len(df)} rows")
        return validated
    except pa.errors.SchemaError as e:
        logging.error(f"Schema validation failed: {e}")
        raise
```

**Distribution validation:** Data ఆకారం మారిపోయిందా? సగటు, చెదురు మామూలుగా ఉన్నట్టే ఉన్నాయా:

```python
from scipy import stats

def validate_data_distribution(
    current_df: pd.DataFrame,
    reference_df: pd.DataFrame,
    significance_level: float = 0.05
) -> dict:
    
    results = {}
    
    for column in ['transaction_amount', 'account_age_days']:
        # Kolmogorov-Smirnov test: does current distribution match reference?
        ks_stat, p_value = stats.ks_2samp(
            reference_df[column].dropna(),
            current_df[column].dropna()
        )
        
        results[column] = {
            'ks_statistic': ks_stat,
            'p_value': p_value,
            'distribution_shifted': p_value < significance_level,
            'reference_mean': reference_df[column].mean(),
            'current_mean': current_df[column].mean(),
            'mean_change_pct': abs(
                current_df[column].mean() - reference_df[column].mean()
            ) / reference_df[column].mean() * 100
        }
    
    # Check class balance
    fraud_rate = current_df['is_fraud'].mean()
    expected_fraud_rate = reference_df['is_fraud'].mean()
    
    results['class_balance'] = {
        'current_fraud_rate': fraud_rate,
        'expected_fraud_rate': expected_fraud_rate,
        'deviation_pct': abs(fraud_rate - expected_fraud_rate) / expected_fraud_rate * 100,
        'severe_imbalance': abs(fraud_rate - expected_fraud_rate) > 0.05
    }
    
    return results

def validate_and_fail_if_needed(
    current_df: pd.DataFrame,
    reference_df: pd.DataFrame
):
    results = validate_data_distribution(current_df, reference_df)
    
    failures = [
        col for col, result in results.items()
        if result.get('distribution_shifted') or result.get('severe_imbalance')
    ]
    
    if failures:
        raise ValueError(
            f"Data distribution validation failed for: {failures}. "
            f"Results: {json.dumps(results, indent=2, default=str)}"
        )
    
    logging.info("Distribution validation passed")
    return results
```

> **పెద్ద data మీద p-values తో జాగ్రత్త:** లక్షల rows ఉంటే, పట్టించుకోనక్కర్లేనంత చిన్న తేడాకి కూడా KS test "significant" అంటుంది. అందుకే teams తేడా **ఎంత పెద్దదో** కూడా చూస్తాయి (KS statistic, సగటు మార్పు, లేదా కింద చూసే PSI). రెండూ ఉంటేనే, అంటే significant అయి, పెద్దది కూడా అయితేనే pipeline ఆపండి.

**Volume validation:** అనుకున్నంత data వచ్చిందా? రోజూ 50,000 rows వచ్చేచోట ఈరోజు 200 వస్తే, ఏదో తేడా ఉంది:

```python
def validate_data_volume(
    df: pd.DataFrame,
    expected_min_rows: int,
    expected_max_rows: int,
    date_range: tuple
):
    actual_rows = len(df)
    
    if actual_rows < expected_min_rows:
        raise ValueError(
            f"Data volume too low: {actual_rows} rows "
            f"(expected >= {expected_min_rows}). "
            f"Possible upstream pipeline failure or data source issue."
        )
    
    if actual_rows > expected_max_rows:
        raise ValueError(
            f"Data volume too high: {actual_rows} rows "
            f"(expected <= {expected_max_rows}). "
            f"Possible data duplication or incorrect date range."
        )
    
    # Check for date coverage - no large gaps
    timestamps = pd.to_datetime(df['timestamp'])
    date_coverage = (timestamps.max() - timestamps.min()).days
    expected_days = (date_range[1] - date_range[0]).days
    
    if date_coverage < expected_days * 0.9:
        raise ValueError(
            f"Incomplete date coverage: {date_coverage} days "
            f"(expected {expected_days} days). "
            f"Possible gap in data."
        )
    
    logging.info(
        f"Volume validation passed: {actual_rows} rows "
        f"covering {date_coverage} days"
    )
```

**Great Expectations (GX):** Production లో ఎక్కువమంది వాడే data validation library. Rules అన్నిటినీ ఒక **Expectation Suite** గా save చేసుకుని, కొత్త data వచ్చిన ప్రతిసారీ దాని మీద నడుపుతారు:

```python
import great_expectations as gx   # GX 1.x API

context = gx.get_context()

# 1. Define the rules once, as a named suite
suite = context.suites.add(gx.ExpectationSuite(name="transactions_suite"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToNotBeNull(column="transaction_amount"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeBetween(
    column="transaction_amount", min_value=0, max_value=1_000_000))
suite.add_expectation(gx.expectations.ExpectColumnProportionOfUniqueValuesToBeBetween(
    column="transaction_id", min_value=0.99))   # almost all IDs should be unique
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeInSet(
    column="merchant_category",
    value_set=["grocery", "electronics", "restaurant", "travel", "other"]))

# 2. Validate a batch of data against the suite
batch = (context.data_sources.add_pandas("pandas")
         .add_dataframe_asset(name="transactions")
         .add_batch_definition_whole_dataframe("full")
         .get_batch(batch_parameters={"dataframe": df}))
result = batch.validate(suite)

if not result.success:
    raise ValueError("Data validation failed; see the GX report for details")
```

> **Online లో కనిపించే పాత code:** GX 1.0 (2024) కి ముందు `ge.from_pandas(df)`, `context.create_expectation_suite(...)`, `validator.expect_...()` ఉండేవి. 1.0 లో వాటిని తీసేశారు. ఇప్పుడు పైన చూపించిన `gx.expectations.Expect...` classes వాడాలి. పైన చూసిన **Pandera** ఇంకా చిన్నది, సింపుల్. Python code లోపల schema checks కి చాలా teams దాన్నే ఇష్టపడతాయి.

---

## 8. Automated Model Evaluation {#8-automated-model-evaluation}

> **ఒక్క మాటలో:** Model సరిపోతుందా అనేది ముందే అనుకున్న rules తో code నిర్ణయించాలి: మంచి మార్కులు, live model కంటే బాగా తగ్గకూడదు, fast గా ఉండాలి.

Data scientist metrics చూసి "బాగానే ఉంది" అనుకోవడం కాదు, ముందే రాసిన rules ప్రకారం code ఏ pass/fail చెప్పడం.

ఎందుకు మంచిది? అందరికీ ఒకే rule, ఎవరు చూశారు, ఎంత busy గా ఉన్నారు అనేదానితో సంబంధం లేదు. Results రాసి ఉంటాయి. మనిషి కోసం ఆగక్కర్లేదు. Cricket లో DRS లాంటిది: umpire mood కాదు, కొలత చెప్తుంది.

**కనీస మార్కులు:** Metrics మనం పెట్టిన గీత దాటాయా?

```python
class ModelEvaluator:
    def __init__(self, model, test_data: pd.DataFrame, config: dict):
        self.model = model
        self.test_data = test_data
        self.config = config
        self.results = {}
    
    def evaluate(self) -> dict:
        X_test = self.test_data[self.config['feature_columns']]
        y_test = self.test_data[self.config['target_column']]
        
        y_prob = self.model.predict_proba(X_test)[:, 1]
        y_pred = (y_prob >= 0.5).astype(int)
        
        self.results = {
            'auc_roc': roc_auc_score(y_test, y_prob),
            'auc_pr': average_precision_score(y_test, y_prob),
            'precision': precision_score(y_test, y_pred),
            'recall': recall_score(y_test, y_pred),
            'f1': f1_score(y_test, y_pred),
            'test_samples': len(y_test),
            'positive_rate': y_test.mean(),
        }
        
        # Segment evaluation
        for segment in self.config.get('evaluation_segments', []):
            mask = self.test_data[segment['column']] == segment['value']
            if mask.sum() >= 100:  # Only evaluate if enough samples
                segment_y = y_test[mask]
                segment_prob = y_prob[mask]
                self.results[f"auc_roc_{segment['name']}"] = (
                    roc_auc_score(segment_y, segment_prob)
                )
        
        return self.results
    
    def check_thresholds(self, thresholds: dict) -> tuple[bool, list]:
        """Returns (passed, list of failures)"""
        failures = []
        
        for metric, min_value in thresholds.items():
            if metric in self.results:
                actual = self.results[metric]
                if actual < min_value:
                    failures.append(
                        f"{metric}: {actual:.4f} < {min_value:.4f} (minimum)"
                    )
        
        return len(failures) == 0, failures
```

**Production model తో పోలిక:** కొత్తది (challenger) ఇప్పుడున్నదాని (champion) కంటే మంచిదేనా? ఆ తేడా నిజమా, అదృష్టమా అని చూడటానికి test data నుంచి 500 సార్లు random గా samples తీసి, ప్రతిసారీ పోలుస్తాం. దీన్ని **bootstrap** అంటారు:

```python
def compare_against_production(
    candidate_version: str,
    production_version: str,
    test_data: pd.DataFrame,
    minimum_relative_improvement: float = -0.005  # Allow 0.5% degradation
) -> tuple[bool, dict]:
    
    candidate_model = load_model_version(candidate_version)
    production_model = load_model_version(production_version)
    
    X = test_data[feature_columns]
    y = test_data['is_fraud']
    
    candidate_auc = roc_auc_score(y, candidate_model.predict_proba(X)[:, 1])
    production_auc = roc_auc_score(y, production_model.predict_proba(X)[:, 1])
    
    relative_change = (candidate_auc - production_auc) / production_auc
    
    results = {
        'candidate_auc': candidate_auc,
        'production_auc': production_auc,
        'relative_change': relative_change,
        'absolute_change': candidate_auc - production_auc,
        'candidate_better': candidate_auc > production_auc,
    }
    
    # Is the difference real or just luck? Recompute it on 500 random resamples of the test set
    # (this is called a "bootstrap"; it needs numpy as np)
    y_arr = y.to_numpy()
    cand_p = candidate_model.predict_proba(X)[:, 1]
    prod_p = production_model.predict_proba(X)[:, 1]
    rng = np.random.default_rng(42)
    diffs = []
    for _ in range(500):
        idx = rng.integers(0, len(y_arr), len(y_arr))
        if y_arr[idx].min() == y_arr[idx].max():
            continue   # AUC needs both classes in the sample
        diffs.append(roc_auc_score(y_arr[idx], cand_p[idx]) - roc_auc_score(y_arr[idx], prod_p[idx]))
    low, high = np.percentile(diffs, [2.5, 97.5])
    results['auc_diff_95ci'] = (float(low), float(high))
    results['statistically_significant'] = bool(low > 0 or high < 0)
    
    # Decision: approve if it isn't worse than production by more than we allow
    approved = relative_change >= minimum_relative_improvement
    
    if not approved:
        results['rejection_reason'] = (
            f"Candidate model ({candidate_auc:.4f}) is worse "
            f"than allowed vs production ({production_auc:.4f}): "
            f"{relative_change*100:.2f}% change"
        )
    
    return approved, results
```

**Latency:** Accurate గా ఉన్నా slow గా ఉంటే deploy చేయలేం:

```python
import time
import numpy as np

def evaluate_latency(model, sample_inputs: list, slo_p99_ms: float) -> dict:
    latencies_ms = []
    
    # Warmup
    for _ in range(10):
        model.predict_proba(sample_inputs[:1])
    
    # Measure
    for input_batch in sample_inputs:
        start = time.perf_counter()
        model.predict_proba([input_batch])
        latencies_ms.append((time.perf_counter() - start) * 1000)
    
    results = {
        'p50_ms': np.percentile(latencies_ms, 50),
        'p95_ms': np.percentile(latencies_ms, 95),
        'p99_ms': np.percentile(latencies_ms, 99),
        'max_ms': max(latencies_ms),
        'slo_p99_ms': slo_p99_ms,
        'slo_passed': bool(np.percentile(latencies_ms, 99) <= slo_p99_ms)
    }
    
    return results
```

**Results రాసి ఉంచడం:** అన్నిటినీ model version తో పాటు దాచండి. తర్వాత ఎవరైనా "దీన్ని ఎందుకు ఒప్పుకున్నారు?" అంటే చూపించొచ్చు:

```python
def record_evaluation_results(
    model_version: str,
    evaluation_results: dict,
    approved: bool,
    approver: str = "automated"
):
    client = mlflow.MlflowClient()
    
    # Log all metrics
    for metric_name, value in evaluation_results.items():
        if isinstance(value, (int, float)):
            client.set_model_version_tag(
                name="fraud-detection",
                version=model_version,
                key=f"eval.{metric_name}",
                value=str(value)
            )
    
    # Record decision
    client.set_model_version_tag(
        name="fraud-detection",
        version=model_version,
        key="eval.approved",
        value=str(approved)
    )
    client.set_model_version_tag(
        name="fraud-detection",
        version=model_version,
        key="eval.approver",
        value=approver
    )
    client.set_model_version_tag(
        name="fraud-detection",
        version=model_version,
        key="eval.timestamp",
        value=datetime.now(timezone.utc).isoformat()   # from datetime import datetime, timezone
    )
```

---

## 9. Model Promotion Strategies (Staging → Production) {#9-model-promotion-strategies-staging--production}

> **ఒక్క మాటలో:** Model production కి మెట్లు ఎక్కుతూ వెళ్తుంది: staging (users లేరు), shadow (చప్పుడు లేకుండా పక్కన నడుస్తుంది), canary (కొద్దిమంది users), తర్వాత అందరూ.

Check అయిన model ని మెట్టు మెట్టుగా production వైపు తీసుకెళ్లడం. ఏ gates దాటాలి, ఎవరు ఒప్పుకోవాలి, ప్రతి మెట్టులో ఎంత traffic, ఇవే ఎంత fast గా, ఎంత safe గా వెళ్తారో నిర్ణయిస్తాయి.

ముఖ్యమైన ఆలోచన software canary లాగే: ముందు కొద్దిమందికి, తర్వాత ఎక్కువమందికి. కొత్త సినిమా ముందు preview show వేసినట్టు. Offline మార్కులు ఒక్కోసారి నిజమైన users మీద నిజం కావు, అందుకే ఇది ముఖ్యం.

**మెట్లు ఇవి:**

**Staging:** Production లాగే ఉంటుంది, కానీ నిజమైన users ఉండరు. ఇక్కడ చూసేది ఎక్కువగా నడిచే తీరు: model load అవుతుందా, API సరిగ్గా ఉందా, monitoring దీన్ని చూస్తోందా, health endpoint నిజం చెప్తోందా.

**Shadow** (తప్పనిసరి కాదు, కానీ చాలా బాగుంటుంది): కొత్త model కి నిజమైన requests అన్నిటి copy వెళ్తుంది, కానీ దాని జవాబులు పక్కన పడేస్తారు. Users కి production జవాబే వెళ్తుంది. ఎవరికీ risk లేకుండా రెండు models ఎక్కడ ఒప్పుకుంటున్నాయో, ఎక్కడ లేదో చూడొచ్చు.

**Canary:** నిజమైన users లో కొద్దిమందికి (మామూలుగా 5-10%). Errors, latency, users ప్రవర్తన, business KPIs దగ్గరుండి చూస్తారు. బాగుంటే పెంచుతారు, తేడా ఉంటే వెంటనే వెనక్కి.

**Full production:** 100% traffic కొత్తదానికి. పాతదాన్ని archive చేస్తారు, కానీ వెంటనే వెనక్కి వెళ్లేలా రెడీగా ఉంచుతారు.

**Promotion gates code లో:**

```python
class ModelPromotionController:
    def __init__(self, model_name: str, candidate_version: str):
        self.model_name = model_name
        self.candidate_version = candidate_version
        self.client = MlflowClient()   # from mlflow import MlflowClient
    
    def can_promote_to_staging(self) -> tuple[bool, str]:
        """Check if model passed evaluation gates"""
        version = self.client.get_model_version(
            self.model_name, self.candidate_version
        )
        
        approved = version.tags.get('eval.approved', 'False') == 'True'
        auc = float(version.tags.get('eval.auc_roc', 0))
        latency_ok = version.tags.get('eval.slo_passed', 'False') == 'True'
        
        if not approved:
            return False, "Model evaluation not approved"
        if auc < 0.92:
            return False, f"AUC {auc:.4f} below minimum threshold 0.92"
        if not latency_ok:
            return False, "Model latency SLO not met"
        
        return True, "All staging promotion gates passed"
    
    def promote_to_staging(self) -> bool:
        can_promote, reason = self.can_promote_to_staging()
        
        if not can_promote:
            logging.error(f"Cannot promote to staging: {reason}")
            return False
        
        # Mark this version as the challenger (MLflow alias)
        self.client.set_registered_model_alias(
            self.model_name, "challenger", self.candidate_version
        )
        
        # Trigger deployment to staging environment
        self._deploy_to_environment("staging", traffic_pct=100)
        self._run_staging_smoke_tests()
        
        logging.info(f"Successfully promoted {self.candidate_version} to staging (@challenger)")
        return True
    
    def promote_to_canary(self, initial_traffic_pct: int = 5) -> bool:
        """Promote staging model to production canary"""
        # Verify staging health
        if not self._verify_staging_health():
            return False
        
        # Deploy as canary
        self._deploy_to_environment("production", traffic_pct=initial_traffic_pct)
        
        # Monitor canary
        monitoring_results = self._monitor_canary(
            duration_minutes=30,
            traffic_pct=initial_traffic_pct
        )
        
        if not monitoring_results['healthy']:
            logging.error(f"Canary unhealthy: {monitoring_results}")
            self._drain_canary_traffic()
            return False
        
        return True
    
    def promote_to_production(self) -> bool:
        """Promote canary to full production"""
        # Progressively increase traffic
        for traffic_pct in [10, 25, 50, 100]:
            self._set_canary_traffic(traffic_pct)
            
            if traffic_pct < 100:
                monitoring_results = self._monitor_canary(
                    duration_minutes=15,
                    traffic_pct=traffic_pct
                )
                
                if not monitoring_results['healthy']:
                    self._drain_canary_traffic()
                    return False
        
        # Remember the old champion so we can roll back to it
        old = self.client.get_model_version_by_alias(self.model_name, "champion")
        self.client.set_registered_model_alias(self.model_name, "previous-champion", old.version)
        
        # Update registry: the candidate is now the champion
        self.client.set_registered_model_alias(
            self.model_name, "champion", self.candidate_version
        )
        self.client.delete_registered_model_alias(self.model_name, "challenger")
        
        return True
```

---

## 10. Feature Pipeline Automation {#10-feature-pipeline-automation}

> **ఒక్క మాటలో:** Features ని automatic గా, ఒకేచోట లెక్కించండి. అప్పుడు training కి, production కి ఎప్పుడూ అవే numbers వస్తాయి.

Features లెక్కించే systems ని automatic చేయడం: సమయానికి, నమ్మకంగా నడిచి, training కి, serving కి **ఒకే** features ఇవ్వాలి.

పెద్ద సమస్య training-serving skew. Training లో ఒక code, serving లో ఇంకో code వాడితే, చిన్న తేడాలు వస్తాయి: లేని value ని వేరేగా నింపడం, 30 రోజుల బదులు 31 రోజులు లెక్కించడం. అప్పుడు predictions ఎప్పుడూ **కొంచెం** తప్పుగా ఉంటాయి, ఎందుకో కనిపెట్టడం చాలా కష్టం.

పరిష్కారం: features లెక్కించే code ఒకేచోట, versions తో ఉండాలి. ఎవరికి వాళ్లు notebook లో రాసుకోకూడదు.

**Batch feature pipeline:** ఒక సమయానికి నడిచి అందరికీ features లెక్కిస్తుంది:

```python
from prefect import flow, task
from prefect.tasks import task_input_hash
from datetime import timedelta
import pandas as pd
import redis

@task(cache_key_fn=task_input_hash, cache_expiration=timedelta(hours=1))
def fetch_raw_transactions(start_time: str, end_time: str) -> pd.DataFrame:
    """Fetch raw transaction data from data warehouse"""
    query = f"""
        SELECT 
            user_id,
            transaction_id,
            amount,
            merchant_category,
            timestamp,
            is_fraud
        FROM transactions
        WHERE timestamp BETWEEN '{start_time}' AND '{end_time}'
    """
    return execute_warehouse_query(query)

@task
def compute_user_aggregation_features(
    transactions: pd.DataFrame,
    lookback_days: int = 30
) -> pd.DataFrame:
    """Compute rolling aggregation features per user"""
    
    transactions['timestamp'] = pd.to_datetime(transactions['timestamp'])
    
    # Sort for correct rolling computation
    transactions = transactions.sort_values(['user_id', 'timestamp'])
    
    features = transactions.groupby('user_id').apply(
        lambda user_txns: pd.Series({
            'txn_count_30d': len(user_txns[
                user_txns['timestamp'] >= 
                user_txns['timestamp'].max() - pd.Timedelta(days=lookback_days)
            ]),
            'avg_amount_30d': user_txns[
                user_txns['timestamp'] >= 
                user_txns['timestamp'].max() - pd.Timedelta(days=lookback_days)
            ]['amount'].mean(),
            'unique_merchants_30d': user_txns[
                user_txns['timestamp'] >= 
                user_txns['timestamp'].max() - pd.Timedelta(days=lookback_days)
            ]['merchant_category'].nunique(),
            'max_amount_30d': user_txns[
                user_txns['timestamp'] >= 
                user_txns['timestamp'].max() - pd.Timedelta(days=lookback_days)
            ]['amount'].max(),
        })
    ).reset_index()
    
    return features

@task
def write_features_to_store(
    features: pd.DataFrame,
    feature_group: str,
    timestamp: str
):
    """Write computed features to feature store"""
    r = redis.Redis(host='feature-store', port=6379)
    
    for _, row in features.iterrows():
        # "latest" = the newest values; the serving code below reads this same key
        key = f"{feature_group}:{row['user_id']}:latest"
        feature_values = row.drop('user_id').to_dict()
        
        # Store with TTL a bit longer than the 30-day lookback window
        r.hset(key, mapping=feature_values)
        r.expire(key, 86400 * 35)  # 35 days TTL
    
    # Also keep the full history (with timestamps) for building training data
    features['computed_at'] = timestamp
    features['feature_group'] = feature_group
    features.to_parquet(
        f"s3://feature-store/{feature_group}/{timestamp}.parquet"
    )

@flow(name="user-feature-pipeline")
def compute_user_features(
    start_time: str,
    end_time: str
):
    """Complete feature computation pipeline for user-level features"""
    
    # Fetch raw data
    raw_transactions = fetch_raw_transactions(start_time, end_time)
    
    # Compute features
    user_features = compute_user_aggregation_features(raw_transactions)
    
    # Write to store
    write_features_to_store(
        user_features, 
        feature_group="user_transaction_stats",
        timestamp=end_time
    )
    
    return user_features

if __name__ == "__main__":
    # Run this flow on a schedule (Prefect 2.x/3.x): 2am every day
    compute_user_features.serve(
        name="daily-user-features",
        cron="0 2 * * *",
        parameters={"start_time": "...", "end_time": "..."},  # usually computed inside the flow
    )
```

**Real-time features:** అదే logic, కానీ request వచ్చినప్పుడు ఆ ఒక్క user కి:

```python
class FeatureServer:
    def __init__(self):
        self.redis = redis.Redis(host='feature-store', port=6379)
        self.warehouse = WarehouseClient()
    
    def get_features_for_inference(
        self, 
        user_id: str, 
        transaction: dict
    ) -> dict:
        """Get complete feature set for real-time inference"""
        
        # Real-time features from the current transaction
        real_time_features = {
            'transaction_amount': transaction['amount'],
            'hour_of_day': pd.Timestamp(transaction['timestamp']).hour,
            'day_of_week': pd.Timestamp(transaction['timestamp']).dayofweek,
            'merchant_category_encoded': self._encode_merchant(
                transaction['merchant_category']
            )
        }
        
        # Pre-computed features from feature store
        # These were computed by the batch pipeline
        stored_key = f"user_transaction_stats:{user_id}:latest"
        stored_features = self.redis.hgetall(stored_key)
        
        if stored_features:
            pre_computed = {
                k.decode(): float(v) 
                for k, v in stored_features.items()
            }
        else:
            # Fallback: compute on-demand if not in cache
            pre_computed = self._compute_on_demand(user_id)
        
        return {**real_time_features, **pre_computed}
```

బరువైన features (30 రోజుల సగటు) ముందే batch లో, ఈ transaction కి సంబంధించినవి అప్పటికప్పుడు, రెండు చోట్లా **ఒకే logic**. Features లో skew రాకుండా ఉండే దారి ఇదే.

---

## 11. Trigger-Based Retraining {#11-trigger-based-retraining}

> **ఒక్క మాటలో:** సోమవారం వచ్చిందని retrain చేయకండి. సరిపడా కొత్త data వచ్చినప్పుడు, results తగ్గినప్పుడు, లేదా inputs మారినప్పుడు చేయండి.

Calendar చూసి train చేయడం సింపుల్, కానీ అవసరం లేకపోయినా డబ్బు ఖర్చు. **Trigger-based** తెలివైనది: అవసరమైనప్పుడే, అది వారానికైనా, మూడు నెలలకైనా. Car కి ప్రతి నెలా service కాదు, warning light వెలిగినప్పుడు అన్నట్టు.

ఏవి train చేయమని చెప్తాయి? సరిపడా కొత్త data రావడం, మార్కులు పడిపోవడం, drift కనిపించడం.

**కొత్త data సరిపడా వచ్చినప్పుడు:** Model నిజంగా బాగుపడాలంటే 100,000 కొత్త labels కావాలనుకోండి. చివరిసారి నుంచి అన్ని కొత్త labels వచ్చాకే train చేయండి. కింద code లో ఇలాంటి triggers చూడొచ్చు:

```python
from prefect import flow, task
import mlflow

@task
def check_new_data_volume(
    last_training_timestamp: str,
    minimum_new_samples: int
) -> tuple[bool, int]:
    """Check if enough new labeled data exists for retraining"""
    query = f"""
        SELECT COUNT(*) as new_samples
        FROM labeled_transactions
        WHERE 
            labeled_at > '{last_training_timestamp}'
            AND label_confidence >= 0.9
    """
    result = execute_warehouse_query(query)
    new_samples = result['new_samples'].iloc[0]
    
    should_retrain = new_samples >= minimum_new_samples
    
    if should_retrain:
        logging.info(f"Retraining triggered: {new_samples} new labeled samples available")
    else:
        logging.info(
            f"Not enough new data: {new_samples}/{minimum_new_samples} samples"
        )
    
    return should_retrain, new_samples

@task
def check_performance_degradation(
    model_name: str,
    degradation_threshold: float = 0.02
) -> tuple[bool, dict]:
    """Check if production model performance has degraded below threshold"""
    
    # Get recent production metrics from monitoring system
    recent_metrics = get_monitoring_metrics(
        model_name=model_name,
        metric="prediction_accuracy",
        window_days=7
    )
    
    baseline_metrics = get_monitoring_metrics(
        model_name=model_name,
        metric="prediction_accuracy",
        window_days=7,
        offset_days=30  # Compare against a month ago
    )
    
    recent_accuracy = recent_metrics['accuracy'].mean()
    baseline_accuracy = baseline_metrics['accuracy'].mean()
    
    degradation = (baseline_accuracy - recent_accuracy) / baseline_accuracy
    
    should_retrain = degradation >= degradation_threshold
    
    return should_retrain, {
        'recent_accuracy': recent_accuracy,
        'baseline_accuracy': baseline_accuracy,
        'degradation_pct': degradation * 100
    }

@task  
def check_data_drift(
    reference_dataset_path: str,
    current_window_days: int = 7,
    drift_threshold: float = 0.1
) -> tuple[bool, dict]:
    """Check if input data distribution has drifted significantly"""
    from evidently import Report               # Evidently 0.7+ API
    from evidently.presets import DataDriftPreset
    
    reference = pd.read_parquet(reference_dataset_path)
    current = fetch_recent_data(days=current_window_days)
    
    # Compare this week's data against the training data, column by column
    snapshot = Report([DataDriftPreset()]).run(
        current_data=current,
        reference_data=reference
    )
    drift_result = snapshot.dict()
    
    # The preset's first metric summarizes how many columns drifted,
    # e.g. {"count": 3, "share": 0.25}. (The exact layout can change between
    # Evidently versions: print snapshot.dict() or save_html() to explore it.)
    summary = drift_result['metrics'][0]['value']
    n_drifted = int(summary['count'])
    n_total = len(reference.columns)
    drift_fraction = summary['share']
    
    should_retrain = drift_fraction >= drift_threshold
    
    return should_retrain, {
        'drifted_features': n_drifted,
        'total_features': n_total,
        'drift_fraction': drift_fraction,
        'drift_details': drift_result
    }

@flow(name="retraining-trigger-check")
def evaluate_retraining_triggers():
    """Evaluate all retraining triggers and launch training if needed"""
    
    # Get last training run info: the version currently holding the "champion" alias
    client = mlflow.MlflowClient()
    try:
        production_version = client.get_model_version_by_alias("fraud-detection", "champion")
    except mlflow.exceptions.MlflowException:
        logging.info("No production model found - triggering training")
        trigger_training_pipeline()
        return
    
    # creation_timestamp is in milliseconds since 1970; convert to a readable timestamp
    last_training_time = pd.Timestamp(production_version.creation_timestamp, unit="ms").isoformat()
    
    # Check all triggers
    data_trigger, new_samples = check_new_data_volume(
        last_training_timestamp=last_training_time,
        minimum_new_samples=50_000
    )
    
    perf_trigger, perf_metrics = check_performance_degradation("fraud-detection")
    
    drift_trigger, drift_metrics = check_data_drift(
        reference_dataset_path="s3://ml-data/reference/training_data.parquet"
    )
    
    # Retrain if any trigger fires
    triggers_fired = {
        'data_volume': data_trigger,
        'performance_degradation': perf_trigger,
        'data_drift': drift_trigger
    }
    
    if any(triggers_fired.values()):
        logging.info(f"Retraining triggered by: {triggers_fired}")
        trigger_training_pipeline(trigger_reason=triggers_fired)
    else:
        logging.info("No retraining triggers fired")
```

---

## 12. Model Drift Detection Concepts {#12-model-drift-detection-concepts}

> **ఒక్క మాటలో:** **Data drift** అంటే inputs మారాయి. **Concept drift** అంటే rules మారాయి. మొదటిది labels లేకుండానే పట్టుకోవచ్చు, రెండోదానికి మామూలుగా labels కావాలి.

**Model drift** అంటే కాలం గడిచేకొద్దీ model పనితీరు తగ్గడం, ఎందుకంటే data మారింది, లేదా అసలు సంబంధమే మారింది. రెండు రకాలు, రెండిటినీ వేరుగా కనిపెట్టాలి.

**Data drift (covariate shift):** Inputs మారాయి, కానీ input కి, జవాబుకి మధ్య **సంబంధం మారలేదు**. Fraud model ని ఎక్కువగా shops లో జరిగే payments మీద train చేశారు. ఇప్పుడు ఎక్కువ online లో జరుగుతున్నాయి. Amounts, సమయాలు అన్నీ వేరు, కానీ fraud ఎలా ఉంటుందో అది అంతగా మారలేదు. Model పనిచేయొచ్చు, కానీ తను ఎక్కువగా చూడని చోట ఉంది.

**Concept drift:** **సంబంధమే మారిపోయింది.** మోసగాళ్లు పూర్తిగా కొత్త పద్ధతి మొదలుపెట్టారు. పాత లెక్క ప్రకారం మామూలుగా కనిపించేది ఇప్పుడు fraud. Model నేర్చుకున్నదే తప్పు అయిపోయింది.

సులువుగా: ఊరికి కొత్త రకం customers వస్తే data drift. పాత customers అభిరుచులే మారిపోతే concept drift.

Data drift ని features చూసే కనిపెట్టొచ్చు, labels అక్కర్లేదు. Concept drift ని పూర్తిగా కనిపెట్టాలంటే నిజంగా ఏం జరిగిందో తెలియాలి (labels). అవి చాలాసార్లు ఆలస్యంగా వస్తాయి, లేదా అసలు రావు.

**Data drift ని statistical tests తో పట్టుకోవడం:**

```python
import pandas as pd
import numpy as np
from scipy import stats

class DataDriftDetector:
    def __init__(self, reference_data: pd.DataFrame, feature_columns: list):
        self.reference = reference_data[feature_columns]
        self.feature_columns = feature_columns
        self.drift_history = []
    
    def detect_drift(
        self, 
        current_data: pd.DataFrame,
        significance_level: float = 0.05
    ) -> dict:
        current = current_data[self.feature_columns]
        
        drift_results = {}
        
        for column in self.feature_columns:
            ref_values = self.reference[column].dropna()
            cur_values = current[column].dropna()
            
            # Statistical test depends on feature type
            if self.reference[column].dtype in [np.float64, np.float32]:
                # Continuous features: KS test
                statistic, p_value = stats.ks_2samp(ref_values, cur_values)
                test_name = "kolmogorov_smirnov"
                psi = self._compute_psi(ref_values, cur_values)
            else:
                # Categorical features: chi-squared test
                # Align categories
                all_categories = sorted(set(ref_values) | set(cur_values))
                ref_counts = ref_values.value_counts().reindex(all_categories, fill_value=0)
                cur_counts = cur_values.value_counts().reindex(all_categories, fill_value=0)
                # Expected counts = reference proportions scaled to the current sample size
                # (+1 smoothing so a brand-new category doesn't cause division by zero)
                ref_props = (ref_counts + 1) / (ref_counts + 1).sum()
                expected = ref_props * cur_counts.sum()
                statistic, p_value = stats.chisquare(cur_counts, f_exp=expected)
                test_name = "chi_squared"
                psi = self._psi_from_counts(ref_counts, cur_counts)
            
            drifted = p_value < significance_level
            
            drift_results[column] = {
                'test': test_name,
                'statistic': statistic,
                'p_value': p_value,
                'drifted': drifted,
                'psi': psi,
                'psi_interpretation': (
                    'stable' if psi < 0.1 
                    else 'moderate_drift' if psi < 0.25 
                    else 'severe_drift'
                ),
                'reference_mean': float(ref_values.mean()) if ref_values.dtype in [np.float64, np.float32] else None,
                'current_mean': float(cur_values.mean()) if cur_values.dtype in [np.float64, np.float32] else None,
            }
        
        overall_drift = {
            'n_features_drifted': sum(1 for v in drift_results.values() if v['drifted']),
            'n_features_total': len(self.feature_columns),
            'fraction_drifted': sum(1 for v in drift_results.values() if v['drifted']) / len(self.feature_columns),
            'feature_results': drift_results,
            'detection_timestamp': pd.Timestamp.utcnow().isoformat()
        }
        
        self.drift_history.append(overall_drift)
        return overall_drift
    
    def _compute_psi(self, reference: pd.Series, current: pd.Series, bins: int = 10) -> float:
        """Population Stability Index - industry standard drift metric"""
        # Split the reference data into 10 equal-sized bins; the outer bins are open-ended
        edges = np.unique(np.percentile(reference, np.linspace(0, 100, bins + 1)))
        edges[0], edges[-1] = -np.inf, np.inf
        ref_counts, _ = np.histogram(reference, bins=edges)
        cur_counts, _ = np.histogram(current, bins=edges)
        return self._psi_from_counts(ref_counts, cur_counts)
    
    def _psi_from_counts(self, ref_counts, cur_counts) -> float:
        # Turn counts into shares (the tiny number avoids division by zero)
        ref_pct = np.asarray(ref_counts) / np.sum(ref_counts) + 1e-4
        cur_pct = np.asarray(cur_counts) / np.sum(cur_counts) + 1e-4
        return float(np.sum((cur_pct - ref_pct) * np.log(cur_pct / ref_pct)))
```

**Concept drift ని predictions చూసి పట్టుకోవడం:**

```python
class ConceptDriftDetector:
    def __init__(self, model_name: str):
        self.model_name = model_name
        self.drift_detected = False
    
    def monitor_prediction_calibration(
        self,
        predictions: np.ndarray,
        actuals: np.ndarray,
        window_days: int = 7
    ) -> dict:
        """
        Compare model's calibration over time.
        When a model becomes miscalibrated, it's a sign of concept drift.
        """
        from sklearn.calibration import calibration_curve
        
        prob_true, prob_pred = calibration_curve(
            actuals, predictions, n_bins=10
        )
        
        # Measure calibration error
        calibration_error = np.mean(np.abs(prob_true - prob_pred))
        
        return {
            'calibration_error': calibration_error,
            'prob_true': prob_true.tolist(),
            'prob_pred': prob_pred.tolist(),
            'well_calibrated': calibration_error < 0.05
        }
    
    def detect_with_page_hinkley(
        self, 
        error_stream: list,
        threshold: float = 10,
        delta: float = 0.005
    ) -> bool:
        """
        Page-Hinkley test for detecting change in error rate.
        Classic sequential change point detection algorithm.
        """
        sum_changes = 0
        min_sum = 0
        mean_error = np.mean(error_stream[:100])  # Initial estimate
        
        for error in error_stream[100:]:
            sum_changes += error - mean_error - delta
            min_sum = min(min_sum, sum_changes)
            
            if sum_changes - min_sum > threshold:
                logging.warning("Concept drift detected by Page-Hinkley test")
                return True
        
        return False
```

---

## 13. Automated Model Rollbacks {#13-automated-model-rollbacks}

> **ఒక్క మాటలో:** కొత్త model తేడా చేస్తే, ఎవరో నిద్ర లేచేదాకా ఆగకుండా, నిమిషాల్లో పాతదానికి automatic గా మారిపోండి.

కొత్త version తేడా కొడితే, ఎంత తొందరగా వీలైతే అంత తొందరగా పాత మంచిదానికి వెళ్లాలి. రాత్రి మూడు గంటలకి మనిషిని లేపకుండా, తనే జరగాలి.

ML లో ఒక కష్టం ఉంది. Software పాడైతే స్పష్టంగా తెలుస్తుంది: 500 errors, crash, timeout. Model పాడైతే అన్నీ బాగానే కనిపించొచ్చు: errors లేవు, speed మామూలే. కానీ predictions లో నమ్మకం తగ్గింది, లేదా ఒక గుంపు users కి మాత్రం తప్పు జవాబులు వెళ్తున్నాయి. అందుకే మామూలు metrics తో పాటు **model కి ప్రత్యేకమైనవి** కూడా చూడాలి.

**ఎప్పుడు తనే rollback అవ్వాలి:**

```python
import time
from dataclasses import dataclass
from typing import Optional

@dataclass
class RollbackTrigger:
    metric_name: str
    threshold: float
    comparison: str  # 'greater_than', 'less_than'
    window_minutes: int
    consecutive_violations: int  # How many violations before triggering

class AutomaticRollbackController:
    def __init__(
        self,
        model_name: str,
        current_version: str,
        previous_version: str,
        triggers: list[RollbackTrigger]
    ):
        self.model_name = model_name
        self.current_version = current_version
        self.previous_version = previous_version
        self.triggers = triggers
        self.rollback_executed = False
        self.violation_counts = {t.metric_name: 0 for t in triggers}
    
    def monitor_and_rollback(self, monitoring_duration_minutes: int = 60):
        """Monitor deployment and roll back if triggers fire"""
        start_time = time.time()
        check_interval_seconds = 30
        
        while (time.time() - start_time) < monitoring_duration_minutes * 60:
            if self.rollback_executed:
                break
            
            # Check each trigger
            for trigger in self.triggers:
                current_value = self._get_metric(
                    trigger.metric_name,
                    trigger.window_minutes
                )
                
                violation = (
                    (trigger.comparison == 'greater_than' and current_value > trigger.threshold) or
                    (trigger.comparison == 'less_than' and current_value < trigger.threshold)
                )
                
                if violation:
                    self.violation_counts[trigger.metric_name] += 1
                    logging.warning(
                        f"Rollback trigger violation: {trigger.metric_name} = "
                        f"{current_value:.4f} (threshold: {trigger.threshold:.4f}). "
                        f"Violation count: {self.violation_counts[trigger.metric_name]}/"
                        f"{trigger.consecutive_violations}"
                    )
                    
                    if self.violation_counts[trigger.metric_name] >= trigger.consecutive_violations:
                        self._execute_rollback(
                            reason=f"{trigger.metric_name} violated threshold "
                                   f"{trigger.consecutive_violations} times"
                        )
                        return
                else:
                    # Reset violation count on healthy check
                    self.violation_counts[trigger.metric_name] = 0
            
            time.sleep(check_interval_seconds)
        
        if not self.rollback_executed:
            logging.info("Monitoring period complete, no rollback needed")
    
    def _execute_rollback(self, reason: str):
        """Execute automatic rollback to previous model version"""
        logging.critical(
            f"AUTOMATIC ROLLBACK TRIGGERED for {self.model_name}. "
            f"Reason: {reason}"
        )
        
        try:
            # 1. Immediately drain traffic from current version
            self._update_traffic_routing(
                current_version_pct=0,
                previous_version_pct=100
            )
            
            # 2. Update model registry: move the "champion" alias back
            client = mlflow.MlflowClient()
            client.set_registered_model_alias(
                self.model_name, "champion", self.previous_version
            )
            client.set_model_version_tag(
                self.model_name, self.current_version, "rolled_back", "true"
            )
            
            # 3. Update GitOps repository
            self._update_gitops_configuration(
                target_version=self.previous_version,
                commit_message=f"AUTOMATIC ROLLBACK: {reason}"
            )
            
            # 4. Record rollback as incident
            self._create_incident(
                title=f"Automatic rollback: {self.model_name}",
                description=reason,
                severity="high"
            )
            
            # 5. Notify team
            self._send_alert(
                channel="#ml-alerts",
                message=(
                    f"🚨 AUTOMATIC ROLLBACK EXECUTED\n"
                    f"Model: {self.model_name}\n"
                    f"Rolled back from v{self.current_version} "
                    f"to v{self.previous_version}\n"
                    f"Reason: {reason}"
                )
            )
            
            self.rollback_executed = True
            
        except Exception as e:
            logging.critical(f"Rollback execution failed: {e}")
            self._escalate_to_oncall(
                message=f"Automatic rollback FAILED for {self.model_name}: {e}"
            )
    
    def _get_metric(self, metric_name: str, window_minutes: int) -> float:
        """Query monitoring system for current metric value"""
        query = f"""
            SELECT avg({metric_name})
            FROM model_metrics
            WHERE model_name = '{self.model_name}'
            AND timestamp > NOW() - INTERVAL '{window_minutes} minutes'
        """
        result = execute_metrics_query(query)
        return result['avg'].iloc[0]

# Usage: deploy with automatic rollback monitoring
controller = AutomaticRollbackController(
    model_name="fraud-detection",
    current_version="15",
    previous_version="14",
    triggers=[
        RollbackTrigger(
            metric_name="error_rate",
            threshold=0.02,
            comparison="greater_than",
            window_minutes=5,
            consecutive_violations=3
        ),
        RollbackTrigger(
            metric_name="prediction_confidence_mean",
            threshold=0.5,
            comparison="less_than",
            window_minutes=5,
            consecutive_violations=5
        ),
        RollbackTrigger(
            metric_name="p99_latency_ms",
            threshold=500,
            comparison="greater_than",
            window_minutes=5,
            consecutive_violations=3
        ),
    ]
)

controller.monitor_and_rollback(monitoring_duration_minutes=60)
```

**Git తో rollback:** GitOps repository లో పాత version ని మళ్లీ రాస్తే చాలు. ఎప్పుడు, ఎందుకు వెనక్కి వెళ్లారో Git లోనే రికార్డు ఉంటుంది:

```python
def rollback_via_gitops(
    model_name: str,
    rollback_to_version: str,
    reason: str
):
    """Rollback by updating GitOps repository"""
    import re
    import subprocess
    from datetime import datetime, timezone
    
    # Clone GitOps repo
    subprocess.run([
        "git", "clone",
        "https://github.com/myorg/gitops-config.git",
        "/tmp/gitops"
    ], check=True)
    
    # Update model version in production values
    values_path = f"/tmp/gitops/environments/production/{model_name}/values.yaml"
    
    with open(values_path, 'r') as f:
        content = f.read()
    
    content = re.sub(
        r'modelVersion:.*',
        f'modelVersion: "{rollback_to_version}"',
        content
    )
    
    with open(values_path, 'w') as f:
        f.write(content)
    
    # Commit with detailed message
    subprocess.run([
        "git", "-C", "/tmp/gitops", "commit", "-am",
        f"ROLLBACK: {model_name} to {rollback_to_version}\n\n"
        f"Reason: {reason}\n"
        f"Timestamp: {datetime.now(timezone.utc).isoformat()}\n"
        f"Automated rollback triggered by monitoring system"
    ], check=True)
    
    subprocess.run(["git", "-C", "/tmp/gitops", "push"], check=True)
    
    # ArgoCD will detect the change and deploy automatically
```

(Argo CD అనేది Week 4 లో చూసే GitOps tool. అది Git ని గమనిస్తూ, cluster ని ఎప్పుడూ Git లో ఉన్నట్టే ఉంచుతుంది. ప్రస్తుతానికి ఇది చాలు: rollback అంటే ఒక Git commit. అది రాసి ఉంటుంది, review చేయొచ్చు, మళ్లీ మార్చొచ్చు.)

---

## 14. GitOps for ML Deployments {#14-gitops-for-ml-deployments}

> **ఒక్క మాటలో:** ఏ model version live లో ఉండాలో ఒక Git file లో రాసి ఉంటుంది. Cluster లో ఉన్న tool అది చదివి అలాగే చేస్తుంది. Release కి, rollback కి ఆ file మార్చితే చాలు.

**GitOps** అంటే: ఏం నడవాలో Git లో రాసి ఉంటుంది, cluster లో ఉన్న ఒక agent (Argo CD లాంటిది) ఎప్పుడూ cluster ని దానికి సరిపోయేలా ఉంచుతుంది. Week 4 లో GitOps & Continuous Delivery page లో లోతుగా చూద్దాం, ఇది చిన్న పరిచయం. ML లో దీని అర్థం: ఏ **model version** ఎక్కడ నడవాలో కూడా Git లోనే ఉంటుంది.

ML లో Git లో పెట్టాల్సినవి ఎక్కువ: serving code, model version, config (features settings, evaluation గీతలు), monitoring settings (drift, alerts). అన్నీ ఉండాలి.

**Repository ఎలా సర్దాలి:**

```
gitops-ml/
├── applications/
│   ├── fraud-detection/
│   │   ├── base/
│   │   │   ├── kustomization.yaml
│   │   │   ├── deployment.yaml
│   │   │   └── service.yaml
│   │   └── overlays/
│   │       ├── staging/
│   │       │   ├── kustomization.yaml
│   │       │   └── model-config.yaml    # Staging model version
│   │       └── production/
│   │           ├── kustomization.yaml
│   │           └── model-config.yaml    # Production model version
│   └── recommendation-model/
│       └── ...
├── pipelines/
│   ├── training/
│   │   └── fraud-detection-pipeline.yaml  # Kubeflow Pipeline definition
│   └── evaluation/
│       └── evaluation-config.yaml
├── monitoring/
│   ├── alerts/
│   │   └── fraud-detection-alerts.yaml
│   └── dashboards/
│       └── fraud-detection-dashboard.json
└── policies/
    └── model-promotion-policy.yaml
```

**Model version ని config గా రాయడం:**

```yaml
# overlays/production/model-config.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fraud-detection-model-config
  namespace: ml-production
data:
  model_name: "fraud-detection"
  model_version: "14"              # This is what CI updates
  model_alias: "champion"
  registry_uri: "s3://mlflow-artifacts/1/abc123def456"
  serving_threshold: "0.7"
  feature_schema_version: "v2"
  deployed_at: "2024-03-15T14:23:00Z"
  deployed_by: "ci-bot"
  training_run_id: "run-9f7c3e2a"
```

**CI/CD నుంచి GitOps కి అందించడం:** Training, evaluation అయ్యాక, pipeline cluster ని ముట్టుకోదు. Git లో కొత్త version రాస్తుంది, అంతే:

```yaml
# GitHub Actions: Update GitOps after successful model training and evaluation
name: Update Model Deployment

on:
  workflow_dispatch:
    inputs:
      model_version:
        required: true
      environment:
        required: true
        default: 'staging'

jobs:
  update-gitops:
    runs-on: ubuntu-latest
    steps:
    # Assumes mlflow is installed and MLFLOW_TRACKING_URI / MLFLOW_URL are set for this job
    - name: Checkout GitOps repository
      uses: actions/checkout@v4
      with:
        repository: myorg/gitops-ml
        token: ${{ secrets.GITOPS_TOKEN }}
        path: gitops
    
    - name: Get model metadata from MLflow
      id: model-meta
      run: |
        python << 'EOF'
        import mlflow
        import os
        
        client = mlflow.MlflowClient()
        version = client.get_model_version("fraud-detection", "${{ github.event.inputs.model_version }}")
        
        # Step outputs are written to the file named by $GITHUB_OUTPUT
        # (the old "::set-output" command is deprecated)
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            out.write(f"registry_uri={version.source}\n")
            out.write(f"training_run_id={version.run_id}\n")
        EOF
    
    - name: Update model version in GitOps
      run: |
        ENV="${{ github.event.inputs.environment }}"
        VERSION="${{ github.event.inputs.model_version }}"
        
        CONFIG_PATH="gitops/applications/fraud-detection/overlays/${ENV}/model-config.yaml"
        
        # Update model version
        yq eval ".data.model_version = \"${VERSION}\"" -i "$CONFIG_PATH"
        yq eval ".data.deployed_at = \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"" -i "$CONFIG_PATH"
        yq eval ".data.deployed_by = \"${{ github.actor }}\"" -i "$CONFIG_PATH"
        yq eval ".data.training_run_id = \"${{ steps.model-meta.outputs.training_run_id }}\"" -i "$CONFIG_PATH"
        yq eval ".data.registry_uri = \"${{ steps.model-meta.outputs.registry_uri }}\"" -i "$CONFIG_PATH"
    
    - name: Create pull request for production
      if: github.event.inputs.environment == 'production'
      uses: peter-evans/create-pull-request@v7
      with:
        path: gitops
        commit-message: "deploy: fraud-detection v${{ github.event.inputs.model_version }} to production"
        title: "Deploy fraud-detection v${{ github.event.inputs.model_version }} to production"
        body: |
          ## Model Deployment
          
          **Model:** fraud-detection
          **Version:** ${{ github.event.inputs.model_version }}
          **Training Run:** ${{ steps.model-meta.outputs.training_run_id }}
          
          ### Validation Results
          See MLflow experiment: [Training Run](${{ env.MLFLOW_URL }}/runs/${{ steps.model-meta.outputs.training_run_id }})
          
          ### Checklist
          - [ ] Reviewed evaluation metrics
          - [ ] Reviewed comparison against current production
          - [ ] Reviewed latency benchmarks
        team-reviewers: ml-platform-team
    
    - name: Auto-commit for non-production
      if: github.event.inputs.environment != 'production'
      run: |
        cd gitops
        git config user.email "ci@company.com"
        git config user.name "CI Bot"
        git add -A
        git commit -m "deploy: fraud-detection v${{ github.event.inputs.model_version }} to ${{ github.event.inputs.environment }}"
        git push
```

**మార్పులని గమనించే ArgoCD Application:**

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: fraud-detection-production
  namespace: argocd
  annotations:
    notifications.argoproj.io/subscribe.on-sync-succeeded.slack: ml-deployments
    notifications.argoproj.io/subscribe.on-sync-failed.slack: ml-alerts
spec:
  project: ml-platform
  source:
    repoURL: https://github.com/myorg/gitops-ml.git
    targetRevision: main
    path: applications/fraud-detection/overlays/production
  destination:
    server: https://kubernetes.default.svc
    namespace: ml-production
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
    - CreateNamespace=true
```

> **చాలామంది పడే trap:** ConfigMap మారిస్తే, దాన్ని చదివే pods **restart అవ్వవు**. పాత model ఏ నడుస్తూ ఉంటుంది. సింపుల్ పరిష్కారం Kustomize `configMapGenerator`: లోపల ఉన్నదాని hash ని ConfigMap పేరుకి కలుపుతుంది (ఉదా. `fraud-detection-model-config-7f9c2`). ఏ మార్పు వచ్చినా పేరు మారుతుంది, Deployment మారుతుంది, rolling update జరుగుతుంది.

**Self-healing:** `selfHeal` ఉంటే, ఎవరైనా cluster లో నేరుగా model version మార్చినా, ArgoCD దాన్ని Git లో ఉన్నట్టు వెనక్కి మారుస్తుంది. ML కి ఇది చాలా ముఖ్యం. లేకపోతే ఎవరో ఒకరు "quick fix" అని cluster లో model మార్చేస్తారు, Git లో ఒకటి, నడిచేది ఇంకోటి, ఏది నిజమో ఎవరికీ తెలియదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Pipeline architecture** | Data → features → training → evaluation → deployment → monitoring, ఒక orchestrator తో |
| **Training pipeline** | ప్రతి step ఒక container (ఉదా. Kubeflow Pipelines), inputs, outputs track అవుతాయి |
| **Continuous Training** | సమయానికి లేదా అవసరానికి మళ్లీ train. "ఒకసారి చేసి మర్చిపో" కాదు |
| **CI for ML** | Features కి unit tests, training smoke test, కనీస quality gates |
| **CD for ML** | Staging → canary → production, మధ్యలో గమనిస్తూ |
| **Model testing** | Behavioral, robustness, fairness, latency tests |
| **Data validation** | Schema (Pandera), rules (Great Expectations), distribution, volume checks |
| **Automated evaluation** | కనీస మార్కులు, "production కంటే చెడ్డది కాదు", tags గా రాసి |
| **Promotion** | ప్రతి gate దాటాకే `@champion` alias మార్చండి |
| **Feature pipelines** | Training కి, serving కి ఒకే logic, skew రాదు |
| **Trigger-based retraining** | కొత్త data, మార్కులు తగ్గడం, లేదా drift వస్తే train |
| **Drift detection** | Data drift కి KS / chi-squared tests, PSI. Concept drift కి labels, calibration |
| **Automated rollback** | Errors, latency, confidence చూసి తనే వెనక్కి |
| **GitOps for ML** | ఏ model version నడవాలో Git లో ఉంటుంది, Argo CD అమలు చేస్తుంది (Week 4) |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Software CI/CD లో ఉన్నవన్నీ ML కి కావాలి, దాంతో పాటు data కి, model quality కి కూడా automation కావాలి.** Code సరైనదా అని test చేస్తాం. Data ని check చేయాలి, model quality ని కొలవాలి, మెల్లగా deploy చేయాలి, ప్రపంచం మారితే మళ్లీ train చేయాలి.

తర్వాత **Data Engineering & Orchestration for ML** లో data వెంట వెళ్దాం: ఎక్కడ ఉంటుంది, Spark, dbt, Kafka దాన్ని ఎలా తయారుచేస్తాయి, Airflow అన్నిటినీ సమయానికి ఎలా నడుపుతుంది.
