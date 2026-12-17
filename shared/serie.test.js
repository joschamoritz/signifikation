import { describe, it, expect } from 'vitest'
import { berechneSerie, laengsteSerie, verschiebeTag } from './serie.js'

const HEUTE = '2026-12-17'
const t = (delta) => verschiebeTag(HEUTE, delta)

describe('berechneSerie', () => {
  it('zählt bis heute, sonst bis gestern', () => {
    expect(berechneSerie([t(0), t(-1), t(-2)], HEUTE)).toEqual({ laenge: 3, ueberbrueckt: [] })
    expect(berechneSerie([t(-1), t(-2)], HEUTE).laenge).toBe(2)
  })

  it('leere Menge → 0', () => {
    expect(berechneSerie([], HEUTE)).toEqual({ laenge: 0, ueberbrueckt: [] })
  })

  it('überbrückt einen einzelnen verpassten Tag', () => {
    expect(berechneSerie([t(0), t(-2), t(-3)], HEUTE)).toEqual({ laenge: 3, ueberbrueckt: [t(-1)] })
  })

  it('hält die Serie offen, wenn gestern verpasst und heute noch offen ist', () => {
    expect(berechneSerie([t(-2), t(-3)], HEUTE)).toEqual({ laenge: 2, ueberbrueckt: [t(-1)] })
  })

  it('zwei verpasste Tage in Folge beenden die Serie', () => {
    expect(berechneSerie([t(-3), t(-4)], HEUTE).laenge).toBe(0)
    expect(berechneSerie([t(0), t(-3), t(-4)], HEUTE).laenge).toBe(1)
  })

  it('höchstens ein Schutztag in sieben Tagen', () => {
    // Lücken bei -1 und -4 (3 Tage Abstand): nur die neuere wird überbrückt
    const tage = [t(0), t(-2), t(-3), t(-5), t(-6)]
    expect(berechneSerie(tage, HEUTE)).toEqual({ laenge: 3, ueberbrueckt: [t(-1)] })
  })

  it('zwei Schutztage mit sieben Tagen Abstand', () => {
    const tage = [0, -1, -3, -4, -5, -6, -7, -8, -9, -11, -12].map(t)
    const serie = berechneSerie(tage, HEUTE)
    expect(serie.ueberbrueckt).toEqual([t(-2), t(-10)])
    expect(serie.laenge).toBe(11)
  })
})

describe('laengsteSerie', () => {
  it('zählt zusammenhängende Tage, überbrückt einen einzelnen verpassten Tag', () => {
    expect(laengsteSerie(['2026-01-01', '2026-01-02', '2026-01-04', '2026-01-05'])).toBe(4)
  })

  it('zwei Lücken innerhalb von sieben Tagen trennen die Serie', () => {
    expect(laengsteSerie(['2026-01-01', '2026-01-03', '2026-01-05', '2026-01-06'])).toBe(2)
  })

  it('leer → 0, ein Tag → 1', () => {
    expect(laengsteSerie([])).toBe(0)
    expect(laengsteSerie(['2026-01-01'])).toBe(1)
  })
})
