import { useState } from 'react';
import { createGame } from '../engine/reducer';
import type { GameState } from '../engine/types';
import { GameScreen } from './GameScreen';
import { NewGameScreen } from './NewGameScreen';

export function App() {
  const [game, setGame] = useState<GameState | null>(null);
  return game ? (
    <GameScreen key={game.seed + game.players.map((p) => p.name).join()} initial={game} onExit={() => setGame(null)} />
  ) : (
    <NewGameScreen onStart={(cfg) => setGame(createGame(cfg))} />
  );
}
