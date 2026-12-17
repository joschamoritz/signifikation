// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { useOhneTastaturSchub } from './useOhneTastaturSchub'

function Feld() {
  return createElement('input', { 'data-testid': 'feld', ...useOhneTastaturSchub() })
}

// iOS verschiebt die Seite um `um` Pixel; das Feld wandert mit nach oben.
function schiebe(um, unten) {
  window.scrollY = um
  screen.getByTestId('feld').getBoundingClientRect = () => ({ bottom: unten - um })
  fireEvent.scroll(window)
}

describe('useOhneTastaturSchub', () => {
  let sicht
  beforeEach(() => {
    vi.useFakeTimers()
    sicht = Object.assign(new EventTarget(), { height: 480, offsetTop: 0 })
    vi.stubGlobal('visualViewport', sicht)
    window.scrollY = 0
    window.scrollTo = vi.fn((x, y) => { window.scrollY = y })
    render(createElement(Feld))
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('nimmt die Verschiebung zurück, wenn das Feld ohnehin sichtbar ist', () => {
    fireEvent.focus(screen.getByTestId('feld'))
    schiebe(62, 336)
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('lässt die Verschiebung stehen, wenn die Tastatur das Feld verdecken würde', () => {
    fireEvent.focus(screen.getByTestId('feld'))
    schiebe(200, 600)
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('kehrt zur Scrollposition vor dem Antippen zurück', () => {
    window.scrollY = 40
    fireEvent.focus(screen.getByTestId('feld'))
    schiebe(100, 300)
    expect(window.scrollTo).toHaveBeenCalledWith(0, 40)
  })

  it('hält den Nutzer nicht fest: Wischen, Zeitablauf und Verlassen beenden es', () => {
    const feld = screen.getByTestId('feld')
    for (const beende of [
      () => fireEvent.touchMove(window),
      () => act(() => { vi.advanceTimersByTime(1001) }),
      () => fireEvent.blur(feld),
    ]) {
      window.scrollY = 0
      fireEvent.focus(feld)
      beende()
      schiebe(62, 336)
      expect(window.scrollTo).not.toHaveBeenCalled()
    }
  })

  it('kommt ohne visualViewport zurecht', () => {
    vi.stubGlobal('visualViewport', undefined)
    expect(() => fireEvent.focus(screen.getByTestId('feld'))).not.toThrow()
  })
})
