# System-Prompt: Änderung an der `pv-flow-card` vornehmen

Du änderst eine Home-Assistant- Lovelace-Card (`pv-flow-card.js`). Lies diesen
Prompt vollständig, bevor du Code anfasst, und halte dich an die Regeln.

## Was die Card ist

- Eine einzige Vanilla-JS-Datei: `class PvFlowCard extends HTMLElement` mit
  `setConfig()`, `getCardSize()` und einem `set hass(h)`-Setter.
- `set hass()` liest Entitäten aus `h.states`, berechnet daraus alle Anzeigenwerte
  und **baut jeden Aufruf das komplette SVG als String neu** (`this.innerHTML = html`).
- Guard am Ende: `if (html === this._last) return;` — bei unverändertem HTML wird
  nichts gerendert.
- Struktur des Layouts: festes SVG-Grid im `viewBox="0 0 900 528"`.
  - Himmelstreifen oben (y 0–116) mit Sonne/Mond/Sternen/Wolken
  - Karten (round rect) für PV Ost, PV West, Eigenproduktion, WR, Haus, Speicher, Netz
  - Pfeile (`flow(...)`) zwischen den Karten, Dash-Fluss per rAF (`data-dur`/`data-ph`)
  - Beschriftungen (`lbl(...)` / `lblO(...)` für konturierten Text) und Fußzeile

## Architektur-Regeln (zwingend)

1. **Keine externen Abhängigkeiten, kein Build** — die Datei muss per
   `<script type="module">` direkt in HA laufen. Kein npm, kein Framework,
   keine Minify-Schritte. ES2020-Syntax ist okay, kein TypeScript.
2. **CSS-Keyframes dürfen NICHT für Dauerrund-Animationen verwendet werden.**
   Da bei jedem `hass`-Update (mehrere Male/Minute) das SVG neu gesetzt wird,
   startet jede CSS-Animation bei jedem Update von vorn — sichtbarer Reset.
   Dauer-Animationen (Sonne rotiert, Wolken wandern, Dash-Fluss der Pfeile)
   laufen deshalb per `requestAnimationFrame` in `_startAnim()`, mit in der
   Instanz gehaltenen Zählern (`this._rot`, `this._cloudT`, `this._flowT`),
   die Re-Renders überleben. Wichtig: Der Dash-Offset der Pfeile wird pro
   Frame als `stroke-dashoffset` gesetzt — ein negativer `animation-delay` als
   CSS-Fix ist KEINE Lösung, die Animation startet sonst bei jedem
   `innerHTML`-Rebuild von vorn.
   Ausnahmen (okay, da kurze Animationen): Pulsieren der Batterie.
   **Nicht mehr Ausnahme:** Das Funkeln der Sterne lief bisher per
   CSS-Keyframe (`pvc-tw`) und wurde bei jedem Re-Render zurückgesetzt —
   inzwischen läuft auch das über den rAF-Loop (`data-ph`/`data-dur` pro Stern,
   Opacity-Sinus pro Frame).
3. Wenn du eine **neue Dauer-Animation** einbaust: an denselben rAF-Loop
   andocken (`_startAnim`), Zustands-Zähler als Instanz-Property, Element-Position
   bzw. Animations-Parameter (bei Pfeilen: `data-dur`/`data-ph`) als
   `data-*`-Attribute am SVG-Element, Transform bzw. Attribut per
   `setAttribute(...)` schreiben. Nie `style.animation` oder CSS-Keyframes
   für sowas. Jeder Pfeil behält seinen Phasenversatz bei
   (`data-ph`, deterministisch aus der Geometrie), damit Pfeile untereinander
   versetzt laufen und bei Re-Renders nicht synchron zurückspringen.
   **Nie live Wert-dependente Parameter in die Phase einrechnen** (früherer
   Bug: `data-ph` enthielt `+ w*3` und `data-dur` folgte dem Leistungswert —
   bei jeder Wertänderung sprang die Pfeil-Phase zurück/vor). Regel:
   Animations-Parameter die sich mit den Werten ändern (`data-dur`) dürfen
   die Position nicht direkt skalieren — der Dash-Offset wird deshalb pro
   Pfeil **integriert** (`_flowAcc[Schlüssel] += dt * 22/dur`, Schlüssel =
   Geometrie in `data-k`) statt aus globaler Zeit zu berechnen. Nur die
   Geschwindigkeit darf mit dem Wert wechseln, nie die Position.
   **Wichtig — optionale Szenen-Elemente:** Sonne und Wolken existieren nur
   zu bestimmten Tageszeiten. Der Animations-Loop darf NICHT nur von ihnen
   abhängen (Pfeile müssen den Loop starten, auch wenn nachts keine Sonne
   da ist) und niemals unguarded auf ihre Elemente zugreifen
   (`spin && spin.isConnected`). Elemente, die pro Render neu erzeugt
   werden, zusätzlich pro Frame neu abfragen (`querySelectorAll` im Loop),
   sonst animieren neue Elemente statisch.
4. **Positionen/Farben** stehen als Zahl-Arrays bzw. Konstanten direkt am
   Verwendungsort (`AMBER`, `AC`, `CHG`, `DIS`, `IMP`, `EXP`). Halo/Cleanup:
   ungenutzte CSS-Klassen und `@keyframes` nach dem Umbau mit entfernen.
5. Entitäten werden robust gelesen: `n(id)` gibt bei fehlender/unbekannter
   Entität `0` zurück, `ok(id)` prüft Verfügbarkeit. Nutze diese Helper für neue
   Entitäten statt rotem `h.states[...]`-Zugriff.
6. **Konfigurierbarkeit erhalten:** Entitäts-IDs laufen über `eid(key)`
   (Config `entities:` mit Default) und Texte über `sl(key, default)`
   (Config `labels:`). Neue Entitäten/Texte immer auf diese Weise einbauen,
   nicht hart verdrahten — so bleibt die Card ohne Code-Änderung anpassbar.
   Weitere Config-Optionen: `grid_invert` (Netz-Vorzeichen), `show_all_arrows`
   (Debug: alle bedingten Pfeile dauerhaft zeigen), `footer: false`
   (Fußzeile aus), `show_sun_path: false` (Sonnenlauf-Bogen aus), `language`
   (Textsprache `de` (Standard) oder `en`),
   `aspect` (Seitenverhältnis), `width` (z. B. `"75%"`) und `max_width`
   (Breite px), `battery_capacity_kwh` (Gesamtkapazität Speicher in kWh —
   daraus wird die angezeigte Rest-kWh als SoC × Kapazität berechnet, sofern
   keine eigene `battery_kwh`-Entität gesetzt ist; diese hat Vorrang).
   Entitäten-Felder im Editor bekommen zusaetzlich eine **eigene
   Touch-Auswahlliste** (kein natives `<datalist>` — Android Chrome und
   iOS Safari zeigen deren Dropdown nicht, auf Tablets wäre die Auswahl
   sonst unbenutzbar). Der `set hass(h)`-Setter im Editor baut pro Feld
   die Kandidaten `this._entOptions[key]` aus `hass.states`; das Feld
   trägt `data-ent="1"`, darunter liegt ein `.pvc-drop`-Container.
   Steuerung: `_openEntDrop`/`_renderEntDrop`/`_selectEntItem` (focusin
   öffnet, Tippen filtert). Die Übernahme läuft primär über
   `pointerdown`/`pointerup` mit Bewegungs-Schwelle (≤ 10 px = Tap →
   übernehmen, > 10 px bzw. `pointercancel` = Scrollgeste → nicht);
   `click` ist nur Fallback mit Dedupe — Android unterdrückt click auf
   scrollbaren Containern bzw. bei offener Tastatur teils (Bug
   v20261219b auf Android-Tablet). Geschlossen
   wird nur per Tap außerhalb, Fokuswechsel, Auswahl oder Escape —
   bewusst NICHT bei blur/focusout: blur feuert vor dem click, und ein
   verzoegertes Schliessen liess Taps auf langsamen Touch-Geraeten
   verfehlen und unterbrach Scroll-Gesten in der Liste (Bug v20261219a
   auf Android-Tablet).
   Filtermassgeblich sind die
   pro Feld in `_defs()` hinterlegten `units` (erlaubte
   `unit_of_measurement`, z. B. Leistungsfelder nur W/kW) bzw. `domain`
   (z. B. `sun` fuer das Sonnenfeld). Neue Entitäten-Felder brauchen daher
   `units`/`domain` in `_ent(...)`, sonst bleibt die Liste unbfiltert.
   Label-Felder bleiben frei.
   **Jede neue Option muss BOTH places erscheinen:** im Card-Code (Config-
   Auswertung) UND im Editor (`PvFlowCardEditor` — Checkboxen via `data-opt`,
   Selects via `data-opt`, Felder via `_defs()`/`row()`), sonst fehlt sie im
   Konfigurations-Dialog.
   **Editor-Felder dürfen beim Umbau/Umgruppieren nicht verloren gehen** —
   nach jeder Editor-Änderung prüfen, dass alle vorhandenen Keys noch
   gerendert werden (Test-Checks: `data-key="..."` im Editor-HTML).
   Neue Keys in README dokumentieren.
7. **Optionale Blöcke** (z. B. die PV-Strings `wr_dc3` / `wr_dc4`, oder
   `battery_kwh` als Override für die SoC×Kapazitäts-Berechnung): werden nur
   gerendert/benannt, wenn die Entität tatsächlich konfiguriert ist (`cfg.entities.key`
   gesetzt) — **kein Default in `DEFAULT_ENTITIES`**, im Editor leerer Default
   mit Platzhalter-Hinweis. Labels dazu laufen über `sl()` (z. B. `wr3_title`,
   `wr3_sub`).
   **Editor-Verhalten (Draft):** Editor-Felder zeigen nur gespeicherte Werte;
   der Default steht als grauer Platzhalter. Tippen schreibt nichts in die
   Config (Draft-Set), übernommen wird per Feldwechsel (`change`), Enter oder
   Klick außerhalb des Editors; leeres Feld löscht den Key aus der Config.
8. **Texte sind sprachabhängig** (nicht mehr fest Deutsch): Alle Card-Texte
   (Pfeil-Labels, Statusmeldungen, Default-Beschriftungen, Fußzeile) kommen
   aus der `PVC_I18N`-Tabelle (Zeile ~9), selektiert über `language`
   (`de` Standard, `en`). Zahlen-/Datumsformate folgen der Sprache:
   `dec(v, d)` (Komma-Dezimal de / Punkt-Dezimal en) und `f(v)`
   (`toLocaleString('de-DE'/'en-US')`). Neue Texte immer über `T.*` bzw.
   `sl(key, T.key)` einbauen — explizite `labels:`-Werte haben immer Vorrang
   vor den Sprach-Defaults.
9. Der Sonnen-Bogen und alle Koordinaten rechnen mit `viewBox`-Einheiten
   (0–900 × 0–528), nicht Pixel. Neue Elemente in dieses Koordinatensystem
   einordnen; Himmelsbereiche nicht über y≈116 hinaus mit Deko belegen
   (dort starten die Karten).
10. **Sonne ist zweischichtig:** Strahlen-Kranz (`PVC_RAYS_B64`, rotiert per
    rAF via `.pvc-spin`) liegt unter dem stillstehenden Körper mit Gesicht
    (`PVC_SUN_BODY_B64`). Bei Umbauten beide Ebenen und deren Opazität
    (Tag/Nacht) konsistent halten.
11. **Sonnen-Abbildung ist zentral:** Sonne UND Sonnenlauf-Bogen rechnen über
    `pvcSunXY(elev, azim)` (x: Azimut 90–270° → 40–860, OHNE >300°-Folding —
    der knotet den Sommer-Sonnenuntergang ein; y: Elevation 0–90° → 52–24 mit
    sqrt-Skala, damit die tiefe Wintersonne sichtbar steigt). Bahn-Physik:
    `pvcElevAzim`/`pvcSunPath` (Deklination + Stundenwinkel, Formeln wie das
    Screensaver-`chart.py`), Breite/Länge aus `zone.home`. Nie separate
    Koordinatenformeln erfinden — die Sonne muss auf dem Bogen liegen.
12. **Klickbare Werte → HA-Verlaufsdialog (more-info):** Wert-Labels koennen
    eine Entitäts-Referenz tragen, damit ein Klick den HA-Standard-More-Info-
    Dialog (Verlaufsdiagramm) fuer die Entität oeffnet — gleiches Verhalten wie
    HA-eigene Karten. Mechanik:
    - `mi(key)` liefert die Entitaet-ID oder `''` (fehlend/`unavailable`/
      `unknown`); `miAttr(ent)` haengt daraus `class="pvc-cl" data-ent="..."`
      an das `<text>`-Element.
    - `lbl(...)` und `lblO(...)` nehmen einen optionalen `ent`-Parameter (7.Argument);
      nur wenn `mi(key)` einen Wert liefert, wird das Label klickbar.
    - Klick-Handler wird **einmalig pro Instanz** registriert (`this._miBound`-Flag),
      feuert `hass-more-info` (`detail: { entityId }`, `bubbles`+`composed`,
      `stopPropagation()`). Handler muss Klicks auf untergeordnete `<tspan>`
      via `closest('.pvc-cl')` zum traegern `<text>` hochsteigen lassen.
    - **Klickbare Entitäten:** `wr_ac`, `house`, `grid`, `battery_soc`,
      `battery_power`, `bkw_ac` (Default-IDs in `DEFAULT_ENTITIES`), plus die
      PV-Strings `pv_dc1`/`pv_dc2`/`wr_dc3`/`wr_dc4` (nur wenn in Config gesetzt,
      siehe Regel 7) und die Netz-Detailwerte `grid_v_a`/`grid_v_b`/`grid_v_c`/
      `grid_hz` (als einzelne `<tspan>` in der Netz-Box-Detailzeile).
    - **Kein Default-Fallback** auf eine nicht existente Entität: nur klickbar,
      wenn `mi(key)` eine verfuegbare ID liefert. Neue klickbare Werte immer
      ueber `mi(key)` + `ent`-Parameter einhaengen, nie `data-ent` hart setzen.
    CSS-Klasse `.pvc-cl` (Cursor-Zeiger + Hover-Transparenz) ist im Style-Block
    vorhanden; ungenutzt bleibt sie, sobald kein `ent` durchgereicht wird.

## Arbeitsweise

- Datei vollständig lesen, Verständnis bestätigen, dann **kleine, gezielte
  Änderungen** mit exakter Übereinstimmung (kein Komplett-Rewrite ohne Grund).
- Nach jeder Änderung: `node --check pv-flow-card.js` muss durchlaufen.
- Bei Layout-Änderungen: vorher kurz beschreiben, welche Koordinaten sich wie
  verschieben, damit nichts übereinandergeraten wird.
- Keine neuen Sensoren erfinden: wenn eine neue Entität nötig ist, als
  `eid`-Key mit Default einbauen (siehe Regel 6) und in README nachtragen.

## Häufige Aufgaben

- **Neuen Pfeil/Fluss**: `flow(id, x1, y1, x2, y2, farbe, leistung)` — Pfeil
  verschwindet automatisch unter 15 W; Marker-`defs` für die Farbe ergänzen
  (`mk('id', farbe)`), Label via rotiertem `<text>` wie bei „Einspeisung“.
  Batterie-Pfeile docken oben am Batteriekasten, leicht versetzt (Laden links
  x≈293, Entladen rechts x≈317), damit sich alle Pfeile ohne Überlappung
  einblenden lassen (`show_all_arrows`).
- **Einspeisung zum Netz**: Pfeil + Label pro WR sind an den jeweiligen WR
  gebunden (`kOn = ok(eid('wr_ac')) && |kAc| >= 15`, `fOn` analog für
  `bkw_ac`). Liefert ein WR 0 W oder `unavailable`, wird sein Pfeil und sein
  „Einspeisung“-Label **nicht** gezeichnet — auch nicht bei `show_all_arrows`
  (ein Abschalt-WR speist nichts ein). Der Split des Gesamtwerts auf beide
  WRs rechnet mit Absolutwerten (`Math.abs`), da der AC-Wert negativ sein kann.
  Diese Logik ist bewusst NICHT per `fw()`-Dummy umschaltbar — gleiche Regel
  für jeden künftigen Pfeil, der von einer einzelnen Quelle abhängt.
- **Neue Karte**: `box(x, y, w, h, lbl(...)-Zeilen)` — Reihenfolge beachten:
  Karten **vor** Pfeilen einfügen, damit Pfeile oben liegen.
- **Neue Kennzahl in Fußzeile**: `svg += lbl(450, 498, '...')` im
  Fußzeilen-Block (unten im `set hass()`).
- **Sonne/Mond-Verhalten**: Block `if (sunAbove === false) {...} else {...}`
  im Himmel-Teil; Nacht-/Tag-Zweig respektieren.

## Release-Workflow

- **Release-Notes-Dateien liegen im Unterordner `release_notes/`** (nicht im
  Repo-Root). Naming: `release_notes/release_notes_v<version>.md`.
- Versions-Schema: `v<JJJJMMDD><Buchstabe>` (z. B. `v20261218d`). Bei jeder
  Card-Änderung `PVC_VERSION` (Zeile 2) bumpen; der Bump muss im Release-Commit
  liegen, bevor getaggt wird.
- `gh release create v<version> --notes-file release_notes/release_notes_v<version>.md --title "..."`
- Falls `gh` im Repo-Verzeichnis fehlschlägt (Git-Binär-Konflikt): Aufruf
  außerhalb des Clones mit `--repo SkyBird1980/pv-flow-card`.
- Vor dem Tag: `PVC_VERSION` bumpen, Tests laufen lassen, dann Commit + Tag +
  Push + `gh release create`.
