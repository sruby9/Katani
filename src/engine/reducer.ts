/**
 * Vytvoření hry a (od milníku 2) applyAction(state, action) -> nový stav.
 */
import type { BoardType, DevCard, GameState, Player, PlayerColor } from './types';
import { emptyResources, RESOURCES } from './types';
import { generateBoard } from './board';
import { normalizeSeed, seedToState, shuffle } from './rng';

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
    longestRoad: null,
    largestArmy: null,
    log: [],
  };
}
