// T-5.2 / F5 — S1 Code-Eingabe (Schueler-Einstieg).
//
// Eine einfache Code-Eingabe (keine Slots, weil D16-Decision die Wortliste
// behält — Wörter zwischen 4 und 10 Buchstaben). Paste-Support: alles, was
// nicht a-z0-9- ist, wird gefiltert; Groß-/Kleinschreibung wird normalisiert.
//
// Ein Submit fuehrt KEIN /join aus — das passiert erst in NameState mit
// dem dann ebenfalls gewünschten Namen. Hier nur Routing nach /c/:code.
//
// Zwei Erscheinungsformen:
//   • Vollroute /c → KioskShell-Vollbild (das schlichte Panel `inner`).
//   • embedded (Klassenraum-Tab) → Wörterbuch-Index (einstieg/KlassenraumIndex):
//     ① Beitreten (Code/QR, oder zurück in die laufende Sitzung, wenn noch eine in
//     sessionStorage liegt), ② Sitzungen (Vorschau für Lehrkräfte), ③ Arbeitsblätter.

import { useState, lazy, Suspense } from 'react'
import { navigate } from '../routing'
import KioskShell from './KioskShell'
import TabHeader from '../../TabHeader'
import JoinCodeForm from './JoinCodeForm'
import { peekKioskSession } from './hooks/useStudentSession'
import ClassroomStudentNote from './ClassroomStudentNote'
import KlassenraumIndex, { Cta, Zweitweg } from '../einstieg/KlassenraumIndex'
import Tafel, { TafelCode, ABLAUF } from '../einstieg/Tafel'
import { arbeitsblaetterEintrag } from '../einstieg/arbeitsblaetterEintrag'

const ClassroomTeacherDemo = lazy(() => import('../teacher/demo/ClassroomTeacherDemo'))
const Arbeitsblaetter = lazy(() => import('../einstieg/Arbeitsblaetter'))

export default function StudentJoinEntry({ initialNotice = null, embedded = false, gesamtausgabe = false, onNavigateToKonto = null }) {
  // Fehlerhinweis: explizit übergebener initialNotice (Tests) ODER ein von
  // NameState bei ungültigem Code hinterlegter, transienter sessionStorage-
  // Hinweis (einmalig lesen + löschen, damit er nach Reload nicht klebt).
  const [initialError] = useState(() => {
    if (initialNotice) return initialNotice
    try {
      const n = sessionStorage.getItem('classroom:joinNotice')
      if (n) { sessionStorage.removeItem('classroom:joinNotice'); return n }
    } catch {}
    return null
  })
  // Deep-Link von der Lehrer-Landingpage: /?tab=klassenraum&demo=1 öffnet die
  // login-freie Vorschau direkt (nur in der eingebetteten Tab-Ansicht).
  const [showDemo, setShowDemo] = useState(() => {
    if (!embedded || typeof window === 'undefined') return false
    try { return new URLSearchParams(window.location.search).get('demo') === '1' } catch { return false }
  })

  const [showBlaetter, setShowBlaetter] = useState(false)

  // Persistierte Sitzung einmalig beim Mount lesen. Dann steht sie auf der Tafel statt
  // des leeren Feldes, außer der letzte Versuch ist gerade an einem Code gescheitert.
  const [resume] = useState(() => (embedded ? peekKioskSession() : null))
  const [neuerCode, setNeuerCode] = useState(!resume || !!initialError)

  // Login-freie Lehrer-Vorschau (② Sitzungen in der Nicht-Premium-Ansicht).
  if (showDemo) {
    return (
      <Suspense fallback={null}>
        <ClassroomTeacherDemo
          onBack={() => setShowDemo(false)}
          onGoPremium={onNavigateToKonto || undefined}
        />
      </Suspense>
    )
  }

  // Schlichtes Panel — Vollroute /c (KioskShell-Vollbild).
  const inner = (
    <div className="classroom-kiosk__panel">
      <p className="classroom-kiosk__overline">Live-Sitzung · Beitreten</p>
      <h1 className="classroom-kiosk__title">Klassenraum</h1>
      <p className="classroom-kiosk__lead">
        Tipp den Code ein, den deine Lehrkraft vorne zeigt.
      </p>
      <JoinCodeForm initialError={initialError} />
    </div>
  )

  if (!embedded) {
    return <KioskShell confirmExit={false}>{inner}</KioskShell>
  }

  if (showBlaetter) {
    return (
      <Suspense fallback={null}>
        <Arbeitsblaetter
          gesamtausgabe={gesamtausgabe}
          onBack={() => setShowBlaetter(false)}
          onNavigateToKonto={onNavigateToKonto || undefined}
        />
      </Suspense>
    )
  }

  const beitreten = {
    id: 'beitreten',
    wort: 'Beitreten',
    ipa: '[ˈbaɪ̯tʁeːtn̩]',
    rolle: 'Mitspielen',
    kategorie: 'Zugang',
    rand: 'CODE',
    ...(neuerCode
      ? {
        text: 'Tipp den Code ein, den deine Lehrkraft vorne zeigt.',
        tafel: <JoinCodeForm initialError={initialError} />,
      }
      : {
        text: 'Du bist noch in einer Sitzung. Kehr zurück und spiel weiter.',
        tafel: (
          <TafelCode
            label="Deine Sitzung"
            code={String(resume.code)}
            zusatz={resume.displayName ? `als „${resume.displayName}“` : null}
          />
        ),
        links: <Zweitweg onClick={() => setNeuerCode(true)} data-testid="classroom-student-other-code">Anderer Code</Zweitweg>,
        rechts: <Cta onClick={() => navigate(`/c/${encodeURIComponent(resume.code)}`)} data-testid="classroom-student-resume">Weiterspielen</Cta>,
      }),
  }

  const sitzungen = {
    id: 'sitzungen',
    wort: 'Sitzungen',
    ipa: '[ˈzɪtsʊŋən]',
    rolle: 'Lehrkraft',
    kategorie: 'Vorschau',
    rand: 'LIVE',
    text: 'Du leitest eine Klasse? Wörter wählen, Code zeigen, gemeinsam auswerten.',
    tafel: <Tafel zeichnung={ABLAUF} />,
    links: <span className="kr-status">Ohne Anmeldung.</span>,
    rechts: <Cta onClick={() => setShowDemo(true)} data-testid="classroom-student-demo-open">Vorschau ansehen</Cta>,
  }

  // test-page liefert die --t-*-Tokens + das Mobil-Layout des geteilten Headers;
  // classroom-student-entry mappt --t-* aus --*.
  return (
    <div className="classroom-kiosk test-page classroom-student-entry" data-testid="classroom-student-tab">
      <div className="test-wrapper">
        <TabHeader />
        <nav className="test-raster" aria-label="Klassenraum">
          <span className="test-raster-label" aria-hidden="true">Klassenraum</span>
          <div className="test-raster-words">
            <span className="test-raster-word">Live-Sitzung beitreten</span>
          </div>
          <div className="test-raster-end">
            <span className="test-raster-folio" aria-hidden="true">Schüler:in</span>
          </div>
        </nav>
        <div className="test-rule--double" role="separator" aria-hidden="true" />

        <KlassenraumIndex
          eintraege={[beitreten, sitzungen, arbeitsblaetterEintrag({ gesamtausgabe, onOeffnen: () => setShowBlaetter(true) })]}
          schluessel="klassenraum-student"
          testId="classroom-student-index"
          notizTitel="Was ist der Klassenraum?"
          notiz={<ClassroomStudentNote />}
        />
      </div>
    </div>
  )
}
