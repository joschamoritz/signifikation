// @vitest-environment happy-dom
//
// Aus jeder Stundenidee wird eine neue Sitzung mit genau den Modi des Ablaufs.
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import { describe, expect, it, vi, afterEach } from 'vitest'

vi.mock('../hooks/useTeacherSession', () => ({
  createSession: vi.fn(),
  addAssignments: vi.fn(),
  previewAssignment: vi.fn(),
  searchLemmata: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getTodayLemmata: vi.fn().mockResolvedValue({ items: [] }),
  getTodayWortzwilling: vi.fn().mockResolvedValue({ pair: null }),
}))

import StundenideenStep from '../steps/StundenideenStep'
import SetupStep from '../steps/SetupStep'
import { TeacherClassroomProvider, useTeacherClassroom, STEPS } from '../TeacherClassroomContext'
import { STUNDENIDEEN } from '../stundenideen'

const NAMEN = { kollokationen: 'Kollokationen', wortzwilling: 'Wort-Zwilling', lueckenfueller: 'Lückenfüller' }

function Schritte() {
  const { state } = useTeacherClassroom()
  return state.currentStep === STEPS.SETUP ? <SetupStep /> : <StundenideenStep />
}

describe('StundenideenStep', () => {
  afterEach(() => cleanup())

  it.each(STUNDENIDEEN.map((i) => [i.titel, i]))('%s: Modi sind vorausgewählt, Zurück führt zur Idee', async (titel, idee) => {
    render(<TeacherClassroomProvider><Schritte /></TeacherClassroomProvider>)
    const kopf = () => screen.getByRole('button', { name: new RegExp(titel) })
    if (kopf().getAttribute('aria-expanded') === 'false') fireEvent.click(kopf())
    fireEvent.click(screen.getByTestId(`classroom-idee-${idee.id}`))

    idee.modi.forEach((modus, i) => {
      expect(within(screen.getByTestId(`classroom-block-${i}`)).getAllByText(NAMEN[modus]).length).toBeGreaterThan(0)
    })
    expect(screen.queryByTestId(`classroom-block-${idee.modi.length}`)).toBeNull()

    fireEvent.click(await screen.findByRole('button', { name: 'Zurück zu den Stundenideen' }))
    expect(kopf().getAttribute('aria-expanded')).toBe('true')
  })
})
