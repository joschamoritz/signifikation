import { useMemo, useState } from 'react'
import { erklaerungZurBeziehung } from '../../../server/archive/relGlossar.js'
import Anmerkung, { KennzahlenAnmerkung } from './Anmerkung'
import { PaarBelege } from './KwicListe'
import { dez, nf, punkteAus, STELLUNG_TEXT } from './eintragHelfer'

const X_MARKEN = [5, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000]

/** Achsen, Punktlagen und überlappungsfreie Beschriftung der Karte. */
function legeAus(punkte, sichtbar, gewaehltId, { W, H, m, anzahlNamen }) {
  const lg = Math.log10
  const fmin = Math.min(...punkte.map((p) => p.frequency))
  const fmax = Math.max(...punkte.map((p) => p.frequency))
  const lmin = Math.max(0, Math.floor(Math.min(...punkte.map((p) => p.logDice))))
  const lmax = Math.max(lmin + 1, Math.ceil(Math.max(...punkte.map((p) => p.logDice))))
  const x0 = lg(fmin * 0.85)
  const x1 = lg(fmax * 1.15)
  const x = (v) => m.l + (lg(v) - x0) / (x1 - x0) * (W - m.l - m.r)
  const y = (v) => H - m.b - (v - lmin) / (lmax - lmin) * (H - m.t - m.b)

  const yMarken = []
  for (let v = lmin; v <= lmax; v += lmax - lmin > 6 ? 2 : 1) yMarken.push(v)
  const xMarken = X_MARKEN.filter((v) => v >= fmin * 0.85 && v <= fmax * 1.15)

  // Die Ecken tragen Lesehilfen; Namen dürfen sie nicht überdecken.
  const boxen = [
    { x1: m.l, x2: m.l + 92, y1: m.t, y2: m.t + 16 },
    { x1: W - m.r - 92, x2: W, y1: m.t, y2: m.t + 16 },
    { x1: W - m.r - 104, x2: W, y1: H - m.b - 17, y2: H - m.b },
  ]
  const namen = new Map() // id → { links }
  const gewaehlt = punkte.find((p) => p.id === gewaehltId)
  const reihe = [...sichtbar].sort((a, b) => b.frequency * b.logDice - a.frequency * a.logDice)
  if (gewaehlt) reihe.unshift(gewaehlt)
  const lage = (p) => {
    const breite = p.kollokator.length * 6.3 + 4
    const px = x(p.frequency)
    const py = y(p.logDice)
    const links = px + 9 + breite > W - 2
    return {
      links,
      box: { x1: links ? px - 9 - breite : px + 7, x2: links ? px - 7 : px + 9 + breite, y1: py - 8, y2: py + 6 },
    }
  }
  const beschriftet = new Set()
  for (const p of reihe) {
    if (namen.size >= anzahlNamen) break
    if (namen.has(p.id) || beschriftet.has(p.kollokator)) continue
    const { links, box } = lage(p)
    const frei = box.x1 >= m.l - 4 && !boxen.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)
    if (p !== gewaehlt && !frei) continue
    boxen.push(box)
    namen.set(p.id, { links })
    beschriftet.add(p.kollokator)
  }
  return { x, y, xMarken, yMarken, namen, seite: (p) => lage(p).links }
}

function Karte({ lemma, punkte, filter, gewaehltId, onWahl, breit }) {
  const mass = breit
    ? { W: 660, H: 440, m: { l: 30, r: 14, t: 18, b: 34 }, anzahlNamen: 24 }
    : { W: 350, H: 330, m: { l: 26, r: 10, t: 14, b: 30 }, anzahlNamen: 11 }
  const { W, H, m } = mass
  const sichtbar = useMemo(() => punkte.filter((p) => !filter || p.code === filter), [punkte, filter])
  const { x, y, xMarken, yMarken, namen, seite } = useMemo(
    () => legeAus(punkte, sichtbar, gewaehltId, mass),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `mass` hängt nur an `breit`
    [punkte, sichtbar, gewaehltId, breit],
  )
  const taste = (e, id) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onWahl(id) }
  }
  // Die Punkte liegen dichter, als ein Finger trifft. Deshalb zählt nicht der
  // getroffene Kreis, sondern der nächstgelegene Punkt im Umkreis.
  const klick = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) * W / r.width
    const py = (e.clientY - r.top) * H / r.height
    let naechster = null
    let abstand = (breit ? 16 : 24) ** 2
    for (const p of sichtbar) {
      const d = (x(p.frequency) - px) ** 2 + (y(p.logDice) - py) ** 2
      if (d < abstand) { abstand = d; naechster = p }
    }
    if (naechster) onWahl(naechster.id)
  }

  return (
    <svg className="ae-karte" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Kollokatoren von ${lemma} nach Frequenz und logDice`} onClick={klick}>
      {yMarken.map((v) => (
        <g key={`y${v}`}>
          <line className="ae-karte-raster" x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} />
          <text x={m.l - 5} y={y(v) + 3} textAnchor="end">{v}</text>
        </g>
      ))}
      {xMarken.map((v) => (
        <g key={`x${v}`}>
          <line className="ae-karte-raster" y1={m.t} y2={H - m.b} x1={x(v)} x2={x(v)} />
          <text x={x(v)} y={H - m.b + 12} textAnchor="middle">{nf(v)}</text>
        </g>
      ))}
      <line className="ae-karte-achse" x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} />
      <line className="ae-karte-achse" x1={m.l} x2={m.l} y1={m.t} y2={H - m.b} />
      <text x={W - m.r} y={H - 3} textAnchor="end">Frequenz: wie oft zusammen →</text>
      <text x={m.l + 4} y={m.t - 5}>↑ logDice: wie fest verbunden</text>
      <text className="ae-karte-ecke" x={m.l + 6} y={m.t + 12}>selten, aber fest</text>
      <text className="ae-karte-ecke" x={W - m.r - 4} y={m.t + 12} textAnchor="end">häufig und fest</text>
      <text className="ae-karte-ecke" x={W - m.r - 4} y={H - m.b - 6} textAnchor="end">häufig, aber locker</text>

      {filter ? punkte.filter((p) => p.code !== filter).map((p) => (
        <circle key={p.id} className="ae-pkt ae-pkt--aus" cx={x(p.frequency)} cy={y(p.logDice)} r={3.5} />
      )) : null}

      {sichtbar.map((p) => {
        const gew = p.id === gewaehltId
        const name = namen.get(p.id)
        const links = name ? name.links : seite(p)
        const cx = x(p.frequency)
        const cy = y(p.logDice)
        return (
          <g
            key={p.id}
            className={`ae-pkt-g${gew ? ' ist-gewaehlt' : ''}`}
            role="button"
            tabIndex={0}
            aria-pressed={gew}
            aria-label={`${p.kollokator}, ${p.relName}: ${nf(p.frequency)} Belege, logDice ${dez(p.logDice)}`}
            onKeyDown={(e) => taste(e, p.id)}
          >
            <circle className="ae-pkt" cx={cx} cy={cy} r={gew ? 6.5 : 5} />
            <text
              className={`ae-karte-name${name ? '' : ' ae-karte-name--schwebend'}`}
              x={links ? cx - 8 : cx + 8}
              y={cy + 4}
              textAnchor={links ? 'end' : 'start'}
            >
              {p.kollokator}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** Kennzahlen und Belege des gewählten Punkts. */
function Auswahl({ punkt, slug, lemma }) {
  return (
    <div className="ae-wahl">
      <h3>{punkt.kollokator}</h3>
      <p className="ae-wahl-rel">
        {punkt.relName}{punkt.prep ? ` (${punkt.prep})` : ''} · {STELLUNG_TEXT[punkt.stellung] || STELLUNG_TEXT.variabel}
      </p>
      <dl className="ae-wahl-zahlen">
        <div><dt>Frequenz</dt><dd>{nf(punkt.frequency)}</dd></div>
        <div><dt>Anteil</dt><dd>{dez(punkt.anteil, 1)}&#8239;%</dd></div>
        <div><dt>logDice</dt><dd>{dez(punkt.logDice)}</dd></div>
      </dl>
      <PaarBelege slug={slug} lemma={lemma} kollokator={punkt.kollokator} />
    </div>
  )
}

/**
 * Reiter „Karte“: jeder Kollokator als Punkt nach Frequenz (rechts) und logDice
 * (oben). Zeigt auf einen Blick, dass häufig und typisch zweierlei sind.
 */
export default function KarteReiter({ slug, lemma, profil, breit }) {
  const punkte = useMemo(() => punkteAus(profil), [profil])
  const [filter, setFilter] = useState(null)
  const [gewaehltId, setGewaehltId] = useState(null)
  const gewaehlt = punkte.find((p) => p.id === gewaehltId) || null
  const relation = filter ? profil.relationen.find((r) => r.code === filter) : null

  const haeufigster = [...punkte].sort((a, b) => b.frequency - a.frequency)[0]
  const festester = [...punkte].sort((a, b) => b.logDice - a.logDice)[0]

  const waehleFilter = (code) => { setFilter(code); setGewaehltId(null) }
  const filterKnopf = (code, text) => (
    <button
      key={code || 'alle'}
      type="button"
      className="ae-chip"
      aria-pressed={filter === code}
      onClick={() => waehleFilter(code)}
    >
      {text}
    </button>
  )

  const karte = (
    <Karte
      lemma={lemma}
      punkte={punkte}
      filter={filter}
      gewaehltId={gewaehltId}
      onWahl={(id) => setGewaehltId((alt) => (alt === id ? null : id))}
      breit={breit}
    />
  )
  const filterLeiste = (
    <div className={`ae-chips${breit ? ' ae-chips--liste' : ''}`} role="group" aria-label="Nach Beziehung filtern">
      {filterKnopf(null, 'Alle')}
      {profil.relationen.map((r) => filterKnopf(r.code, r.name))}
    </div>
  )
  const filterErklaerung = relation
    ? <p className="ae-erkl">{erklaerungZurBeziehung(relation.code, relation.name, lemma)}</p>
    : null
  const auswahl = gewaehlt
    ? <Auswahl key={gewaehlt.id} punkt={gewaehlt} slug={slug} lemma={lemma} />
    : <p className="ae-hint ae-hint--unten">{breit ? 'Punkt anklicken' : 'Punkt antippen'} für Kennzahlen und Belege.</p>

  return (
    <>
      <p className="ae-label">Häufig oder typisch?</p>
      <p className="ae-hint">
        Jeder Punkt ist ein Kollokator von „{lemma}“. Rechts steht, was oft vorkommt, oben, was fest zusammengehört.
      </p>

      {breit ? (
        <div className="ae-zweispaltig ae-zweispaltig--karte">
          <div>{karte}</div>
          <div>
            {filterLeiste}
            {filterErklaerung}
            {auswahl}
          </div>
        </div>
      ) : (
        <>
          {filterLeiste}
          {filterErklaerung}
          {karte}
          {auswahl}
        </>
      )}

      <div className="ae-anm-gruppe">
        <Anmerkung titel="Warum ist häufig nicht gleich typisch?">
          <p>
            „{haeufigster.kollokator}“ steht {nf(haeufigster.frequency)}-mal bei „{lemma}“, häufiger als jeder andere
            Kollokator hier. Sein logDice ist {dez(haeufigster.logDice)}.
          </p>
          {festester.id !== haeufigster.id ? (
            <p>
              „{festester.kollokator}“ kommt {nf(festester.frequency)}-mal vor und hat den höchsten logDice
              ({dez(festester.logDice)}): Gemessen daran, wie oft beide Wörter überhaupt vorkommen, stehen sie
              auffällig oft zusammen.
            </p>
          ) : null}
          <p>
            <strong>Frequenz</strong> zählt nur das gemeinsame Vorkommen. <strong>logDice</strong> rechnet ein, wie
            häufig beide Wörter für sich allein sind, und misst so die Stärke der Verbindung (theoret. Maximum 14).
          </p>
        </Anmerkung>
        <KennzahlenAnmerkung lemma={lemma} />
      </div>
    </>
  )
}
