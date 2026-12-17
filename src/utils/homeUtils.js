import { lsGet, lsParse } from './storage'
import { getMedal } from './gameLogic'
import { berechneSerie, laengsteSerie, verschiebeTag } from '@shared/serie.js'

export const WEEKDAYS = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag']
export const MONTHS   = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']

export function localDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

/**
 * Wandelt ein ISO-Datum („2026-08-07“) in ein Date um MITTERNACHT LOKALER ZEIT.
 *
 * Bewusst nicht `new Date(str)`: Das parst nach ISO-8601 als UTC-Mitternacht,
 * womit in Zeitzonen westlich von Greenwich der Vortag herauskaeme — genau der
 * Fehler, den wir hier vermeiden wollen. Gibt bei ungueltiger Eingabe null
 * zurueck, damit der Aufrufer auf das Geraetedatum zurueckfallen kann.
 */
export function parseISODateLocal(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str ?? ''))
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

export function getISOWeek(d) {
  const date = new Date(d)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7)
  const week1 = new Date(date.getFullYear(), 0, 4)
  return 1 + Math.round(((date - week1) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7)
}

// Liest die gespielten Tage aus dem lokalen Verlauf. Dient als Default für die
// compute*-Funktionen; Aufrufer mit Server-Daten übergeben ein eigenes Set.
export function readLocalPlayedDates() {
  const activity = lsParse(lsGet('sig_activity'), [])
  const legacy   = lsParse(lsGet('sig_history'), []).map(h => h.date)
  return new Set([...activity, ...legacy])
}

// Serie nach der gemeinsamen Regel (shared/serie.js, mit Schutztag) – dieselbe
// Regel rechnet der Server für den Streak-Push.
// gesternUeberbrueckt: gestern verpasst, heute noch nicht gespielt → die Serie
// hängt am heutigen Spiel (Hinweis auf der Startseite).
export function computeStreakInfo(dateSet = readLocalPlayedDates(), heute = localDateStr(new Date())) {
  const { laenge, ueberbrueckt } = berechneSerie(dateSet, heute)
  const gestern = verschiebeTag(heute, -1)
  return {
    laenge,
    ueberbrueckt,
    gesternUeberbrueckt: laenge > 0 && !dateSet.has(heute) && ueberbrueckt.includes(gestern),
  }
}

export function computeStreak(dateSet = readLocalPlayedDates()) {
  return computeStreakInfo(dateSet).laenge
}

// Vorwärts gerechnet kann die Schutztag-Regel an einer anderen Lücke greifen
// als rückwärts; die aktuelle Serie ist deshalb die Untergrenze.
export function computeLongestStreak(dateSet = readLocalPlayedDates()) {
  return Math.max(laengsteSerie(dateSet), computeStreak(dateSet))
}

export function computePlayedDays(dateSet = readLocalPlayedDates()) {
  return dateSet.size
}

export function streakFlames(n) {
  if (n >= 30) return '🔥🔥🔥'
  if (n >= 7)  return '🔥🔥'
  return '🔥'
}

export function buildShareText(playedGames, wzPlayed, streak, zwPlayed = null, lfPlayed = null) {
  const d = new Date()
  const dateStr = `${d.getDate()}. ${MONTHS[d.getMonth()]}`
  const streakPart = streak > 0 ? ` · 🔥${streak}` : ''

  function blocks(score, max) {
    const filled = Math.min(5, Math.round((score / (max || 1)) * 5))
    return '█'.repeat(filled) + '░'.repeat(5 - filled)
  }

  const lines = [`📖 Signifikation · ${dateStr}${streakPart}`, '']

  if (playedGames.length > 0) {
    const kollTotal = playedGames.reduce((s, g) => s + g.total, 0)
    const kollMax   = playedGames.length * 10
    const kollMedal = getMedal(kollTotal, kollMax)
    lines.push(`K  ${blocks(kollTotal, kollMax)}  ${kollTotal}/${kollMax}  ${kollMedal.emoji}`)
  }
  if (wzPlayed) {
    lines.push(`W  ${blocks(wzPlayed.total, 10)}   ${wzPlayed.total}/10  ${wzPlayed.medal?.emoji ?? ''}`)
  }
  if (zwPlayed) {
    lines.push(`Zw ${blocks(zwPlayed.total, 10)}   ${zwPlayed.total}/10  ${zwPlayed.medal?.emoji ?? ''}`)
  }
  if (lfPlayed) {
    lines.push(`Lf ${blocks(lfPlayed.total, 10)}   ${lfPlayed.total}/10  ${lfPlayed.medal?.emoji ?? ''}`)
  }

  lines.push('')
  lines.push('Schaffst du es besser? → signifikation.de')
  return lines.join('\n')
}
