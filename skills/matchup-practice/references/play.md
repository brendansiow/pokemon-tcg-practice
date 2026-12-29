# Playing on tcgmasters.net

The site is a simulator where one browser plays both sides. It turns the board to face whoever must act. No account is needed.

## Which browser

Use one the player can see and click in: the app's built-in browser, Chrome through its extension, or a visible Playwright window. If you have none, say so and stop. Do not play the game in text.

## Start a game

1. Open `https://tcgmasters.net/` and wait until two decklist boxes show. The first is Player 1's.
2. Fill both with the browser's form tools. The menu above each box fills it with a featured deck. For any other list, use this shape:

   ```
   Pokémon: 19
   4 Dreepy TWM 128

   Trainer: 32
   4 Lillie's Determination MEG 119

   Energy: 9
   3 Fire Energy MEE 10
   ```

3. Check that the site supports every card, at `https://tcgmasters.net/#cards`. If one is missing, name it and ask what to swap. Read both boxes back and check that each totals 60. Then click **Play**, wait two seconds, and call `look`.
4. **Setup.** If `view` is `ai`, choose your Active and any Bench Pokémon, with **Done** after each. If it is `human`, ask the player to choose theirs. The site places the Active itself when a side has only one Basic, and it picks who goes first.
5. Make sure the player can see the browser. If your tools say it is hidden, show it or tell them how.
6. Tell the player who goes first, both Actives, the hand sizes, and any `mulligans`. Say "Play in the browser, press **End Turn**, then tell me 'Your turn'", and that you will not look at their hand or give advice unless they say "Coach me".

**Before your first turn,** read the current text of every different card in your deck, if you have not already: `https://limitlesstcg.com/cards/<SET>/<number>`, using the codes in the decklist.

## The helper

[../scripts/look.js](../scripts/look.js) is one function, called with `{ ai: "player2" }`. It only reads.

- **Page scripts that can keep values** (Claude's browser tools, Playwright): once per page load, run `window.look = <the file's contents>`. After that, call `look({ ai: "player2" })`.
  Paste the code as plain text, exactly as it is in the file. Do not encode it (base64 or similar), because one mistyped character breaks it. If it fails, read the file again and paste it again before you give up.
- **Read-only page scripts** (Codex's built-in browser): read the file from disk in your script tool and pass it with each call, as `(<the file's contents>)({ ai: "player2" })`.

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
look({ ai: "player2" }); // return this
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

**No advice during the game,** so the review covers their own decisions. If they ask for advice, in any words, add up to three points for their next turn, from public information only. "Coach me" means every turn until they say stop. Note what you advised, for the review.

## Ending

- `phase` is `over` when someone wins. Leave the page open, because the record is on it and a reload loses it.
- To stop early, the player picks **Concede** in the gear menu. Then the record opens.
- If the conversation is long, save your private turn lines to the notes folder during the game.
