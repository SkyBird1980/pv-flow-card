# Referenz-Snapshot der `pv-flow-card`

Dieser Ordner enthält die **Letzstand-Kopie** der Card-Implementierung
(`pv-flow-card.js`) als Referenz zur Neuerstellungsvorlage `PROMPT.md` im
Repo-Root.

## Warum

- Die `PROMPT.md` beschreibt die Card vollständig — aber die beiden
  Base64-Sonnen-Grafiken (`PVC_SUN_BODY_B64`, `PVC_RAYS_B64`) lassen sich
  aus Text nicht reproduzieren; der Snapshot liefert sie 1:1.
- Bei einem Neuaufbau ist der Snapshot der direkte Bezugs-Stand:
  PROMPT.md = Soll-Vorlage, `reference/` = Ist-Implementierung.

## Pflege-Regeln

1. **Nicht isoliert editieren.** Die lebende Card ist die Datei im
   Repo-Root (`pv-flow-card.js`); dieser Ordner ist eine Momentaufnahme.
2. **Aktualisierung nur zum Release-Stand** (oder bei Meilensteinen wie
   dem Abschluss eines Neuaufbaus): aktuelle Root-Datei hierherkopieren
   und den Abschnitt „Stand" unten nachziehen.
3. Der Snapshot trägt keine eigene Version — maßgeb ist der
   `PVC_VERSION`-Wert in der kopierten Datei.

## Stand

- Fassung: `PVC_VERSION = '20261219i'` (19.12.2026, Tag `v20261219i`)