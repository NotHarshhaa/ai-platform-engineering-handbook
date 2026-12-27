---
title: "Observability & Monitoring"
description: "Metrics, logs, traces అంటే ఏంటో, Prometheus, Grafana, OpenTelemetry ఎలా వాడాలో, alerts, SLOs ఎలా పెట్టాలో సింపుల్ గా నేర్చుకోండి."
weight: 40
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ week లో code ని automatic గా పంపడం (CI/CD), pack చేయడం (containers), పెద్ద స్థాయిలో నడపడం (Kubernetes) నేర్చుకున్నాం. ఇంకో ప్రశ్న మిగిలింది: **నడుస్తోంది సరే, బాగా పనిచేస్తోందని ఎలా తెలుసు?** పనిచేయకపోతే, ఎందుకో తొందరగా ఎలా కనిపెట్టాలి?

**Hospital లో patient** ని ఊహించుకోండి. Bed పక్కన monitor లో heart rate, BP, oxygen కనిపిస్తుంటాయి, తేడా వస్తే beep అంటుంది. అదే **metrics, alerts**. ఎప్పుడు ఏం జరిగిందో nurse రాసిపెడతారు. అదే **logs**. ఏదైనా అర్థం కాని సమస్య వస్తే, లోపల ఎక్కడ ఏం జరుగుతోందో చూడటానికి doctor scan రాస్తారు. అదే **traces**. ఇవన్నీ కలిపి లోపల సంగతి తెలుసుకోగలగడమే **observability**.

```text
 Your services (instrumented)
   │ metrics        │ logs            │ traces
   ▼                ▼                 ▼
 Prometheus       Loki / Elastic    Tempo / Jaeger      ← storage
   └───────────────┬┴─────────────────┘
                   ▼
              Grafana dashboards  ──►  Alertmanager  ──►  on-call engineer (Slack, PagerDuty)
```

| Sections | Topic |
|---|---|
| 1–3 | Basics: observability vs monitoring, మూడు pillars, golden signals |
| 4–6 | Metrics: Prometheus, code లో metrics పెట్టడం, Grafana dashboards |
| 7–8 | Logs: అన్నీ ఒకేచోటికి తేవడం, వాటిని వాడుకోవడం |
| 9–10 | Traces: distributed tracing, OpenTelemetry |
| 11–13 | తర్వాత ఏం చేయాలి: alerts, incidents, Kubernetes monitoring, SLOs |

ఇవి తర్వాత కూడా మళ్లీ మళ్లీ వస్తాయి. Week 3 లో **model, data** monitoring (drift, predictions ఎంత బాగున్నాయి), Week 10 లో **LLM** observability (prompts, tokens, ఖర్చు, జవాబుల quality). అవన్నీ ఈ పునాది మీదే కడతాం.

---

## 1. Observability అంటే ఏంటి? {#1-observability-principles}

> **ఒక్క మాటలో:** ఏదో తప్పు జరిగింది **అని** monitoring చెప్తుంది. **ఎందుకు** జరిగిందో observability కనుక్కోనిస్తుంది, ఆ సమస్య ఇంతకుముందు ఎప్పుడూ చూడకపోయినా.

Monitoring, observability ఒకటే అనుకుంటారు చాలామంది. రెండూ దగ్గరివే కానీ ఒకటి కాదు.

**Monitoring** అంటే ముందే అనుకున్న విషయాలని గమనించడం. CPU 90% దాటితే alert. Errors 1% దాటితే alert. Disk నిండితే alert. అంటే **మీకు ముందే తెలిసిన ప్రశ్నలకి** జవాబు.

**Observability** అంటే, బయటికి వచ్చే data చూసి లోపల ఏం జరుగుతోందో అర్థం చేసుకోగలగడం. ఇంతకుముందు ఎప్పుడూ చూడని సమస్య వచ్చినప్పుడు, **అప్పటికప్పుడు వచ్చే కొత్త ప్రశ్నలకి** కూడా జవాబు దొరకాలి.

Car తో పోల్చండి. Dashboard లో engine light వెలిగితే అది monitoring: "ఏదో తేడా ఉంది". Mechanic computer తగిలించి ఏ part లో, ఎప్పటినుంచి, ఎందుకు అని కనిపెడితే అది observability.

Incident వచ్చినప్పుడు ఈ తేడా బాగా తెలుస్తుంది. Monitoring "errors పెరిగాయి" అంటుంది. Observability తో: ఏ requests fail అవుతున్నాయి? ఏ users కి? ఏ service లో? ఏ deployment తర్వాత మొదలైంది? ఏ model version? అన్నీ కనిపెట్టొచ్చు.

మూడు ముఖ్యమైన విషయాలు:

**అన్ని సమస్యలనీ ముందే ఊహించలేం.** 15 services కలిసి పనిచేస్తుంటే, ఎవరూ అనుకోని రకంగా పాడవుతాయి. మీరు ఊహించిన వాటికే alerts పెడితే, మిగతావి కనిపించవు. అందుకే సరిపడా data బయటికి రావాలి.

**మొదటి నుంచే పెట్టాలి.** ఇల్లు కట్టాక wiring వేయడం ఎంత కష్టమో, system అంతా అయ్యాక observability కలపడం అంత కష్టం. ప్రతి service చక్కటి logs ఇవ్వాలి, ప్రతి request కి ఒక ID ఉండాలి, ముఖ్యమైన ప్రతి పనికి టైమ్ కొలవాలి.

**High cardinality data కావాలి.** Cardinality అంటే ఒక field కి ఎన్ని వేరు వేరు values ఉండొచ్చు అని. `status=200`, `status=500` అయితే కొన్నే (low). `user_id=a8f3b2...`, `request_id=9d7c3e...` అయితే లక్షల్లో (high). మామూలు metrics systems ఎక్కువ values ని తట్టుకోలేవు. కానీ debug చేసేటప్పుడు "0.1% fail అయ్యాయి" అంటే చాలదు, **ఏ** requests, **ఎవరివి** అని తెలియాలి. Logs, traces ఆ పని చేస్తాయి.

**మూడు pillars:** Metrics **ఏం**, **ఎప్పుడు** జరుగుతోందో చెప్తాయి. Logs **వివరంగా** ఏం జరిగిందో చెప్తాయి. Traces ఒక request **ఎక్కడెక్కడికి** వెళ్లిందో చూపిస్తాయి. తర్వాత section లో ఒక్కోటి చూద్దాం.

ML లో ఇంకొంచెం ఎక్కువ కావాలి. "200 OK వచ్చిందా?" మాత్రమే కాదు: model ఎంత నమ్మకంతో జవాబు ఇస్తోంది? వస్తున్న data, train చేసిన data లాగే ఉందా (drift)? కొంతమంది users కి జవాబులు బాగోట్లేదా? ఇదంతా model observability, ఈ పునాది మీదే ఉంటుంది.

---

## 2. Metrics vs Logs vs Traces {#2-metrics-vs-logs-vs-traces}

> **ఒక్క మాటలో:** **Metrics** అంటే dashboard మీద numbers, **logs** అంటే diary, **traces** అంటే ఒక request వెళ్లిన దారి map.

మూడిటికీ ఒక్కో బలం, ఒక్కో బలహీనత. మూడూ కలిపి వాడితేనే పూర్తి picture. ఒక్కదాన్నే నమ్ముకుంటే కొన్ని విషయాలు కనిపించవు.

**Metrics** అంటే కొద్దిసేపటికి ఒకసారి కొలిచే numbers. ఒక్కోదానికి పేరు, value, time, labels ఉంటాయి. ఉదాహరణకి: `http_requests_total{method="POST", status="200", endpoint="/predict"}`, `model_inference_duration_seconds_bucket{model_version="v2.1", le="0.5"}`, `container_cpu_usage_seconds_total{pod="model-server-abc123", namespace="production"}`.

ఇవి ప్రతి request ని విడిగా దాచవు, మొత్తం లెక్క మాత్రమే దాస్తాయి. అందుకే చాలా తక్కువ జాగా, చాలా fast. ఆరు నెలల data కూడా తొందరగా చూడొచ్చు.

బాగుండేది: dashboards, alerts, రోజురోజుకీ ఎలా మారుతోందో చూడటం, ఇంకా ఎన్ని machines కావాలో అంచనా వేయడం. కుదరనిది: "ఈ ఒక్క request ఎందుకు fail అయింది?" అనే ప్రశ్న.

**Logs** అంటే జరిగిన ప్రతి సంఘటనకి time తో ఒక record. Request వచ్చింది, error వచ్చింది, model load అయింది. ఇవి మామూలు text గా ఉండొచ్చు, లేదా **structured** (JSON) గా ఉండొచ్చు. Structured చాలా మంచిది:

```json
{
  "timestamp": "2024-01-15T14:23:41.123Z",
  "level": "ERROR",
  "service": "model-server",
  "version": "v2.1.0",
  "request_id": "req-9f7c3e2a",
  "user_id": "usr-a8f3b291",
  "model_version": "v2.1",
  "input_tokens": 847,
  "error": "CUDA out of memory",
  "stack_trace": "...",
  "latency_ms": 1203
}
```

ఇలా ఉంటే, "v2.1 model లో వచ్చిన errors అన్నీ చూపించు" అని అడగొచ్చు, error రకాన్ని బట్టి లెక్కపెట్టొచ్చు, ఒకే request కి సంబంధించినవన్నీ వెతకొచ్చు. మామూలు text అయితే regex లతో కుస్తీ పట్టాలి.

బాగుండేది: ఒక request కి సరిగ్గా ఏం జరిగిందో, error వివరాలు, ఎవరు ఏం చేశారో (audit). ఇబ్బంది: ప్రతిదీ దాచాలి కాబట్టి ఖర్చు ఎక్కువ, చాలా data లో వెతకడం slow.

**Traces** అంటే ఒక request చేసిన మొత్తం ప్రయాణం. Courier tracking లాంటిది: ఎక్కడ ఎంతసేపు ఆగింది, ఎక్కడ ఆలస్యమైంది అన్నీ కనిపిస్తాయి. ఒక request 8 services దాటి వెళ్లొచ్చు, trace అన్నిటినీ చూపిస్తుంది.

Trace లో ఒక్కో అడుగుని **span** అంటారు: ఒక HTTP call, ఒక database query, ఒక model inference. ప్రతి span కి సొంత ID, ఏ span దాన్ని మొదలుపెట్టిందో (parent), start time, ఎంతసేపు పట్టింది, బాగా అయిందా లేదా అనేవి ఉంటాయి. ఒకే trace లోని spans అన్నిటికీ ఒకే trace ID.

బాగుండేది: "ఈ request కి 4 seconds ఎందుకు పట్టింది?" జవాబు: 3.2 seconds feature store కోసం ఆగింది, 0.8 seconds model.

**మూడూ కలిపి ఎలా వాడతాం?** ఒక కథ చూద్దాం:

1. **Metrics** alert: predict endpoint p99 latency పెరిగింది.
2. Dashboard లో సరిగ్గా ఎప్పుడు మొదలైందో చూస్తారు.
3. ఆ సమయంలో ఉన్న **logs** లో slow requests trace IDs దొరుకుతాయి.
4. ఒక **trace** తెరిస్తే, 3 seconds feature store లో పోయాయి.
5. Feature store metrics చూస్తే connections అన్నీ నిండిపోయాయి.

కారణం దొరికింది: ఇప్పటి traffic కి connection pool సరిపోవట్లేదు. ఒక్కోటి ఒక్కో ముక్క చెప్పింది.

| Pillar | ఏ ప్రశ్నకి జవాబు? | దాచడానికి ఖర్చు | Tool |
|---|---|---|---|
| **Metrics** | తేడా ఉందా? ఎంత? ఎప్పటినుంచి? | తక్కువ (మొత్తం లెక్కలే) | Prometheus |
| **Logs** | సరిగ్గా ఏం జరిగింది? | ఎక్కువ (ప్రతి సంఘటన, అన్ని వివరాలు) | Loki, Elasticsearch |
| **Traces** | ఈ request టైమ్ ఎక్కడ పోయింది? | మధ్యస్థం నుంచి ఎక్కువ (మామూలుగా కొన్నిటినే దాస్తారు) | Tempo, Jaeger |

---

## 3. Golden Signals {#3-golden-signals}

> **ఒక్క మాటలో:** నాలుగే చూడగలిగితే ఇవి చూడండి: ఎంత slow, ఎంత రద్దీ, ఎన్ని fail, ఎంత నిండింది.

Google వాళ్లు వాళ్ల SRE book లో ఒక మంచి విషయం చెప్పారు: దాదాపు ఏ service కి అయినా **నాలుగు** విషయాలు చూస్తే అది బాగుందో లేదో తెలిసిపోతుంది. వాటినే golden signals అంటారు.

**1. Latency: జవాబుకి ఎంతసేపు పడుతోంది?** దీన్ని **average** తో కొలవకండి, అది మోసం చేస్తుంది. 99% requests 50ms లో, 1% 30 seconds లో అయితే, average 350ms. చూడటానికి పర్లేదు అనిపిస్తుంది, కానీ ఆ 1% users నరకం చూస్తున్నారు. అందుకే percentiles వాడండి: p50 (మధ్యలోది), p95, p99, p99.9.

**p99 = 800ms** అంటే 100 లో 99 requests 800ms లోపే అయ్యాయి, మిగిలిన 1% కి ఇంకా ఎక్కువ పట్టింది. రోజుకి 10 లక్షల requests వస్తే, ఆ 1% అంటే **రోజుకి 10,000** మంది ఇబ్బంది పడ్డారు.

బాగా అయిన requests ని, fail అయిన వాటిని వేరుగా కొలవండి. Fail అయినవి చాలాసార్లు వెంటనే తిరిగొచ్చేస్తాయి. వాటిని కలిపితే, errors పెరుగుతున్నా latency బాగున్నట్టు కనిపిస్తుంది.

ML లో ఇంకా విడదీసి చూడండి: features తెచ్చుకోవడానికి ఎంత, model కి ఎంత, ముందు వెనక పనులకి ఎంత. Slow అయినప్పుడు తప్పు model దా, చుట్టూ ఉన్నదానిదా అని తెలియాలి.

**2. Traffic: ఎంతమంది వస్తున్నారు?** మామూలుగా second కి ఎన్ని requests. Streaming service కి open connections, training system కి queue లో ఉన్న jobs. Model serving కి version వారీగా కూడా చూడొచ్చు.

ఇది errors ని సరిగ్గా అర్థం చేసుకోవడానికి కూడా కావాలి. నిమిషానికి 10,000 requests లో 100 errors అంటే 1%. అవే 100 errors, 110 requests లో అయితే 91%! Number ఒకటే, పరిస్థితి పూర్తిగా వేరు.

**3. Errors: ఎన్ని fail అవుతున్నాయి?** కొన్ని స్పష్టంగా కనిపిస్తాయి (HTTP 500, exception). కొన్ని దాక్కుంటాయి: 200 OK వచ్చింది కానీ జవాబు తప్పు. Model 0.1% నమ్మకంతో ఏదో చెప్తే, request బాగానే అయినట్టు, కానీ జవాబు చెత్త కావొచ్చు. వీటిని పట్టుకోవడానికి మీరే logic రాయాలి.

4xx అంటే అడిగినవాళ్లు తప్పు పంపారు, 5xx అంటే **మీ service** పాడైంది. Alert ముఖ్యంగా 5xx కి పెట్టండి.

**4. Saturation: ఎంత నిండిపోయింది?** CPU, memory, GPU, database connections, queue పొడవు. Bus లో ఎంతమంది ఎక్కారు అన్నట్టు. 100% కి దగ్గరైతే latency పెరుగుతుంది, తర్వాత errors వస్తాయి. అందుకే ఇది **ముందే హెచ్చరించే** signal. Users కి తెలియకముందే machines పెంచొచ్చు.

ML కి GPU వాడకం, GPU memory చాలా ముఖ్యం. GPU memory 95% ఉంటే, కొంచెం load పెరిగినా "CUDA out of memory" errors రావొచ్చు. Training లో GPU 40% మాత్రమే వాడుతుంటే ఖరీదైన machine waste అవుతున్నట్టు.

| Signal | ప్రశ్న | Model serving లో ఉదాహరణ |
|---|---|---|
| **Latency** | ఎంతసేపు పడుతోంది? | p99 prediction time |
| **Traffic** | ఎంత demand ఉంది? | Second కి ఎన్ని predictions, ఒక్కో model version కి |
| **Errors** | ఎన్ని fail అవుతున్నాయి? | 5xx rate, తప్పు లేదా ఖాళీ predictions |
| **Saturation** | ఎంత నిండింది? | GPU memory, queue లో ఎన్ని requests |

200 metrics అవసరం లేదు. ఈ నాలుగూ బాగా కొలిచి, స్పష్టంగా చూపించి, సరైన alerts పెడితే చాలు. నాలుగూ బాగుంటే service దాదాపు ఖచ్చితంగా బాగున్నట్టే. ఒకటి తేడాగా ఉంటే, ఎక్కడ మొదలుపెట్టాలో తెలుస్తుంది.

---

## 4. Prometheus ఎలా పనిచేస్తుంది? {#4-prometheus-architecture}

> **ఒక్క మాటలో:** Prometheus ప్రతి కొన్ని seconds కి మీ services దగ్గరికి వెళ్లి, `/metrics` page లో numbers చదివి దాచుకుంటుంది. తర్వాత మీరు ఎప్పుడైనా ప్రశ్నలు అడగొచ్చు.

Kubernetes ప్రపంచంలో metrics కి అందరూ వాడేది **Prometheus**. మీరు వెళ్లే ప్రతి చోటా దాదాపు ఇదే ఉంటుంది. ఇందులో మూడు ఉన్నాయి: metrics సేకరించేది, దాచేది, వాటిని అడగడానికి ఒక language.

**Pull model:** మీ apps Prometheus కి పంపవు. **Prometheus ఏ వచ్చి తీసుకెళ్తుంది.** Current meter reading తీసుకునేవాళ్లు ఇంటింటికీ వచ్చినట్టు. ప్రతి app ఒక `/metrics` page పెడుతుంది. Prometheus కొద్దిసేపటికి ఒకసారి వెళ్లి అక్కడున్న numbers తెచ్చుకుంటుంది. దీన్ని **scrape** అంటారు.

దీనివల్ల లాభం: scrape fail అయితే ఆ app పాడైందేమో అని వెంటనే తెలుస్తుంది. ఏం, ఎంత తరచుగా తీసుకోవాలో ఒకేచోట control చేయొచ్చు. మీరే browser లో `/metrics` తెరిచి చూడొచ్చు. ఇబ్బంది: కొన్ని seconds లో అయిపోయే jobs ని ఇది మిస్ అవ్వొచ్చు. వాటికి Pushgateway అనేది ఉంది.

**ఎక్కడెక్కడికి వెళ్లాలి?** మీరు list రాయొచ్చు. కానీ Kubernetes లో తనే కనిపెట్టగలదు. కొత్త Pod వస్తే తనే చూసి metrics తీసుకోవడం మొదలుపెడుతుంది.

**Data ఎలా ఉంటుంది?** ప్రతి metric కి ఒక పేరు (`http_requests_total`), కొన్ని labels (`{method="POST", handler="/predict", status="200"}`). పేరు + ఆ labels కలిపి ఒక **time series**. ప్రతి scrape కి ఒక కొత్త value చేరుతుంది.

**నాలుగు రకాల metrics:**

- **Counter**: పెరుగుతూనే ఉంటుంది. Car లో మొత్తం తిరిగిన kilometers లాగా. ఉదా. మొత్తం requests. (App restart అయితే మళ్లీ 0 నుంచి.)
- **Gauge**: పెరుగుతుంది, తగ్గుతుంది. Petrol meter లాగా. ఉదా. ఇప్పటి memory.
- **Histogram**: values ని గుంపులుగా (buckets) లెక్కపెడుతుంది. ఉదా. latency: 100ms లోపు ఎన్ని, 500ms లోపు ఎన్ని.
- **Summary**: histogram లాంటిదే, కానీ percentiles ని app లోనే లెక్కేస్తుంది.

Latency కి **Histogram** వాడండి. అప్పుడు `histogram_quantile` తో p99 లాంటివి Prometheus లోనే లెక్కేయొచ్చు, చాలా Pods ని కలిపి కూడా.

**PromQL** అంటే Prometheus ని ప్రశ్నలు అడిగే language:

```promql
# Rate of HTTP requests per second over 5-minute window
rate(http_requests_total[5m])

# P99 latency from histogram data (sum the buckets across Pods, keeping the "le" bucket label)
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))

# Error rate as a ratio
sum(rate(http_requests_total{status=~"5.."}[5m])) /
sum(rate(http_requests_total[5m]))

# ML model inference p95 latency, one line per model version
histogram_quantile(0.95,
  sum by (le, model_version) (
    rate(model_inference_duration_seconds_bucket{namespace="production"}[5m])
  )
)
```

ఎలా చదవాలి? `rate(x[5m])` అంటే పెరుగుతూ ఉండే counter ని "చివరి 5 నిమిషాల్లో సగటున second కి ఎంత" గా మారుస్తుంది. `sum by (label)` చాలా series ని కలుపుతుంది, మీరు చెప్పిన label మాత్రం విడిగా ఉంచుతుంది. `{status=~"5.."}` అంటే 5 తో మొదలయ్యే ఏ status అయినా (500, 503...). Histogram లని కలిపేటప్పుడు `le` label ని తప్పకుండా ఉంచండి. అది లేకపోతే `histogram_quantile` పనిచేయదు.

**Alertmanager**: Alert **ఎప్పుడు** రావాలో Prometheus చెప్తుంది. వచ్చాక **ఏం చేయాలో** Alertmanager చూసుకుంటుంది. ఒకే alert చాలాసార్లు వస్తే ఒకటిగా చేస్తుంది, సంబంధం ఉన్నవాటిని కలుపుతుంది, కొన్నిటిని కాసేపు ఆపుతుంది (silence), సరైన చోటికి పంపుతుంది (PagerDuty, Slack, email, OpsGenie).

**Kubernetes లో install చేయడం:** **Prometheus Operator** వాడతారు. `ServiceMonitor`, `PodMonitor` అనే objects తో "ఈ services నుంచి metrics తీసుకో" అని YAML లో చెప్పొచ్చు. **kube-prometheus-stack** అనే Helm chart ఒక్కటి install చేస్తే Prometheus, Alertmanager, Grafana, రెడీమేడ్ dashboards, alerts అన్నీ ఒకేసారి వచ్చేస్తాయి.

---

## 5. Code లో Metrics పెట్టడం (Instrumentation) {#5-metrics-instrumentation}

> **ఒక్క మాటలో:** Instrument చేయడం అంటే మీ code లో లెక్కపెట్టే, టైమ్ కొలిచే కొన్ని lines కలపడం. అప్పుడే Prometheus కి చదవడానికి ఏదో ఉంటుంది.

Prometheus తీసుకెళ్లాలంటే ముందు మీ app లో metrics ఉండాలి. Code లో వాటిని పెట్టడాన్నే **instrumentation** అంటారు.

ముఖ్యమైన rule: **కొలవడానికి సులువైనది కాదు, users కి ముఖ్యమైనది కొలవండి.** CPU కొలవడం సులువు, కానీ users కి predictions బాగా వస్తున్నాయో లేదో అది చెప్పదు. Latency, జవాబుల quality చెప్తాయి. ముందు అవి, తర్వాత కారణాలు వెతకడానికి మిగతావి.

**Python లో prometheus-client తో:**

```python
from prometheus_client import Counter, Histogram, Gauge, start_http_server
import time

# Counter: only goes up, tracks total occurrences
INFERENCE_REQUESTS = Counter(
    'model_inference_requests_total',
    'Total number of inference requests',
    ['model_version', 'status']  # Labels
)

# Histogram: records distribution of values (latency, sizes)
INFERENCE_LATENCY = Histogram(
    'model_inference_duration_seconds',
    'Time spent running model inference',
    ['model_version'],
    buckets=[0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]
)

# Gauge: can go up and down (current value)
ACTIVE_REQUESTS = Gauge(
    'model_server_active_requests',
    'Number of requests currently being processed'
)

MODEL_CONFIDENCE = Histogram(
    'model_prediction_confidence',
    'Distribution of prediction confidence scores',
    ['model_version'],
    buckets=[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99, 1.0]
)

def run_inference(request, model_version):
    ACTIVE_REQUESTS.inc()
    start_time = time.perf_counter()   # a clock designed for measuring durations

    try:
        result = model.predict(request.features)

        duration = time.perf_counter() - start_time
        INFERENCE_LATENCY.labels(model_version=model_version).observe(duration)
        INFERENCE_REQUESTS.labels(model_version=model_version, status='success').inc()
        MODEL_CONFIDENCE.labels(model_version=model_version).observe(result.confidence)

        return result
    except Exception as e:
        INFERENCE_REQUESTS.labels(model_version=model_version, status='error').inc()
        raise
    finally:
        ACTIVE_REQUESTS.dec()

# Expose metrics on /metrics endpoint
start_http_server(8000)
```

`http://localhost:8000/metrics` తెరిస్తే, Prometheus తీసుకెళ్లే text ఇలా కనిపిస్తుంది:

```text
model_inference_requests_total{model_version="v2.1",status="success"} 1532.0
model_inference_duration_seconds_bucket{le="0.1",model_version="v2.1"} 1410.0
model_server_active_requests 3.0
```

Web frameworks కి రెడీమేడ్ libraries ఉన్నాయి. FastAPI (Week 2) కి `prometheus-fastapi-instrumentator` తో రెండు lines లోనే ప్రతి endpoint కి requests సంఖ్య, latency వచ్చేస్తాయి.

**Labels తో జాగ్రత్త!** ప్రతి కొత్త label value కి ఒక కొత్త time series తయారవుతుంది. `user_id` ని label గా పెట్టి, 1 కోటి users ఉంటే, 1 కోటి time series. Prometheus crash అయిపోవచ్చు. దీన్ని **cardinality explosion** అంటారు.

- మంచి labels: `model_version`, `status` (success/error/timeout), `endpoint` (/predict, /health). కొన్ని values మాత్రమే.
- చెడ్డ labels: user IDs, request IDs, input text. లెక్కలేనన్ని values.

**Resources కి USE method:** CPU, memory, GPU, network, disk, ఒక్కోదానికి మూడు కొలవండి: **U**tilization (ఎంత వాడుతున్నాం), **S**aturation (ఎంత పని line లో ఆగి ఉంది), **E**rrors.

**Services కి RED method:** **R**ate (second కి requests), **E**rrors (second కి fail అయినవి), **D**uration (ఎంతసేపు). Golden signals లో మూడు ఇవే.

**ML కి ప్రత్యేకంగా ఇవి కూడా కొలవండి:** Features తెచ్చుకునే టైమ్, errors. Model load అవ్వడానికి టైమ్. తప్పుగా వచ్చిన inputs. Predictions ఎలా పంచి ఉన్నాయి (సగటు confidence లాంటివి). Data drift (ఇప్పటి data, training data కి ఎంత దూరంగా ఉంది). Business కి ముఖ్యమైనవి (recommendations ఎంతమంది click చేశారు, ఎంతమంది కొన్నారు).

---

## 6. Grafana Dashboards {#6-grafana-dashboards}

> **ఒక్క మాటలో:** Grafana ఆ numbers ని బొమ్మలుగా మారుస్తుంది. మంచి dashboard పది seconds లో "సమస్య ఉందా?" కి జవాబు చెప్తుంది.

**Grafana** metrics ని చూడటానికి బాగుండే graphs గా మారుస్తుంది. మంచి dashboard ఉంటే సమస్య seconds లో కనిపిస్తుంది. బాగోలేని dashboard ని ఎవరూ తెరవరు.

**Data sources:** Grafana సొంతంగా data దాచదు. Prometheus, Loki, Elasticsearch, CloudWatch, InfluxDB లాంటి చోట్ల నుంచి తెచ్చుకుంటుంది. ఒకే Grafana లో metrics (Prometheus), logs (Loki), traces (Tempo) పెడితే, ఒకదాని నుంచి ఇంకోదానికి సులువుగా వెళ్లొచ్చు.

**Panels** అంటే dashboard లో ఒక్కో box:

- **Time series**: టైమ్ తో పాటు ఎలా మారుతోందో చూపించే line graph. Request rate, latency, errors కి. Units తప్పకుండా రాయండి (seconds, requests/second), ఏ line ఏంటో చెప్పండి, SLO limit దగ్గర ఒక red line పెట్టండి.
- **Stat**: ఒక్క పెద్ద number. ఇప్పటి error rate, p99 latency. Dashboard పైభాగంలో బాగుంటుంది.
- **Gauge**: speedometer లాగా. CPU %, disk %, GPU memory %.
- **Table**: list. అన్నిటికంటే slow గా ఉన్న 10 endpoints లాంటివి.
- **Heatmap**: values ఎలా పంచి ఉన్నాయో, టైమ్ తో ఎలా మారుతున్నాయో రంగుల్లో. Latency, confidence కి.

**మంచి dashboard ఎలా ఉండాలి?**

**రాత్రి 3 గంటల test:** Alert వచ్చి నిద్రలేచి dashboard తెరిచినవాళ్లకి 10 seconds లో "సమస్య ఉందా, ఎంత పెద్దది?", 60 seconds లో "ఎక్కడ?" అనేది తెలియాలి. ముఖ్యమైనవి పైన పెట్టండి. రంగులు ఎప్పుడూ ఒకేలా: red చెడు, green మంచి, yellow జాగ్రత్త. పది గజిబిజి dashboards కంటే ఒక మంచి dashboard మేలు.

**Variables వాడండి:** `model_version`, `namespace` ఎంచుకోవడానికి పైన ఒక dropdown పెడితే, అన్ని panels దాన్ని బట్టి మారతాయి. Staging, production కి వేరే dashboards అవసరం లేదు.

```promql
# Panel query using template variables
histogram_quantile(0.99,
  sum by (le) (rate(model_inference_duration_seconds_bucket{
    namespace="$namespace",
    model_version="$model_version"
  }[5m]))
)
```

**Deployments ని గుర్తు పెట్టండి:** Deploy చేసిన ప్రతిసారీ graph మీద ఒక నిలువు గీత (annotation) పెట్టండి. "2:00 కి deploy చేశాం, 2:03 కి latency పెరిగింది" అనేది చూడగానే అర్థమవుతుంది.

**Grafana లో alerts:** Graph చూస్తూ అక్కడే alert కూడా పెట్టొచ్చు. ఇదే rule ఇంతకుముందు ఉంటే ఎప్పుడెప్పుడు alert వచ్చేదో కూడా చూడొచ్చు.

---

## 7. అన్ని Logs ఒకేచోటికి (Centralized Logging) {#7-centralized-logging}

> **ఒక్క మాటలో:** అన్ని containers logs ని వెతకగలిగే ఒకేచోట చేర్చండి. అప్పుడు machines ఒక్కోటీ తిరగక్కర్లేదు.

Kubernetes లో పదుల nodes మీద వందల containers logs రాస్తుంటాయి. ఒక request కి ఏమైందో తెలుసుకోవాలంటే, ఒక్కో node కి వెళ్లి, ఒక్కో Pod కి `kubectl logs` కొట్టి చూడాలా? మామూలు రోజుల్లోనే విసుగు, incident మధ్యలో అయితే అసాధ్యం.

అందుకే అన్ని logs ని **ఒకేచోటికి** పంపుతాం. అక్కడ service, level, error రకం, request ID, దేనితో అయినా వెతకొచ్చు.

ఇందులో మూడు మెట్లు ఉన్నాయి:

**1. సేకరించడం:** App logs ని file లో కాకుండా **stdout** కి రాస్తుంది (మామూలు `print` లాగా). Kubernetes లో ఇదే మంచి పద్ధతి. Container runtime వాటిని node మీద files లో రాస్తుంది. ప్రతి node లో ఒక చిన్న agent (DaemonSet) ఉండి ఆ files ని చదువుతుంది. కావాలంటే app నేరుగా బయటి log store కి కూడా పంపొచ్చు.

**2. పంపడం:** ఎక్కువగా వాడేవి **Fluent Bit** (తేలికైనది, ప్రతి node లో పెట్టడానికి), **Fluentd** (ఎక్కువ features). **Vector** కూడా ఇప్పుడు బాగా పెరుగుతోంది. ఇవి పంపడమే కాదు: network పోతే కాసేపు దాచుకుంటాయి, text ని fields గా విడదీస్తాయి, ఏ Pod, ఏ namespace, ఏ node నుంచి వచ్చిందో కలుపుతాయి, కొన్నిటిని వేరే చోటికి పంపుతాయి (ఉదా. audit logs).

**3. దాచడం, వెతకడం:** రెండు ముఖ్యమైన ఎంపికలు:

- **Elasticsearch**: logs లో ప్రతి పదాన్నీ index చేస్తుంది. వెతకడం fast, కానీ ఖర్చు ఎక్కువ. చూడటానికి Kibana. ELK (Elasticsearch, Logstash, Kibana), EFK (Elasticsearch, Fluent Bit, Kibana) అని వినే ఉంటారు.
- **Loki** (Grafana వాళ్లది): logs లోపల పదాలని index చేయదు. Labels (Pod, namespace, service) మాత్రమే. Logs ని S3, GCS లాంటి చవకైన storage లో పెడుతుంది. చాలా చవక, కానీ లోపల పదాలు వెతకడం కొంచెం slow. Service, time తో ముందు తగ్గించుకుంటే చాలాసార్లు సరిపోతుంది.

Library తో పోలిస్తే, Elasticsearch ప్రతి book లో ప్రతి పదానికీ index పెట్టినట్టు. Loki shelf మీద label మాత్రమే పెట్టినట్టు: సరైన shelf కి వెళ్లి, అక్కడ వెతుక్కోవాలి.

Loki, Grafana లోనే కలిసిపోతుంది. Metrics alert నుంచి అదే సమయానికి ఉన్న logs కి నేరుగా వెళ్లొచ్చు.

**Structured logs తప్పనిసరి:** Logs JSON గా ఉంటే వెతకడం చాలా సులువు. Loki language (LogQL) లో: `{service="model-server"} | json | level="ERROR"`. అంటే model-server logs తీసుకో, ఒక్కో line ని JSON గా చదువు, errors మాత్రమే చూపించు.

Python లో `structlog` తో structured logs ఇలా:

```python
import structlog

structlog.configure(processors=[
    structlog.processors.add_log_level,
    structlog.processors.TimeStamper(fmt="iso"),
    structlog.processors.JSONRenderer(),
])
log = structlog.get_logger(service="model-server")

log.error("inference_failed", request_id="req-9f7c3e2a", model_version="v2.1", error="CUDA out of memory")
# {"service": "model-server", "request_id": "req-9f7c3e2a", "model_version": "v2.1",
#  "error": "CUDA out of memory", "event": "inference_failed", "level": "error", "timestamp": "..."}
```

మామూలు text logs తో పోలిస్తే, వెతికే speed లోనూ, సరైనవే దొరకడంలోనూ చాలా తేడా కనిపిస్తుంది.

---

## 8. Logs ని బాగా వాడుకోవడం (Log Aggregation) {#8-log-aggregation-concepts}

> **ఒక్క మాటలో:** ప్రతి request కి ఒక ID ఇచ్చి, ప్రతి log line లో రాయండి. అప్పుడు ఒక్క search తో కథ మొత్తం కనిపిస్తుంది.

ఒకేచోటికి తెచ్చామంటే సగం పని అయినట్టు. వాటిని శుభ్రం చేసి, వివరాలు కలిపి, ఒకదానితో ఒకటి కలిపితేనే అసలు ఉపయోగం.

**Text ని fields గా విడదీయడం:** ఇలాంటి line చూడండి: `2024-01-15 14:23:41 ERROR model_server request_id=abc123 user_id=usr-456 latency_ms=1203 error="CUDA OOM"`. ముఖ్యమైనవన్నీ ఉన్నాయి, కానీ text లో కలిసిపోయాయి. Log shipper దీన్ని `request_id: "abc123"`, `user_id: "usr-456"`, `latency_ms: 1203`, `error: "CUDA OOM"` అని విడదీస్తుంది. అప్పుడు దేనితో అయినా వెతకొచ్చు.

దీనికి Grok (Logstash), VRL (Vector), Fluent Bit parsers ఉన్నాయి. కానీ అన్నిటికంటే మంచిది, app నుంచే JSON గా రావడం. అప్పుడు ఈ కష్టమే లేదు.

**వివరాలు కలపడం:** ఈ log ఏ Pod, ఏ namespace, ఏ node నుంచి వచ్చిందో Fluent Bit తనే కలుపుతుంది. App కి అది తెలియాల్సిన పని లేదు.

**ఒకే request కి సంబంధించినవన్నీ కలపడం:** అన్నిటికంటే పనికొచ్చేది ఇదే. API gateway కి request రాగానే దానికి ఒక **request ID** ఇస్తుంది. Courier కి tracking number లాగా. ఆ request వెళ్లిన ప్రతి service, తన logs లో ఆ ID రాస్తుంది. తర్వాత ఆ ఒక్క ID వెతికితే, అన్ని services లో ఏం జరిగిందో వరుసగా కనిపిస్తుంది.

కానీ **ప్రతి** service ఆ ID ని ముందుకు పంపాలి, log లో రాయాలి. ఒక్కటి మర్చిపోయినా అక్కడ తెగిపోతుంది. OpenTelemetry (section 10) దీన్ని automatic గా చేస్తుంది.

> **Passwords, personal data ని ఎప్పుడూ log చేయకండి.** API keys, tokens, పూర్తి పేర్లు, emails, users రాసిన prompts logs లో ఉండకూడదు. Logs ని చాలామంది చదువుతారు, చాలా కాలం ఉంటాయి. Log చేసే ముందు దాచేయండి (mask) లేదా hash చేయండి.

**అన్నీ దాచక్కర్లేదు (sampling):** Traffic ఎక్కువైతే ప్రతి request వివరంగా రాయడం చాలా ఖర్చు. కొన్నిటినే దాచొచ్చు:

- **Random**: 100 లో 1 దాచు.
- **Head-based**: request రాగానే నిర్ణయించు, దాచాలనుకుంటే దానికి సంబంధించినవన్నీ దాచు.
- **Tail-based**: request అయ్యాక నిర్ణయించు. Slow అయిందా, error వచ్చిందా, ముఖ్యమైనదా? అయితే దాచు.

ML లో ఇలా చేయండి: errors **అన్నీ**, slow requests **అన్నీ** దాచండి, మామూలువి కొన్ని మాత్రమే. Test చేస్తున్న కొత్త model version కి వచ్చినవి అన్నీ దాచండి.

---

## 9. Distributed Tracing Basics {#9-distributed-tracing-basics}

> **ఒక్క మాటలో:** Trace అంటే courier tracking page లాంటిది. Request ఎక్కడెక్కడ ఆగిందో, ఎంతసేపు ఆగిందో చూపిస్తుంది.

ఒక request API gateway, model router, feature store, model server దాటి వెళ్లి slow అయింది. ఎక్కడ slow అయింది? ఒక program లోపల అయితే stack trace చూస్తే చాలు. చాలా services మధ్య అయితే **distributed tracing** కావాలి.

Trace అంటే spans తో చేసిన ఒక tree. ఒక్కో span ఒక పని. ప్రతి span లో ఇవి ఉంటాయి:

- Trace ID (ఈ trace లో అందరికీ ఒకటే)
- Span ID (దీనికి మాత్రమే)
- Parent span ID (దీన్ని ఎవరు మొదలుపెట్టారు, మొదటి దానికి ఉండదు)
- ఏ పని
- ఎప్పుడు మొదలైంది, ఎంతసేపు
- బాగా అయిందా, error ఆ
- ఇంకొన్ని వివరాలు (attributes)
- మధ్యలో జరిగిన సంఘటనలు (events), time తో

```
Trace: req-9f7c3e2a (total: 847ms)
├── API Gateway handler (12ms)
│   ├── Authentication check (3ms)
│   └── Route to model router (2ms)
├── Model Router (823ms)
│   ├── Feature retrieval (621ms)  ← This is why it's slow
│   │   ├── Cache lookup (3ms) [MISS]
│   │   └── Feature store query (617ms)
│   └── Model inference (198ms)
│       ├── Input preprocessing (12ms)
│       ├── Forward pass (178ms)
│       └── Output postprocessing (8ms)
└── Response serialization (12ms)
```

చూడగానే తెలిసిపోయింది: 847ms లో 621ms features తెచ్చుకోవడానికే పోయింది. Cache లో దొరకలేదు (MISS), feature store జవాబు ఇవ్వడానికి 617ms పట్టింది. Trace లేకపోతే "slow గా ఉంది" అని మాత్రమే తెలిసేది, ఎక్కడ వెతకాలో తెలిసేది కాదు.

**Context propagation:** Services వేరు వేరు కదా, అన్నీ ఒకే trace లోకి ఎలా వస్తాయి? Service A, Service B ని పిలిచేటప్పుడు request headers లో trace ID, తన span ID పెడుతుంది. Relay race లో baton ఇచ్చినట్టు. B దాన్ని తీసుకుని తన span చేసి, C కి కూడా పంపుతుంది.

దీనికి standard **W3C Trace Context** (`traceparent`, `tracestate` headers). B3 (Zipkin ది) పాతది, ఇంకా అక్కడక్కడా కనిపిస్తుంది. OpenTelemetry రెండిటినీ support చేస్తుంది.

**Traces ఎక్కడ దాస్తారు?** **Jaeger** (బాగా వాడే open source), **Zipkin** (పాతది, సింపుల్), **Tempo** (Grafana ది, చవకైన storage, metrics, logs నుంచి నేరుగా వెళ్లొచ్చు). Cloud లో AWS X-Ray, Google Cloud Trace, Datadog APM.

ఇలా వెతకొచ్చు: ఏ service, 2 seconds కంటే slow, errors ఉన్నవి, `model_version=v2.1` ఉన్నవి. Metrics తో చేయలేనిది ఇదే.

**Sampling:** ప్రతి trace దాచడం చాలా ఖర్చు. **Head-based** అయితే మొదట్లోనే నిర్ణయిస్తుంది: సింపుల్, కానీ slow, fail అయినవి మిస్ అవ్వొచ్చు. **Tail-based** అయితే request పూర్తయ్యాక నిర్ణయిస్తుంది: setup కష్టం, కానీ slow, fail అయినవి తప్పకుండా దొరుకుతాయి.

---

## 10. OpenTelemetry Fundamentals {#10-opentelemetry-fundamentals}

> **ఒక్క మాటలో:** OpenTelemetry అంటే ఎక్కడైనా పట్టే plug. Code లో ఒక్కసారి పెట్టండి, data ని ఏ tool కైనా పంపండి.

ఇంతకుముందు ఒక్కో కంపెనీకి ఒక్కో library. Datadog library తో code రాసి, తర్వాత Jaeger కి మారాలంటే మొత్తం మళ్లీ రాయాలి. ఒక్కో phone కి ఒక్కో charger ఉన్న రోజులు గుర్తున్నాయా? అలా అన్నమాట.

**OpenTelemetry (OTel)** అంటే USB-C లాంటిది: అందరికీ ఒకే standard. Metrics, logs, traces మూడిటినీ ఒకే పద్ధతిలో తయారుచేసి, ఏ tool కి అయినా పంపొచ్చు. ఇది CNCF project, ఇప్పుడు అన్ని పెద్ద కంపెనీలు support చేస్తాయి.

ఇందులో ఉండేవి:

**Specification:** Span ఎలా ఉండాలి, metric ఎలా ఉండాలి, ఏ పేర్లు వాడాలి అనే rules. అందరూ ఒకే పేర్లు వాడటం ముఖ్యం (**semantic conventions**): HTTP కి `http.request.method`, `url.full`, `http.response.status_code`, database కి `db.system.name`, `db.operation.name`. పాత code లో `http.method` లాంటి పాత పేర్లు కనిపించొచ్చు.

**SDKs:** Python, Java, Go, JavaScript, .NET లాంటి languages కి libraries. Spans చేయడం, ID ని ముందుకు పంపడం, sampling, export అన్నీ చూసుకుంటాయి.

**Auto-instrumentation:** చాలా బాగుండే feature ఇది. మీ code **ఏమీ మార్చకుండానే** Flask, FastAPI, requests, SQLAlchemy, Redis లాంటివాటికి spans వచ్చేస్తాయి. Python లో `opentelemetry-distro` install చేసి, `opentelemetry-instrument` తో run చేస్తే చాలు:

```bash
pip install opentelemetry-distro opentelemetry-exporter-otlp
opentelemetry-bootstrap -a install          # installs instrumentation for the libraries you use

OTEL_SERVICE_NAME=model-server \
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4317 \
opentelemetry-instrument uvicorn main:app --host 0.0.0.0 --port 8080
```

మీ సొంత పనులకి (model forward pass లాంటివి) spans కావాలంటే చేత్తో పెట్టాలి:

```python
# Manual instrumentation example
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.resources import Resource

# Initialize the tracer (service.name is how this service is labeled in the tracing UI)
provider = TracerProvider(resource=Resource.create({"service.name": "model-server"}))
provider.add_span_processor(
    BatchSpanProcessor(OTLPSpanExporter(endpoint="http://otel-collector:4317"))
)
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("model-server")

def run_inference(features, model_version):
    with tracer.start_as_current_span("model_inference") as span:
        span.set_attribute("model.version", model_version)
        span.set_attribute("input.feature_count", len(features))

        with tracer.start_as_current_span("feature_validation"):
            validated = validate_features(features)

        with tracer.start_as_current_span("forward_pass") as fp_span:
            result = model.predict(validated)
            fp_span.set_attribute("prediction.confidence", result.confidence)

        span.set_attribute("prediction.label", result.label)
        return result
```

రెండిటిలో ఒకదానినే SDK setup కి వాడండి. `opentelemetry-instrument` తో run చేస్తుంటే, అదే provider setup చేస్తుంది కాబట్టి మీ code లో `trace.get_tracer(...)` నుంచి రాస్తే చాలు.

**OpenTelemetry Collector:** మీ apps కి, storage tools కి మధ్య ఉండే post office. Apps అన్నీ దీనికే పంపుతాయి. ఇది Jaeger, Prometheus, Loki ఎక్కడికి కావాలంటే అక్కడికి పంపుతుంది. Tool మార్చాలంటే Collector settings మారిస్తే చాలు, app code ముట్టుకోనక్కర్లేదు.

ఇందులో మూడు భాగాలు: **receivers** (తీసుకునేవి: OTLP, Prometheus, Jaeger, Zipkin), **processors** (మార్చేవి: వివరాలు కలపడం, sampling, batch చేయడం), **exporters** (పంపేవి: Jaeger, Prometheus, Tempo, Loki, Datadog, Grafana Cloud).

**ML కి:** User request నుంచి model జవాబు దాకా మొత్తం దారి ఒకే trace లో కనిపిస్తుంది. AI కి కూడా ఇప్పుడు standard పేర్లు వస్తున్నాయి: **GenAI semantic conventions** (`gen_ai.request.model`, `gen_ai.usage.input_tokens` లాంటివి). LLM calls ని ఎలా trace చేయాలో Week 10 లో చూస్తాం.

---

## 11. Alerts & Incident Response {#11-alerting--incident-response}

> **ఒక్క మాటలో:** Users కి ఇబ్బంది ఉండి, **ఆ మనిషి** ఏదైనా చేయగలిగితేనే నిద్ర లేపండి. Incident లో ముందు నష్టం ఆపండి, తర్వాత కారణం వెతకండి.

మంచి alerts నిజంగా అవసరమైనప్పుడే నిద్రలేపుతాయి. చెడ్డ alerts ఊరికే మోగుతూనే ఉంటాయి. కొన్నాళ్లకి ఎవరూ పట్టించుకోరు (**alert fatigue**), నిజమైన సమస్య వచ్చిన రోజు కూడా.

**మంచి alert కి rules:**

**ఏదైనా చేయగలిగితేనే alert.** మీరు చేయడానికి ఏమీ లేకపోతే అది alert కాదు, dashboard లో ఉంటే చాలు. Autoscaling ఉన్న చోట "CPU 70% దాటింది" అనేది alert కాదు, system తనే చూసుకుంటుంది. "Model server Pods అన్నీ crash అవుతున్నాయి" అనేది alert.

**లక్షణాలకి alert పెట్టండి, కారణాలకి కాదు.** Users కి కనిపించేది: errors పెరిగాయి. అదే లక్షణం (symptom). CPU పెరగడం, memory తగ్గడం కారణాలు కావొచ్చు, users కి అసలు తేడా తెలియకపోవచ్చు కూడా. కారణాలకి పెడితే ఒకే సమస్యకి పది alerts మోగుతాయి.

**ఊహించి కాదు, data చూసి limit పెట్టండి.** మామూలుగానే మీ errors 0.8% ఉంటే, 1% దగ్గర alert పెడితే ఊరికే మోగుతుంది. పాత data చూసి, మామూలు స్థాయికి బయట పెట్టండి.

**ఎంత అర్జెంట్?**

- **Critical / P1**: Users కి ఇబ్బంది, ఏ టైమ్ లో అయినా వెంటనే లేవాలి. Serving పూర్తిగా ఆగిపోయింది, error rate SLO దాటింది. ఇవి అరుదుగా ఉండాలి.
- **High / P2**: ముఖ్యమైనదే, కొన్ని గంటల్లో చూడాలి. Errors మెల్లగా పెరుగుతున్నాయి, ఒక copy పాడైంది. Office hours లో చూడొచ్చు.
- **Warning / P3**: ముందు ముందు సమస్య కావొచ్చు, ఒకటి రెండు రోజుల్లో చూడాలి. Disk నిండుతోంది, memory రోజురోజుకీ పెరుగుతోంది.

**Prometheus లో alert rules:**

```yaml
groups:
- name: model-server-alerts
  rules:
  - alert: ModelServerHighErrorRate
    expr: |
      (
        sum(rate(model_inference_requests_total{status="error"}[5m]))
        /
        sum(rate(model_inference_requests_total[5m]))
      ) > 0.01
    for: 5m  # Must be true for 5 minutes before firing (prevents flapping)
    labels:
      severity: critical
      team: ml-platform
    annotations:
      summary: "Model server error rate above 1%"
      description: "Error rate is {{ $value | humanizePercentage }} over the last 5 minutes"
      runbook_url: "https://wiki.company.com/runbooks/model-server-high-errors"

  - alert: ModelInferenceP99LatencyHigh
    expr: |
      histogram_quantile(0.99,
        sum by (le) (rate(model_inference_duration_seconds_bucket[5m]))
      ) > 2.0
    for: 10m
    labels:
      severity: high
    annotations:
      summary: "Model inference P99 latency above 2 seconds"
```

ఇక్కడ `for` చాలా ముఖ్యం. ఒక్క క్షణం పెరిగి తగ్గితే alert రాదు. చెప్పినంతసేపు ఆగకుండా అలాగే ఉంటేనే వస్తుంది. ఊరికే వచ్చే alerts చాలా తగ్గుతాయి.

**Runbook** అంటే "ఈ alert వస్తే ఏం చేయాలి" అని రాసిపెట్టిన guide. Fire safety board లాగా. ఇందులో ఉండాల్సినవి: alert అర్థం ఏంటి, users కి ఏం అవుతుంది, ముందు ఏం చూడాలి, మామూలుగా ఉండే కారణాలు, వాటికి పరిష్కారాలు, మీ వల్ల కాకపోతే ఎవరికి చెప్పాలి, dashboards links. Alert లోనే ఈ link పెట్టండి. రాత్రి 3 గంటలకి ఎవరూ వెతుక్కోకూడదు.

**Critical alert వస్తే ఏం చేయాలి?**

1. **Detection**: Alert వచ్చింది, on-call లో ఉన్నవాళ్లకి page వెళ్లింది.
2. **Triage**: Users కి ఏం అవుతోంది? ఎంతమందికి? ఎంత అర్జెంట్?
3. **Communication**: పెద్దదైతే ఒక channel తెరవండి, status page update చేయండి. "చూస్తున్నాం" అని చెప్పడం, ఏమీ చెప్పకపోవడం కంటే మంచిది.
4. **Investigation**: Dashboard → metrics → logs → traces. Data ఎటు చూపిస్తే అటు వెళ్లండి.
5. **Mitigation**: ముందు service ని నిలబెట్టండి, పూర్తి పరిష్కారం తర్వాత. Deploy వల్ల అయితే rollback, load వల్ల అయితే machines పెంచండి, feature వల్ల అయితే ఆపేయండి. మంటలు అంటుకుంటే ముందు ఆర్పుతాం, కారణం తర్వాత వెతుకుతాం కదా.
6. **Resolution**: నిజంగా బాగైందా చూసుకోండి, status page update చేయండి.
7. **Post-mortem**: 48 గంటల్లోపు రాయండి. ఏం జరిగింది? ఏది బాగా చేశాం? ఏది చేయలేదు? మళ్లీ జరగకుండా ఏం చేయాలి? **ఎవరినీ నిందించకుండా (blameless)** రాయండి. తప్పు మనిషిది అని కాదు, system ఆ తప్పుని ఎందుకు ఆపలేదు అని చూడండి.

---

## 12. Kubernetes లో Monitoring {#12-monitoring-kubernetes-workloads}

> **ఒక్క మాటలో:** రెండు layers చూడండి: cluster (nodes, Pods, restarts), దాని మీద నడిచే apps.

ఇక్కడ రెండు layers చూడాలి: **Kubernetes** (nodes, Pods, deployments), దాని మీద నడుస్తున్న **మీ apps**. ఒకటి ఇంకోదాని మీద ప్రభావం చూపిస్తుంది.

**Nodes:** CPU, memory, disk, network. ప్రతి node లో **Node Exporter** అనే చిన్న program ఉండి ఇవి ఇస్తుంది: `node_cpu_seconds_total`, `node_memory_MemAvailable_bytes`, `node_disk_io_time_seconds_total`. Node memory నిండుతోందని alert ఉంటే, Pods చచ్చిపోకముందే తెలుస్తుంది.

**Control plane:** API server ఎంత fast గా జవాబు ఇస్తోంది, errors ఉన్నాయా, etcd slow అయిందా, పెద్దదైందా, scheduler Pods ని తొందరగా పెడుతోందా.

**Pods:** ఎన్నిసార్లు restart అయ్యాయి (ఎక్కువైతే crash loop), ఎన్ని Pending లో ఇరుక్కున్నాయి (resources సరిపోవట్లేదేమో), deployment పూర్తయిందా, nodes రెడీగా ఉన్నాయా.

ఇవి ఇచ్చేది **kube-state-metrics**. Kubernetes API ని అడిగి, objects పరిస్థితి ని metrics గా మారుస్తుంది: `kube_deployment_status_replicas_available`, `kube_pod_container_status_restarts_total`, `kube_pod_status_phase`, `kube_node_status_condition`. గమనించండి: ఇది ఎంత CPU వాడారో చెప్పదు (అది Node Exporter, cAdvisor పని). "5 Pods కావాలి, 3 ఏ ఉన్నాయి" లాంటివి చెప్తుంది.

```promql
# A deployment has fewer available replicas than desired
kube_deployment_status_replicas_available < kube_deployment_spec_replicas

# Excessive pod restarts (a crash loop)
increase(kube_pod_container_status_restarts_total[1h]) > 5

# Pending pods - might indicate resource pressure (use with "for: 10m" in an alert rule,
# since Pods are briefly Pending every time they start)
kube_pod_status_phase{phase="Pending"} > 0
```

**మీ apps:** App `/metrics` ఇవ్వాలి, Prometheus దాన్ని తీసుకోవాలి. Prometheus Operator ఉంటే ఒక `ServiceMonitor` రాస్తే చాలు:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: model-server-metrics
  namespace: monitoring
spec:
  selector:
    matchLabels:
      app: model-server
  namespaceSelector:
    matchNames:
    - ml-production
  endpoints:
  - port: metrics
    interval: 15s
    path: /metrics
```

అర్థం: `ml-production` namespace లో `app: model-server` label ఉన్న ఏ Service అయినా, `metrics` అనే **పేరున్న** port నుంచి ప్రతి 15 seconds కి metrics తీసుకో. కొత్త service అదే label తో వస్తే automatic గా కలుస్తుంది. (పనిచేయట్లేదా? Prometheus లో `serviceMonitorSelector` చూడండి. kube-prometheus-stack మామూలుగా తన `release` label ఉన్న ServiceMonitors ని మాత్రమే చూస్తుంది. చాలామంది ఇక్కడే ఇరుక్కుంటారు.)

**GPU monitoring:** NVIDIA వాళ్ల `dcgm-exporter` ని GPU nodes మీద DaemonSet గా పెట్టండి. GPU ఎంత వాడుతోంది, memory ఎంత నిండింది, ఎంత వేడి, ఎంత power, errors ఉన్నాయా అన్నీ వస్తాయి. GPU లు ఖరీదు కాబట్టి, waste అవుతున్నాయా అని చూడటం ముఖ్యం.

```promql
# GPU compute utilization (%) per GPU
DCGM_FI_DEV_GPU_UTIL

# GPU memory nearly full (FB = "framebuffer", i.e. GPU memory, in MiB)
DCGM_FI_DEV_FB_USED / (DCGM_FI_DEV_FB_USED + DCGM_FI_DEV_FB_FREE) > 0.9

# GPU temperature alert (degrees Celsius)
DCGM_FI_DEV_GPU_TEMP > 85
```

GPU ని బాగా వాడుకోవడం గురించి Week 13 లో ఇంకా చూస్తాం.

**ఏ team ఎంత వాడుతోంది?** ఒకే cluster ని చాలా teams వాడితే, namespace వారీగా చూడండి. ఖర్చు ఎవరిదో తెలుస్తుంది, ఒక్కసారిగా resources అయిపోవడం కూడా తప్పుతుంది:

```promql
# CPU usage by namespace
sum by (namespace) (
  rate(container_cpu_usage_seconds_total[5m])
)

# Memory usage by namespace (container!="" skips the Pod-level totals, avoiding double counting)
sum by (namespace) (
  container_memory_working_set_bytes{container!=""}
)
```

---

## 13. SLOs, SLAs & SLIs {#13-slos-slas--slis}

> **ఒక్క మాటలో:** **SLI** అంటే మీకు నిజంగా వచ్చిన మార్కులు, **SLO** అంటే మీరు తెచ్చుకోవాలనుకున్న మార్కులు, **SLA** అంటే customer కి మాట ఇచ్చిన మార్కులు. తప్పితే జరిమానా.

"Service నడుస్తోందా?" అని కాకుండా, "users అనుకున్నంత బాగా నడుస్తోందా?" అని **numbers లో** చెప్పే పద్ధతి ఇది. Google SRE నుంచి వచ్చింది.

ముందు సులువుగా. మీరు food delivery app నడుపుతున్నారు అనుకోండి:

- **SLI**: నిజంగా **కొలిచింది**. "ఈ నెల 97% orders 30 నిమిషాల్లో వెళ్లాయి."
- **SLO**: మీరు పెట్టుకున్న **target**. "95% orders 30 నిమిషాల్లో వెళ్లాలి."
- **SLA**: customer కి ఇచ్చిన **మాట, రాసిన ఒప్పందం**. "90% కంటే తగ్గితే డబ్బు తిరిగి ఇస్తాం."

**SLI (Service Level Indicator):** Users కి ముఖ్యమైనదే కొలవాలి, లోపలి technical numbers కాదు. ఉదాహరణకి:

- ఎన్ని requests బాగా అయ్యాయి (success rate)
- ఎన్ని requests ఇంత టైమ్ లోపు అయ్యాయి (latency)
- ఎంత సమయం service అందుబాటులో ఉంది (availability)

ML లో: 500ms లోపు వచ్చిన predictions శాతం, error లేకుండా పూర్తయిన training jobs శాతం, కనీస confidence దాటిన predictions శాతం.

**SLO (Service Level Objective):** SLI కి target. ఇది లోపల మనకి మనం పెట్టుకునేది:

- 99.9% API requests బాగా అవ్వాలి
- 95% predictions 200ms లోపు రావాలి
- Serving API 99.95% సమయం అందుబాటులో ఉండాలి

100% ఎందుకు కాదు? ఎందుకంటే అది అసాధ్యం, దాని కోసం ప్రయత్నిస్తే ఖర్చుకి అంతు ఉండదు. 99.9% నుంచి 99.99% కి వెళ్లడానికి చాలా రెట్లు ఎక్కువ కష్టం. Users కి నిజంగా ఎంత కావాలి, మనం ఎంత ఇవ్వగలం అని చూసి నిర్ణయించాలి.

**Error budget:** SLO 99.9% అయితే, 0.1% fail అయినా పర్లేదు అని అర్థం కదా? అదే మీ error budget. నెలకి 1 కోటి (10 million) requests వస్తే, 10,000 fail అవ్వొచ్చు. ఇప్పటికే 8,000 అయిపోతే, మిగిలింది 2,000 మాత్రమే.

ఇది నెలకి ఇచ్చే pocket money లాంటిది. 50,000 errors budget మిగిలి ఉంటే, 5,000 errors రావొచ్చు అనిపించే risky deploy చేయొచ్చు. 3,000 మాత్రమే మిగిలితే, ఆగాలి. "Errors అసలు ఉండకూడదు" అని గొడవ పడే బదులు, లెక్క చూసి నిర్ణయం తీసుకోవచ్చు.

**SLA (Service Level Agreement):** Customer తో రాసుకున్న ఒప్పందం. తప్పితే డబ్బు తిరిగి ఇవ్వడం, credits లాంటివి ఉంటాయి. మీ SLO ఎప్పుడూ SLA కంటే **కఠినంగా** ఉండాలి. Customer కి 99.9% అని చెప్తే, లోపల 99.95% target పెట్టుకోండి. అప్పుడు కొంచెం తడబడినా మాట తప్పరు.

**Prometheus లో SLO ని గమనించడం:**

```yaml
# Recording rule for success rate SLI over 1-hour windows
- record: job:request_success_rate:ratio_rate1h
  expr: |
    sum(rate(http_requests_total{status!~"5.."}[1h]))
    /
    sum(rate(http_requests_total[1h]))

# Alert when error budget is burning too fast
- alert: ErrorBudgetBurnRateTooHigh
  expr: |
    (
      1 - job:request_success_rate:ratio_rate1h
    ) > (1 - 0.999) * 14.4  # 14.4x burn rate: a 30-day budget would be gone in ~2 days
  for: 5m
  annotations:
    summary: "Error budget burning at 14.4x rate"
```

ఇక్కడ **burn rate** అంటే budget ఎంత speed గా ఖర్చవుతోంది అని. 1x అంటే నెలకి సరిగ్గా సరిపోయేంత. 14.4x అంటే 30 రోజుల budget దాదాపు 50 గంటల్లో (30 రోజులు ÷ 14.4) అయిపోతుంది. Budget అయిపోయాక కాకుండా, **అయిపోకముందే** alert వస్తుంది.

లెక్క చూద్దాం: SLO 99.9% అయితే, అనుమతి 0.1%. 14.4x అంటే 0.1% × 14.4 = **1.44%** errors. ఒక్క గంట ఇలా ఉంటే నెల budget లో దాదాపు 2% అయిపోతుంది. Production లో మామూలుగా రెండు alerts పెడతారు: ఇలాంటి fast burn (వెంటనే page చేయి), slow burn (కొన్ని గంటలు 3x లేదా 6x ఉంటే ticket తెరువు). పొడవైన window, చిన్న window రెండూ చూస్తారు, సమస్య సరయ్యాక alert కూడా తొందరగా ఆగిపోవడానికి.

**Speed ఆ, stability ఆ?** కొత్త features తొందరగా ఇవ్వాలి, system పడిపోకూడదు. ఈ రెండూ ఎప్పుడూ కొట్టుకుంటాయి. Error budget ఇక్కడ umpire లాంటిది. సగం నెల అయింది, 20% ఏ ఖర్చైంది? కొత్త model try చేయండి, risky migration చేయండి. ఇంకా రెండు వారాలు ఉన్నాయి, 95% అయిపోయింది? Risky మార్పులు ఆపి, system ని గట్టిచేయండి. ఎవరి అభిప్రాయమో కాదు, లెక్క చెప్తుంది.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Monitoring vs observability** | ముందే తెలిసిన ప్రశ్నలు vs incident మధ్యలో వచ్చే కొత్త ప్రశ్నలకి కూడా జవాబు |
| **Metrics, logs, traces** | ఏం, ఎప్పుడు (చవక), సరిగ్గా ఏం జరిగింది (వివరంగా), request లో ఎక్కడ (మొత్తం దారి) |
| **Golden signals** | Latency, traffic, errors, saturation. Latency కి average కాదు, percentiles |
| **Prometheus** | తనే వచ్చి metrics తీసుకెళ్తుంది, labels, PromQL, Alertmanager |
| **Instrumentation** | Counters, gauges, histograms. Services కి RED, resources కి USE. Labels కి కొన్ని values మాత్రమే |
| **Grafana** | రాత్రి 3 గంటలకి కూడా అర్థమయ్యే dashboards, variables, deploy గుర్తులు |
| **Centralized logging** | JSON ని stdout కి → Fluent Bit → Loki లేదా Elasticsearch |
| **Log aggregation** | విడదీయండి, Kubernetes వివరాలు కలపండి, request ID తో కలపండి, అవసరమైనవే దాచండి |
| **Distributed tracing** | Spans tree. W3C `traceparent` header తో ID ముందుకు వెళ్తుంది |
| **OpenTelemetry** | అన్నిటికీ ఒకే standard, ఒకే Collector |
| **Alerting & incidents** | ఏదైనా చేయగలిగిన, users కి కనిపించే వాటికే alerts, runbooks. ముందు service నిలబెట్టండి, నిందలు వద్దు |
| **Kubernetes monitoring** | Node Exporter, kube-state-metrics, ServiceMonitors, GPU లకి DCGM |
| **SLIs, SLOs, SLAs** | Users కి ముఖ్యమైనది కొలవండి, target పెట్టండి, error budget ని ఆలోచించి ఖర్చు పెట్టండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **కొలవలేనిదాన్ని మెరుగుపరచలేం, కనిపించనిదాన్ని debug చేయలేం.** మొదటి నుంచే observability పెట్టుకుంటే, సమస్య వచ్చాక పరిగెత్తే బదులు, రాకముందే చూసుకోవచ్చు.

ఇక్కడితో Week 1 పూర్తయింది! Version control, automatic pipelines, containers, Kubernetes, observability: DevOps పునాది మొత్తం మీ దగ్గర ఉంది. **Week 2** లో చాలా AI systems రాసే language నేర్చుకుందాం: **Python**. Basics నుంచి data, ML libraries దాకా, చివరికి మీ మొదటి AI API దాకా.
