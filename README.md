# Pokémon TCG Practice

Practise a Pokémon TCG matchup against Claude or Codex, then see what you could have done better.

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

For faster turns, the skill prefers a visible browser window controlled directly by [Playwright](https://playwright.dev/). You play in that same window. On macOS with Helium, the skill opens a separate practice window that stays open if the automation session disconnects. Keep the game tab open until the review is over. A built-in browser or connected extension also works if it can run the private board reader and click without sending back the whole page. Screenshot-based Computer Use can reveal your hand when the turn changes.

## Good to know

- Some sites, including Reddit, block automated reading. It tells you which, and you can paste a post in.
- It reads the game from the TCG Masters page. If that site changes, this may stop working until it is updated.
- The AI makes mistakes. If a review looks wrong, say so and it checks the record.
- Matchup notes and your repeated mistakes are saved on your computer, in `~/.tcg-practice/`.

## Development

`node --test` runs the tests. See [docs/design.md](docs/design.md) for how it works.

Not affiliated with The Pokémon Company, Nintendo, TCG Masters, Anthropic or OpenAI.
