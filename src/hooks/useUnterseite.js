// Unterseiten eines Tabs: Kursstation, Arbeitsblätter, Wortseite im Archiv.
//
// Solange eine offen ist, verschwindet wie im Spiel die Tab-Leiste; der Fuß der
// Unterseite sitzt dann am unteren Bildschirmrand. Heraus führt der Zurück-Pfeil
// im Kopf, auf Android auch die Zurück-Taste (schliesseUnterseite).
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'

let offen = null
const hoerer = new Set()

function setze(eintrag) {
  offen = eintrag
  hoerer.forEach((fn) => fn())
}

function abonniere(fn) {
  hoerer.add(fn)
  return () => hoerer.delete(fn)
}

/** Meldet die Komponente als offene Unterseite an, solange `aktiv` gilt. */
export function useUnterseite(zurueck, aktiv = true) {
  const ref = useRef(zurueck)
  useEffect(() => { ref.current = zurueck }, [zurueck])
  // Layout-Effekt: Die Leiste ist weg, bevor die Unterseite das erste Mal zu sehen ist.
  useLayoutEffect(() => {
    if (!aktiv) return undefined
    const eintrag = { zurueck: () => ref.current?.() }
    setze(eintrag)
    return () => { if (offen === eintrag) setze(null) }
  }, [aktiv])
}

export const useUnterseiteOffen = () => useSyncExternalStore(abonniere, () => offen !== null)

/** Schließt die offene Unterseite. Liefert false, wenn keine offen ist. */
export function schliesseUnterseite() {
  if (!offen) return false
  offen.zurueck()
  return true
}
