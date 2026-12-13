# pv-flow-card v20261212i

## Änderungen seit v20261212h

### PV2/PV3-Boxen getauscht (Mitte = PV 2, rechts = PV 3)
Die Anordnung der PV-Boxen entspricht jetzt dem Kodi-Addon (v2.1.8):

- **PV 1** links (unverändert)
- **PV 2** Mitte (vorher rechts)
- **PV 3** rechts (vorher Mitte, als „WR3-Block")
- **PV 4** unten links (unverändert)

Die DC-Pfeile zum Kostal-WR wurden an die neuen Box-Positionen angepasst:
PV 2 (Mitte) und PV 3 (rechts) speisen jetzt respective Pfeile aus ihrer
neuen Position. Die Box-Inhalte (Titel, DC-Wert, kWp-Unterschrift) bleiben
im gleichen Stil wie bisher.

### Sonstige Änderungen
- Keine — Normalbetrieb und Debug-Optionen (`show_all_arrows`) unverändert
  seit v20261212h.

## Installation via HACS
Das Repository als benutzerdefiniertes Repository in HACS hinzugefügt
(Kategorie: Lovelace), dann „pv-flow-card" installieren. Nach einem Update
in HACS die Dashboard-Ressource bzw. den Browser-Cache neu laden.
