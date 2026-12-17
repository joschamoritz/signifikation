import { useEffect, useState } from 'react'
import { computeStreakInfo } from '../utils/homeUtils'
import { SPIELTAGE_EVENT } from '../utils/dailyProgress'

/**
 * Aktuelle Serie (🔥) – rechnet neu, sobald sich die Spieltage ändern
 * (ein Spiel, oder der Abgleich mit dem Konto nach dem Start).
 * @returns {{ laenge: number, ueberbrueckt: string[], gesternUeberbrueckt: boolean }}
 */
export function useSerie() {
  const [serie, setSerie] = useState(() => computeStreakInfo())
  useEffect(() => {
    const neu = () => setSerie(computeStreakInfo())
    window.addEventListener(SPIELTAGE_EVENT, neu)
    return () => window.removeEventListener(SPIELTAGE_EVENT, neu)
  }, [])
  return serie
}
