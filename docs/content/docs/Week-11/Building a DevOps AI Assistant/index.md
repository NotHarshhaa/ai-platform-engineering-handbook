---
title: "Building a DevOps AI Assistant"
description: "Build an assistant that investigates incidents: read-only tools, an MCP server, safe Kubernetes permissions, approvals in chat, and tests with old incidents."
weight: 105
toc: true
---

## The Big Picture First

You've read a lot about assistants for operations this week. Now you build one. At the end, you can write in the team chat "Why is checkout slow?" and get an answer with evidence, and a button for the repair.

Imagine a good new colleague in their first week. They look around, read logs, and ask questions. They **don't** have the keys to everything. If they think something should be restarted, they come to you and say: "I'd do this, because of that. OK?" And you can see afterwards what they did. That's exactly the assistant we want.

| Step | We build | Because |
|---|---|---|
| 1–2 | Tools that **look** | Without facts, a model only guesses |
| 3 | An MCP server | Then every AI app can use your tools |
| 4 | The loop, tested without a model | Free and repeatable |
| 5 | Real permissions in the cluster | The prompt is no protection |
| 6 | Approval in chat | Repairs only with a person's OK |
| 7 | A test with old incidents | You want to know if it's any good |
| 8–9 | Ready-made tools, and a plan | You don't have to build everything yourself |

You need only Python and the `mcp` package. Instead of a real cluster, we use a small invented one, so that everybody gets the same results.

---

## 1. Tools That Return Facts

> **In short:** each tool answers one question, in a few lines.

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

Look at what makes these tools good for a model:

- **Short answers.** 340 log lines became one. The model sees the pattern immediately.
- **Helpful errors.** If it asks for "payment" instead of "payments", it gets the list of valid names, and can correct itself.
- **Limits inside.** `min(hours, 72)` stops a request for three years of history.
- **The description contains experience.** "Ask this FIRST" is advice from someone who has seen many incidents.

In a real system, `pod_status` would call the Kubernetes API, and `top_errors` would ask Loki or Elasticsearch. The outside stays the same.

---

## 2. Which Tools Should It Have?

> **In short:** begin with five that look, and none that change.

| Tool | Where the answer comes from |
|---|---|
| `recent_changes` | Argo CD, GitHub, feature flags |
| `pod_status` | Kubernetes |
| `top_errors` | Your log system |
| `compare_with_last_week` | Prometheus |
| `find_runbook` | Your documentation (RAG, Week 7) |

It's tempting to offer just one tool: `run_kubectl(command)`. It can do everything! And that's the problem. It can also delete everything, its answers are long, and you can't check in advance what will come. Five small tools with clear names are safer, **and** they give better answers.

---

## 3. Make It an MCP Server

> **In short:** a few more lines, and every AI app in your company can use these tools.

In Week 9 you learned about **MCP**, the common plug for AI tools. Our functions are ready for it:

```python
from mcp.server import MCPServer

server = MCPServer("devops-assistant")
for tool in (recent_changes, pod_status, top_errors):
    server.tool()(tool)          # name, parameters and description come from the function itself

# if __name__ == "__main__":
#     server.run()
```

You can test it without any AI at all. A client in the same program calls it directly:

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

The last line shows that an error isn't a crash. It goes back to the model as an answer, which can then try again with the right name.

That's why we used `ToolError` in section 1, and not an ordinary `ValueError`. MCP passes on the text of a `ToolError`. For every other exception, the model only sees "Error executing tool", because the real message might contain something internal, such as a password in an address. So you decide, on purpose, which errors the model may read.

Now you can connect it to your coding assistant, a chat bot, or your own agent. All of them use the same tools, with the same limits. If you improve one, everybody benefits.

---

## 4. The Loop, Without a Model

> **In short:** a scripted model shows whether your code works. The real one comes later.

You know the agent loop from Week 8. Here it is again, as small as possible, with a step limit and a record of every call:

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

If the steps run out, it says "please take over", and doesn't make something up. In an incident, an honest "I don't know" after 20 seconds is worth a lot. You haven't lost time, and you weren't sent the wrong way.

For the real model, replace `scripted(...)` with a function that calls your provider and passes on the tool descriptions, as you did in Week 8. And put the **evidence** into the required format. An answer without evidence should be rejected by your code.

---

## 5. Permissions: What the Cluster Allows

> **In short:** not "please don't delete anything", but "you can't".

Whatever you write in the prompt, a model can misunderstand it, or be tricked by a log line (Week 12). So the real limit belongs in the cluster. Give the assistant its own **ServiceAccount**, which may read a few things:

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

What's **missing** is the important part: no `secrets`, no `configmaps` (people like to hide passwords there), no `delete`, no `exec`. Then check it. Don't just believe it:

```bash
kubectl auth can-i list pods --as=system:serviceaccount:ops:devops-assistant -A          # yes
kubectl auth can-i get secrets --as=system:serviceaccount:ops:devops-assistant -A        # no
kubectl auth can-i delete pods --as=system:serviceaccount:ops:devops-assistant -A        # no
```

Put these three lines into your CI. Then you'll notice when someone "quickly" adds more rights.

**And what about the logs?** They can contain customer names and email addresses. Clean them **in the tool**, before the model sees them. The cleaning function from the last page does the job here, too.

---

## 6. Approval in the Chat

> **In short:** the assistant writes a request. A person presses the button. Different code does the work.

Working from the team chat is called **ChatOps**. Everybody sees what's happening, and the history is written automatically. A request might look like this:

```text
🤖 Checkout is failing for 12% of customers since 14:03.
   Cause (probably): payments v2.14, released at 14:02
   Evidence: 340 × 'column "currency_code" does not exist' · 1 of 2 Pods keeps crashing
   Suggestion: roll back payments to v2.13           [ Approve ]   [ Reject ]
```

The button looks simple, but there are four traps behind it. Who may press it? Does it still count an hour later? Can it be pressed twice? And is what's carried out **exactly** what was shown?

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

Go through the six lines. Ravi asked for the rollback himself, so he can't also approve it. Maya's approval counts only for v2.13. And after an hour, the situation may be completely different, so the assistant has to look again.

`drop_table` isn't on the list at all. For that, there isn't even a button.

**Two separate identities.** The assistant that thinks can only read. A small, boring program carries out approved actions, and only that one may change something. It contains no AI. So even a completely fooled assistant can do nothing more than write a strange message in the chat.

---

## 7. Is It Any Good? Replay Old Incidents

> **In short:** your old incidents are the best exam, because you know the answers.

Take 20 past incidents. For each, save what the tools would have shown at the time, and the real cause. Then let the assistant work on them:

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

Both find the right cause twice. But the first one is **wrong** twice, and sends a tired person in the wrong direction. The second says "I don't know". In operations, the second is far better. So always count the wrong answers separately, and not only the right ones.

Run this exam whenever you change the prompt, the model, or a tool. And after every new incident, add it to the collection. In a year, you'll have an exam that no product on the market can offer, because it's made of **your** problems.

---

## 8. Build or Use Something Ready-Made?

> **In short:** try the ready-made tools first. What's special about your company, you build yourself.

| Tool | What it is |
|---|---|
| **K8sGPT** | Looks for known problems in the cluster, and explains them |
| **HolmesGPT** | Open-source agent that investigates incidents, with many data sources; a CNCF Sandbox project |
| **kagent** | Runs agents in Kubernetes, described as custom resources; also a CNCF Sandbox project |
| **Kubernetes MCP server** | Gives any AI app access to a cluster |

Two examples to try in a **test** cluster:

```bash
k8sgpt analyze                                          # problems in the cluster, without any AI
holmes ask "which pods are unhealthy, and why?"         # an agent investigates
```

The Kubernetes MCP server of the `containers` project has a read-only mode, which you set in its configuration file:

```toml
# config.toml, used with: kubernetes-mcp-server --config config.toml
read_only = true
toolsets = ["core"]
```

Use it **together with** the ServiceAccount from section 5. The setting protects you from mistakes of the tool. The cluster's permissions protect you from everything else. These projects move fast, so look at the current documentation before you copy a command.

Ready-made tools know Kubernetes. They don't know that your `search` service always looks strange on the first of the month, or that "the blue dashboard" means payments. This knowledge is the part worth building: your tools, your runbooks, and your collection of old incidents.

---

## 9. Introducing It to the Team

| Phase | It may | Move on when |
|---|---|---|
| **1. Silent** (2 weeks) | Write its theory into a log that only you read | At most 1 in 10 theories is wrong |
| **2. Explains** (1–2 months) | Post evidence in the incident channel | People ask for it when it's missing |
| **3. Suggests** | Show a button for two or three repairs | 20 approved repairs without any harm |
| **4. Acts** | Do **one** well-known repair alone | Often never, and that's fine |

Three things that decide whether people like it:

- **It's quiet.** One message for each incident, and updates in the same thread. An assistant that talks all the time gets muted in a week.
- **It can be corrected.** A "wrong" button under every answer. Each click is a new case for your exam.
- **It has an off switch** that everyone knows. And you've tested it.

Keep an eye on the juniors, too. If the assistant does all the searching, nobody learns to search any more. Once a month, practise an incident **without** it. On the day when the model provider is down, you'll be glad you did.

**Exercises**, from easy to hard:

1. Add a tool `compare_with_last_week(service)` with invented numbers.
2. Let `investigate` reject an answer that contains no evidence.
3. Write a log line with a hidden instruction into `LOGS`. What could it achieve at most?
4. Connect the MCP server to your coding assistant, and ask it about `payments`.
5. Replace `pod_status` with a real call to a local cluster, using the ServiceAccount from section 5.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Small tools that look** | One question, one short answer |
| **MCP server** | Build once, use from every AI app |
| **Evidence** | No answer without it |
| **Own ServiceAccount** | The cluster says no, and not the prompt |
| **ChatOps approval** | The right person, once, in time, for exactly this action |
| **Two identities** | One thinks, the other acts |
| **Replaying incidents** | An exam made of your own problems |
| **"I don't know"** | Better than a wrong lead at 3 am |

The key idea: **the model is the smallest part. Good tools, narrow permissions, and an honest exam are what make an assistant that people trust.**

That wraps up Week 11. In **Week 12**, we switch to thinking like an attacker: how AI systems get attacked (prompt injection, jailbreaks, data poisoning), how to test and defend against those attacks, and the governance and compliance rules that keep AI responsible and legal.
