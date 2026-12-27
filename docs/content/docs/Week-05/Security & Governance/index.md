---
title: "Security & Governance"
description: "Embed DevSecOps across AI platforms with hardened CI/CD pipelines, container signing, Kubernetes security policies, and secrets governance."
weight: 30
toc: true
---

## The Big Picture First

The first two pages this week covered how an ML platform fits together and how to release changes safely. This page covers how to **protect** it.

ML platforms are attractive targets. They hold sensitive **training data**, valuable **models**, powerful **cloud credentials**, and **pipelines** that can deploy straight to production. A single leaked key or compromised dependency can expose all of it.

A helpful analogy is securing a building:

| Building security | Platform security | Section |
|---|---|---|
| Security built into the design, not added after construction | **DevSecOps** | 1 |
| Checking deliveries before they come in | **Secure CI/CD, image scanning, supply chain** | 2, 10, 11 |
| Sturdy rooms with minimal access | **Container and Kubernetes hardening** | 3, 4 |
| Badges that open only certain doors | **RBAC, network policies, access control** | 5, 6, 14 |
| A safe for keys, with a log of who opened it | **Secrets management, Vault** | 7, 8 |
| Written rules that are enforced automatically | **Policy as code** | 9 |
| A list of everything in the building | **SBOM** | 12 |
| CCTV and visitor logs | **Audit logging and compliance** | 13 |
| Checking every badge at every door, every time | **Zero Trust** | 15 |

You've already met some of these ideas: container security, defense in depth, and SBOMs in Week 1, and policy and secrets tools alongside Terraform and IDPs in Week 4. This page brings them together for an ML platform.

---

## 1. DevSecOps Principles

**The old way:** security was a **final phase**. Developers built for months, then a separate security team reviewed everything just before release, found problems, and sent it back. It was slow and expensive, and created friction: developers saw security as a blocker, and security saw developers as careless. Fixing problems that late is also far more expensive than catching them early.

**DevSecOps** puts **"Sec" into DevOps**: security becomes a **continuous practice built into every step**, from writing code to running it in production, and it's **everyone's** responsibility.

```text
Old:     Plan → Code → Build → Test → [SECURITY REVIEW] → Release   (late, slow, painful)

DevSecOps:
         Plan → Code → Build → Test → Release → Operate
          🔒     🔒      🔒      🔒       🔒        🔒      (checks at every step)
```

The core principles:

| Principle | Meaning | Example |
|---|---|---|
| **Shift left** | Catch problems as **early** as possible ("left" on the timeline) | Secret scanning in a pre-commit hook; security linting in the IDE |
| **Security as code** | Policies and controls live in version-controlled code | Firewall rules, access policies, and compliance checks in Git |
| **Automation over manual gates** | Checks run automatically in pipelines | Block a deployment if an image has critical vulnerabilities |
| **Continuous monitoring** | Security doesn't stop at deployment | Watch production for suspicious access and newly found vulnerabilities |

Why "shift left" matters: fixing a SQL injection bug while you're typing costs seconds. Fixing it after an attacker has used it costs incident response, customer trust, and possibly fines.

**For ML systems, there's more to protect:**

- **Training data** is often sensitive (personal or financial data), so it needs access control and audit trails.
- **Models** are valuable intellectual property, and can be stolen or tampered with.
- **Inference APIs** are an attack surface, open to abuse, data extraction, or malicious inputs.
- **Data pipelines** move sensitive data, which needs encryption and access control throughout.

(Week 12 covers AI-specific attacks, such as prompt injection, data poisoning, and model theft, in depth.)

---

## 2. Secure CI/CD Pipelines

Your CI/CD pipeline is the automated highway from a developer's laptop to production. It can deploy code, read secrets, and change infrastructure, which makes it one of the **most valuable targets** in the whole system. **Whoever controls the pipeline can deploy anything to production.**

Here's what to secure at each stage:

```text
Commit ─► Dependencies ─► Code scan ─► Build image ─► Scan image ─► Sign ─► Deploy
  │            │              │                          │           │        │
secrets     known CVEs      SAST                       CVEs       proof of  minimal
scanning    & malicious                                           origin    credentials
            packages
```

| Stage | What to check | Example tools |
|---|---|---|
| **Source code** | Only reviewed code reaches `main`; no secrets committed | Branch protection, required reviews, Gitleaks, TruffleHog, GitHub secret scanning |
| **Dependencies** | Libraries with known vulnerabilities (CVEs), or malicious packages | Dependabot, Snyk, OWASP Dependency-Check, `pip-audit` |
| **Static analysis (SAST)** | Risky code patterns: SQL injection, unsafe deserialization, hardcoded credentials | Semgrep, CodeQL, Bandit (Python) |
| **Container images** | Vulnerable OS packages and libraries inside the image | Trivy, Grype, Snyk Container |
| **Artifact signing** | Prove the artifact came from your pipeline, and wasn't altered | Sigstore / Cosign |

**Pipeline credentials are the crown jewels:**

- **Never** put credentials in pipeline config files or repositories. Store them in a secrets manager, or the CI system's encrypted secrets.
- **Prefer short-lived credentials.** Many CI systems can use **OIDC federation**: the pipeline proves its identity to the cloud provider and gets a temporary token, so there's no long-lived key to leak.
- **Least privilege per job:** the job that runs unit tests doesn't need production deployment rights.

**Pipeline isolation:** run each job in a **fresh, temporary (ephemeral) runner** that's destroyed afterwards. On shared, long-lived runners, one job can interfere with another, or read leftover credentials.

Here's what a security stage might look like in a GitHub Actions workflow:

```yaml
- name: Scan image for vulnerabilities
  uses: aquasecurity/trivy-action@<full-commit-sha>   # pin to a commit; tags and branches can be moved
  with:
    image-ref: registry.example.com/fraud-model:${{ github.sha }}
    severity: CRITICAL,HIGH
    exit-code: "1"        # fail the pipeline if critical/high vulnerabilities are found
```

---

## 3. Container Security Hardening

Almost every part of a modern ML system runs in a **container**. Containers give some isolation by default, but **"isolated by default" is not "secure."** Hardening means deliberately shrinking what an attacker could do if they got in.

**Run as non-root.** This is the single most important practice. Many images run as **root** by default. If an attacker exploits your app and runs code inside the container, root makes it far easier to do damage, or even escape to the host.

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

And enforce it in Kubernetes, together with the other hardening settings below:

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop: ["ALL"]
```

What each setting does:

| Practice | Why it matters |
|---|---|
| **Non-root user** | Limits what an attacker can do after breaking in |
| **Read-only root filesystem** | Malware can't write files or modify binaries; the app writes only to specific mounted volumes |
| **Drop all Linux capabilities** | Capabilities are fine-grained pieces of root's power; most apps need **none** of them |
| **No privilege escalation** | Processes can't gain more privileges than they started with |
| **Never run privileged containers** | A privileged container has almost full control of the host machine |
| **Minimal base images** | Less software means fewer vulnerabilities. **Distroless** images have no shell or package manager at all, so an attacker can't easily run commands |
| **Resource limits** | One runaway container can't starve the whole node |
| **Trusted images, pinned by digest** | Pull only from your own vetted registry. Use digests (`image@sha256:...`), which never change, instead of tags like `:latest`, which can be moved to a different image |

**For ML images specifically:** they're often huge (CUDA, PyTorch, and many dependencies), which means more packages that might be vulnerable. Use **multi-stage builds** so build tools don't end up in the final image, and scan them regularly.

---

## 4. Kubernetes Security Best Practices

Kubernetes is powerful and flexible, which means there are many places for security to go wrong. Kubernetes security means **configuring the platform so its defaults protect you**.

| Area | Best practice |
|---|---|
| **API server** | The control center for the whole cluster. Require strong authentication (certificates or OIDC via your identity provider), keep it **off the public internet**, and enable **audit logging** |
| **RBAC** | Grant each user and service exactly the permissions it needs, and nothing more (Section 5) |
| **Network policies** | By default, **every pod can talk to every other pod**. Restrict this (Section 6) |
| **Pod Security Admission** | Enforce the built-in `baseline` or `restricted` profiles per namespace, blocking root, privileged containers, and similar. (It replaced the older, removed PodSecurityPolicy.) |
| **Secrets** | Kubernetes Secrets are only **base64-encoded, not encrypted** by default. Enable encryption at rest, or use an external secrets manager (Section 7) |
| **Nodes** | Use minimal, hardened node operating systems (e.g. Bottlerocket, Flatcar, Talos), keep them patched, and secure the kubelet API |
| **Namespaces** | Separate teams, environments, and sensitivity levels. Combined with RBAC and network policies, namespaces become real security boundaries |

Enforcing Pod Security Standards on a namespace takes just a label:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: ml-serving
  labels:
    pod-security.kubernetes.io/enforce: restricted   # reject pods that break the rules
```

---

## 5. RBAC Design Patterns

**RBAC (Role-Based Access Control)** means you don't give permissions to people one by one. You define **roles** (sets of permissions), then **assign** people and services to roles. It's like job titles: everyone with the "nurse" role can open the medicine cabinet, without each nurse being added individually.

Kubernetes RBAC has four objects:

| Object | Scope | Purpose |
|---|---|---|
| **Role** | One namespace | Defines permissions **within** that namespace |
| **ClusterRole** | Whole cluster | Defines permissions **across** all namespaces |
| **RoleBinding** | One namespace | Gives a Role (or ClusterRole) to a user, group, or service account in that namespace |
| **ClusterRoleBinding** | Whole cluster | Gives a ClusterRole cluster-wide |

Example: let a CI pipeline deploy model servers in one namespace, and nothing else:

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

**Design patterns that work:**

- **Least privilege by default.** Start from **zero** and add only what's needed. For every permission, ask: "Can it do its job without this?" If yes, don't grant it.
- **Prefer namespace-scoped roles.** Use cluster-wide roles only for truly cluster-wide tasks.
- **Separate roles for separate jobs:** a read-only "view logs" role, a "deploy to namespace X" role, a "manage secrets" role. A stolen credential then only exposes one narrow set of permissions.
- **Minimal service accounts.** A model-serving pod almost never needs to call the Kubernetes API at all. Give it **no** permissions, and disable token mounting (`automountServiceAccountToken: false`).
- **Avoid `cluster-admin`** for everyday work. Even administrators should use it only for specific tasks.
- **Bind to groups, not individuals.** "All members of `ml-engineers` get `model-deployer`." When people join or leave, update the group in your identity provider, not dozens of bindings.
- **Audit regularly.** Permissions pile up over time. Review who still needs what, especially old service accounts created "just for a one-off task."

---

## 6. Network Policies

Imagine an office building where **anyone can walk into any room**. A visitor who gets past reception can wander into finance, HR, and the server room. You'd want **locked doors**, with badges that only open the rooms each person needs.

By default, a Kubernetes cluster is that open building: **any pod can send traffic to any other pod**, on any port. **Network policies** are the locked doors. They define which pods may talk to which, on which ports.

**Example:** a model-serving pod should accept traffic only from the API gateway, and call only the feature store:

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

**Why it matters:** if an attacker compromises the model server, the policy **limits the blast radius**. They can't reach the training database or the secrets manager, and if you block general internet egress, they can't easily send stolen data out either.

**Start with "default deny."** In each namespace, add a policy that blocks all traffic, then explicitly allow only the paths you need. New pods start **isolated**, and someone has to consciously decide what they may reach.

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

**Important:** network policies only work if your cluster's network plugin (**CNI**) enforces them. **Calico** and **Cilium** do. Some basic setups don't, and there the policies are silently ignored. Check before relying on them.

---

## 7. Secret Management Strategies

Every production system has **secrets**: passwords, API keys, database credentials, TLS certificates, and tokens. Mishandling them is one of the most common causes of breaches.

**The golden rule:** secrets must **never** be in source code, container images, plain-text config files, or anything version-controlled. Once a secret enters Git, assume it's exposed **forever**. Deleting it later doesn't remove it from Git history, so it must be **rotated** (replaced).

From worst to best:

| Approach | Verdict | Why |
|---|---|---|
| **Hardcoded in code** | ❌ Never | Committed to Git, shared with everyone who can read the code, may appear in logs |
| **Plain values in Dockerfiles or Kubernetes YAML** | ❌ Wrong | They end up in your GitOps repo; anyone with read access sees them |
| **Kubernetes Secrets (default)** | ⚠️ Weak | Only **base64-encoded**, which anyone can decode. Anyone with etcd access or broad API access can read them |
| **Kubernetes Secrets + encryption at rest (KMS)** | ✅ Reasonable | Encrypted in etcd with a cloud KMS key; fine for many teams |
| **External secrets manager** | ✅✅ Best | One central, audited store, with rotation and fine-grained access |

To see why base64 isn't protection:

```bash
$ echo "cGFzc3dvcmQxMjM=" | base64 --decode
password123
```

**External secrets managers** include HashiCorp Vault (next section), AWS Secrets Manager, Google Secret Manager, and Azure Key Vault. Applications **authenticate** to the manager and fetch only the secrets they're allowed to read. The benefits:

- **Rotate in one place**, and every application picks up the new value.
- **Audit:** see exactly who accessed which secret, and when.
- **Control access** independently of deployments.

**Bridging to Kubernetes:** the **External Secrets Operator** syncs secrets from an external manager into Kubernetes Secrets automatically. Secrets live in Vault (or a cloud manager), but pods consume them the normal Kubernetes way. It also works well with GitOps, because Git only holds a **reference** to the secret, never the secret itself.

**Rotation:** a secret that never changes becomes more dangerous every day. If it ever leaked, it stays valid forever. **Automated rotation** generates new credentials on a schedule, and updates everything that uses them. (For example, AWS Secrets Manager can rotate Amazon RDS database passwords automatically.)

---

## 8. Vault Concepts

**HashiCorp Vault** is one of the most widely used dedicated secrets managers in cloud-native environments. Understanding it gives you the concepts behind almost any secrets system. (Since HashiCorp changed Vault's license in 2023, there's also **OpenBao**, a community-maintained open-source fork with the same core ideas.)

Vault is more than an encrypted database. Its power comes from **authentication, policies, dynamic secrets, leases, and auditing**.

**1. Authentication: "who are you?"** Before giving out any secret, Vault verifies identity, ideally using an identity the app **already has**, so there's no long-lived password to hide:

```text
Pod ──"here's my Kubernetes service account token"──► Vault
Vault ──checks the token with the Kubernetes API──► ✅ valid
Vault ──short-lived Vault token──► Pod
```

Other methods include cloud IAM roles, TLS certificates, OIDC/SSO, and LDAP.

**2. Policies: "what may you access?"** Written in HCL, policies grant specific operations on specific **paths**:

```hcl
# training-service policy
path "secret/data/database/training-db" {
  capabilities = ["read"]
}
# no rule for secret/data/database/production-db → access denied
```

**3. Secret engines: different kinds of secrets.**

| Engine | What it does |
|---|---|
| **KV (key-value)** | Stores static secrets you put in, like an API key |
| **Database** | Creates a **brand-new database username and password on demand**, valid for a limited time (e.g. 1 hour), then deletes it automatically |
| **PKI** | Acts as a certificate authority, issuing **short-lived TLS certificates** on demand |
| **Cloud (AWS, GCP, Azure)** | Issues temporary cloud credentials |

**Dynamic database secrets** are the standout idea. Instead of one shared password used by every app for years:

```text
App starts → asks Vault for DB credentials
Vault → creates user "v-train-8f2a" with a 1-hour lease → returns it
App uses it...
Lease expires → Vault deletes "v-train-8f2a" automatically
```

Even if those credentials leak, they stop working within the hour.

**4. Leases and revocation.** Dynamic secrets come with a **lease** (time-to-live). Apps must renew it, or it expires. If you suspect a compromise, you can **revoke** all affected secrets immediately, instead of hunting for passwords to change everywhere.

**5. Audit logging.** Every operation is logged: who authenticated, which secret was accessed, when, and from where. This is invaluable for investigations and compliance.

---

## 9. Policy as Code (OPA Concepts)

Every organization has rules: "production containers must not run as root," "every resource must have an owner label," "no public storage buckets." Traditionally, these lived in documents and people's heads, and were checked by hand. They were applied inconsistently, and easy to miss.

**Policy as code** turns these rules into **code that's evaluated and enforced automatically**, every time.

**Open Policy Agent (OPA)** is the most widely adopted general-purpose policy engine in the cloud-native world. Policies are written in a language called **Rego**. The model is simple:

```text
Request (e.g. "create this pod") ──► OPA evaluates it against policies ──► allow / deny + reason
```

**Example:** block containers that don't explicitly run as non-root:

```rego
package kubernetes.admission

deny contains msg if {
  input.request.kind.kind == "Pod"
  some container in input.request.object.spec.containers
  not container.securityContext.runAsNonRoot
  msg := sprintf("Container '%s' must set runAsNonRoot: true", [container.name])
}
```

When someone tries to deploy a non-compliant pod, OPA (running as a Kubernetes **admission webhook**) rejects it, and the developer sees a clear message explaining what to fix.

**In Kubernetes,** the common ways to enforce policies are:

- **OPA Gatekeeper:** you define **ConstraintTemplates** (a type of rule, e.g. "required labels") and **Constraints** (specific uses, e.g. "pods in `production` must have `team`, `app`, and `version` labels").
- **Kyverno:** an alternative where policies are written in **YAML** instead of Rego, which many teams find easier to start with.

**Beyond Kubernetes,** OPA is used for:

- **API authorization:** may this user do this action?
- **Infrastructure checks:** does this Terraform plan break our cloud standards? (Week 4)
- **CI/CD gates:** does this release meet our security requirements?

**The benefits:** policies become **testable** (with unit tests), **versioned** (in Git), **reviewable**, and **consistently enforced**. Rules stop being a document people try their best to follow, and become a guardrail that's always on.

---

## 10. Image Scanning & Vulnerability Management

Every container image contains software: your code, a language runtime, system libraries, and OS utilities. Any of these might have **known vulnerabilities**. **Image scanning** checks every package in an image against public vulnerability databases.

Each publicly known vulnerability gets a **CVE** (Common Vulnerabilities and Exposures) ID, such as `CVE-2021-44228`, with a severity score, the affected versions, and fix information. Scanners like **Trivy**, **Grype**, **Snyk**, and registry-built-in scanners (e.g. in Amazon ECR) list the packages in each image layer, and look each one up:

```text
$ trivy image fraud-model:1.4.2
Total: 47 (CRITICAL: 2, HIGH: 8, MEDIUM: 15, LOW: 22)

openssl   CVE-2024-xxxx   CRITICAL   fixed in 3.0.15
...
```

But a list isn't enough. **Vulnerability management** is the process of deciding what to do about it:

| Step | What it means |
|---|---|
| **Triage** | Not all vulnerabilities are equally urgent. A critical, actively exploited bug in a network-facing library is urgent. A low-severity bug in a tool your app never uses can wait |
| **Remediate** | Usually: update the package or base image (e.g. to the latest patched `python:3.12-slim`), update dependency versions, or switch to a smaller base image that doesn't include the package at all |
| **Enforce** | Make it automatic: **critical** vulnerabilities block deployment; **high** ones block unless there's a documented, time-limited exception |
| **Scan continuously** | New CVEs are published every day. An image that was clean six months ago may have critical issues today. Re-scan images already in your registry and in production |

**ML-specific note:** ML images depend on big scientific stacks (NumPy, pandas, PyTorch, TensorFlow) with deep chains of **transitive dependencies** (dependencies of dependencies). Python-focused tools like `pip-audit` complement container scanning nicely.

---

## 11. Supply Chain Security

In 2020, attackers compromised **SolarWinds**' build system and slipped malicious code into a legitimate software update. Around 18,000 customers installed it, trusting it because it came from SolarWinds. This is a **supply chain attack**: instead of attacking the target directly, the attacker compromises **something the target trusts**.

**Software supply chain security** means making sure every component of your system is exactly what it claims to be, and hasn't been tampered with.

An ML system's supply chain is long:

```text
PyPI packages ─┐
Base images ───┤
GitHub Actions ┼──► your build pipeline ──► your images and models ──► production
Terraform modules ┤
Pre-trained models ┘   (each arrow is a trust relationship)
```

The key defenses:

| Defense | What it means |
|---|---|
| **Pin dependencies with hashes** | Lock exact versions **and** checksums (`pip install --require-hashes`, lock files), so you get exactly the same bytes every time |
| **Watch for typosquatting** | Attackers publish look-alike packages: `requets` instead of `requests`, `colourama` instead of `colorama`. Use approved package lists and scanners that flag suspicious names |
| **Private registries and mirrors** | Pull dependencies and images through your **own** registry, where they're scanned and approved first. Production never downloads straight from the internet |
| **Sign artifacts** | Sign images, packages, and model files (e.g. with **Sigstore/Cosign**), and verify signatures before deploying |
| **Build provenance (SLSA)** | **SLSA** ("salsa," Supply-chain Levels for Software Artifacts) is a framework for proving **how** something was built. The pipeline produces a signed **attestation**: which source commit, built by which pipeline, with which tools, produced which artifact |
| **Pin CI actions** | Reference third-party GitHub Actions by commit SHA, not just a tag that can be moved |

**ML-specific supply chain risks:** pre-trained models downloaded from public hubs are part of your supply chain too. Some model file formats (notably Python **pickle**) can **execute code when loaded**. Prefer safe formats like **safetensors**, download from trusted sources, and verify checksums. (Week 12 covers model supply chain attacks in depth.)

---

## 12. SBOM in Production Systems

You met **SBOMs** in Week 1. Here's why they matter so much in production.

An **SBOM (Software Bill of Materials)** is like the **ingredients list** on food packaging, or the parts list for a car. If a specific bolt turns out to be faulty, a manufacturer with good parts lists can immediately find every car that contains it.

An SBOM is a machine-readable list of **every component** in your software: each library and package, its version, where it came from, its license, and how components depend on each other.

**Why it matters: Log4Shell.** In December 2021, a critical vulnerability was found in **Log4j**, a logging library used in a huge number of Java applications.

- Organizations **without** SBOMs spent days searching codebases and servers asking: "Do we use Log4j? Where? Which version?"
- Organizations **with** SBOMs ran a query: "Log4j 2.14.x appears in these 14 production services." Then they started patching.

**How SBOMs are produced:** your pipeline generates one for each build, with tools like **Syft** or **Trivy**, in one of two standard formats, **CycloneDX** or **SPDX**:

```bash
syft fraud-model:1.4.2 -o cyclonedx-json > sbom.json
```

Store SBOMs alongside your artifacts (they can even be attached to images and signed), and index them, so you can search across everything you run.

**Other uses:**

- **License compliance.** Open-source licenses have different conditions. For example, GPL licenses can require you to release your own source code if you distribute software that includes GPL code, and AGPL extends this to software offered as a network service. An SBOM lets you check every dependency's license automatically.
- **Faster vulnerability response.** New CVEs can be matched against existing SBOMs, without rebuilding anything.

**For ML:** models need similar documentation. **Model cards** (and emerging **AI-BOMs**) record the training data, preprocessing, framework versions, evaluation results, and known limitations. This provenance is increasingly expected by AI regulations, which you'll study in Week 12's governance page.

---

## 13. Compliance & Audit Logging

**Compliance** means following the laws and standards that apply to your data and systems, for example **GDPR** (privacy in the EU), **HIPAA** (US health data), **SOC 2** (service organization controls), **PCI DSS** (payment cards), and **ISO 27001** (information security management). **Audit logs** are the technical evidence that you're following them, and your main tool for investigating when something goes wrong.

An **audit log** is a chronological record of **who did what, to what, when, from where, and whether it worked**.

**What to log, by layer:**

| Layer | Examples |
|---|---|
| **Infrastructure** | Logins to servers; Kubernetes API actions; changes to network policies or security groups |
| **Application** | Who called the model API, with which inputs, and what was returned |
| **Data** | Who queried or exported training data; which transformations ran |
| **Secrets** | Which service accessed which secret, and when |

**A good audit log entry:**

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

UTC timestamps, a clear actor, the action, the resource, the result, and a **request ID** to link related events together.

**Key requirements:**

- **Integrity.** If an attacker can edit or delete logs, they can cover their tracks. Ship logs **immediately** to a separate, locked-down system, ideally append-only or tamper-evident, never only on the machine that produced them.
- **Retention.** Regulations set how long records must be kept. For example, **PCI DSS** requires at least **one year** of audit log history, with the last **three months** immediately available. **HIPAA** requires certain compliance documentation to be kept for **six years**. Check the exact rules that apply to you.
- **Centralization.** With thousands of containers, collect all logs in one searchable place (e.g. Elastic/ELK, Splunk, Datadog, or your cloud's logging service).
- **Real-time alerting.** Audit logs can catch attacks **while they happen**: many failed logins (brute force), a service account suddenly reading secrets it never used before (stolen credentials), or one user downloading unusual amounts of data (exfiltration). **SIEM** tools (Security Information and Event Management, such as Splunk, Microsoft Sentinel, or Google Security Operations) analyze logs for these patterns.

**For ML:** if a model influences consequential decisions (credit, hiring, healthcare), you may need to log **every prediction** with its inputs, the model version, and its confidence score. If someone disputes a decision, you can show exactly how it was made.

---

## 14. Access Control & Identity Management

Every person and every service that touches your platform has an **identity**, and that identity should decide exactly what they're allowed to do.

**Authentication vs. authorization.** These are often confused:

| | Question | Example |
|---|---|---|
| **Authentication (AuthN)** | "**Who** are you?" | Logging in with SSO and MFA |
| **Authorization (AuthZ)** | "What are you **allowed** to do?" | Can this person deploy to production? |

Authentication always comes first, but on its own it grants **no** access.

**Key practices:**

- **Identity lifecycle.** Create accounts when people join, adjust access when roles change, and **remove access immediately** when they leave. Forgotten accounts of former employees and contractors are a classic weakness.
- **Single Sign-On (SSO).** One central identity provider (e.g. Okta, Microsoft Entra ID, Google Workspace) for Kubernetes, the model registry, CI/CD, dashboards, and everything else. Disable someone once, and they lose access everywhere.
- **Multi-factor authentication (MFA).** A password alone isn't enough for production. Require a second factor, ideally **phishing-resistant** ones like hardware security keys or passkeys. MFA should be mandatory for all human access to production.
- **Service identities.** Services need identities too: Kubernetes service accounts, cloud IAM roles, and workload identity. Services should prove who they are with **cryptographic identities**, never shared passwords.
- **Just-in-time privileged access.** Admin rights shouldn't be permanent. With **Privileged Access Management (PAM)**, you request elevated access for a specific task, it's granted temporarily (and logged), and it expires automatically.

**RBAC vs. ABAC:**

| | RBAC | ABAC (Attribute-Based Access Control) |
|---|---|---|
| **Decides by** | Role | Many attributes: role, data sensitivity, device, location, time, environment |
| **Example rule** | "ML engineers may deploy models" | "ML engineers may access **non-production** data from a **managed device** during **working hours**" |
| **Trade-off** | Simple, easy to audit | Fine-grained, but more complex |

Many organizations use RBAC as the base, and add attribute-based rules where finer control is needed.

---

## 15. Zero Trust Architecture Concepts

**The old model: a castle with a moat.** A strong firewall around the corporate network, and everything **inside** is trusted. The problem: once an attacker gets inside (a phishing email, a stolen VPN password, a malicious insider), they can move around freely. It's a hard shell with a soft center.

**Zero Trust** throws out the idea of a trusted inside. Its core principle is **"never trust, always verify."**

- Assume the network is **already compromised**.
- Traffic from inside the data center is treated like traffic from the internet.
- **Every** request must be authenticated, authorized, and checked, every time.

```text
Castle model:   [firewall] ── inside: everything trusts everything
Zero Trust:     every request ─► verify identity ─► check policy ─► allow just enough
                (pod to pod, user to app, pipeline to cluster: all the same)
```

The core ideas:

| Principle | What it means |
|---|---|
| **Identity is the new perimeter** | Decisions are based on **who** (verified identity and attributes), not **where** (network location) |
| **Microsegmentation** | Many small zones instead of one big trusted network; a compromised model server can't reach the database or secrets manager |
| **Least privilege** | Just enough access, just in time, and it expires |
| **Continuous verification** | Trust is re-checked during a session, not only at login. Unusual location or behavior triggers re-evaluation |
| **Device trust** | Is the device managed, patched, and protected? The same user on an unmanaged laptop gets less access |
| **Assume breach** | Design to **limit damage** and **detect** attackers, assuming they'll get in somewhere |

**Zero Trust for an ML platform in practice:**

- Every service-to-service call uses **mTLS** with verified identities (service mesh, from this week's first page).
- No service is trusted just because it's in the same cluster.
- Every request to the model API is authenticated and authorized.
- Access to training data and model artifacts requires a verified identity, explicit permission, and is logged.
- CI/CD gets **short-lived, minimal** credentials, not permanent admin keys.

Notice that **this page's techniques are the building blocks of Zero Trust**: a service mesh for mTLS, OPA for policy decisions, Vault for short-lived credentials, SSO and MFA for people, network policies for microsegmentation, and audit logging for continuous monitoring.

**Zero Trust isn't a product you buy, or a switch you flip.** It's a design approach you adopt **step by step**, usually starting with the highest-risk areas (production access, sensitive data, admin privileges) and expanding from there.

---

## Putting It All Together

| Area | Key idea |
|---|---|
| **DevSecOps** | Security at every step, as early as possible, automated |
| **Secure CI/CD** | Protect the pipeline: scan, sign, short-lived credentials, ephemeral runners |
| **Container hardening** | Non-root, read-only, no capabilities, minimal images, pinned digests |
| **Kubernetes security** | Locked-down API server, Pod Security Admission, encrypted secrets, hardened nodes |
| **RBAC** | Least privilege, namespace-scoped roles, groups, regular audits |
| **Network policies** | Default deny; allow only the paths you need |
| **Secrets** | Never in Git; external managers, rotation |
| **Vault** | Identity-based auth, policies, dynamic short-lived secrets, audit |
| **Policy as code** | Rules as tested, versioned, automatically enforced code (OPA, Kyverno) |
| **Image scanning** | Scan, triage, fix, enforce, and keep re-scanning |
| **Supply chain** | Pin, mirror, sign, prove provenance; beware unsafe model formats |
| **SBOM** | Know exactly what's inside, so you can answer "are we affected?" in minutes |
| **Audit logging** | Who did what, when; tamper-proof, retained, and alerted on |
| **Identity and access** | SSO, MFA, service identities, just-in-time admin access |
| **Zero Trust** | Never trust, always verify, built from all of the above |

The key idea: **security isn't a feature added at the end. It's built into every design decision.** Every technique here answers the same question: *"When an attacker gets in somewhere, how do we stop them going further, and how do we find out quickly?"*

Next, in **Career Positioning & Branding**, we'll switch from building platforms to **presenting your skills**: resumes, GitHub portfolios, LinkedIn, project stories, and salary negotiation for AI infrastructure roles.
