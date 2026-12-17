/**
 * server/course/lektion/nachschlagen.js
 *
 * Das kleine Nachschlagewerk der Station „Werkstatt“: zu acht Nomen die üblichen
 * Verben, bei denen das Nomen Objekt ist. Fest hinterlegt statt live abgefragt:
 * Eine ganze Klasse hinter einem Schulanschluss liefe sonst in die Anfragegrenze,
 * und ein Nomen aus dem Spielkalender verriete Lösungen.
 *
 * Je Verb: [Verb, Belege, logDice, Treffer je Million Sätze nach TEXTSORTEN,
 * Beispielsatz, Quelle]. Belege und logDice aus wortprofil_v2.db (Relation
 * „~OBJA“, 17.12.2026). Die Treffer je Textsorte zählen Sätze aus belege_v2.db, in
 * denen Nomen und Verbform direkt nebeneinanderstehen (ohne „anzurichten“, denn „zu
 * verursachen“ fiele auch heraus), und sind deshalb kleiner.
 * Es ist eine Auswahl; Verben wie „haben“ und „geben“ fehlen. Alle Beispielsätze
 * stehen wörtlich in belege_v2.db.
 */

/** [Name, Spaltenkopf] */
export const TEXTSORTEN = [['Nachrichten', 'Nachr.'], ['Parlament', 'Parl.'], ['Wikipedia', 'Wiki.'], ['alte Schulbücher', 'Schulb.']]

export const NACHSCHLAGEN = {
  Entscheidung: {
    artikel: 'die',
    verben: [
      ['treffen', 37514, 8.8, [201.6, 295.4, 42.8, 7.4], 'Wir sollten keine schnellen **Entscheidungen treffen**.', 'Deutscher Bundestag, Plenarprotokoll 18/79, 15.01.2015, DL-DE BY 2.0'],
      ['begründen', 5601, 7.0, [2.5, 2.1, 1.3, 0], 'Sie brauche eine Pause, hatte sie ihre **Entscheidung begründet**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2013, CC BY'],
      ['fällen', 3314, 7.1, [45.5, 41.3, 5.4, 1.5], 'Eine solche **Entscheidung** darf nur das Gericht **fällen**.', 'Deutscher Bundestag, Plenarprotokoll 13/52, 07.09.1995, DL-DE BY 2.0'],
      ['machen', 2693, 3.0, [3.3, 7.2, 0.9, 0.5], 'Wir **machen** uns diese **Entscheidung** nicht leicht.', 'Deutscher Bundestag, Plenarprotokoll 18/110, 12.06.2015, DL-DE BY 2.0'],
      ['überlassen', 2633, 6.4, [2.1, 6.5, 1.2, 1], 'Mein Vater hat die **Entscheidung** mir **überlassen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2011, CC BY'],
    ],
  },
  Fehler: {
    artikel: 'der',
    verben: [
      ['machen', 16617, 5.7, [188.3, 136.6, 16.2, 11.9], 'Diesen **Fehler** dürfen wir kein zweites Mal **machen**.', 'Deutscher Bundestag, Plenarprotokoll 19/48, 12.09.2018, DL-DE BY 2.0'],
      ['begehen', 4938, 8.4, [23.7, 29, 6.8, 10.5], 'Ich wusste, dass ich einen **Fehler begangen** hatte.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2006, CC BY'],
      ['korrigieren', 1678, 7.8, [5.5, 6.4, 2.1, 0.1], 'Diesen **Fehler** müssen wir dringend **korrigieren**.', 'Deutscher Bundestag, Plenarprotokoll 18/161, 17.03.2016, DL-DE BY 2.0'],
      ['vermeiden', 1539, 6.7, [4.5, 4.5, 1.1, 0.7], 'Auch Profis werden **Fehler** nicht **vermeiden** können.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2006, CC BY'],
      ['finden', 1060, 2.5, [9.5, 1.4, 1.3, 0.7], 'Mittlerweile haben die Ingenieure den **Fehler gefunden**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2024, CC BY'],
      ['beheben', 911, 7.2, [9.9, 0.6, 1.7, 0], 'Techniker arbeiten derzeit daran, den **Fehler** zu **beheben**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2006, CC BY'],
    ],
  },
  Hilfe: {
    artikel: 'die',
    verben: [
      ['leisten', 10051, 7.9, [31.1, 59.2, 13.1, 35.7], 'Aber ich habe nach dem Unfall Erste **Hilfe geleistet**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2014, CC BY'],
      ['brauchen', 6166, 6.6, [29.2, 29.2, 3.9, 4.4], 'Hilf anderen, wenn sie **Hilfe brauchen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2013, CC BY'],
      ['anbieten', 3354, 6.9, [18.3, 9.6, 3.7, 0.8], 'Dort könnten auch Bürger ihre **Hilfe anbieten**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2002, CC BY'],
      ['bekommen', 2382, 5.1, [12.3, 12.5, 2.5, 1.7], '**Hilfe bekommt** man bei seiner Vertragswerkstatt.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2004, CC BY'],
      ['holen', 1893, 6.0, [12.7, 1.7, 3.3, 0.9], 'Ein unverletzter Fluggast konnte **Hilfe holen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 1995, CC BY'],
    ],
  },
  Kritik: {
    artikel: 'die',
    verben: [
      ['üben', 12886, 9.8, [36.6, 84.2, 7, 1.1], '**Kritik** darf jeder **üben**, so wie wir das auch tun.', 'Deutscher Bundestag, Plenarprotokoll 19/102, 17.05.2019, DL-DE BY 2.0'],
      ['äußern', 3207, 7.0, [13.7, 12.2, 5, 0.2], 'Beide hatten scharfe **Kritik** an dem Urteil **geäußert**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2001, CC BY'],
      ['zurückweisen', 3055, 7.2, [1.5, 0.6, 0.2, 0], 'Die Stadt hatte diese **Kritik zurückgewiesen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2024, CC BY'],
      ['ernten', 1497, 7.5, [5.8, 0.6, 2.2, 0], 'Aber sie hat auch reichlich **Kritik geerntet**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2019, CC BY'],
      ['einstecken', 816, 6.8, [15.5, 1.1, 1.3, 0], 'Er hatte jüngst viel **Kritik einstecken** müssen.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2018, CC BY'],
    ],
  },
  Maßnahme: {
    artikel: 'die',
    verben: [
      ['ergreifen', 14563, 9.3, [52.3, 148.7, 17.7, 0.7], 'Wir werden noch weitere **Maßnahmen ergreifen**.', 'Deutscher Bundestag, Plenarprotokoll 18/58, 10.10.2014, DL-DE BY 2.0'],
      ['treffen', 8056, 6.8, [14.1, 101, 6.4, 2.2], 'Wir haben dazu auch schon erste **Maßnahmen getroffen**.', 'Deutscher Bundestag, Plenarprotokoll 13/135, 07.11.1996, DL-DE BY 2.0'],
      ['durchführen', 2352, 6.1, [3, 18.4, 3.8, 0], 'Wir haben einige **Maßnahmen** bereits **durchgeführt**.', 'Deutscher Bundestag, Plenarprotokoll 13/227, 02.04.1998, DL-DE BY 2.0'],
      ['umsetzen', 1565, 6.2, [6.7, 14.4, 2.1, 0], 'Man muss die geplanten **Maßnahmen** auch **umsetzen**.', 'Deutscher Bundestag, Plenarprotokoll 17/47, 11.06.2010, DL-DE BY 2.0'],
      ['beschließen', 1317, 5.1, [7.5, 20.1, 1.3, 0.1], 'Diese **Maßnahme** hat der Ministerrat **beschlossen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2002, CC BY'],
    ],
  },
  Schaden: {
    artikel: 'der',
    verben: [
      ['zufügen', 6625, 10.1, [38.6, 68.8, 16.4, 42.7], 'Ferrari wollte dem Sport keinen **Schaden zufügen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2003, CC BY'],
      ['anrichten', 6396, 9.8, [63.9, 45.8, 23.9, 43.6], 'Da können unbedachte Worte großen **Schaden anrichten**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 1995, CC BY'],
      ['erleiden', 2426, 7.3, [12.3, 39.4, 15, 9.2], 'Die Sprache hat dadurch keinen **Schaden erlitten**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 1997, CC BY'],
      ['verursachen', 1815, 7.1, [25.8, 17.7, 18.7, 7.7], 'Wer **Schaden verursacht**, muss auch dafür aufkommen.', 'Deutscher Bundestag, Plenarprotokoll 14/92, 15.03.2000, DL-DE BY 2.0'],
      ['ersetzen', 1161, 5.6, [2.4, 8.4, 1.2, 5.6], 'Die Versicherung **ersetzt** dem Eigentümer den **Schaden**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2021, CC BY'],
    ],
  },
  Verantwortung: {
    artikel: 'die',
    verben: [
      ['übernehmen', 24017, 8.5, [76.2, 141.4, 10.5, 3.6], 'Hier müssen die Nachwuchsspieler bereits viel **Verantwortung übernehmen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 1996, CC BY'],
      ['tragen', 21933, 8.0, [33.1, 210.9, 8.2, 2.6], 'Hier **tragen** wir alle unmittelbar **Verantwortung**.', 'Deutscher Bundestag, Plenarprotokoll 18/24, 21.03.2014, DL-DE BY 2.0'],
      ['wahrnehmen', 2692, 7.4, [5, 26.3, 0.5, 0], 'Die privaten Unternehmen müssen weiter ihre **Verantwortung wahrnehmen**.', 'Deutscher Bundestag, Plenarprotokoll 11/51, 13.01.1988, DL-DE BY 2.0'],
      ['übertragen', 1249, 5.8, [2.4, 4.3, 1.2, 0.1], 'Der jungen Generation werde zu wenig **Verantwortung übertragen**.', 'Wortschatz-Korpus, Universität Leipzig, Nachrichten 2003, CC BY'],
      ['zuschieben', 594, 6.7, [1, 3.6, 0.1, 0], 'Man kann der Politik nicht für alles die **Verantwortung zuschieben**.', 'Deutscher Bundestag, Plenarprotokoll 16/16, 09.02.2006, DL-DE BY 2.0'],
    ],
  },
  Vorschlag: {
    artikel: 'der',
    verben: [
      ['machen', 27891, 6.4, [44.3, 446.7, 7.7, 18.8], 'Ich möchte Ihnen jetzt einen **Vorschlag machen**.', 'Deutscher Bundestag, Plenarprotokoll 18/23, 20.03.2014, DL-DE BY 2.0'],
      ['unterbreiten', 5548, 9.1, [17.2, 72, 4.3, 0.4], 'Wir haben Ihnen einige **Vorschläge unterbreitet**.', 'Deutscher Bundestag, Plenarprotokoll 12/81, 11.03.1992, DL-DE BY 2.0'],
      ['ablehnen', 3632, 6.7, [2.5, 12.5, 1.5, 0.8], 'Deshalb kann man solche **Vorschläge** nur **ablehnen**.', 'Deutscher Bundestag, Plenarprotokoll 15/65, 15.10.2003, DL-DE BY 2.0'],
      ['annehmen', 2306, 5.3, [1.6, 9.3, 1.2, 4.3], 'Danke, dass Sie unseren **Vorschlag angenommen** haben.', 'Deutscher Bundestag, Plenarprotokoll 15/57, 04.07.2003, DL-DE BY 2.0'],
      ['prüfen', 1326, 5.9, [2.4, 4.4, 0.2, 0.3], 'Wir hatten vereinbart, beide **Vorschläge** zu **prüfen**.', 'Deutscher Bundestag, Plenarprotokoll 16/212, 20.03.2009, DL-DE BY 2.0'],
    ],
  },
}
