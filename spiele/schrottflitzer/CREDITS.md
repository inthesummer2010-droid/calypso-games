# Schrottflitzer · Credits

Diese Credits erscheinen gekürzt auch im Spiel unter „© Credits“.

## Externe Assets

| Was | Urheber | Lizenz | Nachweis |
|---|---|---|---|
| 21 Soundeffekte und Jingles (Treffer, Crash, Mine, Schild, Frost, Aufnahme, Menüklicks, Countdown, Start-/Sieg-/End-Jingle) | **Kenney (www.kenney.nl)** – Pakete „Impact Sounds“, „Interface Sounds“, „Music Jingles“ | **CC0 1.0** (gemeinfrei) | Jede Datei mit Quellseite, Originaldatei und Änderung in [`ASSETS.md`](ASSETS.md); Lizenztexte in `public/assets/audio/licenses/` |

Die Kenney-3D-Pakete (Car Kit, Racing Kit, City Kit Industrial, Furniture Kit) wurden auf ihre Lizenz geprüft (CC0 1.0), **aber nicht eingebunden** – alle 3D-Modelle sind weiterhin selbst im Code erzeugt. Details siehe [`ASSETS.md`](ASSETS.md).

Für CC0 ist keine Namensnennung vorgeschrieben; der Dank an Kenney ist freiwillig.

Sonst wurden **keine** externen Modelle, Texturen, Bilder, Schriftarten oder Musikstücke verwendet.

## Selbst erstellt (im Projektcode erzeugt)

Alles Folgende ist prozedural im Quellcode erzeugt – es gibt dafür keine heruntergeladenen Dateien:

- **3D-Modelle:** die drei Arenen (Bunter Schrottplatz, Riesiges Kinderzimmer, Düstere Werkstatt) und die Testarena, Rampen, Deckungen, Dekoration; Karts in drei Formen (Klassik-Kart, Sand-Buggy, Seifenkiste); sieben Tierfahrer (Hase, Fuchs, Frosch, Bär, Katze, Ente, Waschbär) mit Helm; Lackierungen und Muster; Team-Fähnchen.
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
