// Bausteine für die Oberfläche: Elemente, Knöpfe mit Zitterschutz, Vorlesen, Hilfe-Fenster.

/** Element bauen: el('button', { class: 'knopf', onclick: fn }, 'Text', kind, …) */
export function el(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'onclick') e.addEventListener('click', geschuetzt(v));
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder.flat()) {
    if (k === null || k === undefined || k === false) continue;
    e.append(k instanceof Node ? k : document.createTextNode(festeLeerzeichen(String(k))));
  }
  return e;
}

/** Zahl und Einheit nie trennen („1,10 €“ bleibt in einer Zeile). */
export function festeLeerzeichen(t) {
  return t.replace(/(\d) (?=(€|ct|Cent|Euro|%|km|m|cm|kg|g|l|Uhr|Min\.|Minuten|Stunden|Jahre?|Tage?)(?![\p{L}\d]))/gu, '$1\u00A0');
}

// ---------- Zitterschutz ----------
// „click“ löst erst beim Loslassen aus (WCAG 2.5.2). Zusätzlich: nach einem Tipp
// werden weitere Tipps für kurze Zeit ignoriert (Doppeltipp durch Zittern).
export const SPERRE_MS = 500;
let letzterTipp = 0;
export function geschuetzt(fn) {
  return ev => {
    const jetzt = performance.now();
    if (jetzt - letzterTipp < SPERRE_MS) { ev.preventDefault(); ev.stopPropagation(); return; }
    letzterTipp = jetzt;
    fn(ev);
  };
}
/** Sperre aufheben (z. B. wenn ein neuer Bildschirm erscheint und sofort getippt werden darf). */
export function sperreZuruecksetzen() { letzterTipp = 0; }

export const warte = ms => new Promise(r => setTimeout(r, ms));

// ---------- Vorlesen ----------
let stimme = null;
let stimmeGesucht = false;
function stimmeSuchen() {
  if (!('speechSynthesis' in window)) return Promise.resolve(null);
  const finden = () => {
    const alle = speechSynthesis.getVoices();
    const de = alle.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith('de'));
    return de.find(v => v.localService) || de[0] || null;
  };
  const sofort = finden();
  if (sofort || stimmeGesucht) return Promise.resolve(sofort);
  return new Promise(resolve => {
    const fertig = () => { stimmeGesucht = true; resolve(finden()); };
    speechSynthesis.addEventListener('voiceschanged', fertig, { once: true });
    setTimeout(fertig, 1500); // manche Geräte melden sich nie
  });
}
export function vorlesenMoeglich() { return 'speechSynthesis' in window; }
export async function vorlesen(text) {
  if (!vorlesenMoeglich()) return;
  speechSynthesis.cancel();
  if (!stimme) stimme = await stimmeSuchen();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE';
  if (stimme) u.voice = stimme;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
export function vorlesenStopp() { if (vorlesenMoeglich()) speechSynthesis.cancel(); }

/** Lautsprecher-Knopf; `text` darf eine Funktion sein (wird beim Tippen gelesen). */
export function vorleseKnopf(text) {
  return el('button', {
    class: 'knopf vorlesen', type: 'button',
    onclick: () => vorlesen(typeof text === 'function' ? text() : text),
  }, el('span', { 'aria-hidden': 'true' }, '🔊 '), 'Vorlesen');
}

// ---------- Hilfe-Fenster ----------
export function fenster(titel, inhalt, knoepfe = null) {
  const alt = document.activeElement;
  const dlg = el('div', { class: 'fenster-hg', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fenster-titel' },
    el('div', { class: 'fenster' },
      el('h2', { id: 'fenster-titel', tabindex: '-1' }, titel),
      ...(Array.isArray(inhalt) ? inhalt : [inhalt]),
      el('div', { class: 'fenster-knoepfe' },
        ...(knoepfe || [el('button', { class: 'knopf', onclick: () => schliessen() }, 'Schließen')])),
    ));
  function schliessen() { vorlesenStopp(); dlg.remove(); if (alt && alt.focus) alt.focus(); }
  document.body.append(dlg);
  dlg.querySelector('h2').focus();
  return schliessen;
}

/** Bildschirmleser-Ansage */
export function ansagen(text) {
  const live = document.getElementById('ansage');
  if (live) { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 50); }
}
