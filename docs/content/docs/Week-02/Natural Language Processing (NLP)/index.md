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

### One email, six jobs

The tasks sound abstract until you point them all at the same text. Take this email:

> Hi, this is Asha Rao from Acme Ltd. We were charged twice for order ORD-48213 on 3 March. This is the second time and I'm really annoyed. Please refund one of them.

| Task | What it returns |
|---|---|
| Classification | `billing` |
| Sentiment | Negative |
| NER | Asha Rao (person), Acme Ltd (company), 3 March (date) |
| Similarity | 92% like ticket 1187, "double charge on one order" |
| Extraction | `{"order": "ORD-48213", "action": "refund"}` |
| Summarization | "Customer was charged twice, second time, wants one refund." |

Together, those small answers can do the whole first step of a support process: send the ticket to the right team, put angry repeat customers first, link it to the same problem from last week, and fill in the refund form. No single task is impressive. The **combination** saves hours.

When someone brings you a vague wish like "use AI on our emails", translating it into this list is the most useful thing you can do first. Each row can be built, tested, and improved separately.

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

### TF-IDF with real numbers

Say you have 1,000 tickets. "The" appears in all 1,000 of them, and "invoice" appears in 10. The "rare elsewhere" part is a logarithm of *total ÷ how many contain the word*:

| Word | Tickets with it | Calculation | Weight |
|---|---|---|---|
| the | 1,000 | log(1000 ÷ 1000) | 0 |
| refund | 100 | log(1000 ÷ 100) | 2.3 |
| invoice | 10 | log(1000 ÷ 10) | 4.6 |

Multiply that by how often the word appears in this ticket, and you have its TF-IDF score. (Scikit-learn uses a slightly smoothed version, so its numbers differ a little, but the idea is the same.)

Each ticket becomes one long row with a column for every known word, and nearly all of them are zero. That's called a **sparse** vector. An embedding is the opposite: shorter, with every position filled, and no single position that means anything you could name.

### From words to tokens

Transformers don't read whole words. They read **tokens**, which are common pieces of words: "unbelievable" might become "un", "believ", "able". This is useful because there's no such thing as an unknown word any more. A new product name or a typo is simply cut into smaller known pieces.

It has one side effect worth remembering. Text in Telugu, Hindi, or Arabic is often cut into more pieces than the same sentence in English, so it costs more with an LLM, and it reaches a model's length limit sooner.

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

### Look inside, then look for trouble

Here's how to ask the model which words push it towards each label:

```python
words = model[0].get_feature_names_out()
for label, weights in zip(model[1].classes_, model[1].coef_):
    top = weights.argsort()[::-1][:4]
    print(label, [str(words[i]) for i in top])
# billing ['was', 'was charged', 'charged', 'the invoice']
# bug ['export', 'nothing', 'export button', 'does']
# question ['can', 'how', 'how do', 'do']
```

"Charged" and "the invoice" make sense. But "was" as the strongest sign of a billing problem? That's an accident of having twelve examples. Every list like this is a free code review of your data. If the top word for "bug" turns out to be a colleague's email signature, the model has learned who **forwards** bugs, not what a bug is.

Next, ask how sure it is:

```python
for text in ["I was charged for a payment I did not make", "give me my money back"]:
    chances = model.predict_proba([text])[0]
    print(model.classes_[chances.argmax()], chances.round(2))
# billing [0.5  0.26 0.24]
# question [0.36 0.27 0.36]
```

The second answer is wrong, but look at the numbers: three nearly equal values mean "I have no idea". That's useful. Section 7 turns that doubt into a way to save money.

### Good labels beat clever models

Before you collect thousands of examples, write a one-page **labelling guide**. Describe each label in a sentence, and add two typical examples and one tricky one. Then let two people label the same 100 tickets without talking to each other. If they agree on only 75, no model can reach 95, because nobody has decided what the right answer is. Fix the guide first.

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

### The same word, two meanings

Why is reading in both directions such a big deal? Look at these two sentences:

- "I sat on the **bank** and watched the river."
- "I went to the **bank** to close my account."

The word is the same, but the clue comes **after** it: "river", or "account". A model that only looks left hasn't seen the clue yet when it reaches "bank". An encoder sees the whole sentence at once, so the two banks get two very different vectors. Word2Vec gives both sentences exactly the same vector for "bank", a strange average of money and water.

### What fine-tuning an encoder involves

It sounds like a big project, but the recipe is short:

1. **Load** a pre-trained encoder, and put a small, new classification layer on top, with one output per label.
2. **Tokenize** your labelled texts, cutting very long ones to the model's limit (512 tokens for the classic BERT models).
3. **Train** for two to four passes over the data, with a small learning rate such as 2e-5. It's the same loop as on the **Deep Learning with PyTorch** page.
4. **Check** on texts it has never seen, one label at a time.

On a modest GPU this takes minutes to an hour. What takes the real time is step 0: collecting a thousand texts with labels you trust.

Be careful with long documents. Everything after the limit is silently cut off. If the important sentence in your contracts is usually on page 9, the model never sees it. Split the document into parts, classify each part, and combine the answers.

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

### Start with a regular expression

Many "AI" projects turn out to be one line of pattern matching. Order numbers and email addresses have a fixed shape, so nothing beats this:

```python
import re

text = "Hi, order ORD-48213 arrived broken. Mail me at asha@example.com or refund INV-2291."
print(re.findall(r"\b(?:ORD|INV)-\d+\b", text))          # ['ORD-48213', 'INV-2291']
print(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", text))      # ['asha@example.com']
```

Read the first pattern as: "ORD or INV, then a dash, then one or more digits." It runs millions of times a second, never invents an order number, and gives the same answer every day.

### Where NER goes wrong

NER models label one token at a time, and then glue neighbours together. So these mistakes are common:

| Mistake | Example |
|---|---|
| Name cut short | "Rao" instead of "Asha Rao" |
| Two names merged | "Acme Ltd and Birla" as one company |
| Wrong type | "Jordan" the person marked as a place |
| Unfamiliar names | A model trained on American news misses "Venkata Subbaiah" |

The last one matters most in practice. Ready-made models do best on text like the text they learned from. Before you trust one to **remove personal data**, test it with names, addresses, and ID formats from your own country, and check **recall** first: one missed phone number is a privacy leak, while one word too many hidden is only annoying.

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

### Reading the numbers yourself

Let's work out the scores for that confusion matrix by hand. Two questions per label:

- **Recall:** of all the real bugs, how many did we find? (Read along the row.)
- **Precision:** of everything we **called** a bug, how much really was one? (Read down the column.)

| Label | Precision | Recall | F1 |
|---|---|---|---|
| billing | 9 of 9 = 1.00 | 9 of 10 = 0.90 | 0.95 |
| bug | 6 of 6 = 1.00 | 6 of 10 = 0.60 | 0.75 |
| question | 10 of 15 = 0.67 | 10 of 10 = 1.00 | 0.80 |

Now you can tell a story. When the model says "bug", believe it. But it's shy about saying so, and puts its doubtful cases under "question", which has become a dustbin. The **macro F1** is the plain average of the last column: (0.95 + 0.75 + 0.80) ÷ 3 = **0.83**.

Which number should you care about? Ask what each mistake costs. A bug filed as a question waits three days for the wrong team. A question filed as a bug wastes two minutes of an engineer's time. Here, recall for "bug" matters most, and you might happily accept lower precision to get it.

### Keep the test set honest

Real tickets repeat. If the same customer's copy-pasted complaint lands in both training and test data, the model only has to remember it. Remove near-duplicates before you split, and take the test tickets from a **later** month than the training ones, because that's how the model will be used.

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

### What "only the difficult cases" looks like

The small model from section 3 already told us when it was unsure. Turning that into a rule takes five lines:

```python
def route(text, sure_enough=0.45):
    chances = model.predict_proba([text])[0]
    if chances.max() >= sure_enough:
        return str(model.classes_[chances.argmax()]), "small model"
    return None, "ask the LLM"

print(route("I was charged for a payment I did not make"))   # ('billing', 'small model')
print(route("give me my money back"))                         # (None, 'ask the LLM')
```

(With a properly trained model you'd set the limit much higher, such as 0.9. Choose it on validation data, as the **Applied Machine Learning** page shows.)

Now the money. Suppose you get 100,000 texts a day, and one LLM call costs $0.0005:

| Design | LLM calls a day | Cost a day | Cost a year |
|---|---|---|---|
| Everything to the LLM | 100,000 | $50 | about $18,000 |
| Only the unsure 15% | 15,000 | $7.50 | about $2,700 |

The small model's answers also arrive in milliseconds, and keep working when the LLM provider has a bad day.

There's a bonus too. Every text the LLM answers is a case your small model found hard. Check a sample, add them to the training data, and retrain each month. The 15% slowly shrinks.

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
