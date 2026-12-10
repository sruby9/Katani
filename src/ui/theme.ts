import type { PortKind, Terrain } from '../engine/types';

export const TERRAIN_COLORS: Record<Terrain, { fill: string; stroke: string; icon: string }> = {
  forest: { fill: '#2f7a4a', stroke: '#1f5533', icon: '#163d25' },
  pasture: { fill: '#9ccf63', stroke: '#6f9c3f', icon: '#f7f7ef' },
  fields: { fill: '#e9c349', stroke: '#b8932a', icon: '#8a6512' },
  hills: { fill: '#c9683c', stroke: '#93451f', icon: '#7a3413' },
  mountains: { fill: '#8d94a3', stroke: '#626977', icon: '#3d424d' },
  desert: { fill: '#e8d6a6', stroke: '#c1ab72', icon: '#c58b1b' },
};

export const SEA = { fill: '#2b6aa3', ring: '#3a7cb8', deep: '#1d4e78' };

export const PORT_COLORS: Record<PortKind, string> = {
  any: '#ffffff',
  wood: TERRAIN_COLORS.forest.fill,
  brick: TERRAIN_COLORS.hills.fill,
  wool: TERRAIN_COLORS.pasture.fill,
  grain: TERRAIN_COLORS.fields.fill,
  ore: TERRAIN_COLORS.mountains.fill,
};
