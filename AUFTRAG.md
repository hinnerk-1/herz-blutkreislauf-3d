# Entwicklungsauftrag & Abnahmeprotokoll – Herz und Blutkreislauf

## Ziel und Zielgruppe
Interaktives naturwissenschaftliches Lernmodell zu **Herz und Blutkreislauf** für den Doppeljahrgang 5/6 der IGS Niedersachsen mit einblendbaren fachlichen Vertiefungen für höhere Jahrgänge, eingebettet in das Designsystem der Modellsammlung (`DESIGN.md` / Referenz: `modellauge-3d`, `atmung-3d`, `kniegelenk-3d`, `zelle`).

## Umgesetzte Anforderungen
1. **Gestalterische Grundlage & Eigenständiges Projekt**
   - Seitenaufbau, Papierverlauf (`#fff8ed` → `#f6eee5` → `#ede0d0`), Typografie (System-Sans + Georgia Serif mit Petrolstrich), Navigation (`Modellgrenzen`, `Lernweg · Schritt/Gesamtzahl`, `‹ Zurück`, `Weiter ›`), Abstandsraster (`4..48 px`), Touch-Ziele (`>= 44 px`) und sichtbarer Fokus (`3 px solid #ba6a13`, `3 px` Abstand) strikt nach `DESIGN.md`.
   - Eigenständiges Projekt unter `/Users/hinnerk/Projekte/herz-blutkreislauf-3d` (entspricht dem lokalen Projekte-Stamm auf diesem Mac) sowie GitHub-Repository `hinnerk-1/herz-blutkreislauf-3d`.
2. **Original-Bildmaterial**
   - `assets/herz-schnitt.jpg` (Herz I – anatomisches Schnittpräparat)
   - `assets/koerper-kreislauf.jpg` (Herz II – Ganzkörperansicht mit kurzer Hose)
   - Materialwirkung und helle Präparat-Optik per `mix-blend-mode: multiply` und weicher Randmaske erhalten.
3. **Anatomisches Herzmodell (Station 1)**
   - Alle 12 Strukturen (Vorhöfe, Herzkammern, Segel- und Taschenklappen, Herzscheidewand, Herzmuskulatur, Hohlvenen, Lungenarterie, Lungenvenen, Aorta) direkt am Präparat und über Auswahlliste wählbar, mit Kurzbeschreibung (Jg. 5/6), ausklappbarer Vertiefung (ab Jg. 7/8) und Zuordnungsübung.
4. **Aktiver Herzschlag (Station 2)**
   - Kontinuierliche, lokal verformbare Funktionsdarstellung im Stil des Schnittpräparats (keine pauschale Bildskalierung) plus Vergleichsansicht zum Originalpräparat.
   - Synchronisiert: Kammerfüllung, Muskelkontraktion und -verdickung, Kammergröße, passives Öffnen und Schließen der Segel- und Taschenklappen direkt aus berechneten Druckunterschieden, gerichteten Blutfluss und Muskelentspannung.
   - Abspielen, Anhalten, Verlangsamen (`0,25×`, `0,5×`, `1×`), stufenloser Zyklusregler, 4 Phasen einzeln anwählbar, Reihenfolge-Übung sowie Didaktik-Vergleich „Undichte Segelklappe“.
5. **Lungen- und Körperkreislauf (Station 3)**
   - Ganzkörperillustration mit kurzer Hose als Hintergrund + animiertes, vereinfachtes Gefäßsystem mit Verzweigungen in Kopf, beide Arme, Rumpf/Organe und beide Beine.
   - Verfolgen eines einzelnen roten Blutkörperchens über den vollständigen Weg (`Körpervenen → Hohlvenen → rechter Vorhof → rechte Kammer → Lungenarterien → Lungenkapillaren → Lungenvenen → linker Vorhof → linke Kammer → Aorta → Körperkapillaren`).
   - Eindeutige Kennzeichnung von sauerstoffreichem und sauerstoffarmem Blut, ausdrücklicher Hinweis zur blauen Merkfarbe + direkter Umschalter auf realistische Rottöne, gekoppelter Gasaustausch-Detailblick (Lungen- & Körperkapillare) und Arterie/Vene-Erklärung am Weg.
6. **Ruhe und körperliche Belastung (Station 4)**
   - Wechsel zwischen Ruhe, Gehen, Laufen, Sprint + stufenloser Regler; gekoppeltes schlagendes Herzmodell und Muskel-Sauerstoffversorgung ohne ungesicherte medizinische Grenzwerte; 15-Sekunden-Eigenversuch zum Pulsmessen.
7. **Didaktik & Fehlvorstellungen** (seit 22.12.2026 darstellend, ohne Aufgaben)
   - 4-stufiger Lernweg und Modellgrenzen-Dialog. Übungen, Reihenfolgeübung und „Stimmt das?“-Karten sind entfernt. Die fünf geforderten Fehlvorstellungen stehen als Sachaussagen „Im Modell gezeigt“ an der passenden Station; ein Knopf stellt jeweils den Modellzustand her, der sie widerlegt (Scheidewand, Klappen in Zeitlupe, Lungenarterien, echte Rottöne, geschlossene Acht).

## Geprüfte Technik & Abnahme (22.12.2026)
- **Automatisierte Rechen- und Inhaltstests (`node --test tests/physiology.test.mjs`):** 7/7 bestanden (passive Klappenlogik streng aus Druckgradienten, keine gleichzeitige Öffnung beider Klappenpaare, Rückfluss bei Klappenfehler, exakte 11-Stationen-Reihenfolge & O₂-Wechsel, realistisches Belastungsmodell, Vollständigkeit aller 12 Strukturen & 5 Fehlvorstellungen).
- **WebKit-Browserprüfung (Safari-Engine via Playwright):**
  - Geprüfte Ansichten: iPad quer (`1180 × 820`), iPad hoch (`820 × 1180`), Smartphone (`390 × 844`).
  - Ergebnis: **0 Konsolen-/Seitenfehler**, **0 externe Requests**, **0 px horizontaler Overflow** in allen Ansichten, **alle Bedienelemente ≥ 44 px**, **`prefers-reduced-motion: reduce`** verifiziert, gemessene Animationsleistung **60 FPS** auf Station 2 (Ziel ≥ 30 FPS).
  - Visuelle Prüfung aller gerenderten Bildschirmfotos inklusive Nachkorrekturen (WebKit-Lineargradient der Muskelkapillare auf Station 4, seitlicher Textrand im Ganzkörper-Kreislauf, 3-Segment-Filter im iPad-Hochformat, Klappenstatus-Schilder und einzeilige Kopfzeile).
- **GitHub-Pages-Kompatibilität:** rein statisches HTML/CSS/JS, relative Pfade, `.nojekyll`, keine externen CDNs, Gesamtgröße der Assets ~361 KB (deutlich unter dem 5-MB-Budget der Modellsammlung).
