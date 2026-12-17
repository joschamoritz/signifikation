import BelegeSatz from './BelegeSatz'
import FundstueckStern from './FundstueckStern'

/**
 * Wiederverwendbares Belege-Panel.
 * Zeigt Ladezustand, Ergebnisse oder "Keine Belege" an.
 */
export default function BelegePanel({ lemma, collocate, data, loading }) {
  return (
    <div className="belege-panel">
      <p className="belege-panel-title">
        Belege: <em>{lemma}</em> + <em>{collocate}</em>
      </p>
      {loading && data === undefined ? (
        <p className="belege-status" role="status" aria-live="polite">Lade Belege …</p>
      ) : data?.length ? (
        data.map((b, i) => (
          <div key={i} className={`beleg-item${b.fundstueck ? ' beleg-item--fundstueck' : ''}`}>
            {b.fundstueck ? (
              <p className="beleg-fundstueck-kopf">
                <FundstueckStern />
                <span className="beleg-fundstueck-titel">Fundstück</span>
                {' · '}{b.fundstueck.autor}, <cite>{b.fundstueck.werk}</cite>
                {b.fundstueck.jahr ? `, ${b.fundstueck.jahr}` : ''}
              </p>
            ) : null}
            <BelegeSatz tokens={b.tokens} />
            <p className="beleg-quelle">{b.quelle}</p>
          </div>
        ))
      ) : data === null ? (
        <p className="belege-status">Belege konnten nicht geladen werden.</p>
      ) : (
        <p className="belege-status">Keine Korpusbelege vorhanden.</p>
      )}
    </div>
  )
}
