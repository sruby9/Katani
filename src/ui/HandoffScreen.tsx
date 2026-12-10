import type { Player } from '../engine/types';
import { t } from '../i18n/cs';
import { PlayerBadge } from './Pieces';
import { PLAYER_STYLE } from './players';

export function HandoffScreen({ player, onReveal }: { player: Player; onReveal: () => void }) {
  const st = PLAYER_STYLE[player.color];
  return (
    <main className="screen handoff" style={{ background: st.fill, color: st.ink }}>
      <div className="handoff-box">
        <PlayerBadge color={player.color} size={72} />
        <h1>{t.handoff.title(player.name)}</h1>
        <p>{t.handoff.hint}</p>
        <button type="button" className="handoff-btn" onClick={onReveal} autoFocus>
          {t.handoff.reveal(player.name)}
        </button>
      </div>
    </main>
  );
}
