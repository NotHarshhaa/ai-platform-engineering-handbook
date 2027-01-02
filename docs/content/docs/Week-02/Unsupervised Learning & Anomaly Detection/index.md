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

### Following it by hand

The steps are easier to believe once you've done them yourself. Take six customers and one number each, their orders per year: `1, 2, 3, 10, 11, 12`. We want two groups, and the two centres happen to start at 1 and 2, which is a bad start.

| Round | Centres | Who joins which centre | New centres (the average of each group) |
|---|---|---|---|
| 1 | 1 and 2 | {1} and {2, 3, 10, 11, 12} | 1 and 7.6 |
| 2 | 1 and 7.6 | {1, 2, 3} and {10, 11, 12} | 2 and 11 |
| 3 | 2 and 11 | The same as before | No change, so stop |

Even from a bad start, it found the two obvious groups in three rounds.

It doesn't always end that well. With real data, an unlucky start can leave two centres sharing one big group while another group gets none. That's why the code on this page uses `n_init=10`: run the whole thing ten times from different starting positions, and keep the best result. "Best" means the smallest total distance between the points and their centres, a number scikit-learn calls **inertia**.

### What k-means quietly assumes

- **Every group is roughly round and similar in size.** A long, curved group gets cut into pieces.
- **The average means something.** The average of 20 and 30 orders is fine. The average of "red" and "blue" isn't, so k-means needs real numbers.
- **Every point belongs somewhere.** One customer with 5,000 orders can drag a centre far away from everyone else. Look for extreme values first (section 5).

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

### What the score actually measures

For one customer, the silhouette score compares two distances:

- **a**: the average distance to the other members of their own group
- **b**: the average distance to the members of the nearest other group

The score is `(b − a) ÷ (the larger of the two)`. Suppose a customer is 2 away from their own group and 10 away from the next one: (10 − 2) ÷ 10 = **0.8**, clearly in the right place. If both distances were 5, the score would be **0**, right on the border. A negative score means the customer sits closer to another group than to their own.

The number printed above is the average over all customers. As a rough guide: above 0.5 is a clear structure, 0.3 to 0.5 is a weak one, and below that you may be looking at no real groups at all.

You'll also hear about the **elbow method**: draw the inertia for each k and look for the bend where adding another group stops helping much. It's quick, but often there's no clear bend, so treat it as a hint and not as proof.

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

### Seeing the difference

DBSCAN and HDBSCAN think like someone looking at city lights from a plane. Bright, crowded areas are towns, and the dark space between them is countryside. A town can have any shape, and a lonely farmhouse belongs to no town.

Here are two groups shaped like half-moons that curl around each other:

```python
from sklearn.cluster import HDBSCAN
from sklearn.datasets import make_moons
from sklearn.metrics import adjusted_rand_score

moons, truth = make_moons(n_samples=400, noise=0.06, random_state=42)

by_kmeans = KMeans(n_clusters=2, n_init=10, random_state=42).fit_predict(moons)
by_hdbscan = HDBSCAN(min_cluster_size=20).fit_predict(moons)

print("k-means:", round(adjusted_rand_score(truth, by_kmeans), 2))
print("HDBSCAN:", round(adjusted_rand_score(truth, by_hdbscan), 2))
# k-means: 0.25
# HDBSCAN: 0.98
```

(`adjusted_rand_score` compares the groups with the true ones: 1 is a perfect match, and about 0 is no better than guessing. We can only use it here because we made the data ourselves.)

k-means draws a straight line through both moons, because all it knows is "nearest centre". HDBSCAN follows each crowded curve to its end.

You tell HDBSCAN how small a group may be, with `min_cluster_size`, instead of how many groups there are. Points that fit nowhere get the label **-1**. Don't throw those away without looking. Sometimes they're the most interesting part of the data: brand-new problems that only three customers have had so far.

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

### What PCA does to your columns

Imagine a table with each person's height in centimetres **and** in inches. That's two columns, but only one piece of information. PCA notices that the two always rise together, and replaces them with one new column: "height". Real data works the same way, just less neatly. Income, rent, and card limit tend to rise together too, so PCA might blend them into one direction you could call "spending power".

The new columns are called **principal components**, and they come in order of importance. You can ask how much of the variation each one carries:

```python
pca = PCA(n_components=5).fit(digits)
print(pca.explained_variance_ratio_.round(2))       # [0.15 0.14 0.12 0.08 0.06]
print(round(pca.explained_variance_ratio_.sum(), 2))  # 0.54
```

Five numbers instead of 64 already describe more than half of what makes these images differ from each other.

The price you pay is meaning. "Component 2" is a mixture of all 64 pixels, so you can't explain it to a manager the way you can explain "orders per year". A sensible rule: use PCA when a **computer** reads the result (smaller, faster, less noise), and keep the original columns when a **person** has to.

A common recipe for text combines this whole page: embed the tickets, reduce the 1,000-number vectors to somewhere between 5 and 50 numbers with PCA or UMAP, and then cluster with HDBSCAN. Reducing first helps because in very high dimensions all points end up roughly equally far from each other, so "nearest" stops meaning much.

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

### Why false alarms decide everything

Do this small sum before you switch any detector on. Suppose you check 500 servers once a minute. That's 500 × 60 × 24 = **720,000 checks a day**. A detector that flags "only" 1% of them raises 7,200 alarms a day. Nobody reads 7,200 alarms. Within a week the channel is muted, and the one alarm that mattered is missed along with the rest.

So teams do three things:

1. **Ask for persistence.** Alert only when something looks odd for, say, five checks in a row. Most random blips disappear.
2. **Group related alarms.** Forty servers behind one broken switch are one problem, not forty.
3. **Rank instead of splitting.** `detector.score_samples(...)` gives a score for how strange each point is, where lower means stranger. Show people the ten strangest cases, instead of everything past a line.

### Comparing like with like

Here's the Monday idea from above as code. Each new value is compared with the same hour in earlier weeks:

```python
history = {("Mon", 9): [820, 790, 845, 810], ("Sun", 3): [40, 35, 52, 44]}   # logins per hour

def is_odd(day, hour, value, tolerance=0.5):
    usual = np.median(history[(day, hour)])
    return bool(abs(value - usual) > tolerance * usual)

print(is_odd("Mon", 9, 400))   # True
print(is_odd("Sun", 3, 50))    # False
print(is_odd("Sun", 3, 400))   # True
```

400 logins is suspiciously **low** on Monday morning and suspiciously **high** on Sunday night. One fixed limit for the whole week could never catch both.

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

### See for yourself: groups in pure noise

The first mistake in that table deserves a demonstration. Here are 300 completely random points with no groups in them at all:

```python
noise = np.random.default_rng(0).uniform(size=(300, 3))
labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(noise)
print(np.bincount(labels))                            # [ 85  96 119]
print(round(silhouette_score(noise, labels), 2))      # 0.28
```

k-means happily reports three tidy groups. Put them on a slide with friendly names, and nobody would suspect anything. Only the low silhouette score (0.28, against 0.85 for our real customers) hints that there's nothing there.

### A small project, start to finish

Here's how these pieces fit together when your manager says "group our customers":

1. **Ask what will happen next.** "We'll send each group a different email" tells you that you need three to five groups, described in words a marketing person uses.
2. **Choose a few columns that matter for that decision.** Five good ones beat fifty random ones. Leave out IDs, and anything you wouldn't be allowed to act on.
3. **Clean and scale.** Look at extreme values before they bend the result.
4. **Try several values of k,** and check the silhouette score and the group sizes.
5. **Describe each group** using averages in the original units, and read ten real customers from each one.
6. **Test the stability** with another random seed and with last month's data.
7. **Measure the result.** Send the new emails to half of each group and the old one to the other half. If nothing changes, the groups were pretty but not useful.

Steps 1, 5, and 7 involve no algorithm at all, and they decide whether the project succeeds.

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
