/**
 * Validace akcí. Každá funkce je čistá a vrací { ok } nebo důvod odmítnutí.
 * UI používá stejné funkce k zašednutí tlačítek a zvýraznění platných míst.
 */
import { GEOMETRY } from './board';
import type {
  Action,
  BuildKind,
  EdgeId,
  GameState,
  Player,
  Reason,
  ResourceCounts,
  RuleResult,
  VertexId,
} from './types';
import { RESOURCES } from './types';

export const COSTS: Record<BuildKind | 'devCard', Partial<ResourceCounts>> = {
  road: { wood: 1, brick: 1 },
  settlement: { wood: 1, brick: 1, wool: 1, grain: 1 },
  city: { grain: 2, ore: 3 },
  devCard: { wool: 1, grain: 1, ore: 1 },
};

const OK: RuleResult = { ok: true };
const fail = (reason: Reason): RuleResult => ({ ok: false, reason });

/** Kolik kterých surovin hráči chybí do ceny (prázdný objekt = má dost). */
export function missingResources(have: ResourceCounts, cost: Partial<ResourceCounts>): Partial<ResourceCounts> {
  const missing: Partial<ResourceCounts> = {};
  for (const r of RESOURCES) {
    const need = (cost[r] ?? 0) - have[r];
    if (need > 0) missing[r] = need;
  }
  return missing;
}

function checkCost(player: Player, kind: BuildKind): RuleResult {
  const missing = missingResources(player.resources, COSTS[kind]);
  return Object.keys(missing).length ? fail({ code: 'missing', missing }) : OK;
}

const SUPPLY_KEY = { road: 'roads', settlement: 'settlements', city: 'cities' } as const;

function checkSupply(player: Player, kind: BuildKind): RuleResult {
  return player.supply[SUPPLY_KEY[kind]] > 0 ? OK : fail({ code: 'noSupply', piece: kind });
}

/** Hráč, který má právě držet zařízení (kvůli předávací obrazovce). */
export function deviceHolder(state: GameState): number {
  return state.currentPlayer;
}

export const currentPlayer = (state: GameState): Player => state.players[state.currentPlayer];

// ---------------------------------------------------------------------------
// Prostorová pravidla (bez ohledu na fázi a suroviny)
// ---------------------------------------------------------------------------

/** Osada smí stát jen na volném vrcholu, jehož sousedé jsou také volní. */
export function settlementSpotRule(state: GameState, player: number, vertex: VertexId, needRoad: boolean): RuleResult {
  const v = GEOMETRY.vertices[vertex];
  if (!v) return fail({ code: 'unknownTarget' });
  if (state.buildings[vertex]) return fail({ code: 'occupied' });
  if (v.neighbors.some((n) => state.buildings[n])) return fail({ code: 'tooClose' });
  if (needRoad && !v.edges.some((e) => state.roads[e] === player)) return fail({ code: 'notConnected' });
  return OK;
}

/**
 * Cesta musí navazovat na vlastní stavbu, nebo na vlastní cestu přes vrchol,
 * na kterém nestojí cizí stavba.
 */
export function roadSpotRule(state: GameState, player: number, edge: EdgeId): RuleResult {
  const e = GEOMETRY.edges[edge];
  if (!e) return fail({ code: 'unknownTarget' });
  if (state.roads[edge] !== undefined) return fail({ code: 'occupied' });

  if (state.phase === 'setup') {
    const last = state.setup!.lastSettlement;
    return last && e.vertices.includes(last) ? OK : fail({ code: 'notNextToNewSettlement' });
  }

  const connected = e.vertices.some((vid) => {
    const b = state.buildings[vid];
    if (b) return b.player === player;
    return GEOMETRY.vertices[vid].edges.some((other) => other !== edge && state.roads[other] === player);
  });
  return connected ? OK : fail({ code: 'notConnected' });
}

// ---------------------------------------------------------------------------
// Úplná validace akcí
// ---------------------------------------------------------------------------

function phaseCheck(state: GameState, allowed: GameState['phase'][]): RuleResult {
  if (state.phase === 'gameOver') return fail({ code: 'gameOver' });
  if (allowed.includes(state.phase)) return OK;
  if (state.phase === 'preRoll') return fail({ code: 'mustRollFirst' });
  return fail({ code: 'wrongPhase' });
}

const firstFailure = (...checks: (() => RuleResult)[]): RuleResult => {
  for (const c of checks) {
    const r = c();
    if (!r.ok) return r;
  }
  return OK;
};

export function canBuildSettlement(state: GameState, vertex: VertexId): RuleResult {
  const p = currentPlayer(state);
  if (state.phase === 'setup') {
    if (state.setup!.step !== 'settlement') return fail({ code: 'wrongPhase' });
    return settlementSpotRule(state, p.id, vertex, false);
  }
  return firstFailure(
    () => phaseCheck(state, ['main']),
    () => checkSupply(p, 'settlement'),
    () => checkCost(p, 'settlement'),
    () => settlementSpotRule(state, p.id, vertex, true),
  );
}

export function canBuildRoad(state: GameState, edge: EdgeId): RuleResult {
  const p = currentPlayer(state);
  if (state.phase === 'setup') {
    if (state.setup!.step !== 'road') return fail({ code: 'wrongPhase' });
    return roadSpotRule(state, p.id, edge);
  }
  return firstFailure(
    () => phaseCheck(state, ['main']),
    () => checkSupply(p, 'road'),
    () => checkCost(p, 'road'),
    () => roadSpotRule(state, p.id, edge),
  );
}

export function canBuildCity(state: GameState, vertex: VertexId): RuleResult {
  const p = currentPlayer(state);
  return firstFailure(
    () => phaseCheck(state, ['main']),
    () => checkSupply(p, 'city'),
    () => checkCost(p, 'city'),
    () => {
      const b = state.buildings[vertex];
      return b && b.kind === 'settlement' && b.player === p.id ? OK : fail({ code: 'notOwnSettlement' });
    },
  );
}

export function canRollDice(state: GameState): RuleResult {
  if (state.phase === 'main') return fail({ code: 'alreadyRolled' });
  return phaseCheck(state, ['preRoll']);
}

export function canEndTurn(state: GameState): RuleResult {
  return phaseCheck(state, ['main']);
}

export function validateAction(state: GameState, action: Action): RuleResult {
  switch (action.type) {
    case 'buildSettlement':
      return canBuildSettlement(state, action.vertex);
    case 'buildRoad':
      return canBuildRoad(state, action.edge);
    case 'buildCity':
      return canBuildCity(state, action.vertex);
    case 'rollDice':
      return canRollDice(state);
    case 'endTurn':
      return canEndTurn(state);
  }
}

// ---------------------------------------------------------------------------
// Pomůcky pro UI: platná místa a dostupnost staveb
// ---------------------------------------------------------------------------

export function validSettlementSpots(state: GameState): VertexId[] {
  return Object.keys(GEOMETRY.vertices).filter((v) => canBuildSettlement(state, v).ok);
}

export function validRoadSpots(state: GameState): EdgeId[] {
  return Object.keys(GEOMETRY.edges).filter((e) => canBuildRoad(state, e).ok);
}

export function validCitySpots(state: GameState): VertexId[] {
  return Object.keys(state.buildings).filter((v) => canBuildCity(state, v).ok);
}

export function validSpots(state: GameState, kind: BuildKind): string[] {
  if (kind === 'road') return validRoadSpots(state);
  if (kind === 'settlement') return validSettlementSpots(state);
  return validCitySpots(state);
}

/**
 * Lze teď stavět daný typ stavby? Vrací první důvod v pořadí:
 * fáze → zásoba → suroviny → existence platného místa.
 */
export function buildOption(state: GameState, kind: BuildKind): RuleResult {
  const p = currentPlayer(state);
  if (state.phase === 'setup') {
    const want = state.setup!.step === 'settlement' ? 'settlement' : 'road';
    return kind === want ? OK : fail({ code: 'wrongPhase' });
  }
  return firstFailure(
    () => phaseCheck(state, ['main']),
    () => checkSupply(p, kind),
    () => checkCost(p, kind),
    () => (validSpots(state, kind).length ? OK : fail({ code: 'noValidSpot', piece: kind })),
  );
}
