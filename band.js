/* FD Groove — groupe d'accompagnement synthétisé (guitare, basse, piano) et fichiers MIDI. */
'use strict';

const GM_DRUMS = { 35: 'bd', 36: 'bd', 37: 'sn', 38: 'sn', 40: 'sn', 39: 'sn', 42: 'hh', 46: 'hh', 22: 'hh', 26: 'hh', 44: 'hf', 48: 't1', 50: 't1', 45: 't2', 47: 't2', 41: 'ft', 43: 'ft', 49: 'cr', 57: 'cr', 52: 'cr', 55: 'cr', 51: 'rd', 53: 'rd', 59: 'rd' };

const Band = (() => {
  const STYLES = { off: 'Aucun', pop: 'Pop : guitare et basse', rock: 'Rock : guitare saturée', funk: 'Funk : guitare et basse', blues: 'Blues shuffle', jazz: 'Jazz : contrebasse et piano', reggae: 'Reggae : guitare à contretemps', bossa: 'Bossa : guitare et basse' };
  let bus = null, dirt = null, vol = 0.7;
  const cache = {};

  function nodes() {
    const ctx = Sound.ac();
    if (!bus) {
      bus = ctx.createGain(); bus.gain.value = vol; bus.connect(Sound.dest);
      const ws = ctx.createWaveShaper(), n = 512, curve = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(x * 9); }
      ws.curve = curve; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000;
      const g = ctx.createGain(); g.gain.value = 0.2; dirt = ctx.createGain(); dirt.gain.value = 0.9;
      dirt.connect(ws).connect(lp).connect(g).connect(bus);
    }
    return ctx;
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // corde pincée (Karplus-Strong) : une table de bruit recyclée et adoucie, comme une vraie corde
  function string(midi, soft) {
    const key = midi + (soft ? 's' : ''); if (cache[key]) return cache[key];
    const ctx = nodes(), sr = ctx.sampleRate, N = Math.max(2, Math.round(sr / hz(midi))), len = Math.floor(sr * (midi < 45 ? 1.3 : 1.7));
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
    for (let p = 0; p < (soft ? 4 : 1); p++) for (let i = 1; i < N; i++) d[i] = (d[i] + d[i - 1]) / 2;
    const damp = midi < 45 ? 0.997 : 0.9955;
    for (let i = N; i < len; i++) d[i] = (d[i - N] + d[i - N + 1]) * 0.5 * damp;
    return (cache[key] = buf);
  }
  function pluck(midi, t, dur, gain, dest, soft) {
    const ctx = nodes(), s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = string(midi, soft); g.gain.setValueAtTime(gain, t); g.gain.setValueAtTime(gain, t + Math.max(0.02, dur - 0.04)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(g).connect(dest || bus); s.start(t); s.stop(t + dur + 0.02);
  }
  function keys(midi, t, dur, gain) {
    const ctx = nodes(), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(gain * 0.35, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    for (const [type, mul, a] of [['triangle', 1, 1], ['sine', 2, 0.3]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = hz(midi) * mul; og.gain.value = a; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.02); }
    g.connect(bus);
  }
  const chord = (notes, t, dur, gain, dest, strum) => notes.forEach((m, i) => pluck(m, t + i * (strum || 0), dur, gain, dest));

  const P = {
    pop: [[48, [60, 64, 67, 72]], [43, [59, 62, 67, 71]], [45, [57, 60, 64, 69]], [41, [57, 60, 65, 69]]],
    rock: [40, 43, 45, 48],
    funk: [[40, [62, 67, 71, 74]], [40, [62, 67, 71, 74]], [45, [61, 64, 67, 73]], [45, [61, 64, 67, 73]]],
    blues: [45, 45, 45, 45, 50, 50, 45, 45, 52, 50, 45, 52],
    reggae: [[45, [57, 60, 64]], [45, [57, 60, 64]], [50, [57, 62, 65]], [52, [56, 59, 64]]],
    bossa: [[48, [55, 59, 64]], [50, [57, 60, 65]], [43, [55, 59, 65]], [48, [55, 59, 64]]],
    jazz: [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [49, 55, 58, 64]]],
  };

  // un appel par temps : t début du temps, th son contretemps (déjà ternaire si la mesure l'est), dg sa durée
  function group(style, e) {
    if (!P[style]) return; nodes();
    const { t, th, dg, g, bar } = e, half = th - t;
    if (style === 'pop') {
      const [root, tones] = P.pop[bar % 4];
      if (g % 2 === 0) pluck(root, t, dg * 1.9, 0.5, bus, true);
      pluck(tones[(g * 2) % 4], t, dg * 1.4, 0.24); pluck(tones[(g * 2 + 1) % 4], th, dg * 1.2, 0.2);
      if (g === 0) tones.slice(0, 3).forEach((m) => keys(m - 12, t, dg * 3.6, 0.045));
    } else if (style === 'rock') {
      const r = P.rock[bar % 4], pw = [r, r + 7, r + 12];
      chord(pw, t, half * 0.92, 0.5, dirt); chord(pw, th, half * 0.7, 0.36, dirt);
      pluck(r - 12 < 28 ? r : r - 12, t, half, 0.5, bus, true); pluck(r - 12 < 28 ? r : r - 12, th, half * 0.9, 0.4, bus, true);
    } else if (style === 'funk') {
      const [root, tones] = P.funk[bar % 4];
      chord(tones, th, 0.07, 0.2, bus, 0.004); if (g % 2 === 1) chord(tones, t, 0.06, 0.16, bus, 0.004);
      if (g === 0) pluck(root, t, half * 1.6, 0.6, bus, true);
      if (g === 1) pluck(root, th, half * 0.9, 0.5, bus, true);
      if (g === 2) pluck(root + 10, t, half * 0.8, 0.45, bus, true);
      if (g === 3) pluck(root + 12, th, half * 0.6, 0.5, bus, true);
    } else if (style === 'blues') {
      const r = P.blues[bar % 12], top = g % 2 ? r + 9 : r + 7;
      chord([r, top], t, half * 0.95, 0.34); chord([r, top], th, (dg - half) * 0.9, 0.26);
      pluck(r - 12 + [0, 4, 7, 9][g % 4], t, dg * 0.95, 0.55, bus, true);
    } else if (style === 'reggae') {
      const [root, tones] = P.reggae[bar % 4];
      chord(tones, th, 0.11, 0.3, bus, 0.004);
      if (g === 0) pluck(root - 12, t, dg * 1.4, 0.7, bus, true); if (g === 1) pluck(root - 12, th, half, 0.55, bus, true); if (g === 2) pluck(root - 5, t, dg, 0.6, bus, true); if (g === 3) pluck(root - 12, t, dg * 0.9, 0.55, bus, true);
    } else if (style === 'bossa') {
      const [root, tones] = P.bossa[bar % 4], hit = (tt) => tones.forEach((m, i) => pluck(m, tt + i * 0.006, dg * 0.9, 0.2, bus, true));
      if (g === 0 || g === 3) hit(t); if (g === 1) hit(th);
      if (g === 0) pluck(root - 12, t, dg * 1.4, 0.6, bus, true); if (g === 2) pluck(root - 5, t, dg * 1.4, 0.55, bus, true); if (g === 1 || g === 3) pluck(g === 1 ? root - 5 : root - 12, th, half, 0.4, bus, true);
    } else if (style === 'jazz') {
      const [root, tones] = P.jazz[bar % 4], next = P.jazz[(bar + 1) % 4][0];
      const walk = [root, root + (tones[1] - tones[0] === 4 ? 4 : 3), root + 7, next - 1];
      pluck(walk[g % 4], t, dg * 0.95, 0.6, bus, true);
      if (g % 2 === 1) tones.forEach((m) => keys(m, th, dg * 0.8, 0.06));
      if (g === 0 && bar % 2 === 0) tones.forEach((m) => keys(m, t, dg * 1.4, 0.05));
    }
  }
  function setVol(v) { vol = v; if (bus) bus.gain.value = v; }

  /* ----- fichiers MIDI ----- */
  const NOTE = { bd: 36, sn: 38, hh: 42, hf: 44, t1: 50, t2: 47, ft: 43, cr: 49, rd: 51 };
  const vlq = (n) => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
  function toMidi(et) {
    const M = METERS[et.m], ppq = 480, tick = Math.round(M.unit * ppq), ev = [];
    for (const k in et.tr) [...et.tr[k]].forEach((ch, s) => {
      if (ch === '-') return;
      const note = ch === 'r' ? 37 : ch === 'b' ? 53 : (k === 'hh' && ch === 'o' ? 46 : NOTE[k]), vel = ch === 'g' ? 34 : (ch === 'O' || ch === 'X' ? 122 : 92);
      ev.push([s * tick, 0x99, note, vel], [s * tick + Math.min(60, tick - 1), 0x89, note, 0]);
    });
    ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const us = Math.round(60000000 / et.bpm), den = Math.log2(M.sig[1]);
    let tr = [0, 0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xff, 0x58, 4, M.sig[0], den, 24, 8], last = 0;
    for (const [tk, st, n, v] of ev) { tr.push(...vlq(tk - last), st, n, v); last = tk; }
    tr.push(...vlq(Math.max(0, et.bars * M.steps * tick - last)), 0xff, 0x2f, 0);
    const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    return new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, ppq >> 8, ppq & 255, 0x4d, 0x54, 0x72, 0x6b, ...u32(tr.length), ...tr]);
  }
  function fromMidi(buf, name) {
    const d = new Uint8Array(buf); let p = 0;
    const str = (n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d[p++]); return s; };
    const u = (n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + d[p++]; return v; };
    if (str(4) !== 'MThd') throw new Error('pas un fichier MIDI');
    const hl = u(4), fmt = u(2), ntr = u(2), ppq = u(2); p = 8 + hl; void fmt;
    if (ppq & 0x8000) throw new Error('format de temps non géré');
    let bpm = 0, sig = null; const all = [], drums = [];
    for (let tI = 0; tI < ntr && p < d.length; tI++) {
      if (str(4) !== 'MTrk') break; const tl = u(4), end = p + tl; let tick = 0, run = 0;
      while (p < end) {
        let dv = 0, b; do { b = d[p++]; dv = (dv << 7) | (b & 0x7f); } while (b & 0x80); tick += dv;
        let st = d[p]; if (st & 0x80) { p++; if (st < 0xf0) run = st; } else st = run;
        if (st === 0xff) { const type = d[p++]; let len = 0; do { b = d[p++]; len = (len << 7) | (b & 0x7f); } while (b & 0x80); if (type === 0x58 && !sig) sig = [d[p], 1 << d[p + 1]]; if (type === 0x51 && !bpm) bpm = Math.round(60000000 / ((d[p] << 16) | (d[p + 1] << 8) | d[p + 2])); p += len; }
        else if (st === 0xf0 || st === 0xf7) { let len = 0; do { b = d[p++]; len = (len << 7) | (b & 0x7f); } while (b & 0x80); p += len; }
        else { const hi = st & 0xf0, a = d[p++], v = hi === 0xc0 || hi === 0xd0 ? 0 : d[p++]; if (hi === 0x90 && v > 0) { const n = { tick, note: a, v }; all.push(n); if ((st & 15) === 9) drums.push(n); } }
      }
      p = end;
    }
    const notes = (drums.length ? drums : all).filter((n) => GM_DRUMS[n.note]);
    if (!notes.length) throw new Error('aucune note de batterie trouvée');
    // mesure lue dans le fichier ; en 4/4, on choisit la grille (doubles croches ou triolets) qui colle le mieux aux notes
    const key = sig ? sig.join('/') : '4/4', barT = sig ? (ppq * 4 * sig[0]) / sig[1] : ppq * 4;
    const first = Math.floor(Math.min(...notes.map((n) => n.tick)) / barT) * barT;
    const err = (g) => notes.reduce((a, n) => { const r = (n.tick - first) / g; return a + Math.abs(r - Math.round(r)); }, 0);
    let m = ['6/8', '12/8', '9/8', '7/8'].includes(key) && METERS[key] ? key : null, q = ppq / 2;
    if (!m) { m = { '3/4': '3/4s', '2/4': '2/4s', '5/4': '5/4s' }[key] || '4/4s'; q = ppq / 4; if (m === '4/4s' && err(ppq / 3) < err(ppq / 4) * 0.6) { m = '4/4t'; q = ppq / 3; } }
    const per = METERS[m].steps, steps = notes.map((n) => Math.round((n.tick - first) / q)), bars = Math.min(160, Math.ceil((Math.max(...steps) + 1) / per)), len = bars * per, tr = {};
    notes.forEach((n, i) => {
      const s = steps[i]; if (s >= len) return; const k = GM_DRUMS[n.note]; if (!tr[k]) tr[k] = Array(len).fill('-');
      const x = k === 'hh' || k === 'cr' || k === 'rd' || k === 'hf';
      tr[k][s] = n.note === 46 ? 'o' : n.note === 37 ? 'r' : n.note === 53 ? 'b' : x ? 'x' : (k === 'sn' && n.v < 45 ? 'g' : (k === 'sn' && n.v > 112 ? 'O' : 'o'));
    });
    for (const k in tr) tr[k] = tr[k].join('');
    return { t: String(name || 'Import MIDI').replace(/\.(mid|midi)$/i, '').slice(0, 60), m, bpm: Math.max(40, Math.min(220, bpm || 100)), sw: 0, tr };
  }


  /* ---------- import MusicXML (.musicxml, .xml) et MusicXML compressé (.mxl) ---------- */
  // position sur la portée de batterie quand le fichier ne donne pas l'instrument MIDI
  const XML_POS = { F4: 'bd', E4: 'bd', C5: 'sn', E5: 't1', D5: 't2', A4: 'ft', G4: 'ft', B4: 't2', F5: 't1' };
  const XML_POSX = { G5: 'hh', A5: 'cr', B5: 'cr', C6: 'cr', F5: 'rd', E5: 'hh', D4: 'hf', C5: 'sn' };
  function fromXml(text, name) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror') || !doc.querySelector('score-partwise')) throw new Error(doc.querySelector('score-timewise') ? 'MusicXML « timewise » non géré : exporte en « partwise »' : 'pas un fichier MusicXML');
    const txt = (el, sel) => { const e = el && el.querySelector(sel); return e ? e.textContent.trim() : ''; };
    // partie de batterie : clé de percussion, notes sans hauteur ou canal MIDI 10 ; sinon la première
    const parts = [...doc.querySelectorAll('score-partwise > part')];
    const isDrum = (p) => { const sp = doc.querySelector('score-part[id="' + p.getAttribute('id') + '"]'); return [...p.querySelectorAll('clef > sign')].some((c) => c.textContent.trim() === 'percussion') || !!p.querySelector('unpitched') || (sp && txt(sp, 'midi-channel') === '10'); };
    const part = parts.find(isDrum);
    if (!part) throw new Error(parts.length ? 'aucune partie de batterie dans cette partition' : 'partition vide');
    const sp = doc.querySelector('score-part[id="' + part.getAttribute('id') + '"]'), gm = {};
    if (sp) sp.querySelectorAll('midi-instrument').forEach((mi) => { const n = parseInt(txt(mi, 'midi-unpitched'), 10); if (n) gm[mi.getAttribute('id')] = n - 1; });
    let div = 1, sig = null, bpm = 0, trip = 0, straight = 0; const notes = [], measures = [...part.querySelectorAll(':scope > measure')];
    measures.forEach((me, mi) => {
      let pos = 0, last = 0;
      for (const el of me.children) {
        if (el.tagName === 'attributes') { const dv = parseInt(txt(el, 'divisions'), 10); if (dv) div = dv; if (!sig && el.querySelector('time')) sig = [parseInt(txt(el, 'time > beats'), 10) || 4, parseInt(txt(el, 'time > beat-type'), 10) || 4]; }
        else if (el.tagName === 'direction' || el.tagName === 'sound') { const so = el.tagName === 'sound' ? el : el.querySelector('sound'); const tp = so && parseFloat(so.getAttribute('tempo')); const pm = parseFloat(txt(el, 'per-minute')); if (!bpm && (tp || pm)) bpm = Math.round(tp || pm); }
        else if (el.tagName === 'backup') pos -= (parseInt(txt(el, 'duration'), 10) || 0) / div;
        else if (el.tagName === 'forward') pos += (parseInt(txt(el, 'duration'), 10) || 0) / div;
        else if (el.tagName === 'note') {
          if (el.querySelector('grace')) continue;
          const dur = (parseInt(txt(el, 'duration'), 10) || 0) / div, chord = !!el.querySelector('chord'), at = chord ? last : pos;
          if (!chord) { last = pos; pos += dur; }
          if (el.querySelector('rest') || el.querySelector('tie[type="stop"]')) continue;
          const head = txt(el, 'notehead'), hd = el.querySelector('notehead'), x = /x|cross|circle|diamond|triangle/.test(head);
          const key = (txt(el, 'display-step') || txt(el, 'step')) + (txt(el, 'display-octave') || txt(el, 'octave'));
          const iid = el.querySelector('instrument') && el.querySelector('instrument').getAttribute('id'), midi = iid != null ? gm[iid] : undefined;
          const k = (midi != null && GM_DRUMS[midi]) || (x ? XML_POSX[key] : XML_POS[key]) || (midi == null && XML_POSX[key]);
          if (!k) continue;
          if (el.querySelector('time-modification')) trip++; else if (dur && dur < 1) straight++;
          notes.push({ q: mi, at, k, midi, ghost: !!(hd && hd.getAttribute('parentheses') === 'yes'), acc: !!el.querySelector('articulations > accent, articulations > strong-accent'), open: head === 'circle-x' || !!el.querySelector('technical > open-string, technical > open, articulations > open') });
        }
      }
    });
    if (!notes.length) throw new Error('aucune note de batterie trouvée');
    const key = sig ? sig.join('/') : '4/4';
    let m = ['6/8', '12/8', '9/8', '7/8'].includes(key) && METERS[key] ? key : ({ '3/4': '3/4s', '2/4': '2/4s', '5/4': '5/4s' }[key] || '4/4s');
    if (m === '4/4s' && trip > straight) m = '4/4t';
    const M = METERS[m], per = M.steps, first = notes[0].q, bars = Math.min(160, measures.length - first), len = bars * per, tr = {};
    for (const n of notes) {
      const s = (n.q - first) * per + Math.round(n.at / M.unit); if (s < 0 || s >= len || Math.round(n.at / M.unit) >= per) continue;
      if (!tr[n.k]) tr[n.k] = Array(len).fill('-');
      const cym = n.k === 'hh' || n.k === 'cr' || n.k === 'rd' || n.k === 'hf';
      tr[n.k][s] = (n.midi === 46 || (n.k === 'hh' && n.open)) ? 'o' : n.midi === 37 ? 'r' : n.midi === 53 ? 'b' : cym ? (n.acc && n.k === 'hh' ? 'X' : 'x') : (n.k === 'sn' && n.ghost ? 'g' : (n.acc ? 'O' : 'o'));
    }
    for (const k in tr) tr[k] = tr[k].join('');
    const title = txt(doc, 'work-title') || txt(doc, 'movement-title') || String(name || 'Import MusicXML').replace(/\.(musicxml|xml|mxl)$/i, '');
    return { t: title.slice(0, 60), m, bpm: Math.max(40, Math.min(220, bpm || 100)), sw: 0, tr };
  }
  // .mxl : archive ZIP ; on lit la table des fichiers et on décompresse la partition
  async function fromMxl(buf, name) {
    const d = new Uint8Array(buf), v = new DataView(d.buffer, d.byteOffset, d.byteLength), dec = new TextDecoder();
    let e = d.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('fichier .mxl illisible');
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), files = [];
    for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) { const nl = v.getUint16(p + 28, true); files.push({ name: dec.decode(d.subarray(p + 46, p + 46 + nl)), method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), off: v.getUint32(p + 42, true) }); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    const f = files.find((x) => /\.(musicxml|xml)$/i.test(x.name) && !/^META-INF\//i.test(x.name));
    if (!f) throw new Error('aucune partition dans ce fichier .mxl');
    const st = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true), raw = d.subarray(st, st + f.size);
    if (f.method === 0) return fromXml(dec.decode(raw), name);
    if (f.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('ce navigateur ne sait pas ouvrir les .mxl : exporte en .musicxml non compressé');
    const out = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return fromXml(dec.decode(out), name);
  }

  return { STYLES, group, setVol, toMidi, fromMidi, fromXml, fromMxl };
})();
