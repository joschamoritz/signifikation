// @vitest-environment happy-dom
// „Besser als X % der heutigen Runden“: nur mit Tagesdaten, erst ab 10 %.
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Vergleich from './Vergleich'

function antwort(body) {
  return Promise.resolve({ ok: true, json: () => Promise.resolve(body) })
}

async function warten() {
  await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Vergleich', () => {
  it('zeigt das Perzentil und fragt mit Spiel, Tag und Punkten', async () => {
    const fetchMock = vi.fn(() => antwort({ available: true, percentile: 72, plays: 40 }))
    vi.stubGlobal('fetch', fetchMock)
    const { container } = render(<Vergleich vergleich={{ game: 'zeitenwende', datum: '2026-12-17' }} score={6} />)
    await warten()
    expect(container.textContent).toBe('Besser als 72 % der heutigen Runden')
    expect(fetchMock.mock.calls[0][0]).toContain('datum=2026-12-17&game=zeitenwende&score=6&max=10')
  })

  it('bleibt leer unter 10 % und ohne genug Spiele', async () => {
    vi.stubGlobal('fetch', vi.fn(() => antwort({ available: true, percentile: 4 })))
    const niedrig = render(<Vergleich vergleich={{ game: 'kollokationen', datum: '2026-12-17' }} score={1} />)
    await warten()
    expect(niedrig.container.textContent).toBe('')
    cleanup()

    vi.stubGlobal('fetch', vi.fn(() => antwort({ available: false })))
    const wenige = render(<Vergleich vergleich={{ game: 'kollokationen', datum: '2026-12-17' }} score={9} />)
    await warten()
    expect(wenige.container.textContent).toBe('')
  })

  it('fragt ohne Tagesspiel (Wort der Woche, eigenes Wort) gar nicht', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<Vergleich vergleich={null} score={7} />)
    await warten()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
