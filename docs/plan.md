# Pokémon TCG Practice: build plan

**Goal:** a public plugin that studies a matchup, plays it and reviews it, in Claude and Codex.
**Spec:** [design.md](design.md)
**Constraints:** no dependencies; the helper never changes the page; no personal data or bundled guides.

## Review focus

1. Reading the board while the player's side shows: must return no hand, prompt or choices.
2. Reading the full record before the game ends: must refuse.
3. Setup: the player's hidden Active must not show.
4. The site changes its page: must stop with a clear message, not guess.
5. The player stops early: ends through the site's Concede, then the record opens.

## Tasks

- [x] **1. Page helper.** `skills/pokemon-tcg-practice/scripts/look.js` returns the board and the AI's own options; `record.js` returns the finished game. Tests in `tests/scripts.test.mjs` cover the review focus.
- [x] **2. Skill.** `SKILL.md` plus `references/` for study, rules, play and review.
- [x] **3. Packaging.** Manifests for Claude and Codex, README, licence. Both apps' own validators and installs pass.
- [x] **4. Trial.** A full game on tcgmasters.net using only the helper, and a review from its record. Then a run in Codex.
