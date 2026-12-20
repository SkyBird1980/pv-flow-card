# Changelog — pv-flow-card

Kuratierter Digest, neueste Version zuerst. Die vollständigen Details jeder
Version stehen in den Release-Notes unter [`release_notes/`](release_notes/).

**Versionsschema:** `v<JJJJMMDD><Buchstabe>` (Erscheinungsdatum + Laufbuchstabe
des Tages). Frühe Entwicklungsversionen bis `v20261212b` haben keine eigenen
Release-Notes — Details in der Git-Historie. Seit `v20261220a` zeigt der
Karten-Editor die laufenden Version als Zeile „pv-flow-card v…" am Ende des
Konfigurations-Dialogs an.

## v20261220a (20.12.2026)

- **Version im Editor sichtbar:** Der Konfigurations-Dialog zeigt die
  Card-Version als Zeile „pv-flow-card v<Version>" am Ende an — schneller
  Check, welche Version tatsächlich läuft. Hintergrund: Der HA-Service-Worker
  cacht /local/-Dateien bis zu 24 h, ein Marktplatz-Pull wirkt nicht sofort.

## v20261219k (19.12.2026)

- **PV-3/PV-4-kWp-Defaults wieder leer:** PV 3/PV 4 sind optionale
  Platzhalter-Boxen — in vielen Anlagen existieren diese Strings gar nicht,
  ein erfundener Anzeigewert ('4,60 kWp') als Default wäre irreführend.
  Eigenen Wert über die Editor-Felder `wr3_sub`/`wr4_sub` setzen.
  (Parität: Kodi-Addons v2.2.7.)

## v20261219j (19.12.2026)

- **Labels an die Kodi-Addons angeglichen:** Haus-Titel ohne Emoji
  („Haus"/„House"); PV-3/PV-4-kWp-Unterschrift erhielten den Default
  „4,60 kWp" (wieder leer ab v20261219k).

## v20261219i (19.12.2026)

- **Fix: PV-3-Titel konsistent mit PV 1/2/4:** Editor-Platzhalter `wr3_title`
  „PV Süd" → „PV 3" (nummerisches Schema); Render-Default und Editor sind
  jetzt identisch.

## v20261219h (19.12.2026)

- **Fix: Sonnenlauf-Bogen ließ sich im Editor nicht abwählen:** Dem
  Checkbox-Handler fehlte der Branch für `show_sun_path` — das Abwählen
  feuerte die unveränderte Config zurück zu HA, der Echo setzte den Haken
  wieder drauf (Snap-back).

## v20261219g (19.12.2026)

- **Sonnen-Position überarbeitet:** Neue zentrale Abbildung — x über die
  volle Himmelbreite (Azimut Ost 90° → West 270°), **kein >300°-Folding
  mehr** (der Sommer-Sonnenuntergang klebte bisher am linken Rand), y mit
  sqrt-Skala, damit die tiefe Wintersonne sichtbar auf- und absteigt.
- **Neuer Sonnenlauf-Bogen** (Option `show_sun_path`, Standard an): die
  heutige Sonnenbahn als gestrichelte Linie, berechnet aus `zone.home`
  (Breite/Länge) + heutigem Datum. Sonne und Bogen nutzen dieselbe
  Abbildung — die Sonne liegt exakt auf der Bahn.
- **Bessere Sonnen-Fallbacks:** Fehlt `sun.sun`, rechnet die Card die
  Position aus Sonnen-Physik (`zone.home` + Uhrzeit); erst ohne `zone.home`
  greift die alte Uhrzeit-Näherung.

## v20261219f (19.12.2026)

- **Fix: Pfeil-Animationen springen bei Wertänderungen zurück:** Die
  Dash-Position wurde aus globaler Zeit × 1/Geschwindigkeit berechnet —
  änderte sich die Geschwindigkeit (sie folgt der Leistung), sprang die
  Position. Der Offset wird jetzt pro Pfeil **integriert** (Instanz-Map
  überlebt Re-Renders): nur die Geschwindigkeit folgt dem Wert, die
  Position bleibt stetig.

## v20261219e (19.12.2026)

- **Fix: Entitäts-Auswahl im HA-Bearbeitungsdialog (PC + Tablet):** HA
  bettet den Editor in ein Shadow-Root ein; der Outside-Click-Check hielt
  jeden Tap innerhalb für einen Klick außerhalb und entfernte das
  LISTEN-Element, bevor die Auswahl übernommen werden konnte.
  Inside/Outside wird jetzt über `e.composedPath()` bewertet statt
  `contains(e.target)` (das in Shadow-Roots nie funktioniert).

## v20261219d (19.12.2026)

- **Fix: Liste öffnete sich nach der Auswahl sofort wieder:** Der erneute
  Fokus auf das Feld hatte die Dropdown-Liste sofort wieder geöffnet —
  entfallen.
- **Hinweis Update-Cache:** Zeigt ein Update die alte Version weit, liegt
  das am HA-Service-Worker (cache-first, bis 24 h) — Strg+F5 umgeht das
  nicht. Aufräumen: PC F12 → Anwendung → Storage → „Website-Daten löschen";
  Companion-App (Android): App-Speicher → Cache leeren (nicht „Daten
  löschen"). Prüfen: Browser-Konsole `pvFlowCardVersion`.

## v20261219c (19.12.2026)

- **Fix: Entität per Tap auf dem Tablet übernehmen:** Android unterdrückt
  `click` auf Items in scrollbaren Containern teils zuverlässig. Die
  Übernahme läuft jetzt primär über `pointerdown`/`pointerup` mit
  Bewegungs-Schwelle (≤ 10 px = Tap, > 10 px = Scrollgeste); `click`
  bleibt Fallback mit Dedupe.

## v20261219b (19.12.2026)

- **Fix: Auswahlliste am Tablet (Auswahl + Scrollen):** Die Liste schließt
  nicht mehr bei blur/focusout — Touch-Geräte feuern blur bereits beim
  Antippen, die Liste war dann zu, bevor der Tap den Eintrag erreichte.
  Geschlossen wird nur noch durch Tap außerhalb, Fokuswechsel auf ein
  anderes Element, Auswahl selbst oder Escape.

## v20261219a (19.12.2026)

- **Entitätswahl auch per Touch (Android-Tablet, iOS Safari):** Die native
  `<datalist>` rendert auf diesen Geräten keinen Dropdown — stattdessen eine
  eigene, touch-taugliche Liste (pro Feld nach Einheit/Domain gefiltert,
  Tippen filtert über Entity-ID oder freundlichen Namen, max. 60 Treffer,
  bei wenig Platz öffnet sie sich nach oben). Keine Config-Änderung.

## v20261218d (18.12.2026)

- **Speicher (Batterie) modellneutral:** Neue Option `battery_capacity_kwh`
  (Gesamtkapazität in kWh) — die Restkapazität wird standardmäßig als
  SoC × Kapazität berechnet, ohne eigene `battery_kwh`-Entität; die Kapazität
  erscheint als Suffix „/ X,X kWh". Die `battery_kwh`-Entität ist jetzt
  optionaler Override — ihr Default wurde entfernt.
- **Label-Default neutral:** „HVS" → „Speicher" (EN: „Battery").

## v20261218c (18.12.2026)

- **Anzeigetexte ohne Markennamen (DE+EN):** WR-Titel „Kostal WR" →
  „Haupt WR" (EN: „Main WR"), Fußzeile „Haupt-WR heute"/„Main WR today".
  Explizit gesetzte `labels:`-Werte bleiben unverändert wirksam.

## v20261218b (18.12.2026)

- **Editor-Überschriften neutralisiert:** „Kostal WR" → „Haupt WR",
  „Balkonkraftwerk (OpenDTU)" → „Balkonkraftwerk", PV-3/4-Felder
  umbenannt. Reine Editor-Texte, keine Funktionsänderung.

## v20261218a (18.12.2026)

- **Keys neutral umbenannt:** `kostal_day`/`kostal_day2` → `wr_day`/`wr_day2`
  (Default-Entitäten unverändert). **Harter Cut:** Alte Config-Einträge werden
  nicht mehr ausgewertet — bei Bedarf unter den neuen Keys erneut eintragen.
- **README:** Installation auf HA-Marktplatz umgestellt (Marktplatz-first,
  HACS nur noch Legacy).

## v20261216d (16.12.2026)

- Test-Marker entfernt — die Card ist inhaltlich wieder im Zustand von
  v20261216b.

## v20261216c (16.12.2026)

- Workflow-Test des Release-Prozesses (Release → Update über den HA-Marktplatz):
  diagonaler „Test"-Schriftzug, temporär.

## v20261216b (16.12.2026)

- **Netz-Detailwerte klickbar:** L1/L2/L3-Spannung und Frequenz sind jetzt
  einzeln klickbar (More-Info-Dialog) — Nachtrag zu v20261216a.

## v20261216a (16.12.2026)

- **Klickbare Werte (HA-Verlaufsdialog):** Klick auf einen Leistungswert
  (Haupt-WR, Haus, Netz, Batterie, Balkonkraftwerk, PV 1–4) öffnet den
  HA-Standard-Verlaufsdialog (More-Info) der zugehörigen Entität. Werte ohne
  konfigurierte/verfügbare Entität sind nicht klickbar.

## v20261215b (15.12.2026)

- **Entitäten-Auswahl passender gefiltert:** Pro Feld nur Entitäten mit
  passender Einheit — Leistung: W/kW, Tageserträge: kWh/Wh, Batterie-
  Kapazität: kWh, SoC/Autarkie: %, Frequenz: Hz, Spannungen: V,
  Sonnenfeld: `sun.*`.

## v20261215a (15.12.2026)

- **Sprache umschaltbar** (Deutsch Standard, Englisch wählbar, Option
  `language`): alle Pfeil-Texte, Statusmeldungen und Default-Beschriftungen;
  Zahlen-/Datumsformate folgen der Sprache. Explizite `labels:`-Werte haben
  Vorrang.
- **Editor füllt keine Defaults mehr vor:** Leere Felder zeigen den Default
  nur als grauen Platzhalter; Eingaben werden beim Feldwechsel, per Enter
  oder Klick außerhalb übernommen — ein leeres Feld entfernt den Wert wieder.
- **Entitäten aus einer Liste wählen:** Autocomplete-Liste aller HA-Entitäten
  (sortiert, mit freundlichem Namen als Hinweis).

## v20261213a (13.12.2026)

- **Fix: Editor-Fokus springt beim Tippen nicht mehr aus dem Feld:** HA
  schickt nach jeder Eingabe die geänderte Config per `setConfig()` zurück;
  der Editor rendert nicht mehr komplett neu, sondern synchronisiert nur die
  Feldwerte (aktive Eingabe wird übersprungen).

## v20261212j (12.12.2026)

- **Layout: Haupt-WR und Batterie mittig unter der PV-2-Box** (wie das
  Kodi-Addon); alle abhängigen Pfeile und Labels mitgezogen.

## v20261212i (12.12.2026)

- **Layout: PV2/PV3-Boxen getauscht** (Mitte = PV 2, rechts = PV 3 — wie
  das Kodi-Addon v2.1.8); DC-Pfeile an die neuen Box-Positionen angepasst.

## v20261212h (12.12.2026)

- **Debug-Option `show_all_arrows`:** Einspeisungspfeile werden im Debug-
  Modus immer gezeichnet (auch wenn ein WR 0 W liefert); im Normalbetrieb
  unverändert — Pfeil nur, wenn der WR tatsächlich liefert.

## v20261212g (12.12.2026)

- **Fix: Sternenhimmel-Funkeln wurde bei Daten-Updates zurückgesetzt:**
  Funkeln läuft jetzt auf demselben rAF-Loop wie Sonne/Wolken/Pfeile
  (statt CSS-Keyframe, das bei jedem Re-Render von vorn startete).

## v20261212f (12.12.2026)

- **Fix: Pfeile liefen nachts statisch:** Der Animations-Loop startete nur
  mit Sonne/Wolken (nachts gibt es beides nicht) und crashete auf einem
  null-Wert — beides behoben; Pfeil-Elemente werden pro Frame neu abgefragt.

## v20261212e (12.12.2026)

- **Einspeisungspfeile jetzt WR-abhängig:** Pfeil + „Einspeisung"-Label nur,
  wenn der jeweilige WR tatsächlich liefert (Sensor ok und ≥ 15 W AC);
  der Aufteilungsfaktor nutzt Absolutwerte.
- **Dash-Animation auf rAF-Loop umgestellt** (statt CSS-Keyframes): kein
  Animations-Reset mehr bei jedem `hass`-Update; Pfeile laufen untereinander
  versetzt.

---

**Frühere Entwicklungsversionen** (bis `v20261212b`, ohne eigene Release-
Notes): Erstellt als animierte HA-Card (SVG, ohne Abhängigkeiten), dann
konfigurierbar (Entities/Labels/Footer), Config-Dialog/Editor, Größen-
Optionen, Front-PV-Kanäle und WR3-Block — Details in der Git-Historie.