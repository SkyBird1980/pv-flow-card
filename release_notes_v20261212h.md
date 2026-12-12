# pv-flow-card v20261212h

## Änderungen seit v20261212g

### show_all_arrows (Debug-Option): Einspeisungspfeile werden immer gezeichnet
Die Debug-Option `show_all_arrows` (Checkbox im Karten-Editor) hat die
beiden Einspeisungspfeile („Einspeisung“) bisher unterdrueckt, wenn ein WR
gerade 0 W / NA liefert. Das war für Debug-Zwecke hinderlich, weil der
Pfeilverlauf dann nicht vollständig sichtbar war.

**Neues Verhalten:**
- **Debug (`show_all_arrows` an):** Beide Einspeisungspfeile und ihre Labels
  werden immer gezeichnet — auch wenn ein WR 0 W liefert (Dummy-Breite 20).
- **Normal (Debug aus):** unverändert — Pfeil pro WR nur, wenn der WR selbst
  Leistung liefert (Sensor ok UND >= 15 W). Ein WR, der nichts einspeist,
  bekommt weiterhin keinen Pfeil.

Kein Verhalten für den Normalbetrieb geändert.

## Installation
`www/community/pv-flow-card/pv-flow-card.js` herunterladen (oder via
HACS/Resource-URL) und in der Dashboard-Ressource die Version bumpen:
`?v=20261212h`
