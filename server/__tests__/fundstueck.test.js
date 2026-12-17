import { describe, it, expect, vi, beforeEach } from 'vitest'

const zeilen = new Map()
vi.mock('../belege.js', () => ({
  scoreBeleg: (satz) => (satz.includes('schlecht') ? 0 : 8),
  fetchSaetzeMitKorpus: (ids) => ids.map((id) => zeilen.get(id)).filter(Boolean),
  belegAusZeile: (row) => ({ tokens: row.satz.split(' ').map((w) => ({ w })), quelle: row.ref }),
}))
vi.mock('../belegPruefung/details.js', () => ({ gepruefteSatzIds: () => null }))

const { autorUndWerk, istFundstueck, berechneFundstueck, bereiteFundstueckeVor, fundstueckFuer, fundstueckBeleg } = await import('../fundstueck.js')

const zeile = (id, satz, ref, korpus = 'dta_kern', jahr = 1835) => ({ id, satz, ref, korpus, jahr })

describe('autorUndWerk', () => {
  it('liest Autor und Werk aus „Autor: Werk. Jahr“', () => {
    expect(autorUndWerk("Büchner: Danton's Tod. 1835")).toEqual({ autor: 'Büchner', werk: "Danton's Tod" })
    expect(autorUndWerk('Alberti: Brot! 1888')).toEqual({ autor: 'Alberti', werk: 'Brot!' })
  })
  it('ohne bekannten Autor oder als Nachschlagewerk: null', () => {
    expect(autorUndWerk('N. N.: Moderne Dichter-Charaktere. 1885')).toBeNull()
    expect(autorUndWerk('Neue Rheinische Zeitung. 1849')).toBeNull()
    expect(autorUndWerk('Der Neue Pitaval, Bd. 41 (1870)')).toBeNull()
    expect(autorUndWerk('Hoffmann: [SB-Nr. 44: Friedrich Hoffmann]. 1832')).toBeNull()
    expect(autorUndWerk('Wander: Deutsches Sprichwörter-Lexikon. 1867')).toBeNull()
  })
})

describe('istFundstueck', () => {
  it('nur Literaturkorpora, ohne Ziffern, mit guter Satzqualität', () => {
    expect(istFundstueck(zeile(1, 'Die Nebel fingen an leise zu brauen.', 'Fontane: Wanderungen. 1873'))).toBe(true)
    expect(istFundstueck(zeile(2, 'Die Nebel brauen.', 'Fontane: Wanderungen. 1873', 'gei_digital'))).toBe(false)
    expect(istFundstueck(zeile(3, 'Seite 12: Nebel brauen.', 'Fontane: Wanderungen. 1873'))).toBe(false)
    expect(istFundstueck(zeile(4, 'Ein schlechter Satz.', 'Fontane: Wanderungen. 1873'))).toBe(false)
  })
})

describe('berechneFundstueck', () => {
  const lemmata = [
    { lemma: 'brauen', runden: { kollokatoren: [{ wort: 'Nebel' }, { wort: 'Bier' }] } },
    { lemma: 'schreien', runden: { kollokatoren: [{ wort: 'Esel' }] } },
  ]
  const geprueft = { 'brauen|Nebel': [1, 2], 'brauen|Bier': [3], 'schreien|Esel': [4] }
  const satzIds = (b, k) => geprueft[`${b}|${k}`] ?? null

  beforeEach(() => {
    zeilen.clear()
    zeilen.set(1, zeile(1, 'Die Nebel fingen an leise zu brauen.', 'Fontane: Wanderungen durch die Mark Brandenburg. 1873', 'dta_kern', 1873))
    zeilen.set(2, zeile(2, 'Nebel brauen heute.', 'Leipzig (deu_news) 1995', 'deu_news', 1995))
    zeilen.set(3, zeile(3, 'Bier wird gebraut.', 'Leipzig (deu_news) 1995', 'deu_news', 1995))
    zeilen.set(4, zeile(4, 'Die Esel werden schreien: es lebe die Republik.', "Büchner: Danton's Tod. 1835"))
  })

  it('wählt ein Paar mit Literaturbeleg, gleich für dasselbe Datum', async () => {
    const a = await berechneFundstueck('2026-12-18', lemmata, { satzIds })
    const b = await berechneFundstueck('2026-12-18', lemmata, { satzIds })
    expect(a).toEqual(b)
    expect(['Nebel', 'Esel']).toContain(a.kollokator)
    const alle = new Set()
    for (let t = 1; t <= 20; t++) alle.add((await berechneFundstueck(`2026-12-${String(t).padStart(2, '0')}`, lemmata, { satzIds })).kollokator)
    expect([...alle].sort()).toEqual(['Esel', 'Nebel'])
  })

  it('ohne geprüfte Literaturbelege: null', async () => {
    expect(await berechneFundstueck('2026-12-18', [lemmata[0]], { satzIds: (b, k) => (k === 'Bier' ? [3] : null) })).toBeNull()
  })

  it('DiBiLit ohne Jahr', async () => {
    zeilen.set(4, zeile(4, 'Die Esel werden schreien: es lebe die Republik.', 'Alberti: Im Suff. 1981', 'dibilit', 1981))
    const f = await berechneFundstueck('2026-12-18', [lemmata[1]], { satzIds })
    expect(f).toMatchObject({ basis: 'schreien', kollokator: 'Esel', autor: 'Alberti', werk: 'Im Suff', jahr: null })
  })
})

describe('Merker', () => {
  it('liefert Fundstück-Wort und -Beleg nur für vorbereitete Tage', async () => {
    zeilen.clear()
    zeilen.set(4, zeile(4, 'Die Esel werden schreien: es lebe die Republik.', "Büchner: Danton's Tod. 1835"))
    const details = await import('../belegPruefung/details.js')
    vi.spyOn(details, 'gepruefteSatzIds').mockImplementation((b, k) => (k === 'Esel' ? [4] : null))
    await bereiteFundstueckeVor([{ datum: '2026-12-18', lemmata: [{ lemma: 'schreien', runden: { kollokatoren: [{ wort: 'Esel' }] } }] }])

    expect(fundstueckFuer('2026-12-18')).toEqual({ basis: 'schreien', kollokator: 'Esel' })
    expect(fundstueckFuer('2026-12-19')).toBeNull()
    const beleg = fundstueckBeleg('Schreien', 'esel')
    expect(beleg.fundstueck).toEqual({ autor: 'Büchner', werk: "Danton's Tod", jahr: 1835 })
    expect(fundstueckBeleg('schreien', 'Hund')).toBeNull()

    // bleibt stehen, auch wenn später ein weiteres Paar einen Literaturbeleg hätte
    zeilen.set(5, zeile(5, 'Ein Hund kann schreien wie ein Kind.', 'Fontane: Effi Briest. 1895'))
    vi.mocked(details.gepruefteSatzIds).mockImplementation((b, k) => (k === 'Esel' ? [4] : [5]))
    const spaeter = [{ lemma: 'schreien', runden: { kollokatoren: [{ wort: 'Hund' }, { wort: 'Esel' }] } }]
    for (const datum of ['2026-12-18']) await bereiteFundstueckeVor([{ datum, lemmata: spaeter }])
    expect(fundstueckFuer('2026-12-18').kollokator).toBe('Esel')

    // Wort aus dem Tag genommen: neu gerechnet
    await bereiteFundstueckeVor([{ datum: '2026-12-18', lemmata: [{ lemma: 'schreien', runden: { kollokatoren: [{ wort: 'Hund' }] } }] }])
    expect(fundstueckFuer('2026-12-18').kollokator).toBe('Hund')

    await bereiteFundstueckeVor([{ datum: '2026-12-19', lemmata: [] }])
    expect(fundstueckFuer('2026-12-18')).toBeNull()
  })
})
