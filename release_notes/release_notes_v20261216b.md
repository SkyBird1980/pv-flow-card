# v20261216b — Netz-Detailwerte klickbar (Spannung L1/L2/L3, Frequenz)

## Fix/Nachtrag zu v20261216a

Die Detailzeile in der Netz-Box (L1/L2/L3-Spannung + Frequenz) war als eine
Textzelle gerendert und damit nicht klickbar. Jetzt wird jede Einzelzahl als
eigenes `<tspan>` mit eigener Entitäts-Referenz gerendert:

- **L1-Spannung** → `sensor.ksem_ac_meter_phase_voltage_an`
- **L2-Spannung** → `sensor.ksem_ac_meter_phase_voltage_bn`
- **L3-Spannung** → `sensor.ksem_ac_meter_phase_voltage_cn`
- **Frequenz** → `sensor.ksem_ac_meter_hz`

Der Klick-Handler erkennt jetzt auch Klicks auf untergeordnete `<tspan>`-Elemente
(per `closest('.pvc-cl')`) und feuert das `hass-more-info`-Event für die
jeweilige Entität. Nicht konfigurierte/`unavailable`/`unknown`-Werte bleiben
nicht klickbar (kein Event, kein Cursor-Zeiger).

**Test:** jsdom-Smoke-Test `test_more_info.js` um 6 neue Assertions ergänzt
(tspan-Existenz, Klick auf L2-Spannung/Frequenz feuert korrektes Event,
unavailable L2 nicht klickbar). Alle Tests weiterhin grün.
