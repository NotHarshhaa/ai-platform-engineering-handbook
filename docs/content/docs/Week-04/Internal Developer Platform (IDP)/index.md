---
title: "Internal Developer Platform (IDP)"
description: "Design internal developer platforms and golden paths that reduce cognitive load while standardizing security, compliance, and self-service delivery."
weight: 30
toc: true
---

## The Big Picture First

So far in Week 4 you've learned two powerful tools: **Terraform** to build infrastructure, and **GitOps with Argo CD and Helm** to deploy applications. Add everything from Weeks 1–3 (Docker, Kubernetes, CI/CD, observability, MLflow, model serving) and you have a lot of tools to learn.

Now imagine you're a data scientist who just wants to deploy a fraud-detection model. Do you really need to learn Terraform, Helm, Argo CD, Prometheus, and IAM first? That's the problem this page solves.

A helpful analogy: think of a **restaurant kitchen**. The chefs (product engineers) focus on cooking great food. They don't build the ovens, plumb the gas lines, or negotiate with suppliers. A kitchen-operations team sets all of that up once, standardizes it, and makes sure it's safe. The chefs just walk in and cook. The **platform team** is that kitchen-operations team, and the **Internal Developer Platform (IDP)** is the kitchen they build.

```text
         Data scientist / developer
                    │  fills in a form: "new model service, GPU, team=fraud"
                    ▼
   ┌──────────── Developer Portal (Backstage) ────────────┐
   │ Service catalog · Templates · Docs · Status pages    │
   └───────────────────────────┬──────────────────────────┘
                               │  the platform does the work
     ┌──────────────┬──────────┴───────┬──────────────────┐
     ▼              ▼                  ▼                  ▼
 Git repo +     CI/CD pipeline    Terraform module   GitOps config +
 code skeleton  (reusable)        (infrastructure)   Helm chart (deploy)
                               │
                               ▼
               Policy checks (OPA) on everything
```

The developer gets a working, monitored, secure service in minutes, and every service in the company is built the same, correct way.

---

## 1. Platform Engineering Fundamentals

> **In short:** one team builds good tools for all the other teams, so nobody has to solve the same infrastructure problem twice.

To see why platform engineering exists, look at what happened as companies grew.

DevOps gave us the rule **"you build it, you run it"**. Each team looked after its own servers, pipelines, deployments, and monitoring. That was a big improvement over developers throwing code over the wall to an operations team.

But with 50 teams, everyone was solving the same problems separately. Team A built a pipeline. Team B built a slightly different one. Team C built another. And every engineer had to know cloud, Kubernetes, security, and monitoring on top of their real job.

A lot of time was lost. If an ML engineer spends 30% of the week on Kubernetes settings, that's 30% not spent on machine learning.

**Platform engineering** solves this. A platform team builds tools that hide the hard parts, and other teams use them to ship their work. Their customers are the engineers in the same company.

The mindset is different from a help desk. A help desk waits for tickets and does each request by hand. A platform team builds a **product**, such as a form or a template, that people use on their own.

The benefit multiplies. If one tool saves 2 hours a week for 100 engineers, that's 200 hours saved every week.

It matters even more for ML teams. Data scientists are specialists, and every hour they spend on pipelines is an hour not spent on better models.

---

## 2. DevOps vs Platform Engineering

> **In short:** DevOps says "each team runs what it builds". Platform engineering gives those teams good tools, so they can actually do it.

The two belong together. Platform engineering doesn't replace DevOps; it makes DevOps work in a large company.

**DevOps** is a way of working: the people who build the software also run it. There's no handoff between "developers write it" and "operations runs it".

It brought faster releases and better teamwork. But it also expected every developer to be good at cloud, Kubernetes, monitoring, and security, and that list keeps growing.

In a large company, this becomes too much. Every team does things a little differently, and a lot of work is done many times over.

**Platform engineering** answers this: a dedicated team solves the shared problems once and offers the solution to everyone.

Here's the comparison:

| | DevOps | Platform Engineering |
|---|---|---|
| **What it is** | A culture and set of practices | A dedicated team building a product |
| **Customer** | End users of the software | Internal developers |
| **Owns** | Their own service, end to end | The shared tools every team uses |
| **Success measured by** | DORA metrics | Adoption, developer satisfaction, time to production |
| **Typical problem at scale** | Every team reinvents the same infrastructure | Building a platform nobody wants to use |

In practice, you need both. The platform team builds the tools. The product teams use them to own their services from start to finish.

Platform engineers therefore need more than infrastructure skills. They also need to think like product people: who uses this, and what makes their day easier?

---

## 3. Internal Developer Platform (IDP) Concepts

> **In short:** the IDP is the product the platform team builds: a simple front end that hides the complicated machinery behind it.

"Platform engineering" is the work. The **Internal Developer Platform (IDP)** is what that work produces.

It sits between developers and the infrastructure. You ask for something through a form, a command, or an API, and the platform creates the namespace, the pipeline, the monitoring, and the permissions for you.

Five things make it a real platform and not just a pile of tools:

**Self-service** — you can get what you need without opening a ticket and waiting.

**Opinionated** — it offers a few good choices instead of endless options. That's on purpose: if everyone chooses differently, nothing fits together.

**Abstracted** — you say what you want in your own terms. An ML engineer says which model, how much memory, and which environment. They don't need to know about Services, Ingress, or autoscalers.

**Composable** — it's made of building blocks. A new service template combines a pipeline block, a deployment block, and a monitoring block.

**Governed** — the company's rules are built in. Everything you create through the platform follows them automatically.

The usual parts:

- **Developer portal** (often Backstage): the website where you find services, templates, and docs.
- **Service templates:** create a complete, working service from a short form.
- **CI/CD templates:** standard pipelines to build, test, and deploy.
- **Infrastructure automation:** creates cloud resources and monitoring on request.
- **A platform API:** lets the portal, the command line, and scripts all use the same features.
- **A software catalog:** the list of all services, who owns them, and what they depend on.

---

## 4. Golden Path Strategy

> **In short:** a golden path is the recommended, ready-made way to do a common task. It's the easiest route, and it's also the right one.

Think of a national park. You may walk anywhere, but the marked trails are safe, looked after, and lead to the best views. Most visitors follow them and have a great day. Experts sometimes leave the trail for a good reason.

In a platform, the **golden path** is the marked trail for a common job, such as creating a service, deploying a model, or storing a secret. You can do it another way, but this way is fast, safe, and supported.

The platform team looks for the tasks people do most often, finds the best way to do each one, and turns it into something anyone can follow.

**What makes a golden path good:**

- **Fast.** If doing it yourself is quicker, nobody will use the path.
- **Easy.** An ML engineer should be able to deploy a model without knowing Kubernetes.
- **Complete.** You should end up with a working service that has a pipeline, monitoring, logging, and security, not 80% of one.
- **Maintained.** Tools and rules change, so the path must be updated too. Teams that use it then get the improvements with little effort.
- **Optional.** Teams with unusual needs may leave the path. They should know that they'll get less help when they do.

An ML platform might offer four golden paths: start a new ML project, train a model, deploy a model, and build a data pipeline.

---

## 5. Self-Service Infrastructure

> **In short:** fill in a form and get what you need in minutes, instead of opening a ticket and waiting for days.

The old way: you need a database, so you write a ticket. Someone reads it, asks questions, approves it, and creates the database a week later. The self-service way: you fill in a form and it's ready in minutes, already set up according to company rules.

Waiting is expensive. You're blocked, you start something else, and later you have to find your way back in. Multiply that by hundreds of engineers.

**What makes it possible:** Infrastructure as Code (so creating things can be automated), cloud APIs (so they can be created at any time), and a friendly front end on top.

It isn't a free-for-all. The platform team decides what's on the menu: which databases, which sizes, which regions. Security and cost rules are already built in.

**You shouldn't need to write Terraform.** You use the form or a command. The platform team looks after the Terraform behind it.

**This helps ML teams a lot,** because their needs keep changing: a notebook with a GPU for exploring, a cluster for training, an endpoint for serving. With self-service, you take what you need and give it back when you're done.

**Keep an eye on cost.** Set limits per team, shut down unused development environments automatically, show teams what they spend, and ask for approval for very large requests.

---

## 6. Developer Experience (DevEx) Principles

> **In short:** developer experience (DevEx) is how easy or annoying it is to get your work done. The platform team's job is to make it easy.

Good DevEx means you spend your day on real work. Bad DevEx means you spend it fighting tools and waiting.

These principles help:

**Make common tasks fast** — deploying, checking logs, and looking at a deployment's status happen many times a day. Saving two minutes on each adds up. Rare tasks can be slower.

**Make the right way the easy way** — people take the easiest route. If the safe way to store a secret is also the quickest, everyone will do it.

**Give fast feedback** — nobody should wait 45 minutes to learn about a typo. At every step, ask: how soon does the engineer know whether it worked?

**Write helpful error messages** — "Error: validation failed" helps nobody. "Error: cpu request is 0 but must be greater than 0. See docs.company.com/platform/resources" tells you exactly what to do.

**Start simple, allow more** — the defaults should be enough for a beginner's first deployment. Advanced settings should exist, but stay out of the way until you need them.

**Treat documentation as part of the product** — if people keep asking the same question, the docs need work.

**Measure it** — ask engineers how satisfied they are, and track how long a new hire needs for a first deployment, how many tickets come in, and how long people wait.

---

## 7. Backstage Architecture Overview

> **In short:** Backstage is a website for your engineers. It lists every service, who owns it, and how it's doing, and it has forms for creating new ones.

Backstage is an open-source tool that Spotify created and gave to the CNCF in 2020. It's the most popular way to build a developer portal.

**The core concept: the software catalog**

The heart of Backstage is the **catalog**: a list of everything your company runs, such as services, APIs, data pipelines, and models. Each team keeps a small YAML file next to its code that says what the thing is, who owns it, and what it depends on.

```yaml
# catalog-info.yaml stored in service's repository
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: fraud-detection-model
  description: Real-time fraud detection model serving API
  tags:
    - ml
    - production
    - fraud-detection
  annotations:
    github.com/project-slug: myorg/fraud-detection-model
    prometheus.io/alert: fraud_detection
    grafana/dashboard-selector: model-server
    backstage.io/techdocs-ref: dir:.
    argocd/app-name: fraud-detection-production
  links:
    - url: https://grafana.company.com/d/fraud-model
      title: Monitoring Dashboard
    - url: https://mlflow.company.com/models/fraud-detection
      title: MLflow Registry
spec:
  type: ml-model
  lifecycle: production
  owner: group:ml-platform
  system: fraud-detection
  dependsOn:
    - component:feature-store
    - component:transaction-api
  providesApis:
    - fraud-detection-api
```

Backstage finds these files in your repositories and turns them into one searchable list.

**The main parts:**

- **Frontend:** the website you see, written in React.
- **Backend:** a Node.js server that stores the catalog, scans your repositories, and handles login.
- **Plugins:** almost everything else. There are plugins for GitHub, Argo CD, Kubernetes, Grafana, costs, and incidents, and you can write your own.
- **Software Templates** (the Scaffolder): forms that create new services. You fill in the form, and Backstage creates the repository, the pipeline, and the catalog entry.
- **TechDocs:** turns the Markdown files in your repositories into documentation pages.

**Why people like it** — normally you jump between GitHub for code, Argo CD for deployments, Grafana for metrics, and MLflow for models. Backstage brings the important parts together on one page per service.

---

## 8. Service Templates & Scaffolding

> **In short:** fill in one form, and a few minutes later you have a working service with a repository, a pipeline, monitoring, and docs.

This is often the most useful thing a platform offers.

Setting up a new ML service by hand can take 1–2 days: the repository, the pipeline, the Kubernetes files, monitoring, logging, the catalog entry. With a template, it takes a few minutes, and nothing is forgotten.

**Anatomy of a Backstage Software Template:**

A template is a YAML file with three parts: **parameters** (the form), **steps** (what to do), and **output** (the links you see at the end).

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: ml-model-serving-template
  title: ML Model Serving Service
  description: Create a new ML model serving service with complete infrastructure
  tags:
    - ml
    - model-serving
    - recommended
spec:
  owner: group:ml-platform
  type: service
  
  parameters:
    - title: Service Information
      required: [name, description, owner]
      properties:
        name:
          title: Service Name
          type: string
          description: Unique name for this model serving service
          pattern: '^[a-z][a-z0-9-]*[a-z0-9]$'
          ui:autofocus: true
        description:
          title: Description
          type: string
          description: Brief description of what this model serves
        owner:
          title: Owner Team
          type: string
          description: Team responsible for this service
          ui:field: OwnerPicker
          ui:options:
            allowedKinds: [Group]
    
    - title: Model Configuration
      properties:
        modelType:
          title: Model Type
          type: string
          enum: [classification, regression, embedding, llm]
          enumNames: [Classification, Regression, Embedding, Large Language Model]
        gpuRequired:
          title: GPU Required
          type: boolean
          default: false
        framework:
          title: ML Framework
          type: string
          enum: [pytorch, tensorflow, sklearn, onnx]
    
    - title: Infrastructure Configuration
      properties:
        environment:
          title: Initial Environment
          type: string
          enum: [development, staging, production]
          default: development
        replicaCount:
          title: Initial Replica Count
          type: integer
          minimum: 1
          maximum: 20
          default: 2
        memoryRequest:
          title: Memory Request
          type: string
          enum: [2Gi, 4Gi, 8Gi, 16Gi]
          default: 4Gi
  
  steps:
    - id: fetch-template
      name: Fetch Service Template
      action: fetch:template
      input:
        url: ./skeleton            # Template files directory
        values:
          name: ${{ parameters.name }}
          owner: ${{ parameters.owner }}
          modelType: ${{ parameters.modelType }}
          gpuRequired: ${{ parameters.gpuRequired }}
          framework: ${{ parameters.framework }}
    
    - id: publish-github
      name: Create GitHub Repository
      action: publish:github
      input:
        description: ${{ parameters.description }}
        repoUrl: github.com?owner=myorg&repo=${{ parameters.name }}
        defaultBranch: main
        requireCodeOwnerReviews: true
        repoVisibility: private
        topics: ['ml', 'model-serving', '${{ parameters.modelType }}']
    
    # Note: actions like `argocd:create-resources` and `http:backstage:request`
    # come from community plugins (e.g. Roadie's). Install them first; names
    # and inputs can differ between plugin versions.
    - id: create-argocd-app
      name: Register in ArgoCD
      action: argocd:create-resources
      input:
        appName: ${{ parameters.name }}-${{ parameters.environment }}
        argoInstance: production
        projectName: ml-platform
        repoUrl: ${{ steps.publish-github.output.remoteUrl }}
        path: gitops/${{ parameters.environment }}
        namespace: ml-${{ parameters.environment }}
    
    - id: trigger-ci
      name: Trigger Initial CI Pipeline
      action: github:actions:dispatch
      input:
        repoUrl: github.com?owner=myorg&repo=${{ parameters.name }}
        workflowId: ci.yml
        branchOrTagName: main
    
    - id: register-catalog
      name: Register in Service Catalog
      action: catalog:register
      input:
        repoContentsUrl: ${{ steps.publish-github.output.repoContentsUrl }}
        catalogInfoPath: /catalog-info.yaml
    
    - id: create-mlflow-experiment
      name: Create MLflow Experiment
      action: http:backstage:request
      input:
        method: POST
        path: /api/mlflow/experiments
        body:
          name: ${{ parameters.name }}
          artifact_location: s3://mlflow-artifacts/${{ parameters.name }}
  
  output:
    links:
      - title: View Repository
        url: ${{ steps.publish-github.output.remoteUrl }}
      - title: View in ArgoCD
        url: https://argocd.company.com/applications/${{ parameters.name }}-${{ parameters.environment }}
      - title: Service Dashboard
        url: https://backstage.company.com/catalog/default/component/${{ parameters.name }}
      - title: MLflow Experiment
        url: https://mlflow.company.com/experiments/${{ parameters.name }}
```

**The template skeleton** is the directory of file templates rendered with the engineer's input values:

```
skeleton/
├── .github/
│   └── workflows/
│       └── ci.yml
├── src/
│   ├── server.py
│   ├── predictor.py
│   └── config.py
├── gitops/
│   ├── development/
│   │   └── values.yaml
│   ├── staging/
│   │   └── values.yaml
│   └── production/
│       └── values.yaml
├── Dockerfile
├── requirements.txt
├── catalog-info.yaml
└── README.md
```

Each file uses template variables like `${{ values.name }}`, `${{ values.gpuRequired }}` that are substituted with the engineer's form input during rendering. (Backstage uses the **Nunjucks** templating language, which looks very similar to Jinja2. The files keep their normal names; you don't need a special extension.)

For example, the skeleton's `catalog-info.yaml` might contain:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: ${{ values.name }}
spec:
  type: ml-model
  owner: ${{ values.owner }}
  lifecycle: experimental
```

After rendering with `name = fraud-detection-v2`, the new repository gets a real file with `name: fraud-detection-v2`.

The result: you fill in a three-page form, click Create, and a few minutes later you have a repository with a working model server, a pipeline, deployment settings, a catalog entry, and an MLflow experiment, all named and set up correctly.

---

## 9. CI/CD Template Automation

> **In short:** write the pipeline once, let every team use it, and improve it in one place.

If every team writes its own pipeline, you end up with hundreds of slightly different files, and each one needs fixing and updating.

Instead, the platform team writes one standard pipeline with testing, security scans, and deployment built in. Teams simply use it. When the platform team improves it, everyone benefits.

**Reusable GitHub Actions workflows** are the most common implementation for GitHub-based organizations. The platform team maintains a `.github` repository with reusable workflow definitions:

```yaml
# .github/workflows/ml-service-ci.yml in the platform .github repo
name: ML Service CI/CD
on:
  workflow_call:
    inputs:
      service-name:
        required: true
        type: string
      image-registry:
        required: true
        type: string
      deploy-environment:
        required: false
        type: string
        default: staging
    secrets:
      ecr-push-role:
        required: true
      gitops-token:
        required: true

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    - name: Set up Python
      uses: actions/setup-python@v5
      with:
        python-version: "3.11"
        cache: pip
    
    - name: Install dependencies
      run: pip install -r requirements.txt -r requirements-dev.txt
    
    - name: Run tests with coverage
      run: |
        pytest tests/ \
          --junitxml=test-results.xml \
          --cov=src \
          --cov-report=xml \
          --cov-fail-under=80
    
    - name: Upload test results
      uses: actions/upload-artifact@v4
      with:
        name: test-results
        path: test-results.xml
  
  security-scan:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - name: Run bandit security scan
      run: pip install bandit && bandit -r src/ -f json -o bandit-results.json
    - name: Run dependency vulnerability scan
      run: pip install pip-audit && pip-audit -r requirements.txt
  
  build-push:
    needs: [test, security-scan]
    if: github.event_name == 'push'   # pull requests only run the tests and scans
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read
    outputs:
      image-digest: ${{ steps.build.outputs.digest }}
    steps:
    - uses: actions/checkout@v4
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v4
      with:
        role-to-assume: ${{ secrets.ecr-push-role }}
        aws-region: us-east-1
    
    - name: Build, scan, push
      id: build
      uses: myorg/.github/.github/actions/build-scan-push@v2
      with:
        image: ${{ inputs.image-registry }}/${{ inputs.service-name }}
        tag: ${{ github.sha }}
    
    - name: Install cosign
      uses: sigstore/cosign-installer@v3

    - name: Sign image (keyless, using the job's OIDC identity)
      run: |
        cosign sign --yes \
          ${{ inputs.image-registry }}/${{ inputs.service-name }}@${{ steps.build.outputs.digest }}
  
  update-gitops:
    needs: build-push
    runs-on: ubuntu-latest
    steps:
    - name: Update GitOps repository
      uses: myorg/.github/.github/actions/update-gitops@v2
      with:
        service: ${{ inputs.service-name }}
        environment: ${{ inputs.deploy-environment }}
        image-tag: ${{ github.sha }}
        token: ${{ secrets.gitops-token }}
```

Service teams use this template in their own repository with a minimal workflow file:

```yaml
# .github/workflows/ci.yml in the service repository
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]


permissions:            # a reusable workflow can't have more rights than its caller gives it
  contents: read
  id-token: write       # needed for OIDC login to AWS and for signing
jobs:
  pipeline:
    uses: myorg/.github/.github/workflows/ml-service-ci.yml@main
    with:
      service-name: fraud-detection-model
      image-registry: 123456789.dkr.ecr.us-east-1.amazonaws.com
      deploy-environment: staging
    secrets:
      ecr-push-role: ${{ secrets.ECR_PUSH_ROLE }}
      gitops-token: ${{ secrets.GITOPS_TOKEN }}
```

The service team's pipeline file is about 20 lines. The platform team's reusable workflow is comprehensive and maintained centrally. When the platform team adds a new mandatory security scan, they update the reusable workflow and every service automatically gets the new scan on their next run.

**Template versioning** — reusable workflows should be versioned (using Git tags) so service teams can pin to a specific version:

```yaml
uses: myorg/.github/.github/workflows/ml-service-ci.yml@v3
```

Pointing at `@main` gives you every improvement immediately, but also every mistake. Pointing at `@v3` is safer: the platform team can release a very different v4, and your service keeps working until you're ready to move.

**Checking that teams use it** — a small check can scan the repositories and list those with a home-made pipeline. That way, nobody skips the security scans by accident.

---

## 10. Infrastructure Template Automation

> **In short:** the same idea for cloud resources: ready-made Terraform modules with the company's rules already inside.

Teams shouldn't have to write Terraform from zero to get a database or a queue.

The platform team keeps a set of Terraform modules with good defaults: encryption on, cost tags added, backups configured, budget alerts created. If you use the module, you get all of it, even the parts you didn't know about.

**A platform Terraform module for ML infrastructure:**

```hcl
# modules/ml-training-environment/main.tf

variable "environment" {
  type        = string
  description = "Environment name (development, staging, production)"
  
  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be development, staging, or production."
  }
}

variable "team_name" {
  type        = string
  description = "Team name for resource ownership and cost allocation"
}

variable "team_email" {
  type        = string
  description = "Where budget alerts are sent"
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type"
  default     = "g4dn.xlarge"
  
  validation {
    condition     = can(regex("^[gp][0-9]+", var.instance_type))
    error_message = "Instance type must be a GPU instance (g or p family)."
  }
}

# The module creates all required resources with correct configuration
resource "aws_eks_node_group" "training" {
  cluster_name    = data.aws_eks_cluster.main.name
  node_group_name = "${var.team_name}-${var.environment}-training"
  # (node_role_arn, subnet_ids and the data sources/locals are omitted for brevity)
  
  # Mandatory tagging for cost allocation - not optional
  tags = merge(local.mandatory_tags, {
    Environment = var.environment
    Team        = var.team_name
    Purpose     = "ml-training"
    ManagedBy   = "platform-terraform"
  })
  
  # Platform-chosen default: enough disk for large datasets and model files
  disk_size = 200
  
  scaling_config {
    min_size     = 0   # Can scale to zero when not training
    max_size     = 20
    desired_size = 0
  }
  
  instance_types = [var.instance_type]
  
  # The cluster autoscaler changes desired_size at runtime;
  # tell Terraform not to "fix" that back to 0 on every apply
  lifecycle {
    ignore_changes = [scaling_config[0].desired_size]
  }
}

# Platform-enforced: always create a budget alert
resource "aws_budgets_budget" "training_budget" {
  name         = "${var.team_name}-training-budget"
  budget_type  = "COST"
  limit_amount = local.budget_by_environment[var.environment]
  limit_unit   = "USD"
  time_unit    = "MONTHLY"
  
  # Count only this team's costs (matches the Team tag above)
  cost_filter {
    name   = "TagKeyValue"
    values = [format("user:Team$%s", var.team_name)]
  }
  
  notification {
    comparison_operator       = "GREATER_THAN"
    threshold                 = 80
    threshold_type            = "PERCENTAGE"
    notification_type         = "ACTUAL"
    subscriber_email_addresses = [var.team_email]
  }
}

# Platform-enforced: CloudWatch log group with retention
resource "aws_cloudwatch_log_group" "training_logs" {
  name              = "/ml-training/${var.team_name}/${var.environment}"
  retention_in_days = local.retention_by_environment[var.environment]
  kms_key_id        = data.aws_kms_key.platform.arn
  tags              = local.mandatory_tags
}
```

Teams use this module in a simple configuration:

```hcl
# In team's infrastructure repository
module "training_environment" {
  source = "git::https://github.com/myorg/platform-terraform//modules/ml-training-environment?ref=v2.1.0"
  
  environment   = "production"
  team_name     = "fraud-detection"
  team_email    = "fraud-ml@company.com"
  instance_type = "g5.2xlarge"
}
```

The team fills in four values. The module takes care of tags, budget alerts, logs, permissions, and encryption.

**Through the portal** — even this can become a form in Backstage: what do you need, which environment, what size, which team? The platform runs Terraform in the background.

**Cleaning up** — creating things easily also means forgetting them easily. Give people a delete button, and remove unused development environments automatically.

---

## 11. Kubernetes Resource Templates

> **In short:** a shared Helm chart has the good settings built in. Teams fill in only what's different about their service.

Writing a Deployment, Service, autoscaler, and monitoring config from scratch is a lot of YAML, and every team would do it slightly differently. A template gets it right once.

The template can also insist on important things: memory and CPU must be set, health checks must exist, the container must not run as root, and there must be an owner label.

**Helm chart as Kubernetes template** — for ML model serving, the platform provides an opinionated Helm chart:

```yaml
# Chart defaults - all represent platform best practices
# templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "ml-serving.fullname" . }}
  labels:
    {{- include "ml-serving.labels" . | nindent 4 }}
    # Mandatory labels for cost allocation and ownership
    platform.company.com/team: {{ required "team is required" .Values.team }}
    platform.company.com/cost-center: {{ required "costCenter is required" .Values.costCenter }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      {{- include "ml-serving.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "ml-serving.selectorLabels" . | nindent 8 }}   # must match the selector
    spec:
      # Platform-enforced: non-root execution
      securityContext:
        runAsNonRoot: true
        runAsUser: 1001
        fsGroup: 1001
        seccompProfile:
          type: RuntimeDefault
      
      containers:
      - name: {{ .Chart.Name }}
        image: "{{ .Values.image.repository }}:{{ required "image.tag is required" .Values.image.tag }}"
        ports:
        - name: http
          containerPort: {{ .Values.containerPort | default 8080 }}
        
        # Platform-enforced: resource requests are required
        resources:
          requests:
            memory: {{ required "resources.requests.memory is required" .Values.resources.requests.memory }}
            cpu: {{ required "resources.requests.cpu is required" .Values.resources.requests.cpu }}
          limits:
            # Memory limit defaults to the request (e.g. "4Gi") so the pod can't
            # grow without bound. Values are strings like "4Gi", so we can't do math on them here.
            memory: {{ .Values.resources.limits.memory | default .Values.resources.requests.memory }}
        
        # Platform-enforced: probes required for all services
        livenessProbe:
          httpGet:
            path: /health
            port: http
          initialDelaySeconds: {{ .Values.probes.liveness.initialDelaySeconds | default 30 }}
          periodSeconds: 30
          failureThreshold: 3
        
        readinessProbe:
          httpGet:
            path: /ready
            port: http
          periodSeconds: 10
          failureThreshold: 3
        
        startupProbe:
          httpGet:
            path: /health
            port: http
          failureThreshold: {{ .Values.probes.startup.failureThreshold | default 60 }}
          periodSeconds: 10
        
        # Platform-enforced: read-only root filesystem
        securityContext:
          readOnlyRootFilesystem: true
          allowPrivilegeEscalation: false
          capabilities:
            drop: [ALL]
```

The `required` function is the platform's friendly guard: if a team forgets to set `team` or `image.tag`, `helm template` fails immediately with a clear message like `Error: team is required`, instead of deploying something broken. (These probes, resource requests, and security settings build on Week 1's Kubernetes and Docker security pages.)

**Kustomize component library** — the platform can provide a library of Kustomize components that teams compose:

```yaml
# base/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

components:
- github.com/myorg/platform-components//components/standard-monitoring?ref=v1.0
- github.com/myorg/platform-components//components/network-policy-default?ref=v1.0

resources:
- deployment.yaml
- service.yaml
```

The `standard-monitoring` component adds metrics collection and basic alerts. The `network-policy-default` component limits which other services may talk to yours.

**Template validation with OPA** — after rendering templates, platform policies validate the output before deployment:

```rego
# policy: all-deployments-must-have-resource-limits.rego
package kubernetes.admission

# Rego v1 syntax (OPA 1.0+): rules use `contains` and `if`
deny contains msg if {
    input.request.kind.kind == "Deployment"
    some container in input.request.object.spec.template.spec.containers
    not container.resources.limits
    msg := sprintf("Container %v in Deployment %v must have resource limits defined",
        [container.name, input.request.object.metadata.name])
}

deny contains msg if {
    input.request.kind.kind == "Deployment"
    not input.request.object.metadata.labels["platform.company.com/team"]
    msg := "Deployment must have platform.company.com/team label"
}
```

How to read this: each `deny` rule is a list of conditions. If **all** the conditions inside `{ }` are true, the message is added to the `deny` set. If the set is non-empty, the request is rejected.

When this runs in an admission controller (OPA itself, or OPA Gatekeeper with the slightly different format in the next section), no Deployment gets into the cluster without limits and an owner label. It doesn't matter whether it came from Helm, `kubectl`, or Argo CD.

> **Older syntax you'll see online:** before OPA 1.0 (released December 2024), rules were written as `deny[msg] { ... }` without `if`. That form is now rejected by default, so prefer the `contains ... if` style shown here.

---

## 12. Policy as Code Concepts

> **In short:** write the company's rules as code, and let a program check them every time, instead of a person checking them once a quarter.

Rules such as "no container runs as root" or "every bucket is encrypted" often live in a document nobody reads. **Policy as code** turns them into small programs that are kept in Git, tested, and applied automatically. (OPA appears again in Week 5's Security & Governance page as a security tool.)

The big change is **when** you find a problem. The old way: build something, and hear about it in an audit three months later. The new way: get told right away, before it's live.

**Where rules can be checked,** from earliest to latest:

- **In the editor:** a warning appears while you type.
- **Before a commit:** a hook runs OPA or Conftest on the files you changed.
- **In CI:** the pipeline checks the final manifests, for example `helm template . | conftest test -`, and fails if a rule is broken.
- **At the cluster's door:** an admission controller such as OPA Gatekeeper checks every request and rejects what breaks the rules. (**Kyverno** is a popular alternative that lets you write rules in YAML.)
- **After deployment:** a regular scan looks for things that slipped through or changed later.

| Layer | When it runs | Feedback speed | Can it be bypassed? |
|---|---|---|---|
| IDE plugin | While typing | Instant | Yes (just a hint) |
| Pre-commit hook | On `git commit` | Seconds | Yes (`--no-verify`) |
| CI gate | On every PR | Minutes | Only by admins |
| Admission controller | When applied to the cluster | At deploy time | No — the last line of defense |
| Continuous scanning | On a schedule | Hours | N/A (detects, doesn't block) |

**Writing policies with OPA/Rego:**

```rego
# Policy: ML model serving deployments must have GPU limits if they request GPUs
package platform.ml

# Rego v1: `in`, `contains`, `if` and `every` are built in (no imports needed)

# List of GPU resource types
gpu_resources := {
    "nvidia.com/gpu",
    "amd.com/gpu",
}

# `violation` with a {"msg": ...} object is the format OPA Gatekeeper expects
violation contains {"msg": msg} if {
    input.review.kind.kind == "Deployment"
    some container in input.review.object.spec.template.spec.containers
    
    # Container requests a GPU
    some resource_key in object.keys(container.resources.requests)
    resource_key in gpu_resources
    
    # But doesn't set a limit for it
    not container.resources.limits[resource_key]
    
    msg := sprintf(
        "Container '%v' requests GPU resource '%v' but must also set a limit",
        [container.name, resource_key]
    )
}

# Policy: Production deployments must have at least 2 replicas
violation contains {"msg": msg} if {
    input.review.kind.kind == "Deployment"
    input.review.object.metadata.namespace == "ml-production"
    replicas := input.review.object.spec.replicas
    replicas < 2
    msg := sprintf(
        "Production deployment '%v' must have at least 2 replicas, has %v",
        [input.review.object.metadata.name, replicas]
    )
}
```

**Policy testing** — policies should have unit tests:

```rego
# policy_test.rego
package platform.ml

test_gpu_request_without_limit_denied if {
    count(violation) > 0 with input as {
        "review": {
            "kind": {"kind": "Deployment"},
            "object": {
                "metadata": {"namespace": "ml-production"},
                "spec": {
                    "replicas": 3,
                    "template": {"spec": {"containers": [{
                        "name": "model-server",
                        "resources": {
                            "requests": {"nvidia.com/gpu": "1"},
                            "limits": {}  # Missing GPU limit
                        }
                    }]}}
                }
            }
        }
    }
}

test_valid_gpu_deployment_allowed if {
    count(violation) == 0 with input as {
        "review": {
            "kind": {"kind": "Deployment"},
            "object": {
                "metadata": {"namespace": "ml-production"},
                "spec": {
                    "replicas": 3,
                    "template": {"spec": {"containers": [{
                        "name": "model-server",
                        "resources": {
                            "requests": {"nvidia.com/gpu": "1"},
                            "limits": {"nvidia.com/gpu": "1"}  # Limit set
                        }
                    }]}}
                }
            }
        }
    }
}
```

Run them with `opa test . -v`, much like running `pytest` in Week 2. The tests also show other people exactly what each rule allows and forbids.

---

## 13. Standardization & Governance

> **In short:** do things the same way everywhere, and let the platform enforce the rules quietly, so nobody has to fill in forms.

**Standardization** means every service is built the same way: the same chart, the same pipeline, the same labels. If you know one service, you can find your way around all of them.

It pays off when something must change everywhere. A new security fix means one change in one template, not a hundred changes in a hundred places.

**Governance** means making sure the rules are followed: security, cost, legal, quality. Bad governance is a pile of approval forms. Good governance is almost invisible, because the platform takes care of it.

So automate it. Instead of a security form for every deployment, scan in CI and check at the cluster. Instead of approving every purchase, set budgets, alerts, and automatic cleanup.

**A useful test** — if engineers keep looking for ways around the rules, the rules aren't working. If they hardly notice them, they are.

**Allow exceptions** — some teams really do need something different. Give them a quick process: ask, get a review, write it down, and set an end date. If an exception takes 3 weeks, people will go around you. If it takes 2 days, they'll ask.

**Know what's running** — keep the catalog complete and record which libraries each service uses (a **Software Bill of Materials**, or SBOM). When a library turns out to be unsafe, you'll know within minutes which services are affected.

---

## 14. Platform API Design Concepts

> **In short:** everything the platform can do should also be possible through one API. The website and the command line are just two ways of using it.

**Why bother?** Without it, every tool has its own login and its own way of doing things: GitHub, Terraform, `kubectl`. One platform API gives people a single, consistent way in.

**Build the API first, then the website.** The website should use the same API as everyone else. Then anything you can click can also be automated.

**What makes a good platform API:**

**Think in things, not actions** — a service, a database, a pipeline run. Then the usual REST pattern works for all of them: `GET /services/{id}`, `POST /services`, and so on.

**Don't make people wait on the line** — creating infrastructure takes minutes. So the API answers immediately with an operation ID, and you use that ID to check on progress:

```
POST /v1/services
{ "name": "fraud-detection", "template": "ml-serving", "team": "ml-platform" }

→ 202 Accepted
{
  "operationId": "op-a8f3b291",
  "status": "in_progress",
  "estimatedDuration": "5m",
  "statusUrl": "/v1/operations/op-a8f3b291"
}

GET /v1/operations/op-a8f3b291
→ 200 OK
{
  "status": "completed",
  "result": {
    "serviceId": "svc-9c7d2e11",
    "repositoryUrl": "https://github.com/myorg/fraud-detection",
    "dashboardUrl": "https://backstage.company.com/catalog/fraud-detection"
  }
}
```

**Use versions from day one** — scripts and tools depend on your API. When you make a breaking change, release it as a new version and keep the old one running for a while.

**Explain errors** — say what went wrong and what to do about it:

```json
{
  "error": {
    "code": "RESOURCE_QUOTA_EXCEEDED",
    "message": "GPU quota exceeded for team ml-platform in production",
    "details": {
      "requested": 8,
      "available": 4,
      "teamQuota": 16,
      "currentUsage": 12
    },
    "links": {
      "requestIncrease": "https://platform.company.com/quotas/request",
      "currentUsage": "https://platform.company.com/quotas/ml-platform"
    }
  }
}
```

**Control access** — people log in with the company account (SSO). A team can change its own services, look at others, and not touch the platform itself. Scripts get tokens with limited rights.

**Generate client libraries** — from an OpenAPI description, you can automatically create a Python, TypeScript, or Go library, so people don't have to write the requests themselves.

---

## 15. Scaling Engineering Teams with IDP

> **In short:** without a platform, every new team adds more chaos. With one, new teams simply plug in.

If you double the number of teams without a platform, you get far more than double the mess: more setups, more security holes, more to learn, more to coordinate. At some point, adding people makes everything slower.

**New people get started faster.** Without a platform, a first small deployment can take a week of asking for access and learning tools. With a golden path, it can happen on day one.

**A small team can support many.** If the platform team handles every request by hand, it can only help a few teams. With self-service, one platform team can support 20 teams or more.

**Less to keep in your head.** The book *Team Topologies* calls this **cognitive load**: a team can only understand so much. The less it has to know about infrastructure, the more room there is for its real work.

**Moving between teams is easy.** If the fraud team and the recommendations team deploy the same way, someone who switches is useful right away.

**Fewer incidents.** Many outages come from simple setup mistakes, such as missing memory limits or broken health checks. A good template prevents the same mistake in every service.

**It keeps getting better.** More users give more feedback, which makes a better platform, which attracts more users. This is called the **platform flywheel**.

---

## 16. Measuring Platform Success Metrics

> **In short:** measure whether engineers like the platform, whether they ship faster with it, and whether it works reliably.

A platform costs money and time, so you need to show that it's worth it, and to know what to improve next.
**Developer experience: do people like it?**

| Metric | What to look for |
|---|---|
| **Satisfaction score** | Ask every quarter: "How satisfied are you with our tools, from 1 to 10?" |
| **Time to first deployment** | How long until a new hire ships something. A day or two is great |
| **Time to get infrastructure** | Minutes for development, hours for production |
| **Tickets to the platform team** | Should go down. A sudden jump shows where self-service or docs are missing |

**Outcomes: do teams deliver better?** These are the DORA metrics from the GitOps page:

| Metric | What to look for |
|---|---|
| **Deployment frequency** | Goes up when deploying is easy |
| **Lead time for changes** | Commit to production, should go down |
| **Change failure rate** | Goes down when tests and scans are built in |
| **Time to restore service** | Goes down with one-click rollback and good dashboards |

**Platform health: does the platform itself work?**

| Metric | What to look for |
|---|---|
| **Availability** | If Backstage or Argo CD is down, everyone is blocked |
| **Template adoption** | If few services use the templates, the templates don't fit people's needs |
| **Policy compliance** | The share of services that follow the rules |
| **Self-service rate** | A mature platform handles over 90% of requests without a person |

**Showing the business value:**

Turn the saved time into money. If 200 engineers each save 3 hours a week, that's 600 hours a week, or about 15 full-time engineers. At $200k per engineer per year, that's worth around $3M a year. Use real numbers from your surveys, not guesses.

Prevented problems count too, though they're harder to measure. If your checks caught 15 security issues, and each would have cost 20 hours to clean up, that's 300 hours saved.

What to focus on depends on the platform's age. In the beginning: is anyone using it, and do they like it? Later: are teams really faster, and are there fewer incidents?

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Platform engineering** | A team that builds internal tools as a product for other engineers |
| **DevOps vs platform engineering** | DevOps is the culture; platform engineering makes it work at scale |
| **IDP** | Self-service, opinionated, abstracted, composable, governed |
| **Golden path** | The fast, supported, "paved road" way to do common tasks |
| **Self-service infrastructure** | Get what you need in minutes, within guardrails and quotas |
| **Developer experience** | Fast feedback, clear errors, good docs, simple defaults |
| **Backstage** | Developer portal: software catalog, templates, docs, plugins |
| **Service templates** | One form → repo, CI/CD, GitOps config, catalog entry |
| **CI/CD templates** | Reusable workflows maintained once, used by every team |
| **Infrastructure templates** | Platform Terraform modules with tagging, budgets, and encryption built in |
| **Kubernetes templates** | Helm charts that require probes, resources, and security settings |
| **Policy as code** | Rules in Rego (OPA) or Kyverno, enforced from IDE to cluster |
| **Governance** | Built into automation, with a fast exception process |
| **Platform API** | Async, versioned, resource-oriented, with helpful errors |
| **Scaling** | Lower cognitive load, faster onboarding, fewer misconfigurations |
| **Metrics** | Developer satisfaction, adoption, DORA, self-service rate, business value |

The key idea: **an IDP is a product whose customers are engineers.** It packages everything from Week 4 (Terraform, GitOps, Helm, policies) into golden paths, so teams get secure, consistent, production-ready services without becoming infrastructure experts.

That wraps up Week 4. You can now build infrastructure as code, deploy with GitOps, and wrap it all in a self-service platform. In **Week 5**, we'll bring Weeks 1–4 together into a complete **end-to-end AI platform architecture**, then go deeper into advanced deployment strategies (canary, blue-green, A/B testing), security and governance, and how to present all of this in your career.
