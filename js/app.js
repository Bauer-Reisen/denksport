// Denksport – Bildschirme und Ablauf.
import { el, fenster, vorleseKnopf, vorlesenMoeglich, vorlesenStopp, sperreZuruecksetzen } from './ui.js';
import {
  profilListe, profilAnlegen, profilLaden, profilSpeichern, profilWaehlen, profilLoeschen,
  heute, uebungEintragen, heuteGeuebt, dauerhaftAnfragen,
} from './speicher.js';
import { tagKey, wocheKeys, nachPause, mischen } from './logik.js';
import { UEBUNGEN, ABLAEUFE } from './uebungen.js';
import { KARTEN } from './daten/deutschland.js';
import { KATEGORIEN } from './daten/raetsel.js';

const WOCHENZIEL = 3;
const KENNENLERNEN = 3;

const bereich = document.getElementById('inhalt');
const zurueckKnopf = document.getElementById('zurueck');
const hilfeKnopf = document.getElementById('hilfe');

let id = null;      // aktives Profil
let p = null;       // Profildaten
let stapel = [];    // Bildschirm-Verlauf für „Zurück“
let hilfeText = '';
let zurueckAktion = null;

const speichern = () => { if (id && p) profilSpeichern(id, p); };

// ---------- Darstellung ----------
function darstellungAnwenden() {
  const e = p ? p.einstellungen : { schrift: 0, dunkel: false };
  document.documentElement.dataset.schrift = String(e.schrift);
  document.documentElement.dataset.thema = e.dunkel ? 'dunkel' : 'hell';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', e.dunkel ? '#15191e' : '#1d4f91');
}

// ---------- Navigation ----------
function seite(fn, { neu = true, hilfe = '', zurueck = null } = {}) {
  vorlesenStopp();
  sperreZuruecksetzen();
  if (neu) stapel.push(fn);
  hilfeText = hilfe;
  zurueckAktion = zurueck;
  zurueckKnopf.hidden = stapel.length <= 1 && !zurueck;
  bereich.replaceChildren();
  fn();
  const h = bereich.querySelector('h1');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}
function wurzel(fn, opt = {}) { stapel = []; seite(fn, opt); }
function zurueck() {
  if (zurueckAktion) { const a = zurueckAktion; zurueckAktion = null; a(); return; }
  if (stapel.length <= 1) return;
  stapel.pop();
  const fn = stapel[stapel.length - 1];
  seite(fn, { neu: false, hilfe: hilfeFuer(fn) });
}
const HILFEN = new Map();
function hilfeFuer(fn) { return HILFEN.get(fn) || ''; }
function mitHilfe(fn, text) { HILFEN.set(fn, text); return fn; }

zurueckKnopf.addEventListener('click', () => zurueck());
hilfeKnopf.addEventListener('click', () => {
  const absaetze = (hilfeText || 'Tippen Sie auf einen der großen Knöpfe. Mit „Zurück“ oben links kommen Sie immer einen Schritt zurück.')
    .split('\n').map(t => el('p', {}, t));
  const knoepfe = [];
  if (p?.einstellungen.vorlesen && vorlesenMoeglich()) knoepfe.push(vorleseKnopf(hilfeText));
  let schliessen;
  knoepfe.push(el('button', { class: 'knopf haupt', onclick: () => schliessen() }, 'Schließen'));
  schliessen = fenster('Hilfe', absaetze, knoepfe);
});

// ---------- Start ----------
function start() {
  const liste = profilListe();
  if (!liste.profile.length) return wurzel(neuePerson);
  const aktiv = liste.profile.find(x => x.id === liste.zuletzt) || liste.profile[0];
  if (liste.profile.length === 1) return profilOeffnen(aktiv.id);
  wurzel(werUebt);
}

function profilOeffnen(pid) {
  const daten = profilLaden(pid);
  if (!daten) { profilLoeschen(pid); return start(); }
  id = pid; p = daten;
  profilWaehlen(pid);
  darstellungAnwenden();
  wurzel(heuteSeite, { hilfe: HILFE_HEUTE });
}

const werUebt = mitHilfe(function werUebt() {
  darstellungAnwenden();
  const liste = profilListe();
  bereich.append(
    el('h1', {}, 'Wer übt heute?'),
    el('div', { class: 'personen' },
      ...liste.profile.map(x => el('button', { class: 'person', type: 'button', onclick: () => profilOeffnen(x.id) },
        el('span', { class: 'initial', 'aria-hidden': 'true' }, (x.name.trim()[0] || '?').toUpperCase()),
        el('span', { class: 'person-name' }, x.name)))),
    el('button', { class: 'knopf zweit', type: 'button', onclick: () => seite(neuePerson, { hilfe: HILFE_NEU }) }, '+ Neue Person'),
  );
}, 'Tippen Sie auf Ihren Namen. Jede Person hat ihren eigenen Übungsstand.');

const HILFE_NEU = 'Schreiben Sie, wie die App Sie ansprechen soll, zum Beispiel Ihren Vornamen oder „Frau Müller“. Dann tippen Sie auf „Weiter“.';
function neuePerson() {
  hilfeText = HILFE_NEU;
  const eingabe = el('input', { id: 'name', type: 'text', autocomplete: 'off', autocapitalize: 'words', maxlength: '30', enterkeyhint: 'done' });
  const fehler = el('p', { class: 'fehlertext', 'aria-live': 'polite' });
  const weiter = () => {
    const name = eingabe.value.trim();
    if (!name) { fehler.textContent = 'Bitte einen Namen eintragen.'; eingabe.focus(); return; }
    const neu = profilAnlegen(name);
    dauerhaftAnfragen();
    id = neu; p = profilLaden(neu);
    darstellungAnwenden();
    wurzel(willkommen);
  };
  eingabe.addEventListener('keydown', e => { if (e.key === 'Enter') weiter(); });
  bereich.append(
    el('h1', {}, 'Willkommen'),
    el('label', { for: 'name', class: 'feld-label' }, 'Wie dürfen wir Sie nennen?'),
    el('p', { class: 'leise' }, 'Zum Beispiel Ihr Vorname oder „Frau Müller“.'),
    eingabe, fehler,
    el('button', { class: 'knopf haupt', type: 'button', onclick: weiter }, 'Weiter'),
  );
}

function willkommen() {
  const text = `Willkommen, ${p.name}. Hier finden Sie ein paar Denkübungen und eine Rätselecke. Es gibt nichts zu bestehen – die Übungen passen sich Ihnen an. Die ersten Runden sind zum Kennenlernen.`;
  bereich.append(
    el('h1', {}, `Willkommen, ${p.name}`),
    el('p', {}, 'Hier finden Sie ein paar Denkübungen und eine Rätselecke.'),
    el('p', {}, 'Es gibt nichts zu bestehen – die Übungen passen sich Ihnen an. Die ersten Runden sind zum Kennenlernen.'),
    el('p', {}, 'Schön ist: dreimal pro Woche, etwa eine Viertelstunde.'),
    vorlesenMoeglich() ? vorleseKnopf(text) : null,
    el('button', { class: 'knopf haupt', type: 'button', onclick: () => wurzel(heuteSeite, { hilfe: HILFE_HEUTE }) }, 'Los geht’s'),
  );
}

// ---------- Heute ----------
const HILFE_HEUTE = 'Mit „Heute üben“ starten Sie drei kurze Übungen, zusammen etwa eine Viertelstunde. Sie können jederzeit aufhören.\nDie Punkte zeigen, an welchen Tagen dieser Woche Sie geübt haben. Schön sind drei Tage pro Woche.\nDie Rätselecke ist zum Vergnügen, ganz ohne Zählung.';

function gruss() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
}

function wochenleiste() {
  const namen = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const heuteK = tagKey();
  const keys = wocheKeys();
  const geuebt = keys.filter(k => p.tage[k]?.uebungen.length).length;
  const leiste = el('ol', { class: 'woche', 'aria-label': 'Diese Woche' },
    ...keys.map((k, i) => {
      const t = p.tage[k];
      const u = t?.uebungen.length, w = t?.unterwegs;
      const zeichen = u && w ? '●🚶' : u ? '●' : w ? '🚶' : '';
      const besch = [u ? 'geübt' : '', w ? 'unterwegs' : ''].filter(Boolean).join(' und ') || (k > heuteK ? 'noch offen' : 'frei');
      return el('li', { class: 'tag' + (k === heuteK ? ' heute' : '') + (u ? ' voll' : ''), 'aria-label': `${namen[i]}: ${besch}` },
        el('span', { class: 'tag-name', 'aria-hidden': 'true' }, namen[i]),
        el('span', { class: 'tag-punkt', 'aria-hidden': 'true' }, zeichen));
    }));
  const text = geuebt >= WOCHENZIEL ? `Diese Woche: ${geuebt} Übungstage – Wochenziel erreicht.` : `Diese Woche: ${geuebt} von ${WOCHENZIEL} Übungstagen.`;
  return [leiste, el('p', { class: 'woche-text' }, text)];
}

function heuteSeite() {
  hilfeText = HILFE_HEUTE;
  const t = p.tage[tagKey()];
  const geuebtHeute = heuteGeuebt(p);
  const woche = wocheKeys().filter(k => p.tage[k]?.uebungen.length).length;
  const spazierVorschlag = geuebtHeute || woche >= WOCHENZIEL;

  bereich.append(el('h1', {}, `${gruss()}, ${p.name}.`));
  if (p.gruss.text) {
    bereich.append(el('div', { class: 'grusskarte' },
      el('p', { class: 'gruss-text' }, p.gruss.text),
      p.gruss.von ? el('p', { class: 'gruss-von' }, '– ' + p.gruss.von) : null));
  }
  bereich.append(...wochenleiste());

  const ueben = () => einheitStarten();
  if (spazierVorschlag) {
    const unterwegs = t?.unterwegs;
    bereich.append(el('div', { class: 'vorschlag' },
      el('h2', {}, geuebtHeute ? 'Heute schon geübt – wie wäre ein Spaziergang?' : 'Wie wäre heute ein Spaziergang?'),
      el('p', {}, 'Zügig gehen, gern 45 bis 60 Minuten – auch in zwei Etappen. Bewegung tut Kopf und Körper gut.'),
      unterwegs
        ? el('p', { class: 'erledigt' }, '🚶 Heute unterwegs gewesen.')
        : el('button', { class: 'knopf haupt', type: 'button', onclick: () => { heute(p).unterwegs = true; speichern(); seite(heuteSeite, { neu: false, hilfe: HILFE_HEUTE }); } }, '🚶 Ich war unterwegs'),
      el('button', { class: 'knopf zweit', type: 'button', onclick: ueben }, geuebtHeute ? 'Noch eine Runde üben' : 'Trotzdem üben')));
  } else {
    bereich.append(el('button', { class: 'knopf haupt riesig', type: 'button', onclick: ueben },
      'Heute üben',
      p.einheiten < KENNENLERNEN ? el('span', { class: 'unterzeile' }, 'Kennenlernen') : el('span', { class: 'unterzeile' }, 'etwa 15 Minuten')));
  }

  bereich.append(
    el('div', { class: 'menue' },
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => seite(raetselecke, { hilfe: HILFE_RAETSEL }) }, el('span', { 'aria-hidden': 'true' }, '🧩 '), 'Rätselecke'),
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => seite(uebungsjahr, { hilfe: HILFE_JAHR }) }, el('span', { 'aria-hidden': 'true' }, '📅 '), 'Mein Übungsjahr'),
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => seite(einstellungen, { hilfe: HILFE_EINST }) }, el('span', { 'aria-hidden': 'true' }, '⚙️ '), 'Einstellungen'),
      profilListe().profile.length > 1
        ? el('button', { class: 'knopf zweit', type: 'button', onclick: () => wurzel(werUebt) }, el('span', { 'aria-hidden': 'true' }, '👥 '), 'Person wechseln')
        : null),
  );
}

// ---------- Einheit ----------
let einheit = null;

function einheitStarten() {
  // Nach längerer Pause etwas leichter beginnen (ohne es zu erwähnen)
  if (!heuteGeuebt(p)) p.stufen = nachPause(p.stufen, p.letzterUebungstag, tagKey());
  const zweite = p.einheiten % 2 === 0 ? 'muster' : 'paare';
  einheit = { plan: ['tempo', zweite, 'deutschland'], schritt: 0, kennenlernen: p.einheiten < KENNENLERNEN, nr: p.einheiten + 1 };
  p.einheiten += 1;
  speichern();
  vorstellung();
}

function einheitBeenden() {
  einheit = null;
  wurzel(heuteSeite, { hilfe: HILFE_HEUTE });
}

function genug() {
  vorlesenStopp();
  const schliessen = fenster('Für heute genug?', el('p', {}, 'Was Sie bisher geübt haben, bleibt gespeichert.'), [
    el('button', { class: 'knopf haupt', onclick: () => { schliessen(); abschluss(true); } }, 'Ja, für heute genug'),
    el('button', { class: 'knopf zweit', onclick: () => schliessen() }, 'Weiter üben'),
  ]);
}

function vorstellung() {
  const art = einheit.plan[einheit.schritt];
  const u = UEBUNGEN[art];
  const nr = einheit.schritt + 1;
  seite(() => {
    bereich.append(
      el('p', { class: 'uebung-name' }, (einheit.kennenlernen ? 'Kennenlernen · ' : '') + `Übung ${nr} von ${einheit.plan.length}`),
      el('h1', {}, el('span', { 'aria-hidden': 'true' }, u.zeichen + ' '), u.name),
      el('p', {}, u.erklaerung),
      p.einstellungen.vorlesen && vorlesenMoeglich() ? vorleseKnopf(`${u.name}. ${u.erklaerung}`) : null,
      el('button', { class: 'knopf haupt', type: 'button', onclick: () => uebungLaufen(art) }, 'Los geht’s'),
      el('button', { class: 'knopf leise-knopf', type: 'button', onclick: genug }, 'Für heute genug'),
    );
  }, { neu: false, hilfe: `${u.erklaerung}\nMit „Für heute genug“ können Sie jederzeit aufhören. Was Sie geschafft haben, bleibt gespeichert.`, zurueck: genug });
}

function uebungLaufen(art) {
  const beginn = performance.now();
  const ctx = {
    p, bereich, speichern,
    vorlesenAn: p.einstellungen.vorlesen && vorlesenMoeglich(),
    genug,
    ende: () => {
      const minuten = Math.min(20, (performance.now() - beginn) / 60000);
      uebungEintragen(p, art, minuten);
      speichern();
      einheit.schritt += 1;
      if (einheit.schritt < einheit.plan.length) pause(art);
      else bewegungAngebot();
    },
  };
  hilfeText = `${UEBUNGEN[art]?.erklaerung || ''}\nMit „Für heute genug“ können Sie jederzeit aufhören.`;
  zurueckAktion = genug;
  zurueckKnopf.hidden = false;
  sperreZuruecksetzen();
  ABLAEUFE[art](ctx);
}

function pause(fertigArt) {
  const naechste = UEBUNGEN[einheit.plan[einheit.schritt]];
  seite(() => {
    bereich.append(
      el('p', { class: 'uebung-name' }, `${einheit.schritt} von ${einheit.plan.length} geschafft`),
      el('h1', {}, 'Kurze Pause'),
      el('p', {}, `${UEBUNGEN[fertigArt].name} ist geschafft. Als Nächstes: ${naechste.name}.`),
      el('button', { class: 'knopf haupt', type: 'button', onclick: vorstellung }, 'Weiter'),
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => abschluss(true) }, 'Für heute genug'),
    );
  }, { neu: false, hilfe: 'Atmen Sie kurz durch. Mit „Weiter“ geht es zur nächsten Übung.', zurueck: () => abschluss(true) });
}

function bewegungAngebot() {
  seite(() => {
    bereich.append(
      el('p', { class: 'uebung-name' }, 'Alle drei Übungen geschafft'),
      el('h1', {}, 'Zum Schluss etwas Bewegung?'),
      el('p', {}, 'Etwa 3 Minuten. Alles geht im Sitzen. Wenn Sie stehen, halten Sie sich an einer Stuhllehne fest.'),
      el('button', { class: 'knopf haupt', type: 'button', onclick: () => bewegungLaufen() }, 'Ja, gern'),
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => abschluss(false) }, 'Heute nicht'),
    );
  }, { neu: false, hilfe: 'Die Bewegungsfolge ist freiwillig. Sie zeigt drei einfache Bewegungen, die Sie nachmachen und dann aus dem Kopf wiederholen.', zurueck: () => abschluss(false) });
}

function bewegungLaufen() {
  const beginn = performance.now();
  zurueckAktion = () => abschluss(false);
  hilfeText = 'Machen Sie jede Bewegung in Ihrem Tempo nach. Tippen Sie dann auf „Weiter“. Es wird nichts geprüft.';
  ABLAEUFE.bewegung({
    p, bereich, speichern,
    vorlesenAn: p.einstellungen.vorlesen && vorlesenMoeglich(),
    genug: () => abschluss(false),
    ende: () => {
      const t = heute(p);
      t.minuten = Math.round((t.minuten + Math.min(10, (performance.now() - beginn) / 60000)) * 10) / 10;
      t.bewegung = true;
      speichern();
      abschluss(false);
    },
  });
}

function abschluss(vorzeitig) {
  if (!einheit) return einheitBeenden();
  const etwas = heuteGeuebt(p);
  seite(() => {
    bereich.append(
      el('h1', {}, etwas ? 'Fertig für heute.' : 'Für heute ist Schluss.'),
      el('p', {}, etwas ? 'Schön, dass Sie da waren.' : 'Kein Problem – beim nächsten Mal geht es weiter.'),
      ...(etwas ? wochenleiste() : []),
      el('p', {}, 'Ein Spaziergang tut heute auch gut.'),
      el('button', { class: 'knopf haupt', type: 'button', onclick: einheitBeenden }, 'Zum Startbildschirm'),
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => { einheit = null; stapel = [heuteSeite]; seite(raetselecke, { hilfe: HILFE_RAETSEL }); } }, '🧩 Zur Rätselecke'),
    );
  }, { neu: false, hilfe: 'Mit „Zum Startbildschirm“ kommen Sie zurück zum Anfang.', zurueck: einheitBeenden });
  void vorzeitig;
}

// ---------- Rätselecke ----------
const HILFE_RAETSEL = 'Wählen Sie ein Thema. Es kommen fünf Fragen mit je drei Antworten. Hier wird nichts gezählt – nur zum Vergnügen.';
function raetselecke() {
  bereich.append(
    el('h1', {}, 'Rätselecke'),
    el('p', {}, 'Zum Vergnügen – hier wird nichts gezählt.'),
    el('div', { class: 'themen' }, ...KATEGORIEN.map(k =>
      el('button', { class: 'knopf zweit thema', type: 'button', onclick: () => raetselRunde(k) },
        el('span', { 'aria-hidden': 'true' }, k.zeichen + ' '), k.name))),
  );
}

function raetselRunde(kat) {
  const zuletzt = p.raetselZuletzt[kat.id] || [];
  const frisch = kat.fragen.filter(f => !zuletzt.includes(f.frage));
  const pool = frisch.length >= 5 ? frisch : kat.fragen;
  const fragen = mischen(pool).slice(0, 5);
  p.raetselZuletzt[kat.id] = [...zuletzt, ...fragen.map(f => f.frage)].slice(-Math.max(5, kat.fragen.length - 5));
  speichern();
  let i = 0;
  const ctx = { p, bereich, speichern, vorlesenAn: p.einstellungen.vorlesen && vorlesenMoeglich() };
  function frage() {
    if (i >= fragen.length) return ende();
    const f = fragen[i++];
    const auswahl = mischen([f.antwort, ...f.falsch]);
    seite(() => {
      const raster = el('div', { class: 'kacheln', style: '--spalten:1' });
      for (const w of auswahl) {
        const b = el('button', {
          class: 'kachel', type: 'button', 'data-wert': w,
          onclick: () => {
            if (raster.dataset.fertig) return;
            raster.dataset.fertig = '1';
            const ok = w === f.antwort;
            raster.querySelectorAll('.kachel').forEach(k => {
              k.disabled = true;
              if (k.dataset.wert === f.antwort) { k.classList.add('richtig'); k.prepend(el('span', { 'aria-hidden': 'true' }, '✓ ')); }
              else if (k === b) { k.classList.add('daneben'); k.prepend(el('span', { 'aria-hidden': 'true' }, '✗ ')); }
              else k.classList.add('leise');
            });
            weiterBox.append(
              el('div', { class: 'rueckmeldung ' + (ok ? 'ok' : 'hinweis'), role: 'status' },
                el('p', { class: 'rm-text' }, ok ? '✓ Stimmt.' : `→ Gesucht war: ${f.antwort}.`),
                f.info ? el('p', { class: 'rm-zusatz' }, f.info) : null),
              el('button', { class: 'knopf haupt', type: 'button', onclick: frage }, i >= fragen.length ? 'Fertig' : 'Weiter'));
            weiterBox.querySelector('button')?.focus();
          },
        }, w);
        raster.append(b);
      }
      const weiterBox = el('div');
      bereich.append(
        el('p', { class: 'uebung-name' }, `${kat.name} · ${i} von ${fragen.length}`),
        el('h1', {}, f.frage),
        ctx.vorlesenAn ? vorleseKnopf(`${f.frage} ${auswahl.join(', oder ')}?`) : null,
        raster, weiterBox);
    }, { neu: false, hilfe: HILFE_RAETSEL, zurueck: () => { stapel = [heuteSeite, raetselecke]; seite(raetselecke, { neu: false, hilfe: HILFE_RAETSEL }); } });
  }
  function ende() {
    seite(() => {
      bereich.append(
        el('h1', {}, 'Runde geschafft.'),
        el('p', {}, `Fünf Fragen zum Thema ${kat.name}.`),
        el('button', { class: 'knopf haupt', type: 'button', onclick: () => raetselRunde(kat) }, 'Noch eine Runde'),
        el('button', { class: 'knopf zweit', type: 'button', onclick: () => { stapel = [heuteSeite]; seite(raetselecke, { hilfe: HILFE_RAETSEL }); } }, 'Anderes Thema'),
        el('button', { class: 'knopf zweit', type: 'button', onclick: () => wurzel(heuteSeite, { hilfe: HILFE_HEUTE }) }, 'Zum Startbildschirm'),
      );
    }, { neu: false, hilfe: HILFE_RAETSEL, zurueck: () => { stapel = [heuteSeite]; seite(raetselecke, { hilfe: HILFE_RAETSEL }); } });
  }
  frage();
}

// ---------- Mein Übungsjahr ----------
const HILFE_JAHR = 'Hier sehen Sie, wie oft Sie dabei waren. Es gibt keine Noten und keine Vergleiche.';
function uebungsjahr() {
  const tage = Object.values(p.tage);
  const minuten = Math.round(tage.reduce((s, t) => s + (t.minuten || 0), 0));
  const spaziergaenge = tage.filter(t => t.unterwegs).length;
  const kennen = Object.keys(p.karten).length;
  const sitzen = Object.values(p.karten).filter(k => k.fach >= 4).length;
  const zeit = minuten >= 60 ? `${Math.floor(minuten / 60)} Std. ${minuten % 60} Min.` : `${minuten} Min.`;
  const zahl = (wert, text) => el('div', { class: 'zahl-kachel' }, el('span', { class: 'zahl' }, String(wert)), el('span', {}, text));
  bereich.append(
    el('h1', {}, 'Mein Übungsjahr'),
    ...wochenleiste(),
    el('div', { class: 'zahlen' },
      zahl(p.uebungstage, p.uebungstage === 1 ? 'Übungstag insgesamt' : 'Übungstage insgesamt'),
      zahl(zeit, 'Übungszeit insgesamt'),
      zahl(spaziergaenge, spaziergaenge === 1 ? 'Spaziergang eingetragen' : 'Spaziergänge eingetragen'),
      zahl(`${kennen} von ${KARTEN.length}`, 'Deutschland-Karten kennengelernt'),
      zahl(sitzen, 'Deutschland-Karten, die gut sitzen')),
    el('p', { class: 'leise' }, 'Hier gibt es keine Noten – nur, wie oft Sie dabei waren.'),
  );
}

// ---------- Einstellungen ----------
const HILFE_EINST = 'Hier stellen Sie Schriftgröße, Vorlesen und Farben ein. Ganz unten finden Angehörige einen eigenen Bereich.';
let installEreignis = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEreignis = e; });

function wahlGruppe(titel, optionen, aktuell, setzen) {
  return el('fieldset', { class: 'wahl' },
    el('legend', {}, titel),
    el('div', { class: 'wahl-knoepfe' }, ...optionen.map(([wert, text]) =>
      el('button', {
        class: 'knopf wahl-knopf', type: 'button', 'aria-pressed': String(wert === aktuell),
        onclick: () => { setzen(wert); speichern(); darstellungAnwenden(); seite(einstellungen, { neu: false, hilfe: HILFE_EINST }); },
      }, wert === aktuell ? '✓ ' : '', text))));
}

function einstellungen() {
  const e = p.einstellungen;
  const name = el('input', { id: 'name-aendern', type: 'text', value: p.name, maxlength: '30', autocomplete: 'off' });
  bereich.append(
    el('h1', {}, 'Einstellungen'),
    wahlGruppe('Schriftgröße', [[0, 'Normal'], [1, 'Groß'], [2, 'Sehr groß']], e.schrift, v => { e.schrift = v; }),
    vorlesenMoeglich()
      ? wahlGruppe('Vorlesen-Knopf anzeigen', [[true, 'Ja'], [false, 'Nein']], e.vorlesen, v => { e.vorlesen = v; })
      : el('p', { class: 'leise' }, 'Vorlesen ist auf diesem Gerät nicht möglich.'),
    wahlGruppe('Farben', [[false, 'Hell'], [true, 'Dunkel']], e.dunkel, v => { e.dunkel = v; }),
    el('fieldset', { class: 'wahl' },
      el('legend', {}, 'Name'),
      el('label', { for: 'name-aendern', class: 'leise' }, 'So spricht die App Sie an:'),
      name,
      el('button', { class: 'knopf zweit', type: 'button', onclick: () => { const v = name.value.trim(); if (v) { p.name = v; speichern(); fenster('Gespeichert', el('p', {}, `Die App sagt jetzt „${v}“.`)); } } }, 'Name speichern')),
    el('button', { class: 'knopf zweit', type: 'button', onclick: () => seite(installieren, { hilfe: 'So legen Sie die App wie ein Programm auf den Startbildschirm Ihres Handys oder Tablets.' }) }, '📲 Auf den Startbildschirm legen'),
    el('button', { class: 'knopf zweit', type: 'button', onclick: () => wurzel(werUebt) }, '👥 Person wechseln oder hinzufügen'),
    el('button', { class: 'knopf leise-knopf', type: 'button', onclick: familieTor }, 'Für Angehörige'),
    el('button', { class: 'knopf gefahr', type: 'button', onclick: loeschenFragen }, 'Diese Person löschen'),
  );
}

function loeschenFragen() {
  const schliessen = fenster('Person löschen?', el('p', {}, `Alle Übungsdaten von ${p.name} werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.`), [
    el('button', { class: 'knopf zweit', onclick: () => schliessen() }, 'Nein, behalten'),
    el('button', { class: 'knopf gefahr', onclick: () => { schliessen(); profilLoeschen(id); id = null; p = null; start(); } }, 'Ja, löschen'),
  ]);
}

function installieren() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const schonDa = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  bereich.append(el('h1', {}, 'Auf den Startbildschirm legen'));
  if (schonDa) { bereich.append(el('p', {}, '✓ Die App liegt bereits auf dem Startbildschirm.')); return; }
  if (installEreignis) {
    bereich.append(el('button', { class: 'knopf haupt', type: 'button', onclick: async () => { installEreignis.prompt(); await installEreignis.userChoice; installEreignis = null; } }, 'Jetzt hinzufügen'));
  }
  const schritte = (titel, liste) => el('div', { class: 'anleitung' }, el('h2', {}, titel), el('ol', {}, ...liste.map(t => el('li', {}, t))));
  const iphone = schritte('iPhone und iPad (Safari)', [
    'Unten in der Leiste auf das Teilen-Zeichen tippen (Quadrat mit Pfeil nach oben).',
    'Nach unten blättern und „Zum Home-Bildschirm“ antippen.',
    'Oben rechts auf „Hinzufügen“ tippen.',
  ]);
  const android = schritte('Android (Chrome)', [
    'Oben rechts auf die drei Punkte tippen.',
    '„Zum Startbildschirm hinzufügen“ oder „App installieren“ antippen.',
    'Mit „Hinzufügen“ oder „Installieren“ bestätigen.',
  ]);
  bereich.append(...(ios ? [iphone, android] : [android, iphone]));
}

// ---------- Für Angehörige ----------
function familieTor() {
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
  const eingabe = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Ergebnis', class: 'kurz' });
  let schliessen;
  const pruefen = () => {
    if (Number(eingabe.value.trim()) === a * b) { schliessen(); seite(familie, { hilfe: 'Dieser Bereich ist für Angehörige.' }); }
    else { eingabe.value = ''; eingabe.focus(); }
  };
  eingabe.addEventListener('keydown', ev => { if (ev.key === 'Enter') pruefen(); });
  schliessen = fenster('Für Angehörige', [el('p', {}, `Dieser Bereich ist für Angehörige. Bitte rechnen Sie: ${a} × ${b}`), eingabe], [
    el('button', { class: 'knopf haupt', onclick: pruefen }, 'Öffnen'),
    el('button', { class: 'knopf zweit', onclick: () => schliessen() }, 'Abbrechen'),
  ]);
  setTimeout(() => eingabe.focus(), 50);
}

function familie() {
  const text = el('textarea', { id: 'gruss-text', rows: '3', maxlength: '160' });
  text.value = p.gruss.text;
  const von = el('input', { id: 'gruss-von', type: 'text', maxlength: '40', value: p.gruss.von });
  bereich.append(
    el('h1', {}, 'Für Angehörige'),
    el('h2', {}, 'Grußkarte'),
    el('p', {}, `Ein kurzer Gruß erscheint auf dem Startbildschirm von ${p.name}. Bitte ermutigen, nicht mahnen – zum Beispiel „Wir denken an dich!“.`),
    el('label', { for: 'gruss-text', class: 'feld-label' }, 'Gruß'), text,
    el('label', { for: 'gruss-von', class: 'feld-label' }, 'Von'), von,
    el('button', { class: 'knopf haupt', type: 'button', onclick: () => { p.gruss = { text: text.value.trim(), von: von.value.trim() }; speichern(); fenster('Gespeichert', el('p', {}, p.gruss.text ? 'Der Gruß erscheint auf dem Startbildschirm.' : 'Der Gruß wurde entfernt.')); } }, 'Gruß speichern'),
    el('h2', {}, 'Was die App kann – und was nicht'),
    el('p', {}, 'Wer regelmäßig übt, wird bei genau diesen Aufgaben sicherer und schneller. Ob sich das auf den Alltag überträgt, ist wissenschaftlich offen. Die App verspricht deshalb keine Wirkung auf Gesundheit oder Gedächtnis.'),
    el('p', {}, 'Die App misst nichts und wertet nichts aus. Sie passt nur still die Schwierigkeit an, damit es weder zu leicht noch zu schwer wird.'),
    el('p', {}, 'Für Kopf und Körper gut belegt sind regelmäßige Bewegung (zügiges Gehen, Tanzen, Gymnastikgruppe) und Zeit mit anderen Menschen. Gemeinsam etwas unternehmen hilft oft mehr als jede App.'),
    el('p', {}, 'Bei Sorgen um das Gedächtnis ist die Hausärztin oder der Hausarzt die richtige Anlaufstelle – nicht diese App.'),
    el('p', { class: 'leise' }, 'Alle Daten bleiben nur auf diesem Gerät. Wird die App vom Gerät gelöscht, sind auch die Daten weg.'),
  );
}

// ---------- Hardware-Zurück (Android) ----------
history.replaceState({ denksport: 1 }, '');
history.pushState({ denksport: 2 }, '');
window.addEventListener('popstate', () => {
  history.pushState({ denksport: 2 }, '');
  if (document.querySelector('.fenster-hg')) { document.querySelector('.fenster-hg').remove(); vorlesenStopp(); return; }
  if (!zurueckKnopf.hidden) zurueck();
});

// ---------- Offline ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

start();
