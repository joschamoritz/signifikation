/**
 * server/course/resolve.js
 *
 * Inhalts-Auflösung für die DRUCK-Ausspielung (AP5). Nimmt ein Kurs-Item
 * (Engine-Spec-Shape: `static` ODER `corpus-template`) und liefert ein voll
 * aufgelöstes, render-fertiges Item: alle Engine-Direktiven (`@from:bindings…`)
 * und Template-Platzhalter (`{{top.lemma}}`, `{{logDice:1.logDice}}` …) sind
 * ersetzt, Korpus-Werte (logDice/Frequenz/Belegsatz) eingespielt.
 *
 * BEWUSST OHNE DB-Import: der Korpus-Zugang wird als `corpus`-Adapter
 * hereingereicht (queryRelation + fetchBeleg). Damit ist die gesamte
 * Auflösungslogik rein/unit-testbar (Fake-Korpus im Test), und die echte
 * wortprofil.db/belege.db-Anbindung lebt nur in pdf/generate.js.
 *
 * Druck-Kontext-Eigenheiten (vs. interaktiv, AP8):
 *   - `{{selected.*}}`/`{{chosen.*}}` existieren im Druck nicht → onChoice/
 *     selected-abhängiges Feedback wird verworfen, der Erwartungshorizont
 *     (solution.rubric + onCorrect) trägt die Lösung.
 *   - Kandidaten/Optionen werden DETERMINISTISCH geordnet (alphabetisch), nicht
 *     gemischt: reproduzierbare PDFs, und die Lösung steht nie an fester Stelle.
 *
 * Rang-Referenz-Grammatik (Engine-Spec §4), drei Sichten auf denselben Pool:
 *   "typ:N"       → Rang N nach Häufigkeit × logDice, die Rangfolge des Spiels „Kollokationen“
 *                   (typisch = häufig UND fest) · "typ:last" → schwächster im Pool
 *   "freq:N"      → Rang N nach Belegen (häufig) · "freq:last"
 *   "logDice:N"   → Rang N nach logDice (fest) · "logDice:last"
 *   "wort:treffen" → genau dieser Kollokator, wenn er im Pool steht
 *   "neben:machen" → vorgegebenes, hier unübliches Wort ohne Werte (nur für Aufgaben ohne Zahlen)
 *   N (Ganzzahl), "top", "rank:N" → Alias für typ:N bzw. typ:1; auch rankRange zählt so
 */

import { ohneSatzzeichen, satzWoerter } from './wortform.js'

const PLACEHOLDER_RE = /\{\{\s*([^}]+?)\s*\}\}/g

/** logDice → "11,5" (eine Nachkommastelle, deutsches Dezimalkomma). */
export function fmtLogDice(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return n.toFixed(1).replace('.', ',')
}

/** Frequenz → "2.047" (deutsche Tausendertrennung). */
export function fmtFrequency(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('de-DE')
}

/** Die drei Sichten auf einen Pool: typisch (Häufigkeit × logDice), häufig, fest. */
export function baueSichten(rows) {
  const pool = rows.map(r => ({ lemma: r.lemma, frequency: Number(r.frequency), logDice: Number(r.logDice) }))
  const nach = (wert) => [...pool].sort((a, b) => wert(b) - wert(a))
  return { typ: nach(r => r.frequency * r.logDice), freq: nach(r => r.frequency), logDice: nach(r => r.logDice) }
}

/**
 * Zeilen für die Fremd-Lemma-Distraktoren (item.distractorQuery) holen. Bewusst
 * UNABHÄNGIG vom Anker-Lemma (auch „Eigenes Lemma“ lässt das Distraktor-Lemma
 * fix), damit die Distraktoren verlässlich abwegig bleiben. Typischste zuerst.
 * Ohne distractorQuery → leer.
 */
function fetchDistractorRows(item, corpus) {
  if (!item.distractorQuery || !corpus?.queryRelation) return []
  return baueSichten(corpus.queryRelation({ ...item.distractorQuery }) ?? []).typ
}

/**
 * Belegkontext (AP21-QA „Anschaulichkeit“): mehrere echte Korpussätze für ein
 * Wortpaar, die NACH der Aufgabe gezeigt werden. Konfig liegt in
 * payload.belegContext { lemma, partner, limit } (überlebt so den DB-Round-Trip).
 * @returns {Array<{satz,quelle}>|null}
 */
function resolveBelegContext(payload, corpus) {
  const bc = payload?.belegContext
  if (!bc || !corpus?.fetchBelege) return null
  // adjacent=true → attributive Adjektiv+Nomen-Belege (z. B. „scharfe Kritik“).
  const rows = corpus.fetchBelege(bc.lemma, bc.partner, { limit: bc.limit ?? 3, adjacent: !!bc.adjacent })
  return rows.length ? rows : null
}

/**
 * KWIC/Konkordanz (Station ④/⑤): mehrere echte Belegzeilen werden zum
 * AUFGABENKÖRPER (nicht nur Anhang). payload.kwic { partner, limit, adjacent }
 * wird – nach dem Platzhalter-Füllen, analog zu belegQuery – gegen belege.db
 * aufgelöst und durch payload.lines [{satz,quelle}] + payload.node ersetzt.
 * Static-Items dürfen payload.lines direkt mitbringen (kuratierte Konkordanz).
 * Mutiert das übergebene payload und gibt es zurück.
 */
function resolveKwic(payload, { corpus, ankerLemma }) {
  const k = payload.kwic
  if (!k) return payload
  if (corpus?.fetchBelege) {
    const limit = k.limit ?? 4
    // `ohne`: Sätze mit einer anderen festen Wendung auslassen („in Frage stellen“ bei „eine Frage stellen“)
    const rows = corpus.fetchBelege(ankerLemma, k.partner, { limit: k.ohne ? limit + 6 : limit, adjacent: !!k.adjacent })
      .filter(r => !k.ohne || !r.satz.includes(k.ohne))
      .slice(0, limit)
    payload.lines = rows.map(r => ({ satz: r.satz, quelle: r.quelle }))
  }
  if (!payload.node) payload.node = ankerLemma
  delete payload.kwic
  return payload
}

/**
 * Löst eine einzelne Rang-Referenz gegen die Pool-Sichten auf (Grammatik im Dateikopf).
 * @returns {object|null} corpusRow {lemma, frequency, logDice} oder null
 */
function resolveRef(ref, sichten) {
  if (ref == null) return null
  const s = String(ref).trim()
  const wort = /^wort:(.+)$/.exec(s)
  if (wort) return sichten.typ.find(r => r.lemma.toLowerCase() === wort[1].toLowerCase()) ?? null
  const neben = /^neben:(.+)$/.exec(s)
  if (neben) return { lemma: neben[1], frequency: null, logDice: null }
  const m = /^(?:(typ|logDice|freq|rank):)?(\d+|last)$/.exec(s === 'top' ? 'typ:1' : s)
  if (!m) return null
  const view = sichten[m[1]] ?? sichten.typ
  return view[m[2] === 'last' ? view.length - 1 : Number(m[2]) - 1] ?? null
}

/** Liste von Referenzen → Liste von Rows (null gefiltert). */
function resolveRefs(refs, sichten) {
  return (refs ?? []).map(r => resolveRef(r, sichten)).filter(Boolean)
}

/**
 * Wie resolveRefs, aber ohne Dubletten: Führt ein Wort zwei Sichten an („großer Erfolg“ ist das
 * häufigste und das festeste), rückt das nächsttypische nach. Zwei gleiche Zeilen oder Optionen
 * machen eine Aufgabe unlösbar.
 */
function resolveVerschiedene(refs, sichten) {
  const rows = [...new Set(resolveRefs(refs, sichten))]
  for (const r of sichten.typ) {
    if (rows.length >= Math.min((refs ?? []).length, sichten.typ.length)) break
    if (!rows.includes(r)) rows.push(r)
  }
  return rows
}

/** Wert eines Platzhalter-Pfads wie "top.lemma" / "logDice:1.logDice" / "lemma". */
function placeholderValue(path, ctx) {
  const [head, field] = path.split('.')
  if (head === 'lemma' && !field) return ctx.lemma ?? ''

  // selected/chosen sind interaktiv-only → im Druck nicht auflösbar
  if (head === 'selected' || head === 'chosen') return null

  const row = resolveRef(head, ctx.sichten)
  if (!row) return null
  if (field === 'lemma' || !field) return row.lemma
  if (field === 'logDice') return fmtLogDice(row.logDice)
  if (field === 'frequency') return fmtFrequency(row.frequency)
  return null
}

/**
 * Ersetzt {{…}} in einem String. Enthält der String einen Platzhalter, der im
 * Druck nicht auflösbar ist (selected/chosen), gibt die Funktion null zurück —
 * der Aufrufer verwirft solche Texte (z. B. onChoice).
 */
export function fillString(str, ctx) {
  if (typeof str !== 'string') return str
  let dropped = false
  const out = str.replace(PLACEHOLDER_RE, (_, expr) => {
    const val = placeholderValue(expr, ctx)
    if (val == null) { dropped = true; return '' }
    return String(val)
  })
  return dropped ? null : out
}

/** Tiefes Füllen aller Strings in einer (JSON-artigen) Struktur. */
function fillDeep(value, ctx) {
  if (typeof value === 'string') {
    const filled = fillString(value, ctx)
    return filled == null ? undefined : filled // undefined ⇒ Schlüssel fällt weg
  }
  if (Array.isArray(value)) return value.map(v => fillDeep(v, ctx)).filter(v => v !== undefined)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      const filled = fillDeep(v, ctx)
      if (filled !== undefined) out[k] = filled
    }
    return out
  }
  return value
}

const ALPHA = (a, b) => String(a).localeCompare(String(b), 'de')

/**
 * Erzeugt die Kandidaten-/Options-Liste aus den Bindings (`@from:bindings`):
 * Lösung(en) + Distraktoren aus near/mid, deterministisch alphabetisch sortiert.
 * Markiert jede Karte mit `isAnswer`, vergibt stabile Ids c1…cn.
 */
function buildCandidates({ bindings, sichten, distractorRows = [] }) {
  const answers = resolveRefs(bindings.answer ?? [1], sichten)
  const answerSet = new Set(answers.map(r => r.lemma))

  const sliceRange = (range, pool) => {
    if (!range || range.length !== 2) return []
    const [a, b] = range
    return pool.slice(a - 1, b)
  }
  const near = sliceRange(bindings.near?.rankRange, sichten.typ)
  const mid = sliceRange(bindings.mid?.rankRange, sichten.typ)
  // Fremd-Lemma-Distraktoren (AP21-QA, SekI/DaZ-„echte Entscheidung“): bewusst
  // ABWEGIGE Partner aus einem ANDEREN Lemma, damit nicht jede Karte „irgendwie
  // passt". Quelle ist die separate distractorQuery (→ distractorRows). Sie sind
  // nie Lösung.
  const distractors = sliceRange(bindings.distractors?.rankRange, distractorRows)
  // Weitere Optionen per Referenz: 'neben:dick' (steht nicht im Profil) oder 'freq:1'
  const weitere = resolveRefs(bindings.weitere, sichten)

  // Lösungen + Distraktoren zusammenführen, nach lemma deduplizieren. Antworten
  // haben Vorrang vor (zufällig gleichlautenden) Distraktoren.
  const seen = new Set()
  const pool = []
  for (const r of [...answers, ...near, ...mid, ...distractors, ...weitere]) {
    if (seen.has(r.lemma)) continue
    seen.add(r.lemma)
    pool.push(r)
  }
  pool.sort((a, b) => ALPHA(a.lemma, b.lemma))
  return pool.map((r, i) => ({
    id: `c${i + 1}`,
    label: r.lemma,
    logDice: r.logDice,
    frequency: r.frequency,
    isAnswer: answerSet.has(r.lemma),
  }))
}

/** Variantenpaar aus contrastPair (F3): zwei Vergleichsoptionen. */
function buildContrastVariants({ bindings, sichten }) {
  const pair = resolveVerschiedene(bindings.contrastPair, sichten)
  const answers = resolveRefs(bindings.answer ?? [1], sichten)
  const answerSet = new Set(answers.map(r => r.lemma))
  return pair.map((r, i) => ({
    id: `v${i + 1}`,
    label: r.lemma,
    logDice: r.logDice,
    frequency: r.frequency,
    typical: answerSet.has(r.lemma),
  }))
}

/** Datentabelle aus tableRows (F5). `verbindung` = Partnerlemma (Anker im Caption). */
function buildTable({ bindings, sichten }) {
  return resolveVerschiedene(bindings.tableRows, sichten).map(r => ({
    verbindung: r.lemma,
    frequency: r.frequency,
    logDice: r.logDice,
  }))
}

/**
 * Ersetzt @from:bindings-Direktiven im payload durch konkrete Strukturen.
 * Unbekannte/literale Werte bleiben unangetastet (static-Items, kuratierte
 * Tabellen etc.).
 */
function resolvePayloadDirectives(payload, bindCtx) {
  const out = { ...payload }
  if (out.candidates === '@from:bindings') out.candidates = buildCandidates(bindCtx)
  if (out.options === '@from:bindings') out.options = buildCandidates(bindCtx)
  if (out.variants === '@from:bindings.contrastPair') out.variants = buildContrastVariants(bindCtx)
  if (out.table === '@from:bindings.tableRows') out.table = buildTable(bindCtx)
  return out
}

/**
 * Löst die solution-Direktiven auf (answer-Ids, contrastPair-Antworten) –
 * relativ zu den schon aufgelösten payload-Optionen.
 */
function resolveSolution(solution, { payload, bindCtx }) {
  if (!solution) return null
  const sol = JSON.parse(JSON.stringify(solution))
  const { bindings, sichten } = bindCtx

  // F1: map { aX: '@from:bindings.answer' } → korrekte candidate-Ids
  if (sol.map) {
    const answerLemmas = new Set(resolveRefs(bindings.answer ?? [1], sichten).map(r => r.lemma))
    const candById = payload.candidates ?? []
    const answerIds = candById.filter(c => c.isAnswer || answerLemmas.has(c.label)).map(c => c.id)
    for (const k of Object.keys(sol.map)) {
      if (sol.map[k] === '@from:bindings.answer') sol.map[k] = answerIds
    }
  }
  // F3: preferred = '@from:bindings.answer' → variant-Ids, die typisch sind
  if (sol.preferred === '@from:bindings.answer') {
    sol.preferred = (payload.variants ?? []).filter(v => v.typical).map(v => v.id)
  }
  // F4: correctOptionId = '@from:bindings.answer' → erste Antwort-Option-Id
  if (sol.correctOptionId === '@from:bindings.answer') {
    sol.correctOptionId = (payload.options ?? []).find(o => o.isAnswer)?.id ?? null
  }
  // F5: answers mit contrastPair-Referenzen
  if (sol.answers) {
    for (const [qid, ans] of Object.entries(sol.answers)) {
      if (typeof ans !== 'string') continue
      // „@ref:freq:1“ = Wort an dieser Stelle; die beiden Langformen sind die ältere Schreibweise
      const ref = ans === '@from:bindings.contrastPair[freq]' ? 'freq:1'
        : ans === '@from:bindings.contrastPair[logDice]' ? 'logDice:1'
        : ans.startsWith('@ref:') ? ans.slice(5) : null
      if (ref) sol.answers[qid] = resolveRef(ref, sichten)?.lemma ?? null
    }
  }
  return sol
}

/**
 * Trägt die Wortpositionen in die Lösung einer Markieraufgabe ein (`spans[].tokenRange`), damit
 * die Oberfläche exakt auswertet statt über Wortanfänge – „traf“ ist sonst kein Treffer für „treffen“.
 *   - Belegsatz: `rolle: 'basis' | 'kollokator'` je Span, Positionen vom Korpus-Adapter
 *   - fester Satz: `payload.labelWords` nennt das Wort, es muss genau einmal vorkommen
 * Ohne eindeutige Position bleibt die Lösung, wie sie ist (tolerante Prüfung der Oberfläche).
 */
function mitWortpositionen(solution, payload, positionen) {
  const spans = solution?.spans
  if (!spans?.length || !payload.sentence) return solution
  const stelle = (span) => {
    if (span.rolle) return positionen?.[span.rolle]
    const wort = payload.labelWords?.[span.label]
    if (!wort) return undefined
    const treffer = satzWoerter(payload.sentence)
      .flatMap((w, i) => (ohneSatzzeichen(w) === ohneSatzzeichen(wort) ? [i] : []))
    return treffer.length === 1 ? treffer[0] : undefined
  }
  const neu = spans.map((span) => {
    if (span.tokenRange) return span
    const i = stelle(span)
    return i == null ? null : { ...span, text: ohneSatzzeichen(satzWoerter(payload.sentence)[i]), tokenRange: [i, i + 1] }
  })
  return neu.includes(null) ? solution : { ...solution, spans: neu }
}

/** Belegsatz zum Markieren in den payload schreiben; gibt Quelle und Wortpositionen zurück. */
function setzeBelegsatz(payload, { corpus, ankerLemma, relation }) {
  const beleg = corpus?.fetchBeleg?.(ankerLemma, payload.belegQuery.partner, { relation })
  if (beleg) payload.sentence = beleg.satz
  return { beleghinweis: beleg?.quelle ?? null, positionen: beleg?.positionen ?? null }
}

/**
 * Liest die für das Item-Niveau passenden Feedbacktexte (onCorrect/merksatz)
 * und füllt deren Platzhalter. onChoice/onWrong mit {{selected}} fallen im
 * Druck weg (nicht auflösbar) – der Erwartungshorizont trägt die Lösung.
 */
function resolveFeedback(feedback, level, ctx) {
  if (!feedback) return null
  const tier = feedback.byLevel?.[level] ?? {}
  const onCorrect = fillString(tier.onCorrect, ctx)
  const merksatz = fillString(feedback.merksatz, ctx)
  return {
    onCorrect: onCorrect ?? null,
    merksatz: merksatz ?? null,
  }
}

/**
 * Hauptfunktion. Löst ein Item für den Druck auf.
 *
 * @param {object} item  Engine-Spec-Item (aus content/* oder DB-gemappt)
 * @param {object} deps
 * @param {object} deps.corpus  Adapter: { queryRelation(q)→rows[], fetchBeleg(lemma,partner)→{satz,quelle}|null }
 * @param {string} [deps.lemma] Anker-Lemma im „Eigenes Lemma“-Modus (überschreibt corpusQuery.lemma)
 * @returns {object} resolved item: { id, format, level, prompt, payload, solution, feedback, beleg, display, beleghinweis }
 */
export function resolveItem(item, { corpus, lemma } = {}) {
  // ── static: keine Korpus-Abfrage, keine Direktiven ──────────────────
  if (item.source === 'static') {
    const emptyCtx = { sichten: baueSichten([]), lemma: null }
    return {
      id: item.id,
      format: item.format,
      level: item.level,
      kern: item.kern ?? null,
      prompt: item.prompt,
      metasprache: item.metasprache ?? [],
      payload: item.payload,
      solution: mitWortpositionen(item.solution ?? null, item.payload ?? {}),
      feedback: resolveFeedback(item.feedback, item.level, emptyCtx),
      display: item.display ?? { metric: 'none' },
      beleg: item.beleg ?? [],
      beleghinweis: null,
    }
  }

  // ── corpus-template: Korpus abfragen + füllen ───────────────────────
  const q = { ...item.corpusQuery }
  const ankerLemma = lemma ?? q.lemma
  q.lemma = ankerLemma
  const sichten = baueSichten(corpus?.queryRelation?.(q) ?? [])
  const ctx = { sichten, lemma: ankerLemma }
  const distractorRows = fetchDistractorRows(item, corpus)
  const bindCtx = { bindings: item.bindings ?? {}, sichten, distractorRows }

  // payload: erst Direktiven, dann Platzhalter
  let payload = resolvePayloadDirectives(item.payload, bindCtx)
  payload = fillDeep(payload, ctx)

  // Belegsatz (F2/F4): belegQuery → echter Satz aus belege.db
  let beleghinweis = null
  let positionen = null
  if (payload.belegQuery && corpus?.fetchBeleg) {
    ;({ beleghinweis, positionen } = setzeBelegsatz(payload, { corpus, ankerLemma, relation: q.relation }))
    delete payload.belegQuery
  }

  // KWIC/Konkordanz als Aufgabenkörper (echte Belegzeilen).
  resolveKwic(payload, { corpus, ankerLemma })

  const solution = resolveSolution(item.solution, { payload, bindCtx })
  // Platzhalter auch im Erwartungshorizont (rubric.criteria etc.) füllen
  const solutionFilled = mitWortpositionen(fillDeep(solution, ctx), payload, positionen)

  return {
    id: item.id,
    format: item.format,
    level: item.level,
    kern: item.kern ?? null,
    prompt: fillString(item.prompt, ctx) ?? item.prompt,
    metasprache: item.metasprache ?? [],
    payload,
    solution: solutionFilled,
    feedback: resolveFeedback(item.feedback, item.level, ctx),
    display: item.display ?? { metric: 'none' },
    beleg: item.beleg ?? [],
    beleghinweis,
  }
}

/** Mehrere Items eines Niveaus auflösen (Reihenfolge bleibt erhalten). */
export function resolveItems(items, deps) {
  return items.map(it => resolveItem(it, deps))
}

// ════════════════════════════════════════════════════════════════════
// Interaktive Auflösung (AP8)
//
// Unterschied zur Druck-Auflösung: `{{selected.*}}`/`{{chosen.*}}` bleiben als
// Platzhalter ERHALTEN (der Client füllt sie aus der Lernenden-Auswahl), und
// die auswahlabhängigen Feedbacktexte (onWrong, onChoice) werden mitgeliefert.
// Korpus-Werte (top/rank/logDice/freq) werden serverseitig gefüllt.
// ════════════════════════════════════════════════════════════════════

const KEEP_PLACEHOLDER = Symbol('keep')

/** Wie placeholderValue, aber selected/chosen → KEEP (Client füllt). */
function placeholderValueInteractive(path, ctx) {
  const head = String(path).split('.')[0]
  if (head === 'selected' || head === 'chosen') return KEEP_PLACEHOLDER
  const value = placeholderValue(path, ctx)
  return value == null ? '—' : value
}

/**
 * Füllt {{…}} in einem String für den interaktiven Kontext: selected/chosen
 * bleiben literal stehen, alle anderen Platzhalter werden ersetzt (unauflösbare
 * → „—“, damit nie ein Platzhalter „durchleckt“).
 */
export function fillStringInteractive(str, ctx) {
  if (typeof str !== 'string') return str
  return str.replace(PLACEHOLDER_RE, (whole, expr) => {
    const val = placeholderValueInteractive(expr.trim(), ctx)
    return val === KEEP_PLACEHOLDER ? whole : String(val)
  })
}

/** Feedbacktier des Item-Niveaus inkl. onWrong/onChoice, Platzhalter gefüllt. */
function resolveFeedbackInteractive(feedback, level, ctx) {
  if (!feedback) return null
  const tier = feedback.byLevel?.[level] ?? {}
  const out = {
    onCorrect:  tier.onCorrect != null ? fillStringInteractive(tier.onCorrect, ctx) : null,
    onWrong:    tier.onWrong   != null ? fillStringInteractive(tier.onWrong, ctx)   : null,
    merksatz:   feedback.merksatz != null ? fillStringInteractive(feedback.merksatz, ctx) : null,
    tonalitaet: feedback.tonalitaet ?? null,
  }
  if (tier.onChoice && typeof tier.onChoice === 'object') {
    out.onChoice = {}
    for (const [k, v] of Object.entries(tier.onChoice)) {
      out.onChoice[k] = fillStringInteractive(v, ctx)
    }
  }
  return out
}

/**
 * Löst ein Item für die INTERAKTIVE Ausspielung auf (Selbstlerner, Sofort-
 * Feedback). Gleiche Korpus-Auflösung wie der Druck, aber selektionsabhängige
 * Feedbacktexte bleiben erhalten und `{{selected.*}}` wird NICHT entfernt.
 *
 * BEWUSST: Das Ergebnis enthält die volle `solution` (correctOptionId, spans,
 * map …) und lösungsmarkierte payload-Felder. Der Client bewertet lokal und gibt
 * Sofort-Feedback — deshalb liegt die Lösung im Payload. Das Kurs-Üben ist ein
 * SOLO-SELBSTLERN-Werkzeug (kein Schüler-Tracking, keine Bestenliste, kein
 * gekoppelter Nutzen); wer die Lösung im Netzwerk-Tab abgreift, betrügt nur die
 * eigene Selbsteinschätzung. Kein Anti-Cheat wie im Klassenraum — das wäre hier
 * ein unverhältnismäßiger `/check`-Umbau. Trigger für serverseitige Bewertung:
 * sobald der Kurs-Fortschritt teachersichtbar oder an etwas Wertvolles gekoppelt
 * wird (siehe planning/Analyse-2026-07-02.md, K1/K2).
 */
export function resolveItemInteractive(item, { corpus, lemma } = {}) {
  if (item.source === 'static') {
    const emptyCtx = { sichten: baueSichten([]), lemma: null }
    return {
      id: item.id,
      format: item.format,
      level: item.level,
      kern: item.kern ?? null,
      prompt: item.prompt,
      metasprache: item.metasprache ?? [],
      payload: item.payload,
      solution: mitWortpositionen(item.solution ?? null, item.payload ?? {}),
      feedback: resolveFeedbackInteractive(item.feedback, item.level, emptyCtx),
      display: item.display ?? { metric: 'none' },
      beleg: item.beleg ?? [],
      beleghinweis: null,
      belegContext: resolveBelegContext(item.payload, corpus),
    }
  }

  const q = { ...item.corpusQuery }
  const ankerLemma = lemma ?? q.lemma
  q.lemma = ankerLemma
  const sichten = baueSichten(corpus?.queryRelation?.(q) ?? [])
  const ctx = { sichten, lemma: ankerLemma }
  const distractorRows = fetchDistractorRows(item, corpus)
  const bindCtx = { bindings: item.bindings ?? {}, sichten, distractorRows }

  // payload: Direktiven + (nicht-selected) Platzhalter — payload trägt nie selected.
  let payload = resolvePayloadDirectives(item.payload, bindCtx)
  payload = fillDeep(payload, ctx)

  // F2-Belegsatz (belege.db) + Zielwörter für die clientseitige Markier-Prüfung.
  let beleghinweis = null
  let positionen = null
  if (payload.belegQuery) {
    const partner = payload.belegQuery.partner
    ;({ beleghinweis, positionen } = setzeBelegsatz(payload, { corpus, ankerLemma, relation: q.relation }))
    // Zielwörter: Anzeige nach der Abgabe und Rückfall, falls der Satz keine Positionen hat.
    payload.targetWords = [ankerLemma, partner].filter(Boolean)
    delete payload.belegQuery
  }

  // KWIC/Konkordanz als Aufgabenkörper (echte Belegzeilen).
  resolveKwic(payload, { corpus, ankerLemma })

  const solution = mitWortpositionen(
    fillDeep(resolveSolution(item.solution, { payload, bindCtx }), ctx), payload, positionen,
  )

  return {
    id: item.id,
    format: item.format,
    level: item.level,
    kern: item.kern ?? null,
    prompt: fillStringInteractive(item.prompt, ctx),
    metasprache: item.metasprache ?? [],
    payload,
    solution,
    feedback: resolveFeedbackInteractive(item.feedback, item.level, ctx),
    display: item.display ?? { metric: 'none' },
    beleg: item.beleg ?? [],
    beleghinweis,
    belegContext: resolveBelegContext(payload, corpus),
  }
}

export default resolveItem
