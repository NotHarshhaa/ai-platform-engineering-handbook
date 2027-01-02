---
title: "Kubernetes Production Concepts"
description: "Kubernetes ని సింపుల్ గా నేర్చుకోండి: control plane, Pods, Deployments, Services, autoscaling, RBAC, storage, networking."
weight: 30
toc: true
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

ముందు page లో apps ని containers లో pack చేశాం. **ఒక** container ని **ఒక** machine మీద నడపడం సులువు: `docker run`. కానీ production లో చాలా కావాలి. చాలా machines మీద పదుల copies ఉండాలి, ఒకటి పాడైతే automatic గా కొత్తది రావాలి, traffic పెరిగితే copies పెరగాలి, users కి ఆగకుండా update అవ్వాలి, services ఒకదాన్నొకటి కనిపెట్టాలి. ఇదంతా చేత్తో చేయడం కుదరదు. **Kubernetes** (చిన్నగా **K8s** అంటారు: "K", మధ్యలో 8 letters, "s") మీ కోసం ఇదంతా చేస్తుంది.

Kubernetes ని **airport control tower** లా అనుకోండి. విమానాలు మీరు నడపరు. మీకేం కావాలో ఒక plan రాసి ఇస్తారు (YAML file). ఏ runway, ఏ gate అనేది tower చూసుకుంటుంది (scheduling). సమస్య వస్తే వేరే దారి చూపిస్తుంది (self-healing). జనం పెరిగితే flights పెంచుతుంది (autoscaling). రాత్రీ పగలూ ఆగకుండా.

```text
 you ──► kubectl apply -f app.yaml ──► CONTROL PLANE (the brain)
                                       API server · etcd · scheduler · controllers
                                                  │ "run 5 copies of this container"
                     ┌────────────────────────────┼────────────────────────────┐
                     ▼                            ▼                            ▼
               WORKER NODE 1                WORKER NODE 2                WORKER NODE 3
               kubelet + runtime            kubelet + runtime            kubelet + runtime
               [Pod] [Pod]                  [Pod] [Pod]                  [Pod]
```

ఈ page లో ఏ section లో ఏముంది:

| Sections | Topic |
|---|---|
| 1–3 | Cluster ఎలా ఉంటుంది (control plane, worker nodes) |
| 4–7 | ముఖ్యమైన objects: Pods, Deployments, Services, ConfigMaps, Secrets |
| 8–11 | నమ్మకంగా నడపడం: resources, health probes, autoscaling, safe updates |
| 12–13 | ఒకే cluster ని అందరూ safe గా వాడటం: namespaces, RBAC |
| 14–16 | Storage, data దాచుకునే apps, networking |

> **మీ laptop లో try చేయండి:** `kubectl` తో పాటు **kind** (Kubernetes in Docker) లేదా **minikube** install చేసి, `kind create cluster` కొట్టండి. మీ laptop లోనే నిజమైన cluster వస్తుంది. పాడుచేసినా పర్లేదు, తీసేసి మళ్లీ చేసుకోవచ్చు. మొదట్లో పనికొచ్చే commands: `kubectl get nodes`, `kubectl get pods -A`, `kubectl apply -f file.yaml`, `kubectl describe pod <name>`, `kubectl logs <pod>`.

---

## 1. Kubernetes మొత్తం ఎలా పనిచేస్తుంది? {#1-kubernetes-architecture-overview}

> **ఒక్క మాటలో:** మీకు ఏం కావాలో చెప్తారు ("ఈ app 5 copies"). Kubernetes అది చేసి పెడుతుంది, machines పాడైనా అలాగే ఉంచుతుంది.

ఒక్కో part చూసే ముందు, మొత్తం picture అర్థం చేసుకుందాం. అప్పుడు మిగతావన్నీ సులువు.

మీకు వందల branches ఉన్న restaurant chain ఉంది అనుకోండి. ప్రతి branch కి staff కావాలి, సరుకులు కావాలి. ప్రతి చోటికీ మీరే phone చేసి కనుక్కోవడం కుదరదు. అందుకే ఒక manager ని పెడతారు. ఎక్కడైనా staff రాకపోతే, మీకు చెప్పకముందే ఇంకొకరిని పంపేస్తారు. Containers కి ఆ manager ఏ Kubernetes.

ముఖ్యమైన విషయం: Kubernetes **declarative**. అంటే **ఎలా చేయాలో** కాదు, **ఏం కావాలో** చెప్తారు. "ఈ model server 5 copies కావాలి, ఒక్కోదానికి 2 CPUs, 8GB RAM, port 8080" అని చెప్తే చాలు. ఎలా చేయాలో అదే చూసుకుంటుంది. అంతేకాదు, **ఎప్పుడూ అలాగే ఉండేలా** చూస్తుంది. ఒక machine పోయి రెండు copies పోతే, వేరే machines మీద రెండు కొత్తవి start చేస్తుంది. మీరు ఏమీ చేయనవసరం లేదు.

**Cluster** అంటే కలిసి పనిచేసే machines group. ఒక్కో machine ని **node** అంటారు. వీటిలో రెండు రకాలు:

- **Control plane**: brain. నిర్ణయాలు తీసుకుంటుంది.
- **Worker nodes**: కండలు. మీ containers నిజంగా ఇక్కడే run అవుతాయి.

Kubernetes లో ప్రతిదీ ఒక **object**: Pod ఒక object, Deployment ఒక object, Service ఒక object. మీరు objects తయారుచేస్తారు, మారుస్తారు, తీసేస్తారు. మీరు రాసినట్టు నిజంగా ఉండేలా Kubernetes పని చేస్తూనే ఉంటుంది.

అన్నిటికీ ఒకటే తలుపు: **API server**. మీరు terminal లో `kubectl` కొట్టినా, CI/CD deploy చేసినా, Kubernetes లోపలి parts మాట్లాడుకున్నా అన్నీ దీని ద్వారానే. ఒకే తలుపు కాబట్టి ఎవరు ఏం చేశారో తెలుసుకోవడం, ఆపడం సులువు.

ML కి Kubernetes ఎందుకు? GPU కావాల్సిన training jobs నడపడానికి, models ని traffic ని బట్టి పెంచుతూ serve చేయడానికి, platform లో ఉన్న చాలా services ని చూసుకోవడానికి, teams ని విడివిడిగా ఉంచడానికి. MLOps, platform engineering లో పని చేయాలంటే ఇది తప్పకుండా రావాలి.

---

## 2. Control Plane లో ఏమేం ఉంటాయి? {#2-control-plane-components}

> **ఒక్క మాటలో:** Control plane అంటే cluster office. **API server** reception, **etcd** files బీరువా, **scheduler** పనులు పంచుతుంది, **controllers** అన్నీ సరిగ్గా ఉన్నాయా అని ఎప్పుడూ చూస్తుంటాయి.

Control plane అంటే Kubernetes brain. Production లో ఇది విడిగా, సొంత machines మీద ఉంటుంది. ఇది ఆగిపోయినా, అప్పటికే run అవుతున్న containers నడుస్తూనే ఉంటాయి. కానీ కొత్త మార్పులు చేయలేం, పాడైనవి automatic గా బాగవ్వవు.

**kube-apiserver**: ముందు తలుపు. `kubectl apply -f deployment.yaml` కొడితే, kubectl దీనికి ఒక HTTP request పంపుతుంది. ఇది ముందు check చేస్తుంది: రాసింది సరిగ్గా ఉందా? ఈ user కి permission ఉందా? బాగుంటే etcd లో దాచి జవాబు ఇస్తుంది. తనలో ఏమీ దాచుకోదు. అందుకే production లో చాలా copies పెట్టి, ముందు load balancer పెడతారు.

**etcd**: cluster database. మీరు చేసిన ప్రతి Pod, Deployment, ConfigMap, Secret అన్నీ ఇక్కడే ఉంటాయి. ఇది పోయి backup లేకపోతే, మీ cluster లో ఏముందో Kubernetes కే తెలియదు. అందుకే **etcd backup తప్పనిసరి**. Production లో 3 లేదా 5 nodes గా పెడతారు. సగం కంటే ఎక్కువ nodes "సరే" అంటేనే ఒక మార్పు save అవుతుంది (Raft అనే పద్ధతి). కాబట్టి ఒక node పోయినా data తప్పుగా అవ్వదు.

**kube-scheduler**: కొత్త Pod ఏ node మీద పెట్టాలో నిర్ణయిస్తుంది. Bus లో seat చూపించే conductor లాంటిది. ఇవన్నీ చూస్తుంది: CPU, memory సరిపడా ఉందా? ఈ Pod కి ప్రత్యేకమైన node కావాలా (node affinity)? ఇలాంటివే ఇంకో Pods తో ఒకే node లో ఉండకూడదా (anti-affinity)? GPU కావాలా? నిర్ణయించాక API server కి చెప్తుంది. ఆ node లో ఉన్న kubelet చూసి start చేస్తుంది.

**kube-controller-manager**: ఇందులో చాలా చిన్న చిన్న controllers ఉంటాయి. ప్రతిదీ ఒకే పని మళ్లీ మళ్లీ చేస్తుంది:

1. ఇప్పుడు ఏముందో చూడు.
2. ఉండాల్సినదానితో పోల్చు.
3. తేడా ఉంటే సరిచెయ్.
4. మళ్లీ మొదటి నుంచి.

AC thermostat లాంటిది. 24 degrees పెడితే, room వేడెక్కితే on అవుతుంది, చల్లబడితే off అవుతుంది. దీన్ని **reconciliation loop** అంటారు. ఇది అర్థమైతే Kubernetes లో దాదాపు అన్నీ అర్థమైనట్టే. Deployment controller, ReplicaSet controller, Node controller, Job controller, ఇలా పదుల controllers ఉంటాయి.

**cloud-controller-manager**: AWS, GCP లాంటి cloud తో మాట్లాడేది. మీరు LoadBalancer రకం Service చేస్తే, AWS లో నిజమైన load balancer తయారుచేయించేది ఇదే. Network routes, nodes కలవడం, పోవడం కూడా చూసుకుంటుంది. ఒక్కో cloud కి వేరేలా ఉంటుంది కాబట్టి దీన్ని విడిగా ఉంచారు.

---

## 3. Worker Node లో ఏమేం ఉంటాయి? {#3-worker-node-components}

> **ఒక్క మాటలో:** ప్రతి worker node లో **kubelet** site మేస్త్రి, **container runtime** అసలు కట్టే పని చేస్తుంది, **kube-proxy**, **CNI plugin** phone lines కలుపుతాయి.

మీ containers నిజంగా run అయ్యే machines ఇవే. ప్రతి node లో ఈ parts ఉంటాయి.

**kubelet**: ప్రతి node లో ఉండే supervisor. "ఈ node కి కొత్త Pod వచ్చిందా?" అని API server ని చూస్తూ ఉంటుంది. వస్తే container runtime కి start చేయమని చెప్తుంది. తర్వాత health చూస్తుంది, probes run చేస్తుంది, పరిస్థితి ఎలా ఉందో చెప్తూ ఉంటుంది. Container పాడైతే restart చేస్తుంది. Kubelet నుంచే మాట రాకపోతే (machine పోయిందేమో), control plane ఆ node ని NotReady అని గుర్తు పెట్టి, కాసేపటికి దాని Pods ని వేరే nodes కి మారుస్తుంది.

**Container runtime**: నిజంగా images download చేసి containers నడిపేది. ఎక్కువగా వాడేది **containerd** (EKS, GKE, AKS లో ఇదే). ఒకప్పుడు Docker వాడేవాళ్లు, version 1.24 నుంచి Kubernetes లో built-in Docker support ("dockershim") తీసేశారు. దీనివల్ల భయపడాల్సింది ఏమీ లేదు. Docker తో **build** చేసిన images containerd మీద బ్రహ్మాండంగా నడుస్తాయి, ఎందుకంటే రెండూ OCI అనే ఒకే standard వాడతాయి.

**kube-proxy**: Service కి వచ్చిన traffic సరైన Pod కి వెళ్లేలా ప్రతి node లో network rules పెడుతుంది (iptables, లేదా కొత్త nftables). ఆ Pod అదే node లో ఉండొచ్చు, వేరే node లో ఉండొచ్చు. ఇప్పుడు కొన్ని clusters లో Cilium లాంటి eBPF tools దీని పని ఇంకా fast గా చేస్తున్నాయి.

**CNI plugin**: Pods మధ్య network. ప్రతి Pod కి సొంత IP ఇస్తుంది. వేరే వేరే nodes లో ఉన్నా Pods నేరుగా మాట్లాడుకునేలా చేస్తుంది. Calico, Cilium, Flannel ఇలాంటివి. ఏది ఎంచుకుంటారనేది ముఖ్యం: Calico, Cilium లో NetworkPolicy (ఎవరు ఎవరితో మాట్లాడొచ్చు అనే rules) పనిచేస్తుంది, Flannel ఒక్కదానితో పనిచేయదు.

**Resources చూసుకోవడం:** మీరు పెట్టిన CPU, memory limits ని kubelet cgroups తో అమలు చేస్తుంది. GPU లాంటి ప్రత్యేకమైన hardware ని containers కి ఇవ్వడానికి **device plugin** వాడుతుంది.

---

## 4. Pod జీవితం {#4-pod-lifecycle}

> **ఒక్క మాటలో:** Pod అంటే మీ container చుట్టూ ఉన్న చిన్న కవర్. అది ఏ దశలో ఉందో, ఏం తప్పు జరిగిందో STATUS column చాలావరకు చెప్తుంది.

Kubernetes లో అన్నిటికంటే చిన్న unit container కాదు, **Pod**. Pod అంటే ఒకటి లేదా ఎక్కువ containers ఉన్న ఒక group. అవన్నీ ఒకే node మీద, ఒకే IP తో ఉంటాయి, storage కూడా పంచుకోగలవు. ఒకే ఇంట్లో ఉండే వాళ్లలా, ఒకరితో ఒకరు `localhost` తో మాట్లాడుకుంటారు. ఎక్కువగా ఒక Pod లో ఒకటే app container ఉంటుంది. కొన్నిసార్లు పక్కన ఒక helper container కూడా ఉంటుంది (logs పంపేది, metrics ఇచ్చేది). దాన్ని **sidecar** అంటారు.

కొత్తవాళ్లని తికమక పెట్టే విషయం ఒకటి. Pod కి official గా ఐదు **phases** మాత్రమే: `Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`. కానీ `kubectl get pods` లో STATUS దగ్గర తరచుగా **కారణం** కనిపిస్తుంది: `ContainerCreating`, `CrashLoopBackOff` లాంటివి.

| `kubectl get pods` లో కనిపించేది | అర్థం | ముందు ఏం చూడాలి? |
|---|---|---|
| `Pending` | ఇంకా node దొరకలేదు, లేదా start అవ్వలేదు | `kubectl describe pod` → Events (CPU/GPU సరిపోలేదా? సరైన node లేదా?) |
| `ContainerCreating` | Image download అవుతోంది, setup అవుతోంది | ఆగండి. పెద్ద ML images కి టైమ్ పడుతుంది |
| `ImagePullBackOff` / `ErrImagePull` | Image download చేయలేకపోతోంది | Image పేరు/tag తప్పా? Registry login ఉందా? |
| `Running` | Containers start అయ్యాయి | Running అంటే బాగున్నట్టు కాదు. `READY` చూడండి (ఉదా. `1/1`) |
| `CrashLoopBackOff` | Start అవుతోంది, పడిపోతోంది, మళ్లీ మళ్లీ | `kubectl logs <pod> --previous` |
| `OOMKilled` (describe లో last state దగ్గర) | Limit కంటే ఎక్కువ memory వాడింది | Memory limit పెంచండి, లేదా వాడకం తగ్గించండి |
| `Completed` / `Succeeded` | పని పూర్తయింది (Jobs) | ఏమీ అవసరం లేదు, అయిపోయింది |

**Pending**: Pod తయారైంది కానీ ఇంకా మొదలవ్వలేదు. CPU, memory, GPU ఉన్న node దొరకలేదేమో, image download అవుతోందేమో, init containers run అవుతున్నాయేమో. ఇక్కడే ఆగిపోతే `kubectl describe pod <name>` కొట్టండి, కింద Events లో కారణం ఉంటుంది.

**Init containers**: అసలు app start అయ్యే ముందు చేయాల్సిన పనులకి. Database రెడీ అయ్యేదాకా ఆగడం, config తెచ్చుకోవడం, model weights download చేయడం లాంటివి. ఒకటి అయ్యాకే ఇంకోటి, అన్నీ అయ్యాకే అసలు container.

**ContainerCreating**: Image download, setup జరుగుతోంది. ML images కొన్ని GBలు ఉంటాయి కాబట్టి ఇక్కడ టైమ్ పట్టొచ్చు.

**Running**: కనీసం ఒక container నడుస్తోంది. కానీ traffic తీసుకోగలుగుతోందని కాదు.

**Succeeded**: అన్ని containers పని బాగా పూర్తిచేసి ఆగాయి (exit code 0). Batch jobs చివరికి ఇక్కడికి రావాలి.

**Failed**: అన్నీ ఆగాయి, కనీసం ఒకటి error తో ఆగింది. Deployment కింద ఉన్న Pod అయితే దాని బదులు కొత్తది వస్తుంది.

**CrashLoopBackOff**: మీరు తరచుగా చూసేది ఇదే. Container పడిపోతోంది, Kubernetes మళ్లీ start చేస్తోంది, మళ్లీ పడిపోతోంది. ప్రతిసారీ ఆగే టైమ్ పెంచుతుంది (10s, 20s, 40s, 80s, మహా అయితే 5 నిమిషాలు), అదే "BackOff". కారణాలు: start లోనే exception, environment variable మర్చిపోవడం, config path తప్పు, command తప్పు. `kubectl logs <pod>`, `kubectl logs <pod> --previous` చూడండి. రెండోది ఇంతకుముందు పడిపోయిన container logs చూపిస్తుంది, చాలాసార్లు అసలు కారణం అక్కడే ఉంటుంది.

**ఆగిపోవడం (termination)**: Pod ని తీసేసేటప్పుడు Kubernetes వెంటనే చంపదు. `preStop` hook ఉంటే ముందు అది run చేసి, తర్వాత SIGTERM అనే signal పంపుతుంది: "పని ముగించుకో" అని. మామూలుగా 30 seconds టైమ్ ఇస్తుంది (`terminationGracePeriodSeconds` తో మార్చొచ్చు). అప్పటికీ ఆగకపోతే SIGKILL తో బలవంతంగా ఆపేస్తుంది. (ముందు page లో `ENTRYPOINT` ని list లా రాయమన్నది అందుకే, ఆ signal మీ app కి చేరాలి.)

అదే సమయంలో Service list నుంచి కూడా ఈ Pod ని తీసేస్తుంది, కొత్త traffic రాకుండా. ఈ రెండూ ఒకేసారి జరుగుతాయి కాబట్టి SIGTERM వచ్చాక కూడా ఒకటి రెండు requests రావొచ్చు. మంచి server ఇంకాసేపు వాటికి జవాబు ఇచ్చి ఆగుతుంది. ML serving లో ఇది ముఖ్యం, మధ్యలో ఉన్న predictions పూర్తి చేయాలి కదా.

**Restart policies:** `Always` ఎలా ఆగినా మళ్లీ start చేస్తుంది (Deployments కి ఇదే). `OnFailure` error వస్తేనే (batch jobs కి). `Never` ఎప్పుడూ restart చేయదు.

---

## 5. Deployments & ReplicaSets {#5-deployments--replicasets}

> **ఒక్క మాటలో:** మీరు రాసేది **Deployment**. అది **ReplicaSet** ని చేస్తుంది, అది సరైన సంఖ్యలో **Pods** ని నడుపుతుంది. మీరు మార్చేది ఎప్పుడూ Deployment నే.

నిజానికి మనం Pods ని నేరుగా తయారుచేయం. **Deployment** తయారుచేస్తాం. అది **ReplicaSet** ని చేస్తుంది, ReplicaSet **Pods** ని చేస్తుంది. Manager → supervisor → పనివాళ్లు లాగా.

**ReplicaSet** పని ఒక్కటే: చెప్పినన్ని Pods ఎప్పుడూ ఉండేలా చూడటం. తక్కువైతే కొత్తవి చేస్తుంది, ఎక్కువైతే తీసేస్తుంది. ఏ Pods తనవో **labels** చూసి గుర్తుపడుతుంది. కానీ update చేయడం దీనికి సరిగ్గా రాదు. Image version మార్చినా, పాత Pods అలాగే ఉండిపోతాయి. అందుకే దీన్ని నేరుగా వాడం.

**Deployment** ఆ update పని చూసుకుంటుంది. Image మారితే, కొత్త ReplicaSet చేసి, పాత దాని నుంచి కొత్త దానికి మెల్లగా మారుస్తుంది. తేడా వస్తే వెనక్కి కూడా వెళ్లొచ్చు.

ఒక Deployment ఇలా ఉంటుంది:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: model-server
  namespace: ml-production
spec:
  replicas: 5
  selector:
    matchLabels:
      app: model-server
  template:
    metadata:
      labels:
        app: model-server
    spec:
      containers:
      - name: model-server
        image: myregistry/model-server:v2.1.0
        ports:
        - containerPort: 8080
        resources:
          requests:
            memory: "8Gi"
            cpu: "2"
          limits:
            memory: "8Gi"
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 2        # Create up to 2 extra Pods during update
      maxUnavailable: 0  # Never reduce below 5 Pods during update
```

పై నుంచి చదివితే: "`app: model-server` అనే label ఉన్న Pods **5** ఎప్పుడూ ఉంచు. ఒక్కోదానిలో ఈ image తో ఒక container, 2 CPUs, 8Gi memory." `selector` లో ఉన్న label, `template` లో ఉన్న label ఒకటే అయి ఉండాలి. లేకపోతే ఏ Pods తనవో Deployment కి తెలియదు. (Resources గురించి section 8 లో.)

**`strategy`** update ఎలా జరగాలో చెప్తుంది. `RollingUpdate` (default) పాతవాటిని కొత్తవాటితో కొన్ని కొన్నిగా మారుస్తుంది, service ఆగదు. `Recreate` పాతవన్నీ ఒకేసారి తీసేసి కొత్తవి పెడుతుంది, కాసేపు service ఆగుతుంది. రెండు versions ఒకేసారి అస్సలు ఉండకూడదు అనుకుంటేనే ఇది వాడండి.

`maxSurge` అంటే update సమయంలో ఎన్ని **ఎక్కువ** Pods ఉండొచ్చు. `maxUnavailable` అంటే ఎన్ని **తక్కువ** ఉండొచ్చు. `maxSurge: 2`, `maxUnavailable: 0` పెడితే: ముందు 2 కొత్తవి start అవుతాయి (మొత్తం 7), అవి రెడీ అయ్యాక 2 పాతవి పోతాయి (మళ్లీ 5), అలా అన్నీ మారేదాకా. ఎప్పుడూ కనీసం 5 పనిచేస్తూనే ఉంటాయి.

**నేరుగా Pod ఎప్పుడూ చేయకండి.** అది పోతే పోయినట్టే, ఎవరూ మళ్లీ తయారుచేయరు. Deployment కింద ఉన్నది పోతే వెంటనే ఇంకోటి వస్తుంది.

---

## 6. Services & వాటి రకాలు {#6-services--service-types}

> **ఒక్క మాటలో:** Pods వస్తాయి, పోతాయి, వాటి IP లు మారతాయి. Service అంటే ఎప్పుడూ మారని phone number, పనిచేసే Pod కే కలుపుతుంది.

Pods వస్తూ పోతూ ఉంటాయి. పడిపోతాయి, వేరే node కి మారతాయి, update లో మారిపోతాయి. ప్రతి కొత్త Pod కి కొత్త IP. మరి మీ frontend, model server ని ఎలా చేరుకోవాలి?

**Service** దీనికి జవాబు. ఇది కంపెనీ reception phone number లాంటిది. లోపల staff మారినా number మారదు. Service కి మారని ఒక IP (ClusterIP), మారని ఒక పేరు (DNS name) ఉంటాయి. అక్కడికి వచ్చిన traffic ని బాగున్న Pods కి పంచుతుంది.

ఏ Pods కి పంపాలో labels చూసి తెలుసుకుంటుంది. Service లో selector `app: model-server` అని పెడితే, ఆ label ఉన్న Pods అన్నిటికీ వెళ్తుంది. కొత్త Pod వస్తే తనే కలుపుకుంటుంది, పోతే తనే తీసేస్తుంది.

నాలుగు రకాలు ఉన్నాయి:

**ClusterIP** (default): cluster లోపలి నుంచి మాత్రమే చేరుకోగలం. Services ఒకదానితో ఒకటి మాట్లాడుకోవడానికి. ఎక్కువ services కి ఇదే సరైనది. `service-name.namespace.svc.cluster.local` అనే పేరు కూడా వస్తుంది.

**NodePort**: ప్రతి node లో ఒక port (30000-32767 మధ్య) తెరుస్తుంది. `<any-node-ip>:<nodeport>` తో బయటి నుంచి చేరుకోవచ్చు. Node IPs మారొచ్చు, ప్రతి node లో port తెరిచి ఉంటుంది కాబట్టి production లో అరుదుగా వాడతారు. Development కి, debugging కి పర్లేదు.

**LoadBalancer**: Cloud లో బయటి ప్రపంచానికి చూపించడానికి. ఇది చేయగానే cloud లో నిజమైన load balancer తయారవుతుంది, మీకు ఒక stable address వస్తుంది. కానీ ఒక్కో Service కి ఒక్కో load balancer అంటే **ఒక్కోదానికి డబ్బు**. ఎక్కువ services ఉంటే Ingress చవక.

**ExternalName**: cluster బయట ఉన్న service కి లోపల ఒక సులువైన పేరు ఇవ్వడం. బయట ఉన్న database ని `legacy-db` అని పిలవొచ్చు. తర్వాత దాన్ని cluster లోకి తెచ్చినా, మిగతా apps లో ఏమీ మార్చనవసరం లేదు.

Section 5 లో ఉన్న Deployment కి ఒక చిన్న Service:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: model-server
  namespace: ml-production
spec:
  type: ClusterIP          # the default; internal only
  selector:
    app: model-server      # send traffic to Pods with this label
  ports:
  - port: 80               # the port clients use: http://model-server
    targetPort: 8080       # the port the container listens on
```

| రకం | ఎక్కడి నుంచి చేరుకోవచ్చు? | దేనికి వాడతారు? |
|---|---|---|
| `ClusterIP` | Cluster లోపలి నుంచే | Services మధ్య (ఎక్కువ services ఇవే) |
| `NodePort` | `<node-ip>:30000-32767` | Development, debugging |
| `LoadBalancer` | Internet / బయటి network నుంచి, cloud load balancer ద్వారా | ఒక service ని బయటికి చూపించడానికి |
| `ExternalName` | (బయటి పేరుకి DNS alias) | బయటి services ని cluster పేరుతో పిలవడానికి |

**Ingress**: ఇది Service రకం కాదు, కానీ దగ్గరి చుట్టం. Building reception లాంటిది: "ఈ పని అయితే 2nd floor, ఆ పని అయితే 5th floor". బయటి నుంచి వచ్చిన HTTP/HTTPS request లో URL చూసి సరైన Service కి పంపుతుంది, TLS (https) కూడా చూసుకుంటుంది. అన్ని services కి ఒకే load balancer సరిపోతుంది. దీన్ని నిజంగా నడిపేది ఒక **Ingress controller** (NGINX, Traefik, AWS Load Balancer Controller). దీని తర్వాత తరం **Gateway API** (`Gateway`, `HTTPRoute` objects). కొత్త setups ఎక్కువగా దీన్నే వాడుతున్నాయి. బాగా వాడిన community `ingress-nginx` controller ని ఆపేశారు కాబట్టి చాలా teams మారుతున్నాయి.

---

## 7. ConfigMaps & Secrets {#7-configmaps--secrets}

> **ఒక్క మాటలో:** Settings ని image బయట ఉంచండి. మామూలువి **ConfigMap** లో, passwords **Secret** లో.

App కి settings కావాలి: database పేరు, log level, API address. వీటిని image లో రాసేస్తే, ఒక్క setting మారినా image మళ్లీ build చేసి deploy చేయాలి. అందుకే settings ని బయట ఉంచి, run అయ్యేటప్పుడు ఇస్తాం. దానికే ConfigMaps, Secrets.

**ConfigMap**: రహస్యం కాని settings. చిన్న values ఉండొచ్చు, మొత్తం config file కూడా ఉండొచ్చు. మామూలు text గానే దాచి ఉంటుంది, security ఏమీ ఉండదు.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: model-server-config
  namespace: ml-production
data:
  MODEL_VERSION: "v2.1.0"
  BATCH_SIZE: "32"
  LOG_LEVEL: "INFO"
  feature_store_config.yaml: |
    host: feature-store-service
    port: 6379
    connection_pool_size: 10
    timeout_seconds: 5
```

ఇందులో చిన్న values, ఒక పూర్తి YAML file రెండూ ఉన్నాయి. Pod లో వీటిని రెండు రకాలుగా వాడొచ్చు. ఒకటి, environment variable గా:

```yaml
env:
- name: MODEL_VERSION
  valueFrom:
    configMapKeyRef:
      name: model-server-config
      key: MODEL_VERSION
```

రెండోది, files గా. ప్రతి key ఒక file పేరు అవుతుంది:

```yaml
volumeMounts:
- name: config-volume
  mountPath: /etc/model-server
volumes:
- name: config-volume
  configMap:
    name: model-server-config
```

ఇప్పుడు container లో `/etc/model-server/feature_store_config.yaml` అనే file కనిపిస్తుంది.

**Secret**: వాడే పద్ధతి అంతా అదే, కానీ passwords, API keys, certificates లాంటి రహస్యాలకి. ConfigMap కంటే కొంచెం ఎక్కువ జాగ్రత్త ఉంటుంది: `kubectl describe` లో value కనిపించదు, file గా mount చేస్తే disk లో కాకుండా memory లో ఉంటుంది, అవసరమైన nodes కి మాత్రమే వెళ్తుంది, ఎవరు చదవొచ్చో RBAC (section 13) తో విడిగా పెట్టొచ్చు.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: ml-database-credentials
  namespace: ml-production
type: Opaque
data:
  username: bWwtdXNlcg==       # base64-encoded "ml-user"
  password: c3VwZXJzZWNyZXQ=  # base64-encoded "supersecret"
```

`stringData:` కింద మామూలు text రాసినా Kubernetes తనే encode చేస్తుంది. లేదా file లో రాయకుండా command తోనే చేయొచ్చు:

```bash
kubectl create secret generic ml-database-credentials -n ml-production \
  --from-literal=username=ml-user --from-literal=password='supersecret'

echo 'c3VwZXJzZWNyZXQ=' | base64 --decode   # prints: supersecret  (anyone can do this!)
```

> **చాలా ముఖ్యం:** Secrets లో ఉండేది **base64**, encryption **కాదు**. Base64 అంటే రాసే పద్ధతి మార్చడం మాత్రమే, తాళం వేయడం కాదు. Secret చూడగలిగే ఎవరైనా ఒక్క command తో చదివేయొచ్చు.

నిజమైన security కావాలంటే, etcd లో encryption at rest on చేయండి. లేదా Vault లాంటి బయటి tool లో రహస్యాలు పెట్టి, External Secrets Operator తో తెచ్చుకోండి (Week 4, Week 5 లో చూస్తాం). నిజమైన values ఉన్న Secret file ని Git లో ఎప్పుడూ commit చేయకండి.

**Service account token**: Kubernetes ప్రతి Pod లోకి ఒక token ని తనే పెడుతుంది (`/var/run/secrets/kubernetes.io/serviceaccount/` లో). దానితో Pod, Kubernetes API తో మాట్లాడొచ్చు. కానీ మామూలు model server కి ఆ అవసరమే ఉండదు. అనవసరంగా ఉంచితే, లోపలికి వచ్చిన attacker కి అది పనికొస్తుంది. అవసరం లేని చోట `automountServiceAccountToken: false` పెట్టి ఆపేయండి.

---

## 8. Resource Requests & Limits {#8-resource-requests--limits}

> **ఒక్క మాటలో:** **Request** అంటే మీరు reserve చేసుకునేది. **Limit** అంటే అంతకంటే ఎక్కువ వాడకూడనిది.

Production లో చాలా ముఖ్యమైనది, చాలామంది తప్పు చేసేది ఇదే. ప్రతి container కి రెండు చెప్పాలి: ఎంత కావాలి (**requests**), మహా అయితే ఎంత వాడొచ్చు (**limits**).

**Requests**: Scheduler ఇది చూసే node ఎంచుకుంటుంది. ఇది ఒక reservation. 4 CPUs అడిగి మీ container ఖాళీగా ఉన్నా, ఆ 4 CPUs వేరే Pods కి reserve అవ్వవు.

**Limits**: ఇంతకు మించి వాడకూడదు అనే హద్దు. Cgroups దీన్ని అమలు చేస్తాయి.

- **CPU హద్దు దాటితే** slow అవుతుంది (throttling), చావదు. CPU ని millicores లో కొలుస్తారు: 1000m = 1 core. `cpu: "500m"` అంటే సగం core.
- **Memory హద్దు దాటితే** kernel ఆ process ని చంపేస్తుంది (**OOMKilled**). తర్వాత kubelet restart చేస్తుంది. Units: Mi, Gi. `memory: "4Gi"` అంటే 4 gibibytes.

```yaml
resources:
  requests:
    memory: "8Gi"
    cpu: "2"
  limits:
    memory: "16Gi"
    cpu: "4"
```

దీనికి 2 CPUs, 8Gi తప్పకుండా దొరుకుతాయి. అవసరమైతే 4 CPUs, 16Gi దాకా వాడొచ్చు.

సులువుగా గుర్తుపెట్టుకోవాలంటే: **request** అంటే restaurant లో **table reservation**, మీరు తిన్నా తినకపోయినా ఆ table మీదే. **Limit** అంటే మీ **maximum bill**. CPU ఎక్కువ వాడితే నెమ్మదిగా వడ్డిస్తారు. Memory ఎక్కువ వాడితే బయటికి పంపేస్తారు.

| | CPU | Memory |
|---|---|---|
| **Request** | Scheduling కి reserve. Node busy గా ఉన్నా ఈ వాటా మీకు వస్తుంది | Scheduling కి reserve |
| **Limit దాటితే** | Slow అవుతుంది, ఎప్పుడూ చంపదు | OOMKilled అయి restart అవుతుంది |
| **Units** | Cores: `"2"`, `"500m"` (సగం core) | Bytes: `"512Mi"`, `"8Gi"` |

**తప్పుగా పెడితే ఏమవుతుంది?**

- **Requests మరీ తక్కువ:** ఒక node మీద ఎక్కువ Pods పడిపోతాయి. అందరూ ఒకేసారి పని మొదలుపెడితే అంతా slow, OOMKills.
- **Requests మరీ ఎక్కువ:** Node ఖాళీగా ఉన్నా నిండిపోయినట్టు కనిపిస్తుంది. డబ్బు waste.
- **Memory limit మరీ తక్కువ:** మధ్యలో prediction చేస్తుండగానే server చచ్చిపోతుంది. ML లో ఇది ఎక్కువ, ఎందుకంటే input పెద్దదైతే memory కూడా పెరుగుతుంది.
- **Limits అసలు లేకపోతే:** ఒక్క container మొత్తం node ని తినేయొచ్చు.

**Production లో మామూలుగా పాటించేవి:**

- **Requests ఎప్పుడూ పెట్టండి**, CPU కి, memory కి రెండిటికీ. Scheduler, HPA రెండూ వీటి మీదే ఆధారపడతాయి.
- **Memory limit ఎప్పుడూ పెట్టండి**, చాలాసార్లు request తో సమానంగా. ఒకసారి ఇచ్చిన memory ని వెనక్కి తీసుకోలేం కదా.
- **CPU limit పెట్టాలా వద్దా** అనే దాని మీద అందరూ ఒప్పుకోరు. Node లో CPU ఖాళీగా ఉన్నా limit వల్ల slow అవ్వొచ్చు. అందుకే fast గా జవాబు ఇవ్వాల్సిన services కి చాలామంది request పెట్టి limit పెట్టరు. ఒకే cluster ని చాలామంది పంచుకుంటే limit పెడతారు. ఏదైనా సరే, ఆలోచించి నిర్ణయించండి.

CPU, memory రెండిటికీ request, limit సమానంగా ఉంటే ఆ Pod కి **Guaranteed** class వస్తుంది. Node లో memory తక్కువైనప్పుడు వీటిని చివర్లోనే తీసేస్తుంది. (Section 5 లో example లో CPU limit లేదు కాబట్టి అది Guaranteed కాదు, **Burstable**. కానీ memory request, limit సమానంగా ఉన్నాయి కాబట్టి memory విషయంలో ఊహించని సమస్యలు రావు.)

**GPU**: Training, inference కి GPU ఇలా అడగాలి:

```yaml
resources:
  limits:
    nvidia.com/gpu: 2  # Request 2 GPUs
```

GPU లని పూర్తి numbers లోనే అడగాలి, limits కింద రాయాలి (request కూడా రాస్తే అంతే ఉండాలి). Node లో NVIDIA device plugin ఉండాలి (మామూలుగా NVIDIA GPU Operator install చేస్తుంది). ఒక GPU మామూలుగా ఒక్క Pod కే. ఒకే GPU ని పంచుకునే పద్ధతులు (time-slicing, MIG) Week 13 లో చూస్తాం.

**LimitRange**: ఒక namespace లో ఎవరైనా requests, limits రాయడం మర్చిపోతే default గా ఇవి పెడుతుంది. కనీసం ఎంత, మహా అయితే ఎంత అనేది కూడా చూస్తుంది.

**ResourceQuota**: మొత్తం namespace కి budget. "Training namespace మొత్తం కలిపి 100 CPUs, 400Gi దాటకూడదు" అని పెట్టొచ్చు. ఒక team అంతా తినేయకుండా ఇది ఆపుతుంది.

---

## 9. Liveness & Readiness Probes {#9-liveness--readiness-probes}

> **ఒక్క మాటలో:** Probes అంటే Kubernetes అడిగే మూడు ప్రశ్నలు: "Start అయిపోయావా?", "ఇరుక్కుపోయావా?", "ఇప్పుడు traffic తీసుకోగలవా?"

Container process పడిపోతే Kubernetes కి తెలుస్తుంది. కానీ process ఉండి, hang అయితే? Model ఇంకా load అవుతూ ఉంటే? ఇవి తనకి తెలియవు. **Probes** తో మనం నేర్పిస్తాం. మూడు రకాలు ఉన్నాయి.

**Liveness probe: "బతికే ఉన్నావా?"** Fail అయితే container ని చంపి **restart** చేస్తుంది. Hang అయినప్పుడు, బయటపడలేని స్థితిలో ఇరుక్కున్నప్పుడు ఇది కాపాడుతుంది.

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 8080
  initialDelaySeconds: 30   # Wait 30s after container starts before probing
  periodSeconds: 10          # Check every 10 seconds
  failureThreshold: 3        # Kill and restart after 3 consecutive failures
  timeoutSeconds: 5          # Probe times out after 5 seconds
```

`initialDelaySeconds` అంటే మొదటి probe ముందు ఎంతసేపు ఆగాలో. మరీ తొందరగా probe చేస్తే, మామూలుగానే start అవుతున్న app కూడా పాడైనట్టు కనిపిస్తుంది. కొన్నిసార్లు వరసగా fail అయితే Kubernetes దాన్ని restart చేస్తుంది, మళ్లీ అదే కథ. పెద్ద model load చేసే servers కి ఈ number పెంచుకుంటూ పోవడం కంటే, కింద చూడబోయే **startup probe** మంచిది.

**Readiness probe: "పని తీసుకోవడానికి రెడీనా?"** Fail అయితే restart చేయదు, **traffic మాత్రం ఆపుతుంది**. Model ఇంకా load అవుతున్నప్పుడు, మరీ busy గా ఉన్నప్పుడు ఇది పనికొస్తుంది. మళ్లీ రెడీ అయితే traffic మళ్లీ వస్తుంది.

```yaml
readinessProbe:
  httpGet:
    path: /ready
    port: 8080
  initialDelaySeconds: 10
  periodSeconds: 5
  failureThreshold: 3
  successThreshold: 1   # Must pass once to be considered ready again
```

Shop ఉదాహరణ: Liveness fail అంటే shop లో మనిషి స్పృహ తప్పారు, వేరేవాళ్లని పెట్టాలి. Readiness fail అంటే "5 నిమిషాల్లో వస్తాను" అని board పెట్టారు, కాసేపు customers ని పక్క counter కి పంపితే చాలు. Model server లో మామూలుగా: readiness లో model load అయిందా అని, liveness లో process hang అవ్వలేదా అని చూస్తారు.

**Startup probe: "Start అయిపోయావా?"** కొన్ని apps start అవ్వడానికి చాలాసేపు పడుతుంది. Model load కి 3 నిమిషాలు పడితే, liveness ఆలోపే చంపేస్తుంది. `initialDelaySeconds: 180` పెట్టొచ్చు, కానీ app తొందరగా start అయినా మొదటి 3 నిమిషాలు ఏ సమస్య వచ్చినా తెలియదు. Startup probe pass అయ్యేదాకా మిగతా రెండూ ఆగి ఉంటాయి. Pass అయ్యాక అవి మొదలవుతాయి.

```yaml
startupProbe:
  httpGet:
    path: /health
    port: 8080
  failureThreshold: 30    # Try 30 times
  periodSeconds: 10        # Every 10 seconds = up to 300 seconds (5 minutes) to start
```

**Check చేసే పద్ధతులు:** HTTP ఒక్కటే కాదు. TCP (port తెరుచుకుందా?), gRPC, exec (container లోపల ఒక command run చేసి చూడటం, కొంచెం ఎక్కువ resources తింటుంది) కూడా ఉన్నాయి.

| Probe | ప్రశ్న | Fail అయితే | Endpoint |
|---|---|---|---|
| **Startup** | Start అయిపోయిందా? | Limit దాకా ఆగు, తర్వాత restart | `/health` |
| **Liveness** | Hang అయిందా? పాడైందా? | Container **restart** | `/health` (తేలికైన check, process మాత్రమే) |
| **Readiness** | ఇప్పుడు traffic తీసుకోగలదా? | **Traffic ఆపు** (restart లేదు) | `/ready` (model load అయింది, కావాల్సినవి అందుతున్నాయి) |

> **ప్రమాదకరమైన తప్పు:** Liveness లో database, feature store, వేరే API లని check చేయకండి. ఆ database కాసేపు ఆగితే, మీ Pods **అన్నీ** ఒకేసారి fail అయి మళ్లీ మళ్లీ restart అవుతాయి. చిన్న సమస్య పెద్దదైపోతుంది. అలాంటి checks ని **readiness** లో పెట్టండి. Liveness లో process గురించి మాత్రమే.

---

## 10. Horizontal Pod Autoscaler (HPA) {#10-horizontal-pod-autoscaler-hpa}

> **ఒక్క మాటలో:** రద్దీ ఉంటే HPA Pods పెంచుతుంది, తగ్గితే తీసేస్తుంది. భోజనం టైమ్ లో hotel ఇంకో counter తెరిచినట్టు.

Traffic ఎప్పుడూ ఒకేలా ఉండదు. రాత్రి తక్కువ, పగలు ఎక్కువ, ఏదైనా viral అయితే ఒక్కసారిగా 10 రెట్లు. ప్రతిసారీ చేత్తో copies పెంచడం కుదరదు. **HPA** ఆ పని తనే చేస్తుంది. Supermarket లో జనం పెరిగితే కొత్త billing counters తెరిచినట్టు.

ప్రతి 15 seconds కి ఒకసారి (default) metrics చూసి, target తో పోల్చి, Pods సంఖ్య మారుస్తుంది.

CPU ని బట్టి పెంచే HPA:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: model-server-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: model-server
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70  # Scale to maintain 70% CPU utilization average
```

ఇది 3 నుంచి 20 Pods మధ్య ఉంచుతుంది. సగటు CPU 70% దాటితే పెంచుతుంది, బాగా తగ్గితే తగ్గిస్తుంది. లెక్క ఇది: `desiredReplicas = ceil(currentReplicas × (currentMetric / targetMetric))`. 5 Pods 140% మీద ఉంటే, target 70% అయితే: ceil(5 × (140/70)) = 10 Pods.

ఇక్కడ 140% అంటే machine లో కాదు, **request చేసిన CPU లో** అని అర్థం.

**CPU కాకుండా వేరేవి:** ML లో CPU చూస్తే చాలదు. Model server లో CPU ఖాళీగా ఉండి, GPU నిండిపోయి ఉండొచ్చు. అప్పుడు requests సంఖ్య, latency, queue లో ఎన్ని ఉన్నాయి అనేవి మంచి signals. దానికి Prometheus Adapter లేదా KEDA కావాలి. ఒక Pod కి second కి ఎన్ని requests అనే దాని బట్టి పెంచడం ఇలా:

```yaml
metrics:
- type: Pods
  pods:
    metric:
      name: http_requests_per_second
    target:
      type: AverageValue
      averageValue: "100"  # Target 100 requests per second per Pod
```

**KEDA** HPA కి చాలా కొత్త signals ఇస్తుంది: Kafka లో ఎన్ని messages మిగిలాయి, SQS queue ఎంత పొడవుంది, Redis list, Prometheus metrics. Requests queue ద్వారా వస్తే, queue పొడవు చూసి పెంచడమే అన్నిటికంటే మంచిది. Queue పెరిగింది, పనివాళ్లు పెరగాలి. అంతే.

**తొందరగా పెంచు, మెల్లగా తగ్గించు:** Traffic ఒక్క నిమిషం తగ్గగానే Pods తీసేస్తే, మళ్లీ పెరిగినప్పుడు ఇబ్బంది. అందుకే Kubernetes default గా 5 నిమిషాలు చూసి తగ్గిస్తుంది. దీన్ని `behavior` లో మార్చుకోవచ్చు:

```yaml
spec:
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 0      # react to spikes immediately
      policies:
      - type: Percent
        value: 100                       # at most double the Pods...
        periodSeconds: 60                # ...per minute
    scaleDown:
      stabilizationWindowSeconds: 600    # wait for 10 minutes of low load
      policies:
      - type: Pods
        value: 2                         # then remove at most 2 Pods...
        periodSeconds: 120               # ...every 2 minutes
```

ML లో కొత్త Pod రెడీ అవ్వడానికి (image, model download, load) నిమిషాలు పట్టొచ్చు. కాబట్టి పెంచడం ముందే మొదలవ్వాలి. GPU, queue metrics తో scaling ని Week 3, Week 13 లో మళ్లీ చూస్తాం.

**ఇవి లేకపోతే HPA పనిచేయదు:** CPU % request ని బట్టే లెక్కేస్తారు కాబట్టి containers కి CPU **requests** ఉండాలి. Cluster లో **metrics-server** కూడా install అయి ఉండాలి (managed clusters లో మామూలుగా ఉంటుంది). `kubectl top pods` కొడితే numbers వస్తే, అది ఉన్నట్టే.

---

## 11. Rolling Updates & Rollbacks {#11-rolling-updates--rollbacks}

> **ఒక్క మాటలో:** పాత Pods స్థానంలో కొత్తవి కొన్ని కొన్నిగా వస్తాయి, users కి తెలియదు. కొత్త version బాగోకపోతే ఒక్క command తో వెనక్కి వెళ్లొచ్చు.

కొత్త model version, bug fix, config మార్పు... updates ఎప్పుడూ ఉంటాయి. Users కి ఏమీ తెలియకుండా update చేయడం, తేడా వస్తే వెంటనే వెనక్కి వెళ్లడం Kubernetes లోనే ఉన్నాయి.

**Rolling update** లో పాతవన్నీ ఒకేసారి తీసేయదు. కొత్త ReplicaSet చేసి, కొత్త Pods కొన్ని start చేస్తుంది. అవి Ready అయ్యాక (readiness probe pass అయ్యాక) పాతవి కొన్ని తీసేస్తుంది. అలా అన్నీ మారేదాకా. నడుస్తున్న bus కి ఒక్కో tyre మార్చినట్టు.

ఎంత fast గా జరగాలనేది `maxSurge`, `maxUnavailable` (section 5) control చేస్తాయి. ML serving కి మామూలుగా `maxSurge: 25%`, `maxUnavailable: 0`. Capacity ఎప్పుడూ తగ్గదు, కానీ update సమయంలో 25% ఎక్కువ machines కావాలి.

**Update మొదలుపెట్టడం:** Image మార్చండి:

```bash
kubectl set image deployment/model-server model-server=myregistry/model-server:v2.2.0
```

లేదా YAML file మార్చి apply చేయండి. ఇదే మంచి పద్ధతి, ఎందుకంటే మార్పు Git లో కూడా ఉంటుంది:

```bash
kubectl apply -f deployment.yaml
```

**ఎంతవరకు వచ్చిందో చూడటం:**

```bash
kubectl rollout status deployment/model-server
```

పూర్తయ్యేదాకా ఇది ఆగి చూపిస్తూ ఉంటుంది. CI/CD లో deploy నిజంగా బాగా అయిందా అని తెలుసుకోవడానికి ఇదే వాడతారు.

**పాత versions list:**

```bash
kubectl rollout history deployment/model-server
```

ఏ version లో ఏం మారిందో కనిపించాలంటే `kubernetes.io/change-cause` annotation పెట్టండి (పాత `--record` flag ఇప్పుడు వాడకూడదు):

```bash
kubectl annotate deployment/model-server kubernetes.io/change-cause="upgrade to model v2.2.0"
```

**వెనక్కి వెళ్లడం (rollback):** ఒక్క command:

```bash
kubectl rollout undo deployment/model-server
```

ఇది ముందు version కి తీసుకెళ్తుంది. ఫలానా version కావాలంటే:

```bash
kubectl rollout undo deployment/model-server --to-revision=3
```

లోపల జరిగేది ఇంకో rolling update ఏ. పాత ReplicaSet ని Kubernetes అందుకే దాచి ఉంచుతుంది. దాన్ని మళ్లీ పెంచి, కొత్తదాన్ని తగ్గిస్తుంది.

**Safe update కి అసలు కారణం readiness probe.** కొత్త Pod, readiness pass అయితేనే పాతది తీసేస్తుంది. కొత్త version పాడైతే అది ఎప్పటికీ ready అవ్వదు, update అక్కడే ఆగిపోతుంది, పాత Pods పనిచేస్తూనే ఉంటాయి. Readiness probe లేకపోతే? Container start అవ్వగానే "బాగుంది" అనుకుని, మంచి Pods ని తీసేసి పాడైనవి పెట్టేయొచ్చు.

ఇంకో విషయం: Kubernetes తనంతట తాను **వెనక్కి వెళ్లదు**. 10 నిమిషాలు (`progressDeadlineSeconds`, default) ముందుకు కదలకపోతే "fail అయింది" అని గుర్తు పెడుతుంది, `kubectl rollout status` error ఇస్తుంది. అప్పుడు `kubectl rollout undo` కొట్టడం మీ CI/CD పని, లేదా Argo Rollouts లాంటి tool పని (Week 5).

---

## 12. Namespaces & Multi-Tenancy {#12-namespaces--multi-tenancy}

> **ఒక్క మాటలో:** ఒకే building లో పేర్లు రాసిన గదులే namespaces. ఒక్కో team కి సొంత పేర్లు, permissions, budget.

ఒకే cluster ని చాలా teams, చాలా apps పంచుకుంటాయి. హద్దులు లేకపోతే గందరగోళం. **Namespaces** అంటే ఒకే cluster లో విడివిడి గదులు. ఒకే office building లో ఒక్కో కంపెనీకి ఒక్కో floor ఉన్నట్టు.

**పేర్లు కలవవు:** `ml-team-a` లో ఒక `model-server`, `ml-team-b` లో ఇంకో `model-server` ఉండొచ్చు. ఒకే namespace లో మాత్రం ఒకే రకం objects కి ఒకే పేరు ఉండకూడదు.

**Permissions విడిగా:** Team A వాళ్లకి `ml-team-a` లో పూర్తి access ఇచ్చి, `ml-team-b` లో ఏమీ ఇవ్వకుండా ఉండొచ్చు (RBAC, తర్వాత section).

**Budget:** ResourceQuota తో ఒక్కో namespace కి CPU, memory, GPU హద్దు పెట్టొచ్చు. Training namespace కి 200 CPUs, 800Gi అని పెడితే, అది అయిపోయాక కొత్త Pods ని ఒప్పుకోదు, పాతవి కొన్ని పోయేదాకా.

**Network:** NetworkPolicy తో కలిపితే, ఒక namespace నుంచి ఇంకో namespace కి traffic ఆపొచ్చు. కానీ గుర్తుంచుకోండి, namespace చేసినంత మాత్రాన network విడిపోదు. NetworkPolicy రాయాలి.

**Namespaces ఎలా విడదీస్తారు?**

- **Environment ని బట్టి:** `development`, `staging`, `production`. చిన్న కంపెనీలకి బాగుంటుంది. కానీ ఒకే cluster లో ఉంటే staging లో ఎక్కువ load వస్తే production కి కూడా తగలొచ్చు.
- **Team ని బట్టి:** `ml-platform`, `data-science-team-a`, `data-science-team-b`, `monitoring`, `infrastructure`.
- **పని ని బట్టి:** `model-training`, `model-serving`, `feature-store`, `monitoring`, `data-pipelines`.
- **కలిపి:** `production-model-serving`, `production-model-training`, `staging-ml`. చాలామంది ఇలాగే చేస్తారు.

**ముందే ఉండే namespaces:** `default` (namespace చెప్పకపోతే ఇక్కడ పడుతుంది, production లో వాడకండి), `kube-system` (Kubernetes సొంత parts), `kube-public`, `kube-node-lease`. మీ apps ని `kube-system`, `default` లో పెట్టకండి.

---

## 13. RBAC & Access Control {#13-rbac--access-control}

**RBAC (Role-Based Access Control)** "ఎవరు, ఏం, ఎక్కడ చేయొచ్చు?" అనే ప్రశ్నకి జవాబు. Office లో **key cards** లాంటిది. **Role** అంటే ఆ card ఏ తలుపులు తెరుస్తుందో చెప్పే list. **RoleBinding** అంటే ఆ card ని ఒక మనిషికి కానీ team కి కానీ ఇవ్వడం. (Platform మొత్తం access గురించి Week 5 లో చూస్తాం.)

**Role**: ఒక namespace లో ఏమేం చేయొచ్చు. ప్రతి rule లో మూడు ఉంటాయి: ఏ API group, ఏ resources, ఏ పనులు (verbs).

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: model-deployer
  namespace: ml-production
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list", "watch", "create", "update", "patch"]
- apiGroups: [""]
  resources: ["pods", "pods/log"]
  verbs: ["get", "list", "watch"]
- apiGroups: [""]
  resources: ["configmaps"]
  verbs: ["get", "list", "watch"]
```

దీనితో `ml-production` లో Deployments చూడొచ్చు, చేయొచ్చు, మార్చొచ్చు. Pods, logs, ConfigMaps చదవొచ్చు. (`apiGroups: [""]` అంటే "core" group. Pods, Services, ConfigMaps, Secrets అందులో ఉంటాయి.) Deployments ని delete చేయలేరు, Secrets చూడలేరు, వేరే namespace లో ఏమీ చేయలేరు. ఇక్కడ రాయనిది ఏదైనా కుదరదు అని అర్థం.

**ClusterRole**: Role లాంటిదే, కానీ మొత్తం cluster కి. Nodes, PersistentVolumes, Namespaces లాంటి, ఏ namespace కీ చెందని వాటికి కూడా ఇది కావాలి. నిజంగా అవసరమైతేనే వాడండి.

**RoleBinding**: Role ని ఒక user కి, group కి, లేదా service account కి ఇస్తుంది:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: ml-engineer-model-deployer
  namespace: ml-production
subjects:
- kind: User
  name: "asha@company.com"
  apiGroup: rbac.authorization.k8s.io
- kind: Group
  name: "ml-engineers"
  apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: model-deployer
  apiGroup: rbac.authorization.k8s.io
```

**ClusterRoleBinding**: ClusterRole ని మొత్తం cluster కి ఇస్తుంది. చాలా తక్కువగా వాడండి.

**Service accounts**: మనుషులకి users ఉన్నట్టు, Pods కి service accounts. మీరు చెప్పకపోతే `default` అనే account వాడుతుంది, దానికి దాదాపు ఏ permissions ఉండవు. Pod కి Kubernetes API అవసరమైతే, దానికంటూ ఒక account చేయండి:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: model-server-sa
  namespace: ml-production
```

దానికి Role ఇవ్వండి (RoleBinding లో):

```yaml
subjects:
- kind: ServiceAccount
  name: model-server-sa
  namespace: ml-production
```

Pod spec లో చెప్పండి:

```yaml
spec:
  serviceAccountName: model-server-sa
```

**చేయకూడని తప్పులు:**

- **`cluster-admin` ని ఎవరికి పడితే వాళ్లకి ఇవ్వడం.** ఇది building మొత్తానికి master key. అన్నీ చేయొచ్చు.
- **RoleBinding సరిపోయే చోట ClusterRoleBinding వాడటం.** ఒక namespace కి ఇద్దామనుకుని, అన్నిటికీ ఇచ్చేసినట్టు అవుతుంది.
- **App Pods కి ఎక్కువ permissions ఇవ్వడం.** Model server కి Kubernetes API అవసరమే ఉండదు చాలాసార్లు. అవసరమైతే కావాల్సినంత మాత్రమే.
- **అప్పుడప్పుడు చూడకపోవడం.** ఆరు నెలల క్రితం ఒక్క పని కోసం చేసిన account కి ఇంకా పెద్ద permissions ఉంటాయి, అది ఏంటో ఎవరికీ గుర్తుండదు. ఎవరు ఏం చేయగలరో ఇలా చూడొచ్చు: `kubectl auth can-i delete deployments -n ml-production --as asha@company.com` (service account కి అయితే `--as system:serviceaccount:<namespace>:<name>`).

---

## 14. Persistent Volumes & Storage Classes {#14-persistent-volumes--storage-classes}

> **ఒక్క మాటలో:** **PersistentVolumeClaim** అంటే గుర్తుంచుకునే disk కావాలని మీ application. **StorageClass** ఆ disk ని automatic గా తయారుచేస్తుంది.

Container restart అయితే లోపల రాసినదంతా పోతుంది. మామూలు apps కి పర్లేదు. కానీ training data, model checkpoints, logs పోతే? 10 గంటల training మొదటి నుంచి మళ్లీ చేయాలి. అందుకే container పోయినా ఉండే storage కావాలి.

Kubernetes లో మూడు భాగాలు ఉన్నాయి. Hotel తో పోల్చి చూద్దాం: **PV** అంటే నిజమైన గది. **PVC** అంటే "నాకు ఒక double room కావాలి" అనే booking. **StorageClass** అంటే ఆ booking రాగానే సరైన రకం గది రెడీ చేసే పద్ధతి.

**PersistentVolume (PV)**: నిజమైన storage. AWS లో EBS volume, GCP లో Persistent Disk, NFS, లేదా node లో local disk. Pods పోయినా ఇది ఉంటుంది.

ఎవరు, ఎలా వాడొచ్చు (access modes):

- `ReadWriteOnce (RWO)`: ఒకేసారి ఒక **node** నుంచే చదవొచ్చు, రాయొచ్చు. EBS, GCE PD లాంటి disks ఇంతే. ఆ node లో ఉన్న చాలా Pods వాడొచ్చు, వేరే nodes లో ఉన్నవి వాడలేవు.
- `ReadOnlyMany (ROX)`: చాలా nodes నుంచి చదవొచ్చు, రాయలేం. Model weights ని చాలా Pods కి ఇవ్వడానికి బాగుంటుంది.
- `ReadWriteMany (RWX)`: చాలా nodes నుంచి చదవొచ్చు, రాయొచ్చు. NFS, EFS, CephFS లాంటి network storage కావాలి. చాలా Pods ఒకేచోట రాయాల్సిన training jobs కి ముఖ్యం.
- `ReadWriteOncePod (RWOP)`: ఒకే ఒక్క Pod మాత్రమే. RWO కంటే strict.

**PersistentVolumeClaim (PVC)**: Pod నేరుగా PV ని అడగదు. "నాకు 100Gi, ReadWriteOnce కావాలి" అని PVC రాస్తాం. సరిపోయే PV ని Kubernetes వెతికి ఇస్తుంది. అది AWS disk ఆ, Google disk ఆ అనేది Pod కి తెలియాల్సిన పని లేదు.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: model-checkpoint-storage
  namespace: ml-training
spec:
  accessModes:
  - ReadWriteOnce
  resources:
    requests:
      storage: 100Gi
  storageClassName: gp3-encrypted
```

Pod లో దాన్ని ఇలా వాడతాం:

```yaml
volumes:
- name: checkpoints
  persistentVolumeClaim:
    claimName: model-checkpoint-storage
containers:
- name: training-job
  volumeMounts:
  - name: checkpoints
    mountPath: /checkpoints
```

**StorageClass**: PVC రాగానే disk ని **automatic గా** తయారుచేసే పద్ధతి. లేకపోతే ప్రతిసారీ మీరే AWS లో disk చేసి PV రాయాలి. ఇందులో ఎవరు తయారుచేయాలి (provisioner), ఏ రకం disk, encryption, speed అనేవి ఉంటాయి. PVC తీసేస్తే disk ఏం చేయాలో కూడా చెప్తాం: `Delete` అంటే disk కూడా పోతుంది, `Retain` అంటే ఉంచుతుంది.

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: gp3-encrypted
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
  encrypted: "true"
  iops: "3000"
  throughput: "125"
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
```

> **జాగ్రత్త:** ఇక్కడ `reclaimPolicy: Delete` ఉంది. అంటే PVC తీసేస్తే data కూడా పోతుంది. ముఖ్యమైన data కి `Retain` వాడండి, backups కూడా ఉంచండి.

`WaitForFirstConsumer` అంటే Pod ఎక్కడ run అవుతుందో తెలిసేదాకా disk తయారుచేయదు. EBS disk ఒకే availability zone లో పనిచేస్తుంది. ముందే వేరే zone లో తయారైతే Pod దాన్ని వాడలేదు. అందుకే ఇది ముఖ్యం.

**ML కి:** Checkpoints కి fast, నమ్మదగిన storage. Models ని serving Pods అందుకోగలగాలి. ఒకే data ని చాలా training jobs వాడితే ReadWriteMany కావొచ్చు. ఒక్కో పనికి ఎలాంటి access, ఎంత speed కావాలో చూసి StorageClass ఎంచుకోవడం ML platform design లో ముఖ్యమైన భాగం.

---

## 15. StatefulSets vs Deployments {#15-statefulsets-vs-deployments}

> **ఒక్క మాటలో:** Deployment లో Pods paper cups లాంటివి. StatefulSet లో ఒక్కో Pod కి సొంత పేరు, సొంత disk, పేరు రాసిన steel glass లాగా.

Deployment లో Pods అన్నీ ఒకటే. ఒకటి పోతే ఇంకోటి, ఎవరికీ తేడా తెలియదు. Model servers కి, API gateways కి ఇది సరిగ్గా సరిపోతుంది. వీటిని **stateless** అంటారు.

కానీ database అలా కాదు. ప్రతి Pod లో వేరే data ఉంటుంది, "నేను node 0 ని, main ని" అనే గుర్తింపు ఉంటుంది. వీటిని **stateful** అంటారు. Deployment Pods అంటే taxi లు, ఏది వచ్చినా ఎక్కొచ్చు. StatefulSet Pods అంటే bank lockers, మీ number మీదే, వేరేది పనికిరాదు.

**StatefulSet** ఇచ్చేవి:

**మారని పేర్లు:** `<statefulset-name>-0`, `<statefulset-name>-1`, `<statefulset-name>-2`. `ml-feature-store-2` పోతే, దాని బదులు వచ్చేది కూడా `ml-feature-store-2` ఏ.

**మారని network పేరు:** ప్రతి Pod కి సొంత DNS పేరు: `<pod-name>.<headless-service-name>.<namespace>.svc.cluster.local` (headless Service అంటే ఏంటో section 16 లో చూద్దాం). వేరే node కి మారినా ఇదే పేరు.

**వరుసలో start, stop:** Pod 0 రెడీ అయ్యాకే Pod 1, తర్వాత Pod 2. ఆపేటప్పుడు వెనక నుంచి. మొదటిది cluster ని మొదలుపెట్టి, మిగతావి అందులో చేరే databases కి ఇది ముఖ్యం.

**ప్రతి Pod కి సొంత storage:** ఒక్కోదానికి వేరే PVC automatic గా వస్తుంది. Pod వేరే node కి వెళ్లినా, తన పాత storage నే మళ్లీ తగిలించుకుంటుంది.

**StatefulSet ఎప్పుడు వాడాలి?**

- Databases (PostgreSQL, MySQL, MongoDB, Cassandra)
- ZooKeeper, etcd (app లా నడిపేటప్పుడు)
- Message brokers (Kafka, RabbitMQ)
- Data దాచుకునే feature stores (Redis cluster, Cassandra)
- ప్రతి copy కి సొంత గుర్తింపు, సొంత storage, లేదా వరుస కావాల్సిన ఏ app అయినా

**Deployment ఎప్పుడు వాడాలి?**

- Model serving (ఏ copy అయినా ఏ request కి అయినా జవాబు ఇవ్వగలదు)
- API gateways, web servers
- Data processing workers
- ఎక్కువ microservices

"Serious గా కనిపిస్తోంది" అని StatefulSet ఎంచుకోకండి. Updates ఒకదాని తర్వాత ఒకటి జరుగుతాయి కాబట్టి slow, debug చేయడం కూడా కష్టం. మామూలుగా Deployment, నిజంగా అవసరమైతేనే StatefulSet.

---

## 16. Kubernetes Networking Basics {#16-kubernetes-networking-basics}

> **ఒక్క మాటలో:** ప్రతి Pod వేరే ఏ Pod తో అయినా నేరుగా మాట్లాడగలదు. **Services** మారని పేర్లు ఇస్తాయి. ఎవరు ఎవరితో మాట్లాడొచ్చో **NetworkPolicies** చెప్తాయి.

ఇది చాలామందిని తికమక పెడుతుంది, ఎందుకంటే ఒకేసారి చాలా layers ఉంటాయి. ఒక్కొక్కటిగా చూద్దాం.

**మూడు simple rules:** ప్రతి Pod కి సొంత IP. ప్రతి Pod ఇంకే Pod తో అయినా నేరుగా మాట్లాడగలదు, మధ్యలో address మారదు (NAT లేదు). Nodes, Pods కూడా నేరుగా మాట్లాడగలవు. దీన్ని CNI plugin (Calico, Cilium, Flannel) చేసిపెడుతుంది. Node 1 లో ఉన్న Pod A, Node 3 లో ఉన్న Pod B కి దాని IP తోనే నేరుగా పంపొచ్చు.

**Pod network:** ఒక Pod లో ఉన్న containers అన్నిటికీ ఒకే IP, `localhost` తో మాట్లాడుకుంటాయి. Pod IPs కి ఒక range ఉంటుంది (మామూలుగా `10.244.0.0/16` లాంటిది).

**Service network:** Services కి వేరే range (మామూలుగా `10.96.0.0/12`). ఈ IP నిజంగా ఏ machine కీ ఉండదు, అది ఒక virtual number. Pod దానికి ఏదైనా పంపితే, అదే node లో kube-proxy పెట్టిన rules దాన్ని పట్టుకుని, బాగున్న ఒక Pod నిజమైన IP కి మార్చి పంపుతాయి. మీ app కి ఇదేమీ తెలియదు.

**DNS:** `kube-system` లో **CoreDNS** నడుస్తుంది. ఇది cluster phone book. ప్రతి Service కి `<service-name>.<namespace>.svc.cluster.local` అనే పేరు ఉంటుంది. ఏ Pod నుంచైనా `curl http://feature-store.ml-platform.svc.cluster.local` పనిచేస్తుంది. ఒకే namespace లో ఉంటే చిన్న పేరు చాలు: `curl http://feature-store`.

**బయటి నుంచి వచ్చేది:** User → cloud load balancer → Ingress controller Pod (nginx, Envoy, Traefik) → URL చూసి సరైన Service → Pod.

**Network Policies:** మామూలుగా ఏ Pod అయినా ఏ Pod తో అయినా మాట్లాడొచ్చు. Security కి ఇది మంచిది కాదు. NetworkPolicy తో ఎవరి నుంచి రావొచ్చు (ingress), ఎవరికి వెళ్లొచ్చు (egress) అనేది పెట్టొచ్చు. ఒక Pod మీద ఏ policy లేకపోతే అన్నీ కుదురుతాయి. ఒక్క policy పెట్టగానే, ఆ దిశలో మీరు **అనుమతించినవి మాత్రమే** కుదురుతాయి.

Production లో మామూలు పద్ధతి: ముందు అన్నీ ఆపేయండి (default-deny), తర్వాత అవసరమైనవి మాత్రమే తెరవండి. Model server కి API gateway నుంచి port 8080 కి రావొచ్చు, అది feature store కి port 6379 మీద వెళ్లొచ్చు, మిగతావన్నీ బంద్.

```yaml
# 1. Deny all incoming and outgoing traffic for every Pod in the namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: ml-production
spec:
  podSelector: {}          # empty selector = all Pods in this namespace
  policyTypes: [Ingress, Egress]
---
# 2. Allow the API gateway namespace to reach the model server on port 8080
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-gateway-to-model-server
  namespace: ml-production
spec:
  podSelector:
    matchLabels:
      app: model-server
  policyTypes: [Ingress]
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: api-gateway
    ports:
    - protocol: TCP
      port: 8080
```

> **DNS మర్చిపోకండి:** బయటికి వెళ్లేవన్నీ ఆపేస్తే, Pods పేర్లు కూడా వెతకలేవు! CoreDNS కి (`kube-system` లో UDP, TCP port 53) అనుమతి ఇవ్వాలి. "NetworkPolicy పెట్టగానే అన్నీ ఆగిపోయాయి" అనడానికి ఎక్కువసార్లు కారణం ఇదే. ఇంకోటి, మీ CNI plugin support చేస్తేనే ఇవి పనిచేస్తాయి (Calico, Cilium చేస్తాయి, Flannel ఒక్కటే అయితే చేయదు).

**DNS పనిచేయట్లేదా?** Cluster లోపలి నుంచి ఇలా test చేయండి: `kubectl run dns-test --image=busybox:1.36 --rm -it --restart=Never -- nslookup feature-store.ml-platform.svc.cluster.local`. ఒక తాత్కాలిక Pod start అయి, పేరు దొరుకుతోందో లేదో చూపించి, తనే పోతుంది.

**మీ laptop నుంచి చూడాలా?** `kubectl port-forward service/model-server 8080:80` కొట్టండి. మీ laptop లో port 8080, cluster లో ఆ Service port 80 కి కలుస్తుంది. బయటికి ఏమీ తెరవకుండానే test చేయొచ్చు.

**Headless Service:** `clusterIP: None` పెడితే Service కి సొంత IP ఉండదు. పేరు అడిగితే నేరుగా Pods IPs ఇస్తుంది. StatefulSet Pods కి సొంత DNS పేర్లు వచ్చేది దీనివల్లే. Cassandra లాంటి వాటిలో ఫలానా node తోనే మాట్లాడాలంటే ఇది కావాలి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Architecture** | Control plane (API server, etcd, scheduler, controllers) చెప్తుంది, worker nodes (kubelet, runtime, kube-proxy, CNI) చేస్తాయి |
| **Pods** | అన్నిటికంటే చిన్న unit: ఒకే IP పంచుకునే containers. `CrashLoopBackOff` లాంటివి కారణాలు |
| **Deployments & ReplicaSets** | ఎప్పుడూ N Pods ఉంచుతాయి, కొత్త version ని మెల్లగా తెస్తాయి |
| **Services & Ingress** | మారే Pods ముందు మారని పేరు, IP. బయటి నుంచి HTTP routing |
| **ConfigMaps & Secrets** | Settings image బయట. Secrets encrypt చేయకపోతే base64 మాత్రమే |
| **Requests & limits** | Scheduling కి reservation, cgroups హద్దులు. Memory దాటితే OOMKilled |
| **Probes** | Startup (start అయిందా?), liveness (restart చేయాలా?), readiness (traffic పంపాలా?) |
| **HPA** | CPU లేదా వేరే metrics ని బట్టి Pods పెంచడం. తొందరగా పెంచు, మెల్లగా తగ్గించు |
| **Rolling updates & rollbacks** | Service ఆగకుండా update, readiness కాపలా. `kubectl rollout undo` |
| **Namespaces** | పేర్లు, permissions, budget, network rules కి విడి గదులు |
| **RBAC** | Roles (ఏం) + bindings (ఎవరికి), అవసరమైనంతే, విడి service accounts |
| **Storage** | PVC అడుగుతుంది, StorageClass automatic గా తయారుచేస్తుంది |
| **StatefulSets** | Databases, brokers కి మారని పేర్లు, వరుస, Pod కి సొంత storage |
| **Networking** | Pods నేరుగా మాట్లాడతాయి, Service virtual IPs, CoreDNS పేర్లు, default-deny NetworkPolicies |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **reconciliation loop.** మీరు అడిగింది, నిజంగా ఉన్నది రెండిటినీ Kubernetes ఎప్పుడూ పోల్చుతూ, తేడా ఉంటే సరిచేస్తూ ఉంటుంది. Scheduler, Deployment controller, HPA అన్నీ అలాంటి loops ఏ. ఇది ఒక్కసారి అర్థమైతే Kubernetes ఒక గందరగోళంలా కాకుండా, ఒకే ఆలోచన మీద నడిచే system లా కనిపిస్తుంది. (Week 4 లో GitOps కూడా ఇదే ఆలోచన, అక్కడ మీరు అడిగేది Git లో ఉంటుంది.)

తర్వాత **Kubernetes Troubleshooting & Operators** లో మిగతా రోజుల గురించి చూద్దాం: Pods, Services, nodes సరిగ్గా పనిచేయనప్పుడు ఏం చేయాలి, custom resources తో Kubernetes కి కొత్త పనులు ఎలా నేర్పాలి.
