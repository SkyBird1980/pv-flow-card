# v20261213a — Editor-Fokus-Fix

## Bugfix: Fokus springt beim Tippen aus dem Eingabefeld

Im Konfigurator-Dialog der PV Flow Card sprang der Fokus nach jedem
Tastendruck aus dem aktiven Eingabefeld.

**Ursache:** HA schickt nach jeder Eingabe die geänderte Config per
`setConfig()` an den Editor zurück (config-changed → Dialog-State → Echo).
Der Editor hat daraufhin bei jedem Tastendruck komplett neu gerendert
(`innerHTML`-Neuaufbau aller Felder). Dabei wurde das gerade fokussierte
Eingabefeld zerstört und der Fokus verloren.

**Fix:**
- Der Editor rendert jetzt nur beim ersten `setConfig()` komplett.
- Alle weiteren `setConfig()`-Aufrufe synchronisieren nur die Feldwerte
  (`_syncValues`) — keine DOM-Strukturänderung, der Fokus bleibt im Feld.
- Die aktive Eingabe (`document.activeElement`) wird beim Sync
  übersprungen, damit laufende Eingaben nicht überschrieben werden.
- Checkboxen (grid_invert / show_all_arrows / Fußzeile) werden im
  Sync mitgeführt.
- `connectedCallback()` rendert nach, falls die Config vor dem Einfügen
  in den DOM kam.

**Test:** jsdom-Smoke-Test `test_editor_focus.js` simuliert den
HA-Echo-Loop (Tippen → config-changed → setConfig-Echo) und prüft, dass
der Fokus nach 6 Tastenechos im Feld bleibt, der eingegebene Wert korrekt
ist und alle 50 Editor-Felder weiterhin gerendert werden (PROMPT-Regel).
Bestehende Render-Smoke-Tests (Layout v20261212j) weiterhin grün.
