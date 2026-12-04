# Shroomle

Ein gemütlich-unheimlicher, nächtlicher Pilzspaziergang für playle.io. Pilze wachsen langsam aus dem Waldboden. Man untersucht sie, schätzt ein, ob sie essbar, ungeniessbar, giftig oder tödlich giftig sind, und sammelt sie als Karten im Pilzatlas.

## Starten

Reines HTML, CSS und JavaScript (ES-Module), ohne Build-Schritt:

```bash
python tools/serve.py 8150
```

Dann `http://localhost:8150` öffnen.

- `tools/galerie.html` zeigt alle 50 Pilzzeichnungen mit Wachstumsregler, Schnittbild und Unterseite.
- `?eule` lässt die Eule nach 3 Sekunden fliegen (zum Testen).

## Spielablauf (Coreloop)

1. **Wachsen:** Im Wald spriessen Pilze an zufälligen Stellen und wachsen über 20 bis 60 Sekunden. Seltene Pilze funkeln, leuchtende Varianten (1/60, bei Neumond 1/30) glühen türkis.
2. **Untersuchen:** Antippen vergrössert den Pilz. Werkzeuge: Laub wegräumen (Knolle, Scheide, Ring), Unterseite (Lupe), Anschneiden (Verfärbung, z. B. Blauen oder Chromgelb), Riechen, Sporenabdruck. Gegen Sporen gibt es einen Pilzbuch-Hinweis.
3. **Einschätzen:** Essbar, Ungeniessbar, Giftig oder Tödlich giftig. Richtig gibt Sporen und Erfahrung, die Serie erhöht den Multiplikator. „Fast richtig“ (z. B. giftig statt tödlich) zählt teilweise. Ein Giftpilz im Korb verdirbt den ganzen Korb.
4. **Kennerfrage:** Bei bereits bekannten Arten kann man zusätzlich die Art aus drei Namen wählen.
5. **Karte:** Neue Arten werden mit einer Kartenzeremonie enthüllt. Mehrfachfunde veredeln die Karte: Mondschein (5), Glühend (15), Sternenstaub (40).
6. **Kochen:** Speisepilze kommen in den Korb. Am Lagerfeuer wird daraus ein Gericht. Edle und vielfältige Pilze geben mehr Sporen.
7. **Fortschritt:** Stufen schalten Gebiete frei (Laubwald, Nadelwald ab 3, Wiese ab 5, Totholz ab 7). Sporen kaufen Ausrüstung (Korb, Laterne, Moospolster, Myzelnetz). Drei Aufträge laufen immer parallel. Die Eule fliegt selten vorbei – antippen gibt eine Feder.

## Bezug zur Realität

- 50 mitteleuropäische Arten mit echten Merkmalen, Geruch, Sporenpulver, Schnittverhalten, Gift, Doppelgängern, Lebensraum, Saison und Häufigkeit (`js/pilze.js`).
- Häufigkeit in sechs Stufen (sehr häufig bis sehr selten) bestimmt Spawn-Chance und Kartengrösse im Atlas.
- Der echte Monat bestimmt, welche Arten in Saison sind (doppelt so häufig). Die echte Mondphase steht am Himmel: Vollmond macht seltene Pilze häufiger, Neumond leuchtende.
- Das Lexikon zeigt für jede entdeckte Art einen vollständigen Steckbrief.

Shroomle ist ein Lernspiel und ersetzt keine Pilzkontrolle.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/pilze.js` | Artendaten und Bauplan jeder Zeichnung |
| `js/pilzart.js` | Prozedurale SVG-Pilze, Schnittbild, Unterseite |
| `js/wald.js` | Waldszene, Mond, Bäume je Gebiet, Glühwürmchen, Eule, Wachstum |
| `js/audio.js` | Alle Geräusche per Web Audio synthetisiert (Wind, Laub, Uhu, Waldkauz, Holz-Marimba, Brutzeln) |
| `js/karte.js`, `css/karte.css` | Karten mit Federneigung und Holo-Schichten aus der Cardle-Engine |
| `js/regeln.js` | Gebiete, Mond, Belohnungen, Stufen, Ausrüstung, Kochen, Aufträge |
| `js/spiel.js` | Kopfleiste, Belohnungseffekte, Funde, Aufträge |
| `js/ui/*` | Bestimmen, Atlas, Lexikon, Ausrüstung, Kochen, Zeremonien |
