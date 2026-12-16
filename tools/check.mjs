// Prüft die Regeln und Inhalte von Denksport: node tools/check.mjs
import {
  stufeNachAntwort, nachPause, wochentagAufgabe, uhrzeitAufgabe, rechenkette, ausStapel, reihenAufgabe, heutigeKarten, nachAbruf, neuGelernt,
  ABSTAND, MAX_NEU, MAX_WIEDERHOLUNG, MAX_STUFE, paareBewertung, wocheKeys, tageZwischen,
} from '../js/logik.js';
import { KARTEN } from '../js/daten/deutschland.js';
import { KATEGORIEN } from '../js/daten/raetsel.js';
import { BEWEGUNGEN } from '../js/daten/bewegung.js';
import { KNOBEL } from '../js/daten/knobel.js';

let fehler = 0;
const pruefe = (ok, text) => { if (!ok) { fehler++; console.log('✗ ' + text); } };

// Schwierigkeit: Einstufung (erste 10 Antworten) sofort ±1, danach 2 richtige → hoch, 1 falsch → runter
let z = { stufe: 0, serie: 0, anzahl: 0 };
z = stufeNachAntwort(z, true, 5);
pruefe(z.stufe === 1, 'Einstufung: jede richtige sofort eine Stufe höher');
z = stufeNachAntwort(z, false, 5);
pruefe(z.stufe === 0, 'Einstufung: falsche eine Stufe leichter');
z = { stufe: 2, serie: 0, anzahl: 20 };
z = stufeNachAntwort(z, true, 5);
pruefe(z.stufe === 2, 'nach 1 richtigen noch gleiche Stufe');
z = stufeNachAntwort(z, true, 5);
pruefe(z.stufe === 3 && z.serie === 0, 'nach 2 richtigen eine Stufe höher');
z = stufeNachAntwort(z, false, 5);
pruefe(z.stufe === 2, 'nach falscher eine Stufe leichter');
z = stufeNachAntwort({ stufe: 0, serie: 0, anzahl: 20 }, false, 5);
pruefe(z.stufe === 0, 'nie unter 0');
z = stufeNachAntwort({ stufe: 5, serie: 1, anzahl: 20 }, true, 5);
pruefe(z.stufe === 5, 'nie über Maximum');
z = stufeNachAntwort({ stufe: 3, serie: 0 }, true, 9);
pruefe(z.stufe === 4 && z.anzahl === 1, 'alter Stand ohne Zähler startet Einstufung');

// Pause
const s = { tempo: { stufe: 3, serie: 2 }, muster: { stufe: 0, serie: 1 } };
pruefe(nachPause(s, '2026-12-01', '2026-12-05').tempo.stufe === 3, '4 Tage Pause: keine Änderung');
const np = nachPause(s, '2026-12-01', '2026-12-06');
pruefe(np.tempo.stufe === 2 && np.muster.stufe === 0 && np.tempo.anzahl === s.tempo.anzahl, '5 Tage Pause: eine Stufe leichter, nie unter 0');
pruefe(nachPause(s, null, '2026-12-06') === s, 'ohne letzten Tag keine Änderung');

// Datum
pruefe(tageZwischen('2026-03-28', '2026-03-30') === 2, 'Tage über Zeitumstellung');
const w = wocheKeys(new Date(2026, 11, 9)); // Mittwoch
pruefe(w[0] === '2026-12-07' && w[6] === '2026-12-13', 'Woche Montag bis Sonntag');

// Reihen: Lösung genau einmal in der Auswahl, keine Doppelten, Glieder vorhanden
for (let st = 0; st <= MAX_STUFE.muster; st++) {
  for (let n = 0; n < 400; n++) {
    const a = reihenAufgabe(st);
    pruefe(a.auswahl.filter(x => x === a.loesung).length === 1, `Stufe ${st}: Lösung genau einmal (${a.glieder} → ${a.loesung} / ${a.auswahl})`);
    pruefe(new Set(a.auswahl).size === a.auswahl.length, `Stufe ${st}: keine doppelten Antworten`);
    pruefe(a.auswahl.length >= 3, `Stufe ${st}: mindestens 3 Antworten`);
    pruefe(a.glieder.length >= 4, `Stufe ${st}: genug Glieder`);
    if (a.art === 'zahl') pruefe(a.auswahl.every(x => Number.isInteger(x) && x >= 0) && a.glieder.every(x => Number.isInteger(x) && x >= 0), `Stufe ${st}: ganze, nicht negative Zahlen (${a.glieder})`);
    if (fehler > 20) break;
  }
}

// Knobeln: erzeugte Aufgaben eindeutig
const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
for (let st = 0; st <= MAX_STUFE.knobeln; st++) {
  for (let n = 0; n < 300; n++) {
    for (const a of [wochentagAufgabe(st), uhrzeitAufgabe(st), rechenkette(st)]) {
      pruefe(a.falsch.length === 3 && !a.falsch.includes(a.antwort) && new Set(a.falsch).size === 3, `${a.typ} Stufe ${st}: 3 verschiedene falsche (${a.frage || a.erklaerung})`);
    }
    // Wochentag nachrechnen
    const w = wochentagAufgabe(st);
    pruefe(TAGE.includes(w.antwort), 'Wochentag gültig');
    // Rechenkette nachrechnen
    const k = rechenkette(st);
    let v = k.start;
    for (const sch of k.schritte) {
      const [op, x] = sch.split(' ');
      v = op === 'plus' ? v + Number(x) : op === 'minus' ? v - Number(x) : op === 'mal' ? v * Number(x) : v / 2;
      pruefe(Number.isInteger(v) && v >= 0, `Rechenkette bleibt ganzzahlig, nicht negativ (${k.erklaerung})`);
    }
    pruefe(String(v) === k.antwort, `Rechenkette richtig (${k.erklaerung})`);
    if (fehler > 20) break;
  }
}
// Uhrzeit nachrechnen (Stichprobe)
{
  const a = uhrzeitAufgabe(0, () => 0.5);
  pruefe(/Uhr/.test(a.antwort), 'Uhrzeit im Format');
}
// Stapel: keine Wiederholung, bevor alle dran waren
{
  const alle = Array.from({ length: 30 }, (_, i) => 'f' + i);
  let st = undefined; const gesehen = [];
  for (let i = 0; i < 5; i++) { const r = ausStapel(alle, st, 6); st = r.stapel; gesehen.push(...r.gezogen); }
  pruefe(new Set(gesehen).size === 30, 'Stapel: 5 Runden à 6 aus 30 ohne Wiederholung');
}
// Kuratierte Knobelaufgaben
for (const a of KNOBEL) {
  pruefe(a.falsch.length === 3 && !a.falsch.includes(a.antwort) && new Set(a.falsch).size === 3, `Knobel: ${a.frage}`);
  pruefe(a.stufe >= 1 && a.stufe <= 5 && a.erklaerung, `Knobel Stufe/Erklärung: ${a.frage}`);
}
pruefe(new Set(KNOBEL.map(a => a.frage)).size === KNOBEL.length, 'Knobel: keine doppelten Fragen');

// Wiederholungsfächer
pruefe(neuGelernt(5).fach === 1 && neuGelernt(5).faellig === 6, 'neue Karte: morgen (nächster Übungstag) wieder');
let k = { fach: 1, faellig: 6 };
k = nachAbruf(k, true, 6); pruefe(k.fach === 2 && k.faellig === 6 + ABSTAND[2], 'richtig: ein Fach weiter');
k = nachAbruf(k, false, 8); pruefe(k.fach === 1, 'falsch: nur ein Fach zurück');
k = nachAbruf({ fach: 1, faellig: 1 }, false, 3); pruefe(k.fach === 1, 'nie unter Fach 1');
k = nachAbruf({ fach: 5, faellig: 1 }, true, 3); pruefe(k.fach === 5, 'nie über Fach 5');
const ids = KARTEN.map(x => x.id);
let h = heutigeKarten(ids, {}, 1);
pruefe(h.neu.length === MAX_NEU && h.faellig.length === 0, 'erster Tag: nur neue Karten');
const voll = Object.fromEntries(ids.slice(0, 12).map(i => [i, { fach: 1, faellig: 2 }]));
h = heutigeKarten(ids, voll, 2);
pruefe(h.faellig.length === MAX_WIEDERHOLUNG && h.neu.length === 0, 'viele fällig: höchstens 8, keine neuen');
h = heutigeKarten(ids, voll, 1);
pruefe(h.faellig.length === 0 && h.neu.length === MAX_NEU, 'nichts fällig: neue Karten');

// Inhalte
pruefe(new Set(ids).size === ids.length, 'Karten-IDs eindeutig');
for (const c of KARTEN) {
  pruefe(c.falsch.length === 2, `${c.id}: zwei falsche Antworten`);
  pruefe(!c.falsch.includes(c.antwort), `${c.id}: Antwort nicht unter den falschen`);
  pruefe(new Set(c.falsch).size === 2, `${c.id}: falsche Antworten verschieden`);
  pruefe(c.lernen && c.frage, `${c.id}: Text vorhanden`);
}
for (const kat of KATEGORIEN) {
  pruefe(kat.fragen.length >= 35, `${kat.name}: mindestens 35 Fragen (${kat.fragen.length})`);
  for (const f of kat.fragen) {
    pruefe(f.falsch.length === 2 && !f.falsch.includes(f.antwort) && f.falsch[0] !== f.falsch[1], `${kat.name}: ${f.frage}`);
  }
  pruefe(new Set(kat.fragen.map(f => f.frage)).size === kat.fragen.length, `${kat.name}: keine doppelten Fragen`);
}
pruefe(BEWEGUNGEN.length >= 6, 'genug Bewegungen');

// Bilderpaare
pruefe(paareBewertung(4, 4) === 'gut' && paareBewertung(4, 13) === 'schwer' && paareBewertung(4, 8) === 'mittel', 'Bilderpaare-Bewertung');

// Verbotene Wörter in den Texten der App (Wortwahl ohne Prüfungsgefühl)
import { readFileSync, readdirSync } from 'node:fs';
const VERBOTEN = /\b(Test|Prüfung|Leistung|Demenz|Gehirnalter|Fehlerquote|Note[n]?)\b/;
const dateien = ['js/app.js', 'js/uebungen.js', 'js/logik.js', 'index.html',
  ...readdirSync('js/daten').map(d => 'js/daten/' + d)];
for (const d of dateien) {
  readFileSync(d, 'utf8').split('\n').forEach((zeile, i) => {
    if (zeile.trim().startsWith('//')) return;
    const m = zeile.match(VERBOTEN);
    if (m && !/keine Noten/.test(zeile)) pruefe(false, `${d}:${i + 1} verbotenes Wort „${m[1]}“`);
  });
}

console.log(fehler ? `\n${fehler} Fehler` : `Alles in Ordnung (${KARTEN.length} Deutschland-Karten, ${KATEGORIEN.reduce((s, k) => s + k.fragen.length, 0)} Rätselfragen in ${KATEGORIEN.length} Themen, ${KNOBEL.length} Knobelaufgaben).`);
process.exit(fehler ? 1 : 0);
