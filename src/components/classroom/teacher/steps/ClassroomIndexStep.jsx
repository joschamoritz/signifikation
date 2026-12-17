// Klassenraum-Index: die Übersicht des Lehrer-Tabs (Aufbau: einstieg/KlassenraumIndex).
//
//   Sitzungen      — auf der Tafel der Code der laufenden Sitzung, sonst der Ablauf
//   Stundenideen   — fertige Abläufe, aus denen direkt eine Sitzung wird
//   Auswertung     — die letzte Stunde; erst da, wenn es eine mit Abgaben gibt
//   Arbeitsblätter — derselbe Bereich wie im Kurs-Tab
//   Beitreten      — selbst mitspielen, zum Ausprobieren oder mit Kolleg:innen
//
// Der frühere Erstnutzer-Hinweis über den Einträgen steckt jetzt im Eintrag „Sitzungen“:
// Ohne Sitzung führt er zur Liste, die den Schnellstart mit den Wörtern von heute anbietet.
import { useTeacherClassroom, STEPS, statusToStep } from '../TeacherClassroomContext'
import { useSessionsList } from '../hooks/useSessionsList'
import { useLetzteAuswertung, tafelWoerter } from '../hooks/useLetzteAuswertung'
import { localDateStr } from '../../../../utils/homeUtils'
import ClassroomHowItWorksNote from '../components/ClassroomHowItWorksNote'
import JoinCodeForm from '../../student/JoinCodeForm'
import KlassenraumIndex, { Cta, Zweitweg } from '../../einstieg/KlassenraumIndex'
import Tafel, { TafelCode, ABLAUF, ZEITEN } from '../../einstieg/Tafel'
import { arbeitsblaetterEintrag } from '../../einstieg/arbeitsblaetterEintrag'

const SCHWER_UNTER = 40 // wie „hoher Klärbedarf“ in der Auswertung (EndStep)

function wann(ts) {
  if (!ts) return ''
  const tag = new Date(ts)
  const gestern = new Date()
  gestern.setDate(gestern.getDate() - 1)
  if (localDateStr(tag) === localDateStr(new Date())) return 'heute'
  if (localDateStr(tag) === localDateStr(gestern)) return 'gestern'
  return new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' }).format(tag)
}

function sitzungenEintrag({ sessions, loading, error, dispatch }) {
  const offen = sessions.find((s) => s.status === 'running') || sessions.find((s) => s.status === 'lobby')
  const zurListe = () => dispatch({ type: 'GO_TO_LIST' })
  const kopf = { id: 'sitzungen', wort: 'Sitzungen', ipa: '[ˈzɪtsʊŋən]', rolle: 'Lehrkraft', kategorie: 'Live', rand: 'LIVE' }
  const alle = <Zweitweg onClick={zurListe} data-testid="classroom-index-sessions">Alle Sitzungen</Zweitweg>

  if (offen) {
    const laeuft = offen.status === 'running'
    return {
      ...kopf,
      text: laeuft
        ? 'Deine Klasse spielt gerade. Hier geht es zurück zur Live-Ansicht.'
        : 'Deine Klasse kann beitreten. Der Code steht auch groß in der Sitzung.',
      tafel: <TafelCode label={laeuft ? 'Läuft gerade' : 'Wartet auf die Klasse'} code={offen.code} zusatz={offen.title} />,
      links: alle,
      rechts: (
        <Cta
          onClick={() => dispatch({ type: 'RESUME_SESSION', sessionId: offen.id, step: statusToStep(offen.status) })}
          data-testid="classroom-index-open"
        >
          Zur Sitzung
        </Cta>
      ),
    }
  }

  const tafel = <Tafel zeichnung={ABLAUF} />
  if (loading || error) {
    return {
      ...kopf,
      text: 'Wörter wählen, Code zeigen, gemeinsam auswerten.',
      tafel,
      links: <span className="kr-status" role="status">{loading ? 'Wird geladen …' : 'Sitzungen konnten nicht geladen werden.'}</span>,
      rechts: <Cta onClick={zurListe} data-testid="classroom-index-sessions">Alle Sitzungen</Cta>,
    }
  }
  if (sessions.length === 0) {
    return {
      ...kopf,
      text: 'Wörter wählen, Code zeigen, gemeinsam auswerten. Am schnellsten geht es mit den Wörtern von heute.',
      tafel,
      links: <span className="kr-status">Noch keine Sitzung.</span>,
      rechts: <Cta onClick={zurListe} data-testid="classroom-index-sessions">Erste Sitzung starten</Cta>,
    }
  }
  return {
    ...kopf,
    text: 'Wörter wählen, Code zeigen, gemeinsam auswerten.',
    tafel,
    links: alle,
    rechts: <Cta onClick={() => dispatch({ type: 'GO_TO_SETUP' })} data-testid="classroom-index-new">Neue Sitzung</Cta>,
  }
}

function ideenEintrag(dispatch) {
  return {
    id: 'stundenideen',
    wort: 'Stundenideen',
    ipa: '[ˈʃtʊndn̩ʔiˌdeːən]',
    rolle: 'Lehrkraft',
    kategorie: 'Ablauf',
    rand: 'PLAN',
    text: 'Drei fertige Abläufe für 10, 20 oder 45 Minuten. Wörter wählen, loslegen.',
    tafel: <Tafel zeichnung={ZEITEN} />,
    rechts: <Cta onClick={() => dispatch({ type: 'GO_TO_IDEEN' })} data-testid="classroom-index-ideen">Ideen ansehen</Cta>,
  }
}

function auswertungEintrag({ session, byLemma }, dispatch) {
  return {
    id: 'auswertung',
    wort: 'Auswertung',
    ipa: '[ˈaʊ̯sˌvɛʁtʊŋ]',
    rolle: 'Lehrkraft',
    kategorie: 'Rückblick',
    rand: 'ERGEBN.',
    text: 'Was saß, was war schwer? Die letzte Stunde im Überblick, ohne Namen.',
    tafel: (
      <Tafel>
        <ul className="kr-balken" aria-label="Trefferquote je Wort" data-testid="classroom-index-balken">
          {tafelWoerter(byLemma).map((w) => (
            <li key={`${w.assignmentId}:${w.lemmaId}`} className={w.hitRatePct < SCHWER_UNTER ? 'ist-schwer' : undefined}>
              <span className="kr-balken-wort">{w.lemma}</span>
              <span className="kr-balken-bahn" aria-hidden="true"><span style={{ width: `${w.hitRatePct}%` }} /></span>
              <span className="kr-balken-zahl">{w.hitRatePct} %</span>
            </li>
          ))}
        </ul>
      </Tafel>
    ),
    links: <span className="kr-status">{[session.title, wann(session.finishedAt)].filter(Boolean).join(', ')}</span>,
    rechts: (
      <Cta
        onClick={() => dispatch({ type: 'RESUME_SESSION', sessionId: session.id, step: STEPS.END, vonIndex: true })}
        data-testid="classroom-index-auswertung"
      >
        Stunde ansehen
      </Cta>
    ),
  }
}

export default function ClassroomIndexStep({ gesamtausgabe = false }) {
  const { dispatch } = useTeacherClassroom()
  const { sessions, loading, error } = useSessionsList({ limit: 50, pollMs: 30000 })
  const auswertung = useLetzteAuswertung(sessions, !loading && !error)

  const beitreten = {
    id: 'beitreten',
    wort: 'Beitreten',
    ipa: '[ˈbaɪ̯tʁeːtn̩]',
    rolle: 'Mitspielen',
    kategorie: 'Zugang',
    rand: 'CODE',
    text: 'Spiel selbst mit, zum Ausprobieren oder mit Kolleg:innen.',
    tafel: <JoinCodeForm />,
  }

  return (
    <KlassenraumIndex
      eintraege={[
        sitzungenEintrag({ sessions, loading, error, dispatch }),
        ideenEintrag(dispatch),
        ...(auswertung ? [auswertungEintrag(auswertung, dispatch)] : []),
        arbeitsblaetterEintrag({ gesamtausgabe, onOeffnen: () => dispatch({ type: 'GO_TO_MATERIAL' }) }),
        beitreten,
      ]}
      schluessel="klassenraum-teacher"
      testId="classroom-index"
      notizTitel="So funktioniert der Klassenraum"
      notiz={<ClassroomHowItWorksNote />}
    />
  )
}
