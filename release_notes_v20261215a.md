# v20261215a — Sprachwahl, Editor-Defaults & Entitäten-Auswahl

## Neu: Sprache umschaltbar (Deutsch Standard, Englisch wählbar)

Alle Pfeil-Texte, Statusmeldungen und Default-Beschriftungen der Card sind
jetzt wahlweise **Deutsch (Standard)** oder **Englisch**:

```yaml
type: custom:pv-flow-card
language: en   # oder de (Standard)
```

Im Konfigurations-Dialog gibt es dafür einen Sprach-Umschalter (Optionen).

Betroffen u. a.:

- Pfeil-Labels: `Einspeisung`/`Export`, `Bezug`/`Import`,
  `Lädt`/`Charging`, `Entlädt`/`Discharging`, `Hält`/`Idle`,
  `Laden ← Überschuss`/`Charge ← Surplus`
- Zustände: `Nacht`/`Night`, `Keine Kanäle aktiv`/`No channels active`,
  `Kanäle offline (WR aus)`/`Channels offline (inverter off)`
- Default-Beschriftungen: `🏠 Haus`/`🏠 House`, `Verbrauch (geglättet)`/
  `Consumption (smoothed)`, `Balkonkraftwerk`/`Balcony PV`,
  `Netz (KSEM)`/`Grid (KSEM)`, `7,7 kWh`/`7.7 kWh`, Fußzeilen-Labels
  (`Autarkie heute`/`Self-sufficiency today` u. a.)
- **Zahlen- und Datumsformate folgen der Sprache** (de: `1.234,5`,
  en: `1,234.5`; Uhrzeiten de 24 h / en 24 h). Explizit gesetzte
  `labels:`-Werte haben immer Vorrang vor den Sprach-Defaults.

## Neu: Editor füllt keine Defaults mehr vor

Bisher schrieb der Konfigurations-Dialog Default-Werte (z. B.
`sensor.wechselrichter_ac_power`) sofort in die Config — beim Ändern
sichtbar und hinderlich. Jetzt:

- Leere Felder zeigen den Default nur als **grauen Platzhalter** —
  nichts landet in der Config.
- Eingaben werden übernommen beim **Verlassen des Feldes** (Tab/Feldwechsel),
  per **Enter** oder **Klick außerhalb** des Dialogs.
- Ein **leeres Feld entfernt** den Wert wieder aus der Config — die Card
  fällt dann auf den (sprachabhängigen) Default zurück.
- Der Sprach-Umschalter wird sofort übernommen.

## Neu: Entitäten aus einer Liste wählen

Alle Entitäts-Felder im Editor bieten jetzt eine **Autocomplete-Liste**
aller in HA vorhandenen Entitäten (sortiert, mit freundlichem Namen als
Hinweis). Einfach tippen zum Filtern oder aus der Liste wählen — die
Entity-ID wird übernommen.

## Tests

- Neuer jsdom-Test `test_i18n_editor.js`: de/en-Rendering (Card + Editor),
  Zahlenformate, Label-Override, Datalist-Aufbau, Draft-Verhalten
  (Tippen/Change/Enter/Klick-außerhalb/Leeren), Sprach-Select, alle
  50 Editor-Felder — grün.
- Bestehende Tests (`test_pvflow_j.js` Layout/Geometrie,
  `test_editor_focus.js` Fokus-Echo-Loop) weiterhin grün.

🦞 Made with [OpenClaw](https://openclaw.ai)
