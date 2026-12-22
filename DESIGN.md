# Designsystem – Herz und Blutkreislauf (Anatomisches Präparat)

**Grundlage:** Lernmodell-Designsystem „Anatomisches Präparat“ (Referenz: `modellauge-3d` / Das Auge, Version 1.0, sowie die Parallelmodelle `atmung-3d`, `kniegelenk-3d` und `zelle`).

## 1. Leitidee
Herz und Blutkreislauf erscheinen als ruhige, sorgfältig ausgeleuchtete anatomische Lehrpräparate auf warmem, hellem Papiergrund. Die Oberfläche wirkt wie ein zurückhaltendes Ausstellungsetikett: keine Dashboard-Kacheln, keine dekorativen Effekte, kein Lehrkräftebereich. Jede Farbe, Linie, Verformung und Zahl dient unmittelbar dem fachlichen Verständnis.

## 2. Farbpalette & Materialität

| Rolle | Token | Wert | Verwendung |
|---|---|---|---|
| Papier | `--paper` | `#F6EEE5` | Grundfläche |
| Lichtmitte | — | `#FFF8ED` | Sanfte radiale Aufhellung hinter dem Exponat |
| Papierrand | — | `#EDE0D0` | Leichte Randabdunkelung |
| Tinte | `--ink` | `#282725` | Haupttext, Leitfragen, Überschriften |
| Sekundärtext | `--muted` | `#6D625A` | Bildunterschriften, Einheiten, Hinweise |
| Petrol | `--teal` | `#086C68` | Aktive Zustände, primäre Aktionen, Auswahl |
| Tiefpetrol | `--deep` | `#07534F` | Schrift auf hellen Bedienelementen |
| Trennlinie | `--line` | `#C5B7A5` | Ruhige Trennregeln statt schwerer Rahmen |
| Helle Fläche | `--white` | `#FFFAF4` | Dialoge, kompakte Info- und Kartenflächen |
| Fokusring | `--focus` | `#BA6A13` | Tastaturfokus (`3 px`, `3 px` Abstand) |

**Fachliche Materialfarben (abgeleitet aus Herz I & Herz II):**
- **Herzmuskulatur (Myokard):** warmes Geweberot `#DA8D7A` bis `#8C392C` (vertieft sich während der Kontraktion und verdickt sich sichtbar nach innen).
- **Epikardiales Fettgewebe:** warmes Ockergelb `#EDD08D` bis `#C79B49`.
- **Herzklappen & Sehnenfäden:** cremeweiß-perlmutt `#FBF6EE` bis `#DCCBB5`.
- **Sauerstoffreiches Blut:** klares Karminrot `--rich` (`#C2362B`).
- **Sauerstoffarmes Blut:** gedämpftes Stahlblau `--poor` (`#2F5F87`) als didaktische Merkfarbe – mit verbindlichem Texthinweis und direktem Umschalter auf **echte Rottöne** (`--poor-natural: #6E232A`, Dunkelrot). Fließrichtungspfeile und `O₂`-Kennzeichnungen sichern die Verständlichkeit unabhängig von der Farbe.

Hintergrund exakt nach Referenz:  
`radial-gradient(ellipse at 42% 38%, #fff8ed 0, #f6eee5 55%, #ede0d0 100%)`.

Die Originalillustrationen (`assets/herz-schnitt.jpg` und `assets/koerper-kreislauf.jpg`) verbinden sich über `mix-blend-mode: multiply` und weiche radiale Randmasken nahtlos mit dem Papiergrund.

## 3. Typografie
- **UI & Leitfrage:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`, Basis `16 px / 1.45`.
- **Leitfrage (`h1`):** `clamp(1.5rem, 2.7vw, 2.3rem)`, Gewicht `760`, Zeilenhöhe `1.12`, Laufweite `-0.03em`. Pro Station genau eine sachliche Frage.
- **Sammlungstitel & Fachüberschriften (`h2`):** `Georgia, serif`, fett; unter dem Titel der Petrolstrich (`52 × 5 px`, mobil `40 × 4 px`).
- **Zahlenwerte & Einheiten:** `font-variant-numeric: tabular-nums`, Petrol/Tiefpetrol.
- Flattersatz mit `hyphens: auto`; `text-wrap: pretty` ab Tablet-Breite.

## 4. Layout, Raster & Navigation
- **Abstandsraster:** ausschließlich `4, 8, 12, 16, 24, 32, 48 px`.
- **App-Rahmen:** `max-width: 1550 px`, Außenabstand `16 px` bis `48 px` (inkl. `safe-area-inset`).
- **Kopfzeile (`.top`):** Sammlungstitel links; kompakte Aktionsleiste rechts (`Modellgrenzen`, `Lernweg · Schritt/Gesamtzahl`, `‹ Zurück`, `Weiter: … ›`) einzeilig auf Desktop und iPad quer.
- **Bühne & Steuerung:** zweispaltig (`minmax(0, 1fr) 320px`, ab `1000 px` `280px`), ab `700 px` einspaltig (Exponat zuerst, Steuerung direkt darunter).
- **Vertiefung ab Jg. 7/8:** dezent klappbare `<details class="deep-box">`-Abschnitte direkt in den Informationskarten, damit Jg. 5/6 ruhig und übersichtlich bleibt.

## 5. Barrierefreiheit, Leistung & Mobilbetrieb
- Alle interaktiven Bedienelemente (Knöpfe, Auswahllisten, Schieberegler, Zahlenfeld, Zusammenfassungen, Bildetiketten) sind mindestens `44 px` hoch.
- Vollständige Tastaturbedienung, sichtbarer Fokusring (`3 px solid #BA6A13`, `3 px` Abstand), `aria-live="polite"` für dynamische Zustände.
- `prefers-reduced-motion: reduce`: Keine automatisch laufenden Animationen beim Start; alle Stationen bleiben über Schritte, Regler und statische Richtungspfeile voll nutzbar.
- Ressourcenschonende Animationsschleife: `requestAnimationFrame` läuft nur auf der aktiven Station und pausiert automatisch bei Tab-Wechsel (`visibilitychange`). In WebKit gemessen: **60 FPS** (Ziel ≥ 30 FPS).
- Kein Scroll-Lock (`touch-action: manipulation` bzw. `pan-y`), kein horizontaler Overflow bei `1180 × 820`, `820 × 1180` und `390 × 844`.
