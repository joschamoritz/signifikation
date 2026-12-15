// Prüft Inhalte und Logik der neuen Kursstationen zusammen: Jede Aufgabe muss in
// jeder ausgelosten Fassung lösbar sein, und die Lösung darf kein Schema haben.
import { describe, expect, it } from 'vitest'
import { LEKTIONEN, LEKTION_STUFEN, aufgabenZeilen, getLektion } from '../../../../server/course/lektion/index.js'
import {
  antworte, fertigAus, gehe, hatSchema, leer, mische, neuerLauf, pruefe, pruefeLauf, rangliste, setzePunkt, wiederhole, zuSchritt,
} from './logik'
import { erklaerung } from './Bausteine'

// Wiederholbarer Zufall (mulberry32), damit ein Fehlschlag nachstellbar bleibt.
function zufallAus(saat) {
  let s = saat
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let z = Math.imul(s ^ (s >>> 15), 1 | s)
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296
  }
}
const DURCHGAENGE = 300
const ALLE = LEKTIONEN.flatMap((l) => LEKTION_STUFEN.flatMap((s) => l.aufgaben[s].map((x) => [x.id, x])))
const durchgaenge = (x) => Array.from({ length: DURCHGAENGE }, (_, i) => mische(x, zufallAus(i + 1)))

/** Musterlösung eines Durchgangs, abgeleitet aus den Inhalten. */
function loesung(x) {
  switch (x.typ) {
    case 'wahl': {
      const ok = x.opt.flatMap((o, i) => (o.ok ? [i] : []))
      return x.mehr ? ok : ok[0]
    }
    case 'zuordnen': return x.paare.map(([, ziel]) => ziel)
    case 'karte': return x.einer ? x.ziel.slice(0, 1) : x.ziel
    case 'setzen': return { o: Object.fromEntries(x.setz.map((p) => [p.w, { f: p.f, d: p.d }])), w: x.setz[0].w }
    case 'rechnen': return String(x.wert.toFixed(1)).replace('.', ',')
    case 'regler': return { r: 5, lw: 5, qz: 7, text: x.muster }
    default: return { text: x.muster }
  }
}

describe('Aufgaben der neuen Kursstationen', () => {
  it.each(ALLE)('%s: Musterlösung gilt in jedem Durchgang', (_, aufgabe) => {
    for (const x of durchgaenge(aufgabe)) {
      const a = loesung(x)
      expect(leer(x, a)).toBe(false)
      const r = pruefe(x, a)
      expect(r.ok || r.bearbeitet, JSON.stringify(r)).toBe(true)
    }
  })

  it.each(ALLE.filter(([, x]) => x.typ === 'wahl'))('%s: jede falsche Antwort hat einen eigenen Hinweis', (_, aufgabe) => {
    const falsch = aufgabe.opt.map((o, i) => [o, i]).filter(([o]) => !o.ok)
    for (const [o, i] of falsch) expect(pruefe(aufgabe, aufgabe.mehr ? [i] : i).hinweis).toBe(o.w)
    expect(new Set(falsch.map(([o]) => o.w)).size).toBe(falsch.length)
    expect(new Set(aufgabe.opt.map((o) => o.t)).size).toBe(aufgabe.opt.length)
  })

  it.each(ALLE.filter(([, x]) => x.typ === 'karte'))('%s: gesuchte Punkte liegen auf der Karte und erfüllen die Grenze', (_, x) => {
    const punkte = new Map(x.karte.p.map((p) => [p.w, p]))
    expect(x.ziel.every((w) => punkte.has(w))).toBe(true)
    if (!x.grenze) return
    const drin = x.karte.p.filter((p) => p.f > x.grenze[0] && p.d > x.grenze[1]).map((p) => p.w)
    expect([...drin].sort()).toEqual([...x.ziel].sort())
  })

  it('Aufgaben-IDs sind eindeutig und passen zum Schema der Ergebnis-Route', () => {
    const ids = LEKTIONEN.flatMap((l) => aufgabenZeilen(l).map((z) => z.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => /^[A-Za-z0-9-]{1,96}$/.test(id))).toBe(true)
  })

  it('jedes mit ~ markierte Wort hat eine Erklärung', () => {
    for (const l of LEKTIONEN) {
      const worte = [...JSON.stringify([l.aufgaben, l.sehen]).matchAll(/~([^~"]+)~/g)].map((m) => m[1])
      expect(worte.length).toBeGreaterThan(0)
      expect(worte.filter((w) => !erklaerung(l.glossar, w))).toEqual([])
    }
  })
})

describe('Lösungen ohne Schema', () => {
  it('erkennt durchschaubare Folgen', () => {
    for (const f of [[0, 1, 0, 1, 0, 1], [1, 0, 1], [0, 0, 0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 0], [0, 1, 2], [2, 1, 0]]) expect(hatSchema(f), f.join()).toBe(true)
    for (const f of [[0, 1, 1, 0, 1, 0], [0, 1, 1, 0], [1, 0, 2], [0, 2, 1]]) expect(hatSchema(f), f.join()).toBe(false)
  })

  it.each(ALLE.filter(([, x]) => x.typ === 'zuordnen'))('%s: keine Folge ist durchschaubar, die Folgen wechseln', (_, aufgabe) => {
    const folgen = durchgaenge(aufgabe).map((x) => x.paare.map(([, ziel]) => ziel))
    expect(folgen.filter(hatSchema)).toEqual([])
    expect(new Set(folgen.map((f) => f.join())).size).toBeGreaterThanOrEqual(4)
    // Jedes Ziel kommt vor, sonst wäre die Frage schief.
    expect(folgen.every((f) => new Set(f).size === aufgabe.ziele.length)).toBe(true)
  })

  it.each(ALLE.filter(([, x]) => x.vorrat))('%s: auch das Verhältnis wechselt', (_, aufgabe) => {
    const anzahl = durchgaenge(aufgabe).map((x) => x.paare.filter(([, ziel]) => ziel === 0).length)
    expect(new Set(anzahl).size).toBe(3)
    expect(durchgaenge(aufgabe).every((x) => x.paare.length === aufgabe.ziehe)).toBe(true)
  })

  it.each(ALLE.filter(([, x]) => x.typ === 'wahl' && !x.mehr))('%s: die richtige Antwort steht nicht immer am selben Platz', (_, aufgabe) => {
    const plaetze = durchgaenge(aufgabe).map((x) => x.opt.findIndex((o) => o.ok))
    const beweglich = aufgabe.opt.filter((o) => !o.letzte).length
    for (let i = 0; i < beweglich; i++) {
      const anteil = plaetze.filter((p) => p === i).length / plaetze.length
      expect(anteil).toBeGreaterThan(0.6 / beweglich)
    }
  })

  it.each(ALLE.filter(([, x]) => x.typ === 'wahl' && !x.mehr))('%s: die richtige Antwort verrät sich nicht durch ihre Länge', (_, aufgabe) => {
    const laenge = (o) => o.t.replace(/[~*]/g, '').length
    const richtig = laenge(aufgabe.opt.find((o) => o.ok))
    const laengste = Math.max(...aufgabe.opt.filter((o) => !o.ok).map(laenge))
    expect(richtig).toBeLessThanOrEqual(laengste * 1.15)
  })

  it('kein Aufgabentext verweist auf einen ausgelosten Platz', () => {
    for (const [id, x] of ALLE) {
      const text = [x.frage, x.hinweis, x.muster, ...(x.opt ?? []).map((o) => `${o.t} ${o.w ?? ''}`)].join(' ')
      expect(text, id).not.toMatch(/Liste [ABC]\b|(erste|zweite|dritte|letzte) (Antwort|Zeile)/)
    }
  })

  it('die Listen des LK heißen in der Lösung so wie in der Aufgabe', () => {
    const [, aufgabe] = ALLE.find(([, x]) => x.listen)
    for (const x of durchgaenge(aufgabe)) {
      const name = x.listen.find((l) => l.woerter === aufgabe.listen[0]).name
      expect(x.loesung).toContain(`Liste ${name} folgt der Frequenz`)
      expect(x.paare.find(([, ziel]) => ziel === 0)[0]).toBe(`Liste ${name}`)
    }
  })
})

describe('Ablauf', () => {
  const { aufgaben } = getLektion('haeufig-und-fest', 'SekI')
  const ids = aufgaben.map((x) => x.id)
  const loese = (lauf, id) => pruefeLauf(antworte(lauf, id, loesung(lauf.stand[id].x)), id)
  const falsch = (lauf, id) => {
    const { x } = lauf.stand[id]
    return pruefeLauf(antworte(lauf, id, x.opt.findIndex((o) => !o.ok)), id)
  }

  it('gibt zwei Versuche und meldet erst danach „nicht gelöst“', () => {
    const eins = falsch(neuerLauf(aufgaben), ids[0])
    expect(eins.melden).toBeUndefined()
    expect(eins.lauf.stand[ids[0]].msg.art).toBe('hinweis')
    const zwei = falsch(eins.lauf, ids[0])
    expect(zwei.melden).toBe(false)
    expect(zwei.lauf.stand[ids[0]].st).toBe('gezeigt')
  })

  it('bringt eine nicht geschaffte Aufgabe am Ende einmal wieder, dann kommt das Ende', () => {
    let lauf = falsch(falsch(neuerLauf(aufgaben), ids[0]).lauf, ids[0]).lauf
    for (const id of ids.slice(1)) lauf = loese(lauf, id).lauf
    lauf = gehe(lauf, aufgaben, lauf.folge.length)
    expect(lauf.folge[lauf.pos]).toEqual({ id: ids[0], runde: 1 })
    expect(lauf.stand[ids[0]].st).toBe('offen')
    const { lauf: fertig, melden } = loese(lauf, ids[0])
    expect(melden).toBe(true)
    const ende = gehe(fertig, aufgaben, fertig.pos + 1)
    expect(ende.folge[ende.pos].id).toBe('ende')
    expect(Object.keys(ende.fertig)).toHaveLength(ids.length)
  })

  it('steigt mit gespeichertem Stand bei der ersten offenen Aufgabe ein', () => {
    const fertig = fertigAus([{ taskId: ids[0], correct: true }, { taskId: ids[1], correct: false }, { taskId: ids[4], correct: null }])
    expect(fertig).toEqual({ [ids[0]]: 'gelöst', [ids[4]]: 'bearbeitet' })
    const lauf = neuerLauf(aufgaben, fertig)
    expect(lauf.folge[lauf.pos].id).toBe(ids[1])
    const alles = neuerLauf(aufgaben, Object.fromEntries(ids.map((id) => [id, 'gelöst'])))
    expect(alles.folge[alles.pos].id).toBe('ende')
  })

  it('lost bei einer Wiederholung neu aus und lässt Geschafftes stehen', () => {
    const lauf = loese(neuerLauf(aufgaben), ids[1]).lauf
    const wieder = wiederhole(lauf, aufgaben, [ids[1]])
    expect(wieder.folge[wieder.pos].id).toBe(ids[1])
    expect(wieder.stand[ids[1]]).toMatchObject({ st: 'offen', a: null, v: 0 })
    expect(wieder.stand[ids[1]].x).not.toBe(lauf.stand[ids[1]].x)
    expect(wieder.fertig[ids[1]]).toBe('gelöst')
    expect(zuSchritt(wieder, aufgaben, 'Anwenden').pos).toBe(ids.length)
  })
})

describe('Karte und Regler', () => {
  const { partner, aufgaben } = getLektion('haeufig-und-fest', 'SekI')

  it('die Reglermitte ergibt die Reihenfolge von Frequenz × logDice', () => {
    const produkt = [...partner].sort((p, q) => q[1] * q[2] - p[1] * p[2]).slice(0, 8).map(([w]) => w)
    expect(rangliste(partner, 5).map((p) => p.w)).toEqual(produkt)
  })

  it('nennt beim Setzen, welches Paar falsch liegt', () => {
    const x = aufgaben.find((a) => a.typ === 'setzen')
    const a = loesung(x)
    a.o.schön = { f: 12000, d: 5 }
    expect(pruefe(x, a).hinweis).toMatch(/„Blondes Haar“ muss weiter rechts liegen als „schönes Haar“/)
  })

  it('wählt nach dem Setzen das nächste offene Paar', () => {
    const x = aufgaben.find((a) => a.typ === 'setzen')
    const a = setzePunkt(x, null, 4000, 10)
    expect(a.w).toBe(x.setz[1].w)
    expect(Object.keys(a.o)).toEqual([x.setz[0].w])
  })
})
