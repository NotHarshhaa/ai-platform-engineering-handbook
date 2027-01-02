---
title: "Infrastructure as Code (Terraform Advanced)"
description: "Cloud ని click చేసి కాకుండా code తో కట్టడం: Terraform state, modules, variables, environments, plan చదవడం, security."
weight: 10
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Week 3 లో ML models ని train, pack, deploy, monitor చేయడం చూశాం. వాటన్నిటికీ **నడవడానికి ఒక చోటు** కావాలి: networks, Kubernetes clusters, GPU nodes, storage buckets, databases, permissions. ఆ పునాదిని **automatic గా, జాగ్రత్తగా** కట్టి నడపడమే Week 4.

ఈ week లో ఐదు pages, ఒకదాని మీద ఒకటి:

| Page | ఏ ప్రశ్నకి జవాబు? | ముఖ్యమైన tools |
|---|---|---|
| **1. Cloud Platforms for AI** | అన్నీ **ఎక్కడ** నడుస్తాయి, ఏ services ఎంచుకోవాలి? | AWS, Azure, Google Cloud |
| **2. Infrastructure as Code** (ఈ page) | **Infrastructure ని** నమ్మకంగా ఎలా తయారుచేయాలి? | Terraform |
| **3. Configuration Management** | **Machines లోపల** ప్రతిసారీ ఒకేలా ఎలా సెట్ చేయాలి? | Ansible |
| **4. GitOps & Continuous Delivery** | దాని మీద **apps ని** నమ్మకంగా ఎలా deploy చేయాలి? | Argo CD, Helm, Kustomize |
| **5. Internal Developer Platform** | వేరే teams **తమంతట తామే** వాడుకునేలా ఎలా చేయాలి? | Backstage, templates, policy as code |

ఇల్లు కట్టడం ఊహించుకోండి. **గుర్తున్నట్టు** కడితే ప్రతి ఇల్లు కొంచెం తేడాగా వస్తుంది, ఇంకెవరూ అలాగే కట్టలేరు. **Plan గీసి** కడితే ఎవరైనా సరిగ్గా అదే ఇల్లు మళ్లీ కట్టొచ్చు. గోడ కదిపే ముందు కాగితం మీదే మార్పు చూసుకోవచ్చు. ఏం కట్టారో ఆ plan ఏ చెప్తుంది. Terraform files మీ infrastructure కి ఆ plan.

```text
You write .tf files ──► terraform plan (preview the changes) ──► review ──► terraform apply
   (desired state)                                                           │
                                                                             ▼
                                                     Real cloud resources + state file
```

> **Tools గురించి ఒక మాట:** ఈ page లో **Terraform** వాడతాం. 2023 లో HashiCorp Terraform license ని BSL కి మార్చింది (code చూడొచ్చు, కానీ పూర్తి open source కాదు). అప్పుడు community, Linux Foundation కింద **OpenTofu** అనే open-source copy మొదలుపెట్టింది. భాష అదే, commands దాదాపు అవే (`tofu plan`, `tofu apply`). కాబట్టి ఇక్కడ నేర్చుకునేది రెండిటికీ పనికొస్తుంది.

---

## 1. Infrastructure as Code Principles {#1-infrastructure-as-code-principles}

> **ఒక్క మాటలో:** Servers, networks, databases ఎలా ఉండాలో files లో రాయండి, వాటిని Git లో ఉంచండి, కట్టే పని ఒక tool కి వదిలేయండి.

ముందు, ఇది ఎందుకు పుట్టింది? సమస్య అర్థమైతే మిగతాదంతా సులువు.

ఒకప్పుడు infrastructure అంటే web console లో login అయి, menus click చేసి, forms నింపి, servers, networks, databases ఒక్కొక్కటిగా చేత్తో పెట్టడం. దీనికి సరదా పేరు **ClickOps**. దీంతో నాలుగు పెద్ద సమస్యలు:

**మళ్లీ చేయలేం.** ఆరు నెలలు వందల settings click చేసి production కట్టారు. సరిగ్గా అదే మళ్లీ కట్టగలరా? కొన్ని మర్చిపోతారు, కొన్ని వేరేగా పెడతారు, అర్థంకాని bugs వస్తాయి. అది మీ చేతుల్లో, జ్ఞాపకంలో మాత్రమే ఉంది.

**కలిసి పని చేయలేం.** Team కి కనిపించదు, review చేయలేరు. ఈ setting ఎందుకు పెట్టారో ఎక్కడా రాసి లేదు. చేసిన మనిషి రేపు రాకపోతే ఎవరికీ తెలియదు.

**Environments దూరమైపోతాయి.** Dev, staging, production ఒకేలా ఉండాలి. కానీ ఎవరో అర్ధరాత్రి production లో ఒక setting మార్చి, staging లో మార్చడం మర్చిపోతారు. రెండూ వేరైపోయాయి, ఎవరికీ తెలియదు.

**Slow.** కొత్త environment కి రోజులు, వారాలు. చిన్న experiment కోసం కూడా ఎవరో ఒకరు పెట్టేదాకా ఆగాలి.

**Infrastructure as Code (IaC)** ఇవన్నీ తీరుస్తుంది: ఏం కావాలో files లో రాసి, Git లో పెట్టి, pull request తో review చేసి, tool తో తయారుచేయడం. App code ని చూసుకున్నట్టే.

మంచి IaC కి కొన్ని సూత్రాలు:

**అన్నీ Git లో:** ప్రతి మార్పు pull request తో వెళ్తుంది. ఎవరు, ఏం, ఎప్పుడు, ఎందుకు మార్చారో history చెప్తుంది. Production కాలిపోతుంటే, ముందు ఈమధ్య commits చూడండి. Commit ని revert చేసి వెనక్కి వెళ్లొచ్చు.

**మళ్లీ చేయగలగాలి (reproducible):** అదే code ఈరోజు నడిపినా, ఆరు నెలల తర్వాత నడిపినా అదే infrastructure రావాలి. "ఆహ్, ఇది కూడా చేత్తో చేయాలి" అనేది ఉండకూడదు.

**ఎన్నిసార్లు నడిపినా తేడా రాకూడదు (idempotent):** అన్నీ కావాల్సినట్టే ఉంటే Terraform ఏమీ చేయదు. తేడా ఉంటే ఆ తేడా మాత్రమే సరిచేస్తుంది.

**Servers పెంపుడు జంతువులు కావు:** English లో "cattle, not pets" అంటారు. ఒకప్పుడు servers కి పేర్లు పెట్టి, ఏళ్ల తరబడి ప్రేమగా చూసుకునేవాళ్లు. ఇప్పుడు ఒకటి పాడైతే బాగుచేయరు, తీసేసి code నుంచి అలాంటిదే కొత్తది తయారుచేస్తారు. Paper cup లాంటిది, వెండి గ్లాసు కాదు. అన్నీ code లో ఉన్నాయి కాబట్టే delete చేయడానికి భయం ఉండదు.

**Code ఏ documentation:** కొత్తగా చేరినవాళ్లు Terraform files చదివితే మొత్తం అర్థమవుతుంది. విడిగా రాసిన, పాతబడిపోయే documents అక్కర్లేదు.

---

## 2. Declarative vs Imperative Infrastructure {#2-declarative-vs-imperative-infrastructure}

> **ఒక్క మాటలో:** Imperative అంటే "ఎడమకి తిరుగు, కుడికి తిరుగు" అని దారి చెప్పడం. Declarative అంటే address ఇచ్చి, దారి driver కి వదిలేయడం. Terraform ఆ driver.

Terraform ఎలా ఆలోచిస్తుందో అర్థం అవ్వాలంటే ఇది ముఖ్యం.

**Imperative:** ఏ **steps** చేయాలో ఒక్కొక్కటిగా చెప్పడం. Auto డ్రైవర్ కి "ముందు left, తర్వాత right, signal దాటి ఆపు" అన్నట్టు.

Server కి ఇలా ఉంటుంది: "web-server-1 అనే server ఉందా చూడు. లేకపోతే ఈ వివరాలతో చేయి. Security group ఉందా చూడు. లేకపోతే చేయి. రెండిటినీ కలుపు."

ఇప్పుడు ఏం ఉంది, ఏం లేదు అన్నీ మీరే చూసుకోవాలి. Script రెండోసారి నడిపితే server ఇప్పటికే ఉంటుంది, అది కూడా మీరే ఆలోచించి రాయాలి. Bash scripts, AWS CLI commands ఇలాంటివే. (Ansible మధ్యలో ఉంటుంది: steps వరుసగా రాస్తారు, కానీ ఒక్కో step మళ్లీ నడిపినా పర్వాలేనట్టు ఉంటుంది.)

**Declarative:** చివరికి **ఏం కావాలో** మాత్రమే చెప్పడం. "Charminar కి తీసుకెళ్లండి", అంతే. దారి డ్రైవర్ చూసుకుంటారు.

అదే server: "web-server-1 అనే server ఈ వివరాలతో ఉండాలి, ఈ rules ఉన్న security group తో."

ఉందా లేదా మీరు చూడక్కర్లేదు. Terraform ఇప్పుడు ఏం ఉందో చూసి, కావాల్సినదానితో తేడా లెక్కించి, ఆ తేడా మాత్రమే సరిచేస్తుంది. లేకపోతే చేస్తుంది. సరిగ్గా ఉంటే ఏమీ చేయదు. కొంచెం తేడా ఉంటే ఆ కొంచెమే మారుస్తుంది.

**Drift ని సరిచేయొచ్చు:** ఎవరైనా console లో చేత్తో మార్చినా, మీ code లో ఎలా ఉండాలో ఇంకా రాసే ఉంది. తర్వాత `terraform plan` నడిపితే తేడా చూపిస్తుంది, `terraform apply` వెనక్కి మారుస్తుంది. కానీ గుర్తుంచుకోండి, ఇది **మీరు నడిపినప్పుడే** జరుగుతుంది. Terraform ఎప్పుడూ కాపలా కాయదు. (ఎప్పుడూ చూస్తూ, తనే సరిచేసే పని Kubernetes కోసం GitOps tools చేస్తాయి, తర్వాత page లో చూద్దాం.) Imperative script కి అయితే ఏం ఉండాలో కూడా తెలియదు.

పక్కపక్కన చూద్దాం:

| | Imperative (script) | Declarative (Terraform) |
|---|---|---|
| **మీరు రాసేది** | Steps: "చూడు, చేయి, కలుపు" | చివరికి కావాల్సింది: "ఇది ఉండాలి" |
| **రెండుసార్లు నడిపితే** | "ఇప్పటికే ఉంది" ని మీరే చూసుకోవాలి | రెండోసారి ఏమీ మారదు |
| **ఎవరైనా చేత్తో మారిస్తే** | Script కి తెలియదు | తర్వాత plan లో తేడా కనిపిస్తుంది |
| **Code చదివితే తెలిసేది** | ఏం **చేస్తుందో** | ఏం **ఉందో** |

**చదవడం సులువు:** Terraform file చూస్తే infrastructure ఎలా ఉందో వెంటనే అర్థమవుతుంది. Steps వెంట మనసులో నడవక్కర్లేదు.

**నష్టం:** Steps మీ చేతిలో లేవు కాబట్టి ఒక్కోసారి magic లా అనిపిస్తుంది. తేడా వస్తే, tool మీ మాటని ఎలా అర్థం చేసుకుందో చూడాలి. అందుకే `plan` output చదవడం నేర్చుకోవడం చాలా అవసరం.

Terraform declarative. కావాల్సింది HCL (HashiCorp Configuration Language) లో రాస్తారు, అక్కడికి చేరే steps అది చూసుకుంటుంది.

---

## 3. Terraform Architecture Overview {#3-terraform-architecture-overview}

> **ఒక్క మాటలో:** ఆలోచించేది Terraform Core, ఒక్కో cloud తో మాట్లాడేది providers, గుర్తుపెట్టుకునేది state file.

లోపల ఎలా ఉందో తెలిస్తే, అది ఎందుకు అలా ప్రవర్తిస్తుందో, తేడా వస్తే ఎక్కడ చూడాలో తెలుస్తుంది.

**Terraform Core:** మెదడు. మీరు download చేసే program. మీ files చదివి, resources అన్నిటినీ, వాటి సంబంధాలని graph గా గీసి, తేడా లెక్కించి, ఏం ఏ వరుసలో చేయాలో నిర్ణయిస్తుంది. EC2 అంటే ఏంటో, Kubernetes namespace అంటే ఏంటో Core కి **తెలియదు**.

**Providers:** ఆ తెలివి ఇచ్చే plugins. AWS provider కి AWS resources చేయడం, మార్చడం, తీసేయడం తెలుసు. Kubernetes, Google Cloud, Azure, Vault, Datadog, ఇలా వెయ్యికి పైగా ఉన్నాయి. మీ company కోసం సొంతది కూడా రాసుకోవచ్చు. Core ఒక manager అయితే, providers ఒక్కో భాష తెలిసిన పనివాళ్లు.

Providers విడి programs. `terraform init` నడిపితే మీకు కావాల్సినవి download అవుతాయి. వాటి versions Core version తో సంబంధం లేకుండా ఉంటాయి, అందుకే మీరు కావాల్సిన version కి fix చేయొచ్చు.

**Resources:** నిజంగా తయారయ్యేవి: EC2 instance, VPC, Kubernetes namespace, Route53 DNS record. ఏ వివరాలు ఇవ్వాలో, ఏవి తప్పనిసరో provider చెప్తుంది.

**Data sources:** Terraform **చూసుకోని**, కానీ ఇప్పటికే ఉన్నవాటి గురించి చదవడానికి. ఎవరో ముందే చేసిన VPC లో మీరు కొత్తవి పెట్టాలంటే, దాని ID ఇలా తెలుసుకుంటారు. చదవడం మాత్రమే, ఏమీ మార్చదు.

**State:** Terraform ఏం తయారుచేసిందో, అవి ఇప్పుడు ఎలా ఉన్నాయో రాసుకున్న diary. దీని గురించి విడి section ఉంది.

**`terraform plan` నడిపితే లోపల ఏం జరుగుతుంది?**

- మీ .tf files అన్నీ చదివి, ఏం కావాలో అర్థం చేసుకుంటుంది.
- State file లో ఇప్పటిదాకా ఏం ఉందో చూస్తుంది.
- Providers ని అడిగి, బయట ఎవరైనా మార్చారా చూసుకుంటుంది.
- అన్ని resources తో ఒక graph (DAG) గీస్తుంది, ఏది ముందు ఏది తర్వాత అని తెలుస్తుంది.
- ఒక్కొక్కటి పోల్చి, create, update, delete జాబితా ఇస్తుంది. మీరు చూసే plan ఇదే.

`terraform apply` నడిపితే ఆ పనులన్నీ సరైన వరుసలో చేసి, ఒక్కోటి అయ్యాక state file లో రాసుకుంటుంది.

---

## 4. Providers & Resources {#4-providers--resources}

> **ఒక్క మాటలో:** Provider అంటే ఒక platform కి plugin. Resource అంటే ఆ platform లో మీకు కావాల్సిన ఒక వస్తువు.

Terraform భాషలో ఇవే ముఖ్యమైన పదాలు. ఇవి అర్థమైతే code చదవడం, రాయడం సులువు.

**Providers** బయటి ప్రపంచంతో మాట్లాడే adapters. AWS provider AWS API తో, GitHub provider GitHub API తో, Cloudflare provider Cloudflare API తో.

ఏ providers కావాలో `required_providers` block లో చెప్తారు, ఎక్కడి నుంచి, ఏ version అని:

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

తర్వాత ఒక్కో provider కి settings ఇస్తారు, ఎలా login అవ్వాలో కూడా:

```hcl
provider "aws" {
  region = "us-east-1"
}
```

AWS provider environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY), IAM instance profiles, AWS SSO లాంటి దారుల్లో login అవ్వగలదు. Kubernetes provider kubeconfig file, service account token, లేదా cluster certificate తో.

**Resources** మీరు కావాలని చెప్పే వస్తువులు. ప్రతిదానికీ ఒక type, మీరు పెట్టే ఒక పేరు, లోపల వివరాలు ఉంటాయి:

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

ఇక్కడ `aws_instance` type, `web_server` మీరు పెట్టిన పేరు (code లోపల వాడటానికి మాత్రమే), block లోపల ఉన్నవి ఈ server వివరాలు.

Type పేరు మొదట్లో provider పేరు ఉంటుంది: `aws_instance`, `aws_s3_bucket`, `aws_vpc` AWS వి. `kubernetes_deployment`, `kubernetes_namespace`, `kubernetes_service` Kubernetes వి.

**Arguments, attributes:** Arguments అంటే మీరు ఇచ్చేవి. Attributes అంటే తయారయ్యాకే తెలిసేవి, AWS ఇచ్చే ID, IP address లాంటివి. ఒక resource విలువని ఇంకో చోట ఇలా వాడతారు: `resource_type.local_name.attribute`:

```hcl
resource "aws_eip" "web_ip" {
  instance = aws_instance.web_server.id  # References the ID of the instance above
}
```

ఇలా రాయడంతోనే Terraform కి వరుస కూడా తెలిసిపోతుంది: `aws_eip.web_ip` కి server ID కావాలి, కాబట్టి ముందు `aws_instance.web_server` తయారవ్వాలి.

**Data sources** resources లాగే ఉంటాయి, కానీ `data` తో మొదలవుతాయి:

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

ఇది ఏమీ తయారుచేయదు, కొత్త Ubuntu 22.04 AMI ఏదో AWS ని అడుగుతుంది, అంతే. తర్వాత `data.aws_ami.ubuntu.id` అని వాడొచ్చు.

---

## 5. Terraform State Management {#5-terraform-state-management}

> **ఒక్క మాటలో:** State file అంటే Terraform జ్ఞాపకశక్తి. పోతే, ఏం కట్టిందో మర్చిపోతుంది. బయటపడితే, లోపలి secrets కూడా బయటపడతాయి. జాగ్రత్తగా కాపాడండి.

Terraform లో అన్నిటికంటే ముఖ్యమైనది, ఎక్కువమంది తప్పుగా అర్థం చేసుకునేది ఇదే. Production లో Terraform తో వచ్చే పెద్ద సమస్యల్లో చాలావరకు state వల్లే.

Terraform ఒక state file ఉంచుతుంది, మామూలుగా పేరు `terraform.tfstate`. తను ఏం తయారుచేసిందో, వాటి వివరాలేంటో అందులో ఉంటాయి. ఇది లేకపోతే Terraform కి మతిమరుపు వచ్చినట్టే.

**ఎందుకు కావాలి?** మీ code చెప్పేది **ఏం కావాలో**. నిజ ప్రపంచంలో ఉన్నది **ఇప్పుడు ఏం ఉందో**. తేడా లెక్కించాలంటే రెండూ తెలియాలి. State లేకపోతే ప్రతిసారీ cloud account మొత్తం వెతకాలి. అది చాలా slow, పైగా అందులో ఏవి Terraform చేసినవో, ఏవి ఎవరో చేత్తో చేసినవో తెలియదు. Shop లో stock register లాంటిది: ప్రతిసారీ godown మొత్తం లెక్కపెట్టరు.

**లోపల ఏం ఉంటుంది?** ప్రతి resource type, పేరు, మీరు ఇచ్చిన వివరాలు, తయారయ్యాక cloud ఇచ్చిన వివరాలు (ID, IP addresses, ARNs).

**జాగ్రత్త:** State file మామూలు JSON. ఎవరైనా తెరిచి చదవొచ్చు. మీ config లో passwords, keys ఉంటే అవి కూడా అందులో **స్పష్టంగా కనిపిస్తాయి**. అందుకే దీన్ని ఎవరు చూడొచ్చో గట్టిగా నియంత్రించాలి.

**State drift:** నిజానికి, state లో రాసినదానికి తేడా రావడం. ఎవరైనా console లో మార్చినప్పుడు, లేదా AWS ఏ ఒక instance ని ఆపేసినప్పుడు. `terraform plan -refresh-only` ఏం మారిందో చూపిస్తుంది. `terraform apply -refresh-only` infrastructure ని ముట్టుకోకుండా state ని మాత్రం నిజానికి సరిపోయేలా మారుస్తుంది. (పాత `terraform refresh` కూడా ఇదే చేస్తుంది, కానీ ముందు చూపించదు. అందుకే దాన్ని వాడొద్దంటున్నారు.)

**State commands:**

- `terraform state list`: state లో ఉన్నవన్నీ చూపిస్తుంది.
- `terraform state show resource_type.name`: ఒక్కదాని వివరాలు.
- `terraform state mv`: code లో పేరు మార్చినప్పుడు state లో కూడా మార్చడానికి.
- `terraform state rm`: నిజమైనదాన్ని delete చేయకుండా, Terraform దాన్ని చూసుకోవడం ఆపేలా.
- `terraform import`: బయట తయారైనదాన్ని Terraform చేతికి ఇవ్వడానికి.

ఇవి శక్తివంతమైనవి, జాగ్రత్త. State పాడైతే, ఇప్పటికే ఉన్నవాటిని మళ్లీ తయారుచేయాలని చూస్తుంది, లేదా చూసుకోవాల్సినవాటిని మర్చిపోతుంది.

**చేత్తో commands కంటే code లో blocks మంచివి.** కొత్త Terraform లో వీటిలో చాలావరకు **code లోనే** రాయొచ్చు. అప్పుడు pull request లో review అవుతుంది, plan లో కనిపిస్తుంది:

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

`moved` block లేకుండా పేరు మారిస్తే, Terraform పాతదాన్ని **destroy** చేసి కొత్తది **create** చేయాలని plan చేస్తుంది. Model files నిండా ఉన్న bucket అయితే? ఘోరం.

---

## 6. Remote Backends & State Locking {#6-remote-backends--state-locking}

> **ఒక్క మాటలో:** State file ని మీ laptop లో కాదు, అందరికీ ఉన్న storage లో ఉంచండి. ఒకేసారి ఒక్కరే మార్చేలా lock పెట్టండి.

మామూలుగా state మీ laptop లో ఒక file గా ఉంటుంది. ఒక్కరే నేర్చుకుంటుంటే సరే. Team కి అస్సలు కుదరదు. ముగ్గురి దగ్గర మూడు state files ఉంటే మూడు వేర్వేరు నిజాలు. ఇద్దరు ఒకేసారి `terraform apply` చేస్తే state పాడవుతుంది. File పోతే map పోయినట్టే.

**Remote backend** అంటే state ని అందరూ చేరుకోగలిగే ఒకే చోట పెట్టడం. ఎక్కువమంది వాడేవి: AWS S3, Google Cloud Storage, Azure Blob Storage, Terraform Cloud.

ఇలా రాస్తారు:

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

State ని S3 bucket లో ఈ path లో పెట్టమని. `encrypt = true` అంటే encrypt చేసి దాచడం. `use_lockfile = true` అంటే locking on చేయడం.

**State locking:** ఒకే state మీద ఇద్దరు ఒకేసారి పని చేయకుండా ఆపడం. `terraform apply` ముందు lock తీసుకుంటుంది. ఇంకెవరి దగ్గరో lock ఉంటే, ఆగుతుంది లేదా ఎవరి దగ్గర ఉందో చెప్పి fail అవుతుంది. పని అయ్యాక lock వదిలేస్తుంది.

S3 లో ఇప్పుడు Terraform, state file పక్కనే ఒక చిన్న `.tflock` file రాస్తుంది. ఒక్కసారి ఒక్కరే ఆ file తయారుచేయగలరు. పాత projects లో lock కోసం విడి **DynamoDB table** (`dynamodb_table = "..."`) కనిపిస్తుంది, అది ఇప్పుడు పాత పద్ధతి, `use_lockfile` వాడండి. GCS లో, HCP Terraform (పాత పేరు Terraform Cloud) లో locking లోపలే ఉంటుంది.

Train లో bathroom తలుపు మీద "occupied" గుర్తు లాంటిది: ముందు వెళ్లినవాళ్లు తిప్పుతారు, మిగతావాళ్లు ఆగుతారు.

```text
$ terraform apply
Error: Error acquiring the state lock
Lock Info:
  Who:       ci-runner@github-actions
  Operation: OperationTypeApply
  Created:   2026-03-14 09:21:07 UTC
```

**State files ని ఎలా విడదీయాలి?** Rule: కలిసి మారేవి, పాడైతే ఒకే స్థాయిలో నష్టం చేసేవి కలిపి ఉండాలి. Networking, ML training రెండూ ఒకే state లో ఉంటే, network లో చిన్న మార్పుకి కూడా ML మొత్తం తెరవాలి.

మామూలు పద్ధతి: ఒక్కో environment లో ఒక్కో భాగానికి ఒక state: `production/networking/terraform.tfstate`, `production/ml-platform/terraform.tfstate`, `staging/networking/terraform.tfstate`. అప్పుడు ML team పొరపాటున network ని పడగొట్టలేదు. Ship లో గదులు విడివిడిగా ఉన్నట్టు, ఒకదాంట్లో నీళ్లు వచ్చినా మొత్తం మునగదు.

**State security:** లోపల రహస్యాలు స్పష్టంగా ఉంటాయి కాబట్టి, అవసరమైన engineers కి, CI/CD కి మాత్రమే access ఇవ్వండి. Bucket versioning పెట్టండి (పాడైతే వెనక్కి వెళ్లొచ్చు). Encryption పెట్టండి. Public access పూర్తిగా ఆపండి.

---

## 7. Terraform Modules & Reusability {#7-terraform-modules--reusability}

> **ఒక్క మాటలో:** Module అంటే infrastructure కి function లాంటిది. ఒకసారి రాసి, వేరే వేరే inputs తో పిలవండి.

Code పెరిగేకొద్దీ ఒకే pattern మళ్లీ మళ్లీ రాస్తారు. ప్రతి కొత్త ML environment కి VPC, subnets, security groups, IAM roles, EFS, EKS cluster, node groups, namespaces, అన్నీ అదే తీరు, పేర్లు, sizes మాత్రం వేరు. ప్రతిసారీ మొదటి నుంచి రాస్తే విసుగు, తప్పులు. ఒక మెరుగుదల చేయాలంటే పదుల చోట్ల మార్చాలి.

**Module** అంటే ఒక pattern ని ఒక folder లో పెట్టి, కావాల్సినప్పుడల్లా వేరు వేరు inputs తో పిలవడం. Programming లో function లాంటిది: inputs (parameters), లోపల పని (resources), outputs (return values). ఒకే ఇడ్లీ పాత్ర, ఎన్నిసార్లు పిండి పోసినా అదే ఆకారం.

`modules/ml-training-cluster/` అనే folder అనుకోండి. లోపల:

`main.tf`: తయారయ్యే resources అన్నీ: EKS cluster, node groups, IAM roles, security groups.

`variables.tf`: module తీసుకునే inputs:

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

`outputs.tf`: తయారయ్యాక module బయటికి ఇచ్చేవి:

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

ఇప్పుడు దీన్ని పిలవడం:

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

ఒకే module నుంచి రెండు clusters, sizes, పేర్లు పూర్తిగా వేరు. ఎలా కట్టాలి, ఏ roles, ఏ security అన్నది ఒక్కచోటే రాసి ఉంది.

**Modules ఎక్కడి నుంచి?** పైన చూపించినట్టు local folder, Terraform public registry (ఉదా. EKS కి చాలామంది వాడే `terraform-aws-modules/eks/aws`), private registry, Git, S3. Public వి community బాగా test చేసినవి. Private Git లో మీ company modules ని బయటికి చూపకుండా పంచుకోవచ్చు.

**Version fix చేయండి:** Git నుంచి తెస్తే, ఒక tag తో:

```hcl
module "ml_cluster" {
  source  = "git::https://github.com/myorg/terraform-modules.git//ml-cluster?ref=v2.3.0"
}
```

లేకపోతే module లో ఎవరో చేసిన మార్పు, మీకు తెలియకుండానే మీ infrastructure ని మార్చేస్తుంది. Version ని మీరే, తెలిసి, ముందు staging లో test చేసి మార్చండి.

**Modules లోపల modules:** పెద్ద `ml-environment` module లోపల `networking`, `compute-cluster`, `storage` modules ని పిలవొచ్చు. చిన్న ముక్కలతో పెద్దది కట్టడం.

---

## 8. Variable & Output Management {#8-variable--output-management}

> **ఒక్క మాటలో:** Variables అంటే మీరు లోపలికి ఇచ్చేవి, outputs అంటే మీకు తిరిగి వచ్చేవి.

Variables అంటే మీ Terraform code కి లోపలికి ఇచ్చేవి. Outputs అంటే తయారయ్యాక బయటికి ఇచ్చేవి, వేరే code కి లేదా మనుషులకి.

**Input variables** `variable` block తో:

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

ఇందులో నాలుగు విషయాలు: `description` ఎప్పుడూ రాయండి, ఇది దేనికో చెప్తుంది. `type` సరైన రకం value వచ్చేలా చూస్తుంది: string, number, bool, list, map, object. `default` ఉంటే ఇవ్వకపోయినా పర్వాలేదు. `validation` మీ rules ని check చేస్తుంది, ఇక్కడ GPU machines మాత్రమే ఒప్పుకుంటుంది.

**Values ఎక్కడి నుంచి వస్తాయి?** పైన ఉన్నది గెలుస్తుంది:

| Priority | ఎక్కడి నుంచి | Example |
|---|---|---|
| 1 (అన్నిటికంటే పైన) | Command line లో `-var`, `-var-file` | `terraform apply -var="instance_type=p3.2xlarge"` |
| 2 | `*.auto.tfvars` files (తమంతట తామే load) | `gpu.auto.tfvars` |
| 3 | `terraform.tfvars` (తనంతట తానే load) | `instance_type = "g4dn.xlarge"` |
| 4 | `TF_VAR_` తో మొదలయ్యే environment variables | `TF_VAR_instance_type=p3.2xlarge` |
| 5 (అన్నిటికంటే కింద) | Variable లో రాసిన `default` | `default = "g4dn.xlarge"` |

ఎక్కడా దొరకకపోతే Terraform మిమ్మల్ని అడుగుతుంది (CI లో అయితే fail అవుతుంది). మామూలుగా environment కి తగ్గ values ని `.tfvars` files లో, అందరికీ సరిపోయేవాటిని default లో పెడతారు.

**tfvars files:** ఒక్కో environment కి ఒకటి. `production.tfvars` లో పెద్ద machines, ఎక్కువ copies. `staging.tfvars` లో చిన్నవి. నడిపేటప్పుడు సరైనది ఇవ్వండి: `terraform apply -var-file=production.tfvars`.

**Sensitive variables:** రహస్యాలకి `sensitive = true` పెట్టండి:

```hcl
variable "database_password" {
  description = "Master password for the RDS instance"
  type        = string
  sensitive   = true
}
```

అప్పుడు plan లో, logs లో ఆ value కనిపించదు. కానీ state file లో మాత్రం **ఇంకా స్పష్టంగానే ఉంటుంది**. Screen మీద మాత్రమే దాస్తుంది.

ఇంకా మంచి దారి: passwords ని Terraform లోకి తేకుండా ఉండటం. ఉదాహరణకి AWS database కి password ని AWS ఏ తయారుచేసి Secrets Manager లో దాచేలా చెప్పొచ్చు (`aws_db_instance` లో `manage_master_user_password = true`). కొత్త Terraform లో **ephemeral** values, **write-only** arguments కూడా ఉన్నాయి: apply సమయంలో వాడతారు, state లో ఎప్పుడూ రాయరు. Secrets గురించి Week 5 Security & Governance page లో లోతుగా.

**Output values** `output` block తో:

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

దేనికి? Module నుంచి పిలిచినవాళ్లకి సమాచారం ఇవ్వడానికి. నడిపినవాళ్లకి పనికొచ్చేది చూపించడానికి (ఎలా connect అవ్వాలి లాంటివి). ఒక module output ని ఇంకో module input గా ఇవ్వడానికి.

**పెద్ద variables:** ML infrastructure లో ఒక్కో value కాకుండా, కొన్ని కలిపి ఇవ్వాల్సి వస్తుంది:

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

ఇప్పుడు ఎన్ని node groups కావాలన్నా, ఒక్కోదాని వివరాలతో ఒకే map లో ఇవ్వొచ్చు.

---

## 9. Workspaces for Environment Isolation {#9-workspaces-for-environment-isolation}

> **ఒక్క మాటలో:** Workspace అంటే అదే code కి ఇంకో state copy. కొద్దిరోజుల test copies కి బాగుంటుంది. నిజమైన environments కి వేరే folders safe.

**Workspace** అంటే ఒకే code తో, విడివిడిగా ఉండే చాలా state files. Dev కి ఒకటి, staging కి ఒకటి, production కి ఒకటి. ఒకే notebook లో వేరు వేరు sections లాగా.

మొదట అందరూ `default` workspace లో ఉంటారు. `terraform workspace new staging` తో కొత్తది, `terraform workspace select production` తో మారడం. ఇప్పుడు ఎందులో ఉన్నారో code లో `terraform.workspace` చెప్తుంది, దాన్ని బట్టి values మార్చొచ్చు.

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

ఏ workspace లో ఉంటే దానికి తగ్గ machine తనే ఎంచుకుంటుంది.

సింపుల్ గా ఉంది కదా. కానీ అన్నిచోట్లా సరిపోదు:

**ఎక్కడ బాగుంటుంది?** ఆకారం ఒకటే, size మాత్రమే వేరైన environments కి. కొద్దిసేపటి testing కి: ఒక PR కోసం workspace చేసి, test చేసి, తీసేయొచ్చు.

**ఎక్కడ బాగోదు?** Environments ఆకారమే వేరైతే. Production లో చాలా regions, multi-AZ databases, WAF, compliance settings ఉంటాయి, staging లో ఉండవు. అంతా `if terraform.workspace == "production"` లాంటి conditions తో రాస్తే చదవలేనంత గందరగోళం.

**ఇంకో దారి, ఒక్కో environment కి ఒక్కో folder:** `environments/production/main.tf`, `environments/staging/main.tf`. Modules అవే, కానీ config, state పూర్తిగా వేరు. కొంచెం ఎక్కువ రాయాలి, కానీ స్పష్టంగా ఉంటుంది, staging అనుకుని production ని మార్చే ప్రమాదం తక్కువ. ఎప్పుడూ నడిచే నిజమైన environments కి మామూలుగా ఇదే మంచిది. Workspaces తాత్కాలికమైనవాటికి, దాదాపు ఒకేలా ఉన్నవాటికి.

---

## 10. Dependency Management in Terraform {#10-dependency-management-in-terraform}

> **ఒక్క మాటలో:** మీ code లో references చూసి, ఏది ముందు కట్టాలో Terraform తనే కనుక్కుంటుంది. దానికి కనిపించని సంబంధం ఉంటేనే మీరు చెప్పాలి.

ఏది ముందు, ఏది తర్వాత, ఏవి ఒకేసారి చేయొచ్చో Terraform ఒక graph (DAG) గీసి తెలుసుకుంటుంది. ఇల్లు కట్టేటప్పుడు పునాది ముందు, గోడలు తర్వాత, కానీ రెండు గదులకి రంగులు ఒకేసారి వేయొచ్చు.

**Implicit dependencies:** ఒక resource లో ఇంకోదాని value వాడితే తనే అర్థం చేసుకుంటుంది:

```hcl
resource "aws_subnet" "ml_subnet" {
  vpc_id = aws_vpc.main.id  # Reference to aws_vpc.main
  # ...
}
```

Subnet కి VPC ID కావాలి, కాబట్టి `aws_vpc.main` ముందు, `aws_subnet.ml_subnet` తర్వాత. మీరు విడిగా ఏమీ చెప్పలేదు. ఎప్పుడూ ఇదే మంచి పద్ధతి.

**Explicit dependencies:** సంబంధం ఉంది, కానీ code లో ఎక్కడా కనిపించదు. అప్పుడు `depends_on` తో చెప్పాలి. అరుదుగా అవసరం:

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

Node group code లో policy ని ఎక్కడా వాడలేదు. కానీ ఆ policy role కి తగిలేదాకా nodes సరిగ్గా పనిచేయవు. `depends_on` ఆ విషయం Terraform కి చెప్తుంది.

**ML infrastructure లో మామూలు వరుస:** VPC → Subnets → Security Groups → EKS Cluster → Node Groups → Kubernetes Namespaces → Helm Releases → Kubernetes ConfigMaps. మీరు values ని సరిగ్గా వాడితే Terraform దీన్ని తనే చూసుకుంటుంది.

**ఒకేసారి చేయడం:** సంబంధం లేనివాటిని ఒకేసారి తయారుచేస్తుంది. అందుకే వందల resources ఉన్నా అనుకున్నంత సమయం పట్టదు.

**`-parallelism` flag** ఒకేసారి ఎన్ని చేయాలో చెప్తుంది. మామూలుగా 10. పెద్ద infrastructure కి పెంచితే fast. API "చాలా ఎక్కువ requests" అని ఆపుతుంటే తగ్గించండి.

**Circular dependencies:** A కి B కావాలి, B కి A కావాలి. Terraform plan చేయనంటుంది. "Job కి experience కావాలి, experience కి job కావాలి" లాంటిది. ఇది ఎప్పుడూ design తప్పు. మధ్యలో ఇంకో resource పెట్టి, లేదా వాడే తీరు మార్చి, ఆ వలయాన్ని విడదీయండి.

---

## 11. DRY Infrastructure Patterns {#11-dry-infrastructure-patterns}

> **ఒక్క మాటలో:** ఒక్కోటి ఒకసారి రాసి మళ్లీ వాడండి, కానీ ఎవరికీ అర్థం కానంతగా కాదు.

**DRY** అంటే Don't Repeat Yourself. ఒక విషయం ఒక్కచోటే రాసి ఉండాలి. మార్చాలంటే అక్కడ ఒక్కచోట మారిస్తే చాలు.

Infrastructure లో మళ్లీ మళ్లీ రాయడం ప్రమాదం. ఒకే security rule 15 చోట్ల ఉందనుకోండి. మార్చాల్సి వచ్చింది, 14 మార్చారు, ఒకటి మర్చిపోయారు. ఆ ఒక్క కిటికీ తెరిచే ఉంది, audit లో లేదా దొంగ వచ్చాక తెలుస్తుంది.

**Modules** ముఖ్యమైన DRY పద్ధతి, పైన చూశాం.

**Locals** ఒకే config లోపల వాడటానికి. ప్రతి resource కి అవే tags రాయడం బదులు:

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

Tags `locals` లో ఒక్కసారే. అందరూ వాడతారు. కొత్త tag కావాలంటే ఒక్కచోట కలిపితే చాలు.

**`for_each`, `count`:** దాదాపు ఒకేలాంటివి చాలా కావాలంటే, block copy చేయకుండా:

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

ఒకే block నుంచి మూడు namespaces. ఇంకోటి కావాలంటే `ml_namespaces` లో ఒక line కలపండి.

**చిన్నవి కలిపి పెద్దది:** అన్నీ చేసే ఒక రాక్షస module, నిండా conditions తో, వద్దు. ఒక్కో పని బాగా చేసే చిన్న modules రాసి కలపండి. Lego ముక్కల లాగా.

**అతి చేయకండి:** DRY అంటే ఏ పోలికా ఉండకూడదని కాదు. రెండుసార్లే వచ్చింది, రేపు రెండూ వేరైపోవచ్చు అనుకుంటే, దానికి module చేయడం వల్ల లాభం కంటే గందరగోళమే ఎక్కువ. నిజంగా మళ్లీ మళ్లీ వచ్చేవి, కలిసి మారేవి అయితేనే చేయండి.

---

## 12. Provisioners & When to Avoid Them {#12-provisioners--when-to-avoid-them}

> **ఒక్క మాటలో:** Server తయారవ్వగానే దాని మీద scripts run చేసేవే provisioners. సులువుగా పాడవుతాయి. బదులుగా రెడీ image, లేదా startup script వాడండి.

**Provisioner** అంటే resource తయారయ్యాక దాని మీద script నడపడం. మూడు రకాలు: `local-exec` Terraform నడుస్తున్న machine లోనే command నడుపుతుంది. `remote-exec` కొత్త machine లోకి (SSH లేదా WinRM తో) వెళ్లి నడుపుతుంది. `file` అక్కడికి files copy చేస్తుంది.

ముందు ఎందుకు ఆశగా అనిపిస్తాయో చూద్దాం. EC2 instance చేశారు, దాంట్లో software install చేయాలి. మొదట తట్టే దారి:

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

పనిచేస్తున్నట్టే ఉంటుంది. కానీ సమస్యలు ఇవి:

**Idempotency పోతుంది:** Script మధ్యలో fail అయితే (network పోయింది, package server లేదు), Terraform ఆ instance ని "tainted" అని గుర్తుపెట్టి, తర్వాత apply లో పూర్తిగా తీసేసి మళ్లీ చేస్తుంది. Script fail అయిన ప్రతిసారీ server పోతుంది.

**Declarative పోతుంది:** Script ఏం install చేసిందో Terraform కి తెలియదు, state లో ఉండదు. Plan లో కనిపించదు. రేపు instance మళ్లీ తయారైతే, script ఇంకోలా నడవొచ్చు.

**SSH కావాలి:** CI/CD కి ఆ machine లోకి వెళ్లే keys, network దారి ఇవ్వాలి. పని ఎక్కువ, security risk కూడా.

**Slow, పెళుసు:** Install అయ్యేదాకా ఆగాలి. ఎక్కడో ఒక package server పనిచేయకపోతే మొత్తం apply fail.

**బదులుగా ఏం వాడాలి?**

- **cloud-init user data:** Machine మొదటిసారి on అయినప్పుడు తనే నడుపుకునే script. Terraform connect అవ్వక్కర్లేదు.
- **ముందే తయారుచేసిన AMI:** Packer తో software అంతా install చేసిన image చేసి, Terraform దాని నుంచి machines మొదలుపెడుతుంది. Fast, నమ్మకం, versions ఉంటాయి. ఇంటికొచ్చి వండటం కాదు, రెడీ parcel తెచ్చినట్టు.
- **ఎప్పుడూ settings చూసుకోవాలంటే:** Ansible, Chef, Puppet. వాటి పనే అది.

**ఎప్పుడు పర్వాలేదు?** పూర్తిగా నిషేధం కాదు. Resource తయారయ్యాక ఎక్కడో register చేయడానికి API పిలవాలి, వేరే దారి లేదు, అప్పుడు `local-exec` సరే. కానీ ఎప్పుడూ **చివరి దారి**, మిగతావి ఎందుకు కుదరలేదో మీరు చెప్పగలగాలి.

---

## 13. Terraform Plan & Apply Workflow {#13-terraform-plan--apply-workflow}

> **ఒక్క మాటలో:** ఒకసారి `init`, చూడటానికి `plan`, దాన్ని జాగ్రత్తగా చదవండి, తర్వాత `apply`. చదవడం మాత్రం ఎప్పుడూ వదలకండి.

రోజూ Terraform తో పని చేసే తీరు ఇదే. ఏ దశలో ఏం జరుగుతుందో తెలిస్తేనే production లో safe.

**`terraform init`:** ఏ folder లోనైనా మొదటి command. Providers, modules download చేసి, backend కి connect అవుతుంది. కొత్త provider, module కలిపినా, versions లేదా backend మార్చినా మళ్లీ నడపాలి. ఎన్నిసార్లు నడిపినా infrastructure మారదు.

**`terraform validate`:** Code సరిగ్గా రాశారా? కావాల్సినవన్నీ ఇచ్చారా, types సరైనవా? Cloud తో మాట్లాడదు. చాలా fast, ప్రతి PR లో నడపొచ్చు.

**`terraform plan`:** అసలు విషయం. కావాల్సినది, ఉన్నది పోల్చి, ఏం చేయబోతోందో చూపిస్తుంది. నాలుగు గుర్తులు: create (green +), అక్కడే మార్చడం (yellow ~), destroy (red -), తీసేసి మళ్లీ చేయడం (-/+).

**Plan ని జాగ్రత్తగా చదవడం మీరు అలవాటు చేసుకోవాల్సిన అతి ముఖ్యమైన విషయం.** Apply ముందు జవాబు చెప్పగలగాలి: ఎన్ని తయారవుతున్నాయి, మారుతున్నాయి, పోతున్నాయి? మారేవి మీరు అనుకున్నవేనా? అనుకోని destroy ఉందా? ముఖ్యంగా `-/+` కనిపిస్తే ఆగండి: ఆ resource delete అయి మళ్లీ తయారవుతుంది, app ఆగొచ్చు, లోపలి data పోవచ్చు. Bank form మీద సంతకం పెట్టే ముందు చదివినట్టు.

ముఖ్యమైన మార్పులకి plan ని file లో save చేయండి: `terraform plan -out=plan.tfplan`. అప్పుడు మీరు చూసిందే apply అవుతుంది, మధ్యలో ఏదీ దూరదు.

**`terraform apply`:** మార్పులు చేస్తుంది. Plan file ఇవ్వకపోతే మళ్లీ plan చేసి, చూపించి, "yes" అడుగుతుంది. `terraform apply plan.tfplan` అంటే ఆ plan ని సరిగ్గా అలాగే చేస్తుంది, మళ్లీ అడగదు. CI/CD కి ఇదే మంచిది: ఒక దశలో plan, మనిషి review, తర్వాత దశలో apply.

మధ్యలో fail అయినా కంగారు పడకండి. ప్రతి resource అయ్యాక state లో రాసుకుంటుంది, మళ్లీ నడిపితే ఆగిన చోటి నుంచి కొనసాగుతుంది.

**`terraform destroy`:** State లో ఉన్నవన్నీ తీసేస్తుంది. Production లో చాలా ప్రమాదం. ఒక్కదాన్ని మాత్రమే తీయాలంటే, మామూలు దారి: దాన్ని code లోంచి తీసేసి `apply` కొట్టండి.

**`-target` flag:** ఒక్క resource, దానికి కావాల్సినవి మాత్రమే. Debugging లో, emergency లో పనికొస్తుంది. రోజూ వాడుతుంటే, మీ code సరిగ్గా విడదీయలేదని అర్థం.

---

## 14. Infrastructure Versioning Strategy {#14-infrastructure-versioning-strategy}

> **ఒక్క మాటలో:** మీ modules కి version numbers ఇవ్వండి, Terraform, providers versions fix చేయండి. అప్పుడు చెప్పకుండా ఏదీ మారదు.

Git లో పెడితే సరిపోదు. ఏ version అయినా అర్థం చేసుకోగలగాలి, మళ్లీ తయారుచేయగలగాలి, వెనక్కి వెళ్లగలగాలి.

**Modules కి semantic versioning:**

- Patch (1.0.0 → 1.0.1): bug fix, వాడేవాళ్లు ఏమీ మార్చక్కర్లేదు.
- Minor (1.0.0 → 1.1.0): కొత్త feature, పాతవి అలాగే పనిచేస్తాయి.
- Major (1.0.0 → 2.0.0): పాతవి పాడవుతాయి, వాడేవాళ్లు తమ code మార్చాలి.

Git లో tags పెట్టి, module source లో ఆ tag వాడండి.

**Provider versions fix చేయండి:** `version = "~> 5.0"` అంటే 5.0.0 లేదా పైన, కానీ 6.0.0 కంటే తక్కువ. చిన్న updates వస్తాయి, పెద్ద మార్పు మీకు తెలియకుండా రాదు. Version ఏమీ రాయకపోతే ఏ రోజైనా ఆశ్చర్యం ఎదురవ్వొచ్చు. Update చేయాలంటే తెలిసి, staging లో test చేసి చేయండి. Terraform తనే తయారుచేసే `.terraform.lock.hcl` file ని కూడా Git లో commit చేయండి. అందులో సరిగ్గా ఏ versions వాడారో ఉంటుంది, కాబట్టి team అంతా అవే వాడతారు.

**Terraform version కూడా:** `.terraform-version` file (`tfenv` అనే tool వాడుతుంది) లేదా `required_version` లో. Team లో ఒక్కొక్కరి దగ్గర ఒక్కో version ఉంటే తేడాలు వస్తాయి.

**పెద్ద మార్పులు app code లాగే వెళ్లాలి:** Branch, pull request, CI లో `terraform plan`, ఆ output PR లో కనిపించాలి, review, merge. Code చూస్తే ఏం రాశారో తెలుస్తుంది, plan చూస్తే **నిజంగా ఏం జరుగుతుందో** తెలుస్తుంది.

**Tags పెట్టండి:** ప్రతి resource మీద కనీసం: ఏ Terraform code దీన్ని చూసుకుంటుంది, ఏ environment, ఏ team, ఏ Git repo, ఏ commit. Cloud console లో ఏదైనా చూసి "ఇది ఎవరిది?" అనే ప్రశ్నకి వెంటనే జవాబు. ఖర్చు ఎవరిదో కూడా తెలుస్తుంది. School bags మీద పిల్లల పేర్లు రాసినట్టు.

**State versioning:** S3 bucket లో versioning పెట్టండి. State పాడైతే ముందు version కి వెళ్లొచ్చు. చాలా teams ని ఘోర ప్రమాదం నుంచి కాపాడింది ఇదే.

---

## 15. Managing Multi-Environment Infrastructure {#15-managing-multi-environment-infrastructure}

> **ఒక్క మాటలో:** అన్ని environments కి అవే modules, వేరే sizes, పూర్తిగా వేరే state. మార్పులు ముందు development కి, చివర్లో production కి.

Terraform లో ఎక్కువ కష్టాలు ఇక్కడే వస్తాయి. సరిగ్గా చేస్తే ప్రశాంతం, లేకపోతే రోజూ మంటలు ఆర్పడమే.

ఒక చిక్కు ఉంది. Environments **ఒకేలా** ఉండాలి, లేకపోతే staging లో test చేసి ఏం లాభం? కానీ **వేరుగా** కూడా ఉండాలి: dev కి production అంత పెద్ద machines దండగ, staging లో తప్పు production ని తాకకూడదు.

**ఒక్కో environment కి ఒక్కో folder** అన్నిటికంటే స్పష్టమైనది, safe అయినది:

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

ప్రతి folder లో తన సొంత `main.tf` (అవే modules ని తనకి తగ్గ inputs తో పిలుస్తుంది), `backend.tf` (state ఎక్కడో), `terraform.tfvars` (values). State, backend, apply అన్నీ పూర్తిగా వేరు.

**తేడాలన్నీ `terraform.tfvars` లో:**

- Production: `node_count = 20`, `instance_type = "p3.2xlarge"`, `enable_multi_az = true`.
- Staging: `node_count = 5`, `instance_type = "g4dn.xlarge"`, `enable_multi_az = false`.
- Development: `node_count = 2`, `instance_type = "t3.large"`, `enable_multi_az = false`.

మూడిటికీ అవే modules, అదే తీరు, size మాత్రమే వేరు.

**మార్పులు వెళ్లే దారి:** ఎప్పుడూ development → staging → production. నేరుగా production కి ఎప్పుడూ కాదు. CI/CD ఈ rule ని అమలు చేస్తుంది. Merge అవ్వగానే అన్ని environments కి `terraform plan` నడుస్తుంది, dev కి తనే apply అవ్వొచ్చు. Staging కి ఒక మనిషి ఒప్పుకోవాలి. Production కి ఇంకా గట్టి approval, ఒక్కోసారి staging తర్వాత కొంత సమయం ఆగాలి అనే rule కూడా.

**Accounts వేరు చేయండి:** నిజమైన production కి, ఒకే account లో వేరు state కాదు, పూర్తిగా **వేరే cloud account** ఆలోచించండి. Staging లో ఒక role దొంగల చేతికి చిక్కినా, ఇంకో account లో ఉన్న production ని తాకలేదు. ఒకే ఇంట్లో వేరే గది కాదు, వేరే ఇల్లు. AWS Organizations తో చాలా accounts చూసుకోవడం సాధ్యమే. Terraform code అదే, credentials మాత్రమే వేరు.

---

## 16. Terraform Security Best Practices {#16-terraform-security-best-practices}

> **ఒక్క మాటలో:** Code లో secrets వద్దు, తక్కువ permissions, ప్రతి plan కి review, తప్పులకి automatic scan.

Terraform production ని తయారుచేయగలదు, పూర్తిగా తీసేయగలదు. అంత శక్తి ఉన్నదాన్ని జాగ్రత్తగా వాడాలి.

**Credentials ని files లో ఎప్పుడూ రాయకండి.** ఎక్కువమంది చేసే, అతి ప్రమాదకరమైన తప్పు ఇది. AWS keys, passwords, tokens ని .tf లేదా .tfvars లో పెడితే అవి Git లోకి వెళ్తాయి, అక్కడి నుంచి ఎప్పటికీ పోవు. Environment variables, IAM roles, OIDC, లేదా secrets manager వాడండి.

**State file ని కాపాడండి.** అందులో రహస్యాలు స్పష్టంగా ఉంటాయి. అవసరమైనవాళ్లకే access, encryption, versioning. Git లో ఎప్పుడూ వద్దు: `.gitignore` లో `*.tfstate`, `*.tfstate.*` పెట్టండి.

**Terraform కి కూడా తక్కువ permissions.** తను చూసుకునేవాటికి కావాల్సినవి మాత్రమే. Billing, root account అక్కర్లేదు. Production కి పాతకాలపు long-lived keys కాకుండా OIDC తో కొద్దిసేపటి credentials.

**CI/CD ని కాపాడండి.** Terraform apply చేసే pipeline చేతికి చిక్కితే, మొత్తం cloud చిక్కినట్టే. Apply ముందు PR review తప్పనిసరి చేయండి, static keys బదులు OIDC వాడండి, plan ఎక్కడైనా నడవొచ్చు కానీ apply మాత్రం protected branches నుంచే.

**Policy ని code గా (Sentinel, OPA):** Company rules ని apply ముందే automatic గా check చేయొచ్చు: "port 22 ప్రపంచం మొత్తానికి (0.0.0.0/0) తెరవకూడదు", "ప్రతి S3 bucket encrypt అయి ఉండాలి", "RDS public గా ఉండకూడదు". తప్పితే ఆగిపోతుంది. మనిషి కళ్లు ప్రతిసారీ పట్టుకుంటాయని నమ్మడం కంటే ఇది మంచిది. Sentinel Terraform Cloud/Enterprise లో ఉంటుంది.

**ప్రతి PR లో plan:** CI లో `terraform plan` నడిపి, output ని PR లో comment గా పెట్టండి. Reviewers code ఒక్కటే కాదు, plan చూడాలి. ఒక line మార్పు పెద్ద భూకంపం తేవొచ్చు. Production database మీద `-/+ destroy and recreate` కనిపిస్తే వెంటనే అలారం మోగాలి.

**Apply లన్నీ రాసి ఉంచండి:** ఎవరు, ఎప్పుడు, ఏ plan, ఏమైంది. CI/CD లో అయితే logs లో ఉంటుంది. చేత్తో నడిపితే, log చేసే ఒక చిన్న script వాడండి. State versions తో కలిపితే, ప్రతి మార్పుకి పూర్తి చరిత్ర.

**Code ని scan చేయండి:** **Checkov**, **Trivy** (పాత `tfsec` checks ఇప్పుడు ఇందులోనే), **Terrascan** లాంటివి apply ముందే తప్పులు పట్టుకుంటాయి: logging లేని S3, మరీ తెరిచి ఉన్న security groups, encrypt చేయని EBS, private గా ఉండాల్సినవి public గా ఉండటం. CI లో `terraform validate` పక్కనే నడపండి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **IaC principles** | Infrastructure Git లో: మళ్లీ చేయొచ్చు, review చేయొచ్చు, తిరిగి కట్టొచ్చు |
| **Declarative** | ఏం కావాలో చెప్పండి, steps Terraform చూసుకుంటుంది |
| **Architecture** | Core + providers + resources + data sources + state |
| **State** | Terraform జ్ఞాపకం. రహస్యంలా కాపాడండి |
| **Remote backends and locking** | S3/GCS లో అందరికీ ఒకే state, ఒక్కసారి ఒక్క apply కోసం locks |
| **Modules** | Infrastructure కి "functions", versions fix చేసి |
| **Variables and outputs** | మీ config లోపలికి వెళ్లేవి, బయటికి వచ్చేవి |
| **Workspaces vs directories** | తాత్కాలికం, దాదాపు ఒకటే అయితే workspaces. నిజమైనవాటికి folders |
| **Dependencies** | Values వాడితే వరుస తనే వస్తుంది. `depends_on` అవసరమైతేనే |
| **DRY** | Modules, locals, `for_each`, కానీ అతి చేయకుండా |
| **Provisioners** | చివరి దారి. ముందే చేసిన images, cloud-init మంచివి |
| **Plan and apply** | Plan ని ఎప్పుడూ చదవండి. CI లో save చేసిన plan నే apply చేయండి |
| **Versioning** | Terraform, providers, modules versions fix చేయండి, resources కి tags |
| **Multi-environment** | అవే modules, వేరే values, వేరే state (వీలైతే వేరే accounts) |
| **Security** | Code లో రహస్యాలు వద్దు, తక్కువ permissions, OIDC, policy checks, scanning |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **infrastructure కూడా code ఏ.** App code ని బాగుచేసే version control, review, testing, చిన్న ముక్కలు, తక్కువ permissions అన్నీ ఇక్కడ కూడా అంతే వర్తిస్తాయి.

తర్వాత **Configuration Management With Ansible** లో machines **లోపలికి** చూద్దాం: Terraform servers తయారుచేసింది. Packages install చేసేది, config files రాసేది, నలభై servers ని ఒకేలా ఉంచేది ఎవరు?
