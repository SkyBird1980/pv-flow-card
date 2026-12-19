# v20261219k — PV-3/4-kWp-Defaults wieder leer (universelle Nutzbarkeit)

## Warum

v20261219j hatte '4,60 kWp' als Default fuer wr3_sub/wr4_sub
introduziert (Angleichung an die Kodi-Addons). Das war fehlgeleitet:
PV 3/PV 4 sind optionale Platzhalter-Features — in vielen Anlagen
existieren diese Strings ueberhaupt nicht. Ein erfundener Anzeigewert
als Default waere fuer jede Anlage irrefuehrend, die die Box aktiviert.
Card und Addon sollen universell nutzbar sein.

## Aenderung

- wr3_sub/wr4_sub: Default zurueck auf leer (Zeile bleibt verborgen,
  bis ein eigener Wert gesetzt wird); i18n-Keys wr3Sub/wr4Sub entfernt.
- Editor: Platzhalter-Hinweis '4,60 kWp' wie vor v20261219j (nur
  Beispieltext, kein Default).
- PROMPT.md Regel 7 praezisiert: optionale Boxen bekommen keine
  erfundenen Anzeigewerte als Defaults.
- Kodi: parallele Aenderung in v2.2.7 (pv3_kwp/pv4_kwp-Defaults geleert).

## Test

- node --check gruen; Editor-Smoke (55 Assertions) gruen.