# PV Flow Card

Eine animierte **Home-Assistant-Card** für den PV-Energiefluss: Dach-Sonnenstand,
drehende Sonne oder Sternenhimmel, treibende Wolken, animierte Leistungspfeile
zwischen PV, WR, Haus, Speicher und Netz — alles in einer SVG-Card,
ohne Abhängigkeiten (keine Chart-Bibliotheken, reines Vanilla-JS + SVG).

![PV Flow Card — Tagesansicht](screenshot.png)
*Die Card in Aktion: Animierte Sonne mit Tagesverlauf + Wolken, animierte Leistungspfeile, Speicher- und Netzdetails*

![PV Flow Card in Aktion](pv-flow-demo.gif)

*Demo in Aktion* (als [MP4 in höherer Auflösung](pv-flow-demo.mp4), ~2,4 MB)

![PV Flow Card — Konfigurations-Editor](screenshot-editor.png)
*Der Konfigurations-Dialog: Optionen, Entitäten und Beschriftungen direkt in der HA-UI pflegen*

## Features

- **Himmel nach Sonnenstand**: hellblauer Himmel mit Sonne bei Tag, dunkelblauer
  Sternenhimmel mit funkelnden Sternen und Halbmond mit Gesicht nachts
- **Sonne** positioniert sich nach `sun.sun` (Elevation/Azimut) und dreht langsam,
  wenn PV aktiv ist; Rotation überlebt Card-Re-Renders (requestAnimationFrame)
- **Sonnenlauf-Bogen** (Standard an, `show_sun_path: false` blendet ihn aus):
  die heutige Sonnenbahn als gestrichelte Linie — berechnet aus `zone.home`
  (Breite/Länge) und dem heutigen Datum; die Sonne liegt exakt auf der Bahn
- **Wolken** treiben dauerhaft von links nach rechts und kommen links wieder von vorne an
- **Animierte Pfeile** (Dash-Animation) für jede Leistungsrichtung, Geschwindigkeit
  skaliert mit der Leistung:
  - PV (Ost/West) → WR → Haus
  - Eigenproduktion (z. B. OpenDTU/Hoymiles) → Haus
  - Netz ↔ Haus (Bezug rot, Einspeisung grün)
  - Speicher lädt (grün) / entlädt (violett), füllender Balken pulsiert
  - „Überschuss → Speicher“-Pfad für WR, der aus Eigenstrom lädt
- **Kennzahlen**: SoC, Lade-/Entladeleistung, Spannungen/Frequenz am Netz,
  Tageserträge, Autarkiequote — die Speicher-Restkapazität (kWh) stammt
  entweder direkt aus einer `battery_kwh`-Entität (falls gesetzt) oder wird
  automatisch aus SoC × `battery_capacity_kwh` berechnet
- **Klickbare Werte**: Klick auf einen Leistungswert (WR, Haus, Netz, Batterie,
  BKW oder eine PV-Box) öffnet den HA-Verlaufsdialog (More-Info-Popup) für die
  dazugehörige Entität — gleiches Verhalten wie bei HA-eigenen Karten. Auch die
  Einzelwerte der Netz-Detailzeile (L1/L2/L3-Spannung, Frequenz) sind jetzt
  einzeln klickbar. Werte ohne verfügbare Entität (nicht konfiguriert/offline)
  sind nicht klickbar
- **Konfigurierbar**: Entitäts-IDs und Beschriftungen ohne Code-Änderung
  per Card-Konfiguration (`entities:` / `labels:`) anpassbar — und über den
  **Konfigurations-Dialog** der Card (UI in HA). Im
  Dialog lassen sich alle Entitäten-Felder direkt aus einer **Auswahlliste
  der in HA vorhandenen Entitäten** wählen (Autocomplete mit ID + freundlichem
  Namen — auch per Touch auf Tablets/Mobile bedienbar) — pro Feld gefiltert
  auf die passenden Einheiten (Leistungsfelder
  nur W/kW-Sensoren, Tageserträge kWh/Wh, SoC/Autarkie in %, Hz, V;
  beim Sonnenfeld nur `sun.*`-Entitäten).
- **Versionsanzeige im Editor**: Der Konfigurations-Dialog zeigt am Ende
  die laufende Card-Version (`pv-flow-card v…`) — nach einem Update über
  den HA-Marktplatz sofort prüfbar, welche Version tatsächlich
  ausgeliefert wird
- **Sprachwahl**: Alle Pfeil-Texte, Statusmeldungen und Default-Beschriftungen
  wahlweise **Deutsch (Standard)** oder **Englisch** (`language: de|en`) — auch
  im Konfigurations-Dialog umschaltbar; Zahlen- und Datumsformate folgen der
  Sprache
- **Größe einstellbar**: Standard ist die volle Kartenbreite; `aspect`
  (Seitenverhältnis), `width` (z. B. `"75%"`) und `max_width` (Breite
  in px) erlauben Overrides
- **Nur eine Datei**, keine Build-Schritte, keine externen Bibliotheken

## Installation

### Variante A: Über den HA-Marktplatz (empfohlen)

1. **Einstellungen → Marktplatz** (falls nötig zuerst die
   Benutzervereinbarung bestätigen) → oben rechts ⋮ → **„Benutzerdefinierte
   Repositorys"** (Custom repositories).
2. Repository-URL eintragen: `https://github.com/SkyBird1980/pv-flow-card`
   Kategorie: **Dashboard** (lovelace).
3. Nach **„PV Flow Card"** suchen und installieren.
   Der Marktplatz legt die Datei automatisch als Resource an — ein manuelles
   Eintragen einer Resource entfällt.
4. Card zum Dashboard hinzufügen (Abschnitt unten).

Updates können anschließend bequem über den Marktplatz eingespielt werden.

**Falls nach einem Update die alte Version weitergeladen wird:** Der
HA-Service-Worker speichert die Card-Datei bis zu 24 Stunden cache-first —
ein normaler Reload (Strg+F5) umgeht das nicht. Abhilfe:
- **PC-Browser:** F12 → Anwendung (Application) → Storage → „Website-Daten
  löschen" (oder beim Service Worker „Bypass for network" aktivieren und
  neu laden)
- **HA-Companion-App (Android):** Einstellungen → Apps → Home Assistant →
  Speicher → **Cache leeren** (nicht „Daten löschen" — das meldet ab)
- **Nachweis:** In der Browser-Konsole `pvFlowCardVersion` eingeben — die
  angezeigte Version muss dem Release entsprechen.

*Die Card ist bewusst nicht in den offiziellen Standard-Katalogen gelistet
(einzelne Custom-Card, kein Add-on/Integration) — deshalb Installation über
ein benutzerdefiniertes Repository. Die `hacs.json` im Repo-Root bleibt
erhalten, damit die Card auch weiterhin über HACS installierbar ist.*

### Variante B: Manuell (ohne Marktplatz)

1. `pv-flow-card.js` nach Home Assistant nach
   `www/community/pv-flow-card/pv-flow-card.js` kopieren
   (Pfad via „Datei- & Ordner-Browser“-Add-on oder Samba/SSH).
2. Einstellungen → Dashboards → Resources → „JS-Module“ hinzufügen:
   `/local/community/pv-flow-card/pv-flow-card.js`
   (bei Updates die `?v=`-Version bumpen bzw. Hard-Refresh).
3. Card zum Dashboard hinzufügen:

### Card zum Dashboard hinzufügen

```yaml
type: custom:pv-flow-card
# optional:
# language: en          # Sprache: de (Standard) oder en
# grid_invert: true        # Vorzeichen des Netz-Sensors umdrehen
# show_all_arrows: true    # Debug: alle Pfeile dauerhaft einblenden
# footer: false        # Fußzeile (Autarkie/Erzeugte/Zeit) ausblenden
# show_sun_path: false # Sonnenlauf-Bogen (Tagesbahn der Sonne) ausblenden
# battery_capacity_kwh: 7.7  # Gesamtkapazität Speicher (kWh); Rest-kWh = SoC × Kapazität
# aspect: 1.7          # Seitenverhältnis (Breite/Höhe); Standard ~1.7 (900x528)
# max_width: 700       # maximale Kartenbreite in px
```

## Anpassen

Zwei Wege, identisches Ergebnis:

1. **Konfigurations-Dialog** (empfohlen): Card bearbeiten → im Dialog
   Reiter „Optionen“, „Entitäten“ und „Beschriftungen“ pflegen.
   - **Entitäten-Felder** bieten eine Auswahlliste aller in HA vorhandenen
     Entitäten (tippen zum Filtern; auch per Touch auf Tablets/Mobile
     bedienbar; angezeigt werden Entity-ID und freundlicher Name).
   - **Leere Felder** zeigen den jeweiligen Default nur als grauen
     Platzhalter — es wird nichts in die Config geschrieben. Eingaben werden
     beim Verlassen des Feldes (Tab/Wechsel), per Enter oder Klick außerhalb
     des Dialogs übernommen; ein leeres Feld entfernt den Wert wieder aus
     der Config.
2. **YAML direkt** (unten). Ohne Angabe gilt der jeweils dokumentierte Default.
   Explizit gesetzte `labels:`-Werte überschreiben immer die
   sprachabhängigen Defaults.

```yaml
type: custom:pv-flow-card
language: en                  # Optional: de (Standard) oder en
grid_invert: true
show_all_arrows: true
footer: false
show_sun_path: true
battery_capacity_kwh: 7.7         # Gesamtkapazität Speicher (kWh); Rest-kWh = SoC × Kapazität
aspect: 1.7
max_width: 700
entities:
  pv_dc1: sensor.meine_pv_ost           # PV 1 Ost (optional - ohne Entry keine Box)
  pv_dc2: sensor.meine_pv_west          # PV 2 West (optional - ohne Entry keine Box)
  wr_dc3: sensor.mein_string_sued       # PV 3 (optional - ohne Entry kein Block)
  wr_dc3_day: sensor.mein_string_sued_tag  # PV 3 Tagesertrag kWh (optional - zählt zu "Haupt-WR heute")
  wr_dc4: sensor.mein_string_vierter    # PV 4 (optional - ohne Entry kein Block)
  wr_dc4_day: sensor.mein_string_vierter_tag  # PV 4 Tagesertrag kWh (optional - zählt zu "Haupt-WR heute")
  wr_ac: sensor.mein_wr                 # Default: sensor.wechselrichter_ac_power
  bkw_ac: sensor.zweite_anlage        # Default: sensor.opendtu_ac_power
  bkw_ch1: sensor.ch1                 # Default: sensor.bkw_ch1_power
  bkw_ch2: sensor.ch2                 # Default: sensor.bkw_ch2_power
  bkw_ch4: sensor.ch4                 # Default: sensor.bkw_ch4_power
  bkw_dc: sensor.zweite_anlage_dc     # Default: sensor.opendtu_dc_power
  battery_power: sensor.akku_leistung   # Default: sensor.wechselrichter_battery_power
  battery_soc: sensor.akku_soc          # Default: sensor.wechselrichter_battery_soc
  battery_kwh: number.akku_kapazitaet   # Optional — überschreibt die Berechnung SoC × battery_capacity_kwh
  grid: sensor.mein_netz                # Default: sensor.ksem_ac_meter_watts
  grid_hz: sensor.netz_hz               # Default: sensor.ksem_ac_meter_hz
  grid_v_a: sensor.netz_l1              # Default: sensor.ksem_ac_meter_phase_voltage_an
  grid_v_b: sensor.netz_l2              # Default: sensor.ksem_ac_meter_phase_voltage_bn
  grid_v_c: sensor.netz_l3              # Default: sensor.ksem_ac_meter_phase_voltage_cn
  house: sensor.mein_haus               # Default: sensor.hausenergie_geglattet
  autarky_day: sensor.autarkie          # Default: sensor.wechselrichter_autarky_day
  wr_day: sensor.wr_ertrag              # Default: sensor.wechselrichter_energy_pv1_day
  wr_day2: sensor.wr_ertrag2            # Default: sensor.wechselrichter_energy_pv2_day
  bkw_day: sensor.zweite_ertrag       # Default: sensor.opendtu_yield_day
  export_day: sensor.einspeisung_tag    # Default: sensor.keller_wye_..._einspeisung_tag (Wh)
  sun: sun.meine_sonne                  # Default: sun.sun
labels:
  pv1_title: "Dach Südost"             # PV 1 Titel, Default: "PV 1"
  pv1_sub: "5,98 kWp"                  # Default: "6,15 kWp"
  pv2_title: "Dach Südwest"            # PV 2 Titel, Default: "PV 2"
  pv2_sub: "5,98 kWp"                  # Default: "6,15 kWp"
  wr3_title: "PV Süd"                  # Default: "PV 3" (nur mit wr_dc3 sichtbar)
  wr3_sub: "4,60 kWp"                  # Default: leer (Zeile wird ausgeblendet)
  wr4_title: "PV Nord"                 # Default: "PV 4" (nur mit wr_dc4 sichtbar)
  wr4_sub: "3,20 kWp"                  # Default: leer (Zeile wird ausgeblendet)
  bkw_title: "Balkonkraftwerk"       # Default: "Balkonkraftwerk"
  bkw_sub: "Hoymiles (OpenDTU)"      # Default: "OpenDTU (Hoymiles)"
  bkw_wp: "2× 430 Wp"                # Default: "3× 430 Wp"
  wr_title: "Haupt-WR"                # Default: "Haupt WR" (EN: "Main WR")
  house_title: "🏠 Haus"               # Default: "🏠 Haus"
  house_sub: "Verbrauch (15-min)"      # Default: "Verbrauch (geglättet)"
  grid_title: "Netz (Stromzähler)"     # Default: "Netz (KSEM)"
  battery_label: "BYD H"               # Default: "Speicher" (EN: "Battery")
  footer_autarky: "Autarkie heute "    # Default: "Autarkie heute "
  footer_pv: "PV gesamt "              # Default: "PV gesamt "
  footer_export: "Einspeisung heute "  # Default: "Einspeisung heute "
  footer_wr: "WR heute "               # Default: "Haupt-WR heute " (EN: "Main WR today ")
  footer_bkw: "Balkon heute "        # Default: "Balkonkraftwerk heute "
```

*Hinweis: Die Tagesertrags-Keys wurden von `kostal_day`/`kostal_day2` in die
neutraleren `wr_day`/`wr_day2` umbenannt (Default-Entitäten unverändert).
Alte Config-Einträge werden nicht mehr ausgewertet — ggf. unter den neuen
Keys erneut eintragen.*

*Batterie: Die Restkapazität wird standardmäßig berechnet (SoC ×
`battery_capacity_kwh`), dafür ist keine eigene Entität nötig. `battery_kwh`
ist nur noch ein optionaler Override (kein Default mehr); das frühere
Text-Label `battery_capacity` entfällt — die Gesamtkapazität wird als Zahl
in `battery_capacity_kwh` geführt und automatisch als „/ X,X kWh" angezeigt.*

Die im Label-Block genannten Defaults gelten für `language: de` (Standard).
Mit `language: en` greifen automatisch englische Defaults (z. B.
`bkw_title: "Balcony PV"`, `house_sub: "Consumption (smoothed)"`,
`footer_autarky: "Self-sufficiency today "`), solange kein eigenes Label
gesetzt ist.

### Defaults (falls ohne `entities:`)

| Key | Default-Entität | Bedeutung |
|---|---|---|
| `sun` | `sun.sun` | Sonnenstand (Elevation/Azimut) |
| `pv_dc1` | *(kein Default — optional)* | PV 1 (DC); Box nur sichtbar wenn gesetzt |
| `pv_dc2` | *(kein Default — optional)* | PV 2 (DC); Box nur sichtbar wenn gesetzt |
| `wr_ac` | `sensor.wechselrichter_ac_power` | WR AC-Leistung (<0 = lädt Speicher) |
| `bkw_ac` | `sensor.opendtu_ac_power` | Zweite PV-Anlage / Eigenproduktion (AC) |
| `bkw_ch1` … `bkw_ch4` | `sensor.bkw_ch1_power` … | Kanäle der zweiten Anlage |
| `bkw_dc` | `sensor.opendtu_dc_power` | DC-Leistung der zweiten Anlage |
| `wr_dc3` | *(kein Default — optional)* | 3. PV-String (DC); Block nur sichtbar wenn gesetzt |
| `wr_dc4` | *(kein Default — optional)* | 4. PV-String (DC); Block unten links vom WR, nur sichtbar wenn gesetzt |
| `wr3_title` / `wr3_sub` | *(Labels)* | Titel + kWp-Unterschrift des 3. Blocks (Default-Titel "PV 3"; z. B. Sub "4,60 kWp") |
| `wr4_title` / `wr4_sub` | *(Labels)* | Titel + kWp-Unterschrift des 4. Blocks (Default-Titel "PV 4") |
| `battery_power` | `sensor.wechselrichter_battery_power` | Speicher (<0 = lädt) |
| `battery_soc` | `sensor.wechselrichter_battery_soc` | SoC in % |
| `battery_kwh` | *(kein Default — optional)* | Rest-kWh-Entität; überschreibt die Berechnung SoC × `battery_capacity_kwh` |
| `grid` | `sensor.ksem_ac_meter_watts` | Netz (<0 = Einspeisung) |
| `grid_hz`, `grid_v_a/b/c` | `sensor.ksem_ac_meter_hz`, `..._phase_voltage_an/bn/cn` | Netzqualität |
| `house` | `sensor.hausenergie_geglattet` | Hausverbrauch (geglättet) |
| `autarky_day` | `sensor.wechselrichter_autarky_day` | Autarkie heute % |
| `wr_day` / `wr_day2` | `sensor.wechselrichter_energy_pv1_day` / `..._pv2_day` | Tageserträge |
| `wr_dc3_day` / `wr_dc4_day` | *(kein Default — optional)* | Tagesertrag PV 3 / PV 4; addiert auf „Haupt-WR heute" |
| `bkw_day` | `sensor.opendtu_yield_day` | Tagesertrag zweite Anlage |
| `export_day` | `sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag` | Einspeisung heute (Wh) |

Layout/Positionen sind SVG-Koordinaten im `viewBox="0 0 900 528"` — Karten
(`box(...)`), Pfeile (`flow(...)`) und Beschriftungen (`lbl(...)`) stehen direkt
im `set hass()`-Code und lassen sich leicht verschieben.

## Weiterentwicklung mit KI

Die Datei ist bewusst in einem Stück gehalten (eine Klasse, ein `set hass()`-Setter,
SVG-String-Konkatenation), damit sie gut von KI-Assistenten verstanden und
geändert wird. Ein fertiger System-Prompt für solche Änderungen liegt in
[`PROMPT.md`](PROMPT.md) — einfach in Claude, ChatGPT, Hermes o. Ä. einfügen
und die Datei anhängen.

**Wichtigste Eigenheit:** Die Card rendert bei jedem `hass`-Update das komplette
SVG neu (`innerHTML`). CSS-Keyframe-Animationen starten dabei **immer von vorn** —
Dauer-Animationen (Sonnendrehung, Wolken, Dash-Fluss der Pfeile) laufen deshalb per `requestAnimationFrame`
mit in der Instanz gehaltenen Zählern (`_rot`, `_cloudT`, `_flowT`).

## Changelog

Der komplette Versionsverlauf (neueste zuerst) steht in
[`changelog.md`](changelog.md); die Details jeder Version in
[`release_notes/`](release_notes/).

## Lizenz

MIT
