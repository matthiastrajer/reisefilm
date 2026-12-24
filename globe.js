// Globus-Renderer: WebGL2 zeichnet die Erde, ein 2D-Canvas alles darüber.
// Alles hängt nur von der Zeit t ab, damit Vorschau und Export identisch sind.
const Globe = (() => {
  const D = Math.PI / 180, { sin, cos, sqrt, min, max, hypot, PI, atan2, asin, acos, tan, abs } = Math;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const norm = a => mul(a, 1 / (hypot(a[0], a[1], a[2]) || 1));
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const vec = (lat, lon) => [cos(lat * D) * sin(lon * D), sin(lat * D), cos(lat * D) * cos(lon * D)];
  const angle = (a, b) => acos(clamp(dot(a, b), -1, 1));
  const slerp = (a, b, s) => {
    const w = angle(a, b);
    if (w < 1e-6) return a;
    const k = 1 / sin(w);
    return norm(add(mul(a, sin((1 - s) * w) * k), b, sin(s * w) * k));
  };

  // ---------- kompakte Polylinien lesen (0,01 Grad) ----------
  function decode(str) {
    const out = []; let i = 0, x = 0, y = 0;
    const next = () => { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
    while (i < str.length) { y += next(); x += next(); out.push([x / 100, y / 100]); }
    return out;
  }
  function ring(str) {
    const p = decode(str).map(q => vec(q[1], q[0]));
    let c = [0, 0, 0]; for (const v of p) c = add(c, v);
    c = norm(c); let r = 0; for (const v of p) r = max(r, angle(c, v));
    return { p, c, r };
  }

  // ---------- WebGL ----------
  const VS = `#version 300 es
  in vec2 a; out vec2 q; void main(){ q=a; gl_Position=vec4(a,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 q; out vec4 o;
  uniform sampler2D tex; uniform vec3 C,X,U,F; uniform vec2 T; uniform float shift, night;
  const float PI=3.14159265;
  void main(){
    vec3 d=normalize(F+q.x*T.x*X+(q.y+shift)*T.y*U);
    float b=dot(C,d), cc=dot(C,C)-1., disc=b*b-cc;
    float h=length(cross(C,d))-1.;              // Abstand des Sehstrahls zum Erdrand
    float t=-b-sqrt(max(disc,0.));
    vec3 p=normalize(C+t*d);
    vec3 dx=dFdx(p), dy=dFdy(p);
    float k=max(p.x*p.x+p.z*p.z,1e-5);
    vec2 uv=vec2(atan(p.x,p.z)/(2.*PI)+.5,.5-asin(clamp(p.y,-1.,1.))/PI);
    vec2 gx=vec2((p.z*dx.x-p.x*dx.z)/k/(2.*PI),-dx.y/sqrt(k)/PI), gy=vec2((p.z*dy.x-p.x*dy.z)/k/(2.*PI),-dy.y/sqrt(k)/PI);
    vec3 col=textureGrad(tex,uv,clamp(gx,-.05,.05),clamp(gy,-.05,.05)).rgb;
    float ndv=clamp(dot(p,-d),0.,1.);
    vec3 L=normalize(-F*.75+U*.45-X*.5);
    float light=.80+.30*max(dot(p,L),0.);
    col*=mix(light,1.,night);
    float haze=pow(1.-ndv,2.6);
    vec3 air=mix(vec3(.46,.66,.92),vec3(.16,.30,.58),night);
    col=mix(col,air,haze*.66);
    float s=clamp(q.y*.5+.5,0.,1.);
    vec3 space=mix(vec3(.018,.027,.052),vec3(.008,.011,.022),s);
    float hh=max(h,0.), far=length(C);
    space+=air*(.55*exp(-hh*130./max(far-1.,.5))+.10*exp(-hh*11.));
    float aa=fwidth(h)*1.1+1e-6;
    float in_=1.-smoothstep(-aa,aa,h);
    if(b>0.) in_=0.;
    o=vec4(mix(space,col,in_),1.);
  }`;

  class Earth {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('WebGL2 fehlt');
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = this.p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
      this.u = {}; for (const n of ['C', 'X', 'U', 'F', 'T', 'shift', 'night']) this.u[n] = gl.getUniformLocation(p, n);
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      this.tex = {};
    }
    params() {
      const gl = this.gl, T = gl.TEXTURE_2D;
      gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (this.aniso) gl.texParameteri(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    static img(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Bild fehlt: ' + src)); i.src = src; }); }
    async load(name, src) {
      const i = await Earth.img(src), gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, i); this.params(); gl.generateMipmap(gl.TEXTURE_2D);
      this.tex[name] = t;
    }
    // 8K-Karte kachelweise laden: hält den Speicherbedarf am Handy klein
    async loadTiles(name, src, onStep) {
      const gl = this.gl; if (this.maxTex < 8192) return false;
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 14, gl.RGB8, 8192, 4096); this.params();
      let n = 0;
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        const i = await Earth.img(src(r, c));
        gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, c * 2048, r * 2048, gl.RGB, gl.UNSIGNED_BYTE, i);
        onStep?.(++n, 8);
      }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.isContextLost() || gl.getError()) { gl.deleteTexture(t); return false; }
      if (this.tex[name]) gl.deleteTexture(this.tex[name]);
      this.tex[name] = t; return true;
    }
    draw(cam, w, h, look) {
      const gl = this.gl, c = this.canvas;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      gl.viewport(0, 0, w, h);
      const t = this.tex[look] || this.tex.day; if (!t) return;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform3fv(this.u.C, cam.C); gl.uniform3fv(this.u.X, cam.X); gl.uniform3fv(this.u.U, cam.U); gl.uniform3fv(this.u.F, cam.F);
      gl.uniform2f(this.u.T, cam.tx, cam.ty); gl.uniform1f(this.u.shift, cam.shift); gl.uniform1f(this.u.night, this.tex[look] && look === 'night' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  // ---------- Kamera ----------
  function camera(foc, d, tilt, w, h) {
    const lat = asin(clamp(foc[1], -1, 1)), lon = atan2(foc[0], foc[2]);
    const E = [cos(lon), 0, -sin(lon)], N = [-sin(lat) * sin(lon), cos(lat), -sin(lat) * cos(lon)];
    const C = add(mul(foc, 1 + d * cos(tilt)), N, -d * sin(tilt));
    const F = norm(add(foc, C, -1)), U = cross(E, F);
    const small = tan((w > h ? 16 : 13) * D), a = w / h;
    const tx = a > 1 ? small * a : small, ty = a > 1 ? small : small / a;
    return { C, F, X: E, U, tx, ty, shift: .11 * clamp((4.2 - d) / 2), w, h, d, len: hypot(...C) };
  }
  function project(c, P) {
    const v = add(P, c.C, -1), z = dot(v, c.F);
    return [(dot(v, c.X) / z / c.tx * .5 + .5) * c.w, (.5 - (dot(v, c.U) / z / c.ty - c.shift) * .5) * c.h, z];
  }
  const facing = (c, P) => dot(P, c.C) > 1;                       // Punkt auf der Oberfläche sichtbar?
  function occluded(c, P) {                                       // Punkt über der Oberfläche verdeckt?
    const v = add(P, c.C, -1), t = -dot(c.C, v) / dot(v, v);
    if (t <= 0 || t >= 1) return false;
    const q = add(c.C, v, t); return dot(q, q) < .9995;
  }
  const tiltFor = d => { const k = [[.4, 49], [1.7, 35], [2.6, 25], [5, 6], [6, 0]]; for (let i = 1; i < k.length; i++) if (d <= k[i][0]) return lerp(k[i - 1][1], k[i][1], clamp((d - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))) * D; return 0; };

  // ---------- Straßen- und Bahnrouten ----------
  const nets = {};
  async function net(kind) { return nets[kind] ??= fetch(kind + '.json').then(r => r.json()).then(a => a.map(decode)); }
  const cache = new Map();
  async function groundPath(kind, a, b) {
    const key = [kind, a.lat, a.lon, b.lat, b.lon].join();
    if (cache.has(key)) return cache.get(key);
    let res = null;
    try { res = search(await net(kind), a, b); } catch (e) { console.warn(e); }
    cache.set(key, res); return res;
  }
  // A* auf einem Raster, in das alle Straßen eingezeichnet sind; abseits kostet viel
  function search(lines, a, b) {
    const span = max(abs(a.lat - b.lat), abs(a.lon - b.lon)); if (span > 70 || span < .03) return null;
    const m = clamp(span * .3, .6, 5), x0 = min(a.lon, b.lon) - m, x1 = max(a.lon, b.lon) + m, y0 = min(a.lat, b.lat) - m, y1 = max(a.lat, b.lat) + m;
    let cs = .02; while ((x1 - x0) * (y1 - y0) / cs / cs > 2.2e6) cs *= 1.5;
    const W = Math.ceil((x1 - x0) / cs) + 1, H = Math.ceil((y1 - y0) / cs) + 1, road = new Uint8Array(W * H);
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i];
      if (max(ax, bx) < x0 || min(ax, bx) > x1 || max(ay, by) < y0 || min(ay, by) > y1) continue;
      const n = Math.ceil(max(abs(bx - ax), abs(by - ay)) / cs * 1.5) + 1;
      for (let k = 0; k <= n; k++) { const x = Math.round((lerp(ax, bx, k / n) - x0) / cs), y = Math.round((lerp(ay, by, k / n) - y0) / cs); if (x >= 0 && y >= 0 && x < W && y < H) road[y * W + x] = 1; }
    }
    const cell = p => Math.round((p.lat - y0) / cs) * W + Math.round((p.lon - x0) / cs);
    const S = cell(a), G = cell(b), gx = G % W, gy = (G / W) | 0, cx = cos((a.lat + b.lat) / 2 * D);
    const g = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H);
    const hq = [], hk = [];                                       // binärer Heap
    const push = (n, k) => { let i = hq.length; hq.push(n); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hq[i] = hq[p]; hk[i] = hk[p]; i = p; } hq[i] = n; hk[i] = k; };
    const pop = () => { const r = hq[0], n = hq.pop(), k = hk.pop(), L = hq.length; if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hq[i] = hq[c]; hk[i] = hk[c]; i = c; } hq[i] = n; hk[i] = k; } return r; };
    const est = i => hypot((i % W - gx) * cx, ((i / W) | 0) - gy);
    g[S] = 0; push(S, est(S));
    while (hq.length) {
      const i = pop(); if (done[i]) continue; done[i] = 1; if (i === G) break;
      const x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (done[j]) continue;
        const c = g[i] + hypot(dx * cx, dy) * (road[j] ? 1 : 14);
        if (c < g[j]) { g[j] = c; from[j] = i; push(j, c + est(j)); }
      }
    }
    if (from[G] < 0) return null;
    let pts = [], off = 0; for (let i = G; i >= 0; i = from[i]) { if (!road[i]) off++; pts.push([x0 + (i % W) * cs, y0 + ((i / W) | 0) * cs]); }
    if (off / pts.length > .4) return null;
    pts.reverse(); pts[0] = [a.lon, a.lat]; pts[pts.length - 1] = [b.lon, b.lat];
    for (let r = 0; r < 3; r++) pts = pts.map((p, i) => i && i < pts.length - 1 ? [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4] : p);
    return pts.map(p => vec(p[1], p[0]));
  }
  function resample(p, n) {
    const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + angle(p[i - 1], p[i]));
    const T = L[L.length - 1], out = []; let j = 1;
    for (let i = 0; i <= n; i++) { const t = T * i / n; while (j < p.length - 1 && L[j] < t) j++; const k = (t - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push(norm(add(mul(p[j - 1], 1 - k), p[j], k))); }
    return { pts: out, len: T };
  }

  // ---------- Film aufbauen ----------
  const KM = 6371;
  async function buildFilm(s, media) {
    const st = s.stops.map(p => ({ ...p, v: vec(p.lat, p.lon) })), legs = [], pairs = {};
    for (let i = 1; i < st.length; i++) {
      const A = st[i - 1], B = st[i], mode = B.mode || 'plane', a = angle(A.v, B.v);
      const k = pairs[[A.v, B.v].map(v => v.map(x => x.toFixed(2)).join()).sort().join('|')] ??= { n: 0 }, rep = k.n++;
      let pts, len = a, H = 0;
      if (mode === 'plane') {
        H = min(.17 * a, .30) * (1 + .22 * (rep >> 1));
        const side = norm(cross(A.v, B.v)), n = max(32, Math.round(a * 90));
        pts = []; for (let j = 0; j <= n; j++) { const q = j / n, w = sin(PI * q); pts.push(mul(norm(add(slerp(A.v, B.v, q), side, w * a * (.035 + .03 * (rep >> 1)))), 1 + H * (1 - (2 * q - 1) ** 2))); }
      } else {
        const g = B.path ? [A.v, ...decode(B.path).slice(1, -1).map(p => vec(p[1], p[0])), B.v] : mode === 'car' ? await groundPath('roads', A, B) : mode === 'train' ? await groundPath('rails', A, B) : null;
        const r = g && g.length > 2 ? resample(g, 240) : null;
        if (r) { pts = r.pts; len = r.len; } else { const n = 60; pts = []; for (let j = 0; j <= n; j++) pts.push(slerp(A.v, B.v, j / n)); }
        pts = pts.map(p => mul(p, 1.0006));
      }
      legs.push({ A, B, mode, a, len, pts, d: clamp(.24 + 2.15 * a ** .82, .4, 2.75) });
    }
    const n = legs.length, stopD = st.map((_, i) => { const p = legs[i - 1]?.d, q = legs[i]?.d; if (p == null && q == null) return 1.2; return p == null ? q : q == null ? p : min(p, q) * .82 + max(p, q) * .18; });
    let c = [0, 0, 0]; for (const p of st) c = add(c, p.v); c = hypot(...c) < .05 ? st[0]?.v || vec(30, 10) : norm(c);
    let spread = 0; for (const p of st) spread = max(spread, angle(c, p.v));
    const intro = media ? s.clip : 0, open = media ? 1.4 : (s.title ? 2.6 : 1.7);
    const film = { st, legs, stopD, c, endD: clamp(spread * 4.4 + .5, 1.3, 5.2), intro, open, title: s.title, handle: s.handle, stats: s.stats, color: s.color, look: s.look, media };
    let t = intro + open; for (const l of legs) { l.t0 = t; l.dur = s.tempo * (.8 + .5 * min(l.a / 1.2, 1)); l.hold = s.tempo * .26; t += l.dur + l.hold; }
    film.t1 = t; film.dur = st.length ? t + (n ? 3.4 : 1.2) : intro + 3;
    const ccs = new Set(st.map(p => p.cc)); film.km = legs.reduce((x, l) => x + l.len * KM, 0); film.countries = ccs.size; film.ccs = [...ccs];
    return film;
  }

  // Zustand der Szene zum Zeitpunkt t
  function sceneAt(f, t) {
    const o = { leg: -1, s: 0, foc: f.c, d: 5.2, end: 0, at: -1, since: 0 };
    if (!f.st.length) { o.foc = vec(28, 12 + t * 14); return o; }
    const a = t - f.intro;
    if (a < f.open || !f.legs.length) {
      const k = ease((a - f.open * .18) / (f.open * .82)), S = f.st[0], lat = asin(S.v[1]) / D, lon = atan2(S.v[0], S.v[2]) / D;
      o.foc = vec(lerp(lat * .45, lat, k), lon - 42 * (1 - k)); o.d = Math.exp(lerp(Math.log(5.2), Math.log(f.stopD[0]), k)); o.at = k > .72 ? 0 : -1; o.since = a - f.open * .8; return o;
    }
    let i = f.legs.length - 1; while (i > 0 && t < f.legs[i].t0) i--;
    const l = f.legs[i], s = clamp((t - l.t0) / l.dur); o.leg = i; o.s = s < .5 ? 2 * s * s : 1 - 2 * (1 - s) ** 2; o.raw = s;
    const e = ease(s), pos = lerp(o.s, e, .35), idx = pos * (l.pts.length - 1), j = min(l.pts.length - 2, idx | 0);
    let foc = norm(add(mul(l.pts[j], 1 - (idx - j)), l.pts[j + 1], idx - j));
    foc = norm([foc[0], clamp(foc[1], -.93, .93), foc[2]]);
    o.foc = foc; const dA = f.stopD[i], dB = f.stopD[i + 1];
    o.d = lerp(dA, dB, e) + max(0, l.d - max(dA, dB) * .5 - min(dA, dB) * .5) * max(0, sin(PI * e)) ** 1.2;
    if (s >= 1) { o.at = i + 1; o.since = t - l.t0 - l.dur; }
    if (t > f.t1) { const k = ease((t - f.t1) / 1.7); o.end = k; o.foc = norm(slerp(f.st[i + 1].v, f.c, k)); o.d = Math.exp(lerp(Math.log(dB), Math.log(f.endD), k)); }
    return o;
  }

  // ---------- Zeichnen ----------
  const MODEL = (() => {                                         // Fahrzeuge: Grund- und Deckfläche je Körper
    const box = (x, y0, y1, z0, z1, c, ix = 0, iy0 = 0, iy1 = iy0) => ({ lo: [[-x, y0, z0], [x, y0, z0], [x, y1, z0], [-x, y1, z0]], hi: [[-x + ix, y0 + iy0, z1], [x - ix, y0 + iy0, z1], [x - ix, y1 - iy1, z1], [-x + ix, y1 - iy1, z1]], c });
    return {
      car: [box(.40, -.86, .86, .08, .42, [244, 247, 250], .03, .03), box(.36, -.62, .34, .42, .74, [52, 66, 84], .07, .14, .26), box(.28, -.46, .06, .74, .76, [250, 252, 255])],
      train: [-1.75, -.55, .65].flatMap((y, i) => [box(.34, y, y + 1.12, .06, .62, i === 2 ? [226, 60, 40] : [240, 244, 248], .05, 0, i === 2 ? .3 : 0), box(.24, y + .1, y + .95, .62, .66, [150, 162, 176], 0, 0, i === 2 ? .2 : 0)]),
      ship: [{ lo: [[-.3, -.95, 0], [.3, -.95, 0], [.34, .3, 0], [0, 1.1, 0], [-.34, .3, 0]], hi: [[-.38, -1, .34], [.38, -1, .34], [.42, .35, .34], [0, 1.25, .34], [-.42, .35, .34]], c: [32, 62, 104] }, box(.26, -.7, .3, .34, .62, [246, 248, 250], .02, .03), box(.12, -.38, -.1, .62, .95, [226, 60, 40], .02)]
    };
  })();
  const PLANE = [[0, 1.05], [.075, .9], [.1, .62], [.1, .36], [.98, -.2], [.98, -.38], [.1, -.12], [.075, -.62], [.38, -.86], [.38, -1], [0, -.9]];
  const PLANE_ALL = PLANE.concat(PLANE.slice(1, -1).reverse().map(p => [-p[0], p[1]]));
  let flags = null, order = '';

  function path(g, c, r) { // Länderfläche mit sauberem Abschluss am Horizont
    const cl = c.len, hh = 1 / cl, hr = sqrt(1 - hh * hh), n = mul(c.C, 1 / cl), P = r.p, eps = .03, out = [];
    let prev = null, pz = 0;
    for (let i = 0; i <= P.length; i++) {
      let p = P[i % P.length];
      if (!facing(c, p)) { const w = norm(add(p, n, -dot(p, n))); p = add(mul(n, hh), w, hr); }
      const z = dot(add(p, c.C, -1), c.F);
      if (prev && (z > eps) !== (pz > eps)) { const k = (eps - pz) / (z - pz); out.push(add(mul(prev, 1 - k), p, k)); }
      if (z > eps) out.push(p); prev = p; pz = z;
    }
    if (out.length < 3) return;
    out.forEach((p, i) => { const q = project(c, p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath();
  }
  function lines(g, c, pts) {
    let pen = false; const lim = 1 + .07 * (c.len - 1);          // knapp vor dem Horizont aufhören
    for (const p of pts) { if (dot(p, c.C) > lim) { const q = project(c, p); if (q[2] > .03) { pen ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); pen = true; continue; } } pen = false; }
  }
  const near = (c, r) => dot(r.c, mul(c.C, 1 / c.len)) > cos(min(PI, acos(1 / c.len) + r.r));

  function country(g, c, geo, cc, a, u) {
    const rs = geo.countries[cc]; if (!rs || a <= .01) return;
    g.beginPath(); for (const r of rs) if (near(c, r)) path(g, c, r);
    g.fillStyle = `rgba(214,232,255,${.22 * a})`; g.fill('evenodd');
    g.beginPath(); for (const r of rs) if (near(c, r)) lines(g, c, r.p.concat([r.p[0]]));
    g.lineWidth = 2.1 * u; g.lineJoin = 'round'; g.strokeStyle = `rgba(240,248,255,${.85 * a})`; g.stroke();
  }
  function route(g, c, l, s, color, w, a) {
    const n = l.pts.length - 1, m = s * n, k = Math.floor(m), P = l.pts.slice(0, k + 1);
    if (k < n) P.push(add(mul(l.pts[k], 1 - (m - k)), l.pts[k + 1], m - k));
    const draw = (fn, dark) => { g.beginPath(); let pen = false; for (const p of P) { const q0 = fn(p); if ((dark ? facing(c, q0) : !occluded(c, q0))) { const q = project(c, q0); if (q[2] > .02) { pen ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); pen = true; continue; } } pen = false; } g.stroke(); };
    g.lineCap = g.lineJoin = 'round';
    if (l.mode === 'plane') { g.lineWidth = w * .9; g.strokeStyle = `rgba(4,12,28,${.26 * a})`; draw(p => mul(norm(p), 1.0001), true); }
    g.globalAlpha = a; g.lineWidth = w * 1.55; g.strokeStyle = 'rgba(5,20,50,.38)'; draw(p => p); g.lineWidth = w; g.strokeStyle = color; draw(p => p); g.globalAlpha = 1;
  }
  function vehicle(g, c, l, s, u, a) {
    const n = l.pts.length - 1, at = x => { const m = clamp(x) * n, k = min(n - 1, m | 0); return add(mul(l.pts[k], 1 - (m - k)), l.pts[k + 1], m - k); };
    const X = at(s); if (occluded(c, X)) return;
    const w = l.mode === 'plane' ? .012 : .03, up = norm(X); let f = add(at(s + w), at(s - w), -1); f = norm(add(f, up, l.mode === 'plane' ? -dot(f, up) * .55 : -dot(f, up)));
    const sd = norm(cross(f, up)), z = project(c, X)[2], big = { plane: 47, car: 44, train: 33, ship: 42 }[l.mode] * u, k = big * 2 * c.tx * z / c.w;
    const pt = (x, y, h = 0) => add(add(add(X, sd, x * k), f, y * k), up, h * k);
    const poly = (ps, close = true) => { g.beginPath(); ps.forEach((p, i) => { const q = project(c, p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); close && g.closePath(); };
    g.globalAlpha = a; g.lineJoin = 'round';
    if (l.mode === 'plane') {
      poly(PLANE_ALL.map(p => mul(norm(pt(p[0], p[1])), 1.0002))); g.fillStyle = 'rgba(3,10,24,.30)'; g.fill();
      poly(PLANE_ALL.map(p => pt(p[0], p[1]))); g.strokeStyle = 'rgba(8,24,54,.55)'; g.lineWidth = 3 * u; g.stroke(); g.fillStyle = '#fff'; g.fill();
      poly(PLANE.map(p => pt(p[0], p[1]))); g.fillStyle = 'rgba(120,146,180,.34)'; g.fill();
      poly([pt(-.05, .82), pt(.05, .82), pt(.06, .72), pt(-.06, .72)]); g.fillStyle = '#26405f'; g.fill();
    } else {
      poly([[-.5, -1], [.62, -1], [.62, .98], [-.5, .98]].map(p => pt(p[0], p[1] * (l.mode === 'train' ? 1.75 : 1)))); g.fillStyle = 'rgba(3,10,24,.28)'; g.fill();
      const bodies = MODEL[l.mode].map((b, i) => ({ b, i, z: project(c, pt(...b.lo[0]))[2] }));
      if (l.mode === 'train') bodies.sort((p, q) => (q.b.lo[0][1] + q.b.lo[2][1]) * dot(f, c.F) - (p.b.lo[0][1] + p.b.lo[2][1]) * dot(f, c.F) || p.i - q.i);
      g.lineWidth = 6 * u; g.strokeStyle = 'rgba(8,22,48,.85)';
      for (const { b } of bodies) for (const r of [b.lo, b.hi]) { poly(r.map(p => pt(...p))); g.stroke(); }
      for (const { b } of bodies) {
        const N = b.lo.length, L = norm(add(add(mul(up, 1), c.X, -.55), c.U, .35));
        const faces = b.lo.map((_, i) => [b.lo[i], b.lo[(i + 1) % N], b.hi[(i + 1) % N], b.hi[i]]); faces.push(b.hi);
        for (const fc of faces) {
          const w3 = fc.map(p => pt(...p)), nn = norm(cross(add(w3[1], w3[0], -1), add(w3[2], w3[0], -1)));
          if (dot(nn, add(w3[0], c.C, -1)) >= 0) continue;
          const li = clamp(.70 + .36 * dot(nn, L), .5, 1); poly(w3); g.fillStyle = g.strokeStyle = `rgb(${b.c.map(v => v * li | 0)})`; g.fill(); g.lineWidth = .8 * u; g.stroke();
        }
      }
    }
    g.globalAlpha = 1;
  }
  function label(g, c, p, a, u, names) {
    if (a <= .01 || !facing(c, p.v)) return; const q = project(c, p.v); if (q[2] < .03 || q[1] < -40 * u || q[1] > c.h * 1.05) return;
    const nm = names(p.cc); g.save(); g.globalAlpha = a; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const f1 = `700 ${41 * u}px Barlow, sans-serif`, f2 = `500 ${26 * u}px Barlow, sans-serif`;
    g.font = f1; const w1 = g.measureText(p.n).width, hasF = flagAt(p.cc) >= 0, fw = hasF ? 52 * u : 0; g.font = f2; const w2 = g.measureText(nm).width;
    const W = max(w1 + fw, w2) + 44 * u, H = 98 * u, x = clamp(q[0] - W / 2, 18 * u, c.w - W - 18 * u), y = q[1] - H - 34 * u + (1 - a) * 12 * u;
    g.beginPath(); g.roundRect(x, y, W, H, 17 * u); g.fillStyle = 'rgba(9,18,34,.74)'; g.fill();
    const tx = x + (W - w1 - fw) / 2;
    if (hasF) { const i = flagAt(p.cc), fx = tx, fy = y + 18 * u; g.save(); g.beginPath(); g.roundRect(fx, fy, 40 * u, 30 * u, 5 * u); g.clip(); g.drawImage(flags, i % 17 * 64, (i / 17 | 0) * 48, 64, 48, fx, fy, 40 * u, 30 * u); g.restore(); }
    g.fillStyle = '#fff'; g.font = f1; g.fillText(p.n, tx + fw, y + 47 * u); g.font = f2; g.fillStyle = 'rgba(255,255,255,.80)'; g.fillText(nm, x + (W - w2) / 2, y + 79 * u); g.restore();
  }
  const flagAt = cc => { if (!flags) return -1; for (let i = 0; i < order.length; i += 2) if (order[i] === cc[0] && order[i + 1] === cc[1]) return i / 2; return -1; };
  function titleText(g, w, h, y, text, u, a) {
    if (!text || a <= 0) return; g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 14 * u; g.shadowOffsetY = 2 * u;
    let fs = 82 * u; const font = () => g.font = `600 ${fs}px "Cormorant Garamond", Georgia, serif`; font();
    const words = text.split(/\s+/), L = ['']; for (const x of words) { const t = L[L.length - 1] ? L[L.length - 1] + ' ' + x : x; if (g.measureText(t).width > w * .86 && L[L.length - 1]) L.push(x); else L[L.length - 1] = t; }
    const wide = max(...L.map(x => g.measureText(x).width)); if (wide > w * .9) { fs *= w * .9 / wide; font(); }
    L.forEach((x, i) => g.fillText(x, w / 2, y + (i - (L.length - 1) / 2) * fs * 1.02)); g.restore();
  }
  const STARS = Array.from({ length: 420 }, (_, i) => { const r = n => { const x = sin((i + 1) * n) * 43758.5453; return x - Math.floor(x); }; const y = r(12.9898) * 2 - 1, o = r(78.233) * 2 * PI, k = sqrt(1 - y * y); return [k * sin(o), y, k * cos(o), .4 + r(39.425) ** 3 * 1.5]; });

  // Ein Bild zeichnen. g: 2D-Kontext in Zielgröße, media: {el,w,h}
  function render(g, earth, geo, f, t, w, h, names) {
    const u = min(w, h) / 1080; t = clamp(t, 0, f.dur);
    if (f.media && t < f.intro) {
      const m = f.media, k = max(w / m.w, h / m.h) * (m.photo ? 1 + .07 * t / f.intro : 1); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.drawImage(m.el, (w - m.w * k) / 2, (h - m.h * k) / 2, m.w * k, m.h * k); titleText(g, w, h, h * .54, f.title, u, soft(t / .25)); hand(g, f, u, w); return;
    }
    const o = sceneAt(f, t), c = camera(o.foc, o.d, tiltFor(o.d), w, h);
    earth.draw(c, w, h, f.look); g.drawImage(earth.canvas, 0, 0);
    for (const s of STARS) { const z = dot(s, c.F); if (z < .5) continue; const x = (dot(s, c.X) / z / c.tx * .5 + .5) * w, y = (.5 - (dot(s, c.U) / z / c.ty - c.shift) * .5) * h; if (x < 0 || y < 0 || x > w || y > h) continue; const cr = cross(c.C, s); if (hypot(...cr) < 1.03 && dot(c.C, s) < 0) continue; g.fillStyle = `rgba(225,235,255,${.30 * s[3]})`; const r = 1.7 * u * s[3]; g.fillRect(x, y, r, r); }
    const lineA = clamp((3.6 - o.d) / 2.4) * .34; if (lineA > .01) { g.beginPath(); for (const r of geo.borders) if (near(c, r)) lines(g, c, r.p); g.lineWidth = 1.2 * u; g.lineJoin = 'round'; g.strokeStyle = `rgba(255,255,255,${lineA})`; g.stroke(); }
    // Länder: aktuell kräftig, besucht zart
    const A = {}; const put = (cc, a) => A[cc] = max(A[cc] || 0, a);
    if (o.leg >= 0) { for (let i = 0; i <= o.leg; i++) put(f.st[i].cc, .34); put(f.st[o.leg].cc, lerp(1, .34, soft((o.raw - .45) / .4))); put(f.st[o.leg + 1].cc, soft((o.raw - .72) / .26)); if (o.end) for (const cc of f.ccs) A[cc] = lerp(A[cc] || .34, .62, o.end); }
    else if (o.at === 0) put(f.st[0].cc, soft(o.since / .3));
    for (const cc in A) country(g, c, geo, cc, A[cc], u);
    const W = 6.6 * u; if (o.leg >= 0) { for (let i = 0; i < o.leg; i++) route(g, c, f.legs[i], 1, f.color, W * lerp(.62, .8, o.end), .92); route(g, c, f.legs[o.leg], o.s, f.color, W, 1); }
    // Haltepunkte
    const last = o.leg < 0 ? (o.at === 0 ? 0 : -1) : o.leg + (o.s >= 1 ? 1 : 0);
    for (let i = 0; i <= last; i++) { const p = f.st[i]; if (!facing(c, p.v)) continue; const q = project(c, p.v); if (q[2] < .03) continue; g.beginPath(); g.arc(q[0], q[1], 9.5 * u, 0, 2 * PI); g.fillStyle = f.color; g.fill(); g.lineWidth = 3.2 * u; g.strokeStyle = 'rgba(6,18,42,.9)'; g.stroke(); }
    if (o.at >= 0 && o.since >= 0 && o.since < .55 && !o.end) { const q = project(c, f.st[o.at].v), k = o.since / .55; g.beginPath(); g.arc(q[0], q[1], lerp(12, 44, soft(k)) * u, 0, 2 * PI); g.lineWidth = lerp(8, 2, k) * u; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.stroke(); }
    if (o.leg >= 0 && !o.end) { const l = f.legs[o.leg], fade = min(clamp(o.raw / .06), o.raw >= 1 ? 1 - clamp(o.since / .16) : 1); if (fade > 0) vehicle(g, c, l, o.s, u, fade); }
    if (o.leg >= 0) { label(g, c, f.st[o.leg], o.end ? 0 : 1 - soft((o.raw - .22) / .14), u, names); label(g, c, f.st[o.leg + 1], soft((o.raw - .84) / .12) * (1 - soft(o.end * 3)), u, names); }
    else if (o.at === 0) label(g, c, f.st[0], soft(o.since / .25), u, names);
    if (!f.media && f.title) { const a = t - f.intro; titleText(g, w, h, h * (w > h ? .14 : .15), f.title, u, soft(a / .3) * (1 - soft((a - f.open * .62) / (f.open * .2)))); }
    if (f.stats && o.end > .35 && f.legs.length) stats(g, f, w, h, u, soft((o.end - .35) / .5));
    hand(g, f, u, w);
  }
  function hand(g, f, u, w) { if (!f.handle) return; g.save(); g.font = `600 ${25 * u}px Barlow, sans-serif`; g.textBaseline = 'top'; g.fillStyle = 'rgba(255,255,255,.82)'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6 * u; g.fillText(f.handle, 44 * u, 150 * u * (w * 1.2 > g.canvas.height ? .3 : 1)); g.restore(); }
  function stats(g, f, w, h, u, a) {
    const it = [[f.legs.length, f.legs.length === 1 ? 'Etappe' : 'Etappen'], [f.countries, f.countries === 1 ? 'Land' : 'Länder'], [Math.round(f.km / 10) * 10, 'km']].map(([n, x]) => [n.toLocaleString('de-DE'), x]);
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16 * u; const y = h > w * 1.2 ? h * .145 : h * .13, cw = min(w * .29, 310 * u);
    it.forEach(([n, x], i) => { const cx = w / 2 + (i - 1) * cw; g.fillStyle = '#fff'; g.font = `700 ${84 * u}px Barlow, sans-serif`; g.fillText(n, cx, y, cw * .94); g.font = `500 ${32 * u}px Barlow, sans-serif`; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillText(x, cx, y + 44 * u); }); g.restore();
  }
  async function loadGeo() {
    const [b, c] = await Promise.all(['borders.json', 'countries.json'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); })));
    return { borders: b.map(ring), countries: Object.fromEntries(c.map(o => [o.c, o.r.map(ring)])) };
  }
  async function loadFlags(src, o) { flags = await Earth.img(src); order = o; }
  return { Earth, buildFilm, render, loadGeo, loadFlags, flagIndex: flagAt };
})();
