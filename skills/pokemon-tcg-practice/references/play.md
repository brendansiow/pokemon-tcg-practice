# Playing on tcgmasters.net

The site is a simulator where one browser plays both sides. It turns the board to face whoever must act. No account is needed.

## Which browser

Use one the player can see and click in: the app's built-in browser, Chrome through its extension, or a visible Playwright window. If you have none, say so and stop. Do not play the game in text.

## Start a game

Before dealing each game, including a rematch, roll a fair six-sided die once with a tool, e.g. `node -p "require('node:crypto').randomInt(1, 7)"`. Announce the roll and who starts. If the player requested a specific order or seat, use that instead. Keep the same seats through setup, mulligans, play and review. A repeat roll is valid.

| Roll | Player 1 (first box, goes first) | Player 2 (second box) | Your `ai` value |
|---|---|---|---|
| 1–3 | Human | AI | `"player2"` |
| 4–6 | AI | Human | `"player1"` |

1. Open `https://tcgmasters.net/` and wait for two decklist boxes. If the site offers a starting-player choice, select Player 1.
2. Fill both in the assigned order with the browser's form tools. The menu above each box fills it with a featured deck. For any other list, use this shape:

   ```
   Pokémon: 19
   4 Dreepy TWM 128

   Trainer: 32
   4 Lillie's Determination MEG 119

   Energy: 9
   3 Fire Energy MEE 10
   ```

3. Check that the site supports every card, at `https://tcgmasters.net/#cards`. If one is missing, name it and ask what to swap. Read both boxes back and verify each 60-card list against its assigned seat. Save your seat as `ai` before the first board read. Then click **Play**, wait two seconds, and call `look`.
4. **Setup.** If `view` is `ai`, choose your Active and any Bench Pokémon, with **Done** after each. If it is `human`, ask the player to choose theirs. The site places the Active itself when a side has only one Basic. Setup order can differ from turn order. Confirm the starter with `turnOf` once `phase` is `playing`. If the site picked a different starter, report it and follow the board. Never swap the seats or redeal after seeing cards.
5. Make sure the player can see the browser. If your tools say it is hidden, show it or tell them how.
6. Tell the player who goes first, both Actives, the hand sizes, and any `mulligans`. If you start, play your first turn as soon as setup is complete and you have read your cards. When the player is up, say "Play in the browser, press **End Turn**, then tell me 'Your turn'". Keep their hand private and give advice only if asked.

**Before your first turn,** read the current text of every different card in your deck, if you have not already: `https://limitlesstcg.com/cards/<SET>/<number>`, using the codes in the decklist.

## The helper

Pass the saved seat to [../scripts/look.js](../scripts/look.js) on every call. In the examples below, `ai` is your seat string for this game. If the script cannot keep variables, substitute the actual quoted seat. If resuming a game, recover the original assignment before reading the board. Ask the player if unsure.

- **Page scripts that can keep values** (Claude's browser tools, Playwright): once per page load, run `window.look = <the file's contents>`. After that, call `look({ ai })`.
  Paste the code as plain text, exactly as it is in the file. Do not encode it (base64 or similar), because one mistyped character breaks it. If it fails, read the file again and paste it again before you give up.
- **Read-only page scripts** (Codex's built-in browser): read the file from disk in your script tool and pass it with each call, as `(<the file's contents>)({ ai })`.

`look` returns:

| Field | Meaning |
|---|---|
| `view` | `ai`: you must act. `human`: they must, even if it is still your turn, such as choosing a new Active after a Knock Out. |
| `phase`, `turn`, `turnOf` | `setup`, `playing` or `over`, and whose turn it is |
| `hand` | Your hand. `playable` cards can be played now. |
| `prompt` | What the site is asking you to do |
| `choices`, `pickUpTo` | Cards you can take in a search, how many, and which are `picked` |
| `cannotPick` | The other cards in that search, counted. In a deck search this is the rest of your deck, so a missing card is in your Prizes. |
| `options` | Buttons and attacks: `text`, plus the `selector` and `index` to click |
| `board` | Both sides in full, `damage` taken, attached cards, discard piles |

If it says it cannot read the game, try once in another browser you have. If that fails too, tell the player the site may have changed, and stop.

## Clicking

Click by card, never by position, because cards move after every play:

- In hand: `.hand [data-card-id="Card-13"]`
- In a search: `.modal [data-card-id="Card-14"]`
- In play: `.active-you`, `.bench-you`, `.active-opp` or `.bench-opp`, then `[data-card-id="…"]`
- Buttons and attacks: the option's `selector`, at its `index`

**Click, wait and look in one page script.** Decide the next click only after reading the result:

```js
document.querySelectorAll('.hand [data-card-id="Card-13"]')[0].click();
await new Promise((r) => setTimeout(r, 1000));
look({ ai }); // return this
```

Do not use a click tool that sends back the page after each click, as Playwright's `browser_click` does. That copy can hold the player's hand. If your page scripts are read-only, as in Codex's built-in browser, click with a locator that returns nothing, then run `look`.

The site often finishes a step by itself, so a second click made on a guess lands on something else:

- A search closes by itself once the most cards are picked.
- With one legal target, evolving, attaching and attacking happen on the first click. Clicking that Pokémon again uses its Ability.
- Clicking a Pokémon opens its attacks, Abilities and retreat. **With only one of these available, it happens at once, and that can be the attack that ends your turn.** Do everything else first.
- An attack can stop to ask you something, such as "Draw up to 6?". Keep answering until `view` is `human` or `phase` is `over`.
- Placing counters: each `+1` button names its Pokémon in `on`. **Done** opens when all are placed.

**Undo** is for a wrong click that showed you nothing new. Tell the player when you use it.

## The rhythm

1. When `view` is `ai`, go to step 2. When `view` is `human`, wait for the player to say "Your turn" and check again. If `view` is still `human`, tell them the site is still waiting for them, and for what the public board shows: a new Active, or **End Turn**.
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

Count turns separately for each side. After your turn 3, it is their turn 3 if you started or their turn 4 if they started.

Keep a private line per turn on why you chose your main play and what you turned down. The review needs it. Do not tell the player your hand or plan during the game.

**No advice during the game,** so the review covers their own decisions. If they ask for advice, in any words, add up to three points for their next turn, from public information only. "Coach me" means every turn until they say stop. Note what you advised, for the review.

## Ending

- `phase` is `over` when someone wins. Leave the page open, because the record is on it and a reload loses it.
- To stop early, the player picks **Concede** in the gear menu. Then the record opens.
- If the conversation is long, save your private turn lines to the notes folder during the game.
