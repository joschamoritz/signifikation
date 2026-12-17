/**
 * server/course/lektion/im-korpus.js
 *
 * Kursstation „Im Korpus“: Woher kommen die Zahlen, und wie weit tragen sie?
 * (planning/Kurs-Umbau-Konzept.md §3, Station ④.) Sek I: Textsorten prägen den
 * Befund. Sek II: Grundform, Satzbau und relative Häufigkeit. LK: Geltung,
 * kleine Zahlen, fehlende Belege. Aufbau und Schreibweisen wie in
 * haeufig-und-fest.js, zusätzlich
 *   sehen.anteile   Balken „Woraus besteht das Korpus?“; `n` in Mio. Sätzen,
 *                   n = 0 steht für eine Textsorte, die ganz fehlt.
 *   rechnen.formel  eigener Bruch statt der logDice-Formel, dazu `label`.
 *   finden.was      was gesucht wird [Einzahl, Mehrzahl], wenn es keine Verben
 *                   sind; `zeilen` setzt jeden Satz und darunter, mit
 *                   diesem Vorspann, das antippbare Wort in eine eigene Zeile.
 *
 * Zahlen (ausgezählt am 17.12.2026 in belege_v2.db, 141.731.248 Sätze):
 *   Wikipedia 51,08 Mio. · Nachrichten (deu_news, deu_newscrawl) 33,04 ·
 *   Parlament (Bundestag, Reichstag, pol_reden) 23,60 · Schulbücher (gei_digital)
 *   20,21 · Literatur und ältere Sachtexte 11,40 · Gesetze, Wikibooks,
 *   Wikivoyage 2,39. Treffer je Textsorte sind Sätze, in denen die beiden Wörter
 *   direkt nebeneinanderstehen (alle üblichen Verbformen); die Belege ohne
 *   diesen Zusatz stammen aus dem Wortprofil und zählen nach Grundform und
 *   Satzbau.
 *
 * Sätze ohne Quelle in den Vorräten sek1-a, sek1-b, sek2-a und sek2-b stehen
 * wörtlich im Korpus, alle übrigen sind für die Aufgabe geschrieben.
 */

const GLOSSAR = {
  'Korpus': 'das Korpus, die Korpora: eine große Sammlung von Texten, die ein Computer durchsuchen kann.',
  'Korpora': 'die Korpora: Mehrzahl von „das Korpus“. Sammlungen von Texten, die ein Computer durchsuchen kann.',
  'Textsorte': 'die Textsorte, die Textsorten: eine Art von Text, zum Beispiel Nachricht, Schulbuch oder Chat.',
  'Beleg': 'der Beleg, die Belege: ein echter Satz aus dem Korpus, in dem ein Wort oder Paar vorkommt.',
  'Treffer': 'der Treffer, die Treffer: eine Stelle, die der Computer beim Suchen findet.',
  'Wikipedia': 'die Wikipedia: ein Lexikon im Internet, an dem viele Menschen mitschreiben.',
  'Nachrichten': 'die Nachrichten: Texte aus Zeitungen und von Nachrichtenseiten.',
  'Parlament': 'das Parlament, die Parlamente: Dort sprechen gewählte Politikerinnen und Politiker über Gesetze.',
  'Alte Schulbücher': 'das Schulbuch, die Schulbücher: ein Buch für den Unterricht. Diese hier sind über hundert Jahre alt.',
  'Schulbuch': 'das Schulbuch, die Schulbücher: ein Buch für den Unterricht.',
  'Gespräche': 'das Gespräch, die Gespräche: Menschen reden miteinander.',
  'Antrag': 'der Antrag, die Anträge: Man bittet schriftlich um etwas. Im Parlament stimmt man darüber ab.',
  'errungen': 'errungen, von erringen, errang: nach einem Kampf bekommen. Ein altes, feierliches Wort.',
  'Landmann': 'der Landmann: altes Wort für Bauer.',
  'bildlich': 'bildlich: Das Wort ist nicht wörtlich gemeint, es steht für etwas anderes.',
  'Grundform': 'die Grundform, die Grundformen: die Form im Wörterbuch. „Fiel“ hat die Grundform „fallen“.',
  'Satzbau': 'der Satzbau: wie die Wörter in einem Satz zusammengehören.',
  'Objekt': 'das Objekt, die Objekte: Man fragt „Wen oder was?“: Sie schießt ein Tor.',
  'Wortfolge': 'die Wortfolge, die Wortfolgen: Wörter, die genau so hintereinanderstehen.',
  'relativen Häufigkeit': 'die relative Häufigkeit: Treffer im Verhältnis zur Größe der Sammlung.',
  'Stichprobe': 'die Stichprobe, die Stichproben: ein kleiner Teil, der für ein größeres Ganzes untersucht wird.',
  'überzogen': 'überzogen: Die Aussage behauptet mehr, als die Daten zeigen.',
  'logDice': 'der logDice: ein Maß dafür, wie fest zwei Wörter zusammenhängen.',
}

const Q = {
  lennon: 'Wikipedia, „Aaron Lennon“, CC BY-SA 4.0',
  froh: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2005, CC BY',
  antrag: 'Deutscher Bundestag, Plenarprotokoll 18/17, 20.02.2014, DL-DE BY 2.0',
  griechen: 'Geschichtliches Lehrbuch für höhere Mädchenschulen, 1909, GEI-Digital',
  geschrieben: 'Beispielsatz dieser Station, kein Beleg',
  bund: 'Deutscher Bundestag, Plenarprotokoll 18/161, 17.03.2016, DL-DE BY 2.0',
  spanien: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2016, CC BY',
  zaehne: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2018, CC BY',
  platz: 'Deutscher Bundestag, Plenarprotokoll 11/67, 10.03.1988, DL-DE BY 2.0',
  realien: 'Anschaulich-ausführliches Realienbuch, 1900, GEI-Digital',
}

const SEHEN = {
  stichwort: '~Korpus~',
  artikel: 'das',
  naechstes: 'Nächste Textsorte',
  einstieg: {
    SekI: 'Alle Zahlen in dieser App kommen aus einer großen Textsammlung, dem ~Korpus~. Es hat 141,7 Millionen Sätze. Schau dir an, aus welchen Texten sie stammen und welche Paare dort oft stehen.',
    SekII: 'Hinter jeder Zahl in dieser App stehen Texte, zusammen 141,7 Millionen Sätze. Jede ~Textsorte~ bringt ihre eigenen Themen und damit ihre eigenen Wortpaare mit.',
    LK: 'Das ~Korpus~ dieser App umfasst 141,7 Millionen Sätze. Achte darauf, wie ungleich die ~Textsorten~ verteilt sind: Davon hängt ab, wofür ein Befund gelten kann.',
  },
  anteile: { titel: 'Millionen Sätze', rest: 'Dazu kommen 13,8 Millionen Sätze aus Literatur, älteren Sachtexten, Gesetzen und anderen Quellen.' },
  punkte: [
    { w: 'Wikipedia', n: 51.1, paar: 'ein Tor erzielen', titel: 'mehr als ein Drittel der Sätze', text: 'Viele Artikel handeln von Sportlerinnen und Sportlern. Deshalb steht dort über 18.000-mal, dass jemand Tore erzielt.', b: ['Er kam auf 14 Ligaeinsätze, in denen er zwei **Tore erzielte**.', Q.lennon] },
    { w: 'Nachrichten', n: 33, paar: 'einen Sieg einfahren', titel: 'Zeitungen und Nachrichtenseiten', text: 'Sie berichten über Sport, Politik und Unfälle. Hier fahren Mannschaften einen Sieg ein. Das ist ein modernes, lockeres Paar.', b: ['Ich bin froh, dass wir diesen **Sieg eingefahren** haben.', Q.froh] },
    { w: 'Parlament', n: 23.6, paar: 'einen Antrag ablehnen', titel: 'Reden aus Bundestag, Reichstag und Politik', text: 'Was im Parlament gesagt wird, schreibt jemand mit. Neun von zehn Treffern für „Antrag ablehnen“ kommen von dort.', b: ['Deshalb werden wir Ihren **Antrag ablehnen**.', Q.antrag] },
    { w: 'Alte Schulbücher', n: 20.2, paar: 'einen Sieg erringen', titel: 'gedruckt zwischen 1830 und 1921', text: 'Sie erzählen gern von Königen und Schlachten. Deshalb wird hier ständig ein Sieg ~errungen~. Heute klingt das feierlich.', b: ['Die Griechen hatten einen glänzenden **Sieg errungen**.', Q.griechen] },
    { w: 'Gespräche und Chats', n: 0, paar: 'einen Radiergummi ausleihen', titel: 'sie fehlen ganz', text: 'So redet man jeden Tag in der Schule. Im Korpus gibt es dafür keinen einzigen Treffer, denn solche Gespräche sind nicht darin.', b: ['Kannst du mir kurz deinen **Radiergummi ausleihen**?', Q.geschrieben] },
  ],
  zusatz: {
    SekI: 'Darum lohnt sich bei jeder Zahl die Frage: Aus welchen Texten kommt sie?',
    SekII: 'Damit ein Programm in diesen Sätzen Paare findet, bestimmt es zu jedem Wort die ~Grundform~ und danach den ~Satzbau~. Das geschieht automatisch und geht deshalb manchmal schief.',
    LK: 'Ein verkleinertes Abbild „des Deutschen“ ist kein Korpus. Niemand weiß, aus welchen Anteilen die gesamte Sprache besteht, also lässt sich auch keine genaue ~Stichprobe~ davon ziehen.',
  },
}

const AUFGABEN = {
  SekI: [
    {
      id: 'ik-sek1-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Zwei Paare, zwei Textsorten',
      frage: 'Ein Tor **erzielen** oder ein Tor **schießen**? Die Tabelle zeigt, wie oft beide Paare vorkommen. Was kannst du ablesen?',
      tabelle: { k: ['Textsorte', 'Tor erzielen', 'Tor schießen'], z: [['Nachrichten', '3.009', '2.987'], ['Wikipedia', '18.437', '3.477']] },
      opt: [
        { t: 'Nur in Wikipedia liegt „erzielen“ weit vorn.', ok: 1 },
        { t: '„Erzielen“ ist überall viel häufiger als „schießen“.', w: 'Das stimmt für eine der beiden Zeilen. Vergleiche die Zahlen in der Zeile „Nachrichten“.' },
        { t: 'In den Nachrichten geht es fast nie um Tore.', w: 'Zähl die beiden Zahlen bei den Nachrichten zusammen. Ist das „fast nie“?' },
      ],
      loesung: 'In den Nachrichten sind beide Paare gleich üblich. In Wikipedia steht in vielen Artikeln über Fußballer ein Satz wie „In 18 Spielen erzielte er 11 Tore.“ Wer nur die Summe ansieht, hält „erzielen“ für das normale Wort. Die ~Textsorte~ erklärt den Vorsprung.',
    },
    {
      id: 'ik-sek1-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Woher kommt der Satz?', breit: 1,
      frage: 'Diese Sätze stehen wirklich im ~Korpus~. Aus welcher ~Textsorte~ kommen sie?',
      ziele: ['Parlament', 'Nachrichten', 'altes Schulbuch'],
      vorrat: [
        ['Damit ist der Antrag abgelehnt.', 'Ich bitte die Kolleginnen und Kollegen, sich an die Redezeit zu halten.', 'Wir können mit der Abstimmung erst beginnen, wenn Sie Platz genommen haben.', 'Das ist ein Grund zur Freude, liebe Kolleginnen und Kollegen.'],
        ['Blau-Weiß Mintard hat den ersten Landesliga-Sieg eingefahren.', 'Die Polizei schätzt den Schaden auf eine halbe Million Mark.', 'In Oberkärnten fiel Schnee bis in die Täler.', 'Der Spreepark ist täglich von 10 bis 19 Uhr geöffnet.'],
        ['Ein ~Landmann~ sattelte sein Pferd, um in die Stadt zu reiten.', 'Nach drei Stunden hatte Friedrich den Sieg ~errungen~.', 'Der König beeilte sich, nach Strelitz zurückzukehren.', 'Die wilde Schlacht tobte den ganzen Tag, aber am Abend war noch kein Sieg ~errungen~.'],
      ], ziehe: 6,
      hinweis: 'Frag dich: Wer spricht hier zu wem? Geht es um etwas, das gerade passiert ist, oder wird von früher erzählt?',
      loesung: 'Im ~Parlament~ spricht jemand andere an und stimmt ab. ~Nachrichten~ nennen Ort, Zeit und Ergebnis. Die alten Schulbücher erzählen von Königen und Bauern. Jede ~Textsorte~ hat also ihre Themen, und die Themen bringen ihre Wortpaare mit.',
    },
    {
      id: 'ik-sek1-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Wessen Hausaufgaben?', breit: 1,
      frage: '„Hausaufgaben machen“ klingt nach Schule. Geht es in diesen Sätzen wirklich darum, oder ist es ~bildlich~ gemeint?',
      ziele: ['Schule', 'bildlich'],
      vorrat: [
        ['Mein Kind macht seine Hausaufgaben nicht.', 'In Spanien müssen Schüler richtig viele Hausaufgaben machen.', 'Einige Schüler saßen in Uniform auf dem Asphalt und machten ihre Hausaufgaben.', 'Die Jugendlichen kommen nach der Schule, essen gemeinsam, machen Hausaufgaben und spielen.'],
        ['Wir als Bund haben unsere Hausaufgaben gemacht.', 'Zumindest hat der ehemalige Bundesligist seine Hausaufgaben gemacht.', 'Dennoch müssen auch die Politiker ihre Hausaufgaben machen und mehr in Infrastruktur investieren.', 'Eine Fusion solle erst dann vorangetrieben werden, wenn beide Unternehmen ihre Hausaufgaben gemacht hätten.'],
      ], ziehe: 6,
      hinweis: 'Schau, wer die Hausaufgaben macht. Sitzt diese Person oder Gruppe wirklich mit Heft und Stift da?',
      loesung: 'Bildlich heißt „seine Hausaufgaben machen“: sich gut vorbereiten, seine Pflicht tun. Mehr als die Hälfte der Treffer kommt aus dem ~Parlament~. Das Korpus zeigt also vor allem, wie Politikerinnen und Politiker das Paar verwenden, und kaum, wie du es verwendest.',
      belege: [['Wir als Bund haben unsere **Hausaufgaben gemacht**.', Q.bund], ['In Spanien müssen Schüler richtig viele **Hausaufgaben machen**.', Q.spanien]],
    },
    {
      id: 'ik-sek1-c', schritt: 'Üben', typ: 'wahl', kurz: 'Warum so selten?',
      frage: 'Fast alle putzen sich jeden Tag die Zähne. Trotzdem hat „Zähne putzen“ im ganzen ~Korpus~ nur 453 ~Belege~. Woran liegt das?',
      opt: [
        { t: 'In solchen Texten schreibt kaum jemand darüber.', ok: 1 },
        { t: 'Die meisten Leute sagen dafür etwas anderes.', w: 'Überlege, was du selbst sagst. Fällt dir ein anderes Verb ein, das üblicher ist?' },
        { t: 'Das Korpus hat viel zu wenige Sätze dafür.', w: 'Stell dir doppelt so viele Politikreden und Sportartikel vor. Ginge es darin oft ums Zähneputzen?' },
        { t: 'Die beiden Wörter passen nicht gut zusammen.', w: 'Sag „Zähne …“ und lass jemanden ergänzen. Welches Verb kommt sofort?' },
      ],
      loesung: 'Was alle jeden Tag tun, ist keine Nachricht. Das Paar ist trotzdem fest: Sein ~logDice~ liegt bei 7,1. **Selten im Korpus heißt nicht selten im Leben.**',
      belege: [['Deshalb lautet die Devise: Mindestens zweimal am Tag **Zähne putzen**.', Q.zaehne]],
    },
    {
      id: 'ik-sek1-w', schritt: 'Anwenden', typ: 'text', kurz: 'Dein eigenes Korpus',
      frage: 'Du willst wissen, mit welchen Wörtern deine Klasse im Chat etwas lobt. Erkläre, warum das ~Korpus~ dieser App dafür nicht reicht. Beschreibe dann, welche Texte du sammeln würdest.',
      platz: 'Das Korpus dieser App …',
      anfang: ['Das Korpus dieser App enthält vor allem ', 'Ich würde ', 'Vorher müsste ich '],
      muster: 'Das Korpus dieser App enthält vor allem Wikipedia, Nachrichten, Reden aus dem Parlament und alte Schulbücher. Chats sind nicht dabei, also kann es nicht zeigen, wie wir dort etwas loben. Ich würde Nachrichten aus unserem Klassenchat sammeln, und zwar von möglichst vielen aus der Klasse. Vorher müsste ich alle um Erlaubnis fragen und die Namen löschen.',
      punkte: ['Ich habe gesagt, welche Texte im Korpus der App stecken oder fehlen.', 'Ich habe Texte genannt, die zu meiner Frage passen.', 'Ich habe an mehrere Personen gedacht, nicht nur an eine.', 'Ich habe an die Erlaubnis gedacht, denn Chats sind privat.'],
    },
  ],
  SekII: [
    {
      id: 'ik-sek2-e', schritt: 'Entdecken', typ: 'wahl', mehr: 1, kurz: 'Was die Suche übersieht',
      frage: 'Ein einfaches Programm sucht nur die ~Wortfolge~ „Antrag abgelehnt“. Welche dieser Sätze übersieht es, obwohl ein Antrag abgelehnt wird? Wähle alle.',
      opt: [
        { t: 'Deshalb lehnen wir den Antrag ab.', ok: 1 },
        { t: 'Damit ist der Antrag abgelehnt.', w: 'In „Damit ist der Antrag abgelehnt“ stehen beide Wörter genau so nebeneinander. Das findet auch das einfache Programm.' },
        { t: 'Warum haben Sie unseren Antrag damals eigentlich abgelehnt?', ok: 1 },
        { t: 'Mit großer Mehrheit ist dieser Antrag abgelehnt.', w: 'Lies das Ende von „Mit großer Mehrheit ist dieser Antrag abgelehnt“ noch einmal. Muss das Programm dafür mehr können, als Wörter zu vergleichen?' },
      ],
      teil: 'Das stimmt. Ein Satz fehlt noch.',
      loesung: 'Die ~Wortfolge~ hat nur 2.836 Treffer. Wer nach der ~Grundform~ „ablehnen“ sucht und den ~Satzbau~ beachtet, bekommt für „einen Antrag ablehnen“ 31.913 Belege. Beides ist nötig: „lehnen … ab“ sieht anders aus als „abgelehnt“, und zwischen den Partnern kann viel stehen.',
    },
    {
      id: 'ik-sek2-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Zählt das mit?', breit: 1,
      frage: 'Gesucht ist das Paar „ein Tor schießen“ mit „Tor“ als ~Objekt~. Zählt der Satz als ~Treffer~?',
      ziele: ['zählt', 'zählt nicht'],
      vorrat: [
        ['Deutschland spielt schön und schießt viele Tore.', 'Er schoss bei 7 Einsätzen ein Tor.', 'Wir haben gut verteidigt und schöne Tore geschossen.', 'Er schoss in seiner ersten NHL-Saison 38 Tore.'],
        ['Den Freistoß schoss Lemke am Tor vorbei.', 'Er führte Regie, er dirigierte, er schoss aufs Tor.', 'Aus acht Metern schießt er links ins Tor.', 'Nürnberg gelang die Führung, ohne selbst aufs Tor geschossen zu haben.'],
      ], ziehe: 6,
      hinweis: 'Frag mit dem Verb: „Wen oder was schießt er?“ Ist die Antwort das Tor, oder ist das Tor nur die Richtung?',
      loesung: 'In „aufs Tor schießen“ ist das Tor das Ziel, geschossen wird der Ball. Beide Wörter stehen im selben Satz, sogar nebeneinander, bilden aber ein anderes Paar. Deshalb zählt das Wortprofil nach ~Satzbau~ getrennt: 16.712 Belege mit „Tor“ als ~Objekt~, 632 mit einer Präposition.',
    },
    {
      id: 'ik-sek2-b', schritt: 'Üben', typ: 'finden', kurz: 'Grundformen prüfen', zeilen: 'Grundform:', was: ['eine falsche Grundform', 'falsche Grundformen'],
      frage: 'Ein Programm hat zu jedem **fetten** Wort eine ~Grundform~ bestimmt. Einige sind falsch. Tippe sie an.',
      saetze: [
        ['Wie viel Bäume sind dafür **gefällt** worden?', 'fällen', 'gefallen', '', 'Jemand hat die Bäume gefällt'],
        ['Ich habe einen Beruf, der mir **gefällt**.', 'gefallen', 'fällen', '', 'Der Beruf gefällt mir'],
        ['Eine Entscheidung darüber **fiel** nicht.', 'fallen', 'fällen', '', 'Eine Entscheidung fällt'],
        ['Das Urteil wird am heutigen Mittwoch **gefällt**.', 'fällen', 'fallen', '', 'Jemand fällt das Urteil'],
        ['Ich sag mal, das hat mir **gefallen**.', 'gefallen', 'fallen', '', 'Das gefällt mir'],
        ['Bundesweit **fiel** nur halb soviel Regen wie sonst üblich.', 'fallen', 'gefallen', '', 'Der Regen fällt'],
      ],
      hinweis: 'Setz das Verb ins Präsens und frag, wer etwas tut: Fällt jemand etwas, fällt etwas von selbst, oder gefällt es jemandem?',
      loesung: '**Fallen, fällen** und **gefallen** teilen sich mehrere Formen: „gefällt“ kann zu fällen oder gefallen gehören, „gefallen“ zu fallen oder gefallen. Das Programm muss aus dem Satz schließen, was gemeint ist. Geht das schief, landet ein Baum beim falschen Verb, und in der Rangliste steht ein Paar, das niemand verwendet.',
    },
    {
      id: 'ik-sek2-c', schritt: 'Üben', typ: 'rechnen', kurz: 'Wo ist es üblicher?',
      frage: '„Platz nehmen“ hat in Wikipedia mehr Treffer als im Parlament. Aber die Sammlungen sind verschieden groß. Wie viele Treffer **pro Million Sätze** sind es im Parlament? Runde auf eine Stelle nach dem Komma.',
      tabelle: { k: ['Textsorte', 'Treffer', 'Millionen Sätze'], z: [['Wikipedia', '1.407', '51,1'], ['Parlament', '1.320', '23,6']] },
      formel: ['relative Häufigkeit', 'Treffer', 'Millionen Sätze'],
      label: 'Treffer pro Million',
      wert: 55.9, tol: 0.2,
      fehler: [[27.5, 'Das ist der Wert für Wikipedia. Nimm jetzt beide Zahlen aus der Zeile „Parlament“.'], [25.8, 'Die Treffer stammen aus dem Parlament, die Satzzahl aus Wikipedia. Beide Zahlen müssen aus derselben Zeile kommen.']],
      hinweis: 'Teile die Treffer im Parlament durch die Millionen Sätze im Parlament. Ein Taschenrechner ist erlaubt.',
      loesung: '1.320 geteilt durch 23,6 ergibt 55,9. In Wikipedia sind es nur 27,5 pro Million. Nach der Trefferzahl liegt Wikipedia vorn, nach der ~relativen Häufigkeit~ ist das Paar im Parlament doppelt so üblich. Verschieden große Sammlungen darf man nur relativ vergleichen.',
      belege: [['Wir können mit der Abstimmung erst beginnen, wenn Sie **Platz genommen** haben.', Q.platz]],
    },
    {
      id: 'ik-sek2-d', schritt: 'Üben', typ: 'zuordnen', kurz: 'Was prüfst du zuerst?', breit: 1,
      frage: 'Ein Ergebnis wundert dich. Was würdest du zuerst nachprüfen?',
      ziele: ['Textsorte', 'Grundform', 'Satzbau'],
      vorrat: [
        ['„Einen Sieg erringen“ liegt weit vor „einen Sieg einfahren“.', '„Hausaufgaben machen“ scheint vor allem Ministerien zu betreffen.', '„Zähne putzen“ ist seltener als „einen Antrag ablehnen“.', '„Ein Tor erzielen“ steht dreimal so oft da wie „ein Tor schießen“.'],
        ['Bei „fallen“ steht ein Satz über Bäume, die jemand gefällt hat.', 'Bei „fällen“ taucht auf: „Das gefällt mir.“', 'Bei „Preis“ und „Preisen“ stehen zwei getrennte Einträge.', 'Bei „gefallen“ findest du: „Das Glas ist mir aus der Hand gefallen.“'],
        ['Bei „ein Tor schießen“ zählt mit: „Er schoss am Tor vorbei.“', 'Bei „eine Entscheidung treffen“ zählt mit: „Die Entscheidung trifft die Firma hart.“', 'Bei „einen Brief schreiben“ zählt mit: „Sie schrieb mir von dem Brief.“', 'Bei „Platz nehmen“ zählt mit: „Auf dem Platz nahm er den Ball an.“'],
      ], ziehe: 6,
      hinweis: 'Stammen die Sätze aus besonderen Texten? Ist ein Wort dem falschen Eintrag zugeordnet? Oder gehören die Wörter im Satz gar nicht so zusammen?',
      loesung: 'Bei der ~Textsorte~ stimmt die Zählung, sie sagt nur etwas über diese Texte. Bei ~Grundform~ und ~Satzbau~ hat das Programm einen Satz falsch einsortiert. Den Unterschied erkennst du nur, wenn du die ~Belege~ liest und nicht bloß die Zahl.',
    },
    {
      id: 'ik-sek2-w', schritt: 'Anwenden', typ: 'text', kurz: 'Stimmt das so?',
      frage: 'Jemand schreibt: „Im Korpus steht ‚ein Tor erzielen‘ dreimal so oft wie ‚ein Tor schießen‘. Also sagt man auf dem Fußballplatz eher ‚erzielen‘.“ Nimm in vier bis fünf Sätzen Stellung.',
      tabelle: { k: ['Textsorte', 'Tor erzielen', 'Tor schießen'], z: [['Nachrichten', '3.009', '2.987'], ['Wikipedia', '18.437', '3.477']] },
      platz: 'Die Zahl stimmt, aber …',
      anfang: ['Die Zahl stimmt, aber ', 'Der Vorsprung entsteht ', 'Auf dem Fußballplatz ', 'Um das zu prüfen, '],
      muster: 'Die Zahl stimmt, aber der Schluss ist falsch. Der Vorsprung entsteht fast nur in Wikipedia, wo viele Artikel über Fußballer fast gleich formuliert sind. In den Nachrichten sind beide Paare gleich häufig. Auf dem Fußballplatz wird locker gesprochen, und solche Gespräche fehlen im Korpus. Um das zu prüfen, bräuchte man Aufnahmen von Spielen oder Training.',
      punkte: ['Ich habe die Textsorten verglichen, nicht nur die Summe.', 'Ich habe zwischen den Texten im Korpus und dem Sprechen auf dem Platz unterschieden.', 'Ich habe gesagt, welche Daten für die Behauptung nötig wären.'],
    },
  ],
  LK: [
    {
      id: 'ik-lk-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Ein Einbruch um 1920',
      frage: 'Die Tabelle zeigt für „einen Sieg erringen“ die Treffer **pro Million Sätze**. Nach 1920 bricht der Wert ein. Was erklärt den Einbruch am besten?',
      tabelle: { k: ['Jahrzehnt', 'alle Texte', 'ohne Schulbücher'], z: [['1890er', '89', '14'], ['1900er', '65', '11'], ['1910er', '59', '23'], ['1920er', '10', '10']] },
      opt: [
        { t: 'Ab 1920 enthält das Korpus kaum noch Schulbücher.', ok: 1 },
        { t: 'Nach dem verlorenen Krieg mied man das Wort „Sieg“.', w: 'Das wäre denkbar. Dann müsste der Wert aber auch ohne Schulbücher deutlich unter den von 1900 fallen. Tut er das?' },
        { t: 'Für die 1920er gibt es insgesamt weniger Sätze.', w: 'Die Tabelle gibt Treffer pro Million Sätze an. Welche Rolle spielt die Gesamtzahl dann noch?' },
        { t: 'Man sagte jetzt lieber „einen Sieg einfahren“.', w: 'Dazu steht nichts in der Tabelle. Was müsste man zählen, um das zu behaupten?' },
      ],
      loesung: 'In den 1910er Jahren stammen 74 % der Sätze aus Schulbüchern, in den 1920ern fast keiner mehr. Mit ihnen verschwinden die Schlachten und Könige. Ohne Schulbücher liegt der Wert um 1900 bei 11 und in den 1920ern bei 10. Der Einbruch zeigt also zuerst eine andere Mischung der Quellen und keinen Sprachwandel.',
      belege: [['Nach drei Stunden hatte Friedrich den **Sieg errungen**.', Q.realien]],
    },
    {
      id: 'ik-lk-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Gedeckt oder überzogen?', breit: 1,
      frage: 'Welche Aussagen sind durch die Tabelle gedeckt, welche sind ~überzogen~?',
      tabelle: { k: ['Treffer', 'Sinn machen', 'Sinn ergeben'], z: [['Nachrichten', '2.700', '651'], ['Parlament', '2.207', '129'], ['Wikipedia', '121', '341']] },
      ziele: ['gedeckt', 'überzogen'],
      vorrat: [
        ['In Wikipedia steht „Sinn ergeben“ öfter als „Sinn machen“.', 'Im Parlament überwiegt „Sinn machen“ deutlich.', 'Welches Paar häufiger ist, hängt hier von der Textsorte ab.', 'Auch in den Nachrichten kommt „Sinn ergeben“ vor.'],
        ['Die meisten Deutschen sagen „Sinn machen“.', '„Sinn ergeben“ stirbt aus.', '„Sinn machen“ ist falsches Deutsch.', 'Wer gebildet ist, schreibt „Sinn ergeben“.'],
      ], ziehe: 6,
      hinweis: 'Prüfe jede Aussage: Spricht sie über diese Texte oder über alle Menschen, über die Zukunft oder darüber, was richtig ist?',
      loesung: 'Gedeckt ist, was über **diese Texte** spricht. Überzogen sind Schlüsse auf alle Sprechenden, auf eine Entwicklung oder auf eine Norm. Lüdeling und Walter (2009) formulieren es streng: Aus dem Vorkommen im Korpus folgt nicht, dass etwas grammatisch richtig ist. Das muss ein anderes Verfahren klären.',
    },
    {
      id: 'ik-lk-b', schritt: 'Üben', typ: 'wahl', mehr: 1, kurz: 'Um die Hälfte häufiger?',
      frage: 'Eine Schlagzeile behauptet: „Politik erringt 50 Prozent mehr Siege!“ Grundlage sind die Treffer für „einen Sieg erringen“ in politischen Reden. Welche Einwände treffen zu? Wähle alle.',
      tabelle: { k: ['Jahrzehnt', 'Treffer', 'Millionen Sätze'], z: [['1990er', '6', '2,13'], ['2000er', '9', '2,74']] },
      opt: [
        { t: 'Bei so wenigen Treffern kann der Unterschied Zufall sein.', ok: 1 },
        { t: 'Die Sammlung der 2000er ist größer als die der 1990er.', ok: 1 },
        { t: 'Bei so kleinen Zahlen muss man den logDice nehmen.', w: 'Der logDice misst, wie fest zwei Wörter zusammenhängen. Werden aus wenigen Treffern dadurch mehr?' },
        { t: 'Aus 6 und 9 Treffern ergeben sich gar nicht 50 Prozent.', w: 'Rechne nach: 9 geteilt durch 6. Das Problem liegt an anderer Stelle.' },
      ],
      teil: 'Das stimmt. Ein Einwand fehlt noch.',
      loesung: 'Pro Million Sätze sind es 2,8 und 3,3 Treffer. Aus 50 Prozent werden so 17. Und auch dieser Rest trägt nichts: Schon zwei oder drei zufällige Sätze mehr oder weniger würden das Ergebnis umdrehen. Kleine Fallzahlen taugen als Anlass zum Nachsehen, nicht als Trend.',
    },
    {
      id: 'ik-lk-c', schritt: 'Üben', typ: 'wahl', kurz: 'Null Treffer',
      frage: 'In 359 von 141,7 Millionen Sätzen steht „Radiergummi“, aber „einen Radiergummi ausleihen“ kommt kein einziges Mal vor. Was darf man daraus schließen?',
      opt: [
        { t: 'Das Paar kommt in diesen Texten nicht vor, mehr nicht.', ok: 1 },
        { t: 'Das Paar ist im Deutschen nicht üblich, man meidet es.', w: 'Wer spricht über das Ausleihen von Radiergummis, und wo? Sind solche Gespräche Teil des Korpus?' },
        { t: 'Das Paar ist grammatisch falsch, sonst gäbe es Belege.', w: 'Bilde den Satz „Ich leihe mir einen Radiergummi aus“. Verstößt er gegen eine Regel?' },
        { t: 'Das Korpus ist fehlerhaft, denn jeder kennt das Paar.', w: 'Die Zählung kann stimmen und trotzdem wenig über den Alltag sagen. Woran liegt das?' },
      ],
      loesung: 'Aus dem **Nichtvorkommen** folgt nach Lüdeling und Walter (2009) nichts über Verwendung oder Grammatikalität, denn geschlossen werden darf zunächst nur auf das untersuchte Korpus. Dazu kommt eine technische Grenze: Das Wortprofil nimmt ein Paar erst ab drei Belegen auf. Was dort fehlt, kann also auch ein- oder zweimal vorkommen.',
    },
    {
      id: 'ik-lk-d', schritt: 'Üben', typ: 'zuordnen', kurz: 'Was ist hier schiefgegangen?', breit: 1,
      frage: 'So könnte es in einer automatischen Auswertung stehen. Auf welcher Ebene liegt das Problem?',
      ziele: ['Grundform', 'Satzbau', 'Bedeutung'],
      vorrat: [
        ['„Das Urteil wird heute gefällt“ zählt für „gefallen“.', '„Ich habe ihn gemocht“ zählt für ein Verb „gemochen“.', '„Er hat sich gewunden“ zählt für „wundern“.', '„Wir flogen zurück“ zählt für „fliegen“ und für „flogen“.'],
        ['„Er schoss aufs Tor“ zählt für „ein Tor schießen“.', '„Die Entscheidung trifft die Firma hart“ zählt für „eine Entscheidung treffen“.', '„Den Hund beißt der Mann“ zählt für „der Hund beißt“.', '„Das Kind der Nachbarin lacht“ zählt für „die Nachbarin lacht“.'],
        ['Bei „Läufer“ stehen „trainieren“ und „schlagen“ (Schach) in einer Liste.', 'Bei „Tor“ stehen „schießen“ und „verriegeln“ in einer Liste.', 'Bei „Hausaufgaben“ stehen Schüler und Ministerien in einer Liste.', 'Bei „Bank“ stehen „überfallen“ und „streichen“ in einer Liste.'],
      ], ziehe: 6,
      hinweis: 'Ist das Wort dem falschen Eintrag zugeordnet, die Beziehung im Satz falsch bestimmt, oder sind zwei Lesarten desselben Wortes vermischt?',
      loesung: 'Bei Grundform und ~Satzbau~ hat das Programm falsch analysiert. Bei der Bedeutung ist die Analyse richtig, sie unterscheidet nur die Lesarten nicht: „Tor“ bleibt ein Eintrag, ob im Stadion oder an der Burg. Dieses Wortprofil bestimmt Grundform, Wortart und Satzbau. Lesarten trennen musst du selbst, indem du die Belege liest.',
    },
    {
      id: 'ik-lk-w', schritt: 'Anwenden', typ: 'text', kurz: 'Eine Untersuchung planen',
      frage: 'Forschungsfrage: Verwenden Jugendliche heute eher „Sinn machen“ oder „Sinn ergeben“? Skizziere in fünf bis sechs Sätzen eine Korpusuntersuchung. Nenne die Texte, den Suchweg und zwei Grenzen.',
      platz: 'Ich brauche ein Korpus …',
      anfang: ['Ich brauche ein Korpus aus ', 'Gesucht wird nach ', 'Verglichen wird ', 'Eine Grenze ist ', 'Außerdem '],
      muster: 'Ich brauche ein Korpus aus aktuellen Texten von Jugendlichen, zum Beispiel Chats, Foreneinträge und Schülerzeitungen, jeweils mit Einwilligung und ohne Namen. Gesucht wird nach der Grundform beider Verben mit „Sinn“ als Objekt, damit auch „Das macht für mich keinen Sinn“ gefunden wird. Verglichen wird das Verhältnis der beiden Paare, getrennt nach Textsorte und pro Million Sätze. Eine Stichprobe der Treffer lese ich selbst nach, um Analysefehler zu finden. Eine Grenze ist, dass Chats nicht zeigen, wie Jugendliche sprechen. Außerdem gilt das Ergebnis nur für die Gruppen, die ihre Texte hergegeben haben, und sagt nichts darüber, welches Paar richtig ist.',
      punkte: ['Meine Texte passen zur Frage: Jugendliche, heute.', 'Ich suche nach Grundform und Satzbau, nicht nur nach einer Wortfolge.', 'Ich vergleiche relative Häufigkeiten oder Verhältnisse.', 'Ich nenne zwei Grenzen, die sich aus meinen Texten oder meiner Methode ergeben.'],
    },
  ],
}

const KORPUS = 'Zahlen und Belege: eigenes Wortprofil aus freien deutschsprachigen Korpora.'
const NACHBARN = 'Treffer je Textsorte und Jahrzehnt: Sätze, in denen beide Wörter direkt nebeneinanderstehen.'

export default {
  bauart: 'lektion',
  station: {
    id: 'im-korpus',
    orderNo: 9,
    title: 'Im Korpus',
    ipa: '[ɪm ˈkɔʁpʊs]',
    category: 'Korpus',
    beamerConfig: {},
  },
  unterzeile: 'Woher wissen wir das?',
  glossar: GLOSSAR,
  merksatz: {
    SekI: 'Ein Korpus zeigt, wie in seinen Texten geschrieben wird. Was dort fehlt, kann im Leben trotzdem häufig sein.',
    SekII: 'Vor jeder Zahl stehen drei Fragen: Welche Texte? Welche Grundform? Welcher Satzbau?',
    LK: 'Ein Korpusbefund gilt zuerst für das Korpus. Wer mehr behauptet, muss es begründen.',
  },
  sehen: SEHEN,
  quelle: {
    SekI: `${KORPUS} ${NACHBARN}`,
    SekII: `Absolute und relative Häufigkeit nach Lüdeling/Walter (2009). ${KORPUS} ${NACHBARN}`,
    LK: `Geltung von Korpusbefunden und Stichprobe nach Lüdeling/Walter (2009). ${KORPUS} ${NACHBARN}`,
  },
  aufgaben: AUFGABEN,
}
