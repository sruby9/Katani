import { describe, expect, it } from 'vitest';
import { BANK_PER_RESOURCE, createGame, SCHEMA_VERSION } from '../engine/reducer';
import type { GameConfig } from '../engine/reducer';

const config: GameConfig = {
  seed: 'test1',
  boardType: 'random',
  players: [
    { name: 'Jan', color: 'red' },
    { name: 'Eva', color: 'blue' },
    { name: '  ', color: 'orange' },
  ],
};

describe('createGame', () => {
  it('vytvoří výchozí stav', () => {
    const g = createGame(config);
    expect(g.schemaVersion).toBe(SCHEMA_VERSION);
    expect(g.seed).toBe('TEST1');
    expect(g.phase).toBe('setup');
    expect(g.players).toHaveLength(3);
    expect(g.players.map((p) => p.id)).toEqual([0, 1, 2]);
    expect(g.players.some((p) => p.name.startsWith('Hráč'))).toBe(true);
    expect(g.devDeck).toHaveLength(25);
    expect(Object.values(g.bank)).toEqual(Array(5).fill(BANK_PER_RESOURCE));
    for (const p of g.players) expect(p.supply).toEqual({ roads: 15, settlements: 5, cities: 4 });
  });

  it('je deterministická a serializovatelná', () => {
    const a = createGame(config);
    expect(createGame(config)).toEqual(a);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
  });

  it('odmítne špatný počet hráčů', () => {
    expect(() => createGame({ ...config, players: config.players.slice(0, 2) })).toThrow();
  });
});
