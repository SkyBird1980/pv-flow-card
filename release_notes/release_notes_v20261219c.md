# v20261219c — Fix: Entität per Tap auf dem Tablet übernehmen

## Problem (nach v20261219b)

Die Liste öffnet und scrollt, aber ein Tap auf einen Eintrag schrieb nichts
ins Feld: Android unterdrückt das `click`-Event auf Items in scrollbaren
Containern bzw. bei offenem Bildschirm-tastatur-Layout teils zuverlässig.

## Fix

Die Übernahme läuft jetzt primär über `pointerdown`/`pointerup` mit
Bewegungs-Schwelle:

- Tap (Bewegung ≤ 10 px) → die Entity wird sofort übernommen
- Scrollgeste (Bewegung > 10 px oder `pointercancel`) → keine Übernahme,
  die Liste scrollt weiter

Das bisherige `click` bleibt als Fallback für Browser ohne Pointer-Events
stehen (mit Dedupe gegen Doppelübernahme). Keine Config-Änderung.
