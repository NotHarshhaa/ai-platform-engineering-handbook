---
title: "Building a DevOps AI Assistant"
description: "Incidents ని వెతికే assistant మీరే కట్టడం: చూసే tools, MCP server, safe Kubernetes permissions, chat లో అనుమతి, పాత incidents తో పరీక్ష."
weight: 105
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Operations కోసం assistants గురించి ఈ వారం చాలా చదివారు. ఇప్పుడు మీరే ఒకటి కడతారు. చివరికి team chat లో "Checkout ఎందుకు slow గా ఉంది?" అని రాస్తే, రుజువులతో జవాబు, బాగుచేయడానికి ఒక button వస్తాయి.

మొదటి వారంలో ఉన్న మంచి కొత్త colleague ని ఊహించుకోండి. చుట్టూ చూస్తారు, logs చదువుతారు, ప్రశ్నలు అడుగుతారు. వాళ్ల దగ్గర అన్ని తాళాలూ **ఉండవు**. ఏదైనా restart చేయాలనిపిస్తే మీ దగ్గరికి వచ్చి "ఇందుకని నేను ఇలా చేద్దామనుకుంటున్నా. సరేనా?" అంటారు. తర్వాత వాళ్లు ఏం చేశారో మీరు చూడొచ్చు. మనకి కావాల్సిన assistant సరిగ్గా అలాంటిదే.

| Step | ఏం కడతాం | ఎందుకు |
|---|---|---|
| 1–2 | **చూసే** tools | Facts లేకపోతే model ఊహిస్తుంది అంతే |
| 3 | MCP server | అప్పుడు ప్రతి AI app మీ tools వాడుకోగలదు |
| 4 | Loop, model లేకుండా test చేసింది | ఉచితం, మళ్లీ మళ్లీ చేయొచ్చు |
| 5 | Cluster లో నిజమైన permissions | Prompt రక్షణ కాదు |
| 6 | Chat లో అనుమతి | మనిషి సరే అంటేనే బాగుచేయడం |
| 7 | పాత incidents తో పరీక్ష | అది ఎంత మంచిదో తెలియాలి |
| 8–9 | Ready-made tools, ఒక plan | అన్నీ మీరే కట్టక్కర్లేదు |

Python, `mcp` package చాలు. నిజమైన cluster బదులు, అందరికీ ఒకే results రావడానికి, చిన్న కల్పిత cluster వాడుతున్నాం.

---

## 1. Tools That Return Facts {#1-tools-that-return-facts}

> **ఒక్క మాటలో:** ఒక్కో tool ఒక్క ప్రశ్నకి, కొన్ని lines లో జవాబు చెప్తుంది.

```python
from datetime import datetime, timedelta
from mcp.server.mcpserver.exceptions import ToolError

NOW = datetime(2026, 3, 12, 14, 30)
CHANGES = [
    {"at": NOW - timedelta(minutes=28), "service": "payments", "what": "release v2.14 (was v2.13)"},
    {"at": NOW - timedelta(hours=30), "service": "search", "what": "release v5.2 (was v5.1)"},
]
PODS = {
    "payments": [{"name": "payments-1", "ready": False, "restarts": 9, "reason": "CrashLoopBackOff"},
                 {"name": "payments-2", "ready": True, "restarts": 0, "reason": ""}],
    "search": [{"name": "search-1", "ready": True, "restarts": 0, "reason": ""}],
}
LOGS = {"payments": ["INFO started"] + ['ERROR column "currency_code" does not exist'] * 340, "search": ["INFO ok"]}

def known(service: str) -> None:
    if service not in PODS:
        raise ToolError(f"Unknown service {service}. Known services: {', '.join(PODS)}")

def recent_changes(hours: int = 2) -> list[str]:
    """What changed in the last hours? Ask this FIRST in every incident."""
    recent = [c for c in CHANGES if NOW - c["at"] <= timedelta(hours=min(hours, 72))]
    return [f"{c['at']:%H:%M} {c['service']}: {c['what']}" for c in recent] or ["no changes"]

def pod_status(service: str) -> str:
    """How many Pods of a service are ready, and why are the others not?"""
    known(service)
    pods = PODS[service]
    bad = [f"{p['name']}: {p['reason']}, {p['restarts']} restarts" for p in pods if not p["ready"]]
    return f"{len(pods) - len(bad)} of {len(pods)} ready. " + "; ".join(bad)

def top_errors(service: str) -> list[str]:
    """The most frequent errors of a service, with their number."""
    known(service)
    errors = [line for line in LOGS[service] if line.startswith("ERROR")]
    counts = sorted({e: errors.count(e) for e in errors}.items(), key=lambda kv: -kv[1])
    return [f"{n}x {text}" for text, n in counts[:3]] or ["no errors"]

print(recent_changes())          # ['14:02 payments: release v2.14 (was v2.13)']
print(pod_status("payments"))    # 1 of 2 ready. payments-1: CrashLoopBackOff, 9 restarts
print(top_errors("payments"))    # ['340x ERROR column "currency_code" does not exist']
```

Model కి ఈ tools ఎందుకు మంచివో చూడండి:

- **చిన్న జవాబులు.** 340 log lines ఒకటి అయ్యాయి. Model కి వెంటనే పోలిక కనిపిస్తుంది.
- **సాయపడే errors.** "payments" బదులు "payment" అడిగితే, సరైన పేర్ల list వస్తుంది, తనని తాను సరిచేసుకోగలదు.
- **హద్దులు లోపలే.** మూడేళ్ల చరిత్ర అడిగితే `min(hours, 72)` ఆపుతుంది.
- **Description లో అనుభవం ఉంది.** "Ask this FIRST" అనేది చాలా incidents చూసినవాళ్ల సలహా.

నిజమైన system లో `pod_status` Kubernetes API ని పిలుస్తుంది, `top_errors` Loki ని లేదా Elasticsearch ని అడుగుతుంది. బయటికి కనిపించేది మాత్రం ఇలాగే ఉంటుంది.

---

## 2. Which Tools Should It Have? {#2-which-tools-should-it-have}

> **ఒక్క మాటలో:** చూసేవి ఐదింటితో మొదలుపెట్టండి, మార్చేవి ఒక్కటీ వద్దు.

| Tool | జవాబు ఎక్కడి నుంచి |
|---|---|
| `recent_changes` | Argo CD, GitHub, feature flags |
| `pod_status` | Kubernetes |
| `top_errors` | మీ log system |
| `compare_with_last_week` | Prometheus |
| `find_runbook` | మీ documentation (RAG, Week 7) |

ఒక్క tool మాత్రమే ఇద్దామనిపిస్తుంది: `run_kubectl(command)`. అది అన్నీ చేయగలదు! Problem కూడా అదే. అన్నీ delete కూడా చేయగలదు, జవాబులు పొడవుగా ఉంటాయి, ఏం వస్తుందో ముందే check చేయలేరు. స్పష్టమైన పేర్లున్న ఐదు చిన్న tools safe, **ఇంకా** మంచి జవాబులు ఇస్తాయి.

---

## 3. Make It an MCP Server {#3-make-it-an-mcp-server}

> **ఒక్క మాటలో:** ఇంకొన్ని lines చాలు, మీ company లో ప్రతి AI app ఈ tools వాడుకోగలదు.

AI tools కి అందరూ వాడే plug అయిన **MCP** గురించి Week 9 లో నేర్చుకున్నారు. మన functions దానికి ready గా ఉన్నాయి:

```python
from mcp.server import MCPServer

server = MCPServer("devops-assistant")
for tool in (recent_changes, pod_status, top_errors):
    server.tool()(tool)          # name, parameters and description come from the function itself

# if __name__ == "__main__":
#     server.run()
```

AI అసలు లేకుండానే దీన్ని test చేయొచ్చు. అదే program లో ఉన్న client నేరుగా పిలుస్తుంది:

```python
import asyncio
from mcp import Client

async def try_it():
    async with Client(server) as client:
        tools = await client.list_tools()
        print([t.name for t in tools.tools])
        answer = await client.call_tool("pod_status", {"service": "payments"})
        print(answer.content[0].text)
        wrong = await client.call_tool("pod_status", {"service": "payment"})
        print(wrong.is_error, "Known services" in wrong.content[0].text)

asyncio.run(try_it())
# ['recent_changes', 'pod_status', 'top_errors']
# 1 of 2 ready. payments-1: CrashLoopBackOff, 9 restarts
# True True
```

Error అంటే crash కాదని చివరి line చూపిస్తుంది. అది జవాబు లాగా model కి తిరిగి వెళ్తుంది, model సరైన పేరుతో మళ్లీ ప్రయత్నించగలదు.

అందుకే section 1 లో మామూలు `ValueError` కాకుండా `ToolError` వాడాం. `ToolError` లో ఉన్న text ని MCP పంపిస్తుంది. మిగతా ఏ exception అయినా model కి "Error executing tool" అని మాత్రమే కనిపిస్తుంది, ఎందుకంటే అసలు message లో లోపలి విషయం ఏదైనా ఉండొచ్చు, address లో password లాంటిది. అంటే ఏ errors ని model చదవొచ్చో మీరే, తెలిసి నిర్ణయిస్తారు.

ఇప్పుడు దీన్ని మీ coding assistant కి, chat bot కి, లేదా మీ సొంత agent కి కలపొచ్చు. అన్నీ అవే tools, అవే హద్దులతో వాడతాయి. ఒకటి మెరుగుపరిస్తే అందరికీ లాభం.

---

## 4. The Loop, Without a Model {#4-the-loop-without-a-model}

> **ఒక్క మాటలో:** మీ code పనిచేస్తోందో లేదో scripted model చూపిస్తుంది. నిజమైనది తర్వాత.

Agent loop Week 8 లో చూశారు. ఇక్కడ మళ్లీ, వీలైనంత చిన్నగా, step limit తో, ప్రతి call record తో:

```python
TOOLS = {f.__name__: f for f in (recent_changes, pod_status, top_errors)}

def investigate(question: str, model, max_steps: int = 6) -> dict:
    notes, record = [f"Question: {question}"], []
    for _ in range(max_steps):
        step = model(notes)
        if "answer" in step:
            return {"answer": step["answer"], "record": record}
        name, args = step["tool"], step.get("args", {})
        try:
            result = TOOLS[name](**args) if name in TOOLS else f"There's no tool called {name}"
        except ToolError as error:
            result = f"Error: {error}"
        record.append((name, args))
        notes.append(f"{name}({args}) -> {result}")
    return {"answer": "I couldn't find it. Please take over.", "record": record}

def scripted(*steps):
    remaining = iter(steps)
    return lambda notes: next(remaining)

fake = scripted(
    {"tool": "recent_changes"},
    {"tool": "pod_status", "args": {"service": "payments"}},
    {"tool": "top_errors", "args": {"service": "payments"}},
    {"answer": {"cause": "payments v2.14", "evidence": ["released 14:02", "340 database errors"],
                "suggest": {"action": "rollback", "service": "payments", "to": "v2.13"}}},
)
result = investigate("Why is checkout failing?", fake)
print(len(result["record"]), "tools used, cause:", result["answer"]["cause"])
# 3 tools used, cause: payments v2.14
```

Steps అయిపోతే "please take over" అంటుంది, ఏదీ కల్పించదు. Incident లో, 20 సెకన్ల తర్వాత వచ్చే నిజాయితీ "నాకు తెలియదు" చాలా విలువైనది. మీ సమయం పోలేదు, తప్పు దారిలో పంపలేదు.

నిజమైన model కోసం `scripted(...)` బదులు, Week 8 లో చేసినట్టు మీ provider ని పిలిచి tool descriptions ఇచ్చే function పెట్టండి. Format లో **evidence** తప్పనిసరి చేయండి. రుజువులు లేని జవాబుని మీ code తిరస్కరించాలి.

---

## 5. Permissions: What the Cluster Allows {#5-permissions-what-the-cluster-allows}

> **ఒక్క మాటలో:** "దయచేసి ఏదీ delete చేయకు" కాదు, "నువ్వు చేయలేవు".

Prompt లో ఏం రాసినా, model తప్పుగా అర్థం చేసుకోవచ్చు, లేదా ఒక log line దాన్ని మోసం చేయొచ్చు (Week 12). అందుకే నిజమైన హద్దు cluster లో ఉండాలి. Assistant కి కొన్ని మాత్రమే చదవగలిగే సొంత **ServiceAccount** ఇవ్వండి:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: devops-assistant
  namespace: ops
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: devops-assistant-read
rules:
  - apiGroups: [""]
    resources: [pods, pods/log, events, services, nodes]
    verbs: [get, list]
  - apiGroups: [apps]
    resources: [deployments, replicasets, statefulsets]
    verbs: [get, list]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: devops-assistant-read
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: devops-assistant-read
subjects:
  - kind: ServiceAccount
    name: devops-assistant
    namespace: ops
```

ఇందులో **లేనివే** ముఖ్యం: `secrets` లేదు, `configmaps` లేదు (జనం అక్కడ passwords దాచడం ఇష్టపడతారు), `delete` లేదు, `exec` లేదు. తర్వాత check చేయండి. ఊరికే నమ్మకండి:

```bash
kubectl auth can-i list pods --as=system:serviceaccount:ops:devops-assistant -A          # yes
kubectl auth can-i get secrets --as=system:serviceaccount:ops:devops-assistant -A        # no
kubectl auth can-i delete pods --as=system:serviceaccount:ops:devops-assistant -A        # no
```

ఈ మూడు lines ని మీ CI లో పెట్టండి. ఎవరైనా "ఒక్క నిమిషంలో" హక్కులు పెంచేస్తే మీకు తెలుస్తుంది.

**మరి logs సంగతి?** వాటిలో customers పేర్లు, email addresses ఉండొచ్చు. Model చూడకముందే, **tool లోపలే** వాటిని శుభ్రం చేయండి. పోయిన page లోని cleaning function ఇక్కడ కూడా పనిచేస్తుంది.

---

## 6. Approval in the Chat {#6-approval-in-the-chat}

> **ఒక్క మాటలో:** assistant request రాస్తుంది. మనిషి button నొక్కుతారు. పని చేసేది వేరే code.

Team chat నుంచే పనిచేయడాన్ని **ChatOps** అంటారు. ఏం జరుగుతోందో అందరికీ కనిపిస్తుంది, చరిత్ర తనంతట తానే రాసుకుంటుంది. Request ఇలా ఉండొచ్చు:

```text
🤖 Checkout is failing for 12% of customers since 14:03.
   Cause (probably): payments v2.14, released at 14:02
   Evidence: 340 × 'column "currency_code" does not exist' · 1 of 2 Pods keeps crashing
   Suggestion: roll back payments to v2.13           [ Approve ]   [ Reject ]
```

Button సింపుల్ గా కనిపిస్తుంది, కానీ దాని వెనక నాలుగు గొయ్యిలు ఉన్నాయి. ఎవరు నొక్కొచ్చు? గంట తర్వాత కూడా చెల్లుతుందా? రెండుసార్లు నొక్కొచ్చా? చూపించింది, చేసేది **సరిగ్గా** ఒకటేనా?

```python
import hashlib, json, secrets

class Approvals:
    def __init__(self, approvers: set[str], actions: set[str], minutes: int = 10):
        self.approvers, self.actions, self.minutes, self.open = approvers, actions, minutes, {}

    def request(self, action: dict, asked_by: str, now: datetime) -> str:
        if action["action"] not in self.actions:
            raise PermissionError(f"{action['action']} is not on the list")
        ticket = secrets.token_hex(4)
        self.open[ticket] = {"print": self.fingerprint(action), "by": asked_by, "until": now + timedelta(minutes=self.minutes)}
        return ticket

    @staticmethod
    def fingerprint(action: dict) -> str:
        return hashlib.sha256(json.dumps(action, sort_keys=True).encode()).hexdigest()

    def approve(self, ticket: str, action: dict, person: str, now: datetime) -> str:
        request = self.open.get(ticket)
        if request is None:
            return "no: unknown, or already used"
        if person not in self.approvers or person == request["by"]:
            return "no: this person may not approve it"
        if now > request["until"]:
            return "no: too old, please check again"
        if self.fingerprint(action) != request["print"]:
            return "no: this isn't what was shown"
        del self.open[ticket]                      # can be used only once
        return "yes"

gate = Approvals(approvers={"maya", "ravi"}, actions={"rollback", "restart"})
action = {"action": "rollback", "service": "payments", "to": "v2.13"}
ticket = gate.request(action, asked_by="ravi", now=NOW)

print(gate.approve(ticket, action, "tom", NOW))                          # no: this person may not approve it
print(gate.approve(ticket, action, "ravi", NOW))                         # no: this person may not approve it
print(gate.approve(ticket, {**action, "to": "v1.0"}, "maya", NOW))       # no: this isn't what was shown
print(gate.approve(ticket, action, "maya", NOW + timedelta(hours=1)))    # no: too old, please check again
print(gate.approve(ticket, action, "maya", NOW))                         # yes
print(gate.approve(ticket, action, "maya", NOW))                         # no: unknown, or already used
```

ఆరు lines ఒక్కోటి చూడండి. Rollback అడిగింది Ravi ఏ, అందుకే వాళ్లే approve చేయలేరు. Maya అనుమతి v2.13 కి మాత్రమే చెల్లుతుంది. గంట తర్వాత పరిస్థితి పూర్తిగా మారిపోయి ఉండొచ్చు, అందుకే assistant మళ్లీ చూడాలి.

`drop_table` అసలు list లోనే లేదు. దానికి button కూడా ఉండదు.

**రెండు వేరే identities.** ఆలోచించే assistant చదవగలదు అంతే. Approve అయిన పనులు చేసేది ఒక చిన్న, విసుగొచ్చే program, మార్చే హక్కు దానికి మాత్రమే. అందులో AI లేదు. అంటే పూర్తిగా మోసపోయిన assistant కూడా chat లో వింత message రాయడం తప్ప ఏమీ చేయలేదు.

---

## 7. Is It Any Good? Replay Old Incidents {#7-is-it-any-good-replay-old-incidents}

> **ఒక్క మాటలో:** మీ పాత incidents ఏ మంచి పరీక్ష, ఎందుకంటే జవాబులు మీకు తెలుసు.

20 పాత incidents తీసుకోండి. ఒక్కోదానికి, అప్పుడు tools ఏం చూపించేవో, అసలు కారణం ఏంటో దాచండి. తర్వాత assistant ని వాటి మీద పనిచేయనివ్వండి:

```python
def score(cases: list[dict], assistant) -> dict:
    right = wrong = honest = 0
    for case in cases:
        cause = assistant(case["facts"])
        if cause is None:
            honest += 1                # "I don't know"
        elif cause == case["cause"]:
            right += 1
        else:
            wrong += 1
    return {"right": right, "honest": honest, "wrong": wrong}

cases = [
    {"facts": {"release": "payments", "errors": "payments"}, "cause": "release"},
    {"facts": {"release": None, "errors": "search", "disk": 99}, "cause": "disk full"},
    {"facts": {"release": "web", "errors": "payments", "provider_down": True}, "cause": "provider"},
    {"facts": {"release": None, "errors": "web"}, "cause": "certificate"},
]

def eager(f):      # always blames the last release
    return "release" if f["release"] else "disk full"

def careful(f):    # the release must fit the service that has the errors
    if f["release"] and f["release"] == f["errors"]:
        return "release"
    if f.get("disk", 0) > 95:
        return "disk full"
    return None

print("eager  ", score(cases, eager))      # eager   {'right': 2, 'honest': 0, 'wrong': 2}
print("careful", score(cases, careful))    # careful {'right': 2, 'honest': 2, 'wrong': 0}
```

రెండూ సరైన కారణం రెండుసార్లు కనిపెట్టాయి. కానీ మొదటిది రెండుసార్లు **తప్పు** చెప్పి, అలసిపోయిన మనిషిని తప్పు దారిలో పంపుతుంది. రెండోది "నాకు తెలియదు" అంటుంది. Operations లో రెండోది ఎంతో మేలు. అందుకే సరైనవి మాత్రమే కాదు, తప్పు జవాబుల్ని ఎప్పుడూ విడిగా లెక్కపెట్టండి.

Prompt, model, లేదా tool మార్చినప్పుడల్లా ఈ పరీక్ష పెట్టండి. ప్రతి కొత్త incident తర్వాత దాన్ని కూడా కలపండి. ఏడాదిలో మీ దగ్గర market లో ఏ product ఇవ్వలేని పరీక్ష ఉంటుంది, ఎందుకంటే అది **మీ** problems తో తయారైంది.

---

## 8. Build or Use Something Ready-Made? {#8-build-or-use-something-ready-made}

> **ఒక్క మాటలో:** ముందు ready-made tools ప్రయత్నించండి. మీ company కి ప్రత్యేకమైనది మీరే కట్టండి.

| Tool | ఏంటి |
|---|---|
| **K8sGPT** | Cluster లో తెలిసిన problems వెతికి, వివరిస్తుంది |
| **HolmesGPT** | Incidents ని వెతికే open-source agent, చాలా data sources తో; CNCF Sandbox project |
| **kagent** | Custom resources గా రాసిన agents ని Kubernetes లో నడుపుతుంది; ఇదీ CNCF Sandbox project |
| **Kubernetes MCP server** | ఏ AI app కైనా cluster ని చూపిస్తుంది |

**Test** cluster లో ప్రయత్నించడానికి రెండు ఉదాహరణలు:

```bash
k8sgpt analyze                                          # problems in the cluster, without any AI
holmes ask "which pods are unhealthy, and why?"         # an agent investigates
```

`containers` project వాళ్ల Kubernetes MCP server లో read-only mode ఉంది, దాన్ని configuration file లో పెడతారు:

```toml
# config.toml, used with: kubernetes-mcp-server --config config.toml
read_only = true
toolsets = ["core"]
```

దీన్ని section 5 లోని ServiceAccount **తో కలిపి** వాడండి. ఆ setting tool చేసే తప్పుల నుంచి కాపాడుతుంది. మిగతా అన్నిటి నుంచి cluster permissions కాపాడతాయి. ఈ projects వేగంగా మారుతుంటాయి, అందుకే command copy చేసే ముందు ఇప్పటి documentation చూడండి.

Ready-made tools కి Kubernetes తెలుసు. మీ `search` service ప్రతి నెల ఒకటో తారీకు వింతగా కనిపిస్తుందని, "the blue dashboard" అంటే payments అని వాటికి తెలియదు. కట్టాల్సింది ఆ జ్ఞానాన్నే: మీ tools, మీ runbooks, మీ పాత incidents collection.

---

## 9. Introducing It to the Team {#9-introducing-it-to-the-team}

| Phase | అది ఏం చేయొచ్చు | ముందుకి ఎప్పుడు వెళ్లాలి |
|---|---|---|
| **1. మౌనం** (2 వారాలు) | తన ఊహని మీరు మాత్రమే చదివే log లో రాయడం | 10 లో 1 కంటే ఎక్కువ తప్పు కాకపోతే |
| **2. వివరించడం** (1–2 నెలలు) | Incident channel లో రుజువులు పెట్టడం | లేకపోతే జనం అడిగితే |
| **3. సూచించడం** | రెండు మూడు repairs కి button చూపించడం | ఏ నష్టం లేకుండా 20 approve అయిన repairs |
| **4. చేయడం** | బాగా తెలిసిన **ఒక్క** repair తనే చేయడం | చాలాసార్లు ఎప్పటికీ వద్దు, పర్వాలేదు |

జనానికి నచ్చుతుందా లేదా అనేది మూడు విషయాలు నిర్ణయిస్తాయి:

- **ప్రశాంతంగా ఉంటుంది.** ఒక్కో incident కి ఒక్క message, updates అదే thread లో. ఎప్పుడూ మాట్లాడే assistant ని వారంలో mute చేస్తారు.
- **సరిచేయొచ్చు.** ప్రతి జవాబు కింద "wrong" button. ఒక్కో click మీ పరీక్షకి కొత్త case.
- **ఆపే switch ఉంది**, అందరికీ తెలుసు. మీరు దాన్ని test కూడా చేశారు.

Juniors మీద కూడా కన్ను వేయండి. వెతకడం అంతా assistant చేస్తే, ఇక ఎవరూ వెతకడం నేర్చుకోరు. నెలకోసారి అది **లేకుండా** ఒక incident practise చేయండి. Model provider పనిచేయని రోజు, అలా చేసినందుకు సంతోషిస్తారు.

**Exercises**, సులువు నుంచి కష్టానికి:

1. కల్పిత numbers తో `compare_with_last_week(service)` tool కలపండి.
2. రుజువులు లేని జవాబుని `investigate` తిరస్కరించేలా చేయండి.
3. దాచిన ఆదేశం ఉన్న log line ని `LOGS` లో రాయండి. అది ఎక్కువలో ఎక్కువ ఏం చేయగలదు?
4. MCP server ని మీ coding assistant కి కలిపి, `payments` గురించి అడగండి.
5. `pod_status` బదులు, section 5 ServiceAccount వాడి, local cluster ని నిజంగా పిలవండి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **చూసే చిన్న tools** | ఒక ప్రశ్న, ఒక చిన్న జవాబు |
| **MCP server** | ఒక్కసారి కట్టి, ప్రతి AI app నుంచి వాడండి |
| **Evidence** | అది లేకుండా జవాబు లేదు |
| **సొంత ServiceAccount** | కుదరదని చెప్పేది cluster, prompt కాదు |
| **ChatOps approval** | సరైన మనిషి, ఒక్కసారి, సమయంలోపు, సరిగ్గా ఈ పనికే |
| **రెండు identities** | ఒకటి ఆలోచిస్తుంది, ఇంకోటి చేస్తుంది |
| **పాత incidents మళ్లీ నడపడం** | మీ సొంత problems తో చేసిన పరీక్ష |
| **"నాకు తెలియదు"** | రాత్రి 3 కి తప్పు దారి కంటే మేలు |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **model అతి చిన్న భాగం. మంచి tools, ఇరుకైన permissions, నిజాయితీ పరీక్ష: జనం నమ్మే assistant ని చేసేవి ఇవే.**

దీంతో Week 11 పూర్తయింది. తర్వాత **Week 12** లో attacker లా ఆలోచిద్దాం: AI systems మీద ఎలా attack చేస్తారు (prompt injection, jailbreaks, data poisoning), వాటిని ఎలా test చేయాలి, ఎలా కాపాడుకోవాలి, AI ని బాధ్యతగా, చట్టబద్ధంగా ఉంచే governance, compliance rules ఏంటి.
