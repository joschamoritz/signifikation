import { useEffect, useRef } from 'react'

// Luft zwischen Feld und Tastatur
const LUFT_PX = 24
// Ab dieser Höhenänderung gilt die Tastatur als offen
const TASTATUR_PX = 100
// iOS schiebt, sobald die Tastatur da ist. Danach scrollt nur noch der Nutzer
// selbst, und das soll niemand zurücksetzen.
const NACHLAUF_MS = 700
// Nach einem Kaltstart braucht die Tastatur gemessen bis zu 1,8 s
const HOECHSTENS_MS = 8000

function beobachte(feld) {
  const sicht = window.visualViewport
  if (!sicht) return () => {}
  const start = window.scrollY
  const hoeheVorher = sicht.height
  let timer = setTimeout(ende, HOECHSTENS_MS)

  function zuruecksetzen() {
    if (sicht.height > hoeheVorher - TASTATUR_PX) return
    if (window.scrollY === start && sicht.offsetTop === 0) return
    // Lage des Feldes, wenn die Seite nicht verschoben wäre
    const feldUnten = feld.getBoundingClientRect().bottom + window.scrollY - start
    if (feldUnten + LUFT_PX <= sicht.height) window.scrollTo(0, start)
  }

  function beiGroesse() {
    zuruecksetzen()
    clearTimeout(timer)
    timer = setTimeout(ende, NACHLAUF_MS)
  }

  function ende() {
    clearTimeout(timer)
    window.removeEventListener('scroll', zuruecksetzen)
    window.removeEventListener('touchmove', ende)
    sicht.removeEventListener('resize', beiGroesse)
    feld.removeAttribute('data-ohne-schub')
  }

  window.addEventListener('scroll', zuruecksetzen, { passive: true })
  window.addEventListener('touchmove', ende, { passive: true })
  sicht.addEventListener('resize', beiGroesse)
  return ende
}

/**
 * iOS rückt ein angetipptes Eingabefeld in die Mitte des freien Bereichs, auch
 * wenn es längst zu sehen ist. Der Seitenkopf rutscht dabei unter die Uhr.
 *
 * Erster Weg: Steht das Feld in der oberen Hälfte, ist es beim Fokus für einen
 * Moment durchsichtig (`data-ohne-schub`, globals.css). Durchsichtige Felder
 * rückt iOS nicht zurecht. Greift das nicht rechtzeitig, setzt der zweite Weg
 * die Verschiebung zurück; dabei zuckt die Seite kurz. Würde die Tastatur das
 * Feld verdecken, bleibt die Verschiebung.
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
    onPointerDown: (e) => {
      const feld = e.currentTarget
      if (document.activeElement === feld) return
      const oben = feld.getBoundingClientRect().bottom <= window.innerHeight / 2
      feld.toggleAttribute('data-ohne-schub', oben)
    },
    onFocus: (e) => { endeRef.current = beobachte(e.currentTarget) },
    onBlur: stopp,
  }
}
