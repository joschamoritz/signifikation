/**
 * server/course/wortform.js
 *
 * Findet ein Wortpaar in einem Belegsatz und liefert die Wortpositionen. Grundlage der
 * Markieraufgaben: Der Vergleich über Wortanfänge erkennt „traf“ nicht als „treffen“.
 *
 * Die Position des Kollokators kommt, wenn vorhanden, aus der Belegprüfung (Zeichenposition aus
 * dem Parser). Ohne sie helfen die Formen hier: schwache Verben nach Regel, starke aus der Tabelle.
 * Ein Wort zählt nur, wenn es im Satz genau einmal vorkommt – sonst wäre die Lösung nicht eindeutig.
 */

/** Wörter eines Satzes, geteilt wie in der Oberfläche (games/MarkingTask.jsx). */
export function satzWoerter(satz) {
  return String(satz ?? '').split(/\s+/).filter(Boolean)
}

/** Wort ohne Satzzeichen am Rand. */
export function ohneSatzzeichen(wort) {
  return String(wort ?? '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
}

// Stämme der starken und unregelmäßigen Verben: [Präsens 3. Person, Präteritum, Konjunktiv II, Partizip ohne „ge“]
const STARK = {
  treffen: ['triff', 'traf', 'träf', 'troffen'],
  halten: ['hält', 'hielt', 'hielt', 'halten'],
  geben: ['gib', 'gab', 'gäb', 'geben'],
  nehmen: ['nimm', 'nahm', 'nähm', 'nommen'],
  tragen: ['träg', 'trug', 'trüg', 'tragen'],
  greifen: ['greif', 'griff', 'griff', 'griffen'],
  schließen: ['schließ', 'schloss', 'schlöss', 'schlossen'],
  werfen: ['wirf', 'warf', 'würf', 'worfen'],
  rufen: ['ruf', 'rief', 'rief', 'rufen'],
  bringen: ['bring', 'brach', 'bräch', 'bracht'],
  finden: ['find', 'fand', 'fänd', 'funden'],
  fallen: ['fäll', 'fiel', 'fiel', 'fallen'],
  singen: ['sing', 'sang', 'säng', 'sungen'],
  ziehen: ['zieh', 'zog', 'zög', 'zogen'],
}
const TRENNBAR = ['auf', 'an', 'ab', 'aus', 'ein', 'vor', 'zu', 'durch', 'um', 'mit', 'her', 'hin', 'nach', 'weg', 'fest']
const UNTRENNBAR = ['be', 'er', 'ver', 'ent', 'zer', 'ge', 'miss']
const ENDUNG = '(?:e|st|est|t|et|en|n|te|test|tet|ten|ete|etest|etet|eten)?'

/** Trennt ein trennbares Präfix ab: aufgeben → ['auf', 'geben']. */
function trenne(verb) {
  const p = TRENNBAR.find((x) => verb.startsWith(x) && STARK[verb.slice(x.length)])
  return p ? [p, verb.slice(p.length)] : ['', verb]
}

/** Regulärer Ausdruck für alle einteiligen Formen eines Verbs („gab … auf“ ist zweiteilig und passt nicht). */
export function verbMuster(lemma) {
  const verb = String(lemma).toLowerCase()
  const [praefix, kern] = trenne(verb)
  const stark = STARK[kern]
  const stamm = kern.replace(/e?n$/, '')
  const ge = UNTRENNBAR.some((x) => kern.startsWith(x)) ? '' : 'ge'
  const formen = stark
    ? [`(?:zu)?${kern}`, `(?:${[stamm, ...stark.slice(0, 3)].join('|')})${ENDUNG}`, `ge${stark[3]}`]
    : [`(?:zu)?${kern}`, `${stamm}${ENDUNG}`, `${ge}${stamm}e?t`]
  return new RegExp(`^${praefix}(?:${formen.join('|')})$`, 'iu')
}

/** Gebeugte Formen eines Adjektivs oder Partizips, ohne Steigerung. */
export function adjektivMuster(lemma) {
  const w = String(lemma).toLowerCase()
  const staemme = [w, w.replace(/e([lr])$/, '$1'), w === 'hoch' ? 'hoh' : w]
  return new RegExp(`^(?:${[...new Set(staemme)].join('|')})(?:e|er|en|em|es)?$`, 'iu')
}

/** Formen eines Nomens, auch mit Umlaut im Plural (Beitrag → Beiträge). Großschreibung ist Pflicht. */
export function nomenMuster(lemma) {
  const w = String(lemma)
  const umlaut = w.replace(/(au|a|o|u)(?=[^aeiouäöü]*$)/u, (v) => ({ au: 'äu', a: 'ä', o: 'ö', u: 'ü' })[v])
  return new RegExp(`^(?:${w}(?:s|es|e|n|en|er|ern)?|${umlaut}(?:e|en|er|ern))$`, 'u')
}

function einzige(woerter, muster) {
  const treffer = woerter.flatMap((w, i) => (muster.test(ohneSatzzeichen(w)) ? [i] : []))
  return treffer.length === 1 ? treffer[0] : null
}

/** Wort an einer Zeichenposition. */
function wortAnZeichen(satz, zeichen) {
  return satz.slice(0, zeichen + 1).split(/\s+/).filter(Boolean).length - 1
}

/**
 * @param {string} satz
 * @param {{ basis: string, kollokator: string, relation?: string, start?: number }} paar
 *   relation ATTR = Kollokator ist Adjektiv, sonst Verb; start = geprüfte Zeichenposition des Kollokators
 * @returns {{ basis: number, kollokator: number }|null} Wortpositionen, null = nicht eindeutig
 */
export function findePaar(satz, { basis, kollokator, relation, start }) {
  const woerter = satzWoerter(satz)
  const b = einzige(woerter, nomenMuster(basis))
  if (b == null) return null
  const muster = relation === 'ATTR' ? adjektivMuster(kollokator) : verbMuster(kollokator)
  // Zweiteilige Formen („gab … auf“) bräuchten drei Markierungen, darum muss auch die geprüfte Stelle passen
  const k = Number.isInteger(start) ? wortAnZeichen(satz, start) : einzige(woerter, muster)
  if (k == null || k === b || !muster.test(ohneSatzzeichen(woerter[k]))) return null
  return { basis: b, kollokator: k }
}
