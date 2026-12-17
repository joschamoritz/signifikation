// Kleine Bausteine der Kursstationen: Text mit Worthilfe, Belege, Tabellen.
import { Fragment, createContext, useContext, useState } from 'react'
import { dez, zahl } from './logik'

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
          <tr key={zeile[0]}>{zeile.map((z, i) => <td key={i}><Text>{z}</Text></td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

/** Beispiele von frei nach fest, untereinander, mit dem Ergebnis der Proben. */
export function Skala({ proben, punkte, neu }) {
  return (
    <table className="lek-skala">
      <thead><tr><th scope="col">Verbindung</th>{proben.map((p) => <th key={p} scope="col">{p}</th>)}</tr></thead>
      <tbody>
        {punkte.map((p) => (
          <tr key={p.w} className={p.w === neu ? 'ist-neu' : undefined}>
            <th scope="row"><b>{p.w}</b><small>{p.titel}</small></th>
            {p.werte.map((w, i) => <td key={proben[i]}>{w}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Dasselbe Nomen in mehreren Bauplänen: Eine Klammer verbindet es mit seinem Partner. */
export function Bauplan({ plan: { spalten, mitte }, punkte, neu }) {
  return (
    <div className="lek-bauplan">
      <div className="lek-bauplan-kopf" aria-hidden="true">{spalten.map((s) => <span key={s}>{s}</span>)}</div>
      <ul>
        {punkte.map((p) => (
          <li key={p.w} className={p.w === neu ? 'ist-neu' : undefined}>
            <span>{p.links}</span><b>{mitte}</b><span>{p.rechts}</span>
            <small className={p.links ? 'ist-links' : 'ist-rechts'}><strong>{p.rolle}</strong> {p.probe}</small>
          </li>
        ))}
      </ul>
    </div>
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

/** Einfacher Bruch: [Ergebnis, Zähler, Nenner]. */
export function Quotient({ teile: [was, oben, unten] }) {
  return (
    <div className="lek-formel" role="img" aria-label={`${was} gleich ${oben} geteilt durch ${unten}`}>
      <span>{was} =</span>
      <span className="lek-bruch"><span>{oben}</span><span>{unten}</span></span>
    </div>
  )
}

/** Woraus besteht das Korpus? Balken je Textsorte, darunter ein Paar, das dort oft steht. */
export function Anteile({ anteile: { titel, rest }, punkte, gesamt, neu }) {
  const max = Math.max(...gesamt.map((p) => p.n))
  return (
    <div className="lek-anteile">
      <div className="lek-anteile-kopf" aria-hidden="true"><span>Textsorte</span><span>{titel}</span></div>
      <ul>
        {punkte.map((p) => (
          <li key={p.w} className={p.w === neu ? 'ist-neu' : undefined}>
            <b>{p.w}</b>
            <span className="lek-anteile-zahl">{p.n ? dez(p.n.toFixed(1)) : 0}</span>
            <i className={p.n ? undefined : 'ist-leer'} style={p.n ? { width: `${p.n / max * 100}%` } : undefined} aria-hidden="true" />
            <span className="lek-anteile-paar">{p.paar}</span>
          </li>
        ))}
      </ul>
      {punkte.length === gesamt.length && <p className="lek-klein">{rest}</p>}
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

/** Ausgezählte Stichprobe: ein Kästchen je Satz, darunter die Gruppen. */
export function Probe({ gruppen }) {
  return (
    <div className="lek-probe">
      <div className="lek-probe-feld" aria-hidden="true">
        {gruppen.flatMap(([name, n], g) => Array.from({ length: n }, (_, i) => <i key={name + i} data-g={g} />))}
      </div>
      <ul>
        {gruppen.map(([name, n], g) => <li key={name}><i data-g={g} aria-hidden="true" /><span>{name}</span><b>{n}</b></li>)}
      </ul>
    </div>
  )
}

/** Vier Schritte einer Recherche, untereinander wie in einem Arbeitsheft. */
export function Protokoll({ punkte, neu }) {
  return (
    <ol className="lek-protokoll">
      {punkte.map((p) => (
        <li key={p.w} className={p.w === neu ? 'ist-neu' : undefined}>
          <b>{p.w}</b>
          <p>{p.kurz}</p>
          {p.balken && <Balken werte={p.balken} />}
          {p.probe && <Probe gruppen={p.probe} />}
        </li>
      ))}
    </ol>
  )
}

/** Die Verben zu einem Nomen. Ein Tipp auf ein Verb zeigt einen Beleg. */
export function Verben({ werk, nomen, fest, texte }) {
  const [offen, setOffen] = useState(null)
  const [jeText, setJeText] = useState(false)
  const { artikel, verben } = werk.nomen[nomen]
  const koepfe = jeText ? werk.textsorten : [['Belege', 'Belege'], ...(fest ? [['logDice', 'logDice']] : [])]
  return (
    <div className="lek-verben">
      <p className="lek-verben-kopf"><b>{nomen}</b>, {artikel} <small>Auswahl</small></p>
      {texte && (
        <div className="lek-ziele" role="group" aria-label="Ansicht">
          <button type="button" aria-pressed={!jeText} onClick={() => setJeText(false)}>alle Texte</button>
          <button type="button" aria-pressed={jeText} onClick={() => setJeText(true)}>je Textsorte</button>
        </div>
      )}
      <table className={`lek-tabelle${jeText ? ' lek-tabelle--eng' : ''}`}>
        <thead>
          <tr><th scope="col">Verb</th>{koepfe.map(([name, kurz]) => <th key={name} scope="col"><abbr title={name}>{kurz}</abbr></th>)}</tr>
        </thead>
        <tbody>
          {verben.map(([verb, belege, logDice, jeSorte, satz, quelle]) => (
            <Fragment key={verb}>
              <tr>
                <td><button type="button" className="lek-verb" aria-expanded={offen === verb} onClick={() => setOffen(offen === verb ? null : verb)}>{verb}</button></td>
                {jeText
                  ? jeSorte.map((n, i) => <td key={werk.textsorten[i][0]}>{dez(n.toFixed(1))}</td>)
                  : <><td>{zahl(belege)}</td>{fest && <td>{dez(logDice.toFixed(1))}</td>}</>}
              </tr>
              {offen === verb && <tr><td colSpan={koepfe.length + 1}><Beleg beleg={[satz, quelle]} /></td></tr>}
            </Fragment>
          ))}
        </tbody>
      </table>
      <p className="lek-klein">
        {jeText && `Treffer pro Million Sätze: ${werk.textsorten.map(([name]) => name).join(', ')}. `}
        Tippe ein Verb an, dann siehst du einen Beleg.
      </p>
    </div>
  )
}

/** Kleines Nachschlagewerk zur Aufgabe: erst ein Nomen wählen, dann die Verben lesen. */
export function Nachschlagen({ werk, nomen, fest, texte }) {
  const [gewaehlt, setGewaehlt] = useState(null)
  return (
    <section className="lek-werk" aria-label="Nachschlagewerk">
      <h4>Nachschlagen</h4>
      <div className="lek-ziele">
        {nomen.map((n) => <button key={n} type="button" aria-pressed={gewaehlt === n} onClick={() => setGewaehlt(gewaehlt === n ? null : n)}>{n}</button>)}
      </div>
      {gewaehlt && <Verben key={gewaehlt} werk={werk} nomen={gewaehlt} fest={fest} texte={texte} />}
    </section>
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
