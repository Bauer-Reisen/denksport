// „Deutschland entdecken“: Karten zum Auffrischen und späteren Abrufen.
// Reihenfolge = Reihenfolge, in der neue Karten kommen.
// Je Karte: frage, antwort, zwei falsche Antworten, lernen (Satz beim ersten Zeigen).

import { NEUE_KARTEN } from './deutschland-teil2.js';

const k = (id, thema, frage, antwort, falsch, lernen, stufe = 1) => ({ id, thema, frage, antwort, falsch, lernen, stufe });

const GRUND = [
  // Bundesländer und Landeshauptstädte
  k('bl-by', 'Bundesländer', 'Was ist die Landeshauptstadt von Bayern?', 'München', ['Nürnberg', 'Augsburg'], 'Bayern – Landeshauptstadt ist München.'),
  k('bl-th', 'Bundesländer', 'Was ist die Landeshauptstadt von Thüringen?', 'Erfurt', ['Weimar', 'Jena'], 'Thüringen – Landeshauptstadt ist Erfurt.'),
  k('bl-he', 'Bundesländer', 'Was ist die Landeshauptstadt von Hessen?', 'Wiesbaden', ['Frankfurt am Main', 'Kassel'], 'Hessen – Landeshauptstadt ist Wiesbaden, nicht Frankfurt.'),
  k('bl-bw', 'Bundesländer', 'Was ist die Landeshauptstadt von Baden-Württemberg?', 'Stuttgart', ['Karlsruhe', 'Freiburg'], 'Baden-Württemberg – Landeshauptstadt ist Stuttgart.'),
  k('bl-sn', 'Bundesländer', 'Was ist die Landeshauptstadt von Sachsen?', 'Dresden', ['Leipzig', 'Chemnitz'], 'Sachsen – Landeshauptstadt ist Dresden.'),
  k('bl-nw', 'Bundesländer', 'Was ist die Landeshauptstadt von Nordrhein-Westfalen?', 'Düsseldorf', ['Köln', 'Dortmund'], 'Nordrhein-Westfalen – Landeshauptstadt ist Düsseldorf.'),
  k('bl-ni', 'Bundesländer', 'Was ist die Landeshauptstadt von Niedersachsen?', 'Hannover', ['Braunschweig', 'Oldenburg'], 'Niedersachsen – Landeshauptstadt ist Hannover.'),
  k('bl-rp', 'Bundesländer', 'Was ist die Landeshauptstadt von Rheinland-Pfalz?', 'Mainz', ['Koblenz', 'Trier'], 'Rheinland-Pfalz – Landeshauptstadt ist Mainz.'),
  k('bl-st', 'Bundesländer', 'Was ist die Landeshauptstadt von Sachsen-Anhalt?', 'Magdeburg', ['Halle (Saale)', 'Dessau'], 'Sachsen-Anhalt – Landeshauptstadt ist Magdeburg.'),
  k('bl-bb', 'Bundesländer', 'Was ist die Landeshauptstadt von Brandenburg?', 'Potsdam', ['Cottbus', 'Frankfurt (Oder)'], 'Brandenburg – Landeshauptstadt ist Potsdam.'),
  k('bl-mv', 'Bundesländer', 'Was ist die Landeshauptstadt von Mecklenburg-Vorpommern?', 'Schwerin', ['Rostock', 'Greifswald'], 'Mecklenburg-Vorpommern – Landeshauptstadt ist Schwerin.'),
  k('bl-sh', 'Bundesländer', 'Was ist die Landeshauptstadt von Schleswig-Holstein?', 'Kiel', ['Lübeck', 'Flensburg'], 'Schleswig-Holstein – Landeshauptstadt ist Kiel.'),
  k('bl-sl', 'Bundesländer', 'Was ist die Landeshauptstadt des Saarlands?', 'Saarbrücken', ['Saarlouis', 'Neunkirchen'], 'Saarland – Landeshauptstadt ist Saarbrücken.'),
  k('bl-anzahl', 'Bundesländer', 'Wie viele Bundesländer hat Deutschland?', '16', ['12', '11'], 'Deutschland hat 16 Bundesländer.'),

  // Flüsse
  k('fl-koeln', 'Flüsse', 'An welchem Fluss liegt Köln?', 'Rhein', ['Main', 'Mosel'], 'Köln liegt am Rhein.'),
  k('fl-dresden', 'Flüsse', 'An welchem Fluss liegt Dresden?', 'Elbe', ['Oder', 'Saale'], 'Dresden liegt an der Elbe.'),
  k('fl-muenchen', 'Flüsse', 'An welchem Fluss liegt München?', 'Isar', ['Inn', 'Lech'], 'München liegt an der Isar.'),
  k('fl-berlin', 'Flüsse', 'Welcher Fluss fließt durch Berlin?', 'Spree', ['Havel', 'Oder'], 'Durch Berlin fließt die Spree.'),
  k('fl-stuttgart', 'Flüsse', 'An welchem Fluss liegt Stuttgart?', 'Neckar', ['Rhein', 'Donau'], 'Stuttgart liegt am Neckar.'),
  k('fl-bremen', 'Flüsse', 'An welchem Fluss liegt Bremen?', 'Weser', ['Elbe', 'Ems'], 'Bremen liegt an der Weser.'),
  k('fl-regensburg', 'Flüsse', 'An welchem großen Strom liegt Regensburg?', 'Donau', ['Main', 'Rhein'], 'Regensburg liegt an der Donau.'),
  k('fl-wuerzburg', 'Flüsse', 'An welchem Fluss liegt Würzburg?', 'Main', ['Neckar', 'Tauber'], 'Würzburg liegt am Main.'),
  k('fl-koblenz', 'Flüsse', 'Welcher Fluss mündet in Koblenz in den Rhein?', 'Mosel', ['Lahn', 'Saar'], 'In Koblenz mündet die Mosel in den Rhein – am „Deutschen Eck“.'),
  k('fl-hamburg', 'Flüsse', 'An welchem Fluss liegt Hamburg?', 'Elbe', ['Weser', 'Ems'], 'Hamburg liegt an der Elbe.'),
  k('fl-oder', 'Flüsse', 'Welcher Fluss bildet große Teile der Grenze zu Polen?', 'Oder', ['Elbe', 'Weichsel'], 'Oder und Neiße bilden große Teile der Grenze zu Polen.'),
  k('fl-donau-quelle', 'Flüsse', 'In welchem Gebirge entspringt die Donau?', 'Schwarzwald', ['Alpen', 'Harz'], 'Die Donau entspringt im Schwarzwald.'),
  k('fl-donau-meer', 'Flüsse', 'In welches Meer mündet die Donau?', 'Schwarzes Meer', ['Nordsee', 'Mittelmeer'], 'Die Donau mündet ins Schwarze Meer.'),
  k('fl-rhein-meer', 'Flüsse', 'In welches Meer mündet der Rhein?', 'Nordsee', ['Ostsee', 'Schwarzes Meer'], 'Der Rhein mündet in die Nordsee.'),
  k('fl-trier', 'Flüsse', 'An welchem Fluss liegt Trier?', 'Mosel', ['Saar', 'Rhein'], 'Trier liegt an der Mosel.'),
  k('fl-frankfurt', 'Flüsse', 'An welchem Fluss liegt Frankfurt – die Stadt mit Börse und Römer?', 'Main', ['Neckar', 'Rhein'], 'Frankfurt am Main liegt am Main.'),

  // Nachbarländer
  k('nb-anzahl', 'Nachbarländer', 'Wie viele Nachbarländer hat Deutschland?', '9', ['7', '11'], 'Deutschland hat 9 Nachbarländer.'),
  k('nb-norden', 'Nachbarländer', 'Welches Land grenzt im Norden an Deutschland?', 'Dänemark', ['Schweden', 'Norwegen'], 'Im Norden grenzt Dänemark an Deutschland.'),
  k('nb-cz', 'Nachbarländer', 'Was ist die Hauptstadt von Tschechien?', 'Prag', ['Brünn', 'Pilsen'], 'Tschechien – Hauptstadt ist Prag.'),
  k('nb-at', 'Nachbarländer', 'Was ist die Hauptstadt von Österreich?', 'Wien', ['Salzburg', 'Graz'], 'Österreich – Hauptstadt ist Wien.'),
  k('nb-ch', 'Nachbarländer', 'Was ist die Hauptstadt der Schweiz?', 'Bern', ['Zürich', 'Genf'], 'Schweiz – Hauptstadt ist Bern.'),
  k('nb-pl', 'Nachbarländer', 'Was ist die Hauptstadt von Polen?', 'Warschau', ['Krakau', 'Danzig'], 'Polen – Hauptstadt ist Warschau.'),
  k('nb-nl', 'Nachbarländer', 'Was ist die Hauptstadt der Niederlande?', 'Amsterdam', ['Rotterdam', 'Utrecht'], 'Niederlande – Hauptstadt ist Amsterdam.'),
  k('nb-be', 'Nachbarländer', 'Was ist die Hauptstadt von Belgien?', 'Brüssel', ['Antwerpen', 'Lüttich'], 'Belgien – Hauptstadt ist Brüssel.'),
  k('nb-dk', 'Nachbarländer', 'Was ist die Hauptstadt von Dänemark?', 'Kopenhagen', ['Aarhus', 'Odense'], 'Dänemark – Hauptstadt ist Kopenhagen.'),
  k('nb-lu', 'Nachbarländer', 'Welches Nachbarland hat eine Hauptstadt mit demselben Namen wie das Land?', 'Luxemburg', ['Belgien', 'Österreich'], 'Luxemburg – die Hauptstadt heißt ebenfalls Luxemburg.'),

  // Berge und Gebirge
  k('bg-zugspitze', 'Berge', 'Wie heißt der höchste Berg Deutschlands?', 'Zugspitze', ['Watzmann', 'Feldberg'], 'Der höchste Berg Deutschlands ist die Zugspitze, knapp 3000 Meter hoch.'),
  k('bg-brocken', 'Berge', 'In welchem Gebirge liegt der Brocken?', 'Harz', ['Erzgebirge', 'Thüringer Wald'], 'Der Brocken ist der höchste Berg im Harz.'),
  k('bg-feldberg', 'Berge', 'Der Feldberg ist der höchste Berg in welchem Gebirge?', 'Schwarzwald', ['Odenwald', 'Spessart'], 'Der Feldberg ist der höchste Berg im Schwarzwald.'),
  k('bg-wasserkuppe', 'Berge', 'In welchem Mittelgebirge liegt die Wasserkuppe?', 'Rhön', ['Spessart', 'Vogelsberg'], 'Die Wasserkuppe liegt in der Rhön – höchster Berg Hessens.'),
  k('bg-fichtelberg', 'Berge', 'In welchem Gebirge liegt der Fichtelberg?', 'Erzgebirge', ['Fichtelgebirge', 'Harz'], 'Der Fichtelberg liegt im Erzgebirge – nicht im Fichtelgebirge.'),
  k('bg-arber', 'Berge', 'Der Große Arber ist der höchste Berg in welchem Gebirge?', 'Bayerischer Wald', ['Allgäuer Alpen', 'Fichtelgebirge'], 'Der Große Arber ist der höchste Berg im Bayerischen Wald.'),
  k('bg-watzmann', 'Berge', 'In der Nähe welches Ortes steht der Watzmann?', 'Berchtesgaden', ['Garmisch-Partenkirchen', 'Füssen'], 'Der Watzmann steht bei Berchtesgaden.'),

  // Seen, Inseln, Küste
  k('se-bodensee', 'Seen und Inseln', 'An welchen See grenzen Deutschland, Österreich und die Schweiz?', 'Bodensee', ['Chiemsee', 'Starnberger See'], 'Am Bodensee treffen Deutschland, Österreich und die Schweiz zusammen.'),
  k('se-chiemsee', 'Seen und Inseln', 'Welcher See wird „Bayerisches Meer“ genannt?', 'Chiemsee', ['Ammersee', 'Tegernsee'], 'Der Chiemsee wird „Bayerisches Meer“ genannt.'),
  k('se-mueritz', 'Seen und Inseln', 'Welcher ist der größte See, der ganz in Deutschland liegt?', 'Müritz', ['Chiemsee', 'Steinhuder Meer'], 'Die Müritz ist der größte See ganz in Deutschland.'),
  k('se-ruegen', 'Seen und Inseln', 'Welche ist die größte deutsche Insel?', 'Rügen', ['Usedom', 'Sylt'], 'Rügen ist die größte deutsche Insel.'),
  k('se-sylt', 'Seen und Inseln', 'Welche Insel ist über den Hindenburgdamm mit dem Festland verbunden?', 'Sylt', ['Föhr', 'Fehmarn'], 'Sylt ist über den Hindenburgdamm mit dem Festland verbunden.'),
  k('se-helgoland', 'Seen und Inseln', 'In welchem Meer liegt Helgoland?', 'Nordsee', ['Ostsee', 'Atlantik'], 'Helgoland liegt in der Nordsee.'),
  k('se-usedom', 'Seen und Inseln', 'Welche Ostseeinsel teilen sich Deutschland und Polen?', 'Usedom', ['Rügen', 'Fehmarn'], 'Usedom teilen sich Deutschland und Polen.'),

  // Städte und Wahrzeichen
  k('wz-tor', 'Wahrzeichen', 'In welcher Stadt steht das Brandenburger Tor?', 'Berlin', ['Potsdam', 'Brandenburg an der Havel'], 'Das Brandenburger Tor steht in Berlin.'),
  k('wz-dom', 'Wahrzeichen', 'Wo steht der berühmte Dom mit den zwei Türmen am Rhein?', 'Köln', ['Mainz', 'Bonn'], 'Der Kölner Dom steht in Köln am Rhein.'),
  k('wz-michel', 'Wahrzeichen', 'In welcher Stadt steht der „Michel“?', 'Hamburg', ['Bremen', 'Kiel'], 'Der „Michel“, die Kirche St. Michaelis, steht in Hamburg.'),
  k('wz-holstentor', 'Wahrzeichen', 'In welcher Stadt steht das Holstentor?', 'Lübeck', ['Kiel', 'Rostock'], 'Das Holstentor steht in Lübeck.'),
  k('wz-porta', 'Wahrzeichen', 'In welcher Stadt steht die Porta Nigra, ein römisches Stadttor?', 'Trier', ['Köln', 'Regensburg'], 'Die Porta Nigra steht in Trier.'),
  k('wz-zwinger', 'Wahrzeichen', 'In welcher Stadt stehen Zwinger und Semperoper?', 'Dresden', ['Leipzig', 'Weimar'], 'Zwinger und Semperoper stehen in Dresden.'),
  k('wz-wartburg', 'Wahrzeichen', 'Über welcher Stadt thront die Wartburg?', 'Eisenach', ['Gotha', 'Meiningen'], 'Die Wartburg thront über Eisenach.'),
  k('wz-neuschwanstein', 'Wahrzeichen', 'In der Nähe welcher Stadt steht Schloss Neuschwanstein?', 'Füssen', ['Oberstdorf', 'Garmisch-Partenkirchen'], 'Schloss Neuschwanstein steht bei Füssen im Allgäu.'),
  k('wz-voelkerschlacht', 'Wahrzeichen', 'In welcher Stadt steht das Völkerschlachtdenkmal?', 'Leipzig', ['Dresden', 'Halle (Saale)'], 'Das Völkerschlachtdenkmal steht in Leipzig.'),
  k('wz-stadtmusikanten', 'Wahrzeichen', 'In welcher Stadt stehen die Stadtmusikanten aus dem Märchen als Bronzefigur?', 'Bremen', ['Hameln', 'Kassel'], 'Die Bremer Stadtmusikanten stehen in Bremen.'),
  k('wz-roemer', 'Wahrzeichen', 'In welcher Stadt steht der „Römer“, das alte Rathaus?', 'Frankfurt am Main', ['Frankfurt an der Oder', 'Mainz'], 'Der Römer ist das Rathaus von Frankfurt am Main.'),
  k('wz-residenz', 'Wahrzeichen', 'In welcher Stadt steht die Residenz mit dem großen Treppenhaus von Balthasar Neumann?', 'Würzburg', ['Bamberg', 'Ansbach'], 'Die Residenz mit dem Treppenhaus von Balthasar Neumann steht in Würzburg.'),
  k('wz-dom-aachen', 'Wahrzeichen', 'In welchem Dom ist Karl der Große begraben?', 'Aachen', ['Speyer', 'Köln'], 'Karl der Große ist im Aachener Dom begraben.'),

  // Städte – in welchem Bundesland?
  k('st-weimar', 'Städte', 'In welchem Bundesland liegt Weimar?', 'Thüringen', ['Sachsen', 'Sachsen-Anhalt'], 'Weimar liegt in Thüringen.'),
  k('st-heidelberg', 'Städte', 'In welchem Bundesland liegt Heidelberg?', 'Baden-Württemberg', ['Hessen', 'Rheinland-Pfalz'], 'Heidelberg liegt in Baden-Württemberg.'),
  k('st-rostock', 'Städte', 'In welchem Bundesland liegt Rostock?', 'Mecklenburg-Vorpommern', ['Schleswig-Holstein', 'Brandenburg'], 'Rostock liegt in Mecklenburg-Vorpommern.'),
  k('st-goettingen', 'Städte', 'In welchem Bundesland liegt Göttingen?', 'Niedersachsen', ['Hessen', 'Thüringen'], 'Göttingen liegt in Niedersachsen.'),
  k('st-leipzig', 'Städte', 'In welchem Bundesland liegt Leipzig?', 'Sachsen', ['Sachsen-Anhalt', 'Thüringen'], 'Leipzig liegt in Sachsen.'),
  k('st-kassel', 'Städte', 'In welchem Bundesland liegt Kassel?', 'Hessen', ['Niedersachsen', 'Thüringen'], 'Kassel liegt in Hessen.'),
  k('st-muenster', 'Städte', 'In welchem Bundesland liegt Münster?', 'Nordrhein-Westfalen', ['Niedersachsen', 'Hessen'], 'Münster liegt in Nordrhein-Westfalen.'),
  k('st-cottbus', 'Städte', 'In welchem Bundesland liegt Cottbus?', 'Brandenburg', ['Sachsen', 'Berlin'], 'Cottbus liegt in Brandenburg.'),
  k('st-passau', 'Städte', 'Welche Stadt heißt „Dreiflüssestadt“?', 'Passau', ['Koblenz', 'Kiel'], 'Passau ist die „Dreiflüssestadt“: Donau, Inn und Ilz.'),
];

/**
 * Reihenfolge, in der neue Karten kommen: erst alle leichten, dann mittlere, dann schwere –
 * innerhalb einer Stufe die Themen im Wechsel, damit es abwechslungsreich bleibt.
 */
function ordnen(karten) {
  const ergebnis = [];
  for (const stufe of [1, 2, 3]) {
    const jeThema = new Map();
    for (const c of karten.filter(x => (x.stufe || 1) === stufe)) {
      if (!jeThema.has(c.thema)) jeThema.set(c.thema, []);
      jeThema.get(c.thema).push(c);
    }
    const listen = [...jeThema.values()];
    while (listen.some(l => l.length)) for (const l of listen) if (l.length) ergebnis.push(l.shift());
  }
  return ergebnis;
}

export const KARTEN = ordnen([...GRUND, ...NEUE_KARTEN]);
export const THEMEN = [...new Set(KARTEN.map(k => k.thema))];
