import { memo, useRef, useCallback, useState, useEffect } from 'react'
import TabHeader from './TabHeader'
import Sheet from './ui/Sheet'
import KursNote from './KursNote'
import Colophon from './Colophon'
import { useActiveSnapCard } from '../hooks/useActiveSnapCard'
import { useSnapCardNav } from '../hooks/useSnapCardNav'
import { useScrollPersist } from '../hooks/useScrollPersist'
import { useSwipeHint } from '../hooks/useSwipeHint'
import LoginNotice from './course/LoginNotice'
import Material from './course/Material'
import Lektion, { lektionsStufe } from './course/lektion/Lektion'
import { useCourseStation, openCourseStation, closeCourseStation } from './course/courseRouting'
import { useGlobalNiveau } from './course/useGlobalNiveau'
import NiveauSelect from './course/NiveauSelect'
import { apiGet } from '../api/client'
import { API } from '../config'
import '../styles/course.css'

// Der Lernpfad: fünf Stationen in der Bauart Sehen, Entdecken, Üben, Anwenden
// (Lektion.jsx). `apiId` ist die Zeile in course_stations. Die Nummer steht nur
// hier: order_no in der Datenbank zählt weiter 6 bis 10, weil ausgelieferte
// App-Versionen ihre Ziffer von dort nehmen und 1 bis 5 den archivierten Stationen
// s1 bis s5 gehört (StationDetail.jsx).
//
// Davor steht mit der Stufe DaZ der Einstieg, dahinter immer das Material.
export const KURS_MODULES = [
  {
    id: 'wortpaare',
    apiId: 'wortpaare',
    glyph: '①',
    marginalia: 'LEX.',
    title: 'Wortpaare',
    ipa: '[ˈvɔʁtˌpaːʁə]',
    category: 'Lexikologie',
    definition: 'Welche Wörter gehören zusammen? Freie Verbindungen, feste Paare und Redewendungen unterscheiden und beim Schreiben das übliche Wort treffen.',
  },
  {
    id: 'bauplaene',
    apiId: 'bauplaene',
    glyph: '②',
    marginalia: 'SYNT.',
    title: 'Baupläne',
    ipa: '[ˈbaʊ̯ˌplɛːnə]',
    category: 'Syntax',
    definition: 'Wie sind die Paare gebaut? Subjekt, Objekt und Attribut mit Proben bestimmen und sehen, warum dasselbe Nomen zwei Verben braucht.',
  },
  {
    id: 'haeufig-und-fest',
    apiId: 'haeufig-und-fest',
    glyph: '③',
    marginalia: 'KORP.',
    title: 'Häufig und fest',
    ipa: '[ˈhɔɪ̯fɪç ʊnt ˈfɛst]',
    category: 'Korpus',
    definition: 'Was macht ein Paar stark? Auf einer Karte ablesen, wie oft zwei Wörter zusammenstehen und wie eng sie zusammengehören.',
  },
  {
    id: 'im-korpus',
    apiId: 'im-korpus',
    glyph: '④',
    marginalia: 'KORP.',
    title: 'Im Korpus',
    ipa: '[ɪm ˈkɔʁpʊs]',
    category: 'Korpus',
    definition: 'Woher wissen wir das? Sehen, aus welchen Texten die Zahlen kommen, was die Suche übersieht und was ein Korpus nicht zeigen kann.',
  },
  {
    id: 'werkstatt',
    apiId: 'werkstatt',
    glyph: '⑤',
    marginalia: 'WERK.',
    title: 'Werkstatt',
    ipa: '[ˈvɛʁkʃtat]',
    category: 'Recherche',
    definition: 'Was finde ich selbst heraus? Verben nachschlagen und Texte verbessern, Vermutungen prüfen und eine eigene kleine Untersuchung schreiben.',
  },
]

/** Einstieg für alle, die gerade erst Deutsch lernen. Er hat nur die Stufe DaZ. */
export const EINSTIEG = {
  id: 'erste-wortpaare',
  apiId: 'erste-wortpaare',
  art: 'Einstieg',
  stufe: 'DaZ',
  glyph: 'Aa',
  marginalia: 'DAZ.',
  title: 'Erste Wortpaare',
  ipa: '[ˈeːɐ̯stə ˈvɔʁtˌpaːʁə]',
  category: 'Alltag',
  definition: 'Zwölf Wortpaare für jeden Tag, mit Bildern: Zähne putzen, Pause machen, Platz nehmen. Ansehen, üben und einen eigenen Satz schreiben.',
}

const MATERIAL = {
  id: 'material',
  art: 'Material',
  glyph: '¶',
  marginalia: 'MAT.',
  title: 'Arbeitsblätter',
  ipa: '[ˈaʁbaɪ̯t͡sˌblɛtɐ]',
  category: 'Unterricht',
  definition: 'Fünf Themen zum Ausdrucken, mit Lösungen, Unterrichtsentwürfen und Folien. Die Blätter sind aus der ersten Fassung des Kurses und üben dieselben Inhalte.',
}

const ohneEinstieg = [...KURS_MODULES, MATERIAL]
const mitEinstieg = [EINSTIEG, ...ohneEinstieg]

function KursTab({ loggedIn = false, gesamtausgabe = false, onNavigateToKonto }) {
  const stationId = useCourseStation()
  const station = mitEinstieg.find((m) => m.id === stationId)
  // Alte Links auf archivierte Stationen (#kurs/s1) führen zur Übersicht.
  useEffect(() => { if (stationId && !station) closeCourseStation() }, [stationId, station])
  const [niveau, setNiveau] = useGlobalNiveau()

  // Ebene 2: Station-Detail, sobald ein Stations-Hash gesetzt ist.
  if (station === MATERIAL) {
    return <Material niveau={niveau} onNiveau={setNiveau} gesamtausgabe={gesamtausgabe} onBack={closeCourseStation} onNavigateToKonto={onNavigateToKonto} />
  }
  if (station) {
    return (
      <Lektion
        stationId={stationId}
        glyph={station.art ? null : station.glyph}
        niveau={station.stufe ?? niveau}
        stufe={station.stufe}
        onBack={closeCourseStation}
        loginHinweis={<LoginNotice onNavigateToKonto={onNavigateToKonto} />}
      />
    )
  }

  return <Uebersicht loggedIn={loggedIn} gesamtausgabe={gesamtausgabe} niveau={niveau} setNiveau={setNiveau} />
}

// Eigene Komponente, damit Kartenbeobachter und Scrollposition nach dem Schließen
// einer Station an der neu aufgebauten Liste hängen.
function Uebersicht({ loggedIn, gesamtausgabe, niveau, setNiveau }) {
  const eintraege = niveau === 'DaZ' ? mitEinstieg : ohneEinstieg
  const entriesRef = useRef(null)
  const activeCard = useActiveSnapCard(entriesRef, eintraege.length)
  const { scrollToCard, handleSnapKeyDown } = useSnapCardNav(entriesRef, activeCard)
  useScrollPersist(entriesRef, 'kurs')
  const { show: showSwipeHint, fade: swipeHintFade, onInteract: handleEntriesScroll } = useSwipeHint('kurs')

  // Anm./Manicula („Was ist der Kurs?“) — Einheitlichkeit mit Spielmodi & Klassenraum.
  const [desktopInfoOpen, setDesktopInfoOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  const status = (mod, prog) => {
    if (mod === MATERIAL) return gesamtausgabe ? 'Freigeschaltet.' : 'Teil der Gesamtausgabe.'
    if (!loggedIn) return 'Üben kostenlos mit Konto.'
    if (!summaryReady) return 'Lädt …'
    return prog ? `${prog.done}/${prog.total} geschafft` : 'Bereit.'
  }

  // Wer DaZ wählt, soll den Einstieg sehen, der dann vorn dazukommt.
  const waehleNiveau = (neu) => {
    setNiveau(neu)
    if (neu === 'DaZ' && niveau !== 'DaZ') requestAnimationFrame(() => entriesRef.current?.scrollTo?.(0, 0))
  }

  // Stations-Fortschritt (gelöst/gesamt je Niveau) für die Übersicht. Üben ist
  // frei → für jeden eingeloggten Nutzer laden; best effort (optional).
  const [summary, setSummary] = useState([])
  // Verhindert, dass vor der ersten Antwort überall „Bereit.“ statt der
  // geladenen Fortschrittszahl steht (sichtbares Nachspringen bei Stammnutzern).
  const [summaryReady, setSummaryReady] = useState(false)
  useEffect(() => {
    if (!loggedIn) { setSummary([]); setSummaryReady(true); return undefined }
    let cancelled = false
    const controller = new AbortController()
    setSummaryReady(false)
    ;(async () => {
      try {
        const json = await apiGet(`${API}/course/progress`, { signal: controller.signal })
        if (!cancelled) setSummary(json.summary ?? [])
      } catch { /* Fortschrittsanzeige optional */ }
      finally { if (!cancelled) setSummaryReady(true) }
    })()
    return () => { cancelled = true; controller.abort() }
  }, [loggedIn])

  const progressFor = useCallback(
    (apiId, stufe) => (loggedIn && summary.find((s) => s.stationId === apiId && s.level === stufe && s.attempted > 0 && s.total > 0)) || null,
    [loggedIn, summary],
  )

  return (
    <div className="test-page kurs-tab">
      <div className="test-wrapper">
        <TabHeader
          extraRight={
            <NiveauSelect
              niveau={niveau}
              onChange={waehleNiveau}
              className="niveau-select--compact"
              ariaLabel="Differenzierungsstufe wählen – gilt für alle Stationen"
            />
          }
        />

        <nav className="test-raster" aria-label="Kurs-Übersicht">
          <span className="test-raster-label" aria-hidden="true">Kurs</span>
          <div className="test-raster-words">
            <span className="test-raster-word">Didaktischer Lernpfad</span>
          </div>
          <div className="test-raster-end">
            <NiveauSelect
              niveau={niveau}
              onChange={waehleNiveau}
              className="niveau-select--folio"
              ariaLabel="Differenzierungsstufe wählen – gilt für alle Stationen"
            />
          </div>
        </nav>

        <div className="test-rule--double" role="separator" aria-hidden="true" />

        <main>
          <ol className="test-entries" aria-label="Kurs-Module" ref={entriesRef} onKeyDown={handleSnapKeyDown} onScroll={handleEntriesScroll}>

            {eintraege.map((mod, idx) => {
              const isFirst = idx === 0 // Schmuck-Initiale wie auf der Spielmodi-Startseite
              const istMaterial = mod === MATERIAL
              const prog = istMaterial ? null : progressFor(mod.apiId, mod.stufe ?? lektionsStufe(niveau))
              return (
                <li key={mod.id} className={`test-entry${isFirst ? ' test-drop-cap' : ''}`}>
                  <div className="test-entry-number" aria-hidden="true">
                    <span className="test-entry-num-glyph">{mod.glyph}</span>
                    <span className="test-entry-marginalia">{mod.marginalia}</span>
                  </div>
                  <div className="test-entry-body">
                    <div className="test-entry-head">
                      {isFirst ? (
                        <>
                          <span className="test-dropcap-k" aria-hidden="true">{mod.title.charAt(0)}</span>
                          <h2 className="test-headword" aria-label={mod.title}>{mod.title.slice(1)}</h2>
                        </>
                      ) : (
                        <h2 className="test-headword">{mod.title}</h2>
                      )}
                      <span className="test-ipa" aria-label={`Aussprache: ${mod.ipa}`}>{mod.ipa}</span>
                    </div>
                    <div className="test-entry-grammar" aria-hidden="true">
                      <span className="test-pos">{mod.art ?? 'Station'}</span>
                      <span className="test-pos-rule" />
                      <span className="test-entry-category">{mod.category}</span>
                    </div>
                    <p className="test-definition">{mod.definition}</p>

                    <div className="test-entry-footer">
                      <span className="test-status">
                        {status(mod, prog)}
                      </span>
                      {/* Auch ohne Login öffnen: Die Station zeigt dann selbst den
                          Anmelde-Hinweis, genau wie beim Einstieg per Link. */}
                      <button
                        type="button"
                        className="test-cta"
                        onClick={() => openCourseStation(mod.id)}
                      >
                        {istMaterial ? 'Ansehen' : !loggedIn ? 'Anmelden' : prog ? 'Weiter' : 'Zur Aufgabe'}
                        <span className="test-cta-arrow" aria-hidden="true">›</span>
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}

          </ol>

          {/* ── Anmerkung: nur Desktop (mobil via ☞ Bottom Sheet) ── */}
          <section className="test-footnote desktop-footnote" aria-label="Anmerkung: Was ist der Kurs?">
            <button
              className="test-footnote-toggle"
              type="button"
              onClick={() => setDesktopInfoOpen(v => !v)}
              aria-expanded={desktopInfoOpen}
              aria-controls="desktop-kurs-note"
            >
              <span className="test-footnote-label" aria-hidden="true">Anm.</span>
              <span className="test-footnote-title">Was ist der Kurs? Und die Differenzierungsstufen?</span>
              <span className="test-footnote-chevron" aria-hidden="true">▾</span>
            </button>
            <div
              id="desktop-kurs-note"
              className={`test-footnote-body${desktopInfoOpen ? ' open' : ''}`}
              role="region"
            >
              <KursNote footnotesClass="test-footnote-footnotes" loggedIn={loggedIn} />
            </div>
          </section>

          {/* ── Vertikale Badge-Navigation (nur mobil) ───────── */}
          <nav className="snap-nav" aria-label="Kurs-Navigation">
            <div className="snap-nav-games">
              {eintraege.map((mod, i) => (
                <button
                  key={mod.id}
                  className={`snap-nav-btn${activeCard === i ? ' snap-nav-btn--active' : ''}`}
                  aria-label={`${mod.art ?? `Station ${KURS_MODULES.indexOf(mod) + 1}`}: ${mod.title}`}
                  aria-current={activeCard === i ? 'true' : undefined}
                  onClick={() => scrollToCard(i)}
                >{mod.glyph}</button>
              ))}
            </div>
            <button
              className="snap-nav-info"
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="Was ist der Kurs? – Erklärung öffnen"
            >☞</button>
          </nav>
        </main>

        {/* Desktop-Kolophon (Footer) — wie auf der Spielmodi-Startseite. */}
        <Colophon />
      </div>

      {/* ── Mobiler Bedienhinweis (einmal pro Sitzung) ──────────── */}
      {showSwipeHint && (
        <p
          className={`swipe-hint${swipeHintFade ? ' swipe-hint--fade' : ''}`}
          aria-hidden="true"
        >
          <span className="swipe-hint__glyph">↕</span> Weitere Stationen wischen
          {' · '}
          <span className="swipe-hint__glyph">☞</span> mehr dazu
        </p>
      )}

      {/* ── Info Bottom Sheet (mobil) ───────────────────────── */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} aria-label="Was ist der Kurs?">
        <Sheet.Header />
        <div className="info-sheet-header">
          <span className="info-sheet-label" aria-hidden="true">Anm.</span>
          <h2 className="info-sheet-title">Was ist der Kurs?</h2>
          <button className="info-sheet-close" type="button" onClick={() => setSheetOpen(false)} aria-label="Schließen">✕</button>
        </div>
        <Sheet.Body>
          <div className="info-sheet-body">
            <KursNote footnotesClass="info-sheet-footnotes" loggedIn={loggedIn} />
          </div>
        </Sheet.Body>
      </Sheet>
    </div>
  )
}

export default memo(KursTab)
