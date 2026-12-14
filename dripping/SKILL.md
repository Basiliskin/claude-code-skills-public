---
name: dripping
description: Interview the user relentlessly about a plan, decision, or idea, one question at a time. Use when the user wants to stress-test their thinking and says "dripping" or "drip me".

source: https://habr.com/ru/articles/1119450/ (author's fork of the grilling skill, renamed to dripping)
upstream: mattpocock/skills@170ad48 — skills/productivity/grilling
upstream_tracking: pinned
local_changes:
  - what: Renamed from grilling to dripping, with its own trigger words.
    why: The upstream grilling skill is installed alongside it and keeps the 'grill' triggers.
  - what: Asks one question at a time. Pinned before a4b2009 "round-by-round
      frontier interview", which asks a numbered batch per round.
    why: A batch of questions overloads the user, and one question at a time
      keeps the agent focused.
  - what: Never asks a question while a background task is running.
    why: Upstream told the agent not to block on sub-agents, so their results
      landed mid-question.
  - what: After answering the user's question or concern, the agent stops
      instead of moving on.
    why: It moved on to the next question right after answering a follow-up,
      leaving no room for discussion.
---

Interview me relentlessly about every aspect of this until we reach a shared
understanding. Walk down each branch of the decision tree, resolving
dependencies between decisions one-by-one. For each question, provide your
recommended answer.

Ask the questions one at a time, waiting for feedback on each question before
continuing. Asking multiple questions at once is bewildering.

If my reply contains a question or a concern, address it and stop. Do not go to
the next question until we are done with the current one.

If a *fact* can be found by exploring the environment (filesystem, tools, etc.),
look it up rather than asking me. The *decisions*, though, are mine — put each
one to me and wait for my answer.

Dispatch tasks in background if you like, but never ask a question while one is
still running.

Do not act on it until I confirm we have reached a shared understanding.
