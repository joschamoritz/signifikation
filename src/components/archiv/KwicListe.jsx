import { Fragment, useEffect, useState } from 'react'
import { kwicZeile } from '../../../shared/archivKwic.js'
import { apiGet } from '../../api/client'
import { API } from '../../config'

/** Abschnitte einer Zeile: Kollokatoren fett unterstrichen, Basis (nur im ganzen Satz) rot. */
function Abschnitte({ teile }) {
  return teile.map((a, i) => (
    a.k ? <b key={i}>{a.t}</b>
      : a.b ? <strong key={i}>{a.t}</strong>
        : <Fragment key={i}>{a.t}</Fragment>
  ))
}

/** Ältere Antworten ohne Tokens: Satz an Leerzeichen trennen, die Basis findet kwicZeile selbst. */
function tokensVon(b) {
  if (Array.isArray(b.tokens) && b.tokens.length) return b.tokens
  return String(b.satz || '').split(/\s+/).filter(Boolean).map((w, i) => ({ w, ws: i > 0, hl: false }))
}

/**
 * Belege als Keyword-in-Context: die Basis steht in jeder Zeile an derselben
 * Stelle, der Satz läuft links und rechts aus dem Bild. Antippen zeigt den
 * ganzen Satz mit Quelle.
 */
export default function KwicListe({ belege, lemma, kollokatoren = [], paar = false, kontext = 10 }) {
  const [offen, setOffen] = useState(null)
  return (
    <div className="ae-kw-liste">
      {belege.map((b, i) => {
        const z = kwicZeile(tokensVon(b), lemma, { kollokatoren, paar, kontext })
        if (!z) return null
        const istOffen = offen === i
        return (
          <Fragment key={i}>
            <button
              type="button"
              className="ae-kw"
              aria-expanded={istOffen}
              onClick={() => setOffen(istOffen ? null : i)}
            >
              {z.wort ? (
                <>
                  <span className="ae-kw-l"><span><Abschnitte teile={z.links} /></span></span>
                  <span className="ae-kw-k">{z.wort}</span>
                  <span className="ae-kw-r"><Abschnitte teile={z.rechts} /></span>
                </>
              ) : (
                <span className="ae-kw-ohne"><Abschnitte teile={z.ganz} /></span>
              )}
            </button>
            {istOffen ? (
              <div className="ae-kw-voll">
                <p className="ae-satz"><Abschnitte teile={z.ganz} /></p>
                {b.quelle ? <p className="ae-quelle">{b.quelle}</p> : null}
              </div>
            ) : null}
          </Fragment>
        )
      })}
    </div>
  )
}

// Belege zu einer Verbindung werden erst beim Antippen geholt (kalt bis ~1 s auf
// dem Server). Der Zwischenspeicher hält die Anfrage, nicht das Ergebnis: Zwei
// Reiter, die dasselbe Paar zeigen, teilen sich einen Abruf.
const abrufe = new Map()

function usePaarBelege(slug, kollokator) {
  const key = slug && kollokator ? `${slug}|${kollokator.toLowerCase()}` : null
  const [stand, setStand] = useState(null)
  useEffect(() => {
    if (!key) return undefined
    let alive = true
    let abruf = abrufe.get(key)
    if (!abruf) {
      abruf = apiGet(`${API}/woerter/${slug}/belege?k=${encodeURIComponent(kollokator)}`).then((d) => d.belege || [])
      abrufe.set(key, abruf)
      abruf.catch(() => abrufe.delete(key)) // Fehler nicht merken: nächstes Antippen versucht es neu
    }
    abruf.then(
      (belege) => { if (alive) setStand({ key, status: 'ok', belege }) },
      () => { if (alive) setStand({ key, status: 'fehler', belege: [] }) },
    )
    return () => { alive = false }
  }, [key, slug, kollokator])
  if (!key) return null
  return stand?.key === key ? stand : { key, status: 'laedt', belege: [] }
}

/** Belege zu einer Verbindung (Basis + Kollokator), nachgeladen. */
export function PaarBelege({ slug, lemma, kollokator, anzahl = 3, kontext }) {
  const stand = usePaarBelege(slug, kollokator)
  if (!stand) return null
  if (stand.status === 'laedt') return <p className="ae-kw-status">Belege werden geladen …</p>
  if (stand.status === 'fehler') return <p className="ae-kw-status">Belege derzeit nicht verfügbar.</p>
  if (!stand.belege.length) return <p className="ae-kw-status">Zu dieser Verbindung liegen keine Belege vor.</p>
  return <KwicListe belege={stand.belege.slice(0, anzahl)} lemma={lemma} paar kontext={kontext} />
}
