---
title: "Natural Language Processing (NLP)"
description: "Classify text and find names in it with TF-IDF, embeddings, and BERT-style models, and learn when a small model beats an LLM."
weight: 38
toc: true
---

## The Big Picture First

Most of what a company knows is written down: emails, tickets, contracts, reviews. **Natural language processing (NLP)** is the part of AI that works with that text.

Today you could send every sentence to a large language model. Sometimes that's right. But imagine labelling two million support tickets a day, each as "billing", "bug", or "question". A small model does that in milliseconds, for almost nothing, on your own server. An LLM does it too, but slower and at a much higher price.

A helpful analogy: an LLM is a brilliant consultant who can do anything. You don't hire a consultant to sort the post.

This page shows the **whole range of tools**, from counting words to small transformers, and how to choose.

| Sections | Question |
|---|---|
| 1 | What jobs does NLP do? |
| 2–3 | How does text become numbers, and what's the simplest thing that works? |
| 4–5 | What do small transformer models add? |
| 6–7 | How do I measure it, and which tool do I choose? |

---

## 1. The Common Jobs

| Task | Input → output | Example |
|---|---|---|
| **Text classification** | Text → one label | Ticket → "billing" |
| **Sentiment analysis** | Text → feeling | Review → negative |
| **Named entity recognition (NER)** | Text → names found in it | "Asha from Acme" → person, company |
| **Semantic similarity** | Two texts → how close in meaning | Finding duplicate tickets |
| **Extraction** | Text → fields | Invoice → number, date, total |
| **Translation, summarization** | Text → new text | Long report → three sentences |

The first four usually have a small, cheap solution. The last two involve **writing** or very varied input, and that's where LLMs are strongest.

---

## 2. Turning Text Into Numbers

Models need numbers. There are three generations of answers, and all three are still used:

| Approach | How it sees "the bank was closed" | Knows that "refund" ≈ "money back"? |
|---|---|---|
| **Word counts (TF-IDF)** | Which words appear, and how unusual each one is | No |
| **Word vectors (Word2Vec)** | One fixed vector per word | Yes, but "bank" has only one meaning |
| **Transformer embeddings** | A vector that depends on the whole sentence | Yes, and it can tell a river bank from a money bank |

**TF-IDF** is simpler than its name. A word matters when it's **frequent in this text** but **rare in the others**. "The" is everywhere, so it gets almost no weight. "Invoice" appears in few tickets, so it says a lot.

Older tutorials spend a long time on cleaning: lowercasing, removing common words ("stop words"), and cutting words to their stem ("running" → "run"). With word counts, this can help a little. With transformers, **don't do it**. They were trained on natural sentences, and "not" is a stop word that changes everything.

---

## 3. A Strong, Simple Baseline

Word counts plus logistic regression is quick to build, runs anywhere, and is surprisingly hard to beat:

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

texts = [
    "I was charged twice this month", "please refund my last payment", "the invoice amount is wrong",
    "my card was charged but no receipt", "the app crashes when I open it", "login page shows an error",
    "the screen freezes after the update", "export button does nothing", "how do I change my password",
    "where can I download the report", "can I add another user", "how do I invite my team",
]
labels = ["billing"] * 4 + ["bug"] * 4 + ["question"] * 4

model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression(max_iter=1000))
model.fit(texts, labels)
print(model.predict(["I was charged for a payment I did not make", "the app shows an error"]))
# ['billing' 'bug']
```

`ngram_range=(1, 2)` counts single words **and** pairs, so "not working" is seen as one thing. Twelve examples only show the idea. Start a real project with a few hundred per label.

You can also look inside and see which words push towards "billing". That's hard to do with a transformer, and useful when someone asks why.

Its weakness: it has never seen "give me my money back", so it can't connect that to "refund".

---

## 4. Small Transformers: the BERT Family

Week 6 explains transformers in detail. For now, know that there are two main families:

| | **Encoder** (BERT, RoBERTa, ModernBERT) | **Decoder** (GPT, Claude, Llama) |
|---|---|---|
| **Reads** | The whole sentence at once, in both directions | Left to right |
| **Trained to** | Fill in hidden words | Predict the next word |
| **Best at** | Understanding: labels, names, search | Writing, and following instructions |
| **Typical size** | Hundreds of megabytes | Gigabytes and up |

An encoder already knows the language. You only teach it your labels, and that's called **fine-tuning** (Week 14). It usually needs hundreds to a few thousand examples.

There's an even easier route that needs no fine-tuning: use a ready-made **embedding model** to turn each text into a vector, then train logistic regression on the vectors.

```python
from sentence_transformers import SentenceTransformer

encoder = SentenceTransformer("all-MiniLM-L6-v2")        # small, and runs on a laptop
classifier = LogisticRegression(max_iter=1000).fit(encoder.encode(texts), labels)
print(classifier.predict(encoder.encode(["give me my money back"])))
```

Here "money back" lands near "refund" without sharing a single word. The model above handles mostly English. For other languages, choose a **multilingual** one, and test it on your own text.

---

## 5. Finding Names and Fields

**Named entity recognition** marks the people, companies, places, and dates in a text. It's used to hide personal data, fill in databases, and make documents searchable.

```python
from transformers import pipeline

ner = pipeline("ner", model="dslim/bert-base-NER", aggregation_strategy="simple")
for entity in ner("Asha Rao joined Acme Ltd in Hyderabad."):
    print(entity["entity_group"], entity["word"])        # PER = person, ORG = company, LOC = place
```

Choose by how regular the thing is:

| What you need | Use |
|---|---|
| Fixed patterns: emails, order numbers | A **regular expression**. Free, instant, exact |
| Common names: people, companies, places | A ready-made NER model (spaCy, Hugging Face) |
| Your own types: drug names, part numbers | A fine-tuned NER model |
| Varied documents, many fields | An LLM with structured outputs (Week 6) |

Many systems combine them: a regular expression for the order number, and an LLM for "what does the customer want?"

---

## 6. Measuring Quality

One accuracy number hides which labels get mixed up. A **confusion matrix** shows it. Rows are the true labels, and columns are what the model said:

```python
from sklearn.metrics import classification_report, confusion_matrix

names = ["billing", "bug", "question"]
actual    = ["billing"] * 10 + ["bug"] * 10 + ["question"] * 10
predicted = (["billing"] * 9 + ["question"]) + (["bug"] * 6 + ["question"] * 4) + ["question"] * 10

print(confusion_matrix(actual, predicted, labels=names))
# [[ 9  0  1]
#  [ 0  6  4]      <- 4 of the 10 bugs were called questions
#  [ 0  0 10]]
print(classification_report(actual, predicted, labels=names))
```

Overall accuracy is 83%, which sounds fine. But 40% of the bugs never reach the engineers. Read those four tickets before you touch the model. Often the labels are unclear: is "why does export do nothing?" a bug or a question? Two people should agree on the rule first.

| Task | Measure |
|---|---|
| **Classification** | Precision, recall, and F1 **per label**. **Macro** average, so rare labels count equally |
| **NER** | F1 on whole names: finding "Acme" when the answer is "Acme Ltd" counts as wrong |
| **Summaries, translation** | BLEU and ROUGE count shared words, so they miss good rewording. Add human checks or an LLM judge (Week 10) |

---

## 7. Choosing the Right Tool

| | TF-IDF + logistic regression | Embeddings + classifier | Fine-tuned encoder | LLM with a prompt |
|---|---|---|---|---|
| **Labelled examples** | Hundreds | Tens to hundreds | Hundreds to thousands | None to a few |
| **Speed** | Fastest | Fast | Fast, better with a GPU | Slowest |
| **Cost per text** | Almost nothing | Very low | Low | Highest |
| **Understands rewording** | No | Yes | Yes | Yes |
| **Changing the labels** | Retrain | Retrain quickly | Retrain | Edit the prompt |

A path that works well in practice:

1. **Start with an LLM prompt.** You learn in a day whether the labels make sense.
2. **Build a test set** of a few hundred texts, checked by people.
3. **If volume or cost grows**, let the LLM label thousands of examples, check a sample, and train a small model on them. (That's distillation, Week 14. First check that your provider's terms allow it.)
4. **Send only the difficult cases to the LLM**: the ones where the small model is unsure.

Step 4 often gives close to LLM quality at a fraction of the price.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **TF-IDF** | Words that are frequent here and rare elsewhere |
| **Embeddings** | Meaning as numbers, so rewording still matches |
| **Encoder vs decoder** | One understands, the other writes |
| **NER** | Finding names, companies, and dates in text |
| **Confusion matrix** | Shows **which** labels get mixed up |
| **Macro F1** | Every label counts the same, even rare ones |
| **Small model first, LLM for the rest** | Most of the quality, little of the cost |

The key idea: **use the smallest tool that's good enough, and keep the LLM for the texts that need it.**

Next, in **Python for GenAI Applications**, we'll move from building models to building **with** them: APIs, LLM calls, structured outputs, embeddings, and tests.
