import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { practiceTable } from '../skills/pokemon-tcg-practice/scripts/playwright.mjs';

const source = (name) =>
	readFileSync(new URL(`../skills/pokemon-tcg-practice/scripts/${name}.js`, import.meta.url), 'utf8');

const card = (id, name, more = {}) => ({ id: `Card-${id}`, name, ...more });
const mon = (id, name, hp) => card(id, name, { hp, stage: 0 });

/** The default test seat is player2. Player 1 starts the game. */
function game({ view = 'player2', turn = 2, result = '', dom = {}, started = true } = {}) {
	const state = {
		activePlayer: view,
		turnNumber: turn,
		associations: {
			'Card-1': { attachedCards: [card(9, 'Fire Energy')], damageCounterCount: 3, specialConditions: ['Burned'], enteredTurn: 0 }
		},
		events: [
			...(turn ? [{ type: 'StartTurnEvent', turn, playerId: view }] : []),
			{ type: 'AttackEvent', turn, card: mon(1, 'Dreepy', 70), attack: 'Bite' }
		],
		player1: {
			activeSpot: [mon(1, 'Dreepy', 70)],
			bench: [],
			hand: [card(2, 'SECRET Boss')],
			deck: [card(3, 'SECRET Deck A')],
			prizeCards: [card(4, 'SECRET Prize A')],
			discard: [card(5, 'Ultra Ball'), card(6, 'Ultra Ball')]
		},
		player2: {
			activeSpot: [mon(11, 'Gible', 70)],
			bench: [mon(12, 'Roselia', 70)],
			hand: [card(13, 'Hilda')],
			deck: [card(14, 'SECRET Deck B')],
			prizeCards: [card(15, 'SECRET Prize B')],
			discard: []
		}
	};
	const live = { state, _cardsById: {} };
	const engine = { _history: started ? [live] : [], _game: live };
	const el = (props) => ({ innerText: '', className: '', dataset: {}, getClientRects: () => [1], ...props });
	const nodes = {
		'.active-you': [
			el({
				dataset: { animationPlayerId: view },
				__reactFiber$x: { memoizedState: null, return: { memoizedState: { memoizedState: [engine], next: null }, return: null } }
			})
		],
		'.hand [data-card-id]': [el({ className: 'card playable', dataset: { cardId: 'Card-13' } })],
		'.winners-message': result ? [el({ innerText: result })] : [],
		...dom
	};
	return {
		el,
		document: {
			querySelector: (s) => nodes[s]?.[0] ?? null,
			querySelectorAll: (s) => nodes[s] ?? []
		}
	};
}

const run = (setup, name, options = { ai: 'player2' }) =>
	new Function('document', `return (${source(name)}\n)`)(setup.document)(options);

test('shows the AI its own hand and the public board', () => {
	const seen = run(game(), 'look');
	assert.equal(seen.view, 'ai');
	assert.deepEqual(seen.hand, [{ id: 'Card-13', name: 'Hilda', playable: true }]);
	assert.equal(seen.board.human.handCount, 1);
	assert.equal(seen.board.human.active.damage, 30);
	assert.deepEqual(seen.board.human.active.attached, ['Fire Energy']);
	assert.deepEqual(seen.board.human.active.conditions, ['Burned']);
	assert.deepEqual(seen.board.human.discard, { 'Ultra Ball': 2 });
	assert.equal(seen.board.ai.bench[0].name, 'Roselia');
	assert.doesNotMatch(JSON.stringify(seen), /SECRET/);
});

test('hides the hand, prompt and choices while the player is up', () => {
	const { el } = game();
	const seen = run(
		game({
			view: 'player1',
			dom: {
				'.hand [data-card-id]': [el({ dataset: { cardId: 'Card-2' } })],
				'.descriptions .description': [el({ innerText: 'Discard SECRET Boss' })],
				'.modal [data-card-id]': [el({ dataset: { cardId: 'Card-3' } })]
			}
		}),
		'look'
	);
	assert.equal(seen.view, 'human');
	assert.equal(seen.hand, undefined);
	assert.equal(seen.prompt, undefined);
	assert.equal(seen.choices, undefined);
	assert.doesNotMatch(JSON.stringify(seen), /SECRET/);
});

test('when the AI starts as Player 1, play and review use the same seats', () => {
	const seat = { ai: 'player1' };
	const opening = run(game({ view: 'player1', turn: 1 }), 'look', seat);
	assert.equal(opening.turnOf, 'ai');
	assert.equal(opening.view, 'ai');
	assert.deepEqual(opening.hand.map((c) => c.name), ['SECRET Boss']);
	assert.doesNotMatch(JSON.stringify(opening), /Hilda|Deck A|Deck B|Prize A|Prize B/);

	const reply = run(game({ view: 'player2', turn: 2 }), 'look', seat);
	assert.equal(reply.turnOf, 'human');
	assert.equal(reply.view, 'human');
	assert.equal(reply.hand, undefined);
	assert.doesNotMatch(JSON.stringify(reply), /Hilda|SECRET/);

	const finished = game({ view: 'player1', turn: 1, result: 'Player 1 wins' });
	const review = run(finished, 'record', seat);
	assert.equal(review.result, 'Player 1 wins (ai)');
	assert.equal(review.turns[0].player, 'ai');
	assert.deepEqual(review.turns[0].startHands, { ai: ['SECRET Boss'], human: ['Hilda'] });
});

test('shows the hand only in an open-hand game', () => {
	const open = run(game({ view: 'player1' }), 'look', { ai: 'player2', openHands: true });
	assert.deepEqual(open.theirHand, ['SECRET Boss']);
	assert.doesNotMatch(JSON.stringify(open), /Deck A|Prize A|Deck B|Prize B/);
	assert.equal(run(game(), 'look').theirHand, undefined);
});

test("hides the player's Pokémon during setup", () => {
	// The site keeps no history until both sides are ready.
	const seen = run(game({ turn: 0, started: false }), 'look');
	assert.equal(seen.phase, 'setup');
	assert.equal(seen.board.human.active, 'hidden until both sides are ready');
	assert.doesNotMatch(JSON.stringify(seen), /Dreepy/);
});

test('counts mulligans, which give the other side extra cards', () => {
	const setup = game();
	const engine = setup.document.querySelector('.active-you').__reactFiber$x.return.memoizedState.memoizedState[0];
	engine._game.state.events.push({ type: 'MulliganEvent', turn: 0, playerId: 'player2' });
	assert.deepEqual(run(setup, 'look').mulligans, { ai: 1, human: 0 });
	assert.equal(run(game(), 'look').mulligans, undefined);
});

test('lists the cards and options on offer', () => {
	const { el } = game();
	const seen = run(
		game({
			dom: {
				'.descriptions .description': [el({ innerText: 'Choose a Pokemon' })],
				'.modal [data-card-id]': [
					el({ className: 'card', dataset: { cardId: 'Card-14' }, closest: () => null }),
					el({ className: 'card disabled', dataset: { cardId: 'Card-13' }, closest: () => null }),
					el({ className: 'card disabled', dataset: { cardId: 'Card-13' }, closest: () => null }),
					el({ className: 'card', dataset: { cardId: 'Card-12' }, closest: (q) => (q === '.card-slot' ? {} : null) })
				],
				'.modal .card-slot': [el(), el()],
				'.attack-choice .option': [el({ innerText: 'Rock Hurl\n20' })]
			}
		}),
		'look'
	);
	assert.equal(seen.prompt, 'Choose a Pokemon');
	assert.deepEqual(seen.choices, [
		{ id: 'Card-14', name: 'SECRET Deck B', picked: false },
		{ id: 'Card-12', name: 'Roselia', picked: true }
	]);
	assert.equal(seen.pickUpTo, 2);
	assert.deepEqual(seen.cannotPick, { Hilda: 2 });
	assert.deepEqual(seen.options, [{ text: 'Rock Hurl 20', selector: '.attack-choice .option', index: 0 }]);
});

test('keeps the full record shut until the game is over', () => {
	assert.throws(() => run(game(), 'record'), /not over/);
	const full = run(game({ result: 'Player 1 wins' }), 'record');
	assert.equal(full.result, 'Player 1 wins (human)');
	assert.deepEqual(full.prizes.human, ['SECRET Prize A']);
	assert.equal(full.turns.at(-1).turn, 2);
	assert.deepEqual(full.turns.at(-1).startHands.human, ['SECRET Boss']);
});

test('files an attack under the turn that made it', () => {
	const setup = game({ result: 'Player 2 wins' });
	const engine = setup.document.querySelector('.active-you').__reactFiber$x.return.memoizedState.memoizedState[0];
	const first = engine._history[0].state;
	first.turnNumber = 1;
	first.activePlayer = 'player1';
	first.events = [{ type: 'StartTurnEvent', turn: 1, playerId: 'player1' }];
	const dreepy = { ...first.player1.activeSpot[0], owner: 'player1' };
	const after = {
		...first,
		turnNumber: 2,
		activePlayer: 'player2',
		player2: { ...first.player2, hand: [...first.player2.hand, card(16, 'Switch')] },
		events: [
			...first.events,
			{ type: 'AttackEvent', turn: 1, attacker: dreepy, attack: 'Bite' },
			{ type: 'CheckupEvent', turn: 1.5 },
			{ type: 'StartTurnEvent', turn: 2, playerId: 'player2' },
			{ type: 'MoveEvent', turn: 2, card: { ...card(16, 'Switch'), owner: 'player2' }, from: 'Deck', to: 'Hand' }
		]
	};
	engine._history.push({ state: after });
	const { turns } = run(setup, 'record');
	assert.deepEqual(turns.map((t) => [t.turn, t.player]), [[1, 'human'], [2, 'ai']]);
	assert.deepEqual(turns[0].startHands, { ai: ['Hilda'], human: ['SECRET Boss'] });
	assert.match(turns[0].steps.at(-1).events.join(), /Attack .*Dreepy.*Bite/);
	assert.doesNotMatch(JSON.stringify(turns[1]), /Bite/);
	assert.deepEqual(turns[1].steps[0].hand, ['Hilda', 'Switch']);
	// The hand after the attack finished, so a Prize it took is counted.
	assert.deepEqual(turns[1].startHands.ai, ['Hilda', 'Switch']);
	assert.equal(turns[0].boardAfter.human.active, 'Dreepy, 70 HP printed, 30 damage [Fire Energy] (Burned)');
});

test('keeps what happens between turns apart from both players', () => {
	const setup = game({ result: 'Game drawn' });
	const engine = setup.document.querySelector('.active-you').__reactFiber$x.return.memoizedState.memoizedState[0];
	engine._history[0].state.events.push({ type: 'DamageFromEffectEvent', turn: 2.5, amount: 20 });
	const { turns, result } = run(setup, 'record');
	assert.equal(result, 'Game drawn');
	assert.deepEqual(turns.map((t) => t.player), ['ai', 'between turns']);
});

test('names the Pokémon that each counter button belongs to', () => {
	const { el } = game();
	const spot = { querySelector: () => ({ dataset: { cardId: 'Card-12' } }) };
	const seen = run(
		game({ dom: { '.distribute-btn': [el({ innerText: '+1', closest: () => spot })] } }),
		'look'
	);
	assert.deepEqual(seen.options, [{ text: '+1', selector: '.distribute-btn', index: 0, on: 'Roselia (Card-12)' }]);
});

test('says so when the page has changed or the side is missing', () => {
	assert.throws(() => run({ document: { querySelector: () => null, querySelectorAll: () => [] } }, 'look'), /No game/);
	const changed = game({ dom: { '.active-you': [game().el({ dataset: { animationPlayerId: 'player2' } })] } });
	assert.throws(() => run(changed, 'look'), /page may have changed/);
	assert.throws(() => run(game(), 'look', {}), /player1 or player2/);
});

test('Playwright clicks once, stops at handoff, and rejects a stale board', async () => {
	const { el } = game();
	const opening = game({ dom: { '.btn': [el({ innerText: 'End Turn' })] } });
	const human = game({ view: 'player1', turn: 3 });
	let current = opening;
	let clicks = 0;
	const page = {
		evaluate: (script) => new Function('document', `return ${script}`)(current.document),
		locator(selector) {
			assert.equal(selector, '.btn');
			return {
				nth(index) {
					assert.equal(index, 0);
					return {
						dispatchEvent(event) {
							assert.equal(event, 'click');
							clicks++;
							current = human;
						}
					};
				}
			};
		}
	};
	const table = practiceTable(page, 'player2');
	const before = await table.read();
	const end = before.options[0];
	await assert.rejects(table.click(before, { zone: '.hand', id: 'Card-2' }), /current board/);
	const after = await table.click(before, end);
	assert.equal(after.view, 'human');
	assert.equal(after.hand, undefined);
	assert.doesNotMatch(JSON.stringify(after), /SECRET/);
	await assert.rejects(table.click(after, end), /cannot act/);
	await assert.rejects(table.click(before, end), /Board changed/);
	assert.equal(clicks, 1);
});

test('batch runs clicks in the page and stops at handoff or a bad target', async () => {
	let board = {
		view: 'ai',
		phase: 'playing',
		board: { ai: { active: null, bench: [] }, human: { active: null, bench: [] } },
		options: [{ text: 'End Turn', selector: '.btn', index: 0 }],
		hand: []
	};
	const button = { click: () => { board = { ...board, view: 'human', options: [] }; } };
	const document = {
		querySelectorAll: (s) => (s === '.btn' ? [button] : []),
		querySelector: (s) => null
	};
	const batch = new Function('document', `return (${source('batch')})`)(document);
	const look = () => JSON.parse(JSON.stringify(board));
	const result = await batch(look, { ai: 'player2', steps: [{ selector: '.btn', index: 0, text: 'End Turn' }] });
	assert.equal(result.completed, 1);
	assert.equal(result.reason, 'done');
	assert.equal(result.board.view, 'human');

	const stopped = await batch(look, { ai: 'player2', steps: [{ selector: '.btn', index: 0, text: 'End Turn' }] });
	assert.equal(stopped.completed, 0);
	assert.equal(stopped.reason, 'human');

	board = { ...board, view: 'ai', phase: 'playing', options: [] };
	const missing = await batch(look, { ai: 'player2', steps: [{ zone: '.hand', id: 'Card-9' }] });
	assert.equal(missing.reason, 'bad target');
	assert.equal(missing.completed, 0);
});

test('Playwright run batches clicks until a handoff', async () => {
	const { el } = game();
	const opening = game({ dom: { '.btn': [el({ innerText: 'End Turn' })] } });
	const human = game({ view: 'player1', turn: 3 });
	let current = opening;
	let clicks = 0;
	const page = {
		evaluate: (script) => new Function('document', `return ${script}`)(current.document),
		locator: (selector) => ({
			nth: (index) => ({ dispatchEvent: () => { clicks++; current = human; } })
		})
	};
	const table = practiceTable(page, 'player2');
	const before = await table.read();
	const end = before.options[0];
	const result = await table.run(before, [end, end]);
	assert.equal(result.completed, 1);
	assert.equal(result.reason, 'human');
	assert.equal(clicks, 1);
	assert.equal(result.board.view, 'human');
});

test('Playwright waits for a settled update without repeating a card click', async () => {
	const setup = game({ view: 'player1', turn: 1 });
	let clicks = 0;
	let reads = 0;
	const table = practiceTable({
		evaluate(script) {
			const board = new Function('document', `return ${script}`)(setup.document);
			if (clicks) {
				reads++;
				if (reads >= 2) board.prompt = reads === 2 ? 'Resolving' : 'Choose a target';
			}
			return board;
		},
		locator(selector) {
			assert.equal(selector, '.hand [data-card-id="Card-2"]');
			return { dispatchEvent: () => { clicks++; } };
		}
	}, 'player1');
	const board = await table.read();
	const next = await table.click(board, { zone: '.hand', id: board.hand[0].id });
	assert.equal(next.prompt, 'Choose a target');
	assert.equal(clicks, 1);
	assert.equal(reads, 4);
});
