import { useMemo, useState } from 'react'

export function useAppGameScreens({
  startVT,
  setPhase,
  handleLemmaSelect,
  handleViewResult,
  backToHome,
  backToSelection,
  handleRestart,
}) {
  const [lfProgress, setLfProgress] = useState(null)
  const [zwProgress, setZwProgress] = useState(null)
  // „Eigenes Wort“ aus der Weiter-Leiste: Wortauswahl mit aufgeklapptem
  // Eigenes-Lemma-Feld öffnen. Jeder andere Weg in die Auswahl setzt es zurück.
  const [selectionOpenCustom, setSelectionOpenCustom] = useState(false)

  const actions = useMemo(() => ({
    onLemmaSelect: (lemma) => startVT(() => { setSelectionOpenCustom(false); handleLemmaSelect(lemma) }),
    onViewResult: (lemmaId) => startVT(() => handleViewResult(lemmaId)),
    onBackToHome: () => startVT(() => { setSelectionOpenCustom(false); backToHome() }),
    onBackToSelection: () => startVT(() => { setSelectionOpenCustom(false); backToSelection() }),
    onRestart: () => startVT(() => { setSelectionOpenCustom(false); handleRestart() }),
    // target: Auswahl-Phase des Modus ('selection' = Kollokationen, 'wortzwilling-selection', …)
    onCustomLemmaOpen: (target = 'selection') => startVT(() => { setSelectionOpenCustom(true); setPhase(target) }),
    onGoToPhase: (phase) => startVT(() => { setSelectionOpenCustom(false); setPhase(phase) }),
    onWortzwillingBack: () => startVT(() => setPhase('home')),
    onZeitenwendeBack: (progress) => startVT(() => { setZwProgress(progress ?? null); backToHome() }),
    onWortzwillingSelectionBack: () => startVT(() => setPhase('home')),
    onZeitenwendeSelectionBack: () => startVT(() => setPhase('home')),
    onLueckenfuellerSelectionBack: () => startVT(() => setPhase('home')),
    onLueckenfuellerBack: (progress) => startVT(() => { setLfProgress(progress ?? null); setPhase('home') }),
  }), [
    backToHome,
    backToSelection,
    handleLemmaSelect,
    handleRestart,
    handleViewResult,
    setPhase,
    startVT,
  ])

  return { ...actions, lfProgress, zwProgress, selectionOpenCustom }
}
