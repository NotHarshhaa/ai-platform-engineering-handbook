---
title: "Cloud Platforms for AI"
description: "Compare AWS, Azure, and Google Cloud for AI workloads, covering identity, networking, storage, compute choices, managed AI services, and costs."
weight: 5
toc: true
---

## The Big Picture First

In Week 3 you trained and deployed models. But on which machines? Most teams don't buy servers. They **rent** computers, storage, and ready-made AI services from a cloud provider: **AWS**, **Microsoft Azure**, or **Google Cloud**.

A helpful analogy is getting a meal:

| Cloud model | Like… | You manage | Example |
|---|---|---|---|
| **IaaS** (infrastructure) | Renting a kitchen | Nearly everything above the hardware | A GPU virtual machine |
| **PaaS / managed service** | A meal kit | Your app and data | Managed Kubernetes or PostgreSQL |
| **AI model API** | A restaurant | Just your request | Claude on Amazon Bedrock |

Moving down the table means less work and less control. Choosing the right row for each part is most of what cloud architecture is.

This page teaches the **ideas**, which are the same on every cloud, and gives you a translation table for the names. Learn one cloud well, and the others become easy.

> **How to practice, safely:** all three clouds offer free credits or free tiers. Before you create anything, set a **budget alert**. A forgotten GPU machine can cost more per day than a nice dinner. GPUs are rarely included in free tiers.

---

## 1. Regions & Zones

- A **region** is a location, such as Ireland or Virginia.
- An **availability zone** is one or more separate data centres inside a region.

| Decision | Why it matters |
|---|---|
| **Which region?** | Distance to users, legal rules on where data is kept, price, and **whether the GPU or model you need exists there** |
| **How many zones?** | Two or more, so one failure doesn't take you down |

For AI, check availability **first**. New GPUs and new models often arrive in a few regions only, and your account may start with a GPU **quota** of zero. Request an increase early: approval can take days.

---

## 2. The Same Ideas, Three Sets of Names

| Need | AWS | Azure | Google Cloud |
|---|---|---|---|
| Virtual machines | EC2 | Virtual Machines | Compute Engine |
| Kubernetes | EKS | AKS | GKE |
| Containers without servers | ECS on Fargate | Container Apps | Cloud Run |
| Functions | Lambda | Functions | Cloud Run functions |
| Object storage | S3 | Blob Storage | Cloud Storage |
| Managed PostgreSQL | RDS, Aurora | Azure Database for PostgreSQL | Cloud SQL, AlloyDB |
| Data warehouse | Redshift | Microsoft Fabric | BigQuery |
| Queue / events | SQS, EventBridge | Service Bus, Event Grid | Pub/Sub |
| Secrets | Secrets Manager | Key Vault | Secret Manager |
| Permissions | IAM | Entra ID and Azure RBAC | IAM |
| Container images | ECR | Container Registry | Artifact Registry |
| **ML platform** | SageMaker AI | Azure Machine Learning | Agent Platform (formerly Vertex AI) |
| **Foundation models** | Bedrock | Microsoft Foundry | Agent Platform (formerly Vertex AI) |

Cloud AI products are renamed often. In 2026, for example, Google folded **Vertex AI** into the **Gemini Enterprise Agent Platform**. You'll see the old names for years, in job adverts, older documentation, and code. Learn what a service **does**, and the name matters less.

---

## 3. Identity & Access

Permissions are the most important cloud topic, and the one behind many serious incidents.

Every permission answers: **who** may do **what** on **which resource**?

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadModelsOnly",
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::acme-models/fraud/*"
    }
  ]
}
```

This AWS policy lets a model server **read** the fraud models, and nothing else. It can't delete them, and it can't see other teams' files.

| ❌ Avoid | ✅ Prefer |
|---|---|
| `"Action": "*"`, `"Resource": "*"` | Exactly the actions and resources needed |
| Access keys in code or on laptops | Short-lived credentials from a role |
| One shared admin account | Personal logins with multi-factor authentication |
| Keys stored in Kubernetes Secrets | **Workload identity**: each Pod gets its own cloud role |

**Workload identity** is worth knowing by name, because every cloud has a version: EKS Pod Identity or IRSA on AWS, Workload Identity on Azure and Google Cloud. The Pod proves who it is and receives temporary credentials. There's no key to leak. It's the same idea as OIDC in your CI pipeline (Week 1).

---

## 4. Networking for AI Workloads

A **VPC** (called a VNet on Azure) is your own private network in the cloud:

```text
┌───────────────────────── VPC 10.0.0.0/16 ─────────────────────────┐
│  PUBLIC subnets            PRIVATE subnets                        │
│  load balancer  ─────────► Kubernetes nodes ──► database          │
│                            GPU nodes        ──► private endpoint ─┼──► storage, model APIs
└───────────────────────────────────────────────────────────────────┘
```

- Only the load balancer is reachable from the internet.
- A **private endpoint** lets your servers use cloud services, such as storage or a model API, **without crossing the public internet**. This matters for sensitive prompts. It can save money too, because sending terabytes of model files through a NAT gateway is surprisingly expensive.
- Keep compute and data in the **same region**. Data moving between regions, or out to the internet, is usually charged per gigabyte.

---

## 5. Storage

| Type | Like… | Use for |
|---|---|---|
| **Object storage** (S3, Blob, GCS) | An endless warehouse with labelled boxes | Datasets, model files, backups, logs |
| **Block storage** (EBS, Managed Disks) | A hard drive plugged into one machine | Databases |
| **Shared file storage** (EFS, Azure Files, Filestore) | A shared office drive | Files many Pods need together |
| **Parallel file systems** (managed Lustre) | A drive built for hundreds of readers | Large training jobs |

**Why training needs fast storage:** if storage can't deliver data quickly enough, an expensive GPU sits and waits. Low GPU use during training is often a **data loading** problem, not a GPU problem.

Good habits: block public access, turn on versioning for model files, and add **lifecycle rules** that move old data to cheaper storage or delete it.

---

## 6. Choosing Compute

| Option | Best for | Watch out for |
|---|---|---|
| **Functions** | Small event-driven jobs | Time limits; usually no GPU; slow for large models |
| **Serverless containers** | APIs with uneven traffic | Cold starts. Some offer GPUs, which is worth checking |
| **Managed Kubernetes** | Many services, full control | Needs a team that knows it |
| **Virtual machines** | Special needs, quick experiments | You do the patching |
| **Managed ML platform** | Training jobs and model endpoints | Costs more per hour; ties you to one cloud |

**Ways to pay:**

| Option | Saving | Best for |
|---|---|---|
| **On-demand** | None | Short or unpredictable work |
| **Commitment** (1–3 years) | Large | Work that's always running |
| **Spot** | Often the largest | Jobs that can be interrupted, such as training with checkpoints |

Spot capacity can be taken back with very little warning: about two minutes on AWS, and around 30 seconds on Azure and Google Cloud. Never run your only copy of a live service on it.

Clouds also make their **own AI chips**, such as AWS Trainium and Google TPUs. They can be cheaper, but need supported software, so test before you commit.

---

## 7. Managed AI Services vs Building Your Own

There are four ways to use AI in the cloud, from least to most work:

```text
Ready-made AI API   →   Foundation model API   →   Managed ML platform   →   Your own Kubernetes + GPUs
(read text in          (Bedrock, Foundry,         (SageMaker AI,            (vLLM, KServe, Ray)
 images, translate)     Agent Platform)            Azure ML)
      least work  ◄──────────────────────────────────────────────────►  most control
```

| Choose | When |
|---|---|
| **Ready-made API** | The task is common: reading receipts, speech to text, translation |
| **Foundation model API** | You're building an LLM app and want access to several models through your existing cloud contract, permissions, and private network |
| **Managed ML platform** | You train your own models and have a small platform team |
| **Your own platform** | Large, steady volume, special requirements, and people to run it |

### Calling a model through the cloud

Here's a model call using Amazon Bedrock's **Converse** API. Notice there's **no API key**: the code uses its cloud role.

```python
import os
import boto3

client = boto3.client("bedrock-runtime", region_name="eu-west-1")

response = client.converse(
    modelId=os.environ["BEDROCK_MODEL_ID"],      # copy the exact ID from the Bedrock console
    messages=[{"role": "user", "content": [{"text": "Summarize: the deploy failed at 14:02."}]}],
    inferenceConfig={"maxTokens": 200},
)

print(response["output"]["message"]["content"][0]["text"])
print(response["usage"])                          # tokens, for cost tracking
```

Why would a company do this instead of calling the model provider directly?

- One bill and one contract
- Existing permissions and audit logs
- Traffic that stays on a private network
- A choice of region for data rules

The trade-off is that new models and features sometimes arrive later, and the limits can differ.

---

## 8. A Reference Architecture

An LLM application for a medium-sized company, using neutral names:

```text
users ──► CDN + firewall ──► load balancer ──► app (Kubernetes or serverless containers)
                                                 │
            ┌────────────────────────────────────┼─────────────────────────┐
            ▼                                    ▼                         ▼
   PostgreSQL + pgvector                 AI gateway (Week 11)          object storage
   (private, with a standby)                     │                     (documents)
                                                 ▼                         │
                                  foundation model API              queue ──► ingestion workers
                                  (private endpoint)

Everywhere: workload identity · secrets manager · logs and traces · budgets and tags
```

No GPUs in sight, and that's on purpose. Start here, and add self-hosted models only when cost, privacy, or customization clearly requires it.

---

## 9. One Cloud or Several?

| Approach | Good reason | Hidden cost |
|---|---|---|
| **One cloud** | Simple, with deeper skills and better discounts | Depends on one company |
| **Several clouds** | Regulation, an acquisition, scarce GPUs, a special service | Double the skills, networking, and security work |
| **Hybrid** (cloud and your own data centre) | Data that can't move, or hardware you already own | Hardest to operate |

A sensible middle way is to stay on **one cloud** but keep your options open: containers, Kubernetes, PostgreSQL, Terraform, and an AI gateway in front of your models. Moving would still take work, but it would be possible.

---

## 10. A Safe Start Checklist

- [ ] Multi-factor authentication on every account, and the root or owner account locked away
- [ ] **Budget alerts** switched on
- [ ] Separate accounts, subscriptions, or projects for development and production
- [ ] Everything built with Terraform (next page), not by clicking
- [ ] Tags on everything: `team`, `environment`, `cost-center`
- [ ] Storage private and encrypted, with audit logs on
- [ ] Automatic shutdown for development machines, especially GPUs
- [ ] GPU quota requested **before** the project needs it

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Regions and zones** | Choose by users, rules, and GPU availability |
| **Service names** | Different labels for the same ideas |
| **IAM** | Who may do what, on which resource: keep it minimal |
| **Workload identity** | Temporary credentials instead of stored keys |
| **Private endpoints** | Reach cloud services without the public internet |
| **Object storage** | The home of datasets and models |
| **Spot** | Very cheap, for work that can be interrupted |
| **Foundation model APIs** | Models through your existing cloud contract and controls |

The key idea: **rent the things that don't make you special, and spend your energy on the things that do.**

Next, in **Infrastructure as Code (Terraform Advanced)**, we'll create all of this with code instead of clicking, so that it can be reviewed, repeated, and rebuilt.
