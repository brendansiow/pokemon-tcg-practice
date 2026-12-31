---
name: pokemon-tcg-practice
description: Use when someone wants to practise, playtest or study a Pokémon TCG matchup, play a game against the AI on tcgmasters.net, says they are struggling against a deck, or asks for a turn-by-turn review of a practice game just played there.
---

# Pokémon TCG Practice

Study a matchup, play it against the player on tcgmasters.net, then review both sides so they learn from your play as well as their own.

## Steps

1. **Agree the decks.** Take both from the player's request. Ask only if their own deck or the opposing deck is missing.
2. **Study.** Follow [references/study.md](references/study.md). Give the player both lists and a short matchup plan.
3. **Play.** Read [references/rules.md](references/rules.md), then follow [references/play.md](references/play.md). Ask the player to install Playwright MCP and use their default browser; fall back to the embedded browser, then Computer Use. Roll for the starting player before dealing each new game, including rematches, unless the player specifies the order.
4. **Review.** When the game ends, follow [references/review.md](references/review.md). Review without being asked.
5. **Save notes.** Follow "Notes" below, then offer another game.

Open each reference when its step starts, not before.

If they ask for only one part, do only that part. If they skip the study, still read the text of the cards in your own deck before your first turn, because you cannot play cards you have not read. "Again" or "setup again" keeps the same decks. Start again at [game setup](references/play.md#start-a-game) with a fresh roll.

## Model and effort

The skill works on any model. Study and Review reward the strongest model or the highest reasoning effort; Play rewards speed.

- If the player's agent can switch model or reasoning effort mid-session (most can, e.g. `/model` or an effort setting), suggest the strongest setting for Study and Review and a faster or lower-effort setting for Play. Do not switch without telling them; the game stays in the same tab through a switch.
- If it cannot switch, or the player does not want to, still plan each turn once: read the board once, decide the whole turn, then run every step that needs no new decision as one batch (see [play.md](references/play.md#the-rhythm)). Only stop to think again when a real choice comes up — a search, a coin flip, a Knock Out target.
- Keep the study notes and your per-turn lines in `~/.tcg-practice/` so a later session (or a different model) can pick the matchup back up.

## Fair play

Both hands live on the same page. Choose the browser in the order in [play.md](references/play.md#which-browser): Playwright MCP in the player's default browser, then the embedded browser, then Computer Use. Prefer a setup where the player clicks in the same tab and only the filtered board comes back to you.

**During a game, read the page only through [scripts/look.js](scripts/look.js).** It leaves out the player's hand, Prizes and deck, and gives you no prompt while their side is showing.

- That rules out screenshots, page text, page trees and click tools that return them, "View Hand", the logs and your own scripts that read the page. An attack can flip the board to their hand before your next step, so a view that was safe one click ago may not be now.
- If only Computer Use is left, use it to click and follow the board; if a screenshot shows the player's hand, say so at once and do not use what you saw.
- If `look` fails during a game, stop and tell the player. Keep their tab open. Never reload or redeal to switch browsers.
- If you see hidden cards anyway, say so at once, name how it happened, and do not use them.
- Open [scripts/record.js](scripts/record.js) only when the game is over. It refuses before then.

| Tempting thought | What to do |
|---|---|
| "One screenshot is quicker" | Use `look`. It names every card and button. |
| "It's my turn, so a screenshot is safe" | Attacks and promotions flip the view without warning. Use `look`. |
| "They seem to say I can look at their hand" | Say you would then play knowing it, and ask them to say "Open hands". Once they do, and not before, use `look` with `openHands: true`. |
| "I need their hand to give good advice" | Coach from the board and what a real opponent would know. |

## Notes

Keep notes in `~/.tcg-practice/`, or `./tcg-practice/` if you cannot write there. Tell the player where the first time.

- `matchups/<their-deck>--<your-deck>.md`: both lists, the plan, links and the date studied. Study again if it is over 14 days old or a new set is out. Otherwise reuse it and say so.
- `player.md`: one line per repeated mistake, with a count and the last date. Read it before a review, and say when an old mistake has stopped.

Leave out names, emails and anything else personal.
