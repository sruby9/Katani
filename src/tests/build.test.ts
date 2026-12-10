import { describe, expect, it } from 'vitest';
import { GEOMETRY } from '../engine/board';
import { applyAction } from '../engine/reducer';
import {
  buildOption,
  COSTS,
  missingResources,
  roadSpotRule,
  settlementSpotRule,
  validCitySpots,
  validRoadSpots,
  validSettlementSpots,
  validSpots,
} from '../engine/rules';
import { act, edit, hexEdge, hexVertex, mainPhase, reject, RICH } from './helpers';

/** Hráč 0 má osadu na rohu 0 hexu 0,0. */
const withSettlement = (res = RICH) =>
  edit(mainPhase(res), (s) => {
    s.buildings[hexVertex('0,0', 0)] = { kind: 'settlement', player: 0 };
  });

describe('cesty', () => {
  it('musí navazovat na vlastní stavbu nebo cestu', () => {
    let s = withSettlement();
    const v = hexVertex('0,0', 0);
    const spots = validRoadSpots(s);
    expect(spots.sort()).toEqual([...GEOMETRY.vertices[v].edges].sort());

    const far = hexEdge('-1,0', 3);
    expect(reject(s, { type: 'buildRoad', edge: far })).toEqual({ code: 'notConnected' });

    s = act(s, { type: 'buildRoad', edge: spots[0] });
    expect(s.roads[spots[0]]).toBe(0);
    expect(s.players[0].resources.wood).toBe(9);
    expect(s.players[0].resources.brick).toBe(9);
    expect(s.players[0].supply.roads).toBe(14);
    expect(s.bank.wood).toBe(20); // vráceno do banky
    // navazující cesta přes vlastní cestu
    const other = GEOMETRY.edges[spots[0]].vertices.find((x) => x !== v)!;
    const next = GEOMETRY.vertices[other].edges.find((e) => e !== spots[0])!;
    expect(roadSpotRule(s, 0, next).ok).toBe(true);
    expect(reject(s, { type: 'buildRoad', edge: spots[0] })).toEqual({ code: 'occupied' });
  });

  it('cizí osada cestu přeruší', () => {
    const v = hexVertex('0,0', 0);
    const e1 = GEOMETRY.vertices[v].edges[0];
    const mid = GEOMETRY.edges[e1].vertices.find((x) => x !== v)!;
    const e2 = GEOMETRY.vertices[mid].edges.find((e) => e !== e1)!;
    const s = edit(withSettlement(), (st) => {
      st.roads[e1] = 0;
      st.buildings[mid] = { kind: 'settlement', player: 1 };
    });
    expect(roadSpotRule(s, 0, e2)).toEqual({ ok: false, reason: { code: 'notConnected' } });
  });

  it('neznámá hrana a chybějící suroviny', () => {
    const s = withSettlement({ wood: 1, brick: 0, wool: 0, grain: 0, ore: 0 });
    expect(roadSpotRule(s, 0, 'nic')).toEqual({ ok: false, reason: { code: 'unknownTarget' } });
    const e = GEOMETRY.vertices[hexVertex('0,0', 0)].edges[0];
    expect(reject(s, { type: 'buildRoad', edge: e })).toEqual({ code: 'missing', missing: { brick: 1 } });
    expect(buildOption(s, 'road')).toEqual({ ok: false, reason: { code: 'missing', missing: { brick: 1 } } });
  });

  it('limit 15 cest', () => {
    const s = edit(withSettlement(), (st) => (st.players[0].supply.roads = 0));
    const e = GEOMETRY.vertices[hexVertex('0,0', 0)].edges[0];
    expect(reject(s, { type: 'buildRoad', edge: e })).toEqual({ code: 'noSupply', piece: 'road' });
  });
});

describe('osady', () => {
  it('mimo zakládání musí stát u vlastní cesty a dodržet vzdálenost', () => {
    const v = hexVertex('0,0', 0);
    const e1 = GEOMETRY.vertices[v].edges[0];
    const mid = GEOMETRY.edges[e1].vertices.find((x) => x !== v)!;
    const e2 = GEOMETRY.vertices[mid].edges.find((e) => e !== e1)!;
    const end = GEOMETRY.edges[e2].vertices.find((x) => x !== mid)!;

    let s = edit(withSettlement(), (st) => (st.roads[e1] = 0));
    expect(reject(s, { type: 'buildSettlement', vertex: mid })).toEqual({ code: 'tooClose' });
    expect(reject(s, { type: 'buildSettlement', vertex: end })).toEqual({ code: 'notConnected' });
    expect(settlementSpotRule(s, 0, 'nic', true)).toEqual({ ok: false, reason: { code: 'unknownTarget' } });

    s = act(s, { type: 'buildRoad', edge: e2 });
    expect(validSettlementSpots(s)).toEqual([end]);
    s = act(s, { type: 'buildSettlement', vertex: end });
    expect(s.buildings[end]).toEqual({ kind: 'settlement', player: 0 });
    expect(s.players[0].supply.settlements).toBe(4);
    expect(s.players[0].resources).toEqual({ wood: 8, brick: 8, wool: 9, grain: 9, ore: 10 });
  });

  it('cizí cesta nestačí', () => {
    const v = hexVertex('1,0', 3);
    const s = edit(mainPhase(RICH), (st) => {
      for (const e of GEOMETRY.vertices[v].edges) st.roads[e] = 1;
    });
    expect(reject(s, { type: 'buildSettlement', vertex: v })).toEqual({ code: 'notConnected' });
  });

  it('limit 5 osad a chybějící suroviny', () => {
    const s = edit(withSettlement(), (st) => (st.players[0].supply.settlements = 0));
    expect(reject(s, { type: 'buildSettlement', vertex: hexVertex('0,0', 3) })).toEqual({ code: 'noSupply', piece: 'settlement' });
    const poor = withSettlement({ wood: 0, brick: 1, wool: 0, grain: 0, ore: 0 });
    expect(reject(poor, { type: 'buildSettlement', vertex: hexVertex('0,0', 3) })).toEqual({
      code: 'missing',
      missing: { wood: 1, wool: 1, grain: 1 },
    });
  });

  it('bez platného místa je osada nedostupná', () => {
    const s = withSettlement();
    expect(buildOption(s, 'settlement')).toEqual({ ok: false, reason: { code: 'noValidSpot', piece: 'settlement' } });
    expect(buildOption(s, 'road').ok).toBe(true);
  });
});

describe('města', () => {
  it('nahradí vlastní osadu a vrátí ji do zásoby', () => {
    const v = hexVertex('0,0', 0);
    let s = withSettlement();
    s = edit(s, (st) => (st.players[0].supply.settlements = 4));
    expect(validCitySpots(s)).toEqual([v]);
    expect(validSpots(s, 'city')).toEqual([v]);
    s = act(s, { type: 'buildCity', vertex: v });
    expect(s.buildings[v]).toEqual({ kind: 'city', player: 0 });
    expect(s.players[0].supply).toEqual({ roads: 15, settlements: 5, cities: 3 });
    expect(s.players[0].resources.grain).toBe(8);
    expect(s.players[0].resources.ore).toBe(7);
    expect(reject(s, { type: 'buildCity', vertex: v })).toEqual({ code: 'notOwnSettlement' });
  });

  it('nelze na cizí osadu ani prázdný vrchol', () => {
    const s = edit(withSettlement(), (st) => (st.buildings[hexVertex('2,0', 3)] = { kind: 'settlement', player: 1 }));
    expect(reject(s, { type: 'buildCity', vertex: hexVertex('2,0', 3) })).toEqual({ code: 'notOwnSettlement' });
    expect(reject(s, { type: 'buildCity', vertex: hexVertex('-2,0', 0) })).toEqual({ code: 'notOwnSettlement' });
  });

  it('limit 4 měst a cena', () => {
    const s = edit(withSettlement(), (st) => (st.players[0].supply.cities = 0));
    expect(reject(s, { type: 'buildCity', vertex: hexVertex('0,0', 0) })).toEqual({ code: 'noSupply', piece: 'city' });
    const poor = withSettlement({ wood: 0, brick: 0, wool: 0, grain: 2, ore: 1 });
    expect(buildOption(poor, 'city')).toEqual({ ok: false, reason: { code: 'missing', missing: { ore: 2 } } });
  });
});

describe('ceny', () => {
  it('missingResources', () => {
    expect(missingResources(RICH, COSTS.city)).toEqual({});
    expect(missingResources({ wood: 0, brick: 0, wool: 1, grain: 0, ore: 0 }, COSTS.devCard)).toEqual({ grain: 1, ore: 1 });
  });

  it('neplatná akce nic nezmění a vrátí důvod', () => {
    const s = mainPhase();
    const r = applyAction(s, { type: 'buildRoad', edge: hexEdge('0,0', 0) });
    expect(r.ok).toBe(false);
  });
});
