// Spielablauf: Kopfleiste, Belohnungen, Aufträge, Funde. Verbindet Wald, Dialoge und Spielstand.
import { PILZE, PILZ, SELTENHEIT } from './pilze.js';
import { S, speichern } from './state.js';
import { xpGeben, xpFuer, rang, mondPfad, auftragsFortschritt, auftraegeAuffuellen, korbPlatz, GEBIETE, mondInfo } from './regeln.js';
import { Sound } from './audio.js';
import { korbAnzeigen } from './wald.js';
import { h, meldung, schwebeText, sporenWolke, fliege, zahlHochzaehlen } from './ui/dom.js';
import { ausWuerfeln, AUS } from './karte.js';
import { zeremonie } from './ui/zeremonie.js';

let hud = {};
let angezeigteSporen = 0;

export const SPOREN_ICON = '<svg viewBox="0 0 20 20" class="sporen-ico" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="#ffe08a"/><circle cx="10" cy="10" r="9" fill="none" stroke="#ffe08a" stroke-opacity=".35" stroke-width="1.5"/><circle cx="8" cy="8" r="2" fill="#fff"/></svg>';

export function hudInit(el) {
  hud = {
    sporen: el.querySelector('.hud-sporen b'),
    sporenBox: el.querySelector('.hud-sporen'),
    level: el.querySelector('.hud-level b'),
    rang: el.querySelector('.hud-rang'),
    xp: el.querySelector('.hud-xp i'),
    ring: el.querySelector('.hud-level'),
    serie: el.querySelector('.hud-serie'),
    serieZahl: el.querySelector('.hud-serie b'),
    atlas: el.querySelector('[data-nav="atlas"] .badge'),
    inventar: el.querySelector('[data-nav="inventar"] .badge'),
    mond: el.querySelector('.hud-mond'),
    gebiet: el.querySelector('.hud-gebiet span'),
    auftraege: document.querySelector('.auftraege-liste'),
  };
  angezeigteSporen = S().sporen;
  hud.sporen.textContent = angezeigteSporen.toLocaleString('de-CH');
}

export function hudAktualisieren() {
  const s = S();
  if (angezeigteSporen !== s.sporen) { zahlHochzaehlen(hud.sporen, angezeigteSporen, s.sporen); angezeigteSporen = s.sporen; }
  hud.level.textContent = s.level;
  hud.rang.textContent = rang(s.level);
  const anteil = s.xp / xpFuer(s.level);
  hud.xp.style.width = (anteil * 100).toFixed(1) + '%';
  hud.ring.style.setProperty('--xp', anteil.toFixed(3));
  hud.serieZahl.textContent = s.serie;
  hud.serie.classList.toggle('an', s.serie >= 2);
  hud.serie.classList.toggle('heiss', s.serie >= 8);
  hud.serie.classList.toggle('lodernd', s.serie >= 15);
  const gefunden = Object.keys(s.funde).length;
  hud.atlas.textContent = `${gefunden}/${PILZE.length}`;
  const inv = (s.inventar || []).length;
  hud.inventar.textContent = inv;
  hud.inventar.classList.toggle('leer', !inv);
  const m = mondInfo();
  hud.mond.dataset.tip = m.name + (m.bonus ? ' – ' + m.bonus : '');
  hud.mond.innerHTML = `<svg viewBox="-12 -12 24 24"><circle r="11" fill="#2a3048"/>${m.neu ? '' : `<path d="${mondPfad(m.p, 11)}" fill="#f4f0dc"/>`}</svg>`;
  hud.gebiet.textContent = GEBIETE[s.gebiet].kurz;
  korbAnzeigen(s.korb.length, korbPlatz(), s.korb);
  auftraegeZeigen();
  speichern();
}

export function sporenGeben(menge, von = null) {
  if (!menge) return;
  const s = S();
  s.sporen += menge;
  if (von) {
    const n = Math.min(10, 3 + Math.floor(menge / 15));
    for (let i = 0; i < n; i++) setTimeout(() => { fliege(von, hud.sporenBox, SPOREN_ICON, { dauer: 650 + i * 40, klasse: 'sporen-flug' }).then(() => { hud.sporenBox.classList.remove('puls'); void hud.sporenBox.offsetWidth; hud.sporenBox.classList.add('puls'); Sound.sporen(1); }); }, i * 55);
    setTimeout(hudAktualisieren, 600);
  } else hudAktualisieren();
}

export function erfahrung(menge) {
  const auf = xpGeben(menge);
  hudAktualisieren();
  if (auf) {
    const s = S();
    Sound.levelUp();
    const frei = Object.entries(GEBIETE).find(([, g]) => g.level === s.level);
    zeremonie({
      titel: `Stufe ${s.level}`, unter: rang(s.level), klasse: 'levelup',
      text: frei ? `Neues Gebiet freigeschaltet: <b>${frei[1].name}</b>` : 'Du kennst den Wald jetzt ein bisschen besser.',
    });
    sporenGeben(25 + s.level * 10);
  }
}

// Funde: würfelt die Ausführung (Leuchtende Pilze: fünffache Chance) und meldet, ob Art oder Ausführung neu sind
export function fundEintragen(p, { richtig, leuchtend }) {
  const s = S();
  const alt = s.funde[p.id];
  const e = alt || { n: 0, richtig: 0, falsch: 0, leuchtend: 0, erst: Date.now(), aus: {} };
  e.aus = e.aus || { normal: e.n };
  const aus = ausWuerfeln(leuchtend ? 5 : 1);
  const neueAus = !e.aus[aus];
  e.aus[aus] = (e.aus[aus] || 0) + 1;
  e.n++;
  if (richtig) e.richtig++; else e.falsch++;
  if (leuchtend) e.leuchtend++;
  s.funde[p.id] = e;
  return { neu: !alt, aus, ausInfo: AUS[aus], neueAus: neueAus && aus !== 'normal', eintrag: e };
}

export function ereignis(typ, wert = 1) {
  const fertig = auftragsFortschritt(typ, wert);
  for (const a of fertig) {
    setTimeout(() => {
      Sound.quest();
      meldung(`<b>Auftrag erfüllt!</b> ${a.text} <span class="gold">+${a.belohnung}</span>`, 'gut');
      a.abgeholt = true;
      sporenGeben(a.belohnung, hud.auftraege.getBoundingClientRect());
      erfahrung(Math.round(a.belohnung * 0.5));
      setTimeout(() => { auftraegeAuffuellen(); hudAktualisieren(); }, 1600);
    }, 700);
  }
  if (fertig.length) auftraegeZeigen();
}

function auftraegeZeigen() {
  const s = S();
  if (!hud.auftraege) return;
  hud.auftraege.replaceChildren(...s.auftraege.map((a) => h('li', { class: a.fertig ? 'fertig' : '' }, [
    h('span', { class: 'a-text', text: a.text }),
    h('span', { class: 'a-balken' }, [h('i', { style: `width:${(a.stand / a.n) * 100}%` })]),
    h('span', { class: 'a-lohn', html: `${a.stand}/${a.n} · ${SPOREN_ICON}${a.belohnung}` }),
  ])));
}

export function belohnungsEffekt(rect, text, klasse = '') {
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  schwebeText(x, y - 20, text, klasse);
  sporenWolke(x, y);
}

export { SELTENHEIT, PILZ };
