// Die nächtliche Waldszene: Himmel, Mond, Baumschichten, Nebel, Glühwürmchen, Eule und wachsende Pilze.
import { pilzBild } from './pilzart.js';
import { mondInfo, mondPfad, pilzZiehen, maxPilze, wachstumsFaktor, leuchtChance } from './regeln.js';
import { S } from './state.js';
import { Sound } from './audio.js';

const rng = (seed) => { let s = seed >>> 0 || 3; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const n = (x) => Math.round(x * 10) / 10;

let root, ebenen = {}, pilzLayer, canvas, cx2d, eulenEl, korbBadge;
let pilze = [];
let uidZ = 0;
let cb = {};
let aktivesGebiet = null;
let sichtbar = true;
let spawnTimer = 0, eulenTimer = 0;
let breite = 1, hoehe = 1;

// ---------- Himmel ----------
function himmelSVG() {
  const r = rng(11);
  const mond = mondInfo();
  let sterne = '';
  for (let i = 0; i < 160; i++) {
    const x = r() * 1600, y = r() * 520, rad = 0.5 + r() * r() * 1.8;
    sterne += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rad)}" fill="#fff" opacity="${n(0.25 + r() * 0.7)}"${r() < 0.3 ? ` class="funkel" style="animation-delay:${n(r() * 6)}s;animation-duration:${n(3 + r() * 5)}s"` : ''}/>`;
  }
  const mx = 1010, my = 105, mr = 40;
  const p = mond.p;
  const licht = mond.neu ? '' : mondPfad(p, mr);
  const krater = [[-12, -10, 8], [14, 8, 6], [-4, 18, 5], [18, -16, 4], [-20, 10, 3.5]].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="${k}" fill="#cfd6e4" opacity=".5"/>`).join('');
  return `<svg class="w-ebene w-himmel" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs>
 <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05081a"/><stop offset=".45" stop-color="#0d1530"/><stop offset=".75" stop-color="#1b2342"/><stop offset="1" stop-color="#232a3e"/></linearGradient>
 <radialGradient id="mg" cx="${mx}" cy="${my}" r="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".35"/><stop offset=".25" stop-color="#8fa8e0" stop-opacity=".12"/><stop offset="1" stop-color="#8fa8e0" stop-opacity="0"/></radialGradient>
 <radialGradient id="mf" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbea"/><stop offset=".7" stop-color="#e8e6d4"/><stop offset="1" stop-color="#c9c8b8"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="url(#hg)"/>
<g class="sterne">${sterne}</g>
<rect width="1600" height="900" fill="url(#mg)" class="mondschein"/>
<g transform="translate(${mx},${my})" class="mond">
 <circle r="${mr}" fill="#2a3048" opacity=".9"/>
 <circle r="${mr}" fill="#5a6488" opacity=".12"/>
 ${licht ? `<clipPath id="mondclip"><path d="${licht}"/></clipPath><g clip-path="url(#mondclip)"><circle r="${mr}" fill="url(#mf)"/>${krater}</g>` : ''}
</g>
</svg>`;
}

// ---------- Bäume ----------
function laubbaum(r, x, base, h, w, farbe, kronen = true) {
  const t = w * 0.12;
  let s = `<path d="M${n(x - t * 1.6)},${base} C${n(x - t)},${n(base - h * 0.3)} ${n(x - t * 0.8)},${n(base - h * 0.6)} ${n(x - t * 0.5)},${n(base - h * 0.8)} L${n(x + t * 0.5)},${n(base - h * 0.8)} C${n(x + t * 0.8)},${n(base - h * 0.6)} ${n(x + t)},${n(base - h * 0.3)} ${n(x + t * 1.6)},${base}Z" fill="${farbe}"/>`;
  if (kronen) {
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI, rr = w * (0.25 + r() * 0.25);
      s += `<ellipse cx="${n(x + Math.cos(a) * w * 0.45)}" cy="${n(base - h * 0.78 - Math.sin(a) * h * 0.18)}" rx="${n(rr)}" ry="${n(rr * 0.8)}" fill="${farbe}"/>`;
    }
    for (let i = 0; i < 3; i++) s += `<path d="M${n(x)},${n(base - h * (0.45 + i * 0.1))} Q${n(x + (i % 2 ? 1 : -1) * w * 0.3)},${n(base - h * (0.55 + i * 0.1))} ${n(x + (i % 2 ? 1 : -1) * w * 0.45)},${n(base - h * (0.7 + i * 0.05))}" stroke="${farbe}" stroke-width="${n(t * 0.6)}" fill="none"/>`;
  }
  return s;
}
function fichte(r, x, base, h, w, farbe) {
  let d = `M${n(x)},${n(base - h)}`;
  const stufen = 9;
  for (let i = 1; i <= stufen; i++) { const y = base - h + (h * 0.92 * i) / stufen; const ww = w * (0.12 + 0.88 * i / stufen) * (0.9 + r() * 0.2); d += ` L${n(x + ww * 0.55)},${n(y - h * 0.04)} L${n(x + ww)},${n(y + h * 0.015)} L${n(x + ww * 0.3)},${n(y - h * 0.02)}`; }
  d += ` L${n(x + w * 0.06)},${base} L${n(x - w * 0.06)},${base}`;
  for (let i = stufen; i >= 1; i--) { const y = base - h + (h * 0.92 * i) / stufen; const ww = w * (0.12 + 0.88 * i / stufen) * (0.9 + r() * 0.2); d += ` L${n(x - ww * 0.3)},${n(y - h * 0.02)} L${n(x - ww)},${n(y + h * 0.015)} L${n(x - ww * 0.55)},${n(y - h * 0.04)}`; }
  return `<path d="${d}Z" fill="${farbe}"/>`;
}
function totbaum(r, x, base, h, w, farbe) {
  const t = w * 0.13;
  let s = `<path d="M${n(x - t * 1.8)},${base} L${n(x - t)},${n(base - h * 0.7)} L${n(x - t * 0.7)},${n(base - h)} L${n(x)},${n(base - h * 0.93)} L${n(x + t * 0.6)},${n(base - h * 1.02)} L${n(x + t)},${n(base - h * 0.7)} L${n(x + t * 1.8)},${base}Z" fill="${farbe}"/>`;
  for (let i = 0; i < 4; i++) { const y = base - h * (0.35 + r() * 0.5), sgn = r() < 0.5 ? -1 : 1; s += `<path d="M${n(x)},${n(y)} L${n(x + sgn * w * (0.25 + r() * 0.3))},${n(y - h * (0.08 + r() * 0.1))}" stroke="${farbe}" stroke-width="${n(t * 0.45)}" stroke-linecap="round"/>`; }
  return s;
}
function stammNah(r, x, base, w, farbe, birke = false) {
  // dicker Stamm im Vordergrund mit Mondlicht-Kante
  const d = `M${n(x - w * 0.75)},${base + 10} C${n(x - w * 0.55)},${base - 60} ${n(x - w * 0.5)},${base - 300} ${n(x - w * 0.45)},-20 L${n(x + w * 0.45)},-20 C${n(x + w * 0.5)},${base - 300} ${n(x + w * 0.55)},${base - 60} ${n(x + w * 0.8)},${base + 10}Z`;
  let s = `<path d="${d}" fill="${birke ? '#b9b8ae' : farbe}"/>`;
  if (birke) { for (let i = 0; i < 16; i++) { const y = base - r() * (base + 20); s += `<path d="M${n(x - w * 0.45 + r() * w * 0.3)},${n(y)} l${n(w * (0.2 + r() * 0.4))},${n((r() - 0.5) * 4)}" stroke="#1a1a1a" stroke-width="${n(2 + r() * 4)}" stroke-linecap="round"/>`; } s += `<path d="${d}" fill="url(#stammSchatten)"/>`; }
  else for (let i = 0; i < 7; i++) { const xx = x - w * 0.4 + (w * 0.8 * i) / 6; s += `<path d="M${n(xx)},-20 Q${n(xx + (r() - 0.5) * 8)},${n(base * 0.5)} ${n(xx + (r() - 0.5) * 10)},${base}" stroke="#000" stroke-opacity=".25" stroke-width="2" fill="none"/>`; }
  s += `<path d="M${n(x + w * 0.42)},-20 C${n(x + w * 0.48)},${base - 300} ${n(x + w * 0.52)},${base - 60} ${n(x + w * 0.74)},${base + 6}" stroke="#9fb4e8" stroke-opacity="${birke ? 0.25 : 0.22}" stroke-width="3" fill="none"/>`;
  // Wurzeln
  s += `<path d="M${n(x - w * 0.75)},${base + 10} Q${n(x - w * 1.1)},${base + 4} ${n(x - w * 1.5)},${base + 14} L${n(x - w * 0.5)},${base + 14}Z M${n(x + w * 0.8)},${base + 10} Q${n(x + w * 1.2)},${base + 2} ${n(x + w * 1.6)},${base + 14} L${n(x + w * 0.5)},${base + 14}Z" fill="${birke ? '#4a463e' : farbe}"/>`;
  return s;
}

function ebeneSVG(klasse, inhalt, defs = '') {
  return `<svg class="w-ebene ${klasse}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>${defs}</defs>${inhalt}</svg>`;
}

function landschaft(gebiet) {
  const r = rng({ laub: 101, nadel: 202, wiese: 303, totholz: 404 }[gebiet]);
  const fernF = '#121b30', mitteF = '#0c1424', nahF = '#06090f';
  let fern = '', mitte = '', boden = '', vorne = '';
  // ferne Baumlinie
  for (let x = -40; x < 1680; x += 30 + r() * 40) {
    const h = (gebiet === 'wiese' ? 110 : 210) + r() * 120;
    const base = gebiet === 'wiese' ? 560 : 540;
    if (gebiet === 'nadel' || (gebiet !== 'laub' && r() < 0.4)) fern += fichte(r, x, base, h, h * 0.22, fernF);
    else if (gebiet === 'totholz' && r() < 0.3) fern += totbaum(r, x, base, h, h * 0.4, fernF);
    else fern += laubbaum(r, x, base, h, h * 0.45, fernF);
  }
  fern += `<rect y="${gebiet === 'wiese' ? 555 : 535}" width="1600" height="400" fill="${fernF}"/>`;
  // mittlere Bäume
  const anzMitte = gebiet === 'wiese' ? 4 : 11;
  for (let i = 0; i < anzMitte; i++) {
    const x = (i + 0.5) * (1600 / anzMitte) + (r() - 0.5) * 80;
    if (gebiet === 'wiese' && x > 500 && x < 1100) continue;
    const h = 380 + r() * 200, base = 610 + r() * 20;
    if (gebiet === 'nadel') mitte += fichte(r, x, base, h * 1.1, h * 0.2, mitteF);
    else if (gebiet === 'totholz') mitte += r() < 0.5 ? totbaum(r, x, base, h * 0.8, h * 0.35, mitteF) : laubbaum(r, x, base, h, h * 0.5, mitteF);
    else mitte += r() < 0.2 ? fichte(r, x, base, h, h * 0.2, mitteF) : laubbaum(r, x, base, h, h * 0.5, mitteF);
  }
  if (gebiet === 'wiese') {
    // Holzzaun in der Ferne
    for (let x = 380; x < 1250; x += 46) mitte += `<rect x="${x}" y="575" width="5" height="30" fill="${mitteF}"/>`;
    mitte += `<path d="M380,584 L1250,580 M380,596 L1250,593" stroke="${mitteF}" stroke-width="4"/>`;
  }
  mitte += `<rect y="615" width="1600" height="300" fill="${mitteF}"/>`;
  // Boden
  const bodenTop = gebiet === 'wiese' ? 560 : 590;
  const bodenF = gebiet === 'wiese' ? ['#1d2a1c', '#121a10'] : gebiet === 'nadel' ? ['#182219', '#0c120c'] : ['#1f1d16', '#100e0a'];
  let d = `M0,${bodenTop}`;
  for (let x = 0; x <= 1600; x += 80) d += ` Q${x + 40},${n(bodenTop - 10 + r() * 20)} ${x + 80},${n(bodenTop + (r() - 0.5) * 14)}`;
  d += ' L1600,900 L0,900Z';
  boden += `<path d="${d}" fill="url(#bodenG)"/>`;
  // Lichtfleck des Mondes
  boden += `<ellipse cx="900" cy="760" rx="620" ry="140" fill="url(#mondfleck)"/>`;
  // Textur: Laub, Moos, Gras, Farn, Steine
  for (let i = 0; i < 260; i++) {
    const x = r() * 1600, y = bodenTop + 20 + r() * (900 - bodenTop);
    const s = 0.5 + (y - bodenTop) / 300;
    if (gebiet === 'wiese' || (gebiet !== 'nadel' && r() < 0.25)) {
      const f = r() < 0.5 ? '#2c3c22' : '#22301c';
      boden += `<path d="M${n(x)},${n(y)} q${n(-2 * s)},${n(-12 * s)} ${n(-5 * s)},${n(-16 * s)} M${n(x)},${n(y)} q${n(1 * s)},${n(-12 * s)} ${n(3 * s)},${n(-18 * s)} M${n(x)},${n(y)} q${n(3 * s)},${n(-8 * s)} ${n(8 * s)},${n(-12 * s)}" stroke="${f}" stroke-width="${n(1.4 * s)}" fill="none" stroke-linecap="round"/>`;
    } else if (gebiet === 'nadel' && r() < 0.6) {
      boden += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(14 * s * (0.5 + r()))}" ry="${n(4 * s)}" fill="${r() < 0.5 ? '#24361c' : '#1c2a16'}"/>`;
    } else {
      const f = ['#3a2a18', '#2e2214', '#4a3218', '#2a2a18'][Math.floor(r() * 4)];
      boden += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(5 * s)}" ry="${n(2.4 * s)}" fill="${f}" transform="rotate(${n(r() * 180)} ${n(x)} ${n(y)})"/>`;
    }
  }
  // Farne und Steine
  const farn = (x, y, s, flip) => {
    let f = '';
    for (let k = 0; k < 5; k++) {
      const a = (-70 + k * 30) * (flip ? -1 : 1), L = (40 + (k % 2) * 16) * s;
      const ex = x + Math.sin(a * Math.PI / 180) * L, ey = y - Math.cos(a * Math.PI / 180) * L * 0.8;
      f += `<path d="M${n(x)},${n(y)} Q${n((x + ex) / 2)},${n(Math.min(y, ey) - 14 * s)} ${n(ex)},${n(ey)}" stroke="#1d3018" stroke-width="${n(2 * s)}" fill="none"/>`;
      for (let j = 1; j < 8; j++) { const t = j / 8; const px = x + (ex - x) * t, py = y + (ey - y) * t - Math.sin(t * Math.PI) * 10 * s; f += `<path d="M${n(px)},${n(py)} l${n(6 * s * (1 - t * 0.6))},${n(4 * s)} M${n(px)},${n(py)} l${n(-6 * s * (1 - t * 0.6))},${n(4 * s)}" stroke="#1f3a1a" stroke-width="${n(1.6 * s)}"/>`; }
    }
    return f;
  };
  if (gebiet !== 'wiese') for (let i = 0; i < 7; i++) boden += farn(r() * 1600, bodenTop + 40 + r() * 120, 0.8 + r() * 0.6, r() < 0.5);
  for (let i = 0; i < 6; i++) { const x = r() * 1600, y = bodenTop + 60 + r() * 220, w = 14 + r() * 22; boden += `<path d="M${n(x - w)},${n(y)} Q${n(x - w)},${n(y - w * 0.8)} ${n(x)},${n(y - w * 0.85)} Q${n(x + w)},${n(y - w * 0.7)} ${n(x + w)},${n(y)}Z" fill="#2a2e30"/><path d="M${n(x - w * 0.6)},${n(y - w * 0.6)} Q${n(x)},${n(y - w * 0.9)} ${n(x + w * 0.5)},${n(y - w * 0.6)}" stroke="#8a9ab8" stroke-opacity=".25" stroke-width="2" fill="none"/><path d="M${n(x - w)},${n(y - 2)} Q${n(x)},${n(y - w * 0.4)} ${n(x - w * 0.2)},${n(y - w * 0.85)}" fill="#2c4020" opacity=".8"/>`; }
  if (gebiet === 'totholz') {
    // liegender Stamm in der Mitte hinten
    boden += `<path d="M260,640 C500,618 900,612 1220,626 L1230,668 C900,660 500,664 262,684Z" fill="#2a2016"/><ellipse cx="1226" cy="647" rx="10" ry="21" fill="#6a5034"/><ellipse cx="1226" cy="647" rx="6" ry="13" fill="none" stroke="#4a3622" stroke-width="1.5"/><path d="M300,640 C520,620 900,615 1200,628" stroke="#3a5a28" stroke-width="8" fill="none" opacity=".8"/>`;
  }
  if (gebiet === 'wiese') {
    // Hexenring aus winzigen Pilzen
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; const x = 1100 + Math.cos(a) * 150, y = 640 + Math.sin(a) * 26; boden += `<ellipse cx="${n(x)}" cy="${n(y - 3)}" rx="3" ry="1.8" fill="#8a7a5a" opacity=".55"/><rect x="${n(x - 0.6)}" y="${n(y - 2)}" width="1.2" height="3" fill="#7a6a4a" opacity=".55"/>`; }
  }
  // Vordergrund: grosse Stämme am Rand
  const defs = `<linearGradient id="bodenG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bodenF[0]}"/><stop offset="1" stop-color="${bodenF[1]}"/></linearGradient><radialGradient id="mondfleck"><stop offset="0" stop-color="#9fb4e8" stop-opacity=".08"/><stop offset="1" stop-color="#9fb4e8" stop-opacity="0"/></radialGradient><linearGradient id="stammSchatten" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>`;
  if (gebiet === 'nadel') {
    vorne += stammNah(r, 40, 900, 90, nahF) + stammNah(r, 1540, 900, 110, nahF);
    vorne += `<path d="M-40,180 L260,240 L-40,260Z M-40,300 L320,360 L-40,390Z M1700,140 L1320,210 L1700,230Z M1700,280 L1260,350 L1700,380Z" fill="${nahF}"/>`;
  } else if (gebiet === 'wiese') {
    vorne += stammNah(r, -10, 900, 120, nahF);
    vorne += `<path d="M-60,-20 C120,60 260,40 420,-20Z" fill="${nahF}"/>`;
  } else if (gebiet === 'totholz') {
    vorne += stammNah(r, 30, 900, 130, '#0a0d0a') + stammNah(r, 1560, 900, 95, nahF);
    vorne += `<path d="M-20,410 C40,400 90,420 110,440 C70,450 20,450 -20,470Z" fill="#1c2e16"/>`;
  } else {
    vorne += stammNah(r, 50, 900, 110, '#0b0e14') + stammNah(r, 1530, 900, 70, nahF, true);
    vorne += `<path d="M-60,-20 C80,70 240,60 360,-20Z M1660,-20 C1500,60 1380,40 1260,-20Z" fill="${nahF}"/>`;
  }
  // Farnwedel ganz vorne
  vorne += `<g opacity=".95">${farn(1480, 905, 2.2, true).replaceAll('#1d3018', '#0a1208').replaceAll('#1f3a1a', '#0c160a')}${farn(260, 910, 1.8, false).replaceAll('#1d3018', '#0a1208').replaceAll('#1f3a1a', '#0c160a')}</g>`;
  return {
    fern: ebeneSVG('w-fern', fern),
    mitte: ebeneSVG('w-mitte', mitte),
    boden: ebeneSVG('w-boden', boden, defs),
    vorne: ebeneSVG('w-vorne', vorne, defs),
  };
}

// ---------- Lagerfeuer & Korb ----------
function feuerHTML() {
  return `<button class="w-lager" aria-label="Korb und Lagerfeuer – kochen">
<div class="feuer-schein"></div>
<svg class="feuer-svg" viewBox="-60 -90 120 100" aria-hidden="true">
 <defs><radialGradient id="fg1" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#fff6b0"/><stop offset=".35" stop-color="#ffb02e"/><stop offset=".75" stop-color="#ff5a14"/><stop offset="1" stop-color="#c22a08" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="0" cy="2" rx="46" ry="9" fill="#000" opacity=".4"/>
 ${[-38, -24, -8, 8, 24, 38].map((x, i) => `<ellipse cx="${x}" cy="${i % 2 ? 0 : -2}" rx="9" ry="6" fill="${i % 2 ? '#4a4a4e' : '#5a5a60'}"/>`).join('')}
 <path d="M-34,-4 L30,-16 L32,-9 L-32,3Z" fill="#4a3020"/><path d="M-30,-14 L34,-2 L32,5 L-32,-7Z" fill="#5a3a24"/>
 <g class="flammen">
  <path class="fl f1" d="M-18,-8 C-24,-30 -10,-40 -12,-62 C2,-44 10,-38 4,-8Z" fill="url(#fg1)"/>
  <path class="fl f2" d="M-4,-8 C-10,-36 6,-50 2,-80 C20,-54 24,-34 14,-8Z" fill="url(#fg1)"/>
  <path class="fl f3" d="M6,-8 C4,-26 18,-34 20,-54 C30,-36 30,-22 22,-8Z" fill="url(#fg1)"/>
  <path class="fl f4" d="M-8,-8 C-8,-20 0,-26 0,-38 C8,-26 10,-18 6,-8Z" fill="#fff3a0"/>
 </g>
 <g class="funken">${[0, 1, 2, 3, 4].map((i) => `<circle class="fu" r="1.3" cx="${-8 + i * 4}" cy="-50" fill="#ffd27a" style="animation-delay:${i * 0.7}s"/>`).join('')}</g>
</svg>
<svg class="korb-svg" viewBox="-50 -70 100 80" aria-hidden="true">
 <path d="M-34,-36 C-34,-74 34,-74 34,-36" stroke="#7a5228" stroke-width="5" fill="none"/>
 <path d="M-34,-36 C-34,-74 34,-74 34,-36" stroke="#a8763a" stroke-width="2" fill="none"/>
 <g class="korb-inhalt"></g>
 <path d="M-42,-38 L42,-38 L34,4 Q0,10 -34,4Z" fill="#8a5a2a"/>
 ${[-30, -20, -10, 0, 10, 20, 30].map((y) => '').join('')}
 ${[-30, -22, -14, -6, 2].map((y) => `<path d="M-41,${y} Q0,${y + 5} 41,${y}" stroke="#5e3a18" stroke-width="2.2" fill="none" opacity=".8" transform="scale(${1 - (y + 30) * 0.004},1)"/>`).join('')}
 ${[-32, -20, -8, 4, 16, 28].map((x) => `<path d="M${x},-38 L${x * 0.85},6" stroke="#b07a3c" stroke-width="1.4" opacity=".6"/>`).join('')}
 <path d="M-43,-39 L43,-39" stroke="#b8844a" stroke-width="4" stroke-linecap="round"/>
</svg>
<span class="korb-zahl">0/5</span>
</button>`;
}

// ---------- Eule ----------
function euleSVG() {
  return `<svg viewBox="-60 -40 120 70" aria-hidden="true">
<g class="eule-koerper">
 <g class="fl-l"><path d="M-6,-6 C-24,-26 -46,-24 -58,-14 C-48,-10 -40,-4 -30,-2 C-38,2 -44,8 -50,14 C-30,10 -16,6 -4,2Z" fill="#1a1410"/><path d="M-20,-14 L-40,-12 M-18,-8 L-42,-2 M-14,-3 L-36,8" stroke="#3a2c20" stroke-width="1.2"/></g>
 <g class="fl-r"><path d="M6,-6 C24,-26 46,-24 58,-14 C48,-10 40,-4 30,-2 C38,2 44,8 50,14 C30,10 16,6 4,2Z" fill="#1a1410"/><path d="M20,-14 L40,-12 M18,-8 L42,-2 M14,-3 L36,8" stroke="#3a2c20" stroke-width="1.2"/></g>
 <ellipse cx="0" cy="2" rx="11" ry="16" fill="#241a12"/>
 <path d="M-8,10 Q0,20 8,10" stroke="#3a2a1a" stroke-width="2" fill="none"/>
 <circle cx="0" cy="-12" r="10" fill="#2a1e14"/>
 <path d="M-9,-19 L-12,-28 L-5,-21Z M9,-19 L12,-28 L5,-21Z" fill="#2a1e14"/>
 <circle cx="-4" cy="-13" r="3.2" fill="#ffb21e"/><circle cx="4" cy="-13" r="3.2" fill="#ffb21e"/>
 <circle cx="-4" cy="-13" r="1.6" fill="#120a04"/><circle cx="4" cy="-13" r="1.6" fill="#120a04"/>
 <path d="M-1.5,-9 L0,-6 L1.5,-9Z" fill="#4a3a28"/>
</g>
</svg>`;
}

// ---------- Glühwürmchen & Blätter (Canvas) ----------
const teilchen = [];
function teilchenInit() {
  teilchen.length = 0;
  for (let i = 0; i < 22; i++) teilchen.push({ art: 'g', x: Math.random(), y: 0.45 + Math.random() * 0.5, vx: 0, vy: 0, ph: Math.random() * 10, f: 0.3 + Math.random() * 0.7 });
  for (let i = 0; i < 5; i++) teilchen.push({ art: 'b', x: Math.random(), y: Math.random() * 0.6, rot: Math.random() * 6, ph: Math.random() * 10, f: Math.random(), farbe: ['#6a4220', '#8a5a26', '#5a3a1a', '#7a6a2a'][i % 4] });
}
let letzte = 0;
function teilchenTick(t) {
  if (!cx2d) return;
  const dt = Math.min(0.05, (t - letzte) / 1000 || 0.016); letzte = t;
  const W = canvas.width, H = canvas.height, dpr = canvas._dpr || 1;
  cx2d.clearRect(0, 0, W, H);
  for (const p of teilchen) {
    p.ph += dt;
    if (p.art === 'g') {
      p.vx += (Math.random() - 0.5) * 0.004 * dt * 60; p.vy += (Math.random() - 0.5) * 0.003 * dt * 60;
      p.vx *= 0.96; p.vy *= 0.96;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -0.05) p.x = 1.05; if (p.x > 1.05) p.x = -0.05;
      if (p.y < 0.35) p.vy += 0.002; if (p.y > 0.98) p.vy -= 0.002;
      const hell = Math.max(0, Math.sin(p.ph * (0.8 + p.f) + p.f * 10)) ** 3;
      if (hell < 0.02) continue;
      const x = p.x * W, y = p.y * H, r = (10 + p.f * 8) * dpr;
      const gr = cx2d.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(230,255,140,${0.9 * hell})`); gr.addColorStop(0.15, `rgba(190,255,90,${0.5 * hell})`); gr.addColorStop(1, 'rgba(160,255,80,0)');
      cx2d.fillStyle = gr; cx2d.beginPath(); cx2d.arc(x, y, r, 0, 7); cx2d.fill();
    } else {
      p.y += dt * 0.025 * (0.6 + p.f); p.x += Math.sin(p.ph * 1.3) * dt * 0.02; p.rot += dt * (1 + p.f);
      if (p.y > 1.02) { p.y = -0.05; p.x = Math.random(); }
      const x = p.x * W, y = p.y * H, s = (5 + p.f * 3) * dpr;
      cx2d.save(); cx2d.translate(x, y); cx2d.rotate(p.rot); cx2d.scale(1, Math.abs(Math.cos(p.ph * 2)) * 0.8 + 0.2);
      cx2d.fillStyle = p.farbe; cx2d.globalAlpha = 0.75;
      cx2d.beginPath(); cx2d.moveTo(-s, 0); cx2d.quadraticCurveTo(0, -s * 0.6, s, 0); cx2d.quadraticCurveTo(0, s * 0.6, -s, 0); cx2d.fill();
      cx2d.restore();
    }
  }
}

// ---------- Pilze ----------
function tiefe(y) { return 0.6 + 0.55 * ((y - 0.6) / 0.34); }
function skala(p) { return (Math.max(Math.min(hoehe, breite * 0.8), Math.min(hoehe * 0.62, 560)) / 900) * 1.65 * tiefe(p.y) * (p.art.v.mass || 1); }

function platzFinden() {
  for (let versuch = 0; versuch < 40; versuch++) {
    const x = 0.08 + Math.random() * 0.84, y = 0.64 + Math.random() * 0.29;
    if (x < 0.22 && y > 0.74) continue; // Lagerfeuer
    if (x > 0.86 && y < 0.7) continue;
    const zuNah = pilze.some((p) => Math.hypot((p.x - x) * (breite / hoehe), p.y - y) < 0.13);
    if (!zuNah) return { x, y };
  }
  return null;
}

export function pilzSpriessen(start = 0) {
  if (pilze.length >= maxPilze()) return null;
  const pos = platzFinden();
  if (!pos) return null;
  const art = pilzZiehen(aktivesGebiet);
  const dauer = (24000 + Math.random() * 20000) * (1 + 0.12 * (art.selten - 1)) / wachstumsFaktor();
  const p = { uid: ++uidZ, art, x: pos.x, y: pos.y, dauer, geboren: performance.now() - start * dauer, g: 0, stufe: -1, seed: Math.floor(Math.random() * 1e6), leuchtend: Math.random() < leuchtChance(), reifSeit: null, el: null };
  const el = document.createElement('button');
  el.className = 'pilz' + (p.leuchtend ? ' leuchtend' : '') + (art.selten >= 4 ? ' rar' : '') + (art.v.leuchten ? ' biolumi' : '');
  el.setAttribute('aria-label', 'Unbekannter Pilz');
  el.style.zIndex = String(Math.round(p.y * 1000));
  el.addEventListener('click', () => cb.onKlick && cb.onKlick(p));
  el.addEventListener('pointerenter', () => Sound.rascheln(0.15));
  p.el = el;
  pilzLayer.append(el);
  pilze.push(p);
  aktualisieren(p, performance.now());
  el.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'ease-out' });
  return p;
}

function zeichnePilz(p) {
  const { svg, box } = pilzBild(p.art, { g: p.g, seed: p.seed, detail: false });
  p.box = box;
  p.el.innerHTML = svg + (p.leuchtend ? '<span class="aura"></span>' : '') + '<span class="reif-ring"></span>';
  positionieren(p);
}
function positionieren(p) {
  if (!p.box) return;
  const s = skala(p);
  const w = p.box.w * s, h = p.box.h * s;
  p.el.style.width = w + 'px'; p.el.style.height = h + 'px';
  p.el.style.left = (p.x * breite + p.box.l * s) + 'px';
  p.el.style.top = (p.y * hoehe + p.box.t * s) + 'px';
}
function aktualisieren(p, t) {
  const g = Math.min(1, (t - p.geboren) / p.dauer);
  p.g = Math.max(0.08, g);
  const stufe = g >= 1 ? 10 : Math.floor(g * 10);
  if (stufe !== p.stufe) {
    p.stufe = stufe;
    zeichnePilz(p);
    if (g >= 1 && !p.reifSeit) { p.reifSeit = t; p.el.classList.add('reif'); if (sichtbar) { Sound.sporen(3); } }
  }
  p.el.classList.toggle('pflueckbar', p.g >= 0.4);
  if (p.reifSeit) {
    const alt = (t - p.reifSeit) / 1000;
    if (alt > 240 && !p.el.classList.contains('welk')) p.el.classList.add('welk');
    if (alt > 300) pilzEntfernen(p, true);
  }
}
export function pilzEntfernen(p, verwelkt = false) {
  const i = pilze.indexOf(p);
  if (i < 0) return;
  pilze.splice(i, 1);
  const el = p.el;
  if (verwelkt) { el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(6px) scaleY(.7)' }], { duration: 1400 }).onfinish = () => el.remove(); }
  else el.remove();
}
export const pilzListe = () => pilze;

// ---------- Eulenflug ----------
let eule = null;
function eulenFlug() {
  if (eule || !sichtbar) return;
  const vonLinks = Math.random() < 0.5;
  const dauer = 7000 + Math.random() * 3000;
  eule = { t0: performance.now(), dauer, vonLinks, y0: 0.12 + Math.random() * 0.25, amp: 0.04 + Math.random() * 0.05, gefangen: false };
  eulenEl.classList.add('fliegt');
  eulenEl.style.transform = 'translate(-200px,-200px)';
  Sound.uhu(true);
  Sound.fluegel(dauer / 1000, vonLinks ? -0.9 : 0.9, vonLinks ? 0.9 : -0.9);
}
function eulenTick(t) {
  if (!eule) return;
  const u = (t - eule.t0) / eule.dauer;
  if (u >= 1) { eule = null; eulenEl.classList.remove('fliegt'); return; }
  const x = eule.vonLinks ? -0.1 + u * 1.2 : 1.1 - u * 1.2;
  const y = eule.y0 + Math.sin(u * Math.PI * 2) * eule.amp + u * 0.05;
  const schlag = Math.sin(t / 110);
  const gleiten = Math.sin(u * Math.PI * 3) > 0.4;
  eulenEl.style.transform = `translate(${x * breite}px, ${y * hoehe}px) scaleX(${eule.vonLinks ? 1 : -1})`;
  eulenEl.style.setProperty('--fl', gleiten ? '0.15' : (schlag * 0.55).toFixed(3));
}
export function euleFangen() {
  if (!eule || eule.gefangen) return false;
  eule.gefangen = true;
  eule.dauer = (performance.now() - eule.t0) + 1200;
  eulenEl.classList.add('gefangen');
  setTimeout(() => eulenEl.classList.remove('gefangen'), 1200);
  return true;
}

// ---------- Schleife ----------
let laufend = false;
function tick(t) {
  if (!laufend) return;
  for (const p of [...pilze]) aktualisieren(p, t);
  if (sichtbar) { teilchenTick(t); eulenTick(t); }
  if (t > spawnTimer) {
    spawnTimer = t + 5000 + Math.random() * 6000;
    pilzSpriessen();
  }
  if (t > eulenTimer) {
    eulenTimer = t + (70 + Math.random() * 130) * 1000;
    if (eulenTimer > 0) eulenFlug();
  }
  if (sichtbar && Math.random() < 0.004) Sound.feuer();
  requestAnimationFrame(tick);
}

function groesse() {
  const r = root.getBoundingClientRect();
  breite = r.width; hoehe = r.height;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = breite * dpr; canvas.height = hoehe * dpr; canvas._dpr = dpr;
  for (const p of pilze) positionieren(p);
}

export function gebietSetzen(gebiet, sofort = false) {
  if (gebiet === aktivesGebiet && !sofort) return;
  aktivesGebiet = gebiet;
  const l = landschaft(gebiet);
  root.className = 'wald gebiet-' + gebiet;
  ebenen.fern.innerHTML = l.fern; ebenen.mitte.innerHTML = l.mitte; ebenen.boden.innerHTML = l.boden; ebenen.vorne.innerHTML = l.vorne;
  for (const p of [...pilze]) pilzEntfernen(p);
  // Beim Betreten stehen schon ein paar Pilze in verschiedenen Stadien
  for (const st of [1, 0.85, 0.6, 0.35]) pilzSpriessen(st);
  spawnTimer = performance.now() + 4000;
}

export function sichtbarSetzen(v) { sichtbar = v; }

export function korbAnzeigen(anzahl, platz, korb) {
  korbBadge.textContent = `${anzahl}/${platz}`;
  korbBadge.classList.toggle('voll', anzahl >= platz);
  const inhalt = root.querySelector('.korb-inhalt');
  inhalt.innerHTML = korb.slice(-6).map((id, i) => {
    const farbe = { steinpilz: '#8a5a2e', pfifferling: '#f0b01a' }[id] || ['#c49a5a', '#a87848', '#e0c080', '#7a5a3a'][i % 4];
    return `<ellipse cx="${-24 + i * 9.5}" cy="${-40 - (i % 2) * 4}" rx="9" ry="6" fill="${farbe}" stroke="#3a2412" stroke-width=".8"/>`;
  }).join('');
}

export function initWald(container, callbacks) {
  cb = callbacks;
  root = container;
  root.innerHTML = `${himmelSVG()}<div class="w-ebene-wrap" data-tiefe="1"></div><div class="w-ebene-wrap" data-tiefe="2"></div><div class="w-nebel n1"></div><div class="w-ebene-wrap" data-tiefe="3"></div><div class="w-nebel n2"></div><div class="w-pilze"></div><canvas class="w-teilchen"></canvas><div class="w-ebene-wrap vorn" data-tiefe="5"></div><div class="w-nebel n3"></div><div class="w-eule" role="button" aria-label="Eule">${euleSVG()}</div>${feuerHTML()}`;
  const wraps = root.querySelectorAll('.w-ebene-wrap');
  ebenen = { fern: wraps[0], mitte: wraps[1], boden: wraps[2], vorne: wraps[3] };
  pilzLayer = root.querySelector('.w-pilze');
  canvas = root.querySelector('.w-teilchen');
  cx2d = canvas.getContext('2d');
  eulenEl = root.querySelector('.w-eule');
  korbBadge = root.querySelector('.korb-zahl');
  eulenEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (euleFangen()) cb.onEule && cb.onEule(eulenEl.getBoundingClientRect()); });
  root.querySelector('.w-lager').addEventListener('click', () => cb.onKorb && cb.onKorb());
  teilchenInit();
  new ResizeObserver(groesse).observe(root);
  groesse();
  // Parallaxe
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect();
    root.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    root.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  gebietSetzen(S().gebiet, true);
  // ?eule lässt die Eule zum Testen sofort fliegen
  eulenTimer = performance.now() + (location.search.includes('eule') ? 3000 : 25000);
  laufend = true;
  requestAnimationFrame(tick);
}
