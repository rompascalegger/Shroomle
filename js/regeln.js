// Spielregeln: Gebiete, Mond, Seltenheit, Belohnungen, Stufen, Ausrüstung, Aufträge.
import { PILZE, PILZ, SELTENHEIT, inSaison, ESS } from './pilze.js';
import { S } from './state.js';

export const GEBIETE = {
  laub: { name: 'Buchen-Eichenwald', kurz: 'Laubwald', level: 1, lr: 'laub', text: 'Alte Buchen, Eichen und Birken. Hier wachsen Wulstlinge, Täublinge und Röhrlinge.' },
  nadel: { name: 'Fichten- und Kiefernwald', kurz: 'Nadelwald', level: 2, lr: 'nadel', text: 'Moospolster unter dunklen Fichten. Heimat von Maronen, Steinpilz und Pfifferling.' },
  wiese: { name: 'Mondwiese', kurz: 'Wiese', level: 4, lr: 'wiese', text: 'Ungedüngte Weiden mit Hexenringen. Champignons, Saftlinge und Boviste.' },
  totholz: { name: 'Urwald mit Totholz', kurz: 'Totholz', level: 6, lr: 'totholz', text: 'Umgestürzte Stämme und Baumstümpfe. Büschelpilze, Porlinge und Raritäten.' },
  park: { name: 'Schlosspark', kurz: 'Park', level: 8, lr: 'park', text: 'Laternen, Rasen und Rindenmulch. Schirmlinge, Tintlinge und Gartenpilze.' },
  auwald: { name: 'Auwald am Bach', kurz: 'Auwald', level: 10, lr: 'auwald', text: 'Weiden und Pappeln am Wasser. Morcheln im Frühling, Seitlinge und Porlinge.' },
  moor: { name: 'Hochmoor', kurz: 'Moor', level: 12, lr: 'moor', text: 'Torfmoos, Wollgras und Moorbirken. Raufüsse, Täublinge und Moorspezialisten.' },
  berg: { name: 'Bergwald an der Waldgrenze', kurz: 'Bergwald', level: 14, lr: 'berg', text: 'Lärchen, Zirben und Alpweiden. Schmierröhrlinge und alpine Raritäten.' },
};

// ---------- Mond (echte Mondphase) ----------
export function mondPhase(d = new Date()) {
  const neu = Date.UTC(2000, 0, 6, 18, 14);
  const syn = 29.530588853;
  const tage = (d.getTime() - neu) / 86400000;
  return ((tage % syn) + syn) % syn / syn; // 0 = Neumond, 0.5 = Vollmond
}
export function mondInfo(d = new Date()) {
  const p = mondPhase(d);
  const namen = [[0.03, 'Neumond'], [0.22, 'Zunehmende Sichel'], [0.28, 'Erstes Viertel'], [0.47, 'Zunehmender Mond'], [0.53, 'Vollmond'], [0.72, 'Abnehmender Mond'], [0.78, 'Letztes Viertel'], [0.97, 'Abnehmende Sichel'], [1.01, 'Neumond']];
  const name = namen.find(([g]) => p < g)[1];
  const voll = p > 0.44 && p < 0.56;
  const neu = p < 0.05 || p > 0.95;
  return { p, name, voll, neu, bonus: voll ? 'Vollmond: seltene Pilze erscheinen öfter (×1,5)' : neu ? 'Neumond: Leuchtende Pilze sind besser zu sehen (×2)' : null };
}

// Beleuchteter Teil des Mondes als SVG-Pfad (Nordhalbkugel: zunehmend rechts hell)
export function mondPfad(p, r) {
  const rx = Math.round(r * Math.abs(Math.cos(2 * Math.PI * p)) * 10) / 10;
  if (p < 0.5) return `M0,${-r} A${r},${r} 0 0 1 0,${r} A${rx},${r} 0 0 ${p < 0.25 ? 0 : 1} 0,${-r}Z`;
  return `M0,${-r} A${r},${r} 0 0 0 0,${r} A${rx},${r} 0 0 ${p > 0.75 ? 1 : 0} 0,${-r}Z`;
}

export const monat = () => new Date().getMonth() + 1;

// ---------- Ausrüstung ----------
// Der Korb ist persönlich und kommt überallhin mit. Laterne, Moospolster und Myzelnetz gelten nur im Gebiet, in das man sie kauft.
export const AUSRUESTUNG = {
  korb: { name: 'Grösserer Korb', text: '+1 Platz im Korb – gilt überall', max: 5, basis: 60, icon: 'korb', gebiet: false },
  laterne: { name: 'Laterne', text: 'Seltene Pilze erscheinen hier öfter (+18 %)', max: 5, basis: 90, icon: 'laterne', gebiet: true },
  moos: { name: 'Moospolster', text: 'Pilze wachsen hier schneller (+15 %)', max: 5, basis: 70, icon: 'moos', gebiet: true },
  myzel: { name: 'Myzelnetz', text: '+1 Pilz gleichzeitig in diesem Gebiet', max: 4, basis: 110, icon: 'myzel', gebiet: true },
};
export function stufe(k, gebiet = S().gebiet) {
  const a = S().ausruestung;
  return AUSRUESTUNG[k].gebiet ? (a.gebiete?.[gebiet]?.[k] || 0) : (a[k] || 0);
}
// Ausrüstung in höheren Gebieten kostet etwas mehr
export const preis = (k, gebiet = S().gebiet) => Math.round(AUSRUESTUNG[k].basis * 1.85 ** stufe(k, gebiet) * (AUSRUESTUNG[k].gebiet ? 1 + GEBIETE[gebiet].level * 0.06 : 1));
export function kaufen(k, gebiet = S().gebiet) {
  const s = S(), pr = preis(k, gebiet);
  if (s.sporen < pr || stufe(k, gebiet) >= AUSRUESTUNG[k].max) return false;
  s.sporen -= pr;
  if (AUSRUESTUNG[k].gebiet) { s.ausruestung.gebiete = s.ausruestung.gebiete || {}; const g = (s.ausruestung.gebiete[gebiet] ||= {}); g[k] = (g[k] || 0) + 1; }
  else s.ausruestung[k] = (s.ausruestung[k] || 0) + 1;
  return true;
}
// Alte Spielstände hatten globale Ausrüstung: die dafür ausgegebenen Sporen werden zurückerstattet
export function ausruestungUmstellen() {
  const a = S().ausruestung;
  let zurueck = 0;
  for (const k of ['laterne', 'moos', 'myzel']) {
    if (typeof a[k] === 'number') { for (let i = 0; i < a[k]; i++) zurueck += Math.round(AUSRUESTUNG[k].basis * 1.85 ** i); delete a[k]; }
  }
  a.gebiete = a.gebiete || {};
  S().sporen += zurueck;
  return zurueck;
}
export const korbPlatz = () => 5 + stufe('korb');
export const maxPilze = () => 5 + stufe('myzel');
export const wachstumsFaktor = () => 1 + 0.15 * stufe('moos');
export const HINWEIS_PREIS = 12;

// ---------- Stufen ----------
export const RAENGE = ['Spore', 'Keimling', 'Myzelfaden', 'Hexenring', 'Fruchtkörper', 'Pilzfreund·in', 'Lamellenleser·in', 'Röhrenkenner·in', 'Mondsammler·in', 'Waldgeist', 'Pilzberater·in', 'Mykologe·in', 'Hüter·in des Waldes'];
export const rang = (l) => RAENGE[Math.min(RAENGE.length - 1, l - 1)];
export const xpFuer = (l) => Math.round(55 * l ** 1.3);
export function xpGeben(menge) {
  const s = S();
  s.xp += menge;
  let auf = 0;
  while (s.xp >= xpFuer(s.level)) { s.xp -= xpFuer(s.level); s.level++; auf++; }
  return auf;
}

// ---------- Pilze auswählen ----------
export function pilzZiehen(gebiet) {
  const s = S();
  const m = monat();
  const mond = mondInfo();
  const lr = GEBIETE[gebiet].lr;
  const pool = PILZE.filter((p) => p.lr.includes(lr));
  const gew = pool.map((p) => {
    let w = SELTENHEIT[p.selten].gewicht;
    w *= inSaison(p, m) ? 2.2 : 0.45;
    if (p.selten >= 4) w *= 1 + 0.18 * stufe('laterne', gebiet);
    if (p.selten >= 4 && mond.voll) w *= 1.5;
    if (p.lr[0] === lr) w *= 1.25;
    // Noch nicht gefundene Arten etwas bevorzugen – damit der Atlas wächst
    if (!s.funde[p.id]) w *= 1.35;
    return w;
  });
  let summe = gew.reduce((a, b) => a + b, 0), x = Math.random() * summe;
  for (let i = 0; i < pool.length; i++) { x -= gew[i]; if (x <= 0) return pool[i]; }
  return pool[0];
}
export const leuchtChance = () => (mondInfo().neu ? 1 / 30 : 1 / 60);

// ---------- Genuss (gegessenes Gericht) ----------
export function genussFaktor() {
  const g = S().genuss;
  return g && Date.now() < g.bis ? g.faktor : 1;
}
export const genussWerte = (sterne) => ({ faktor: 1 + 0.1 * sterne, minuten: 3 + sterne });

// ---------- Bestimmen ----------
// Antwort und Wahrheit: e, u, g, t
export function bewerten(antwort, p, { g, leuchtend, serie }) {
  const w = p.ess;
  let urteil, faktor = 0, serieBleibt = false;
  if (antwort === w) { urteil = 'richtig'; faktor = 1; serieBleibt = true; }
  else if (w === 't' && antwort === 'g') { urteil = 'fast'; faktor = 0.4; serieBleibt = true; }
  else if (w === 'g' && antwort === 't') { urteil = 'fast'; faktor = 0.6; serieBleibt = true; }
  else if (w === 'u' && antwort === 'g') { urteil = 'fast'; faktor = 0.3; }
  else if (w === 'g' && antwort === 'u') { urteil = 'fast'; faktor = 0.2; }
  else urteil = 'falsch';
  const vergiftet = antwort === 'e' && (w === 'g' || w === 't');
  const verpasst = w === 'e' && antwort !== 'e';
  const basis = [0, 10, 14, 20, 32, 55, 100][p.selten];
  const serieNeu = serieBleibt ? serie + 1 : 0;
  const serieMult = 1 + 0.1 * Math.min(serieNeu, 20);
  const praechtig = g >= 0.99 ? 1.25 : g >= 0.6 ? 1 : 0.7;
  const giftBonus = urteil === 'richtig' && w === 't' ? 1.5 : 1;
  const leucht = leuchtend ? 3 : 1;
  const genuss = genussFaktor();
  const sporen = Math.round(basis * faktor * serieMult * praechtig * giftBonus * leucht * genuss);
  const xp = Math.round((8 + p.selten * 6) * (faktor > 0 ? Math.max(0.5, faktor) : 0.25) * (leuchtend ? 2 : 1));
  return { urteil, faktor, sporen, xp, serieNeu, vergiftet, verpasst, teile: { basis, serieMult, praechtig, giftBonus, leucht, genuss } };
}

// ---------- Kochen ----------
export function kochen(korb) {
  const arten = [...new Set(korb)];
  const werte = korb.map((id) => PILZ[id].wert || 1);
  const summe = werte.reduce((a, b) => a + b * b * 1.3 + 5, 0);
  const vielfalt = 1 + 0.15 * (arten.length - 1);
  const voll = korb.length >= 5 ? 1.2 : 1;
  const sporen = Math.round(summe * vielfalt * voll);
  const schnitt = werte.reduce((a, b) => a + b, 0) / werte.length;
  const sterne = Math.max(1, Math.min(5, Math.round(schnitt + (arten.length >= 3 ? 0.5 : 0))));
  const hauptId = [...korb].sort((a, b) => (PILZ[b].wert || 0) - (PILZ[a].wert || 0))[0];
  const haupt = PILZ[hauptId];
  const gerichte = {
    steinpilz: 'Steinpilz-Risotto', pfifferling: 'Eierschwämmli an Rahmsauce', parasol: 'Parasol-Schnitzel', kaiserling: 'Kaiserling-Carpaccio (gegart)', koenigsroehrling: 'Königliche Röhrlingspfanne',
    speisemorchel: 'Morcheln in Rahm', 'krause-glucke': 'Gebratene Krause Glucke', riesenbovist: 'Panierter Riesenbovist', wiesenchampignon: 'Champignons mit Knoblauch', maronenroehrling: 'Maronen-Ragout',
    hallimasch: 'Hallimasch-Gulasch (gut gegart)', schopftintling: 'Schopftintling-Suppe', stockschwaemmchen: 'Stockschwämmchen-Suppe', austernseitling: 'Knusprige Austernseitlinge', 'echter-reizker': 'Gebratene Reizker',
    herbsttrompete: 'Trompeten-Tagliatelle', semmelstoppelpilz: 'Semmelstoppel-Pfanne', schwefelporling: 'Schwefelporling „Chicken of the Woods“', mairitterling: 'Mairitterling-Omelett', 'igel-stachelbart': 'Gebratener Igel-Stachelbart',
    judasohr: 'Scharfe Mu-Err-Suppe', perlpilz: 'Perlpilz-Pfanne (gut gegart)', 'flockenstieliger-hexenroehrling': 'Hexenröhrling-Ragout', birkenpilz: 'Birkenpilz-Gemüse', butterpilz: 'Butterpilz-Pfanne', frauentaeubling: 'Täublings-Pfanne', nelkenschwindling: 'Nelkenschwindling-Suppe', flaschenstaeubling: 'Stäublingsscheiben',
  };
  const name = arten.length >= 4 ? 'Grosse Waldpilzpfanne mit ' + haupt.name : (gerichte[hauptId] || haupt.name + '-Pfanne');
  return { sporen, xp: Math.round(sporen * 0.4), sterne, name, arten: arten.length };
}

// ---------- Aufträge ----------
const VORLAGEN = [
  { typ: 'richtig', text: (n) => `Bestimme ${n} Pilze richtig`, n: [5, 8, 12] },
  { typ: 'giftig', text: (n) => `Erkenne ${n} giftige oder tödliche Pilze`, n: [2, 3, 5] },
  { typ: 'korb', text: (n) => `Lege ${n} Speisepilze in den Korb`, n: [3, 5, 8] },
  { typ: 'kochen', text: (n) => `Koche ${n === 1 ? 'ein Gericht' : n + ' Gerichte'}`, n: [1, 2] },
  { typ: 'sterne', text: (n) => `Koche ein Gericht mit ${n} Sternen`, n: [3, 4, 5] },
  { typ: 'serie', text: (n) => `Erreiche eine Serie von ${n}`, n: [5, 8, 12] },
  { typ: 'art', text: (n) => `Nenne ${n}× die richtige Art (Kennerfrage)`, n: [2, 4, 6] },
  { typ: 'selten', text: () => 'Finde einen zerstreuten oder selteneren Pilz', n: [1] },
  { typ: 'neu', text: (n) => `Entdecke ${n === 1 ? 'eine neue Art' : n + ' neue Arten'}`, n: [1, 2] },
  { typ: 'toedlich', text: () => 'Erkenne einen tödlich giftigen Pilz', n: [1] },
];
export function neuerAuftrag() {
  const s = S();
  const belegt = new Set(s.auftraege.map((a) => a.typ));
  const frei = VORLAGEN.filter((v) => !belegt.has(v.typ) && !(v.typ === 'neu' && Object.keys(s.funde).length >= PILZE.length));
  const v = frei[Math.floor(Math.random() * frei.length)];
  const stufe = Math.min(v.n.length - 1, Math.floor(Math.random() * Math.min(v.n.length, 1 + Math.floor(s.level / 3))));
  const n = v.n[stufe];
  const belohnung = Math.round((30 + stufe * 30 + (['selten', 'toedlich', 'sterne'].includes(v.typ) ? 30 : 0)) * (1 + s.level * 0.08));
  return { id: ++s.auftragZaehler, typ: v.typ, n, stand: 0, text: v.text(n), belohnung, fertig: false };
}
export function auftraegeAuffuellen() {
  const s = S();
  s.auftraege = s.auftraege.filter((a) => !a.abgeholt);
  while (s.auftraege.length < 3) s.auftraege.push(neuerAuftrag());
}
// Ereignis → Fortschritt. Gibt die neu erfüllten Aufträge zurück.
export function auftragsFortschritt(ereignis, wert = 1) {
  const fertig = [];
  for (const a of S().auftraege) {
    if (a.fertig) continue;
    if (a.typ === ereignis) {
      if (['serie', 'sterne'].includes(a.typ)) a.stand = Math.max(a.stand, wert >= a.n ? a.n : a.stand);
      else a.stand = Math.min(a.n, a.stand + wert);
      if (a.stand >= a.n) { a.fertig = true; fertig.push(a); }
    }
  }
  return fertig;
}

export { ESS };
