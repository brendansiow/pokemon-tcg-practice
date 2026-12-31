# Playing on tcgmasters.net

The site is a simulator where one browser plays both sides. It turns the board to face whoever must act. No account is needed.

## Which browser

Choose before dealing. Keep the same visible tab, browser session and seat until review. If the player already has a game open, stay on its tab. Respect a requested browser when it supports private play. Try these in order:

1. **Playwright MCP in the player's default browser.** Ask the player to install **Playwright MCP** for their agent first. If their browser blocks that, or they want their own Chrome/Edge/Chromium, ask them to install the **Playwright Extension** (Playwright MCP Bridge) from the Chrome Web Store and connect the MCP with `--extension`; it then drives their default browser. The game needs no login, so the MCP's own browser or a temporary profile is also fine. Use `browser_evaluate` with `look.js` for reads and clicks.
2. **Embedded browser.** If Playwright MCP is not allowed or something stops it, use the agent's embedded browser — only if it can run `look.js` and click without returning page content.
3. **Computer Use.** If the agent has no embedded browser, use Computer Use or your agent's browser extension installed in Chrome or whatever browser the player uses to click and play. Screenshots can show the player's hand when the view flips; keep reads to `look.js` where the tool allows it, and if hidden cards appear, say so at once and do not use them.

Keep the browser profile directory and the assigned AI seat together in the conversation's private game state so you can recover both after a reset. A browser launched by an idle Node session can close when that session resets; prefer a visible browser you can reconnect to. Use the same window for rematches.

**If the controller disconnects**, reconnect to the same tab if your tools allow it, rebind `practiceTable(page, ai)` with the original seat and call `read()` before deciding what to do. A click may have completed during the disconnect. If the original tab is missing or ambiguous, stop and check with the player. Never click Play, refresh or substitute a new deal during recovery. Reconnecting keeps an open game alive through a controller reset. It cannot recover a closed tab.

## Start a game

Before dealing each game, including a rematch, roll a fair six-sided die once with a tool, e.g. `node -p "require('node:crypto').randomInt(1, 7)"`. Announce the roll and who starts. If the player requested a specific order or seat, use that instead. Keep the same seats through setup, mulligans, play and review. A repeat roll is valid.

| Roll | Player 1 (first box, goes first) | Player 2 (second box) | Your `ai` value |
|---|---|---|---|
| 1–3 | Human | AI | `"player2"` |
| 4–6 | AI | Human | `"player1"` |

1. Use the existing setup page or open `https://tcgmasters.net/` once. Wait for two decklist boxes. If the site offers a starting-player choice, select Player 1.
2. Fill both in the assigned order with the browser's form tools. The menu above each box fills it with a featured deck. For any other list, use this shape:

   ```
   Pokémon: 19
   4 Dreepy TWM 128

   Trainer: 32
   4 Lillie's Determination MEG 119

   Energy: 9
   3 Fire Energy MEE 10
   ```

3. Check that the site supports every card, at `https://tcgmasters.net/#cards`. If one is missing, name it and ask what to swap. Read both boxes back and verify each 60-card list against its assigned seat. Save your seat as `ai` before the first board read. Then click **Play** without returning the page. Wait for the board to open and call `look`.
4. **Setup.** If `view` is `ai`, choose your Active and any Bench Pokémon, with **Done** after each. If it is `human`, ask the player to choose theirs. The site places the Active itself when a side has only one Basic. Setup order can differ from turn order. Confirm the starter with `turnOf` once `phase` is `playing`. If the site picked a different starter, report it and follow the board. Never swap the seats or redeal after seeing cards.
5. Make sure the player can see the browser. If your tools say it is hidden, show it or tell them how.
6. Tell the player who goes first, both Actives, the hand sizes, and any `mulligans`. If you start, play your first turn as soon as setup is complete and you have read your cards. When the player is up, say "Play in the browser, press **End Turn**, then tell me 'Your turn'". Keep their hand private and give advice only if asked.

**Before your first turn,** read the current text of every different card in your deck, if you have not already: `https://limitlesstcg.com/cards/<SET>/<number>`, using the codes in the decklist.

## The helper

The [Playwright helper](#playwright-controls) passes the saved seat to [../scripts/look.js](../scripts/look.js) automatically. For other controls, pass it on every call. In the examples below, `ai` is your seat string for this game. If the script cannot keep variables, substitute the actual quoted seat. If resuming a game, recover the original assignment before reading the board. Ask the player if unsure.

- **Page scripts that can keep values** (when available): once per page load, run `window.look = <the file's contents>`. After that, call `look({ ai })`.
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

If `look` cannot read the game, stop and tell the player. Switching to a new tab would lose the live board.

## Playwright controls

With direct Playwright, keep the game tab as `page` in the same Node session. Load [../scripts/playwright.mjs](../scripts/playwright.mjs) once per game. Use the absolute path in the installed skill and the seat saved before the deal.

```js
const { practiceTable } = await import('/absolute/path/to/scripts/playwright.mjs');
const table = practiceTable(page, ai);
let board = await table.read();
```

Run `board = await table.read()` when the player hands back control. Keep the full filtered board in the session. Return only the changed fields needed to choose the next move, such as a search prompt and its choices. For each action, choose **one** target from the latest board. The helper checks that the board still matches, clicks once, and returns a filtered update as soon as the state settles or control passes to the player.

- For a button or attack, use the exact option, e.g. `board = await table.click(board, board.options.find(o => o.text === 'End Turn'))` when ending the turn.
- For a card, use its zone and ID, e.g. `board = await table.click(board, { zone: '.hand', id: card.id })`. Use the zones below, without the card selector.
- If the board changes before the click or the update times out, read again and reassess. A counter button can register a click without changing the prompt. Never retry a click automatically. Stop on a human prompt or game over. Keep the tab and helper available when handing back control.
- To play several steps in one call, pass a list: `const r = await table.run(board, steps)`. It returns `{ board, completed, stoppedAt, reason }` (`reason` is `done`, `human`, `over`, or the error from the click it stopped at). Batch the moves that need no new decision between them, then look at `r.board`.

## Clicking

Use card IDs and the latest options. Cards move after every play:

- In hand: `.hand [data-card-id="Card-13"]`
- In a search: `.modal [data-card-id="Card-14"]`
- In play: `.active-you`, `.bench-you`, `.active-opp` or `.bench-opp`, then `[data-card-id="…"]`
- Buttons and attacks: the option's `selector`, at its `index`

For browsers without the Playwright helper, check `view` is `ai` and the game is still live immediately before each click. Click once, then read only through `look`. When possible, combine both in a single function with `before` as the last filtered board and `option` chosen from its options:

```js
function clickOption(before, option) {
    const current = look({ ai });
    if (current.view !== 'ai' || current.phase === 'over' ||
        JSON.stringify(current) !== JSON.stringify(before)) return current;
    document.querySelectorAll(option.selector)[option.index].click();
    return look({ ai });
}
```

With Playwright MCP, run `look.js` and the clicks above through `browser_evaluate`; avoid `browser_snapshot`, `browser_click` or any tool that returns the page, since it can include the player's hand. Check for a changed, settled board with short repeated `look` calls for up to three seconds. Stop immediately on handoff or game over. If no change is clear, recheck the board without clicking again.

Once per page load, keep both scripts on the page (`window.look = <look.js contents>; window.batch = <batch.js contents>`). Then a whole list of steps runs in one `browser_evaluate`:

```js
await window.batch(window.look, { ai: 'player2', steps: [
  { zone: '.hand', id: 'Card-42' }, { selector: '.btn', index: 0, text: 'End Turn' }
] })
```

It returns `{ board, completed, stoppedAt, reason }` and stops at a human prompt, game over, a stale board, a bad target or a timeout. Only include steps that follow from the current board without a new decision; read the returned `board` before the next batch.

The site often finishes a step by itself, so a second click made on a guess lands on something else:

- A search closes by itself once the most cards are picked.
- With one legal target, evolving, attaching and attacking happen on the first click. Clicking that Pokémon again uses its Ability.
- Clicking a Pokémon opens its attacks, Abilities and retreat. **With only one of these available, it happens at once, and that can be the attack that ends your turn.** Do everything else first.
- An attack can stop to ask you something, such as "Draw up to 6?". Keep answering until `view` is `human` or `phase` is `over`.
- Placing counters: each `+1` button names its Pokémon in `on`. **Done** opens when all are placed.

**Undo** is for a wrong click that showed you nothing new. Tell the player when you use it.

## The rhythm

1. When `view` is `ai`, go to step 2. When `view` is `human`, wait for the player to say "Your turn" and check again. If `view` is still `human`, tell them the site is still waiting for them, and for what the public board shows: a new Active, or **End Turn**.
2. Play your whole turn. Plan it once from the first `look`, then run every step that needs no new decision as one batch (see [Clicking](#clicking)). Only plan again when a real choice comes up. Play to win: use your study notes, count damage, and think about their best reply before you attack.
3. After attacking or ending your turn, confirm the handoff with the helper's returned board or a fresh `look`. Follow any remaining AI prompts first.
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
