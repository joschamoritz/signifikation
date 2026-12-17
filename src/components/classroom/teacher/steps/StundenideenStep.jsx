// Stundenideen: drei fertige Abläufe zum Aufklappen, aus dem Index geöffnet.
// „Sitzung anlegen“ öffnet die neue Sitzung mit vorausgewähltem Modus; von dort führt
// „Zurück“ wieder hierher, mit derselben Idee aufgeklappt.
import { useEffect, useRef, useState } from 'react'
import { useTeacherClassroom } from '../TeacherClassroomContext'
import ClassroomSubScreen from '../components/ClassroomSubScreen'
import { Cta } from '../../einstieg/KlassenraumIndex'
import { STUNDENIDEEN } from '../stundenideen'
import { useUnterseite } from '../../../../hooks/useUnterseite'

export default function StundenideenStep({ aktiv = true }) {
  const { state, dispatch } = useTeacherClassroom()
  // Mehrere dürfen offen sein: Klappte oben eine zu, spränge die Seite unter dem Finger.
  const [offen, setOffen] = useState([state.idee || STUNDENIDEEN[0].id])
  const klappe = (id) => setOffen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  const zurueck = () => dispatch({ type: 'GO_TO_INDEX' })
  useUnterseite(zurueck, aktiv)

  // Wer aus der neuen Sitzung zurückkommt, steht wieder bei seiner Idee.
  const listeRef = useRef(null)
  const startIdee = useRef(state.idee)
  useEffect(() => {
    if (!startIdee.current) return
    listeRef.current?.querySelector(`#idee-${startIdee.current}`)?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
  }, [])

  return (
    <ClassroomSubScreen
      testId="classroom-ideen"
      title="Stundenideen"
      label="Abläufe"
      lead="Drei fertige Abläufe. Die Zeiten sind Richtwerte."
      onBack={zurueck}
    >
      <ul className="kr-ideen" ref={listeRef}>
        {STUNDENIDEEN.map((idee) => {
          const auf = offen.includes(idee.id)
          return (
            <li key={idee.id} id={`idee-${idee.id}`}>
              <h2>
                <button type="button" aria-expanded={auf} aria-controls={`ablauf-${idee.id}`} onClick={() => klappe(idee.id)}>
                  <span>{idee.titel}</span>
                  <span className="kr-idee-zeit">{idee.minuten} Minuten</span>
                </button>
              </h2>
              <p className="kr-idee-rahmen">{idee.rahmen}</p>
              <div className="kr-zeitleiste" aria-hidden="true">
                {idee.schritte.map((s) => <span key={s.name} className={s.spiel ? 'ist-spiel' : undefined} style={{ flexGrow: s.minuten }} />)}
              </div>
              <div id={`ablauf-${idee.id}`} hidden={!auf}>
                <ol className="kr-ablauf">
                  {idee.schritte.map((s) => (
                    <li key={s.name} className={s.spiel ? 'ist-spiel' : undefined}>
                      <span className="kr-ablauf-zeit">{s.minuten} Min.</span>
                      <div>
                        <h3>{s.name}</h3>
                        <p>{s.text}{s.frage ? <> <em>{s.frage}</em></> : null}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="kr-tun">
                  <span className="kr-status">{idee.modi.length > 1 ? 'Die Modi sind schon gewählt.' : 'Der Modus ist schon gewählt.'}</span>
                  <Cta
                    onClick={() => dispatch({ type: 'GO_TO_SETUP', idee: idee.id, draft: { blocks: idee.modi.map((mode) => ({ mode })) } })}
                    data-testid={`classroom-idee-${idee.id}`}
                  >
                    Sitzung anlegen
                  </Cta>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </ClassroomSubScreen>
  )
}
