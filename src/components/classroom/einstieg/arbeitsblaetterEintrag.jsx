import Tafel, { BLAETTER_BILD } from './Tafel'
import { Cta } from './KlassenraumIndex'

/** Der Eintrag „Arbeitsblätter“, für Schüler:innen und Lehrkräfte derselbe. */
export function arbeitsblaetterEintrag({ gesamtausgabe, onOeffnen }) {
  return {
    id: 'arbeitsblaetter',
    wort: 'Arbeitsblätter',
    ipa: '[ˈaʁbaɪ̯t͡sˌblɛtɐ]',
    rolle: 'Lehrkraft',
    kategorie: 'Druck',
    rand: 'PDF',
    text: 'Fünf Themen zum Ausdrucken, in vier Stufen und mit Lösungen, als Ergänzung zur Live-Runde.',
    tafel: <Tafel zeichnung={BLAETTER_BILD} />,
    links: <span className="kr-status">{gesamtausgabe ? 'Zum Herunterladen.' : 'Gesamtausgabe.'}</span>,
    rechts: <Cta onClick={onOeffnen} data-testid="classroom-arbeitsblaetter">Zu den Blättern</Cta>,
  }
}
