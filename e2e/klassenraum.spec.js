// Einstieg in den Klassenraum: Tafel mit Code-Feld, Einträge je Rolle, Arbeitsblätter
// als Unterseite. Die Sitzungen sind echt, nur die Auswertung ist nachgestellt.
import { test, expect } from '@playwright/test'

const CSRF = { 'x-requested-with': 'signifikation-app' }
const LEHRKRAFT = { 'x-dev-user-id': 'e2e-probe-konto', 'x-dev-user-role': 'premium' }
const SCHREIBEND = { ...LEHRKRAFT, ...CSRF }
const hauptnavigation = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' })
const feld = (page) => page.getByTestId('classroom-kiosk-code-input')
const eintraege = (page) => page.locator('.test-entries .test-headword')

async function oeffneKlassenraum(page) {
  await page.goto('/')
  await hauptnavigation(page).getByRole('button', { name: /Klassenraum/ }).click()
  await expect(feld(page)).toBeAttached()
}

// Auf schmalen Geräten ist nur die Karte im Blick bedienbar.
async function geheZu(page, name) {
  const ziffer = page.getByRole('navigation', { name: 'Klassenraum-Navigation' }).getByRole('button', { name, exact: true })
  if (await ziffer.isVisible()) {
    await ziffer.click()
    await expect(ziffer).toHaveAttribute('aria-current', 'true')
  }
}

async function ohneSeitlichesScrollen(page) {
  expect(await page.locator('html').evaluate((e) => e.scrollWidth - e.ownerDocument.defaultView.innerWidth)).toBeLessThanOrEqual(0)
}

for (const [breite, hoehe] of [[320, 568], [390, 844], [820, 1180], [1280, 800]]) {
  test(`Schüler:innen bei ${breite} px: Code auf der Tafel, Arbeitsblätter und zurück`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe })
    await oeffneKlassenraum(page)
    await ohneSeitlichesScrollen(page)
    await expect(eintraege(page)).toHaveCount(3)

    // Der längste mögliche Code passt ins Feld, und das Feld bleibt auf der Mitteltafel.
    await feld(page).fill('Versmass Manuskripte')
    await expect(feld(page)).toHaveValue('versmass-manuskripte')
    const passt = await feld(page).evaluate((f) => {
      const tafel = f.closest('.kr-tafel').getBoundingClientRect()
      const r = f.getBoundingClientRect()
      return {
        text: f.scrollWidth - f.clientWidth,
        links: r.left - (tafel.left + tafel.width * 0.1),
        rechts: tafel.left + tafel.width * 0.9 - r.right,
        schrift: parseFloat(f.ownerDocument.defaultView.getComputedStyle(f).fontSize),
      }
    })
    expect(passt.text).toBeLessThanOrEqual(0)
    expect(passt.links).toBeGreaterThanOrEqual(0)
    expect(passt.rechts).toBeGreaterThanOrEqual(0)
    expect(passt.schrift).toBeGreaterThanOrEqual(16)

    await geheZu(page, 'Arbeitsblätter')
    await page.getByTestId('classroom-arbeitsblaetter').click()
    await expect(page.getByRole('heading', { name: 'Arbeitsblätter', level: 2 })).toBeVisible()
    await expect(hauptnavigation(page)).toHaveCount(0)
    await ohneSeitlichesScrollen(page)
    await page.getByRole('button', { name: 'Zurück zum Klassenraum' }).click()
    await expect(hauptnavigation(page)).toBeVisible()
    await expect(page.getByTestId('classroom-arbeitsblaetter')).toBeInViewport()
  })
}

test('Lehrkraft: Code der Sitzung auf der Tafel, Beitritt mit Leerzeichen statt Bindestrich, Auswertung', async ({ page, browser }) => {
  await page.setExtraHTTPHeaders(LEHRKRAFT)
  await page.setViewportSize({ width: 390, height: 844 })
  const neu = await page.request.post('/api/v1/classroom/sessions', { headers: SCHREIBEND, data: { title: 'Deutsch 8b', settings: {} } })
  expect(neu.ok()).toBe(true)
  const { id, code } = await neu.json()

  await oeffneKlassenraum(page)
  await expect(eintraege(page)).toHaveCount(4)
  await expect(page.locator('.kr-tafel-code')).toHaveText(code.toUpperCase())
  await page.getByTestId('classroom-index-open').click()
  await expect(page.getByTestId('classroom-index')).toHaveCount(0)

  const klasse = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const kind = await klasse.newPage()
  await oeffneKlassenraum(kind)
  await feld(kind).fill(code.replace('-', ' '))
  await feld(kind).press('Enter')
  await expect(kind).toHaveURL(new RegExp(`/c/${code}$`))
  await expect(kind.getByTestId('classroom-kiosk-name-input')).toBeVisible()
  await klasse.close()

  expect((await page.request.post(`/api/v1/classroom/sessions/${id}/finish`, { headers: SCHREIBEND, data: {} })).ok()).toBe(true)
  const wort = (lemma, hitRatePct) => ({
    assignmentId: 'a1', mode: 'kollokationen', lemmaId: lemma, lemma, participants: 20, submissions: 20,
    hitRatePct, avgScore: 2, maxScore: 3, topDistractor: null, distribution: [],
  })
  await page.route(`**/classroom/sessions/${id}/results`, (r) => r.fulfill({ json: {
    session: { id, status: 'finished', title: 'Deutsch 8b', finishedAt: Date.now() },
    totals: { participants: 20, submissions: 60 },
    hasSubmissions: true,
    byLemma: [wort('Geschwindigkeitsbegrenzung', 31), wort('Applaus', 82), wort('Entscheidung', 64)],
  } }))
  await oeffneKlassenraum(page)
  await expect(eintraege(page)).toHaveCount(5)
  await geheZu(page, 'Auswertung')
  await expect(page.getByTestId('classroom-index-balken').getByRole('listitem')).toHaveText([/Applaus/, /Entscheidung/, /Geschwindigkeit/])
  await ohneSeitlichesScrollen(page)
  await page.getByTestId('classroom-index-auswertung').click()
  await expect(page.getByTestId('classroom-end')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück zum Klassenraum' }).click()
  await expect(page.getByTestId('classroom-index-auswertung')).toBeInViewport()
})

for (const [breite, hoehe] of [[320, 568], [390, 844], [1280, 800]]) {
  test(`Stundenideen bei ${breite} px: Ablauf öffnen, Sitzung mit gewählten Modi, zurück zur Idee`, async ({ page }) => {
    await page.setExtraHTTPHeaders(LEHRKRAFT)
    await page.setViewportSize({ width: breite, height: hoehe })
    await oeffneKlassenraum(page)
    await geheZu(page, 'Stundenideen')
    await page.getByTestId('classroom-index-ideen').click()
    await expect(page.getByRole('heading', { name: 'Stundenideen', level: 1 })).toBeInViewport()
    await expect(hauptnavigation(page)).toHaveCount(0)
    await expect(page.getByText('Alle wählen die typischsten Kollokatoren.')).toBeVisible()

    const idee = page.getByRole('button', { name: /Vom Wort zum Text/ })
    await idee.click()
    await expect(idee).toHaveAttribute('aria-expanded', 'true')
    await ohneSeitlichesScrollen(page)
    const anlegen = page.getByTestId('classroom-idee-wort-zum-text')
    await anlegen.scrollIntoViewIfNeeded()
    await anlegen.click()

    await expect(page.getByRole('heading', { name: 'Neue Sitzung', level: 1 })).toBeInViewport()
    await expect(page.getByText('Modus 1 von 2')).toBeInViewport()
    await expect(page.getByTestId('classroom-block-0')).toContainText('Kollokationen')
    await expect(page.getByTestId('classroom-block-1')).toContainText('Lückenfüller')
    await expect(page.getByTestId('classroom-setup-submit')).toBeDisabled()

    await page.getByRole('button', { name: 'Zurück zu den Stundenideen' }).click()
    await expect(idee).toHaveAttribute('aria-expanded', 'true')
    await expect(idee).toBeInViewport()
    await page.getByRole('button', { name: 'Zurück zum Klassenraum' }).click()
    await expect(page.getByTestId('classroom-index-ideen')).toBeInViewport()
    await expect(hauptnavigation(page)).toBeVisible()
  })
}
