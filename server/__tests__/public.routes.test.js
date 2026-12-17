import express from 'express'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import publicRouter from '../routes/public.js'
import { belegeVerfuegbar } from '../belege.js'
import { invalidateCache, stmts } from '../store.js'
import db from '../db.js'
import { berlinTag, plusTage } from '../date-utils.js'

// ── Wiktionary-Fetch mocken (kein Netz in Tests) ─────────────────
vi.mock('../wiktionary.js', () => ({
  fetchWiktionary: vi.fn().mockResolvedValue({ ipa: 'ˈtɛst', definitionen: ['Prüfung'] }),
}))

// ── belege.js mocken (belege.db existiert in Testumgebung nicht) ──
vi.mock('../belege.js', () => ({
  fetchBelege: vi.fn().mockReturnValue([
    { tokens: [{ w: 'Test', ws: false, hl: true }, { w: 'machen', ws: false, hl: true }], quelle: 'kern' },
  ]),
  belegeVerfuegbar: vi.fn().mockReturnValue(false),
}))

// ── Fundstücke: Merker steuern statt Belege-DB ───────────────────
vi.mock('../fundstueck.js', () => ({
  fundstueckFuer: vi.fn().mockReturnValue(null),
  fundstueckBeleg: vi.fn().mockReturnValue(null),
}))

// ── Helpers ───────────────────────────────────────────────────────

// Vergangener Tag: Zukünftige Tage liefern die Tagesrouten nicht aus (Security-Audit 2026-10-30)
const TEST_DATUM = '2000-01-15'
const MORGEN = plusTage(berlinTag(), 1)

// Zehn Kollokatoren: /heute liefert nur Wörter mit mindestens MIN_KOLLOKATOREN aus.
const ZEHN_KOLLOKATOREN = Array.from({ length: 10 }, (_, i) => ({ wort: `k${i + 1}`, log_dice: 10 - i * 0.5, frequenz: 100, rang: i + 1 }))

const TEST_LEMMA = {
  id: 'test-lemma',
  lemma: 'Test',
  pos: 'Substantiv',
  wortart: 'Substantiv',
  runden: JSON.stringify({ kollokatoren: ZEHN_KOLLOKATOREN }),
  rundenInfo: JSON.stringify({}),
  notiz: '',
  link: '',
  definition: '',
  bonusFrage: JSON.stringify({ frage: 'Was ist das?', antworten: ['a', 'b'], korrekt: 0 }),
  ipa: '',
  definitionen: JSON.stringify([]),
  lueckenfueller: 0,
}

function seedLemma(row = TEST_LEMMA) {
  stmts.upsertLemma.run(row)
  // Lemmata-Index-Cache invalidieren, damit getLemmataIndex() neu lädt
  invalidateCache('lemmata.json')
}

function seedKalender(datum = TEST_DATUM, ids = ['test-lemma']) {
  stmts.upsertKalender.run({
    datum,
    ids: JSON.stringify(ids),
    thema: 'Thema Test',
    thema_kurz: 'Test',
    thema_quelle: '',
    lueckenfueller_id: '',
  })
}

function seedWortzwilling(datum = TEST_DATUM) {
  stmts.upsertWortzwilling.run({
    datum,
    wortA: 'Tag',
    wortB: 'Nacht',
    pos: 'Substantiv',
    kollokatoren: JSON.stringify([{ wort: 'hell', zuordnung: 'A', score: 1 }]),
    notiz: '',
    link: '',
  })
}

function seedZeitenwende(datum = TEST_DATUM) {
  stmts.upsertZeitenwende.run({
    datum,
    data: JSON.stringify({
      lemma: 'Test',
      words: [{ word: 'alt', freq: 5 }, { word: 'neu', freq: 3 }],
      notiz: '',
      link: '',
    }),
  })
}

function seedStats(datum = TEST_DATUM, game = 'kollokationen') {
  stmts.upsertStats.run({
    datum,
    spiel: game,
    user_id: '',
    plays: 10,
    scoreSum: 70,
    maxSum: 100,
    dist: JSON.stringify([]),
  })
}

// ── Test-Server-Setup ─────────────────────────────────────────────

describe('public routes integration', () => {
  let server
  let baseUrl

  beforeAll(async () => {
    const app = express()
    app.set('trust proxy', 1)
    app.use(express.json())
    app.use('/', publicRouter)

    await new Promise((resolve) => {
      server = app.listen(0, resolve)
    })
    const addr = server.address()
    baseUrl = `http://127.0.0.1:${addr.port}`
  })

  afterAll(async () => {
    if (!server) return
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()))
    })
  })

  beforeEach(() => {
    db.prepare('DELETE FROM kalender WHERE datum = ?').run(TEST_DATUM)
    db.prepare('DELETE FROM wortzwilling WHERE datum = ?').run(TEST_DATUM)
    db.prepare('DELETE FROM zeitenwende WHERE datum = ?').run(TEST_DATUM)
    db.prepare('DELETE FROM stats WHERE datum = ?').run(TEST_DATUM)
    for (const tabelle of ['kalender', 'wortzwilling', 'zeitenwende']) {
      db.prepare(`DELETE FROM ${tabelle} WHERE datum = ?`).run(MORGEN)
    }
  })

  // ── Zukünftige Tage ────────────────────────────────────────────

  describe('geplante Tage nach heute', () => {
    it('heute, wortzwilling, zeitenwende und spezialwoche antworten mit 403', async () => {
      seedLemma()
      seedKalender(MORGEN)
      seedWortzwilling(MORGEN)
      seedZeitenwende(MORGEN)
      for (const route of ['heute', 'wortzwilling', 'zeitenwende', 'spezialwoche']) {
        const res = await fetch(`${baseUrl}/api/v1/${route}?datum=${MORGEN}`)
        expect(res.status, route).toBe(403)
      }
    })

    it('bonus liefert nichts für ein Lemma, das nur für einen künftigen Tag geplant ist', async () => {
      seedLemma({ ...TEST_LEMMA, id: 'test-lemma-zukunft' })
      seedKalender(MORGEN, ['test-lemma-zukunft'])
      const res = await fetch(`${baseUrl}/api/v1/bonus?id=test-lemma-zukunft`)
      expect(res.status).toBe(200)
      expect(await res.json()).toBeNull()
    })
  })

  // ── /health ────────────────────────────────────────────────────

  describe('GET /health', () => {
    it('antwortet mit 200 und db:ok (degraded ist in Testumgebung erlaubt)', async () => {
      const res = await fetch(`${baseUrl}/health`)
      expect(res.status).toBe(200)
      const body = await res.json()
      // 'degraded' ist ok – bedeutet nur, dass optionale Deps (belege.db) fehlen
      expect(['ok', 'degraded']).toContain(body.status)
      expect(body.checks.db).toBe('ok')
    })

    it('DB-Fehler: 503 ohne Fehlertext (Security-Audit run-1)', async () => {
      const original = db.prepare.bind(db)
      const spy = vi.spyOn(db, 'prepare').mockImplementation((sql) => {
        if (sql === 'SELECT 1') throw new Error('SQLITE_CANTOPEN: /geheim/pfad/signifikation.db')
        return original(sql)
      })
      try {
        const res = await fetch(`${baseUrl}/health`)
        expect(res.status).toBe(503)
        const text = await res.text()
        expect(JSON.parse(text).checks.db).toBe('error')
        expect(text).not.toContain('geheim')
      } finally {
        spy.mockRestore()
      }
    })
  })

  // ── /api/v1/heute ──────────────────────────────────────────────

  describe('GET /api/v1/heute', () => {
    it('gibt 404 wenn kein Eintrag', async () => {
      const res = await fetch(`${baseUrl}/api/v1/heute?datum=${TEST_DATUM}`)
      expect(res.status).toBe(404)
      const body = await res.json()
      expect(body.error).toMatch(TEST_DATUM)
    })

    it('gibt Tageseintrag zurück wenn Lemma und Kalender vorhanden', async () => {
      seedLemma()
      seedKalender()
      const res = await fetch(`${baseUrl}/api/v1/heute?datum=${TEST_DATUM}`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.datum).toBe(TEST_DATUM)
      expect(Array.isArray(body.lemmata)).toBe(true)
      expect(body.lemmata).toHaveLength(1)
      expect(body.lemmata[0].lemma).toBe('Test')
      expect(body.thema).toBe('Thema Test')
    })

    it('lässt Wörter mit zu wenigen Kollokatoren weg', async () => {
      seedLemma()
      seedLemma({ ...TEST_LEMMA, id: 'test-lemma-leer', lemma: 'Leer', runden: JSON.stringify({ kollokatoren: [] }) })
      seedLemma({ ...TEST_LEMMA, id: 'test-lemma-knapp', lemma: 'Knapp', runden: JSON.stringify({ kollokatoren: ZEHN_KOLLOKATOREN.slice(0, 9) }) })
      seedKalender(TEST_DATUM, ['test-lemma-leer', 'test-lemma', 'test-lemma-knapp'])
      const res = await fetch(`${baseUrl}/api/v1/heute?datum=${TEST_DATUM}`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.lemmata.map((l) => l.lemma)).toEqual(['Test'])
    })

    it('markiert das Wort mit dem Fundstück des Tages', async () => {
      const { fundstueckFuer } = await import('../fundstueck.js')
      vi.mocked(fundstueckFuer).mockReturnValueOnce({ basis: 'Test', kollokator: 'k3' })
      seedLemma()
      seedKalender(TEST_DATUM, ['test-lemma'])
      const body = await (await fetch(`${baseUrl}/api/v1/heute?datum=${TEST_DATUM}`)).json()
      expect(body.lemmata[0].fundstueck).toBe('k3')
    })

    it('gibt 400 zurück bei ungültigem Datumsformat', async () => {
      const res = await fetch(`${baseUrl}/api/v1/heute?datum=01-15`)
      expect(res.status).toBe(400)
    })
  })

  // ── /api/v1/wortzwilling ───────────────────────────────────────

  describe('GET /api/v1/wortzwilling', () => {
    it('gibt 404 wenn kein Eintrag', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wortzwilling?datum=${TEST_DATUM}`)
      expect(res.status).toBe(404)
    })

    it('gibt Wort-Zwilling ohne score-Felder zurück', async () => {
      seedWortzwilling()
      const res = await fetch(`${baseUrl}/api/v1/wortzwilling?datum=${TEST_DATUM}`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.wortA).toBe('Tag')
      expect(body.wortB).toBe('Nacht')
      expect(Array.isArray(body.kollokatoren)).toBe(true)
      // score darf nicht enthalten sein
      for (const k of body.kollokatoren) {
        expect(k).not.toHaveProperty('score')
        expect(k).toHaveProperty('wort')
        expect(k).toHaveProperty('zuordnung')
      }
    })
  })

  // ── /api/v1/zeitenwende ────────────────────────────────────────

  describe('GET /api/v1/zeitenwende', () => {
    it('gibt 404 wenn kein Eintrag', async () => {
      const res = await fetch(`${baseUrl}/api/v1/zeitenwende?datum=${TEST_DATUM}`)
      expect(res.status).toBe(404)
    })

    it('gibt Zeitenwende mit ipa und definitionen zurück', async () => {
      seedZeitenwende()
      const res = await fetch(`${baseUrl}/api/v1/zeitenwende?datum=${TEST_DATUM}`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.lemma).toBe('Test')
      expect(Array.isArray(body.words)).toBe(true)
      expect(typeof body.ipa).toBe('string')
      expect(Array.isArray(body.definitionen)).toBe(true)
    })
  })

  // ── POST /api/v1/stats ─────────────────────────────────────────

  describe('POST /api/v1/stats', () => {
    // Der Server nimmt nur Ergebnisse von gestern bis morgen (Berliner Zeit) an. Die Testzeilen von heute
    // werden nach dem Block entfernt und die vorher vorhandenen (Entwicklungs-Datenbank) wiederhergestellt.
    const HEUTE = berlinTag()
    const TAGE = [HEUTE]
    const tageIn = TAGE.map(() => '?').join(',')
    const STAT_KEYS = ['kollokationen', 'woche_zeitenwende', 'lueckenfueller']
    const gesichert = []
    const postStat = (body) => fetch(`${baseUrl}/api/v1/stats`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const loescheTestzeilen = () => {
      db.prepare(`DELETE FROM stats WHERE datum IN (${tageIn}) AND user_id = '' AND spiel IN (${STAT_KEYS.map(() => '?').join(',')})`).run(...TAGE, ...STAT_KEYS)
    }

    beforeAll(() => {
      gesichert.push(...db.prepare(`SELECT * FROM stats WHERE datum IN (${tageIn}) AND user_id = '' AND spiel IN (${STAT_KEYS.map(() => '?').join(',')})`).all(...TAGE, ...STAT_KEYS))
      loescheTestzeilen()
    })

    afterAll(() => {
      loescheTestzeilen()
      for (const z of gesichert) stmts.upsertStats.run({ datum: z.datum, spiel: z.spiel, user_id: z.user_id, plays: z.plays, scoreSum: z.scoreSum, maxSum: z.maxSum, dist: z.dist })
    })

    it('speichert Spielstatistik und gibt ok zurück', async () => {
      const res = await postStat({ game: 'kollokationen', datum: HEUTE, score: 8, max: 10 })
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.ok).toBe(true)

      const row = stmts.getStatsByKey.get(HEUTE, 'kollokationen', '')
      expect(row).toBeTruthy()
      expect(row.plays).toBeGreaterThanOrEqual(1)
    })

    it('gibt 400 bei fehlendem Pflichtfeld', async () => {
      const res = await postStat({ game: 'kollokationen', datum: HEUTE })
      expect(res.status).toBe(400)
    })

    it('gibt 400, wenn score größer als max ist', async () => {
      const res = await postStat({ game: 'kollokationen', datum: HEUTE, score: 100, max: 1 })
      expect(res.status).toBe(400)
    })

    it('nimmt Spiele zum Wort der Woche unter eigenem Schlüssel und mit dem Spieltag an', async () => {
      const res = await postStat({ game: 'woche_zeitenwende', datum: HEUTE, score: 7, max: 10 })
      expect(res.status).toBe(200)
      expect(stmts.getStatsByKey.get(HEUTE, 'woche_zeitenwende', '')?.plays).toBeGreaterThanOrEqual(1)
    })

    it('gibt 400 bei ungültigem Spielmodus', async () => {
      const res = await postStat({ game: 'unbekannt', datum: HEUTE, score: 5, max: 10 })
      expect(res.status).toBe(400)
    })

    // Nur eine Anfrage: statsLimiter erlaubt 10 pro Minute für den ganzen Block. Alle Grenzfälle (Montag der Woche, gestern,
    // morgen, übermorgen, 31. Februar) prüft validate.test.js am Schema.
    it('weist ein Datum nach morgen mit deutscher Meldung ab, ohne zu speichern', async () => {
      const datum = plusTage(HEUTE, 2)
      const res = await postStat({ game: 'lueckenfueller', datum, score: 4, max: 10 })
      expect(res.status).toBe(400)
      expect((await res.json()).error).toBe('datum muss zwischen dem Montag dieser Woche bzw. gestern und morgen liegen')
      expect(stmts.getStatsByKey.get(datum, 'lueckenfueller', '')).toBeUndefined()
    })
  })

  // ── GET /api/v1/percentile ─────────────────────────────────────

  describe('GET /api/v1/percentile', () => {
    it('gibt available:false zurück wenn keine Daten', async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/percentile?datum=${TEST_DATUM}&game=kollokationen&score=7&max=10`,
      )
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.available).toBe(false)
    })

    it('gibt Percentile zurück wenn Daten vorhanden', async () => {
      seedStats()
      const res = await fetch(
        `${baseUrl}/api/v1/percentile?datum=${TEST_DATUM}&game=kollokationen&score=7&max=10`,
      )
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.available).toBe(true)
      expect(typeof body.percentile).toBe('number')
      expect(typeof body.plays).toBe('number')
    })

    it('gibt 400 bei ungültigem Datum', async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/percentile?datum=15-01&game=kollokationen&score=7&max=10`,
      )
      expect(res.status).toBe(400)
    })
  })

  // ── GET /api/v1/bonus ──────────────────────────────────────────

  describe('GET /api/v1/bonus', () => {
    it('gibt null zurück wenn Lemma nicht existiert', async () => {
      const res = await fetch(`${baseUrl}/api/v1/bonus?id=nicht-vorhanden`)
      expect(res.status).toBe(200)
      expect(await res.json()).toBeNull()
    })

    it('gibt Bonusfrage zurück wenn Lemma an einem vergangenen Tag lief', async () => {
      seedLemma()
      seedKalender()
      const res = await fetch(`${baseUrl}/api/v1/bonus?id=test-lemma`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body).not.toBeNull()
      expect(body.frage).toBe('Was ist das?')
    })
  })

  // ── GET /api/v1/belege ─────────────────────────────────────────

  describe('GET /api/v1/belege', () => {
    it('gibt 400 zurück wenn Pflichtparameter fehlen', async () => {
      const res = await fetch(`${baseUrl}/api/v1/belege`)
      expect(res.status).toBe(400)
    })

    it('gibt 400 zurück wenn nur lemma angegeben', async () => {
      const res = await fetch(`${baseUrl}/api/v1/belege?lemma=Wasser`)
      expect(res.status).toBe(400)
    })

    it('gibt 400 zurück bei ungültigen Zeichen im lemma', async () => {
      const res = await fetch(`${baseUrl}/api/v1/belege?lemma=%3Cscript%3E&collocate=machen`)
      expect(res.status).toBe(400)
    })

    it('gibt leeres Array zurück wenn belege.db nicht verfügbar', async () => {
      // belegeVerfuegbar ist per Mock auf false gesetzt
      const res = await fetch(`${baseUrl}/api/v1/belege?lemma=Wasser&collocate=trinken`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body).toHaveLength(0)
    })

    it('gibt Belege zurück wenn belege.db verfügbar', async () => {
      vi.mocked(belegeVerfuegbar).mockReturnValueOnce(true)
      const res = await fetch(`${baseUrl}/api/v1/belege?lemma=Wasser&collocate=trinken`)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body.length).toBeGreaterThan(0)
      expect(body[0]).toHaveProperty('tokens')
      expect(body[0]).toHaveProperty('quelle')
      expect(Array.isArray(body[0].tokens)).toBe(true)
    })

    it('stellt das Fundstück zuoberst, ohne Dublette', async () => {
      vi.mocked(belegeVerfuegbar).mockReturnValueOnce(true)
      const { fundstueckBeleg } = await import('../fundstueck.js')
      vi.mocked(fundstueckBeleg).mockReturnValueOnce({
        tokens: [{ w: 'Test', ws: false, hl: true }, { w: 'machen', ws: false, hl: true }],
        quelle: 'Büchner: Danton\'s Tod. 1835 · DTA',
        fundstueck: { autor: 'Büchner', werk: "Danton's Tod", jahr: 1835 },
      })
      const body = await (await fetch(`${baseUrl}/api/v1/belege?lemma=Test&collocate=machen`)).json()
      expect(body).toHaveLength(1)
      expect(body[0].fundstueck.autor).toBe('Büchner')
    })

    it('antwortet 502 bei Fehler in fetchBelege (Defekt nicht als leeres 200 maskieren)', async () => {
      // Review 2026-06-11 (B-M5): Clients/Monitoring muessen einen Defekt
      // der Beleg-DB von "keine Belege vorhanden" unterscheiden koennen.
      vi.mocked(belegeVerfuegbar).mockReturnValueOnce(true)
      const { fetchBelege } = await import('../belege.js')
      vi.mocked(fetchBelege).mockImplementationOnce(() => { throw new Error('DB-Fehler') })
      // Andere Parameter, damit kein Cache-Hit der vorherigen Anfrage greift
      const res = await fetch(`${baseUrl}/api/v1/belege?lemma=Feuer&collocate=loeschen`)
      expect(res.status).toBe(502)
      const body = await res.json()
      expect(body.code).toBe('BELEGE_UNAVAILABLE')
    })
  })
})
