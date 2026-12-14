// Kleine Helfer der Archiv-Eintragsansicht (Formatierung, Bauplan, Punkte der Karte).
import { useEffect, useState } from 'react'

export const nf = (n) => Number(n).toLocaleString('de-DE')
export const dez = (n, stellen = 2) => Number(n).toFixed(stellen).replace('.', ',')

export const STELLUNG_TEXT = { vor: 'steht davor', nach: 'steht danach', variabel: 'Stellung frei' }

/** Ab dieser Breite stehen Liste und Auswahl nebeneinander. */
export const BREIT_AB = 1000

export function useBreit() {
  const abfrage = `(min-width: ${BREIT_AB}px)`
  const [breit, setBreit] = useState(() => typeof window !== 'undefined' && window.matchMedia(abfrage).matches)
  useEffect(() => {
    const mq = window.matchMedia(abfrage)
    const onChange = () => setBreit(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [abfrage])
  return breit
}

// Bauplan je Beziehung: in welcher Reihenfolge Basis (B) und Kollokator (P)
// typischerweise stehen. Jeder andere Eintrag ist ein Füllwort. Die Pläne sind
// Merkhilfen in Nennform („Erinnerung wecken“), keine vollständige Syntax.
const BAUPLAN = {
  ATTR:     ['P', 'B'],            // dankbare Erinnerung
  '~ATTR':  ['B', 'P'],            // schöne Aussicht
  GMOD:     ['B', 'der/des', 'P'], // Erinnerung der Kindheit
  '~GMOD':  ['P', 'der/des', 'B'], // Ort der Erinnerung
  KON:      ['B', 'und', 'P'],     // Erinnerung und Verantwortung
  OBJA:     ['P', 'B'],            // Interesse wecken
  OBJD:     ['P', 'B'],
  '~OBJA':  ['B', 'P'],            // Erinnerung wecken
  '~OBJD':  ['B', 'P'],
  SUBJA:    ['P', 'B'],            // die Sonne weckt
  SUBJP:    ['P', 'B'],
  '~SUBJA': ['B', 'P'],            // die Erinnerung verblasst
  ADV:      ['P', 'B'],            // sofort wecken
  '~ADV':   ['B', 'P'],            // schön singen
  PRED:     ['B', 'ist', 'P'],
  '~PRED':  ['B', 'P'],            // schön klingen
}

/** Wortart, die den Platz des Kollokators am häufigsten füllt. */
function platzWortart(relation) {
  if (relation.code === 'GMOD') return 'Substantiv im Genitiv'
  const zahl = new Map()
  for (const k of relation.top) zahl.set(k.pos, (zahl.get(k.pos) || 0) + 1)
  return [...zahl.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'Wort'
}

/** @returns {Array<{ art: 'basis'|'platz'|'fuell', text: string }>} */
export function bauplan(relation, lemma, basisPos) {
  let plan = BAUPLAN[relation.code]
  if (relation.code === 'PP') {
    // Verb: „aus dem Schlaf wecken“. Sonst: „Erinnerung an …“.
    plan = basisPos === 'Verb' ? ['mit, in, an …', 'P', 'B'] : ['B', 'mit, in, an …', 'P']
  }
  if (!plan) plan = ['B', 'P']
  return plan.map((t) => {
    if (t === 'B') return { art: 'basis', text: lemma }
    if (t === 'P') return { art: 'platz', text: platzWortart(relation) }
    return { art: 'fuell', text: t }
  })
}

/** Alle Kollokatoren des Profils als Punkte, mit ihrer Beziehung. */
export function punkteAus(profil) {
  const out = []
  const gesehen = new Set()
  for (const r of profil?.relationen || []) {
    for (const k of r.top) {
      const id = `${r.code}|${k.kollokator}|${k.prep}`
      if (gesehen.has(id)) continue
      gesehen.add(id)
      out.push({ ...k, id, code: r.code, relName: r.name, stellung: r.stellung })
    }
  }
  return out
}

/** Die stärksten Kollokatoren über alle Beziehungen, jeder Name einmal. */
export function staerksteKollokatoren(profil, anzahl = 14) {
  const beste = new Map()
  for (const p of punkteAus(profil)) {
    const key = p.kollokator.toLowerCase()
    const alt = beste.get(key)
    if (!alt || p.frequency * p.logDice > alt.frequency * alt.logDice) beste.set(key, p)
  }
  return [...beste.values()]
    .sort((a, b) => b.frequency * b.logDice - a.frequency * a.logDice)
    .slice(0, anzahl)
}
