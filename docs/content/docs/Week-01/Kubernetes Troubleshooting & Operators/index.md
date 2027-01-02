---
title: "Kubernetes Troubleshooting & Operators"
description: "Find out why Pods, Services, and nodes misbehave, step by step. Then teach Kubernetes new tricks with custom resources and operators, and practise backups."
weight: 35
toc: true
---

## The Big Picture First

On the previous page you learned how Kubernetes works when everything is fine. This page is about the other days: a Pod won't start, a service doesn't answer, a node disappears. Then we go one step further and **teach Kubernetes new tricks** with custom resources and operators.

Think of a good doctor. They don't start with surgery. They ask what hurts, take your temperature, and look at the results. Only then do they decide. Beginners in Kubernetes often do the opposite: they delete the Pod, restart everything, and hope. Sometimes it helps, but nobody learns why, and it comes back on Friday evening.

| Part | You'll learn |
|---|---|
| Sections 1–5 | How to find a problem, step by step |
| Sections 6–7 | How to extend Kubernetes: CRDs and operators |
| Section 8 | How to get everything back after a disaster |

> **Why it matters for AI:** model servers are harder patients than websites. Their images are huge, they start slowly, they need GPUs, and they use a lot of memory. Nearly every problem on this page happens more often with AI workloads.

You can try everything here on a laptop, with a free local cluster such as `kind` or `minikube`.

---

## 1. Five Commands That Solve Most Problems

> **In short:** look at the state, then the events, then the logs. In this order.

```bash
kubectl get pods -n shop -o wide                       # 1. What's the state, and on which node?
kubectl describe pod model-api-7d9f -n shop            # 2. What happened to it? Read the Events at the bottom
kubectl logs model-api-7d9f -n shop --previous         # 3. What did the app say before it crashed?
kubectl get events -n shop --sort-by=.lastTimestamp    # 4. What else is going on in this namespace?
kubectl top pod -n shop                                # 5. Is it using too much memory or CPU?
```

Each command answers a different question, and that's the important part:

| Who speaks? | Where you read it | Typical message |
|---|---|---|
| **The scheduler** | Events | "0/5 nodes are available: 5 Insufficient nvidia.com/gpu" |
| **The node (kubelet)** | Events | "Failed to pull image", "Liveness probe failed" |
| **Your application** | Logs | "KeyError: DATABASE_URL" |

If a Pod is `Pending`, its logs are **empty**, because the application hasn't started yet. So reading logs is a waste of time there. The events have the answer. If a Pod is in `CrashLoopBackOff`, it's the other way round: the app did start, and the logs usually tell you why it stopped.

### Why `--previous` matters so much

A container crashes, and Kubernetes starts a new one. If you now run `kubectl logs`, you see the **new** container, which has just started and looks perfectly healthy. The error message is in the **old** one. `--previous` shows you exactly that. Forgetting it is the most common reason why people say "there's nothing in the logs".

### Events don't live forever

By default, the cluster keeps events for only **one hour**. When you look in the morning at what happened at 3 am, they're gone. Many teams therefore send events to their log system (the observability page shows how to collect logs).

---

## 2. Read the Exit Code

> **In short:** the exit code is the container's last word. It tells you who ended it, and roughly why.

`kubectl describe pod` shows a **Last State** with an exit code. Learn these, and you'll save a lot of guessing:

| Code | Meaning | First thing to check |
|---|---|---|
| **0** | Finished normally | Is this a job? A server shouldn't just finish. Check the start command |
| **1** | The application gave up with an error | Logs with `--previous` |
| **126** | The command was found, but can't be run | File permissions (`chmod +x`) |
| **127** | Command not found | A typo in `command`, or the tool isn't in the image |
| **137** | Killed by force (signal 9) | Usually memory: look for `OOMKilled` |
| **139** | Crashed in native code (signal 11) | Library versions, often in GPU or C++ code |
| **143** | Asked politely to stop (signal 15) | Normal during an update. Otherwise: who stopped it? |

There's a simple rule behind the high numbers: **above 128, subtract 128, and you get the signal**.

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

### A story about 137

A team's model server restarts every few hours with code 137. They raise the memory limit from 8 to 12 GB. Now it restarts every **nine** hours instead. They raise it again. What's wrong with this approach?

If more memory only makes it take **longer**, the app has a **memory leak**: it keeps collecting something and never lets go. Look at the memory graph. A line that climbs steadily like stairs is a leak, and no limit will ever be enough. A line that jumps up once, during loading, and then stays flat just needs a higher limit. Same exit code, two completely different fixes.

And there's a second suspect for 137: a **liveness probe** that's too impatient. When the probe fails, Kubernetes asks the container to stop, and if it doesn't stop in time, it's killed with the same signal 9. The events will say "Liveness probe failed". So always read the events before you blame memory.

---

## 3. "My Service Doesn't Answer"

> **In short:** follow the path of the request, one station at a time, until you find the broken link.

A request passes several stations on its way:

```text
user ──► DNS ──► Ingress / Gateway ──► Service ──► Pod ──► your app
                                          │
                              finds Pods by their LABELS
```

Start from the **inside** and work your way out. If the app itself works, move one station towards the user:

```bash
# 1. Does the app answer inside its own Pod's network?
kubectl port-forward pod/model-api-7d9f 8080:8000 -n shop     # then open http://localhost:8080/health

# 2. Does the Service know any Pods?
kubectl get endpointslices -n shop -l kubernetes.io/service-name=model-api

# 3. Does the Service answer from inside the cluster?
kubectl run test --rm -it --image=busybox:1.36 -n shop -- wget -qO- http://model-api:80/health
```

**Step 2 finds the most problems.** Without endpoints, the Service is a phone number that nobody answers. There are two usual reasons:

1. **The labels don't match.** The list of endpoints is empty. The Service looks for `app: model-api`, and the Pods carry `app: model_api`. One character, and not a single error message anywhere.
2. **The Pods aren't ready.** The addresses are in the list, but with `-o yaml` you see `ready: false`. The readiness probe is failing, so Kubernetes deliberately sends these Pods no traffic.

Here's what the Service does when it looks for its Pods. It's only a comparison of labels:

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

Three Pods are running, and only one gets traffic. The second isn't ready, and the third has a typo in its label. In `kubectl get pods`, all three look fine at first glance.

### The other usual suspects

| You see | Look at |
|---|---|
| "connection refused" | The port. Is the Service's `targetPort` the port your app really listens on? |
| Works with port-forward, but not through the Service | The app listens on `127.0.0.1` instead of `0.0.0.0` |
| Times out, with no answer at all | A NetworkPolicy is blocking it |
| "could not resolve host" | The name. From another namespace, you need `model-api.shop` |
| 503 from the Ingress | No ready Pods behind the Service |

The second line confuses everybody once. `127.0.0.1` means "only from this very machine", and inside a Pod, that's the Pod itself. Port-forward connects from inside, so it works. Everybody else stands outside a locked door.

---

## 4. Looking Inside a Container That Has No Shell

> **In short:** don't put debugging tools into your image. Bring them along when you need them.

On the Docker page, you built small, secure images without a shell. Good for security, but `kubectl exec ... -- sh` now fails. The answer is an **ephemeral container**: a second, temporary container that joins the running Pod, with all your tools.

```bash
# Join a running Pod, and see the processes of the "api" container
kubectl debug -it model-api-7d9f -n shop --image=busybox:1.36 --target=api

# The Pod crashes too fast? Make a copy that starts a shell instead of the app
kubectl debug model-api-7d9f -n shop -it --copy-to=api-debug --container=api -- sh

# Look at the machine itself (its files are under /host)
kubectl debug node/gpu-node-7 -it --image=ubuntu
```

Think of a car mechanic who arrives with their own toolbox. You don't drive around with a complete workshop in the back all year, just in case.

Two things to remember. First, **delete the copies** afterwards (`kubectl delete pod api-debug -n shop`), because they keep running and cost money. Second, debugging a node is powerful: you can see everything on that machine. In a real company, only a few people should be allowed to do it, and it should be logged.

---

## 5. When the Node Is the Patient

> **In short:** if many different apps fail at once, stop looking at the apps. Look at the machine.

```bash
kubectl get nodes                          # anything that isn't "Ready"?
kubectl describe node gpu-node-7           # read "Conditions" and "Allocated resources"
```

| Condition | What it means | What usually helps |
|---|---|---|
| `NotReady` | The node doesn't report any more | Check the machine, its network, and the kubelet |
| `DiskPressure` | The disk is nearly full | Old images and logs. AI images of 15 GB fill a disk quickly |
| `MemoryPressure` | Memory is nearly used up | Pods without memory limits |
| `PIDPressure` | Too many processes | One app is starting processes in a loop |

When a node is under pressure, Kubernetes begins to throw Pods out. This is called **eviction**. The first to go are those that use more than they requested. That's one more reason for honest `requests`.

### Taking a node out of service, politely

```bash
kubectl cordon gpu-node-7                                              # no new Pods here
kubectl drain gpu-node-7 --ignore-daemonsets --delete-emptydir-data    # move the others away
# ... repair, update, restart ...
kubectl uncordon gpu-node-7                                            # open for business again
```

Say your service runs two copies, and both happen to be on this node. Then `drain` would take down your whole service. A **PodDisruptionBudget** prevents that:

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

Now `drain` waits until a replacement is running elsewhere. But be careful with the opposite mistake: with **one** copy and `minAvailable: 1`, the node can **never** be drained, and the next cluster upgrade hangs for hours. If you want a budget, run at least two copies.

---

## 6. Custom Resources: Your Own Kubernetes Objects

> **In short:** a CRD adds a new word to Kubernetes' vocabulary.

Kubernetes knows words such as `Pod`, `Service`, and `Deployment`. But your data scientists don't think in these words. They think: "I want the model `fraud-v3`, with two copies." Wouldn't it be nice to write exactly that?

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

You can. A **CustomResourceDefinition (CRD)** teaches Kubernetes the new word:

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

After `kubectl apply`, `kubectl get ms` works like any other command. And if somebody writes `replicas: 500`, Kubernetes refuses it, because the schema says the maximum is 10.

You've already met many CRDs in this course, perhaps without noticing. Argo CD's `Application`, KServe's `InferenceService`, and Prometheus' `ServiceMonitor` are all custom resources.

**But something's missing.** If you create a `ModelServer` now, it's stored, and nothing happens. It's an order form that no cook is reading. We need the cook.

---

## 7. Operators: The Cook Who Reads the Orders

> **In short:** an operator is a program that compares wish and reality, again and again, and closes the gap.

An **operator** is a CRD plus a program (a **controller**) that acts on it. You know the idea from the previous page: the **reconciliation loop**. Let's build one in plain Python, so there's no magic left:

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

Look at the fourth call. Nobody told the operator that something had been deleted. It simply compared, saw a gap, and closed it. That's what people mean by **self-healing**.

And look at the second call: running it again does no harm. This property is called **idempotent**, and it's the most important rule for operators. The loop may run a hundred times for the same object, for example after a restart. If each run created another Deployment, you'd have a disaster.

### A real one in Python

In real projects, you don't write the watching and retrying yourself. In Go, people use **Kubebuilder**. In Python, **Kopf** is the easy way in:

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

Thirty lines, and your data scientists can write `kind: ModelServer`. Kopf watches, retries after errors, and remembers what it has done. One honest difference from our small loop: this version reacts to changes of the `ModelServer`. If someone deletes the **Deployment** by hand, it won't notice until the next change or restart. For that, you'd add a timer (`@kopf.timer`) that checks regularly.

### Should you write one?

Usually not as the first step. An operator is a program that you have to test, update, and repair at night.

| Situation | Better choice |
|---|---|
| You want the same YAML with different values | A Helm chart |
| You need a database, certificates, or model serving | An existing operator: CloudNativePG, cert-manager, KServe |
| Somebody does the same ten steps by hand every week, in the right order, with checks in between | **Now** an operator is worth it |

Give your operator only the permissions it needs, too. Many run with full cluster rights because it was easier on day one. Then one bug, or one attacker, owns the whole cluster.

---

## 8. Backups: Getting Everything Back

> **In short:** Git has your plans. It doesn't have your data.

"We use GitOps, so we don't need backups." That's half right. Let's check what you could rebuild if the cluster vanished tonight:

| What | Is it in Git? | You need |
|---|---|---|
| Deployments, Services, and CRDs | Yes | Git, and a tested script |
| Secrets | Should never be | A secrets manager outside the cluster |
| Databases and vector databases on disks | **No** | A real backup |
| Model files | No | Object storage with versions |
| Who was allowed to do what | Hopefully | RBAC in Git |

**Velero** is a widely used open-source tool for this. It saves Kubernetes objects and takes snapshots of disks:

```bash
velero backup create shop-before-upgrade --include-namespaces shop
velero schedule create shop-nightly --schedule "0 2 * * *" --include-namespaces shop
velero restore create --from-backup shop-before-upgrade
```

One warning about databases: a snapshot of a disk while the database is writing can be broken, like a photo of someone who's blinking. Use the database's own backup tool, or make it pause for a moment.

### Two numbers to agree on

- **RPO**: how much data may we lose? With a backup every night, up to 24 hours.
- **RTO**: how long may it take until we're back?

Ask the business, and don't decide alone. Then **practise the restore**, at least twice a year, in an empty cluster, with a clock running. Teams that do this for the first time nearly always find something missing: a password, a DNS entry, or the one person who knew the order of the steps. It's much nicer to find that on a quiet Tuesday.

---

## 9. Practice: Break It Yourself

Reading about troubleshooting is like reading about swimming. Create a local cluster, deploy any small app, and then break it on purpose. Write down what you **see** before you fix it:

1. Write a wrong image tag. *(Which message, and where?)*
2. Change one letter in the Service's selector. *(Is there an error anywhere?)*
3. Set the memory limit to `10Mi`. *(Which exit code?)*
4. Request 100 CPUs. *(Which state, and who tells you why?)*
5. Let the readiness probe check a path that doesn't exist. *(Is the Pod running? Does it get traffic?)*
6. Create a `ModelServer` from section 6 with `replicas: 500`.

When you can find each of them in under three minutes, you're ready for your first real night on call.

### Letting AI help

An assistant is good at explaining an event you've never seen. Paste in the output of `describe`, but first remove names, addresses, and anything secret. And keep the order: first **you** say what you think is wrong, then ask. Otherwise you train the assistant, and not yourself. In Week 11, you'll build one that collects this evidence on its own.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **State → events → logs** | The order that solves most problems |
| **`--previous`** | Shows the container that crashed, not the new one |
| **Exit code above 128** | Subtract 128 to get the signal: 137 is a forced kill |
| **Endpoints** | An empty list means wrong labels. `ready: false` means a failing probe |
| **`kubectl debug`** | Bring your tools along, and keep the image small |
| **Cordon, drain, PDB** | Repair a machine without hurting users |
| **CRD** | A new word in Kubernetes' vocabulary |
| **Operator** | A loop that turns this word into reality |
| **RPO and RTO** | How much you may lose, and how long it may take |

The key idea: **don't guess, ask the cluster. It nearly always knows the answer, and it has already written it down somewhere.**

Next, in **Observability & Monitoring**, we'll learn how to see what's happening inside all of this: metrics, logs, traces, dashboards, and alerts that tell you when something is wrong, ideally before your users do.
