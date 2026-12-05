// Spielstand in localStorage (mit Absicherung, falls der Speicher gesperrt ist).
const SCHLUESSEL = 'shroomle-v1';

export function neuerStand() {
  return {
    v: 1,
    sporen: 40, xp: 0, level: 1,
    serie: 0, besteSerie: 0,
    korb: [],
    inventar: [], // gekochte Gerichte: { uid, name, sterne, zutaten, wert, zeit }
    genuss: null, // aktiver Genuss-Bonus: { name, faktor, bis }
    gerichtZaehler: 0,
    funde: {}, // id → { n, richtig, falsch, leuchtend, erst }
    ausruestung: { korb: 0, gebiete: {} }, // Korb persönlich, alles andere pro Gebiet: gebiete[gebiet] = { laterne, moos, myzel }
    gebiet: 'laub',
    auftraege: [], auftragZaehler: 0,
    stats: { richtig: 0, falsch: 0, gekocht: 0, eulen: 0, toedlichErkannt: 0, artRichtig: 0, besteMahlzeit: 0 },
    einst: { volumen: 0.6, aus: false, musik: true, atmo: true },
    gesehenIntro: false,
    hinweisBestaetigt: false,
  };
}

let stand = null;
export function laden() {
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    if (roh) { stand = { ...neuerStand(), ...JSON.parse(roh) }; for (const e of Object.values(stand.funde)) if (!e.aus) e.aus = { normal: e.n }; stand.stats = { ...neuerStand().stats, ...stand.stats }; stand.ausruestung = { ...neuerStand().ausruestung, ...stand.ausruestung }; return stand; }
  } catch { /* neuer Stand */ }
  stand = neuerStand();
  return stand;
}
export const S = () => stand;
let speicherTimer = null;
export function speichern() {
  clearTimeout(speicherTimer);
  speicherTimer = setTimeout(() => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch { /* ohne Speicher spielbar */ } }, 150);
}
export function zuruecksetzen() {
  try { localStorage.removeItem(SCHLUESSEL); } catch { /* egal */ }
  stand = neuerStand();
  return stand;
}
