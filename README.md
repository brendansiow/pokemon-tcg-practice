# Pokémon TCG Practice

## Copy this to your agent

> **Copy the text below and paste it to your agent as is.** It gets set up, then asks you for your deck and the opponent's deck.

```text
Use the pokemon-tcg-practice skill to study a matchup, play a game with me on tcgmasters.net, then review it.
Before dealing, get browser control working in this order and tell me which you are using:
1. Playwright MCP in my default browser — ask me to install it and the Playwright Extension if needed.
2. Your embedded browser.
3. Computer Use.
Once browser control is ready, ask me for my deck and the opponent's deck (or tell me what to send you).
Then set everything up: find both lists, read the cards, look up the matchup, fill in the decks and roll for who goes first. I'll play my turns in the browser and tell you "Your turn" when I've pressed End Turn.
```

---

Practise a Pokémon TCG matchup against Claude, Codex, ChatGPT or any agent that can drive a browser, then see what you could have done better.

> I play Andrew Hedrick's Dragapult list and I'm struggling against Cynthia's Garchomp. Study the matchup, then practise against me.

1. **Study.** It finds both decklists, reads every card, and looks up results and public guides online.
2. **Play.** You play each other on [TCG Masters](https://tcgmasters.net/) in your browser. A fresh die roll decides who goes first each game, including rematches. You can also request a specific order. Say "Your turn" when you finish yours.
3. **Review.** It goes through every turn, yours and its own, with a better play where there was one.

It doesn't look at your hand during a game. It gives no advice while you play unless you say "Coach me".

## Install

**Claude Code**

```bash
claude plugin marketplace add brendansiow/pokemon-tcg-practice
```

```bash
claude plugin install pokemon-tcg-practice@pokemon-tcg-practice
```

**Codex**

```bash
codex plugin marketplace add brendansiow/pokemon-tcg-practice
```

```bash
codex plugin add pokemon-tcg-practice@pokemon-tcg-practice
```

Start a new session afterwards.

For the smoothest turns, install **Playwright MCP** for your agent — it plays in your default browser (install the [Playwright Extension](https://chromewebstore.google.com/detail/playwright-mcp-bridge/mmlmfjhmonkocbjadbfplnigmagldckm) if your browser needs it to connect). If Playwright MCP isn't allowed, the agent falls back to its embedded browser, then to Computer Use or a browser extension. Keep the game tab open until the review is over. Screenshot-based Computer Use can reveal your hand when the turn changes.

## Good to know

- Some sites, including Reddit, block automated reading. It tells you which, and you can paste a post in.
- It reads the game from the TCG Masters page. If that site changes, this may stop working until it is updated.
- The AI makes mistakes. If a review looks wrong, say so and it checks the record.
- Matchup notes and your repeated mistakes are saved on your computer, in `~/.tcg-practice/`.

## Development

`node --test` runs the tests. See [docs/design.md](docs/design.md) for how it works.

Not affiliated with The Pokémon Company, Nintendo, TCG Masters, Anthropic or OpenAI.
