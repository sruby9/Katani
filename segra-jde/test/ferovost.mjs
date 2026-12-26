// Spuštění: node --test test/ferovost.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/config.js';
import '../assets/texty.js';
import '../assets/logika.js';
const { CONFIG, TEXTY, vytvorHru } = globalThis;

const S = CONFIG.segra, E = 1e-6;
const zrno = a => () => { // opakovatelná náhoda (mulberry32)
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const vsechnyNoci = (nazev, fn) => CONFIG.noci.forEach(noc => test(`${noc.id}: ${nazev}`, () => fn(noc)));
// Nepravidelné snímky 5–50 ms, jako na skutečném mobilu.
const snimek = r => 0.005 + r() * 0.045;

vsechnyNoci('férovost na 1 000 kontrolách', noc => {
  const r = zrno(1), hra = vytvorHru(CONFIG, noc, r);
  hra.stiskni('delam');
  while (hra.udalosti.filter(u => u.typ === 'zavreni').length < 1000) {
    for (let i = 0; i < 2000; i++) hra.posun(snimek(r));
    assert.equal(hra.stav, 'bezi');
  }
  let kontrol = 0, konec = -Infinity, kroky = [], b, k, o, v;
  const strany = { L: 0, P: 0 };
  for (const u of hra.udalosti) {
    if (u.typ === 'bliziSe') { b = u; kroky = kroky.filter(x => x.cas === u.cas); k = o = v = null; }
    if (u.typ === 'krok') kroky.push(u);
    if (u.typ === 'klika') {
      k = u;
      const prichod = kroky.filter(x => x.stav === 'BLIZI_SE');
      assert.ok(k.cas - prichod[0].cas >= S.minKroky - E, 'kroky aspoň 1,5 s před klikou');
      prichod.forEach((x, i) => {
        assert.ok(b.strana === 'L' ? x.x < -2 : x.x > 2, 'kroky ze správné strany');
        const dalsi = prichod[i + 1]?.cas ?? k.cas;
        assert.ok(dalsi - x.cas < 0.8, 'kroky zní bez děr až ke klice');
      });
      assert.ok(k.cas - konec >= S.minPauza - E, 'mezi kontrolami aspoň 6 s');
    }
    if (u.typ === 'otevreni') { o = u; assert.ok(o.cas - k.cas >= S.klikaDoOtevreni - E); assert.ok(o.cas - k.cas < S.klikaDoOtevreni + 0.03); }
    if (u.typ === 'vidi') { v = u; assert.ok(v.cas - o.cas >= S.milost - E, 'milost 0,3 s'); }
    if (u.typ === 'zavreni') {
      const d = u.cas - o.cas;
      assert.ok(d >= S.kouka[0] - E && d <= S.kouka[1] + 0.03, `kouká 1,5–3,5 s (${d})`);
      assert.ok(k && o && v && [k, o, v].every(x => x.strana === b.strana));
      konec = u.cas; kontrol++; strany[b.strana]++; kroky = [];
    }
  }
  assert.ok(kontrol >= 1000);
  assert.ok(strany.L > 100 && strany.P > 100, `chodí z obou stran (${JSON.stringify(strany)})`);
});

vsechnyNoci('jedno tlačítko nestačí', noc => {
  for (let i = 0; i < 300; i++) {
    for (const [co, ceka] of [['pivo', 'nacapan'], [null, 'nacapan'], ['delam', 'bezi']]) {
      const r = zrno(i), hra = vytvorHru(CONFIG, noc, r);
      if (co) hra.stiskni(co);
      while (hra.cas < 180 && hra.stav === 'bezi') hra.posun(snimek(r));
      assert.equal(hra.stav, ceka, `${co}, zrno ${i}`);
    }
  }
});

vsechnyNoci('kdo reaguje na kliku do 0,5 s, vždy přežije', noc => {
  const casy = [];
  for (let i = 0; i < 500; i++) {
    const r = zrno(i), hra = vytvorHru(CONFIG, noc, r);
    let zmena = null, cte = 0;
    hra.stiskni('pivo');
    while (hra.stav === 'bezi') {
      hra.posun(1 / 60);
      for (; cte < hra.udalosti.length; cte++) {
        const u = hra.udalosti[cte];
        if (u.typ === 'klika') zmena = { t: u.cas + 0.5, co: 'delam' };
        if (u.typ === 'zavreni') zmena = { t: u.cas + 0.3, co: 'pivo' };
      }
      if (zmena && hra.cas >= zmena.t) { hra.pustVse(); hra.stiskni(zmena.co); zmena = null; }
    }
    assert.equal(hra.stav, 'vyhra', `zrno ${i}`);
    casy.push(hra.cas);
  }
  casy.sort((a, b) => a - b);
  console.log(`  ${noc.id}: zručný hráč dohraje za ${casy[25].toFixed(0)}–${casy[475].toFixed(0)} s, medián ${casy[250].toFixed(0)} s`);
});

test('platí naposled stisknuté tlačítko', () => {
  const hra = vytvorHru(CONFIG, CONFIG.noci[0], zrno(1));
  hra.stiskni('pivo'); hra.posun(0.05); assert.equal(hra.milda.rezim, 'pije');
  hra.stiskni('delam'); for (let i = 0; i < 10; i++) hra.posun(0.05); assert.equal(hra.milda.rezim, 'dela');
  hra.pust('delam'); hra.posun(0.05); assert.equal(hra.milda.rezim, 'pije');
  hra.pust('pivo'); hra.posun(0.05); assert.equal(hra.milda.rezim, 'valise');
});

test('hlavní hláška má přesné znění', () => {
  assert.equal(TEXTY.hlavniHlaska, 'Milane, neválej se tu jak starej fotr!');
});
