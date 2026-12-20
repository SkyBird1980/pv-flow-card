# v20261220a — Version im Konfigurations-Editor anzeigen

## Warum

Nach einem Update ueber den HA-Marktplatz ist nicht immer sofort
sichtbar, welche Card-Version tatsaechlich laufen darf: der
HA-Service-Worker cached /local/-Dateien bis zu 24 h, und ein Pull
ueber den Marktplatzaenderungen folgt nach. Bisher half nur die
Browser-Konsole (pvFlowCardVersion) — umstaendlich fuer den
schnellen Check.

## Aenderung

- Editor (_render): Versions-Zeile am Ende — "pv-flow-card v<Version>"
  aus PVC_VERSION, rechtsbuendig, 11 px, Sekundaendaerfarbe. Statischer
  Text, keine Events, keine Config-Änderung.
- PROMPT.md §9.3 (Aufbau) + §14 (Checkliste) nachgezogen; README
  um einen Hinweis zur Versionsanzeige ergaenzt; Referenz-Snapshot
  aktualisieren.

## Test

- node --check gruen; Editor-Smoke gruen (siehe Commit).
