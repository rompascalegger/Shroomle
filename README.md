# Shroomle

Ein gemütlich-unheimlicher, nächtlicher Pilzspaziergang für playle.io. Pilze wachsen langsam aus dem Waldboden. Man untersucht sie, schätzt ein, ob sie essbar, ungeniessbar, giftig oder tödlich giftig sind, und sammelt sie als Karten im Pilzatlas.

## ⚠ Wichtiger Sicherheitshinweis

**Iss niemals einen Pilz aufgrund der Informationen, Bilder oder Spielergebnisse in Shroomle.**

Shroomle ist ein Lern- und Unterhaltungsspiel. Die Angaben zu Merkmalen, Speisewert, Giftigkeit, Lebensraum und Saison wurden sorgfältig nach gängiger Fachliteratur zusammengestellt und so genau wie möglich beschrieben. Trotzdem sind die Zeichnungen vereinfacht, die Texte können Fehler enthalten, und das Wissen über die Giftigkeit von Pilzen ändert sich. Viele tödlich giftige Pilze haben essbare Doppelgänger – ein richtiges Ergebnis im Spiel heisst nicht, dass man einen Pilz in der Natur sicher bestimmen kann.

Lass jeden selbst gesammelten Pilz vor dem Verzehr von einer amtlichen Pilzkontrolle oder geprüften Pilzsachverständigen kontrollieren (Schweiz: VAPKO, Deutschland: DGfM, Österreich: Pilzberatungsstellen). Bei Verdacht auf eine Vergiftung sofort ärztliche Hilfe holen: Schweiz Tox Info Suisse 145, Deutschland regionaler Giftnotruf oder 112, Österreich Vergiftungsinformationszentrale 01 406 43 43.

Die Nutzung erfolgt auf eigene Verantwortung; für Schäden aus dem Verzehr von Pilzen wird keine Haftung übernommen. Im Spiel steht der Hinweis auf dem Startbildschirm (beim ersten Start muss er bestätigt werden), in den Einstellungen, im Lexikon und bei jedem als essbar bestimmten Pilz.

## Starten

Reines HTML, CSS und JavaScript (ES-Module), ohne Build-Schritt:

```bash
python tools/serve.py 8150
```

Dann `http://localhost:8150` öffnen.

- `tools/galerie.html` zeigt alle 150 Pilzzeichnungen mit Wachstumsregler, Schnittbild und Unterseite.
- `?eule` lässt die Eule nach 3 Sekunden fliegen (zum Testen).

## Spielablauf (Coreloop)

1. **Wachsen:** Im Wald spriessen Pilze an zufälligen Stellen und wachsen über 20 bis 60 Sekunden. Seltene Pilze funkeln, leuchtende Varianten (1/60, bei Neumond 1/30) glühen türkis.
2. **Untersuchen:** Antippen vergrössert den Pilz. Werkzeuge: Laub wegräumen (Knolle, Scheide, Ring), Unterseite (Lupe), Anschneiden (Verfärbung, z. B. Blauen oder Chromgelb), Riechen, Sporenabdruck. Gegen Sporen gibt es einen Pilzbuch-Hinweis.
3. **Einschätzen:** Freiwillig zuerst die Art wählen (drei Namen aus dem eigenen Atlas oder „Noch nicht entdeckt“), dann Essbar, Ungeniessbar, Giftig oder Tödlich giftig. Richtig gibt Sporen und Erfahrung, die Serie erhöht den Multiplikator. „Fast richtig“ (z. B. giftig statt tödlich) zählt teilweise. Ein Giftpilz im Korb verdirbt den ganzen Korb.
4. **Aufdecken:** Erst danach erscheinen Name, Merkmale, Belohnung und das Ergebnis der Artfrage.
5. **Karte:** Jeder Fund würfelt eine Ausführung: Normal, Reverse Holo (1 von 20, die ganze Karte glänzt), Color Rare (1 von 40, der Bildhintergrund schimmert), Holo (1 von 80), Secret Rare (1 von 300) oder Ghost Rare (1 von 1000). Leuchtende Pilze haben die fünffache Chance. Neue Arten und neue Ausführungen werden mit einer Kartenzeremonie enthüllt. Im Atlas zeigt die Kartenlupe alle sechs Ausführungen, mit Anzahl oder Schloss.
6. **Kochen:** Speisepilze kommen in den Korb. Am Lagerfeuer wird daraus ein Gericht, das im Inventar landet. Dort kann man es verkaufen (Sporen) oder geniessen (je nach Sternen 10–50 % mehr Sporen für 4–8 Minuten). Edle und vielfältige Pilze machen das Gericht wertvoller.
7. **Fortschritt:** Stufen schalten acht Gebiete frei: Laubwald, Nadelwald (2), Wiese (4), Totholz (6), Schlosspark (8), Auwald am Bach (10), Hochmoor (12), Bergwald (14). Sporen kaufen Ausrüstung: Der Korb ist persönlich und gilt überall, Laterne, Moospolster und Myzelnetz kauft man jeweils für ein Gebiet, und sie wirken nur dort. Drei Aufträge laufen immer parallel. Die Eule fliegt selten vorbei – antippen gibt eine Feder.

## Bezug zur Realität

- 150 mitteleuropäische Arten (`js/pilze.js`, `js/pilze2.js`) mit echten Merkmalen, Geruch, Sporenpulver, Schnittverhalten, Gift, Doppelgängern, Lebensraum, Saison und Häufigkeit. Jede Art erscheint nur in den Gebieten, die ihrem echten Lebensraum entsprechen.
- Häufigkeit in sechs Stufen (sehr häufig bis sehr selten) bestimmt Spawn-Chance und Kartengrösse im Atlas.
- Der echte Monat bestimmt, welche Arten in Saison sind (doppelt so häufig). Die echte Mondphase steht am Himmel: Vollmond macht seltene Pilze häufiger, Neumond leuchtende.
- Das Lexikon zeigt für jede entdeckte Art einen vollständigen Steckbrief.


## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/pilze.js`, `js/pilze2.js` | Artendaten und Bauplan jeder Zeichnung |
| `js/pilzart.js` | Prozedurale SVG-Pilze, Schnittbild, Unterseite |
| `js/wald.js` | Waldszene, Mond, Bäume je Gebiet, Glühwürmchen, Eule, Wachstum |
| `js/audio.js` | Alle Geräusche per Web Audio synthetisiert (leiser Wind, Laub, Uhu, Waldkauz, ruhige Dur-Flächen mit Spieluhr, Holz-Marimba, Brutzeln) |
| `js/karte.js`, `css/karte.css` | Karten mit Federneigung und Holo-Schichten aus der Cardle-Engine |
| `js/regeln.js` | Gebiete, Mond, Belohnungen, Stufen, Ausrüstung, Kochen, Aufträge |
| `js/spiel.js` | Kopfleiste, Belohnungseffekte, Funde, Aufträge |
| `js/ui/*` | Bestimmen, Atlas, Lexikon, Inventar, Ausrüstung, Kochen, Zeremonien |
