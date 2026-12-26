/* Kreslení na canvas. Virtuální šířka je vždy 390, výška podle displeje. */
(function (g) {
  const W = 390;
  const B = { noc: '#0c0912', zed: '#2b2036', zed2: '#33263f', podlaha: '#231826', drevo: '#4a2f2c', drevo2: '#5f3d34',
    drevoTma: '#2e1d20', lampa: '#ffb765', tv: '#8fc4e8', kuze: '#d99a78', kuzeTma: '#a96a55', teplaky: '#3c4a66', ponozka: '#cfc6b4', oci: '#fff3b8' };
  let platno, c, H, mer, pozadi, zrno, vineta, napoj;
  let vlny = [];
  const lerp = (a, b, k) => a + (b - a) * k, mez = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hladce = k => k * k * (3 - 2 * k);

  /* ---------- drobní pomocníci ---------- */
  function poly(x, body, barva) { x.beginPath(); body.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = barva; x.fill(); }
  function rr(x, a, b, w, h, r, barva) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fillStyle = barva; x.fill(); }
  function elipsa(x, a, b, rx, ry, barva, rot = 0) { x.beginPath(); x.ellipse(a, b, rx, ry, rot, 0, 7); x.fillStyle = barva; x.fill(); }
  function cara(x, body, barva, sirka) { x.beginPath(); body.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = barva; x.lineWidth = sirka; x.lineCap = x.lineJoin = 'round'; x.stroke(); }
  function zare(x, a, b, r, barva, sila) {
    const gr = x.createRadialGradient(a, b, 0, a, b, r);
    gr.addColorStop(0, barva); gr.addColorStop(1, barva.slice(0, 7) + '00');
    x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = sila; x.fillStyle = gr; x.fillRect(a - r, b - r, 2 * r, 2 * r); x.restore();
  }

  /* ---------- rozvržení ---------- */
  let R;
  function rozvrh() {
    const zem = H * 0.5;
    R = {
      zem, dvere: { y: H * 0.235, w: 84, h: zem - H * 0.235, L: 14, P: W - 98 },
      tv: { x: 148, y: zem - 112, w: 116, h: 70 }, skrin: { x: 112, y: zem - 36, w: 166, h: 44 },
      hodiny: { x: 206, y: H * 0.205 + 6 }, stul: { y: H * 0.605, y2: H * 0.715 },
    };
  }

  function velikost(canvas, sirka, vyska, dpr) {
    platno = canvas; c = canvas.getContext('2d', { alpha: false });
    canvas.width = Math.round(sirka * dpr); canvas.height = Math.round(vyska * dpr);
    mer = canvas.width / W; H = canvas.height / mer;
    rozvrh(); pripravPozadi();
  }
  function pomocne(w, h, m, fn) { const p = document.createElement('canvas'); p.width = Math.ceil(w * m); p.height = Math.ceil(h * m); const x = p.getContext('2d'); x.scale(m, m); fn(x); return p; }

  function pripravPozadi() {
    pozadi = pomocne(W, H, mer, x => {
      const { zem, tv, skrin, hodiny: ho, stul } = R;
      x.fillStyle = B.zed; x.fillRect(0, 0, W, zem);
      for (let i = 0; i < W; i += 26) { x.fillStyle = B.zed2; x.fillRect(i, 0, 13, zem); }
      const strop = x.createLinearGradient(0, 0, 0, zem); strop.addColorStop(0, '#0c0912f0'); strop.addColorStop(.45, '#0c091266'); strop.addColorStop(1, '#0c091200');
      x.fillStyle = strop; x.fillRect(0, 0, W, zem);
      rr(x, 0, zem - 9, W, 9, 0, '#1d1420');
      // podlaha a koberec
      const pod = x.createLinearGradient(0, zem, 0, H); pod.addColorStop(0, '#33222f'); pod.addColorStop(1, '#120c16');
      x.fillStyle = pod; x.fillRect(0, zem, W, H - zem);
      for (let i = -6; i <= 6; i++) cara(x, [[W / 2 + i * 44, zem], [W / 2 + i * 120, H]], '#1a111b', 1.5);
      const k1 = zem + (H - zem) * .1, k2 = zem + (H - zem) * .82;
      poly(x, [[84, k1], [306, k1], [420, k2], [-30, k2]], '#4b2230');
      poly(x, [[94, k1 + 7], [296, k1 + 7], [396, k2 - 12], [-6, k2 - 12]], '#5d2a35');
      poly(x, [[106, k1 + 14], [284, k1 + 14], [370, k2 - 24], [20, k2 - 24]], '#4b2230');
      // zárubně
      for (const s of ['L', 'P']) { const d = R.dvere; rr(x, d[s] - 8, d.y - 8, d.w + 16, d.h + 8, 2, '#1b121d'); rr(x, d[s] - 5, d.y - 5, d.w + 10, d.h + 5, 1, '#4d3535'); }
      // skříňka
      rr(x, skrin.x, skrin.y, skrin.w, skrin.h, 3, B.drevoTma); rr(x, skrin.x, skrin.y, skrin.w, 6, 2, B.drevo2);
      [0, 1].forEach(i => { rr(x, skrin.x + 6 + i * 79, skrin.y + 11, 75, 25, 2, B.drevo); elipsa(x, skrin.x + 43 + i * 79, skrin.y + 23, 3, 2, '#b98952'); });
      rr(x, skrin.x + 8, skrin.y + skrin.h, 7, 6, 0, '#150d14'); rr(x, skrin.x + skrin.w - 15, skrin.y + skrin.h, 7, 6, 0, '#150d14');
      // televize
      rr(x, tv.x + 38, tv.y + tv.h, 40, 6, 1, '#0a0810'); rr(x, tv.x - 6, tv.y - 6, tv.w + 12, tv.h + 12, 5, '#0a0810');
      // lampička
      const lx = 126, ly = skrin.y;
      rr(x, lx - 2, ly - 26, 4, 24, 1, '#8b5a3a'); elipsa(x, lx, ly - 1, 9, 3, '#8b5a3a');
      zare(x, lx, ly - 36, 150, '#ff9d45', .75); zare(x, lx, ly - 36, 46, '#ffcf8a', .8);
      poly(x, [[lx - 8, ly - 50], [lx + 8, ly - 50], [lx + 15, ly - 25], [lx - 15, ly - 25]], B.lampa);
      poly(x, [[lx - 8, ly - 50], [lx - 3, ly - 50], [lx - 6, ly - 25], [lx - 15, ly - 25]], '#ffdca3');
      // hodiny
      elipsa(x, ho.x, ho.y, 20, 20, '#150e19'); elipsa(x, ho.x, ho.y, 17, 17, '#cdbd9d');
      for (let i = 0; i < 12; i++) { const u = i * Math.PI / 6; cara(x, [[ho.x + Math.sin(u) * 13, ho.y + Math.cos(u) * 13], [ho.x + Math.sin(u) * 15, ho.y + Math.cos(u) * 15]], '#3a2a2c', 1.4); }
      cara(x, [[ho.x, ho.y], [ho.x - 4, ho.y - 8]], '#2a1c20', 2.4); cara(x, [[ho.x, ho.y], [ho.x + 11, ho.y - 5]], '#2a1c20', 1.8);
      // stolek
      const { y, y2 } = stul;
      poly(x, [[40, y2 + 16], [352, y2 + 16], [340, y2 + 60], [52, y2 + 60]], '#0c081088');
      rr(x, 48, y2, 14, 62, 1, '#24161a'); rr(x, 328, y2, 14, 62, 1, '#24161a');
      const de = x.createLinearGradient(0, y, 0, y2); de.addColorStop(0, '#74483a'); de.addColorStop(1, '#53322d');
      poly(x, [[84, y], [306, y], [356, y2], [34, y2]], de); rr(x, 34, y2, 322, 13, 1, '#38211f'); rr(x, 34, y2, 322, 2, 0, '#8c5a46');
      // miska s brambůrky, ovladač, kolečko po sklenici
      const mx = 104, my = lerp(y, y2, .42);
      elipsa(x, mx + 3, my + 9, 31, 8, '#2c1a1c99'); elipsa(x, mx, my, 29, 11, '#8f3f3a');
      [[-14, -2], [-5, -6], [6, -3], [13, -5], [0, 1], [-9, 3], [10, 3], [18, 0], [-20, 1]].forEach(([a, b], i) => elipsa(x, mx + a, my + b, 8, 4.5, i % 2 ? '#e3ab55' : '#c98a3c', i));
      x.beginPath(); x.ellipse(mx, my, 29, 11, 0, 0, Math.PI); x.lineTo(mx - 20, my + 13); x.ellipse(mx, my + 13, 20, 6, 0, Math.PI, 0, true); x.closePath(); x.fillStyle = '#7a322f'; x.fill();
      x.save(); x.translate(246, lerp(y, y2, .25)); x.rotate(.35); rr(x, -19, -4, 38, 9, 3, '#17121c'); [-12, -5, 2].forEach(a => elipsa(x, a, 0, 2, 1.4, '#6d6478')); elipsa(x, 12, 0, 2.4, 1.6, '#c4453a'); x.restore();
    });
    zrno = pomocne(160, 160, 1, x => { const d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 11; } x.putImageData(d, 0, 0); });
    vineta = pomocne(W, H, 1, x => { const gr = x.createRadialGradient(W / 2, H * .45, W * .35, W / 2, H * .47, H * .66); gr.addColorStop(0, '#06040a00'); gr.addColorStop(.7, '#06040a99'); gr.addColorStop(1, '#06040af2'); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
  }

  /* ---------- dveře a silueta ---------- */
  function silueta(x, y, vyska, o) { // x = střed, y = zem
    const v = vyska / 200;
    c.save(); c.translate(x, y); c.scale(v, v); c.fillStyle = '#08050c';
    elipsa(c, 0, -166, 15, 19, '#08050c'); elipsa(c, 0, -171, 18, 16, '#08050c'); elipsa(c, 4, -191, 10, 9, '#08050c');
    c.beginPath(); c.moveTo(-7, -150); c.quadraticCurveTo(-30, -142, -29, -120); c.lineTo(-20, -86); c.quadraticCurveTo(-27, -66, -25, -44);
    c.lineTo(-17, 0); c.lineTo(-2, 0); c.lineTo(0, -40); c.lineTo(3, 0); c.lineTo(18, 0); c.lineTo(25, -44); c.quadraticCurveTo(27, -66, 20, -86);
    c.lineTo(29, -120); c.quadraticCurveTo(30, -142, 7, -150); c.closePath(); c.fill();
    cara(c, [[-25, -134], [-45, -106], [-21, -84]], '#08050c', 11); cara(c, [[25, -134], [45, -106], [21, -84]], '#08050c', 11); // ruce v bok
    elipsa(c, -10, -1, 12, 5, '#08050c'); elipsa(c, 11, -1, 12, 5, '#08050c');
    if (o.oci > 0) {
      const p = o.pohled * 3; c.globalAlpha = o.oci;
      zare(c, p, -167, 22, '#ffe58a', .22 * o.oci);
      for (const s of [-1, 1]) { c.save(); c.translate(s * 7 + p, -165); c.rotate(-s * .32); elipsa(c, 0, 0, 5, 2.6 * o.vicka, B.oci); c.restore(); }
    }
    c.restore();
  }

  function dvere(s, d) { // d: otevreno 0..1, klika 0..1, stin 0..1, oci, pohled, vicka, postava
    const o = R.dvere, x = o[s], lev = s === 'L', ot = d.otevreno;
    c.save(); c.beginPath(); c.rect(x, o.y, o.w, o.h); c.clip();
    const gr = c.createLinearGradient(0, o.y, 0, o.y + o.h); gr.addColorStop(0, '#8d5a34'); gr.addColorStop(1, '#d49450');
    c.fillStyle = gr; c.fillRect(x, o.y, o.w, o.h);
    c.fillStyle = '#5a352755'; c.fillRect(x, o.y + o.h - 16, o.w, 16);
    if (ot > 0 && d.postava) silueta(x + o.w * (lev ? .58 : .42), R.zem + 1, o.h * .93, d);
    c.restore();
    if (ot > 0) { // kužel světla na podlaze
      const a = lev ? x + o.w * ot * .9 : x + o.w * (1 - ot * .9);
      c.save(); c.globalAlpha = .34 * ot; c.globalCompositeOperation = 'screen';
      const gl = c.createLinearGradient(0, R.zem, 0, R.zem + 110); gl.addColorStop(0, '#ffb060'); gl.addColorStop(1, '#ffb06000');
      poly(c, lev ? [[x + 14, R.zem], [x + o.w, R.zem], [a + 90, R.zem + 110], [x + 20, R.zem + 110]] : [[x, R.zem], [x + o.w - 14, R.zem], [x + o.w - 20, R.zem + 110], [a - 90, R.zem + 110]], gl);
      c.restore();
    }
    // křídlo: pant na vnější straně, otevírá se do pokoje
    const sir = o.w * (1 - .8 * ot), vys = 12 * ot, pant = lev ? x : x + o.w, kon = lev ? x + sir : x + o.w - sir, sm = lev ? 1 : -1;
    const yn = k => o.y - vys * k, yd = k => o.y + o.h - 3 + vys * k; // horní a dolní hrana podle vzdálenosti od pantu
    const px = k => pant + sm * sir * k;
    poly(c, [[pant, yn(0)], [kon, yn(1)], [kon, yd(1)], [pant, yd(0)]], ot > .05 ? '#4b2f2c' : '#593932');
    for (const [a, b] of [[.06, .44], [.5, .93]]) {
      const v = (k, f) => lerp(yn(k), yd(k), f);
      poly(c, [[px(.15), v(.15, a)], [px(.85), v(.85, a)], [px(.85), v(.85, b)], [px(.15), v(.15, b)]], '#3a2425');
      poly(c, [[px(.2), v(.2, a + .015)], [px(.8), v(.8, a + .015)], [px(.8), v(.8, b - .012)], [px(.2), v(.2, b - .012)]], '#4d312e');
    }
    // klika
    const kx = px(.88), ky = lerp(yn(.9), yd(.9), .5);
    rr(c, kx - 3, ky - 8, 6, 18, 2, '#7b5b38');
    c.save(); c.translate(kx, ky - 2); c.rotate(-sm * d.klika * .75); rr(c, lev ? -17 * (1 - .6 * ot) : -2, -2, 19 * (1 - .6 * ot), 4.5, 2, d.klika > .1 ? '#ffd98a' : '#c99a58'); c.restore();
    // světlo a stín pode dveřmi
    if (ot < .1) {
      rr(c, x + 1, R.zem - 3, o.w - 2, 3, 0, '#e39a4e');
      zare(c, x + o.w / 2, R.zem, 40, '#ff9d45', .22);
      if (d.stin > 0) { c.save(); c.globalAlpha = d.stin; [.3, .56].forEach(k => rr(c, x + o.w * k, R.zem - 4, 15, 5, 1, '#0a060c')); c.restore(); }
    }
  }

  /* ---------- televize: hokej ---------- */
  function televize(t, svit) {
    const { x, y, w, h } = R.tv;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const zaber = Math.floor(t / 3.7) % 3;
    if (zaber < 2) {
      const posun = Math.sin(t * .5) * 16, sx = x + 58 + posun, led = y + 13;
      c.fillStyle = '#27324d'; c.fillRect(x, y, w, 10); // tribuna
      for (let i = 0; i < 34; i++) rr(c, x + (i * 31 % 113), y + 1 + i * 5 % 8, 2.2, 2.2, 1, ['#8b93ad', '#b8453d', '#5a6484'][i % 3]);
      c.fillStyle = '#c3dcea'; c.fillRect(x, led, w, h);
      c.fillStyle = '#eef4f8'; c.fillRect(x, y + 9, w, 4); c.fillStyle = '#e0b23c'; c.fillRect(x, led, w, 1.5); // mantinel
      c.fillStyle = '#3566a8'; c.fillRect(sx - 36, led + 1.5, 3, h); c.fillRect(sx + 33, led + 1.5, 3, h);
      c.fillStyle = '#c4453a'; c.fillRect(sx - 1.2, led + 1.5, 2.4, h);
      c.strokeStyle = '#3566a8'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(sx, y + 42, 15, 11, 0, 0, 7); c.stroke();
      const px = sx + Math.sin(t * 1.9) * 40, py = y + 42 + Math.cos(t * 1.5) * 17; // puk
      for (let i = 0; i < 8; i++) { // hráči krouží a hokejkou míří na puk
        const a = sx - 50 + (i * 37 % 100) + Math.sin(t * 1.3 + i * 2) * 13, b = y + 23 + (i * 23 % 38) + Math.cos(t + i) * 6, m = px < a ? -1 : 1, dres = i % 2 ? '#c4312f' : '#2b5fae';
        elipsa(c, a, b + 5, 4, 1.2, '#7f9fb555'); cara(c, [[a + m, b], [a + m * 5, b + 4.6], [a + m * 7.5, b + 4.6]], '#5b3a22', 1);
        rr(c, a - 2, b - 3, 4.2, 5, 1.4, dres); rr(c, a - 1.8, b + 1.6, 3.8, 3, .6, '#1b2136'); elipsa(c, a, b - 4, 1.7, 1.6, '#f6f8fb');
      }
      elipsa(c, px, py, 1.9, 1.2, '#0c0c12');
    } else { // komentátor
      c.fillStyle = '#4d7ea8'; c.fillRect(x, y, w, h); rr(c, x + 6, y + 8, 40, 26, 1, '#6ea3cc');
      elipsa(c, x + 74, y + 70, 28, 26, '#27324d'); poly(c, [[x + 68, y + 45], [x + 80, y + 45], [x + 74, y + 66]], '#eef3fa');
      elipsa(c, x + 74, y + 33, 12, 14, '#d9a78c'); c.beginPath(); c.arc(x + 74, y + 28, 13, Math.PI, 0); c.fillStyle = '#3a2a28'; c.fill();
      elipsa(c, x + 74, y + 40, 4, 1 + Math.abs(Math.sin(t * 6)) * 2, '#6d2b2b');
    }
    rr(c, x + 5, y + h - 11, 38, 7, 1, '#10182cdd'); c.fillStyle = '#fff'; c.font = '600 6px Rubik, sans-serif'; c.fillText('CZE 0 : 0', x + 8, y + h - 5.5);
    c.fillStyle = `rgba(8,12,24,${.42 - .3 * svit})`; c.fillRect(x, y, w, h);
    c.restore();
  }

  /* ---------- Milda ---------- */
  function nohy(t) {
    const y = R.stul.y2 - 12, klid = Math.sin(t * 1.7) * 1.5;
    for (const s of [-1, 1]) {
      const fx = W / 2 + s * 27, kx = W / 2 + s * 66;
      poly(c, [[fx - 17, y + 14], [fx + 17, y + 14], [kx + 60, H + 20], [kx - 60, H + 20]], B.teplaky);
      poly(c, s < 0 ? [[fx - 17, y + 14], [fx - 10, y + 14], [kx - 34, H + 20], [kx - 60, H + 20]] : [[fx + 17, y + 14], [fx + 10, y + 14], [kx + 34, H + 20], [kx + 60, H + 20]], '#2a3450');
      const pr = k => [lerp(fx, kx, k) + s * lerp(9, 30, k), lerp(y + 14, H + 20, k)];
      cara(c, [pr(0), pr(1)], '#aab4c9', 3);
      c.save(); c.translate(fx, y + 14); c.rotate(s * (.16 + klid * .012));
      c.beginPath(); c.moveTo(-15, 6); c.quadraticCurveTo(-14, -18, -19, -36); c.bezierCurveTo(-21, -60, 21, -62, 19, -36); c.quadraticCurveTo(14, -18, 15, 6); c.closePath(); c.fillStyle = B.ponozka; c.fill();
      c.save(); c.clip(); c.fillStyle = '#9d9284'; c.fillRect(s < 0 ? -24 : 9, -62, 15, 72); c.fillStyle = '#b8453d'; c.fillRect(-24, -3, 48, 4); c.fillRect(-24, 3, 48, 3); c.restore();
      c.beginPath(); c.moveTo(-13, -53); c.quadraticCurveTo(0, -64, 13, -53); c.strokeStyle = '#efe7d6'; c.lineWidth = 2; c.stroke();
      if (s < 0) { elipsa(c, 9, -48, 8, 8.5, '#6e6256'); elipsa(c, 9, -50, 6.8, 8, B.kuze); elipsa(c, 9.5, -54, 3.8, 3, '#f1cdb6'); }
      c.restore();
    }
  }
  function obal(vyskaPlna) { // nápoj ve velikosti 60×112, střed v nule
    if (napoj.obal === 'lahev') {
      c.beginPath(); c.moveTo(-9, -72); c.lineTo(9, -72); c.lineTo(10, -44); c.quadraticCurveTo(26, -28, 26, -10); c.lineTo(26, 52); c.quadraticCurveTo(26, 58, 20, 58); c.lineTo(-20, 58); c.quadraticCurveTo(-26, 58, -26, 52); c.lineTo(-26, -10); c.quadraticCurveTo(-26, -28, -10, -44); c.closePath();
      c.fillStyle = napoj.barvaObalu; c.fill(); c.save(); c.clip(); c.fillStyle = napoj.barva; c.globalAlpha = .7; c.fillRect(-30, 58 - 105 * vyskaPlna, 60, 130); c.restore();
    } else {
      rr(c, -30, -52, 60, 106, 8, napoj.barvaObalu); rr(c, -26, -58, 52, 10, 4, '#b9b3bd'); elipsa(c, 0, -57, 25, 4.5, '#dcd8df'); elipsa(c, 0, -57, 9, 2.4, '#3a3440'); rr(c, -25, 51, 50, 7, 3, '#8f8996');
      c.fillStyle = '#ffffff38'; c.fillRect(-23, -48, 7, 98); c.fillStyle = '#00000033'; c.fillRect(15, -48, 15, 98);
    }
    rr(c, napoj.obal === 'lahev' ? -26 : -30, -18, napoj.obal === 'lahev' ? 52 : 60, 40, 0, napoj.barvaEtikety);
    c.fillStyle = '#5b2a20'; c.textAlign = 'center'; c.font = '700 23px "Grenze Gotisch", serif'; c.fillText(napoj.nazev[0].toUpperCase() + napoj.nazev.slice(1), 0, 10); c.textAlign = 'left';
  }
  function paze(x, y, u) { // předloktí z rohu dolů: x,y = zápěstí, u = směr
    c.save(); c.translate(x, y); c.rotate(u);
    poly(c, [[-15, 0], [15, 0], [24, 60], [-24, 60]], B.kuze); poly(c, [[-15, 0], [-6, 0], [-12, 60], [-24, 60]], B.kuzeTma);
    poly(c, [[-25, 48], [25, 48], [42, 260], [-42, 260]], '#6f6a74'); rr(c, -27, 46, 54, 11, 4, '#57525d'); c.restore();
  }
  function pest(x, y, u = 0, z = 1) {
    c.save(); c.translate(x, y); c.rotate(u); c.scale(z, 1);
    rr(c, -19, -16, 38, 34, 13, B.kuze); for (let i = 0; i < 4; i++) rr(c, -19 + i * 9.4, -23, 9, 22, 4.5, i % 2 ? B.kuze : '#cf8f6e'); rr(c, 13, -8, 11, 24, 5, B.kuzeTma); c.restore();
  }
  function pije(k, t, zbyva) {
    if (k <= 0) return;
    const y = lerp(H + 130, H * .665, hladce(k)), hlt = Math.sin(t * 11.4) * 1.6 * k, u = lerp(.1, -.42, hladce(k)) + hlt * .012;
    c.save(); c.translate(268, y + hlt); c.rotate(u);
    c.save(); c.rotate(-.12); paze(34, 42, -.32); c.restore();
    c.save(); c.scale(1.18, 1.18); obal(zbyva); c.restore();
    for (let i = 0; i < 4; i++) rr(c, -40, -22 + i * 16, 62 - (i % 2) * 5, 15, 7.5, i % 2 ? '#cf8f6e' : B.kuze); // prsty kolem
    rr(c, 26, -34, 17, 70, 8, B.kuzeTma); c.restore();
  }

  const prace = {
    notebook(t) {
      const y = H * .655; 
      rr(c, 88, y - 82, 214, 142, 8, '#8b8893'); rr(c, 95, y - 75, 200, 126, 3, '#dfe9f2');
      rr(c, 95, y - 75, 200, 13, 0, '#3f7d63'); for (let r = 0; r < 7; r++) for (let s = 0; s < 4; s++) { const n = r * 4 + s; if (n < (t * 5) % 40) rr(c, 100 + s * 49, y - 55 + r * 15, 20 + n * 13 % 22, 6, 1, s ? '#8fa5b8' : '#5c7388'); }
      for (let r = 0; r < 8; r++) { c.fillStyle = '#b9c8d4'; c.fillRect(95, y - 62 + r * 15, 200, 1); }
      poly(c, [[84, y + 60], [306, y + 60], [330, y + 104], [60, y + 104]], '#a7a4af'); poly(c, [[96, y + 65], [294, y + 65], [308, y + 90], [82, y + 90]], '#3b3842');
      zare(c, 195, y - 10, 170, '#8fc4e8', .22);
      paze(134, y + 98, .2); paze(256, y + 98, -.2);
      pest(138, y + 88 + Math.sin(t * 17) * 3, .2); pest(252, y + 88 + Math.cos(t * 15) * 3, -.2, -1);
    },
    pradlo(t) {
      const y = H * .7, f = (t * .75) % 1, sk = hladce(mez(f * 1.8));
      ['#5d7fa3', '#c4574c', '#d8c9a4', '#5d8a78', '#8a6aa0'].forEach((b, i) => { rr(c, 34, y + 22 - i * 15, 104, 15, 6, b); c.fillStyle = '#0003'; c.fillRect(38, y + 33 - i * 15, 96, 3); });
      c.save(); c.translate(236, y - 6); const w = lerp(1, .52, sk);
      poly(c, [[-52 * w, -52], [-20 * w, -58], [0, -48], [20 * w, -58], [52 * w, -52], [80 * w, -16], [58 * w, -2], [48 * w, -18], [48 * w, 50], [-48 * w, 50], [-48 * w, -18], [-58 * w, -2], [-80 * w, -16]], '#e6dfd0');
      poly(c, [[20 * w, -58], [52 * w, -52], [80 * w, -16], [58 * w, -2], [48 * w, -18], [48 * w, 50], [22 * w, 50]], '#bdb3a4'); c.restore();
      const a = 236 - 62 * w, b = 236 + 62 * w; paze(a - 6, y + 30, .35); paze(b + 6, y + 30, -.35); pest(a, y + 16, .3); pest(b, y + 16, -.3, -1);
    },
    vysavac(t) {
      const k = Math.sin(t * 2.6), hx = 178 + k * 66, hy = H * .6 + Math.cos(t * 2.6) * 8, rx = 268, ry = H * .8;
      cara(c, [[rx, ry], [rx + 60, ry + 20], [400, H * .72]], '#26222c', 22); cara(c, [[hx, hy], [rx, ry]], '#57535f', 15); cara(c, [[hx - 3, hy], [rx - 4, ry]], '#a29dab', 4);
      c.save(); c.translate(hx, hy); poly(c, [[-46, 4], [-26, -12], [26, -12], [46, 4], [46, 15], [-46, 15]], '#c4453a'); rr(c, -46, 11, 92, 6, 2, '#5e1f1f'); c.restore();
      const s = .74, a = lerp(hx, rx, s), b = lerp(hy, ry, s); paze(a + 12, b + 14, -.5); pest(a, b, .5);
    },
    prach(t) {
      const x = 195 + Math.sin(t * 5.2) * 92, y = lerp(R.stul.y, R.stul.y2, .62) + Math.cos(t * 5.2) * 11, k = Math.cos(t * 5.2);
      c.save(); c.translate(x, y + 6); c.transform(1, 0, k * .25, 1, 0, 0);
      poly(c, [[-42, -12], [-14, -20], [18, -16], [44, -9], [38, 15], [12, 22], [-22, 18], [-46, 10]], '#e8c34a'); poly(c, [[-46, 10], [-22, 18], [12, 22], [38, 15], [30, 8], [-20, 9]], '#b38f2a'); c.restore();
      paze(x + 10, y + 10, -.42 + x / 900); pest(x, y, -.1);
    },
  };

  /* ---------- vlnky kroků (hra bez zvuku) ---------- */
  function vlna(x, sila, typ) { vlny.push({ s: x < 0 ? -1 : 1, sila, typ, t: 0 }); }
  function kresliVlny(dt) {
    vlny = vlny.filter(v => (v.t += dt) < (v.typ === 'klika' ? .9 : .7));
    for (const v of vlny) {
      const kl = v.typ === 'klika', k = v.t / (kl ? .9 : .7), x = v.s < 0 ? 0 : W, y = H * .37;
      c.save(); c.strokeStyle = kl ? '#ffb765' : '#e9e2f2'; c.globalAlpha = (1 - k) * (kl ? .95 : .12 + .7 * v.sila);
      for (let i = 0; i < (kl ? 3 : 2); i++) { const r = (kl ? 34 : 16 + 18 * v.sila) + k * 30 - i * 11; if (r > 2) { c.lineWidth = (kl ? 5 : 1.5 + 3 * v.sila) - i; c.beginPath(); c.ellipse(x, y, r * .62, r * 1.5, 0, 0, 7); c.stroke(); } }
      c.restore();
    }
  }

  /* ---------- celý pokoj ---------- */
  let fazeTv = 0;
  function pokoj(o, dt) {
    /* o: t, blizkost, dvere:{L,P}, pije, prace, praceK, zbyva, vlnky, tma */
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pozadi, 0, 0); c.setTransform(mer, 0, 0, mer, 0, 0);
    fazeTv += dt * lerp(1, .3, o.blizkost); // když se segra blíží, televize zpomalí
    const f = fazeTv, svit = mez(.62 + .2 * Math.sin(f * 2.1) + .13 * Math.sin(f * 4.7 + 1) + .08 * Math.sin(f * 7.3));
    televize(f, svit);
    const ho = R.hodiny, u = Math.floor(o.t) * Math.PI / 30; cara(c, [[ho.x, ho.y], [ho.x + Math.sin(u) * 14, ho.y - Math.cos(u) * 14]], '#b8453d', 1); elipsa(c, ho.x, ho.y, 1.8, 1.8, '#2a1c20');
    dvere('L', o.dvere.L); dvere('P', o.dvere.P);
    zare(c, R.tv.x + 58, R.tv.y + 40, 250, B.tv, .16 + .3 * svit);
    // nápoj na stolku, když ho Milda nedrží
    const nx = 290, ny = lerp(R.stul.y, R.stul.y2, .3), schovano = Math.max(o.pije, o.praceK);
    if (schovano < .5) { elipsa(c, nx + 4, ny + 16, 15, 4, '#1d101488'); c.save(); c.translate(nx, ny - 8); c.scale(.42, .42); obal(o.zbyva); c.restore(); }
    nohy(o.t);
    pije(o.pije, o.t, o.zbyva);
    if (o.praceK > 0 && o.prace) { c.save(); c.translate(0, (1 - hladce(o.praceK)) * H * .5); prace[o.prace](o.t); c.restore(); }
    c.fillStyle = `rgba(6,4,10,${.05 + .24 * o.blizkost})`; c.fillRect(0, 0, W, H);
    c.drawImage(vineta, 0, 0, W, H);
    if (o.vlnky) kresliVlny(dt); else vlny = [];
    zrneni(o.t);
    if (o.tma > 0) { c.fillStyle = `rgba(4,2,6,${o.tma})`; c.fillRect(0, 0, W, H); }
  }
  function zrneni(t) { const n = Math.floor(t * 12), a = n * 53 % 160, b = n * 97 % 160; for (let x = -a; x < W; x += 160) for (let y = -b; y < H; y += 160) c.drawImage(zrno, x, y); }

  /* ---------- načapání přes celou obrazovku ---------- */
  function nacapani(t, klid) { // t od rozsvícení
    c.setTransform(mer, 0, 0, mer, 0, 0);
    const skok = klid ? 1 : 1 + .28 * Math.pow(Math.max(0, 1 - t / .16), 2), tres = klid ? 0 : 13 * Math.exp(-t * 5);
    const dx = Math.sin(t * 71) * tres, dy = Math.cos(t * 83) * tres, rve = t < 2.6 ? .5 + .5 * Math.abs(Math.sin(t * 9)) : .25;
    c.fillStyle = '#e8a04a'; c.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * .47;
    for (let i = 0; i < 18; i++) { const u = i * Math.PI / 9 + .1; poly(c, [[cx, cy], [cx + Math.cos(u) * 900, cy + Math.sin(u) * 900], [cx + Math.cos(u + .17) * 900, cy + Math.sin(u + .17) * 900]], '#f4bd68'); }
    zare(c, cx, cy, 300, '#fff0c0', .6);
    c.save(); c.translate(cx + dx, H * .47 + dy); const z = 1.02 * skok; c.scale(z, z); segra(t, rve); c.restore();
  }
  function segra(t, rve) { // [0,0] = střed obličeje
    const V = '#241019', kuze = '#efb394', stin = '#cf8268', vlas = '#7c2330', vlasT = '#561624', svetr = '#1f6f78', svetrT = '#14505a', ruk = '#f2c62e', rukT = '#c5941a';
    const kyv = Math.sin(t * 9) * (t < 2.6 ? .035 : .008);
    // ruce v bok
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1);
      cara(c, [[88, 148], [166, 238], [92, 318]], V, 66); cara(c, [[88, 148], [166, 238]], s < 0 ? svetr : svetrT, 56); cara(c, [[166, 238], [128, 280]], s < 0 ? svetr : svetrT, 56);
      cara(c, [[134, 272], [92, 318]], V, 56); cara(c, [[130, 276], [92, 318]], ruk, 46); cara(c, [[148, 262], [118, 236]], V, 14); cara(c, [[150, 288], [116, 252]], ruk, 13);
      c.restore();
    }
    // trup
    const trup = new Path2D(); trup.moveTo(-34, 78); trup.bezierCurveTo(-80, 92, -122, 108, -116, 170); trup.lineTo(-82, 300); trup.lineTo(-100, 620); trup.lineTo(100, 620); trup.lineTo(82, 300); trup.lineTo(116, 170); trup.bezierCurveTo(122, 108, 80, 92, 34, 78); trup.closePath();
    c.fillStyle = svetr; c.fill(trup); c.save(); c.clip(trup); poly(c, [[34, 60], [140, 60], [140, 640], [58, 640], [48, 300]], svetrT);
    c.fillStyle = '#e9ddc4'; c.fillRect(-140, 190, 280, 13); c.fillRect(-140, 212, 280, 5); c.restore(); c.strokeStyle = V; c.lineWidth = 6; c.stroke(trup);
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); rr(c, 52, 296, 52, 44, 18, V); rr(c, 56, 300, 45, 36, 15, s < 0 ? ruk : rukT); [0, 1, 2].forEach(i => cara(c, [[60, 309 + i * 10], [84, 309 + i * 10]], '#8a6410', 2.5)); c.restore(); }
    // krk
    poly(c, [[-30, 56], [30, 56], [38, 92], [0, 116], [-38, 92]], stin); cara(c, [[-38, 90], [0, 116], [38, 90]], V, 6);
    c.save(); c.rotate(kyv);
    // vlasy a drdol
    elipsa(c, 8, -130, 47, 42, V); elipsa(c, 8, -130, 41, 36, vlas); cara(c, [[-16, -146], [8, -120], [34, -142]], vlasT, 5); cara(c, [[-20, -124], [4, -106]], vlasT, 5);
    [[-26, -152, -48, -176], [38, -156, 60, -178], [10, -166, 16, -196]].forEach(([a, b, d, e]) => { cara(c, [[a, b], [d, e]], V, 11); cara(c, [[a, b], [d, e]], vlas, 5); });
    elipsa(c, 0, -26, 98, 90, V); elipsa(c, 0, -26, 92, 84, vlas);
    // obličej
    const tvar = new Path2D(); tvar.moveTo(-76, -40); tvar.bezierCurveTo(-80, 30, -56, 88 + rve * 10, 0, 92 + rve * 12); tvar.bezierCurveTo(56, 88 + rve * 10, 80, 30, 76, -40); tvar.bezierCurveTo(60, -92, -60, -92, -76, -40); tvar.closePath();
    c.fillStyle = kuze; c.fill(tvar); c.save(); c.clip(tvar); c.beginPath(); c.moveTo(46, -90); c.quadraticCurveTo(74, 20, 10, 110); c.lineTo(110, 110); c.lineTo(110, -90); c.fillStyle = stin; c.globalAlpha = .55; c.fill(); c.globalAlpha = .5;
    elipsa(c, -52, 26, 20, 14, '#e0604c'); elipsa(c, 52, 26, 20, 14, '#e0604c'); c.restore(); c.strokeStyle = V; c.lineWidth = 6; c.stroke(tvar);
    // ofina
    c.beginPath(); c.moveTo(-84, -20); c.bezierCurveTo(-80, -96, -20, -112, 6, -96); c.bezierCurveTo(50, -112, 84, -80, 84, -20); c.bezierCurveTo(70, -56, 40, -70, 10, -74); c.bezierCurveTo(-30, -72, -66, -58, -84, -20); c.fillStyle = vlas; c.fill();
    cara(c, [[6, -96], [10, -74]], vlasT, 4); cara(c, [[-80, -14], [-92, 24], [-84, 40]], vlas, 7); cara(c, [[82, -14], [95, 20], [88, 44]], vlasT, 7);
    // oči a obočí
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1); elipsa(c, 34, -10, 25, 23, V); elipsa(c, 34, -10, 20, 18, '#fffdf2'); c.restore();
      elipsa(c, s * 32, -5, 5.5, 5.5, V); cara(c, [[s * 10, -22], [s * 68, -48]], V, 15); cara(c, [[s * 20, 17], [s * 44, 19]], stin, 4);
    }
    cara(c, [[-6, -32], [-3, -20]], V, 4); cara(c, [[6, -32], [3, -20]], V, 4);
    cara(c, [[-3, 4], [-9, 22], [5, 24]], V, 5);
    // pusa
    const oh = 14 + rve * 22; const pusa = new Path2D(); pusa.moveTo(-36, 42); pusa.quadraticCurveTo(0, 30, 36, 42); pusa.quadraticCurveTo(38, 46 + oh, 0, 48 + oh); pusa.quadraticCurveTo(-38, 46 + oh, -36, 42); pusa.closePath();
    c.fillStyle = '#5d1020'; c.fill(pusa); c.save(); c.clip(pusa); c.fillStyle = '#fffdf2'; c.fillRect(-40, 30, 80, 17); elipsa(c, 0, 52 + oh, 21, 13, '#df5a5a'); c.restore(); c.strokeStyle = V; c.lineWidth = 6; c.stroke(pusa);
    // náušnice
    [-1, 1].forEach(s => { elipsa(c, s * 80, 34 + Math.sin(t * 13 + s) * 2, 7, 7, V); elipsa(c, s * 80, 34 + Math.sin(t * 13 + s) * 2, 4, 4, ruk); });
    c.restore();
  }

  g.Scena = { velikost, pokoj, nacapani, vlna, nastavNapoj: n => { napoj = n; }, prace: Object.keys(prace) };
})(globalThis);
