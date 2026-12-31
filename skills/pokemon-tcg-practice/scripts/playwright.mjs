import { readFileSync } from 'node:fs';

const lookSource = readFileSync(new URL('./look.js', import.meta.url), 'utf8');

// Keep the seat tied to one visible Playwright tab. Only look.js reads the game.
export function practiceTable(page, ai) {
	if (ai !== 'player1' && ai !== 'player2') throw new Error('Save the AI seat before dealing.');
	const read = () => page.evaluate(`(${lookSource}\n)({ ai: "${ai}" })`);

	async function click(before, target) {
		if (before.view !== 'ai' || before.phase === 'over') throw new Error('The AI cannot act now.');
		if (!target) throw new Error('Choose a card or option from the current board.');
		const state = await read();
		const previous = JSON.stringify(before);
		if (JSON.stringify(state) !== previous) throw new Error('Board changed. Read the board again.');

		// Click only an option or a specific card from the filtered board.
		const { active, bench } = state.board.ai;
		const zones = {
			'.hand': state.hand,
			'.modal': state.choices,
			'.active-you': [active],
			'.bench-you': bench,
			'.active-opp': [state.board.human.active],
			'.bench-opp': state.board.human.bench
		};
		const option = state.options.find((o) =>
			o.selector === target.selector && o.index === target.index && o.text === target.text && o.on === target.on
		);
		if (option) {
			await page.locator(option.selector).nth(option.index).dispatchEvent('click', {}, { timeout: 1000 });
		} else {
			const zone = target.zone;
			if (!Object.hasOwn(zones, zone) || !zones[zone]?.some((c) => c && c.id === target.id)) {
				throw new Error('Choose a card or option from the current board.');
			}
			const card = page.locator(`${zone} [data-card-id="${target.id}"]`);
			await card.dispatchEvent('click', {}, { timeout: 1000 });
		}

		// Wait for a change and a second matching read. Never repeat a click on timeout.
		const deadline = Date.now() + 3000;
		let changed;
		while (Date.now() < deadline) {
			await new Promise((resolve) => setTimeout(resolve, 75));
			const next = await read();
			if (next.view === 'human' || next.phase === 'over') return next;
			const current = JSON.stringify(next);
			if (current !== previous && current === changed) return next;
			changed = current;
		}
		throw new Error('No stable change confirmed. Read the board before deciding what to do.');
	}

	// Run a whole list of clicks in one call. Stops at a human prompt, game over, or a failed click.
	async function run(before, steps) {
		let board = before || (await read());
		let completed = 0;
		for (const target of steps) {
			if (board.view !== 'ai' || board.phase === 'over') {
				return { board, completed, stoppedAt: completed, reason: board.phase === 'over' ? 'over' : 'human' };
			}
			try {
				board = await click(board, target);
			} catch (error) {
				return { board: await read(), completed, stoppedAt: completed, reason: String(error.message || error) };
			}
			completed++;
		}
		return { board, completed, stoppedAt: null, reason: 'done' };
	}

	return { read, click, run };
}
