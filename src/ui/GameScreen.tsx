import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyAction } from '../engine/reducer';
import { buildOption, canEndTurn, canRollDice, COSTS, deviceHolder, validSpots } from '../engine/rules';
import { publicPoints } from '../engine/scoring';
import type { Action, BuildKind, GameState, Reason, RuleResult } from '../engine/types';
import { RESOURCES } from '../engine/types';
import { formatResources, t } from '../i18n/cs';
import { BoardOverlay } from './BoardOverlay';
import { BoardView } from './BoardView';
import { RollingDice } from './Dice';
import { GameOverScreen } from './GameOverScreen';
import { HandoffScreen } from './HandoffScreen';
import { ResourceBadge } from './Icons';
import { PlayerBadge } from './Pieces';
import { TERRAIN_COLORS } from './theme';

const ROLL_ANIM_MS = 700;
const HIGHLIGHT_MS = 2500;

const RESOURCE_COLOR = {
  wood: TERRAIN_COLORS.forest.fill,
  brick: TERRAIN_COLORS.hills.fill,
  wool: TERRAIN_COLORS.pasture.stroke,
  grain: TERRAIN_COLORS.fields.stroke,
  ore: TERRAIN_COLORS.mountains.stroke,
};

interface Props {
  initial: GameState;
  onExit: () => void;
}

export function GameScreen({ initial, onExit }: Props) {
  const [state, setState] = useState(initial);
  const [revealedFor, setRevealedFor] = useState<number | null>(null);
  const [mode, setMode] = useState<BuildKind | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [buildOpen, setBuildOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showMessage = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);
  const showReason = useCallback((reason: Reason) => showMessage(t.reason(reason)), [showMessage]);

  const dispatch = (action: Action): boolean => {
    const r = applyAction(state, action);
    if (!r.ok) {
      showReason(r.reason);
      return false;
    }
    setState(r.state);
    return true;
  };

  const holder = deviceHolder(state);
  const me = state.players[state.currentPlayer];
  const inSetup = state.phase === 'setup';
  const activeMode: BuildKind | null = inSetup ? state.setup!.step : mode;
  const spots = useMemo(() => (activeMode ? validSpots(state, activeMode) : []), [state, activeMode]);

  // Při změně hráče u zařízení zruš rozdělanou akci.
  useEffect(() => {
    setMode(null);
    setSelected(null);
    setBuildOpen(false);
  }, [holder, state.turn]);

  // Animace kostek a zvýraznění vynášejících hexů.
  const rollTotal = state.lastRoll?.total ?? null;
  useEffect(() => {
    if (!rolling) return;
    const a = setTimeout(() => {
      setRolling(false);
      setHighlight(rollTotal);
    }, ROLL_ANIM_MS);
    return () => clearTimeout(a);
  }, [rolling, rollTotal]);
  useEffect(() => {
    if (highlight === null) return;
    const b = setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
    return () => clearTimeout(b);
  }, [highlight]);

  if (state.phase === 'gameOver') {
    return <GameOverScreen state={state} onNewGame={onExit} />;
  }
  if (revealedFor !== holder) {
    return <HandoffScreen player={state.players[holder]} onReveal={() => setRevealedFor(holder)} />;
  }

  const confirmBuild = (spot: string) => {
    const kind = activeMode!;
    const action: Action =
      kind === 'road'
        ? { type: 'buildRoad', edge: spot }
        : kind === 'settlement'
          ? { type: 'buildSettlement', vertex: spot }
          : { type: 'buildCity', vertex: spot };
    if (dispatch(action)) {
      setSelected(null);
      if (!inSetup) setMode(null);
    }
  };

  const onSpot = (id: string) => {
    if (selected === id) confirmBuild(id);
    else setSelected(id);
  };

  const roll = () => {
    if (dispatch({ type: 'rollDice' })) {
      setHighlight(null);
      setRolling(true);
    }
  };

  const chooseBuild = (kind: BuildKind) => {
    const opt = buildOption(state, kind);
    if (!opt.ok) return showReason(opt.reason);
    setMode(kind);
    setSelected(null);
    setBuildOpen(false);
  };

  const rolledThisTurn = state.lastRoll && state.lastRoll.turn === state.turn && !inSetup;
  const handTotal = (pid: number) => RESOURCES.reduce((s, r) => s + state.players[pid].resources[r], 0);

  let prompt: string;
  if (inSetup) {
    prompt = state.setup!.step === 'settlement' ? t.game.setupSettlement : t.game.setupRoad;
  } else if (activeMode) {
    prompt = selected ? t.game.confirmSpot : t.game.chooseSpot(activeMode);
  } else {
    prompt = state.phase === 'preRoll' ? t.game.preRoll : t.game.main;
  }

  return (
    <main className="screen game">
      <header className="topbar">
        <button
          type="button"
          className="ghost"
          onClick={() => {
            if (confirm(t.game.leaveConfirm)) onExit();
          }}
        >
          ☰ <span className="sr-only">{t.game.menu}</span>
        </button>
        <ul className="player-bar">
          {state.players.map((p) => (
            <li key={p.id} className={p.id === state.currentPlayer ? 'current' : ''}>
              <PlayerBadge color={p.color} />
              <span className="pname">{p.name}</span>
              <span className="stat" title={t.game.points}>
                ★{publicPoints(state, p.id)}
              </span>
              <span className="stat" title={t.game.cardsInHand}>
                🂠{handTotal(p.id)}
              </span>
            </li>
          ))}
        </ul>
      </header>

      <BoardView board={state.board}>
        <BoardOverlay
          state={state}
          mode={activeMode}
          spots={spots}
          selected={selected}
          onSpot={onSpot}
          highlightToken={highlight}
        />
      </BoardView>

      <section className="bottom-panel" aria-live="polite">
        <div className="status">
          <PlayerBadge color={me.color} size={22} />
          <div>
            <strong>{me.name}</strong>
            <div className="small muted">
              {prompt}
              {inSetup && state.setup!.index >= state.players.length && state.setup!.step === 'settlement' && (
                <> · {t.game.setupSecondHint}</>
              )}
            </div>
          </div>
        </div>

        {rolledThisTurn && state.lastRoll && (
          <div className="roll-result">
            <RollingDice dice={state.lastRoll.dice} rolling={rolling} />
            {!rolling && (
              <div className="small">
                <strong>{t.game.rolled(state.lastRoll.total)}</strong>
                <div className="muted">
                  {state.lastRoll.total === 7
                    ? t.game.sevenNote
                    : Object.keys(state.lastRoll.gains).length === 0
                      ? t.game.nobodyGains
                      : Object.entries(state.lastRoll.gains)
                          .map(([pid, g]) => `${state.players[+pid].name} ${formatResources(g, '+')}`)
                          .join(' · ')}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="hand" aria-label={t.game.hand}>
          {RESOURCES.map((r) => (
            <div key={r} className={`res ${me.resources[r] === 0 ? 'zero' : ''}`} title={t.resourceTitle[r]}>
              <span className="res-icon" style={{ color: RESOURCE_COLOR[r] }}>
                <ResourceBadge resource={r} size={26} />
              </span>
              <span className="res-count">{me.resources[r]}</span>
              <span className="res-name">{t.resourceTitle[r]}</span>
            </div>
          ))}
        </div>

        {buildOpen && !activeMode && (
          <div className="build-sheet">
            {(['road', 'settlement', 'city'] as const).map((kind) => {
              const opt = buildOption(state, kind);
              const supplyKey = { road: 'roads', settlement: 'settlements', city: 'cities' } as const;
              return (
                <ActionButton key={kind} result={opt} onReason={showReason} onClick={() => chooseBuild(kind)}>
                  <span className="build-name">{t.piece[kind].name}</span>
                  <span className="cost">
                    {RESOURCES.filter((r) => COSTS[kind][r]).map((r) => (
                      <span key={r} className="cost-item" style={{ color: RESOURCE_COLOR[r] }} title={t.resourceTitle[r]}>
                        {COSTS[kind][r]! > 1 && <b>{COSTS[kind][r]}×</b>}
                        <ResourceBadge resource={r} size={18} />
                      </span>
                    ))}
                  </span>
                  <span className="small muted">{t.game.supplyLeft(me.supply[supplyKey[kind]])}</span>
                </ActionButton>
              );
            })}
          </div>
        )}

        <div className="actions">
          {activeMode ? (
            <>
              {!inSetup && (
                <button type="button" onClick={() => { setMode(null); setSelected(null); }}>
                  {t.game.cancel}
                </button>
              )}
              <ActionButton
                className="primary"
                result={selected ? { ok: true } : { ok: false, reason: { code: 'wrongPhase' } }}
                onReason={() => showMessage(t.game.chooseSpot(activeMode))}
                onClick={() => confirmBuild(selected!)}
              >
                {t.game.confirm}
              </ActionButton>
            </>
          ) : (
            <>
              {state.phase === 'preRoll' ? (
                <ActionButton className="primary" result={canRollDice(state)} onReason={showReason} onClick={roll}>
                  🎲 {t.game.roll}
                </ActionButton>
              ) : (
                <ActionButton
                  result={state.phase === 'main' ? { ok: true } : { ok: false, reason: { code: 'mustRollFirst' } }}
                  onReason={showReason}
                  onClick={() => setBuildOpen((o) => !o)}
                  className={buildOpen ? 'active' : ''}
                >
                  🔨 {t.game.build}
                </ActionButton>
              )}
              <ActionButton result={canEndTurn(state)} onReason={showReason} onClick={() => dispatch({ type: 'endTurn' })}>
                {t.game.endTurn} →
              </ActionButton>
            </>
          )}
        </div>

        <details className="log">
          <summary>
            {t.game.log} <span className="muted small">· {t.game.seed} {state.seed}</span>
          </summary>
          <ol reversed>
            {state.log
              .slice()
              .reverse()
              .slice(0, 80)
              .map((e, i) => (
                <li key={state.log.length - i}>{t.logEntry(e, (id) => state.players[id].name)}</li>
              ))}
          </ol>
        </details>
      </section>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

/**
 * Tlačítko, které při nedostupnosti zůstává klikatelné, ale zašedlé:
 * po klepnutí řekne důvod („Chybí 1× hlína“).
 */
function ActionButton({
  result,
  onClick,
  onReason,
  className = '',
  children,
}: {
  result: RuleResult;
  onClick: () => void;
  onReason: (r: Reason) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const disabled = !result.ok;
  return (
    <button
      type="button"
      className={`${className} ${disabled ? 'is-disabled' : ''}`}
      aria-disabled={disabled}
      title={!result.ok ? t.reason(result.reason) : undefined}
      onClick={() => (result.ok ? onClick() : onReason(result.reason))}
    >
      {children}
    </button>
  );
}
