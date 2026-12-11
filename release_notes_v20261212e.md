# pv-flow-card v20261212e

## Änderungen seit v20261212b

### Einspeisungspfeile jetzt WR-abhängig
- Der Einspeisungspfeil zum Netz wird pro Wechselrichter gezeichnet und nur,
  wenn genau dieser WR tatsächlich Leistung liefert (`ok()` + ≥ 15 W AC).
- Liefert ein WR 0 W oder `unavailable` (z. B. Abschaltung wegen zu wenig
  Sonne), entfallen sein Pfeil und sein „Einspeisung“-Label — auch im
  Debug-Modus `show_all_arrows`.
- Der Aufteilungsfaktor des Gesamtwerts auf beide WRs nutzt jetzt
  Absolutwerte; der Kostal-AC-Wert kann negativ sein (Einspeisung).
- 4 neue Tests (beide WR liefern / Kostal 0 W / beide WR aus / Debug-Modus
  mit beiden WRs aus), alle grün.

### Dash-Animation der Pfeile auf rAF-Loop umgestellt
- Die Dash-Animation der Flow-Pfeile lief bisher über CSS-Keyframes und
  startete bei jedem `hass`-Update/Re-Render von vorn — sichtbarer
  Animations-Reset („Ruck“ zurück).
- Jetzt läuft der `stroke-dashoffset` über denselben `requestAnimationFrame`-Loop
  wie Sonne und Wolken, mit eigener Dauer-Uhr (`this._flowT`) und
  Phasenversatz-Attributen (`data-dur`/`data-ph`) pro Pfeil.
- CSS-Keyframe `pvc-dash` entfernt; Pfeile laufen untereinander versetzt
  statt synchron zu wackeln.
- Hinweis: Der erste Versuch mit negativer `animation-delay` hat das Problem
  nicht behoben (CSS-Animation startet bei jedem innerHTML-Rebuild neu).

### README-Medien aktualisiert
- Screenshot im Editor-Modus ersetzt (Editor + Live-Vorschau).
- Demo-Video neu encodiert (H.264, crf 23, faststart, ohne Audio) und
  animiertes GIF (15 fps, 800 px) daraus generiert.

### PROMPT.md
- Architektur-Regeln an den aktuellen Stand angepasst: rAF-Pfeil-Animation
  (Ausnahmen-Liste korrigiert), Phasenversatz-Attribut-Pattern und die
  WR-gebundene Einspeisungs-Logik als dokumentierte Konvention.

## Installation
`www/community/pv-flow-card/pv-flow-card.js` herunterladen (oder via
HACS/Resource-URL) und in der Dashboard-Ressource die Version bumpen:
`?v=20261212e`
