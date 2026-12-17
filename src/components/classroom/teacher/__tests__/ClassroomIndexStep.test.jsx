// @vitest-environment happy-dom
//
// Übersicht des Lehrer-Tabs: Was auf der Tafel steht, hängt von den Sitzungen ab.
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../hooks/useTeacherSession', () => ({
  listSessions: vi.fn(),
  getSessionResults: vi.fn(),
}))

import ClassroomIndexStep from '../steps/ClassroomIndexStep'
import { TeacherClassroomProvider, useTeacherClassroom } from '../TeacherClassroomContext'
import { tafelWoerter } from '../hooks/useLetzteAuswertung'
import { listSessions, getSessionResults } from '../hooks/useTeacherSession'

function Stand() {
  const { state } = useTeacherClassroom()
  return <output data-testid="stand">{`${state.currentStep}|${state.activeSessionId ?? ''}|${state.vonIndex}`}</output>
}

function zeige(sessions) {
  listSessions.mockResolvedValue({ sessions })
  return render(
    <TeacherClassroomProvider>
      <ClassroomIndexStep />
      <Stand />
    </TeacherClassroomProvider>,
  )
}

const stand = () => screen.getByTestId('stand').textContent
const eintraege = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.getAttribute('aria-label') || h.textContent)
const wort = (lemma, hitRatePct) => ({ assignmentId: 'a', lemmaId: lemma, lemma, hitRatePct })
const ergebnis = (id, woerter) => ({
  session: { id, title: 'Deutsch 8b', finishedAt: Date.now() },
  hasSubmissions: woerter.length > 0,
  byLemma: woerter,
})

describe('ClassroomIndexStep', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => cleanup())

  it('ohne Sitzung: führt zur ersten Sitzung, keine Auswertung', async () => {
    zeige([])
    fireEvent.click(await screen.findByRole('button', { name: /Erste Sitzung starten/ }))
    expect(stand()).toMatch(/^list\|/)
    expect(eintraege()).toEqual(['Sitzungen', 'Stundenideen', 'Arbeitsblätter', 'Beitreten'])
    expect(getSessionResults).not.toHaveBeenCalled()
  })

  it('laufende Sitzung: Code auf der Tafel, ein Tipp führt hinein', async () => {
    zeige([
      { id: 's2', code: 'reim-silbe', status: 'lobby', title: 'Neu' },
      { id: 's1', code: 'zwiebel-chaos', status: 'running', title: 'Deutsch 8b' },
    ])
    expect(await screen.findByText('ZWIEBEL-CHAOS')).toBeTruthy()
    fireEvent.click(screen.getByTestId('classroom-index-open'))
    expect(stand()).toBe('live|s1|false')
  })

  it('wartende Sitzung führt in die Lobby', async () => {
    zeige([{ id: 's2', code: 'reim-silbe', status: 'lobby', title: null }])
    expect(await screen.findByText('Wartet auf die Klasse')).toBeTruthy()
    fireEvent.click(screen.getByTestId('classroom-index-open'))
    expect(stand()).toBe('lobby|s2|false')
  })

  it('zeigt die letzte Stunde mit Abgaben und überspringt leere Sitzungen', async () => {
    getSessionResults.mockImplementation(async (id) => ergebnis(id, id === 's1' ? [wort('Maßnahme', 31), wort('Applaus', 82)] : []))
    zeige([
      { id: 's2', code: 'reim-silbe', status: 'aborted' },
      { id: 's1', code: 'zwiebel-chaos', status: 'finished' },
    ])
    const balken = within(await screen.findByTestId('classroom-index-balken')).getAllByRole('listitem')
    expect(balken.map((li) => li.textContent)).toEqual(['Applaus82 %', 'Maßnahme31 %'])
    expect(balken[1].className).toBe('ist-schwer')
    expect(screen.getByText('Deutsch 8b, heute')).toBeTruthy()
    expect(eintraege()).toEqual(['Sitzungen', 'Stundenideen', 'Auswertung', 'Arbeitsblätter', 'Beitreten'])
    fireEvent.click(screen.getByTestId('classroom-index-auswertung'))
    expect(stand()).toBe('end|s1|true')
  })

  it('bietet das Code-Feld zum Mitspielen an, gesperrt ohne Code', async () => {
    zeige([])
    expect(screen.getByTestId('classroom-kiosk-code-input')).toBeTruthy()
    expect(screen.getByTestId('classroom-kiosk-scan-btn')).toBeTruthy()
    expect(screen.getByTestId('classroom-kiosk-code-submit').disabled).toBe(true)
    await screen.findByText('Noch keine Sitzung.')
  })

  it('meldet, wenn die Sitzungen nicht geladen werden konnten', async () => {
    listSessions.mockRejectedValue(new Error('offline'))
    render(<TeacherClassroomProvider><ClassroomIndexStep /></TeacherClassroomProvider>)
    expect(await screen.findByText('Sitzungen konnten nicht geladen werden.')).toBeTruthy()
  })
})

describe('tafelWoerter', () => {
  it('nimmt bei vielen Wörtern das leichteste und die zwei schwersten', () => {
    const woerter = [wort('a', 50), wort('b', 90), wort('c', 20), wort('d', 70), wort('e', 35)]
    expect(tafelWoerter(woerter).map((w) => w.lemma)).toEqual(['b', 'e', 'c'])
  })
})
