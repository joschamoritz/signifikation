// Kursstation in der neuen Bauart: jede Stufe einmal richtig durchspielen, dazu
// zweiter Versuch, Wiederkehr am Ende, gespeicherter Stand und DaZ-Hilfe.
import { test, expect } from '@playwright/test'
import { getLektion } from '../server/course/lektion/index.js'
import { achsen, KARTE } from '../src/components/course/lektion/logik.js'

const ID = 'haeufig-und-fest'
const STATIONEN = [ID, 'wortpaare', 'bauplaene', 'im-korpus', 'werkstatt']
// Probekonto aus e2e/start-server.js, angemeldet über die Test-Kopfzeilen
// (ALLOW_DEV_AUTH, siehe server/middleware/userAuth.js).
test.use({ extraHTTPHeaders: { 'x-dev-user-id': 'e2e-probe-konto', 'x-dev-user-role': 'basic' } })
const ohneMarken = (s) => s.replace(/[~*]/g, '')
/** Name einer Zeile für Screenreader: Die Lücke wird vorgelesen. */
const zeilenName = (s) => ohneMarken(s).replace('___', 'Lücke')
const fuss = (page, name) => page.locator('.lek-fuss').getByRole('button', { name, exact: true })

async function oeffne(page, niveau, id = ID) {
  await page.addInitScript((n) => { localStorage.setItem('kurs:niveau', n) }, niveau)
  // Frisch laden: Aus einer offenen Station heraus gäbe es keine Tab-Leiste zum Antippen.
  if (page.url() !== 'about:blank') await page.goto('about:blank')
  await page.goto(`/#kurs/${id}`)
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
  } else if (x.typ === 'zuordnen' && x.alle) {
    for (const [wort, ziel] of x.alle) {
      await ort.getByRole('group', { name: zeilenName(wort), exact: true }).getByRole('button', { name: x.ziele[ziel], exact: true }).click()
    }
  } else if (x.typ === 'bauen') {
    for (const s of x.saetze) {
      const satz = ort.getByRole('group', { name: s.vor })
      if (await satz.count()) for (const teil of s.teile) await satz.getByRole('button', { name: teil, exact: true }).click()
    }
  } else if (x.typ === 'zuordnen') {
    const zeilen = ort.locator('.lek-ziele')
    for (let i = 0; i < await zeilen.count(); i++) {
      const wort = await zeilen.nth(i).getAttribute('aria-label')
      const ziel = x.vorrat.findIndex((v) => v.some((w) => zeilenName(w) === wort))
      await zeilen.nth(i).getByRole('button', { name: x.ziele[ziel], exact: true }).click()
    }
  } else if (x.typ === 'finden') {
    // Satz für Satz: Was hier falsch ist, kann im nächsten Satz stimmen.
    for (const [i, [, , schief]] of x.saetze.entries()) {
      const knopf = ort.locator('.lek-text > span').nth(i).getByRole('button', { name: schief, exact: true })
      if (await knopf.count()) await knopf.click()
    }
  } else if (x.typ === 'ersetzen') {
    for (const [, , , nomen, gut] of x.saetze) {
      const feld = ort.getByLabel(`Besseres Verb für „${nomen}“`)
      if (await feld.count()) await feld.fill(gut.at(-1)[0])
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
    await ort.getByLabel(`${x.label ?? 'logDice'} ≈`).fill(x.wert.toFixed(1).replace('.', ','))
  } else {
    if (x.typ === 'regler') {
      for (const name of ['Lernwörterbuch', 'Quiz']) await ort.getByRole('button', { name: `Einstellung für ${name} übernehmen` }).click()
    }
    await ort.getByLabel('Dein Text').fill('Das ist meine eigene Antwort dazu.')
  }
}

/** In der Station gibt es keine Tab-Leiste; der Fuß mit „Weiter“ schließt den Bildschirm ab. */
async function fussIstFrei(page) {
  const fussBox = await page.locator('.lek-fuss').boundingBox()
  const cta = await page.locator('.lek-fuss .lek-cta').boundingBox()
  expect(cta.x + cta.width).toBeLessThanOrEqual(fussBox.x + fussBox.width + 0.5)
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0)
  expect(Math.abs(fussBox.y + fussBox.height - page.viewportSize().height)).toBeLessThanOrEqual(1)
}

async function passtInDieBreite(page) {
  const { breit, fenster } = await page.evaluate(() => ({ breit: globalThis.document.documentElement.scrollWidth, fenster: globalThis.innerWidth }))
  expect(breit).toBeLessThanOrEqual(fenster)
  // Der Aufgabenbereich scrollt selbst und würde Überstehendes sonst verstecken.
  const { innen, platz } = await page.locator('.lek-koerper').evaluate((e) => ({ innen: e.scrollWidth, platz: e.clientWidth }))
  expect(innen).toBeLessThanOrEqual(platz)
}

for (const id of STATIONEN) for (const [stufe, breite] of [['SekI', 320], ['SekII', 390], ['LK', 1280]]) {
  test(`Station ${id}, ${stufe} bei ${breite} px: alles lösbar, Stand bleibt`, async ({ page }) => {
    test.setTimeout(120000)
    const fehler = []
    page.on('pageerror', (e) => fehler.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()) })
    page.on('response', (r) => { if (r.status() >= 400) fehler.push(`${r.status()} ${r.url()}`) })
    await page.setViewportSize({ width: breite, height: 800 })
    await oeffne(page, stufe, id)
    const { aufgaben, sehen, station } = getLektion(id, stufe)

    for (let i = 1; i < sehen.punkte.length; i++) {
      await fuss(page, sehen.naechstes).click()
      await expect(page.locator('.lek-stapel').first()).toBeInViewport({ ratio: 0.95 })
    }
    await expect(page.locator('.lek-merk')).toBeVisible()
    await fuss(page, 'Entdecken').click()

    for (const x of aufgaben) {
      const pruefen = fuss(page, ['text', 'regler'].includes(x.typ) ? 'Vergleichen' : 'Prüfen')
      await expect(pruefen).toBeDisabled()
      await passtInDieBreite(page)
      await fussIstFrei(page)
      // Auszeichnungen (~Wort~, **fett**) dürfen nie als Zeichen stehen bleiben.
      await expect(page.locator('.lek-koerper')).not.toContainText(/~|\*\*/)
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
    const karte = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: station.title, exact: true }) })
    await expect(karte.getByText(`${aufgaben.length}/${aufgaben.length} geschafft`)).toBeVisible()
    expect(fehler).toEqual([])
  })
}

test('Werkstatt: nachschlagen, Beleg lesen, Hinweise am Satz', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.route('**/results?level=*', (r) => r.fulfill({ json: { results: [] } }))
  await oeffne(page, 'LK', 'werkstatt')
  await page.getByRole('button', { name: 'Anwenden' }).click()
  const werk = page.getByRole('region', { name: 'Nachschlagewerk' })
  await werk.getByRole('button', { name: 'Schaden' }).click()
  await werk.getByRole('button', { name: 'je Textsorte' }).click()
  await expect(werk.getByRole('row').nth(2)).toContainText('63,9')
  await werk.getByRole('button', { name: 'anrichten' }).click()
  await expect(werk.locator('.lek-beleg')).toContainText('unbedachte Worte')
  for (const nomen of getLektion('werkstatt', 'LK').aufgaben.at(-1).nachschlagen.nomen) {
    const knopf = werk.locator('.lek-ziele').first().getByRole('button', { name: nomen })
    if (await knopf.getAttribute('aria-pressed') === 'false') await knopf.click()
    await werk.getByRole('button', { name: 'je Textsorte' }).click()
    await passtInDieBreite(page)
  }

  await oeffne(page, 'SekI', 'werkstatt')
  await page.reload()
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
  await page.getByRole('button', { name: 'Üben' }).click()
  const felder = page.locator('.lek-ersatz input')
  await expect(felder).toHaveCount(5)
  for (let i = 0; i < 5; i++) await felder.nth(i).fill('gegessen')
  await fuss(page, 'Prüfen').click()
  await expect(page.locator('.lek-ersatz-hinweis')).toHaveCount(5)
  await felder.first().fill('anders')
  await expect(page.locator('.lek-ersatz-hinweis')).toHaveCount(4)
  await page.locator('.lek-auf').first().click()
  await expect(page.locator('.lek-ersatz .lek-verben')).toBeVisible()
  await passtInDieBreite(page)
})

test('DaZ: Erklärwörter im Text sehen nicht aus wie antippbare Verben', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.route('**/results?level=*', (r) => r.fulfill({ json: { results: [] } }))
  await oeffne(page, 'DaZ', 'wortpaare')
  await page.getByRole('button', { name: 'Üben' }).click()
  for (const x of getLektion('wortpaare', 'SekI').aufgaben.filter((y) => y.schritt === 'Üben')) {
    if (x.typ === 'finden') break
    await fuss(page, 'Überspringen').click()
  }
  const text = page.locator('.lek-text')
  const strich = (ort) => ort.first().evaluate((e) => globalThis.getComputedStyle(e).borderBottomStyle)
  expect(await strich(text.locator('.lek-wort'))).toBe('dotted')
  expect(await strich(text.locator('button[aria-pressed]'))).toBe('solid')
})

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

for (const breite of [320, 390]) {
  test(`Erste Wortpaare bei ${breite} px: drei Runden mit Bildern, Stand bleibt`, async ({ page }) => {
    test.setTimeout(120000)
    const fehler = []
    page.on('pageerror', (e) => fehler.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()) })
    await page.setViewportSize({ width: breite, height: 700 })
    const geleert = await page.request.delete('/api/v1/course/progress?stationId=erste-wortpaare', { headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'signifikation-app' }, data: '{}' })
    expect(geleert.status(), await geleert.text()).toBe(200)
    await page.addInitScript(() => { localStorage.setItem('kurs:niveau', 'DaZ') })
    await page.goto('/')
    const zumKurs = () => page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
    await zumKurs()
    const karte = page.locator('.test-entry').first()
    await expect(karte).toContainText('Zwölf Wortpaare')
    await karte.locator('.test-cta').click()
    const { aufgaben } = getLektion('erste-wortpaare', 'DaZ')
    for (const x of aufgaben) {
      if (x.zeigen) {
        await expect(page.locator('.lek-bilderseite svg')).toHaveCount(4)
        await passtInDieBreite(page)
        await fussIstFrei(page)
        await fuss(page, 'Üben').click()
      }
      await expect(page.locator('.lek-koerper')).not.toContainText(/~|\*\*/)
      const pruefen = fuss(page, x.typ === 'text' ? 'Vergleichen' : 'Prüfen')
      await expect(pruefen).toBeDisabled()
      await beantworte(page, x)
      await passtInDieBreite(page)
      await pruefen.click()
      await expect(page.locator('.lek-rueck').last()).toContainText(x.muster ? 'So könnte es aussehen' : 'Richtig')
      await fussIstFrei(page)
      await fuss(page, 'Weiter').click()
    }
    await expect(page.getByRole('heading', { name: 'Station geschafft' })).toBeVisible()
    await page.reload()
    await zumKurs()
    await page.getByRole('button', { name: 'Zurück zum Lernpfad' }).click()
    await expect(karte).toContainText('9/9 geschafft')
    expect(fehler).toEqual([])
  })
}

test('Arbeitsblätter: ohne Gesamtausgabe Hinweis, mit ihr die Downloads je Thema', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
  await page.getByRole('button', { name: 'Material: Arbeitsblätter' }).click()
  const karte = page.locator('.test-entry').last()
  await expect(karte).toBeInViewport({ ratio: 0.9 })
  await expect(karte).toContainText('Teil der Gesamtausgabe')
  await karte.locator('.test-cta').click()
  await expect(page.getByRole('heading', { name: 'Arbeitsblätter' })).toBeVisible()
  await expect(page.locator('.kurs-material')).toContainText('Unterrichtsmaterial ist Teil der Gesamtausgabe')
  await expect(page.locator('.kurs-material-themen button')).toHaveCount(0)

  await page.route('**/account/entitlements*', async (r) => {
    const antwort = await r.fetch()
    const json = await antwort.json()
    await r.fulfill({ response: antwort, json: { ...json, gesamtausgabe: { ...json.gesamtausgabe, unlocked: true } } })
  })
  await page.route('**/stations/s2/materials?level=*', (r) => r.fulfill({ json: { stationId: 's2', materials: [
    { id: 's2-arbeitsblatt-SekI', kind: 'arbeitsblatt', level: 'SekI', fileRef: 'station-2-arbeitsblatt-SekI.pdf' },
    { id: 's2-arbeitsblatt-SekI-docx', kind: 'arbeitsblatt', level: 'SekI', fileRef: 'station-2-arbeitsblatt-SekI.docx' },
  ] } }))
  await page.reload()
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
  await page.getByRole('button', { name: 'Wortfunktionen' }).click()
  await expect(page.getByRole('link', { name: 'Arbeitsblatt als PDF herunterladen' })).toHaveAttribute('href', /stations\/s2\/materials\/s2-arbeitsblatt-SekI\/download$/)
  await expect(page.locator('.kurs-material-themen a')).toHaveCount(2)
  const { innen, platz } = await page.locator('.kurs-material').evaluate((e) => ({ innen: e.scrollWidth, platz: e.clientWidth }))
  expect(innen).toBeLessThanOrEqual(platz)
})

test('Übersicht: fünf Stationen mit Nummern, alte Links führen hierher', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => { localStorage.setItem('kurs:niveau', 'SekI') })
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: /Kurs/ }).click()
  const leiste = page.getByRole('navigation', { name: 'Kurs-Navigation' })
  const titel = ['Wortpaare', 'Baupläne', 'Häufig und fest', 'Im Korpus', 'Werkstatt']
  for (const [i, t] of titel.entries()) await expect(leiste.getByRole('button', { name: `Station ${i + 1}: ${t}` })).toBeVisible()

  // Die Nummer im Kopf der Station ist die aus der Übersicht, nicht die des Servers.
  await leiste.getByRole('button', { name: 'Station 3: Häufig und fest' }).click()
  const karte = page.locator('.test-entry').nth(2)
  await expect(karte).toBeInViewport({ ratio: 0.9 })
  await karte.locator('.test-cta').click()
  await expect(page.locator('.course-topbar-title')).toHaveText('③Häufig und fest')
  await page.getByRole('button', { name: 'Zurück zum Lernpfad' }).click()
  // Zurück bei derselben Karte, und die Leiste folgt beim Blättern weiter mit.
  await expect(leiste.getByRole('button', { name: 'Station 3: Häufig und fest' })).toHaveAttribute('aria-current', 'true')
  await leiste.getByRole('button', { name: 'Station 5: Werkstatt' }).click()
  await expect(leiste.getByRole('button', { name: 'Station 5: Werkstatt' })).toHaveAttribute('aria-current', 'true')

  await expect(page.locator('.test-entry')).toHaveCount(6)

  // Archivierte Station per altem Link: Übersicht statt leerer Seite.
  await page.evaluate(() => { globalThis.location.hash = '#kurs/s1' })
  await expect(page.locator('.test-entry')).toHaveCount(6)
  await expect.poll(() => new URL(page.url()).hash).toBe('')
})
