/**
 * Vytvoření hry a (od milníku 2) applyAction(state, action) -> nový stav.
 */
import type {
  Action,
  ActionResult,
  BoardType,
  DevCard,
  GameState,
  LogEntry,
  Player,
  PlayerColor,
  Resource,
  ResourceCounts,
  Terrain,
} from './types';
import { emptyResources, RESOURCES } from './types';
import { generateBoard, GEOMETRY } from './board';
import { normalizeSeed, rollDie, seedToState, shuffle } from './rng';
import { COSTS, validateAction } from './rules';
import { totalPoints, WINNING_POINTS } from './scoring';

export const SCHEMA_VERSION = 1;

export const BANK_PER_RESOURCE = 19;

export const DEV_DECK_COMPOSITION: Record<DevCard, number> = {
  knight: 14,
  victoryPoint: 5,
  roadBuilding: 2,
  plenty: 2,
  monopoly: 2,
};

export const SUPPLY = { roads: 15, settlements: 5, cities: 4 } as const;

export interface PlayerSetup {
  name: string;
  color: PlayerColor;
}

export interface GameConfig {
  seed: string;
  boardType: BoardType;
  players: PlayerSetup[];
}

export function createGame(config: GameConfig): GameState {
  if (config.players.length < 3 || config.players.length > 4) {
    throw new Error('Hra je pro 3–4 hráče.');
  }
  const seed = normalizeSeed(config.seed);
  let rng = seedToState(seed);

  const [board, afterBoard] = generateBoard(config.boardType, rng);
  rng = afterBoard;

  // Pořadí hráčů se určí náhodně.
  let order: PlayerSetup[];
  [order, rng] = shuffle(config.players, rng);
  const players: Player[] = order.map((p, id) => ({
    id,
    name: p.name.trim() || `Hráč ${id + 1}`,
    color: p.color,
    resources: emptyResources(),
    devCards: [],
    knightsPlayed: 0,
    supply: { ...SUPPLY },
  }));

  const deck: DevCard[] = [];
  for (const [card, n] of Object.entries(DEV_DECK_COMPOSITION) as [DevCard, number][]) {
    for (let i = 0; i < n; i++) deck.push(card);
  }
  let devDeck: DevCard[];
  [devDeck, rng] = shuffle(deck, rng);

  const bank = emptyResources();
  for (const r of RESOURCES) bank[r] = BANK_PER_RESOURCE;

  return {
    schemaVersion: SCHEMA_VERSION,
    seed,
    rng,
    board,
    buildings: {},
    roads: {},
    players,
    bank,
    devDeck,
    phase: 'setup',
    currentPlayer: 0,
    turn: 0,
    setup: { order: snakeOrder(players.length), index: 0, step: 'settlement', lastSettlement: null },
    lastRoll: null,
    longestRoad: null,
    largestArmy: null,
    winner: null,
    log: [{ turn: 0, key: 'gameStarted', params: { seed } }],
  };
}

/** Zakládací pořadí "had": 0,1,…,n-1,n-1,…,1,0. */
export function snakeOrder(n: number): number[] {
  const forward = Array.from({ length: n }, (_, i) => i);
  return [...forward, ...forward.slice().reverse()];
}

export const TERRAIN_RESOURCE: Record<Terrain, Resource | null> = {
  forest: 'wood',
  hills: 'brick',
  pasture: 'wool',
  fields: 'grain',
  mountains: 'ore',
  desert: null,
};

// ---------------------------------------------------------------------------
// applyAction
// ---------------------------------------------------------------------------

/**
 * Jediný vstupní bod pro změnu stavu. Je deterministický a vstupní stav nemění.
 * Neplatnou akci odmítne s důvodem.
 */
export function applyAction(state: GameState, action: Action): ActionResult {
  const check = validateAction(state, action);
  if (!check.ok) return { ok: false, reason: check.reason };

  const s: GameState = structuredClone(state);
  switch (action.type) {
    case 'buildSettlement':
      buildSettlement(s, action.vertex);
      break;
    case 'buildRoad':
      buildRoad(s, action.edge);
      break;
    case 'buildCity':
      buildCity(s, action.vertex);
      break;
    case 'rollDice':
      rollDice(s);
      break;
    case 'endTurn':
      endTurn(s);
      break;
  }
  checkWin(s);
  return { ok: true, state: s };
}

function log(s: GameState, key: string, params?: LogEntry['params']) {
  s.log.push(params ? { turn: s.turn, key, params } : { turn: s.turn, key });
}

function pay(s: GameState, player: Player, cost: Partial<ResourceCounts>) {
  for (const r of RESOURCES) {
    const n = cost[r] ?? 0;
    player.resources[r] -= n;
    s.bank[r] += n;
  }
}

function give(s: GameState, player: Player, r: Resource, n: number) {
  player.resources[r] += n;
  s.bank[r] -= n;
}

function buildSettlement(s: GameState, vertex: string) {
  const p = s.players[s.currentPlayer];
  s.buildings[vertex] = { kind: 'settlement', player: p.id };
  p.supply.settlements -= 1;

  if (s.phase === 'setup') {
    const setup = s.setup!;
    setup.step = 'road';
    setup.lastSettlement = vertex;
    log(s, 'setupSettlement', { player: p.id });
    // Za druhou osadu po surovině z každého sousedního hexu.
    if (setup.index >= s.players.length) {
      const gained: Partial<ResourceCounts> = {};
      for (const hid of GEOMETRY.vertices[vertex].hexes) {
        const tile = s.board.tiles.find((t) => t.id === hid)!;
        const r = TERRAIN_RESOURCE[tile.terrain];
        if (r && s.bank[r] > 0) {
          give(s, p, r, 1);
          gained[r] = (gained[r] ?? 0) + 1;
        }
      }
      log(s, 'startingResources', { player: p.id, ...gained });
    }
    return;
  }
  pay(s, p, COSTS.settlement);
  log(s, 'buildSettlement', { player: p.id });
}

function buildRoad(s: GameState, edge: string) {
  const p = s.players[s.currentPlayer];
  s.roads[edge] = p.id;
  p.supply.roads -= 1;

  if (s.phase === 'setup') {
    log(s, 'setupRoad', { player: p.id });
    advanceSetup(s);
    return;
  }
  pay(s, p, COSTS.road);
  log(s, 'buildRoad', { player: p.id });
}

function advanceSetup(s: GameState) {
  const setup = s.setup!;
  setup.index += 1;
  if (setup.index >= setup.order.length) {
    s.setup = null;
    s.phase = 'preRoll';
    s.currentPlayer = 0;
    s.turn = 1;
    log(s, 'turnStart', { player: 0 });
    return;
  }
  setup.step = 'settlement';
  setup.lastSettlement = null;
  s.currentPlayer = setup.order[setup.index];
}

function buildCity(s: GameState, vertex: string) {
  const p = s.players[s.currentPlayer];
  s.buildings[vertex] = { kind: 'city', player: p.id };
  p.supply.cities -= 1;
  p.supply.settlements += 1; // osada se vrací do zásoby
  pay(s, p, COSTS.city);
  log(s, 'buildCity', { player: p.id });
}

function rollDice(s: GameState) {
  let a: number, b: number;
  [a, s.rng] = rollDie(s.rng);
  [b, s.rng] = rollDie(s.rng);
  const total = a + b;
  log(s, 'roll', { player: s.currentPlayer, total });
  const gains = total === 7 ? {} : produce(s, total);
  s.lastRoll = { dice: [a, b], total, turn: s.turn, gains };
  s.phase = 'main';
}

/**
 * Rozdělí suroviny za hod. Když banka nestačí všem oprávněným, nedostane nikdo
 * (výjimka: nárok má jediný hráč – dostane, co v bance zbylo).
 */
export function produce(s: GameState, total: number): Record<number, Partial<ResourceCounts>> {
  const claims: Record<Resource, Record<number, number>> = {
    wood: {}, brick: {}, wool: {}, grain: {}, ore: {},
  };
  for (const tile of s.board.tiles) {
    if (tile.token !== total || tile.id === s.board.robber) continue;
    const r = TERRAIN_RESOURCE[tile.terrain]!;
    for (const vid of GEOMETRY.hexVertices[tile.id]) {
      const b = s.buildings[vid];
      if (!b) continue;
      claims[r][b.player] = (claims[r][b.player] ?? 0) + (b.kind === 'city' ? 2 : 1);
    }
  }

  const gains: Record<number, Partial<ResourceCounts>> = {};
  for (const r of RESOURCES) {
    const entries = Object.entries(claims[r]).map(([pid, n]) => [Number(pid), n] as const);
    if (!entries.length) continue;
    const demand = entries.reduce((sum, [, n]) => sum + n, 0);
    let grant: (readonly [number, number])[];
    if (demand <= s.bank[r]) grant = entries;
    else if (entries.length === 1) grant = [[entries[0][0], s.bank[r]]];
    else grant = [];
    if (grant.length === 0 || grant.every(([, n]) => n === 0)) {
      log(s, 'shortage', { resource: r });
      continue;
    }
    for (const [pid, n] of grant) {
      give(s, s.players[pid], r, n);
      (gains[pid] ??= {})[r] = n;
    }
    if (grant.length === 1 && grant[0][1] < entries[0][1]) log(s, 'shortage', { resource: r });
  }
  for (const [pid, g] of Object.entries(gains)) log(s, 'produce', { player: Number(pid), ...g });
  return gains;
}

function endTurn(s: GameState) {
  for (const c of s.players[s.currentPlayer].devCards) c.boughtThisTurn = false;
  s.currentPlayer = (s.currentPlayer + 1) % s.players.length;
  s.turn += 1;
  s.phase = 'preRoll';
  log(s, 'turnStart', { player: s.currentPlayer });
}

/** Vyhrát lze jen na vlastním tahu: kontroluje se hráč na tahu po každé akci. */
function checkWin(s: GameState) {
  if (s.phase === 'setup' || s.phase === 'gameOver') return;
  if (totalPoints(s, s.currentPlayer) >= WINNING_POINTS) {
    s.phase = 'gameOver';
    s.winner = s.currentPlayer;
    log(s, 'win', { player: s.currentPlayer });
  }
}
