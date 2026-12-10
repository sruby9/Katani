/** Vrstva nad plánem: stavby, cesty, zloděj, zvýraznění platných míst a vynášejících hexů. */
import { GEOMETRY, hexCenter, parseHexId } from '../engine/board';
import type { BuildKind, GameState } from '../engine/types';
import { HEX } from './BoardSvg';
import { City, Road, Robber, Settlement } from './Pieces';

interface Props {
  state: GameState;
  mode: BuildKind | null;
  spots: string[];
  selected: string | null;
  onSpot: (id: string) => void;
  highlightToken: number | null;
}

const vxy = (id: string) => {
  const v = GEOMETRY.vertices[id];
  return { x: v.x * HEX, y: v.y * HEX };
};

const hexCorners = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (30 + 60 * k);
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(' ');

export function BoardOverlay({ state, mode, spots, selected, onSpot, highlightToken }: Props) {
  const color = (pid: number) => state.players[pid].color;
  const me = state.players[state.currentPlayer];
  const robberTile = state.board.tiles.find((t) => t.id === state.board.robber);

  return (
    <g>
      {/* hexy, které právě vynášejí */}
      {highlightToken !== null &&
        state.board.tiles
          .filter((t) => t.token === highlightToken && t.id !== state.board.robber)
          .map((t) => {
            const c = hexCenter(t);
            return (
              <polygon
                key={`hl-${t.id}`}
                className="hex-glow"
                points={hexCorners(c.x * HEX, c.y * HEX, HEX - 4)}
                fill="none"
                stroke="#fff6a8"
                strokeWidth={7}
              />
            );
          })}

      {robberTile && (() => {
        const c = hexCenter(parseHexId(robberTile.id));
        const dx = robberTile.token === null ? 0 : -HEX * 0.58;
        return (
          <g transform={`translate(${c.x * HEX + dx} ${c.y * HEX + HEX * 0.05})`} pointerEvents="none">
            <Robber />
          </g>
        );
      })()}

      {Object.entries(state.roads).map(([eid, pid]) => {
        const [a, b] = GEOMETRY.edges[eid].vertices.map(vxy);
        return <Road key={eid} x1={a.x} y1={a.y} x2={b.x} y2={b.y} color={color(pid)} />;
      })}

      {/* náhled vybrané cesty */}
      {mode === 'road' && selected && (() => {
        const [a, b] = GEOMETRY.edges[selected].vertices.map(vxy);
        return <Road x1={a.x} y1={a.y} x2={b.x} y2={b.y} color={me.color} opacity={0.75} />;
      })()}

      {Object.entries(state.buildings).map(([vid, b]) => {
        const { x, y } = vxy(vid);
        const isPreviewCity = mode === 'city' && selected === vid;
        return (
          <g key={vid} transform={`translate(${x} ${y})`} pointerEvents="none">
            {b.kind === 'city' || isPreviewCity ? (
              <City color={color(b.player)} opacity={isPreviewCity ? 0.8 : 1} />
            ) : (
              <Settlement color={color(b.player)} />
            )}
          </g>
        );
      })}

      {mode === 'settlement' && selected && (() => {
        const { x, y } = vxy(selected);
        return (
          <g transform={`translate(${x} ${y})`} pointerEvents="none">
            <Settlement color={me.color} opacity={0.8} />
          </g>
        );
      })()}

      {/* klikací místa */}
      {mode === 'road' &&
        spots.map((eid) => {
          const [a, b] = GEOMETRY.edges[eid].vertices.map(vxy);
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          const isSel = selected === eid;
          return (
            <g key={eid} className="spot" onClick={() => onSpot(eid)}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={30} />
              {!isSel && <circle cx={mx} cy={my} r={8} className="spot-dot" />}
            </g>
          );
        })}
      {(mode === 'settlement' || mode === 'city') &&
        spots.map((vid) => {
          const { x, y } = vxy(vid);
          const isSel = selected === vid;
          return (
            <g key={vid} className="spot" onClick={() => onSpot(vid)}>
              <circle cx={x} cy={y} r={27} fill="transparent" />
              {!isSel && (mode === 'city' ? (
                <circle cx={x} cy={y} r={20} className="spot-ring" />
              ) : (
                <circle cx={x} cy={y} r={10} className="spot-dot" />
              ))}
            </g>
          );
        })}
    </g>
  );
}
