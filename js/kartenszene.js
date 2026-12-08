// Kartenbild als kleine Szene: Hintergrund nach Lebensraum, der Pilz in wechselnder Pose (ohne Laubdecke).
// Ergebnis ist ein einziges SVG, das als Bild (data-URL) eingesetzt und zwischengespeichert wird.
import { PILZ } from './pilze.js';
import { pilzBild } from './pilzart.js';

const W = 300, H = 230, BODEN = 204;
const rng = (seed) => { let s = seed >>> 0 || 5; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const hash = (t) => { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const n = (x) => Math.round(x * 10) / 10;

// Farbstimmungen je Lebensraum: Himmel oben/unten, Leuchten hinter dem Pilz, Silhouetten, Boden
const STIMMUNG = {
  laub: { himmel: ['#1c2350', '#4a3a6a'], licht: '#ffcf8a', sil: '#141a34', boden: ['#5a4a2a', '#2a2014'] },
  nadel: { himmel: ['#0e2a36', '#2a5a5a'], licht: '#c8ffd8', sil: '#0a1c22', boden: ['#2e4a24', '#142212'] },
  wiese: { himmel: ['#1a2a5a', '#6a5a8a'], licht: '#ffe6a8', sil: '#1a2238', boden: ['#3e5a2a', '#1c2a14'] },
  totholz: { himmel: ['#20182e', '#4a3a3a'], licht: '#ffb87a', sil: '#140e16', boden: ['#3a2e1e', '#1a140c'] },
  park: { himmel: ['#1a1e40', '#5a4a5a'], licht: '#ffd27a', sil: '#121428', boden: ['#3a5a2e', '#1a2a14'] },
  auwald: { himmel: ['#102a3a', '#3a6a7a'], licht: '#bff0ff', sil: '#0a1a24', boden: ['#2e4a2e', '#142414'] },
  moor: { himmel: ['#2a1e3e', '#7a5a6a'], licht: '#ffc8b0', sil: '#1a1424', boden: ['#4a3a24', '#221a10'] },
  berg: { himmel: ['#14204a', '#4a6a9a'], licht: '#e0ecff', sil: '#101a34', boden: ['#3a4a36', '#1a2218'] },
};

function baum(r, x, h, farbe, art) {
  if (art === 'fichte') {
    let d = `M${n(x)},${n(BODEN - h)}`;
    for (let i = 1; i <= 6; i++) { const y = BODEN - h + (h * i) / 6.5, w = 4 + i * 4.5; d += ` L${n(x + w)},${n(y)} L${n(x + w * 0.4)},${n(y - 3)}`; }
    d += ` L${n(x + 2)},${BODEN} L${n(x - 2)},${BODEN}`;
    for (let i = 6; i >= 1; i--) { const y = BODEN - h + (h * i) / 6.5, w = 4 + i * 4.5; d += ` L${n(x - w * 0.4)},${n(y - 3)} L${n(x - w)},${n(y)}`; }
    return `<path d="${d}Z" fill="${farbe}"/>`;
  }
  if (art === 'birke') return `<rect x="${n(x - 2.5)}" y="${n(BODEN - h)}" width="5" height="${n(h)}" fill="#d8d6cc" opacity=".55"/>${[0.3, 0.5, 0.7].map((f) => `<rect x="${n(x - 2.5)}" y="${n(BODEN - h * f)}" width="5" height="2" fill="#222"/>`).join('')}`;
  const kr = h * 0.32;
  return `<rect x="${n(x - 3)}" y="${n(BODEN - h * 0.7)}" width="6" height="${n(h * 0.7)}" fill="${farbe}"/>${[0, 1, 2, 3].map((i) => `<circle cx="${n(x + (r() - 0.5) * kr)}" cy="${n(BODEN - h * 0.75 - r() * kr * 0.6)}" r="${n(kr * (0.55 + r() * 0.3))}" fill="${farbe}"/>`).join('')}`;
}

function hintergrund(lr, r, st) {
  let s = `<rect width="${W}" height="${H}" fill="url(#ksHimmel)"/>`;
  // Sterne und Mond
  for (let i = 0; i < 26; i++) s += `<circle cx="${n(r() * W)}" cy="${n(r() * 110)}" r="${n(0.4 + r() * 0.9)}" fill="#fff" opacity="${n(0.3 + r() * 0.6)}"/>`;
  const mx = 40 + r() * 220, my = 26 + r() * 20;
  s += `<circle cx="${n(mx)}" cy="${n(my)}" r="30" fill="url(#ksMondschein)"/><circle cx="${n(mx)}" cy="${n(my)}" r="9" fill="#fff8e2"/>`;
  // Landschaft je Lebensraum
  const sil = st.sil;
  if (lr === 'berg') s += `<path d="M0,${BODEN - 40} L60,${BODEN - 110} L95,${BODEN - 80} L150,${BODEN - 130} L210,${BODEN - 75} L250,${BODEN - 100} L300,${BODEN - 55} L300,${BODEN} L0,${BODEN}Z" fill="${sil}" opacity=".8"/><path d="M60,${BODEN - 110} L72,${BODEN - 96} L50,${BODEN - 96}Z M150,${BODEN - 130} L165,${BODEN - 112} L136,${BODEN - 110}Z" fill="#d8e2f2" opacity=".6"/>`;
  if (lr === 'auwald') s += `<rect y="${BODEN - 22}" width="${W}" height="14" fill="#1c3a4a" opacity=".8"/>${Array.from({ length: 8 }, () => `<rect x="${n(r() * W)}" y="${n(BODEN - 20 + r() * 10)}" width="${n(8 + r() * 18)}" height="1.4" fill="#d8f0ff" opacity=".45"/>`).join('')}`;
  if (lr === 'park') s += `<rect x="${n(W - 46)}" y="${BODEN - 92}" width="3" height="92" fill="${sil}"/><rect x="${n(W - 51)}" y="${BODEN - 104}" width="13" height="13" rx="2" fill="#ffd27a"/><circle cx="${n(W - 44)}" cy="${BODEN - 97}" r="34" fill="url(#ksLaterne)"/>`;
  const anz = lr === 'wiese' || lr === 'moor' ? 3 : 6;
  for (let i = 0; i < anz; i++) {
    const x = (i + 0.5) * (W / anz) + (r() - 0.5) * 30;
    if (x > 95 && x < 205 && lr !== 'nadel') continue;
    const art = lr === 'nadel' || lr === 'berg' ? 'fichte' : lr === 'moor' ? (r() < 0.6 ? 'birke' : 'fichte') : 'laub';
    s += `<g opacity=".75">${baum(r, x, 90 + r() * 70, sil, art)}</g>`;
  }
  if (lr === 'totholz') s += `<path d="M-10,${BODEN - 4} C60,${BODEN - 24} 150,${BODEN - 30} 240,${BODEN - 20} L245,${BODEN - 6} C150,${BODEN - 14} 60,${BODEN - 6} -10,${BODEN + 8}Z" fill="#2a2016"/><path d="M0,${BODEN - 6} C60,${BODEN - 24} 150,${BODEN - 30} 230,${BODEN - 22}" stroke="#4f6b2e" stroke-width="4" fill="none" opacity=".8"/>`;
  // Nebelschleier
  s += `<ellipse cx="150" cy="${BODEN - 12}" rx="190" ry="24" fill="#c8d4f0" opacity=".08"/>`;
  return s;
}

function boden(lr, r, st) {
  let s = `<path d="M0,${BODEN - 6} Q75,${BODEN - 14} 150,${BODEN - 8} Q225,${BODEN - 2} ${W},${BODEN - 10} L${W},${H} L0,${H}Z" fill="url(#ksBoden)"/>`;
  // Gras und Moos am Rand – der Pilz selbst bleibt frei
  for (let i = 0; i < 40; i++) {
    const x = r() * W, y = BODEN - 4 + r() * 22;
    if (x > 110 && x < 190 && y < BODEN + 6) continue;
    s += `<path d="M${n(x)},${n(y)} q${n((r() - 0.5) * 4)},-8 ${n((r() - 0.5) * 6)},-${n(9 + r() * 8)}" stroke="${r() < 0.5 ? '#6f9a3e' : '#4f7a2e'}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".85"/>`;
  }
  if (lr === 'laub' || lr === 'totholz' || lr === 'park') for (let i = 0; i < 9; i++) {
    const x = r() < 0.5 ? r() * 95 : 205 + r() * 95, y = BODEN + r() * 18;
    const f = ['#a8742e', '#8a5a2a', '#c48a3a', '#6b4a2a'][Math.floor(r() * 4)];
    s += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="5" ry="2.4" fill="${f}" transform="rotate(${n(r() * 180)} ${n(x)} ${n(y)})"/>`;
  }
  if (lr === 'moor') for (let i = 0; i < 8; i++) { const x = r() < 0.5 ? r() * 100 : 200 + r() * 100; s += `<path d="M${n(x)},${BODEN + 4} l0,-14" stroke="#5a6a3a" stroke-width="1"/><ellipse cx="${n(x)}" cy="${BODEN - 11}" rx="2.4" ry="3.2" fill="#f2f2f6"/>`; }
  if (lr === 'berg') for (let i = 0; i < 5; i++) { const x = r() < 0.5 ? r() * 90 : 210 + r() * 90, y = BODEN + r() * 14; s += `<path d="M${n(x)},${n(y)} l0,-8" stroke="#3a5a2a" stroke-width="1"/><path d="M${n(x - 2.5)},${n(y - 8)} L${n(x)},${n(y - 13)} L${n(x + 2.5)},${n(y - 8)}Z" fill="#4a5ac8"/>`; }
  // Glühwürmchen
  for (let i = 0; i < 5; i++) s += `<circle cx="${n(r() * W)}" cy="${n(60 + r() * 120)}" r="${n(1.2 + r())}" fill="#e6ff9a" opacity=".85"/><circle cx="${n(r() * W)}" cy="${n(60 + r() * 120)}" r="4" fill="#e6ff9a" opacity=".12"/>`;
  return s;
}

// Einen Pilz als verschachteltes SVG in die Szene setzen: Bodenmitte (x, BODEN), Höhe h, Neigung a
function pilzEinsetzen(id, { x, h, a = 0, g = 1, seed = 5, breiteMax = 260 }) {
  const { svg, box } = pilzBild(PILZ[id], { g, seed, laub: 'kissen' });
  const sk = Math.min(h / box.h, breiteMax / box.w);
  const w = box.w * sk, hh = box.h * sk;
  const bx = x + box.l * sk, by = BODEN + 4 - (0 - box.t) * sk;
  const inner = svg.replace('<svg class="pilz-svg"', `<svg x="${n(bx)}" y="${n(by)}" width="${n(w)}" height="${n(hh)}"`);
  return a ? `<g transform="rotate(${n(a)} ${n(x)} ${BODEN + 4})">${inner}</g>` : inner;
}

// Posen: abwechslungsreich, aber pro Art immer gleich (aus dem Namen abgeleitet)
const POSEN = ['held', 'paar', 'trio', 'neigung'];
export function kartenSzene(id) {
  const p = PILZ[id];
  const r = rng(hash(id));
  const lr = p.lr[0];
  const st = STIMMUNG[lr] || STIMMUNG.laub;
  const einfach = ['hut', 'trichter', 'bovist', 'morchel', 'lorchel', 'keule', 'becher'].includes(p.v.typ) && !(p.v.gruppe > 1) && !p.v.substrat;
  const pose = einfach ? POSEN[hash(id + 'pose') % POSEN.length] : 'held';
  const seite = r() < 0.5 ? -1 : 1;
  let pilze = '';
  const hoch = einfach ? 158 : 172;
  if (pose === 'paar') {
    pilze += pilzEinsetzen(id, { x: 150 + seite * 72, h: hoch * 0.42, a: seite * 8, g: 0.5, seed: 31, breiteMax: 90 });
    pilze += pilzEinsetzen(id, { x: 150 - seite * 10, h: hoch, a: -seite * 3 });
  } else if (pose === 'trio') {
    pilze += pilzEinsetzen(id, { x: 72, h: hoch * 0.5, a: -9, g: 0.62, seed: 41, breiteMax: 95 });
    pilze += pilzEinsetzen(id, { x: 230, h: hoch * 0.34, a: 10, g: 0.42, seed: 43, breiteMax: 80 });
    pilze += pilzEinsetzen(id, { x: 150, h: hoch * 0.95, a: 2 });
  } else if (pose === 'neigung') {
    pilze += pilzEinsetzen(id, { x: 150 - seite * 6, h: hoch, a: seite * 7 });
  } else {
    pilze += pilzEinsetzen(id, { x: 150, h: hoch, a: einfach ? (r() - 0.5) * 5 : 0 });
  }
  const defs = `<defs>
 <linearGradient id="ksHimmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st.himmel[0]}"/><stop offset="1" stop-color="${st.himmel[1]}"/></linearGradient>
 <linearGradient id="ksBoden" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st.boden[0]}"/><stop offset="1" stop-color="${st.boden[1]}"/></linearGradient>
 <radialGradient id="ksMondschein"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
 <radialGradient id="ksLaterne"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".5"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
 <radialGradient id="ksLicht" cx="150" cy="${BODEN - 70}" r="140" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${st.licht}" stop-opacity=".38"/><stop offset=".55" stop-color="${st.licht}" stop-opacity=".08"/><stop offset="1" stop-color="${st.licht}" stop-opacity="0"/></radialGradient>
 <radialGradient id="ksVignette" cx="150" cy="115" r="200" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
</defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">${defs}${hintergrund(lr, r, st)}<rect width="${W}" height="${H}" fill="url(#ksLicht)"/>${boden(lr, r, st)}<ellipse cx="150" cy="${BODEN + 5}" rx="80" ry="9" fill="#000" opacity=".3"/>${pilze}<rect width="${W}" height="${H}" fill="url(#ksVignette)"/></svg>`;
}
