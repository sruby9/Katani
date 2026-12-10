/** Všechny texty UI na jednom místě (kvůli překladům). */
import type { PortKind, Resource, Terrain } from '../engine/types';

export const cs = {
  appName: 'Kolonie',
  tagline: 'Osadnická hra pro 3–4 hráče u jednoho zařízení',

  terrain: {
    forest: 'Les',
    hills: 'Hliniště',
    pasture: 'Pastvina',
    fields: 'Pole',
    mountains: 'Hory',
    desert: 'Poušť',
  } satisfies Record<Terrain, string>,

  resource: {
    wood: 'Dřevo',
    brick: 'Hlína',
    wool: 'Vlna',
    grain: 'Obilí',
    ore: 'Ruda',
  } satisfies Record<Resource, string>,

  port: (kind: PortKind) =>
    kind === 'any' ? 'Přístav 3:1 (libovolná surovina)' : `Přístav 2:1 (${cs.resource[kind].toLowerCase()})`,

  newGame: {
    title: 'Nový plán',
    boardType: 'Typ plánu',
    boardRandom: 'Náhodný',
    boardBeginner: 'Pro začátečníky',
    seed: 'Seed',
    seedHint: 'Stejný seed = stejný plán. Nech prázdné pro náhodný.',
    seedPlaceholder: 'např. K7MX2P',
    show: 'Zobrazit plán',
  },

  board: {
    seedLabel: 'Seed',
    copySeed: 'Kopírovat seed',
    copied: 'Zkopírováno',
    newRandom: 'Jiný náhodný plán',
    back: 'Zpět',
    resetView: 'Vycentrovat',
    zoomIn: 'Přiblížit',
    zoomOut: 'Oddálit',
    beginnerBoard: 'Plán pro začátečníky',
    milestoneNote: 'Milník 1: náhled plánu. Hraní přibude v milníku 2.',
    hexTitle: (terrain: string, token: number | null) =>
      token === null ? terrain : `${terrain}, číslo ${token}`,
  },
};

export type Strings = typeof cs;
export const t = cs;
