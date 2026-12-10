import { GEOMETRY } from '../engine/board';
import { applyAction, createGame, type GameConfig } from '../engine/reducer';
import { validRoadSpots, validSettlementSpots } from '../engine/rules';
import type { Action, GameState, ResourceCounts } from '../engine/types';
import { emptyResources } from '../engine/types';

export const CONFIG: GameConfig = {
  seed: 'TEST',
  boardType: 'beginner',
  players: [
    { name: 'Jan', color: 'red' },
    { name: 'Eva', color: 'blue' },
    { name: 'Petr', color: 'orange' },
  ],
};

export const newGame = (cfg: Partial<GameConfig> = {}) => createGame({ ...CONFIG, ...cfg });

/** Provede akci; při odmítnutí test spadne s důvodem. */
export function act(state: GameState, action: Action): GameState {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(`Akce ${action.type} odmítnuta: ${JSON.stringify(r.reason)}`);
  return r.state;
}

export function reject(state: GameState, action: Action) {
  const r = applyAction(state, action);
  if (r.ok) throw new Error(`Akce ${action.type} měla být odmítnuta`);
  return r.reason;
}

/** Odehraje zakládací fázi: každý hráč vezme první platné místo. */
export function finishSetup(state: GameState): GameState {
  let s = state;
  while (s.phase === 'setup') {
    s = act(s, { type: 'buildSettlement', vertex: validSettlementSpots(s)[0] });
    s = act(s, { type: 'buildRoad', edge: validRoadSpots(s)[0] });
  }
  return s;
}

/** Čistá úprava stavu pro přípravu testovacích situací. */
export function edit(state: GameState, fn: (s: GameState) => void): GameState {
  const s = structuredClone(state);
  fn(s);
  return s;
}

/** Hra ve fázi main pro hráče 0 bez staveb, s danými surovinami. */
export function mainPhase(resources: Partial<ResourceCounts> = {}): GameState {
  return edit(newGame(), (s) => {
    s.phase = 'main';
    s.setup = null;
    s.turn = 1;
    s.currentPlayer = 0;
    s.players[0].resources = { ...emptyResources(), ...resources };
  });
}

export const RICH: ResourceCounts = { wood: 10, brick: 10, wool: 10, grain: 10, ore: 10 };

export const hexVertex = (hex: string, k: number) => GEOMETRY.hexVertices[hex][k];
export const hexEdge = (hex: string, k: number) => GEOMETRY.hexEdges[hex][k];
