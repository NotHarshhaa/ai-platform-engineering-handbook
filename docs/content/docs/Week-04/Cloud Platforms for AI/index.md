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

### Choosing a region, worked through

A hospital in Mumbai wants an assistant that summarizes patient notes. Go through the questions in order:

1. **Law and contract first.** Must patient data stay in India? If yes, most regions are already out. This question can't be traded against price.
2. **Is the service there?** Is the model you want offered in that region? Open the provider's region table and check. Don't assume.
3. **Distance.** Mumbai to Virginia and back takes roughly 200 ms. For a chat answer that needs 3 seconds, nobody notices. For a screen that makes 20 small calls in a row, that's 4 seconds of waiting.
4. **Price.** The same GPU can cost noticeably more in one region than in another.

Watch out for **cross-region** options in model APIs. They get you more capacity by sending some requests to another region. That's convenient, and it can quietly break your answer to question 1.

### What does a zone failure look like?

A data centre loses power. If all your servers are in that zone, you're offline until it returns, possibly for hours. If half of them are in another zone, the load balancer notices within seconds and sends everyone there. But then the remaining half must handle **all** the traffic. So plan for spare room, or for fast automatic scaling.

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

### How a request is judged

When your code asks for a file, the cloud checks the rules in this order:

```text
1. Does any rule say DENY?      yes ──► refused, whatever else is written
2. Does any rule say ALLOW?     yes ──► permitted
3. Nothing matches              ───► refused
```

So the default is "no", and a "deny" always wins. Companies use this to set hard limits from above, such as "nobody may make storage public", which no single team can undo.

### Solving "Access Denied"

Your Pod gets `AccessDenied` when it loads a model. Resist the urge to add `"*"`. Check in this order:

1. **Who am I, really?** On AWS, run `aws sts get-caller-identity` inside the Pod. Surprisingly often it isn't the role you expected.
2. **Read the message.** It names the exact action and resource, such as `s3:ListBucket` on `acme-models`.
3. **Notice small differences.** Reading a file and **listing** a folder are two separate permissions. Files are `acme-models/*`, and the bucket itself is `acme-models`, without the star.
4. **Is the file encrypted** with a special key? Then you need permission for the key too.

Add exactly the missing action, and try again. It takes two minutes more than using a star, and it's the difference between one leaked model and a leaked company.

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

### The NAT bill, with numbers

Private servers that need to reach the internet go through a **NAT gateway**, and it charges for every gigabyte. Suppose 20 GPU nodes each download a 50 GB model, and you release 10 times a month:

```text
20 nodes × 50 GB × 10 releases = 10,000 GB
10,000 GB × about $0.045       = about $450 a month, just for passing through the gate
```

If the model is in object storage in the same region, a private endpoint lets that traffic skip the NAT gateway. On AWS, the gateway endpoint for S3 is free. That's one small piece of configuration for $450 a month. (Prices change and differ by region, so check yours.)

### Security groups in one minute

A **security group** is a firewall around one server or service. The useful trick is that a rule can name **another group** instead of an address: "the database accepts port 5432 from the *app* group". You can then add or replace ten app servers, and the rule still fits. If you wrote their addresses by hand, you'd have to change the rule every time.

And when a connection "times out" in the cloud, check the security group first. It drops unwanted traffic silently, exactly the silence you learned to recognize in Week 1.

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

### Is storage slowing down your GPU?

You can check with simple arithmetic. An image model trains on 3,000 images a second, and each image is 150 KB:

```text
3,000 × 150 KB = 450 MB per second, without a break
```

Can your storage deliver that? A basic cloud disk often gives 125 to 250 MB per second. So the GPU gets, at best, about half of what it needs, and waits the rest of the time. You pay the full price for half the work.

What to do, from cheap to expensive:

1. **Pack small files into bigger ones.** Opening 1 million tiny files is far slower than reading 1,000 large ones.
2. **Load in parallel**, with more workers that prepare the next batch while the GPU is busy.
3. **Copy the data to a fast local disk** on the GPU machine when the job starts.
4. **Use a parallel file system**, when many machines read the same huge dataset.

To find out whether this is your problem, run a few steps with made-up data that's already in memory. If training suddenly becomes much faster, storage was the brake.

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

### What does one GPU really cost?

Take a GPU machine at $4 an hour (an example price):

| How you run it | Hours a month | Cost |
|---|---|---|
| Left on all the time | 730 | $2,920 |
| Working hours only (8 h × 22 days) | 176 | $704 |
| Left on, with a 1-year commitment at 35% off | 730 | $1,898 |
| A 40-hour training job on spot, at 65% off | 40 | $56 |

Two lessons are hiding in there. First, **switching it off beats any discount**: $704 is far less than the "35% off" price. Second, a commitment only makes sense if the machine really runs most of the time. At 35% off, you need it more than 65% of the hours just to break even.

So before you sign anything, look at three months of real usage, and commit only to the part that's **always** there. Cover the peaks with on-demand or spot.

### Cold starts

Serverless sounds ideal: no visitors, no cost. But when the first visitor arrives after a quiet hour, a machine has to start, download your container, and load the model. For a small API that's a second or two. For a 15 GB model it can be minutes, and the visitor is gone. Keeping **one** copy always warm is the usual compromise.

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

### API or your own GPU? Do the sum

Suppose your assistant answers 10,000 questions a day, each using about 1,500 tokens in total. Say the API costs $0.50 per million tokens, and a GPU that can run a similar open model costs $4 an hour:

```python
tokens_per_day = 10_000 * 1_500
api_per_day = tokens_per_day / 1_000_000 * 0.50
gpu_per_day = 4 * 24
print(f"API ${api_per_day:.2f} a day, own GPU ${gpu_per_day} a day")
print(f"Break-even at {gpu_per_day / 0.50:.0f} million tokens a day")
# API $7.50 a day, own GPU $96 a day
# Break-even at 192 million tokens a day
```

You'd need nearly **13 times** more traffic before your own GPU breaks even, and that's before paying the people who run it, or a second GPU in case the first one fails. Put your own numbers in. The prices will differ, but the surprise is usually the same.

Cost isn't the only reason to self-host, of course. Data that may not leave your building, or a model you've trained yourself, can decide the question before any arithmetic.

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

### Follow one question through the picture

Asha types "What's our travel policy for Japan?" and presses Enter:

1. The **firewall** blocks obvious attacks, and the **load balancer** picks a healthy copy of the app.
2. The **app** checks who Asha is and which documents that account may see.
3. **PostgreSQL with pgvector** finds the five best passages, filtered by those permissions.
4. The **AI gateway** checks the team's budget, writes a log entry, and passes the prompt to the model through a **private endpoint**.
5. The answer streams back, with links to the original PDFs in **object storage**.

Meanwhile, on the other side of the picture, someone uploads a new policy. That puts a message into the **queue**, and a **worker** reads the file, cuts it into pieces, and stores them. Asha never waits for this. If 5,000 documents arrive at once, the queue gets longer, and the chat stays fast. That's the whole point of the queue.

Now ask the best question you can ask about any architecture diagram: **"What happens when this box fails?"** Workers down? New documents appear later, and nobody else notices. Model API down? The gateway tries another model. Database down? The standby takes over. If the answer for some box is "everything stops, and we'd find out from customers", you've found next week's work.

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
