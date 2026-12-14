---
name: hit-game-spec
description: Suggest mobile game ideas with a real chance of becoming popular, and turn a chosen or given idea into a one-page concept spec with an honest popularity scorecard, a Go / Rework / Kill verdict, its top risks and the cheapest test for each. Use whenever the user wants game ideas or pitches one for phones — "give me game ideas", "what game should I make", "suggest a hit game", "I have an idea for a game", "spec this game", "would this game be popular", "score my game concept", "what's wrong with my game idea", "make this game more addictive" — and for casual, hyper-casual or hybrid-casual concepts, even when they don't say "spec" or "scorecard". Not for building the game, writing its code or drawing its art.
---

# Hit game spec

Suggest game ideas, and turn a one- or two-sentence idea into a one-page concept and a scored verdict on its chances on the mobile stores. The aim is not to flatter the idea or to predict a hit (nobody can), but to find the reasons it would fail while they are still cheap to fix, and to name the smallest test that would settle each one.

The audience is a solo or small-team developer who will build what the page says. Write for them: plain words, concrete numbers, no investor fluff.

## Why these checks

Most mobile games that fail are not bad ideas. They fail in a few repeatable ways, and each check below exists because of one:

- **The core verb is not fun by itself.** The one action the player repeats (steer, merge, aim, stack) has to feel good in the first 10 seconds, before any upgrade or story. If the game automates it away (units fire on their own *and* walk on their own), the player becomes a passenger.
- **Controls don't match what the player means.** On a phone, players tap *where they want to go* or *what they want to hit*. A scheme that reads taps as abstract commands ("turn left") feels broken however well it is coded.
- **Scale and speed fight the player.** Board size, entity size, speed and reaction time decide whether a choice is possible at all. A line 8 units long on a board 9 squares wide, stepping 6 times a second, bounces off walls more than it is steered.
- **No real decisions.** Retention comes from choices with visible consequences: the risky shortcut or the safe detour, spend now or save.
- **It can't be shown in an ad.** Hybrid-casual games live on paid installs. If the hook can't be shown in a 3-second clip with no text, installs will cost too much.
- **The genre is crowded and the idea is only a re-skin.** A new theme on a crowded genre loses to the incumbents' budgets.

## Suggesting ideas

Use this when the user has no idea yet or asks for ideas. When they bring an idea, still offer 2–3 twists on it (see the end of this section).

1. **Take the constraints.** Use whatever the user gave: a genre, theme, audience, team size, engine, art they can make, or how long they can spend. Don't interview them; when nothing is given, assume a solo developer, 2–3 months to a soft launch, simple 2D art.
2. **Generate 8–10 candidates** using several of these methods, not just one, so the list isn't ten re-skins of the same thing:
   - **Flip a familiar genre:** play the other side (defend → attack, the monster instead of the hero), or reverse the goal.
   - **A proven verb in a fresh setting:** a verb players already love (merge, stack, slice, draw a path, aim and release) in a theme its genre hasn't used yet.
   - **Add a decision to a hyper-casual verb:** keep the one-tap feel and add a risk-or-reward choice and a light meta, which is the hybrid-casual recipe.
   - **Combine two proven loops:** one for the second-to-second action and one for the meta (runner action with a base-building meta, puzzle with a collection meta).
   - **From the user's strengths:** what their engine, art style or past projects make cheap to build well.

   Describe genres and mechanics, never a copy of one specific existing game: no borrowed names, characters or levels.
3. **Quick-score each candidate** on the three dimensions that kill most ideas early: hook clarity, core verb feel and market position, from `references/scorecard.md` (read it first). One short reason per score is enough here.
4. **Shortlist the best 3.** For each, give the hook in one sentence, the core verb, the 3-second ad, the biggest risk and the cheapest test for that risk. Rank them, and say which one you'd build and why.
5. **List the rest briefly**, one line each with its quick score, so the user can pick one you passed over.
6. **Offer the full spec.** Ask which one to spec, recommending your top pick. When the user picks, run "Specifying an idea" below on it. Save the idea list as `docs/concepts/ideas-<topic>.md` so the candidates aren't lost.

**Twists on a given idea:** after a full spec, add 2–3 variants that keep the user's core but fix the weakest scores (a different control mapping, the reversed role, a stronger meta). Give each a one-line hook and the dimension it raises. Put them under "If you rework it", or under a "Twists" heading when the verdict is Go.

## Specifying an idea

1. **Read the idea.** If one missing fact would change the verdict (who the player is, or the reference game they have in mind), ask up to 3 short questions in one round and give your guess for each so the user can just say "yes". Otherwise don't ask: state your assumptions at the top of the page and carry on.
2. **Find comparable games.** Name 3–5 real games with the same core verb or hook, and say what each proves (that the verb works, that the market is crowded, or that a twist like this has failed). If you can search the web, use it to check that they exist and are still live, and that the genre is still selling; mark anything you could not check as *unverified*. Never invent download numbers or revenue.
3. **Write the concept** (format below). Make it concrete enough to prototype: actual numbers for session length, board or level size, speed, count of things on screen.
4. **Score it** using `references/scorecard.md`. Read that file before scoring. Every score needs one line of evidence from the concept or the comparable games; a score without a reason is a guess.
5. **Give the verdict and the tests.** The top 3 risks, each with the cheapest test that would prove or kill it, and the number that counts as a pass.
6. **Save and summarize.** Save the page as `docs/concepts/<idea-slug>.md` in the current repository (or in the current folder when there is none), then reply with the verdict, the total score and the top risk in 3–5 lines, plus the file path.

## Page format

Keep it to one page (roughly 80–120 lines). Use this structure:

```markdown
# <Working title> — concept

> <The hook in one sentence a stranger understands: who you are, what you do, why it's fun.>

**Assumptions:** <only those you made instead of asking>

## The game
- **Core verb:** <the one action repeated every few seconds, and why it feels good>
- **First 10 seconds:** <what the player sees and does, with no tutorial text>
- **Controls:** <one thumb; what a tap, swipe or hold means; what happens on a mistake>
- **Loop:** <moment (seconds) → level (1–3 min) → meta (days)>
- **Numbers:** <board/level size, speed, things on screen, session length, levels at launch>
- **Decisions:** <the 2–3 real choices the player makes and what each costs>
- **Progression & retention:** <what brings them back tomorrow>
- **Monetization:** <ads / IAP / both and where they appear; why it fits this player>
- **The ad:** <the 3-second clip that sells it, described shot by shot>

## Comparable games
| Game | Same as ours | What it proves |
|---|---|---|

## Scorecard
| Dimension | Score (1–5) | Evidence |
|---|---|---|
| ... 8 rows from references/scorecard.md ... |
| **Total** | **x / 40** | |

**Verdict: Go / Rework / Kill** — <one line why>

## Top risks and cheapest tests
1. **<risk>** — Test: <smallest build or experiment> · Pass if: <number>
2. ...
3. ...

## If you rework it
<Only for Rework: the 1–3 changes most likely to lift the weakest scores.>

## Twists
<2–3 variants: a one-line hook each, and the dimension it raises.>
```

## Judgement notes

- **Be honest.** A friendly Kill now saves months. Name the weakest dimension plainly, even when the user is excited. Don't pad a Rework with praise.
- **Fix the idea, not just the numbers.** When a score is low, propose the change that raises it (a different control mapping, a bigger board, a decision to add), not "improve the onboarding".
- **Prefer the core verb over features.** Meta-progression, story and cosmetics can't save a dull verb. If the verb is weak, the first test is a prototype of only that verb.
- **Metrics are rules of thumb, not promises.** Present benchmark numbers as ranges with "roughly" (see the scorecard reference). Never promise a hit.
