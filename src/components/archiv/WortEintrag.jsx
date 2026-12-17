import { useEffect, useMemo, useRef, useState } from 'react'
import WiktionaryHinweis from '../WiktionaryHinweis'
import ProfilReiter from './ProfilReiter'
import KarteReiter from './KarteReiter'
import WandelReiter from './WandelReiter'
import BelegeReiter from './BelegeReiter'
import { useBreit } from './eintragHelfer'
import { leseGespielteWoerter, gespieltText } from '../../utils/gespielteWoerter'

// Chevron wie in StationDetail (globale .back-btn).
const CHEVRON = (
  <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true">
    <path d="M8.5 1L1.5 8L8.5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const REITER = [
  { id: 'profil', titel: 'Profil' },
  { id: 'karte', titel: 'Karte' },
  { id: 'wandel', titel: 'Wandel' },
  { id: 'belege', titel: 'Belege' },
]

const datumLang = (iso) => {
  const [j, m, t] = String(iso).split('-').map(Number)
  if (!j || !m || !t) return ''
  return new Date(j, m - 1, t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Erstes Wort der Wortart („Substantiv, feminin“ → Substantiv). */
const basisWortart = (wortart) => String(wortart || '').split(/[,\s/]/)[0]

function Eintrag({ slug, data, onPlayToday, scrollRef }) {
  const breit = useBreit()
  // Auf diesem Gerät gespielt? Bestes Ergebnis mit Datum (utils/gespielteWoerter.js)
  const gespielt = useMemo(() => leseGespielteWoerter().get(data.lemma) ?? null, [data.lemma])
  const detail = data.detail || {}
  const profil = detail.profil?.relationen?.length ? detail.profil : null
  const register = detail.register || []
  const belege = detail.belege || []
  const hatWandel = detail.verlauf?.reihen?.length > 0 || register.length > 0

  // Reiter ohne Inhalt entfallen ganz: Ein leerer Reiter sähe nach Datenlücke aus.
  const vorhanden = REITER.filter((r) => (
    r.id === 'belege' ? belege.length > 0 || !!profil
      : r.id === 'wandel' ? hatWandel
        : !!profil
  ))
  const [gewaehlt, setGewaehlt] = useState('profil')
  const aktiv = vorhanden.some((r) => r.id === gewaehlt) ? gewaehlt : vorhanden[0]?.id
  const reiterRef = useRef(null)
  const feldRef = useRef(null)

  // Beim Blättern bleibt der Scroll-Container stehen; der neue Eintrag beginnt oben.
  useEffect(() => {
    const scroller = scrollRef.current
    if (scroller && scroller.scrollHeight > scroller.clientHeight) scroller.scrollTop = 0
    else window.scrollTo(0, 0)
  }, [scrollRef])

  const waehle = (id) => {
    setGewaehlt(id)
    // Die Reiterleiste klebt oben. Wer weiter unten umschaltet, soll am Anfang
    // des neuen Reiters landen, nicht mitten in dessen Inhalt. Gemessen wird am
    // Feld: Die Position der klebenden Leiste selbst wandert beim Scrollen mit.
    const scroller = scrollRef.current
    const leiste = reiterRef.current
    const feld = feldRef.current
    if (!scroller || !leiste || !feld) return
    const scrolltInnen = scroller.scrollHeight > scroller.clientHeight
    const oberkante = scrolltInnen ? scroller.getBoundingClientRect().top : 0
    const zuWeit = oberkante + leiste.offsetHeight - feld.getBoundingClientRect().top
    if (zuWeit <= 0) return
    if (scrolltInnen) scroller.scrollTop -= zuWeit
    else window.scrollBy(0, -zuWeit)
  }
  const taste = (e) => {
    const richtung = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!richtung) return
    e.preventDefault()
    const i = vorhanden.findIndex((r) => r.id === aktiv)
    const ziel = vorhanden[(i + richtung + vorhanden.length) % vorhanden.length]
    waehle(ziel.id)
    reiterRef.current?.querySelector(`[data-reiter="${ziel.id}"]`)?.focus()
  }

  const letztesDatum = data.dates?.length ? datumLang(data.dates[data.dates.length - 1]) : ''

  return (
    <article className="ae">
      <header className="ae-kopf">
        <h2 className="av-headword">
          {data.lemma}
          {data.ipa ? <span className="av-ipa"> [{data.ipa}]</span> : null}
        </h2>
        {data.wortart ? <span className="av-pos">{data.wortart}</span> : null}
        {data.definitionen?.length ? (
          <>
            <ol className={`av-defs${data.definitionen.length === 1 ? ' single' : ''}`}>
              {data.definitionen.map((d, i) => <li key={i}>{d}</li>)}
            </ol>
            <WiktionaryHinweis lemma={data.lemma} />
          </>
        ) : null}
        {letztesDatum ? (
          <p className="ae-meta">
            Im Signifikation-Archiv{data.dates.length > 1 ? ' u. a.' : ''} am {letztesDatum}
            {data.thema?.text ? <> · Thema des Tages: {data.thema.text}</> : null}
          </p>
        ) : null}
        {gespielt ? (
          <p className="ae-gespielt">
            <span className="av-gespielt-punkt" aria-hidden="true" />
            {gespieltText(gespielt)}
          </p>
        ) : null}
      </header>

      {vorhanden.length ? (
        <>
          <div className="ae-reiter" role="tablist" aria-label="Ansichten des Eintrags" ref={reiterRef} onKeyDown={taste}>
            {vorhanden.map((r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                id={`ae-reiter-${r.id}`}
                data-reiter={r.id}
                className="ae-reiter-knopf"
                aria-selected={aktiv === r.id}
                aria-controls="ae-feld"
                tabIndex={aktiv === r.id ? 0 : -1}
                onClick={() => waehle(r.id)}
              >
                {r.titel}
              </button>
            ))}
          </div>
          <div className="ae-feld" id="ae-feld" role="tabpanel" ref={feldRef} aria-labelledby={`ae-reiter-${aktiv}`}>
            {aktiv === 'profil' ? (
              <ProfilReiter slug={slug} lemma={data.lemma} basisPos={basisWortart(data.wortart)} profil={profil} breit={breit} />
            ) : aktiv === 'karte' ? (
              <KarteReiter slug={slug} lemma={data.lemma} profil={profil} breit={breit} />
            ) : aktiv === 'wandel' ? (
              <WandelReiter lemma={data.lemma} verlauf={detail.verlauf} register={register} breit={breit} />
            ) : (
              <BelegeReiter slug={slug} lemma={data.lemma} belege={belege} profil={profil} breit={breit} />
            )}
          </div>
        </>
      ) : (
        <p className="av-empty">Zu diesem Wort liegen keine Korpusdaten vor.</p>
      )}

      <footer className="ae-fuss">
        <p className="av-play">
          <button type="button" className="av-play-link" onClick={() => onPlayToday?.()}>Heutiges Wort spielen →</button>
        </p>
      </footer>
    </article>
  )
}

/**
 * Eintragsansicht des Archivs: Kopf mit Zurück-Pfeil, darunter der Eintrag in
 * vier Reitern. Schmal bleibt die Kopfleiste stehen und nur der Eintrag scrollt
 * (siehe archiv.css), ab 768 px scrollt die ganze Seite. Zum vorigen und nächsten
 * Wort geht es am unteren Bildschirmrand.
 */
export default function WortEintrag({ slug, data, loading, error, onRetry, onBack, onOpen, onPlayToday }) {
  const scrollRef = useRef(null)
  const { vor, nach } = data?.nachbarn || {}
  return (
    <>
      <div className="av-detail-kopf">
        <header className="av-detail-bar">
          <button type="button" className="back-btn" onClick={onBack} aria-label="Zurück zum Archiv">{CHEVRON}</button>
          <span className="av-detail-badge">Wörterbuch-Archiv</span>
        </header>
      </div>
      <div className="av-scroll av-scroll--detail" ref={scrollRef}>
        {loading ? (
          <p className="av-loading">Lädt …</p>
        ) : error || !data ? (
          <div className="av-detail-fail">
            <p className="av-empty">Eintrag konnte nicht geladen werden.</p>
            <button type="button" className="av-more" onClick={onRetry}>Erneut versuchen</button>
          </div>
        ) : (
          <Eintrag key={slug} slug={slug} data={data} onPlayToday={onPlayToday} scrollRef={scrollRef} />
        )}
      </div>
      {/* Beim Laden bleibt die Leiste leer stehen, damit nichts springt. */}
      {loading || (vor && nach) ? (
        <nav className="ae ae-blaettern" aria-label="Im Archiv blättern">
          {vor && nach ? (
            <>
              <button type="button" onClick={() => onOpen(vor.slug)}>‹ {vor.lemma}</button>
              <button type="button" onClick={() => onOpen(nach.slug)}>{nach.lemma} ›</button>
            </>
          ) : null}
        </nav>
      ) : null}
    </>
  )
}
