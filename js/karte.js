// Pilzkarten – Darstellung und Federneigung aus der Cardle-Engine übernommen (cardview.js), angepasst an Pilze.
// Kartengrösse = Seltenheit. Jede Karte gibt es in fünf Ausführungen: Normal, Reverse Holo, Holo, Secret Rare, Ghost Rare.
import { PILZ, SELTENHEIT, ESS, LEBENSRAUM, MONATE, inSaison } from './pilze.js';
import { pilzBild } from './pilzart.js';
import { monat } from './regeln.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Ausführungen wie bei Cardle. p = Chance pro Fund (von der seltensten her gewürfelt), bonus = Sporen extra
export const AUSFUEHRUNGEN = [
  { key: 'normal', name: 'Normal', kurz: '', p: 1, bonus: 0 },
  { key: 'reverse', name: 'Reverse Holo', kurz: 'RH', p: 1 / 6, bonus: 10 },
  { key: 'holo', name: 'Holo', kurz: 'H', p: 1 / 18, bonus: 30 },
  { key: 'secret', name: 'Secret Rare', kurz: 'SR', p: 1 / 80, bonus: 100 },
  { key: 'ghost', name: 'Ghost Rare', kurz: 'GR', p: 1 / 250, bonus: 250 },
];
export const AUS = Object.fromEntries(AUSFUEHRUNGEN.map((a, i) => [a.key, { ...a, rang: i }]));
export function ausWuerfeln(faktor = 1) {
  for (let i = AUSFUEHRUNGEN.length - 1; i > 0; i--) if (Math.random() < Math.min(0.9, AUSFUEHRUNGEN[i].p * faktor)) return AUSFUEHRUNGEN[i].key;
  return 'normal';
}
export const besteAus = (e) => [...AUSFUEHRUNGEN].reverse().find((a) => e?.aus?.[a.key] > 0)?.key || 'normal';
export const einsVon = (p) => `1 von ${Math.round(1 / p).toLocaleString('de-CH')}`;

export function essIcon(e) {
  const p = {
    gabel: '<path d="M7 2v7a2 2 0 0 0 2 2v11M11 2v7M9 2v7M17 2c-2 0-3 3-3 6s1 4 3 4v10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    kreuz: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    warn: '<path d="M12 3L2 21h20Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="18" r="1.3" fill="currentColor"/>',
    schaedel: '<path d="M12 3c-4.4 0-8 3.2-8 7.3 0 2.5 1.3 4.2 3 5.3V19h2v-2h2v2h2v-2h2v2h2v-3.4c1.7-1.1 3-2.8 3-5.3C20 6.2 16.4 3 12 3Z" fill="currentColor"/><circle cx="8.8" cy="11" r="2" fill="#1a0c0c"/><circle cx="15.2" cy="11" r="2" fill="#1a0c0c"/><path d="M11.2 14.5h1.6l-.8-1.6Z" fill="#1a0c0c"/>',
  }[ESS[e].icon];
  return `<svg viewBox="0 0 24 24" class="ess-ico" aria-hidden="true">${p}</svg>`;
}
export const sterneHTML = (w) => `<span class="sterne">${'★'.repeat(w)}<i>${'★'.repeat(5 - w)}</i></span>`;

// Bild-Cache, damit der Atlas schnell bleibt
const bildCache = new Map();
function kartenBild(id, seed = 5) {
  const k = id + ':' + seed;
  if (!bildCache.has(k)) bildCache.set(k, pilzBild(PILZ[id], { g: 1, seed, laub: true }).svg);
  return bildCache.get(k);
}

export function karteHTML(id, eintrag = { n: 1 }, opts = {}) {
  const p = PILZ[id];
  const sel = SELTENHEIT[p.selten];
  const aus = opts.aus || besteAus(eintrag);
  const e = ESS[p.ess];
  const saison = inSaison(p, monat());
  const groesse = opts.groesse ?? sel.groesse;
  return `<div class="karte sel-${p.selten} holo-${aus}${opts.gesperrt ? ' gesperrt' : ''}${opts.verdeckt ? ' gedreht' : ''}" style="--b:${groesse}px;--selc:${sel.farbe};--essc:${e.farbe}" data-id="${id}">
<div class="k-dreh"><div class="k-flip">
<div class="k-vorne">
 <div class="k-rahmen"></div>
 <div class="k-panel">
  <div class="k-kopf"><span class="k-name">${esc(p.name)}</span><span class="k-sel" data-tip="${esc(sel.name)}">${'<i></i>'.repeat(p.selten)}</span></div>
  <div class="k-bild"><div class="k-rh"></div><div class="k-bild-inhalt">${kartenBild(id)}</div><div class="k-holo"></div>
   ${aus !== 'normal' ? `<div class="k-marke" data-tip="${AUS[aus].name}">${AUS[aus].kurz}</div>` : ''}
   <div class="k-ess" data-tip="${esc(e.name)}${p.wert ? ' · Speisewert ' + p.wert + '/5' : ''}${p.gegart ? ' · nur gut gegart' : ''}">${essIcon(p.ess)}</div>
   ${saison ? '<div class="k-saison" data-tip="Jetzt in Saison">Saison</div>' : ''}
  </div>
  <div class="k-latein">${esc(p.latein)}</div>
  <div class="k-zeile"><span class="k-esslabel">${esc(e.name)}</span>${p.ess === 'e' ? sterneHTML(p.wert) : ''}</div>
  <p class="k-trivia">${esc(p.info)}</p>
  <div class="k-fuss"><span>#${String(p.nr).padStart(3, '0')} · ${esc(sel.name)}</span><span class="k-pips">${AUSFUEHRUNGEN.slice(1).map((a) => `<i class="${eintrag.aus?.[a.key] ? 'hat ' : ''}p-${a.key}"></i>`).join('')}</span></div>
 </div>
 <div class="k-secret"></div>
 <div class="k-glanz"></div>
 ${opts.gesperrt ? `<div class="k-schloss"><b>🔒</b><span>${AUS[aus].name}</span><small>noch nicht gefunden</small></div>` : ''}
</div>
<div class="k-hinten">${rueckseite(p)}</div>
</div></div></div>`;
}

function rueckseite(p) {
  return `<div class="rs-logo"><div class="rs-pilz">${kartenBild(p.id, 9).replace('class="pilz-svg"', 'class="pilz-svg silhouette"')}</div><div class="rs-text">SHROOMLE</div><div class="rs-sub">${esc(LEBENSRAUM[p.lr[0]])} · ${MONATE[p.monate[0] - 1]}–${MONATE[p.monate[1] - 1]}</div></div>`;
}

// Unentdeckte Karte: Silhouette, Grösse verrät die Seltenheit
export function leereKarteHTML(id) {
  const p = PILZ[id];
  const sel = SELTENHEIT[p.selten];
  return `<div class="karte leer sel-${p.selten}" style="--b:${sel.groesse}px;--selc:${sel.farbe}" data-id="${id}"><div class="k-dreh"><div class="k-flip"><div class="k-vorne"><div class="leer-innen"><div class="leer-bild">${kartenBild(id, 9).replace('class="pilz-svg"', 'class="pilz-svg silhouette"')}</div><b>#${String(p.nr).padStart(3, '0')}</b><span>${esc(sel.name)}</span><em>?</em></div></div></div></div></div>`;
}

export function karteElement(id, eintrag, opts = {}) {
  const wrap = document.createElement('div');
  wrap.innerHTML = karteHTML(id, eintrag, opts);
  const el = wrap.firstElementChild;
  if (opts.interaktiv !== false) bindeNeigung(el, opts);
  if (opts.drehbar) el.addEventListener('click', () => el.classList.toggle('gedreht'));
  return el;
}

// ---------- Neigung mit Federung (Cardle) ----------
const aktive = new Set();
let schleife = false;
function tick() {
  for (const s of aktive) {
    const k = 0.14, d = 0.72;
    s.vx = (s.vx + (s.tx - s.x) * k) * d;
    s.vy = (s.vy + (s.ty - s.y) * k) * d;
    s.x += s.vx; s.y += s.vy;
    s.g += ((s.ziel ? 1 : 0) - s.g) * 0.12;
    const st = s.el.style;
    const max = s.max || 14;
    st.setProperty('--px', (s.x * 100).toFixed(2) + '%');
    st.setProperty('--py', (s.y * 100).toFixed(2) + '%');
    st.setProperty('--rx', ((0.5 - s.y) * 2 * max).toFixed(2) + 'deg');
    st.setProperty('--ry', ((s.x - 0.5) * 2 * max).toFixed(2) + 'deg');
    st.setProperty('--dx', (s.x - 0.5).toFixed(3));
    st.setProperty('--dy', (s.y - 0.5).toFixed(3));
    st.setProperty('--glanz', s.g.toFixed(3));
    if (!s.ziel && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.x - 0.5) + Math.abs(s.y - 0.5) < 0.002 && s.g < 0.01) { aktive.delete(s); st.setProperty('--glanz', '0'); }
  }
  if (aktive.size) requestAnimationFrame(tick); else schleife = false;
}
function starte(s) { aktive.add(s); if (!schleife) { schleife = true; requestAnimationFrame(tick); } }
export function bindeNeigung(el, opts = {}) {
  const s = { el, x: 0.5, y: 0.5, vx: 0, vy: 0, tx: 0.5, ty: 0.5, g: 0, ziel: false, max: opts.maxNeigung };
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    s.tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    s.ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    s.ziel = true; starte(s);
  });
  const weg = () => { s.tx = 0.5; s.ty = 0.5; s.ziel = false; starte(s); };
  el.addEventListener('pointerleave', weg);
  el.addEventListener('pointercancel', weg);
  return s;
}

// ---------- Tooltip (Cardle) ----------
export function initTooltip() {
  const tip = document.createElement('div');
  tip.id = 'tooltip';
  document.body.appendChild(tip);
  let aktiv = null;
  document.addEventListener('pointermove', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t !== aktiv) { aktiv = t; if (t) { tip.textContent = t.dataset.tip; tip.classList.add('an'); } else tip.classList.remove('an'); }
    if (aktiv) {
      const w = tip.offsetWidth, h = tip.offsetHeight;
      let x = e.clientX + 14, y = e.clientY - h - 12;
      if (x + w > innerWidth - 8) x = innerWidth - w - 8;
      if (y < 8) y = e.clientY + 18;
      tip.style.transform = `translate(${x}px, ${y}px)`;
    }
  }, { passive: true });
  document.addEventListener('scroll', () => { aktiv = null; tip.classList.remove('an'); }, { passive: true, capture: true });
}

// Glitzer-Textur (Cardle) für Sternenstaub und Mondschein
export function initTexturen() {
  let dots = '', s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) dots += `<circle cx="${(rnd() * 200).toFixed(1)}" cy="${(rnd() * 200).toFixed(1)}" r="${(0.4 + rnd() * 1.3).toFixed(2)}" fill="#fff" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`;
  document.documentElement.style.setProperty('--glitzer', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">${dots}</svg>`)}")`);
}
