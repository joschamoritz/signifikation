// Fertige Abläufe für den Eintrag „Stundenideen“ im Klassenraum der Lehrkräfte.
//
// Die Auflösung erscheint erst, wenn die ganze Sitzung beendet ist. Deshalb steht das
// Gespräch über die Lösungen immer NACH dem Spielen, auch bei mehreren Modi.
// `modi` wird in der neuen Sitzung vorausgewählt, die Wörter wählt die Lehrkraft.
// Minuten sind Richtwerte; ihre Summe muss `minuten` ergeben (stundenideen.test.js).

export const STUNDENIDEEN = [
  {
    id: 'aufwaermen',
    titel: 'Aufwärmen',
    minuten: 10,
    rahmen: 'Kollokationen, ein Wort. Ab Sek I.',
    modi: ['kollokationen'],
    schritte: [
      { name: 'Beitreten', minuten: 2, text: 'Code zeigen, alle tippen ihn ein.' },
      { name: 'Spielen', minuten: 3, spiel: true, text: 'Alle wählen die typischsten Kollokatoren.' },
      { name: 'Auflösen', minuten: 3, text: 'Sitzung beenden und die häufigste Fehlantwort ansehen.', frage: 'Warum klingt sie trotzdem richtig?' },
      { name: 'Anwenden', minuten: 2, text: 'Jede Person schreibt einen Satz mit einer der Kollokationen.' },
    ],
  },
  {
    id: 'aehnliche-woerter',
    titel: 'Zwei ähnliche Wörter',
    minuten: 20,
    rahmen: 'Wort-Zwilling, ein Paar. Ab Sek I.',
    modi: ['wortzwilling'],
    schritte: [
      { name: 'Vermuten', minuten: 4, text: 'Beide Wörter stehen an der Tafel. Zu zweit notieren:', frage: 'Was kann man nur mit dem einen sagen, was nur mit dem anderen?' },
      { name: 'Beitreten und spielen', minuten: 7, spiel: true, text: 'Alle ordnen zehn Kollokationen zu.' },
      { name: 'Auflösen', minuten: 5, text: 'Sitzung beenden und vergleichen:', frage: 'Welche Vermutung stimmt, wo lagen viele daneben?' },
      { name: 'Festhalten', minuten: 4, text: 'Gemeinsam einen Merksatz schreiben: „… sagt man eher, wenn …“' },
    ],
  },
  {
    id: 'wort-zum-text',
    titel: 'Vom Wort zum Text',
    minuten: 45,
    rahmen: 'Kollokationen, dann Lückenfüller, je zwei Wörter. Ab Ende Sek I.',
    modi: ['kollokationen', 'lueckenfueller'],
    schritte: [
      { name: 'Einstieg', minuten: 5, text: 'Zu beiden Wörtern sammeln:', frage: 'Welche Verben und Adjektive passen dazu?' },
      { name: 'Spielen', minuten: 13, spiel: true, text: 'Beitreten, dann beide Modi in einer Sitzung.' },
      { name: 'Auflösen', minuten: 7, text: 'Sitzung beenden, die Sammlung vom Anfang ergänzen und korrigieren.' },
      { name: 'Schreiben', minuten: 12, text: 'Einen kurzen Text mit mindestens vier der Kollokationen verfassen.' },
      { name: 'Überarbeiten', minuten: 8, text: 'Texte tauschen, unpassende Verbindungen markieren und Besseres vorschlagen.' },
    ],
  },
]
