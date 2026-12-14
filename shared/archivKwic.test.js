import { describe, expect, it } from 'vitest'
import { istFormVon, kwicZeile } from './archivKwic.js'

/** Tokens wie aus server/belege.js › tokenize(): an Leerzeichen getrennt, hl an Basis/Kollokator. */
const tok = (satz, markiert = []) =>
  satz.split(' ').map((w, i) => ({ w, ws: i > 0, hl: markiert.includes(i) }))
const text = (abschnitte) => abschnitte.map((a) => a.t).join('')

describe('istFormVon', () => {
  it('erkennt Flexionsformen von Adjektiven und Substantiven', () => {
    expect(istFormVon('dankbarer', 'dankbar', 'Adjektiv')).toBe(true)
    expect(istFormVon('alten', 'alt', 'Adjektiv')).toBe(true)
    expect(istFormVon('Gedanken,', 'Gedanke', 'Substantiv')).toBe(true)
  })

  it('unterstreicht keine fremden Wörter mit gleichem Anfang', () => {
    expect(istFormVon('Altar', 'alt', 'Adjektiv')).toBe(false)
    expect(istFormVon('Gutachten', 'gut', 'Adjektiv')).toBe(false)
    expect(istFormVon('Zeitung', 'Zeit', 'Substantiv')).toBe(false)
  })

  it('erkennt regelmäßige Verbformen samt Partizip', () => {
    expect(istFormVon('weckt', 'wecken', 'Verb')).toBe(true)
    expect(istFormVon('weckte', 'wecken', 'Verb')).toBe(true)
    expect(istFormVon('geweckt.', 'wecken', 'Verb')).toBe(true)
    expect(istFormVon('sammelt', 'sammeln', 'Verb')).toBe(true)
    expect(istFormVon('Wecker', 'wecken', 'Verb')).toBe(false)
  })
})

describe('kwicZeile', () => {
  it('stellt die Basis in die Mitte und markiert Kollokatoren aus der Liste', () => {
    const z = kwicZeile(tok('Er blieb uns in dankbarer Erinnerung erhalten.', [5]), 'Erinnerung', {
      kollokatoren: [{ kollokator: 'dankbar', pos: 'Adjektiv' }],
    })
    expect(z.wort).toBe('Erinnerung')
    expect(text(z.links)).toBe('Er blieb uns in dankbarer')
    expect(text(z.rechts)).toBe('erhalten.')
    expect(z.links.filter((a) => a.k).map((a) => a.t)).toEqual(['dankbarer'])
    expect(text(z.ganz)).toBe('Er blieb uns in dankbarer Erinnerung erhalten.')
    expect(z.ganz.find((a) => a.b).t).toBe('Erinnerung')
  })

  it('nimmt bei Belegen zu einem Paar die Basis als Mitte, nicht das erste markierte Wort', () => {
    // Der Server markiert Kollokator (0) und Basis (2); die Mitte bleibt die Basis.
    const z = kwicZeile(tok('Geweckt wurden Erinnerungen an früher.', [0, 2]), 'Erinnerung', { paar: true })
    expect(z.wort).toBe('Erinnerungen')
    expect(z.links.filter((a) => a.k).map((a) => a.t)).toEqual(['Geweckt'])
    expect(z.rechts.some((a) => a.k)).toBe(false)
  })

  it('kürzt langen Kontext auf beiden Seiten', () => {
    const satz = 'a b c d e f g h Wasser i j k l m n o p'
    const z = kwicZeile(tok(satz, [8]), 'Wasser', { kontext: 3 })
    expect(text(z.links)).toBe('… f g h')
    expect(text(z.rechts)).toBe('i j k …')
    expect(text(z.ganz)).toBe(satz)
  })

  it('kommt mit der Basis am Satzanfang und am Satzende zurecht', () => {
    expect(kwicZeile(tok('Wasser fließt.', [0]), 'Wasser').links).toEqual([])
    expect(kwicZeile(tok('Er holt Wasser.', [2]), 'Wasser').rechts).toEqual([])
  })

  it('liefert ohne erkennbare Basis nur den ganzen Satz', () => {
    const z = kwicZeile(tok('Hier steht etwas anderes.'), 'Wasser')
    expect(z.wort).toBeUndefined()
    expect(text(z.ganz)).toBe('Hier steht etwas anderes.')
    expect(kwicZeile([], 'Wasser')).toBeNull()
  })
})
