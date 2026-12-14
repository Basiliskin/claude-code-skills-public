# Tinker doc map — where to verify things

Base URL: `https://tinker-docs.thinkingmachines.ai`. This map lists **where** to look, never **what** the answer is. Read the page live before you state anything from it. If a URL 404s, read the base URL's navigation to find the page's new address, and fix this file.

| Need to verify… | Page |
|---|---|
| What Tinker is, what it can/can't do | `/tinker/` |
| Install, login / API key, billing setup, first SFT & RL code | `/tinker/quickstart/` |
| Short code snippets for every core call | `/tinker/sdk-cheatsheet/` |
| The training loop in plain terms | `/tinker/training/overview/` |
| **Model names, which are free, which are retiring, prices** | `/tinker/models/models_and_pricing/` (also machine-readable: `/tinker/models.json`) |
| Retirement dates | `/tinker/model-deprecations/` |
| How a training example (Datum) is built | `/tinker/datum/` |
| LoRA, rank, learning-rate rules | `/tinker/lora-primer/`, `/tinker/learning-rate-guidance/` |
| Loss functions (cross-entropy for SFT, RL losses) | `/tinker/losses/` and sub-pages |
| Turning chat messages into tokens (renderers / chat templates) | `/tutorials/core-concepts/rendering/` |
| Saving, resuming, downloading weights | `/tinker/checkpoints-and-weights/`, `/tinker/howto/checkpoints/` |
| Testing a checkpoint | `/tinker/howto/test_checkpoints/` |
| Checkpoint storage limits and price | `/administration/checkpoint-storage-pricing/` |
| CLI commands (auth, billing, checkpoint, session) | `/tinker/cli/auth/`, `/tinker/cli/billing/`, `/tinker/cli/checkpoint/`, `/tinker/cli/session/` |
| Exact method signatures | `/tinker/api-reference/<client>/` (serviceclient, trainingclient, samplingclient, restclient, types) |
| Beginner tutorials (in order) | `/tutorials/` — 101 hello-tinker, 102 first-sft, 103 async-patterns, 104 first-rl, 2xx core concepts, 3xx cookbook abstractions, 4xx advanced |
| Ready-made recipes (chat SFT, math RL, distillation, DPO…) | `/cookbook/`, `/cookbook/recipes/<name>/`, `/cookbook/supervised-learning/` |
| Evaluation / benchmarks | `/cookbook/eval/` |
| Exporting weights (HuggingFace, LoRA adapter) | `/cookbook/deployment/` and sub-pages |
| Serving a trained model | `/tinker/serving/overview/` |
| What changed recently | `/changelog/` |
| Help from Tinker | `/support/` |

Console (keys, billing, checkpoints): `https://tinker.thinkingmachines.ai/` — the user opens it in their own browser.
Source code: `https://github.com/thinking-machines-lab/tinker` and `https://github.com/thinking-machines-lab/tinker-cookbook`.

## Notes learned while building this skill (re-check before relying on them)

- Tinker trains with **LoRA only**, not full fine-tuning. (Source: `/tinker/`, read 2026-12-10.)
- Examples on different pages use different models and ranks (the quickstart and the cheatsheet differ). Always pick the model from the **models page**, not from an example.
- Some models have a free tier with limits. Check the models page for which ones and what limits.
