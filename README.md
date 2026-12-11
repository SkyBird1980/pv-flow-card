# PV Flow Card

Eine animierte **Home-Assistant-Card** für den PV-Energiefluss: Dach-Sonnenstand,
drehende Sonne oder Sternenhimmel, treibende Wolken, animierte Leistungspfeile
zwischen PV, Wallbox/WR, Haus, Speicher und Netz — alles in einer SVG-Card,
ohne Abhängigkeiten (kein Chart-Bibliotheken, reines Vanilla-JS + SVG).

![PV Flow Card](screenshot.png)

## Features

- **Himmel nach Sonnenstand**: hellblauer Himmel mit Sonne bei Tag, dunkelblauer
  Sternenhimmel mit funkelnden Sternen und Halbmond mit Gesicht nachts
- **Sonne** positioniert sich nach `sun.sun` (Elevation/Azimut) und dreht langsam,
  wenn PV aktiv ist; Rotation überlebt Card-Re-Renders (requestAnimationFrame)
- **Wolken** treiben dauerhaft von links nach rechts und kommen links wieder von vorne an
- **Animierte Pfeile** (Dash-Animation) für jede Leistungsrichtung, Geschwindigkeit
  skaliert mit der Leistung:
  - PV (Ost/West) → WR → Haus
  - Eigenproduktion (z. B. OpenDTU/Hoymiles) → Haus
  - Netz ↔ Haus (Bezug rot, Einspeisung grün)
  - Speicher lädt (grün) / entlädt (violett), füllender Balken pulsiert
  - „Überschuss → Speicher"-Pfad für WR, der aus Eigenstrom lädt
- **Kennzahlen**: SoC, Lade-/Entladeleistung, Spannungen/Frequenz am Netz,
  Tageserträge, Autarkiequote
- **Nur eine Datei**, keine Build-Schritte, keine externen Libraries

## Installation

1. `pv-flow-card.js` nach Home Assistant nach
   `www/community/pv-flow-card/pv-flow-card.js` kopieren
   (Pfad via „Datei- & Ordner-Browser"-Add-on oder Samba/SSH).
2. Einstellungen → Dashboards → Resources → „JS-Module" hinzufügen:
   `/local/community/pv-flow-card/pv-flow-card.js`
   (bei Updates die `?v=`-Version bumpen bzw. Hard-Refresh).
3. Card zum Dashboard hinzufügen:

```yaml
type: custom:pv-flow-card
# optional:
# grid_invert: true   # Vorzeichen des Netz-Sensors umdrehen
```

## Anpassen

Die Card liest **feste Entitäts-IDs** — passe sie in `pv-flow-card.js` an
(Suchbegriff `sensor.` / `number.`):

| Entität | Bedeutung |
|---|---|
| `sun.sun` | Sonnenstand (Elevation/Azimut) |
| `sensor.wechselrichter_dc1_power` | PV Ost (DC) |
| `sensor.wechselrichter_dc2_power` | PV West (DC) |
| `sensor.wechselrichter_ac_power` | WR AC-Leistung (<0 = lädt Speicher) |
| `sensor.opendtu_ac_power` | Zweite PV-Anlage / Eigenproduktion (AC) |
| `sensor.front_ch1_power` … `ch4` | Kanäle der zweiten Anlage |
| `sensor.opendtu_dc_power` | DC-Leistung der zweiten Anlage |
| `sensor.wechselrichter_battery_power` | Speicher (<0 = lädt) |
| `sensor.wechselrichter_battery_soc` | SoC in % |
| `number.batterie_kapazitat_aktuell` | nutzbare Kapazität kWh |
| `sensor.ksem_ac_meter_watts` | Netz (<0 = Einspeisung) |
| `sensor.ksem_ac_meter_hz`, `..._phase_voltage_an/bn/cn` | Netzqualität |
| `sensor.hausenergie_geglattet` | Hausverbrauch (geglättet) |
| `sensor.wechselrichter_autarky_day` | Autarkie heute % |
| `sensor.wechselrichter_energy_pv1_day` / `..._pv2_day` | Tageserträge |
| `sensor.opendtu_yield_day` | Tagesertrag zweite Anlage |
| `sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag` | Einspeisung heute (Wh) |

Layout/Positionen sind SVG-Koordinaten im `viewBox="0 0 900 528"` — Karten
(`box(...)`), Pfeile (`flow(...)`) und Beschriftungen (`lbl(...)`) stehen direkt
im `set hass()`-Code und lassen sich leicht verschieben.

## Weiterentwicklung mit KI

Die Datei ist bewusst in einem Stück gehalten (eine Klasse, ein `set hass()`-Setter,
SVG-String-Konkatenation), damit sie gut von KI-Assistenten verstanden und
geändert wird. Ein fertiger System-Prompt für solche Änderungen liegt in
[`PROMPT.md`](PROMPT.md) — einfach in Claude, ChatGPT, OpenClaw o. Ä. einfügen
und die Datei anhängen.

**Wichtigste Eigenheit:** Die Card rendert bei jedem `hass`-Update das komplette
SVG neu (`innerHTML`). CSS-Keyframe-Animationen starten dabei **immer von vorn** —
Dauer-Animationen (Sonnendrehung, Wolken) laufen deshalb per `requestAnimationFrame`
mit in der Instanz gehaltenen Zählern (`_rot`, `_cloudT`).

## Lizenz

MIT
