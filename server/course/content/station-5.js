/**
 * server/course/content/station-5.js
 *
 * Aufgaben-Items für Station ⑤ „Belegen statt raten“ (AP10/AP21-QA-Redesign).
 *
 * NEUE IDENTITÄT (AP21-QA): forschendes Lernen / data-driven learning. Nicht
 * „Profil ansehen“ (das unklare „Schau im Profil nach“ der QA), sondern ein
 * echter Forschungszyklus an ECHTEN Belegen:
 *   Hypothese (vor dem Befund) → am Korpus/Beleg prüfen → Befund deuten →
 *   begründet Stellung nehmen → Geltung des eigenen Befunds beurteilen.
 *
 * Abgrenzung: ④ durchschaut/kritisiert das Werkzeug (rezeptiv); ⑤ wendet es im
 * selbstgesteuerten Zyklus an (produktiv) und beurteilt die Validität des
 * EIGENEN Befunds. Einzige Station mit von-Brand-Modell 2 (Erarbeitetes anwenden).
 *
 * Differenzierung: DaZ/SekI qualitativ OHNE logDice (Vermutung an echten Sätzen
 * prüfen). Sek II voller Zyklus mit logDice. LK + Stellungnahme + Methodenkritik
 * (Absence ≠ Absence; Geltungsbereich des Befunds).
 *
 * Sprachregelung: häufig = Belege · fest = logDice · typisch = häufig und fest (wie Station ①).
 * „Starker Regen“ ist gutes Deutsch und im Korpus häufiger als „strömender Regen“ – nie als Fehler werten.
 */

const STATION = {
  id: 's5',
  orderNo: 5,
  title: 'Korpusbelege',
  ipa: 'ʁeˈʃɛʁʃə',
  category: 'wortprofil',
  beamerConfig: { slideTracks: ['logdice'] },
}

const Q_REGEN_ADJ   = { lemma: 'Regen',      pos: 'Substantiv', relation: 'ATTR',  minFrequency: 5, limit: 25, exclude: ['gefallen', 'verbündet'], filter: { singleWordOnly: true } }
const Q_FEHLER_VERB = { lemma: 'Fehler',     pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_BEST_VERB   = { lemma: 'Bestellung', pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, exclude: ['bekennengeben'], filter: { singleWordOnly: true } }
const Q_FRAGE_VERB     = { lemma: 'Frage',    pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_ZIEL_VERB      = { lemma: 'Ziel',     pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_GESPRAECH_VERB = { lemma: 'Gespräch', pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_BEITRAG_VERB   = { lemma: 'Beitrag',  pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_REDE_VERB      = { lemma: 'Rede',     pos: 'Substantiv', relation: '~OBJA', minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_WETTER_ADJ     = { lemma: 'Wetter',   pos: 'Substantiv', relation: 'ATTR',  minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }
const Q_APPLAUS_ADJ    = { lemma: 'Applaus',  pos: 'Substantiv', relation: 'ATTR',  minFrequency: 5, limit: 25, filter: { singleWordOnly: true } }

// Zeilen zum Antippen: Die Lösung vergleicht den ganzen Zeilentext, darum stehen beide an einer Stelle
const ZEILE_GILT = 'A · „In den Texten dieses Korpus ist strömender Regen eine typische Verbindung.“'
const ZEILE_VIELE_BELEGE = 'Verbindung Y: 900 Belege, logDice mittel'

const TASKS = [
  // ════════════════ DaZ · behaupten → an echten Sätzen prüfen ════════════════

  // Vermutung an der Konkordanz prüfen (statt „Schau im Profil nach“).
  {
    id: 's5-f2-vermutung-daz', station: 5, format: 'F2', level: 'DaZ', source: 'corpus-template',
    kern: 'vermutung-pruefen',
    prompt: 'Sagt man „einen Fehler machen“ oder „einen Fehler tun“? Rate nicht – schau in echte Sätze. Welches Verb steht in allen Sätzen bei „Fehler“?',
    metasprache: ['Vermutung', 'Beleg', 'prüfen'],
    corpusQuery: Q_FEHLER_VERB,
    bindings: { answer: ['freq:1'], weitere: ['neben:tun', 'neben:nehmen'] },
    payload: {
      kwic: { partner: '{{freq:1.lemma}}', limit: 4 },
      options: '@from:bindings',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { correctOptionId: '@from:bindings.answer' },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – in den echten Sätzen steht „{{freq:1.lemma}}“, nicht „tun“. So prüfst du eine Vermutung: am Beleg, nicht im Bauchgefühl.',
          onWrong: 'Lies die Sätze noch einmal: Welches Verb steht in allen Sätzen bei „Fehler“? Es ist „{{freq:1.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  // Den belegten Partner im echten Satz markieren.
  {
    id: 's5-f2-markieren-daz', station: 5, format: 'F2', level: 'DaZ', source: 'corpus-template',
    kern: 'beleg-markieren',
    prompt: 'Markiere im echten Beispielsatz genau zwei Wörter: das Nomen „Bestellung“ und sein Verb.',
    metasprache: ['Beleg', 'prüfen'],
    corpusQuery: Q_BEST_VERB,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Bestellung', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Verb', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Genau – „Bestellung {{top.lemma}}“ gehört zusammen. Der echte Satz belegt es.',
          onWrong: 'Zusammen gehören „Bestellung“ und eine Form von „{{top.lemma}}“. Im Satz kann das Verb anders aussehen als in der Grundform.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  {
    id: 's5-f2-vermutung2-daz', station: 5, format: 'F2', level: 'DaZ', source: 'corpus-template',
    kern: 'vermutung-pruefen',
    prompt: 'Sagt man „eine Frage stellen“ oder „eine Frage machen“? Rate nicht – schau in echte Sätze. Welches Verb steht in allen Sätzen bei „Frage“?',
    metasprache: ['Vermutung', 'Beleg', 'prüfen'],
    corpusQuery: Q_FRAGE_VERB,
    bindings: { answer: ['freq:1'], weitere: ['neben:machen', 'neben:geben'] },
    payload: {
      kwic: { partner: '{{freq:1.lemma}}', limit: 4, ohne: 'in Frage' },
      options: '@from:bindings',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { correctOptionId: '@from:bindings.answer' },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – in den echten Sätzen steht „{{freq:1.lemma}}“. So prüfst du eine Vermutung: am Beleg, nicht im Bauchgefühl.',
          onWrong: 'Lies die Sätze noch einmal: Welches Verb steht in allen Sätzen bei „Frage“? Es ist „{{freq:1.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  {
    id: 's5-f2-vermutung3-daz', station: 5, format: 'F2', level: 'DaZ', source: 'corpus-template',
    kern: 'vermutung-pruefen',
    prompt: 'Sagt man „ein Ziel erreichen“ oder „ein Ziel schaffen“? Rate nicht – schau in echte Sätze. Welches Verb steht in allen Sätzen bei „Ziel“?',
    metasprache: ['Vermutung', 'Beleg', 'prüfen'],
    corpusQuery: Q_ZIEL_VERB,
    bindings: { answer: ['freq:1'], weitere: ['neben:schaffen', 'neben:tun'] },
    payload: {
      kwic: { partner: '{{freq:1.lemma}}', limit: 4 },
      options: '@from:bindings',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { correctOptionId: '@from:bindings.answer' },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Richtig – in den echten Sätzen steht „{{freq:1.lemma}}“. Belege zeigen, was man wirklich sagt.',
          onWrong: 'Lies die Sätze noch einmal: Welches Verb steht in allen Sätzen bei „Ziel“? Es ist „{{freq:1.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  {
    id: 's5-f2-markieren2-daz', station: 5, format: 'F2', level: 'DaZ', source: 'corpus-template',
    kern: 'beleg-markieren',
    prompt: 'Markiere im echten Beispielsatz genau zwei Wörter: das Nomen „Gespräch“ und sein Verb.',
    metasprache: ['Beleg', 'prüfen'],
    corpusQuery: Q_GESPRAECH_VERB,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Gespräch', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Verb', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Genau – „Gespräch {{top.lemma}}“ gehört zusammen. Der echte Satz belegt es.',
          onWrong: 'Zusammen gehören „Gespräch“ und eine Form von „{{top.lemma}}“. Im Satz kann das Verb anders aussehen als in der Grundform.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  {
    id: 's5-f2-markieren3-daz', station: 5, format: 'F2', level: 'DaZ', source: 'corpus-template',
    kern: 'beleg-markieren',
    prompt: 'Markiere im echten Beispielsatz genau zwei Wörter: das Nomen „Beitrag“ und sein Verb.',
    metasprache: ['Beleg', 'prüfen'],
    corpusQuery: Q_BEITRAG_VERB,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Beitrag', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Verb', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        DaZ: {
          onCorrect: 'Genau – „Beitrag {{top.lemma}}“ gehört zusammen. Der echte Satz belegt es.',
          onWrong: 'Zusammen gehören „Beitrag“ und eine Form von „{{top.lemma}}“. Im Satz kann das Verb anders aussehen als in der Grundform.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  // ════════════════ SekI · einfache Hypothese am Profil/Beleg prüfen ════════════════

  {
    id: 's5-f1-vermutung-seki', station: 5, format: 'F1', level: 'SekI', source: 'corpus-template',
    kern: 'vermutung-zuordnen',
    prompt: 'Du vermutest, welche Adjektive typisch zu „Regen“ passen. Ziehe nur die passenden auf das Wort – manche passen nicht dazu.',
    metasprache: ['Vermutung', 'prüfen'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['typ:1', 'typ:2', 'typ:3'], weitere: ['neben:dick', 'neben:hart', 'neben:fest', 'neben:laut'] },
    payload: {
      anchors: [{ id: 'a1', label: 'Regen' }],
      candidates: '@from:bindings',
      multiplePerAnchor: true,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: '@from:bindings.answer' } },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„{{top.lemma}}er Regen“ ist eine typische Verbindung – das Profil bestätigt deine Vermutung.',
          onWrong: '„{{selected.lemma}}“ sagt man hier nicht. Typisch ist z. B. „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'korpus' }],
  },

  {
    id: 's5-f2-markieren-seki', station: 5, format: 'F2', level: 'SekI', source: 'corpus-template',
    kern: 'beleg-markieren',
    prompt: 'Prüfe deine Vermutung am echten Beleg: Markiere genau zwei Wörter: „Regen“ und sein typisches Adjektiv.',
    metasprache: ['Beleg', 'prüfen'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Regen', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Adjektiv', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: 'Genau – „{{top.lemma}}er Regen“ ist die typische Verbindung im Beleg.',
          onWrong: 'Zusammen gehören „Regen“ und „{{top.lemma}}“. Im Satz hat das Adjektiv eine Endung.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  {
    id: 's5-f3-hypothese-pruefen-seki', station: 5, format: 'F3', level: 'SekI', source: 'corpus-template',
    kern: 'hypothese-pruefen',
    prompt: 'Du hörst nur das Adjektiv, das Nomen fehlt noch: Bei welchem denkst du sofort an „Regen“? Wähle und begründe. Die Belege danach zeigen, ob deine Vermutung passt.',
    metasprache: ['Vermutung', 'prüfen', 'Befund'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['logDice:1'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      frame: '___ Regen',
      compareDimension: 'bindung',
      variants: '@from:bindings.contrastPair',
      requireJustification: true,
      belegContext: { lemma: 'Regen', partner: '{{logDice:1.lemma}}', adjacent: true, limit: 3 },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      preferred: '@from:bindings.answer',
      rubric: {
        criteria: ['wählt „{{logDice:1.lemma}}“: Das Wort steht fast nur bei wenigen Nomen, allen voran „Regen“', 'erkennt: „{{freq:1.lemma}}“ passt auch zu „Regen“, aber ebenso zu Wind, Kaffee oder Verkehr'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: 'Genau – „{{logDice:1.lemma}}“ hängt fest mit „Regen“ zusammen. „{{freq:1.lemma}}“ ist auch richtig und im Korpus sogar häufiger, steht aber ebenso bei Wind, Kaffee oder Verkehr.',
          onWrong: '„{{freq:1.lemma}}“ passt zu „Regen“, aber auch zu Wind, Kaffee oder Verkehr. Bei „{{logDice:1.lemma}}“ denkt man gleich an „Regen“: Die beiden hängen fester zusammen.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }],
  },

  {
    id: 's5-f1-vermutung2-seki', station: 5, format: 'F1', level: 'SekI', source: 'corpus-template',
    kern: 'vermutung-zuordnen',
    prompt: 'Du vermutest, welche Adjektive typisch zu „Wetter“ passen. Ziehe nur die passenden auf das Wort – manche passen nicht dazu.',
    metasprache: ['Vermutung', 'prüfen'],
    corpusQuery: Q_WETTER_ADJ,
    bindings: { answer: ['typ:1', 'typ:2', 'typ:3'], weitere: ['neben:laut', 'neben:falsch', 'neben:tief', 'neben:dünn'] },
    payload: {
      anchors: [{ id: 'a1', label: 'Wetter' }],
      candidates: '@from:bindings',
      multiplePerAnchor: true,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: '@from:bindings.answer' } },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„{{top.lemma}}es Wetter“ ist eine typische Verbindung – das Profil bestätigt deine Vermutung.',
          onWrong: '„{{selected.lemma}}“ sagt man hier nicht. Typisch ist z. B. „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'korpus' }],
  },

  {
    id: 's5-f2-markieren2-seki', station: 5, format: 'F2', level: 'SekI', source: 'corpus-template',
    kern: 'beleg-markieren',
    prompt: 'Prüfe deine Vermutung am echten Beleg: Markiere genau zwei Wörter: „Rede“ und sein typisches Verb.',
    metasprache: ['Beleg', 'prüfen'],
    corpusQuery: Q_REDE_VERB,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Rede', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Verb', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: 'Genau – „Rede {{top.lemma}}“ ist die typische Verbindung im Beleg.',
          onWrong: 'Zusammen gehören „Rede“ und eine Form von „{{top.lemma}}“. Im Satz kann das Verb anders aussehen: „hielt“ und „gehalten“ kommen von „halten“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline-schnupper', kontext: 'beleg-satz' }],
  },

  {
    id: 's5-f3-hypothese-pruefen2-seki', station: 5, format: 'F3', level: 'SekI', source: 'corpus-template',
    kern: 'hypothese-pruefen',
    prompt: 'Viele tippen bei „ein Ziel ___“ auf „schaffen“. Welches Verb ist typisch für „Ziel“? Begründe. Die Belege danach zeigen, ob deine Vermutung passt.',
    metasprache: ['Vermutung', 'prüfen', 'Befund'],
    corpusQuery: Q_ZIEL_VERB,
    bindings: { answer: ['typ:1'], contrastPair: ['typ:1', 'neben:schaffen'] },
    payload: {
      frame: 'ein Ziel ___',
      compareDimension: 'typikalitaet',
      variants: '@from:bindings.contrastPair',
      requireJustification: true,
      belegContext: { lemma: 'Ziel', partner: '{{top.lemma}}', limit: 3 },
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      preferred: '@from:bindings.answer',
      rubric: {
        criteria: ['wählt „{{top.lemma}}“ als typisch', 'erkennt, dass die erste Vermutung nicht die typischste Verbindung sein muss'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        SekI: {
          onCorrect: '„Ziel {{top.lemma}}“ ist die typische Verbindung – die Belege zeigen es, nicht das Bauchgefühl.',
          onWrong: 'Prüfe am Beleg statt zu raten: Typisch ist „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }],
  },

  // ════════════════ SekII · voller Forschungszyklus (logDice) ════════════════

  // Schritt: Hypothese bilden → Profil befragen.
  {
    id: 's5-f1-zuordnen-sek2', station: 5, format: 'F1', level: 'SekII', source: 'corpus-template',
    kern: 'profil-befragen',
    prompt: 'Forschungszyklus, Schritt 1–2: Notiere zuerst (innerlich) deine Hypothese, dann ordne zu: Welche Adjektive stehen im Korpus typischerweise bei „Regen“?',
    metasprache: ['Hypothese', 'Befund', 'Beleg'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['typ:1', 'typ:2', 'typ:3', 'typ:4'], weitere: ['neben:dick', 'neben:hart', 'neben:fest', 'neben:dünn'] },
    payload: {
      anchors: [{ id: 'a1', label: 'Regen' }],
      candidates: '@from:bindings',
      multiplePerAnchor: true,
    },
    display: { showMetrics: false, metric: 'none' },
    solution: { map: { a1: '@from:bindings.answer' } },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Richtig. Am häufigsten ist „{{freq:1.lemma}}“ (f {{freq:1.frequency}}), am festesten „{{logDice:1.lemma}}“ (logDice {{logDice:1.logDice}}).',
          onWrong: '„{{selected.lemma}}“ steht nicht im Profil von „Regen“. Am häufigsten ist „{{freq:1.lemma}}“, am festesten „{{logDice:1.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  // Schritt: Befund am echten Beleg prüfen.
  {
    id: 's5-f2-markieren-sek2', station: 5, format: 'F2', level: 'SekII', source: 'corpus-template',
    kern: 'beleg-pruefen',
    prompt: 'Forschungszyklus, Schritt 3: Prüfe deinen Befund am echten Beleg. Markiere genau zwei Wörter: „Regen“ und „{{top.lemma}}“ in der Form, in der es im Satz steht.',
    metasprache: ['Befund', 'Beleg'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Regen', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: true, metric: 'both' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Adjektiv', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Genau – „{{top.lemma}}“ + „Regen“ (logDice {{top.logDice}}) steht so auch im echten Beleg.',
          onWrong: 'Zusammen gehören „Regen“ und eine Form von „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline', kontext: 'beleg-satz' }],
  },

  // Schritt: Abweichung zwischen Hypothese und Befund deuten.
  {
    id: 's5-f3-befund-deuten-sek2', station: 5, format: 'F3', level: 'SekII', source: 'corpus-template',
    kern: 'befund-deuten',
    prompt: 'Forschungszyklus, Schritt 4: Eine Hypothese lautet: „Am festesten gehört ‚{{freq:1.lemma}}‘ zu ‚Regen‘.“ Welches Adjektiv ist laut Befund fester gebunden? Deute die Abweichung.',
    metasprache: ['Hypothese', 'Befund', 'Frequenz', 'logDice'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['logDice:1'], contrastPair: ['freq:1', 'logDice:1'] },
    payload: {
      frame: '___ Regen',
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
          'erklärt: „{{freq:1.lemma}}“ ist häufiger, steht aber auch bei vielen anderen Nomen',
          'trennt die Fragen: Was ist häufig? Was ist fest?',
        ],
        minHits: 2,
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: '„{{logDice:1.lemma}}“ ist mit logDice {{logDice:1.logDice}} am festesten an „Regen“ gebunden. „{{freq:1.lemma}}“ ist dafür am häufigsten (f {{freq:1.frequency}}). Die Hypothese war also nicht abwegig: Sie trifft auf die Häufigkeit zu, nicht auf die Festigkeit.',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ hat logDice {{selected.logDice}}. „{{logDice:1.lemma}}“ ({{logDice:1.logDice}}) ist fester gebunden, „{{freq:1.lemma}}“ häufiger. Beide Verbindungen sind richtig.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  // Schritt: begründet Stellung nehmen (Zyklus-Abschluss).
  {
    id: 's5-f4-stellung-sek2', station: 5, format: 'F4', level: 'SekII', source: 'corpus-template',
    kern: 'stellung-nehmen',
    prompt: 'Forschungszyklus, Schritt 5: „Bei dem Unwetter fiel ___ Regen.“ Mehrere Adjektive passen. Wähle das am festesten gebundene und begründe mit deinem Befund.',
    metasprache: ['Befund', 'Stellungnahme', 'logDice'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['logDice:1'], near: { rankRange: [1, 4] }, weitere: ['freq:1'] },
    payload: {
      sentence: 'Bei dem Unwetter fiel ___ Regen.',
      options: '@from:bindings',
      requireJustification: true,
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      correctOptionId: '@from:bindings.answer',
      rubric: {
        criteria: ['wählt „{{logDice:1.lemma}}“', 'begründet mit dem Korpusbefund (logDice)'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Richtig – „{{logDice:1.lemma}}“ ist am festesten an „Regen“ gebunden (logDice {{logDice:1.logDice}}). Am häufigsten ist „{{freq:1.lemma}}“ (f {{freq:1.frequency}}).',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ (logDice {{selected.logDice}}) passt auch, ist aber lockerer gebunden als „{{logDice:1.lemma}}“ ({{logDice:1.logDice}}).',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }],
  },

  // Schritt: Befund am echten Beleg prüfen (weiterer Anker).
  {
    id: 's5-f2-markieren2-sek2', station: 5, format: 'F2', level: 'SekII', source: 'corpus-template',
    kern: 'beleg-pruefen',
    prompt: 'Forschungszyklus, Schritt 3: Prüfe deinen Befund am echten Beleg. Markiere genau zwei Wörter: „Beitrag“ und „{{top.lemma}}“ in der Form, in der es im Satz steht.',
    metasprache: ['Befund', 'Beleg'],
    corpusQuery: Q_BEITRAG_VERB,
    bindings: { answer: ['typ:1'] },
    payload: {
      belegQuery: { lemma: 'Beitrag', partner: '{{top.lemma}}', source: 'belege.db' },
      markTask: 'kollokation',
    },
    display: { showMetrics: true, metric: 'both' },
    solution: { spans: [{ label: 'Nomen', rolle: 'basis' }, { label: 'Verb', rolle: 'kollokator' }] },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Genau – „Beitrag {{top.lemma}}“ (logDice {{top.logDice}}) steht auch im echten Beleg. Kein anderes Verb ist an „Beitrag“ so fest gebunden.',
          onWrong: 'Zusammen gehören „Beitrag“ und eine Form von „{{top.lemma}}“.',
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'korpus-pipeline', kontext: 'beleg-satz' }],
  },

  // Schritt: begründet Stellung nehmen (weiterer Anker).
  {
    id: 's5-f4-stellung2-sek2', station: 5, format: 'F4', level: 'SekII', source: 'corpus-template',
    kern: 'stellung-nehmen',
    prompt: 'Forschungszyklus, Schritt 5: „Für das Wochenende ist ___ Wetter angesagt.“ Mehrere Adjektive passen. Wähle das am festesten gebundene und begründe mit deinem Befund.',
    metasprache: ['Befund', 'Stellungnahme', 'logDice'],
    corpusQuery: Q_WETTER_ADJ,
    bindings: { answer: ['logDice:1'], near: { rankRange: [1, 4] }, weitere: ['freq:1'] },
    payload: {
      sentence: 'Für das Wochenende ist ___ Wetter angesagt.',
      options: '@from:bindings',
      requireJustification: true,
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      correctOptionId: '@from:bindings.answer',
      rubric: {
        criteria: ['wählt „{{logDice:1.lemma}}“', 'begründet mit dem Korpusbefund (logDice)'],
        minHits: 1,
      },
    },
    feedback: {
      byLevel: {
        SekII: {
          onCorrect: 'Richtig – „{{logDice:1.lemma}}“ ist bei „Wetter“ beides: am festesten gebunden (logDice {{logDice:1.logDice}}) und am häufigsten (f {{logDice:1.frequency}}).',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ (logDice {{selected.logDice}}) passt auch, ist aber lockerer gebunden als „{{logDice:1.lemma}}“ ({{logDice:1.logDice}}).',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }],
  },

  // ════════════════ LK · Stellungnahme + Methodenkritik am eigenen Befund ════════════════

  {
    id: 's5-f4-stellung-lk', station: 5, format: 'F4', level: 'LK', source: 'corpus-template',
    kern: 'datengestuetzte-stellungnahme',
    prompt: '„Bei dem Unwetter fiel ___ Regen.“ Mehrere Adjektive passen. Wähle das am festesten gebundene und ordne den Befund in einer kurzen Stellungnahme ein.',
    metasprache: ['Befund', 'Stellungnahme', 'Validität'],
    corpusQuery: Q_REGEN_ADJ,
    bindings: { answer: ['logDice:1'], near: { rankRange: [1, 4] }, weitere: ['freq:1'] },
    payload: {
      sentence: 'Bei dem Unwetter fiel ___ Regen.',
      options: '@from:bindings',
      requireJustification: true,
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      correctOptionId: '@from:bindings.answer',
      rubric: {
        criteria: [
          'wählt „{{logDice:1.lemma}}“ und stützt sich auf den logDice-Befund',
          'ordnet die Aussagekraft ein (z. B. Frequenzhöhe, Eindeutigkeit)',
        ],
        minHits: 2,
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt – „{{logDice:1.lemma}}“ ist am festesten an „Regen“ gebunden (logDice {{logDice:1.logDice}}), am häufigsten ist „{{freq:1.lemma}}“ (f {{freq:1.frequency}}). Eine gute Stellungnahme nennt auch die Belastbarkeit des Befunds.',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ (logDice {{selected.logDice}}) passt auch, ist aber lockerer an „Regen“ gebunden als „{{logDice:1.lemma}}“ ({{logDice:1.logDice}}). Benenne in der Stellungnahme auch die Grenzen des Befunds.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  // Methodenkritik 1: Aus Nichtvorkommen folgt nichts (Absence ≠ Absence).
  {
    id: 's5-f5-absence-lk', station: 5, format: 'F5', level: 'LK', source: 'static',
    kern: 'absence-of-evidence',
    prompt: 'Jemand behauptet: „Eine Reise antreten gibt es nicht – in meinen 10 Chatnachrichten habe ich keinen einzigen Beleg gefunden.“ Beurteile diesen Schluss.',
    metasprache: ['Beleg', 'Validität', 'Generalisierung'],
    payload: {
      table: [
        { verbindung: 'Korpus A: 10 eigene Chatnachrichten – kein Beleg für „eine Reise antreten“' },
        { verbindung: 'Korpus B: 2 Mrd. Wörter Zeitungs-/Literaturtexte – zahlreiche Belege' },
      ],
      columns: ['verbindung'],
      questions: [
        { id: 'q1', text: 'Ist der Schluss „gibt es nicht“ gültig? Begründe, was aus dem Nichtvorkommen in einem kleinen Korpus folgt – und was nicht.', kind: 'explain' },
        { id: 'q2', text: 'Welche zwei Eigenschaften müsste ein Korpus haben, damit ein Nichtvorkommen überhaupt etwas bedeutet?', kind: 'explain' },
      ],
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              'der Schluss ist ungültig: aus Nichtvorkommen folgt nicht „gibt es nicht“ (absence of evidence ≠ evidence of absence)',
              '10 Nachrichten sind viel zu klein; seltene Verbindungen brauchen große Korpora',
              'ein Befund gilt zunächst nur für das untersuchte Korpus, nicht für „die Sprache“',
            ],
            minHits: 2,
          },
        },
        q2: {
          rubric: {
            criteria: ['ausreichende Größe (sonst fehlen seltene Phänomene)', 'passende Zusammensetzung/Textsorte zur Frage'],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt – aus dem Nichtvorkommen in 10 Nachrichten folgt nichts. Seltene Verbindungen brauchen große Korpora; ein Befund gilt erst einmal nur für das untersuchte Korpus.',
          onWrong: 'Trenne „nicht gefunden“ von „gibt es nicht“. 10 Nachrichten sind viel zu klein – absence of evidence ist nicht evidence of absence.',
        },
      },
      merksatz: 'Nicht gefunden heißt nicht: gibt es nicht.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  // Methodenkritik 2: Geltungsbereich des eigenen Befunds.
  {
    id: 's5-f5-geltung-lk', station: 5, format: 'F5', level: 'LK', source: 'static',
    kern: 'geltungsbereich',
    prompt: 'Du hast an unserem Korpus (vor allem Wikipedia, Zeitungen, historische Schulbücher und Parlamentsprotokolle) herausgefunden: „strömender Regen“ ist eine typische Verbindung. Für welche Aussage darf dein Befund gelten?',
    metasprache: ['Geltungsbereich', 'Validität', 'Korpusabhängigkeit'],
    payload: {
      table: [
        { verbindung: ZEILE_GILT },
        { verbindung: 'B · „Alle Deutschsprachigen sagen heute immer strömender Regen.“' },
      ],
      columns: ['verbindung'],
      questions: [
        { id: 'q1', text: 'Welche Aussage ist durch deinen Befund gedeckt?', kind: 'pick-row' },
        { id: 'q2', text: 'Was müsstest du tun, um auch über gesprochene Gegenwartssprache eine Aussage treffen zu dürfen?', kind: 'explain' },
      ],
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      answers: {
        q1: ZEILE_GILT,
        q2: {
          rubric: {
            criteria: [
              'ein passendes Korpus heranziehen (gesprochene Gegenwartssprache)',
              'Befund gilt nur für das untersuchte Korpus – keine unzulässige Verallgemeinerung',
            ],
            minHits: 1,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Richtig – dein Befund deckt nur die Texte des untersuchten Korpus. Für gesprochene Gegenwartssprache bräuchtest du ein anderes Korpus. Befunde sind korpusabhängig.',
          onWrong: 'Aussage B verallgemeinert unzulässig. Ein Befund gilt zuerst nur für das Korpus, aus dem er stammt.',
        },
      },
      merksatz: 'Ein Befund gilt so weit wie sein Korpus.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'luedeling-walter-2009', kontext: 'fachlich' }, { key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },

  {
    id: 's5-f4-stellung2-lk', station: 5, format: 'F4', level: 'LK', source: 'corpus-template',
    kern: 'datengestuetzte-stellungnahme',
    prompt: '„Am Ende der Aufführung gab es ___ Applaus.“ Mehrere Adjektive passen. Wähle das am festesten gebundene und ordne den Befund in einer kurzen Stellungnahme ein.',
    metasprache: ['Befund', 'Stellungnahme', 'Validität'],
    corpusQuery: Q_APPLAUS_ADJ,
    bindings: { answer: ['logDice:1'], near: { rankRange: [1, 4] }, weitere: ['freq:1'] },
    payload: {
      sentence: 'Am Ende der Aufführung gab es ___ Applaus.',
      options: '@from:bindings',
      requireJustification: true,
      belegContext: { lemma: 'Applaus', partner: '{{logDice:1.lemma}}', adjacent: true, limit: 3 },
    },
    display: { showMetrics: true, metric: 'both' },
    solution: {
      correctOptionId: '@from:bindings.answer',
      rubric: {
        criteria: [
          'wählt „{{logDice:1.lemma}}“ und stützt sich auf den logDice-Befund',
          'ordnet die Aussagekraft ein (z. B. Frequenzhöhe, Textsortenbindung)',
        ],
        minHits: 2,
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt – „{{logDice:1.lemma}}“ ist am festesten an „Applaus“ gebunden (logDice {{logDice:1.logDice}}), am häufigsten ist „{{freq:1.lemma}}“ (f {{freq:1.frequency}}). Eine gute Stellungnahme nennt auch die Belastbarkeit (z. B. eher Feuilleton-/Berichts-Sprache).',
          onChoice: {
            '@selected': '„{{selected.lemma}}“ (logDice {{selected.logDice}}) passt auch, ist aber lockerer an „Applaus“ gebunden als „{{logDice:1.lemma}}“ ({{logDice:1.logDice}}). Benenne in der Stellungnahme auch die Grenzen des Befunds.',
          },
        },
      },
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'malloggi-2021', kontext: 'fachlich' }, { key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  // Methodenkritik 3: Repräsentativität – ein Befund gilt nur für seine Textsorte.
  {
    id: 's5-f5-repraesentativitaet-lk', station: 5, format: 'F5', level: 'LK', source: 'static',
    kern: 'repraesentativitaet-grenze',
    prompt: 'Du hast „tosender Applaus“ als typische Verbindung in einem Korpus aus Zeitungsberichten gefunden. Ein Mitschüler folgert: „Also reden auch Jugendliche im Chat so.“ Beurteile diesen Schluss.',
    metasprache: ['Repräsentativität', 'Textsorte', 'Validität'],
    payload: {
      table: [
        { verbindung: 'Korpus A: Zeitungsberichte (Feuilleton, Kultur) – „tosender Applaus“ häufig' },
        { verbindung: 'Korpus B: Chatnachrichten Jugendlicher – müsste erst untersucht werden' },
      ],
      columns: ['verbindung'],
      questions: [
        { id: 'q1', text: 'Ist der Schluss auf die Jugendsprache gültig? Begründe mit dem Begriff der Repräsentativität.', kind: 'explain' },
        { id: 'q2', text: 'Wie müsste ein Korpus zusammengesetzt sein, damit es Aussagen über Chatsprache Jugendlicher stützt?', kind: 'explain' },
      ],
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      answers: {
        q1: {
          rubric: {
            criteria: [
              'der Schluss ist ungültig: ein Zeitungskorpus repräsentiert nicht die Jugendsprache',
              'ein Befund gilt zunächst nur für die Textsorten, aus denen das Korpus besteht',
              '„tosender Applaus“ ist ein gehobener/schriftsprachlicher Ausdruck',
            ],
            minHits: 2,
          },
        },
        q2: {
          rubric: {
            criteria: ['authentische Chatnachrichten Jugendlicher enthalten', 'ausreichend groß und breit gestreut (viele Sprecher/Situationen)'],
            minHits: 1,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt – ein Zeitungskorpus ist nicht repräsentativ für Jugendsprache. „tosender Applaus“ ist schriftsprachlich; für eine Aussage über Chatsprache bräuchte man ein passend zusammengesetztes Korpus.',
          onWrong: 'Frag: Wofür ist dieses Korpus repräsentativ? Ein Befund aus Zeitungstexten gilt nicht automatisch für Jugend-Chats.',
        },
      },
      merksatz: 'Repräsentativ ist ein Korpus nur für das, woraus es besteht.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'luedeling-walter-2009', kontext: 'fachlich' }],
  },

  // Methodenkritik 4: Frequenzschwelle – seltene Befunde sind wackelig.
  {
    id: 's5-f5-frequenzschwelle-lk', station: 5, format: 'F5', level: 'LK', source: 'static',
    kern: 'frequenzschwelle',
    prompt: 'Eine Verbindung kommt im Korpus nur dreimal vor, hat aber einen hohen logDice. Wie belastbar ist dieser Befund? Beurteile.',
    metasprache: ['Frequenz', 'Validität', 'statistische Belastbarkeit'],
    payload: {
      table: [
        { verbindung: 'Verbindung X: 3 Belege, logDice hoch' },
        { verbindung: ZEILE_VIELE_BELEGE },
      ],
      columns: ['verbindung'],
      questions: [
        { id: 'q1', text: 'Welcher Befund ist statistisch belastbarer, und warum?', kind: 'pick-row' },
        { id: 'q2', text: 'Begründe, warum ein hoher logDice bei sehr geringer Frequenz mit Vorsicht zu deuten ist.', kind: 'explain' },
      ],
    },
    display: { showMetrics: false, metric: 'none' },
    solution: {
      answers: {
        q1: ZEILE_VIELE_BELEGE,
        q2: {
          rubric: {
            criteria: [
              'bei nur 3 Belegen kann Zufall den hohen logDice erzeugen (kleine Stichprobe = große Streuung)',
              'ein Maßwert ist erst ab einer gewissen Frequenz verlässlich',
              'hoher logDice + hohe Frequenz ist belastbarer als hoher logDice allein',
            ],
            minHits: 2,
          },
        },
      },
    },
    feedback: {
      byLevel: {
        LK: {
          onCorrect: 'Korrekt – drei Belege sind eine winzige Stichprobe; der hohe logDice kann Zufall sein. Verlässlich wird ein Assoziationsmaß erst mit hinreichender Frequenz. „Selten, aber stark gebunden“ ist ein Verdacht, kein Beweis.',
          onWrong: 'Denk an die Stichprobengröße: Bei drei Belegen streut jeder Wert stark. Ein hoher logDice braucht auch eine tragfähige Frequenz.',
        },
      },
      merksatz: 'Ein Maß ist nur so verlässlich wie die Zahl seiner Belege.',
      tonalitaet: 'woerterbuch-nuechtern',
    },
    beleg: [{ key: 'luedeling-walter-2009', kontext: 'fachlich' }, { key: 'bubenhofer-2015', kontext: 'fachlich' }],
  },
]

export const station5 = { station: STATION, tasks: TASKS }
export default station5
