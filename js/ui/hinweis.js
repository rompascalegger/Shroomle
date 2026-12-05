// Sicherheitshinweis (Disclaimer): Shroomle ist ein Spiel – niemals Pilze aufgrund von Shroomle essen.
import { h, dialog } from './dom.js';

export const HINWEIS_KURZ = 'Shroomle ist ein Spiel. Iss niemals einen Pilz aufgrund der Informationen in Shroomle – lass jeden Fund von einer Pilzkontrolle prüfen.';

export const HINWEIS_HTML = `
<h2>Wichtiger Sicherheitshinweis</h2>
<p class="hinweis-lead"><b>Iss niemals einen Pilz aufgrund der Informationen, Bilder oder Spielergebnisse in Shroomle.</b></p>
<p>Shroomle ist ein Lern- und Unterhaltungsspiel. Die Angaben zu Merkmalen, Speisewert, Giftigkeit, Lebensraum und Saison wurden sorgfältig nach gängiger Fachliteratur zusammengestellt und so genau wie möglich beschrieben. Trotzdem gilt:</p>
<ul>
  <li><b>Die Zeichnungen sind vereinfacht.</b> Echte Pilze sehen je nach Alter, Wetter, Standort und Region sehr unterschiedlich aus. Ein Bild kann eine Bestimmung niemals ersetzen.</li>
  <li><b>Die Texte können Fehler enthalten</b> oder unvollständig sein. Das Wissen über die Giftigkeit von Pilzen ändert sich – einige früher als essbar geltende Arten werden heute als giftig eingestuft.</li>
  <li><b>Viele tödlich giftige Pilze haben essbare Doppelgänger.</b> Schon ein einziger Knollenblätterpilz kann tödlich sein. Ein richtiges Ergebnis im Spiel bedeutet nicht, dass du einen Pilz in der Natur sicher bestimmen kannst.</li>
  <li><b>Auch Speisepilze können schaden:</b> durch Verwechslung, Verderb, ungenügendes Garen, Allergien, Unverträglichkeiten oder Schadstoffe.</li>
</ul>
<h3>So sammelst du sicher</h3>
<ul>
  <li>Lass jeden selbst gesammelten Pilz vor dem Verzehr von einer amtlichen Pilzkontrolle oder einer geprüften Pilzsachverständigen Person kontrollieren (Schweiz: VAPKO-Pilzkontrollstellen, Deutschland: DGfM-Pilzsachverständige, Österreich: Pilzberatungsstellen).</li>
  <li>Iss nur, was eine Fachperson eindeutig als essbar bestätigt hat. Im Zweifel: wegwerfen.</li>
  <li>Beachte Schutzbestimmungen, Sammelmengen und Verbote in Naturschutzgebieten.</li>
</ul>
<h3>Bei Verdacht auf eine Pilzvergiftung</h3>
<p>Sofort ärztliche Hilfe holen – auch wenn es dir (noch) gut geht, denn manche Gifte wirken erst nach Stunden oder Tagen. Pilzreste, Rüstabfälle und Erbrochenes aufbewahren.</p>
<ul class="notruf">
  <li><b>Schweiz:</b> Tox Info Suisse <b>145</b> · Notruf <b>144</b></li>
  <li><b>Deutschland:</b> regionaler Giftnotruf (z. B. Berlin <b>030 19240</b>) · Notruf <b>112</b></li>
  <li><b>Österreich:</b> Vergiftungsinformationszentrale <b>01 406 43 43</b> · Notruf <b>144</b></li>
</ul>
<p class="hinweis-haftung">Die Nutzung von Shroomle erfolgt auf eigene Verantwortung. Für Schäden, die aus dem Verzehr von Pilzen oder aus der Anwendung der Spielinhalte entstehen, wird keine Haftung übernommen.</p>`;

export function hinweisZeigen({ onClose } = {}) {
  const d = dialog(h('div', { class: 'hinweis-dlg' }, [
    h('div', { html: HINWEIS_HTML }),
    h('button', { class: 'btn haupt', text: 'Verstanden', onclick: () => d.zu() }),
  ]), { klasse: 'dlg-hinweis', onClose });
  d.hg.style.zIndex = '8500'; // auch über dem Startbildschirm
  return d;
}

// Kleiner Link, der den ganzen Hinweis öffnet
export function hinweisLink(text = 'Wichtiger Sicherheitshinweis') {
  return h('button', { class: 'hinweis-link', type: 'button', text: '⚠ ' + text, onclick: () => hinweisZeigen() });
}
