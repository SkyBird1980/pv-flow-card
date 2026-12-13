# pv-flow-card v20261212j

## Änderungen seit v20261212i

### Kostal WR und Batterie mittig unter der PV-2-Box
Wechselrichter- und Batterie-Block wurden um 28 px nach rechts verschoben,
sodass beide direkt unter der PV-2-Box (Mitte) liegen — die Mittelachse
verläuft jetzt durch PV 1/PV 2/PV 3-Mitte (x=334) durch Kostal WR und
Batterie.

**Angepasst:**
- Kostal-WR-Box: x 230 → 258 (Mitte 306 → 334)
- Batterie: Korpus x 270 → 298, Klemme 292 → 320, Füllung 276 → 304,
  alle Labels 305 → 333 (Mitte 333)
- **Pfeile** entsprechend nachgeführt:
  - PV 1/PV 2/PV 3/PV 4 → Kostal WR: neue Endpunkte auf der WR-Box
    (PV 2 jetzt senkrecht auf die WR-Mitte)
  - Kostal → Haus und Kostal → Netz: Start an der neuen WR-Rechtkante (410)
  - Überschuss (OpenDTU) → Kostal WR: neuer Endpunkt (410)
  - Laden/Entladen: versetzt an die neue Batterie-Mitte angedockt
    (Laden 321, Entladen 345)
  - „Einspeisung"-Label: Anchor mitgewandert (529)

Kein other Verhaltensänderungen; Debug-Optionen unverändert.

## Installation via HACS
Repository aktualisieren (HACS → pv-flow-card → Update). Bei manuellen
Ressourcen-URLs die Version bumpen: `?v=20261212j`
