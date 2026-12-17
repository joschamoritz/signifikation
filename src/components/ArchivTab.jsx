import { memo, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import TabHeader from './TabHeader'
import Colophon from './Colophon'
import ArchivLetterRail from './archiv/ArchivLetterRail'
import WortEintrag from './archiv/WortEintrag'
import { useUnterseite } from '../hooks/useUnterseite'
import { leseGespielteWoerter } from '../utils/gespielteWoerter'
import { apiGet } from '../api/client'
import { API } from '../config'
import '../styles/archiv.css'

function ArchivTab({ onPlayToday }) {
  const [woerter, setWoerter] = useState(null) // null = lädt
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null) // slug
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState(false)
  const scrollerRef = useRef(null)
  const groupEls = useRef(new Map()) // Buchstabe → DOM-Knoten der Gruppe (fürs Register)
  // Laufende Request-Nummer: Antworten älterer Requests werden verworfen –
  // sonst überschreibt bei schnellem Wortwechsel eine spät eintreffende
  // Antwort (Wort A) das bereits angezeigte neuere Wort B.
  const detailReqRef = useRef(0)

  useEffect(() => {
    let alive = true
    apiGet(`${API}/woerter`)
      .then((d) => { if (alive) setWoerter(d.woerter || []) })
      .catch((e) => { if (alive) setError(e) })
    return () => { alive = false }
  }, [])

  const openWort = useCallback((slug) => {
    const reqId = ++detailReqRef.current
    setSelected(slug)
    setDetail(null)
    setDetailError(false)
    setDetailLoading(true)
    apiGet(`${API}/woerter/${slug}`)
      .then((d) => {
        if (detailReqRef.current !== reqId) return // veraltet: inzwischen anderes Wort geöffnet
        setDetail(d)
        setDetailLoading(false)
      })
      .catch(() => {
        if (detailReqRef.current !== reqId) return
        setDetailError(true)
        setDetailLoading(false)
      })
  }, [])

  const closeWort = useCallback(() => {
    detailReqRef.current++ // laufende Antwort verwerfen
    setSelected(null)
    setDetail(null)
    setDetailError(false)
  }, [])

  useUnterseite(closeWort, selected !== null)

  // Alphabetisch gruppiert (nach erstem Buchstaben), lokal gefiltert.
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = (woerter || []).filter((w) => !q || w.lemma.toLowerCase().includes(q))
    const map = new Map()
    for (const w of list) {
      const letter = (w.lemma[0] || '#').toUpperCase()
      if (!map.has(letter)) map.set(letter, [])
      map.get(letter).push(w)
    }
    return [...map.entries()]
  }, [woerter, query])

  const letters = useMemo(() => groups.map(([l]) => l), [groups])

  // Auf diesem Gerät gespielte Wörter (nur Kollokationen, utils/gespielteWoerter.js).
  // Neu gelesen, sobald man von einer Wortseite zurück zur Liste kommt.
  const gespielt = useMemo(() => (selected === null ? leseGespielteWoerter() : null), [selected])

  if (selected) {
    return (
      <div className="test-page archiv-page archiv-page--eintrag">
        <div className="test-wrapper">
          {/* WortEintrag bringt Kopfleiste und inneren Scroll-Container mit
              (mobil: flex:1; overflow-y:auto) – ohne ihn würde der Inhalt bei
              der fixen 100dvh-Höhe abgeschnitten. */}
          <WortEintrag
            slug={selected}
            data={detail}
            loading={detailLoading}
            error={detailError}
            onRetry={() => openWort(selected)}
            onBack={closeWort}
            onOpen={openWort}
            onPlayToday={onPlayToday}
          />
        </div>
        <Colophon />
      </div>
    )
  }

  const count = woerter?.length || 0

  return (
    <div className="test-page archiv-page">
      <TabHeader />
      <div className="test-wrapper">
        {/* Header-Band (desktop-only via .test-raster) – Einheitlichkeit mit den
            anderen Tabs; Titel steckt im Band-Label, kein separater h2. */}
        <nav className="test-raster" aria-label="Archiv">
          <span className="test-raster-label" aria-hidden="true">Archiv</span>
          <div className="test-raster-words">
            <span className="test-raster-word">Nachschlagen</span>
          </div>
          <div className="test-raster-end">
            <span className="test-raster-folio" aria-hidden="true">
              {count > 0 ? `${count} ${count === 1 ? 'Eintrag' : 'Einträge'}` : ''}
            </span>
          </div>
        </nav>
        <div className="test-rule--double" role="separator" aria-hidden="true" />

        {/* Suchfeld bleibt mobil oben fixiert (flex-shrink:0), die Liste
            darunter scrollt im inneren av-scroll-Container. */}
        <div className="av-search-wrap">
          <svg className="av-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.8-3.8" />
          </svg>
          <input
            type="search"
            className="av-search"
            placeholder="Wort suchen …"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Wort im Archiv suchen"
          />
        </div>

        <div className="av-scroll" ref={scrollerRef}>
          <ArchivLetterRail letters={letters} scrollerRef={scrollerRef} groupEls={groupEls} />
          {error ? (
            <p className="av-empty">Archiv derzeit nicht verfügbar.</p>
          ) : woerter === null ? (
            <p className="av-empty">Lädt …</p>
          ) : groups.length === 0 ? (
            <p className="av-empty">{query ? 'Kein Treffer.' : 'Noch keine Archiv-Einträge.'}</p>
          ) : (
            <div className="av-list">
              {groups.map(([letter, items]) => (
                <div
                  key={letter}
                  className="av-group"
                  data-letter={letter}
                  ref={(el) => { if (el) groupEls.current.set(letter, el); else groupEls.current.delete(letter) }}
                >
                  <p className="av-group-letter">{letter}</p>
                  <ul className="av-index-list">
                    {items.map((w) => (
                      <li key={w.slug}>
                        <button type="button" className="av-index-item" onClick={() => openWort(w.slug)}>
                          <span className="av-index-word">
                            {w.lemma}
                            {gespielt?.has(w.lemma) ? (
                              <span className="av-gespielt-punkt" role="img" aria-label="gespielt" title="gespielt" />
                            ) : null}
                            {w.ipa ? <span className="av-ipa"> [{w.ipa}]</span> : null}
                          </span>
                          {w.definition ? <span className="av-index-def">{w.definition}</span> : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Colophon />
    </div>
  )
}

export default memo(ArchivTab)
