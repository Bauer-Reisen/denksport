# Denksport

Denkübungen für Senioren: Blick-Tempo, Knobeln, Muster und Reihen, Bilderpaare, „Deutschland entdecken“
(Wiederholung in wachsenden Abständen), Rätselecke, Bewegungsfolge, Spaziergang-Vorschlag.
Läuft im Browser auf Handy und Tablet, auf dem Startbildschirm installierbar, ohne Login.
Mehrere Personen pro Gerät; alle Daten bleiben nur im Gerät.

Konzept und Quellen: [KONZEPT.md](KONZEPT.md)

- Prüfen: `node tools/check.mjs` (Regeln, Inhalte, verbotene Wörter)
- Inhalte ändern: `js/daten/` (Deutschland-Karten, Rätselfragen, Knobelaufgaben, Bewegungen)
- Nach Änderungen die Version in `sw.js` erhöhen, damit installierte Apps das Update holen.
