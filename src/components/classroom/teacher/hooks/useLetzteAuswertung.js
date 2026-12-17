// Auswertung der jüngsten beendeten Sitzung mit Abgaben, für den Eintrag „Auswertung“.
//
// Das Ergebnis liegt im Context: Wer aus einer Unterseite zurückkommt, sieht den Eintrag
// sofort, statt dass er nach dem Laden zwischen die anderen Karten springt.
import { useEffect } from 'react'
import { useTeacherClassroom } from '../TeacherClassroomContext'
import { getSessionResults } from './useTeacherSession'

const BEENDET = new Set(['finished', 'aborted'])
// Sitzungen ohne Abgaben (nur ausprobiert) werden übersprungen, aber nicht endlos.
const HOECHSTENS = 3

export function useLetzteAuswertung(sessions, bereit) {
  const { state, dispatch } = useTeacherClassroom()
  const ids = sessions.filter((s) => BEENDET.has(s.status)).slice(0, HOECHSTENS).map((s) => s.id).join(',')

  useEffect(() => {
    if (!bereit) return undefined
    let aktuell = true
    ;(async () => {
      let gefunden = null
      for (const id of ids ? ids.split(',') : []) {
        try {
          const ergebnis = await getSessionResults(id)
          if (ergebnis?.hasSubmissions && ergebnis.byLemma?.length) { gefunden = ergebnis; break }
        } catch { /* Der Eintrag bleibt dann weg; die Sitzungsliste zeigt den Fehler. */ }
        if (!aktuell) return
      }
      if (aktuell) dispatch({ type: 'SET_LETZTE_AUSWERTUNG', ergebnis: gefunden })
    })()
    return () => { aktuell = false }
  }, [ids, bereit, dispatch])

  return state.letzteAuswertung
}

/** Höchstens drei Wörter, das leichteste zuerst: das leichteste und die schwersten. */
export function tafelWoerter(byLemma) {
  const sortiert = [...byLemma].sort((a, b) => b.hitRatePct - a.hitRatePct)
  return sortiert.length <= 3 ? sortiert : [sortiert[0], ...sortiert.slice(-2)]
}
