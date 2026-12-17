// @vitest-environment happy-dom
import { render, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Quiz from './Quiz'

// ── Fixtures ───────────────────────────────────────────────────────────────
function makeLemma(overrides = {}) {
  return {
    id: 'lemma-test',
    lemma: 'Wandel',
    pos: 'Substantiv',
    definition: 'Veränderung',
    ipa: 'ˈvan.dl̩',
    runden: {
      kollokatoren: [
        { wort: 'eins',   rang: 1,  log_dice: 12.0 },
        { wort: 'zwei',   rang: 2,  log_dice: 11.5 },
        { wort: 'drei',   rang: 3,  log_dice: 11.0 },
        { wort: 'vier',   rang: 4,  log_dice: 9.0  },
        { wort: 'fuenf',  rang: 5,  log_dice: 8.5  },
        { wort: 'sechs',  rang: 6,  log_dice: 7.0  },
        { wort: 'sieben', rang: 7,  log_dice: 6.5  },
        { wort: 'acht',   rang: 8,  log_dice: 6.0  },
        { wort: 'neun',   rang: 9,  log_dice: 5.5  },
        { wort: 'zehn',   rang: 10, log_dice: 5.0  },
      ],
    },
    rundenInfo: [],
    ...overrides,
  }
}

// Liefert die <button> innerhalb von .options-grid (Belege-Buttons o.ä. ausschließen)
function getOption(wort) {
  const options = document.querySelectorAll('.options-grid .option')
  return [...options].find(el => el.textContent.includes(wort))
}

describe('Quiz – Smoketest', () => {
  beforeEach(() => {
    // fetch nie aufgerufen werden (useBelege wird nur nach Klick auf Option
    // im submitted-State aktiv) – Stub als Sicherheitsnetz
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.resolve([]),
    })))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('mountet mit Fixture ohne Crash und zeigt Lemma + Optionen', () => {
    const onRoundComplete = vi.fn()
    render(
      <Quiz
        lemma={makeLemma()}
        currentRound={0}
        onRoundComplete={onRoundComplete}
      />
    )

    expect(document.querySelector('.quiz-lemma-word').textContent).toBe('Wandel')
    expect(screen.getByText('Kollokationen')).toBeTruthy()
    expect(document.querySelectorAll('.options-grid .option')).toHaveLength(10)
    expect(onRoundComplete).not.toHaveBeenCalled()
  })

  it('ohne Kollokatoren: Hinweis statt Runde, nichts gewertet', () => {
    const onRoundComplete = vi.fn()
    const onBack = vi.fn()
    render(
      <Quiz
        lemma={makeLemma({ runden: { kollokatoren: [] } })}
        currentRound={0}
        onRoundComplete={onRoundComplete}
        onBack={onBack}
      />
    )

    expect(onRoundComplete).not.toHaveBeenCalled()
    expect(screen.getByText(/Zu diesem Wort fehlen die Korpusdaten/)).toBeTruthy()
    expect(document.querySelectorAll('.options-grid .option')).toHaveLength(0)
    fireEvent.click(screen.getByText('Zur Wortauswahl'))
    expect(onBack).toHaveBeenCalled()
  })

  it('ohne Kollokatoren im Klassenraum: Runde mit 0 Punkten überspringen', () => {
    const onRoundComplete = vi.fn()
    render(
      <Quiz
        lemma={makeLemma({ runden: { kollokatoren: [] } })}
        currentRound={0}
        onRoundComplete={onRoundComplete}
        mode="classroom"
      />
    )

    expect(onRoundComplete).toHaveBeenCalledWith(0)
  })

  it('crasht nicht wenn kollokatoren zwischen Renders von leer auf befüllt wechseln', () => {
    // Regression (Rules of Hooks): die Joker-Hooks standen frueher hinter dem
    // shouldSkip-Early-Return — dieser Prop-Wechsel aenderte die Hook-Anzahl
    // und haette "Rendered more hooks than during the previous render" geworfen.
    const onRoundComplete = vi.fn()
    const { rerender } = render(
      <Quiz
        lemma={makeLemma({ runden: { kollokatoren: [] } })}
        currentRound={0}
        onRoundComplete={onRoundComplete}
      />
    )
    expect(onRoundComplete).not.toHaveBeenCalled()

    expect(() => {
      rerender(
        <Quiz
          lemma={makeLemma()}
          currentRound={0}
          onRoundComplete={onRoundComplete}
        />
      )
    }).not.toThrow()
    expect(document.querySelectorAll('.options-grid .option')).toHaveLength(10)
  })

  it('Submit-Pfad: alle Top-3 gewählt → onRoundComplete(10)', () => {
    const onRoundComplete = vi.fn()
    render(
      <Quiz
        lemma={makeLemma()}
        currentRound={0}
        onRoundComplete={onRoundComplete}
      />
    )

    // 3 + 3 + 3 + Bonus = 10 (Klick-Reihenfolge spielt keine Rolle)
    fireEvent.click(getOption('eins'))
    fireEvent.click(getOption('zwei'))
    fireEvent.click(getOption('drei'))

    const auswerten = screen.getByRole('button', { name: 'Auswerten' })
    expect(auswerten.disabled).toBe(false)
    fireEvent.click(auswerten)

    // onRoundComplete feuert direkt beim Auswerten, kein Extra-Klick mehr
    expect(onRoundComplete).toHaveBeenCalledOnce()
    expect(onRoundComplete).toHaveBeenCalledWith(10, expect.arrayContaining(['eins', 'zwei', 'drei']))
  })

  it('Fundstück: Stern am Wort und Erklärzeile erst nach dem Auswerten', () => {
    render(<Quiz lemma={makeLemma({ fundstueck: 'sieben' })} currentRound={0} onRoundComplete={vi.fn()} />)
    expect(getOption('sieben').querySelector('.option-fundstueck')).toBeNull()
    expect(document.querySelector('.quiz-fundstueck-hinweis')).toBeNull()

    fireEvent.click(getOption('eins'))
    fireEvent.click(getOption('zwei'))
    fireEvent.click(getOption('drei'))
    fireEvent.click(screen.getByRole('button', { name: 'Auswerten' }))

    expect(getOption('sieben').querySelector('.option-fundstueck')).not.toBeNull()
    expect(getOption('sieben').getAttribute('aria-label')).toMatch(/Fundstück$/)
    expect(getOption('eins').querySelector('.option-fundstueck')).toBeNull()
    expect(document.querySelector('.quiz-fundstueck-hinweis').textContent).toContain('Fundstück')
  })

  it('Auswahl ist nicht nur farblich markiert: Rangziffer wird sichtbar gerendert', () => {
    render(
      <Quiz
        lemma={makeLemma()}
        currentRound={0}
        onRoundComplete={vi.fn()}
      />
    )

    // Vor der Auswahl gibt es keine Rangziffern.
    expect(document.querySelectorAll('.options-grid .option-rank')).toHaveLength(0)

    fireEvent.click(getOption('eins'))
    fireEvent.click(getOption('zwei'))
    fireEvent.click(getOption('drei'))

    // Die Rangziffer haengt an der Klickreihenfolge, nicht an der DOM-Position
    // (displayOptions ist gemischt) — deshalb pro Option pruefen.
    expect(document.querySelectorAll('.options-grid .option-rank')).toHaveLength(3)
    expect(getOption('eins').querySelector('.option-rank').textContent).toBe('1')
    expect(getOption('zwei').querySelector('.option-rank').textContent).toBe('2')
    expect(getOption('drei').querySelector('.option-rank').textContent).toBe('3')

    // Nach dem Auswerten uebernimmt das Ergebnis-Icon (✓/✗/→).
    fireEvent.click(screen.getByRole('button', { name: 'Auswerten' }))
    expect(document.querySelectorAll('.options-grid .option-rank')).toHaveLength(0)
  })

  it('Submit-Pfad: gemischte Picks (nearPool + midPool) → Teilpunkte', () => {
    const onRoundComplete = vi.fn()
    render(
      <Quiz
        lemma={makeLemma()}
        currentRound={0}
        onRoundComplete={onRoundComplete}
      />
    )

    // sechs(Rang 6)=2 + sieben(Rang 7)=2 + acht(Rang 8)=1 = 5
    fireEvent.click(getOption('sechs'))
    fireEvent.click(getOption('sieben'))
    fireEvent.click(getOption('acht'))

    fireEvent.click(screen.getByRole('button', { name: 'Auswerten' }))

    expect(onRoundComplete).toHaveBeenCalledWith(5, expect.arrayContaining(['sechs', 'sieben', 'acht']))
  })

  it('Auswerten ist deaktiviert bevor 3 Wörter gewählt sind', () => {
    render(
      <Quiz
        lemma={makeLemma()}
        currentRound={0}
        onRoundComplete={vi.fn()}
      />
    )

    const auswerten = screen.getByRole('button', { name: 'Auswerten' })
    expect(auswerten.disabled).toBe(true)

    fireEvent.click(getOption('eins'))
    fireEvent.click(getOption('zwei'))
    expect(auswerten.disabled).toBe(true)

    fireEvent.click(getOption('drei'))
    expect(auswerten.disabled).toBe(false)
  })
})
