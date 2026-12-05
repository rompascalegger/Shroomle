// Ähnlichkeit zweier Pilzzeichnungen (0 = völlig verschieden, 1 = identisch), berechnet aus dem Bauplan v.
// Dient zwei Zwecken: Keine zwei Arten dürfen gleich aussehen (Prüfung in tools/galerie.html),
// und Arten mit sehr ähnlichem Doppelgänger bekommen vor der Ernte den Tag „Leicht verwechselbar“.
import { PILZE, PILZ } from './pilze.js';

const rgb = (c) => { const v = parseInt((c || '#888888').slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const farbAbstand = (a, b) => { const A = rgb(a), B = rgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) / 441; };
const farbNaehe = (a, b) => Math.max(0, 1 - farbAbstand(a, b) * 3);

export function aehnlichkeit(a, b) {
  const va = a.v, vb = b.v;
  if (va.typ !== vb.typ) return 0;
  let s = 0, w = 0;
  const add = (wert, gewicht) => { s += wert * gewicht; w += gewicht; };
  const gleich = (x, y) => ((x || '') === (y || '') ? 1 : 0);
  const fa = va.hut?.farbe || va.farbe || [], fb = vb.hut?.farbe || vb.farbe || [];
  add(farbNaehe(fa[0], fb[0]), 3);
  add(farbNaehe(fa[1], fb[1]), 1.5);
  if (va.hut && vb.hut) {
    add(gleich(va.hut.form, vb.hut.form), 1.5);
    add(gleich(va.hut.muster, vb.hut.muster), 1.5);
    add(gleich(va.hut.rand, vb.hut.rand), 0.5);
    add(1 - Math.min(1, Math.abs((va.hut.b || 0) - (vb.hut.b || 0)) / 20), 1);
  }
  if (va.unten && vb.unten) { add(gleich(va.unten.typ, vb.unten.typ), 1); add(farbNaehe(va.unten.farbe, vb.unten.farbe), 1.5); }
  if (va.stiel && vb.stiel && typeof va.stiel === 'object') {
    add(gleich(va.stiel.muster, vb.stiel.muster), 1);
    add(gleich(va.stiel.basis, vb.stiel.basis), 1);
    add(!!va.stiel.ring === !!vb.stiel.ring ? 1 : 0, 1);
    add(farbNaehe(va.stiel.farbe, vb.stiel.farbe), 1);
    add(1 - Math.min(1, Math.abs((va.stiel.h || 0) - (vb.stiel.h || 0)) / 30), 0.5);
  }
  // Sondermerkmale, die die Zeichnung stark verändern
  for (const [x, y] of [[va.verzweigt, vb.verzweigt], [va.leuchten, vb.leuchten], [va.hut?.schleim, vb.hut?.schleim], [va.hut?.bereift, vb.hut?.bereift], [va.hut?.zentrum, vb.hut?.zentrum], [va.hut?.flecken, vb.hut?.flecken], [(va.stiel?.bauch || 0) > 6, (vb.stiel?.bauch || 0) > 6], [va.rippen, vb.rippen], [va.klein, vb.klein]]) if (x || y) add(!!x === !!y ? 1 : 0, 1.2);
  add((va.gruppe || 1) === (vb.gruppe || 1) ? 1 : 0, 1);
  add(gleich(va.substrat, vb.substrat), 0.5);
  add(gleich(va.form, vb.form), 1);
  return s / w;
}

// Alle Paare über einer Schwelle, absteigend sortiert
export function aehnlichePaare(schwelle = 0.85) {
  const paare = [];
  for (let i = 0; i < PILZE.length; i++) for (let j = i + 1; j < PILZE.length; j++) {
    const a = aehnlichkeit(PILZE[i], PILZE[j]);
    if (a >= schwelle) paare.push({ a: PILZE[i].id, b: PILZE[j].id, wert: a });
  }
  return paare.sort((x, y) => y.wert - x.wert);
}

// Der ähnlichste Doppelgänger einer Art (aus der Doppelgängerliste oder optisch sehr nah)
const cache = new Map();
export function verwechslung(id) {
  if (cache.has(id)) return cache.get(id);
  const p = PILZ[id];
  let bester = null;
  for (const q of PILZE) {
    if (q.id === id) continue;
    const a = aehnlichkeit(p, q) + (p.doppel.includes(q.id) || q.doppel.includes(id) ? 0.12 : 0);
    if (!bester || a > bester.wert) bester = { id: q.id, wert: a, gefahr: p.ess !== q.ess };
  }
  cache.set(id, bester);
  return bester;
}
