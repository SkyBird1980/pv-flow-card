# System-Prompt: `pv-flow-card` — Komplettspezifikation und Neuerstellungsvorlage

Dieses Dokument beschreibt die Home-Assistant-Lovelace-Card `pv-flow-card`
vollständig. Es soll ausreichen, die Card **von Grund auf neu zu erstellen**
(ohne den bestehenden Code zu lesen). Gleichzeitig ist es die Regelsammlung
für Änderungen am bestehenden Stand. Lies es vollständig, bevor du Code
schreibst. Am Ende steht eine Vollständigkeits-Checkliste — nach dem Umbau
alles abhaken.

Maßgeb ist immer der **Code als Verhaltensbeschreibung**: Weicht diese
Dokumentation vom Ist-Stand ab, gilt der Code; die Vorlage muss dann
korrigiert werden.

## 1. Was die Card ist

- Animierter PV-Energiefluss-Dashboard als **einzige** Vanilla-JS-Datei
  `pv-flow-card.js` (Lovelace-Typ `custom:pv-flow-card`).
- Ein SVG (`viewBox="0 0 900 528"`) zeigt: Himmelstreifen mit Sonne/Mond/
  Sternen/Wolken und gestricheltem Sonnenlauf-Bogen, Karten für die
  PV-Strings (1–4), Haupt-WR, Balkonkraftwerk (OpenDTU), Haus, Speicher und
  Netz, dash-fluss-animierte Pfeile zwischen den Karten, klickbare Werte
  (HA-Verlaufsdialog) und eine Fußzeile mit Tagesbilanz.
- Zwei Custom Elements: `pv-flow-card` (Karte) und `pv-flow-card-editor`
  (Konfigurations-Dialog).
- Mehrsprachig: Deutsch (Standard) und Englisch über die Option `language`.

## 2. Harte Rahmenbedingungen

1. **Keine externen Abhängigkeiten, kein Build** — die Datei läuft direkt als
   `<script type="module">` in HA. Kein npm, kein Framework, kein Minify.
   ES2020-Syntax ist okay, kein TypeScript.
2. Dateikonvention: UTF-8 **ohne BOM**, **CRLF**-Zeilendenden. nie
   PowerShell-`Set-Content`/`-replace` zum Editieren (erzeugt BOM/CP1252 und
   beschädigt UTF-8) — nur Edit-Tools verwenden.
3. Versionskonstante `PVC_VERSION` (Zeile 2) + `window.pvFlowCardVersion =
   PVC_VERSION` (Debug in der Browser-Konsole). Bei jeder Inhaltsänderung
   bumpen (Schema siehe 13.).
4. Repo-Inhalt: `pv-flow-card.js`, `README.md`, `PROMPT.md`,
   `release_notes/release_notes_v<version>.md`, `reference/` (Referenz-
   Snapshot der Card für den Neuaufbau — Pflege-Regeln in
   `reference/README.md`). Test-Skripte (jsdom) liegen bewusst NICHT im
   Repo — keine Dependencies im Repo.

## 3. Dateiaufbau (Reihenfolge in `pv-flow-card.js`)

1. `PVC_VERSION` + Window-Export.
2. `PVC_I18N` — Sprachentabelle de/en (siehe 6.5).
3. Sonnen-Physik-Helfer auf Modul-Ebene: `PVC_DEG`, `pvcDeclination`,
   `pvcElevAzim`, `pvcSunPath`, `pvcSunXY` (siehe 6.6).
4. `class PvFlowCard extends HTMLElement` (Karte).
5. `class PvFlowCardEditor extends HTMLElement` (Editor).
6. Registrierung, geguardet:
   `customElements.define('pv-flow-card', …)`,
   `customElements.define('pv-flow-card-editor', …)` (je nur wenn nicht
   schon registriert) und
   `window.customCards.push({ type: 'pv-flow-card', name: 'PV Flow Card',
   description: 'Animierter PV-Energiefluss mit Speicher' })`.

## 4. Karte: Lifecycle

- `setConfig(c)`: speichert nur `this._c = c || {}` — kein Render hier.
- `set hass(h)`: Guard `if (!h || !h.states) { this._h = h; return; }`
  (HA kann `hass=null` liefern). Danach: alle Anzeigewerte aus `h.states`
  berechnen, **komplettes SVG als String neu bauen**, `ha-card`-Wrapper mit
  Inline-`<style>` und `<svg>` zusammensetzen, Render-Guard
  `if (html === this._last) return;`, dann `this.innerHTML = html` und
  `_startAnim()` aufrufen.
- `getCardSize()`: Höhe = `900 / aspect` (falls `aspect` gesetzt, sonst 528);
  Rückgabe `max(1, round(Höhe / 50))` (HA-Zeilen à ~50 px).
- `static getConfigElement()`: `document.createElement('pv-flow-card-editor')`.
- `static getStubConfig()`: `{ type: 'custom:pv-flow-card' }`.
- `disconnectedCallback()`: rAF-Loop abbrechen (`cancelAnimationFrame`).

## 5. Karte: Helfer, Config-Datenmodell, Schwellen

### 5.1 Lesehelfer (alle innerhalb `set hass()`)

- `langEn = cfg.language === 'en'`; `T = PVC_I18N[langEn ? 'en' : 'de']`.
- `dec(v, d)`: `v.toFixed(d)` mit Komma (de) bzw. Punkt (en) als Dezimaltrenner.
- `f(v)`: `Math.round(v).toLocaleString(langEn ? 'en-US' : 'de-DE')`
  (Tausender-Trennung Sprach-abhängig).
- `n(id)`: `parseFloat(state)`, bei fehlender Entität/NaN **0** — nie NaN
  weiterreichen. Neue Entitäten immer über `n()` lesen.
- `ok(id)`: Entität vorhanden und State nicht `unavailable`/`unknown`.
- `esc(t)`: escaped `&`, `<`, `>` (SVG-Text; Nutzer-Labels könnten sonst
  das Rendering brechen).
- `eid(k)`: `cfg.entities[k] || DEFAULT_ENTITIES[k] || k` — Config hat
  Vorrang vor Default, beides fehlt → Key selbst (liefert safe `n()=0`).
- `sl(k, d)`: `esc(cfg.labels[k] || d)` — explizite Nutzer-Labels haben
  immer Vorrang vor dem Render-/Sprach-Default.
- `mi(key)`: liefert die Entitäts-ID eines klickbaren Werts oder `''`
  (fehlend/`unavailable`/`unknown`) — Basis für more-info (siehe 8.).
- `miAttr(ent)`: `' class="pvc-cl" data-ent="…"'` oder `''`.

### 5.2 `DEFAULT_ENTITIES` (Vollständig)

| Key | Default-Entität | Bedeutung |
|---|---|---|
| `sun` | `sun.sun` | Sonnenstand (Attribute elevation/azimuth) |
| `wr_ac` | `sensor.wechselrichter_ac_power` | Haupt-WR AC |
| `bkw_ac` | `sensor.opendtu_ac_power` | Balkonkraftwerk AC |
| `bkw_ch1`…`bkw_ch4` | `sensor.bkw_ch1_power`…`_ch4_power` | BKW-Kanäle |
| `bkw_dc` | `sensor.opendtu_dc_power` | BKW DC |
| `battery_power` | `sensor.wechselrichter_battery_power` | Speicherleistung (negativ = laden) |
| `battery_soc` | `sensor.wechselrichter_battery_soc` | Speicher-Ladezustand % |
| `grid` | `sensor.ksem_ac_meter_watts` | Netz (>0 Bezug, <0 Einspeisung) |
| `grid_hz` | `sensor.ksem_ac_meter_hz` | Netzfrequenz |
| `grid_v_a`/`grid_v_b`/`grid_v_c` | `sensor.ksem_ac_meter_phase_voltage_an/bn/cn` | L1/L2/L3-Spannung |
| `house` | `sensor.hausenergie_geglattet` | Hausverbrauch |
| `autarky_day` | `sensor.wechselrichter_autarky_day` | Autarkie heute % |
| `wr_day` | `sensor.wechselrichter_energy_pv1_day` | WR-Ertrag Tag 1 (kWh) |
| `wr_day2` | `sensor.wechselrichter_energy_pv2_day` | WR-Ertrag Tag 2 (kWh) |
| `bkw_day` | `sensor.opendtu_yield_day` | BKW-Ertrag Tag (kWh) |
| `export_day` | `sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag` | Einspeisung Tag (Wh!) |

**Ohne Default (optional, nur wenn in Config gesetzt):** `pv_dc1`, `pv_dc2`,
`wr_dc3`, `wr_dc4` (PV-Strings 1–4, W), `battery_kwh` (Restkapazität direkt,
kWh), `wr_dc3_day`, `wr_dc4_day` (String-Tageserträge, kWh). Diese Keys
kommen in `DEFAULT_ENTITIES` NICHT hinein (Regel 10.7).

### 5.3 Config-Optionen (Vollständig)

| Option | Typ | Default | Wirkung |
|---|---|---|---|
| `language` | `'de'`/`'en'` | `de` | Alle Anzeigetexte + Zahlen-/Zeitformat |
| `grid_invert` | bool | `false` | Dreht das Netz-Vorzeichen (`grid = -grid`) |
| `show_all_arrows` | bool | `false` | Debug: alle bedingten Pfeile/Labels mit Dummy-Breiten dauerhaft zeigen |
| `footer` | bool | `true` | Fußzeile an/aus (Render-Gate `cfg.footer !== false`) |
| `show_sun_path` | bool | `true` | Sonnenlauf-Bogen an/aus (Gate `cfg.show_sun_path !== false`) |
| `aspect` | Zahl | – | CSS `aspect-ratio` der Karte + `getCardSize()` |
| `width` | String (z. B. `"75%"`) | – | Kartenbreite |
| `max_width` | Zahl (px) | – | Maximale Kartenbreite |
| `battery_capacity_kwh` | Zahl (kWh) | – | Gesamtkapazität Speicher → Rest-kWh = SoC/100 × Kapazität, **solange** keine `battery_kwh`-Entität gesetzt ist (die hat Vorrang) |
| `entities` | Objekt | – | Entitäts-Zuordnung (siehe 5.2, `eid()`) |
| `labels` | Objekt | – | Text-Overrides (siehe 6.7, `sl()`) |

Breiten-Logik im Render: `width` wenn gesetzt, sonst `100%`; `max-width:
<max_width>px`; `aspect-ratio: <aspect>`; immer `display:block;
box-sizing:border-box; margin-left/right:auto`.

### 5.4 Schwellen und Zustandslogik (exakt)

- `charging = battP < -20` (negative Leistung = **laden**),
  `discharging = battP > 20`.
- `importing = grid > 15`, `exporting = grid < -15`.
- Pfeil-Gate: `flow(...)` gibt bei `w < 15` leerstring zurück — Pfeile
  verschwinden unter 15 W automatisch.
- `pvDc = dcOst + dcWest + bkw_dc` (Anzeigesumme, ohne String 3/4).
- `sunOn = pvDc > 30 && sunAbove !== false` — die Sonne **rotiert nur bei
  aktiver PV-Erzeugung** (sonst still, Opazität 0.4).
- `isNight = sunAbove === false`.
- `hoymilesSurplus = max(0, bkw − house)`;
  `surplusToBatt = hoymilesSurplus > 30 && charging && kAc < 0` — der
  Haupt-WR lädt den Speicher und bezieht dafür AC (negative AC-Leistung).
- `soc` geklemmt auf 0–100.
- Rest-kWh: `battery_kwh`-Entität gesetzt → deren Wert; sonst
  `capKwh > 0 ? soc/100 * capKwh : 0`.
- `odOnline = ok(bkw_ac) || ok(bkw_ch1)`.
- Einspeise-Split: `tot = max(1, |kAc| + |bkw|)`;
  `kEx = ex * |kAc| / tot`; `fEx = ex − kEx` mit `ex = -grid` (nur wenn
  `exporting`). Gates: `kOn = ok(wr_ac) && |kAc| ≥ 15`,
  `fOn = ok(bkw_ac) && |bkw| ≥ 15`. Absolutwerte, weil AC negativ sein kann.
- Kanäle: nur angezeigt wenn `ok()` **und** Wert ≠ 0; max. 2 pro Zeile,
  getrennt mit ` · `; keine aktiven → `odOnline ? T.noChannels :
  T.channelsOffline`.
- `expDay = n(export_day) / 1000` (Wh → kWh);
  `kDay = wr_day + wr_day2 + wr_dc3_day + wr_dc4_day`; `fDay = bkw_day`.

## 6. Rendering

### 6.1 Koordinatensystem und Leinwand

- Alle Geometrien in **viewBox-Einheiten** (0–900 × 0–528), nie Pixel.
- Himmelstreifen: `rect (0, 0, 900, 116)` rx 14. Die Karten starten ab
  y ≈ 90 — Himmels-Deko nicht unter y ≈ 116 legen.
- `<svg style="width:100%;height:auto;display:block">`.
- Inline-`<style>` (wird bei jedem Render mitgebaut):
  `.pvc-out { paint-order:stroke; stroke:#000000; stroke-width:3px;
  stroke-linejoin:round }` (konturierter Text), `.pvc-cl { cursor:pointer }`,
  `.pvc-cl:hover { opacity:0.75 }`, `.pvc-f { stroke-dasharray:9 13 }`
  (Fluss-Pfeile), `.pvc-pulse { animation:pvc-pls 1.6s ease-in-out infinite }`
  + `@keyframes pvc-pls { 0%,100% {opacity:0.9} 50% {opacity:0.4} }`.

### 6.2 Farben (Konstanten am Verwendungsort)

`AMBER #f59e0b` (PV DC), `AC #fbbf24` (AC-Fluss), `CHG #34d399` (Laden),
`DIS #a78bfa` (Entladen), `IMP #ef4444` (Netzbezug), `EXP #22c55e`
(Einspeisung). Himmel Nacht `#0b1026 → #1c2a5e`, Tag `#7ec3ec → #c9e8fa`
(lineare Gradienten, `pvc-skyN`/`pvc-skyD`). Text: Primär
`var(--primary-text-color)`, Sekundär `var(--secondary-text-color)`;
Kartenfläche `var(--ha-card-background, var(--card-background-color,
#ffffff))`, Kartenrand `rgba(128,128,128,0.45)`.

### 6.3 SVG-Helfer

- `box(x, y, w, h, lines)`: `rect` rx 12, Kartenfläche + rand, dahinter die
  Textzeilen.
- `lbl(x, y, t, size, fill, weight, ent)`: `<text text-anchor="middle">`,
  `font-size = (size || 12) * 1.35`, optional `font-weight`, fill-Default
  Primärfarbe; `ent` (7. Argument) wird via `miAttr` angehängt (klickbar).
- `lblO(...)`: wie `lbl`, aber Klasse `pvc-out` (schwarze Kontur via
  `paint-order:stroke`) + `pvc-cl`/`data-ent` wenn `ent` — für Text auf
  buntem/pulsierendem Grund (Speicher-Füllung).
- `mk(id, c)`: Pfeilspitzen-Marker (`viewBox 0 0 10 10`, `refX 7 refY 5`,
  `markerWidth/Height 6.5`, `orient auto`, Pfad `M0 0 L10 5 L0 10 z`).
  Defs: `a`=AMBER, `b`=AC, `c`=CHG, `d`=DIS, `e`=IMP, `f`=EXP.
- `flow(id, x1, y1, x2, y2, farbe, w)`: der Flusspfeil. Bei `w < 15` → `''`.
  Sonst zwei Pfade: Grundlinie (opacity 0.25, Breite 2) + Dash-Pfad
  (Klasse `pvc-f`, Breite 3, `stroke-linecap:round`,
  `marker-end:url(#ar<id>)`). An den Dash-Pfad:
  - `data-dur = min(4, max(0.6, 700 / w))` — Geschwindigkeit folgt Leistung,
  - `data-ph` — Startversatz **nur aus der statischen Geometrie**:
    `((x1*7 + y1*13 + x2*17 + y2*23) % 22 + 22) % 22`,
  - `data-k = "x1_y1_x2_y2"` — Geometrie-Schlüssel für den Offset-Akkumulator.

### 6.4 Zeichnen-Reihenfolge (wichtig für Überlappungen)

Himmel (Gradient + Sterne/Wolken) → Sonnenlauf-Bogen → Sonne/Mond →
Marker-Defs → **alle Karten** → **alle Pfeile** (`flows` gesammelt, danach
eingefügt) → rotierte Pfeil-Labels → Fußzeile. Pfeile liegen immer über den
Karten; neue Karten im Code VOR dem Pfeil-Block einfügen.

### 6.5 `PVC_I18N` (Vollständig, de/en)

| Key | de | en |
|---|---|---|
| `night` | Nacht | Night |
| `noChannels` | Keine Kanäle aktiv | No channels active |
| `channelsOffline` | Kanäle offline (WR aus) | Channels offline (inverter off) |
| `charging` | Lädt | Charging |
| `discharging` | Entlädt | Discharging |
| `idle` | Hält | Idle |
| `gridImport` | Bezug | Import |
| `gridExport` | Einspeisung | Export |
| `chargeSurplus` | Laden ← Überschuss | Charge ← Surplus |
| `houseTitle` | Haus | House |
| `houseSub` | Verbrauch (geglättet) | Consumption (smoothed) |
| `wrTitle` | Haupt WR | Main WR |
| `bkwTitle` | Balkonkraftwerk | Balcony PV |
| `gridTitle` | Netz (KSEM) | Grid (KSEM) |
| `batteryLabel` | Speicher | Battery |
| `pv1Sub` / `pv2Sub` | 6,15 kWp | 6.15 kWp |
| `footerAutarky` | Autarkie heute␣ | Self-sufficiency today␣ |
| `footerPv` | PV gesamt␣ | PV total␣ |
| `footerExport` | Einspeisung heute␣ | Export today␣ |
| `footerWr` | Haupt-WR heute␣ | Main WR today␣ |
| `footerBkw` | Balkonkraftwerk heute␣ | Balcony PV today␣ |

(␣ = Schluss-Leerzeichen — die Fußzeilen-Keys werden direkt mit dem Wert
verkettet.) Alle Card-Texte kommen aus `T.*` bzw. `sl(key, T.key)`; Nutzer-
Labels (`labels:`) haben immer Vorrang.

### 6.6 Sonne: Physik, Abbildung, Szenen-Elemente

**Helfer (Modul-Ebene, `PVC_DEG = π/180`):**

- `pvcDeclination(dayOfYear) = 23.44 * sin(PVC_DEG * 360 * (284 + dayOfYear) / 365)`
  (grobe Deklination, ±0.3°).
- `pvcElevAzim(lat, lon, dayOfYear, hour)` — lokaler Sonnenstand in
  (elev, azim); `hour` = lokale Dezimalstunden. Stundenwinkel
  `ha = 15° * (hour − 12)`;
  `sinE = sin(lat)sin(d) + cos(lat)cos(d)cos(ha)`; `elev = asin(sinE)`;
  `azim = (180 + atan2(sin(ha), cos(ha)sin(lat) − tan(d)cos(lat))) % 360`.
  Azimut-Konvention HA: 0=Nord, 90=Ost, 180=Süd, 270=West. Die
  Längengrad-Korrektur der wahren Ortszeit fehlt absichtlich (Bahn passt zur
  Uhrzeit). Der Parameter `lon` steht nur aus Kompatibilität zur
  Screensaver-Formel in der Signatur und wird nicht gerechnet.
- `pvcSunPath(lat, lon, dayOfYear)`: Punkte `[elev, azim]` mit `elev > 0`,
  5-Minuten-Schritte über 24 h.
- `pvcSunXY(elev, azim)` — **die** zentrale Abbildung (viewBox 900×528,
  Himmel y 0–116):
  `fx = clamp01((azim − 90) / 180)`, `fy = clamp01(elev / 90)`,
  `x = 40 + fx * 820`, `y = 52 − sqrt(fy) * 28`.
  Das heißt: Azimut 90° (Ost) → x=40, 270° (West) → x=860; Elevation
  0° → y=52, 90° → y=24. **KEIN >300°-Folding** — eine solche Faltung
  knotet den Sommer-Sonnenuntergang (az > 300°) links ein. Die sqrt-Skala
  hält die tiefe Wintersonne sichtbar auf- und absteigend.

**Sonnen-Positions-Fallback-Kette (in dieser Reihenfolge):**

1. `sun.sun`-Entität mit numerischem `elevation`-Attribut →
   `sunAbove = elevation > 0`, Position via `pvcSunXY`.
2. `zone.home` mit `latitude`/`longitude`-Attributen →
   `pvcElevAzim(lat, lon, dayOfYear, lokale Dezimalstunde)` → `pvcSunXY`.
3. Reine Uhrzeit-Näherung: `frac = (t − 7.5) / 9` (ca. 07:30–16:30),
   `sunX = clamp(40, 860, 40 + frac*820)`,
   `sunY = clamp(24, 52, 52 − sin(clamp01(frac)*π) * 28)`,
   `sunAbove = frac > 0 && frac < 1`.

`dayOfYear = ceil((now − new Date(year, 0, 0)) / 86400000)`.

**Sonne ist zweischichtig:** Strahlenkranz `PVC_RAYS_B64` (Radius 36,
Bild 72×72) in einer `.pvc-spin`-Gruppe (`data-ox`/`data-oy` = Sonnenzentrum;
Klasse nur wenn `sunOn`) **unter** dem stillstehenden Körper
`PVC_SUN_BODY_B64` (Körper-Radius `round(36 * 0.71)` = 26, Bild 52×52).
Beide Ebenen: Opazität 1 bei `sunOn`, sonst 0.4. **Die beiden Base64-Konstanten
(PNG-Grafiken) müssen 1:1 aus der bestehenden Datei übernommen
werden** — aus Text sind sie nicht reproduzierbar; der
Referenz-Snapshot `reference/pv-flow-card.js` liefert sie 1:1.

**Sonnenlauf-Bogen** (`cfg.show_sun_path !== false` und Zone mit
lat/lon vorhanden): `pvcSunPath` → jeder Punkt via `pvcSunXY` → Polyline-`<path>`
(`M`/`L`-Kette, 1 Nachkommastelle), `stroke-dasharray="7 5"`, Breite 1.5,
Farbton Tag `#334155` Opazität 0.5 / Nacht `#cbd5e1` Opazität 0.45. Sonne
und Bogen rechnen über dieselbe Abbildung — die Sonne liegt exakt auf der
Bahn. Nie separate Koordinatenformeln erfinden.

**Nacht-Zweig** (`sunAbove === false`): Halbmond oben mittig bei (450, 52):
Glow-Kreis r 26 `#cbd5e1` Opazität 0.10; Mond-Sichel (18er-Bogenpfad,
`#e2e8f0`); Gesicht = zwei geschlossene Augen (`q3 3 6 0` bei x−16/x−8,
y−4) + Lächeln (`q5 4 10 0` bei x−13, y+5), Stroke `#64748b` Breite 1.6,
`stroke-linecap:round`; Text `T.night` bei (450, 88), Größe 11.

**Sternenfeld (nur Nacht):** 18 fixe Positionen
`[35,22] [95,58] [160,18] [225,66] [290,30] [350,70] [420,16] [560,24]
[625,62] [690,18] [755,55] [820,28] [865,68] [505,60] [120,38] [330,48]
[600,40] [780,42]`; Radius 1.8 wenn `i % 3 === 0` sonst 1.2, weiß; Funkeln
per rAF (siehe 7.2), Phase `(i * 0.47) % 3.2`, Dauer `2.6 + (i % 4) * 0.5`.

**Wolken (nur Tag):** drei, bei (240, 46, Scale 1), (520, 30, 0.8),
(790, 52, 0.65); je Wolke 4 weiße Ellipsen
(`26/11 @ 0,0`, `16/9 @ 18,−5`, `14/8 @ −16,−3`, `13/8 @ 2,−9`),
Gruppen-Opazität 0.85; driftet dauerhaft von links nach rechts mit Wrap
(siehe 7.2).

### 6.7 Karten (exakte Geometrie)

Alle Boxen via `box(x, y, w, h, …)`. Titel/Sub in Sekundärfarbe, Werte
fett + klickbar (more-info), wo in 8. aufgeführt.

| Karte | Box (x,y,b,h) | Zeilen (x, y, Größe, Fett/semifett) |
|---|---|---|
| PV 1 (nur `ostOn`) | (90, 98, 140, 60) | Titel (160, 118, 13); Wert `… W` (160, 140, 17, fett, `pv_dc1`); Sub `pv1_sub` (160, 153, 10) |
| PV 2 (nur `westOn`) | (266, 98, 136, 60) | wie PV 1 bei x=334, `pv_dc2` |
| PV 3 (nur `wr3On`) | (430, 98, 140, 60) | wie PV 1 bei x=500, `wr_dc3`; Sub `wr3_sub` nur wenn nicht leer |
| PV 4 (nur `wr4On`) | (94, 300, 136, 60) | wie PV 1 bei x=162, `wr_dc4`; Sub `wr4_sub` nur wenn nicht leer |
| Haupt-WR | (258, 212, 152, 64) | Titel (334, 231, 13); Wert `… W AC` (334, 252, 16, fett, `wr_ac`); `DC … W` (334, 268, 10) — DC-Summe nur PV1+PV2 |
| Haus | (540, 206, 160, 80) | Titel (620, 226, 13); Wert (620, 250, 17, fett, `house`); Sub (620, 268, 10) |
| Balkonkraftwerk | (690, 90, 175, bkwH) | Titel (777, 106, 11, semifett); Sub `OpenDTU (Hoymiles)` (777, 122, 10); `… W AC` (777, 142, 15, fett, `bkw_ac`); Kanalzeilen ab y 157, Schritt 11, Größe 8.5; Wp-Zeile `3× 430 Wp` (777, chY+3, 9); `bkwH = 88 + max(0, Kanalzeilen − 1) * 11` |
| Speicher | Körper (298, 344, 70, 106) rx 10, Pol (320, 336, 26, 8) rx 2 | Füllung (304, 348+(94−bh), 58, bh=94·soc/100) rx 6, Opazität 0.85, Farbe CHG/DIS/`#64748b`, Klasse `pvc-pulse` bei lade/entlade; `lblO`-Texte bei x 333: SoC `%` (400, 19, fett, `battery_soc`); Leistung `±… W` (418, 12, semifett, `battery_power`, Vorzeichen + bei laden/− bei entladen); Status `T.charging/discharging/idle` (434, 10, Farbe CHG/DIS/`#ffffff`); Label `… · X,X kWh [/ Y,Y kWh]` (468, 11, semifett) |
| Netz | (650, 344, 190, 106) | Titel (745, 364, 12); `… W` (745, 386, 16, fett, `grid`, **Betrag**); Richtung (745, 402, 11, semifett): Bezug `IMP` / Einspeisung `EXP` / `—` Sekundär; Detailzeile (745, 428, 8, Sekundär): `L1 x V · L2 x V · L3 x V · h Hz` — jede Spannung/Frequenz als **eigener klickbarer `<tspan>`** (`grid_v_a/b/c`, `grid_hz`) |

Optionale Blöcke: `ostOn`/`westOn`/`wr3On`/`wr4On` = `show_all_arrows` ODER
die Entität ist in `cfg.entities` gesetzt. Titel-/Sub-Texte über `sl()`:
`pv1_title` (Default `PV 1`), `pv2_title` (`PV 2`), `wr3_title` (`PV 3`),
`wr4_title`
(`PV 4`), `wr_title` (`T.wrTitle`), `house_title`/`house_sub` (T-Werte),
`bkw_title`/`bkw_sub`/`bkw_wp`, `grid_title` (T-Wert), `battery_label`
(T-Wert), `pv1_sub`/`pv2_sub` (T-Werte), `wr3_sub`/`wr4_sub` (Default leer; keine erfundenen Defaults — s. Regel 7).

### 6.8 Pfeile (Vollständige Liste mit Gates)

| Pfeil | coords (x1,y1 → x2,y2) | Farbe | Gate / Breite |
|---|---|---|---|
| PV1 → WR | 160,158 → 290,212 | AMBER | `ostOn`, `fw(dcOst)` |
| PV2 → WR | 334,158 → 334,212 | AMBER | `westOn`, `fw(dcWest)` |
| PV3 → WR | 500,158 → 378,212 | AMBER | `wr3On`, `fw(wrDc3)` |
| PV4 → WR | 162,300 → 278,276 | AMBER | `wr4On`, `fw(wrDc4)` |
| WR → Haus | 410,242 → 538,242 | AC | immer, `kAc` |
| BKW → Haus | 715,178 → 662,206 | AC | immer, `bkw` |
| Netz → Haus (Bezug) | 688,344 → 640,286 | IMP | `importing \|\| allFlows`, `importing ? grid : 20` |
| WR → Netz (Einsp.) | 410,262 → 648,358 | EXP | `(exporting \|\| allFlows) && (kOn \|\|\| allFlows)` — s.u., `exporting ? max(kEx,20) : 20` |
| BKW → Netz (Einsp.) | 795,184 → 756,344 | EXP | `(exporting \|\| allFlows) && (fOn \|\|\| allFlows)`, `exporting ? max(fEx,20) : 20` |
| BKW-Überschuss → WR | 690,168 → 410,225 | AC | `surplusToBatt \|\| allFlows`, `surplusToBatt ? hoymilesSurplus : 60` |
| WR → Speicher (Laden) | 321,276 → 321,334 | CHG | `charging \|\| allFlows`, `charging ? -battP : 35` |
| Speicher → WR (Entladen) | 345,334 → 345,276 | DIS | `discharging \|\| allFlows`, `discharging ? battP : 35` |

`fw(v) = (show_all_arrows && !(v ≥ 15)) ? 20 : v` — Debug-Dummy-Breite für
PV-Pfeile. Die Speicher-Pfeile docken oben am Batteriekasten an, leicht
versetzt (Laden links x=321, Entladen rechts x=345), damit sich alle Pfeile
ohne Überlappung einblenden lassen.

**Einspeise-Labels** (rotiert, `font-size 13.5`, `font-weight 600`, Farbe
EXP): pro WR-Pfeil, wenn `(exporting || allFlows) && Anteil > 5 &&
(kOn || allFlows)` bzw. `fOn`; Position = Pfeilmittte, Winkel =
`atan2(dy, dx)` in Grad auf ±90 geklemmt; erster Pfeil y−10, zweiter x+14.
**Überschuss-Label** (`T.chargeSurplus`, Farbe AC) analog bei Pfeilmitte y−10,
wenn `surplusToBatt || allFlows`.

Hinweis: `show_all_arrows` erzwingt im aktuellen Stand **auch** die
Einspeisepfeile/Labels (Dummy-Breiten), obwohl ein Abschalt-WR nichts
einspeist — das ist Debug-Verhalten, kein Regelwidrigkeits-Fehler.

### 6.9 Fußzeile (`cfg.footer !== false`)

- Zeile 1 bei (450, 498), Größe 12, Sekundär:
  `sl('footer_autarky') + round(autarky) + ' %   ·   ' + sl('footer_pv') +
  f(pvDc) + ' W   ·   ' + sl('footer_export') + dec(expDay,1) + ' kWh'`.
- Zeile 2 bei (450, 516):
  `sl('footer_wr') + dec(kDay,1) + ' kWh   ·   ' + sl('footer_bkw') +
  dec(fDay,1) + ' kWh   ·   ' + Uhrzeit` — Uhrzeit via
  `toLocaleTimeString(langEn ? 'en-GB' : 'de-DE', {hour:'2-digit',
  minute:'2-digit'})`.

## 7. Animationen (rAF — zwingend)

### 7.1 Grundregeln

- **Dauer-Animationen laufen per `requestAnimationFrame` in
  `_startAnim()` — niemals per CSS-Keyframes.** Bei jedem `hass`-Update
  (mehrere Male/Minute) wird das SVG per `innerHTML` neu gesetzt; jede
  CSS-Animation würde dabei von vorn starten (sichtbarer Reset). Auch ein
  negativer `animation-delay` ist keine Lösung. Einzige Ausnahme: das
  Pulsieren der Batterie (`pvc-pulse`) — kurz, Neustart egal.
- Zähler als Instanz-Properties, die Re-Renders überleben: `this._rot`
  (Sonnenwinkel), `this._cloudT` (Wolkenzeit), `this._flowT` (Sternenzeit),
  `this._flowAcc` (Dash-Offset-Akkumulator **pro Pfeil**, Schlüssel
  `data-k`).
- **Value-abhängige Animations-Parameter dürfen die Position nicht direkt
  skalieren.** `data-dur` folgt der Leistung — der Dash-Offset wird deshalb
  pro Pfeil **integriert** (`_flowAcc[k] += dt * 22/dur`) statt aus
  globaler Zeit zu berechnen. Nur die Geschwindigkeit wechselt mit dem
  Wert, nie die Position. (Früherer Bug: `data-ph` enthielt `+ w*3` und
  `data-dur` folgte `w` — die Pfeil-Phase sprang bei jeder Wertänderung.)
- **Phasen/Parameter deterministisch aus der Geometrie** ableiten
  (`data-ph`-Hash aus Koordinaten; Sternen-Phase indexbasiert), nie aus
  live Werten.
- Pro Frame neu abgefragt werden müssen: Pfeile und Sterne (beide werden
  bei jedem Re-Render neu erzeugt — eine einmalige Query greift ins Leere).
- Der Loop darf **nicht** nur von Sonne/Wolken abhängen (nachts gibt es
  keine Sonne — die Pfeile müssen den Loop am Leben halten) und nur
  unguarded auf Elemente zugreifen (`el && el.isConnected`).

### 7.2 `_startAnim()`-Mechanik

1. Vorherigen Loop abbrechen (`cancelAnimationFrame`, `_raf = null`).
2. `.pvc-spin`, `.pvc-cloud[]`, `.pvc-f` vorhanden?, `.pvc-star` vorhanden?
   — wenn gar nichts: return.
3. `step(t)`: `dt = min(0.25, (t − last) / 1000)` (Tab-Wechsel abfedern);
   `_cloudT += dt`; `_flowT += dt`.
4. **Sonne:** `_rot = (_rot + dt * 360 / 26) % 360` (eine Umdrehung / 26 s);
   `transform="rotate(_rot data-ox data-oy)"`.
5. **Wolken:** `w = 70 * s`; `speed = 6 + 8 * s`; `range = 900 + 2w`;
   `x = ((x0 + w + _cloudT * speed) % range + range) % range − w`;
   `transform="translate(x, y) scale(s)"` — Wrap an der rechten Kante.
6. **Pfeile:** pro Frame `querySelectorAll('svg .pvc-f')`; je Pfeil
   `dur = data-dur || 2`, `ph = data-ph || 0`, `k = data-k || d`;
   `acc = (_flowAcc[k] || 0) + dt * 22 / dur`;
   `stroke-dashoffset = −((acc + ph) % 22)`.
7. **Sterne:** `opacity = 0.55 + 0.4 * sin((_flowT + ph) * 2π / dur)`
   (`ph`/`dur` aus den `data-*`-Attributen).
8. Loop-Ende, wenn kein Element mehr `connected` ist;
   `disconnectedCallback` bricht den Loop ab.

### 7.3 Neue Dauer-Animationen

An denselben Loop andocken: Zustands-Zähler als Instanz-Property, Parameter
als `data-*`-Attribute am SVG-Element, Schreibzugriff per
`setAttribute(...)`. Nie `style.animation` oder CSS-Keyframes. Phase
deterministisch aus der Geometrie.

## 8. Interaktion: klickbare Werte (more-info)

- Wert-Labels können eine Entitäts-Referenz tragen: `mi(key)` → `miAttr`
  setzt `class="pvc-cl" data-ent="…"` auf das `<text>`-Element.
- Klick-Handler wird **einmalig pro Instanz** registriert (`this._miBound`-
  Flag): `closest('.pvc-cl')` vom Event-Target (funktioniert auch, wenn der
  Klick auf einem untergeordneten `<tspan>` landete), `stopPropagation()`,
  dann `CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true,
  composed: true })` — das öffnet den HA-Standard-Verlaufsdialog.
- **Klickbare Werte:** `wr_ac`, `house`, `grid`, `battery_soc`,
  `battery_power`, `bkw_ac`; dazu die optionalen Strings `pv_dc1`, `pv_dc2`,
  `wr_dc3`, `wr_dc4` (nur wenn konfiguriert) und die Netz-Detailwerte
  `grid_v_a`, `grid_v_b`, `grid_v_c`, `grid_hz` (einzelne `<tspan>` in der
  Netz-Detailzeile).
- **Kein Default-Fallback:** klickbar nur, wenn `mi(key)` eine verfügbare ID
  liefert. Neue klickbare Werte immer über `mi(key)` + `ent`-Parameter
  einhängen, nie `data-ent` hart setzen. CSS `.pvc-cl` (Zeiger + Hover)
  steht im Style-Block.

## 9. Editor (`PvFlowCardEditor`)

### 9.1 Lifecycle und Datenfluss

- `set hass(h)`: speichern + `_refreshEntityList()` (Kandidaten bauen).
- `setConfig(config)`: speichern; **erster Aufruf → `_render()`** (Flag
  `_rendered`); **danach nur `_syncValues()`** — ein Total-Re-Render bei
  jedem Tastendruck würde die fokussierte Eingabezeile zerstören (HA schickt
  die Config nach jeder Eingabe zurück).
- `connectedCallback()`: nachträglich rendern, falls die Config vor dem
  DOM-Einfügen kam (HA kann `setConfig` vor `connectedCallback` aufrufen).
- `_fire()`: `CustomEvent('config-changed', { detail: { config }, bubbles,
  composed })`.
- `disconnectedCallback()`: ALLE Listener wieder entfernen (Referenzen
  aufbewahren: `_outsideCommit`, `_focusinH`, Pointer-/Click-Handler).
- Pfad-Helfer: `_ecVal(cfg, path, dflt)`, `_ecSet(cfg, path, val)`
  (verschachtelte Objekte anlegen), `_ecDel(cfg, path)` (Key löschen).

### 9.2 Definitionen `_defs()`

Zwei Gruppen-Listen: `entities` (Kategorien `Haupt WR`,
`Balkonkraftwerk`, `Netz`, `Haus & Sonne`) und `labels` (dieselben +
`Fußzeile`). Fabrik-Helfer: `_ent(key, label, dflt, hint, units, domain)`
und `_lbl(key, label, dflt)`.

- `units` = erlaubte `unit_of_measurement`-Werte für die gefilterte
  Auswahlliste: Leistung `['W','kW']`, Energie `['kWh','Wh']`, SoC/Autarkie
  `['%']`, Frequenz `['Hz']`, Spannung `['V']`.
- `domain` = Entitäts-Präfixfilter (z. B. `'sun'` für das Sonnenfeld).
- Neue Entitäten-Felder brauchen `units` oder `domain` in `_ent(...)`,
  sonst bleibt die Liste unbfiltert. Label-Felder bleiben frei.

**Entitäts-Keys (Vollständig — 28):**

| Gruppe | Key | Label | Default | Filter |
|---|---|---|---|---|
| Haupt WR | `pv_dc1` | PV 1 (DC, optional) | – | W/kW |
| | `pv_dc2` | PV 2 (DC, optional) | – | W/kW |
| | `wr_dc3` | PV 3 (DC, optional) | – | W/kW |
| | `wr_dc4` | PV 4 (DC, optional) | – | W/kW |
| | `wr_ac` | WR AC | `sensor.wechselrichter_ac_power` | W/kW |
| | `battery_power` | Batterie Leistung | `sensor.wechselrichter_battery_power` | W/kW |
| | `battery_soc` | Batterie SoC | `sensor.wechselrichter_battery_soc` | % |
| | `battery_kwh` | Batterie kWh (Entität, optional) | – (überschreibt SoC×Kapazität) | kWh |
| | `autarky_day` | Autarkie heute | `sensor.wechselrichter_autarky_day` | % |
| | `wr_day` | WR Ertrag Tag 1 | `sensor.wechselrichter_energy_pv1_day` | kWh/Wh |
| | `wr_day2` | WR Ertrag Tag 2 | `sensor.wechselrichter_energy_pv2_day` | kWh/Wh |
| | `wr_dc3_day` | WR Ertrag Tag 3 (optional) | – | kWh/Wh |
| | `wr_dc4_day` | WR Ertrag Tag 4 (optional) | – | kWh/Wh |
| Balkonkraftwerk | `bkw_ac` | BKW AC | `sensor.opendtu_ac_power` | W/kW |
| | `bkw_ch1`…`bkw_ch4` | BKW CH1…CH4 | `sensor.bkw_ch1_power`… | W/kW |
| | `bkw_dc` | BKW DC | `sensor.opendtu_dc_power` | W/kW |
| | `bkw_day` | BKW Ertrag Tag | `sensor.opendtu_yield_day` | kWh/Wh |
| Netz | `grid` | Netz | `sensor.ksem_ac_meter_watts` | W/kW |
| | `grid_hz` | Netz Hz | `sensor.ksem_ac_meter_hz` | Hz |
| | `grid_v_a/b/c` | Netz L1/L2/L3 | `sensor.ksem_ac_meter_phase_voltage_an/bn/cn` | V |
| | `export_day` | Einspeisung Tag | `sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag` | kWh/Wh |
| Haus & Sonne | `house` | Haus | `sensor.hausenergie_geglattet` | W/kW |
| | `sun` | Sonne | `sun.sun` | Domain `sun` |

**Label-Keys (Vollständig — 21):** `wr_title` (Haupt WR), `pv1_title`
(PV 1), `pv1_sub` (6,15 kWp), `pv2_title` (PV 2), `pv2_sub` (6,15 kWp),
`wr3_title` (PV 3), `wr3_sub` (Hint `4,60 kWp`), `wr4_title` (PV 4),
`wr4_sub` (Hint `4,60 kWp`), `battery_label` (Speicher), `bkw_title`
(Balkonkraftwerk), `bkw_sub` (OpenDTU (Hoymiles)), `bkw_wp` (3× 430 Wp),
`grid_title` (Netz (KSEM)), `house_title` (Haus), `house_sub`
(Verbrauch (geglättet)), `footer_autarky`, `footer_pv`, `footer_export`,
`footer_wr`, `footer_bkw` (alle mit Schluss-Leerzeichen, siehe 6.5).

### 9.3 Aufbau (`_render`)

Drei Sektionen (Überschrift + Trennlinie):

1. **Optionen:**
   - `<select data-opt="language">` — `de` (Standard) / `en`; `en` → Config-
     Key `language='en'` setzen, `de` → Key löschen.
   - `<input type="number" data-opt="battery_capacity_kwh" step="0.1"
     min="0" placeholder="z. B. 7,7">` — Wert > 0 → Key setzen, sonst löschen.
   - Vier Checkboxen `<input type="checkbox" data-opt="…">`: `grid_invert`
     („Netz-Vorzeichen umdrehen"), `show_all_arrows` („Alle Pfeile dauerhaft
     einblenden (Debug)"), `footer` („Fußzeile anzeigen"), `show_sun_path`
     („Sonnenlauf-Bogen anzeigen").
2. **Entitäten:** pro Kategorie-Gruppe alle Felder via
   `row('entities', def, gespeicherterWert, true)`.
3. **Beschriftungen:** pro Gruppe via `row('labels', def, gespeicherterWert)`.

Am Ende (nach den Sektionen) folgt eine **Versions-Zeile**: statischer
Text `pv-flow-card v<PVC_VERSION>`, rechtsbuendig, 11 px, Sekundaerfarbe
— Update-Check nach Marktplatz-Pull (der HA-Service-Worker cached
`/local/`-Dateien bis 24 h). Kein Event-Handler, keine Config-Wirkung.

`row(kind, d, val, withList)`: Flex-Zeile = Label (flex 0 0 150px, 13px,
Sekundärfarbe) + Eingabe. Text-Input mit `data-kind`, `data-key`,
`data-dflt`, `value` = **gespeicherter** Wert (leer wenn keiner),
`placeholder` = `dflt || hint`. Entitäten-Felder (`withList`): zusätzlich
`data-ent="1"`, `width:100%`, in einem `position:relative`-Wrapper mit
`.pvc-drop`-Container darunter (`display:none`, absolut, max-height 260px,
overflow auto, z-index 30, Kartenhintergrund, Rand, Schatten).

Nach `_render`: `_entListCount = -1` zurücksetzen + `_refreshEntityList()`
(auch wenn `hass` schon da ist), dann Event-Delegation verdrahten (9.4–9.6).

### 9.4 Draft-Mechanik und Commit

- **Textfelder zeigen nur gespeicherte Werte**; der Default steht grau als
  Platzhalter daneben. Tippen schreibt **nichts** in die Config — das Feld
  landet im `_draft`-Set (zusätzlich: offene Auswahlliste mitfiltern).
- Commit (`_commitText`): per Feldwechsel (`onchange`), Enter
  (`onkeydown`) oder Klick außerhalb (`_outsideCommit`). Commit löscht das
  Feld aus dem Draft, schreibt leer → `_ecDel`, sonst → `_ecSet`, dann
  `_fire()`. Mehrfachaufrufe wirkungslos (Feld nicht mehr im Draft).
- Zweck: beim Speichern landet keine halbfertige Eingabe in der Config.
  Unverändert bleiben heißt: nichts in die Config schreiben (Default
  weiterhin aktiv).

### 9.5 Checkbox-Muster (drei Stellen — zwingend)

Jede Checkbox-Option braucht **drei** Stellen, fehlt eine, snappt der Haken
zurück (HA sendet die Config zurück, `_syncValues` setzt den Zustand nach):

1. HTML im `_render` (`data-opt`, `checked` aus Config),
2. `oninput`-Handler-Zweig (bei `t.type === 'checkbox'`),
3. `_syncValues`-Box-Zuordnung.

| Option | Default | Angehakt → | Abgehakt → |
|---|---|---|---|
| `grid_invert` | aus | `true` schreiben | Key löschen |
| `show_all_arrows` | aus | `true` schreiben | Key löschen |
| `footer` | an | Key löschen | `false` schreiben |
| `show_sun_path` | an | Key löschen | `false` schreiben |

Muster: Default **an** → an=Key löschen (config-blank), aus=`false`
schreiben. Default **aus** → an=`true` schreiben, aus=Key löschen.
(Bug-Historie: `show_sun_path` fehlte zunächst im `oninput`-Handler →
Speichern mit abgehakttem Haken unmöglich, Snap-back via `_syncValues`;
behoben in v20261219h.)

### 9.6 Entitäten-Auswahlliste (touch-tauglich)

**Warum keine native `<datalist>`:** Android Chrome und iOS Safari zeigen
deren Dropdown nicht — auf Tablets/Touchgeräten wäre die Auswahl
unbenutzbar (Bug-Historie v20261219a–d).

- `_refreshEntityList()`: pro Entitäten-Feld alle HA-Entitäten filtern —
  `domain`-Felder: ID-Präfix `domain + '.'`; `units`-Felder:
  `unit_of_measurement` in der erlaubten Liste. Ergebnis
  `this._entOptions[key] = [{id, name(friendly_name)}]`, ID-Sortierung.
  Neu gebaut wird nur, wenn sich die **Anzahl** der Entitäten geändert hat
  (`_entListCount`-Cache) — der Dialog ist transient, keine Dauerlast.
  Eine offen Auswahl wird nachgezogen (`_renderEntDrop(_entOpenFor)`).
- Öffnen: `focusin`-Listener (per `addEventListener` — die `on*`-Variante
  ist für dieses Event nicht überall verdrahtet, in jsdom gar nicht) auf
  Entitäten-Felder → `_openEntDrop` (andere zu, `_entSel = -1`, rendern).
  Fokus auf ein anderes Element → alle Listen zu.
- `_renderEntDrop(inp)`: Filter nach Eingabetext (ID **oder**
  friendly_name, case-insensitive contains); max. **60** Treffer, bei mehr
  Hinweis „Erste 60 von N Treffern - tippen zum Eingrenzen."; bei null
  Treffern Hinweis „Keine passende Entität - das Feld bleibt frei
  textbar." (das Feld bleibt frei textbar). Eintrag `.pvc-di` mit
  `data-v=<id>`: ID-Zeile (Primärfarbe) + Name-Zeile (12px, Sekundär).
  Platzierung: unter dem Feld (`top:100%`); ist unten < 240 px Platz und
  oben mehr → darüber (`bottom:100%`).
- `_selectEntItem(inp, el)`: `inp.value = data-v`, Liste schließen, Feld ins
  Draft, `_commitText` (sofortige Übernahme), dann **bewusst kein
  `inp.focus()`** — der Fokuswechsel würde `focusin` feuern und die Liste
  direkt wieder öffnen (Reopen-Bug).
- Tastatur: `ArrowDown`/`ArrowUp` zyklen die Auswahl (Wrap), Auswahl
  hervorgehoben (`background: var(--secondary-background-color)`) und
  sichtbar gescrollt; `Enter` nimmt die hervorgehobene (sonst: Text-Commit);
  `Escape` schließt.
- **Pointer-Übernahme (primär):** `pointerdown` merkt sich das Item +
  Koordinaten; `pointermove` mit > 10 px Bewegung bricht ab (Scrollgeste);
  `pointerup` auf demselben Item → `_selectEntItem`; `pointercancel` →
  Abbruch. Android unterdrückt `click` auf scrollbaren Containern bzw. bei
  offener Tastatur teils zuverlässig — Pointer-Events feuern sauber.
  `click` bleibt Fallback mit Dedupe (`_lastSelAt`, 600-ms-Fenster).
- **Schließt nicht bei `blur`/`focusout`:** blur feuert vor dem click; ein
  (auch verzögertes) Schließen ließ Taps auf langsamen Geräten verfehlen
  und unterbrach Scroll-Gesten. Geschlossen wird nur per: Tap außerhalb,
  Fokus auf anderes Element, eigene Auswahl, Escape.
- `_outsideCommit` (document-Listener `pointerdown`, capture-Phase):
  **`composedPath()`** entscheidet „inside" — in HA liegt der Editor in
  einem Shadow-Root; am document-Listener ist `e.target` auf den Shadow-Host
  retargeted und `this.contains(host)` ist false — das würde bei JEDEM Tap
  inside den Editor die offene Liste schließen (Item detachen) und die
  Übernahme unmöglich machen (Bug v20261219e). `contains()` bleibt nur
  Fallback. Bei Tap außerhalb: Listen schließen + alle Drafts committen
  (Sicherheitsnetz für Browser, die Buttons beim Klick nicht fokussieren —
  sonst verliert der Speichern-Button offene Eingaben).

### 9.7 `_syncValues()` (nach Config-Echo)

- Überspringt `document.activeElement` und Draft-Felder (laufende Eingabe
  nicht überschreiben).
- Textfelder: gespeicherter Wert oder `''` (Placeholder zeigt den Default);
  kein DOM-Strukturwechsel → Fokus bleibt.
- Checkbox-Zuordnung: `grid_invert: cfg.grid_invert === true`,
  `show_all_arrows: cfg.show_all_arrows === true`,
  `footer: cfg.footer !== false`, `show_sun_path: cfg.show_sun_path !== false`.
- Sprach-Select: `cfg.language === 'en' ? 'en' : 'de'`.

## 10. Bindende Regeln für Änderungen

1. Keine Abhängigkeiten/Build (2.1); ES2020, eine Datei.
2. Keine CSS-Keyframes für Dauer-Animationen (7.1); Ausnahme nur kurze
   Animationen (Batterie-Puls).
3. Neue Dauer-Animation: an den rAF-Loop andocken, Zähler als
   Instanz-Property, Parameter als `data-*`, Integrations-Regel beachten
   (7.1/7.3).
4. Positionen/Farben als Konstanten am Verwendungsort; nach Umbauten
   ungenutzte CSS-Klassen/`@keyframes` aufräumen.
5. Entitäten nur über `n()`/`ok()`/`eid()` lesen — nie roher
   `h.states[...]`-Zugriff für Anzeigewerte.
6. Konfigurierbarkeit erhalten: neue Entitäten/Labels immer über `eid()`/
   `sl()` + `_defs()`-Eintrag + Editor + README — nie hart verdrahten.
7. Optionale Blöcke (PV-Strings, `battery_kwh`): Render nur wenn die
   Entität konfiguriert ist; **kein** `DEFAULT_ENTITIES`-Eintrag; Editor
   leerer Default mit Platzhalter-Hinweis; Labels via `sl()`; Anzeigewerte
   optionaler Boxen (z. B. kWp-Subs PV 3/4) **leer per Default** — keine
   erfundenen Werte, Nutzerwerte pro Anlage.
8. Alle Texte sprachabhängig über `T.*`/`sl(key, T.key)`; Nutzer-Labels
   haben Vorrang; Zahlen-/Zeitformat folgt `language`.
9. Geometrie in viewBox-Einheiten; Himmels-Deko nicht über y ≈ 116.
10. Sonne zweischichtig (Strahlen rotieren, Körper still) — beide Ebenen
    und Opazitäten konsistent halten.
11. Sonnen-Abbildung zentral: Sonne UND Bogen über `pvcSunXY`; nie separate
    Formeln; **kein >300°-Folding**.
12. Klickbare Werte nur über `mi()`/`miAttr()`/`ent`-Parameter; nie
    `data-ent` hart setzen; kein Default-Fallback auf nicht existente
    Entitäten.
13. **Jede neue Option erscheint in BEIDEN Welten:** Card-Code (Config-
    Auswertung) UND Editor (Checkboxen/Select via `data-opt`, Felder via
    `_defs()`/`row()`; Checkboxen zusätzlich in `_syncValues` — drei
    Stellen, siehe 9.5). Dazu README und dieses Dokument aktualisieren.
14. Editor-Felder dürfen beim Umbau/Umgruppieren nicht verloren gehen —
    nach jeder Editor-Änderung prüfen, dass alle Keys noch gerendert
    werden (`data-key="…"` im Editor-HTML greppen).

## 11. Bekannte Fallstricke (Learnings — nicht erneut erfinden)

- `<datalist>`-Dropdown funktioniert auf Android/iOS nicht → eigene
  Touch-Liste (9.6).
- Shadow-DOM-Retargeting: `contains()` am document-Listener falsches
  Ergebnis → `composedPath()` (9.6).
- `blur` feuert vor `click` → keine blur-basierte Listenschließung (9.6).
- Re-`focus()` nach Auswahl → Listen-Reopen-Bug → weglassen (9.6).
- CSS-Animationen starten bei jedem `innerHTML`-Rebuild neu → rAF (7.1).
- Value-abhängige Animations-Parameter → integrieren, Position nie
  direkt skalieren (7.1).
- HA sendet die Config nach jeder Eingabe zurück → `_syncValues` überspringt
  aktive/Draft-Felder; fehlender Checkbox-Handler-Zweig = Snap-back
  (9.5/9.7).
- Android unterdrückt `click` auf scrollbaren Containern → Pointer-Events
  mit 10-px-Schwelle (9.6).
- HA kann `setConfig` vor `connectedCallback` aufrufen → Editor rendert
  auch dort nach (9.1).
- `hass` kann `null`/`{}` sein → Guard in `set hass` (4.).
- Nutzer-Labels in SVG text escapen (`& < >`) (5.1).
- Service-Worker cacht die Card-Datei cache-first ~24 h → nach Updates
  Cache leeren (PC: F12 → Anwendung → Website-Daten löschen; Companion
  App: App-Speicher → **Cache leeren**, nicht „Daten löschen").
- `export_day` kommt in **Wh** und wird für die kWh-Fußzeile /1000 gerechnet.
- Base64-Sonnen-Assets (PNG) sind nicht aus Text reproduzierbar — beim
  Neuaufbau 1:1 aus der bestehenden Datei übernehmen.

## 12. Häufige Aufgaben

- **Neuer Pfeil/Fluss:** `flow(id, x1, y1, x2, y2, farbe, leistung)` —
  verschwindet automatisch unter 15 W; bei neuer Farbe Marker-`defs`
  ergänzen (`mk('id', farbe)`); Label via rotiertem `<text>` wie bei
  „Einspeisung". Quelle-abhängige Pfeile (einzelner WR) an deren
  Verfügbarkeits-Gate koppeln (`kOn`/`fOn`-Muster), Split über
  Absolutwerte.
- **Neue Karte:** `box(x, y, w, h, lbl(...)-Zeilen)` — im Code VOR dem
  Pfeil-Block einfügen (6.4).
- **Neue Kennzahl in Fußzeile:** `svg += lbl(450, 498/516, …)` im
  Fußzeilen-Block.
- **Neue Entität:** `eid`-Key + (falls Default vorhanden)
  `DEFAULT_ENTITIES`-Eintrag + `_defs()`-Eintrag mit `units`/`domain` +
  Render-Nutzung über `n()`/`ok()` + README + dieses Dokument.
- **Neues Label:** `sl`-Key + `_defs()`-Eintrag + README.
- **Neue Checkbox-Option:** HTML + `oninput`-Zweig + `_syncValues` +
  Render-Auswertung + README + dieses Dokument (10.13, 9.5).
- **Neuer klickbarer Wert:** `mi(key)` + `ent`-Parameter an `lbl`/`lblO`
  (bzw. `spT`-`<tspan>`) + dieses Dokument (8.).
- **Sonne/Mond-Verhalten ändern:** `if (sunAbove === false) {...} else
  {...}`-Block im Himmel-Teil; Nacht-/Tag-Zweig respektieren.

## 13. Testen und Release

- Nach jeder Änderung: `node --check pv-flow-card.js` muss durchlaufen.
- jsdom-Smoke-Tests (Editor-Struktur, Checkbox-Verhalten über alle drei
  Stellen, Entitäten-Liste) — liegen außerhalb des Repos (Skill-Scripts
  `pv-flow-card-editor-smoke.js`), Repo bleibt ohne Dependencies.
- Animations-Smoke im A/B-Muster: die ALTE Version muss den Test
  scheitern lassen, die NEUE bestehen — sonst repliziert der Test die
  Cause nicht.
- Browser-Harness für Editor-/Shadow-DOM-Themen (echte HA-Editor-Umgebung
  mit Shadow-Root nachbauen).
- Versions-Schema: `v<JJJJMMDD><Buchstabe>` (z. B. `v20261218d`). Bei jeder
  Card-Änderung `PVC_VERSION` bumpen — der Bump muss im Release-Commit
  liegen, bevor getaggt wird.
- Release-Notes: `release_notes/release_notes_v<version>.md` (LF-Zeilen-
  Ende), eine Quelle pro Release.
- Zum Release-Stand den Referenz-Snapshot aktualisieren:
  `reference/pv-flow-card.js` aus der Root-Datei kopieren und den
  „Stand"-Abschnitt in `reference/README.md` nachziehen (dortige
  Pflege-Regeln beachten).
- `gh release create v<version> --notes-file release_notes/release_notes_v<version>.md
  --title "…"`; falls `gh` im Repo-Verzeichnis fehlschlägt (Git-Binär-
  Konflikt): Aufruf außerhalb des Clones mit
  `--repo SkyBird1980/pv-flow-card`.
- Deployment läuft über den HA-Marktplatz (Hakt Stefan selbst); nie
  Dateien auf die HA pushen. Die deployte Version nur auf explizite Frage
  prüfen: `curl` auf
  `http://192.168.123.51/local/community/pv-flow-card/pv-flow-card.js` und
  `PVC_VERSION` daraus lesen.

## 14. Vollständigkeits-Checkliste (nach dem Neuaufbau)

- [ ] Alle Karten an den dokumentierten Koordinaten (6.7): PV 1–4 (optional
      schaltbar), Haupt-WR, Haus, Balkonkraftwerk (dynamische Höhe),
      Speicher (Pol + gefüllter Balken + konturierte Texte), Netz
      (Detailzeile mit klickbaren `<tspan>`s).
- [ ] Alle 12 Pfeilarten mit exakten Gates und Dummy-Breiten (6.8),
      Marker-Defs für alle sechs Farben, rotierte Einspeise-/Überschuss-
      Labels.
- [ ] Sonne: 3-stufige Fallback-Kette, zweischichtig, Rotation nur bei
      `sunOn`, kein >300°-Folding, sqrt-y-Skala; Bogen über dieselbe
      Abbildung, gestrichelt, Tag-/Nacht-Farbe.
- [ ] Nacht: Mond mit Gesicht + Glow + `T.night`-Text; 18 Sterne mit
      rAF-Funkeln; keine Wolken. Tag: 3 Wolken mit Wrap; keine Sterne.
- [ ] Alle 11 Config-Optionen wirksam (5.3) UND im Editor (9.3).
- [ ] 4 Checkboxen an allen drei Stellen + Snap-back-Frei (9.5).
- [ ] 28 Entitäts-Keys + 21 Label-Keys in `_defs()` und Render (6.7, 9.2).
- [ ] i18n de/en vollständig (6.5); `dec`/`f`/Uhrzeit sprachabhängig.
- [ ] Klickbare Werte + more-info-Handler inkl. `<tspan>`-Steighöhe via
      `closest` (8.).
- [ ] rAF-Loop: Sonne 26 s/Umdrehung, Wolken-Wrap, Pfeile integriert
      (`_flowAcc`), Sterne funkeln; Loop überlebt Re-Renders (pro Frame
      neu gequeryt); `disconnectedCallback` räumt auf (7.).
- [ ] Render-Guard `html === _last` + `_startAnim()` danach (4.).
- [ ] Fußzeile 2 Zeilen + Uhrzeit; `expDay` Wh → kWh (6.9).
- [ ] Kanäle: nur aktive (≠ 0), 2 pro Zeile, Offline-Text (5.4).
- [ ] `battery_kwh`-Entität hat Vorrang vor SoC × `battery_capacity_kwh`.
- [ ] `grid_invert` dreht das Netz-Vorzeichen.
- [ ] `getCardSize()` aus `aspect`; `getConfigElement`/`getStubConfig`
      gesetzt; Registrierung geguardet + `window.customCards` (3./4.).
- [ ] Editor-Ende: Versions-Zeile `pv-flow-card v…` aus
      `PVC_VERSION` (9.3).
- [ ] `node --check` grün; Smoke-Tests (Editor + Animation A/B) grün;
      `PVC_VERSION` gebumpt; Release-Notes geschrieben.