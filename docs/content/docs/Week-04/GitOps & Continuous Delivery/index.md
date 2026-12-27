---
title: "GitOps & Continuous Delivery"
description: "Implement declarative GitOps workflows for Kubernetes using ArgoCD reconciliation loops, Helm charts, and automated drift remediation."
weight: 20
toc: true
---

## The Big Picture First

On the previous page, Terraform built the foundation: the network, the Kubernetes cluster, and the storage. Now we need to put **applications** on that cluster (your model server, feature store, MLflow, monitoring stack) and keep them updated safely, many times a day.

In Week 1 you saw CI/CD pipelines that build, test, and push a Docker image, and maybe run `kubectl apply` at the end. GitOps changes that last step.

A helpful analogy: think of a **thermostat**. You don't walk over to the heater and turn it on and off yourself. You set the desired temperature, and the thermostat keeps checking the room and adjusting until reality matches your setting. If someone opens a window, it notices and corrects. In GitOps:

- **Git** holds the desired temperature (the desired state of your cluster)
- **Argo CD** is the thermostat (it keeps comparing and correcting)
- **The cluster** is the room

```text
Developer ──► App repo ──► CI builds & pushes image ──► CI updates image tag in GitOps repo
                                                                     │
                                                                     ▼
              Kubernetes cluster ◄── Argo CD pulls & applies ◄── GitOps repo (desired state)
                      │                        ▲
                      └──── live state ────────┘  (compared continuously)
```

On this page you'll learn the GitOps principles, how Argo CD works, how to package apps with **Helm** and **Kustomize**, how changes are promoted from dev to production, and how to handle secrets, drift, rollbacks, and multiple clusters.

---

## 1. GitOps Principles

> **In short:** Git says what should be running. A robot inside the cluster keeps making it true.

Before GitOps, people deployed by running commands like `kubectl apply` or `helm upgrade` against the cluster. It worked, but nobody had a clear record of what was really running. Anyone with access could change something without leaving a trace. If the cluster was lost, rebuilding it meant remembering dozens of steps.

**GitOps** fixes this with one rule: Git is the **single source of truth**. If it isn't in Git, it shouldn't be in the cluster. A program called an agent checks this all the time and corrects any difference.

Weaveworks came up with the name in 2017. Today the **OpenGitOps** project (part of the CNCF) maintains the four principles:

**Declarative** — you describe the result you want ("there should be 5 copies of this app"), not the steps to get there. Kubernetes YAML, Helm charts, and Terraform files all work this way.

**Versioned and immutable** — everything is in Git, and history isn't rewritten. You can always see who changed what, when, and why. That's great for audits, and even better at 2am when you need to know what just changed.

**Pulled automatically** — an agent **inside** the cluster fetches changes from Git. Nothing from outside pushes into the cluster, so your CI system doesn't need cluster passwords.

**Continuously reconciled** — the agent never stops checking. If someone changes something by hand, the agent sees the difference and can change it back.

What do you get from this? To deploy, you change a line in a YAML file. To recover from a disaster, you point a new cluster at the same repository. And your Git history is your deployment history.

CI/CD doesn't go away. CI still builds, tests, and pushes the image. Only the last step changes: instead of CI pushing to the cluster, the agent pulls from Git.

| | Push-based CD (traditional) | Pull-based CD (GitOps) |
|---|---|---|
| **Who applies changes** | The CI pipeline runs `kubectl`/`helm` | An agent inside the cluster |
| **Cluster credentials** | Stored in the CI system | Stay inside the cluster |
| **Manual `kubectl edit`** | Stays until the next deploy | Detected and (optionally) reverted |
| **What's deployed?** | Check the cluster | Read the Git repo |
| **Rollback** | Re-run an old pipeline | `git revert` |

The two most popular GitOps agents are **Argo CD** and **Flux**, both CNCF graduated projects. This page uses Argo CD because of its widely used web UI, but the ideas transfer directly to Flux.

---

## 2. Declarative Infrastructure & Deployments

> **In short:** say what you want, not how to do it. Then it's safe to apply the same file again and again.

You met this idea on the Terraform page. Here's how it looks in Kubernetes.

**Declarative** means describing the end result.

**Imperative** means giving the steps one by one.

Say you want 5 copies of nginx.

Imperative approach:
```bash
kubectl create deployment nginx --image=nginx
kubectl scale deployment nginx --replicas=5
```

Declarative approach:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
spec:
  replicas: 5
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
      - name: nginx
        image: nginx:1.25.0
```

Applied with `kubectl apply -f deployment.yaml`.

They look similar, but they behave very differently:

**Run the commands twice** and the first one fails, because the deployment already exists.

**Apply the file twice** and nothing happens the second time, because everything already matches. This is called being **idempotent**: safe to repeat.

**To change something with commands**, you first need to know how things are now.

**To change something with the file**, you edit `replicas: 5` to `replicas: 3` and apply it. You don't need to know what's there today.

**Mistakes become visible** — if someone scales the app to 7 by hand, a tool can compare it with the file and see that it should be 5. With commands, there's nothing to compare with.

**The file is the documentation** — it shows exactly what should exist. A list of old commands doesn't.

GitOps only works if **everything** is declared in Git. Anything someone set up by hand is invisible to it.

---

## 3. ArgoCD Architecture

> **In short:** Argo CD has three main parts: one reads Git, one compares Git with the cluster, and one gives you the web page and API.

Argo CD runs inside your cluster, watches your Git repositories, and keeps the cluster matching them. Knowing its parts helps a lot when something goes wrong.

**API Server** is the front door. The web UI and the `argocd` command talk to it. It handles login and decides who may do what.

**Repository Server** reads Git. It downloads the repository and turns your Helm chart or Kustomize files into plain Kubernetes YAML. It keeps a cache, so it doesn't have to download everything each time.

**Application Controller** is the heart. It keeps comparing what Git says with what's really in the cluster. If they differ, it either fixes the cluster (when auto-sync is on) or shows you the difference (when it's off).

**Dex** handles company logins (GitHub, Google, LDAP, SAML), so people don't need a separate Argo CD password. It's optional.

**Redis** is a cache that saves work, so Argo CD doesn't need to rebuild everything on every check.

**The Application object** is what you write. It tells Argo CD: take **this folder** in **this repository** and put it in **this namespace** on **this cluster**.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: model-server
  namespace: argocd
spec:
  project: ml-platform          # AppProject for RBAC scoping
  
  source:
    repoURL: https://github.com/myorg/gitops-config.git
    targetRevision: main         # Branch, tag, or commit SHA
    path: environments/production/model-server
    
    helm:                        # Helm-specific rendering config
      releaseName: model-server
      valueFiles:
      - values.yaml
      - values-production.yaml
  
  destination:
    server: https://kubernetes.default.svc  # In-cluster deployment
    namespace: ml-production
  
  syncPolicy:
    automated:
      prune: true                # Delete resources removed from Git
      selfHeal: true             # Auto-revert manual changes
      allowEmpty: false          # Never sync empty app (safety check)
    syncOptions:
    - CreateNamespace=true
    - PrunePropagationPolicy=foreground
    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m
```

**AppProject** sets the limits for a group of Applications: which repositories they may use, and which clusters and namespaces they may deploy to. For example, the ML team can deploy only to ML namespaces, and the data team only to data namespaces. Neither can touch the other's work by accident.

---

## 4. Helm Chart Fundamentals

> **In short:** Helm is like `pip` for Kubernetes. A chart is a package of YAML templates, and `values.yaml` fills in the blanks.

A real app on Kubernetes needs many YAML files: a Deployment, a Service, a ConfigMap, an Ingress, an autoscaler, and more. Copying and editing all of them for every app and every environment is slow, and mistakes creep in.

With Helm, you write the YAML once with **placeholders**, and Helm fills in the values. The templates and their default values together are called a **chart**.

**Chart structure:**

```
my-model-server/
├── Chart.yaml          # Chart metadata (name, version, description)
├── values.yaml         # Default configuration values
├── charts/             # Dependencies (sub-charts)
└── templates/          # Kubernetes manifest templates
    ├── deployment.yaml
    ├── service.yaml
    ├── ingress.yaml
    ├── hpa.yaml
    ├── servicemonitor.yaml
    └── _helpers.tpl    # Named template snippets (not rendered directly)
```

**Chart.yaml** defines the chart's identity:
```yaml
apiVersion: v2
name: model-server
description: ML model serving infrastructure
type: application
version: 1.3.0          # Chart version (changes when chart structure changes)
appVersion: "2.1.0"     # Application version being deployed
dependencies:
- name: redis
  version: "17.x.x"
  repository: https://charts.bitnami.com/bitnami
  condition: redis.enabled
```

**values.yaml** contains all configurable defaults:
```yaml
replicaCount: 3

image:
  repository: myregistry/model-server
  tag: "latest"
  pullPolicy: IfNotPresent

service:
  type: ClusterIP
  port: 80
  targetPort: 8080

ingress:
  enabled: false
  host: ""
  tls: []

resources:
  requests:
    memory: "4Gi"
    cpu: "1"
  limits:
    memory: "8Gi"
    cpu: "2"

autoscaling:
  enabled: false
  minReplicas: 2
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70

modelConfig:
  version: "v2.1.0"
  registryUrl: "s3://models/fraud-detection"
  batchSize: 32

monitoring:
  enabled: true
  port: 9090
```

**A template file** uses Go templating to reference values:
```yaml
# templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "model-server.fullname" . }}
  labels:
    {{- include "model-server.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  selector:
    matchLabels:
      {{- include "model-server.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "model-server.selectorLabels" . | nindent 8 }}
    spec:
      containers:
      - name: {{ .Chart.Name }}
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
        imagePullPolicy: {{ .Values.image.pullPolicy }}
        env:
        - name: MODEL_VERSION
          value: {{ .Values.modelConfig.version | quote }}
        - name: BATCH_SIZE
          value: {{ .Values.modelConfig.batchSize | quote }}
        resources:
          {{- toYaml .Values.resources | nindent 10 }}
        ports:
        - name: http
          containerPort: {{ .Values.service.targetPort }}
        {{- if .Values.monitoring.enabled }}
        - name: metrics
          containerPort: {{ .Values.monitoring.port }}
        {{- end }}
```

**Helm release lifecycle:**

```bash
# Install with default values
helm install my-model-server ./model-server

# Install with custom values
helm install my-model-server ./model-server \
  --values values-production.yaml \
  --set image.tag=v2.1.0 \
  --set replicaCount=5 \
  --namespace ml-production

# Upgrade an existing release
helm upgrade my-model-server ./model-server \
  --values values-production.yaml \
  --set image.tag=v2.2.0

# Preview what would be deployed without actually deploying
helm template my-model-server ./model-server --values values-production.yaml

# Go back to revision 1 (leave out the number to go back one step)
helm rollback my-model-server 1

# Uninstall all resources for a release
helm uninstall my-model-server

# View deployed releases
helm list --namespace ml-production
```

Helm remembers every install and upgrade, and that's what makes `helm rollback` possible. With GitOps, though, the official history is the one in Git.

---

## 5. Helm Templating & Values Management

> **In short:** `{{ ... }}` marks a blank that Helm fills in. Keep one file of defaults, plus a small file per environment with only the differences.

Helm uses the template language from Go. You only need a few pieces to read most charts.

**Go template basics for Helm:**

`{{ .Values.key }}` — reference a value from values.yaml. Nested values use dot notation: `{{ .Values.image.repository }}`

`{{ .Release.Name }}` — the name given at helm install time. Used extensively for naming resources.

`{{ .Chart.Name }}` and `{{ .Chart.Version }}` — metadata from Chart.yaml.

`{{- ... -}}` — the `-` trims spaces and line breaks around it, so you don't get blank lines in the result.

`{{ if .Values.feature.enabled }}...{{ end }}` — conditional rendering. Resources or blocks can be conditionally included.

`{{ range .Values.list }}...{{ end }}` — iterate over a list or map.

`{{ toYaml .Values.resources | nindent 10 }}` — convert a values map to YAML and indent it. Essential for embedding complex structures like resource requests.

`{{ required "Image tag is required" .Values.image.tag }}` — fail template rendering with a message if a value is not provided.

`{{ default "latest" .Values.image.tag }}` — use a fallback value if the specified value is empty.

**Named templates in `_helpers.tpl`** avoid repetition across template files:

```yaml
# templates/_helpers.tpl

{{/* Full name for resources */}}
{{- define "model-server.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* Standard labels applied to all resources */}}
{{- define "model-server.labels" -}}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/* The two labels used to match Pods to this app (they must never change) */}}
{{- define "model-server.selectorLabels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

These named templates are called with `{{ include "model-server.fullname" . }}` throughout your templates, ensuring consistent naming without repetition.

**Values for several environments** — a common mistake is a full copy of the values file for each environment, where 95% is the same. Instead, keep the defaults in one file, and put only the **differences** in a small file per environment.

```yaml
# values.yaml (base defaults - committed to chart)
replicaCount: 2
image:
  tag: "latest"
resources:
  requests:
    memory: "2Gi"
    cpu: "0.5"

# values-staging.yaml (staging overrides only)
replicaCount: 2
image:
  tag: ""  # Must be provided at deploy time
resources:
  requests:
    memory: "4Gi"
    cpu: "1"

# values-production.yaml (production overrides only)
replicaCount: 10
image:
  tag: ""  # Must be provided at deploy time
resources:
  requests:
    memory: "8Gi"
    cpu: "2"
  limits:
    memory: "16Gi"
    cpu: "4"
autoscaling:
  enabled: true
  minReplicas: 5
  maxReplicas: 50
```

For production, Helm combines three layers, and later ones win: the defaults in `values.yaml`, then `values-production.yaml`, then any `--set` flags (often the image tag from CI).

**Schema validation** for Helm values using `values.schema.json` prevents misconfiguration:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["image"],
  "properties": {
    "image": {
      "type": "object",
      "required": ["repository", "tag"],
      "properties": {
        "repository": {"type": "string"},
        "tag": {
          "type": "string",
          "pattern": "^v[0-9]+\\.[0-9]+\\.[0-9]+$"
        }
      }
    },
    "replicaCount": {
      "type": "integer",
      "minimum": 1,
      "maximum": 100
    }
  }
}
```

Now a tag like `latest` is rejected before anything reaches the cluster. (That includes the `latest` default above, so every deploy must name a real version. That's exactly what we want.)

**Helm hooks** run a Job at a certain moment, such as before an install or after an upgrade. A typical use is updating the database **before** the new version of the app starts:

```yaml
# templates/migrate-job.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: {{ include "model-server.fullname" . }}-migrate
  annotations:
    "helm.sh/hook": pre-upgrade
    "helm.sh/hook-weight": "-5"
    "helm.sh/hook-delete-policy": hook-succeeded
spec:
  template:
    spec:
      containers:
      - name: migrate
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
        command: ["python", "manage.py", "migrate"]
      restartPolicy: Never
```

---

## 6. Kustomize Basics

> **In short:** Kustomize has no placeholders. You keep normal YAML as a base and add small changes on top for each environment.

Kustomize is the main alternative to Helm. Helm fills in blanks. Kustomize takes complete YAML files and lays changes over them, like a transparent sheet with corrections on top of a printed page. Neither is always better.

Because the base files are normal YAML, you can read them and apply them directly. A Helm template only makes sense after Helm has filled it in.

**Kustomize structure:**

```
app/
├── base/                        # Valid, complete base manifests
│   ├── kustomization.yaml
│   ├── deployment.yaml
│   ├── service.yaml
│   └── configmap.yaml
└── overlays/
    ├── development/
    │   ├── kustomization.yaml
    │   └── patches/
    │       └── replica-count.yaml
    ├── staging/
    │   ├── kustomization.yaml
    │   └── patches/
    │       └── resources.yaml
    └── production/
        ├── kustomization.yaml
        └── patches/
            ├── replicas-and-resources.yaml
            └── hpa.yaml
```

**Base kustomization.yaml** lists the resources it includes:
```yaml
# base/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
- deployment.yaml
- service.yaml
- configmap.yaml

labels:                      # (older files use the deprecated `commonLabels:`)
- pairs:
    app: model-server
    managed-by: kustomize
  includeSelectors: true

images:
- name: myregistry/model-server
  newTag: latest
```

**Overlay kustomization.yaml** references the base and applies changes:
```yaml
# overlays/production/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:                    # (older files use the deprecated `bases:`)
- ../../base

namespace: ml-production

namePrefix: prod-

images:
- name: myregistry/model-server
  newTag: v2.1.0              # Override the image tag

patches:
- path: patches/replicas-and-resources.yaml
  target:
    kind: Deployment
    name: model-server
```

**Patch file** specifies what to change:
```yaml
# overlays/production/patches/replicas-and-resources.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: model-server
spec:
  replicas: 10
  template:
    spec:
      containers:
      - name: model-server
        resources:
          requests:
            memory: "8Gi"
            cpu: "2"
          limits:
            memory: "16Gi"
            cpu: "4"
```

Kustomize applies this patch to the base Deployment, changing only the specified fields. Everything else from the base Deployment remains unchanged.

You can see the final result before deploying with `kubectl kustomize overlays/production` (Kustomize is built into `kubectl`), or apply it directly with `kubectl apply -k overlays/production`.

> **Note on `namePrefix`:** the overlay adds the prefix `prod-`, so the final Deployment is called `prod-model-server`. Patches still target the **original** name (`model-server`), because Kustomize applies patches before it renames.

**Strategic merge patches** (like the one above) understand Kubernetes. If your patch names a container that already exists, Kustomize changes that container. If the name is new, it adds a container next to the others.

**JSON patches** change one exact spot in the file:
```yaml
patches:
- target:
    kind: Deployment
    name: model-server
  patch: |-
    - op: replace
      path: /spec/replicas
      value: 10
    - op: add
      path: /spec/template/spec/containers/0/env/-
      value:
        name: ENVIRONMENT
        value: production
```

**Which one should you use?** Choose Kustomize for your own apps when you want simple, readable YAML with small differences per environment. Choose Helm when you package an app for others, when you need conditions and loops, or when you install third-party software that already has a chart.

| | Helm | Kustomize |
|---|---|---|
| **Approach** | Templates with placeholders | Plain YAML plus patches |
| **Base files readable on their own?** | No (need rendering) | Yes (valid YAML) |
| **Logic (if/loops)** | Yes | No (by design) |
| **Packaging and sharing** | Excellent (chart repos, OCI registries) | Limited |
| **Best for** | Third-party software, apps you distribute | Your own apps across environments |

Many teams use both: Helm for third-party tools (cert-manager, Prometheus) and Kustomize for their own apps.

---

## 7. Application Deployment via GitOps

> **In short:** CI builds the image and writes the new version into Git. Argo CD sees the change and deploys it. CI never touches the cluster.

Let's follow one change from a developer's laptop to production.

There are two halves: CI makes the image, and CD deploys it.

**The CI half:**
1. Developer pushes code to a feature branch
2. CI pipeline triggers: build, test, lint, security scan
3. If all checks pass, Docker image is built and pushed to registry with a unique tag (commit SHA or semantic version)
4. The pipeline does NOT deploy directly to Kubernetes
5. Instead, it updates the GitOps repository with the new image tag

**The handoff** is the key step. CI changes one line in the GitOps repository, the image tag:

```bash
# In CI pipeline, after pushing new image
NEW_TAG="v2.1.0-${GITHUB_SHA:0:7}"

# Clone the GitOps repository
git clone https://github.com/myorg/gitops-config.git
cd gitops-config

# Update the image tag (using yq for YAML editing)
yq eval ".image.tag = \"${NEW_TAG}\"" -i \
    environments/staging/model-server/values.yaml

# Or update a Kustomize image reference
cd environments/staging/model-server
kustomize edit set image myregistry/model-server:${NEW_TAG}

# Commit and push
git config user.email "ci@company.com"
git config user.name "CI Bot"
git add -A
git commit -m "chore: update model-server to ${NEW_TAG}

Automated deployment from CI pipeline.
Source commit: ${GITHUB_SHA}
Build: ${GITHUB_RUN_ID}"
git push
```

**The CD half:**
1. ArgoCD watches the GitOps repository and detects the commit
2. ArgoCD renders the Helm chart or Kustomize overlay with the new values
3. ArgoCD compares rendered output against the cluster's current state
4. ArgoCD detects the image tag difference and applies the change
5. Kubernetes rolls out the new deployment according to its update strategy
6. ArgoCD monitors the rollout and reports health status

The ArgoCD Application watching for these changes:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: model-server-staging
  namespace: argocd
spec:
  project: ml-platform
  source:
    repoURL: https://github.com/myorg/gitops-config.git
    targetRevision: main
    path: environments/staging/model-server
    helm:
      valueFiles:
      - values.yaml
  destination:
    server: https://kubernetes.default.svc
    namespace: ml-staging
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
    - CreateNamespace=true
```

**Use two repositories.** If app code and deployment settings share one repository, every code change gets mixed up with deployment history. So it's better to split them:

- **Application repository:** the code, the Dockerfile, and the CI pipeline. It produces images.
- **GitOps repository** (also called the config repo): the Helm charts, Kustomize files, and settings for each environment. Argo CD reads it, and CI updates the image tag in it.

Now one repository shows you everything that's deployed, and you can give fewer people write access to it.

---

## 8. Automated Sync & Self-Healing

> **In short:** auto-sync deploys changes from Git by itself. Self-heal undoes changes someone made by hand. Prune deletes what you removed from Git.

**Automated sync** means that when you push to Git, Argo CD deploys it without anyone clicking a button. It checks Git about every 3 minutes, or right away if you set up a webhook.

Without it, Argo CD only shows you the difference and waits for someone to press "Sync". Some teams like that for production. Many others keep auto-sync on everywhere and put the human check **earlier**, on the pull request (see Environment Promotion below). Either way, a person approves production changes.

A safe configuration looks like this:

```yaml
syncPolicy:
  automated:
    prune: true          # Delete resources that are in cluster but not in Git
    selfHeal: true       # Revert manual changes made outside Git
    allowEmpty: false    # Never sync an application that renders to zero resources
                         # (prevents accidentally deleting everything if rendering fails)
  syncOptions:
  - PrunePropagationPolicy=foreground  # Wait for dependent resources to be deleted
  - RespectIgnoreDifferences=true      # Respect configured ignore rules
  retry:
    limit: 5             # Retry failed syncs up to 5 times
    backoff:
      duration: 5s
      factor: 2
      maxDuration: 3m    # Maximum wait between retries: 3 minutes
```

**Prune** answers a simple question: if you delete a file from Git, should Argo CD delete the thing it created? Without prune, old resources stay in the cluster forever and cost money. With prune, they're removed. It's usually what you want, but keep `allowEmpty: false`, so a rendering error can't wipe out everything.

**Self-heal** undoes manual changes. If someone edits something with `kubectl`, Argo CD puts it back to what Git says, usually within seconds.

This helps with security too: if an attacker changes a Deployment, the change is quickly undone. It isn't full protection (someone with that much access can do other harm), but it makes quiet changes much harder.

**Webhooks: faster than waiting.**

Instead of checking every 3 minutes, Argo CD can be told right away. Your Git provider sends it a message on every push, and deployment starts within seconds.

In GitHub, add a webhook to `https://<your-argocd-address>/api/webhook` with a shared secret, so Argo CD can check that the message really comes from GitHub.

---

## 9. GitOps Repository Structure Design

> **In short:** organize the repository by environment or by app. Both work. Pick one early and stick to it.

The folder layout decides how easily people can find things and who may change what. Changing it later is painful, so think about it first.

**Pattern 1: Environment-based top-level directories**

```
gitops-config/
├── environments/
│   ├── development/
│   │   ├── model-server/
│   │   │   ├── values.yaml
│   │   │   └── kustomization.yaml
│   │   └── feature-store/
│   │       └── values.yaml
│   ├── staging/
│   │   ├── model-server/
│   │   │   └── values.yaml
│   │   └── feature-store/
│   │       └── values.yaml
│   └── production/
│       ├── model-server/
│       │   └── values.yaml
│       └── feature-store/
│           └── values.yaml
├── charts/                   # Helm charts (if co-located)
│   ├── model-server/
│   └── feature-store/
└── apps/                     # ArgoCD Application manifests
    ├── development.yaml      # ArgoCD App of Apps
    ├── staging.yaml
    └── production.yaml
```

The question "what's running in production?" is easy to answer: look in `environments/production/`. You can also use a CODEOWNERS file, so only certain people can approve changes there.

**Pattern 2: Application-based top-level directories**

```
gitops-config/
├── model-server/
│   ├── base/
│   │   ├── deployment.yaml
│   │   └── service.yaml
│   └── overlays/
│       ├── development/
│       ├── staging/
│       └── production/
├── feature-store/
│   └── ...
└── argocd-apps/
    └── ...
```

Here you see all environments of one app side by side. This suits teams that each own a few services.

**App of Apps** — with dozens of apps, you don't want to create each Application by hand. So you create one parent Application whose only job is to manage the others:

```yaml
# apps/production.yaml - Parent Application
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: production-apps
  namespace: argocd
spec:
  source:
    repoURL: https://github.com/myorg/gitops-config.git
    targetRevision: main
    path: argocd-apps/production    # Directory of Application manifests
  destination:
    server: https://kubernetes.default.svc
    namespace: argocd
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
```

```
argocd-apps/production/
├── model-server.yaml       # ArgoCD Application for model-server
├── feature-store.yaml      # ArgoCD Application for feature-store
├── mlflow.yaml             # ArgoCD Application for MLflow
└── monitoring.yaml         # ArgoCD Application for monitoring stack
```

To add an app, add one file to this folder. The parent finds it and creates it.

**ApplicationSets** go one step further. If you need nearly the same Application for several environments or clusters, write one template and a list:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: model-server
  namespace: argocd
spec:
  generators:
  - list:
      elements:
      - env: development
        cluster: dev-cluster
        url: https://dev-k8s.company.com
        namespace: ml-dev
        replicaCount: "1"
      - env: staging
        cluster: staging-cluster
        url: https://staging-k8s.company.com
        namespace: ml-staging
        replicaCount: "3"
      - env: production
        cluster: prod-cluster
        url: https://prod-k8s.company.com
        namespace: ml-production
        replicaCount: "10"
  template:
    metadata:
      name: 'model-server-{{env}}'
    spec:
      project: ml-platform
      source:
        repoURL: https://github.com/myorg/gitops-config.git
        targetRevision: main
        path: 'environments/{{env}}/model-server'
        helm:
          parameters:
          - name: replicaCount
            value: '{{replicaCount}}'
      destination:
        server: '{{url}}'
        namespace: '{{namespace}}'
```

This makes three Applications. For a new environment, add one entry to the list.

---

## 10. Environment Promotion Strategy

> **In short:** promoting means copying a version number from one environment's file to the next, after it has proved itself.

Promotion moves a change from development to staging to production. With GitOps, that's just a change in Git.

**For production, use a pull request.** Someone (or a script) opens a pull request that changes the version. A teammate reviews and merges it, and Argo CD deploys it. You automatically have a record of who approved what, and when.

```bash
# Promotion script: promote staging to production
STAGING_VERSION=$(yq eval '.image.tag' environments/staging/model-server/values.yaml)

# Create a promotion branch
git checkout -b promote/model-server-${STAGING_VERSION}

# Update production values to match staging
yq eval ".image.tag = \"${STAGING_VERSION}\"" -i \
    environments/production/model-server/values.yaml

git add environments/production/model-server/values.yaml
git commit -m "promote: model-server ${STAGING_VERSION} to production

Promoting version that has been validated in staging.
Staging validation duration: 2 days
Key metrics: p99 latency 145ms, error rate 0.02%"

git push origin promote/model-server-${STAGING_VERSION}
# Create PR automatically via GitHub CLI
gh pr create \
    --title "Promote model-server ${STAGING_VERSION} to production" \
    --body "Automated promotion. Review metrics dashboard before approving."
```

**For development and staging, automate it.** After the tests pass, the pipeline updates the next environment by itself:

```yaml
# GitHub Actions: Auto-promote to staging after dev validation
- name: Promote to staging
  if: github.ref == 'refs/heads/main' && env.DEV_VALIDATION_PASSED == 'true'
  run: |
    cd gitops-config
    NEW_TAG="${{ env.IMAGE_TAG }}"
    
    yq eval ".image.tag = \"${NEW_TAG}\"" -i \
        environments/staging/model-server/values.yaml
    
    git commit -am "auto-promote: model-server ${NEW_TAG} to staging"
    git push
```

**Putting the steps together** — a full path to production often looks like this:

```
CI passes → Deploy to dev (automated)
  ↓
Dev smoke tests pass (automated, ~5min)
  ↓
Deploy to staging (automated)
  ↓
Staging integration tests pass (automated, ~30min)
  ↓
Staging soak period (configured, 24-48 hours)
  ↓
Human approval (manual PR review)
  ↓
Deploy to production (automated after PR merge)
  ↓
Production canary metrics check (automated, 30min)
  ↓
Full production rollout (automated if metrics pass)
```

Each step catches something different. Tests find wrong behavior. Running for a day or two in staging (a "soak") finds slow problems like memory leaks. A person judges the risk. And the canary shows how it does with a few real users.

**See all versions at once** — a tiny script can print which version runs where:

```bash
#!/bin/bash
echo "=== Environment Version Status ==="
for env in development staging production; do
    VERSION=$(yq eval '.image.tag' environments/${env}/model-server/values.yaml)
    echo "${env}: ${VERSION}"
done
# Output:
# development: v2.2.0-abc1234
# staging: v2.1.0-def5678  
# production: v2.0.0-ghi9012
```

---

## 11. Drift Detection & Reconciliation

> **In short:** drift means the cluster no longer matches Git. Argo CD notices it. You decide which differences are fine and which are not.

Drift happens in every real system. The common causes:
- **Emergency fixes.** At 2am, someone runs `kubectl edit` to stop an incident and forgets to put the change into Git.
- **Controllers doing their job.** An autoscaler changes the number of replicas, or a certificate is renewed. That's fine, but it looks like a difference.
- **Half-finished syncs.** A deploy failed in the middle.
- **Changes made outside GitOps,** for example by a cluster administrator.

**How Argo CD finds it** — it regularly compares every resource with Git. It's smart enough to ignore fields that Kubernetes fills in by itself, such as `creationTimestamp`.

**Sync status** in ArgoCD:
- **Synced** — live state matches desired state completely
- **OutOfSync** — differences detected between live and desired state
- **Unknown** — ArgoCD can't determine the sync status (cluster unreachable, rendering failed)

**Health status** (separate from sync status):
- **Healthy** — all resources report healthy (Deployment has desired replicas, all pods running)
- **Progressing** — resources are still being created or updated
- **Degraded** — something is wrong (pod crash loops, insufficient replicas)
- **Missing** — resources declared in Git don't exist in the cluster

**Ignoring expected differences** — if an autoscaler controls the replica count, that isn't a problem to fix. You can tell Argo CD to ignore certain fields:

```yaml
spec:
  ignoreDifferences:
  # Ignore HPA-managed replicas
  - group: apps
    kind: Deployment
    jsonPointers:
    - /spec/replicas
  
  # Ignore auto-generated annotations
  - group: ""
    kind: Service
    jsonPointers:
    - /metadata/annotations/kubectl.kubernetes.io~1last-applied-configuration
  
  # Ignore cert-manager managed certificate data
  - group: ""
    kind: Secret
    name: tls-secret
    jsonPointers:
    - /data
```

**Fixing drift by hand** — if self-heal is off, you decide. Look at what changed and ask whether it was right. If yes, put it into Git. If no, press Sync to undo it.

**After an emergency change** — open a pull request with the same change as soon as the incident is over. Otherwise the next sync may quietly remove your fix. (With self-heal on, the fix is undone almost immediately, so you must pause auto-sync first.)

---

## 12. Secret Management in GitOps

> **In short:** never put a plain password in Git. Store an encrypted version, or store a pointer to the real secret somewhere else.

Here's the problem: GitOps wants everything in Git, but secrets must not be in Git, because many people can read it. There are three common solutions.

(Where the secrets themselves should live, in tools like Vault or AWS Secrets Manager, is covered in Week 5's Security & Governance page.)

| Approach | What's in Git | Where the real secret lives | Best for |
|---|---|---|---|
| **Sealed Secrets** | Encrypted secret | Decrypted only inside the cluster | Small teams, one cluster |
| **External Secrets Operator** | A *reference* to the secret | An external secrets manager | Most production setups |
| **SOPS** | YAML with encrypted values | Encrypted in Git; key in a cloud KMS | Teams that want secrets versioned alongside config |

**Sealed Secrets** works like a mailbox. Anyone can drop a letter in (encrypt with the public key), but only the cluster has the key to open it. You commit the encrypted secret, and a controller in the cluster turns it back into a normal one.

```bash
# Install sealed-secrets controller and kubeseal CLI
# Get the cluster's public key
kubeseal --fetch-cert > sealed-secrets-public-key.pem

# Create and encrypt a secret
kubectl create secret generic db-credentials \
    --from-literal=username=mluser \
    --from-literal=password=supersecret \
    --dry-run=client -o yaml | \
kubeseal --cert sealed-secrets-public-key.pem \
    --format yaml > sealed-secrets/db-credentials.yaml

# The sealed-secrets/db-credentials.yaml is safe to commit to Git
# It looks like:
```

```yaml
apiVersion: bitnami.com/v1alpha1
kind: SealedSecret
metadata:
  name: db-credentials
  namespace: ml-production
spec:
  encryptedData:
    username: AgBy3i...  # Encrypted value
    password: AgCk4j...  # Encrypted value
  template:
    metadata:
      name: db-credentials
      namespace: ml-production
    type: Opaque
```

Someone who reads the repository sees only scrambled text.

The weak point: if the cluster's private key is lost, you can't open any of your sealed secrets again. So back up that key somewhere safe.

**External Secrets Operator (ESO)** is the most common choice for production. The real secret stays in a secrets manager (AWS Secrets Manager, Vault, and so on). Git only contains a **pointer**: "get the password from there". ESO reads the pointer, fetches the value, and creates the Kubernetes Secret.

```yaml
# This is safe to commit to Git - contains no secret values
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: db-credentials
  namespace: ml-production
spec:
  refreshInterval: 1h              # Re-sync from source every hour
  secretStoreRef:
    name: aws-secretsmanager       # Reference to a SecretStore
    kind: ClusterSecretStore
  target:
    name: db-credentials           # Creates this Kubernetes Secret
    creationPolicy: Owner
  data:
  - secretKey: username            # Key in the Kubernetes Secret
    remoteRef:
      key: ml-production/db-credentials  # Key in AWS Secrets Manager
      property: username
  - secretKey: password
    remoteRef:
      key: ml-production/db-credentials
      property: password
```

A second object tells ESO how to log in to AWS (here with a service account that has an IAM role, so there's no stored key):

```yaml
apiVersion: external-secrets.io/v1
kind: ClusterSecretStore
metadata:
  name: aws-secretsmanager
spec:
  provider:
    aws:
      service: SecretsManager
      region: us-east-1
      auth:
        jwt:
          serviceAccountRef:
            name: external-secrets-sa
            namespace: external-secrets
```

Why teams like it: to change a password, you update it in one place, and ESO picks it up within the refresh time. The secrets manager also logs who read what.

**SOPS** encrypts only the **values** in a YAML file, so you can still see its structure:

```yaml
# Before encryption (not committed)
database:
  username: mluser
  password: supersecret

# After sops encryption (safe to commit)
database:
    username: ENC[AES256_GCM,data:abc123,tag:xyz]
    password: ENC[AES256_GCM,data:def456,tag:uvw]
sops:
    kms:
    - arn: arn:aws:kms:us-east-1:123456789:key/my-key
```

Argo CD needs a plugin (such as KSOPS or helm-secrets) to decrypt these files when it deploys.

---

## 13. Rollback Strategies in GitOps

> **In short:** to go back, undo the change in Git. Argo CD then puts the old version back.

Every earlier state is still in the Git history, so a rollback is just one more commit.

**`git revert`** is the best way. It adds a new commit that undoes the bad one, so the history shows the whole story:

```bash
# Identify the commit that caused the problem
git log --oneline environments/production/model-server/

# a1b2c3d deploy: model-server v2.2.0 to production
# d4e5f6g deploy: model-server v2.1.0 to production
# g7h8i9j deploy: model-server v2.0.0 to production

# Revert the problematic deployment
git revert a1b2c3d --no-edit
git push origin main

# ArgoCD detects the new commit (which reverts to v2.1.0 image tag)
# and syncs the cluster back to v2.1.0
```

This is useful later, when you review the incident.

**Changing the tag directly** does the same thing and can be quicker when several commits have piled up:

```bash
# Quickly update the image tag to the previous known-good version
PREVIOUS_VERSION="v2.1.0"

yq eval ".image.tag = \"${PREVIOUS_VERSION}\"" -i \
    environments/production/model-server/values.yaml

git add environments/production/model-server/values.yaml
git commit -m "emergency rollback: model-server to ${PREVIOUS_VERSION}

INCIDENT: INC-1234
Reason: v2.2.0 causing elevated error rates on transaction processing
Rolling back to last known good version
"
git push
```

**`argocd app rollback`** goes back without touching Git at all:

```bash
# See the deployment history, with an ID for each entry
argocd app history model-server-production

# Go back to one of those IDs
argocd app rollback model-server-production 14

# Or in the ArgoCD UI: History and Rollback → select revision → Rollback
```

It's fast, but it has two catches. It only works when **auto-sync is off** (otherwise Argo CD would put the new version straight back). And now the cluster no longer matches Git, so Argo CD shows OutOfSync. Follow up with a `git revert` so they match again.

**Sync waves: stopping a bad sync early.**

Sync waves control the **order** in which Argo CD applies resources. Argo CD waits for each wave to become healthy before starting the next one. If a wave never becomes healthy, the sync stops there, so later resources are never touched:

```yaml
# Wave -1: run the database migration Job first
# Wave 0 (default): the Deployment only starts once the migration has succeeded
metadata:
  annotations:
    argocd.argoproj.io/sync-wave: "-1"   # Lower numbers run earlier
```

Sync waves **stop** a bad deploy, but they don't undo it. For an automatic rollback, use **Argo Rollouts** (covered in Week 5's Advanced Deployment Strategies). It sends a little traffic to the new version, watches the metrics, and switches back by itself if they look bad.

**Be careful with data** — GitOps only rolls back what's in Kubernetes. If the new version changed the database, the old version may not understand it anymore. The same goes for a model and its features. Write down in your runbook what else must be rolled back.

---

## 14. Multi-Cluster Deployment Patterns

> **In short:** one Argo CD can manage many clusters. An ApplicationSet creates the same app in each of them, and you roll out one region at a time.

Growing teams usually end up with more than one cluster.
**Why multiple clusters:**

- **Separation:** if staging has its own cluster, a problem there can't take down production.
- **Distance:** users in Asia get faster answers from a cluster in Asia.
- **Several clouds:** sometimes required by law or by a customer.
- **Smaller accidents:** a failed upgrade breaks one cluster, not all of them. (This is called limiting the **blast radius**.)

**Managing them with Argo CD:**

You can run one Argo CD for all clusters (**hub and spoke**) or a separate one in each cluster.

With hub and spoke, one central Argo CD has access to all the others:

```yaml
# ApplicationSet deploying to multiple clusters
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: model-server-global
  namespace: argocd
spec:
  generators:
  - clusters:
      selector:
        matchLabels:
          environment: production  # Select all clusters labeled as production
  template:
    metadata:
      name: 'model-server-{{name}}'
    spec:
      project: ml-platform
      source:
        repoURL: https://github.com/myorg/gitops-config.git
        targetRevision: main
        path: 'clusters/{{name}}/model-server'
      destination:
        server: '{{server}}'
        namespace: ml-production
      syncPolicy:
        automated:
          selfHeal: true
          prune: true
```

Every cluster with the label `environment: production` gets the app. Add a new cluster with that label, and it's included automatically.

**GitOps repository structure for multi-cluster:**

```
gitops-config/
├── base/                            # Shared base configurations
│   └── model-server/
│       ├── deployment.yaml
│       └── service.yaml
├── clusters/
│   ├── us-east-1/
│   │   ├── cluster.yaml             # Cluster metadata/labels
│   │   └── model-server/
│   │       └── values.yaml          # US-East specific values
│   ├── eu-west-1/
│   │   └── model-server/
│   │       └── values.yaml          # EU-West specific values
│   └── ap-southeast-1/
│       └── model-server/
│           └── values.yaml
├── environments/
│   ├── staging/
│   └── production/
└── argocd-apps/
    ├── applicationsets/
    │   └── model-server.yaml        # ApplicationSet for all clusters
    └── apps/
```

**Roll out one region at a time** — don't update the whole world at once. If something goes wrong in the first region, stop there:

```
Deploy to us-east-1 (primary region, ~10% of traffic)
  ↓ Wait 30 minutes, validate metrics
Deploy to eu-west-1 (25% of traffic)
  ↓ Wait 30 minutes, validate metrics
Deploy to ap-southeast-1 (remaining traffic)
  ↓ Validate global metrics
Complete
```

Argo CD doesn't do this waiting on its own by default. Teams usually use a pipeline that updates one cluster's file at a time, or the "progressive syncs" feature of ApplicationSets. Argo Rollouts handles the gradual rollout **inside** each cluster.

**Cluster registration in ArgoCD:**

```bash
# Add a new cluster to ArgoCD management
argocd cluster add my-new-cluster-context \
    --name production-us-west-2 \
    --label environment=production \
    --label region=us-west-2

# ArgoCD creates a service account in the target cluster
# with necessary RBAC permissions and stores the credentials
```

---

## 15. Observability in GitOps Workflows

> **In short:** watch your deployment system too. Are syncs failing? What changed just before the error rate went up?

So far we've monitored apps. Here we monitor the thing that deploys them.

**Argo CD metrics** — Argo CD gives Prometheus useful numbers:

```promql
# Number of applications in each sync status
argocd_app_info{sync_status="OutOfSync"}  # Applications that have drifted

# Application health status
argocd_app_info{health_status="Degraded"}  # Applications with health problems

# Average sync duration: how long do deployments take? (needs a recent Argo CD version)
sum by (name) (rate(argocd_app_sync_duration_seconds_total[1h]))
  / sum by (name) (rate(argocd_app_sync_total[1h]))

# Requests waiting for the Repository Server (a growing number means it's overloaded)
argocd_repo_pending_request_total

# Number of sync operations over time (deployment frequency metric)
rate(argocd_app_sync_total[1h])
```

**DORA metrics** — four well-known numbers that show how well a team delivers software. GitOps makes them easy to collect:

| Metric | Question | Where to find it |
|---|---|---|
| **Deployment frequency** | How often do we deploy? | `argocd_app_sync_total` for production apps |
| **Lead time for changes** | How long from code commit to production? | Commit time compared with sync finish time |
| **Change failure rate** | How many deployments cause trouble? | Reverts and incidents ÷ all deployments |
| **Time to restore service** | How fast do we recover? | From the first alert until it's healthy again |

**Audit trail** — Git shows who changed what and why. Argo CD's history shows when it reached each cluster. Together they answer almost every question an auditor will ask, including for standards like SOX, HIPAA, and PCI-DSS.

**Alerting on GitOps health:**

```yaml
# Alertmanager rule for sync failures
groups:
- name: argocd-alerts
  rules:
  - alert: ArgoCDAppOutOfSync
    expr: |
      argocd_app_info{sync_status="OutOfSync", project="ml-platform"} == 1
    for: 30m
    labels:
      severity: warning
    annotations:
      summary: "ArgoCD application {{ $labels.name }} is out of sync"
      description: "Application has been OutOfSync for 30 minutes - manual intervention may be required"
  
  - alert: ArgoCDAppDegraded
    expr: |
      argocd_app_info{health_status="Degraded"} == 1
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "ArgoCD application {{ $labels.name }} is degraded"
  
  - alert: ArgoCDSyncFailed
    expr: |
      increase(argocd_app_sync_total{phase=~"Error|Failed"}[10m]) > 0
    for: 0m
    labels:
      severity: high
    annotations:
      summary: "ArgoCD sync failed for {{ $labels.name }}"
```

> **Why `increase(...)`?** `argocd_app_sync_total` is a **counter**: it only goes up and never resets on its own. Writing `argocd_app_sync_total{phase="Error"} > 0` would fire forever after the very first failure. `increase(...[10m]) > 0` fires only if a **new** failure happened in the last 10 minutes. (Counters and PromQL were introduced in Week 1's Observability page.)

**A Grafana dashboard for GitOps** should show: how many apps are in sync and healthy, how often you deploy, how long it takes, the latest deployments, and which apps drift most often (someone may be changing them by hand).

**Notification integration** — ArgoCD's notification controller sends messages to Slack, PagerDuty, or email (the two alert templates are left out here to keep it short):

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: argocd-notifications-cm
data:
  trigger.on-sync-succeeded: |
    - description: Notify on successful sync
      send: [slack-deployment]
      when: app.status.operationState.phase in ['Succeeded']
  
  trigger.on-sync-failed: |
    - description: Alert on sync failure  
      send: [slack-alerts, pagerduty]
      when: app.status.operationState.phase in ['Error', 'Failed']
  
  template.slack-deployment: |
    message: |
      :white_check_mark: *Deployed {{ .app.metadata.name }}*
      Version: {{ .app.status.summary.images | join ", " }}
      Commit: {{ .app.status.operationState.syncResult.revision | trunc 8 }}
      Author: {{ (call .repo.GetCommitMetadata .app.status.operationState.syncResult.revision).Author }}
```

**Show deployments on your app dashboards** — mark each deployment as a line on the graph in Grafana. If response times jump at 14:23 and there's a line at 14:21, you know where to look first.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **GitOps principles** | Declarative, versioned, pulled automatically, continuously reconciled |
| **Declarative deployments** | Describe the end state in YAML; safe to apply again and again |
| **Argo CD architecture** | API server, repo server, application controller; the `Application` object ties Git to a cluster |
| **Helm** | Templated packages (charts) with layered values files |
| **Kustomize** | Plain YAML base plus per-environment patches |
| **Deployment via GitOps** | CI builds the image and updates a tag in Git; Argo CD deploys it |
| **Sync and self-heal** | Auto-apply changes from Git; revert manual edits; prune deleted resources |
| **Repo structure** | Environment- or app-based folders; App of Apps and ApplicationSets to scale |
| **Promotion** | dev → staging → production by changing Git, gated by tests and PR review |
| **Drift** | Synced/OutOfSync and Healthy/Degraded; ignore expected changes like HPA replicas |
| **Secrets** | Never plain text in Git: use External Secrets Operator, Sealed Secrets, or SOPS |
| **Rollback** | `git revert` (preferred), or Argo Rollouts for automatic canary rollback |
| **Multi-cluster** | One ApplicationSet can target many clusters, rolled out region by region |
| **Observability** | Argo CD metrics, DORA metrics, alerts, and deployment markers on dashboards |

The key idea: **Git is the single source of truth for what's running.** Deploying, auditing, and rolling back all become Git operations, and an agent in the cluster keeps reality matching Git.

Next, in **Internal Developer Platform (IDP)**, we'll take everything from Week 4 (Terraform, GitOps, Helm) and wrap it in self-service tools, so a data scientist can get a new model service, with all of this set up correctly, by filling out a form.
