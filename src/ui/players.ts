import type { PlayerColor } from '../engine/types';

/**
 * Barvy hráčů jsou zvolené tak, aby se lišily i jasem (pro barvoslepé),
 * a každá má navíc vlastní symbol na stavbách.
 */
export const PLAYER_STYLE: Record<PlayerColor, { fill: string; stroke: string; ink: string; symbol: Symbol }> = {
  red: { fill: '#b8232f', stroke: '#5c0f15', ink: '#ffffff', symbol: 'circle' },
  blue: { fill: '#2563c9', stroke: '#0f2f66', ink: '#ffffff', symbol: 'square' },
  orange: { fill: '#f5a524', stroke: '#7a4a00', ink: '#2b1a00', symbol: 'triangle' },
  white: { fill: '#f4f1ea', stroke: '#3b3b3b', ink: '#222222', symbol: 'diamond' },
};

export type Symbol = 'circle' | 'square' | 'triangle' | 'diamond';

export const PLAYER_COLORS: PlayerColor[] = ['red', 'blue', 'orange', 'white'];
