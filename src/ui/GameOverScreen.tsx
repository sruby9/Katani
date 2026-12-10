import { scoreBreakdown } from '../engine/scoring';
import type { GameState } from '../engine/types';
import { t } from '../i18n/cs';
import { PlayerBadge } from './Pieces';

const COLUMNS = ['settlements', 'cities', 'longestRoad', 'largestArmy', 'victoryCards', 'total'] as const;

export function GameOverScreen({ state, onNewGame }: { state: GameState; onNewGame: () => void }) {
  const winner = state.players[state.winner!];
  const rows = state.players
    .map((p) => ({ p, s: scoreBreakdown(state, p.id) }))
    .sort((a, b) => b.s.total - a.s.total);
  return (
    <main className="screen menu">
      <header className="menu-header">
        <PlayerBadge color={winner.color} size={64} />
        <h1>{t.gameOver.title(winner.name)}</h1>
      </header>
      <section className="card">
        <h2>{t.gameOver.breakdown}</h2>
        <div className="table-wrap">
          <table className="score-table">
            <thead>
              <tr>
                <th />
                {COLUMNS.map((c) => (
                  <th key={c} title={t.gameOver[c].full}>
                    {t.gameOver[c].short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, s }) => (
                <tr key={p.id} className={p.id === winner.id ? 'winner' : ''}>
                  <th>
                    <PlayerBadge color={p.color} /> {p.name}
                  </th>
                  {COLUMNS.map((c) => (
                    <td key={c}>{c === 'total' ? <strong>{s.total}</strong> : s[c]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">{t.gameOver.legend}</p>
        <button type="button" className="primary" onClick={onNewGame}>
          {t.gameOver.newGame}
        </button>
      </section>
    </main>
  );
}
