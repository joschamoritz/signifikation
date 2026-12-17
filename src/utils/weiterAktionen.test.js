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
  const modi = [
    { key: 'kollokationen', available: true, played: false },
    { key: 'wortzwilling', available: true, played: true },
    { key: 'zeitenwende', available: false, played: false },
    { key: 'lueckenfueller', available: true, played: false },
  ]

  it('nimmt den ersten offenen Modus nach dem aktuellen', () => {
    expect(naechsterModus(modi, 'kollokationen').key).toBe('lueckenfueller')
  })

  it('läuft nach ④ zyklisch zu ① weiter', () => {
    expect(naechsterModus(modi, 'wortzwilling').key).toBe('lueckenfueller')
    expect(naechsterModus(modi.map((m) => m.key === 'lueckenfueller' ? { ...m, played: true } : m), 'wortzwilling').key).toBe('kollokationen')
  })

  it('bietet nie den aktuellen Modus an und liefert null, wenn alles gespielt ist', () => {
    expect(naechsterModus([{ key: 'wortzwilling', available: true, played: false }], 'wortzwilling')).toBeNull()
    expect(naechsterModus([{ key: 'x', available: true, played: true }])).toBeNull()
  })
})

describe('weiterAktionen', () => {
  it('ohne Angaben nur der Start-Knopf (keine Aktionen)', () => {
    expect(weiterAktionen(null)).toEqual([])
  })

  it('offenes Element → eine Hauptaktion', () => {
    const onPlay = vi.fn()
    const [a, ...rest] = weiterAktionen({
      next: { overline: 'Nächstes Wort', label: 'Hafen', onPlay },
      onCustom: vi.fn(),
      mode: { label: 'Zeitenwende', onPlay: vi.fn() },
    })
    expect(rest).toEqual([])
    expect(a).toMatchObject({ overline: 'Nächstes Wort', label: 'Hafen', primary: true })
    a.onClick()
    expect(onPlay).toHaveBeenCalled()
  })

  it('alles gespielt → eigenes Wort + nächster Modus als Hauptaktion', () => {
    const aktionen = weiterAktionen({ next: null, onCustom: vi.fn(), mode: { label: 'Wort-Zwilling', onPlay: vi.fn() } })
    expect(aktionen.map((a) => [a.label, a.primary])).toEqual([['Eigenes Wort', false], ['Wort-Zwilling', true]])
    expect(aktionen[0].overline).toBe('Alle gespielt')
  })

  it('alles gespielt → Tagesbilanz als Hauptaktion, eigenes Wort daneben', () => {
    const onDayComplete = vi.fn()
    const aktionen = weiterAktionen({ next: null, mode: null, onCustom: vi.fn(), onDayComplete })
    expect(aktionen.map((a) => [a.key, a.primary])).toEqual([['eigenes', false], ['tag', true]])
    expect(aktionen.map((a) => a.overline)).toEqual(['Noch eins?', 'Heute geschafft'])
    aktionen[1].onClick()
    expect(onDayComplete).toHaveBeenCalled()
  })

  it('Tagesbilanz erst, wenn kein Modus mehr offen ist', () => {
    const aktionen = weiterAktionen({ next: null, mode: { label: 'Zeitenwende', onPlay: vi.fn() }, onCustom: vi.fn(), onDayComplete: vi.fn() })
    expect(aktionen.map((a) => a.key)).toEqual(['eigenes', 'modus'])
  })

  it('Wort-Zwilling: eigenes Paar, nach eigenem Spiel „Noch eins?“ als Hauptaktion', () => {
    const aktionen = weiterAktionen({ next: null, onCustom: vi.fn(), mode: null, customLabel: 'Eigenes Paar', isCustom: true })
    expect(aktionen).toHaveLength(1)
    expect(aktionen[0]).toMatchObject({ label: 'Eigenes Paar', primary: true, overline: 'Noch eins?' })
  })
})
