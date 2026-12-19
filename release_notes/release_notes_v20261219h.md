# v20261219h — Fix: Sonnenlauf-Bogen lies sich im Editor nicht abwaehlen

## Warum

Beim Abwaehlen der neuen Checkbox „Sonnenlauf-Bogen anzeigen“ wurde der Wert
nicht in die Config geschrieben: Der Event-Handler fuer Checkboxen kannte
`grid_invert`, `show_all_arrows` und `footer`, aber nicht `show_sun_path`.
Die `config-changed`-Meldung lief mit unveraenderter Config zurueck zu HA,
und `_syncValues` setzte die Checkbox wieder auf „angehakt“ zurueck — der
Haken liess sich nicht entfernen, „Speichern“ wirkte kaputt.

## Aenderung

- Fehlender Branch im Checkbox-Handler ergänzt (gleiche Semantik wie `footer`:
  Default an → Abwaehlen schreibt `show_sun_path: false`, erneutes Anhaehlen
  loescht den Key wieder).

## Test

- A/B-Nachweis: alter Stand (v20261219g) scheitert am neuen Smoke-Test
  („Abwaehlen schreibt show_sun_path:false in die Config“), neue Stand
  (v20261219h) besteht alle Assertions (inkl. Snap-back-Pruefung via
  `_syncValues`).
