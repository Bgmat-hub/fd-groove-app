/* FD Groove — sons de batterie, clic et accompagnement, entièrement synthétisés. */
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

  // ch : caractère de la partition (o, O, g, x, X, b, r) — règle la nuance et la variante
  function drum(inst, t, ch, vel) {
    ac(); t = Math.max(t || 0, ctx.currentTime);
    let v = vel != null ? vel : (ch === 'g' ? 0.22 : (ch === 'O' || ch === 'X' ? 1 : 0.7));
    switch (inst) {
      case 'bd': tone('sine', 150, 42, t, 0.3, 1.0 * v + 0.2, 0.11); tone('triangle', 900, 120, t, 0.03, 0.25 * v); break;
      case 'sn':
        if (ch === 'r') { tone('triangle', 820, 780, t, 0.05, 0.5); hiss('bandpass', 2400, t, 0.03, 0.4, 3); break; }
        hiss('highpass', 1700, t, 0.17, 0.75 * v); tone('triangle', 210, 170, t, 0.09, 0.6 * v); break;
      case 'hh': hiss('highpass', 7200, t, ch === 'o' ? 0.34 : 0.05, (ch === 'o' ? 0.34 : 0.3) * (ch === 'X' ? 1.5 : 1) * (vel != null ? vel + 0.3 : 1)); break;
      case 'hf': hiss('highpass', 6500, t, 0.035, 0.22); break;
      case 't1': tone('sine', 250, 170, t, 0.28, 0.8 * v); break;
      case 't2': tone('sine', 190, 125, t, 0.3, 0.8 * v); break;
      case 'ft': tone('sine', 130, 82, t, 0.36, 0.9 * v); break;
      case 'cr': hiss('highpass', 4200, t, 1.2, 0.42); hiss('bandpass', 9000, t, 0.5, 0.2, 1); break;
      case 'rd':
        if (ch === 'b') { tone('square', 1260, 1260, t, 0.35, 0.09); tone('sine', 2520, 2520, t, 0.3, 0.12); }
        hiss('bandpass', 7800, t, 0.42, 0.22, 2); tone('sine', 3350, 3350, t, 0.16, 0.05); break;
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
  return { ac, now, outLat, drum, click, sub, bass, pad, get ctx() { return ctx; }, get dest() { ac(); return out; } };
})();
