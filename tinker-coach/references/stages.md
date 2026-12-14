# Stages of the journey

Each stage lists what to verify (pages in `doc-map.md`), the steps in plain words, and **done when**, the check that the stage is finished. Give one step at a time. Skip a stage only when the user's goal does not need it, and say so.

## Stage 1 — Account and key

- Verify on: quickstart page (account, Console, billing, login/API key).
- Steps: create an account in the Console → set up billing (or confirm the free tier fits) → log in with the documented CLI command, or set the API key as an environment variable as the docs say.
- Teach: what an API key is (a password for programs), and why it never goes in chat or in a git-committed file.
- **Done when:** the user is logged in and has an API key ready, without ever showing it to you.

## Stage 2 — Install and "hello"

- Verify on: quickstart (install commands), tutorial 101 hello-tinker.
- Steps: check Python and `uv` are installed (give the commands and expected output) → create the project folder and install the packages exactly as the quickstart says → run the smallest documented sampling example (ask a base model a question).
- After the install, use the **SDK** check (Rule 1) to confirm the method names in the user's installed version.
- **Done when:** the user sees a model's answer printed in their terminal.

## Stage 3 — Try without training (the cheap test)

- Verify on: cheatsheet / quickstart sampling section, models page.
- Steps: pick 3–5 of the user's own example inputs → sample a suitable model with a good prompt → compare its answers to what the user wants.
- **Done when:** the user judges the answers. If they are good enough, celebrate: they don't need to train, and you help them use prompting. If not, write down *what exactly* is wrong. That becomes the training target.

## Stage 4 — Prepare the data

- Verify on: datum page, rendering tutorial, cookbook supervised-learning / chat-sl recipe (pick whichever documented format is simplest for the user's data).
- Steps: agree on a format (often a JSONL file of chat conversations; confirm on the docs) → convert 10–50 examples first → split off a few for testing that are never trained on → check a couple by eye together.
- Teach: what training examples, tokens, and a "test set" are, and why the model must not see the test examples.
- **Done when:** a small data file exists, loads without error, and the user has looked at 2–3 rendered examples.

## Stage 5 — A tiny first training run (SFT)

- Verify on: tutorial 102 first-sft, quickstart SFT section, lora-primer, models page (price), learning-rate guidance. Prefer a documented cookbook recipe or tutorial over a hand-written loop (Rule 2).
- Steps: estimate the cost and get a "yes" → run a few steps on the tiny dataset → watch the loss number go down → save a checkpoint for sampling.
- Teach: what "loss" means (how surprised the model is by the right answer, so lower is better), and what one training step is.
- **Done when:** training finished, the loss went down, and a checkpoint path (`tinker://…`) is written into `TINKER-JOURNEY.md`.

## Stage 6 — Test the result

- Verify on: test_checkpoints how-to, sampling from a checkpoint in the quickstart.
- Steps: sample the trained checkpoint on the held-back test examples → compare with Stage 3's answers and with the success measure from the interview.
- **Done when:** the user has a clear verdict: better, same, or worse. Record it.

## Stage 7 — Improve (only if needed)

- One change per run, in this order of simplicity: fix or clean the data → add more examples → train more steps → adjust the learning rate following the docs' guidance → try a bigger model. Re-estimate the cost each time.
- RL, preference training (DPO), and custom losses only when SFT clearly cannot express the goal. Explain why, then verify the matching tutorial before going on.
- **Done when:** the success measure from the interview is met, or the user decides to stop.

## Stage 8 — Use or download

- Verify on: checkpoints-and-weights, cookbook deployment pages, serving overview, checkpoint storage pricing.
- Steps: depending on the interview answer, either use it in Tinker, or export/download the weights as documented. Mention storage limits and cost, and how to delete old checkpoints.
- **Done when:** the user can use their model the way they planned.
