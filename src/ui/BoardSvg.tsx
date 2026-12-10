/** Vykreslení plánu v SVG. Čistě prezentační, memoizované. */
import { memo } from 'react';
import { GEOMETRY, hexCenter, isRedToken, portRatio, portVertices, seaHexes, tokenDots } from '../engine/board';
import type { Board, Port, Tile } from '../engine/types';
import { t } from '../i18n/cs';
import { ResourceIcon, TerrainIcon } from './Icons';
import { PORT_COLORS, SEA, TERRAIN_COLORS } from './theme';

/** Poloměr hexu v jednotkách SVG. */
export const HEX = 60;

const corners = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (30 + 60 * k);
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

/** Výchozí viewBox pokrývající ostrov i mořský prstenec. */
export const BOARD_VIEWBOX = { x: -5.6 * HEX, y: -5.2 * HEX, w: 11.2 * HEX, h: 10.4 * HEX };

const dotOffsets = (n: number) => Array.from({ length: n }, (_, i) => i - (n - 1) / 2);

function HexTile({ tile }: { tile: Tile }) {
  const { x, y } = hexCenter(tile);
  const cx = x * HEX;
  const cy = y * HEX;
  const colors = TERRAIN_COLORS[tile.terrain];
  const red = isRedToken(tile.token);
  const label = t.board.hexTitle(t.terrain[tile.terrain], tile.token);
  return (
    <g className="hex" data-hex={tile.id}>
      <title>{label}</title>
      <polygon
        points={corners(cx, cy, HEX - 1.5)}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {tile.token === null ? (
        <g transform={`translate(${cx} ${cy}) scale(${HEX / 26})`}>
          <TerrainIcon terrain={tile.terrain} color={colors.icon} />
        </g>
      ) : (
        <>
          <g transform={`translate(${cx} ${cy - HEX * 0.6}) scale(${HEX / 52})`}>
            <TerrainIcon terrain={tile.terrain} color={colors.icon} />
          </g>
          <g transform={`translate(${cx} ${cy + HEX * 0.12})`}>
            <circle r={HEX * 0.34} fill="#f7efd9" stroke="#5c4a2a" strokeWidth={1.5} />
            <text
              y={HEX * 0.03}
              textAnchor="middle"
              fontSize={HEX * (tile.token === 10 || tile.token === 11 || tile.token === 12 ? 0.3 : 0.34)}
              fontWeight={red ? 800 : 700}
              fill={red ? '#c0261d' : '#2b2418'}
            >
              {tile.token}
            </text>
            <g fill={red ? '#c0261d' : '#2b2418'}>
              {dotOffsets(tokenDots(tile.token)).map((dx, i) => (
                <circle key={i} cx={dx * HEX * 0.075} cy={HEX * 0.17} r={HEX * 0.026} />
              ))}
            </g>
          </g>
        </>
      )}
    </g>
  );
}

function PortMarker({ port }: { port: Port }) {
  const edge = GEOMETRY.edges[port.edge];
  const land = hexCenter({ q: +edge.hexes[0].split(',')[0], r: +edge.hexes[0].split(',')[1] });
  const dx = edge.x - land.x;
  const dy = edge.y - land.y;
  const len = Math.hypot(dx, dy);
  const mx = (edge.x + (dx / len) * 0.72) * HEX;
  const my = (edge.y + (dy / len) * 0.72) * HEX;
  const [a, b] = portVertices(port).map((v) => GEOMETRY.vertices[v]);
  const ratio = portRatio(port.kind);
  const r = HEX * 0.36;
  return (
    <g className="port">
      <title>{t.port(port.kind)}</title>
      <g stroke="#8a6a3f" strokeWidth={HEX * 0.09} strokeLinecap="round">
        <line x1={a.x * HEX} y1={a.y * HEX} x2={mx} y2={my} />
        <line x1={b.x * HEX} y1={b.y * HEX} x2={mx} y2={my} />
      </g>
      <circle cx={mx} cy={my} r={r} fill="#fbf6ea" stroke={PORT_COLORS[port.kind]} strokeWidth={HEX * 0.08} />
      {port.kind === 'any' ? (
        <text x={mx} y={my + HEX * 0.1} textAnchor="middle" fontSize={HEX * 0.27} fontWeight={700} fill="#2b2418">
          ?{' '}
          {ratio}:1
        </text>
      ) : (
        <>
          <g transform={`translate(${mx} ${my - HEX * 0.1}) scale(${HEX / 95})`}>
            <ResourceIcon resource={port.kind} color={PORT_ICON[port.kind]} accent={port.kind === 'brick' ? '#fff' : '#3a3a3a'} />
          </g>
          <text x={mx} y={my + HEX * 0.25} textAnchor="middle" fontSize={HEX * 0.19} fontWeight={700} fill="#2b2418">
            {ratio}:1
          </text>
        </>
      )}
    </g>
  );
}

/** Barvy ikon v přístavech (na světlém podkladu). */
const PORT_ICON: Record<Exclude<Port['kind'], 'any'>, string> = {
  wood: TERRAIN_COLORS.forest.icon,
  brick: TERRAIN_COLORS.hills.fill,
  wool: '#ffffff',
  grain: TERRAIN_COLORS.fields.icon,
  ore: TERRAIN_COLORS.mountains.icon,
};

const SEA_HEXES = seaHexes();

export const BoardSvg = memo(function BoardSvg({ board }: { board: Board }) {
  return (
    <g>
      <rect
        x={BOARD_VIEWBOX.x * 3}
        y={BOARD_VIEWBOX.y * 3}
        width={BOARD_VIEWBOX.w * 3}
        height={BOARD_VIEWBOX.h * 3}
        fill={SEA.deep}
      />
      {SEA_HEXES.map((h) => {
        const { x, y } = hexCenter(h);
        return (
          <polygon
            key={`${h.q},${h.r}`}
            points={corners(x * HEX, y * HEX, HEX)}
            fill={SEA.fill}
            stroke={SEA.ring}
            strokeWidth={2}
          />
        );
      })}
      {board.ports.map((p) => (
        <PortMarker key={p.edge} port={p} />
      ))}
      {board.tiles.map((tile) => (
        <HexTile key={tile.id} tile={tile} />
      ))}
    </g>
  );
});
