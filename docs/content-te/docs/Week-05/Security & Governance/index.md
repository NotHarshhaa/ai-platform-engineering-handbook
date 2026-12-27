---
title: "Security & Governance"
description: "AI platform ని కాపాడటం: secure pipelines, గట్టి containers, Kubernetes security, secrets, policy as code, supply chain, Zero Trust."
weight: 30
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ఈ week మొదటి రెండు pages లో ML platform ఎలా అమరుతుందో, మార్పులని safe గా ఎలా వదలాలో చూశాం. ఈ page లో దాన్ని **ఎలా కాపాడాలో** చూద్దాం.

ML platforms మీద దొంగల కన్ను ఎక్కువ. లోపల రహస్యమైన **training data**, విలువైన **models**, శక్తివంతమైన **cloud credentials**, నేరుగా production కి deploy చేయగల **pipelines** ఉంటాయి. ఒక్క key బయటికి వచ్చినా, ఒక్క library పాడైనా అన్నీ బయటపడొచ్చు.

ఒక పెద్ద building కి కాపలా పెట్టడం ఊహించుకోండి:

| Building security | Platform security | Section |
|---|---|---|
| కట్టాక కాదు, design లోనే security | **DevSecOps** | 1 |
| లోపలికి వచ్చే సామానుని ముందే check చేయడం | **Secure CI/CD, image scanning, supply chain** | 2, 10, 11 |
| గట్టి గదులు, తక్కువమందికే ప్రవేశం | **Container, Kubernetes hardening** | 3, 4 |
| కొన్ని తలుపులు మాత్రమే తెరిచే badges | **RBAC, network policies, access control** | 5, 6, 14 |
| తాళాలకి locker, ఎవరు తెరిచారో రాసే పుస్తకం | **Secrets management, Vault** | 7, 8 |
| రాసిన rules, తనంతట తానే అమలు | **Policy as code** | 9 |
| Building లో ఉన్న ప్రతి వస్తువు జాబితా | **SBOM** | 12 |
| CCTV, visitors పుస్తకం | **Audit logging, compliance** | 13 |
| ప్రతి తలుపు దగ్గర, ప్రతిసారీ badge check | **Zero Trust** | 15 |

వీటిలో కొన్ని ముందే చూశాం: Week 1 లో container security, defense in depth, SBOMs. Week 4 లో Terraform, IDPs తో పాటు policy, secrets tools. ఈ page వాటన్నిటినీ ML platform కోసం ఒకచోట చేరుస్తుంది.

---

## 1. DevSecOps Principles {#1-devsecops-principles}

**పాత పద్ధతి:** security **చివరి దశ**. Developers నెలల తరబడి కడతారు. Release కి కొద్దిగా ముందు వేరే security team చూసి, సమస్యలు కనిపెట్టి, వెనక్కి పంపుతుంది. నెమ్మది, ఖరీదు, పైగా గొడవలు: developers కి security అడ్డంకిలా, security వాళ్లకి developers నిర్లక్ష్యంగా కనిపిస్తారు. అంత ఆలస్యంగా సరిచేయడం ముందే పట్టుకోవడం కంటే చాలా ఖరీదు.

**DevSecOps** అంటే **DevOps మధ్యలో "Sec"**: code రాయడం నుంచి production లో నడపడం దాకా **ప్రతి step లో** security. అది **అందరి** బాధ్యత. ఇల్లు కట్టాక wiring కోసం గోడలు పగలగొట్టడం కంటే, కడుతున్నప్పుడే వేయడం సులువు.

```text
Old:     Plan → Code → Build → Test → [SECURITY REVIEW] → Release   (late, slow, painful)

DevSecOps:
         Plan → Code → Build → Test → Release → Operate
          🔒     🔒      🔒      🔒       🔒        🔒      (checks at every step)
```

ముఖ్యమైన సూత్రాలు:

| సూత్రం | అర్థం | ఉదాహరణ |
|---|---|---|
| **Shift left** | సమస్యలని వీలైనంత **ముందే** పట్టుకోండి (timeline లో "ఎడమ" వైపు) | Pre-commit hook లో secret scanning, IDE లో security linting |
| **Security as code** | Policies, controls అన్నీ versions ఉన్న code లో | Firewall rules, access policies, compliance checks Git లో |
| **Automation over manual gates** | Checks pipelines లో తనంతట తానే | Image లో critical vulnerabilities ఉంటే deployment ఆపడం |
| **Continuous monitoring** | Deploy అవ్వగానే security ఆగదు | అనుమానాస్పద access, కొత్తగా బయటపడ్డ vulnerabilities కోసం production ని గమనించడం |

"Shift left" ఎందుకు ముఖ్యం? SQL injection bug ని type చేస్తుండగా సరిచేస్తే కొన్ని seconds. దొంగ దాన్ని వాడుకున్నాక సరిచేస్తే incident, customers నమ్మకం, ఒక్కోసారి జరిమానాలు కూడా.

**ML systems లో కాపాడాల్సినవి ఇంకా ఎక్కువ:**

- **Training data:** చాలాసార్లు రహస్యం (వ్యక్తిగత, డబ్బు వివరాలు). ఎవరు చూడొచ్చో నియంత్రణ, రికార్డు కావాలి.
- **Models:** విలువైన ఆస్తి. దొంగిలించొచ్చు, మార్చేయొచ్చు.
- **Inference APIs:** దాడికి తెరిచి ఉన్న తలుపు. దుర్వినియోగం, data లాగడం, చెడ్డ inputs.
- **Data pipelines:** రహస్య data ని మోస్తాయి. మొదటి నుంచి చివరి దాకా encryption, access control కావాలి.

(Prompt injection, data poisoning, model theft లాంటి AI కి ప్రత్యేకమైన దాడులు Week 12 లో లోతుగా.)

---

## 2. Secure CI/CD Pipelines {#2-secure-cicd-pipelines}

CI/CD pipeline అంటే developer laptop నుంచి production కి నేరుగా వెళ్లే highway. Code deploy చేయగలదు, secrets చదవగలదు, infrastructure మార్చగలదు. అందుకే మొత్తం system లో **అతి విలువైన లక్ష్యాల్లో ఇది ఒకటి**. **Pipeline ఎవరి చేతిలో ఉంటే, వాళ్లు production కి ఏదైనా పంపగలరు.**

ఒక్కో దశలో ఏం కాపాడాలి:

```text
Commit ─► Dependencies ─► Code scan ─► Build image ─► Scan image ─► Sign ─► Deploy
  │            │              │                          │           │        │
secrets     known CVEs      SAST                       CVEs       proof of  minimal
scanning    & malicious                                           origin    credentials
            packages
```

| దశ | ఏం చూడాలి? | Tools ఉదాహరణలు |
|---|---|---|
| **Source code** | Review అయిన code మాత్రమే `main` కి. Secrets commit అవ్వకూడదు | Branch protection, required reviews, Gitleaks, TruffleHog, GitHub secret scanning |
| **Dependencies** | తెలిసిన vulnerabilities (CVEs) ఉన్న libraries, లేదా కావాలనే చెడ్డగా చేసిన packages | Dependabot, Snyk, OWASP Dependency-Check, `pip-audit` |
| **Static analysis (SAST)** | ప్రమాదకరమైన code: SQL injection, unsafe deserialization, code లోనే రాసిన credentials | Semgrep, CodeQL, Bandit (Python) |
| **Container images** | Image లోపల ఉన్న పాడైన OS packages, libraries | Trivy, Grype, Snyk Container |
| **Artifact signing** | ఇది మన pipeline నుంచే వచ్చిందని, మధ్యలో ఎవరూ మార్చలేదని రుజువు | Sigstore / Cosign |

**Pipeline credentials అంటే ఇంటి locker తాళం:**

- Credentials ని pipeline config files లో, repos లో **ఎప్పుడూ** పెట్టకండి. Secrets manager లో, లేదా CI system encrypted secrets లో దాచండి.
- **కొద్దిసేపే పనిచేసే credentials వాడండి.** చాలా CI systems **OIDC federation** వాడగలవు: pipeline తనెవరో cloud కి నిరూపించి తాత్కాలిక token తీసుకుంటుంది. అప్పుడు బయటపడటానికి శాశ్వతమైన key అసలు ఉండదు.
- **ప్రతి job కి కావాల్సినంతే:** unit tests నడిపే job కి production deploy హక్కులు ఎందుకు?

**Pipeline ని వేరుగా ఉంచండి:** ప్రతి job ని **కొత్త, తాత్కాలిక (ephemeral) runner** లో నడిపి, అయ్యాక పారేయండి. అందరూ వాడే పాత runners లో ఒక job ఇంకోదాన్ని పాడుచేయొచ్చు, మిగిలిపోయిన credentials చదవొచ్చు. Hospital లో ప్రతి patient కి కొత్త syringe వాడినట్టు.

GitHub Actions workflow లో security దశ ఇలా ఉండొచ్చు:

```yaml
- name: Scan image for vulnerabilities
  uses: aquasecurity/trivy-action@<full-commit-sha>   # pin to a commit; tags and branches can be moved
  with:
    image-ref: registry.example.com/fraud-model:${{ github.sha }}
    severity: CRITICAL,HIGH
    exit-code: "1"        # fail the pipeline if critical/high vulnerabilities are found
```

---

## 3. Container Security Hardening {#3-container-security-hardening}

ఇప్పటి ML system లో దాదాపు ప్రతి భాగం **container** లో నడుస్తుంది. Containers కొంత వేరు చేస్తాయి నిజమే, కానీ **"వేరుగా ఉంది" అంటే "safe గా ఉంది" అని కాదు**. Hardening అంటే, దొంగ లోపలికి వచ్చినా ఏం చేయగలడో దాన్ని కావాలనే తగ్గించడం.

**Root గా నడపకండి.** అన్నిటికంటే ముఖ్యమైన అలవాటు ఇదే. చాలా images మామూలుగా **root** గా నడుస్తాయి. దొంగ మీ app లోంచి container లోపల code నడిపితే, root ఉంటే నష్టం చేయడం చాలా సులువు, బయట host లోకి కూడా దూరొచ్చు.

```dockerfile
FROM python:3.12-slim
RUN useradd --create-home --uid 10001 appuser
WORKDIR /app
COPY --chown=appuser:appuser . .
RUN pip install --no-cache-dir -r requirements.txt
# Everything after this line runs as a non-root user
USER appuser
CMD ["python", "serve.py"]
```

Kubernetes లో కూడా దీన్ని తప్పనిసరి చేయండి, కింద ఉన్న మిగతా settings తో పాటు:

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop: ["ALL"]
```

ఒక్కోటి ఏం చేస్తుంది:

| అలవాటు | ఎందుకు ముఖ్యం? |
|---|---|
| **Non-root user** | లోపలికి వచ్చాక దొంగ చేయగలిగేది తగ్గుతుంది |
| **Read-only root filesystem** | Malware files రాయలేదు, programs మార్చలేదు. App కొన్ని mount చేసిన volumes లో మాత్రమే రాస్తుంది |
| **అన్ని Linux capabilities తీసేయడం** | Capabilities అంటే root శక్తిలో చిన్న చిన్న ముక్కలు. చాలా apps కి **ఒక్కటి కూడా** అక్కర్లేదు |
| **Privilege escalation వద్దు** | Process మొదలైనప్పుడు ఉన్న హక్కులకంటే ఎక్కువ తెచ్చుకోలేదు |
| **Privileged containers ఎప్పుడూ వద్దు** | దానికి host machine మీద దాదాపు పూర్తి అధికారం ఉంటుంది |
| **చిన్న base images** | Software తక్కువ అంటే రంధ్రాలు తక్కువ. **Distroless** images లో shell గానీ, package manager గానీ ఉండదు, దొంగ commands నడపడం కష్టం |
| **Resource limits** | ఒక container పిచ్చిగా తినేసి node అంతా ఆపేయలేదు |
| **నమ్మకమైన images, digest తో** | మీరు check చేసిన మీ registry నుంచే తీసుకోండి. `:latest` లాంటి tags వేరే image కి మారొచ్చు, కాబట్టి ఎప్పుడూ మారని digests (`image@sha256:...`) వాడండి |

**ML images కి ప్రత్యేకంగా:** ఇవి చాలా పెద్దవి (CUDA, PyTorch, ఇంకా చాలా). ఎక్కువ packages అంటే ఎక్కువ రంధ్రాలు. **Multi-stage builds** వాడితే build tools చివరి image లోకి రావు. తరచుగా scan చేయండి.

---

## 4. Kubernetes Security Best Practices {#4-kubernetes-security-best-practices}

Kubernetes శక్తివంతమైనది, ఎలా కావాలంటే అలా మార్చుకోవచ్చు. అంటే తప్పు జరిగే చోట్లు కూడా చాలా. Kubernetes security అంటే **ఏమీ చేయకపోయినా safe గా ఉండేలా defaults పెట్టడం**.

| చోటు | మంచి అలవాటు |
|---|---|
| **API server** | మొత్తం cluster కి control room. గట్టి login తప్పనిసరి (certificates, లేదా మీ identity provider ద్వారా OIDC). **Internet కి తెరిచి ఉంచకండి**. **Audit logging** on చేయండి |
| **RBAC** | ఒక్కొక్కరికి, ఒక్కో service కి కావాల్సినంతే, ఒక్కటి కూడా ఎక్కువ వద్దు (Section 5) |
| **Network policies** | మామూలుగా **ప్రతి pod ప్రతి pod తో మాట్లాడగలదు**. దీన్ని కట్టడి చేయండి (Section 6) |
| **Pod Security Admission** | ఒక్కో namespace కి `baseline` లేదా `restricted` profile పెట్టండి. Root, privileged containers లాంటివి ఆగిపోతాయి. (తీసేసిన పాత PodSecurityPolicy స్థానంలో వచ్చింది.) |
| **Secrets** | Kubernetes Secrets మామూలుగా **base64 లో రాసి ఉంటాయి అంతే, encrypt కావు**. Encryption at rest on చేయండి, లేదా బయటి secrets manager వాడండి (Section 7) |
| **Nodes** | చిన్న, గట్టి node OS వాడండి (ఉదా. Bottlerocket, Flatcar, Talos), patches వేస్తూ ఉండండి, kubelet API ని కాపాడండి |
| **Namespaces** | Teams, environments, రహస్య స్థాయిలు వేరు చేయండి. RBAC, network policies తో కలిస్తే నిజమైన గోడలు అవుతాయి |

ఒక namespace కి Pod Security Standards పెట్టడానికి ఒక label చాలు:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: ml-serving
  labels:
    pod-security.kubernetes.io/enforce: restricted   # reject pods that break the rules
```

---

## 5. RBAC Design Patterns {#5-rbac-design-patterns}

**RBAC (Role-Based Access Control)** అంటే ఒక్కొక్కరికి విడిగా permissions ఇవ్వరు. **Roles** (permissions గుంపులు) చేసి, మనుషులని, services ని వాటికి **కలుపుతారు**. ఉద్యోగం పేరు లాంటిది: "nurse" అయితే మందుల బీరువా తెరవొచ్చు, ప్రతి nurse కి విడిగా అనుమతి రాయక్కర్లేదు.

Kubernetes RBAC లో నాలుగు:

| Object | ఎక్కడి దాకా? | ఎందుకు? |
|---|---|---|
| **Role** | ఒక namespace | ఆ namespace **లోపల** permissions చెప్తుంది |
| **ClusterRole** | మొత్తం cluster | అన్ని namespaces **అంతటా** permissions చెప్తుంది |
| **RoleBinding** | ఒక namespace | Role (లేదా ClusterRole) ని ఆ namespace లో user, group, service account కి ఇస్తుంది |
| **ClusterRoleBinding** | మొత్తం cluster | ClusterRole ని cluster అంతటా ఇస్తుంది |

ఉదాహరణ: CI pipeline ఒక namespace లో model servers deploy చేయగలగాలి, ఇంకేమీ చేయకూడదు:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  namespace: ml-serving
  name: model-deployer
rules:
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "update", "patch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  namespace: ml-serving
  name: ci-can-deploy
subjects:
  - kind: ServiceAccount
    name: ci-deployer
    namespace: ml-serving
roleRef:
  kind: Role
  name: model-deployer
  apiGroup: rbac.authorization.k8s.io
```

**పనిచేసే design patterns:**

- **మొదటి నుంచే తక్కువ హక్కులు (least privilege).** **సున్నా** నుంచి మొదలుపెట్టి కావాల్సినవే కలపండి. ప్రతిదానికి అడగండి: "ఇది లేకుండా పని జరుగుతుందా?" అవును అయితే ఇవ్వకండి.
- **Namespace దాకా మాత్రమే.** Cluster అంతా అవసరమైన పనులకే cluster-wide roles.
- **వేరు పనులకి వేరు roles:** "logs చూడటం" ఒకటి, "namespace X కి deploy" ఒకటి, "secrets చూసుకోవడం" ఒకటి. ఒక credential పోయినా చిన్న భాగమే బయటపడుతుంది.
- **Service accounts కి అతి తక్కువ.** Model-serving pod కి Kubernetes API తో దాదాపు ఎప్పుడూ పని ఉండదు. **ఏ** permission ఇవ్వకండి, token కూడా పెట్టకండి (`automountServiceAccountToken: false`).
- **రోజువారీ పనికి `cluster-admin` వద్దు.** Admins కూడా ప్రత్యేకమైన పనులకే వాడాలి.
- **Groups కి ఇవ్వండి, మనుషులకి కాదు.** "`ml-engineers` లో ఉన్నవాళ్లందరికీ `model-deployer`." ఎవరైనా చేరితే, వెళ్తే identity provider లో group మారిస్తే చాలు, పదుల bindings కాదు.
- **అప్పుడప్పుడు చూడండి.** Permissions కాలంతో పేరుకుపోతాయి. ఎవరికి ఇంకా ఏది కావాలో చూడండి, ముఖ్యంగా "ఒక్కసారికి మాత్రమే" అని చేసిన పాత service accounts.

---

## 6. Network Policies {#6-network-policies}

ఒక office building లో **ఎవరైనా ఏ గదిలోకైనా వెళ్లొచ్చు** అనుకోండి. Reception దాటిన visitor finance, HR, server room అన్నిచోట్లా తిరగొచ్చు. మీరైతే **తాళాలు** వేసి, ఒక్కొక్కరి badge తో వాళ్లకి కావాల్సిన గదులే తెరుచుకునేలా చేస్తారు.

మామూలుగా Kubernetes cluster ఆ తెరిచిన building లాంటిదే: **ఏ pod అయినా ఏ pod కైనా**, ఏ port కైనా traffic పంపొచ్చు. **Network policies** ఆ తాళాలు: ఏ pods, ఏ pods తో, ఏ ports మీద మాట్లాడొచ్చో చెప్తాయి.

**ఉదాహరణ:** model-serving pod API gateway నుంచి మాత్రమే traffic తీసుకోవాలి, feature store ని మాత్రమే పిలవాలి:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: model-server-policy
  namespace: ml-serving
spec:
  podSelector:
    matchLabels: {app: model-server}
  policyTypes: ["Ingress", "Egress"]
  ingress:
    - from:
        - podSelector: {matchLabels: {app: api-gateway}}
      ports: [{protocol: TCP, port: 8080}]
  egress:
    - to:
        - podSelector: {matchLabels: {app: feature-store}}
      ports: [{protocol: TCP, port: 6379}]
    # (in practice, also allow DNS on port 53, or name lookups will fail)
```

**ఎందుకు ముఖ్యం?** దొంగ model server లోకి వచ్చినా, policy **నష్టాన్ని కట్టడి చేస్తుంది (blast radius)**. Training database దాకా, secrets manager దాకా వెళ్లలేడు. Internet కి బయటికి వెళ్లడం కూడా ఆపితే, దొంగిలించిన data ని సులువుగా పంపలేడు.

**"Default deny" తో మొదలుపెట్టండి.** ప్రతి namespace లో ముందు అన్నీ ఆపే policy పెట్టి, తర్వాత కావాల్సిన దారులు మాత్రమే తెరవండి. కొత్త pods **ఒంటరిగా** మొదలవుతాయి, ఎక్కడికి వెళ్లొచ్చో ఎవరో ఆలోచించి ఇవ్వాలి.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: ml-serving
spec:
  podSelector: {}               # applies to every pod in the namespace
  policyTypes: ["Ingress", "Egress"]
```

**ముఖ్యం:** మీ cluster network plugin (**CNI**) అమలు చేస్తేనే network policies పనిచేస్తాయి. **Calico**, **Cilium** చేస్తాయి. కొన్ని సింపుల్ setups చేయవు, అక్కడ policies ని ఏ message లేకుండా పట్టించుకోవు. తాళం వేశామనుకుంటాం, కానీ తలుపు తెరిచే ఉంటుంది. నమ్ముకునే ముందు check చేయండి.

---

## 7. Secret Management Strategies {#7-secret-management-strategies}

ప్రతి production system లో **secrets** ఉంటాయి: passwords, API keys, database credentials, TLS certificates, tokens. వీటిని సరిగ్గా చూసుకోకపోవడం దొంగతనాలకి అతి మామూలు కారణాల్లో ఒకటి.

**బంగారు rule:** secrets **ఎప్పుడూ** source code లో, container images లో, మామూలు config files లో, versions ఉండే ఏ చోటులోనూ ఉండకూడదు. ఒక్కసారి Git లోకి వెళ్తే **ఎప్పటికీ** బయటపడినట్టే అనుకోండి. తర్వాత delete చేసినా Git history లో ఉంటుంది, కాబట్టి దాన్ని **మార్చేయాలి (rotate)**. Phone number WhatsApp group లో పెట్టి delete చేసినట్టు, చూసినవాళ్లు చూసేశారు.

చెడ్డది నుంచి మంచిది దాకా:

| పద్ధతి | తీర్పు | ఎందుకు? |
|---|---|---|
| **Code లోనే రాయడం** | ❌ ఎప్పుడూ వద్దు | Git లోకి వెళ్తుంది, code చదివే అందరికీ తెలుస్తుంది, logs లో కూడా రావొచ్చు |
| **Dockerfiles లేదా Kubernetes YAML లో నేరుగా** | ❌ తప్పు | GitOps repo లోకి చేరతాయి, చదవగలిగే ఎవరైనా చూస్తారు |
| **Kubernetes Secrets (default)** | ⚠️ బలహీనం | **Base64** మాత్రమే, ఎవరైనా తిప్పి చదవొచ్చు. etcd access, లేదా API access ఎక్కువ ఉన్న ఎవరైనా చదవగలరు |
| **Kubernetes Secrets + encryption at rest (KMS)** | ✅ పర్వాలేదు | etcd లో cloud KMS key తో encrypt అవుతాయి. చాలా teams కి సరిపోతుంది |
| **బయటి secrets manager** | ✅✅ మంచిది | ఒకే చోట, ఎవరు చూశారో రికార్డుతో, rotation, వివరమైన access తో |

Base64 ఎందుకు రక్షణ కాదో చూడండి:

```bash
$ echo "cGFzc3dvcmQxMjM=" | base64 --decode
password123
```

**బయటి secrets managers:** HashiCorp Vault (తర్వాత section), AWS Secrets Manager, Google Secret Manager, Azure Key Vault. Apps తామెవరో **నిరూపించుకుని**, తమకి అనుమతి ఉన్నవి మాత్రమే తెచ్చుకుంటాయి. లాభాలు:

- **ఒకచోట మారిస్తే** అన్ని apps కొత్తది తీసుకుంటాయి.
- **Audit:** ఏ secret ని ఎవరు, ఎప్పుడు చూశారో సరిగ్గా తెలుస్తుంది.
- **Access ని** deployments తో సంబంధం లేకుండా నియంత్రించొచ్చు.

**Kubernetes తో కలపడం:** **External Secrets Operator** బయటి manager నుంచి Kubernetes Secrets లోకి తనే sync చేస్తుంది. Secrets Vault లో (లేదా cloud manager లో) ఉంటాయి, pods మాత్రం మామూలు Kubernetes పద్ధతిలో వాడతాయి. GitOps కి కూడా బాగా సరిపోతుంది, ఎందుకంటే Git లో ఉండేది secret **ఎక్కడ ఉందో చెప్పే చీటీ** మాత్రమే, secret కాదు.

**Rotation:** ఎప్పుడూ మారని secret రోజురోజుకీ ప్రమాదం. ఒకప్పుడు బయటపడితే ఎప్పటికీ పనిచేస్తూనే ఉంటుంది. **Automated rotation** ఒక సమయానికి కొత్తవి తయారుచేసి, వాడే అన్నిచోట్లా మారుస్తుంది. (ఉదా. AWS Secrets Manager, Amazon RDS database passwords ని తనే మార్చగలదు.)

---

## 8. Vault Concepts {#8-vault-concepts}

**HashiCorp Vault** cloud-native ప్రపంచంలో బాగా వాడే secrets manager. దీన్ని అర్థం చేసుకుంటే దాదాపు ఏ secrets system అయినా అర్థమవుతుంది. (2023 లో HashiCorp Vault license మార్చినప్పటి నుంచి, community చూసుకునే open-source fork **OpenBao** కూడా ఉంది, ముఖ్యమైన ఆలోచనలు అవే.)

Vault encrypt చేసిన database మాత్రమే కాదు. దాని శక్తి **authentication, policies, dynamic secrets, leases, auditing** లో ఉంది. Bank locker room లాంటిది: గుర్తింపు కార్డు, ఎవరి locker వాళ్లకే, ఎవరు ఎప్పుడు వచ్చారో పుస్తకం.

**1. Authentication: "నువ్వెవరు?"** ఏ secret ఇచ్చే ముందైనా Vault గుర్తింపు చూస్తుంది. App దగ్గర **ఇప్పటికే ఉన్న** గుర్తింపు వాడితే ఇంకా మంచిది, దాచుకోవాల్సిన శాశ్వత password ఉండదు:

```text
Pod ──"here's my Kubernetes service account token"──► Vault
Vault ──checks the token with the Kubernetes API──► ✅ valid
Vault ──short-lived Vault token──► Pod
```

ఇంకా cloud IAM roles, TLS certificates, OIDC/SSO, LDAP కూడా వాడొచ్చు.

**2. Policies: "నీకు ఏది చూసే హక్కుంది?"** HCL లో రాస్తారు. ఏ **path** మీద ఏ పని చేయొచ్చో చెప్తాయి:

```hcl
# training-service policy
path "secret/data/database/training-db" {
  capabilities = ["read"]
}
# no rule for secret/data/database/production-db → access denied
```

**3. Secret engines: రకరకాల secrets.**

| Engine | ఏం చేస్తుంది? |
|---|---|
| **KV (key-value)** | మీరు పెట్టిన మామూలు secrets దాస్తుంది, ఉదా. ఒక API key |
| **Database** | **అడిగినప్పుడు కొత్త database username, password తయారుచేస్తుంది**, కొద్దిసేపే పనిచేస్తాయి (ఉదా. 1 hour), తర్వాత తనే తీసేస్తుంది |
| **PKI** | Certificate authority లా పనిచేసి, అడిగినప్పుడు **కొద్దికాలపు TLS certificates** ఇస్తుంది |
| **Cloud (AWS, GCP, Azure)** | తాత్కాలిక cloud credentials ఇస్తుంది |

**Dynamic database secrets** అద్భుతమైన ఆలోచన. అన్ని apps సంవత్సరాల తరబడి ఒకే password వాడకుండా:

```text
App starts → asks Vault for DB credentials
Vault → creates user "v-train-8f2a" with a 1-hour lease → returns it
App uses it...
Lease expires → Vault deletes "v-train-8f2a" automatically
```

ఆ credentials బయటపడినా గంటలోపు పనిచేయడం మానేస్తాయి. Hotel room key card లాంటిది, checkout అవ్వగానే పనికిరాదు.

**4. Leases, revocation.** Dynamic secrets కి ఒక **lease** (గడువు) ఉంటుంది. App పొడిగించుకోవాలి, లేకపోతే అయిపోతుంది. ఏదైనా అనుమానం వస్తే, అన్నిచోట్లా passwords వెతుక్కోకుండా, సంబంధం ఉన్న secrets అన్నీ వెంటనే **రద్దు (revoke)** చేయొచ్చు.

**5. Audit logging.** ప్రతి పని రాసి ఉంటుంది: ఎవరు వచ్చారు, ఏ secret చూశారు, ఎప్పుడు, ఎక్కడి నుంచి. విచారణకి, compliance కి చాలా విలువైనది.

---

## 9. Policy as Code (OPA Concepts) {#9-policy-as-code-opa-concepts}

ప్రతి company లో rules ఉంటాయి: "production containers root గా నడవకూడదు", "ప్రతి resource కి owner label ఉండాలి", "storage buckets అందరికీ తెరిచి ఉండకూడదు". ముందు ఇవి documents లో, మనుషుల తలల్లో ఉండేవి, చేత్తో check చేసేవాళ్లు. ఒక్కోసారి ఒక్కోలా, సులువుగా మర్చిపోయేవాళ్లు.

**Policy as code** ఆ rules ని **తనంతట తానే, ప్రతిసారీ check చేసి అమలు చేసే code** గా మారుస్తుంది. Week 4 IDP page లో platform కోణంలో చూశాం, ఇక్కడ security కోణంలో.

**Open Policy Agent (OPA)** cloud-native ప్రపంచంలో ఎక్కువమంది వాడే policy engine. **Rego** అనే భాషలో policies రాస్తారు. ఆలోచన సింపుల్:

```text
Request (e.g. "create this pod") ──► OPA evaluates it against policies ──► allow / deny + reason
```

**ఉదాహరణ:** non-root అని స్పష్టంగా చెప్పని containers ని ఆపడం:

```rego
package kubernetes.admission

deny contains msg if {
  input.request.kind.kind == "Pod"
  some container in input.request.object.spec.containers
  not container.securityContext.runAsNonRoot
  msg := sprintf("Container '%s' must set runAsNonRoot: true", [container.name])
}
```

ఎవరైనా rule పాటించని pod deploy చేయాలని చూస్తే, OPA (Kubernetes **admission webhook** గా నడుస్తూ) తిప్పి పంపుతుంది. ఏం సరిచేయాలో చెప్పే స్పష్టమైన message developer కి కనిపిస్తుంది.

**Kubernetes లో** మామూలుగా వాడే దారులు:

- **OPA Gatekeeper:** **ConstraintTemplates** (rule రకం, ఉదా. "labels తప్పనిసరి"), **Constraints** (ఎక్కడ, ఎలా, ఉదా. "`production` లో pods కి `team`, `app`, `version` labels ఉండాలి").
- **Kyverno:** Rego బదులు **YAML** లో policies. మొదలుపెట్టడానికి చాలా teams కి ఇది సులువు.

**Kubernetes బయట కూడా** OPA వాడతారు:

- **API authorization:** ఈ user ఈ పని చేయొచ్చా?
- **Infrastructure checks:** ఈ Terraform plan మన cloud rules ని దాటుతోందా? (Week 4)
- **CI/CD gates:** ఈ release మన security అవసరాలు తీరుస్తోందా?

**లాభాలు:** policies ని **test చేయొచ్చు** (unit tests), **versions** ఉంటాయి (Git లో), **review చేయొచ్చు**, **ప్రతిసారీ ఒకేలా** అమలవుతాయి. Rules అంటే జనం పాటించడానికి ప్రయత్నించే కాగితం కాదు, ఎప్పుడూ ఉండే road divider.

---

## 10. Image Scanning & Vulnerability Management {#10-image-scanning--vulnerability-management}

ప్రతి container image లో software ఉంటుంది: మీ code, language runtime, system libraries, OS tools. వీటిలో దేనిలోనైనా **తెలిసిన రంధ్రాలు (known vulnerabilities)** ఉండొచ్చు. **Image scanning** image లోని ప్రతి package ని public vulnerability databases తో పోల్చి చూస్తుంది.

బయటపడ్డ ప్రతి vulnerability కి ఒక **CVE** (Common Vulnerabilities and Exposures) ID ఉంటుంది, ఉదా. `CVE-2021-44228`. దానితో ఎంత తీవ్రం, ఏ versions కి, ఎలా సరిచేయాలి అనే వివరాలు. **Trivy**, **Grype**, **Snyk**, registry లోనే ఉండే scanners (ఉదా. Amazon ECR లో) image ప్రతి layer లోని packages చూసి, ఒక్కోటి వెతుకుతాయి:

```text
$ trivy image fraud-model:1.4.2
Total: 47 (CRITICAL: 2, HIGH: 8, MEDIUM: 15, LOW: 22)

openssl   CVE-2024-xxxx   CRITICAL   fixed in 3.0.15
...
```

కానీ జాబితా మాత్రం చాలదు. దాన్ని చూసి ఏం చేయాలో నిర్ణయించడమే **vulnerability management**:

| Step | అర్థం |
|---|---|
| **Triage** | అన్నీ ఒకేలా అత్యవసరం కాదు. Network కి ఎదురుగా ఉన్న library లో, ఇప్పటికే దొంగలు వాడుతున్న critical bug వెంటనే. మీ app ఎప్పుడూ వాడని tool లో చిన్న bug ఆగొచ్చు |
| **Remediate** | మామూలుగా: package లేదా base image update చేయండి (ఉదా. తాజా patches ఉన్న `python:3.12-slim`), dependency versions మార్చండి, లేదా ఆ package అసలే లేని చిన్న base image కి మారండి |
| **Enforce** | తనంతట తానే జరిగేలా: **critical** ఉంటే deployment ఆగాలి. **high** ఉంటే కూడా, రాసి ఉన్న, గడువు ఉన్న మినహాయింపు లేకపోతే ఆగాలి |
| **ఎప్పుడూ scan చేస్తూ ఉండండి** | రోజూ కొత్త CVEs వస్తాయి. ఆరు నెలల క్రితం శుభ్రంగా ఉన్న image లో ఈరోజు critical సమస్య ఉండొచ్చు. Registry లో, production లో ఉన్నవాటిని కూడా మళ్లీ scan చేయండి |

Hospital casualty లో ముందు ఎవరిని చూడాలో నిర్ణయించినట్టే triage.

**ML కి ప్రత్యేకంగా:** ML images పెద్ద libraries (NumPy, pandas, PyTorch, TensorFlow) మీద ఆధారపడతాయి, వాటి వెనక ఇంకా చాలా **transitive dependencies** (dependencies కి dependencies). Container scanning కి తోడు `pip-audit` లాంటి Python tools బాగా పనికొస్తాయి.

---

## 11. Supply Chain Security {#11-supply-chain-security}

2020 లో దొంగలు **SolarWinds** అనే company build system లోకి దూరి, అసలైన software update లోనే చెడ్డ code కలిపారు. SolarWinds నుంచి వచ్చింది కదా అని నమ్మి దాదాపు 18,000 customers install చేశారు. ఇదే **supply chain attack**: లక్ష్యం మీద నేరుగా దాడి కాదు, **ఆ లక్ష్యం నమ్మేదాన్ని** పాడుచేయడం. మీ ఇంటి తాళం పగలగొట్టకుండా, మీరు రోజూ కొనే పాల packet ని కల్తీ చేసినట్టు.

**Software supply chain security** అంటే, system లోని ప్రతి భాగం తను చెప్పుకునేదేనా, మధ్యలో ఎవరూ మార్చలేదా అని చూసుకోవడం.

ML system supply chain చాలా పొడవు:

```text
PyPI packages ─┐
Base images ───┤
GitHub Actions ┼──► your build pipeline ──► your images and models ──► production
Terraform modules ┤
Pre-trained models ┘   (each arrow is a trust relationship)
```

ముఖ్యమైన రక్షణలు:

| రక్షణ | అర్థం |
|---|---|
| **Dependencies ని hashes తో fix చేయండి** | సరైన versions **తో పాటు** checksums కూడా lock చేయండి (`pip install --require-hashes`, lock files). ప్రతిసారీ అక్షరం తేడా లేకుండా అదే వస్తుంది |
| **Typosquatting గమనించండి** | దొంగలు ఒకేలా కనిపించే పేర్లతో packages పెడతారు: `requests` బదులు `requets`, `colorama` బదులు `colourama`. ఒప్పుకున్న packages జాబితా, అనుమానాస్పద పేర్లు పట్టే scanners వాడండి |
| **సొంత registries, mirrors** | Dependencies, images ని **మీ సొంత** registry ద్వారా తీసుకోండి, అక్కడ ముందే scan అయి ఒప్పుకుంటారు. Production ఎప్పుడూ internet నుంచి నేరుగా download చేయకూడదు |
| **Artifacts మీద సంతకం** | Images, packages, model files మీద sign చేయండి (ఉదా. **Sigstore/Cosign**), deploy ముందు ఆ సంతకం check చేయండి |
| **Build provenance (SLSA)** | **SLSA** ("salsa" అని పలుకుతారు, Supply-chain Levels for Software Artifacts) ఏదైనా **ఎలా** తయారైందో నిరూపించే పద్ధతి. Pipeline సంతకం చేసిన **attestation** ఇస్తుంది: ఏ commit, ఏ pipeline, ఏ tools తో, ఏ artifact తయారైంది |
| **CI actions ని fix చేయండి** | బయటివాళ్ల GitHub Actions ని మారిపోగల tag తో కాదు, commit SHA తో వాడండి |

**ML కి ప్రత్యేక ప్రమాదాలు:** public hubs నుంచి download చేసిన pre-trained models కూడా మీ supply chain లో భాగమే. కొన్ని model file formats (ముఖ్యంగా Python **pickle**) **load చేయగానే code నడపగలవు**. **safetensors** లాంటి safe formats వాడండి, నమ్మకమైన చోటు నుంచే తీసుకోండి, checksums చూడండి. (Model supply chain దాడులు Week 12 లో లోతుగా.)

---

## 12. SBOM in Production Systems {#12-sbom-in-production-systems}

**SBOMs** Week 1 లో చూశాం. Production లో ఇవి ఎందుకు అంత ముఖ్యమో చూద్దాం.

**SBOM (Software Bill of Materials)** అంటే biscuit packet వెనక ఉండే **పదార్థాల జాబితా** లాంటిది, లేదా car parts జాబితా. ఒక bolt లో లోపం ఉందని తెలిస్తే, మంచి జాబితా ఉన్న company ఏ cars లో అది ఉందో వెంటనే చెప్పగలదు.

SBOM లో మీ software లోని **ప్రతి భాగం** machine చదవగలిగేలా ఉంటుంది: ప్రతి library, version, ఎక్కడి నుంచి వచ్చింది, license, ఏది దేని మీద ఆధారపడుతుంది.

**ఎందుకు ముఖ్యం? Log4Shell కథ.** December 2021 లో **Log4j** లో ఘోరమైన రంధ్రం బయటపడింది. ఎన్నో Java apps వాడే logging library అది.

- SBOMs **లేని** companies రోజుల తరబడి వెతికాయి: "మనం Log4j వాడుతున్నామా? ఎక్కడ? ఏ version?"
- SBOMs **ఉన్న** companies ఒక్క query నడిపాయి: "Log4j 2.14.x ఈ 14 production services లో ఉంది." వెంటనే సరిచేయడం మొదలుపెట్టాయి.

**ఎలా తయారవుతాయి?** ప్రతి build కి pipeline ఒకటి తయారుచేస్తుంది, **Syft** లేదా **Trivy** తో, **CycloneDX** లేదా **SPDX** అనే రెండు standard formats లో ఒకదాంట్లో:

```bash
syft fraud-model:1.4.2 -o cyclonedx-json > sbom.json
```

SBOMs ని మీ artifacts పక్కనే దాచండి (images కి జతచేసి sign కూడా చేయొచ్చు), index చేయండి, అప్పుడు మీరు నడిపే అన్నిటిలో వెతకొచ్చు.

**ఇంకా ఉపయోగాలు:**

- **License check.** Open-source licenses కి వేరు వేరు షరతులు ఉంటాయి. ఉదా. GPL code ఉన్న software ని మీరు వేరేవాళ్లకి ఇస్తే, మీ source code కూడా బయటపెట్టాల్సి రావొచ్చు. AGPL ఇదే షరతుని network service గా ఇచ్చే software కి కూడా పెడుతుంది. SBOM ఉంటే ప్రతి dependency license ని తనంతట తానే check చేయొచ్చు.
- **తొందరగా స్పందించడం.** కొత్త CVEs ని ఉన్న SBOMs తో పోల్చొచ్చు, ఏదీ మళ్లీ build చేయక్కర్లేదు.

**ML లో:** models కి కూడా ఇలాంటి కాగితాలు కావాలి. **Model cards** (కొత్తగా వస్తున్న **AI-BOMs** కూడా) training data, preprocessing, framework versions, evaluation results, తెలిసిన పరిమితులు రాస్తాయి. AI చట్టాలు వీటిని ఎక్కువగా అడుగుతున్నాయి, Week 12 governance page లో చూద్దాం.

---

## 13. Compliance & Audit Logging {#13-compliance--audit-logging}

**Compliance** అంటే మీ data కి, systems కి వర్తించే చట్టాలు, standards పాటించడం. ఉదా. **GDPR** (EU లో privacy), **HIPAA** (US లో ఆరోగ్య data), **SOC 2** (service companies controls), **PCI DSS** (payment cards), **ISO 27001** (information security). మీరు పాటిస్తున్నారని చూపించే రుజువు **audit logs**. తేడా వచ్చినప్పుడు విచారణకి ముఖ్యమైన సాధనం కూడా ఇవే.

**Audit log** అంటే **ఎవరు, ఏం, దేని మీద, ఎప్పుడు, ఎక్కడి నుంచి చేశారు, అది జరిగిందా లేదా** అనే వరుస రికార్డు. Apartment watchman దగ్గర ఉండే పుస్తకం లాంటిది.

**ఒక్కో పొరలో ఏం రాయాలి?**

| పొర | ఉదాహరణలు |
|---|---|
| **Infrastructure** | Servers కి logins, Kubernetes API పనులు, network policies, security groups లో మార్పులు |
| **Application** | Model API ని ఎవరు పిలిచారు, ఏ inputs తో, ఏం తిరిగి ఇచ్చాం |
| **Data** | Training data ని ఎవరు చూశారు, export చేశారు, ఏ transformations నడిచాయి |
| **Secrets** | ఏ service, ఏ secret, ఎప్పుడు చూసింది |

**మంచి audit log ఇలా ఉంటుంది:**

```json
{
  "timestamp": "2026-03-14T09:21:07.412Z",
  "actor": "svc-account:ci-deployer",
  "source_ip": "10.4.2.17",
  "action": "deployments.update",
  "resource": "ml-serving/fraud-model",
  "result": "success",
  "request_id": "7f3c9a2e-41b8-4c1d-9e0a-6d2f1b8c5a77"
}
```

UTC సమయం, ఎవరో స్పష్టంగా, ఏం చేశారు, దేని మీద, ఫలితం, సంబంధం ఉన్నవాటిని కలిపే **request ID**.

**ముఖ్యమైన అవసరాలు:**

- **ఎవరూ మార్చలేకూడదు.** దొంగ logs మార్చగలిగితే, చెరపగలిగితే తన జాడ దాచేస్తాడు. Logs ని **వెంటనే** వేరే, తాళం వేసిన system కి పంపండి. కలపడమే గానీ మార్చలేనిది అయితే మంచిది. తయారైన machine లో మాత్రమే ఎప్పుడూ ఉంచకండి.
- **ఎంతకాలం దాచాలి?** చట్టాలు చెప్తాయి. ఉదా. **PCI DSS** కి audit logs కనీసం **ఒక సంవత్సరం** ఉండాలి, చివరి **మూడు నెలలవి** వెంటనే చూడగలగాలి. **HIPAA** కొన్ని compliance documents ని **ఆరు సంవత్సరాలు** ఉంచమంటుంది. మీకు వర్తించేవి సరిగ్గా చూసుకోండి.
- **ఒకేచోట.** వేల containers ఉన్నప్పుడు logs అన్నీ వెతకగలిగే ఒకేచోట ఉండాలి (ఉదా. Elastic/ELK, Splunk, Datadog, లేదా మీ cloud logging service).
- **వెంటనే alert.** Audit logs దాడిని **జరుగుతుండగానే** పట్టుకోగలవు: వరుసగా fail అయిన logins (brute force), ఎప్పుడూ చూడని secrets ని హఠాత్తుగా చదివే service account (దొంగిలించిన credentials), మామూలు కంటే చాలా ఎక్కువ data download చేసే user (data బయటికి). ఇలాంటివి వెతికేవి **SIEM** tools (Security Information and Event Management, ఉదా. Splunk, Microsoft Sentinel, Google Security Operations).

**ML లో:** model నిర్ణయం మనుషుల జీవితం మీద ప్రభావం చూపిస్తే (loan, ఉద్యోగం, వైద్యం), **ప్రతి prediction** ని దాని inputs, model version, confidence తో పాటు రాయాల్సి రావొచ్చు. ఎవరైనా "ఇలా ఎందుకు చెప్పారు?" అని అడిగితే సరిగ్గా చూపించగలుగుతారు.

---

## 14. Access Control & Identity Management {#14-access-control--identity-management}

Platform ని ముట్టుకునే ప్రతి మనిషికి, ప్రతి service కి ఒక **identity** ఉంటుంది. వాళ్లు ఏం చేయొచ్చో సరిగ్గా అదే నిర్ణయించాలి.

**Authentication, authorization** రెండిటినీ చాలామంది కలిపేస్తారు:

| | ప్రశ్న | ఉదాహరణ |
|---|---|---|
| **Authentication (AuthN)** | "నువ్వు **ఎవరు**?" | SSO, MFA తో login |
| **Authorization (AuthZ)** | "నీకు ఏం చేసే **హక్కుంది**?" | ఈ వ్యక్తి production కి deploy చేయొచ్చా? |

Train లో ID card చూపించడం authentication, మీ ticket ఏ coach కి అనేది authorization. ముందు authentication, కానీ అది ఒక్కటే **ఏ** హక్కూ ఇవ్వదు.

**ముఖ్యమైన అలవాట్లు:**

- **Identity జీవితచక్రం.** చేరితే account, పని మారితే access మార్పు, వెళ్లిపోతే **వెంటనే access తీసేయడం**. వెళ్లిపోయినవాళ్ల మర్చిపోయిన accounts పాతకాలపు బలహీనత.
- **Single Sign-On (SSO).** Kubernetes, model registry, CI/CD, dashboards అన్నిటికీ ఒకే identity provider (ఉదా. Okta, Microsoft Entra ID, Google Workspace). ఒక్కచోట ఆపితే అన్నిచోట్లా access పోతుంది.
- **Multi-factor authentication (MFA).** Production కి password ఒక్కటే చాలదు. రెండో రుజువు కావాలి, మోసపు websites కి లొంగని **phishing-resistant** రకం అయితే ఇంకా మంచిది, ఉదా. hardware security keys, passkeys. Production కి వెళ్లే ప్రతి మనిషికి MFA తప్పనిసరి.
- **Service identities.** Services కి కూడా గుర్తింపు కావాలి: Kubernetes service accounts, cloud IAM roles, workload identity. అందరూ పంచుకునే passwords కాదు, **cryptographic identities** తో తామెవరో నిరూపించుకోవాలి.
- **కావాల్సినప్పుడే admin హక్కులు.** Admin హక్కులు శాశ్వతంగా ఉండకూడదు. **Privileged Access Management (PAM)** తో ఒక పనికి అడుగుతారు, కొద్దిసేపు ఇస్తారు (రాసుకుంటారు), తనే అయిపోతుంది.

**RBAC vs. ABAC:**

| | RBAC | ABAC (Attribute-Based Access Control) |
|---|---|---|
| **దేన్ని చూసి?** | Role | చాలా వివరాలు: role, data ఎంత రహస్యం, device, ఎక్కడ, ఎప్పుడు, environment |
| **Rule ఉదాహరణ** | "ML engineers models deploy చేయొచ్చు" | "ML engineers **పని గంటల్లో**, **company device** నుంచి, **production కాని** data చూడొచ్చు" |
| **లాభనష్టం** | సింపుల్, check చేయడం సులువు | చాలా వివరంగా పెట్టొచ్చు, కానీ ఎక్కువ కష్టం |

చాలా companies RBAC ని పునాదిగా పెట్టుకుని, ఇంకా వివరమైన నియంత్రణ కావాల్సిన చోట attribute rules కలుపుతాయి.

---

## 15. Zero Trust Architecture Concepts {#15-zero-trust-architecture-concepts}

**పాత పద్ధతి: చుట్టూ కందకం ఉన్న కోట.** Company network చుట్టూ గట్టి firewall, **లోపల** ఉన్నవన్నీ నమ్మకం. సమస్య: దొంగ ఒక్కసారి లోపలికి వస్తే (phishing email, దొంగిలించిన VPN password, లోపలి మనిషే), స్వేచ్ఛగా తిరగొచ్చు. బయట కొబ్బరికాయ లాగా గట్టి, లోపల మెత్తన.

**Zero Trust** "లోపల ఉన్నవాళ్లు నమ్మకస్తులు" అనే ఆలోచననే వదిలేస్తుంది. సూత్రం: **"never trust, always verify"**, అంటే ఎవరినీ గుడ్డిగా నమ్మకండి, ప్రతిసారీ check చేయండి.

- Network లోకి దొంగ **ఇప్పటికే వచ్చేశాడు** అనుకోండి.
- Data center లోపలి traffic ని internet traffic లాగే చూడండి.
- **ప్రతి** request ని ప్రతిసారీ ఎవరు, హక్కుందా, సరిగ్గా ఉందా అని చూడండి.

```text
Castle model:   [firewall] ── inside: everything trusts everything
Zero Trust:     every request ─► verify identity ─► check policy ─► allow just enough
                (pod to pod, user to app, pipeline to cluster: all the same)
```

ముఖ్యమైన ఆలోచనలు:

| సూత్రం | అర్థం |
|---|---|
| **Identity ఏ కొత్త గోడ** | **ఎక్కడ** ఉన్నారు (network) అని కాదు, **ఎవరు** (check అయిన గుర్తింపు) అని చూసి నిర్ణయం |
| **Microsegmentation** | ఒక పెద్ద నమ్మకమైన network బదులు చాలా చిన్న గదులు. పాడైన model server database కి, secrets manager కి చేరలేదు |
| **Least privilege** | సరిపడా మాత్రమే, కావాల్సినప్పుడే, గడువుతో |
| **Continuous verification** | Login లో ఒక్కసారి కాదు, మధ్యలో కూడా మళ్లీ check. వింత చోటు, వింత ప్రవర్తన కనిపిస్తే మళ్లీ అడుగుతుంది |
| **Device trust** | Device company దా, patches ఉన్నాయా, రక్షణ ఉందా? అదే user వేరే laptop నుంచి వస్తే తక్కువ access |
| **Assume breach** | ఎక్కడో ఒకచోట దూరతారు అనుకుని, **నష్టం తగ్గేలా**, **తొందరగా కనిపించేలా** design చేయండి |

**ML platform లో Zero Trust నిజంగా ఇలా:**

- Services మధ్య ప్రతి call **mTLS** తో, గుర్తింపు check తో (service mesh, ఈ week మొదటి page).
- అదే cluster లో ఉందని ఏ service ని నమ్మరు.
- Model API కి వచ్చే ప్రతి request కి login, హక్కు రెండూ check.
- Training data, model files కి గుర్తింపు, స్పష్టమైన అనుమతి కావాలి, ప్రతిసారీ రాసుకుంటారు.
- CI/CD కి శాశ్వత admin keys కాదు, **కొద్దిసేపే పనిచేసే, అతి తక్కువ** credentials.

గమనించండి, **ఈ page లో చూసినవే Zero Trust కి ఇటుకలు**: mTLS కి service mesh, policy నిర్ణయాలకి OPA, తాత్కాలిక credentials కి Vault, మనుషులకి SSO, MFA, microsegmentation కి network policies, ఎప్పుడూ గమనించడానికి audit logging.

**Zero Trust కొనే వస్తువు కాదు, నొక్కే switch కాదు.** **ఒక్కో step గా** తెచ్చుకునే design పద్ధతి. మామూలుగా ఎక్కువ ప్రమాదం ఉన్నచోట (production access, రహస్య data, admin హక్కులు) మొదలుపెట్టి, అక్కడి నుంచి పెంచుతారు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| విషయం | ముఖ్యమైన ఆలోచన |
|---|---|
| **DevSecOps** | ప్రతి step లో security, వీలైనంత ముందే, తనంతట తానే |
| **Secure CI/CD** | Pipeline ని కాపాడండి: scan, sign, తాత్కాలిక credentials, ephemeral runners |
| **Container hardening** | Non-root, read-only, capabilities లేవు, చిన్న images, digests తో |
| **Kubernetes security** | తాళం వేసిన API server, Pod Security Admission, encrypt చేసిన secrets, గట్టి nodes |
| **RBAC** | అతి తక్కువ హక్కులు, namespace దాకా roles, groups, అప్పుడప్పుడు audits |
| **Network policies** | Default deny, కావాల్సిన దారులు మాత్రమే |
| **Secrets** | Git లో ఎప్పుడూ వద్దు. బయటి managers, rotation |
| **Vault** | గుర్తింపుతో login, policies, అప్పటికప్పుడు తయారయ్యే తాత్కాలిక secrets, audit |
| **Policy as code** | Rules ని test చేసిన, versions ఉన్న, తనే అమలయ్యే code గా (OPA, Kyverno) |
| **Image scanning** | Scan, triage, సరిచేయడం, అమలు, మళ్లీ మళ్లీ scan |
| **Supply chain** | Pin, mirror, sign, ఎలా తయారైందో రుజువు. ప్రమాదకరమైన model formats తో జాగ్రత్త |
| **SBOM** | లోపల ఏముందో సరిగ్గా తెలుసు, "మనకి దెబ్బ ఉందా?" కి నిమిషాల్లో జవాబు |
| **Audit logging** | ఎవరు, ఏం, ఎప్పుడు. మార్చలేనిది, దాచినది, alerts ఉన్నది |
| **Identity, access** | SSO, MFA, service identities, కావాల్సినప్పుడే admin |
| **Zero Trust** | ఎవరినీ నమ్మకండి, ప్రతిసారీ check. పైవన్నీ కలిసిందే ఇది |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **security చివర్లో కలిపే feature కాదు. ప్రతి design నిర్ణయంలో ఉండాలి.** ఇక్కడ చూసిన ప్రతిదీ ఒకే ప్రశ్నకి జవాబు: *"దొంగ ఎక్కడో ఒకచోట లోపలికి వస్తే, ఇంకా ముందుకి వెళ్లకుండా ఎలా ఆపాలి, తొందరగా ఎలా తెలుసుకోవాలి?"*

తర్వాత **Career Positioning & Branding** లో, platforms కట్టడం నుంచి **మీ నైపుణ్యాలని చూపించడం** వైపు వెళ్దాం: resumes, GitHub portfolios, LinkedIn, project కథలు, AI infrastructure ఉద్యోగాలకి salary మాట్లాడటం.
