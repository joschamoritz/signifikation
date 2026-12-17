import { describe, expect, it } from 'vitest'
import { STUNDENIDEEN } from './stundenideen'

describe('Stundenideen', () => {
  it.each(STUNDENIDEEN.map((i) => [i.titel, i]))('%s: Schritte ergeben die angegebene Zeit', (_, idee) => {
    expect(idee.schritte.reduce((s, x) => s + x.minuten, 0)).toBe(idee.minuten)
  })

  it.each(STUNDENIDEEN.map((i) => [i.titel, i]))('%s: erst spielen, dann auflösen', (_, idee) => {
    const spielen = idee.schritte.findIndex((s) => s.spiel)
    expect(spielen).toBeGreaterThanOrEqual(0)
    expect(idee.schritte.findIndex((s) => s.name === 'Auflösen')).toBe(spielen + 1)
  })
})
