// Reine Rechenregeln ohne Bildschirm: Datum, Schwierigkeit, Wiederholungsfächer, Reihen-Aufgaben.
// Wird auch von tools/check-denksport.mjs geprüft.

// ---------- Datum ----------
export function tagKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), t = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${t}`;
}
export function ausKey(key) {
  const [y, m, t] = key.split('-').map(Number);
  return new Date(y, m - 1, t, 12);
}
export function tageZwischen(a, b) {
  return Math.round((ausKey(b) - ausKey(a)) / 86400000);
}
/** Montag bis Sonntag der Woche, in der `d` liegt, als Tag-Schlüssel. */
export function wocheKeys(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const wt = (m.getDay() + 6) % 7; // Montag = 0
  m.setDate(m.getDate() - wt);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(m); x.setDate(m.getDate() + i); return tagKey(x);
  });
}

// ---------- Schwierigkeit (still, ohne Anzeige) ----------
export const MAX_STUFE = { tempo: 14, muster: 12, paare: 5, knobeln: 9 };
export const PAUSE_TAGE = 4;
export const EINSTUFUNG = 10; // so viele Antworten je Übung gilt: jede richtige → sofort eine Stufe schwerer

/**
 * Einstufung (die ersten 10 Antworten einer Übung): richtig → +1, falsch → −1.
 * Danach: nach 2 richtigen in Folge eine Stufe schwerer, nach einer falschen eine leichter.
 * Das pendelt sich bei gut 70 % Treffern ein – fordernd, aber nicht frustrierend.
 */
export function stufeNachAntwort(zustand, richtig, max) {
  let { stufe, serie = 0, anzahl = 0 } = zustand;
  anzahl += 1;
  if (anzahl <= EINSTUFUNG) {
    stufe = richtig ? Math.min(max, stufe + 1) : Math.max(0, stufe - 1);
    serie = 0;
  } else if (richtig) {
    serie += 1;
    if (serie >= 2) { stufe = Math.min(max, stufe + 1); serie = 0; }
  } else {
    stufe = Math.max(0, stufe - 1); serie = 0;
  }
  return { stufe, serie, anzahl };
}

/** Nach längerer Pause startet jede Übung eine Stufe leichter. */
export function nachPause(stufen, letzterTag, heute) {
  if (!letzterTag || tageZwischen(letzterTag, heute) <= PAUSE_TAGE) return stufen;
  const neu = {};
  for (const [k, v] of Object.entries(stufen)) neu[k] = { ...v, stufe: Math.max(0, v.stufe - 1), serie: 0 };
  return neu;
}

// ---------- Blick-Tempo ----------
export const TEMPO_MS = [700, 560, 450, 360, 290, 230, 180, 140, 110, 85, 65, 50, 40, 33, 33];
export function tempoEinstellung(stufe) {
  const s = Math.min(stufe, TEMPO_MS.length - 1);
  return {
    ms: TEMPO_MS[s],
    stoerer: s < 3 ? 0 : s < 6 ? 3 : 7,      // Punkte an anderen Stellen
    aehnlich: s >= 11,                        // Störer sehen dem Stern ähnlich
    schwerePaare: s >= 8,                     // Mitte: ähnliche Bilder (Apfel/Birne …)
  };
}

// ---------- Wiederholungsfächer (Leitner) ----------
// Abstand in ÜBUNGSTAGEN (nicht Kalendertagen) je Fach 1..5
export const ABSTAND = [0, 1, 2, 4, 8, 16];
export const MAX_FACH = 5;
export const MAX_NEU = 3;
export const MAX_WIEDERHOLUNG = 8;

export function nachAbruf(karte, richtig, heuteIndex) {
  const fach = richtig ? Math.min(MAX_FACH, karte.fach + 1) : Math.max(1, karte.fach - 1);
  return { fach, faellig: heuteIndex + ABSTAND[fach] };
}
export function neuGelernt(heuteIndex) {
  return { fach: 1, faellig: heuteIndex + ABSTAND[1] };
}
/** Welche Karten heute dran sind (älteste zuerst) und welche neu dazukommen. */
export function heutigeKarten(alleIds, stand, heuteIndex) {
  const faellig = alleIds
    .filter(id => stand[id] && stand[id].faellig <= heuteIndex)
    .sort((a, b) => stand[a].faellig - stand[b].faellig || stand[a].fach - stand[b].fach)
    .slice(0, MAX_WIEDERHOLUNG);
  const platz = faellig.length >= MAX_WIEDERHOLUNG ? 0 : MAX_NEU;
  const neu = alleIds.filter(id => !stand[id]).slice(0, platz);
  return { faellig, neu };
}

// ---------- Zufall ----------
export function zufall(n, rnd = Math.random) { return Math.floor(rnd() * n); }
export function mischen(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = zufall(i + 1, rnd); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- Muster & Reihen ----------
const SYMBOLE = ['●', '▲', '■', '◆', '★', '✚'];

/**
 * Erzeugt eine Reihen-Aufgabe zur Stufe.
 * Rückgabe: { art: 'zahl'|'symbol', glieder: [...], loesung, auswahl: [...], erklaerung }
 */
export function reihenAufgabe(stufe, rnd = Math.random) {
  const x = rnd();
  if (stufe >= 6 && x < 0.15) return buchstabenReihe(stufe, rnd);
  return x < 0.4 ? symbolReihe(stufe, rnd) : zahlenReihe(stufe, rnd);
}

const PRIMZAHLEN = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function zahlenReihe(stufe, rnd) {
  const r = (a, b) => a + zufall(b - a + 1, rnd);
  let glieder, erklaerung;
  const s = Math.min(stufe, 12);
  if (s === 0) {
    const d = r(2, 3), a = r(1, 10);
    glieder = [0, 1, 2, 3, 4].map(i => a + i * d); erklaerung = `Immer ${d} mehr.`;
  } else if (s === 1) {
    const d = r(4, 9), a = r(1, 12);
    glieder = [0, 1, 2, 3, 4].map(i => a + i * d); erklaerung = `Immer ${d} mehr.`;
  } else if (s === 2) {
    const d = r(3, 8), a = r(50, 90);
    glieder = [0, 1, 2, 3, 4].map(i => a - i * d); erklaerung = `Immer ${d} weniger.`;
  } else if (s === 3) {
    const a = r(2, 5), f = r(2, 3);
    glieder = [0, 1, 2, 3, 4].map(i => a * f ** i); erklaerung = f === 2 ? 'Immer das Doppelte.' : 'Immer das Dreifache.';
  } else if (s === 4) {
    const d1 = r(3, 7), d2 = r(1, 4), a = r(1, 10);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] + (i % 2 ? d1 : -d2));
    erklaerung = `Abwechselnd ${d1} mehr und ${d2} weniger.`;
    if (glieder.some(x => x < 0)) return zahlenReihe(stufe, rnd);
  } else if (s === 5) {
    const a = r(1, 10), start = r(1, 3);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] + start + i - 1);
    erklaerung = `Der Abstand wächst um 1: erst ${start} mehr, dann ${start + 1}, dann ${start + 2} …`;
  } else if (s === 6) {
    const d1 = r(3, 6), d2 = r(2, 5), a = r(2, 9), b = r(40, 60);
    glieder = []; for (let i = 0; i < 7; i++) glieder.push(i % 2 ? b - Math.floor(i / 2) * d2 : a + (i / 2) * d1);
    erklaerung = `Zwei Reihen im Wechsel: eine steigt um ${d1}, die andere fällt um ${d2}.`;
  } else if (s === 7) {
    const a = r(1, 4), plus = r(2, 5);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(i % 2 ? glieder[i - 1] * 2 : glieder[i - 1] + plus);
    erklaerung = `Abwechselnd verdoppeln und ${plus} dazu.`;
  } else if (s === 8) {
    const k = r(2, 7);
    glieder = [0, 1, 2, 3, 4, 5].map(i => (k + i) ** 2); erklaerung = `Quadratzahlen: ${k}×${k}, ${k + 1}×${k + 1}, …`;
  } else if (s === 9) {
    const a = r(1, 4), b = r(a, a + 4);
    glieder = [a, b]; for (let i = 2; i < 7; i++) glieder.push(glieder[i - 1] + glieder[i - 2]);
    erklaerung = 'Jede Zahl ist die Summe der beiden davor.';
  } else if (s === 10) {
    const a = r(1, 9), d = r(1, 3);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] + d * 2 ** (i - 1));
    erklaerung = `Der Abstand verdoppelt sich: ${d}, ${d * 2}, ${d * 4} …`;
  } else if (s === 11) {
    const a = r(1, 4), f = r(2, 3), plus = rnd() < 0.5 ? 1 : -1;
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] * f + plus);
    erklaerung = `Immer mal ${f} und dann ${plus > 0 ? '1 dazu' : '1 weg'}.`;
    if (glieder.some(x => x <= 0)) return zahlenReihe(stufe, rnd);
  } else {
    if (rnd() < 0.5) {
      const i0 = r(0, 6);
      glieder = PRIMZAHLEN.slice(i0, i0 + 6); erklaerung = 'Primzahlen – nur durch 1 und sich selbst teilbar.';
    } else {
      const a = r(1, 9);
      glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] + i * i);
      erklaerung = 'Der Abstand sind Quadratzahlen: 1, 4, 9, 16 …';
    }
  }
  const loesung = glieder.pop();
  const letzter = glieder[glieder.length - 1];
  const vorschlaege = new Set([loesung]);
  const d = Math.abs(loesung - letzter) || 2;
  const nahe = [loesung + 1, loesung - 1, loesung + 2, loesung - 2, loesung + d, loesung - d, letzter + Math.round(d / 2), loesung + 10, loesung - 10]
    .filter(x => x >= 0 && x !== loesung);
  for (const x of mischen(nahe, rnd)) { if (vorschlaege.size >= anzahlAuswahl(stufe)) break; vorschlaege.add(x); }
  return { art: 'zahl', glieder, loesung, auswahl: mischen([...vorschlaege], rnd), erklaerung };
}

function buchstabenReihe(stufe, rnd) {
  const r = (a, b) => a + zufall(b - a + 1, rnd);
  let idx, erklaerung;
  if (stufe < 9) {
    const d = r(2, 4), a = r(0, 5);
    idx = [0, 1, 2, 3, 4].map(i => a + i * d); erklaerung = `Im Alphabet immer ${d} weiter.`;
  } else {
    const a = r(0, 3);
    idx = [a]; for (let i = 1; i < 6; i++) idx.push(idx[i - 1] + i);
    erklaerung = 'Im Alphabet erst 1 weiter, dann 2, dann 3 …';
  }
  if (idx[idx.length - 1] > 25) return buchstabenReihe(stufe, rnd);
  const glieder = idx.map(i => ABC[i]);
  const loesung = glieder.pop();
  const li = ABC.indexOf(loesung);
  const nahe = [li - 1, li + 1, li - 2, li + 2, li + 3].filter(i => i >= 0 && i < 26).map(i => ABC[i]);
  return { art: 'buchstabe', glieder, loesung, auswahl: mischen([loesung, ...mischen(nahe, rnd).slice(0, 3)], rnd), erklaerung };
}

function symbolReihe(stufe, rnd) {
  const sym = mischen(SYMBOLE, rnd);
  const muster = [
    'AB', 'ABC', 'AAB', 'ABB', 'AABB', 'ABCD', 'ABAC', 'AABBC', 'ABCBA', 'ABACBC', 'AABCBB', 'ABCDCB', 'ABBCCD',
  ][Math.min(stufe, 12)];
  const glieder = [];
  const laenge = Math.max(6, muster.length * 2 + 1);
  for (let i = 0; i < laenge; i++) glieder.push(sym[muster.charCodeAt(i % muster.length) - 65]);
  const loesung = glieder.pop();
  const benutzt = [...new Set(muster.split(''))].map(c => sym[c.charCodeAt(0) - 65]);
  const andere = SYMBOLE.filter(s => s !== loesung);
  const vorschlaege = [loesung, ...mischen(benutzt.filter(s => s !== loesung), rnd), ...mischen(andere.filter(s => !benutzt.includes(s)), rnd)];
  return {
    art: 'symbol', glieder, loesung,
    auswahl: mischen(vorschlaege.slice(0, anzahlAuswahl(stufe)), rnd),
    erklaerung: `Das Muster wiederholt sich: ${muster.split('').map(c => sym[c.charCodeAt(0) - 65]).join(' ')}`,
  };
}

function anzahlAuswahl(stufe) { return stufe < 2 ? 3 : 4; }

// ---------- Bilderpaare ----------
export const PAARE_JE_STUFE = [3, 4, 6, 8, 10, 12];
/** Gut gelöst, wenn höchstens so viele Fehlgriffe wie Paare. */
export function paareBewertung(paare, fehlgriffe) {
  if (fehlgriffe <= paare) return 'gut';
  if (fehlgriffe > paare * 3) return 'schwer';
  return 'mittel';
}

// ---------- Knobeln: erzeugte Aufgaben ----------
const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const tagPlus = (t, n) => TAGE[((t + n) % 7 + 7) % 7];

/** Wochentag-Rätsel. Stufe 0–9. */
export function wochentagAufgabe(stufe, rnd = Math.random) {
  const r = (a, b) => a + zufall(b - a + 1, rnd);
  const t = r(0, 6);
  let frage, ziel, erklaerung;
  if (stufe < 2) {
    const n = r(2, 4); ziel = t + n;
    frage = `Heute ist ${TAGE[t]}. Welcher Tag ist in ${n} Tagen?`;
    erklaerung = `${TAGE[t]} plus ${n} Tage ist ${tagPlus(t, n)}.`;
  } else if (stufe < 4) {
    const n = r(8, 20); ziel = t + n;
    frage = `Heute ist ${TAGE[t]}. Welcher Tag ist in ${n} Tagen?`;
    erklaerung = `${n} Tage sind ${Math.floor(n / 7)} Woche(n) und ${n % 7} Tag(e) – also ${tagPlus(t, n)}.`;
  } else if (stufe < 7) {
    const [vorn, v] = rnd() < 0.5 ? ['Vorgestern', -2] : ['Gestern', -1];
    const [nachn, w] = rnd() < 0.5 ? ['übermorgen', 2] : ['morgen', 1];
    ziel = t - v + w;
    frage = `${vorn} war ${TAGE[t]}. Welcher Tag ist ${nachn}?`;
    erklaerung = `Heute ist ${tagPlus(t, -v)}, ${nachn} also ${tagPlus(ziel, 0)}.`;
  } else {
    const n = r(3, 6), m = r(10, 30);
    ziel = t + n + m;
    frage = `Vor ${n} Tagen war ${TAGE[t]}. Welcher Wochentag ist in ${m} Tagen?`;
    erklaerung = `Heute ist ${tagPlus(t, n)}. ${m} Tage später ist ${tagPlus(ziel, 0)}.`;
  }
  const loesung = tagPlus(ziel, 0);
  const falsch = mischen([tagPlus(ziel, 1), tagPlus(ziel, -1), tagPlus(ziel, 2), tagPlus(ziel, -2)], rnd).slice(0, 3);
  return { typ: 'wochentag', frage, antwort: loesung, falsch, erklaerung };
}

const uhr = min => { const m = ((min % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} Uhr`; };
const dauer = min => {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} ${h === 1 ? 'Stunde' : 'Stunden'}` : '', m ? `${m} Minuten` : ''].filter(Boolean).join(' und ');
};

/** Uhrzeit-Rätsel. Stufe 0–9. */
export function uhrzeitAufgabe(stufe, rnd = Math.random) {
  const r = (a, b) => a + zufall(b - a + 1, rnd);
  let start, d, frage, loesungMin;
  if (stufe < 3) {
    start = r(7, 18) * 60 + r(0, 5) * 10; d = r(1, 4) * 15;
    loesungMin = start + d;
    frage = `Es ist ${uhr(start)}. Wie spät ist es in ${dauer(d)}?`;
  } else if (stufe < 6) {
    start = r(6, 20) * 60 + r(0, 11) * 5; d = r(1, 3) * 60 + r(1, 11) * 5;
    loesungMin = start + d;
    frage = `Der Zug fährt um ${uhr(start)} ab und ist ${dauer(d)} unterwegs. Wann kommt er an?`;
  } else {
    start = r(8, 22) * 60 + r(0, 59); d = r(1, 4) * 60 + r(1, 59);
    if (rnd() < 0.5) {
      loesungMin = start - d;
      frage = `Der Film endet um ${uhr(start)} und dauert ${dauer(d)}. Wann hat er angefangen?`;
    } else {
      loesungMin = start + d;
      frage = `Sie stellen um ${uhr(start)} etwas in den Ofen. Es braucht ${dauer(d)}. Wann ist es fertig?`;
    }
  }
  const antwort = uhr(loesungMin);
  const kandidaten = [10, -10, 60, -60, 5, -5, 70, -50].map(x => uhr(loesungMin + x)).filter(x => x !== antwort);
  return { typ: 'uhrzeit', frage, antwort, falsch: [...new Set(mischen(kandidaten, rnd))].slice(0, 3), erklaerung: `Ergebnis: ${antwort}.` };
}

/** Rechenkette: Start und Schritte; ab Stufe 3 werden die Schritte einzeln gezeigt. */
export function rechenkette(stufe, rnd = Math.random) {
  const r = (a, b) => a + zufall(b - a + 1, rnd);
  const anzahl = Math.min(7, 3 + Math.floor(stufe / 2));
  let wert = r(3, 12 + stufe * 3);
  const start = wert;
  const schritte = [];
  for (let i = 0; i < anzahl; i++) {
    const art = zufall(stufe < 4 ? 2 : 4, rnd);
    if (art === 0) { const x = r(2, 9 + stufe * 2); wert += x; schritte.push(`plus ${x}`); }
    else if (art === 1 && wert > 4) { const x = r(1, Math.min(wert - 1, 9 + stufe * 2)); wert -= x; schritte.push(`minus ${x}`); }
    else if (art === 2 && wert <= 40) { const x = r(2, 3); wert *= x; schritte.push(`mal ${x}`); }
    else if (art === 3 && wert % 2 === 0) { wert /= 2; schritte.push('halbieren'); }
    else { const x = r(2, 9); wert += x; schritte.push(`plus ${x}`); }
  }
  const kand = [wert + 1, wert - 1, wert + 2, wert - 2, wert + 10, wert - 10, wert + 5].filter(x => x >= 0 && x !== wert);
  return {
    typ: 'kette', start, schritte, einzeln: stufe >= 3, antwort: String(wert),
    falsch: mischen(kand, rnd).slice(0, 3).map(String),
    erklaerung: `${start} → ` + schritte.join(' → ') + ` = ${wert}`,
  };
}

// ---------- Fragen ohne Wiederholung (Stapel) ----------
/**
 * Nimmt `n` Einträge aus dem Stapel. Erst wenn alle einmal dran waren, wird neu gemischt.
 * `stapel` = Liste noch offener Schlüssel (wird verändert zurückgegeben).
 */
export function ausStapel(alle, stapel, n, rnd = Math.random) {
  let offen = (stapel || []).filter(k => alle.includes(k));
  const gezogen = offen.slice(0, n);
  offen = offen.slice(n);
  if (gezogen.length < n) {
    const nach = mischen(alle.filter(k => !gezogen.includes(k)), rnd);
    const fehlen = n - gezogen.length;
    gezogen.push(...nach.slice(0, fehlen));
    offen = nach.slice(fehlen);
  }
  return { gezogen, stapel: offen };
}
