// Pilzatlas: alle Karten, nach realer Häufigkeit geordnet. Kartengrösse = Seltenheit.
import { PILZE, PILZ, SELTENHEIT, ESS } from '../pilze.js';
import { S } from '../state.js';
import { karteHTML, leereKarteHTML, karteElement, bindeNeigung, esc, AUSFUEHRUNGEN, besteAus, einsVon, grosseKarte } from '../karte.js';
import { h, dialog } from './dom.js';
import { Sound } from '../audio.js';

let filter = 'alle';
let richtung = 'auf';

export function atlasZeigen(container, { zumLexikon }) {
  const s = S();
  const gefunden = PILZE.filter((p) => s.funde[p.id]);
  const zaehl = (k) => gefunden.filter((p) => s.funde[p.id].aus?.[k] > 0).length;
  const kopf = h('div', { class: 'seite-kopf' }, [
    h('div', {}, [h('h2', { text: 'Pilzatlas' }), h('p', { class: 'leise', html: `${gefunden.length} von ${PILZE.length} Arten entdeckt · Kartengrösse = Seltenheit in der Natur · Karte antippen für alle Ausführungen` })]),
    h('div', { class: 'fortschritt-gross' }, [h('i', { style: `width:${(gefunden.length / PILZE.length) * 100}%` })]),
  ]);
  const chips = h('div', { class: 'chips' });
  const OPT = [['alle', 'Alle'], ['e', 'Essbar'], ['u', 'Ungeniessbar'], ['g', 'Giftig'], ['t', 'Tödlich'], ['offen', 'Unentdeckt']];
  for (const [k, l] of OPT) chips.append(h('button', { class: 'chip' + (filter === k ? ' an' : ''), text: l, onclick: () => { filter = k; Sound.klick(); atlasZeigen(container, { zumLexikon }); } }));
  chips.append(h('button', { class: 'chip', text: richtung === 'auf' ? 'Häufig → Selten' : 'Selten → Häufig', onclick: () => { richtung = richtung === 'auf' ? 'ab' : 'auf'; Sound.klick(); atlasZeigen(container, { zumLexikon }); } }));
  const legende = h('div', { class: 'legende', html: AUSFUEHRUNGEN.slice(1).map((a) => `<span class="ve-chip aus-${a.key}"><i class="pip p-${a.key}"></i>${a.name} · ${einsVon(a.p)} · ${zaehl(a.key)} gesammelt</span>`).join('') + '<span class="ve-chip">Leuchtende Pilze im Wald: fünffache Chance</span>' });
  const stufen = [1, 2, 3, 4, 5, 6];
  if (richtung === 'ab') stufen.reverse();
  const abschnitte = [];
  for (const st of stufen) {
    const arten = PILZE.filter((p) => p.selten === st).filter((p) => {
      if (filter === 'alle') return true;
      if (filter === 'offen') return !s.funde[p.id];
      return s.funde[p.id] && p.ess === filter;
    });
    if (!arten.length) continue;
    const alle = PILZE.filter((p) => p.selten === st);
    const anz = alle.filter((p) => s.funde[p.id]).length;
    const sel = SELTENHEIT[st];
    const raster = h('div', { class: 'atlas-raster' });
    raster.innerHTML = arten.map((p) => (s.funde[p.id] ? karteHTML(p.id, s.funde[p.id], { ohneRueckseite: true }) : leereKarteHTML(p.id))).join('');
    raster.querySelectorAll('.karte').forEach((el) => {
      el.classList.add('statisch');
      if (el.classList.contains('leer')) {
        el.addEventListener('click', () => { Sound.klick(); el.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], { duration: 260 }); });
        return;
      }
      kartenBedienung(el, () => kartenLupe(el.dataset.id, zumLexikon));
    });
    abschnitte.push(h('section', { class: 'atlas-stufe', style: `--selc:${sel.farbe}` }, [
      h('h3', { html: `<span class="stufen-punkte">${'<i></i>'.repeat(st)}</span>${sel.name} <small>${anz}/${alle.length}</small>` }),
      raster,
    ]));
  }
  container.replaceChildren(kopf, chips, legende, ...abschnitte);
}

// ---------- Bedienung der Atlaskarten ----------
// Maus: Drüberfahren vergrössert und rendert die Karte voll, Bewegen lässt sie schimmern, Klick öffnet die Lupe.
// Touch: erster Tipp vergrössert, Ziehen lässt schimmern, zweiter Tipp öffnet die Lupe, Tipp daneben schliesst.
let aktiveKarte = null;
function aktivieren(el) {
  if (aktiveKarte && aktiveKarte !== el) aktiveKarte.classList.remove('aktiv');
  aktiveKarte = el;
  const r = el.getBoundingClientRect();
  const ziel = Math.min(380, innerWidth * 0.78, (innerHeight - 140) / 1.4);
  const zoom = Math.max(1.15, Math.min(2.2, ziel / r.width));
  el.style.setProperty('--zoom', zoom.toFixed(3));
  // Ursprung so wählen, dass die vergrösserte Karte im Bild bleibt
  const ox = r.left < innerWidth * 0.25 ? 0 : r.right > innerWidth * 0.75 ? 100 : 50;
  const oy = r.top < innerHeight * 0.3 ? 0 : r.bottom > innerHeight * 0.75 ? 100 : 50;
  el.style.transformOrigin = `${ox}% ${oy}%`;
  el.classList.add('aktiv');
}
function deaktivieren(el) { el.classList.remove('aktiv'); if (aktiveKarte === el) aktiveKarte = null; }
document.addEventListener('pointerdown', (e) => { if (aktiveKarte && !aktiveKarte.contains(e.target)) deaktivieren(aktiveKarte); }, true);
document.addEventListener('scroll', () => { if (aktiveKarte && matchMedia('(pointer: coarse)').matches) deaktivieren(aktiveKarte); }, { capture: true, passive: true });

function kartenBedienung(el, oeffnen) {
  bindeNeigung(el, { maxNeigung: 14 });
  let touch = false, warAktiv = false, gezogen = false, sx = 0, sy = 0;
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') aktivieren(el); });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') deaktivieren(el); });
  el.addEventListener('pointerdown', (e) => {
    touch = e.pointerType !== 'mouse';
    warAktiv = el.classList.contains('aktiv');
    gezogen = false; sx = e.clientX; sy = e.clientY;
    if (touch && !warAktiv) aktivieren(el);
  });
  el.addEventListener('pointermove', (e) => { if (touch && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) gezogen = true; });
  el.addEventListener('click', () => {
    if (touch && (!warAktiv || gezogen)) return;
    deaktivieren(el);
    oeffnen();
  });
}

export function kartenLupe(id, zumLexikon) {
  const s = S();
  const p = PILZ[id];
  const e = s.funde[id];
  Sound.oeffnen();
  const varianten = h('div', { class: 'lupe-var' });
  const platz = h('div', { class: 'lupe-karte' });
  const status = h('p', { class: 'lupe-status' });
  const zeige = (aus) => {
    const hat = e.aus?.[aus] > 0;
    const el = karteElement(id, e, { drehbar: hat, maxNeigung: 18, aus, gesperrt: !hat, groesse: grosseKarte(90) });
    platz.replaceChildren(el);
    const a = AUSFUEHRUNGEN.find((x) => x.key === aus);
    status.innerHTML = hat ? `<b>${a.name}</b> – du hast sie ${e.aus[aus]}×.` : `<b>${a.name}</b> – noch nicht gefunden. Chance pro Fund: ${einsVon(a.p)}.`;
    varianten.querySelectorAll('.aus-chip').forEach((b) => b.classList.toggle('an', b.dataset.aus === aus));
    if (hat && aus !== 'normal') Sound.holo(aus); else Sound.klick();
  };
  varianten.append(...AUSFUEHRUNGEN.map((a) => {
    const n = e.aus?.[a.key] || 0;
    return h('button', { class: `aus-chip aus-${a.key}${n ? ' hat' : ' fehlt'}`, 'data-aus': a.key, html: `<i class="pip p-${a.key}"></i><span>${a.name}</span><b>${n ? '×' + n : '🔒'}</b>`, onclick: () => zeige(a.key) });
  }));
  const anzahlAus = AUSFUEHRUNGEN.filter((a) => e.aus?.[a.key] > 0).length;
  const quote = Math.round((e.richtig / Math.max(1, e.n)) * 100);
  const info = h('div', { class: 'lupe-info', html: `<h3>${esc(p.name)}</h3><p class="leise"><i>${esc(p.latein)}</i> · ${esc(p.familie)}</p>
    <div class="lupe-werte"><div><b>${e.n}</b><span>Funde</span></div><div><b>${quote}%</b><span>richtig bestimmt</span></div><div><b>${anzahlAus}/${AUSFUEHRUNGEN.length}</b><span>Ausführungen</span></div></div>
    <p>${esc(p.info)}</p>` });
  zeige(besteAus(e));
  const d = dialog(h('div', { class: 'lupe' }, [h('div', {}, [platz]), h('div', {}, [info, h('h4', { text: 'Ausführungen' }), varianten, status, h('button', { class: 'btn haupt', text: 'Im Lexikon lesen', onclick: () => { d.zu(); zumLexikon(id); } })])]), { klasse: 'dlg-lupe' });
}

export { ESS };
