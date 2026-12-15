// Kursstation in der neuen Bauart: jede Stufe einmal richtig durchspielen, dazu
// zweiter Versuch, Wiederkehr am Ende, gespeicherter Stand und DaZ-Hilfe.
import { test, expect } from '@playwright/test'
import { getLektion } from '../server/course/lektion/index.js'
import { achsen, KARTE } from '../src/components/course/lektion/logik.js'

const ID = 'haeufig-und-fest'
// Probekonto aus e2e/start-server.js, angemeldet über die Test-Kopfzeilen
// (ALLOW_DEV_AUTH, siehe server/middleware/userAuth.js).
test.use({ extraHTTPHeaders: { 'x-dev-user-id': 'e2e-probe-konto', 'x-dev-user-role': 'basic' } })
const ohneMarken = (s) => s.replace(/[~*]/g, '')
const fuss = (page, name) => page.locator('.lek-fuss').getByRole('button', { name, exact: true })

async function oeffne(page, niveau) {
  await page.addInitScript((n) => { localStorage.setItem('kurs:niveau', n) }, niveau)
  await page.goto(`/#kurs/${ID}`)
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
  await expect(page.locator('.lek-koerper')).toBeVisible()
}

/** Trägt die richtige Antwort ein, abgeleitet aus den Inhalten. */
async function beantworte(page, x) {
  const ort = page.locator('.lek-koerper')
  if (x.typ === 'wahl') {
    for (const o of x.opt.filter((q) => q.ok)) await ort.getByRole('button', { name: ohneMarken(o.t), exact: true }).click()
  } else if (x.typ === 'zuordnen' && x.listen) {
    for (const [ziel, woerter] of x.listen.entries()) {
      const name = await ort.locator('.lek-listen > div').filter({ has: page.locator('li:first-child', { hasText: woerter[0] }) })
        .filter({ has: page.locator('li:last-child', { hasText: woerter.at(-1) }) }).locator('h4').innerText()
      await ort.getByRole('group', { name, exact: true }).getByRole('button', { name: x.ziele[ziel], exact: true }).click()
    }
  } else if (x.typ === 'zuordnen') {
    const zeilen = ort.locator('.lek-ziele')
    for (let i = 0; i < await zeilen.count(); i++) {
      const wort = await zeilen.nth(i).getAttribute('aria-label')
      const ziel = x.vorrat.findIndex((v) => v.some((w) => ohneMarken(w) === wort))
      await zeilen.nth(i).getByRole('button', { name: x.ziele[ziel], exact: true }).click()
    }
  } else if (x.typ === 'karte') {
    for (const w of x.einer ? x.ziel.slice(0, 1) : x.ziel) await ort.getByRole('button', { name: new RegExp(`^${w}:`) }).press('Enter')
  } else if (x.typ === 'setzen') {
    const { x: px, y: py } = achsen(x.karte)
    for (const p of x.setz) {
      await ort.getByRole('button', { name: p.t }).click()
      const karte = ort.locator('.lek-karte')
      const { width } = await karte.boundingBox()
      await karte.click({ position: { x: px(p.f) * width / KARTE.b, y: py(p.d) * width / KARTE.b } })
    }
  } else if (x.typ === 'rechnen') {
    await ort.getByLabel('logDice ≈').fill(x.wert.toFixed(1).replace('.', ','))
  } else {
    if (x.typ === 'regler') {
      for (const name of ['Lernwörterbuch', 'Quiz']) await ort.getByRole('button', { name: `Einstellung für ${name} übernehmen` }).click()
    }
    await ort.getByLabel('Dein Text').fill('Das ist meine eigene Antwort dazu.')
  }
}

/** Die schwebende Reiterleiste darf den Fuß mit „Weiter“ nicht verdecken. */
async function fussIstFrei(page) {
  const fussBox = await page.locator('.lek-fuss').boundingBox()
  const leiste = await page.getByRole('navigation', { name: 'Hauptnavigation' }).boundingBox()
  expect(fussBox.y + fussBox.height).toBeLessThanOrEqual(leiste.y)
}

async function passtInDieBreite(page) {
  const { breit, fenster } = await page.evaluate(() => ({ breit: globalThis.document.documentElement.scrollWidth, fenster: globalThis.innerWidth }))
  expect(breit).toBeLessThanOrEqual(fenster)
}

for (const [stufe, breite] of [['SekI', 320], ['SekII', 390], ['LK', 1280]]) {
  test(`Station ${stufe} bei ${breite} px: alles lösbar, Stand bleibt`, async ({ page }) => {
    test.setTimeout(120000)
    const fehler = []
    page.on('pageerror', (e) => fehler.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()) })
    await page.setViewportSize({ width: breite, height: 800 })
    await oeffne(page, stufe)
    const { aufgaben } = getLektion(ID, stufe)

    for (let i = 0; i < 3; i++) await fuss(page, 'Nächstes Adjektiv').click()
    await expect(page.locator('.lek-merk')).toBeVisible()
    await fuss(page, 'Entdecken').click()

    for (const x of aufgaben) {
      const pruefen = fuss(page, ['text', 'regler'].includes(x.typ) ? 'Vergleichen' : 'Prüfen')
      await expect(pruefen).toBeDisabled()
      await passtInDieBreite(page)
      await fussIstFrei(page)
      await beantworte(page, x)
      await pruefen.click()
      await expect(page.locator('.lek-rueck').last()).toContainText(x.muster ? 'So könnte es aussehen' : 'Richtig')
      await expect(page.locator('.lek-rueck').last()).toBeInViewport()
      await page.waitForTimeout(150)
      await fussIstFrei(page)
      await fuss(page, 'Weiter').click()
    }
    await expect(page.getByRole('heading', { name: 'Station geschafft' })).toBeVisible()

    // Neu geladen steht der Stand noch, und der Lernpfad zählt mit.
    await page.reload()
    await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
    await expect(page.getByRole('heading', { name: 'Station geschafft' })).toBeVisible()
    await page.getByRole('button', { name: 'Zurück zum Lernpfad' }).click()
    await expect(page.getByText(`${aufgaben.length}/${aufgaben.length} geschafft`)).toBeVisible()
    expect(fehler).toEqual([])
  })
}

test('DaZ: Hilfe ist an, zweiter Versuch, die Aufgabe kommt am Ende wieder', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.emulateMedia({ colorScheme: 'dark' })
  // Frischer Stand: die Ergebnisse des Laufs davor zählen hier nicht.
  await page.route('**/results?level=*', (r) => r.fulfill({ json: { results: [] } }))
  await oeffne(page, 'DaZ')
  await expect(page.getByRole('switch', { name: 'DaZ-Hilfe' })).toHaveAttribute('aria-checked', 'true')
  await page.locator('.lek-wort').first().click()
  await expect(page.locator('.lek-erklaerung')).toBeVisible()
  await page.getByRole('button', { name: 'Entdecken' }).click()

  const { aufgaben } = getLektion(ID, 'SekI')
  const falsch = aufgaben[0].opt.find((o) => !o.ok)
  await page.getByRole('button', { name: ohneMarken(falsch.t), exact: true }).click()
  await fuss(page, 'Prüfen').click()
  await expect(page.locator('.lek-rueck')).toContainText('zweiten Versuch')
  await fuss(page, 'Prüfen').click()
  await expect(page.locator('.lek-rueck')).toContainText('kommt am Ende noch einmal')
  await fuss(page, 'Weiter').click()
  for (let i = 1; i < aufgaben.length; i++) await fuss(page, 'Überspringen').click()
  await expect(page.locator('.lek-marke')).toContainText('Noch einmal')
  await expect(page.locator('.lek-frage')).toHaveText(ohneMarken(aufgaben[0].frage))
})
