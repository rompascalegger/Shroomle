// Lexikon: ausführliche Steckbriefe aller entdeckten Pilze.
import { PILZE, PILZ, SELTENHEIT, ESS, LEBENSRAUM, MONATE, inSaison } from '../pilze.js';
import { pilzBild } from '../pilzart.js';
import { S } from '../state.js';
import { monat } from '../regeln.js';
import { esc, essIcon, sterneHTML, AUS } from '../karte.js';
import { h } from './dom.js';
import { Sound } from '../audio.js';

let auswahl = null;
let suche = '';

export function lexikonZeigen(container, id = null) {
  const s = S();
  if (id) auswahl = id;
  const bekannte = PILZE.filter((p) => s.funde[p.id]);
  if (!auswahl || !s.funde[auswahl]) auswahl = bekannte[0]?.id || null;

  const liste = h('div', { class: 'lex-liste' });
  const sucheEl = h('input', { class: 'lex-suche', type: 'search', placeholder: 'Suchen …', value: suche, oninput: (e) => { suche = e.target.value; zeichneListe(); } });
  const ul = h('ul');
  const zeichneListe = () => {
    const q = suche.trim().toLowerCase();
    ul.replaceChildren(...PILZE.filter((p) => !q || (s.funde[p.id] && (p.name.toLowerCase().includes(q) || p.latein.toLowerCase().includes(q)))).map((p) => {
      const bek = !!s.funde[p.id];
      return h('li', {}, h('button', {
        class: 'lex-eintrag' + (p.id === auswahl ? ' an' : '') + (bek ? '' : ' gesperrt'),
        html: bek ? `<span class="lex-ess" style="color:${ESS[p.ess].farbe}">${essIcon(p.ess)}</span><span>${esc(p.name)}</span><small>${p.nr}</small>` : `<span class="lex-ess">?</span><span>Unentdeckt</span><small>${p.nr}</small>`,
        disabled: !bek,
        onclick: () => { auswahl = p.id; Sound.klick(); lexikonZeigen(container); },
      }));
    }));
  };
  zeichneListe();
  liste.append(h('h2', { text: 'Lexikon' }), h('p', { class: 'leise', text: `${bekannte.length} von ${PILZE.length} Steckbriefen` }), sucheEl, ul);

  const detail = h('div', { class: 'lex-detail' });
  if (!auswahl) {
    detail.innerHTML = '<div class="lex-leer"><h3>Noch leer</h3><p>Bestimme deinen ersten Pilz im Wald – dann erscheint hier sein Steckbrief.</p></div>';
  } else {
    const p = PILZ[auswahl];
    const e = s.funde[p.id];
    const sel = SELTENHEIT[p.selten];
    const ess = ESS[p.ess];
    const m = monat();
    const kal = MONATE.map((mn, i) => `<span class="${inSaison({ monate: p.monate }, i + 1) ? 'an' : ''}${i + 1 === m ? ' jetzt' : ''}">${mn[0]}</span>`).join('');
    const doppel = p.doppel.map((d) => (s.funde[d] ? `<button class="doppel" data-id="${d}" style="--wc:${ESS[PILZ[d].ess].farbe}">${essIcon(PILZ[d].ess)} ${esc(PILZ[d].name)}</button>` : '<span class="doppel gesperrt">??? (noch nicht entdeckt)</span>')).join('');
    detail.innerHTML = `
      <div class="lex-kopf">
        <div class="lex-bild">${pilzBild(p, { g: 1, seed: 21, laub: false }).svg}</div>
        <div>
          <div class="lex-nr">Nr. ${p.nr} · ${esc(p.familie)}</div>
          <h2>${esc(p.name)}</h2>
          <p class="lex-latein">${esc(p.latein)}</p>
          <div class="lex-badges">
            <span class="badge-ess" style="--wc:${ess.farbe}">${essIcon(p.ess)} ${ess.name}</span>
            ${p.ess === 'e' ? `<span class="badge-wert">Speisewert ${sterneHTML(p.wert)}</span>` : ''}
            ${p.gegart ? '<span class="badge-warn">nur gut gegart</span>' : ''}
            <span class="badge-sel" style="--selc:${sel.farbe}">${sel.name}</span>
          </div>
        </div>
      </div>
      <div class="lex-raster">
        <section><h4>Merkmale</h4><ul>${p.merkmale.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section><h4>${p.ess === 'e' ? 'Verzehr' : 'Wirkung'}</h4><p>${p.ess === 'e' && p.gift === '—' ? `Guter Speisepilz${p.gegart ? ', nur gut durchgegart' : ''}.` : esc(p.gift)}</p></section>
        <section><h4>Verwechslungsgefahr</h4><p>${esc(p.hinweis)}</p><div class="doppel-liste">${doppel || '<span class="leise">Kaum zu verwechseln.</span>'}</div></section>
        <section><h4>Steckbrief</h4><dl>
          <dt>Grösse</dt><dd>${esc(p.groesse)}</dd>
          <dt>Geruch</dt><dd>${esc(p.geruch)}</dd>
          <dt>Sporenpulver</dt><dd>${esc(p.sporen)}</dd>
          <dt>Schnitt</dt><dd>${esc(p.schnitt)}</dd>
          <dt>Lebensraum</dt><dd>${p.lr.map((l) => LEBENSRAUM[l]).join(', ')}</dd>
        </dl></section>
        <section><h4>Saison</h4><div class="kalender">${kal}</div></section>
        <section><h4>Wissenswert</h4><p>${esc(p.info)}</p></section>
        <section class="lex-eigen"><h4>Deine Funde</h4><p><b>${e.n}</b> gefunden · <b>${e.richtig}</b> richtig bestimmt · <b>${e.leuchtend}</b> leuchtend · Ausführungen: ${Object.entries(e.aus || {}).filter(([, v]) => v).map(([k, v]) => `${AUS[k].name} ×${v}`).join(', ')}</p></section>
      </div>
      <p class="hinweis-recht">Shroomle ist ein Lernspiel und ersetzt keine Pilzkontrolle. Iss nie einen Pilz, den eine Fachperson nicht geprüft hat.</p>`;
    detail.querySelectorAll('.doppel[data-id]').forEach((b) => b.addEventListener('click', () => { auswahl = b.dataset.id; Sound.klick(); lexikonZeigen(container); }));
  }
  container.replaceChildren(h('div', { class: 'lexikon' }, [liste, detail]));
}
