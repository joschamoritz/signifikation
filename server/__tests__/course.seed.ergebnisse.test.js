// Der Kurs wird bei jedem Serverstart neu eingespielt. Die Ergebnisse der
// Lernenden hängen per ON DELETE CASCADE an course_tasks – ein „löschen und neu
// anlegen“ hätte sie bei jedem Deploy mitgenommen.
import { randomUUID } from 'crypto'
import express from 'express'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import db from '../db.js'
import { seedCourseContent } from '../course/seed.js'
import courseRouter from '../routes/course.js'
import { getCourseSummary, getResultsForUser, listTasks, recordTaskResult } from '../course/store.js'

const USER = `tseed-${randomUUID().slice(0, 8)}`

beforeAll(() => {
  const now = new Date().toISOString()
  db.prepare(`INSERT INTO user (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?, 'Test', ?, 0, ?, ?)`)
    .run(USER, `${USER}@test.local`, now, now)
  seedCourseContent()
})
afterAll(() => { db.prepare('DELETE FROM "user" WHERE id = ?').run(USER) })

describe('Kurs einspielen', () => {
  it('lässt die Ergebnisse der Lernenden stehen', () => {
    const [aufgabe] = listTasks('s1', { level: 'SekI' })
    recordTaskResult({ userId: USER, stationId: 's1', taskId: aufgabe.id, level: 'SekI', correct: true })
    seedCourseContent()
    expect(getResultsForUser(USER, 's1')).toHaveLength(1)
  })

  it('entfernt Aufgaben, die es im Kurs nicht mehr gibt', () => {
    db.prepare(`
      INSERT INTO course_tasks (id, station_id, format, level, source, content_json, rubric_json, position, created_at)
      VALUES ('tseed-alt', 's1', 'F1', 'SekI', 'static', '{}', '{}', 99, 0)
    `).run()
    seedCourseContent()
    expect(listTasks('s1').some((t) => t.id === 'tseed-alt')).toBe(false)
  })
})

describe('Station in der neuen Bauart', () => {
  const ID = 'haeufig-und-fest'

  it('zählt Schreibaufgaben als geschafft, zweimal Falsches nicht', () => {
    const [a, b, c] = listTasks(ID, { level: 'SekI' })
    recordTaskResult({ userId: USER, stationId: ID, taskId: a.id, level: 'SekI', correct: true })
    recordTaskResult({ userId: USER, stationId: ID, taskId: b.id, level: 'SekI', correct: null })
    recordTaskResult({ userId: USER, stationId: ID, taskId: c.id, level: 'SekI', correct: false })
    expect(getCourseSummary(USER).find((s) => s.stationId === ID && s.level === 'SekI'))
      .toMatchObject({ total: 5, solved: 1, done: 2, attempted: 3 })
  })

  it('liefert den Inhalt nur Angemeldeten, je Stufe und ohne DaZ als Stufe', async () => {
    const app = express().use('/', courseRouter)
    const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)) })
    const hole = (pfad, kopf = { 'x-dev-user-id': USER, 'x-dev-user-role': 'basic' }) =>
      fetch(`http://127.0.0.1:${server.address().port}/api/v1/course/stations/${pfad}`, { headers: { 'x-forwarded-for': '127.0.0.1', ...kopf } })
    try {
      const res = await hole(`${ID}/lektion?level=LK`)
      expect(res.status).toBe(200)
      const lektion = await res.json()
      expect(lektion.aufgaben.map((x) => x.id)).toEqual(listTasks(ID, { level: 'LK' }).map((t) => t.id))
      expect(lektion).toMatchObject({ level: 'LK', station: { id: ID, title: 'Häufig und fest' } })
      expect((await hole(`${ID}/lektion?level=LK`, {})).status).toBe(401)
      expect((await hole(`${ID}/lektion?level=DaZ`)).status).toBe(404)
      expect((await hole(`${ID}/lektion?level=egal`)).status).toBe(400)
      expect((await hole('erste-wortpaare/lektion?level=DaZ')).status).toBe(200)
      expect((await hole('erste-wortpaare/lektion?level=SekI')).status).toBe(404)
      expect((await hole('s1/lektion?level=LK')).status).toBe(404)
    } finally {
      await new Promise((r) => { server.close(r) })
    }
  })
})
