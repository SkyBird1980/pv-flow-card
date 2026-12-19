# v20261219f — Fix: Pfeil-Animationen springen bei Wertänderungen zurück

## Das Problem
Die Dash-Animation der Flow-Pfeile rasterte bei jeder Wertänderung der
Leistungs-Entitäten sichtbar zurück/vor — wirkt wie ein Reset der Animation.

## Die Ursache
Beide animationsbestimmenden Parameter hingen am LIVE-Leistungswert `w`:

1. `data-ph` (Startversatz) enthielt `+ w*3` — jede Leistungsänderung
   verschob die Phase. (PROMPT.md Regel 3 verlangt seit jeher:
   „deterministisch aus der Geometrie" — der Code hatte dagegen verstoßen.)
2. `data-dur` (Geschwindigkeit) folgte mit `700/w` der Leistung — gut so —
   aber die Offset-Formel `(_flowT / dur * 22 + ph) % 22` multipliziert die
   globale Zeit mit `1/dur`: ändert sich `dur`, **springt** die Position,
   obwohl der Zeit-Zähler `_flowT` lückenlos weiterläuft.

Die früheren Fixes (31288af, c014dbb) behoben nur das Zurücksetzen bei
Re-Renders (Element-Neuerzeugung / CSS-Keyframes) — die Wertabhängigkeit
der Parameter blieb unbehoben.

## Der Fix
- `data-ph`: nur noch aus der statischen Pfeil-Geometrie.
- Dash-Offset wird pro Pfeil **integriert** statt aus globaler Zeit berechnet:
  `_flowAcc[Schlüssel] += dt * 22/dur` (Schlüssel = Geometrie in neuem
  `data-k`-Attribut, überlebt Re-Renders). Nur die Geschwindigkeit folgt dem
  Wert, die Position bleibt stetig.
- PROMPT.md Regel 3 ergänzt: live-wertabängige Animations-Parameter dürfen
  die Position nicht direkt skalieren — Integrationsregel.

## Verifikation
- jsdom-Animations-Regression (geraffter rAF, 400 W → 800 W mitten in der
  Animation): alter Stand springt 5.82 px; neue Version 0.000 px im
  Moment der Änderung, danach exakt dt·22/dur pro Frame.
- Editor-Smoke weiterhin 29/29, `node --check` ok.

Kein Breaking Change: gleiche Keys/Defaults, reines Animations-Verhalten.
