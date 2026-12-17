/**
 * server/course/lektion/wortpaare.js
 *
 * Kursstation „Wortpaare“: freie Verbindung, Kollokation und Redewendung
 * unterscheiden (planning/Kurs-Umbau-Konzept.md §3, Station ①). Aufbau und
 * Schreibweisen wie in haeufig-und-fest.js, zusätzlich
 *   finden   Text aus `saetze`: [davor, übliches Verb, schiefes Verb, danach, Paar].
 *            Je Durchgang wird ausgelost, in welchen Sätzen das schiefe Verb steht.
 *
 * Belege und Zahlen: belege_v2.db und wortprofil_v2.db. Sätze ohne Quelle sind
 * für die Aufgabe geschrieben. Dass die schiefen Verben unüblich sind, ist am
 * Korpus geprüft („Entscheidung gemacht“ 34-mal, „Foto genommen“ 2-mal,
 * „Einspruch gemacht“ nie), ebenso die Erweiterungsprobe im LK.
 */

const GLOSSAR = {
  'Wortpaar': 'das Wortpaar, die Wortpaare: zwei Wörter, die zusammengehören.',
  'ins Gras beißen': 'ins Gras beißen: sterben. Das ist Umgangssprache und klingt nicht höflich.',
  'Nomen': 'das Nomen, die Nomen: Wörter für Menschen, Dinge und Ideen. Man schreibt sie groß: der Brief, die Entscheidung.',
  'Verb': 'das Verb, die Verben: Wörter, die man nach Person und Zeit verändern kann: ich treffe, du triffst, sie traf.',
  'Adjektiv': 'das Adjektiv, die Adjektive: Wörter, die sagen, wie etwas ist: groß, neu, schnell.',
  'Redewendung': 'die Redewendung, die Redewendungen: ein fester Ausdruck, der zusammen etwas anderes bedeutet als die einzelnen Wörter.',
  'Vereinbarung': 'die Vereinbarung, die Vereinbarungen: Zwei oder mehr Menschen legen zusammen etwas fest.',
  'Vorbereitungen': 'die Vorbereitung, die Vorbereitungen: alles, was man vorher tut, damit später etwas klappt.',
  'Absprache': 'die Absprache, die Absprachen: Man bespricht etwas und legt es fest.',
  'Antrag': 'der Antrag, die Anträge: eine offizielle Bitte, meist schriftlich.',
  'Bedingung': 'die Bedingung, die Bedingungen: etwas, das erfüllt sein muss, bevor etwas anderes geht.',
  'Forderung': 'die Forderung, die Forderungen: Man verlangt etwas.',
  'Rücksicht': 'Rücksicht nehmen auf jemanden: so handeln, dass es für andere auch gut ist.',
  'Frieden': 'Frieden schließen: einen Streit beenden.',
  'Vorwurf': 'jemandem einen Vorwurf machen: sagen, dass er oder sie etwas falsch gemacht hat.',
  'Tomaten': 'Tomaten auf den Augen haben: etwas nicht sehen, das alle anderen sehen.',
  'Daumen': 'jemandem die Daumen drücken: jemandem Glück wünschen.',
  'Sand': 'den Kopf in den Sand stecken: ein Problem nicht sehen wollen.',
  'Öl': 'Öl ins Feuer gießen: einen Streit noch schlimmer machen.',
  'Faden': 'den Faden verlieren: beim Sprechen nicht mehr wissen, was man sagen wollte.',
  'Burgführerin': 'die Burgführerin, die Burgführerinnen: Sie zeigt Besuchern die Burg und erklärt alles.',
  'verblasst': 'verblasst: schwach geworden. Hier: Das Verb hat seine eigene Bedeutung fast verloren.',
  'Verdacht': 'Verdacht schöpfen: anfangen zu glauben, dass etwas nicht stimmt.',
  'Anzeige': 'Anzeige erstatten: der Polizei sagen, dass jemand etwas Verbotenes getan hat.',
  'eingefleischt': 'eingefleischt: schon lange so und nicht zu ändern: ein eingefleischter Fan.',
  'schütter': 'schütteres Haar: dünnes Haar, durch das man die Kopfhaut sieht.',
  'Kürzeren': 'den Kürzeren ziehen: verlieren, schlechter wegkommen als andere.',
  'Handtuch': 'das Handtuch werfen: aufgeben.',
  'klein beigeben': 'klein beigeben: nachgeben, obwohl man eigentlich nicht will.',
  'lauthals': 'lauthals: sehr laut.',
  'Einspruch': 'Einspruch erheben: offiziell sagen, dass man nicht einverstanden ist.',
  'Beschluss': 'einen Beschluss fassen: gemeinsam etwas offiziell entscheiden.',
  'in Kauf nehmen': 'etwas in Kauf nehmen: einen Nachteil akzeptieren, weil man etwas anderes will.',
  'logDice': 'der logDice: ein Maß dafür, wie fest zwei Wörter zusammenhängen.',
  'Erweiterungsprobe': 'die Erweiterungsprobe: Man fügt ein Wort hinzu und prüft, ob es noch gutes Deutsch ist.',
}

const Q = {
  brief: 'Wikipedia, „Ein Mann geht seinen Weg“, CC BY-SA 4.0',
  schweden: 'Wikipedia, „Schwedisches Reich“, CC BY-SA 4.0',
  elternNews: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2014, CC BY',
  keller: 'Gottfried Keller, „Die Leute von Seldwyla“, DiBiLit-Korpus, CC BY-SA 4.0',
  menschen: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2023, CC BY',
  nagel: 'Deutscher Bundestag, Plenarprotokoll 17/217, 17.01.2013, DL-DE BY 2.0',
  borga: 'Wikipedia, „Borga (Film)“, CC BY-SA 4.0',
  miteinander: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2021, CC BY',
  winter: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2023, CC BY',
  chanson: 'Wikipedia, „Chanson d’Amour (Film)“, CC BY-SA 4.0',
  kredit: 'Wikipedia, „Kreditantrag“, CC BY-SA 4.0',
  jagd: 'Wikipedia, „Buster und die Polizei“, CC BY-SA 4.0',
  bau: 'Wikipedia, „Dirʿiyya“, CC BY-SA 4.0',
  stau: 'Wortschatz-Korpus, Universität Leipzig, Web-Nachrichten 2017, CC BY',
  plagiat: 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2013, CC BY',
}

const SEHEN = {
  stichwort: '~Wortpaar~',
  artikel: 'das',
  naechstes: 'Nächstes Beispiel',
  einstieg: {
    SekI: 'Viele Wörter kann man frei zusammenstellen. Andere haben einen festen Partner. Drei Beispiele, von **frei** nach **fest**. Zwei Fragen helfen dir: Kann ich ein Wort **austauschen**? Verstehe ich alles **wörtlich**?',
    SekII: 'Drei Verbindungen aus ~Nomen~ und ~Verb~, von **frei** nach **fest**. Zwei Proben unterscheiden sie: Lässt sich ein Wort **austauschen**? Ist das Ganze **wörtlich** zu verstehen?',
    LK: 'Zwei Merkmale ordnen Wortverbindungen: **Festigkeit** (Lässt sich ein Teil austauschen?) und **Idiomatizität** (Weicht die Gesamtbedeutung von der wörtlichen ab?). Beide sind Skalen, keine Schubladen.',
  },
  skala: ['austauschbar', 'wörtlich'],
  punkte: [
    { w: 'einen Brief lesen', titel: 'freie Verbindung', werte: ['ja', 'ja'], text: 'Du kannst beide Wörter austauschen: einen Brief schreiben, einen Brief suchen, ein Buch lesen. Jedes Wort behält seine Bedeutung.', b: ['Martha öffnet den **Brief**, **liest** ihn und erschrickt.', Q.brief] },
    { w: 'eine Entscheidung treffen', titel: 'festes Paar', werte: ['kaum', 'ja'], text: 'Es geht wirklich um eine Entscheidung. Aber das Verb ist festgelegt: „Eine Entscheidung machen“ versteht jeder, es klingt nur nicht üblich.', b: ['Wenn er wichtige **Entscheidungen traf**, hörte er auf die Stände des Landes.', Q.schweden], leicht: ['**Treffen** die alle die falsche **Entscheidung**?', Q.elternNews] },
    { w: 'ins Gras beißen', titel: 'Redewendung', werte: ['nein', 'nein'], text: 'Zusammen heißt es „sterben“. Das steht in keinem der Wörter. Tauscht man eines aus, ist diese Bedeutung weg: Wer in die Wiese beißt, stirbt nicht.', b: ['Oder wollt ihr **ins Gras beißen**?', Q.keller] },
  ],
  zusatz: {
    SekI: 'Das feste Paar in der Mitte heißt in der Sprachwissenschaft **Kollokation**. Um solche Paare geht es in diesem Kurs.',
    SekII: 'Die Verbindung in der Mitte heißt **Kollokation**. Wie ihre zwei Teile heißen und was sie unterscheidet, findest du gleich heraus.',
    LK: 'Spannend sind die Fälle dazwischen. „In Gang setzen“ zum Beispiel ist fester als „eine Entscheidung treffen“ und trotzdem keine Redewendung wie „ins Gras beißen“.',
  },
}

const AUFGABEN = {
  SekI: [
    {
      id: 'wp-sek1-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Vier Sprachen, vier Verben',
      frage: 'So sagt man in vier Sprachen, dass jemand etwas entscheidet. Vergleiche die ~Verben~. Was fällt dir auf?',
      tabelle2: { k: ['So sagt man es', 'Wörtlich übersetzt'], z: [['Deutsch: eine Entscheidung treffen', ''], ['Englisch: make a decision', 'eine Entscheidung machen'], ['Französisch: prendre une décision', 'eine Entscheidung nehmen'], ['Türkisch: karar vermek', 'Entscheidung geben']] },
      opt: [
        { t: 'Jede Sprache hat hier ihr eigenes übliches Verb.', ok: 1 },
        { t: 'Nur das deutsche Verb passt genau zur Bedeutung.', w: 'Trifft man bei einer Entscheidung wirklich jemanden, so wie man Leute trifft? Schau dir das deutsche Verb noch einmal genau an.' },
        { t: 'Alle vier Verben bedeuten eigentlich dasselbe.', w: 'Lies die rechte Spalte: machen, nehmen, geben. Tust du dabei jedes Mal das Gleiche?' },
      ],
      loesung: 'Das ~Nomen~ bedeutet überall dasselbe, das Verb ist jedes Mal ein anderes. Warum es auf Deutsch „treffen“ heißt, kann man nicht ausrechnen. Deshalb lernt man so ein Paar am besten als Ganzes.',
    },
    {
      id: 'wp-sek1-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Treffen oder stellen?',
      frage: 'Welches Verb gehört zu welchem ~Nomen~?',
      ziele: ['treffen', 'stellen'],
      vorrat: [
        ['eine Entscheidung', 'eine Auswahl', 'eine ~Vereinbarung~', '~Vorbereitungen~', 'eine ~Absprache~'],
        ['eine Falle', 'einen ~Antrag~', 'eine ~Bedingung~', 'eine ~Forderung~', 'eine Aufgabe'],
      ], ziehe: 6,
      hinweis: 'Bilde mit jedem Nomen einen Satz: „Wir treffen …“ und „Wir stellen …“. Welcher klingt bekannt?',
      loesung: '„Treffen“ steht bei allem, was man festlegt. „Stellen“ steht bei vielem, worauf andere antworten oder reagieren sollen. Das hilft beim Merken, ist aber keine sichere Regel.',
    },
    {
      id: 'wp-sek1-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Frei, festes Paar oder Redewendung?', breit: 1,
      frage: 'Wie fest gehören die Wörter zusammen? Ordne zu.',
      ziele: ['frei', 'festes Paar', 'Redewendung'],
      vorrat: [
        ['einen Apfel essen', 'ein Buch kaufen', 'das Fenster putzen', 'einen Kuchen essen'],
        ['sich die Zähne putzen', '~Rücksicht~ nehmen', 'Sport treiben', 'den Tisch decken', 'Platz nehmen'],
        ['~Tomaten~ auf den Augen haben', 'jemandem die ~Daumen~ drücken', 'den Kopf in den ~Sand~ stecken', '~Öl~ ins Feuer gießen', 'den ~Faden~ verlieren'],
      ], ziehe: 6,
      hinweis: 'Frag zuerst: Ist es wörtlich gemeint? Wenn nicht, ist es eine Redewendung. Wenn ja: Kannst du das Verb leicht gegen viele andere tauschen?',
      loesung: 'Frei heißt: Beide Wörter lassen sich leicht austauschen. Beim festen Paar ist ein Wort festgelegt, aber man versteht alles wörtlich. Eine Redewendung bedeutet zusammen etwas Neues.',
    },
    {
      id: 'wp-sek1-c', schritt: 'Üben', typ: 'finden', kurz: 'Ein Tag auf der Burg',
      frage: 'In diesem Text klingen ein paar ~Verben~ schief, weil sie nicht zum ~Nomen~ passen. Tippe diese Verben an.',
      saetze: [
        ['Am Morgen habe ich mir schnell die Zähne', 'geputzt', 'gewaschen', '.', 'sich die Zähne putzen'],
        ['Dann haben Ben und ich für alle den Tisch', 'gedeckt', 'gelegt', '.', 'den Tisch decken'],
        ['Vor der Burg hat Mia ein Foto von uns', 'gemacht', 'genommen', '.', 'ein Foto machen'],
        ['Drinnen hat die ~Burgführerin~ einen Vortrag über Ritter', 'gehalten', 'gesagt', '.', 'einen Vortrag halten'],
        ['Auf der steilen Treppe mussten wir auf die Jüngeren Rücksicht', 'nehmen', 'machen', '.', 'Rücksicht nehmen'],
        ['Am Abend mussten wir noch eine Entscheidung', 'treffen', 'tun', ': Nachtwanderung oder Film?', 'eine Entscheidung treffen'],
      ],
      hinweis: 'Lies jeden Satz laut und achte nur auf das Nomen und das Verb.',
      loesung: 'Verstehen würde man alle Sätze. Üblich sind aber nur diese Paare: sich die Zähne putzen, den Tisch decken, ein Foto machen, einen Vortrag halten, Rücksicht nehmen, eine Entscheidung treffen.',
    },
    {
      id: 'wp-sek1-w', schritt: 'Anwenden', typ: 'text', kurz: 'Nach dem Streit',
      frage: 'Zwei aus deiner Klasse haben sich gestritten und vertragen sich wieder. Erzähl davon in zwei oder drei Sätzen. Benutze **zwei** feste Paare, zum Beispiel: jemandem einen ~Vorwurf~ machen, ~Rücksicht~ nehmen, eine ~Vereinbarung~ treffen, ~Frieden~ schließen.',
      platz: 'Nach dem Sportunterricht …',
      anfang: ['Nach dem Sportunterricht hat ', 'Zuerst wollte keiner von beiden ', 'Am Ende haben sie '],
      muster: 'Nach dem Sportunterricht hat Mara Ben einen Vorwurf gemacht: Er hatte ihr nie den Ball gegeben. Zuerst war Ben beleidigt. Am nächsten Tag haben die beiden Frieden geschlossen, und jetzt nimmt er beim Spielen mehr Rücksicht.',
      belege: [['Dort **schließt** Kojo **Frieden** mit seinem Bruder.', Q.borga], ['„Wir haben aufeinander **Rücksicht genommen** und einander geholfen“, sagte Stocker weiter.', Q.miteinander]],
      punkte: ['Ich habe zwei oder drei Sätze geschrieben.', 'Zwei feste Paare sind dabei.', 'Bei beiden Paaren stimmt das Verb.'],
    },
  ],
  SekII: [
    {
      id: 'wp-sek2-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Dreimal „treffen“',
      frage: 'Dreimal steht das Verb „treffen“. Welche Wörter behalten in „eine Entscheidung treffen“ ihre übliche Bedeutung?',
      tabelle2: { k: ['Verbindung', 'Was passiert?'], z: [['nette Menschen treffen', 'Man begegnet ihnen.'], ['eine Entscheidung treffen', 'Man entscheidet etwas.'], ['den Nagel auf den Kopf treffen', 'Man sagt genau das Richtige.']] },
      opt: [
        { t: 'Beide, so wie bei „nette Menschen treffen“.', w: 'Begegnet man einer Entscheidung? Setz ein anderes Wort für „treffen“ ein und prüfe, ob der Sinn noch stimmt.' },
        { t: 'Nur das Nomen, das Verb kaum noch.', ok: 1 },
        { t: 'Keines, so wie bei „den Nagel auf den Kopf treffen“.', w: 'Beim Nagel geht es am Ende weder um Nägel noch um Köpfe. Worum geht es bei „eine Entscheidung treffen“?' },
      ],
      loesung: 'Am Ende hat man eine Entscheidung, aber niemanden getroffen: Das Verb ist ~verblasst~. Das bedeutungstragende Wort heißt **Basis** (Entscheidung): Von ihm geht man aus. Das Wort, das als üblicher Partner dazukommt, heißt **Kollokator** (treffen).',
      belege: [['Man **trifft** hier immer nette **Menschen**.', Q.menschen], ['Das, liebe Kolleginnen und Kollegen, **trifft den Nagel auf den Kopf**.', Q.nagel]],
    },
    {
      id: 'wp-sek2-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Frei, Kollokation oder Redewendung?', breit: 1,
      frage: 'Ordne die Verbindungen ein. Nutze beide Proben: austauschen und wörtlich verstehen.',
      ziele: ['frei', 'Kollokation', 'Redewendung'],
      vorrat: [
        ['einen Bericht lesen', 'ein Fahrrad kaufen', 'einen Zettel suchen', 'eine lange Straße'],
        ['Kritik üben', '~Anzeige~ erstatten', '~Verdacht~ schöpfen', '~eingefleischte~ Fans', '~schütteres~ Haar'],
        ['den ~Kürzeren~ ziehen', 'das ~Handtuch~ werfen', '~klein beigeben~', '~Öl~ ins Feuer gießen'],
      ], ziehe: 6,
      hinweis: 'Geht es am Ende noch um das, was das Nomen sagt? Wenn nicht, ist es eine Redewendung. Wenn ja, versuch das andere Wort zu ersetzen.',
      loesung: 'Bei der Kollokation bleibt ein Teil wörtlich: Wer Anzeige erstattet, macht wirklich eine Anzeige. Nur der Partner ist festgelegt. Wer das Handtuch wirft, braucht dagegen kein Handtuch. „Das Handtuch werfen“ und „Öl ins Feuer gießen“ können auch wörtlich gemeint sein, das entscheidet der Text.',
    },
    {
      id: 'wp-sek2-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Basis oder Kollokator?', breit: 1,
      frage: 'Welche Rolle spielt das **fett** gedruckte Wort?',
      ziele: ['Basis', 'Kollokator'],
      vorrat: [
        ['strömender **Regen**', 'bitter **enttäuscht**', 'eng **befreundet**', '**Kritik** üben', '~lauthals~ **lachen**'],
        ['~Anzeige~ **erstatten**', '**schütteres** Haar', '**tief** schlafen', '~Verdacht~ **schöpfen**', '**schwer** verletzt'],
      ], ziehe: 6,
      hinweis: 'Frag dich: Welches Wort steht zuerst fest, weil es sagt, worum es geht? Das ist die Basis. Das andere kommt als Partner dazu.',
      loesung: 'Die Basis ist oft ein Nomen, aber nicht immer. In „lauthals lachen“ ist es das Verb, in „bitter enttäuscht“ und „eng befreundet“ das Wort, das den Zustand nennt. An der Wortart allein erkennt man die Basis also nicht.',
    },
    {
      id: 'wp-sek2-c', schritt: 'Üben', typ: 'zuordnen', kurz: 'Wörtlich oder übertragen?', breit: 1,
      frage: 'Dieselben Wörter können wörtlich gemeint sein oder als ~Redewendung~. Was gilt hier?',
      ziele: ['wörtlich', 'Redewendung'],
      vorrat: [
        ['Im Zelt bekam ich nachts **kalte Füße**.', 'Beim Nähen habe ich zweimal **den Faden verloren**.', 'Nach der Sauna sprang sie **ins kalte Wasser**.', 'Der Gärtner **stand auf dem Schlauch**, und es kam kein Tropfen mehr.'],
        ['Kurz vor der Prüfung bekam er **kalte Füße** und meldete sich ab.', 'Mitten im Vortrag hat sie **den Faden verloren**.', 'Schon am ersten Arbeitstag sprang er **ins kalte Wasser** und leitete die Sitzung.', 'In Mathe **stand** ich heute völlig **auf dem Schlauch**.'],
      ], ziehe: 6,
      hinweis: 'Stell dir die Szene vor: Gibt es dort wirklich Füße, einen Faden, Wasser oder einen Schlauch?',
      loesung: 'Ob eine Redewendung vorliegt, sieht man oft erst im Satz. Auch im Korpus kommen beide Lesarten vor:',
      belege: [['Damit man im Winter bei Matsch und Schnee keine **kalten Füße** bekommt, sollten die Schuhe gut isoliert sein.', Q.winter], ['Kurz vor seinem Auftritt bekommt er jedoch **kalte Füße** und lässt sein Konzert platzen.', Q.chanson]],
    },
    {
      id: 'wp-sek2-d', schritt: 'Üben', typ: 'finden', kurz: 'Protokoll mit Fehlern',
      frage: 'Das Protokoll der Schülervertretung soll ausgehängt werden. Einige ~Verben~ passen nicht zu ihrem ~Nomen~. Tippe sie an.',
      saetze: [
        ['Die 10b hat einen ~Antrag~ auf längere Pausen', 'gestellt', 'gegeben', '.', 'einen Antrag stellen'],
        ['Mehrere Mitglieder haben an dem Vorschlag Kritik', 'geübt', 'getan', '.', 'Kritik üben'],
        ['Zwei Klassen haben gegen die Abstimmung ~Einspruch~', 'erhoben', 'gemacht', '.', 'Einspruch erheben'],
        ['Danach hat der Schulsprecher eine kurze Rede', 'gehalten', 'gesagt', '.', 'eine Rede halten'],
        ['Am Ende wurde ein ~Beschluss~', 'gefasst', 'genommen', '.', 'einen Beschluss fassen'],
        ['Die Schulleitung will Maßnahmen gegen den Lärm', 'ergreifen', 'greifen', '.', 'Maßnahmen ergreifen'],
      ],
      hinweis: 'Such zu jedem Verb das Nomen, das dazugehört, und sprich nur dieses Paar.',
      loesung: 'Üblich sind: einen Antrag stellen, Kritik üben, Einspruch erheben, eine Rede halten, einen Beschluss fassen, Maßnahmen ergreifen. Alle diese Paare klingen förmlich. Im Gespräch würde man oft einfach „beantragen“, „kritisieren“ oder „beschließen“ sagen.',
    },
    {
      id: 'wp-sek2-w', schritt: 'Anwenden', typ: 'text', kurz: 'Warum nicht „machen“?',
      frage: 'Jemand lernt Deutsch und fragt dich: „Warum sagt ihr ‚eine Entscheidung **treffen**‘ und nicht ‚**machen**‘?“ Antworte in drei oder vier Sätzen. Gib auch einen Tipp zum Lernen.',
      platz: 'Das liegt daran, dass …',
      anfang: ['Das liegt daran, dass ', 'In anderen Sprachen ', 'Mein Tipp: '],
      muster: 'Eine Entscheidung „machen“ wäre verständlich, aber es ist im Deutschen nicht üblich. Welches Verb zu einem Nomen gehört, folgt keiner sicheren Regel, sondern hat sich eingebürgert. Im Englischen sagt man „make“, im Französischen „prendre“, also „nehmen“. Mein Tipp: Lern nicht nur „die Entscheidung“, sondern gleich das ganze Paar „eine Entscheidung treffen“.',
      punkte: ['Ich habe erklärt, dass „treffen“ üblich ist und sich nicht aus der Bedeutung ergibt.', 'Ich habe ein weiteres Beispiel oder einen Vergleich genannt.', 'Mein Tipp sagt, dass man beide Wörter zusammen lernen soll.'],
    },
  ],
  LK: [
    {
      id: 'wp-lk-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'In Gang setzen, kommen, sein',
      frage: 'Dreimal „in Gang“, dreimal ein anderes Verb. Was leistet das Verb in diesen Sätzen?',
      tabelle2: { k: ['Verb', 'Beleg'], z: [['setzen', 'Der Kreditantrag setzt in Kreditinstituten einen Kreditprozess in Gang.'], ['kommen', 'Es dauert etwa 12 Minuten, bis die Jagd in Gang kommt.'], ['sein', 'Die Bauarbeiten sind in vollem Gang …']] },
      opt: [
        { t: 'Es trägt die Hauptbedeutung, „in Gang“ ergänzt sie nur.', w: 'Streich „in Gang“ aus allen drei Sätzen. Was geht verloren?' },
        { t: 'Es zeigt, ob etwas ausgelöst wird, beginnt oder andauert.', ok: 1 },
        { t: 'Es ist reine Stilsache, die drei Verben sind austauschbar.', w: 'Setz „kommt“ in den ersten Satz ein. Wer oder was löst dann noch etwas aus?' },
      ],
      loesung: 'Der Inhalt steckt in „in Gang“. Das Verb fügt hinzu, wie der Vorgang verläuft. Verben mit dieser Aufgabe heißen **Funktionsverben**, die ganze Verbindung heißt **Funktionsverbgefüge**. Viele Fachleute zählen sie zu den Kollokationen, als besonders regelmäßige Gruppe.',
      belege: [['Der Kreditantrag **setzt** in Kreditinstituten einen Kreditprozess **in Gang**.', Q.kredit], ['Es dauert etwa 12 Minuten, bis die Jagd **in Gang kommt**.', Q.jagd], ['Die Bauarbeiten **sind in vollem Gang** und weit fortgeschritten, die Eröffnung soll 2027 erfolgen.', Q.bau]],
    },
    {
      id: 'wp-lk-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Auslösen, beginnen, andauern', breit: 1,
      frage: 'Bestimme die Aktionsart: Löst jemand etwas aus, beginnt etwas oder dauert es an?',
      ziele: ['auslösen', 'beginnen', 'andauern'],
      vorrat: [
        ['etwas in Bewegung setzen', 'etwas zur Diskussion stellen', 'jemanden in Verlegenheit bringen', 'etwas zur Sprache bringen'],
        ['in Vergessenheit geraten', 'in Kraft treten', 'in Schwierigkeiten geraten', 'ins Rollen kommen'],
        ['in Kraft sein', 'zur Diskussion stehen', 'zur Verfügung stehen', 'in Betrieb sein'],
      ], ziehe: 6,
      hinweis: 'Zwei Fragen genügen: Braucht der Satz jemanden oder etwas, das den Vorgang verursacht? Wenn nicht: Ändert sich gerade etwas, oder bleibt es, wie es ist?',
      loesung: 'Die Fachwörter dafür sind **kausativ** (auslösen), **inchoativ** (beginnen) und **durativ** (andauern). Oft gibt es ganze Reihen: zur Diskussion stellen, zur Diskussion stehen.',
    },
    {
      id: 'wp-lk-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Passt ein Adjektiv dazwischen?', breit: 1,
      frage: '~Erweiterungsprobe~: Lässt sich direkt vor das ~Nomen~ ein ~Adjektiv~ setzen, ohne dass die Verbindung zerbricht?',
      ziele: ['erweiterbar', 'nicht erweiterbar'],
      vorrat: [
        ['Kritik üben', 'eine Entscheidung treffen', 'Hilfe leisten', 'Einfluss nehmen', 'einen ~Antrag~ stellen'],
        ['etwas ~in Kauf nehmen~', 'etwas zur Sprache bringen', 'in Kraft treten', 'etwas unter Beweis stellen', 'etwas in Betracht ziehen'],
      ], ziehe: 6,
      hinweis: 'Probier „groß“, „neu“, „schnell“ oder „scharf“ direkt vor dem Nomen aus.',
      loesung: '„Scharfe Kritik üben“ und „wichtige Entscheidungen treffen“ sind üblich, „in neue Kraft treten“ ist es nicht. Je weniger sich das Nomen ausbauen lässt, desto enger ist es mit dem Verb verwachsen. Auch hier gibt es Übergänge: „Zur öffentlichen Diskussion stellen“ ist im Korpus selten, kommt aber vor.',
    },
    {
      id: 'wp-lk-c', schritt: 'Üben', typ: 'wahl', mehr: 1, kurz: 'Ersetzen durch ein Verb',
      frage: '„Kritik üben“ heißt ungefähr „kritisieren“. Bei welchen Verbindungen klappt der Ersatz durch das Verb in Klammern **nicht**? Wähle alle.',
      opt: [
        { t: 'in Erwägung ziehen (erwägen)', w: 'Vergleiche: „Sie zieht einen Umzug in Erwägung“ und „Sie erwägt einen Umzug“. Was ändert sich am Inhalt?' },
        { t: 'in Kauf nehmen (kaufen)', ok: 1 },
        { t: 'Hilfe leisten (helfen)', w: 'Vergleiche: „Er leistete Hilfe“ und „Er half“. Was ändert sich am Inhalt?' },
        { t: 'in Kraft treten (kräftigen)', ok: 1 },
      ],
      teil: 'Das stimmt. Eine Verbindung fehlt noch.',
      loesung: 'Viele Funktionsverbgefüge haben ein Verb, das fast dasselbe sagt. Wer aber etwas in Kauf nimmt, kauft nichts, und ein Gesetz, das in Kraft tritt, kräftigt niemanden. Hier hat sich die Bedeutung vom Nomen entfernt, ein Schritt in Richtung Redewendung.',
    },
    {
      id: 'wp-lk-d', schritt: 'Üben', typ: 'wahl', kurz: 'Zwei Fachleute, zwei Urteile',
      frage: '„Großes Problem“ hat 21.703 Belege und einen ~logDice~ von 7,1. Dieses Maß gibt an, wie eng zwei Wörter zusammenhängen, höchstens 14. Zwei Fachleute kennen diese Zahlen. Die eine nennt das Paar eine Kollokation, der andere eine freie Verbindung. Wie ist das möglich?',
      opt: [
        { t: 'Sie verwenden verschiedene Begriffe von Kollokation.', ok: 1 },
        { t: 'Einer von beiden hat die Zahlen falsch gelesen.', w: 'Beide lesen richtig. Überleg, wonach sie entscheiden: Zählt nur, was im Korpus zusammen vorkommt, oder auch, was die Wörter bedeuten?' },
        { t: 'Das Korpus ist für ein sicheres Urteil zu klein.', w: 'Bei 21.703 Belegen fehlt es nicht an Daten. Würde der andere bei 50.000 Belegen anders urteilen?' },
      ],
      loesung: 'Der **empirische** Begriff richtet sich danach, wie oft Wörter gemeinsam vorkommen. Der **basisbezogene** Begriff nach Hausmann verlangt einen Kollokator, den man nicht vorhersagen kann. „Groß“ ist leicht vorherzusagen. Das Spiel „Kollokationen“ folgt dem empirischen Begriff: Es rechnet mit Häufigkeit und logDice.',
    },
    {
      id: 'wp-lk-w', schritt: 'Anwenden', typ: 'text', kurz: 'Ein Grenzfall: in Kauf nehmen',
      frage: 'Freie Verbindung, Kollokation, Funktionsverbgefüge oder Redewendung? Ordne „~in Kauf nehmen~“ ein und begründe mit mindestens **zwei** Proben.',
      platz: '„In Kauf nehmen“ ordne ich … ein, weil …',
      anfang: ['„In Kauf nehmen“ ordne ich ', 'Die Erweiterungsprobe zeigt, dass ', 'Ersetzt man die Verbindung durch „kaufen“, ', 'Gegen diese Einordnung spricht, dass '],
      muster: '„In Kauf nehmen“ liegt zwischen Funktionsverbgefüge und Redewendung. Gebaut ist es wie ein Funktionsverbgefüge, nämlich aus Präposition, Nomen und einem verblassten Verb. Die Erweiterungsprobe scheitert: „In großen Kauf nehmen“ sagt niemand, die Verbindung ist also sehr fest. Auch der Ersatz durch „kaufen“ misslingt, denn gemeint ist „einen Nachteil hinnehmen“. Weil die Bedeutung nicht mehr aus „Kauf“ folgt, rücke ich es näher an die Redewendung. Eine freie Verbindung ist es sicher nicht.',
      belege: [['Autofahrer müssen Staus und langwierige Umleitungen **in Kauf nehmen**.', Q.stau], ['Doch wie macht man das, ein Plagiat nicht beabsichtigen, aber billigend **in Kauf nehmen**?', Q.plagiat]],
      punkte: ['Ich habe mich festgelegt oder den Grenzfall klar benannt.', 'Ich habe zwei Proben durchgeführt und ihr Ergebnis genannt.', 'Ich habe Form und Bedeutung getrennt betrachtet.'],
    },
  ],
}

const KORPUS = 'Zahlen und Belege: eigenes Wortprofil aus freien deutschsprachigen Korpora.'

export default {
  bauart: 'lektion',
  station: {
    id: 'wortpaare',
    orderNo: 7,
    title: 'Wortpaare',
    ipa: '[ˈvɔʁtˌpaːʁə]',
    category: 'Lexikologie',
    beamerConfig: {},
  },
  unterzeile: 'Welche Wörter gehören zusammen?',
  glossar: GLOSSAR,
  merksatz: {
    SekI: 'Feste Paare lernt man am besten zusammen: nicht „Entscheidung“, sondern „eine Entscheidung treffen“.',
    SekII: 'Die Basis sagt, worum es geht. Der Kollokator ist ihr üblicher Partner.',
    LK: 'Zwischen frei und fest gibt es Übergänge. Proben zeigen, wo eine Verbindung steht.',
  },
  sehen: SEHEN,
  quelle: {
    SekI: KORPUS,
    SekII: `Basis und Kollokator nach Hausmann (2004). ${KORPUS}`,
    LK: `Kollokationsbegriffe nach Hausmann (2004) und Malloggi (2021), Funktionsverbgefüge und Aktionsarten nach Ágel u. a. (2024). ${KORPUS}`,
  },
  aufgaben: AUFGABEN,
}
