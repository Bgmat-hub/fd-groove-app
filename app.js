/* FD Groove — application : vues, transport, évaluation, entrées, outils. */
'use strict';

(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = Notation.esc;
  const KEY = 'tambour-battant.v1'; // clé d'origine conservée : les données déjà enregistrées restent lisibles
  const KEYS = { f: 'bd', j: 'sn', k: 'hh', l: 'rd', h: 'cr', u: 't1', i: 't2', o: 'ft', g: 'hf' };
  const KEY_OF = Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [v, k.toUpperCase()]));
  const GM = { 35: 'bd', 36: 'bd', 37: 'sn', 38: 'sn', 40: 'sn', 39: 'sn', 42: 'hh', 46: 'hh', 22: 'hh', 26: 'hh', 44: 'hf', 48: 't1', 50: 't1', 45: 't2', 47: 't2', 41: 'ft', 43: 'ft', 49: 'cr', 57: 'cr', 52: 'cr', 55: 'cr', 51: 'rd', 53: 'rd', 59: 'rd' };
  const HUES = { bases: 258, bd: 12, bb: 200, ghost: 285, hh: 42, indep: 160, tri: 330, dnb: 185, inv: 225, rud: 95, jazz: 28, sig: 305, show: 350, song: 140, fill: 60, monde: 240, lire: 75, perso: 258 };
  const ICON = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    play: '<path d="M4 9h16M4 15h16M9 4v16"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/>',
    edit: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><path d="M17 14v6M14 17h6"/>',
    tools: '<path d="M12 3l5 18H7z"/><path d="M12 14l6-8"/>',
    chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    back: '<path d="M14 5l-7 7 7 7"/>', dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', print: '<path d="M7 8V4h10v4M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',
  };
  const ico = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

  /* ---------- état persistant ---------- */
  const DEF = { settings: { lat: 0, tol: 40, own: true, counts: true, click: true, ex: true, voice: false, reps: 2, sens: 5, goal: 15, mode: 'play', auto: false, gap: false, mute: {}, band: 'off', bandVol: 70, tape: false, rec: false }, prog: {}, days: {}, custom: [], midi: {}, last: null, fav: {}, hist: [] };
  const fresh = () => JSON.parse(JSON.stringify(DEF));
  const merge = (raw) => Object.assign(fresh(), raw, { settings: Object.assign(fresh().settings, raw.settings || {}) });
  let S = fresh();
  try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw) S = merge(raw); } catch (e) { /* stockage indisponible */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const dkey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => dkey(new Date());
  let toastT = 0;
  const toast = (m) => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); };

  /* ---------- catalogue ---------- */
  const ALL = []; COURSES.forEach((c) => c.units.forEach((u) => u.e.forEach((x) => ALL.push(x))));
  const TIMING_TEST = { id: 'tool.timing', t: 'Test de régularité', bpm: 84, m: '4/4s', bars: 4, lvl: 1, tool: true,
    tr: { sn: '----o-------o---'.repeat(4) }, guide: { hh: 'x-x-x-x-x-x-x-x-'.repeat(4), bd: 'o-------o-------'.repeat(4) } };
  const normCustom = (x) => { const M = METERS[x.m] || METERS['4/4s']; let len = 0; for (const k in x.tr) len = Math.max(len, x.tr[k].length); x.bars = Math.max(1, Math.round(len / M.steps)); x.lvl = 0; x.course = 'perso'; return x; };
  S.custom.forEach(normCustom);
  let sight = null;
  const findEt = (id) => (id === TIMING_TEST.id ? TIMING_TEST : (sight && id === sight.id ? sight : ALL.find((x) => x.id === id) || S.custom.find((x) => x.id === id)));
  const hasNotes = (x, k) => x.tr[k] && /[^-]/.test(x.tr[k]);
  function slice(et, a, b) {
    const st = METERS[et.m].steps, cut = (s) => s.slice((a - 1) * st, b * st), o = Object.assign({}, et, { bars: b - a + 1, tr: {}, rp: null, _lv: null, dy: et.dy ? et.dy.filter((m) => m[0] >= (a - 1) * st && m[0] < b * st).map((m) => [m[0] - (a - 1) * st, m[1], m[2] != null ? Math.min(m[2], b * st - 1) - (a - 1) * st : undefined, m[3]]) : undefined });
    for (const k in et.tr) o.tr[k] = cut(et.tr[k]);
    if (et.st) o.st = cut(et.st);
    if (et.guide) { o.guide = {}; for (const k in et.guide) o.guide[k] = cut(et.guide[k]); }
    return o;
  }
  // vignette : le rythme de la première mesure, en trois lignes (cymbales, peaux, pieds)
  function mini(x) {
    const st = METERS[x.m].steps, w = 4.2, rows = [['cr', 'hh', 'rd'], ['sn', 't1', 't2', 'ft'], ['bd', 'hf']]; let o = '';
    rows.forEach((ks, r) => { for (let i = 0; i < st; i++) { const on = ks.some((k) => x.tr[k] && x.tr[k][i] !== '-'); o += `<rect x="${(i * w).toFixed(1)}" y="${r * 6}" width="${w - 1.2}" height="4" rx="1.2"${on ? ` class="on r${r}"` : ''}/>`; } });
    return `<svg class="mini" viewBox="0 0 ${st * w} 16" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`;
  }

  /* ---------- transport ---------- */
  const T = { et: null, pe: null, range: [1, 1], bpm: 80, mode: 'idle', raf: 0, timer: 0, exp: [], ui: [], stats: null, layout: null, startedAt: 0, wait: null };
  // partition affichée (DE) et partition jouée (PE) : les reprises sont déroulées pour la lecture, avec une table qui renvoie chaque pas joué au pas écrit
  function unroll(et) {
    if (!et.rp || !et.rp.length) return et;
    const st = METERS[et.m].steps, order = [], map = []; let b = 0;
    for (const [a, z, n] of et.rp.slice().sort((x, y) => x[0] - y[0])) { while (b < a) order.push(b++); for (let i = 0; i < n; i++) for (let q = a; q <= z; q++) order.push(q); b = z + 1; }
    while (b < et.bars) order.push(b++);
    order.forEach((q) => { for (let i = 0; i < st; i++) map.push(q * st + i); });
    const pick = (str) => order.map((q) => str.slice(q * st, (q + 1) * st)).join(''), o = Object.assign({}, et, { bars: order.length, tr: {}, rp: null, _lv: null, map });
    for (const k in et.tr) o.tr[k] = pick(et.tr[k]); if (et.st) o.st = pick(et.st);
    if (et.dy) { o.dy = []; map.forEach((cs, i) => { for (const m of et.dy) if (m[0] === cs) o.dy.push([i, m[1], m[2] != null ? i + (m[2] - cs) : undefined, m[3]]); }); }
    return o;
  }
  const DE = () => T.pe || T.et;
  const PE = () => T.pl || (T.pl = unroll(DE()));
  const dsOf = (s) => (!T.flow && PE().map ? PE().map[s] : s);
  // niveau sonore de chaque pas, d'après les nuances écrites
  const LV = { pp: 0.4, p: 0.55, mp: 0.7, mf: 0.85, f: 1, ff: 1.2 };
  function levels(et) {
    if (!et.dy || !et.dy.length) return null; if (et._lv) return et._lv;
    const len = et.bars * METERS[et.m].steps, a = new Array(len); let cur = 0.85;
    for (let i = 0; i < len; i++) { for (const m of et.dy) if (m[0] === i && LV[m[1]]) cur = LV[m[1]]; a[i] = cur; }
    for (const m of et.dy) if (m[1] === '<' || m[1] === '>') { const from = a[m[0]], to = LV[m[3]] || from * (m[1] === '<' ? 1.5 : 0.6), n = m[2] - m[0]; for (let i = m[0]; i <= Math.min(len - 1, m[2]); i++) a[i] = from + ((to - from) * (i - m[0])) / Math.max(1, n); }
    return (et._lv = a);
  }
  const meter = () => METERS[T.et.m];
  const stepDur = () => (60 / T.bpm) * meter().unit;
  const totalSteps = () => PE().bars * meter().steps;
  const tOf = (n) => T.t0 + n * stepDur() + ((PE().sw && ((n % 2) + 2) % 2) ? (PE().sw / 100) * stepDur() / 3 : 0);
  // pas affiché sur la bande : on avance tout droit, et une boucle très longue revient discrètement à la deuxième copie
  const dstep = (n) => { const len = totalSteps(); if (!T.flow) { const q = n % len, m = PE().map, i = Math.floor(q); return m ? m[i] + (q - i) : q; } return n < T.R * len ? n : len + ((n - len) % ((T.R - 1) * len)); };
  const groupStart = (sInBar) => { let o = 0, g = 0; for (const len of meter().groups) { if (sInBar === o) return g; o += len; g++; } return -1; };

  function speak(txt) {
    if (!S.settings.voice || !window.speechSynthesis) return;
    try { const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.7; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* ignore */ }
  }

  const REC = { mr: null, url: '', own: null };
  async function recStart() {
    try {
      const stream = mic.on ? mic.stream : (REC.own = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }));
      if (T.mode !== 'play') { recFree(); return; }
      const chunks = [], mr = new MediaRecorder(stream); REC.mr = mr;
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = () => { recFree(); if (REC.url) URL.revokeObjectURL(REC.url); REC.url = chunks.length ? URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })) : ''; const o = $('#rec-out'); if (o && REC.url) o.innerHTML = `<p>Réécoute ton passage</p><audio controls src="${REC.url}"></audio>`; };
      mr.start();
    } catch (e) { S.settings.rec = false; save(); const c = $('#opt-rec'); if (c) c.checked = false; toast('Micro indisponible : l’enregistrement est coupé. Ouvre FD Groove dans son propre onglet et autorise le micro.'); }
  }
  function recFree() { if (REC.own) { REC.own.getTracks().forEach((t) => t.stop()); REC.own = null; } }
  function recStop() { const mr = REC.mr; REC.mr = null; if (mr && mr.state !== 'inactive') mr.stop(); }
  function start(mode) {
    stop(true);
    Sound.ac(); Band.setVol(S.settings.bandVol / 100);
    T.mode = mode; T.exp = []; T.ui = []; T.litN = -1; T.next = -meter().steps; T.ended = null;
    T.stats = { ok: 0, early: 0, late: 0, miss: 0, dyn: 0, extra: 0, deltas: [] };
    T.t0 = Sound.now() + 0.12 + meter().steps * stepDur();
    T.startedAt = Date.now();
    clearMarks(); const r = $('#results'); if (r) r.hidden = true;
    if (mode === 'play' && S.settings.rec) recStart();
    T.timer = setInterval(sched, 25); sched();
    T.raf = requestAnimationFrame(frame);
    paintTransport();
  }

  function sched() {
    const horizon = Sound.now() + 0.22, len = totalSteps(), M = meter(), sd = stepDur(), et = PE();
    while (T.mode !== 'idle' && tOf(T.next) < horizon) {
      const n = T.next, t = tOf(n);
      if (n < 0) {
        const g = groupStart(n + M.steps);
        if (g >= 0) { Sound.click(t, g === 0); T.ui.push({ t, fn: () => { setCount(g + 1); beat(g); speak(String(g + 1)); } }); }
      } else {
        const loop = Math.floor(n / len), s = n % len, sInBar = s % M.steps, bar = Math.floor(s / M.steps), gbar = Math.floor(n / M.steps);
        if (S.settings.reps && loop >= S.settings.reps) { T.ended = t; T.next = Infinity; break; }
        if (s === 0) T.ui.push({ t, fn: () => { setCount(''); if (loop > 0 && (!T.flow || dstep(n) === len)) fadeMarks(); setLoop(T.flow ? 0 : loop + 1); } });
        const g = groupStart(sInBar), silent = S.settings.gap && gbar % 2 === 1;
        if (g >= 0) { if (S.settings.click && !silent) Sound.click(t, g === 0); if (S.settings.voice && !silent) T.ui.push({ t, fn: () => speak(String(g + 1)) }); }
        if (sInBar === 0 && S.settings.gap) T.ui.push({ t, fn: () => setCount(silent ? 'sans clic' : '') });
        const demo = (T.mode === 'listen' || S.settings.ex) && !(silent && T.mode === 'play'), lv = levels(et);
        if (!T.flow && et.map && s > 0 && et.map[s] < et.map[s - 1]) { const from = et.map[s]; T.ui.push({ t, fn: () => clearFrom(from) }); }
        for (const k of INSTR_ORDER) {
          const ch = et.tr[k] && et.tr[k][s];
          if (ch && ch !== '-') {
            if (demo && !S.settings.mute[k]) Sound.drum(k, t, ch, lv ? Math.min(1.2, (ch === 'g' ? 0.22 : (ch === 'O' || ch === 'X' ? 1 : 0.7)) * lv[s] / 0.85) : undefined);
            if (T.mode === 'play') T.exp.push({ t, n, s, ds: dstep(n), inst: k, ch, state: null });
          }
          const gc = et.guide && et.guide[k] && et.guide[k][s];
          if (gc && gc !== '-') Sound.drum(k, t, gc);
        }
        if (g >= 0) {
          T.ui.push({ t, fn: () => beat(g) });
          if (S.settings.band !== 'off') { const dg = M.groups[g] * sd; Band.group(S.settings.band, { t, th: t + (M.groups[g] === 3 ? (dg * 2) / 3 : dg / 2), dg, g, bar: gbar }); }
        }
      }
      T.next++;
    }
  }

  function frame() {
    if (T.mode === 'idle' || T.mode === 'wait') return;
    // tout l'affichage est calé sur le son tel qu'il sort du haut-parleur, pas sur l'horloge interne
    const now = Sound.now(), h = now - Sound.outLat();
    while (T.ui.length && T.ui[0].t <= h) T.ui.shift().fn();
    const win = hitWindow();
    for (const x of T.exp) if (!x.state && now - latency() > x.t + win) { x.state = 'miss'; T.stats.miss++; mark(x, 'miss'); }
    let n = Math.floor((h - T.t0) / stepDur()); if (h < tOf(n)) n--;
    const a = tOf(n), f = n + Math.min(1, (h - a) / (tOf(n + 1) - a));
    if (f >= 0 && (T.ended == null || h < T.ended)) {
      moveCursor(dstep(f));
      while (T.litN < n) { T.litN++; const els = T.byStep && T.byStep[dstep(T.litN)]; if (els) for (const e of els) e.classList.add('lit'); }
    } else moveCursor(-1);
    if (T.ended != null && now > T.ended + win + 0.15) { finish(); return; }
    T.raf = requestAnimationFrame(frame);
  }

  function stop(silent) {
    clearInterval(T.timer); cancelAnimationFrame(T.raf); clearTimeout(T.autoT); recStop();
    if (T.mode !== 'idle' && T.startedAt) addPractice((Date.now() - T.startedAt) / 1000);
    T.mode = 'idle'; T.wait = null; T.startedAt = 0;
    moveCursor(-1); setCount(''); setLoop(0); const lg = $('.logo'); if (lg) lg.classList.remove('beat');
    $$('.nt.now').forEach((e) => e.classList.remove('now'));
    if (!silent) paintTransport();
  }
  function addPractice(sec) { if (sec < 2) return; const d = today(); S.days[d] = (S.days[d] || 0) + sec; save(); }

  function finish() {
    const st = T.stats, et = T.et, bpm = T.bpm, exp = T.exp, full = !T.pe;
    stop();
    const judged = st.ok + st.early + st.late + st.miss;
    if (!judged) return;
    const score = Math.round((100 * st.ok) / judged);
    if (!et.tool && full) {
      const p = S.prog[et.id] || (S.prog[et.id] = { best: 0, plays: 0, clean: 0 });
      const before = rank(validated()), wasDue = due(p);
      const hh = { id: et.id, at: Date.now(), bpm, score, per: {}, on: [0, 0], off: [0, 0] };
      for (const x of exp) { const q = hh.per[x.inst] || (hh.per[x.inst] = [0, 0, 0, 0]); q[1]++; if (x.state === 'ok') q[0]++; if (x.d != null) { q[2] += x.d; q[3]++; } const c = groupStart(x.s % meter().steps) >= 0 ? hh.on : hh.off; c[1]++; if (x.state === 'ok') c[0]++; }
      S.hist.push(hh); if (S.hist.length > 300) S.hist.splice(0, S.hist.length - 300);
      if (score >= 90 && wasDue) { p.rev = (p.rev || 0) + 1; toast('Révision réussie : prochaine révision dans ' + REV[Math.min(3, p.rev)] + ' jours.'); }
      p.plays++; p.best = Math.max(p.best, score); if (rank(validated()) > before) toast('Niveau ' + (rank(validated()) + 1) + ' atteint : ' + RANKS[rank(validated())][1] + '.'); if (score >= 90) p.clean = Math.max(p.clean || 0, bpm); p.at = Date.now();
      S.last = et.id; save();
    }
    const auto = S.settings.auto && score >= 90 && bpm < et.bpm ? Math.min(et.bpm, bpm + 5) : 0;
    showResults(st, score, bpm, exp, auto);
    if (auto) T.autoT = setTimeout(() => { if (location.hash === '#jouer' && T.mode === 'idle') { setBpm(auto); start('play'); } }, 2600);
  }

  /* ---------- évaluation ---------- */
  const latency = () => S.settings.lat / 1000 + Sound.outLat();
  const hitWindow = () => Math.min(0.13, stepDur() * 0.48);
  const hitTime = (stamp) => Sound.now() - Math.max(0, (performance.now() - (stamp || performance.now())) / 1000) - latency();

  function judge(inst, t, vel) {
    const win = hitWindow(); let best = null;
    for (const x of T.exp) if (!x.state && (inst == null || x.inst === inst) && Math.abs(x.t - t) <= win && (!best || Math.abs(x.t - t) < Math.abs(best.t - t))) best = x;
    if (!best) { T.stats.extra++; flashPads('bad'); return; }
    const group = inst == null ? T.exp.filter((x) => !x.state && x.n === best.n) : [best];
    const d = (t - best.t) * 1000, tol = S.settings.tol;
    for (const x of group) {
      const state = Math.abs(d) <= tol ? 'ok' : (d < 0 ? 'early' : 'late');
      T.stats[state]++; T.stats.deltas.push(d); x.d = d;
      let dyn = false;
      if (vel != null && state === 'ok') { if (x.ch === 'g' && vel > 0.6) dyn = 'fort'; if ((x.ch === 'O' || x.ch === 'X') && vel < 0.45) dyn = 'faible'; const lq = levels(PE()); if (lq && lq[x.s] <= 0.6 && vel > 0.8) dyn = 'fort'; if (lq && lq[x.s] >= 1 && vel < 0.35) dyn = 'faible'; }
      if (dyn) T.stats.dyn++;
      x.state = state; mark(x, state, dyn);
    }
    showDelta(d);
  }
  function mark(x, state, dyn) {
    const el = $(`#score .nt[data-k="${x.ds ?? x.s}:${x.inst}"]`); if (!el) return;
    el.classList.remove('ok', 'early', 'late', 'miss', 'dyn', 'pop'); el.classList.add(state); if (dyn) el.classList.add('dyn'); if (state !== 'miss') retrig(el, 'pop');
  }
  function clearFrom(a) { for (const k in T.byStep) if (+k >= a) for (const e of T.byStep[k]) e.classList.remove('ok', 'early', 'late', 'miss', 'dyn', 'lit', 'pop'); }
  function clearMarks() { $$('#score .nt').forEach((e) => e.classList.remove('ok', 'early', 'late', 'miss', 'dyn', 'now', 'lit', 'pop')); }
  // à la reprise, les couleurs du passage précédent s'estompent au lieu de disparaître d'un coup
  function fadeMarks() { const sv = $('#score .score'); if (!sv) return; sv.classList.add('fading'); clearMarks(); clearTimeout(T.fadeT); T.fadeT = setTimeout(() => sv.classList.remove('fading'), 450); }
  function showDelta(d) {
    const dot = $('#delta-dot'), lab = $('#delta-val'); if (!dot) return;
    const c = Math.max(-100, Math.min(100, d));
    dot.style.left = 50 + c / 2 + '%'; dot.dataset.s = Math.abs(d) <= S.settings.tol ? 'ok' : 'off'; dot.hidden = false;
    lab.textContent = Math.abs(d) < 1 ? 'pile dessus' : Math.abs(Math.round(d)) + ' ms ' + (d < 0 ? 'en avance' : 'en retard');
  }
  function flashPads(cls) { const p = $('#pads'); if (!p) return; p.classList.add(cls); setTimeout(() => p.classList.remove(cls), 160); }

  /* ---------- mode attente ---------- */
  const hint = (m) => { const e = $('#delta-val'); if (e) e.textContent = m; };
  const wantPads = () => $$('#pads [data-pad]').forEach((b) => b.classList.toggle('want', !!T.wait && T.wait.need.has(b.dataset.pad)));
  function startWait() {
    stop(true); Sound.ac(); T.mode = 'wait'; T.startedAt = Date.now(); clearMarks(); const r = $('#results'); if (r) r.hidden = true;
    T.wait = { s: -1, need: new Set(), laps: 0 }; waitNext(); paintTransport();
  }
  function waitNext() {
    const len = totalSteps(), w = T.wait, et = PE(); let s = w.s;
    for (let i = 0; i < len; i++) {
      s = (s + 1) % len; if (s === 0 && w.s >= 0) { w.laps++; clearMarks(); }
      const need = INSTR_ORDER.filter((k) => et.tr[k] && et.tr[k][s] !== '-');
      if (need.length) { w.s = s; w.need = new Set(need); break; }
    }
    $$('#score .nt.now').forEach((e) => e.classList.remove('now'));
    w.need.forEach((k) => { const el = $(`#score .nt[data-k="${dsOf(w.s)}:${k}"]`); if (el) el.classList.add('now'); });
    moveCursor(dsOf(w.s));
    hint('À jouer : ' + [...w.need].map((k) => INSTR[k]).join(' + ')); wantPads();
  }
  function waitHit(inst) {
    const w = T.wait, hit = inst == null ? [...w.need] : (w.need.has(inst) ? [inst] : []);
    if (!hit.length) { flashPads('bad'); return; }
    hit.forEach((k) => { w.need.delete(k); mark({ ds: dsOf(w.s), inst: k }, 'ok'); });
    if (!w.need.size) waitNext(); else { hint('Il manque : ' + [...w.need].map((k) => INSTR[k]).join(' + ')); wantPads(); }
  }

  /* ---------- entrées ---------- */
  let calib = null, tapHook = null, midiLearn = null;
  function onHit(inst, stamp, vel, src) {
    if (!Sound.ctx) Sound.ac();
    if ((src === 'key' || src === 'touch') && S.settings.own) Sound.drum(inst || 'sn', 0, null, 0.75);
    const t = hitTime(stamp);
    if (calib) { calib.taps.push(t + S.settings.lat / 1000); return; }
    if (tapHook) { tapHook(performance.now()); return; }
    if (location.hash !== '#jouer') return;
    if (T.mode === 'play') judge(inst, t, vel);
    else if (T.mode === 'wait') waitHit(inst);
  }
  addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    const k = ev.key.toLowerCase();
    if (k === ' ') { ev.preventDefault(); onHit(null, ev.timeStamp, null, 'key'); } else if (KEYS[k]) onHit(KEYS[k], ev.timeStamp, null, 'key');
  });
  document.addEventListener('pointerdown', (ev) => {
    const p = ev.target.closest('[data-pad]'); if (!p) return;
    ev.preventDefault(); p.classList.add('hit'); setTimeout(() => p.classList.remove('hit'), 90);
    onHit(p.dataset.pad || null, ev.timeStamp, null, 'touch');
  });

  const midi = { access: null, log: [], state: 'off' };
  async function midiConnect() {
    if (!navigator.requestMIDIAccess) { midi.state = 'none'; return repaint(); }
    try {
      midi.access = await navigator.requestMIDIAccess();
      const bind = () => { midi.access.inputs.forEach((inp) => { inp.onmidimessage = onMidi; }); midi.state = 'on'; repaint(); };
      midi.access.onstatechange = bind; bind();
    } catch (e) { midi.state = 'refused'; repaint(); }
  }
  function onMidi(ev) {
    const [st, note, v] = ev.data; if ((st & 0xf0) !== 0x90 || !v) return;
    if (midiLearn) { S.midi[note] = midiLearn; midiLearn = null; save(); repaint(); return; }
    const inst = S.midi[note] || GM[note];
    midi.log.unshift({ note, v, inst }); midi.log.length = Math.min(midi.log.length, 12);
    const lg = $('#midi-log'); if (lg) lg.innerHTML = midiLogHtml();
    if (inst) onHit(inst, ev.timeStamp, v / 127, 'midi');
  }
  const midiLogHtml = () => (midi.log.length ? midi.log.map((m) => `<li><b>Note ${m.note}</b><span>vélocité ${m.v}</span><span>${m.inst ? INSTR[m.inst] : 'non associée'}</span></li>`).join('') : '<li class="muted">Frappe un pad : chaque note reçue s’affiche ici.</li>');
  const midiInputs = () => { const a = []; if (midi.access) midi.access.inputs.forEach((i) => a.push(i.name)); return a; };

  const mic = { on: false, stream: null, timer: 0, state: 'off' };
  async function micToggle() {
    if (mic.on) { clearInterval(mic.timer); mic.stream.getTracks().forEach((t) => t.stop()); mic.on = false; mic.state = 'off'; return repaint(); }
    try {
      const ctx = Sound.ac();
      mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = ctx.createMediaStreamSource(mic.stream), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
      const buf = new Float32Array(1024); let envl = 0, last = 0;
      mic.timer = setInterval(() => {
        an.getFloatTimeDomainData(buf); let pk = 0; for (let i = 600; i < 1024; i++) { const a = Math.abs(buf[i]); if (a > pk) pk = a; }
        const thr = 0.02 + (10 - S.settings.sens) * 0.025, now = performance.now();
        if (pk > thr && pk > envl * 1.9 && now - last > 90) { last = now; onHit(null, now - 8, Math.min(1, pk * 1.6), 'mic'); const l = $('#mic-led'); if (l) { l.classList.add('hit'); setTimeout(() => l.classList.remove('hit'), 100); } }
        envl = Math.max(pk, envl * 0.86);
      }, 8);
      mic.on = true; mic.state = 'on';
    } catch (e) { mic.state = 'refused'; }
    repaint();
  }

  function calibrate() {
    Sound.ac(); const bpm = 96, beat = 60 / bpm, t0 = Sound.now() + 0.6, n = 12;
    calib = { taps: [], clicks: [] };
    for (let i = 0; i < n; i++) { calib.clicks.push(t0 + i * beat); Sound.click(t0 + i * beat, i % 4 === 0); }
    $('#cal-msg').textContent = 'Frappe sur chaque clic : bouton ci-contre, touche ou batterie…';
    setTimeout(() => {
      const ds = [];
      for (const tp of calib.taps) { const raw = tp + Sound.outLat(); let b = null; for (const c of calib.clicks) if (b == null || Math.abs(raw - c) < Math.abs(raw - b)) b = c; if (Math.abs(raw - b) < beat / 2) ds.push((raw - b) * 1000); }
      calib = null;
      const msg = $('#cal-msg');
      if (ds.length < 6) { if (msg) msg.textContent = 'Pas assez de frappes : il en faut au moins six. Recommence.'; return; }
      ds.sort((a, b) => a - b); const med = ds[Math.floor(ds.length / 2)] - Sound.outLat() * 1000;
      S.settings.lat = Math.round(Math.max(-50, Math.min(400, med))); save(); repaint();
      toast('Latence réglée sur ' + S.settings.lat + ' ms.');
    }, (0.6 + n * beat + 0.4) * 1000);
  }

  /* ---------- téléchargement et impression des partitions ---------- */
  const sigOf = (x) => METERS[x.m].sig.join('/');
  function downloadPng(et) {
    try {
      const r = Notation.render(et, 1000, {}), head = 70;
      const svg = r.svg.replace('<svg class="score"', '<svg').replace(/(<svg[^>]*>)/, `$1<style>${Notation.EXPORT_CSS}</style>`);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = r.width * 2; c.height = (r.height + head) * 2; const g = c.getContext('2d'); g.scale(2, 2);
        g.fillStyle = '#fff'; g.fillRect(0, 0, r.width, r.height + head);
        g.fillStyle = '#12131f'; g.font = '700 24px Arial, sans-serif'; g.fillText(et.t, 20, 36);
        g.fillStyle = '#5a5f75'; g.font = '14px Arial, sans-serif'; g.fillText(sigOf(et) + '  ·  ' + et.bpm + ' BPM  ·  FD Groove', 20, 58);
        g.drawImage(img, 0, head);
        c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (et.t || 'partition').replace(/[^\p{L}\p{N}\- ]+/gu, '').trim() + '.png'; document.body.appendChild(a); a.click(); a.remove(); toast('Partition téléchargée en image. Si rien n’arrive, ouvre FD Groove dans son propre onglet.'); });
      };
      img.onerror = () => toast('Export impossible dans ce navigateur.');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch (e) { toast('Export impossible dans ce navigateur.'); }
  }
  const fname = (t) => (t || 'partition').replace(/[^\p{L}\p{N}\- ]+/gu, '').trim() || 'partition';
  function dl(blob, name, msg) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(msg + ' Si rien n’arrive, ouvre FD Groove dans son propre onglet.'); }
  function saveMidi(et) { dl(new Blob([Band.toMidi(unroll(et))], { type: 'audio/midi' }), fname(et.t) + '.mid', 'Fichier MIDI téléchargé.'); }
  function importFile(file) {
    const rd = new FileReader();
    rd.onload = () => {
      try {
        if (/\.json$/i.test(file.name)) { const o = JSON.parse(new TextDecoder().decode(rd.result)); if (!o.settings || !o.prog) throw new Error('ce fichier n’est pas une sauvegarde FD Groove'); S = merge(o); S.custom.forEach(normCustom); save(); route(); toast('Données restaurées.'); return; }
        const fail = (e) => toast('Import impossible : ' + (e.message || 'fichier illisible') + '.');
        const add = (et) => { const x = normCustom(Object.assign(et, { id: 'perso.' + Date.now().toString(36) }));
        S.custom.push(x); save(); loadEt(x); toast('« ' + x.t + ' » importé : ' + x.bars + ' mesure' + (x.bars > 1 ? 's' : '') + ', rangé dans Mes études.'); if (location.hash === '#jouer') route(); else location.hash = '#jouer'; };
        if (/\.mxl$/i.test(file.name)) { Band.fromMxl(rd.result, file.name).then(add, fail); return; }
        add(/\.(musicxml|xml)$/i.test(file.name) ? Band.fromXml(new TextDecoder().decode(rd.result), file.name) : Band.fromMidi(rd.result, file.name));
      } catch (e) { toast('Import impossible : ' + (e.message || 'fichier illisible') + '.'); }
    };
    rd.readAsArrayBuffer(file);
  }
  function printEts(title, sub, list) {
    $('#print').innerHTML = `<header><h1>${esc(title)}</h1><p>${esc(sub)}</p></header>` + list.map((x) => `<section><h2>${esc(x.t)}</h2><p>${sigOf(x)} · ${x.bpm} BPM${x.lvl ? ' · ' + LEVELS[x.lvl] : ''}</p>${Notation.render(x, 700, {}).svg}</section>`).join('') + '<footer>FD Groove</footer>';
    toast('Dans la fenêtre d’impression, choisis « Enregistrer au format PDF » pour garder le fichier. Si rien ne s’ouvre, ouvre FD Groove dans son propre onglet.');
    setTimeout(() => { try { window.print(); } catch (e) { /* refusé */ } }, 150);
  }

  /* ---------- vues ---------- */
  const view = $('#view');
  const TABS = [['etudes', 'Apprendre', 'home'], ['jouer', 'Jouer', 'play'], ['editeur', 'Créer', 'edit'], ['outils', 'Outils', 'tools'], ['progres', 'Progrès', 'chart']];
  const ROUTES = ['etudes', 'jouer', 'editeur', 'outils', 'progres', 'reglages'];
  let filterLvl = 0, openCourse = null, query = '', favOnly = false;

  let navAt = 0;
  function navInd() {
    const a = $('#tabs a[aria-current]'), i = $('.nav-ind'); if (!i) return;
    if (!a) { i.style.opacity = 0; return; }
    i.style.opacity = 1; i.style.width = a.offsetWidth + 'px'; i.style.height = a.offsetHeight + 'px'; i.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => i.classList.add('ready')));
  }
  addEventListener('resize', navInd); if (document.fonts && document.fonts.ready) document.fonts.ready.then(navInd);
  addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 24), { passive: true });
  function route() {
    let h = (location.hash || '#etudes').slice(1); if (!ROUTES.includes(h)) h = 'etudes';
    if (h !== 'jouer' && T.mode !== 'idle') stop(true);
    metroStop(); edStop(); dcStop(); tapHook = null; if (h !== 'jouer') auPause();
    const tb = $('#tabs'); if (!tb.firstChild) tb.innerHTML = '<i class="nav-ind"></i>' + TABS.map(([k, l, i]) => `<a href="#${k}">${ico(i)}<span>${l}</span></a>`).join('');
    const ni = ROUTES.indexOf(h); document.body.dataset.dir = ni < navAt ? 'back' : 'fwd'; navAt = ni;
    $$('#tabs a').forEach((a) => { const on = a.getAttribute('href') === '#' + h; if (on && !a.hasAttribute('aria-current')) { a.classList.toggle('pop', false); void a.offsetWidth; a.classList.add('pop'); } a.toggleAttribute('aria-current', on); if (on) a.setAttribute('aria-current', 'page'); });
    navInd();
    $('#gear').toggleAttribute('aria-current', h === 'reglages');
    document.body.dataset.view = h; if (h !== 'jouer') document.body.classList.remove('focus');
    ({ etudes: viewEtudes, jouer: viewPlay, editeur: viewEditor, outils: viewTools, progres: viewProgress, reglages: viewSettings })[h]();
    window.scrollTo(0, 0);
  }
  const repaint = () => { const h = location.hash; if (h === '#reglages') viewSettings(); else if (h === '#outils') viewTools(); };
  addEventListener('hashchange', route);

  // révision espacée : une étude validée revient après 3, 10, 30 puis 90 jours
  const REV = [3, 10, 30, 90];
  const due = (p) => !!p && p.best >= 90 && Date.now() - (p.at || 0) > REV[Math.min(3, p.rev || 0)] * 864e5;
  const dueList = () => ALL.filter((x) => due(S.prog[x.id])).sort((a, b) => (S.prog[a.id].at || 0) - (S.prog[b.id].at || 0));
  const RANKS = [[0, 'Premiers pas'], [5, 'Pulsation posée'], [15, 'Groove régulier'], [35, 'Batteur de groupe'], [70, 'Mains et pieds indépendants'], [120, 'À l’aise dans toutes les mesures'], [200, 'Maître du temps']];
  const validated = () => ALL.filter((x) => S.prog[x.id] && S.prog[x.id].best >= 90).length;
  const rank = (v) => { let i = 0; while (i + 1 < RANKS.length && v >= RANKS[i + 1][0]) i++; return i; };
  const minutesToday = () => Math.round((S.days[today()] || 0) / 60);
  function streak() { let n = 0; const d = new Date(); for (let i = 0; i < 999; i++) { const k = dkey(d); if ((S.days[k] || 0) >= 60) n++; else if (n || k !== today()) break; d.setDate(d.getDate() - 1); } return n; }
  function plan() {
    const out = [], seen = new Set();
    const dv = dueList()[0]; if (dv) { out.push([dv, 'À réviser']); seen.add(dv.course); }
    const weak = ALL.filter((x) => S.prog[x.id] && S.prog[x.id].best < 90).sort((a, b) => (S.prog[b.id].at || 0) - (S.prog[a.id].at || 0))[0];
    if (weak) { out.push([weak, 'À consolider']); seen.add(weak.course); }
    const day = Math.floor(Date.now() / 864e5);
    for (let i = 0; i < COURSES.length && out.length < 3; i++) {
      const c = COURSES[(i + (weak ? day : 0)) % COURSES.length]; if (seen.has(c.k)) continue;
      const nx = ALL.find((x) => x.course === c.k && !S.prog[x.id]); if (nx) { out.push([nx, out.length ? 'Pour varier' : 'La suite']); seen.add(c.k); }
    }
    return out;
  }
  const chip = (x) => { const p = S.prog[x.id]; return p ? `<span class="chip ${p.best >= 90 ? 'good' : p.best >= 60 ? 'mid' : 'low'}">${p.best} %</span>` : ''; };
  const hue = (x) => `style="--h:${HUES[x.course] ?? 258}"`;
  const etRow = (x) => `<div class="et" ${hue(x)}><a href="#jouer" data-et="${esc(x.id)}">${mini(x)}<span class="et-t">${esc(x.t)}</span><span class="et-m">${sigOf(x)} · ${x.bpm} BPM</span></a>${chip(x)}<button class="fav" data-fav="${esc(x.id)}" aria-pressed="${!!S.fav[x.id]}" aria-label="Favori : ${esc(x.t)}">${ico('heart')}</button></div>`;
  const etCard = (x, tag) => `<a class="card" href="#jouer" data-et="${esc(x.id)}" ${hue(x)}><span class="tag">${tag}</span>${mini(x)}<b>${esc(x.t)}</b><span class="et-m">${sigOf(x)} · ${x.bpm} BPM</span></a>`;
  const ring = (pct, label, sub) => `<div class="ring" style="--p:${Math.max(0, Math.min(100, pct))}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100"/></svg><div><b>${label}</b><span>${sub}</span></div></div>`;
  const persoCourse = () => ({ k: 'perso', t: 'Mes études', d: 'Tes grooves créés dans l’éditeur.', units: [{ t: 'Mes grooves', lvl: 0, d: '', e: S.custom }] });

  function viewEtudes() {
    if (openCourse) return viewCourse();
    const mins = minutesToday(), goal = S.settings.goal, st = streak();
    const last = findEt(S.last) || ALL[0], lp = S.prog[last.id], v = validated(), rk = rank(v), nxt = RANKS[rk + 1];
    let h = `<section class="hero"><div class="hero-t"><p class="eyebrow">${S.settings.name ? 'Bonjour ' + esc(S.settings.name) + ' · ' : ''}${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>${mins >= goal ? 'Objectif du jour atteint.' : (mins ? `Encore ${goal - mins} min aujourd’hui.` : `${goal} minutes, et c’est gagné.`)}</h1>
        <div class="hero-cta"><a class="resume" href="#jouer" data-et="${esc(last.id)}"><span class="pl" aria-hidden="true"></span><span><small>${lp ? 'Reprendre' : 'Commencer par'}</small><b>${esc(last.t)}</b></span>${mini(last)}</a>
        <button class="ses-go" data-act="ses"><small>Tout enchaîné</small><b>Séance guidée · ${goal} min</b></button></div></div>
      ${ring((100 * mins) / goal, mins + ' min', 'sur ' + goal)}
      <div class="hero-stats"><div><b>${st}</b><span>jour${st > 1 ? 's' : ''} d’affilée</span></div><div><b>${v}<i> / ${ALL.length}</i></b><span>études validées</span></div>
        <div class="rank"><p><b>Niveau ${rk + 1} · ${RANKS[rk][1]}</b>${nxt ? `<span>encore ${nxt[0] - v} étude${nxt[0] - v > 1 ? 's' : ''} avant « ${nxt[1]} »</span>` : ''}</p><div class="lvl-bar"><i style="width:${nxt ? (100 * (v - RANKS[rk][0])) / (nxt[0] - RANKS[rk][0]) : 100}%"></i></div></div></div></section>`;
    const pl = plan();
    if (pl.length) h += `<section><h2>Au programme aujourd’hui</h2><div class="rail">${pl.map(([x, tag]) => etCard(x, tag)).join('')}</div></section>`;
    h += `<section><h2>Tous les cours</h2><div class="find"><input id="q" type="search" placeholder="Chercher : shuffle, ghost, 7/8…" aria-label="Chercher une étude" value="${esc(query)}">
      <div class="filters" role="group" aria-label="Filtres">${[0, 1, 2, 3].map((l) => `<button data-lvl="${l}" aria-pressed="${filterLvl === l}">${l ? LEVELS[l] : 'Tout'}</button>`).join('')}<button data-act="favs" aria-pressed="${favOnly}">${ico('heart')}Favoris</button></div></div><div id="list"></div></section>`;
    view.innerHTML = h; paintList();
  }
  const GROUPS = [['Les fondations', ['bases', 'bd', 'bb', 'hh', 'fill', 'lire']], ['Technique et vocabulaire', ['ghost', 'indep', 'inv', 'rud', 'tri', 'show']], ['Styles et morceaux', ['jazz', 'dnb', 'sig', 'monde', 'song']]];
  function paintList() {
    const box = $('#list'); if (!box) return;
    const q = query.trim().toLowerCase();
    if (q || favOnly) {
      const pool = [...S.custom, ...ALL].filter((x) => (!favOnly || S.fav[x.id]) && (!filterLvl || x.lvl === filterLvl) && (!q || (x.t + ' ' + sigOf(x) + ' ' + ((COURSES.find((c) => c.k === x.course) || {}).t || '')).toLowerCase().includes(q)));
      box.innerHTML = pool.length ? `<p class="muted">${pool.length} étude${pool.length > 1 ? 's' : ''}</p><div class="ets">${pool.slice(0, 60).map(etRow).join('')}</div>` : `<p class="empty">${favOnly && !q ? 'Aucun favori pour l’instant. Touche le cœur d’une étude pour la retrouver ici.' : 'Aucune étude ne correspond. Essaie un autre mot.'}</p>`;
      return;
    }
    let num = 0;
    const row = (c) => {
      const units = c.units.filter((u) => !filterLvl || u.lvl === filterLvl || !u.lvl); if (!units.length) return '';
      const all = units.flatMap((u) => u.e), ok = all.filter((x) => S.prog[x.id] && S.prog[x.id].best >= 90).length, n = c.k === 'perso' ? 0 : ++num;
      return `<button class="crow" data-course="${c.k}" style="--h:${HUES[c.k] ?? 258}"><span class="num">${n ? String(n).padStart(2, '0') : '♪'}</span><span class="crow-t"><b>${esc(c.t)}</b><small>${esc(c.d)}</small></span>${mini(all[Math.min(1, all.length - 1)])}<span class="crow-p"><span class="count"><b>${ok}</b> / ${all.length}</span><span class="bar"><i style="width:${(100 * ok) / all.length}%"></i></span></span></button>`;
    };
    const groups = [...(S.custom.length ? [['Mes études', [persoCourse()]]] : []), ...GROUPS.map(([t, ks]) => [t, ks.map((k) => COURSES.find((c) => c.k === k)).filter(Boolean)])];
    box.innerHTML = groups.map(([t, cs]) => { const rows = cs.map(row).join(''); return rows ? `<div class="cgroup"><h3>${t}</h3><div class="clist">${rows}</div></div>` : ''; }).join('');
  }
  function viewCourse() {
    const c = openCourse === 'perso' ? persoCourse() : COURSES.find((x) => x.k === openCourse);
    if (!c || !c.units[0].e.length) { openCourse = null; return viewEtudes(); }
    const all = c.units.flatMap((u) => u.e), ok = all.filter((x) => S.prog[x.id] && S.prog[x.id].best >= 90).length;
    view.innerHTML = `<section class="chead" style="--h:${HUES[c.k] ?? 258}"><button class="back" data-act="courses">${ico('back')}Tous les cours</button><h1>${esc(c.t)}</h1><p>${esc(c.d)}</p>
        <div class="bar"><i style="width:${(100 * ok) / all.length}%"></i></div><p class="facts"><span><b>${ok}</b> / ${all.length} études validées</span></p></section>
      ${c.units.map((u, ui) => `<section class="unit"><header><div><h2>${esc(u.t)} ${u.lvl ? `<span class="lvl l${u.lvl}">${LEVELS[u.lvl]}</span>` : ''}</h2>${u.d ? `<p>${esc(u.d)}</p>` : ''}</div><button data-book="${c.k}:${ui}">${ico('print')}Cahier PDF</button></header><div class="ets">${u.e.map(etRow).join('')}</div></section>`).join('')}`;
  }

  /* --- lecteur : jouer par-dessus un fichier audio de l'appareil, ralenti sans changer la hauteur --- */
  const AU = { el: null, url: '', name: '', a: 0, b: 0, rate: 100, raf: 0 };
  const mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  function auLoad(file) {
    if (!AU.el) { AU.el = new Audio(); AU.el.preservesPitch = true; AU.el.webkitPreservesPitch = true; AU.el.addEventListener('ended', auPaint); AU.el.addEventListener('loadedmetadata', auTick); AU.el.addEventListener('error', () => { toast('Ce fichier audio ne peut pas être lu par ce navigateur.'); }); }
    if (AU.url) URL.revokeObjectURL(AU.url);
    AU.url = URL.createObjectURL(file); AU.el.src = AU.url; AU.el.playbackRate = AU.rate / 100; AU.name = file.name.replace(/\.[^.]+$/, ''); AU.a = AU.b = 0; auPaint();
  }
  function auHtml() {
    if (!AU.url) return `<p class="muted">Choisis un fichier audio de ton appareil (MP3, M4A, WAV). Ralentis-le, boucle un passage et joue par-dessus. Le fichier reste sur l’appareil ; il faudra le rechoisir à la prochaine ouverture.</p><div class="opts"><label class="filebtn">Choisir un morceau<input type="file" data-audio accept="audio/*"></label></div>`;
    const on = AU.el && !AU.el.paused;
    return `<p class="au-n"><b>${esc(AU.name)}</b><label class="filebtn">Changer<input type="file" data-audio accept="audio/*"></label></p>
      <div class="opts au-bar"><button class="go ${on ? 'run' : ''}" data-act="au-play"><span class="pl" aria-hidden="true"></span>${on ? 'Pause' : 'Lecture'}</button><output id="au-t">0:00</output><input id="au-seek" type="range" min="0" max="1000" value="0" aria-label="Position dans le morceau"></div>
      <div class="opts"><label class="sel">Vitesse <input id="au-rate" type="range" min="50" max="100" step="5" value="${AU.rate}"><output id="au-rate-v">${AU.rate} %</output></label>
        <button data-act="au-a">Début de boucle ici</button><button data-act="au-b">Fin de boucle ici</button>${AU.b > AU.a ? `<button data-act="au-x">Enlever la boucle</button><span class="muted">Boucle de ${mmss(AU.a)} à ${mmss(AU.b)}</span>` : ''}</div>`;
  }
  function auPaint() { const e = $('#au'); if (e) { e.innerHTML = auHtml(); auTick(); } }
  function auTick() {
    cancelAnimationFrame(AU.raf); const el = AU.el; if (!el) return;
    if (AU.b > AU.a && el.currentTime >= AU.b) el.currentTime = AU.a;
    const o = $('#au-t'), sk = $('#au-seek'), d = el.duration || 0;
    if (o) o.textContent = mmss(el.currentTime) + (d ? ' / ' + mmss(d) : ''); if (sk && d && document.activeElement !== sk) sk.value = Math.round((1000 * el.currentTime) / d);
    if (!el.paused) AU.raf = requestAnimationFrame(auTick);
  }
  const auPause = () => { if (AU.el && !AU.el.paused) { AU.el.pause(); auPaint(); } };

  /* --- séance guidée : quatre étapes minutées, enchaînées d'un bouton --- */
  let SES = null;
  function sesBuild() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const g = S.settings.goal, steps = [], add = (et, label, part) => { if (et && !steps.some((q) => q.et === et)) steps.push({ et, label, min: Math.max(1, Math.round(g * part)) }); };
    add(pick(ALL.filter((x) => x.course === 'rud' && x.lvl === 1)), 'Échauffement', 0.2);
    add(dueList()[0] || ALL.filter((x) => S.prog[x.id] && S.prog[x.id].best < 90).sort((a, b) => (S.prog[b.id].at || 0) - (S.prog[a.id].at || 0))[0], 'Révision', 0.25);
    add(ALL.find((x) => !(S.prog[x.id] && S.prog[x.id].best >= 90)), 'Étude du jour', 0.35);
    add(pick(ALL.filter((x) => x.course === 'song')), 'Morceau', 0.2);
    return steps;
  }
  function sesGo(i) {
    if (!SES) return;
    if (i >= SES.steps.length) { const m = Math.round((Date.now() - SES.began) / 60000); clearInterval(SES.timer); SES = null; stop(true); toast('Séance terminée' + (m ? ' : ' + m + ' minute' + (m > 1 ? 's' : '') + ' de travail.' : '.')); if (location.hash === '#etudes') route(); else location.hash = '#etudes'; return; }
    SES.i = i; SES.t0 = Date.now(); SES.told = false; loadEt(SES.steps[i].et); if (location.hash === '#jouer') route(); else location.hash = '#jouer';
  }
  function sesTick() {
    const o = $('#ses-t'); if (!SES) return; const left = SES.steps[SES.i].min * 60 - (Date.now() - SES.t0) / 1000;
    if (o) { o.textContent = left > 0 ? mmss(left) : 'temps écoulé'; o.parentNode.classList.toggle('over', left <= 0); }
    if (left <= 0 && !SES.told) { SES.told = true; toast('Étape terminée. Finis ton passage, puis touche « Étape suivante ».'); }
  }
  const sesHtml = () => (SES ? `<div class="ses" id="ses"><p><small>Séance guidée · étape ${SES.i + 1} / ${SES.steps.length}</small><b>${SES.steps[SES.i].label}</b></p><output id="ses-t"></output><button class="go" data-act="ses-next">${SES.i + 1 < SES.steps.length ? 'Étape suivante' : 'Terminer'}</button><button data-act="ses-quit">Quitter</button></div>` : '');

  /* --- salle de travail --- */
  function loadEt(x, bpm) { stop(true); T.et = x; T.pe = null; T.pl = null; T.range = [1, x.bars]; T.bpm = bpm || (x.tool || (S.prog[x.id] && S.prog[x.id].clean) ? x.bpm : Math.round(x.bpm * 0.75)); }
  const MODES = [['play', 'Évaluer', 'Chaque coup est noté sur la partition.'], ['listen', 'Écouter', 'Écoute et suis la partition, sans être noté.'], ['wait', 'Attente', 'La partition t’attend à chaque note, sans pression de tempo.']];
  function viewPlay() {
    if (!T.et) loadEt(findEt(S.last) || ALL[1]);
    const x = T.et, p = S.prog[x.id], s = S.settings;
    const ladder = [...new Set([0.6, 0.75, 0.875, 1].map((f) => Math.round(x.bpm * f)))];
    const insts = INSTR_ORDER.filter((k) => hasNotes(x, k)).reverse();
    const secs = sections(x), idx = ALL.indexOf(x), md = MODES.find((m) => m[0] === s.mode) || MODES[0];
    const barsOpt = (sel) => Array.from({ length: x.bars }, (_, i) => `<option ${i + 1 === sel ? 'selected' : ''}>${i + 1}</option>`).join('');
    const past = S.hist.filter((q) => q.id === x.id).slice(-4);
    view.innerHTML = `<section class="room" ${hue(x)}>
      ${sesHtml()}<header class="room-h"><div><p class="eyebrow">${x.tool ? 'Outil' : esc((COURSES.find((c) => c.k === x.course) || { t: 'Mes études' }).t)}${x.lvl ? ' · ' + LEVELS[x.lvl] : ''}</p><h1>${esc(x.t)}</h1>
        <p class="facts"><span>${sigOf(x)}</span><span>cible <b>${x.bpm}</b> BPM</span>${p ? `<span>record <b>${p.best} %</b></span>${p.clean ? `<span>propre à <b>${p.clean}</b> BPM</span>` : ''}` : ''}</p>${past.length ? `<p class="past">Derniers passages : ${past.map((q) => `<span class="${q.score >= 90 ? 'good' : ''}">${q.bpm} BPM · ${q.score} %</span>`).join('')}</p>` : ''}</div>
        <div class="nav">${x.tool ? '' : `<button class="fav" data-fav="${esc(x.id)}" aria-pressed="${!!S.fav[x.id]}" aria-label="Favori">${ico('heart')}</button>`}<button data-act="focus" aria-label="Plein écran : partition seule" aria-pressed="${document.body.classList.contains('focus')}">${ico('full')}</button><details class="menu"><summary aria-label="Télécharger la partition">${ico('dl')}</summary><div><button data-act="png">Image PNG</button><button data-act="print">PDF ou impression</button><button data-act="mid">Fichier MIDI</button></div></details>
        ${idx >= 0 ? `<button data-act="prev" ${idx ? '' : 'disabled'} aria-label="Étude précédente">←</button><button data-act="nextet" ${idx < ALL.length - 1 ? '' : 'disabled'} aria-label="Étude suivante">→</button>` : ''}</div></header>
      <div class="sheet"><div class="hud"><span id="count"></span><span id="loop"></span></div><div id="score" class="scroll"></div></div>
      <div class="timing"><span class="tl">en avance</span><div class="track"><i class="zone" style="width:${s.tol}%;left:${50 - s.tol / 2}%"></i><i class="mid"></i><i id="delta-dot" hidden></i></div><span class="tl">en retard</span><output id="delta-val">${md[2]}</output></div>
      <div class="deck">
        <div class="seg" role="group" aria-label="Mode">${MODES.map(([k, l]) => `<button data-mode="${k}" aria-pressed="${s.mode === k}">${l}</button>`).join('')}</div>
        <button class="go big" data-act="go"><span class="pl" aria-hidden="true"></span><span id="go-l">Démarrer</span></button>
        <div class="tempo"><button data-act="bpm-" aria-label="Moins vite">−</button><div class="bpm"><output id="bpm-val">${T.bpm}</output><span>BPM</span></div><button data-act="bpm+" aria-label="Plus vite">+</button></div>
      </div>
      <div class="ladder" role="group" aria-label="Paliers de tempo"><span>Paliers de tempo</span>${ladder.map((b) => `<button data-bpm="${b}" aria-pressed="${b === T.bpm}">${b}</button>`).join('')}<input id="bpm" type="range" min="40" max="220" value="${T.bpm}" aria-label="Tempo"></div>
      <div class="ladder band" role="group" aria-label="Groupe d’accompagnement"><span>Jouer avec</span>${Object.keys(Band.STYLES).map((k) => `<button data-band="${k}" aria-pressed="${s.band === k}">${k === 'off' ? 'Personne' : Band.STYLES[k].split(' :')[0].replace(' shuffle', '')}</button>`).join('')}<output id="band-l">${s.band === 'off' ? '' : Band.STYLES[s.band]}</output></div>
      ${secs.length ? `<div class="ladder secs" role="group" aria-label="Sections du morceau"><span>Travailler</span><button data-sec="1:${x.bars}" aria-pressed="${T.range[0] === 1 && T.range[1] === x.bars}">Tout</button>${secs.map((q) => `<button data-sec="${q.a}:${q.b}" aria-pressed="${T.range[0] === q.a && T.range[1] === q.b}"><b>${q.n}</b> ${q.a}–${q.b}</button>`).join('')}</div>` : ''}
      <div id="pads" class="pads">${insts.map((k) => `<button data-pad="${k}"><b>${INSTR[k]}</b><kbd>${KEY_OF[k]}</kbd></button>`).join('')}<button data-pad="" class="any"><b>Tout fût</b><kbd>espace</kbd></button></div>
      <section id="results" hidden></section>
      <details class="more au" ${AU.url ? 'open' : ''}><summary>Jouer sur un de mes morceaux (fichier audio)</summary><div class="more-b" id="au">${auHtml()}</div></details>
      <details class="more" ${s.moreOpen ? 'open' : ''}><summary>Son, boucle et aides</summary><div class="more-b">
        <div class="opts">${[['click', 'Clic'], ['ex', 'Batterie d’exemple'], ['voice', 'Décompte vocal'], ['rec', 'M’enregistrer au micro pour me réécouter'], ['tape', 'Défilement en ligne continue']].map(([k, l]) => `<label class="sw"><input type="checkbox" id="opt-${k}" data-set="${k}" ${s[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
        <div class="opts"><label class="sel">Volume du groupe <input id="band-vol" type="range" min="0" max="100" value="${s.bandVol}"></label></div>
        <div class="opts"><span class="lab">Voix de la batterie d’exemple</span>${insts.slice().reverse().map((k) => `<button class="pill" data-mute="${k}" aria-pressed="${!s.mute[k]}">${INSTR[k]}</button>`).join('')}</div>
        <div class="opts"><label class="sel">Répétitions <select id="opt-reps" data-set="reps">${[[1, '1'], [2, '2'], [4, '4'], [8, '8'], [0, 'En boucle']].map(([v, l]) => `<option value="${v}" ${s.reps === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          ${x.bars > 1 ? `<label class="sel">Boucler de la mesure <select id="bar-a">${barsOpt(T.range[0])}</select></label><label class="sel">à <select id="bar-b">${barsOpt(T.range[1])}</select></label>` : ''}</div>
        <div class="opts"><label class="sw"><input type="checkbox" id="opt-auto" data-set="auto" ${s.auto ? 'checked' : ''}><span>Accélération automatique : +5 BPM après chaque passage propre</span></label>
          <label class="sw"><input type="checkbox" id="opt-gap" data-set="gap" ${s.gap ? 'checked' : ''}><span>Clic à trous : une mesure sur deux en silence</span></label></div>
      </div></details>
      <p class="legend"><span><i class="k ok"></i>en place</span><span><i class="k off"></i>en avance ou en retard</span><span><i class="k miss"></i>manquée</span><span><i class="k dyn"></i>nuance à revoir</span></p>
    </section>`;
    drawScore(); sesTick();
  }
  function drawScore() {
    const box = $('#score'); if (!box || !T.et) return;
    const W = Math.max(300, box.clientWidth - 4), o = { counts: S.settings.counts };
    let r = null; T.flow = false;
    if (S.settings.tape) {
      // bande continue : les reprises sont écrites à la suite, sur une seule ligne
      const et = PE(), R = Math.min(S.settings.reps || 1e9, Math.max(2, Math.ceil(48 / et.bars))), tape = Object.assign({}, et, { bars: et.bars * R, tr: {} });
      for (const k in et.tr) tape.tr[k] = et.tr[k].repeat(R); if (et.st) tape.st = et.st.repeat(R);
      r = Notation.render(tape, W, Object.assign({ flow: true }, o)); T.flow = true; T.R = R;
    }
    if (!r) r = Notation.render(DE(), W, o);
    box.innerHTML = r.svg; T.layout = r; T.boxW = box.clientWidth; T.byStep = {}; $$('#score .nt').forEach((e) => { const k = e.dataset.k.split(':')[0]; (T.byStep[k] || (T.byStep[k] = [])).push(e); }); box.classList.toggle('flow', T.flow); box.scrollLeft = 0;
  }
  // position continue : le curseur glisse entre les pas, et en mode défilement la portée glisse sous lui
  function moveCursor(f) {
    const c = $('#score .cur'), L = T.layout; if (!c || !L) return;
    const svg = c.ownerSVGElement, box = svg.parentNode, s = Math.floor(f), p = f >= 0 && L.pos[s];
    if (!p) { c.setAttribute('x', -99); T.cursorRow = -1; if (T.flow) { svg.style.transform = ''; box.classList.remove('run'); } return; }
    const q = L.pos[s + 1], o = L.pos[s - 1], w = q && q.row === p.row ? q.x - p.x : (o && o.row === p.row ? p.x - o.x : 15), x = p.x + (f - s) * w;
    c.setAttribute('x', (x - 1.5).toFixed(2)); c.setAttribute('y', p.row * L.rowH + L.top - 26);
    if (T.flow) { box.classList.add('run'); svg.style.transform = `translate3d(${-Math.max(0, Math.min(L.width - T.boxW, x - T.boxW * 0.3)).toFixed(2)}px,0,0)`; }
    else if (T.cursorRow !== p.row) { const first = T.cursorRow < 0; T.cursorRow = p.row; if (!first) retrig(c, 'hop'); if (box.scrollHeight > box.clientHeight) box.scrollTo({ top: Math.max(0, p.row * L.rowH - 6), behavior: 'smooth' }); }
  }
  const retrig = (e, cls) => { if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const setCount = (v) => { const e = $('#count'); if (e) { e.textContent = v; e.classList.toggle('big', typeof v === 'number'); if (v !== '') retrig(e, 'tick'); } };
  const beat = (g) => { const l = $('.logo'); if (l) { l.dataset.b = g ? 'n' : 'd'; retrig(l, 'beat'); } retrig($('[data-act="go"]'), 'beat'); };
  const setLoop = (n) => { const e = $('#loop'); if (e) e.textContent = n ? (S.settings.reps ? `Passage ${n} / ${S.settings.reps}` : `Passage ${n}`) : ''; };
  function paintTransport() {
    const run = T.mode !== 'idle', b = $('[data-act="go"]'); if (!b) return;
    b.classList.toggle('run', run); $('#go-l').textContent = run ? 'Arrêter' : 'Démarrer';
    $('.room').dataset.state = T.mode;
    if (!run) { wantPads(); const md = MODES.find((m) => m[0] === S.settings.mode); if (md && $('#results').hidden) hint(md[2]); }
  }
  function showResults(st, score, bpm, exp, auto) {
    const el = $('#results'); if (!el) return;
    const ds = st.deltas, n = ds.length, mean = n ? ds.reduce((a, b) => a + b, 0) / n : 0;
    const sd = n ? Math.sqrt(ds.reduce((a, b) => a + (b - mean) ** 2, 0) / n) : 0;
    const bins = new Array(20).fill(0); ds.forEach((d) => { bins[Math.max(0, Math.min(19, Math.floor((d + 100) / 10)))]++; });
    const mx = Math.max(1, ...bins);
    const per = INSTR_ORDER.map((k) => { const xs = exp.filter((x) => x.inst === k); if (!xs.length) return null; const hit = xs.filter((x) => x.d != null); return { k, n: xs.length, ok: xs.filter((x) => x.state === 'ok').length, mean: hit.length ? hit.reduce((a, x) => a + x.d, 0) / hit.length : null }; }).filter(Boolean);
    const worst = per.length > 1 ? per.slice().sort((a, b) => a.ok / a.n - b.ok / b.n)[0] : null;
    const verdict = auto ? `Propre. On monte à ${auto} BPM dans un instant.` : score >= 90 ? (bpm < T.et.bpm ? 'Propre. Monte d’un cran sur l’échelle de tempo.' : 'Propre au tempo cible : étude validée.') : score >= 60 ? 'Presque. Rejoue au même tempo jusqu’à ce que tout soit vert.' : 'Trop vite pour l’instant : baisse le tempo ou passe en mode Attente.';
    const lean = Math.abs(mean) < 8 ? 'Tu es centré sur le temps.' : (mean < 0 ? `Tu presses de ${Math.abs(Math.round(mean))} ms en moyenne.` : `Tu traînes de ${Math.round(mean)} ms en moyenne.`);
    el.hidden = false;
    el.innerHTML = `<div class="res">${ring(score, score + ' %', 'en place')}<div class="res-t"><h2>${lean}</h2><p>${verdict}${worst && worst.ok < worst.n ? ` À surveiller : <b>${INSTR[worst.k].toLowerCase()}</b>.` : ''}</p>
        <dl><div><dt>En place</dt><dd>${st.ok}</dd></div><div><dt>En avance</dt><dd>${st.early}</dd></div><div><dt>En retard</dt><dd>${st.late}</dd></div><div><dt>Manquées</dt><dd>${st.miss}</dd></div><div><dt>Régularité</dt><dd>±${Math.round(sd)} ms</dd></div>${st.dyn ? `<div><dt>Nuances</dt><dd>${st.dyn}</dd></div>` : ''}${st.extra ? `<div><dt>En trop</dt><dd>${st.extra}</dd></div>` : ''}</dl></div></div>
      <div class="hist" aria-hidden="true">${bins.map((b, i) => `<i class="${Math.abs((i - 9.5) * 10) <= S.settings.tol ? 'in' : ''}" style="height:${(100 * b) / mx}%"></i>`).join('')}</div>
      <div class="hist-x"><span>−100 ms</span><span>sur le temps</span><span>+100 ms</span></div>
      ${per.length > 1 ? `<table class="per"><thead><tr><th>Par élément</th><th>En place</th><th>Décalage moyen</th></tr></thead><tbody>${per.map((q) => `<tr><td>${INSTR[q.k]}</td><td><span class="bar"><i style="width:${(100 * q.ok) / q.n}%"></i></span>${q.ok} / ${q.n}</td><td>${q.mean == null ? '—' : (q.mean >= 0 ? '+' : '−') + Math.abs(Math.round(q.mean)) + ' ms'}</td></tr>`).join('')}</tbody></table>` : ''}`;
    if (S.settings.rec) el.insertAdjacentHTML('beforeend', '<div id="rec-out" class="rec"></div>');
    hint(score >= 90 ? 'Passage propre.' : 'Passage terminé.');
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* --- éditeur --- */
  const ED = { name: 'Mon groove', m: '4/4s', bars: 1, bpm: 100, sw: 0, full: false, tr: {} };
  const CYCLE = { hh: '-xoX', sn: '-oOg', bd: '-o', hf: '-x', t1: '-o', t2: '-o', ft: '-o', cr: '-x', rd: '-xb' };
  const edLen = () => ED.bars * METERS[ED.m].steps;
  function edFit() { for (const k of INSTR_ORDER) { const cur = ED.tr[k] || ''; ED.tr[k] = (cur + '-'.repeat(999)).slice(0, edLen()); } }
  const edEtude = () => { const tr = {}; for (const k of INSTR_ORDER) if (/[^-]/.test(ED.tr[k])) tr[k] = ED.tr[k]; if (!Object.keys(tr).length) tr.hh = '-'.repeat(edLen()); return { id: 'ed', t: ED.name, m: ED.m, bpm: ED.bpm, sw: ED.sw, bars: ED.bars, tr, lvl: 0 }; };
  function edLoad(p) { ED.m = p.m; ED.bpm = p.bpm; ED.sw = p.sw || 0; ED.name = p.t; ED.tr = {}; const st = METERS[p.m].steps; let len = 0; for (const k in p.tr) len = Math.max(len, p.tr[k].length); ED.bars = Math.min(4, Math.max(1, Math.round(len / st))); for (const k in p.tr) ED.tr[k] = p.tr[k]; edFit(); }
  edLoad(EDITOR_PRESETS[0]);
  const GLYPH = (k, ch) => (ch === '-' ? '' : ({ x: '×', o: k === 'hh' ? '○' : '●', O: '▲', X: '▲', g: '( )', b: '◆', r: '×' }[ch]));

  const SG = { parts: [], name: '' };
  const barsOf = (p) => { let len = 0; for (const k in p.tr) len = Math.max(len, p.tr[k].length); return Math.max(1, Math.round(len / METERS[p.m].steps)); };
  const sgSources = () => EDITOR_PRESETS.map((p, i) => Object.assign({}, p, { id: 'modele.' + i, bars: barsOf(p) })).concat(S.custom.filter((x) => x.bars <= 16)).filter((x) => !SG.parts.length || x.m === SG.parts[0].src.m);
  function sgHtml() {
    const total = SG.parts.reduce((a, p) => a + p.src.bars * p.n, 0);
    return `<div class="panel"><h2>Assembler un morceau</h2><p class="muted">Enchaîne tes grooves enregistrés et les modèles : couplet, refrain, break. Le morceau obtenu se travaille section par section.</p>
      <div class="opts"><label class="sel">Partie <select id="sg-src">${sgSources().map((q) => `<option value="${esc(q.id)}">${esc(q.t)} (${q.bars} mes.)</option>`).join('')}</select></label><label class="sel">jouée <select id="sg-n">${[1, 2, 4, 8].map((n) => `<option ${n === 4 ? 'selected' : ''}>${n}</option>`).join('')}</select> fois</label><button data-act="sg-add">Ajouter au morceau</button></div>
      ${SG.parts.length ? `<ol class="sg">${SG.parts.map((p, i) => `<li>${mini(p.src)}<span><b>${esc(p.src.t)}</b> × ${p.n} <small>${p.src.bars * p.n} mesure${p.src.bars * p.n > 1 ? 's' : ''}</small></span><button data-sgdel="${i}">Retirer</button></li>`).join('')}</ol>
      <div class="savebar"><label for="sg-name">Nom</label><input id="sg-name" type="text" maxlength="60" placeholder="Mon morceau" value="${esc(SG.name)}"><button class="go" data-act="sg-make">Créer le morceau (${total} mesures)</button></div>` : ''}</div>`;
  }
  function viewEditor() {
    edFit(); const M = METERS[ED.m], g = M.tuplet ? 3 : 4;
    const rows = ED.full ? INSTR_ORDER : ['hh', 'sn', 'bd'];
    let grid = '';
    for (let b = 0; b < ED.bars; b++) {
      grid += `<div class="gbar" style="--n:${M.steps}"><div class="grow head"><span>${ED.bars > 1 ? 'Mesure ' + (b + 1) : ''}</span>${Array.from({ length: M.steps }, (_, i) => `<i class="${i % g === 0 ? 'b' : ''}">${i % g === 0 ? Math.floor(i / g) + 1 : (M.tuplet ? '·' : ['', 'e', 'et', 'a'][i % g])}</i>`).join('')}</div>`;
      for (const k of rows) grid += `<div class="grow"><span>${INSTR[k]}</span>${Array.from({ length: M.steps }, (_, i) => { const s = b * M.steps + i, ch = ED.tr[k][s]; return `<button class="cell ${i % g === 0 ? 'b' : ''}" data-cell="${k}:${s}" data-v="${ch}" aria-label="${INSTR[k]}, pas ${i + 1}">${GLYPH(k, ch)}</button>`; }).join('')}</div>`;
      grid += '</div>';
    }
    view.innerHTML = `<section class="editor"><header class="page-h"><p class="eyebrow">Éditeur</p><h1>Compose ton groove, case par case.</h1><p class="lead">Une touche ajoute la note, une autre la change. Caisse claire : normale, accent, ghost. Charley : fermé, ouvert, accent.</p></header>
      <div class="rail presets">${EDITOR_PRESETS.map((p, i) => `<button data-preset="${i}">${mini(p)}<span>${p.t}</span></button>`).join('')}</div>
      <div class="panel"><div class="opts">
        <label class="sel">Mesures <select id="ed-bars">${[1, 2, 3, 4].map((n) => `<option ${n === ED.bars ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="sel">Grille <select id="ed-grid"><option value="4/4s" ${ED.m === '4/4s' ? 'selected' : ''}>Doubles croches</option><option value="4/4t" ${ED.m === '4/4t' ? 'selected' : ''}>Triolets</option></select></label>
        <label class="sel">Tempo <input id="ed-bpm" type="number" min="40" max="220" value="${ED.bpm}"> BPM</label>
        <label class="sel">Swing <input id="ed-sw" type="range" min="0" max="100" step="10" value="${ED.sw}" ${ED.m === '4/4t' ? 'disabled' : ''}> <output id="ed-sw-v">${ED.sw} %</output></label>
        <label class="sw"><input type="checkbox" id="ed-full" ${ED.full ? 'checked' : ''}><span>Toms et cymbales</span></label></div>
        <div class="grid scroll">${grid}</div>
        <div class="opts"><button class="go" data-act="ed-play"><span class="pl" aria-hidden="true"></span>Lecture</button><button data-act="ed-stop">Arrêter</button><button data-act="ed-clear">Effacer</button></div></div>
      <div class="sheet"><div id="ed-score" class="scroll"></div></div>
      <div class="panel"><div class="savebar"><label for="ed-name">Nom</label><input id="ed-name" type="text" maxlength="60" value="${esc(ED.name)}"><button class="go" data-act="ed-save">Enregistrer</button><button data-act="ed-work">Travailler ce groove</button></div>
        <div class="savebar"><button data-act="ed-png">${ico('dl')}Image PNG</button><button data-act="ed-print">${ico('print')}Imprimer / PDF</button><button data-act="ed-mid">${ico('dl')}Fichier MIDI</button><label class="filebtn">Importer MIDI ou MusicXML<input type="file" data-file accept=".mid,.midi,audio/midi,.musicxml,.xml,.mxl"></label><button data-act="ed-code">Copier le code de partage</button><input id="ed-import" type="text" placeholder="Coller un code de partage" aria-label="Code de partage à importer"><button data-act="ed-import">Importer</button></div></div>
      ${sgHtml()}
      ${S.custom.length ? `<h2>Mes études</h2><div class="ets">${S.custom.map((x) => `<div class="et"><a href="#jouer" data-et="${esc(x.id)}">${mini(x)}<span class="et-t">${esc(x.t)}</span><span class="et-m">${x.bpm} BPM</span></a>${x.bars <= 4 ? `<button data-edit="${esc(x.id)}">Modifier</button>` : ''}<button data-del="${esc(x.id)}">Supprimer</button></div>`).join('')}</div>` : ''}
    </section>`;
    edScore();
  }
  function edScore() { const b = $('#ed-score'); if (b) b.innerHTML = Notation.render(edEtude(), Math.max(300, b.clientWidth - 4), {}).svg; }
  let edTimer = 0;
  function playLoop(et, loops) {
    Sound.ac(); const M = METERS[et.m], sd = (60 / et.bpm) * M.unit, len = et.bars * M.steps; let n = 0; const t0 = Sound.now() + 0.1;
    const id = setInterval(() => { while (t0 + n * sd < Sound.now() + 0.2) { if (loops && n >= loops * len) { clearInterval(id); return; } const s = n % len, t = t0 + n * sd + (et.sw && n % 2 ? (et.sw / 100) * sd / 3 : 0); for (const k in et.tr) { const ch = et.tr[k][s]; if (ch !== '-') Sound.drum(k, t, ch); } n++; } }, 25);
    return id;
  }
  function edPlay() { edStop(); edTimer = playLoop(edEtude(), 0); }
  function edStop() { clearInterval(edTimer); edTimer = 0; }
  const b64 = (s) => btoa(unescape(encodeURIComponent(s))), unb64 = (s) => decodeURIComponent(escape(atob(s)));

  /* --- outils --- */
  const MT = { bpm: 100, beats: 4, sub: 1, timer: 0, on: false };
  function metroStart() { metroStop(); Sound.ac(); MT.on = true; let n = 0; const t0 = Sound.now() + 0.08; MT.timer = setInterval(() => { const d = 60 / MT.bpm / MT.sub; while (t0 + n * d < Sound.now() + 0.2) { const t = t0 + n * d; if (n % MT.sub === 0) { const beat = (n / MT.sub) % MT.beats; Sound.click(t, beat === 0); setTimeout(() => { $$('#mt-dots i').forEach((e, i) => e.classList.toggle('on', i === beat)); }, Math.max(0, (t - Sound.now()) * 1000)); } else Sound.sub(t); n++; } }, 25); const b = $('[data-act="metro"]'); if (b) b.textContent = 'Arrêter'; }
  function metroStop() { if (!MT.on) return; clearInterval(MT.timer); MT.on = false; const b = $('[data-act="metro"]'); if (b) b.textContent = 'Démarrer'; }
  let taps = [];

  const rnd = (n) => Math.floor(Math.random() * n), pick = (a) => a[rnd(a.length)];
  function makeSight(lvl) {
    let hh = '', sn = '', bd = '';
    for (let b = 0; b < 2; b++) {
      hh += lvl === 3 ? pick(['x-xx', 'xx-x', 'x-x-', 'xxx-']).repeat(4) : (lvl === 2 && rnd(3) === 0 ? 'x-x-x-x-x-x-x-o-' : 'x-x-'.repeat(4));
      const s = Array(16).fill('-'), k = Array(16).fill('-');
      let b1 = 4, b2 = 12; if (lvl === 3 && rnd(2)) { if (rnd(2)) b1 = pick([3, 5, 6]); else b2 = pick([11, 13, 14]); }
      s[b1] = lvl > 1 ? 'O' : 'o'; s[b2] = lvl > 1 ? 'O' : 'o';
      if (lvl > 1) for (let i = 0; i < lvl; i++) { const p = pick([1, 3, 5, 7, 9, 11, 13, 15]); if (s[p] === '-') s[p] = 'g'; }
      k[0] = 'o'; const pool = lvl === 1 ? [6, 8, 10, 14] : [2, 3, 6, 7, 8, 10, 11, 14, 15];
      for (let i = 0; i < (lvl === 1 ? 1 + rnd(2) : 2 + rnd(2)); i++) { const p = pick(pool); if (s[p] === '-') k[p] = 'o'; }
      sn += s.join(''); bd += k.join('');
    }
    return { id: 'tool.sight', tool: true, t: 'Lecture à vue · ' + LEVELS[lvl].toLowerCase(), bpm: [0, 76, 80, 84][lvl], m: '4/4s', bars: 2, lvl, tr: { hh, sn, bd } };
  }

  /* dictée rythmique : on entend une mesure, on la reconstruit */
  const DC = { pat: null, user: null, checked: false, timer: 0, lvl: 1 };
  function dcNew() {
    const sn = Array(8).fill(false), bd = Array(8).fill(false);
    bd[0] = true; sn[2] = true; sn[6] = true;
    const extra = DC.lvl === 1 ? 1 + rnd(2) : 2 + rnd(3);
    for (let i = 0; i < extra; i++) { const p = pick([1, 3, 4, 5, 7]); if (!sn[p]) bd[p] = true; }
    if (DC.lvl === 2 && rnd(2)) { sn[6] = false; const p = pick([5, 7]); sn[p] = true; bd[p] = false; }
    DC.pat = { sn, bd }; DC.user = { sn: Array(8).fill(false), bd: Array(8).fill(false) }; DC.checked = false;
  }
  const dcEt = (p) => ({ t: 'Dictée', m: '4/4s', bpm: 84, bars: 1, tr: { hh: 'x-x-x-x-x-x-x-x-', sn: p.sn.map((v) => (v ? 'o-' : '--')).join(''), bd: p.bd.map((v) => (v ? 'o-' : '--')).join('') } });
  function dcStop() { clearInterval(DC.timer); DC.timer = 0; }
  function dcHtml() {
    if (!DC.pat) dcNew();
    const row = (k, l) => `<div class="grow"><span>${l}</span>${DC.user[k].map((v, i) => { const want = DC.pat[k][i]; const cls = DC.checked ? (v && want ? 'right' : v && !want ? 'wrong' : !v && want ? 'missed' : '') : ''; return `<button class="cell ${i % 2 === 0 ? 'b' : ''} ${cls}" data-dc="${k}:${i}" data-v="${v ? 'o' : '-'}" aria-label="${l}, croche ${i + 1}">${v || (DC.checked && want) ? '●' : ''}</button>`; }).join('')}</div>`;
    const ok = DC.checked && ['sn', 'bd'].every((k) => DC.user[k].every((v, i) => v === DC.pat[k][i]));
    return `<div class="opts"><button class="go" data-act="dc-play"><span class="pl" aria-hidden="true"></span>Écouter</button><button data-act="dc-check">Vérifier</button><button data-act="dc-new">Nouvelle dictée</button><label class="sel">Niveau <select id="dc-lvl"><option value="1" ${DC.lvl === 1 ? 'selected' : ''}>Simple</option><option value="2" ${DC.lvl === 2 ? 'selected' : ''}>Corsé</option></select></label></div>
      <div class="grid scroll"><div class="gbar" style="--n:8"><div class="grow head"><span></span>${[1, 'et', 2, 'et', 3, 'et', 4, 'et'].map((l, i) => `<i class="${i % 2 ? '' : 'b'}">${l}</i>`).join('')}</div>${row('sn', 'Caisse claire')}${row('bd', 'Grosse caisse')}</div></div>
      ${DC.checked ? `<p><b>${ok ? 'Tout juste.' : 'Pas encore.'}</b> ${ok ? 'Voici ce que tu as entendu, écrit en partition :' : 'Vert : trouvé. Rouge : en trop. Pointillés : il manquait une note. La réponse :'}</p><div class="sheet"><div class="scroll">${Notation.render(dcEt(DC.pat), 560, {}).svg}</div></div>` : '<p class="muted">Le charley joue toutes les croches. Écoute, puis place la caisse claire et la grosse caisse.</p>'}`;
  }

  function viewTools() {
    const midiTxt = midi.state === 'on' ? (midiInputs().length ? 'Connecté : ' + esc(midiInputs().join(', ')) + '.' : 'MIDI autorisé, mais aucun appareil détecté. Branche ta batterie en USB.') : midi.state === 'none' ? 'Ce navigateur ne gère pas le MIDI. Utilise Chrome ou Edge sur ordinateur ou sur Android.' : midi.state === 'refused' ? 'L’accès MIDI a été refusé ou n’est pas disponible dans cette page.' : 'Branche ta batterie en USB, puis autorise le MIDI.';
    view.innerHTML = `<section class="tools"><header class="page-h"><p class="eyebrow">Outils</p><h1>L’oreille, l’œil et le tempo.</h1></header>
      <div class="tgrid">
      <article class="tool" style="--h:12"><h2>Test de régularité</h2><p>En avance ou en retard ? Quatre mesures de caisse claire sur 2 et 4, et l’appli mesure ton écart moyen en millisecondes.</p><a class="btn go" href="#jouer" data-et="tool.timing">Lancer le test</a></article>
      <article class="tool" style="--h:200"><h2>Lecture à vue</h2><p>Deux mesures que tu n’as jamais vues, tirées au hasard. Lis-les, puis joue-les du premier coup.</p><div class="opts">${[1, 2, 3].map((l) => `<a class="btn" href="#jouer" data-sight="${l}">${LEVELS[l]}</a>`).join('')}</div></article>
      <article class="tool wide" style="--h:285"><h2>Dictée rythmique</h2><div id="dc">${dcHtml()}</div></article>
      <article class="tool" style="--h:42"><h2>Métronome</h2><div class="opts"><label class="sel">Tempo <input id="mt-bpm" type="number" min="30" max="260" value="${MT.bpm}"> BPM</label><label class="sel">Temps <select id="mt-beats">${[2, 3, 4, 5, 6, 7].map((n) => `<option ${n === MT.beats ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="sel">Subdivision <select id="mt-sub">${[[1, 'Noires'], [2, 'Croches'], [3, 'Triolets'], [4, 'Doubles']].map(([v, l]) => `<option value="${v}" ${v === MT.sub ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        <div id="mt-dots" class="dots">${'<i></i>'.repeat(MT.beats)}</div><button class="go" data-act="metro">Démarrer</button></article>
      <article class="tool" style="--h:330"><h2>Tap tempo</h2><p>Frappe le tempo d’un morceau sur le bouton, une touche ou ta batterie.</p><div class="tap"><button class="go" data-pad="">Tape ici</button><output id="tap-out">— BPM</output><button data-act="tap-use">Envoyer au métronome</button></div></article>
      <article class="tool wide" style="--h:160"><h2>Vérifier ma batterie MIDI</h2><p>${midiTxt}</p>${midi.state === 'on' ? '' : '<button data-act="midi">Activer le MIDI</button>'}<ul id="midi-log" class="log">${midiLogHtml()}</ul></article>
      <article class="tool wide" style="--h:258"><h2>Lire une partition de batterie</h2><div class="sheet"><div id="legend-score" class="scroll"></div></div>
        <ul class="read"><li><b>Croix au-dessus de la portée</b> : charley. Avec un petit rond : charley ouvert.</li><li><b>Croix sur la ligne du haut</b> : ride. Losange : cloche de la ride. Croix sur une ligne supplémentaire : crash.</li><li><b>Note pleine dans le troisième interligne</b> : caisse claire. Entre parenthèses : ghost note. Avec un chevron : accent.</li><li><b>Notes pleines plus haut et plus bas</b> : tom aigu, tom médium, tom basse, de haut en bas.</li><li><b>Hampe vers le bas</b> : les pieds. Note pleine en bas : grosse caisse. Croix sous la portée : charley au pied.</li><li><b>Sous la portée</b> : le décompte « 1 e et a », et le doigté quand il compte (D droite, G gauche).</li></ul></article>
      </div></section>`;
    const lg = $('#legend-score');
    lg.innerHTML = Notation.render({ t: 'Légende', m: '4/4s', bars: 2, tr: { cr: 'x---------------' + '-'.repeat(16), hh: '--x-x-o-x-x-x-x-' + '-'.repeat(16), rd: '-'.repeat(16) + 'x-b-------------', sn: '----o--g----O---' + '----o-----------', t1: '-'.repeat(16) + '--------o-------', t2: '-'.repeat(16) + '----------o-----', ft: '-'.repeat(16) + '------------o-o-', bd: 'o-------o-o-----' + 'o-------o-------', hf: '-'.repeat(16) + '----x-------x---' } }, Math.max(300, lg.clientWidth - 4), {}).svg;
    tapHook = (t) => { taps = taps.filter((x) => t - x < 2500); taps.push(t); if (taps.length > 1) { const k = Math.min(taps.length, 9); const iv = (taps[taps.length - 1] - taps[taps.length - k]) / (k - 1); $('#tap-out').textContent = Math.round(60000 / iv) + ' BPM'; } };
  }

  /* --- progrès --- */
  const FIX = { bd: 'bd', sn: 'bb', hh: 'hh', rd: 'jazz', hf: 'jazz', t1: 'fill', t2: 'fill', ft: 'fill', cr: 'bases' };
  function diagnose() {
    const hs = S.hist.slice(-40); if (hs.length < 3) return '<p class="empty">Joue encore quelques passages en mode Évaluer : le bilan apparaît à partir de trois.</p>';
    const per = {}, on = [0, 0], off = [0, 0]; let sum = 0, n = 0;
    for (const q of hs) { for (const k in q.per) { const a = per[k] || (per[k] = [0, 0, 0, 0]); q.per[k].forEach((v, i) => { a[i] += v; }); sum += q.per[k][2]; n += q.per[k][3]; } on[0] += q.on[0]; on[1] += q.on[1]; off[0] += q.off[0]; off[1] += q.off[1]; }
    const out = [], pc = (a) => Math.round((100 * a[0]) / Math.max(1, a[1])), link = (ck) => { const c = COURSES.find((x) => x.k === ck); return c ? `<button data-course="${ck}" data-goto="1">Travailler « ${esc(c.t)} »</button>` : ''; };
    const worst = Object.entries(per).filter(([, a]) => a[1] >= 12).sort((a, b) => pc(a[1]) - pc(b[1]))[0];
    if (worst && pc(worst[1]) < 85) { const m = worst[1][3] ? worst[1][2] / worst[1][3] : 0; out.push(`<li><p><b>${INSTR[worst[0]]} : en place ${pc(worst[1])} % du temps</b>${Math.abs(m) >= 8 ? `, en moyenne ${Math.abs(Math.round(m))} ms ${m < 0 ? 'en avance' : 'en retard'}` : ''}. C’est l’élément le moins sûr de tes derniers passages.</p>${link(FIX[worst[0]])}</li>`); }
    const mean = n ? sum / n : 0;
    if (Math.abs(mean) >= 12) out.push(`<li><p><b>Tu ${mean < 0 ? 'presses' : 'traînes'} de ${Math.abs(Math.round(mean))} ms en moyenne.</b> ${mean < 0 ? 'Active le clic à trous : il oblige à tenir le tempo sans le devancer.' : 'Baisse le tempo d’un palier et écoute l’exemple avant de jouer.'}</p></li>`);
    if (on[1] >= 12 && off[1] >= 12 && pc(off) < pc(on) - 10) out.push(`<li><p><b>Les notes entre les temps sont moins sûres</b> : ${pc(off)} % en place, contre ${pc(on)} % sur les temps. Le mode Attente aide à les placer une par une.</p>${link('indep')}</li>`);
    return out.length ? `<ul class="diag">${out.join('')}</ul>` : '<p class="empty">Rien à signaler sur tes ' + hs.length + ' derniers passages : placement régulier sur tous les éléments.</p>';
  }
  function viewProgress() {
    const days = []; const d = new Date(); d.setDate(d.getDate() - 13);
    for (let i = 0; i < 14; i++) { days.push([d.toLocaleDateString('fr-FR', { weekday: 'narrow' }), Math.round((S.days[dkey(d)] || 0) / 60), d.getDate()]); d.setDate(d.getDate() + 1); }
    const mx = Math.max(S.settings.goal, ...days.map((x) => x[1]));
    const total = Math.round(Object.values(S.days).reduce((a, b) => a + b, 0) / 60), played = Object.keys(S.prog).filter((id) => findEt(id)).length;
    const valid = ALL.filter((x) => S.prog[x.id] && S.prog[x.id].best >= 90).length;
    const recent = Object.entries(S.prog).filter(([id]) => findEt(id)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 8);
    view.innerHTML = `<section class="progress"><header class="page-h"><p class="eyebrow">Progrès</p><h1>${valid ? `${valid} étude${valid > 1 ? 's' : ''} validée${valid > 1 ? 's' : ''}.` : 'Ta progression s’écrira ici.'}</h1></header>
      <div class="tiles"><div><b>${total}</b><span>minutes de travail</span></div><div><b>${streak()}</b><span>jours d’affilée</span></div><div><b>${valid}</b><span>validées sur ${ALL.length}</span></div><div><b>${played}</b><span>études jouées</span></div></div>
      <h2>Bilan de tes derniers passages</h2>${diagnose()}
      ${dueList().length ? `<h2>À réviser</h2><p class="muted">Études validées qu’il est temps de rejouer pour les garder acquises.</p><div class="ets">${dueList().slice(0, 6).map(etRow).join('')}</div>` : ''}
      <h2>Quatorze derniers jours</h2>
      <div class="days">${days.map(([w, m, dn]) => `<div title="${m} min"><span class="v">${m || ''}</span><i class="${m >= S.settings.goal ? 'full' : ''}" style="height:${Math.max(2, (100 * m) / mx)}%"></i><span>${w}</span><span class="dn">${dn}</span></div>`).join('')}</div>
      <p class="muted">Objectif : ${S.settings.goal} minutes par jour. Les barres pleines sont les jours où il est atteint.</p>
      <h2>Par cours</h2>
      <div class="cprog">${COURSES.map((c) => { const all = c.units.flatMap((u) => u.e), ok = all.filter((x) => S.prog[x.id] && S.prog[x.id].best >= 90).length; return `<div style="--h:${HUES[c.k]}"><span>${esc(c.t)}</span><div class="bar"><i style="width:${(100 * ok) / all.length}%"></i></div><span class="count">${ok} / ${all.length}</span></div>`; }).join('')}</div>
      <h2>Dernières études</h2>
      ${recent.length ? `<div class="ets">${recent.map(([id]) => etRow(findEt(id))).join('')}</div>` : '<p class="empty">Rien encore. Joue une étude en mode Évaluer et elle apparaîtra ici.</p>'}
    </section>`;
  }

  /* --- réglages --- */
  function viewSettings() {
    const s = S.settings;
    const mapOf = (k) => Object.entries(S.midi).filter(([, v]) => v === k).map(([n]) => n).join(', ');
    view.innerHTML = `<section class="settings"><header class="page-h"><p class="eyebrow">Réglages</p><h1>Ton matériel, tes préférences.</h1></header><div class="tgrid">
      <article class="tool wide"><h2>Batterie électronique (USB MIDI)</h2>
        <p>${midi.state === 'on' ? (midiInputs().length ? 'Connecté : ' + esc(midiInputs().join(', ')) + '. Chaque pad est reconnu séparément, nuances comprises.' : 'MIDI autorisé, aucun appareil détecté. Branche la batterie en USB puis rallume-la.') : midi.state === 'none' ? 'Ce navigateur ne gère pas le MIDI. Sur iPhone et iPad aucun navigateur ne le permet : utilise le micro ou les pads à l’écran. Sur ordinateur et sur Android, ouvre FD Groove dans Chrome ou Edge.' : midi.state === 'refused' ? 'L’accès MIDI a été refusé, ou cette page est affichée dans un cadre qui l’interdit. Ouvre FD Groove dans son propre onglet.' : 'Branche le module en USB, puis autorise le MIDI.'}</p>
        ${midi.state === 'on' ? '' : '<button class="go" data-act="midi">Activer le MIDI</button>'}
        <h3>Associer les pads</h3><p class="muted">Si un pad n’est pas reconnu : touche « Apprendre », puis frappe le pad.</p>
        <div class="learn">${INSTR_ORDER.map((k) => `<div><span>${INSTR[k]}</span><small>${mapOf(k) ? 'note ' + mapOf(k) : 'standard'}</small><button data-learn="${k}" ${midi.state === 'on' ? '' : 'disabled'}>${midiLearn === k ? 'Frappe le pad…' : 'Apprendre'}</button></div>`).join('')}</div>
        ${Object.keys(S.midi).length ? '<button data-act="midi-reset">Revenir aux notes standard</button>' : ''}</article>
      <article class="tool"><h2>Batterie acoustique (micro)</h2>
        <p>Le micro évalue le placement et la force de chaque coup, sans distinguer les fûts. Joue le clic au casque pour qu’il ne soit pas capté. ${mic.state === 'refused' ? '<b>Accès au micro refusé ou indisponible dans cette page.</b> Ouvre FD Groove dans son propre onglet et autorise le micro.' : ''}</p>
        <div class="opts"><button class="go" data-act="mic">${mic.on ? 'Couper le micro' : 'Activer le micro'}</button><span id="mic-led" class="led ${mic.on ? 'live' : ''}">${mic.on ? 'à l’écoute' : 'coupé'}</span></div>
        <label class="sel">Sensibilité <input id="set-sens" data-set="sens" type="range" min="1" max="10" value="${s.sens}"></label></article>
      <article class="tool"><h2>Latence et tolérance</h2>
        <p>Avec un casque Bluetooth ou une tablette, le son arrive en retard. Calibre une fois : douze clics, tu frappes dessus, l’appli mesure le décalage.</p>
        <div class="opts"><button class="go" data-act="calib">Calibrer</button><button data-pad="" class="pill">Frapper ici</button></div><span id="cal-msg" class="muted" role="status"></span>
        <label class="sel">Compensation <input id="set-lat" data-set="lat" type="number" min="-50" max="400" value="${s.lat}"> ms</label>
        <label class="sel">Tolérance <select id="set-tol" data-set="tol">${[[25, 'Stricte (±25 ms)'], [40, 'Normale (±40 ms)'], [60, 'Souple (±60 ms)']].map(([v, l]) => `<option value="${v}" ${s.tol === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></article>
      <article class="tool"><h2>Affichage et séance</h2>
        <label class="sw"><input type="checkbox" id="set-counts" data-set="counts" ${s.counts ? 'checked' : ''}><span>Décompte « 1 e et a » sous la partition</span></label>
        <label class="sw"><input type="checkbox" id="set-own" data-set="own" ${s.own ? 'checked' : ''}><span>Faire sonner mes frappes au clavier et à l’écran</span></label>
        <label class="sel">Objectif quotidien <select id="set-goal" data-set="goal">${[5, 10, 15, 20, 30, 45].map((v) => `<option value="${v}" ${s.goal === v ? 'selected' : ''}>${v} min</option>`).join('')}</select></label>
        <label class="sel">Apparence <select id="set-look" data-set="look">${[[0, 'Claire'], [1, 'Sombre'], [2, 'Comme l’appareil']].map(([v, l]) => `<option value="${v}" ${(s.look || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <button data-act="onb">Revoir la présentation</button></article>
      <article class="tool"><h2>Clavier</h2><p class="keys">${Object.entries(KEYS).map(([k, v]) => `<span><kbd>${k.toUpperCase()}</kbd> ${INSTR[v]}</span>`).join('')}<span><kbd>espace</kbd> tout fût</span></p></article>
      <article class="tool wide"><h2>Mes données</h2><p>Tout reste sur cet appareil. Pour passer du téléphone à la tablette, copie le texte de sauvegarde ici et colle-le là-bas.</p>
        <textarea id="backup" rows="3" aria-label="Sauvegarde"></textarea><div class="savebar"><button data-act="export">Générer et copier la sauvegarde</button><button data-act="import">Restaurer depuis ce texte</button><button data-act="bk-file">${ico('dl')}Télécharger en fichier</button><label class="filebtn">Restaurer un fichier<input type="file" data-file accept=".json,application/json"></label><button data-act="wipe">Tout effacer</button></div></article>
    </div></section>`;
  }

  /* ---------- actions ---------- */
  let wipeArmed = 0;
  const cyc = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-fav],[data-band],[data-sec],[data-sgdel],[data-sight],[data-et],[data-course],[data-book],[data-lvl],[data-bpm],[data-mode],[data-mute],[data-preset],[data-cell],[data-dc],[data-edit],[data-del],[data-learn],[data-act]');
    if (!t) return; const D = t.dataset;
    if (D.fav) { ev.preventDefault(); if (S.fav[D.fav]) delete S.fav[D.fav]; else S.fav[D.fav] = 1; save(); t.setAttribute('aria-pressed', String(!!S.fav[D.fav])); return; }
    if (D.band) { S.settings.band = D.band; save(); $$('[data-band]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.band === D.band))); $('#band-l').textContent = D.band === 'off' ? '' : Band.STYLES[D.band]; if (D.band !== 'off') { Sound.ac(); Band.setVol(S.settings.bandVol / 100); if (T.mode === 'idle') Band.group(D.band, { t: Sound.now() + 0.05, th: Sound.now() + 0.35, dg: 0.6, g: 0, bar: 0 }); } return; }
    if (D.sec) { const [a, b] = D.sec.split(':').map(Number); applyRange(a, b); return; }
    if (D.sgdel != null) { SG.parts.splice(+D.sgdel, 1); viewEditor(); return; }
    if (D.sight) { sight = makeSight(+D.sight); loadEt(sight); if (location.hash === '#jouer') route(); return; }
    if (D.et) { const x = findEt(D.et); if (x) loadEt(x); if (location.hash === '#jouer') route(); return; }
    if (D.course) { openCourse = D.course; if (D.goto) { location.hash = '#etudes'; return; } viewEtudes(); window.scrollTo(0, 0); return; }
    if (D.book) { const [ck, ui] = D.book.split(':'); const c = ck === 'perso' ? persoCourse() : COURSES.find((x) => x.k === ck); const u = c.units[+ui]; printEts(u.t, c.t + ' · ' + u.e.length + ' études', u.e); return; }
    if (D.lvl != null) { filterLvl = +D.lvl; viewEtudes(); return; }
    if (D.bpm) { setBpm(+D.bpm); return; }
    if (D.mode) { if (T.mode !== 'idle') stop(); S.settings.mode = D.mode; save(); $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === D.mode))); $('#results').hidden = true; hint(MODES.find((m) => m[0] === D.mode)[2]); return; }
    if (D.mute) { S.settings.mute[D.mute] = !S.settings.mute[D.mute]; save(); t.setAttribute('aria-pressed', String(!S.settings.mute[D.mute])); return; }
    if (D.preset != null) { edStop(); edLoad(EDITOR_PRESETS[+D.preset]); ED.editing = null; viewEditor(); return; }
    if (D.cell) { const [k, s] = D.cell.split(':'); const nx = cyc(CYCLE[k], ED.tr[k][+s]); ED.tr[k] = ED.tr[k].slice(0, +s) + nx + ED.tr[k].slice(+s + 1); if (nx !== '-') Sound.drum(k, 0, nx); t.dataset.v = nx; t.textContent = GLYPH(k, nx); edScore(); if (edTimer) edPlay(); return; }
    if (D.dc) { const [k, i] = D.dc.split(':'); DC.user[k][+i] = !DC.user[k][+i]; DC.checked = false; if (DC.user[k][+i]) Sound.drum(k, 0, 'o'); $('#dc').innerHTML = dcHtml(); return; }
    if (D.edit) { const x = S.custom.find((y) => y.id === D.edit); if (x) { edLoad(x); ED.editing = x.id; viewEditor(); window.scrollTo(0, 0); } return; }
    if (D.del) { S.custom = S.custom.filter((y) => y.id !== D.del); delete S.prog[D.del]; delete S.fav[D.del]; save(); viewEditor(); return; }
    if (D.learn) { midiLearn = midiLearn === D.learn ? null : D.learn; viewSettings(); return; }
    const A = {
      go: () => { if (T.mode !== 'idle') return stop(); const m = S.settings.mode; if (m === 'wait') startWait(); else start(m); },
      'bpm-': () => setBpm(T.bpm - 2), 'bpm+': () => setBpm(T.bpm + 2),
      prev: () => { loadEt(ALL[ALL.indexOf(T.et) - 1]); viewPlay(); }, nextet: () => { loadEt(ALL[ALL.indexOf(T.et) + 1]); viewPlay(); },
      'au-play': () => { const el = AU.el; if (!el) return; if (el.paused) { if (T.mode !== 'idle') stop(); el.play().then(auPaint, () => toast('Lecture impossible : touche encore Lecture.')); } else { el.pause(); auPaint(); } },
      'au-a': () => { AU.a = AU.el.currentTime; if (AU.b <= AU.a) AU.b = 0; auPaint(); toast(AU.b ? 'Boucle réglée.' : 'Début posé. Laisse jouer, puis touche « Fin de boucle ici ».'); },
      'au-b': () => { if (AU.el.currentTime - AU.a < 0.5) return toast('La fin doit venir après le début de la boucle.'); AU.b = AU.el.currentTime; AU.el.currentTime = AU.a; auPaint(); toast('Boucle réglée : le passage tourne en rond.'); },
      'au-x': () => { AU.a = AU.b = 0; auPaint(); },
      'sg-add': () => { const src = sgSources().find((q) => q.id === $('#sg-src').value); if (!src) return; SG.parts.push({ src, n: +$('#sg-n').value }); viewEditor(); },
      'sg-make': () => {
        const p0 = SG.parts[0].src, st = METERS[p0.m].steps, tr = {}; let bars = 0;
        for (const { src, n } of SG.parts) { if (bars + src.bars * n > 160) { toast('Le morceau est limité à 160 mesures : les dernières parties sont laissées de côté.'); break; } for (const k of INSTR_ORDER) { if (!tr[k]) tr[k] = '-'.repeat(bars * st); tr[k] += ((src.tr[k] || '') + '-'.repeat(999)).slice(0, src.bars * st).repeat(n); } bars += src.bars * n; }
        for (const k of INSTR_ORDER) if (!/[^-]/.test(tr[k])) delete tr[k];
        const x = normCustom({ id: 'perso.' + Date.now().toString(36), t: (SG.name || 'Mon morceau').slice(0, 60), m: p0.m, bpm: p0.bpm, sw: p0.sw || 0, tr });
        S.custom.push(x); save(); SG.parts = []; SG.name = ''; viewEditor(); toast('« ' + x.t + ' » créé : ' + x.bars + ' mesures, rangé dans Mes études.');
      },
      ses: () => { SES = { steps: sesBuild(), i: 0, began: Date.now() }; clearInterval(SES.timer); SES.timer = setInterval(sesTick, 1000); sesGo(0); },
      'ses-next': () => sesGo(SES.i + 1), 'ses-quit': () => { clearInterval(SES.timer); SES = null; const e = $('#ses'); if (e) e.remove(); },
      focus: () => { const on = document.body.classList.toggle('focus'); try { if (on) document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* non géré, sur iPhone par exemple */ } t.setAttribute('aria-pressed', String(on)); if (T.mode === 'idle') drawScore(); },
      png: () => downloadPng(T.et), mid: () => saveMidi(T.et), 'ed-mid': () => saveMidi(Object.assign(edEtude(), { t: ED.name || 'Mon groove' })),
      'bk-file': () => dl(new Blob([JSON.stringify(S)], { type: 'application/json' }), 'fd-groove-sauvegarde.json', 'Sauvegarde téléchargée.'), print: () => printEts(T.et.t, sigOf(T.et) + ' · ' + T.et.bpm + ' BPM', [T.et]),
      courses: () => { openCourse = null; viewEtudes(); }, favs: () => { favOnly = !favOnly; viewEtudes(); },
      'ed-play': edPlay, 'ed-stop': edStop, 'ed-clear': () => { edStop(); ED.tr = {}; edFit(); viewEditor(); },
      'ed-save': () => { const x = normCustom(Object.assign(edEtude(), { id: ED.editing || 'perso.' + Date.now().toString(36), t: ED.name || 'Mon groove' })); const i = S.custom.findIndex((y) => y.id === x.id); if (i >= 0) S.custom[i] = x; else S.custom.push(x); ED.editing = x.id; save(); viewEditor(); toast('Enregistré dans Mes études.'); },
      'ed-work': () => { edStop(); loadEt(normCustom(Object.assign(edEtude(), { id: 'perso.brouillon', t: ED.name || 'Mon groove', tool: true })), ED.bpm); location.hash = '#jouer'; },
      'ed-code': () => { const e = edEtude(); const code = b64(JSON.stringify({ t: e.t, m: e.m, bpm: e.bpm, sw: e.sw, tr: e.tr })); $('#ed-import').value = code; navigator.clipboard.writeText(code).then(() => toast('Code copié. Colle-le dans l’éditeur d’un autre appareil.'), () => toast('Copie impossible ici : le code est dans le champ, sélectionne-le pour le copier.')); },
      'ed-import': () => { try { const p = JSON.parse(unb64($('#ed-import').value.trim())); if (!METERS[p.m] || !p.tr) throw 0; const tr = {}; for (const k of INSTR_ORDER) if (typeof p.tr[k] === 'string') tr[k] = p.tr[k].replace(/[^-xXoOgbr]/g, '-'); edLoad({ t: String(p.t || 'Groove importé').slice(0, 60), m: ['4/4s', '4/4t'].includes(p.m) ? p.m : '4/4s', bpm: Math.max(40, Math.min(220, +p.bpm || 100)), sw: +p.sw || 0, tr }); ED.editing = null; viewEditor(); toast('Groove importé.'); } catch (e) { toast('Ce code n’est pas valide. Copie-le en entier depuis « Copier le code de partage ».'); } },
      'ed-png': () => downloadPng(Object.assign(edEtude(), { t: ED.name || 'Mon groove' })),
      'ed-print': () => { const e = Object.assign(edEtude(), { t: ED.name || 'Mon groove' }); printEts(e.t, sigOf(e) + ' · ' + e.bpm + ' BPM', [e]); },
      'dc-play': () => { dcStop(); DC.timer = playLoop(dcEt(DC.pat), 2); }, 'dc-check': () => { DC.checked = true; $('#dc').innerHTML = dcHtml(); }, 'dc-new': () => { dcStop(); dcNew(); $('#dc').innerHTML = dcHtml(); },
      metro: () => (MT.on ? metroStop() : metroStart()), onb: obStart,
      'tap-use': () => { const v = parseInt($('#tap-out').textContent, 10); if (v) { MT.bpm = Math.max(30, Math.min(260, v)); $('#mt-bpm').value = MT.bpm; toast('Métronome réglé sur ' + MT.bpm + ' BPM.'); } },
      midi: midiConnect, 'midi-reset': () => { S.midi = {}; save(); viewSettings(); }, mic: micToggle, calib: calibrate,
      export: () => { const txt = b64(JSON.stringify(S)); $('#backup').value = txt; navigator.clipboard.writeText(txt).then(() => toast('Sauvegarde copiée.'), () => toast('Copie impossible ici : sélectionne le texte dans le champ.')); },
      import: () => { try { const o = JSON.parse(unb64($('#backup').value.trim())); if (!o.settings || !o.prog) throw 0; S = merge(o); S.custom.forEach(normCustom); save(); viewSettings(); toast('Données restaurées.'); } catch (e) { toast('Ce texte n’est pas une sauvegarde valide.'); } },
      wipe: () => { if (Date.now() - wipeArmed < 4000) { S = fresh(); wipeArmed = 0; save(); viewSettings(); toast('Tout est effacé.'); } else { wipeArmed = Date.now(); toast('Touche encore « Tout effacer » pour confirmer : progrès et études personnelles seront supprimés.'); } },
    };
    if (A[D.act]) A[D.act]();
    const mn = t.closest('details.menu'); if (mn && t.tagName === 'BUTTON') mn.open = false;
  });

  function setBpm(v) {
    T.bpm = Math.max(40, Math.min(220, Math.round(v)));
    const r = $('#bpm'); if (r) r.value = T.bpm; const o = $('#bpm-val'); if (o) o.textContent = T.bpm;
    $$('.ladder button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.bpm === T.bpm)));
    if (T.mode === 'play' || T.mode === 'listen') start(T.mode);
  }
  // sections : blocs de quatre mesures, même lettre pour un même contenu, blocs voisins identiques fusionnés
  function sections(et) {
    if (et.bars < 3) return [];
    const cut = (blk) => {
      const st = METERS[et.m].steps * blk, nb = Math.ceil(et.bars / blk), names = {}, out = []; let L = 0;
      for (let i = 0; i < nb; i++) {
        const g = INSTR_ORDER.map((k) => (et.tr[k] || '').slice(i * st, (i + 1) * st)).join('|'); if (!(g in names)) names[g] = String.fromCharCode(65 + Math.min(25, L++));
        const last = out[out.length - 1], b = Math.min(et.bars, (i + 1) * blk);
        if (last && last.n === names[g]) last.b = b; else out.push({ n: names[g], a: i * blk + 1, b });
      }
      return out;
    };
    // d'abord mesure par mesure ; si le morceau varie trop pour que ce soit lisible, par blocs de quatre
    let out = cut(1); if (out.length > 8) out = cut(4);
    return out.length > 1 && out.length <= 24 ? out : [];
  }
  function applyRange(a, b) {
    stop(); T.range = [a, b]; T.pe = a === 1 && b === T.et.bars ? null : slice(T.et, a, b); T.pl = null; drawScore();
    const sa = $('#bar-a'), sb = $('#bar-b'); if (sa) { sa.value = a; sb.value = b; }
    $$('[data-sec]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.sec === a + ':' + b)));
  }
  function setRange() {
    const a = +$('#bar-a').value; let b = +$('#bar-b').value; if (b < a) { b = a; $('#bar-b').value = b; }
    applyRange(a, b);
  }
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'bpm') { T.bpm = +t.value; $('#bpm-val').textContent = T.bpm; $$('.ladder button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.bpm === T.bpm))); return; }
    if (t.id === 'au-seek') { if (AU.el && AU.el.duration) { AU.el.currentTime = (t.value / 1000) * AU.el.duration; $('#au-t').textContent = mmss(AU.el.currentTime) + ' / ' + mmss(AU.el.duration); } return; }
    if (t.id === 'au-rate') { AU.rate = +t.value; if (AU.el) AU.el.playbackRate = AU.rate / 100; $('#au-rate-v').textContent = AU.rate + ' %'; return; }
    if (t.id === 'sg-name') { SG.name = t.value; return; }
    if (t.id === 'band-vol') { S.settings.bandVol = +t.value; save(); Band.setVol(t.value / 100); return; }
    if (t.id === 'q') { query = t.value; paintList(); return; }
    if (t.id === 'bar-a' || t.id === 'bar-b') { setRange(); return; }
    if (t.dataset.set) { const k = t.dataset.set; S.settings[k] = t.type === 'checkbox' ? t.checked : +t.value; save(); if (k === 'counts' || k === 'tape' || k === 'reps') { if (T.mode !== 'idle') stop(); drawScore(); } if (k === 'tol' || k === 'goal') route(); if (k === 'look') document.documentElement.dataset.theme = ['light', 'dark', ''][S.settings.look]; return; }
    if (t.id === 'ed-name') { ED.name = t.value; return; }
    if (t.id === 'ed-bpm') { ED.bpm = Math.max(40, Math.min(220, +t.value || 100)); if (edTimer) edPlay(); return; }
    if (t.id === 'ed-sw') { ED.sw = +t.value; $('#ed-sw-v').textContent = ED.sw + ' %'; if (edTimer) edPlay(); return; }
    if (t.id === 'ed-bars') { ED.bars = +t.value; edStop(); viewEditor(); return; }
    if (t.id === 'ed-grid') { ED.m = t.value; ED.tr = {}; ED.sw = 0; edStop(); viewEditor(); return; }
    if (t.id === 'ed-full') { ED.full = t.checked; viewEditor(); return; }
    if (t.id === 'dc-lvl') { DC.lvl = +t.value; dcStop(); dcNew(); $('#dc').innerHTML = dcHtml(); return; }
    if (t.id === 'mt-bpm') { MT.bpm = Math.max(30, Math.min(260, +t.value || 100)); return; }
    if (t.id === 'mt-beats') { MT.beats = +t.value; $('#mt-dots').innerHTML = '<i></i>'.repeat(MT.beats); if (MT.on) metroStart(); return; }
    if (t.id === 'mt-sub') { MT.sub = +t.value; if (MT.on) metroStart(); }
  });
  document.addEventListener('change', (ev) => { if (ev.target.id === 'bpm') setBpm(+ev.target.value); if (ev.target.matches('[data-audio]') && ev.target.files[0]) { auLoad(ev.target.files[0]); return; } if (ev.target.matches('[data-file]') && ev.target.files[0]) { importFile(ev.target.files[0]); ev.target.value = ''; } });
  document.addEventListener('toggle', (ev) => { if (ev.target.classList && ev.target.classList.contains('more')) { S.settings.moreOpen = ev.target.open; save(); } }, true);


  /* ---------- première ouverture : présentation en cinq écrans ---------- */
  let OB = null;
  const OB_LV = [['Je débute', 'Je n’ai jamais joué, ou presque.', 'bases'], ['J’ai des bases', 'Je tiens un rythme rock simple.', 'bd'], ['Je joue déjà', 'Je veux gagner en finesse et en indépendance.', 'ghost']];
  const OB_KIT = [['Sans batterie', 'Je tape sur l’écran ou au clavier.', 'Les pads à l’écran suffisent pour commencer. Un casque aide à bien entendre le clic.'], ['Batterie électronique', 'Je la branche en USB.', 'Branche-la sur la tablette, puis va dans Réglages › Activer le MIDI. Chaque fût sera reconnu.'], ['Batterie acoustique', 'Le micro écoute mes coups.', 'Va dans Réglages › Activer le micro, et joue le clic au casque pour qu’il ne soit pas capté.']];
  const obFirst = () => COURSES.find((c) => c.k === OB_LV[OB.lv][2]).units[0].e[0];
  function obStart() {
    OB = { i: 0, name: S.settings.name || '', lv: 0, kit: S.settings.kit || 0, goal: S.settings.goal };
    let e = $('#onb'); if (!e) { e = document.createElement('div'); e.id = 'onb'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Bienvenue dans FD Groove'); document.body.appendChild(e); }
    e.className = ''; document.body.classList.add('onb-on'); obPaint();
  }
  function obPaint() {
    const n = OB.name.trim(), i = OB.i, cell = (on, d, cls) => `<i class="${on ? 'on ' + (cls || '') : ''}" style="--d:${d}"></i>`;
    const demo = `<div class="ob-demo" aria-hidden="true"><div class="ob-grid">${[0, 1, 2].map((r) => `<div>${[0, 1, 2, 3, 4, 5, 6, 7].map((c) => cell(r === 0 || (r === 1 && (c === 2 || c === 6)) || (r === 2 && (c === 0 || c === 4 || c === 5)), c, r === 2 && c === 5 ? 'late' : '')).join('')}</div>`).join('')}<b class="ob-cur"></b></div>
      <p class="ob-key"><span><i class="k ok"></i>en place</span><span><i class="k late"></i>en avance ou en retard</span><span><i class="k miss"></i>manquée</span></p></div>`;
    const pick = (list, key, cur) => `<div class="ob-pick" role="radiogroup">${list.map(([t, d], k) => `<button role="radio" aria-checked="${k === cur}" data-ob="${key}:${k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`;
    const P = [
      `<div class="ob-logo" aria-hidden="true"><i></i><i></i><i></i><i></i></div><h1>Bienvenue dans<br>FD <em>Groove</em></h1><p class="ob-lead">Une partition, ta batterie, et un coach qui écoute chaque coup.</p>
        <label class="ob-name">Comment t’appelles-tu ?<input id="ob-name" type="text" maxlength="24" autocomplete="given-name" placeholder="Ton prénom (facultatif)" value="${esc(OB.name)}"></label>`,
      `<p class="ob-step">Comment ça marche</p><h1>Tu joues, l’appli note chaque coup.</h1>${demo}<p class="ob-lead">La partition avance au tempo. Tu frappes en même temps, et chaque note prend sa couleur. À la fin, tu sais si tu presses ou si tu traînes.</p>`,
      `<p class="ob-step">Ton niveau</p><h1>${n ? esc(n) + ', où en es-tu ?' : 'Où en es-tu ?'}</h1>${pick(OB_LV, 'lv', OB.lv)}<p class="ob-note">Tous les cours restent ouverts : ce choix sert seulement à te proposer la première étude.</p>`,
      `<p class="ob-step">Ton matériel</p><h1>Sur quoi vas-tu jouer ?</h1>${pick(OB_KIT, 'kit', OB.kit)}
        <p class="ob-step ob-gap">Ton objectif par jour</p><div class="ob-goal" role="radiogroup">${[5, 10, 15, 20, 30].map((g) => `<button role="radio" aria-checked="${g === OB.goal}" data-ob="goal:${g}">${g} min</button>`).join('')}</div>`,
      `<div class="ob-ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/><circle class="v" cx="18" cy="18" r="15.9" pathLength="100"/><path d="M11.5 18.5l4.5 4.5 8.5-9.5"/></svg></div>
        <h1>${n ? 'Tout est prêt, ' + esc(n) + '.' : 'Tout est prêt.'}</h1><p class="ob-lead">Ta première étude : <b>${esc(obFirst().t)}</b>, à ${obFirst().bpm} BPM. Objectif : ${OB.goal} minutes par jour.</p><p class="ob-tip">${OB_KIT[OB.kit][2]}</p>`,
    ];
    $('#onb').innerHTML = `<div class="ob-top"><div class="ob-dots" aria-hidden="true">${P.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('')}</div>${i < 4 ? '<button class="ob-skip" data-ob="skip">Passer</button>' : ''}</div>
      <div class="ob-body" data-i="${i}">${P[i]}</div>
      <div class="ob-nav">${i ? '<button class="ob-back" data-ob="back" aria-label="Retour">←</button>' : ''}<button class="go ob-next" data-ob="${i < 4 ? 'next' : 'play'}">${['Commencer', 'Continuer', 'Continuer', 'Continuer', 'Jouer ma première étude'][i]}</button>${i === 4 ? '<button class="ob-home" data-ob="home">Voir d’abord l’accueil</button>' : ''}</div>`;
    const f = $('#onb .ob-next'); if (f && i) f.focus({ preventScroll: true });
  }
  function obEnd(play) {
    const first = obFirst(); S.settings.onb = 1; S.settings.name = OB.name.trim().slice(0, 24); S.settings.goal = OB.goal; S.settings.kit = OB.kit; if (!Object.keys(S.prog).length) S.last = first.id; save();
    const e = $('#onb'); e.className = 'out'; document.body.classList.toggle('onb-on', false); setTimeout(() => { e.innerHTML = ''; e.className = 'gone'; }, 420); OB = null;
    if (play) { loadEt(first); if (location.hash === '#jouer') route(); else location.hash = '#jouer'; toast('Touche Démarrer : quatre clics de décompte, puis c’est à toi.'); } else if (location.hash && location.hash !== '#etudes') location.hash = '#etudes'; else route();
  }
  document.addEventListener('input', (ev) => { if (OB && ev.target.id === 'ob-name') OB.name = ev.target.value; });
  document.addEventListener('keydown', (ev) => { if (OB && ev.key === 'Enter' && ev.target.id === 'ob-name') { OB.i = 1; obPaint(); } });
  document.addEventListener('click', (ev) => {
    const t = OB && ev.target.closest('[data-ob]'); if (!t) return;
    const [a, v] = t.dataset.ob.split(':');
    if (a === 'next') OB.i++; else if (a === 'back') OB.i--; else if (a === 'skip') return obEnd(false); else if (a === 'play') return obEnd(true); else if (a === 'home') return obEnd(false); else OB[a] = +v;
    obPaint();
  });

  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (location.hash === '#jouer' && T.mode === 'idle') drawScore(); if (location.hash === '#editeur') edScore(); }, 150); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (T.mode !== 'idle') stop(); metroStop(); edStop(); dcStop(); } });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.FD = { T, S: () => S, ALL, onboard: obStart, due, dueList, ses: () => SES, start, stop, judge, onHit, importFile };
  route();
  if (!S.settings.onb && !Object.keys(S.prog).length && !S.hist.length) obStart();
})();
