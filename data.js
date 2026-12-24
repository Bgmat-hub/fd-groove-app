/* FD Groove — programme d'études (contenu original, en partie généré par combinatoire). */
'use strict';

const METERS = {
  '4/4s': { sig: [4, 4], steps: 16, unit: 0.25, groups: [4, 4, 4, 4] },
  '4/4t': { sig: [4, 4], steps: 12, unit: 1 / 3, groups: [3, 3, 3, 3], tuplet: true },
  '3/4s': { sig: [3, 4], steps: 12, unit: 0.25, groups: [4, 4, 4] },
  '2/4s': { sig: [2, 4], steps: 8, unit: 0.25, groups: [4, 4] },
  '5/4s': { sig: [5, 4], steps: 20, unit: 0.25, groups: [4, 4, 4, 4, 4] },
  '6/8': { sig: [6, 8], steps: 6, unit: 0.5, groups: [3, 3] },
  '12/8': { sig: [12, 8], steps: 12, unit: 0.5, groups: [3, 3, 3, 3] },
  '7/8': { sig: [7, 8], steps: 7, unit: 0.5, groups: [2, 2, 3] },
  '9/8': { sig: [9, 8], steps: 9, unit: 0.5, groups: [2, 2, 2, 3] },
};

const INSTR = {
  cr: 'Crash', hh: 'Charley', rd: 'Ride', t1: 'Tom aigu', t2: 'Tom médium',
  sn: 'Caisse claire', ft: 'Tom basse', bd: 'Grosse caisse', hf: 'Charley au pied',
};
const INSTR_ORDER = ['cr', 'hh', 'rd', 't1', 't2', 'sn', 'ft', 'bd', 'hf'];

const COURSES = (() => {
  const HH8 = 'x-x-x-x-x-x-x-x-', HH16 = 'xxxxxxxxxxxxxxxx', HH4 = 'x---x---x---x---';
  const SN24 = '----o-------o---', BD13 = 'o-------o-------';
  const NAMES16 = ['1', '1e', '1et', '1a', '2', '2e', '2et', '2a', '3', '3e', '3et', '3a', '4', '4e', '4et', '4a'];
  const clean = (o) => { const r = {}; for (const k in o) r[k] = o[k].replace(/\s/g, ''); return r; };
  const e = (t, bpm, tr, x) => Object.assign({ t, bpm, m: '4/4s', tr: clean(tr) }, x || {});
  const at = (len, pos, ch) => { const a = Array(len).fill('-'); pos.forEach((p, i) => { a[p] = Array.isArray(ch) ? ch[i] : (ch || 'o'); }); return a.join(''); };
  const where = (pos) => pos.map((p) => NAMES16[p]).join(', ');
  const subsets = (arr, min, max) => {
    const out = [];
    for (let m = 1; m < (1 << arr.length); m++) {
      const s = arr.filter((_, i) => m & (1 << i));
      if (s.length >= min && s.length <= max) out.push(s);
    }
    return out.sort((a, b) => a.length - b.length);
  };
  const cells = () => { const o = []; for (let m = 1; m < 16; m++) o.push([0, 1, 2, 3].map((i) => (m & (8 >> i) ? 'o' : '-')).join('')); return o; };
  const cellName = (c) => [...c].map((ch, i) => (ch !== '-' ? ['1', 'e', 'et', 'a'][i] : null)).filter(Boolean).join(' ');

  const C = [];

  /* 1 — Les bases */
  C.push({ k: 'bases', t: 'Le point de départ', d: 'Premiers grooves, charley ouvert, premiers breaks.', units: [
    { t: 'Premiers grooves', lvl: 1, d: 'Main droite au charley, caisse claire sur 2 et 4, pied sur les temps forts.', e: [
      e('Noires au charley', 70, { hh: HH4, sn: SN24, bd: BD13 }),
      e('Rock en croches', 80, { hh: HH8, sn: SN24, bd: BD13 }),
      e('Deux coups de pied sur le 3', 80, { hh: HH8, sn: SN24, bd: 'o-------o-o-----' }),
      e('Le pied sur le et de 2', 80, { hh: HH8, sn: SN24, bd: 'o-----o-o-------' }),
      e('Pied bavard', 84, { hh: HH8, sn: SN24, bd: 'o-o-----o-o-----' }),
      e('Quatre temps au pied', 90, { hh: HH8, sn: SN24, bd: 'o---o---o---o---' }),
    ] },
    { t: 'Charley ouvert et cymbales', lvl: 1, d: 'Le petit rond au-dessus de la note : charley ouvert. Referme-le sur la note suivante.', e: [
      e('Ouverture avant le 1', 80, { hh: 'x-x-x-x-x-x-x-o-', sn: SN24, bd: BD13 }),
      e('Ouverture sur le et de 2', 80, { hh: 'x-x-x-o-x-x-x-x-', sn: SN24, bd: 'o-------o-o-----' }),
      e('Disco', 110, { hh: 'x-o-x-o-x-o-x-o-', sn: SN24, bd: 'o---o---o---o---' }),
      e('Crash sur le 1', 84, { cr: 'x---------------', hh: '--x-x-x-x-x-x-x-', sn: SN24, bd: 'o-------o-o-----' }),
      e('Groove à la ride', 84, { rd: HH8, hf: '----x-------x---', sn: SN24, bd: 'o-------o-o-----' }),
      e('Cloche de ride sur les temps', 88, { rd: 'b-x-b-x-b-x-b-x-', sn: SN24, bd: 'o-----o-o-------' }),
    ] },
    { t: 'Doubles croches au charley', lvl: 1, d: 'Seize notes par mesure à une main : commence très lentement.', e: [
      e('Doubles au charley', 60, { hh: HH16, sn: SN24, bd: BD13 }),
      e('Doubles et pied sur le et de 3', 60, { hh: HH16, sn: SN24, bd: 'o-------o-o-----' }),
      e('Doubles et pied syncopé', 64, { hh: HH16, sn: SN24, bd: 'o--o----o-o-----' }),
      e('Accent sur chaque temps', 64, { hh: 'XxxxXxxxXxxxXxxx', sn: SN24, bd: 'o-----o-o-------' }),
    ] },
    { t: 'Premiers breaks', lvl: 1, d: 'Une mesure de groove, une mesure de break, et on recommence.', e: [
      e('Break en croches', 80, { hh: HH8 + 'x-x-x-x---------', sn: SN24 + '----o---o-o-o-o-', bd: BD13 + 'o---------------' }),
      e('Break en doubles', 76, { hh: HH8 + 'x-x-x-x---------', sn: SN24 + '----o---oooooooo', bd: BD13 + 'o-----o---------' }),
      e('Descente de toms', 76, { hh: HH8 + '----------------', sn: SN24 + 'oooo------------', t1: '-'.repeat(16) + '----oooo--------', t2: '-'.repeat(16) + '--------oooo----', ft: '-'.repeat(16) + '------------oooo', bd: BD13 + 'o---o---o---o---' }),
      e('Caisse claire puis tom basse', 80, { hh: HH8 + 'x-x-x-x---------', sn: SN24 + '----o---o-o-----', ft: '-'.repeat(16) + '------------o-o-', bd: BD13 + 'o---------------' }),
    ] },
  ] });

  /* 2 — Grosse caisse */
  const bd8 = subsets([2, 6, 8, 10, 14], 1, 3).map((s) => { const p = [0, ...s]; return e('Pied sur ' + where(p), 84, { hh: HH8, sn: SN24, bd: at(16, p) }); });
  const bdCells = cells().map((c) => e('Cellule « ' + cellName(c) + ' »', 72, { hh: HH8, sn: SN24, bd: c + '----' + c + '----' }));
  const bdAround = [];
  for (const b2 of ['---o', '--o-', '--oo', '-o--', '-o-o']) for (const b3 of ['o---', '--o-', 'o-o-', '-o--', 'o--o']) bdAround.push(e('Autour du 2 : ' + where([...('o---' + b2 + b3)].map((c, i) => (c === 'o' ? i : -1)).filter((i) => i >= 0)), 72, { hh: HH8, sn: SN24, bd: 'o---' + b2 + b3 + '----' }));
  const bdDbl = [2, 3, 6, 7, 10, 13, 14].map((p) => { const pos = [...new Set([0, 8, p, p + 1])].sort((a, b) => a - b); return e('Doublé sur ' + NAMES16[p], 66, { hh: HH8, sn: SN24, bd: at(16, pos) }); });
  C.push({ k: 'bd', t: 'Le pied prend la parole', d: 'La grosse caisse sort des temps forts : croches, doubles croches, doublés.', units: [
    { t: 'Croches : le pied voyage', lvl: 1, d: 'Toutes les places du pied en croches, de un à trois coups ajoutés.', e: bd8 },
    { t: 'Une cellule de doubles par temps', lvl: 2, d: 'Les quinze cellules possibles sur un temps, jouées sur le 1 et le 3.', e: bdCells },
    { t: 'Avant et après le backbeat', lvl: 2, d: 'Le pied tourne autour de la caisse claire du 2.', e: bdAround },
    { t: 'Doublés au pied', lvl: 3, d: 'Deux coups rapprochés : garde le second aussi fort que le premier.', e: bdDbl },
  ] });

  /* 3 — Backbeat déplacé */
  const kickFree = (sn) => [...'o-------o-o-----'].map((c, i) => (sn[i] !== '-' ? '-' : c)).join('');
  const bbMove = [];
  for (const p1 of [3, 4, 5, 6]) for (const p2 of [11, 12, 13, 14]) { if (p1 === 4 && p2 === 12) continue; const sn = at(16, [p1, p2]); bbMove.push(e('Backbeat sur ' + where([p1, p2]), 76, { hh: HH8, sn, bd: kickFree(sn) })); }
  const bbDouble = [7, 9, 15, 1, 3, 10].map((p) => { const pos = [4, 12, p].sort((a, b) => a - b); const sn = at(16, pos); return e('Backbeat doublé sur ' + NAMES16[p], 76, { hh: HH8, sn, bd: kickFree(sn) }); });
  const half = ['o---------------', 'o-----o---------', 'o---------o-----', 'o--o------o-----', 'o-----o-------o-', 'o-o-------o--o--'].map((bd, i) => e('Half-time ' + (i + 1), 90, { hh: HH8, sn: '--------o-------', bd }));
  C.push({ k: 'bb', t: 'La caisse claire se déplace', d: 'Le coup de caisse claire anticipé, retardé ou doublé.', units: [
    { t: 'Half-time : le backbeat sur le 3', lvl: 1, d: 'Un seul coup de caisse claire par mesure : le tempo paraît deux fois plus lent.', e: half },
    { t: 'En avance, en retard', lvl: 2, d: 'Chaque backbeat glisse d’une double croche ou d’une croche.', e: bbMove },
    { t: 'Backbeat doublé', lvl: 3, d: 'Un coup de caisse claire en plus du 2 et du 4.', e: bbDouble },
  ] });

  /* 4 — Ghost notes */
  const ghost1 = [1, 3, 5, 7, 9, 11, 13, 15].map((p) => e('Une ghost sur ' + NAMES16[p], 70, { hh: HH8, sn: at(16, [4, 12, p].sort((a, b) => a - b), null).replace(/o/g, (m, i) => (i === p ? 'g' : 'O')), bd: BD13 }));
  const ghost2 = [[7, 9], [3, 11], [1, 9], [7, 15], [5, 13], [3, 7], [9, 11], [11, 15], [1, 7], [9, 15]].map((pp) => e('Ghosts sur ' + where(pp), 70, { hh: HH8, sn: [...at(16, [4, 12, ...pp])].map((c, i) => (c === '-' ? '-' : (i === 4 || i === 12 ? 'O' : 'g'))).join(''), bd: 'o-------o-o-----' }));
  C.push({ k: 'ghost', t: 'Ghost notes : le jeu en finesse', d: 'Notes entre parenthèses : à peine effleurées. Les accents, eux, claquent.', units: [
    { t: 'Une première ghost note', lvl: 1, d: 'Baguette à deux centimètres de la peau pour la ghost, haute pour le backbeat.', e: ghost1 },
    { t: 'Deux ghost notes', lvl: 2, d: 'Les places les plus naturelles, par paires.', e: ghost2 },
    { t: 'Funk en ghost notes', lvl: 3, d: 'Grooves complets, pied syncopé.', e: [
      e('Funk à trois ghosts', 80, { hh: HH8, sn: '----O--g-g--O--g', bd: 'o-----o---o-----' }),
      e('Ghosts avant chaque backbeat', 80, { hh: HH8, sn: '---gO--g---gO---', bd: 'o-----o-o-o-----' }),
      e('Doubles au charley, ghosts au milieu', 66, { hh: HH16, sn: '----O--g-g--O---', bd: 'o--o------o-----' }),
      e('Pied sur les « a »', 76, { hh: HH8, sn: '-g--O--g-g--O-g-', bd: 'o--o----o--o----' }),
      e('Ghosts en chaîne', 72, { hh: HH8, sn: '-g-gO-g--g-gO-g-', bd: 'o-------o-o-----' }),
      e('Funk syncopé', 84, { hh: 'x-x-x-x-x-x-x-o-', sn: '----O--g-g-gO---', bd: 'o--o--o---o-----' }),
    ] },
  ] });

  /* 5 — Charleston */
  const hhCells = cells().map((c) => { const h = c.replace(/o/g, 'x'); return e('Charley « ' + cellName(c) + ' »', 72, { hh: h.repeat(4), sn: SN24, bd: 'o-------o-o-----' }); });
  C.push({ k: 'hh', t: 'Le charley en couleurs', d: 'Motifs de charleston, ouvertures et accents.', units: [
    { t: 'Quinze rythmes de charleston', lvl: 2, d: 'La même cellule sur chaque temps, sous un groove qui ne bouge pas.', e: hhCells },
    { t: 'Ouvertures', lvl: 2, d: 'Ouvre sur la note marquée d’un rond, referme avec le pied sur la suivante.', e: [
      e('Ouvert sur chaque contretemps', 84, { hh: 'x-o-x-o-x-o-x-o-', sn: SN24, bd: 'o---o---o---o---' }),
      e('Ouvert sur le et de 4', 84, { hh: 'x-x-x-x-x-x-x-o-', sn: SN24, bd: 'o-----o-o-------' }),
      e('Ouvert sur le et de 1 et de 3', 84, { hh: 'x-o-x-x-x-o-x-x-', sn: SN24, bd: 'o-------o-o-----' }),
      e('Ouvert sur le a de 2', 72, { hh: 'x-x-x-xox-x-x-x-', sn: SN24, bd: 'o-------o--o----' }),
      e('Ouvert avec le pied', 80, { hh: 'x-x-x-o-x-x-x-o-', sn: SN24, bd: 'o-----o-o-----o-' }),
    ] },
    { t: 'Accents au charley', lvl: 2, d: 'Le chevron au-dessus de la note : joue-la plus fort.', e: [
      e('Accent sur les temps', 84, { hh: 'X-x-X-x-X-x-X-x-', sn: SN24, bd: 'o-------o-o-----' }),
      e('Accent sur les contretemps', 84, { hh: 'x-X-x-X-x-X-x-X-', sn: SN24, bd: 'o-------o-o-----' }),
      e('Doubles, accent sur le et', 64, { hh: 'xxXxxxXxxxXxxxXx', sn: SN24, bd: 'o-------o-o-----' }),
      e('Doubles, accent sur le a', 64, { hh: 'xxxXxxxXxxxXxxxX', sn: SN24, bd: 'o-----o-o-------' }),
    ] },
  ] });

  /* 6 — Indépendance */
  const indep = [];
  for (const [hn, hc] of [['1 et a', 'x-xx'], ['1 e a', 'xx-x'], ['1 e et', 'xxx-'], ['1 a', 'x--x']]) for (const bd of ['o-------o-o-----', 'o--o----o-------', 'o-----o---o-----', 'o--o--o-----o---', 'o-o----o--o-----', 'o--o---o-o------']) indep.push(e('Charley « ' + hn + ' », pied sur ' + where([...bd].map((c, i) => (c === 'o' ? i : -1)).filter((i) => i >= 0)), 66, { hh: hc.repeat(4), sn: SN24, bd }));
  C.push({ k: 'indep', t: 'Mains et pieds séparés', d: 'La main droite tient une cellule pendant que le pied se promène.', units: [
    { t: 'Cellule à la main droite, pied libre', lvl: 2, d: 'Quatre cellules de charley, six lignes de pied.', e: indep },
    { t: 'Avec la main gauche en ghosts', lvl: 3, d: 'Trois voix indépendantes.', e: [
      e('Cellule « 1 et a » et ghosts', 62, { hh: 'x-xx'.repeat(4), sn: '-g--O----g--O---', bd: 'o--o----o-o-----' }),
      e('Cellule « 1 e a » et ghosts', 62, { hh: 'xx-x'.repeat(4), sn: '--g-O-g---g-O---', bd: 'o-------o--o----' }),
      e('Croches et ghosts sur les « e »', 70, { hh: HH8, sn: '-g--Og---g--Og--', bd: 'o--o----o--o----' }),
      e('Croches, ghosts sur les « a »', 70, { hh: HH8, sn: '---gO--g---gO--g', bd: 'o-o-----o-o-----' }),
      e('Ride et charley au pied', 72, { rd: HH8, hf: '--x---x---x---x-', sn: '----O--g-g--O---', bd: 'o-----o---o-----' }),
      e('Ride, pied de charley sur les temps', 72, { rd: 'x-xx'.repeat(4), hf: 'x---x---x---x---', sn: SN24, bd: 'o--o------o-----' }),
    ] },
  ] });

  /* 7 — Triolets et shuffle */
  const T = (t, bpm, tr, x) => Object.assign(e(t, bpm, tr, x), { m: '4/4t' });
  const SH = 'x-xx-xx-xx-x', TR = 'xxxxxxxxxxxx', SNT = '---o-----o--';
  const N12 = ['1', '1·2', '1·3', '2', '2·2', '2·3', '3', '3·2', '3·3', '4', '4·2', '4·3'];
  C.push({ k: 'tri', t: 'Le ternaire : triolets et shuffle', d: 'Chaque temps divisé en trois.', units: [
    { t: 'Sentir le ternaire', lvl: 1, d: 'Compte « 1 ti ta, 2 ti ta ». Le chiffre 3 au-dessus de la ligature signale le triolet.', e: [
      T('Triolets au charley', 66, { hh: TR, sn: SNT, bd: 'o-----o-----' }),
      T('Shuffle', 80, { hh: SH, sn: SNT, bd: 'o-----o-----' }),
      T('Shuffle, pied avant le 3', 80, { hh: SH, sn: SNT, bd: 'o----oo-----' }),
      T('Blues lent', 60, { hh: TR, sn: SNT, bd: 'o----oo----o' }),
      T('Shuffle quatre temps au pied', 90, { hh: SH, sn: SNT, bd: 'o--o--o--o--' }),
    ] },
    { t: 'Le pied en ternaire', lvl: 2, d: 'Un coup de pied ajouté à chaque place du triolet.', e: [1, 2, 4, 5, 6, 7, 8, 10, 11].map((p) => T('Pied sur 1 et ' + N12[p], 76, { hh: SH, sn: SNT, bd: at(12, [0, p]) })) },
    { t: 'Half-time shuffle et backbeats doublés', lvl: 3, d: 'Ghosts sur la deuxième note du triolet, backbeat sur le 3.', e: [
      T('Half-time shuffle', 80, { hh: SH, sn: '------O-----', bd: 'o----o-----o' }),
      T('Half-time shuffle avec ghosts', 76, { hh: SH, sn: '-g--g-O--g--', bd: 'o----o-----o' }),
      T('Half-time, pied sur 2·3 et 4·3', 76, { hh: SH, sn: '-g--g-O-g--g', bd: 'o----o-----o' }),
      ...[2, 5, 8, 11].map((p) => T('Backbeat doublé sur ' + N12[p], 76, { hh: SH, sn: [...at(12, [3, 9, p])].map((c, i) => (c === '-' ? '-' : (i === p ? 'g' : 'O'))).join(''), bd: 'o-----o-----' })),
    ] },
  ] });

  /* 8 — Drum & bass */
  C.push({ k: 'dnb', t: 'Breakbeats et drum & bass', d: 'Pied décalé sur les contretemps, tempo élevé. Monte par paliers.', units: [
    { t: 'Le squelette deux temps', lvl: 2, d: 'Pied sur le 1 et sur le et de 3, caisse claire sur 2 et 4.', e: [
      e('Deux temps', 140, { hh: HH8, sn: SN24, bd: 'o---------o-----' }),
      e('Deux temps, pied en plus', 140, { hh: HH8, sn: SN24, bd: 'o-----o---o-----' }),
      e('Deux temps avec ghost', 140, { hh: HH8, sn: '----O--g----O---', bd: 'o---------o-----' }),
      e('Pied sur le a de 2', 136, { hh: HH8, sn: SN24, bd: 'o------o--o-----' }),
    ] },
    { t: 'Breakbeats', lvl: 3, d: 'Caisse claire déplacée, ghosts rapides.', e: [
      e('Break à caisse claire doublée', 132, { hh: HH8, sn: '----O--g-g--O---', bd: 'o-o-------o-----' }),
      e('Break syncopé', 132, { hh: HH8, sn: '----O----o--O---', bd: 'o-----o---o-----' }),
      e('Caisse claire en retard', 132, { hh: HH8, sn: '----O--g------O-', bd: 'o---------o-o---' }),
      e('Break roulant', 126, { hh: HH8, sn: '----O-g--g-gO-g-', bd: 'o--o------o-----' }),
      e('Ride et charley au pied', 136, { rd: HH8, hf: '----x-------x---', sn: '----O--g-g--O---', bd: 'o---------o-----' }),
      e('Deux mesures', 132, { hh: HH8 + HH8, sn: '----O--g----O---' + '----O----g--O-g-', bd: 'o---------o-----' + 'o-o-------o-----' }),
    ] },
  ] });

  /* 9 — Doublés inversés */
  const fromSt = (st, acc) => ({ hh: [...st].map((c) => (c === 'R' ? 'x' : '-')).join(''), sn: [...st].map((c, i) => (c === 'L' ? (acc.includes(i) ? 'O' : 'g') : '-')).join('') });
  const INV = 'RLLRLRRLRLLRLRRL', INV2 = 'RLLRRLLRRLLRRLLR';
  C.push({ k: 'inv', t: 'Doublés inversés en continu', d: 'R-L-L-R : droite au charley, gauche en ghosts sur la caisse claire.', units: [
    { t: 'Le doigté', lvl: 2, d: 'D’abord sur la caisse claire seule, puis réparti sur le kit.', e: [
      e('Doublé inversé sur la caisse claire', 60, { sn: 'o'.repeat(16) }, { st: INV }),
      e('Avec accent sur chaque temps', 60, { sn: 'OoooOoooOoooOooo' }, { st: INV }),
      e('Réparti : droite charley, gauche ghost', 60, fromSt(INV, []), { st: INV }),
      e('Avec le backbeat', 60, fromSt(INV, [4, 12]), { st: INV }),
    ] },
    { t: 'Avec la grosse caisse', lvl: 3, d: 'Le pied s’ajoute sans déranger le flux des mains.', e: [
      e('Pied sur 1 et 3', 60, Object.assign(fromSt(INV, [4, 12]), { bd: BD13 }), { st: INV }),
      e('Pied syncopé', 60, Object.assign(fromSt(INV, [4, 12]), { bd: 'o--o----o-o-----' }), { st: INV }),
      e('Groupes de quatre', 60, Object.assign(fromSt(INV2, [5, 13]), { bd: 'o-------o--o----' }), { st: INV2 }),
      e('Accent décalé', 60, Object.assign(fromSt(INV, [4, 9, 12]), { bd: 'o-----o---o-----' }), { st: INV }),
    ] },
  ] });

  /* 10 — Rudiments */
  const S16 = 'o'.repeat(16), S12 = 'o'.repeat(12);
  C.push({ k: 'rud', t: 'Les rudiments au pad', d: 'Sur la caisse claire ou un pad. Le doigté est écrit sous les notes (R droite, L gauche).', units: [
    { t: 'Frisés, roulés, paradiddles', lvl: 1, d: 'Les trois familles de base.', e: [
      e('Frisé en croches', 80, { sn: 'o-o-o-o-o-o-o-o-' }, { st: 'R-L-R-L-R-L-R-L-' }),
      e('Frisé en doubles', 70, { sn: S16 }, { st: 'RLRL'.repeat(4) }),
      e('Roulé (doubles coups)', 70, { sn: S16 }, { st: 'RRLL'.repeat(4) }),
      e('Paradiddle', 70, { sn: 'OoooOoooOoooOooo' }, { st: 'RLRRLRLL'.repeat(2) }),
      e('Paradiddle inversé', 66, { sn: 'OoooOoooOoooOooo' }, { st: 'RLLRLRRL'.repeat(2) }),
    ] },
    { t: 'Accents déplacés', lvl: 2, d: 'Frisé continu, un accent qui change de place.', e: [
      e('Accent sur le « e »', 66, { sn: 'oOoo'.repeat(4) }, { st: 'RLRL'.repeat(4) }),
      e('Accent sur le « et »', 66, { sn: 'ooOo'.repeat(4) }, { st: 'RLRL'.repeat(4) }),
      e('Accent sur le « a »', 66, { sn: 'oooO'.repeat(4) }, { st: 'RLRL'.repeat(4) }),
      e('Accents 3-3-2', 70, { sn: 'OooOooOoOooOooOo' }, { st: 'RLRL'.repeat(4) }),
    ] },
    { t: 'En triolets', lvl: 2, d: 'Six notes par groupe de deux temps.', e: [
      T('Frisé en triolets', 70, { sn: 'OooOooOooOoo' }, { st: 'RLRLRLRLRLRL' }),
      T('Paradiddle double', 66, { sn: 'OoooooOooooo' }, { st: 'RLRLRRLRLRLL' }),
      T('Paradiddle-diddle', 66, { sn: 'OoooooOooooo' }, { st: 'RLRRLLRLRRLL' }),
      T('Triolets, accent sur la deuxième', 66, { sn: 'oOooOooOooOo' }, { st: 'RLRLRLRLRLRL' }),
    ] },
  ] });

  /* 11 — Jazz */
  const RD = 'x--x-xx--x-x', HF = '---x-----x--';
  C.push({ k: 'jazz', t: 'Jazz : chabada et relances', d: 'Chabada à la ride, charley au pied sur 2 et 4, phrases de caisse claire et de pied.', units: [
    { t: 'Le chabada', lvl: 1, d: 'La ride mène. Le pied de charley claque sur 2 et 4.', e: [
      T('Chabada seul', 110, { rd: RD, hf: HF }),
      T('Chabada et pied sur les temps', 110, { rd: RD, hf: HF, bd: 'o--o--o--o--' }),
      T('Caisse claire sur le 4', 110, { rd: RD, hf: HF, sn: '---------o--' }),
    ] },
    { t: 'Phrases de comping', lvl: 2, d: 'Caisse claire et pied dialoguent sous la ride.', e: [
      T('Caisse claire sur 2·3', 110, { rd: RD, hf: HF, sn: '-----o------' }),
      T('Caisse claire sur 2·3 et 4·3', 110, { rd: RD, hf: HF, sn: '-----o-----o' }),
      T('Question au pied, réponse aux mains', 110, { rd: RD, hf: HF, sn: '-----o------', bd: '-----------o' }),
      T('Triolet partagé', 104, { rd: RD, hf: HF, sn: '----o-----o-', bd: '-----o-----o' }),
      T('Deux mesures de dialogue', 104, { rd: RD + RD, hf: HF + HF, sn: '-----o--o---' + '--o--------o', bd: '-----------o' + '-----o------' }),
    ] },
  ] });

  /* 12 — Mesures */
  const M = (m, t, bpm, tr) => Object.assign(e(t, bpm, tr), { m });
  C.push({ k: 'sig', t: 'Autres mesures : 3/4, 6/8, 5/4, 7/8', d: 'Valse, 6/8, 12/8, 5/4, 7/8, 9/8, samba.', units: [
    { t: 'Trois temps et ternaire', lvl: 1, d: 'Le chiffrage en début de portée donne le nombre de temps.', e: [
      M('3/4s', 'Valse', 96, { hh: 'x-x-x-x-x-x-', sn: '----o---o---', bd: 'o-----------' }),
      M('3/4s', 'Valse, pied avant le 1', 96, { hh: 'x-x-x-x-x-x-', sn: '----o---o---', bd: 'o---------o-' }),
      M('6/8', 'Six-huit', 120, { hh: 'xxxxxx', sn: '---o--', bd: 'o-----' }),
      M('6/8', 'Six-huit afro (deux mesures)', 120, { rd: 'x-x-xx' + '-x-x-x', hf: '---x--' + '---x--', bd: 'o-----' + 'o---o-', sn: '---r--' + '---r--' }),
      M('12/8', 'Ballade en 12/8', 110, { hh: 'xxxxxxxxxxxx', sn: '---o-----o--', bd: 'o----oo-----' }),
    ] },
    { t: 'Mesures impaires', lvl: 3, d: 'Compte les groupes : 2+2+3 pour le 7/8, 2+2+2+3 pour le 9/8.', e: [
      M('5/4s', 'Cinq temps', 100, { hh: 'x-x-x-x-x-x-x-x-x-x-', sn: '----o-------o---o---', bd: 'o-------o-o---------' }),
      M('5/4s', 'Cinq temps, 3+2', 100, { rd: 'x-x-x-x-x-x-x-x-x-x-', hf: '----x---x-------x---', sn: '--------o-------o---', bd: 'o-----o-----o-------' }),
      M('7/8', 'Sept-huit (2+2+3)', 150, { hh: 'xxxxxxx', sn: '--o---o', bd: 'o---o--' }),
      M('7/8', 'Sept-huit, pied doublé', 150, { hh: 'xxxxxxx', sn: '--o--o-', bd: 'o--oo--' }),
      M('9/8', 'Neuf-huit (2+2+2+3)', 150, { hh: 'xxxxxxxxx', sn: '--o---o-o', bd: 'o---o----' }),
      M('2/4s', 'Samba (deux mesures)', 90, { hh: 'xxxxxxxx' + 'xxxxxxxx', sn: '--r--r--' + '-r--r-r-', bd: 'o--oo--o' + 'o--oo--o', hf: '--x---x-' + '--x---x-' }),
    ] },
  ] });

  /* 13 — Grooves spectaculaires */
  C.push({ k: 'show', t: 'Grooves qui en jettent', d: 'Linéaires, grooves de toms, double pédale.', units: [
    { t: 'Linéaires et toms', lvl: 3, d: 'Linéaire : jamais deux notes en même temps.', e: [
      e('Groove linéaire', 70, { hh: '-xx--x-xxx---xx-', sn: '---gO------gO--g', bd: 'o-----o---o-----' }),
      e('Linéaire en six', 70, { hh: 'x--x--x--x--x-x-', sn: '-g--g--O--g--g-O', bd: '--o--o--o--o----' }),
      e('Groove de toms', 96, { ft: 'o-o---o-o-o---o-', sn: '----O-------O---', bd: 'o---o---o---o---' }),
      e('Toms en dialogue', 90, { ft: 'o-o-----o-------', t1: '------o-------o-', t2: '----------o-----', sn: '----O-------O---', bd: 'o--o----o--o----' }),
      e('Double pédale', 80, { cr: 'x---------------', rd: '----x---x---x---', sn: '----O-------O---', bd: 'oooooooooooooooo' }),
      T('Shuffle en ghost notes', 84, { hh: 'x-xx-xx-xx-x', sn: '-g--g-O-g--g', bd: 'o----o----o-' }),
    ] },
    { t: 'Breaks', lvl: 2, d: 'Une mesure de groove, une mesure pour briller.', e: [
      e('Break caisse claire et toms', 80, { hh: HH8 + '-'.repeat(16), sn: SN24 + 'oo--oo----------', t1: '-'.repeat(16) + '--oo----oo------', ft: '-'.repeat(16) + '------oo--oooooo', bd: 'o-------o-o-----' + 'o---o---o---o---' }),
      e('Break avec le pied', 76, { hh: HH8 + '-'.repeat(16), sn: SN24 + 'oo--oo--oo--oooo', bd: 'o-------o-o-----' + '--oo--oo--oo----' }),
      e('Break en six', 76, { hh: HH8 + '-'.repeat(16), sn: SN24 + 'o-----o-----o-oo', t1: '-'.repeat(16) + '-o-----o--------', ft: '-'.repeat(16) + '--o-----o-------', bd: 'o-------o-o-----' + '---o-o---o-o----' }),
      e('Reprise sur crash', 80, { cr: 'x---------------' + '-'.repeat(16), hh: '--x-x-x-x-x-x-x-' + 'x-x-x-x---------', sn: SN24 + '----o---o-oooooo', bd: 'o-------o-o-----' + 'o-----o---------' }),
    ] },
  ] });

  /* 14 — Morceaux complets */
  const song = (t, bpm, m, parts, order) => { const tr = {}; const keys = [...new Set(order.flatMap((p) => Object.keys(parts[p])))]; const st = METERS[m].steps; for (const k of keys) tr[k] = order.map((p) => (parts[p][k] || '-'.repeat(st)).replace(/\s/g, '')).join(''); return { t, bpm, m, tr }; };
  C.push({ k: 'song', t: 'Morceaux complets', d: 'Huit mesures d’affilée : couplet, refrain, break. Comme une vraie partition de morceau.', units: [
    { t: 'Structures de huit mesures', lvl: 2, d: 'Lis d’abord toute la page, repère les mesures qui changent, puis joue sans t’arrêter.', e: [
      song('Rock : couplet et refrain', 96, '4/4s', {
        A: { hh: HH8, sn: SN24, bd: 'o-------o-o-----' }, B: { hh: HH8, sn: SN24, bd: 'o-----o-o-------' },
        F: { hh: 'x-x-x-x---------', sn: '----o---o-o-oooo', bd: 'o-----o---------' },
        C: { cr: 'x---------------', rd: '--x-x-x-x-x-x-x-', sn: SN24, bd: 'o-o-----o-o-----' }, D: { rd: HH8, sn: SN24, bd: 'o-o---o-o-o-----' },
        G: { sn: 'oooo----oooo----', t1: '----oooo--------', ft: '------------oooo', bd: 'o---o---o---o---' } }, ['A', 'B', 'A', 'F', 'C', 'D', 'C', 'G']),
      song('Funk : groove et relances', 88, '4/4s', {
        A: { hh: HH8, sn: '----O--g-g--O---', bd: 'o-----o---o-----' }, B: { hh: HH8, sn: '----O--g-g--O--g', bd: 'o--o--o---o-----' },
        F: { hh: 'x-x-x-x-x-x-x-o-', sn: '----O--g-g--O-oo', bd: 'o-----o---o-----' },
        C: { hh: HH16, sn: '----O-------O---', bd: 'o--o------o--o--' }, G: { hh: 'x-x-x-x---------', sn: '----O---oo-oo-oo', bd: 'o-----o---o--o--' } }, ['A', 'B', 'A', 'F', 'C', 'C', 'B', 'G']),
      song('Disco-pop', 116, '4/4s', {
        A: { hh: 'x-o-x-o-x-o-x-o-', sn: SN24, bd: 'o---o---o---o---' }, B: { hh: HH16, sn: SN24, bd: 'o---o---o---o---' },
        F: { hh: 'x-o-x-o-x-o-----', sn: '----o-------oooo', bd: 'o---o---o---o---' },
        C: { cr: 'x---------------', hh: '--o-x-o-x-o-x-o-', sn: SN24, bd: 'o---o---o---o---' }, G: { sn: 'o-o-o-o-oooooooo', bd: 'o---o---o---o---' } }, ['A', 'A', 'B', 'F', 'C', 'A', 'B', 'G']),
      song('Blues shuffle en douze temps', 92, '4/4t', {
        A: { hh: 'x-xx-xx-xx-x', sn: '---o-----o--', bd: 'o-----o-----' }, B: { hh: 'x-xx-xx-xx-x', sn: '---o-----o--', bd: 'o----oo-----' },
        F: { hh: 'x-xx-x------', sn: '---o--ooo---', ft: '---------ooo', bd: 'o-----o--o--' },
        C: { rd: 'x-xx-xx-xx-x', hf: '---x-----x--', sn: '---o-----o--', bd: 'o----oo----o' } }, ['A', 'B', 'A', 'F', 'C', 'C', 'B', 'F']),
      song('Ballade half-time', 72, '4/4s', {
        A: { hh: HH8, sn: '--------o-------', bd: 'o-----o---------' }, B: { hh: HH8, sn: '--------o-------', bd: 'o-----o-------o-' },
        F: { hh: 'x-x-x-x-x-x-----', sn: '--------o---o-oo', bd: 'o-----o---------' },
        C: { cr: 'x---------------', rd: '--x-x-x-x-x-x-x-', sn: '--------O--g----', bd: 'o--o--o-----o---' }, G: { sn: '--------oooo----', t1: '------------oo--', ft: '--------------oo', bd: 'o-----o---------' } }, ['A', 'B', 'A', 'F', 'C', 'C', 'B', 'G']),
    ] },
  ] });

  /* rudiments supplémentaires (ajoutés en fin de cours pour garder les identifiants existants) */
  C.find((c) => c.k === 'rud').units.push(
    { t: 'Paradiddles longs', lvl: 2, d: 'La même idée que le paradiddle, étirée. L’accent tombe au début de chaque groupe.', e: [
      e('Triple paradiddle', 72, { sn: 'OoooooooOooooooo' }, { st: 'RLRLRLRRLRLRLRLL' }),
      T('Double paradiddle', 76, { sn: 'OoooooOooooo' }, { st: 'RLRLRRLRLRLL' }),
      T('Paradiddle-diddle', 76, { sn: 'OoooooOooooo' }, { st: 'RLRRLLRLRRLL' }),
      T('Frisé en triolets', 84, { sn: 'OooOooOooOoo' }, { st: 'RLRLRLRLRLRL' }),
      T('Triples coups', 72, { sn: 'oooooooooooo' }, { st: 'RRRLLLRRRLLL' }),
    ] },
    { t: 'Roulés mesurés', lvl: 2, d: 'Les roulés de 5, 6, 7 et 9, écrits en doubles croches pour les travailler lentement. Chaque roulé finit sur un accent.', e: [
      e('Roulé de cinq', 70, { sn: 'ooooO---ooooO---' }, { st: 'RRLLR---LLRRL---' }),
      e('Roulé de six', 70, { sn: 'OooooO--OooooO--' }, { st: 'RLLRRL--RLLRRL--' }),
      e('Roulé de sept', 66, { sn: 'ooooooO-ooooooO-' }, { st: 'RRLLRRL-LLRRLLR-' }),
      e('Roulé de neuf', 66, { sn: 'ooooooooO-------ooooooooO-------' }, { st: 'RRLLRRLLR-------LLRRLLRRL-------' }),
    ] });

  /* 15 — Fills et breaks */
  const GB = { hh: HH8, sn: SN24, bd: 'o-------o-o-----' }, Z = '-'.repeat(16);
  const F = (t, bpm, fill) => { const tr = {}; for (const k of new Set([...Object.keys(GB), ...Object.keys(fill)])) tr[k] = (GB[k] || Z) + (fill[k] || Z).replace(/\s/g, ''); return e(t, bpm, tr); };
  C.push({ k: 'fill', t: 'Fills et breaks', d: 'Une mesure de groove, une mesure avec le fill, et on retombe sur le 1.', units: [
    { t: 'Fills d’un temps', lvl: 1, d: 'Le groove continue jusqu’au 3 ; seul le 4 change.', e: [
      F('Deux croches sur le 4', 84, { hh: 'x-x-x-x-x-x-----', sn: '----o-------o-o-', bd: 'o-------o-o-----' }),
      F('Quatre doubles sur le 4', 80, { hh: 'x-x-x-x-x-x-----', sn: '----o-------oooo', bd: 'o-------o-o-----' }),
      F('Caisse claire puis tom basse', 80, { hh: 'x-x-x-x-x-x-----', sn: '----o-------oo--', ft: '--------------oo', bd: 'o-------o-o-----' }),
      F('Les mains, puis le pied', 80, { hh: 'x-x-x-x-x-x-----', sn: '----o-------oo--', bd: 'o-------o-o---oo' }),
    ] },
    { t: 'Fills de deux temps', lvl: 2, d: 'Le fill prend les temps 3 et 4.', e: [
      F('Huit doubles', 78, { hh: 'x-x-x-x---------', sn: '----o---oooooooo', bd: 'o---------------' }),
      F('De la caisse claire aux toms', 78, { hh: 'x-x-x-x---------', sn: '----o---oooo----', t1: '------------oo--', ft: '--------------oo', bd: 'o---------------' }),
      F('Croche et deux doubles', 80, { hh: 'x-x-x-x---------', sn: '----o---o-ooo-oo', bd: 'o---------------' }),
      F('Fill syncopé avec le pied', 80, { hh: 'x-x-x-x---------', sn: '----o---o--o--o-', bd: 'o---------o--o--' }),
      F('Accents dans les doubles', 76, { hh: 'x-x-x-x---------', sn: '----o---OooOooOo', bd: 'o---------------' }),
    ] },
    { t: 'Fills d’une mesure', lvl: 2, d: 'Toute la mesure pour le fill. Garde le pied régulier en dessous.', e: [
      F('Tour de toms en croches', 84, { sn: 'o-o-------------', t1: '----o-o---------', t2: '--------o-o-----', ft: '------------o-o-', bd: 'o---o---o---o---' }),
      F('Tour de toms en doubles', 76, { sn: 'oooo------------', t1: '----oooo--------', t2: '--------oooo----', ft: '------------oooo', bd: 'o---o---o---o---' }),
      F('Mains et pied en alternance', 76, { sn: 'oo--oo--oo--oo--', bd: '--oo--oo--oo--oo' }),
      F('Montée d’accents', 76, { sn: 'ooooooooOoOoOOOO', bd: 'o---o---o---o---' }),
    ] },
    { t: 'Enchaîner dans un morceau', lvl: 3, d: 'Quatre mesures : crash sur le 1, deux mesures de groove, puis le fill.', e: [
      song('Trois mesures, un fill', 88, '4/4s', { C: { cr: 'x---------------', hh: '--x-x-x-x-x-x-x-', sn: SN24, bd: 'o-------o-o-----' }, A: GB, F: { hh: 'x-x-x-x---------', sn: '----o---oooo----', t1: '------------oo--', ft: '--------------oo', bd: 'o---------------' } }, ['C', 'A', 'A', 'F']),
      song('Fill court, fill long', 88, '4/4s', { C: { cr: 'x---------------', hh: '--x-x-x-x-x-x-x-', sn: SN24, bd: 'o-------o-o-----' }, S: { hh: 'x-x-x-x-x-x-----', sn: '----o-------oooo', bd: 'o-------o-o-----' }, A: GB, L: { sn: 'oooo------------', t1: '----oooo--------', t2: '--------oooo----', ft: '------------oooo', bd: 'o---o---o---o---' } }, ['C', 'S', 'A', 'L']),
    ] },
  ] });

  /* 16 — Autres styles */
  C.push({ k: 'monde', t: 'Reggae, bossa, hip-hop, métal', d: 'Des grooves de base dans d’autres styles. La croix sur la caisse claire : baguette posée, coup sur le cercle.', units: [
    { t: 'Reggae et bossa', lvl: 2, d: 'Le temps fort se déplace : en reggae, tout tombe sur le 3.', e: [
      e('Reggae one drop', 76, { hh: HH8, sn: '--------r-------', bd: '--------o-------' }),
      e('Reggae steppers', 80, { hh: HH8, sn: '--------r-------', bd: 'o---o---o---o---' }),
      e('One drop, charley en doubles', 72, { hh: 'x-xxx-xxx-xxx-xx', sn: '--------r-------', bd: '--------o-------' }),
      e('Bossa nova', 120, { hh: HH8 + HH8, sn: 'r-----r-----r-------r-----r-----', bd: 'o-----o-o-----o-o-----o-o-----o-' }),
    ] },
    { t: 'Hip-hop et afrobeat', lvl: 2, d: 'Le pied est en retard, jamais pressé. Laisse respirer.', e: [
      e('Boom bap', 88, { hh: HH8, sn: SN24, bd: 'o------o--o-----' }, { sw: 50 }),
      e('Boom bap, pied doublé', 88, { hh: HH8, sn: SN24, bd: 'o--o---o--o-----' }, { sw: 50 }),
      e('Trap half-time', 70, { hh: HH16, sn: '--------o-------', bd: 'o-----o------o--' }),
      e('Dans l’esprit afrobeat', 104, { hh: 'x-xxx-xxx-xxx-xx', sn: '----o--g-o--g-o-', bd: 'o--o--o---o-----' }),
    ] },
    { t: 'Métal', lvl: 3, d: 'Double pédale ou pied très rapide. Monte le tempo par paliers, sans crispation.', e: [
      e('Double pédale en doubles', 90, { rd: HH4, sn: SN24, bd: 'oooooooooooooooo' }),
      e('Galop', 96, { rd: HH4, sn: SN24, bd: 'o-ooo-ooo-ooo-oo' }),
      e('Blast beat alterné', 84, { hh: HH8, sn: '-o-o-o-o-o-o-o-o', bd: 'o-o-o-o-o-o-o-o-' }),
    ] },
  ] });

  /* 17 — Lire une vraie partition : silences, nuances, reprises */
  const GA = { hh: HH8, sn: SN24, bd: 'o-------o-o-----' }, GB2 = { hh: HH8, sn: SN24, bd: 'o--o----o-o---o-' }, GC = { cr: 'x---------------', hh: '--x-x-x-x-x-x-x-', sn: SN24, bd: 'o---o---o-o-----' };
  const FL = { hh: 'x-x-x-x---------', sn: '----o---oooo----', t1: '------------oo--', ft: '--------------oo', bd: 'o---------------' }, RS = {};
  const sheet = (t, bpm, parts, x) => { const tr = {}; for (const k of new Set(parts.flatMap((p) => Object.keys(p)))) tr[k] = parts.map((p) => p[k] || Z).join(''); return e(t, bpm, tr, x); };
  C.push({ k: 'lire', t: 'Lire une vraie partition', d: 'Silences à compter, nuances, barres de reprise : tout ce qu’on trouve sur une partition de groupe.', units: [
    { t: 'Silences', lvl: 1, d: 'Le rectangle suspendu : une mesure entière de silence. Les chiffres au-dessus comptent les mesures. Continue de compter dans ta tête.', e: [
      sheet('Stop sur le 4', 84, [{ hh: 'x-x-x-x-x-x-----', sn: '----o-----------', bd: 'o-------o-o-----' }]),
      sheet('Charley sur les contretemps', 80, [{ hh: '--x---x---x---x-', sn: SN24, bd: BD13 }]),
      sheet('Une mesure jouée, une mesure de silence', 84, [GA, RS]),
      sheet('Deux mesures de silence à compter', 84, [GA, GA, RS, RS]),
      sheet('Entrer après le silence', 88, [RS, RS, GA, { hh: 'x-x-x-x-x-x-----', sn: '----o-------oooo', bd: 'o-------o-o-----' }]),
    ] },
    { t: 'Nuances', lvl: 2, d: 'p : doux. mf : moyen. f : fort. Le soufflet qui s’ouvre : de plus en plus fort ; celui qui se ferme : de moins en moins fort.', e: [
      sheet('Doux, puis fort', 84, [GA, GA], { dy: [[0, 'p'], [16, 'f']] }),
      sheet('Crescendo en doubles', 72, [{ sn: 'oooooooooooooooo' }, { sn: 'oooooooooooooooo' }], { dy: [[0, 'p'], [0, '<', 31, 'f']], st: 'RLRL'.repeat(8) }),
      sheet('Decrescendo en doubles', 72, [{ sn: 'oooooooooooooooo' }, { sn: 'oooooooooooooooo' }], { dy: [[0, 'f'], [0, '>', 31, 'p']], st: 'RLRL'.repeat(8) }),
      sheet('Couplet doux, refrain fort', 88, [GA, GB2, GC, GC], { dy: [[0, 'p'], [32, 'f']] }),
      sheet('Monter vers le refrain', 88, [GA, GA, FL, GC], { dy: [[0, 'mp'], [16, '<', 47, 'f'], [48, 'f']] }),
    ] },
    { t: 'Reprises', lvl: 2, d: 'Entre les deux barres à deux points, on rejoue le passage. « 3 fois » : on le joue trois fois en tout.', e: [
      sheet('Reprise simple', 84, [GA, GB2], { rp: [[0, 1, 2]] }),
      sheet('Trois fois, puis le fill', 84, [GA, FL], { rp: [[0, 0, 3]] }),
      sheet('Deux mesures reprises, puis le fill', 88, [GA, GB2, FL], { rp: [[0, 1, 2]] }),
      sheet('Feuille de route complète', 92, [{ hh: 'x---x---x---x---' }, GA, GB2, FL, GC, GC, { sn: 'o-o-o-o-oooooooo', bd: 'o---o---o---o---' }, { cr: 'x---------------', bd: 'o---------------' }], { rp: [[1, 2, 2], [4, 5, 2]], dy: [[16, 'mp'], [48, '<', 63, 'f'], [64, 'f']] }),
    ] },
  ] });

  /* identifiants stables + mesures */
  let n = 0;
  for (const c of C) c.units.forEach((u, ui) => u.e.forEach((x, ei) => {
    x.id = c.k + '.' + ui + '.' + ei; x.course = c.k; x.unit = ui; x.lvl = u.lvl; n++;
    const M2 = METERS[x.m]; let len = 0;
    for (const k in x.tr) { len = Math.max(len, x.tr[k].length); }
    x.bars = Math.max(1, Math.round(len / M2.steps));
    for (const k in x.tr) if (x.tr[k].length !== x.bars * M2.steps) console.error('Longueur incorrecte', x.id, x.t, k, x.tr[k].length);
    if (x.st && x.st.length !== x.bars * M2.steps) console.error('Doigté incorrect', x.id);
  }));
  C.count = n;
  return C;
})();

const LEVELS = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };

const EDITOR_PRESETS = [
  { t: 'Rock droit', m: '4/4s', bpm: 100, sw: 0, tr: { hh: 'x-x-x-x-x-x-x-x-', sn: '----o-------o---', bd: 'o-------o-o-----' } },
  { t: 'Demi-tempo', m: '4/4s', bpm: 120, sw: 0, tr: { hh: 'x-x-x-x-x-x-x-x-', sn: '--------o-------', bd: 'o-----o-------o-' } },
  { t: 'Ghosts funk', m: '4/4s', bpm: 90, sw: 0, tr: { hh: 'x-x-x-x-x-x-x-x-', sn: '----O--g-g--O--g', bd: 'o-----o---o-----' } },
  { t: 'Linéaire', m: '4/4s', bpm: 80, sw: 0, tr: { hh: '-xx--x-xxx---xx-', sn: '---gO------gO--g', bd: 'o-----o---o-----' } },
  { t: 'Funk serré', m: '4/4s', bpm: 76, sw: 0, tr: { hh: 'xxxxxxxxxxxxxxxx', sn: '----O--g-g--O---', bd: 'o--o------o--o--' } },
  { t: 'Disco quatre temps', m: '4/4s', bpm: 116, sw: 0, tr: { hh: 'x-o-x-o-x-o-x-o-', sn: '----o-------o---', bd: 'o---o---o---o---' } },
  { t: 'Breakbeat rapide', m: '4/4s', bpm: 150, sw: 0, tr: { hh: 'x-x-x-x-x-x-x-x-', sn: '----O--g----O---', bd: 'o---------o-----' } },
  { t: 'Shuffle ternaire', m: '4/4t', bpm: 96, sw: 0, tr: { hh: 'x-xx-xx-xx-x', sn: '---o-----o--', bd: 'o----oo-----' } },
];
