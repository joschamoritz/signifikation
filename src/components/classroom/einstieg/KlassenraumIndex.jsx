// Übersicht des Klassenraum-Tabs: Einträge wie auf der Spielmodi-Startseite, jeder mit
// einer Tafel, dazu Ziffern-Navigation, Anmerkung (Desktop) und ☞-Sheet (mobil).
// Gemeinsam für Schüler:innen (StudentJoinEntry) und Lehrkräfte (ClassroomIndexStep);
// beide liefern nur ihre Liste von Einträgen.
import { useLayoutEffect, useRef, useState } from 'react'
import { MOBILE_MEDIA_QUERY } from '../../../config'
import { useActiveSnapCard } from '../../../hooks/useActiveSnapCard'
import { useSnapCardNav } from '../../../hooks/useSnapCardNav'
import { useScrollPersist } from '../../../hooks/useScrollPersist'
import { useSwipeHint } from '../../../hooks/useSwipeHint'
import Sheet from '../../ui/Sheet'

const ZIFFERN = ['①', '②', '③', '④', '⑤']

// Zuletzt benutzter Eintrag je Übersicht. Wer aus einer Unterseite zurückkommt, steht
// wieder dort, auch auf breiten Bildschirmen, wo die ganze Seite scrollt.
const zuletzt = new Map()

/** Hauptaktion eines Eintrags: roter Text mit Pfeil. */
export function Cta({ children, ...rest }) {
  return <button type="button" className="kr-cta" {...rest}>{children} <span aria-hidden="true">→</span></button>
}

/** Zweiter, zurückhaltender Weg links neben der Hauptaktion. */
export function Zweitweg({ children, ...rest }) {
  return <button type="button" className="kr-zweit" {...rest}>{children}</button>
}

function Eintrag({ eintrag, glyph, erster }) {
  const { wort, ipa, rolle, kategorie, rand, text, tafel, links, rechts } = eintrag
  return (
    <li data-eintrag={eintrag.id} className={`test-entry${erster ? ' test-drop-cap' : ''}`}>
      <div className="test-entry-number" aria-hidden="true">
        <span className="test-entry-num-glyph">{glyph}</span>
        <span className="test-entry-marginalia">{rand}</span>
      </div>
      <div className="test-entry-body">
        <div className="test-entry-head">
          {erster ? (
            <>
              <span className="test-dropcap-k" aria-hidden="true">{wort.charAt(0)}</span>
              <h2 className="test-headword" aria-label={wort}>{wort.slice(1)}</h2>
            </>
          ) : (
            <h2 className="test-headword">{wort}</h2>
          )}
          <span className="test-ipa" aria-label={`Aussprache: ${ipa}`}>{ipa}</span>
        </div>
        <div className="test-entry-grammar" aria-hidden="true">
          <span className="test-pos">{rolle}</span>
          <span className="test-pos-rule" />
          <span className="test-entry-category">{kategorie}</span>
        </div>
        <p className="test-definition">{text}</p>
        {tafel}
        {links || rechts ? <div className="kr-tun">{links}{rechts}</div> : null}
      </div>
    </li>
  )
}

export default function KlassenraumIndex({ eintraege, schluessel, testId, notizTitel, notiz }) {
  const [sheetOpen, setSheetOpen]             = useState(false)
  const [desktopInfoOpen, setDesktopInfoOpen] = useState(false)

  const listeRef = useRef(null)
  const activeCard = useActiveSnapCard(listeRef, eintraege.length)
  const { scrollToCard, handleSnapKeyDown } = useSnapCardNav(listeRef, activeCard)
  useScrollPersist(listeRef, schluessel)
  useLayoutEffect(() => {
    const id = zuletzt.get(schluessel)
    if (!id) return
    zuletzt.delete(schluessel)
    const mobil = window.matchMedia(MOBILE_MEDIA_QUERY).matches
    listeRef.current?.querySelector(`[data-eintrag="${id}"]`)?.scrollIntoView({ block: mobil ? 'start' : 'center', behavior: 'instant' })
  }, [schluessel])

  function merkeEintrag(e) {
    if (!e.target.closest('.kr-tun button')) return
    zuletzt.set(schluessel, e.target.closest('[data-eintrag]').dataset.eintrag)
  }
  const { show: showSwipeHint, fade: swipeHintFade, onInteract } = useSwipeHint(schluessel)

  return (
    <>
      <main>
        <ol className="test-entries" aria-label="Klassenraum" ref={listeRef} data-testid={testId} onScroll={onInteract} onClickCapture={merkeEintrag} onKeyDown={handleSnapKeyDown}>
          {eintraege.map((e, i) => <Eintrag key={e.id} eintrag={e} glyph={ZIFFERN[i]} erster={i === 0} />)}
        </ol>
      </main>

      {/* ── Anmerkung: nur Desktop (mobil via ☞ Bottom Sheet) ── */}
      <section className="test-footnote desktop-footnote" aria-label={`Anmerkung: ${notizTitel}`}>
        <button
          className="test-footnote-toggle"
          type="button"
          onClick={() => setDesktopInfoOpen((v) => !v)}
          aria-expanded={desktopInfoOpen}
          aria-controls="desktop-klassenraum-note"
        >
          <span className="test-footnote-label" aria-hidden="true">Anm.</span>
          <span className="test-footnote-title">{notizTitel}</span>
          <span className="test-footnote-chevron" aria-hidden="true">▾</span>
        </button>
        <div id="desktop-klassenraum-note" className={`test-footnote-body${desktopInfoOpen ? ' open' : ''}`} role="region">
          {notiz}
        </div>
      </section>

      {/* Vertikale Badge-Navigation (nur mobil) — wie die Spielmodi-Startseite. */}
      <nav className="snap-nav" aria-label="Klassenraum-Navigation">
        <div className="snap-nav-games">
          {eintraege.map((e, i) => (
            <button
              key={e.id}
              type="button"
              className={`snap-nav-btn${activeCard === i ? ' snap-nav-btn--active' : ''}`}
              aria-label={e.wort}
              aria-current={activeCard === i ? 'true' : undefined}
              onClick={() => scrollToCard(i)}
            >{ZIFFERN[i]}</button>
          ))}
        </div>
        <button
          className="snap-nav-info"
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label={`${notizTitel} – Erklärung öffnen`}
        >☞</button>
      </nav>

      {/* ── Mobiler Bedienhinweis (einmal pro Sitzung) ──────────── */}
      {showSwipeHint && (
        <p className={`swipe-hint${swipeHintFade ? ' swipe-hint--fade' : ''}`} aria-hidden="true">
          <span className="swipe-hint__glyph">↕</span> Weitere Karten wischen
          {' · '}
          <span className="swipe-hint__glyph">☞</span> so funktioniert&apos;s
        </p>
      )}

      {/* ── Info Bottom Sheet (nur mobil erreichbar) ─────────── */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} aria-label={notizTitel}>
        <Sheet.Header />
        <div className="info-sheet-header">
          <span className="info-sheet-label" aria-hidden="true">Anm.</span>
          <h2 className="info-sheet-title">{notizTitel}</h2>
          <button className="info-sheet-close" type="button" onClick={() => setSheetOpen(false)} aria-label="Schließen">✕</button>
        </div>
        <Sheet.Body>
          <div className="info-sheet-body">{notiz}</div>
        </Sheet.Body>
      </Sheet>
    </>
  )
}
