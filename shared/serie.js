/**
 * shared/serie.js – Regel der Tages-Serie (🔥), SINGLE SOURCE für App und Server:
 *   - App    (src/utils/homeUtils.js) via Vite-Alias '@shared'
 *   - Server (server/notifications/streak.js, Streak-Push) via relativem Import
 *
 * Spieltage sind Datums-Strings YYYY-MM-DD (der serverDatum des Tagesinhalts).
 *
 * Regel:
 *   - Die Serie zählt aufeinanderfolgende Spieltage, die heute oder gestern
 *     enden. Heute ist noch offen: Ist heute nicht gespielt, beginnt die
 *     Zählung bei gestern.
 *   - Schutztag (seit 2026-12-17): Ein einzelner verpasster Tag wird
 *     überbrückt, wenn der Tag davor gespielt ist – höchstens einmal in sieben
 *     Tagen (gleitend, gemessen zwischen zwei überbrückten Tagen). Der
 *     überbrückte Tag zählt nicht mit; die Serie läuft nur weiter.
 *   - Zwei verpasste Tage in Folge beenden die Serie immer.
 *
 * KEINE Vite-/React-/Node-spezifischen Imports.
 */

export const SCHUTZ_ABSTAND_TAGE = 7

/** Verschiebt einen YYYY-MM-DD-String um deltaDays (UTC-Arithmetik, sommerzeitfest). */
export function verschiebeTag(datum, deltaDays) {
  const [y, m, d] = datum.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + deltaDays)
  return dt.toISOString().slice(0, 10)
}

function utcMs(datum) {
  const [y, m, d] = datum.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function tageZwischen(frueher, spaeter) {
  return Math.round((utcMs(spaeter) - utcMs(frueher)) / 86_400_000)
}

/**
 * Aktuelle Serie.
 * @param {Iterable<string>} spieltage
 * @param {string} heute  YYYY-MM-DD
 * @returns {{ laenge: number, ueberbrueckt: string[] }}
 *   laenge: gespielte Tage der Serie; ueberbrueckt: Schutztage (neueste zuerst)
 */
export function berechneSerie(spieltage, heute) {
  const set = spieltage instanceof Set ? spieltage : new Set(spieltage)
  const ueberbrueckt = []
  if (!set.size) return { laenge: 0, ueberbrueckt }

  let tag = set.has(heute) ? heute : verschiebeTag(heute, -1)
  let laenge = 0
  for (;;) {
    if (set.has(tag)) {
      laenge += 1
      tag = verschiebeTag(tag, -1)
      continue
    }
    const davor = verschiebeTag(tag, -1)
    const letzter = ueberbrueckt[ueberbrueckt.length - 1]
    const schutzFrei = !letzter || tageZwischen(tag, letzter) >= SCHUTZ_ABSTAND_TAGE
    if (set.has(davor) && schutzFrei) {
      ueberbrueckt.push(tag)
      tag = davor
      continue
    }
    break
  }
  // Ein Schutztag ohne gespielten Tag danach hält nur die Serie offen – er
  // zählt aber nur, wenn überhaupt eine Serie dahinter steht.
  if (laenge === 0) return { laenge: 0, ueberbrueckt: [] }
  return { laenge, ueberbrueckt }
}

/**
 * Längste Serie aller Zeiten nach derselben Regel (inkl. Schutztag).
 * @param {Iterable<string>} spieltage
 * @returns {number}
 */
export function laengsteSerie(spieltage) {
  const tage = [...new Set(spieltage)].sort()
  if (!tage.length) return 0
  let laengste = 1
  let aktuell = 1
  let letzterSchutz = null
  for (let i = 1; i < tage.length; i++) {
    const abstand = tageZwischen(tage[i - 1], tage[i])
    if (abstand === 1) {
      aktuell += 1
    } else if (abstand === 2) {
      const luecke = verschiebeTag(tage[i - 1], 1)
      if (!letzterSchutz || tageZwischen(letzterSchutz, luecke) >= SCHUTZ_ABSTAND_TAGE) {
        letzterSchutz = luecke
        aktuell += 1
      } else {
        aktuell = 1
        letzterSchutz = null
      }
    } else {
      aktuell = 1
      letzterSchutz = null
    }
    if (aktuell > laengste) laengste = aktuell
  }
  return laengste
}
