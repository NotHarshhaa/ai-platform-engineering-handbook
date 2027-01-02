---
title: "Unsupervised Learning & Anomaly Detection"
description: "Find groups and strange cases in unlabelled data with k-means, HDBSCAN, PCA, UMAP, and isolation forests, and check that the results mean something."
weight: 35
toc: true
---

## The Big Picture First

On the last page, every training example came with an answer: fraud, or not fraud. Often there are no answers. Nobody has labelled your customers as "loyal" or "about to leave", and nobody can list every way a server might misbehave.

**Unsupervised learning** looks for structure in data without being told what to find. It answers three common questions:

| Question | Technique | Example |
|---|---|---|
| Which things belong together? | **Clustering** | Customer groups, similar support tickets |
| Can I describe this with fewer numbers? | **Dimensionality reduction** | Drawing a map of 1,000-number embeddings |
| What doesn't fit? | **Anomaly detection** | A broken sensor, a strange login |

A helpful analogy: someone hands you a box of mixed buttons and no instructions. You'd start making piles, by size or by colour. Both are reasonable, and neither is "correct". The piles are only good if they help you with what you want to do next.

That's the catch to remember on this whole page: **with no answers to compare against, you have to judge the result by its usefulness.**

The examples use scikit-learn: `pip install scikit-learn`.

---

## 1. Clustering With k-means

**k-means** is the usual first choice. You choose the number of groups, **k**, and it does this:

1. Put k centres at starting positions.
2. Give each point to its nearest centre.
3. Move each centre to the middle of its points.
4. Repeat steps 2 and 3 until nothing changes.

Here are 300 customers, described by three numbers each:

```python
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(42)
# columns: orders per year, average basket in dollars, days since last order
customers = np.vstack([
    rng.normal([40, 25, 5], [6, 5, 3], size=(100, 3)),       # often, small baskets
    rng.normal([6, 180, 40], [2, 30, 12], size=(100, 3)),    # rarely, big baskets
    rng.normal([3, 30, 300], [1, 8, 40], size=(100, 3)),     # nearly gone
])

X = StandardScaler().fit_transform(customers)
```

**Scaling comes first.** k-means measures distance. Without scaling, "days since last order" (up to 300) would drown out "orders per year" (up to 40), just because its numbers are bigger.

---

## 2. How Many Groups?

The **silhouette score** asks whether points are close to their own group and far from the others. It runs from -1 to 1, and higher is better:

```python
for k in range(2, 7):
    labels = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(X)
    print(k, round(silhouette_score(X, labels), 2))
# 2 0.59
# 3 0.85   <- clearest groups
# 4 0.71
# 5 0.6
# 6 0.47
```

Real data is rarely this tidy. Often several values of k score about the same. Then choose the one people can **use**: a marketing team can write four different emails, not nineteen.

A cluster is only a number until you describe it. Look at the average customer in each group, in the **original** units:

```python
labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(X)
for group in range(3):
    members = customers[labels == group]
    print(group, len(members), members.mean(axis=0).round().astype(int))
# 0 100 [  6 176  41]     rare but big spenders
# 1 100 [  3  30 294]     nearly gone
# 2 100 [40 25  5]        regulars
```

Now each group suggests an action: early access, a win-back offer, a loyalty card.

---

## 3. Other Ways to Cluster

| Method | Idea | Use it when |
|---|---|---|
| **k-means** | Nearest centre | Round-ish groups of similar size, lots of data |
| **DBSCAN / HDBSCAN** | Groups are crowded areas, separated by empty space | Odd shapes, and you want leftovers marked as noise |
| **Hierarchical** | Keep merging the two closest groups | Small data, and you want a family tree of groups |
| **Gaussian mixture** | Each point belongs partly to several groups | Groups overlap |

k-means puts **every** point in a group, even ones that belong nowhere. HDBSCAN can say "this fits nothing", and it works out the number of groups itself.

**Grouping text** is where this meets LLMs. Turn 10,000 support tickets into embeddings (Week 6), cluster them, then ask an LLM to name each cluster from ten examples. In an afternoon you know what customers complain about. Always read some examples yourself before you trust a name.

---

## 4. Fewer Dimensions With PCA

Data often has many columns that say nearly the same thing. **PCA** (principal component analysis) finds new directions that keep as much of the variation as possible, and drops the rest. Think of photographing a bicycle: from the side, a flat picture tells you almost everything. From the front, it tells you very little. PCA finds the side view.

```python
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA

digits = load_digits().data                      # 1,797 tiny images, 64 pixels each
pca = PCA(n_components=0.90).fit(digits)         # keep 90% of the variation
print(digits.shape[1], "->", pca.n_components_)  # 64 -> 21
```

A third of the numbers keeps 90% of the variation. That means less memory, faster training, and often less noise.

| Tool | Good for | Be careful |
|---|---|---|
| **PCA** | Compressing, removing noise, a step in a pipeline | Only finds straight-line structure |
| **t-SNE, UMAP** | Drawing 2-D maps of embeddings | Distances **between** far-apart groups mean little. Look at the map, don't measure it |

Fit PCA on the training data only, like every other preparation step. Scale the columns first if their units differ.

---

## 5. Anomaly Detection

An **anomaly** is something that doesn't fit the usual pattern. When you have labelled examples of bad cases, train a classifier (last page). When you don't, learn what **normal** looks like, and flag what isn't.

**One number:** start simple. Use the **median**, because one huge value pulls the average towards itself and can hide its own strangeness:

```python
def robust_outliers(values, limit=3.5):
    values = np.asarray(values, dtype=float)
    middle = np.median(values)
    spread = np.median(np.abs(values - middle)) * 1.4826   # comparable to a standard deviation
    return values[np.abs(values - middle) / spread > limit]

print(robust_outliers([210, 195, 205, 200, 190, 208, 900]))   # [900.]
```

**Several numbers together:** some cases look fine column by column, and only the **combination** is odd. 80% CPU is normal. 80% CPU with almost no traffic isn't. An **isolation forest** splits the data at random, again and again. Odd points end up alone after only a few splits:

```python
from sklearn.ensemble import IsolationForest

# columns: requests per minute, CPU %. Normally they rise together
load = rng.uniform(100, 1000, size=1000)
normal = np.column_stack([load, load / 12 + rng.normal(0, 3, size=1000)])

detector = IsolationForest(contamination=0.01, random_state=42).fit(normal)
print(detector.predict([[500, 42], [150, 80], [900, 15]]))    # [ 1 -1 -1]
#                        fine      busy for    idle under
#                                  no reason   heavy load
```

`1` means normal and `-1` means anomaly. `contamination=0.01` says "flag about 1% of the training data", so it also sets how many alarms you'll get. Choose it from how many alarms your team can actually check.

**Numbers over time** need one more idea: compare like with like. Monday 9:00 should be compared with other Mondays at 9:00, not with Sunday night. Week 11 uses this for alerts.

---

## 6. Knowing Whether It Works

Without labels there's no accuracy score. Use these instead:

| Check | How |
|---|---|
| **Stability** | Run it again with another random seed, or on half the data. Do the same groups appear? |
| **Meaning** | Can a colleague describe each group in one sentence? |
| **A small labelled sample** | Check 100 flagged cases by hand. How many were real? |
| **Usefulness** | Did acting on it change anything, such as more returning customers? |

| Common mistake | Better |
|---|---|
| Forgetting to scale | Scale before anything that measures distance |
| Believing clusters are "real" | k-means always returns k groups, even from pure noise |
| Using a cluster number as a quantity | Group 2 isn't "more" than group 1. One-hot encode it |
| An anomaly means a problem | It means **unusual**. Black Friday is unusual too |

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **Unsupervised learning** | Finding structure when nobody has the answers |
| **k-means** | Nearest centre, move the centre, repeat |
| **Silhouette score** | Close to its own group, far from the others |
| **HDBSCAN** | Finds crowded areas, and admits when a point fits nowhere |
| **PCA** | Fewer numbers, most of the information |
| **UMAP, t-SNE** | Maps to look at, not to measure |
| **Isolation forest** | Strange points are easy to separate |

The key idea: **the algorithm always gives you an answer. Your job is to check that the answer means something.**

Next, in **Deep Learning with PyTorch**, we'll move to the models behind images, speech, and language: neural networks, with PyTorch working out all the gradients for us.
