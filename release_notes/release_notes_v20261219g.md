# v20261219g — Sonnen-Position überarbeitet + neuer Sonnenlauf-Bogen

## Warum

Die Sonne wurde als „falsch positioniert“ gemeldet. Ursache war nicht ein
Regressionsfehler, sondern die Sonnen-Abbildung selbst: Sie komprimierte die
Wintersonne stark (Azimut 135–225° → nur x 180–440 von 900; Höhenbewegung
ganztägig ~4 px — die Sonne wirkte fast standhaft) und hatte einen
Sommer-Bug (Azimut > 300° wurde per „Folding“ auf den linken Rand geklemmt —
der Sonnenuntergang erschien links). Ausserdem fehlte der Sonnenlauf-Bogen
(gestrichelte Tagesbahn), wie ihn der Kodi-Bildschirmschoner hat.

## Änderungen

- **Neue zentrale Sonnen-Abbildung `pvcSunXY`:** x über die gesamte
  Himmelbreite (Azimut Ost 90° → x=40, West 270° → x=860; Strahlen r=36
  bleiben im Bild), **kein >300°-Folding mehr** (Sommer-Bug weg), y mit
  sqrt-Skala (Elevation 0–90° → y 52–24), damit die tiefe Wintersonne
  sichtbar auf- und absteigt.
- **Neuer Sonnenlauf-Bogen (Option `show_sun_path`, Standard an):** die
  heutige Sonnenbahn als gestrichelte Linie (Tag dunkelgrau, Nacht hellgrau),
  berechnet aus `zone.home` (Breite/Länge) + heutigem Datum. Physik
  (`pvcElevAzim`/`pvcSunPath`, Deklination + Stundenwinkel, 5-Minuten-
  Schritte, nur Elevation > 0) nach dem Screensaver-`chart.py`. Sonne und
  Bogen nutzen dieselbe Abbildung — die Sonne liegt exakt auf der Bahn.
- **Bessere Sonnen-Fallbacks:** fehlt `sun.sun` (Elevation/Azimut), rechnet
  die Card die Position aus der Sonnen-Physik (`zone.home` + Uhrzeit);
  erst ohne `zone.home` greift die alte Uhrzeit-Näherung (07:30–16:30).
- **Editor:** neue Checkbox „Sonnenlauf-Bogen anzeigen“.

## Test

- `node --check` OK; Editor-Smoke 29/29.
- Physik-Sanity (Lat 50): 21.12. Mittag 16.6°, 21.6. Mittag 63.4°,
  19.12. 15:20 → Elevation 4.28° / Azimut 224.8° — wie erwartet.
- Harness: Winter-Sonne (Azimut 224.8°) bei x=654/y=46 — rechts-tief, exakt
  auf dem Bogen (95 Punkte, Azimut 128.3° → 231.7°). Sommer-Untergang
  (Azimut 305°) bei x=860 rechts (vorher: linker Rand). `show_sun_path:
  false` → kein Bogen. Sonne/Bogen überlagern keine Karten.
