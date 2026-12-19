# v20261219b — Fix: Auswahlliste am Tablet (Auswahl + Scrollen)

## Problem (nach v20261219a)

Die neue Auswahlliste schloss beim Fokusverlust (blur) nach 400 ms. Auf
Touch-Geräten feuert blur aber bereits beim Antippen — auf dem Tablet war
die Liste dann wieder zu, bevor der Tap den Listeneintrag erreichte
(Auswahl unmöglich), und Scroll-Gesten in der Liste wurden unterbrochen.

## Fix

Die Liste schließt jetzt nicht mehr bei blur/focusout. Geschlossen wird sie
nur noch durch:

- Tap außerhalb des Editors (offene Eingaben werden wie bisher übernommen)
- Fokus auf ein anderes Feld/Element
- Auswahl eines Eintrags selbst
- Escape (Tastatur)

Damit überleben Taps und Scroll-Gesten den Fokuswechsel zuverlässig.
Keine Config-Änderung.
