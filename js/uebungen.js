// Die Übungen einer Einheit. Jede Übung zeichnet in `ctx.bereich` und ruft am Ende `ctx.ende()`.
// ctx = { p, bereich, speichern(), ende(), vorlesenAn }
// Bildschirm-Regel: eine Aufgabe passt ohne Scrollen auf ein Handy. Richtige Antwort → kurz grün,
// dann automatisch weiter. Falsche Antwort → Lösung unten in einer festen Leiste mit „Weiter“.
import { el, warte, vorlesen, vorlesenStopp, ansagen } from './ui.js';
import {
  stufeNachAntwort, MAX_STUFE, tempoEinstellung, reihenAufgabe, mischen, zufall,
  PAARE_JE_STUFE, paareBewertung, heutigeKarten, nachAbruf, neuGelernt,
  wochentagAufgabe, uhrzeitAufgabe, rechenkette, ausStapel,
} from './logik.js';
import { KARTEN } from './daten/deutschland.js';
import { BEWEGUNGEN } from './daten/bewegung.js';
import { KNOBEL } from './daten/knobel.js';
import { heuteIndex } from './speicher.js';

export const UEBUNGEN = {
  tempo: {
    name: 'Blick-Tempo', zeichen: '👁️',
    erklaerung: 'In der Mitte erscheint kurz ein Bild, gleichzeitig blitzt am Rand ein Stern auf. Danach: Was war in der Mitte? Wo war der Stern? Zum Antworten haben Sie alle Zeit der Welt.',
  },
  knobeln: {
    name: 'Knobeln', zeichen: '🧠',
    erklaerung: 'Rätsel zum Nachdenken: Wochentage, Uhrzeiten, Rechenketten, Wortspiele und Logik. Die Aufgaben werden schwerer, je besser es läuft.',
  },
  muster: {
    name: 'Muster und Reihen', zeichen: '🔢',
    erklaerung: 'Sie sehen eine Reihe von Zahlen, Buchstaben oder Zeichen. Wie geht es weiter?',
  },
  paare: {
    name: 'Bilderpaare', zeichen: '🃏',
    erklaerung: 'Alle Karten liegen verdeckt. Decken Sie zwei auf. Gleiche Bilder bleiben offen. Wenn nicht, tippen Sie einfach die nächste Karte an.',
  },
  deutschland: {
    name: 'Deutschland entdecken', zeichen: '🗺️',
    erklaerung: 'Wissen über Deutschland und Europa auffrischen. Neues zeigen wir zuerst, ein paar Übungstage später fragen wir es wieder ab.',
  },
};

// ---------- gemeinsame Bausteine ----------
const RICHTIG_PAUSE = 900;

function kopf(ctx, titel, frage, vorleseText) {
  return [
    el('p', { class: 'uebung-name' }, titel),
    el('div', { class: 'frage-zeile' },
      el('h1', { class: String(frage).length > 90 ? 'frage lang' : 'frage', tabindex: '-1' }, frage),
      ctx.vorlesenAn ? el('button', {
        class: 'vorlesen-mini', type: 'button', 'aria-label': 'Vorlesen',
        onclick: () => vorlesen(typeof vorleseText === 'function' ? vorleseText() : (vorleseText || frage)),
      }, '🔊') : null),
  ];
}

/** Antwortkacheln. `wahl(wert, knopf)` wird nach kurzer Markierung gerufen. */
export function kacheln(optionen, wahl, { spalten = 2, gross = false } = {}) {
  const raster = el('div', { class: 'kacheln' + (gross ? ' gross' : ''), style: `--spalten:${spalten}` });
  for (const o of optionen) {
    const b = el('button', {
      class: 'kachel', type: 'button', 'data-wert': String(o.wert),
      onclick: async () => {
        if (raster.dataset.fertig) return;
        raster.dataset.fertig = '1';
        b.classList.add('gewaehlt');
        raster.querySelectorAll('.kachel').forEach(x => x.setAttribute('aria-disabled', 'true'));
        await warte(250);
        wahl(o.wert, b);
      },
    }, o.inhalt ?? String(o.wert));
    raster.append(b);
  }
  return raster;
}

export function markieren(raster, loesung, gewaehlt) {
  raster.querySelectorAll('.kachel').forEach(k => {
    k.disabled = true;
    if (k.dataset.wert === String(loesung)) { k.classList.add('richtig'); k.prepend(el('span', { class: 'marke', 'aria-hidden': 'true' }, '✓ ')); }
    else if (k.dataset.wert === String(gewaehlt)) { k.classList.add('daneben'); k.prepend(el('span', { class: 'marke', 'aria-hidden': 'true' }, '✗ ')); }
    else k.classList.add('leise');
  });
}

/**
 * Rückmeldung nach einer Antwort.
 * richtig → kurzes „Stimmt“ unten, dann automatisch weiter.
 * sonst   → feste Leiste unten mit Lösung und „Weiter“ – kein Scrollen nötig.
 */
export function rueckmeldung(ok, text, zusatz, weiter, knopfText = 'Weiter') {
  document.querySelector('.leiste-unten')?.remove();
  ansagen(text);
  if (ok) {
    const t = el('div', { class: 'leiste-unten ok kurz', role: 'status' }, el('p', { class: 'rm-text' }, '✓ ', text));
    document.body.append(t);
    setTimeout(() => { t.remove(); weiter(); }, RICHTIG_PAUSE);
    return;
  }
  const knopf = el('button', { class: 'knopf haupt', type: 'button', onclick: () => { leiste.remove(); document.body.classList.remove('mit-leiste'); weiter(); } }, knopfText);
  const leiste = el('div', { class: 'leiste-unten hinweis', role: 'status' },
    el('div', { class: 'leiste-innen' },
      el('p', { class: 'rm-text' }, '→ ', text),
      zusatz ? el('p', { class: 'rm-zusatz' }, zusatz) : null,
      knopf));
  document.body.classList.add('mit-leiste');
  document.body.append(leiste);
  setTimeout(() => knopf.focus(), 50);
}

/** Feste Leiste unten nur mit einem Knopf (z. B. „Fertig“ nach den Bilderpaaren). */
function leisteKnopf(text, zusatz, fn) {
  document.querySelector('.leiste-unten')?.remove();
  const knopf = el('button', { class: 'knopf haupt', type: 'button', onclick: () => { leiste.remove(); document.body.classList.remove('mit-leiste'); fn(); } }, text);
  const leiste = el('div', { class: 'leiste-unten neutral' }, el('div', { class: 'leiste-innen' }, zusatz ? el('p', { class: 'rm-text' }, zusatz) : null, knopf));
  document.body.classList.add('mit-leiste');
  document.body.append(leiste);
  setTimeout(() => knopf.focus(), 50);
}

export function leisteWeg() {
  document.querySelector('.leiste-unten')?.remove();
  document.body.classList.remove('mit-leiste');
}

function zeigen(ctx, ...teile) {
  vorlesenStopp();
  leisteWeg();
  ctx.bereich.replaceChildren(...teile.flat().filter(Boolean));
  const h = ctx.bereich.querySelector('h1');
  if (h) h.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function stufeMerken(ctx, art, ok) {
  const st = ctx.p.stufen[art];
  Object.assign(st, stufeNachAntwort(st, ok, MAX_STUFE[art]));
  ctx.speichern();
}

/** Eine Auswahlfrage mit Kacheln; ruft `fertig(ok)` nach der Rückmeldung. */
export function auswahlFrage(ctx, { titel, frage, antwort, falsch, zusatz, spalten = 1, vorlese }, fertig) {
  const auswahl = mischen([antwort, ...falsch]);
  const raster = kacheln(auswahl.map(w => ({ wert: w })), w => {
    const ok = w === antwort;
    markieren(raster, antwort, w);
    rueckmeldung(ok, ok ? 'Stimmt.' : `Gesucht war: ${antwort}`, ok ? null : zusatz, () => fertig(ok));
  }, { spalten: spalten === 'auto' ? (auswahl.every(a => String(a).length <= 12) ? 2 : 1) : spalten });
  zeigen(ctx, kopf(ctx, titel, frage, vorlese || `${frage} ${auswahl.join(', oder ')}?`), raster);
}

// ---------- Blick-Tempo ----------
const LEICHTE_PAARE = [
  [{ z: '☀️', n: 'Sonne' }, { z: '🌙', n: 'Mond' }],
  [{ z: '🐟', n: 'Fisch' }, { z: '🐦', n: 'Vogel' }],
  [{ z: '🏠', n: 'Haus' }, { z: '🌳', n: 'Baum' }],
  [{ z: '🌷', n: 'Blume' }, { z: '🍄', n: 'Pilz' }],
];
const SCHWERE_PAARE = [
  [{ z: '🍎', n: 'Apfel' }, { z: '🍅', n: 'Tomate' }],
  [{ z: '🐱', n: 'Katze' }, { z: '🐶', n: 'Hund' }],
  [{ z: '🍋', n: 'Zitrone' }, { z: '🍌', n: 'Banane' }],
  [{ z: '🐝', n: 'Biene' }, { z: '🐞', n: 'Käfer' }],
];
const ORT_NAME = ['oben links', 'oben', 'oben rechts', 'links', 'Mitte', 'rechts', 'unten links', 'unten', 'unten rechts'];
const RAND = [0, 1, 2, 3, 5, 6, 7, 8];
const TEMPO_DURCHGAENGE = 10;

export function tempo(ctx) {
  let nr = 0;
  const titel = () => `${UEBUNGEN.tempo.name} · ${nr} von ${TEMPO_DURCHGAENGE}`;

  function runde() {
    if (nr >= TEMPO_DURCHGAENGE) return ctx.ende();
    nr++;
    const e = tempoEinstellung(ctx.p.stufen.tempo.stufe);
    const paare = e.schwerePaare ? SCHWERE_PAARE : LEICHTE_PAARE;
    const paar = paare[zufall(paare.length)];
    const bild = paar[zufall(2)];
    const stern = RAND[zufall(RAND.length)];
    const andere = mischen(RAND.filter(x => x !== stern)).slice(0, e.stoerer);

    const feld = el('div', { class: 'tempo-feld', 'aria-hidden': 'true' },
      ...Array.from({ length: 9 }, (_, i) => el('div', { class: 'zelle' + (i === 4 ? ' mitte' : '') })));
    const los = el('button', { class: 'knopf haupt', type: 'button', onclick: zeigeBild }, 'Zeigen');
    zeigen(ctx, kopf(ctx, titel(), 'Blick auf die Mitte', 'Schauen Sie auf die Mitte. Tippen Sie auf Zeigen, wenn Sie bereit sind.'), feld, los);

    async function zeigeBild() {
      los.disabled = true; los.textContent = '…';
      const zellen = feld.querySelectorAll('.zelle');
      await warte(400);
      zellen[4].textContent = bild.z;
      zellen[stern].append(el('span', { class: 'stern' }, '★'));
      for (const a of andere) zellen[a].append(el('span', { class: e.aehnlich ? 'punkt aehnlich' : 'punkt' }, e.aehnlich ? '✶' : '●'));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await warte(e.ms);
      zellen.forEach(z => { z.textContent = ''; z.classList.add('verdeckt'); });
      await warte(250);
      frageMitte();
    }

    function frageMitte() {
      const raster = kacheln(mischen(paar).map(b => ({ wert: b.n, inhalt: [el('span', { class: 'gross-zeichen', 'aria-hidden': 'true' }, b.z), el('span', {}, b.n)] })),
        w => frageOrt(w), { gross: true });
      zeigen(ctx, kopf(ctx, titel(), 'Was war in der Mitte?', `Was war in der Mitte? ${paar[0].n} oder ${paar[1].n}?`), raster);
    }

    function frageOrt(mitteWahl) {
      const raster = el('div', { class: 'tempo-feld ort-raster' });
      for (let i = 0; i < 9; i++) {
        if (i === 4) { raster.append(el('div', { class: 'ort-mitte', 'aria-hidden': 'true' }, bild.z)); continue; }
        const b = el('button', {
          class: 'kachel ort', type: 'button', 'data-wert': String(i), 'aria-label': ORT_NAME[i],
          onclick: async () => {
            if (raster.dataset.fertig) return;
            raster.dataset.fertig = '1';
            b.classList.add('gewaehlt');
            await warte(250);
            aufloesen(mitteWahl, i, raster);
          },
        }, el('span', { 'aria-hidden': 'true' }, '☆'));
        raster.append(b);
      }
      zeigen(ctx, kopf(ctx, titel(), 'Wo war der Stern?', 'Wo war der Stern? Tippen Sie auf die Stelle.'), raster);
    }

    function aufloesen(mitteWahl, ortWahl, raster) {
      const mitteOk = mitteWahl === bild.n, ortOk = ortWahl === stern;
      const ok = mitteOk && ortOk;
      stufeMerken(ctx, 'tempo', ok);
      raster.querySelectorAll('.kachel').forEach(k => {
        k.disabled = true;
        const i = Number(k.dataset.wert);
        if (i === stern) { k.classList.add('richtig'); k.replaceChildren(el('span', { 'aria-hidden': 'true' }, '★')); }
        else if (i === ortWahl) k.classList.add('daneben');
        else k.classList.add('leise');
      });
      let text;
      if (ok) text = 'Stimmt – beides richtig.';
      else if (mitteOk) text = `Die Mitte stimmt. Der Stern war ${ORT_NAME[stern]}.`;
      else if (ortOk) text = `Der Stern stimmt. In der Mitte war: ${bild.n}.`;
      else text = `In der Mitte war: ${bild.n}. Der Stern war ${ORT_NAME[stern]}.`;
      rueckmeldung(ok, text, null, runde);
    }
  }
  runde();
}

// ---------- Knobeln ----------
const KNOBEL_AUFGABEN = 6;
const KNOBEL_TYPEN = { analogie: 'Gleiches Verhältnis', ausreisser: 'Was passt nicht?', logik: 'Logik', wort: 'Wortspiel', rechnen: 'Rechnen im Alltag', wochentag: 'Wochentage', uhrzeit: 'Uhrzeit', kette: 'Rechenkette' };

/** Kuratierte Aufgabe passend zur Stufe (0–9 → Schwierigkeit 1–5), ohne Wiederholung. */
function kuratierte(ctx, stufe) {
  const ziel = Math.min(5, Math.floor(stufe / 2) + 1);
  for (const s of [ziel, ziel - 1, ziel + 1, ziel - 2, ziel + 2]) {
    const pool = KNOBEL.filter(a => a.stufe === s);
    if (!pool.length) continue;
    const key = 'knobel' + s;
    const { gezogen, stapel } = ausStapel(pool.map(a => a.frage), ctx.p.stapel[key], 1);
    ctx.p.stapel[key] = stapel;
    return pool.find(a => a.frage === gezogen[0]);
  }
  return null;
}

export function knobeln(ctx) {
  let nr = 0;
  function runde() {
    if (nr >= KNOBEL_AUFGABEN) return ctx.ende();
    nr++;
    const stufe = ctx.p.stufen.knobeln.stufe;
    const wurf = Math.random();
    let a = null;
    if (wurf < 0.55) a = kuratierte(ctx, stufe);
    if (!a) a = wurf < 0.7 ? rechenkette(stufe) : wurf < 0.85 ? wochentagAufgabe(stufe) : uhrzeitAufgabe(stufe);
    const titel = `${UEBUNGEN.knobeln.name} · ${nr} von ${KNOBEL_AUFGABEN} · ${KNOBEL_TYPEN[a.typ] || ''}`;
    const fertig = ok => { stufeMerken(ctx, 'knobeln', ok); runde(); };
    if (a.typ === 'kette') return kette(a, titel, fertig);
    auswahlFrage(ctx, { titel, frage: a.frage, antwort: a.antwort, falsch: a.falsch, zusatz: a.erklaerung, spalten: 'auto' }, fertig);
  }

  function kette(a, titel, fertig) {
    const frageEnde = () => auswahlFrage(ctx, {
      titel, frage: a.einzeln ? 'Was kommt heraus?' : `${a.start}, dann ${a.schritte.join(', dann ')}. Was kommt heraus?`,
      antwort: a.antwort, falsch: a.falsch, zusatz: a.erklaerung, spalten: 2,
    }, fertig);
    if (!a.einzeln) return frageEnde();
    let i = -1;
    const schritt = () => {
      i++;
      if (i > a.schritte.length) return frageEnde();
      const text = i === 0 ? `Start: ${a.start}` : a.schritte[i - 1];
      zeigen(ctx, kopf(ctx, titel, 'Im Kopf mitrechnen', `Im Kopf mitrechnen. ${text}`),
        el('p', { class: 'ketten-hinweis' }, i === 0 ? 'Merken Sie sich die Zahl. Jeder Schritt erscheint einzeln.' : `Schritt ${i} von ${a.schritte.length}`),
        el('div', { class: 'ketten-schritt', 'aria-live': 'polite' }, text),
        el('button', { class: 'knopf haupt', type: 'button', onclick: schritt }, i === a.schritte.length ? 'Zum Ergebnis' : 'Weiter'));
    };
    schritt();
  }
  runde();
}

// ---------- Muster und Reihen ----------
const MUSTER_AUFGABEN = 6;

export function muster(ctx) {
  let nr = 0;
  function runde() {
    if (nr >= MUSTER_AUFGABEN) return ctx.ende();
    nr++;
    const a = reihenAufgabe(ctx.p.stufen.muster.stufe);
    const reihe = el('div', { class: 'reihe' + (a.art === 'symbol' ? ' symbole' : ''), 'aria-label': 'Reihe: ' + a.glieder.join(', ') + ', und dann?' },
      ...a.glieder.map(g => el('span', { class: 'glied' }, String(g))),
      el('span', { class: 'glied frag' }, '?'));
    const raster = kacheln(a.auswahl.map(w => ({ wert: w })), w => {
      const ok = w === a.loesung;
      stufeMerken(ctx, 'muster', ok);
      markieren(raster, a.loesung, w);
      rueckmeldung(ok, ok ? 'Stimmt.' : `Gesucht war: ${a.loesung}`, ok ? null : a.erklaerung, runde);
    }, { spalten: a.auswahl.length === 3 ? 3 : 4, gross: a.art === 'symbol' });
    const vorlese = a.art === 'symbol' ? 'Wie geht das Muster weiter?' : `Wie geht die Reihe weiter? ${a.glieder.join(', ')}, und dann?`;
    zeigen(ctx, kopf(ctx, `${UEBUNGEN.muster.name} · ${nr} von ${MUSTER_AUFGABEN}`, 'Wie geht es weiter?', vorlese), reihe, raster);
  }
  runde();
}

// ---------- Bilderpaare ----------
const PAAR_BILDER = ['🍎', '🌻', '🐟', '🚲', '☂️', '🎈', '🐞', '🍒', '⚓', '🔔', '🌙', '🦋', '🎩', '🔑', '🍄', '⛵'];
const PAAR_RUNDEN = 2;

export function paare(ctx) {
  const st = ctx.p.stufen.paare;
  let rundeNr = 0;
  function runde() {
    if (rundeNr >= PAAR_RUNDEN) return ctx.ende();
    rundeNr++;
    const n = PAARE_JE_STUFE[Math.min(st.stufe, PAARE_JE_STUFE.length - 1)];
    const bilder = mischen(PAAR_BILDER).slice(0, n);
    const karten = mischen([...bilder, ...bilder]);
    const spalten = karten.length <= 6 ? 3 : 4;
    let offen = [];
    let gefunden = 0, fehlgriffe = 0;
    const raster = el('div', { class: 'paare', style: `--spalten:${spalten}` });
    const status = el('p', { class: 'paare-status', 'aria-live': 'polite' }, `Gefunden: 0 von ${n}`);
    karten.forEach((bild, i) => {
      const b = el('button', { class: 'karte-paar', type: 'button', 'aria-label': `Karte ${i + 1}, verdeckt`, onclick: () => tippe(b, bild, i) });
      raster.append(b);
    });
    function tippe(b, bild, i) {
      if (b.classList.contains('auf')) return;
      if (offen.length === 2) {
        offen.forEach(o => { o.b.classList.remove('auf'); o.b.textContent = ''; o.b.setAttribute('aria-label', `Karte ${o.i + 1}, verdeckt`); });
        offen = [];
      }
      b.classList.add('auf'); b.textContent = bild; b.setAttribute('aria-label', `Karte ${i + 1}: ${bild}`);
      offen.push({ b, bild, i });
      if (offen.length === 2) {
        if (offen[0].bild === offen[1].bild) {
          offen.forEach(o => { o.b.classList.add('paar'); o.b.disabled = true; });
          offen = []; gefunden++;
          status.textContent = `Gefunden: ${gefunden} von ${n}`;
          if (gefunden === n) fertig();
        } else {
          fehlgriffe++;
          status.textContent = `Kein Paar – nächste Karte antippen. Gefunden: ${gefunden} von ${n}`;
        }
      }
    }
    function fertig() {
      const b = paareBewertung(n, fehlgriffe);
      if (b === 'gut') st.stufe = Math.min(MAX_STUFE.paare, st.stufe + 1);
      if (b === 'schwer') st.stufe = Math.max(0, st.stufe - 1);
      st.serie = 0;
      ctx.speichern();
      leisteKnopf(rundeNr >= PAAR_RUNDEN ? 'Fertig' : 'Nächste Runde', '✓ Alle Paare gefunden.', runde);
    }
    zeigen(ctx, kopf(ctx, `${UEBUNGEN.paare.name} · Runde ${rundeNr} von ${PAAR_RUNDEN}`, 'Finden Sie die Paare.', 'Finden Sie die Paare. Tippen Sie zwei Karten an.'), status, raster);
  }
  runde();
}

// ---------- Deutschland entdecken ----------
export function deutschland(ctx) {
  const p = ctx.p;
  const idx = heuteIndex(p);
  const alle = KARTEN.map(k => k.id);
  const { faellig, neu } = heutigeKarten(alle, p.karten, idx);
  const karte = id => KARTEN.find(k => k.id === id);

  if (!faellig.length && !neu.length) {
    zeigen(ctx, el('p', { class: 'uebung-name' }, UEBUNGEN.deutschland.name),
      el('h1', { tabindex: '-1' }, 'Alles kennengelernt!'),
      el('p', {}, 'Sie kennen alle Karten. Was fällig wird, kommt an den nächsten Übungstagen wieder.'));
    leisteKnopf('Weiter', null, () => ctx.ende());
    return;
  }

  const schritte = [
    ...neu.map(id => ({ art: 'lernen', id })),
    ...mischen(faellig).map(id => ({ art: 'frage', id })),
    ...neu.map(id => ({ art: 'frage', id, neu: true })),
  ];
  let i = 0;
  function weiter() {
    if (i >= schritte.length) return ctx.ende();
    const s = schritte[i++];
    const k = karte(s.id);
    const titel = `${UEBUNGEN.deutschland.name} · ${k.thema}`;
    if (s.art === 'lernen') {
      zeigen(ctx, kopf(ctx, titel, 'Neu dabei', k.lernen),
        el('div', { class: 'lernkarte' }, el('p', {}, k.lernen)),
        el('button', { class: 'knopf haupt', type: 'button', onclick: weiter }, 'Gemerkt – weiter'));
      return;
    }
    const auswahl = mischen([k.antwort, ...k.falsch]);
    let beantwortet = false;
    const raster = kacheln(auswahl.map(w => ({ wert: w })), w => antwort(w), { spalten: 1 });
    const nichtMehr = el('button', { class: 'knopf zweit', type: 'button', onclick: () => { if (raster.dataset.fertig) return; raster.dataset.fertig = '1'; antwort(null); } }, 'Weiß ich nicht mehr');
    function antwort(w) {
      if (beantwortet) return; beantwortet = true;
      const ok = w === k.antwort;
      p.karten[k.id] = s.neu ? neuGelernt(idx) : nachAbruf(p.karten[k.id], ok, idx);
      ctx.speichern();
      nichtMehr.remove();
      markieren(raster, k.antwort, w);
      const text = ok ? 'Stimmt.' : w === null ? `Gern – das war ${k.antwort}. Kommt bald wieder.` : `Gesucht war: ${k.antwort}.`;
      rueckmeldung(ok, text, ok ? null : k.lernen, weiter);
    }
    zeigen(ctx, kopf(ctx, titel, k.frage, `${k.frage} ${auswahl.join(', oder ')}?`), raster, nichtMehr);
  }
  weiter();
}

// ---------- Bewegungsfolge ----------
export function bewegung(ctx) {
  const folge = mischen(BEWEGUNGEN).slice(0, 3);
  let i = 0;
  const titel = 'Bewegungsfolge';
  const knopf = (text, fn) => el('button', { class: 'knopf haupt', type: 'button', onclick: fn }, text);
  function einzeln() {
    if (i >= folge.length) return zusammen();
    const b = folge[i++];
    zeigen(ctx, kopf(ctx, `${titel} · ${i} von ${folge.length}`, b.text, `${b.text}. Machen Sie das dreimal.`),
      el('div', { class: 'bewegung-bild', 'aria-hidden': 'true' }, b.zeichen),
      el('p', { class: 'mittig' }, 'Dreimal, in Ihrem Tempo.'),
      knopf('Weiter', einzeln));
  }
  const liste = () => el('ol', { class: 'folge' }, ...folge.map(b => el('li', {}, el('span', { 'aria-hidden': 'true' }, b.zeichen + ' '), b.text)));
  function zusammen() {
    zeigen(ctx, kopf(ctx, titel, 'Jetzt alles hintereinander', 'Jetzt alles hintereinander, dreimal: ' + folge.map(b => b.text).join(', dann ')),
      liste(), el('p', { class: 'mittig' }, 'Die ganze Folge dreimal.'), knopf('Gemacht', ausDemKopf));
  }
  function ausDemKopf() {
    const versteckt = el('div', { class: 'versteckt-folge' });
    zeigen(ctx, kopf(ctx, titel, 'Und jetzt aus dem Kopf', 'Und jetzt aus dem Kopf, ohne hinzusehen: die ganze Folge noch zweimal.'),
      el('p', {}, 'Ohne hinzusehen: die ganze Folge noch zweimal.'),
      versteckt,
      el('button', { class: 'knopf zweit', type: 'button', onclick: ev => { versteckt.replaceChildren(liste()); ev.currentTarget.remove(); } }, 'Nochmal zeigen'),
      knopf('Gemacht', () => ctx.ende()));
  }
  einzeln();
}

export const ABLAEUFE = { tempo, knobeln, muster, paare, deutschland, bewegung };
