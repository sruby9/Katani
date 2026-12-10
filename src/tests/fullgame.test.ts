import { describe, expect, it } from 'vitest';
import { applyAction, createGame } from '../engine/reducer';
import { buildOption, validSpots } from '../engine/rules';
import { scoreBreakdown } from '../engine/scoring';
import type { Action, GameState } from '../engine/types';
import { RESOURCES } from '../engine/types';

/** Jednoduchý bot: staví, co může, vždy na první platné místo. */
function playGreedy(seed: string, maxTurns = 300): GameState {
  let s = createGame({
    seed,
    boardType: 'random',
    players: [
      { name: 'A', color: 'red' },
      { name: 'B', color: 'blue' },
      { name: 'C', color: 'orange' },
    ],
  });
  const act = (a: Action) => {
    const r = applyAction(s, a);
    if (!r.ok) throw new Error(JSON.stringify(r.reason));
    s = r.state;
  };
  while (s.phase === 'setup') {
    act({ type: 'buildSettlement', vertex: validSpots(s, 'settlement')[0] });
    act({ type: 'buildRoad', edge: validSpots(s, 'road')[0] });
  }
  for (let t = 0; t < maxTurns && s.phase !== 'gameOver'; t++) {
    act({ type: 'rollDice' });
    for (const k of ['city', 'settlement', 'road'] as const) {
      while (s.phase === 'main' && buildOption(s, k).ok) {
        const spot = validSpots(s, k)[0];
        act(k === 'road' ? { type: 'buildRoad', edge: spot } : k === 'city' ? { type: 'buildCity', vertex: spot } : { type: 'buildSettlement', vertex: spot });
      }
    }
    if (s.phase === 'main') act({ type: 'endTurn' });
  }
  return s;
}

describe('celá hra', () => {
  it('dohraje se do výhry a zachová invarianty', () => {
    const s = playGreedy('S181');
    expect(s.phase).toBe('gameOver');
    expect(s.winner).not.toBeNull();
    expect(scoreBreakdown(s, s.winner!).total).toBeGreaterThanOrEqual(10);
    // suroviny se neztrácejí ani nevznikají: hráči + banka = 19 od každé
    for (const r of RESOURCES) {
      expect(s.bank[r] + s.players.reduce((sum, p) => sum + p.resources[r], 0)).toBe(19);
    }
    // stavby odpovídají zásobě
    for (const p of s.players) {
      const mine = Object.values(s.buildings).filter((b) => b.player === p.id);
      expect(mine.filter((b) => b.kind === 'settlement').length + p.supply.settlements).toBe(5);
      expect(mine.filter((b) => b.kind === 'city').length + p.supply.cities).toBe(4);
      expect(Object.values(s.roads).filter((x) => x === p.id).length + p.supply.roads).toBe(15);
    }
    // stejný seed a stejné akce = stejná hra
    expect(playGreedy('S181')).toEqual(s);
  });
});
