/* Visualizzatore 3D della scheda BG29 v3.3 – Beltra Garage
   Nessuna libreria esterna: proiezione ortografica su canvas 2D.
   Coordinate dei componenti in mm dall'angolo in alto a sinistra della scheda (come in EasyEDA).
   Forma, fori e modulo ESP32-S3 sono quelli reali; il resto della disposizione è semplificato. */
(function () {
  const cv = document.getElementById('bg29-3d');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = 90, D = 60, T = 1.6;            // scheda 90 × 60 × 1,6 mm
  const COL = {
    pcb: '#141614', edge: '#2a3b2a', ic: '#2c2c31', shield: '#c7cbd1', module: '#1d2230',
    jst: '#ece5cf', jstD: '#d9d0b4', usb: '#b9bec6', pas: '#c8a36a', res: '#202020',
    dip: '#1f5fbf', btn: '#2b2d31', cap: '#0f0f10', gold: '#d9b45a', lime: '#cfff00'
  };
  const parts = [];
  // b(x, y, larghezza, profondità, altezza, colore, z di partenza)
  const b = (x, y, w, d, h, c, z = 0) => parts.push({ x, y, w, d, h, c, z });

  // Modulo ESP32-S3 (WROOM): 18 × 25,5 mm, antenna verso il bordo superiore
  b(71, 0.7, 18, 25.5, 0.8, COL.module);
  b(71.5, 8.6, 17, 17.2, 2.3, COL.shield, 0.8);
  // Connettore G29 a 7 poli (passo 2 mm), verticale
  b(18, 3.2, 17.9, 4.8, 6, COL.jst);
  b(18.6, 3.9, 16.7, 3.4, 0.4, COL.jstD, 6);
  // Encoder (3 poli), display (4 poli), Thrustmaster (6 poli)
  [44, 50, 56].forEach(x => b(x, 3.2, 5, 4.3, 2.9, COL.jst));
  b(44, 12, 6, 4.3, 2.9, COL.jst);
  b(52, 12, 8, 4.3, 2.9, COL.jst);
  // Tre 74HC165 con condensatori e array di resistenze (passo 9,8 mm)
  [21.85, 31.65, 41.45].forEach(cx => {
    b(cx - 2, 16, 4, 10, 1.5, COL.ic);
    for (let i = 0; i < 8; i++) { b(cx - 3.1, 16.6 + i * 1.27, 1.1, 0.4, 0.3, COL.shield); b(cx + 2, 16.6 + i * 1.27, 1.1, 0.4, 0.3, COL.shield); }
    b(cx + 4.3 - 0.4, 18, 0.8, 1.6, 0.8, COL.pas);
    b(cx - 1.6, 12.6, 3.2, 1.6, 0.5, COL.res);
    b(cx - 1.6, 27.6, 3.2, 1.6, 0.5, COL.res);
  });
  // 24 connettori dei pulsanti (2 poli, passo 6,4 mm), centrati: 3 file da 8
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) b(9.5 + i * 6.4, 34 + r * 7.2, 4, 4.3, 2.9, COL.jst);
  // DIP switch a 3 vie, pulsanti BOOT e RESET, USB-C, regolatore e protezioni
  b(63, 32, 7.6, 5.4, 2.5, COL.dip);
  [64.2, 66.7, 69.2].forEach(x => b(x, 33.2, 1.2, 1.8, 0.6, '#ffffff', 2.5));
  b(66, 42, 5.1, 5.1, 1.5, COL.btn); b(67.3, 43.3, 2.5, 2.5, 0.6, COL.cap, 1.5);
  b(73, 42, 5.1, 5.1, 1.5, COL.btn); b(74.3, 43.3, 2.5, 2.5, 0.6, COL.cap, 1.5);
  b(72, 51.8, 9, 7.4, 3.2, COL.usb);
  b(74, 30, 3, 1.7, 1.1, COL.ic);            // regolatore
  b(78, 34, 3, 1.6, 1.1, COL.ic);            // protezione USB
  b(82, 30, 3.5, 1.6, 0.9, '#3a3a3a');        // fusibile
  // Passivi sparsi (0603)
  [[62, 20], [64, 24], [66, 20], [68, 26], [60, 27], [76, 38], [80, 40], [84, 36], [84, 44], [66, 54], [62, 50], [58, 30]].forEach(([x, y], i) => b(x, y, 1.6, 0.8, 0.5, i % 2 ? COL.res : COL.pas));

  const holes = [[3.5, 3.5], [65, 3.5], [3.5, 56.5], [86.5, 56.5]];
  const labels = [
    ['BG29 SIM-RACING', 9.5, 31.4, 2.4, 'left'],
    ['v3.3 · BELTRA GARAGE', 9.5, 58.6, 1.8, 'left'],
    ['G29', 27, 10.4, 1.8, 'center'],
    ['ENC', 51.5, 10.2, 1.5, 'center'],
    ['DISPLAY', 47, 19.6, 1.3, 'center'],
    ['TM', 56, 19.6, 1.3, 'center'],
    ['BOOT', 68.5, 49.4, 1.2, 'center'],
    ['RST', 75.5, 49.4, 1.2, 'center']
  ];

  // Facce di tutti i box
  const faces = [];
  function boxFaces(p, isPcb) {
    const x0 = p.x - W / 2, x1 = x0 + p.w, z0 = p.y - D / 2, z1 = z0 + p.d;
    const y0 = (isPcb ? 0 : T) + p.z, y1 = y0 + p.h;
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    const q = [[4, 5, 6, 7, [0, 1, 0], 'top'], [3, 2, 1, 0, [0, -1, 0], 'bottom'], [0, 1, 5, 4, [0, 0, -1]], [2, 3, 7, 6, [0, 0, 1]], [1, 2, 6, 5, [1, 0, 0]], [3, 0, 4, 7, [-1, 0, 0]]];
    return q.map(f => ({ pts: [v[f[0]], v[f[1]], v[f[2]], v[f[3]]], n: f[4], c: p.c, kind: f[5] }));
  }
  const pcbFaces = boxFaces({ x: 0, y: 0, w: W, d: D, h: T, z: 0, c: COL.pcb }, true);
  pcbFaces.forEach(f => { if (!f.kind) f.c = COL.edge; });
  parts.forEach(p => faces.push(...boxFaces(p, false)));

  // Vista
  const START = { yaw: -0.5, pitch: 0.95, zoom: 1 };
  let yaw = START.yaw, pitch = START.pitch, zoom = START.zoom, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cw = 0, ch = 0, dpr = 1, scale = 1, dirty = true;
  const L = (() => { const l = [0.35, 0.85, -0.4]; const m = Math.hypot(...l); return l.map(a => a / m); })();

  function rot(p) {
    const ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch);
    const x1 = p[0] * ca + p[2] * sa, z1 = -p[0] * sa + p[2] * ca, y = p[1];
    return [x1, y * cb - z1 * sb, y * sb + z1 * cb];
  }
  const scr = r => [cw / 2 + r[0] * scale, ch / 2 - r[1] * scale];
  function shade(hex, n) {
    const k = 0.42 + 0.58 * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    const v = parseInt(hex.slice(1), 16);
    const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(a => Math.min(255, Math.round(a * k)));
    return 'rgb(' + c.join(',') + ')';
  }
  function poly(pts, fill) {
    ctx.beginPath();
    pts.forEach((p, i) => { const s = scr(rot(p)); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); });
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function visible(f) { return rot(f.n)[2] > 0.0001; }
  function depth(f) { let z = 0; f.pts.forEach(p => { z += rot(p)[2]; }); return z / 4; }

  function topDecor() {
    const y = T + 0.01;
    // fori con anello dorato
    holes.forEach(([hx, hy]) => {
      const ring = [], hole = [];
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2;
        ring.push([hx - W / 2 + Math.cos(a) * 3, y, hy - D / 2 + Math.sin(a) * 3]);
        hole.push([hx - W / 2 + Math.cos(a) * 1.6, y + 0.01, hy - D / 2 + Math.sin(a) * 1.6]);
      }
      poly(ring, COL.gold); poly(hole, '#050505');
    });
    // piazzole dorate dei connettori dei pulsanti
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
      const x = 9.5 + i * 6.4 - W / 2, z = 34 + r * 7.2 - D / 2;
      poly([[x - 0.4, y, z + 4.4], [x + 4.4, y, z + 4.4], [x + 4.4, y, z + 5.2], [x - 0.4, y, z + 5.2]], COL.gold);
    }
    // serigrafia: trasformazione affine del piano della scheda
    const o = scr(rot([-W / 2, y, -D / 2])), u = scr(rot([1 - W / 2, y, -D / 2])), v = scr(rot([-W / 2, y, 1 - D / 2]));
    ctx.save();
    ctx.setTransform(dpr * (u[0] - o[0]), dpr * (u[1] - o[1]), dpr * (v[0] - o[0]), dpr * (v[1] - o[1]), dpr * o[0], dpr * o[1]);
    ctx.fillStyle = '#f2f2f2'; ctx.textBaseline = 'middle';
    labels.forEach(([t, x, yy, s, al]) => { ctx.font = '700 ' + s + 'px "DM Sans",sans-serif'; ctx.textAlign = al; ctx.fillText(t, x, yy); });
    ctx.fillStyle = COL.lime; ctx.fillRect(9.5, 32.9, 14, 0.35);
    ctx.restore();
  }

  function draw() {
    dirty = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    scale = Math.min(cw / 112, ch / 82) * zoom;
    const vis = faces.filter(visible).sort((a, b) => depth(a) - depth(b));
    const topSeen = rot([0, 1, 0])[2] > 0;
    const pv = pcbFaces.filter(visible);
    const paint = list => list.forEach(f => poly(f.pts, shade(f.c, f.n)));
    if (topSeen) {
      paint(pv.filter(f => f.kind !== 'top').sort((a, b) => depth(a) - depth(b)));
      paint(pv.filter(f => f.kind === 'top'));
      topDecor();
      paint(vis);
    } else {
      paint(vis);
      paint(pv.sort((a, b) => depth(a) - depth(b)));
    }
  }

  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = r.width; ch = r.height;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(cv);

  let last = 0;
  function loop(t) {
    if (auto && last) { yaw += (t - last) * 0.00025; dirty = true; }
    last = t;
    if (dirty && cw) draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Controlli: trascinamento, pizzico, rotella, tastiera
  const pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); setAuto(false); });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId);
    if (pts.size === 1) {
      yaw += (e.clientX - p[0]) * 0.01;
      pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.clientY - p[1]) * 0.01));
    }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, c] = [...pts.values()];
      const d = Math.hypot(a[0] - c[0], a[1] - c[1]);
      if (pinch) zoom = Math.max(0.6, Math.min(3, zoom * d / pinch));
      pinch = d;
    }
    dirty = true;
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.6, Math.min(3, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); dirty = true; }, { passive: false });
  cv.addEventListener('dblclick', () => reset());
  cv.addEventListener('keydown', e => {
    const k = e.key; let used = true;
    if (k === 'ArrowLeft') yaw -= 0.15; else if (k === 'ArrowRight') yaw += 0.15;
    else if (k === 'ArrowUp') pitch = Math.min(1.5, pitch + 0.15); else if (k === 'ArrowDown') pitch = Math.max(-1.5, pitch - 0.15);
    else if (k === '+' || k === '=') zoom = Math.min(3, zoom * 1.1); else if (k === '-') zoom = Math.max(0.6, zoom * 0.9);
    else used = false;
    if (used) { e.preventDefault(); setAuto(false); dirty = true; }
  });

  const bAuto = document.getElementById('v3d-auto');
  function setAuto(on) { auto = on; if (bAuto) { bAuto.setAttribute('aria-pressed', on); bAuto.textContent = on ? 'Ferma' : 'Ruota'; } }
  function reset() { yaw = START.yaw; pitch = START.pitch; zoom = START.zoom; dirty = true; }
  setAuto(auto);
  if (bAuto) bAuto.addEventListener('click', () => setAuto(!auto));
  const bTop = document.getElementById('v3d-top');
  if (bTop) bTop.addEventListener('click', () => { setAuto(false); yaw = 0; pitch = 1.5; zoom = 1; dirty = true; });
  const bRes = document.getElementById('v3d-reset');
  if (bRes) bRes.addEventListener('click', reset);
  if (document.fonts) document.fonts.ready.then(() => { dirty = true; });
})();
