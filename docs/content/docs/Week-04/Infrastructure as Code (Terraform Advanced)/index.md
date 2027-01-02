---
title: "Infrastructure as Code (Terraform Advanced)"
description: "Provision repeatable cloud infrastructure with Terraform state management, modular architecture, workspaces, and policy-driven deployments."
weight: 10
toc: true
---

## The Big Picture First

In Week 3 you learned how ML models are trained, packaged, deployed, and monitored. All of that needs **somewhere to run**: networks, Kubernetes clusters, GPU nodes, storage buckets, databases, and permissions. Week 4 is about creating and operating that foundation **automatically and safely**.

Week 4 has five pages, and they build on each other:

| Page | Question it answers | Main tools |
|---|---|---|
| **1. Cloud Platforms for AI** | **Where** does it all run, and which services do we choose? | AWS, Azure, Google Cloud |
| **2. Infrastructure as Code** (this page) | How do we **create the infrastructure** reliably? | Terraform |
| **3. Configuration Management** | How do we **set up the machines** the same way every time? | Ansible |
| **4. GitOps & Continuous Delivery** | How do we **deploy applications** onto it reliably? | Argo CD, Helm, Kustomize |
| **5. Internal Developer Platform** | How do we make all of this **self-service** for other teams? | Backstage, templates, policy as code |

A helpful analogy for Infrastructure as Code: think of the difference between **building a house from memory** and **building it from blueprints**. From memory, every house comes out slightly different, and nobody else can repeat your work. With blueprints, anyone can build the exact same house again, changes are reviewed on paper before any wall moves, and the blueprints themselves document what was built. Terraform files are your infrastructure's blueprints.

```text
You write .tf files ──► terraform plan (preview the changes) ──► review ──► terraform apply
   (desired state)                                                           │
                                                                             ▼
                                                     Real cloud resources + state file
```

> **A note on tools:** this page uses **Terraform**. In 2023 HashiCorp moved Terraform to a source-available license (BSL), and the community created **OpenTofu**, an open-source fork under the Linux Foundation. OpenTofu uses the same language and nearly identical commands (`tofu plan`, `tofu apply`), so everything here applies to both.

---

## 1. Infrastructure as Code Principles

> **In short:** describe your servers, networks, and databases in files, keep the files in Git, and let a tool build everything from them.

To see why Infrastructure as Code (IaC) exists, look at what came before it.

People used to set up servers by hand: log into a web console, click through menus, and fill in forms. The joke name for this is **ClickOps**, and it causes four problems.

- **You can't repeat it.** After six months of clicking, could you build the exact same environment again? You'd forget settings, and the new one would be slightly different, which leads to strange bugs.
- **Nobody else can see it.** The setup lives in one person's memory. There's no history, no review, and no way to know why a setting was chosen.
- **Environments drift apart.** Someone fixes a setting in production during an incident and forgets to do the same in staging. Now "it worked in staging" means less and less.
- **It's slow.** Every new environment takes days, and you repeat the same steps each time.

IaC fixes all four by treating infrastructure like application code. You write files that describe what you want, keep them in Git, review changes in pull requests, and let a tool create the real thing.

The main principles:

**Everything is in version control** — every change goes through a pull request, so you always know who changed what, when, and why. If something breaks, you can see the latest changes and undo them.

**Infrastructure is reproducible** — the same code gives you the same infrastructure, today or in six months. That only works if there are no secret manual steps.

**Infrastructure is idempotent** — this word means you can run the tool again and again safely. If everything already matches, nothing happens. If something differs, only that part is changed.

**Environments are cattle, not pets** — a pet gets a name and is nursed back to health. With cattle, you replace the sick one. If an environment breaks, you delete it and build an identical one from code, because the code remembers everything.

**Self-documenting** — the files show exactly what exists, so a new teammate can read them instead of an outdated wiki page.

---

## 2. Declarative vs Imperative Infrastructure

> **In short:** imperative means giving directions turn by turn. Declarative means giving the address and letting the driver work out the route. Terraform is the driver.

**Imperative** means you write the steps, in order.

For a server, that looks like: "Check if web-server-1 exists. If not, create it. Then check if the security group exists. If not, create it. Then attach them."

You have to think of every situation yourself. If you run the script twice, it must handle "the server is already there", or it will fail or create a duplicate.

Bash scripts and AWS CLI commands work this way. (Tools like Ansible sit in between: you write ordered steps, but each step is safe to repeat.)

**Declarative** means you write the result you want. The tool works out the steps.

For the same server: "There should be a server named web-server-1 with these settings, attached to this security group."

That's all. Terraform reads your description, looks at what already exists, and does only what's needed to close the gap.

If the server is missing, Terraform creates it. If it's already right, Terraform does nothing. If one setting is wrong, Terraform fixes that setting (for some settings, that means replacing the resource, and the plan warns you).

**Declarative code makes drift fixable** — if someone manually changes infrastructure outside of Terraform (someone goes into the AWS console and changes a setting), your declarative code still describes what it should look like. The next time you run `terraform plan`, it shows the drift, and `terraform apply` corrects it back to the declared state. Note that Terraform only does this **when you run it**. It doesn't watch your infrastructure continuously. (That continuous "self-healing" is exactly what GitOps tools add for Kubernetes, which you'll see on the next page.) Imperative scripts don't have this property at all — they don't know what should exist, so they can't detect or correct drift.

Here's the difference side by side:

| | Imperative (script) | Declarative (Terraform) |
|---|---|---|
| **You write** | The steps: "check, then create, then attach" | The end result: "this should exist" |
| **Run it twice** | Must handle "already exists" yourself | Second run changes nothing |
| **Someone changes it by hand** | Script doesn't notice | Next plan shows the drift |
| **Reading the code tells you** | What will be **done** | What **exists** |

**Declarative code is easier to read** — you see what exists, not a long list of steps you have to follow in your head.

**The trade-off** — it can feel like magic, because you don't control the steps. That's why reading the output of `terraform plan` matters so much: it shows exactly what Terraform is about to do.

Terraform files are written in **HCL** (HashiCorp Configuration Language), which you'll see throughout this page.

---

## 3. Terraform Architecture Overview

> **In short:** Terraform Core does the thinking, providers do the talking to each cloud, and the state file is its memory.

There are five parts to know.

**Terraform Core** is the program you download and run. It reads your files, works out how resources depend on each other, compares what you want with what exists, and decides what to do in which order. It knows nothing about AWS or Kubernetes itself.

**Providers** are plugins that add that knowledge. The AWS provider knows how to create AWS resources, the Kubernetes provider knows Kubernetes, and so on. There are thousands in the public registry.

Providers are downloaded when you run `terraform init`. They have their own version numbers, so you can update Terraform and each provider separately.

**Resources** are the actual things you create: a server, a network, a DNS record. Each type comes from a provider.

**Data sources** look up things that already exist and that this Terraform code doesn't manage, such as a network another team built. They only read. They never change anything.

**State** is Terraform's record of what it has built. It's how Terraform knows what already exists. It gets its own section below.

**What happens when you run `terraform plan`:**

1. Terraform reads your `.tf` files: this is what you want.
2. It reads the state file: this is what it built before.
3. It asks the provider what things look like right now.
4. It builds a graph of what depends on what, to get the order right.
5. It shows you a list: create, update, or delete.

`terraform apply` then carries out that list in the right order and updates the state file as it goes.

---

## 4. Providers & Resources

> **In short:** a provider is a plugin for one platform. A resource is one thing you want that platform to create.

Each **provider** talks to one platform: the AWS provider to AWS, the GitHub provider to GitHub, the Cloudflare provider to Cloudflare.

You list the providers you use in a `required_providers` block, with where to get them and which versions are allowed:

```hcl
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.0"
    }
  }
}
```

Then you configure each provider — telling it how to authenticate and what default settings to use:

```hcl
provider "aws" {
  region = "us-east-1"
}
```

The provider needs a way to log in. For AWS, that can be environment variables, an IAM role, or AWS SSO. (You can also write keys straight into the file, but **never do that**.) For Kubernetes, it's usually a kubeconfig file or a token.

A **resource** block has three parts: the type, a name you choose for use inside your code, and the settings.

```hcl
resource "aws_instance" "web_server" {
  ami           = "ami-0c55b159cbfafe1f0"
  instance_type = "t3.medium"
  
  tags = {
    Name        = "web-server"
    Environment = "production"
  }
}
```

Here `aws_instance` is the type, `web_server` is your name for it, and everything inside the braces is a setting.

The start of the type tells you the provider: `aws_vpc` is AWS, `kubernetes_namespace` is Kubernetes.

There are two kinds of values: **arguments** are what you set, and **attributes** are what you get back after creation, such as an ID or IP address. You can use one resource's attribute in another with `type.name.attribute`:

```hcl
resource "aws_eip" "web_ip" {
  instance = aws_instance.web_server.id  # References the ID of the instance above
}
```

This reference also creates an implicit dependency — Terraform knows it must create `aws_instance.web_server` before `aws_eip.web_ip` because the EIP needs the instance's ID.

**Data sources** look similar to resources but are prefixed with `data`:

```hcl
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]  # Canonical's AWS account
  
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-*-22.04-amd64-server-*"]
  }
}
```

This queries AWS for the most recent Ubuntu 22.04 AMI without creating anything. You then reference it as `data.aws_ami.ubuntu.id`.

---

## 5. Terraform State Management

> **In short:** the state file is Terraform's memory. If you lose it, Terraform forgets what it built. If it leaks, so do the secrets inside it. Protect it.

State causes more serious Terraform problems than anything else, so take your time with this section.

Terraform keeps a file, by default called `terraform.tfstate`, that lists what it created and the details of each thing.

Why does it need one? Your code says what you **want**. The state file says what Terraform **already built**. By comparing the two, it knows what to change.

Couldn't it just look in your cloud account? Not really. It would find hundreds of things and have no idea which ones belong to this code and which were made by someone else.

**What's inside** — for each resource: its type and name, the settings you gave it, and what the cloud gave back (IDs, IP addresses, and so on).

**It's a plain JSON file** — you can open and read it, and so can anyone else who gets it. Passwords and keys used in your code can end up in there as **plain text**.

**State drift** — drift means the real world no longer matches the state, usually because someone changed something by hand in the console. Run `terraform plan -refresh-only` to see what drifted. `terraform apply -refresh-only` then updates the state file to match reality without touching any infrastructure. (The older `terraform refresh` does this without showing you first, so it's deprecated.)

**Commands for working with state:**

| Command | What it does |
|---|---|
| `terraform state list` | Lists everything Terraform is tracking |
| `terraform state show TYPE.NAME` | Shows the details of one resource |
| `terraform state mv` | Tells the state about a renamed resource |
| `terraform state rm` | Makes Terraform **forget** a resource without deleting the real thing |
| `terraform import` | Starts tracking a resource that was created by hand |

Be careful with these. If you damage the state, Terraform may try to create things that already exist, or lose track of things it should manage.

**Prefer config blocks over manual state commands.** Modern Terraform lets you express most of these operations **in code**, so they're reviewed in a pull request and shown in the plan, instead of being typed by hand:

```hcl
# Renamed a resource? Tell Terraform it's the same object (instead of `terraform state mv`)
moved {
  from = aws_s3_bucket.models
  to   = aws_s3_bucket.model_artifacts
}

# Bring an existing, hand-made bucket under Terraform (instead of `terraform import`)
import {
  to = aws_s3_bucket.legacy_datasets
  id = "company-legacy-datasets"
}
```

Without the `moved` block, renaming a resource makes Terraform plan to **destroy** the old one and **create** a new one, which for a bucket full of model artifacts would be a disaster.

---

## 6. Remote Backends & State Locking

> **In short:** keep the state file in shared storage instead of on your laptop, and lock it so that only one person can change it at a time.

A state file on your laptop is fine for learning, but not for a team. Three people would have three different versions of the truth. Two people applying at once would damage each other's work. And if the laptop dies, the state is gone.

A **remote backend** stores the state in one shared place that everyone uses, such as AWS S3, Google Cloud Storage, Azure Blob Storage, or HCP Terraform.

Configuring a remote backend in Terraform looks like this:

```hcl
terraform {
  backend "s3" {
    bucket         = "my-company-terraform-state"
    key            = "production/ml-platform/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    use_lockfile   = true   # S3-native state locking (Terraform 1.10+)
  }
}
```

This tells Terraform to store state in an S3 bucket at a specific path. The `encrypt = true` ensures the state file is encrypted at rest. The `use_lockfile = true` setting turns on state locking.

**State locking** stops two people from changing the state at the same time. `terraform apply` first takes a lock. If someone else already has it, you get an error that says who, and you try again later. The lock is released when they finish.

For S3 backends, Terraform now writes a small `.tflock` file next to the state file in the bucket, using S3's conditional writes, so only one process can create it at a time. Older setups used a separate **DynamoDB table** for the lock (`dynamodb_table = "..."`). You'll still see that in many existing projects, but it's deprecated in favor of `use_lockfile`. For GCS backends, locking is built into the GCS backend. For HCP Terraform (formerly Terraform Cloud), locking is built into the service.

It's like a "room occupied" sign on a meeting room door: whoever flips the sign first gets the room, and everyone else waits.

```text
$ terraform apply
Error: Error acquiring the state lock
Lock Info:
  Who:       ci-runner@github-actions
  Operation: OperationTypeApply
  Created:   2026-03-14 09:21:07 UTC
```

**Splitting the state** — don't put everything into one state file. If networking and ML training share one, a mistake in the training code could damage the network, and everyone needs access to everything.

A common pattern is one file per environment and per component: `production/networking/terraform.tfstate`, `production/ml-platform/terraform.tfstate`, `staging/networking/terraform.tfstate`. A mistake in one then can't touch the others.

**Protecting the state** — because it can contain secrets, limit who can read and write the bucket, block public access, and turn on encryption. Also turn on **versioning**, so you can go back if the file gets damaged.

---

## 7. Terraform Modules & Reusability

> **In short:** a module is a function for infrastructure. Write the pattern once, then call it with different inputs.

Every ML environment needs the same set of things: a network, permissions, shared storage, and a Kubernetes cluster. Copying that code for each environment is boring and risky, because a fix in one copy has to be repeated in all the others.

A **module** is a folder of Terraform files that you can reuse.

It works like a function in programming: **input variables** are the parameters, **resources** are the body, and **outputs** are the return values.

Here's what a simple module structure looks like. You create a directory called `modules/ml-training-cluster/` and inside it you have:

`main.tf` — all the resources the module creates: EKS cluster, node groups, IAM roles, security groups.

`variables.tf` — the inputs the module accepts:
```hcl
variable "environment" {
  description = "Environment name (dev, staging, production)"
  type        = string
}

variable "cluster_name" {
  description = "Name for the EKS cluster"
  type        = string
}

variable "node_count" {
  description = "Number of worker nodes"
  type        = number
  default     = 3
}
```

`outputs.tf` — the values the module exposes after creation:
```hcl
output "cluster_endpoint" {
  description = "EKS cluster API endpoint"
  value       = aws_eks_cluster.main.endpoint
}

output "cluster_name" {
  description = "Name of the created cluster"
  value       = aws_eks_cluster.main.name
}
```

Then you call this module from your root configuration:
```hcl
module "production_cluster" {
  source       = "./modules/ml-training-cluster"
  environment  = "production"
  cluster_name = "ml-prod"
  node_count   = 10
}

module "staging_cluster" {
  source       = "./modules/ml-training-cluster"
  environment  = "staging"
  cluster_name = "ml-staging"
  node_count   = 3
}
```

You get two clusters with different names and sizes from one definition. Improve the module once, and both benefit.

**Where modules come from** — a local folder (as above), the public Terraform Registry (for example, the popular `terraform-aws-modules/eks/aws`), a private registry, or a Git repository. Public modules save you a lot of work. Private Git repositories let you share modules inside your company.

**Module versioning** — when you use a module from a Git source, you should pin it to a specific version tag:
```hcl
module "ml_cluster" {
  source  = "git::https://github.com/myorg/terraform-modules.git//ml-cluster?ref=v2.3.0"
}
```

Without a fixed version, someone else's change to the module could change your infrastructure by surprise. Update on purpose, and test in staging first.

**Nested modules** — modules can call other modules. A high-level `ml-environment` module might call a `networking` module, a `compute-cluster` module, and a `storage` module, composing them into a complete environment.

---

## 8. Variable & Output Management

> **In short:** variables are what you pass in, outputs are what you get back.

**Input Variables** are declared with a `variable` block:
```hcl
variable "instance_type" {
  description = "EC2 instance type for model serving"
  type        = string
  default     = "g4dn.xlarge"
  
  validation {
    condition     = contains(["g4dn.xlarge", "g4dn.2xlarge", "p3.2xlarge"], var.instance_type)
    error_message = "Instance type must be a GPU instance type."
  }
}
```

What each part does: `description` explains the variable to the next person. `type` makes sure the value is the right kind (text, number, true/false, list, and so on). `default` is used when no value is given. `validation` rejects values that make no sense; here, only certain GPU machines are allowed.

**How variable values are provided** — in order of precedence (highest wins):

| Priority | Source | Example |
|---|---|---|
| 1 (highest) | `-var` and `-var-file` on the command line | `terraform apply -var="instance_type=p3.2xlarge"` |
| 2 | `*.auto.tfvars` files (loaded automatically) | `gpu.auto.tfvars` |
| 3 | `terraform.tfvars` (loaded automatically) | `instance_type = "g4dn.xlarge"` |
| 4 | Environment variables prefixed with `TF_VAR_` | `TF_VAR_instance_type=p3.2xlarge` |
| 5 (lowest) | The `default` in the variable declaration | `default = "g4dn.xlarge"` |

If no value is found anywhere and there's no default, Terraform asks for one interactively (or fails in CI). In practice, you use `.tfvars` files for environment-specific values and defaults for sensible fallbacks.

**tfvars files** — you typically have one per environment. `production.tfvars` contains production-specific values (larger instance types, higher replica counts, production database sizes). `staging.tfvars` contains staging-specific values. You pass the appropriate file when running Terraform: `terraform apply -var-file=production.tfvars`.

**Sensitive variables** — mark variables that contain secrets with `sensitive = true`:
```hcl
variable "database_password" {
  description = "Master password for the RDS instance"
  type        = string
  sensitive   = true
}
```

This prevents Terraform from displaying the value in plan output or logs. It doesn't prevent the value from being stored in state (it still is, in plain text), but it prevents accidental exposure in terminal output.

A better approach for passwords is to avoid putting them in Terraform at all. For example, many AWS database resources can let AWS generate and store the master password in Secrets Manager for you (`manage_master_user_password = true` on `aws_db_instance`). Newer Terraform versions also add **ephemeral** values and **write-only** arguments, which are used during apply but never saved to state. Week 5's Security & Governance page covers secrets management in depth.

**Output Values** are declared with an `output` block:
```hcl
output "model_serving_endpoint" {
  description = "URL for the model serving API"
  value       = "https://${aws_lb.model_serving.dns_name}/predict"
}

output "kubeconfig_command" {
  description = "Command to configure kubectl access to the cluster"
  value       = "aws eks update-kubeconfig --name ${aws_eks_cluster.main.name} --region ${var.aws_region}"
}
```

Outputs are useful for three things: passing a value from a module to the code that called it, showing useful information after an apply (such as how to connect), and feeding one module's result into another.

**Complex variable types** — for ML infrastructure, you often want to pass structured configuration rather than individual primitive values:
```hcl
variable "node_groups" {
  description = "Configuration for EKS node groups"
  type = map(object({
    instance_type = string
    min_size      = number
    max_size      = number
    desired_size  = number
    gpu_enabled   = bool
  }))
}
```

Callers can then describe all their node groups in one structured value.

---

## 9. Workspaces for Environment Isolation

> **In short:** a workspace is a second copy of the state for the same code. Great for short-lived test copies. For real environments, separate folders are safer.

Workspaces let you use one set of files for several environments, each with its own state.

By default, every Terraform configuration operates in a workspace called `default`. You create additional workspaces with `terraform workspace new staging` and switch between them with `terraform workspace select production`. The current workspace name is accessible in your configuration via `terraform.workspace`, which lets you use it to vary behavior by environment.

```hcl
locals {
  instance_type = {
    dev        = "t3.medium"
    staging    = "g4dn.xlarge"
    production = "g4dn.2xlarge"
  }
}

resource "aws_instance" "model_server" {
  instance_type = local.instance_type[terraform.workspace]
  # ...
}
```

This configuration automatically uses the right instance type based on which workspace is active.

This is simple and tempting, but know the limits.

**Works well** when environments are the same except for size, or for temporary ones: create a workspace for a pull request, test, run `terraform destroy`, and then delete the workspace.

**Works badly** when environments are really different. If production has several regions and extra security that staging doesn't, your code fills up with `if production` conditions and becomes hard to read.

**The alternative: one folder per environment** — `environments/production/main.tf`, `environments/staging/main.tf`, each with its own state. It's a bit more typing, but it's always clear which environment you're changing. With workspaces, it's easy to forget which one is selected and change production by accident. Most teams use folders for long-lived environments.

---

## 10. Dependency Management in Terraform

> **In short:** Terraform works out the build order by itself from the references in your code. You only step in when it can't see a connection.

Terraform draws a map of which resource needs which (the technical name is a **directed acyclic graph**, or DAG). It uses the map to decide the order and to build unrelated things at the same time.

**Implicit dependencies** appear by themselves when one resource uses another's value:

```hcl
resource "aws_subnet" "ml_subnet" {
  vpc_id = aws_vpc.main.id  # Reference to aws_vpc.main
  # ...
}
```

The subnet needs the network's ID, so Terraform knows to create the network first. You didn't have to say it. This is the best way to express a dependency.

**Explicit dependencies** use `depends_on`. You need them when there's a real connection that Terraform can't see:

```hcl
resource "aws_iam_role_policy_attachment" "ml_training" {
  role       = aws_iam_role.training.name
  policy_arn = aws_iam_policy.ml_access.arn
}

resource "aws_eks_node_group" "training_nodes" {
  cluster_name = aws_eks_cluster.main.name
  # ...
  
  depends_on = [
    aws_iam_role_policy_attachment.ml_training  # Must exist before nodes can start
  ]
}
```

The node group never mentions the policy, but its nodes won't work without it. `depends_on` tells Terraform to wait.

**A typical ML chain:** VPC → Subnets → Security Groups → EKS Cluster → Node Groups → Kubernetes Namespaces → Helm Releases. Each needs the one before it.

**Parallel creation** — things that don't depend on each other are created at the same time, so big applies finish much faster.

**The `-parallelism` flag** sets how many things run at once (10 by default). Raise it to go faster, or lower it if the cloud complains about too many requests.

**Circular dependencies** — if A needs B and B needs A, Terraform stops with an error, because there's no possible order. The fix is usually to split one of them. For example, create two security groups first, then add the rules between them as separate resources.

---

## 11. DRY Infrastructure Patterns

> **In short:** DRY means Don't Repeat Yourself. Write each thing once and reuse it, but don't go so far that nobody can read the code.

Repetition is risky in infrastructure. If the same firewall rule is copied in 15 places and the security team changes it, you must find all 15. Miss one, and you have a hole nobody knows about.

**Modules** are the main tool for this, as you saw above.

**Local values** help inside one configuration. Define something once and use it everywhere:

```hcl
locals {
  common_tags = {
    team        = "ml-platform"
    managed_by  = "terraform"
    environment = var.environment
    cost_center = "ML-Infrastructure"
  }
  
  name_prefix = "${var.environment}-${var.project_name}"
}

resource "aws_instance" "training_node" {
  # ...
  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-training"
    Role = "model-training"
  })
}

resource "aws_s3_bucket" "model_artifacts" {
  bucket = "${local.name_prefix}-model-artifacts"
  tags   = local.common_tags
}
```

Need a new tag on everything? Add it in one place.

**`for_each` and `count` for resource repetition** — when you need multiple instances of a resource with similar but slightly different configurations, instead of copying the resource block multiple times, use `for_each` or `count`:

```hcl
variable "ml_namespaces" {
  default = {
    training = { cpu_limit = "16", memory_limit = "64Gi" }
    serving  = { cpu_limit = "8",  memory_limit = "32Gi" }
    feature  = { cpu_limit = "4",  memory_limit = "16Gi" }
  }
}

resource "kubernetes_namespace" "ml" {
  for_each = var.ml_namespaces
  
  metadata {
    name = each.key
    labels = {
      environment = var.environment
      purpose     = each.key
    }
  }
}
```

One block creates three namespaces. To add a fourth, add one line to the variable.

**Small modules beat one giant module** — build small modules that each do one thing, and combine them. A module with fifty options is hard for everyone.

**Don't overdo it** — if a pattern appears only twice and may change later, copying it is fine. Clever, over-shared code can be harder to work with than a little repetition.

---

## 12. Provisioners & When to Avoid Them

> **In short:** provisioners run scripts on a server right after Terraform creates it. They break easily, so use a ready-made image or a startup script instead.

There are three: `local-exec` runs a command on the machine where you run Terraform, `remote-exec` runs commands on the new server (over SSH or WinRM), and `file` copies files to it.

Suppose you create an EC2 instance with Terraform and then need to install some software on it before it's usable. The obvious idea is to add a `remote-exec` provisioner:

```hcl
resource "aws_instance" "training_server" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = "p3.2xlarge"
  
  provisioner "remote-exec" {
    inline = [
      "sudo apt-get update",
      "sudo apt-get install -y nvidia-driver-570",
      "sudo apt-get install -y python3-pip",
      "pip3 install torch transformers",
    ]
    
    connection {
      type        = "ssh"
      user        = "ubuntu"
      private_key = file("~/.ssh/id_rsa")
    }
  }
}
```

It looks fine, but it causes trouble:

**One failure destroys the server** — if the script stops halfway (say, a download fails), Terraform marks the server as broken ("tainted") and will delete and recreate it on the next apply.

**Terraform can't see what the script did** — it doesn't track the installed software, so it can't notice if something changes or goes missing.

**It needs SSH access** — your CI system must have a network path and a key to the server. That's extra work and an extra security risk.

**It's slow and fragile** — installing packages on every new server takes time, and one unavailable website makes the whole apply fail.

**What to use instead:**

- **Cloud-init (user data):** a script the server runs by itself on first boot. Terraform doesn't need to connect.
- **Pre-built images:** use Packer to make an image (an AMI on AWS) with everything already installed. New servers start quickly and are all the same.
- **Ansible, Chef, or Puppet:** for settings you need to keep managing on servers over time.

**When they're acceptable** — sometimes there's no other way, such as calling an outside system after creating a resource. Treat provisioners as a last resort, and be able to say why nothing else worked.

---

## 13. Terraform Plan & Apply Workflow

> **In short:** `init` once, `plan` to preview, read the plan carefully, then `apply`. Never skip the reading.

Here are the commands you'll use every day.

**`terraform init`** prepares the folder: it downloads providers and modules and connects to the remote state. Run it first, and again whenever you change providers, modules, or the backend. It's safe to repeat.

**`terraform validate`** checks your files for mistakes, such as missing settings or wrong references. It doesn't contact the cloud, so it's fast. Run it on every pull request.

**`terraform plan`** shows what would change without changing anything:

| Symbol | Meaning |
|---|---|
| `+` | Create |
| `~` | Update in place |
| `-` | Destroy |
| `-/+` | **Destroy and recreate** |

Reading the plan is the best habit you can build. Ask yourself: how many things will be created, changed, or destroyed? Did I expect that? Watch out for `-/+`: the resource is deleted first, so you may lose data and have downtime.

For important changes, save the plan with `terraform plan -out=plan.tfplan`. Then you apply exactly what you reviewed. (Plan files can contain secrets too, so don't commit them.)

**`terraform apply`** makes the changes. On its own, it shows a new plan and asks you to confirm. With a saved plan (`terraform apply plan.tfplan`), it runs exactly that plan without asking. In CI/CD, use the saved plan: plan, review, apply.

If an apply fails halfway, don't panic. The state file records what was finished, so the next apply continues from there.

**`terraform destroy`** deletes **everything** in the current state. Be extremely careful with it. To delete a single resource, the normal way is to remove it from your code and apply.

**The `-target` flag** limits a run to one resource and whatever it depends on. It's for emergencies. If you need it often, your code probably needs to be split into smaller parts.

---

## 14. Infrastructure Versioning Strategy

> **In short:** give your modules version numbers, and fix the versions of Terraform and the providers, so nothing changes by surprise.

**Version your modules** with semantic versioning. `1.0.0 → 1.0.1` is a bug fix, `1.0.0 → 1.1.0` adds something without breaking anything, and `1.0.0 → 2.0.0` means users must change their code. Tag these versions in Git.

**Pin provider versions.** `version = "~> 5.0"` allows any 5.x version but not 6.0, where things may break. Also commit the file `.terraform.lock.hcl`, which Terraform creates for you: it records the exact versions, so everyone on the team uses the same ones.

**Pin Terraform itself**, with `required_version` in the `terraform` block or a `.terraform-version` file (used by the `tfenv` tool). Otherwise it may work on your machine and fail in CI.

**Review infrastructure changes like code.** Create a branch, open a pull request, and let CI add the plan to it. Reviewers then see not only the code change but also what it will really do.

**Tag every resource** with its environment, team, and the repository it came from. When you find a strange server in the console, you'll know who to ask. Tags also show who is spending what.

**Keep old versions of the state file** by turning on versioning for the bucket. If the state gets damaged, you can go back to an earlier copy.

---

## 15. Managing Multi-Environment Infrastructure

> **In short:** use the same modules for every environment, with different sizes and completely separate state. Changes go to development first and production last.

You want two things that pull in opposite directions. Staging should be **similar** to production, so testing means something. But it should also be **smaller**, to save money, and **separate**, so a mistake there can't hurt production.

**One folder per environment** is the clearest and safest way to get both:

```
infrastructure/
├── modules/
│   ├── ml-cluster/
│   ├── networking/
│   └── model-registry/
├── environments/
│   ├── development/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── terraform.tfvars
│   │   └── backend.tf
│   ├── staging/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── terraform.tfvars
│   │   └── backend.tf
│   └── production/
│       ├── main.tf
│       ├── variables.tf
│       ├── terraform.tfvars
│       └── backend.tf
```

Each folder has a `main.tf` that calls the shared modules, a `backend.tf` that points to its own state, and a `terraform.tfvars` with its own values.

**The differences live in `terraform.tfvars`:**

| Setting | Development | Staging | Production |
|---|---|---|---|
| `node_count` | 2 | 5 | 20 |
| `instance_type` | `t3.large` | `g4dn.xlarge` | `p3.2xlarge` |
| `enable_multi_az` | `false` | `false` | `true` |

**Changes flow one way:** development → staging → production, never straight to production. A typical setup applies to development automatically after a merge, needs one approval for staging, and needs a stricter approval for production.

**Separate cloud accounts** are even safer. If someone breaks into the staging account, they still can't touch production. On AWS, AWS Organizations helps you manage several accounts. The Terraform code stays the same; only the login changes.

---

## 16. Terraform Security Best Practices

> **In short:** no secrets in the code, minimal permissions, a review of every plan, and an automatic scan for mistakes.

Terraform can create or delete your whole production setup. That power makes it an attractive target and makes mistakes expensive.

**Never put credentials in Terraform files.** Keys and passwords in `.tf` or `.tfvars` files end up in Git, where everyone with access can read them, even after you delete them. Use IAM roles, OIDC, or a secrets manager instead.

**Protect the state file.** It can contain secrets as plain text. Limit access, encrypt it, and never commit it. Add `*.tfstate` and `*.tfstate.*` to `.gitignore`.

**Give Terraform only the permissions it needs.** If it only manages ML clusters, it shouldn't be able to touch billing or other teams' resources. Use short-lived credentials (OIDC) instead of permanent keys.

**Protect the pipeline.** Whoever can change what CI applies can change your infrastructure. Require reviews, and only apply from protected branches. Be careful with plans on pull requests from strangers too: even `terraform plan` can run code.

**Check rules automatically.** With OPA or Sentinel (part of HCP Terraform), you can write rules like "no database may be public" or "every bucket must be encrypted". A plan that breaks a rule is blocked, so you don't have to rely on a tired reviewer.

**Post the plan on every pull request.** A one-line code change can delete a database. Reviewers should read the plan, not only the code.

**Keep a log of every apply:** who ran it, when, and what changed. If everything goes through CI/CD, the pipeline logs already do this for you.

**Scan the code for common mistakes.** Tools like **Checkov** and **Trivy** (which now includes the checks from the older `tfsec`) find open security groups, unencrypted disks, and public buckets before anything is created.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **IaC principles** | Infrastructure in Git: reproducible, reviewable, rebuildable |
| **Declarative** | Describe the end state; Terraform works out the steps |
| **Architecture** | Core + providers + resources + data sources + state |
| **State** | Terraform's memory of what it built; protect it like a secret |
| **Remote backends and locking** | Shared state in S3/GCS, with locks so only one apply runs at a time |
| **Modules** | Reusable "functions" for infrastructure patterns, pinned to versions |
| **Variables and outputs** | The inputs and outputs of your configuration |
| **Workspaces vs directories** | Workspaces for similar or temporary environments; directories for real ones |
| **Dependencies** | References create the order automatically; `depends_on` only when needed |
| **DRY** | Modules, locals, and `for_each`, without over-abstracting |
| **Provisioners** | A last resort; prefer pre-built images and cloud-init |
| **Plan and apply** | Always read the plan; apply exactly the saved plan in CI |
| **Versioning** | Pin Terraform, providers, and modules; tag resources |
| **Multi-environment** | Same modules, different values, separate state (ideally separate accounts) |
| **Security** | No secrets in code, least privilege, OIDC credentials, policy checks, scanning |

The key idea: **infrastructure is code.** Everything that makes application code better (version control, review, testing, modularity, least privilege) applies equally to the code that builds your infrastructure.

Next, in **Configuration Management With Ansible**, we'll look **inside** the machines: Terraform has created the servers, but who installs the packages, writes the config files, and keeps forty of them identical?
