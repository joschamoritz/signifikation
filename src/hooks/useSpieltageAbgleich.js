import { useEffect } from 'react'
import { API } from '../config'
import { apiFetch } from '../utils/apiFetch'
import { uebernehmeSpieltage } from '../utils/dailyProgress'

/**
 * Holt nach der Anmeldung die Spieltage des Kontos und übernimmt sie in den
 * lokalen Verlauf – die Serie geht so beim Gerätewechsel oder nach einer
 * Neuinstallation nicht verloren. Fehler bleiben still: Dann zählt wie bisher
 * nur der lokale Verlauf.
 */
export function useSpieltageAbgleich(loggedIn) {
  useEffect(() => {
    if (!loggedIn) return
    let abgebrochen = false
    apiFetch(`${API}/account/stats`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (!abgebrochen && data) uebernehmeSpieltage(data.playedDates) })
      .catch(() => {})
    return () => { abgebrochen = true }
  }, [loggedIn])
}
