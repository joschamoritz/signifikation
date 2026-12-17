import { getDailyMedal } from './gameLogic'
import { lsGet, lsParse, lsSet } from './storage'

export function makeDailyKeys(datum) {
  // datum ist YYYY-MM-DD
  return {
    todayKey: `sig_${datum}`,
    dateStr: datum,
  }
}

export function getPlayedToday(key) {
  const value = lsParse(lsGet(key), [])
  return Array.isArray(value) ? value : []
}

// Spieltage (Serie 🔥, Statistik) liegen unter sig_activity; nach jeder
// Änderung meldet SPIELTAGE_EVENT das der Startseite und dem Kopf (useSerie).
export const SPIELTAGE_EVENT = 'sig-spieltage'
const SPIELTAGE_MAX = 365

function meldeSpieltage() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SPIELTAGE_EVENT))
}

export function markActivity(dateStr) {
  const activity = lsParse(lsGet('sig_activity'), [])
  if (!activity.includes(dateStr)) {
    lsSet('sig_activity', JSON.stringify([dateStr, ...activity].slice(0, SPIELTAGE_MAX)))
    meldeSpieltage()
  }
}

// Spieltage aus dem Konto (/account/stats › playedDates) übernehmen: So gilt
// die Serie auf jedem Gerät, auf dem man angemeldet ist. Nur hinzufügen, nie
// lokale Tage entfernen (anonym gespielte Tage kennt der Server nicht).
export function uebernehmeSpieltage(dates) {
  if (!Array.isArray(dates) || !dates.length) return false
  const activity = lsParse(lsGet('sig_activity'), [])
  const vorhanden = new Set(activity)
  const neu = dates.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !vorhanden.has(d))
  if (!neu.length) return false
  const alle = [...vorhanden, ...neu].sort().reverse().slice(0, SPIELTAGE_MAX)
  lsSet('sig_activity', JSON.stringify(alle))
  meldeSpieltage()
  return true
}

function saveHistory(storageKey, dateStr, medal, emoji) {
  const history = lsParse(lsGet(storageKey), [])
  const index = history.findIndex((entry) => entry.date === dateStr)
  const nextEntry = { date: dateStr, medal, emoji }
  if (index >= 0) history[index] = nextEntry
  else history.unshift(nextEntry)
  lsSet(storageKey, JSON.stringify(history.slice(0, 365)))
}

function saveKollHistory(dateStr, medal, emoji) {
  saveHistory('sig_koll_history', dateStr, medal, emoji)
}

export function saveWZHistory(dateStr, medal, emoji) {
  saveHistory('sig_wz_history', dateStr, medal, emoji)
}

export function saveZWHistory(dateStr, medal, emoji) {
  saveHistory('sig_zw_history', dateStr, medal, emoji)
}

export function saveLFHistory(dateStr, medal, emoji) {
  saveHistory('sig_lf_history', dateStr, medal, emoji)
}

export function savePlayedGame({ keys, lemmaId, lemmaName, lemmaPos, total, medal, lemmataLength, scores, selected }) {
  const played = getPlayedToday(keys.todayKey)
  const index = played.findIndex((entry) => entry.id === lemmaId)
  const nextEntry = { id: lemmaId, lemma: lemmaName, pos: lemmaPos, total, medal, scores, selected }

  if (index >= 0) played[index] = nextEntry
  else played.push(nextEntry)

  lsSet(keys.todayKey, JSON.stringify(played))
  markActivity(keys.dateStr)

  if (lemmataLength && played.length >= lemmataLength) {
    const dailyTotal = played.reduce((sum, game) => sum + game.total, 0)
    const dailyMedal = getDailyMedal(dailyTotal)
    saveKollHistory(keys.dateStr, dailyMedal.label, dailyMedal.emoji)
  }
}
