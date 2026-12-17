// Unterseiten (Kursstation, Arbeitsblätter, Wortseite im Archiv): Die Tab-Leiste
// verschwindet wie im Spiel, der Fuß sitzt am unteren Bildschirmrand.
import { test, expect } from '@playwright/test'

test.use({ extraHTTPHeaders: { 'x-dev-user-id': 'e2e-probe-konto', 'x-dev-user-role': 'basic' } })

const WOERTER = ['Abend', 'Brücke', 'Chor']
const eintrag = (i) => ({
  slug: WOERTER[i].toLowerCase(),
  lemma: WOERTER[i],
  wortart: 'Substantiv',
  definitionen: Array.from({ length: 12 }, (_, n) => `Bedeutung ${n + 1}`),
  dates: ['2026-01-05'],
  detail: {},
  nachbarn: { vor: kurz((i + 2) % 3), nach: kurz((i + 1) % 3) },
})
const kurz = (i) => ({ slug: WOERTER[i].toLowerCase(), lemma: WOERTER[i] })

const tabs = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' })

// Home-Indikator des iPhones: 34 px unter den Knöpfen bleiben frei.
const mitRand = (page) => page.locator('#main-content').evaluate((e) => e.style.setProperty('--tabbar-reserve', '34px'))

/** Abstand der Unterkante zum Bildschirmrand. */
async function bisUnten(page, ort) {
  const box = await ort.boundingBox()
  return Math.round(page.viewportSize().height - box.y - box.height)
}

for (const [breite, hoehe] of [[320, 640], [390, 800], [820, 1180], [1280, 800]]) {
  test(`Archiv bei ${breite} px: Wortseite ohne Tab-Leiste, Blättern am unteren Rand`, async ({ page }) => {
    await page.route('**/api/v1/woerter', (r) => r.fulfill({ json: { woerter: WOERTER.map((_, i) => ({ ...kurz(i), definition: 'Probe' })) } }))
    await page.route('**/api/v1/woerter/*', (r) => {
      const slug = decodeURIComponent(r.request().url().split('/').pop())
      return r.fulfill({ json: eintrag(WOERTER.findIndex((w) => w.toLowerCase() === slug)) })
    })
    await page.setViewportSize({ width: breite, height: hoehe })
    await page.goto('/')
    await tabs(page).getByRole('button', { name: /Archiv/ }).click()
    await expect(tabs(page)).toBeVisible()
    await page.getByRole('button', { name: /Abend/ }).click()

    const blaettern = page.getByRole('navigation', { name: 'Im Archiv blättern' })
    await expect(page.getByRole('heading', { name: 'Abend' })).toBeVisible()
    await expect(tabs(page)).toHaveCount(0)
    await expect.poll(() => bisUnten(page, blaettern)).toBe(0)
    await mitRand(page)
    await expect.poll(() => bisUnten(page, blaettern)).toBe(0)
    expect(await bisUnten(page, blaettern.getByRole('button').first())).toBeGreaterThanOrEqual(34)
    await blaettern.getByRole('button', { name: /Brücke/ }).click()
    await expect(page.getByRole('heading', { name: 'Brücke' })).toBeVisible()
    await expect(tabs(page)).toHaveCount(0)

    await page.getByRole('button', { name: 'Zurück zum Archiv' }).click()
    await expect(tabs(page)).toBeVisible()
    await expect(page.getByRole('button', { name: /Chor/ })).toBeVisible()
  })
}

test('Kurs: Übersicht mit Tab-Leiste, Station und Arbeitsblätter ohne, Sicherheitsrand bleibt frei', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.addInitScript(() => { localStorage.setItem('kurs:niveau', 'SekI') })
  await page.goto('/')
  await tabs(page).getByRole('button', { name: /Kurs/ }).click()
  await expect(tabs(page)).toBeVisible()
  await page.locator('.test-entry').first().locator('.test-cta').click()
  const fuss = page.locator('.lek-fuss')
  await expect(fuss).toBeVisible()
  await expect(tabs(page)).toHaveCount(0)
  expect(await bisUnten(page, fuss)).toBe(0)
  await mitRand(page)
  expect(await bisUnten(page, fuss)).toBe(0)
  expect(await bisUnten(page, fuss.locator('.lek-cta'))).toBeGreaterThanOrEqual(34)
  expect(await bisUnten(page, fuss.locator('.lek-cta'))).toBeLessThanOrEqual(44)

  await page.locator('#main-content').evaluate((e) => e.style.removeProperty('--tabbar-reserve'))
  await page.getByRole('button', { name: 'Zurück zum Lernpfad' }).click()
  await expect(tabs(page)).toBeVisible()
  await page.getByRole('button', { name: 'Material: Arbeitsblätter' }).click()
  await page.locator('.test-entry').last().locator('.test-cta').click()
  await expect(page.getByRole('heading', { name: 'Arbeitsblätter' })).toBeVisible()
  await expect(tabs(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Zurück zum Lernpfad' }).click()
  await expect(tabs(page)).toBeVisible()
})
