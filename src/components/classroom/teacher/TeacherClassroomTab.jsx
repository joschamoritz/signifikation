// Root des Lehrer-Tabs „Klassenraum“.
//
// Mountet den Reducer-Context und rendert den Step, der gerade aktiv ist.
// Wörterbuch-Stil: Container limitiert auf 680px (Setup/Lobby).

import { lazy, Suspense } from 'react'
import { TeacherClassroomProvider, useTeacherClassroom, STEPS } from './TeacherClassroomContext'
import TabHeader          from '../../TabHeader'
import Colophon           from '../../Colophon'
import ClassroomIndexStep from './steps/ClassroomIndexStep'
import SessionListStep from './steps/SessionListStep'
import SetupStep       from './steps/SetupStep'
import LobbyStep       from './steps/LobbyStep'
import LiveStep        from './steps/LiveStep'
import EndStep         from './steps/EndStep'
import StundenideenStep from './steps/StundenideenStep'
import './TeacherClassroomTab.css'

const Arbeitsblaetter = lazy(() => import('../einstieg/Arbeitsblaetter'))

// Unterseiten, die als Vollbild-Takeover rendern (eigener Zurück-Pfeil +
// zentrierter Titel, wie ein Modus-Klick auf der Spielmodi-Seite) — OHNE den
// großen App-Header. Der Rest läuft (noch) in der Landing-Shell.
const TAKEOVER = new Set([STEPS.LIST, STEPS.SETUP, STEPS.LOBBY, STEPS.LIVE, STEPS.END, STEPS.IDEEN])

function StepRouter({ aktiv }) {
  const { state } = useTeacherClassroom()
  switch (state.currentStep) {
    case STEPS.LIST:  return <SessionListStep />
    case STEPS.SETUP: return <SetupStep />
    case STEPS.LOBBY: return <LobbyStep />
    case STEPS.LIVE:  return <LiveStep />
    case STEPS.END:   return <EndStep />
    case STEPS.IDEEN: return <StundenideenStep aktiv={aktiv} />
    case STEPS.INDEX:
    default:          return <ClassroomIndexStep />
  }
}

function TeacherClassroomBody({ aktiv, gesamtausgabe, onNavigateToKonto }) {
  const { state, dispatch } = useTeacherClassroom()

  if (state.currentStep === STEPS.MATERIAL) {
    const zurueck = () => dispatch({ type: 'GO_TO_INDEX' })
    return (
      <Suspense fallback={null}>
        {/* Der Tab bleibt beim Wechsel gemountet, deshalb `aktiv`: Im Hintergrund darf
            die Seite die Tab-Leiste nicht ausblenden. */}
        <Arbeitsblaetter
          aktiv={aktiv}
          gesamtausgabe={gesamtausgabe}
          onBack={zurueck}
          onNavigateToKonto={() => { zurueck(); onNavigateToKonto?.() }}
        />
      </Suspense>
    )
  }

  // Takeover-Unterseiten bringen ihre eigene Kopfzeile (Zurück + Titel) mit.
  if (TAKEOVER.has(state.currentStep)) {
    return (
      <div className="classroom-teacher" lang="de">
        <StepRouter aktiv={aktiv} />
      </div>
    )
  }

  // Landing-Shell — strukturell identisch zur Spielmodi-Startseite (test-page),
  // damit Header, Snap-Scrolling und Badge-Nav 1:1 wie dort funktionieren.
  // ClassroomIndexStep rendert main + test-entries + snap-nav selbst.
  return (
    <div className="classroom-teacher test-page" lang="de">
      <div className="test-wrapper">
        {/* Identischer App-Header wie alle anderen Tabs (Spielmodi/Kurs). */}
        <TabHeader />

        <nav className="test-raster" aria-label="Klassenraum">
          <span className="test-raster-label" aria-hidden="true">Klassenraum</span>
          <div className="test-raster-words">
            <span className="test-raster-word">Unterricht · Live-Sitzung</span>
          </div>
          <div className="test-raster-end">
            <span className="test-raster-folio" aria-hidden="true">Lehrkraft</span>
          </div>
        </nav>

        <div className="test-rule--double" role="separator" aria-hidden="true" />

        <ClassroomIndexStep gesamtausgabe={gesamtausgabe} />

        {/* Desktop-Kolophon (Footer) — wie auf der Spielmodi-Startseite. */}
        <Colophon />
      </div>
    </div>
  )
}

export default function TeacherClassroomTab({ aktiv = true, gesamtausgabe = false, onNavigateToKonto = null }) {
  return (
    <TeacherClassroomProvider>
      <TeacherClassroomBody aktiv={aktiv} gesamtausgabe={gesamtausgabe} onNavigateToKonto={onNavigateToKonto} />
    </TeacherClassroomProvider>
  )
}
