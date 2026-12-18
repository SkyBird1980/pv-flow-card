# v20261218d — Speicher-Beschriftung neutral + Rest-kWh-Berechnung

## Speicher (Batterie) ist jetzt modellneutral und kommt ohne Extra-Entität aus

**Neue Option `battery_capacity_kwh` (Zahl):** Gesamtkapazität des Speichers in
kWh. Die Restkapazität wird standardmäßig als **SoC × Gesamtkapazität** berechnet —
Nutzer brauchen dafür keine eigene `battery_kwh`-Entität. Die Kapazität wird
automatisch als Suffix „/ X,X kWh" angezeigt.

**`battery_kwh`-Entität ist jetzt optionaler Override:** Ist sie explizit
gesetzt, hat ihr Wert Vorrang (Abwärtskompatibilität). Der Default
`number.batterie_kapazitat_aktuell` wurde **entfernt** — wer sich darauf
verlassen hat, muss die Entität jetzt explizit setzen oder auf die neue
Berechnung umstellen.

**Text-Label `battery_capacity` entfällt:** Die Kapazität wird als Zahl in
`battery_capacity_kwh` geführt (Rechnung + Anzeige). Wer das Text-Label
gesetzt hat, verliert damit die Anzeige — stattdessen `battery_capacity_kwh`
setzen.

**Label-Default neutral:** „HVS" → **„Speicher"** (EN: **„Battery"**) —
neuer i18n-Key `batteryLabel`, damit sprachabhängig wie alle anderen Titel.

**Editor:**
- Neu in „Optionen": „Gesamtkapazität Speicher (kWh)" (Zahlenfeld, wirkt sofort)
- „Batterie kWh (Entität, optional)" mit Hinweis, dass sie die Berechnung
  überschreibt
- Das Label-Feld „Batterie Kapazität" entfällt

**README:** Batteriekapitel aktualisiert; veraltete „Kostal"-Default-Kommentare
in den Beispielen (`wr_title`, `footer_wr`, `wr_dc3_day`/`wr_dc4_day`) berichtigt.

**Verhalten ohne Konfiguration:** Weder `battery_kwh` noch
`battery_capacity_kwh` gesetzt → die Karte zeigt 0,0 kWh (wie bisher bei
fehlender Entität).