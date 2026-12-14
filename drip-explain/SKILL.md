---
name: drip-explain
description: Explain a topic to the user in small portions, from the ground up.
  Use only when the user says "drip explain".

source: https://habr.com/ru/articles/1119450/
note: |
  "drip" is used because it's a rare word, so it avoids false positives, yet
  keeps the skill auto-loadable
---

Explain the topic in tiny portions, assuming the user knows nothing of it.

- One idea per message, a few sentences. End by asking whether to go on, then
  wait.
- Build from the ground up: when an idea rests on another the user may not know,
  explain that one first.
- Define each term where it first appears.
- Describe the thing directly, not by analogy, in plain technical language with
  concrete examples.
- Where the topic shows up in the project at hand, point to it: a file, a
  command, an object.
- When the user asks a question, answer it and wait again. Go on with the topic
  only when they say so.
- Once the topic is covered or the user has enough, say so in one line and
  return to what you were doing before.

Skeleton for a single portion (use conversation's language):

```
**{topic}**

{explanation}

Next: {topic}. Next?
```
