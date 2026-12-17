/**
 * server/course/worksheet/station-4.js
 *
 * Content-Modell des begleitenden Arbeitsblatts zu Station ④ „Texte, die zählen“
 * (Korpus verstehen). Begleitet die digitale Station (Fachwissen + eigene
 * Aufgaben), dupliziert sie nicht.
 * Quelle: planning/Kurs-Station-4-Korpus.md, planning/Kurs-Konzept-Progression.md.
 *
 * Owner (Konzept-Progression §2): ④ besitzt die logDice-**Mechanik** (Kookkurrenz,
 * Formel, Skala 14) sowie die Korpus-Grundbegriffe (Beleg, Konkordanz, Textsorte,
 * Lemmatisierung, POS/Annotation) und die Methodenkritik (Korpus-Bias,
 * Repräsentativität, Annotationsfehler). Hier erst wird die Formel entfaltet –
 * ①–③ nutzen logDice nur als Black Box. Die Pipeline verklammert ② (Wortart) und
 * ③ (Dependenz): sie bestimmen, WAS gezählt wird.
 *
 * Belege: korpus-pipeline(-schnupper) (eigene Pipeline), luedeling-walter-2009,
 * bubenhofer-2015, steyer-2000.
 *
 * Block-Typen (render.js): wissen · merke · pipeline · datablick · aufgaben ·
 * transfer. Inline-Markup: **fett**, *kursiv*, [^n] (Fußnote → belege-Reihenfolge).
 */

const DaZ = {
  title: 'Texte, die zählen',
  sub: 'DaZ / Sprachförderung · Was ein Korpus ist – und wie der Computer darin sucht',
  belege: ['korpus-pipeline-schnupper'],
  blocks: [
    {
      type: 'wissen', label: 'Wissen · Was ist ein Korpus?',
      paras: [
        'Ein **Korpus** ist eine sehr große Sammlung von **echten Texten** – aus Zeitungen, Büchern und Reden.[^1] Ein Computer sucht darin, welche Wörter oft **zusammen** vorkommen.',
        'Ein einzelnes Beispiel aus dem Korpus heißt **Beleg** – ein echter Satz, in dem das Wort steht.',
      ],
    },
    { type: 'merke', text: 'Ein **Korpus** ist eine große Sammlung echter Texte. Ein **Beleg** ist ein Beispielsatz daraus.' },
    {
      type: 'pipeline', label: 'So sucht der Computer',
      steps: [
        { name: 'Viele Texte', sub: 'das Korpus' },
        { name: 'Grundform', sub: 'ging → gehen' },
        { name: 'Zählen', sub: 'was kommt zusammen vor?' },
      ],
    },
    {
      type: 'aufgaben',
      items: [
        { op: 'Grundform:', prompt: ' Schreibe die Grundform auf.', fields: [{ label: 'lief / gelaufen →', width: 120 }, { label: 'Häuser →', width: 120 }], erwartung: '„lief / gelaufen“ → *laufen*. „Häuser“ → *Haus*.' },
        {
          op: 'Suche:', prompt: ' Welches Wort steht in *beiden* Sätzen? Schreibe es auf – genau solche Wörter, die immer wieder vorkommen, sucht der Computer.',
          extraHtml: '<div style="margin-top:5pt;font-size:12.5pt;line-height:1.9">1.&nbsp; Das Parlament muss eine Entscheidung treffen.<br>2.&nbsp; Am Ende hat er diese Entscheidung getroffen.</div>',
          fields: [{ label: 'Gemeinsames Wort:', width: 170 }],
          erwartung: '„Entscheidung“ – der Computer sucht genau solche wiederkehrenden Wörter. (Und „treffen/getroffen“ haben dieselbe *Grundform* – so erkennt er sie als dasselbe Wort.)',
        },
        { op: 'Sammle:', prompt: ' Woraus besteht ein Korpus? Nenne zwei Textsorten (wo Texte herkommen).', answerLines: 1, erwartung: 'z. B. Zeitung, Buch, Rede, Roman, Nachrichten.' },
      ],
    },
    { type: 'transfer', text: 'Öffne die **Kurs-Station ④** und finde in den Belegen das gesuchte Wort.' },
  ],
}

const SekI = {
  title: 'Texte, die zählen',
  sub: 'Sekundarstufe I · Wie ein Korpus arbeitet – Textsorten, Konkordanz, Annotation',
  belege: ['korpus-pipeline-schnupper', 'luedeling-walter-2009'],
  blocks: [
    {
      type: 'wissen', label: 'Wissen · Was ist ein Korpus?',
      paras: [
        'Ein **Korpus** ist eine große, systematische Sammlung echter Texte aus verschiedenen **Textsorten** (Zeitung, Rede, Roman …).[^1] Der Computer durchsucht es und **zählt**, welche Wörter oft zusammen vorkommen (**Kookkurrenz**).',
      ],
    },
    {
      type: 'wissen', label: 'Wissen · Erst aufbereiten, dann zählen',
      paras: [
        'Bevor gezählt wird, bereitet die **Maschine** die Texte auf: Sie bestimmt die **Grundform** (Lemma) und die **Wortart** jedes Wortes. Diese automatische **Annotation** ist nützlich – aber nicht fehlerfrei.[^2]',
      ],
    },
    {
      type: 'pipeline', label: 'Die Schritte',
      steps: [
        { name: 'Text', sub: 'aus dem Korpus' },
        { name: 'Grundform', sub: 'Lemma' },
        { name: 'Wortart', sub: 'wie in ②' },
        { name: 'Zählen', sub: 'Kookkurrenz' },
      ],
    },
    { type: 'merke', text: 'Ein Korpus **zählt**, was in echten Texten üblich ist – ein Mensch muss die Zahlen **deuten**.' },
    {
      type: 'aufgaben',
      items: [
        { op: 'Textsorten:', prompt: ' Nenne drei Textsorten, die in einem Korpus stecken können.', answerLines: 1, erwartung: 'z. B. Zeitungsartikel, politische Rede, Roman, Nachrichten, Blog, Gesetzestext.' },
        {
          op: 'Konkordanz:', prompt: ' Welches Verb gehört in allen drei Belegen zu „Entscheidung“? Kreise es ein und nenne die Grundform.',
          extraHtml: '<div style="margin-top:5pt;font-size:11.5pt;line-height:1.9;font-family:\'Gentium Plus\',serif">Abschließend soll der Personalausschuss des Stadtrats dann eine <b>Entscheidung</b> treffen.<br>Heute werde für Egglham eine gute <b>Entscheidung</b> getroffen, betonte der Wahlausschussvorsitzende.<br>Wenn er wichtige <b>Entscheidungen</b> traf, hörte er auf die Stände des Landes.</div><div style="font-size:8pt;color:#666">Quellen: Wortschatz-Korpus Universität Leipzig 2022 und 2011 (CC BY); Wikipedia, „Schwedisches Reich“ (CC BY-SA 4.0).</div>',
          erwartung: '*treffen*, *getroffen*, *traf* – Grundform „treffen“. Das Verb steht nicht immer direkt neben dem Nomen.',
        },
        { op: 'Annotation prüfen:', prompt: ' Die Maschine hat eine Wortart falsch bestimmt. Finde den Fehler: „Die (Artikel) Kinder (Nomen) laufen (Nomen) schnell (Adjektiv).“', answerLines: 1, erwartung: '„laufen“ ist ein *Verb*, kein Nomen. Auch die Maschine irrt sich – ein Annotationsfehler.' },
      ],
    },
    { type: 'transfer', text: 'Sieh dir in der **Kurs-Station ④** eine Konkordanz an und finde das wiederkehrende Muster.' },
  ],
}

const SekII = {
  title: 'Was Häufigkeit verschweigt',
  sub: 'Sekundarstufe II · Von der Kookkurrenz zum Assoziationsmaß – und die Grenzen des Korpus',
  belege: ['bubenhofer-2015', 'steyer-2000', 'korpus-pipeline'],
  blocks: [
    {
      type: 'wissen', label: 'Wissen · Frequenz und Assoziationsmaß',
      paras: [
        'Die **Frequenz** zählt, *wie oft* zwei Wörter zusammen vorkommen. Ein **Assoziationsmaß** wie **logDice** misst, *wie fest* sie verbunden sind: Es setzt das gemeinsame Vorkommen ins Verhältnis zu allen Vorkommen beider Wörter.[^1][^2] Die gemeinsame Häufigkeit steckt also in beiden Zahlen.',
      ],
    },
    {
      type: 'pipeline', label: 'Die Pipeline hinter der Zahl',
      steps: [
        { name: 'Rohtext', sub: 'freie Korpora' },
        { name: 'Grundform', sub: 'Lemma' },
        { name: 'Wortart', sub: 'wie in ②' },
        { name: 'Abhängigkeit', sub: 'Dependenz ③' },
        { name: 'Kookkurrenz', sub: 'zählen' },
        { name: 'logDice', sub: 'Assoziationsmaß' },
      ],
      note: 'Die **Wortart** (②) und die **Abhängigkeit** (③) bestimmen, *was* überhaupt gezählt wird – so hängt ④ an ② und ③.[^3]',
    },
    {
      type: 'datablick', label: 'Datenblick · dieselben Zahlen wie in ①',
      caption: 'Adjektiv-Partner von „Fehler“ – hier verstehst du, wie sie zustande kommen.',
      rows: [
        { verb: 'schwerwiegender Fehler', frequency: '973', logDice: '8,0', mark: true },
        { verb: 'großer Fehler', frequency: '5.968', logDice: '5,3', mark: true },
      ],
      note: '„großer Fehler“ ist **häufiger**, „schwerwiegender Fehler“ hat den höheren **logDice**, ist also **fester** verbunden.',
    },
    {
      type: 'wissen', label: 'Wissen · Der blinde Fleck: Korpus-Bias',
      paras: [
        'Ein Korpus ist immer ein **Ausschnitt**. Was als „typisch“ erscheint, hängt von den enthaltenen Texten ab (**Korpus-Bias**): Ein Korpus mit vielen Parlamentsprotokollen zeigt andere Verbindungen als eines aus Romanen. Dazu kommen **Annotationsfehler** der Maschine.',
      ],
    },
    { type: 'merke', text: 'Die Zahlen sagen, **wie oft** und **wie fest** – nicht, was etwas bedeutet. Und sie kennen nur die Texte im Korpus.' },
    {
      type: 'aufgaben',
      items: [
        { op: 'Erkläre', prompt: ' am Datenblick, warum die *häufigere* Verbindung („großer Fehler“) nicht die *festere* ist.', answerLines: 2, erwartung: 'logDice setzt das gemeinsame Vorkommen ins Verhältnis zu allen Vorkommen beider Wörter. „groß“ steht bei sehr vielen Nomen → der Anteil mit „Fehler“ ist klein, der logDice niedriger. „schwerwiegend“ ist selten, steht aber oft bei „Fehler“ → höherer logDice.' },
        { op: 'Ordne', prompt: ' die Pipeline-Schritte in die richtige Reihenfolge: *Kookkurrenz zählen · Grundform · Wortart · Rohtext · logDice*.', answerLines: 1, erwartung: 'Rohtext → Grundform → Wortart → Kookkurrenz zählen → logDice.' },
        { op: 'Korpus-Bias:', prompt: ' Zu unserem Korpus gehören viele Parlamentsprotokolle. Dort heißt es ständig: „Ich rufe die Frage 12 auf.“ Erkläre, was das für das Wortprofil von „Frage“ bedeutet.', answerLines: 2, erwartung: '„Frage aufrufen“ steht im Profil weit oben, weil die Formel in Parlamentssitzungen ständig vorkommt. In anderen Texten ist sie vermutlich selten. Das Profil zeigt, was in *diesem* Korpus üblich ist; prüfen lässt es sich an den Quellen der Belege.' },
      ],
    },
    { type: 'transfer', text: 'Vergleiche in der **Kurs-Station ④** Frequenz und logDice einer Verbindung – wo fallen sie auseinander?' },
  ],
}

const LK = {
  title: 'Was Häufigkeit verschweigt',
  sub: 'Leistungskurs · Die logDice-Formel deuten und ihre Grenzen kennen',
  belege: ['bubenhofer-2015', 'luedeling-walter-2009'],
  blocks: [
    {
      type: 'wissen', label: 'Wissen · Die logDice-Formel',
      paras: [
        'logDice misst, **wie fest** zwei Wörter verbunden sind:[^1]',
        '**logDice = 14 + log₂( 2 · f(A,B) / ( f(A) + f(B) ) )**',
        'Der Zähler ist das gemeinsame Vorkommen f(A,B) (mal 2), der Nenner die Summe *aller* Vorkommen von A und von B. Je größer der gemeinsame Anteil, desto näher liegt der Wert an **14**; das Maximum wäre erreicht, wenn A und B nur zusammen vorkämen. Wegen des **Logarithmus** bedeutet ein Punkt mehr: Der Anteil ist doppelt so groß.',
      ],
    },
    {
      type: 'wissen', label: 'Wissen · Was die Zahl nicht sagt',
      paras: [
        'logDice sagt **nichts** über Bedeutung oder Stilwert, nichts über Angemessenheit und nichts über **Korpus-Bias**. Bei **Homonymen** wie „die *Bank*“ (Sitzbank oder Geldinstitut) zählt die Maschine nur die **Form**; beide Bedeutungen landen in *einem* Profil. Dazu kommen **Annotationsfehler**, etwa eine falsch bestimmte Wortart oder Abhängigkeit.[^2]',
      ],
    },
    { type: 'merke', text: 'logDice misst, **wie fest** zwei Wörter verbunden sind – er ist kein Urteil über Bedeutung oder Stil.' },
    {
      type: 'aufgaben',
      items: [
        { op: 'Formel deuten:', prompt: ' Erkläre am Term, warum eine *seltenere* Verbindung einen höheren logDice haben kann als eine *häufigere*.[^1]', answerLines: 2, erwartung: 'Entscheidend ist das Verhältnis von f(A,B) zu f(A)+f(B). Ist B selten und steht oft bei A, bleibt der Nenner klein → hoher logDice, auch bei kleinerem f(A,B). Ein sehr häufiges Wort wie „groß“ macht den Nenner groß → niedrigerer logDice, obwohl f(A,B) höher ist.' },
        { op: 'Homonym:', prompt: ' „Die Bank“ kann zwei Dinge bedeuten. Erkläre, was das für das Wortprofil von „Bank“ bedeutet.', answerLines: 2, erwartung: 'Gezählt wird die Form, nicht die Bedeutung. Partner der Sitzbank und des Geldinstituts stehen deshalb in *einem* Profil. f(Bank) umfasst beide Lesarten, der logDice jedes Partners fällt dadurch niedriger aus als bei getrennter Zählung. Wer das Profil liest, muss die Lesarten selbst an den Belegen trennen.' },
        { op: 'Validität:', prompt: ' Nenne zwei Bedingungen, unter denen ein Korpusbefund *nicht* verallgemeinerbar ist.', answerLines: 2, erwartung: 'z. B. (1) zu kleines/zu einseitiges Korpus (Bias – nur eine Textsorte); (2) zu geringe Frequenz der Verbindung (statistisch nicht belastbar). → weiter in Station ⑤.' },
      ],
    },
    { type: 'transfer', text: 'Formuliere eine Frage an das Korpus, die man mit logDice allein *nicht* beantworten kann – und begründe (Brücke zu **Station ⑤**).' },
  ],
}

export const worksheet4 = {
  stationNo: 4,
  title: 'Was Häufigkeit verschweigt',
  levels: { DaZ, SekI, SekII, LK },
}

export default worksheet4
