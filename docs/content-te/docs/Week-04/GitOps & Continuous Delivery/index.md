---
title: "GitOps & Continuous Delivery"
description: "Git లో రాసిందే cluster లో నడిచేలా: ArgoCD, Helm, Kustomize, secrets, drift, rollback, dev నుంచి production దాకా దారి."
weight: 20
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో Terraform పునాది కట్టింది: network, Kubernetes cluster, storage. ఇప్పుడు ఆ cluster మీద **apps** పెట్టాలి (model server, feature store, MLflow, monitoring), రోజుకి చాలాసార్లు జాగ్రత్తగా update చేయాలి.

Week 1 లో చూసిన CI/CD pipeline: build, test, Docker image push, చివర్లో `kubectl apply`. GitOps ఆ **చివరి step ని** మారుస్తుంది.

ఇంట్లో **AC** ని ఊహించుకోండి. మీరు 24 అని పెడతారు, అంతే. Room ఎంత ఉందో అదే చూస్తూ, వేడెక్కితే చల్లబరుస్తుంది. ఎవరైనా తలుపు తెరిచినా గమనించి సరిచేస్తుంది. GitOps లో:

- **Git** లో మీరు పెట్టిన temperature ఉంటుంది (cluster ఎలా ఉండాలో)
- **Argo CD** ఆ AC (ఎప్పుడూ పోల్చి సరిచేస్తుంది)
- **Cluster** ఆ room

```text
Developer ──► App repo ──► CI builds & pushes image ──► CI updates image tag in GitOps repo
                                                                     │
                                                                     ▼
              Kubernetes cluster ◄── Argo CD pulls & applies ◄── GitOps repo (desired state)
                      │                        ▲
                      └──── live state ────────┘  (compared continuously)
```

ఈ page లో: GitOps సూత్రాలు, Argo CD ఎలా పనిచేస్తుంది, **Helm**, **Kustomize** తో apps ని pack చేయడం, dev నుంచి production కి మార్పులు వెళ్లే దారి, secrets, drift, rollback, చాలా clusters.

---

## 1. GitOps Principles {#1-gitops-principles}

> **ఒక్క మాటలో:** ఏం నడవాలో Git చెప్తుంది. Cluster లోపల ఉన్న ఒక robot దాన్ని ఎప్పుడూ నిజం చేస్తూ ఉంటుంది.

ముందు సమస్య ఏంటో చూద్దాం.

GitOps రాకముందు, ఎవరో ఒకరు లేదా pipeline `kubectl apply`, `helm upgrade` నడిపి cluster ని మార్చేవాళ్లు. పనిచేసేది, కానీ ఇప్పుడు cluster లో **నిజంగా ఏం ఉందో** ఎక్కడా రాసి ఉండేది కాదు. Access ఉన్న ఎవరైనా నేరుగా మార్చేయొచ్చు, గుర్తు కూడా మిగలదు. తేడా వస్తే ఎవరు, ఎప్పుడు, ఏం మార్చారో వెతకడం నరకం. Cluster పోతే జ్ఞాపకం నుంచి మళ్లీ కట్టాలి.

**GitOps** అంటే: infrastructure, app config రెండిటికీ Git ఏ ఏకైక నిజం. ఒక agent ఎప్పుడూ, నడుస్తున్నది Git లో ఉన్నట్టే ఉండేలా చూస్తుంది.

ఈ పేరు 2017 లో Weaveworks (Flux tool చేసిన company) పెట్టింది. ఇప్పుడు నాలుగు సూత్రాలని CNCF కింద **OpenGitOps** project చూసుకుంటుంది:

**Declarative:** "ఇది లేకపోతే చేయి, తప్పుగా ఉంటే మార్చు" అని scripts రాయరు. "ఇది ఇలా ఉండాలి" అని రాస్తారు, మిగతాది tool చూసుకుంటుంది. Kubernetes manifests, Helm charts, Terraform files ఇలాంటివే. Kubectl commands ఉన్న shell script GitOps కాదు.

**Versioned and Immutable:** అన్నీ Git లో, పూర్తి history తో. Protected branch లో (force-push ఆపేసి ఉంటే) పోయిన మంగళవారం 2 గంటలకి ఏం deploy అయిందో ఎవరూ చెరిపేయలేరు. ఎవరు, ఏం, ఎప్పుడు, ఎందుకు, ముందు ఏం ఉండేది, అన్నీ ఉంటాయి. Audit వాళ్లకి పండగ, అర్ధరాత్రి on-call లో ఉన్నవాళ్లకి ప్రాణం.

**Pulled automatically:** బయటి నుంచి తోయడం కాదు, cluster **లోపల** ఉన్న agent (ArgoCD, Flux) Git ని చూసి తనే తీసుకుంటుంది. బయటి CI కి cluster తాళాలు ఇవ్వక్కర్లేదు. Courier మనిషికి ఇంటి తాళం ఇవ్వడం కాదు, gate దగ్గర పెడితే మనమే తెచ్చుకున్నట్టు.

**Continuously reconciled:** ఒక్కసారి apply చేసి వదిలేయదు. Git ని, cluster ని ఎప్పుడూ చూస్తూ ఉంటుంది. ఎవరైనా చేత్తో మారిస్తే వెనక్కి మారుస్తుంది. Cluster తనని తనే బాగుచేసుకుంటుంది.

అన్నీ కలిస్తే: Git చూస్తే production లో ఏం ఉందో తెలుస్తుంది. Deploy అంటే YAML లో ఒక value మార్చి push చేయడం. Cluster పోతే కొత్త cluster కి అదే Git చూపిస్తే చాలు. Cluster తాళాలు బయటికి వెళ్లవు.

CI పోదు. Build, test, image push అన్నీ పాత పద్ధతిలోనే. మారేది CD భాగం మాత్రమే.

| | Push-based CD (పాత పద్ధతి) | Pull-based CD (GitOps) |
|---|---|---|
| **ఎవరు మారుస్తారు?** | CI pipeline `kubectl`/`helm` నడుపుతుంది | Cluster లోపల ఉన్న agent |
| **Cluster credentials** | CI లో దాస్తారు | Cluster లోపలే ఉంటాయి |
| **చేత్తో `kubectl edit`** | తర్వాత deploy దాకా అలాగే ఉంటుంది | కనిపెడుతుంది, (మీరు కావాలంటే) వెనక్కి మారుస్తుంది |
| **ఏం deploy అయింది?** | Cluster చూడాలి | Git repo చదవాలి |
| **Rollback** | పాత pipeline మళ్లీ నడపాలి | `git revert` |

ఎక్కువమంది వాడే agents **Argo CD**, **Flux**, రెండూ CNCF graduated projects. మంచి web UI ఉందని ఇక్కడ Argo CD వాడతాం, ఆలోచనలు Flux కి కూడా అవే.

---

## 2. Declarative Infrastructure & Deployments {#2-declarative-infrastructure--deployments}

> **ఒక్క మాటలో:** ఏం కావాలో చెప్పండి, ఎలా చేయాలో కాదు. అప్పుడు అదే file ని ఎన్నిసార్లు apply చేసినా safe.

ముందు page లో declarative, imperative చూశాం. GitOps లో ఇది ఎందుకు ప్రాణమో చూద్దాం.

**Declarative** అంటే ఏం కావాలో చెప్పడం. **Imperative** అంటే ఏం చేయాలో ఒక్కో step చెప్పడం.

5 replicas తో nginx Deployment కావాలి. Imperative గా:

```bash
kubectl create deployment nginx --image=nginx
kubectl scale deployment nginx --replicas=5
```

Declarative గా:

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

దీన్ని `kubectl apply -f deployment.yaml` తో apply చేస్తారు.

చూడటానికి చిన్న తేడా, పనిలో చాలా పెద్ద తేడా:

**Imperative commands రెండుసార్లు నడిపితే** ఇప్పటికే ఉన్నదాన్ని మళ్లీ create చేయాలని చూసి fail అవుతుంది.

**Declarative file రెండుసార్లు apply చేస్తే** రెండోసారి ఏమీ జరగదు. అన్నీ సరిగ్గానే ఉన్నాయి అని Kubernetes కి తెలుసు.

**మార్చాలంటే imperative లో** ఇప్పుడు ఏం ఉందో ముందు తెలియాలి, దాన్ని బట్టి కొత్త command రాయాలి.

**Declarative లో** `replicas: 5` ని `replicas: 3` చేసి apply చేస్తే చాలు. ఇప్పుడు ఎన్ని ఉన్నాయో తెలియక్కర్లేదు.

**Drift కనిపెట్టడం:** ఎవరైనా చేత్తో 7 replicas చేశారు. Tool కి తెలుసు: ఉండాల్సింది 5, ఉన్నది 7. వెనక్కి మారుస్తుంది. Commands కి అయితే ఎన్ని ఉండాలో అసలు రాసి లేదు, దేనితో పోల్చాలి?

**Documentation:** YAML చదివితే ఏం ఉందో తెలుస్తుంది. Script చదివితే ఏ commands నడిపారో మాత్రమే తెలుస్తుంది.

GitOps లో **అన్నీ** declarative గా ఉండాలి, ఎందుకంటే మొత్తం Git లో ఉండాలి. ఎవరో చేత్తో చేసి ఎక్కడా రాయనిదాన్ని GitOps చూసుకోలేదు. అందుకే Kubernetes YAML, Helm charts, Kustomize overlays ఇక్కడ ఇటుకలు.

---

## 3. ArgoCD Architecture {#3-argocd-architecture}

> **ఒక్క మాటలో:** Argo CD లో మూడు ముఖ్య భాగాలు: ఒకటి Git చదువుతుంది, ఒకటి Git ని cluster తో పోలుస్తుంది, ఒకటి web page, API ఇస్తుంది.

**ArgoCD** Kubernetes కి ఎక్కువమంది వాడే GitOps tool. Cluster లోపలే నడుస్తూ, Git repos ని గమనిస్తూ, cluster ని వాటికి సరిపోయేలా ఉంచుతుంది. తను కూడా కొన్ని Kubernetes deployments కలిసిందే. భాగాలు ఇవి:

**API Server:** ముందు తలుపు. UI, CLI అన్నీ దీనితోనే మాట్లాడతాయి (REST, gRPC). Login, ఎవరు ఏ app ని sync చేయొచ్చో (RBAC), Applications తయారుచేయడం, మార్చడం అన్నీ ఇక్కడ. బయటివాళ్లు చేరుకునేది దీన్ని మాత్రమే.

**Repository Server:** Git ని clone చేసి, Helm, Kustomize, Jsonnet లేదా మామూలు YAML నుంచి అసలు Kubernetes manifests తయారుచేస్తుంది. ఏదీ శాశ్వతంగా దాచదు, కానీ మళ్లీ మళ్లీ clone చేయకుండా cache ఉంచుకుంటుంది.

**Application Controller:** గుండె. ప్రతి app కి Git లో ఉండాల్సినది, cluster లో నిజంగా ఉన్నది పోలుస్తూ ఉంటుంది. తేడా ఉండి auto-sync on ఉంటే సరిచేస్తుంది. Off ఉంటే తేడా చూపించి, మనిషి కోసం ఆగుతుంది. Cluster లోపలే, తన సొంత service account తో పనిచేస్తుంది కాబట్టి credentials బయటికి వెళ్లవు.

**Dex:** Login కోసం. GitHub, Google, LDAP, SAML తో మీ company accounts తోనే ArgoCD లోకి వెళ్లొచ్చు. తప్పనిసరి కాదు, పెద్ద companies లో మామూలే.

**Redis:** Cache. Git మారకపోతే ప్రతిసారీ మళ్లీ తయారుచేయకుండా పాతదే వాడుతుంది.

**Application object:** ArgoCD కి మీరు ఇచ్చే సూచన పత్రం: ఏ Git repo, ఏ path, ఏ cluster, ఏ namespace, Helm ఆ Kustomize ఆ, తనే sync చేయాలా వద్దా:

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

**AppProject:** ఒక team ఎక్కడ దాకా వెళ్లొచ్చో గీత. ఏ repos, ఏ clusters, ఏ namespaces, ఏ resource types. ML team ML namespaces కే, data team data namespaces కే. పొరపాటున కూడా పక్కవాళ్ల ఇంట్లోకి వెళ్లలేరు.

---

## 4. Helm Chart Fundamentals {#4-helm-chart-fundamentals}

> **ఒక్క మాటలో:** Helm అంటే Kubernetes కి `pip` లాంటిది. Chart అంటే YAML templates package. అందులో ఖాళీలని `values.yaml` నింపుతుంది.

**Helm** అంటే Kubernetes కి package manager. `pip install` Python package ని దానికి కావాల్సినవాటితో install చేసినట్టు, `helm install` ఒక Kubernetes app ని మొత్తంగా install చేస్తుంది.

ఎందుకు కావాలి? నిజమైన app ఒక్క YAML కాదు. Deployment, Service, ConfigMap, Secret, Ingress, HPA, ServiceMonitor, RBAC, ఒక్కోసారి PersistentVolumeClaim. 8 కంటే ఎక్కువ files, అన్నిటిలో పేర్లు, labels సరిపోవాలి. ప్రతి app కి, ప్రతి environment కి copy చేసి మార్చడం అంటే తప్పులకి ఆహ్వానం.

Helm లో YAML లో ఖాళీలు వదిలి రాస్తారు, install చేసేటప్పుడు Helm నింపుతుంది. Wedding card template లాంటిది: design అదే, పేర్లు, తేదీ మారతాయి. Templates, default values, వివరాలు అన్నీ కలిసిన package ని **Chart** అంటారు.

**Chart లోపల:**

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

**Chart.yaml** ఇది ఏ chart అని చెప్తుంది:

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

**values.yaml** లో మార్చగలిగే settings, వాటి defaults:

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

**Template file** లో ఆ values ని ఇలా వాడతారు:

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

**Install, upgrade, rollback commands:**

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

ప్రతి install, upgrade ని Helm గుర్తుపెట్టుకుంటుంది, అందుకే rollback చేయగలదు. కానీ GitOps లో అసలైన రికార్డు Git history ఏ.

---

## 5. Helm Templating & Values Management {#5-helm-templating--values-management}

> **ఒక్క మాటలో:** `{{ ... }}` అంటే Helm నింపాల్సిన ఖాళీ. Defaults కి ఒక file, ఒక్కో environment కి తేడాలు మాత్రమే ఉన్న చిన్న file పెట్టుకోండి.

Helm templates Go భాషలోని template పద్ధతిలో రాస్తారు. మంచి chart కి, మామూలు chart కి తేడా ఇక్కడే.

**తరచుగా కనిపించేవి:**

`{{ .Values.key }}`: values.yaml నుంచి ఒక value. లోపల ఉన్నది కావాలంటే dots తో: `{{ .Values.image.repository }}`

`{{ .Release.Name }}`: install చేసేటప్పుడు ఇచ్చిన పేరు. Resources కి పేర్లు పెట్టడానికి ఎక్కువగా వాడతారు.

`{{ .Chart.Name }}`, `{{ .Chart.Version }}`: Chart.yaml నుంచి.

`{{- ... -}}`: `-` గుర్తు ముందు, వెనక ఖాళీలని తీసేస్తుంది, output లో ఖాళీ lines రావు.

`{{ if .Values.feature.enabled }}...{{ end }}`: ఇది on ఉంటేనే ఈ భాగం పెట్టు.

`{{ range .Values.list }}...{{ end }}`: list లో ఒక్కోదానికి ఒకసారి.

`{{ toYaml .Values.resources | nindent 10 }}`: ఒక గుంపు values ని YAML గా మార్చి, సరైన ఖాళీతో పెట్టు. Resource requests లాంటివాటికి తప్పనిసరి.

`{{ required "Image tag is required" .Values.image.tag }}`: ఇవ్వకపోతే ఈ message తో ఆపేయి.

`{{ default "latest" .Values.image.tag }}`: ఖాళీగా ఉంటే ఇది వాడు.

**`_helpers.tpl` లో named templates:** మళ్లీ మళ్లీ వచ్చేవాటిని ఒక్కసారి రాసుకోవడానికి:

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

తర్వాత ఎక్కడైనా `{{ include "model-server.fullname" . }}` అని పిలిస్తే చాలు, పేర్లన్నీ ఒకేలా వస్తాయి.

**Environments కి values ఎలా?** చాలామంది తప్పు చేసే చోటు. తప్పు దారి: ప్రతి environment కి పూర్తి values file, 95% ఒకటే copy. సరైన దారి: పొరలు. ఒక base file, ఒక్కో environment కి **తేడా ఉన్నవి మాత్రమే**.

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

Production కి కలిసేవి: base values.yaml, దాని మీద values-production.yaml, దాని మీద deploy సమయంలో `--set` తో ఇచ్చేవి (CI ఇచ్చే image tag లాంటివి). మామూలు దోసె, మీద మసాలా, మీద నెయ్యి.

**Schema తో check:** `values.schema.json` తప్పు values ని ముందే పట్టుకుంటుంది:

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

ఎవరైనా `image.tag: "latest"` అని పెడితే, cluster దాకా వెళ్లకముందే Helm కాదంటుంది.

**Helm hooks:** Install, upgrade లో ప్రత్యేక సమయాల్లో నడిచే jobs. Pre-install: resources తయారయ్యే ముందు (database migration, secrets). Post-install: అన్నీ రెడీ అయ్యాక (smoke test, message పంపడం). Pre-upgrade, post-upgrade కూడా ఇంతే. ఉదాహరణకి, కొత్త app మొదలయ్యే ముందే database మార్పులు అయిపోవాలి:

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

## 6. Kustomize Basics {#6-kustomize-basics}

> **ఒక్క మాటలో:** Kustomize లో ఖాళీలు ఉండవు. మామూలు YAML ని base గా పెట్టి, ఒక్కో environment కి చిన్న మార్పులు పైన కలుపుతారు.

Helm కి ఇంకో దారి. Helm లో ఖాళీలు నింపుతారు. **Kustomize** లో మామూలు YAML తీసుకుని, దాని మీద మార్పులు (patches) వేస్తారు. ఏది గొప్ప అని కాదు, ఒక్కోటి ఒక్కో చోట బాగుంటుంది.

Kustomize ఆలోచన: base YAML అలాగే తీసుకుని apply చేసినా పనిచేయాలి. ఒక్కో environment కి కావాల్సిన తేడాలు విడి patches గా. అందుకే base files చదవగానే అర్థమవుతాయి. Helm templates అయితే render చేస్తేగానీ అర్థం కావు.

**Folders ఇలా:**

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

**Base kustomization.yaml** లో ఏ files ఉన్నాయో:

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

**Overlay kustomization.yaml** base ని తీసుకుని మార్పులు చేస్తుంది:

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

**Patch file** లో మార్చాల్సినవి మాత్రమే:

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

ఇది base Deployment లో ఈ fields మాత్రమే మారుస్తుంది, మిగతాదంతా అలాగే. Tailor దగ్గర readymade shirt చేతులు మాత్రం తగ్గించినట్టు.

Deploy చేయకముందే చివరికి ఏం వస్తుందో `kubectl kustomize overlays/production` తో చూడొచ్చు (Kustomize `kubectl` లోపలే ఉంది). నేరుగా apply చేయాలంటే `kubectl apply -k overlays/production`.

> **`namePrefix` గురించి:** overlay `prod-` ని ముందు కలుపుతుంది, చివరి పేరు `prod-model-server`. కానీ patches లో **పాత** పేరే (`model-server`) రాయాలి, ఎందుకంటే Kustomize ముందు patches వేసి, తర్వాత పేరు మారుస్తుంది.

**Strategic merge patches** (పైన చూసినవి) Kubernetes ని అర్థం చేసుకుంటాయి. Pod లో ఒక container కలిపే patch ఇస్తే, ఉన్నవాటి పక్కన కలుపుతుంది, మొత్తం మార్చేయదు.

**JSON patches** ఒక్క field ని సరిగ్గా గురిపెట్టి మార్చడానికి:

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

**ఎప్పుడు ఏది?** మీ సొంత apps, చిన్న తేడాలు (labels, replicas, images), మామూలు YAML ఇష్టమైతే Kustomize. వేరేవాళ్లు install చేసుకోవడానికి app ఇస్తుంటే, conditions, loops కావాలంటే, లేదా ఇప్పటికే మంచి chart ఉన్న బయటి software అయితే Helm.

| | Helm | Kustomize |
|---|---|---|
| **పద్ధతి** | ఖాళీలు ఉన్న templates | మామూలు YAML, పైన patches |
| **Base files చదివితే అర్థమవుతాయా?** | కావు (render చేయాలి) | అవును (సరైన YAML) |
| **Logic (if/loops)** | ఉంది | లేదు (కావాలనే) |
| **Pack చేసి పంచుకోవడం** | చాలా బాగుంటుంది (chart repos, OCI registries) | తక్కువ |
| **దేనికి మంచిది?** | బయటి software, మీరు పంచే apps | మీ సొంత apps, చాలా environments లో |

చాలా teams **రెండూ** వాడతాయి: cert-manager, ingress-nginx, Prometheus లాంటివాటికి Helm, తమ సొంత apps కి Kustomize.

---

## 7. Application Deployment via GitOps {#7-application-deployment-via-gitops}

> **ఒక్క మాటలో:** CI image build చేసి, కొత్త version ని Git లో రాస్తుంది. Argo CD అది చూసి deploy చేస్తుంది. CI cluster ని ఎప్పుడూ ముట్టుకోదు.

ఇప్పుడు అన్నీ కలిపి: developer code push చేసినప్పటి నుంచి production లో నడిచేదాకా.

రెండు భాగాలు. **CI** image ని తయారుచేసి check చేస్తుంది. **CD** దాన్ని deploy చేస్తుంది.

**CI భాగం** (పాత push పద్ధతి):

1. Developer ఒక branch కి code push చేస్తారు
2. CI నడుస్తుంది: build, test, lint, security scan
3. అన్నీ pass అయితే Docker image తయారై, ప్రత్యేకమైన tag తో (commit SHA లేదా version) registry కి వెళ్తుంది
4. Pipeline Kubernetes కి నేరుగా deploy **చేయదు**
5. బదులుగా, GitOps repo లో కొత్త image tag రాస్తుంది

**GitOps repo మార్చడం** ఇక్కడ బ్యాటన్ అందించే క్షణం. పాత tag తీసి కొత్తది పెట్టి commit:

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

**CD భాగం** (pull పద్ధతి):

1. ArgoCD కొత్త commit ని గమనిస్తుంది
2. Helm లేదా Kustomize తో కొత్త values పెట్టి manifests తయారుచేస్తుంది
3. Cluster లో ఇప్పుడు ఉన్నదానితో పోలుస్తుంది
4. Image tag వేరుగా ఉందని చూసి మార్పు apply చేస్తుంది
5. Kubernetes rolling update చేస్తుంది
6. బాగా అయిందా లేదా ArgoCD చూసి చెప్తుంది

ఈ మార్పులని గమనించే ArgoCD Application:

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

**App repo, GitOps repo వేరుగా ఉంచండి.** ఒకే repo లో పెడితే, ప్రతి code మార్పు deployment తో కలిసిపోతుంది, history గందరగోళం అవుతుంది.

**App repo:** Code, Dockerfile, CI pipeline. Docker images తయారుచేస్తుంది.

**GitOps repo** (config repo, manifests repo అని కూడా అంటారు): Helm charts, Kustomize overlays, environment values. ArgoCD చదివేది ఇదే. Deployment మార్పులు మాత్రమే ఉంటాయి.

లాభం: ఈ ఒక్క repo చదివితే ఎక్కడ ఏం నడుస్తోందో తెలుస్తుంది. Config మార్చడానికి app CI అంతా నడవక్కర్లేదు. Access కూడా వేరుగా ఇవ్వొచ్చు: code రాసేవాళ్లు చాలామంది, deployment మార్చేవాళ్లు కొద్దిమంది.

---

## 8. Automated Sync & Self-Healing {#8-automated-sync--self-healing}

> **ఒక్క మాటలో:** Auto-sync Git మార్పులని తనే deploy చేస్తుంది. Self-heal ఎవరైనా చేత్తో మార్చినవి వెనక్కి తెస్తుంది. Prune మీరు Git లోంచి తీసేసినవి delete చేస్తుంది.

ఈ రెండూ లేకపోతే ArgoCD ఒక అందమైన `kubectl apply` మాత్రమే. ఇవి ఉంటే అది ఎప్పుడూ కాపలా కాసే system.

**Automated sync:** Git మారగానే, మనిషి లేకుండా cluster కి apply అవ్వడం. మామూలుగా ప్రతి 3 నిమిషాలకి చూస్తుంది, webhook ఉంటే వెంటనే.

లేకపోతే manual mode: తేడా UI లో కనిపిస్తుంది, ఎవరో ఒకరు "Sync" నొక్కాలి. కొన్ని teams production కి ఇలా పెట్టుకుంటాయి. చాలా teams production లో కూడా automated sync ఉంచి, మనిషి approval ని **ముందే**, production config మార్చే pull request దగ్గర పెడతాయి (కింద Environment Promotion చూడండి). ఎలా అయినా production ముందు ఒక మనిషి check ఉంటుంది.

జాగ్రత్తలతో settings:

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

**Prune:** Git నుంచి ఒక Deployment YAML తీసేశారు. Cluster లో ఉన్నదాన్ని ఏం చేయాలి? `prune: true` లేకపోతే అది అలాగే నడుస్తూనే ఉంటుంది, ఎవరూ పట్టించుకోని దెయ్యం లాగా, డబ్బు తింటూ. `prune: true` ఉంటే ArgoCD దాన్ని delete చేస్తుంది. Production కి ఇదే సరైనది, కానీ ప్రమాదం కూడా ఉంది: ఏదో తప్పు వల్ల output ఖాళీగా వస్తే, "అంతా తీసేయమన్నారు" అనుకుని మొత్తం delete చేయొచ్చు. అందుకే `allowEmpty: false` ఉండాలి.

**Self-healing:** ఇది లేకపోతే ఎవరైనా kubectl తో మార్చింది తర్వాత sync దాకా అలాగే ఉంటుంది. ఉంటే ArgoCD కనిపెట్టి, మామూలుగా కొన్ని నిమిషాల్లో వెనక్కి మారుస్తుంది.

Security కి కూడా గొప్ప సాయం. దొంగ cluster లోకి దూరి deployment మార్చినా, కొద్దిసేపట్లో పాతదానికి వెళ్లిపోతుంది. Cluster ని కాపాడక్కర్లేదని కాదు, కానీ నష్టం చాలా తగ్గుతుంది.

**Webhook తో వెంటనే sync:** 3 నిమిషాలకి ఒకసారి ArgoCD అడిగే బదులు, push అవ్వగానే GitHub ఏ ArgoCD కి చెప్పేలా చేయండి. Push నుంచి deploy మొదలవ్వడానికి 3 నిమిషాల బదులు కొన్ని seconds. మళ్లీ మళ్లీ తలుపు తీసి చూడటం కాదు, calling bell పెట్టినట్టు.

GitHub లో `https://<your-argocd-address>/api/webhook` కి ఒక shared secret తో webhook పెట్టండి. ArgoCD ఆ secret check చేసి, వెంటనే refresh చేస్తుంది.

---

## 9. GitOps Repository Structure Design {#9-gitops-repository-structure-design}

> **ఒక్క మాటలో:** Repository ని environment ప్రకారం సర్దండి, లేదా app ప్రకారం. రెండూ పనిచేస్తాయి. మొదట్లోనే ఒకటి ఎంచుకుని దానికే కట్టుబడండి.

Repo ఎలా సర్దుతారన్నది ముఖ్యం: ఏం నడుస్తోందో ఎంత సులువుగా తెలుస్తుంది, ఎవరు ఏది మార్చొచ్చు, రేపు 50 apps అయినా తట్టుకుంటుందా. ముందే సరిగ్గా చేస్తే తర్వాత బాధ ఉండదు. ఒక్కటే సరైన దారి లేదు, రెండు బాగా తెలిసిన patterns చూద్దాం.

**Pattern 1: పైన environments**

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

"Production లో ఏం ఉంది?" అంటే `environments/production/` చూడండి, అంతే. CODEOWNERS తో ఆ folder ని senior engineers లేదా automation మాత్రమే మార్చేలా చేయొచ్చు.

**Pattern 2: పైన apps**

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

ఒక app కి సంబంధించిన అన్ని environments ఒకేచోట. ఒక్కో service ని ఒక్కో team చూసుకునేచోట ఇది బాగుంటుంది.

**App of Apps:** పదుల ArgoCD Applications ని చేత్తో చేయడం కుదరదు. ఒక పెద్ద Application, మిగతా చిన్న Applications ని చూసుకుంటుంది. అమ్మమ్మ అందరినీ చూసుకున్నట్టు:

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

కొత్త app కావాలంటే ఈ folder లో ఇంకో file పెట్టండి. పెద్దది చూసి, చిన్నదాన్ని తనే తయారుచేస్తుంది.

**ApplicationSets:** ఇంకా ముందుకి. 10 environments కి 10 దాదాపు ఒకేలాంటి files రాయకుండా, ఒక template రాయండి:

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

ఒకే ApplicationSet నుంచి మూడు Applications. కొత్త environment కావాలంటే list లో ఒక line కలపండి.

---

## 10. Environment Promotion Strategy {#10-environment-promotion-strategy}

> **ఒక్క మాటలో:** Promote చేయడం అంటే ఒక environment లో బాగా పనిచేసిన version number ని, తర్వాత environment file లోకి copy చేయడం.

**Promotion** అంటే మార్పుని dev నుంచి staging కి, అక్కడి నుంచి production కి పంపడం. GitOps లో దీని అర్థం: ఆ environment config లో కొత్త version రాయడం.

**Pull request తో manual promotion:** Production కి అన్నిటికంటే safe. ఎవరో (మనిషి లేదా automation) production tag మార్చే PR తెరుస్తారు, senior engineers చూస్తారు, ఒప్పుకుంటే merge, ArgoCD deploy చేస్తుంది. ప్రతి production మార్పుకి ఎవరు, ఎప్పుడు, ఏం మాట్లాడుకున్నారో రికార్డు ఉంటుంది.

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

**Automated promotion:** Dev కి మామూలే, మంచి checks ఉంటే staging కి కూడా. CI pass అవ్వగానే pipeline తనే తర్వాత environment ని update చేస్తుంది:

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

**మెట్టు మెట్టుకీ gate:** పెద్ద pipelines లో ముందుకి వెళ్లే ముందు checks ఉంటాయి:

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

ప్రతి gate కి ఒక పని ఉంది. Integration tests తప్పులు పట్టుకుంటాయి. కొంతసేపు నడిపి చూడటం (soak) memory leak లాంటి మెల్లగా బయటపడేవి పట్టుకుంటుంది. మనిషి approval risk ని ఆలోచిస్తుంది. Canary నిజమైన కొద్దిమంది users మీద చూపిస్తుంది.

**ఎక్కడ ఏ version?** ఒక చూపులో తెలియాలి. చిన్న script చాలు:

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

## 11. Drift Detection & Reconciliation {#11-drift-detection--reconciliation}

> **ఒక్క మాటలో:** Drift అంటే cluster, Git తో సరిపోవట్లేదు. Argo CD గమనిస్తుంది. ఏ తేడా పర్వాలేదో, ఏది కాదో మీరు నిర్ణయిస్తారు.

**Drift** అంటే Git లో ఉన్నదానికి, cluster లో నిజంగా ఉన్నదానికి తేడా. నిజమైన systems లో ఇది తప్పదు.

**ఎలా వస్తుంది?**

- **అర్ధరాత్రి మంటలు ఆర్పడం:** 2 గంటలకి production పడిపోయింది, ఎవరో `kubectl edit` చేసి బాగుచేశారు. Git లో మార్చడం మర్చిపోయారు.
- **Controllers చేసే మార్పులు:** HPA replicas మారుస్తుంది, certificate controller TLS certificates మారుస్తుంది. ఇవి సరైన మార్పులే, కానీ Git లో లేవు.
- **సగంలో ఆగిన sync:** పాతదీ కాదు, కొత్తదీ కాదు.
- **Cluster స్థాయి మార్పులు:** admins node taints, RBAC లాంటివి GitOps బయట మార్చడం.

**ArgoCD ఎలా కనిపెడుతుంది?** Application Controller ప్రతి 3 నిమిషాలకి (లేదా webhook రాగానే) అన్నీ పోలుస్తుంది. `creationTimestamp`, `generation`, `resourceVersion` లాంటి Kubernetes తనే కలిపేవాటిని పట్టించుకోదు.

**Sync status** (Git తో సరిపోతోందా?):

- **Synced**: పూర్తిగా సరిపోతోంది
- **OutOfSync**: తేడాలు ఉన్నాయి
- **Unknown**: చెప్పలేను (cluster దొరకట్లేదు, render fail అయింది)

**Health status** (బాగా నడుస్తోందా? ఇది వేరే ప్రశ్న):

- **Healthy**: అంతా బాగుంది, కావాల్సినన్ని pods నడుస్తున్నాయి
- **Progressing**: ఇంకా తయారవుతోంది, మారుతోంది
- **Degraded**: ఏదో తేడా (pods crash అవుతున్నాయి, సరిపడా లేవు)
- **Missing**: Git లో ఉంది, cluster లో లేదు

Uniform సరిగ్గా వేసుకున్నారా అనేది sync, ఒంట్లో బాగుందా అనేది health.

**ఏది పట్టించుకోకూడదో చెప్పండి:** HPA replicas మార్చడం తప్పు కాదు. దాన్ని drift అనుకోకుండా చెప్పాలి:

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

**Self-healing off ఉంటే:** OutOfSync చూసి, ఏం మారింది, కావాలనే మార్చారా అని తెలుసుకోండి. మార్పు సరైనదైతే Git ని మార్చండి. తప్పైతే sync చేసి వెనక్కి తేండి.

**Emergency మార్పులు రాయండి:** మంట ఆరిన వెంటనే, ఆ మార్పుని Git లోకి తెచ్చే PR తెరవండి, లేదా ఎందుకు చేశారో, ఎప్పుడు వెనక్కి తీస్తారో రాయండి. కొన్ని teams మార్చినవాటి మీద `incident/INC-1234` లాంటి label పెడతాయి, తర్వాత మర్చిపోకుండా.

---

## 12. Secret Management in GitOps {#12-secret-management-in-gitops}

> **ఒక్క మాటలో:** మామూలు password ని Git లో ఎప్పుడూ పెట్టకండి. Encrypt చేసింది పెట్టండి, లేదా అసలు secret ఎక్కడ ఉందో చెప్పే pointer పెట్టండి.

GitOps లో అన్నిటికంటే కష్టమైన సమస్య ఇదే. **అన్నీ Git లో ఉండాలి** అంటుంది GitOps. **Secrets ఎప్పుడూ Git లో ఉండకూడదు** అంటుంది security. ఎలా?

మూడు మంచి దారులు ఉన్నాయి. (అసలు secrets ని Vault, AWS Secrets Manager లాంటి చోట ఎలా దాచాలో Week 5 Security & Governance page లో చూద్దాం.)

| దారి | Git లో ఏం ఉంటుంది? | అసలు secret ఎక్కడ? | ఎవరికి మంచిది? |
|---|---|---|---|
| **Sealed Secrets** | Encrypt చేసిన secret | Cluster లోపలే తెరుచుకుంటుంది | చిన్న teams, ఒక cluster |
| **External Secrets Operator** | Secret ఎక్కడ ఉందో *చెప్పే చీటీ* | బయటి secrets manager | చాలా production setups |
| **SOPS** | Values encrypt చేసిన YAML | Git లోనే encrypt అయి, key cloud KMS లో | Config తో పాటు secrets కి కూడా versions కావాలనే teams |

**Sealed Secrets** (Bitnami): Public key తో encrypt చేసి Git లో పెడతారు. తెరిచే private key cluster లో మాత్రమే ఉంటుంది. Post box లాంటిది: ఎవరైనా ఉత్తరం వేయొచ్చు, తాళం ఉన్నవాళ్లే తీయగలరు.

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

ఈ SealedSecret ని భయం లేకుండా commit చేయొచ్చు. ArgoCD deploy చేస్తుంది, controller తెరిచి మామూలు Kubernetes Secret చేస్తుంది. Git చదివినవాళ్లకి అర్థం కాని అక్షరాలే.

ఇబ్బంది: ఆ private key పోతే, sealed secrets అన్నీ పోయినట్టే. Key ని backup చేయండి.

**External Secrets Operator (ESO):** Production కి ఎక్కువగా సరిపోయేది. అసలు secrets AWS Secrets Manager, Vault, GCP Secret Manager, Azure Key Vault లో ఉంటాయి. ESO అక్కడి నుంచి తెచ్చి Kubernetes Secrets చేస్తుంది. Git లో ఉండేది "ఈ secret ఫలానా చోట ఉంది" అనే చీటీ మాత్రమే:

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

AWS Secrets Manager లోకి ఎలా login అవ్వాలో SecretStore చెప్తుంది (మామూలుగా IRSA తో, అంటే IAM Roles for Service Accounts):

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

Sealed Secrets కంటే ఎందుకు మంచిది? Secrets కోసమే కట్టిన చోట ఉంటాయి: ఎవరు చూశారో రికార్డు, access నియంత్రణ, versions. Password మార్చాలంటే Secrets Manager లో మారిస్తే చాలు, ESO కొద్దిసేపట్లో కొత్తది తెచ్చుకుంటుంది. మళ్లీ encrypt చేయక్కర్లేదు.

**SOPS (Secrets OPerationS):** YAML లో values మాత్రమే encrypt చేస్తుంది, file ఆకారం చదవడానికి వీలుగా ఉంటుంది:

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

ArgoCD తో KSOPS లేదా HELM-SECRETS plugins ద్వారా కలుస్తుంది, manifests తయారుచేసేటప్పుడు అవి తెరుస్తాయి.

---

## 13. Rollback Strategies in GitOps {#13-rollback-strategies-in-gitops}

> **ఒక్క మాటలో:** వెనక్కి వెళ్లాలంటే Git లో మార్పుని undo చేయండి. Argo CD పాత version ని మళ్లీ తెస్తుంది.

GitOps లో rollback అంటే ఇంకో Git పని, అంతే. ఇప్పటిదాకా ఉన్న ప్రతి స్థితి Git history లో ఉంది. పాతదానికి చూపిస్తే చాలు. ఇదే GitOps పెద్ద వరం.

**Git revert:** పాత commit ని రద్దు చేసే **కొత్త** commit. History చెరగదు: deploy అయింది, తేడా వచ్చింది, వెనక్కి తీశారు, అన్నీ రాసి ఉంటాయి. Production కి ఇదే మంచిది:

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

తర్వాత ఏం జరిగిందో కూర్చుని మాట్లాడుకునేటప్పుడు, commit message లో కారణం కూడా ఉంటుంది.

**Image tag నేరుగా మార్చడం:** మంట పెద్దదైనప్పుడు, history అందం కంటే వేగం ముఖ్యమైనప్పుడు:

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

**ArgoCD తో పాత revision కి:** Git లో ఏమీ చేయకుండానే:

```bash
# See the deployment history, with an ID for each entry
argocd app history model-server-production

# Go back to one of those IDs
argocd app rollback model-server-production 14

# Or in the ArgoCD UI: History and Rollback → select revision → Rollback
```

అన్నిటికంటే fast. కానీ ఆ app కి **automated sync off** ఉంటేనే కుదురుతుంది, లేకపోతే auto-sync వెంటనే కొత్తదాన్ని మళ్లీ పెట్టేస్తుంది. ఇంకా, cluster లో పాత version నడుస్తోంది, Git లో కొత్తది ఉంది, కాబట్టి OutOfSync చూపిస్తుంది. తర్వాత Git లో కూడా సరిగ్గా revert చేయడం మర్చిపోకండి.

**Sync waves: చెడ్డ sync ని ముందే ఆపడం.**

ఏది ముందు, ఏది తర్వాత apply అవ్వాలో sync waves చెప్తాయి. ఒక wave healthy అయ్యాకే తర్వాతది. ఏదైనా ఇరుక్కుంటే అక్కడే ఆగుతుంది, తర్వాతవాటిని ముట్టుకోదు:

```yaml
# Wave -1: run the database migration Job first
# Wave 0 (default): the Deployment only starts once the migration has succeeded
metadata:
  annotations:
    argocd.argoproj.io/sync-wave: "-1"   # Lower numbers run earlier
```

Sync waves చెడ్డదాన్ని **ఆపుతాయి**, కానీ వెనక్కి **తీసుకెళ్లవు**. నిజంగా automatic rollback కావాలంటే **Argo Rollouts** (canary, blue-green, Week 5 Advanced Deployment Strategies లో). Canary సమయంలో metrics చూసి, హద్దు దాటితే మనిషి లేకుండానే traffic ని పాతదానికి మళ్లిస్తుంది.

**జాగ్రత్త:** GitOps Kubernetes ని మాత్రమే వెనక్కి తీసుకెళ్తుంది, **data ని కాదు**. పాత version వేరే database schema వాడితే, database కూడా సరిపోతుందా చూడాలి. Model ని వెనక్కి తీసి, feature store కొత్త format లోనే ఉంటే errors వస్తాయి. ఇలాంటివి మీ runbooks లో ముందే రాసి ఉంచండి.

---

## 14. Multi-Cluster Deployment Patterns {#14-multi-cluster-deployment-patterns}

> **ఒక్క మాటలో:** ఒక Argo CD చాలా clusters ని చూసుకోగలదు. ApplicationSet ప్రతి cluster లో అదే app చేస్తుంది. Release మాత్రం ఒక్కో region కి.

చాలా production ML systems చివరికి ఒకటి కంటే ఎక్కువ clusters కి చేరతాయి.

**ఎందుకు?**

- **Environments నిజంగా వేరుచేయడానికి:** వేరే namespace చాలదు. ఒకే cluster లో node పడిపోతే staging, production రెండూ పడిపోవచ్చు.
- **Users కి దగ్గరగా:** Asia, Europe, America users కి fast గా ఉండాలంటే అక్కడే clusters కావాలి. Live predictions సముద్రాలు దాటి వెళ్లి రావడానికి సమయం లేదు.
- **వేరు వేరు clouds:** చట్టం కోసం, లేదా ఒకే company మీద ఆధారపడకుండా.
- **నష్టం తగ్గించడానికి:** Upgrade తప్పైతే ఒక cluster కే దెబ్బ, మొత్తానికి కాదు.

**ArgoCD తో చాలా clusters:** ఒకే ArgoCD అన్నిటినీ చూసుకోవచ్చు (hub-and-spoke, చక్రం మధ్యలో నుంచి పుల్లలు ఉన్నట్టు), లేదా ఒక్కో cluster కి ఒక్కో ArgoCD.

Hub-and-spoke లో, management cluster లో ఉన్న ఒక ArgoCD దగ్గర అన్ని clusters credentials ఉంటాయి:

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

`environment: production` label ఉన్న ప్రతి cluster కి ఇది తనే Application తయారుచేస్తుంది. కొత్త region cluster కలిపి label పెడితే చాలు.

**Repo ఇలా:**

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

**మెల్లగా, ఒక్కో region:** కొత్త model ని అన్ని regions లో ఒకేసారి పెట్టకండి. ఒక చోట తేడా వస్తే మిగతావాటికి వెళ్లకుండా ఆగాలి:

```
Deploy to us-east-1 (primary region, ~10% of traffic)
  ↓ Wait 30 minutes, validate metrics
Deploy to eu-west-1 (25% of traffic)
  ↓ Wait 30 minutes, validate metrics
Deploy to ap-southeast-1 (remaining traffic)
  ↓ Validate global metrics
Complete
```

దీనికి ArgoCD ఒక్కటే చాలదు. ఒక్కో cluster values ని వరుసగా మార్చే pipeline, లేదా metrics చూసి ముందుకి వెళ్లే Argo Rollouts కావాలి.

**కొత్త cluster ని ArgoCD కి చెప్పడం:**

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

## 15. Observability in GitOps Workflows {#15-observability-in-gitops-workflows}

> **ఒక్క మాటలో:** Deploy చేసే system ని కూడా గమనించండి. Syncs fail అవుతున్నాయా? Errors పెరిగే ముందు ఏం మారింది?

Apps బాగున్నాయా అనే కాదు, **GitOps system ఏ** బాగుందా? ఏం deploy అవుతోంది, ఎంత సమయం పడుతోంది, sync ఎందుకు fail అవుతోంది?

**ArgoCD metrics:** Prometheus format లో ఇస్తుంది:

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

**DORA metrics:** Software ఎంత బాగా బయటికి వెళ్తోందో చెప్పే నాలుగు కొలతలు (DevOps Research and Assessment):

- **Deployment frequency:** ఎంత తరచుగా deploy చేస్తున్నాం? Production apps కి `argocd_app_sync_total` ఎంత వేగంగా పెరుగుతోందో.
- **Lead time for changes:** GitOps repo లో commit అయినప్పటి నుంచి cluster లోకి వచ్చేదాకా ఎంతసేపు. Commit సమయం, sync పూర్తయిన సమయం పోల్చండి.
- **Change failure rate:** ఎన్ని deployments rollback కి లేదా incident కి దారితీశాయి. Revert commits లెక్కపెట్టండి.
- **Time to restore service:** తేడా మొదలైనప్పటి నుంచి మళ్లీ బాగయ్యేదాకా ఎంతసేపు.

**Audit trail:** Git లో ఎవరు, ఎప్పుడు, ఏం మార్చారో. ArgoCD లో అది ఏ cluster కి ఎప్పుడు వెళ్లిందో. రెండూ కలిస్తే పూర్తి కథ. SOX, HIPAA, PCI-DSS లాంటి నియమాలు ఉన్నచోట ఇది చాలా విలువైనది.

**GitOps కి alerts:**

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

> **`increase(...)` ఎందుకు?** `argocd_app_sync_total` ఒక **counter**: పెరుగుతూనే ఉంటుంది, తగ్గదు. `argocd_app_sync_total{phase="Error"} > 0` అని రాస్తే, మొదటి failure తర్వాత ఎప్పటికీ మోగుతూనే ఉంటుంది. `increase(...[10m]) > 0` అంటే చివరి 10 నిమిషాల్లో **కొత్త** failure వస్తేనే మోగుతుంది. (Counters, PromQL Week 1 Observability page లో చూశాం.)

**Grafana dashboard:** GitOps కి విడిగా ఒకటి పెట్టండి: ఎన్ని apps healthy, ఎన్ని OutOfSync, ఎంత తరచుగా deploy, sync కి ఎంతసేపు, ఈమధ్య ఏం జరిగింది. ఏ app తరచుగా OutOfSync అవుతుందో చూడండి, ఎవరో చేత్తో మారుస్తూ ఉండొచ్చు.

**Notifications:** ArgoCD deploy వార్తలని Slack, PagerDuty, email కి పంపగలదు:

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

**Deploy ని graph మీద చూపించండి:** Grafana లో మీ app dashboard మీద ArgoCD syncs ని గీతలుగా పెట్టండి. 14:23 కి latency పెరిగింది, 14:21 కి deploy అయింది. వెంటనే అనుమానం ఎవరి మీదో తెలుస్తుంది.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **GitOps principles** | Declarative, versions తో, తనే తీసుకుంటుంది, ఎప్పుడూ సరిచేస్తుంది |
| **Declarative deployments** | ఏం కావాలో YAML లో, ఎన్నిసార్లు apply చేసినా భయం లేదు |
| **Argo CD architecture** | API server, repo server, application controller. `Application` Git ని cluster తో కలుపుతుంది |
| **Helm** | ఖాళీలు ఉన్న packages (charts), పొరలుగా values files |
| **Kustomize** | మామూలు YAML base, ఒక్కో environment కి patches |
| **Deployment via GitOps** | CI image చేసి Git లో tag మారుస్తుంది, Argo CD deploy చేస్తుంది |
| **Sync and self-heal** | Git మారితే తనే apply, చేత్తో మారిస్తే వెనక్కి, తీసేసినవి prune |
| **Repo structure** | Environments లేదా apps ప్రకారం folders. పెద్దదైతే App of Apps, ApplicationSets |
| **Promotion** | Git మారుస్తూ dev → staging → production, tests, PR review దాటి |
| **Drift** | Synced/OutOfSync, Healthy/Degraded. HPA లాంటి మామూలు మార్పులని వదిలేయండి |
| **Secrets** | Git లో స్పష్టంగా ఎప్పుడూ వద్దు: External Secrets Operator, Sealed Secrets, SOPS |
| **Rollback** | `git revert` మంచిది. Automatic కి Argo Rollouts |
| **Multi-cluster** | ఒకే ApplicationSet చాలా clusters కి, ఒక్కో region వరుసగా |
| **Observability** | Argo CD metrics, DORA metrics, alerts, dashboards మీద deploy గుర్తులు |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ఏం నడుస్తోందో చెప్పే ఏకైక నిజం Git.** Deploy, audit, rollback అన్నీ Git పనులే అవుతాయి. Cluster లో ఉన్న agent నిజాన్ని Git కి సరిపోయేలా ఉంచుతుంది.

తర్వాత **Internal Developer Platform (IDP)** లో, Week 4 లో చూసినవన్నీ (Terraform, GitOps, Helm) తీసుకుని, ఎవరికి వాళ్లు వాడుకునే tools గా చుట్టేద్దాం. అప్పుడు ఒక data scientist form నింపితే చాలు, ఇవన్నీ సరిగ్గా పెట్టిన కొత్త model service వచ్చేస్తుంది.
