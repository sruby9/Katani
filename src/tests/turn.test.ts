import { describe, expect, it } from 'vitest';
import { GEOMETRY } from '../engine/board';
import { produce } from '../engine/reducer';
import { canRollDice } from '../engine/rules';
import { publicPoints, scoreBreakdown } from '../engine/scoring';
import type { GameState } from '../engine/types';
import { act, edit, finishSetup, hexVertex, mainPhase, newGame, reject, RICH } from './helpers';

const tileWith = (s: GameState, terrain: string) => s.board.tiles.find((t) => t.terrain === terrain)!;

describe('hod kostkami a příjem surovin', () => {
  it('hod dá součet 2–12, přepne do hlavní fáze a je deterministický', () => {
    const s0 = finishSetup(newGame());
    expect(s0.phase).toBe('preRoll');
    const a = act(s0, { type: 'rollDice' });
    const b = act(s0, { type: 'rollDice' });
    expect(a).toEqual(b);
    expect(a.phase).toBe('main');
    const [d1, d2] = a.lastRoll!.dice;
    expect(a.lastRoll!.total).toBe(d1 + d2);
    expect(d1).toBeGreaterThanOrEqual(1);
    expect(d2).toBeLessThanOrEqual(6);
    expect(a.lastRoll!.turn).toBe(1);
    expect(a.rng).not.toBe(s0.rng);
    expect(reject(a, { type: 'rollDice' })).toEqual({ code: 'alreadyRolled' });
    expect(canRollDice(a)).toEqual({ ok: false, reason: { code: 'alreadyRolled' } });
  });

  it('před hodem nelze stavět ani končit tah', () => {
    const s = finishSetup(newGame());
    expect(reject(s, { type: 'endTurn' })).toEqual({ code: 'mustRollFirst' });
    expect(reject(s, { type: 'buildRoad', edge: Object.keys(GEOMETRY.edges)[0] })).toEqual({ code: 'mustRollFirst' });
  });

  it('osada dostane 1, město 2; zloděj hex blokuje', () => {
    const base = mainPhase();
    const tile = tileWith(base, 'fields');
    const [v0, , v2] = GEOMETRY.hexVertices[tile.id];
    const s = edit(base, (st) => {
      st.buildings[v0] = { kind: 'settlement', player: 0 };
      st.buildings[v2] = { kind: 'city', player: 1 };
      st.board.robber = 'nikde';
    });
    const g = structuredClone(s);
    const gains = produce(g, tile.token!);
    expect(gains[0].grain).toBeGreaterThanOrEqual(1);
    expect(gains[1].grain).toBeGreaterThanOrEqual(2);
    // přesné hodnoty: spočítáme všechny pole s tímto číslem
    let exp0 = 0, exp1 = 0;
    for (const t of s.board.tiles.filter((x) => x.token === tile.token && x.terrain === 'fields')) {
      for (const v of GEOMETRY.hexVertices[t.id]) {
        if (v === v0) exp0 += 1;
        if (v === v2) exp1 += 2;
      }
    }
    expect(gains[0].grain).toBe(exp0);
    expect(gains[1].grain).toBe(exp1);
    expect(g.players[1].resources.grain).toBe(exp1);
    expect(g.bank.grain).toBe(19 - exp0 - exp1);
    expect(g.log.some((l) => l.key === 'produce')).toBe(true);

    const blocked = edit(s, (st) => (st.board.robber = tile.id));
    const g2 = structuredClone(blocked);
    const gains2 = produce(g2, tile.token!);
    expect(gains2[0]?.grain ?? 0).toBe(exp0 - 1);
  });

  it('nedostatek v bance: více oprávněných nedostane nic', () => {
    const base = mainPhase();
    const tile = tileWith(base, 'mountains');
    const [v0, , v2] = GEOMETRY.hexVertices[tile.id];
    const s = edit(base, (st) => {
      st.buildings[v0] = { kind: 'city', player: 0 };
      st.buildings[v2] = { kind: 'city', player: 1 };
      st.bank.ore = 3;
      st.board.robber = 'nikde';
      // ostatní hexy se stejným číslem odstraníme z úvahy
      for (const t of st.board.tiles) if (t.id !== tile.id && t.token === tile.token) t.token = 0;
    });
    const g = structuredClone(s);
    expect(produce(g, tile.token!)).toEqual({});
    expect(g.bank.ore).toBe(3);
    expect(g.log.at(-1)).toMatchObject({ key: 'shortage', params: { resource: 'ore' } });
  });

  it('nedostatek v bance: jediný oprávněný dostane zbytek', () => {
    const base = mainPhase();
    const tile = tileWith(base, 'mountains');
    const [v0] = GEOMETRY.hexVertices[tile.id];
    const s = edit(base, (st) => {
      st.buildings[v0] = { kind: 'city', player: 0 };
      st.bank.ore = 1;
      st.board.robber = 'nikde';
      for (const t of st.board.tiles) if (t.id !== tile.id && t.token === tile.token) t.token = 0;
    });
    const g = structuredClone(s);
    expect(produce(g, tile.token!)).toEqual({ 0: { ore: 1 } });
    expect(g.bank.ore).toBe(0);
    expect(g.log.some((l) => l.key === 'shortage')).toBe(true);

    const empty = edit(s, (st) => (st.bank.ore = 0));
    const g2 = structuredClone(empty);
    expect(produce(g2, tile.token!)).toEqual({});
  });

  it('sedmička nic nevynese', () => {
    let s = finishSetup(newGame());
    // najdeme rng, který hodí 7
    for (let i = 0; i < 200; i++) {
      const r = act(s, { type: 'rollDice' });
      if (r.lastRoll!.total === 7) {
        expect(r.lastRoll!.gains).toEqual({});
        expect(r.players.map((p) => p.resources)).toEqual(s.players.map((p) => p.resources));
        return;
      }
      s = edit(s, (st) => (st.rng = (st.rng + 12345) >>> 0));
    }
    throw new Error('sedmička nepadla');
  });
});

describe('tah a výhra', () => {
  it('konec tahu předá tah dalšímu hráči', () => {
    let s = act(finishSetup(newGame()), { type: 'rollDice' });
    s = edit(s, (st) => st.players[0].devCards.push({ card: 'knight', boughtThisTurn: true }));
    s = act(s, { type: 'endTurn' });
    expect(s.currentPlayer).toBe(1);
    expect(s.turn).toBe(2);
    expect(s.phase).toBe('preRoll');
    expect(s.players[0].devCards[0].boughtThisTurn).toBe(false);
    s = act(act(s, { type: 'rollDice' }), { type: 'endTurn' });
    s = act(act(s, { type: 'rollDice' }), { type: 'endTurn' });
    expect(s.currentPlayer).toBe(0);
  });

  it('applyAction nemění vstupní stav', () => {
    const s = finishSetup(newGame());
    const snapshot = structuredClone(s);
    act(s, { type: 'rollDice' });
    expect(s).toEqual(snapshot);
  });

  it('výhra při 10 bodech na vlastním tahu, včetně skrytých bodů', () => {
    const v = hexVertex('0,0', 0);
    const s = edit(mainPhase(RICH), (st) => {
      // 4 města = 8 bodů + osada = 9
      const spots = ['-2,0', '2,0', '0,-2', '0,2'].map((h) => hexVertex(h, 0));
      for (const x of spots) st.buildings[x] = { kind: 'city', player: 0 };
      st.buildings[v] = { kind: 'settlement', player: 0 };
      st.players[0].supply.cities = 1;
      st.players[0].devCards.push({ card: 'victoryPoint', boughtThisTurn: false });
    });
    expect(scoreBreakdown(s, 0)).toMatchObject({ settlements: 1, cities: 8, victoryCards: 1, public: 9, total: 10 });
    expect(publicPoints(s, 0)).toBe(9);
    const won = act(s, { type: 'buildCity', vertex: v });
    expect(won.phase).toBe('gameOver');
    expect(won.winner).toBe(0);
    expect(reject(won, { type: 'endTurn' })).toEqual({ code: 'gameOver' });
    expect(reject(won, { type: 'rollDice' })).toEqual({ code: 'gameOver' });
  });

  it('hráč s 10 body mimo svůj tah nevyhraje, dokud není na tahu', () => {
    let s = edit(mainPhase(RICH), (st) => {
      for (let i = 0; i < 5; i++) st.players[1].devCards.push({ card: 'victoryPoint', boughtThisTurn: false });
      const spots = ['-2,0', '2,0'].map((h) => hexVertex(h, 0));
      for (const x of spots) st.buildings[x] = { kind: 'city', player: 1 };
      st.buildings[hexVertex('0,0', 0)] = { kind: 'settlement', player: 1 };
      st.longestRoad = null;
    });
    expect(scoreBreakdown(s, 1).total).toBe(10);
    // hráč 0 na svém tahu staví – hráč 1 tím nevyhraje
    s = edit(s, (st) => (st.buildings[hexVertex('0,2', 3)] = { kind: 'settlement', player: 0 }));
    s = act(s, { type: 'buildRoad', edge: GEOMETRY.vertices[hexVertex('0,2', 3)].edges[0] });
    expect(s.phase).toBe('main');
    expect(s.winner).toBeNull();
    s = act(s, { type: 'endTurn' });
    expect(s.phase).toBe('gameOver');
    expect(s.winner).toBe(1);
  });

  it('bonusy se počítají do bodů', () => {
    const s = edit(mainPhase(), (st) => {
      st.longestRoad = 0;
      st.largestArmy = 0;
    });
    expect(scoreBreakdown(s, 0)).toMatchObject({ longestRoad: 2, largestArmy: 2, public: 4 });
  });
});
