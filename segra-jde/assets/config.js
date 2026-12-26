/* Všechna čísla hry. Časy v sekundách, vzdálenosti v metrech bytu. */
(function (g) {
  const CONFIG = {
    napoj: {
      nazev: 'pivo',        // 1. pád
      genitiv: 'piva',      // „zbývalo 34 % piva“
      tlacitko: 'PIVO',
      obal: 'plechovka',    // 'plechovka' | 'lahev'
      barva: '#e9a93a',     // tekutina
      barvaObalu: '#c9772b',
      barvaEtikety: '#f3e2bd',
    },

    vypitiPiva: 12,         // držení na jedno pivo
    prechodDoPrace: 0.35,   // než je Milda v bezpečí

    segra: {
      minKroky: 1.5,        // kroky slyšet před klikou
      klikaDoOtevreni: 0.7, // cvaknutí → dveře se otevřou
      milost: 0.3,          // otevření → vidí
      kouka: [1.5, 3.5],
      minPauza: 6,          // konec kontroly → další klika
      delkaKroku: 0.75,
    },

    // Mapa bytu. Posluchač (gauč) sedí v [0, 0], x = vlevo/vpravo.
    mapa: {
      uzly: {
        loznice:  { x: -10, y: 5 },
        koupelna: { x: -8,  y: -5 },
        chodba:   { x: -7,  y: 1 },
        dvereL:   { x: -3,  y: 1 },
        dvereP:   { x: 3,   y: 1 },
        kuchyn:   { x: 7,   y: 1 },
      },
      cesty: [
        { a: 'loznice',  b: 'chodba',   delka: 4.5 },
        { a: 'koupelna', b: 'chodba',   delka: 4 },
        { a: 'chodba',   b: 'dvereL',   delka: 4 },
        { a: 'kuchyn',   b: 'dvereP',   delka: 4 },
        { a: 'chodba',   b: 'kuchyn',   delka: 9, pres: { x: 0, y: -9 } }, // chodba za obývákem
      ],
    },

    // Zatím jen první noc. Další přibydou v kroku 2.
    noci: [
      {
        id: 'patek',
        piva: 1,
        rychlost: 1.5,       // m/s
        start: ['loznice', 'kuchyn'], // náhodně, ať chodí z obou stran
        prvniProdleva: 2,    // klid na začátku noci
        prodleva: [0.5, 2.2],// jak dlouho postává v místnosti
        sance: { dvere: 0.5, druhaStrana: 0.3, pokoj: 0.2 },
        nejdelsiKlid: 13,    // po téhle době už jde rovnou ke dveřím
        napoveda: true,
      },
    ],

    nacapani: { ticho: 0.4, vysledekPo: 3.4, preskocitPo: 1.4 },
    maxSnimek: 0.1,          // delší zásek hru zpomalí, neposkočí
  };
  g.CONFIG = CONFIG;
})(globalThis);
