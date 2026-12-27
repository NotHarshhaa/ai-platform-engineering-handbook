---
title: "Linux, Shell & Networking Fundamentals"
description: "Learn the Linux, shell scripting, networking, DNS, TLS, and SSH skills behind every container, server, and AI platform, with a clear troubleshooting method."
weight: 5
toc: true
---

## The Big Picture First

Containers, Kubernetes nodes, CI runners, and GPU servers almost all run **Linux**. When something breaks at 3am, the dashboard tells you *that* it's broken. A terminal often tells you *why*.

A helpful analogy: tools like Docker and Kubernetes are the car's dashboard and controls. Linux and networking are what's **under the hood**. You can drive without looking there, until the day the car won't start.

This page covers the everyday skills everything else this course depends on:

| Sections | Topic | You'll need it when… |
|---|---|---|
| 1–4 | Files, permissions, processes, logs | A service won't start |
| 5–6 | Text tools and shell scripts | You need to search logs or automate a task |
| 7–9 | Networking, DNS, TLS, SSH | "It works on my machine, but not from there" |
| 10 | Troubleshooting method | Everything is on fire |

> **How to practice:** on Windows, install **WSL** (`wsl --install`). On a Mac, the terminal is similar, though some commands differ. Anywhere with Docker, `docker run -it --rm ubuntu bash` gives you a throwaway Linux to experiment in.

---

## 1. Finding Your Way Around

Linux has one tree of folders, starting at `/`:

| Folder | What's inside |
|---|---|
| `/etc` | Configuration files |
| `/var/log` | Logs |
| `/home/asha` | Asha's personal files (also written `~`) |
| `/tmp` | Temporary files, which may be deleted |
| `/usr/bin` | Installed programs |
| `/proc` | Live information about the system and its processes |

```bash
pwd                         # where am I?
ls -lah                     # list everything, with sizes
cd /var/log                 # go somewhere
less syslog                 # read a long file (q to quit, / to search)
tail -f app.log             # watch new lines arrive
find . -name "*.yaml"       # find files by name
df -h                       # free space per disk
du -sh * | sort -h          # which folder is using the space?
```

Be careful with `rm -rf`. There's no recycle bin. Run `ls` on the same path first, to see exactly what you're about to delete.

---

## 2. Users & Permissions

Every file has an owner, a group, and three sets of permissions:

```text
-rwxr-x---  1 asha  devops  2048  deploy.sh
 │  │  │
 │  │  └── everyone else: nothing
 │  └───── the group (devops): read and execute
 └──────── the owner (asha): read, write, execute
```

Each permission has a number: read = 4, write = 2, execute = 1. Add them up:

| Command | Means | Use for |
|---|---|---|
| `chmod 600 key.pem` | Only the owner can read and write | Private keys |
| `chmod 644 app.conf` | Owner writes, everyone reads | Normal files |
| `chmod 755 deploy.sh` | Owner does everything, others read and run | Scripts |

**Avoid `chmod 777`.** It lets everyone change the file. It "fixes" permission errors the way removing your front door fixes a stuck lock. Find out which user needs access, and use `chown` or a group.

`sudo` runs a single command as the administrator (**root**). Use it only when needed. The same idea, **least privilege**, returns with containers (later this week) and cloud permissions (Week 4).

---

## 3. Processes & Services

A **process** is a running program. Each has a number, its **PID**:

```bash
pgrep -af uvicorn           # is it running? (shows its PID and command)
top                         # live CPU and memory use (htop is friendlier)
kill 4512                   # politely ask it to stop (SIGTERM)
kill -9 4512                # force it (SIGKILL): the last resort, no chance to clean up
```

Kubernetes does exactly this when stopping a Pod: SIGTERM first, then SIGKILL after a waiting period.

**Exit codes** tell you how a program ended. `0` means success, and anything else is a failure. Two are worth remembering:

| Code | Meaning | Usual cause |
|---|---|---|
| `137` | 128 + 9: killed by SIGKILL | Often **out of memory** |
| `143` | 128 + 15: stopped by SIGTERM | A normal shutdown request |

### Services with systemd

**systemd** starts services at boot and restarts them after a crash:

```ini
# /etc/systemd/system/model-api.service
[Unit]
Description=Model API
After=network-online.target
Wants=network-online.target

[Service]
User=modelapi
WorkingDirectory=/opt/model-api
ExecStart=/opt/model-api/.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload            # read the new file
sudo systemctl enable --now model-api   # start it now, and at every boot
systemctl status model-api              # is it healthy?
journalctl -u model-api -f              # follow its logs
journalctl -u model-api --since "1 hour ago" -p err   # only errors
```

---

## 4. Memory, CPU & Disk

| Question | Command | What to look for |
|---|---|---|
| Is the machine overloaded? | `uptime` | Load average well above the number of CPU cores (`nproc`) |
| Is memory running out? | `free -h` | The **available** column, not "free" |
| Did Linux kill a process? | `sudo dmesg -T \| grep -i "killed process"` | Your service's name |
| Is a disk full? | `df -h` | Anything above about 90% |
| Space is free, but writes still fail? | `df -i` | Out of **inodes** (too many small files) |
| What's the GPU doing? | `nvidia-smi` | Memory, utilization, temperature |

Beginners often worry that "free" memory is low. Linux uses spare memory to cache files, and gives it back when programs need it. That's why **available** is the number that matters.

---

## 5. Working With Text

The **pipe** (`|`) sends one command's output into the next. Small tools combined this way can answer surprisingly big questions.

Take this access log, with time, method, path, status, and milliseconds:

```text
10:00:01 POST /predict 200 120
10:00:02 POST /predict 500 30
10:00:03 GET /health 200 2
10:00:04 POST /predict 200 340
10:00:05 POST /embed 500 25
```

```bash
grep " 500 " access.log                                 # only the errors

awk '{print $4}' access.log | sort | uniq -c            # count per status code
#   3 200
#   2 500

awk '$3 == "/predict" {sum += $5; n++} END {print sum/n}' access.log   # average time of /predict
# 163.333
```

| Tool | Job |
|---|---|
| `grep` | Find lines (`-i` ignores case, `-r` searches folders, `-C 3` shows nearby lines) |
| `awk` | Work with columns |
| `sed` | Find and replace: `sed 's/old/new/g' file` |
| `sort`, `uniq -c` | Sort, and count repeats |
| `jq` | Read JSON: `kubectl get pods -o json \| jq -r '.items[].metadata.name'` |

Where output goes is easy to control: `> file` overwrites, `>> file` adds to the end, and `2>&1` sends errors to the same place as normal output.

---

## 6. Writing Safe Shell Scripts

By default, a shell script **carries on after an error**. That's dangerous. Begin every script like this:

```bash
#!/usr/bin/env bash
set -euo pipefail
```

| Setting | Effect |
|---|---|
| `-e` | Stop when a command fails (with some exceptions, such as inside `if`) |
| `-u` | Stop when a variable isn't set |
| `-o pipefail` | A pipe fails if **any** part of it fails |

A complete example, which waits for a service to become healthy after a deployment:

```bash
#!/usr/bin/env bash
set -euo pipefail

url="${1:?Usage: wait-healthy.sh <url> [attempts]}"
attempts="${2:-10}"

for ((i = 1; i <= attempts; i++)); do
  if curl --fail --silent --max-time 3 "$url" > /dev/null; then
    echo "Healthy after $i attempt(s)"
    exit 0
  fi
  echo "Attempt $i/$attempts: not ready yet"
  sleep 2
done

echo "Not healthy after $attempts attempts" >&2
exit 1
```

Save it as `wait-healthy.sh`, make it runnable once, and use it:

```bash
chmod +x wait-healthy.sh
./wait-healthy.sh http://localhost:8000/health 20      # try up to 20 times
```

Because it ends with `exit 1` on failure, a CI pipeline knows to stop.

**Good habits:**

- **Always quote variables:** `"$file"`, not `$file`. Otherwise a name with a space becomes two names.
- **Check scripts with ShellCheck.** It catches most beginner mistakes.
- **Never put secrets in a script or on the command line.** Other users may see them in the process list or the shell history.
- **Switch to Python** once a script needs real logic, or grows past about 100 lines.

---

## 7. Networking Basics

Sending data over a network is like posting a letter:

| Network idea | Like… | Example |
|---|---|---|
| **IP address** | The building's address | `10.0.2.15` |
| **Port** | The apartment number | `443` for HTTPS |
| **DNS** | The address book | `api.example.com` → `203.0.113.10` |
| **Firewall** | The security guard at the door | "Only port 443 may enter" |
| **Load balancer** | A receptionist sharing out visitors | One address, many servers |

**Private addresses** (`10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`) only work inside a network.

**CIDR** describes a range of addresses. The number after the slash says how many bits are fixed, so a **bigger number means a smaller network**:

| Range | Addresses |
|---|---|
| `10.0.0.0/16` | 65,536 |
| `10.0.1.0/24` | 256 |
| `10.0.1.5/32` | Exactly 1 |

You'll use these when creating cloud networks in Week 4. A common design puts load balancers in **public subnets** and everything else, especially databases, in **private** ones.

Ports worth knowing: `22` SSH, `80` HTTP, `443` HTTPS, `5432` PostgreSQL, `6379` Redis, `6443` the Kubernetes API.

**TCP vs UDP:** TCP checks that everything arrives, in order (web, databases). UDP just sends, which is faster but has no guarantee (most DNS, live video).

---

## 8. DNS, HTTP & TLS

When you open `https://api.example.com`, this happens:

```text
1. DNS     "What's the address?"           → 203.0.113.10
2. TCP     "Can we connect on port 443?"   → yes
3. TLS     "Prove who you are"             → certificate checked, encryption starts
4. HTTP    "GET /health"                   → 200 OK
```

Each step fails in its own way, and the error message tells you **which step** to look at:

| Error | Step | Usual cause |
|---|---|---|
| `Could not resolve host` | DNS | Wrong name, or DNS is down |
| `Connection refused` | TCP | The server is there, but nothing is listening on that port |
| `Connection timed out` | TCP | Often a firewall silently dropping traffic |
| `certificate has expired` | TLS | Renew it, and automate that |
| `401` / `403` | HTTP | Not logged in / not allowed |
| `502` / `503` / `504` | HTTP | The proxy works, but the app behind it is broken / unavailable / too slow |

Learning the difference between **refused** and **timed out** alone will save you hours.

```bash
dig +short api.example.com                     # check DNS
nc -zv api.example.com 443                     # can I reach the port?
curl -v https://api.example.com/health         # see every step
ss -tlnp                                       # what is listening on THIS machine?
curl -o /dev/null -s -w "dns %{time_namelookup}  connect %{time_connect}  first byte %{time_starttransfer}\n" https://api.example.com
```

Another classic: a service listening on `127.0.0.1` can only be reached from the **same machine or container**. To be reachable from outside, it must listen on `0.0.0.0`, and then a firewall should limit who can connect.

---

## 9. SSH

**SSH** opens a secure terminal on another machine. Use keys, not passwords:

```bash
ssh-keygen -t ed25519 -C "asha laptop"        # creates a private key and a .pub public key
ssh-copy-id asha@server.example.com           # install the PUBLIC key on the server
ssh asha@server.example.com
```

The **public** key is like a padlock you can hand out freely. The **private** key opens it, and never leaves your machine.

A tunnel lets you reach a private service without exposing it to the internet:

```bash
ssh -L 5433:db.internal:5432 asha@bastion.example.com   # localhost:5433 now reaches the database
```

On modern platforms you should rarely need to SSH into servers. Changes made by hand can't be reviewed or repeated. Use SSH to **investigate**, and code to **change** (Week 4). Many clouds also offer keyless, audited access, such as AWS Session Manager.

---

## 10. A Troubleshooting Method

Don't try random fixes. Work like a detective:

```text
1. What exactly is the symptom?      (the real error message, not "it's broken")
2. What changed recently?            (deploys, config, certificates, traffic)
3. Where does it stop working?       (test each step along the path)
4. One theory, one test at a time
5. Fix it, confirm it, write it down
```

**A worked example: "The model API is down."**

| Check | Result | Conclusion |
|---|---|---|
| `curl -v https://api.example.com/health` | `502` | DNS, network, and TLS are fine. The app behind the proxy isn't |
| `systemctl status model-api` | Failed, exit code 137 | It was killed |
| `dmesg -T \| grep -i "killed process"` | `Killed process 4512 (uvicorn)` | Out of memory |
| `journalctl -u model-api` | "Loading model v7" just before | A bigger model was released today |

**The fix now:** go back to the previous model. **The real fix:** test memory use in CI, and alert when memory is nearly full.

Five minutes, four commands, and no guessing.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Permissions** | Give the least access that works, and never `777` |
| **Processes** | SIGTERM asks, SIGKILL forces; 137 often means out of memory |
| **systemd and journalctl** | Run services, and read their logs |
| **Pipes** | Small tools combined into powerful answers |
| **Safe scripts** | `set -euo pipefail`, and quote your variables |
| **Networking** | Address, port, DNS, firewall |
| **DNS → TCP → TLS → HTTP** | The error tells you which step failed |
| **Troubleshooting** | Follow the path, and test one theory at a time |

The key idea: **most "mysterious" production problems are simple facts you haven't looked at yet.** These tools let you look.

Next, in **Advanced Git & CI/CD Engineering**, we'll put your work under version control and build pipelines that run these commands for you, automatically, on every change.
