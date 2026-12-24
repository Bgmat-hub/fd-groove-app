/* FD Groove — sons de batterie, clic et accompagnement, entièrement synthétisés (aucun fichier son). */
'use strict';

const Sound = (() => {
  let ctx = null, out = null, noise = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC({ latencyHint: 'interactive' });
      out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 4;
      out.connect(ctx.destination);
      const len = ctx.sampleRate * 1.5; noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  const now = () => (ctx ? ctx.currentTime : 0);
  const outLat = () => (ctx ? (ctx.outputLatency || ctx.baseLatency || 0) : 0);

  function tone(type, f0, f1, t, dec, peak, sweep) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + (sweep || dec));
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dec);
    o.connect(g).connect(out); o.start(t); o.stop(t + dec + 0.02);
  }
  function hiss(ftype, freq, t, dec, peak, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = ftype; f.frequency.value = freq; if (q) f.Q.value = q;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dec);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dec + 0.02);
  }

  /* ---------- batterie : synthèse en couches, pièce et variations de frappe ---------- */
  let kit = null, room = null, metalH = null, metalC = null, openHat = null;
  // « bruit métallique » : somme de partiels inharmoniques, la matière des cymbales
  function metal(n, lo, hi, dur, fixed) {
    const sr = ctx.sampleRate, len = Math.floor(sr * dur), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const fs = (fixed || []).concat(Array.from({ length: n }, () => lo * Math.pow(hi / lo, Math.random())));
    for (const f of fs) { const w = 2 * Math.PI * f / sr, ph = Math.random() * 6.283, am = 0.6 + Math.random() * 0.8; const k = 2 * Math.cos(w); let y1 = am * Math.sin(ph - w), y2 = am * Math.sin(ph - 2 * w); for (let i = 0; i < len; i++) { const y = k * y1 - y2; d[i] += y; y2 = y1; y1 = y; } }
    let mx = 0; for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= mx;
    return buf;
  }
  function setup() {
    if (kit) return;
    kit = ctx.createGain(); kit.gain.value = 0.68; kit.connect(out);
    // petite pièce : réponse impulsionnelle générée (bruit stéréo qui s’éteint et s’assombrit)
    const sr = ctx.sampleRate, len = Math.floor(sr * 0.32), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * k); d[i] = lp * Math.pow(1 - k, 2.6) * (i < sr * 0.004 ? i / (sr * 0.004) : 1); } }
    const cv = ctx.createConvolver(); cv.buffer = ir; room = ctx.createGain(); room.gain.value = 1; room.connect(cv); cv.connect(out);
    metalH = metal(30, 3200, 14000, 1.1, [3140, 4050, 5430, 6790, 8210, 10300]);
    metalC = metal(90, 380, 15000, 2.6);
  }
  const jit = (a) => 1 + (Math.random() - 0.5) * a;
  // une voix : source → filtres → enveloppe → batterie (+ un peu de pièce)
  function voice(src, t, dec, peak, filters, send, att) {
    const g = ctx.createGain(); let n = src;
    for (const [type, freq, q, to, tt] of filters || []) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (q) f.Q.value = q; if (to) f.frequency.exponentialRampToValueAtTime(to, t + (tt || dec)); n.connect(f); n = f; }
    if (att) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att); } else g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dec);
    n.connect(g); g.connect(kit); if (send) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(room); }
    src.start(t, src.buffer ? Math.random() * 0.3 : 0); src.stop(t + dec + 0.03);
    return g;
  }
  function osc(type, f0, f1, t, sweep) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + sweep); return o; }
  function buf(b) { const n = ctx.createBufferSource(); n.buffer = b; return n; }
  function choke(t) { if (openHat) { try { openHat.gain.cancelScheduledValues(t); openHat.gain.setTargetAtTime(0.0001, t, 0.012); } catch (e) { /* déjà éteint */ } openHat = null; } }

  function kick(t, v) {
    const p = jit(0.03);
    voice(osc('sine', 168 * p, 50 * p, t, 0.075), t, 0.34, 0.95 * v + 0.2, null, 0.03);           // corps
    voice(osc('triangle', 96 * p, 46 * p, t, 0.05), t, 0.13, 0.32 * v, [['lowpass', 320]]);        // poussée
    voice(buf(noise), t, 0.014, 0.55 * v, [['lowpass', 1800 + 3600 * v], ['highpass', 500]]);      // batte
  }
  function snare(t, v) {
    const p = jit(0.025), br = 3800 + 9000 * v, a = v > 0.75 ? 0.75 + (v - 0.75) * 0.25 : v;   // l’accent gagne surtout en brillance
    voice(osc('sine', 204 * p, 182 * p, t, 0.05), t, 0.12, 0.5 * a, null, 0.2);                   // peau
    voice(osc('sine', 338 * p, 300 * p, t, 0.04), t, 0.075, 0.26 * a, null, 0.2);
    voice(osc('triangle', 476 * p, 0, t), t, 0.04, 0.1 * a);
    voice(buf(noise), t, 0.13 + 0.1 * v, 0.62 * a, [['highpass', 1300], ['lowpass', br], ['peaking', 4200, 0.8]], 0.24);   // timbre
    voice(buf(noise), t, 0.022, 0.42 * a * a, [['bandpass', 5600, 1]]);                            // claquement
  }
  function stick(t) {
    voice(buf(noise), t, 0.016, 0.7, [['bandpass', 1850, 5]], 0.14);
    voice(osc('triangle', 1060 * jit(0.02), 0, t), t, 0.032, 0.3, null, 0.14); voice(osc('sine', 438, 0, t), t, 0.05, 0.26, null, 0.1);
  }
  function hat(t, ch, lv) {
    choke(t); const open = ch === 'o', acc = ch === 'X' || ch === 'O', dec = open ? 0.46 : 0.05 + 0.02 * Math.random();
    const g = voice(buf(metalH), t, dec, 0.5 * lv, [['highpass', acc ? 6200 : 7000], ['peaking', 9500, 1]], open ? 0.07 : 0.03);
    voice(buf(noise), t, open ? 0.3 : 0.035, 0.16 * lv, [['highpass', 9500]]);
    if (open) openHat = g;
  }
  function pedal(t) { choke(t); voice(buf(metalH), t, 0.045, 0.2, [['highpass', 5200], ['lowpass', 11000]]); voice(buf(noise), t, 0.02, 0.08, [['bandpass', 4200, 2]]); }
  function tom(t, f, v, dec) {
    const p = jit(0.02);
    voice(osc('sine', f * 1.5 * p, f * p, t, 0.07), t, dec, 0.85 * v, null, 0.16);
    voice(osc('sine', f * 2.6 * p, f * 1.7 * p, t, 0.05), t, dec * 0.35, 0.2 * v, null, 0.1);
    voice(buf(noise), t, 0.012, 0.3 * v, [['lowpass', 2400 + 2600 * v], ['highpass', 400]]);
  }
  function crash(t, v) {
    voice(buf(metalC), t, 1.9, 0.68 * v, [['highpass', 2600], ['lowpass', 16000, 0, 5200, 1.5]], 0.1, 0.004);
    voice(buf(noise), t, 0.5, 0.2 * v, [['highpass', 5200], ['lowpass', 15000, 0, 6500, 0.45]], 0.08);
    voice(buf(metalC), t, 0.09, 0.3 * v, [['bandpass', 1300, 0.8]]);                                // coup de baguette
  }
  function ride(t, bell, v) {
    voice(buf(metalC), t, 0.85, 0.42 * v, [['bandpass', 6200, 0.7], ['highpass', 3200]], 0.07);
    voice(buf(noise), t, 0.008, 0.4 * v, [['bandpass', 5200, 2]]);                                  // « ping »
    voice(osc('sine', 2930 * jit(0.01), 0, t), t, 0.16, 0.08 * v);
    if (bell) [[1175, 0.13], [1764, 0.1], [2648, 0.07], [3560, 0.04]].forEach(([f, a]) => voice(osc('sine', f, 0, t), t, 0.55, a, null, 0.08));
  }

  // ch : caractère de la partition (o, O, g, x, X, b, r) — règle la nuance et la variante
  function drum(inst, t, ch, vel) {
    ac(); setup(); t = Math.max(t || 0, ctx.currentTime);
    const v = (vel != null ? vel : (ch === 'g' ? 0.22 : (ch === 'O' || ch === 'X' ? 1 : 0.7))) * jit(0.1);
    switch (inst) {
      case 'bd': kick(t, v); break;
      case 'sn': if (ch === 'r') stick(t); else snare(t, v); break;
      case 'hh': hat(t, ch, (ch === 'X' ? 1.4 : 1) * (vel != null ? vel + 0.3 : 1) * jit(0.12)); break;
      case 'hf': pedal(t); break;
      case 't1': tom(t, 196, v, 0.3); break;
      case 't2': tom(t, 148, v, 0.34); break;
      case 'ft': tom(t, 98, v, 0.44); break;
      case 'cr': crash(t, 0.75 + 0.25 * v); break;
      case 'rd': ride(t, ch === 'b', 0.8 + 0.3 * v); break;
    }
  }
  function click(t, strong) { ac(); tone('square', strong ? 1760 : 1175, strong ? 1760 : 1175, Math.max(t, ctx.currentTime), 0.035, strong ? 0.3 : 0.2); }
  function sub(t) { ac(); tone('square', 880, 880, Math.max(t, ctx.currentTime), 0.02, 0.07); }

  const PROG = [[55, [220, 261.6, 329.6]], [43.65, [174.6, 220, 261.6]], [65.4, [196, 261.6, 329.6]], [49, [196, 246.9, 293.7]]];
  function bass(t, bar, dur) {
    ac(); const f = PROG[bar % 4][0];
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.34, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.12, dur));
    o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function pad(t, bar, dur) {
    ac();
    for (const f of PROG[bar % 4][1]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.06); g.gain.setValueAtTime(0.045, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  return { ac, now, outLat, setup: () => { ac(); setup(); }, drum, click, sub, bass, pad, get ctx() { return ctx; }, get dest() { ac(); return out; } };
})();
