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
  longestRoad: number | null;
  largestArmy: number | null;
  log: LogEntry[];
}

export function emptyResources(): ResourceCounts {
  return { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
}
