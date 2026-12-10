/** Všechny texty UI na jednom místě (kvůli překladům). */
import type { BuildKind, LogEntry, PortKind, Reason, Resource, ResourceCounts, Terrain } from '../engine/types';
import { RESOURCES } from '../engine/types';

const resource: Record<Resource, string> = {
  wood: 'dřevo',
  brick: 'hlína',
  wool: 'vlna',
  grain: 'obilí',
  ore: 'ruda',
};

const piece: Record<BuildKind, { name: string; acc: string; gen: string }> = {
  road: { name: 'Cesta', acc: 'cestu', gen: 'cesty' },
  settlement: { name: 'Osada', acc: 'osadu', gen: 'osady' },
  city: { name: 'Město', acc: 'město', gen: 'města' },
};

/** „1× dřevo, 2× ruda“ */
export function formatResources(counts: Partial<ResourceCounts>, sign = ''): string {
  return RESOURCES.filter((r) => (counts[r] ?? 0) > 0)
    .map((r) => `${sign}${counts[r]}× ${resource[r]}`)
    .join(', ');
}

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

  resource,
  resourceTitle: {
    wood: 'Dřevo',
    brick: 'Hlína',
    wool: 'Vlna',
    grain: 'Obilí',
    ore: 'Ruda',
  } satisfies Record<Resource, string>,

  piece,

  color: {
    red: 'Červená',
    blue: 'Modrá',
    orange: 'Oranžová',
    white: 'Bílá',
  },

  port: (kind: PortKind) =>
    kind === 'any' ? 'Přístav 3:1 (libovolná surovina)' : `Přístav 2:1 (${resource[kind]})`,

  newGame: {
    title: 'Nová hra',
    playerCount: 'Počet hráčů',
    players: 'Hráči',
    playerName: (i: number) => `Jméno hráče ${i + 1}`,
    defaultName: (i: number) => `Hráč ${i + 1}`,
    colorOf: (name: string) => `Barva hráče ${name}`,
    orderNote: 'Pořadí hráčů se určí náhodně.',
    boardType: 'Plán',
    boardRandom: 'Náhodný',
    boardBeginner: 'Pro začátečníky',
    seed: 'Seed (nepovinný)',
    seedHint: 'Stejný seed = stejný plán i hody. Nech prázdné pro náhodný.',
    seedPlaceholder: 'např. K7MX2P',
    start: 'Začít hru',
  },

  handoff: {
    title: (name: string) => `Předej zařízení hráči ${name}`,
    hint: 'Ostatní se nedívají. Karty se ukážou až po klepnutí.',
    reveal: (name: string) => `Jsem ${name}, ukázat`,
  },

  game: {
    seed: 'Seed',
    yourTurn: (name: string) => `Na tahu: ${name}`,
    setupSettlement: 'Zakládání: postav osadu',
    setupRoad: 'Zakládání: postav cestu od nové osady',
    setupRound: (round: number) => `${round}. kolo zakládání`,
    setupSecondHint: 'Za tuto osadu dostaneš suroviny ze sousedních polí.',
    preRoll: 'Hoď kostkami',
    main: 'Stav, nebo ukonči tah',
    chooseSpot: (kind: BuildKind) => `Vyber místo pro ${piece[kind].acc}`,
    confirmSpot: 'Klepni znovu nebo potvrď',
    roll: 'Hodit kostkami',
    build: 'Stavět',
    endTurn: 'Ukončit tah',
    confirm: 'Potvrdit',
    cancel: 'Zrušit',
    hand: 'Tvoje suroviny',
    cardsInHand: 'Karty v ruce',
    points: 'Body',
    log: 'Záznam hry',
    rolled: (total: number) => `Padla ${total}`,
    nobodyGains: 'Nikdo nic nezískal.',
    sevenNote: 'Sedmička: zloděj přibude v milníku 3.',
    menu: 'Menu',
    leaveConfirm: 'Opravdu ukončit rozehranou hru? (Ukládání přibude v milníku 6.)',
    costOf: (kind: BuildKind) => `Cena: ${piece[kind].name.toLowerCase()}`,
    supplyLeft: (n: number) => `zbývá ${n}`,
  },

  gameOver: {
    title: (name: string) => `${name} vítězí!`,
    breakdown: 'Body hráčů',
    settlements: { short: 'Osady', full: 'Osady (1 bod)' },
    cities: { short: 'Města', full: 'Města (2 body)' },
    longestRoad: { short: 'Cesta', full: 'Nejdelší cesta' },
    largestArmy: { short: 'Vojsko', full: 'Největší vojsko' },
    victoryCards: { short: 'VB', full: 'Karty Vítězný bod' },
    total: { short: 'Σ', full: 'Celkem' },
    legend: 'Cesta = nejdelší cesta, Vojsko = největší vojsko, VB = karty Vítězný bod, Σ = celkem.',
    newGame: 'Nová hra',
  },

  board: {
    resetView: 'Vycentrovat',
    zoomIn: 'Přiblížit',
    zoomOut: 'Oddálit',
    hexTitle: (terrain: string, token: number | null) =>
      token === null ? terrain : `${terrain}, číslo ${token}`,
  },

  reason(r: Reason): string {
    switch (r.code) {
      case 'wrongPhase':
        return 'Teď to nejde.';
      case 'gameOver':
        return 'Hra skončila.';
      case 'unknownTarget':
        return 'Neplatné místo.';
      case 'occupied':
        return 'Místo je obsazené.';
      case 'tooClose':
        return 'Příliš blízko jiné osady nebo města.';
      case 'notConnected':
        return 'Musí navazovat na tvou cestu nebo stavbu.';
      case 'notNextToNewSettlement':
        return 'Cesta musí vést od právě postavené osady.';
      case 'notOwnSettlement':
        return 'Město jde postavit jen místo tvé osady.';
      case 'noSupply':
        return `Už nemáš ${{ road: 'žádnou cestu', settlement: 'žádnou osadu', city: 'žádné město' }[r.piece]} v zásobě.`;
      case 'missing':
        return `Chybí ${formatResources(r.missing)}.`;
      case 'noValidSpot':
        return `Není kde postavit ${piece[r.piece].acc}.`;
      case 'mustRollFirst':
        return 'Nejdřív hoď kostkami.';
      case 'alreadyRolled':
        return 'V tomto tahu se už házelo.';
    }
  },

  /** Text záznamu v logu. Jména hráčů dodá volající. */
  logEntry(e: LogEntry, name: (id: number) => string): string {
    const p = e.params ?? {};
    const who = typeof p.player === 'number' ? name(p.player) : '';
    const counts = p as Partial<ResourceCounts>;
    switch (e.key) {
      case 'gameStarted':
        return `Nová hra (seed ${p.seed}).`;
      case 'setupSettlement':
      case 'buildSettlement':
        return `${who} staví osadu.`;
      case 'setupRoad':
      case 'buildRoad':
        return `${who} staví cestu.`;
      case 'buildCity':
        return `${who} staví město.`;
      case 'startingResources':
        return `${who} získává ${formatResources(counts) || 'nic'}.`;
      case 'turnStart':
        return `Na tahu je ${who}.`;
      case 'roll':
        return `${who} hází: padla ${p.total}.`;
      case 'produce':
        return `${who} ${formatResources(counts, '+')}.`;
      case 'shortage':
        return `V bance nestačí ${resource[p.resource as Resource]}, nikdo ji nedostane.`;
      case 'win':
        return `${who} vítězí!`;
      default:
        return e.key;
    }
  },
};

export type Strings = typeof cs;
export const t = cs;
