/**
 * Seedovaný generátor náhody (mulberry32).
 * Stav je jedno 32bitové číslo, takže se dá uložit do GameState jako JSON.
 * Všechny funkce jsou čisté: vrací hodnotu a nový stav, vstup nemění.
 */

export type RngState = number;

/** Normalizuje seed zadaný uživatelem (mezery, velikost písmen). */
export function normalizeSeed(seed: string): string {
  return seed.trim().toUpperCase();
}

/** Převede textový seed na počáteční stav RNG (FNV-1a hash). */
export function seedToState(seed: string): RngState {
  const s = normalizeSeed(seed);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Vrátí číslo v intervalu [0, 1) a nový stav. */
export function nextFloat(state: RngState): [number, RngState] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** Celé číslo v intervalu [0, maxExclusive). */
export function nextInt(state: RngState, maxExclusive: number): [number, RngState] {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error(`nextInt: neplatná horní mez ${maxExclusive}`);
  }
  const [f, s] = nextFloat(state);
  return [Math.floor(f * maxExclusive), s];
}

/** Hod jednou kostkou 1–6. */
export function rollDie(state: RngState): [number, RngState] {
  const [n, s] = nextInt(state, 6);
  return [n + 1, s];
}

/** Fisher–Yates zamíchání; vrací novou kopii pole. */
export function shuffle<T>(items: readonly T[], state: RngState): [T[], RngState] {
  const out = items.slice();
  let s = state;
  for (let i = out.length - 1; i > 0; i--) {
    let j: number;
    [j, s] = nextInt(s, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return [out, s];
}

const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Vytvoří nový čitelný seed pro sdílení (bez snadno zaměnitelných znaků).
 * Zdroj náhody se předává zvenku, aby jádro zůstalo deterministické.
 */
export function makeSeed(random: () => number = Math.random, length = 6): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SEED_ALPHABET[Math.floor(random() * SEED_ALPHABET.length)];
  }
  return out;
}
