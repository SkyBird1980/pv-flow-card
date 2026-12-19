# v20261219a — Editor: Entitätswahl auch per Touch (Android-Tablet)

## Problem

Die Entitäts-Auswahlliste im Konfigurations-Dialog basierte auf der nativen
`<datalist>`. Deren Dropdown wird von **Android Chrome** (und dem HA
Companion auf Tablets) sowie iOS Safari **gar nicht gerendert** — auf einem
Android-Tablet waren die Entitäts-Felder daher reine Textfelder ohne
Auswahl.

## Lösung

Die Auswahlliste ist jetzt eine **eigene, touch-taugliche Liste** (Vanilla
JS, ohne Abhängigkeiten/Build):

- Tap aufs Entitäts-Feld → die Liste öffnet sich (pro Feld gefiltert nach
  Einheit/Domain, wie bisher)
- Tap auf einen Eintrag → die Entity-ID wird sofort übernommen
- Tippen filtert die Liste weiter ein (über Entity-ID **oder** freundlichen
  Namen)
- Ist unten zu wenig Platz, klappt die Liste nach oben
- Pfeiltasten/Enter/Escape funktionieren weiterhin (Desktop)
- Angezeigt werden max. 60 Treffer; tippen grenzt ein

Die Felder bleiben frei textbar — Entities, die nicht in der Liste
vorkommen (z. B. Template-Sensoren), kann man wie bisher direkt eintippen.

**Keine Config-Änderung:** gleiche Keys, gleiche Defaults, gleiche
Filterlogik — reine Ersetzung der Editor-Auswahlanzeige. Alle Desktop-
Verhalten bleiben unverändert.
