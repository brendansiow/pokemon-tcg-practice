// Runs a list of clicks in one call, reading only through look.
// Use: window.look = <look.js contents>; window.batch = <this file's contents>
// then: await window.batch(window.look, { ai, steps })
// Each step is an option or card target, the same shape as practiceTable.click.
// Returns { board, completed, stoppedAt, reason }; reason is done, human, over, changed, bad target or timeout.
(look, { ai, steps, settleMs = 3000 }) => {
	const read = () => look({ ai });
	const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
	return (async () => {
		let board = await read();
		let completed = 0;
		for (const step of steps) {
			if (board.view !== 'ai') return { board, completed, stoppedAt: completed, reason: 'human' };
			if (board.phase === 'over') return { board, completed, stoppedAt: completed, reason: 'over' };
			const before = board;
			const state = await read();
			if (!same(state, before)) return { board: state, completed, stoppedAt: completed, reason: 'changed' };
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
				o.selector === step.selector && o.index === step.index && o.text === step.text && o.on === step.on
			);
			let el = null;
			if (option) el = document.querySelectorAll(option.selector)[option.index];
			else if (Object.hasOwn(zones, step.zone) && zones[step.zone]?.some((c) => c && c.id === step.id)) {
				el = document.querySelector(`${step.zone} [data-card-id="${step.id}"]`);
			}
			if (!el) return { board, completed, stoppedAt: completed, reason: 'bad target' };
			el.click();
			const deadline = Date.now() + settleMs;
			let changed;
			let next = null;
			let timedOut = false;
			for (;;) {
				await new Promise((resolve) => setTimeout(resolve, 75));
				next = read();
				if (next.view === 'human' || next.phase === 'over') break;
				const current = JSON.stringify(next);
				if (current !== JSON.stringify(before) && current === changed) break;
				changed = current;
				if (Date.now() >= deadline) {
					timedOut = true;
					break;
				}
			}
			board = next;
			if (timedOut) return { board, completed, stoppedAt: completed, reason: 'timeout' };
			completed++;
		}
		return { board, completed, stoppedAt: null, reason: 'done' };
	})();
}
