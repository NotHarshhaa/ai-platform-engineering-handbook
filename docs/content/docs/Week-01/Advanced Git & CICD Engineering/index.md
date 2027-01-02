---
title: "Advanced Git & CI/CD Engineering"
description: "Master Git internals, branching strategies, history rewriting, and multi-stage CI/CD pipeline design with secrets, caching, and automated rollbacks."
weight: 10
toc: true
slug: "advanced-git-cicd-engineering"
---

## The Big Picture First

Welcome to the start of the handbook. Before we build AI platforms, we need the foundation every modern engineering team relies on: a way to **track every change** (Git) and a way to **test and ship those changes automatically** (CI/CD).

A helpful analogy: think of a team writing a book together.

- **Git** is the book's complete edit history. Every change is recorded with who made it, when, and why. Several authors can draft chapters in parallel (branches), combine them (merge), and go back to any earlier draft if something goes wrong.
- **CI/CD** is the publishing house's automated production line. Every submitted change is spell-checked, fact-checked, and typeset automatically (**C**ontinuous **I**ntegration), and approved editions are printed and shipped without manual effort (**C**ontinuous **D**elivery/**D**eployment).

```text
 developer ──► git commit ──► git push ──► pull request ──► CI: lint, test, build, scan
                                                                    │ all green + review
                                                                    ▼
                                               merge to main ──► CD: deploy to staging ──► production
```

Week 1 has seven pages, each one a layer of the foundation:

| Page | What you'll learn |
|---|---|
| **Linux, Shell & Networking Fundamentals** | The terminal, processes, logs, scripts, DNS, and troubleshooting |
| **Advanced Git & CI/CD Engineering** (this page) | How Git works, team workflows, releases, and automated pipelines |
| **Docker & Container Security Engineering** | Packaging applications into secure, portable containers |
| **Kubernetes Production Concepts** | Running containers reliably at scale |
| **Kubernetes Troubleshooting & Operators** | Finding out what's wrong, and extending Kubernetes |
| **Observability & Monitoring** | Knowing what your running systems are doing |
| **Site Reliability & Incident Management** | Staying reliable, and staying calm when things break |

Everything later in the course (ML pipelines in Week 3, infrastructure automation in Week 4, LLM applications from Week 6 on) is delivered through exactly these tools.

> **New to Git?** This page goes beyond the basics. If commands like `git add`, `git commit`, `git push` and `git pull` are new to you, spend an hour with a beginner tutorial first (for example, the free *Pro Git* book at git-scm.com), then come back.

---

## ADVANCED GIT ENGINEERING

---

## 1. Git Internals & Object Model

> **In short:** Git is a storage box where every item is filed under its own fingerprint. Files, folders, and commits are the items. A branch is just a sticky note pointing at one commit.

Most engineers use Git every day without knowing how it works inside. That's fine until something goes wrong: a rebase goes sideways, a reset loses commits, or a merge gives a strange result. Knowing a little about the inside is the difference between recovering calmly and panicking.

At its core, Git is a simple store of **keys and values**. The value is some content. The key is a **hash** of that content: a fixed-length "fingerprint". The same content always gives the same hash, and any change gives a completely different one. Git's fingerprints use an algorithm called SHA-1, so you'll often hear them called "SHAs".

Everything in Git is one of four types of object, all stored in the `.git/objects` folder.

**Blob objects** store file content. When you add a file, Git computes the hash of its content and stores the content under that hash. Notice that Git stores the *content*, not the filename. Two files with identical content share a single blob, and renaming a file creates no new blob.

**Tree objects** represent folders. A tree is a list of entries. Each entry is either a blob (a file, with its name and permissions) or another tree (a subfolder). In other words, a tree is a snapshot of one folder at a point in time.

**Commit objects** are what you create when you run `git commit`. A commit contains:

- a reference to one tree: the snapshot of your whole project
- references to its parent commits (none for the very first commit, one for a normal commit, two for a merge)
- the author, the committer, the timestamps, and the message

So a commit points to the **complete state** of the project at that moment, not just to what changed.

**Tag objects** are annotated tags. They contain a reference to another object (usually a commit), a tag name, tagger identity, timestamp, and message. Lightweight tags (created with `git tag v1.0`) are just references, not objects. Annotated tags (`git tag -a v1.0 -m "Release"`) are full objects with metadata.

The hash of each object is decided entirely by its content. The same file gives the same blob hash on every computer in the world. If any byte changes, the hash changes, so Git can check that nothing is damaged by simply recomputing the hash. (Two commits rarely match, because the author and the time are part of the content too.) (SHA-1 is now considered weak, so Git detects the known SHA-1 collision attacks and also supports SHA-256 repositories.)

**References** are readable names for hashes. A branch like `main` is just a small file, `.git/refs/heads/main`, containing the hash of one commit. When you commit on `main`, Git updates that file to point to the new commit. **HEAD** is a special reference meaning "where I am now". It usually points to a branch. In "detached HEAD" state, it points directly to a commit instead.

This explains several things that otherwise seem like magic:

- **Why is creating a branch instant?** Git only writes one tiny file. Nothing is copied.
- **Why can't you edit a commit without changing its hash?** Because the hash is computed from the content.
- **Why does a rebase create new commits instead of moving the old ones?** Because the parent is part of a commit's content. A new parent means a new hash, and so a new commit. The original commits still exist for a while, until Git cleans them up.

To explore Git internals hands-on, `git cat-file -t <sha>` shows the type of any object, `git cat-file -p <sha>` shows its content, and `git log --graph --oneline` shows the commit graph structure. Try it in any repository:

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

| Object | Represents | Analogy |
|---|---|---|
| **Blob** | A file's contents | A single page of text |
| **Tree** | A directory (names → blobs/trees) | A table of contents |
| **Commit** | A snapshot (root tree) + parents + author + message | A dated edition of the book |
| **Tag** (annotated) | A named, permanent label on a commit | "First Edition" stamped on the cover |
| **Branch / HEAD** (references) | Movable pointers to commits | A bookmark |

---

## 2. Branching Strategies

> **In short:** a branching strategy is your team's agreement on where new work happens and how it gets back to `main`. Most teams today should pick GitHub Flow: one `main` branch, plus short-lived feature branches.

How you organize branches in a repository is a strategic decision that affects how your team collaborates, how frequently you integrate code, how you manage releases, and how much overhead your development process has. Different branching strategies make different tradeoffs.

**Git Flow** was one of the first formal strategies, introduced by Vincent Driessen in 2010. It uses several branches, each with a job:

| Branch | Job |
|---|---|
| `main` | Always holds production-ready code |
| `develop` | Where finished features are combined before a release |
| `feature/*` | One per feature. Created from `develop`, merged back into `develop` |
| `release/*` | Created from `develop` when preparing a release. Only bug fixes go in. Merged into both `main` and `develop` |
| `hotfix/*` | Created from `main` for urgent production bugs. Merged into both `main` and `develop` |

Git Flow suits software that ships in separate versions, such as mobile apps and packaged software, where several versions must be supported at once. The price is complexity: many long-lived branches cause merge conflicts and keep developers' work far from `main`. For teams that deploy continuously, it only adds friction.

**Trunk-Based Development (TBD)** is at the opposite extreme. There is exactly one long-lived branch — `main` (the trunk). Developers either commit directly to `main` (small teams) or use very short-lived branches (hours to a couple of days, not weeks). Everyone integrates constantly. Unfinished features are hidden behind **feature flags** (on/off switches in the code) instead of waiting in a branch. There is no `develop` branch. Some teams cut a short-lived release branch from `main`, but never develop on it.

TBD is the branching strategy used by Google, Facebook, and most high-functioning engineering organizations. Because code is integrated so often, conflicts stay small and are caught early. It requires strong CI/CD infrastructure (because main must always be deployable), good test coverage, and feature flags for incomplete features. The overhead is low but the quality bar for what goes into main is high.

**GitHub Flow** sits between Git Flow and Trunk-Based Development. There's one long-lived branch (`main`) and short-lived feature branches. Feature branches are created from main, developed, then merged back to main via pull request. Main is always deployable — you deploy from main. There are no develop branches or release branches. The simplicity makes it accessible to most teams, and the PR-based workflow enables code review. It works well for teams doing continuous delivery but doesn't handle the "maintain multiple released versions simultaneously" use case well.

**Choosing a strategy** — it depends on how you release. If you run a web service with one production version, use Trunk-Based Development or GitHub Flow. If you ship packaged software or mobile apps and must support old versions, Git Flow gives you the structure you need. For most modern teams, GitHub Flow with short-lived branches and strong CI/CD is the right balance of simplicity and discipline.

For ML systems specifically, Trunk-Based Development works well for application and infrastructure code. Model development may use feature branches longer because experiments take time, but the principle of integrating frequently and using feature flags for incomplete features still applies.

---

## 3. Rebase vs Merge

> **In short:** both bring changes from one branch into another. **Merge** ties two ropes together with a knot, and the knot stays visible. **Rebase** unpicks your rope and re-ties it onto the end of the other one, leaving a single straight line.

They give you the same code in the end, but a different history.

**Merge** combines two branches by creating a new merge commit that has two parents — one from each branch. The history shows exactly what happened: branch A diverged from main at point X, evolved independently, and was merged back at point Y. The original branch commits remain in the history unchanged.

If `feature-branch` was created from `main` at commit C3, and `main` has since advanced to C5 while `feature-branch` has commits C4' and C5':

```
main:           C1 - C2 - C3 - C4 - C5
                              \
feature-branch:                C4' - C5'
```

After merge:
```
main:           C1 - C2 - C3 - C4 - C5 - M1
                              \         /
feature-branch:                C4' - C5'
```

M1 is the merge commit with two parents (C5 and C5'). The history is accurate but can become complex — many active branches produce a graph that looks like a subway map and is hard to read linearly.

**Rebase** rewrites the feature branch commits to appear as if they were created on top of the current main, rather than at the point where the branch originally diverged. Rebase takes each commit on the feature branch, replays it on top of the target branch, and creates new commits with the same changes but different parent commits (and therefore different SHA-1s).

After rebasing `feature-branch` onto `main`:
```
main:           C1 - C2 - C3 - C4 - C5
                                          \
feature-branch (rebased):                  C4'' - C5''
```

C4'' and C5'' have the same changes as C4' and C5' but are new commits (different SHAs) based on C5. Now you can fast-forward merge — since feature-branch is ahead of main in a straight line, merging just moves the main pointer forward without creating a merge commit:

```
main: C1 - C2 - C3 - C4 - C5 - C4'' - C5''
```

The history is linear and clean. Reading git log is like reading a story without branching detours.

**The golden rule of rebase** — never rebase commits that have been pushed to a shared remote branch. Rebase creates new commits (new SHAs) and abandons the old ones. If other developers have pulled your old commits and you rebase and force-push, their local repositories diverge from the remote in confusing ways. Rebase is safe for local work before sharing and for rebasing your local feature branch onto the latest main before creating a PR.

**When to use merge**: preserving exact history of how work happened, merging to shared long-lived branches (never rebase onto shared branches), and when you want an explicit record of when features were integrated.

**When to use rebase**: cleaning up local commits before pushing, integrating main's latest changes into your feature branch to resolve conflicts before merging, and producing a clean linear history in your repository.

**Merge strategies** — `git merge --no-ff` forces a merge commit even when fast-forward is possible, preserving the existence of the branch in history. `git merge --squash` squashes all changes from the feature branch into the working tree without committing, letting you create a single clean commit incorporating all the branch's changes. Squash merging is popular on GitHub for keeping main history clean while feature branches can have messy work-in-progress commits.

---

## 4. Interactive Rebase & History Rewriting

> **In short:** interactive rebase lets you tidy your own messy commits before anyone else sees them, like editing a draft before you hand it in.

Interactive rebase (`git rebase -i`) lets you reorder, combine, split, reword, or remove commits. It turns a pile of "WIP" and "fix typo" commits into a clean history that tells a clear story.

To start an interactive rebase on the last 5 commits:
```bash
git rebase -i HEAD~5
```

Git opens an editor showing the last 5 commits in order (oldest first, opposite of `git log`):
```
pick a1b2c3d Fix model loading race condition
pick d4e5f6a Add feature store integration
pick 7b8c9d0 WIP: feature store
pick e1f2a3b Fix typo in config
pick 4c5d6e7 Add tests for feature store
```

You change the verb before each commit to control what happens to it:

**pick** — keep the commit as-is, unchanged.

**reword** — keep the commit's changes but edit the commit message. Git pauses the rebase and opens an editor for you to write a new message.

**edit** — keep the commit but pause the rebase at this point, letting you amend the commit (add files, change content) before continuing. Used for splitting a commit into multiple commits.

**squash** — combine this commit with the previous commit. Both commits' messages are combined and you edit the resulting message.

**fixup** — like squash, but discards this commit's message entirely, keeping only the previous commit's message. Used for commits like "fix typo" that don't deserve their own entry in history.

**drop** — delete this commit entirely and its changes.

**Reordering** — there's no special verb for this: just move the lines up or down in the editor to change the order commits are applied.

In the example above, we want the WIP commit folded into the feature store commit, and the typo fix folded into the tests commit. `squash` and `fixup` always combine a commit with **the line above it**, so we move the typo fix below the tests commit:
```
pick a1b2c3d Fix model loading race condition
pick d4e5f6a Add feature store integration
squash 7b8c9d0 WIP: feature store
pick 4c5d6e7 Add tests for feature store
fixup e1f2a3b Fix typo in config
```

The result is three clean commits: the race condition fix, the feature store integration with all WIP work combined, and the tests with the typo fix incorporated.

> **If something goes wrong mid-rebase**, `git rebase --abort` returns everything to exactly how it was before you started.

**Splitting a commit** — if a single commit does too many things, use `edit` to pause at that commit, `git reset HEAD~` to unstage all the commit's changes (but keep them in working tree), then stage and commit them in logical groups. Then `git rebase --continue` to proceed.

**Force pushing after history rewriting** — after interactive rebase, your local branch has different commits (different SHAs) than the remote. You must force push: `git push --force-with-lease origin feature-branch`. The `--force-with-lease` variant is safer than `--force` — it checks that nobody else has pushed to the branch since you last fetched. If someone has, the push is rejected instead of overwriting their work.

**When to rewrite history** — only before sharing. Once commits are pushed to a shared branch that others have pulled, rewriting creates confusion. For personal feature branches where you're the only one working, clean up aggressively before creating the PR. The person reviewing your PR shouldn't need to wade through "WIP", "fix", "another fix", "typo", "actually fix" commits.

---

## 5. Cherry-Pick, Revert & Reset Strategies

> **In short:** **cherry-pick** copies one commit to another branch, **revert** undoes a commit by adding an opposite one, and **reset** moves your branch back as if the commits never happened.

**Cherry-pick** applies the changes introduced by a specific commit onto the current branch. It creates a new commit with the same changes but a different SHA (different parent, possibly different timestamp). Cherry-pick is useful when you want to apply a specific fix from one branch to another without merging the entire branch.

```bash
git cherry-pick a1b2c3d
```

This takes whatever changes commit `a1b2c3d` introduced and applies them to your current branch. If you're on a release branch and need a specific bug fix from main, cherry-pick that fix's commit onto the release branch.

Cherry-pick becomes complicated when the commit depends on changes that don't exist on the target branch — the patch may not apply cleanly and conflicts arise. Also, if you cherry-pick many commits from a branch and later merge that branch, the same change exists as two different commits, which clutters the history and can cause confusing conflicts. Cherry-pick is best used sparingly for isolated, independent changes.

**Revert** creates a new commit that undoes the changes of a specific previous commit. Unlike reset (which actually removes commits), revert adds a new commit to the history. This is the safe way to undo a change that has already been pushed to a shared branch, because it preserves the history.

```bash
git revert a1b2c3d
```

This creates a new commit applying the inverse of what `a1b2c3d` did — if that commit added a line, the revert removes it. The original commit remains in history. If you deployed a bad model configuration and need to undo it immediately, revert the commit and push — this creates a clean, auditable record that the change was made and then undone, rather than erasing it from history.

Reverting merge commits requires the `-m` flag specifying which parent to revert to: `git revert -m 1 <merge-commit-sha>`. The `1` specifies the first parent (the branch that was merged into), effectively undoing the merge.

**Reset** moves the current branch pointer and optionally changes the working tree and staging area. It has three modes that are critically different:

`git reset --soft HEAD~3` — moves the branch pointer back 3 commits but leaves the changes from those commits staged in the index. The commits disappear but their changes are ready to be recommitted. Use this to squash recent commits into one: reset soft to the commit before the ones you want to squash, then `git commit` to create one commit with all the changes.

`git reset --mixed HEAD~3` — moves the branch pointer back 3 commits and unstages the changes (but leaves them in the working tree). This is the default mode. The changes are still there but unstaged — you can selectively stage and recommit them. Use this when you want to restructure how changes are split across commits.

`git reset --hard HEAD~3` — moves the branch pointer back 3 commits and throws away all changes from those commits. The working tree and staging area are reset to the state of the target commit. This is destructive. The **commits** can still be recovered with `git reflog` for a while, but any **uncommitted** edits are gone for good. Use this when you genuinely want to abandon work.

**Recovery with reflog** — Git maintains a reference log (`git reflog`) that records every time HEAD moves, even for operations like reset --hard. Each reflog entry has a SHA. If you accidentally reset --hard and lose work, `git reflog` shows you what HEAD pointed to before the reset, and you can `git checkout <sha>` or `git reset --hard <sha>` to recover. The reflog is local and not pushed to remotes. By default, entries are kept for 90 days (30 days for commits that are no longer reachable from any branch), so act reasonably quickly.

| Command | Changes history? | Safe on shared branches? | Typical use |
|---|---|---|---|
| `git cherry-pick <sha>` | Adds a copy of a commit | ✅ Yes | Bring one fix to a release branch |
| `git revert <sha>` | Adds an "undo" commit | ✅ Yes | Undo something already pushed |
| `git reset --soft` / `--mixed` | Moves the branch back | ❌ Only for local commits | Redo your last few local commits |
| `git reset --hard` | Moves back **and discards changes** | ❌ Only for local commits | Throw away local work (careful!) |

---

## 6. Git Bisect for Debugging

> **In short:** bisect plays "guess the number" with your history. It jumps to the middle commit, asks "is the bug here?", and throws away half the commits each time.

Git bisect is a tool for finding which commit introduced a bug using binary search. If you have a repository with 1000 commits and you know the software worked at commit A but doesn't work at commit Z, git bisect finds the exact commit that broke it in about 10 steps (log₂(1000) ≈ 10) instead of manually checking hundreds of commits.

The process is straightforward. You tell Git where the problem was definitely not present (a good commit) and where it definitely exists (a bad commit), and Git automatically checks out commits in the middle, asking you to classify each one. Binary search halves the search space with each classification.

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

**Automated bisect** is where bisect becomes truly powerful. If you have a test or script that automatically determines whether a commit is good or bad, you can automate the entire process:

```bash
git bisect start
git bisect bad HEAD
git bisect good v2.0.0
git bisect run python test_model_accuracy.py
```

Git runs `test_model_accuracy.py` at each midpoint commit. The script should exit 0 if the commit is good, exit 1 if bad, and exit 125 to skip a commit (if the commit doesn't compile or can't be tested for unrelated reasons). Git runs this automatically until it finds the first bad commit, potentially finding it while you're in a meeting.

For ML systems, this is valuable for finding which code commit caused a model metric regression, which configuration change introduced a performance degradation, or which dependency update broke an inference path. The test script can be as sophisticated as needed — train a small model, run inference on a test set, check that accuracy is above a threshold.

After bisect identifies the culprit commit, you read that commit's diff with `git show <bad-commit-sha>` to understand exactly what change caused the issue.

---

## 7. Git Hooks

> **In short:** a hook is a script that Git runs for you at a certain moment, such as just before a commit, so mistakes are caught early.

Git hooks are scripts that Git executes automatically before or after specific events — committing, pushing, receiving a push, merging. They're how you enforce standards, run checks, and automate processes that should happen at specific points in the Git workflow.

Hooks live in the `.git/hooks/` directory. Creating an executable file with the right name makes it a hook. The hooks are just scripts — they can be bash, Python, Ruby, or any other executable.

**Client-side hooks** run on the developer's machine:

`pre-commit` runs before a commit is created, after you run `git commit` but before the commit message editor opens. If this hook exits with a non-zero code, the commit is aborted. This is where you enforce code formatting (run Ruff or Black for Python, Prettier for JavaScript), static analysis (run Ruff, mypy), check for accidentally committed secrets (scan for API keys, passwords), and validate that test files exist for new features.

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

`commit-msg` receives the commit message as a file argument and can validate or modify it. Use this to enforce commit message conventions — Conventional Commits format (`feat:`, `fix:`, `docs:`), Jira ticket references, minimum length requirements.

`pre-push` runs before git push sends commits to the remote. This is where you run the full test suite (too slow for pre-commit). Aborting a push that would break CI saves time and keeps the shared branch green.

**Server-side hooks** run on the Git server (self-managed GitLab, GitHub Enterprise Server, or your own Git server; on GitHub.com you use branch rules and push protection instead):

`pre-receive` runs on the server when it receives a push, before accepting it. It can reject pushes that don't meet requirements — commits without GPG signatures, pushes to protected branches from unauthorized users, changes that would exceed file size limits. This enforces standards that can't be bypassed by modifying local hooks.

`post-receive` runs after the push is accepted and is typically used to trigger deployments, send notifications, or update CI systems. This was how simple CD pipelines worked before dedicated CI/CD tools became standard.

**Managing hooks in teams** — the `.git/hooks/` directory is not tracked by Git (it's inside `.git`, not in the working tree). This means hooks aren't shared automatically with team members. Solutions: store hook scripts in a tracked directory (like `.githooks/`) and set the hook directory with `git config core.hooksPath .githooks`. Or use a hooks management tool like pre-commit (the Python tool), which defines hooks in `.pre-commit-config.yaml` that is tracked in the repository, automatically runs hooks in isolated environments, and manages hook versions consistently across all developers.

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

`pip install pre-commit` and then `pre-commit install` sets up the hooks for any developer who runs it. Remember that client-side hooks can be skipped (`git commit --no-verify`), so the same checks must **also** run in CI.

---

## 8. Git Submodules & Monorepo Strategy

> **In short:** a **monorepo** keeps all code in one repository. A **polyrepo** setup gives each project its own. A **submodule** is a link from one repository to an exact commit of another.

As organizations grow, two questions come up. Should all code live in one repository, or should each project have its own? And if there are many repositories, how do they share code?

**Git Submodules** are Git's built-in mechanism for embedding one repository inside another. A submodule is a reference to a specific commit in another repository. If your ML platform depends on a shared internal library, you can include that library's repository as a submodule:

```bash
git submodule add https://github.com/myorg/ml-utils.git libs/ml-utils
```

This creates a `.gitmodules` file recording the submodule's URL and path, and records the specific commit of ml-utils that the parent repository currently uses. When someone clones your repository, they need `git clone --recurse-submodules` to also pull the submodule content, or run `git submodule update --init` after a regular clone.

Updating a submodule means navigating into the submodule directory, pulling the new commits, navigating back to the parent repository, staging the submodule change (which updates the recorded commit pointer), and committing. The parent repository records a specific commit of the submodule, not a branch — you're pinning the exact version used.

Submodules solve a real problem but introduce real friction. The workflow is confusing for developers unfamiliar with them. Forgetting to initialize submodules after cloning produces mysterious missing-file errors. Updating submodules across many repositories is tedious. They work well for small organizations with a few clear shared libraries but don't scale to complex dependency graphs.

**Monorepo** strategy puts all code — every service, every library, every tool — in a single repository. Google, Meta, Microsoft, Twitter, and Uber all use monorepos. The advantages are significant: atomic cross-service changes (one PR changes the shared library and all services that use it simultaneously), consistent tooling and standards across all code, easy discovery of all code in the organization, simplified dependency management (no versioning of internal dependencies), and large-scale refactoring that spans multiple services.

The challenges are also real: the repository becomes enormous (Google's monorepo holds billions of lines of code and runs on a custom version control system rather than Git), standard Git operations that scan the entire repository become slow, CI/CD must be sophisticated enough to only run tests for what changed (running all tests in a monorepo on every commit is impractical), and access control is more complex when everything is in one place.

**Monorepo tools** address the scale challenges. Nx (primarily for JavaScript/TypeScript), Bazel (Google's build tool, language-agnostic), Turborepo, and Pants are build systems designed for monorepos. They understand the dependency graph of your codebase and can determine exactly which services are affected by a given change, running only the relevant tests. This is called affected-based CI and is what makes monorepo CI tractable at scale.

**For ML systems**, a practical approach is a small number of repositories organized by concern rather than one extreme or the other. Infrastructure code in one repo (Terraform, Kubernetes configs), ML platform code in another (the training and serving platform), individual ML project code in their own repos or as directories in a shared ML repo. Internal shared libraries (data utilities, model evaluation frameworks) can be managed as Python packages published to a private PyPI registry, which avoids the submodule complexity while solving the shared code problem.

---

## 9. Semantic Versioning

> **In short:** in `2.4.1`, a change to the first number means "this may break your code", the second means "new features, still safe", and the third means "only bug fixes".

Semantic versioning (SemVer) is an agreement that a version number should *mean* something. By looking at which number changed, you know how risky an upgrade is.

A SemVer version has the format `MAJOR.MINOR.PATCH` — for example `2.4.1`. Each component has a specific meaning:

**MAJOR** version increments when you make incompatible API changes — changes that break existing users of your software. If you rename a function, remove a parameter, change a return type, or restructure an API in any way that requires callers to update their code, that's a major version bump. `1.5.3` → `2.0.0`.

**MINOR** version increments when you add new functionality in a backward-compatible manner. New functions, new parameters with defaults, new configuration options — existing users don't need to change anything, but new functionality is available. `2.4.1` → `2.5.0`.

**PATCH** version increments when you make backward-compatible bug fixes. No new features, no API changes — just fixes to existing behavior. `2.4.1` → `2.4.2`.

Additional labels are allowed for pre-release versions (`2.5.0-alpha.1`, `2.5.0-beta.3`, `2.5.0-rc.1`) and build metadata (`2.5.0+20231015`).

**Why SemVer matters** — when you specify dependencies using SemVer-aware version constraints, you can reason about what updates are safe. In Python with pip, `torch>=2.0.0,<3.0.0` means "any PyTorch version from 2.0.0 up to but not including 3.0.0 is compatible" — new minor and patch versions will be used automatically, but major version 3.0 (which might have breaking changes) won't be automatically adopted. SemVer is a promise, not a guarantee: some libraries, PyTorch included, do make breaking changes in minor releases. So read the release notes, and let your tests check every upgrade.

**For ML systems**, versioning carries additional meaning beyond the code API. Your model serving API might be versioned separately from the model itself. `GET /v1/predict` and `GET /v2/predict` can coexist, letting you introduce a new prediction format without immediately breaking all clients. Model weights themselves should be versioned — training a new model and serving it doesn't break the API, but it changes model behavior in ways that need version tracking for reproducibility.

---

## 10. Tagging & Release Management

> **In short:** a branch moves forward with every commit. A tag stays where you put it, which makes it perfect for marking "this exact commit is version 2.4.1".

**Lightweight tags** are just a named pointer to a commit:
```bash
git tag v2.4.1
git tag v2.4.1 a1b2c3d  # Tag a specific commit
```

**Annotated tags** are full objects with metadata — tagger identity, date, and message — and can be GPG-signed:
```bash
git tag -a v2.4.1 -m "Release 2.4.1: fixes model loading race condition"
git tag -a v2.4.1 -s  # -s for GPG signing
```

Annotated tags are preferred for releases because they include the who and why of the release, and they can be verified if signed.

Tags are not pushed automatically with `git push`. Push tags explicitly:
```bash
git push origin v2.4.1      # Push a specific tag
git push origin --tags      # Push all tags
```

**Release management workflow** — a mature release process looks like this. Development happens on main (or feature branches merged to main). When ready to release, a release branch is cut from main (`release/2.4.0`). The release branch gets final testing, bug fixes cherry-picked from main if needed, and version number updates in code files. When the release is ready, the release commit is tagged (`v2.4.0`). Any fixes made on the release branch are also merged back to main, so they aren't lost in the next version. The tag is pushed to trigger the release pipeline.

**Automated release notes** — tools like `git-chglog` and `release-please` automatically generate changelogs and release notes from commit messages, provided you follow Conventional Commits format (`feat:`, `fix:`, `chore:`, `docs:` prefixes). `release-please` runs as a CI job, creates a "release PR" that bumps version numbers and generates a changelog, and when merged, creates the tag and GitHub release automatically.

**GitHub Releases** — creating a GitHub Release (distinct from a Git tag) provides a user-facing release page with assets (binary downloads, source archives), rendered release notes, and integration with tools that watch for releases.

---

## 11. Secure Git Workflows

> **In short:** prove who made each commit, protect the important branches, and keep passwords out of the repository. If a password does get in, replace it at once.

Git security is often overlooked but important. Code repositories contain your entire history, potentially including accidentally committed secrets, and the ability to push code is the ability to affect what runs in production.

**Commit signing** — by default, anyone can create a commit claiming any author email (`git config user.email` accepts anything). Someone could create a commit claiming to be authored by your CEO. Commit signing cryptographically proves that the person who made the commit has the private key associated with the author's identity. GitHub shows a "Verified" badge on signed commits. Requiring signed commits on protected branches ensures all commits can be traced to a specific developer's key.

You can sign with a GPG key or, more simply, with the **SSH key** you probably already use for GitHub:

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

**Protected branches** — in GitHub, GitLab, and similar platforms, branch protection rules prevent force pushes to specific branches, require pull request reviews before merging, require CI checks to pass before merging, and require signed commits. Main and release branches should always be protected. Nobody, including administrators, should be able to push directly to main in a production repository.

**Secret detection** — accidentally committed secrets (API keys, database passwords, cloud credentials embedded in config files or test data) are a leading cause of security incidents. Pre-commit hooks with detect-secrets or truffleHog scan staged files for patterns matching common secret formats before each commit. Server-side `pre-receive` hooks (or GitHub's secret scanning feature) scan pushes server-side as a second line of defense. Neither is perfect — some secrets don't match known patterns — but together they catch the majority of accidental commits.

**When a secret is committed** — if a secret is committed, treat the secret as fully compromised immediately, even if you delete it in the next commit. Git history is preserved and the secret is visible in the old commit. You must rotate the credential immediately (generate a new API key, change the password), then optionally use `git filter-repo` (the recommended replacement for the old `git filter-branch`) or BFG Repo Cleaner to remove the secret from history and force-push all branches. This is disruptive and not always worth the effort once the credential is rotated, but may be required for compliance.

**Access control** — follow least privilege for repository access. Developers get write access to feature branches but not direct push to main. Automated systems (CI/CD) get the minimum access needed — a deploy pipeline doesn't need write access to the repository. Use deploy keys (single-repository SSH keys) for CI/CD rather than personal access tokens that could access all repositories. Regularly audit who has access and revoke access promptly when someone leaves the organization.

---

## ADVANCED CI/CD ENGINEERING

---

## 12. CI/CD Architecture & Pipeline Design

> **In short:** **CI** checks every change automatically. **CD** gets the checked change to users. A good pipeline runs the quick, cheap checks first.

CI/CD automates the path from a code change to production. CI catches problems early by building and testing every change. CD automates the delivery of the changes that passed. Together, they make shipping software fast and low-risk.

These three terms sound alike, so learn the difference early:

| Term | What it means | Who presses the final button? |
|---|---|---|
| **Continuous Integration** | Every change is built and tested automatically | — |
| **Continuous Delivery** | Every change that passes is *ready* for production | A person |
| **Continuous Deployment** | Every change that passes *goes* to production | Nobody, it's automatic |

Most mature engineering organizations practice Continuous Delivery at minimum and Continuous Deployment for non-critical services.

**Pipeline architecture principles** that separate good pipelines from bad ones:

**Fast feedback first** — the most common reason developers disable or ignore CI is because it takes too long. A 45-minute pipeline means developers switch to something else, context-switch back when it finishes, and fix problems with cold context. Structure your pipeline so the fastest, most common failure modes run first. Linting and type checking in seconds. Unit tests in a few minutes. Integration tests after those pass. Full end-to-end tests last. Developers get feedback on the most common problems within 2-3 minutes.

**Fail fast** — don't continue running expensive stages if cheap stages have already found a problem. If linting fails, don't start building Docker images. If unit tests fail, don't run integration tests. Exit the pipeline at the earliest possible point.

**Reproducibility** — pipelines should produce the same result every time they run on the same input. This means pinning tool versions, using dependency lock files, and using isolated build environments that don't depend on whatever happens to be installed on the machine. A pipeline that fails intermittently because it pulls `latest` of a tool that changed is harder to debug than application bugs.

**Parallelism** — many checks are independent and can run simultaneously. Lint Python code, lint YAML, check Terraform format, and check Dockerfile best practices can all run in parallel. Running them sequentially wastes time.

**Visibility** — every pipeline run should be observable. Clear stage names, structured logs, artifact storage with retention, metrics on pipeline duration and failure rate. When a pipeline fails at 2am, the on-call engineer shouldn't have to decode cryptic output to understand what happened.

For ML systems, CI/CD has additional stages beyond standard software pipelines: model training runs (at least on a sample dataset to validate training code), model evaluation (does the trained model meet minimum metric thresholds?), model registration (pushing validated models to the model registry), and model deployment stages for each environment.

---

## 13. Pipeline as Code

> **In short:** your pipeline is a text file in the repository, so it gets the same history, review, and undo as the rest of your code.

In the past, CI servers such as Jenkins were set up by clicking through web pages. Nobody could review those settings, track who changed them, or easily copy them. **Pipeline as Code** fixes this by storing the pipeline's definition in version control.

Modern CI/CD systems (GitHub Actions, GitLab CI, CircleCI, Tekton, Argo Workflows) define pipelines as YAML files stored in the repository. (Jenkins supports this today too, through a `Jenkinsfile` kept in the repository.) This gives you: version history of pipeline changes — who changed what when, code review for pipeline changes through PR review, the ability to run different pipeline versions for different branches, easy replication across repositories, and local development and testing of pipeline logic.

GitHub Actions vocabulary, before the example:

| Term | Meaning |
|---|---|
| **Workflow** | One YAML file in `.github/workflows/`; a whole pipeline |
| **Trigger** (`on:`) | The event that starts it: a push, a pull request, a schedule, a manual click |
| **Job** | A group of steps that runs on one fresh machine (a **runner**) |
| **Step** | One command (`run:`) or one reusable **action** (`uses:`) |
| **Action** | A packaged, reusable step, e.g. `actions/checkout` to download your code |

A GitHub Actions workflow file:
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

**The `needs` keyword** creates dependencies between jobs — `test` only runs after `lint` passes. This implements the fast-fail principle at the job level.

**Pipeline as Code best practices**: store pipeline files in a discoverable location (`.github/workflows/` for GitHub Actions, `.gitlab-ci.yml` for GitLab CI), name pipelines and jobs descriptively, comment complex logic, treat pipeline code with the same review rigor as application code, and don't put sensitive logic (hardcoded credentials, internal hostnames) in pipeline files — use secrets and environment variables.

---

## 14. Multi-Stage Pipeline Design

> **In short:** split the pipeline into steps from quick to slow. If an early step fails, stop there and save the time and money.

A multi-stage pipeline runs its stages in order, and each stage starts only if the previous one passed. That makes pipelines easy to read, lets you re-run just the stage that failed, and keeps the expensive stages for changes that deserve them.

A mature multi-stage ML CI/CD pipeline looks like this:

**Stage 1: Validate (30-60 seconds)** — fast checks that catch the most common problems immediately. Code formatting (Ruff/Black, Prettier), style (Ruff, ESLint), type checking (mypy), YAML linting, Dockerfile linting (hadolint), security static analysis (bandit for Python). Every developer gets this feedback within a minute.

**Stage 2: Test (2-10 minutes)** — unit tests for all application code, property-based tests for data transformations, mocked tests for ML pipeline components. Tests here must be hermetic — no network calls, no real databases, everything mocked.

**Stage 3: Build (5-15 minutes)** — build Docker images, compile any native extensions, generate documentation. Tag images with the commit SHA. Scan images for vulnerabilities. Sign images.

**Stage 4: Integration Test (10-30 minutes)** — spin up real services using Docker Compose or ephemeral Kubernetes namespaces. Run tests against real databases, real message queues, real feature stores. Validate that the application works with real infrastructure.

**Stage 5: ML Validation (15-60 minutes)** — run a training job on a sample dataset. Evaluate the trained model against baseline metrics. Validate data schemas and feature distributions. Register the model in the staging model registry if metrics pass. (Week 3's CI/CD for Machine Learning page builds this stage in detail.)

**Stage 6: Deploy to Staging (5-10 minutes)** — deploy the built images and validated models to the staging environment. Run smoke tests against staging. Validate critical paths are functional.

**Stage 7: Deploy to Production** — either automated (Continuous Deployment) with automated smoke tests and monitoring, or requires a manual approval gate before proceeding. Canary deployment with automated metric checks before full rollout.

```text
Validate ──► Test ──► Build ──► Integration ──► ML validation ──► Staging ──► [approval] ──► Production
 ~1 min      ~5 min   ~10 min    ~20 min         ~30 min            ~10 min                   canary
 cheap, fast ─────────────────────────────────────────────────────────────────► slow, expensive
```

Each stage only runs if all previous stages passed. A failure in Stage 2 (unit tests) stops the pipeline — you don't build images or run integration tests for code that has failing unit tests. This saves significant compute time and keeps feedback loops tight.

---

## 15. Matrix Builds & Parallel Execution

> **In short:** a matrix runs the same test on many combinations at once, such as three Python versions on three operating systems, without writing the job nine times.

GitHub Actions matrix strategy:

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

This creates 8 jobs (3 OS × 3 Python versions, minus the 1 excluded combination) that run simultaneously, as long as enough runners are available. The whole matrix completes in roughly the time of a single test run rather than 8 times as long.

For ML systems, matrices are useful for testing model serving on different hardware configurations, testing data pipeline code against different database versions, validating that training code works with different framework versions (for example, the current and previous PyTorch releases), and testing infrastructure code against different Kubernetes versions.

**Parallel execution without matrices** — jobs that are independent should always run in parallel. Linting Python code and linting Terraform code are completely independent — run them simultaneously. Building multiple Docker images for different services can run in parallel. GitHub Actions, GitLab CI, and most CI systems run independent jobs in parallel by default when multiple runners are available.

**Controlling parallelism** — too much parallelism can overwhelm dependent services (like a test database) with concurrent connections. In GitHub Actions, `concurrency` makes sure only one run in a named group is active at a time (useful so two deployments never overlap), and `max-parallel` limits how many matrix jobs run at once.

---

## 16. Reusable Workflows & Composite Actions

> **In short:** write a pipeline step once and use it everywhere, just like a function in code.

Soon, every repository has the same steps: set up Python, build and push an image, deploy. Copying them around works until something changes, and then you must update dozens of files.

GitHub Actions offers two ways to avoid the copying: composite actions and reusable workflows.

**Composite Actions** package a series of steps into a reusable action that can be called from any workflow. You define the action in a repository (can be the same repository or a shared actions repository), and call it with parameters.

Creating a composite action at `.github/actions/build-and-push/action.yml`:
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

Using this action (the calling job also needs `permissions: id-token: write` for the OIDC login explained in section 18):
```yaml
- uses: ./.github/actions/build-and-push
  with:
    image-name: 123456789012.dkr.ecr.us-east-1.amazonaws.com/model-server
    role-to-assume: ${{ vars.ECR_PUSH_ROLE }}
    aws-region: us-east-1
```

**Reusable Workflows** are entire workflow files that can be called from other workflows, enabling sharing of complete pipeline stages across repositories:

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

Calling this from another workflow:
```yaml
deploy-staging:
  uses: myorg/.github/.github/workflows/reusable-deploy.yml@main
  with:
    environment: staging
    image-tag: ${{ github.sha }}
  secrets:
    kube-config: ${{ secrets.STAGING_KUBE_CONFIG }}
```

Storing reusable workflows and composite actions in a dedicated `.github` repository in your organization makes them available to all repositories. Changes to shared actions propagate to all consumers when they update their references.

| | Composite action | Reusable workflow |
|---|---|---|
| **Reuses** | A few **steps** | One or more whole **jobs** |
| **Called with** | `uses:` inside a step | `uses:` at the job level |
| **Can choose its own runner and environment?** | No (runs inside the caller's job) | Yes |
| **Good for** | "Set up Python and install deps", "build and push an image" | "Our standard deploy job, with approvals" |

---

## 17. Environment-Based Deployments

> **In short:** development, staging, and production each get their own secrets and their own rules, and production can demand a human "yes" first.

Environments in CI/CD represent the stages infrastructure passes through from development to production — typically development, staging, and production. Each environment has different infrastructure, different secrets, different approval requirements, and different deployment strategies.

GitHub Actions has native environment support with protection rules:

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

You configure the `production` environment in GitHub's Settings → Environments with: required reviewers (specific people who must approve before the job runs), wait timer (mandatory delay between staging deployment and production deployment), deployment branch rules (only the main branch can deploy to production), and environment secrets (secrets specific to this environment, not shared with other environments).

When a workflow reaches a job with an environment that has required reviewers, the workflow pauses. The designated reviewers get a notification, review what's being deployed (the PR it came from, the test results), and click Approve or Reject. This human gate is critical for production deployments.

**Environment-specific configuration** — each environment needs different secrets (different database URLs, different API keys, different cloud credentials). GitHub Environments let you store secrets scoped to specific environments. A `DATABASE_URL` secret in the `staging` environment contains the staging database URL, while the same-named secret in `production` contains the production URL. The workflow code is identical — the environment determines which secret value is used.

**Deployment tracking** — when a workflow deploys using an environment, GitHub records the deployment event, links it to the commit and PR, and shows it in the repository's "Deployments" view. This gives you a complete history of what was deployed to each environment and when, directly connected to the code changes.

---

## 18. Secrets Management in CI/CD

> **In short:** never write a password in a pipeline file. Use the platform's secret store or, better, OIDC, which gives the job a temporary pass instead of a permanent key.

Pipelines need credentials: to deploy to the cloud, push images, reach Kubernetes, or call other services. Handling them safely is one of the most important parts of CI/CD security.

**Never store secrets in pipeline files** — this seems obvious but the temptation to hardcode a credential "just temporarily" is constant. Pipeline files are code that goes into version control. Secrets in version control are exposed to everyone with repository access and are preserved permanently in history even if removed. Always use the secret storage mechanism provided by your CI/CD platform.

**CI/CD platform secrets** — GitHub Actions Secrets, GitLab CI Variables, CircleCI Contexts all provide encrypted storage for secrets that are injected into pipeline jobs as environment variables. They're not visible in logs, not accessible in pull requests from forks, and can be scoped to specific environments.

```yaml
steps:
- name: Notify Slack
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}   # injected as an environment variable
  run: |
    curl -X POST -H 'Content-Type: application/json' \
      -d '{"text": "Deployment started"}' "$SLACK_WEBHOOK_URL"
```

If a step accidentally prints a secret, GitHub masks it as `***` in the logs. Don't rely on that alone: masking can miss transformed values (for example, a base64-encoded secret).

**OIDC federation — eliminating static credentials** — the safest option is to have no permanent credentials at all, using **OpenID Connect (OIDC)**. GitHub Actions, GitLab CI, and CircleCI all support it. First, you tell your cloud provider (AWS, GCP, or Azure) to trust your CI system. Then, on each run, (1) the job asks the CI system for a short-lived identity token, (2) it shows that token to the cloud, and (3) the cloud hands back temporary credentials that expire on their own. No long-lived key is stored anywhere, so there's nothing to leak and nothing to rotate.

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

A helpful analogy: a static access key is like a **house key** you copy for the cleaner. It works forever until you change the locks. OIDC is like a **hotel key card** printed at the front desk after checking ID: it opens only one room and expires at checkout.

AWS verifies that this job is running in the specific repository and specific branch configured in the IAM role's trust policy. If the job is running in a different repository (indicating a compromise), authentication fails.

**Vault integration** — for organizations using HashiCorp Vault (covered in Week 5), CI jobs authenticate to Vault using their OIDC identity and retrieve secrets dynamically. Secrets are never stored in the CI platform — they're fetched from the authoritative secret store at the time the job needs them.

**Secret rotation** — CI secrets should be rotated regularly. With OIDC-based authentication, there's nothing to rotate — credentials are ephemeral by design. For static secrets that must be stored, establish a rotation schedule and automate rotation where possible.

---

## 19. Dependency Caching Strategies

> **In short:** don't download the same packages on every run. Save them once, and reuse them until your requirements file changes.

Package installation is often the slowest part of a CI pipeline. Installing PyTorch with its CUDA dependencies might take 5-10 minutes. Running this on every pipeline run when the dependencies haven't changed is pure waste.

Dependency caching stores the installed packages from one pipeline run and restores them in future runs. If the cache is valid (dependencies haven't changed), the cache restore takes seconds instead of minutes.

Every cache is saved under a name, the **cache key**. For Python, a good key is a hash of the requirements file. If `requirements.txt` hasn't changed, the key matches (a **cache hit**) and the saved packages are restored. If it has changed, the key is new (a **cache miss**) and the packages are downloaded again.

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

Note that `~/.cache/pip` holds **downloaded** package files, not installed ones, so you still run `pip install` every time; it just doesn't need to download anything. (Skipping the install on a cache hit only works if you cache the installed environment itself, such as a virtualenv folder.) Even simpler: `actions/setup-python@v5` can do this for you with `cache: pip`.

The `restore-keys` provides fallback cache keys — if no exact match exists, restore the most recent cache with the prefix. This gives you a partial cache (most packages already downloaded, perhaps missing the newest ones), which is still faster than starting from nothing.

**Docker layer caching** — Docker builds can also use caching in CI. BuildKit supports using a registry as a cache backend:

```bash
docker buildx build \
  --cache-from type=registry,ref=myregistry/model-server:buildcache \
  --cache-to type=registry,ref=myregistry/model-server:buildcache,mode=max \
  -t myregistry/model-server:$SHA \
  .
```

Unchanged layers are pulled from the registry cache and not rebuilt, dramatically accelerating image builds that have many layers.

**Cache invalidation** — the hardest problem in CI caching is knowing when caches are stale. Hash-based keys handle this for dependency files. But for caches keyed on other things (branch name, date), you may occasionally need to manually invalidate caches by changing the key prefix. Some teams append a cache version number to keys and increment it when they need to force invalidation across all branches.

---

## 20. Artifact Management

> **In short:** an artifact is any file your pipeline produces and wants to keep, such as a test report, a package, or an image. Label it so you can always tell which commit it came from.

**Artifact storage in CI platforms** — GitHub Actions, GitLab CI, and CircleCI all have built-in artifact storage. You upload artifacts at the end of a job, and they're retained for a configurable period (7-90 days typically). Subsequent jobs in the same pipeline can download artifacts from previous jobs, enabling inter-job communication without a shared filesystem.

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

**Artifact naming and versioning** — artifacts should be named descriptively and consistently. Include the pipeline run ID, commit SHA, or version number in artifact names to ensure uniqueness and traceability. `model-server-v2.4.1-linux-amd64.tar.gz` is better than `build.tar.gz`.

**External artifact registries** — for important artifacts with long retention requirements, store them in purpose-built registries rather than relying on CI platform artifact storage which has limited retention. Docker images go to container registries (Amazon ECR, Google Artifact Registry). Python packages go to private PyPI (Artifactory, AWS CodeArtifact). Helm charts go to chart repositories. Terraform modules go to the Terraform registry or an S3 bucket. ML models go to the model registry (MLflow, Weights & Biases), which you'll use in Week 3.

**Artifact provenance** — knowing where an artifact came from is essential for security and debugging. Your artifacts should be traceable back to the exact source code commit and pipeline run that produced them. You can attach an **SBOM** (a list of everything inside), a **provenance attestation** (a signed statement of how it was built), and the build logs. Together they show the full path from source code to the deployed artifact.

---

## 21. Docker Build & Push Automation

> **In short:** every merge to `main` should build an image, label it with the commit, scan it for known security holes, and sign it, with nobody doing it by hand.

A complete Docker build and push workflow:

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

This workflow builds with BuildKit layer caching, pushes with multiple tags, generates SBOM and provenance attestations, scans for vulnerabilities, uploads scan results to GitHub Security, and signs the image — all in a single automated pipeline. (The next page, Docker & Container Security Engineering, explains scanning, SBOMs, and signing in detail.)

> **Scan before or after pushing?** Here the image is pushed first and then scanned, so a vulnerable image can sit in the registry, but it stays **unsigned** because the signing step only runs after a passing scan. A stricter pattern builds with `load: true`, scans the local image, and pushes only if the scan passes. Either way, the cluster should only accept signed images.

**On PR** — the image is built but not pushed (`push: ${{ github.event_name != 'pull_request' }}`). This validates that the Dockerfile is correct without pushing potentially unstable images.

**On merge to main** — the image is built, pushed with the commit SHA as a tag, scanned, and signed. The commit SHA tag means every commit produces a uniquely identified, traceable image.

---

## 22. Infrastructure Deployment Automation

> **In short:** first show the plan, let a person approve it, then apply exactly that plan.

Automating infrastructure deployments — applying Terraform, deploying Helm charts, updating Kubernetes manifests — closes the loop between code changes and actual running systems. Manual infrastructure changes are slow, error-prone, and leave no audit trail.

**Terraform automation in CI/CD:**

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

The pattern of separating plan and apply — with human approval between — ensures that the plan output is reviewed before infrastructure changes are actually made. The plan artifact is generated in the plan job and consumed in the apply job, guaranteeing that what was reviewed is exactly what's applied. (Terraform itself is covered in depth in Week 4.)

**GitOps-based deployment** — for Kubernetes application deployments, GitOps (Argo CD or Flux watching a Git repository, covered in Week 4) is often superior to pipeline-driven deployments. The pipeline updates image tags or Helm values in the GitOps repository. ArgoCD detects the change and applies it to the cluster. The pipeline doesn't need Kubernetes credentials — ArgoCD running inside the cluster handles the actual deployment.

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

ArgoCD detects the Git commit and syncs the cluster to match.

---

## 23. Automated Versioning & Release Pipelines

> **In short:** if commit messages follow a simple pattern (`fix:`, `feat:`), a tool can choose the next version number and write the release notes for you.

**Conventional Commits** is the foundation. When your team commits using structured commit messages — `feat:`, `fix:`, `chore:`, `docs:`, and `feat!:` (the `!` marks a breaking change) — automated tooling can analyze the commit history and determine what the next semantic version should be. A commit with `feat:` since the last release indicates a minor version bump. A commit with `fix:` indicates a patch bump. A commit with `!` after the type, or `BREAKING CHANGE:` in the footer, indicates a major version bump.

```text
feat: add batch prediction endpoint            → 1.4.0 becomes 1.5.0
fix: handle empty input in /predict            → 1.4.0 becomes 1.4.1
feat!: remove deprecated /v1/predict endpoint  → 1.4.0 becomes 2.0.0
```

**Release Please** from Google automates the entire release workflow as a GitHub Action:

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

When this runs after a merge to main, Release Please analyzes commits since the last release, determines the appropriate version bump, updates version files and CHANGELOG.md, and creates a "Release PR" with all these changes. When the Release PR is merged, Release Please creates the Git tag and GitHub Release automatically.

The changelog is generated from commit messages — `feat:` entries become "Features" sections, `fix:` entries become "Bug Fixes", breaking changes get prominent documentation. This creates accurate, consistently formatted release notes without manual writing.

**Semantic Release** is another popular tool for the same purpose, with plugins for different languages and ecosystems:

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

**Version propagation** — when a release is created, the version needs to propagate to all the places it's referenced. Python's `pyproject.toml`, Docker image tags, Helm chart versions, Kubernetes deployment labels. Automated release pipelines handle all of this through post-release jobs triggered by the tag creation event.

---

## 24. Blue-Green & Canary Deployment Automation

> **In short:** blue-green switches everyone to the new version at once, with the old one kept ready. Canary lets a few users try it first.

**Blue-green** keeps two identical environments: "blue" serves users while "green" gets the new version; once green is verified, traffic switches over in one step (and can switch back just as fast). **Canary** sends a small share of traffic (say 5%) to the new version first and increases it only while metrics stay healthy. Week 5 covers these strategies in depth; here we focus on automating them in CI/CD pipelines.

**Automated Blue-Green with Kubernetes:**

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

The slots **take turns**. If blue is live today, this release goes to green, and the next one goes to blue. The old slot keeps running the previous version, so going back is a single switch. (Logging in to the cluster is left out here to keep the example short.)

**Automated Canary with Argo Rollouts:**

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

Argo Rollouts handles the canary progression automatically based on its configured analysis — it promotes traffic from 5% to 20% to 50% to 100% as long as error rate and latency metrics stay within thresholds, and rolls back automatically if they don't. The pipeline just updates the image and monitors the outcome.

---

## 25. Rollback Strategies

> **In short:** plan how to go back *before* you go forward. The best rollback is one the pipeline does by itself when errors rise.

**Automated deployment rollback** — in your deployment job, after applying the change, watch key metrics for a defined window:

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

**Kubernetes-native rollback** — for Kubernetes deployments, `kubectl rollout undo` reverts to the previous ReplicaSet and is very fast. The previous image is still cached on nodes, so rollback typically completes in under a minute.

**GitOps rollback** — with GitOps deployments, rollback means reverting the Git commit that updated the image tag. ArgoCD detects the revert and rolls the cluster back to the previous state. This creates a clean audit trail — the rollback is visible in Git history.

**Database migration rollback** — the hardest rollback scenario involves database schema changes. Say a release removes a column. If you then roll back the code, the old code looks for a column that no longer exists, and it breaks. The answer is the **expand-contract** pattern. First **expand**: add the new column (allowing empty values) and deploy code that works with both old and new. Next, copy the data across. Only in a **later** release, **contract**: remove the old column, once no running code reads it. At every step, both the current and the previous version of the code work with the schema, so rollback stays safe.

---

## 26. CI/CD Security Best Practices

> **In short:** a pipeline holds the keys to production, so attackers love it. Give each job as few permissions as possible, and don't blindly trust other people's actions.

CI/CD pipelines are one of the highest-value targets in your infrastructure. A hijacked pipeline can ship malicious code, steal secrets, or destroy infrastructure.

**Least privilege for pipeline credentials** — the IAM role or service account used by a pipeline job should have exactly the permissions needed for that job. The linting job needs no cloud access. The build job needs registry push access. The staging deployment job needs staging cluster access. The production deployment job needs production cluster access. Separate roles for each, with no cross-environment access.

**Protect secrets from pull request workflows** — GitHub Actions has an important security boundary: secrets are not available to workflows triggered by pull requests from forks, because a malicious PR author could change the workflow to steal them. This is correct behavior. Be very careful with the `pull_request_target` trigger, which **does** have access to secrets: never use it to check out and run code from the pull request itself, a well-known way pipelines get compromised.

**Pin action versions with SHA** — using `uses: actions/checkout@v4` is convenient but the `v4` tag can be moved to point to a different commit (supply chain attack). This really happens: in March 2025, attackers compromised the popular `tj-actions/changed-files` action and pointed its version tags at malicious code that leaked secrets from many pipelines. Using the full commit SHA, `uses: actions/checkout@a5ac7e51b41094c92402da3b24376905380afc29  # v4`, ensures you're using exactly the code you audited, and tools like Dependabot or Renovate keep pinned SHAs up to date. (The examples on this page use tags for readability.)

**OIDC instead of static credentials** — as covered in the OIDC section above, replacing long-lived static credentials with OIDC-based temporary credentials eliminates the most common credential leak vector in CI/CD.

**Limit permissions on GitHub token** — GitHub Actions automatically gives every job a `GITHUB_TOKEN`. Newer repositories make it read-only by default, but older ones may still give it broad write access. State exactly what you need, so you never depend on the default:

```yaml
permissions:
  contents: read      # Only read repository contents
  packages: write     # Write to GitHub Packages if needed
  id-token: write     # OIDC token generation
```

**Audit pipeline changes** — pipeline files are code and should go through PR review. Changes to pipeline files — especially to how secrets are used, what environments they deploy to, and what approval requirements are enforced — should require review from senior engineers or security team members. Consider code owners rules that require specific approvers for `.github/workflows/` changes.

---

## 27. Observability in CI/CD

> **In short:** measure your pipelines too: how long they take, how often they fail, and which tests fail at random.

A CI/CD pipeline is infrastructure that you depend on for your entire development velocity. Without observability, you can't answer basic questions: how long do pipelines take? What's the failure rate? Where is time being spent? Which steps are getting slower over time?

**Pipeline metrics** — collect and track key metrics for every pipeline run. Total duration, duration per stage, success/failure rate, failure rate by stage (which stages fail most often?), time to first feedback (how long until a developer knows if their commit passed?), and frequency (how many runs per day?). These metrics, tracked over time, reveal degrading performance, flaky tests, and bottlenecks.

GitHub Actions has only basic built-in usage and performance insights, so teams often add tools like Datadog CI Visibility, BuildPulse, or Grafana's GitHub Actions integration to collect and visualize this data in depth. (The Observability & Monitoring page at the end of this week covers metrics, dashboards, and alerts in general.)

**Test result tracking** — upload test results in standard formats (JUnit XML) and track them in a dedicated system. Tools like BuildPulse and Datadog CI Visibility track test results across runs and identify flaky tests (tests that fail intermittently without code changes), slow tests (tests taking significantly longer than average), and newly failing tests (tests that were passing and just started failing).

Flaky tests do quiet damage, because people stop trusting CI. When developers see a red pipeline and assume it's a flaky test rather than a real failure, they start merging code without validating CI. Identifying and fixing flaky tests is a high-priority maintenance task for any team that depends on CI.

**Pipeline failure alerts** — when pipelines fail on main (not on a PR — PR failures are expected), that's a signal that something merged that broke the build. Alert the team immediately — a broken main pipeline means nobody can ship until it's fixed. Paging or Slack alerts for main branch pipeline failures are appropriate.

**Cost observability** — CI/CD compute costs money. Tracking cost per pipeline run, cost per repository, and cost trends over time helps identify expensive pipelines that might benefit from optimization. A matrix build running on 20 large runners for every PR might be appropriate for a critical library but overkill for a small service.

**Trace individual pipeline runs** — when a pipeline fails, diagnosing the cause should be fast. Pipeline logs should be structured (machine-parseable as well as human-readable), retain for long enough to investigate incidents (at least 90 days), and be searchable. When an on-call engineer gets paged at 2am because the production deployment pipeline failed, they should be able to find the relevant log lines within seconds, not minutes.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Git internals** | Blobs, trees, commits, and tags addressed by content hashes; branches are just pointers |
| **Branching strategies** | Trunk-based or GitHub Flow for continuous delivery; Git Flow for versioned releases |
| **Rebase vs merge** | Rebase for clean local history; merge (or squash) for shared branches |
| **Interactive rebase** | Tidy commits before sharing; push with `--force-with-lease` |
| **Cherry-pick / revert / reset** | Copy a fix, safely undo a pushed commit, or rewind local work; `reflog` to recover |
| **Bisect** | Binary search for the commit that broke something, even automatically |
| **Hooks & pre-commit** | Local checks before commit/push, repeated in CI |
| **SemVer, tags, releases** | `MAJOR.MINOR.PATCH`, annotated tags, automated changelogs |
| **Secure Git** | Signed commits, protected branches, secret scanning, rotate leaked secrets |
| **Pipeline design** | Fast feedback first, fail fast, reproducible, parallel, observable |
| **GitHub Actions building blocks** | Workflows, jobs, steps, matrices, reusable workflows, composite actions |
| **Environments & secrets** | Approval gates, scoped secrets, OIDC instead of static keys |
| **Caching & artifacts** | Faster pipelines; traceable outputs with provenance |
| **Build, deploy, release** | Build-scan-sign images, plan/apply infrastructure, GitOps updates, Release Please |
| **Progressive delivery & rollback** | Blue-green, canary, automated rollback, backward-compatible migrations |
| **CI/CD security & observability** | Least privilege, pinned actions, careful PR triggers, pipeline metrics |

The key idea: **Git and CI/CD together make the path from idea to production fast, safe, auditable, and reversible.** Git gives you history and collaboration; CI/CD automates the quality gates and deployment mechanics, so mistakes are caught early and recovered from quickly.

Next, in **Docker & Container Security Engineering**, we'll look at what these pipelines actually build and ship: container images, how to make them small and fast, and how to keep them secure from build to runtime.
