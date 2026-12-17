import { describe, it, expect, vi } from 'vitest'
import { weiterAktionen, naechstesLemma, naechsterModus } from './weiterAktionen'

const L = (id, lemma = id) => ({ id, lemma })

describe('naechstesLemma', () => {
  const lemmata = [L('a'), L('b'), L('c')]

  it('nimmt das nächste offene Wort nach dem aktuellen', () => {
    expect(naechstesLemma({ lemmata, playedIds: ['a'], currentId: 'a' })?.id).toBe('b')
  })

  it('springt zyklisch an den Anfang', () => {
    expect(naechstesLemma({ lemmata, playedIds: ['b', 'c'], currentId: 'c' })?.id).toBe('a')
  })

  it('überspringt gespielte und das aktuelle Wort', () => {
    expect(naechstesLemma({ lemmata, playedIds: ['b'], currentId: 'a' })?.id).toBe('c')
  })

  it('nimmt danach das Wort der Woche, sonst nichts', () => {
    const spezialLemma = L('s')
    expect(naechstesLemma({ lemmata, spezialLemma, playedIds: ['a', 'b', 'c'], currentId: 'c' })?.id).toBe('s')
    expect(naechstesLemma({ lemmata, spezialLemma, playedIds: ['a', 'b', 'c', 's'], currentId: 's' })).toBeNull()
  })

  it('eigenes Wort (nicht in der Liste) führt zum ersten offenen Tageswort', () => {
    expect(naechstesLemma({ lemmata, playedIds: ['a'], currentId: 'custom' })?.id).toBe('b')
  })
})

describe('naechsterModus', () => {
  it('nimmt den ersten verfügbaren, ungespielten Modus', () => {
    const m = naechsterModus([
      { label: 'Wort-Zwilling', available: true, played: true },
      { label: 'Zeitenwende', available: false, played: false },
      { label: 'Lückenfüller', available: true, played: false },
    ])
    expect(m.label).toBe('Lückenfüller')
  })

  it('liefert null, wenn alles gespielt ist', () => {
    expect(naechsterModus([{ available: true, played: true }])).toBeNull()
  })
})

describe('weiterAktionen', () => {
  it('ohne Angaben nur der Start-Knopf (keine Aktionen)', () => {
    expect(weiterAktionen(null, L('a'))).toEqual([])
  })

  it('offenes Wort → eine Hauptaktion „Nächstes Wort“', () => {
    const onLemma = vi.fn()
    const next = L('b', 'Hafen')
    const [a, ...rest] = weiterAktionen({ lemma: next, onLemma, onCustom: vi.fn(), mode: { label: 'Zeitenwende', onPlay: vi.fn() } }, L('a'))
    expect(rest).toEqual([])
    expect(a).toMatchObject({ overline: 'Nächstes Wort', label: 'Hafen', primary: true })
    a.onClick()
    expect(onLemma).toHaveBeenCalledWith(next)
  })

  it('alle Wörter gespielt → eigenes Wort + nächster Modus als Hauptaktion', () => {
    const aktionen = weiterAktionen({ lemma: null, onCustom: vi.fn(), mode: { label: 'Wort-Zwilling', onPlay: vi.fn() } }, L('a'))
    expect(aktionen.map((a) => [a.label, a.primary])).toEqual([['Eigenes Wort', false], ['Wort-Zwilling', true]])
    expect(aktionen[0].overline).toBe('Alle gespielt')
  })

  it('auch alle Modi gespielt → eigenes Wort wird Hauptaktion', () => {
    const aktionen = weiterAktionen({ lemma: null, onCustom: vi.fn(), mode: null }, { ...L('x'), isCustom: true })
    expect(aktionen).toHaveLength(1)
    expect(aktionen[0]).toMatchObject({ label: 'Eigenes Wort', primary: true, overline: 'Noch eins?' })
  })
})
