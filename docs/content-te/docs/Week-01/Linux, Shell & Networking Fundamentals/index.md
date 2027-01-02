---
title: "Linux, Shell & Networking Fundamentals"
description: "ప్రతి container, server, AI platform వెనక ఉండే Linux, shell scripting, networking, DNS, TLS, SSH ని సింపుల్ గా నేర్చుకోండి. సమస్య వస్తే ఎలా కనిపెట్టాలో కూడా తెలుసుకోండి."
weight: 5
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Containers, Kubernetes nodes, CI runners, GPU servers... ఇవన్నీ దాదాపు **Linux** మీదే నడుస్తాయి. రాత్రి 3 గంటలకి ఏదైనా పాడైతే, dashboard "పాడైంది" అని *మాత్రమే* చెప్తుంది. *ఎందుకు* పాడైందో చాలాసార్లు terminal లోనే తెలుస్తుంది.

ఒక చిన్న ఉదాహరణ: Docker, Kubernetes లాంటి tools అంటే కారులో ఉండే steering, dashboard లాంటివి. Linux, networking అంటే **bonnet కింద ఉండే engine**. దాన్ని చూడకుండానే కారు నడపొచ్చు. కానీ ఒక రోజు కారు start అవ్వకపోతే, bonnet తెరవాల్సిందే.

ఈ course లో మిగతా అన్నిటికీ కావాల్సిన రోజువారీ skills ఈ page లో ఉన్నాయి:

| Sections | Topic | ఎప్పుడు పనికొస్తుంది? |
|---|---|---|
| 1–4 | Files, permissions, processes, logs | ఏదైనా service start అవ్వనప్పుడు |
| 5–6 | Text tools, shell scripts | Logs లో వెతకాలన్నా, ఒక పనిని automate చేయాలన్నా |
| 7–9 | Networking, DNS, TLS, SSH | "నా laptop లో పనిచేస్తోంది, అక్కడి నుంచి పనిచేయట్లేదు" అన్నప్పుడు |
| 10 | Troubleshooting పద్ధతి | అన్నీ ఒకేసారి పాడైనప్పుడు |

> **Practice ఎలా చేయాలి?** Windows లో అయితే **WSL** install చేయండి (`wsl --install`). Mac లో terminal దాదాపు ఇలాగే ఉంటుంది, కానీ కొన్ని commands వేరుగా ఉంటాయి. Docker ఉంటే `docker run -it --rm ubuntu bash` కొట్టండి. ఆడుకోవడానికి ఒక Linux దొరుకుతుంది. పాడైనా పర్లేదు, బయటికి రాగానే అదే delete అయిపోతుంది.

---

## 1. Linux లో ఏది ఎక్కడ ఉంటుంది? {#1-finding-your-way-around}

Linux లో folders అన్నీ ఒకే చెట్టులా ఉంటాయి. ఆ చెట్టు `/` దగ్గర మొదలవుతుంది:

| Folder | లోపల ఏముంటుంది? |
|---|---|
| `/etc` | Configuration files |
| `/var/log` | Logs |
| `/home/asha` | Asha సొంత files (దీన్నే `~` అని కూడా రాస్తారు) |
| `/tmp` | Temporary files. ఇవి ఎప్పుడైనా delete అయిపోవచ్చు |
| `/usr/bin` | Install చేసిన programs |
| `/proc` | System, processes గురించి ఇప్పటికిప్పుడు ఉన్న information |

```bash
pwd                         # నేను ఇప్పుడు ఏ folder లో ఉన్నాను?
ls -lah                     # ఇక్కడున్న files అన్నీ, size తో సహా చూపించు
cd /var/log                 # వేరే folder కి వెళ్లు
less syslog                 # పెద్ద file చదువు (బయటికి రావాలంటే q, వెతకాలంటే /)
tail -f app.log             # కొత్త lines వస్తుంటే live గా చూపించు
find . -name "*.yaml"       # పేరుతో files వెతుకు
df -h                       # ప్రతి disk లో ఎంత ఖాళీ ఉంది?
du -sh * | sort -h          # ఏ folder ఎక్కువ space తింటోంది?
```

`rm -rf` తో జాగ్రత్త. ఇక్కడ recycle bin ఉండదు, పోయింది అంటే పోయినట్టే. ముందు అదే path మీద `ls` కొట్టి, ఏం delete అవ్వబోతోందో చూసుకోండి.

### Two kinds of path {#two-kinds-of-path}

"No such file or directory" errors లో సగం ఈ రెండిటినీ కలిపేయడం వల్లే వస్తాయి:

| Path | ఎక్కడి నుంచి మొదలు | ఉదాహరణ |
|---|---|---|
| **Absolute** | Tree పైనుంచి, `/` | `/var/log/app.log` ఎక్కడి నుంచైనా పనిచేస్తుంది |
| **Relative** | మీరు ఇప్పుడు ఉన్న చోటి నుంచి | `logs/app.log` సరైన folder లో ఉంటేనే పనిచేస్తుంది |

రెండు shortcuts ఉన్నాయి: `.` అంటే "ఈ folder", `..` అంటే "ఒక folder పైకి". అంటే `cd ../config` అంటే: ఒకటి పైకి వెళ్లి, `config` లోకి వెళ్లు.

Scripts లో, scheduled jobs లో ఇది చాలా ముఖ్యం. మీరు run చేస్తే script పనిచేస్తుంది, ఎందుకంటే మీరు project folder లోనే ఉన్నారు. రాత్రి scheduler దాన్ని `/` నుంచి మొదలుపెడుతుంది, relative paths అన్నీ తప్పైపోతాయి. తనంతట తానే నడిచే దేనిలోనైనా absolute paths వాడండి.

---

## 2. Users & Permissions {#2-users--permissions}

ప్రతి file కి ఒక owner, ఒక group ఉంటారు. అలాగే మూడు రకాల permissions ఉంటాయి:

```text
-rwxr-x---  1 asha  devops  2048  deploy.sh
 │  │  │
 │  │  └── మిగతా అందరూ: ఏమీ చేయలేరు
 │  └───── group (devops): చదవొచ్చు, run చేయొచ్చు
 └──────── owner (asha): చదవొచ్చు, మార్చొచ్చు, run చేయొచ్చు
```

ప్రతి permission కి ఒక number ఉంటుంది: read = 4, write = 2, execute = 1. వీటిని కలిపితే చాలు. ఉదాహరణకి read + write = 4 + 2 = 6.

| Command | అర్థం | దేనికి వాడతాం? |
|---|---|---|
| `chmod 600 key.pem` | Owner మాత్రమే చదవగలరు, మార్చగలరు | Private keys |
| `chmod 644 app.conf` | Owner మార్చగలరు, అందరూ చదవగలరు | మామూలు files |
| `chmod 755 deploy.sh` | Owner అన్నీ చేయగలరు, మిగతావాళ్లు చదవగలరు, run చేయగలరు | Scripts |

**`chmod 777` వాడకండి.** అలా చేస్తే ఆ file ని ఎవరైనా మార్చేయొచ్చు. Permission error పోతుంది నిజమే, కానీ అది తలుపు తాళం పట్టేసిందని తలుపునే పీకేసినట్టు ఉంటుంది. అసలు ఏ user కి access కావాలో చూసి, `chown` కానీ, group కానీ వాడండి.

`sudo` ఒక command ని administrator (**root**) గా run చేస్తుంది. అవసరమైనప్పుడు మాత్రమే వాడండి. "ఎంత అవసరమో అంతే access ఇవ్వాలి" అనే ఈ idea ని **least privilege** అంటారు. ఇదే idea మళ్లీ containers లో (ఈ week లోనే), cloud permissions లో (Week 4) కనిపిస్తుంది.

### Solving "Permission denied" step by step {#solving-permission-denied-step-by-step}

మీకు అన్నిటికంటే ఎక్కువగా వచ్చే error ఇదే. `model-api` service తన config చదవలేకపోతోంది అనుకుందాం. ఊహించకండి. వరుసగా మూడు ప్రశ్నలు అడగండి:

1. **ఎవరు అడుగుతున్నారు?** Program మీ పేరుతో నడవదు. `modelapi` అనే user పేరుతో నడుస్తుంది.
2. **File ఎవరిని ఒప్పుకుంటుంది?** `ls -l /etc/model-api/app.conf` అంటే `-rw------- root root` అని వచ్చింది. Root మాత్రమే చదవగలదు.
3. **ఆ user అసలు ఆ folder దాకా వెళ్లగలడా?** `namei -l /etc/model-api/app.conf` దారిలో ఉన్న ప్రతి folder permissions చూపిస్తుంది.

పరిష్కారం చిన్నది, సరిగ్గా కావాల్సినంతే. Group కి మాత్రమే access ఇవ్వండి, ఇంకెవరికీ వద్దు:

```bash
sudo chown root:modelapi /etc/model-api/app.conf   # the file now belongs to this group
sudo chmod 640 /etc/model-api/app.conf             # root writes, the group reads, others nothing
```

**Folders కొంచెం వేరు.** Folder మీద "read" అంటే లోపల ఉన్న పేర్లు చూడొచ్చు. "Execute" అంటే లోపలికి **వెళ్లొచ్చు**. అందుకే file permissions బాగున్నా దాన్ని చేరలేకపోవచ్చు: పైన ఉన్న ఏదో folder మూసి ఉంది. Office గది తాళం ఉంది, కానీ building తాళం లేదు అన్నట్టు.

---

## 3. Processes & Services {#3-processes--services}

**Process** అంటే run అవుతున్న program. ప్రతి process కి ఒక number ఉంటుంది. దాన్ని **PID** అంటారు:

```bash
pgrep -af uvicorn           # ఇది run అవుతోందా? (PID, command చూపిస్తుంది)
top                         # CPU, memory ఎంత వాడుతున్నాయో live గా చూపించు (htop ఇంకా బాగుంటుంది)
kill 4512                   # "దయచేసి ఆగు" అని చెప్పు (SIGTERM)
kill -9 4512                # బలవంతంగా ఆపు (SIGKILL). వేరే దారి లేనప్పుడే వాడండి, సర్దుకునే టైమ్ కూడా ఇవ్వదు
```

Kubernetes కూడా ఒక Pod ని ఆపేటప్పుడు ఇదే చేస్తుంది. ముందు SIGTERM పంపుతుంది, కొంతసేపు ఆగుతుంది, అప్పటికీ ఆగకపోతే SIGKILL పంపుతుంది.

ఒక program ఎలా ముగిసిందో దాని **exit code** చెప్తుంది. `0` అంటే success. ఇంకేదైనా అయితే fail అయినట్టు. ఈ రెండూ గుర్తుపెట్టుకోండి:

| Code | అర్థం | మామూలుగా కారణం ఏంటి? |
|---|---|---|
| `137` | 128 + 9: SIGKILL తో ఆపేశారు | చాలాసార్లు **memory అయిపోవడం** (out of memory) |
| `143` | 128 + 15: SIGTERM తో ఆగింది | మామూలుగా ఆపమని అడిగారు, ఆగింది |

### systemd తో Services {#services-with-systemd}

Server on అవ్వగానే services ని start చేసేది, crash అయితే మళ్లీ start చేసేది **systemd**. దానికి ఇలా ఒక file రాసి చెప్తాం:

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
sudo systemctl daemon-reload            # కొత్త file ని చదువు
sudo systemctl enable --now model-api   # ఇప్పుడే start చెయ్, server on అయిన ప్రతిసారీ కూడా start చెయ్
systemctl status model-api              # బాగానే నడుస్తోందా?
journalctl -u model-api -f              # దీని logs live గా చూపించు
journalctl -u model-api --since "1 hour ago" -p err   # గత గంటలో వచ్చిన errors మాత్రమే
```

### Reading `systemctl status` {#reading-systemctl-status}

Service మొదలవ్వకపోతే, ఎందుకో చాలాసార్లు ఈ ఒక్క screen చెప్పేస్తుంది:

```text
● model-api.service - Model API
     Loaded: loaded (/etc/systemd/system/model-api.service; enabled)
     Active: activating (auto-restart) (Result: exit-code)
    Process: 4512 ExecStart=/opt/model-api/.venv/bin/uvicorn (code=exited, status=203/EXEC)
```

పైనుంచి కిందికి చదవండి:

- **Loaded ... enabled:** systemd కి ఈ service తెలుసు, boot అప్పుడు మొదలుపెడుతుంది.
- **Active: activating (auto-restart):** పదే పదే crash అవుతోంది, systemd మళ్లీ మళ్లీ ప్రయత్నిస్తోంది. "మొదలవుతోంది" అని పొరబడకండి.
- **status=203/EXEC:** systemd ఆ program ని **అసలు** నడపలేకపోయింది. Path తప్పు, లేదా file కి execute permission లేదు. మీ Python code మొదలే అవ్వలేదు, అందుకే code చదవడం సమయం వృథా.

Program మొదలై తర్వాత fail అయితే, అసలు message `journalctl -u model-api -n 50` లో ఉంటుంది. ముందు **చివరి** lines చూడండి. Python traceback లో error పేరు చివరి line లో ఉంటుంది.

ప్రతిఒక్కరూ ఒకసారి ఆశ్చర్యపోయేది: మీ సొంత environment variables service కి కనిపించవు. `API_KEY` మీ terminal లో పనిచేస్తుంది, service లో ఉండదు. ఇలాంటివి unit file లో `EnvironmentFile=` తో ఇవ్వండి, ఆ file ని owner మాత్రమే చదవగలిగేలా ఉంచండి.

---

## 4. Memory, CPU & Disk {#4-memory-cpu--disk}

| డౌట్ | Command | ఏం చూడాలి? |
|---|---|---|
| Machine మీద load ఎక్కువైందా? | `uptime` | Load average, CPU cores సంఖ్య (`nproc`) కంటే బాగా ఎక్కువ ఉందా |
| Memory అయిపోతోందా? | `free -h` | **available** అనే column చూడండి, "free" కాదు |
| Linux ఏదైనా process ని చంపేసిందా? | `sudo dmesg -T \| grep -i "killed process"` | మీ service పేరు ఉందా |
| Disk నిండిపోయిందా? | `df -h` | దాదాపు 90% దాటినది ఏదైనా |
| Space ఉంది, కానీ file save అవ్వట్లేదా? | `df -i` | **Inodes** అయిపోయి ఉంటాయి (చిన్న చిన్న files మరీ ఎక్కువైతే ఇలా అవుతుంది) |
| GPU ఏం చేస్తోంది? | `nvidia-smi` | Memory, utilization, temperature |

కొత్తవాళ్లు "free" memory తక్కువ ఉందని కంగారు పడుతుంటారు. నిజానికి ఖాళీగా ఉన్న memory ని Linux, files ని cache చేయడానికి వాడుకుంటుంది. Programs కి అవసరమైతే వెంటనే తిరిగి ఇచ్చేస్తుంది. అందుకే **available** అనే number చూడాలి.

### What does load average really say? {#what-does-load-average-really-say}

`uptime` చివర్లో మూడు numbers ఉంటాయి, ఉదాహరణకి `load average: 12.4, 6.1, 2.0`. గత 1, 5, 15 నిమిషాల్లో నడుస్తున్న లేదా ఎదురుచూస్తున్న పనుల సగటు అవి.

వాటిని CPU cores తో పోల్చండి. Cores అంటే shop లో billing counters అనుకోండి. 4 counters ఉండి load 4 అంటే అందరూ busy, ఎవరూ ఆగట్లేదు. Load 12 అంటే 8 మంది customers line లో నిలబడ్డారు. మూడు numbers ని కుడి నుంచి ఎడమకి చదివితే (2, తర్వాత 6, తర్వాత 12) **ఇంకా దారుణం అవుతోందని** తెలుస్తుంది. ఉల్టాగా ఉంటే తుఫాను తగ్గుతోందని అర్థం.

### A full disk, solved {#a-full-disk-solved}

"No space left on device" వింత వింతగా ఇబ్బంది పెడుతుంది: login అవ్వదు, databases ఆగిపోతాయి, logs రావు. ఈ వరుసలో వెళ్లండి:

1. `df -h` చూస్తే `/` 100% ఉంది.
2. `sudo du -xh / --max-depth=1 | sort -h` చూస్తే `/var` అన్నిటికంటే పెద్దది. దొరికేదాకా ఒక్కో level లోపలికి వెళ్లండి: 60 GB `app.log`.
3. Program వాడుతుండగా ఆ log ని delete చేయకండి. Program ఆ file ని మూసేదాకా చోటు **ఖాళీ అవ్వదు**. బదులుగా దాన్ని ఖాళీ చేయండి: `sudo truncate -s 0 /var/log/app.log`.
4. అసలు కారణం సరిచేయండి: **logrotate** పెట్టండి, పాత logs compress అయ్యి తామే పోతాయి.

Disk నిండిందని `df` అంటున్నా, `du` కి files దొరకకపోతే, step 3 లో చెప్పింది ఇప్పటికే జరిగి ఉంటుంది. Delete అయినా ఇంకా తెరిచే ఉన్న files ని `sudo lsof +L1` చూపిస్తుంది. ఆ program restart చేస్తే చోటు తిరిగి వస్తుంది.

---

## 5. Text తో పని చేయడం {#5-working-with-text}

**Pipe** (`|`) ఒక command output ని తీసుకెళ్లి తర్వాత command కి ఇస్తుంది. చిన్న చిన్న tools ని ఇలా కలిపితే పెద్ద ప్రశ్నలకి కూడా జవాబు దొరుకుతుంది.

ఉదాహరణకి ఈ access log చూడండి. ఇందులో time, method, path, status, ఎన్ని milliseconds పట్టింది అనేవి ఉన్నాయి:

```text
10:00:01 POST /predict 200 120
10:00:02 POST /predict 500 30
10:00:03 GET /health 200 2
10:00:04 POST /predict 200 340
10:00:05 POST /embed 500 25
```

```bash
grep " 500 " access.log                                 # errors మాత్రమే చూపించు

awk '{print $4}' access.log | sort | uniq -c            # ఏ status code ఎన్నిసార్లు వచ్చింది?
#   3 200
#   2 500

awk '$3 == "/predict" {sum += $5; n++} END {print sum/n}' access.log   # /predict కి సగటున ఎంత టైమ్ పట్టింది?
# 163.333
```

| Tool | ఏం చేస్తుంది? |
|---|---|
| `grep` | Lines వెతుకుతుంది (`-i`: capital, small letters తేడా చూడదు, `-r`: folders లో కూడా వెతుకుతుంది, `-C 3`: చుట్టుపక్కల lines కూడా చూపిస్తుంది) |
| `awk` | Columns తో పని చేస్తుంది |
| `sed` | ఒక పదాన్ని వెతికి మారుస్తుంది: `sed 's/old/new/g' file` |
| `sort`, `uniq -c` | వరుసలో పెడుతుంది, ఒకే line ఎన్నిసార్లు వచ్చిందో లెక్కపెడుతుంది |
| `jq` | JSON చదువుతుంది: `kubectl get pods -o json \| jq -r '.items[].metadata.name'` |

Output ఎక్కడికి వెళ్లాలో కూడా మీరే చెప్పొచ్చు. `> file` అంటే పాతది తీసేసి రాస్తుంది. `>> file` అంటే చివర్లో కలుపుతుంది. `2>&1` అంటే errors ని కూడా మామూలు output వెళ్లే చోటికే పంపుతుంది.

### Build a pipe one step at a time {#build-a-pipe-one-step-at-a-time}

పొడవైన pipe ని ఎవరూ ఒకేసారి రాయరు. ఒక ముక్క కలిపి, output చూసి, తర్వాతిది కలుపుతారు. **ఏ paths అన్నిటికంటే slow** అని తెలుసుకోవాలి అనుకుందాం:

```bash
awk '{print $5, $3}' access.log                         # 1. keep only the time and the path
awk '{print $5, $3}' access.log | sort -rn              # 2. biggest number first
awk '{print $5, $3}' access.log | sort -rn | head -2    # 3. only the top two
# 340 /predict
# 120 /predict
```

ఇక error rate. Incident అప్పుడు అందరూ ముందు అడిగే number ఇదే:

```bash
awk '$4 >= 500 {bad++} END {print bad / NR * 100 "%"}' access.log
# 40%
```

`awk` ని ఇలా చదవండి: column 4 లో 500 లేదా ఎక్కువ ఉన్న ప్రతి line కి `bad` కి 1 కలుపు. `END` లో, మొత్తం lines సంఖ్య `NR` తో భాగించు.

అందరినీ ఆశ్చర్యపరిచే విషయం: `uniq -c` **పక్కపక్కనే** ఉన్న repeats మాత్రమే లెక్కిస్తుంది. ముందు `sort` లేకపోతే లెక్క తప్పు వస్తుంది, ఏ warning రాదు.

---

## 6. Shell Scripts ని safe గా రాయడం {#6-writing-safe-shell-scripts}

మామూలుగా shell script లో **ఒక error వచ్చినా ఆగదు, తర్వాత line కి వెళ్లిపోతుంది**. ఇది ప్రమాదం. అందుకే ప్రతి script ని ఇలా మొదలుపెట్టండి:

```bash
#!/usr/bin/env bash
set -euo pipefail
```

| Setting | ఏం చేస్తుంది? |
|---|---|
| `-e` | ఏదైనా command fail అయితే ఆగిపోతుంది (`if` లోపల లాంటి కొన్ని చోట్ల తప్ప) |
| `-u` | Value ఇవ్వని variable వాడితే ఆగిపోతుంది |
| `-o pipefail` | Pipe లో **ఏ ఒక్క** command fail అయినా, మొత్తం fail అయినట్టే |

ఇప్పుడు ఒక పూర్తి example. Deploy చేశాక, service సరిగ్గా పనిచేసే వరకు ఈ script wait చేస్తుంది:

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

దీన్ని `wait-healthy.sh` అనే file లో save చేయండి. ఒక్కసారి run చేయడానికి permission ఇస్తే, తర్వాత ఎప్పుడైనా వాడుకోవచ్చు:

```bash
chmod +x wait-healthy.sh
./wait-healthy.sh http://localhost:8000/health 20
```

Fail అయితే చివర్లో `exit 1` ఇస్తోంది కదా, అది చూసి CI pipeline కూడా ఆగిపోతుంది.

**మంచి అలవాట్లు:**

- **Variables ని ఎప్పుడూ quotes లో పెట్టండి:** `$file` కాదు, `"$file"`. లేకపోతే పేరులో space ఉన్న ఒక file, రెండు files లా కనిపిస్తుంది.
- **ShellCheck తో scripts ని check చేయండి.** కొత్తవాళ్లు చేసే తప్పులు చాలావరకు అదే పట్టేస్తుంది.
- **Passwords, keys ని script లో కానీ, command line లో కానీ పెట్టకండి.** Process list లో, shell history లో అవి వేరేవాళ్లకి కనిపించొచ్చు.
- **Script లో logic పెరిగినా, 100 lines దాటినా Python కి మారిపోండి.**

### The story behind `set -euo pipefail` {#the-story-behind-set--euo-pipefail}

ఆ safety line లేని ఒక cleanup script:

```bash
cd /data/old-models
rm -rf *
```

ఒకరోజు disk mount అవ్వలేదు, అంటే `/data/old-models` లేదు. `cd` fail అయ్యి error print చేసింది. Script మాత్రం **ముందుకే వెళ్లింది**, మొదలైన folder లోనే నిలబడి అక్కడున్న అన్నిటినీ delete చేసేసింది. `set -e` ఉంటే మొదటి line దగ్గరే ఆగేది.

`-u` ఇలాంటి ఇంకో ప్రమాదం నుంచి కాపాడుతుంది. `rm -rf "$TARGET/files"` లో variable పేరు తప్పైనా, ఖాళీగా ఉన్నా path `/files` అయిపోతుంది. `-u` ఉంటే, పెట్టని variable దగ్గర script ఆగిపోతుంది.

### Running it on a schedule {#running-it-on-a-schedule}

`cron` అన్నిటికంటే సింపుల్ scheduler. `crontab -e` మీ jobs list తెరుస్తుంది:

```text
# minute hour day month weekday   command
30 2 * * *   /opt/scripts/cleanup.sh >> /var/log/cleanup.log 2>&1
```

అంటే ప్రతి రాత్రి 2:30 కి. మూడు విషయాలు గుర్తుంచుకోండి: cron మీ మామూలు settings load చేయదు, అందుకే పూర్తి paths వాడండి. Output ఎక్కడైనా దాచండి, లేకపోతే fail అయినట్టు ఎప్పటికీ తెలియదు. ఎవరూ చూడట్లేదు కాబట్టి, **బాగా అయినప్పుడు** script మీ monitoring కి చెప్పాలి. "24 గంటల్లో success లేదు" అనే alert, job అసలు నడవని రాత్రిని కూడా పట్టేస్తుంది.

---

## 7. Networking Basics {#7-networking-basics}

Network లో data పంపడం అంటే ఒక ఉత్తరం post చేయడం లాంటిది:

| Network లో | దేనిలాంటిది? | Example |
|---|---|---|
| **IP address** | Building address | `10.0.2.15` |
| **Port** | Flat number | HTTPS కి `443` |
| **DNS** | Phone లో contacts list | `api.example.com` → `203.0.113.10` |
| **Firewall** | Gate దగ్గర watchman | "Port 443 కి వచ్చేవాళ్లనే లోపలికి పంపు" |
| **Load balancer** | వచ్చినవాళ్లని ఖాళీగా ఉన్న counter కి పంపే receptionist | ఒకటే address, వెనక చాలా servers |

**Private addresses** (`10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`) ఒక network లోపల మాత్రమే పనిచేస్తాయి. Internet నుంచి నేరుగా వాటికి చేరుకోలేం.

**CIDR** అంటే కొన్ని addresses ని కలిపి ఒక range గా రాసే పద్ధతి. Slash తర్వాత ఉన్న number, ఎన్ని bits మారకుండా ఉంటాయో చెప్తుంది. అందుకే **number పెద్దదైతే network చిన్నది**:

| Range | ఎన్ని addresses? |
|---|---|
| `10.0.0.0/16` | 65,536 |
| `10.0.1.0/24` | 256 |
| `10.0.1.5/32` | ఒక్కటే |

Week 4 లో cloud networks create చేసేటప్పుడు ఇవి వాడతాం. మామూలుగా load balancers ని **public subnets** లో పెడతారు. మిగతావన్నీ, ముఖ్యంగా databases ని, **private** subnets లో పెడతారు.

ఈ ports గుర్తుపెట్టుకోండి: `22` SSH, `80` HTTP, `443` HTTPS, `5432` PostgreSQL, `6379` Redis, `6443` Kubernetes API.

**TCP, UDP తేడా ఏంటి?** TCP, data అంతా సరైన వరుసలో చేరిందో లేదో check చేస్తుంది (websites, databases). UDP పంపేసి ఊరుకుంటుంది. అది fast, కానీ చేరుతుందని guarantee లేదు (చాలావరకు DNS, live video).

### Where does 256 come from? {#where-does-256-come-from}

IPv4 address లో 32 bits ఉంటాయి. `10.0.1.0/24` లో మొదటి 24 fix అయిపోయాయి, 8 ఖాళీ. ప్రతి bit కి ఎంపికలు రెట్టింపు: 2⁸ = **256**. `/16` అయితే 16 bits ఖాళీ: 2¹⁶ = 65,536. CIDR రహస్యం మొత్తం ఇంతే.

Kubernetes cluster plan చేసేటప్పుడు ఇది ముఖ్యం. చాలా cloud setups లో machine కి మాత్రమే కాదు, ప్రతి **Pod** కి మీ subnet నుంచి ఒక address కావాలి. 50 nodes, ఒక్కోదానిలో 30 Pods అంటే 1,500 addresses. `/24` దానికి చాలా ముందే అయిపోతుంది. కొత్త Pods అర్థంకాని networking error తో ఎప్పటికీ ఆగిపోతాయి. Network ని తర్వాత పెంచడం కష్టం, అందుకే కావాలనుకున్నదాని కంటే పెద్దదిగా మొదలుపెట్టండి, ఉదాహరణకి `/20` (4,096 addresses).

ప్రతి subnet లో cloud providers కొన్ని addresses తమ కోసం ఉంచుకుంటాయి (AWS, Azure ఐదు తీసుకుంటాయి), అందుకే నిజమైన సంఖ్య కొంచెం తక్కువ.

---

## 8. DNS, HTTP & TLS {#8-dns-http--tls}

మీరు `https://api.example.com` open చేస్తే వెనక ఇదంతా జరుగుతుంది:

```text
1. DNS     "దీని address ఏంటి?"              → 203.0.113.10
2. TCP     "Port 443 కి connect అవ్వొచ్చా?"    → అవ్వొచ్చు
3. TLS     "నువ్వు ఎవరో prove చెయ్"           → certificate check అయింది, encryption మొదలైంది
4. HTTP    "GET /health"                    → 200 OK
```

ప్రతి step fail అయితే వేరే error వస్తుంది. కాబట్టి error message చూస్తేనే **ఏ step** లో సమస్య ఉందో తెలిసిపోతుంది:

| Error | Step | మామూలుగా కారణం ఏంటి? |
|---|---|---|
| `Could not resolve host` | DNS | పేరు తప్పు, లేదా DNS పనిచేయట్లేదు |
| `Connection refused` | TCP | Server ఉంది, కానీ ఆ port మీద ఏ program వినట్లేదు |
| `Connection timed out` | TCP | చాలాసార్లు firewall ఏమీ చెప్పకుండా traffic ని ఆపేస్తుంది |
| `certificate has expired` | TLS | Certificate ని renew చేయండి. ఇకమీదట అది automatic గా అయ్యేలా పెట్టండి |
| `401` / `403` | HTTP | Login అవ్వలేదు / permission లేదు |
| `502` / `503` / `504` | HTTP | Proxy బాగానే ఉంది, కానీ దాని వెనక app పాడైంది / అందుబాటులో లేదు / మరీ slow గా ఉంది |

**Refused** కి, **timed out** కి తేడా తెలిస్తే చాలు, మీకు గంటల టైమ్ ఆదా అవుతుంది.

```bash
dig +short api.example.com                     # DNS పనిచేస్తోందా?
nc -zv api.example.com 443                     # ఆ port కి చేరుకోగలనా?
curl -v https://api.example.com/health         # ప్రతి step చూపించు
ss -tlnp                                       # ఈ machine లో ఏ programs ఏ ports మీద వింటున్నాయి?
curl -o /dev/null -s -w "dns %{time_namelookup}  connect %{time_connect}  first byte %{time_starttransfer}\n" https://api.example.com
```

ఇంకో common సమస్య: ఒక service `127.0.0.1` మీద వింటుంటే, **అదే machine లేదా అదే container** లోంచి మాత్రమే దాన్ని చేరుకోగలం. బయటి నుంచి కూడా రావాలంటే అది `0.0.0.0` మీద వినాలి. అప్పుడు ఎవరు connect అవ్వొచ్చో firewall తో control చేయాలి.

### "Refused" and "timed out", in everyday words {#refused-and-timed-out-in-everyday-words}

- **Refused:** మీరు తలుపు కొట్టారు, వెంటనే లోపలి నుంచి "ఆ పేరుతో ఇక్కడ ఎవరూ లేరు!" అని అరిచారు. Machine బతికే ఉంది, దాన్ని చేరగలుగుతున్నారు. మీ **program** నడవట్లేదు, లేదా వేరే port లో వింటోంది. Server లో చూడండి: `ss -tlnp`.
- **Timed out:** తలుపు కొట్టారు, నిశ్శబ్దం. దారిలో ఏదో మీ message ని మింగేసింది. మామూలుగా firewall లేదా security group, లేదా address తప్పు. Program చూసి లాభం లేదు. **Network** చూడండి.

అంటే మొదటిది service చూడమంటుంది, రెండోది దారి చూడమంటుంది. రెండూ వేరే problems, చాలాసార్లు వేరే teams సరిచేస్తాయి.

### The localhost trap in containers {#the-localhost-trap-in-containers}

ప్రతి beginner ఇందులో పడతారు, అందుకే మెల్లగా చూద్దాం. Container లో ఉన్న మీ app, మీ laptop మీద ఉన్న PostgreSQL ని `localhost:5432` తో చేరాలనుకుంటోంది. PostgreSQL నడుస్తూనే ఉంది, అయినా "connection refused" వస్తోంది.

కారణం: ప్రతి container కి **సొంత** localhost ఉంటుంది. Container లోపల `localhost` అంటే "ఈ container" అని, అందులో database లేదు. Docker Compose లో `postgres:5432` లాగా service పేరు వాడండి. Kubernetes లో Service పేరు వాడండి. రెండూ ఈ వారంలోనే చూస్తారు.

---

## 9. SSH {#9-ssh}

**SSH** తో వేరే machine లో terminal ని secure గా open చేయొచ్చు. Passwords కాకుండా keys వాడండి:

```bash
ssh-keygen -t ed25519 -C "asha laptop"        # ఒక private key, ఒక .pub public key తయారుచేస్తుంది
ssh-copy-id asha@server.example.com           # PUBLIC key ని server లో పెట్టు
ssh asha@server.example.com
```

**Public** key అంటే తాళం కప్ప లాంటిది, ఎవరికైనా ఇవ్వొచ్చు. **Private** key అంటే దాన్ని తెరిచే తాళంచెవి. అది మీ machine దాటి బయటికి వెళ్లకూడదు.

Tunnel తో, internet కి open చేయకుండానే ఒక private service ని మీ laptop నుంచి వాడుకోవచ్చు:

```bash
ssh -L 5433:db.internal:5432 asha@bastion.example.com   # ఇప్పుడు localhost:5433 కి వెళ్తే database కి చేరుతుంది
```

ఇప్పటి modern platforms లో servers లోకి SSH చేయాల్సిన అవసరం చాలా తక్కువ ఉండాలి. ఎందుకంటే చేత్తో చేసిన మార్పులని ఎవరూ review చేయలేరు, మళ్లీ అదేలా చేయడం కూడా కష్టం. **ఏం జరిగిందో చూడటానికి** SSH వాడండి, **మార్చడానికి** code వాడండి (Week 4). చాలా clouds లో keys లేకుండానే, ఎవరు ఏం చేశారో record అయ్యేలా access ఇచ్చే tools కూడా ఉన్నాయి. ఉదాహరణకి AWS Session Manager.

### Save your connections in one file {#save-your-connections-in-one-file}

పొడవైన addresses ప్రతిసారీ type చేయడం విసుగు. `~/.ssh/config` లో పెట్టేయండి:

```text
Host gpu-box
    HostName 10.0.2.15
    User asha
    IdentityFile ~/.ssh/id_ed25519
    ProxyJump asha@bastion.example.com
```

ఇక `ssh gpu-box` చాలు. `ProxyJump` తనంతట తానే **bastion** ద్వారా వెళ్తుంది: బయటి నుంచి చేరగలిగే ఒకే ఒక్క కాపలా machine అది, GPU server మాత్రం private గానే ఉంటుంది. `scp model.bin gpu-box:/data/` కూడా ఇదే entry వాడి files copy చేస్తుంది.

### When SSH says no {#when-ssh-says-no}

| Message | ఏం చూడాలి |
|---|---|
| `Permission denied (publickey)` | User పేరు తప్పు, లేదా మీ public key server లో లేదు. ఏ keys ప్రయత్నించిందో `ssh -v` చూపిస్తుంది |
| `UNPROTECTED PRIVATE KEY FILE` | మీ key ని వేరేవాళ్లు చదవగలరు. దానిమీద `chmod 600` చేయండి |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | Server ని మళ్లీ కట్టారు, **లేదా** ఎవరో దానిలా నటిస్తున్నారు. పాత entry తీసేసే ముందు అడగండి |

---

## 10. సమస్యని ఎలా కనిపెట్టాలి? {#10-a-troubleshooting-method}

ఏదో ఒకటి మార్చి చూద్దాం అని గుడ్డిగా try చేయకండి. ఒక detective లా ఆలోచించండి:

```text
1. అసలు ఏం కనిపిస్తోంది?           ("పాడైంది" కాదు, నిజమైన error message ఏంటి)
2. ఈమధ్య ఏం మారింది?              (deploys, config, certificates, traffic)
3. ఎక్కడి దాకా పనిచేస్తోంది?          (దారిలో ప్రతి step ని test చేయండి)
4. ఒకసారికి ఒకటే అనుమానం, ఒకటే test
5. సరిచేయండి, సరైందో లేదో చూడండి, రాసిపెట్టుకోండి
```

**ఒక example చూద్దాం: "Model API పనిచేయట్లేదు."**

| ఏం check చేశాం? | ఏం వచ్చింది? | దాని అర్థం ఏంటి? |
|---|---|---|
| `curl -v https://api.example.com/health` | `502` | DNS, network, TLS బాగానే ఉన్నాయి. Proxy వెనక ఉన్న app లోనే సమస్య |
| `systemctl status model-api` | Failed, exit code 137 | దాన్ని ఎవరో బలవంతంగా ఆపేశారు |
| `dmesg -T \| grep -i "killed process"` | `Killed process 4512 (uvicorn)` | Memory అయిపోయింది, అందుకే Linux దాన్ని ఆపేసింది |
| `journalctl -u model-api` | దానికి కొంచెం ముందే "Loading model v7" | ఈరోజే ఇంకా పెద్ద model release చేశారు |

**ఇప్పటికి ఏం చేయాలి?** పాత model కి తిరిగి వెళ్లండి. **మళ్లీ జరగకుండా ఏం చేయాలి?** CI లోనే memory ఎంత వాడుతోందో test చేయండి. Memory నిండబోతుంటే alert వచ్చేలా పెట్టండి.

ఐదు నిమిషాలు, నాలుగు commands. ఊహించి చేసింది ఏమీ లేదు.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Permissions** | ఎంత అవసరమో అంతే access ఇవ్వండి, `777` ఎప్పుడూ వద్దు |
| **Processes** | SIGTERM అడుగుతుంది, SIGKILL బలవంతంగా ఆపుతుంది. 137 అంటే చాలాసార్లు memory అయిపోయినట్టు |
| **systemd, journalctl** | Services ని నడపడానికి, వాటి logs చదవడానికి |
| **Pipes** | చిన్న tools కలిపితే పెద్ద పనులు అవుతాయి |
| **Safe scripts** | `set -euo pipefail` పెట్టండి, variables ని quotes లో రాయండి |
| **Networking** | Address, port, DNS, firewall |
| **DNS → TCP → TLS → HTTP** | ఏ step fail అయిందో error చెప్తుంది |
| **Troubleshooting** | దారి వెంట ఒక్కో step చూడండి, ఒకసారికి ఒకటే test చేయండి |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **production లో "అస్సలు అర్థం కావట్లేదు" అనిపించే సమస్యలు చాలావరకు, మనం ఇంకా చూడని చిన్న విషయాలే.** వాటిని చూడటానికే ఈ tools.

తర్వాత **Advanced Git & CI/CD Engineering** లో, మీ code ని version control లో పెడతాం. Code మారిన ప్రతిసారీ ఈ commands ని automatic గా run చేసే pipelines కూడా కడతాం.
