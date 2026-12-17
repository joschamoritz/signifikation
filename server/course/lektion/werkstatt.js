/**
 * server/course/lektion/werkstatt.js
 *
 * Kursstation „Werkstatt“: selbst nachschlagen, prüfen, urteilen.
 * (planning/Kurs-Umbau-Konzept.md §3, Station ⑤.) Sek I: einen Text verbessern.
 * Sek II: eine Vermutung prüfen. LK: kleine Untersuchung mit Methodenkritik.
 * Aufbau und Schreibweisen wie in haeufig-und-fest.js, zusätzlich
 *   sehen.protokoll  vier Schritte einer Recherche; ein Schritt zeigt Balken
 *                    (`balken`) oder eine ausgezählte Stichprobe (`probe`).
 *   probe            [Gruppe, Anzahl], gezeichnet als Feld aus Kästchen.
 *   nachschlagen     `nomen`: was zur Aufgabe aufgeschlagen werden kann (Daten in
 *                    nachschlagen.js; bei 'ersetzen' das Nomen jedes Satzes);
 *                    `fest` zeigt den logDice, `texte` die Treffer je Textsorte.
 *   typ 'ersetzen'   ein Verb eintippen statt ankreuzen. Satz:
 *                    [davor, altes Verb, danach, Nomen, gut, nein]
 *                    gut   je Verb die passende Form, dahinter die andere Form
 *                          desselben Verbs (die zählt als „fast“)
 *                    nein  eigene Hinweise zu Verben, die hier nicht passen;
 *                          mehrere Formen mit | getrennt
 *
 * Die Stichprobe (17.12.2026): In 2.425 verschiedenen Sätzen aus belege_v2.db
 * bestimmt der Parser der Pipeline (extrahiere_triples) „Entscheidung“ als Objekt
 * von „machen“; das Wortprofil zählt 2.693. Davon 50 zufällig gezogen, gelesen und
 * eingeteilt: abhängig 12, (nicht) leicht 11, rückgängig 5, andere Wendungen dieser
 * Art 9 (notwendig, öffentlich, schwierig …), vom Parser falsch zugeordnet 13,
 * „eine Entscheidung machen“ im Sinn von „treffen“ 0. Vollzählung: 387 der 2.425
 * Sätze enthalten „abhängig“. Spannweite 14–37 % zu 12 von 50: 95-%-Intervall nach
 * Wilson. 0 von 50: obere Grenze etwa 6 % („Dreierregel“).
 *
 * Treffer je Textsorte: Sätze, in denen Nomen und Verbform direkt nebeneinander-
 * stehen, siehe nachschlagen.js. Sätze ohne Quelle sind für die Aufgabe geschrieben.
 */

import { NACHSCHLAGEN, TEXTSORTEN } from './nachschlagen.js'

const GLOSSAR = {
  'Recherche': 'die Recherche, die Recherchen: Man sucht Informationen zu einer Frage und prüft sie.',
  'Verb': 'das Verb, die Verben: Wörter für das, was man tut oder was passiert: machen, treffen, helfen.',
  'Nomen': 'das Nomen, die Nomen: Wörter für Menschen, Dinge und Ideen. Man schreibt sie groß.',
  'Nachschlagen': 'nachschlagen, schlug nach, nachgeschlagen: in einem Wörterbuch oder Lexikon suchen.',
  'Beleg': 'der Beleg, die Belege: ein echter Satz aus dem Korpus, in dem ein Wort oder Paar vorkommt.',
  'Korpus': 'das Korpus, die Korpora: eine große Sammlung von Texten, die ein Computer durchsuchen kann.',
  'rückgängig': 'etwas rückgängig machen: etwas, das schon entschieden ist, wieder zurücknehmen.',
  'abhängig': 'etwas von etwas abhängig machen: erst abwarten, was dort passiert, und dann entscheiden.',
  'Stichprobe': 'die Stichprobe, die Stichproben: ein kleiner Teil, zufällig gezogen, den man genau untersucht.',
  'Klassenrat': 'der Klassenrat: Die Klasse spricht gemeinsam über Probleme und Pläne.',
  'Stände': 'der Stand, die Stände: ein Tisch oder eine Bude auf einem Fest, wo man etwas kauft oder spielt.',
  'Flohmarkt': 'der Flohmarkt, die Flohmärkte: ein Markt, auf dem man gebrauchte Sachen verkauft.',
  'Vermutung': 'die Vermutung, die Vermutungen: Man glaubt etwas, weiß es aber noch nicht sicher.',
  'Befund': 'der Befund, die Befunde: das, was man beim Zählen oder Lesen gefunden hat.',
  'Deutung': 'die Deutung, die Deutungen: eine Erklärung, was ein Befund bedeutet.',
  'förmlich': 'förmlich: höflich und offiziell, so wie in einem Brief an ein Amt.',
  'Deiche': 'der Deich, die Deiche: ein Wall aus Erde, der das Land vor Hochwasser schützt.',
  'Leserbrief': 'der Leserbrief, die Leserbriefe: ein Brief an eine Zeitung, in dem man seine Meinung sagt.',
  'logDice': 'der logDice: ein Maß dafür, wie fest zwei Wörter zusammenhängen.',
  'Hypothese': 'die Hypothese, die Hypothesen: eine Vermutung, die man mit Daten prüfen kann.',
  'unterlaufen': 'Ein Fehler unterläuft jemandem: Er passiert ihm aus Versehen.',
  'berichtigen': 'berichtigen: verbessern, was falsch ist.',
}

const PROBE = [
  ['„… abhängig machen“', 12],
  ['„… leicht machen“', 11],
  ['„… rückgängig machen“', 5],
  ['„… notwendig machen“ und Ähnliches', 9],
  ['vom Programm falsch erkannt', 13],
  ['„eine Entscheidung machen“', 0],
]

const SEHEN = {
  stichwort: '~Recherche~',
  artikel: 'die',
  naechstes: 'Nächster Schritt',
  einstieg: {
    SekI: 'In dieser Station schlägst du selbst nach. Schau zuerst zu, wie das geht. In einem Text steht: „Wir haben eine Entscheidung gemacht.“ Kann das so bleiben?',
    SekII: 'Hier arbeitest du selbst mit den Daten. Vier Schritte führen vom ersten Zweifel zum Urteil. Das Beispiel: „Wir haben eine Entscheidung gemacht.“',
    LK: 'Hier führst du selbst eine kleine Untersuchung durch. Das Beispiel zeigt, warum eine Zahl allein noch kein Ergebnis ist: „Wir haben eine Entscheidung gemacht.“',
  },
  protokoll: 1,
  punkte: [
    { w: 'Fragen', kurz: 'Passt „machen“ zu „Entscheidung“?', titel: 'eine Stelle, die komisch klingt', text: 'Am Anfang steht ein Zweifel. Mach daraus eine Frage, die man mit Ja oder Nein beantworten kann.', b: ['Wir haben eine **Entscheidung gemacht**.', 'Beispielsatz dieser Station, kein Beleg'] },
    { w: 'Zählen', kurz: 'So oft steht das Verb bei „Entscheidung“:', balken: [['treffen', 37514], ['machen', 2693]], titel: 'nachschlagen, was üblich ist', text: '„Treffen“ liegt weit vorn. Aber 2.693 ~Belege~ für „machen“ sind auch nicht wenig. Sagt man das also doch?', b: ['Wir sollten keine schnellen **Entscheidungen treffen**.', 'Deutscher Bundestag, Plenarprotokoll 18/79, 15.01.2015, DL-DE BY 2.0'] },
    { w: 'Lesen', kurz: '50 zufällige Belege für „machen“, einzeln gelesen:', probe: PROBE, titel: 'nachsehen, was hinter der Zahl steckt', text: 'Meist macht jemand eine Entscheidung leicht, ~abhängig~ oder ~rückgängig~. So wie in unserem Satz meint es niemand.', b: ['Jetzt haben Button und Michibata ihre **Entscheidung** also wieder **rückgängig gemacht**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2010, CC BY'] },
    { w: 'Entscheiden', kurz: 'Ersetzen: „Wir haben eine Entscheidung getroffen.“', titel: 'ein Urteil, das man begründen kann', text: 'Erst Zählen und Lesen zusammen geben eine sichere Antwort. Die Zahl allein hätte uns in die Irre geführt.', b: ['Diese **Entscheidung** hat sich der langjährige Vorsitzende nicht **leicht gemacht**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2017, CC BY'] },
  ],
  zusatz: {
    SekI: 'Du brauchst nicht jedes Mal 50 Sätze zu lesen. Oft reicht ein einziger ~Beleg~, um zu sehen, wie man ein Paar benutzt.',
    SekII: 'Trenne dabei immer drei Dinge: Was hast du vorher vermutet? Was hast du gefunden? Wie erklärst du es dir?',
    LK: 'Die 50 Sätze sind eine zufällige ~Stichprobe~. Wie weit sie trägt, rechnest du gleich selbst nach.',
  },
}

const AUFGABEN = {
  SekI: [
    {
      id: 'ws-sek1-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Wozu passt „machen“?',
      frage: 'Nur zu einem dieser ~Nomen~ ist „machen“ das üblichste ~Verb~. Zu welchem? Rate nicht, schlag nach.',
      nachschlagen: { nomen: ['Fehler', 'Hilfe', 'Kritik', 'Schaden'] },
      opt: [
        { t: 'der Fehler', ok: 1 },
        { t: 'die Hilfe', w: 'Tippe oben auf „Hilfe“. Welches Verb steht dort an der Spitze?' },
        { t: 'die Kritik', w: 'Tippe oben auf „Kritik“. Welches Verb hat dort die meisten Belege?' },
        { t: 'der Schaden', w: 'Tippe oben auf „Schaden“. Findest du „machen“ in der Liste?' },
      ],
      loesung: '„Einen Fehler machen“ hat 16.617 ~Belege~. Bei den anderen Nomen stehen andere Verben vorn: Hilfe **leisten**, Kritik **üben**, Schaden **zufügen** oder **anrichten**. „Machen“ ist also kein schlechtes Wort. Es passt nur nicht überall.',
    },
    {
      id: 'ws-sek1-a', schritt: 'Üben', typ: 'ersetzen', kurz: 'Das Schulfest', ziehe: 5,
      frage: 'Dieser Bericht über ein Schulfest klingt noch nicht gut. Schreib zu jedem durchgestrichenen ~Verb~ ein besseres. Schlag dafür das ~Nomen~ nach.',
      nachschlagen: {},
      saetze: [
        ['Für das Schulfest mussten wir viele Entscheidungen', 'machen', '.', 'Entscheidung', [['treffen', 'getroffen'], ['fällen', 'gefällt']], { 'machen|gemacht': 'Das steht schon da. Denk an die 50 gelesenen Belege vom Anfang: So meint es dort niemand.', 'begründen|begründet': 'Wer etwas begründet, erklärt, warum. Hier geht es darum, dass man sich entscheidet.', 'überlassen': 'Dann hätte jemand anderes entschieden. Hier entscheidet ihr selbst.' }],
        ['Mia hat einen guten Vorschlag', 'gesagt', ': einen ~Flohmarkt~.', 'Vorschlag', [['gemacht', 'machen'], ['unterbreitet', 'unterbreiten'], ['eingebracht', 'einbringen'], ['gehabt', 'haben']], { 'angenommen|annehmen': 'Dann käme die Idee von jemand anderem. Hier hat Mia selbst die Idee.', 'abgelehnt|ablehnen': 'Dann wäre Mia dagegen. Hier hat sie selbst die Idee.', 'geprüft|prüfen': 'Dann käme die Idee von jemand anderem. Hier hat Mia selbst die Idee.' }],
        ['Für die Technik hat Herr Kaya die Verantwortung', 'genommen', '.', 'Verantwortung', [['übernommen', 'übernehmen'], ['getragen', 'tragen'], ['gehabt', 'haben']], { 'übertragen': 'Dann hätte Herr Kaya sie jemand anderem gegeben. Hier hat er sie selbst.', 'zugeschoben|zuschieben': 'Dann hätte Herr Kaya sie jemand anderem gegeben. Hier hat er sie selbst.', 'wahrgenommen|wahrnehmen': 'Fast. Verantwortung wahrnehmen heißt, dass man sich gut kümmert. Hier geht es darum, dass er sie bekommt.' }],
        ['Leider haben wir einen Fehler', 'getan', ': Niemand hat auf das Wetter geachtet.', 'Fehler', [['gemacht', 'machen'], ['begangen', 'begehen']], { 'gefunden|finden': 'Dann hättet ihr den Fehler entdeckt. Hier ist er euch passiert.', 'korrigiert|korrigieren|behoben|beheben': 'Dann wäre der Fehler wieder weg. Hier ist er euch gerade passiert.', 'vermieden|vermeiden': 'Das ist das Gegenteil: Dann wäre der Fehler nicht passiert.' }],
        ['Ein Sturm hat an den ~Ständen~ großen Schaden', 'gemacht', '.', 'Schaden', [['angerichtet', 'anrichten'], ['verursacht', 'verursachen'], ['hinterlassen']], { 'zugefügt|zufügen': 'Fast. Bei „zufügen“ muss dastehen, **wem** geschadet wird: „Er hat **uns** Schaden zugefügt.“ Nimm ein Verb, das ohne diese Angabe passt.', 'erlitten|erleiden': 'Schaden erleidet, wer danach etwas Kaputtes hat. Der Sturm ist aber die Ursache.', 'ersetzt|ersetzen': 'Wer Schaden ersetzt, bezahlt ihn. Das kann ein Sturm nicht.' }],
        ['Zum Glück haben viele Eltern Hilfe', 'gemacht', '.', 'Hilfe', [['geleistet', 'leisten'], ['angeboten', 'anbieten'], ['geholt', 'holen']], { 'gebraucht|brauchen': 'Wer Hilfe braucht, dem wird geholfen. Hier haben die Eltern selbst geholfen.', 'bekommen': 'Dann hätte jemand den Eltern geholfen. Gemeint ist es umgekehrt.' }],
        ['Nur eine Nachbarin hat Kritik', 'gesagt', ': Die Musik war ihr zu laut.', 'Kritik', [['geäußert', 'äußern'], ['geübt', 'üben']], { 'geerntet|ernten': 'Wer Kritik erntet, wird kritisiert. Die Nachbarin kritisiert aber selbst.', 'eingesteckt|einstecken': 'Wer Kritik einsteckt, wird kritisiert. Die Nachbarin kritisiert aber selbst.', 'zurückgewiesen|zurückweisen': 'Dann hätte jemand die Nachbarin kritisiert. Hier kritisiert sie selbst.' }],
      ],
      loesung: 'Oft gibt es mehr als eine gute Lösung. „Getroffen“ und „gefällt“ passen beide zu „Entscheidung“, „gemacht“ und „begangen“ beide zu „Fehler“. Entscheidend ist, dass die Bedeutung stimmt: Wer Kritik **erntet**, tut etwas ganz anderes, als wer Kritik **übt**.',
    },
    {
      id: 'ws-sek1-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Was passiert mit dem Fehler?',
      frage: 'Zu „Fehler“ gibt es viele Verben. Sie erzählen eine kleine Geschichte. Was passiert jeweils mit dem Fehler?', breit: 1,
      ziele: ['Er entsteht.', 'Jemand sieht ihn.', 'Er wird behoben.'],
      vorrat: [
        ['einen Fehler machen', 'einen Fehler begehen', 'Mir ist ein Fehler ~unterlaufen~.', 'Mir ist ein Fehler passiert.'],
        ['einen Fehler finden', 'einen Fehler bemerken', 'einen Fehler entdecken', 'einen Fehler erkennen'],
        ['einen Fehler korrigieren', 'einen Fehler verbessern', 'einen Fehler ~berichtigen~', 'einen Fehler beseitigen'],
      ], ziehe: 6,
      hinweis: 'Stell dir einen Fehler in einem Diktat vor. Ist er vorher schon da? Und ist er nachher noch da?',
      loesung: 'Ein gutes Verb sagt genau, was gemeint ist: ob du einen Fehler gemacht, bemerkt oder korrigiert hast. Deshalb lohnt es sich, beim ~Nachschlagen~ die ganze Liste zu lesen und nicht nur das erste Verb.',
    },
    {
      id: 'ws-sek1-c', schritt: 'Üben', typ: 'wahl', mehr: 1, kurz: 'Was darf so bleiben?',
      frage: 'Nicht jedes „machen“ muss weg. In welchen Sätzen darf „gemacht“ stehen bleiben? Wähle alle.',
      nachschlagen: { nomen: ['Entscheidung', 'Hilfe', 'Vorschlag'] },
      opt: [
        { t: 'Mia hat auf dem Fest viele Fotos gemacht.', ok: 1 },
        { t: 'Nach dem Aufbau haben wir eine Pause gemacht.', ok: 1 },
        { t: 'Beim Abbau haben alle zusammen Hilfe gemacht.', w: 'Schlag „Hilfe“ nach. Mit welchem Verb sagt man, dass jemand hilft?' },
        { t: 'Am Ende haben wir eine Entscheidung gemacht.', w: 'Denk an die 50 gelesenen Belege vom Anfang. Hat es dort jemand so gemeint?' },
      ],
      teil: 'Das stimmt. Ein Satz fehlt noch.',
      loesung: '„Ein Foto machen“ (3.407 ~Belege~) und „eine Pause machen“ (2.857) sind ganz üblich. Wer jedes „machen“ ersetzt, macht seinen Text nicht besser. Prüfe die Stelle und lass stehen, was passt.',
    },
    {
      id: 'ws-sek1-w', schritt: 'Anwenden', typ: 'text', kurz: 'Eine Nachricht verbessern',
      frage: 'Schreib diese Nachricht neu, so dass alle Verben passen. Drei Stellen solltest du ändern, eine klingt nur verdächtig.',
      tabelle2: { k: ['Nachricht an die Klasse'], z: [['Gestern haben wir im ~Klassenrat~ eine Entscheidung gemacht: Wir verschieben das Fest. Jonas hat Kritik gesagt, denn er hat sich schon viel Arbeit gemacht. Zum Glück hat uns Frau Demir Hilfe getan.']] },
      nachschlagen: { nomen: ['Entscheidung', 'Hilfe', 'Kritik'] },
      platz: 'Gestern haben wir …',
      anfang: ['Gestern haben wir im Klassenrat ', 'Jonas hat ', 'Zum Glück hat '],
      muster: 'Gestern haben wir im Klassenrat eine Entscheidung getroffen: Wir verschieben das Fest. Jonas hat Kritik geäußert, denn er hat sich schon viel Arbeit gemacht. Zum Glück hat uns Frau Demir ihre Hilfe angeboten.',
      punkte: ['Ich habe „Entscheidung“, „Kritik“ und „Hilfe“ nachgeschlagen.', 'Meine neuen Verben stehen in der richtigen Form.', '„Sich viel Arbeit machen“ habe ich stehen lassen, denn das sagt man so.', 'Die Nachricht sagt noch dasselbe wie vorher.'],
    },
  ],
  SekII: [
    {
      id: 'ws-sek2-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Fehler machen oder begehen',
      frage: '~Vermutung~: „Einen Fehler **begehen**“ passt besser in sachliche Texte als „einen Fehler **machen**“. Wo hat „begehen“ im Verhältnis zu „machen“ den größten Anteil?',
      tabelle: { k: ['Textsorte', 'machen', 'begehen'], z: [['Nachrichten', '6.221', '783'], ['Parlament', '3.223', '684'], ['Wikipedia', '827', '348']] },
      opt: [
        { t: 'in Wikipedia', ok: 1 },
        { t: 'in den Nachrichten', w: 'Dort steht die größte Zahl für „begehen“. Aber wie viele Treffer hat „machen“ daneben?' },
        { t: 'im Parlament', w: 'Auf ein „begehen“ kommen dort fast fünf „machen“. Vergleiche das mit den anderen Textsorten.' },
      ],
      loesung: 'In Wikipedia heißt es in 30 von 100 Fällen „begehen“, im Parlament in 18 und in den Nachrichten in 11. Das passt zur ~Vermutung~, denn ein Lexikon schreibt sachlich. Die größte Zahl (783) hätte auf die falsche Spur geführt: Sie kommt nur daher, dass in Nachrichten überhaupt oft von Fehlern die Rede ist.',
    },
    {
      id: 'ws-sek2-a', schritt: 'Üben', typ: 'zuordnen', kurz: 'Vermutung, Befund, Deutung', breit: 1,
      frage: 'Aus einem Forschungstagebuch: Ist der Satz eine ~Vermutung~, ein ~Befund~ oder eine ~Deutung~?',
      ziele: ['Vermutung', 'Befund', 'Deutung'],
      vorrat: [
        ['Ich erwarte, dass „Kritik ernten“ vor allem in Nachrichten steht.', 'Vielleicht klingt „unterbreiten“ förmlicher als „machen“.', 'Wahrscheinlich ergreift man im Parlament öfter Maßnahmen als in Wikipedia.', 'In alten Schulbüchern dürfte „begehen“ häufiger sein als heute.'],
        ['„Kritik üben“ hat 12.886 Belege.', '„Begehen“ steht in Wikipedia 348-mal neben „Fehler“.', '„Vorschläge unterbreiten“ hat im Parlament 1.699 Treffer, in Wikipedia 218.', 'Der logDice von „Schaden anrichten“ liegt bei 9,8.'],
        ['„Begehen“ wirkt sachlicher, deshalb bevorzugt es ein Lexikon.', '„Unterbreiten“ gehört also zur Sprache der Politik.', 'Der Unterschied kommt daher, dass Zeitungen gern über Streit berichten.', '„Anrichten“ klingt nach Vorwurf, deshalb ist Wikipedia damit sparsamer.'],
      ], ziehe: 6,
      hinweis: 'Könnte man den Satz schreiben, bevor man gezählt hat? Kann man ihn nachzählen? Oder erklärt er, woher eine Zahl kommt?',
      loesung: 'Ein ~Befund~ lässt sich nachzählen. Eine ~Deutung~ erklärt ihn und kann falsch sein, auch wenn die Zahl stimmt. Eine ~Vermutung~ steht vor dem Zählen. Wer sie erst hinterher aufschreibt, findet leicht genau das, was er gesucht hat.',
    },
    {
      id: 'ws-sek2-b', schritt: 'Üben', typ: 'zuordnen', kurz: 'Kann das Wortprofil das klären?', breit: 1,
      frage: 'Das Wortprofil kennt Belege, ~logDice~ und Textsorten. Lässt sich die Frage damit beantworten?',
      ziele: ['lässt sich klären', 'so nicht'],
      vorrat: [
        ['Steht „Kritik üben“ öfter im Korpus als „Kritik äußern“?', 'Ist „Hilfe leisten“ fester als „Hilfe brauchen“?', 'Kommt „Maßnahmen ergreifen“ im Parlament häufiger vor als in Wikipedia?', 'Welches Verb steht am häufigsten bei „Vorschlag“?'],
        ['Ist „einen Fehler begehen“ schöner als „einen Fehler machen“?', 'Sollte man im Aufsatz lieber „eine Entscheidung fällen“ schreiben?', 'Meint es ehrlich, wer Verantwortung übernimmt?', 'Sagen Kinder auf dem Schulhof eher „Hilfe holen“ oder „Hilfe leisten“?'],
      ], ziehe: 6,
      hinweis: 'Geht es um etwas, das man in diesen Texten zählen kann? Oder um Geschmack, Ratschläge, Absichten oder um Menschen, deren Texte fehlen?',
      loesung: 'Zählen lässt sich, was in den Texten steht. Ob etwas schön, empfehlenswert oder ehrlich ist, steht in keiner Tabelle. Die Frage nach dem Schulhof ist gut, braucht aber ein anderes ~Korpus~. Formuliere eine Frage so lange um, bis man die Antwort zählen kann.',
    },
    {
      id: 'ws-sek2-c', schritt: 'Üben', typ: 'rechnen', kurz: 'Anteile vergleichen',
      frage: '~Vermutung~: „Anrichten“ klingt nach Vorwurf, „verursachen“ ist neutral. In den Nachrichten heißt es bei „Schaden“ zu 71 Prozent „anrichten“. Wie viel **Prozent** sind es in Wikipedia? Runde auf eine Stelle.',
      tabelle: { k: ['Textsorte', 'anrichten', 'verursachen'], z: [['Nachrichten', '2.111', '852'], ['Wikipedia', '1.223', '957']] },
      formel: ['Anteil', 'anrichten', 'beide zusammen'],
      label: 'Prozent',
      wert: 56.1, tol: 0.3,
      fehler: [[71.2, 'Das ist der Anteil in den Nachrichten. Nimm die Zahlen für Wikipedia.'], [127.8, 'Du hast durch „verursachen“ geteilt. Unter den Bruchstrich gehören beide Verben zusammen.'], [43.9, 'Das ist der Anteil von „verursachen“. Gefragt ist „anrichten“.'], [0.6, 'Fast: Gefragt sind Prozent. Multipliziere mit 100 und runde erst dann.']],
      hinweis: 'Zähle für Wikipedia beide Zahlen zusammen. Teile dann „anrichten“ durch diese Summe und multipliziere mit 100.',
      loesung: '1.223 geteilt durch 2.180 ergibt 56,1 Prozent. In Wikipedia hat „anrichten“ also einen kleineren Anteil als in den Nachrichten. Der ~Befund~ passt zur ~Vermutung~. Es könnte aber auch an den Themen liegen, denn ein Lexikon schreibt über andere Schäden als eine Zeitung. Um das zu trennen, müsste man ~Belege~ lesen.',
    },
    {
      id: 'ws-sek2-d', schritt: 'Üben', typ: 'ersetzen', kurz: 'Ein Leserbrief', ziehe: 5,
      frage: 'Dieser ~Leserbrief~ soll ~förmlich~ klingen. Ersetze die durchgestrichenen Verben durch übliche. Achte dabei auf die Bedeutung.',
      nachschlagen: { fest: 1 },
      saetze: [
        ['Das Hochwasser hat im ganzen Tal schwere Schäden', 'gemacht', '.', 'Schaden', [['angerichtet', 'anrichten'], ['verursacht', 'verursachen'], ['hinterlassen']], { 'zugefügt|zufügen': 'Bei „zufügen“ muss dastehen, **wem** geschadet wird. Diese Angabe fehlt im Satz.', 'erlitten|erleiden': 'Schäden erleidet das Tal, nicht das Hochwasser.', 'ersetzt|ersetzen': 'Wer Schäden ersetzt, bezahlt sie. Das kann ein Hochwasser nicht.' }],
        ['Für die alten ~Deiche~ will niemand die Verantwortung', 'nehmen', '.', 'Verantwortung', [['übernehmen', 'übernommen'], ['tragen', 'getragen'], ['haben', 'gehabt']], { 'übertragen': 'Dann ginge es darum, sie jemand anderem zu geben. Gemeint ist, dass niemand selbst verantwortlich sein will.', 'zuschieben|zugeschoben': 'Wer sie zuschiebt, will sie loswerden. Gemeint ist, dass niemand sie haben will.', 'wahrnehmen|wahrgenommen': 'Wahrnehmen kann man Verantwortung erst, wenn man sie hat. Hier will sie niemand haben.' }],
        ['Dabei hat das Amt einen schweren Fehler', 'getan', '.', 'Fehler', [['begangen', 'begehen'], ['gemacht', 'machen']], { 'korrigiert|korrigieren|behoben|beheben': 'Dann wäre der Fehler weg. Der Brief beschwert sich aber darüber.', 'gefunden|finden': 'Dann hätte das Amt ihn nur entdeckt. Der Brief meint, dass das Amt schuld ist.', 'vermieden|vermeiden': 'Das wäre ein Lob. Der Brief beschwert sich aber.' }],
        ['Daran habe ich schon im Frühjahr Kritik', 'gegeben', '.', 'Kritik', [['geübt', 'üben'], ['geäußert', 'äußern']], { 'geerntet|ernten': 'Wer Kritik erntet, wird kritisiert. Hier kritisiert die Person, die den Brief schreibt.', 'eingesteckt|einstecken': 'Wer Kritik einsteckt, wird kritisiert. Hier kritisiert die Person, die den Brief schreibt.', 'zurückgewiesen|zurückweisen': 'Dann hätte jemand anderes kritisiert. Hier kritisiert die Person, die den Brief schreibt.' }],
        ['Die Stadt muss endlich wirksame Maßnahmen', 'machen', '.', 'Maßnahme', [['ergreifen', 'ergriffen'], ['treffen', 'getroffen'], ['umsetzen', 'umgesetzt'], ['beschließen', 'beschlossen'], ['durchführen', 'durchgeführt'], ['einleiten', 'eingeleitet']], {}],
        ['Der Stadtrat sollte noch vor dem Sommer eine Entscheidung', 'machen', '.', 'Entscheidung', [['treffen', 'getroffen'], ['fällen', 'gefällt']], { 'machen|gemacht': 'Das steht schon da. Denk an die 50 gelesenen Belege vom Anfang: So meint es dort niemand.', 'begründen|begründet': 'Begründen kann man nur, was schon entschieden ist.', 'überlassen': 'Dann müsste dastehen, **wem** er sie überlässt. Gemeint ist, dass er selbst entscheidet.' }],
        ['Dazu möchte ich Ihnen einen Vorschlag', 'sagen', '.', 'Vorschlag', [['machen', 'gemacht'], ['unterbreiten', 'unterbreitet']], { 'ablehnen|abgelehnt': 'Wer einen Vorschlag ablehnt, ist dagegen. Hier kommt der Vorschlag aber von der Person selbst.', 'annehmen|angenommen|prüfen|geprüft': 'Dann käme der Vorschlag von jemand anderem. Hier kommt er von der Person, die schreibt.' }],
      ],
      loesung: 'Im förmlichen Brief klingen feste Paare sicher: Maßnahmen **ergreifen** (logDice 9,3), Kritik **üben** (9,8), einen Vorschlag **unterbreiten** (9,1). Trotzdem entscheidet zuerst der Sinn. „Schaden zufügen“ ist noch fester als „Schaden anrichten“, verlangt aber ein Dativobjekt: Man fügt **jemandem** Schaden zu.',
    },
    {
      id: 'ws-sek2-w', schritt: 'Anwenden', typ: 'text', kurz: 'Eine Vermutung prüfen',
      frage: 'Such dir eine ~Vermutung~ aus und prüfe sie. Schreib in fünf bis sechs Sätzen auf: Vermutung, Befund, Deutung und eine Grenze.',
      tabelle2: { k: ['Zur Auswahl'], z: [['„Verantwortung tragen“ sagt man vor allem in der Politik.'], ['„Kritik ernten“ ist ein Ausdruck der Nachrichten.'], ['„Vorschläge unterbreiten“ ist förmlicher als „Vorschläge machen“.']] },
      nachschlagen: { nomen: ['Kritik', 'Verantwortung', 'Vorschlag'], fest: 1, texte: 1 },
      platz: 'Ich vermute, dass …',
      anfang: ['Ich vermute, dass ', 'Im Korpus finde ich ', 'Das deute ich so: ', 'Eine Grenze ist, dass '],
      muster: 'Ich vermute, dass „Kritik ernten“ ein Ausdruck der Nachrichten ist. Im Korpus finde ich dort 5,8 Treffer pro Million Sätze, in Wikipedia 2,2 und im Parlament nur 0,6. Das stützt meine Vermutung. Ich deute es so: Nachrichten berichten darüber, wie andere kritisiert werden, im Parlament dagegen übt man selbst Kritik. Dazu passt, dass „Kritik üben“ im Parlament auf 84,2 Treffer kommt. Eine Grenze ist, dass das Korpus keine Alltagsgespräche enthält. Ob man „Kritik ernten“ auch dort sagt, weiß ich deshalb nicht.',
      punkte: ['Meine Vermutung steht vor dem Befund.', 'Ich nenne mindestens zwei Zahlen und sage, aus welcher Textsorte sie stammen.', 'Meine Deutung ist als Deutung erkennbar.', 'Ich nenne eine Grenze, die zu meiner Frage passt.'],
    },
  ],
  LK: [
    {
      id: 'ws-lk-e', schritt: 'Entdecken', typ: 'wahl', kurz: 'Was die Zahl wirklich zählt',
      frage: 'Das Wortprofil nennt 2.693 ~Belege~ für „Entscheidung“ als Objekt von „machen“. Aus diesen Sätzen wurde eine ~Stichprobe~ von 50 gelesen. Was folgt daraus?',
      probe: PROBE,
      opt: [
        { t: 'Die Zahl erfasst vor allem Wendungen wie „rückgängig machen“.', ok: 1 },
        { t: 'Im Deutschen sagt niemand „eine Entscheidung machen“.', w: 'In 50 Sätzen kam es nicht vor. Was weißt du damit über die übrigen Sätze und über gesprochene Sprache?' },
        { t: 'Das Programm hat den Satzbau in den meisten Sätzen verfehlt.', w: 'Zähl nach: Wie viele der 50 Sätze hat das Programm falsch erkannt, und wie viele bleiben übrig?' },
        { t: 'Neben „treffen“ ist „machen“ das zweite übliche Verb.', w: 'Lies die Gruppen: Wie oft steht „machen“ dort allein, also ohne „leicht“, „abhängig“ oder Ähnliches?' },
      ],
      loesung: 'In „eine Entscheidung rückgängig machen“ ist „Entscheidung“ wirklich das Objekt, nur gehört „machen“ dort mit „rückgängig“ zusammen. In 37 der 50 Sätze hat das Programm den Satzbau richtig erkannt, in 13 nicht. Vorsicht bei der Null: 0 von 50 heißt nicht null Prozent. Auch wenn 6 von 100 Sätzen so gemeint wären, könnte eine ~Stichprobe~ von 50 sie alle verfehlen.',
    },
    {
      id: 'ws-lk-a', schritt: 'Üben', typ: 'rechnen', kurz: 'Eine Stichprobe hochrechnen',
      frage: 'Das Programm findet 2.425 verschiedene Sätze, in denen „Entscheidung“ Objekt von „machen“ ist. In der ~Stichprobe~ lautet die Wendung bei 12 von 50 Sätzen „abhängig machen“. Auf wie viele der 2.425 Sätze lässt das schließen?',
      formel: ['Anteil', 'gezählte Sätze', 'Größe der Stichprobe'],
      label: 'Sätze',
      wert: 582, tol: 1,
      fehler: [[24, 'Das ist der Anteil in Prozent. Wie viele von 2.425 Sätzen sind das?'], [0.2, 'Das ist der Anteil. Multipliziere ihn mit der Zahl aller Sätze.'], [202.1, 'Du hast 2.425 durch 12 geteilt. Bestimme zuerst den Anteil: 12 von 50.'], [646.3, 'Du hast mit 2.693 gerechnet. Gefragt ist nach den 2.425 verschiedenen Sätzen.']],
      hinweis: 'Bestimme zuerst den Anteil in der Stichprobe, also 12 geteilt durch 50. Multipliziere ihn dann mit 2.425.',
      loesung: '24 Prozent von 2.425 sind 582. Zählt man alle Sätze durch, enthalten aber nur 387 das Wort „abhängig“, das sind 16 Prozent. Die Stichprobe ist deshalb nicht misslungen: Bei 12 von 50 kann der wahre Anteil gut zwischen 14 und 37 Prozent liegen (95-Prozent-Intervall). Nenne zu einer Hochrechnung darum immer die Größe der ~Stichprobe~.',
    },
    {
      id: 'ws-lk-b', schritt: 'Üben', typ: 'wahl', mehr: 1, kurz: 'Nachprüfbar berichten',
      frage: 'Jemand möchte deine Untersuchung wiederholen und auf dieselben Zahlen kommen. Welche Angaben sind dafür nötig? Wähle alle.',
      opt: [
        { t: 'welches Korpus in welcher Fassung durchsucht wurde', ok: 1 },
        { t: 'nach welchen Formen und welchem Satzbau gesucht wurde', ok: 1 },
        { t: 'wie die Stichprobe gezogen und eingeteilt wurde', ok: 1 },
        { t: 'welches Ergebnis du vor dem Zählen erwartet hast', w: 'Deine Erwartung gehört in den Bericht, das ist ehrlich. Aber würden sich ohne sie andere Zahlen ergeben?' },
        { t: 'was andere Fachleute über dieses Wortpaar denken', w: 'Das kann eine Deutung stützen. Braucht man es, um dieselben Sätze zu finden und gleich zu zählen?' },
      ],
      teil: 'Das stimmt bis hierher. Es fehlt noch mindestens eine Angabe.',
      loesung: 'Schon kleine Unterschiede im Vorgehen verändern die Zahl. „Schaden anrichten“ hat im Wortprofil 6.396 Belege. Wer nur Sätze zählt, in denen beide Wörter nebeneinanderstehen, findet in Nachrichten, Parlament, Wikipedia und alten Schulbüchern zusammen 5.297. Beides ist richtig, aber vergleichen darf man die Zahlen nur, wenn das Vorgehen dabeisteht.',
    },
    {
      id: 'ws-lk-c', schritt: 'Üben', typ: 'zuordnen', kurz: 'Stützt es die Hypothese?', breit: 1,
      frage: '~Hypothese~: „Einen Fehler begehen“ ist förmlicher als „einen Fehler machen“. Stell dir vor, jemand fände Folgendes heraus. Was hieße das für die Hypothese?',
      ziele: ['stützt sie', 'widerspricht', 'sagt nichts'],
      vorrat: [
        ['In Urteilen und Gesetzen überwiegt „begehen“.', 'In privaten Chats kommt „begehen“ fast nie vor.', 'Testpersonen erwarten „begehen“ eher in einem Brief vom Amt.', 'In Fachaufsätzen ist der Anteil von „begehen“ höher als in Interviews.'],
        ['In Chats ist „begehen“ so verbreitet wie in Gesetzestexten.', 'In Briefen von Ämtern steht fast immer „machen“.', 'Kinder sagen beim Spielen öfter „begehen“ als „machen“.', 'Feierliche Reden und private Gespräche zeigen denselben Anteil von „begehen“.'],
        ['„Fehler machen“ hat mehr Belege als „Kritik üben“.', 'Das Korpus enthält mehr Sätze aus Nachrichten als aus dem Parlament.', '„Fehler“ kommt in allen Textsorten vor.', '„Fehler begehen“ hat 4.938 Belege.'],
      ], ziehe: 6,
      hinweis: 'Sagt der Fund etwas über förmliche oder lockere Texte? Wenn ja: Liegt „begehen“ dort vorn, wo die Hypothese es erwartet?',
      loesung: 'Aussagekräftig ist ein Fund nur, wenn er förmlichen und lockeren Sprachgebrauch unterscheidet. Eine einzelne Zahl sagt nichts, so groß sie auch ist. Überlege dir **vor** dem Zählen, welcher ~Befund~ deine ~Hypothese~ widerlegen würde. Wenn dir keiner einfällt, lässt sie sich nicht prüfen.',
    },
    {
      id: 'ws-lk-d', schritt: 'Üben', typ: 'wahl', kurz: 'Zwei Urteile, ein Beleg',
      frage: 'Zwei Personen teilen dieselben 50 Belege in „förmlich“ und „locker“ ein. Bei 14 Belegen urteilen sie verschieden. Was ist der beste nächste Schritt?',
      opt: [
        { t: 'die Regel für „förmlich“ genauer fassen und neu einteilen', ok: 1 },
        { t: 'die 14 strittigen Belege streichen und mit dem Rest rechnen', w: 'Dann blieben nur die leichten Fälle übrig. Was würde das Ergebnis dann noch zeigen?' },
        { t: 'die Einteilung der Person übernehmen, die mehr Erfahrung hat', w: 'Könnte jemand Drittes diese Einteilung nachvollziehen? Woran würde man sich halten?' },
        { t: 'für jede Gruppe den Mittelwert aus beiden Zählungen nehmen', w: 'Der Mittelwert verdeckt den Streit. Weiß man danach, was als förmlich zählt?' },
      ],
      loesung: 'Wenn zwei Personen bei 28 Prozent der Belege uneins sind, ist die Regel zu ungenau. Man einigt sich auf Merkmale, zum Beispiel Wortwahl, Anrede und Satzbau, und teilt dann unabhängig voneinander neu ein. Im Bericht steht auch, wie oft beide übereinstimmten.',
    },
    {
      id: 'ws-lk-w', schritt: 'Anwenden', typ: 'text', kurz: 'Deine kleine Untersuchung',
      frage: 'Wähle zwei Verben zum selben Nomen und untersuche, worin sie sich unterscheiden. Schreib acht bis zehn Sätze: Frage, Vorgehen, Befund, Deutung, Grenzen.',
      nachschlagen: { nomen: ['Entscheidung', 'Fehler', 'Hilfe', 'Kritik', 'Maßnahme', 'Schaden', 'Verantwortung', 'Vorschlag'], fest: 1, texte: 1 },
      platz: 'Ich untersuche, ob …',
      anfang: ['Ich untersuche, ob ', 'Meine Hypothese ist, dass ', 'Verglichen habe ich ', 'Der Befund: ', 'Das deute ich als ', 'Offen bleibt, '],
      muster: 'Ich untersuche, ob „Schaden anrichten“ stärker wertet als „Schaden verursachen“. Meine Hypothese ist, dass sachliche Texte eher „verursachen“ verwenden. Verglichen habe ich die Treffer pro Million Sätze in vier Textsorten, gezählt sind direkt benachbarte Wörter. Der Befund: In alten Schulbüchern entfallen 85 Prozent auf „anrichten“ (43,6 zu 7,7), in Nachrichten 71 Prozent (63,9 zu 25,8), in Wikipedia 56 Prozent (23,9 zu 18,7). Das stützt die Hypothese, denn das Lexikon liegt am unteren Ende. Ich deute es so, dass „anrichten“ oft einen Vorwurf mitliefert. Es gibt aber andere Erklärungen: Die Textsorten behandeln verschiedene Themen, und die Schulbücher stammen aus einer anderen Zeit. Um das zu prüfen, würde ich je 50 zufällige Belege lesen und notieren, ob Menschen oder Dinge den Schaden auslösen. Mein Ergebnis gilt nur für diese Texte, über gesprochene Sprache sagt es nichts.',
      punkte: ['Meine Frage lässt sich mit diesen Daten beantworten.', 'Ich beschreibe, was verglichen und wie gezählt wurde.', 'Ich vergleiche Anteile oder Treffer pro Million Sätze, keine rohen Zahlen aus verschieden großen Sammlungen.', 'Befund und Deutung sind getrennt.', 'Ich nenne eine andere mögliche Erklärung und sage, wie man sie prüfen könnte.'],
    },
  ],
}

const KORPUS = 'Zahlen und Belege: eigenes Wortprofil aus freien deutschsprachigen Korpora.'
const NACHBARN = 'Treffer je Textsorte: Sätze, in denen beide Wörter direkt nebeneinanderstehen.'
const PROBE_QUELLE = 'Stichprobe: 50 zufällig gezogene Sätze, für diese Station gelesen und eingeteilt.'

export default {
  bauart: 'lektion',
  station: {
    id: 'werkstatt',
    orderNo: 10,
    title: 'Werkstatt',
    ipa: '[ˈvɛʁkʃtat]',
    category: 'Recherche',
    beamerConfig: {},
  },
  unterzeile: 'Was finde ich selbst heraus?',
  glossar: GLOSSAR,
  merksatz: {
    SekI: 'Nicht raten, nachschlagen. Und immer einen Beleg lesen.',
    SekII: 'Erst vermuten, dann zählen, dann lesen, dann deuten.',
    LK: 'Ein Ergebnis zählt erst, wenn andere den Weg dorthin nachgehen können.',
  },
  sehen: SEHEN,
  nachschlagen: { textsorten: TEXTSORTEN, nomen: NACHSCHLAGEN },
  quelle: {
    SekI: `${KORPUS} ${PROBE_QUELLE}`,
    SekII: `${KORPUS} ${NACHBARN} ${PROBE_QUELLE}`,
    LK: `${KORPUS} ${NACHBARN} ${PROBE_QUELLE}`,
  },
  aufgaben: AUFGABEN,
}
