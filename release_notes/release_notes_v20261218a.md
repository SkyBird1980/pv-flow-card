# v20261218a — Keys neutral umbenannt + README auf HA-Marktplatz

## Änderung: Kostal-Keys neutral umbenannt

Die Tagesertrags-Keys `kostal_day`/`kostal_day2` heißen jetzt
`wr_day`/`wr_day2` — neutraler und konsistent mit den Keys der zusätzlichen
PV-Strings (`wr_dc3`/`wr_dc4`).

**Details:**
- Default-Entitäten unverändert übernommen:
  `sensor.wechselrichter_energy_pv1_day` / `sensor.wechselrichter_energy_pv2_day`.
- Harter Cut: Alte Config-Einträge (`kostal_day`/`kostal_day2`) werden nicht
  mehr ausgewertet — bei Bedarf unter den neuen Keys erneut eintragen.
- Umbenannt an allen Stellen: `DEFAULT_ENTITIES`, Render-Auswertung (`kDay`)
  und Editor-Felder; diverse Code-Kommentare neutralisiert.
- Default-Labels („Kostal WR", „Kostal heute") bleiben unverändert.
- README (YAML-Beispiel, Defaults-Tabelle) angepasst plus Umbenennungs-Hinweis.

## Änderung: README — Installation auf HA-Marktplatz umgestellt

- „Variante A: Mit HACS" → **„Variante A: Über den HA-Marktplatz
  (empfohlen)"**: Schritte bereinigt (Einstellungen → Marktplatz →
  Benutzerdefinierte Repositorys → Repo-URL eintragen → installieren);
  Updates laufen künftig über den Marktplatz.
- „Variante B" heißt jetzt „Manuell (ohne Marktplatz)".
- Rechtschreibung/Typografie korrigiert (deutsche Anführungszeichen,
  „keine Chart-Bibliotheken", „zählt", Gedankenstriche vereinheitlicht).
- Halbe/kaputte Sätze und die fehlerhafte Schritt-Nummerierung entfernt.