# v20261218c — Anzeigetexte neutralisiert (DE+EN)

## Änderung: Anzeigetexte der Karte ohne Markennamen

Die Standard-Anzeigetexte der Karte sind jetzt in beiden Sprachen neutral:

- WR-Titel: „Kostal WR" → **„Haupt WR"** (EN: **„Main WR"**) — neuer i18n-Key `wrTitle`,
  der Titel-Fallback ist damit sprachabhängig wie die anderen Titel
- Fußzeile WR: „Kostal heute " → **„Haupt-WR heute "** (EN: „Kostal today " → **„Main WR today "**)
- Die Editor-Defaults im Label-Bereich („WR Titel", „Fußzeile WR") wurden entsprechend nachgezogen

**Details:**
- Keine Funktionsänderung; im Kartencode kommt der String „Kostal" nirgends mehr vor.
- Bestehende `labels:`-Konfigurationen, die `wr_title` oder `footer_wr` explizit setzen,
  bleiben unverändert wirksam.