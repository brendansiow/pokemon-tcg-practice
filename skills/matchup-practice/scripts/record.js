// Reads everything that happened in a finished tcgmasters.net game: a function to call as ({ ai: "player2" }).
// Add turn: 3 for one turn. It refuses while the game is still going, because it shows both hands.
(options = {}) => {
	const ai = options.ai;
	if (ai !== 'player1' && ai !== 'player2') throw new Error('Say which side the AI plays: { ai: "player2" }, using player1 or player2.');
	const human = ai === 'player1' ? 'player2' : 'player1';
	const text = (e) => (e?.innerText || '').replace(/\s+/g, ' ').trim();

	const root = document.querySelector('.active-you');
	if (!root) throw new Error('No game is open on this page.');

	const engine = (() => {
		const key = Object.keys(root).find((k) => k.startsWith('__reactFiber'));
		for (let fiber = root[key]; fiber; fiber = fiber.return) {
			let hook = fiber.memoizedState;
			for (let i = 0; hook && typeof hook === 'object' && 'next' in hook && i < 60; i++) {
				const value = Array.isArray(hook.memoizedState) ? hook.memoizedState[0] : hook.memoizedState;
				if (value?._history) return value;
				hook = hook.next;
			}
		}
		throw new Error('Cannot read the game: the page may have changed, or this browser hides page data.');
	})();

	const history = engine._history;
	const result = text(document.querySelector('.winners-message'));
	const who = (player) => (player === ai ? 'ai' : 'human');
	const names = (cards) => (cards || []).map((c) => c.name);
	const count = (cards) => {
		const total = {};
		for (const name of names(cards)) total[name] = (total[name] || 0) + 1;
		return total;
	};

	const pokemon = (state, card) => {
		if (!card) return null;
		const more = state.associations?.[card.id] || {};
		const seen = { id: card.id, name: card.name, printedHp: card.hp, damage: (more.damageCounterCount || 0) * 10 };
		if (more.attachedCards?.length) seen.attached = more.attachedCards.map((c) => c.name || String(c));
		if (more.specialConditions?.length) seen.conditions = more.specialConditions.map((c) => c.name || String(c));
		if (more.enteredTurn != null) seen.inPlaySinceTurn = more.enteredTurn;
		return seen;
	};
	const side = (state, player) => {
		const p = state[player];
		return {
			active: pokemon(state, p.activeSpot[0]),
			bench: p.bench.map((c) => pokemon(state, c)),
			handCount: p.hand.length,
			deckCount: p.deck.length,
			prizesLeft: p.prizeCards.length,
			discard: count(p.discard)
		};
	};

	if (!result) throw new Error('The game is not over, so the record stays shut. To stop early, use Concede in the gear menu.');
	const label = (c) => `${c.owner ? who(c.owner) + "'s " : ''}${c.name}`;
	const show = (v) =>
		v == null || typeof v !== 'object' ? String(v)
		: Array.isArray(v) ? `[${v.map(show).join(', ')}]`
		: v.name ? label(v)
		: JSON.stringify(v).slice(0, 120);
	const line = (e) =>
		[
			e.type.replace('Event', ''),
			...Object.entries(e)
				.filter(([k, v]) => !['type', 'turn', 'playerId'].includes(k) && v != null && typeof v !== 'function')
				.map(([k, v]) => `${k}=${v === ai || v === human ? who(v) : show(v)}`)
		].join(' ');
	// "Play" repeats the "Move" from the hand that comes with it.
	const useful = (e, i, list) =>
		!['EndTurnEvent', 'CheckupEvent', 'BeingKoEvent'].includes(e.type) &&
		!(e.type === 'MoveEvent' && list.some((o) => o.type === 'PlayEvent' && o.card?.id === e.card?.id));
	const brief = (p) => {
		const mon = (c) =>
			c && `${c.name}, ${c.printedHp} HP printed, ${c.damage} damage${c.attached ? ` [${c.attached.join(', ')}]` : ''}${c.conditions ? ` (${c.conditions.join(', ')})` : ''}`;
		return { ...p, active: mon(p.active), bench: p.bench.map(mon) };
	};
	const hands = (state) => ({ ai: names(state[ai].hand), human: names(state[human].hand) });
	const turns = [];
	let read = 0;
	let before = null;
	for (const { state } of history) {
		const fresh = state.events.slice(read);
		read = state.events.length;
		// An attack ends the turn, so its step also holds the start of the next one. Split on the event's own turn.
		for (const number of [...new Set([...fresh.map((e) => e.turn || 1), state.turnNumber])]) {
			let turn = turns.at(-1);
			if (turn?.turn !== number) {
				const started = state.events.find((e) => e.type === 'StartTurnEvent' && e.turn === number);
				// The site numbers the check between turns 1.5, 2.5 and so on.
				const player = Number.isInteger(number) ? who(started?.playerId || state.activePlayer) : 'between turns';
				turn = { turn: number, player, startHands: before || hands(state), steps: [] };
				turns.push(turn);
			}
			const events = fresh.filter((e) => (e.turn || 1) === number).filter(useful).map(line);
			if (events.length) turn.steps.push({ events, hand: hands(state)[turn.player] || undefined });
			turn.boardAfter = { ai: brief(side(state, ai)), human: brief(side(state, human)) };
		}
		before = hands(state);
	}
	const played = turns.filter((t) => t.steps.length);
	const start = (history.find(({ state }) => state[ai].prizeCards.length) || history[0]).state;
	const winner = /Player (\d) wins/.exec(result);
	return {
		result: winner ? `${result} (${who('player' + winner[1])})` : result,
		prizes: { ai: names(start[ai].prizeCards), human: names(start[human].prizeCards) },
		turnCount: played.length,
		turns: options.turn == null ? played : played.filter((t) => t.turn === options.turn)
	};
}
