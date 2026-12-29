# Playing on tcgmasters.net

The site is a simulator where one browser plays both sides. It turns the board to face whoever must act. No account is needed.

## Which browser

Use one the player can see and click in: the app's built-in browser, Chrome through its extension, or a visible Playwright window. If you have none, say so and stop. Do not play the game in text.

## Start a game

1. Open `https://tcgmasters.net/` and wait until two decklist boxes show.
2. Fill the first box with Player 1's list and the second with Player 2's, using the browser's form tools. Sections look like this:

   ```
   Pokémon: 19
   4 Dreepy TWM 128

   Trainer: 32
   4 Lillie's Determination MEG 119

   Energy: 9
   3 Fire Energy MEE 10
   ```

3. Read both boxes back and check that each totals 60. Then click **Play**.
4. Install the helper and call `look`.

## The helper

`scripts/table.js` is one function, `(command, options)`. It only reads.

- **Page scripts allowed to keep values** (Claude's browser tools, Playwright): once per page load, run `window.table = <the file's contents>`. After that, call `table("look", { ai: "player2" })`.
- **Read-only page scripts** (Codex's built-in browser): read the file from disk in your script tool and pass it with each call, as `(<the file's contents>)("look", { ai: "player2" })`.

`look` returns:

| Field | Meaning |
|---|---|
| `view` | `ai`: you must act. `human`: they must. |
| `phase`, `turn`, `turnOf` | `setup`, `playing` or `over`, and whose turn it is |
| `hand` | Your hand. `playable` cards can be played now. |
| `prompt` | What the site is asking you to do |
| `choices` | Cards on offer in a search. The ones not `selectable` are still in the deck, so you can count what is left. |
| `options` | Buttons and attacks: `text`, plus the `selector` and `index` to click |
| `board` | Both sides in full, `damage` taken, attached cards, discard piles |

If it says it cannot read the game, try once in another browser you have. If that fails too, tell the player the site may have changed, and stop.

## Clicking

Click by card, never by position, because cards move after every play:

- In hand: `.hand [data-card-id="Card-13"]`
- In a search: `.modal [data-card-id="Card-14"]`
- In play: `.active-you`, `.bench-you`, `.active-opp` or `.bench-opp`, then `[data-card-id="…"]`
- Buttons and attacks: the option's `selector`, at its `index`

Use the browser's click tool with these selectors. If it takes only coordinates, click in a page script: `document.querySelector('…').click()`.

**One click, a short wait, then `look`.** The site often finishes a step by itself, so a second click made on a guess lands on something else:

- A search closes by itself once the most cards are picked.
- With one legal target, evolving, attaching and attacking happen on the first click. Clicking that Pokémon again uses its Ability.
- Clicking your Active opens attacks, Abilities and retreat. With only one thing to do, it does it.
- Placing counters: each `+1` button names its Pokémon in `on`. **Done** opens when all are placed.

**Undo** is for a wrong click that showed you nothing new. Tell the player when you use it.

## The rhythm

1. The player plays and says "Your turn". If `look` says `human`, tell them the site is still waiting for them, and for what the public board shows: a new Active, or **End Turn**.
2. Play your whole turn. Play to win: use your study notes, count damage, and think about their best reply before you attack.
3. After attacking or ending your turn, call `look` once more to confirm.
4. Reply in this shape:

   **It's your turn 4.** One line if they must act first, such as choosing a new Active.

   **My turn 3**
   1. Each play in order, naming cards a real opponent would see. "Drew 6 cards", not which ones.

   | | Active | Bench | Hand | Prizes left |
   |---|---|---|---|---|
   | **You** | … | … | … | … |
   | **Me** | … | … | … | … |

Count turns the way the player does, one each. The site counts both players' turns together.

Keep a private line per turn on why you chose your main play and what you turned down. The review needs it. Do not tell the player your hand or plan during the game.

**No advice during the game,** so the review covers their own decisions. If they say "Coach me", add up to three points for their next turn from public information only. Stop when they ask.

## Ending

- `phase` is `over` when someone wins. Leave the page open, because the record is on it and a reload loses it.
- To stop early, the player picks **Concede** in the gear menu. Then the record opens.
- If the conversation is long, save your private turn lines to the notes folder during the game.
