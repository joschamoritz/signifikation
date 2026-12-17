/**
 * server/course/content/station-1.js
 *
 * Konkrete Aufgaben-Items für Station ① „Wortpartner & Kollokationen“ (AP4),
 * über ALLE vier Niveaustufen (DaZ / SekI / SekII / LK).
 *
 * Quellen: planning/Kurs-Station-1-Kollokationen.md, planning/Kurs-Differenzierung.md
 * (Zeile Station ①), planning/Kurs-Engine-Spec.md.
 *
 * Datenpolitik (Engine-Spec §1.4 + Blaupause §8):
 *   - logDice/Frequenz sind VOLATIL (DB-Rebuild) → datentragende Items sind
 *     `corpus-template`: sie deklarieren eine `corpusQuery` gegen wortprofil.db
 *     und füllen Werte/Belege erst zur Lauf-/Bauzeit. KEINE harten Zahlen im Item.
 *   - `static` nur dort, wo nichts Volatiles drinsteckt: DaZ-Alltagspaare, der
 *     kontrastive Übersetzen-Baustein, kuratierte DaZ-Markiersätze und der
 *     LK-Formel-Erklärtext.
 *   - DaZ/SekI: keine logDice-Zahlen (display.metric ≠ logDice/both, keine
 *     {{*.logDice}}-Platzhalter im Feedback) — Engine-Spec §5 / Lint-Regel 4.
 *
 * Engine-Direktiven (Spec §4; aufgelöst von der Render-/Fill-Engine in AP8/AP9):
 *   "@from:bindings"            – Kandidaten/Optionen aus answer+near+mid-Rängen
 *   "@from:bindings.answer"     – Lösungs-ID(s) aus den answer-Rängen
 *   "@from:bindings.contrastPair" – die zwei Kontrast-Einträge (häufigste ↔ festeste)
 *   "@from:bindings.tableRows"  – Datenzeilen (F5)
 *   { belegQuery: … }           – authentischer Satz aus belege.db (lemma+partner)
 *
 * Sprachregelung (seit 2026-12-15, wie Station „Häufig und fest“ und das Spiel):
 *   häufig = viele Belege · fest = hoher logDice · typisch = häufig UND fest
 * Wo beide Wörter gut sind („großer Fehler“, „schwerwiegender Fehler“), fragt die
 * Aufgabe nach einem der Werte – nie wird das eine als „falsch“ gewertet.
 * Dass jede Aufgabe mit den echten Daten lösbar ist, prüft course.loesbarkeit.test.js.
 */

const STATION = {
  id: 's1',
  orderNo: 1,
  title: 'Wortpartner',
  ipa: 'kɔlokaˈt͡si̯oːn',
  category: 'wortprofil',
  beamerConfig: {
    // Folien-Strecken aus tools/instagram-kollokation.html (Blaupause §5/§4a).
    slideTracks: ['spektrum', 'logdice', 'uebersetzen'],
  },
}

// Wiederkehrende Korpus-Abfragen (Engine-Spec §2). `exclude` nimmt Parser- und Lemmafehler
// heraus („währen“ = „gewähren“) sowie Partizipien des Verbs („begangener Fehler“).
const Q_ENTSCHEIDUNG_VERB = { lemma: 'Entscheidung', pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_FEHLER_ADJ        = { lemma: 'Fehler',       pos: 'Substantiv', relation: 'ATTR',   minFrequency: 5, limit: 25, exclude: ['begangen', 'gemacht', 'gleichen', 'materiell-rechtlich'], filter: { singleWordOnly: true } }
const Q_HILFE_VERB        = { lemma: 'Hilfe',         pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, exclude: ['währen', 'bedienen'], filter: { singleWordOnly: true } }
const Q_VERANTWORTUNG_VERB = { lemma: 'Verantwortung', pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_MASSNAHME_VERB    = { lemma: 'Maßnahme',      pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_MEHRHEIT_ADJ      = { lemma: 'Mehrheit',      pos: 'Substantiv', relation: 'ATTR',   minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_ZIEL_VERB    = { lemma: 'Ziel',    pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_BEITRAG_VERB = { lemma: 'Beitrag', pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_PROBLEM_ADJ  = { lemma: 'Problem', pos: 'Substantiv', relation: 'ATTR',   minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_ERFOLG_ADJ   = { lemma: 'Erfolg',  pos: 'Substantiv', relation: 'ATTR',   minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
// „Preis“ fiel heraus: Die Korpus-DB zählt die meisten Belege unter dem falschen Lemma „Preisen“.
const Q_WIND_ADJ     = { lemma: 'Wind',    pos: 'Substantiv', relation: 'ATTR',   minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }

// SekI „echte Entscheidung“ (AP21-QA): Antworten ohne Verben, die nur über den Genitiv oder als
// Subjekt anschließen, dazu ABWEGIGE Verben eines anderen Nomens. Aus der Ablenkerliste ist
// alles heraus, was auch zum Anker passt („Entscheidung veröffentlichen“, „Verantwortung übergeben“).
const Q_ENTSCHEIDUNG_VERB_CLEAN  = { ...Q_ENTSCHEIDUNG_VERB,  exclude: ['bedürfen', 'erfordern', 'stützen'] }
const Q_VERANTWORTUNG_VERB_CLEAN = { ...Q_VERANTWORTUNG_VERB, exclude: ['nachkommen'] }
const Q_LIED_DISTRACTOR   = { lemma: 'Lied',   pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, exclude: ['schreiben', 'aufnehmen', 'enthalten', 'veröffentlichen', 'hören', 'spielen', 'vortragen', 'erklingen', 'präsentieren', 'widmen', 'interpretieren'], filter: { singleWordOnly: true } }
const Q_KOFFER_DISTRACTOR = { lemma: 'Koffer', pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, exclude: ['tragen', 'öffnen', 'mitnehmen', 'übergeben', 'holen', 'abnehmen'], filter: { singleWordOnly: true } }

const TASKS = [
  // ════════════════════════════ DaZ ════════════════════════════
  // erkennen (rezeptiv) + kontrastiv · Metasprache „Wörter, die zusammenpassen“
  // Formate F1, F2 (+ kontrastiv F3). Keine Zahlen.

  {
    id: 's1-f1-alltag-daz', station: 1, format: 'F1', level: 'DaZ', source: 'static',
    kern: 'wortpartner-erkennen',
    prompt: 'Welche Wörter gehören zusammen? Ziehe jeden Partner auf das Wort, zu dem er passt.',
    metasprache: ['Wörter, die zusammenpassen'],
    payload: {
      anchors: [
        { id: 'a1', label: 'Zähne' },
        { id: 'a2', label: 'den Tisch' },
        { id: 'a3', label: 'eine Entscheidung' },
      ],
      candidates: [
        { id: 'c1', label: 'putzen' },
        { id: 'c2', label: 'decken' },
        { id: 'c3', label: 'treffen' },
      ],
      multiplePerAnchor: false,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: ['c1'], a2: ['c2'], a3: ['c3'] } },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Genau – diese Wörter passen zusammen: „Zähne putzen“, „den Tisch decken“, „eine Entscheidung treffen“.',
          // Nach der Abgabe ist die Aufgabe gesperrt: Die Rückmeldung zeigt die Lösung.
          onWrong: 'Es heißt: „Zähne putzen“, „den Tisch decken“ und „eine Entscheidung treffen“. Lerne Nomen und Verb immer zusammen.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'reder-2006', kontext: 'fachlich' }],
  },

  {
    id: 's1-f2-markieren-daz', station: 1, format: 'F2', level: 'DaZ', source: 'static',
    kern: 'wortpartner-markieren',
    // Kuratierter, einfacher Satz (DaZ braucht kontrollierte Eingabe; echte
    // Korpussätze sind für Sprachanfänger oft zu komplex). Echte Belege werden
    // ab SekI über belegQuery eingespielt. Bewusst ANDERES Wortpaar als in F1
    // („Fehler machen“ statt „Entscheidung treffen“), damit die Lösung von F1
    // nicht 1:1 wiederholt wird — und es führt das Lemma „Fehler“ der höheren
    // Stufen ein.
    prompt: 'Markiere die zwei Wörter, die ein festes Wortpaar bilden.',
    metasprache: ['Wörter, die zusammenpassen'],
    payload: {
      sentence: 'Heute darf ich keinen Fehler machen.',
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ text: 'Fehler machen', tokenRange: [4, 6], label: 'Wortpartner' }] },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – „Fehler machen“ gehört als festes Wortpaar zusammen.',
          onWrong: 'Das Wortpaar ist „Fehler machen“: das Nomen „Fehler“ und sein Verb „machen“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bildung-rp-kollokationen', kontext: 'fachlich' }],
  },

  {
    id: 's1-f3-uebersetzen-daz', station: 1, format: 'F3', level: 'DaZ', source: 'static',
    kern: 'kontrast-uebersetzen',
    // Der frühere Zusatz „wörtlich übersetzen klappt nicht“ nahm die Loesung
    // vorweg: bei zwei Optionen, von denen eine die woertliche Uebersetzung ist,
    // war die Aufgabe ohne Kollokationswissen loesbar. Erklaerung erst im Feedback.
    prompt: 'Was sagt man auf Deutsch?',
    metasprache: ['Wörter, die zusammenpassen'],
    payload: {
      compareDimension: 'uebersetzung',
      frame: '___ Regen',
      variants: [
        { id: 'v1', label: 'starker', typical: true },
        // Distraktor ohne verräterischen Klammer-Hinweis — die Erklärung (heavy
        // rain wörtlich) trägt das Feedback, nicht die Antwortoption (AP21-QA).
        { id: 'v2', label: 'schwerer', typical: false },
      ],
      requireJustification: false,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      preferred: ['v1'],
      rubric: {
        criteria: ['wählt „starker Regen“', 'erkennt, dass die wörtliche Übersetzung nicht passt'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – im Deutschen sagt man „starker Regen“. Im Englischen „heavy rain“ (= schwerer Regen). Jede Sprache hat eigene Partner.',
          onWrong: 'Im Deutschen passt „starker Regen“. Solche Wortpaare kann man nicht Wort für Wort übersetzen.',
        },
      },
      // DaZ-Merksatz im Register der deklarierten Metasprache: „Konventionen“
      // liegt weit ueber „Woerter, die zusammenpassen“. Der Kurs-Claim
      // „Woerterbuecher uebersetzen Woerter — Korpora uebersetzen Konventionen“
      // bleibt fuer die hoeheren Stufen und den Beamer erhalten.
      merksatz: 'Jede Sprache hat ihre eigenen Wortpaare.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'reder-2006', kontext: 'fachlich' }],
  },

  // — zweite Varianten (Untervarianten b) desselben Aufgabentyps) —
  {
    id: 's1-f1-alltag2-daz', station: 1, format: 'F1', level: 'DaZ', source: 'static',
    kern: 'wortpartner-erkennen',
    prompt: 'Welche Wörter gehören zusammen? Ziehe jeden Partner auf das Wort, zu dem er passt.',
    metasprache: ['Wörter, die zusammenpassen'],
    payload: {
      anchors: [
        { id: 'a1', label: 'Musik' },
        { id: 'a2', label: 'ein Foto' },
        { id: 'a3', label: 'Sport' },
      ],
      candidates: [
        { id: 'c1', label: 'hören' },
        { id: 'c2', label: 'machen' },
        { id: 'c3', label: 'treiben' },
      ],
      multiplePerAnchor: false,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: ['c1'], a2: ['c2'], a3: ['c3'] } },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Genau – „Musik hören“, „ein Foto machen“, „Sport treiben“. Diese Wörter sind feste Partner.',
          onWrong: 'Es heißt: „Musik hören“, „ein Foto machen“ und „Sport treiben“. Lerne Nomen und Verb immer zusammen.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'reder-2006', kontext: 'fachlich' }],
  },

  {
    id: 's1-f2-markieren2-daz', station: 1, format: 'F2', level: 'DaZ', source: 'static',
    kern: 'wortpartner-markieren',
    prompt: 'Markiere die zwei Wörter, die ein festes Wortpaar bilden.',
    metasprache: ['Wörter, die zusammenpassen'],
    payload: {
      sentence: 'Am Abend muss ich die Hausaufgaben machen.',
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ text: 'Hausaufgaben machen', tokenRange: [5, 7], label: 'Wortpartner' }] },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – „Hausaufgaben machen“ gehört als festes Wortpaar zusammen.',
          onWrong: 'Das Wortpaar ist „Hausaufgaben machen“: das Nomen „Hausaufgaben“ und sein Verb „machen“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bildung-rp-kollokationen', kontext: 'fachlich' }],
  },

  {
    id: 's1-f3-uebersetzen2-daz', station: 1, format: 'F3', level: 'DaZ', source: 'static',
    kern: 'kontrast-uebersetzen',
    // Der frühere Zusatz „wörtlich übersetzen klappt nicht“ nahm die Loesung
    // vorweg: bei zwei Optionen, von denen eine die woertliche Uebersetzung ist,
    // war die Aufgabe ohne Kollokationswissen loesbar. Erklaerung erst im Feedback.
    prompt: 'Was sagt man auf Deutsch?',
    metasprache: ['Wörter, die zusammenpassen'],
    payload: {
      compareDimension: 'uebersetzung',
      frame: 'Ich ___ Hunger.',
      variants: [
        { id: 'v1', label: 'habe', typical: true },
        // Distraktor ohne verräterischen Klammer-Hinweis (Erklärung im Feedback).
        { id: 'v2', label: 'bin', typical: false },
      ],
      requireJustification: false,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      preferred: ['v1'],
      rubric: {
        criteria: ['wählt „habe Hunger“', 'erkennt, dass die wörtliche Übersetzung nicht passt'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – im Deutschen sagt man „Hunger haben“. Im Englischen „to be hungry“ (= Hunger sein). Jede Sprache hat eigene Partner.',
          onWrong: 'Im Deutschen passt „Hunger haben“, nicht „Hunger sein“. Solche Wortpaare kann man nicht Wort für Wort übersetzen.',
        },
      },
      // DaZ-Merksatz im Register der deklarierten Metasprache: „Konventionen“
      // liegt weit ueber „Woerter, die zusammenpassen“. Der Kurs-Claim
      // „Woerterbuecher uebersetzen Woerter — Korpora uebersetzen Konventionen“
      // bleibt fuer die hoeheren Stufen und den Beamer erhalten.
      merksatz: 'Jede Sprache hat ihre eigenen Wortpaare.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'reder-2006', kontext: 'fachlich' }],
  },

  // ════════════════════════════ SekI ════════════════════════════
  // erkennen + selbst bilden · „Kollokation = typische Wortverbindung“
  // Formate F1–F3. typisch/untypisch + grobe Häufigkeit, OHNE logDice.

  {
    id: 's1-f1-entscheidung-verb-seki', station: 1, format: 'F1', level: 'SekI', source: 'corpus-template',
    kern: 'kollokation-zuordnen',
    // AP21-QA: echte Entscheidung statt „alles passt irgendwie“ — 5 echte
    // Kollokatoren + 5 abwegige Verben aus „Lied“ (Musik), die klar NICHT zu
    // „Entscheidung“ gehören. SuS müssen wirklich unterscheiden.
    prompt: 'Welche Verben sind typische Partner von „Entscheidung“? Ziehe nur die passenden auf das Wort – manche Verben gehören gar nicht dazu.',
    metasprache: ['Kollokation', 'typische Wortverbindung'],
    corpusQuery: Q_ENTSCHEIDUNG_VERB_CLEAN,
    distractorQuery: Q_LIED_DISTRACTOR,
    bindings: { answer: [1, 2, 3, 4, 5], distractors: { rankRange: [1, 5] } },
    payload: {
      anchors: [{ id: 'a1', label: 'Entscheidung' }],
      candidates: '@from:bindings',
      multiplePerAnchor: true,
      // Kollokations-Aufgabe → Beleg zeigt die Objekt-Kollokation „Entscheidung treffen“.
      belegContext: { lemma: 'Entscheidung', partner: 'treffen', limit: 3 },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: '@from:bindings.answer' } },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„Entscheidung {{top.lemma}}“ ist eine typische Verbindung – diese Verben verbindet man im Deutschen üblicherweise mit „Entscheidung“.',
          onWrong: '„{{selected.lemma}}“ ist kein typischer Partner von „Entscheidung“. Typisch ist z. B. „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }],
  },

  {
    id: 's1-f1-verantwortung-verb-seki', station: 1, format: 'F1', level: 'SekI', source: 'corpus-template',
    kern: 'kollokation-zuordnen',
    // Distraktoren aus „Koffer“ (Gepäck-Verben) — keine Überschneidung mit den
    // Verantwortung-Partnern (übernehmen/tragen/…).
    prompt: 'Welche Verben sind typische Partner von „Verantwortung“? Ziehe nur die passenden auf das Wort – manche Verben gehören gar nicht dazu.',
    metasprache: ['Kollokation', 'typische Wortverbindung'],
    corpusQuery: Q_VERANTWORTUNG_VERB_CLEAN,
    distractorQuery: Q_KOFFER_DISTRACTOR,
    bindings: { answer: [1, 2, 3, 4, 5], distractors: { rankRange: [1, 5] } },
    payload: {
      anchors: [{ id: 'a1', label: 'Verantwortung' }],
      candidates: '@from:bindings',
      multiplePerAnchor: true,
      // „Verantwortung tragen“ liefert vollständigere Belegsätze als „übernehmen“.
      belegContext: { lemma: 'Verantwortung', partner: 'tragen', limit: 3 },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: '@from:bindings.answer' } },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„Verantwortung {{top.lemma}}“ ist eine typische Verbindung – diese Verben verbindet man im Deutschen üblicherweise mit „Verantwortung“.',
          onWrong: '„{{selected.lemma}}“ ist kein typischer Partner von „Verantwortung“. Typisch ist z. B. „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }],
  },

  {
    id: 's1-f2-entscheidung-markieren-seki', station: 1, format: 'F2', level: 'SekI', source: 'corpus-template',
    kern: 'kollokation-markieren',
    prompt: 'Markiere im echten Beispielsatz genau zwei Wörter: das Nomen „Entscheidung“ und das Verb, das dazugehört.',
    metasprache: ['Kollokation', 'typische Wortverbindung'],
    corpusQuery: Q_ENTSCHEIDUNG_VERB,
    bindings: { answer: [1] },
    payload: {
      // Authentischer Satz aus belege.db zu Lemma + stärkstem Partner.
      belegQuery: { lemma: 'Entscheidung', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Verb', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: 'Genau – „Entscheidung {{top.lemma}}“ ist die feste Verbindung in diesem Satz.',
          onWrong: 'Zusammen gehören „Entscheidung“ und eine Form von „{{top.lemma}}“. Im Satz kann das Verb anders aussehen: „traf“ und „getroffen“ kommen von „treffen“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'beleg-satz' }],
  },

  {
    id: 's1-f3-hilfe-vergleich-seki', station: 1, format: 'F3', level: 'SekI', source: 'corpus-template',
    kern: 'variantenvergleich-verb',
    // Single-Choice-Begründung (statt Freitext): SekI kreuzt die Begründung an.
    prompt: '„Hilfe ___“ – welches Verb ist der typische Partner? Wähle das Verb und kreuze die passende Begründung an.',
    metasprache: ['Kollokation', 'typische Wortverbindung'],
    corpusQuery: Q_HILFE_VERB,
    bindings: { answer: [1], contrastPair: ['typ:1', 'neben:machen'] },
    payload: {
      frame: 'Hilfe ___',
      compareDimension: 'typikalitaet',
      variants: '@from:bindings.contrastPair',
      requireJustification: false,
      justificationChoice: {
        prompt: 'Woran erkennst du den typischen Partner?',
        options: [
          { id: 'r1', label: 'Weil sich diese Verbindung vertraut anhört – man hört und liest sie oft so.', correct: true, feedback: 'Genau – die typische Verbindung klingt vertraut, weil man sie im Deutschen oft verwendet. (Genau das zeigt später auch das Korpus.)' },
          { id: 'r2', label: 'Weil das Verb kürzer und einfacher ist.', correct: false, feedback: 'Die Länge des Verbs entscheidet nicht – es geht darum, welche Wörter man üblicherweise zusammen verwendet.' },
          { id: 'r3', label: 'Beide Verben sind ohnehin gleich üblich.', correct: false, feedback: 'Nicht ganz – eines der beiden Verben steht viel öfter bei „Hilfe“ als das andere.' },
        ],
      },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { preferred: '@from:bindings.answer' },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„Hilfe {{top.lemma}}“ ist die typische Verbindung.',
          onWrong: '„{{selected.lemma}}“ ist hier kein üblicher Partner. Typisch ist „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bildung-rp-kollokationen', kontext: 'fachlich' }],
  },

  {
    id: 's1-f3-massnahme-vergleich-seki', station: 1, format: 'F3', level: 'SekI', source: 'corpus-template',
    kern: 'variantenvergleich-verb',
    prompt: '„Maßnahme ___“ – welches Verb ist der typische Partner? Wähle das Verb und kreuze die passende Begründung an.',
    metasprache: ['Kollokation', 'typische Wortverbindung'],
    corpusQuery: Q_MASSNAHME_VERB,
    bindings: { answer: [1], contrastPair: ['typ:1', 'neben:machen'] },
    payload: {
      frame: 'Maßnahme ___',
      compareDimension: 'typikalitaet',
      variants: '@from:bindings.contrastPair',
      requireJustification: false,
      justificationChoice: {
        prompt: 'Warum ist diese Verbindung typischer?',
        options: [
          { id: 'r1', label: 'Weil man diese Verbindung im Deutschen oft so verwendet – sie klingt typisch.', correct: true, feedback: 'Richtig – typische Partner verwendet man im Deutschen regelmäßig zusammen. (Im Korpus lässt sich das nachzählen.)' },
          { id: 'r2', label: 'Weil das Wort vornehmer klingt.', correct: false, feedback: 'Der Klang allein entscheidet nicht; entscheidend ist, welche Wörter man üblicherweise zusammen verwendet.' },
          { id: 'r3', label: 'Weil man das Verb auch mit jedem anderen Nomen nutzen kann.', correct: false, feedback: 'Im Gegenteil – ein typischer Partner bindet sich gerade an dieses Nomen, nicht an beliebige.' },
        ],
      },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { preferred: '@from:bindings.answer' },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„Maßnahme {{top.lemma}}“ ist die typische Verbindung.',
          onWrong: '„{{selected.lemma}}“ ist hier weniger üblich. Typisch ist „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }],
  },

  {
    id: 's1-f3-ziel-vergleich-seki', station: 1, format: 'F3', level: 'SekI', source: 'corpus-template',
    kern: 'variantenvergleich-verb',
    prompt: '„Ein Ziel ___“ – welches Verb ist der typische Partner? Wähle das Verb und kreuze die passende Begründung an.',
    metasprache: ['Kollokation', 'typische Wortverbindung'],
    corpusQuery: Q_ZIEL_VERB,
    bindings: { answer: [1], contrastPair: ['typ:1', 'neben:machen'] },
    payload: {
      frame: 'ein Ziel ___',
      compareDimension: 'typikalitaet',
      variants: '@from:bindings.contrastPair',
      requireJustification: false,
      justificationChoice: {
        prompt: 'Woran erkennst du den typischen Partner?',
        options: [
          { id: 'r1', label: 'Weil man diese Verbindung im Deutschen oft so verwendet – sie klingt typisch.', correct: true, feedback: 'Richtig – „ein Ziel erreichen/verfolgen“ verwendet man regelmäßig zusammen. (Im Korpus lässt sich das nachzählen.)' },
          { id: 'r2', label: 'Weil das Verb allgemeiner und für alles brauchbar ist.', correct: false, feedback: 'Im Gegenteil – ein typischer Partner bindet sich gerade an dieses Nomen, nicht an beliebige.' },
          { id: 'r3', label: 'Weil beide Verben ohnehin gleich üblich sind.', correct: false, feedback: 'Nicht ganz – eines der beiden Verben steht viel öfter bei „Ziel“ als das andere.' },
        ],
      },
      // Kollokations-Aufgabe → Beleg zeigt die Objekt-Kollokation „Ziel erreichen“.
      belegContext: { lemma: 'Ziel', partner: 'erreichen', limit: 3 },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { preferred: '@from:bindings.answer' },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„Ziel {{top.lemma}}“ ist die typische Verbindung.',
          onWrong: '„{{selected.lemma}}“ ist hier weniger üblich. Typisch ist „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }],
  },

  // ════════════════════════════ SekII ════════════════════════════
  // Typikalität begründen · „frei – Kollokation – Idiom“, Frequenz vs. logDice
  // Formate F3–F5. logDice sichtbar.

  {
    id: 's1-f3-fehler-vergleich-sek2', station: 1, format: 'F3', level: 'SekII', source: 'corpus-template',
    kern: 'variantenvergleich-adjektiv',
    prompt: 'Welches Adjektiv ist fester an „Fehler“ gebunden? Vergleiche beide Werte und begründe.',
    metasprache: ['frei', 'Kollokation', 'Idiom', 'Frequenz', 'logDice', 'Assoziationsstärke'],
    corpusQuery: Q_FEHLER_ADJ,
    // Kontrast „häufigste vs. festeste“: derselbe Pool, zwei Sortierungen.
    bindings: { answer: ['logDice:1'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      frame: '___ Fehler',
      compareDimension: 'bindung',
      variants: '@from:bindings.contrastPair',
      requireJustification: true,
      // Belege zur festesten Verbindung, Adjektiv direkt vor dem Nomen
      belegContext: { lemma: 'Fehler', partner: '{{logDice:1.lemma}}', adjacent: true, limit: 3 },
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      preferred: '@from:bindings.answer',
      rubric: {
        criteria: [
          'wählt „{{logDice:1.lemma}}“ (höherer logDice)',
          'trennt die beiden Werte: Belege = wie oft, logDice = wie fest',
          'erkennt: die häufigste Verbindung („{{freq:1.lemma}}“) ist nicht automatisch die festeste',
        ],
        minHits: 2,
        accepts: ['„{{freq:1.lemma}}“ + „Fehler“ als richtig und häufiger, aber lockerer gebunden einordnen'],
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: '„{{logDice:1.lemma}}“ + „Fehler“ ist fester gebunden (logDice {{logDice:1.logDice}}). „{{freq:1.lemma}}“ + „Fehler“ ist häufiger (f {{freq:1.frequency}}), hängt aber loser daran: „{{freq:1.lemma}}“ steht auch bei sehr vielen anderen Nomen.',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ hat logDice {{selected.logDice}}. Vergleiche: „{{logDice:1.lemma}}“ ist mit logDice {{logDice:1.logDice}} fester an „Fehler“ gebunden. Häufiger ist „{{freq:1.lemma}}“ – beide Verbindungen sind gutes Deutsch.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }, { key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },

  {
    id: 's1-f4-mehrheit-luecke-sek2', station: 1, format: 'F4', level: 'SekII', source: 'corpus-template',
    kern: 'luecke-adjektiv',
    prompt: '„Bei der Abstimmung erreichte der Antrag eine ___ Mehrheit.“ Mehrere Adjektive passen. Wähle das am festesten gebundene und begründe mit den Zahlen.',
    metasprache: ['Kollokation', 'Frequenz', 'logDice', 'Assoziationsstärke'],
    corpusQuery: Q_MEHRHEIT_ADJ,
    bindings: { answer: ['logDice:1'], contrastPair: ['logDice:1', 'freq:1'], near: { rankRange: [3, 8] } },
    payload: {
      sentence: 'Bei der Abstimmung erreichte der Antrag eine ___ Mehrheit.',
      options: '@from:bindings',
      requireJustification: true,
      // Attributive Adjazenz-Belege „absolute Mehrheit“.
      belegContext: { lemma: 'Mehrheit', partner: '{{logDice:1.lemma}}', adjacent: true, limit: 3 },
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      correctOptionId: '@from:bindings.answer',
      rubric: {
        criteria: ['wählt „{{logDice:1.lemma}}“', 'begründet mit dem logDice (wie fest), nicht mit den Belegen (wie oft)'],
        minHits: 1,
        accepts: ['„{{freq:1.lemma}}“ + „Mehrheit“ als richtig und häufiger, aber lockerer gebunden einordnen'],
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Richtig – „{{logDice:1.lemma}}“ + „Mehrheit“ ist am festesten gebunden (logDice {{logDice:1.logDice}}). Am häufigsten ist „{{freq:1.lemma}}“ (f {{freq:1.frequency}}).',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ + „Mehrheit“: logDice {{selected.logDice}}. Das passt auch, aber „{{logDice:1.lemma}}“ ist mit {{logDice:1.logDice}} fester gebunden.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }, { key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-fehler-datenblick-sek2', station: 1, format: 'F5', level: 'SekII', source: 'corpus-template',
    kern: 'haeufig-und-fest',
    prompt: 'Lies die Tabelle der Adjektiv-Verbindungen zu „Fehler“ und beantworte die Fragen.',
    metasprache: ['Frequenz', 'logDice', 'Kookkurrenz'],
    corpusQuery: Q_FEHLER_ADJ,
    bindings: { tableRows: ['freq:1', 'freq:2', 'logDice:1', 'logDice:2'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      reveal: ['frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Welche Verbindung ist am häufigsten?', kind: 'pick-row' },
        { id: 'q2', text: 'Welche ist am festesten gebunden (höchster logDice)?', kind: 'pick-row' },
        { id: 'q3', text: 'Erkläre in 2–3 Sätzen, warum die häufigste Verbindung nicht zugleich die festeste ist.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: '@from:bindings.contrastPair[freq]',
        q2: '@from:bindings.contrastPair[logDice]',
        q3: {
          rubric: {
            criteria: [
              'Belege zeigen, wie oft zwei Wörter zusammenstehen; der logDice setzt das ins Verhältnis dazu, wie oft jedes für sich vorkommt',
              '„{{freq:1.lemma}}“ steht bei sehr vielen Nomen, also auch oft bei „Fehler“',
              '„{{logDice:1.lemma}}“ kommt insgesamt seltener vor und steht dann auffallend oft bei „Fehler“',
            ],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Genau – die häufigste Verbindung ist hier nicht die festeste. Beide Werte gehören zum Bild: Typisch ist, was häufig und fest zugleich ist.',
          onWrong: 'Vergleiche die Spalten: hohe Frequenz heißt „kommt oft zusammen vor“, hoher logDice heißt „hängt fest zusammen“.',
        },
      },
      merksatz: 'Zwei Zahlen, zwei Auskünfte: wie oft und wie fest.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'steyer-2000', kontext: 'korpus' }],
  },

  {
    id: 's1-f3-problem-vergleich-sek2', station: 1, format: 'F3', level: 'SekII', source: 'corpus-template',
    kern: 'variantenvergleich-adjektiv',
    prompt: 'Welches Adjektiv ist fester an „Problem“ gebunden? Vergleiche beide Werte und begründe.',
    metasprache: ['frei', 'Kollokation', 'Frequenz', 'logDice', 'Assoziationsstärke'],
    corpusQuery: Q_PROBLEM_ADJ,
    bindings: { answer: ['logDice:1'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      frame: '___ Problem',
      compareDimension: 'bindung',
      variants: '@from:bindings.contrastPair',
      requireJustification: true,
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      preferred: '@from:bindings.answer',
      rubric: {
        criteria: [
          'wählt „{{logDice:1.lemma}}“ (höherer logDice)',
          'trennt die beiden Werte: Belege = wie oft, logDice = wie fest',
          'erkennt: „{{freq:1.lemma}}“ ist häufiger, steht aber auch bei sehr vielen anderen Nomen',
        ],
        minHits: 2,
        accepts: ['„{{freq:1.lemma}}“ + „Problem“ als richtig und häufiger, aber lockerer gebunden einordnen'],
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: '„{{logDice:1.lemma}}“ + „Problem“ ist fester gebunden (logDice {{logDice:1.logDice}}). „{{freq:1.lemma}}“ + „Problem“ ist häufiger (f {{freq:1.frequency}}), hängt aber loser daran: „{{freq:1.lemma}}“ steht auch bei sehr vielen anderen Nomen.',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ hat logDice {{selected.logDice}}. Vergleiche: „{{logDice:1.lemma}}“ ist mit logDice {{logDice:1.logDice}} fester an „Problem“ gebunden. Häufiger ist „{{freq:1.lemma}}“ – beide Verbindungen sind gutes Deutsch.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }, { key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },

  {
    id: 's1-f4-ziel-luecke-sek2', station: 1, format: 'F4', level: 'SekII', source: 'corpus-template',
    kern: 'luecke-verb',
    prompt: '„Um konkurrenzfähig zu bleiben, will das Unternehmen dieses ehrgeizige Ziel unbedingt ___.“ Mehrere Verben passen. Wähle das am festesten gebundene und begründe mit den Zahlen.',
    metasprache: ['Kollokation', 'Frequenz', 'logDice', 'Assoziationsstärke'],
    corpusQuery: Q_ZIEL_VERB,
    bindings: { answer: ['logDice:1'], contrastPair: ['logDice:1', 'freq:1'], near: { rankRange: [3, 8] } },
    payload: {
      sentence: 'Um konkurrenzfähig zu bleiben, will das Unternehmen dieses ehrgeizige Ziel unbedingt ___.',
      options: '@from:bindings',
      requireJustification: true,
      belegContext: { lemma: 'Ziel', partner: '{{logDice:1.lemma}}', limit: 3 },
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      correctOptionId: '@from:bindings.answer',
      rubric: {
        criteria: ['wählt „{{logDice:1.lemma}}“', 'begründet mit dem logDice (wie fest), nicht mit den Belegen (wie oft)'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Richtig – „ein Ziel {{logDice:1.lemma}}“ ist am festesten gebunden (logDice {{logDice:1.logDice}}). Am häufigsten ist „{{freq:1.lemma}}“ (f {{freq:1.frequency}}).',
          onChoice: {
            '@selected': '„Ziel {{selected.lemma}}“: logDice {{selected.logDice}}. „{{logDice:1.lemma}}“ ist mit {{logDice:1.logDice}} fester an „Ziel“ gebunden.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'steyer-2000', kontext: 'korpus' }, { key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-preis-datenblick-sek2', station: 1, format: 'F5', level: 'SekII', source: 'corpus-template',
    // ID unverändert (der Lernstand hängt daran), Anker seit 2026-12-15 „Wind“ statt „Preis“
    kern: 'haeufig-und-fest',
    prompt: 'Lies die Tabelle der Adjektiv-Verbindungen zu „Wind“ und beantworte die Fragen.',
    metasprache: ['Frequenz', 'logDice', 'Kookkurrenz'],
    corpusQuery: Q_WIND_ADJ,
    bindings: { tableRows: ['freq:1', 'freq:2', 'logDice:1', 'logDice:2'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      reveal: ['frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Welche Verbindung ist am häufigsten?', kind: 'pick-row' },
        { id: 'q2', text: 'Welche ist am festesten gebunden (höchster logDice)?', kind: 'pick-row' },
        { id: 'q3', text: 'Erkläre in 2–3 Sätzen, warum die häufigste Verbindung nicht zugleich die festeste ist.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: '@from:bindings.contrastPair[freq]',
        q2: '@from:bindings.contrastPair[logDice]',
        q3: {
          rubric: {
            criteria: [
              'Belege zeigen, wie oft zwei Wörter zusammenstehen; der logDice setzt das ins Verhältnis dazu, wie oft jedes für sich vorkommt',
              '„{{freq:1.lemma}}“ steht bei sehr vielen Nomen, also auch oft bei „Wind“',
              '„{{logDice:1.lemma}}“ kommt insgesamt seltener vor und steht dann auffallend oft bei „Wind“',
            ],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Genau – die häufigste Verbindung ist hier nicht die festeste. Beide Werte gehören zum Bild: Typisch ist, was häufig und fest zugleich ist.',
          onWrong: 'Vergleiche die Spalten: hohe Frequenz heißt „kommt oft zusammen vor“, hoher logDice heißt „hängt fest zusammen“.',
        },
      },
      merksatz: 'Zwei Zahlen, zwei Auskünfte: wie oft und wie fest.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'steyer-2000', kontext: 'korpus' }],
  },

  // ════════════════════════════ LK ════════════════════════════
  // quantifizieren & reflektieren · logDice, Assoziationsstärke, Korpusvergleich
  // Formate F5 + Formelidee. Volle Datenlage + Methodenkritik.

  {
    id: 's1-f5-fehler-datenblick-lk', station: 1, format: 'F5', level: 'LK', source: 'corpus-template',
    kern: 'haeufig-und-fest',
    prompt: 'Deute die Datenlage zu „Fehler“: Welche Verbindung ist häufig, welche fest – und was sagt der logDice NICHT aus?',
    metasprache: ['logDice', 'Assoziationsstärke', 'Korpusvergleich', 'Kookkurrenz'],
    corpusQuery: Q_FEHLER_ADJ,
    bindings: { tableRows: ['logDice:1', 'logDice:2', 'freq:1', 'logDice:3', 'typ:last'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Ordne die Verbindungen ein: häufig, fest oder beides?', kind: 'compare' },
        { id: 'q2', text: 'Begründe, warum eine seltenere Verbindung trotzdem einen hohen logDice haben kann.', kind: 'explain' },
        { id: 'q3', text: 'Nenne zwei Dinge, die ein hoher logDice NICHT garantiert.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              '„{{freq:1.lemma}}“ ist am häufigsten (f {{freq:1.frequency}})',
              '„{{logDice:1.lemma}}“ ist am festesten gebunden (logDice {{logDice:1.logDice}})',
              'typisch ist eine Verbindung, wenn sie bei beiden Werten weit oben steht',
            ],
            minHits: 2,
          },
        },
        q2: {
          rubric: {
            criteria: ['logDice setzt das gemeinsame Vorkommen ins Verhältnis zum Vorkommen jedes Worts für sich', 'kommen die Wörter insgesamt seltener vor, reichen wenige gemeinsame Belege für einen hohen Anteil'],
            minHits: 1,
          },
        },
        q3: {
          rubric: {
            criteria: ['nichts über Bedeutung und Stilwert', 'nichts darüber, ob der Ausdruck im Kontext passt', 'nichts darüber, ob andere Texte dasselbe ergäben (Zusammensetzung des Korpus)'],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt. „{{logDice:1.lemma}}“ (logDice {{logDice:1.logDice}}) ist am festesten an „Fehler“ gebunden, „{{freq:1.lemma}}“ (f {{freq:1.frequency}}) am häufigsten. Beide Zahlen sagen nichts über Bedeutung, Kontext oder die Zusammensetzung des Korpus.',
          onWrong: 'Trenne „Wie oft?“ (Frequenz) von „Wie fest?“ (logDice). Eine hohe Zahl ist kein Urteil über Bedeutung oder Angemessenheit.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-mehrheit-datenblick-lk', station: 1, format: 'F5', level: 'LK', source: 'corpus-template',
    kern: 'haeufig-und-fest',
    prompt: 'Deute die Datenlage zu „Mehrheit“: Welche Verbindung ist häufig, welche fest – und was folgt daraus methodisch?',
    metasprache: ['logDice', 'Assoziationsstärke', 'Korpusvergleich', 'Kookkurrenz'],
    corpusQuery: Q_MEHRHEIT_ADJ,
    bindings: { tableRows: ['logDice:1', 'logDice:2', 'freq:1', 'logDice:3', 'typ:last'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Ordne die Verbindungen ein: häufig, fest oder beides?', kind: 'compare' },
        { id: 'q2', text: 'Begründe, warum die häufigste Verbindung nicht automatisch die festeste ist.', kind: 'explain' },
        { id: 'q3', text: 'Nenne zwei Dinge, die ein hoher logDice NICHT garantiert.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              '„{{freq:1.lemma}}“ ist am häufigsten (f {{freq:1.frequency}})',
              '„{{logDice:1.lemma}}“ ist am festesten gebunden (logDice {{logDice:1.logDice}})',
              'typisch ist eine Verbindung, wenn sie bei beiden Werten weit oben steht',
            ],
            minHits: 2,
          },
        },
        q2: {
          rubric: {
            criteria: [
              'die Frequenz zählt nur, wie oft beide Wörter zusammenstehen',
              'der logDice setzt diese Zahl ins Verhältnis zum Vorkommen jedes Worts für sich',
              '„{{freq:1.lemma}}“ steht bei sehr vielen Nomen, darum sinkt der Anteil für „Mehrheit“',
            ],
            minHits: 2,
          },
        },
        q3: {
          rubric: {
            criteria: ['nichts über Bedeutung und Stilwert', 'nichts darüber, ob der Ausdruck im Kontext passt', 'nichts darüber, ob andere Texte dasselbe ergäben (Zusammensetzung des Korpus)'],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt. „{{logDice:1.lemma}}“ (logDice {{logDice:1.logDice}}) ist am festesten an „Mehrheit“ gebunden, „{{freq:1.lemma}}“ (f {{freq:1.frequency}}) am häufigsten. Beide Zahlen sagen nichts über Bedeutung, Kontext oder die Zusammensetzung des Korpus.',
          onWrong: 'Trenne „Wie oft?“ (Frequenz) von „Wie fest?“ (logDice). Eine hohe Zahl ist kein Urteil über Bedeutung oder Angemessenheit.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-formel-lk', station: 1, format: 'F5', level: 'LK', source: 'static',
    kern: 'logdice-formel',
    // Erklär-/Formel-Item: qualitativ, nicht volatil → bewusst static (Blaupause §8).
    prompt: 'Die Idee hinter dem logDice: Wann gilt eine Verbindung als fest? Vergleiche zwei Fälle mit gleich vielen gemeinsamen Belegen.',
    metasprache: ['logDice', 'Assoziationsstärke'],
    payload: {
      table: [
        { verbindung: 'A und B kommen selten vor, aber fast immer zusammen', frequency: null, logDice: null },
        { verbindung: 'A und B kommen oft vor, meist aber mit anderen Wörtern', frequency: null, logDice: null },
      ],
      columns: ['verbindung'],
      questions: [
        { id: 'q1', text: 'Welcher Fall bekommt den höheren logDice – und warum?', kind: 'explain' },
      ],
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              'der erste Fall bekommt den höheren logDice',
              'entscheidend ist das Verhältnis des gemeinsamen Vorkommens f(A,B) zum einzelnen Vorkommen f(A)+f(B)',
              'bei gleich vielen gemeinsamen Belegen senken viele andere Vorkommen den Wert',
            ],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Richtig – logDice = 14 + log₂(2·f(A,B) / (f(A)+f(B))). Je größer der gemeinsame Anteil, desto näher an 14 (theoretisches Maximum). Die gemeinsame Häufigkeit f(A,B) steckt mit in der Formel: Verdoppelt sie sich bei gleichem f(A) und f(B), steigt der Wert um 1.',
          onWrong: 'Schau auf das Verhältnis 2·f(A,B) / (f(A)+f(B)): Bei gleich vielen gemeinsamen Belegen gewinnt das Paar, das sonst kaum mit anderen Wörtern vorkommt.',
        },
      },
      merksatz: 'Fest ist, was gemessen an allen Vorkommen oft zusammensteht.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-problem-datenblick-lk', station: 1, format: 'F5', level: 'LK', source: 'corpus-template',
    kern: 'haeufig-und-fest',
    prompt: 'Deute die Datenlage zu „Problem“: Welche Verbindung ist häufig, welche fest – und was folgt daraus methodisch?',
    metasprache: ['logDice', 'Assoziationsstärke', 'Korpusvergleich', 'Kookkurrenz'],
    corpusQuery: Q_PROBLEM_ADJ,
    bindings: { tableRows: ['logDice:1', 'logDice:2', 'freq:1', 'logDice:3', 'typ:last'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Ordne die Verbindungen ein: häufig, fest oder beides?', kind: 'compare' },
        { id: 'q2', text: 'Begründe, warum das häufigste Adjektiv nicht automatisch das festeste ist.', kind: 'explain' },
        { id: 'q3', text: 'Nenne zwei Dinge, die ein hoher logDice NICHT garantiert.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              '„{{freq:1.lemma}}“ ist am häufigsten (f {{freq:1.frequency}})',
              '„{{logDice:1.lemma}}“ ist am festesten gebunden (logDice {{logDice:1.logDice}})',
              'typisch ist eine Verbindung, wenn sie bei beiden Werten weit oben steht',
            ],
            minHits: 2,
          },
        },
        q2: {
          rubric: {
            criteria: [
              'die Frequenz zählt nur, wie oft beide Wörter zusammenstehen',
              'der logDice setzt diese Zahl ins Verhältnis zum Vorkommen jedes Worts für sich',
              '„{{freq:1.lemma}}“ steht bei sehr vielen Nomen, darum sinkt der Anteil für „Problem“',
            ],
            minHits: 2,
          },
        },
        q3: {
          rubric: {
            criteria: ['nichts über Bedeutung und Stilwert', 'nichts darüber, ob der Ausdruck im Kontext passt', 'nichts darüber, ob andere Texte dasselbe ergäben (Zusammensetzung des Korpus)'],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt. „{{logDice:1.lemma}}“ (logDice {{logDice:1.logDice}}) ist am festesten an „Problem“ gebunden, „{{freq:1.lemma}}“ (f {{freq:1.frequency}}) am häufigsten. Beide Zahlen sagen nichts über Bedeutung, Kontext oder die Zusammensetzung des Korpus.',
          onWrong: 'Trenne „Wie oft?“ (Frequenz) von „Wie fest?“ (logDice). Eine hohe Zahl ist kein Urteil über Bedeutung oder Angemessenheit.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-erfolg-datenblick-lk', station: 1, format: 'F5', level: 'LK', source: 'corpus-template',
    // Sonderfall: „groß“ führt bei „Erfolg“ beide Werte an, anders als bei „Fehler“ und „Problem“.
    kern: 'haeufig-und-fest',
    prompt: 'Bei „Fehler“ und „Problem“ ist „groß“ das häufigste Adjektiv, aber nicht das festeste. Prüfe, wie es bei „Erfolg“ ist, und deute den Befund.',
    metasprache: ['logDice', 'Assoziationsstärke', 'Korpusvergleich', 'Kookkurrenz'],
    corpusQuery: Q_ERFOLG_ADJ,
    bindings: { tableRows: ['logDice:1', 'logDice:2', 'logDice:3', 'freq:2', 'typ:last'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Welches Adjektiv führt bei beiden Werten?', kind: 'pick-row' },
        { id: 'q2', text: '„groß“ steht bei sehr vielen Nomen. Warum ist sein logDice bei „Erfolg“ trotzdem so hoch?', kind: 'explain' },
        { id: 'q3', text: 'Nenne zwei Dinge, die ein hoher logDice NICHT garantiert.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: '@ref:logDice:1',
        q2: {
          rubric: {
            criteria: ['logDice setzt das gemeinsame Vorkommen ins Verhältnis zum Vorkommen jedes Worts für sich', '„{{logDice:1.lemma}}“ und „Erfolg“ stehen so oft zusammen (f {{logDice:1.frequency}}), dass auch der Anteil hoch ist', 'häufig und fest können also zusammenfallen'],
            minHits: 1,
          },
        },
        q3: {
          rubric: {
            criteria: ['nichts über Bedeutung und Stilwert', 'nichts darüber, ob der Ausdruck im Kontext passt', 'nichts darüber, ob andere Texte dasselbe ergäben (Zusammensetzung des Korpus)'],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt. „{{logDice:1.lemma}}“ ist bei „Erfolg“ das häufigste (f {{logDice:1.frequency}}) und das festeste Adjektiv (logDice {{logDice:1.logDice}}). Ein Allerweltswort kann also fest gebunden sein – es kommt auf das Nomen an.',
          onWrong: 'Trenne „Wie oft?“ (Frequenz) von „Wie fest?“ (logDice). Eine hohe Zahl ist kein Urteil über Bedeutung oder Angemessenheit.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  {
    id: 's1-f5-beitrag-datenblick-lk', station: 1, format: 'F5', level: 'LK', source: 'corpus-template',
    kern: 'haeufig-und-fest',
    // Sonderfall: „leisten“ ist bei „Beitrag“ zugleich das häufigste und das festeste Verb.
    prompt: 'Deute die Datenlage zu „Beitrag“: Ein Verb ist zugleich das häufigste und das festeste. Was bedeutet das – und wo läge der Unterschied bei einem Nomen wie „Problem“?',
    metasprache: ['logDice', 'Assoziationsstärke', 'Frequenz'],
    corpusQuery: Q_BEITRAG_VERB,
    bindings: { tableRows: ['logDice:1', 'logDice:2', 'logDice:3', 'typ:last'] },
    payload: {
      table: '@from:bindings.tableRows',
      columns: ['verbindung', 'frequency', 'logDice'],
      questions: [
        { id: 'q1', text: 'Was bedeutet es, wenn dasselbe Verb zugleich das häufigste und das festeste ist?', kind: 'explain' },
        { id: 'q2', text: 'Bei „Problem“ sind die häufigste und die festeste Verbindung verschieden, bei „Beitrag“ nicht. Erkläre den Unterschied.', kind: 'explain' },
      ],
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              '„{{logDice:1.lemma}}“ steht sehr oft bei „Beitrag“ (f {{logDice:1.frequency}}) und auch gemessen an allen seinen Vorkommen auffallend oft',
              'häufig und fest schließen sich nicht aus; was beides ist, ist besonders typisch',
            ],
            minHits: 1,
          },
        },
        q2: {
          rubric: {
            criteria: [
              'bei „Problem“ steht das häufigste Adjektiv („groß“) auch bei sehr vielen anderen Nomen → niedrigerer logDice',
              'bei „Beitrag“ entfällt ein großer Teil der Vorkommen von „{{logDice:1.lemma}}“ auf dieses Nomen → hoher logDice',
              'die Frage ist immer: Verteilt sich das Wort auf viele Nomen oder nicht?',
            ],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt – „{{logDice:1.lemma}}“ ist an „Beitrag“ sehr fest gebunden (logDice {{logDice:1.logDice}}) und zugleich das häufigste Verb. Bei „Problem“ fällt beides auseinander, weil „groß“ bei sehr vielen Nomen steht.',
          onWrong: 'Frag nach beiden Werten: wie oft und wie fest? „{{logDice:1.lemma}}“ führt bei „Beitrag“ beide an, „groß“ bei „Problem“ nur den ersten.',
        },
      },
      merksatz: 'Häufig und fest schließen sich nicht aus.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'bubenhofer-2015', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },
]

export const station1 = { station: STATION, tasks: TASKS }
export default station1
