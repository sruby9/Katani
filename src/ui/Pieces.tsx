/** Figurky hráčů v SVG: cesta, osada, město, symbol barvy, zloděj. */
import type { PlayerColor } from '../engine/types';
import { PLAYER_STYLE, type Symbol } from './players';

export function SymbolMark({ symbol, color, size = 5 }: { symbol: Symbol; color: string; size?: number }) {
  const s = size;
  switch (symbol) {
    case 'circle':
      return <circle r={s} fill={color} />;
    case 'square':
      return <rect x={-s} y={-s} width={2 * s} height={2 * s} fill={color} />;
    case 'triangle':
      return <path d={`M0 ${-s * 1.2} L${s * 1.15} ${s * 0.85} L${-s * 1.15} ${s * 0.85} Z`} fill={color} />;
    case 'diamond':
      return <path d={`M0 ${-s * 1.3} L${s * 1.1} 0 L0 ${s * 1.3} L${-s * 1.1} 0 Z`} fill={color} />;
  }
}

export function Settlement({ color, opacity = 1 }: { color: PlayerColor; opacity?: number }) {
  const st = PLAYER_STYLE[color];
  return (
    <g opacity={opacity}>
      <path d="M-12 9 L-12 -3 L0 -14 L12 -3 L12 9 Z" fill={st.fill} stroke={st.stroke} strokeWidth={2.5} strokeLinejoin="round" />
      <g transform="translate(0 1)">
        <SymbolMark symbol={st.symbol} color={st.ink} size={4} />
      </g>
    </g>
  );
}

export function City({ color, opacity = 1 }: { color: PlayerColor; opacity?: number }) {
  const st = PLAYER_STYLE[color];
  return (
    <g opacity={opacity}>
      <path
        d="M-18 11 L-18 -5 L-9 -14 L0 -5 L0 -2 L18 -2 L18 11 Z"
        fill={st.fill}
        stroke={st.stroke}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <g transform="translate(-9 1)">
        <SymbolMark symbol={st.symbol} color={st.ink} size={4} />
      </g>
      <g transform="translate(9 5)">
        <SymbolMark symbol={st.symbol} color={st.ink} size={3.2} />
      </g>
    </g>
  );
}

/** Cesta mezi dvěma body, zkrácená, aby nepřekrývala stavby. */
export function Road({
  x1, y1, x2, y2, color, opacity = 1,
}: { x1: number; y1: number; x2: number; y2: number; color: PlayerColor; opacity?: number }) {
  const st = PLAYER_STYLE[color];
  const k = 0.2;
  const ax = x1 + (x2 - x1) * k, ay = y1 + (y2 - y1) * k;
  const bx = x2 - (x2 - x1) * k, by = y2 - (y2 - y1) * k;
  return (
    <g opacity={opacity} strokeLinecap="round">
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke={st.stroke} strokeWidth={11} />
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke={st.fill} strokeWidth={6.5} />
    </g>
  );
}

export function Robber() {
  return (
    <g>
      <ellipse cx={0} cy={14} rx={11} ry={4} fill="#0004" />
      <path d="M-9 14 C-9 4 -6 -2 -4 -4 A7 7 0 1 1 4 -4 C6 -2 9 4 9 14 Z" fill="#2b2b33" stroke="#0d0d12" strokeWidth={1.5} />
    </g>
  );
}

/** Malý barevný odznak hráče pro HTML. */
export function PlayerBadge({ color, size = 18 }: { color: PlayerColor; size?: number }) {
  const st = PLAYER_STYLE[color];
  return (
    <svg width={size} height={size} viewBox="-10 -10 20 20" aria-hidden className="player-badge">
      <circle r={9} fill={st.fill} stroke={st.stroke} strokeWidth={1.5} />
      <SymbolMark symbol={st.symbol} color={st.ink} size={3.6} />
    </svg>
  );
}
