// Kursstation in der neuen Bauart: Sehen, Entdecken, Üben, Anwenden.
//
// Anders als StationDetail.jsx gibt es hier zwei Versuche je Aufgabe, keine
// Sperre, und was zweimal nicht klappt, kommt am Ende noch einmal. Der Inhalt
// kommt vom Server (/course/stations/:id/lektion), gemischt und ausgewertet
// wird in logik.js. Ergebnisse laufen über dieselbe Route wie im alten Kurs.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { API } from '../../../config'
import { ApiError, apiGet } from '../../../api/client'
import { useUnterseite } from '../../../hooks/useUnterseite'
import { apiFetch } from '../../../utils/apiFetch'
import { NIVEAU_LABELS } from '../useGlobalNiveau'
import Aufgabe from './Aufgabe'
import { Bilderseite } from './Bilder'
import PaarKarte from './PaarKarte'
import { Anteile, Bauplan, Beleg, Formel, HilfeKontext, Pfeil, Protokoll, Skala, Text, erklaerung } from './Bausteine'
import { antworte, fertigAus, gehe, leer, neuerLauf, offen, pruefeLauf, schreibt, schritteVon, wiederhole, zuSchritt } from './logik'
import '../../../styles/lektion.css'

/** DaZ ist in ① bis ⑤ keine eigene Stufe, sondern Sek I mit Hilfe. */
export const lektionsStufe = (niveau) => (niveau === 'DaZ' ? 'SekI' : niveau)

const HILFE_KEY = 'kurs:daz-hilfe'
function gemerkteHilfe() {
  try { return localStorage.getItem(HILFE_KEY) === '1' } catch { return false }
}

export default function Lektion({ stationId, glyph, niveau, stufe = lektionsStufe(niveau), onBack, loginHinweis }) {
  useUnterseite(onBack)
  const [zustand, setZustand] = useState('laedt') // laedt | bereit | anmelden | fehler
  const [versuch, setVersuch] = useState(0)
  const [inhalt, setInhalt] = useState(null)
  const [ergebnisse, setErgebnisse] = useState([])

  useEffect(() => {
    let abgebrochen = false
    const controller = new AbortController()
    const { signal } = controller
    const basis = `${API}/course/stations/${stationId}`
    setZustand('laedt')
    Promise.all([
      apiGet(`${basis}/lektion?level=${stufe}`, { signal }),
      // Ohne gespeicherten Stand bleibt die Station spielbar.
      apiGet(`${basis}/results?level=${stufe}`, { signal }).catch(() => ({ results: [] })),
    ]).then(([lektion, stand]) => {
      if (abgebrochen) return
      setInhalt(lektion)
      setErgebnisse(stand.results ?? [])
      setZustand('bereit')
    }).catch((err) => {
      if (abgebrochen) return
      setZustand(err instanceof ApiError && err.status === 401 ? 'anmelden' : 'fehler')
    })
    return () => { abgebrochen = true; controller.abort() }
  }, [stationId, stufe, versuch])

  return (
    <div className="test-page course-page">
      <div className="test-wrapper">
        <div className="course-detail lektion">
          {zustand === 'bereit'
            ? <Ablauf key={`${stationId}-${stufe}`} glyph={glyph} inhalt={inhalt} ergebnisse={ergebnisse} niveau={niveau} stufe={stufe} onBack={onBack} />
            : (
              <>
                <Kopf onBack={onBack} />
                {zustand === 'laedt' && <p className="course-muted">Lädt …</p>}
                {zustand === 'anmelden' && loginHinweis}
                {zustand === 'fehler' && (
                  <p className="course-detail-error" role="alert">
                    Station konnte nicht geladen werden.
                    <button type="button" className="course-detail-error-retry" onClick={() => setVersuch((v) => v + 1)}>Erneut versuchen</button>
                  </p>
                )}
              </>
            )}
        </div>
      </div>
    </div>
  )
}

function Kopf({ onBack, glyph, station, geschafft, gesamt }) {
  return (
    <header className="course-topbar">
      <button type="button" className="back-btn" onClick={onBack} aria-label="Zurück zum Lernpfad">
        <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true"><path d="M8.5 1L1.5 8L8.5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {station && (
        <>
          <h2 className="course-topbar-title">
            {glyph && <span className="course-topbar-glyph" aria-hidden="true">{glyph}</span>}
            {station.title}
          </h2>
          <span className="course-topbar-progress" aria-label={`${geschafft} von ${gesamt} Aufgaben geschafft`}>{geschafft}/{gesamt}</span>
        </>
      )}
    </header>
  )
}

function Ablauf({ glyph, inhalt, ergebnisse, niveau, stufe, onBack }) {
  const { station, aufgaben, glossar, sehen, merksatz, partner, nachschlagen } = inhalt
  const [lauf, setLauf] = useState(() => neuerLauf(aufgaben, fertigAus(ergebnisse)))
  const [hilfe, setHilfe] = useState(() => niveau === 'DaZ' || gemerkteHilfe())
  const [wort, setWort] = useState(null)
  const [ungespeichert, setUngespeichert] = useState(false)

  const koerper = useRef(null)
  const titel = useRef(null)
  const rueck = useRef(null)

  const seite = lauf.folge[lauf.pos]
  const t = lauf.stand[seite.id] ?? null
  const zeigen = lauf.stand[seite.zu]?.x
  const geschafft = aufgaben.filter((x) => lauf.fertig[x.id]).length

  // Neue Seite: nach oben und den Fokus auf die Überschrift. Auch beim ersten
  // Öffnen, denn die Station wird nur auf Wunsch geladen.
  useEffect(() => {
    setWort(null)
    koerper.current?.scrollTo?.(0, 0)
    window.scrollTo?.(0, 0)
    titel.current?.focus({ preventScroll: true })
  }, [lauf.pos])

  // Rückmeldung in den Blick holen, sobald geprüft wurde.
  const geprueft = t ? `${t.st}${t.v}${t.msg?.art ?? ''}` : ''
  useEffect(() => {
    if (t && (t.msg || !offen(t))) rueck.current?.scrollIntoView?.({ block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur nach dem Prüfen, nicht beim Blättern
  }, [geprueft])

  const speichere = useCallback(async (id, correct) => {
    try {
      const res = await apiFetch(`${API}/course/stations/${station.id}/tasks/${encodeURIComponent(id)}/result`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: stufe, correct }),
      })
      setUngespeichert(!res.ok)
    } catch {
      setUngespeichert(true)
    }
  }, [station.id, stufe])

  const pruefen = () => {
    if (!t || !offen(t) || leer(t.x, t.a)) return
    const { lauf: neu, melden } = pruefeLauf(lauf, seite.id)
    setLauf(neu)
    if (melden !== undefined) speichere(seite.id, melden)
  }
  const weiter = () => setLauf((l) => gehe(l, aufgaben, l.pos + 1))
  const zurueck = () => setLauf((l) => (l.pos ? gehe(l, aufgaben, l.pos - 1) : { ...l, sehen: l.sehen - 1 }))
  const nochmal = (ids) => setLauf((l) => wiederhole(l, aufgaben, ids))
  const schalteHilfe = () => {
    setWort(null)
    setHilfe(!hilfe)
    try { localStorage.setItem(HILFE_KEY, hilfe ? '0' : '1') } catch { /* Speicher blockiert – gilt dann nur jetzt */ }
  }

  const hilfeWert = useMemo(() => ({ hilfe, glossar, onWort: (w) => setWort((alt) => (alt === w ? null : w)) }), [hilfe, glossar])

  const schritt = seite.id === 'sehen' ? 'Sehen' : (t?.x ?? zeigen)?.schritt
  const gruppe = t ? aufgaben.filter((x) => x.schritt === schritt) : []
  const marke = seite.id === 'ende' ? NIVEAU_LABELS[stufe]
    : seite.runde ? 'Noch einmal'
      : gruppe.length > 1 ? `${schritt} ${gruppe.findIndex((x) => x.id === seite.id) + 1} von ${gruppe.length}`
        : schritt

  let aktion
  if (seite.id === 'sehen') {
    aktion = lauf.sehen < sehen.punkte.length
      ? { text: sehen.naechstes, tun: () => setLauf((l) => ({ ...l, sehen: l.sehen + 1 })) }
      : { text: 'Entdecken', tun: weiter }
  } else if (zeigen) {
    aktion = { text: 'Üben', tun: weiter }
  } else if (seite.id === 'ende') {
    aktion = geschafft < aufgaben.length
      ? { text: 'Offene üben', tun: () => nochmal(aufgaben.filter((x) => !lauf.fertig[x.id]).map((x) => x.id)) }
      : { text: 'Zur Kursübersicht', tun: onBack }
  } else if (offen(t)) {
    aktion = { text: schreibt(t.x) ? 'Vergleichen' : 'Prüfen', tun: pruefen, aus: leer(t.x, t.a) }
  } else {
    aktion = { text: 'Weiter', tun: weiter }
  }

  return (
    <HilfeKontext.Provider value={hilfeWert}>
      <Kopf onBack={onBack} glyph={glyph} station={station} geschafft={geschafft} gesamt={aufgaben.length} />
      <p className="lek-unterzeile">{station.unterzeile} <span>{NIVEAU_LABELS[stufe]}</span></p>
      <nav className="lek-schritte" aria-label="Schritte der Station">
        {schritteVon(aufgaben).map((s) => {
          const g = aufgaben.filter((x) => x.schritt === s)
          return (
            <button key={s} type="button" aria-current={s === schritt ? 'step' : undefined} onClick={() => setLauf((l) => zuSchritt(l, aufgaben, s))}>
              {s}
              {g.length > 1 && <small> {g.filter((x) => lauf.fertig[x.id]).length}/{g.length}</small>}
            </button>
          )
        })}
      </nav>

      <div className="lek-koerper" ref={koerper}>
        <div className="lek-marke">
          <span>{marke}</span>
          {/* Der Einstieg ist selbst für DaZ gemacht, dort bleibt die Hilfe an. */}
          {stufe !== 'DaZ' && <button type="button" className="lek-schalter" role="switch" aria-checked={hilfe} onClick={schalteHilfe}>DaZ-Hilfe<i aria-hidden="true" /></button>}
        </div>

        {seite.id === 'sehen' && <Sehen sehen={sehen} merksatz={merksatz} gezeigt={lauf.sehen} titelRef={titel} />}
        {zeigen && <Bilderseite zeigen={zeigen.zeigen} titelRef={titel} />}
        {seite.id === 'ende' && <Ende inhalt={inhalt} fertig={lauf.fertig} geschafft={geschafft} titelRef={titel} onNochmal={(id) => nochmal([id])} />}
        {t && (
          <>
            <h3 className="lek-frage" ref={titel} tabIndex={-1}><Text>{t.x.frage}</Text></h3>
            <Aufgabe
              key={`${seite.id}-${lauf.pos}`}
              t={t}
              partner={partner}
              werk={nachschlagen}
              letzteRunde={!!lauf.runde}
              rueckRef={rueck}
              onAntwort={(a) => setLauf((l) => antworte(l, seite.id, a))}
              onPruefen={pruefen}
            />
          </>
        )}
        {ungespeichert && <p className="lek-klein" role="status">Dein letztes Ergebnis konnte nicht gespeichert werden. Du kannst trotzdem weiterüben.</p>}
      </div>

      {wort && hilfe && (
        <div className="lek-erklaerung" role="status">
          <span>{erklaerung(glossar, wort)}</span>
          <button type="button" onClick={() => setWort(null)}>Schließen</button>
        </div>
      )}
      <footer className="lek-fuss">
        {(lauf.pos > 0 || lauf.sehen > 1) && <button type="button" className="lek-leise" onClick={zurueck}><span aria-hidden="true">‹ </span>Zurück</button>}
        {t && offen(t) && <button type="button" className="lek-leise" onClick={weiter}>Überspringen</button>}
        <button type="button" className="lek-cta" disabled={aktion.aus} onClick={aktion.tun}>{aktion.text}<Pfeil /></button>
      </footer>
    </HilfeKontext.Provider>
  )
}

const Merksatz = ({ children }) => <p className="lek-merk"><small>Merksatz</small>{children}</p>

function Sehen({ sehen, merksatz, gezeigt, titelRef }) {
  const { hilfe } = useContext(HilfeKontext)
  const p = sehen.punkte[gezeigt - 1]
  const erklaert = useRef(null)
  // Das Bild darüber wächst mit: Die neue Erklärung darf nicht unter dem Rand landen.
  useEffect(() => {
    if (gezeigt > 1) erklaert.current?.scrollIntoView?.({ block: 'nearest' })
  }, [gezeigt])
  const bisher = sehen.punkte.slice(0, gezeigt)
  const sichtbar = bisher.map((q) => q.w)
  return (
    <>
      <h3 className="lek-stichwort" ref={titelRef} tabIndex={-1}><Text>{sehen.stichwort}</Text><span>, {sehen.artikel}</span></h3>
      <p className="lek-frage"><Text>{sehen.einstieg}</Text></p>
      {sehen.karte && <PaarKarte karte={sehen.karte} punkte={sehen.karte.p.filter((q) => sichtbar.includes(q.w))} gewaehlt={[p.w]} neu={p.w} />}
      {sehen.skala && <Skala proben={sehen.skala} punkte={bisher} neu={p.w} />}
      {sehen.bauplan && <Bauplan plan={sehen.bauplan} punkte={bisher} neu={p.w} />}
      {sehen.anteile && <Anteile anteile={sehen.anteile} punkte={bisher} gesamt={sehen.punkte} neu={p.w} />}
      {sehen.protokoll && <Protokoll punkte={bisher} neu={p.w} />}
      <div className="lek-stapel" aria-live="polite" ref={erklaert}>
        <p><b><Text>{`~${p.w}~`}</Text>: {p.titel}.</b> <Text>{p.text}</Text></p>
        <Beleg beleg={hilfe && p.leicht ? p.leicht : p.b} />
      </div>
      {gezeigt === sehen.punkte.length && (
        <>
          {sehen.zusatz === 'formel'
            ? <div><p>So wird der logDice berechnet. f(x, y) ist die gemeinsame Frequenz, f(x) und f(y) sind die Einzelfrequenzen:</p><Formel /></div>
            : <p><Text>{sehen.zusatz}</Text></p>}
          <Merksatz>{merksatz}</Merksatz>
        </>
      )}
    </>
  )
}

function Ende({ inhalt, fertig, geschafft, titelRef, onNochmal }) {
  const { aufgaben, merksatz, quelle } = inhalt
  const alle = geschafft === aufgaben.length
  return (
    <>
      <h3 className="lek-stichwort lek-stichwort--klein" ref={titelRef} tabIndex={-1}>
        {alle ? 'Station geschafft' : `${geschafft} von ${aufgaben.length} Aufgaben geschafft`}
      </h3>
      <p>
        {alle
          ? 'Alles ist gelöst oder bearbeitet. Wenn du eine Aufgabe noch einmal üben willst, tippe sie an.'
          : 'Offene Aufgaben kannst du jederzeit nachholen. Du darfst jede so oft wiederholen, wie du willst.'}
      </p>
      <Merksatz>{merksatz}</Merksatz>
      <ul className="lek-liste">
        {aufgaben.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => onNochmal(x.id)}>
              <span>{x.kurz}</span>
              <em className={fertig[x.id] ? '' : 'ist-offen'}>{fertig[x.id] ?? 'noch üben'}</em>
            </button>
          </li>
        ))}
      </ul>
      <p className="lek-quelle">{quelle}</p>
    </>
  )
}
