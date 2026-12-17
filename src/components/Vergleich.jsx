import { useEffect, useState } from 'react'
import { API } from '../config.js'
import '../styles/vergleich.css'

// Unter diesem Wert bleibt die Zeile weg: „besser als 3 %“ entmutigt nur.
const MIN_PERZENTIL = 10
// Das eigene Ergebnis geht per postStat (fire-and-forget) an den Server;
// kurz warten, damit es in der Verteilung meist schon mitzählt.
const VERZOEGERUNG_MS = 700

/**
 * „Besser als X % der heutigen Runden“ unter dem Ergebnis.
 * vergleich: { game, datum } – nur für Tagesspiele (Wort der Woche und
 * eigene Wörter haben keine Tagesverteilung). Der Server liefert erst ab
 * 10 Spielen einen Wert; bis dahin bleibt die Zeile weg.
 */
export default function Vergleich({ vergleich = null, score, max = 10, className = '' }) {
  const [perzentil, setPerzentil] = useState(null)
  const game  = vergleich?.game ?? null
  const datum = vergleich?.datum ?? null

  useEffect(() => {
    setPerzentil(null)
    if (!game || !datum || !Number.isFinite(score)) return
    let abgebrochen = false
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ datum, game, score: String(score), max: String(max) })
      fetch(`${API}/percentile?${params}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (!abgebrochen && d?.available) setPerzentil(d.percentile) })
        .catch(() => {})
    }, VERZOEGERUNG_MS)
    return () => { abgebrochen = true; clearTimeout(timer) }
  }, [game, datum, score, max])

  if (perzentil == null || perzentil < MIN_PERZENTIL) return null
  return (
    <p className={['vergleich', className].filter(Boolean).join(' ')}>
      Besser als <strong className="vergleich-zahl">{perzentil}&nbsp;%</strong> der heutigen Runden
    </p>
  )
}
