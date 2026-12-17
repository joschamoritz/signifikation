/**
 * server/course/lektion/erste-wortpaare.js
 *
 * Einstieg „Erste Wortpaare“ für alle, die gerade erst Deutsch lernen
 * (planning/Kurs-Umbau-Konzept.md §3). Zwölf Alltagspaare in drei Runden: ansehen,
 * üben, einen eigenen Satz schreiben. Ohne Zahlen und fast ohne Fachwörter.
 *
 * Anders als die Stationen ① bis ⑤ hat der Einstieg nur die Stufe DaZ und keine
 * Seite „Sehen“. Stattdessen beginnt jede Runde mit einer Bilderseite (`zeigen` an
 * der ersten Aufgabe der Runde). Zusätzliche Schreibweisen:
 *   zuordnen mit `alle`  alle Zeilen kommen vor: [Wort oder Satz, Ziel, Bild]
 *   bauen                Satz aus Teilen: { vor, teile (richtige Folge), auch }
 *   bilder               Bilder über einer Schreibaufgabe: [Bild, Paar]
 * Die Bilder zeichnet components/course/lektion/Bilder.jsx.
 *
 * Die Sätze sind für diese Station geschrieben. Alle zwölf Paare sind im
 * Wortprofil belegt (von „Zähne putzen“, 453 Belege, bis „Angst haben“, 32.828).
 * Auch üblich sind Sport machen (1.038), Bescheid geben (2.373), Platz machen und
 * Platz haben: Die Aufgaben dürfen diese Verben dort nie als falsch werten.
 */

const GLOSSAR = {
  'Wortpaar': 'das Wortpaar, die Wortpaare: zwei Wörter, die zusammengehören.',
  'Verb': 'das Verb, die Verben: Wörter wie putzen, hören, machen. Sie ändern sich: ich mache, du machst.',
  'den Tisch decken': 'den Tisch decken: Teller, Gläser und Besteck auf den Tisch stellen.',
  'Sport treiben': 'Sport treiben: Sport machen. Man kann beides sagen.',
  'Bescheid sagen': 'jemandem Bescheid sagen: jemandem eine Information geben.',
  'Platz nehmen': 'Platz nehmen: sich auf einen Stuhl setzen. Das klingt höflich.',
}

const ALLTAG = [['zaehne', 'die Zähne putzen'], ['tisch', 'den Tisch decken'], ['musik', 'Musik hören'], ['sport', 'Sport treiben']]
const SCHULE = [['hausaufgaben', 'Hausaufgaben machen'], ['pause', 'eine Pause machen'], ['fehler', 'einen Fehler machen'], ['bescheid', 'Bescheid sagen']]
const MITEINANDER = [['hunger', 'Hunger haben'], ['angst', 'Angst haben'], ['platz', 'Platz nehmen'], ['foto', 'ein Foto machen']]

const AUFGABEN = [
  // ── Runde 1 ───────────────────────────────────────────────
  {
    id: 'ep-daz-a1', schritt: 'Alltag', typ: 'zuordnen', kurz: 'Alltag: Welches Verb passt?',
    zeigen: {
      titel: 'Jeden Tag',
      text: 'Manche Wörter gehören zusammen. Sie sind ein ~Wortpaar~. Schau die Bilder an und lies die Sätze laut.',
      paare: [
        ['zaehne', 'die Zähne putzen', 'Ich **putze** mir die **Zähne**.'],
        ['tisch', '~den Tisch decken~', 'Wir **decken** den **Tisch**.'],
        ['musik', 'Musik hören', 'Sie **hört** im Bus **Musik**.'],
        ['sport', '~Sport treiben~', 'Er **treibt** viel **Sport**.'],
      ],
    },
    frage: 'Welches ~Verb~ passt? Nimm jedes Verb einmal.',
    ziele: ['decken', 'hören', 'putzen', 'treiben'],
    alle: [['die Zähne', 2, 'zaehne'], ['den Tisch', 0, 'tisch'], ['Musik', 1, 'musik'], ['Sport', 3, 'sport']],
    hinweis: 'Schau auf die Bilder. Was machen die Menschen?',
    loesung: 'Lern immer das ganze Paar: die Zähne **putzen**, den Tisch **decken**, Musik **hören**, Sport **treiben**.',
  },
  {
    id: 'ep-daz-a2', schritt: 'Alltag', typ: 'bauen', kurz: 'Alltag: Bau die Sätze',
    frage: 'Bau zwei Sätze. Tippe die Wörter in der richtigen Reihenfolge an.',
    saetze: [
      { vor: 'Am Morgen', teile: ['putzt', 'Lena', 'sich die Zähne'] },
      { vor: 'Vor dem Essen', teile: ['deckt', 'Tom', 'den Tisch'] },
      { vor: 'Im Bus', teile: ['hört', 'Amir', 'Musik'] },
      { vor: 'Am Samstag', teile: ['treibt', 'Sara', 'Sport'] },
    ], ziehe: 2,
    hinweis: 'Nach dem Anfang kommt zuerst das ~Verb~, dann die Person.',
    loesung: 'Das Verb kommt gleich nach dem Anfang. Das andere Wort vom Paar steht am Ende: Im Bus **hört** Amir **Musik**.',
  },
  {
    id: 'ep-daz-a3', schritt: 'Alltag', typ: 'text', kurz: 'Alltag: Dein Satz',
    bilder: ALLTAG,
    frage: 'Was machst **du** jeden Tag? Schreib einen oder zwei Sätze. Nimm ein ~Wortpaar~.',
    platz: 'Am Morgen …',
    anfang: ['Am Morgen ', 'Am Abend ', 'Vor dem Essen '],
    muster: 'Am Morgen putze ich mir die Zähne. Am Abend höre ich gern Musik.',
    punkte: ['In meinem Satz ist ein Wortpaar.', 'Das Verb passt zur Person: ich höre, wir decken.', 'Das Verb steht gleich nach dem Anfang.'],
  },
  // ── Runde 2 ───────────────────────────────────────────────
  {
    id: 'ep-daz-s1', schritt: 'Schule', typ: 'zuordnen', kurz: 'Schule: Machen oder nicht?',
    zeigen: {
      titel: 'In der Schule',
      text: 'Das ~Verb~ „machen“ passt zu vielen Wörtern, aber nicht zu allen. Lies die Sätze laut.',
      paare: [
        ['hausaufgaben', 'Hausaufgaben machen', 'Ich **mache** meine **Hausaufgaben**.'],
        ['pause', 'eine Pause machen', 'Wir **machen** kurz **Pause**.'],
        ['fehler', 'einen Fehler machen', 'Jeder **macht** mal einen **Fehler**.'],
        ['bescheid', '~Bescheid sagen~', 'Kommst du später? **Sag** mir **Bescheid**!'],
      ],
    },
    frage: 'Welches ~Verb~ passt? Ein Paar kennst du schon aus der ersten Runde.',
    ziele: ['machen', 'sagen', 'decken'],
    alle: [['Hausaufgaben', 0, 'hausaufgaben'], ['eine Pause', 0, 'pause'], ['einen Fehler', 0, 'fehler'], ['Bescheid', 1, 'bescheid'], ['den Tisch', 2, 'tisch']],
    hinweis: 'Drei Wörter haben dasselbe Verb.',
    loesung: 'Hausaufgaben, Pause, Fehler: Das **macht** man. Aber man **sagt** Bescheid und **deckt** den Tisch. Man kann auch „Bescheid **geben**“ sagen.',
  },
  {
    id: 'ep-daz-s2', schritt: 'Schule', typ: 'finden', kurz: 'Schule: Finde die falschen Verben',
    frage: 'Ben erzählt von seinem Tag. Ein paar ~Verben~ sind falsch. Tippe sie an.',
    saetze: [
      ['Am Morgen habe ich mir die Zähne', 'geputzt', 'gewaschen', '.', 'die Zähne putzen'],
      ['Im Deutschtest habe ich nur einen Fehler', 'gemacht', 'getan', '.', 'einen Fehler machen'],
      ['Um zehn Uhr haben wir Pause', 'gemacht', 'gespielt', '.', 'eine Pause machen'],
      ['Ich habe Mia Bescheid', 'gesagt', 'gesprochen', ': Morgen ist keine Schule.', 'Bescheid sagen'],
      ['Am Nachmittag habe ich Hausaufgaben', 'gemacht', 'gearbeitet', '.', 'Hausaufgaben machen'],
    ],
    hinweis: 'Lies jeden Satz laut. Denk an die Paare von den Bildern.',
    loesung: 'So ist es richtig: die Zähne **putzen**, einen Fehler **machen**, Pause **machen**, Bescheid **sagen**, Hausaufgaben **machen**.',
  },
  {
    id: 'ep-daz-s3', schritt: 'Schule', typ: 'text', kurz: 'Schule: Dein Satz',
    bilder: SCHULE,
    frage: 'Was machst **du** in der Schule und danach? Schreib zwei Sätze. Nimm ein oder zwei ~Wortpaare~.',
    platz: 'Nach der Schule …',
    anfang: ['In der Schule ', 'Nach der Schule ', 'Manchmal '],
    muster: 'Nach der Schule mache ich eine Pause. Dann mache ich meine Hausaufgaben.',
    punkte: ['Ich habe zwei Sätze geschrieben.', 'Ein Wortpaar ist dabei.', 'Das Verb steht gleich nach dem Anfang.'],
  },
  // ── Runde 3 ───────────────────────────────────────────────
  {
    id: 'ep-daz-m1', schritt: 'Miteinander', typ: 'zuordnen', kurz: 'Miteinander: Was fehlt?', breit: 1,
    zeigen: {
      titel: 'Mit anderen',
      text: 'Hier geht es um Gefühle und um andere Menschen. Lies die Sätze laut.',
      paare: [
        ['hunger', 'Hunger haben', 'Ich **habe** großen **Hunger**.'],
        ['angst', 'Angst haben', 'Er **hat** **Angst** vor Spinnen.'],
        ['platz', '~Platz nehmen~', 'Bitte **nehmen** Sie **Platz**!'],
        ['foto', 'ein Foto machen', 'Sie **macht** ein **Foto** von uns.'],
      ],
    },
    frage: 'Welches ~Verb~ fehlt in der Lücke?',
    ziele: ['habe', 'mache', 'nehme'],
    alle: [
      ['Was gibt es zu essen? Ich ___ großen Hunger.', 0, 'hunger'],
      ['Da ist eine Spinne! Ich ___ Angst.', 0, 'angst'],
      ['Ich setze mich hin. Ich ___ Platz.', 2, 'platz'],
      ['Steht bitte still! Ich ___ schnell ein Foto.', 1, 'foto'],
      ['Ich sitze am Tisch und ___ meine Hausaufgaben.', 1, 'hausaufgaben'],
    ],
    hinweis: 'Was ist ein Gefühl? Dazu passt immer dasselbe Verb.',
    loesung: 'Hunger und Angst **hat** man: Ich **habe** Hunger. Auf Englisch heißt es anders: „I **am** hungry“. Wie sagt man es in deiner Sprache?',
  },
  {
    id: 'ep-daz-m2', schritt: 'Miteinander', typ: 'bauen', kurz: 'Miteinander: Bau die Sätze',
    frage: 'Was war gestern? Bau zwei Sätze. Tippe die Wörter in der richtigen Reihenfolge an.',
    saetze: [
      { vor: 'Gestern', teile: ['hat', 'Sara', 'ein Foto', 'gemacht'] },
      { vor: 'Im Zug', teile: ['hat', 'Amir', 'Platz', 'genommen'] },
      { vor: 'Nach dem Sport', teile: ['hat', 'Tom', 'Hunger', 'gehabt'] },
      { vor: 'Im Keller', teile: ['hat', 'Lena', 'Angst', 'gehabt'] },
    ], ziehe: 2,
    hinweis: 'Das kurze Verb „hat“ kommt gleich nach dem Anfang. Das lange Verb steht ganz am Ende.',
    loesung: 'Ein Teil vom Verb steht vorn, der andere ganz am Ende: Gestern **hat** Sara ein Foto **gemacht**. Auch dann bleiben „Foto“ und „machen“ ein Paar.',
  },
  {
    id: 'ep-daz-m3', schritt: 'Miteinander', typ: 'text', kurz: 'Miteinander: Deine kleine Geschichte',
    bilder: MITEINANDER,
    frage: 'Erzähl von einem Tag mit Freunden. Schreib drei Sätze. Nimm mindestens zwei ~Wortpaare~, auch aus den anderen Runden.',
    platz: 'Am Samstag …',
    anfang: ['Am Samstag ', 'Danach ', 'Am Ende '],
    muster: 'Am Samstag treffe ich meine Freunde. Wir hören zusammen Musik. Danach haben wir großen Hunger. Am Ende machen wir ein Foto.',
    punkte: ['Ich habe drei Sätze geschrieben.', 'Zwei Wortpaare sind dabei.', 'Bei jedem Paar stimmt das Verb.'],
  },
]

export default {
  bauart: 'lektion',
  station: {
    id: 'erste-wortpaare',
    orderNo: 11,
    title: 'Erste Wortpaare',
    ipa: '[ˈeːɐ̯stə ˈvɔʁtˌpaːʁə]',
    category: 'Alltag',
    beamerConfig: {},
  },
  unterzeile: 'Zwölf Paare für jeden Tag',
  glossar: GLOSSAR,
  merksatz: { DaZ: 'Lern immer das ganze Paar: nicht nur „Hunger“, sondern „Hunger haben“.' },
  sehen: null,
  quelle: 'Die Sätze sind für diese Station geschrieben. Alle zwölf Wortpaare sind im Korpus der App belegt.',
  aufgaben: { DaZ: AUFGABEN },
}
