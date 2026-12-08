// Prozedurale Vektorzeichnung der Pilze (SVG). Jede Art wird aus ihrem Bauplan (pilze.js → v) gezeichnet.
// Koordinaten: Ursprung = Bodenpunkt in der Mitte, y nach oben negativ. Einheit ≈ 1 mm bei mass 1.
import { PILZ } from './pilze.js';

let zaehler = 0;
const rng = (seed) => { let s = (seed >>> 0) || 7; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const n = (x) => Math.round(x * 10) / 10;
const P = (x, y) => `${n(x)},${n(y)}`;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;

function hex(c) { const v = parseInt(c.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return '#' + A.map((x, i) => Math.round(lerp(x, B[i], t)).toString(16).padStart(2, '0')).join('');
}
const hell = (c, t) => mix(c, '#ffffff', t);
const dunkel = (c, t) => mix(c, '#000000', t);

function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
}

// ---------- Kontext ----------
function neuerKontext(art, opts) {
  const id = 'p' + (++zaehler);
  const c = {
    id, art, v: art.v, r: rng((opts.seed || 1) * 9973 + art.nr * 131), g: clamp(opts.g ?? 1, 0.05, 1), detail: opts.detail !== false,
    defs: [], minx: 0, maxx: 0, miny: 0, uid: 0,
  };
  c.neu = (p) => `${id}${p}${++c.uid}`;
  c.box = (x1, x2, y) => { c.minx = Math.min(c.minx, x1); c.maxx = Math.max(c.maxx, x2); c.miny = Math.min(c.miny, y); };
  c.linGrad = (stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, user = null) => {
    const gid = c.neu('l');
    const u = user ? ` gradientUnits="userSpaceOnUse" x1="${n(user[0])}" y1="${n(user[1])}" x2="${n(user[2])}" y2="${n(user[3])}"` : ` x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`;
    c.defs.push(`<linearGradient id="${gid}"${u}>${stops.map(([o, col, op = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${op}"/>`).join('')}</linearGradient>`);
    return `url(#${gid})`;
  };
  c.radGrad = (stops, cx, cy, r, fx = cx, fy = cy) => {
    const gid = c.neu('r');
    c.defs.push(`<radialGradient id="${gid}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fx="${n(fx)}" fy="${n(fy)}">${stops.map(([o, col, op = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${op}"/>`).join('')}</radialGradient>`);
    return `url(#${gid})`;
  };
  c.clip = (d) => { const cid = c.neu('c'); c.defs.push(`<clipPath id="${cid}"><path d="${d}"/></clipPath>`); return `clip-path="url(#${cid})"`; };
  return c;
}

// ---------- Hutprofile ----------
function huetKette(form, W, CH, yr) {
  const y = (f) => yr - CH * f;
  switch (form) {
    case 'polster': return [[[-W * 1.04, y(0.78)], [-W * 0.6, y(1.0)], [0, y(1)]]];
    case 'flach': return [[[-W * 0.98, y(0.55)], [-W * 0.72, y(1)], [0, y(1)]]];
    case 'kegel': return [[[-W * 0.92, y(0.38)], [-W * 0.36, y(0.97)], [0, y(1)]]];
    case 'gebuckelt': return [[[-W * 0.98, y(0.5)], [-W * 0.62, y(0.74)], [-W * 0.25, y(0.8)]], [[-W * 0.12, y(0.83)], [-W * 0.1, y(1)], [0, y(1)]]];
    case 'spitzbuckel': return [[[-W * 0.95, y(0.42)], [-W * 0.45, y(0.72)], [-W * 0.16, y(0.86)]], [[-W * 0.07, y(0.93)], [-W * 0.03, y(1)], [0, y(1)]]];
    case 'vertieft': return [[[-W * 1.03, y(0.78)], [-W * 0.78, y(1.02)], [-W * 0.46, y(1)]], [[-W * 0.26, y(0.98)], [-W * 0.16, y(0.8)], [0, y(0.8)]]];
    case 'trapez': return [[[-W * 1.0, y(0.72)], [-W * 0.82, y(1)], [-W * 0.5, y(1)]], [[-W * 0.3, y(1)], [-W * 0.15, y(1)], [0, y(1)]]];
    case 'glocke': return [[[-W * 1.0, y(0.5)], [-W * 0.72, y(1)], [0, y(1)]]];
    case 'zylinder': return [[[-W * 1.08, y(0.55)], [-W * 1.02, y(0.94)], [-W * 0.52, y(0.99)]], [[-W * 0.26, y(1.01)], [-W * 0.1, y(1)], [0, y(1)]]];
    default: return [[[-W * 0.98, y(0.62)], [-W * 0.58, y(1)], [0, y(1)]]];
  }
}
function huetPfad(kette, W, yr, U) {
  let d = `M${P(-W, yr)}`;
  for (const [c1, c2, p] of kette) d += ` C${P(...c1)} ${P(...c2)} ${P(...p)}`;
  // gespiegelt zurück
  const pts = [[-W, yr], ...kette.map((s) => s[2])];
  for (let i = kette.length - 1; i >= 0; i--) {
    const [c1, c2] = kette[i];
    const ziel = pts[i];
    d += ` C${P(-c2[0], c2[1])} ${P(-c1[0], c1[1])} ${P(-ziel[0], ziel[1])}`;
  }
  d += ` Q${P(0, yr + U * 0.5)} ${P(-W, yr)}Z`;
  return d;
}
// Abtastung der linken Hälfte → Höhe der Oberfläche bei |x|
function profil(kette, W, yr) {
  const pts = [];
  let p0 = [-W, yr];
  for (const [c1, c2, p] of kette) { for (let i = 0; i <= 16; i++) pts.push(bez(p0, c1, c2, p, i / 16)); p0 = p; }
  pts.sort((a, b) => a[0] - b[0]);
  const obenY = (x) => {
    const ax = -Math.abs(x);
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= ax) { const a = pts[i - 1], b = pts[i]; const t = (ax - a[0]) / ((b[0] - a[0]) || 1); return lerp(a[1], b[1], t); }
    return pts[pts.length - 1][1];
  };
  return obenY;
}

// ---------- Laubdecke über der Stielbasis (lässt sich wegräumen) ----------
const LAUBFARBEN = ['#6b4a2a', '#8a5a2a', '#a8742e', '#5a3a22', '#7a5e32', '#94502a', '#6a6a30', '#b4823a', '#4e3420'];
function blatt(r, x, y, L, a, f) {
  const w = L * (0.3 + r() * 0.2);
  const eiche = r() < 0.3;
  let d;
  if (eiche) {
    d = `M${P(-L / 2, 0)}`;
    for (let i = 1; i <= 4; i++) d += ` Q${P(-L / 2 + (L * (i - 0.5)) / 4, -w * 1.25)} ${P(-L / 2 + (L * i) / 4, -w * 0.55)}`;
    for (let i = 3; i >= 0; i--) d += ` Q${P(-L / 2 + (L * (i + 0.5)) / 4, w * 1.25)} ${P(-L / 2 + (L * i) / 4, w * 0.55 * (i ? 1 : 0))}`;
    d += 'Z';
  } else d = `M${P(-L / 2, 0)} Q${P(0, -w)} ${P(L / 2, 0)} Q${P(0, w)} ${P(-L / 2, 0)}Z`;
  return `<g transform="translate(${n(x)},${n(y)}) rotate(${n(a)})"><path d="${d}" fill="${f}" stroke="${dunkel(f, 0.4)}" stroke-width=".4"/><path d="M${P(-L / 2, 0)} Q${P(0, -w * 0.5)} ${P(L / 2, 0)} Q${P(0, -w * 0.15)} ${P(-L / 2, 0)}Z" fill="${hell(f, 0.18)}" opacity=".55"/><path d="M${P(-L / 2 - 1.5, 0.3)} L${P(L / 2, 0)}" stroke="${dunkel(f, 0.45)}" stroke-width=".4"/></g>`;
}
function laubdecke(c, breite, hoehe) {
  const r = c.r;
  let s = '';
  const moos = c.linGrad([[0, '#4f6b2e'], [1, '#2c3f1a']]);
  const groesse = Math.max(0.55, Math.min(1.3, hoehe / 26));
  // dunkler Laubhaufen als Grund, damit keine Lücken bleiben
  s += `<path d="M${P(-breite * 1.15, 5)} C${P(-breite * 1.1, -hoehe * 0.55)} ${P(-breite * 0.5, -hoehe * 0.9)} ${P(0, -hoehe * 0.85)} C${P(breite * 0.5, -hoehe * 0.9)} ${P(breite * 1.1, -hoehe * 0.55)} ${P(breite * 1.15, 5)}Z" fill="#3a2614"/>`;
  for (let i = 0; i < 4; i++) {
    const x = (r() - 0.5) * breite * 1.8, w = breite * (0.22 + r() * 0.2), h = hoehe * (0.2 + r() * 0.25);
    s += `<path d="M${P(x - w, 4)} C${P(x - w, -h * 0.6)} ${P(x - w * 0.4, -h)} ${P(x, -h)} C${P(x + w * 0.4, -h)} ${P(x + w, -h * 0.6)} ${P(x + w, 4)}Z" fill="${moos}"/>`;
    if (c.detail) for (let k = 0; k < 7; k++) { const px = x + (r() - 0.5) * w * 1.4; s += `<circle cx="${n(px)}" cy="${n(-h * (0.4 + r() * 0.5))}" r="${n(0.6 + r())}" fill="#6f8f3a" opacity=".7"/>`; }
  }
  // dichte Blätterschicht, unten am dichtesten
  const anz = c.detail ? 44 : 24;
  for (let i = 0; i < anz; i++) {
    const tiefe = r() ** 0.8;
    const brt = breite * (1.15 - tiefe * 0.45);
    const x = (r() - 0.5) * brt * 2, y = -tiefe * hoehe * 0.92 + 4;
    s += blatt(r, x, y, (6 + r() * 9) * groesse, (r() - 0.5) * 170, LAUBFARBEN[Math.floor(r() * LAUBFARBEN.length)]);
  }
  for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * breite * 2, y = -r() * hoehe * 0.7; const a = r() * 180; s += `<path d="M${P(x, y)} l${P(Math.cos(a) * 8, Math.sin(a) * 3)}" stroke="#4a3220" stroke-width=".8" stroke-linecap="round"/>`; }
  return `<g class="laubdecke">${s}</g>`;
}

// ---------- Bodenkissen: bleibt immer liegen und verdeckt die Stielenden ----------
function bodenkissen(c, breite, hoch) {
  const r = c.r;
  const h = hoch;
  // weich auslaufende Hügelform ohne senkrechte Kanten
  const B = breite * 1.3;
  let d = `M${P(-B, 6)}`;
  const schritte = 12;
  for (let i = 1; i <= schritte; i++) {
    const t = i / schritte, x = -B + 2 * B * t;
    const huelle = Math.sin(t * Math.PI) ** 0.6;
    const y = i === schritte ? 6 : -h * huelle * (0.75 + r() * 0.35) + 6 * (1 - huelle);
    d += ` Q${P(x - B / schritte, y - h * 0.25 * huelle)} ${P(x, y)}`;
  }
  d += ` Q${P(0, 10)} ${P(-B, 6)}Z`;
  let s = `<path d="${d}" fill="${c.linGrad([[0, '#55732f'], [0.45, '#3a5222'], [1, '#2a2416']])}"/>`;
  for (let i = 0; i < (c.detail ? 18 : 9); i++) { const x = (r() - 0.5) * breite * 2.2; s += `<path d="M${P(x, -h * 0.4)} q${P((r() - 0.5) * 3, -h * 0.9)} ${P((r() - 0.5) * 4, -h * (1 + r() * 0.8))}" stroke="${r() < 0.5 ? '#6f8f3a' : '#4f6b2e'}" stroke-width="${n(0.6 + r() * 0.5)}" fill="none" stroke-linecap="round"/>`; }
  for (let i = 0; i < (c.detail ? 22 : 10); i++) s += `<circle cx="${n((r() - 0.5) * breite * 2.2)}" cy="${n(-r() * h * 0.7)}" r="${n(0.5 + r() * 0.8)}" fill="${r() < 0.5 ? '#7aa04a' : '#3a2a18'}" opacity=".8"/>`;
  for (let i = 0; i < 5; i++) s += blatt(r, (r() - 0.5) * breite * 2, -r() * h * 0.5 + 1, (4 + r() * 5) * Math.min(1.2, h / 7), (r() - 0.5) * 40, LAUBFARBEN[Math.floor(r() * LAUBFARBEN.length)]);
  return `<g class="bodenkissen">${s}</g>`;
}

function bodenschatten(c, rx) {
  return `<ellipse cx="0" cy="1" rx="${n(rx)}" ry="${n(rx * 0.22)}" fill="#000" opacity=".38" class="pilz-schatten"/>`;
}

// ---------- Hutpilz ----------
function hutpilz(c, g, k = {}) {
  const v = c.v, H0 = v.hut, S = v.stiel, Un = v.unten, r = c.r;
  const s = k.s || 1;
  let form = H0.form || 'konvex';
  if (g < 0.5 && ['flach', 'vertieft', 'gebuckelt', 'trapez'].includes(form)) form = 'konvex';
  if (g < 0.5 && form === 'spitzbuckel') form = 'kegel';
  if (g < 0.35 && form === 'polster') form = 'konvex';
  const W = H0.b * (0.4 + 0.6 * g) * s;
  const CH = H0.h * (0.45 + 0.55 * g) * (1 + (1 - g) * 0.35) * s;
  const Ls0 = S.h * (0.25 + 0.75 * g) * s * (k.hs || 1);
  const U = form === 'zylinder' ? W * 0.14 : W * (Un.klein ? 0.1 : 0.2) * (g < 0.4 ? 0.6 : 1);
  const yr = -Ls0 - U * 0.55;
  const yTop = yr + U * 0.55;
  const Ls = -yTop;
  const bt = S.b * (0.65 + 0.35 * g) * s, fb = S.fuss * (0.7 + 0.3 * g) * s, bauch = (S.bauch || 0) * (0.5 + 0.5 * g) * s;
  c.box(-Math.max(W, fb * 2) - 4, Math.max(W, fb * 2) + 4, yr - CH - 4);
  let out = '';

  // ----- Stiel -----
  const stielD = `M${P(-bt, yTop)} C${P(-bt - bauch * 0.3, yTop + Ls * 0.4)} ${P(-(fb + bauch), -Ls * 0.25)} ${P(-fb, 0)} Q${P(0, fb * 0.35)} ${P(fb, 0)} C${P(fb + bauch, -Ls * 0.25)} ${P(bt + bauch * 0.3, yTop + Ls * 0.4)} ${P(bt, yTop)}Z`;
  const sf = S.farbe;
  const stielFill = c.linGrad([[0, dunkel(sf, 0.38)], [0.28, hell(sf, 0.12)], [0.55, sf], [1, dunkel(sf, 0.42)]], 0, 0, 1, 0);
  let stiel = `<path d="${stielD}" fill="${stielFill}"/>`;
  if (v.stiel.basisFarbe && !S.basis) stiel += `<path d="${stielD}" fill="${c.linGrad([[0, S.basisFarbe, 0], [0.7, S.basisFarbe, 0], [1, S.basisFarbe, 0.85]], 0, 0, 0, 1)}"/>`;
  // Stielmuster
  let sm = '';
  const mf = S.mf || dunkel(sf, 0.3);
  const breiteBei = (y) => { const t = clamp((y - yTop) / Ls); return lerp(bt, fb, t) + bauch * Math.sin(t * Math.PI * 0.8) * 1.0; };
  if (S.muster === 'netz') {
    const ende = v.id === 'satansroehrling' ? -2 : yTop + Ls * 0.78;
    let row = 0;
    for (let y = yTop + 2; y < ende; y += 3.4 * s, row++) {
      const w = breiteBei(y);
      for (let x = -w + (row % 2) * 1.7 * s; x < w; x += 3.4 * s) {
        const fx = 1 - Math.pow(x / w, 2) * 0.6;
        sm += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(1.5 * s * fx)}" ry="${n(1.9 * s)}" fill="none" stroke="${mf}" stroke-width="${n(0.5 * s)}"/>`;
      }
    }
  } else if (S.muster === 'flocken' || S.muster === 'punkte') {
    const anz = Math.round(Ls * (S.muster === 'punkte' ? 0.8 : 2.2));
    for (let i = 0; i < anz; i++) { const y = yTop + Ls * (S.muster === 'punkte' ? r() * 0.4 : 0.05 + r() * 0.9); const w = breiteBei(y); sm += `<circle cx="${n((r() * 2 - 1) * w)}" cy="${n(y)}" r="${n((0.35 + r() * 0.55) * s)}" fill="${mf}" opacity="${n(0.6 + r() * 0.4)}"/>`; }
  } else if (S.muster === 'natter') {
    for (let y = yTop + Ls * 0.2; y < -3; y += 5.5 * s) {
      const w = breiteBei(y);
      let d = `M${P(-w, y)}`;
      for (let x = -w, i = 0; x <= w; x += 2.4 * s, i++) d += ` L${P(x, y + (i % 2 ? 1.6 : -1.2) * s)}`;
      sm += `<path d="${d}" fill="none" stroke="${mf}" stroke-width="${n(0.8 * s)}" opacity=".5" stroke-linejoin="round"/>`;
    }
  } else if (S.muster === 'schuppen') {
    const start = S.ring ? yTop + Ls * 0.2 : yTop + 2;
    const anz = Math.round(Ls * 1.6);
    for (let i = 0; i < anz; i++) { const y = start + r() * (-start - 2); const w = breiteBei(y); sm += `<ellipse cx="${n((r() * 2 - 1) * w * 0.9)}" cy="${n(y)}" rx="${n(0.45 * s)}" ry="${n((0.9 + r() * 0.8) * s)}" fill="${mf}" opacity="${n(0.6 + r() * 0.4)}" transform="rotate(${n((r() - 0.5) * 30)} ${n(0)} ${n(y)})"/>`; }
  } else if (S.muster === 'fasern') {
    for (let i = 0; i < 9; i++) { const x0 = (i / 8 - 0.5) * 1.8; sm += `<path d="M${P(x0 * bt, yTop)} Q${P(x0 * (bt + bauch) * 1.05, -Ls * 0.5)} ${P(x0 * fb, 0)}" fill="none" stroke="${mf}" stroke-width="${n(0.35 * s)}" opacity=".55"/>`; }
  } else if (S.muster === 'gruben') {
    for (let i = 0; i < 6; i++) { const y = yTop + Ls * (0.2 + r() * 0.7); const w = breiteBei(y); sm += `<ellipse cx="${n((r() * 2 - 1) * w * 0.7)}" cy="${n(y)}" rx="${n(1.3 * s)}" ry="${n(1.8 * s)}" fill="${mf}" opacity=".55"/>`; }
  } else if (S.muster === 'guertel') {
    for (let i = 0; i < 3; i++) { const y = yTop + Ls * (0.45 + i * 0.16); const w = breiteBei(y); sm += `<path d="M${P(-w, y)} Q${P(0, y + 2.5 * s)} ${P(w, y - 1 * s)}" fill="none" stroke="${mf}" stroke-width="${n(1.8 * s)}" opacity=".85"/>`; }
  }
  // Schatten unter dem Hut
  sm += `<rect x="${n(-W)}" y="${n(yTop - 1)}" width="${n(2 * W)}" height="${n(Ls * 0.3)}" fill="${c.linGrad([[0, '#000', 0.45], [1, '#000', 0]])}"/>`;
  stiel += `<g ${c.clip(stielD)}>${sm}</g>`;

  // Basis
  let basis = '';
  const bf = S.basisFarbe || sf;
  const knolleFill = c.linGrad([[0, dunkel(bf, 0.3)], [0.3, hell(bf, 0.15)], [0.6, bf], [1, dunkel(bf, 0.38)]], 0, 0, 1, 0);
  const kr = fb * (S.basisGross ? 2.1 : 1.7);
  if (S.basis === 'knolle' || S.basis === 'gerandet' || S.basis === 'warzenringe') {
    basis += `<ellipse cx="0" cy="${n(-fb * 1.0)}" rx="${n(kr)}" ry="${n(fb * 1.25)}" fill="${knolleFill}"/>`;
    if (S.basis === 'gerandet') basis += `<path d="M${P(-kr * 0.98, -fb * 1.2)} Q${P(0, -fb * 0.55)} ${P(kr * 0.98, -fb * 1.2)}" fill="none" stroke="${hell(bf, 0.4)}" stroke-width="${n(1.6 * s)}"/><path d="M${P(-kr * 0.98, -fb * 1.05)} Q${P(0, -fb * 0.4)} ${P(kr * 0.98, -fb * 1.05)}" fill="none" stroke="${dunkel(bf, 0.3)}" stroke-width="${n(0.6 * s)}"/>`;
    if (S.basis === 'warzenringe') for (let j = 0; j < 3; j++) { const yy = -fb * (1.1 + j * 0.45); const w = kr * (0.95 - j * 0.18); for (let x = -w; x <= w; x += 2.2 * s) basis += `<circle cx="${n(x)}" cy="${n(yy + Math.abs(x / w) * -1.2 + 1.2 * (1 - Math.abs(x / w)))}" r="${n(0.75 * s)}" fill="#fbf7ea" stroke="#cfc6b0" stroke-width=".3"/>`; }
  } else if (S.basis === 'scheide') {
    const vf = S.basisFarbe || '#f2efe4';
    const vw = fb * 1.75, vh = fb * 2.9;
    let d = `M${P(-vw, 1)} C${P(-vw * 1.12, -vh * 0.4)} ${P(-vw * 1.05, -vh * 0.8)} ${P(-vw * 0.85, -vh)}`;
    const zacken = 5;
    for (let i = 1; i <= zacken; i++) { const x = lerp(-vw * 0.85, vw * 0.85, i / zacken); d += ` L${P(x - vw * 0.12, -vh * (0.68 + r() * 0.1))} L${P(x, -vh * (0.92 + r() * 0.12))}`; }
    d += ` C${P(vw * 1.05, -vh * 0.8)} ${P(vw * 1.12, -vh * 0.4)} ${P(vw, 1)}Z`;
    basis += `<ellipse cx="0" cy="${n(-fb * 0.9)}" rx="${n(fb * 1.35)}" ry="${n(fb * 1.1)}" fill="${knolleFill}"/>`;
    basis += `<path d="${d}" fill="${c.linGrad([[0, dunkel(vf, 0.25)], [0.35, hell(vf, 0.2)], [0.65, vf], [1, dunkel(vf, 0.3)]], 0, 0, 1, 0)}" stroke="${dunkel(vf, 0.3)}" stroke-width=".5" opacity=".97"/>`;
    basis += `<path d="M${P(-vw * 0.6, -vh * 0.5)} Q${P(0, -vh * 0.3)} ${P(vw * 0.6, -vh * 0.55)}" fill="none" stroke="${dunkel(vf, 0.18)}" stroke-width=".6" opacity=".6"/>`;
  }

  // Ring
  let ring = '';
  if (S.ring) {
    const R = S.ring, rf = R.farbe;
    const yR = yTop + Ls * (R.tief ? 0.32 : 0.14);
    const w = breiteBei(yR);
    const rh = Ls * (R.zart ? 0.05 : 0.085);
    const ringFill = c.linGrad([[0, dunkel(rf, 0.3)], [0.35, hell(rf, 0.2)], [0.7, rf], [1, dunkel(rf, 0.35)]], 0, 0, 1, 0);
    if (R.typ === 'haengend') {
      let d = `M${P(-w * 1.02, yR)} L${P(w * 1.02, yR)} C${P(w * 1.5, yR + rh * 0.2)} ${P(w * 1.9, yR + rh * 0.6)} ${P(w * 1.8, yR + rh)}`;
      const wellen = 6;
      for (let i = 1; i <= wellen; i++) { const x = lerp(w * 1.8, -w * 1.8, i / wellen); d += ` Q${P(lerp(w * 1.8, -w * 1.8, (i - 0.5) / wellen), yR + rh * (1.35 + r() * 0.2))} ${P(x, yR + rh * (0.95 + r() * 0.15))}`; }
      d += ` C${P(-w * 1.9, yR + rh * 0.6)} ${P(-w * 1.5, yR + rh * 0.2)} ${P(-w * 1.02, yR)}Z`;
      ring += `<path d="${d}" fill="${ringFill}" stroke="${dunkel(rf, 0.25)}" stroke-width=".4"/>`;
      if (R.gerieft) for (let i = -3; i <= 3; i++) ring += `<path d="M${P(i * w * 0.4, yR + 0.5)} L${P(i * w * 0.55, yR + rh * 0.8)}" stroke="${dunkel(rf, 0.3)}" stroke-width=".35"/>`;
    } else if (R.typ === 'manschette') {
      ring += `<path d="M${P(-w * 1.25, yR)} Q${P(0, yR + 2 * s)} ${P(w * 1.25, yR)} L${P(w * 1.2, yR + rh)} Q${P(0, yR + rh + 2.5 * s)} ${P(-w * 1.2, yR + rh)}Z" fill="${ringFill}" stroke="${dunkel(rf, 0.3)}" stroke-width=".4"/>`;
      for (let i = -2; i <= 2; i++) ring += `<path d="M${P(i * w * 0.45, yR + 1)} l${P(0.3, rh * 0.8)}" stroke="${dunkel(rf, 0.25)}" stroke-width=".4"/>`;
    } else {
      ring += `<ellipse cx="0" cy="${n(yR + rh * 0.3)}" rx="${n(w * 1.95)}" ry="${n(rh * 0.55)}" fill="${ringFill}" stroke="${dunkel(rf, 0.35)}" stroke-width=".5"/><ellipse cx="0" cy="${n(yR + rh * 0.05)}" rx="${n(w * 1.7)}" ry="${n(rh * 0.3)}" fill="none" stroke="${hell(rf, 0.35)}" stroke-width=".5"/>`;
    }
  }

  // ----- Unterseite (Linse) -----
  const lensD = `M${P(-W, yr)} Q${P(0, yr + U * 0.5)} ${P(W, yr)} Q${P(0, yr + 2 * U)} ${P(-W, yr)}Z`;
  const uf = Un.farbe;
  let unten = `<path d="${lensD}" fill="${uf}"/>`;
  let um = '';
  const zentrum = [0, yr + U * 0.55];
  const untenPunkt = (t) => { const u = 1 - t; return [u * u * W + t * t * -W, u * u * yr + 2 * t * u * (yr + 2 * U) + t * t * yr]; };
  const obenPunkt = (t) => { const u = 1 - t; return [u * u * -W + t * t * W, u * u * yr + 2 * t * u * (yr + U * 0.5) + t * t * yr]; };
  if (Un.typ === 'lamellen') {
    const anz = Un.dicht ? 64 : Un.entfernt ? 16 : 44;
    const sw = Un.entfernt ? 0.9 : Un.dicht ? 0.3 : 0.45;
    for (let i = 0; i <= anz; i++) {
      const t = i / anz;
      const [x1, y1] = untenPunkt(t);
      const start = (x, y, f) => [lerp(zentrum[0], x, f), lerp(zentrum[1], y, f)];
      um += `<path d="M${P(...start(x1, y1, 0.22))} L${P(x1, y1)}" stroke="${dunkel(uf, 0.28)}" stroke-width="${n(sw * s)}"/>`;
      if (i % 2) { const [x2, y2] = obenPunkt(t); um += `<path d="M${P(...start(x2, y2, 0.3))} L${P(x2, y2)}" stroke="${dunkel(uf, 0.35)}" stroke-width="${n(sw * 0.8 * s)}" opacity=".45"/>`; }
    }
    if (Un.flecken) for (let i = 0; i < 5; i++) { const [x, y] = untenPunkt(0.15 + r() * 0.7); um += `<ellipse cx="${n(x * 0.8)}" cy="${n(lerp(zentrum[1], y, 0.7))}" rx="${n(2.5 * s)}" ry="${n(1.2 * s)}" fill="${Un.flecken}" opacity=".6"/>`; }
  } else if (Un.typ === 'roehren') {
    const pid = c.neu('pat');
    const ps = 2.1 * s;
    c.defs.push(`<pattern id="${pid}" width="${n(ps)}" height="${n(ps * 0.8)}" patternUnits="userSpaceOnUse"><circle cx="${n(ps / 2)}" cy="${n(ps * 0.4)}" r="${n(ps * 0.27)}" fill="${dunkel(uf, 0.3)}"/></pattern>`);
    um += `<path d="${lensD}" fill="url(#${pid})" opacity=".85"/>`;
  } else if (Un.typ === 'stacheln') {
    for (let i = 0; i < 70; i++) { const t = r(); const [x1, y1] = untenPunkt(t); const f = r(); um += `<circle cx="${n(lerp(zentrum[0], x1, f))}" cy="${n(lerp(zentrum[1], y1, f))}" r="${n(0.6 * s)}" fill="${dunkel(uf, 0.18)}"/>`; }
  }
  unten += `<g ${c.clip(lensD)}>${um}<path d="${lensD}" fill="${c.linGrad([[0, '#000', 0.4], [1, '#000', 0]])}"/></g>`;
  if (Un.typ === 'stacheln') {
    for (let i = 1; i < 26; i++) { const [x, y] = untenPunkt(i / 26); const L = U * (0.7 + r() * 0.6); unten += `<path d="M${P(x - 0.9 * s, y - 1)} L${P(x + 0.9 * s, y - 1)} L${P(x + (r() - 0.5), y + L)}Z" fill="${hell(uf, 0.05)}" stroke="${dunkel(uf, 0.2)}" stroke-width=".3"/>`; }
  }

  // ----- Hut -----
  const kette = huetKette(form, W, CH, yr);
  const hutD = huetPfad(kette, W, yr, U);
  const obenY = profil(kette, W, yr);
  const [f0, f1] = H0.farbe;
  let hut;
  if (H0.hygrophan) hut = `<path d="${hutD}" fill="${c.radGrad([[0, f0], [0.55, f0], [0.8, f1], [1, dunkel(f1, 0.15)]], 0, yr - CH, W * 1.15)}"/>`;
  else hut = `<path d="${hutD}" fill="${c.linGrad([[0, f0], [0.75, f1], [1, dunkel(f1, 0.12)]], 0, 0, 0, 1)}"/>`;
  let hm = '';
  const surf = (rho, phi) => [rho * Math.sin(phi), obenY(rho) + rho * 0.16 * Math.cos(phi) * (form === 'zylinder' ? 0.3 : 1)];
  const hmf = H0.mf || dunkel(f0, 0.35);
  if (H0.zentrum) hm += `<ellipse cx="0" cy="${n(yr - CH * 0.93)}" rx="${n(W * 0.42)}" ry="${n(CH * 0.32)}" fill="${c.radGrad([[0, H0.zentrum, 1], [0.55, H0.zentrum, 0.8], [1, H0.zentrum, 0]], 0, yr - CH * 0.93, W * 0.42)}"/>`;
  if (H0.muster === 'mischung') for (let i = 0; i < 6; i++) { const [x, y] = surf(W * r() * 0.9, (r() - 0.5) * 2.8); hm += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(W * 0.3)}" ry="${n(CH * 0.35)}" fill="${c.radGrad([[0, hmf, 0.75], [1, hmf, 0]], x, y, W * 0.3)}"/>`; }
  if (H0.muster === 'warzen' || H0.muster === 'flocken') {
    const flocke = H0.muster === 'flocken';
    const anz = Math.round((H0.klein ? 1.0 : 0.55) * W * (flocke ? 0.8 : 1) * (c.detail ? 1 : 0.6));
    for (let i = 0; i < anz; i++) {
      const rho = W * Math.sqrt(r()) * 0.92, phi = (r() - 0.5) * 2.9;
      const [x, y] = surf(rho, phi);
      const rad = W * (H0.klein ? 0.035 : 0.055) * (0.6 + r() * 0.8) * (0.4 + 0.6 * Math.cos(phi) * 0.9 + 0.1) * (1 - (rho / W) * 0.3);
      if (flocke) {
        let d = '';
        for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; const rr = rad * (0.7 + r() * 0.6); d += `${j ? 'L' : 'M'}${P(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.7)}`; }
        hm += `<path d="${d}Z" fill="${hmf}" opacity="${n(0.65 + r() * 0.3)}"/>`;
      } else {
        hm += `<ellipse cx="${n(x + 0.3)}" cy="${n(y + 0.5)}" rx="${n(rad * 1.1)}" ry="${n(rad * 0.8)}" fill="#000" opacity=".22"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rad)}" ry="${n(rad * 0.72)}" fill="${hmf}"/><ellipse cx="${n(x - rad * 0.25)}" cy="${n(y - rad * 0.25)}" rx="${n(rad * 0.4)}" ry="${n(rad * 0.25)}" fill="#fff" opacity=".6"/>`;
      }
    }
  }
  if (H0.muster === 'schuppen') {
    const nurMitte = W < 40;
    for (let ring = 0; ring < 7; ring++) {
      const f = 0.1 + ring * (nurMitte ? 0.07 : 0.12);
      if (f > 0.95) break;
      const rho = W * f;
      const anz = Math.round(4 + rho * 0.35);
      for (let i = 0; i < anz; i++) {
        const phi = -1.45 + (i + 0.5 + (r() - 0.5) * 0.4) / anz * 2.9;
        const [x, y] = surf(rho, phi);
        const gr = (nurMitte ? 1.3 : 3.2) * s * (1 - f * 0.5) * (0.5 + 0.5 * Math.cos(phi));
        hm += `<path d="M${P(x - gr, y - gr * 0.3)} Q${P(x, y + gr * 0.9)} ${P(x + gr, y - gr * 0.3)} Q${P(x, y + gr * 0.2)} ${P(x - gr, y - gr * 0.3)}Z" fill="${hmf}" opacity="${n(0.7 + r() * 0.3)}"/>`;
      }
    }
  }
  if (H0.muster === 'fasern') {
    const anz = Math.round(W * 1.1);
    for (let i = 0; i <= anz; i++) {
      const xr = -W + (2 * W * (i + (r() - 0.5) * 0.6)) / anz;
      hm += `<path d="M${P(xr * 0.06, obenY(xr * 0.06) + 0.4)} Q${P(xr * 0.62, obenY(xr * 0.62) + 0.3)} ${P(xr, yr + 0.5)}" fill="none" stroke="${hmf}" stroke-width="${n((0.25 + r() * 0.3) * s)}" opacity="${n(0.35 + r() * 0.35)}"/>`;
    }
  }
  if (H0.muster === 'zonen') {
    for (const f of [0.22, 0.4, 0.58, 0.74, 0.88]) { const rho = W * f; const y = obenY(rho); hm += `<path d="M${P(-rho, y)} Q${P(0, y + rho * 0.34)} ${P(rho, y)}" fill="none" stroke="${hmf}" stroke-width="${n(W * 0.045)}" opacity=".5"/>`; }
  }
  if (H0.muster === 'zottig') {
    for (let y = yr - CH * 0.88; y < yr - 2; y += 4.2 * s) {
      let w = 0; for (let x = 0; x < W * 1.1; x += 0.5) if (obenY(x) <= y) w = x;
      for (let x = -w + r() * 2; x < w; x += 3.6 * s) { const gr = 1.5 * s * (1 - Math.abs(x / (w || 1)) * 0.4); hm += `<path d="M${P(x - gr, y)} Q${P(x, y - gr * 1.5)} ${P(x + gr, y + 0.3)} Q${P(x, y - gr * 0.4)} ${P(x - gr, y)}Z" fill="${hmf}" opacity=".85"/>`; }
    }
  }
  if (H0.flecken) for (let i = 0; i < 5; i++) { const [x, y] = surf(W * (0.3 + r() * 0.6), (r() - 0.5) * 2.6); hm += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(W * 0.12)}" ry="${n(W * 0.07)}" fill="${H0.flecken}" opacity=".5"/>`; }
  if (H0.rand === 'gerieft') for (let i = 1; i < 34; i++) {
    const phi = -1.45 + (i / 34) * 2.9;
    const rho = W * 0.99, [x0, y0] = surf(rho, phi), [x1, y1] = surf(W * (0.78 - r() * 0.1), phi);
    hm += `<path d="M${P(x0, y0 + 0.6)} Q${P((x0 + x1) / 2, (y0 + y1) / 2 + 0.4)} ${P(x1, y1)}" stroke="${dunkel(f1, 0.25)}" stroke-width="${n(0.4 * s)}" fill="none" opacity="${n((0.25 + r() * 0.2) * Math.cos(phi))}"/>`;
  }
  if (H0.rand === 'rissig') for (let i = 1; i < 10; i++) { const xr = -W + (2 * W * i) / 10 + (r() - 0.5) * 3; hm += `<path d="M${P(xr, yr + 0.5)} L${P(xr * 0.95, lerp(yr, obenY(xr), 0.32))}" stroke="${dunkel(f1, 0.5)}" stroke-width="${n(0.8 * s)}"/>`; }
  if (H0.randHell) hm += `<path d="M${P(-W, yr)} Q${P(0, yr + U * 0.5)} ${P(W, yr)}" fill="none" stroke="${H0.randHell}" stroke-width="${n(2.4 * s)}" opacity=".75"/>`;
  if (H0.randFarbe && H0.rand !== 'zottig') hm += `<path d="M${P(-W, yr)} Q${P(0, yr + U * 0.5)} ${P(W, yr)}" fill="none" stroke="${H0.randFarbe}" stroke-width="${n(2.2 * s)}" opacity=".9"/>`;
  // Licht und Schatten
  hm += `<path d="${hutD}" fill="${c.radGrad([[0, '#fff', 0.32], [0.45, '#fff', 0], [0.85, '#000', 0.12], [1, '#000', 0.32]], -W * 0.28, yr - CH * 0.75, W * 1.25)}"/>`;
  if (H0.muster === 'glanz' || H0.glanz || H0.schleim) {
    hm += `<ellipse cx="${n(-W * 0.38)}" cy="${n(yr - CH * 0.68)}" rx="${n(W * 0.26)}" ry="${n(CH * 0.13)}" fill="#fff" opacity="${H0.schleim ? 0.55 : 0.32}" transform="rotate(-22 ${n(-W * 0.38)} ${n(yr - CH * 0.68)})"/>`;
    if (H0.schleim) hm += `<ellipse cx="${n(W * 0.2)}" cy="${n(yr - CH * 0.85)}" rx="${n(W * 0.08)}" ry="${n(CH * 0.05)}" fill="#fff" opacity=".7"/>`;
  }
  hut += `<g ${c.clip(hutD)}>${hm}</g>`;
  hut += `<path d="${hutD}" fill="none" stroke="${dunkel(f1, 0.45)}" stroke-width="${n(0.5 * s)}" opacity=".6"/>`;
  if (H0.rand === 'eingerollt') hut += `<path d="M${P(-W, yr)} Q${P(0, yr + U * 0.65)} ${P(W, yr)}" fill="none" stroke="${dunkel(f1, 0.1)}" stroke-width="${n(3.2 * s)}" stroke-linecap="round"/><path d="M${P(-W * 0.9, yr + 0.6)} Q${P(0, yr + U * 0.7)} ${P(W * 0.9, yr + 0.6)}" fill="none" stroke="${hell(f1, 0.25)}" stroke-width="${n(0.8 * s)}" opacity=".7"/>`;
  if (H0.rand === 'zottig') for (let i = 0; i < 34; i++) { const t = i / 33; const [x, y] = obenPunkt(t); const L = 2.2 + r() * 2; hut += `<path d="M${P(x, y - 0.5)} q${P((r() - 0.5) * 2, L * 0.6)} ${P((r() - 0.5) * 1.6, L)}" stroke="${H0.randFarbe || hell(f1, 0.5)}" stroke-width="${n(0.7 * s)}" fill="none" stroke-linecap="round"/>`; }

  // Schräglage
  const schief = (H0.schief || 0) * 40;
  const hutGruppe = schief ? `<g transform="rotate(${n(schief)} 0 ${n(yTop)})">${unten}${hut}</g>` : unten + hut;
  out += stiel + basis + ring + hutGruppe;
  return { svg: out, fb, W };
}

// ---------- Trichter (Pfifferling & Co.) ----------
function trichter(c, g, k = {}) {
  const v = c.v, H0 = v.hut, S = v.stiel, Un = v.unten, r = c.r;
  const s = k.s || 1;
  const W = H0.b * (0.35 + 0.65 * g) * s, CH = H0.h * (0.45 + 0.55 * g) * s, Ls = S.h * (0.4 + 0.6 * g) * s;
  const bt = S.b * s * (0.7 + 0.3 * g), fb = S.fuss * s;
  const yR = -Ls - CH, ry = W * (v.tief ? 0.36 : 0.27);
  c.box(-W - 4, W + 4, yR - ry - 4);
  const wellig = H0.wellig || 0;
  const rand = (th) => 1 + 0.07 * wellig * Math.sin(5 * th + 1.3) + 0.04 * wellig * Math.sin(9 * th);
  const randPkt = (th) => [W * rand(th) * Math.cos(th), yR + ry * rand(th) * Math.sin(th)];
  let vorn = '';
  for (let i = 0; i <= 24; i++) { const th = Math.PI - (i / 24) * Math.PI; vorn += ` L${P(...randPkt(th))}`; }
  const koerperD = `M${P(-fb, 0)} C${P(-fb, -Ls * 0.5)} ${P(-bt, -Ls * 0.8)} ${P(-bt, -Ls)} C${P(-bt * 1.3, -Ls - CH * 0.45)} ${P(-W * 0.8, yR + CH * 0.1)} ${P(...randPkt(Math.PI))}${vorn} C${P(W * 0.8, yR + CH * 0.1)} ${P(bt * 1.3, -Ls - CH * 0.45)} ${P(bt, -Ls)} C${P(bt, -Ls * 0.8)} ${P(fb, -Ls * 0.5)} ${P(fb, 0)} Q${P(0, fb * 0.4)} ${P(-fb, 0)}Z`;
  const uf = Un.farbe;
  let s1 = `<path d="${koerperD}" fill="${c.linGrad([[0, dunkel(uf, 0.35)], [0.3, hell(uf, 0.1)], [0.6, uf], [1, dunkel(uf, 0.4)]], 0, 0, 1, 0)}"/>`;
  let lin = '';
  const anz = Un.typ === 'leisten' ? 16 : Un.typ === 'glatt' ? 8 : 36;
  const start = Un.typ === 'leisten' ? -Ls * 0.55 : -Ls * 0.9;
  for (let i = 0; i <= anz; i++) {
    const t = (i + 0.5) / (anz + 1);
    const th = Math.PI - t * Math.PI;
    const [x1, y1] = randPkt(th);
    const x0 = lerp(-bt * 0.9, bt * 0.9, t);
    const mx = lerp(x0, x1, 0.55), my = lerp(start, y1, 0.5) + 2;
    const col = Un.typ === 'glatt' ? dunkel(uf, 0.2) : dunkel(uf, 0.25);
    const sw = Un.typ === 'leisten' ? 1.1 : Un.typ === 'glatt' ? 0.5 : 0.4;
    lin += `<path d="M${P(x0, start)} Q${P(mx, my)} ${P(x1, y1)}" fill="none" stroke="${col}" stroke-width="${n(sw * s)}" opacity="${Un.typ === 'glatt' ? 0.4 : 0.85}"/>`;
    if (Un.typ === 'leisten' || Un.gegabelt) {
      const [x2, y2] = randPkt(th + Math.PI / (anz + 1) / 2);
      lin += `<path d="M${P(mx, my)} Q${P(lerp(mx, x2, 0.5), lerp(my, y2, 0.5) + 1)} ${P(x2, y2)}" fill="none" stroke="${col}" stroke-width="${n(sw * 0.8 * s)}" opacity=".8"/>`;
    }
  }
  lin += `<rect x="${n(-W)}" y="${n(-Ls - 2)}" width="${n(2 * W)}" height="${n(Ls + 4)}" fill="${c.linGrad([[0, '#000', 0], [1, '#000', 0.25]])}"/>`;
  s1 += `<g ${c.clip(koerperD)}>${lin}</g>`;
  // Leuchten
  let glow = '';
  if (v.leuchten) {
    const fid = c.neu('f');
    c.defs.push(`<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n(3 * s)}"/></filter>`);
    glow = `<g class="leuchten"><path d="${koerperD}" fill="${v.leuchten}" filter="url(#${fid})" opacity=".55"/><g ${c.clip(koerperD)} opacity=".5">${lin.replace(/stroke="#[0-9a-f]{6}"/g, `stroke="${v.leuchten}"`)}</g></g>`;
  }
  // Öffnung
  let oben = '';
  for (let i = 0; i <= 40; i++) oben += `${i ? 'L' : 'M'}${P(...randPkt((i / 40) * Math.PI * 2))}`;
  oben += 'Z';
  const [f0, f1] = H0.farbe;
  const innen = v.tief ? c.radGrad([[0, '#060505'], [0.6, dunkel(f0, 0.3)], [1, f1]], 0, yR + ry * 0.2, W) : c.radGrad([[0, dunkel(f0, 0.25)], [0.5, f0], [1, f1]], 0, yR, W);
  let s2 = `<path d="${oben}" fill="${innen}" stroke="${dunkel(f1, 0.35)}" stroke-width="${n(0.8 * s)}"/>`;
  if (H0.glanz) s2 += `<ellipse cx="${n(-W * 0.35)}" cy="${n(yR - ry * 0.3)}" rx="${n(W * 0.25)}" ry="${n(ry * 0.2)}" fill="#fff" opacity=".35"/>`;
  if (H0.bereift) {
    // weisslicher Reif wie Puderzucker
    let reif = `<path d="${oben}" fill="#ffffff" opacity=".35"/>`;
    for (let i = 0; i < (c.detail ? 70 : 30); i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); reif += `<circle cx="${n(Math.cos(a) * W * d * 0.95)}" cy="${n(yR + Math.sin(a) * ry * d * 0.9)}" r="${n(0.4 + r() * 0.7)}" fill="#fff" opacity="${n(0.5 + r() * 0.5)}"/>`; }
    s2 += `<g ${c.clip(oben)}>${reif}</g>`;
  }
  // Randdicke vorne
  let randV = ''; for (let i = 0; i <= 24; i++) randV += `${i ? 'L' : 'M'}${P(...randPkt(Math.PI - (i / 24) * Math.PI))}`;
  s2 += `<path d="${randV}" fill="none" stroke="${hell(f1, 0.15)}" stroke-width="${n(1.2 * s)}" opacity=".7"/>`;
  return { svg: glow + s1 + s2, fb, W };
}

// ---------- Substrate ----------
function stumpf(c, x, w, h, birke = false) {
  const r = c.r;
  const top = -h;
  const d = `M${P(x - w * 1.25, 1)} C${P(x - w * 1.05, -h * 0.1)} ${P(x - w, -h * 0.3)} ${P(x - w, -h * 0.5)} L${P(x - w * 0.98, top)} L${P(x + w * 0.98, top + 2)} L${P(x + w, -h * 0.5)} C${P(x + w, -h * 0.3)} ${P(x + w * 1.05, -h * 0.1)} ${P(x + w * 1.3, 1)}Z`;
  const rindeF = birke ? [[0, '#8a8880'], [0.35, '#f2f0e8'], [0.6, '#dcdad0'], [1, '#6a6860']] : [[0, '#241a12'], [0.35, '#5a4634'], [0.6, '#46362a'], [1, '#1c140e']];
  let s = `<path d="${d}" fill="${c.linGrad(rindeF, 0, 0, 1, 0)}"/>`;
  let rinde = '';
  if (birke) {
    for (let i = 0; i < 16; i++) { const yy = top + 4 + r() * (h - 6); const xx = x - w + r() * w * 1.6; rinde += `<path d="M${P(xx, yy)} l${P(4 + r() * 8, (r() - 0.5) * 1.5)}" stroke="#1a1a18" stroke-width="${n(1 + r() * 2.2)}" stroke-linecap="round"/>`; }
    rinde += `<path d="M${P(x - w * 1.2, 0)} Q${P(x, -h * 0.25)} ${P(x + w * 1.25, 0)}" stroke="#2a2824" stroke-width="5" fill="none" opacity=".6"/>`;
  } else for (let i = 0; i < 14; i++) { const xx = x - w + (2 * w * (i + r() * 0.5)) / 14; rinde += `<path d="M${P(xx, top + 3)} q${P((r() - 0.5) * 3, h * 0.4)} ${P((r() - 0.5) * 4, h)}" stroke="#1a120c" stroke-width="${n(0.8 + r())}" fill="none" opacity=".7"/>`; }
  for (let i = 0; i < 4; i++) { const yy = -r() * h * 0.6; rinde += `<ellipse cx="${n(x + (r() - 0.5) * w * 1.6)}" cy="${n(yy)}" rx="${n(4 + r() * 6)}" ry="${n(2 + r() * 2)}" fill="#4f6b2e" opacity=".8"/>`; }
  s += `<g ${c.clip(d)}>${rinde}</g>`;
  s += `<ellipse cx="${n(x)}" cy="${n(top + 1)}" rx="${n(w * 0.98)}" ry="${n(w * 0.28)}" fill="${c.radGrad([[0, '#b8925e'], [0.7, '#8a6a42'], [1, '#5a4228']], x, top + 1, w)}"/>`;
  for (let i = 1; i < 5; i++) s += `<ellipse cx="${n(x)}" cy="${n(top + 1)}" rx="${n(w * 0.98 * i / 5)}" ry="${n(w * 0.28 * i / 5)}" fill="none" stroke="#6a4e30" stroke-width=".5" opacity=".7"/>`;
  s += `<path d="M${P(x - w * 0.6, top + 1)} Q${P(x, top - 2)} ${P(x + w * 0.7, top + 2)}" stroke="#3a2a1a" stroke-width=".8" fill="none" opacity=".5"/>`;
  s += `<path d="M${P(x - w * 0.98, top)} Q${P(x - w * 0.5, top - 2 - r() * 3)} ${P(x - w * 0.2, top - 1)}" fill="#4f6b2e" opacity=".9"/>`;
  c.box(x - w * 1.3, x + w * 1.3, top - w * 0.3 - 4);
  return s;
}
function stamm(c, x, w, h) {
  const r = c.r;
  let top = '';
  for (let i = 0; i <= 8; i++) top += ` L${P(x - w + (2 * w * i) / 8, -h - (i % 2 ? 6 + r() * 6 : r() * 3))}`;
  const d = `M${P(x - w * 1.25, 1)} C${P(x - w * 1.05, -h * 0.1)} ${P(x - w, -h * 0.3)} ${P(x - w, -h * 0.5)} L${P(x - w, -h)}${top.replace(/^ L/, ' L')} L${P(x + w, -h * 0.5)} C${P(x + w, -h * 0.3)} ${P(x + w * 1.05, -h * 0.1)} ${P(x + w * 1.3, 1)}Z`;
  const d2 = `M${P(x - w * 1.25, 1)} C${P(x - w * 1.05, -h * 0.1)} ${P(x - w, -h * 0.3)} ${P(x - w, -h * 0.5)} L${P(x - w, -h)}${top} L${P(x + w, -h * 0.5)} C${P(x + w, -h * 0.3)} ${P(x + w * 1.05, -h * 0.1)} ${P(x + w * 1.3, 1)}Z`;
  void d;
  let s = `<path d="${d2}" fill="${c.linGrad([[0, '#2a2018'], [0.35, '#6a5a48'], [0.6, '#544538'], [1, '#1e1610']], 0, 0, 1, 0)}"/>`;
  let rinde = '';
  for (let i = 0; i < 18; i++) { const xx = x - w + (2 * w * (i + r() * 0.5)) / 18; rinde += `<path d="M${P(xx, -h)} q${P((r() - 0.5) * 3, h * 0.5)} ${P((r() - 0.5) * 4, h)}" stroke="#1a120c" stroke-width="${n(0.8 + r() * 1.2)}" fill="none" opacity=".6"/>`; }
  for (let i = 0; i < 5; i++) rinde += `<ellipse cx="${n(x + (r() - 0.5) * w * 1.6)}" cy="${n(-r() * h * 0.9)}" rx="${n(5 + r() * 7)}" ry="${n(2 + r() * 3)}" fill="#4f6b2e" opacity=".75"/>`;
  s += `<g ${c.clip(d2)}>${rinde}</g>`;
  c.box(x - w * 1.3, x + w * 1.3, -h - 14);
  return s;
}
function ast(c) {
  const r = c.r;
  const d = `M-58,-4 C-30,-14 10,-18 58,-30 L62,-20 C14,-6 -26,0 -56,6Z`;
  let s = `<path d="${d}" fill="${c.linGrad([[0, '#6a5a4a'], [0.5, '#4a3c30'], [1, '#2a2018']], 0, 0, 0, 1)}"/>`;
  let li = '';
  for (let i = 0; i < 10; i++) { const x = -54 + i * 12 + r() * 4; li += `<path d="M${P(x, -8 - i * 2)} q4,1 8,-1" stroke="#2a1e14" stroke-width=".8" fill="none"/>`; }
  s += `<g ${c.clip(d)}>${li}</g><ellipse cx="60" cy="-25" rx="3" ry="5.5" fill="#b89a74" transform="rotate(-18 60 -25)"/>`;
  c.box(-62, 66, -40);
  return s;
}

// ---------- Seitling ----------
function seitling(c, g) {
  const v = c.v, r = c.r;
  let s = stumpf(c, -16, 20, 70);
  const lagen = [[-22, 0.95], [-40, 1.0], [-56, 0.8], [-30, 0.7, true]].slice(0, v.gruppe || 4);
  const uf = v.unten.farbe, [f0, f1] = v.hut.farbe;
  for (const [ay, sk, links] of lagen) {
    const Ws = v.hut.b * sk * 1.35 * (0.4 + 0.6 * g);
    const ax = links ? -34 : 2;
    let t = `<path d="M0,0 C${P(Ws * 0.3, Ws * 0.03)} ${P(Ws * 0.62, Ws * 0.06)} ${P(Ws * 0.88, Ws * 0.08)} C${P(Ws * 0.8, Ws * 0.24)} ${P(Ws * 0.4, Ws * 0.3)} 0,${n(Ws * 0.12)}Z" fill="${uf}"/>`;
    let li = '';
    for (let i = 0; i <= 26; i++) { const tt = i / 26; const ex = lerp(Ws * 0.88, 0, tt) , ey = lerp(Ws * 0.08, Ws * 0.12, tt) + Math.sin(tt * Math.PI) * Ws * 0.18; li += `<path d="M0,${n(Ws * 0.02)} L${P(ex, ey)}" stroke="${dunkel(uf, 0.22)}" stroke-width=".4"/>`; }
    t += li;
    const capD = `M0,0 C${P(Ws * 0.2, -Ws * 0.3)} ${P(Ws * 0.8, -Ws * 0.42)} ${P(Ws, -Ws * 0.12)} Q${P(Ws * 1.03, Ws * 0.03)} ${P(Ws * 0.88, Ws * 0.08)} C${P(Ws * 0.6, Ws * 0.03)} ${P(Ws * 0.25, Ws * 0.03)} 0,0Z`;
    t += `<path d="${capD}" fill="${c.radGrad([[0, dunkel(f0, 0.2)], [0.6, f0], [1, f1]], 0, 0, Ws)}"/><path d="${capD}" fill="${c.radGrad([[0, '#fff', 0.25], [1, '#fff', 0]], Ws * 0.45, -Ws * 0.25, Ws * 0.5)}"/><path d="M${P(Ws * 0.88, Ws * 0.08)} Q${P(Ws * 1.03, Ws * 0.02)} ${P(Ws, -Ws * 0.12)}" stroke="${hell(f1, 0.3)}" stroke-width="1" fill="none"/>`;
    s += `<g transform="translate(${n(ax)},${n(ay)})${links ? ' scale(-1,1)' : ''} rotate(${n((r() - 0.5) * 10)})">${t}</g>`;
    c.box(links ? ax - Ws : ax, links ? ax : ax + Ws + 2, ay - Ws * 0.45);
  }
  return s;
}

// ---------- Porlinge ----------
// Ein fächerförmiger Hut (Konsole), am Punkt (0,0) angewachsen, ragt nach rechts
function faecherHut(c, W, f0, f1, uf, opts = {}) {
  const r = c.r;
  const wel = (t) => Math.sin(t * 14 + W) * 1.4;
  let rand = '';
  for (let i = 0; i <= 20; i++) { const t = i / 20; const th = -0.15 + t * 1.25; rand += ` L${P(Math.cos(th - 0.6) * W + wel(t), Math.sin(th - 0.6) * W * 0.38 + wel(t) * 0.4)}`; }
  const capD = `M0,-3 C${P(W * 0.3, -W * 0.25)} ${P(W * 0.7, -W * 0.36)} ${P(Math.cos(-0.75) * W, Math.sin(-0.75) * W * 0.38)}${rand} C${P(W * 0.5, W * 0.2)} ${P(W * 0.2, W * 0.12)} 0,4Z`;
  let t = `<path d="M0,4 C${P(W * 0.2, W * 0.12)} ${P(W * 0.5, W * 0.2)} ${P(Math.cos(0.5) * W, Math.sin(0.5) * W * 0.38 + 4)} L${P(Math.cos(0.5) * W - 2, Math.sin(0.5) * W * 0.38 + 8)} C${P(W * 0.5, W * 0.3)} ${P(W * 0.2, W * 0.2)} 0,8Z" fill="${uf}"/>`;
  t += `<path d="${capD}" fill="${c.radGrad([[0, f0], [0.65, f0], [0.9, f1], [1, hell(f1, 0.2)]], 0, 0, W)}"/>`;
  let z = '';
  for (const k of [0.45, 0.65, 0.82]) z += `<path d="M${P(0, -3)} C${P(W * 0.3 * k, -W * 0.3 * k)} ${P(W * 0.8 * k, -W * 0.3 * k)} ${P(W * k, W * 0.1 * k)}" fill="none" stroke="${dunkel(f0, 0.15)}" stroke-width="1.2" opacity=".45"/>`;
  if (opts.schuppen) for (let i = 0; i < 26; i++) { const a = -0.6 + r() * 1.1, d = 0.25 + r() * 0.6; const x = Math.cos(a) * W * d, y = Math.sin(a) * W * 0.38 * d - 1; z += `<path d="M${P(x - 2, y)} Q${P(x, y + 2)} ${P(x + 2, y)} Q${P(x, y + 0.6)} ${P(x - 2, y)}Z" fill="#6a4a2a" opacity=".8"/>`; }
  if (opts.zottig) for (let i = 0; i < 70; i++) { const a = -0.7 + r() * 1.25, d = 0.1 + r() * 0.85; const x = Math.cos(a) * W * d, y = Math.sin(a) * W * 0.38 * d - 1; z += `<path d="M${P(x, y)} l${P(1 + r() * 2, -1 - r() * 2)}" stroke="${dunkel(f0, 0.25)}" stroke-width=".6"/>`; }
  z += `<ellipse cx="${n(W * 0.35)}" cy="${n(-W * 0.12)}" rx="${n(W * 0.3)}" ry="${n(W * 0.08)}" fill="#fff" opacity="${opts.glanz ? 0.5 : 0.2}"/>`;
  if (opts.glanz) z += `<ellipse cx="${n(W * 0.55)}" cy="${n(-W * 0.06)}" rx="${n(W * 0.08)}" ry="${n(W * 0.03)}" fill="#fff" opacity=".8"/>`;
  t += `<g ${c.clip(capD)}>${z}</g>`;
  return t;
}

function porling(c, g) {
  const v = c.v, r = c.r;
  const [f0, f1] = v.farbe, uf = v.unten.farbe;
  const gs = 0.4 + 0.6 * g;
  const opts = { schuppen: v.schuppen, zottig: v.zottig, glanz: v.glanz };
  if (v.form === 'rosette') {
    // Rosette am Boden: Stufen aus Fächern nach links und rechts, unten die grössten
    let s = '';
    const stufen = [[-38, 0.55], [-28, 0.72], [-17, 0.88], [-6, 1.0]];
    for (const [ay, sk] of stufen) {
      const W = 40 * sk * gs;
      for (const links of [true, false]) {
        s += `<g transform="translate(${links ? -3 : 3},${n(ay * gs)})${links ? ' scale(-1,1)' : ''} rotate(${n((r() - 0.5) * 12)})">${faecherHut(c, W, f0, f1, uf, opts)}</g>`;
      }
      c.box(-W - 4, W + 4, ay * gs - W * 0.45);
    }
    return s;
  }
  if (v.form === 'niere') {
    let s = stumpf(c, -12, 24, 96, true);
    for (const [ay, sk] of [[-58, 1], [-28, 0.6]]) {
      const W = 40 * sk * gs, H = 16 * sk * gs, ax = 6;
      const d = `M0,${n(-H)} C${P(W * 0.5, -H * 1.15)} ${P(W * 1.05, -H * 0.7)} ${P(W, -H * 0.05)} C${P(W * 0.97, H * 0.35)} ${P(W * 0.45, H * 0.5)} 0,${n(H * 0.25)}Z`;
      let t = `<path d="${d}" fill="${c.linGrad([[0, f0], [0.7, mix(f0, f1, 0.6)], [1, f1]], 0, 0, 1, 1)}"/>`;
      t += `<path d="M${P(W * 0.1, H * 0.25)} C${P(W * 0.5, H * 0.5)} ${P(W * 0.95, H * 0.35)} ${P(W, -H * 0.05)}" stroke="${uf}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
      t += `<ellipse cx="${n(W * 0.4)}" cy="${n(-H * 0.6)}" rx="${n(W * 0.3)}" ry="${n(H * 0.2)}" fill="#fff" opacity=".22"/>`;
      s += `<g transform="translate(${ax},${ay})">${t}</g>`;
      c.box(ax, ax + W + 3, ay - H * 1.2);
    }
    return s;
  }
  if (v.form === 'tramete') {
    let s = stumpf(c, -16, 20, 62);
    const zonen = v.zonen || [f0, f1];
    for (let i = 0; i < 9; i++) {
      const ay = -56 + i * 6 + (r() - 0.5) * 2, W = (14 + r() * 10) * gs, links = i % 4 === 3, ax = links ? -36 : 2;
      const H = W * 0.32;
      const d = `M0,-1 C${P(W * 0.3, -H)} ${P(W * 0.9, -H * 0.9)} ${P(W, 0)} C${P(W * 0.8, H * 0.35)} ${P(W * 0.3, H * 0.35)} 0,2Z`;
      let t = `<path d="${d}" fill="${zonen[0]}"/>`;
      let zz = '';
      zonen.forEach((col, k) => { const q = 0.35 + (k / zonen.length) * 0.7; zz += `<path d="M0,-1 C${P(W * 0.3 * q, -H * q)} ${P(W * 0.9 * q, -H * 0.9 * q)} ${P(W * q, 0)}" stroke="${col}" stroke-width="${n(2.2 * gs)}" fill="none"/>`; });
      zz += `<path d="M${P(W * 0.2, -H * 0.7)} C${P(W * 0.6, -H * 1.0)} ${P(W, -H * 0.5)} ${P(W, 0)}" stroke="${zonen[zonen.length - 1]}" stroke-width="1.6" fill="none"/>`;
      t += `<g ${c.clip(d)}>${zz}</g>`;
      s += `<g transform="translate(${ax},${n(ay)})${links ? ' scale(-1,1)' : ''}">${t}</g>`;
      c.box(links ? ax - W : ax, links ? ax : ax + W + 2, ay - H - 2);
    }
    return s;
  }
  let s = stumpf(c, -14, 22, v.form === 'huf' ? 80 : 74);
  if (v.form === 'huf') {
    const lagen = [[-50, 1], [-24, 0.75]];
    for (const [ay, sk] of lagen) {
      const Wh = 34 * sk * gs, Hh = 26 * sk * gs, ax = 4;
      const d = `M0,${n(-Hh)} C${P(Wh * 0.6, -Hh)} ${P(Wh, -Hh * 0.5)} ${P(Wh, -Hh * 0.08)} L${P(Wh * 0.96, 2)} C${P(Wh * 0.5, Wh * 0.1)} ${P(Wh * 0.2, Wh * 0.08)} 0,3Z`;
      let t = `<path d="${d}" fill="${c.linGrad([[0, f1], [0.6, f0], [1, dunkel(f0, 0.3)]], 0, 0, 0, 1)}"/>`;
      let z = '';
      for (let i = 1; i <= 6; i++) { const k = 1 - i * 0.13; z += `<path d="M0,${n(-Hh * k)} C${P(Wh * 0.6 * k, -Hh * k)} ${P(Wh * k, -Hh * 0.5 * k)} ${P(Wh * k, 0)}" fill="none" stroke="${dunkel(f0, 0.35)}" stroke-width=".9" opacity=".7"/>`; }
      if (v.randband) z += `<path d="M0,${n(-Hh * 0.93)} C${P(Wh * 0.56, -Hh * 0.93)} ${P(Wh * 0.93, -Hh * 0.46)} ${P(Wh * 0.93, 0)}" fill="none" stroke="${v.randband}" stroke-width="${n(4 * sk)}"/>`;
      z += `<path d="M${P(Wh * 0.98, -Hh * 0.15)} L${P(Wh * 0.96, 2)}" stroke="${v.randband ? '#f2ead6' : '#c9a26a'}" stroke-width="3"/>`;
      t += `<g ${c.clip(d)}>${z}</g><path d="M${P(Wh * 0.96, 2)} C${P(Wh * 0.5, Wh * 0.1)} ${P(Wh * 0.2, Wh * 0.08)} 0,3" stroke="${uf}" stroke-width="2.2" fill="none"/>`;
      s += `<g transform="translate(${ax},${ay})">${t}</g>`;
      c.box(ax, ax + Wh + 2, ay - Hh - 2);
    }
    return s;
  }
  const alle = { 1: [[-36, 1.15, false]], 2: [[-50, 0.9, false], [-28, 1.1, false]] };
  const lagen = alle[v.lagen] || [[-56, 0.75, false], [-40, 0.95, false], [-22, 1.05, false], [-46, 0.7, true]];
  for (const [ay, sk, links] of lagen) {
    const W = 42 * sk * gs, ax = links ? -34 : 4;
    s += `<g transform="translate(${ax},${ay})${links ? ' scale(-1,1)' : ''}">${faecherHut(c, W, f0, f1, uf, opts)}</g>`;
    c.box(links ? ax - W : ax, links ? ax : ax + W + 2, ay - W * 0.4);
  }
  return s;
}
// ---------- Krause Glucke ----------
function glucke(c, g) {
  const v = c.v, r = c.r;
  const s = 0.4 + 0.6 * g;
  const RX = 40 * s, RY = 28 * s, cy = -RY * 0.95;
  const lappen = [];
  const anz = c.detail ? 95 : 55;
  for (let i = 0; i < anz; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = Math.cos(a) * RX * d, y = cy + Math.sin(a) * RY * d * 0.9;
    lappen.push({ x, y: y - (1 - d) * 5 * s, w: (7 + r() * 7) * s, h: (6 + r() * 7) * s, t: r() });
  }
  lappen.sort((a, b) => a.y - b.y);
  let o = `<ellipse cx="0" cy="${n(cy)}" rx="${n(RX * 0.9)}" ry="${n(RY * 0.85)}" fill="${dunkel(v.farbe[1], 0.12)}"/>`;
  for (const L of lappen) {
    const f = mix(v.farbe[0], v.farbe[1], L.t * 0.8);
    const { x, y, w, h } = L;
    o += `<path d="M${P(x - w, y)} Q${P(x - w * 0.6, y - h * 1.3)} ${P(x - w * 0.1, y - h * 0.6)} Q${P(x + w * 0.4, y - h * 1.4)} ${P(x + w, y - h * 0.2)} Q${P(x + w * 0.3, y - h * 0.15)} ${P(x - w, y)}Z" fill="${f}" stroke="${dunkel(f, 0.3)}" stroke-width=".45"/>`;
    o += `<path d="M${P(x - w * 0.7, y - h * 0.4)} Q${P(x, y - h * 0.9)} ${P(x + w * 0.7, y - h * 0.5)}" fill="none" stroke="${hell(f, 0.35)}" stroke-width=".5" opacity=".8"/>`;
  }
  c.box(-RX - 6, RX + 6, cy - RY - 8);
  return { svg: o, fb: RX * 0.35, W: RX };
}

// ---------- Morchel ----------
function morchel(c, g) {
  const v = c.v, r = c.r, s = 0.35 + 0.65 * g;
  const klein = v.klein;
  const Ls = (klein ? 50 : 30) * s, hw = (klein ? 12 : 17) * s, hh = (klein ? 24 : 42) * s;
  const y0 = -Ls + (klein ? 8 * s : 0);
  const sw = (klein ? 6 : 7.5) * s;
  const stielD = `M${P(-sw * 1.25, 0)} C${P(-sw * 1.4, -Ls * 0.3)} ${P(-sw, -Ls * 0.7)} ${P(-sw * 0.95, -Ls)} L${P(sw * 0.95, -Ls)} C${P(sw, -Ls * 0.7)} ${P(sw * 1.4, -Ls * 0.3)} ${P(sw * 1.25, 0)} Q0,${n(sw * 0.4)} ${P(-sw * 1.25, 0)}Z`;
  let o = `<path d="${stielD}" fill="${c.linGrad([[0, dunkel(v.stiel, 0.3)], [0.35, hell(v.stiel, 0.2)], [1, dunkel(v.stiel, 0.35)]], 0, 0, 1, 0)}"/>`;
  for (let i = 0; i < 40; i++) o += `<circle cx="${n((r() - 0.5) * sw * 2)}" cy="${n(-r() * Ls)}" r=".5" fill="${dunkel(v.stiel, 0.2)}"/>`;
  const spitz = v.rippen ? 0.18 : 0.4;
  const kopfD = `M${P(-hw, y0)} C${P(-hw * 1.1, y0 - hh * 0.6)} ${P(-hw * spitz, y0 - hh)} ${P(0, y0 - hh)} C${P(hw * spitz, y0 - hh)} ${P(hw * 1.1, y0 - hh * 0.6)} ${P(hw, y0)} Q0,${n(y0 + hh * 0.1)} ${P(-hw, y0)}Z`;
  let k = `<path d="${kopfD}" fill="${c.linGrad([[0, hell(v.farbe[0], 0.15)], [1, dunkel(v.farbe[0], 0.15)]])}"/>`;
  let gruben = '';
  const reihen = v.rippen ? 6 : 9;
  for (let j = 0; j < reihen; j++) {
    const yy = y0 - hh * (0.06 + j * (0.92 / reihen));
    const tt = (yy - (y0 - hh / 2)) / (hh / 2);
    const w = hw * Math.sqrt(Math.max(0.05, 1 - tt * tt)) * 1.05;
    const anzR = Math.max(2, Math.round(w / ((v.rippen ? 3.4 : 2.6) * s)));
    for (let i = 0; i < anzR; i++) {
      const phi = -1.4 + ((i + 0.5 + (v.rippen ? 0 : (j % 2) * 0.5)) / anzR) * 2.8;
      const x = w * Math.sin(phi);
      const pw = (v.rippen ? 1.6 : 2.2 + r() * 1.4) * s * Math.max(0.3, Math.cos(phi)), ph = hh * (v.rippen ? 0.07 : 0.042) * (0.8 + r() * 0.5);
      gruben += `<path d="M${P(x - pw, yy)} Q${P(x - pw, yy - ph * 1.2)} ${P(x, yy - ph * 1.3)} Q${P(x + pw, yy - ph * 1.1)} ${P(x + pw, yy)} Q${P(x + pw * 0.8, yy + ph)} ${P(x, yy + ph)} Q${P(x - pw * 0.9, yy + ph * 0.9)} ${P(x - pw, yy)}Z" fill="${v.farbe[1]}"/><path d="M${P(x - pw * 0.6, yy - ph * 0.6)} Q${P(x, yy - ph)} ${P(x + pw * 0.5, yy - ph * 0.7)}" stroke="#000" stroke-opacity=".35" stroke-width=".5" fill="none"/>`;
    }
  }
  gruben += `<path d="${kopfD}" fill="${c.radGrad([[0, '#fff', 0.2], [0.5, '#fff', 0], [1, '#000', 0.35]], -hw * 0.3, y0 - hh * 0.7, hw * 1.6)}"/>`;
  k += `<g ${c.clip(kopfD)}>${gruben}</g>`;
  c.box(-hw - 6, hw + 6, y0 - hh - 6);
  return { svg: o + k, fb: sw * 1.3, W: hw };
}

// ---------- Lorchel (Hirn- oder Sattelform) ----------
function lorchel(c, g) {
  const v = c.v, r = c.r, s = 0.35 + 0.65 * g;
  const sattel = v.form === 'sattel';
  const Ls = (sattel ? 34 : 22) * s, R = (sattel ? 19 : 22) * s, cy = -Ls - R * (sattel ? 0.45 : 0.65);
  const sw = (sattel ? 6.5 : 8) * s;
  const stielD = `M${P(-sw * 1.2, 0)} C${P(-sw * 1.3, -Ls * 0.4)} ${P(-sw, -Ls * 0.8)} ${P(-sw * 1.1, -Ls - 4)} L${P(sw * 1.1, -Ls - 4)} C${P(sw, -Ls * 0.8)} ${P(sw * 1.3, -Ls * 0.4)} ${P(sw * 1.2, 0)} Q0,${n(sw * 0.4)} ${P(-sw * 1.2, 0)}Z`;
  let o = `<path d="${stielD}" fill="${c.linGrad([[0, dunkel(v.stiel, 0.3)], [0.4, hell(v.stiel, 0.15)], [1, dunkel(v.stiel, 0.35)]], 0, 0, 1, 0)}"/>`;
  if (sattel) {
    let rip = '';
    for (let i = 0; i < 6; i++) { const x = -sw + (i + 0.5) * (2 * sw / 6); rip += `<path d="M${P(x * 1.1, -1)} Q${P(x * 0.9 + (r() - 0.5) * 2, -Ls * 0.5)} ${P(x, -Ls - 3)}" stroke="${dunkel(v.stiel, 0.35)}" stroke-width="${n(1.6 * s)}" fill="none"/><path d="M${P(x * 1.1 + 1, -1)} Q${P(x * 0.9 + 1, -Ls * 0.5)} ${P(x + 1, -Ls - 3)}" stroke="${hell(v.stiel, 0.4)}" stroke-width="${n(0.6 * s)}" fill="none"/>`; }
    for (let i = 0; i < 5; i++) rip += `<ellipse cx="${n((r() - 0.5) * sw * 1.5)}" cy="${n(-r() * Ls * 0.8)}" rx="${n(1 * s)}" ry="${n(2.2 * s)}" fill="${dunkel(v.stiel, 0.45)}"/>`;
    o += `<g ${c.clip(stielD)}>${rip}</g>`;
  } else o += `<path d="M${P(-sw * 0.4, -2)} Q${P(-sw * 0.6, -Ls * 0.5)} ${P(-sw * 0.3, -Ls)}M${P(sw * 0.3, -2)} Q${P(sw * 0.5, -Ls * 0.5)} ${P(sw * 0.4, -Ls)}" stroke="${dunkel(v.stiel, 0.25)}" stroke-width=".8" fill="none"/>`;
  let kd = '';
  if (sattel) {
    const y = (f) => n(cy + R * f), x = (f) => n(R * f);
    kd = `M${x(-1.2)},${y(0.6)} C${x(-1.25)},${y(-0.2)} ${x(-0.95)},${y(-0.95)} ${x(-0.38)},${y(-0.78)} C${x(-0.12)},${y(-1.1)} ${x(0.35)},${y(-1.1)} ${x(0.55)},${y(-0.72)} C${x(1.0)},${y(-0.85)} ${x(1.3)},${y(-0.1)} ${x(1.18)},${y(0.55)} Q${x(0.85)},${y(0.18)} ${x(0.52)},${y(0.58)} Q${x(0.2)},${y(0.12)} ${x(0)},${y(0.38)} Q${x(-0.3)},${y(0.1)} ${x(-0.62)},${y(0.52)} Q${x(-0.95)},${y(0.22)} ${x(-1.2)},${y(0.6)}Z`;
  } else {
    const a1 = r() * 6, a2 = r() * 6;
    for (let i = 0; i <= 48; i++) { const th = (i / 48) * Math.PI * 2; const rr = R * (1 + 0.13 * Math.sin(3 * th + a1) + 0.09 * Math.sin(5 * th + a2) + 0.05 * Math.sin(9 * th)); kd += `${i ? 'L' : 'M'}${P(Math.cos(th) * rr * 1.1, cy + Math.sin(th) * rr * 0.8)}`; }
    kd += 'Z';
  }
  let k = `<path d="${kd}" fill="${c.radGrad([[0, hell(v.farbe[0], 0.15)], [0.7, v.farbe[0]], [1, v.farbe[1]]], -R * 0.3, cy - R * 0.3, R * 1.4)}"/>`;
  let w = '';
  const anzW = sattel ? 4 : 11;
  for (let j = 0; j < anzW; j++) {
    let x = (r() - 0.5) * R * 1.8, y = cy + (r() - 0.5) * R * (sattel ? 0.8 : 1.3), a = sattel ? -Math.PI / 2 + (r() - 0.5) : r() * 6;
    let d = `M${P(x, y)}`;
    for (let i = 0; i < (sattel ? 3 : 6); i++) { a += (r() - 0.5) * (sattel ? 0.8 : 2.2); const nx = x + Math.cos(a) * 6 * s, ny = y + Math.sin(a) * 5 * s; d += ` Q${P(x + Math.cos(a + 1) * 3 * s, y + Math.sin(a + 1) * 3 * s)} ${P(nx, ny)}`; x = nx; y = ny; }
    w += `<path d="${d}" fill="none" stroke="${v.farbe[1]}" stroke-width="${n((sattel ? 1.2 : 2.4) * s)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${hell(v.farbe[0], 0.25)}" stroke-width="${n(0.7 * s)}" stroke-linecap="round" transform="translate(-.7,-.7)" opacity=".7"/>`;
  }
  w += `<path d="${kd}" fill="${c.radGrad([[0, '#fff', 0.18], [0.5, '#fff', 0], [1, '#000', 0.4]], -R * 0.3, cy - R * 0.4, R * 1.5)}"/>`;
  k += `<g ${c.clip(kd)}>${w}</g>`;
  c.box(-R * 1.35 - 4, R * 1.35 + 4, cy - R * 1.1 - 6);
  return { svg: o + k, fb: sw * 1.2, W: R };
}
// ---------- Stinkmorchel ----------
function phallus(c, g) {
  const v = c.v, r = c.r;
  const ei = `<path d="M-13,1 C-17,-6 -15,-15 -10,-19 L-7,-14 L-4,-19 L0,-15 L4,-19 L7,-14 L10,-19 C15,-15 17,-6 13,1 Q0,4 -13,1Z" fill="${c.linGrad([[0, '#bcb4a6'], [0.4, '#f2ece0'], [1, '#a8a092']], 0, 0, 1, 0)}" stroke="#8a8274" stroke-width=".5"/>`;
  if (g < 0.35) {
    const R = 9 + g * 16;
    c.box(-R - 4, R + 4, -R * 1.9 - 4);
    return { svg: `<ellipse cx="0" cy="${n(-R * 0.9)}" rx="${n(R)}" ry="${n(R * 0.95)}" fill="${c.radGrad([[0, '#fbf8f0'], [0.7, '#e6dfd0'], [1, '#b8b0a0']], -R * 0.3, -R * 1.3, R * 1.4)}"/><path d="M${P(-R * 0.4, 0)} q-2,4 -4,6 M${P(R * 0.3, 0)} q1,4 3,6" stroke="#e8e0d0" stroke-width="1.2" fill="none"/>`, fb: R, W: R };
  }
  const s = (g - 0.35) / 0.65;
  const Ls = 30 + s * 70, yh = -Ls;
  const sw0 = 10, sw1 = 9;
  const stielD = `M${-sw0},-10 C${-sw0 - 1},${n(-Ls * 0.4)} ${-sw1},${n(-Ls * 0.8)} ${-sw1},${n(yh)} L${sw1},${n(yh)} C${sw1},${n(-Ls * 0.8)} ${sw0 + 1},${n(-Ls * 0.4)} ${sw0},-10Z`;
  let o = `<path d="${stielD}" fill="${c.linGrad([[0, '#bdb6a4'], [0.35, '#fbf8ee'], [0.65, v.stiel], [1, '#a8a090']], 0, 0, 1, 0)}"/>`;
  let poren = '';
  for (let i = 0; i < 120; i++) poren += `<ellipse cx="${n((r() - 0.5) * 20)}" cy="${n(-10 - r() * (Ls - 10))}" rx="${n(0.6 + r() * 0.7)}" ry="${n(0.9 + r())}" fill="#cfc6b0"/>`;
  o += `<g ${c.clip(stielD)}>${poren}</g>`;
  const kd = `M-14,${n(yh + 3)} C-15.5,${n(yh - 14)} -9,${n(yh - 34)} 0,${n(yh - 35)} C9,${n(yh - 34)} 15.5,${n(yh - 14)} 14,${n(yh + 3)} Q0,${n(yh + 7)} -14,${n(yh + 3)}Z`;
  let kopf = `<path d="${kd}" fill="${c.linGrad([[0, v.farbe[0]], [1, v.farbe[1]]])}"/>`;
  let wab = '';
  for (let i = 0; i < 40; i++) wab += `<circle cx="${n((r() - 0.5) * 26)}" cy="${n(yh - r() * 34)}" r="${n(1 + r() * 1.3)}" fill="none" stroke="#1a1a0a" stroke-width=".5" opacity=".6"/>`;
  wab += `<ellipse cx="-6" cy="${n(yh - 18)}" rx="3.5" ry="10" fill="#fff" opacity=".35" transform="rotate(12 -6 ${n(yh - 18)})"/>`;
  kopf += `<g ${c.clip(kd)}>${wab}</g><ellipse cx="0" cy="${n(yh - 34.5)}" rx="4" ry="1.6" fill="#f4f0e4" stroke="#8a8270" stroke-width=".4"/>`;
  // Fliege
  const fx = 17, fy = yh - 14;
  kopf += `<g class="fliege"><ellipse cx="${fx}" cy="${n(fy)}" rx="1.6" ry="1" fill="#111"/><ellipse cx="${fx - 0.5}" cy="${n(fy - 1.2)}" rx="1.3" ry=".6" fill="#cde" opacity=".6"/></g>`;
  c.box(-22, 22, yh - 40);
  return { svg: o + ei + kopf, fb: 13, W: 16 };
}

// ---------- Boviste ----------
function bovist(c, g, k = {}) {
  const v = c.v, r = c.r;
  const [f0, f1] = v.farbe;
  const s = (0.35 + 0.65 * g) * (k.s || 1);
  let o = '';
  if (v.form === 'stoessel') {
    const sw = 7 * s, Ls = 44 * s, R = 15 * s, cy = -Ls - R * 0.6;
    const d = `M${P(-sw, 0)} C${P(-sw * 1.1, -Ls * 0.5)} ${P(-sw * 0.8, -Ls * 0.85)} ${P(-R * 0.7, -Ls)} C${P(-R * 1.15, cy + R * 0.2)} ${P(-R * 0.8, cy - R)} 0,${n(cy - R * 1.02)} C${P(R * 0.8, cy - R)} ${P(R * 1.15, cy + R * 0.2)} ${P(R * 0.7, -Ls)} C${P(sw * 0.8, -Ls * 0.85)} ${P(sw * 1.1, -Ls * 0.5)} ${P(sw, 0)} Q0,${n(sw * 0.4)} ${P(-sw, 0)}Z`;
    o += `<path d="${d}" fill="${c.linGrad([[0, dunkel(f1, 0.2)], [0.35, hell(f0, 0.3)], [0.65, f0], [1, dunkel(f1, 0.3)]], 0, 0, 1, 0)}"/>`;
    let w = '';
    for (let i = 0; i < (c.detail ? 110 : 55); i++) { const y = -r() * (Ls + R * 1.6); const br = y < -Ls ? R * Math.sqrt(Math.max(0.05, 1 - ((y - cy) / R) ** 2)) : sw; const x = (r() * 2 - 1) * br; const rr = (0.6 + r() * 0.5) * s; w += `<path d="M${P(x - rr, y + rr * 0.4)} L${P(x, y - rr * 1.2)} L${P(x + rr, y + rr * 0.4)}Z" fill="${hell(f0, 0.45)}" stroke="${dunkel(f1, 0.15)}" stroke-width=".25"/>`; }
    o += `<g ${c.clip(d)}>${w}</g>`;
    c.box(-R - 4, R + 4, cy - R - 4);
    return { svg: o, fb: sw * 1.2, W: R };
  }
  if (v.form === 'birne') {
    const bw = 16 * s, bh = 34 * s;
    const d = `M${P(-bw * 0.32, 0)} C${P(-bw * 0.36, -bh * 0.3)} ${P(-bw * 1.05, -bh * 0.5)} ${P(-bw, -bh * 0.72)} C${P(-bw * 0.95, -bh * 1.03)} ${P(bw * 0.95, -bh * 1.03)} ${P(bw, -bh * 0.72)} C${P(bw * 1.05, -bh * 0.5)} ${P(bw * 0.36, -bh * 0.3)} ${P(bw * 0.32, 0)} Q0,${n(bh * 0.05)} ${P(-bw * 0.32, 0)}Z`;
    o += `<path d="${d}" fill="${c.radGrad([[0, hell(f0, 0.4)], [0.55, f0], [1, dunkel(f1, 0.2)]], -bw * 0.35, -bh * 0.8, bw * 1.8)}"/>`;
    let w = '';
    const anz = c.detail ? 90 : 45;
    for (let i = 0; i < anz; i++) {
      const a = r() * Math.PI * 2, d2 = Math.sqrt(r());
      const x = Math.cos(a) * bw * d2, y = -bh * 0.7 + Math.sin(a) * bh * 0.32 * d2;
      const rr = (0.7 + r() * 0.6) * s * (1.1 - d2 * 0.5);
      w += `<path d="M${P(x - rr, y + rr * 0.4)} L${P(x, y - rr * 1.3)} L${P(x + rr, y + rr * 0.4)}Z" fill="${hell(f0, 0.5)}" stroke="${dunkel(f1, 0.15)}" stroke-width=".3"/>`;
    }
    if (g > 0.85) w += `<ellipse cx="0" cy="${n(-bh * 0.98)}" rx="${n(bw * 0.15)}" ry="${n(bw * 0.06)}" fill="#3a2a1a"/>`;
    o += `<g ${c.clip(d)}>${w}</g>`;
    c.box(-bw - 4, bw + 4, -bh - 4);
    return { svg: o, fb: bw * 0.6, W: bw };
  }
  if (v.form === 'kugel') {
    const R = 34 * s;
    const cy = -R * 0.86;
    o += `<ellipse cx="0" cy="${n(cy)}" rx="${n(R)}" ry="${n(R * 0.88)}" fill="${c.radGrad([[0, '#ffffff'], [0.55, f0], [1, f1]], -R * 0.35, cy - R * 0.4, R * 1.5)}"/>`;
    let l = '';
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * R * 1.6, y = cy + (r() - 0.5) * R * 1.4; l += `<path d="M${P(x, y)} l${P((r() - 0.5) * 9, (r() - 0.5) * 5)} l${P((r() - 0.5) * 7, (r() - 0.5) * 5)}" stroke="#9a9484" stroke-width=".5" fill="none" opacity=".35"/>`; }
    o += `<g ${c.clip(`M${-R},${n(cy)} a${n(R)},${n(R * 0.88)} 0 1,0 ${n(2 * R)},0 a${n(R)},${n(R * 0.88)} 0 1,0 ${n(-2 * R)},0Z`)}>${l}</g>`;
    o += `<path d="M-3,0 q1,3 -2,6 M3,0 q2,3 4,5" stroke="#e8e2d2" stroke-width="1.2" fill="none"/>`;
    c.box(-R - 4, R + 4, cy - R - 4);
    return { svg: o, fb: R * 0.6, W: R };
  }
  // knolle (Kartoffelbovist)
  const R = 17 * s, cy = -R * 0.85;
  let d = '';
  for (let i = 0; i <= 36; i++) { const th = (i / 36) * Math.PI * 2; const rr = R * (1 + 0.06 * Math.sin(3 * th + 1) + 0.05 * Math.sin(5 * th)); d += `${i ? 'L' : 'M'}${P(Math.cos(th) * rr * 1.08, cy + Math.sin(th) * rr * 0.9)}`; }
  d += 'Z';
  o += `<path d="${d}" fill="${c.radGrad([[0, hell(f0, 0.3)], [0.6, f0], [1, dunkel(f1, 0.25)]], -R * 0.3, cy - R * 0.4, R * 1.6)}"/>`;
  let sch = '';
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, d2 = Math.sqrt(r());
    const x = Math.cos(a) * R * d2, y = cy + Math.sin(a) * R * 0.85 * d2;
    const gr = (1.2 + r() * 1.4) * s * (1.2 - d2 * 0.5);
    let p = '';
    for (let j = 0; j < 5; j++) { const b = (j / 5) * Math.PI * 2 + r(); p += `${j ? 'L' : 'M'}${P(x + Math.cos(b) * gr, y + Math.sin(b) * gr * 0.8)}`; }
    sch += `<path d="${p}Z" fill="${v.mf}" opacity="${n(0.6 + r() * 0.35)}"/>`;
  }
  o += `<g ${c.clip(d)}>${sch}</g><path d="M-4,0 q-1,3 -4,5 M2,0 q2,3 5,4" stroke="#c9a65a" stroke-width="1" fill="none"/>`;
  c.box(-R * 1.2 - 4, R * 1.2 + 4, cy - R - 4);
  return { svg: o, fb: R * 0.6, W: R };
}

// ---------- Stachelbart (kugelig oder ästig) ----------
function stachelbart(c, g) {
  const v = c.v, r = c.r;
  let o = stamm(c, -6, 26, 110);
  const s = 0.4 + 0.6 * g;
  const ax = 4, ay = -62;
  const [f0, f1] = v.farbe;
  if (v.verzweigt) {
    // Ästiger Stachelbart: weisse Äste in Etagen, an jedem Ast kurze hängende Stacheln
    let st = '';
    const aeste = [];
    for (let e = 0; e < 4; e++) for (const seite of [-1, 1]) aeste.push({ y: ay - 10 + e * 9 * s, len: (20 + r() * 10 - e * 2) * s, seite, kr: 4 + r() * 6 });
    for (const a of aeste) {
      const ex = ax + a.seite * a.len, ey = a.y - a.kr * s;
      st += `<path d="M${P(ax, a.y + 3)} Q${P(ax + a.seite * a.len * 0.5, a.y - a.kr * 1.4 * s)} ${P(ex, ey)}" stroke="${dunkel(f0, 0.12)}" stroke-width="${n(3.6 * s)}" fill="none" stroke-linecap="round"/><path d="M${P(ax, a.y + 3)} Q${P(ax + a.seite * a.len * 0.5, a.y - a.kr * 1.4 * s)} ${P(ex, ey)}" stroke="${f0}" stroke-width="${n(2.4 * s)}" fill="none" stroke-linecap="round"/>`;
      for (let t = 0.15; t <= 1; t += 0.09) {
        const x = lerp(ax, ex, t), y = lerp(a.y + 3, ey, t) - Math.sin(t * Math.PI) * a.kr * 0.7 * s;
        const L = (3 + r() * 4) * s;
        st += `<path d="M${P(x - 0.5, y)} L${P(x + 0.5, y)} L${P(x + (r() - 0.5) * 0.6, y + L)}Z" fill="${f0}" stroke="${f1}" stroke-width=".2"/>`;
      }
    }
    o += st;
    c.box(ax - 34 * s, ax + 34 * s, ay - 30 * s);
    return o;
  }
  const RW = 24 * s;
  o += `<ellipse cx="${ax}" cy="${n(ay)}" rx="${n(RW)}" ry="${n(RW * 0.55)}" fill="${c.radGrad([[0, '#fff'], [0.7, f0], [1, f1]], ax - RW * 0.3, ay - RW * 0.3, RW * 1.3)}"/>`;
  for (let reihe = 0; reihe < 4; reihe++) {
    const yb = ay - 2 + reihe * 3 * s;
    const breite = RW * (0.95 - reihe * 0.08);
    for (let x = -breite; x <= breite; x += 1.9 * s) {
      const L = (14 + r() * 12 + reihe * 4) * s * (1 - Math.pow(x / breite, 2) * 0.45);
      const col = reihe < 2 ? dunkel(f0, 0.08) : f0;
      o += `<path d="M${P(ax + x - 0.9 * s, yb)} Q${P(ax + x + 0.4, yb + L * 0.6)} ${P(ax + x + (r() - 0.5) * 1.5, yb + L)} Q${P(ax + x + 0.6, yb + L * 0.5)} ${P(ax + x + 0.9 * s, yb)}Z" fill="${col}" stroke="${f1}" stroke-width=".25"/>`;
    }
  }
  o += `<ellipse cx="${ax - RW * 0.3}" cy="${n(ay - RW * 0.25)}" rx="${n(RW * 0.4)}" ry="${n(RW * 0.15)}" fill="#fff" opacity=".5"/>`;
  c.box(ax - RW - 4, ax + RW + 4, ay - RW);
  return o;
}

// ---------- Keulen (Herkuleskeule, Holzkeule, Haubenpilz) ----------
function keule(c, g, k = {}) {
  const v = c.v, r = c.r, s = (0.35 + 0.65 * g) * (k.s || 1);
  const [f0, f1] = v.farbe;
  if (v.form === 'geweih') {
    let o = '';
    const zweig = (x, y, a, len, w, tiefe) => {
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      o += `<path d="M${P(x, y)} L${P(ex, ey)}" stroke="${f0}" stroke-width="${n(w)}" stroke-linecap="round"/>`;
      c.box(Math.min(x, ex) - 3, Math.max(x, ex) + 3, ey - 3);
      if (tiefe <= 0 || len < 4) { o += `<path d="M${P(ex - (ex - x) * 0.35, ey - (ey - y) * 0.35)} L${P(ex, ey)}" stroke="${f1}" stroke-width="${n(w * 0.95)}" stroke-linecap="round"/>`; return; }
      zweig(ex, ey, a - 0.45 - r() * 0.3, len * 0.7, w * 0.75, tiefe - 1);
      zweig(ex, ey, a + 0.45 + r() * 0.3, len * 0.7, w * 0.75, tiefe - 1);
    };
    for (let i = 0; i < 4; i++) zweig((i - 1.5) * 9 * s, 0, -Math.PI / 2 + (i - 1.5) * 0.25, (14 + r() * 6) * s, 3 * s, 2);
    return { svg: o, fb: 14 * s, W: 22 * s };
  }
  if (v.form === 'kopf') {
    const Ls = 26 * s, hr = 5 * s;
    let o = `<path d="M${P(-1.6 * s, 0)} Q${P(-1.2 * s, -Ls * 0.5)} ${P(-1.4 * s, -Ls)} L${P(1.4 * s, -Ls)} Q${P(1.2 * s, -Ls * 0.5)} ${P(1.6 * s, 0)}Z" fill="${f1}" opacity=".9"/>`;
    o += `<ellipse cx="0" cy="${n(-Ls - hr * 0.9)}" rx="${n(hr)}" ry="${n(hr * 1.4)}" fill="${c.radGrad([[0, hell(f0, 0.35)], [0.7, f0], [1, dunkel(f0, 0.2)]], -hr * 0.3, -Ls - hr * 1.5, hr * 2)}"/>`;
    c.box(-hr - 3, hr + 3, -Ls - hr * 3);
    return { svg: o, fb: 3 * s, W: hr };
  }
  // grosse Keule
  const H = 70 * s, W = 15 * s;
  const d = `M${P(-W * 0.3, 0)} C${P(-W * 0.35, -H * 0.4)} ${P(-W * 1.1, -H * 0.7)} ${P(-W, -H * 0.9)} C${P(-W * 0.9, -H * 1.04)} ${P(W * 0.9, -H * 1.04)} ${P(W, -H * 0.9)} C${P(W * 1.1, -H * 0.7)} ${P(W * 0.35, -H * 0.4)} ${P(W * 0.3, 0)} Q0,3 ${P(-W * 0.3, 0)}Z`;
  let o = `<path d="${d}" fill="${c.linGrad([[0, dunkel(f0, 0.3)], [0.35, hell(f0, 0.2)], [0.6, f0], [1, dunkel(f1, 0.3)]], 0, 0, 1, 0)}"/>`;
  let fa = '';
  for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * W * 1.6; fa += `<path d="M${P(x, -H * 0.95)} Q${P(x * 0.7, -H * 0.6)} ${P(x * 0.25, -H * 0.2)}" stroke="${dunkel(f0, 0.25)}" stroke-width=".7" fill="none" opacity=".6"/>`; }
  fa += `<ellipse cx="${n(-W * 0.4)}" cy="${n(-H * 0.85)}" rx="${n(W * 0.3)}" ry="${n(H * 0.1)}" fill="#fff" opacity=".2"/>`;
  o += `<g ${c.clip(d)}>${fa}</g>`;
  c.box(-W - 4, W + 4, -H - 4);
  return { svg: o, fb: W * 0.5, W };
}

// ---------- Koralle ----------
function koralle(c, g) {
  const v = c.v, r = c.r, s = 0.4 + 0.6 * g;
  const [f0, f1] = v.farbe;
  const aeste = [];
  const zweig = (x, y, a, len, w, tiefe) => {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    aeste.push({ x, y, ex, ey, w, t: tiefe });
    c.box(Math.min(x, ex) - w, Math.max(x, ex) + w, ey - w - 2);
    if (tiefe <= 0) return;
    const anz = 2 + (r() < 0.4 ? 1 : 0);
    for (let i = 0; i < anz; i++) zweig(ex, ey, a + (i - (anz - 1) / 2) * 0.55 + (r() - 0.5) * 0.2, len * (0.68 + r() * 0.12), w * 0.66, tiefe - 1);
  };
  zweig(0, 2, -Math.PI / 2, 14 * s, 11 * s, 4);
  aeste.sort((a, b) => b.t - a.t);
  let o = '';
  for (const a of aeste) o += `<path d="M${P(a.x, a.y)} L${P(a.ex, a.ey)}" stroke="${dunkel(f0, 0.3)}" stroke-width="${n(a.w + 1)}" stroke-linecap="round"/>`;
  for (const a of aeste) { const col = a.t >= 4 ? '#f4efe4' : mix(f0, f1, 1 - a.t / 4); o += `<path d="M${P(a.x, a.y)} L${P(a.ex, a.ey)}" stroke="${col}" stroke-width="${n(a.w)}" stroke-linecap="round"/>`; }
  for (const a of aeste) if (a.t === 0) o += `<circle cx="${n(a.ex)}" cy="${n(a.ey)}" r="${n(a.w * 0.55)}" fill="${hell(f1, 0.1)}"/>`;
  return { svg: o, fb: 10 * s, W: 34 * s };
}

// ---------- Erdstern ----------
function erdstern(c, g) {
  const v = c.v, r = c.r, s = 0.4 + 0.6 * g;
  const [f0, f1] = v.farbe;
  const R = 30 * s, ry = 0.35, strahlen = 7;
  const strahl = (a) => {
    const w = 0.42;
    const sp = [Math.cos(a) * R, Math.sin(a) * R * ry - 2];
    const l = [Math.cos(a - w) * R * 0.32, Math.sin(a - w) * R * 0.32 * ry - 3];
    const rr = [Math.cos(a + w) * R * 0.32, Math.sin(a + w) * R * 0.32 * ry - 3];
    const unten = Math.sin(a) > 0;
    return `<path d="M${P(...l)} Q${P(sp[0] * 0.6, sp[1] * 0.6 - 4 * s)} ${P(sp[0], sp[1] + 3 * s)} Q${P(sp[0] * 0.62, sp[1] * 0.62 - 1 * s)} ${P(...rr)}Z" fill="${unten ? hell(f0, 0.2) : f0}" stroke="${dunkel(f0, 0.3)}" stroke-width=".5"/>`;
  };
  const winkel = Array.from({ length: strahlen }, (_, i) => (i / strahlen) * Math.PI * 2 + 0.2);
  let o = winkel.filter((a) => Math.sin(a) <= 0).map(strahl).join('');
  const kr = 10 * s, ky = -kr * 1.1;
  o += `<ellipse cx="0" cy="${n(-3)}" rx="${n(kr * 1.55)}" ry="${n(kr * 0.55)}" fill="${hell(f0, 0.35)}" stroke="${dunkel(f0, 0.25)}" stroke-width=".6"/>`;
  o += `<ellipse cx="0" cy="${n(ky)}" rx="${n(kr)}" ry="${n(kr * 0.95)}" fill="${c.radGrad([[0, hell(f1, 0.35)], [0.7, f1], [1, dunkel(f1, 0.3)]], -kr * 0.3, ky - kr * 0.4, kr * 1.4)}"/>`;
  o += `<path d="M${P(-2.5 * s, ky - kr * 0.85)} L0,${n(ky - kr * 1.25)} L${P(2.5 * s, ky - kr * 0.85)}Z" fill="${dunkel(f1, 0.2)}"/>`;
  for (let i = 0; i < 8; i++) { const a = -Math.PI + (i / 7) * Math.PI; o += `<path d="M0,${n(ky - kr * 1.2)} l${P(Math.cos(a) * 2.5 * s, Math.sin(a) * 1.5 * s + 2)}" stroke="${dunkel(f1, 0.35)}" stroke-width=".4"/>`; }
  o += winkel.filter((a) => Math.sin(a) > 0).map(strahl).join('');
  c.box(-R - 4, R + 4, ky - kr * 1.4 - 4);
  return { svg: o, fb: R * 0.3, W: R };
}

// ---------- Becherling ----------
function becher(c, g, k = {}) {
  const v = c.v, r = c.r, s = (0.4 + 0.6 * g) * (k.s || 1);
  const [f0, f1] = v.farbe;
  const W = 16 * s, H = 11 * s, ry = W * 0.42, st = v.gestielt ? 6 * s : 0;
  const yR = -H - st;
  let rand = '';
  for (let i = 0; i <= 30; i++) { const th = (i / 30) * Math.PI * 2; const m = 1 + 0.08 * Math.sin(th * 5 + W); rand += `${i ? 'L' : 'M'}${P(Math.cos(th) * W * m, yR + Math.sin(th) * ry * m)}`; }
  let o = '';
  if (st) o += `<path d="M${P(-2 * s, 0)} Q${P(-1.5 * s, -st * 0.5)} ${P(-2.4 * s, -st - 1)} L${P(2.4 * s, -st - 1)} Q${P(1.5 * s, -st * 0.5)} ${P(2 * s, 0)}Z" fill="${f1}"/>`;
  o += `<path d="M${P(-W, yR)} C${P(-W * 0.95, yR + H * 0.8)} ${P(-W * 0.4, -st)} 0,${n(-st)} C${P(W * 0.4, -st)} ${P(W * 0.95, yR + H * 0.8)} ${P(W, yR)} Q0,${n(yR + ry)} ${P(-W, yR)}Z" fill="${c.linGrad([[0, dunkel(f1, 0.15)], [0.4, f1], [1, dunkel(f1, 0.25)]], 0, 0, 1, 0)}"/>`;
  o += `<path d="${rand}Z" fill="${c.radGrad([[0, dunkel(f0, 0.25)], [0.6, f0], [1, hell(f0, 0.15)]], 0, yR + ry * 0.2, W)}" stroke="${hell(f1, 0.2)}" stroke-width="${n(0.9 * s)}"/>`;
  o += `<ellipse cx="${n(-W * 0.3)}" cy="${n(yR - ry * 0.1)}" rx="${n(W * 0.3)}" ry="${n(ry * 0.25)}" fill="#fff" opacity=".18"/>`;
  c.box(-W - 3, W + 3, yR - ry - 3);
  return { svg: o, fb: W * 0.5, W };
}

// ---------- Gallertpilz (Zitterling) ----------
function gallert(c, g) {
  const v = c.v, r = c.r, s = 0.4 + 0.6 * g;
  const [f0, f1] = v.farbe;
  let o = '';
  const lappen = [];
  for (let i = 0; i < 11; i++) { const x = -20 + r() * 40 * s; lappen.push({ x, y: -10 - (x + 58) * 0.21 - r() * 10 * s, r: (8 + r() * 7) * s }); }
  lappen.sort((a, b) => a.y - b.y);
  for (const L of lappen) {
    o += `<circle cx="${n(L.x)}" cy="${n(L.y)}" r="${n(L.r)}" fill="${c.radGrad([[0, hell(f0, 0.35)], [0.7, f0], [1, f1]], L.x - L.r * 0.3, L.y - L.r * 0.4, L.r * 1.3)}" opacity=".92"/>`;
    o += `<path d="M${P(L.x - L.r * 0.6, L.y)} Q${P(L.x, L.y - L.r * 0.6)} ${P(L.x + L.r * 0.5, L.y + L.r * 0.1)}" stroke="${dunkel(f1, 0.15)}" stroke-width=".8" fill="none" opacity=".7"/>`;
    o += `<ellipse cx="${n(L.x - L.r * 0.35)}" cy="${n(L.y - L.r * 0.45)}" rx="${n(L.r * 0.3)}" ry="${n(L.r * 0.15)}" fill="#fff" opacity=".55"/>`;
  }
  c.box(-40, 40, -50 * s - 10);
  return o;
}

// ---------- Teuerling (Vogelnestpilz) ----------
function teuerling(c, g) {
  const v = c.v, r = c.r, s = 0.4 + 0.6 * g;
  const [f0, f1] = v.farbe;
  let o = '';
  for (const [x, sk] of [[-34, 0.8], [-20, 1], [-6, 0.9], [8, 1.05], [22, 0.85]]) {
    const y = -6 - (x + 58) * 0.21, W = 7.5 * s * sk, H = 16 * s * sk;
    o += `<path d="M${P(x - 1.2 * s, y)} L${P(x - W, y - H)} Q${P(x, y - H - W * 0.5)} ${P(x + W, y - H)} L${P(x + 1.2 * s, y)}Z" fill="${c.linGrad([[0, dunkel(f0, 0.3)], [0.5, f0], [1, dunkel(f0, 0.35)]], 0, 0, 1, 0)}"/>`;
    for (let i = 0; i < 8; i++) o += `<path d="M${P(x + (r() - 0.5) * W * 1.4, y - r() * H)} l${P((r() - 0.5) * 1.5, -1.5)}" stroke="${hell(f0, 0.3)}" stroke-width=".4"/>`;
    o += `<ellipse cx="${n(x)}" cy="${n(y - H)}" rx="${n(W)}" ry="${n(W * 0.45)}" fill="${f1}"/>`;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; o += `<path d="M${P(x, y - H + 0.5)} l${P(Math.cos(a) * W * 0.9, Math.sin(a) * W * 0.4)}" stroke="${dunkel(f1, 0.2)}" stroke-width=".3"/>`; }
    for (let i = 0; i < 3; i++) o += `<ellipse cx="${n(x + (i - 1) * W * 0.45)}" cy="${n(y - H + 0.2)}" rx="${n(W * 0.22)}" ry="${n(W * 0.15)}" fill="#8a8a86" stroke="#4a4a46" stroke-width=".3"/>`;
    c.box(x - W - 2, x + W + 2, y - H - W);
  }
  return o;
}

// ---------- Eichhase ----------
function eichhase(c, g) {
  const v = c.v, r = c.r, s = 0.4 + 0.6 * g;
  const [f0, f1] = v.farbe;
  let o = '';
  const huete = [];
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = Math.cos(a) * 32 * s * d, y = -20 * s - (1 - d) * 22 * s + Math.sin(a) * 8 * s - r() * 6 * s;
    huete.push({ x, y, w: (7 + r() * 3) * s });
  }
  huete.sort((a, b) => a.y - b.y);
  // Strunk und Verzweigungen
  o += `<path d="M${P(-7 * s, 0)} Q${P(-5 * s, -8 * s)} ${P(-3 * s, -14 * s)} L${P(3 * s, -14 * s)} Q${P(5 * s, -8 * s)} ${P(7 * s, 0)}Z" fill="#efe8dc"/>`;
  for (const h of huete) o += `<path d="M0,${n(-12 * s)} Q${P(h.x * 0.4, -16 * s)} ${P(h.x, h.y + 2)}" stroke="#e6ded0" stroke-width="${n(1.8 * s)}" fill="none"/>`;
  for (const h of huete) {
    o += `<ellipse cx="${n(h.x)}" cy="${n(h.y + 1)}" rx="${n(h.w)}" ry="${n(h.w * 0.3)}" fill="#f2ece0"/>`;
    o += `<path d="M${P(h.x - h.w, h.y)} Q${P(h.x - h.w, h.y - h.w * 0.45)} ${P(h.x, h.y - h.w * 0.45)} Q${P(h.x + h.w, h.y - h.w * 0.45)} ${P(h.x + h.w, h.y)} Q${P(h.x, h.y + h.w * 0.25)} ${P(h.x - h.w, h.y)}Z" fill="${c.radGrad([[0, hell(f1, 0.1)], [0.7, f0], [1, dunkel(f0, 0.2)]], h.x - h.w * 0.3, h.y - h.w * 0.4, h.w * 1.3)}"/>`;
    o += `<ellipse cx="${n(h.x)}" cy="${n(h.y - h.w * 0.32)}" rx="${n(h.w * 0.18)}" ry="${n(h.w * 0.07)}" fill="${dunkel(f0, 0.35)}"/>`;
  }
  c.box(-40 * s, 40 * s, -56 * s);
  return { svg: o, fb: 10 * s, W: 36 * s };
}
// ---------- Judasohr ----------
function ohr(c, g) {
  const v = c.v, r = c.r;
  let o = ast(c);
  const s = 0.4 + 0.6 * g;
  const pos = [[-32, -10, -20, 0.9], [-4, -15, 10, 1.1], [26, -22, -8, 0.85], [44, -26, 25, 0.7]].slice(0, (v.gruppe || 3) + 1);
  const [f0, f1] = v.farbe;
  for (const [x, y, rot, sk] of pos) {
    const k = s * sk;
    const d = `M0,0 C${P(-11 * k, -3 * k)} ${P(-17 * k, -16 * k)} ${P(-12 * k, -27 * k)} C${P(-7 * k, -35 * k)} ${P(7 * k, -35 * k)} ${P(12 * k, -24 * k)} C${P(16 * k, -15 * k)} ${P(11 * k, -3 * k)} 0,0Z`;
    let t = `<path d="${d}" fill="${c.radGrad([[0, f1], [0.7, f0], [1, dunkel(f0, 0.3)]], 0, -16 * k, 22 * k)}" opacity=".95"/>`;
    t += `<path d="M0,-4 C${P(-7 * k, -7 * k)} ${P(-11 * k, -16 * k)} ${P(-7 * k, -23 * k)} C${P(-3 * k, -28 * k)} ${P(6 * k, -27 * k)} ${P(8 * k, -20 * k)} C${P(10 * k, -13 * k)} ${P(6 * k, -6 * k)} 0,-4Z" fill="${dunkel(f0, 0.35)}" opacity=".55"/>`;
    t += `<path d="M0,-2 C${P(-6 * k, -10 * k)} ${P(-6 * k, -20 * k)} ${P(-3 * k, -26 * k)} M0,-2 C${P(4 * k, -12 * k)} ${P(7 * k, -18 * k)} ${P(5 * k, -25 * k)} M0,-2 C${P(-1 * k, -12 * k)} ${P(1 * k, -22 * k)} ${P(1 * k, -30 * k)}" stroke="${dunkel(f0, 0.35)}" stroke-width="${n(0.9 * k)}" fill="none" opacity=".7"/>`;
    t += `<path d="M${P(-10 * k, -22 * k)} Q${P(-4 * k, -31 * k)} ${P(6 * k, -28 * k)}" stroke="${hell(f1, 0.35)}" stroke-width="${n(1.1 * k)}" fill="none" opacity=".6"/>`;
    o += `<g transform="translate(${x},${y}) rotate(${rot})">${t}</g>`;
    c.box(x - 20 * k, x + 20 * k, y - 36 * k);
  }
  return o;
}

// ---------- Hauptfunktion ----------
export function pilzBild(art, opts = {}) {
  if (typeof art === 'string') art = PILZ[art];
  const c = neuerKontext(art, opts);
  const v = c.v, g = c.g;
  let inhalt = '', fbMax = 8, breite = 20, streuung = 0;
  const gruppe = v.gruppe || 1;
  const einzeln = (fn) => {
    if (gruppe === 1 || ['seitling', 'porling', 'ohr', 'teuerling', 'gallert'].includes(v.typ)) { const e = fn(g, {}); fbMax = e.fb; breite = e.W; return e.svg; }
    const items = [];
    const basisB = (v.hut?.b || 20) * 0.9;
    for (let i = 0; i < gruppe; i++) {
      const u = i / (gruppe - 1) - 0.5;
      const mitte = 1 - Math.abs(u) * 0.6;
      items.push({ x: u * basisB * 1.9 * (gruppe > 3 ? 1.1 : 0.9) + (c.r() - 0.5) * 6, dy: -c.r() * 4, s: 0.68 + mitte * 0.32 + c.r() * 0.1, rot: u * 26 + (c.r() - 0.5) * 8, gg: clamp(g * (0.82 + c.r() * 0.2)) });
    }
    items.sort((a, b) => a.dy - b.dy);
    let s = '';
    for (const it of items) {
      const merk = { minx: c.minx, maxx: c.maxx, miny: c.miny };
      c.minx = 0; c.maxx = 0; c.miny = 0;
      const e = fn(it.gg, { s: it.s, hs: 0.85 + c.r() * 0.3 });
      const ext = Math.max(-c.minx, c.maxx);
      const hoch = c.miny;
      c.minx = Math.min(merk.minx, it.x - ext * 1.05); c.maxx = Math.max(merk.maxx, it.x + ext * 1.05); c.miny = Math.min(merk.miny, hoch * 1.02 + it.dy);
      s += `<g transform="translate(${n(it.x)},${n(it.dy)}) rotate(${n(it.rot)})">${e.svg}</g>`;
      fbMax = Math.max(fbMax, e.fb * it.s);
      streuung = Math.max(streuung, Math.abs(it.x) + e.fb);
      breite = Math.max(breite, Math.abs(it.x) + e.W);
    }
    return s;
  };
  let hinten = '';
  if (v.substrat === 'stumpf' && ['hut', 'trichter', 'bovist', 'keule'].includes(v.typ)) hinten = stumpf(c, -6, 20, 38);
  if (v.substrat === 'ast' && ['becher', 'gallert', 'teuerling'].includes(v.typ)) hinten = ast(c);
  switch (v.typ) {
    case 'hut': inhalt = einzeln((gg, k) => hutpilz(c, gg, k)); break;
    case 'trichter': inhalt = einzeln((gg, k) => trichter(c, gg, k)); break;
    case 'seitling': inhalt = seitling(c, g); fbMax = 26; breite = 40; break;
    case 'porling': inhalt = porling(c, g); fbMax = 26; breite = 40; break;
    case 'glucke': { const e = glucke(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'morchel': { const e = morchel(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'lorchel': { const e = lorchel(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'phallus': { const e = phallus(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'bovist': inhalt = einzeln((gg, k) => bovist(c, gg, k)); break;
    case 'keule': inhalt = einzeln((gg, k) => keule(c, gg, k)); break;
    case 'becher': inhalt = einzeln((gg, k) => becher(c, gg, k)); break;
    case 'koralle': { const e = koralle(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'erdstern': { const e = erdstern(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'eichhase': { const e = eichhase(c, g); inhalt = e.svg; fbMax = e.fb; breite = e.W; break; }
    case 'gallert': inhalt = gallert(c, g); fbMax = 40; breite = 50; break;
    case 'teuerling': inhalt = teuerling(c, g); fbMax = 40; breite = 50; break;
    case 'stachelbart': inhalt = stachelbart(c, g); fbMax = 30; breite = 40; break;
    case 'ohr': inhalt = ohr(c, g); fbMax = 50; breite = 60; break;
  }
  const schatten = bodenschatten(c, Math.max(breite * 0.9, 14));
  const tief = v.typ === 'hut' || v.typ === 'phallus';
  const laub = opts.laub === false || opts.laub === 'kissen' ? '' : laubdecke(c, Math.max(streuung * 1.05, fbMax * 1.6, 10), tief ? Math.max(fbMax * 3.3, 12) : Math.max(fbMax * 1.2, 8));
  const kissenBreite = Math.max(streuung * 0.95, fbMax * 1.5, 9);
  const kissen = opts.laub === false ? '' : bodenkissen(c, kissenBreite, Math.max(4.5, Math.min(9, fbMax * 0.55 + (gruppe > 1 ? 3 : 0))));
  const pad = 6;
  const l = Math.min(c.minx, -breite) - pad, rr = Math.max(c.maxx, breite) + pad, t = c.miny - pad, b = 10;
  const w = rr - l, h = b - t;
  const box = { l, t, w, h };
  const svg = `<svg class="pilz-svg" viewBox="${n(l)} ${n(t)} ${n(w)} ${n(h)}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${c.defs.join('')}</defs>${schatten}${hinten}<g class="pilz-koerper">${inhalt}</g>${kissen}${laub}</svg>`;
  return { svg, box };
}

// ---------- Schnittbild ----------
export function schnittBild(art) {
  if (typeof art === 'string') art = PILZ[art];
  const v = art.v;
  const fl = art.fleisch || '#f4efe4';
  const blau = art.blau;
  let o = '', ov = '';
  if (v.typ === 'hut') {
    const uf = v.unten.farbe, sf = v.stiel.farbe, hf = v.hut.farbe[0];
    const capD = 'M-46,-62 C-46,-92 -22,-104 0,-104 C22,-104 46,-92 46,-62 Q0,-58 -46,-62Z';
    const stielD = v.stiel.bauch ? 'M-11,-60 C-14,-40 -22,-18 -16,0 L16,0 C22,-18 14,-40 11,-60Z' : 'M-8,-60 L-9,0 L9,0 L8,-60Z';
    o += `<path d="${capD}" fill="${fl}" stroke="${hf}" stroke-width="3"/><path d="${stielD}" fill="${fl}" stroke="${sf}" stroke-width="2"/>`;
    if (v.unten.typ === 'roehren') { o += `<path d="M-45,-63 Q0,-59 45,-63 L42,-54 Q0,-50 -42,-54Z" fill="${uf}"/>`; for (let x = -40; x <= 40; x += 3) o += `<path d="M${x},-62 l0,7" stroke="${mix(uf, '#000000', 0.25)}" stroke-width=".6"/>`; }
    else { for (let x = -42; x <= 42; x += 3.5) if (Math.abs(x) > 9) o += `<path d="M${x},-62 l0,${Math.abs(x) < 20 ? 6 : 8}" stroke="${uf}" stroke-width="1.6"/>`; }
    if (blau) ov = `<path d="${capD}" fill="${blau}"/><path d="${stielD}" fill="${blau}"/>`;
    if (art.id === 'karbolchampignon') ov = `<path d="M-14,-12 C-10,-2 10,-2 14,-12 L9,0 L-9,0Z" fill="${blau}"/><ellipse cx="0" cy="-6" rx="10" ry="6" fill="${blau}"/>`;
    if (art.id === 'echter-reizker') ov = `<path d="${capD}" fill="#3e7a4a" opacity=".5"/><circle cx="-20" cy="-60" r="3" fill="#e86a1a"/><circle cx="16" cy="-59" r="2.5" fill="#e86a1a"/><circle cx="-4" cy="-58" r="2" fill="#e86a1a"/>`;
    if (art.id === 'birkenreizker') o += '<circle cx="-20" cy="-60" r="3" fill="#fff"/><circle cx="16" cy="-59" r="2.5" fill="#fff"/>';
  } else if (v.typ === 'bovist') {
    o += `<circle cx="0" cy="-50" r="44" fill="${v.farbe[0]}"/><circle cx="0" cy="-50" r="${art.id === 'kartoffelbovist' ? 36 : 42}" fill="${fl}"/>`;
    if (art.id === 'kartoffelbovist') for (let i = 0; i < 8; i++) o += `<path d="M${-30 + i * 8},-70 q6,20 -2,40" stroke="#efe6f0" stroke-width=".8" fill="none" opacity=".6"/>`;
  } else if (v.typ === 'morchel') {
    o += `<path d="M-26,-40 C-28,-80 -10,-104 0,-104 C10,-104 28,-80 26,-40 L14,-40 L14,0 L-14,0 L-14,-40Z" fill="${v.farbe[0]}"/><path d="M-20,-44 C-21,-78 -8,-96 0,-96 C8,-96 21,-78 20,-44 L8,-44 L8,-4 L-8,-4 L-8,-44Z" fill="#1a120a"/>`;
  } else if (v.typ === 'lorchel') {
    o += `<path d="M-34,-48 C-40,-90 40,-96 34,-48 L12,-48 L14,0 L-14,0 L-12,-48Z" fill="${v.farbe[0]}"/><path d="M-26,-52 Q-10,-80 0,-56 Q10,-82 26,-52 M-6,-48 L-6,-6 M6,-48 L6,-6" stroke="#1a120a" stroke-width="4" fill="none"/><path d="M-8,-44 L8,-44 L9,-4 L-9,-4Z" fill="${fl}"/>`;
  } else {
    o += `<rect x="-40" y="-90" width="80" height="80" rx="14" fill="${fl}" stroke="${mix(fl, '#000000', 0.3)}" stroke-width="2"/>`;
  }
  return `<svg class="schnitt-svg" viewBox="-55 -112 110 120" xmlns="http://www.w3.org/2000/svg"><g>${o}</g><g class="verfaerbung">${ov}</g></svg>`;
}

// ---------- Lupe auf die Unterseite ----------
export function unterseiteBild(art) {
  if (typeof art === 'string') art = PILZ[art];
  const v = art.v;
  const r = rng(art.nr * 77);
  let o = '';
  const kreis = 'M-50,0a50,50 0 1,0 100,0a50,50 0 1,0 -100,0Z';
  const unten = v.unten || {};
  const typ = v.typ === 'porling' ? 'poren' : ['morchel', 'lorchel', 'glucke', 'bovist', 'phallus', 'stachelbart', 'ohr'].includes(v.typ) ? v.typ : unten.typ;
  const f = unten.farbe || (v.farbe ? v.farbe[0] : '#ccc');
  const fd = mix(f, '#000000', 0.35);
  if (typ === 'lamellen' || typ === 'leisten' || typ === 'glatt') {
    o += `<circle r="50" fill="${f}"/>`;
    const anz = typ === 'leisten' ? 22 : unten.entfernt ? 18 : unten.dicht ? 90 : 60;
    for (let i = 0; i < anz; i++) {
      const a = (i / anz) * Math.PI * 2;
      const lang = i % 2 === 0 || typ === 'leisten';
      const r0 = lang ? 14 : 30;
      o += `<path d="M${P(Math.cos(a) * r0, Math.sin(a) * r0)} L${P(Math.cos(a) * 50, Math.sin(a) * 50)}" stroke="${fd}" stroke-width="${typ === 'leisten' ? 2.4 : unten.entfernt ? 2 : 0.8}"/>`;
      if (typ === 'leisten' || unten.gegabelt) { const b = a + Math.PI / anz; o += `<path d="M${P(Math.cos(a) * 32, Math.sin(a) * 32)} L${P(Math.cos(b) * 50, Math.sin(b) * 50)}" stroke="${fd}" stroke-width="${typ === 'leisten' ? 1.8 : 0.7}"/>`; }
    }
    if (unten.flecken) for (let i = 0; i < 6; i++) o += `<circle cx="${n((r() - 0.5) * 70)}" cy="${n((r() - 0.5) * 70)}" r="${n(3 + r() * 4)}" fill="${unten.flecken}" opacity=".6"/>`;
    if (v.typ !== 'trichter' && v.stiel) o += `<circle r="12" fill="${v.stiel.farbe}" stroke="${mix(v.stiel.farbe, '#000000', 0.3)}" stroke-width="1"/>`;
  } else if (typ === 'roehren' || typ === 'poren') {
    const pf = typ === 'poren' ? v.unten.farbe : f;
    o += `<circle r="50" fill="${pf}"/>`;
    for (let y = -50; y <= 50; y += 4.2) for (let x = -50 + (Math.round(y / 4.2) % 2) * 2.1; x <= 50; x += 4.2) o += `<ellipse cx="${n(x + (r() - 0.5))}" cy="${n(y)}" rx="1.3" ry="1.1" fill="${mix(pf, '#000000', 0.4)}"/>`;
    if (v.stiel) o += `<circle r="13" fill="${v.stiel.farbe}" stroke="${mix(v.stiel.farbe, '#000000', 0.3)}"/>`;
  } else if (typ === 'stacheln' || typ === 'stachelbart') {
    o += `<circle r="50" fill="${f}"/>`;
    for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 100, y = (r() - 0.5) * 100; o += `<circle cx="${n(x)}" cy="${n(y)}" r="2.1" fill="${mix(f, '#000000', 0.18)}"/><circle cx="${n(x - 0.6)}" cy="${n(y - 0.6)}" r="1" fill="#fff" opacity=".6"/>`; }
  } else if (typ === 'morchel') {
    o += `<circle r="50" fill="${v.farbe[0]}"/>`;
    for (let y = -46; y < 50; y += 12) for (let x = -46 + (Math.round(y / 12) % 2) * 6; x < 50; x += 12) o += `<path d="M${P(x - 4.5, y)} Q${P(x - 4, y - 5)} ${P(x, y - 5)} Q${P(x + 5, y - 4)} ${P(x + 4.5, y)} Q${P(x + 4, y + 5)} ${P(x, y + 4.5)} Q${P(x - 5, y + 4)} ${P(x - 4.5, y)}Z" fill="${v.farbe[1]}"/>`;
  } else if (typ === 'lorchel') {
    o += `<circle r="50" fill="${v.farbe[0]}"/>`;
    for (let j = 0; j < 14; j++) { let x = (r() - 0.5) * 90, y = (r() - 0.5) * 90, a = r() * 6, d = `M${P(x, y)}`; for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; d += ` L${P(x, y)}`; } o += `<path d="${d}" stroke="${v.farbe[1]}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }
  } else if (typ === 'bovist') {
    o += `<circle r="50" fill="${v.farbe[0]}"/>`;
    for (let i = 0; i < 120; i++) { const x = (r() - 0.5) * 100, y = (r() - 0.5) * 100; o += v.muster === 'risse' ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(2 + r() * 3)}" fill="${v.mf}"/>` : v.muster === 'stacheln' ? `<path d="M${P(x - 2, y + 1)} L${P(x, y - 3)} L${P(x + 2, y + 1)}Z" fill="#fff" stroke="#bfb196" stroke-width=".4"/>` : `<path d="M${P(x, y)} l${P((r() - 0.5) * 10, (r() - 0.5) * 6)}" stroke="#a8a294" stroke-width=".5"/>`; }
  } else {
    const ff = v.farbe ? v.farbe[0] : f;
    o += `<circle r="50" fill="${ff}"/>`;
    for (let i = 0; i < 30; i++) o += `<path d="M${P((r() - 0.5) * 90, (r() - 0.5) * 90)} q${P((r() - 0.5) * 20, (r() - 0.5) * 20)} ${P((r() - 0.5) * 30, (r() - 0.5) * 30)}" stroke="${mix(ff, '#000000', 0.3)}" stroke-width="1.2" fill="none" opacity=".6"/>`;
  }
  return `<svg class="lupe-svg" viewBox="-52 -52 104 104" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="lk${art.nr}"><path d="${kreis}"/></clipPath><radialGradient id="lg${art.nr}" cx="-.3" cy="-.3" r="1.2"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs><g clip-path="url(#lk${art.nr})">${o}<circle r="50" fill="url(#lg${art.nr})"/></g><circle r="50" fill="none" stroke="#c9a46a" stroke-width="3"/></svg>`;
}
