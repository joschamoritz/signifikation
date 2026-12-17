// Arbeitsblätter im Klassenraum: derselbe Bereich wie im Kurs-Tab (#kurs/material),
// hier ohne Tabwechsel geöffnet, damit „Zurück“ wieder in den Klassenraum führt.
import Material from '../../course/Material'
import { useGlobalNiveau } from '../../course/useGlobalNiveau'

export default function Arbeitsblaetter(props) {
  const [niveau, setNiveau] = useGlobalNiveau()
  return <Material niveau={niveau} onNiveau={setNiveau} backLabel="Zurück zum Klassenraum" {...props} />
}
