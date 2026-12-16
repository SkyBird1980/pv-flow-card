# v20261216c — Test-Marker: diagonaler „Test"-Schriftzug

Workflow-Test: Die Card zeigt einen roten, halbtransparenten Schriftzug
**„Test"**, der diagonal von links unten nach rechts oben über die gesamte
Karte läuft (Mitte 450/265, Rotation −29°, Schriftgröße 72, opacity 0.75).
Der Text wird zuletzt ans SVG gehängt und liegt damit über allen anderen
Elementen.

Reiner Testeinbau (temporär) — Probelauf des Release-Workflows
(Release → Update über den HA-Marktplatz). Wird nach dem Test wieder entfernt.

**Test:** `node --check pv-flow-card.js` grün; Sichtbarkeit des
Schriftzugs direkt in der Karte.