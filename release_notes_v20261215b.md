# v20261215b — Entitäten-Auswahl passender gefiltert

Die Entitäten-Auswahlliste im Konfigurations-Dialog (neu mit v20261215a)
zeigt jetzt **pro Feld nur die Entitäten, die inhaltlich passen** —
statt aller Entitäten der Anlage:

- **Leistungsfelder** (WR AC, Batterie, BKW, Netz, Haus, PV-Strings): nur
  Sensoren mit Einheit **W** oder **kW**
- **Tageserträge** (WR/BKW/Einspeisung): nur **kWh** oder **Wh**
- **Batterie-Kapazität**: nur **kWh**
- **SoC / Autarkie**: nur **%**
- **Netz-Frequenz**: nur **Hz**; **Spannungen**: nur **V**
- **Sonnenfeld**: nur **`sun.*`**-Entitäten

Die Filterung läuft über `unit_of_measurement` bzw. Domain der Entität und
ist pro Feld in den Editor-Definitionen hinterlegt; unbekanntes/fehlendes
Format wird bewusst nicht vorgeschlagen.
