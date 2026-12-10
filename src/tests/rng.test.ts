import { describe, expect, it } from 'vitest';
import { makeSeed, nextFloat, nextInt, normalizeSeed, rollDie, seedToState, shuffle } from '../engine/rng';

describe('rng', () => {
  it('stejný seed dává stejnou posloupnost', () => {
    const run = (seed: string) => {
      let s = seedToState(seed);
      const out: number[] = [];
      for (let i = 0; i < 20; i++) {
        let v: number;
        [v, s] = nextFloat(s);
        out.push(v);
      }
      return out;
    };
    expect(run('ABC123')).toEqual(run('ABC123'));
    expect(run('ABC123')).not.toEqual(run('ABC124'));
  });

  it('seed ignoruje mezery a velikost písmen', () => {
    expect(normalizeSeed('  abc ')).toBe('ABC');
    expect(seedToState(' abc')).toBe(seedToState('ABC'));
  });

  it('hodnoty jsou v rozsahu a stav je uint32', () => {
    let s = seedToState('X');
    for (let i = 0; i < 1000; i++) {
      let f: number;
      [f, s] = nextFloat(s);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
      expect(Number.isInteger(s) && s >= 0 && s < 2 ** 32).toBe(true);
    }
  });

  it('kostka dává všechna čísla 1–6 přibližně rovnoměrně', () => {
    let s = seedToState('DICE');
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 6000; i++) {
      let d: number;
      [d, s] = rollDie(s);
      counts[d]++;
    }
    expect(counts[0]).toBe(0);
    for (let d = 1; d <= 6; d++) expect(counts[d]).toBeGreaterThan(850);
  });

  it('nextInt odmítne neplatnou mez', () => {
    expect(() => nextInt(1, 0)).toThrow();
    expect(() => nextInt(1, 2.5)).toThrow();
  });

  it('shuffle nemění vstup a zachová prvky', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const [out] = shuffle(input, seedToState('S'));
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort()).toEqual(input);
  });

  it('makeSeed vytvoří čitelný seed', () => {
    const seed = makeSeed(() => 0.5, 8);
    expect(seed).toHaveLength(8);
    expect(makeSeed()).toMatch(/^[A-Z2-9]{6}$/);
    expect(makeSeed()).not.toMatch(/[O0I1]/);
  });
});
