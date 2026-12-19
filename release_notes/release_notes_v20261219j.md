# v20261219j — Labels an die Kodi-Addons angeglichen

## Warum

Zwei Paritaets-Punkte gegenueber den Kodi-Addons (script.pvflow /
screensaver.pvflow ab 2.2.6) geloest:

1. PV-3/PV-4-kWp-Unterschrift: Die Addons zeigen "4,60 kWp" als
   Default, sobald die Box aktiviert ist; die Card versteckte die Zeile
   standardmaessig (Default leer).
2. Haus-Titel: Die Card zeigte "🏠 Haus"/"🏠 House", die Addons
   "Haus"/"House" — Emoji gestrichen, beide Systeme benennen die Box
   jetzt identisch.

## Aenderung

- i18n: houseTitle de/en ohne Emoji; neue Keys wr3Sub/wr4Sub
  (de "4,60 kWp", en "4.60 kWp" — Muster wie pv1Sub/pv2Sub).
- Render: wr3_sub/wr4_sub fallen auf T.wr3Sub/T.wr4Sub zurueck
  (statt leer) — die Zeile ist standardmaessig sichtbar.
- Editor: Platzhalter wr3_sub/wr4_sub "4,60 kWp"; house_title "Haus".
- PROMPT.md + README nachgezogen; Referenz-Snapshot aktualisiert.

## Test

- node --check gruen; Editor-Smoke (55 Assertions) gruen.