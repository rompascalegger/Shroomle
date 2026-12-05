// Ausrüstung kaufen, Gebiet wechseln, Einstellungen, Kochen am Lagerfeuer.
import { PILZ } from '../pilze.js';
import { S, zuruecksetzen } from '../state.js';
import { AUSRUESTUNG, preis, stufe, kaufen, GEBIETE, kochen, korbPlatz, mondInfo, genussWerte } from '../regeln.js';
import { Sound, einstellen } from '../audio.js';
import { gebietSetzen } from '../wald.js';
import { pilzBild } from '../pilzart.js';
import { h, dialog, meldung, sporenWolke, fliege } from './dom.js';
import { gerichtSVG } from './inventar.js';
import { HINWEIS_KURZ, hinweisLink } from './hinweis.js';
import { esc } from '../karte.js';
import { hudAktualisieren, sporenGeben, erfahrung, ereignis, SPOREN_ICON } from '../spiel.js';

const ICONS = {
  korb: '<svg viewBox="0 0 40 40"><path d="M8 16c0-10 24-10 24 0" stroke="#c48a4a" stroke-width="3" fill="none"/><path d="M5 16h30l-4 18H9Z" fill="#8a5a2a"/><path d="M6 21h28M7 26h26M8 31h24" stroke="#5e3a18" stroke-width="1.6"/></svg>',
  laterne: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="14" fill="#ffd27a" opacity=".25"/><path d="M14 12h12l2 4v14l-2 4H14l-2-4V16Z" fill="#3a2a1a"/><rect x="15" y="16" width="10" height="14" rx="2" fill="#ffd27a"/><path d="M17 8h6v4h-6ZM20 4v4" stroke="#3a2a1a" stroke-width="2" fill="none"/></svg>',
  moos: '<svg viewBox="0 0 40 40"><path d="M4 32C6 20 14 18 20 22c4-8 14-6 16 10Z" fill="#4f7a2e"/><circle cx="12" cy="26" r="2" fill="#8fbf4a"/><circle cx="26" cy="24" r="2" fill="#8fbf4a"/><circle cx="20" cy="28" r="1.6" fill="#8fbf4a"/></svg>',
  myzel: '<svg viewBox="0 0 40 40"><path d="M20 20L6 10M20 20l14-8M20 20L8 32M20 20l12 12M20 20v-14M20 20l-14 4M20 20l14 6" stroke="#efe6d0" stroke-width="1.4" fill="none" opacity=".85"/><circle cx="20" cy="20" r="3" fill="#efe6d0"/></svg>',
};

let auswahlGebiet = null;

export function ausruestungZeigen(container) {
  const s = S();
  if (!auswahlGebiet || s.level < GEBIETE[auswahlGebiet].level) auswahlGebiet = s.gebiet;
  const karte = (k, gebiet) => {
    const a = AUSRUESTUNG[k];
    const st = stufe(k, gebiet);
    const voll = st >= a.max;
    const pr = preis(k, gebiet);
    return h('div', { class: 'ausr' + (voll ? ' voll' : '') }, [
      h('div', { class: 'ausr-icon', html: ICONS[a.icon] }),
      h('div', { class: 'ausr-text', html: `<b>${a.name}</b><span>${a.text}</span><span class="stufen">${'●'.repeat(st)}${'○'.repeat(a.max - st)}</span>` }),
      h('button', { class: 'btn haupt', disabled: voll || s.sporen < pr, html: voll ? 'Maximal' : `${SPOREN_ICON} ${pr}`, onclick: (e) => {
        if (!kaufen(k, gebiet)) return;
        Sound.quest();
        const r = e.currentTarget.getBoundingClientRect();
        sporenWolke(r.left + r.width / 2, r.top + r.height / 2);
        hudAktualisieren();
        ausruestungZeigen(container);
      } }),
    ]);
  };
  const kurzStufen = (gk) => ['laterne', 'moos', 'myzel'].map((k) => `<i data-tip="${AUSRUESTUNG[k].name}">${{ laterne: '🏮', moos: '🌿', myzel: '🕸' }[k]}${stufe(k, gk)}</i>`).join('');
  const gebiete = Object.entries(GEBIETE).map(([k, g]) => {
    const frei = s.level >= g.level;
    return h('button', { class: 'gebiet-karte g-' + k + (s.gebiet === k ? ' an' : '') + (frei ? '' : ' zu'), disabled: !frei, html: `<b>${g.name}</b><span>${frei ? g.text : `Ab Stufe ${g.level}`}</span>${frei ? `<span class="gebiet-ausr">${kurzStufen(k)}</span>` : ''}${s.gebiet === k ? '<em class="hier">Du bist hier</em>' : ''}`, onclick: () => {
      if (!frei || s.gebiet === k) return;
      s.gebiet = k; auswahlGebiet = k; Sound.rascheln(2); gebietSetzen(k); hudAktualisieren(); meldung(`Du wanderst in den <b>${g.name}</b>.`); ausruestungZeigen(container);
    } });
  });
  const wahl = h('div', { class: 'chips' }, Object.entries(GEBIETE).filter(([, g]) => s.level >= g.level).map(([k, g]) => h('button', {
    class: 'chip' + (k === auswahlGebiet ? ' an' : ''), text: g.kurz + (k === s.gebiet ? ' (hier)' : ''),
    onclick: () => { auswahlGebiet = k; Sound.klick(); ausruestungZeigen(container); },
  })));
  const m = mondInfo();
  container.replaceChildren(
    h('div', { class: 'seite-kopf' }, [h('div', {}, [h('h2', { text: 'Ausrüstung & Gebiete' }), h('p', { class: 'leise', html: `Heute: <b>${m.name}</b>${m.bonus ? ' – ' + m.bonus : ''}` })])]),
    h('h3', { text: 'Gebiete' }), h('div', { class: 'gebiete' }, gebiete),
    h('h3', { text: 'Persönliche Ausrüstung' }), h('div', { class: 'ausr-liste' }, [karte('korb', auswahlGebiet)]),
    h('h3', { html: `Ausrüstung im Gebiet <span class="gold">${GEBIETE[auswahlGebiet].name}</span>` }),
    h('p', { class: 'leise', text: 'Laterne, Moospolster und Myzelnetz wirken nur in dem Gebiet, in das du sie kaufst. In höheren Gebieten kosten sie etwas mehr.' }),
    wahl,
    h('div', { class: 'ausr-liste' }, ['laterne', 'moos', 'myzel'].map((k) => karte(k, auswahlGebiet))),
  );
}

export function einstellungen() {
  const s = S();
  const e = s.einst;
  const anwenden = () => { einstellen(e); hudAktualisieren(); };
  const regler = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(e.volumen), oninput: (ev) => { e.volumen = +ev.target.value; anwenden(); } });
  const schalter = (label, key, invert = false) => h('label', { class: 'schalter' }, [h('input', { type: 'checkbox', checked: invert ? !e[key] : e[key], onchange: (ev) => { e[key] = invert ? !ev.target.checked : ev.target.checked; anwenden(); } }), h('span', { text: label })]);
  dialog(h('div', { class: 'einst' }, [
    h('h2', { text: 'Einstellungen' }),
    h('label', { class: 'reihe' }, [h('span', { text: 'Lautstärke' }), regler]),
    schalter('Ton an', 'aus', true), schalter('Waldgeräusche & Eulen', 'atmo'), schalter('Spieluhr-Musik', 'musik'),
    h('h3', { text: 'Statistik' }),
    h('p', { class: 'leise', html: `Richtig bestimmt: <b>${s.stats.richtig}</b> · Falsch: <b>${s.stats.falsch}</b> · Beste Serie: <b>${s.besteSerie}</b><br>Tödliche Pilze erkannt: <b>${s.stats.toedlichErkannt}</b> · Gekocht: <b>${s.stats.gekocht}</b> · Eulen gesehen: <b>${s.stats.eulen}</b>` }),
    h('button', { class: 'btn gefahr', text: 'Spielstand löschen', onclick: () => { if (confirm('Wirklich den ganzen Spielstand löschen?')) { zuruecksetzen(); location.reload(); } } }),
    h('p', { class: 'hinweis-recht', text: HINWEIS_KURZ }),
    hinweisLink(),
  ]), { klasse: 'dlg-einst' });
}

export function lagerfeuer() {
  const s = S();
  Sound.korb();
  const korb = s.korb;
  const liste = h('div', { class: 'korb-liste' }, korb.length ? korb.map((id) => h('div', { class: 'korb-pilz', 'data-tip': PILZ[id].name, html: pilzBild(PILZ[id], { g: 1, seed: 4, laub: false }).svg })) : [h('p', { class: 'leise', text: 'Der Korb ist leer. Lege Speisepilze hinein, indem du sie richtig als „Essbar“ bestimmst.' })]);
  const vorschau = korb.length ? kochen(korb) : null;
  const knopf = h('button', { class: 'btn haupt gross', disabled: korb.length < 3, html: korb.length < 3 ? `Mindestens 3 Pilze (${korb.length}/3)` : `🔥 Kochen: ${esc(vorschau.name)}`, onclick: () => {
    const erg = kochen(korb);
    knopf.disabled = true;
    pfanne.classList.add('brutzelt');
    Sound.brutzeln(2.4);
    setTimeout(() => {
      s.korb = [];
      s.gerichtZaehler = (s.gerichtZaehler || 0) + 1;
      s.inventar = s.inventar || [];
      s.inventar.unshift({ uid: s.gerichtZaehler, name: erg.name, sterne: erg.sterne, zutaten: [...korb], wert: erg.sporen, zeit: Date.now() });
      s.stats.gekocht++;
      s.stats.besteMahlzeit = Math.max(s.stats.besteMahlzeit, erg.sterne);
      ereignis('kochen'); ereignis('sterne', erg.sterne);
      const r = pfanne.getBoundingClientRect();
      sporenWolke(r.left + r.width / 2, r.top + r.height / 2, { n: 40, farben: ['#ffd27a', '#ff9a3a', '#fff'] });
      Sound.quest();
      ergebnis.innerHTML = `<div class="gericht"><div class="g-name">${esc(erg.name)}</div><div class="g-sterne">${'★'.repeat(erg.sterne)}<i>${'★'.repeat(5 - erg.sterne)}</i></div><div class="g-lohn">🎒 Im Inventar · Wert ${SPOREN_ICON} ${erg.sporen} · +${erg.xp} EP</div><p class="leise">Im Inventar kannst du es verkaufen oder geniessen: Geniessen gibt ${Math.round((genussWerte(erg.sterne).faktor - 1) * 100)} % mehr Sporen für ${genussWerte(erg.sterne).minuten} Minuten.</p></div>`;
      liste.replaceChildren();
      const ziel = document.querySelector('[data-nav="inventar"]');
      if (ziel) fliege(r, ziel, gerichtSVG(korb, erg.sterne), { dauer: 1000, klasse: 'gericht-flug' }).then(() => { ziel.classList.remove('puls'); void ziel.offsetWidth; ziel.classList.add('puls'); Sound.korb(); hudAktualisieren(); });
      erfahrung(erg.xp);
    }, 2400);
  } });
  const pfanne = h('div', { class: 'pfanne', html: `<svg viewBox="-80 -40 160 70"><ellipse cx="0" cy="10" rx="66" ry="16" fill="#1a1a1c"/><ellipse cx="0" cy="4" rx="60" ry="13" fill="#2e2e32"/><ellipse cx="0" cy="4" rx="52" ry="10" fill="#3a2a1a"/>${korb.slice(0, 8).map((_, i) => `<ellipse cx="${-36 + i * 10}" cy="${3 + (i % 2) * 3}" rx="7" ry="4" fill="#b08040"/>`).join('')}<rect x="58" y="0" width="34" height="6" rx="3" fill="#2a2a2e"/><g class="dampf"><path d="M-20,-6 q-6,-10 0,-20 q6,-10 0,-20" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/><path d="M10,-6 q-6,-10 0,-20 q6,-10 0,-20" stroke="#fff" stroke-opacity=".3" stroke-width="3" fill="none"/></g></svg>` });
  const ergebnis = h('div', { class: 'koch-ergebnis' });
  dialog(h('div', { class: 'kochen' }, [
    h('h2', { text: 'Am Lagerfeuer' }),
    h('p', { class: 'hinweis-recht', text: 'Nur im Spiel: Echte Pilze nie ohne Kontrolle durch eine Fachperson zubereiten.' }),
    h('p', { class: 'leise', text: `Korb: ${korb.length}/${korbPlatz()} · Das Gericht kommt ins Inventar. Edle Speisepilze und viele verschiedene Arten machen es wertvoller.` }),
    liste, pfanne, ergebnis, knopf,
  ]), { klasse: 'dlg-kochen' });
}
