---
title: "AIOps & AI-Assisted DevOps"
description: "Systems నడపడానికి AI సాయం: anomaly detection, alerts కలపడం, కారణం వెతకడం, safe automatic fixes, CI/CD లో AI."
weight: 103
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఇప్పటిదాకా ఈ course ఎక్కువగా **AI కోసం DevOps** గురించి: AI systems ని నడపడానికి మంచి engineering వాడటం. ఈ page దాన్ని తిరగేస్తుంది. ఇది **DevOps కోసం AI**: మీ systems **అన్నిటినీ** బాగా నడపడానికి AI వాడటం.

| | AI **కోసం** DevOps | DevOps **కోసం** AI |
|---|---|---|
| **ప్రశ్న** | AI ని నమ్మకంగా ఎలా నడపాలి? | అన్నీ నడపడానికి AI ఎలా సాయపడుతుంది? |
| **ఉదాహరణలు** | Models serve చేయడం, GPUs, LLMOps | Alerts కలపడం, కారణాలు వెతకడం, code review |
| **ఎక్కడ?** | Weeks 3, 10, 13 | ఈ page |

**AI DevOps Engineer** రెండూ చేస్తారు.

Hospital emergency room ఊహించుకోండి. Monitors ఎప్పుడూ మోగుతూనే ఉంటాయి. మంచి **triage nurse** సంబంధం ఉన్న లక్షణాలు కలిపి, అత్యవసరమైనది గుర్తించి, వివరాలు సిద్ధం చేస్తారు, doctor తొందరగా నిర్ణయించగలిగేలా. On-call engineer కి AI చేయాల్సింది అదే: **నిర్ణయానికి సిద్ధం చేయడం, తనే రహస్యంగా నిర్ణయించడం కాదు.**

ఈ వారం మొదటి page లో DevOps, SRE, incident agents చూశాం. ఇక్కడ అలాంటి సాయాన్ని నిజంగా ఎలా కట్టాలి, ఎలా కట్టడి చేయాలి అని చూద్దాం.

---

## 1. What AIOps Is {#1-what-aiops-is}

**AIOps** అంటే సమస్యలని తొందరగా వెతికి సరిచేయడానికి, operations data (metrics, logs, traces, events, మార్పులు) మీద data analysis, AI వాడటం.

```text
metrics ┐
logs    ├──► detect ──► group ──► investigate ──► suggest ──► (approve) ──► act
traces  │    something   related   gather          a cause     a person      safely
changes ┘    is odd      alerts    evidence        and a fix   decides
```

ప్రతి step కీ LLM అక్కర్లేదు:

| Step | మంచి tool |
|---|---|
| మామూలు కాని numbers పట్టుకోవడం | **సింపుల్ statistics**: fast, చవక, వివరించగలరు |
| Alerts కలపడం | Rules: అదే service, అదే సమయం, తెలిసిన dependencies |
| Logs చదివి వివరించడం | **LLM**: గందరగోళంగా ఉన్న text బాగా అర్థం చేసుకుంటుంది |
| పని చేయడం | మామూలు automation, హద్దులతో |

ప్రతి metric ని LLM కి పంపితే నెమ్మది, ఖరీదు, పది lines formula కంటే ఘోరంగా కూడా ఉంటుంది.

**ముందు మంచి data.** Tracing లేకపోవడం, services పేర్లు ఒక్కోచోట ఒక్కోలా ఉండటం, ఓనర్ ఎవరో తెలియకపోవడం, వీటిని AIOps సరిచేయలేదు. మనుషులకే అర్థం కాని data AI కి కూడా అర్థం కాదు. Week 1 observability page తో మొదలుపెట్టండి.

### The same incident, twice {#the-same-incident-twice}

రాత్రి 2:03. ఒక shop checkout fail అవుతోంది.

| సమయం | సాయం లేకుండా | మంచి assistant తో |
|---|---|---|
| 2:03 | Ravi phone కి 41 alerts | ఒక్క message: "Checkout fail అవుతోంది. 41 సంబంధిత alerts" |
| 2:10 | Laptop తెరిచి సరైన dashboard వెతకడం | Summary చదవడం: 1:58 కి payments release, కొత్త error, రెండిటికీ links |
| 2:16 | ఇంకా dashboards చూస్తూనే | రుజువులు చూసి, ఒప్పుకుని, "approve rollback" నొక్కడం |
| 2:20 | Logs లో error దొరికింది | Checkout మళ్లీ పనిచేస్తోంది |
| 2:35 | ఎవరు release చేశారని chat లో అడగడం | నిద్ర |
| 2:50 | Rollback | ఇంకా నిద్రలోనే |

Assistant **చేయనిది** చూడండి. తనంతట తాను ఏదీ సరిచేయలేదు, Ravi కి దొరకనిది ఏదీ కనిపెట్టలేదు. విసుగొచ్చే అరగంట పోగుచేసే పని చేసి, నిర్ణయం మనిషికి వదిలేసింది.

Manager కి దీని విలువ చెప్పాల్సింది కూడా ఇలాగే. "AI మన systems నడుపుతుంది" కాదు. "50 బదులు 20 నిమిషాల్లోపే సరిచేస్తాం, మన engineers నిద్రపోతారు" అని.

---

## 2. Anomaly Detection {#2-anomaly-detection}

"500 ms దాటితే alert" లాంటి ఒకే rule, మామూలు స్థాయి మారుతూ ఉండే systems కి సరిపోదు. **Anomaly detection** అడిగేది: *ఇటీవలి చరిత్రతో పోలిస్తే ఇది మామూలుగా లేదా?*

వెంటనే తోచే పద్ధతి average, కానీ ఒక్క పెద్ద spike దాన్ని పాడుచేస్తుంది. Class లో ఒక్క కోటీశ్వరుడు చేరితే అందరి average సంపాదన పెరిగినట్టు. **Median** ని మోసం చేయడం చాలా కష్టం:

```python
from statistics import median

def is_anomaly(history: list[float], value: float, threshold: float = 4.0) -> bool:
    """Compare a value with recent history, using the median so old spikes don't confuse us."""
    center = median(history)
    spread = median(abs(x - center) for x in history) * 1.4826    # similar to a standard deviation
    if spread == 0:
        return value != center
    return abs(value - center) / spread > threshold

latency_ms = [120, 118, 125, 122, 119, 900, 121, 123, 117, 124]   # one old spike
print(is_anomaly(latency_ms, 126))   # False
print(is_anomaly(latency_ms, 180))   # True
```

**రోజువారీ patterns ముఖ్యం.** సోమవారం ఉదయం 9 కి రద్దీ, ఆదివారం రాత్రి 3 కి ఖాళీ. చివరి పది నిమిషాలతో మాత్రమే కాదు, **ముందు వారాల్లో అదే గంటతో** పోల్చండి.

**ప్రతి anomaly కి ఎవరినీ నిద్రలేపకండి.** మామూలుగా లేకపోవడం, హానికరం రెండూ ఒకటి కాదు. SLOs, error budgets (Week 1) లాంటి, users కి నిజంగా తెలిసేవాటికే page చేయండి. Anomalies ని విచారణలో **ఆధారాలుగా** వాడండి.

### How the formula thinks {#how-the-formula-thinks}

పైన example ని చేతితో చేద్దాం. వరుసలో పెట్టిన latencies: 117, 118, 119, 120, 121, 122, 123, 124, 125, 900.

- **Median** 121.5, సరిగ్గా మధ్యలో. ఆ వింత 900 దాన్ని అసలు కదపలేదు. **Average** అయితే 199, ఎప్పుడూ రాని number.
- మధ్య నుంచి మామూలు దూరం: దాదాపు 2.5 ms. 1.4826 తో గుణిస్తే spread 3.7.
- 126 మధ్య కంటే 4.5 ఎక్కువ, అంటే 1.2 spreads. మామూలే.
- 180 మధ్య కంటే 58.5 ఎక్కువ, అంటే దాదాపు 16 spreads. చాలా వింత.

Threshold 4 అనేది తిప్పుకునే knob లాంటిది. 3 పెడితే నిజమైన problems ఎక్కువ తెలుస్తాయి, అబద్ధాలు కూడా ఎక్కువ వస్తాయి. పోయిన నెలని మళ్లీ నడిపి ఎంచుకోండి: ఎన్ని alerts వచ్చేవి, వాటిలో ఎన్ని నిజంగా ముఖ్యం?

### When the whole level changes {#when-the-whole-level-changes}

మంచి marketing campaign తర్వాత traffic రెట్టింపు అయ్యి అక్కడే ఉండిపోయింది. History అలవాటు పడేదాకా formula "anomaly" అని అరుస్తూనే ఉంటుంది. అది తప్పు కాదు, ప్రపంచం నిజంగానే మారింది. అందుకే releases, campaigns, సెలవులు లాంటి ముందే తెలిసిన events ని అదే chart మీద చూపించండి. Formula కి తెలియనిది మనిషికి ఒక్క సెకనులో అర్థమవుతుంది.

---

## 3. Reducing Alert Noise {#3-reducing-alert-noise}

ఒక్క database పాడైతే 60 alerts రావొచ్చు. Engineer కి 60 ఆధారాలు ఉన్న **ఒక్క** incident కావాలి.

```python
def group_alerts(alerts: list[dict], depends_on: dict[str, str], window: int = 300) -> list[dict]:
    """Group alerts that are close in time and share the same underlying service."""
    def root(service: str) -> str:
        seen = set()
        while service in depends_on and service not in seen:
            seen.add(service)
            service = depends_on[service]
        return service

    incidents = []
    for alert in sorted(alerts, key=lambda a: a["time"]):
        key = root(alert["service"])
        for incident in incidents:
            if incident["root"] == key and alert["time"] - incident["last"] <= window:
                incident["alerts"].append(alert["service"])
                incident["last"] = alert["time"]
                break
        else:
            incidents.append({"root": key, "last": alert["time"], "alerts": [alert["service"]]})
    return incidents

depends_on = {"checkout": "payments", "payments": "orders-db"}      # who relies on whom
alerts = [
    {"service": "orders-db", "time": 0},
    {"service": "payments", "time": 40},
    {"service": "checkout", "time": 65},
    {"service": "search", "time": 70},
]
for incident in group_alerts(alerts, depends_on):
    print(incident["root"], incident["alerts"])
# orders-db ['orders-db', 'payments', 'checkout']
# search ['search']
```

నాలుగు alerts రెండు incidents అయ్యాయి, మొదటిది ముందే బహుశా కారణం చూపిస్తోంది. (నిజమైన dependency maps కి కొమ్మలు ఉంటాయి. Tracing data వాటిని మీకు కట్టి ఇవ్వగలదు.)

Alertmanager లోని `group_by`, inhibition rules దీని సింపుల్ version చేస్తాయి, ముందు అవి వాడండి. అలాగే **ఎవరూ పట్టించుకోని alerts ని delete చేయండి**. ఏ AI కంటే అది మేలు.

### A clean-up week for alerts {#a-clean-up-week-for-alerts}

ఏ tool కొనే ముందైనా, పోయిన నెల alerts అన్నీ తీసి ఒక్కోదానికి label పెట్టండి:

| Label | అర్థం | ఏం చేయాలి |
|---|---|---|
| **Acted** | ఎవరో ఒకరు ఏదో చేయాల్సి వచ్చింది | ఉంచండి |
| **Informed** | తెలిస్తే మంచిదే, చేయాల్సింది ఏమీ లేదు | Dashboard కి, లేదా రోజువారీ summary కి మార్చండి |
| **Fixed itself** | నిమిషాల్లో అదే పోయింది | ఇంకొంచెం ఆగనివ్వండి, ఉదాహరణకి "10 నిమిషాల తర్వాతే" |
| **Ignored** | అది తప్పని అందరికీ తెలుసు | ఈరోజే delete చేయండి |

ఇది చేసిన teams చాలాసార్లు షాక్ అవుతాయి: 600 alerts లో మనిషి అవసరమైనవి బహుశా 40. మిగతా 560 నిజంగా నష్టం చేశాయి, ఎందుకంటే జనం వాటిని పక్కకి తోసేయడం అలవాటు చేసుకుంటారు, ముఖ్యమైనదాన్ని కూడా. దీన్నే **alert fatigue** అంటారు.

మంచి alert తన text లోనే మూడు ప్రశ్నలకి జవాబు చెప్పాలి: **users కి** ఏం పాడైంది, ఎంత దారుణం, మొదట ఏం ప్రయత్నించాలి? "CPU above 80% on node-7" దేనికీ జవాబు చెప్పదు. "12% of checkouts are failing (normally 0.1%). Runbook: [link]" మూడిటికీ చెప్తుంది.

---

## 4. Finding the Cause With an LLM {#4-finding-the-cause-with-an-llm}

Incident మొదలైనప్పుడు అందరూ ప్రతిసారీ అవే చేస్తారు: ఇటీవలి deployments చూడటం, errors చదవడం, dashboards పోల్చడం. Assistant దీన్ని seconds లో చేయగలదు.

**దానికి raw data కాదు, చిన్న జవాబులు ఇచ్చే tools ఇవ్వండి:**

| Tool | ఏం ఇస్తుంది? |
|---|---|
| `recent_changes(service, minutes)` | Deployments, config, feature flag మార్పులు |
| `top_errors(service, minutes)` | ఎక్కువగా వచ్చిన 5 రకాల errors, ఎన్నిసార్లు, ఒక్కో ఉదాహరణతో |
| `compare_metrics(service)` | పోయిన వారం అదే సమయంతో పోలిస్తే ఏం మారింది |
| `find_runbook(alert)` | సరిపోయే runbook (RAG, Week 7) |
| `similar_incidents(summary)` | ఇలాంటి పాత incidents, వాటిని ఎలా తీర్చారు |

**వీటిలో అతి విలువైనది "ఏం మారింది?"** Incidents లో పెద్ద భాగం ఏదో ఒక మార్పుతోనే మొదలవుతాయి.

మనుషులు తొందరగా check చేయగలిగేలా ఆధారాలు అడగండి:

```text
Suspected cause: deployment payments v2.14 at 14:02 (confidence: medium)

Evidence
- Errors rose from 0.2% to 11% at 14:03           [metrics link]
- New error: "column currency_code does not exist" [log link]
- v2.14 includes a change to the payments table    [commit link]

Against this theory
- Two of the six Pods show no errors

Suggested next step: roll back payments to v2.13 (needs approval)
```

**"against this theory"** భాగం కావాలనే పెట్టాం. LLMs నమ్మించే కథలు రాస్తాయి, రాత్రి 3 గంటలకి నమ్మకంగా చెప్పిన తప్పు జవాబు ప్రమాదం.

Kubernetes కి, **K8sGPT** అనే open-source tool ఇదే ఆలోచన వాడుతుంది: లోపల ఉన్న checks సమస్యలు వెతుకుతాయి, LLM వాటిని వివరిస్తుంది.

```bash
k8sgpt analyze                          # find problems with built-in checks, no LLM needed
k8sgpt analyze --explain --anonymize    # add an explanation, masking names before sending
```

నిజమైన cluster నుంచి బయటి provider కి ఏదైనా పంపే ముందు, ఏ data దాస్తున్నారో చూసుకోండి.

### What should a tool return? {#what-should-a-tool-return}

సాయపడే assistant కి, పనికిరాని assistant కి తేడా చాలాసార్లు దాని tools ఇచ్చేదాని **size** లో ఉంటుంది. "Errors చూపించు" అనేదానికి రెండు జవాబులు:

- 50,000 raw log lines. Context లో పట్టవు. కోస్తే, ముఖ్యమైన line కోసేసినదాంట్లోనే ఉండొచ్చు.
- మామూలు code తయారుచేసిన చిన్న summary:

```python
from collections import Counter
import re

def top_errors(lines: list[str], limit: int = 3) -> list[tuple[str, int]]:
    """Group errors that differ only in their numbers and IDs."""
    shapes = [re.sub(r"\d+", "#", line) for line in lines if "ERROR" in line]
    return Counter(shapes).most_common(limit)

logs = [
    "ERROR order 4512: column currency_code does not exist",
    "ERROR order 4513: column currency_code does not exist",
    "INFO health check ok",
    "ERROR timeout after 3000 ms",
    "ERROR order 4520: column currency_code does not exist",
]
print(top_errors(logs))
# [('ERROR order #: column currency_code does not exist', 3), ('ERROR timeout after # ms', 1)]
```

అంకెల్ని `#` గా మార్చడమే మొత్తం కిటుకు. మూడు వేరే lines నిజానికి **ఒకే** problem అని తేలింది. 50,000 lines చాలాసార్లు పదికి తగ్గుతాయి. అప్పుడు model కైనా, అలసిపోయిన మనిషికైనా ఏం జరుగుతోందో కనిపిస్తుంది.

---

## 5. Automatic Fixes, Safely {#5-automatic-fixes-safely}

| స్థాయి | AI ఏం చేస్తుంది? | దేనికి మంచిది? |
|---|---|---|
| **0. Explain** | Summary ఇస్తుంది | అన్నిచోట్లా, మొదటి రోజు నుంచే |
| **1. Recommend** | ఒక command సలహా ఇస్తుంది | చాలా services |
| **2. Act after approval** | మనిషి ఒప్పుకున్నాక నడుపుతుంది | Rollbacks, scaling |
| **3. Act alone** | Safe పనుల చిన్న జాబితా తనే నడుపుతుంది | బాగా అర్థమైన, వెనక్కి తీసుకోగల సమస్యలు |

ఈ హద్దులని prompt లో కాదు, **code** లో పెట్టండి:

```python
ALLOWED = {"restart_pod": 1, "scale_up": 2}      # action: most times per incident

def decide(action: str, history: list[str], error_budget_left: float) -> str:
    if action not in ALLOWED:
        return "needs approval"
    if history.count(action) >= ALLOWED[action]:
        return "stop: tried already, call a person"
    if error_budget_left < 0.10:
        return "needs approval"                   # be careful when there's little room for mistakes
    return "run"

print(decide("restart_pod", [], 0.6))                  # run
print(decide("restart_pod", ["restart_pod"], 0.6))     # stop: tried already, call a person
print(decide("drop_table", [], 0.6))                   # needs approval
```

ఇవి కూడా తప్పనిసరి: **ఆపే switch**, ప్రతి పనికీ రికార్డు, పనిచేసేంత కనీస permissions. Logs లో attackers రాసిన text ఉండొచ్చు, కాబట్టి వాటిని నమ్మలేని input గా చూడండి (Week 12).

### When is an action safe enough for level 3? {#when-is-an-action-safe-enough-for-level-3}

నాలుగు ప్రశ్నలు అడగండి. నాలుగిటికీ "అవును" రావాలి:

1. **వెనక్కి తీసుకోవచ్చా?** Pod restart: అవును. Disk delete: కాదు.
2. **తప్పైతే నష్టం చిన్నదేనా?** పదిలో ఒక Pod: అవును. పదీ ఒకేసారి: కాదు.
3. **Problem మనకి బాగా తెలుసా?** ఒక మనిషి సరిగ్గా ఇదే fix కనీసం పదిసార్లు చేశారు, పనిచేసింది.
4. **సాయపడకపోతే గమనిస్తామా?** Bot ఐదు నిమిషాల తర్వాత error rate చూసి, ఏం మారకపోతే మనిషిని పిలుస్తుంది.

"జవాబివ్వని ఒక Pod ని restart చేయడం" నాలుగూ pass. పై హద్దు ఉంటే "traffic పెరిగితే scale up" కూడా pass. Release database ని కూడా మార్చి ఉంటే "చివరి release rollback" మామూలుగా మొదటి ప్రశ్నలోనే fail. అందుకే అది level 2 లోనే, మనిషి ముందు చూస్తారు.

ఒకసారికి **ఒక్క action ని** తర్వాతి level కి మార్చండి. దాన్ని తిరిగి వెనక్కి ఎవరు మార్చొచ్చో రాసుకోండి. Bot గుండ్రంగా restart చేస్తూ ఉన్న రోజు, ఎవరి బాధ్యతో చర్చించుకునే రోజు కాదు.

---

## 6. AI Coding Assistants for Infrastructure {#6-ai-coding-assistants-for-infrastructure}

Claude Code, GitHub Copilot, Cursor లాంటి tools ఇప్పుడు రోజూ DevOps పనిలో భాగం.

| బాగా చేస్తాయి | అదనపు జాగ్రత్త కావాలి |
|---|---|
| తెలియని Terraform, Helm వివరించడం | Permissions: తరచుగా కావాల్సినదానికంటే ఎక్కువ చెప్తుంది |
| Pipelines, Dockerfiles మొదటి drafts | Versions: పాతవి, అసలు లేనివి చెప్పొచ్చు |
| మళ్లీ మళ్లీ చేసే పనిని script చేయడం | Resources ని delete, replace చేయడం |
| Tests, runbooks రాయడం | Network, security rules |

### మీ rules దానికి చెప్పండి {#tell-it-your-rules}

చాలా assistants repository లో `AGENTS.md` లేదా `CLAUDE.md` లాంటి సూచనల file చదువుతాయి:

```markdown
# Infrastructure repository

- Terraform modules live in `modules/`. Reuse one before writing a new one.
- Run `terraform fmt -check`, `terraform validate`, and `tflint` before you finish.
- NEVER run `terraform apply` or `destroy`. Changes are applied only by CI.
- Every resource needs the tags `team`, `environment`, and `cost-center`.
- Never write secrets. Read them from the secrets manager.
```

సూచనలు **దారి చూపిస్తాయి, కాపాడవు**. "వేగం తగ్గించండి" board లాంటివి, speed breaker కాదు. అసలు రక్షణ ఏంటంటే, assistant credentials తో మార్పులు apply చేయడం **కుదరకపోవడం**.

### AI రాసిన infrastructure కి safe దారి {#the-safe-path-for-ai-written-infrastructure}

```text
AI writes ──► pull request ──► format, validate, security scan ──► terraform plan
                                                                       │
                                         a person reads the PLAN ◄─────┘
                                                  │
                                                  ▼
                                           merge ──► CI applies
```

Code మాత్రమే కాదు, plan చదవండి. ముఖ్యంగా **`destroy`**, **`must be replaced`** వెతకండి. Database ని replace చేయడం అంటే దాని data పోవడం కావొచ్చు.

### Reading a plan: the line that matters {#reading-a-plan-the-line-that-matters}

"ఒకేలా ఉండాలి" అని assistant ఒక database పేరు మార్చింది. Code review లో ఏం కాదనిపిస్తుంది, ఒక్క పదమే. Plan నిజం చెప్తుంది:

```text
  # aws_db_instance.orders must be replaced
-/+ resource "aws_db_instance" "orders" {
      ~ identifier = "orders" -> "acme-orders"   # forces replacement
    }

Plan: 1 to add, 0 to change, 1 to destroy.
```

`-/+` అంటే: పాతదాన్ని destroy చేసి, కొత్త **ఖాళీ**దాన్ని తయారుచేయి. చివరి line లో "destroy" అనే పదం అందరినీ ఆపాలి. చాలా teams CI లో దీనికోసం check పెడతాయి, destroy అయ్యేవి సున్నా కాకపోతే ఇంకో మనిషి కూడా చూడాలి. Databases కి Terraform code లో `prevent_destroy` ఇంకో తాళం.

### How to ask for infrastructure code {#how-to-ask-for-infrastructure-code}

"Write Terraform for an S3 bucket" అంటే internet లో ఉండే సగటుది ఇస్తుంది. కొత్త colleague కి చెప్పేది చెప్పండి: **దేనికోసం**, ఏ module **మళ్లీ వాడాలి**, ఏం **చేయకూడదు**, ఎలా **check** చేస్తారు. ఉదాహరణకి: "A bucket for model files. Use `modules/bucket`. Only the role `model-api` may read it. No public access. Run `terraform validate`, and show me the plan." ఐదు sentences, మూడు రౌండ్ల సవరణల్ని ఆదా చేస్తాయి.

---

## 7. AI in the CI/CD Pipeline {#7-ai-in-the-cicd-pipeline}

| వాడకం | విలువ | గుర్తుంచుకోండి |
|---|---|---|
| **Pull requests review** | Bugs ముందే దొరుకుతాయి, ఎప్పుడూ అలసిపోదు | మనిషి reviewer కి సాయం, వాళ్ల బదులు కాదు |
| **Fail అయిన builds వివరించడం** | ప్రతి failure కి నిమిషాలు ఆదా | ముందు logs లో secrets తీసేయండి |
| **Tests సలహా** | ఎక్కువ coverage | ఆ tests నిజంగా fail అవ్వగలవా చూడండి |
| **Release notes** | Bore కొట్టే పని తగ్గుతుంది | ఎవరైనా చదవాలి |
| **Dependency updates** | Breaking changes వివరిస్తుంది | Tests ఇంకా pass అవ్వాలి |

**CI లో AI security.** Pull request అంటే **ఇంకొకరు రాసిన text**. మీ AI reviewer ని ఉద్దేశించి దాచిన సూచనలు దానిలో ఉండొచ్చు. అందుకే:

- ఆ job కి **read-only** access, comment చేయడానికి అనుమతి మాత్రమే ఇవ్వండి.
- బయటివాళ్ల pull requests మీద secrets తో **ఎప్పుడూ** నడపకండి (Week 1 లోని `pull_request_target` హెచ్చరిక).
- AI review ఒక్కదానితో మార్పుని ఒప్పుకోవడం, merge చేయడం ఎప్పుడూ వద్దు.
- ఖర్చుకి హద్దు, చాలా పెద్ద మార్పులకి size హద్దు పెట్టండి.

**సాయపడుతోందా?** దాని comments లో ఎన్నిటిని developers పట్టించుకున్నారో కొలవండి. ఎక్కువ వదిలేస్తుంటే tool చప్పుడే చేస్తోంది, బాగా చేసే కొన్ని పనులకే కుదించండి.

---

## 8. SRE Practices That Make This Work {#8-sre-practices-that-make-this-work}

AIOps కి లక్ష్యాలు ఇచ్చేది **SRE** (Site Reliability Engineering).

**Toil** అంటే శాశ్వత మెరుగుదల ఇవ్వని, చేత్తో మళ్లీ మళ్లీ చేసే పని, ప్రతి సోమవారం అదే job restart చేయడం లాంటిది. చాలా SRE teams దీన్ని తమ సమయంలో సగం కంటే తక్కువ ఉంచాలని చూస్తాయి. ఏది automate చేయాలో **విలువ** బట్టి ఎంచుకోండి:

```python
tasks = [
    {"name": "rotate certificates",   "minutes": 30, "per_month": 12, "build_hours": 8},
    {"name": "explain failed builds", "minutes": 10, "per_month": 150, "build_hours": 20},
    {"name": "yearly audit report",   "minutes": 240, "per_month": 0.083, "build_hours": 40},
]
for t in tasks:
    hours_saved = t["minutes"] * t["per_month"] / 60
    print(f"{t['name']}: pays back in {t['build_hours'] / hours_saved:.1f} months")
# rotate certificates: pays back in 1.3 months
# explain failed builds: pays back in 0.8 months
# yearly audit report: pays back in 120.5 months
```

తాత్కాలిక దారిని automate చేసే ముందు **కారణాన్ని** సరిచేయండి. Memory leak అవుతున్న service ని ఎప్పటికీ restart చేసే bot, bug ని దాస్తోంది, అంతే. కారుతున్న tap కింద bucket మార్చుకుంటూ ఉన్నట్టు.

**Blameless postmortems.** Chat, alerts, deployments నుంచి AI timeline కట్టగలదు. "ఎందుకు" అనేది రాయడం, ఏం చేయాలో ఎంచుకోవడం మనుషులే చేయాలి, ఎందుకంటే నేర్చుకునేది ఆ చర్చలోనే.

**AI services కి SLOs** లో ఇంకో భాగం కావాలి. వేగం, అందుబాటుతో పాటు quality కూడా: "చూసిన జవాబుల్లో 95% faithfulness check pass అవ్వాలి" (Week 10).

---

## 9. Measuring Success {#9-measuring-success}

| కొలత | అర్థం |
|---|---|
| **MTTA / MTTR** | గమనించడానికి / కోలుకోవడానికి average సమయం |
| **ఒక్కో on-call shift కి alerts** | చప్పుడు: తక్కువైతే మంచిది |
| **మొదటి 3 లో సరైన కారణం** | AI విచారణ quality |
| **ఒప్పుకున్న సలహాలు** | Engineers దాన్ని నమ్ముతున్నారా? |
| **హానికరమైన పనులు** | సున్నా ఉండాలి |

**నమ్మే ముందు test చేయండి.** కారణం తెలిసిన పాత incidents ని మళ్లీ నడిపి, **అప్పుడు** ఉన్న data మాత్రమే ఇచ్చి assistant ని విచారించనివ్వండి. అదే మీ golden dataset (Week 10).

**తెలివైన మొదటి 90 రోజులు:**

```text
Month 1   Clean up alerts. Add deploy events to dashboards. AI explains failed builds.
Month 2   AI gathers evidence during incidents, read-only. Replay 30 old incidents.
Month 3   One or two approved actions, such as rolling back. Review the results together.
```

### Does it really help? A small, honest calculation {#does-it-really-help-a-small-honest-calculation}

Assistant రాకముందు 20 incidents, ఒక్కోటి సగటున 50 నిమిషాలు. తర్వాత 20 incidents, 32 నిమిషాలు. అంటే నెలకి 6 గంటలు తక్కువ downtime. అద్భుతంగా ఉంది, ఇప్పుడు ఇబ్బంది పెట్టే ప్రశ్నలు అడగండి:

- **అవే రకం incidents ఆ?** ఒకేలాంటివాటిని పోల్చండి. తేలికైన problems ఉన్న ప్రశాంతమైన నెల కూడా విజయం లాగే కనిపిస్తుంది.
- **Average ఏదైనా దాస్తోందా?** పంతొమ్మిది చిన్నవి, ఒకటి ఎనిమిది గంటలది కలిస్తే average వింతగా ఉంటుంది. Median కూడా చూడండి.
- **ఖర్చు ఎంత?** Model calls, కట్టడానికి పట్టిన సమయం, తప్పు సూచనలు వెంట తిరిగి పోయిన నిమిషాలు.
- **లేకపోతే engineers కి లోటు తెలుస్తుందా?** వారం ఆపేసి వాళ్లని అడగండి. అన్నిటికంటే నిజాయితీ పరీక్ష అదే.

Assistant ఇచ్చిన **తప్పు** సూచనల list కూడా పెట్టండి, ఒక్కోదానికీ కారణంతో. మామూలుగా కొన్ని కారణాలే ఎక్కువవాటికి: deployment events లేకపోవడం, పాతబడిన runbook, ఒకే పేరున్న రెండు services. ఒక్కోటి వచ్చే వారానికి స్పష్టమైన పని. దాన్ని సరిచేస్తే AI కి ఎంత లాభమో మీ మనుషులకి కూడా అంతే.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **AIOps** | Systems నడపడానికి సాయపడే AI |
| **Anomaly detection** | ముందు సింపుల్ statistics, pages గా కాదు, ఆధారాలుగా |
| **Alert grouping** | ఒక incident, చాలా ఆధారాలు |
| **AI investigation** | "ఏం మారింది?", అనుకూలంగా, వ్యతిరేకంగా ఆధారాలతో |
| **Automatic fixes** | వెనక్కి తీసుకోగల పనుల చిన్న జాబితా, code తో కట్టడి |
| **Coding assistants** | మంచి మొదటి drafts. Plan మనుషులు చదువుతారు, CI apply చేస్తుంది |
| **AI in CI** | Read-only, secrets లేకుండా, ఒకే reviewer ఎప్పుడూ కాదు |
| **Toil** | లాభం వచ్చేది automate చేయండి, ముందు కారణాలు సరిచేయండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **పోగేయడం, వివరించడం AI కి ఇవ్వండి, హద్దులు code అమలు చేయాలి, ముఖ్యమైన నిర్ణయాలు మనుషులు తీసుకోవాలి.**

దీంతో Week 11 పూర్తయింది. తర్వాత **Week 12** లో attacker లా ఆలోచించడం మొదలుపెడదాం: AI systems మీద attacks ఎలా జరుగుతాయి (prompt injection, jailbreaks, data poisoning), వాటిని ఎలా test చేయాలి, ఎలా కాపాడుకోవాలి, AI ని బాధ్యతగా, చట్టం లోపల ఉంచే governance, compliance rules.
