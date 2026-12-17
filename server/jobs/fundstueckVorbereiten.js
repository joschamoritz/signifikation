/**
 * Fundstücke für heute und morgen vorbereiten (server/fundstueck.js).
 *
 * Beim Start und alle 30 Minuten: So steht das Fundstück um Mitternacht schon bereit, und ein
 * Prüflauf der Belegprüfung, der neue Sätze freigibt, kommt spätestens eine halbe Stunde später an.
 * Ohne Belege-DB läuft nichts.
 */
import cron from 'node-cron'
import logger from '../logger.js'
import { belegeVerfuegbar } from '../belege.js'
import { MIN_KOLLOKATOREN } from '../wortprofil.js'
import { loadKalenderEntry, getLemmataIndex } from '../store.js'
import { berlinTag, plusTage } from '../date-utils.js'
import { bereiteFundstueckeVor } from '../fundstueck.js'

const TIMEZONE = process.env.TIMEZONE || 'Europe/Berlin'

// Dieselben Wörter, die /api/v1/heute ausliefert (dort istSpielbar())
function tagesLemmata(datum) {
  const entry = loadKalenderEntry(datum)
  if (!entry) return []
  const ids = Array.isArray(entry) ? entry : (entry.ids ?? [])
  const { byId } = getLemmataIndex()
  return ids
    .map((id) => byId.get(id))
    .filter((l) => (l?.runden?.kollokatoren?.length ?? 0) >= MIN_KOLLOKATOREN)
}

let laeuft = false

export async function fundstueckeVorbereiten(jetzt = Date.now()) {
  if (laeuft || !belegeVerfuegbar()) return
  laeuft = true
  try {
    const heute = berlinTag(jetzt)
    const tage = [heute, plusTage(heute, 1)].map((datum) => ({ datum, lemmata: tagesLemmata(datum) }))
    await bereiteFundstueckeVor(tage)
  } finally {
    laeuft = false
  }
}

export function startFundstueckVorbereiten() {
  const lauf = () => fundstueckeVorbereiten().catch((err) => logger.warn({ err }, 'Fundstücke nicht vorbereitet'))
  const task = cron.schedule('*/30 * * * *', lauf, { timezone: TIMEZONE })
  lauf()
  return task
}
