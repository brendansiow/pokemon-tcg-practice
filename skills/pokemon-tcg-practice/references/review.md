# Reviewing a game

Review both sides, win or lose. A win can hide mistakes and a loss can be well played.

## 1. Get the facts

Run [../scripts/record.js](../scripts/record.js) on the finished game's page, the same way as `look.js`: `record({ ai })`. Use the same AI seat you passed to `look` for this game, including when you played Player 1. If the result is cut short, ask for one turn at a time with `turn: 3`. It gives, per turn, both hands at the start, every step with the hand after it, and the board after it. An attack is filed under the turn that made it.

Reading it:

- The site counts both players' turns together. Give each player their own turn numbers, as in the game.
- `startHands` is after the draw for the turn. `boardAfter` already has the next player's draw in their hand.
- `Move … from=Deck to=Hand` is a card taken by a search. Cards drawn are not listed, so compare the hands of two steps.
- A search card with a `Play` and no such `Move` took nothing. That is easy to miss, and often a mistake.
- Choosing a new Active after a Knock Out is listed in the attacker's turn, but the other player chose it.
- Coin flips and concessions are not listed. Work them out from what happened next.

If you skipped the study, read the text of the cards in the player's deck now. You cannot prove a better play with a card you have not read.

If the record is gone, say the review is from memory of the public board, and mark every claim about their hand as a guess.

## 2. Judge each turn

For every turn of both players, work through this list before giving a verdict:

1. **What they knew then.** Their hand at that step, both boards, both discards, and cards shown earlier. The opponent's hand, the Prizes and later draws are for checking facts, not for judging. "You should have expected Boss's Orders" is fair. "They had Boss's Orders" is not.
2. **The best attack available,** and whether a Knock Out worth more Prizes was possible.
3. **Order.** Draw and search Abilities before choosing a Supporter. Bench before a Stadium that hurts the Bench. Use an Ability before evolving. Play what you need before shuffling your hand away.
4. **Wasted cards.** An Item with no useful target, counters that change nothing, Energy on a Pokémon about to be Knocked Out.
5. **What it gave the opponent.** Easy Prizes on the Bench, a damaged ex left Active.
6. **Next turn.** Was there a second attacker coming?

## 3. Prove each better play

Before you write "you should have…", trace it in the record:

- Each card it uses was in hand **at that step**, or name the search that finds it and the odds.
- It obeys the once-per-turn limits, counting what was already used.
- The Energy, damage and HP add up, including Tools and Weakness.
- The target was in play, and the card text allows it.

If one of these fails, drop the claim. If it depends on a draw, give the chance: with `N` unseen cards (deck plus Prizes), `K` of them useful, and `d` drawn, it is `1 − C(N−K, d) / C(N, d)`. Work it out with code when you can.

Then read your draft against the record once more, turn by turn, as if someone else wrote it. Remove anything you cannot point to. "I can't tell" is a fine verdict.

## 4. Write it

Start with one or two sentences: who won, what decided it, and the turn that mattered most.

**Your side** and **My side**, one table each:

| Turn | Verdict | What happened | Better play |
|---|---|---|---|
| 4 | Biggest improvement | … | … |

- Every turn gets a row. Verdicts: Best play, Fine, Small improvement, Mistake, Biggest improvement (once per side at most), Can't tell.
- For Best play, say briefly why it was right. Leave "Better play" empty for Best play and Fine.
- A last turn with nothing played, such as a concession, is "Can't tell".
- If you gave advice during the game, say so on that turn, and whether it was right.
- On your side, explain what you were thinking and what you turned down, so the player learns how the opposing deck sees the game. Be as hard on yourself as on them.

Then:

- **The turn that mattered most, step by step:** the board, the hand, the better line in order, what it leads to, and what it risks.
- **Luck:** name draws and flips that swung the game, apart from decisions.
- **One habit each:** the one change that would help most next game.

If the player disputes a point, check it in the record first. If they are right, say so, withdraw it and correct the notes.
