import { Fragment, useState } from 'react'
import { erklaerungZurBeziehung } from '../../../server/archive/relGlossar.js'
import Anmerkung, { KennzahlenAnmerkung } from './Anmerkung'
import { PaarBelege } from './KwicListe'
import { bauplan, dez, nf, STELLUNG_TEXT } from './eintragHelfer'

/** Erklärung und stärkste Kollokatoren EINER Beziehung. */
function BeziehungsFeld({ relation, slug, lemma, basisPos }) {
  const [kollokator, setKollokator] = useState(null)
  const fmax = Math.max(...relation.top.map((k) => k.frequency), 1)
  const erklaerung = erklaerungZurBeziehung(relation.code, relation.name, lemma)

  return (
    <div className="ae-rel-feld">
      <p className="ae-bauplan" aria-label="Bauplan der Verbindung">
        {bauplan(relation, lemma, basisPos).map((t, i) => (
          <span key={i} className={`ae-bauplan-${t.art}`}>{t.text}</span>
        ))}
        <small>{STELLUNG_TEXT[relation.stellung] || STELLUNG_TEXT.variabel}</small>
      </p>
      {erklaerung ? <p className="ae-erkl">{erklaerung}</p> : null}
      <p className="ae-erkl ae-erkl--leise">
        {nf(relation.n)} verschiedene Kollokatoren, zusammen {nf(relation.frequency)} Belege. Die stärksten:
      </p>

      <div className="ae-kol-kopf" aria-hidden="true">
        <span>Kollokator</span>
        <span>Frequenz</span>
        <span className="ae-nur-breit ae-rechts">Belege</span>
        <span className="ae-nur-breit ae-rechts">Anteil</span>
        <span className="ae-rechts">logDice</span>
      </div>
      {relation.top.map((k) => {
        const key = `${k.kollokator}|${k.prep}`
        const offen = kollokator === key
        return (
          <Fragment key={key}>
            <button
              type="button"
              className={`ae-kol${offen ? ' ist-offen' : ''}`}
              aria-expanded={offen}
              onClick={() => setKollokator(offen ? null : key)}
            >
              <span className="ae-kol-wort">
                {k.kollokator}{k.prep ? <small> ({k.prep})</small> : null}
              </span>
              <span className={`ae-balken${offen ? ' ist-aktiv' : ''}`}>
                <i style={{ width: `${Math.max(3, Math.round(100 * k.frequency / fmax))}%` }} />
              </span>
              <span className="ae-nur-breit ae-zahl">{nf(k.frequency)}</span>
              <span className="ae-nur-breit ae-zahl">{dez(k.anteil, 1)}&#8239;%</span>
              <span className="ae-zahl">{dez(k.logDice)}</span>
            </button>
            {offen ? (
              <div className="ae-kol-auf">
                <p className="ae-kol-zahlen">
                  {nf(k.frequency)} Belege · {dez(k.anteil, 1)}&#8239;% aller Verbindungen · logDice {dez(k.logDice)}
                  {k.muster && k.muster !== relation.name ? ` · ${k.muster}` : ''}
                </p>
                <PaarBelege slug={slug} lemma={lemma} kollokator={k.kollokator} />
              </div>
            ) : null}
          </Fragment>
        )
      })}
    </div>
  )
}

/**
 * Reiter „Profil“: Wie verteilen sich die Verbindungen der Basis auf die
 * grammatischen Beziehungen, und was heißt jede davon? Schmal als Aufklappliste,
 * breit als Liste links und Erklärfeld rechts.
 */
export default function ProfilReiter({ slug, lemma, basisPos, profil, breit }) {
  const relationen = profil.relationen
  // Schmal startet die Liste geschlossen: erst der Überblick über alle Balken.
  const [auswahl, setAuswahl] = useState(null)
  const max = Math.max(...relationen.map((r) => r.anteil), 1)
  // Breit bleibt immer eine Beziehung gewählt, sonst stünde die rechte Spalte leer.
  const aktiv = auswahl == null && breit ? 0 : auswahl
  const glossar = relationen
    .map((r) => ({ label: r.name, text: erklaerungZurBeziehung(r.code, r.name, lemma) }))
    .filter((g) => g.text)

  const zeile = (r, i) => {
    const offen = aktiv === i
    return (
      <button
        type="button"
        className={`ae-rel${offen ? ' ist-offen' : ''}`}
        aria-expanded={offen}
        onClick={() => setAuswahl(offen && !breit ? null : i)}
      >
        <span className="ae-rel-name">{r.name}</span>
        <span className={`ae-balken${offen ? ' ist-aktiv' : ''}`}>
          <i style={{ width: `${Math.round(100 * r.anteil / max)}%` }} />
        </span>
        <span className="ae-zahl">{dez(r.anteil, 0)}&#8239;%</span>
      </button>
    )
  }
  const feld = (r) => (
    <BeziehungsFeld key={r.code} relation={r} slug={slug} lemma={lemma} basisPos={basisPos} />
  )

  return (
    <>
      <p className="ae-label">Beziehungen</p>
      <p className="ae-hint">
        {nf(profil.total)} erfasste Verbindungen von „{lemma}“, aufgeteilt nach grammatischer Beziehung.
        {breit ? ' Eine Beziehung wählen zeigt ihre Erklärung und ihre stärksten Kollokatoren.' : ' Antippen erklärt die Beziehung und zeigt ihre stärksten Kollokatoren.'}
      </p>

      {breit ? (
        <div className="ae-zweispaltig">
          <div className="ae-rel-liste">
            {relationen.map((r, i) => <Fragment key={r.code}>{zeile(r, i)}</Fragment>)}
          </div>
          <div>{relationen[aktiv] ? feld(relationen[aktiv]) : null}</div>
        </div>
      ) : (
        <div className="ae-rel-liste">
          {relationen.map((r, i) => (
            <Fragment key={r.code}>
              {zeile(r, i)}
              {aktiv === i ? feld(r) : null}
            </Fragment>
          ))}
        </div>
      )}

      <div className="ae-anm-gruppe">
        {glossar.length ? (
          <Anmerkung titel="Was bedeuten die Beziehungen?">
            <dl className="ae-glossar">
              {glossar.map((g) => (
                <div key={g.label}>
                  <dt>{g.label}</dt>
                  <dd>{g.text}</dd>
                </div>
              ))}
            </dl>
          </Anmerkung>
        ) : null}
        <KennzahlenAnmerkung lemma={lemma} />
      </div>
    </>
  )
}
