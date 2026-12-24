/* FD Groove — gravure de partition de batterie en SVG. */
'use strict';

const Notation = (() => {
  const YP = { cr: -10, hh: -5, rd: 0, t1: 5, t2: 10, sn: 15, ft: 25, bd: 35, hf: 45 };
  const UP = ['cr', 'hh', 'rd', 't1', 't2', 'sn', 'ft'], DN = ['bd', 'hf'];
  const TOP = 62, ROW_H = 190, BEAM_UP = -36, BEAM_DN = 66;

  const head = (inst, ch, x, y) => {
    let s = '';
    const xh = inst === 'cr' || inst === 'hh' || inst === 'hf' || (inst === 'rd' && ch !== 'b') || ch === 'r';
    if (ch === 'b') s += `<path class="hd" d="M${x - 5},${y} l5,-5 l5,5 l-5,5 z"/>`;
    else if (xh) s += `<path class="hx" d="M${x - 4.2},${y - 4.2} l8.4,8.4 M${x - 4.2},${y + 4.2} l8.4,-8.4"/>`;
    else s += `<ellipse class="hd" cx="${x}" cy="${y}" rx="5.5" ry="3.9" transform="rotate(-22 ${x} ${y})"/>`;
    if (ch === 'g') s += `<text class="par" x="${x - 12}" y="${y + 4.5}">(</text><text class="par" x="${x + 7.5}" y="${y + 4.5}">)</text>`;
    if (inst === 'cr') s += `<path class="ln" d="M${x - 9},${y} h18"/>`;
    return s;
  };

  const beams = (notes, y, dir, M) => {
    // notes: [{x (hampe), off}] dans un groupe ; dir = +1 si les ligatures secondaires descendent (voix du haut)
    let s = '';
    const sx = notes.map((n) => n.x);
    if (notes.length === 1) {
      const o = notes[0].off;
      const nf = o === 0 ? 0 : (M.unit === 0.25 && o % 2 ? 2 : 1);
      for (let i = 0; i < nf; i++) { const yy = y + dir * i * 7; s += `<path class="fl" d="M${sx[0]},${yy} q7,${dir * 4} 5,${dir * 13}"/>`; }
      return s;
    }
    const x1 = sx[0], x2 = sx[sx.length - 1];
    s += `<rect class="bm" x="${x1 - 0.6}" y="${y - (dir > 0 ? 0 : 4)}" width="${x2 - x1 + 1.2}" height="4"/>`;
    if (M.unit === 0.25) {
      const y2 = y + dir * 6.5 - (dir > 0 ? 0 : 4);
      const linked = notes.map(() => false);
      for (let i = 0; i < notes.length - 1; i++) if (notes[i + 1].off - notes[i].off === 1) {
        s += `<rect class="bm" x="${sx[i] - 0.6}" y="${y2}" width="${sx[i + 1] - sx[i] + 1.2}" height="4"/>`;
        linked[i] = linked[i + 1] = true;
      }
      notes.forEach((n, i) => { if (!linked[i] && n.off % 2) { const w = 7; s += `<rect class="bm" x="${i > 0 ? sx[i] - w : sx[i]}" y="${y2}" width="${w}" height="4"/>`; } });
    }
    if (M.tuplet && dir > 0) s += `<text class="tp" x="${(x1 + x2) / 2}" y="${y - 5}">3</text>`;
    return s;
  };

  const countLabel = (M, g, off) => {
    if (M.unit === 0.25) return off === 0 ? String(g + 1) : ['', 'e', 'et', 'a'][off];
    if (M.tuplet) return off === 0 ? String(g + 1) : (off === 1 ? 'ti' : 'ta');
    return null;
  };

  function render(et, W, opts) {
    opts = opts || {};
    const M = METERS[et.m], steps = M.steps, bars = et.bars, total = bars * steps;
    const lead = 34, sigW = 24, padL = 14, padR = 12, minStep = M.unit === 0.5 ? 26 : 15;
    let perRow = 1;
    for (const c of [4, 3, 2, 1]) { if (c > bars && c !== 1) continue; if ((W - lead - sigW - 4) / c - padL - padR >= steps * minStep) { perRow = c; break; } }
    perRow = Math.min(perRow, bars);
    const need = lead + sigW + 4 + (padL + padR + steps * minStep);
    let width = Math.max(W, need);
    if (opts.flow) { perRow = bars; width = Math.max(W, lead + sigW + 4 + bars * (padL + padR + steps * minStep * 1.45)); }
    const rows = Math.ceil(bars / perRow);
    const pos = new Array(total);
    let out = '';
    const rp = et.rp || [], dy = et.dy || [];
    const hasNote = (a, b) => UP.concat(DN).some((k) => et.tr[k] && /[^-]/.test(et.tr[k].slice(a, b)));
    const emptyBar = Array.from({ length: bars }, (_, b) => !hasNote(b * steps, (b + 1) * steps));
    // silences courts de la voix du haut, quand un temps commence par du vide
    const rest8 = (x) => `<circle class="bm" cx="${x - 2.5}" cy="13.5" r="2.3"/><path class="rs" d="M${x - 2.5},14.5 q4.5,1.5 6.5,-2 l-5,15.5"/>`;
    const rest16 = (x) => rest8(x) + `<circle class="bm" cx="${x - 4.3}" cy="20.5" r="2.3"/><path class="rs" d="M${x - 4.3},21.5 q4.5,1.5 6.2,-2"/>`;

    for (let r = 0; r < rows; r++) {
      const y0 = r * ROW_H + TOP, nb = Math.min(perRow, bars - r * perRow);
      const xStart = lead + (r === 0 ? sigW : 0);
      const barW = (width - xStart - 4) / perRow;
      const xEnd = xStart + barW * nb;
      let g = `<g transform="translate(0 ${y0})">`;
      for (let l = 0; l < 5; l++) g += `<path class="ln" d="M4,${l * 10} H${xEnd}"/>`;
      g += `<path class="ln" d="M4,0 V40"/><rect class="bm" x="12" y="10" width="3.4" height="20"/><rect class="bm" x="18.5" y="10" width="3.4" height="20"/>`;
      if (r === 0) g += `<text class="sg" x="${lead + 9}" y="18">${M.sig[0]}</text><text class="sg" x="${lead + 9}" y="38">${M.sig[1]}</text>`;

      for (let b = 0; b < nb; b++) {
        const bar = r * perRow + b, bx = xStart + b * barW;
        const sw = (barW - padL - padR) / steps;
        const last = bar === bars - 1;
        g += last ? `<path class="ln" d="M${bx + barW - 5},0 V40"/><rect class="bm" x="${bx + barW - 2.5}" y="0" width="3" height="40"/>` : `<path class="ln" d="M${bx + barW},0 V40"/>`;
        for (const [ra, rb, rn] of rp) {
          if (ra === bar) g += `<rect class="bm" x="${bx + 1}" y="0" width="3.2" height="40"/><path class="ln" d="M${bx + 7},0 V40"/><circle class="bm" cx="${bx + 11}" cy="15" r="2.1"/><circle class="bm" cx="${bx + 11}" cy="25" r="2.1"/>`;
          if (rb === bar) { const ex = bx + barW - (last ? 6 : 0); g += `<circle class="bm" cx="${ex - 11}" cy="15" r="2.1"/><circle class="bm" cx="${ex - 11}" cy="25" r="2.1"/><path class="ln" d="M${ex - 7},0 V40"/><rect class="bm" x="${ex - 4.2}" y="0" width="3.2" height="40"/>` + (rn > 2 ? `<text class="mr" x="${ex - 8}" y="-16">${rn} fois</text>` : ''); }
        }
        if (emptyBar[bar]) {
          let run = 1, idx = 1; for (let q = bar - 1; q >= 0 && emptyBar[q]; q--) { run++; idx++; } for (let q = bar + 1; q < bars && emptyBar[q]; q++) run++;
          const cx = bx + padL + (barW - padL - padR) / 2;
          g += `<rect class="bm" x="${cx - 7}" y="10" width="14" height="5.5"/>` + (run > 1 ? `<text class="mr" x="${cx}" y="-8">${idx}</text>` : '');
        }
        let off0 = 0;
        M.groups.forEach((glen, gi) => {
          const upN = [], dnN = [];
          for (let o = 0; o < glen; o++) {
            const sInBar = off0 + o, s = bar * steps + sInBar;
            const x = bx + padL + (sInBar + 0.5) * sw;
            pos[s] = { x, row: r };
            const ups = UP.filter((k) => et.tr[k] && et.tr[k][s] !== '-');
            const dns = DN.filter((k) => et.tr[k] && et.tr[k][s] !== '-');
            if (ups.length) {
              const ys = ups.map((k) => YP[k]);
              g += `<path class="st" d="M${x + 5},${Math.max(...ys) - 1} V${BEAM_UP}"/>`;
              let mark = '';
              for (const k of ups) {
                const ch = et.tr[k][s];
                g += `<g class="nt" data-k="${s}:${k}">${head(k, ch, x, YP[k])}</g>`;
                if (ch === 'O' || ch === 'X') mark += `<path class="ac" d="M${x - 4},${BEAM_UP - 13} l9,3.2 l-9,3.2"/>`;
                if (k === 'hh' && ch === 'o') mark += `<circle class="op" cx="${x}" cy="${BEAM_UP - 10}" r="3.2"/>`;
              }
              g += mark;
              upN.push({ x: x + 5, off: o });
            }
            if (dns.length) {
              const ys = dns.map((k) => YP[k]);
              g += `<path class="st" d="M${x - 5},${Math.min(...ys) + 1} V${BEAM_DN}"/>`;
              for (const k of dns) g += `<g class="nt" data-k="${s}:${k}">${head(k, et.tr[k][s], x, YP[k])}</g>`;
              dnN.push({ x: x - 5, off: o });
            }
            if (opts.counts !== false) {
              const lab = countLabel(M, gi, o) ?? String(sInBar + 1);
              g += `<text class="ct${o === 0 ? ' ct1' : ''}" x="${x}" y="94">${lab}</text>`;
            }
            if (et.st && et.st[s] && et.st[s] !== '-') g += `<text class="sk" x="${x}" y="111">${et.st[s] === 'R' ? 'D' : 'G'}</text>`;
          }
          if (upN.length) g += beams(upN, BEAM_UP, 1, M);
          if (upN.length && upN[0].off > 0 && M.unit === 0.25 && !M.tuplet) { const x = bx + padL + (off0 + 0.5) * sw, o1 = upN[0].off; g += o1 === 1 ? rest16(x) : rest8(x) + (o1 === 3 ? `<circle class="bm" cx="${x + 7.5}" cy="16.5" r="1.6"/>` : ''); }
          if (upN.length) { /* ligatures tracées plus haut */ } else if (emptyBar[bar]) { /* pause entière déjà dessinée */ }
          else if (M.unit !== 0.5) { const x = bx + padL + (off0 + 0.5) * sw; g += `<path class="rs" d="M${x - 3},9 l6,7 l-5,6 l6,7 q-8,-3 -5,5"/>`; }
          if (dnN.length) g += beams(dnN, BEAM_DN, -1, M);
          off0 += glen;
        });
      }
      // nuances sous la portée : lettres et soufflets, coupés à la ligne si besoin
      const r0 = r * perRow * steps, r1 = r0 + nb * steps - 1;
      for (const [ds, m, de] of dy) {
        if (m === '<' || m === '>') {
          const a = Math.max(ds, r0), b = Math.min(de, r1); if (a > b) continue;
          const x1 = pos[a].x + (dy.some((q) => q[0] === a && q[1] !== '<' && q[1] !== '>') ? 20 : -2), x2 = pos[b].x + 6;
          g += m === '<' ? `<path class="hp" d="M${x2},107 L${x1},113 L${x2},119"/>` : `<path class="hp" d="M${x1},107 L${x2},113 L${x1},119"/>`;
        } else if (ds >= r0 && ds <= r1) g += `<text class="dn" x="${pos[ds].x}" y="119">${m}</text>`;
      }
      out += g + '</g>';
    }
    const H = rows * ROW_H - (dy.length ? 0 : 8);
    const svg = `<svg class="score" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-label="Partition : ${esc(et.t || '')}">${out}<rect class="cur" x="-99" y="0" width="3" height="92" rx="1.5"/></svg>`;
    return { svg, pos, rowH: ROW_H, top: TOP, width, height: H };
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const EXPORT_CSS = '.ln,.st{stroke:#1b2330;stroke-width:1.1;fill:none}.hd,.bm{fill:#1b2330}.hx,.fl,.rs,.ac{stroke:#1b2330;stroke-width:1.6;fill:none;stroke-linecap:round}.op{stroke:#1b2330;fill:none;stroke-width:1.2}.par{font:13px serif;fill:#1b2330}.sg{font:bold 21px Georgia,serif;fill:#1b2330;text-anchor:middle}.tp{font:italic 11px Georgia,serif;fill:#1b2330;text-anchor:middle}.ct,.sk{font:10px sans-serif;fill:#667;text-anchor:middle}.ct1{font-weight:bold;fill:#1b2330}.dn{font:italic bold 17px Georgia,serif;fill:#1b2330;text-anchor:middle}.mr{font:bold 12px sans-serif;fill:#1b2330;text-anchor:middle}.hp{stroke:#1b2330;stroke-width:1.3;fill:none}.cur{display:none}';

  return { render, esc, EXPORT_CSS };
})();
