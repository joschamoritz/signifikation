import { lazy, Suspense, useCallback, useMemo } from 'react'
import LemmaSelection from './LemmaSelection'
import WortZwillingSelection from './WortZwillingSelection'
import ZeitenwendeSelection from './ZeitenwendeSelection'
import LueckenfuellerSelection from './LueckenfuellerSelection'
import { useEdgeSwipeBack } from '../hooks/useEdgeSwipeBack'
import { naechstesLemma, naechsterModus } from '../utils/weiterAktionen'
import { tagesabschlussAnfragen } from '../utils/tagesabschluss'
import { markActivity } from '../utils/dailyProgress'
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

  // Eigenes Wort fertig gespielt: kein Tagesergebnis, aber der Tag zählt für
  // die Serie (seit 2026-12-17; der Server zählt ihn über custom_lemma_usage).
  const eigenesWortGespielt = useCallback(() => {
    if (serverDatum) markActivity(serverDatum)
  }, [serverDatum])

  // „Tagesbilanz“: zur Startseite, die dort den Tagesabschluss öffnet.
  const zumTagesabschluss = useCallback(() => {
    tagesabschlussAnfragen()
    onBackToHome()
  }, [onBackToHome])

  // „Besser als X %“: nur für Tagesspiele, die in die Tagesstatistik eingehen.
  const vergleichFuer = useCallback((game) => (serverDatum ? { game, datum: serverDatum } : null), [serverDatum])
  const quizVergleich = useMemo(() => (
    selectedLemma && !selectedLemma.isCustom && (lemmata ?? []).some((l) => l.id === selectedLemma.id)
      ? vergleichFuer('kollokationen')
      : null
  ), [selectedLemma, lemmata, vergleichFuer])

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
      onDayComplete: zumTagesabschluss,
      customLabel: 'Eigenes Wort',
      isCustom: !!selectedLemma.isCustom,
    }
  }, [phase, selectedLemma, lemmata, spezialwoche, playedIds, handleLemmaSelect, naechsterModusFuer, onCustomLemmaOpen, zumTagesabschluss])

  // Wort-Zwilling, Zeitenwende, Lückenfüller: je ein Tagesspiel und ein Wort
  // der Woche. Die Leiste führt zum jeweils anderen, solange es offen ist;
  // danach eigenes Wort/Paar + nächster Modus.
  const weiterSpiel = useMemo(() => {
    const paar = (d) => `${d.wortA} · ${d.wortB}`
    const spiele = {
      wortzwilling: {
        phasen: { wortzwilling: 'tag', 'sw-wz': 'woche' },
        auswahl: 'wortzwilling-selection',
        tag: wortzwilling && { label: paar(wortzwilling), played: wzPlayed, onPlay: onWortzwillingPlay },
        woche: spezialwoche?.wortzwilling && { label: paar(spezialwoche.wortzwilling), played: swWzPlayed, onPlay: onSwWzPlay },
        nextOverline: 'Nächstes Paar',
        customLabel: 'Eigenes Paar',
      },
      zeitenwende: {
        phasen: { zeitenwende: 'tag', 'sw-zeitenwende': 'woche' },
        auswahl: 'zeitenwende-selection',
        tag: zeitenwende && { label: zeitenwende.lemma, played: zwPlayed, onPlay: onZeitenwendePlay },
        woche: spezialwoche?.zeitenwende && { label: spezialwoche.zeitenwende.lemma, played: swZwPlayed, onPlay: onSwZwPlay },
        nextOverline: 'Nächstes Wort',
        customLabel: 'Eigenes Wort',
      },
      lueckenfueller: {
        phasen: { lueckenfueller: 'tag', 'sw-lf': 'woche' },
        auswahl: 'lueckenfueller-selection',
        tag: lueckenfuellerLemma?.lueckenfueller && { label: lueckenfuellerLemma.lemma, played: lfPlayed, onPlay: onLueckenfuellerPlay },
        woche: spezialwoche?.lueckenfuellerLemma?.lueckenfueller && { label: spezialwoche.lueckenfuellerLemma.lemma, played: swLfPlayed, onPlay: onSwLfPlay },
        nextOverline: 'Nächstes Wort',
        customLabel: 'Eigenes Wort',
      },
    }
    const key = phase === 'custom-play'
      ? (spiele[customGame?.mode] ? customGame.mode : null)
      : Object.keys(spiele).find((k) => spiele[k].phasen[phase])
    if (!key) return null
    const spiel = spiele[key]
    const quelle = phase === 'custom-play' ? 'eigen' : spiel.phasen[phase]
    let next = null
    if (quelle !== 'tag' && spiel.tag && !spiel.tag.played) {
      next = { overline: spiel.nextOverline, label: spiel.tag.label, onPlay: spiel.tag.onPlay }
    } else if (quelle !== 'woche' && spiel.woche && !spiel.woche.played) {
      next = { overline: 'Wort der Woche', label: spiel.woche.label, onPlay: spiel.woche.onPlay }
    }
    return {
      next,
      mode: naechsterModusFuer(key),
      onCustom: onCustomLemmaOpen ? () => onCustomLemmaOpen(spiel.auswahl) : null,
      onDayComplete: zumTagesabschluss,
      customLabel: spiel.customLabel,
      isCustom: quelle === 'eigen',
    }
  }, [
    phase, customGame, spezialwoche, naechsterModusFuer, onCustomLemmaOpen, zumTagesabschluss,
    wortzwilling, wzPlayed, swWzPlayed, onWortzwillingPlay, onSwWzPlay,
    zeitenwende, zwPlayed, swZwPlayed, onZeitenwendePlay, onSwZwPlay,
    lueckenfuellerLemma, lfPlayed, swLfPlayed, onLueckenfuellerPlay, onSwLfPlay,
  ])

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
          openCustom={selectionOpenCustom}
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
            vergleich={quizVergleich}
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
            vergleich={vergleichFuer('wortzwilling')}
            savedResult={wzViewOnly ? wzPlayed : null}
            weiter={weiterSpiel}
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
            vergleich={vergleichFuer('zeitenwende')}
            savedResult={zwViewOnly ? zwPlayed : null}
            initialProgress={zwViewOnly ? null : zwProgress}
            weiter={weiterSpiel}
            onHome={onBackToHome}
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
          openCustom={selectionOpenCustom}
        />
      )}
      {phase === 'lueckenfueller' && lueckenfuellerLemma?.lueckenfueller && (
        <Suspense fallback={<ScreenFallback />}>
          <Lueckenfueller
            data={lueckenfuellerLemma.lueckenfueller}
            lemmaName={lueckenfuellerLemma.lemma}
            onBack={onLueckenfuellerBack}
            onFinish={handleLFFinish}
            vergleich={vergleichFuer('lueckenfueller')}
            savedResult={lfViewOnly ? lfPlayed : null}
            initialProgress={lfViewOnly ? null : lfProgress}
            weiter={weiterSpiel}
            onHome={onBackToHome}
          />
        </Suspense>
      )}

      {/* ── Eigenes Lemma: isolierter Custom-Spielpfad (reines Üben) ── */}
      {phase === 'custom-play' && customGame?.mode === 'zeitenwende' && (
        <Suspense fallback={<ScreenFallback />}>
          <Zeitenwende
            data={customGame.data}
            onBack={onExitCustomGame}
            onFinish={eigenesWortGespielt}
            savedResult={null}
            initialProgress={null}
            weiter={weiterSpiel}
            onHome={onBackToHome}
          />
        </Suspense>
      )}
      {phase === 'custom-play' && customGame?.mode === 'wortzwilling' && (
        <Suspense fallback={<ScreenFallback />}>
          <WortZwilling
            data={customGame.data}
            onBack={onExitCustomGame}
            onFinish={eigenesWortGespielt}
            savedResult={null}
            weiter={weiterSpiel}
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
            onFinish={eigenesWortGespielt}
            savedResult={null}
            initialProgress={null}
            weiter={weiterSpiel}
            onHome={onBackToHome}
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
            weiter={weiterSpiel}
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
            weiter={weiterSpiel}
            onHome={onBackToHome}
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
            weiter={weiterSpiel}
            onHome={onBackToHome}
          />
        </Suspense>
      )}
    </>
  )
}
