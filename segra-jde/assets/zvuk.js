/* Všechny zvuky generované kódem (Web Audio) + hlas segry. */
(function (g) {
  let ctx, vystup, hra, dozvuk, sum, smycky = null, nahravka = null, nahravkaOk = false;

  const ted = () => ctx.currentTime;

  function buffer(sekundy, fn) {
    const n = Math.floor(ctx.sampleRate * sekundy), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = fn(i / n);
    return b;
  }

  /* Volat jen z klepnutí – iPhone jinak zvuk nepustí. */
  function odemkni() {
    if (ctx) { ctx.resume(); return; }
    const AC = g.AudioContext || g.webkitAudioContext;
    if (!AC) return;
    try { navigator.audioSession.type = 'playback'; } catch { /* jen novější Safari */ }
    ctx = new AC();
    ctx.resume();
    vystup = ctx.createDynamicsCompressor();
    vystup.threshold.value = -10;
    vystup.connect(ctx.destination);
    hra = ctx.createGain(); hra.connect(vystup); // vše kromě leknutí; ztiší se naráz
    sum = buffer(2, () => Math.random() * 2 - 1);
    dozvuk = ctx.createConvolver();
    dozvuk.buffer = buffer(1.1, k => (Math.random() * 2 - 1) * Math.pow(1 - k, 3.5));
    dozvuk.connect(hra);
    pripravHlas();
  }

  /* ---------- stavebnice ---------- */
  function strana(x) {
    if (!ctx.createStereoPanner) return ctx.createGain();
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); return p;
  }
  function obalka(uzel, t, nabeh, hlasitost, dozniva) {
    uzel.gain.setValueAtTime(0.0001, t);
    uzel.gain.linearRampToValueAtTime(hlasitost, t + nabeh);
    uzel.gain.exponentialRampToValueAtTime(0.0001, t + nabeh + dozniva);
  }
  function ton(kam, { typ = 'sine', f, f2 = f, t = ted(), nabeh = 0.004, hl = 0.3, doba = 0.1 }) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = typ; o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + nabeh + doba);
    obalka(a, t, nabeh, hl, doba);
    o.connect(a).connect(kam); o.start(t); o.stop(t + nabeh + doba + 0.05);
    return o;
  }
  function sumeni(kam, { filtr = 'bandpass', f, f2 = f, q = 1, t = ted(), nabeh = 0.003, hl = 0.3, doba = 0.1 }) {
    const z = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain();
    z.buffer = sum; z.loop = true;
    fl.type = filtr; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + nabeh + doba);
    obalka(a, t, nabeh, hl, doba);
    z.connect(fl).connect(a).connect(kam);
    z.start(t, Math.random()); z.stop(t + nabeh + doba + 0.05);
  }

  /* ---------- segra ---------- */
  function krok(x, y) {
    if (!ctx) return;
    const d = Math.hypot(x, y);
    const hl = Math.min(1, 3.4 / d) ** 1.35;             // hlasitost
    const zdi = ctx.createBiquadFilter();                // dálka = dunivější
    zdi.type = 'lowpass'; zdi.frequency.value = 250 + 3200 * hl * hl;
    const p = strana(Math.max(-0.88, Math.min(0.88, x / 3.2))), sila = ctx.createGain(); sila.gain.value = 2.3;
    const mokre = ctx.createGain(); mokre.gain.value = 0.5 * (1 - hl) + 0.12;
    zdi.connect(sila).connect(p); p.connect(hra); p.connect(mokre).connect(dozvuk);
    const t = ted(), v = 0.92 + Math.random() * 0.16;
    ton(zdi, { f: 105 * v, f2: 46, t, hl: 0.95 * hl, doba: 0.16 });               // pata
    sumeni(zdi, { f: 700 * v, q: 0.8, t, hl: 0.5 * hl, doba: 0.06 });
    sumeni(zdi, { f: 1900 * v, q: 1.2, t: t + 0.09, hl: 0.42 * hl, doba: 0.05 }); // plácnutí pantofle
  }
  const uDveri = s => { const p = strana(s === 'L' ? -0.95 : 0.95); p.connect(hra); const m = ctx.createGain(); m.gain.value = 0.2; p.connect(m).connect(dozvuk); return p; };

  function klika(s) {
    if (!ctx) return;
    const p = uDveri(s), t = ted();
    [0, 0.13].forEach((o, i) => {
      sumeni(p, { f: 2600 - i * 900, q: 3, t: t + o, hl: 0.9, doba: 0.035 });
      ton(p, { typ: 'square', f: 1450 - i * 500, f2: 700, t: t + o, hl: 0.16, doba: 0.03 });
      ton(p, { f: 210, f2: 120, t: t + o, hl: 0.5, doba: 0.07 });
    });
  }
  function vrzani(s, nahoru) {
    if (!ctx) return;
    const p = uDveri(s), t = ted(), doba = nahoru ? 0.95 : 0.4;
    const o = ctx.createOscillator(), a = ctx.createGain(), chv = ctx.createOscillator(), chvG = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(nahoru ? 88 : 130, t);
    o.frequency.linearRampToValueAtTime(nahoru ? 165 : 85, t + doba * 0.6);
    o.frequency.linearRampToValueAtTime(nahoru ? 118 : 70, t + doba);
    chv.frequency.value = 17; chvG.gain.value = 22; chv.connect(chvG).connect(o.frequency);
    [[620, 9], [1350, 12], [2300, 10]].forEach(([f, q]) => {
      const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.connect(b).connect(a);
    });
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(0.85, t + 0.12); a.gain.linearRampToValueAtTime(0.0001, t + doba);
    a.connect(p); o.start(t); chv.start(t); o.stop(t + doba); chv.stop(t + doba);
    if (!nahoru) { ton(p, { f: 130, f2: 50, t: t + doba, hl: 0.9, doba: 0.18 }); sumeni(p, { filtr: 'lowpass', f: 900, t: t + doba, hl: 0.5, doba: 0.09 }); }
  }

  /* ---------- Milda ---------- */
  function plechovka() {
    if (!ctx) return;
    const t = ted();
    ton(hra, { typ: 'triangle', f: 2100, f2: 900, t, hl: 0.25, doba: 0.03 });
    sumeni(hra, { filtr: 'highpass', f: 3200, t: t + 0.03, hl: 0.4, doba: 0.28 });
    sumeni(hra, { filtr: 'highpass', f: 6000, t: t + 0.2, nabeh: 0.1, hl: 0.07, doba: 1.1 });
  }
  function lok() {
    if (!ctx) return;
    const t = ted(), v = 0.9 + Math.random() * 0.2;
    ton(hra, { f: 170 * v, f2: 330 * v, t, nabeh: 0.02, hl: 0.26, doba: 0.09 });
    ton(hra, { f: 120 * v, f2: 210 * v, t: t + 0.13, nabeh: 0.02, hl: 0.2, doba: 0.08 });
  }
  function vydech() {
    if (!ctx) return;
    const t = ted();
    ton(hra, { typ: 'triangle', f: 1700, f2: 1100, t, hl: 0.3, doba: 0.12 }); // prázdná plechovka na stole
    ton(hra, { typ: 'triangle', f: 1300, f2: 900, t: t + 0.1, hl: 0.16, doba: 0.1 });
    sumeni(hra, { f: 1100, f2: 420, q: 1.4, t: t + 0.5, nabeh: 0.25, hl: 0.4, doba: 1.1 });
  }

  /* ---------- pozadí: televize, hodiny, srdce ---------- */
  function spustPozadi() {
    if (!ctx || smycky) return;
    const a = ctx.createGain(); a.gain.value = 1; a.connect(hra);
    const bzuk = ctx.createOscillator(), bg = ctx.createGain();
    bzuk.type = 'sawtooth'; bzuk.frequency.value = 50; bg.gain.value = 0.012; bzuk.connect(bg).connect(a); bzuk.start();
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), sg = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = sum; s.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.9; sg.gain.value = 0.02;
    l.frequency.value = 0.23; lg.gain.value = 0.009; l.connect(lg).connect(sg.gain); // dav v televizi se vlní
    s.connect(f).connect(sg).connect(a); s.start(); l.start();
    smycky = { uzly: [bzuk, s, l], a, tik: 0, tikNahoru: false, srdce: 0.4 };
  }
  function zastavPozadi() {
    if (!smycky) return;
    smycky.uzly.forEach(u => u.stop()); smycky.a.disconnect(); smycky = null;
  }
  function tikej(dt, blizkost) {
    if (!smycky) return;
    if ((smycky.tik -= dt) <= 0) {
      smycky.tik += 1; smycky.tikNahoru = !smycky.tikNahoru;
      sumeni(hra, { f: smycky.tikNahoru ? 2900 : 2300, q: 6, hl: 0.13, doba: 0.025 });
    }
    if ((smycky.srdce -= dt) <= 0) {
      smycky.srdce = Math.max(smycky.srdce + 60 / (58 + 85 * blizkost), 0.1);
      const hl = 0.12 + 0.5 * blizkost, t = ted();
      ton(hra, { f: 62, f2: 38, t, nabeh: 0.01, hl, doba: 0.13 });
      ton(hra, { f: 52, f2: 34, t: t + 0.17, nabeh: 0.01, hl: hl * 0.7, doba: 0.12 });
    }
  }

  /* ---------- načapání ---------- */
  function umlc() { if (ctx) { hra.gain.cancelScheduledValues(ted()); hra.gain.setValueAtTime(0, ted()); } zastavPozadi(); }
  function obnov() { if (ctx) { hra.gain.cancelScheduledValues(ted()); hra.gain.setValueAtTime(1, ted()); } }
  function leknuti() {
    if (!ctx) return;
    const t = ted();
    [311, 330, 467, 495, 740, 932].forEach(f => ton(vystup, { typ: 'sawtooth', f, f2: f * 0.94, t, hl: 0.15, doba: 0.75 }));
    ton(vystup, { f: 150, f2: 36, t, hl: 1, doba: 0.6 });
    sumeni(vystup, { filtr: 'highpass', f: 1500, t, hl: 0.55, doba: 0.22 });
  }

  /* ---------- hlas ---------- */
  function pripravHlas() {
    // 1) nahrávka, pokud v assets/ je; přehrání v klepnutí ji na iPhonu odemkne
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('canplaythrough', () => { nahravkaOk = true; });
    a.addEventListener('error', () => { nahravkaOk = false; });
    a.src = 'assets/hlaska.mp3';
    a.muted = true;
    const p = a.play();
    const srovnej = () => { a.pause(); try { a.currentTime = 0; } catch { /* nenačteno */ } a.muted = false; };
    if (p) p.then(srovnej, () => { a.muted = false; }); else srovnej();
    nahravka = a;
    // 2) syntéza – také potřebuje odemknout klepnutím
    if (g.speechSynthesis) {
      speechSynthesis.getVoices();
      const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
    }
  }
  function rekni(text) {
    if (!ctx) return;
    if (nahravkaOk) { nahravka.currentTime = 0; nahravka.play().catch(() => mluv(text)); return; }
    mluv(text);
  }
  function mluv(text) {
    if (!g.speechSynthesis) return;
    const hlas = speechSynthesis.getVoices().find(v => /^cs\b|^cs[-_]/i.test(v.lang));
    if (!hlas) return; // bez českého hlasu jen text
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = hlas; u.lang = 'cs-CZ'; u.rate = 1.1; u.pitch = 1.35; u.volume = 1;
    speechSynthesis.speak(u);
  }
  function zmlkni() {
    if (g.speechSynthesis) speechSynthesis.cancel();
    if (nahravka && nahravkaOk) nahravka.pause();
  }

  g.Zvuk = {
    odemkni, krok, klika, vrzani, plechovka, lok, vydech, spustPozadi, zastavPozadi, tikej,
    umlc, obnov, leknuti, rekni, zmlkni,
    uspi: () => { if (ctx) ctx.suspend(); }, probud: () => { if (ctx) ctx.resume(); },
  };
})(globalThis);
