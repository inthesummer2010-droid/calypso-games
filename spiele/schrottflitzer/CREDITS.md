# Schrottflitzer · Credits

Diese Credits erscheinen gekürzt auch im Spiel unter „© Credits“.

## Externe Assets

| Was | Urheber | Lizenz | Nachweis |
|---|---|---|---|
| 21 Soundeffekte und Jingles (Treffer, Crash, Mine, Schild, Frost, Aufnahme, Menüklicks, Countdown, Start-/Sieg-/End-Jingle) | **Kenney (www.kenney.nl)** – Pakete „Impact Sounds“, „Interface Sounds“, „Music Jingles“ | **CC0 1.0** (gemeinfrei) | Jede Datei mit Quellseite, Originaldatei und Änderung in [`ASSETS.md`](ASSETS.md); Lizenztexte in `public/assets/audio/licenses/` |

**3D-Modelle (08.11.2026):** 26 GLB-Dateien, CC0 1.0, lokal unter `public/assets/models/downloads/`. Autoren: **Quaternius** (Fahrzeuge, Tiere, Container, Reifen, Möbel, Rampe, Rohre, Fässer) und **Kenney** (zwei Werkbänke). Bezogen über Poly Pizza. Vollständige Tabelle mit Quellseite, Download-URL, Dreiecken und Änderungen: `public/assets/models/manifest.json` und [`ASSETS.md`](ASSETS.md). Lizenztext: `public/assets/models/LICENSE_CC0-1.0.txt`.

Die großen Kenney-ZIPs (Car Kit, Racing Kit, City Kit Industrial, Furniture Kit) bleiben **nicht** eingebunden: der Download läuft über einen kurzlebigen signierten Link. Von den 26 GLBs sind 23 im Spiel sichtbar. **Wolf**, **Ramp** und die einzelne **Pipe** liegen nur lokal bei und werden nicht geladen (Wolf ist kein Bär; die Rampe passt nicht auf die Fahrkeile; an den Wänden hängt die Datei `pipes`, nicht `pipe`). Ein fertiges Kranmodell lag nicht vor; der Schrottplatz-Kran bleibt prozedural. Stand dieser Zuordnung: 08.11.2026.

Für CC0 ist keine Namensnennung vorgeschrieben. Empfohlen: „<Titel> by <Autor> (CC0 1.0) via Poly Pizza“.

Sonst wurden **keine** weiteren externen Modelle, Texturen, Bilder oder Schriftarten verwendet.

## Selbst erstellt (im Projektcode erzeugt)

Alles Folgende ist prozedural im Quellcode erzeugt – es gibt dafür keine heruntergeladenen Dateien:

- **3D-Modelle, die bleiben:** Arenen, die befahrbaren Rampen (Keile, nicht die Ramp-GLB), der Schrottplatz-Kran, Waffen am Kart, Team-Fähnchen, das offene Spieler-Kart. Katze, Ente, Waschbär und der Bär bleiben prozedurale Fahrer. Die drei Auto-GLBs stehen geparkt auf dem Schrottplatz und ersetzen das Spieler-Kart nicht.
- **Waffen und Effekte:** Waffenmodelle am Kart (Raketenwerfer, MG, schweres Geschütz, Kanone, Frostwerfer, Boxhandschuh-Arm, Minenleger, Megabombe, Schildgenerator), Geschosse, Mine mit Warnleuchte, Schild- und Frosthülle, Megabombe mit Gefahrenring und Countdown, Explosionswolken, Waffenkisten mit Leuchtkern und Bodenring.
- **Oberfläche:** HUD, Menüs, Garage, Lobby, Touch-Bedienelemente, Schilder, Bodenmarkierungen, Logo-Schriftzug und SVG-Favicon (`public/favicon.svg`).
- **Klang:** Motorgeräusche, Explosionen und die Hintergrundmusik werden zur Laufzeit mit WebAudio synthetisiert (`src/audio/synth.ts`).

Es wurden **keine KI-generierten Bilder, Modelle oder Klänge** als Dateien eingebunden. Der Quellcode wurde mit Unterstützung von KI-Assistenten geschrieben (siehe `TESTERGEBNISSE.md`).

**Schriften:** Es werden nur die auf dem Gerät vorhandenen Systemschriften verwendet (z. B. „Trebuchet MS“, Arial); keine Schriftdateien werden ausgeliefert.

## Software-Bibliotheken

| Paket | Lizenz | Verwendung | Lizenztext |
|---|---|---|---|
| three.js 0.180.0 | MIT, © three.js authors | 3D-Darstellung, im Spiel-Build enthalten | `licenses/three.js-LICENSE.txt` |
| ws 8.18.3 | MIT, © Einar Otto Stangvik u. a. | WebSocket-Server (nur `server/`) | `licenses/ws-LICENSE.txt` |

Entwicklungswerkzeuge (Vite, TypeScript, Vitest, Playwright, tsx) werden nicht mit dem Spiel ausgeliefert; ihre Lizenzen liegen in `node_modules` nach `npm ci`.

## Figuren und Marken

Alle Figuren (Hoppel der Hase, Flinky der Fuchs, Quak der Frosch, Brumm der Bär, Minka die Katze, Schnatter die Ente, Racker der Waschbär) sind eigene Erfindungen für dieses Spiel. Es werden keine geschützten Figuren oder Marken verwendet.

## Grafik-Upgrade (November 2026)

- Alle neuen Formen (abgerundete Kisten, Autos, Arenen Neon-Stadt, Feuer-und-Eis-Vulkan, Sternen-Himmelsinseln, Gadgets, Tunnel, Tiefgarage, Himmelsschanze), Farbverläufe, Himmel, Sterne, Nebel und Partikel werden **im Code erzeugt** (prozedural). Es wurden **keine** Bild-, Modell- oder Klangdateien heruntergeladen oder eingebunden.
- Glanz-Umgebung für Lack und Metall: `RoomEnvironment` aus den three.js-Beispielen (Teil von three.js, MIT-Lizenz, siehe `licenses/three.js-LICENSE.txt`).
- Nachbearbeitung (Bloom, FXAA, OutputPass, EffectComposer): ebenfalls aus three.js (`three/examples/jsm`, MIT).
- Damit gilt weiterhin: nur eigene oder CC0-/MIT-Bestandteile, keine Fremdassets mit unklarer Lizenz.
