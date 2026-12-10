/** Základní typy herního jádra. Žádná závislost na UI. */

export const RESOURCES = ['wood', 'brick', 'wool', 'grain', 'ore'] as const;
export type Resource = (typeof RESOURCES)[number];
export type ResourceCounts = Record<Resource, number>;

export const TERRAINS = ['forest', 'hills', 'pasture', 'fields', 'mountains', 'desert'] as const;
export type Terrain = (typeof TERRAINS)[number];

/** Axiální souřadnice hexu. */
export interface HexCoord {
  q: number;
  r: number;
}

/** ID hexu ve tvaru "q,r". */
export type HexId = string;
/** Kanonické ID vrcholu: seřazená trojice hexů, které se ve vrcholu stýkají. */
export type VertexId = string;
/** Kanonické ID hrany: seřazená dvojice hexů, které hrana odděluje. */
export type EdgeId = string;

export interface Tile {
  id: HexId;
  q: number;
  r: number;
  terrain: Terrain;
  /** Číselný žeton 2–12, poušť má null. */
  token: number | null;
}

/** Druh přístavu: obecný 3:1 nebo specializovaný 2:1 na danou surovinu. */
export type PortKind = 'any' | Resource;

export interface Port {
  edge: EdgeId;
  kind: PortKind;
}

export type BoardType = 'random' | 'beginner';

export interface Board {
  type: BoardType;
  tiles: Tile[];
  ports: Port[];
  robber: HexId;
}

export type DevCard = 'knight' | 'victoryPoint' | 'roadBuilding' | 'plenty' | 'monopoly';

export interface OwnedDevCard {
  card: DevCard;
  /** Koupeno v aktuálním tahu – v tomto tahu ji nelze zahrát. */
  boughtThisTurn: boolean;
}

export type PlayerColor = 'red' | 'blue' | 'orange' | 'white';

export interface Player {
  id: number;
  name: string;
  color: PlayerColor;
  resources: ResourceCounts;
  devCards: OwnedDevCard[];
  knightsPlayed: number;
  /** Zbývající stavby v zásobě. */
  supply: { roads: number; settlements: number; cities: number };
}

export type BuildingKind = 'settlement' | 'city';

export interface Building {
  kind: BuildingKind;
  player: number;
}

/**
 * Fáze hry jako explicitní stavový automat.
 * Podrobná data fází (např. kdo odhazuje) se doplní v dalších milnících.
 */
export type PhaseName =
  | 'setup'
  | 'preRoll'
  | 'discard'
  | 'moveRobber'
  | 'main'
  | 'tradeOffer'
  | 'gameOver';

export interface LogEntry {
  turn: number;
  /** Klíč zprávy v i18n souboru + parametry; text se skládá až v UI. */
  key: string;
  params?: Record<string, string | number>;
}

export interface SetupState {
  /** Pořadí zakládacích tahů ("had"): 0,1,2,3,3,2,1,0. */
  order: number[];
  index: number;
  step: 'settlement' | 'road';
  /** Osada položená v tomto zakládacím tahu – cesta na ni musí navazovat. */
  lastSettlement: VertexId | null;
}

export interface DiceRoll {
  dice: [number, number];
  total: number;
  turn: number;
  /** Kdo co získal (veřejná informace). Klíč = ID hráče. */
  gains: Record<number, Partial<ResourceCounts>>;
}

export interface GameState {
  schemaVersion: number;
  seed: string;
  rng: number;
  board: Board;
  /** Obsazené vrcholy. */
  buildings: Record<VertexId, Building>;
  /** Obsazené hrany: ID hráče. */
  roads: Record<EdgeId, number>;
  players: Player[];
  bank: ResourceCounts;
  devDeck: DevCard[];
  phase: PhaseName;
  currentPlayer: number;
  turn: number;
  setup: SetupState | null;
  lastRoll: DiceRoll | null;
  longestRoad: number | null;
  largestArmy: number | null;
  winner: number | null;
  log: LogEntry[];
}

export type Action =
  | { type: 'buildSettlement'; vertex: VertexId }
  | { type: 'buildRoad'; edge: EdgeId }
  | { type: 'buildCity'; vertex: VertexId }
  | { type: 'rollDice' }
  | { type: 'endTurn' };

export type ActionType = Action['type'];

export type BuildKind = 'road' | 'settlement' | 'city';

/** Důvod, proč akce není platná. Text se skládá až v UI (i18n). */
export type Reason =
  | { code: 'wrongPhase' }
  | { code: 'gameOver' }
  | { code: 'unknownTarget' }
  | { code: 'occupied' }
  | { code: 'tooClose' }
  | { code: 'notConnected' }
  | { code: 'notNextToNewSettlement' }
  | { code: 'notOwnSettlement' }
  | { code: 'noSupply'; piece: BuildKind }
  | { code: 'missing'; missing: Partial<ResourceCounts> }
  | { code: 'noValidSpot'; piece: BuildKind }
  | { code: 'mustRollFirst' }
  | { code: 'alreadyRolled' };

export type RuleResult = { ok: true } | { ok: false; reason: Reason };

export type ActionResult = { ok: true; state: GameState } | { ok: false; reason: Reason };

export function emptyResources(): ResourceCounts {
  return { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
}
