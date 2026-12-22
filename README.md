# Herz und Blutkreislauf – Interaktives Lernmodell (IGS 5/6 + Vertiefung)

Statische, interaktive naturwissenschaftliche Lernanwendung zu **Herz und Blutkreislauf** für den Doppeljahrgang 5/6 der IGS Niedersachsen mit einblendbaren fachlichen Vertiefungen für höhere Jahrgänge. Teil der naturwissenschaftlichen Modellsammlung (gestalterische Referenz: `modellauge-3d` / „Das Auge – Anatomisches Präparat“, `atmung-3d`, `kniegelenk-3d`, `zelle`).

Kein Build-Prozess, keine externen Abhängigkeiten (Offline-First), direkt kompatibel mit **GitHub Pages** sowie **Safari unter macOS und iPadOS** (Mindestplattform iPad 10. Generation mit A14).

## Lokaler Start
```bash
python3 -m http.server 8080
```
Danach `http://localhost:8080` im Browser öffnen.

## Lernweg (4 Stationen)
1. **Anatomie entdecken** (`assets/herz-schnitt.jpg`): Interaktives Schnittpräparat (Herz I) mit 12 direkt anwählbaren Strukturen (rechter & linker Vorhof, rechte & linke Herzkammer, Segel- und Taschenklappen, Herzscheidewand, Herzmuskulatur, Hohlvenen, Lungenarterie, Lungenvenen, Aorta), kurzer Erklärung für Jg. 5/6, ausklappbarer Vertiefung (ab Jg. 7/8).
2. **Aktiver Herzschlag** (`src/heartbeat-view.js` + `src/physiology.mjs`): Kontinuierliche, lokal verformbare Funktionsdarstellung im Stil des Schnittpräparats mit Vergleichsansicht zum Originalpräparat. Synchronisiert Kammerfüllung, Muskelkontraktion und -verdickung, Kammergröße, passives Öffnen und Schließen aller vier Herzklappen aus Druckunterschieden, gerichteten Blutfluss und Entspannung. Steuerbar mit Abspielen/Anhalten, Zeitlupe (`0,25×`, `0,5×`, `1×`), Zyklusregler, 4 einzelnen Phasen-Schritten sowie dem Didaktik-Test **„Undichte Segelklappe“**.
3. **Lungen- und Körperkreislauf** (`assets/koerper-kreislauf.jpg` + `src/circulation-view.js`): Ganzkörperillustration (Version mit kurzer Hose) mit fachlich korrektem, animiertem, bewusst vereinfachtem Gefäßnetz (Kopf, beide Arme, Rumpf/Organe, beide Beine, beide Lungenflügel). Verfolgen eines einzelnen roten Blutkörperchens über den vollständigen geschlossenen Weg (`Körpervenen → Hohlvenen → rechter Vorhof → rechte Kammer → Lungenarterien → Lungenkapillaren → Lungenvenen → linker Vorhof → linke Kammer → Aorta → Körperkapillaren`), gekoppelter Gasaustausch-Detailblick und umschaltbare Farbdarstellung (**Merkfarben Rot/Blau** mit ausdrücklicher Erklärung vs. **echte Rottöne** Hell-/Dunkelrot).
4. **Ruhe und Belastung** (`src/load-view.js`): Wechsel zwischen Ruhe, Gehen, Dauerlauf und Sprint sowie stufenloser Belastungsregler. Koppelt das schlagende Herzmodell mit der Sauerstoffanlieferung im arbeitenden Beinmuskel (ohne ungesicherte medizinische Grenzwerte) und enthält einen lokalen 15-Sekunden-Eigenversuch zum Pulsmessen.

Das Modell ist darstellend, ohne Quiz und Übungen. Typische Fehlvorstellungen stehen an der passenden Station als Sachaussage unter **„Im Modell gezeigt“**; ein Knopf stellt den Modellzustand her, der sie widerlegt. Dazu der Dialog **Modellgrenzen**.

## Projektstruktur
- `index.html`, `style.css`, `main.js` – Oberfläche, Navigation, Tastaturbedienung, reduzierte Bewegung und Sachaussagen mit Modellzustand
- `src/physiology.mjs` – reiner Rechenkern für Herzzyklus, passive Klappenlogik, Kreislaufstationen und Belastungsmodell
- `src/content.mjs` – altersgerechte Texte (Jg. 5/6 + Vertiefung), kalibrierte Bildanker, Sachaussagen zu Fehlvorstellungen
- `src/anatomy-view.js`, `src/heartbeat-view.js`, `src/circulation-view.js`, `src/load-view.js` – Darstellung der vier Stationen
- `assets/herz-schnitt.jpg`, `assets/koerper-kreislauf.jpg` – originale Gemini-Lehrillustrationen (2000 × 1333 px)
- `tests/physiology.test.mjs` – automatisierte Tests (`node --test tests/physiology.test.mjs`)
- `DESIGN.md`, `RECHERCHE.md`, `AUFTRAG.md` – Gestaltungs-, Fach- und Projektdokumentation

## Tests
```bash
node --test tests/physiology.test.mjs
```

## Hinweis
Die Präparate sind KI-generierte Lehrillustrationen und didaktisch vereinfachte Funktionsmodelle. Die Beispielwerte zu Herzfrequenz und Bluttransport ersetzen keine medizinische Beratung.
