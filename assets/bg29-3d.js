/* Visualizzatore 3D della scheda BG29 v3.3 – Beltra Garage
   Modello esportato da EasyEDA (OBJ) e convertito in un file compatto: assets/bg29-v3.3.json
   WebGL2 senza librerie esterne. Se WebGL2 non è disponibile usa la riserva 2D (bg29-3d-fallback.js). */
(function () {
  const cv = document.getElementById('bg29-3d');
  if (!cv) return;
  const msg = document.getElementById('v3d-msg');
  const say = t => { if (msg) { msg.textContent = t; msg.hidden = !t; } };
  const fallback = () => {
    say('');
    ['bg29-3d', 'v3d-auto', 'v3d-top', 'v3d-reset'].forEach(id => { const e = document.getElementById(id); if (e) e.replaceWith(e.cloneNode(true)); });
    if (typeof bg29Fallback2D === 'function') bg29Fallback2D();
  };
  const gl = cv.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl || typeof DecompressionStream === 'undefined') { fallback(); return; }

  const VS = `#version 300 es
  in vec3 a_pos; in float a_col;
  uniform float ca, sa, cb, sb, kx, ky;
  out vec3 v_w; flat out int v_c;
  void main(){
    vec3 p = a_pos * 0.01;
    float x1 = p.x*ca + p.z*sa, z1 = -p.x*sa + p.z*ca;
    float y2 = p.y*cb - z1*sb, z2 = p.y*sb + z1*cb;
    v_w = p; v_c = int(a_col);
    gl_Position = vec4(x1*kx, y2*ky, -z2/200.0, 1.0);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 v_w; flat in int v_c;
  uniform vec3 u_pal[40]; uniform vec3 u_view; uniform vec3 u_light;
  out vec4 o;
  void main(){
    vec3 n = normalize(cross(dFdx(v_w), dFdy(v_w)));
    if (dot(n, u_view) < 0.0) n = -n;
    vec3 c = u_pal[v_c];
    float d = max(dot(n, u_light), 0.0);
    float h = 0.5 + 0.5*n.y;
    float s = pow(max(dot(reflect(-u_light, n), u_view), 0.0), 24.0) * 0.25;
    o = vec4(c*(0.28 + 0.22*h + 0.62*d) + s, 1.0);
  }`;
  // serigrafia: un rettangolo con trasparenza appena sopra la superficie della scheda
  const VS2 = `#version 300 es
  in vec2 a_xz; in vec2 a_uv;
  uniform float ca, sa, cb, sb, kx, ky, y0;
  out vec2 v_uv;
  void main(){
    vec3 p = vec3(a_xz.x, y0, a_xz.y);
    float x1 = p.x*ca + p.z*sa, z1 = -p.x*sa + p.z*ca;
    float y2 = p.y*cb - z1*sb, z2 = p.y*sb + z1*cb;
    v_uv = a_uv;
    gl_Position = vec4(x1*kx, y2*ky, -z2/200.0, 1.0);
  }`;
  const FS2 = `#version 300 es
  precision highp float;
  in vec2 v_uv; uniform sampler2D t; uniform float lit;
  out vec4 o;
  void main(){ vec4 c = texture(t, v_uv); o = vec4(vec3(0.93*lit), c.a); }`;
  function sh(t, src) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, 'a_pos'); gl.bindAttribLocation(prog, 1, 'a_col');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { fallback(); return; }
  let prog2 = null;
  try {
    prog2 = gl.createProgram();
    gl.attachShader(prog2, sh(gl.VERTEX_SHADER, VS2)); gl.attachShader(prog2, sh(gl.FRAGMENT_SHADER, FS2));
    gl.bindAttribLocation(prog2, 0, 'a_xz'); gl.bindAttribLocation(prog2, 1, 'a_uv');
    gl.linkProgram(prog2);
    if (!gl.getProgramParameter(prog2, gl.LINK_STATUS)) prog2 = null;
  } catch (e) { prog2 = null; }
  const U = n => gl.getUniformLocation(prog, n);
  const u = { ca: U('ca'), sa: U('sa'), cb: U('cb'), sb: U('sb'), kx: U('kx'), ky: U('ky'), pal: U('u_pal'), view: U('u_view'), light: U('u_light') };

  const START = { yaw: -0.5, pitch: 0.95, zoom: 1 };
  let yaw = START.yaw, pitch = START.pitch, zoom = START.zoom;
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let nt = 0, vaoMesh = null, ready = false, dirty = true, cw = 0, ch = 0;

  async function load() {
    say('Caricamento del modello 3D…');
    const res = await fetch(cv.dataset.model || 'assets/bg29-v3.3.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = +res.headers.get('Content-Length') || 0;
    let got = 0;
    const counter = new TransformStream({ transform(chunk, ctrl) { got += chunk.byteLength; say('Caricamento del modello 3D… ' + (total ? Math.min(100, Math.round(got / total * 100)) + '%' : Math.round(got / 1024) + ' kB')); ctrl.enqueue(chunk); } });
    const json = await new Response(res.body.pipeThrough(counter)).json();
    const bin = Uint8Array.from(atob(json.dati), c => c.charCodeAt(0));
    const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const hl = new Uint32Array(buf, 0, 1)[0];
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    let off = 4 + hl;
    const pos = new Int16Array(buf, off, head.nv * 3); off += head.nv * 6;
    const col = new Uint8Array(buf, off, head.nv); off += head.nv; off += (4 - off % 4) % 4;
    const idx = new Uint32Array(buf, off, head.nt * 3);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_BYTE, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.useProgram(prog);
    const pal = new Float32Array(120); head.palette.forEach((c, i) => { if (i < 40) pal.set(c, i * 3); });
    gl.uniform3fv(u.pal, pal);
    nt = head.nt; vaoMesh = vao; ready = true; dirty = true; say('');
    if (prog2 && cv.dataset.silk) loadSilk(cv.dataset.silk).catch(() => {});
  }

  // Serigrafia: immagine di 356,7 × 235,1 unità EasyEDA (10 mil) con origine in (4044,6; 3046,6)
  let vaoSilk = null, texSilk = null, us = null;
  async function loadSilk(url) {
    const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode();
    const k = 0.254, cx = 4222.954, cy = 3164.158, x0 = 4044.6, y0 = 3046.6, w = 356.7, h = 235.1;
    const X = u => (x0 + u - cx) * k, Z = v => (y0 + v - cy) * k;
    const q = new Float32Array([X(0), Z(0), 0, 0, X(w), Z(0), 1, 0, X(0), Z(h), 0, 1, X(w), Z(h), 1, 1]);
    vaoSilk = gl.createVertexArray(); gl.bindVertexArray(vaoSilk);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, q, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.bindVertexArray(null);
    texSilk = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texSilk);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    const G = n => gl.getUniformLocation(prog2, n);
    us = { ca: G('ca'), sa: G('sa'), cb: G('cb'), sb: G('sb'), kx: G('kx'), ky: G('ky'), y0: G('y0'), t: G('t'), lit: G('lit') };
    dirty = true;
  }

  function draw() {
    dirty = false;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!ready) return;
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    const ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch);
    const scale = Math.min(cw / 112, ch / 82) * zoom;
    gl.uniform1f(u.ca, ca); gl.uniform1f(u.sa, sa); gl.uniform1f(u.cb, cb); gl.uniform1f(u.sb, sb);
    gl.uniform1f(u.kx, scale * 2 / cw); gl.uniform1f(u.ky, scale * 2 / ch);
    gl.uniform3f(u.view, -sa * cb, sb, ca * cb);   // verso chi guarda, nelle coordinate del modello
    const l = [0.35, 0.85, 0.4], m = Math.hypot(...l);
    gl.uniform3f(u.light, l[0] / m, l[1] / m, l[2] / m);
    gl.bindVertexArray(vaoMesh);
    gl.drawElements(gl.TRIANGLES, nt * 3, gl.UNSIGNED_INT, 0);
    if (vaoSilk && us) {
      gl.useProgram(prog2); gl.bindVertexArray(vaoSilk);
      gl.uniform1f(us.ca, ca); gl.uniform1f(us.sa, sa); gl.uniform1f(us.cb, cb); gl.uniform1f(us.sb, sb);
      gl.uniform1f(us.kx, scale * 2 / cw); gl.uniform1f(us.ky, scale * 2 / ch);
      gl.uniform1f(us.y0, 2.545);   // superficie della scheda a 2,54 mm nel modello, sotto le piazzole
      gl.uniform1f(us.lit, 0.28 + 0.22 + 0.62 * (0.85 / Math.hypot(0.35, 0.85, 0.4)));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSilk); gl.uniform1i(us.t, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
  }

  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = r.width; ch = r.height;
    cv.width = Math.max(1, Math.round(cw * dpr)); cv.height = Math.max(1, Math.round(ch * dpr));
    dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(cv);

  let last = 0, live = true;
  function loop(t) {
    if (!live) return;
    if (auto && ready && last) { yaw += (t - last) * 0.00025; dirty = true; }
    last = t;
    if (dirty && cw) draw();
    requestAnimationFrame(loop);
  }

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
      if (pinch) zoom = Math.max(0.6, Math.min(4, zoom * d / pinch));
      pinch = d;
    }
    dirty = true;
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.6, Math.min(4, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); dirty = true; }, { passive: false });
  cv.addEventListener('dblclick', () => reset());
  cv.addEventListener('keydown', e => {
    const k = e.key; let used = true;
    if (k === 'ArrowLeft') yaw -= 0.15; else if (k === 'ArrowRight') yaw += 0.15;
    else if (k === 'ArrowUp') pitch = Math.min(1.5, pitch + 0.15); else if (k === 'ArrowDown') pitch = Math.max(-1.5, pitch - 0.15);
    else if (k === '+' || k === '=') zoom = Math.min(4, zoom * 1.1); else if (k === '-') zoom = Math.max(0.6, zoom * 0.9);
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

  requestAnimationFrame(loop);
  load().catch(() => { live = false; ro.disconnect(); fallback(); });
})();
