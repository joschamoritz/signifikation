import { useState } from 'react'
import { API } from '../config'
import { getMedal } from '../utils/gameLogic'
import { lsGet, lsParse } from '../utils/storage'
import BelegePanel from './BelegePanel'
import Sheet from './ui/Sheet'
import WeiterLeiste from './WeiterLeiste'
import Vergleich from './Vergleich'
import { weiterAktionen } from '../utils/weiterAktionen'

export function computeScore(zoneA, zoneB, zuordnungMap) {
  return [...zoneA, ...zoneB].filter(w =>
    (zoneA.includes(w) && zuordnungMap[w] === 'A') ||
    (zoneB.includes(w) && zuordnungMap[w] === 'B')
  ).length
}

/** Ergebnisansicht (nach Spielen oder beim Revisit) */
export default function WzResultsView({ data, zoneA, zoneB, onBack, onHome, weiter = null, vergleich = null, ipaA, ipaB }) {
  const zuordnungMap = Object.fromEntries(data.kollokatoren.map(k => [k.wort, k.zuordnung]))
  const score  = computeScore(zoneA, zoneB, zuordnungMap)
  const medal  = getMedal(score, 10)
  const wzHistory = lsParse(lsGet('sig_wz_history'), []).slice(0, 14).reverse()

  const [openBeleg,     setOpenBeleg]     = useState(null)
  const [belegeCache,   setBelegeCache]   = useState({})
  const [belegeLoading, setBelegeLoading] = useState(false)
  async function loadWZBeleg(word) {
    if (openBeleg === word) { setOpenBeleg(null); return }
    if (belegeCache[word] !== undefined) { setOpenBeleg(word); return }
    setOpenBeleg(word)
    setBelegeLoading(true)
    const lemma = zuordnungMap[word] === 'A' ? data.wortA : data.wortB
    try {
      const params = new URLSearchParams({ collocate: word, lemma, rel: '' })
      const r = await fetch(`${API}/belege?${params}`)
      const d = await r.json()
      setBelegeCache(prev => ({ ...prev, [word]: Array.isArray(d) ? d : [] }))
    } catch {
      setBelegeCache(prev => ({ ...prev, [word]: [] }))
    } finally {
      setBelegeLoading(false)
    }
  }

  const activeLemma = openBeleg
    ? (zuordnungMap[openBeleg] === 'A' ? data.wortA : data.wortB)
    : null

  return (
    <div className="screen wz-screen wz-screen--results">
      <button className="back-btn" type="button" onClick={onBack} aria-label="Zurück zur Startseite"><svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true"><path d="M8.5 1L1.5 8L8.5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
      <header className="wz-header">
        <span className="wz-badge">Wort-Zwilling</span>
        <div className="wz-dict-pair">
          <div className="dict-entry-header">
            <h1 className="wz-title">{data.wortA}</h1>
            <div className="dict-entry-meta">
              {ipaA && <span className="lautschrift">[{ipaA}]</span>}
              {data.pos && <span className="dict-entry-wortart">{data.pos}</span>}
            </div>
            {(ipaA || data.pos) && <hr className="dict-entry-rule" aria-hidden="true" />}
          </div>
          <span className="wz-dict-vs" aria-hidden="true">·</span>
          <div className="dict-entry-header">
            <h1 className="wz-title">{data.wortB}</h1>
            <div className="dict-entry-meta">
              {ipaB && <span className="lautschrift">[{ipaB}]</span>}
              {data.pos && <span className="dict-entry-wortart">{data.pos}</span>}
            </div>
            {(ipaB || data.pos) && <hr className="dict-entry-rule" aria-hidden="true" />}
          </div>
        </div>
      </header>

      {/* Score-Banner direkt unter Header (kompakt) */}
      <div className="wz-result-banner wz-result-banner--top">
        <span className="wz-result-medal" aria-hidden="true">{medal.emoji}</span>
        <div>
          <p className="wz-result-score">{score} / 10 richtig</p>
          <p className="wz-result-label">{medal.label}</p>
          <Vergleich vergleich={vergleich} score={score} />
        </div>
      </div>

      <p className="wz-beleg-hint">Tippe auf eine Kollokation, um Beispielsätze aus dem Korpus zu sehen.</p>

      {/* Scrollbarer Mittelteil */}
      <div className="wz-result-scroll">
        <div className="wz-zones">
          {[['A', data.wortA, zoneA], ['B', data.wortB, zoneB]].map(([z, label, zone]) => (
            <div key={z} className="wz-zone wz-zone--result">
              <div className="wz-zone-label">{label}</div>
              <div className="wz-zone-chips">
                {zone.map(w => {
                  const correct = zuordnungMap[w] === z
                  return (
                    <button
                      key={w}
                      className={`wz-chip wz-chip--${correct ? 'correct' : 'wrong'}${openBeleg === w ? ' wz-chip--beleg-active' : ''}`}
                      onClick={() => loadWZBeleg(w)}
                      title="Belege anzeigen"
                      // Das ✓/✗ daneben steht auf aria-hidden, und ein
                      // aria-label ersetzt den Inhalt — ohne den Zusatz erfuhren
                      // VoiceOver-Nutzende ihr Ergebnis ueberhaupt nicht.
                      // Muster wie in Quiz.jsx (STATE_LABEL im Label).
                      aria-label={`${w} – ${correct ? 'richtig' : 'falsch'} zugeordnet, Belege anzeigen`}
                      aria-pressed={openBeleg === w}
                    >
                      <span>{w}</span>
                      <span className="wz-chip-icon" aria-hidden="true">{correct ? '✓' : '✗'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {wzHistory.length > 0 && (
          <div className="history-strip">
            <span className="history-label">Dein Verlauf · Wort-Zwilling</span>
            <div className="history-emojis" role="list" aria-label="Verlauf Wort-Zwilling">
              {wzHistory.map((h, i) => (
                <span key={i} role="listitem" className="history-emoji"
                      title={`${h.date}: ${h.medal}`} aria-label={`${h.date}: ${h.medal}`}>
                  {h.emoji}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Weiter-Leiste: schwebt wie die Tab-Leiste über dem Inhalt */}
      <WeiterLeiste onHome={onHome ?? onBack} actions={weiterAktionen(weiter)} />

      {/* Belege als Bottom-Sheet */}
      <Sheet
        open={!!openBeleg}
        onClose={() => setOpenBeleg(null)}
        aria-label={openBeleg ? `Belege für ${activeLemma} und ${openBeleg}` : 'Belege'}
      >
        <Sheet.Header />
        <Sheet.Body>
          {openBeleg && (
            <BelegePanel
              lemma={activeLemma}
              collocate={openBeleg}
              data={belegeCache[openBeleg]}
              loading={belegeLoading}
            />
          )}
        </Sheet.Body>
      </Sheet>
    </div>
  )
}
