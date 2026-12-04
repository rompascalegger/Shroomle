// Pilzatlas: alle Karten, nach realer Häufigkeit geordnet. Kartengrösse = Seltenheit.
import { PILZE, PILZ, SELTENHEIT, ESS } from '../pilze.js';
import { S } from '../state.js';
import { karteHTML, leereKarteHTML, karteElement, bindeNeigung, esc, veredelung, naechsteVeredelung, VEREDELUNG } from '../karte.js';
import { h, dialog } from './dom.js';
import { Sound } from '../audio.js';

let filter = 'alle';
let richtung = 'auf';

export function atlasZeigen(container, { zumLexikon }) {
  const s = S();
  const gefunden = PILZE.filter((p) => s.funde[p.id]);
  const leuchtend = gefunden.filter((p) => s.funde[p.id].leuchtend > 0).length;
  const kopf = h('div', { class: 'seite-kopf' }, [
    h('div', {}, [h('h2', { text: 'Pilzatlas' }), h('p', { class: 'leise', html: `${gefunden.length} von ${PILZE.length} Arten entdeckt · ${leuchtend} leuchtende Varianten · Kartengrösse = Seltenheit in der Natur` })]),
    h('div', { class: 'fortschritt-gross' }, [h('i', { style: `width:${(gefunden.length / PILZE.length) * 100}%` })]),
  ]);
  const chips = h('div', { class: 'chips' });
  const OPT = [['alle', 'Alle'], ['e', 'Essbar'], ['u', 'Ungeniessbar'], ['g', 'Giftig'], ['t', 'Tödlich'], ['offen', 'Unentdeckt']];
  for (const [k, l] of OPT) chips.append(h('button', { class: 'chip' + (filter === k ? ' an' : ''), text: l, onclick: () => { filter = k; Sound.klick(); atlasZeigen(container, { zumLexikon }); } }));
  chips.append(h('button', { class: 'chip', text: richtung === 'auf' ? 'Häufig → Selten' : 'Selten → Häufig', onclick: () => { richtung = richtung === 'auf' ? 'ab' : 'auf'; Sound.klick(); atlasZeigen(container, { zumLexikon }); } }));
  const legende = h('div', { class: 'legende', html: VEREDELUNG.slice(1).map((v) => `<span class="ve-chip ve-${v.key}">${v.name} ab ${v.ab} Funden</span>`).join('') + '<span class="ve-chip leuchtend">Leuchtend: seltene Glühvariante</span>' });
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
    raster.innerHTML = arten.map((p) => (s.funde[p.id] ? karteHTML(p.id, s.funde[p.id]) : leereKarteHTML(p.id))).join('');
    raster.querySelectorAll('.karte').forEach((el) => {
      if (!el.classList.contains('leer')) bindeNeigung(el, { maxNeigung: 12 });
      el.addEventListener('click', () => { if (el.classList.contains('leer')) { Sound.klick(); el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 260 }); return; } kartenLupe(el.dataset.id, zumLexikon); });
    });
    abschnitte.push(h('section', { class: 'atlas-stufe', style: `--selc:${sel.farbe}` }, [
      h('h3', { html: `<span class="stufen-punkte">${'<i></i>'.repeat(st)}</span>${sel.name} <small>${anz}/${alle.length}</small>` }),
      raster,
    ]));
  }
  container.replaceChildren(kopf, chips, legende, ...abschnitte);
}

export function kartenLupe(id, zumLexikon) {
  const s = S();
  const p = PILZ[id];
  const e = s.funde[id];
  Sound.oeffnen();
  const varianten = h('div', { class: 'lupe-var' });
  const platz = h('div', { class: 'lupe-karte' });
  const zeige = (leuchtend) => {
    const el = karteElement(id, e, { drehbar: true, maxNeigung: 18, leuchtend, groesse: Math.min(320, innerWidth * 0.8) });
    platz.replaceChildren(el);
  };
  zeige(false);
  if (e.leuchtend > 0) {
    varianten.append(h('button', { class: 'chip an', text: 'Normal', onclick: (ev) => { varianten.querySelectorAll('.chip').forEach((b) => b.classList.remove('an')); ev.target.classList.add('an'); zeige(false); } }),
      h('button', { class: 'chip', text: `Leuchtend ×${e.leuchtend}`, onclick: (ev) => { varianten.querySelectorAll('.chip').forEach((b) => b.classList.remove('an')); ev.target.classList.add('an'); zeige(true); Sound.leuchtend(); } }));
  }
  const ve = veredelung(e.n), nv = naechsteVeredelung(e.n);
  const quote = Math.round((e.richtig / Math.max(1, e.n)) * 100);
  const info = h('div', { class: 'lupe-info', html: `<h3>${esc(p.name)}</h3><p class="leise"><i>${esc(p.latein)}</i> · ${esc(p.familie)}</p>
    <div class="lupe-werte"><div><b>${e.n}</b><span>Funde</span></div><div><b>${quote}%</b><span>richtig bestimmt</span></div><div><b>${ve.name}</b><span>${nv ? `noch ${nv.ab - e.n} bis ${nv.name}` : 'höchste Stufe'}</span></div></div>
    <p>${esc(p.info)}</p><p class="leise">Karte antippen zum Umdrehen.</p>` });
  const d = dialog(h('div', { class: 'lupe' }, [h('div', {}, [platz, varianten]), h('div', {}, [info, h('button', { class: 'btn haupt', text: 'Im Lexikon lesen', onclick: () => { d.zu(); zumLexikon(id); } })])]), { klasse: 'dlg-lupe' });
}

export { ESS };
