import { describe, expect, it } from 'vitest';
import { GEOMETRY } from '../engine/board';
import { snakeOrder, TERRAIN_RESOURCE } from '../engine/reducer';
import { buildOption, deviceHolder, validRoadSpots, validSettlementSpots } from '../engine/rules';
import { act, finishSetup, newGame, reject } from './helpers';

describe('zakládací fáze "had"', () => {
  it('pořadí 1-2-3-4-4-3-2-1', () => {
    expect(snakeOrder(4)).toEqual([0, 1, 2, 3, 3, 2, 1, 0]);
    expect(snakeOrder(3)).toEqual([0, 1, 2, 2, 1, 0]);
  });

  it('střídá hráče podle hada, každý tah = osada + cesta', () => {
    let s = newGame({ players: [...newGame().players.map((p) => ({ name: p.name, color: p.color })), { name: 'Ola', color: 'white' }] });
    const seen: number[] = [];
    while (s.phase === 'setup') {
      seen.push(s.currentPlayer);
      expect(deviceHolder(s)).toBe(s.currentPlayer);
      expect(s.setup!.step).toBe('settlement');
      expect(reject(s, { type: 'buildRoad', edge: validRoadSpots(s)[0] ?? Object.keys(GEOMETRY.edges)[0] })).toEqual({ code: 'wrongPhase' });
      s = act(s, { type: 'buildSettlement', vertex: validSettlementSpots(s)[0] });
      expect(s.currentPlayer).toBe(seen[seen.length - 1]);
      expect(reject(s, { type: 'buildSettlement', vertex: validSettlementSpots(s)[0] ?? 'x' }).code).toBe('wrongPhase');
      s = act(s, { type: 'buildRoad', edge: validRoadSpots(s)[0] });
    }
    expect(seen).toEqual([0, 1, 2, 3, 3, 2, 1, 0]);
    expect(s.phase).toBe('preRoll');
    expect(s.currentPlayer).toBe(0);
    expect(s.turn).toBe(1);
    for (const p of s.players) {
      expect(p.supply).toEqual({ roads: 13, settlements: 3, cities: 4 });
    }
  });

  it('cesta musí navazovat na právě postavenou osadu', () => {
    let s = newGame();
    const v = validSettlementSpots(s)[0];
    s = act(s, { type: 'buildSettlement', vertex: v });
    const spots = validRoadSpots(s);
    expect(spots.length).toBeGreaterThanOrEqual(2);
    for (const e of spots) expect(GEOMETRY.edges[e].vertices).toContain(v);
    const far = Object.keys(GEOMETRY.edges).find((e) => !GEOMETRY.edges[e].vertices.includes(v))!;
    expect(reject(s, { type: 'buildRoad', edge: far })).toEqual({ code: 'notNextToNewSettlement' });
  });

  it('pravidlo vzdálenosti platí i při zakládání', () => {
    let s = newGame();
    const v = validSettlementSpots(s)[0];
    s = act(s, { type: 'buildSettlement', vertex: v });
    s = act(s, { type: 'buildRoad', edge: validRoadSpots(s)[0] });
    expect(reject(s, { type: 'buildSettlement', vertex: v })).toEqual({ code: 'occupied' });
    const n = GEOMETRY.vertices[v].neighbors[0];
    expect(reject(s, { type: 'buildSettlement', vertex: n })).toEqual({ code: 'tooClose' });
    expect(validSettlementSpots(s)).not.toContain(n);
  });

  it('zakládání je zdarma, suroviny jen za druhou osadu', () => {
    let s = newGame();
    const n = s.players.length;
    for (let i = 0; i < n; i++) {
      s = act(s, { type: 'buildSettlement', vertex: validSettlementSpots(s)[0] });
      s = act(s, { type: 'buildRoad', edge: validRoadSpots(s)[0] });
    }
    for (const p of s.players) expect(Object.values(p.resources).every((x) => x === 0)).toBe(true);

    const pid = s.currentPlayer;
    const v = validSettlementSpots(s)[0];
    const bankBefore = { ...s.bank };
    s = act(s, { type: 'buildSettlement', vertex: v });
    const expected = { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
    for (const hid of GEOMETRY.vertices[v].hexes) {
      const r = TERRAIN_RESOURCE[s.board.tiles.find((t) => t.id === hid)!.terrain];
      if (r) expected[r] += 1;
    }
    expect(s.players[pid].resources).toEqual(expected);
    const totalGiven = Object.values(expected).reduce((a, b) => a + b, 0);
    expect(Object.values(bankBefore).reduce((a, b) => a + b) - Object.values(s.bank).reduce((a, b) => a + b)).toBe(totalGiven);
  });

  it('za druhou osadu u pouště poušť nic nedá', () => {
    let s = newGame();
    const desert = s.board.tiles.find((t) => t.terrain === 'desert')!.id;
    const v = GEOMETRY.hexVertices[desert][0];
    for (let i = 0; i < s.players.length; i++) {
      const spot = validSettlementSpots(s).find((x) => x !== v && !GEOMETRY.vertices[v].neighbors.includes(x))!;
      s = act(s, { type: 'buildSettlement', vertex: spot });
      s = act(s, { type: 'buildRoad', edge: validRoadSpots(s)[0] });
    }
    const pid = s.currentPlayer;
    const before = Object.values(s.players[pid].resources).reduce((a, b) => a + b);
    s = act(s, { type: 'buildSettlement', vertex: v });
    const after = Object.values(s.players[pid].resources).reduce((a, b) => a + b);
    expect(after - before).toBe(GEOMETRY.vertices[v].hexes.length - 1);
  });

  it('buildOption v zakládání nabízí jen aktuální krok', () => {
    let s = newGame();
    expect(buildOption(s, 'settlement').ok).toBe(true);
    expect(buildOption(s, 'road').ok).toBe(false);
    expect(buildOption(s, 'city').ok).toBe(false);
    s = act(s, { type: 'buildSettlement', vertex: validSettlementSpots(s)[0] });
    expect(buildOption(s, 'road').ok).toBe(true);
    expect(buildOption(s, 'settlement').ok).toBe(false);
  });

  it('v zakládání nelze házet ani končit tah', () => {
    const s = newGame();
    expect(reject(s, { type: 'rollDice' })).toEqual({ code: 'wrongPhase' });
    expect(reject(s, { type: 'endTurn' })).toEqual({ code: 'wrongPhase' });
    expect(reject(s, { type: 'buildCity', vertex: validSettlementSpots(s)[0] })).toEqual({ code: 'wrongPhase' });
  });

  it('finishSetup helper dovede hru do prvního tahu', () => {
    const s = finishSetup(newGame());
    expect(Object.keys(s.buildings)).toHaveLength(6);
    expect(Object.keys(s.roads)).toHaveLength(6);
  });
});
