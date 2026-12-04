// Bestimmen: Pilz vergrössern, untersuchen, einordnen – der Kern des Spiels.
import { PILZE, PILZ, ESS, SELTENHEIT } from '../pilze.js';
import { pilzBild, schnittBild, unterseiteBild } from '../pilzart.js';
import { S } from '../state.js';
import { bewerten, korbPlatz, HINWEIS_PREIS, GEBIETE } from '../regeln.js';
import { Sound } from '../audio.js';
import { pilzEntfernen } from '../wald.js';
import { h, dialog, meldung } from './dom.js';
import { essIcon, sterneHTML, esc, veredelung, naechsteVeredelung } from '../karte.js';
import { hudAktualisieren, sporenGeben, erfahrung, fundEintragen, ereignis, belohnungsEffekt, SPOREN_ICON } from '../spiel.js';
import { zeremonie } from './zeremonie.js';

const UNTEN_NAME = { lamellen: 'Lamellen', roehren: 'Röhren mit Poren', leisten: 'Leisten (keine echten Lamellen)', stacheln: 'Stacheln', glatt: 'Glatt bis runzelig' };
function unterseiteText(p) {
  const v = p.v;
  if (v.typ === 'porling') return 'Feine Poren an der Unterseite der Konsole';
  if (v.typ === 'morchel') return 'Wabenartige Gruben, Hut und Stiel hohl verbunden';
  if (v.typ === 'lorchel') return 'Hirnartige Windungen, keine Waben';
  if (v.typ === 'glucke') return 'Krause, flache Lappen';
  if (v.typ === 'bovist') return 'Keine Unterseite – eine geschlossene Kugel';
  if (v.typ === 'phallus') return 'Schleimiger Kopf auf schwammigem Stiel';
  if (v.typ === 'stachelbart') return 'Lange, hängende Stacheln';
  if (v.typ === 'ohr') return 'Glatte, geaderte Innenseite, gallertig';
  let t = UNTEN_NAME[v.unten.typ] || 'Lamellen';
  if (v.unten.gegabelt) t += ', mehrfach gegabelt';
  if (v.unten.entfernt) t += ', entfernt stehend';
  if (v.unten.dicht) t += ', sehr gedrängt';
  if (v.typ === 'trichter' || v.typ === 'seitling' || p.id === 'kahler-krempling') t += ', am Stiel herablaufend';
  return t;
}
function basisText(p) {
  const s = p.v.stiel;
  if (!s) return { 'bovist': 'Kein Stiel, nur ein Myzelstrang', 'phallus': 'Ein gallertiges „Hexenei“ als Scheide', 'morchel': 'Weisslicher, körniger, hohler Stiel', 'lorchel': 'Kurzer, gefurchter, weisslicher Stiel' }[p.v.typ] || 'Wächst direkt am Holz';
  const ring = s.ring ? ({ haengend: 'hängender Ring', manschette: 'Manschettenring', doppelt: 'dicker, beweglicher Ring' }[s.ring.typ] + (s.ring.gerieft ? ' (oben gerieft)' : '')) : 'kein Ring';
  const basis = { knolle: 'knollige Basis', gerandet: 'gerandete Knolle', warzenringe: 'Knolle mit warzigen Gürteln', scheide: 'häutige, sackartige Scheide (Volva)' }[s.basis] || 'Basis ohne Knolle';
  return `${basis}, ${ring}`;
}

export function bestimmen(pilz) {
  const s = S();
  const p = pilz.art;
  const kannPfluecken = pilz.g >= 0.4;
  const stadium = pilz.g >= 1 ? 'ausgewachsen' : pilz.g >= 0.6 ? 'fast ausgewachsen' : pilz.g >= 0.4 ? 'jung' : 'noch ganz klein';
  Sound.oeffnen();

  // ----- Bühne -----
  const { svg } = pilzBild(p, { g: pilz.g, seed: pilz.seed, detail: true });
  const pilzEl = h('div', { class: 'buehne-pilz' + (pilz.leuchtend ? ' leuchtend' : ''), html: svg });
  const einblick = h('div', { class: 'einblick' });
  const befunde = h('ul', { class: 'befunde' });
  const befundZeile = (icon, titel, text) => { const li = h('li', { html: `<b>${icon} ${titel}</b><span>${text}</span>` }); befunde.append(li); li.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); };
  const gemacht = new Set();
  const werkzeug = (key, icon, label, aktion) => h('button', {
    class: 'werkzeug', 'data-tip': label, html: `<span>${icon}</span><small>${label}</small>`,
    onclick: (e) => { const b = e.currentTarget; aktion(b); if (!gemacht.has(key)) { gemacht.add(key); b.classList.add('benutzt'); } },
  });
  const zeigeEinblick = (inhalt, klasse) => { einblick.className = 'einblick an ' + klasse; einblick.innerHTML = inhalt; };
  const werkzeuge = h('div', { class: 'werkzeuge' }, [
    werkzeug('laub', '🍂', 'Laub wegräumen', () => { if (pilzEl.classList.contains('freigelegt')) return; pilzEl.classList.add('freigelegt'); Sound.laubWeg(); befundZeile('🍂', 'Stielbasis', basisText(p)); }),
    werkzeug('lupe', '🔍', 'Unterseite', () => { Sound.lupe(); zeigeEinblick(unterseiteBild(p) + `<p>${unterseiteText(p)}</p>`, 'lupe'); if (!gemacht.has('lupe')) befundZeile('🔍', 'Unterseite', unterseiteText(p)); }),
    werkzeug('schnitt', '🔪', 'Anschneiden', () => { Sound.schneiden(); zeigeEinblick(schnittBild(p) + `<p>${esc(p.schnitt)}</p>`, 'schnitt'); requestAnimationFrame(() => setTimeout(() => einblick.classList.add('verfaerbt'), 250)); if (!gemacht.has('schnitt')) befundZeile('🔪', 'Schnitt', p.schnitt); }),
    werkzeug('riechen', '👃', 'Riechen', () => { Sound.riechen(); zeigeEinblick(`<div class="duft"><span>〰</span><span>〰</span><span>〰</span></div><p>${esc(p.geruch)}</p>`, 'riechen'); if (!gemacht.has('riechen')) befundZeile('👃', 'Geruch', p.geruch); }),
    werkzeug('sporen', '◌', 'Sporenabdruck', () => { Sound.lupe(); zeigeEinblick(`<div class="abdruck" style="--sp:${sporenFarbe(p.sporen)}"></div><p>Sporenpulver: ${esc(p.sporen)}</p>`, 'sporenabdruck'); if (!gemacht.has('sporen')) befundZeile('◌', 'Sporenpulver', p.sporen); }),
  ]);
  const buehne = h('div', { class: 'buehne' }, [h('div', { class: 'buehne-boden' }), pilzEl, einblick, werkzeuge]);
  einblick.addEventListener('click', () => einblick.classList.remove('an'));

  // ----- Seite -----
  const seite = h('div', { class: 'best-seite' });
  const kopf = h('div', { class: 'best-kopf', html: `<h3>Unbekannter Pilz</h3><p class="leise">${GEBIETE[s.gebiet].name} · ${stadium}${pilz.leuchtend ? ' · <b class="leucht-text">leuchtend!</b>' : ''}</p>` });
  const wahl = h('div', { class: 'wahl' }, ['e', 'u', 'g', 't'].map((k) => h('button', {
    class: 'wahl-btn w-' + k, style: `--wc:${ESS[k].farbe}`, html: `${essIcon(k)}<span>${ESS[k].name}</span>`,
    disabled: !kannPfluecken, onclick: () => antworten(k),
  })));
  const hinweisBtn = h('button', { class: 'btn leise-btn', html: `📖 Pilzbuch-Hinweis <span class="preis">${SPOREN_ICON}${HINWEIS_PREIS}</span>`, onclick: () => {
    if (s.sporen < HINWEIS_PREIS) { meldung('Nicht genug Sporen für einen Hinweis.', 'schlecht'); return; }
    s.sporen -= HINWEIS_PREIS; hudAktualisieren(); Sound.lupe();
    befundZeile('📖', 'Pilzbuch', esc(p.hinweis));
    hinweisBtn.disabled = true;
  } });
  const unten = h('div', { class: 'best-unten' }, [hinweisBtn, h('button', { class: 'btn leise-btn', text: 'Stehen lassen', onclick: () => d.zu() })]);
  seite.append(kopf, h('p', { class: 'best-tipp', html: 'Untersuche den Pilz mit den Werkzeugen. Die Stielbasis steckt oft im Laub!' }), befunde,
    h('div', { class: 'frage', text: kannPfluecken ? 'Wie schätzt du ihn ein?' : 'Noch zu klein – lass ihn wachsen.' }), wahl, unten);

  let nachSchliessen = null;
  const d = dialog(h('div', { class: 'best' }, [buehne, seite]), { klasse: 'dlg-best', onClose: () => nachSchliessen && nachSchliessen() });

  // ----- Antwort -----
  function antworten(k) {
    const kannteArt = !!s.funde[p.id];
    const erg = bewerten(k, p, { g: pilz.g, leuchtend: pilz.leuchtend, serie: s.serie });
    pilzEntfernen(pilz);
    Sound.pfluecken();
    const richtig = erg.urteil === 'richtig';
    s.serie = erg.serieNeu;
    s.besteSerie = Math.max(s.besteSerie, s.serie);
    if (richtig) s.stats.richtig++; else if (erg.urteil === 'falsch') s.stats.falsch++;
    const fund = fundEintragen(p, { richtig, leuchtend: pilz.leuchtend });
    // Korb
    let korbText = '';
    let korbFlug = false;
    if (k === 'e') {
      if (erg.vergiftet) {
        s.korb = [];
        korbText = '<div class="warnbox">☠ Ein Giftpilz im Korb verdirbt das ganze Gericht. Der Korb wurde geleert.</div>';
      } else if (s.korb.length < korbPlatz()) { s.korb.push(p.id); korbFlug = true; korbText = '<div class="okbox">In den Korb gelegt.</div>'; ereignis('korb'); }
      else korbText = '<div class="warnbox">Der Korb ist voll – koche zuerst am Lagerfeuer.</div>';
    }
    if (richtig || erg.urteil === 'fast') { ereignis('richtig'); if (p.ess === 'g' || p.ess === 't') ereignis('giftig'); if (p.ess === 't' && k === 't') { ereignis('toedlich'); s.stats.toedlichErkannt++; } }
    ereignis('serie', s.serie);
    if (p.selten >= 4) ereignis('selten');
    if (fund.neu) ereignis('neu');

    // Klang und Effekte
    const r = wahl.getBoundingClientRect();
    if (richtig) { Sound.richtig(s.serie); belohnungsEffekt(r, `+${erg.sporen}`, 'gut'); }
    else if (erg.urteil === 'fast') { Sound.knapp(); belohnungsEffekt(r, `+${erg.sporen}`, 'fast'); }
    else if (erg.vergiftet) Sound.gift(); else Sound.falsch();
    sporenGeben(erg.sporen, r);
    erfahrung(erg.xp);

    // Ergebnis anzeigen
    const titel = { richtig: 'Richtig!', fast: 'Fast!', falsch: erg.vergiftet ? 'Vorsicht – Giftpilz!' : 'Leider falsch' }[erg.urteil];
    const e = ESS[p.ess];
    const sel = SELTENHEIT[p.selten];
    const t = erg.teile;
    const zeilen = [`Grundwert ${sel.name}: ${t.basis}`];
    if (erg.faktor !== 1 && erg.faktor) zeilen.push(`Teilweise richtig ×${erg.faktor}`);
    if (t.serieMult > 1) zeilen.push(`Serie ${s.serie} ×${t.serieMult.toFixed(1).replace('.', ',')}`);
    if (t.praechtig !== 1) zeilen.push(t.praechtig > 1 ? 'Prächtiges Exemplar ×1,25' : 'Junges Exemplar ×0,7');
    if (t.giftBonus > 1) zeilen.push('Tödlichen Pilz erkannt ×1,5');
    if (t.leucht > 1) zeilen.push('Leuchtender Fund ×3');
    const ve = veredelung(fund.eintrag.n), nv = naechsteVeredelung(fund.eintrag.n);
    seite.innerHTML = '';
    seite.append(
      h('div', { class: `ergebnis e-${erg.urteil}`, html: `<div class="erg-titel">${titel}</div>
        <div class="erg-name"><b>${esc(p.name)}</b> <i>${esc(p.latein)}</i></div>
        <div class="erg-ess" style="--wc:${e.farbe}">${essIcon(p.ess)} ${e.name}${p.ess === 'e' ? ' ' + sterneHTML(p.wert) : ''}${p.gegart ? ' <small>nur gut gegart!</small>' : ''}</div>
        <p class="erg-hinweis">${esc(p.hinweis)}</p>
        ${p.ess === 'g' || p.ess === 't' ? `<p class="erg-gift">☠ ${esc(p.gift)}</p>` : ''}
        ${korbText}
        <div class="erg-lohn"><span class="gross">${SPOREN_ICON} +${erg.sporen}</span><span>+${erg.xp} EP</span></div>
        <div class="erg-teile">${zeilen.join(' · ')}</div>
        <div class="erg-fund">${fund.neu ? '<b class="neu">Neue Art für deinen Atlas!</b>' : `Fund Nr. ${fund.eintrag.n} · Karte: ${ve.name}${nv ? ` · noch ${nv.ab - fund.eintrag.n} bis ${nv.name}` : ''}`}</div>` }),
    );
    const weiter = h('button', { class: 'btn haupt', text: 'Weiter', onclick: () => d.zu() });
    nachSchliessen = abschliessen;
    // Kennerfrage: Art benennen (nur bei bekannten Arten)
    if (kannteArt && erg.urteil !== 'falsch') {
      const optionen = kennerOptionen(p);
      const box = h('div', { class: 'kenner' }, [h('div', { class: 'kenner-titel', html: `Kennerfrage: Welche Art ist es? <span class="preis">${SPOREN_ICON}+${10 + p.selten * 8}</span>` })]);
      const knoepfe = optionen.map((o) => h('button', { class: 'btn kenner-btn', text: PILZ[o].name, onclick: (ev) => {
        knoepfe.forEach((b) => { b.disabled = true; });
        if (o === p.id) { ev.currentTarget.classList.add('ok'); Sound.richtig(s.serie + 3); const bonus = 10 + p.selten * 8; sporenGeben(bonus, ev.currentTarget.getBoundingClientRect()); s.stats.artRichtig++; ereignis('art'); erfahrung(5); }
        else { ev.currentTarget.classList.add('nein'); knoepfe.find((b) => b.textContent === p.name)?.classList.add('ok'); Sound.knapp(); }
      } }));
      box.append(h('div', { class: 'kenner-knoepfe' }, knoepfe));
      seite.querySelector('.ergebnis').after(box);
    }
    seite.append(weiter);
    // Auflösung auf der Bühne: Laub weg, Name erscheint
    pilzEl.classList.add('freigelegt', 'geloest');
    hudAktualisieren();

    async function abschliessen() {
      if (korbFlug) Sound.korb();
      if (fund.neu) await zeremonie({ titel: 'Neue Art entdeckt!', unter: `${esc(p.name)} · <span style="color:${sel.farbe}">${sel.name}</span>`, text: `Nr. ${p.nr} von ${PILZE.length} im Pilzatlas`, karte: { id: p.id, eintrag: fund.eintrag, leuchtend: pilz.leuchtend }, farbe: sel.farbe, selten: p.selten, klasse: 'neu' });
      else if (fund.veredelt) await zeremonie({ titel: `${fund.veredelt.name}-Karte!`, unter: esc(p.name), text: `${fund.eintrag.n} Funde – deine Karte wurde veredelt.`, karte: { id: p.id, eintrag: fund.eintrag }, farbe: sel.farbe, selten: p.selten + 1, klasse: 'veredelt' });
      else if (pilz.leuchtend && (fund.eintrag.leuchtend === 1)) await zeremonie({ titel: 'Leuchtende Variante!', unter: esc(p.name), text: 'Eine seltene, biolumineszente Form – jetzt in deinem Atlas.', karte: { id: p.id, eintrag: fund.eintrag, leuchtend: true }, farbe: '#7affe6', selten: 6, klasse: 'leuchtend' });
    }
  }
}

function sporenFarbe(t) {
  const x = t.toLowerCase();
  if (x.includes('rosa')) return '#e8b8b0';
  if (x.includes('rost') || x.includes('zimt')) return '#9a5a2a';
  if (x.includes('schwarz')) return '#2a2220';
  if (x.includes('violett')) return '#4a3040';
  if (x.includes('oliv')) return '#6a5a30';
  if (x.includes('ocker') || x.includes('braun')) return '#8a6a3a';
  if (x.includes('gelb') || x.includes('creme')) return '#efe2b0';
  return '#f4f2ea';
}

function kennerOptionen(p) {
  const s = S();
  const set = new Set([p.id]);
  for (const d of p.doppel) if (set.size < 3) set.add(d);
  const bekannte = Object.keys(s.funde).filter((id) => !set.has(id));
  const gleich = PILZE.filter((x) => x.v.typ === p.v.typ && !set.has(x.id)).map((x) => x.id);
  const pool = [...gleich, ...bekannte, ...PILZE.map((x) => x.id)];
  while (set.size < 3) set.add(pool[Math.floor(Math.random() * Math.min(pool.length, 12))]);
  return [...set].sort(() => Math.random() - 0.5);
}
