---
title: "Tool Calling"
description: "Enable reliable function calling, dynamic tool selection, schema-constrained structured outputs, and resilient external API integrations."
weight: 82
toc: true
---


## 1. Function Calling

Function calling is the foundational mechanism that makes tool use possible, so it's worth understanding clearly before anything else in this section. The idea is this: instead of a language model only being able to respond with plain, free-form text, it can also be given the ability to respond by saying, in a very specific, structured way, "I want to call this particular function, with these particular input values."

Here is how this works in practice. When you set up an agent, you describe to the language model, in advance, exactly which functions (often also called "tools") it is allowed to use. You give each one a clear name, a description of what it does, and a precise specification of what inputs it needs. For example, a "get_weather" function might need a "city name" as its input. Then, during the conversation, the model might decide that using one of these functions would help answer the current question. Instead of generating a plain text reply, it generates a specially structured response indicating which function it wants to call and with what input values. The surrounding system (not the model itself) then executes that function in the real world, takes whatever result comes back, and feeds that result back to the model. The model can then use it to continue forming its final answer.

There is an important detail here that trips up a lot of beginners. The language model itself never directly runs any code or reaches out onto the internet on its own. It only ever generates text, but a very specific, structured kind of text that says "please call this function with these inputs." (Some providers offer built-in tools that they run for you, but even then the model itself still only generates the request.) It is up to the surrounding application to notice that structured request, carry out the real action, and report the result back. This separation matters a lot for safety and control. It means a developer always has a deliberate checkpoint where they can inspect, validate, or even block a requested function call before anything real happens. The model doesn't have a direct, unsupervised, unchecked ability to act in the world on its own.

---

## 2. Tool Selection

Tool selection is the process, and the real underlying challenge, of an agent correctly figuring out which tool, out of possibly many available ones, is the right one to use for a given situation. It becomes a harder problem than it sounds once an agent has more than just a couple of tools.

Think about it from the model's perspective. Suppose an agent has access to twenty tools (a web search tool, a calculator, a database lookup tool, a weather checker, a calendar tool, and so on), and a user asks a somewhat ambiguous question. The model needs to reason about which of those twenty tools, if any, is the right fit for that request. It needs to get this right fairly reliably, because picking the wrong tool, or failing to recognize that a tool is needed at all, leads directly to a poor or wrong final answer.

A few practical things help make tool selection more reliable in real systems:

- **Clear, well-written tool descriptions** matter enormously. A tool that is vaguely described, like a function simply named "lookup" with a one-word description, gives the model far less to work with than a tool with a clear, specific name and a precise explanation of what it does and doesn't do.
- **Not overwhelming the model with too many tools at once** matters too. Much like a human faced with a wall of options, a model given an excessive number of tools, especially ones with overlapping or unclear purposes, tends to pick the correct one less reliably. This connects back to the Router pattern from the earlier Agent Patterns explanation, where narrowing down the relevant set of tools or paths ahead of time can improve overall reliability.
- **Good examples and clear instructions** in the surrounding prompt can further help guide a model toward recognizing which situations call for which tool.

---

## 3. Structured Outputs

Structured outputs means getting a language model to produce its response in a precise, predictable, well-defined format. An example is a specific structure with clearly named fields and specific data types. The alternative is loose, free-flowing natural language that a program would have to try to interpret or parse afterward.

Why does this matter so much for tool calling? For a tool call to work correctly, the surrounding application code needs to know exactly what input values the model is providing, in a format the code can use directly and confidently. It can't be left guessing or loosely interpreting something like "the model seems to want to search for something related to Paris weather, I think." Structured outputs solve this by having the model's response conform to a predefined structure. This is very often a JSON format, a common and simple way of representing structured data. The exact input the model wants to send to a function is then specified clearly and unambiguously. For example, it might be `{"city": "Paris", "units": "celsius"}`, rather than a vaguely worded sentence that a program would have to interpret.

This capability isn't just useful for tool calling. It is valuable any time you want a model's output to plug directly into another piece of software, without a human reading and interpreting free-form text first. Many modern language model APIs offer dedicated features to help enforce this reliably. A developer can specify the exact expected structure in advance, and get a strong, often technically enforced guarantee that the model's response conforms to it. That is more dependable than hoping the model formats its response correctly through good instructions alone.

---

## 4. API Integration

API integration is the general practice of connecting an agent to external APIs. These are the standard interfaces that software services and companies expose, so that separate pieces of software can communicate, exchange data, or trigger actions.

You've already learned much of the underlying concept in the very first explanation of this series, on LLM APIs. An API is simply a defined, standardized way for one piece of software to request something from another over the internet, and get a structured response back. Tool calling is largely about giving an agent the ability to make these kinds of API calls itself, through the function-calling mechanism described above. This is different from a human developer manually writing code that calls a fixed, predetermined API at a fixed, predetermined moment.

In practice, integrating an agent with external APIs involves a few concrete pieces of work:

- **Defining a clear tool description** that accurately explains what the API does and what inputs it needs.
- **Handling authentication properly.** Many APIs require a secret key or token to prove you're an authorized user. This needs to be managed securely and never exposed improperly.
- **Handling the response** in a way the agent can use well. Raw API responses can be verbose, complex, or full of extra technical detail the model doesn't need, so they sometimes need reformatting or simplifying before being handed back to the model.

Good API integration is about creating a clean, reliable, well-documented bridge between the agent's abstract, flexible reasoning and the concrete, structured way that real external services expect to be interacted with.

---

## 5. REST Tools

REST is one of the most common and widely used styles for designing APIs across the software industry. Understanding it a little will help make sense of a huge number of the tools an agent might be given in practice.

Without going deep into the technical details, REST is built around a few simple, consistent ideas. It organizes everything around "resources," which are specific pieces of data or things you can act upon, like "a customer," "an order," or "a product." Each is typically identified by its own web address. It then uses a small, standard set of actions to interact with those resources:

- **GET** fetches or reads a resource.
- **POST** creates a brand new resource.
- **PUT** or **PATCH** updates an existing resource.
- **DELETE** removes a resource.

Because so many companies and services have settled on this same style, once you understand the basic pattern, a huge number of real-world APIs start to feel familiar. They follow broadly the same shape and logic.

When we talk about "REST tools" in an agent context, we mean tools built to call these kinds of REST-style APIs on the agent's behalf. For example, a tool might let an agent fetch a customer's order history by calling a company's REST API. Another might let it create a new support ticket by sending a properly formatted request to a REST endpoint built for that purpose. Because REST is so widely adopted and consistent, building tools that wrap REST APIs for an agent is one of the most common and foundational ways of connecting an agent to real, useful, external capabilities.

---

## 6. Database Tools

Database tools give an agent the ability to read from, and sometimes write to, a structured database. The agent can look up specific stored records, run queries to find particular pieces of information, or, in some cases, create, update, or delete data.

This is an especially powerful and valuable category of tool, because a huge amount of useful, day-to-day business information lives in structured databases, not in loose documents or general web pages. Examples include a company's customer records, product inventory, order history, and internal analytics data. Letting an agent query this information directly means it can answer very specific, precise, factual questions, such as "how many units of this product do we currently have in stock?" A general knowledge model, or even a document-based RAG system, would have no reliable way of answering that on its own.

Database tools come with some important design considerations, because they can be significantly more powerful, and so significantly more risky, than a simple read-only search tool:

- **Read versus write access matters enormously.** A tool that only lets an agent look up existing information is generally much lower-risk than one that lets it modify or delete live data. Many well-designed production systems deliberately restrict agents to read-only database access. This avoids the real risk of an agent, through a reasoning mistake or an unexpected edge case, accidentally corrupting or deleting important data.
- **Query safety matters a lot.** Agents construct their own database queries based on their own reasoning. Well-designed systems need deliberate safeguards to prevent an agent, or a malicious actor manipulating it through crafted adversarial input, from constructing a harmful, overly broad, or dangerously unrestricted query that exposes or damages far more data than intended.

---

## 7. Search Tools

Search tools give an agent the ability to look up current, external information. This is most commonly done by searching the web. The category can also include searching within a specific, narrower document collection or knowledge base, connecting back to the semantic search and RAG concepts covered in detail earlier in this series.

This is one of the most common and valuable tools given to agents. It directly addresses one of the core problems behind RAG discussed at the start of this series. A language model's training data has a fixed cutoff date, and the model has no way of knowing about anything more recent or current, such as today's news, current prices, or the current status of something happening right now. A search tool lets the agent reach outside its frozen training knowledge and pull in fresh, current information at the moment it is needed, instead of being limited to whatever it learned during training.

In practice, a well-designed search tool typically works like this:

1. It takes a text query as its input, which the agent formulates based on what it is trying to find out.
2. It sends that query to an underlying search engine or a specific, defined knowledge source.
3. It returns a set of relevant results to the agent, which the agent then reads, interprets, and incorporates into its final response.

This connects directly back to several advanced RAG techniques covered earlier. Query transformation rewrites a vague or poorly worded question into a more effective search query before running the search. Re-ranking refines and improves a batch of initial results before they are used. These same techniques apply here, in the context of an agent deciding on its own exactly when and how to search for information as part of a larger task.

---

## 8. Browser Tools

Browser tools give an agent the ability to control and interact with a real web browser. A simpler search or page-fetching tool can already fetch and passively read the content of a webpage. A browser tool goes further. It can click on links and buttons, fill out and submit forms, scroll down a page to reveal more content, and navigate from page to page across a website, much like a human browsing the web.

This meaningfully expands what an agent can accomplish in the real world, well beyond what a search tool alone allows. A search tool helps an agent find and read relevant information. A browser tool lets an agent take real action on a live, interactive website. It could fill in and submit a contact form, click "add to cart" on a product, log into an account, or work through a live, multi-step process that requires several sequential interactions. The agent is no longer limited to passively reading static content.

Browser tools come with real added complexity, though:

- **Dynamic websites.** Modern websites are often complex and highly dynamic. An agent controlling a browser needs a reliable way to identify and interact with the right elements on a page (the right button, the right input field), even as a page's layout and structure change over time.
- **Elevated safety concerns.** A browser tool can take consequential, real-world actions, such as submitting a live purchase or changing real account settings. So the human-in-the-loop safeguards discussed in the earlier Agent Patterns explanation become especially important whenever an agent has this level of interactive browser capability.

---

## 9. File System Tools

File system tools give an agent the ability to interact directly with files. It can read the contents of an existing file, create a new file, modify or edit an existing file, or organize and manage files and folders more generally.

This category becomes especially important for agents whose core job involves actual documents or code. One example is a coding agent that needs to read existing source code files, make specific edits to them, and create new files while implementing a requested feature or fix. Another is a document-processing agent that needs to read through, summarize, and organize a large batch of files into a more useful, manageable structure.

As with database tools, the scope of file system access an agent is granted matters a great deal in practice. A well-designed production system deliberately limits and clearly scopes which files and folders an agent can access and modify. For example, it might restrict the agent to a designated project folder, rather than granting broad, unrestricted access to an entire computer's file system. The goal is to prevent an agent from accidentally reading or modifying something sensitive, important, or unrelated to its intended task. That mistake could arise from a reasoning error by the agent, or from a deliberately crafted, adversarial attempt by a malicious user to manipulate the agent into taking an unintended, harmful action outside its intended scope.

---

## 10. Code Execution

Code execution tools give an agent the ability to write and run real, executable code, and then see the actual results of running it. The alternative is only reasoning abstractly about what a piece of code would probably do, through its own language-based reasoning, without ever verifying that reasoning against real execution.

This is a powerful capability, and it's worth understanding why it matters so much. Language models aren't fundamentally calculators or code interpreters. They generate text based on patterns learned from training data. This means they can sometimes make small logical or arithmetic mistakes, especially on complex, multi-step calculations, because they are reasoning about the answer in the abstract instead of computing it. Giving an agent the ability to write and run real code changes this substantially. Instead of solving a complex math problem, or processing a large, complicated dataset, entirely "in its head," it can write an actual script to perform the calculation with full precision, and observe the verified result. It doesn't just generate an answer that sounds plausible, with no way to check it is correct.

Code execution tools are typically run inside a deliberately sandboxed, isolated environment. This is a restricted, contained space designed to prevent the code the agent writes and runs from causing unintended damage to the broader underlying system, or from accessing things outside its narrow, intended scope. This sandboxing matters enormously for safety. Code execution is one of the most powerful, and potentially highest-risk, categories of tool an agent can be given. Arbitrary code, if left completely unrestricted, could in principle do almost anything on the computer running it. So carefully containing and limiting what that code can do and reach is a critical design consideration.

---

## 11. Error Recovery

Error recovery is how well an agent handles things going wrong during a tool call. In any real-world system, things go wrong regularly. A website might be temporarily unreachable, an API might return an unexpected error, a search might turn up no useful results at all, or a piece of code the agent wrote might have a bug and fail to run correctly.

A poorly designed agent breaks down completely the moment something unexpected happens. It crashes outright, or it gets confused and effectively stuck, with no sensible way of handling or working around the problem. A well-designed agent is built to anticipate that these failures will inevitably happen, and to handle them gracefully when they do. It doesn't treat every failure as an unrecoverable, catastrophic dead end.

Good error recovery involves a few practical things working together:

- **Recognizing that an error has occurred.** The agent needs to distinguish a real failure from a normal, valid result. For example, a tool call returning "no results found" is fundamentally different from that same call crashing with a technical error.
- **Reasoning sensibly about what to do next.** It might try a different approach altogether. It might try the same action again, in case the failure was a temporary, transient issue. Or it might conclude that it can't currently complete this part of the task, and honestly communicate that limitation to the user. It shouldn't quietly give up without explanation, or worse, confidently make something up to paper over the failure.

This connects closely back to the Reflection pattern from the earlier Agent Patterns explanation. A well-designed agent reflects on whether its last action succeeded as intended, and uses that honest reflection to inform what it does next. It doesn't barrel ahead as though every action had gone exactly as planned.

---

## 12. Retry Strategies

Retry strategies are a more concrete piece of the broader error recovery picture. They focus on the practical question of when and how an agent (or the surrounding system running it) should try a failed action again, rather than giving up the first time something doesn't work.

This matters because not every failure is the same kind of failure, and treating them all identically often isn't the smartest way to handle things:

- **Transient failures** are temporary, and likely to succeed if you simply try again a short moment later. Examples include a web service that is briefly overloaded with a burst of traffic, or a one-off momentary network hiccup.
- **Persistent failures** are ones where trying the exact same action again, unchanged, is very unlikely to produce a different result. Examples include a tool call with structurally invalid or malformed input, or a user asking for something a tool is fundamentally not capable of doing, no matter how many times you retry.

A well-designed retry strategy takes this distinction into account. Common, well-established practices include:

- **Only retrying failures that look transient,** based on the type of error encountered, rather than blindly retrying everything.
- **Using "backoff,"** which means waiting progressively longer between each successive retry attempt. This avoids hammering a failing action over and over in rapid succession, which can make an already struggling system's problems worse.
- **Setting a firm limit on the maximum number of retry attempts.** Without a cap, a permanently broken action could leave an agent endlessly retrying forever, burning real time and cost without making progress. With a cap, the agent can recognize that this approach isn't working, and either try a genuinely different approach or honestly report the persistent failure to the user.

One more caution is worth knowing. Be careful when retrying actions that change things, such as creating an order or sending a payment. If the first attempt actually succeeded but the confirmation was lost, retrying could create a duplicate. This is why the idempotency idea from the production agentic systems material matters: operations designed so that repeating them produces the same result as doing them once are much safer to retry.
