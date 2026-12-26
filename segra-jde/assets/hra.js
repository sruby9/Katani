/* Propojení logiky, obrazu, zvuku a ovládání. */
{
  const $ = id => document.getElementById(id);
  const T = TEXTY, koren = $('hra'), S = CONFIG.segra;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ladit = new URLSearchParams(location.search).has('debug');
  const cislo = n => n.toFixed(1).replace('.', ',');
  const nahodny = a => a[Math.floor(Math.random() * a.length)];

  let faze = 'uvod';       // uvod | hra | nacapani | vysledek | vyhra
  let stoji = false;       // pauza
  let hra = null, cislNoc = 0;
  let cte = 0;             // kolik událostí logiky už je zpracováno
  let cas = 0, odNacapani = 0, posledniLok = 0, vyprask = false;
  let dopito = 0;          // celých piv v téhle noci
  let vlnky = true;
  let napovedaHotova = false, radaDo = 0;
  let prace = 'notebook';
  // vyhlazené hodnoty pro obraz
  const obr = { L: novaKridla(), P: novaKridla(), pije: 0, praceK: 0, blizkost: 0, tma: 0 };
  function novaKridla() { return { otevreno: 0, klika: 0, stin: 0, oci: 0, pohled: 0, vicka: 1, postava: false }; }

  /* ---------- texty ---------- */
  const dosad = t => t.replace('{napoj}', CONFIG.napoj.nazev).replace('{NAPOJ}', CONFIG.napoj.tlacitko);
  $('uvod').querySelector('h1').textContent = T.nazev;
  $('podtitul').textContent = T.podtitul;
  $('start').textContent = T.start;
  $('sluchatka').textContent = T.sluchatka;
  $('klavesy').textContent = dosad(T.klavesy);
  $('uvod').querySelector('label span').textContent = T.vlnka;
  $('tlPivo').querySelector('b').textContent = CONFIG.napoj.tlacitko;
  $('tlDelam').querySelector('b').textContent = T.delam;
  $('hlaska').textContent = T.hlavniHlaska;
  $('znovu').textContent = T.vysledek.znovu;
  $('znovuVyhra').textContent = T.vyhra.znovu;
  $('pauza').querySelector('h2').textContent = T.pauza.nadpis;
  $('pauza').querySelector('p').textContent = T.pauza.text;
  $('pauzaTl').setAttribute('aria-label', T.pauzaTlacitko);
  Scena.nastavNapoj(CONFIG.napoj);

  function nastavFazi(f) { faze = f; koren.dataset.faze = f; }
  function rada(text, doba = 0) {
    if (text) $('napoveda').textContent = text;
    $('napoveda').classList.toggle('je', !!text);
    radaDo = doba ? cas + doba : Infinity;
  }

  /* ---------- průběh ---------- */
  function zacniNoc(n = cislNoc) {
    cislNoc = n;
    const noc = CONFIG.noci[n];
    Zvuk.odemkni(); Zvuk.zmlkni(); Zvuk.obnov(); Zvuk.zastavPozadi(); Zvuk.spustPozadi(); Zvuk.plechovka();
    hra = vytvorHru(CONFIG, noc);
    cte = 0; posledniLok = 0;
    Object.assign(obr, { L: novaKridla(), P: novaKridla(), pije: 0, praceK: 0, blizkost: 0, tma: 0 });
    $('noc').textContent = T.noci[noc.id].nadpis;
    $('zasoba').replaceChildren(...Array.from({ length: noc.piva }, () => document.createElement('i')));
    dopito = 0; ukazZasobu();
    $('hlaska').classList.remove('je');
    pustVse(); pauza(false); nastavFazi('hra');
    if (noc.napoveda && !napovedaHotova) { rada(dosad(T.napoveda.pij)); zvi('pivo'); } else { rada(''); zvi(null); }
  }
  function ukazZasobu() {
    [...$('zasoba').children].forEach((el, i) => el.classList.toggle('prazdna', i >= hra.piva - dopito));
    $('zasoba').setAttribute('aria-label', T.zasoba.replace('{n}', hra.piva - dopito));
  }
  function zvi(co) { $('tlPivo').classList.toggle('zve', co === 'pivo'); $('tlDelam').classList.toggle('zve', co === 'delam'); }

  function zpracuj(u) {
    const uci = CONFIG.noci[cislNoc].napoveda && !napovedaHotova, N = T.napoveda;
    switch (u.typ) {
      case 'krok':
        Zvuk.krok(u.x, u.y);
        Scena.vlna(u.x, Math.min(1, 3.4 / Math.hypot(u.x, u.y)) ** 1.6 * Math.min(1, Math.abs(u.x) / 2));
        break;
      case 'bliziSe': if (uci) { rada(u.strana === 'L' ? N.vlevo : N.vpravo); zvi(null); } break;
      case 'klika': Zvuk.klika(u.strana); Scena.vlna(u.strana === 'L' ? -1 : 1, 1, 'klika'); if (uci) { rada(N.klika); zvi('delam'); } break;
      case 'otevreni': Zvuk.vrzani(u.strana, true); if (uci) rada(N.drz); break;
      case 'zavreni':
        Zvuk.vrzani(u.strana, false);
        if (uci) { rada(N.pryc, 2.5); zvi(null); napovedaHotova = true; }
        break;
      case 'zacatekPrace': prace = nahodny(Scena.prace.filter(p => p !== prace)); if (!uci) rada(T.prace[prace], 1.4); break;
      case 'nacapan': nacapan(u); break;
      case 'vyhra': vyhra(); break;
    }
  }

  function nacapan(u) {
    nastavFazi('nacapani'); odNacapani = 0; vyprask = false; pustVse(); zvi(null);
    Zvuk.umlc();
    const p = hra.posledni, V = T.vysledek;
    const radky = [
      [V.zbyvalo, `${cislo(Math.max(.1, hra.piva - hra.vypito))} ${CONFIG.napoj.genitiv}`],
      [V.vydrzel, `${Math.round(hra.cas)} s`],
      [V.trest, nahodny(T.tresty)],
    ];
    $('vysledek').querySelector('dl').replaceChildren(...radky.flatMap(([a, b]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; return [dt, dd];
    }));
    $('proc').textContent = [
      u.strana === 'L' ? V.proc.zleva : V.proc.zprava,
      V.proc.kroky.replace('{s}', cislo(p.klika - p.krokyOd)),
      { pije: V.proc.pil, valise: V.proc.valel, prechod: V.proc.pozde }[u.rezim],
    ].join(' ');
  }
  function posunNacapani(dt) {
    const N = CONFIG.nacapani, pred = odNacapani; odNacapani += dt;
    if (odNacapani < N.ticho) return;
    if (!vyprask) {
      vyprask = true; Zvuk.leknuti(); $('hlaska').classList.add('je');
      if (navigator.vibrate) navigator.vibrate([90, 40, 220]);
    }
    const hlasit = N.ticho + 0.35;
    if (pred < hlasit && odNacapani >= hlasit) Zvuk.rekni(T.hlavniHlaska);
    if (faze === 'nacapani' && odNacapani >= N.ticho + N.vysledekPo) nastavFazi('vysledek');
  }
  function vyhra() {
    nastavFazi('vyhra'); pustVse(); zvi(null); Zvuk.vydech(); Zvuk.zastavPozadi();
    const t = T.noci[CONFIG.noci[cislNoc].id];
    $('vyhra').querySelector('h2').textContent = t.vyhra;
    $('dovetek').textContent = t.dovetek;
    $('casVyhry').textContent = T.vyhra.cas.replace('{s}', Math.round(hra.cas));
  }

  /* ---------- pauza ---------- */
  function pauza(zap) {
    stoji = zap && faze === 'hra'; koren.classList.toggle('stoji', stoji);
    if (stoji) Zvuk.uspi(); else if (!document.hidden) Zvuk.probud();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (faze === 'hra') pauza(true); else Zvuk.uspi(); Zvuk.zmlkni(); }
    else if (!stoji) Zvuk.probud();
  });
  addEventListener('blur', () => { if (faze === 'hra') pauza(true); });
  $('pauzaTl').addEventListener('click', () => pauza(true));

  /* ---------- ovládání ---------- */
  const prsty = { pivo: new Set(), delam: new Set() }, tlac = { pivo: $('tlPivo'), delam: $('tlDelam') };
  function stisk(co, id) {
    if (faze !== 'hra') return;
    // Po pauze platí stav, ve kterém hra stála, dokud hráč nestiskne tlačítko.
    if (stoji) { hra.pustVse(); prsty.pivo.clear(); prsty.delam.clear(); pauza(false); }
    if (!prsty[co].size || hra.milda.drzi.at(-1) !== co) hra.stiskni(co);
    prsty[co].add(id); ukazStisk();
  }
  function uvolni(co, id) {
    if (!prsty[co].delete(id)) return;
    if (!prsty[co].size && hra && !stoji) hra.pust(co);
    ukazStisk();
  }
  function pustVse() { prsty.pivo.clear(); prsty.delam.clear(); if (hra) hra.pustVse(); ukazStisk(); }
  function ukazStisk() { for (const k in tlac) tlac[k].classList.toggle('drzi', prsty[k].size > 0); }
  for (const co in tlac) {
    const el = tlac[co];
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* prst už je pryč */ } stisk(co, e.pointerId); });
    for (const typ of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(typ, e => uvolni(co, e.pointerId));
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  const klavesa = { KeyA: 'pivo', KeyD: 'delam' };
  addEventListener('keydown', e => {
    if (klavesa[e.code] && !e.repeat) stisk(klavesa[e.code], e.code);
    if (e.code === 'Escape' && faze === 'hra') pauza(true);
  });
  addEventListener('keyup', e => { if (klavesa[e.code]) uvolni(klavesa[e.code], e.code); });
  for (const typ of ['contextmenu', 'selectstart', 'gesturestart', 'dblclick']) document.addEventListener(typ, e => e.preventDefault());

  $('start').addEventListener('click', () => zacniNoc(0));
  $('znovu').addEventListener('click', () => zacniNoc());
  $('znovuVyhra').addEventListener('click', () => zacniNoc());
  $('vlnka').addEventListener('change', e => { vlnky = e.target.checked; });
  koren.addEventListener('pointerdown', () => { // netrpělivý hráč může seřvání přeskočit
    if (faze === 'nacapani' && odNacapani > CONFIG.nacapani.ticho + CONFIG.nacapani.preskocitPo) nastavFazi('vysledek');
  });

  /* ---------- obraz ---------- */
  const k = (dt, rychl) => 1 - Math.exp(-dt * rychl);
  function pripravObraz(dt) {
    const bezi = faze === 'hra', s = hra && hra.segra, stav = s && s.stav;
    for (const str of ['L', 'P']) {
      const d = obr[str], moje = bezi && s.strana === str;
      if (faze === 'uvod') { // z levých dveří už někdo kouká
        const m = str === 'L';
        Object.assign(d, { otevreno: m ? .62 : 0, postava: m, oci: m ? 1 : 0, vicka: cas % 4.3 < .14 ? .08 : 1, pohled: Math.sin(cas * .5) });
        continue;
      }
      const otevrene = moje && stav === 'KOUKA';
      if (otevrene) d.postava = true;
      d.otevreno += ((otevrene ? 1 : 0) - d.otevreno) * k(dt, otevrene ? 11 : 9);
      if (d.otevreno < .01) { d.otevreno = 0; if (!otevrene) d.postava = false; }
      d.klika += ((moje && stav === 'KLIKA' && s.t < .45 ? 1 : 0) - d.klika) * k(dt, 28);
      d.stin += ((moje && (stav === 'KLIKA' || (stav === 'BLIZI_SE' && s.ujeto > s.delka * .72)) ? 1 : 0) - d.stin) * k(dt, 12);
      d.oci += ((otevrene ? 1 : 0) - d.oci) * k(dt, 14);
      d.vicka = 1; d.pohled = otevrene ? Math.sin(s.t * 2.4) : 0;
    }
    const m = hra && hra.milda.rezim;
    obr.pije += ((faze === 'hra' && m === 'pije' ? 1 : 0) - obr.pije) * k(dt, 13);
    obr.praceK += ((faze === 'hra' && (m === 'dela' || m === 'prechod') ? 1 : 0) - obr.praceK) * k(dt, 13);
    for (const x of ['pije', 'praceK']) if (obr[x] < .005) obr[x] = 0;
    obr.blizkost += ((faze === 'hra' ? hra.blizkost() : 0) - obr.blizkost) * k(dt, 4);
    if (hra) $('tlPivo').firstElementChild.style.transform = `scaleY(${zbyva()})`;
  }
  // kolik zbývá v právě otevřeném pivu
  const zbyva = () => !hra ? 1 : hra.vypito >= hra.piva ? 0 : 1 - hra.vypito % 1;

  function kresli(dt) {
    if ((faze === 'nacapani' || faze === 'vysledek') && vyprask) return Scena.nacapani(odNacapani - CONFIG.nacapani.ticho, klid);
    Scena.pokoj({
      t: cas, blizkost: obr.blizkost, dvere: obr, pije: obr.pije, prace, praceK: obr.praceK, zbyva: zbyva(), vlnky,
      tma: faze === 'nacapani' ? .88 : 0,
    }, dt);
  }

  /* ---------- ladění ?debug=1 ---------- */
  function ladeni() {
    const el = $('ladeni');
    if (!el.firstChild) {
      el.hidden = false; el.append(document.createElement('div'));
      CONFIG.noci.forEach((n, i) => { const b = document.createElement('button'); b.textContent = `${i + 1}. ${n.id}`; b.onclick = () => zacniNoc(i); el.append(b); });
    }
    if (!hra) return;
    const s = hra.segra, p = hra.poloha(), sir = 25, vys = 9, m = Array.from({ length: vys }, () => Array(sir).fill('·'));
    const dej = (x, y, z) => { m[Math.max(0, Math.min(vys - 1, Math.round(4 - y * .8)))][Math.max(0, Math.min(sir - 1, Math.round(12 + x * 1.15)))] = z; };
    for (const [id, u] of Object.entries(CONFIG.mapa.uzly)) dej(u.x, u.y, { loznice: 'L', koupelna: 'K', chodba: 'C', kuchyn: 'Y', dvereL: '|', dvereP: '|' }[id]);
    dej(0, 0, 'M'); dej(p.x, p.y, '@');
    el.firstChild.textContent = m.map(r => r.join('')).join('\n') +
      `\n@ ${s.stav} ${s.strana || ''} ${s.do ? s.z + '>' + s.do : s.uzel}\nt ${s.t.toFixed(1)}  cas ${hra.cas.toFixed(1)}  kontrol ${hra.kontrol}\nMilda ${hra.milda.rezim}  vypito ${hra.vypito.toFixed(2)}/${hra.piva}`;
  }

  /* ---------- smyčka ---------- */
  function velikost() { const r = koren.getBoundingClientRect(); Scena.velikost($('platno'), r.width, r.height, Math.min(devicePixelRatio || 1, 2)); }
  const hlidac = new ResizeObserver(velikost); hlidac.observe(koren);
  velikost();

  let minule = performance.now();
  function snimek(ted) {
    requestAnimationFrame(snimek);
    const dt = Math.min((ted - minule) / 1000, CONFIG.maxSnimek); minule = ted;
    if (stoji || dt <= 0) return;
    cas += dt;
    if (faze === 'hra') {
      hra.posun(dt);
      while (cte < hra.udalosti.length && faze === 'hra') zpracuj(hra.udalosti[cte++]);
      if (faze === 'hra') {
        if (Math.floor(hra.vypito) > dopito) { dopito = Math.floor(hra.vypito); ukazZasobu(); Zvuk.plechovka(); posledniLok = .6; }
        Zvuk.tikej(dt, hra.blizkost());
        if (hra.milda.rezim === 'pije') { if ((posledniLok -= dt) <= 0) { posledniLok = .55; Zvuk.lok(); } } else posledniLok = .12;
      }
    } else if (faze === 'nacapani' || faze === 'vysledek') posunNacapani(dt);
    if (cas > radaDo) rada('');
    pripravObraz(dt); kresli(dt);
    if (ladit) ladeni();
  }
  requestAnimationFrame(snimek);
  if (ladit) globalThis.ladici = { get hra() { return hra; }, get faze() { return faze; } };
}
