import { useEffect, useRef } from 'react'

// So lange nach dem Antippen schiebt iOS die Seite. Danach scrollt nur noch
// der Nutzer selbst, und das soll niemand zurücksetzen.
const FENSTER_MS = 1000
// Luft zwischen Feld und Tastatur
const LUFT_PX = 24

function beobachte(feld) {
  const sicht = window.visualViewport
  if (!sicht) return () => {}
  const start = window.scrollY

  function zuruecksetzen() {
    if (window.scrollY === start && sicht.offsetTop === 0) return
    // Lage des Feldes, wenn die Seite nicht verschoben wäre
    const feldUnten = feld.getBoundingClientRect().bottom + window.scrollY - start
    if (feldUnten + LUFT_PX <= sicht.height) window.scrollTo(0, start)
  }

  function ende() {
    clearTimeout(timer)
    window.removeEventListener('scroll', zuruecksetzen)
    window.removeEventListener('touchmove', ende)
    sicht.removeEventListener('scroll', zuruecksetzen)
    sicht.removeEventListener('resize', zuruecksetzen)
  }

  const timer = setTimeout(ende, FENSTER_MS)
  window.addEventListener('scroll', zuruecksetzen, { passive: true })
  window.addEventListener('touchmove', ende, { passive: true })
  sicht.addEventListener('scroll', zuruecksetzen)
  sicht.addEventListener('resize', zuruecksetzen)
  return ende
}

/**
 * iOS rückt ein angetipptes Eingabefeld in die Mitte des freien Bereichs, auch
 * wenn es längst zu sehen ist. Der Seitenkopf rutscht dabei unter die Uhr.
 * Die zurückgegebenen Handler nehmen das zurück, solange das Feld auch so über
 * der Tastatur steht. Liegt es darunter, bleibt die Verschiebung, sonst wäre
 * es verdeckt.
 *
 * Verwendung: <input {...useOhneTastaturSchub()} />
 */
export function useOhneTastaturSchub() {
  const endeRef = useRef(null)

  function stopp() {
    endeRef.current?.()
    endeRef.current = null
  }

  useEffect(() => () => endeRef.current?.(), [])

  return {
    onFocus: (e) => { stopp(); endeRef.current = beobachte(e.currentTarget) },
    onBlur: stopp,
  }
}
