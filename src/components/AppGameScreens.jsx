import { lazy, Suspense, useCallback, useMemo } from 'react'
import LemmaSelection from './LemmaSelection'
import WortZwillingSelection from './WortZwillingSelection'
import ZeitenwendeSelection from './ZeitenwendeSelection'
import LueckenfuellerSelection from './LueckenfuellerSelection'
import { useEdgeSwipeBack } from '../hooks/useEdgeSwipeBack'
import { naechstesLemma, naechsterModus } from '../utils/weiterAktionen'
// Quiz ist groß und wird erst nach Lemma-Wahl gebraucht.
// BelegePanel mit logDice-Sortierung wird automatisch mit-lazy-geladen.
const Quiz = lazy(() => import('./Quiz'))

function ScreenFallback() {
  return (
    <div className="screen" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <p style={{ color: 'var(--muted)' }}>Lade …</p>
    </div>
  )
}

export default function AppGameScreens({
  phase,
  thema,
  themaKurz,
  themaQuelle,
  lemmata,
  playedIds,
  serverDatum,
  customLemmaQuota,
  onCustomPlay,
  onShowPremium,
  customGame,
  onExitCustomGame,
  handleLemmaSelect,
  handleViewResult,
  onBackToHome,
  selectedLemma,
  handleRoundComplete,
  onBackToSelection,
  savedSelected,
  handleRestart,
  wortzwilling,
  onWortzwillingBack,
  onWortzwillingSelectionBack,
  onWortzwillingPlay,
  onWortzwillingViewResult,
  handleWZFinish,
  wzViewOnly,
  wzPlayed,
  WortZwilling,
  zeitenwende,
  onZeitenwendeBack,
  onZeitenwendeSelectionBack,
  onZeitenwendePlay,
  onZeitenwendeViewResult,
  handleZeitenwendeFinish,
  zwViewOnly,
  zwPlayed,
  zwProgress,
  Zeitenwende,
  lueckenfuellerLemma,
  onLueckenfuellerSelectionBack,
  onLueckenfuellerPlay,
  onLueckenfuellerViewResult,
  onLueckenfuellerBack,
  handleLFFinish,
  lfViewOnly,
  lfPlayed,
  lfProgress,
  Lueckenfueller,
  // Spezialwoche
  spezialwoche,
  swWzPlayed,
  swZwPlayed,
  swLfPlayed,
  handleSwWZFinish,
  handleSwZeitenwendeFinish,
  handleSwLFFinish,
  swWzViewOnly,
  swZwViewOnly,
  swLfViewOnly,
  onSwWzPlay,
  onSwZwPlay,
  onSwLfPlay,
  onViewSwWz,
  onViewSwZw,
  onViewSwLf,
  onSwBack,
  // Weiter-Leiste
  onGoToPhase,
  onCustomLemmaOpen,
  selectionOpenCustom = false,
}) {
  const swipeBackHandler = useMemo(() => {
    switch (phase) {
      case 'selection': return onBackToHome
      case 'wortzwilling-selection': return onWortzwillingSelectionBack
      case 'zeitenwende-selection': return onZeitenwendeSelectionBack
      case 'lueckenfueller-selection': return onLueckenfuellerSelectionBack
      case 'quiz': return onBackToSelection
      case 'custom-play': return onExitCustomGame
      case 'wortzwilling': return onWortzwillingBack
      case 'zeitenwende': return onZeitenwendeBack
      case 'lueckenfueller': return onLueckenfuellerBack
      case 'sw-wz':
      case 'sw-zeitenwende':
      case 'sw-lf':
        return onSwBack
      default: return null
    }
  }, [
    phase,
    onBackToHome,
    onBackToSelection,
    onWortzwillingBack,
    onWortzwillingSelectionBack,
    onZeitenwendeBack,
    onZeitenwendeSelectionBack,
    onLueckenfuellerBack,
    onLueckenfuellerSelectionBack,
    onSwBack,
    onExitCustomGame,
  ])

  useEdgeSwipeBack(swipeBackHandler, { enabled: Boolean(swipeBackHandler) })

  // ── Weiter-Leiste am Ende einer Runde (Kollokationen, Wort-Zwilling) ──
  // Nächstes offenes Wort/Paar im selben Modus, sonst eigenes Wort/Paar +
  // nächster offener Spielmodus (Startseiten-Reihenfolge, zyklisch).
  const naechsterModusFuer = useCallback((currentKey) => {
    const kollAllePlayed = (lemmata?.length ?? 0) > 0 && lemmata.every((l) => playedIds.includes(l.id))
    const mode = naechsterModus([
      { key: 'kollokationen', label: 'Kollokationen', phase: 'selection', available: (lemmata?.length ?? 0) > 0, played: kollAllePlayed },
      { key: 'wortzwilling', label: 'Wort-Zwilling', phase: 'wortzwilling-selection', available: !!wortzwilling, played: !!wzPlayed },
      { key: 'zeitenwende', label: 'Zeitenwende', phase: 'zeitenwende-selection', available: !!zeitenwende, played: !!zwPlayed },
      { key: 'lueckenfueller', label: 'Lückenfüller', phase: 'lueckenfueller-selection', available: !!lueckenfuellerLemma?.lueckenfueller, played: !!lfPlayed },
    ], currentKey)
    return mode && onGoToPhase ? { label: mode.label, onPlay: () => onGoToPhase(mode.phase) } : null
  }, [lemmata, playedIds, wortzwilling, wzPlayed, zeitenwende, zwPlayed, lueckenfuellerLemma, lfPlayed, onGoToPhase])

  const weiter = useMemo(() => {
    if (phase !== 'quiz' || !selectedLemma) return null
    const lemma = naechstesLemma({
      lemmata: lemmata ?? [],
      spezialLemma: spezialwoche?.lemma ?? null,
      playedIds,
      currentId: selectedLemma.id,
    })
    return {
      next: lemma ? { overline: 'Nächstes Wort', label: lemma.lemma, onPlay: () => handleLemmaSelect(lemma) } : null,
      mode: naechsterModusFuer('kollokationen'),
      onCustom: onCustomLemmaOpen ? () => onCustomLemmaOpen('selection') : null,
      customLabel: 'Eigenes Wort',
      isCustom: !!selectedLemma.isCustom,
    }
  }, [phase, selectedLemma, lemmata, spezialwoche, playedIds, handleLemmaSelect, naechsterModusFuer, onCustomLemmaOpen])

  // Wort-Zwilling: das andere Paar des Tages (Tagespaar ↔ Wort der Woche),
  // solange es offen ist; danach eigenes Paar + nächster Modus.
  const weiterWz = useMemo(() => {
    const quelle = phase === 'wortzwilling' ? 'tag'
      : phase === 'sw-wz' ? 'woche'
      : phase === 'custom-play' && customGame?.mode === 'wortzwilling' ? 'eigen'
      : null
    if (!quelle) return null
    const paar = (d) => `${d.wortA} · ${d.wortB}`
    const swWz = spezialwoche?.wortzwilling ?? null
    let next = null
    if (quelle !== 'tag' && wortzwilling && !wzPlayed) {
      next = { overline: 'Nächstes Paar', label: paar(wortzwilling), onPlay: onWortzwillingPlay }
    } else if (quelle !== 'woche' && swWz && !swWzPlayed) {
      next = { overline: 'Wort der Woche', label: paar(swWz), onPlay: onSwWzPlay }
    }
    return {
      next,
      mode: naechsterModusFuer('wortzwilling'),
      onCustom: onCustomLemmaOpen ? () => onCustomLemmaOpen('wortzwilling-selection') : null,
      customLabel: 'Eigenes Paar',
      isCustom: quelle === 'eigen',
    }
  }, [phase, customGame, spezialwoche, wortzwilling, wzPlayed, swWzPlayed, onWortzwillingPlay, onSwWzPlay, naechsterModusFuer, onCustomLemmaOpen])

  return (
    <>
      {phase === 'selection' && lemmata && (
        <LemmaSelection
          lemmata={lemmata}
          thema={thema}
          themaKurz={themaKurz}
          themaQuelle={themaQuelle}
          playedIds={playedIds}
          onSelect={handleLemmaSelect}
          onViewResult={handleViewResult}
          onBack={onBackToHome}
          spezialLemma={spezialwoche?.lemma ?? null}
          spezialwoche={spezialwoche}
          customLemma={customLemmaQuota}
          onCustomPlay={onCustomPlay}
          onShowPremium={onShowPremium}
          openCustom={selectionOpenCustom}
        />
      )}
      {phase === 'wortzwilling-selection' && wortzwilling && (
        <WortZwillingSelection
          data={wortzwilling}
          thema={thema}
          themaKurz={themaKurz}
          themaQuelle={themaQuelle}
          onPlay={onWortzwillingPlay}
          onViewDaily={onWortzwillingViewResult}
          wzPlayed={wzPlayed}
          onBack={onWortzwillingSelectionBack}
          spezialwoche={spezialwoche}
          swWzPlayed={swWzPlayed}
          onPlaySpezial={onSwWzPlay}
          onViewSpezial={onViewSwWz}
          customLemma={customLemmaQuota}
          onCustomPlay={onCustomPlay}
          onShowPremium={onShowPremium}
          openCustom={selectionOpenCustom}
        />
      )}
      {phase === 'zeitenwende-selection' && zeitenwende && (
        <ZeitenwendeSelection
          data={zeitenwende}
          thema={thema}
          themaKurz={themaKurz}
          themaQuelle={themaQuelle}
          onPlay={onZeitenwendePlay}
          onViewDaily={onZeitenwendeViewResult}
          zwPlayed={zwPlayed}
          onBack={onZeitenwendeSelectionBack}
          spezialwoche={spezialwoche}
          swZwPlayed={swZwPlayed}
          onPlaySpezial={onSwZwPlay}
          onViewSpezial={onViewSwZw}
          customLemma={customLemmaQuota}
          onCustomPlay={onCustomPlay}
          onShowPremium={onShowPremium}
        />
      )}
      {phase === 'quiz' && selectedLemma && (
        <Suspense fallback={<ScreenFallback />}>
          <Quiz
            // key: „Nächstes Wort“ bleibt in derselben Phase – ohne neuen
            // Mount trüge das Quiz Auswahl und Auswertung ins nächste Wort.
            key={selectedLemma.id ?? selectedLemma.lemma}
            lemma={selectedLemma}
            weiter={weiter}
            currentRound={0}
            onRoundComplete={handleRoundComplete}
            onBack={onBackToSelection}
            onRestart={handleRestart}
            serverDatum={serverDatum}
            savedResult={savedSelected ? { selected: savedSelected } : null}
          />
        </Suspense>
      )}
      {phase === 'wortzwilling' && wortzwilling && (
        <Suspense fallback={<ScreenFallback />}>
          <WortZwilling
            data={wortzwilling}
            onBack={onWortzwillingBack}
            onFinish={handleWZFinish}
            savedResult={wzViewOnly ? wzPlayed : null}
            weiter={weiterWz}
            onHome={onBackToHome}
          />
        </Suspense>
      )}
      {phase === 'zeitenwende' && zeitenwende && (
        <Suspense fallback={<ScreenFallback />}>
          <Zeitenwende
            data={zeitenwende}
            onBack={onZeitenwendeBack}
            onFinish={handleZeitenwendeFinish}
            savedResult={zwViewOnly ? zwPlayed : null}
            initialProgress={zwViewOnly ? null : zwProgress}
          />
        </Suspense>
      )}
      {phase === 'lueckenfueller-selection' && lueckenfuellerLemma?.lueckenfueller && (
        <LueckenfuellerSelection
          data={lueckenfuellerLemma}
          thema={thema}
          themaKurz={themaKurz}
          themaQuelle={themaQuelle}
          onPlay={onLueckenfuellerPlay}
          onViewDaily={onLueckenfuellerViewResult}
          lfPlayed={lfPlayed}
          onBack={onLueckenfuellerSelectionBack}
          spezialwoche={spezialwoche}
          swLfPlayed={swLfPlayed}
          onPlaySpezial={onSwLfPlay}
          onViewSpezial={onViewSwLf}
          customLemma={customLemmaQuota}
          onCustomPlay={onCustomPlay}
          onShowPremium={onShowPremium}
        />
      )}
      {phase === 'lueckenfueller' && lueckenfuellerLemma?.lueckenfueller && (
        <Suspense fallback={<ScreenFallback />}>
          <Lueckenfueller
            data={lueckenfuellerLemma.lueckenfueller}
            lemmaName={lueckenfuellerLemma.lemma}
            onBack={onLueckenfuellerBack}
            onFinish={handleLFFinish}
            savedResult={lfViewOnly ? lfPlayed : null}
            initialProgress={lfViewOnly ? null : lfProgress}
          />
        </Suspense>
      )}

      {/* ── Eigenes Lemma: isolierter Custom-Spielpfad (reines Üben) ── */}
      {phase === 'custom-play' && customGame?.mode === 'zeitenwende' && (
        <Suspense fallback={<ScreenFallback />}>
          <Zeitenwende
            data={customGame.data}
            onBack={onExitCustomGame}
            onFinish={() => {}}
            savedResult={null}
            initialProgress={null}
          />
        </Suspense>
      )}
      {phase === 'custom-play' && customGame?.mode === 'wortzwilling' && (
        <Suspense fallback={<ScreenFallback />}>
          <WortZwilling
            data={customGame.data}
            onBack={onExitCustomGame}
            onFinish={() => {}}
            savedResult={null}
            weiter={weiterWz}
            onHome={onBackToHome}
          />
        </Suspense>
      )}
      {phase === 'custom-play' && customGame?.mode === 'lueckenfueller' && (
        <Suspense fallback={<ScreenFallback />}>
          <Lueckenfueller
            data={customGame.data.lueckenfueller}
            lemmaName={customGame.data.lemma}
            onBack={onExitCustomGame}
            onFinish={() => {}}
            savedResult={null}
            initialProgress={null}
          />
        </Suspense>
      )}

      {/* ── Spezialwoche: Wort-Zwilling ─────────────────────────── */}
      {phase === 'sw-wz' && spezialwoche?.wortzwilling && (
        <Suspense fallback={<ScreenFallback />}>
          <WortZwilling
            data={spezialwoche.wortzwilling}
            onBack={onSwBack}
            onFinish={handleSwWZFinish}
            savedResult={swWzViewOnly ? swWzPlayed : null}
            weiter={weiterWz}
            onHome={onBackToHome}
          />
        </Suspense>
      )}

      {/* ── Spezialwoche: Zeitenwende ────────────────────────────── */}
      {phase === 'sw-zeitenwende' && spezialwoche?.zeitenwende && (
        <Suspense fallback={<ScreenFallback />}>
          <Zeitenwende
            data={spezialwoche.zeitenwende}
            onBack={onSwBack}
            onFinish={handleSwZeitenwendeFinish}
            savedResult={swZwViewOnly ? swZwPlayed : null}
            initialProgress={null}
          />
        </Suspense>
      )}

      {/* ── Spezialwoche: Lückenfüller ───────────────────────────── */}
      {phase === 'sw-lf' && spezialwoche?.lueckenfuellerLemma?.lueckenfueller && (
        <Suspense fallback={<ScreenFallback />}>
          <Lueckenfueller
            data={spezialwoche.lueckenfuellerLemma.lueckenfueller}
            lemmaName={spezialwoche.lueckenfuellerLemma.lemma}
            onBack={onSwBack}
            onFinish={handleSwLFFinish}
            savedResult={swLfViewOnly ? swLfPlayed : null}
            initialProgress={null}
          />
        </Suspense>
      )}
    </>
  )
}
