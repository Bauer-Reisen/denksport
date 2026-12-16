// Alle Daten bleiben im Gerät (localStorage). Kein Server, kein Login.
import { tagKey } from './logik.js';

const LISTE = 'denksport-profile';
const PROFIL = id => 'denksport-p-' + id;

function lesen(key, ersatz) {
  try { const t = localStorage.getItem(key); return t ? JSON.parse(t) : ersatz; } catch { return ersatz; }
}
function schreiben(key, wert) {
  try { localStorage.setItem(key, JSON.stringify(wert)); return true; } catch { return false; }
}

export function profilListe() {
  return lesen(LISTE, { profile: [], zuletzt: null });
}

function neuesProfil(name) {
  return {
    name,
    erstellt: tagKey(),
    tage: {},            // 'JJJJ-MM-TT': { minuten, uebungen: [...], unterwegs: bool }
    uebungstage: 0,      // Anzahl Tage mit Übung (fällt nie)
    letzterUebungstag: null,
    einheiten: 0,        // abgeschlossene oder begonnene Einheiten
    stufen: { tempo: { stufe: 0, serie: 0, anzahl: 0 }, knobeln: { stufe: 0, serie: 0, anzahl: 0 }, muster: { stufe: 0, serie: 0, anzahl: 0 }, paare: { stufe: 0, serie: 0, anzahl: 0 } },
    karten: {},          // Deutschland entdecken: id → { fach, faellig }
    stapel: {},          // je Rätsel-Kategorie / Knobel-Stufe: noch offene Fragen (ohne Wiederholung)
    einstellungen: { schrift: 0, vorlesen: true, dunkel: false },
    gruss: { text: '', von: '' },
  };
}

export function profilAnlegen(name) {
  const liste = profilListe();
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  liste.profile.push({ id, name });
  liste.zuletzt = id;
  schreiben(LISTE, liste);
  schreiben(PROFIL(id), neuesProfil(name));
  return id;
}

export function profilLaden(id) {
  const p = lesen(PROFIL(id), null);
  if (!p) return null;
  // fehlende Felder ergänzen (ältere Stände)
  const leer = neuesProfil(p.name);
  for (const k of Object.keys(leer)) if (p[k] === undefined) p[k] = leer[k];
  for (const k of Object.keys(leer.stufen)) if (!p.stufen[k]) p.stufen[k] = leer.stufen[k];
  for (const k of Object.keys(leer.stufen)) if (p.stufen[k].anzahl === undefined) p.stufen[k].anzahl = 0;
  for (const k of Object.keys(leer.einstellungen)) if (p.einstellungen[k] === undefined) p.einstellungen[k] = leer.einstellungen[k];
  return p;
}

export function profilSpeichern(id, p) {
  const ok = schreiben(PROFIL(id), p);
  const liste = profilListe();
  const e = liste.profile.find(x => x.id === id);
  if (e && e.name !== p.name) { e.name = p.name; schreiben(LISTE, liste); }
  return ok;
}

export function profilWaehlen(id) {
  const liste = profilListe(); liste.zuletzt = id; schreiben(LISTE, liste);
}

export function profilLoeschen(id) {
  const liste = profilListe();
  liste.profile = liste.profile.filter(x => x.id !== id);
  if (liste.zuletzt === id) liste.zuletzt = liste.profile[0]?.id || null;
  schreiben(LISTE, liste);
  try { localStorage.removeItem(PROFIL(id)); } catch { /* egal */ }
}

/** Heutigen Tag-Eintrag holen (anlegen, falls nötig). */
export function heute(p) {
  const k = tagKey();
  if (!p.tage[k]) p.tage[k] = { minuten: 0, uebungen: [], unterwegs: false };
  return p.tage[k];
}

/** Eine fertige Übung eintragen. Zählt den Tag beim ersten Mal als Übungstag. */
export function uebungEintragen(p, art, minuten) {
  const k = tagKey();
  const t = heute(p);
  if (t.uebungen.length === 0) { p.uebungstage += 1; p.letzterUebungstag = k; }
  t.uebungen.push(art);
  t.minuten = Math.round((t.minuten + minuten) * 10) / 10;
}

export function heuteGeuebt(p) {
  const t = p.tage[tagKey()];
  return !!(t && t.uebungen.length);
}

/** Index des heutigen Übungstags (für die Wiederholungsfächer). */
export function heuteIndex(p) {
  return heuteGeuebt(p) ? p.uebungstage : p.uebungstage + 1;
}

/** Dauerhafter Speicher anfragen, damit der Browser die Daten nicht aufräumt. */
export async function dauerhaftAnfragen() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch { /* egal */ }
}
