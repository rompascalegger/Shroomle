// Pilzkarten – Darstellung und Federneigung aus der Cardle-Engine übernommen (cardview.js), angepasst an Pilze.
// Kartengrösse = Seltenheit. Jede Karte gibt es in sechs Ausführungen: Normal, Reverse Holo, Color Rare, Holo, Secret Rare, Ghost Rare.
import { PILZ, SELTENHEIT, ESS, LEBENSRAUM, MONATE, inSaison } from './pilze.js';
import { pilzBild } from './pilzart.js';
import { kartenSzene } from './kartenszene.js';
import { monat } from './regeln.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Ausführungen wie bei Cardle. p = Chance pro Fund (von der seltensten her gewürfelt), bonus = Sporen extra
export const AUSFUEHRUNGEN = [
  { key: 'normal', name: 'Normal', kurz: '', p: 1, bonus: 0 },
  { key: 'reverse', name: 'Reverse Holo', kurz: 'RH', p: 1 / 20, bonus: 20 },
  { key: 'color', name: 'Color Rare', kurz: 'CR', p: 1 / 40, bonus: 40 },
  { key: 'holo', name: 'Holo', kurz: 'H', p: 1 / 80, bonus: 80 },
  { key: 'secret', name: 'Secret Rare', kurz: 'SR', p: 1 / 300, bonus: 250 },
  { key: 'ghost', name: 'Ghost Rare', kurz: 'GR', p: 1 / 1000, bonus: 800 },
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

// Bild-Cache: Die Zeichnung wird einmal als SVG-Bild (data-URL) erzeugt und als <img> eingesetzt.
// Das spart zehntausende DOM-Elemente im Atlas; der Browser rendert das Bild nur einmal.
const bildCache = new Map();
function bildUrl(id, seed, mitLaub) {
  const k = `${id}:${seed}:${mitLaub}`;
  if (!bildCache.has(k)) bildCache.set(k, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pilzBild(PILZ[id], { g: 1, seed, laub: mitLaub }).svg.replace('<svg ', '<svg width="400" height="400" ')));
  return bildCache.get(k);
}
// Kartenbild: Szene nach Lebensraum mit dem Pilz in Pose (ohne Laubdecke)
const szenenCache = new Map();
function kartenBild(id) {
  if (!szenenCache.has(id)) szenenCache.set(id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(kartenSzene(id)));
  return `<img class="k-img k-szene" src="${szenenCache.get(id)}" alt="" draggable="false" decoding="async">`;
}
function silhouetteBild(id) {
  return `<img class="k-img silhouette" src="${bildUrl(id, 9, false)}" alt="" draggable="false" decoding="async" loading="lazy">`;
}

const LR_ICON = { laub: '🍂', nadel: '🌲', wiese: '🌾', totholz: '🪵', park: '🏮', auwald: '💧', moor: '🌿', berg: '⛰' };
const LR_KURZ = { laub: 'Laubwald', nadel: 'Nadelwald', wiese: 'Wiese', totholz: 'Totholz', park: 'Park', auwald: 'Auwald', moor: 'Moor', berg: 'Bergwald' };

export function karteHTML(id, eintrag = { n: 1 }, opts = {}) {
  const p = PILZ[id];
  const sel = SELTENHEIT[p.selten];
  const aus = opts.aus || besteAus(eintrag);
  const e = ESS[p.ess];
  const saison = inSaison(p, monat());
  const groesse = opts.groesse ?? sel.groesse;
  const lr = p.lr[0];
  return `<div class="karte lr-${lr} sel-${p.selten} holo-${aus}${opts.gesperrt ? ' gesperrt' : ''}${opts.verdeckt ? ' gedreht' : ''}" style="--b:${groesse}px;--selc:${sel.farbe};--essc:${e.farbe}" data-id="${id}">
<div class="k-dreh"><div class="k-flip">
<div class="k-vorne">
 <div class="k-rahmen"></div>
 <div class="k-panel">
  <div class="k-kopf"><span class="k-name">${esc(p.name)}</span><span class="k-sel" data-tip="${esc(sel.name)}">${'<i></i>'.repeat(p.selten)}</span></div>
  <div class="k-bild"><div class="k-rh"></div><div class="k-bild-inhalt">${kartenBild(id)}</div><div class="k-holo"></div>
   ${aus !== 'normal' ? `<div class="k-marke" data-tip="${AUS[aus].name}">${AUS[aus].kurz}</div>` : ''}
   <div class="k-ess" data-tip="${esc(e.name)}${p.wert ? ' · Speisewert ' + p.wert + '/5' : ''}${p.gegart ? ' · nur gut gegart' : ''}">${essIcon(p.ess)}</div>
   ${saison ? '<div class="k-saison" data-tip="Jetzt in Saison">Saison</div>' : ''}
   <div class="k-lr" data-tip="${esc(LEBENSRAUM[lr])}">${LR_ICON[lr] || ''} ${esc(LR_KURZ[lr] || '')}</div>
  </div>
  <div class="k-tafel"><div class="k-latein">${esc(p.latein)}</div>
  <div class="k-zeile"><span class="k-esslabel">${esc(e.name)}</span>${p.ess === 'e' ? sterneHTML(p.wert) : ''}</div></div>
  <p class="k-trivia">${esc(p.info)}</p>
  <div class="k-fuss"><span>#${String(p.nr).padStart(3, '0')} · ${esc(sel.name)}</span><span class="k-pips">${AUSFUEHRUNGEN.slice(1).map((a) => `<i class="${eintrag.aus?.[a.key] ? 'hat ' : ''}p-${a.key}"></i>`).join('')}</span></div>
 </div>
 <div class="k-secret"></div>
 <div class="k-glanz"></div>
 ${opts.gesperrt ? `<div class="k-schloss"><b>🔒</b><span>${AUS[aus].name}</span><small>noch nicht gefunden</small></div>` : ''}
</div>
<div class="k-hinten">${opts.ohneRueckseite ? '' : rueckseite()}</div>
</div></div></div>`;
}

// Rückseite: auf allen Karten dasselbe Shroomle-Logo
const LOGO_RUECKSEITE = (() => {
  const sterne = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2, r = 47 + (i % 2) * 3;
    return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${i % 2 ? 0.9 : 1.5}" fill="#ffe7a6" opacity="${i % 2 ? 0.6 : 0.95}"/>`;
  }).join('');
  const punkte = [[-15, -16, 3.2], [-2, -21, 2.6], [11, -17, 3], [-22, -6, 2.2], [20, -7, 2.4], [3, -11, 2]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.8).toFixed(1)}" fill="#fbf4e2"/>`).join('');
  const ecke = (t) => `<path transform="${t}" d="M4,22 L4,4 L22,4 M9,14 Q9,9 14,9" fill="none" stroke="#c9a24e" stroke-width="1.6" stroke-linecap="round"/><circle transform="${t}" cx="4" cy="4" r="2" fill="#e8c46a"/>`;
  return `<svg class="rs-logo-svg" viewBox="0 0 200 280" aria-hidden="true">
<defs>
 <radialGradient id="rsMond" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3a5a4a"/><stop offset=".7" stop-color="#1c3226"/><stop offset="1" stop-color="#0e1a12"/></radialGradient>
 <radialGradient id="rsSchein" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe7a6" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a6" stop-opacity="0"/></radialGradient>
 <linearGradient id="rsHut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f05a3a"/><stop offset="1" stop-color="#a81e18"/></linearGradient>
 <linearGradient id="rsStiel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfc4ac"/><stop offset=".4" stop-color="#fbf6e8"/><stop offset="1" stop-color="#bfb398"/></linearGradient>
 <linearGradient id="rsGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c8"/><stop offset=".55" stop-color="#e8b85a"/><stop offset="1" stop-color="#b8782a"/></linearGradient>
</defs>
<rect x="9" y="9" width="182" height="262" rx="12" fill="none" stroke="#c9a24e" stroke-width="1.2" opacity=".7"/>
<rect x="15" y="15" width="170" height="250" rx="9" fill="none" stroke="#c9a24e" stroke-width=".6" opacity=".45"/>
${ecke('translate(12,12)')}${ecke('translate(188,12) scale(-1,1)')}${ecke('translate(12,268) scale(1,-1)')}${ecke('translate(188,268) scale(-1,-1)')}
<g transform="translate(100,118)">
 <circle r="70" fill="url(#rsSchein)"/>
 <circle r="44" fill="url(#rsMond)" stroke="url(#rsGold)" stroke-width="2.4"/>
 <circle r="38" fill="none" stroke="#c9a24e" stroke-width=".7" opacity=".6"/>
 ${sterne}
 <ellipse cx="0" cy="26" rx="22" ry="4" fill="#000" opacity=".35"/>
 <path d="M-7,-3 C-8,8 -10,18 -12,26 L12,26 C10,18 8,8 7,-3Z" fill="url(#rsStiel)"/>
 <path d="M-9,4 Q0,9 9,4 L11,8 Q0,13 -11,8Z" fill="#f6efdc" stroke="#cfc4ac" stroke-width=".5"/>
 <path d="M-32,-2 C-32,-24 -16,-32 0,-32 C16,-32 32,-24 32,-2 Q0,3 -32,-2Z" fill="url(#rsHut)"/>
 ${punkte}
 <ellipse cx="-14" cy="-22" rx="7" ry="2.6" fill="#fff" opacity=".28" transform="rotate(-20 -14 -22)"/>
 <path d="M-34,26 Q-22,20 -14,26 M14,26 Q24,19 34,26" stroke="#4f7a2e" stroke-width="3" fill="none" stroke-linecap="round"/>
</g>
<text x="100" y="206" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="27" letter-spacing="1.5" fill="url(#rsGold)">SHROOMLE</text>
<path d="M58,218 L142,218" stroke="#c9a24e" stroke-width=".8" opacity=".7"/>
<text x="100" y="234" text-anchor="middle" font-family="Nunito, system-ui, sans-serif" font-weight="800" font-size="8.5" letter-spacing="3" fill="#9fc48a">PILZATLAS</text>
</svg>`;
})();
function rueckseite() {
  return `<div class="rs-logo">${LOGO_RUECKSEITE}</div>`;
}

// Unentdeckte Karte: Silhouette, Grösse verrät die Seltenheit
export function leereKarteHTML(id) {
  const p = PILZ[id];
  const sel = SELTENHEIT[p.selten];
  return `<div class="karte leer sel-${p.selten}" style="--b:${sel.groesse}px;--selc:${sel.farbe}" data-id="${id}"><div class="k-dreh"><div class="k-flip"><div class="k-vorne"><div class="leer-innen"><div class="leer-bild">${silhouetteBild(id)}</div><b>#${String(p.nr).padStart(3, '0')}</b><span>${esc(sel.name)}</span><em>?</em></div></div></div></div></div>`;
}

// Kartengrösse für Lupe und Enthüllung: auf dem Desktop deutlich grösser, immer ganz sichtbar
export function grosseKarte(platzOben = 110) {
  const desktop = innerWidth >= 900;
  return Math.round(Math.max(200, Math.min(desktop ? 520 : 340, (innerHeight - platzOben) / 1.4, innerWidth * (desktop ? 0.42 : 0.8))));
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
