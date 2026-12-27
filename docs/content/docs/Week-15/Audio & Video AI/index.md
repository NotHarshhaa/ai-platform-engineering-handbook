---
title: "Audio & Video AI"
description: "Engineer speech-to-text, text-to-speech, speaker recognition, and temporal video understanding models for multimodal applications."
weight: 142
toc: true
---

## The Big Picture First

The previous page covered how AI works with still images. This one extends the same multimodal ideas into two new dimensions: **sound** and **time**.

- **Audio** is a new kind of data: a continuous sound wave, rather than a fixed grid of pixels.
- **Video** combines images with time. It's essentially a sequence of images (called **frames**) changing over time, usually with an audio track as well.

Together, these capabilities let AI systems **listen, speak, and watch**. That opens up the rich, dynamic content that makes up so much of real human communication: phone calls, meetings, videos, and podcasts.

---

## 1. Speech-to-Text

> **In short:** Speech-to-text turns spoken words into written text.

Speech-to-text (also called **automatic speech recognition**, or **ASR**) converts spoken audio into written text. You can think of it as the audio version of OCR from the previous page. Both turn a raw signal (sound waves, or pixels) into text that a language model can work with.

Here's roughly how it works:

1. **Start with the sound wave.** An audio recording is a signal showing how air pressure changes over time, sampled thousands of times per second.
2. **Turn it into a picture of sound.** The audio is usually converted into a **spectrogram**: an image-like chart showing which pitches are present at each moment in time.
3. **Split it into small time slices.** The spectrogram is cut into short segments, much like a vision transformer cuts an image into patches.
4. **Recognize the speech.** A transformer model (the same kind of architecture covered in the previous page) learns which sound patterns correspond to which words and phrases, and writes out the text.

Speech-to-text matters a lot in AI engineering, because it is the first step for **anything spoken**. A voice-based customer support system, for example, must turn the caller's words into text before the language model can understand them. (You'll see customer support agents as an application category in Week 16.)

Real-world speech-to-text has to handle hard conditions: background noise, different accents, people talking over each other, and poor-quality phone lines. How well it copes with these conditions largely decides how useful the whole application ends up being. If the transcription is wrong, everything built on top of it will be wrong too.

---

## 2. Text-to-Speech

> **In short:** Text-to-speech reads text aloud in a natural voice.

Text-to-speech (**TTS**) is the reverse: it converts written text into natural-sounding spoken audio.

The real challenge isn't just producing audio that can be understood. Good TTS has to sound **natural**:

- **Intonation:** a question should rise in pitch at the end, the way a human voice does.
- **Pauses:** in the right places, such as at commas and between sentences.
- **Expression:** an exciting sentence should sound lively, and a sad one should sound subdued.

Modern TTS has become remarkably good. It's now often hard to tell AI-generated speech from a real person.

TTS powers many applications:

- **Voice assistants** that talk back to you.
- **Accessibility tools,** such as screen readers for people with visual impairments, serving a similar purpose for text that image captioning serves for images.
- **Real-time voice interfaces** for AI agents and assistants, increasingly common in the copilots and assistants you'll meet in Week 16.

The fact that TTS can now sound so human also raises serious concerns, which leads straight into voice cloning below.

---

## 3. Speaker Recognition

> **In short:** Speaker recognition answers "who is talking?", not "what was said?"

Speaker recognition identifies **who** is speaking in a piece of audio. That's different from speech-to-text, which is about **what** was said.

Here's why the difference matters. Imagine a recorded business meeting with five people. Speech-to-text alone gives you a full transcript, but no idea who said which part. Speaker recognition fixes this by analyzing the unique characteristics of each person's voice, such as pitch, tone, and speaking style, which act a bit like a **vocal fingerprint**.

It serves two different purposes:

- **Speaker diarization** answers "who spoke when?" It splits a multi-person recording into segments labeled by speaker. For example:
  ```
  Speaker A: Let's review the Q3 numbers.
  Speaker B: Revenue was up 8%.
  Speaker A: Great, what about costs?
  ```
  This is very useful for meeting notes and customer support call transcripts.
- **Speaker verification** answers "is this really the person they claim to be?" It is used in some voice-based security systems, such as banks that recognize customers by their voice on the phone.

An important warning: voice verification has become **less trustworthy** as voice cloning (next section) has improved. It's best used alongside other verification methods, such as a one-time code, rather than on its own.

---

## 4. Voice Cloning

> **In short:** Voice cloning copies one person's voice. Only do it with their clear permission.

Voice cloning means making a text-to-speech system reproduce **one specific person's voice**, often from only a short sample of their real recorded speech.

This capability needs careful handling. A voice is deeply tied to a person's identity, and the Week 12 governance material's ethics discussion applies directly here. Creating a convincing copy of someone's voice without their informed consent can enable serious harm:

- **Fraud:** for example, a scammer calling a company's finance team while sounding exactly like the CEO, asking for an urgent money transfer.
- **Reputational harm:** putting words in someone's mouth that they never said.

There are also legitimate, valuable uses. For example, someone who is losing their voice to a medical condition can record samples while they still can, and keep communicating afterwards in a voice that still sounds like their own.

Responsible providers build in safeguards, similar to the guardrails from the Week 10 safety material:

- **Verified consent** from the person whose voice is being cloned.
- **Watermarks:** hidden, detectable signals embedded in generated audio, so it can later be identified as AI-generated.

---

## 5. Audio Embeddings

> **In short:** Sounds become lists of numbers, so you can search and sort them.

Embeddings were covered for text in Week 7, and for images in the previous page. **Audio embeddings** apply the same idea to sound. A clip of audio becomes a list of numbers, placed so that **similar-sounding audio ends up with similar numbers**.

This enables practical applications such as:

- **Searching audio by similarity.** Using the semantic search idea from Week 7, you can find similar-sounding music tracks, or find every customer call where a particular kind of complaint came up.
- **Audio classification.** Similar to image classification in the previous page, a system can label audio clips: is this music or speech? Is that a smoke alarm, breaking glass, or a dog barking?

Audio embeddings are stored and searched in the same vector databases covered in Week 7. A multimodal system can keep text, image, and audio embeddings side by side in the same vector database infrastructure, which is the foundation of the multimodal RAG idea from the Week 7 Advanced RAG material.

---

## 6. Video Understanding

> **In short:** A video's meaning is in the movement, so the AI must look at several frames in order.

Video understanding means analyzing and making sense of what happens in a video. It combines the image understanding from the previous page with a new dimension: **time**, and how things change across it.

Why can't we simply run image understanding on each frame separately? Because in video, **the meaning often lives in the motion**. Think about a person raising their hand versus lowering it. A single frame of a hand halfway up looks identical in both cases. Only by looking at a sequence of frames, in order, can you tell which action is happening.

There's also a practical trade-off. Video typically has 24 to 60 frames **per second**, so a one-hour video can contain over 100,000 frames. Processing every one would be enormously expensive (the GPU computing material from Week 13). So practical systems usually **sample frames** at intervals, for example one or two frames per second, and focus more detailed processing on the moments that matter.

Video understanding powers applications such as:

- **Content moderation** for video platforms (the Week 10 safety and guardrails material).
- **Analyzing security footage.**
- **Letting AI agents watch a screen recording** to understand how a task was done.

---

## 7. Video Captioning

> **In short:** Video captioning describes what happens, not just what is in the scene.

Video captioning means generating a text description of what **happens** in a video. It extends image captioning from the previous page, but has to describe **actions and changes over time**, not just one still scene.

Compare these two descriptions of the same clip:

- **Static description:** "A kitchen with a person and a refrigerator."
- **Good video caption:** "A person walks into the kitchen, opens the refrigerator, and takes out a carton of milk."

The second one describes what actually happens. To produce it, a video captioning system combines video understanding (above) with the same text-generation abilities used throughout this course.

(Note that "captioning" here means **describing** the video. That's different from **subtitles**, which transcribe the spoken words, a job for speech-to-text.)

Video captioning has practical uses including:

- **Accessibility:** describing video content for people who are blind or have low vision.
- **Video search:** once a large video library has text descriptions, people can search it using plain-language queries (the semantic search ideas from Week 7).
- **Video summarization:** producing a short written summary of a long recording.

---

## 8. Video Generation

> **In short:** Video generation is like image generation, but every frame must match the one before.

Video generation means creating new video content, usually from a text description. It builds on image generation and diffusion models from the previous page, extending the same denoising approach across **time**.

Why is it so much harder than image generation? An image model needs to produce **one** coherent picture. A video model needs to produce **many frames that stay consistent with each other**. A person's face, an object's shape, and the scene's lighting must all stay the same as the video plays, instead of subtly shifting or flickering from frame to frame. Movement also has to look physically believable: a ball thrown in the air needs to come back down.

Video generation is one of the most computationally demanding areas of AI today (the GPU and infrastructure material from Week 13).

It also raises all the ethical concerns of image generation, plus some new ones. Convincing fake videos, often called **deepfakes**, can show real people doing or saying things they never did. This is a serious and still-evolving problem for society, and it connects to the **misinformation** risk on the OWASP Top 10 list for LLM applications, covered in the Week 12 security material.

---

## 9. Real-Time Streaming AI

> **In short:** Process sound and video while it arrives, instead of waiting for the end.

The idea of **streaming** responses (showing text as it's generated) was covered for text in the Week 6 LLM APIs material. Real-time streaming AI applies the same idea to audio and video. It processes a **live, continuous stream** as it arrives, instead of waiting for a whole recording to finish first.

Why does this matter? Imagine talking to a voice assistant that waits until you've completely finished speaking, then transcribes everything, then thinks, then generates its full reply, and only then starts talking. You'd face an awkward silence of several seconds after every sentence. Real-time streaming systems instead process your speech **while you're still talking**, so they can start replying almost as soon as you stop. That makes the conversation feel natural. (Good AI UX, covered in Week 16, depends heavily on this kind of responsiveness.)

Real-time streaming draws on several earlier topics:

- **Asynchronous programming** (`asyncio` and `async`/`await` from Week 2). Streaming systems must handle data constantly arriving, while also doing useful work on what has already arrived.
- **Latency.** Every fraction of a second matters much more in a live conversation than in a text chat. The latency monitoring ideas from Week 10 become critical here. For a natural-feeling voice conversation, the whole round trip of listening, thinking, and starting to speak usually needs to stay under about a second.

---

## 10. Multimodal APIs

> **In short:** One API, and often one model, can now handle text, images, and sound together.

Vision APIs were covered in the previous page. **Multimodal APIs** are the broader pattern: accessing a provider's text, image, audio, and video capabilities through the same familiar API style used throughout this course.

There's an important trend here. **Older approach:** developers stitched several specialized models together by hand. For example, a voice assistant might use:

1. A speech-to-text model to transcribe the user.
2. A language model to think of a reply.
3. A text-to-speech model to speak the reply.

**Newer approach:** AI providers (see the Week 6 LLM APIs material) increasingly offer **single models that accept and produce several modalities directly**. One model can hear the user's voice, look at an image they've shared, and reply in spoken audio.

This makes multimodal applications much simpler to build. Fewer separate systems need to be connected, and less information is lost when passing results from one model to the next. (For example, a transcript loses the speaker's tone of voice, but a model that hears the audio directly doesn't.) A developer can build a voice assistant that sees a shared screen, hears a spoken question, and answers out loud, all through one integration. You'll see how such capabilities fit into larger application architectures in Week 16.

---

## 11. Audio Processing Pipelines

> **In short:** An audio pipeline is a fixed set of steps, from raw recording to useful result.

Data pipelines were covered in Week 2 (ML data pipelines) and Week 3 (ML training and CI/CD pipelines). An **audio processing pipeline** applies the same idea, a reliable series of steps, to audio data, from raw input to useful output.

A typical audio pipeline looks like this:

1. **Capture or receive** the raw audio, for example a recorded phone call.
2. **Preprocess** it: reduce background noise, even out volume levels, convert it to a standard format, and split long recordings into manageable chunks.
3. **Run the core processing:** speech-to-text, speaker recognition, or whatever the application needs.
4. **Format and deliver** the result, often as structured data (the structured outputs ideas from Week 2 and Week 9). For example: a transcript with speaker labels, a summary, and a list of action items.

Building this pipeline reliably uses the CI/CD for ML practices from Week 3 and the production reliability practices from Week 10. The goal is a pipeline that runs **consistently** and handles awkward real-world cases gracefully, such as corrupted files, unsupported formats, or silent recordings, rather than crashing the moment it meets something unexpected.

---

## 12. Video Processing Pipelines

> **In short:** A video pipeline handles pictures and sound together, and skips frames to save money.

Video processing pipelines apply the same pipeline approach to video. Because video combines both pictures and sound, these pipelines draw on almost everything in this page.

A typical video pipeline handles two streams of data together:

- **The visual frames,** processed with video understanding and video captioning (above).
- **The audio track,** processed with speech-to-text and speaker recognition (above).

It also has to keep the two **in sync**, so that what was said lines up with what was shown at that moment. For example, it should know that a speaker said "as you can see on this chart" exactly when the chart appeared on screen.

The biggest practical concern is **cost**, which connects to the infrastructure and cost material from Week 13. Video is far larger and more expensive to process than text, or even audio. A well-designed video pipeline makes deliberate choices about how much of a video really needs detailed processing. Using the frame-sampling idea from the video understanding section, it might analyze one frame every few seconds most of the time, and only look more closely when something significant changes, such as a new slide appearing in a recorded presentation. It avoids processing every single frame at full detail when the task doesn't need it.

---

## Putting It All Together

Here's a quick summary of the audio and video capabilities in this page:

| Capability | What it does |
|---|---|
| Speech-to-text | Turns spoken words into text |
| Text-to-speech | Turns text into natural spoken audio |
| Speaker recognition | Works out who is speaking (diarization) or verifies a speaker's identity |
| Voice cloning | Reproduces a specific person's voice (needs consent and safeguards) |
| Audio embeddings | Makes audio searchable and classifiable |
| Video understanding | Makes sense of actions and changes over time |
| Video captioning | Describes what happens in a video |
| Video generation | Creates new video from text |
| Real-time streaming | Processes live audio and video as it arrives |
| Multimodal APIs | One model or API handling several modalities |
| Audio and video pipelines | Reliable, cost-aware processing from raw input to useful output |

The big idea is the same as in the previous page. Text, images, audio, and video can all be represented with the same underlying foundations (embeddings and transformers), so they can be combined in one application. And the engineering discipline stays the same too: careful pipelines, careful cost management, careful evaluation, and careful attention to ethics. The next page shows how all of these capabilities come together in real production systems.
