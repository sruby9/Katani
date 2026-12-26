/* Všechny texty hry. */
(function (g) {
  g.TEXTY = {
    nazev: 'Segra jde',
    podtitul: 'Dopij. A nenech se načapat.',
    start: 'Lehnout na gauč',
    sluchatka: 'Nasaď si sluchátka. Uslyšíš, odkud jde.',
    klavesy: 'Na počítači: A = {napoj}, D = dělám.',
    vlnka: 'Ukazovat kroky i na okraji obrazu',
    delam: 'DĚLÁM',

    noci: {
      patek: { nadpis: 'Pátek', vyhra: 'Přežil jsi pátek.', dovetek: 'Zítra je sobota. Segra má volno.' },
    },

    napoveda: {
      pij: 'Drž {NAPOJ} a pij',
      vlevo: 'Slyšíš? Jde zleva',
      vpravo: 'Slyšíš? Jde zprava',
      klika: 'Klika! Drž DĚLÁM',
      drz: 'Nepouštěj, kouká',
      pryc: 'Je pryč. Pij dál',
    },

    prace: {
      pradlo: 'Milda skládá prádlo',
      vysavac: 'Milda luxuje',
      notebook: 'Milda čučí do notebooku',
      prach: 'Milda utírá prach',
    },

    hlavniHlaska: 'Milane, neválej se tu jak starej fotr!',

    vysledek: {
      zbyvalo: 'Zbývalo',
      vydrzel: 'Vydržel jsi',
      trest: 'Trest',
      znovu: 'Ještě jednou',
      proc: {
        zleva: 'Přišla zleva z chodby.',
        zprava: 'Přišla zprava z kuchyně.',
        kroky: 'Kroky byly slyšet {s} s, pak cvakla klika.',
        pil: 'A ty jsi pil dál.',
        valel: 'A ty ses válel dál.',
        pozde: 'Práci jsi začal předstírat pozdě.',
      },
    },
    tresty: ['Vynést koš', 'Umýt nádobí', 'Vyluxovat', 'Jet s ní do nábytku'],

    vyhra: { cas: 'Dopito za {s} s', znovu: 'Dát si pátek znovu' },
    pauza: { nadpis: 'Pauza', text: 'Pokračuješ, jakmile podržíš jedno z tlačítek.' },
    zasoba: 'Zbývá plechovek: {n}',
    pauzaTlacitko: 'Pozastavit hru',
  };
})(globalThis);
