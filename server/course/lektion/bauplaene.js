/**
 * server/course/lektion/bauplaene.js
 *
 * Kursstation „Baupläne“: Wie sind feste Paare gebaut? Wortart und Satzglied
 * werden getrennt und mit Proben bestimmt (planning/Kurs-Umbau-Konzept.md §3,
 * Station ②). Aufbau und Schreibweisen wie in haeufig-und-fest.js und
 * wortpaare.js, zusätzlich
 *   sehen.bauplan   Spalten des Schaubilds; die mittlere trägt immer `mitte`,
 *                   `links` oder `rechts` eines Punkts ist der Partner.
 *
 * Belege: belege_v2.db. Sätze ohne Quelle sind für die Aufgabe geschrieben. Das
 * gesuchte Nomen steht absichtlich mal vor und mal hinter dem Verb, sonst löst
 * man die Aufgaben über die Stellung statt über die Grammatik.
 */

const GLOSSAR = {
  'Entscheidung': 'die Entscheidung, die Entscheidungen: Man wählt zwischen mehreren Möglichkeiten.',
  'Baupläne': 'der Bauplan, die Baupläne: Sie zeigen, wie etwas gebaut ist. Hier: aus welchen Wörtern ein Paar besteht.',
  'Bauplan': 'der Bauplan, die Baupläne: Er zeigt, wie etwas gebaut ist. Hier: aus welchen Wörtern ein Paar besteht.',
  'Nomen': 'das Nomen, die Nomen: Wörter für Menschen, Dinge und Ideen. Man schreibt sie groß: der Hund, die Entscheidung.',
  'Verb': 'das Verb, die Verben: Wörter, die man nach Person und Zeit verändern kann: ich treffe, du triffst, sie traf.',
  'Adjektiv': 'das Adjektiv, die Adjektive: Wörter, die sagen, wie etwas ist: groß, neu, wichtig.',
  'Subjekt': 'das Subjekt, die Subjekte: Man fragt „Wer oder was?“. Das Verb richtet sich nach dem Subjekt: der Hund bellt, die Hunde bellen.',
  'Objekt': 'das Objekt, die Objekte: Man fragt „Wen oder was?“. Das Verb ändert sich nicht, wenn das Objekt in der Mehrzahl steht.',
  'Attribut': 'das Attribut, die Attribute: ein Zusatz, der ein Nomen genauer beschreibt. Es ist nur ein Teil eines Satzglieds.',
  'Satzglied': 'das Satzglied, die Satzglieder: ein Teil des Satzes, den man nur als Ganzes verschieben kann.',
  'Wortart': 'die Wortart, die Wortarten: Nomen, Verb, Adjektiv und andere Gruppen von Wörtern.',
  'Mehrzahl': 'die Mehrzahl (der Plural): mehr als eins: ein Hund, zwei Hunde.',
  'Mehrzahlprobe': 'die Mehrzahlprobe: Man setzt ein Nomen in die Mehrzahl und schaut, ob sich das Verb mit verändert.',
  'Hausmeister': 'der Hausmeister, die Hausmeisterin: Er oder sie passt auf ein Gebäude auf und repariert kleine Dinge.',
  'Teppich': 'der Teppich, die Teppiche: ein großes Stück Stoff, das auf dem Boden liegt.',
  'Frist': 'die Frist, die Fristen: die Zeit, bis zu der etwas fertig sein muss.',
  'Urteil': 'das Urteil, die Urteile: die Entscheidung eines Gerichts oder einer Jury.',
  'Jury': 'die Jury, die Jurys: eine Gruppe, die entscheidet, wer gewinnt.',
  'Förderverein': 'der Förderverein, die Fördervereine: Er hilft einer Schule, zum Beispiel mit Geld.',
  'Valenz': 'die Valenz: die Eigenschaft eines Verbs, eine bestimmte Zahl und Form von Ergänzungen zu verlangen.',
  'Ergänzung': 'die Ergänzung, die Ergänzungen: ein Satzteil, den das Verb verlangt. Auch das Subjekt ist eine Ergänzung.',
  'Angabe': 'die Angabe, die Angaben: ein Satzteil, den man frei dazusetzen kann, oft zu Ort, Zeit oder Grund.',
  'Kopf': 'der Kopf, die Köpfe: das Wort, von dem ein anderes Wort grammatisch abhängt.',
  'Basis': 'die Basis: das Wort in einer Kollokation, von dem man ausgeht: Kritik in „Kritik üben“.',
  'tränkte': 'tränkte, von tränken: einem Tier zu trinken geben.',
}

const Q = {
  beruf: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2018, CC BY',
  jury: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2004, CC BY',
  woche: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2003, CC BY',
  bund: 'Wortschatz-Korpus, Universität Leipzig, Web-Nachrichten 2018, CC BY',
  spiel: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2023, CC BY',
  eltern: 'Deutscher Bundestag, Plenarprotokoll 18/199, 10.11.2016, DL-DE BY 2.0',
  rwe: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2015, CC BY',
  muenchen: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2021, CC BY',
  nachmittag: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2019, CC BY',
}

const SEHEN = {
  stichwort: '~Entscheidung~',
  artikel: 'die',
  naechstes: 'Nächster Bauplan',
  einstieg: {
    SekI: 'Viele feste Paare folgen einem von drei ~Bauplänen~. In der Mitte steht jedes Mal dasselbe ~Nomen~. Achte darauf, welches Wort dazukommt und welche Frage passt.',
    SekII: 'Dasselbe Nomen in drei ~Bauplänen~. Die ~Wortart~ von „Entscheidung“ bleibt immer gleich. Was wechselt, ist die Rolle im Satz.',
    LK: 'Drei ~Baupläne~, ein Nomen. Im ersten hängt der Partner vom Nomen ab, in den beiden anderen hängt das Nomen vom ~Verb~ ab.',
  },
  bauplan: { spalten: ['Adjektiv', 'Nomen', 'Verb'], mitte: 'Entscheidung' },
  punkte: [
    { w: 'eine wichtige Entscheidung', titel: 'Adjektiv und Nomen', links: 'wichtige', rolle: 'Attribut', probe: 'Was für eine?', text: 'Das Adjektiv beschreibt das Nomen genauer. Es steht direkt davor und bildet mit ihm eine Gruppe, die man nur zusammen verschieben kann.', b: ['Eine **wichtige Entscheidung** für Jugendliche ist die Berufswahl.', Q.beruf] },
    { w: 'eine Entscheidung treffen', titel: 'Objekt und Verb', rechts: 'treffen', rolle: 'Objekt', probe: 'Wen oder was?', text: 'Jemand anderes handelt, hier eine Jury. Was trifft sie? Die Entscheidung. Das Nomen ist das Objekt.', b: ['Eine Jury **trifft** die **Entscheidung**.', Q.jury] },
    { w: 'die Entscheidung fällt', titel: 'Subjekt und Verb', rechts: 'fällt', rolle: 'Subjekt', probe: 'Wer oder was?', text: 'Niemand wird genannt, der handelt. Wer oder was fällt? Die Entscheidung. Jetzt ist dasselbe Nomen das Subjekt und braucht ein anderes Verb.', b: ['Die **Entscheidung fällt** kommende Woche.', Q.woche] },
  ],
  zusatz: {
    SekI: 'Wer ein Nomen lernt, braucht also oft zwei Verben: eines für „Jemand tut es“ und eines für „Es passiert“.',
    SekII: 'Im Korpus ist beides häufig: „eine Entscheidung treffen“ mit 37.514 Belegen und „die Entscheidung fällt“ mit 18.459.',
    LK: 'Beim Suchen im Korpus muss man die drei Baupläne trennen. Das Wortprofil zählt deshalb „Entscheidung“ als Objekt von „treffen“ und als Subjekt von „fallen“ einzeln.',
  },
}

const AUFGABEN = {
  SekI: [
    {
      id: 'bp-sek1-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Eine oder mehrere?',
      frage: 'Aus einer Entscheidung werden mehrere. Vergleiche in jeder Zeile die ~Verben~. Was passiert?',
      tabelle2: { k: ['Einzahl', 'Mehrzahl'], z: [['Die Entscheidung fällt heute.', 'Die Entscheidungen fallen heute.'], ['Die Entscheidung trifft Mia.', 'Die Entscheidungen trifft Mia.']] },
      opt: [
        { t: 'Nur ohne Mia ändert sich das Verb.', ok: 1 },
        { t: 'In allen Sätzen ändert sich das Verb.', w: 'Lies die Sätze mit Mia noch einmal. Steht links und rechts wirklich ein anderes Verb?' },
        { t: 'In allen Sätzen bleibt das Verb gleich.', w: 'Lies die beiden Sätze ohne Mia laut. Hörst du den Unterschied beim Verb?' },
      ],
      loesung: 'Das Verb richtet sich nach dem ~Subjekt~. In den Sätzen ohne Mia ist die Entscheidung das Subjekt, also ändert sich das Verb mit. In den anderen ist Mia das Subjekt und die Entscheidung das ~Objekt~. Das ist die **Mehrzahlprobe**. Sie hilft auch dann, wenn das Objekt vorne steht.',
    },
    {
      id: 'bp-sek1-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Welcher Bauplan?', breit: 1,
      frage: 'Die **fetten** Wörter gehören zusammen. Welcher ~Bauplan~ ist es: ein Nomen mit ~Adjektiv~, ein Verb mit ~Objekt~ oder ein Verb mit ~Subjekt~?',
      ziele: ['mit Adjektiv', 'mit Objekt', 'mit Subjekt'],
      vorrat: [
        ['Nach dem Gewitter roch es nach **frischer Luft**.', 'Im **dichten Nebel** sah man kaum die Straße.', 'Im Garten gibt es ein **kleines Haus** für Vögel.', 'Er trägt seit gestern eine **neue Brille**.'],
        ['Den **Tisch** hat heute niemand **gedeckt**.', 'Das **Fenster öffnet** immer Frau Koch.', 'Morgen **backt** Ali einen **Kuchen**.', 'Ein **Lied singen** wir zum Schluss.'],
        ['Nachts **bellt** oft der **Hund** von nebenan.', 'Plötzlich **klingelt** das **Telefon**.', 'Heute **scheint** endlich die **Sonne**.', 'Im Flur **brennt** noch das **Licht**.'],
      ], ziehe: 6,
      hinweis: 'Ist ein Verb dabei? Wenn ja, stell die Frage mit diesem Verb: „Wer oder was …?“ oder „Wen oder was …?“',
      loesung: 'Das ~Subjekt~ muss nicht vorne stehen: „Nachts bellt der Hund.“ Und das ~Objekt~ muss nicht hinten stehen: „Das Fenster öffnet Frau Koch.“ Verlass dich auf die Frage, nicht auf den Platz.',
    },
    {
      id: 'bp-sek1-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Subjekt oder Objekt?', breit: 1,
      frage: 'Ist das **fette** Wort ~Subjekt~ oder ~Objekt~? Mach die ~Mehrzahlprobe~.',
      ziele: ['Subjekt', 'Objekt'],
      vorrat: [
        ['Auf einmal ging das **Licht** aus.', 'Den halben Vormittag schlief das **Baby**.', 'Ganz langsam öffnete sich die **Tür**.', 'In der Pause rollte der **Ball** auf die Straße.'],
        ['Das **Licht** hat meine Schwester ausgemacht.', 'Das **Baby** darf jetzt niemand wecken.', 'Die **Tür** schließt abends der ~Hausmeister~.', 'Den **Ball** hat Jule ins Tor geschossen.'],
      ], ziehe: 6,
      hinweis: 'Setz das fette Wort in die Mehrzahl: „die Lichter“, „die Türen“. Muss sich das Verb mit verändern? Dann ist es das Subjekt.',
      loesung: 'Beispiel: „Auf einmal gingen die Lichter aus.“ Das Verb ändert sich, also Subjekt. „Die Lichter hat meine Schwester ausgemacht.“ Das Verb bleibt „hat“, also Objekt.',
    },
    {
      id: 'bp-sek1-c', schritt: 'Üben', typ: 'finden', kurz: 'Das neue Zimmer',
      frage: 'In diesem Text passen ein paar ~Verben~ nicht zum ~Bauplan~ des Satzes. Tippe sie an.',
      saetze: [
        ['Mein Zimmer ist fertig! Das Bett', 'steht', 'stellt', ' jetzt am Fenster.', 'das Bett steht'],
        ['Auf dem Boden', 'liegt', 'legt', ' ein weicher ~Teppich~.', 'der Teppich liegt'],
        ['Meine Bücher habe ich ins Regal', 'gestellt', 'gestanden', '.', 'die Bücher stellen'],
        ['Die alte Decke hat Papa in den Schrank', 'gelegt', 'gelegen', '.', 'die Decke in den Schrank legen'],
        ['Meinen Teddy habe ich aufs Kissen', 'gesetzt', 'gesessen', '.', 'den Teddy aufs Kissen setzen'],
        ['Neben ihm', 'sitzt', 'setzt', ' schon unsere Katze.', 'die Katze sitzt'],
      ],
      hinweis: 'Frag bei jedem Satz: Tut jemand etwas mit einer Sache? Oder ist die Sache einfach dort?',
      loesung: '**Stellen, legen, setzen** brauchen ein ~Objekt~: Ich stelle die Bücher ins Regal. **Stehen, liegen, sitzen** haben kein Objekt: Das Bett steht am Fenster. Zu jedem Bauplan gehört also ein eigenes Verb.',
    },
    {
      id: 'bp-sek1-w', schritt: 'Anwenden', typ: 'text', kurz: 'Ein Wort, zwei Rollen',
      frage: 'Such dir ein Wort aus: das Licht, die Tür, das Baby oder der Ball. Schreib eine kleine Geschichte aus zwei oder drei Sätzen. Das Wort soll einmal ~Subjekt~ und einmal ~Objekt~ sein.',
      platz: 'Plötzlich …',
      anfang: ['Plötzlich ', 'Da hat meine Mutter ', 'Am Ende '],
      muster: 'Plötzlich ging im ganzen Haus das Licht aus. Mein kleiner Bruder schrie. Nach zehn Minuten hat meine Mutter das Licht wieder angemacht.',
      punkte: ['Mein Wort ist einmal das Subjekt: Wer oder was?', 'Mein Wort ist einmal das Objekt: Wen oder was?', 'Ich habe beides mit der Mehrzahlprobe geprüft.'],
    },
  ],
  SekII: [
    {
      id: 'bp-sek2-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Zwei Sätze, gleicher Anfang',
      frage: 'Beide Belege beginnen mit „Die Entscheidung“. Was ist an diesem Satzteil in den beiden Belegen verschieden?',
      tabelle2: { k: ['Beleg 1', 'Beleg 2'], z: [['Die Entscheidung trifft der Bund.', 'Die Entscheidung fällt erst in der Verlängerung.']] },
      opt: [
        { t: 'Die Wortart: In Beleg 2 ist „Entscheidung“ kein Nomen.', w: 'Beide Male steht ein Artikel davor, beide Male schreibt man es groß. Was spricht also für eine andere Wortart?' },
        { t: 'Nichts: Was am Anfang steht, ist beide Male Subjekt.', w: 'Setz „Entscheidung“ in beiden Belegen in die Mehrzahl. Ändert sich das Verb jedes Mal?' },
        { t: 'Das Satzglied: In Beleg 1 ist es Objekt, in Beleg 2 Subjekt.', ok: 1 },
      ],
      loesung: 'Die ~Mehrzahlprobe~ zeigt es: „Die Entscheidungen **trifft** der Bund“, aber „Die Entscheidungen **fallen** erst in der Verlängerung“. Die ~Wortart~ gehört zum Wort und bleibt. Das ~Satzglied~ ist eine Rolle im Satz und kann wechseln. Wechselt die Rolle, wechselt hier auch der übliche Partner.',
      belege: [['Die **Entscheidung trifft** der Bund.', Q.bund], ['Die **Entscheidung fällt** erst in der Verlängerung.', Q.spiel]],
    },
    {
      id: 'bp-sek2-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Drei Rollen für ein Nomen', breit: 1,
      frage: 'Welche Rolle spielt der **fette** Teil?',
      ziele: ['Subjekt', 'Objekt', 'Attribut'],
      vorrat: [
        ['Am Freitag fällt **die Entscheidung**.', 'Vielen Eltern gefiel **die Entscheidung** nicht.', 'Überrascht hat mich **die Entscheidung** schon.', 'Leicht war **die Entscheidung** für niemanden.'],
        ['**Die Entscheidung** traf er allein.', 'Begrüßt hat **die Entscheidung** niemand.', 'Den Eltern teilte die Schule **die Entscheidung** schriftlich mit.', '**Die Entscheidung** verschob der Rat auf Mai.'],
        ['Der Zeitpunkt **der Entscheidung** ist ungünstig.', 'Die Gründe **für die Entscheidung** kennt keiner.', 'Über die Folgen **der Entscheidung** wird gestritten.', 'Der Weg **zu einer Entscheidung** war lang.'],
      ], ziehe: 6,
      hinweis: 'Verschiebe zuerst: Lässt sich der fette Teil allein an den Satzanfang stellen? Wenn nicht, gehört er zu einem anderen Nomen. Wenn ja, hilft die Mehrzahlprobe.',
      loesung: 'Ein ~Attribut~ ist kein eigenes ~Satzglied~, sondern Teil eines anderen: „der Zeitpunkt der Entscheidung“ lässt sich nur als Ganzes verschieben. Bei ~Subjekt~ und ~Objekt~ hilft die Stellung nicht weiter, „die Entscheidung“ sieht in beiden Rollen gleich aus.',
    },
    {
      id: 'bp-sek2-b', schritt: 'Üben', typ: 'wahl', mehr: 1, kurz: 'Welche Probe hilft?',
      frage: '„Die Entscheidung traf die Jury.“ Beide ~Nomen~ könnten der Form nach ~Subjekt~ sein. Welche Proben zeigen, welches es ist? Wähle alle.',
      opt: [
        { t: 'Mehrzahl: „Die Entscheidungen traf die Jury.“', ok: 1 },
        { t: 'Umstellen: „Die Jury traf die Entscheidung.“', w: 'Nach dem Umstellen stehen dieselben Formen nur an einem anderen Platz. Woran würdest du jetzt das Subjekt erkennen?' },
        { t: 'Ersetzen: „Die Entscheidung traf der Trainer.“', ok: 1 },
        { t: 'Weglassen: „Die Jury traf.“', w: 'Der Rest klingt unvollständig. Zeigt das schon, welches Nomen das Subjekt war?' },
      ],
      teil: 'Das stimmt. Eine Probe fehlt noch.',
      loesung: 'Bei der Mehrzahl bleibt das Verb „traf“, also ist die Entscheidung nicht das Subjekt. Beim Ersetzen hilft ein männliches Nomen, denn nur dort sieht man den Fall: **der** Trainer ist Nominativ, **den** Trainer wäre Akkusativ. Umstellen zeigt nur, was zusammengehört.',
    },
    {
      id: 'bp-sek2-c', schritt: 'Üben', typ: 'finden', kurz: 'Neues aus der Schule',
      frage: 'In dieser Meldung passen einige ~Verben~ nicht zur Rolle ihres ~Nomens~. Tippe sie an.',
      saetze: [
        ['Über das neue Logo', 'fällt', 'trifft', ' die Entscheidung erst im Mai.', 'die Entscheidung fällt'],
        ['Die ~Frist~ für eigene Entwürfe', 'endet', 'setzt', ' am Freitag.', 'die Frist endet'],
        ['Ein erstes ~Urteil~ hat die ~Jury~ schon', 'gefällt', 'gefallen', '.', 'ein Urteil fällen'],
        ['Die Preise für das Sommerfest will der ~Förderverein~', 'senken', 'sinken', '.', 'die Preise senken'],
        ['Die Zahl der Anmeldungen', 'steigt', 'erhöht', ' seit Wochen.', 'die Zahl steigt'],
        ['Auf dem Schulhof', 'entsteht', 'baut', ' gerade eine Kletterwand.', 'eine Kletterwand entsteht'],
      ],
      hinweis: 'Such zu jedem Verb das Subjekt. Kann dieses Subjekt das tun, was das Verb sagt, ohne dass ein Objekt fehlt?',
      loesung: '**Fallen, enden, steigen, entstehen** kommen ohne ~Objekt~ aus. **Fällen, senken, treffen, setzen, erhöhen, bauen** brauchen eines. „Die Zahl erhöht“ wäre unvollständig: Entweder erhöht jemand die Zahl, oder sie erhöht **sich**.',
    },
    {
      id: 'bp-sek2-d', schritt: 'Üben', typ: 'zuordnen', kurz: 'Wer war es?', breit: 1,
      frage: 'Steht im Satz, wer gehandelt hat, oder bleibt es offen?',
      ziele: ['steht im Satz', 'bleibt offen'],
      vorrat: [
        ['Die Schulleitung traf gestern eine Entscheidung.', 'Die Preise hat die Stadt erhöht.', 'Den Vertrag kündigte der Verein.', 'Von der Trainerin wurde das Spiel abgesagt.'],
        ['Gestern fiel eine Entscheidung.', 'Die Preise sind gestiegen.', 'Der Vertrag endete vorzeitig.', 'Das Spiel wurde abgesagt.'],
      ], ziehe: 6,
      hinweis: 'Such nach einer Person oder Gruppe, die etwas tut. Sie muss nicht das Subjekt sein.',
      loesung: 'Wer den ~Bauplan~ wechselt, kann die Handelnden weglassen: „Es fiel eine Entscheidung.“ Das Passiv kann das auch. Das ist nicht falsch, manchmal ist es unwichtig oder unbekannt, wer es war. Beim Lesen lohnt sich aber die Rückfrage: Wer hat entschieden?',
    },
    {
      id: 'bp-sek2-w', schritt: 'Anwenden', typ: 'text', kurz: 'Eine Meldung umbauen',
      frage: 'In der Schülerzeitung steht: „Gestern fiel die Entscheidung, die Mensa zu schließen. Die Preise waren zuletzt gestiegen.“ Schreib die Meldung so um, dass klar wird, **wer** handelt. Erkläre danach in ein oder zwei Sätzen, was sich an der Wirkung ändert.',
      platz: 'Gestern …',
      anfang: ['Gestern hat ', 'In der neuen Fassung ', 'Die erste Fassung wirkt '],
      muster: 'Gestern hat die Stadt die Entscheidung getroffen, die Mensa zu schließen. Der Betreiber hatte zuletzt die Preise erhöht. – In der neuen Fassung sieht man sofort, wer verantwortlich ist und wen man fragen kann. Die erste Fassung klingt, als wäre alles von selbst passiert.',
      punkte: ['In meiner Fassung steht, wer entschieden hat.', 'Ich habe die Verben an den neuen Bauplan angepasst, zum Beispiel „treffen“ statt „fallen“.', 'Ich habe erklärt, wie sich die Wirkung ändert.'],
    },
  ],
  LK: [
    {
      id: 'bp-lk-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Ein Nomen, drei Formen',
      frage: 'Dreimal steht „Entscheidung“ in einer anderen Form. Wovon hängt diese Form ab?',
      tabelle2: { k: ['Form', 'Beleg'], z: [['die Entscheidung', 'Eine Jury trifft die Entscheidung.'], ['dieser Entscheidung', 'Auch müssen ihre Erziehungsberechtigten dieser Entscheidung zustimmen.'], ['mit einer Entscheidung', 'Mit einer Entscheidung rechnet RWE erst 2016.']] },
      opt: [
        { t: 'Vom Nomen: Es wählt die Form, die zu seiner Bedeutung passt.', w: 'Die Bedeutung von „Entscheidung“ ist in allen drei Belegen dieselbe. Welches Wort ist jedes Mal ein anderes?' },
        { t: 'Von der Stellung: Am Satzanfang steht eine andere Form.', w: 'Stell den dritten Beleg um: „RWE rechnet …“. Ändert sich die Form?' },
        { t: 'Vom Verb: Es legt fest, welche Form sein Partner hat.', ok: 1 },
      ],
      loesung: '„Treffen“ verlangt einen Akkusativ, „zustimmen“ einen Dativ, „rechnen“ die Präposition „mit“. Diese Eigenschaft heißt ~Valenz~: Ein Verb legt fest, wie viele ~Ergänzungen~ es hat und welche Form sie haben. Das Nomen hängt also grammatisch vom Verb ab.',
      belege: [['Eine Jury **trifft die Entscheidung**.', Q.jury], ['Auch müssen ihre Erziehungsberechtigten **dieser Entscheidung zustimmen**.', Q.eltern], ['**Mit einer Entscheidung rechnet** RWE erst 2016.', Q.rwe]],
    },
    {
      id: 'bp-lk-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Wie viele Ergänzungen?', breit: 1,
      frage: 'Wie viele ~Ergänzungen~ hat das **fette** Verb? Zähle das ~Subjekt~ mit, freie ~Angaben~ zu Zeit, Ort oder Grund nicht.',
      ziele: ['eine', 'zwei', 'drei'],
      vorrat: [
        ['Am Freitag **fiel** im Rathaus endlich die Entscheidung.', 'Nachts **bellt** der Hund manchmal stundenlang.', 'In der Sonne **schmolz** das Eis sehr schnell.', 'Um Mitternacht **endete** wegen des Feiertags die Frist.'],
        ['Gestern **traf** die Jury im Rathaus ihre Entscheidung.', 'Seit dem Umzug **vermisst** Tom seinen Bruder sehr.', 'Äußerlich **ähnelt** sie ihrer Tante kaum.', 'Nach langem Streit **schlossen** die Nachbarn Frieden.'],
        ['Zum Geburtstag **schenkte** sie ihrem Bruder ein Buch.', 'Vor der Abfahrt **gab** ihm die Trainerin noch einen Rat.', 'Im Bus **erinnerte** mich Nele an den Termin.', 'Aus Vorsicht **verbot** die Schule den Klassen das Baden.'],
      ], ziehe: 6,
      hinweis: 'Streiche alles, was der Satz entbehren kann. Was übrig bleiben muss, damit er vollständig ist, sind die Ergänzungen.',
      loesung: 'Die Länge des Satzes sagt nichts: „Nachts bellt der Hund manchmal stundenlang“ enthält nur eine ~Ergänzung~, nämlich „der Hund“. Auch die Form ist verschieden: „ähneln“ verlangt den Dativ, „erinnern“ den Akkusativ und „an“.',
    },
    {
      id: 'bp-lk-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Ergänzung oder Angabe?', breit: 1,
      frage: 'Verlangt das Verb den **fetten** Teil, oder ist er frei dazugesetzt?',
      ziele: ['Ergänzung', 'Angabe'],
      vorrat: [
        ['Alle warten **auf die Entscheidung**.', 'Die Eltern bestehen **auf einer Erklärung**.', 'Sie denkt schon **an die Ferien**.', 'Das hängt **vom Wetter** ab.', 'Er zweifelt **an dem Ergebnis**.'],
        ['Alle warten **auf dem Flur**.', 'Die Kinder frühstücken **auf dem Balkon**.', 'Sie liest gern **an der Haltestelle**.', 'Er telefoniert **im Treppenhaus**.', 'Wir trainieren **am Abend**.'],
      ], ziehe: 6,
      hinweis: 'Tausch die Präposition aus: „neben dem Flur“, „vor der Haltestelle“. Bleibt der Satz sinnvoll, oder ist die Präposition festgelegt?',
      loesung: 'Bei der ~Ergänzung~ legt das Verb die Präposition fest: „warten **auf**“, „zweifeln **an**“. Bei der ~Angabe~ ist sie frei und hat ihre eigene Bedeutung: auf, neben oder vor dem Balkon. Feste Präpositionen muss man lernen wie Kollokationen.',
    },
    {
      id: 'bp-lk-c', schritt: 'Üben', typ: 'wahl', kurz: 'Fallen und fällen',
      frage: 'Rechts steht jeweils ein Verb, das vom linken abgeleitet ist. Was geschieht dabei mit der ~Valenz~?',
      tabelle2: { k: ['Grundverb', 'Ableitung'], z: [['Das Urteil fiel.', 'Das Gericht fällte das Urteil.'], ['Die Temperatur sank.', 'Der Arzt senkte die Temperatur.'], ['Das Pferd trank.', 'Die Bäuerin ~tränkte~ das Pferd.']] },
      opt: [
        { t: 'Sie steigt: Neu ist die Ergänzung, die den Vorgang auslöst.', ok: 1 },
        { t: 'Sie steigt: Das Subjekt bleibt, und ein neues Objekt kommt hinzu.', w: 'Such das Pferd in beiden Spalten. Welche Rolle hat es links, welche rechts?' },
        { t: 'Sie bleibt gleich: Nur die Reihenfolge der Satzglieder wechselt.', w: 'Zähl die Nomen in jeder Zeile. Sind es links und rechts gleich viele?' },
      ],
      loesung: 'Das alte ~Subjekt~ wird zum Objekt, neues Subjekt ist, wer den Vorgang auslöst. Solche Verben heißen **kausativ**: fällen heißt „fallen machen“, tränken „trinken machen“. Vorsicht im Präsens: In „Das Gericht fällt das Urteil“ und „Das Urteil fällt“ sehen beide Verben gleich aus.',
    },
    {
      id: 'bp-lk-d', schritt: 'Üben', typ: 'zuordnen', kurz: 'Kopf oder abhängig?', breit: 1,
      frage: 'Ist das **fette** Wort der grammatische ~Kopf~ des Paares, oder hängt es vom anderen Wort ab?',
      ziele: ['Kopf', 'abhängig'],
      vorrat: [
        ['Kritik **üben**', 'tosender **Applaus**', 'bitter **enttäuscht**', 'der Hund **bellt**', 'dichter **Nebel**'],
        ['eine **Entscheidung** treffen', '**frische** Luft', '**eng** befreundet', 'die **Frist** endet', '**lauthals** lachen'],
      ], ziehe: 6,
      hinweis: 'Welches Wort bestimmt die Form des anderen? Das Verb verlangt einen Kasus, das Nomen bestimmt die Endung seines Adjektivs.',
      loesung: 'Vergleiche das mit der ~Basis~ aus der Station „Wortpaare“: In „tosender Applaus“ ist die Basis Applaus auch der Kopf. In „Kritik üben“ ist die Basis Kritik dagegen abhängig, der Kopf ist „üben“. Basis fragt nach der Bedeutung, Kopf nach der Grammatik.',
    },
    {
      id: 'bp-lk-w', schritt: 'Anwenden', typ: 'text', kurz: 'Zwei Schlagzeilen vergleichen',
      frage: 'Vergleiche „Das Gericht fällte das Urteil am Nachmittag“ und „Das Urteil fiel am Nachmittag“. Untersuche ~Valenz~, Rolle von „Urteil“ und Wirkung in vier oder fünf Sätzen.',
      platz: 'Im ersten Satz …',
      anfang: ['Im ersten Satz hat das Verb ', 'Das Nomen „Urteil“ ist ', 'Die Zeitangabe „am Nachmittag“ ', 'Auf die Wirkung bezogen '],
      muster: '„Fällen“ hat zwei Ergänzungen, das Subjekt „das Gericht“ und das Akkusativobjekt „das Urteil“. „Fallen“ hat nur eine. „Urteil“ bleibt in beiden Sätzen ein Nomen, wechselt aber vom Objekt zum Subjekt. „Am Nachmittag“ ist beide Male eine freie Angabe und zählt nicht zur Valenz. Der erste Satz stellt das Gericht als Handelnden heraus, der zweite rückt das Ergebnis in den Mittelpunkt und lässt offen, wer geurteilt hat. Für eine Schlagzeile ist das praktisch, für einen genauen Bericht fehlt eine Information.',
      belege: [['Das **Urteil fällte** am Freitagvormittag das Landgericht München II nach 23 Prozesstagen.', Q.muenchen], ['Das **Urteil fiel** am Nachmittag.', Q.nachmittag]],
      punkte: ['Ich habe die Ergänzungen beider Verben richtig gezählt.', 'Ich habe Wortart und Satzglied von „Urteil“ getrennt.', 'Ich habe die Angabe von den Ergänzungen unterschieden.', 'Ich habe die Wirkung beider Sätze verglichen.'],
    },
  ],
}

const KORPUS = 'Zahlen und Belege: eigenes Wortprofil aus freien deutschsprachigen Korpora.'

export default {
  bauart: 'lektion',
  station: {
    id: 'bauplaene',
    orderNo: 8,
    title: 'Baupläne',
    ipa: '[ˈbaʊ̯ˌplɛːnə]',
    category: 'Syntax',
    beamerConfig: {},
  },
  unterzeile: 'Wie sind die Paare gebaut?',
  glossar: GLOSSAR,
  merksatz: {
    SekI: 'Ob ein Nomen Subjekt oder Objekt ist, zeigt nicht der Platz im Satz, sondern die Probe.',
    SekII: 'Die Wortart bleibt, die Rolle wechselt. Und mit der Rolle wechselt oft das passende Verb.',
    LK: 'Das Verb bestimmt, wie viele Ergänzungen es hat und welche Form sie haben.',
  },
  sehen: SEHEN,
  quelle: {
    SekI: KORPUS,
    SekII: `Satzglieder nach Ágel (2017), Übereinstimmung von Subjekt und Verb nach Schütze (2018). ${KORPUS}`,
    LK: `Valenz nach Ágel (2017), Kopf und abhängiges Wort nach Schütze (2018), Basis nach Hausmann (2004). ${KORPUS}`,
  },
  aufgaben: AUFGABEN,
}
