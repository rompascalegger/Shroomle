// Grosse Enthüllungen: neue Art, veredelte Karte, Stufenaufstieg. Strahlen und Kartendrehung wie beim Pack-Öffnen in Cardle.
import { h, sporenWolke } from './dom.js';
import { karteElement } from '../karte.js';
import { Sound } from '../audio.js';

const warteschlange = [];
let offen = false;

export function zeremonie(opts) {
  return new Promise((ok) => { warteschlange.push({ opts, ok }); naechste(); });
}

function naechste() {
  if (offen || !warteschlange.length) return;
  offen = true;
  const { opts, ok } = warteschlange.shift();
  const { titel, unter = '', text = '', karte = null, farbe = '#ffe08a', klasse = '', selten = 1 } = opts;
  const hg = h('div', { class: 'zer ' + klasse, style: `--zf:${farbe}` });
  const strahlen = h('div', { class: 'zer-strahlen' });
  const box = h('div', { class: 'zer-box' });
  let kartenEl = null;
  if (karte) {
    kartenEl = karteElement(karte.id, karte.eintrag, { verdeckt: true, maxNeigung: 18, leuchtend: karte.leuchtend, groesse: Math.min(300, innerWidth * 0.7) });
    box.append(h('div', { class: 'zer-karte' }, kartenEl));
  }
  box.append(h('div', { class: 'zer-titel', html: titel }), h('div', { class: 'zer-unter', html: unter }), h('div', { class: 'zer-text', html: text }), h('div', { class: 'zer-tipp', text: 'Tippen zum Fortfahren' }));
  hg.append(strahlen, box);
  document.getElementById('dlg-root').append(hg);
  requestAnimationFrame(() => hg.classList.add('an'));
  let bereit = false;
  setTimeout(() => {
    if (kartenEl) { kartenEl.classList.remove('gedreht'); Sound.karte(selten); }
    const r = (kartenEl || box).getBoundingClientRect();
    sporenWolke(r.left + r.width / 2, r.top + r.height / 2, { n: 20 + selten * 10, weite: 160 + selten * 30, farben: [farbe, '#fff', '#ffe9a0'] });
    hg.classList.add('offen');
  }, karte ? 650 : 150);
  setTimeout(() => { bereit = true; }, 900);
  let zuGemacht = false;
  const zu = () => {
    if (!bereit || zuGemacht) return;
    zuGemacht = true;
    document.removeEventListener('keydown', taste);
    hg.classList.remove('an');
    setTimeout(() => { hg.remove(); offen = false; ok(); naechste(); }, 320);
  };
  hg.addEventListener('click', (e) => { if (e.target.closest('.karte')) return; zu(); });
  function taste(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zu(); } }
  document.addEventListener('keydown', taste);
}
