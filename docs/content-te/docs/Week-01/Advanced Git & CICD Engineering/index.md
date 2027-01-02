---
title: "Advanced Git & CI/CD Engineering"
description: "Git లోపల ఎలా పనిచేస్తుంది, branches, rebase, history మార్చడం, ఇంకా secrets, caching, automatic rollback ఉన్న CI/CD pipelines ని సింపుల్ గా నేర్చుకోండి."
weight: 10
toc: true
slug: "advanced-git-cicd-engineering"
telugu: true
---

## ముందు అసలు విషయం ఏంటో చూద్దాం {#the-big-picture-first}

Handbook లోకి welcome. AI platforms కట్టే ముందు, ఇప్పటి ప్రతి engineering team కి కావాల్సిన రెండు basics నేర్చుకోవాలి. ఒకటి, **ప్రతి మార్పునీ record చేసి పెట్టుకోవడం** (Git). రెండోది, **ఆ మార్పులని automatic గా test చేసి, users దాకా పంపడం** (CI/CD).

ఒక ఉదాహరణ చూద్దాం. ఒక team అంతా కలిసి ఒక book రాస్తోంది అనుకోండి.

- **Git** అంటే ఆ book మొత్తం edit history. ఎవరు మార్చారు, ఎప్పుడు మార్చారు, ఎందుకు మార్చారు అన్నీ అందులో ఉంటాయి. ఒకేసారి చాలామంది వేరే వేరే chapters రాయొచ్చు (branches), తర్వాత కలపొచ్చు (merge), ఏదైనా తప్పు జరిగితే పాత draft కి తిరిగి వెళ్లొచ్చు.
- **CI/CD** అంటే publishing office లో ఉండే automatic machine line. ఎవరు ఏ మార్పు పంపినా spelling, facts, formatting automatic గా check అవుతాయి (**C**ontinuous **I**ntegration). అన్నీ సరిగ్గా ఉంటే, చేత్తో పని లేకుండా print అయి shops కి వెళ్లిపోతుంది (**C**ontinuous **D**elivery/**D**eployment).

```text
 developer ──► git commit ──► git push ──► pull request ──► CI: lint, test, build, scan
                                                                    │ all green + review
                                                                    ▼
                                               merge to main ──► CD: deploy to staging ──► production
```

Week 1 లో ఏడు pages ఉన్నాయి. ఒక్కోటి ఒక్కో layer:

| Page | ఏం నేర్చుకుంటారు? |
|---|---|
| **Linux, Shell & Networking Fundamentals** | Terminal, processes, logs, scripts, DNS, troubleshooting |
| **Advanced Git & CI/CD Engineering** (ఈ page) | Git ఎలా పనిచేస్తుంది, team గా ఎలా వాడాలి, releases, automatic pipelines |
| **Docker & Container Security Engineering** | Apps ని secure containers లో pack చేయడం |
| **Kubernetes Production Concepts** | ఎక్కువ containers ని నమ్మకంగా నడపడం |
| **Kubernetes Troubleshooting & Operators** | ఏం తప్పో కనిపెట్టడం, Kubernetes కి కొత్త పనులు నేర్పడం |
| **Observability & Monitoring** | నడుస్తున్న systems లోపల ఏం జరుగుతోందో తెలుసుకోవడం |
| **Site Reliability & Incident Management** | నమ్మకంగా నడపడం, పాడైనప్పుడు ప్రశాంతంగా ఉండటం |

ఈ course లో తర్వాత వచ్చేవన్నీ (Week 3 లో ML pipelines, Week 4 లో infrastructure automation, Week 6 నుంచి LLM apps) ఈ tools తోనే deliver అవుతాయి.

> **Git కొత్తా?** ఈ page basics దాటి వెళ్తుంది. `git add`, `git commit`, `git push`, `git pull` ఇంకా తెలియకపోతే, ముందు ఒక గంట beginner tutorial చూడండి (ఉదాహరణకి git-scm.com లో free గా ఉన్న *Pro Git* book). తర్వాత ఇక్కడికి రండి.

---

## ADVANCED GIT ENGINEERING {#advanced-git-engineering}

---

## 1. Git లోపల ఎలా పనిచేస్తుంది? (Object Model) {#1-git-internals--object-model}

> **ఒక్క మాటలో:** Git అంటే ఒక storage box. ప్రతి వస్తువూ దాని వేలిముద్ర పేరుతోనే దాస్తుంది. Files, folders, commits ఆ వస్తువులు. Branch అంటే ఒక commit ని చూపించే sticky note.

చాలామంది engineers రోజూ Git వాడతారు, కానీ లోపల ఏం జరుగుతుందో తెలియదు. మామూలు పనులకి అది పర్లేదు. కానీ rebase తేడా కొట్టినా, reset చేస్తే commits పోయినా, merge లో ఊహించనిది వచ్చినా, అప్పుడు లోపల సంగతి తెలిసినవాళ్లు ప్రశాంతంగా సరిచేస్తారు. తెలియనివాళ్లు కంగారు పడతారు. ఒక్కసారి ఈ object model అర్థమైతే, Git చేసే ప్రతిదీ "ఓహ్, అందుకేనా" అనిపిస్తుంది.

Git అంటే నిజానికి ఒక storage లాంటిది. అందులో ప్రతిదీ **key, value** గా ఉంటుంది. Value అంటే మన content. Key అంటే ఆ content కి SHA-1 **hash**. Hash అంటే ఒక **వేలిముద్ర** లాంటిది: అదే content ఇస్తే ఎప్పుడూ అదే hash వస్తుంది, ఒక్క అక్షరం మారినా పూర్తిగా వేరే hash వస్తుంది. Git లో ఉన్న files, folders, commits, tags అన్నీ `.git/objects` folder లో నాలుగు రకాల objects గా save అవుతాయి.

**Blob** లో file content ఉంటుంది. మీరు file add చేయగానే, Git దాని content కి hash లెక్కేసి, ఆ hash పేరుతో save చేస్తుంది. ఇక్కడ ముఖ్యమైన విషయం: blob లో **file పేరు ఉండదు**, content మాత్రమే ఉంటుంది. అందుకే ఒకే content ఉన్న రెండు files కి ఒకటే blob సరిపోతుంది. File పేరు మాత్రమే మార్చితే కొత్త blob తయారవ్వదు.

**Tree** అంటే ఒక folder. అందులో ఒక list ఉంటుంది: ఏ పేరుతో ఏ file (blob) ఉంది, దాని permissions ఏంటి, లోపల ఏ folders (వేరే trees) ఉన్నాయి. ఒక folder కి ఆ క్షణంలో తీసిన photo లాంటిది.

**Commit** మీరు `git commit` కొట్టినప్పుడు తయారవుతుంది. అందులో ఇవి ఉంటాయి: ఆ సమయానికి మొత్తం project ఎలా ఉందో చూపించే tree, దానికి ముందున్న commit (parent), author పేరు, email, commit చేసినవాళ్ల పేరు, email, time, message. మొదటి commit కి parent ఉండదు, మామూలు commit కి ఒకటి, merge commit కి రెండు ఉంటాయి.

**Tag** (annotated) లో ఏ commit కి పెట్టాం, tag పేరు, ఎవరు పెట్టారు, ఎప్పుడు, message ఉంటాయి. `git tag v1.0` తో చేసే lightweight tag ఒక పేరు మాత్రమే, అది object కాదు. `git tag -a v1.0 -m "Release"` తో చేసే annotated tag మాత్రం పూర్తి object.

Hash ఎప్పుడూ content నుంచే వస్తుంది. అదే file ని రెండు వేరే machines లో పెట్టినా ఒకటే hash వస్తుంది. Commits మాత్రం మామూలుగా ఒకేలా రావు, ఎందుకంటే ఎవరు చేశారు, ఏ టైమ్ కి చేశారు అనేవి కూడా commit content లో భాగమే. ఒక్క byte మారినా hash మారిపోతుంది. అందుకే ఎవరైనా data ని మార్చారా అనేది hash మళ్లీ లెక్కేసి కనిపెట్టొచ్చు. (SHA-1 ఇప్పుడు weak అని భావిస్తున్నారు. అందుకే తెలిసిన SHA-1 attacks ని Git పట్టుకుంటుంది, SHA-256 repositories ని కూడా support చేస్తుంది.)

**References** అంటే పెద్ద పెద్ద hashes కి మనం పెట్టుకునే సులువైన పేర్లు. `main` అనే branch అంటే `.git/refs/heads/main` అనే చిన్న file మాత్రమే. అందులో ఒక commit SHA ఉంటుంది, అంతే. మీరు `main` మీద commit చేస్తే, ఆ file లో కొత్త commit SHA పడుతుంది. **HEAD** అంటే "నేను ఇప్పుడు ఎక్కడున్నాను" అని చెప్పేది. మామూలుగా అది ఒక branch ని చూపిస్తుంది. Branch ని కాకుండా నేరుగా ఒక commit ని చూపిస్తే, దాన్ని **detached HEAD** అంటారు.

ఇది తెలిస్తే, ఇంతకుముందు magic లా అనిపించినవి అర్థమవుతాయి:

- **Branch చేయడం ఎందుకు అంత fast?** ఎందుకంటే ఒక SHA ఉన్న చిన్న file తయారవుతుంది, అంతే. ఏదీ copy అవ్వదు.
- **Commit ని మార్చితే SHA ఎందుకు మారుతుంది?** SHA, content నుంచే వస్తుంది కాబట్టి.
- **Rebase చేస్తే కొత్త commits ఎందుకు వస్తాయి?** Parent మారితే SHA మారుతుంది, అంటే అది వేరే commit. పాత commits వెంటనే పోవు. Git clean up చేసేదాకా లోపల ఉంటాయి.

మీరే చూడాలంటే: `git cat-file -t <sha>` ఆ object ఏ రకమో చెప్తుంది, `git cat-file -p <sha>` లోపల ఏముందో చూపిస్తుంది, `git log --graph --oneline` commits graph చూపిస్తుంది. ఏ repository లో అయినా try చేయండి:

```bash
git cat-file -p HEAD            # the latest commit: its tree, parent, author, and message
# tree 9c2e5f...
# parent 4b8a1d...
# author Asha <asha@example.com> 1767225600 +0000
# ...
git cat-file -p 'HEAD^{tree}'   # the root directory snapshot: a list of blobs and trees
# 100644 blob a1f3c9...    README.md
# 040000 tree 7d2b6e...    src
```

| Object | ఏంటి? | దేనిలాంటిది? |
|---|---|---|
| **Blob** | File content | Book లో ఒక page |
| **Tree** | Folder (పేర్లు → blobs/trees) | విషయ సూచిక (index page) |
| **Commit** | Project snapshot + parents + author + message | Date వేసిన ఒక edition |
| **Tag** (annotated) | ఒక commit కి పెట్టిన permanent పేరు | Cover మీద "First Edition" అనే stamp |
| **Branch / HEAD** (references) | కదిలే గుర్తులు | Bookmark |

---

## 2. Branching Strategies {#2-branching-strategies}

> **ఒక్క మాటలో:** కొత్త పని ఎక్కడ జరగాలి, తిరిగి `main` లోకి ఎలా రావాలి అనే team ఒప్పందమే branching strategy. ఎక్కువ teams కి GitHub Flow చాలు: ఒక `main`, చిన్న చిన్న feature branches.

Branches ని ఎలా వాడాలి అనేది చిన్న విషయం కాదు. మీ team ఎలా కలిసి పని చేస్తుంది, code ని ఎంత తరచుగా కలుపుతారు, release ఎలా చేస్తారు అన్నీ దాని మీదే ఆధారపడతాయి. ఒక్కో పద్ధతికి ఒక్కో లాభం, ఒక్కో నష్టం ఉంటుంది.

**Git Flow** ని 2010 లో Vincent Driessen పరిచయం చేశారు. ఇందులో ఎక్కువ కాలం ఉండే branches ఉంటాయి, ఒక్కోదానికి ఒక్కో పని:

- `main`: production లో ఉన్న code మాత్రమే.
- `develop`: features అన్నీ ముందు ఇక్కడ కలుస్తాయి.
- Feature branches: `develop` నుంచి మొదలై, పని అయ్యాక `develop` లోకే తిరిగి merge అవుతాయి.
- Release branches: release కి రెడీ అయినప్పుడు `develop` నుంచి తీస్తారు. అందులో bug fixes మాత్రమే వెళ్తాయి. రెడీ అయ్యాక `main`, `develop` రెండిటిలోకీ merge చేస్తారు.
- Hotfix branches: production లో అర్జెంట్ bug వస్తే `main` నుంచి తీసి, సరిచేసి, `main`, `develop` రెండిటిలోకీ merge చేస్తారు.

నెలలకి ఒకసారి version release చేసే software కి ఇది బాగుండేది. ఇప్పటికీ mobile apps, install చేసుకునే software, ఒకేసారి చాలా versions ని support చేయాల్సిన చోట వాడతారు. నష్టం ఏంటంటే, ఇది చాలా complex. ఎక్కువ రోజులు ఉండే branches వల్ల merge conflicts వస్తాయి. రోజూ deploy చేసే teams కి ఇది అనవసరమైన పని.

**Trunk-Based Development (TBD)** దీనికి పూర్తిగా opposite. ఒకే ఒక long-lived branch ఉంటుంది: `main` (దీన్నే trunk అంటారు). చిన్న teams నేరుగా main కే commit చేస్తాయి. లేదా కొన్ని గంటలు, మహా అయితే రెండు రోజులు మాత్రమే ఉండే చిన్న branches వాడతాయి. Release కూడా main నుంచే. ఇంకా పూర్తి కాని feature ని users కి కనపడకుండా ఆపడానికి branch కాదు, **feature flag** (on/off switch) వాడతారు.

Google, Facebook లాంటి కంపెనీలు ఇదే వాడతాయి. రోజూ code కలుస్తూ ఉంటుంది కాబట్టి conflicts చిన్నగా ఉంటాయి, తొందరగా తెలుస్తాయి. కానీ దీనికి మంచి CI/CD, మంచి tests, feature flags ఉండాలి. ఎందుకంటే main ఎప్పుడూ deploy చేయడానికి రెడీగా ఉండాలి.

**GitHub Flow** ఈ రెండిటికీ మధ్యలో ఉంటుంది. ఒకే long-lived branch (`main`), దాంతో పాటు కొద్ది రోజులు ఉండే feature branches. Feature branch లో పని చేసి, pull request పెట్టి, review అయ్యాక main లోకి merge చేస్తారు. Deploy ఎప్పుడూ main నుంచే. సింపుల్ కాబట్టి చాలా teams కి సరిపోతుంది. కానీ ఒకేసారి పాత versions ని కూడా maintain చేయాలంటే ఇది అంత బాగా పనిచేయదు.

**మీకు ఏది సరిపోతుంది?** మీరు ఎలా release చేస్తారు అనే దాని మీద ఆధారపడుతుంది. Production లో ఒకటే version ఉన్న SaaS product అయితే Trunk-Based లేదా GitHub Flow. చాలా కాలం support చేయాల్సిన versions ఉన్న mobile apps, packaged software అయితే Git Flow. ఇప్పటి teams లో ఎక్కువమందికి చిన్న branches, మంచి CI/CD తో GitHub Flow సరిగ్గా సరిపోతుంది.

ML systems విషయానికొస్తే, app code, infrastructure code కి Trunk-Based బాగా పనిచేస్తుంది. Model experiments కి టైమ్ పడుతుంది కాబట్టి ఆ branches కొంచెం ఎక్కువ రోజులు ఉండొచ్చు. కానీ "తరచుగా కలపండి, పూర్తి కాని దానికి feature flag పెట్టండి" అనే rule అక్కడ కూడా వర్తిస్తుంది.

---

## 3. Rebase vs Merge {#3-rebase-vs-merge}

> **ఒక్క మాటలో:** రెండూ ఒక branch మార్పులని ఇంకోదానిలోకి తెస్తాయి. **Merge** రెండు తాళ్లని ముడి వేస్తుంది, ముడి కనిపిస్తుంది. **Rebase** మీ తాడుని విప్పి, ఇంకోదాని చివర్లో కడుతుంది, ఒకే నిటారు గీత మిగులుతుంది.

ఒక branch లో ఉన్న మార్పులని ఇంకో branch లోకి తీసుకురావడానికి రెండు దారులు: rebase, merge. రెండిటి result ఒకటే code, కానీ history వేరేగా కనిపిస్తుంది. ఏది ఎప్పుడు వాడాలో తెలిస్తే Git మీకు బాగా వచ్చినట్టే.

**Merge** రెండు branches ని కలిపి ఒక కొత్త merge commit చేస్తుంది. దానికి ఇద్దరు parents ఉంటారు, ఒక్కో branch నుంచి ఒకటి. History లో జరిగింది జరిగినట్టు కనిపిస్తుంది: ఇక్కడ branch విడిపోయింది, ఇక్కడ తిరిగి కలిసింది. పాత commits ఏమీ మారవు.

`feature-branch` ని `main` లో C3 దగ్గర తీశాం అనుకోండి. ఆలోపు `main` C5 దాకా వెళ్లింది. మన branch లో C4', C5' ఉన్నాయి:

```
main:           C1 - C2 - C3 - C4 - C5
                              \
feature-branch:                C4' - C5'
```

Merge చేశాక:

```
main:           C1 - C2 - C3 - C4 - C5 - M1
                              \         /
feature-branch:                C4' - C5'
```

M1 అనేది merge commit. దాని parents C5, C5'. ఇది నిజమైన history. కానీ చాలా branches ఉంటే graph ఒక metro map లా అయిపోతుంది, చదవడం కష్టం.

**Rebase** మీ branch commits ని తీసి, ఇప్పటి main **చివర్లో** మళ్లీ పెడుతుంది. మీరు ఈరోజే main నుంచి branch తీసి పని చేసినట్టు కనిపిస్తుంది. Changes అవే, కానీ parent మారింది కాబట్టి అవి కొత్త commits, కొత్త SHAs.

`feature-branch` ని `main` మీదకి rebase చేశాక:

```
main:           C1 - C2 - C3 - C4 - C5
                                          \
feature-branch (rebased):                  C4'' - C5''
```

C4'', C5'' లో changes అవే, కానీ ఇవి C5 మీద కట్టిన కొత్త commits. ఇప్పుడు feature branch, main కి ఒకే గీతలో ముందుంది. కాబట్టి merge చేస్తే merge commit అవసరం లేదు, main ముందుకు జరుగుతుంది అంతే. దీన్ని **fast-forward** అంటారు:

```
main: C1 - C2 - C3 - C4 - C5 - C4'' - C5''
```

History ఒకే గీతలో clean గా ఉంటుంది. `git log` ఒక కథలా చదువుకోవచ్చు.

**Rebase లో golden rule:** వేరేవాళ్లతో share చేసిన branch లోకి push అయిన commits ని ఎప్పుడూ rebase చేయకండి. Rebase పాత commits ని వదిలేసి కొత్తవి చేస్తుంది. వేరేవాళ్లు ఇప్పటికే పాతవి pull చేసి ఉంటే, మీరు force-push చేయగానే వాళ్ల copy, server copy వేరైపోయి అంతా గందరగోళం అవుతుంది. Share చేయకముందు, లేదా PR పెట్టే ముందు మీ సొంత branch ని latest main మీదకి తేవడానికి rebase safe.

**Merge ఎప్పుడు వాడాలి?** జరిగింది జరిగినట్టు history ఉండాలంటే, అందరూ వాడే branches లోకి కలిపేటప్పుడు, ఏ feature ఎప్పుడు వచ్చిందో స్పష్టంగా కనిపించాలంటే.

**Rebase ఎప్పుడు వాడాలి?** Push చేసే ముందు మీ commits శుభ్రం చేయడానికి, main లో కొత్తగా వచ్చినవి మీ branch లోకి తెచ్చుకుని conflicts ముందే సరిచేయడానికి, history ఒకే గీతలో ఉండాలంటే.

**Merge options:** `git merge --no-ff` అంటే fast-forward కుదిరినా merge commit తప్పకుండా చేస్తుంది. అలా ఒక branch ఉండేదని history లో తెలుస్తుంది. `git merge --squash` అంటే branch లో ఉన్న మార్పులన్నీ ఒకేసారి తెస్తుంది, కానీ commit చేయదు. మీరు ఒకే clean commit చేసుకోవచ్చు. GitHub లో squash merge చాలా popular. Branch లో commits ఎలా ఉన్నా main history శుభ్రంగా ఉంటుంది.

---

## 4. Interactive Rebase & History మార్చడం {#4-interactive-rebase--history-rewriting}

> **ఒక్క మాటలో:** వేరేవాళ్లు చూడకముందే మీ గజిబిజి commits ని సర్దుకోవడం. Exam paper ఇచ్చే ముందు ఒకసారి సరిచూసుకున్నట్టు.

Interactive rebase (`git rebase -i`) Git లో చాలా powerful feature. మీ commits వరుస మార్చొచ్చు, కలపొచ్చు, విడదీయొచ్చు, message మార్చొచ్చు, తీసేయొచ్చు. వేరేవాళ్లకి చూపించే ముందు, గజిబిజిగా ఉన్న "WIP" commits ని చక్కగా అర్థమయ్యేలా మార్చుకోవడానికి ఇది వాడతాం.

చివరి 5 commits మీద మొదలుపెట్టాలంటే:

```bash
git rebase -i HEAD~5
```

Git ఒక editor తెరిచి ఆ 5 commits చూపిస్తుంది. ఇక్కడ పాతది పైన ఉంటుంది (`git log` కి opposite):

```
pick a1b2c3d Fix model loading race condition
pick d4e5f6a Add feature store integration
pick 7b8c9d0 WIP: feature store
pick e1f2a3b Fix typo in config
pick 4c5d6e7 Add tests for feature store
```

ప్రతి commit ముందున్న పదాన్ని మార్చి, దాన్ని ఏం చేయాలో చెప్తారు:

- **pick**: అలాగే ఉంచు.
- **reword**: Changes అలాగే ఉంచు, message మాత్రం మారుస్తాను. Git ఆగి editor తెరుస్తుంది.
- **edit**: ఈ commit దగ్గర ఆగు. Files కలపడం, మార్చడం చేసి తర్వాత ముందుకు వెళ్తాను. ఒక commit ని రెండుగా విడదీయడానికి వాడతారు.
- **squash**: దీన్ని ముందున్న commit లో కలిపేయి. రెండు messages కలిసి వస్తాయి, మీరు edit చేసుకోవచ్చు.
- **fixup**: squash లాంటిదే, కానీ ఈ commit message ని పడేస్తుంది. "fix typo" లాంటి commits కి ఇది బాగుంటుంది.
- **drop**: ఈ commit ని, దాని changes ని పూర్తిగా తీసేయి.

**వరుస మార్చాలంటే** ప్రత్యేకమైన పదం లేదు. Editor లో ఆ lines ని పైకీ కిందకీ జరపండి, అంతే.

పైన example లో WIP commit ని feature store commit లో, typo fix ని tests commit లో కలపాలి. `squash`, `fixup` ఎప్పుడూ **పైన ఉన్న line** లోకే కలుపుతాయి. కాబట్టి typo fix ని tests commit కింద పెడతాం:

```
pick a1b2c3d Fix model loading race condition
pick d4e5f6a Add feature store integration
squash 7b8c9d0 WIP: feature store
pick 4c5d6e7 Add tests for feature store
fixup e1f2a3b Fix typo in config
```

చివరికి మూడు clean commits మిగులుతాయి: race condition fix, feature store (WIP కలిపి), tests (typo fix కలిపి).

> **మధ్యలో ఏదైనా తేడా వస్తే** `git rebase --abort` కొట్టండి. మొదలుపెట్టే ముందు ఎలా ఉందో అలాగే అయిపోతుంది.

**ఒక commit ని విడదీయడం:** ఒకే commit లో చాలా పనులు ఉంటే, దానికి `edit` పెట్టండి. ఆగాక `git reset HEAD~` కొట్టండి. Commit పోతుంది కానీ మార్పులు files లో అలాగే ఉంటాయి. వాటిని వేరు వేరు commits గా చేసి, `git rebase --continue` కొట్టండి.

**History మార్చాక force push:** ఇప్పుడు మీ local commits వేరు, server లో commits వేరు. కాబట్టి force push చేయాలి: `git push --force-with-lease origin feature-branch`. మామూలు `--force` కంటే ఇది safe. మీరు చివరిసారి fetch చేశాక ఇంకెవరైనా ఆ branch కి push చేశారా అని చూస్తుంది. చేసి ఉంటే వాళ్ల పని పోకుండా మీ push ని ఆపేస్తుంది.

**ఎప్పుడు చేయాలి?** Share చేసే ముందు మాత్రమే. మీరు ఒక్కరే పనిచేసే branch అయితే, PR పెట్టే ముందు బాగా శుభ్రం చేయండి. మీ PR review చేసేవాళ్లు "WIP", "fix", "another fix", "typo", "actually fix" commits అన్నీ చదవాల్సిన అవసరం రాకూడదు.

---

## 5. Cherry-Pick, Revert & Reset {#5-cherry-pick-revert--reset-strategies}

> **ఒక్క మాటలో:** **Cherry-pick** ఒక commit ని వేరే branch కి copy చేస్తుంది. **Revert** దానికి వ్యతిరేక commit పెట్టి undo చేస్తుంది. **Reset** ఆ commits అసలు జరగనట్టు branch ని వెనక్కి తీసుకెళ్తుంది.

ఈ మూడూ history ని మార్చడానికి వాడే commands. చూడటానికి దగ్గరగా ఉంటాయి కానీ ఒక్కోదాని పని వేరు.

**Cherry-pick** వేరే branch లో ఉన్న ఒకే ఒక్క commit ని తెచ్చి మీ branch లో పెడుతుంది. Changes అవే, SHA కొత్తది. Branch మొత్తం merge చేయకుండా ఒక్క fix మాత్రం కావాలంటే ఇది వాడండి.

```bash
git cherry-pick a1b2c3d
```

ఉదాహరణకి మీరు release branch లో ఉన్నారు, main లో ఉన్న ఒక bug fix కావాలి. ఆ commit ని cherry-pick చేస్తే సరి.

ఆ commit, మీ branch లో లేని వేరే మార్పుల మీద ఆధారపడి ఉంటే conflicts వస్తాయి. అలాగే ఒక branch నుంచి చాలా commits cherry-pick చేసి, తర్వాత అదే branch ని merge చేస్తే, ఒకే మార్పు రెండుసార్లు కనిపించి గందరగోళం అవుతుంది. అందుకే విడిగా నిలబడే చిన్న fixes కి మాత్రమే, అప్పుడప్పుడు వాడండి.

**Revert** ఒక పాత commit చేసిన దాన్ని **రద్దు చేసే కొత్త commit** చేస్తుంది. పాత commit history లోనే ఉంటుంది. అందరూ వాడే branch కి push అయిపోయిన మార్పుని వెనక్కి తీసుకోవడానికి ఇదే safe దారి.

```bash
git revert a1b2c3d
```

ఆ commit ఒక line కలిపి ఉంటే, revert ఆ line ని తీసేస్తుంది. తప్పు model configuration deploy చేశారనుకోండి. Revert చేసి push చేయండి. మార్చాం, తర్వాత వెనక్కి తీసుకున్నాం అనేది history లో స్పష్టంగా ఉంటుంది.

Merge commit ని revert చేయాలంటే ఏ parent ని ఉంచాలో `-m` తో చెప్పాలి: `git revert -m 1 <merge-commit-sha>`. ఇక్కడ `1` అంటే మొదటి parent, అంటే merge **ఏ branch లోకి** అయిందో అది.

**Reset** మీ branch గుర్తుని వెనక్కి జరుపుతుంది. దీనికి మూడు modes ఉన్నాయి, తేడా బాగా గుర్తుపెట్టుకోండి:

- `git reset --soft HEAD~3`: 3 commits వెనక్కి వెళ్తుంది. మార్పులు అలాగే ఉంటాయి, **commit కి రెడీగా (staged)** ఉంటాయి. చివరి commits ని ఒకే commit గా చేయడానికి బాగుంటుంది.
- `git reset --mixed HEAD~3`: 3 commits వెనక్కి వెళ్తుంది. మార్పులు files లో ఉంటాయి, కానీ staged గా ఉండవు. ఏమీ చెప్పకపోతే ఇదే default. మార్పులని వేరే విధంగా commits గా విడదీయాలంటే వాడండి.
- `git reset --hard HEAD~3`: 3 commits వెనక్కి వెళ్తుంది, **మార్పులు కూడా పోతాయి**. నిజంగా ఆ పని వద్దు అనుకున్నప్పుడే వాడండి.

**పోయిన పని తిరిగి తెచ్చుకోవడం (reflog):** HEAD కదిలిన ప్రతిసారీ Git ఒక diary లో రాసుకుంటుంది. `git reflog` కొడితే అది కనిపిస్తుంది. పొరపాటున `reset --hard` కొట్టినా, ముందు HEAD ఎక్కడ ఉందో అందులో చూసి, `git checkout <sha>` లేదా `git reset --hard <sha>` తో తిరిగి తెచ్చుకోవచ్చు. (Commit చేయని మార్పులు మాత్రం ఇలా రావు.) ఈ diary మీ machine లోనే ఉంటుంది, push అవ్వదు. మామూలుగా 90 రోజులు ఉంటుంది. ఏ branch లోనూ లేని commits కి 30 రోజులే. కాబట్టి ఆలస్యం చేయకండి.

| Command | History మారుతుందా? | అందరి branch లో safe? | ఎప్పుడు వాడతాం? |
|---|---|---|---|
| `git cherry-pick <sha>` | ఒక commit copy కలుస్తుంది | ✅ Yes | ఒక fix ని release branch కి తేవడానికి |
| `git revert <sha>` | "రద్దు" commit కలుస్తుంది | ✅ Yes | ఇప్పటికే push అయినదాన్ని వెనక్కి తీసుకోవడానికి |
| `git reset --soft` / `--mixed` | Branch వెనక్కి వెళ్తుంది | ❌ Local commits కే | చివరి కొన్ని local commits ని మళ్లీ చేయడానికి |
| `git reset --hard` | వెనక్కి వెళ్తుంది, **మార్పులు కూడా పోతాయి** | ❌ Local commits కే | Local పని పడేయడానికి (జాగ్రత్త!) |

---

## 6. Git Bisect తో Bug ఎక్కడ వచ్చిందో కనిపెట్టడం {#6-git-bisect-for-debugging}

> **ఒక్క మాటలో:** Bisect మీ history తో "number కనుక్కో" ఆట ఆడుతుంది. మధ్యలో commit కి వెళ్లి "bug ఇక్కడ ఉందా?" అని అడిగి, ప్రతిసారీ సగం commits ని తీసేస్తుంది.

Bug ఏ commit వల్ల వచ్చిందో కనిపెట్టే tool ఇది. Dictionary లో పదం వెతికినట్టు, ప్రతిసారీ **సగానికి సగం** తగ్గించుకుంటూ వెళ్తుంది (binary search). 1000 commits ఉన్నా, దాదాపు 10 సార్లు check చేస్తే దొరికిపోతుంది (log₂(1000) ≈ 10).

పని చాలా సింపుల్. "ఈ version లో బాగుంది (good)", "ఇప్పుడు పాడైంది (bad)" అని Git కి చెప్పండి. అది మధ్యలో ఉన్న commit కి తీసుకెళ్తుంది. మీరు test చేసి good లేదా bad అని చెప్పండి. అలా సగం సగం తగ్గుతూ పోతుంది.

```bash
# Start bisecting
git bisect start

# Tell Git the current commit is bad
git bisect bad

# Tell Git where you know things worked
git bisect good v2.0.0

# Git checks out the midpoint commit
# Test your application...

# If this commit has the bug:
git bisect bad

# If this commit doesn't have the bug:
git bisect good

# Git keeps halving the range until it identifies the first bad commit
# When done:
git bisect reset
```

**Automatic bisect** ఇంకా బాగుంటుంది. Commit బాగుందో లేదో చెప్పే script మీ దగ్గర ఉంటే, పని మొత్తం Git కే వదిలేయొచ్చు:

```bash
git bisect start
git bisect bad HEAD
git bisect good v2.0.0
git bisect run python test_model_accuracy.py
```

మధ్యలో ఉన్న ప్రతి commit దగ్గర Git `test_model_accuracy.py` run చేస్తుంది. బాగుంటే script exit 0 ఇవ్వాలి, bug ఉంటే exit 1, test చేయడమే కుదరకపోతే (ఉదాహరణకి code compile అవ్వకపోతే) exit 125. మీరు meeting లో ఉండగానే అది తప్పు commit ని కనిపెట్టేస్తుంది.

ML లో ఇది చాలా పనికొస్తుంది. Model accuracy ఏ commit వల్ల తగ్గింది, ఏ config మార్పు వల్ల slow అయింది, ఏ library update వల్ల inference పాడైంది అనేవి కనిపెట్టొచ్చు. Script లో చిన్న model train చేసి, test data మీద accuracy ఒక limit కంటే ఎక్కువ ఉందా అని చూడొచ్చు.

తప్పు commit దొరికాక, `git show <bad-commit-sha>` తో అందులో ఏం మారిందో చూడండి.

---

## 7. Git Hooks {#7-git-hooks}

> **ఒక్క మాటలో:** Hook అంటే ఒక సమయానికి (commit కి ముందు లాంటిది) Git తనే run చేసే script. తప్పులు తొందరగా దొరుకుతాయి.

Hooks అంటే commit, push, merge లాంటివి జరిగే ముందు కానీ తర్వాత కానీ Git **automatic గా run చేసే scripts**. ఇవి `.git/hooks/` folder లో ఉంటాయి. సరైన పేరుతో, run చేయగలిగే (executable) file పెడితే అదే hook. Bash, Python, Ruby, ఏ language లో అయినా రాయొచ్చు.

**మీ machine లో run అయ్యేవి (client-side):**

`pre-commit`: మీరు `git commit` కొట్టాక, message రాసే ముందు run అవుతుంది. ఇది fail అయితే (exit code 0 కాకపోతే) commit ఆగిపోతుంది. Formatting (Python కి Ruff లేదా Black, JavaScript కి Prettier), code checks (Ruff, mypy), పొరపాటున passwords, API keys commit అవుతున్నాయా, కొత్త features కి tests ఉన్నాయా అనేవి ఇక్కడ check చేస్తారు.

```bash
#!/bin/bash
# .git/hooks/pre-commit  (must be executable: chmod +x .git/hooks/pre-commit)
echo "Running pre-commit checks..."

# Check for Python formatting and lint errors
ruff format --check src/ || { echo "Run 'ruff format src/' to fix formatting"; exit 1; }
ruff check src/ || exit 1

# Check for type errors
mypy src/ --ignore-missing-imports || exit 1

# Very rough secret check (real projects use a dedicated scanner such as gitleaks, below)
if grep -rE "AKIA[0-9A-Z]{16}|-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----" src/; then
    echo "Potential secret detected in code!"
    exit 1
fi

echo "Pre-commit checks passed"
```

`commit-msg`: మీరు రాసిన message ని check చేస్తుంది. Conventional Commits format (`feat:`, `fix:`, `docs:`) లో ఉందా, Jira ticket number ఉందా, మరీ చిన్నగా ఉందా అనేవి చూడొచ్చు.

`pre-push`: Push అయ్యే ముందు run అవుతుంది. Full tests ఇక్కడ పెట్టొచ్చు, ఎందుకంటే pre-commit లో పెడితే ప్రతి commit కి చాలా టైమ్ పడుతుంది. CI లో fail అయ్యేది ఇక్కడే ఆగితే అందరికీ టైమ్ కలిసొస్తుంది.

**Git server లో run అయ్యేవి (server-side):**

`pre-receive`: Server push ని ఒప్పుకునే ముందు run అవుతుంది. Sign చేయని commits, permission లేనివాళ్ల push, మరీ పెద్ద files ని ఆపేయొచ్చు. ఇది server లో ఉంది కాబట్టి మన machine లో ఏం మార్చినా దీన్ని తప్పించుకోలేం.

ఇలాంటి సొంత server hooks పెట్టాలంటే server మీ చేతిలో ఉండాలి: సొంతంగా నడిపే GitLab, GitHub Enterprise Server, లేదా మీ సొంత Git server. GitHub.com లో ఇవి పెట్టలేం. అక్కడ అదే పనికి branch rules, push protection వాడండి.

`post-receive`: Push ఒప్పుకున్నాక run అవుతుంది. Deploy మొదలుపెట్టడానికి, notification పంపడానికి వాడతారు. CI/CD tools రాకముందు CD ఇలాగే చేసేవాళ్లు.

**Team మొత్తానికి hooks ఎలా ఇవ్వాలి?** `.git/hooks/` ని Git track చేయదు. కాబట్టి మీ hooks మిగతావాళ్లకి వెళ్లవు. రెండు దారులు ఉన్నాయి. Hooks ని `.githooks/` లాంటి మామూలు folder లో పెట్టి `git config core.hooksPath .githooks` కొట్టండి. లేదా `pre-commit` అనే Python tool వాడండి. దాని settings అన్నీ `.pre-commit-config.yaml` లో ఉంటాయి. ఆ file repository లోనే ఉంటుంది కాబట్టి అందరికీ ఒకే hooks, ఒకే versions వస్తాయి.

```yaml
# .pre-commit-config.yaml
repos:
- repo: https://github.com/astral-sh/ruff-pre-commit
  rev: v0.8.6          # pin a release; `pre-commit autoupdate` bumps these
  hooks:
  - id: ruff           # linter (replaces flake8, isort, and many plugins)
    args: [--fix]
  - id: ruff-format    # formatter (Black-compatible)
- repo: https://github.com/gitleaks/gitleaks
  rev: v8.21.2
  hooks:
  - id: gitleaks       # scans staged changes for secrets
- repo: https://github.com/pre-commit/pre-commit-hooks
  rev: v5.0.0
  hooks:
  - id: check-yaml
  - id: check-added-large-files   # stops someone committing a 2 GB model file by accident
```

`pip install pre-commit`, తర్వాత `pre-commit install` కొడితే hooks రెడీ. ఒక విషయం గుర్తుపెట్టుకోండి: మన machine లో ఉన్న hooks ని `git commit --no-verify` తో దాటేయొచ్చు. అందుకే ఇవే checks **CI లో కూడా** తప్పకుండా ఉండాలి.

---

## 8. Git Submodules & Monorepo {#8-git-submodules--monorepo-strategy}

> **ఒక్క మాటలో:** **Monorepo** అంటే code అంతా ఒకే repository లో. **Polyrepo** అంటే ఒక్కో project కి ఒక్కో repository. **Submodule** అంటే ఒక repository నుంచి ఇంకోదానిలో సరిగ్గా ఒక commit కి link.

కంపెనీ పెరిగేకొద్దీ ఒక ప్రశ్న వస్తుంది. Code అంతా ఒకే repository లో పెట్టాలా (**monorepo**), ప్రతి project కి వేరే repository పెట్టాలా (**polyrepo**)? వేరువేరుగా ఉంటే, అందరూ వాడే common code ని ఏం చేయాలి?

**Git Submodules** అంటే ఒక repository లోపల ఇంకో repository ని పెట్టడం. నిజానికి అది ఆ repository లోని **ఒక commit ని చూపించే link**. మీ ML platform కి ఒక common library కావాలంటే ఇలా కలపొచ్చు:

```bash
git submodule add https://github.com/myorg/ml-utils.git libs/ml-utils
```

ఇది `.gitmodules` file లో URL, path రాస్తుంది. `ml-utils` లో ఏ commit వాడుతున్నామో కూడా గుర్తుపెట్టుకుంటుంది. వేరేవాళ్లు clone చేసేటప్పుడు `git clone --recurse-submodules` వాడాలి. మామూలుగా clone చేసేసి ఉంటే `git submodule update --init` కొట్టాలి.

Submodule ని update చేయాలంటే, ఆ folder లోకి వెళ్లి కొత్త commits pull చేసి, బయటికి వచ్చి, ఆ మార్పుని stage చేసి commit చేయాలి. గుర్తుంచుకోండి, అది branch ని కాదు, ఒక commit ని పట్టుకుని ఉంటుంది.

ఇవి సమస్య తీరుస్తాయి కానీ చిరాకు కూడా పెడతాయి. కొత్తవాళ్లకి అర్థం కావు. Initialize చేయడం మర్చిపోతే "file లేదు" అని వింత errors వస్తాయి. చాలా repositories లో update చేయడం విసుగు. ఒకటి రెండు common libraries ఉన్న చిన్న teams కి పర్లేదు, పెద్ద వాటికి కష్టం.

**Monorepo** అంటే అన్ని services, libraries, tools ఒకే repository లో. Google, Meta, Microsoft, Uber లాంటివి ఇలా వాడతాయి. లాభాలు:

- Common library ని, దాన్ని వాడే services ని **ఒకే PR లో** మార్చొచ్చు.
- అందరికీ ఒకే tools, ఒకే rules.
- Code అంతా ఒకేచోట ఉంటుంది, వెతకడం సులువు.
- లోపలి libraries కి versions పెట్టే గొడవ ఉండదు.
- చాలా services లో ఒకేసారి పెద్ద మార్పులు చేయొచ్చు.

కష్టాలు కూడా ఉన్నాయి. Repository చాలా పెద్దదైపోతుంది (Google ది billions of lines, వాళ్లు Git కాకుండా సొంత system వాడతారు). Git commands slow అవుతాయి. ప్రతి commit కి అన్ని tests run చేయలేం, మారిన వాటికే run చేసే తెలివైన CI కావాలి. ఎవరు ఏం చూడొచ్చు అనే access control కూడా కష్టం.

**Monorepo tools** ఈ సమస్యలకి సాయం చేస్తాయి: Nx (ఎక్కువగా JavaScript/TypeScript), Bazel (Google ది, ఏ language అయినా), Turborepo, Pants. ఏ code దేని మీద ఆధారపడుతుందో వీటికి తెలుసు. కాబట్టి ఒక మార్పు వల్ల ఏ services కి తేడా వస్తుందో చూసి, వాటి tests మాత్రమే run చేస్తాయి. దీన్ని **affected-based CI** అంటారు.

**ML systems కి** ఈ రెండిటి మధ్య దారి బాగుంటుంది. Infrastructure code (Terraform, Kubernetes configs) ఒక repo, ML platform code ఇంకో repo, ఒక్కో ML project కి సొంత repo లేదా ఒక common ML repo లో folder. అందరూ వాడే libraries ని private PyPI లో Python packages గా పెట్టండి. అప్పుడు submodules గొడవ ఉండదు.

---

## 9. Semantic Versioning {#9-semantic-versioning}

> **ఒక్క మాటలో:** `2.4.1` లో మొదటి number మారితే "మీ code పాడవ్వొచ్చు", రెండోది మారితే "కొత్త features, safe", మూడోది మారితే "bug fixes మాత్రమే".

Semantic versioning (SemVer) లో **version number చూస్తేనే** ఏ రకం మార్పు వచ్చిందో తెలుస్తుంది: bug fix ఆ, కొత్త feature ఆ, లేక పాత code ని పాడుచేసే మార్పా అని.

Format ఇది: `MAJOR.MINOR.PATCH`, ఉదాహరణకి `2.4.1`.

- **MAJOR**: వాడేవాళ్లు వాళ్ల code ని మార్చుకోవాల్సి వచ్చే మార్పు. Function పేరు మార్చినా, parameter తీసేసినా, return type మారినా ఇది పెరుగుతుంది. `1.5.3` → `2.0.0`.
- **MINOR**: కొత్త feature, కానీ పాత code కి ఏమీ కాదు. కొత్త function, default ఉన్న కొత్త parameter లాంటివి. `2.4.1` → `2.5.0`.
- **PATCH**: Bug fix మాత్రమే. `2.4.1` → `2.4.2`.

ఇంకా release కాని versions కి చివర్లో labels పెట్టొచ్చు (`2.5.0-alpha.1`, `2.5.0-beta.3`, `2.5.0-rc.1`), build information కూడా పెట్టొచ్చు (`2.5.0+20231015`).

**ఎందుకు ముఖ్యం?** ఏ update safe, ఏది కాదు అనేది ముందే తెలుస్తుంది. Python లో `torch>=2.0.0,<3.0.0` అని రాస్తే, "2.0.0 నుంచి 3.0.0 కి ముందు దాకా ఏదైనా పర్లేదు" అని అర్థం. చిన్న updates automatic గా వస్తాయి. కానీ పాత code ని పాడుచేసే అవకాశం ఉన్న 3.0 మాత్రం రాదు. Library రాసేవాళ్లకి, వాడేవాళ్లకి మధ్య ఇది ఒక మాట లాంటిది.

**ML systems లో** API version వేరు, model version వేరు. `GET /v1/predict`, `GET /v2/predict` రెండూ ఒకేసారి నడపొచ్చు, అప్పుడు పాత clients కి ఇబ్బంది ఉండదు. Model weights కి కూడా versions పెట్టండి. కొత్త model పెడితే API మారదు, కానీ జవాబులు మారతాయి. ఏ జవాబు ఏ model ఇచ్చిందో తెలియాలి కదా.

---

## 10. Tags & Release Management {#10-tagging--release-management}

> **ఒక్క మాటలో:** Branch ప్రతి commit తో ముందుకి కదులుతుంది. Tag పెట్టిన చోటే ఉంటుంది. అందుకే "version 2.4.1 అంటే సరిగ్గా ఈ commit" అని గుర్తు పెట్టడానికి tag వాడతాం.

Tag అంటే ఒక commit కి పెట్టిన పేరు. Branch కొత్త commits తో పాటు కదులుతుంది, tag మాత్రం కదలదు. అందుకే releases గుర్తుపెట్టడానికి వాడతాం: "ఈ commit ఏ version 2.4.1".

**Lightweight tag** అంటే ఒక పేరు మాత్రమే:

```bash
git tag v2.4.1
git tag v2.4.1 a1b2c3d  # Tag a specific commit
```

**Annotated tag** లో ఎవరు పెట్టారు, ఎప్పుడు, message కూడా ఉంటాయి. GPG తో sign కూడా చేయొచ్చు:

```bash
git tag -a v2.4.1 -m "Release 2.4.1: fixes model loading race condition"
git tag -a v2.4.1 -s  # -s for GPG signing
```

Releases కి annotated tags వాడండి. ఎవరు, ఎందుకు release చేశారో తెలుస్తుంది, sign చేస్తే నిజమైనదో కాదో check చేయొచ్చు.

`git push` కొడితే tags వెళ్లవు. వాటిని విడిగా push చేయాలి:

```bash
git push origin v2.4.1      # Push a specific tag
git push origin --tags      # Push all tags
```

**మంచి release process ఇలా ఉంటుంది:** పని అంతా main లో జరుగుతుంది. Release కి రెడీ అయితే main నుంచి ఒక release branch తీస్తారు (`release/2.4.0`). అందులో చివరి testing చేస్తారు, అవసరమైతే main నుంచి bug fixes cherry-pick చేస్తారు, code లో version number మారుస్తారు. అంతా బాగుంటే ఆ commit కి tag పెడతారు (`v2.4.0`). Release branch లో చేసిన మార్పులని main లోకి merge చేస్తారు. Tag push అవ్వగానే release pipeline మొదలవుతుంది.

**Automatic release notes:** మీ commit messages Conventional Commits format లో ఉంటే (`feat:`, `fix:`, `chore:`, `docs:`), `git-chglog`, `release-please` లాంటి tools changelog ని తామే రాసేస్తాయి. `release-please` CI లో run అయి, version పెంచి, changelog రాసి ఒక "release PR" పెడుతుంది. దాన్ని merge చేస్తే tag, GitHub release కూడా automatic గా అయిపోతాయి.

**GitHub Releases:** ఇది Git tag కంటే వేరు. Users కి కనిపించే ఒక page. అందులో download చేసుకునే files, release notes ఉంటాయి. కొత్త release వచ్చిందా అని చూసే tools కి కూడా ఇది పనికొస్తుంది.

---

## 11. Git ని Secure గా వాడటం {#11-secure-git-workflows}

> **ఒక్క మాటలో:** ప్రతి commit ఎవరు చేశారో నిరూపించండి, ముఖ్యమైన branches ని కాపాడండి, passwords repository లోకి రానివ్వకండి. ఒకవేళ వచ్చేస్తే, వెంటనే మార్చేయండి.

Git security ని చాలామంది పట్టించుకోరు. కానీ repository లో మీ పూర్తి history ఉంటుంది, పొరపాటున commit అయిన passwords కూడా ఉండొచ్చు. పైగా code push చేయగలిగినవాళ్లు production లో ఏం నడుస్తుందో మార్చగలరు.

**Commit signing:** Git లో మీరు ఏ email పెట్టినా ఒప్పుకుంటుంది (`git config user.email`). అంటే ఎవరైనా మీ CEO పేరుతో commit చేయొచ్చు! Commit ని sign చేస్తే, "ఇది నిజంగా ఆ key ఉన్నవాళ్లే చేశారు" అని prove అవుతుంది. GitHub లో "Verified" అని కనిపిస్తుంది. Protected branches లో signed commits తప్పనిసరి చేస్తే, ప్రతి commit ఎవరిదో తెలుస్తుంది.

GPG key తో sign చేయొచ్చు. ఇంకా సులువుగా, మీరు GitHub కి ఇప్పటికే వాడుతున్న **SSH key** తో చేయొచ్చు:

```bash
# Option A: sign with an SSH key (Git 2.34+); add the same key to GitHub as a "Signing key"
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub

# Option B: sign with a GPG key
git config --global user.signingkey YOUR_GPG_KEY_ID

# Either way: sign every commit and tag by default
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

**Protected branches:** GitHub, GitLab లో ఒక branch కి rules పెట్టొచ్చు: force push చేయకూడదు, review లేకుండా merge కాకూడదు, CI pass అవ్వాలి, commits sign అయి ఉండాలి. Main, release branches కి ఇది తప్పకుండా పెట్టండి. Production repository లో admins తో సహా ఎవరూ నేరుగా main కి push చేయకూడదు.

**Secrets పట్టుకోవడం:** API keys, database passwords పొరపాటున commit అవ్వడం వల్ల చాలా security సమస్యలు వస్తాయి. detect-secrets, truffleHog లాంటి tools ని pre-commit hook లో పెడితే commit కి ముందే పట్టుకుంటాయి. Server వైపు `pre-receive` hooks లేదా GitHub secret scanning రెండో కాపలా. రెండూ 100% కాదు, కానీ కలిసి చాలావరకు ఆపేస్తాయి.

**Secret commit అయిపోతే ఏం చేయాలి?** తర్వాత commit లో తీసేసినా సరే, అది **అందరికీ తెలిసిపోయినట్టే** అనుకోండి. పాత commit లో అది ఇంకా కనిపిస్తుంది. **వెంటనే** దాన్ని మార్చేయండి: కొత్త API key తీసుకోండి, password మార్చండి. తర్వాత కావాలంటే `git filter-repo` (పాత `git filter-branch` బదులు ఇప్పుడు ఇదే వాడమంటారు) లేదా BFG Repo Cleaner తో history నుంచి తీసేసి, అన్ని branches ని force-push చేయొచ్చు. ఇది అందరి పనికీ అడ్డం వస్తుంది. Key మార్చేశాక చాలాసార్లు ఇది అవసరం లేదు, కానీ compliance rules కోసం కొన్నిసార్లు చేయాల్సి వస్తుంది.

**Access control:** ఎవరికి ఎంత అవసరమో అంతే ఇవ్వండి. Developers feature branches కి push చేయొచ్చు, main కి నేరుగా కాదు. Deploy చేసే pipeline కి repository లో రాసే permission అవసరం లేదు. CI/CD కి ఒకరి personal access token కాకుండా, ఒకే repository కి పనిచేసే **deploy key** వాడండి. ఎవరికి access ఉందో అప్పుడప్పుడు చూడండి, కంపెనీ వదిలి వెళ్లినవాళ్ల access వెంటనే తీసేయండి.

---

## ADVANCED CI/CD ENGINEERING {#advanced-cicd-engineering}

---

## 12. CI/CD Architecture & Pipeline Design {#12-cicd-architecture--pipeline-design}

> **ఒక్క మాటలో:** **CI** ప్రతి మార్పుని automatic గా check చేస్తుంది. **CD** check అయినదాన్ని users కి చేరుస్తుంది. మంచి pipeline లో fast గా, చవకగా అయ్యే checks ముందు ఉంటాయి.

Code మారిన దగ్గర నుంచి production కి వెళ్లేదాకా దారి మొత్తాన్ని automatic చేయడమే CI/CD. CI ప్రతి మార్పునీ build చేసి, test చేసి, సమస్యలని తొందరగా పట్టుకుంటుంది. CD, check అయిన మార్పులని production కి తీసుకెళ్తుంది. రెండూ ఉంటే deploy చేయడం fast, safe అవుతుంది.

ముందు మూడు పదాల తేడా తెలుసుకుందాం:

- **Continuous Integration**: ప్రతి code మార్పు automatic గా build అయి, test అవుతుంది. సమస్య తొందరగా తెలిస్తే సరిచేయడం సులువు.
- **Continuous Delivery**: Software ఎప్పుడూ deploy చేయడానికి రెడీగా ఉంటుంది. కానీ deploy button **మనిషి** నొక్కుతారు.
- **Continuous Deployment**: ఇంకో అడుగు ముందుకు. Checks అన్నీ pass అయితే, **మనిషి లేకుండానే** production కి వెళ్లిపోతుంది.

మంచి engineering teams కనీసం Continuous Delivery చేస్తాయి. అంత critical కాని services కి Continuous Deployment చేస్తాయి.

**మంచి pipeline కి ఉండాల్సిన లక్షణాలు:**

**తొందరగా జవాబు ఇవ్వాలి.** Developers CI ని పట్టించుకోకపోవడానికి ముఖ్య కారణం, అది slow గా ఉండటం. 45 నిమిషాలు పడితే, వాళ్లు వేరే పనిలో పడిపోతారు, తిరిగొచ్చేసరికి అసలు ఏం చేశారో మర్చిపోతారు. అందుకే fast గా అయ్యేవి, తరచుగా fail అయ్యేవి ముందు పెట్టండి: linting, type checking (కొన్ని seconds), తర్వాత unit tests (కొన్ని నిమిషాలు), తర్వాత integration tests, చివర్లో end-to-end tests. Common సమస్యలు 2-3 నిమిషాల్లో తెలిసిపోవాలి.

**తొందరగా ఆగిపోవాలి (fail fast).** చిన్న check fail అయితే, పెద్ద పనులు మొదలుపెట్టొద్దు. Linting fail అయితే Docker image build ఎందుకు? Unit tests fail అయితే integration tests ఎందుకు?

**ప్రతిసారీ ఒకే result రావాలి.** Tool versions fix చేయండి, lock files వాడండి, ప్రతిసారీ ఒకేలాంటి environment లో build చేయండి. `latest` వాడితే, ఒక రోజు ఆ tool మారి మీ pipeline ఏ కారణం లేకుండా fail అవుతుంది. అది కనిపెట్టడం మహా కష్టం.

**ఒకేసారి చేయగలిగినవి ఒకేసారి చేయాలి.** Python lint, YAML lint, Terraform format, Dockerfile check, వీటికి ఒకదానితో ఒకటి సంబంధం లేదు. అన్నీ parallel గా run చేయండి.

**ఏం జరిగిందో కనిపించాలి.** Stages కి అర్థమయ్యే పేర్లు, చక్కటి logs, save చేసిన artifacts, ఎంత టైమ్ పట్టింది, ఎన్నిసార్లు fail అయింది అనే metrics. రాత్రి 2 గంటలకి fail అయితే, on-call లో ఉన్నవాళ్లు తల పట్టుకోకూడదు.

ML systems కి ఇంకొన్ని stages ఉంటాయి: చిన్న data తో training run చేసి code పనిచేస్తోందా చూడటం, model కనీస metrics దాటిందా చూడటం (evaluation), బాగున్న model ని registry లో పెట్టడం, ఒక్కో environment లో model deploy చేయడం.

---

## 13. Pipeline as Code {#13-pipeline-as-code}

> **ఒక్క మాటలో:** మీ pipeline repository లో ఒక text file. కాబట్టి మిగతా code లాగే దానికీ history, review, undo ఉంటాయి.

అంటే మీ pipeline కూడా ఒక **code file** గా repository లోనే ఉంటుంది, ఏదో website లో settings నొక్కుతూ చేసింది కాదు. ఇప్పుడు ఇది మామూలే అనిపిస్తుంది. కానీ ఒకప్పుడు Jenkins లో అంతా GUI లోనే చేసేవాళ్లు. ఆ settings server లోనే ఉండేవి. History లేదు, review లేదు, వేరేచోట copy చేయడం కష్టం.

ఇప్పటి tools (GitHub Actions, GitLab CI, CircleCI, Tekton, Argo Workflows) లో pipeline ని YAML file గా repository లో పెడతాం. (Jenkins కూడా ఇప్పుడు `Jenkinsfile` తో ఇలా చేయగలదు.) దీనివల్ల ఎవరు, ఎప్పుడు, ఏం మార్చారో తెలుస్తుంది, PR లో review చేయొచ్చు, ఒక్కో branch కి వేరే pipeline ఉండొచ్చు, వేరే repos కి సులువుగా copy చేయొచ్చు, మీ machine లో try చేయొచ్చు.

Example చూసే ముందు GitHub Actions పదాలు:

| పదం | అర్థం |
|---|---|
| **Workflow** | `.github/workflows/` లో ఒక YAML file. అంటే ఒక పూర్తి pipeline |
| **Trigger** (`on:`) | Pipeline ని మొదలుపెట్టేది: push, pull request, schedule, లేదా మీరు button నొక్కడం |
| **Job** | ఒక కొత్త machine (**runner**) మీద వరుసగా run అయ్యే steps |
| **Step** | ఒక command (`run:`) లేదా రెడీగా ఉన్న ఒక **action** (`uses:`) |
| **Action** | మళ్లీ మళ్లీ వాడుకునేలా pack చేసిన step. ఉదాహరణకి మీ code ని download చేసే `actions/checkout` |

ఒక GitHub Actions workflow file:

```yaml
# .github/workflows/ci.yml
name: CI Pipeline

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4          # download the repository's code
    - uses: actions/setup-python@v5
      with:
        python-version: "3.12"
    - run: pip install ruff mypy
    - run: ruff format --check src/      # formatting
    - run: ruff check src/               # linting
    - run: mypy src/                     # type checking (type hints are covered in Week 2)

  test:
    needs: lint                          # only runs if "lint" succeeded
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-python@v5
      with:
        python-version: "3.12"
    - run: pip install -r requirements.txt
    - run: pytest tests/ --junitxml=test-results.xml
    - uses: actions/upload-artifact@v4
      if: always()                       # upload results even when tests fail
      with:
        name: test-results
        path: test-results.xml
```

**`needs`** అంటే "అది అయ్యాకే ఇది". ఇక్కడ `lint` pass అయితేనే `test` run అవుతుంది. మనం చెప్పుకున్న fail fast ఇదే.

**మంచి అలవాట్లు:** Pipeline files ని అందరికీ తెలిసిన చోట పెట్టండి (GitHub Actions కి `.github/workflows/`, GitLab CI కి `.gitlab-ci.yml`). Jobs కి అర్థమయ్యే పేర్లు పెట్టండి. కష్టమైన logic కి comment రాయండి. App code లాగే దీన్ని కూడా జాగ్రత్తగా review చేయండి. Passwords, internal server పేర్లు file లో రాయకండి, secrets, environment variables వాడండి.

---

## 14. Multi-Stage Pipeline Design {#14-multi-stage-pipeline-design}

> **ఒక్క మాటలో:** Pipeline ని fast steps నుంచి slow steps వరకు విడగొట్టండి. ముందు step fail అయితే అక్కడే ఆగిపోతే టైమ్, డబ్బు మిగులుతాయి.

Pipeline ని వరుసగా వచ్చే stages గా విడదీస్తాం. ముందు stage pass అయితేనే తర్వాతది మొదలవుతుంది. దీనివల్ల pipeline చదవడం సులువు, fail అయిన stage ని మాత్రమే మళ్లీ run చేయొచ్చు, ఎక్కువ ఖర్చయ్యే stages చివర్లోనే వస్తాయి.

ఒక పూర్తి ML CI/CD pipeline ఇలా ఉంటుంది:

**Stage 1: Validate (30-60 seconds).** Fast checks. Formatting (Ruff/Black, Prettier), style (Ruff, ESLint), types (mypy), YAML lint, Dockerfile lint (hadolint), security check (Python కి bandit). ఒక నిమిషంలో developer కి తెలిసిపోతుంది.

**Stage 2: Test (2-10 minutes).** App code కి unit tests, data మార్చే code కి property-based tests, ML pipeline parts కి mock tests. ఇవి network ని కానీ, నిజమైన database ని కానీ వాడకూడదు. అన్నీ mock చేయాలి.

**Stage 3: Build (5-15 minutes).** Docker images build చేయడం, native code compile చేయడం, documentation తయారుచేయడం. Images కి commit SHA తో tag పెట్టడం, vulnerabilities ఉన్నాయా scan చేయడం, sign చేయడం.

**Stage 4: Integration Test (10-30 minutes).** Docker Compose తో కానీ, తాత్కాలిక Kubernetes namespace లో కానీ నిజమైన services start చేసి, నిజమైన database, message queue, feature store తో test చేయడం.

**Stage 5: ML Validation (15-60 minutes).** చిన్న data తో training run చేయడం. Model ని పాత దానితో పోల్చడం. Data schema, features సరిగ్గా ఉన్నాయా చూడటం. Pass అయితే staging model registry లో పెట్టడం. (Week 3 లో CI/CD for Machine Learning page దీన్ని వివరంగా చెప్తుంది.)

**Stage 6: Deploy to Staging (5-10 minutes).** Images ని, model ని staging లో deploy చేసి, smoke tests run చేయడం. ముఖ్యమైన పనులు జరుగుతున్నాయా చూడటం.

**Stage 7: Deploy to Production.** Automatic గా వెళ్లొచ్చు, లేదా ఒకరు approve చేశాక వెళ్లొచ్చు. ముందు కొద్దిమంది users కి పంపి (canary), metrics బాగుంటే అందరికీ.

```text
Validate ──► Test ──► Build ──► Integration ──► ML validation ──► Staging ──► [approval] ──► Production
 ~1 min      ~5 min   ~10 min    ~20 min         ~30 min            ~10 min                   canary
 cheap, fast ─────────────────────────────────────────────────────────────────► slow, expensive
```

Stage 2 లో unit test fail అయితే pipeline అక్కడే ఆగిపోతుంది. Images build అవ్వవు, integration tests run అవ్వవు. డబ్బు, టైమ్ రెండూ మిగులుతాయి.

---

## 15. Matrix Builds & Parallel Execution {#15-matrix-builds--parallel-execution}

> **ఒక్క మాటలో:** Matrix ఒకే test ని చాలా combinations మీద ఒకేసారి run చేస్తుంది. మూడు Python versions, మూడు operating systems అయినా job ని తొమ్మిదిసార్లు రాయక్కర్లేదు.

ఒకే job ని వేరే వేరే settings తో **ఒకేసారి** run చేయడమే matrix build. ఒక్క Python version మీద కాకుండా, మీరు support చేసే అన్ని versions, అన్ని OS ల మీద ఒకేసారి test చేయొచ్చు. టైమ్ మాత్రం ఒక్క test కి పట్టినంతే.

GitHub Actions లో ఇలా రాస్తాం:

```yaml
jobs:
  test:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
        python-version: ["3.11", "3.12", "3.13"]
        exclude:
          - os: windows-latest
            python-version: "3.11"  # Skip this specific combination
      fail-fast: false  # Don't cancel other matrix jobs if one fails

    steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-python@v5
      with:
        python-version: ${{ matrix.python-version }}
    - run: pip install -r requirements.txt
    - run: pytest tests/
```

3 OS × 3 Python versions = 9, అందులో ఒకటి తీసేశాం, కాబట్టి **8 jobs**. Runners సరిపడా ఉంటే అన్నీ ఒకేసారి run అవుతాయి. 8 రెట్లు కాదు, దాదాపు ఒక్క run అంత టైమ్ లోనే అయిపోతుంది.

ML లో ఇది ఎక్కడ పనికొస్తుంది? వేరే వేరే hardware మీద model serving, వేరే database versions తో data pipelines, వేరే PyTorch versions తో training code, వేరే Kubernetes versions తో infrastructure code test చేయడానికి.

**Matrix లేకుండా కూడా parallel:** ఒకదానితో ఒకటి సంబంధం లేని jobs ఎప్పుడూ parallel గా ఉండాలి. Python lint, Terraform lint వేరు వేరు. వేరే services కి Docker images కూడా ఒకేసారి build చేయొచ్చు. Runners ఖాళీగా ఉంటే చాలా CI systems ఇది default గానే చేస్తాయి.

**మరీ ఎక్కువైనా కష్టమే.** 20 jobs ఒకేసారి ఒకే test database మీద పడితే అది తట్టుకోలేదు. GitHub Actions లో `concurrency` తో ఒక workflow ఒకేసారి ఎన్ని run అవ్వాలో control చేయొచ్చు. Matrix లో `max-parallel` తో ఒకేసారి ఎన్ని jobs అనేది చెప్పొచ్చు.

---

## 16. Reusable Workflows & Composite Actions {#16-reusable-workflows--composite-actions}

> **ఒక్క మాటలో:** Pipeline step ని ఒక్కసారి రాసి అన్నిచోట్లా వాడుకోండి, code లో function లాగా.

Repositories పెరిగేకొద్దీ, అన్నిటిలో అవే steps కనిపిస్తాయి: Python setup, Docker build, push, deploy. Copy-paste చేస్తే మొదట్లో బాగానే ఉంటుంది. కానీ ఒకటి మార్చాలంటే పదుల files లో మార్చాలి.

దీనికి GitHub Actions లో రెండు solutions ఉన్నాయి.

**Composite Action** కొన్ని steps ని కలిపి ఒక action గా చేస్తుంది. ఏ workflow నుంచైనా దాన్ని పిలవొచ్చు, function లాగా values కూడా ఇవ్వొచ్చు.

`.github/actions/build-and-push/action.yml` లో ఒక composite action:

```yaml
name: Build and Push Docker Image
description: Builds a Docker image and pushes to ECR

inputs:
  image-name:
    required: true
    description: Full image name, e.g. 123456789012.dkr.ecr.us-east-1.amazonaws.com/model-server
  role-to-assume:
    required: true
    description: IAM role ARN allowed to push to ECR (assumed via OIDC)
  dockerfile:
    required: false
    default: Dockerfile
    description: Path to Dockerfile
  aws-region:
    required: true
    description: AWS region for ECR

outputs:
  image-uri:
    description: Full ECR image URI with digest
    value: ${{ steps.push.outputs.image-uri }}

runs:
  using: composite
  steps:
  - name: Configure AWS credentials
    uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: ${{ inputs.role-to-assume }}
      aws-region: ${{ inputs.aws-region }}

  - name: Login to ECR
    uses: aws-actions/amazon-ecr-login@v2

  - name: Build image
    shell: bash
    run: |
      docker build -f ${{ inputs.dockerfile }} \
        -t ${{ inputs.image-name }}:${{ github.sha }} .

  - name: Push and get digest
    id: push
    shell: bash
    run: |
      docker push ${{ inputs.image-name }}:${{ github.sha }}
      DIGEST=$(docker inspect --format='{{index .RepoDigests 0}}' \
        ${{ inputs.image-name }}:${{ github.sha }})
      echo "image-uri=$DIGEST" >> $GITHUB_OUTPUT
```

దీన్ని ఇలా వాడతాం (పిలిచే job లో `permissions: id-token: write` కూడా ఉండాలి. అది ఎందుకో section 18 లో OIDC దగ్గర చూద్దాం):

```yaml
- uses: ./.github/actions/build-and-push
  with:
    image-name: 123456789012.dkr.ecr.us-east-1.amazonaws.com/model-server
    role-to-assume: ${{ vars.ECR_PUSH_ROLE }}
    aws-region: us-east-1
```

**Reusable Workflow** అంటే పూర్తి workflow file నే వేరే workflow నుంచి పిలవడం. మొత్తం stage ని చాలా repositories లో వాడుకోవచ్చు:

```yaml
# .github/workflows/reusable-deploy.yml
on:
  workflow_call:
    inputs:
      environment:
        required: true
        type: string
      image-tag:
        required: true
        type: string
    secrets:
      kube-config:
        required: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: ${{ inputs.environment }}
    steps:
    - name: Write kubeconfig
      run: |
        mkdir -p ~/.kube
        echo "${{ secrets.kube-config }}" > ~/.kube/config
        chmod 600 ~/.kube/config

    - name: Deploy to Kubernetes
      run: |
        kubectl set image deployment/model-server \
          model-server=myregistry/model-server:${{ inputs.image-tag }}
        kubectl rollout status deployment/model-server --timeout=5m
```

వేరే workflow నుంచి ఇలా పిలుస్తాం:

```yaml
deploy-staging:
  uses: myorg/.github/.github/workflows/reusable-deploy.yml@main
  with:
    environment: staging
    image-tag: ${{ github.sha }}
  secrets:
    kube-config: ${{ secrets.STAGING_KUBE_CONFIG }}
```

వీటిని మీ organization లో `.github` అనే repository లో పెడితే, అన్ని repositories వాడుకోవచ్చు. అక్కడ మార్చి, మిగతా చోట్ల reference ని update చేస్తే అందరికీ కొత్తది వస్తుంది.

| | Composite action | Reusable workflow |
|---|---|---|
| **ఏం మళ్లీ వాడతాం?** | కొన్ని **steps** | ఒకటి లేదా ఎక్కువ పూర్తి **jobs** |
| **ఎలా పిలుస్తాం?** | Step లోపల `uses:` | Job level లో `uses:` |
| **సొంత runner, environment ఉంటుందా?** | లేదు (పిలిచిన job లోనే run అవుతుంది) | ఉంటుంది |
| **దేనికి బాగుంటుంది?** | "Python setup చేసి packages install చెయ్", "image build చేసి push చెయ్" | "మా standard deploy job, approvals తో" |

---

## 17. Environment-Based Deployments {#17-environment-based-deployments}

> **ఒక్క మాటలో:** Development, staging, production కి ఒక్కోదానికి సొంత secrets, సొంత rules. Production కి ముందు ఒక మనిషి "సరే" చెప్పాలని పెట్టొచ్చు.

Code production కి వెళ్లేలోపు దాటే మెట్లనే environments అంటాం: development, staging, production. ఒక్కోదానికి సొంత infrastructure, సొంత secrets, సొంత approval rules, సొంత deploy పద్ధతి ఉంటాయి.

GitHub Actions లో environments కి rules నేరుగా పెట్టొచ్చు:

```yaml
deploy-production:
  needs: [deploy-staging, integration-tests]
  runs-on: ubuntu-latest
  environment:
    name: production
    url: https://api.company.com
  steps:
  - name: Deploy to production
    run: kubectl apply -f k8s/production/
```

GitHub లో Settings → Environments కి వెళ్లి `production` కి ఇవి పెట్టొచ్చు:

- **Required reviewers**: వీళ్లు approve చేస్తేనే job మొదలవుతుంది.
- **Wait timer**: ఇంత సేపు ఆగాకే production కి వెళ్లాలి.
- **Branch rules**: main నుంచి మాత్రమే production కి deploy అవ్వాలి.
- **Environment secrets**: ఈ environment కి మాత్రమే కనిపించే secrets.

Workflow ఆ job దగ్గరికి రాగానే ఆగిపోతుంది. Reviewers కి notification వెళ్తుంది. ఏ PR నుంచి వచ్చింది, tests pass అయ్యాయా అని చూసి Approve లేదా Reject నొక్కుతారు. Production కి ఇలా ఒక మనిషి check చాలా ముఖ్యం.

**ఒకే code, వేరే settings:** ప్రతి environment కి వేరే database URL, వేరే API keys కావాలి. `DATABASE_URL` అనే ఒకే పేరుతో `staging` లో staging URL, `production` లో production URL పెట్టొచ్చు. Workflow code మారదు. ఏ environment అయితే దాని value వస్తుంది.

**Deployment history:** ఒక environment కి deploy చేసిన ప్రతిసారీ GitHub record చేస్తుంది. ఏ commit, ఏ PR, ఎప్పుడు వెళ్లిందో repository లో "Deployments" దగ్గర కనిపిస్తుంది.

---

## 18. CI/CD లో Secrets Management {#18-secrets-management-in-cicd}

> **ఒక్క మాటలో:** Pipeline file లో password ఎప్పుడూ రాయకండి. Platform secret store వాడండి. ఇంకా మంచిది OIDC: permanent key బదులు, job కి కాసేపే పనిచేసే pass ఇస్తుంది.

Pipeline కి పని చేయడానికి చాలా keys కావాలి: cloud credentials, image push చేయడానికి registry password, Kubernetes access, database password, API tokens. వీటిని safe గా చూసుకోవడం CI/CD security లో చాలా ముఖ్యమైన విషయం.

**Pipeline file లో ఎప్పుడూ secrets రాయకండి.** "ఇప్పటికి పెడదాం, తర్వాత తీసేద్దాం" అనిపిస్తుంది. కానీ ఆ file Git లోకి వెళ్తుంది, repository చూడగలిగే అందరికీ కనిపిస్తుంది. తర్వాత తీసేసినా history లో ఎప్పటికీ ఉంటుంది. మీ CI/CD tool ఇచ్చే secret storage నే వాడండి.

**Platform secrets:** GitHub Actions Secrets, GitLab CI Variables, CircleCI Contexts లో secrets encrypt అయి ఉంటాయి. Job run అయ్యేటప్పుడు environment variables గా వస్తాయి. Logs లో కనిపించవు, forks నుంచి వచ్చే PRs కి అందవు, ఒక environment కి మాత్రమే పరిమితం చేయొచ్చు.

```yaml
steps:
- name: Notify Slack
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}   # injected as an environment variable
  run: |
    curl -X POST -H 'Content-Type: application/json' \
      -d '{"text": "Deployment started"}' "$SLACK_WEBHOOK_URL"
```

పొరపాటున ఒక step secret ని print చేసినా, GitHub దాన్ని `***` గా చూపిస్తుంది. కానీ దీన్నే నమ్ముకోకండి. Secret రూపం మారితే (ఉదాహరణకి base64 లోకి మారిస్తే) అది పట్టుకోలేకపోవచ్చు.

**OIDC: అసలు key నే లేకుండా చేయడం.** Cloud కి deploy చేయడానికి అన్నిటికంటే safe దారి ఇది. ఎక్కడా permanent key ఉండదు. GitHub Actions, GitLab CI, CircleCI అన్నీ support చేస్తాయి. ఎలా పనిచేస్తుందంటే: మీ cloud (AWS, GCP, Azure), "ఈ CI system చెప్పేది నమ్ముతాను" అని ముందే setup చేసి ఉంటుంది. Job run అయ్యేటప్పుడు కొద్దిసేపు పనిచేసే ఒక token తీసుకుని cloud కి చూపిస్తుంది. Cloud దానికి తాత్కాలిక credentials ఇస్తుంది. కాసేపటికి అవి పనిచేయవు. దొంగిలించడానికి key లేదు, మార్చాల్సిన key కూడా లేదు.

```yaml
permissions:
  id-token: write      # allow the job to request an OIDC token
  contents: read

steps:
- name: Configure AWS credentials via OIDC
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::123456789012:role/GitHubActionsDeployRole
    aws-region: us-east-1
```

ఇలా అనుకోండి. Static access key అంటే పనివాళ్లకి ఇచ్చిన **ఇంటి తాళం copy** లాంటిది. మీరు తాళం మార్చేదాకా ఎప్పుడైనా తెరుచుకుంటుంది. OIDC అంటే **hotel key card** లాంటిది. ID చూపిస్తే ఇస్తారు, ఒక్క room కే పనిచేస్తుంది, check-out అవ్వగానే ఆగిపోతుంది.

Job సరైన repository నుంచి, సరైన branch నుంచి వచ్చిందా అని AWS check చేస్తుంది (IAM role లో trust policy అంటారు). వేరే repository నుంచి వస్తే లోపలికి రానివ్వదు.

**Vault:** HashiCorp Vault వాడే కంపెనీల్లో (Week 5 లో చూస్తాం) CI job తన OIDC identity తో Vault కి login అయి, కావాల్సినప్పుడు secret తీసుకుంటుంది. CI platform లో secrets అసలు ఉండవు.

**Rotation:** CI secrets ని అప్పుడప్పుడు మారుస్తూ ఉండాలి. OIDC వాడితే ఆ పనే లేదు. తప్పక permanent secret పెట్టాల్సి వస్తే, ఎన్ని రోజులకి మార్చాలో ఒక schedule పెట్టుకోండి, కుదిరితే automatic చేయండి.

---

## 19. Dependency Caching {#19-dependency-caching-strategies}

> **ఒక్క మాటలో:** ప్రతి run కి అవే packages మళ్లీ download చేయకండి. ఒకసారి దాచి, requirements file మారేదాకా వాటినే వాడండి.

CI లో చాలాసార్లు ఎక్కువ టైమ్ తినేది packages install చేయడమే. CUDA తో PyTorch install అవ్వడానికి 5-10 నిమిషాలు పట్టొచ్చు. ఏమీ మారకపోయినా ప్రతిసారీ ఇదే చేయడం waste.

**Caching** అంటే ఒకసారి download చేసినవి దాచిపెట్టి, తర్వాత runs లో వాడుకోవడం. నిమిషాల పని seconds లో అవుతుంది.

ఇందులో ముఖ్యమైనది **cache key**. దాన్ని బట్టే పాత cache వాడాలా, కొత్తగా download చేయాలా అనేది తెలుస్తుంది. Python కి మంచి key అంటే requirements file hash. `requirements.txt` మారితే hash మారుతుంది, కొత్తగా download అవుతుంది. మారకపోతే అదే hash, దాచిపెట్టినవి వచ్చేస్తాయి.

```yaml
- name: Cache Python dependencies
  uses: actions/cache@v4
  id: pip-cache
  with:
    path: ~/.cache/pip
    key: ${{ runner.os }}-pip-${{ hashFiles('requirements.txt', 'requirements-dev.txt') }}
    restore-keys: |
      ${{ runner.os }}-pip-

- name: Install dependencies
  run: pip install -r requirements.txt -r requirements-dev.txt   # fast when the cache is warm
```

ఇక్కడ ఒకటి గమనించండి. `~/.cache/pip` లో **download చేసిన** files ఉంటాయి, install చేసినవి కాదు. కాబట్టి `pip install` ప్రతిసారీ run చేయాలి, download మాత్రం అవసరం ఉండదు. (Install కూడా skip చేయాలంటే virtualenv folder నే cache చేయాలి.) ఇంకా సులువుగా కావాలంటే, `actions/setup-python@v5` లో `cache: pip` అని పెడితే అదే చూసుకుంటుంది.

`restore-keys` అంటే plan B. సరిగ్గా అదే key దొరకకపోతే, దగ్గరగా ఉన్న latest cache ని తెస్తుంది. చాలా packages అందులో ఉంటాయి కాబట్టి, మొదటి నుంచి download చేయడం కంటే fast.

**Docker layer caching:** Docker builds కి కూడా cache ఉంటుంది. BuildKit లో ఆ cache ని registry లోనే పెట్టొచ్చు:

```bash
docker buildx build \
  --cache-from type=registry,ref=myregistry/model-server:buildcache \
  --cache-to type=registry,ref=myregistry/model-server:buildcache,mode=max \
  -t myregistry/model-server:$SHA \
  .
```

మారని layers ని మళ్లీ build చేయకుండా registry నుంచి తెచ్చుకుంటుంది. Builds చాలా fast అవుతాయి.

**Cache పాతదైతే?** ఇది caching లో అన్నిటికంటే కష్టమైన ప్రశ్న. File hash తో key పెడితే సమస్య ఉండదు. Branch పేరు, date లాంటి వాటితో పెడితే అప్పుడప్పుడు చేత్తో clear చేయాలి. కొన్ని teams key లో ఒక version number పెడతాయి (ఉదాహరణకి `v1-pip-...`). Cache clear చేయాలంటే `v2` చేస్తే చాలు.

---

## 20. Artifact Management {#20-artifact-management}

> **ఒక్క మాటలో:** Pipeline తయారుచేసి దాచుకోవాలనుకునే ఏ file అయినా artifact: test report, package, image. ఏ commit నుంచి వచ్చిందో తెలిసేలా పేరు పెట్టండి.

Pipeline తయారుచేసే వస్తువులనే **artifacts** అంటారు: test reports, build అయిన files, Docker images, trained models, Terraform plans, coverage reports. వీటిని తర్వాత stage కి ఇవ్వాలన్నా, తర్వాత చూడాలన్నా ఎక్కడో దాచాలి.

**CI platform లో:** GitHub Actions, GitLab CI, CircleCI లో artifact storage ఉంటుంది. Job చివర్లో upload చేస్తే, మీరు చెప్పినన్ని రోజులు (మామూలుగా 7-90) ఉంటుంది. ఒక job తయారుచేసింది, తర్వాత job download చేసుకోవచ్చు. Jobs వేరే machines మీద run అవుతాయి కాబట్టి ఇది ముఖ్యం.

```yaml
build:
  runs-on: ubuntu-latest
  steps:
  - uses: actions/checkout@v4
  - name: Build application
    run: pip install build && python -m build
  - name: Upload build artifacts
    uses: actions/upload-artifact@v4
    with:
      name: dist-packages
      path: dist/
      retention-days: 7

deploy:
  needs: build
  runs-on: ubuntu-latest
  steps:
  - name: Download build artifacts
    uses: actions/download-artifact@v4
    with:
      name: dist-packages
      path: dist/
  - name: Deploy
    run: ./deploy.sh dist/
```

**పేర్లు:** చూడగానే అర్థమయ్యే పేరు పెట్టండి. Commit SHA, version, లేదా run ID అందులో ఉండాలి. `build.tar.gz` కంటే `model-server-v2.4.1-linux-amd64.tar.gz` చాలా మంచిది.

**ఎక్కువ కాలం ఉండాల్సినవి:** వాటికి సరైన registry వాడండి. Docker images కి container registry (Amazon ECR, Google Artifact Registry), Python packages కి private PyPI (Artifactory, AWS CodeArtifact), Helm charts కి chart repository, Terraform modules కి Terraform registry లేదా S3, ML models కి model registry (MLflow, Weights & Biases). Model registry ని Week 3 లో వాడతాం.

**Provenance (ఇది ఎక్కడి నుంచి వచ్చింది?):** Security కి, debugging కి ఇది చాలా ముఖ్యం. ప్రతి artifact ఏ commit నుంచి, ఏ pipeline run లో వచ్చిందో కనిపెట్టగలగాలి. SBOM (లోపల ఏమేం ఉన్నాయనే list), SLSA provenance, build logs ని artifact తో పాటు ఉంచితే, code నుంచి deploy దాకా మొత్తం దారి కనిపిస్తుంది.

---

## 21. Docker Build & Push Automation {#21-docker-build--push-automation}

> **ఒక్క మాటలో:** `main` లోకి ప్రతి merge తో image build అవ్వాలి, commit పేరు పడాలి, security scan, sign జరగాలి. ఇవన్నీ చేత్తో కాకుండా automatic గా.

Containers వాడే ప్రతి team కి ఇది కావాలి. Code మారగానే image automatic గా build అయి, version పడి, scan అయి, sign అయి registry కి వెళ్లాలి.

పూర్తి workflow ఇది:

```yaml
name: Build and Push

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  id-token: write  # For OIDC
  contents: read
  security-events: write  # For Sarif upload

jobs:
  build-push:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4

    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v3

    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v4
      with:
        role-to-assume: ${{ secrets.ECR_PUSH_ROLE }}
        aws-region: us-east-1

    - name: Login to ECR
      id: ecr-login
      uses: aws-actions/amazon-ecr-login@v2

    - name: Extract metadata
      id: meta
      uses: docker/metadata-action@v5
      with:
        images: ${{ steps.ecr-login.outputs.registry }}/model-server
        tags: |
          type=sha,format=long,prefix=sha-   # the full commit SHA, so later steps can find this tag
          type=semver,pattern={{version}}
          type=ref,event=branch

    - name: Build and push
      id: build
      uses: docker/build-push-action@v6
      with:
        context: .
        push: ${{ github.event_name != 'pull_request' }}
        tags: ${{ steps.meta.outputs.tags }}
        labels: ${{ steps.meta.outputs.labels }}
        cache-from: type=gha
        cache-to: type=gha,mode=max
        provenance: true
        sbom: true

    - name: Scan image
      if: github.event_name != 'pull_request'   # on PRs the image isn't pushed, so there's nothing to pull
      uses: aquasecurity/trivy-action@v0.36.0   # pin a release, never @master (see section 26)
      with:
        image-ref: ${{ steps.ecr-login.outputs.registry }}/model-server:sha-${{ github.sha }}
        format: sarif
        output: trivy-results.sarif
        severity: CRITICAL,HIGH
        exit-code: 1

    - name: Upload scan results
      if: always() && github.event_name != 'pull_request'   # upload even if the scan found problems
      uses: github/codeql-action/upload-sarif@v3
      with:
        sarif_file: trivy-results.sarif

    - name: Install cosign
      if: github.event_name != 'pull_request'
      uses: sigstore/cosign-installer@v3

    - name: Sign image
      if: github.event_name != 'pull_request'
      run: |
        cosign sign --yes \
          ${{ steps.ecr-login.outputs.registry }}/model-server@${{ steps.build.outputs.digest }}
```

ఒకే pipeline లో ఇవన్నీ అవుతున్నాయి: cache తో build, రకరకాల tags తో push, SBOM, provenance తయారీ, vulnerabilities scan, ఆ result ని GitHub Security కి పంపడం, image ని sign చేయడం. (Scanning, SBOM, signing గురించి తర్వాత page, Docker & Container Security Engineering, వివరంగా చెప్తుంది.)

> **Scan ముందా, push ముందా?** ఇక్కడ ముందు push అయి, తర్వాత scan అవుతుంది. కాబట్టి సమస్య ఉన్న image కూడా registry లో ఉండొచ్చు. కానీ scan pass అయితేనే sign అవుతుంది కాబట్టి అది **sign లేకుండా** ఉంటుంది. ఇంకా strict గా కావాలంటే `load: true` తో build చేసి, మీ దగ్గరే scan చేసి, pass అయితేనే push చేయండి. ఏ పద్ధతి అయినా, cluster మాత్రం sign అయిన images నే ఒప్పుకోవాలి.

**PR లో** image build అవుతుంది కానీ push అవ్వదు (`push: ${{ github.event_name != 'pull_request' }}`). Dockerfile సరిగ్గా ఉందో లేదో తెలుస్తుంది, registry లో చెత్త పడదు.

**Main లోకి merge అయ్యాక** image build అయి, commit SHA tag తో push అయి, scan, sign అవుతుంది. ప్రతి commit కి తనదైన image ఉంటుంది.

---

## 22. Infrastructure Deployment Automation {#22-infrastructure-deployment-automation}

> **ఒక్క మాటలో:** ముందు plan చూపించండి, ఒక మనిషి ఒప్పుకోవాలి, తర్వాత సరిగ్గా ఆ plan నే apply చేయండి.

Terraform apply చేయడం, Helm charts deploy చేయడం, Kubernetes files update చేయడం కూడా automatic అవ్వాలి. చేత్తో చేస్తే slow, తప్పులు జరుగుతాయి, ఎవరు ఏం చేశారో record ఉండదు.

**CI/CD లో Terraform:**

```yaml
terraform-plan:
  runs-on: ubuntu-latest
  steps:
  - uses: actions/checkout@v4
  - uses: hashicorp/setup-terraform@v3
    with:
      terraform_version: 1.10.5

  - name: Configure AWS credentials
    uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: ${{ secrets.TF_PLAN_ROLE }}
      aws-region: us-east-1

  - name: Terraform init
    working-directory: infrastructure/environments/staging
    run: terraform init

  - name: Terraform plan
    working-directory: infrastructure/environments/staging
    run: terraform plan -out=plan.tfplan

  - name: Upload plan
    uses: actions/upload-artifact@v4
    with:
      name: terraform-plan
      path: infrastructure/environments/staging/plan.tfplan
      retention-days: 1    # plan files can contain sensitive values; don't keep them around

terraform-apply:
  needs: terraform-plan
  environment: staging  # Requires approval (configured in the repository's Environments settings)
  runs-on: ubuntu-latest
  steps:
  - uses: actions/checkout@v4
  - uses: hashicorp/setup-terraform@v3
    with:
      terraform_version: 1.10.5          # must match the version that created the plan

  - name: Configure AWS credentials
    uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: ${{ secrets.TF_APPLY_ROLE }}   # a separate role with write permissions
      aws-region: us-east-1

  - name: Download plan
    uses: actions/download-artifact@v4
    with:
      name: terraform-plan
      path: infrastructure/environments/staging/

  - name: Terraform init and apply
    working-directory: infrastructure/environments/staging
    run: |
      terraform init            # every new runner must set up providers and the backend again
      terraform apply plan.tfplan
```

ఇక్కడ **plan** (ఏం మారుతుందో చూపించు), **apply** (నిజంగా మార్చు) అని రెండు jobs ఉన్నాయి. మధ్యలో ఒక మనిషి approve చేయాలి. Plan job తయారుచేసిన file నే apply job వాడుతుంది. కాబట్టి మీరు చూసి ఒప్పుకున్నదే జరుగుతుంది, ఇంకేదీ కాదు. (Terraform ని Week 4 లో వివరంగా నేర్చుకుంటాం.)

**GitOps పద్ధతి:** Kubernetes apps కి pipeline నేరుగా deploy చేయడం కంటే ఇది చాలాసార్లు మంచిది (Argo CD లేదా Flux, Week 4 లో). Pipeline ఒక Git repository లో image tag మాత్రమే మారుస్తుంది. Cluster లోపల ఉన్న ArgoCD ఆ మార్పు చూసి deploy చేస్తుంది. దీనివల్ల pipeline కి Kubernetes credentials ఇవ్వాల్సిన అవసరమే లేదు.

```yaml
update-deployment:
  needs: build-push
  runs-on: ubuntu-latest
  steps:
  - name: Checkout GitOps repo
    uses: actions/checkout@v4
    with:
      repository: myorg/gitops-config
      token: ${{ secrets.GITOPS_PAT }}

  - name: Update image tag
    run: |
      sed -i 's|image: myregistry/model-server:.*|image: myregistry/model-server:sha-${{ github.sha }}|' \
        environments/staging/model-server/deployment.yaml

  - name: Commit and push
    run: |
      git config user.email "ci@company.com"
      git config user.name "CI Bot"
      git add -A
      git commit -m "Update model-server to sha-${{ github.sha }}"
      git push
```

ఈ commit ని ArgoCD చూసి, cluster ని అలాగే మారుస్తుంది.

---

## 23. Automatic Versioning & Release Pipelines {#23-automated-versioning--release-pipelines}

> **ఒక్క మాటలో:** Commit messages ఒక పద్ధతిలో (`fix:`, `feat:`) రాస్తే, తర్వాత version number, release notes ఒక tool తనే చూసుకుంటుంది.

ఒక developer చేత్తో version మార్చి, tag పెట్టి, release notes రాస్తే, ఒక్కోసారి ఒక్కోలా ఉంటుంది, ఎక్కువ releases ఉంటే కుదరదు. దీన్ని commit history చూసి automatic గా చేయొచ్చు.

**Conventional Commits** దీనికి పునాది. Team అంతా commit messages ని ఒకే format లో రాస్తే (`feat:`, `fix:`, `chore:`, `docs:`, `feat!:`), తర్వాత version ఏంటో tool కనిపెట్టేస్తుంది. `feat:` ఉంటే minor పెరుగుతుంది. `fix:` ఉంటే patch పెరుగుతుంది. `!` ఉన్నా, కింద `BREAKING CHANGE:` అని రాసినా major పెరుగుతుంది.

```text
feat: add batch prediction endpoint            → 1.4.0 becomes 1.5.0
fix: handle empty input in /predict            → 1.4.0 becomes 1.4.1
feat!: remove deprecated /v1/predict endpoint  → 1.4.0 becomes 2.0.0
```

**Release Please** (Google ది) release పని మొత్తాన్ని GitHub Action గా చేస్తుంది:

```yaml
release-please:
  runs-on: ubuntu-latest
  if: github.ref == 'refs/heads/main'
  permissions:
    contents: write         # create the tag and the release
    pull-requests: write    # open the Release PR
  steps:
  - uses: googleapis/release-please-action@v4   # the action moved here from google-github-actions/
    with:
      release-type: python
```

Main లోకి merge అయ్యాక ఇది run అవుతుంది. చివరి release తర్వాత వచ్చిన commits చూసి, version ఎంత పెంచాలో కనిపెట్టి, version files, CHANGELOG.md మార్చి, ఒక "Release PR" పెడుతుంది. మీరు అది merge చేస్తే Git tag, GitHub Release automatic గా వచ్చేస్తాయి.

Changelog కూడా commit messages నుంచే వస్తుంది. `feat:` అన్నీ "Features" కింద, `fix:` అన్నీ "Bug Fixes" కింద, breaking changes ప్రత్యేకంగా కనిపిస్తాయి.

**Semantic Release** కూడా ఇదే పని చేసే ఇంకో popular tool. వేరే వేరే languages కి plugins ఉన్నాయి:

```yaml
# .releaserc.yml
branches:
  - main
plugins:
  - "@semantic-release/commit-analyzer"
  - "@semantic-release/release-notes-generator"
  - "@semantic-release/changelog"
  - "@semantic-release/github"
  - "@semantic-release/git"
```

**Version అన్ని చోట్లా మారాలి:** Release అయినప్పుడు Python `pyproject.toml`, Docker image tags, Helm chart version, Kubernetes labels అన్నిటిలో అదే version ఉండాలి. Tag పడగానే మొదలయ్యే jobs తో ఇది automatic గా చేయొచ్చు.

---

## 24. Blue-Green & Canary Deployment Automation {#24-blue-green--canary-deployment-automation}

> **ఒక్క మాటలో:** Blue-green అందరినీ ఒకేసారి కొత్త version కి మారుస్తుంది, పాతది పక్కనే రెడీగా ఉంటుంది. Canary ముందు కొద్దిమంది users కి ఇచ్చి చూస్తుంది.

**Blue-green** లో రెండు ఒకేలాంటి environments ఉంటాయి. Users "blue" వాడుతుంటారు, కొత్త version "green" లోకి వెళ్తుంది. Green బాగుందని తేలాక traffic మొత్తం ఒకేసారి అటు మారుస్తాం. తేడా వస్తే అంతే fast గా వెనక్కి మార్చొచ్చు. **Canary** లో ముందు కొద్దిమందికి (ఉదాహరణకి 5%) మాత్రమే కొత్త version వెళ్తుంది. Metrics బాగుంటేనే పెంచుతాం. Week 5 లో వీటిని లోతుగా చూస్తాం. ఇక్కడ pipeline లో వీటిని automatic ఎలా చేయాలో చూద్దాం.

**Kubernetes తో Blue-Green:**

```yaml
blue-green-deploy:
  runs-on: ubuntu-latest
  environment: production
  env:
    NS: production
  steps:
  - uses: actions/checkout@v4            # the test scripts live in the repository

  - name: Find the idle slot
    run: |
      # The main service's selector tells us which slot serves users right now
      LIVE=$(kubectl get svc model-server -n $NS -o jsonpath='{.spec.selector.slot}')
      if [ "$LIVE" = "blue" ]; then IDLE=green; else IDLE=blue; fi
      echo "LIVE=$LIVE" >> "$GITHUB_ENV"
      echo "IDLE=$IDLE" >> "$GITHUB_ENV"

  - name: Deploy the new version to the idle slot
    run: |
      kubectl set image deployment/model-server-$IDLE \
        model-server=myregistry/model-server:${{ github.sha }} -n $NS
      kubectl rollout status deployment/model-server-$IDLE -n $NS --timeout=10m

  - name: Run smoke tests against the idle slot
    run: |
      IDLE_IP=$(kubectl get svc model-server-$IDLE -n $NS -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
      python tests/smoke_test.py --host "$IDLE_IP"

  - name: Switch traffic
    run: |
      kubectl patch service model-server -n $NS \
        -p "{\"spec\":{\"selector\":{\"slot\":\"$IDLE\"}}}"

  - name: Validate, and switch back if it fails
    run: |
      sleep 60
      if ! python tests/production_validation.py; then
        kubectl patch service model-server -n $NS \
          -p "{\"spec\":{\"selector\":{\"slot\":\"$LIVE\"}}}"
        exit 1
      fi
```

రెండు slots వంతులు మారుతూ ఉంటాయి. ఈసారి green live అయితే, తర్వాత release blue లోకి వెళ్తుంది. పాత slot లో ముందు version అలాగే ఉంటుంది, అందుకే వెనక్కి వెళ్లాలంటే ఒక్క switch చాలు. (Cluster లోకి login అయ్యే step ని ఇక్కడ చూపించలేదు, example చిన్నగా ఉండాలని.)

**Argo Rollouts తో Canary:**

```yaml
canary-deploy:
  runs-on: ubuntu-latest
  steps:
  - name: Update rollout image
    run: |
      kubectl argo rollouts set image model-server \
        model-server=myregistry/model-server:${{ github.sha }}

  - name: Monitor rollout
    run: |
      kubectl argo rollouts status model-server --timeout=30m
```

Argo Rollouts మిగతాదంతా చూసుకుంటుంది. Errors, latency హద్దుల్లో ఉన్నంతసేపు 5% → 20% → 50% → 100% అని పెంచుతుంది. హద్దు దాటితే తనే వెనక్కి తీసుకెళ్తుంది. Pipeline పని image మార్చి, ఏం జరుగుతుందో చూడటమే.

---

## 25. Rollback Strategies {#25-rollback-strategies}

> **ఒక్క మాటలో:** ముందుకి వెళ్లే **ముందే**, వెనక్కి ఎలా రావాలో ప్లాన్ చేసుకోండి. Errors పెరిగితే pipeline తనే వెనక్కి తీసుకెళ్లడం అన్నిటికంటే మంచిది.

Deploy తేడా కొడితే వెనక్కి వెళ్లడమే rollback. మంచి pipeline లో ఇది కంగారుగా చేత్తో చేసే పని కాదు. Metrics చూసి తనంతట తానే జరిగిపోతుంది.

**Automatic rollback:** Deploy అయ్యాక కొంతసేపు ముఖ్యమైన metrics ని గమనించండి:

```yaml
deploy-and-validate:
  runs-on: ubuntu-latest
  steps:
  - name: Deploy new version
    run: kubectl set image deployment/model-server model-server=myregistry/model-server:${{ github.sha }}

  - name: Wait for rollout
    run: kubectl rollout status deployment/model-server --timeout=10m

  - name: Validate deployment health
    run: |
      # Wait 5 minutes, then ask Prometheus for the error RATIO (5xx responses / all responses)
      sleep 300
      QUERY='sum(rate(http_requests_total{job="model-server",status=~"5.."}[5m])) / sum(rate(http_requests_total{job="model-server"}[5m]))'
      ERROR_RATE=$(curl -s --get "http://prometheus:9090/api/v1/query" \
        --data-urlencode "query=${QUERY}" | jq -r '.data.result[0].value[1] // "0"')
      if (( $(echo "$ERROR_RATE > 0.01" | bc -l) )); then   # more than 1% errors
        echo "Error rate too high: $ERROR_RATE. Rolling back."
        kubectl rollout undo deployment/model-server
        exit 1
      fi
      echo "Deployment healthy. Error rate: $ERROR_RATE"
```

**Kubernetes rollback:** `kubectl rollout undo` కొడితే ముందు version కి వెళ్తుంది. పాత image చాలాసార్లు nodes లో ఇంకా ఉంటుంది కాబట్టి మామూలుగా ఒక నిమిషం లోపే అయిపోతుంది.

**GitOps rollback:** Image tag మార్చిన Git commit ని revert చేయండి, అంతే. ArgoCD చూసి cluster ని పాత స్థితికి తెస్తుంది. Rollback చేశామని Git history లో కూడా ఉంటుంది.

**Database మారితే rollback కష్టం.** కొత్త release ఒక column ని తీసేసిందనుకోండి, పాత code కి ఆ column కావాలి. ఇప్పుడు code ని వెనక్కి తీసుకెళ్తే అది పనిచేయదు. అందుకే database మార్పులని **expand-contract** పద్ధతిలో చేయాలి:

1. **Expand**: కొత్త column కలపండి (ఖాళీగా ఉన్నా పర్లేదు అని). పాత, కొత్త రెండిటితో పనిచేసే code deploy చేయండి.
2. Data ని కొత్త column లోకి మార్చండి.
3. **Contract**: పాత column ని ఎవరూ వాడట్లేదని తేలాక, **తర్వాత release లో** తీసేయండి.

ఇలా చేస్తే ఏ మెట్టులో అయినా ఇప్పటి code, పాత code రెండూ పనిచేస్తాయి. కాబట్టి rollback safe.

---

## 26. CI/CD Security Best Practices {#26-cicd-security-best-practices}

> **ఒక్క మాటలో:** Production తాళాలు pipeline దగ్గర ఉంటాయి, అందుకే attackers కి అది ఇష్టం. ప్రతి job కి తక్కువ permissions ఇవ్వండి, వేరేవాళ్ల actions ని గుడ్డిగా నమ్మకండి.

Attackers కి CI/CD pipeline అంటే చాలా ఇష్టం. దాన్ని పట్టుకుంటే production లో చెడ్డ code పెట్టొచ్చు, secrets దొంగిలించొచ్చు, infrastructure ని నాశనం చేయొచ్చు. అందుకే production ని ఎలా కాపాడతారో pipeline ని కూడా అలాగే కాపాడాలి.

**ప్రతి job కి అవసరమైనంత access మాత్రమే.** Lint job కి cloud access అవసరం లేదు. Build job కి registry కి push చేసే permission చాలు. Staging deploy job కి staging cluster, production job కి production cluster మాత్రమే. ఒక్కోదానికి వేరే role పెట్టండి.

**Pull requests నుంచి secrets ని కాపాడండి.** Fork నుంచి వచ్చిన PR కి GitHub secrets ఇవ్వదు. ఎందుకంటే ఎవరైనా workflow మార్చి మీ secrets దొంగిలించొచ్చు. ఇది మంచిదే. కానీ `pull_request_target` అనే trigger కి మాత్రం secrets **అందుతాయి**. దాన్ని వాడి PR లో ఉన్న code ని checkout చేసి run చేయడం ఎప్పుడూ వద్దు. Pipelines hack అయ్యే బాగా తెలిసిన దారి ఇదే.

**Actions కి SHA వాడండి.** `uses: actions/checkout@v4` రాయడం సులువు. కానీ `v4` అనే tag ని వేరే commit కి మార్చేయొచ్చు (దీన్ని supply chain attack అంటారు). ఇది నిజంగా జరిగింది. March 2025 లో చాలామంది వాడే `tj-actions/changed-files` ని attackers పట్టుకుని, దాని tags ని చెడ్డ code కి మార్చారు. చాలా pipelines secrets బయటికి వెళ్లాయి. పూర్తి SHA రాస్తే (`uses: actions/checkout@a5ac7e51b41094c92402da3b24376905380afc29  # v4`) మీరు చూసిన code నే run అవుతుంది. Dependabot, Renovate ఆ SHAs ని update చేస్తూ ఉంటాయి. (ఈ page లో చదవడానికి సులువుగా ఉండాలని tags వాడాం.)

**Permanent keys బదులు OIDC.** పైన చూశాం కదా, తాత్కాలిక credentials వాడితే key బయటికి పోయే ప్రమాదం చాలావరకు పోతుంది.

**GitHub token permissions తగ్గించండి.** GitHub Actions ప్రతి job కి `GITHUB_TOKEN` ఇస్తుంది. దానికి ఎక్కువ permissions ఉండొచ్చు. అవసరమైనంతే ఉంచండి:

```yaml
permissions:
  contents: read      # Only read repository contents
  packages: write     # Write to GitHub Packages if needed
  id-token: write     # OIDC token generation
```

**Pipeline మార్పులని కూడా review చేయండి.** ముఖ్యంగా secrets ఎలా వాడుతున్నారు, ఎక్కడికి deploy అవుతోంది, approvals ఏంటి అనే మార్పులని seniors లేదా security team చూడాలి. `.github/workflows/` కి **code owners** rule పెడితే, వాళ్లు approve చేయకుండా merge అవ్వదు.

---

## 27. CI/CD లో Observability {#27-observability-in-cicd}

> **ఒక్క మాటలో:** మీ pipelines ని కూడా కొలవండి: ఎంతసేపు పడుతున్నాయి, ఎన్నిసార్లు fail అవుతున్నాయి, ఏ tests ఊరికే అప్పుడప్పుడు fail అవుతున్నాయి.

మీ team ఎంత fast గా పని చేస్తుందో CI/CD మీదే ఆధారపడుతుంది. కానీ దాని లోపల ఏం జరుగుతోందో చూడకపోతే, ఈ చిన్న ప్రశ్నలకి కూడా జవాబు ఉండదు: ఎంత టైమ్ పడుతోంది? ఎన్నిసార్లు fail అవుతోంది? ఏ step రోజురోజుకీ slow అవుతోంది?

**Pipeline metrics:** ప్రతి run కి ఇవి గమనించండి: మొత్తం టైమ్, ఒక్కో stage టైమ్, ఎన్ని pass, ఎన్ని fail, ఏ stage ఎక్కువ fail అవుతోంది, developer కి మొదటి జవాబు ఎంత సేపటికి వస్తోంది, రోజుకి ఎన్ని runs. కొన్ని వారాలు చూస్తే సమస్య ఎక్కడుందో కనిపిస్తుంది.

GitHub Actions లో ఉండే insights basic గానే ఉంటాయి. అందుకే teams Datadog CI Visibility, BuildPulse, Grafana GitHub Actions integration లాంటివి వాడతాయి. (Metrics, dashboards, alerts గురించి ఈ week చివర్లో Observability & Monitoring page లో నేర్చుకుంటాం.)

**Test results:** Test results ని JUnit XML లాంటి standard format లో upload చేసి track చేయండి. BuildPulse, Datadog CI Visibility మూడు రకాల tests ని పట్టిస్తాయి: **flaky tests** (code మారకపోయినా ఒకసారి pass, ఒకసారి fail అయ్యేవి), slow tests, కొత్తగా fail అవ్వడం మొదలుపెట్టినవి.

Flaky tests చాలా ప్రమాదం. "నాన్నా పులి" కథ లాగా, red కనిపించిన ప్రతిసారీ "ఆ, అది flaky test లే" అనుకుని merge చేసేస్తారు. ఒక రోజు నిజంగానే సమస్య ఉంటుంది. అందుకే వాటిని వెతికి సరిచేయడం ముఖ్యమైన పని.

**Main fail అయితే alert:** PR లో fail అవ్వడం మామూలే. కానీ main లో pipeline fail అయిందంటే, build ని పాడుచేసేది ఏదో merge అయింది. అది సరయ్యేదాకా ఎవరూ release చేయలేరు. వెంటనే team కి Slack లో కానీ, page చేసి కానీ చెప్పండి.

**ఖర్చు:** CI కి కూడా డబ్బు అవుతుంది. ఒక run కి ఎంత, ఒక repository కి ఎంత, పెరుగుతోందా అని చూడండి. ప్రతి PR కి 20 పెద్ద runners మీద matrix build అనేది ముఖ్యమైన library కి సరే, చిన్న service కి అనవసరం.

**ఒక్కో run ని వెతకగలగాలి:** Logs మనుషులకీ, machines కీ అర్థమయ్యేలా ఉండాలి, కనీసం 90 రోజులు ఉండాలి, వాటిలో search చేయగలగాలి. రాత్రి 2 గంటలకి production deploy fail అయితే, కారణం చూపించే line నిమిషాల్లో కాదు, seconds లో దొరకాలి.

---

## అన్నీ కలిపి చూద్దాం {#putting-it-all-together}

| Concept | ఒక్క line లో |
|---|---|
| **Git internals** | Blobs, trees, commits, tags అన్నీ hash తో save అవుతాయి. Branch అంటే ఒక గుర్తు మాత్రమే |
| **Branching strategies** | రోజూ deploy చేస్తే Trunk-based లేదా GitHub Flow, versions ఉంటే Git Flow |
| **Rebase vs merge** | Local history శుభ్రం చేయడానికి rebase, అందరి branches కి merge (లేదా squash) |
| **Interactive rebase** | Share చేసే ముందు commits శుభ్రం చేయండి, `--force-with-lease` తో push చేయండి |
| **Cherry-pick / revert / reset** | ఒక fix ని copy చేయడం, push అయినదాన్ని రద్దు చేయడం, local పనిని వెనక్కి తీసుకెళ్లడం. పోతే `reflog` |
| **Bisect** | Bug తెచ్చిన commit ని సగం సగం వెతికి కనిపెడుతుంది, automatic గా కూడా |
| **Hooks & pre-commit** | Commit, push ముందు local checks. అవే CI లో కూడా |
| **SemVer, tags, releases** | `MAJOR.MINOR.PATCH`, annotated tags, automatic changelogs |
| **Secure Git** | Signed commits, protected branches, secret scanning. Secret బయటపడితే వెంటనే మార్చండి |
| **Pipeline design** | తొందరగా జవాబు, తొందరగా ఆగడం, ఒకే result, parallel, అన్నీ కనిపించడం |
| **GitHub Actions పదాలు** | Workflows, jobs, steps, matrices, reusable workflows, composite actions |
| **Environments & secrets** | Approvals, environment కి వేరే secrets, permanent keys బదులు OIDC |
| **Caching & artifacts** | Pipelines fast అవుతాయి. ప్రతి output ఎక్కడి నుంచి వచ్చిందో తెలుస్తుంది |
| **Build, deploy, release** | Images ని build-scan-sign, infrastructure కి plan/apply, GitOps, Release Please |
| **Progressive delivery & rollback** | Blue-green, canary, automatic rollback, పాత code ని పాడుచేయని database మార్పులు |
| **CI/CD security & observability** | తక్కువ access, SHA తో actions, PR triggers తో జాగ్రత్త, pipeline metrics |

ముఖ్యంగా గుర్తుపెట్టుకోవాల్సింది: **Git, CI/CD కలిసి, ఒక ఆలోచన production కి వెళ్లే దారిని fast గా, safe గా, ఎవరు ఏం చేశారో తెలిసేలా, తప్పైతే వెనక్కి వెళ్లగలిగేలా చేస్తాయి.** Git మీకు history, కలిసి పని చేసే వీలు ఇస్తుంది. CI/CD checks ని, deploy ని automatic చేస్తుంది. అందుకే తప్పులు తొందరగా తెలుస్తాయి, తొందరగా సరవుతాయి.

తర్వాత **Docker & Container Security Engineering** లో, ఈ pipelines నిజంగా ఏం తయారుచేసి పంపుతాయో చూద్దాం: container images. వాటిని చిన్నగా, fast గా ఎలా చేయాలో, build నుంచి run అయ్యేదాకా ఎలా secure గా ఉంచాలో నేర్చుకుందాం.
