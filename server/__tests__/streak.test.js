// Streak-Saver (2026-06-20): die Server-Streak-Ableitung muss deckungsgleich
// mit dem Client (src/utils/homeUtils.js computeStreak) sein und die
// Zielgruppe (gestern gespielt, heute nicht, >= MIN_STREAK, mit Push-Gerät)
// korrekt bestimmen. Reine Funktionen + DB-Integration, keine Mocks.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import db from '../db.js'
import { stmts } from '../store.js'
import {
  computeStreakFromDates,
  computeServerStreak,
  eligibleStreakSavers,
  shiftDate,
} from '../notifications/streak.js'
import { buildStreakPayload } from '../notifications/templates.js'

const NOW = new Date('2026-06-20T12:00:00Z') // 14:00 Berlin → heute = 2026-06-20
const TODAY = '2026-06-20'
const SPIEL = `streak-test-${Date.now()}`
const PREFIX = `streak-test-u-${Date.now()}`

const emptyDist = JSON.stringify(Array(11).fill(0))

function uid(suffix) {
  return `${PREFIX}-${suffix}`
}

function addUser(id) {
  db.prepare(`
    INSERT OR IGNORE INTO user (id, name, email, emailVerified, createdAt, updatedAt)
    VALUES (?, ?, ?, 0, ?, ?)
  `).run(id, 'Test', `${id}@example.test`, '2026-01-01', '2026-01-01')
}

function addSub(id) {
  db.prepare(`
    INSERT INTO push_subscriptions (id, user_id, platform, endpoint, p256dh, auth, apns_token, created_at, updated_at)
    VALUES (?, ?, 'web', ?, 'p', 'a', NULL, ?, ?)
  `).run(`sub-${id}`, id, `https://fcm.googleapis.com/${id}`, Date.now(), Date.now())
}

function play(userId, datum) {
  stmts.upsertStats.run({ datum, spiel: SPIEL, user_id: userId, plays: 1, scoreSum: 8, maxSum: 10, dist: emptyDist })
}

function cleanup() {
  db.prepare('DELETE FROM stats WHERE spiel = ?').run(SPIEL)
  db.prepare("DELETE FROM push_subscriptions WHERE user_id LIKE ?").run(`${PREFIX}-%`)
  db.prepare("DELETE FROM user WHERE id LIKE ?").run(`${PREFIX}-%`)
}

describe('computeStreakFromDates (reine Funktion)', () => {
  it('zählt aufeinanderfolgende Tage bis heute', () => {
    expect(computeStreakFromDates(['2026-06-20', '2026-06-19', '2026-06-18'], TODAY)).toBe(3)
  })

  it('verankert an gestern, wenn heute noch nicht gespielt', () => {
    expect(computeStreakFromDates(['2026-06-19', '2026-06-18'], TODAY)).toBe(2)
  })

  it('ist 0, wenn die letzten zwei Tage verpasst wurden', () => {
    expect(computeStreakFromDates(['2026-06-17', '2026-06-16'], TODAY)).toBe(0)
  })

  it('überbrückt einen einzelnen verpassten Tag (Schutztag, shared/serie.js)', () => {
    expect(computeStreakFromDates(['2026-06-20', '2026-06-18', '2026-06-17'], TODAY)).toBe(3)
    // gestern verpasst, heute noch offen: die Serie hält
    expect(computeStreakFromDates(['2026-06-18', '2026-06-17'], TODAY)).toBe(2)
  })

  it('bricht bei zwei verpassten Tagen ab', () => {
    expect(computeStreakFromDates(['2026-06-20', '2026-06-17', '2026-06-16'], TODAY)).toBe(1)
  })

  it('ist 0 bei leerer Menge', () => {
    expect(computeStreakFromDates([], TODAY)).toBe(0)
  })

  it('ignoriert Duplikate (Set-Semantik)', () => {
    expect(computeStreakFromDates(['2026-06-20', '2026-06-20', '2026-06-19'], TODAY)).toBe(2)
  })
})

describe('shiftDate', () => {
  it('rechnet über Monatsgrenzen (UTC, DST-fest)', () => {
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDate('2026-06-19', 1)).toBe('2026-06-20')
  })
})

describe('computeServerStreak / eligibleStreakSavers (DB)', () => {
  const userA = uid('a') // streak 3, kein Spiel heute, mit Push → eligible
  const userB = uid('b') // streak 2, mit Push → unter Schwelle
  const userC = uid('c') // streak 4 inkl. heute gespielt → ausgeschlossen
  const userD = uid('d') // streak 3, aber KEIN Push-Gerät → ausgeschlossen

  beforeAll(() => {
    cleanup()
    for (const u of [userA, userB, userC, userD]) addUser(u)
    for (const u of [userA, userB, userC]) addSub(u) // D bewusst ohne Sub

    play(userA, '2026-06-17'); play(userA, '2026-06-18'); play(userA, '2026-06-19')
    play(userB, '2026-06-18'); play(userB, '2026-06-19')
    play(userC, '2026-06-17'); play(userC, '2026-06-18'); play(userC, '2026-06-19'); play(userC, TODAY)
    play(userD, '2026-06-17'); play(userD, '2026-06-18'); play(userD, '2026-06-19')
  })

  afterAll(cleanup)

  it('computeServerStreak verankert an gestern, wenn heute fehlt', () => {
    expect(computeServerStreak(userA, NOW)).toBe(3)
    expect(computeServerStreak(userB, NOW)).toBe(2)
  })

  it('computeServerStreak zählt heute mit, wenn heute gespielt', () => {
    expect(computeServerStreak(userC, NOW)).toBe(4)
  })

  it('eligibleStreakSavers liefert nur Abonnenten mit aktiver Serie >= Schwelle, die heute nicht gespielt haben', () => {
    const savers = eligibleStreakSavers(NOW)
    const byId = new Map(savers.map((s) => [s.userId, s.streak]))

    expect(byId.get(userA)).toBe(3)   // eligible
    expect(byId.has(userB)).toBe(false) // streak 2 < 3
    expect(byId.has(userC)).toBe(false) // heute schon gespielt
    expect(byId.has(userD)).toBe(false) // kein Push-Gerät
  })

  it('respektiert eine abweichende minStreak-Schwelle', () => {
    const savers = eligibleStreakSavers(NOW, { minStreak: 2 })
    const byId = new Map(savers.map((s) => [s.userId, s.streak]))
    expect(byId.get(userA)).toBe(3)
    expect(byId.get(userB)).toBe(2) // jetzt eligible
    expect(byId.has(userC)).toBe(false)
    expect(byId.has(userD)).toBe(false)
  })
})

describe('Serie ignoriert Spiele zum Wort der Woche (Schlüssel woche_*)', () => {
  const userW = uid('w') // nur Wort der Woche gespielt, an drei Tagen bis gestern
  const userM = uid('m') // Tagesspiele an drei Tagen, an einem davon zusätzlich das Wort der Woche
  const userG = uid('g') // gestern + heute nur Wort der Woche, davor Tagesspiele

  const woche = (userId, spiel, datum) =>
    stmts.upsertStats.run({ datum, spiel, user_id: userId, plays: 1, scoreSum: 8, maxSum: 10, dist: emptyDist })

  beforeAll(() => {
    for (const u of [userW, userM, userG]) { addUser(u); addSub(u) }
    woche(userW, 'woche_wortzwilling', '2026-06-17')
    woche(userW, 'woche_zeitenwende', '2026-06-18')
    woche(userW, 'woche_lueckenfueller', '2026-06-19')

    play(userM, '2026-06-17'); play(userM, '2026-06-18'); play(userM, '2026-06-19')
    woche(userM, 'woche_wortzwilling', '2026-06-19')

    play(userG, '2026-06-16'); play(userG, '2026-06-17'); play(userG, '2026-06-18')
    woche(userG, 'woche_zeitenwende', '2026-06-19')
    woche(userG, 'woche_zeitenwende', TODAY)
  })

  afterAll(() => {
    for (const u of [userW, userM, userG]) {
      db.prepare('DELETE FROM stats WHERE user_id = ?').run(u)
      db.prepare('DELETE FROM push_subscriptions WHERE user_id = ?').run(u)
      db.prepare('DELETE FROM user WHERE id = ?').run(u)
    }
  })

  it('computeServerStreak: Tage mit nur dem Wort der Woche zählen nicht', () => {
    expect(computeServerStreak(userW, NOW)).toBe(0)
    // Wort der Woche UND Tagesspiel am selben Tag: der Tag zählt (durch das Tagesspiel), nicht doppelt
    expect(computeServerStreak(userM, NOW)).toBe(3)
    // Wort der Woche gestern und heute zählt nicht; gestern ist dann ein Schutztag,
    // die drei Tage davor bleiben die Serie (heute noch offen)
    expect(computeServerStreak(userG, NOW)).toBe(3)
  })

  it('eligibleStreakSavers: wer nur das Wort der Woche spielt, hat keine Serie zu retten', () => {
    const byId = new Map(eligibleStreakSavers(NOW).map((s) => [s.userId, s.streak]))
    expect(byId.has(userW)).toBe(false)
    expect(byId.get(userM)).toBe(3)
    // Serie hängt über den Schutztag am heutigen Spiel → Erinnerung
    expect(byId.get(userG)).toBe(3)
  })
})

describe('Eigenes Wort zählt für die Serie (custom_lemma_usage)', () => {
  const userE = uid('e') // Tagesspiele vorgestern und davor, gestern nur ein eigenes Wort
  const userV = uid('v') // vorgestern gespielt, gestern nichts → Schutztag, Erinnerung heute

  beforeAll(() => {
    for (const u of [userE, userV]) { addUser(u); addSub(u) }
    play(userE, '2026-06-17'); play(userE, '2026-06-18')
    db.prepare('INSERT INTO custom_lemma_usage (user_id, date, count) VALUES (?, ?, 1)').run(userE, '2026-06-19')
    play(userV, '2026-06-16'); play(userV, '2026-06-17'); play(userV, '2026-06-18')
  })

  afterAll(() => {
    for (const u of [userE, userV]) {
      db.prepare('DELETE FROM stats WHERE user_id = ?').run(u)
      db.prepare('DELETE FROM custom_lemma_usage WHERE user_id = ?').run(u)
      db.prepare('DELETE FROM push_subscriptions WHERE user_id = ?').run(u)
      db.prepare('DELETE FROM user WHERE id = ?').run(u)
    }
  })

  it('ein Tag mit eigenem Wort hält die Serie', () => {
    expect(computeServerStreak(userE, NOW)).toBe(3)
    expect(new Map(eligibleStreakSavers(NOW).map((x) => [x.userId, x.streak])).get(userE)).toBe(3)
  })

  it('Erinnerung auch, wenn gestern ein Schutztag war', () => {
    expect(computeServerStreak(userV, NOW)).toBe(3)
    expect(new Map(eligibleStreakSavers(NOW).map((x) => [x.userId, x.streak])).get(userV)).toBe(3)
  })
})

describe('buildStreakPayload', () => {
  it('rendert die Serienlänge in den Push-Text und nutzt das Streak-Emoji', () => {
    const payload = buildStreakPayload(NOW, 7)
    expect(payload.title).toContain('7')
    expect(payload.title).toContain('🔥')
    expect(payload.url).toBe('/')
    expect(typeof payload.body).toBe('string')
    expect(payload.body.length).toBeGreaterThan(0)
  })
})
