import { describe, it, expect } from 'vitest'
import { leseGespielteWoerter, gespieltText } from './gespielteWoerter'

function speicherMit(eintraege) {
  const daten = new Map(Object.entries(eintraege))
  return {
    get length() { return daten.size },
    key: (i) => [...daten.keys()][i] ?? null,
    getItem: (k) => daten.get(k) ?? null,
  }
}

const spiel = (lemma, total, label) => ({ id: lemma.toLowerCase(), lemma, total, medal: { label } })

describe('leseGespielteWoerter', () => {
  it('liest nur Tagesstände und nimmt je Wort das beste Ergebnis', () => {
    const speicher = speicherMit({
      'sig_2026-12-01': JSON.stringify([spiel('Zukunft', 4, 'Silber'), spiel('Haus', 2, 'Teilgenommen')]),
      'sig_2026-12-10': JSON.stringify([spiel('Zukunft', 8, 'Gold')]),
      'sig_wz_2026-12-10': JSON.stringify([spiel('Fremd', 10, 'Gold')]),
      'sig_activity': JSON.stringify(['2026-12-10']),
    })
    const woerter = leseGespielteWoerter(speicher)
    expect([...woerter.keys()].sort()).toEqual(['Haus', 'Zukunft'])
    expect(woerter.get('Zukunft')).toEqual({ datum: '2026-12-10', punkte: 8, medaille: 'Gold' })
  })

  it('gleiche Punktzahl: das spätere Datum gewinnt', () => {
    const speicher = speicherMit({
      'sig_2026-12-10': JSON.stringify([spiel('Zukunft', 6, 'Silber')]),
      'sig_2026-11-01': JSON.stringify([spiel('Zukunft', 6, 'Silber')]),
    })
    expect(leseGespielteWoerter(speicher).get('Zukunft').datum).toBe('2026-12-10')
  })

  it('übersteht kaputte Einträge', () => {
    const speicher = speicherMit({ 'sig_2026-12-01': '{kaputt', 'sig_2026-12-02': '"text"' })
    expect(leseGespielteWoerter(speicher).size).toBe(0)
  })
})

describe('gespieltText', () => {
  const heute = new Date(2026, 11, 17)
  it('Datum und Medaille, Jahr nur außerhalb des laufenden', () => {
    expect(gespieltText({ datum: '2026-12-03', medaille: 'Gold' }, heute)).toBe('Gespielt am 3. Dezember · Gold')
    expect(gespieltText({ datum: '2025-08-21', medaille: 'Bronze' }, heute)).toBe('Gespielt am 21. August 2025 · Bronze')
  })
  it('„Teilgenommen“ ohne Medaille', () => {
    expect(gespieltText({ datum: '2026-12-03', medaille: 'Teilgenommen' }, heute)).toBe('Gespielt am 3. Dezember')
  })
})
