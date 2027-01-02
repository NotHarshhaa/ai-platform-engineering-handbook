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

### Two kinds of path

Half of all "No such file or directory" errors come from mixing these up:

| Path | Starts from | Example |
|---|---|---|
| **Absolute** | The top of the tree, `/` | `/var/log/app.log` works from anywhere |
| **Relative** | Wherever you are now | `logs/app.log` works only from the right folder |

Two shortcuts help: `.` means "this folder" and `..` means "one folder up". So `cd ../config` means: go up one, then into `config`.

This matters most in scripts and scheduled jobs. Your script works when you run it, because you're standing in the project folder. At night the scheduler starts it from `/`, and every relative path is suddenly wrong. In anything that runs by itself, use absolute paths.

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

### Solving "Permission denied" step by step

This is the error you'll meet most often. Say the service `model-api` can't read its config. Don't guess. Ask three questions in order:

1. **Who is asking?** The program doesn't run as you. It runs as the user `modelapi`.
2. **What does the file allow?** `ls -l /etc/model-api/app.conf` shows `-rw------- root root`. Only root may read it.
3. **Can that user even reach the folder?** `namei -l /etc/model-api/app.conf` lists the permissions of every folder on the way.

The fix is small and precise. Give the group access, and nobody else:

```bash
sudo chown root:modelapi /etc/model-api/app.conf   # the file now belongs to this group
sudo chmod 640 /etc/model-api/app.conf             # root writes, the group reads, others nothing
```

**Folders are a little different.** On a folder, "read" means you may list the names inside, and "execute" means you may **enter** it. That's why a file with perfect permissions can still be unreachable: a folder above it is closed. It's like having the key to an office, but not to the building.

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

### Reading `systemctl status`

When a service won't start, this one screen usually tells you why:

```text
● model-api.service - Model API
     Loaded: loaded (/etc/systemd/system/model-api.service; enabled)
     Active: activating (auto-restart) (Result: exit-code)
    Process: 4512 ExecStart=/opt/model-api/.venv/bin/uvicorn (code=exited, status=203/EXEC)
```

Read it from top to bottom:

- **Loaded ... enabled:** systemd knows the service, and will start it at boot.
- **Active: activating (auto-restart):** it keeps crashing, and systemd keeps trying again. Don't mistake this for "starting up".
- **status=203/EXEC:** systemd couldn't run the program **at all**. The path is wrong, or the file isn't executable. Your Python code never even started, so reading your code would be a waste of time.

If the program did start and then failed, the real message is in `journalctl -u model-api -n 50`. Look at the **last** lines first. In a Python traceback, the last line names the error.

One thing surprises everyone once: a service doesn't see your personal environment variables. `API_KEY` works in your terminal, and it's missing in the service. Put such values in the unit file with `EnvironmentFile=`, and make that file readable only by its owner.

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

### What does load average really say?

`uptime` ends with three numbers, for example `load average: 12.4, 6.1, 2.0`. They're the average number of tasks running or waiting over the last 1, 5, and 15 minutes.

Compare them with the number of CPU cores. Think of cores as checkout counters in a shop. With 4 counters, a load of 4 means everyone is busy and nobody waits. A load of 12 means 8 customers are standing in line. And by reading the three numbers from right to left (2, then 6, then 12), you can see that it's **getting worse**. The reverse would mean the storm is passing.

### A full disk, solved

"No space left on device" breaks things in strange ways: logins fail, databases stop, logs go silent. Here's the path to follow:

1. `df -h` shows that `/` is at 100%.
2. `sudo du -xh / --max-depth=1 | sort -h` shows that `/var` is the biggest. Repeat one level deeper until you find it: a 60 GB `app.log`.
3. Don't delete the log while the program is using it. The space **isn't freed** until the program closes the file. Empty it instead: `sudo truncate -s 0 /var/log/app.log`.
4. Fix the cause: set up **logrotate**, so that old logs are compressed and removed automatically.

If `df` says the disk is full but `du` can't find the files, step 3 has probably happened already. `sudo lsof +L1` lists files that are deleted but still held open. Restarting that program gives the space back.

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

### Build a pipe one step at a time

Nobody writes a long pipe in one go. They add one piece, look at the output, and add the next. Say you want to know **which paths are slowest**:

```bash
awk '{print $5, $3}' access.log                         # 1. keep only the time and the path
awk '{print $5, $3}' access.log | sort -rn              # 2. biggest number first
awk '{print $5, $3}' access.log | sort -rn | head -2    # 3. only the top two
# 340 /predict
# 120 /predict
```

And the error rate, which is the first number anyone asks for during an incident:

```bash
awk '$4 >= 500 {bad++} END {print bad / NR * 100 "%"}' access.log
# 40%
```

Read `awk` like this: for each line where column 4 is 500 or more, add 1 to `bad`. At the `END`, divide by `NR`, the number of lines.

One common surprise: `uniq -c` only counts repeats that are **next to each other**. Without `sort` in front of it, the counts are wrong, and there's no warning.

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

### The story behind `set -euo pipefail`

Here's a cleanup script without the safety line:

```bash
cd /data/old-models
rm -rf *
```

One day the disk isn't mounted, so `/data/old-models` doesn't exist. `cd` fails and prints an error. The script **carries on**, still standing in whatever folder it started from, and deletes everything there. With `set -e`, it would have stopped at the first line.

`-u` protects you from a similar accident. In `rm -rf "$TARGET/files"`, a misspelled or empty variable turns the path into `/files`. With `-u`, an unset variable stops the script instead.

### Running it on a schedule

`cron` is the simplest scheduler. `crontab -e` opens your list of jobs:

```text
# minute hour day month weekday   command
30 2 * * *   /opt/scripts/cleanup.sh >> /var/log/cleanup.log 2>&1
```

That's every night at 2:30. Keep three things in mind: cron doesn't load your usual settings, so use full paths; save the output somewhere, or you'll never know that it failed; and nobody is watching, so have the script report to your monitoring when it **succeeds**. An alert for "no success in 24 hours" also catches the night when the job didn't run at all.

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

### Where does 256 come from?

An IPv4 address has 32 bits. In `10.0.1.0/24`, the first 24 are fixed, so 8 are free. Each bit doubles the choices: 2⁸ = **256**. For `/16`, 16 bits are free: 2¹⁶ = 65,536. That's the whole secret of CIDR.

It matters when you plan a Kubernetes cluster. In many cloud setups, every **Pod** uses one address from your subnet, not just every machine. 50 nodes with 30 Pods each need 1,500 addresses, and a `/24` runs out long before that. New Pods then wait forever with a confusing networking error. Growing a network later is painful, so start bigger than you think you need, for example a `/20` (4,096 addresses).

Cloud providers also keep a few addresses in each subnet for themselves (AWS and Azure take five), so the real number is a bit lower.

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

### "Refused" and "timed out", in everyday words

- **Refused:** you knock, and someone immediately shouts "nobody by that name here!" The machine is alive and reachable. Your **program** isn't running, or it's listening on another port. Look at the server: `ss -tlnp`.
- **Timed out:** you knock, and there's only silence. Something on the way swallowed your message, usually a firewall or security group, or the address is wrong. Looking at the program won't help. Look at the **network**.

So the first tells you to check the service, and the second tells you to check the path. They're different problems, often solved by different teams.

### The localhost trap in containers

This one catches every beginner, so let's go through it slowly. Your app in a container wants to reach PostgreSQL on your laptop, using `localhost:5432`. You get "connection refused", although PostgreSQL is clearly running.

The reason: every container has its **own** localhost. Inside the container, `localhost` means "this container", and there's no database in there. In Docker Compose, use the service name instead, such as `postgres:5432`. In Kubernetes, use the Service name. You'll see both later this week.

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

### Save your connections in one file

Typing long addresses gets old quickly. Put them in `~/.ssh/config`:

```text
Host gpu-box
    HostName 10.0.2.15
    User asha
    IdentityFile ~/.ssh/id_ed25519
    ProxyJump asha@bastion.example.com
```

Now `ssh gpu-box` is enough. `ProxyJump` goes through the **bastion** automatically: the one guarded machine that may be reached from outside, while the GPU server stays private. `scp model.bin gpu-box:/data/` uses the same entry to copy files.

### When SSH says no

| Message | What to check |
|---|---|
| `Permission denied (publickey)` | Wrong user name, or your public key isn't on the server. `ssh -v` shows which keys were tried |
| `UNPROTECTED PRIVATE KEY FILE` | Others can read your key. Run `chmod 600` on it |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | The server was rebuilt, **or** someone is pretending to be it. Ask before you delete the old entry |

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
