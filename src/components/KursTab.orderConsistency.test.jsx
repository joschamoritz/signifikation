// Der Lernpfad (KURS_MODULES) zählt seine Stationen selbst. Der Server zählt
// anders: 1 bis 5 gehört den archivierten Stationen, die ausgelieferte App-Versionen
// noch abrufen. Content-Module sind reine Daten (kein db.js-Import).
import { describe, expect, it } from 'vitest'
import { EINSTIEG, KURS_MODULES } from './KursTab'
import station1 from '../../server/course/content/station-1.js'
import station2 from '../../server/course/content/station-2.js'
import station3 from '../../server/course/content/station-3.js'
import station4 from '../../server/course/content/station-4.js'
import station5 from '../../server/course/content/station-5.js'
import { LEKTIONEN } from '../../server/course/lektion/index.js'

const ziffer = (nr) => String.fromCharCode(0x245f + nr)
const ARCHIV = [station1, station2, station3, station4, station5].map((s) => s.station)
const NEU = LEKTIONEN.map((l) => l.station)

describe('Stationen in App und Server', () => {
  it('der Lernpfad zeigt jede Station einmal, fortlaufend ab ①, der Einstieg steht davor', () => {
    expect([EINSTIEG, ...KURS_MODULES].map((m) => m.apiId).sort()).toEqual(NEU.map((s) => s.id).sort())
    expect(KURS_MODULES.map((m) => m.glyph)).toEqual(KURS_MODULES.map((_, i) => ziffer(i + 1)))
    for (const m of [EINSTIEG, ...KURS_MODULES]) expect(m.title).toBe(NEU.find((s) => s.id === m.apiId).title)
  })

  it('die Nummern auf dem Server bleiben, wie ausgelieferte Apps sie kennen', () => {
    expect(ARCHIV.map((s) => s.orderNo)).toEqual([1, 2, 3, 4, 5])
    expect(NEU.map((s) => s.orderNo).sort((a, b) => a - b)).toEqual([6, 7, 8, 9, 10, 11])
    expect(NEU.find((s) => s.id === 'haeufig-und-fest').orderNo).toBe(6)
  })
})
