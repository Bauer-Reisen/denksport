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
export const MAX_STUFE = { tempo: 10, muster: 7, paare: 4 };
export const PAUSE_TAGE = 4;

/** Nach 3 richtigen in Folge eine Stufe schwerer, nach einer falschen eine leichter. */
export function stufeNachAntwort(zustand, richtig, max) {
  let { stufe, serie } = zustand;
  if (richtig) {
    serie += 1;
    if (serie >= 3) { stufe = Math.min(max, stufe + 1); serie = 0; }
  } else {
    stufe = Math.max(0, stufe - 1); serie = 0;
  }
  return { stufe, serie };
}

/** Nach längerer Pause startet jede Übung eine Stufe leichter. */
export function nachPause(stufen, letzterTag, heute) {
  if (!letzterTag || tageZwischen(letzterTag, heute) <= PAUSE_TAGE) return stufen;
  const neu = {};
  for (const [k, v] of Object.entries(stufen)) neu[k] = { stufe: Math.max(0, v.stufe - 1), serie: 0 };
  return neu;
}

// ---------- Blick-Tempo ----------
export const TEMPO_MS = [700, 560, 450, 360, 290, 230, 180, 140, 110, 85, 65];
export function tempoEinstellung(stufe) {
  return {
    ms: TEMPO_MS[Math.min(stufe, TEMPO_MS.length - 1)],
    stoerer: stufe < 4 ? 0 : stufe < 7 ? 3 : 7, // graue Punkte an anderen Stellen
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
  const symbol = rnd() < 0.4;
  return symbol ? symbolReihe(stufe, rnd) : zahlenReihe(stufe, rnd);
}

function zahlenReihe(stufe, rnd) {
  const r = (a, b) => a + zufall(b - a + 1, rnd);
  let glieder, erklaerung;
  const s = Math.min(stufe, 7);
  if (s === 0) {
    const d = r(1, 2), a = r(1, 10);
    glieder = [0, 1, 2, 3, 4].map(i => a + i * d); erklaerung = `Immer ${d} mehr.`;
  } else if (s === 1) {
    const d = r(3, 5), a = r(1, 12);
    glieder = [0, 1, 2, 3, 4].map(i => a + i * d); erklaerung = `Immer ${d} mehr.`;
  } else if (s === 2) {
    const d = r(2, 6), a = r(30, 60);
    glieder = [0, 1, 2, 3, 4].map(i => a - i * d); erklaerung = `Immer ${d} weniger.`;
  } else if (s === 3) {
    const a = r(1, 4);
    glieder = [0, 1, 2, 3, 4].map(i => a * 2 ** i); erklaerung = 'Immer das Doppelte.';
  } else if (s === 4) {
    const d1 = r(2, 5), d2 = r(1, 3), a = r(1, 10);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] + (i % 2 ? d1 : d2));
    erklaerung = `Abwechselnd ${d1} mehr und ${d2} mehr.`;
  } else if (s === 5) {
    const a = r(1, 10);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(glieder[i - 1] + i);
    erklaerung = 'Der Abstand wächst: erst 1 mehr, dann 2, dann 3 …';
  } else if (s === 6) {
    const d1 = r(2, 4), d2 = r(1, 3), a = r(2, 9), b = r(20, 30);
    glieder = []; for (let i = 0; i < 6; i++) glieder.push(i % 2 ? b - Math.floor(i / 2) * d2 : a + (i / 2) * d1);
    erklaerung = `Zwei Reihen im Wechsel: eine steigt um ${d1}, die andere fällt um ${d2}.`;
  } else {
    const a = r(1, 3);
    glieder = [a]; for (let i = 1; i < 6; i++) glieder.push(i % 2 ? glieder[i - 1] * 2 : glieder[i - 1] + 3);
    erklaerung = 'Abwechselnd verdoppeln und 3 dazu.';
  }
  const loesung = glieder.pop();
  const vorschlaege = new Set([loesung]);
  const nahe = [loesung + 1, loesung - 1, loesung + 2, loesung - 2, loesung + 3, loesung + 10, loesung - 10]
    .filter(x => x >= 0 && x !== loesung);
  for (const x of mischen(nahe, rnd)) { if (vorschlaege.size >= anzahlAuswahl(stufe)) break; vorschlaege.add(x); }
  return { art: 'zahl', glieder, loesung, auswahl: mischen([...vorschlaege], rnd), erklaerung };
}

function symbolReihe(stufe, rnd) {
  const sym = mischen(SYMBOLE, rnd);
  const muster = [
    'AB', 'ABC', 'AAB', 'ABB', 'AABB', 'ABCD', 'ABAC', 'AABBC',
  ][Math.min(stufe, 7)];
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
export const PAARE_JE_STUFE = [2, 3, 4, 6, 8];
/** Gut gelöst, wenn höchstens so viele Fehlgriffe wie Paare. */
export function paareBewertung(paare, fehlgriffe) {
  if (fehlgriffe <= paare) return 'gut';
  if (fehlgriffe > paare * 3) return 'schwer';
  return 'mittel';
}
