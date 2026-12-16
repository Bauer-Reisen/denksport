// Die Übungen einer Einheit. Jede Übung zeichnet in `ctx.bereich` und ruft am Ende `ctx.ende()`.
// ctx = { p, bereich, speichern(), ende(), vorlesenAn, hilfe(text) }
import { el, warte, vorleseKnopf, ansagen, vorlesenStopp } from './ui.js';
import {
  stufeNachAntwort, MAX_STUFE, tempoEinstellung, reihenAufgabe, mischen, zufall,
  PAARE_JE_STUFE, paareBewertung, heutigeKarten, nachAbruf, neuGelernt,
} from './logik.js';
import { KARTEN } from './daten/deutschland.js';
import { BEWEGUNGEN } from './daten/bewegung.js';
import { heuteIndex } from './speicher.js';

export const UEBUNGEN = {
  tempo: {
    name: 'Blick-Tempo', zeichen: '👁️',
    erklaerung: 'In der Mitte erscheint kurz ein Bild. Gleichzeitig blitzt am Rand ein Stern auf. Danach fragen wir: Was war in der Mitte? Und wo war der Stern? Zum Antworten haben Sie so viel Zeit, wie Sie möchten.',
  },
  muster: {
    name: 'Muster und Reihen', zeichen: '🔢',
    erklaerung: 'Sie sehen eine Reihe von Zahlen oder Zeichen. Überlegen Sie, wie es weitergeht, und tippen Sie auf die passende Antwort.',
  },
  paare: {
    name: 'Bilderpaare', zeichen: '🃏',
    erklaerung: 'Alle Karten liegen verdeckt. Tippen Sie zwei Karten an. Zeigen beide dasselbe Bild, bleiben sie offen. Wenn nicht, tippen Sie einfach auf die nächste Karte.',
  },
  deutschland: {
    name: 'Deutschland entdecken', zeichen: '🗺️',
    erklaerung: 'Hier frischen Sie Wissen über Deutschland auf: Bundesländer, Flüsse, Berge, Städte. Neues zeigen wir Ihnen zuerst. Ein paar Tage später fragen wir es wieder ab.',
  },
};

// ---------- gemeinsame Bausteine ----------
function kopf(ctx, titel, frage, vorleseText) {
  return [
    el('p', { class: 'uebung-name' }, titel),
    el('h1', { class: 'frage', tabindex: '-1' }, frage),
    ctx.vorlesenAn ? vorleseKnopf(vorleseText || frage) : null,
  ];
}

/** Antwortkacheln. `wahl(wert)` wird nach kurzer Markierung gerufen. */
function kacheln(optionen, wahl, { spalten = 2, gross = false } = {}) {
  const raster = el('div', { class: 'kacheln' + (gross ? ' gross' : ''), style: `--spalten:${spalten}` });
  for (const o of optionen) {
    const b = el('button', {
      class: 'kachel', type: 'button', 'data-wert': String(o.wert),
      onclick: async () => {
        if (raster.dataset.fertig) return;
        raster.dataset.fertig = '1';
        b.classList.add('gewaehlt');
        raster.querySelectorAll('.kachel').forEach(x => { x.setAttribute('aria-disabled', 'true'); });
        await warte(350);
        wahl(o.wert, b);
      },
    }, o.inhalt ?? String(o.wert));
    raster.append(b);
  }
  return raster;
}

function markieren(raster, loesung, gewaehlt) {
  raster.querySelectorAll('.kachel').forEach(k => {
    k.disabled = true;
    if (k.dataset.wert === String(loesung)) { k.classList.add('richtig'); k.prepend(el('span', { class: 'marke', 'aria-hidden': 'true' }, '✓ ')); }
    else if (k.dataset.wert === String(gewaehlt)) { k.classList.add('daneben'); k.prepend(el('span', { class: 'marke', 'aria-hidden': 'true' }, '✗ ')); }
    else k.classList.add('leise');
  });
}

function rueckmeldung(richtig, text, zusatz) {
  return el('div', { class: 'rueckmeldung ' + (richtig ? 'ok' : 'hinweis'), role: 'status' },
    el('p', { class: 'rm-text' }, el('span', { 'aria-hidden': 'true' }, richtig ? '✓ ' : '→ '), text),
    zusatz ? el('p', { class: 'rm-zusatz' }, zusatz) : null);
}

function weiterKnopf(text, fn) {
  const b = el('button', { class: 'knopf haupt', type: 'button', onclick: fn }, text);
  setTimeout(() => b.focus(), 50);
  return b;
}

function genugKnopf(ctx) {
  return el('button', { class: 'knopf leise-knopf genug', type: 'button', onclick: () => ctx.genug() }, 'Für heute genug');
}

function zeigen(ctx, ...teile) {
  vorlesenStopp();
  ctx.bereich.replaceChildren(...teile.flat().filter(Boolean));
  const h = ctx.bereich.querySelector('h1');
  if (h) h.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// ---------- Blick-Tempo ----------
const BILDPAARE = [
  [{ z: '☀️', n: 'Sonne' }, { z: '🌙', n: 'Mond' }],
  [{ z: '🐟', n: 'Fisch' }, { z: '🐦', n: 'Vogel' }],
  [{ z: '🏠', n: 'Haus' }, { z: '🌳', n: 'Baum' }],
  [{ z: '🌷', n: 'Blume' }, { z: '🍄', n: 'Pilz' }],
  [{ z: '🍎', n: 'Apfel' }, { z: '🍐', n: 'Birne' }],
  [{ z: '🐱', n: 'Katze' }, { z: '🐶', n: 'Hund' }],
];
// Felder 0..8 (3×3), Mitte = 4
const ORT_NAME = ['oben links', 'oben', 'oben rechts', 'links', 'Mitte', 'rechts', 'unten links', 'unten', 'unten rechts'];
const RAND = [0, 1, 2, 3, 5, 6, 7, 8];
const TEMPO_DURCHGAENGE = 10;

export function tempo(ctx) {
  const st = ctx.p.stufen.tempo;
  let nr = 0;

  function runde() {
    if (nr >= TEMPO_DURCHGAENGE) return ctx.ende();
    nr++;
    const { ms, stoerer } = tempoEinstellung(st.stufe);
    const paar = BILDPAARE[zufall(BILDPAARE.length)];
    const bild = paar[zufall(2)];
    const stern = RAND[zufall(RAND.length)];
    const andere = mischen(RAND.filter(x => x !== stern)).slice(0, stoerer);

    const feld = el('div', { class: 'tempo-feld', 'aria-hidden': 'true' },
      ...Array.from({ length: 9 }, (_, i) => el('div', { class: 'zelle' + (i === 4 ? ' mitte' : '') })));
    zeigen(ctx,
      kopf(ctx, `${UEBUNGEN.tempo.name} · ${nr} von ${TEMPO_DURCHGAENGE}`, 'Schauen Sie auf die Mitte.',
        'Schauen Sie auf die Mitte. Tippen Sie auf Zeigen, wenn Sie bereit sind.'),
      feld,
      el('button', { class: 'knopf haupt', type: 'button', onclick: zeigeBild }, 'Zeigen'),
      genugKnopf(ctx));

    async function zeigeBild(ev) {
      ev.currentTarget.disabled = true;
      ev.currentTarget.textContent = '…';
      const zellen = feld.querySelectorAll('.zelle');
      feld.scrollIntoView({ block: 'center' }); // Feld muss ganz sichtbar sein (auch im Querformat)
      await warte(400);
      zellen[4].textContent = bild.z;
      zellen[stern].append(el('span', { class: 'stern' }, '★'));
      for (const a of andere) zellen[a].append(el('span', { class: 'punkt' }, '●'));
      // Zwei Bildschirmbilder abwarten, damit die Anzeige wirklich sichtbar war
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await warte(ms);
      zellen.forEach(z => { z.textContent = ''; z.classList.add('verdeckt'); });
      await warte(250);
      frageMitte();
    }

    function frageMitte() {
      const raster = kacheln(mischen(paar).map(b => ({ wert: b.n, inhalt: [el('span', { class: 'gross-zeichen', 'aria-hidden': 'true' }, b.z), el('span', {}, b.n)] })),
        w => frageOrt(w, raster), { gross: true });
      zeigen(ctx,
        kopf(ctx, `${UEBUNGEN.tempo.name} · ${nr} von ${TEMPO_DURCHGAENGE}`, 'Was war in der Mitte?',
          `Was war in der Mitte? ${paar[0].n} oder ${paar[1].n}?`),
        raster, genugKnopf(ctx));
    }

    function frageOrt(mitteWahl, rasterMitte) {
      const raster = el('div', { class: 'ort-raster' });
      for (let i = 0; i < 9; i++) {
        if (i === 4) { raster.append(el('div', { class: 'ort-mitte', 'aria-hidden': 'true' }, bild.z)); continue; }
        const b = el('button', {
          class: 'kachel ort', type: 'button', 'data-wert': String(i), 'aria-label': ORT_NAME[i],
          onclick: async () => {
            if (raster.dataset.fertig) return;
            raster.dataset.fertig = '1';
            b.classList.add('gewaehlt');
            await warte(350);
            aufloesen(mitteWahl, i, raster);
          },
        }, el('span', { 'aria-hidden': 'true' }, '☆'));
        raster.append(b);
      }
      zeigen(ctx,
        kopf(ctx, `${UEBUNGEN.tempo.name} · ${nr} von ${TEMPO_DURCHGAENGE}`, 'Wo war der Stern?',
          'Wo war der Stern? Tippen Sie auf die Stelle.'),
        raster, genugKnopf(ctx));
    }

    function aufloesen(mitteWahl, ortWahl, raster) {
      const mitteOk = mitteWahl === bild.n, ortOk = ortWahl === stern;
      const ok = mitteOk && ortOk;
      Object.assign(st, stufeNachAntwort(st, ok, MAX_STUFE.tempo));
      ctx.speichern();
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
      ansagen(text);
      ctx.bereich.querySelector('.genug')?.before(rueckmeldung(ok, text), weiterKnopf(nr >= TEMPO_DURCHGAENGE ? 'Fertig' : 'Weiter', runde));
    }
  }
  runde();
}

// ---------- Muster und Reihen ----------
const MUSTER_AUFGABEN = 6;

export function muster(ctx) {
  const st = ctx.p.stufen.muster;
  let nr = 0;
  function runde() {
    if (nr >= MUSTER_AUFGABEN) return ctx.ende();
    nr++;
    const a = reihenAufgabe(st.stufe);
    const reihe = el('div', { class: 'reihe' + (a.art === 'symbol' ? ' symbole' : ''), 'aria-label': 'Reihe: ' + a.glieder.join(', ') + ', und dann?' },
      ...a.glieder.map(g => el('span', { class: 'glied' }, String(g))),
      el('span', { class: 'glied frag' }, '?'));
    const raster = kacheln(a.auswahl.map(w => ({ wert: w })), w => {
      const ok = w === a.loesung;
      Object.assign(st, stufeNachAntwort(st, ok, MAX_STUFE.muster));
      ctx.speichern();
      markieren(raster, a.loesung, w);
      const text = ok ? 'Stimmt.' : `Gesucht war: ${a.loesung}`;
      ansagen(text);
      ctx.bereich.querySelector('.genug').before(rueckmeldung(ok, text, a.erklaerung), weiterKnopf(nr >= MUSTER_AUFGABEN ? 'Fertig' : 'Weiter', runde));
    }, { spalten: a.auswahl.length === 3 ? 3 : 2, gross: a.art === 'symbol' });
    const vorlese = a.art === 'zahl' ? `Wie geht die Reihe weiter? ${a.glieder.join(', ')}, und dann?` : 'Wie geht das Muster weiter?';
    zeigen(ctx, kopf(ctx, `${UEBUNGEN.muster.name} · ${nr} von ${MUSTER_AUFGABEN}`, 'Wie geht es weiter?', vorlese), reihe, raster, genugKnopf(ctx));
  }
  runde();
}

// ---------- Bilderpaare ----------
const PAAR_BILDER = ['🍎', '🌻', '🐟', '🚲', '☂️', '🎈', '🐞', '🍒', '⚓', '🔔', '🌙', '🦋'];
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
    const spalten = karten.length <= 4 ? 2 : karten.length === 6 ? 3 : 4;
    let offen = [];      // aktuell aufgedeckte, noch nicht gepaarte Karten
    let gefunden = 0, fehlgriffe = 0;
    const raster = el('div', { class: 'paare', style: `--spalten:${spalten}` });
    const status = el('p', { class: 'paare-status', 'aria-live': 'polite' }, `Gefunden: 0 von ${n} Paaren`);
    karten.forEach((bild, i) => {
      const b = el('button', { class: 'karte-paar', type: 'button', 'aria-label': `Karte ${i + 1}, verdeckt`, onclick: () => tippe(b, bild, i) });
      raster.append(b);
    });
    function tippe(b, bild, i) {
      if (b.classList.contains('auf')) return;
      if (offen.length === 2) { // zwei falsche offen: jetzt zudecken
        offen.forEach(o => { o.b.classList.remove('auf'); o.b.textContent = ''; o.b.setAttribute('aria-label', `Karte ${o.i + 1}, verdeckt`); });
        offen = [];
      }
      b.classList.add('auf'); b.textContent = bild; b.setAttribute('aria-label', `Karte ${i + 1}: ${bild}`);
      offen.push({ b, bild, i });
      if (offen.length === 2) {
        if (offen[0].bild === offen[1].bild) {
          offen.forEach(o => { o.b.classList.add('paar'); o.b.disabled = true; });
          offen = []; gefunden++;
          status.textContent = `Gefunden: ${gefunden} von ${n} Paaren`;
          if (gefunden === n) fertig();
        } else {
          fehlgriffe++;
          status.textContent = `Kein Paar. Tippen Sie auf die nächste Karte. Gefunden: ${gefunden} von ${n}`;
        }
      }
    }
    function fertig() {
      const b = paareBewertung(n, fehlgriffe);
      if (b === 'gut') st.stufe = Math.min(MAX_STUFE.paare, st.stufe + 1);
      if (b === 'schwer') st.stufe = Math.max(0, st.stufe - 1);
      st.serie = 0;
      ctx.speichern();
      ansagen('Alle Paare gefunden.');
      ctx.bereich.querySelector('.genug').before(rueckmeldung(true, 'Alle Paare gefunden.'), weiterKnopf(rundeNr >= PAAR_RUNDEN ? 'Fertig' : 'Weiter', runde));
    }
    zeigen(ctx, kopf(ctx, `${UEBUNGEN.paare.name} · Runde ${rundeNr} von ${PAAR_RUNDEN}`, 'Finden Sie die Paare.',
      'Finden Sie die Paare. Tippen Sie zwei Karten an.'), status, raster, genugKnopf(ctx));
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
      el('h1', { tabindex: '-1' }, 'Heute ist hier nichts dran.'),
      el('p', {}, 'Alles, was Sie kennengelernt haben, kommt erst an einem der nächsten Übungstage wieder.'),
      weiterKnopf('Weiter', () => ctx.ende()));
    return;
  }

  // Erst Neues zeigen, dann Wiederholungen, zum Schluss die neuen Karten wiedererkennen.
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
        weiterKnopf('Gemerkt – weiter', weiter), genugKnopf(ctx));
      return;
    }
    const auswahl = mischen([k.antwort, ...k.falsch]);
    const raster = kacheln(auswahl.map(w => ({ wert: w })), w => antwort(w), { spalten: 1 });
    const nichtMehr = el('button', { class: 'knopf zweit', type: 'button', onclick: () => { if (raster.dataset.fertig) return; raster.dataset.fertig = '1'; antwort(null); } }, 'Weiß ich nicht mehr');
    function antwort(w) {
      const ok = w === k.antwort;
      p.karten[k.id] = s.neu ? neuGelernt(idx) : nachAbruf(p.karten[k.id], ok, idx);
      ctx.speichern();
      nichtMehr.remove();
      markieren(raster, k.antwort, w);
      const text = ok ? 'Stimmt.' : w === null ? `Gern – das war ${k.antwort}. Kommt bald wieder.` : `Gesucht war: ${k.antwort}.`;
      ansagen(text);
      ctx.bereich.querySelector('.genug').before(rueckmeldung(ok, text, ok ? null : k.lernen), weiterKnopf(i >= schritte.length ? 'Fertig' : 'Weiter', weiter));
    }
    zeigen(ctx, kopf(ctx, titel, k.frage, `${k.frage} ${auswahl.join(', oder ')}?`), raster, nichtMehr, genugKnopf(ctx));
  }
  weiter();
}

// ---------- Bewegungsfolge ----------
export function bewegung(ctx) {
  const folge = mischen(BEWEGUNGEN).slice(0, 3);
  let i = 0;
  const titel = 'Bewegungsfolge';
  function einzeln() {
    if (i >= folge.length) return zusammen();
    const b = folge[i++];
    zeigen(ctx, kopf(ctx, `${titel} · ${i} von ${folge.length}`, b.text, `${b.text}. Machen Sie das dreimal.`),
      el('div', { class: 'bewegung-bild', 'aria-hidden': 'true' }, b.zeichen),
      el('p', { class: 'mittig' }, 'Machen Sie das dreimal, in Ihrem Tempo.'),
      weiterKnopf('Weiter', einzeln), genugKnopf(ctx));
  }
  const liste = () => el('ol', { class: 'folge' }, ...folge.map(b => el('li', {}, el('span', { 'aria-hidden': 'true' }, b.zeichen + ' '), b.text)));
  function zusammen() {
    zeigen(ctx, kopf(ctx, titel, 'Jetzt alles hintereinander', 'Jetzt alles hintereinander, dreimal: ' + folge.map(b => b.text).join(', dann ')),
      liste(), el('p', { class: 'mittig' }, 'Die ganze Folge dreimal hintereinander.'),
      weiterKnopf('Gemacht', ausDemKopf), genugKnopf(ctx));
  }
  function ausDemKopf() {
    const versteckt = el('div', { class: 'versteckt-folge' });
    zeigen(ctx, kopf(ctx, titel, 'Und jetzt aus dem Kopf', 'Und jetzt aus dem Kopf, ohne hinzusehen: die ganze Folge noch zweimal.'),
      el('p', {}, 'Ohne hinzusehen: die ganze Folge noch zweimal.'),
      versteckt,
      el('button', { class: 'knopf zweit', type: 'button', onclick: ev => { versteckt.replaceChildren(liste()); ev.currentTarget.remove(); } }, 'Nochmal zeigen'),
      weiterKnopf('Gemacht', () => ctx.ende()), genugKnopf(ctx));
  }
  einzeln();
}

export const ABLAEUFE = { tempo, muster, paare, deutschland, bewegung };
