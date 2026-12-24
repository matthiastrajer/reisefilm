{
const $ = id => document.getElementById(id), KEY = 'reisefilm-v1';
const FLAG_ORDER = 'ADAEAFAGAIALAMAOAQARASATAUAWAXAZBABBBDBEBFBGBHBIBJBLBMBNBOBQBRBSBTBVBWBYBZCACCCDCFCGCHCICKCLCMCNCOCRCUCVCWCXCYCZDEDJDKDMDODZECEEEGEHERESETFIFJFKFMFOFRGAGBGDGEGFGGGHGIGLGMGNGPGQGRGSGTGUGWGYHKHMHNHRHTHUIDIEILIMINIOIQIRISITJEJMJOJPKEKGKHKIKMKNKPKRKWKYKZLALBLCLILKLRLSLTLULVLYMAMCMDMEMFMGMHMKMLMMMNMOMPMQMRMSMTMUMVMWMXMYMZNANCNENFNGNINLNONPNRNUNZOMPAPEPFPGPHPKPLPMPNPRPSPTPWPYQARERORSRURWSASBSCSDSESGSHSISJSKSLSMSNSOSRSSSTSVSXSYSZTCTDTFTGTHTJTKTLTMTNTOTRTTTVTWTZUAUGUMUSUYUZVAVCVEVGVIVNVUWFWSXKYEYTZAZMZW';
const regions = new Intl.DisplayNames(['de'], { type: 'region' });
const land = cc => { try { return regions.of(cc) || cc; } catch { return cc; } };
const I = {
  plane: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.6c.9 0 1.5 1.3 1.5 3v4.6l8 5v2.1l-8-2.5v4.6l2.6 1.9v1.6L12 20.8l-4.1 1.1v-1.6l2.6-1.9v-4.6l-8 2.5v-2.1l8-5V4.600c0-1.700.6-3 1.500-3z"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5.300 6.300A2 2 0 0 1 7.200 5h9.600a2 2 0 0 1 1.900 1.300l1.500 4.200A2.500 2.500 0 0 1 22 13v5.500a1 1 0 0 1-1 1h-1.500a1 1 0 0 1-1-1V17h-13v1.500a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V13a2.500 2.500 0 0 1 1.800-2.400zM7.400 7l-1.200 3.500h11.600L16.600 7zM6 12.500a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800zm12 0a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z"/></svg>',
  train: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8a4 4 0 0 1 4 4v9a4 4 0 0 1-3.300 3.900L19 22h-2.600l-2-3H9.600l-2 3H5l2.300-3.100A4 4 0 0 1 4 15V6a4 4 0 0 1 4-4zM6.500 6.500V11h11V6.500zM8 13.500A1.500 1.500 0 1 0 8 16.500a1.500 1.500 0 0 0 0-3zm8 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z"/></svg>',
  ship: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2h4v3h3.500v5l3.500 1.200-2.300 6.300c-1 0-1.800-.5-2.500-1-1.200.9-3 .9-4.200 0-1.200.9-3 .9-4.200 0-.7.500-1.500 1-2.500 1L3 11.200 6.500 10V5H10zm-1.500 5v2.300L12 8.100l3.500 1.200V7zM3 19c1.500 0 2.700-.4 3.700-1 1.500 1 3.800 1 5.300 0 1.500 1 3.800 1 5.300 0 1 .6 2.200 1 3.700 1v2.200c-1.400 0-2.600-.3-3.700-.8-1.700.8-3.600.8-5.300 0-1.700.8-3.600.8-5.300 0-1.100.5-2.300.8-3.700.8z"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.500v15a1 1 0 0 0 1.500.86l12-7.500a1 1 0 0 0 0-1.720l-12-7.500A1 1 0 0 0 7 4.500z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4.500v16H6zM13.500 4H18v16h-4.500z"/></svg>'
};
const MODES = { plane: 'Flugzeug', car: 'Auto', train: 'Zug', ship: 'Schiff' };
const COLORS = [['#2f86ff', 'Blau'], ['#ff5a36', 'Rot'], ['#ffc53d', 'Gelb'], ['#ff5fa2', 'Pink'], ['#ffffff', 'Weiß']];
const SAMPLE = {
  title: 'mein Reisejahr 2026', handle: '', stats: true, color: '#2f86ff', look: 'day', tempo: 1.5, fmt: '9:16', clip: 3,
  stops: [{ n: 'Wien', cc: 'AT', lat: 48.208, lon: 16.372, mode: 'plane' }]
};
// Beispielroute für die Vorschau am Anfang; Bahn- und Straßenweg liegen fertig dabei, damit sie sofort startet
const DEMO = [['Wien', 'AT', 48.208, 16.372], ['München', 'DE', 48.137, 11.575, 'train', "ilHieB@NCN@NBN?NAP?NCN@N@N?PANAN?PBN?NCNAN@NANCNANDNCNGL@N?NCN?PCNANDLBNDLBNDLCNELEL?PCNDN@NANANBN?P?N?P?NCN?PBN?N@NFJDLBNBN?P"], ['Kairo', 'EG', 30.063, 31.25], ['Dubai', 'AE', 25.066, 55.172], ['Wien', 'AT', 48.208, 16.372], ['New York', 'US', 40.714, -74.006], ['Los Angeles', 'US', 34.052, -118.244], ['Las Vegas', 'US', 36.175, -115.137, 'car', "ysE~aV@M?O?MBO?M?O?O?MCMIIIGIIK?KDICIIIGKGIGKGKCIGIIIGIICM@M?OEMEMEMEMEKEMCMAOGIIKGIIKGKEKEMEMCOCMCMAOGIKCMCKAKEIGIIIGKEK?MCIC"], ['Wien', 'AT', 48.208, 16.372]].map(([n, cc, lat, lon, mode = 'plane', path]) => ({ n, cc, lat, lon, mode, path }));
let view = 'demo', own = null, pending = Promise.resolve();       // view: 'demo' = Beispiel, 'own' = eigene Route; film ist immer der gezeigte
let S = structuredClone(SAMPLE), media = null, film = null, geo = null, earth = null, ready = false;
let t = 0, playing = false, lastT = 0, seeking = false, busy = false, undo = [], blob = null, url = null, cancel = false;
// Die frühere Beispielroute, falls ein Browser sie noch gespeichert hat: durch den neuen Start ersetzen
const OLD_ROUTE = 'Wien,München,Kairo,Dubai,Wien,New York,Los Angeles,Las Vegas,Wien';
const saved = d => { if (!d || !Array.isArray(d.stops)) return; S = { ...structuredClone(SAMPLE), ...d }; if (d.stops.map(p => p.n).join() === OLD_ROUTE) S.stops = structuredClone(SAMPLE.stops); };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const note = x => { $('note').textContent = x; };
const mmss = x => (x = Math.round(x), `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`);
const flag = cc => { const s = document.createElement('span'), i = FLAG_ORDER.match(/../g).indexOf(cc); s.className = 'flag'; if (i < 0) s.style.visibility = 'hidden'; else s.style.backgroundPosition = `${-(i % 17) * 28}px ${-Math.floor(i / 17) * 21}px`; return s; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

// ---------- Vorschau ----------
const screen_ = $('screen'), ctx = screen_.getContext('2d', { alpha: false });
const SIZE = { '9:16': [9, 16], '1:1': [9, 9], '16:9': [16, 9] };
const size = p => { const [a, b] = SIZE[S.fmt], k = p / Math.min(a, b); return [Math.round(a * k / 2) * 2, Math.round(b * k / 2) * 2]; };
function paint() {
  if (!ready || !film) return;
  const [w, h] = size(540); if (screen_.width !== w || screen_.height !== h) { screen_.width = w; screen_.height = h; }
  try { Globe.render(ctx, earth, geo, film, t, w, h, land); } catch (e) { console.error(e); }
  if (!seeking) $('seek').value = film.dur ? t / film.dur * 1000 : 0;
  $('time').textContent = `${mmss(t)} / ${mmss(film.dur)}`;
}
let dirty = true, inSight = true;
const sight = new IntersectionObserver(e => { inSight = e[0].isIntersecting; if (!inSight && media && !media.photo) media.el.pause(); }); sight.observe(screen_);
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  if (busy || !film || !inSight) return;
  if (playing) { t += dt; if (t >= film.dur) { if (view === 'demo') t = 0; else { t = film.dur; setPlay(false); } } dirty = true; syncClip(); }
  if (dirty) { dirty = false; paint(); }
}
function setPlay(p) { playing = p; $('play').innerHTML = p ? I.pause : I.play; $('play').setAttribute('aria-label', p ? 'Pause' : 'Abspielen'); if (!p && media && !media.photo) media.el.pause(); }
function syncClip() {
  if (!media || media.photo || busy) return; const v = media.el;
  if (playing && t < film.intro) { if (v.paused) { v.currentTime = Math.min(t, v.duration - .05); v.play().catch(() => {}); } }
  else if (!v.paused) v.pause();
}
const toggle = () => { if (busy || !film) return; if (!playing && t >= film.dur - .05) t = 0; setPlay(!playing); };
let ticket = 0;
// jump: an welche Stelle die Vorschau springt; onlyOwn: nur wenn gerade die eigene Route läuft
const rebuild = (jump, onlyOwn) => pending = build(jump, onlyOwn);
async function build(jump, onlyOwn) {
  keep(); const my = ++ticket, o = await Globe.buildFilm(S, media); if (my !== ticket) return;
  if (!o.legs.length) view = 'demo';
  const d = view === 'demo' ? await Globe.buildFilm({ ...S, stops: DEMO }, media) : null; if (my !== ticket) return;
  own = o; film = d || o; if (jump && !(onlyOwn && d)) t = jump(film); t = Math.min(t, film.dur); dirty = true; info();
}
async function show(v) { if (busy) return; view = v; t = 0; await rebuild(); if (view === v) setPlay(true); }
function info() {
  const n = own.legs.length; $('sum').textContent = n ? `Deine Route: ${Math.round(own.dur)} s, ${n} ${n === 1 ? 'Etappe' : 'Etappen'}` : '';
  $('make').disabled = !busy && (!ready || !n); document.querySelectorAll('.km').forEach((e, i) => { if (own.legs[i]) e.textContent = Math.round(own.legs[i].len * 6371).toLocaleString('de-DE') + ' km'; });
  $('view').hidden = !n; $('badge').hidden = view !== 'demo'; for (const b of $('view').children) { b.setAttribute('aria-pressed', b.dataset.v === view); b.disabled = busy; }
}
for (const b of $('view').children) b.onclick = () => show(b.dataset.v);

// ---------- Route ----------
const change = (fn, jump) => { undo.push(JSON.stringify(S.stops)); if (undo.length > 40) undo.shift(); fn(); list(); rebuild(jump, true); };
const atLeg = i => f => f.legs[i] ? Math.max(0, f.legs[i].t0 - .1) : 0;
function list() {
  const ol = $('stops'); ol.textContent = ''; $('undo').disabled = !undo.length; $('clear').disabled = !S.stops.length;
  document.documentElement.style.setProperty('--route', S.color === '#ffffff' ? '#9db0c8' : S.color);
  if (!S.stops.length) { ol.append(el('li', 'empty', 'Noch keine Orte. Beginne mit deinem Startort, zum Beispiel Wien.')); }
  S.stops.forEach((p, i) => {
    if (i) {
      const li = el('li', 'lg'), seg = el('div', 'seg');
      for (const m in MODES) { const b = el('button'); b.innerHTML = I[m]; b.setAttribute('aria-label', MODES[m]); b.title = MODES[m]; b.setAttribute('aria-pressed', p.mode === m); b.onclick = () => change(() => { S.stops[i].mode = m; }, atLeg(i - 1)); seg.append(b); }
      li.append(seg, el('span', 'km')); ol.append(li);
    }
    const li = el('li', 'st'), tx = el('div', 't'); tx.append(el('b', '', p.n), el('span', 'c', land(p.cc)));
    const btn = (ic, name, off, fn) => { const b = el('button'); b.innerHTML = I[ic]; b.setAttribute('aria-label', `${p.n} ${name}`); b.disabled = off; b.onclick = fn; return b; };
    const swap = (a, b) => change(() => { const s = S.stops;[s[a], s[b]] = [s[b], s[a]]; });
    li.append(flag(p.cc), tx, btn('up', 'nach oben', !i, () => swap(i, i - 1)), btn('down', 'nach unten', i === S.stops.length - 1, () => swap(i, i + 1)), btn('x', 'entfernen', false, () => change(() => S.stops.splice(i, 1))));
    ol.append(li);
  });
  if (S.stops.length === 1) ol.append(el('li', 'empty', 'Such jetzt oben den nächsten Ort, dann entsteht deine erste Etappe.'));
  const c = $('chips'), seen = new Set(), last = S.stops.at(-1); c.textContent = '';
  for (const p of S.stops) { const k = p.n + p.cc; if (seen.has(k) || (last && k === last.n + last.cc)) continue; seen.add(k); const b = el('button'); b.append(flag(p.cc), el('span', '', p.n)); b.setAttribute('aria-label', p.n + ' nochmals anfügen'); b.onclick = () => addStop(p); c.append(b); }
  c.hidden = !c.children.length;
}
function addStop(p) {
  const q = S.stops.at(-1), near = q && q.cc === p.cc && Math.hypot(q.lat - p.lat, (q.lon - p.lon) * Math.cos(p.lat / 57.3)) < 3.2;
  change(() => S.stops.push({ n: p.n, cc: p.cc, lat: p.lat, lon: p.lon, mode: near ? 'car' : 'plane' }), f => f.legs.length ? f.legs.at(-1).t0 - .1 : 0);
}

// ---------- Ortssuche ----------
let cities = null, hits = [], sel = 0;
const plain = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bst\.? /g, 'sankt ').replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
async function loadCities() {
  const tx = await (await fetch('cities.csv')).text();
  cities = tx.split('\n').slice(1).filter(Boolean).map(l => { const f = []; l.replace(/("(?:[^"]|"")*"|[^,]*)(,|$)/g, (_, v) => { f.push(v[0] === '"' ? v.slice(1, -1).replace(/""/g, '"') : v); return ''; }); return { n: f[0], alt: f[1], cc: f[2], lat: +f[3], lon: +f[4], pop: +f[5], k: plain(f[0]), k2: f[1] ? plain(f[1]) : '' }; });
}
function find(q) {
  q = plain(q); if (!q || !cities) return []; const a = [], b = [];
  for (const c of cities) { if (c.k === q || c.k2 === q) a.push(c); else if (c.k.startsWith(q) || c.k2.startsWith(q) || (q.length > 3 && c.k.includes(' ' + q))) b.push(c); if (b.length > 60) break; }
  return a.concat(b).slice(0, 7);
}
function showHits() {
  const v = $('q').value.trim(); hits = find(v); const ul = $('hits'); ul.textContent = '';
  hits.forEach((c, i) => { const li = el('li'); li.id = 'hit' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === sel); li.append(flag(c.cc), el('span', '', c.n), el('small', '', land(c.cc))); li.onpointerdown = e => e.preventDefault(); li.onclick = () => pick(i); ul.append(li); });
  if (v && !hits.length) { const li = el('li', '', cities ? 'Kein Ort gefunden. Versuche die nächstgrößere Stadt.' : 'Ortsliste lädt noch …'); li.style.cursor = 'default'; ul.append(li); }
  ul.hidden = !v; $('q').setAttribute('aria-expanded', !!v); $('q').setAttribute('aria-activedescendant', hits.length ? 'hit' + sel : '');
}
const pick = i => { if (!hits[i]) return; addStop(hits[i]); $('q').value = ''; sel = 0; showHits(); };
$('q').oninput = () => { sel = 0; showHits(); };
$('q').onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(hits.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); showHits(); } else if (e.key === 'Enter') { e.preventDefault(); pick(sel); } else if (e.key === 'Escape') { $('q').value = ''; showHits(); } };
$('q').onblur = () => setTimeout(() => { $('hits').hidden = true; }, 150); $('q').onfocus = () => { if ($('q').value) showHits(); };

// ---------- Einstellungen ----------
function form() {
  $('title').value = S.title; $('handle').value = S.handle; $('stats').checked = S.stats; $('tempo').value = S.tempo; $('cl').value = S.clip;
  $('tv').textContent = S.tempo.toLocaleString('de-DE', { minimumFractionDigits: 1 }) + ' s'; $('clv').textContent = S.clip.toLocaleString('de-DE') + ' s';
  for (const id of ['look', 'fmt']) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === S[id]);
  for (const b of $('sw').children) b.setAttribute('aria-pressed', b.dataset.v === S.color);
  screen_.className = S.fmt === '1:1' ? 'sq' : S.fmt === '16:9' ? 'wide' : '';
  $('cliplen').hidden = $('unclip').hidden = !media;
}
for (const [c, n] of COLORS) { const b = el('button'); b.dataset.v = c; b.style.setProperty('--c', c); b.setAttribute('aria-label', n); b.onclick = () => { S.color = c; form(); list(); rebuild(); }; $('sw').append(b); }
for (const id of ['look', 'fmt']) for (const b of $(id).children) b.onclick = async () => { S[id] = b.dataset.v; form(); if (S.look === 'night') await night(); rebuild(); };
$('title').oninput = e => { S.title = e.target.value; rebuild(f => media ? .4 : Math.min(.6, f.dur)); }; $('handle').oninput = e => { S.handle = e.target.value; rebuild(); };
$('stats').onchange = e => { S.stats = e.target.checked; rebuild(f => f.dur); };
$('tempo').oninput = e => { S.tempo = +e.target.value; form(); rebuild(); }; $('cl').oninput = e => { S.clip = +e.target.value; form(); rebuild(); };
$('undo').onclick = () => { const s = undo.pop(); if (s) { S.stops = JSON.parse(s); list(); rebuild(); } };
$('clear').onclick = () => change(() => { S.stops = []; }, () => 0);
$('play').onclick = toggle; screen_.onclick = toggle;
$('seek').oninput = e => { if (!film || busy) return; seeking = true; setPlay(false); t = e.target.value / 1000 * film.dur; if (media && !media.photo && t < film.intro) media.el.currentTime = Math.min(t, media.el.duration - .05); dirty = true; };
$('seek').onchange = () => { seeking = false; };
async function night() { if (earth && !earth.tex.night) { note('Nachtkarte lädt …'); try { await earth.load('night', 'night.jpg'); note(''); } catch { note('Die Nachtkarte konnte nicht geladen werden.'); } } }

$('clip').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; dropClip(); const u = URL.createObjectURL(f);
  try {
    if (f.type.startsWith('image/')) { const i = new Image(); i.src = u; await i.decode(); media = { el: i, w: i.naturalWidth, h: i.naturalHeight, photo: true, u }; }
    else {
      const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: u }); v.setAttribute('playsinline', '');
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onloadedmetadata = () => v.play().then(() => v.pause()).catch(() => {});   /* iOS lädt sonst kein Bild */ v.onerror = () => no(new Error('Format')); setTimeout(() => no(new Error('Zeit')), 15000); v.load(); });
      media = { el: v, w: v.videoWidth, h: v.videoHeight, u }; v.onseeked = () => { dirty = true; };
      S.clip = Math.max(1.5, Math.min(S.clip, Math.floor(v.duration * 2) / 2 || 1.5)); $('cl').max = Math.max(1.5, Math.min(8, Math.floor(v.duration * 2) / 2));
    }
    $('clipname').textContent = f.name; form(); rebuild(() => 0);
  } catch { URL.revokeObjectURL(u); media = null; note('Diese Datei kann der Browser nicht öffnen. Versuche ein MP4, MOV oder JPG.'); form(); }
};
function dropClip() { if (media) { if (!media.photo) media.el.pause(); URL.revokeObjectURL(media.u); } media = null; $('clipname').textContent = 'Video oder Foto wählen'; $('cl').max = 8; }
$('unclip').onclick = () => { dropClip(); form(); rebuild(() => 0); };

// ---------- Film exportieren ----------
const seekTo = (v, x) => new Promise(ok => { x = Math.min(x, v.duration - .04); if (Math.abs(v.currentTime - x) < .004 && !v.seeking) return ok(); const end = () => { clearTimeout(k); v.removeEventListener('seeked', end); ok(); }; const k = setTimeout(end, 1500); v.addEventListener('seeked', end); v.currentTime = x; });
async function codec(w, h, rate) {
  if (!('VideoEncoder' in window) || !window.Mp4Muxer) return null;
  for (const c of ['avc1.640028', 'avc1.64002a', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) { const cfg = { codec: c, width: w, height: h, bitrate: rate, framerate: 30 }; try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch {} }
  return null;
}
async function make() {
  if (busy) { cancel = true; return; }
  setPlay(false); busy = true; cancel = false; $('make').textContent = 'Abbrechen'; $('prog').hidden = false; $('done').hidden = true; $('res').disabled = true;
  await pending; view = 'own'; t = 0; film = own; info();         // ab hier zeigt die Vorschau die eigene Route
  const f = own, [w, h] = size(+$('res').value), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { alpha: false });
  const FPS = 30, N = Math.round(f.dur * FPS), start = performance.now(), bar = $('prog').firstElementChild;
  const step = (i, extra = '') => { bar.style.width = i / N * 100 + '%'; const r = (performance.now() - start) / 1000 / Math.max(1, i) * (N - i); note(`Bild ${i} von ${N}${i > 20 ? `, noch etwa ${Math.max(1, Math.round(r))} s` : ''}. Seite offen lassen.${extra}`); };
  const frame = async i => { const x = i / FPS; if (f.media && !f.media.photo && x < f.intro) await seekTo(f.media.el, x); Globe.render(g, earth, geo, f, x, w, h, land); if (i % 6 === 0) { ctx.drawImage(cv, 0, 0, screen_.width, screen_.height); $('seek').value = x / f.dur * 1000; $('time').textContent = `${mmss(x)} / ${mmss(f.dur)}`; } };
  try {
    const cfg = await codec(w, h, w * h > 1.5e6 ? 11e6 : 6e6); let ext = 'mp4';
    if (cfg) {
      const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: FPS }, fastStart: 'in-memory' }); let err = null;
      const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { err = e; } }); enc.configure(cfg);
      for (let i = 0; i < N; i++) {
        if (cancel) { enc.close(); throw new Error('stop'); } if (err) throw err;
        await frame(i); const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(vf, { keyFrame: i % 60 === 0 }); vf.close();
        while (enc.encodeQueueSize > 3 && !err) await new Promise(r => setTimeout(r, 4));
        if (i % 3 === 0) { step(i); await new Promise(r => setTimeout(r, 0)); }
      }
      await enc.flush(); if (err) throw err; enc.close(); mux.finalize(); blob = new Blob([mux.target.buffer], { type: 'video/mp4' });
    } else {                                                      // ältere Browser: in Echtzeit aufnehmen
      if (!('MediaRecorder' in window) || !cv.captureStream) throw new Error('alt');
      const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x)); ext = type.includes('mp4') ? 'mp4' : 'webm';
      const rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 10e6 }), parts = []; rec.ondataavailable = e => parts.push(e.data);
      await frame(0); rec.start(500); const t0 = performance.now(); if (f.media && !f.media.photo) { f.media.el.currentTime = 0; f.media.el.play().catch(() => {}); }
      for (;;) { const x = (performance.now() - t0) / 1000; if (cancel) { rec.stop(); throw new Error('stop'); } if (x >= f.dur) break; if (f.media && !f.media.photo && x >= f.intro) f.media.el.pause(); Globe.render(g, earth, geo, f, x, w, h, land); step(Math.round(x * FPS), ' Aufnahme in Echtzeit.'); await new Promise(requestAnimationFrame); }
      await new Promise(r => { rec.onstop = r; rec.stop(); }); blob = new Blob(parts, { type });
    }
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); blob.ext_ = ext; $('out').src = url; $('done').hidden = false;
    $('hint').textContent = `${Math.round(f.dur)} s, ${w}×${h}, ${(blob.size / 1048576).toFixed(1).replace('.', ',')} MB, ohne Ton. Musik am besten direkt in TikTok oder Instagram dazugeben, dort sind die Songs lizenziert.`;
    note('Fertig.'); $('save').hidden = !(await dl); $('done').scrollIntoView({ block: 'nearest' });
  } catch (e) {
    note(e.message === 'stop' ? 'Abgebrochen.' : e.message === 'alt' ? 'Dieser Browser kann keine Videos erzeugen. Nimm Chrome, Edge oder Safari ab iOS 16.4.' : 'Beim Erstellen ist etwas schiefgegangen. Versuche es mit 720p noch einmal.'); if (!['stop', 'alt'].includes(e.message)) console.error(e);
  } finally { busy = false; cancel = false; $('make').textContent = 'Video erstellen'; $('prog').hidden = true; bar.style.width = 0; $('res').disabled = false; dirty = true; info(); }
}
// Speichern: am Handy über das Teilen-Menü (dort gibt es "Video sichern"), sonst als normaler Download
const dl = Promise.resolve({ async save({ filename, data }) {
  const file = new File([data], filename, { type: data.type || 'video/mp4' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' }; }
  }
  const x = document.createElement('a'); x.href = url; x.download = filename; document.body.append(x); x.click(); x.remove();
} });
$('make').onclick = make; $('close').onclick = () => { $('done').hidden = true; $('out').pause(); note(''); };
$('save').onclick = async () => { const d = await dl; if (!d || !blob) return; try { await d.save({ filename: `${(S.title || 'Reisefilm').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Reisefilm'}.${blob.ext_}`, data: blob }); note('Gespeichert.'); } catch (e) { note(e.code === 'declined' ? 'Nicht gespeichert.' : e.code === 'rate_limited' ? 'Einen Moment warten und nochmals tippen.' : e.code === 'host_unavailable' ? 'Diese App kann keine Dateien speichern. Öffne die Seite im Browser.' : 'Speichern hat nicht geklappt. Versuche es nochmals.'); } };

// ---------- Start ----------
async function boot(d) {
  try { saved(JSON.parse(localStorage.getItem(KEY))); } catch {} if (d?.S) saved(d.S);
  setPlay(false); list(); form(); requestAnimationFrame(loop);
  try {
    earth = new Globe.Earth(document.createElement('canvas'));
    earth.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { sessionStorage.setItem(KEY + '-4k', 1); } catch {} note('Der Grafikspeicher war voll. Lade die Seite neu, dann nimmt sie die kleinere Karte.'); ready = false; });
    const fonts = Promise.race([Promise.all(['700 40px Barlow', '600 40px Barlow', '500 40px Barlow', '600 80px "Cormorant Garamond"'].map(f => document.fonts.load(f, 'Äačł'))), new Promise(r => setTimeout(r, 4000))]).catch(() => {});
    [geo] = await Promise.all([Globe.loadGeo(), earth.load('day', 'earth.jpg'), Globe.loadFlags('flags.webp', FLAG_ORDER), fonts]);
  } catch (e) { console.error(e); note('Die Karte konnte nicht geladen werden. Lade die Seite neu.'); return; }
  ready = true; if (S.look === 'night') await night();
  await rebuild(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setPlay(true); else { t = film.legs[1].t0 + film.legs[1].dur * .62; } paint(); note('Ortsliste lädt …');
  loadCities().then(() => { if ($('q').value) showHits(); }).catch(() => note('Die Ortsliste konnte nicht geladen werden.')).then(async () => {
    let small = false; try { small = sessionStorage.getItem(KEY + '-4k'); } catch {}
    if (!small) { try { await earth.loadTiles('day', (r, c) => `earth_${r}${c}.jpg`, (n, m) => { if (!busy) note(`Scharfe Karte lädt, ${n} von ${m}`); }); } catch (e) { console.warn(e); } }
    if (!busy) note(''); dirty = true; window.__hd = true;
  });
}
boot();
}
