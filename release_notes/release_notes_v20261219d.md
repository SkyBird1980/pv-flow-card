# v20261219d — Fix: Liste öffnete sich nach der Auswahl sofort wieder

## Fix

Nach dem Übernehmen einer Entität aus der Auswahlliste wurde das Feld erneut
fokussiert — der dabei feuersende Fokuswechsel hatte die Liste sofort wieder
geöffnet (auf jedem Gerät, da unabhängig von Touch). Entfallen: Nach der
Auswahl bleibt die Liste geschlossen.

## Wichtig: Update-Cache bei HA

Wird nach einem Update die alte Version weitershowen, liegt das am
HA-Service-Worker, der die Card-Datei bis zu 24 Stunden cache-first
speichert — Strg+F5 umgeht das nicht. Aufräumen (Details im README):
- PC: F12 → Anwendung → Storage → Website-Daten löschen
- Companion-App (Android): App-Speicher → Cache leeren (nicht „Daten löschen")
- Prüfen: in der Browser-Konsole `pvFlowCardVersion` eingeben
