---
title: "Docker & Container Security Engineering"
description: "చిన్నగా, fast గా, secure గా ఉండే Docker images ఎలా కట్టాలో నేర్చుకోండి: multi-stage builds, non-root containers, scanning, SBOM, signing, runtime security."
weight: 20
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో CI/CD pipelines మీ code ని automatic గా build చేసి పంపుతాయని చూశాం. ఈ page లో అవి **ఏం** పంపుతాయో చూద్దాం: **container images**.

ఒక ఉదాహరణ. 1950ల కంటే ముందు, ships లోకి సరుకు ఒక్కొక్కటిగా ఎక్కించేవాళ్లు: బస్తాలు, పీపాలు, రకరకాల పెట్టెలు. చాలా టైమ్ పట్టేది, వస్తువులు పాడయ్యేవి, పోయేవి. తర్వాత **standard shipping container** వచ్చింది. ఒకే size, ఒకే shape. లోపల ఏమున్నా సరే, ప్రపంచంలో ఏ crane అయినా, ship అయినా, lorry అయినా దాన్ని మోయగలదు. Software containers కూడా అంతే. మీ code, దానికి కావాల్సిన runtime, libraries అన్నీ ఒకే package లో పెడతాం. అది laptop లో, CI లో, production లో ఒకేలా నడుస్తుంది.

ఈ page లో రెండు భాగాలు ఉన్నాయి:

| భాగం | Sections | దేనికి జవాబు చెప్తుంది? |
|---|---|---|
| **మంచి images కట్టడం** | 1–9 | App ని చిన్న, fast, నమ్మదగిన container లో ఎలా పెట్టాలి? |
| **Security** | 10–14 | Image లోపల ఏముంది? ఎవరైనా మార్చారా? Run అవుతున్నప్పుడు సరిగ్గా ప్రవర్తిస్తోందా? |

```text
Dockerfile ──► docker build ──► image ──► scan + SBOM + sign ──► registry ──► docker run / Kubernetes ──► running container
  (recipe)                    (packaged                                       (pulled and started)       (watched at runtime)
                               meal)
```

ముందు ఈ పదాలు తెలుసుకోండి:

| పదం | అర్థం |
|---|---|
| **Image** | Pack చేసిన app. Files తో పాటు ఏం run చేయాలి, ఏ port అనే details. దీన్ని మార్చలేం (read-only) |
| **Container** | Run అవుతున్న image (Week 2 లో class నుంచి object చేసినట్టు) |
| **Dockerfile** | Image ఎలా తయారుచేయాలో చెప్పే recipe |
| **Registry** | Images దాచే store (Docker Hub, AWS ECR, GitHub Container Registry) |
| **Tag / digest** | మనకి అర్థమయ్యే version పేరు (`:v2.1.0`) / ఆ image content కి కచ్చితమైన వేలిముద్ర (`@sha256:...`) |

---

## 1. Containers అంటే ఏంటి? {#1-containerization-fundamentals}

> **ఒక్క మాటలో:** Container అంటే తన సొంత గదిలో run అయ్యే మామూలు program. అది ఏం **చూడొచ్చో** (namespaces), ఎంత **వాడొచ్చో** (cgroups) Linux నిర్ణయిస్తుంది.

Containers రాకముందు deploy చేయడం నిజంగా తలనొప్పి. మీరు Mac laptop లో Python 3.9 తో app రాస్తారు. Staging server లో Ubuntu, Python 3.7. Production లో CentOS, Python 3.8. ఒక్కో చోట libraries versions వేరు, file paths వేరు, settings వేరు. మీ laptop లో బ్రహ్మాండంగా పనిచేసింది, production లో ఎందుకో పనిచేయదు. "It works on my machine" అనేది అందుకే industry లో పెద్ద joke అయింది.

దీనికి మొదటి solution **virtual machines (VMs)**. App తో పాటు మొత్తం OS ని కూడా ఒక image లో pack చేస్తారు. అన్ని చోట్లా ఒకేలా ఉంటుంది, కానీ చాలా బరువు. GBల size, start అవ్వడానికి నిమిషాలు. 50 services కావాలంటే 50 పూర్తి OS లు, ఒక్కోటి GBల RAM తింటుంది.

**Containers** అదే సమస్యని వేరేలా తీరుస్తాయి. ప్రతి app కి వేరే OS kernel పెట్టకుండా, అన్నీ **host machine kernel నే పంచుకుంటాయి**. Linux లో ఉన్న రెండు features తో ఒక్కో app ని విడివిడిగా ఉంచుతారు: namespaces, cgroups.

**Namespaces** అంటే గోడలు. ప్రతి container కి "ఈ machine లో నేను ఒక్కడినే ఉన్నాను" అనిపించేలా చేస్తాయి:

- **PID namespace**: container తన processes ని మాత్రమే చూడగలదు.
- **Network namespace**: సొంత network, సొంత ports. రెండు containers రెండూ port 8080 వాడినా గొడవ ఉండదు.
- **Mount namespace**: సొంత files. Host files కనిపించవు.
- **UTS namespace**: సొంత hostname. **IPC namespace**: processes మధ్య మాటలు కూడా వేరు.

**Cgroups** (control groups) అంటే హద్దులు. ఒక container ఎంత CPU, memory, network, disk వాడొచ్చో ఇవి control చేస్తాయి. "2 CPUs, 4GB RAM" అని చెప్తే అంతే. Memory అంతకంటే ఎక్కువ వాడబోతే, kernel (OOM killer) ఆ process ని ఆపేస్తుంది.

Image అంటే మారని ఒక blueprint. దాన్ని run చేసినప్పుడు, దాని పైన రాయడానికి వీలున్న ఒక పలుచని layer పెట్టి process ని start చేస్తారు. Container లో files మార్చినా అసలు image మారదు.

| | Virtual machine | Container |
|---|---|---|
| **విడిగా ఉంచేది** | Hypervisor. ప్రతి VM కి సొంత OS kernel | Linux namespaces + cgroups. అందరికీ ఒకే host kernel |
| **Size** | GBలు (మొత్తం OS) | MBల నుంచి కొన్ని GBలు (app, దాని libraries మాత్రమే) |
| **Start అవ్వడానికి** | నిమిషాలు | Milliseconds నుంచి seconds |
| **ఒక machine లో ఎన్ని?** | కొన్ని మాత్రమే | పదులు, వందలు |
| **ఎంత గట్టిగా విడిగా ఉంటాయి?** | ఎక్కువ (kernels వేరు) | తక్కువ (kernel లో bug ఉంటే అన్నిటికీ ప్రమాదం). అందుకే కింద security sections ముఖ్యం |

Kernel ఒకటే కాబట్టి containers చాలా తేలిక. 50 containers కి 50 VMs కంటే చాలా తక్కువ memory సరిపోతుంది.

Image లో app కి కావాల్సిన అన్నీ ఉంటాయి: code, సరైన runtime version, libraries, config. ఒకసారి build చేస్తే laptop, CI, staging, production అన్ని చోట్లా ఒకేలా నడుస్తుంది. "నా machine లో పనిచేస్తోంది" అనేది "ఈ container లో పనిచేస్తోంది" అవుతుంది, ఆ container అన్ని చోట్లా ఒకటే.

Docker install చేసి ఉంటే ఇది try చేయండి:

```bash
docker run --rm -it python:3.12-slim python -c "import sys; print(sys.version)"
# Downloads the image the first time, starts a container, prints the Python version, and removes the container (--rm)

docker images          # images stored locally
docker ps -a           # containers (running and stopped)
```

---

## 2. మంచి Dockerfile ఎలా రాయాలి? {#2-dockerfile-best-practices}

> **ఒక్క మాటలో:** చిన్న, version fix అయిన base image తో మొదలుపెట్టండి. తక్కువగా మారేవి ముందు, మీ code చివర్లో copy చేయండి. Secrets, చెత్త files ని image లోకి రానివ్వకండి.

Dockerfile అంటే image తయారుచేసే recipe. Docker, Buildah, Kaniko లాంటి tools అందులోని instructions ని వరుసగా చేస్తాయి. సరిగ్గా రాయకపోతే images పెద్దవి, slow, security తక్కువ అవుతాయి. ఒక్కో అలవాటు, అది ఎందుకో చూద్దాం.

**Base image జాగ్రత్తగా ఎంచుకోండి.** Dockerfile మామూలుగా `FROM` తో మొదలవుతుంది. `FROM ubuntu:latest` అంటే మీకు అవసరం లేని వందల packages వస్తాయి. Python ML app కి `FROM python:3.12-slim` చాలా మంచిది. ఇంకా మంచిది `FROM python:3.12-slim-bookworm`, ఎందుకంటే Debian version కూడా fix అవుతుంది. `latest` ఎప్పుడూ వాడకండి. అది చెప్పకుండా మారిపోతుంది, ఈరోజు build వేరు, రేపటి build వేరు అవుతుంది.

**Library versions fix చేయండి.** `requirements.txt` లో కచ్చితమైన version రాయండి (`fastapi==0.115.6`, `fastapi>=0.100` కాదు). `pip freeze`, `uv`, `pip-tools` తో ఇవి సులువుగా వస్తాయి. లేకపోతే ఆరు నెలల తర్వాత అదే Dockerfile తో build చేస్తే వేరే app వస్తుంది. అలా వచ్చే bugs కనిపెట్టడం చాలా కష్టం.

**తక్కువ మారేవి పైన, ఎక్కువ మారేవి కింద.** Build speed కి అన్నిటికంటే ముఖ్యమైన rule ఇదే. ప్రతి instruction ఒక layer అవుతుంది. ఏమీ మారకపోతే Docker ఆ layer ని cache నుంచి తీసుకుంటుంది. కానీ ఒక layer మారితే, **దాని కింద ఉన్నవన్నీ** మళ్లీ మొదటి నుంచి build అవ్వాలి.

తప్పు పద్ధతి:

```dockerfile
FROM python:3.12-slim
WORKDIR /app
# Copies everything, including code that changes on every commit...
COPY . /app
# ...so this slow step re-runs every time ANY file changes
RUN pip install -r requirements.txt
```

సరైన పద్ధతి:

```dockerfile
FROM python:3.12-slim
WORKDIR /app
# Copy only the dependency list first
COPY requirements.txt .
# Cached unless requirements.txt changes
RUN pip install --no-cache-dir -r requirements.txt
# Code changes only invalidate this last, fast layer
COPY . .
```

> **గమనిక:** Dockerfile లో `#` comment ఎప్పుడూ సొంత line లోనే ఉండాలి. `COPY . /app  # comment` అని రాస్తే అది comment కాదు, instruction లో భాగం అనుకుంటుంది.

రెండో పద్ధతిలో `requirements.txt` మారితేనే `pip install` మళ్లీ run అవుతుంది. Code మాత్రమే మారితే చివరి `COPY` ఒక్కటే run అవుతుంది. పెద్ద projects లో ఇది 15 నిమిషాల build ని 30 seconds కి తెస్తుంది.

**Layers తగ్గించండి.** ప్రతి RUN ఒక కొత్త layer. సంబంధం ఉన్న commands ని `&&` తో కలిపి ఒకే RUN లో పెట్టండి. అప్పుడు మధ్యలో వచ్చిన చెత్తని కూడా అక్కడే తీసేయొచ్చు:

```dockerfile
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        libgomp1 \
        libsndfile1 && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*
```

వీటిని వేరు వేరు RUN లలో పెడితే, `apt-get update` తెచ్చిన files ఆ layer లో ఎప్పటికీ ఉండిపోతాయి. తర్వాత `rm -rf /var/lib/apt/lists/*` చేసినా అవి దాక్కుంటాయి అంతే, size తగ్గదు.

**`.dockerignore` వాడండి.** `.gitignore` లాంటిదే. Build కి ఏ files వెళ్లకూడదో చెప్తుంది. ఇది లేకపోతే `COPY . /app` అన్నిటినీ copy చేస్తుంది: `.git`, test data, virtual environment, అంతా. Build slow అవుతుంది, image పెద్దదవుతుంది, `.env` లో ఉన్న secrets కూడా image లోకి వెళ్లిపోవచ్చు. ఇలా మొదలుపెట్టండి:

```text
# .dockerignore
.git
.venv/
__pycache__/
*.pyc
.env
*.log
tests/
data/
models/*.pt
```

**WORKDIR పెట్టండి.** RUN లో `cd` వాడకుండా `WORKDIR` తో folder చెప్పండి. Folder లేకపోతే అదే తయారుచేస్తుంది. తర్వాత instructions అన్నీ అక్కడే run అవుతాయి.

**EXPOSE రాయండి.** `EXPOSE` నిజంగా port ని open చేయదు. "ఈ container ఈ port మీద వింటుంది" అని చెప్పే note మాత్రమే. చదివేవాళ్లకి పనికొస్తుంది.

**ENTRYPOINT, CMD సరిగ్గా వాడండి.** `ENTRYPOINT` అంటే ఎప్పుడూ run అయ్యే program. `CMD` అంటే default values, వాటిని run చేసేటప్పుడు మార్చొచ్చు. `ENTRYPOINT ["python", "-m", "model_server"]`, `CMD ["--port", "8080"]` పెడితే, `docker run myimage --port 9000` అని port మాత్రం మార్చొచ్చు.

ఎప్పుడూ list లా రాయండి (`["python", "app.py"]`), మామూలు text లా (`python app.py`) కాదు. మామూలుగా రాస్తే మీ program, ఒక shell (`/bin/sh -c`) లోపల నడుస్తుంది. Docker, Kubernetes "ఆగు" అని పంపే signal (SIGTERM) ని ఆ shell మీ app కి అందించదు. అందుకే app చక్కగా ఆగలేక, కాసేపటికి బలవంతంగా ఆపేయబడుతుంది.

అన్నీ కలిపితే:

```dockerfile
FROM python:3.12-slim-bookworm

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/

EXPOSE 8080
ENTRYPOINT ["python", "-m", "src.model_server"]
CMD ["--port", "8080"]
```

```bash
docker build -t model-server:dev .
docker run --rm -p 8080:8080 model-server:dev
```

---

## 3. Multi-Stage Builds {#3-multi-stage-builds}

> **ఒక్క మాటలో:** ఒక stage అంటే tools అన్నీ ఉన్న workshop. అక్కడ తయారైన వస్తువుని మాత్రం శుభ్రమైన చివరి image లోకి copy చేయండి.

ఇక్కడ సమస్య ఏంటంటే, app **build చేయడానికి** చాలా tools కావాలి. కానీ **run చేయడానికి** అవి అవసరం లేదు.

ఇల్లు కట్టేటప్పుడు scaffolding, cement mixer కావాలి. ఇల్లు పూర్తయ్యాక అవి ఇంట్లో ఉండవు కదా? అలాగే compilers, build tools అన్నీ final image లో ఉండిపోతే, అది అనవసరంగా GBల కొద్దీ పెరుగుతుంది.

ML లో కూడా ఇంతే. Numpy, scipy, PyTorch లాంటి వాటిని build చేయడానికి C compilers, CUDA headers కావాలి. కానీ model ని serve చేయడానికి install అయిన packages చాలు.

Multi-stage build లో ఒకే Dockerfile లో చాలా `FROM` లు ఉండొచ్చు. ప్రతి `FROM` ఒక కొత్త stage. ఒక stage నుంచి ఇంకో stage కి కావాల్సిన files మాత్రమే copy చేస్తాం. **చివరి stage మాత్రమే** final image అవుతుంది.

ML inference service కి ఒక example:

```dockerfile
# Stage 1: Builder — has all tools needed to install dependencies
FROM python:3.12 AS builder

WORKDIR /build

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies into a self-contained virtual environment
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt


# Stage 2: Runtime — minimal image with only what's needed to run
FROM python:3.12-slim AS runtime

WORKDIR /app

# Copy only the virtual environment from the builder stage
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Copy application code
COPY src/ /app/src/

# Run as non-root user
RUN useradd --create-home --shell /usr/sbin/nologin appuser
USER appuser

ENTRYPOINT ["python", "-m", "src.model_server"]
```

మొదటి stage (builder) లో పూర్తి `python:3.12` image, compilers ఉన్నాయి. అక్కడ packages అన్నీ ఒక virtual environment లో install చేస్తాం. రెండో stage (runtime) చిన్న `python:3.12-slim` తో కొత్తగా మొదలై, ఆ virtual environment ని మాత్రమే తెచ్చుకుంటుంది. Compilers, build చెత్త ఏదీ final image లోకి రాదు. ఒక జాగ్రత్త: రెండు stages లో **ఒకే Python version** ఉండాలి, OS కూడా సరిపోవాలి. లేకపోతే compile అయిన packages load అవ్వకపోవచ్చు.

**Test stage:** Build లోనే tests కూడా run చేయొచ్చు:

```dockerfile
FROM python:3.12-slim AS base
# ... install dependencies ...

FROM base AS test
COPY tests/ /app/tests/
RUN python -m pytest /app/tests/

FROM base AS production
# ... copy only production code, no test files ...
```

CI లో `docker build --target test` తో test stage మాత్రమే build చేయొచ్చు. Deploy కి production stage. Tests కి, production కి base ఒకటే కాబట్టి "tests pass, production fail" అనే సమస్య తగ్గుతుంది.

**Build arguments:** `docker build --build-arg MODEL_VERSION=v3 .` తో బయటి నుంచి values ఇవ్వొచ్చు. ఇక్కడ చాలామంది తడబడతారు. మొదటి `FROM` కంటే **ముందు** రాసిన `ARG` ని `FROM` lines లో మాత్రమే వాడగలం. Stage లోపల కావాలంటే, అక్కడ మళ్లీ ఒకసారి (value లేకుండా) రాయాలి:

```dockerfile
ARG MODEL_VERSION=v1

FROM base AS production
# Re-declare to make the build argument visible in this stage
ARG MODEL_VERSION
RUN python download_model.py --version=$MODEL_VERSION
```

**Caching:** ఇప్పటి Docker build engine, **BuildKit**, stages ని తెలివిగా cache చేస్తుంది. మారని stage ని మళ్లీ build చేయదు. Libraries మారకపోతే, మీ code మారినా builder stage cache నుంచే వస్తుంది.

ML services లో ఇది బాగా చేస్తే 8GB image 2GB కి కూడా తగ్గొచ్చు.

---

## 4. Image Layers ని చిన్నగా చేయడం {#4-image-layer-optimization}

> **ఒక్క మాటలో:** Image అంటే ఒకదాని మీద ఒకటి పెట్టిన transparent sheets. పై sheet తో కప్పేసినా కింద ఉన్నది పోదు. అందుకే చెత్త చేసిన step లోనే శుభ్రం చేయాలి.

Files మార్చే ప్రతి instruction ఒక **layer** అవుతుంది. Layer అంటే ముందు దానితో పోలిస్తే ఏం కలిసింది, ఏం మారింది, ఏం పోయింది అనే తేడా. Container run అయినప్పుడు ఈ layers అన్నీ ఒకదాని మీద ఒకటి పేర్చి, ఒకే file system లా చూపిస్తారు (overlayfs). Transparent sheets ఒకదాని మీద ఒకటి పెట్టి పై నుంచి చూసినట్టు.

గుర్తుపెట్టుకోవాల్సినవి మూడు:

**Layer ఒకసారి తయారైతే మారదు.** తర్వాత layer లో file ని delete చేసినా, పాత layer లో అది ఉంటూనే ఉంటుంది, కనిపించదు అంతే. Size తగ్గదు. అందుకే install చేసిన **అదే RUN లోనే** శుభ్రం చేయాలి.

**Layers ని images పంచుకుంటాయి.** 10 images `python:3.12-slim` తో మొదలైతే, ఆ base layers disk లో, registry లో ఒకటే copy. ఇప్పటికే ఉన్న layers ని మళ్లీ download చేయాల్సిన పని లేదు.

**Size ఎక్కువైతే start అవ్వడం ఆలస్యం.** Kubernetes ఒక Pod ని కొత్త node మీద పెడితే, ముందు image download అవ్వాలి. Traffic పెరిగి కొత్త Pods వెంటనే కావాల్సినప్పుడు, చిన్న image అంటే తొందరగా రెడీ.

**ఎలా తగ్గించాలి?**

**సంబంధం ఉన్న commands ని ఒకే layer లో పెట్టండి:**

```dockerfile
# Bad: the package lists downloaded in the first layer stay in the image forever,
# even though the last layer deletes them
RUN apt-get update
RUN apt-get install -y curl
RUN rm -rf /var/lib/apt/lists/*

# Good: one layer, only the installed package remains
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*
```

**చెత్తని అదే layer లో తీసేయండి.** `.pyc` files, `__pycache__`, pip cache, npm cache, apt lists, ఇవన్నీ install చేసిన RUN లోనే తీసేయండి.

**అవసరమైనవే install చేయండి.** ప్రతి package size పెంచుతుంది, కొత్త security సమస్యలు కూడా తెస్తుంది. apt తో `--no-install-recommends` వాడితే అడిగిన package మాత్రమే వస్తుంది. వాడని libraries ని అప్పుడప్పుడు తీసేయండి.

**Image లోపల చూడండి.** ముందు Docker commands తో మొదలుపెట్టండి. వివరంగా కావాలంటే `dive` వాడండి:

```bash
docker images model-server              # total size
docker history model-server:dev         # size added by each instruction
dive myregistry/model-server:v2.1.0     # explore files layer by layer
```

`dive` ఒక్కో layer లో ఏముంది, ఎంత size అనేది చూపిస్తుంది. అనుకోకుండా పెద్దగా ఉన్న layers, ఉండకూడని files వెంటనే తెలుస్తాయి.

**CI లో layer cache:** Cache లేకపోతే CI ప్రతిసారీ మొదటి నుంచి build చేస్తుంది. Registry cache ని ముందు page లో చూశాం. ఇంకోటి **cache mount**. Pip download చేసినవి builds మధ్య గుర్తుంచుకుంటుంది, కానీ image **లోకి రానివ్వదు**:

```dockerfile
# syntax=docker/dockerfile:1
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt
```

---

## 5. Distroless & చిన్న Base Images {#5-distroless--minimal-base-images}

> **ఒక్క మాటలో:** Image లో ఉన్న ప్రతిదానిలో security సమస్య ఉండొచ్చు, మీరు దాన్ని వాడకపోయినా. కాబట్టి మీకు పనిచేసే వాటిలో చిన్న base image ఎంచుకోండి.

Base image లో ఉన్న ప్రతి package ఒక security risk కావొచ్చు. మీరు వాడని package వల్ల మీకు లాభం సున్నా, risk మాత్రం ఉంటుంది. అందుకే ఎంత తక్కువ ఉంటే అంత మంచిది. పెద్ద వాటి నుంచి చిన్న వాటికి చూద్దాం.

**Full images** (`ubuntu:22.04`, `debian:bookworm`): Shell (`/bin/bash`), `apt`, `tar`, `gzip`, `grep`, `find` లాంటివి ఉంటాయి, ఇంకేం కావాలన్నా `apt` తో install చేసుకోవచ్చు. Debug చేయడానికి బాగుంటాయి. ఇలాంటి plain images దాదాపు 30–50MB (compressed) ఉంటాయి, కానీ `python:3.12` లాంటి పూర్తి language images కొన్ని వందల MB ఉంటాయి. కానీ production లో, ఎవరైనా మీ app ని hack చేసి లోపలికి వస్తే, వాళ్లకి కూడా ఈ tools అన్నీ రెడీగా ఉంటాయి.

**Slim** (`python:3.12-slim`, `debian:bookworm-slim`): Documentation, development headers లాంటివి తీసేస్తారు. Shell, apt ఉంటాయి. చాలా చిన్నవి, వాడటానికి కూడా సులువు.

**Alpine** (`python:3.12-alpine`): చాలా చిన్న Linux. Base కొన్ని MBలే, Python తో దాదాపు 20MB (compressed). కానీ ఇందులో మామూలు glibc బదులు **musl** అనే C library ఉంటుంది. అందుకే C code ఉన్న కొన్ని Python packages (ముఖ్యంగా PyTorch, GPU libraries) దీనిలో పనిచేయవు, లేదా చాలాసేపు compile అవ్వాలి. ML images కి Debian slim వాడటమే safe.

**Distroless**: Google maintain చేస్తుంది. ఇందులో మీ app కి కావాల్సిన runtime తప్ప **ఇంకేమీ ఉండదు**. Shell లేదు, apt లేదు, curl లేదు.

```dockerfile
# The builder's Python version must match the distroless image's (Debian 12 ships Python 3.11)
FROM python:3.11-slim-bookworm AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --target=/app/packages -r requirements.txt
COPY src/ /app/src/

FROM gcr.io/distroless/python3-debian12:nonroot AS production
COPY --from=builder /app /app
WORKDIR /app
# Tell Python where the installed packages are
ENV PYTHONPATH=/app/packages
ENTRYPOINT ["python3", "src/model_server.py"]
```

`:nonroot` tag వాడితే container మామూలు user గా run అవుతుంది, root గా కాదు (section 6 లో చూద్దాం).

Security కి ఇది చాలా మంచిది. ఎవరైనా మీ model server లో ఒక bug వాడుకుని లోపలికి వచ్చినా, వాళ్లకి Python తప్ప ఏమీ దొరకదు. Commands కొట్టడానికి shell లేదు, tools download చేయడానికి curl లేదు. ఖాళీ గదిలోకి దూరిన దొంగలా ఉంటుంది.

ఇబ్బంది ఏంటంటే, debug చేయడం కష్టం. `kubectl exec` తో లోపలికి వెళ్లి చూడలేం. Logs, metrics, traces మీద ఆధారపడాలి. Production లో అదే మంచి అలవాటు కూడా. తప్పక లోపల చూడాలంటే, `kubectl debug -it <pod> --image=busybox --target=<container>` తో tools ఉన్న ఒక తాత్కాలిక container ని దాని పక్కన తగిలించొచ్చు.

**Chainguard images**: ఇవి కూడా చాలా చిన్నవి. Security మీద ఎక్కువ దృష్టి పెట్టి, కొత్త patches తో తరచుగా rebuild చేస్తారు. అందుకే build అయిన సమయానికి మామూలుగా తెలిసిన సమస్యలు (CVEs) ఏవీ ఉండవు.

**ML images సంగతి:** PyTorch, TensorFlow, CUDA వల్ల ఇవి చాలా పెద్దవి. పూర్తిగా distroless చేయడం కష్టం. Multi-stage build చేసి, final image కి slim base వాడి, పైన చెప్పిన layer tricks వాడండి. 50MB కి రాకపోయినా, 8GB నుంచి 3GB కి తగ్గినా download టైమ్, risk, storage ఖర్చు అన్నీ బాగా తగ్గుతాయి. Week 13 లో GPU serving images గురించి ఇంకా వివరంగా చూస్తాం.

| రకం | Example | Size (compressed, సుమారు) | Shell ఉందా? | దేనికి బాగుంటుంది? |
|---|---|---|---|---|
| Full distribution | `ubuntu:24.04`, `python:3.12` | 30MB నుంచి 400MB+ | ఉంది | Build stages, debugging |
| Slim | `python:3.12-slim` | ~45MB | ఉంది | చాలా Python services కి |
| Alpine | `python:3.12-alpine` | ~20MB | ఉంది | కష్టమైన native packages లేని చిన్న services |
| Distroless / Chainguard | `gcr.io/distroless/python3-debian12` | ~20–50MB | లేదు | Secure గా ఉండాల్సిన production images |

---

## 6. Root కాని Containers {#6-non-root-containers}

> **ఒక్క మాటలో:** మీ app ని అన్ని అధికారాలు ఉన్న `root` గా run చేయకండి. ఎవరైనా దూరినా, వాళ్ల చేతిలో వీలైనంత తక్కువ power ఉండాలి.

మనం ఏమీ చెప్పకపోతే, container లో process **root** గా (UID 0) run అవుతుంది. ఇది చాలామంది చేసే security తప్పు.

మామూలు settings లో, container లో root కి, host machine లో root కి **ఒకటే user ID (0)**. Namespaces, ఇంకొన్ని restrictions మాత్రమే దాన్ని లోపల ఆపుతున్నాయి. ఆ గోడ 100% గట్టిది కాదు. Container నుంచి బయటపడే bugs (container escape) అప్పుడప్పుడు బయటపడుతూనే ఉంటాయి. మీ app ని hack చేసినవాళ్లు root గా ఉండి, అలాంటి bug ఒకటి దొరికితే, host మీద కూడా **root** అయిపోతారు. అప్పుడు ఏ file అయినా చదవొచ్చు, ఏ container లోకైనా వెళ్లొచ్చు.

అదే మామూలు user గా run అవుతుంటే, బయటపడినా పెద్దగా ఏమీ చేయలేరు. ఖర్చు చాలా తక్కువ, లాభం చాలా ఎక్కువ. చాలా కంపెనీల rules కూడా ఇదే అడుగుతాయి. Kubernetes లో Restricted profile పెడితే root containers ని అసలు రానివ్వదు.

Dockerfile లో ఇలా చేయాలి:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

# Install dependencies as root (before switching)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Create a non-root user and group
RUN groupadd --gid 10001 appgroup && \
    useradd --uid 10001 --gid appgroup --shell /usr/sbin/nologin --create-home appuser

# Copy application code, owned by root and only READABLE by the app user,
# so a compromised process can't modify its own code
COPY src/ /app/src/

# Switch to non-root user (numeric form, so Kubernetes can verify it isn't root)
USER 10001:10001

ENTRYPOINT ["python", "-m", "src.model_server"]
```

`USER 10001:10001` అని పేరు కాకుండా **number** వాడాం. ఎందుకంటే Kubernetes లో `runAsNonRoot: true` పెడితే, అది number చూసే "ఇది root కాదు" అని నిర్ధారించుకోగలదు. పేరు ఇస్తే తెలియక container ని start చేయదు. Number ఉంటే image లోని `/etc/passwd` లో ఆ user లేకపోయినా పనిచేస్తుంది. Host users తో కలవకుండా 10000 కంటే పెద్ద number మంచిది.

ఏ user గా run అవుతోందో ఇలా చూడండి:

```bash
docker run --rm model-server:dev id
# uid=10001 gid=10001 groups=10001
```

**Read-only filesystem:** దీనికి తోడుగా container files ని ఎవరూ మార్చలేకుండా చేయొచ్చు. అప్పుడు root కూడా system files మార్చలేదు. Kubernetes లో:

```yaml
securityContext:
  readOnlyRootFilesystem: true
  runAsNonRoot: true
  runAsUser: 10001
  runAsGroup: 10001
  allowPrivilegeEscalation: false   # block setuid tricks like sudo from gaining more privileges
```

(ఇది Kubernetes **securityContext**. Kubernetes page లో వివరంగా చూస్తాం. Docker లో అయితే `docker run --read-only --user 10001:10001 --cap-drop ALL --security-opt no-new-privileges ...`.)

App ఏదైనా రాయాల్సి వస్తే (temp files, logs, model downloads), ఆ ఒక్క folder కి మాత్రమే writable volume ఇవ్వండి. ఎక్కడ రాస్తుందో మీకు తెలిసి ఉంటుంది.

**Capabilities తీసేయండి:** Linux లో root power ని చిన్న చిన్న ముక్కలుగా చేశారు, వాటినే **capabilities** అంటారు. మీ app కి చాలాసార్లు ఒక్కటి కూడా అవసరం ఉండదు. అన్నీ తీసేయండి:

```yaml
securityContext:
  capabilities:
    drop:
    - ALL
```

ఇప్పుడు అది root గా run అయినా పెద్దగా ఏమీ చేయలేదు.

**File permissions:** Non-root గా run చేసేటప్పుడు permissions సరిగ్గా ఉండాలి. Config files, model files చదవగలగాలి, రాయనవసరం లేదు. Logs రాసే folder ఆ user ది అయి ఉండాలి. ఇదంతా Dockerfile లో build సమయంలోనే చేయండి. Container start అయ్యేటప్పుడు చేస్తే slow, తప్పులు కూడా జరుగుతాయి.

---

## 7. Health Checks {#7-health-checks-in-containers}

> **ఒక్క మాటలో:** Health check అంటే Docker మీ app ని అప్పుడప్పుడు "బాగున్నావా?" అని అడిగి, జవాబు రాసుకోవడం.

Container run అవుతోంది అంటే app పనిచేస్తోందని కాదు. Process ఉండొచ్చు కానీ లోపల hang అయి ఉండొచ్చు. అందుకే **health check** కావాలి.

Kubernetes కి సొంత పద్ధతి ఉంది (probes, తర్వాత page లో). Docker కి కూడా ఒకటి ఉంది: Dockerfile లో `HEALTHCHECK`. Docker ఆ command ని కొద్దిసేపటికి ఒకసారి container లోపల run చేసి, బాగుందో లేదో చూస్తుంది. `docker ps` లో కనిపిస్తుంది, Docker Compose, Docker Swarm కూడా వాడుకుంటాయి.

```dockerfile
HEALTHCHECK --interval=30s \
            --timeout=10s \
            --start-period=60s \
            --retries=3 \
    CMD curl --fail --silent http://localhost:8080/health || exit 1
```

- `--interval=30s`: ఎంత సేపటికి ఒకసారి check చేయాలి. మరీ తరచుగా అయితే అనవసర load, మరీ తక్కువైతే సమస్య ఆలస్యంగా తెలుస్తుంది.
- `--timeout=10s`: జవాబు కోసం ఎంతసేపు ఆగాలి. Interval కంటే తక్కువ ఉండాలి.
- `--start-period=60s`: Start అయ్యాక ఇచ్చే grace time. ఈ లోపు fail అయినా లెక్కలోకి రాదు. పెద్ద model load చేసే servers కి ఇది ముఖ్యం.
- `--retries=3`: వరుసగా ఇన్నిసార్లు fail అయితేనే "unhealthy" అంటుంది.

Command exit 0 ఇస్తే బాగున్నట్టు, 1 ఇస్తే పాడైనట్టు. `curl --fail` HTTP error వస్తే fail అవుతుంది. కానీ slim, distroless images లో మామూలుగా **curl ఉండదు**. దీనికోసం curl install చేయకండి. చిన్న health check program కానీ, Python one-liner కానీ వాడండి:

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')" || exit 1
```

**Health endpoint ఏం check చేయాలి?** ఎప్పుడూ 200 OK ఇచ్చే endpoint వల్ల ఉపయోగం లేదు. Model load అయిందా? చిన్న prediction ఇవ్వగలుగుతోందా? Database connections బాగున్నాయా? ముఖ్యమైన services అందుతున్నాయా? ఇవి చూస్తేనే hang అయినప్పుడు, సగం పాడైనప్పుడు తెలుస్తుంది.

**Kubernetes లో ఇది పనిచేయదు!** Dockerfile లో ఉన్న HEALTHCHECK ని **Kubernetes అసలు పట్టించుకోదు**. Pod spec లో రాసిన probes నే చూస్తుంది. Docker లో ఒకే health check, "బతికే ఉందా", "traffic తీసుకోగలదా" రెండిటికీ వాడతాం. Kubernetes లో వీటికి liveness, readiness అని వేరు వేరుగా ఉంటాయి. కాబట్టి HEALTHCHECK local development కి, Docker Compose కి మాత్రమే.

**Docker Compose లో** ఒక service రెడీ అయ్యాకే ఇంకోటి start అయ్యేలా పెట్టొచ్చు:

```yaml
services:
  model-server:
    build: .
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 60s

  inference-gateway:
    depends_on:
      model-server:
        condition: service_healthy  # Don't start until model-server is healthy
```

Model load అవ్వకముందే gateway start అయితే errors వస్తాయి. ఇలా పెడితే model server healthy అయ్యాకే gateway start అవుతుంది.

---

## 8. Container Networking Basics {#8-container-networking-basics}

> **ఒక్క మాటలో:** మాట్లాడుకోవాల్సిన containers ని ఒకే Docker network లో పెడితే పేరుతో పిలుచుకోవచ్చు. Docker **బయట** నుంచి ఎవరైనా రావాలంటేనే port publish చేయండి.

Networking లో చాలామంది ఇక్కడే తడబడతారు. ఎందుకంటే host network, container network, వాటిని కలిపే networks అన్నీ ఒకేసారి ఉంటాయి. మెల్లగా మొదటి నుంచి చూద్దాం.

ప్రతి container ఒక **apartment flat** అనుకోండి. లోపల సొంత intercom numbers (ports) ఉంటాయి. Building switchboard (Docker network) flats ని పేరుతో కలుపుతుంది. **Port publishing** అంటే ఒక flat కి బయటి నుంచి direct phone line ఇవ్వడం.

**Default network:** Docker start అవ్వగానే `docker0` అనే virtual network తయారుచేస్తుంది (మామూలుగా `172.17.0.1`). ప్రతి container కి అందులో ఒక IP వస్తుంది (`172.17.0.2`, `172.17.0.3`...). Containers ఒకదానితో ఒకటి ఈ IPs తో మాట్లాడుకోవచ్చు. Host కూడా అందుకోవచ్చు (Linux లో), కానీ బయటి machines నేరుగా చేరుకోలేవు.

సమస్య ఏంటంటే, ఇక్కడ పేరుతో కాకుండా IP తోనే పిలవాలి. Container restart అయితే IP మారొచ్చు.

**సొంత network చేసుకుంటే** ఈ సమస్య పోతుంది. అందులో Docker కి సొంత DNS ఉంటుంది. `model-server` అనే container ని `http://model-server:8080` అని పేరుతోనే పిలవొచ్చు. IP ఎంత అనేది Docker చూసుకుంటుంది.

```bash
docker network create ml-network
docker run --network=ml-network --name model-server myimage/model-server
docker run --network=ml-network --name gateway myimage/gateway
```

**Port publishing:** Container లోపల port 8080, host లో port 8080 ఒకటి కాదు. బయటి నుంచి చేరుకోవాలంటే `-p` వాడాలి. `-p 9090:8080` అంటే host లో 9090 కి వచ్చింది container లో 8080 కి పంపు. మీ machine నుంచి మాత్రమే కనిపించాలంటే `-p 127.0.0.1:9090:8080`.

> **కొత్తవాళ్లు ఎక్కువగా చేసే తప్పు:** Container లోపల `localhost` అంటే **ఆ container మాత్రమే**. మీ laptop కాదు, వేరే container కూడా కాదు. Redis వేరే container లో ఉంటే `http://localhost:6379` పనిచేయదు. ఒకే network లో పెట్టి `redis:6379` అని పేరుతో పిలవండి. అలాగే container లో server `127.0.0.1` మీద కాకుండా `0.0.0.0` మీద వినాలి. లేకపోతే publish చేసిన port కూడా పనిచేయదు.

**`--network=none`:** Network అసలు ఉండదు. Volume లో files చదివి పని చేసే containers కి, network అవసరం లేనప్పుడు ఇది చాలా safe.

**`--network=host`:** Container నేరుగా host network నే వాడుతుంది. Port publishing అవసరం లేదు, speed కొంచెం ఎక్కువ. కానీ మధ్యలో గోడ పోతుంది. నిజంగా ఆ speed అవసరమైతేనే, risk తెలిసి వాడండి.

**Containers మధ్య మాట్లాడటానికి** ఎప్పుడూ సొంత network, పేర్లు వాడండి. పాత `link` feature, నేరుగా IPs, `--network=host` వద్దు.

**DNS:** బయటి పేర్లకి (google.com లాంటివి) container, host DNS settings నే వాడుతుంది. Containers పేర్లని సొంత network లో Docker చూసుకుంటుంది. మీ కంపెనీ లోపలి DNS పేర్లు కావాలంటే, container కి వేరే DNS server కూడా పెట్టొచ్చు.

---

## 9. Docker Compose {#9-docker-compose-for-multi-service-apps}

> **ఒక్క మాటలో:** మీ app మొత్తాన్ని (API, database, cache) ఒకే file, ఒకే command తో Compose start చేస్తుంది.

నిజమైన ML app అంటే ఒక container కాదు. Model server, feature store, Redis, PostgreSQL, monitoring, gateway... అన్నిటినీ `docker run` తో ఒక్కొక్కటిగా start చేయడం విసుగు, తప్పులు కూడా జరుగుతాయి. **Docker Compose** లో అన్నిటినీ ఒకే YAML file లో రాసి, ఒకే command తో start చేయొచ్చు.

ఆ file లో ఉండేవి: ఏ services ఉన్నాయి, image ఎలా build చేయాలి, environment variables, ports, volumes, networks, ఏది ముందు start అవ్వాలి.

ML development కి ఒక నిజమైన Compose file:

```yaml
# compose.yaml  (the old top-level "version:" field is obsolete and can be omitted)
services:
  model-server:
    build:
      context: .
      dockerfile: Dockerfile
      target: development     # Build the development stage
    ports:
      - "8080:8080"
    volumes:
      - ./src:/app/src         # Mount source code for live reload
      - model-weights:/app/models
    environment:
      - LOG_LEVEL=DEBUG
      - FEATURE_STORE_URL=redis://feature-store:6379
      - MODEL_PATH=/app/models/current
    depends_on:
      feature-store:
        condition: service_healthy
      mlflow:
        condition: service_healthy
    networks:
      - ml-network
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 60s

  feature-store:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - feature-data:/data
    networks:
      - ml-network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 3

  mlflow:
    image: ghcr.io/mlflow/mlflow:v3.18.1    # pin a version; MLflow is covered in Week 3
    ports:
      - "5000:5000"
    volumes:
      - mlflow-artifacts:/mlflow/artifacts
    depends_on:
      db:
        condition: service_healthy
    networks:
      - ml-network
    # The base image doesn't include the PostgreSQL driver, so install it first
    # (in a real setup, build a small custom image instead of installing at startup)
    command: >
      bash -c "pip install --quiet psycopg2-binary &&
               mlflow server --host 0.0.0.0 --port 5000
               --backend-store-uri postgresql://mlflow:mlflowpass@db/mlflow
               --artifacts-destination /mlflow/artifacts
               --allowed-hosts 'mlflow:*,localhost:*'"
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:5000/health')"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 60s

  db:
    image: postgres:16-alpine
    environment:
      - POSTGRES_USER=mlflow
      - POSTGRES_PASSWORD=mlflowpass     # fine for local development only; never commit real passwords
      - POSTGRES_DB=mlflow
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - ml-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mlflow"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  model-weights:
  feature-data:
  mlflow-artifacts:
  postgres-data:

networks:
  ml-network:
    driver: bridge
```

Commands:

- `docker compose up`: నాలుగు services ని సరైన వరుసలో start చేస్తుంది (`-d` పెడితే background లో).
- `docker compose logs -f model-server`: model server logs live గా చూపిస్తుంది.
- `docker compose down`: అన్నీ ఆపుతుంది.
- `docker compose down -v`: ఆపి, volumes (data) కూడా తీసేస్తుంది. మొత్తం మళ్లీ కొత్తగా మొదలుపెట్టాలంటే వాడండి.

**ఒక్కో environment కి వేరే settings:** `compose.override.yaml` (పాత పేరు `docker-compose.override.yml`) ఉంటే Compose దాన్ని automatic గా కలుపుకుంటుంది. Staging కి `compose.staging.yaml` రాసి, `docker compose -f compose.yaml -f compose.staging.yaml up` అని కొట్టొచ్చు. మొత్తం file మళ్లీ రాయాల్సిన పని లేదు, తేడాలు మాత్రమే రాస్తే చాలు.

**CI లో tests కి:** నిజమైన services తో integration tests చేయడానికి Compose చాలా బాగుంటుంది:

```yaml
# docker-compose.test.yml
services:
  test-runner:
    build:
      context: .
      target: test
    depends_on:
      model-server:
        condition: service_healthy
    command: pytest tests/integration/
    networks:
      - ml-network
```

`docker compose -f compose.yaml -f docker-compose.test.yml run --rm test-runner` కొడితే, కావాల్సిన services start అయి, tests run అవుతాయి. Test fail అయితే command కూడా fail అవుతుంది, CI ఆగిపోతుంది. Mocks కాదు, నిజమైన services.

**Compose ఆ, Kubernetes ఆ?** Compose ఒకే machine మీద నడుస్తుంది. Machine పోతే అన్నీ పోతాయి, automatic scaling లేదు. కాబట్టి development కి, testing కి, చిన్న ఒకే server setup కి బాగుంటుంది. మామూలుగా అందరూ ఇలా చేస్తారు: local లో, CI లో Compose, production లో Kubernetes.

---

## 10. Image Scanning {#10-container-image-scanning}

> **ఒక్క మాటలో:** Scanner మీ image లో ఉన్న ప్రతిదాన్నీ list చేసి, అందరికీ తెలిసిన security సమస్యల list తో పోల్చి చూస్తుంది.

మీ image లో మీ code మాత్రమే కాదు, Python, system libraries, OS tools అన్నీ ఉంటాయి. వాటిలో దేనిలోనైనా తెలిసిన security సమస్య ఉండొచ్చు. అలాంటి ప్రతి సమస్యకి ఒక number ఇస్తారు, దాన్ని **CVE** అంటారు (ఉదాహరణకి CVE-2021-44228, పేరున్న Log4Shell). ఎంత ప్రమాదమో కూడా చెప్తారు: Critical, High, Medium, Low.

**Scanner** మీ image లో ఉన్న ప్రతి package, దాని version list తీసి, ఆ CVE database తో పోల్చి చూస్తుంది. కొన్ని seconds లో అయిపోతుంది. చేత్తో చేయాలంటే అసాధ్యం.

ఎక్కువమంది వాడే free scanner **Trivy** (Grype, Docker Scout కూడా బాగుంటాయి):

```bash
trivy image myregistry/model-server:v2.1.0
```

ప్రతి సమస్య, ఏ package, ఎంత ప్రమాదం, మీ దగ్గర ఏ version, ఏ version లో సరిచేశారు అన్నీ చూపిస్తుంది. Table, JSON, SARIF formats లో output ఇస్తుంది.

**CI/CD లో automatic గా చేయండి:**

```yaml
# GitHub Actions example
- name: Scan image for vulnerabilities
  run: |
    trivy image \
      --severity CRITICAL,HIGH \
      --exit-code 1 \
      --no-progress \
      myregistry/model-server:${{ github.sha }}
```

`--exit-code 1` అంటే సమస్య దొరికితే pipeline fail అవ్వాలి. `--severity CRITICAL,HIGH` అంటే ఈ రెండు రకాలే చూడు. అంటే Medium, Low ఈ step లో కనిపించవు, pipeline ని ఆపవు. అవి కూడా చూడాలంటే వాటికి fail అవ్వని ఇంకో scan పెట్టుకోండి.

**దొరికాక ఏం చేయాలి?** Attackers ఇప్పటికే వాడుతున్న Critical సమస్యలు వెంటనే. High అయితే మామూలుగా ఒక వారంలో. Medium, Low మామూలు maintenance లో.

సరిచేయడం అంటే చాలాసార్లు **update చేయడమే**. కొత్త `python:3.12-slim` తో rebuild చేస్తేనే పదుల సమస్యలు పోతాయి. మీ libraries లో అయితే సరిచేసిన version కి మారండి. అసలు వాడని package అయితే తీసేయడమే మంచిది.

**మనకి వర్తించనివి:** కొన్ని సమస్యలు list లో ఉన్నా మీ app కి ప్రమాదం ఉండదు. ఉదాహరణకి మీరు ఎప్పుడూ వాడని feature లో bug. అలాంటివాటిని `.trivyignore` లో **కారణంతో సహా** రాయండి:

```text
# .trivyignore
# CVE-2023-12345: affects the LDAP feature of libexample, which our application never uses.
# Accepted by: security team, 2026-01-15. Re-review by: 2026-04-15.
CVE-2023-12345
```

అప్పుడు అదే విషయానికి pipeline ప్రతిసారీ ఆగదు, ఎందుకు వదిలేశామో కూడా record ఉంటుంది.

**Build అప్పుడు ఒక్కసారి scan చేస్తే చాలదు.** రోజూ కొత్త CVEs బయటపడుతూ ఉంటాయి. ఆరు నెలల క్రితం clean గా ఉన్న image లో ఈరోజు పదుల సమస్యలు ఉండొచ్చు. Image మారలేదు, మనకి తెలిసింది మారింది. అందుకే registry (Amazon ECR, Google Artifact Registry, Docker Hub with Scout, Harbor) దాచిన images ని కూడా మళ్లీ మళ్లీ scan చేసి, alert ఇవ్వాలి.

---

## 11. SBOM (Software Bill of Materials) {#11-software-bill-of-materials-sbom}

**SBOM** అంటే biscuit packet వెనక ఉండే **ingredients list** లాంటిది. లోపల ఏమేం ఉన్నాయో పూర్తి list. "ఈ batch వేరుశనగలో సమస్య" అని వార్త వస్తే, packet చూసి మీది అందులో ఉందో లేదో చెప్పొచ్చు కదా? అలాగే ఏదో library లో కొత్త సమస్య బయటపడితే, మీ ఏ images లో అది ఉందో SBOM వెంటనే చెప్తుంది. (Software supply-chain security గురించి Week 5, Week 12 లో మళ్లీ చూస్తాం.)

Image లో ఉన్న ప్రతి OS package, ప్రతి Python library, ప్రతి system library ఇందులో ఉంటాయి. Tools చదవగలిగే format లో ఉంటుంది కాబట్టి వెతకడం సులువు.

**తయారుచేయడం:** Syft, Trivy తో:

```bash
# Generate SBOM with Syft in SPDX format
syft myregistry/model-server:v2.1.0 -o spdx-json > model-server-sbom.spdx.json

# Generate SBOM with Trivy in CycloneDX format
trivy image --format cyclonedx myregistry/model-server:v2.1.0 > model-server-sbom.cdx.json
```

మీరు `requirements.txt` లో రాసినవే కాదు, వాటికి కావాల్సిన లోపలి libraries కూడా list లో వస్తాయి.

**Formats:** రెండు standards ఉన్నాయి. **SPDX** (Linux Foundation మొదలుపెట్టింది, ISO standard), **CycloneDX** (OWASP ది, security మీద ఎక్కువ దృష్టి). రెండిటినీ చాలా tools support చేస్తాయి.

**Image తో పాటే ఉంచండి:** SBOM ని విడిగా ఒక file లా పెడితే, ఏది ఏ image దో తర్వాత తెలియదు. దాన్ని registry లో image కే తగిలించండి. Sign చేసి తగిలిస్తే దాన్ని **attestation** అంటారు:

```bash
# Attach the SBOM to the image as a signed attestation, using cosign (section 12)
cosign attest --yes --type spdxjson \
    --predicate model-server-sbom.spdx.json \
    myregistry/model-server@sha256:<digest>
```

(పాత tutorials లో `cosign attach sbom` కనిపిస్తుంది. అది sign చేయదు, ఇప్పుడు వాడొద్దని చెప్తున్నారు.) Build చేసేటప్పుడే BuildKit తో కూడా SBOM చేయొచ్చు (`docker buildx build --sbom=true ...`, లేదా ముందు page లో GitHub Action లో చూసిన `sbom: true`).

**అసలు ఉపయోగం:** కొత్త సమస్య బయటపడగానే "మనకి ఉందా?" అనే ప్రశ్నకి వెంటనే జవాబు:

```bash
# Is a specific package in this image, and which version?
jq -r '.packages[] | "\(.name) \(.versionInfo)"' model-server-sbom.spdx.json | grep -i openssl

# Check the SBOM against today's vulnerability database (no need to re-pull the image)
grype sbom:./model-server-sbom.spdx.json
```

మీ అన్ని images SBOMs ఒకేచోట ఉంటే, మొత్తం కంపెనీలో ఎక్కడ ఉందో seconds లో తెలుస్తుంది.

**Licenses:** ప్రతి library ఏ license లో ఉందో కూడా SBOM లో ఉంటుంది. మీరు అమ్మే product లో GPL code పొరపాటున వచ్చిందా, LGPL rules పాటిస్తున్నామా అనేది ముందే తెలుస్తుంది. తర్వాత legal సమస్య కాకుండా ఉంటుంది.

**ML models కి కూడా:** Container ఒక్కటే కాదు, model గురించి కూడా ఇలాంటి record ఉండాలి. ఏ data తో train చేశారు? ఏ framework version? Data ని ఎలా మార్చారు? AI rules దీన్ని ఎక్కువగా అడుగుతున్నాయి. రెండూ కలిపితే, data నుంచి prediction దాకా మొత్తం దారి కనిపిస్తుంది.

---

## 12. Image Signing & Verification {#12-image-signing--verification}

> **ఒక్క మాటలో:** Sign చేయడం అంటే ఉత్తరం మీద సీలు వేయడం. ఎవరు పంపారో, దారిలో ఎవరూ మార్చలేదని చెప్తుంది.

మీ pipeline ఒక image build చేసి registry లో పెట్టింది. Cluster దాన్ని తీసుకుని run చేస్తోంది. కానీ అది **మీ pipeline చేసిన image ఏనా**? మధ్యలో ఎవరైనా మార్చారా? ఎవరైనా చేత్తో చెడ్డ image పెట్టారా? Sign చేయకపోతే తెలుసుకునే దారే లేదు.

**Signing** అంటే medicine bottle మీద ఉండే seal లాంటిది. Pipeline build చేశాక sign చేస్తుంది. Run చేసే ముందు cluster ఆ sign ని check చేస్తుంది. Sign లేకపోతే రానివ్వదు.

**ఎలా పనిచేస్తుంది?** రెండు keys ఉంటాయి. **Private key** మీ దగ్గరే రహస్యంగా ఉంటుంది, దానితో sign చేస్తారు. **Public key** ఎవరికైనా ఇవ్వొచ్చు, దానితో check చేస్తారు. Image లో ఒక్క byte మారినా check fail అవుతుంది.

దీనికి అందరూ వాడే tool **Cosign** (Sigstore project ది). Key తో ఇలా:

```bash
# Generate a key pair (private key stored securely, public key distributed)
cosign generate-key-pair

# Sign the image after pushing to registry
cosign sign --key cosign.key myregistry/model-server:v2.1.0

# Verify the signature
cosign verify --key cosign.pub myregistry/model-server:v2.1.0
```

Signature కూడా అదే registry లో image పక్కనే ఉంటుంది.

**Key లేకుండా signing (keyless):** Private key పోతే, attackers వాళ్ల చెడ్డ images కి మీ sign వేసేస్తారు. అందుకే key నే లేకుండా చేసే పద్ధతి ఉంది. CI/CD తన OIDC identity చూపిస్తుంది (ముందు page లో చూశాం). Sigstore (Fulcio) దానికి కొన్ని నిమిషాలే పనిచేసే certificate ఇస్తుంది. Signature ఒక key కి కాకుండా, ఒక **identity** కి కట్టి ఉంటుంది (`https://github.com/myorg/myrepo/.github/workflows/build.yml@refs/heads/main`). Check చేసేటప్పుడు "ఇది మన workflow నే sign చేసిందా?" అని చూస్తాం.

```bash
# Keyless signing in GitHub Actions (sign the digest, so the signature covers exactly this image)
cosign sign --yes myregistry/model-server@${{ steps.build.outputs.digest }}

# Verification checking identity
cosign verify \
    --certificate-identity-regexp "^https://github.com/myorg/myrepo/" \
    --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
    myregistry/model-server:v2.1.0
```

**Kubernetes లో తప్పనిసరి చేయడం:** Sign చేసి, ఎవరూ check చేయకపోతే ఉపయోగం లేదు. **Admission controllers** (Sigstore Policy Controller, Kyverno, Connaisseur) ప్రతి కొత్త Pod ని gate దగ్గర ఆపి, image sign సరిగ్గా ఉందో చూస్తాయి. లేకపోతే Pod ని రానివ్వవు.

**Transparency log:** Sigstore లో **Rekor** అనే public log ఉంది. ప్రతి signature అక్కడ time తో record అవుతుంది, దాన్ని ఎవరూ మార్చలేరు. ఎప్పుడు, ఎవరు sign చేశారో ఎప్పుడైనా నిరూపించొచ్చు.

---

## 13. Registry ని Secure గా ఉంచడం {#13-secure-registry-practices}

> **ఒక్క మాటలో:** Registry అంటే ప్రతి deployment సరుకు తెచ్చుకునే godown. దానికి తాళం వేయండి, ఎవరు వచ్చి వెళ్తున్నారో రాసుకోండి, పేరు రాసిన box ని ఎవరూ మార్చనివ్వకండి.

మీ images అన్నీ registry లోనే ఉంటాయి, అన్ని deployments అక్కడి నుంచే తీసుకుంటాయి. అందులో ఒక image ని ఎవరైనా మార్చేస్తే, అది మీ అన్ని servers లో run అయిపోతుంది. అందుకే దీన్ని గట్టిగా కాపాడాలి.

**Private registry వాడండి.** Docker Hub public repositories open-source images కి. మీ కంపెనీ apps కి, models కి AWS ECR, Google Artifact Registry, Azure Container Registry, GitHub Container Registry, లేదా సొంత Harbor వాడండి. Login లేకుండా ఎవరూ pull చేయలేరు.

**Login:** Cloud లో అయితే password దాచుకోవడం కంటే cloud IAM roles వాడండి. ECR, AWS IAM తో పనిచేస్తుంది. EKS nodes కి ఒక role ఇస్తే, password ఎక్కడా రాయకుండానే images pull చేసుకుంటాయి.

**Tag మారకుండా చేయండి (immutable tags).** మామూలుగా `v2.1.0` అనే tag తో వేరే image push చేస్తే, tag కొత్త దానికి మారిపోతుంది. అంటే మీరు test చేసింది వేరు, production కి వెళ్లింది వేరు కావొచ్చు. Registry లో immutable tags on చేయండి. ఒకసారి push అయిన tag ని ఎవరూ మార్చలేరు. మార్పు కావాలంటే కొత్త version.

**Production లో digest వాడండి.** Tag అంటే పేరు, digest అంటే వేలిముద్ర. Digest, image content నుంచే వస్తుంది. కాబట్టి digest తో చెప్తే, మీరు test చేసిన image నే వస్తుంది, ఇంకేదీ రాదు.

```yaml
# Tag reference (the tag could theoretically be moved)
image: myregistry/model-server:v2.1.0

# Digest reference (immutably refers to a specific image)
image: myregistry/model-server@sha256:7d9c9b6f1a2e3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c
```

**ఎవరికి ఏ access:** Build చేసే CI కి push, cluster కి pull మాత్రమే. Developers కి debug కోసం pull చాలు, push అవసరం లేదు. Push కి, pull కి వేరే credentials పెట్టండి.

**పాత images తీసేయండి.** ఒక team నెలకి వేల images తయారుచేస్తుంది. Rules పెట్టండి: చివరి N versions ఉంచు, version tag ఉన్నవి ఉంచు, tag లేనివి కొన్ని రోజుల తర్వాత తీసేయి. Storage ఖర్చు, scan చేయాల్సినవి రెండూ తగ్గుతాయి.

**Registry లో scanning on చేయండి.** ECR Basic/Enhanced Scanning, Artifact Registry scanning, Harbor లో Trivy. ఇప్పుడు deploy అయి ఉన్న images లో కొత్త Critical సమస్య వస్తే alert రావాలి.

**Audit logs:** ఎవరు, ఎప్పుడు, ఏం push/pull/delete చేశారో record ఉండాలి. తెలియని image కనిపిస్తే ఎవరు పెట్టారో వెంటనే తెలుస్తుంది.

**Network:** Login తో పాటు, ఎక్కడి నుంచి రావొచ్చో కూడా పరిమితం చేయండి: మీ office network, cloud VPC, CI runners మాత్రమే. Password దొంగిలించినా బయటి నుంచి వాడలేరు.

---

## 14. Run అవుతున్నప్పుడు Security {#14-runtime-container-security}

> **ఒక్క మాటలో:** ఇప్పటిదాకా image ని run అవ్వక **ముందు** safe చేశాం. ఇప్పుడు అది run అవుతున్న**ప్పుడు** గమనిస్తాం, హద్దులు పెడతాం.

ఇప్పటిదాకా చెప్పినవన్నీ image run అవ్వకముందు. ఇప్పుడు production లో నిజమైన requests తీసుకుంటూ నడుస్తున్న container ని ఎలా కాపాడాలో చూద్దాం.

**ప్రమాదం ఎక్కడి నుంచి రావొచ్చు?** మీ code లో bug ని ఎవరైనా వాడుకోవచ్చు. Scanner కి తెలియని కొత్త bug (**zero-day**) ఉండొచ్చు. ఒక developer account hack అయి ఉండొచ్చు. మీరు install చేసిన library లోనే దాచిన చెడ్డ code ఉండొచ్చు.

**Seccomp:** Program ఏ పని చేయాలన్నా (file తెరవడం, network వాడటం) kernel ని అడగాలి. వీటిని **syscalls** అంటారు. Linux లో 300 పైనే ఉన్నాయి. మామూలు app 50-100 వాడుతుంది. Seccomp తో "ఇవే చేయొచ్చు, మిగతావి వద్దు" అని list పెట్టొచ్చు. List లో లేనిది అడిగితే error వస్తుంది, లేదా process ని ఆపేస్తుంది.

Docker లో ప్రమాదకరమైన వాటిని ఆపే default list ఉంటుంది. కానీ Kubernetes లో మీరు అడగకపోతే seccomp **ఉండదు**. కాబట్టి ఇది తప్పకుండా రాయండి:

```yaml
securityContext:
  seccompProfile:
    type: RuntimeDefault  # Use the container runtime's default seccomp profile
```

ఇంకా గట్టిగా కావాలంటే, మీ app వాడే syscalls తో సొంత list చేయొచ్చు. ఏవి వాడుతోందో `strace`, `inspektor-gadget` చెప్తాయి.

**AppArmor, SELinux:** ఇవి OS level లో ఉండే rules. ఒక process ఏ files చూడొచ్చు, ఏం run చేయొచ్చు, network ఎలా వాడొచ్చు అనేది control చేస్తాయి. లోపలికి వచ్చినవాళ్లు `/etc/shadow` (passwords file) చదవబోతే, ఆ process కి permission ఉన్నా ఇవి ఆపేస్తాయి. ఇవి kernel లో ఉంటాయి కాబట్టి, container గోడ దాటినవాళ్లకి కూడా అడ్డం ఉంటాయి.

**ఏం జరుగుతోందో గమనించడం (Falco):** ఇది CCTV camera లాంటిది. అన్ని containers ఏం చేస్తున్నాయో ఎప్పుడూ చూస్తూ, అనుమానం వస్తే alert ఇస్తుంది. Model server port 8080 మీద వినడం, model files చదవడం, logs రాయడం మామూలే. కానీ అది ఒక shell తెరిచినా, curl తో ఏదో download చేసినా, system files మార్చినా, తెలియని IP కి connect అయినా అనుమానించాల్సిందే.

Falco rule ఇలా ఉంటుంది:

```yaml
- rule: Shell spawned in container
  desc: A shell was spawned inside a container - potential exploitation
  condition: spawned_process and container and proc.name in (shell_binaries)
  output: "Shell spawned (container=%container.name user=%user.name proc=%proc.name parent=%proc.pname)"
  priority: WARNING
```

(`spawned_process`, `container`, `shell_binaries` Falco లో ముందే ఉన్నవి. అర్థం: "కొత్త process start అయింది", "container లోపల", "bash, sh, zsh లాంటి shells".)

ఏ container లో అయినా shell తెరుచుకుంటే ఈ alert వస్తుంది. Distroless production server లో shell అనేదే ఉండదు కాబట్టి, అక్కడ ఈ alert వస్తే నిజంగా ఏదో జరుగుతోందని అర్థం.

**Run అయ్యాక ఏమీ మారకూడదు:** Code, libraries, config అన్నీ build లోనే image లోకి వెళ్లాయి. తర్వాత ఏదీ మారాల్సిన పని లేదు. `readOnlyRootFilesystem: true` పెడితే, లోపలికి వచ్చినవాళ్లు కూడా files మార్చి అక్కడే తిష్ట వేయలేరు. దీనితో పాటు బయటికి వెళ్లే network ని కూడా పరిమితం చేస్తే, వాళ్లు చేయగలిగేది చాలా తక్కువ.

**Resource limits కూడా security ఏ.** Limit లేని container మొత్తం CPU వాడేసి పక్కన ఉన్నవాటిని ఆపేయగలదు, memory అంతా తినేసి మొత్తం node ని పడగొట్టగలదు. Production లో limits తప్పకుండా పెట్టండి.

**Records ఉంచండి:** ఏదైనా జరిగిన తర్వాత, ఏ files చూశారు, ఎక్కడికి connect అయ్యారు, ఏ processes run అయ్యాయి అనేది తెలియాలి. Tetragon లాంటి eBPF tools ఇది తక్కువ load తో record చేస్తాయి.

**Images ని update చేస్తూ ఉండండి.** Build చేసిన రోజు సమస్యలు లేకపోయినా, తర్వాత బయటపడతాయి. కొత్త base image తో rebuild చేసి, scan చేసి, deploy చేసే ఒక అలవాటు పెట్టుకోండి. మామూలుగా నెలకి ఒకసారి, Critical సమస్య వస్తే వెంటనే.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Containers vs VMs** | ఒకే kernel + namespaces (గోడలు) + cgroups (హద్దులు): తేలిక, fast |
| **Dockerfile best practices** | Version fix చేసిన slim base, cache కి సరిపోయే వరుస, `.dockerignore`, list రూపంలో `ENTRYPOINT` |
| **Multi-stage builds** | Compilers తో build చేయండి, అవి లేకుండా ship చేయండి |
| **Layer optimization** | అదే `RUN` లో శుభ్రం చేయండి. `docker history`, `dive` తో చూడండి |
| **చిన్న base images** | Slim, Alpine, distroless, Chainguard: లోపల తక్కువ ఉంటే risk తక్కువ |
| **Non-root containers** | Number తో non-root user, read-only filesystem, capabilities అన్నీ తీసేయడం |
| **Health checks** | Docker, Compose కి `HEALTHCHECK`. Kubernetes కి సొంత probes |
| **Networking** | సొంత network, పేర్లతో పిలవడం. అవసరమైన ports మాత్రమే publish |
| **Docker Compose** | Local development కి, CI integration tests కి చాలా services ఒకేసారి |
| **Image scanning** | CI లో Trivy, Critical/High ఉంటే ఆపు. Registry లో మళ్లీ మళ్లీ scan |
| **SBOM** | Image ingredients list, image కే తగిలించి ఉంటుంది |
| **Signing** | Cosign (కుదిరితే keyless). Run చేసే ముందు admission controller check చేస్తుంది |
| **Secure registries** | Private, తక్కువ access, మారని tags, digests, పాతవి తీసేయడం, audit logs |
| **Runtime security** | Seccomp, AppArmor/SELinux, Falco, read-only filesystem, తరచుగా rebuild |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **ఒకే కాపలా మీద ఆధారపడకండి (defense in depth).** ఇంటికి gate, తాళం, CCTV అన్నీ ఉన్నట్టు. చిన్న image వాడితే attack కి అవకాశం తగ్గుతుంది. Non-root తో power తగ్గుతుంది. Scan తెలిసిన సమస్యలని పట్టుకుంటుంది. Sign ఎవరూ మార్చలేదని చెప్తుంది. Run అయ్యేటప్పుడు గమనిస్తే ఊహించనివి దొరుకుతాయి. ఒకటి తప్పిపోయింది ఇంకోటి పట్టుకుంటుంది.

తర్వాత **Kubernetes Production Concepts** లో, ఈ containers ని పెద్ద స్థాయిలో నడుపుదాం. చాలా machines మీద వాటిని ఎక్కడ పెట్టాలి, పాడైతే ఎలా బాగుచేయాలి, ఎలా పెంచాలి, ఎలా కాపాడాలి అనేది Kubernetes ఎలా చూసుకుంటుందో నేర్చుకుందాం.
