/**
 * Vlastní jednoduché ikony terénů/surovin. Kreslené v boxu 24×24 se středem v (0,0),
 * aby šly libovolně škálovat přes transform.
 */
import type { Resource, Terrain } from '../engine/types';

const RESOURCE_TERRAIN: Record<Resource, Terrain> = {
  wood: 'forest',
  brick: 'hills',
  wool: 'pasture',
  grain: 'fields',
  ore: 'mountains',
};

interface IconProps {
  color: string;
  accent?: string;
}

function Tree({ color }: IconProps) {
  return (
    <g fill={color}>
      <rect x={-1.6} y={4} width={3.2} height={6} rx={0.8} />
      <path d="M0 -11 L7 -2 L3.5 -2 L9 6 L-9 6 L-3.5 -2 L-7 -2 Z" />
    </g>
  );
}

function Wool({ color, accent = '#4b4b4b' }: IconProps) {
  return (
    <g>
      <g fill={color} stroke={accent} strokeWidth={0.8}>
        <circle cx={-5} cy={0} r={5} />
        <circle cx={0} cy={-3} r={5.5} />
        <circle cx={5} cy={0} r={5} />
        <circle cx={0} cy={3} r={5} />
      </g>
      <g stroke={accent} strokeWidth={1.6} strokeLinecap="round">
        <line x1={-4} y1={7} x2={-4} y2={10.5} />
        <line x1={4} y1={7} x2={4} y2={10.5} />
      </g>
    </g>
  );
}

function Grain({ color }: IconProps) {
  const kernel = (x: number, y: number, rot: number) => (
    <ellipse cx={x} cy={y} rx={1.9} ry={3.4} transform={`rotate(${rot} ${x} ${y})`} />
  );
  return (
    <g fill={color} stroke={color}>
      <line x1={0} y1={-10} x2={0} y2={11} strokeWidth={1.4} />
      {kernel(0, -9, 0)}
      {kernel(-2.6, -5, -30)}
      {kernel(2.6, -5, 30)}
      {kernel(-2.6, -0.5, -30)}
      {kernel(2.6, -0.5, 30)}
      {kernel(-2.6, 4, -30)}
      {kernel(2.6, 4, 30)}
    </g>
  );
}

function Bricks({ color, accent = '#f3c9b0' }: IconProps) {
  return (
    <g fill={color} stroke={accent} strokeWidth={0.9}>
      <rect x={-10} y={1} width={9.5} height={5} />
      <rect x={0.5} y={1} width={9.5} height={5} />
      <rect x={-5} y={-4.5} width={9.5} height={5} />
      <rect x={-10} y={-4.5} width={4.5} height={5} />
      <rect x={5} y={-4.5} width={5} height={5} />
      <rect x={-5} y={6.5} width={9.5} height={4} />
    </g>
  );
}

function Mountain({ color, accent = '#eef1f5' }: IconProps) {
  return (
    <g>
      <path d="M-11 9 L-3 -6 L2 3 L5 -1 L11 9 Z" fill={color} />
      <path d="M-3 -6 L-5.3 -1.7 L-3 -2.8 L-1.2 -2.6 Z" fill={accent} />
      <path d="M5 -1 L3.8 1.2 L5 0.6 L6.2 1.2 Z" fill={accent} />
    </g>
  );
}

function Sun({ color }: IconProps) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g fill={color} stroke={color} strokeWidth={1.6} strokeLinecap="round">
      <circle r={4.5} />
      {rays.map((a) => (
        <line key={a} x1={0} y1={-7} x2={0} y2={-10} transform={`rotate(${a})`} />
      ))}
    </g>
  );
}

export function TerrainIcon({ terrain, color, accent }: { terrain: Terrain } & IconProps) {
  switch (terrain) {
    case 'forest':
      return <Tree color={color} />;
    case 'pasture':
      return <Wool color={color} accent={accent} />;
    case 'fields':
      return <Grain color={color} />;
    case 'hills':
      return <Bricks color={color} accent={accent} />;
    case 'mountains':
      return <Mountain color={color} accent={accent} />;
    case 'desert':
      return <Sun color={color} />;
  }
}

export function ResourceIcon({ resource, color, accent }: { resource: Resource } & IconProps) {
  return <TerrainIcon terrain={RESOURCE_TERRAIN[resource]} color={color} accent={accent} />;
}

/** Samostatná ikona suroviny pro HTML (mimo plán). */
export function ResourceBadge({ resource, size = 24 }: { resource: Resource; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden>
      <ResourceIcon resource={resource} color="currentColor" />
    </svg>
  );
}
