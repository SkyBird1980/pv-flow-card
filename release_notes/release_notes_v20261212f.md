# pv-flow-card v20261212f

## Änderungen seit v20261212e

### Fix: Pfeile liefen nachts statisch (keine Animation)
Zwei Bugs im Animations-Loop (`_startAnim`), die genau das Nacht-Szenario
trafen — wenn nur die Batterie entlädt und das Haus versorgt, waren die
Pfeile zwar sichtbar, aber eingefroren:

1. **Loop-startete nicht ohne Sonne/Wolken:** Der Early-Return in
   `_startAnim()` prüfte nur Sonne und Wolken. Nachts existiert beides nicht
   (Sonne unter dem Horizont, Wolken werden nur tagsüber gezeichnet) — der
   Loop wurde verlassen, obwohl Pfeile im Bild waren. Jetzt startet der Loop
   auch, wenn nur `.pvc-f`-Elemente vorhanden sind.
2. **Frame-Crash auf `spin.isConnected`:** In der Nacht ist `spin` null;
   der unguardede Zugriff warf eine Exception, die den gesamten rAF-Loop
   tötete. Jetzt null-gesichert.
3. **Zusätzlich:** Pfeil-Elemente werden pro Frame neu abgefragt
   (`querySelectorAll` im Loop), damit auch nach Re-Renders erzeugte Pfeile
   zuverlässig animiert werden.

### PROMPT.md / README
- Regel 3 um die Lesson erweitert: Optionale Szenen-Elemente (Sonne/Wolken)
  dürfen den Animations-Loop nicht gaten und müssen null-gesichert zugreifen;
  pro Render neu erzeugte Elemente pro Frame neu abfragen.
- README „Weiterentwicklung mit KI": `_flowT` als weiteren rAF-Zähler ergänzt.

## Installation
`www/community/pv-flow-card/pv-flow-card.js` herunterladen (oder via
HACS/Resource-URL) und in der Dashboard-Ressource die Version bumpen:
`?v=20261212f`
