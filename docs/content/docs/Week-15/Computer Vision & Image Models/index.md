---
title: "Computer Vision & Image Models"
description: "Build visual AI pipelines using Vision Transformers (ViT), CLIP multimodal embeddings, and image understanding architectures."
weight: 141
toc: true
---

## The Big Picture First

Most of this course has focused on text: language models that read and write words. But a huge amount of the world's useful information isn't text at all. It's photographs, scanned documents, charts, diagrams, medical scans, and product images. **Multimodal AI** is the field of building AI systems that can work with these other kinds of information too.

This week covers multimodal AI in three pages:

1. **Computer vision & image models** (this page): how AI sees, understands, and generates images.
2. **Audio & video AI:** how AI listens, speaks, and understands video.
3. **Production multimodal systems:** how these pieces are combined into real products.

The good news is that you already know most of the foundations. Images are handled using the same core ideas covered throughout this course (embeddings, transformers, and APIs), just applied to a different kind of data.

---

## 1. Multimodal AI Fundamentals

> **In short:** Multimodal AI works with more than text: images, audio, and video too.

Multimodal AI refers to AI systems that can work with more than one kind of information. A **modality** is simply a type of data, such as text, images, audio, or video. A multimodal system can understand, combine, or generate several of these, instead of being limited to just one.

What makes this possible? Recall from the Week 6 Foundations of Generative AI material that a language model works by turning text into **tokens**, and then into numbers it can process. The key insight behind multimodal AI is that **images and other data can also be turned into numbers in a similar way**. Once an image is represented as numbers that look a lot like text tokens to the model, the same machinery built for text can process it. So instead of needing a completely separate kind of AI for images, modern systems can handle pictures and words side by side, inside the same model.

There are two broad kinds of multimodal capability:

- **Understanding** across modalities: for example, looking at an image and answering a question about it ("How many people are in this photo?").
- **Generating** in a different modality from the input: for example, taking a text description and producing a brand-new image from it.

We'll see examples of both in this page.

---

## 2. Vision Transformers (ViT)

> **In short:** A ViT cuts an image into small tiles and reads them like words in a sentence.

You've seen the **transformer** architecture throughout this course, as the engine behind language models. **Vision Transformers**, usually shortened to **ViT**, apply the same transformer architecture to images instead of text.

Here's the challenge. A transformer processes a **sequence** of tokens, paying attention to how they relate to each other. But an image isn't a sequence. It's a two-dimensional grid of pixels.

The clever trick is to **cut the image into small square patches**, like chopping a photo into a grid of tiles. For example, a 224×224-pixel image might be cut into 196 patches of 16×16 pixels each. Each patch is then turned into a list of numbers and treated much like a word token (the tokenization idea from Week 6). The transformer then uses its attention mechanism across these patches, learning which parts of the image relate to which other parts. For example, it can learn that a patch showing an ear and a patch showing a whisker both belong to the same cat.

The payoff is that the architecture that transformed language modeling also works extremely well for vision. ViT has become a foundational building block for many of the modern vision capabilities in the rest of this page. It's also a good example of a recurring pattern in AI research: a powerful idea developed for one problem often turns out to work surprisingly well for a very different one.

---

## 3. CLIP

> **In short:** CLIP puts pictures and text on the same "map," so you can search photos with words.

**CLIP** (short for Contrastive Language-Image Pre-training) is an influential model originally developed by OpenAI. It learns a **shared understanding of images and text together**, building on the embeddings idea from the Week 7 RAG Foundations material.

Recall that an **embedding** turns a piece of content into a list of numbers, placed so that similar content ends up with similar numbers. CLIP extends this idea across two modalities at once:

- It is trained on an enormous number of images paired with their text captions.
- It learns to place an image's embedding and its matching caption's embedding **close together** in the same shared "space."
- It learns to push mismatched image–caption pairs **far apart**.

Picture a huge map where every image and every phrase has a location. On that map, a photo of a dog in the snow ends up right next to the phrase "a dog playing in the snow," and far away from "a bowl of soup."

The practical payoff is that you can **search images using plain text**, and the other way around. This is the semantic search idea from Week 7, extended across two modalities. Search a photo collection for "a dog playing in the snow," and CLIP can help find matching images even if none of them ever had that phrase attached as a caption. This capability underpins the multimodal search and multimodal RAG ideas mentioned in the Week 7 Advanced RAG material.

---

## 4. OCR Fundamentals

> **In short:** OCR turns a picture of text into real text.

**OCR** (Optical Character Recognition) is the technology that finds and extracts readable text from an image.

Here's the problem it solves. To a computer, a scanned document or a photo of a street sign is just a grid of colored pixels. It has no idea that a particular cluster of dark pixels is the letter "A," or that a group of letters spells "invoice." OCR bridges that gap. It finds where text appears in an image and converts it into ordinary, machine-readable text that the rest of an AI system can use like any other text.

Real-world OCR has to cope with plenty of practical challenges:

- Many different fonts, including handwriting.
- Poor image quality, such as blurry photos or faded scans.
- Text that is tilted or rotated.
- Complex layouts, with multiple columns or tables.

Modern OCR increasingly uses vision transformer techniques (described above) rather than older pattern-matching methods, which has greatly improved its accuracy on messy, real-world documents. OCR is very often the first step in turning piles of scanned paper into clean, usable data, building on the data cleaning skills from Week 2. It's also the foundation for document understanding, covered later in this page.

---

## 5. Image Captioning

> **In short:** Image captioning describes a picture in a sentence.

Image captioning means generating a plain-language text description of what an image shows. For example, given a photo, it might produce: "A golden retriever catching a frisbee in a park."

A captioning system combines two capabilities:

1. **Visual understanding:** processing the image to work out what's in it, typically using a vision transformer.
2. **Language generation:** producing a fluent, natural-language description of what it found, the same way language models generate text.

Image captioning has many practical uses:

- **Accessibility:** describing images for people who are blind or have low vision, for example through a screen reader.
- **Searchability:** giving images text descriptions, so that an ordinary text search can find them.
- **A building block inside larger systems.** For example, an agent (Week 8) that's been given a screenshot as part of a task can use a description of the screen to decide what to do next.

Captioning is also one practical way to make multimodal RAG work (Week 7 Advanced RAG): by describing images in text, you can search them alongside ordinary documents.

---

## 6. Object Detection

> **In short:** Object detection says what is in the picture **and where**.

Object detection identifies **what** objects are in an image and **where** each one is. The location is usually shown by drawing a rectangle, called a **bounding box**, around each object.

It helps to compare it with image classification, covered in the next section:

- **Image classification** answers: *what is this whole image mainly of?* For example: "a photo of a cat."
- **Object detection** answers: *which objects are in this image, and where is each one?* For example: "three people at these positions, one car here, and one dog there."

Object detection has many important uses:

- **Self-driving cars,** which must spot other vehicles, pedestrians, and road signs in real time.
- **Retail,** for example checking which products are on a shop shelf, and where gaps need restocking.
- **Manufacturing,** for example spotting defects on a production line.
- **Security cameras.**

When object detection is used to detect and track **people**, it raises real privacy and ethical concerns, covered in the Week 12 governance material. Those concerns deserve careful thought before such a system is deployed.

---

## 7. Image Classification

> **In short:** Image classification gives the whole picture one label, or a few.

Image classification means assigning an image to one (or sometimes several) **predefined categories**. It's the same classification idea from the Week 2 Python for Data & ML material, applied to images.

For example, imagine a collection of medical scans, where you want a system to label each one as either "shows signs of a particular condition" or "doesn't show signs." That's image classification: a whole image goes in, and one or more category labels come out.

It's one of the oldest and most established computer vision tasks, and it still powers many practical applications:

- Automatically sorting large photo collections (for example, "beach," "city," "mountains").
- Flagging possibly inappropriate images for content moderation (Week 10 safety and guardrails).
- Helping doctors by flagging scans that deserve a closer human look.

An important warning, from the bias and fairness ideas in the Week 12 governance material: an image classifier can only be as good as its training data. If certain groups, skin tones, lighting conditions, or camera types were rare in the training images, the classifier may work well for some people and situations and badly for others. Image classifiers need careful testing across the full range of real conditions they'll face.

---

## 8. Image Embeddings

> **In short:** An image becomes a list of numbers, and similar images get similar numbers.

Vector embeddings were covered in the Week 7 RAG Foundations material, for text. **Image embeddings** apply the same idea to pictures: an image becomes a list of numbers, placed so that **similar images end up with similar numbers**. CLIP, described above, is one way to produce them.

Just as text embeddings allow semantic search across documents, image embeddings allow semantic search across images. For example:

- Finding visually similar images.
- Detecting duplicate or near-duplicate images in a large collection.
- Powering "find similar products" features in online shops: for example, a shopper photographs a chair they like and gets shown similar chairs for sale.

Image embeddings are stored and searched using the same vector database technology from the Week 7 Vector Databases material, including its approximate nearest neighbor (ANN) search and storage optimization ideas. This overlap is exactly why multimodal RAG works so naturally: the same vector database that already holds a system's text embeddings can hold its image embeddings too.

---

## 9. Document Understanding

> **In short:** OCR reads the words. Document understanding also knows which number is the total.

Document understanding means extracting meaningful, **structured** information from complex documents. It builds on OCR, but goes much further.

Here's the difference. OCR just pulls out the text. But real documents, such as invoices, contracts, and medical forms, have meaningful structure, and plain text extraction loses it. An invoice has a vendor name, a date, a list of items, and a total amount, all arranged in a meaningful layout. Document understanding recognizes that structure. It knows that a particular number in a particular place is **the total amount**, not just a random number somewhere on the page.

For example, a scanned invoice might be turned into structured data like this:

```json
{
  "vendor": "Acme Office Supplies",
  "invoice_date": "2026-03-14",
  "total_amount": 482.50,
  "items": [
    {"description": "Printer paper (10 boxes)", "price": 320.00},
    {"description": "Ink cartridges (5)", "price": 162.50}
  ]
}
```

This uses the **structured outputs** idea from the Week 2 Python for GenAI Applications material (often defined with Pydantic models) and the Week 9 tool calling material. Once a messy scanned invoice becomes clean, structured data like this, the rest of an application can reliably work with it.

Document understanding powers many enterprise applications, saving people from the tedious work of reading paper documents and re-typing their contents. You'll see it again in Week 16, in the RAG application and workflow automation categories.

---

## 10. Image Generation

> **In short:** Image generation makes a new picture from your description.

Image generation means creating **brand-new images**, usually from a text description. It's the "generating" side of the understanding/generating distinction from the start of this page.

Everything else in this page so far starts with an existing image and extracts information from it. Image generation works in the opposite direction. It starts with nothing but a description, such as "a photorealistic red bicycle leaning against a brick wall," and produces an original image that never existed before, designed to match that description as closely as possible.

Most modern image generation is powered by **diffusion models**, covered in the next section.

Image generation also raises important ethical questions, covered in the Week 12 governance material, which are still being actively debated:

- **Artistic ownership:** who owns an AI-generated image, and what about the artists whose work was used in training?
- **Consent:** should a person's likeness be generated without their permission?
- **Copyright of training data.**
- **Misuse:** for example, creating convincing fake images of real people or events.

---

## 11. Diffusion Models

> **In short:** A diffusion model starts with random noise and cleans it up step by step until a picture appears.

Diffusion models power most of today's leading image generation systems. The idea behind them is clever and a little counterintuitive, so let's take it slowly.

**Training: learning to remove noise.** The model is shown real images that have had random visual "noise" added to them, a little at a time, step by step, until nothing is left but random static, like an old TV with no signal. The model's job is to learn the **reverse**: given a noisy image, predict what it looked like with a little less noise. After seeing millions of examples, it becomes very good at this "denoising."

**Generating: sculpting an image out of noise.** To create a new image, the model starts with **pure random noise** and applies its denoising skill over and over, perhaps 20 to 50 times. With each step, the static becomes a little more like a real picture, until a clear image emerges. It's a bit like a sculptor gradually revealing a statue from a rough block of stone.

**Steering with text.** On its own, this process would produce some random realistic-looking image. To get the image you **asked for**, each denoising step is guided by your text description, using a CLIP-style shared understanding of text and images (described above). That's how "a red bicycle against a brick wall" ends up as exactly that, and not a picture of a cat.

Because generation takes many steps, each requiring a lot of computation, producing an image takes real time and GPU power. This connects to the GPU computing material from Week 13.

---

## 12. Vision APIs

> **In short:** Send a picture and a question in one API call, and get an answer back.

LLM APIs were covered in depth in Week 6. **Vision APIs** follow the same pattern (send a request to an AI provider's servers over the internet, get a result back), but with images included.

In practice, most major AI providers (see the Week 6 LLM APIs material) now offer vision directly in their regular API. You can send text and an image **in the same request**, and the model treats them as one combined input. For example, you might send a photo of a restaurant receipt along with the question "What's the total, including tip?"

Behind the scenes, the model uses the techniques from this page: vision transformers to process the image, OCR-like abilities to read text in it, and captioning-like abilities to describe it, all through the same familiar API pattern you already know.

Using a vision API well draws on good API habits from earlier weeks:

- **Manage cost.** Images are converted into many tokens, so they often cost noticeably more than plain text (the token ideas from Week 6). Resizing large images before sending them can save money.
- **Handle errors and retries,** using the error handling patterns from the Week 2 Python for GenAI Applications material.
- **Watch latency.** Image requests usually take longer than text-only ones, which matters for user experience (the latency ideas from the Week 10 observability and LLMOps material).

---

## Putting It All Together

Here's a quick summary of the vision capabilities covered in this page:

| Capability | What it does | Example |
|---|---|---|
| Vision Transformer (ViT) | Processes images as patches with a transformer | The backbone of modern vision models |
| CLIP | Puts images and text in one shared embedding space | Search photos by typing a description |
| OCR | Extracts text from images | Reading a scanned letter |
| Image captioning | Describes an image in words | Alt-text for accessibility |
| Object detection | Finds objects and their locations | Spotting pedestrians for a self-driving car |
| Image classification | Assigns a whole image to a category | Flagging medical scans for review |
| Image embeddings | Turns images into searchable vectors | "Find similar products" |
| Document understanding | Extracts structured data from documents | Turning invoices into JSON |
| Diffusion / image generation | Creates new images from text | Generating product mock-ups |
| Vision APIs | Access all of this through a normal API call | Asking a question about a photo |

The big lesson is that vision isn't a separate world from the rest of this course. It uses the same foundations (tokens, embeddings, transformers, and APIs) applied to a new kind of data. The next page extends the same ideas to sound and video.
