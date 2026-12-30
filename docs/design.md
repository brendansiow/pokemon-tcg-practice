# Design: Pokémon TCG Practice

**Why:** anyone with Claude or Codex can practise a Pokémon TCG matchup against the AI and learn from both sides of the game, without working out the prompts themselves.

## Goals

1. **Start from one sentence.** The player names their deck, optionally a list or player, and the deck they struggle against. If no list is named, use the most typical recent tournament list, not the best-placed or first one found. Show both lists before starting.
2. **Study fresh each time.** Read the current text of every card in both lists, tournament results and public guides (Reddit, Metafy, articles, videos). Write a short matchup plan with links.
3. **Know the rules.** A short rules sheet covers what AIs get wrong: Tera on the Bench, Stadiums, Weakness, counters against damage, first-turn limits.
4. **Play on tcgmasters.net** in the browser both can use. The player says "Your turn". The AI plays its whole turn, then shows its moves and the board.
5. **Review both sides.** Every turn gets a verdict, a better play and the reason, judged on what that player could know then.
6. **Remember** matchup notes and repeated mistakes in a folder on the player's computer.

## Rules

- **Fair play:** the AI never sees the player's hand, Prizes or deck order during a game. The helper leaves them out unless the player asks for an open-hand game, so this does not rest on care alone.
- **No coaching during a game** unless the player says "Coach me".
- **Nothing private is bundled:** no personal guides or decklists. Knowledge comes from public sources at study time.
- **Sources:** summarise in own words and link. No paid content, no sign-ins, no copied guides.

## Not included

A game engine, Pokémon TCG Live, reviews of pasted logs, and accounts on tcgmasters.net.

## Approaches

- **One skill in one plugin, for both apps (chosen).** The same files serve Claude and Codex.
- **Separate study, play and review skills.** Easier to run alone, but each step needs the last one's notes, and people must learn three names.
- **A server that plays the game.** More reliable clicks, but something to host and keep running.

The two page helpers only read. `look.js` is for during the game and `record.js` for after it. Clicks are separate, and must not use a tool that sends back the whole page, because that can show the player's hand.
