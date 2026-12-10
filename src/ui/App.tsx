import { useMemo, useState } from 'react';
import { generateBoard } from '../engine/board';
import { makeSeed, normalizeSeed, seedToState } from '../engine/rng';
import type { BoardType } from '../engine/types';
import { t } from '../i18n/cs';
import { BoardView } from './BoardView';

interface BoardChoice {
  type: BoardType;
  seed: string;
}

export function App() {
  const [choice, setChoice] = useState<BoardChoice | null>(null);
  return choice ? (
    <BoardScreen choice={choice} onChange={setChoice} onBack={() => setChoice(null)} />
  ) : (
    <NewBoardScreen onSubmit={setChoice} />
  );
}

function NewBoardScreen({ onSubmit }: { onSubmit: (c: BoardChoice) => void }) {
  const [type, setType] = useState<BoardType>('random');
  const [seed, setSeed] = useState('');
  return (
    <main className="screen menu">
      <header className="menu-header">
        <h1>{t.appName}</h1>
        <p>{t.tagline}</p>
      </header>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ type, seed: normalizeSeed(seed) || makeSeed() });
        }}
      >
        <h2>{t.newGame.title}</h2>
        <fieldset className="segmented">
          <legend>{t.newGame.boardType}</legend>
          {(['random', 'beginner'] as const).map((bt) => (
            <label key={bt} className={type === bt ? 'active' : ''}>
              <input type="radio" name="boardType" value={bt} checked={type === bt} onChange={() => setType(bt)} />
              {bt === 'random' ? t.newGame.boardRandom : t.newGame.boardBeginner}
            </label>
          ))}
        </fieldset>
        {type === 'random' && (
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
        )}
        <button type="submit" className="primary">
          {t.newGame.show}
        </button>
      </form>
    </main>
  );
}

function BoardScreen({
  choice,
  onChange,
  onBack,
}: {
  choice: BoardChoice;
  onChange: (c: BoardChoice) => void;
  onBack: () => void;
}) {
  const board = useMemo(() => generateBoard(choice.type, seedToState(choice.seed))[0], [choice]);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(choice.seed);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* schránka nemusí být dostupná (např. bez HTTPS) – seed je vidět i tak */
    }
  };

  return (
    <main className="screen game">
      <header className="topbar">
        <button type="button" className="ghost" onClick={onBack}>
          ← {t.board.back}
        </button>
        <div className="seed">
          {choice.type === 'random' ? (
            <>
              <span className="muted">{t.board.seedLabel}</span> <strong>{choice.seed}</strong>
            </>
          ) : (
            <strong>{t.board.beginnerBoard}</strong>
          )}
        </div>
      </header>
      <BoardView board={board} key={`${choice.type}-${choice.seed}`} />
      <footer className="bottom-panel">
        <p className="muted small">{t.board.milestoneNote}</p>
        <div className="actions">
          {choice.type === 'random' && (
            <button type="button" onClick={copy}>
              {copied ? t.board.copied : t.board.copySeed}
            </button>
          )}
          <button type="button" className="primary" onClick={() => onChange({ type: 'random', seed: makeSeed() })}>
            {t.board.newRandom}
          </button>
        </div>
      </footer>
    </main>
  );
}
