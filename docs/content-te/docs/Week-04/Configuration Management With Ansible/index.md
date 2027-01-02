---
title: "Configuration Management With Ansible"
description: "చాలా servers ని Ansible తో ఒకేలా సెట్ చేయడం: inventory, playbooks, roles, secrets, జాగ్రత్తగా rollouts, Terraform తో కలిపి ఎప్పుడు వాడాలి."
weight: 15
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Terraform మీ servers కట్టేసింది. అవి నడుస్తున్నాయి, కానీ **ఖాళీగా** ఉన్నాయి. ఎవరో ఒకరు users తయారుచేయాలి, packages install చేయాలి, config files రాయాలి, services మొదలుపెట్టాలి. ఒక server అయితే చేతితో చేయొచ్చు. నలభై అయితే చేయలేరు, నలభై సార్లూ ఒకేలా అయితే అసలు చేయలేరు.

ఈ పని **Ansible** చేస్తుంది. Server ఎలా ఉండాలో సింపుల్ file లో రాస్తే, Ansible అన్ని machines ని ఒకేసారి అలా చేస్తుంది.

కొత్త ఇంట్లోకి మారడం ఊహించుకోండి. **Terraform అంటే ఇల్లు కట్టే company**: గోడలు, పైకప్పు కడుతుంది. **Ansible సామాన్లు సర్దుతుంది**: మంచాలు, లైట్లు, తలుపు మీద పేరు. ఎలా సర్దాలో రాసి పెట్టుకుంటే, తర్వాతి ఇల్లు కూడా సరిగ్గా అలాగే ఉంటుంది.

| | Terraform | Ansible |
|---|---|---|
| **దేనికి మంచిది** | కొత్తవి తయారుచేయడం: networks, servers, clusters | Machine **లోపల** అన్నీ సెట్ చేయడం |
| **గుర్తుపెట్టుకుంటుందా** | అవును, state file లో | లేదు, ప్రతిసారీ machine ని చూస్తుంది |
| **దేనితో మాట్లాడుతుంది** | Cloud API | Machine తోనే, మామూలుగా SSH ద్వారా |
| **ఉదాహరణ** | "నాకు 4 servers కావాలి" | "ఒక్కోదానిలో Docker, ఈ config file ఉండాలి" |

> **Kubernetes ఉండగా ఇది ఇంకా కావాలా?** ముందుకంటే తక్కువ, కానీ కావాలి. Kubernetes నడిచే machines ని ఎవరో ఒకరు సిద్ధం చేయాలి. మీ సొంత data centre లో GPU servers, virtual machines, edge devices తమంతట తామే సెట్ అవ్వవు. చాలా companies లో Kubernetes కి ఎప్పటికీ మారని వందల servers ఉన్నాయి. మీకు అవి ఎదురవుతాయి.

Ansible తో మొదలుపెట్టడం హాయిగా ఉండటానికి కారణం: **servers మీద ఏమీ install చేయక్కర్లేదు**. SSH, Python చాలు, అవి దాదాపు ఎప్పుడూ ముందే ఉంటాయి.

---

## 1. The Inventory: Which Machines? {#1-the-inventory-which-machines}

> **ఒక్క మాటలో:** మీ servers list, groups గా సర్దింది.

```yaml
# inventory.yml
all:
  children:
    model_servers:
      hosts:
        gpu-01.example.com:
        gpu-02.example.com:
      vars:
        model_port: 8000
    databases:
      hosts:
        db-01.example.com:
  vars:
    ansible_user: deploy
```

ఇప్పుడు "అన్ని model servers" అనొచ్చు, మళ్లీ పేర్లు type చేయక్కర్లేదు. ఏ file రాయకుండా ఒక్క command తో ప్రయత్నించండి:

```bash
ansible all -i inventory.yml -m ansible.builtin.ping                  # can I reach them?
ansible model_servers -i inventory.yml -a "df -h /"                   # how full are the disks?
```

ఇక్కడ `ping` అంటే network ping కాదు. Login అయ్యి, Python పనిచేస్తోందో చూస్తుంది. ప్రతి server నుంచి green `pong` వస్తే మీరు ready.

Cloud లో servers వస్తూ పోతూ ఉంటాయి, చేతితో రాసిన list తొందరగా తప్పవుతుంది. దీనికి **dynamic inventory**: Ansible ఇప్పటి list ని cloud నే అడుగుతుంది, ఉదాహరణకి "`role=model` tag ఉన్న servers అన్నీ".

---

## 2. Your First Playbook {#2-your-first-playbook}

> **ఒక్క మాటలో:** playbook అంటే tasks list. ఒక్కో task చేయాల్సిన పనిని కాదు, ఉండాల్సిన స్థితిని చెప్తుంది.

```yaml
# model-server.yml
- name: Prepare the model servers
  hosts: model_servers
  become: true                       # use administrator rights (sudo)
  tasks:
    - name: Base packages are installed
      ansible.builtin.apt:
        name: [curl, jq, python3-venv]
        state: present
        update_cache: true

    - name: The service has its own user
      ansible.builtin.user:
        name: modelsvc
        system: true
        shell: /usr/sbin/nologin

    - name: There's a folder for the models
      ansible.builtin.file:
        path: /srv/models
        state: directory
        owner: modelsvc
        mode: "0750"
```

```bash
ansible-playbook -i inventory.yml model-server.yml
```

Tasks పేర్లు గట్టిగా చదవండి. "Packages install చేయి" అని లేదు. "Packages **are installed**" అని ఉంది. ఇది style మాత్రమే కాదు. మీరు **ఫలితం** చెప్తారు, ఏం చేయాలో Ansible చూసుకుంటుంది. ఒక్కోసారి చేయాల్సింది ఏమీ ఉండకపోవచ్చు.

చివర్లో summary కనిపిస్తుంది:

```text
PLAY RECAP
gpu-01.example.com : ok=4  changed=3  unreachable=0  failed=0
gpu-02.example.com : ok=4  changed=0  unreachable=0  failed=0
```

మొదటి server లో మూడు మారాయి. రెండోది ముందే సరిగ్గా ఉంది. (నాలుగో `ok` అంటే, మొదలుపెట్టే ముందు Ansible machine గురించి వివరాలు పోగుచేయడం.)

---

## 3. Why You Can Run It Twice {#3-why-you-can-run-it-twice}

> **ఒక్క మాటలో:** మంచి playbook తప్పుగా ఉన్నవాటినే మారుస్తుంది. దీన్ని **idempotent** అంటారు.

Shell script తో పోల్చండి. ఈ line ఒక file కి setting కలుపుతుంది:

```bash
echo "vm.swappiness=10" >> /etc/sysctl.conf
```

ఐదుసార్లు run చేస్తే file లో ఐదుసార్లు ఉంటుంది. Ansible పద్ధతి వేరు: ముందు చూస్తుంది, తర్వాతే చేస్తుంది. Python లో ఆ ఆలోచన:

```python
def line_in_file(lines: list[str], key: str, wanted: str) -> bool:
    """Make sure there's exactly the line we want. Returns True if something was changed."""
    for i, line in enumerate(lines):
        if line.startswith(key + "="):
            if line == wanted:
                return False             # already correct: do nothing
            lines[i] = wanted
            return True
    lines.append(wanted)
    return True

config = ["vm.swappiness=60"]
for run in (1, 2, 3):
    print(run, "changed" if line_in_file(config, "vm.swappiness", "vm.swappiness=10") else "ok", config)
# 1 changed ['vm.swappiness=10']
# 2 ok ['vm.swappiness=10']
# 3 ok ['vm.swappiness=10']
```

దీనివల్ల ఒక అందమైన లాభం ఉంది. Playbook ని **రోజూ రాత్రి** run చేయొచ్చు. ఏమీ మారకపోతే ఏమీ జరగదు. ఎవరైనా చేతితో ఏదైనా మార్చి ఉంటే అది తిరిగి సరి అవుతుంది, report లో `changed=1` కనిపిస్తుంది. **Drift** ఇలాగే దొరుకుతుంది, అంటే నిజం మెల్లగా plan నుంచి దూరం జరగడం.

### The trap: `shell` and `command` {#the-trap-shell-and-command}

Ansible ఏ command నైనా run చేయగలదు, కొత్తవాళ్లు అన్నిటికీ అదే వాడతారు:

```yaml
- name: Download the model (bad)
  ansible.builtin.shell: huggingface-cli download Qwen/Qwen3-8B --local-dir /srv/models/qwen3

- name: Download the model (better)
  ansible.builtin.command:
    cmd: hf download Qwen/Qwen3-8B --local-dir /srv/models/qwen3
    creates: /srv/models/qwen3/config.json        # skip it, if this file is already there
```

Command ఏం చేస్తుందో Ansible కి తెలియదు, అందుకే ప్రతిసారీ run చేసి, ఎప్పుడూ "changed" అంటుంది. పని ముందే అయిపోయిందని `creates` చెప్తుంది. Rule: ముందు **module** ఉందేమో చూడండి (`apt`, `user`, `file`, `copy`, `systemd_service`). లేకపోతేనే `command` వాడండి.

---

## 4. Variables, Templates, and Handlers {#4-variables-templates-and-handlers}

> **ఒక్క మాటలో:** అన్ని environments కి ఒకే playbook, అవసరమైతేనే restart.

Test కి, production కి అదే file కావాలి, values మాత్రం వేరు. **Template** అంటే నింపాల్సిన ఖాళీలు ఉన్న file:

```ini
# templates/model-server.service.j2
[Unit]
Description=Model server ({{ env_name }})
After=network-online.target

[Service]
User=modelsvc
ExecStart=/srv/venv/bin/vllm serve /srv/models/{{ model_name }} --port {{ model_port }}
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```yaml
  tasks:
    - name: The service file is up to date
      ansible.builtin.template:
        src: model-server.service.j2
        dest: /etc/systemd/system/model-server.service
        mode: "0644"
      notify: Restart model server

    - name: The service runs, now and after a reboot
      ansible.builtin.systemd_service:
        name: model-server
        state: started
        enabled: true
        daemon_reload: true

  handlers:
    - name: Restart model server
      ansible.builtin.systemd_service:
        name: model-server
        state: restarted
        daemon_reload: true
```

**Handler** ఇందులో తెలివైన భాగం. అది చివర్లో, file **నిజంగా మారితేనే** నడుస్తుంది. Model server load అవ్వడానికి నిమిషాలు పడుతుంది, ఊరికే రోజూ రాత్రి restart చేయాలనుకోరు కదా.

Values inventory పక్కన files లో ఉంటాయి: group కి `group_vars/model_servers.yml`, ఒక్క machine కి `host_vars/gpu-01.example.com.yml`. ఎక్కువ ప్రత్యేకమైనది గెలుస్తుంది. "ఈ value ఎక్కడి నుంచి వచ్చింది?" అనిపిస్తే `ansible-inventory -i inventory.yml --host gpu-01.example.com` ఫలితం చూపిస్తుంది.

---

## 5. Roles: Don't Write Everything Twice {#5-roles-dont-write-everything-twice}

> **ఒక్క మాటలో:** role అంటే మళ్లీ వాడుకోగలిగే tasks, templates, default values ఉన్న package.

కొన్ని వారాల తర్వాత మీ playbook 400 lines అవుతుంది. దాన్ని **roles** గా విడగొట్టండి:

```text
site.yml
roles/
├── base/            users, packages, time, firewall
├── monitoring/      sends metrics to Prometheus
└── model_server/
    ├── defaults/main.yml      model_port: 8000
    ├── tasks/main.yml
    ├── handlers/main.yml
    └── templates/model-server.service.j2
```

```yaml
# site.yml
- name: Every server
  hosts: all
  become: true
  roles: [base, monitoring]

- name: Model servers
  hosts: model_servers
  become: true
  roles: [model_server]
```

ఇప్పుడు `site.yml` విషయసూచిక లా చదువుకోవచ్చు. కొత్త colleague కి మీ setup మొత్తం ఒక్క నిమిషంలో అర్థమవుతుంది. Role మీరే రాసే ముందు **Ansible Galaxy** చూడండి, అందరికీ అందుబాటులో ఉన్న ready-made roles అక్కడ ఉంటాయి. కానీ ముందు code చదవండి, version pin చేయండి. మీ servers అన్నిటి మీద administrator హక్కులు ఇస్తున్నారు మరి.

---

## 6. Secrets Don't Belong in Git {#6-secrets-dont-belong-in-git}

> **ఒక్క మాటలో:** Ansible Vault తో encrypt చేయండి, ఇంకా మేలు: secrets manager నుంచి తెచ్చుకోండి.

```bash
ansible-vault encrypt group_vars/all/secrets.yml        # the file is now unreadable without the password
ansible-playbook -i inventory.yml site.yml --ask-vault-pass
```

Encrypt అయిన file ని commit చేయొచ్చు. కానీ ఆ password ఎక్కడో ఒకచోట ఉండాలి, అది తెలిసిన ప్రతి ఒక్కరూ అన్నీ చదవగలరు. పెద్ద teams కి, playbook నడుస్తున్నప్పుడే secrets manager నుంచి తెచ్చుకోవడం మేలు, HashiCorp Vault లేదా మీ cloud లో ఉన్నది (Week 5).

జనం మర్చిపోయే ఇంకో leak ఉంది. Task fail అయితే Ansible దాని వివరాలు print చేస్తుంది, **values తో సహా**. Secrets వాడే tasks కి `no_log: true` పెట్టండి, లేకపోతే మీ database password అందరూ చదివేలా CI log లో ఉంటుంది.

---

## 7. Changing Production Without Fear {#7-changing-production-without-fear}

> **ఒక్క మాటలో:** ముందు చూడండి, తర్వాత కొన్ని machines, తర్వాత మిగతావి.

```bash
ansible-lint site.yml                                            # 1. typical mistakes
ansible-playbook -i inventory.yml site.yml --syntax-check        # 2. is it valid?
ansible-playbook -i inventory.yml site.yml --check --diff        # 3. what WOULD change?
ansible-playbook -i inventory.yml site.yml --limit gpu-01.example.com    # 4. one machine
ansible-playbook -i inventory.yml site.yml                       # 5. all of them
```

Number 3, Terraform `plan` లాంటిది. `--check` ఏమీ మార్చదు, `--diff` మారబోయే lines ని సరిగ్గా చూపిస్తుంది. కానీ ఇది perfect కాదు: ముందు task ఫలితం మీద ఆధారపడే task కి ఆ ఫలితం తెలియదు, ఎందుకంటే ముందుది నిజంగా నడవలేదు.

### One after the other {#one-after-the-other}

మామూలుగా Ansible ఒకేసారి చాలా machines మీద పనిచేస్తుంది. మీ కొత్త config తప్పైతే, ఒకేసారి అన్నిచోట్లా పాడవుతుంది. `serial` దాన్ని ఆపుతుంది:

```yaml
- name: Update the model servers
  hosts: model_servers
  become: true
  serial: [1, "25%"]                 # first one machine, then a quarter at a time
  max_fail_percentage: 0             # stop at the first failure
  roles: [model_server]
  post_tasks:
    - name: The model answers again
      ansible.builtin.uri:
        url: "http://localhost:{{ model_port }}/health"
      register: health
      until: health.status == 200
      retries: 60
      delay: 10                      # wait up to 10 minutes for the model to load
```

మొదటి server బాగా తిరిగి రాకపోతే అన్నీ ఆగిపోతాయి. నలభై servers ఉంటే 39 పాత config తో నడుస్తూనే ఉంటాయి, ఆలోచించడానికి మీకు సమయం ఉంటుంది. Canary release ఆలోచనే ఇది, machines కోసం.

---

## 8. Repair or Replace? {#8-repair-or-replace}

> **ఒక్క మాటలో:** server ని మార్చొచ్చు, లేదా పారేసి fixed image నుంచి కొత్తది మొదలుపెట్టొచ్చు. రెండూ సరైనవే, వేరే వేరే చోట్ల.

| | మార్చడం (Ansible) | కొత్తది పెట్టడం (image) |
|---|---|---|
| **ఉదాహరణ** | ఇంటికి మరమ్మతు | అచ్చం అలాంటి కొత్త ఇంట్లోకి మారడం |
| **చిన్న మార్పు** | సెకన్లు | నిమిషాలు: image కట్టి, servers మొదలుపెట్టాలి |
| **రెండేళ్ల తర్వాత** | చిన్న చిన్న తేడాలు వచ్చేస్తాయి | ప్రతి server సరిగ్గా ఒకేలా ఉంటుంది |
| **వెనక్కి వెళ్లడం** | పాత స్థితి తెలిసి ఉండాలి | పాత image మళ్లీ మొదలుపెట్టండి |
| **దేనికి సరిపోతుంది** | Databases, సొంత GPU servers, network devices | Load balancer వెనక cloud servers, Kubernetes nodes |

చాలాసార్లు రెండూ కలుపుతారు: **Packer** ఒక machine మొదలుపెడుతుంది, Ansible దాన్ని సెట్ చేస్తుంది, ఫలితం image గా save అవుతుంది. GPU drivers install చేయడానికి చాలాసేపు పడుతుంది, ఒక్కోసారి fail అవుతుంది. అందుకే image కట్టేటప్పుడు **ఒక్కసారే** చేయండి, అర్జెంటుగా కావాల్సిన క్షణంలో ప్రతి కొత్త server మీద కాదు.

---

## 9. Ansible and AI, in Both Directions {#9-ansible-and-ai-in-both-directions}

**AI కోసం Ansible.** మామూలు పనులు: సొంత data centre లో GPU servers సిద్ధం చేయడం, కొత్త model files ని నలభై shops కి copy చేయడం, edge devices మీద model service update చేయడం, అన్నిటిలో అదే driver version ఉందో లేదో రోజూ రాత్రి చూడటం.

```bash
ansible model_servers -i inventory.yml -a "nvidia-smi --query-gpu=driver_version --format=csv,noheader"
```

ఒక్క line తో ఏ server తేడాగా ఉందో తెలుస్తుంది. ఒకే training cluster లో వేరే వేరే driver versions ఉండటం, వింత errors కి అందరికీ తెలిసిన కారణం.

**Ansible కోసం AI.** Assistants playbooks బాగానే రాస్తాయి, ఎందుకంటే బయట చాలా examples ఉన్నాయి. Problem కూడా అదే: వాటిలో చాలా పాతవి. ఇవి చూడండి:

- **Module ఉన్న చోట `shell`.** AI రాసిన playbooks లో ఎక్కువగా కనిపించే బలహీనత ఇదే.
- `apt:` లాంటి **చిన్న module పేర్లు**. ఇప్పటి style పూర్తి పేరు, `ansible.builtin.apt`.
- రహస్యాలు ఉన్న files కి **`mode` లేకపోవడం**.
- **`ignore_errors: true`**. Output ని green చేసి problem ని దాచేస్తుంది.

Assistant తనే `ansible-lint`, `--check` run చేయనివ్వండి, కానీ **test** inventory మాత్రమే ఇవ్వండి. Production command ని, ఒక మనిషి diff చదివిన తర్వాత, CI మొదలుపెడుతుంది.

దీనితో practise చేయండి: ఏదైనా పాత setup script తీసుకుని, దాన్ని playbook గా మార్చమని assistant ని అడిగి, test machine మీద **రెండుసార్లు** run చేయండి. రెండోసారి `changed=0` వస్తే అది మంచి playbook. ఆ ఒక్క number కంటే మంచి quality test లేదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Terraform, Ansible** | ఒకటి ఇల్లు కడుతుంది, ఇంకోటి సామాన్లు సర్దుతుంది |
| **Inventory** | మీ machines, groups లో |
| **Playbook** | మీకు కావాల్సిన స్థితి, task తర్వాత task |
| **Idempotent** | రెండోసారి run చేస్తే ఏమీ మారదు |
| **Handler** | ఏదైనా మారితేనే restart |
| **Role** | మళ్లీ వాడుకోగలిగే package |
| **`--check --diff`** | మార్చే ముందు చూడండి |
| **`serial`** | ముందు ఒక machine, తర్వాత మిగతావి |
| **Image (Packer)** | ఒక్కసారి సెట్ చేసి, చాలాసార్లు మొదలుపెట్టండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **server లోకి login అయ్యి చేతితో ఏదైనా బాగుచేస్తే, పని ఇంకా అయిపోలేదు. అది playbook లోకి వచ్చాకే అయిపోయినట్టు.**

తర్వాత **GitOps & Continuous Delivery** లో ఒక మెట్టు పైకి వెళ్దాం: machines, Kubernetes cluster ready అయ్యాక, Git నే ఒకే నిజమైన source గా పెట్టుకుని, వాటి మీద **applications** ని ఎలా deploy చేయాలి, ఎలా update చేయాలి?
