// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { useOhneTastaturSchub } from './useOhneTastaturSchub'

function Feld() {
  return createElement('input', { 'data-testid': 'feld', ...useOhneTastaturSchub() })
}

describe('useOhneTastaturSchub', () => {
  let sicht
  let feld

  const lage = (unten) => { feld.getBoundingClientRect = () => ({ bottom: unten - window.scrollY }) }
  // Werte vom iPhone 17: Die Tastatur verkleinert 874 auf 478, iOS schiebt um 60
  const tastaturAuf = (hoehe = 478) => { sicht.height = hoehe; sicht.dispatchEvent(new Event('resize')) }
  const schiebe = (um) => { window.scrollY = um; fireEvent.scroll(window) }
  const warte = (ms) => act(() => { vi.advanceTimersByTime(ms) })

  beforeEach(() => {
    vi.useFakeTimers()
    sicht = Object.assign(new EventTarget(), { height: 874, offsetTop: 0 })
    vi.stubGlobal('visualViewport', sicht)
    window.innerHeight = 874
    window.scrollY = 0
    window.scrollTo = vi.fn((x, y) => { window.scrollY = y })
    render(createElement(Feld))
    feld = screen.getByTestId('feld')
    lage(328)
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('nimmt die Verschiebung zurück, auch wenn die Tastatur spät kommt', () => {
    fireEvent.focus(feld)
    warte(1800)
    tastaturAuf()
    schiebe(60)
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('nimmt sie auch zurück, wenn iOS vor der Größenmeldung schiebt', () => {
    fireEvent.focus(feld)
    window.scrollY = 60
    tastaturAuf()
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('lässt die Verschiebung stehen, wenn die Tastatur das Feld verdecken würde', () => {
    lage(600)
    fireEvent.focus(feld)
    tastaturAuf()
    schiebe(200)
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('kehrt zur Scrollposition vor dem Antippen zurück', () => {
    window.scrollY = 40
    fireEvent.focus(feld)
    tastaturAuf()
    schiebe(100)
    expect(window.scrollTo).toHaveBeenCalledWith(0, 40)
  })

  it('greift ohne Bildschirmtastatur nie ein (Mausrad am Rechner)', () => {
    fireEvent.focus(feld)
    schiebe(60)
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('hält den Nutzer nicht fest: Wischen, Zeitablauf und Verlassen beenden es', () => {
    for (const beende of [
      () => fireEvent.touchMove(window),
      () => warte(701),
      () => fireEvent.blur(feld),
    ]) {
      window.scrollY = 0
      sicht.height = 874
      fireEvent.focus(feld)
      tastaturAuf()
      beende()
      schiebe(60)
      expect(window.scrollTo).not.toHaveBeenCalled()
    }
  })

  it('markiert nur Felder in der oberen Hälfte und räumt die Marke wieder ab', () => {
    fireEvent.pointerDown(feld)
    expect(feld.hasAttribute('data-ohne-schub')).toBe(true)
    fireEvent.focus(feld)
    tastaturAuf()
    warte(701)
    expect(feld.hasAttribute('data-ohne-schub')).toBe(false)

    lage(600)
    fireEvent.pointerDown(feld)
    expect(feld.hasAttribute('data-ohne-schub')).toBe(false)
  })

  it('kommt ohne visualViewport zurecht', () => {
    vi.stubGlobal('visualViewport', undefined)
    expect(() => fireEvent.focus(feld)).not.toThrow()
  })
})
