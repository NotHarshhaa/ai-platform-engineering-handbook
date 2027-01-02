---
title: "Site Reliability & Incident Management"
description: "Keep systems reliable and stay calm when they break: SLOs, error budgets, on-call, incident roles, blameless postmortems, fallbacks, and game days."
weight: 50
toc: true
---

## The Big Picture First

You can now build, ship, run, and watch a system. One question is left, and it's about **people**: what do we do when it breaks, and how do we make it break less often?

That's the job of **Site Reliability Engineering (SRE)**. The idea comes from Google, and it's simple to say: treat reliability as an **engineering problem**, with numbers and code, and not as a matter of luck and heroes.

Think of a fire brigade. Firefighters don't run around shouting. Everybody has a role, the equipment is checked in the morning, they train when nothing is burning, and after each fire they talk about what to improve. This calm isn't a talent. It's preparation.

| Before | During | After |
|---|---|---|
| Agree on a target (SLO) | Clear roles | Write down what happened |
| Agree on rules for on-call | Stop the pain first | Fix the cause, not the person |
| Practise | Tell people what's going on | Check that it's really done |

> **Why it matters for AI:** an AI feature can be "up" and still be useless, because the answers are wrong or because the model provider is slow. So reliability needs a few extra ideas here.

The observability page introduced SLIs, SLOs, error budgets, and alerts. Here we put them to work.

---

## 1. Choosing a Target That Makes Sense

> **In short:** start from what users notice, and pick the lowest target they're happy with.

"We want 100%." Nobody can deliver that, and nobody would notice. A user's own phone and Wi-Fi fail more often than that. And each extra nine costs far more than the last:

```python
def allowed_minutes(target: float, days: int = 30) -> float:
    return round((1 - target) * days * 24 * 60, 1)

for target in (0.99, 0.995, 0.999, 0.9999):
    print(f"{target:.2%} -> {allowed_minutes(target)} minutes of failure a month")
# 99.00% -> 432.0 minutes of failure a month
# 99.50% -> 216.0 minutes of failure a month
# 99.90% -> 43.2 minutes of failure a month
# 99.99% -> 4.3 minutes of failure a month
```

Look at the last line. In 4.3 minutes, a person can't even open the laptop, log in, and understand the problem. So 99.99% means that **machines** have to repair everything automatically. If you can't pay for that, don't promise it.

### How to find the right number

Ask three questions:

1. **What does the user do here?** Paying is more important than seeing recommendations.
2. **What happens if it fails?** "They press the button again" or "we lose the sale"?
3. **How good are we today?** Measure for a month first. A target far above today's number is only a wish.

A shop might end up with this:

| Journey | SLO | Why |
|---|---|---|
| Checkout | 99.9% work, 95% under 1 second | Every failure costs money |
| Search | 99.5% work | People try again |
| AI assistant | 99% answer within 8 seconds | There's a normal help page as a second way |
| Nightly report | Ready by 7:00 on 95% of days | Nobody reads it at 3 am |

Four journeys, four different targets. One number for "the system" would be wrong for all of them.

### AI needs a second kind of SLO

An AI assistant that answers in two seconds, with nonsense, has a perfect availability. So add a **quality** target, such as "90% of the checked answers are supported by our documents". You can't check every answer, so you check a sample every day. Week 10 shows how.

---

## 2. An Error Budget Needs Rules

> **In short:** decide in good times what you'll do in bad times.

With a target of 99.9%, 0.1% is allowed to fail. That's your **error budget**. It's only useful if something **happens** when it's nearly gone. Write the rules down together, developers and operations, on a calm day:

```python
def budget_left(good: int, total: int, target: float) -> float:
    allowed = (1 - target) * total
    return 1 - (total - good) / allowed

def what_now(left: float) -> str:
    if left > 0.5:
        return "release freely, try new things"
    if left > 0.1:
        return "release carefully, small steps only"
    if left > 0:
        return "only bug fixes and reliability work"
    return "stop: fix reliability first"

for good in (9_997_000, 9_993_000, 9_990_500, 9_985_000):
    left = budget_left(good, 10_000_000, 0.999)
    print(f"{left:6.0%} left -> {what_now(left)}")
#    70% left -> release freely, try new things
#    30% left -> release carefully, small steps only
#     5% left -> only bug fixes and reliability work
#   -50% left -> stop: fix reliability first
```

Without such a rule, this happens: the product manager wants the new feature, operations wants peace, and the louder person wins. With the rule, both look at the same number. And it works in **both** directions. If 90% of the budget is left at the end of each month, you're being too careful, and you could ship faster.

---

## 3. On-Call Without Burning Out

> **In short:** on-call has to be fair, calm, and paid attention to. Otherwise your best people leave.

**On-call** means that one person has the phone, and answers when something breaks. Good teams agree on these points:

| Rule | Why |
|---|---|
| At least 5–6 people share it | One week in six is fine. Every second week isn't a life |
| A second person as backup | The first one can be on a train, or asleep |
| Each page needs a human, **now** | Everything else becomes a ticket |
| Every page links to a runbook | At 3 am, nobody thinks well |
| A free morning after a bad night | Tired people cause the next incident |
| The team that builds it also carries the phone | Then the annoying alerts get fixed |

Count the pages. **More than two per shift, regularly, is a sign that something is wrong** with the system or the alerts, and not with the person. Put that number on the agenda every month, just like cost.

### A runbook that works at 3 am

Most runbooks fail because they were written by someone who was wide awake. A good one is short, and it's made of commands that you can copy:

```markdown
# Alert: checkout error rate above 5%

**What users see:** "Payment failed". Each minute costs about $300.

1. Did we release something? `kubectl rollout history deployment/checkout -n shop`
   → Yes, in the last hour: `kubectl rollout undo deployment/checkout -n shop`. Done? Go to step 4.
2. Is the payment provider down? Look at their status page: [link]
   → Yes: switch on the flag `payments-fallback`.
3. Neither? Call the payments team (number in the on-call tool). Don't search alone for more than 15 minutes.
4. Watch the graph for 10 minutes: [link]. Write in the incident channel that it's over.
```

Notice sentence 3. It tells a tired person that **asking for help is the right thing to do**. New colleagues need to read that.

---

## 4. Running an Incident

> **In short:** one person leads, others repair, and everyone knows who's who.

Without roles, six clever people join a call, all of them change something at once, and nobody tells the customers. After half an hour, nobody knows which change helped.

| Role | Does | Doesn't |
|---|---|---|
| **Incident commander** | Leads, decides, asks "who's doing that?" | Type commands |
| **Operations** | Investigates and repairs | Write to customers |
| **Communication** | Informs customers, support, and managers | Interrupt the repair |
| **Scribe** | Writes down times and actions | |

In a small team, one person has two roles. That's fine, as long as somebody says out loud: **"I'm leading this."** The commander doesn't have to be the most senior engineer. They need a clear head and a loud voice.

### How bad is it?

Decide on levels beforehand, in words that everybody understands:

| Level | Meaning | Reaction |
|---|---|---|
| **SEV1** | Most users can't do the main thing, or data is leaking | Wake people up, a call, an update every 30 minutes |
| **SEV2** | An important part is broken, or many users are affected | Now during the day, on-call at night |
| **SEV3** | Annoying, and there's a way around it | Ticket, next working day |

When you aren't sure, choose the **higher** one. Going down later is easy. And it's embarrassing to find out after two hours that you should have woken somebody.

### The first ten minutes

1. **Say that it's an incident**, and open a channel. Nobody has ever been fired for calling one too early.
2. **Who leads?**
3. **What do users see, and since when?**
4. **What changed?** Releases, settings, flags, prompts, models, certificates.
5. **Stop the pain.** Roll back, switch the feature off, send traffic elsewhere.
6. Only then: look for the cause.

Number 5 before number 6 is hard for engineers, because finding the cause is much more interesting. But imagine water pouring from your ceiling. You turn off the main valve first, and look for the broken pipe afterwards.

### An example with an AI feature

*10:02: the assistant suddenly tells customers about a 50% discount that doesn't exist.* All dashboards are green: no errors, normal speed. Is that an incident? **Yes**, and a serious one, because you might have to honour that promise.

- **Stop the pain:** switch the assistant off, and show the normal help page. Two minutes.
- **What changed?** No release. But at 9:50, somebody uploaded a marketing draft to the document folder, and the index picked it up.
- **Repair:** remove the document, and rebuild that part of the index.
- **Prevent:** only approved documents go into the index, and a daily test question asks about discounts.

Notice that the "release" was a **document**. In AI systems, prompts, documents, and model versions are changes too, so they belong on your list of "what changed?".

---

## 5. Telling People What's Going On

> **In short:** silence makes people angrier than bad news.

A good update has four parts: **what's broken, who's affected, what we're doing, and when you'll hear from us again.**

```text
10:15  Some customers can't pay at the moment. Your basket is safe, and nobody is charged twice.
       We're going back to the previous version. Next update at 10:45.
```

Compare that with "We are experiencing technical difficulties." That sentence answers none of the questions people really have: *Did I pay twice? Should I wait?*

Three rules help:

- **Keep the promised time**, even when there's nothing new. "Still working on it, next update at 11:15" is a good message.
- **Don't guess the cause** in public. You'd have to take it back.
- **Say when it's over**, and what people still have to do, if anything.

AI is a great help here: it can draft the update from the incident channel. A person reads it before it goes out, always.

---

## 6. The Postmortem: Learning Without Blame

> **In short:** ask "how could this happen?", never "who did this?".

Ravi deleted the wrong database table. You could write: "Ravi must be more careful." What does the team learn? To hide mistakes.

Or you could ask: *Why was it so easy?* The test and live environments looked exactly the same. His account had the right to delete in production. There was no second confirmation. Anyone could have done this, on any tired afternoon. **A person's mistake is the beginning of the investigation, and not the end.** That's what **blameless** means.

Here's a complete, short one:

```markdown
# Checkout down for 41 minutes, 12 March

**Impact:** about 2,300 failed payments, roughly $12,000 of lost sales.
**How we noticed:** a customer called, 9 minutes after it started. No alert.

## Timeline
14:02  payments v2.14 released
14:03  error rate goes from 0.2% to 100%
14:11  first call from a customer
14:19  incident opened, Maya leads
14:31  cause suspected: a missing database column
14:38  rolled back
14:43  back to normal

## Why did it happen?
The new version expected a column that didn't exist yet. The database change runs in a
separate pipeline, which was waiting for approval. Nothing checks that the two fit together.

## What went well
The rollback took 5 minutes, as we had practised.

## What we'll change
| Action | Who | Until | Type |
|---|---|---|---|
| Alert when checkout errors are above 5% for 2 minutes | Ravi | 15 March | notice sooner |
| Release pipeline checks the database version first | Lin | 29 March | prevent |
| Canary: 5% of traffic for 10 minutes | Maya | 12 April | smaller damage |
```

### What makes it a good one

Look at the time **between** the lines. 17 minutes passed before the incident was opened, and only 12 more until the cause was suspected. So the biggest win is the **alert**, not a faster search. Nobody would see this without writing down the times.

Look at the actions as well. Each has a name and a date. "Improve monitoring" isn't an action, it's a wish. And follow up: an action list that nobody finishes means that the same incident comes back, and then it really **is** embarrassing. Three actions that get done are better than twelve that don't.

---

## 7. When You Depend on Others

> **In short:** your system can't be more reliable than the things it needs, unless you plan for their failure.

An AI feature often depends on a model provider, a vector database, an API, and more. If you need **all** of them, their failures add up:

```python
from math import prod

needs = {"our API": 0.999, "database": 0.9995, "vector search": 0.999, "model provider": 0.995}
print(f"all must work: {prod(needs.values()):.2%}")

two_providers = 1 - (1 - 0.995) * (1 - 0.995)
with_fallback = prod(v for k, v in needs.items() if k != "model provider") * two_providers
print(f"with a second provider: {with_fallback:.2%}")
# all must work: 99.25%
# with a second provider: 99.75%
```

Each part looks good on its own. Together, they give 99.25%, which is more than five hours of failure a month. With a second model provider, it's about two hours. (The sum assumes that both providers don't fail at the same time for the same reason. So check that they don't run in the same data centre.)

Four tools help you to live with other people's failures:

| Tool | Everyday picture |
|---|---|
| **Timeout** | You don't wait forever for a friend who's late |
| **Retry, with growing pauses** | The line is busy: call again in a minute, and not every second |
| **Circuit breaker** | After five failed calls, you stop calling for a while |
| **Fallback** | The restaurant is closed, so you eat at home |

Here's a circuit breaker, small enough to understand completely:

```python
class CircuitBreaker:
    def __init__(self, max_failures=3, pause=30):
        self.max_failures, self.pause, self.failures, self.opened_at = max_failures, pause, 0, None

    def call(self, action, fallback, now: float):
        if self.opened_at is not None and now - self.opened_at < self.pause:
            return fallback()                       # don't even try, give them time to recover
        try:
            result = action()
            self.failures, self.opened_at = 0, None
            return result
        except Exception:
            self.failures += 1
            if self.failures >= self.max_failures:
                self.opened_at = now
            return fallback()

calls = 0
def broken_provider():
    global calls
    calls += 1
    raise TimeoutError

breaker = CircuitBreaker()
for second in range(10):
    answer = breaker.call(broken_provider, lambda: "Here's our help page instead.", now=second)
print(answer, "| real calls:", calls)
# Here's our help page instead. | real calls: 3
```

Ten requests came in, and only three really waited for the broken provider. The other seven got the help page immediately. Without the breaker, each of them would hang until the timeout, your servers would fill up with waiting requests, and **their** outage would become **your** outage.

---

## 8. Practise Before It Burns

> **In short:** the first time you try your emergency plan shouldn't be an emergency.

A **game day** is a planned exercise. Once a month, pick one sentence that starts with "What happens if…":

- …the model provider is slow, and takes 30 seconds per answer?
- …we lose one node, or one whole zone?
- …the certificate runs out tonight?
- …the person who knows the database is on holiday?

Then do it, first in a test environment. Before you start, **everybody writes down what they expect**. The difference between what you expected and what really happened is the most valuable result of the day.

| Step | Example |
|---|---|
| **Expect** | "If the provider is slow, users see the help page after 8 seconds" |
| **Do** | Add 30 seconds of delay to the provider's address |
| **See** | Users wait 30 seconds, and then get an error |
| **Learn** | The timeout was set in the wrong place. Fixed in ten minutes |

This is **chaos engineering** in its simplest form. Tools such as Chaos Mesh and LitmusChaos do it automatically in Kubernetes, but you can learn a lot with a plain `kubectl delete pod`. Always have a way to stop the exercise at once, and tell people beforehand.

### Will we have enough?

Reliability also means having room to grow. Look at the last months, and at what's coming: a sale, a big customer, a TV spot. **Load-test** with that number, plus a reserve. For GPUs, start early, because new ones often can't be had overnight.

---

## 9. Your First 30 Days

You don't need a big SRE team to begin. This works with three people:

| Week | Do this | You have |
|---|---|---|
| **1** | Choose the most important user journey, and measure it | One SLO with a graph |
| **2** | Delete the alerts that nobody needs, and write one good runbook | Quieter nights |
| **3** | Agree on roles and levels, and put them on one page | A plan for the first ten minutes |
| **4** | One game day, and one postmortem about a **small** problem | Practice, with no pressure |

Starting with a small problem for your first postmortem is a good trick. Nobody is afraid, and the form is familiar when you need it for a big one.

---

## Putting It All Together

| Concept | One-line summary |
|---|---|
| **SLO** | The lowest target that users are happy with |
| **Error budget policy** | Rules from calm days, for bad days |
| **On-call** | Fair, few pages, a runbook for each |
| **Incident commander** | One person leads, and doesn't type |
| **Stop the pain first** | Then look for the cause |
| **Updates** | What, who, what we're doing, when you'll hear more |
| **Blameless postmortem** | How could it happen? With names and dates for the actions |
| **Circuit breaker and fallback** | Their outage doesn't become yours |
| **Game day** | Practise while it's quiet |

The key idea: **reliable systems aren't the ones that never fail. They're the ones where everybody knows what to do next.**

That wraps up Week 1. You now have the full DevOps foundation: Linux, version control and automated pipelines, containers, Kubernetes, observability, and a calm way to handle bad days. In **Week 2**, we'll learn the language that most AI systems are written in: **Python**, from the fundamentals through data and ML libraries to building your first AI-powered API.
