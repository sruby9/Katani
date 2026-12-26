/* Čistá herní logika: žádný obraz, zvuk ani DOM. Běží v prohlížeči i v Node (testy).
   Ven mluví přes hra.udalosti, dovnitř přes hra.stiskni / hra.pust / hra.posun(dt). */
(function (g) {
  const KROK_SIMULACE = 0.01;

  function vytvorHru(CONFIG, noc, nahoda = Math.random) {
    const S = CONFIG.segra;
    const { uzly, cesty } = CONFIG.mapa;
    const mezi = ([a, b]) => a + (b - a) * nahoda();
    const cesta = (a, b) => {
      const c = cesty.find(c => (c.a === a && c.b === b) || (c.a === b && c.b === a));
      return { delka: c.delka, pres: c.pres };
    };
    const strany = {
      L: { predsin: 'chodba', dvere: 'dvereL' },
      P: { predsin: 'kuchyn', dvere: 'dvereP' },
    };

    const hra = {
      cas: 0,
      stav: 'bezi',              // bezi | nacapan | vyhra
      vypito: 0,                 // v pivech, 1.5 = půlka druhého
      piva: noc.piva,
      kontrol: 0,
      udalosti: [],
      milda: { drzi: [], rezim: 'valise', prechod: 0 }, // rezim: valise | pije | prechod | dela
      segra: {
        stav: 'CHODI', uzel: noc.start[Math.floor(nahoda() * noc.start.length)], z: null, do: null, ujeto: 0, delka: 0, pres: null,
        t: 0, cekej: noc.prvniProdleva, strana: null, kouka: 0, vidi: false,
      },
      posledni: null,            // co předcházelo kontrole – pro vysvětlení na konci
      stiskni, pust, pustVse, posun, poloha, blizkost,
    };
    const s = hra.segra, m = hra.milda;
    let konecKontroly = -Infinity;
    let doKroku = 0;

    const hlas = (typ, data) => hra.udalosti.push({ typ, cas: hra.cas, ...data });

    /* ---------- Milda ---------- */
    function stiskni(co) { pust(co); m.drzi.push(co); }
    function pust(co) { m.drzi = m.drzi.filter(x => x !== co); }
    function pustVse() { m.drzi = []; }

    function posunMildu(dt) {
      const chce = m.drzi[m.drzi.length - 1]; // platí naposled stisknuté
      if (chce === 'delam') {
        if (m.rezim !== 'prechod' && m.rezim !== 'dela') { m.rezim = 'prechod'; m.prechod = 0; hlas('zacatekPrace'); }
        else if (m.rezim === 'prechod') {
          m.prechod += dt;
          if (m.prechod >= CONFIG.prechodDoPrace) m.rezim = 'dela';
        }
      } else if (chce === 'pivo') {
        m.rezim = 'pije';
        hra.vypito += dt / CONFIG.vypitiPiva;
      } else m.rezim = 'valise';
    }

    /* ---------- Segra ---------- */
    function vyraz(kam, stav) {
      const c = cesta(s.uzel, kam);
      s.z = s.uzel; s.do = kam; s.delka = c.delka; s.pres = c.pres; s.ujeto = 0; s.stav = stav; s.t = 0;
      doKroku = 0; // první krok hned při vykročení
    }

    // Rychlost u dveří se přibrzdí tak, aby kroky zněly aspoň minKroky.
    const rychlost = () => s.stav === 'BLIZI_SE'
      ? Math.min(noc.rychlost, s.delka / (S.minKroky + 0.1)) : noc.rychlost;

    function jdi(dt) {
      s.ujeto += rychlost() * dt;
      doKroku -= rychlost() * dt;
      if (doKroku <= 0 && s.ujeto < s.delka) {
        doKroku += S.delkaKroku;
        const p = poloha();
        hlas('krok', { x: p.x, y: p.y, stav: s.stav });
      }
      if (s.ujeto < s.delka) return false;
      s.uzel = s.do; s.z = s.do = null;
      return true;
    }

    function rozhodni() {
      const strana = s.uzel === 'chodba' ? 'L' : s.uzel === 'kuchyn' ? 'P' : null;
      if (!strana) return vyraz('chodba', 'CHODI'); // z ložnice a koupelny vede jen chodba
      const klid = hra.cas - Math.max(konecKontroly, 0);
      const r = nahoda(), sance = noc.sance;
      if (hra.kontrol === 0 || klid > noc.nejdelsiKlid || r < sance.dvere) return kDverim(strana);
      if (strana === 'P' || r < sance.dvere + sance.druhaStrana) return vyraz(strana === 'L' ? 'kuchyn' : 'chodba', 'CHODI');
      vyraz(nahoda() < 0.5 ? 'loznice' : 'koupelna', 'CHODI');
    }

    function kDverim(strana) {
      const delka = cesta(s.uzel, strany[strana].dvere).delka;
      const chuze = delka / Math.min(noc.rychlost, delka / (S.minKroky + 0.1));
      const brzy = konecKontroly + S.minPauza - (hra.cas + chuze);
      if (brzy > 0) { s.cekej = brzy + nahoda() * 1.5; s.t = 0; s.rozhodnuto = strana; return; }
      s.rozhodnuto = null;
      s.strana = strana;
      hra.posledni = { strana, krokyOd: hra.cas, klika: null, otevreno: null };
      vyraz(strany[strana].dvere, 'BLIZI_SE');
      hlas('bliziSe', { strana });
    }

    function posunSegru(dt) {
      s.t += dt;
      switch (s.stav) {
        case 'CHODI':
          if (s.do) { if (jdi(dt)) { s.t = 0; s.cekej = mezi(noc.prodleva); } }
          else if (s.t >= s.cekej) s.rozhodnuto ? kDverim(s.rozhodnuto) : rozhodni();
          break;
        case 'BLIZI_SE':
          if (jdi(dt)) {
            s.stav = 'KLIKA'; s.t = 0; hra.kontrol++;
            hra.posledni.klika = hra.cas;
            hlas('klika', { strana: s.strana });
          }
          break;
        case 'KLIKA':
          if (s.t >= S.klikaDoOtevreni) {
            s.stav = 'KOUKA'; s.t = 0; s.kouka = mezi(S.kouka); s.vidi = false;
            hra.posledni.otevreno = hra.cas;
            hlas('otevreni', { strana: s.strana });
          }
          break;
        case 'KOUKA':
          if (s.t >= S.milost && !s.vidi) { s.vidi = true; hlas('vidi', { strana: s.strana }); }
          if (s.t >= s.kouka) {
            s.vidi = false; konecKontroly = hra.cas;
            hlas('zavreni', { strana: s.strana });
            vyraz(strany[s.strana].predsin, 'ODCHAZI');
          }
          break;
        case 'ODCHAZI':
          if (jdi(dt)) { s.stav = 'CHODI'; s.t = 0; s.cekej = mezi(noc.prodleva); s.strana = null; }
          break;
      }
    }

    /* ---------- Pohled ven ---------- */
    function poloha() {
      if (!s.do) return { x: uzly[s.uzel].x, y: uzly[s.uzel].y };
      const a = uzly[s.z], b = uzly[s.do], k = Math.min(1, s.ujeto / s.delka);
      if (!s.pres) return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      const c = s.pres, q = 1 - k; // oblouk za obývákem
      return { x: q * q * a.x + 2 * q * k * c.x + k * k * b.x, y: q * q * a.y + 2 * q * k * c.y + k * k * b.y };
    }

    // 0 = na druhém konci bytu, 1 = stojí ve dveřích
    function blizkost() {
      const p = poloha();
      const d = Math.min(...['dvereL', 'dvereP'].map(u => Math.hypot(p.x - uzly[u].x, p.y - uzly[u].y)));
      return Math.max(0, 1 - d / 7);
    }

    function krok(dt) {
      hra.cas += dt;
      posunMildu(dt);
      posunSegru(dt);
      if (s.vidi && m.rezim !== 'dela') {
        hra.stav = 'nacapan'; s.stav = 'NACAPALA';
        hlas('nacapan', { strana: s.strana, rezim: m.rezim });
      } else if (hra.vypito >= hra.piva) {
        hra.vypito = hra.piva; hra.stav = 'vyhra';
        hlas('vyhra');
      }
    }

    function posun(dt) {
      let zbyva = Math.min(dt, CONFIG.maxSnimek);
      while (zbyva > 1e-9 && hra.stav === 'bezi') {
        const d = Math.min(zbyva, KROK_SIMULACE);
        krok(d); zbyva -= d;
      }
    }

    return hra;
  }

  g.vytvorHru = vytvorHru;
})(globalThis);
