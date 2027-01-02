---
title: "Configuration Management With Ansible"
description: "Set up many servers the same way with Ansible: inventories, playbooks, roles, secrets, and careful rollouts, and when to use it next to Terraform."
weight: 15
toc: true
---

## The Big Picture First

Terraform has built your servers. They're running, and they're **empty**. Somebody has to create users, install packages, write config files, and start services. On one server, you can do that by hand. On forty, you can't, and you certainly can't do it the same way forty times.

**Ansible** does this work. You describe in a simple file how a server should look, and Ansible makes it so, on all machines at once.

Think of moving into a new house. **Terraform is the construction company**: it puts up walls and a roof. **Ansible furnishes it**: beds, lamps, and the name on the doorbell. And if you write down your furnishing plan, the next house will look exactly the same.

| | Terraform | Ansible |
|---|---|---|
| **Good at** | Creating things: networks, servers, clusters | Setting things up **on** a machine |
| **Remembers** | Yes, in the state file | No, it looks at the machine each time |
| **Connects to** | The cloud's API | The machine itself, usually over SSH |
| **Example** | "I need 4 servers" | "Each of them needs Docker, and this config file" |

> **Do we still need this, with Kubernetes?** Less than before, but yes. Somebody has to prepare the machines that Kubernetes runs on, and GPU servers in your own data centre, virtual machines, and edge devices don't set themselves up. And many companies have hundreds of servers that will never move to Kubernetes. You'll meet them.

What makes Ansible so pleasant to begin with: there's **nothing to install on the servers**. It needs only SSH and Python, which are nearly always there already.

---

## 1. The Inventory: Which Machines?

> **In short:** a list of your servers, sorted into groups.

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

Now you can say "all model servers", and never have to type names again. Try it with a single command, without writing any file:

```bash
ansible all -i inventory.yml -m ansible.builtin.ping                  # can I reach them?
ansible model_servers -i inventory.yml -a "df -h /"                   # how full are the disks?
```

`ping` isn't a network ping here. It logs in and checks that Python works. If you get a green `pong` from every server, you're ready.

In the cloud, servers come and go, so a list written by hand is soon wrong. **Dynamic inventory** solves that: Ansible asks the cloud for the current list, for example "all servers with the tag `role=model`".

---

## 2. Your First Playbook

> **In short:** a playbook is a list of tasks. Each task describes a state, and not an action.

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

Read the names of the tasks aloud. They don't say "install the packages". They say "packages **are installed**". That's more than style. You describe the **result**, and Ansible works out what has to be done, which may be nothing at all.

At the end you see a summary:

```text
PLAY RECAP
gpu-01.example.com : ok=4  changed=3  unreachable=0  failed=0
gpu-02.example.com : ok=4  changed=0  unreachable=0  failed=0
```

On the first server, three things were changed. The second was already correct. (The fourth `ok` is Ansible collecting facts about the machine before it starts.)

---

## 3. Why You Can Run It Twice

> **In short:** a good playbook changes things only when they're wrong. This is called **idempotent**.

Compare it with a shell script. This line adds a setting to a file:

```bash
echo "vm.swappiness=10" >> /etc/sysctl.conf
```

Run it five times, and it's in the file five times. Ansible's way is different: first look, and only then act. Here's the principle in Python:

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

This has a beautiful consequence. You can run the playbook **every night**. If nothing has changed, nothing happens. If somebody edited something by hand, it's put back, and you see `changed=1` in the report. That's how you discover **drift**, which means that reality has slowly moved away from the plan.

### The trap: `shell` and `command`

Ansible can also run any command, and beginners use this for everything:

```yaml
- name: Download the model (bad)
  ansible.builtin.shell: huggingface-cli download Qwen/Qwen3-8B --local-dir /srv/models/qwen3

- name: Download the model (better)
  ansible.builtin.command:
    cmd: hf download Qwen/Qwen3-8B --local-dir /srv/models/qwen3
    creates: /srv/models/qwen3/config.json        # skip it, if this file is already there
```

Ansible can't know what a command does, so it runs it every time, and always reports "changed". `creates` tells it when the work is already done. The rule: first look for a **module** (`apt`, `user`, `file`, `copy`, `systemd_service`). Use `command` only if there isn't one.

---

## 4. Variables, Templates, and Handlers

> **In short:** one playbook for all environments, and restarts only when they're needed.

Test and production need the same file, with different values. A **template** is a file with gaps to fill in:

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

The **handler** is the clever part. It runs at the end, and **only if** the file has really changed. A model server takes minutes to load, so you don't want to restart it every night for nothing.

The values live in files next to the inventory: `group_vars/model_servers.yml` for a group, or `host_vars/gpu-01.example.com.yml` for a single machine. The more specific one wins. When you ask yourself "where does this value come from?", `ansible-inventory -i inventory.yml --host gpu-01.example.com` shows you the result.

---

## 5. Roles: Don't Write Everything Twice

> **In short:** a role is a package of tasks, templates, and default values that you can reuse.

After a few weeks, your playbook has 400 lines. Split it into **roles**:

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

Now `site.yml` reads like a table of contents. A new colleague understands your whole setup in a minute. Before you write a role yourself, look at **Ansible Galaxy**, a public collection of ready-made ones. But read the code first, and pin the version. You're giving it administrator rights on all your servers, after all.

---

## 6. Secrets Don't Belong in Git

> **In short:** encrypt them with Ansible Vault, or better, fetch them from a secrets manager.

```bash
ansible-vault encrypt group_vars/all/secrets.yml        # the file is now unreadable without the password
ansible-playbook -i inventory.yml site.yml --ask-vault-pass
```

You can commit the encrypted file. But the password itself has to be somewhere, and everybody who knows it can read everything. For larger teams, it's better to fetch secrets while the playbook runs from a secrets manager, such as HashiCorp Vault or the one from your cloud (Week 5).

And there's a leak that people forget. When a task fails, Ansible prints its details, **including the values**. Add `no_log: true` to tasks that handle secrets, or your database password will be in the CI log for everyone to read.

---

## 7. Changing Production Without Fear

> **In short:** look first, then a few machines, then the rest.

```bash
ansible-lint site.yml                                            # 1. typical mistakes
ansible-playbook -i inventory.yml site.yml --syntax-check        # 2. is it valid?
ansible-playbook -i inventory.yml site.yml --check --diff        # 3. what WOULD change?
ansible-playbook -i inventory.yml site.yml --limit gpu-01.example.com    # 4. one machine
ansible-playbook -i inventory.yml site.yml                       # 5. all of them
```

Number 3 is like Terraform's `plan`. `--check` changes nothing, and `--diff` shows the exact lines that would be different. It isn't perfect, though: a task that depends on the result of an earlier task can't know that result, because the earlier one didn't really run.

### One after the other

By default, Ansible works on several machines at the same time. If your new config is broken, it's then broken everywhere at once. `serial` prevents that:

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

If the first server doesn't come back healthy, everything stops. With forty servers, 39 keep running with the old config, and you have time to think. That's the same idea as a canary release, only for machines.

---

## 8. Repair or Replace?

> **In short:** you can change a server, or throw it away and start a new one from a fixed image. Both are right, in different places.

| | Change it (Ansible) | Replace it (image) |
|---|---|---|
| **Picture** | You renovate the house | You move into an identical new one |
| **Small change** | Seconds | Minutes: build an image, start servers |
| **After two years** | Small differences creep in | Every server is exactly the same |
| **Going back** | You need to know the old state | Start the old image again |
| **Fits** | Databases, GPU servers of your own, network devices | Cloud servers behind a load balancer, Kubernetes nodes |

Often you combine the two: **Packer** starts a machine, Ansible sets it up, and the result is saved as an image. Installing GPU drivers takes a long time and sometimes fails. So do it **once**, while building the image, and not on every new server at the moment when you urgently need it.

---

## 9. Ansible and AI, in Both Directions

**Ansible for AI.** Typical tasks: prepare GPU servers in your own data centre, copy new model files to forty shops, update the model service on edge devices, and check every night that all of them use the same driver version.

```bash
ansible model_servers -i inventory.yml -a "nvidia-smi --query-gpu=driver_version --format=csv,noheader"
```

One line, and you know if a server is out of step. Different driver versions within a training cluster are a classic cause of strange errors.

**AI for Ansible.** Assistants write decent playbooks, because there are so many public examples. That's also the problem: many of these are old. Check for:

- **`shell` where a module exists.** It's the most common weakness of generated playbooks.
- **Short module names** such as `apt:`. Today's style is the full name, `ansible.builtin.apt`.
- **Missing `mode`** on files with secrets in them.
- **`ignore_errors: true`**. It makes the output green, and hides the problem.

Let the assistant run `ansible-lint` and `--check` by itself, but give it only the **test** inventory. The command for production is started by CI, after a person has read the diff.

Practise with this: take any old setup script, ask an assistant to turn it into a playbook, and run it **twice** against a test machine. If the second run reports `changed=0`, it's a good playbook. That single number is the best quality test there is.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Terraform and Ansible** | One builds the house, the other furnishes it |
| **Inventory** | Your machines, in groups |
| **Playbook** | The state you want, task by task |
| **Idempotent** | The second run changes nothing |
| **Handler** | Restarts only if something has changed |
| **Role** | A reusable package |
| **`--check --diff`** | Look before you change |
| **`serial`** | One machine first, then the others |
| **Image (Packer)** | Set up once, start many times |

The key idea: **if you've logged in to a server to fix something by hand, you aren't finished. You're finished when it's in the playbook.**

Next, in **GitOps & Continuous Delivery**, we'll move up one layer: once the machines and the Kubernetes cluster are ready, how do you deploy and update **applications** on them, using Git as the single source of truth?
