# pv-flow-card v20261212g

## Änderungen seit v20261212f

### Fix: Sternenhimmel-Funkeln wurde bei Daten-Updates zurückgesetzt
Das Funkeln der Sterne lief bisher per CSS-Keyframe (`pvc-tw`) mit
`animation-delay`/`animation-duration` im Inline-Style. Da das SVG bei jedem
`hass`-Update komplett neu gesetzt wird (`innerHTML`), startete die
CSS-Animation bei jedem Update von vorn — sichtbar als Reset des Funkelns.

**Fix:** Funkeln jetzt auf demselben rAF-Loop wie Sonne, Wolken und
Einspeisungspfeile:
- Jeder Stern trägt `data-ph` (Phase, index-basiert) und `data-dur`
  (2,6–4,1 s gestaffelt) als Daten-Attribute.
- Pro Frame wird die Opacity als Sinusfunktion gesetzt
  (`0.55 + 0.4 * sin(...)`), der Zähler `this._flowT` läuft über Re-Renders
  hinweg weiter.
- CSS-Keyframe `pvc-tw` und die Inline-`animation-delay`-Styles entfernt;
  der Batteriepuls (`pvc-pls`) bleibt bewusst als CSS-Keyframe (kurze,
  lus-Animation).

### PROMPT.md / Tests
- Regel 2: „Funkeln der Sterne" aus der CSS-Ausnahmen-Liste entfernt und als
  umgesetztes Beispiel dokumentiert.
- 3 neue Tests: Sterne tragen `data-ph`/`data-dur`, kein `animation-delay`
  und kein `pvc-tw` mehr im Render; Batteriepuls bleibt CSS.

## Installation
`www/community/pv-flow-card/pv-flow-card.js` herunterladen (oder via
HACS/Resource-URL) und in der Dashboard-Ressource die Version bumpen:
`?v=20261212g`
