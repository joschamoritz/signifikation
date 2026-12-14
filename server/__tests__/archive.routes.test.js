/**
 * server/__tests__/archive.routes.test.js
 *
 * End-to-End-Test der SEO-Archiv-Routen (/archiv, /wort/:slug, /sitemap.xml)
 * gegen einen gemockten Store – deterministisch, ohne DB.
 *
 * Prueft v. a.:
 *  - nur VERGANGENE Tage werden indexiert (zukuenftige Lemmata fehlen)
 *  - interne Felder (Loesung/notiz/bonusFrage) leaken nicht in die Antwort
 *  - kanonische Slug-Redirects + 404 fuer Unbekanntes
 */
import express from 'express'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../store.js', () => ({
  load: vi.fn(() => [
    {
      id: 'a', lemma: 'Öl', pos: 'Substantiv', wortart: 'Substantiv', ipa: 'øːl',
      definition: 'fettige Flüssigkeit', definitionen: ['fettige Flüssigkeit'],
      runden: { kollokatoren: [{ wort: 'GEHEIMLOESUNG' }], notiz: 'GEHEIM' },
      notiz: 'INTERN-NOTIZ', bonusFrage: { frage: 'LEAK-FRAGE' },
    },
    { id: 'b', lemma: 'Haus', wortart: 'Substantiv', ipa: 'haʊ̯s', definitionen: ['Gebäude'], runden: {} },
    { id: 'c', lemma: 'Zukunftswort', wortart: 'Substantiv', definitionen: ['nur zukuenftig'] },
    { id: 'd', lemma: 'Wiederkehr', wortart: 'Substantiv', definitionen: ['schon gespielt, kommt wieder'] },
  ]),
  loadKalender: vi.fn(() => ({
    '2020-03-14': { ids: ['a', 'b'], thema_kurz: 'Tag des Öls' },
    '2021-05-01': { ids: ['d'] }, // vergangen …
    '2999-12-31': { ids: ['c'] }, // nur Zukunft → darf nicht indexiert werden
    '2999-06-01': { ids: ['d'] }, // … aber erneut geplant → komplett raus (Loesungsleak)
  })),
}))

vi.mock('../belege.js', () => ({
  fetchBelegeForLemma: vi.fn((lemma) =>
    lemma === 'Öl'
      ? [{ satz: 'Das Öl floss langsam.', quelle: 'Testkorpus 2018 · CC BY-SA',
          kwic: { left: 'Das', keyword: 'Öl', right: 'floss langsam.' } }]
      : []),
}))

vi.mock('../wortprofil.js', () => ({
  fetchSyntagmaticPatterns: vi.fn((lemma) =>
    lemma === 'Öl'
      ? { total: 500, patterns: [
          { kollokator: 'flüssig', pos: 'Adjektiv', relation: 'ATTR', muster: 'Adjektivattribut', prep: '', frequency: 210, logDice: 9.1, anteil: 4.2, stellung: 'vor' },
          { kollokator: 'zähflüssig', pos: 'Adjektiv', relation: 'ATTR', muster: 'Adjektivattribut', prep: '', frequency: 80, logDice: 8.3, anteil: 1.6, stellung: 'vor' },
        ] }
      : { total: 0, patterns: [] }),
  fetchSecondaryCollocates: vi.fn(() => []),
  fetchRegisterProfil: vi.fn(() => []),
  fetchBeziehungsProfil: vi.fn((lemma) =>
    lemma === 'Öl'
      ? { total: 500, relationen: [
          { code: 'ATTR', name: 'Adjektivattribut', n: 40, frequency: 300, anteil: 60, stellung: 'vor',
            top: [{ kollokator: 'flüssig', pos: 'Adjektiv', prep: '', muster: 'Adjektivattribut', frequency: 210, logDice: 9.1, anteil: 42 }] },
        ] }
      : { total: 0, relationen: [] }),
  fetchKollokatorVerlauf: vi.fn((lemma) =>
    lemma === 'Öl'
      ? { von: 1800, bis: 2020, dichte: { 1900: 12 }, reihen: [{ kollokator: 'Lampe', pos: 'Substantiv', mitte: 1890, werte: { 1900: [12, 7.5] } }] }
      : { von: 1800, bis: 1800, dichte: {}, reihen: [] }),
}))

vi.mock('../belegPruefung/index.js', () => ({
  fetchBelegeGeprueft: vi.fn((lemma, k) => [
    { tokens: [{ w: 'Flüssiges', ws: false, hl: true }, { w: 'Öl', ws: true, hl: true }], quelle: `Paar ${lemma}+${k}` },
  ]),
}))

const { default: archiveRouter } = await import('../routes/archive.js')
const { _resetArchiveCache } = await import('../archive/index.js')

describe('SEO-Archiv-Routen', () => {
  let server
  let baseUrl

  beforeAll(async () => {
    const app = express()
    app.use('/', archiveRouter)
    await new Promise((resolve) => { server = app.listen(0, resolve) })
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve))
  })

  beforeEach(() => _resetArchiveCache())

  it('GET /wort/oel liefert oeffentliche Inhalte ohne Leak', async () => {
    const res = await fetch(`${baseUrl}/wort/oel`)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    const html = await res.text()
    expect(html).toContain('Öl')
    expect(html).toContain('fettige Flüssigkeit')
    expect(html).toContain('href="https://signifikation.de/wort/oel"')
    for (const secret of ['GEHEIMLOESUNG', 'GEHEIM', 'INTERN-NOTIZ', 'LEAK-FRAGE', 'kollokatoren', 'bonusFrage']) {
      expect(html).not.toContain(secret)
    }
  })

  it('zeigt Tagesthema (mit Datum), KWiC-Beleg und Muster-Tabelle', async () => {
    const html = await (await fetch(`${baseUrl}/wort/oel`)).text()
    expect(html).toContain('Tag des Öls')
    expect(html).toContain('14. März 2020') // Datum des Auftretens
    expect(html).toContain('Aus dem Korpus')
    // KWiC-Beleg: Satz in Spans zerlegt (left | keyword | right).
    expect(html).toContain('arc-kwic-key')
    expect(html).toContain('floss langsam.')  // rechter KWiC-Kontext
    expect(html).toContain('Testkorpus 2018 · CC BY-SA')
    expect(html).toContain('<table class="arc-muster-tabelle">')
    expect(html).toContain('flüssig')
    expect(html).toContain('zähflüssig')
  })

  it('indexiert KEINE rein zukuenftigen Lemmata', async () => {
    const res = await fetch(`${baseUrl}/wort/zukunftswort`)
    expect(res.status).toBe(404)
    const index = await (await fetch(`${baseUrl}/archiv`)).text()
    expect(index).not.toContain('Zukunftswort')
  })

  it('schliesst wiederverwendete Lemmata (vergangen + erneut geplant) KOMPLETT aus', async () => {
    // Loesungsleak-Schutz: Die Detailseite listet die staerksten Kollokatoren –
    // bei einem kuenftig erneut geplanten Wort waere das die ablesbare Loesung.
    expect((await fetch(`${baseUrl}/wort/wiederkehr`)).status).toBe(404)
    expect(await (await fetch(`${baseUrl}/archiv`)).text()).not.toContain('Wiederkehr')
    expect(await (await fetch(`${baseUrl}/sitemap.xml`)).text()).not.toContain('wiederkehr')
    const json = await (await fetch(`${baseUrl}/api/v1/woerter`)).json()
    expect(json.woerter.map((w) => w.lemma)).not.toContain('Wiederkehr')
    expect((await fetch(`${baseUrl}/api/v1/woerter/wiederkehr`)).status).toBe(404)
  })

  it('GET /wort/Öl leitet kanonisch auf /wort/oel um (301)', async () => {
    const res = await fetch(`${baseUrl}/wort/${encodeURIComponent('Öl')}`, { redirect: 'manual' })
    expect(res.status).toBe(301)
    expect(res.headers.get('location')).toBe('/wort/oel')
  })

  it('GET /wort/unbekannt liefert 404 mit noindex', async () => {
    const res = await fetch(`${baseUrl}/wort/gibtsnicht`)
    expect(res.status).toBe(404)
    expect(await res.text()).toContain('noindex')
  })

  it('GET /archiv listet vergangene Eintraege', async () => {
    const html = await (await fetch(`${baseUrl}/archiv`)).text()
    expect(html).toContain('/wort/oel')
    expect(html).toContain('/wort/haus')
  })

  it('GET /sitemap.xml enthaelt Archiv-URLs, aber keine zukuenftigen', async () => {
    const res = await fetch(`${baseUrl}/sitemap.xml`)
    expect(res.headers.get('content-type')).toContain('xml')
    const xml = await res.text()
    expect(xml).toContain('<loc>https://signifikation.de/wort/oel</loc>')
    expect(xml).toContain('<loc>https://signifikation.de/archiv</loc>')
    expect(xml).not.toContain('zukunftswort')
  })

  // ── JSON-API für den In-App-Archiv-Tab ──────────────────────────
  it('GET /api/v1/woerter liefert vergangene Woerter als JSON (ohne zukuenftige)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/woerter`)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    const json = await res.json()
    const lemmata = json.woerter.map((w) => w.lemma)
    expect(lemmata).toContain('Öl')
    expect(lemmata).toContain('Haus')
    expect(lemmata).not.toContain('Zukunftswort')
    // Liste enthaelt nur leichte Felder (keine internen/Loesungs-Felder).
    expect(JSON.stringify(json)).not.toContain('GEHEIMLOESUNG')
  })

  it('GET /api/v1/woerter?q= filtert nach Lemma', async () => {
    const json = await (await fetch(`${baseUrl}/api/v1/woerter?q=${encodeURIComponent('öl')}`)).json()
    expect(json.woerter.map((w) => w.lemma)).toEqual(['Öl'])
  })

  it('GET /api/v1/woerter/:slug liefert Detail mit Muster + KWiC-Belegen', async () => {
    const res = await fetch(`${baseUrl}/api/v1/woerter/oel`)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.lemma).toBe('Öl')
    expect(json.detail.patterns.map((p) => p.kollokator)).toContain('flüssig')
    expect(json.detail.belege[0].kwic.keyword).toBe('Öl')
    // Keine internen Felder im Detail-JSON.
    expect(JSON.stringify(json)).not.toContain('GEHEIMLOESUNG')
  })

  it('GET /api/v1/woerter/:slug liefert Profil, Verlauf und Nachbarn, die alten Felder bleiben', async () => {
    const json = await (await fetch(`${baseUrl}/api/v1/woerter/oel`)).json()
    expect(json.detail.profil.relationen[0].top[0].kollokator).toBe('flüssig')
    expect(json.detail.verlauf.reihen[0].kollokator).toBe('Lampe')
    // Aeltere App-Versionen (gebuendelte Web-Assets) lesen weiter patterns/netz.
    expect(Array.isArray(json.detail.patterns)).toBe(true)
    expect(Array.isArray(json.detail.netz)).toBe(true)
    expect(json.nachbarn).toEqual({ vor: { slug: 'haus', lemma: 'Haus' }, nach: { slug: 'haus', lemma: 'Haus' } })
  })

  it('die SSR-Seite rechnet Profil und Verlauf nicht mit', async () => {
    const { fetchBeziehungsProfil } = await import('../wortprofil.js')
    const calls = fetchBeziehungsProfil.mock.calls.length
    await fetch(`${baseUrl}/wort/haus`)
    expect(fetchBeziehungsProfil.mock.calls.length).toBe(calls)
  })

  it('GET /api/v1/woerter/:slug/belege liefert Belege nur fuer Kollokatoren des Eintrags', async () => {
    const { fetchBelegeGeprueft } = await import('../belegPruefung/index.js')
    const ok = await fetch(`${baseUrl}/api/v1/woerter/oel/belege?k=${encodeURIComponent('Flüssig')}`)
    expect(ok.status).toBe(200)
    const json = await ok.json()
    expect(json.belege[0].quelle).toBe('Paar Öl+flüssig')
    // Auch Kollokatoren aus dem Verlauf sind erlaubt.
    expect((await fetch(`${baseUrl}/api/v1/woerter/oel/belege?k=lampe`)).status).toBe(200)

    const calls = fetchBelegeGeprueft.mock.calls.length
    // Kein Kollokator des Eintrags → keine freie Korpussuche.
    expect((await fetch(`${baseUrl}/api/v1/woerter/oel/belege?k=geheim`)).status).toBe(404)
    // Wort nicht im Archiv (nur zukuenftig geplant) → 404, keine Abfrage.
    expect((await fetch(`${baseUrl}/api/v1/woerter/zukunftswort/belege?k=flüssig`)).status).toBe(404)
    // Ungueltige Zeichen → 400 aus der Validierung.
    expect((await fetch(`${baseUrl}/api/v1/woerter/oel/belege?k=${encodeURIComponent('a b;')}`)).status).toBe(400)
    expect((await fetch(`${baseUrl}/api/v1/woerter/oel/belege`)).status).toBe(400)
    // Wiederholter Abruf kommt aus dem Cache.
    await fetch(`${baseUrl}/api/v1/woerter/oel/belege?k=flüssig`)
    expect(fetchBelegeGeprueft.mock.calls.length).toBe(calls)
  })

  it('GET /api/v1/woerter/:slug liefert 404-JSON fuer Unbekanntes', async () => {
    const res = await fetch(`${baseUrl}/api/v1/woerter/gibtsnicht`)
    expect(res.status).toBe(404)
    expect((await res.json()).code).toBe('NOT_FOUND')
  })

  it('memoisiert das Wort-Detail: wiederholter Abruf trifft die DB-Schicht nicht erneut', async () => {
    const { fetchSyntagmaticPatterns } = await import('../wortprofil.js')
    await fetch(`${baseUrl}/wort/oel`) // Cache warm (buildWortDetailCached)
    const calls = fetchSyntagmaticPatterns.mock.calls.length
    await fetch(`${baseUrl}/wort/oel`)
    await fetch(`${baseUrl}/wort/oel?x=1`) // Query-String umgeht den HTTP-Cache, nicht die Memoisierung
    expect(fetchSyntagmaticPatterns.mock.calls.length).toBe(calls)
  })
})
