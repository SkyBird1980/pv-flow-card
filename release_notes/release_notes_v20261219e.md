# v20261219e — Fix: Entitaets-Auswahl im HA-Bearbeitungsdialog (Shadow-DOM)

## Das Problem
Die Auswahlliste oeffnete zwar, aber ein Klick/Tap auf einen Eintrag
uebernahm den Wert nicht — weder am PC noch im Tablet, in allen Versionen
seit 20261219a.

## Die Ursache
Home Assistant bettet den Karten-Editor in ein Shadow-Root ein
(`hui-card-element-editor`). Der document-weite Sicherheitsnetz-Listener
(`_outsideCommit`, Capture-Phase) bekommt `e.target` an der Shadow-Grenze
auf den Shadow-Host **retargeted**. Der Check `editor.contains(e.target)`
griff damit IMMER falsch (Containment funktioniert nicht in Shadow-Roots):

1. Tap auf einen Listeneintrag -> pointerdown
2. `_outsideCommit` haelt den Tap faelschlich fuer einen Klick ausserhalb
   -> `_closeEntDrops()` leert die Liste -> der getappte Eintrag wird detached
3. pointerup/click: das Event-Ziel ist jetzt das leere Feld, nicht mehr der
   Eintrag -> die Uebernahme-Bedingung schemeitert -> **kein Wert im Feld**

Ausserhalb eines Shadow-Roots (normaler DOM-Kontext) funktioniert `contains()`
korrekt — deshalb lieessen sich Tests in isolierter Umgebung nie replizieren.

## Der Fix
`_outsideCommit` bewertet jetzt `e.composedPath()` (echter Pfad ueber die
Shadow-Grenze hinweg) statt `contains(e.target)`; `contains()` bleibt nur als
Fallback fuer Browsers ohne `composedPath` bestehen. Zusaetzlich absichert:
`pickFrom()` ignoriert jetzt detachte Einträge statt eine Exception zu riskieren.

## Verifikation
- jsdom-Smoke: 29/29 (4 neue Shadow-Retargeting-Faelle)
- Echter Browser, Editor im Shadow-Root (HA-Dialog-Nachbau), reale Maus-Klicks:
  - v20261219d: Eintrag-Klick -> KEIN config-changed (Fehler reproduziert)
  - v20261219e: Eintrag-Klick -> Wert uebernommen + config-changed (Fix belegt)

Kein Breaking Change: gleiche Keys/Defaults, keine Config-Adapterierung.
