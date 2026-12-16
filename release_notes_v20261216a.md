# v20261216a — Klickbare Werte: HA-Verlaufsdialog

## Feature: Entitäten anklickbar machen (Verlauf/More-Info)

Klickt man in der Card auf einen Leistungswert, öffnet sich der
HA-Standard-Verlaufsdialog (More-Info-Popup) für die zugehörige Entität —
gleiches Verhalten wie bei HA-eigenen Karten.

**Klickbar sind die Wert-Texte von:**
- Kostal WR (AC-Leistung)
- Haus (Verbrauch)
- Netz (Bezug/Einspeisung)
- Batterie (SoC + Lade-/Entladeleistung)
- Balkonkraftwerk (AC)
- PV-Boxen 1–4 (DC, nur wenn die Entität in der Config gesetzt ist)

**Details:**
- Klick-Handler registriert sich einmalig pro Card-Instanz und feuert das
  HA-eigene `hass-more-info`-Event → Standard-Verlaufsdialog (Histogramm).
- Werte ohne verfügbare Entität (nicht konfiguriert, `unavailable`/`unknown`)
  sind nicht klickbar — kein Event, kein Cursor-Zeiger.
- Visuelles Feedback: Cursor-Zeiger über klickbaren Werten, leichte
  Transparency beim Hover.
- Keine Änderungen am Layout oder an bestehenden Pfeilen/Animationen.

**Test:** jsdom-Smoke-Test `test_more_info.js` prüft: korrekte `data-ent`-Attribute,
Klick feuert `hass-more-info` mit richtiger Entität, unavailable-Entitäten nicht
klickbar, Handler nicht doppelt registriert bei Re-Render, Layout unverändert.
Bestehende Tests (Render v20261212j, Editor-Fokus) weiterhin grün.
