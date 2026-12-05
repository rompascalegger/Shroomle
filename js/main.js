// Shroomle – ein nächtlicher Pilzspaziergang. Einstieg, Navigation und Verdrahtung.
import { laden, S, speichern } from './state.js';
import { auftraegeAuffuellen, mondInfo, ausruestungUmstellen } from './regeln.js';
import { Sound, entsperren, einstellen } from './audio.js';
import { initWald, sichtbarSetzen } from './wald.js';
import { initTexturen, initTooltip } from './karte.js';
import { hudInit, hudAktualisieren, sporenGeben, erfahrung } from './spiel.js';
import { bestimmen } from './ui/bestimmen.js';
import { atlasZeigen } from './ui/atlas.js';
import { lexikonZeigen } from './ui/lexikon.js';
import { ausruestungZeigen, einstellungen, lagerfeuer } from './ui/laden.js';
import { inventarZeigen, genussTick } from './ui/inventar.js';
import { meldung, schwebeText, sporenWolke } from './ui/dom.js';
import { pilzBild } from './pilzart.js';
import { hinweisZeigen } from './ui/hinweis.js';

laden();
const erstattet = ausruestungUmstellen();
auftraegeAuffuellen();
initTexturen();
initTooltip();
einstellen(S().einst);

const seite = document.getElementById('seite');
const seiteInhalt = seite.querySelector('.seite-inhalt');
let ansicht = 'wald';

function zeige(name, arg) {
  ansicht = name;
  document.body.classList.toggle('seite-offen', name !== 'wald');
  document.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('an', b.dataset.nav === name));
  if (name === 'wald') { seite.classList.remove('an'); sichtbarSetzen(true); return; }
  sichtbarSetzen(false);
  seite.classList.add('an');
  seiteInhalt.scrollTop = 0;
  if (name === 'atlas') atlasZeigen(seiteInhalt, { zumLexikon: (id) => zeige('lexikon', id) });
  if (name === 'lexikon') lexikonZeigen(seiteInhalt, arg);
  if (name === 'ausruestung') ausruestungZeigen(seiteInhalt);
  if (name === 'inventar') inventarZeigen(seiteInhalt);
}

document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => { Sound.klick(); zeige(ansicht === b.dataset.nav && b.dataset.nav !== 'wald' ? 'wald' : b.dataset.nav); }));
document.querySelector('.hud-gebiet').addEventListener('click', () => { Sound.klick(); zeige('ausruestung'); });
document.querySelector('.hud-einst').addEventListener('click', () => { Sound.klick(); einstellungen(); });
seite.querySelector('.seite-zu').addEventListener('click', () => { Sound.klick(); zeige('wald'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ansicht !== 'wald' && !document.querySelector('.dlg-hg, .zer')) zeige('wald'); });
document.querySelector('.auftraege-kopf').addEventListener('click', () => document.querySelector('.auftraege').classList.toggle('zu'));

hudInit(document.querySelector('.hud'));
if (innerWidth < 700) document.querySelector('.auftraege').classList.add('zu');

initWald(document.getElementById('wald'), {
  onKlick: (p) => bestimmen(p),
  onKorb: () => lagerfeuer(),
  onEule: (rect) => {
    const s = S();
    s.stats.eulen++;
    Sound.eule();
    const lohn = 20 + s.level * 6;
    sporenWolke(rect.left + rect.width / 2, rect.top + rect.height / 2, { n: 30, farben: ['#ffe9a0', '#fff', '#c9b28a'] });
    schwebeText(rect.left + rect.width / 2, rect.top, `🪶 +${lohn}`, 'gut');
    meldung('<b>Eine Eulenfeder!</b> Die Eule hat dir etwas dagelassen.', 'gut');
    sporenGeben(lohn, rect);
    erfahrung(8);
  },
});
hudAktualisieren();
genussTick();
setInterval(genussTick, 1000);

// ---------- Startbildschirm ----------
const start = document.getElementById('start');
const m = mondInfo();
start.querySelector('.start-pilz').innerHTML = pilzBild('fliegenpilz', { g: 1, seed: 2, laub: true }).svg;
start.querySelector('.start-mond').textContent = `Heute Nacht: ${m.name}${m.bonus ? ' · ' + m.bonus : ''}`;
// Beim ersten Start muss der Sicherheitshinweis bestätigt werden
const losKnopf = start.querySelector('.start-los');
const bestaetigen = start.querySelector('.start-bestaetigen input');
if (S().hinweisBestaetigt) start.querySelector('.start-bestaetigen').remove();
else { losKnopf.disabled = true; bestaetigen.addEventListener('change', () => { losKnopf.disabled = !bestaetigen.checked; }); }
start.querySelector('.start-hinweis-mehr').addEventListener('click', () => hinweisZeigen());
losKnopf.addEventListener('click', () => {
  if (!S().hinweisBestaetigt) { if (!bestaetigen.checked) return; S().hinweisBestaetigt = true; speichern(); }
  entsperren();
  Sound.rascheln(1.5);
  start.classList.add('weg');
  setTimeout(() => start.remove(), 1200);
  const s = S();
  if (!s.gesehenIntro) {
    s.gesehenIntro = true; speichern();
    setTimeout(() => meldung('Pilze wachsen langsam aus dem Waldboden. <b>Tippe einen an</b>, um ihn genauer anzusehen.'), 1400);
    setTimeout(() => meldung('Speisepilze kommen in den <b>Korb</b>. Am <b>Lagerfeuer</b> kochst du daraus ein Gericht.'), 6500);
  }
  if (erstattet) setTimeout(() => meldung(`Ausrüstung gilt jetzt pro Gebiet. Deine bisherige Ausrüstung wurde mit <b>${erstattet} Sporen</b> erstattet – investiere sie dort, wo du sammelst.`, 'gut'), 1600);
});
document.getElementById('lade').remove();

addEventListener('visibilitychange', () => { if (document.hidden) speichern(); });
