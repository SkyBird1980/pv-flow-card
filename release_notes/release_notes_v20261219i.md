# v20261219i — Fix: PV-3-Titel konsistent mit PV 1/2/4

## Warum

Der Editor-Platzhalter fuer den Titel des 3. PV-Strings (`wr3_title`)
lautete „PV Süd", obwohl der Render-Default und die Schwester-Karten
„PV 1", „PV 2" und „PV 4" heissen — die Benennung des 3. Blocks des
Haupt-WR wich vom nummerischen Schema der uebrigen PV-Karten ab.
Zusaetzlich wurde der Platzhalter in der README faelschlich als Default
genannt (tatsaechlicher Render-Default war bereits „PV 3").

## Aenderung

- Editor-Platzhalter `wr3_title`: „PV Süd" → „PV 3" (nummerisches Schema
  wie PV 1/PV 2/PV 4; Render-Default und Editor sind jetzt identisch).
- README: Default-Kommentar im Config-Beispiel korrigiert + Options-
  tabelle nachgezogen.
- PROMPT.md (Komplettspezifikation): beide affected Stellen (§6.7, §9.2)
  aktualisiert — die dort dokumentierte Abweichung ist damit erledigt.
- Referenz-Snapshot `reference/pv-flow-card.js` auf den Stand v20261219i
  nachgezogen (Release-Regel aus PROMPT.md §13).

## Test

- `node --check pv-flow-card.js` gruen.
- Editor-Smoke (55 Assertions, inkl. aller vier Checkboxen) gruen —
  keine Regression.