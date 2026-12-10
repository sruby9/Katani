/**
 * Geometrie hexového ostrova a generování plánu.
 *
 * Hexy jsou "pointy-top" v axiálních souřadnicích (q, r).
 * Vrchol je jednoznačně určen trojicí hexů (i mořských), které se v něm stýkají,
 * hrana dvojicí hexů, které odděluje. Seřazením těchto hexů vznikají kanonická ID,
 * takže vrchol sdílený třemi hexy je vždy jeden objekt.
 */
import type {
  Board,
  BoardType,
  EdgeId,
  HexCoord,
  HexId,
  Port,
  PortKind,
  Terrain,
  Tile,
  VertexId,
} from './types';
import { RESOURCES } from './types';
import { shuffle, type RngState } from './rng';

export const BOARD_RADIUS = 2;

/** Směry sousedů seřazené podle úhlu (0°, 60°, … ve směru hodinových ručiček, osa y dolů). */
export const DIRECTIONS: readonly HexCoord[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
];

export const hexId = (h: HexCoord): HexId => `${h.q},${h.r}`;

export function parseHexId(id: HexId): HexCoord {
  const [q, r] = id.split(',').map(Number);
  return { q, r };
}

export const addHex = (a: HexCoord, b: HexCoord): HexCoord => ({ q: a.q + b.q, r: a.r + b.r });

export function hexDistance(a: HexCoord, b: HexCoord): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** Střed hexu v jednotkách, kde poloměr hexu = 1. */
export function hexCenter(h: HexCoord): { x: number; y: number } {
  return { x: Math.sqrt(3) * (h.q + h.r / 2), y: 1.5 * h.r };
}

/** Hexy ostrova po řadách (3-4-5-4-3), zleva doprava, shora dolů. */
export function landHexes(radius = BOARD_RADIUS): HexCoord[] {
  const out: HexCoord[] = [];
  for (let r = -radius; r <= radius; r++) {
    for (let q = Math.max(-radius, -radius - r); q <= Math.min(radius, radius - r); q++) {
      out.push({ q, r });
    }
  }
  return out;
}

/** Prstenec mořských hexů okolo ostrova. */
export function seaHexes(radius = BOARD_RADIUS): HexCoord[] {
  return landHexes(radius + 1).filter((h) => hexDistance(h, { q: 0, r: 0 }) === radius + 1);
}

const sortIds = (ids: HexId[]): string =>
  ids
    .map(parseHexId)
    .sort((a, b) => a.q - b.q || a.r - b.r)
    .map(hexId)
    .join('|');

export const vertexIdOf = (a: HexCoord, b: HexCoord, c: HexCoord): VertexId =>
  sortIds([hexId(a), hexId(b), hexId(c)]);

export const edgeIdOf = (a: HexCoord, b: HexCoord): EdgeId => sortIds([hexId(a), hexId(b)]);

export interface VertexInfo {
  id: VertexId;
  x: number;
  y: number;
  /** Pevninské hexy, které se ve vrcholu stýkají (1–3). */
  hexes: HexId[];
  edges: EdgeId[];
  /** Sousední vrcholy (spojené hranou). */
  neighbors: VertexId[];
}

export interface EdgeInfo {
  id: EdgeId;
  vertices: [VertexId, VertexId];
  /** Pevninské hexy, které hrana odděluje (1–2). */
  hexes: HexId[];
  x: number;
  y: number;
  coastal: boolean;
}

export interface Geometry {
  hexes: HexCoord[];
  vertices: Record<VertexId, VertexInfo>;
  edges: Record<EdgeId, EdgeInfo>;
  /** Vrcholy hexu v pořadí rohů (30°, 90°, …). */
  hexVertices: Record<HexId, VertexId[]>;
  hexEdges: Record<HexId, EdgeId[]>;
  /** Pobřežní hrany seřazené po obvodu ostrova (proti směru od východu). */
  coastalEdges: EdgeId[];
}

function buildGeometry(radius: number): Geometry {
  const hexes = landHexes(radius);
  const land = new Set(hexes.map(hexId));
  const vertices: Record<VertexId, VertexInfo> = {};
  const edges: Record<EdgeId, EdgeInfo> = {};
  const hexVertices: Record<HexId, VertexId[]> = {};
  const hexEdges: Record<HexId, EdgeId[]> = {};

  const centroid = (cs: HexCoord[]) => {
    const pts = cs.map(hexCenter);
    return {
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
    };
  };

  for (const h of hexes) {
    const hid = hexId(h);
    const vs: VertexId[] = [];
    const es: EdgeId[] = [];
    for (let k = 0; k < 6; k++) {
      const n1 = addHex(h, DIRECTIONS[k]);
      const n2 = addHex(h, DIRECTIONS[(k + 1) % 6]);
      // Roh k leží mezi sousedy ve směru k a k+1.
      const vid = vertexIdOf(h, n1, n2);
      if (!vertices[vid]) {
        const { x, y } = centroid([h, n1, n2]);
        vertices[vid] = {
          id: vid,
          x,
          y,
          hexes: [h, n1, n2].map(hexId).filter((id) => land.has(id)),
          edges: [],
          neighbors: [],
        };
      }
      vs.push(vid);

      // Hrana k odděluje hex od souseda ve směru k; její konce jsou rohy k-1 a k.
      const nb = n1;
      const eid = edgeIdOf(h, nb);
      if (!edges[eid]) {
        const prev = addHex(h, DIRECTIONS[(k + 5) % 6]);
        const vA = vertexIdOf(h, prev, nb);
        const vB = vertexIdOf(h, nb, n2);
        const { x, y } = centroid([h, nb]);
        const landSides = [h, nb].map(hexId).filter((id) => land.has(id));
        edges[eid] = {
          id: eid,
          vertices: [vA, vB],
          hexes: landSides,
          x,
          y,
          coastal: landSides.length === 1,
        };
      }
      es.push(eid);
    }
    hexVertices[hid] = vs;
    hexEdges[hid] = es;
  }

  for (const e of Object.values(edges)) {
    const [a, b] = e.vertices;
    vertices[a].edges.push(e.id);
    vertices[b].edges.push(e.id);
    vertices[a].neighbors.push(b);
    vertices[b].neighbors.push(a);
  }

  const angle = (e: EdgeInfo) => {
    const a = Math.atan2(e.y, e.x);
    return a < 0 ? a + 2 * Math.PI : a;
  };
  const coastalEdges = Object.values(edges)
    .filter((e) => e.coastal)
    .sort((a, b) => angle(a) - angle(b))
    .map((e) => e.id);

  return { hexes, vertices, edges, hexVertices, hexEdges, coastalEdges };
}

/** Geometrie standardního ostrova (počítá se jednou, je neměnná). */
export const GEOMETRY: Geometry = buildGeometry(BOARD_RADIUS);

export function hexNeighbors(id: HexId): HexId[] {
  const h = parseHexId(id);
  return DIRECTIONS.map((d) => hexId(addHex(h, d)));
}

// ---------------------------------------------------------------------------
// Složení plánu
// ---------------------------------------------------------------------------

export const TERRAIN_COUNTS: Record<Terrain, number> = {
  forest: 4,
  pasture: 4,
  fields: 4,
  hills: 3,
  mountains: 3,
  desert: 1,
};

export const NUMBER_TOKENS: readonly number[] = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];

export const PORT_KINDS: readonly PortKind[] = ['any', 'any', 'any', 'any', ...RESOURCES];

/**
 * Indexy pobřežních hran (z 30), kde leží přístavy.
 * Rozestupy 3–4 hrany zaručí, že žádný vrchol nepatří dvěma přístavům.
 */
export const PORT_SLOTS: readonly number[] = [0, 3, 7, 10, 13, 17, 20, 23, 27];

/** Počet teček na žetonu = počet kombinací dvou kostek dávajících číslo. */
export function tokenDots(n: number): number {
  return 6 - Math.abs(7 - n);
}

export const isRedToken = (n: number | null): boolean => n === 6 || n === 8;

export function portRatio(kind: PortKind): 2 | 3 {
  return kind === 'any' ? 3 : 2;
}

/** Vrací true, pokud žádné dva žetony 6/8 neleží na sousedních hexech. */
export function redTokensSeparated(tiles: readonly Tile[]): boolean {
  const red = new Set(tiles.filter((t) => isRedToken(t.token)).map((t) => t.id));
  for (const id of red) {
    if (hexNeighbors(id).some((n) => red.has(n))) return false;
  }
  return true;
}

function terrainList(): Terrain[] {
  const out: Terrain[] = [];
  for (const [t, n] of Object.entries(TERRAIN_COUNTS) as [Terrain, number][]) {
    for (let i = 0; i < n; i++) out.push(t);
  }
  return out;
}

function makeTiles(terrains: readonly Terrain[], tokens: readonly number[]): Tile[] {
  let ti = 0;
  return GEOMETRY.hexes.map((h, i) => {
    const terrain = terrains[i];
    const token = terrain === 'desert' ? null : tokens[ti++];
    return { id: hexId(h), q: h.q, r: h.r, terrain, token };
  });
}

function makePorts(kinds: readonly PortKind[]): Port[] {
  return PORT_SLOTS.map((slot, i) => ({ edge: GEOMETRY.coastalEdges[slot], kind: kinds[i] }));
}

function robberStart(tiles: readonly Tile[]): HexId {
  return tiles.find((t) => t.terrain === 'desert')!.id;
}

/** Pevný plán pro začátečníky (vlastní rozložení, po řadách 3-4-5-4-3). */
export const BEGINNER_TERRAINS: readonly Terrain[] = [
  'mountains', 'pasture', 'forest',
  'fields', 'hills', 'pasture', 'hills',
  'fields', 'forest', 'desert', 'forest', 'mountains',
  'forest', 'mountains', 'fields', 'pasture',
  'hills', 'fields', 'pasture',
];
export const BEGINNER_TOKENS: readonly number[] = [
  10, 2, 9,
  12, 6, 4, 10,
  9, 11, 3, 8,
  8, 3, 4, 5,
  5, 6, 11,
];
export const BEGINNER_PORTS: readonly PortKind[] = [
  'any', 'wool', 'any', 'ore', 'grain', 'any', 'brick', 'wood', 'any',
];

/** Kolikrát nejvýš míchat žetony, než se 6 a 8 rozestoupí (prakticky stačí jednotky). */
const MAX_TOKEN_SHUFFLES = 1000;

/**
 * Vygeneruje plán. Náhodný plán míchá terény, žetony i přístavy podle RNG;
 * žetony se míchají znovu, dokud 6 a 8 sousedí.
 */
export function generateBoard(type: BoardType, rng: RngState): [Board, RngState] {
  if (type === 'beginner') {
    const tiles = makeTiles(BEGINNER_TERRAINS, BEGINNER_TOKENS);
    return [{ type, tiles, ports: makePorts(BEGINNER_PORTS), robber: robberStart(tiles) }, rng];
  }

  let s = rng;
  let terrains: Terrain[];
  [terrains, s] = shuffle(terrainList(), s);

  let tiles: Tile[] | null = null;
  for (let i = 0; i < MAX_TOKEN_SHUFFLES; i++) {
    let tokens: number[];
    [tokens, s] = shuffle(NUMBER_TOKENS, s);
    const candidate = makeTiles(terrains, tokens);
    if (redTokensSeparated(candidate)) {
      tiles = candidate;
      break;
    }
  }
  /* v8 ignore next 3 -- při 1000 pokusech prakticky nenastane */
  if (!tiles) {
    throw new Error('Nepodařilo se rozmístit žetony 6 a 8.');
  }

  let ports: PortKind[];
  [ports, s] = shuffle(PORT_KINDS, s);

  return [{ type, tiles, ports: makePorts(ports), robber: robberStart(tiles) }, s];
}

/** Vrcholy, na které se přístav vztahuje. */
export function portVertices(port: Port): [VertexId, VertexId] {
  return GEOMETRY.edges[port.edge].vertices;
}
