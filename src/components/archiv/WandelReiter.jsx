import { Fragment, useState } from 'react'
import { REGISTER_METHODIK, REGISTER_ANM_TITEL, faktorText } from '../../../server/register.js'
import Anmerkung from './Anmerkung'
import { dez, nf } from './eintragHelfer'

/** logDice eines Jahrzehnts → Deckkraft des Felds (3 = kaum sichtbar, 10 = voll). */
const deckkraft = (logDice) => Math.min(1, Math.max(0.12, (logDice - 3) / 7))

function Zeitverlauf({ lemma, verlauf }) {
  const [offen, setOffen] = useState(null)
  const jahrzehnte = []
  for (let j = verlauf.von; j <= Math.max(verlauf.bis, verlauf.von); j += 10) jahrzehnte.push(j)
  const dichteMax = Math.max(...jahrzehnte.map((j) => verlauf.dichte[j] || 0), 1)
  const spalten = { gridTemplateColumns: `repeat(${jahrzehnte.length}, minmax(0, 1fr))` }

  return (
    <div className="ae-zeit">
      <div className="ae-zeit-zeile ae-zeit-zeile--achse" aria-hidden="true">
        <span />
        <span className="ae-zeit-felder" style={spalten}>
          {jahrzehnte.map((j) => <span key={j} className="ae-zeit-jahr">{j % 50 === 0 ? j : ''}</span>)}
        </span>
      </div>

      {verlauf.reihen.map((z, i) => {
        const istOffen = offen === i
        const belegt = Object.entries(z.werte)
        const [bestesJahrzehnt, [besteFrequenz, besterWert]] = belegt.reduce((a, b) => (b[1][1] > a[1][1] ? b : a))
        return (
          <Fragment key={`${z.kollokator}|${z.pos}`}>
            <button
              type="button"
              className={`ae-zeit-zeile${istOffen ? ' ist-offen' : ''}`}
              aria-expanded={istOffen}
              aria-label={`${z.kollokator}: am stärksten in den ${bestesJahrzehnt}ern`}
              onClick={() => setOffen(istOffen ? null : i)}
            >
              <span className="ae-zeit-wort">{z.kollokator}</span>
              <span className="ae-zeit-felder" style={spalten}>
                {jahrzehnte.map((j) => (
                  z.werte[j]
                    ? <i key={j} style={{ opacity: deckkraft(z.werte[j][1]) }} title={`${j}er: logDice ${dez(z.werte[j][1], 1)}, ${nf(z.werte[j][0])} Belege`} />
                    : <i key={j} className="ist-leer" />
                ))}
              </span>
            </button>
            {istOffen ? (
              <p className="ae-zeit-auf">
                Am stärksten in den {bestesJahrzehnt}ern: logDice {dez(besterWert, 1)}, {nf(besteFrequenz)} Belege.
                Belegt in {belegt.length} von {jahrzehnte.length} Jahrzehnten.
              </p>
            ) : null}
          </Fragment>
        )
      })}

      <div className="ae-zeit-zeile ae-zeit-zeile--dichte">
        <span className="ae-zeit-wort ae-zeit-wort--klein">Belege je Jahrzehnt</span>
        <span className="ae-zeit-felder ae-zeit-felder--dichte" style={spalten}>
          {jahrzehnte.map((j) => (
            <i
              key={j}
              style={{ height: `${Math.max(4, Math.round(100 * (verlauf.dichte[j] || 0) / dichteMax))}%` }}
              title={`${j}er: ${nf(verlauf.dichte[j] || 0)} Belege`}
            />
          ))}
        </span>
      </div>

      <Anmerkung titel="Warum fehlen manche Jahrzehnte?">
        <p>
          Das Korpus enthält nicht aus jedem Jahrzehnt gleich viele Texte. Die graue Leiste zeigt, wie viele Belege
          für Verbindungen mit „{lemma}“ je Jahrzehnt vorliegen. Wo sie niedrig ist, bleibt ein Feld leer, auch wenn
          die Verbindung damals üblich war.
        </p>
        <p>
          Die Farbe eines Felds gibt den <strong>logDice</strong> der Verbindung in diesem Jahrzehnt wieder: je
          kräftiger, desto fester gehörten beide Wörter zusammen.
        </p>
      </Anmerkung>
    </div>
  )
}

function Register({ lemma, register }) {
  const max = Math.max(4, ...register.map((r) => r.faktor))
  return (
    <div className="ae-register">
      <p className="ae-label">Typisch für</p>
      <p className="ae-hint">
        In welcher Textsorte „{lemma}“ auffällig oft vorkommt. Der Strich markiert „so oft wie üblich“.
      </p>
      {register.map((r) => (
        <div className="ae-reg" key={r.register}>
          <span className="ae-reg-name">{r.register}</span>
          <span className="ae-reg-wert">{faktorText(r.faktor)}</span>
          <span className="ae-balken ist-aktiv ae-reg-skala" style={{ '--eins': `${(100 / max).toFixed(1)}%` }}>
            <i style={{ width: `${Math.round(100 * r.faktor / max)}%` }} />
          </span>
        </div>
      ))}
      <Anmerkung titel={REGISTER_ANM_TITEL}>
        <p>{REGISTER_METHODIK}</p>
      </Anmerkung>
    </div>
  )
}

/**
 * Reiter „Wandel“: Wann war welcher Kollokator typisch (Farbfelder je
 * Jahrzehnt), und in welchen Textsorten steht das Wort auffällig oft?
 */
export default function WandelReiter({ lemma, verlauf, register, breit }) {
  const hatVerlauf = verlauf?.reihen?.length > 0
  const hatRegister = register.length > 0
  return (
    <div className={breit && hatVerlauf && hatRegister ? 'ae-zweispaltig ae-zweispaltig--wandel' : undefined}>
      {hatVerlauf ? (
        <div>
          <p className="ae-label">Im Lauf der Zeit</p>
          <p className="ae-hint">
            Wann welcher Kollokator typisch für „{lemma}“ war. Je kräftiger das Feld, desto fester die Verbindung in
            diesem Jahrzehnt.
          </p>
          <Zeitverlauf lemma={lemma} verlauf={verlauf} />
        </div>
      ) : null}
      {hatRegister ? <Register lemma={lemma} register={register} /> : null}
    </div>
  )
}
