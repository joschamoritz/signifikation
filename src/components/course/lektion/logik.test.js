// Prüft Inhalte und Logik der neuen Kursstationen zusammen: Jede Aufgabe muss in
// jeder ausgelosten Fassung lösbar sein, und die Lösung darf kein Schema haben.
import { describe, expect, it } from 'vitest'
import { LEKTIONEN, aufgabenZeilen, getLektion, stufenVon } from '../../../../server/course/lektion/index.js'
import {
  antworte, fertigAus, gehe, hatSchema, leer, mische, neuerLauf, pruefe, pruefeLauf, pruefeVerb, rangliste, schritteVon, setzePunkt, wiederhole, zuSchritt,
} from './logik'
import { erklaerung } from './Bausteine'
import { BILD_NAMEN } from './Bilder'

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
const ALLE = LEKTIONEN.flatMap((l) => stufenVon(l).flatMap((s) => l.aufgaben[s].map((x) => [x.id, x])))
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
    case 'finden': return x.saetze.flatMap((s, i) => (s.falsch ? [i] : []))
    case 'setzen': return { o: Object.fromEntries(x.setz.map((p) => [p.w, { f: p.f, d: p.d }])), w: x.setz[0].w }
    case 'ersetzen': return x.saetze.map(([, , , , gut]) => gut[0][0])
    case 'bauen': return x.saetze.map((s) => s.teile.map((t) => s.karten.indexOf(t)))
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

  it('jede Station hat je Stufe Einstieg, Zusatz, Merksatz und Quelle', () => {
    for (const { station } of LEKTIONEN.filter((l) => l.sehen)) {
      for (const stufe of ['SekI', 'SekII', 'LK']) {
        const l = getLektion(station.id, stufe)
        for (const text of [l.sehen.einstieg, l.sehen.zusatz, l.sehen.naechstes, l.merksatz, l.quelle]) expect(text).toEqual(expect.any(String))
        expect([l.sehen.karte, l.sehen.skala, l.sehen.bauplan, l.sehen.anteile, l.sehen.protokoll].filter(Boolean)).toHaveLength(1)
      }
    }
  })

  it('jedes mit ~ markierte Wort hat eine Erklärung', () => {
    for (const l of LEKTIONEN) {
      const worte = [...JSON.stringify([l.aufgaben, l.sehen]).matchAll(/~([^~"]+)~/g)].map((m) => m[1])
      expect(worte.length).toBeGreaterThan(0)
      expect(worte.filter((w) => !erklaerung(l.glossar, w))).toEqual([])
    }
  })
})

describe('Einstieg „Erste Wortpaare“', () => {
  const l = getLektion('erste-wortpaare', 'DaZ')
  const { aufgaben } = l

  it('hat nur die Stufe DaZ, die anderen Stationen haben sie nicht', () => {
    expect(getLektion('erste-wortpaare', 'SekI')).toBeNull()
    expect(getLektion('wortpaare', 'DaZ')).toBeNull()
    expect([l.sehen, l.merksatz.length > 0, l.quelle.length > 0]).toEqual([null, true, true])
  })

  it('zeigt zwölf verschiedene Paare in drei Runden, jedes mit einem Bild', () => {
    const runden = aufgaben.filter((x) => x.zeigen)
    expect(schritteVon(aufgaben)).toEqual(runden.map((x) => x.schritt))
    const paare = runden.flatMap((x) => x.zeigen.paare)
    expect(new Set(paare.map(([bild]) => bild)).size).toBe(12)
    expect([...BILD_NAMEN].sort()).toEqual(paare.map(([bild]) => bild).sort())
    for (const x of aufgaben) for (const bild of [...(x.alle ?? []).map((z) => z[2]), ...(x.bilder ?? []).map((z) => z[0])]) expect(BILD_NAMEN).toContain(bild)
  })

  it('jede Runde beginnt mit den Bildern und endet mit einem eigenen Text', () => {
    const lauf = neuerLauf(aufgaben)
    expect(lauf.folge.slice(0, 2)).toEqual([{ id: 'zeigen', zu: aufgaben[0].id }, { id: aufgaben[0].id }])
    for (const s of schritteVon(aufgaben)) {
      const da = zuSchritt(lauf, aufgaben, s)
      expect(da.folge[da.pos].id).toBe('zeigen')
      expect(aufgaben.filter((x) => x.schritt === s).at(-1).typ).toBe('text')
    }
    // Wer die erste Runde geschafft hat, steigt bei den Bildern der zweiten ein.
    const weiter = neuerLauf(aufgaben, Object.fromEntries(aufgaben.slice(0, 3).map((x) => [x.id, 'gelöst'])))
    expect(weiter.folge[weiter.pos]).toEqual({ id: 'zeigen', zu: aufgaben[3].id })
  })

  it.each(aufgaben.filter((x) => x.typ === 'bauen').map((x) => [x.id, x]))('%s: Teile liegen nie schon richtig, falsche Folgen fallen auf', (_, aufgabe) => {
    for (const x of durchgaenge(aufgabe)) {
      expect(x.saetze).toHaveLength(aufgabe.ziehe)
      for (const s of x.saetze) expect(s.karten).not.toEqual(s.teile)
      const eins = [loesung(x)[0], x.saetze[1].karten.map((_k, i) => i)]
      expect(pruefe(x, eins).hinweis).toContain('1 von 2 stimmt')
      expect(leer(x, [eins[0]])).toBe(true)
      expect(leer(x, [eins[0], eins[1].slice(1)])).toBe(true)
    }
  })
})

describe('Nachschlagen und Ersetzen', () => {
  const { nachschlagen: werk } = getLektion('werkstatt', 'SekI')
  const ersetzen = ALLE.filter(([, x]) => x.typ === 'ersetzen')

  it('jedes aufschlagbare Nomen hat Verben mit Zahlen, Beleg und Quelle', () => {
    const gebraucht = ALLE.flatMap(([, x]) => [...(x.nachschlagen?.nomen ?? []), ...(x.typ === 'ersetzen' ? x.saetze.map((s) => s[3]) : [])])
    expect(new Set(gebraucht)).toEqual(new Set(Object.keys(werk.nomen)))
    for (const { verben } of Object.values(werk.nomen)) {
      for (const [verb, belege, logDice, jeSorte, satz, quelle] of verben) {
        expect([belege > 0, logDice > 0, jeSorte.length], verb).toEqual([true, true, werk.textsorten.length])
        expect(satz.split('**').length, satz).toBeGreaterThanOrEqual(3)
        expect(quelle).toMatch(/^(Deutscher Bundestag|Wortschatz-Korpus)/)
      }
      const zahlen = verben.map((v) => v[1])
      expect(zahlen).toEqual([...zahlen].sort((p, q) => q - p))
    }
  })

  it.each(ersetzen)('%s: zu jedem Verb im Nachschlagewerk hat jeder Satz ein eigenes Urteil', (_, x) => {
    for (const s of x.saetze) {
      for (const [verb] of werk.nomen[s[3]].verben) {
        const u = pruefeVerb(s, verb)
        expect(u.ok || u.form || !u.hinweis.startsWith('Ob „'), `${s[3]}: ${verb}`).toBeTruthy()
      }
      // Das durchgestrichene Verb darf nicht selbst als Lösung gelten.
      expect(pruefeVerb(s, s[1]).ok, s[0]).toBeUndefined()
    }
  })

  it.each(ersetzen)('%s: zieht eine Auswahl in der Reihenfolge der Geschichte', (_, x) => {
    const lagen = durchgaenge(x).map((y) => y.saetze.map((s) => x.saetze.indexOf(s)))
    expect(lagen.every((l) => l.length === x.ziehe && l.every((n, i) => !i || n > l[i - 1]))).toBe(true)
    expect(new Set(lagen.flat()).size).toBe(x.saetze.length)
  })

  it('nimmt andere Schreibweisen an, unterscheidet Form, Sinn und Unbekanntes', () => {
    const x = ersetzen[0][1]
    const kritik = x.saetze.find((s) => s[3] === 'Kritik')
    for (const w of ['geübt', ' Geübt. ', 'geuebt', 'Kritik geäußert']) expect(pruefeVerb(kritik, w)).toEqual({ ok: true })
    expect(pruefeVerb(kritik, 'üben').form).toContain('gutes Verb')
    expect(pruefeVerb(kritik, 'geerntet').hinweis).toContain('wird kritisiert')
    expect(pruefeVerb(kritik, 'geflogen').hinweis).toContain('kann die App nicht sagen')
    for (const w of ['gesagt', 'gemacht']) expect(pruefeVerb(kritik, w).hinweis).toContain('im Nachschlagewerk nicht')
    expect(pruefeVerb(kritik, '?!').hinweis).toBeTruthy()
    const eins = { ...x, saetze: [kritik, x.saetze.find((s) => s[3] === 'Fehler')] }
    expect(pruefe(eins, ['üben', 'gemacht'])).toHaveProperty('teil')
    expect(pruefe(eins, ['geerntet', 'gemacht']).hinweis).toContain('1 von 2 stimmt')
  })
})

describe('Auszeichnung in den Texten', () => {
  const texte = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texte) : [])

  it('~Wort~ steht nie in **fett**, sonst bliebe das Zeichen sichtbar', () => {
    for (const t of LEKTIONEN.flatMap((l) => texte([l.aufgaben, l.sehen, l.merksatz]))) {
      for (const fett of t.split('**').filter((_, i) => i % 2)) expect(fett, t).not.toContain('~')
    }
  })

  it('in antippbaren Antworten gibt es keine Erklärwörter: Tippen hieße sonst zweierlei', () => {
    for (const [id, x] of ALLE) for (const o of x.opt ?? []) expect(o.t, id).not.toContain('~')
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

  it.each(ALLE.filter(([, x]) => x.typ === 'finden'))('%s: schiefe Verben wechseln, jedes Verb steht mal so, mal so', (_, aufgabe) => {
    const lagen = durchgaenge(aufgabe).map((x) => x.saetze.map((s) => Number(s.falsch)))
    expect(lagen.filter(hatSchema)).toEqual([])
    expect(new Set(lagen.map((l) => l.reduce((s, n) => s + n))).size).toBeGreaterThan(1)
    aufgabe.saetze.forEach(([, gut, schlecht], i) => {
      const anteil = lagen.filter((l) => l[i]).length / lagen.length
      expect(anteil).toBeGreaterThan(0.25)
      expect(anteil).toBeLessThan(0.75)
      expect(schlecht).not.toBe(gut)
    })
  })

  it('finden: meldet ein zu Unrecht angetipptes Verb und zählt, was noch fehlt', () => {
    const x = mische(ALLE.find(([, y]) => y.typ === 'finden')[1], zufallAus(1))
    const richtig = loesung(x)
    const passend = x.saetze.findIndex((s) => !s.falsch)
    expect(pruefe(x, [...richtig, passend]).hinweis).toContain(`„${x.saetze[passend].paar}“ ist ein übliches Paar`)
    expect(pruefe(x, richtig.slice(1)).teil).toMatch(/fehl(t|en) noch/)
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
