---
title: "Kubernetes Troubleshooting & Operators"
description: "Pods, Services, nodes ఎందుకు సరిగ్గా పనిచేయట్లేదో step by step కనిపెట్టడం, custom resources, operators తో Kubernetes కి కొత్త పనులు నేర్పడం, backups."
weight: 35
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

పోయిన page లో అన్నీ బాగున్నప్పుడు Kubernetes ఎలా పనిచేస్తుందో చూశాం. ఈ page మిగతా రోజుల గురించి: Pod మొదలవ్వదు, service జవాబివ్వదు, ఒక node మాయమవుతుంది. తర్వాత ఇంకో అడుగు ముందుకేసి, custom resources, operators తో **Kubernetes కి కొత్త పనులు నేర్పుదాం**.

మంచి doctor ని ఊహించుకోండి. వచ్చీ రాగానే operation చేయరు. ఎక్కడ నొప్పి అని అడుగుతారు, జ్వరం చూస్తారు, reports చూస్తారు. ఆ తర్వాతే నిర్ణయిస్తారు. Kubernetes లో కొత్తవాళ్లు చాలాసార్లు దీనికి రివర్స్ చేస్తారు: Pod delete చేసి, అన్నీ restart చేసి, బాగవ్వాలని కోరుకుంటారు. ఒక్కోసారి బాగవుతుంది కూడా, కానీ ఎందుకో ఎవరికీ తెలియదు, శుక్రవారం సాయంత్రం మళ్లీ వస్తుంది.

| భాగం | ఏం నేర్చుకుంటారు |
|---|---|
| Sections 1–5 | Problem ని step by step ఎలా కనిపెట్టాలి |
| Sections 6–7 | Kubernetes కి కొత్తవి కలపడం: CRDs, operators |
| Section 8 | పెద్ద ప్రమాదం తర్వాత అన్నీ ఎలా తిరిగి తెచ్చుకోవాలి |

> **AI కి ఇది ఎందుకు ముఖ్యం:** model servers, websites కంటే కష్టమైన patients. Images చాలా పెద్దవి, మెల్లగా మొదలవుతాయి, GPUs కావాలి, memory ఎక్కువ తింటాయి. ఈ page లో ఉన్న దాదాపు ప్రతి problem AI workloads తో ఇంకా ఎక్కువగా వస్తుంది.

ఇక్కడ ఉన్నవన్నీ మీ laptop లోనే, `kind` లేదా `minikube` లాంటి ఉచిత local cluster తో ప్రయత్నించొచ్చు.

---

## 1. Five Commands That Solve Most Problems {#1-five-commands-that-solve-most-problems}

> **ఒక్క మాటలో:** ముందు state చూడండి, తర్వాత events, తర్వాత logs. ఇదే వరుసలో.

```bash
kubectl get pods -n shop -o wide                       # 1. What's the state, and on which node?
kubectl describe pod model-api-7d9f -n shop            # 2. What happened to it? Read the Events at the bottom
kubectl logs model-api-7d9f -n shop --previous         # 3. What did the app say before it crashed?
kubectl get events -n shop --sort-by=.lastTimestamp    # 4. What else is going on in this namespace?
kubectl top pod -n shop                                # 5. Is it using too much memory or CPU?
```

ఒక్కో command ఒక్కో ప్రశ్నకి జవాబు చెప్తుంది, ముఖ్యమైనది అదే:

| ఎవరు మాట్లాడుతున్నారు? | ఎక్కడ చదవాలి | మామూలు message |
|---|---|---|
| **Scheduler** | Events | "0/5 nodes are available: 5 Insufficient nvidia.com/gpu" |
| **Node (kubelet)** | Events | "Failed to pull image", "Liveness probe failed" |
| **మీ application** | Logs | "KeyError: DATABASE_URL" |

Pod `Pending` లో ఉంటే logs **ఖాళీగా** ఉంటాయి, ఎందుకంటే application ఇంకా మొదలవ్వలేదు. అక్కడ logs చదవడం time waste. జవాబు events లో ఉంటుంది. Pod `CrashLoopBackOff` లో ఉంటే దీనికి రివర్స్: app మొదలైంది, ఎందుకు ఆగిపోయిందో మామూలుగా logs చెప్తాయి.

### Why `--previous` matters so much {#why---previous-matters-so-much}

Container crash అయితే Kubernetes కొత్తది మొదలుపెడుతుంది. ఇప్పుడు `kubectl logs` కొడితే **కొత్త** container కనిపిస్తుంది, అది ఇప్పుడే మొదలైంది, బాగానే ఉన్నట్టు కనిపిస్తుంది. Error message **పాత**దానిలో ఉంది. `--previous` సరిగ్గా దాన్నే చూపిస్తుంది. "Logs లో ఏమీ లేదు" అని జనం చెప్పడానికి ఎక్కువసార్లు కారణం ఇది మర్చిపోవడమే.

### Events don't live forever {#events-dont-live-forever}

మామూలుగా cluster events ని **ఒక్క గంట** మాత్రమే దాచుతుంది. రాత్రి 3 కి ఏం జరిగిందో పొద్దున చూస్తే, అవి పోయి ఉంటాయి. అందుకే చాలా teams events ని తమ log system కి పంపుతాయి (logs ఎలా పోగుచేయాలో observability page లో ఉంది).

---

## 2. Read the Exit Code {#2-read-the-exit-code}

> **ఒక్క మాటలో:** exit code అంటే container చివరి మాట. దాన్ని ఎవరు ఆపారో, సుమారుగా ఎందుకో చెప్తుంది.

`kubectl describe pod` లో **Last State** దగ్గర exit code ఉంటుంది. ఇవి నేర్చుకుంటే చాలా ఊహించడం తప్పుతుంది:

| Code | అర్థం | మొదట ఏం చూడాలి |
|---|---|---|
| **0** | మామూలుగా పూర్తయింది | ఇది job ఆ? Server అయితే ఊరికే పూర్తవ్వకూడదు. Start command చూడండి |
| **1** | Application error తో వదిలేసింది | `--previous` తో logs |
| **126** | Command దొరికింది, కానీ run చేయలేకపోయింది | File permissions (`chmod +x`) |
| **127** | Command దొరకలేదు | `command` లో spelling తప్పు, లేదా ఆ tool image లో లేదు |
| **137** | బలవంతంగా చంపేశారు (signal 9) | ఎక్కువగా memory: `OOMKilled` కోసం చూడండి |
| **139** | Native code లో crash (signal 11) | Library versions, ఎక్కువగా GPU లేదా C++ code లో |
| **143** | మర్యాదగా ఆపమన్నారు (signal 15) | Update అప్పుడు మామూలే. లేకపోతే: ఎవరు ఆపారు? |

పెద్ద అంకెల వెనక ఒక సింపుల్ rule ఉంది: **128 కంటే ఎక్కువైతే 128 తీసేయండి, signal వస్తుంది**.

```python
import signal

def explain(code: int) -> str:
    if code == 0:
        return "finished normally"
    if code > 128:
        names = {9: "SIGKILL: killed by force, often out of memory", 11: "SIGSEGV: crashed in native code",
                 15: "SIGTERM: asked to stop"}
        return names.get(code - 128, f"ended by signal {code - 128}")
    return {126: "found the command, but may not run it", 127: "command not found"}.get(code, "the app reported an error")

for code in (0, 1, 127, 137, 143):
    print(code, explain(code))
# 0 finished normally
# 1 the app reported an error
# 127 command not found
# 137 SIGKILL: killed by force, often out of memory
# 143 SIGTERM: asked to stop
```

### A story about 137 {#a-story-about-137}

ఒక team model server కొన్ని గంటలకోసారి code 137 తో restart అవుతోంది. Memory limit ని 8 నుంచి 12 GB కి పెంచారు. ఇప్పుడు **తొమ్మిది** గంటలకోసారి restart అవుతోంది. మళ్లీ పెంచారు. ఈ పద్ధతిలో తప్పేంటి?

Memory పెంచితే **ఎక్కువసేపు** పడుతోంది అంతే అంటే, app లో **memory leak** ఉంది: ఏదో పోగుచేస్తూనే ఉంది, వదలట్లేదు. Memory graph చూడండి. మెట్లలా నిలకడగా పైకి వెళ్లే line అంటే leak, ఏ limit పెట్టినా చాలదు. Loading అప్పుడు ఒక్కసారి ఎగిరి తర్వాత సమానంగా ఉండే line అంటే, limit పెంచితే చాలు. అదే exit code, పూర్తిగా వేరే రెండు పరిష్కారాలు.

137 కి ఇంకో అనుమానితుడు కూడా ఉన్నాడు: ఓపిక లేని **liveness probe**. Probe fail అయితే Kubernetes container ని ఆపమంటుంది, సమయానికి ఆగకపోతే అదే signal 9 తో చంపేస్తుంది. Events లో "Liveness probe failed" అని ఉంటుంది. అందుకే memory ని తిట్టే ముందు events చదవండి.

---

## 3. "My Service Doesn't Answer" {#3-my-service-doesnt-answer}

> **ఒక్క మాటలో:** request వెళ్లే దారిలో ఒక్కో station చూసుకుంటూ వెళ్లండి, తెగిన చోటు దొరికేదాకా.

Request దారిలో చాలా stations ఉంటాయి:

```text
user ──► DNS ──► Ingress / Gateway ──► Service ──► Pod ──► your app
                                          │
                              finds Pods by their LABELS
```

**లోపలి నుంచి** మొదలుపెట్టి బయటికి రండి. App పనిచేస్తుంటే, user వైపు ఒక station జరగండి:

```bash
# 1. Does the app answer inside its own Pod's network?
kubectl port-forward pod/model-api-7d9f 8080:8000 -n shop     # then open http://localhost:8080/health

# 2. Does the Service know any Pods?
kubectl get endpointslices -n shop -l kubernetes.io/service-name=model-api

# 3. Does the Service answer from inside the cluster?
kubectl run test --rm -it --image=busybox:1.36 -n shop -- wget -qO- http://model-api:80/health
```

**ఎక్కువ problems step 2 లోనే దొరుకుతాయి.** Endpoints లేని Service అంటే, ఎవరూ ఎత్తని phone number. మామూలుగా రెండు కారణాలు:

1. **Labels కలవట్లేదు.** Endpoints list ఖాళీగా ఉంటుంది. Service `app: model-api` కోసం వెతుకుతోంది, Pods దగ్గర `app: model_api` ఉంది. ఒక్క అక్షరం, ఎక్కడా ఒక్క error message కూడా ఉండదు.
2. **Pods ready గా లేవు.** Addresses list లో ఉంటాయి, కానీ `-o yaml` తో చూస్తే `ready: false`. Readiness probe fail అవుతోంది, అందుకే Kubernetes కావాలనే వాటికి traffic పంపట్లేదు.

Service తన Pods ని ఎలా వెతుక్కుంటుందో చూడండి. అది labels పోల్చడం మాత్రమే:

```python
def find_pods(selector: dict, pods: list[dict]) -> list[str]:
    return [p["name"] for p in pods
            if p["ready"] and all(p["labels"].get(k) == v for k, v in selector.items())]

pods = [
    {"name": "api-1", "labels": {"app": "model-api", "version": "v1"}, "ready": True},
    {"name": "api-2", "labels": {"app": "model-api", "version": "v2"}, "ready": False},
    {"name": "api-3", "labels": {"app": "model_api", "version": "v2"}, "ready": True},
]
print(find_pods({"app": "model-api"}, pods))                    # ['api-1']
print(find_pods({"app": "model-api", "version": "v2"}, pods))   # []
```

మూడు Pods నడుస్తున్నాయి, ఒక్కదానికే traffic వస్తోంది. రెండోది ready కాదు, మూడోదాని label లో spelling తప్పు. `kubectl get pods` లో మొదటి చూపులో మూడూ బాగానే కనిపిస్తాయి.

### The other usual suspects {#the-other-usual-suspects}

| కనిపించేది | ఇది చూడండి |
|---|---|
| "connection refused" | Port. Service `targetPort`, మీ app నిజంగా వింటున్న port ఒకటేనా? |
| Port-forward తో పనిచేస్తుంది, Service ద్వారా పనిచేయదు | App `0.0.0.0` బదులు `127.0.0.1` మీద వింటోంది |
| Time out, అసలు జవాబే లేదు | NetworkPolicy ఆపుతోంది |
| "could not resolve host" | పేరు. వేరే namespace నుంచి అయితే `model-api.shop` కావాలి |
| Ingress నుంచి 503 | Service వెనక ready Pods లేవు |

రెండో line అందరినీ ఒకసారి తికమక పెడుతుంది. `127.0.0.1` అంటే "ఈ machine నుంచి మాత్రమే", Pod లోపల అయితే ఆ Pod మాత్రమే. Port-forward లోపలి నుంచి connect అవుతుంది, అందుకే పనిచేస్తుంది. మిగతా అందరూ తాళం వేసిన తలుపు బయట నిలబడ్డారు.

---

## 4. Looking Inside a Container That Has No Shell {#4-looking-inside-a-container-that-has-no-shell}

> **ఒక్క మాటలో:** debugging tools ని మీ image లో పెట్టకండి. కావాల్సినప్పుడు వెంట తెచ్చుకోండి.

Docker page లో shell లేని చిన్న, safe images కట్టారు. Security కి మంచిది, కానీ ఇప్పుడు `kubectl exec ... -- sh` పనిచేయదు. దీనికి జవాబు **ephemeral container**: మీ tools అన్నిటితో, నడుస్తున్న Pod లో చేరే రెండో తాత్కాలిక container.

```bash
# Join a running Pod, and see the processes of the "api" container
kubectl debug -it model-api-7d9f -n shop --image=busybox:1.36 --target=api

# The Pod crashes too fast? Make a copy that starts a shell instead of the app
kubectl debug model-api-7d9f -n shop -it --copy-to=api-debug --container=api -- sh

# Look at the machine itself (its files are under /host)
kubectl debug node/gpu-node-7 -it --image=ubuntu
```

సొంత toolbox తో వచ్చే car mechanic ని ఊహించుకోండి. ఎప్పుడైనా అవసరం పడుతుందేమో అని ఏడాదంతా car వెనక మొత్తం workshop పెట్టుకుని తిరగరు కదా.

రెండు గుర్తుపెట్టుకోండి. ఒకటి, తర్వాత **copies ని delete చేయండి** (`kubectl delete pod api-debug -n shop`), ఎందుకంటే అవి నడుస్తూనే ఉంటాయి, డబ్బు ఖర్చవుతుంది. రెండు, node ని debug చేయడం చాలా శక్తివంతమైనది: ఆ machine లో ఉన్నదంతా కనిపిస్తుంది. నిజమైన company లో కొద్దిమందికే ఆ అనుమతి ఉండాలి, చేసినప్పుడల్లా log అవ్వాలి.

---

## 5. When the Node Is the Patient {#5-when-the-node-is-the-patient}

> **ఒక్క మాటలో:** చాలా వేరే వేరే apps ఒకేసారి fail అయితే, apps ని చూడటం ఆపండి. Machine ని చూడండి.

```bash
kubectl get nodes                          # anything that isn't "Ready"?
kubectl describe node gpu-node-7           # read "Conditions" and "Allocated resources"
```

| Condition | అర్థం | మామూలుగా సాయపడేది |
|---|---|---|
| `NotReady` | Node నుంచి కబురు లేదు | Machine, దాని network, kubelet చూడండి |
| `DiskPressure` | Disk దాదాపు నిండింది | పాత images, logs. 15 GB AI images disk ని తొందరగా నింపేస్తాయి |
| `MemoryPressure` | Memory దాదాపు అయిపోయింది | Memory limits లేని Pods |
| `PIDPressure` | Processes మరీ ఎక్కువ | ఒక app loop లో processes మొదలుపెడుతోంది |

Node మీద ఒత్తిడి పెరిగితే Kubernetes Pods ని బయటికి పంపడం మొదలుపెడుతుంది. దీన్ని **eviction** అంటారు. అడిగినదానికంటే ఎక్కువ వాడుతున్నవి ముందు వెళ్తాయి. నిజాయితీగా `requests` రాయడానికి ఇది ఇంకో కారణం.

### Taking a node out of service, politely {#taking-a-node-out-of-service-politely}

```bash
kubectl cordon gpu-node-7                                              # no new Pods here
kubectl drain gpu-node-7 --ignore-daemonsets --delete-emptydir-data    # move the others away
# ... repair, update, restart ...
kubectl uncordon gpu-node-7                                            # open for business again
```

మీ service కి రెండు copies ఉన్నాయి, రెండూ ఈ node మీదే ఉన్నాయి అనుకోండి. అప్పుడు `drain` మీ service మొత్తాన్ని ఆపేస్తుంది. **PodDisruptionBudget** దీన్ని ఆపుతుంది:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: model-api
  namespace: shop
spec:
  minAvailable: 1              # during maintenance, at least one must stay up
  selector:
    matchLabels:
      app: model-api
```

ఇప్పుడు వేరే చోట ఇంకోటి నడిచేదాకా `drain` ఆగుతుంది. కానీ దీనికి రివర్స్ తప్పు కూడా చేయకండి: **ఒక్క** copy, `minAvailable: 1` ఉంటే ఆ node ని **ఎప్పటికీ** drain చేయలేరు, తర్వాతి cluster upgrade గంటల తరబడి ఆగిపోతుంది. Budget కావాలంటే కనీసం రెండు copies నడపండి.

---

## 6. Custom Resources: Your Own Kubernetes Objects {#6-custom-resources-your-own-kubernetes-objects}

> **ఒక్క మాటలో:** CRD అంటే Kubernetes కి కొత్త పదం నేర్పడం.

Kubernetes కి `Pod`, `Service`, `Deployment` లాంటి పదాలు తెలుసు. కానీ మీ data scientists ఈ పదాల్లో ఆలోచించరు. వాళ్లు అనుకునేది: "నాకు `fraud-v3` model కావాలి, రెండు copies." సరిగ్గా అదే రాయగలిగితే బాగుంటుంది కదా?

```yaml
apiVersion: ml.example.com/v1
kind: ModelServer
metadata:
  name: fraud
  namespace: shop
spec:
  model: fraud-v3
  replicas: 2
```

రాయొచ్చు. **CustomResourceDefinition (CRD)** ఆ కొత్త పదాన్ని Kubernetes కి నేర్పుతుంది:

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: modelservers.ml.example.com      # always <plural>.<group>
spec:
  group: ml.example.com
  scope: Namespaced
  names:
    plural: modelservers
    singular: modelserver
    kind: ModelServer
    shortNames: [ms]
  versions:
    - name: v1
      served: true
      storage: true
      subresources:
        status: {}
      schema:
        openAPIV3Schema:
          type: object
          required: [spec]
          properties:
            spec:
              type: object
              required: [model]
              properties:
                model:
                  type: string
                replicas:
                  type: integer
                  minimum: 0
                  maximum: 10
                  default: 1
            status:
              type: object
              properties:
                ready:
                  type: integer
```

`kubectl apply` తర్వాత `kubectl get ms` మిగతా commands లాగే పనిచేస్తుంది. ఎవరైనా `replicas: 500` అని రాస్తే Kubernetes ఒప్పుకోదు, ఎందుకంటే schema లో maximum 10 అని ఉంది.

ఈ course లో ఇప్పటికే చాలా CRDs చూశారు, గమనించి ఉండకపోవచ్చు. Argo CD `Application`, KServe `InferenceService`, Prometheus `ServiceMonitor` అన్నీ custom resources ఏ.

**కానీ ఒకటి లేదు.** ఇప్పుడు `ModelServer` తయారుచేస్తే, అది save అవుతుంది, అంతే, ఏమీ జరగదు. అది ఏ వంటవాడూ చదవని order slip. మనకి వంటవాడు కావాలి.

---

## 7. Operators: The Cook Who Reads the Orders {#7-operators-the-cook-who-reads-the-orders}

> **ఒక్క మాటలో:** operator అంటే కోరికని, నిజాన్ని మళ్లీ మళ్లీ పోల్చి, తేడాని సరిచేసే program.

**Operator** = CRD + దాని మీద పనిచేసే program (**controller**). పోయిన page లో ఈ ఆలోచన చూశారు: **reconciliation loop**. ఇందులో మాయ ఏమీ లేదని తెలియడానికి, మామూలు Python లో ఒకటి కడదాం:

```python
wishes = {"fraud": {"model": "fraud-v3", "replicas": 2}}     # what people asked for
running = {}                                                 # what really exists

def reconcile(name: str) -> str:
    """Compare wish and reality for ONE object, and do what's needed."""
    wish, real = wishes.get(name), running.get(name)
    if wish is None:
        return f"deleted {name}" if running.pop(name, None) else "nothing to do"
    if real == wish:
        return "nothing to do"
    running[name] = dict(wish)
    return f"created {name}" if real is None else f"updated {name}: {real} -> {wish}"

print(reconcile("fraud"))               # created fraud
print(reconcile("fraud"))               # nothing to do
wishes["fraud"]["replicas"] = 3
print(reconcile("fraud"))               # updated fraud: {'model': 'fraud-v3', 'replicas': 2} -> {'model': 'fraud-v3', 'replicas': 3}
running.clear()                         # somebody deletes it by hand!
print(reconcile("fraud"))               # created fraud
del wishes["fraud"]
print(reconcile("fraud"))               # deleted fraud
```

నాలుగో call చూడండి. ఏదో delete అయిందని operator కి ఎవరూ చెప్పలేదు. అది పోల్చింది, తేడా కనిపించింది, సరిచేసింది. జనం **self-healing** అనేది ఇదే.

రెండో call కూడా చూడండి: మళ్లీ నడిపినా నష్టం లేదు. దీన్ని **idempotent** అంటారు, operators కి అన్నిటికంటే ముఖ్యమైన rule ఇదే. ఒకే object కోసం ఈ loop వందసార్లు నడవొచ్చు, ఉదాహరణకి restart తర్వాత. ప్రతిసారీ ఇంకో Deployment తయారైతే పెద్ద గందరగోళమే.

### A real one in Python {#a-real-one-in-python}

నిజమైన projects లో గమనించడం, మళ్లీ ప్రయత్నించడం లాంటివి మీరే రాయరు. Go లో **Kubebuilder** వాడతారు. Python లో **Kopf** తో మొదలుపెట్టడం సులువు:

```python
import kopf
from kubernetes import client, config

config.load_incluster_config()

def deployment(name, spec):
    labels = {"app": name}
    return {"metadata": {"name": name}, "spec": {
        "replicas": spec["replicas"], "selector": {"matchLabels": labels},
        "template": {"metadata": {"labels": labels}, "spec": {"containers": [
            {"name": "server", "image": f"registry.example.com/models/{spec['model']}:1"}]}}}}

@kopf.on.create("ml.example.com", "v1", "modelservers")
@kopf.on.update("ml.example.com", "v1", "modelservers")
@kopf.on.resume("ml.example.com", "v1", "modelservers")     # also after the operator restarts
def ensure(name, namespace, spec, **_):
    body = deployment(name, spec)
    kopf.adopt(body)                     # delete the Deployment together with the ModelServer
    api = client.AppsV1Api()
    try:
        api.create_namespaced_deployment(namespace, body)
    except client.ApiException as error:
        if error.status != 409:          # 409 = it already exists, so update it instead
            raise
        api.patch_namespaced_deployment(name, namespace, body)
```

ముప్పై lines, ఇక మీ data scientists `kind: ModelServer` అని రాయొచ్చు. Kopf గమనిస్తుంది, errors తర్వాత మళ్లీ ప్రయత్నిస్తుంది, ఏం చేసిందో గుర్తుపెట్టుకుంటుంది. మన చిన్న loop కి, దీనికి ఒక నిజాయితీ తేడా: ఇది `ModelServer` మారినప్పుడు స్పందిస్తుంది. ఎవరైనా **Deployment** ని చేతితో delete చేస్తే, తర్వాతి మార్పు లేదా restart దాకా దానికి తెలియదు. అందుకు, అప్పుడప్పుడు check చేసే timer (`@kopf.timer`) కలపాలి.

### Should you write one? {#should-you-write-one}

మామూలుగా మొదటి అడుగుగా కాదు. Operator అంటే మీరు test చేయాల్సిన, update చేయాల్సిన, రాత్రి బాగుచేయాల్సిన program.

| పరిస్థితి | మంచి ఎంపిక |
|---|---|
| అదే YAML, వేరే values తో కావాలి | Helm chart |
| Database, certificates, model serving కావాలి | ఇప్పటికే ఉన్న operator: CloudNativePG, cert-manager, KServe |
| ఎవరో ఒకరు ప్రతి వారం అవే పది steps, సరైన వరుసలో, మధ్యలో check చేస్తూ చేతితో చేస్తున్నారు | **ఇప్పుడు** operator కి విలువ ఉంది |

మీ operator కి కావాల్సిన permissions మాత్రమే ఇవ్వండి. మొదటి రోజు సులువు అని చాలావాటికి cluster మొత్తం మీద హక్కులు ఇచ్చేస్తారు. అప్పుడు ఒక్క bug, లేదా ఒక్క attacker, cluster మొత్తాన్ని చేతిలో పెట్టుకుంటాడు.

---

## 8. Backups: Getting Everything Back {#8-backups-getting-everything-back}

> **ఒక్క మాటలో:** Git దగ్గర మీ plans ఉన్నాయి. మీ data లేదు.

"మేం GitOps వాడతాం, backups అక్కర్లేదు." ఇది సగం నిజం. ఈ రాత్రి cluster మాయమైతే ఏం తిరిగి కట్టగలరో చూద్దాం:

| ఏంటి | Git లో ఉందా? | కావాల్సింది |
|---|---|---|
| Deployments, Services, CRDs | ఉంది | Git, test చేసిన script |
| Secrets | ఎప్పుడూ ఉండకూడదు | Cluster బయట secrets manager |
| Disks మీద databases, vector databases | **లేదు** | నిజమైన backup |
| Model files | లేదు | Versions ఉన్న object storage |
| ఎవరికి ఏ అనుమతి | ఉంటే మంచిది | Git లో RBAC |

దీనికి **Velero** అనే open-source tool ని చాలామంది వాడతారు. Kubernetes objects దాచి, disks కి snapshots తీస్తుంది:

```bash
velero backup create shop-before-upgrade --include-namespaces shop
velero schedule create shop-nightly --schedule "0 2 * * *" --include-namespaces shop
velero restore create --from-backup shop-before-upgrade
```

Databases గురించి ఒక హెచ్చరిక: database రాస్తున్నప్పుడు తీసిన disk snapshot పాడై ఉండొచ్చు, కళ్లు మూసినప్పుడు తీసిన photo లాగా. Database సొంత backup tool వాడండి, లేదా ఒక్క క్షణం దాన్ని ఆపండి.

### Two numbers to agree on {#two-numbers-to-agree-on}

- **RPO**: ఎంత data పోయినా పర్వాలేదు? రోజూ రాత్రి backup అయితే, 24 గంటల దాకా.
- **RTO**: తిరిగి రావడానికి ఎంతసేపు పట్టొచ్చు?

వ్యాపారం వాళ్లని అడగండి, ఒక్కరే నిర్ణయించకండి. తర్వాత **restore ని practise చేయండి**, ఏడాదికి కనీసం రెండుసార్లు, ఖాళీ cluster లో, గడియారం పెట్టుకుని. మొదటిసారి చేసే teams కి దాదాపు ఎప్పుడూ ఏదో ఒకటి లేదని తెలుస్తుంది: ఒక password, ఒక DNS entry, లేదా steps వరుస తెలిసిన ఆ ఒక్క మనిషి. ప్రశాంతమైన మంగళవారం అది తెలిస్తే ఎంతో మేలు.

---

## 9. Practice: Break It Yourself {#9-practice-break-it-yourself}

Troubleshooting గురించి చదవడం అంటే ఈత గురించి చదవడం లాంటిది. Local cluster తయారుచేసి, ఏదైనా చిన్న app పెట్టి, కావాలనే పాడుచేయండి. బాగుచేసే ముందు ఏం **కనిపించిందో** రాసుకోండి:

1. తప్పు image tag రాయండి. *(ఏ message, ఎక్కడ?)*
2. Service selector లో ఒక్క అక్షరం మార్చండి. *(ఎక్కడైనా error ఉందా?)*
3. Memory limit ని `10Mi` పెట్టండి. *(ఏ exit code?)*
4. 100 CPUs అడగండి. *(ఏ state, ఎందుకో ఎవరు చెప్తారు?)*
5. Readiness probe ని లేని path కి పెట్టండి. *(Pod నడుస్తోందా? Traffic వస్తోందా?)*
6. Section 6 లోని `ModelServer` ని `replicas: 500` తో తయారుచేయండి.

ఒక్కోటి మూడు నిమిషాల్లోపు కనిపెట్టగలిగితే, మీ మొదటి నిజమైన on-call రాత్రికి మీరు ready.

### Letting AI help {#letting-ai-help}

మీరు ఎప్పుడూ చూడని event ని వివరించడంలో assistant బాగా సాయపడుతుంది. `describe` output ఇవ్వండి, కానీ ముందు పేర్లు, addresses, రహస్యాలు తీసేయండి. వరుస మర్చిపోకండి: ముందు ఏం తప్పో **మీరు** చెప్పండి, తర్వాత అడగండి. లేకపోతే నేర్చుకునేది assistant, మీరు కాదు. Week 11 లో ఈ రుజువుల్ని తనే పోగుచేసే దాన్ని కడతారు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **State → events → logs** | ఎక్కువ problems ని తీర్చే వరుస |
| **`--previous`** | కొత్తది కాదు, crash అయిన container ని చూపిస్తుంది |
| **128 పైన exit code** | 128 తీసేస్తే signal: 137 అంటే బలవంతంగా చంపడం |
| **Endpoints** | ఖాళీ list అంటే labels తప్పు. `ready: false` అంటే probe fail |
| **`kubectl debug`** | Tools వెంట తెచ్చుకోండి, image చిన్నగా ఉంచండి |
| **Cordon, drain, PDB** | Users కి ఇబ్బంది లేకుండా machine బాగుచేయడం |
| **CRD** | Kubernetes కి కొత్త పదం |
| **Operator** | ఆ పదాన్ని నిజం చేసే loop |
| **RPO, RTO** | ఎంత పోయినా పర్వాలేదు, ఎంతసేపు పట్టొచ్చు |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ఊహించకండి, cluster ని అడగండి. దానికి దాదాపు ఎప్పుడూ జవాబు తెలుసు, ఎక్కడో రాసి కూడా పెట్టింది.**

తర్వాత **Observability & Monitoring** లో వీటన్నిటి లోపల ఏం జరుగుతోందో ఎలా చూడాలో నేర్చుకుందాం: metrics, logs, traces, dashboards, ఇంకా ఏదైనా తప్పు జరిగితే, వీలైతే users కంటే ముందే, మీకు చెప్పే alerts.
