/** Vítězné body. Nejdelší cesta a největší vojsko se počítají v milníku 5. */
import type { GameState } from './types';

export const WINNING_POINTS = 10;
export const BONUS_POINTS = 2;

export interface ScoreBreakdown {
  settlements: number;
  cities: number;
  longestRoad: number;
  largestArmy: number;
  /** Skryté body z akčních karet. */
  victoryCards: number;
  /** Body viditelné ostatním. */
  public: number;
  total: number;
}

export function scoreBreakdown(state: GameState, player: number): ScoreBreakdown {
  let settlements = 0;
  let cities = 0;
  for (const b of Object.values(state.buildings)) {
    if (b.player !== player) continue;
    if (b.kind === 'settlement') settlements += 1;
    else cities += 2;
  }
  const longestRoad = state.longestRoad === player ? BONUS_POINTS : 0;
  const largestArmy = state.largestArmy === player ? BONUS_POINTS : 0;
  const victoryCards = state.players[player].devCards.filter((c) => c.card === 'victoryPoint').length;
  const pub = settlements + cities + longestRoad + largestArmy;
  return { settlements, cities, longestRoad, largestArmy, victoryCards, public: pub, total: pub + victoryCards };
}

export const totalPoints = (state: GameState, player: number) => scoreBreakdown(state, player).total;
export const publicPoints = (state: GameState, player: number) => scoreBreakdown(state, player).public;
