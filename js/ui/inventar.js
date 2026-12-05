// Inventar: gekochte Gerichte aufbewahren, verkaufen oder geniessen (Genuss-Bonus auf Sporen).
import { PILZ } from '../pilze.js';
import { S } from '../state.js';
import { genussWerte, genussFaktor } from '../regeln.js';
import { Sound } from '../audio.js';
import { h, meldung, sporenWolke } from './dom.js';
import { esc } from '../karte.js';
import { hudAktualisieren, sporenGeben, SPOREN_ICON } from '../spiel.js';

const pilzFarbe = (id) => { const v = PILZ[id].v; return v.hut?.farbe?.[0] || v.farbe?.[0] || '#b08040'; };

// Ein Teller mit den Pilzen des Gerichts, Farben aus den Zutaten
export function gerichtSVG(zutaten, sterne = 3) {
  let stuecke = '';
  zutaten.slice(0, 10).forEach((id, i) => {
    const a = (i / Math.min(10, zutaten.length)) * Math.PI * 2 + 0.4, d = i % 2 ? 13 : 7;
    const x = Math.cos(a) * d * 1.6, y = Math.sin(a) * d * 0.55 - 2, f = pilzFarbe(id);
    stuecke += `<path d="M${(x - 7).toFixed(1)},${y.toFixed(1)} Q${x.toFixed(1)},${(y - 7).toFixed(1)} ${(x + 7).toFixed(1)},${y.toFixed(1)} Q${x.toFixed(1)},${(y + 2.5).toFixed(1)} ${(x - 7).toFixed(1)},${y.toFixed(1)}Z" fill="${f}" stroke="#2a1a0a" stroke-width=".6"/><path d="M${(x - 1.4).toFixed(1)},${(y + 0.5).toFixed(1)} l0,3 l2.8,0 l0,-3" fill="#efe2c8"/>`;
  });
  const kraeuter = Array.from({ length: 6 }, (_, i) => `<circle cx="${(-16 + i * 6.5).toFixed(1)}" cy="${(-6 + (i % 3) * 3).toFixed(1)}" r="1.1" fill="#5aa04a"/>`).join('');
  const dampf = sterne >= 3 ? '<g class="teller-dampf"><path d="M-8,-14 q-4,-6 0,-12 q4,-6 0,-12" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/><path d="M8,-14 q-4,-6 0,-12 q4,-6 0,-12" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/></g>' : '';
  return `<svg class="gericht-svg" viewBox="-40 -40 80 56" aria-hidden="true"><ellipse cx="0" cy="6" rx="36" ry="10" fill="#000" opacity=".35"/><ellipse cx="0" cy="2" rx="36" ry="12" fill="#e8e2d6"/><ellipse cx="0" cy="1" rx="28" ry="9" fill="#f6f2ea"/><ellipse cx="0" cy="1" rx="22" ry="7" fill="#d8b878" opacity=".55"/>${stuecke}${kraeuter}${dampf}</svg>`;
}

function restzeit(bis) {
  const s = Math.max(0, Math.round((bis - Date.now()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function inventarZeigen(container) {
  const s = S();
  s.inventar = s.inventar || [];
  const g = s.genuss && Date.now() < s.genuss.bis ? s.genuss : null;
  const kopf = h('div', { class: 'seite-kopf' }, [h('div', {}, [
    h('h2', { text: 'Inventar' }),
    h('p', { class: 'leise', html: `${s.inventar.length} ${s.inventar.length === 1 ? 'Gericht' : 'Gerichte'} · Verkaufen bringt Sporen, Geniessen gibt für einige Minuten mehr Sporen beim Bestimmen.` }),
  ])]);
  const genussBox = g ? h('div', { class: 'genuss-box', html: `🍲 <b>${esc(g.name)}</b> wirkt noch <b class="genuss-zeit">${restzeit(g.bis)}</b> · Sporen ×${g.faktor.toFixed(1).replace('.', ',')}` }) : null;
  const raster = h('div', { class: 'inventar-raster' });
  if (!s.inventar.length) raster.append(h('p', { class: 'leise leer-text', text: 'Noch keine Gerichte. Lege Speisepilze in den Korb und koche am Lagerfeuer.' }));
  for (const d of s.inventar) {
    const w = genussWerte(d.sterne);
    const arten = [...new Set(d.zutaten)];
    const karte = h('div', { class: 'gericht-karte' }, [
      h('div', { class: 'gk-bild', html: gerichtSVG(d.zutaten, d.sterne) }),
      h('div', { class: 'gk-name', text: d.name }),
      h('div', { class: 'gk-sterne', html: `${'★'.repeat(d.sterne)}<i>${'★'.repeat(5 - d.sterne)}</i>` }),
      h('div', { class: 'gk-zutaten', text: arten.map((id) => PILZ[id].name).join(', ') }),
      h('div', { class: 'gk-knoepfe' }, [
        h('button', { class: 'btn', html: `Verkaufen <span class="preis">${SPOREN_ICON}${d.wert}</span>`, onclick: (ev) => {
          s.inventar = s.inventar.filter((x) => x !== d);
          const r = ev.currentTarget.getBoundingClientRect();
          Sound.muenze();
          sporenGeben(d.wert, r);
          inventarZeigen(container);
        } }),
        h('button', { class: 'btn haupt', 'data-tip': `Sporen ×${w.faktor.toFixed(1).replace('.', ',')} für ${w.minuten} Minuten`, html: `Geniessen <small>+${Math.round((w.faktor - 1) * 100)} % · ${w.minuten} min</small>`, onclick: (ev) => {
          const aktiv = genussFaktor() > 1;
          s.inventar = s.inventar.filter((x) => x !== d);
          s.genuss = { name: d.name, faktor: w.faktor, bis: Date.now() + w.minuten * 60000 };
          const r = ev.currentTarget.getBoundingClientRect();
          sporenWolke(r.left + r.width / 2, r.top, { n: 30, farben: ['#ffd27a', '#ff9a3a', '#fff'] });
          Sound.brutzeln(0.6); Sound.quest();
          meldung(`<b>${esc(d.name)}</b> – lecker! Sporen ×${w.faktor.toFixed(1).replace('.', ',')} für ${w.minuten} Minuten.${aktiv ? ' Der vorherige Genuss wurde ersetzt.' : ''}`, 'gut');
          hudAktualisieren();
          inventarZeigen(container);
        } }),
      ]),
    ]);
    raster.append(karte);
  }
  container.replaceChildren(kopf, ...(genussBox ? [genussBox] : []), raster);
}

// Läuft jede Sekunde: Restzeit in Kopfleiste und Inventar
export function genussTick() {
  const s = S();
  const chip = document.querySelector('.hud-genuss');
  const g = s.genuss && Date.now() < s.genuss.bis ? s.genuss : null;
  if (!chip) return;
  chip.classList.toggle('an', !!g);
  if (g) {
    chip.querySelector('b').textContent = restzeit(g.bis);
    chip.dataset.tip = `${g.name}: Sporen ×${g.faktor.toFixed(1).replace('.', ',')}`;
    document.querySelectorAll('.genuss-zeit').forEach((el) => { el.textContent = restzeit(g.bis); });
  } else if (s.genuss) { s.genuss = null; meldung('Der Genuss-Bonus ist vorbei.'); }
}
