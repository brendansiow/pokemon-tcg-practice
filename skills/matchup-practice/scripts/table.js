// Reads a tcgmasters.net game without touching it. One expression: a function (command, options).
//   ("look", { ai: "player2" })              the board, plus the AI's own hand and choices
//   ("record", { ai: "player2", turn: 3 })   everything that happened, once the game is over
// While the player's side is showing, "look" never returns their hand, prompt or choices.
(command, options = {}) => {
	const ai = options.ai;
	if (ai !== 'player1' && ai !== 'player2') throw new Error('Say which side the AI plays: { ai: "player2" }, using player1 or player2.');
	const human = ai === 'player1' ? 'player2' : 'player1';
	const all = (selector) =>
		[...document.querySelectorAll(selector)].filter((e) => e.getClientRects().length);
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
	const live = engine._game || history.at(-1); // history is empty during setup
	const now = live.state;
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
	const find = (id) => {
		for (const player of [ai, human])
			for (const zone of Object.values(now[player]))
				if (Array.isArray(zone)) {
					const hit = zone.find((c) => c?.id === id);
					if (hit) return hit.name;
				}
		return live._cardsById?.[id]?.name || now.events.find((e) => e.card?.id === id)?.card.name || id;
	};

	if (command === 'look') {
		const view = who(root.dataset.animationPlayerId);
		const phase = result ? 'over' : now.events.some((e) => e.type === 'StartTurnEvent') ? 'playing' : 'setup';
		const seen = {
			view,
			phase,
			turn: now.turnNumber,
			turnOf: who(now.activePlayer),
			board: { ai: side(now, ai), human: side(now, human) },
			stadium: all('.stadium [data-card-id]').map((e) => find(e.dataset.cardId))[0] || null
		};
		if (result) seen.result = result;
		if (phase === 'setup') {
			seen.board.human.active = seen.board.human.bench = 'hidden until both sides are ready';
		}
		if (view === 'human') return seen;

		const playable = new Set(
			all('.hand [data-card-id]').filter((e) => /\bplayable\b/.test(e.className)).map((e) => e.dataset.cardId)
		);
		const chosen = all('.hand .selected[data-card-id]').map((e) => e.dataset.cardId);
		seen.hand = now[ai].hand.map((c) => ({
			id: c.id,
			name: c.name,
			playable: playable.has(c.id),
			...(chosen.includes(c.id) ? { selected: true } : {})
		}));
		const prompt = [
			...all('.descriptions .description'),
			...all('.modal .title'),
			...all('.modal .description')
		].map(text).filter(Boolean);
		if (prompt.length) seen.prompt = prompt.join(' / ');
		const choices = all('.modal [data-card-id]').map((e) => ({
			id: e.dataset.cardId,
			name: find(e.dataset.cardId),
			selectable: !/\bdisabled\b/.test(e.className),
			selected: /\bselected\b/.test(e.className)
		}));
		if (choices.length) seen.choices = choices;
		const offered = ['.attack-choice .option', '.btn', '.distribute-btn'].flatMap((selector) =>
			[...document.querySelectorAll(selector)].map((e, index) => {
				const target = selector === '.distribute-btn' && e.closest('.battlefield-spot')?.querySelector('[data-card-id]');
				const on = target ? { on: `${find(target.dataset.cardId)} (${target.dataset.cardId})` } : {};
				return { e, option: { text: text(e), selector, index, ...on } };
			})
		);
		seen.options = offered
			.filter(({ e, option }) => e.getClientRects().length && !e.disabled && option.text)
			.map(({ option }) => option);
		return seen;
	}

	if (command === 'record') {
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
	throw new Error('Unknown command. Use "look" or "record".');
}
