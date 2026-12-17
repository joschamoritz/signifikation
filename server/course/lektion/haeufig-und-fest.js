/**
 * server/course/lektion/haeufig-und-fest.js
 *
 * Kursstation „Häufig und fest“ in der neuen Bauart: Sehen, Entdecken, Üben,
 * Anwenden (planning/Kurs-Umbau-Konzept.md §4–5). Reine Daten; Auswertung und
 * Darstellung liegen in src/components/course/lektion/.
 *
 * Alle Zahlen und Belege stammen aus wortprofil_v2.db und belege_v2.db.
 * Schreibweise in Texten: ~Wort~ = mit DaZ-Hilfe antippbar, **fett**.
 *
 * Reihenfolgen hier verraten nichts: Die App mischt Antworten, Zeilen und Listen
 * bei jedem Durchgang (logik.js › mische). Aufgabentexte dürfen sich deshalb nie
 * auf eine Position beziehen („die zweite Antwort“, „Liste C“).
 *   letzte: 1              Antwort bleibt am Ende („bei beiden …“)
 *   vorrat + ziehe         je Ziel ein Wortvorrat (zwei oder drei), daraus wird ausgelost
 *   listen (je Ziel eine)  bekommen ihren Buchstaben ausgelost; {0}, {1}, {2} in
 *                          `loesung` werden zum Buchstaben der Liste
 */

const GLOSSAR = {
  'Applaus': 'der Applaus (ohne Plural): Klatschen nach einer Vorstellung. Ein anderes Wort ist „der Beifall“.',
  'tosend': 'tosend: so laut wie ein Sturm oder ein Wasserfall.',
  'frenetisch': 'frenetisch: wild vor Begeisterung.',
  'Adjektiv': 'das Adjektiv, die Adjektive: Wörter, die sagen, wie etwas ist: groß, laut, schön.',
  'Nomen': 'das Nomen, die Nomen: Wörter für Menschen, Dinge und Ideen. Man schreibt sie groß: der Applaus, das Haar.',
  'Beleg': 'der Beleg, die Belege: ein echter Satz aus einem Text, in dem das Wort vorkommt.',
  'einlegen': 'eine Pause einlegen: eine Pause machen, oft geplant oder weil es nötig ist.',
  'schwerwiegend': 'schwerwiegend: mit schlimmen Folgen.',
  'Behauptung': 'die Behauptung, die Behauptungen: ein Satz, von dem jemand sagt, dass er stimmt.',
  'schütter': 'schütteres Haar: dünnes Haar, durch das man die Kopfhaut sieht.',
  'Statik': 'die Statik (ohne Plural): die Berechnung, ob ein Bauwerk sicher steht.',
  'Lernwörterbuch': 'das Lernwörterbuch, die Lernwörterbücher: ein Wörterbuch für Menschen, die Deutsch lernen.',
}

const Q = {
  kelso: 'Wikipedia, „Kelso (Pferd)“, CC BY-SA 4.0',
  gipfel: 'Wikipedia, „Die Gipfelzipfler“, CC BY-SA 4.0',
  beifall: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2008, CC BY',
  reiser: 'Wikipedia, „Alois Reiser“, CC BY-SA 4.0',
  stein: 'Wikipedia, „Steinforter Hüttenwerk“, CC BY-SA 4.0',
  btErfolg: 'Deutscher Bundestag, Plenarprotokoll 16/207, 04.03.2009, DL-DE BY 2.0',
  btApplaus: 'Deutscher Bundestag, Plenarprotokoll 20/77, 16.12.2022, DL-DE BY 2.0',
  dichter: 'Wikipedia, „Das Blut eines Dichters“, CC BY-SA 4.0',
  stark: 'Wortschatz-Korpus, Universität Leipzig, Web-Nachrichten 2011, CC BY',
  donner: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2013, CC BY',
  rennen: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2022, CC BY',
  queen: 'Wikipedia, „African Queen“, CC BY-SA 4.0',
  btPause: 'Deutscher Bundestag, Plenarprotokoll 18/25, 02.04.2014, DL-DE BY 2.0',
  wald: 'Wikipedia, „Wald AR“, CC BY-SA 4.0',
  riker: 'Wikipedia, „Rikers Versuchung“, CC BY-SA 4.0',
  nort: 'Wikipedia, „Frances Northcutt“, CC BY-SA 4.0',
  schuetter: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2019, CC BY',
}

const MERK = {
  SekI: 'Typisch ist, was häufig und fest zugleich ist.',
  SekII: 'Zwei Zahlen, zwei Auskünfte: wie oft und wie fest.',
  LK: 'Zwei Zahlen, zwei Auskünfte: wie oft und wie fest.',
}

const KARTE_SEHEN = {
  name: 'Adjektive zu „Applaus“', x: [60, 1150], y: [0, 12.4], xm: [100, 300, 1000], ym: [2, 4, 6, 8, 10], teiler: [250, 6], ecken: 4,
  p: [{ w: 'tosend', f: 523, d: 10.8 }, { w: 'groß', f: 706, d: 2.3, lage: 'l' }, { w: 'frenetisch', f: 135, d: 9.1 }, { w: 'stark', f: 88, d: 2.2 }],
}
const KARTE_PROBLEM = {
  name: 'Adjektive zu „Problem“', x: [800, 30000], y: [3.6, 10.2], xm: [1000, 3000, 10000], ym: [4, 5, 6, 7, 8, 9],
  p: [{ w: 'groß', f: 21703, d: 7.1, lage: 'l' }, { w: 'technisch', f: 11646, d: 9.2 }, { w: 'finanziell', f: 6655, d: 8.7 }, { w: 'gesundheitlich', f: 5577, d: 9.0, lage: 'l' },
    { w: 'weiter', f: 5161, d: 6.2 }, { w: 'strukturell', f: 2369, d: 7.8, lage: 'l' }, { w: 'schwierig', f: 2277, d: 7.4 }, { w: 'neu', f: 2544, d: 4.5 }, { w: 'gravierend', f: 1033, d: 6.7 }],
}
const KARTE_APPLAUS = {
  name: 'Adjektive zu „Applaus“', x: [40, 1150], y: [1, 11.8], xm: [100, 300, 1000], ym: [2, 4, 6, 8, 10],
  p: [{ w: 'tosend', f: 523, d: 10.8 }, { w: 'frenetisch', f: 135, d: 9.1, lage: 'o' }, { w: 'donnernd', f: 150, d: 8.7 }, { w: 'minutenlang', f: 105, d: 8.7, lage: 'l' }, { w: 'begeistert', f: 204, d: 7.9 },
    { w: 'stürmisch', f: 142, d: 7.3, lage: 'l' }, { w: 'anhaltend', f: 263, d: 7.2 }, { w: 'laut', f: 123, d: 5.2 }, { w: 'groß', f: 706, d: 2.3, lage: 'l' }, { w: 'lang', f: 199, d: 2.7 }, { w: 'stark', f: 88, d: 2.2 }],
}
const KARTE_HAAR = { name: 'Adjektive zu „Haar“', x: [600, 14000], y: [4, 11.4], xm: [1000, 3000, 10000], ym: [5, 6, 7, 8, 9, 10, 11], p: [] }

// Adjektive und Verben (Akkusativobjekt) zu „Applaus“ ab 20 Belegen
const APPLAUS = [['geben', 882, 1.27], ['groß', 706, 2.26], ['bekommen', 650, 3.51], ['erhalten', 589, 1.92], ['ernten', 549, 7.87], ['tosend', 523, 10.75], ['spenden', 276, 6.04], ['anhaltend', 263, 7.24], ['begeistert', 204, 7.89], ['lang', 199, 2.68], ['donnernd', 150, 8.69], ['stürmisch', 142, 7.35], ['kräftig', 140, 5.41], ['frenetisch', 135, 9.09], ['stehend', 130, 4.11], ['laut', 123, 5.22], ['verdienen', 119, 2.92], ['minutenlang', 105, 8.72], ['stark', 88, 2.15], ['langanhaltend', 74, 7.96], ['warm', 72, 4.06], ['herzlich', 69, 5.32], ['freundlich', 63, 4.47], ['spontan', 59, 6.63], ['verdient', 57, 6.01], ['heftig', 52, 3.83], ['erwarten', 50, 0.84], ['sorgen', 50, 0.8], ['genießen', 49, 1.99], ['verhalten', 39, 6.64], ['lautstark', 38, 6.81], ['riesig', 37, 3.86], ['kriegen', 37, 3.13], ['entgegennehmen', 36, 3.95], ['höflich', 33, 5.96], ['aufbranden', 32, 6.51], ['abholen', 32, 3.48], ['anerkennend', 25, 6.5], ['zollen', 25, 4.67], ['billig', 24, 3.25], ['tobend', 23, 5.98], ['klatschen', 23, 4.35], ['einheimsen', 22, 5.41], ['rauschend', 20, 5.34]]

const SEHEN = {
  stichwort: '~Applaus~',
  artikel: 'der',
  naechstes: 'Nächstes Adjektiv',
  einstieg: {
    SekI: 'Vier ~Adjektive~, die bei „Applaus“ stehen. **Weiter rechts** heißt: Das Paar kommt öfter vor. **Weiter oben** heißt: Die beiden Wörter gehören enger zusammen.',
    SekII: 'Vier ~Adjektive~ zu „Applaus“, zwei Fragen: **Wie oft** steht das Paar im Korpus (nach rechts)? **Wie fest** hängen die beiden Wörter aneinander (nach oben)?',
    LK: 'Vier ~Adjektive~ zu „Applaus“, zwei Maße: Die **Frequenz** (nach rechts) zählt gemeinsame Vorkommen. Der **logDice** (nach oben) setzt sie ins Verhältnis dazu, wie oft beide Wörter einzeln vorkommen.',
  },
  punkte: [
    { w: 'tosend', titel: 'häufig und fest', text: '„Tosend“ steht oft bei „Applaus“ und sonst nur bei wenigen Wörtern, etwa bei Beifall, Wasser oder Sturm.', b: ['Das Publikum erhob sich und gab ihnen **tosenden Applaus**.', Q.kelso] },
    { w: 'groß', titel: 'häufig, aber locker', text: '„Groß“ steht noch öfter bei „Applaus“ als „tosend“. Aber „groß“ passt zu fast allem: großer Erfolg, großes Problem, große Stadt.', b: ['Das Quartett wurde beim Festival aufgeführt und erhielt **großen Applaus**.', Q.reiser], leicht: ['Das verdient, glaube ich, auch einen **großen Applaus**.', Q.btApplaus] },
    { w: 'frenetisch', titel: 'selten, aber fest', text: '„Frenetisch“ liest man selten. Wenn es vorkommt, dann meist bei Applaus, Beifall oder Jubel.', b: ['Das Publikum spendet **frenetischen Applaus**.', Q.dichter] },
    { w: 'stark', titel: 'selten und locker', text: '„Starker Applaus“ ist richtiges Deutsch, aber kein enges Paar. „Stark“ steht meist bei anderen Wörtern.', b: ['Gekonnt gab sie ihr Vorspielstück preis und erhielt **starken Applaus** dafür.', Q.stark] },
  ],
  zusatz: {
    SekI: 'Die Zahl für „wie fest“ heißt **logDice**. Je höher sie ist, desto enger gehören zwei Wörter zusammen.',
    SekII: 'Die Zahl für die Festigkeit heißt **logDice**. Ihr Höchstwert ist 14. Ein Punkt mehr bedeutet eine etwa doppelt so starke Bindung.',
    LK: 'formel',
  },
}

const AUFGABEN = {
  SekI: [
    {
      id: 'hf-sek1-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Das verdeckte Wort',
      frage: 'In diesen ~Belegen~ fehlt das ~Nomen~. Bei welchem ~Adjektiv~ kannst du es am leichtesten erraten?',
      kwic: [
        { kopf: 'nach „groß“', z: [['… und erhielt großen', 'Applaus', '.', Q.reiser], ['Ein großes', 'Problem', 'waren auch …', Q.stein], ['Dies alles ist ein großer', 'Erfolg', 'für …', Q.btErfolg]] },
        { kopf: 'nach „tosend“', z: [['… und gab ihnen tosenden', 'Applaus', '.', Q.kelso], ['… werden sie mit tosendem', 'Applaus', 'belohnt.', Q.gipfel], ['… bedankte sich … mit tosendem', 'Beifall', '.', Q.beifall]] },
      ],
      opt: [
        { t: 'bei „groß“', w: 'Sammle drei Nomen, die nach „groß“ passen. Geht das leicht, verrät „groß“ dir wenig über das fehlende Wort.' },
        { t: 'bei „tosend“', ok: 1 },
        { t: 'bei beiden gleich gut', letzte: 1, w: 'Sammle zu beiden Adjektiven möglichst viele Nomen. Bei welchem gehen dir schneller die Ideen aus?' },
      ],
      loesung: 'Nach „tosend“ stehen hier Applaus und Beifall. Beides ist richtig geraten. Im ganzen Korpus gibt es nur 11 Nomen, bei denen „tosend“ mindestens 50-mal steht. Bei „groß“ sind es 2.913.',
    },
    {
      id: 'hf-sek1-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Passt zu vielem oder zu wenigem?',
      frage: 'Manche ~Adjektive~ passen zu sehr vielen ~Nomen~. Andere sind Spezialisten: Sie stehen nur bei wenigen. Ordne zu.',
      ziele: ['zu vielen', 'zu wenigen'],
      vorrat: [['neu', 'klein', 'groß', 'alt', 'wichtig', 'schön'], ['blond', 'hitzig', 'strömend', 'tosend', 'schallend', 'lockig']], ziehe: 6,
      hinweis: 'Probier es aus: Findest du fünf ganz verschiedene Dinge, die so sein können?',
      loesung: 'So viele verschiedene Nomen stehen im Korpus mindestens 50-mal bei dem Adjektiv:',
      balken: [['neu', 3144], ['klein', 3047], ['groß', 2913], ['alt', 2807], ['wichtig', 1350], ['schön', 1109], ['blond', 26], ['hitzig', 25], ['strömend', 19], ['tosend', 11], ['schallend', 6], ['lockig', 4]],
    },
    {
      id: 'hf-sek1-b', schritt: 'Üben', typ: 'setzen', kurz: 'Haare auf der Karte',
      frage: 'Setze die drei Paare auf die Karte. Es kommt darauf an, wie sie **zueinander** liegen. Genau treffen musst du nicht.',
      karte: KARTE_HAAR,
      setz: [{ w: 'blond', t: 'blondes Haar', f: 4363, d: 10.1 }, { w: 'lang', t: 'langes Haar', f: 8056, d: 7.9, lage: 'l' }, { w: 'schön', t: 'schönes Haar', f: 1191, d: 5.8 }],
      loesung: '„Langes Haar“ ist am häufigsten, „blondes Haar“ am festesten: „Blond“ beschreibt fast immer Haare oder Menschen mit solchen Haaren. „Schön“ passt zu sehr vielem und liegt deshalb unten.',
    },
    {
      id: 'hf-sek1-c', schritt: 'Üben', typ: 'wahl', mehr: 1, kurz: 'Durch welchen Regen?',
      frage: '„Wir waren sofort nass. Trotzdem liefen wir durch den ______ Regen nach Hause.“ Was passt? Wähle alles, was geht.',
      opt: [{ t: 'starken', ok: 1 }, { t: 'lauten', w: 'Regen kann laut sein, aber „lauter Regen“ ist kein übliches Paar. Im Korpus taucht es nicht auf.' }, { t: 'strömenden', ok: 1 }, { t: 'dicken', w: 'Dick sind die Tropfen, nicht der Regen.' }],
      teil: 'Das passt. Ein Wort fehlt noch.',
      loesung: 'Beide sind richtig. „Starker Regen“ ist häufiger (338 gegen 198 Belege), „strömender Regen“ fester (logDice 9,0 gegen 4,1).',
      belege: [['Die letzten 15 Minuten des Rennens fanden dann bei **strömendem Regen** statt.', Q.rennen], ['Nachts setzt **starker Regen** ein, der Wasserstand des Flusses steigt.', Q.queen]],
    },
    {
      id: 'hf-sek1-w', schritt: 'Anwenden', typ: 'text', kurz: 'Das Ende eines Konzerts',
      frage: 'Wie geht ein tolles Konzert zu Ende? Schreib zwei Sätze. Benutze darin ein festes Paar.',
      platz: 'Als das letzte Lied vorbei war, …',
      anfang: ['Als das letzte Lied vorbei war, ', 'Das Publikum ', 'Die Band kam noch einmal und '],
      muster: 'Als das letzte Lied vorbei war, gab es tosenden Applaus. Die Band kam noch einmal auf die Bühne und spielte eine Zugabe.',
      belege: [['Am Ende gab es **donnernden Applaus** und drei Zugaben.', Q.donner], ['Für diese Darbietung werden sie mit **tosendem Applaus** belohnt.', Q.gipfel]],
      punkte: ['Ich habe zwei Sätze geschrieben.', 'Ein festes Paar ist dabei, zum Beispiel „tosender Applaus“.', 'Mein Text passt zum Ende eines Konzerts.'],
    },
  ],
  SekII: [
    {
      id: 'hf-sek2-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Pause machen, Pause einlegen',
      frage: '„Pause machen“ und „Pause ~einlegen~“ kommen fast gleich oft vor. Trotzdem ist die eine Verbindung viel fester. Sieh dir an, was man sonst noch macht und einlegt. Woran liegt es?',
      tabelle: { k: ['', 'Belege', 'logDice'], z: [['Pause machen', '2.857', '3,1'], ['Pause einlegen', '2.740', '8,1']] },
      tabelle2: { k: ['Verb', 'steht am häufigsten mit'], z: [['machen', 'Gebrauch, Eindruck, Vorschlag, Angabe, Versuch, Erfahrung'], ['einlegen', 'Beschwerde, Berufung, Revision, Einspruch, Widerspruch']] },
      opt: [
        { t: '„Einlegen“ steht deutlich öfter bei „Pause“ als „machen“.', w: 'Vergleiche die Belege in der ersten Tabelle: 2.857 und 2.740.' },
        { t: '„Machen“ steht bei sehr vielen Nomen, „einlegen“ bei wenigen.', ok: 1 },
        { t: '„Pause einlegen“ ist das bessere Deutsch und deshalb fester.', w: 'Der logDice bewertet keine Sprache. Die Zahl sagt nur, wie eng zwei Wörter aneinander hängen.' },
      ],
      loesung: '„Machen“ hat 822 verschiedene Objekte mit mindestens 50 Belegen, „einlegen“ nur 64. „Pause“ ist für „machen“ ein Partner von vielen, für „einlegen“ einer von wenigen. Die anderen Partner von „einlegen“ stammen übrigens meist aus dem Recht.',
      belege: [['Wir **machen** also eine kleine **Pause**.', Q.btPause], ['Verschiedene Grillstellen bieten die Möglichkeit, eine kurze **Pause einzulegen**.', Q.wald]],
    },
    {
      id: 'hf-sek2-a', schritt: 'Üben', typ: 'karte', kurz: 'Das häufigste, das festeste',
      frage: 'Adjektive zu „Problem“. Tippe zwei Punkte an: das **häufigste** Adjektiv und das am **festesten** verbundene.',
      karte: KARTE_PROBLEM, ziel: ['groß', 'technisch'], anzahl: 2,
      hinweis: 'Häufig liest du von links nach rechts ab, fest von unten nach oben.',
      loesung: '„Groß“ ist mit 21.703 Belegen am häufigsten. „Technisch“ ist mit logDice 9,2 am festesten und mit 11.646 Belegen auch noch häufig.',
    },
    {
      id: 'hf-sek2-b', schritt: 'Üben', typ: 'karte', kurz: 'Häufig und fest zugleich',
      frage: 'Wähle alle Adjektive, die häufig **und** fest sind. Als Grenze nehmen wir hier: mehr als 5.000 Belege und ein logDice über 8,5.',
      karte: KARTE_PROBLEM, ziel: ['technisch', 'finanziell', 'gesundheitlich'], grenze: [5000, 8.5],
      hinweis: 'Beide Bedingungen müssen stimmen. Such auf der Achse unten die 5.000 (zwischen 3.000 und 10.000) und links die 8,5.',
      loesung: 'Drei Adjektive liegen rechts oben. „Groß“ und „weiter“ sind häufig genug, aber zu locker gebunden. Die Grenze haben wir selbst festgelegt: Mit einer anderen Grenze kämen andere Wörter heraus.',
    },
    {
      id: 'hf-sek2-c', schritt: 'Üben', typ: 'zuordnen', kurz: 'Welcher Fehler?', breit: 1, milde: 1,
      frage: '„Großer Fehler“ (5.968 Belege, logDice 5,3) oder „~schwerwiegender~ Fehler“ (973 Belege, logDice 8,0)? Welche Verbindung trifft den Ton?',
      ziele: ['großer', 'schwerwiegender'],
      vorrat: [
        ['Nachricht an eine Freundin: „Dir nichts zu sagen, war ein ___ Fehler.“', 'Nach dem Spiel in der Kabine: „Das war ein ___ Fehler von mir.“', 'Am Küchentisch: „Es war ein ___ Fehler, ohne Frühstück loszugehen.“'],
        ['Prüfbericht zu einer Brücke: „Bei der ~Statik~ liegt ein ___ Fehler vor.“', 'Urteil eines Gerichts: „Dem Arzt ist ein ___ Fehler unterlaufen.“', 'Bericht einer Behörde: „Beim Bau der Halle wurde ein ___ Fehler gemacht.“'],
      ], ziehe: 4,
      hinweis: 'Grammatisch geht beides überall. Achte darauf, wer schreibt oder spricht: Ist es ein amtlicher Text oder ein Gespräch unter Freunden?',
      loesung: 'Möglich ist in jedem Satz beides. Den Unterschied zeigt das Korpus: „Schwerwiegend“ stammt zu 35 % aus Urteilen und Gesetzen, „groß“ nur zu etwa 1 %. Deshalb passt „schwerwiegend“ gut in amtliche Texte, „groß“ dagegen fast überall.',
      belege: [['Riker erkennt, dass er einen **großen Fehler** gemacht hat …', Q.riker], ['Ihr fielen **schwerwiegende Fehler** im Plan auf, bevor er ausgeführt wurde.', Q.nort]],
    },
    {
      id: 'hf-sek2-d', schritt: 'Üben', typ: 'karte', kurz: 'Ein Gegenbeispiel finden',
      frage: '~Behauptung~: „Ein hoher logDice heißt, dass das Paar oft vorkommt.“ Tippe einen Punkt an, der das widerlegt.',
      karte: KARTE_APPLAUS, ziel: ['frenetisch', 'donnernd', 'minutenlang', 'begeistert', 'stürmisch'], anzahl: 1, einer: 1,
      falsch: { 'groß': '„Groß“ widerlegt einen anderen Satz, nämlich „Was oft vorkommt, hat einen hohen logDice“. Du brauchst einen Punkt mit hohem logDice.', 'tosend': '„Tosend“ ist fest und häufig, passt also zur Behauptung.', _: 'Such einen Punkt, der weit oben und trotzdem weit links liegt.' },
      loesung: '„Minutenlang“, „frenetisch“, „stürmisch“, „donnernd“ und „begeistert“ liegen weit oben, haben aber nur 105 bis 204 Belege. Ein einziges Gegenbeispiel genügt, um die Behauptung zu widerlegen.',
    },
    {
      id: 'hf-sek2-w', schritt: 'Anwenden', typ: 'text', kurz: 'Hinweis im Lernwörterbuch',
      frage: 'Ein ~Lernwörterbuch~ hat beim Eintrag „Applaus“ Platz für zwei Adjektive. Welche nimmst du auf? Begründe mit **beiden** Werten.',
      karte: KARTE_APPLAUS, lesen: 1, platz: 'Ich nehme … auf, weil …',
      anfang: ['Ich nehme „…“ auf, weil ', 'Das Paar hat … Belege, das heißt, ', 'Sein logDice von … zeigt, dass ', 'Nicht aufnehmen würde ich '],
      muster: 'Ich nehme „tosend“ und „begeistert“ auf. „Tosend“ ist häufig (523 Belege) und am festesten gebunden (logDice 10,8). „Begeistert“ ist mit 204 Belegen seltener, aber ebenfalls fest (7,9), und Lernende können es auch bei anderen Wörtern gebrauchen. „Groß“ lasse ich weg: Es ist zwar am häufigsten (706), aber locker gebunden (2,3), und diese Verbindung kann man sich selbst bilden.',
      punkte: ['Ich habe für beide Adjektive Belegzahl und logDice genannt.', 'Ich habe erklärt, was die Werte bedeuten.', 'Ich habe an die Lernenden gedacht: Was hilft ihnen?'],
    },
  ],
  LK: [
    {
      id: 'hf-lk-e', schritt: 'Entdecken', typ: 'zuordnen', kurz: 'Drei Listen, drei Maße', breit: 1,
      frage: 'Dreimal dieselben Daten zu „Applaus“, dreimal anders sortiert. Welche Liste folgt welchem Maß?',
      listen: [['geben', 'groß', 'bekommen', 'erhalten', 'ernten'], ['tosend', 'frenetisch', 'minutenlang', 'donnernd', 'lang\u00ADanhaltend'], ['tosend', 'ernten', 'bekommen', 'anhaltend', 'spenden']],
      ziele: ['Frequenz', 'logDice', 'Frequenz × logDice'],
      hinweis: 'Frag bei jeder Liste: Wie viele dieser Wörter passen zu fast jedem Nomen, und wie viele sind selten?',
      loesung: 'Liste {0} folgt der Frequenz und bevorzugt Allerweltswörter. Liste {1} folgt dem logDice, dort stehen auch seltene Paare („langanhaltend“: 74 Belege). Liste {2} folgt dem Produkt und verlangt beides zugleich.',
    },
    {
      id: 'hf-lk-a', schritt: 'Üben', typ: 'rechnen', kurz: 'logDice berechnen',
      frage: '„Pause“ und „einlegen“ stehen **2.740**-mal zusammen. Zählt man die Vorkommen beider Wörter einzeln und addiert sie, sind es rund **316.200**. Berechne den logDice auf eine Nachkommastelle.',
      wert: 8.149, tol: 0.06,
      fehler: [[7.149, 'Fast: Im Zähler steht 2 · f(x, y). Du hast den Faktor 2 ausgelassen.'], [12.239, 'Du hast den Zehnerlogarithmus benutzt. Gebraucht wird log₂. Tippe ln(x) : ln(2).'], [9.945, 'Du hast den natürlichen Logarithmus benutzt. Teile ihn noch durch ln(2).'], [-5.85, 'Der Logarithmus stimmt. Es fehlt noch die 14.']],
      hinweis: 'Rechne zuerst den Bruch aus: 5.480 : 316.200 ≈ 0,0173. Für log₂ tippst du ln(0,0173) : ln(2).',
      loesung: '14 + log₂(5.480 / 316.200) ≈ 14 − 5,85 ≈ **8,1**. Die 14 ist der Höchstwert. Man erreicht ihn nur, wenn zwei Wörter ausschließlich gemeinsam vorkommen.',
    },
    {
      id: 'hf-lk-b', schritt: 'Üben', typ: 'wahl', kurz: 'Was drückt den Wert?',
      frage: 'Dieselbe Rechnung für „Pause machen“: 2.857 gemeinsame Vorkommen, beide Wörter einzeln zusammen rund **10.653.000**. Das ergibt einen logDice von 3,1 statt 8,1. Was drückt den Wert?',
      opt: [
        { t: 'Die gemeinsame Frequenz ist kleiner.', w: 'Vergleiche: 2.857 gegen 2.740.' },
        { t: '„Machen“ ist sehr häufig, meist ohne „Pause“.', ok: 1 },
        { t: '„Pause“ kommt bei „machen“ seltener vor als erwartet.', w: 'Der logDice vergleicht nicht mit einem Erwartungswert. Er braucht nur drei Zahlen. Welche davon hat sich stark verändert?' },
      ],
      loesung: 'Der Zähler bleibt fast gleich, der Nenner wächst von 316.200 auf 10.653.000. Ein häufiges Verb wie „machen“ senkt den logDice bei jedem einzelnen Partner.',
    },
    {
      id: 'hf-lk-c', schritt: 'Üben', typ: 'wahl', kurz: 'Warum steht „bekommen“ oben?',
      frage: 'Sortiert man die Partner von „Applaus“ nach Frequenz × logDice, steht „bekommen“ auf Platz 3. Dabei beträgt sein logDice nur 3,5. Warum?',
      tabelle: { k: ['', 'Frequenz', 'logDice', 'Produkt'], z: [['tosend', '523', '10,75', '5.622'], ['ernten', '549', '7,87', '4.321'], ['bekommen', '650', '3,51', '2.282'], ['anhaltend', '263', '7,24', '1.904']] },
      opt: [
        { t: 'Verben sind immer fester gebunden als Adjektive.', w: 'Dann müsste der logDice von „bekommen“ hoch sein. Lies die Tabelle.' },
        { t: 'Die hohe Frequenz gleicht den niedrigen logDice aus.', ok: 1 },
        { t: 'Das Produkt berücksichtigt nur die Frequenz.', w: 'Dann stünde „bekommen“ vor „tosend“.' },
      ],
      loesung: 'In einem Produkt kann ein großer Faktor einen kleinen ausgleichen. Das Spiel „Kollokationen“ rechnet genauso und braucht deshalb zusätzliche Filter: Es lässt Wörter weg, für die die Basis nur ein Partner von sehr vielen ist. So fallen „bekommen“ und „groß“ heraus. Auch „frenetisch“ fehlt dort, weil das Wort insgesamt zu selten ist.',
    },
    {
      id: 'hf-lk-d', schritt: 'Üben', typ: 'wahl', kurz: 'Was logDice übersieht',
      frage: '„~Schütter~“ steht im Korpus 228-mal bei einem Nomen, davon 164-mal bei „Haar“. Trotzdem beträgt der logDice nur 5,5. Was erfasst das Maß hier nicht?',
      opt: [
        { t: 'Dass die Bindung nur in eine Richtung stark ist.', ok: 1 },
        { t: 'Dass „schütter“ ein seltenes Wort ist.', w: '„Frenetisch“ ist auch selten und hat bei „Applaus“ einen logDice von 9,1. Vergleiche, wie oft „Haar“ ohne „schütter“ vorkommt.' },
        { t: 'Dass 164 Belege zu wenig für eine Aussage sind.', w: '„Minutenlanger Applaus“ hat nur 105 Belege und trotzdem einen logDice von 8,7. An der Belegzahl allein liegt es nicht.' },
      ],
      loesung: 'Wer „schütter“ liest, kann „Haar“ erwarten. Wer „Haar“ liest, erwartet nicht „schütter“. Der logDice zählt beide Häufigkeiten in einem Nenner zusammen und gibt nur einen Wert für beide Richtungen aus.',
      belege: [['**Schütteres Haar** ist kein Grund zur Traurigkeit.', Q.schuetter]],
    },
    {
      id: 'hf-lk-w', schritt: 'Anwenden', typ: 'regler', kurz: 'Zwei Zwecke, zwei Sortierungen',
      frage: 'Stell mit dem Regler ein, wie stark Frequenz und logDice zählen. Such eine Einstellung für ein **Lernwörterbuch** und eine für ein **Quiz**. Begründe beide.',
      platz: 'Für das Lernwörterbuch … Für das Quiz …',
      anfang: ['Für das Lernwörterbuch wähle ich ', 'Für das Quiz eignet sich ', 'Ein Nachteil dieser Einstellung ist ', 'Das zeigt sich an „…“: '],
      muster: 'Für das Lernwörterbuch bleibe ich in der Mitte: „Tosend“ und „ernten“ sind häufig und fest, beides lohnt sich zu lernen. Ganz links stünden „geben“ und „groß“, die man schon kennt. Für das Quiz gehe ich etwas weiter zum logDice, damit Allerweltswörter verschwinden und die Antworten eindeutiger werden. Ganz rechts wäre mir zu weit: „Langanhaltend“ hat nur 74 Belege, darauf käme kaum jemand.',
      punkte: ['Ich habe beide Einstellungen mit dem Zweck begründet.', 'Ich habe mindestens ein Beispiel aus der Liste genannt.', 'Ich habe einen Nachteil einer Einstellung benannt.'],
    },
  ],
}

export default {
  bauart: 'lektion',
  station: {
    id: 'haeufig-und-fest',
    orderNo: 6,
    title: 'Häufig und fest',
    ipa: '[ˈhɔɪ̯fɪç ʊnt ˈfɛst]',
    category: 'Korpus',
    beamerConfig: {},
  },
  unterzeile: 'Was macht ein Paar stark?',
  glossar: GLOSSAR,
  merksatz: MERK,
  sehen: { ...SEHEN, karte: KARTE_SEHEN },
  partner: APPLAUS,
  quelle: 'logDice nach Rychlý (2008). Zahlen und Belege: eigenes Wortprofil aus freien deutschsprachigen Korpora.',
  aufgaben: AUFGABEN,
}
