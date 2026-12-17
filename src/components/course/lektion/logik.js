// Logik der Kursstationen in der neuen Bauart: mischen, prüfen, Ablauf.
// Reine Funktionen ohne React, damit Tests jede Aufgabe durchrechnen können.
// Inhalte: server/course/lektion/, Aufbau: planning/Kurs-Umbau-Konzept.md §4.

export const SCHRITTE = ['Sehen', 'Entdecken', 'Üben', 'Anwenden']

export const zahl = (n) => n.toLocaleString('de-DE')
export const dez = (n) => String(n).replace('.', ',')
const gross = (w) => w[0].toUpperCase() + w.slice(1)

// ── Mischen ─────────────────────────────────────────────────────────────
// Lösungen dürfen kein Schema haben (immer abwechselnd, immer die mittlere
// Antwort). Jeder Durchgang lost deshalb neu aus, auch eine Wiederholung.

export function gemischt(liste, zufall = Math.random) {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Ist die Lösungsfolge auf einen Blick zu durchschauen? Das gilt, wenn sie sich
 * strikt abwechselt, in Blöcken steht oder einfach durchzählt (0, 1, 2 / 2, 1, 0).
 */
export function hatSchema(folge) {
  if (folge.length < 3) return false
  const wechsel = folge.slice(1).filter((z, i) => z !== folge[i]).length
  const ziele = new Set(folge).size
  if (ziele === 1 || wechsel === ziele - 1) {
    // Drei verschiedene Ziele in drei Zeilen: nur das Durchzählen ist ein Schema.
    if (ziele < folge.length) return true
  }
  if (ziele === 2) return wechsel === folge.length - 1
  const schritt = folge[1] - folge[0]
  return Math.abs(schritt) === 1 && folge.every((z, i) => i === 0 || z - folge[i - 1] === schritt)
}

function ohneSchema(ziehen) {
  let zeilen = ziehen()
  for (let i = 0; i < 200 && hatSchema(zeilen.map(([, ziel]) => ziel)); i++) zeilen = ziehen()
  return zeilen
}

/**
 * Zieht `anzahl` Zeilen aus den Vorräten (je Ziel einer), mit wechselndem
 * Verhältnis: bei 6 aus zwei Vorräten je 2 bis 4, aus drei Vorräten je 1 bis 3.
 */
function ausVorrat(vorrat, anzahl, zufall) {
  const mittel = anzahl / vorrat.length
  const menge = () => mittel - 1 + Math.floor(zufall() * 3)
  let mengen
  do {
    mengen = vorrat.slice(1).map(menge)
    mengen.unshift(anzahl - mengen.reduce((s, n) => s + n, 0))
  } while (Math.abs(mengen[0] - mittel) > 1)
  return gemischt(vorrat.flatMap((v, ziel) => gemischt(v, zufall).slice(0, mengen[ziel]).map((t) => [t, ziel])), zufall)
}

/** Lost aus, in welchen Sätzen das schiefe Verb steht: in mindestens zwei, nie in fast allen. */
function schiefeSaetze(saetze, zufall) {
  const folge = ohneSchema(() => {
    const anzahl = 2 + Math.floor(zufall() * (saetze.length - 3))
    const schief = new Set(gemischt(saetze.keys(), zufall).slice(0, anzahl))
    return saetze.map((satz, i) => [satz, schief.has(i) ? 1 : 0])
  })
  return folge.map(([[davor, gut, schlecht, danach, paar], falsch]) => ({ davor, gut, danach, paar, falsch: !!falsch, wort: falsch ? schlecht : gut }))
}

/** Mischt so, dass nicht zufällig schon die richtige Reihenfolge dasteht. */
function verwirbelt(teile, zufall) {
  let karten = gemischt(teile, zufall)
  while (karten.every((k, i) => k === teile[i])) karten = gemischt(teile, zufall)
  return karten
}

/** Macht aus einer Aufgabe einen spielbaren Durchgang mit ausgeloster Reihenfolge. */
export function mische(x, zufall = Math.random) {
  if (x.typ === 'wahl') {
    return { ...x, opt: [...gemischt(x.opt.filter((o) => !o.letzte), zufall), ...x.opt.filter((o) => o.letzte)] }
  }
  if (x.typ === 'setzen') return { ...x, setz: gemischt(x.setz, zufall) }
  if (x.typ === 'bauen') {
    return { ...x, saetze: gemischt(x.saetze, zufall).slice(0, x.ziehe).map((s) => ({ ...s, karten: verwirbelt(s.teile, zufall) })) }
  }
  if (x.typ === 'zuordnen' && x.alle) return { ...x, paare: ohneSchema(() => gemischt(x.alle, zufall)) }
  if (x.typ === 'finden') return { ...x, saetze: schiefeSaetze(x.saetze, zufall) }
  if (x.typ === 'ersetzen') {
    // Eine Auswahl, aber in der Reihenfolge der Geschichte.
    const dabei = new Set(gemischt(x.saetze, zufall).slice(0, x.ziehe))
    return { ...x, saetze: x.saetze.filter((s) => dabei.has(s)) }
  }
  if (x.typ === 'zuordnen' && x.listen) {
    const folge = ohneSchema(() => gemischt(x.listen.map((liste, ziel) => [liste, ziel]), zufall))
    const name = (i) => 'ABC'[i]
    return {
      ...x,
      listen: folge.map(([woerter], i) => ({ name: name(i), woerter })),
      paare: folge.map(([, ziel], i) => [`Liste ${name(i)}`, ziel]),
      loesung: x.loesung.replace(/\{(\d)\}/g, (_, ziel) => name(folge.findIndex(([, z]) => z === Number(ziel)))),
    }
  }
  if (x.typ === 'zuordnen') {
    const paare = ohneSchema(() => ausVorrat(x.vorrat, x.ziehe, zufall))
    const dabei = new Set(paare.map(([wort]) => wort))
    return { ...x, paare, ...(x.balken ? { balken: x.balken.filter(([wort]) => dabei.has(wort)) } : {}) }
  }
  return x
}

// ── Karte (Häufigkeit × logDice) ────────────────────────────────────────

export const KARTE = { b: 352, h: 330, l: 24, r: 8, o: 20, u: 34 }

/** Umrechnung zwischen Werten (f = Belege, d = logDice) und Bildpunkten. */
export function achsen(karte) {
  const lg = Math.log10
  const [x0, x1] = karte.x.map(lg)
  const [y0, y1] = karte.y
  const breite = KARTE.b - KARTE.l - KARTE.r
  const hoehe = KARTE.h - KARTE.o - KARTE.u
  const unten = KARTE.h - KARTE.u
  return {
    x: (f) => KARTE.l + (lg(f) - x0) / (x1 - x0) * breite,
    y: (d) => unten - (d - y0) / (y1 - y0) * hoehe,
    f: (px) => 10 ** (x0 + (px - KARTE.l) / breite * (x1 - x0)),
    d: (py) => y0 + (unten - py) / hoehe * (y1 - y0),
  }
}

/** Nächster Punkt im Umkreis: Die Punkte liegen dichter, als ein Finger trifft. */
export function naechsterPunkt(karte, px, py, umkreis = 26) {
  const { x, y } = achsen(karte)
  let wort = null
  let abstand = umkreis ** 2
  for (const p of karte.p) {
    const q = (x(p.f) - px) ** 2 + (y(p.d) - py) ** 2
    if (q < abstand) { abstand = q; wort = p.w }
  }
  return wort
}

/** Setzt das gewählte Paar auf die Karte; danach ist das nächste offene dran. */
export function setzePunkt(x, antwort, f, d, bleib = false) {
  const a = antwort ?? { o: {}, w: x.setz[0].w }
  const [x0, x1] = x.karte.x
  const [y0, y1] = x.karte.y
  const o = {
    ...a.o,
    [a.w]: { f: Math.max(x0 * 1.04, Math.min(x1 * 0.96, f)), d: Math.max(y0 + 0.1, Math.min(y1 - 0.1, d)) },
  }
  if (bleib || a.o[a.w]) return { o, w: a.w }
  return { o, w: x.setz.find((q) => !o[q.w])?.w ?? a.w }
}

// ── Regler (LK) ─────────────────────────────────────────────────────────
// Frequenz^(1−a) · logDice^a. In der Mitte entsteht dieselbe Reihenfolge wie
// bei Frequenz × logDice, also die des Spiels „Kollokationen“ ohne Filter.

export const rangliste = (partner, r) => partner
  .map(([w, f, d]) => ({ w, f, d, s: f ** (1 - r / 10) * d ** (r / 10) }))
  .sort((p, q) => q.s - p.s)
  .slice(0, 8)

export const reglerText = (r) => {
  if (r === 0) return 'nur Frequenz'
  if (r === 10) return 'nur logDice'
  return `${100 - r * 10} % zu ${r * 10} %`
}

// ── Prüfen ──────────────────────────────────────────────────────────────

export const schreibt = (x) => x.typ === 'text' || x.typ === 'regler'

const MIN_ZEICHEN = 15
const zuKurz = (a) => String(a?.text ?? '').trim().length < MIN_ZEICHEN

/** Fehlt noch eine Eingabe, bevor geprüft werden kann? */
export function leer(x, a) {
  switch (x.typ) {
    case 'wahl': return a == null || (!!x.mehr && !a.length)
    case 'zuordnen': return !a || x.paare.some((_, i) => a[i] == null)
    case 'karte': return !a?.length || (!!x.anzahl && a.length < x.anzahl)
    case 'finden': return !a?.length
    case 'ersetzen': return x.saetze.some((_, i) => !a?.[i]?.trim())
    case 'setzen': return !a || x.setz.some((p) => !a.o[p.w])
    case 'bauen': return x.saetze.some((s, i) => a?.[i]?.length !== s.teile.length)
    case 'rechnen': return !String(a ?? '').trim()
    case 'regler': return a?.lw == null || a?.qz == null || zuKurz(a)
    default: return zuKurz(a)
  }
}

function pruefeWahl(x, a) {
  const gewaehlt = x.mehr ? a : [a]
  const falsch = gewaehlt.find((i) => !x.opt[i].ok)
  if (falsch != null) return { hinweis: x.opt[falsch].w }
  return gewaehlt.length === x.opt.filter((o) => o.ok).length ? { ok: true } : { teil: x.teil }
}

function pruefeZuordnen(x, a) {
  const n = x.paare.filter(([, ziel], i) => a[i] === ziel).length
  if (n === x.paare.length) return { ok: true }
  return { hinweis: x.milde ? x.hinweis : `${n} von ${x.paare.length} ${n === 1 ? 'stimmt' : 'stimmen'}. ${x.hinweis}` }
}

function pruefeKarte(x, a) {
  const falsch = a.find((w) => !x.ziel.includes(w))
  if (falsch) return { hinweis: x.falsch ? x.falsch[falsch] ?? x.falsch._ : `„${gross(falsch)}“ gehört nicht dazu. ${x.hinweis}` }
  const fehlt = x.ziel.length - a.length
  if (x.einer || !fehlt) return { ok: true }
  return { teil: `Das stimmt bis hierher. Es ${fehlt === 1 ? 'fehlt noch ein Adjektiv' : `fehlen noch ${fehlt} Adjektive`}.` }
}

function pruefeFinden(x, a) {
  const passt = a.find((i) => !x.saetze[i].falsch)
  if (passt != null) {
    const { wort, paar } = x.saetze[passt]
    return { hinweis: `„${wort}“ ${x.was ? `stimmt hier: ${paar}.` : `passt hier: „${paar}“ ist ein übliches Paar.`} ${x.hinweis}` }
  }
  const [einzahl, mehrzahl] = x.was ?? ['ein Verb', 'Verben']
  const fehlt = x.saetze.filter((s) => s.falsch).length - a.length
  if (!fehlt) return { ok: true }
  return { teil: `Das stimmt bis hierher. Es ${fehlt === 1 ? `fehlt noch ${einzahl}` : `fehlen noch ${fehlt} ${mehrzahl}`}.` }
}

// Gewertet wird, wie die Paare zueinander liegen, nicht der genaue Ort.
const LAGE = [
  ['f', 'weiter rechts', 'häufiger', (p) => `${zahl(p.f)} Belege`],
  ['d', 'höher', 'fester', (p) => `logDice ${dez(p.d)}`],
]
function pruefeSetzen(x, a) {
  for (const [wert, wo, wie, angabe] of LAGE) {
    const folge = [...x.setz].sort((p, q) => q[wert] - p[wert])
    for (let i = 0; i < folge.length - 1; i++) {
      const [p, q] = [folge[i], folge[i + 1]]
      if (a.o[p.w][wert] <= a.o[q.w][wert]) {
        return { hinweis: `„${gross(p.t)}“ muss ${wo} liegen als „${q.t}“, denn es ist ${wie}: ${angabe(p)} gegen ${angabe(q)}.` }
      }
    }
  }
  return { ok: true }
}

function pruefeRechnen(x, a) {
  const v = Number(String(a).replace(/\s/g, '').replace(',', '.').replace('−', '-'))
  if (!Number.isFinite(v)) return { teil: 'Gib nur eine Zahl ein, zum Beispiel 5,2.' }
  if (Math.abs(v - x.wert) <= x.tol) return { ok: true }
  return { hinweis: x.fehler.find(([f]) => Math.abs(v - f) <= 0.06)?.[1] ?? x.hinweis }
}

const UMLAUT = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }
/** „Kritik geuebt.“ → „geuebt“: das letzte Wort, klein, ohne Satzzeichen und Umlaute. */
const verbform = (s) => s.toLowerCase().replace(/[^a-zäöüß\s]/g, '').trim().split(/\s+/).at(-1).replace(/[äöüß]/g, (z) => UMLAUT[z])

/** Beurteilt ein eingetipptes Verb: { ok } | { form } (richtiges Verb, falsche Form) | { hinweis } */
export function pruefeVerb([, alt, , nomen, gut, nein], eingabe) {
  const wort = verbform(eingabe)
  const gleich = (w) => verbform(w) === wort
  if (gut.some(([passend]) => gleich(passend))) return { ok: true }
  if (gut.some(([, andere]) => andere && gleich(andere))) return { form: `„${eingabe.trim()}“ ist ein gutes Verb. Setz es noch in die Form, die in den Satz passt.` }
  const bekannt = Object.keys(nein).find((k) => k.split('|').some(gleich))
  if (bekannt) return { hinweis: nein[bekannt] }
  const steht = `„${nomen}“ im Nachschlagewerk`
  // Das durchgestrichene Verb und „machen“ sind bekannt schief, alles andere ist offen.
  if ([alt, 'machen', 'gemacht'].some(gleich)) return { hinweis: `„${eingabe.trim()}“ steht bei ${steht} nicht. Such dort ein Verb, das den Sinn trifft.` }
  return { hinweis: `Ob „${eingabe.trim()}“ hier passt, kann die App nicht sagen. Nimm ein Verb, das bei ${steht} steht und den Sinn trifft.` }
}

function pruefeErsetzen(x, a) {
  const urteile = x.saetze.map((s, i) => pruefeVerb(s, a[i]))
  const n = urteile.filter((u) => u.ok).length
  if (n === x.saetze.length) return { ok: true }
  if (urteile.some((u) => u.hinweis)) return { hinweis: n ? `${n} von ${x.saetze.length} ${n === 1 ? 'stimmt' : 'stimmen'}. Bei den anderen Sätzen steht jetzt ein Hinweis.` : 'Noch passt kein Verb. Bei jedem Satz steht jetzt ein Hinweis.' }
  return { teil: 'Die Verben stimmen. Nur die Form passt noch nicht überall, schau auf die Hinweise bei den Sätzen.' }
}

/** Steht der Satz richtig? `karten` sind die Teile, `folge` die angetippten Plätze. */
export function satzStimmt({ teile, auch = [], karten }, folge) {
  const satz = folge.map((k) => karten[k]).join(' ')
  return [teile, ...auch].some((t) => t.join(' ') === satz)
}

function pruefeBauen(x, a) {
  const n = x.saetze.filter((s, i) => satzStimmt(s, a[i])).length
  if (n === x.saetze.length) return { ok: true }
  return { hinweis: `${n ? `${n} von ${x.saetze.length} ${n === 1 ? 'stimmt' : 'stimmen'}. ` : ''}${x.hinweis}` }
}

const PRUEFER = { wahl: pruefeWahl, zuordnen: pruefeZuordnen, karte: pruefeKarte, finden: pruefeFinden, setzen: pruefeSetzen, rechnen: pruefeRechnen, ersetzen: pruefeErsetzen, bauen: pruefeBauen }

/**
 * Wertet eine Antwort aus. Genau eines von:
 *   ok          richtig
 *   teil        richtig, aber unvollständig (kostet keinen Versuch)
 *   hinweis     falsch, mit passendem Hinweis
 *   bearbeitet  Schreibaufgabe: wird verglichen, nicht bewertet
 */
export function pruefe(x, a) {
  return PRUEFER[x.typ] ? PRUEFER[x.typ](x, a) : { bearbeitet: true }
}

// ── Ablauf ──────────────────────────────────────────────────────────────
// Ein Lauf ist unveränderlich; jede Funktion gibt einen neuen zurück.
//   folge   Seiten: 'sehen' oder Bilderseiten, die Aufgaben, am Ende Wiederholungen und 'ende'
//   stand   je Aufgabe { x, a, v, st, msg, zuletzt }: Durchgang, Antwort, Versuche,
//           Status, Meldung und die zuletzt geprüfte Antwort
//   fertig  je Aufgabe 'gelöst' | 'bearbeitet'

export const offen = (t) => t.st === 'offen'
const frisch = (aufgabe, a = null) => ({ x: mische(aufgabe), a, v: 0, st: 'offen', msg: null })

/** Gespeicherte Ergebnisse → { id: 'gelöst' | 'bearbeitet' } */
export function fertigAus(ergebnisse) {
  const fertig = {}
  for (const r of ergebnisse) {
    if (r.correct === true) fertig[r.taskId] = 'gelöst'
    else if (r.correct === null) fertig[r.taskId] = 'bearbeitet'
  }
  return fertig
}

/** Die vier Schritte. Der Einstieg hat stattdessen Runden, jede mit einer Bilderseite (`zeigen`). */
export const schritteVon = (aufgaben) => (aufgaben[0].zeigen ? [...new Set(aufgaben.map((x) => x.schritt))] : SCHRITTE)

function grundfolge(aufgaben) {
  const seiten = aufgaben.flatMap((x) => [...(x.zeigen ? [{ id: 'zeigen', zu: x.id }] : []), { id: x.id }])
  return aufgaben[0].zeigen ? seiten : [{ id: 'sehen' }, ...seiten]
}

/** Neuer Lauf. Wer schon etwas geschafft hat, steigt bei der ersten offenen Aufgabe ein. */
export function neuerLauf(aufgaben, fertig = {}) {
  const lauf = {
    folge: grundfolge(aufgaben),
    pos: 0,
    sehen: 1,
    runde: 0,
    fertig,
    stand: Object.fromEntries(aufgaben.map((x) => [x.id, frisch(x)])),
  }
  if (!aufgaben.some((x) => fertig[x.id])) return lauf
  const naechste = aufgaben.find((x) => !fertig[x.id])
  if (naechste) return { ...lauf, pos: lauf.folge.findIndex((s) => (s.zu ?? s.id) === naechste.id) }
  return { ...lauf, folge: [...lauf.folge, { id: 'ende' }], pos: lauf.folge.length }
}

const mitFrischen = (lauf, aufgaben) => ({
  ...lauf.stand,
  ...Object.fromEntries(aufgaben.map((x) => {
    const t = lauf.stand[x.id]
    return [x.id, frisch(x, t.st === 'bearbeitet' ? { ...t.a, h: undefined } : null)]
  })),
})

/** Geht zu einer Seite. Hinter der letzten kommt einmal wieder, was nicht geklappt hat. */
export function gehe(lauf, aufgaben, pos) {
  if (pos < lauf.folge.length) return { ...lauf, pos: Math.max(0, pos) }
  const nochmal = aufgaben.filter((x) => lauf.stand[x.id].st === 'gezeigt' && !lauf.fertig[x.id])
  if (nochmal.length && !lauf.runde) {
    return {
      ...lauf,
      pos,
      runde: 1,
      stand: mitFrischen(lauf, nochmal),
      folge: [...lauf.folge, ...nochmal.map((x) => ({ id: x.id, runde: 1 }))],
    }
  }
  return { ...lauf, pos, runde: 1, folge: [...lauf.folge, { id: 'ende' }] }
}

/** Startet die genannten Aufgaben neu (Nachholen, Wiederholen), danach kommt das Ende. */
export function wiederhole(lauf, aufgaben, ids) {
  const auswahl = aufgaben.filter((x) => ids.includes(x.id))
  const basis = grundfolge(aufgaben)
  return {
    ...lauf,
    runde: 1,
    pos: basis.length,
    stand: mitFrischen(lauf, auswahl),
    folge: [...basis, ...auswahl.map((x) => ({ id: x.id, runde: 1 }))],
  }
}

/** Springt zur ersten Seite eines Schritts. */
export function zuSchritt(lauf, aufgaben, schritt) {
  const folge = grundfolge(aufgaben)
  const erste = aufgaben.find((x) => x.schritt === schritt)
  return { ...lauf, folge, pos: erste ? folge.findIndex((s) => (s.zu ?? s.id) === erste.id) : 0 }
}

export function antworte(lauf, id, a) {
  return { ...lauf, stand: { ...lauf.stand, [id]: { ...lauf.stand[id], a, msg: null } } }
}

/**
 * Prüft die Antwort auf die Aufgabe `id`.
 * `melden` ist das zu speichernde Ergebnis (true gelöst, null bearbeitet, false
 * zweimal falsch) oder undefined, solange nichts feststeht.
 */
export function pruefeLauf(lauf, id) {
  const t = lauf.stand[id]
  const r = pruefe(t.x, t.a)
  const mit = (neu, rest = {}) => ({ ...lauf, ...rest, stand: { ...lauf.stand, [id]: { ...t, msg: null, zuletzt: t.a, ...neu } } })
  if (r.ok) return { lauf: mit({ st: 'geloest' }, { fertig: { ...lauf.fertig, [id]: 'gelöst' } }), melden: true }
  if (r.bearbeitet) return { lauf: mit({ st: 'bearbeitet' }, { fertig: { ...lauf.fertig, [id]: 'bearbeitet' } }), melden: null }
  if (r.teil) return { lauf: mit({ msg: { art: 'teil', text: r.teil } }) }
  if (t.v >= 1) return { lauf: mit({ v: t.v + 1, st: 'gezeigt' }), melden: false }
  return { lauf: mit({ v: 1, msg: { art: 'hinweis', text: r.hinweis } }) }
}
