---
title: "AI Observability & Production Monitoring"
description: "Monitor LLM latency, token cost, retrieval quality, and trace trees in production using LangSmith, LangFuse, and Arize Phoenix."
weight: 90
toc: true
---


## 1. AI Observability

AI observability is the practice, and the collection of tools and techniques, used to gain visibility into how an AI system is behaving in production. It goes beyond whether the system is technically running without crashing. It covers what the system is doing, step by step, and how well it is doing it.

To understand why this needs to be its own distinct thing, it helps to compare it to traditional software monitoring, which we touched on briefly in the LLMOps explanation. Traditional monitoring tools are very good at answering questions like "is the server up," "how many requests are coming in," and "how long is each request taking to process." These questions are still useful for an AI system. But AI systems introduce a new category of failure that these traditional tools were never built to catch. A system can return a perfectly normal, well-formatted response, in a normal amount of time, with no technical errors anywhere in the pipeline, and that response can still be confidently wrong. The cause might be a retrieval step that quietly started pulling irrelevant information, or a prompt change that subtly degraded quality in a way nobody would notice by glancing at server logs.

Good AI observability layers in visibility into the things that are unique to AI systems:

- What exact prompt was sent to the model.
- What the model returned.
- Which tools or retrieval steps were called along the way, and what they returned.
- How many tokens were used, and what that cost.
- Ideally, some real signal about whether the output was good.

This connects directly back to the AI evaluation concepts from the previous explanation. Observability is what lets you apply evaluation-style thinking continuously to real production traffic, rather than only to a fixed set of test cases you ran once before deployment.

---

## 2. LangSmith

LangSmith is an observability and evaluation platform built by the same company behind LangChain and LangGraph, covered in the earlier Agent Frameworks explanation. Its biggest strength comes directly from that connection. It integrates especially deeply and smoothly with applications built on LangChain and LangGraph, since it was built by the same team and designed to plug in alongside them.

For a team building an agent with LangGraph, LangSmith tends to offer a particularly rich, detailed view into what is happening:

- **Tracing** individual steps through an agent's graph.
- **State visibility,** showing how the internal state changed at each node.
- **Replay,** letting a developer take a past trace and replay it against a different, updated model version to see how the behavior would have changed.
- **A prompt playground,** letting a developer open a past trace, tweak the prompt right there, and immediately rerun it to see whether the change helps. This is a convenient way of debugging a poorly performing response.

The main tradeoff is that LangSmith's deepest, most seamless value shows up when you are already using LangChain or LangGraph. It supports other frameworks too, largely through the OpenTelemetry standard covered below. But teams not using LangChain-family tools sometimes find that other options fit more naturally. It is generally the strongest, most natural pick for teams already building on LangChain or LangGraph who want the tightest integration with the tools they already use.

---

## 3. LangFuse

Langfuse is one of the most widely used open-source alternatives in this space. Compared to LangSmith, its defining characteristics are a strong commitment to being open source, self-hostable, and framework-agnostic. It is built to work equally well regardless of which agent framework, or no framework at all, a team uses.

The "open-source and self-hostable" part matters in practice for certain kinds of teams. Langfuse can be run entirely on a company's own servers, instead of only being available as someone else's hosted cloud service. Teams with strict data residency requirements, regulatory compliance needs, or a general desire to avoid depending on a third party for something as sensitive as their production AI traffic tend to gravitate toward it for this reason. It also offers a full-featured hosted cloud option for teams that would rather not run their own infrastructure, so self-hosting is a choice and not a requirement.

Langfuse has also standardized on OpenTelemetry (covered as its own topic below) as its underlying foundation. This reinforces its framework-agnostic design, since it can ingest traces from essentially any LLM SDK or agent framework through this shared standard. It isn't built primarily around one company's framework. This combination of open-source flexibility, data ownership, and broad framework compatibility has made it a popular default choice for teams that want to avoid getting locked into one vendor's ecosystem.

---

## 4. Phoenix

Phoenix is an open-source observability and evaluation tool built by Arize. Arize was doing traditional machine learning observability, monitoring more classic, non-LLM models in production, well before large language models became the dominant focus of the industry. This history shows up in Phoenix's particular strengths.

Phoenix's standout area is rigorous evaluation, especially of RAG systems. This connects directly back to the RAG evaluation explanation earlier in this series. It covers measuring retrieval quality and faithfulness. It also covers catching a subtle, easy-to-miss problem sometimes called "embedding drift." This is where the quality of retrieval quietly gets worse over time as data or usage patterns shift, and nobody notices the gradual change until it has caused real, accumulated harm. Arize's background is rooted in the more rigorous evaluation traditions of traditional machine learning. So Phoenix tends to bring a comparably rigorous, statistically grounded evaluation methodology into LLM observability, instead of treating evaluation as a looser, more informal afterthought.

Phoenix is free to use and self-host, which distinguishes it from Arize's separate commercial enterprise platform (sometimes called Arize AX), which offers additional managed, enterprise-focused capabilities. Some sources describe Phoenix's license as "source-available" rather than a traditional open-source license, so check the license terms if that matters for your organization. For teams running RAG-heavy applications who want to catch subtle retrieval quality problems before users start noticing and complaining, Phoenix tends to be a particularly strong choice.

---

## 5. Weights & Biases

Weights & Biases (often shortened to W&B) is a platform that, like Arize, has roots going back well before the current wave of large language models. It was originally, and remains, a widely used and respected tool for tracking and managing traditional machine learning experiments, like training and comparing different versions of a model during research or development.

W&B's more recent LLM-focused offering, often called W&B Weave, extends the same experiment-tracking philosophy into LLM applications. It lets a team systematically track and compare many prompt versions, model configurations, and evaluation runs against each other. This draws directly on W&B's long history of doing the same kind of comparative experiment tracking for traditional machine learning models.

Because of this heritage, W&B tends to be especially well suited to research-heavy teams that run a large number of structured evaluation experiments. These teams want strong tooling for comparing many prompt or configuration variants in an organized, rigorous way. It is generally considered less focused on deep, full-scale production tracing of live agent behavior than some of the other tools discussed here, and more strongly oriented toward the experimentation and research side of the workflow. That makes it a natural fit for teams whose day-to-day work looks more like a series of structured experiments than production incident debugging.

---

## 6. MLflow for LLMs

MLflow is another platform, like W&B, with roots in the broader, more established world of traditional machine learning operations (MLOps) that existed well before large language models became so central. It was originally built as a general-purpose tool for tracking machine learning experiments, packaging and managing trained models, and managing the lifecycle of taking a traditional ML model from development into production.

MLflow's LLM-specific capabilities extend this foundation to cover language-model-based applications. They include:

- Tracking prompts and their different versions.
- Running and recording evaluations.
- Tracing the individual steps in more complex LLM-based pipelines.

In these ways it plays a broadly similar role to the more LLM-native tools discussed above.

The appeal of MLflow often comes from continuity, particularly for organizations that already have an MLOps practice built around it for their traditional machine learning models. Extending a familiar, already adopted tool to also cover newer LLM-based applications can mean less new tooling to learn. It also gives a more unified, consistent place to track and manage all of an organization's models, both traditional and LLM-based. The alternative is adopting and separately maintaining a different tool just for LLM work.

It's worth knowing that the observability landscape is crowded and still changing. Besides the tools covered here, comparisons in 2026 also regularly mention others, such as Helicone, Braintrust, TruLens, and AgentOps. Each has a somewhat different emphasis. Some work as proxies sitting in the request path, and some focus on evaluation or on agent monitoring. Because of this, a short pilot on one real workflow is a sensible way to choose.

---

## 7. OpenTelemetry for AI

OpenTelemetry (often abbreviated OTel) is not a specific commercial product or company-branded platform, the way LangSmith, Langfuse, Phoenix, W&B, and MLflow are. It is an open, vendor-neutral standard for how software should collect and format observability data (traces, metrics, and logs). It long predates the current focus on LLMs, having originally been developed for traditional software and infrastructure monitoring more broadly.

Why does this general-purpose, pre-existing standard matter so much in AI observability? It addresses a practical concern: vendor lock-in. Suppose your application's observability data is captured in a proprietary, one-off format specific to one commercial platform. Switching to a different platform later becomes painful and disruptive, since you would have to redo all your instrumentation work from scratch. If you build your AI application's tracing on the shared, open OpenTelemetry standard instead, you keep the flexibility to send the same data to different observability backends. You can even switch providers later without ripping out and redoing your core instrumentation.

This is why Langfuse and Phoenix have both standardized on OpenTelemetry as their underlying foundation. It reinforces their framework-agnostic, avoid-lock-in design. LangSmith, while more tightly coupled to the LangChain ecosystem, has also added support for ingesting OpenTelemetry-formatted data. For a team just starting out, building your instrumentation on OpenTelemetry from the beginning is a sensible practice. It keeps your options open, so you can evaluate and switch between observability tools later without redoing your foundational tracing work each time.

---

## 8. AI Tracing

Tracing is the technique of recording the complete, detailed sequence of steps a request went through inside your system. It captures not just the final input and the final output, but everything relevant that happened in between.

This becomes especially valuable once you are dealing with agent-based systems, instead of a single, simple call to a language model. Recall from the AI Agent Fundamentals explanation that an agent might loop through several rounds of perceiving, reasoning, and acting. It might call multiple tools, run several retrieval steps, and make more than one call to the underlying language model, all before producing its final answer. Without tracing, all a developer debugging a problem can see is the original question that went in and the final answer that came out. The entire, potentially complex sequence of steps in between stays an invisible mystery.

A proper trace captures the entire structure of what happened. It is often shown visually as a tree, since steps can branch off and later reconverge. For example, an agent might call two different tools in parallel, then combine both results into one next step. Each individual step in a trace, often called a "span," records relevant details such as:

- What input that step received.
- What output it produced.
- How long that step took.
- How many tokens it used.

This level of tracing is what lets a developer look at a specific case that went wrong and pinpoint which step in a long, complex chain was the real source of the problem. Without it, they have to guess blindly, based only on the disconnected input and final output.

---

## 9. AI Metrics

Metrics are the specific, quantifiable numbers you track over time to understand how your AI system performs in aggregate, across a large volume of requests. Tracing, by contrast, is oriented toward looking closely at one individual request at a time.

A comprehensive AI observability practice generally tracks several categories of metrics together, because each reveals a different dimension of system health:

- **Performance metrics** cover latency (discussed at length in the previous LLMOps explanation) and overall system uptime. These are the more traditional metrics that would be tracked in any regular software system, AI-based or not.
- **Cost metrics** track total token usage and the resulting dollar cost. Ideally they are broken down in enough detail to show where the cost comes from: which feature, which user, or which model is driving it.
- **Quality metrics** are unique to AI systems. Examples include measured accuracy on an ongoing evaluation set, user feedback signals like explicit thumbs up or thumbs down ratings, and automated scores from an AI-model-as-judge approach (discussed in the RAG evaluation and AI evaluation explanations).

The value of tracking metrics consistently over time, instead of only looking at individual traces, is that they let a team notice broader trends and gradual, easy-to-miss changes. For example, a team might notice that average response quality has been slowly declining over several weeks, even though no single trace, examined in isolation, would obviously look like a glaring failure.

---

## 10. Failure Analysis

Failure analysis is the deliberate, structured process of digging into cases where an AI system produced a poor result. The aim is to understand why the failure happened, and ideally to identify a broader, recurring pattern behind it. It avoids dismissing each bad response as an isolated, one-off occurrence.

This connects directly to both tracing and metrics. Metrics typically alert a team first that something is wrong overall, for example that quality scores have dropped or that user complaints have increased. Tracing then lets the team dig into specific cases and understand what happened in each. Failure analysis is the broader, more disciplined practice of doing this systematically and rigorously. It is not only reacting to problems one at a time as complaints come in.

Good failure analysis involves looking for patterns across a meaningful collection of failures, not treating each as a separate, unrelated incident. For example, a team might notice that a large cluster of recent failures all involve a type of question the retrieval step keeps handling poorly. Or it might notice that failures spiked right after a particular model or prompt update went out. This is analogous to the input-distribution-shift detection that some observability tools build in, which automatically notices when a meaningful cluster of new, similar-looking user queries starts appearing that the system wasn't originally prepared to handle. Systematic failure analysis turns individual, scattered incidents into lasting improvements. It feeds back into the prompt testing, regression testing, and prompt optimization practices covered in the previous LLMOps explanation, instead of each failure being fixed once in isolation and then forgotten.

---

## 11. Production Monitoring

Production monitoring is the ongoing, continuous, always-on operational practice that ties together everything in this section. It is the sustained discipline of continuously watching how an AI system behaves while it is live and used by real users, and being alerted quickly when something goes wrong.

This is different from the testing and evaluation work covered in the previous LLMOps explanation, and the distinction is worth being clear about:

- **Testing and evaluation** are primarily about checking a system's behavior before a change goes out to real users. They run the system against a defined, curated set of test cases to catch problems in advance.
- **Production monitoring** continuously watches the system's real, live behavior after it is already out there running for real users. It catches things that testing could not fully anticipate, no matter how thorough the testing was.

A well-designed production monitoring setup combines several pieces from this explanation into one cohesive, ongoing practice:

- **Tracing** to give visibility into individual cases when a team needs to dig deeper.
- **Metrics** tracked continuously over time to reveal broader trends and catch subtle, gradual degradation.
- **Clear, well-configured alerting** so the right people are notified quickly when something important changes for the worse.
- **Disciplined failure analysis** to turn whatever gets caught into lasting improvements.

Together, this closes the full loop built across this Week 9 section. Building a good AI system isn't just about the initial work of getting it built and working once. It's about a sustained, ongoing operational discipline that keeps it working well, reliably, over an extended time. Usage patterns shift, providers update the underlying models, and new, unanticipated edge cases keep showing up along the way.
