import { useState } from 'react';
import type { GameConfig } from '../engine/reducer';
import { makeSeed, normalizeSeed } from '../engine/rng';
import type { BoardType, PlayerColor } from '../engine/types';
import { t } from '../i18n/cs';
import { PlayerBadge } from './Pieces';
import { PLAYER_COLORS } from './players';

export function NewGameScreen({ onStart }: { onStart: (c: GameConfig) => void }) {
  const [count, setCount] = useState(4);
  const [names, setNames] = useState(['', '', '', '']);
  const [colors, setColors] = useState<PlayerColor[]>([...PLAYER_COLORS]);
  const [boardType, setBoardType] = useState<BoardType>('random');
  const [seed, setSeed] = useState('');

  /** Výběr barvy: pokud ji má někdo jiný, prohodí se. */
  const pickColor = (i: number, c: PlayerColor) => {
    setColors((prev) => {
      const next = [...prev];
      const j = next.indexOf(c);
      next[j] = next[i];
      next[i] = c;
      return next;
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart({
      seed: normalizeSeed(seed) || makeSeed(),
      boardType,
      players: Array.from({ length: count }, (_, i) => ({
        name: names[i].trim() || t.newGame.defaultName(i),
        color: colors[i],
      })),
    });
  };

  return (
    <main className="screen menu">
      <header className="menu-header">
        <h1>{t.appName}</h1>
        <p>{t.tagline}</p>
      </header>
      <form className="card" onSubmit={submit}>
        <h2>{t.newGame.title}</h2>

        <fieldset className="segmented">
          <legend>{t.newGame.playerCount}</legend>
          {[3, 4].map((n) => (
            <label key={n} className={count === n ? 'active' : ''}>
              <input type="radio" name="count" checked={count === n} onChange={() => setCount(n)} />
              {n}
            </label>
          ))}
        </fieldset>

        <fieldset className="players-fieldset">
          <legend>{t.newGame.players}</legend>
          {Array.from({ length: count }, (_, i) => {
            const label = names[i].trim() || t.newGame.defaultName(i);
            return (
              <div key={i} className="player-row">
                <input
                  aria-label={t.newGame.playerName(i)}
                  placeholder={t.newGame.defaultName(i)}
                  value={names[i]}
                  maxLength={16}
                  onChange={(e) => setNames((prev) => prev.map((n, j) => (j === i ? e.target.value : n)))}
                />
                <div className="color-pick" role="radiogroup" aria-label={t.newGame.colorOf(label)}>
                  {PLAYER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={colors[i] === c}
                      aria-label={t.color[c]}
                      title={t.color[c]}
                      className={colors[i] === c ? 'active' : ''}
                      onClick={() => pickColor(i, c)}
                    >
                      <PlayerBadge color={c} size={26} />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <small className="muted">{t.newGame.orderNote}</small>
        </fieldset>

        <fieldset className="segmented">
          <legend>{t.newGame.boardType}</legend>
          {(['random', 'beginner'] as const).map((bt) => (
            <label key={bt} className={boardType === bt ? 'active' : ''}>
              <input type="radio" name="boardType" checked={boardType === bt} onChange={() => setBoardType(bt)} />
              {bt === 'random' ? t.newGame.boardRandom : t.newGame.boardBeginner}
            </label>
          ))}
        </fieldset>

        <label className="field">
          <span>{t.newGame.seed}</span>
          <input
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder={t.newGame.seedPlaceholder}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={24}
          />
          <small>{t.newGame.seedHint}</small>
        </label>

        <button type="submit" className="primary">
          {t.newGame.start}
        </button>
      </form>
    </main>
  );
}
