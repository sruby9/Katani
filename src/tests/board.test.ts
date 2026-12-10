import { describe, expect, it } from 'vitest';
import {
  BEGINNER_PORTS,
  BEGINNER_TERRAINS,
  BEGINNER_TOKENS,
  GEOMETRY,
  NUMBER_TOKENS,
  TERRAIN_COUNTS,
  edgeIdOf,
  generateBoard,
  hexDistance,
  hexNeighbors,
  isRedToken,
  landHexes,
  portRatio,
  portVertices,
  redTokensSeparated,
  seaHexes,
  tokenDots,
  vertexIdOf,
} from '../engine/board';
import { seedToState } from '../engine/rng';
import type { Board, Tile } from '../engine/types';

const countBy = <T>(xs: T[]) =>
  xs.reduce<Record<string, number>>((m, x) => ((m[String(x)] = (m[String(x)] ?? 0) + 1), m), {});

function checkBoard(board: Board) {
  expect(board.tiles).toHaveLength(19);
  expect(countBy(board.tiles.map((t) => t.terrain))).toEqual(TERRAIN_COUNTS);
  const tokens = board.tiles.filter((t) => t.token !== null).map((t) => t.token!);
  expect(tokens.sort((a, b) => a - b)).toEqual([...NUMBER_TOKENS]);
  for (const t of board.tiles) expect(t.token === null).toBe(t.terrain === 'desert');
  expect(board.tiles.find((t) => t.id === board.robber)!.terrain).toBe('desert');
  expect(redTokensSeparated(board.tiles)).toBe(true);

  expect(board.ports).toHaveLength(9);
  expect(countBy(board.ports.map((p) => p.kind))).toEqual({
    any: 4, wood: 1, brick: 1, wool: 1, grain: 1, ore: 1,
  });
  const portVs = board.ports.flatMap(portVertices);
  expect(new Set(portVs).size).toBe(18); // žádný vrchol ve dvou přístavech
  for (const p of board.ports) expect(GEOMETRY.edges[p.edge].coastal).toBe(true);
}

describe('geometrie', () => {
  it('ostrov má 19 hexů v řadách 3-4-5-4-3 a 18 mořských hexů', () => {
    const hexes = landHexes();
    expect(hexes).toHaveLength(19);
    expect([-2, -1, 0, 1, 2].map((r) => hexes.filter((h) => h.r === r).length)).toEqual([3, 4, 5, 4, 3]);
    expect(seaHexes()).toHaveLength(18);
  });

  it('má 54 vrcholů a 72 hran', () => {
    expect(Object.keys(GEOMETRY.vertices)).toHaveLength(54);
    expect(Object.keys(GEOMETRY.edges)).toHaveLength(72);
  });

  it('sdílený vrchol má jedno ID bez ohledu na pořadí hexů', () => {
    const a = { q: 0, r: 0 }, b = { q: 1, r: 0 }, c = { q: 0, r: 1 };
    const id = vertexIdOf(a, b, c);
    expect(vertexIdOf(c, a, b)).toBe(id);
    expect(vertexIdOf(b, c, a)).toBe(id);
    expect(GEOMETRY.vertices[id].hexes).toHaveLength(3);
    // vrchol se objeví mezi rohy všech tří hexů
    for (const h of ['0,0', '1,0', '0,1']) expect(GEOMETRY.hexVertices[h]).toContain(id);
    expect(edgeIdOf(a, b)).toBe(edgeIdOf(b, a));
  });

  it('každý hex má 6 různých vrcholů a 6 hran, vrcholy hrany patří hexu', () => {
    for (const h of GEOMETRY.hexes) {
      const id = `${h.q},${h.r}`;
      expect(new Set(GEOMETRY.hexVertices[id]).size).toBe(6);
      expect(new Set(GEOMETRY.hexEdges[id]).size).toBe(6);
      for (const e of GEOMETRY.hexEdges[id]) {
        for (const v of GEOMETRY.edges[e].vertices) expect(GEOMETRY.hexVertices[id]).toContain(v);
      }
    }
  });

  it('sousednosti vrcholů jsou symetrické, stupeň 2 nebo 3', () => {
    const degrees = countBy(Object.values(GEOMETRY.vertices).map((v) => v.neighbors.length));
    expect(degrees).toEqual({ 2: 18, 3: 36 });
    for (const v of Object.values(GEOMETRY.vertices)) {
      for (const n of v.neighbors) expect(GEOMETRY.vertices[n].neighbors).toContain(v.id);
      expect(v.edges).toHaveLength(v.neighbors.length);
    }
  });

  it('vrcholy jsou ve vzdálenosti 1 od středů svých hexů', () => {
    for (const v of Object.values(GEOMETRY.vertices)) {
      for (const hid of v.hexes) {
        const [q, r] = hid.split(',').map(Number);
        const cx = Math.sqrt(3) * (q + r / 2), cy = 1.5 * r;
        expect(Math.hypot(v.x - cx, v.y - cy)).toBeCloseTo(1, 9);
      }
    }
  });

  it('pobřeží má 30 hran seřazených po obvodu', () => {
    expect(GEOMETRY.coastalEdges).toHaveLength(30);
    const angles = GEOMETRY.coastalEdges.map((id) => {
      const e = GEOMETRY.edges[id];
      const a = Math.atan2(e.y, e.x);
      return a < 0 ? a + 2 * Math.PI : a;
    });
    expect([...angles].sort((a, b) => a - b)).toEqual(angles);
    // sousední pobřežní hrany v pořadí sdílejí vrchol
    for (let i = 0; i < 30; i++) {
      const a = GEOMETRY.edges[GEOMETRY.coastalEdges[i]].vertices;
      const b = GEOMETRY.edges[GEOMETRY.coastalEdges[(i + 1) % 30]].vertices;
      expect(a.some((v) => b.includes(v))).toBe(true);
    }
  });

  it('hexDistance a sousedé', () => {
    expect(hexDistance({ q: 0, r: 0 }, { q: 2, r: -1 })).toBe(2);
    expect(hexNeighbors('0,0')).toHaveLength(6);
    for (const n of hexNeighbors('0,0')) {
      const [q, r] = n.split(',').map(Number);
      expect(hexDistance({ q: 0, r: 0 }, { q, r })).toBe(1);
    }
  });
});

describe('žetony a přístavy', () => {
  it('tečky a červené žetony', () => {
    expect([2, 3, 4, 5, 6, 8, 9, 10, 11, 12].map(tokenDots)).toEqual([1, 2, 3, 4, 5, 5, 4, 3, 2, 1]);
    expect(isRedToken(6)).toBe(true);
    expect(isRedToken(8)).toBe(true);
    expect(isRedToken(9)).toBe(false);
    expect(isRedToken(null)).toBe(false);
  });

  it('poměry přístavů', () => {
    expect(portRatio('any')).toBe(3);
    expect(portRatio('ore')).toBe(2);
  });

  it('redTokensSeparated pozná sousední 6 a 8', () => {
    const tile = (id: string, token: number): Tile => {
      const [q, r] = id.split(',').map(Number);
      return { id, q, r, terrain: 'forest', token };
    };
    expect(redTokensSeparated([tile('0,0', 6), tile('1,0', 8)])).toBe(false);
    expect(redTokensSeparated([tile('0,0', 6), tile('1,0', 6)])).toBe(false);
    expect(redTokensSeparated([tile('0,0', 6), tile('2,0', 8)])).toBe(true);
  });
});

describe('generování plánu', () => {
  it('náhodný plán má správné počty a 6/8 nikdy vedle sebe (500 seedů)', () => {
    for (let i = 0; i < 500; i++) {
      const [board] = generateBoard('random', seedToState(`SEED${i}`));
      checkBoard(board);
    }
  });

  it('stejný seed = stejný plán, jiný seed = jiný plán', () => {
    const [a, sa] = generateBoard('random', seedToState('KOLONIE'));
    const [b, sb] = generateBoard('random', seedToState('KOLONIE'));
    const [c] = generateBoard('random', seedToState('JINY'));
    expect(a).toEqual(b);
    expect(sa).toBe(sb);
    expect(c).not.toEqual(a);
  });

  it('začátečnický plán je pevný a platný', () => {
    expect(BEGINNER_TERRAINS).toHaveLength(19);
    expect(BEGINNER_TOKENS).toHaveLength(18);
    expect(BEGINNER_PORTS).toHaveLength(9);
    const [a, sa] = generateBoard('beginner', seedToState('A'));
    const [b] = generateBoard('beginner', seedToState('B'));
    expect(a).toEqual(b);
    expect(sa).toBe(seedToState('A')); // pevný plán nespotřebuje náhodu
    expect(a.type).toBe('beginner');
    checkBoard(a);
  });
});
