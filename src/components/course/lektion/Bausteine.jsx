// Kleine Bausteine der Kursstationen: Text mit Worthilfe, Belege, Tabellen.
import { Fragment, createContext, useContext } from 'react'
import { zahl } from './logik'

/** { hilfe, glossar, onWort } – Worterklärungen gibt es nur mit DaZ-Hilfe. */
export const HilfeKontext = createContext({ hilfe: false, glossar: {}, onWort: () => {} })

// „Belegen“ findet „Beleg“: gebeugte Formen über den gemeinsamen Anfang, das
// längste passende Stichwort gewinnt.
export function erklaerung(glossar, wort) {
  const klein = wort.toLowerCase()
  const treffer = Object.keys(glossar)
    .filter((k) => klein.startsWith(k.toLowerCase()))
    .sort((a, b) => b.length - a.length)[0]
  return treffer ? glossar[treffer] : null
}

function Wort({ wort }) {
  const { hilfe, glossar, onWort } = useContext(HilfeKontext)
  if (!hilfe || !erklaerung(glossar, wort)) return wort
  return <button type="button" className="lek-wort" onClick={() => onWort(wort)}>{wort}</button>
}

/** Text aus den Kursinhalten: ~Wort~ = erklärbar, **fett**. */
export function Text({ children }) {
  return String(children ?? '').split(/(~[^~]+~|\*\*[^*]+\*\*|₂)/).map((teil, i) => {
    if (teil.startsWith('~')) return <Wort key={i} wort={teil.slice(1, -1)} />
    // Das Zeichen „₂“ fehlt in der Serifenschrift.
    if (teil === '₂') return <sub key={i}>2</sub>
    if (teil.startsWith('**')) return <b key={i}>{teil.slice(2, -2)}</b>
    return <Fragment key={i}>{teil}</Fragment>
  })
}

/** Pfeil hinter einer Textschaltfläche, für Screenreader ausgeblendet. */
export const Pfeil = () => <span aria-hidden="true"> →</span>

export function Beleg({ beleg: [satz, quelle] }) {
  return (
    <blockquote className="lek-beleg">
      <Text>{satz}</Text>
      <span className="lek-quelle">{quelle}</span>
    </blockquote>
  )
}

export function Tabelle({ tabelle, links = false }) {
  return (
    <table className={`lek-tabelle${links ? ' lek-tabelle--links' : ''}`}>
      <thead><tr>{tabelle.k.map((z, i) => <th key={i} scope="col">{z}</th>)}</tr></thead>
      <tbody>
        {tabelle.z.map((zeile) => (
          <tr key={zeile[0]}>{zeile.map((z, i) => <td key={i}>{z}</td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

export function Formel() {
  return (
    <div className="lek-formel" role="img" aria-label="logDice gleich 14 plus Logarithmus zur Basis 2 von: 2 mal f von x und y, geteilt durch f von x plus f von y">
      <span>logDice = 14 + log<sub>2</sub></span>
      <span className="lek-bruch"><span>2 · f(x, y)</span><span>f(x) + f(y)</span></span>
    </div>
  )
}

export function Balken({ werte }) {
  const max = Math.max(...werte.map(([, n]) => n))
  return (
    <div className="lek-balken">
      {werte.map(([wort, n]) => (
        <Fragment key={wort}>
          <span>{wort}</span>
          <i style={{ width: `${Math.max(0.6, n / max * 100)}%` }} aria-hidden="true" />
          <span>{zahl(n)}</span>
        </Fragment>
      ))}
    </div>
  )
}

/** Belegzeilen mit verdecktem Stichwort; nach der Lösung steht es da. */
export function VerdeckteBelege({ gruppen, aufgedeckt }) {
  const quellen = [...new Set(gruppen.flatMap((g) => g.z.map((z) => z[3])))]
  return (
    <div className="lek-belege">
      {gruppen.map((g) => (
        <Fragment key={g.kopf}>
          <h4>{g.kopf}</h4>
          {g.z.map(([davor, wort, danach]) => (
            <div className="lek-kwic" key={davor}>
              <span>{davor}</span>
              {aufgedeckt
                ? <b>{wort}{danach === '.' ? '.' : ''}</b>
                : <span className="lek-luecke" role="img" aria-label="verdecktes Wort" />}
              <span>{danach === '.' ? '' : danach}</span>
            </div>
          ))}
        </Fragment>
      ))}
      <details className="lek-quellen">
        <summary>Quellen</summary>
        <ul>{quellen.map((q) => <li key={q}>{q}</li>)}</ul>
      </details>
    </div>
  )
}
