import { describe, expect, it } from 'vitest'
import { findePaar } from '../course/wortform.js'

const paar = (satz, basis, kollokator, relation = '~OBJA') => findePaar(satz, { basis, kollokator, relation })

describe('findePaar – Wortpaar im Belegsatz', () => {
  it.each([
    ['Er traf eine Entscheidung.', 'Entscheidung', 'treffen', { basis: 3, kollokator: 1 }],
    ['Die Entscheidung wurde spät getroffen.', 'Entscheidung', 'treffen', { basis: 1, kollokator: 4 }],
    ['Sie hielt gestern eine lange Rede.', 'Rede', 'halten', { basis: 5, kollokator: 1 }],
    ['Er hat die Bestellung telefonisch aufgegeben.', 'Bestellung', 'aufgeben', { basis: 3, kollokator: 5 }],
    ['Der Verein leistete einen wichtigen Beitrag.', 'Beitrag', 'leisten', { basis: 5, kollokator: 2 }],
  ])('%s', (satz, basis, kollokator, erwartet) => {
    expect(paar(satz, basis, kollokator)).toEqual(erwartet)
  })

  it('erkennt gebeugte Adjektive', () => {
    expect(paar('Sie suchte im strömenden Regen Schutz.', 'Regen', 'strömend', 'ATTR')).toEqual({ basis: 4, kollokator: 3 })
  })

  it('gibt nichts zurück, wenn ein Wort fehlt oder zweimal vorkommt', () => {
    expect(paar('Er lobte die Entscheidung.', 'Entscheidung', 'treffen')).toBeNull()
    expect(paar('Eine Entscheidung folgt der Entscheidung, die er traf.', 'Entscheidung', 'treffen')).toBeNull()
  })
})
