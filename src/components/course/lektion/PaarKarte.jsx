// Karte der Wortpaare: nach rechts häufiger (Belege), nach oben fester (logDice).
// Gleiche Leserichtung wie die Karte im Archiv (archiv/KarteReiter.jsx), hier
// aber mit festen Punkten und drei Verwendungen: ansehen, antippen, setzen.
import { KARTE, achsen, dez, naechsterPunkt, zahl } from './logik'

const { b: B, h: H, l: L, r: R, o: O, u: U } = KARTE
const RECHTS = B - R
const UNTEN = H - U

const taste = (e, tun) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tun() } }

function Punkt({ p, x, y, zustand, onWahl }) {
  const lage = p.lage ?? 'r'
  const px = x(p.f)
  const py = y(p.d)
  const tx = { l: px - 9, o: px, r: px + 9 }[lage]
  const ty = lage === 'o' ? py - 10 : py + 4.5
  const klassen = ['lek-pkt', ...Object.keys(zustand).filter((k) => zustand[k]).map((k) => `ist-${k}`)]
  return (
    <g
      className={klassen.join(' ')}
      {...(onWahl && {
        role: 'button',
        tabIndex: 0,
        'aria-pressed': !!zustand.gewaehlt,
        'aria-label': `${p.w}: ${zahl(p.f)} Belege, logDice ${dez(p.d)}`,
        onKeyDown: (e) => taste(e, () => onWahl(p.w)),
      })}
    >
      <circle cx={px} cy={py} r={zustand.gewaehlt ? 6.5 : 5} />
      <text x={tx} y={ty} textAnchor={{ l: 'end', o: 'middle', r: 'start' }[lage]}>{p.w}</text>
    </g>
  )
}

/**
 * karte     { name, x, y, xm, ym, p, teiler?, ecken? } aus den Kursinhalten
 * punkte    ersetzt karte.p (nur ein Teil oder selbst gesetzte Punkte)
 * onWahl    (wort) – Punkte lassen sich antippen
 * onSetzen  (f, d) – ein Tipp setzt einen Punkt; onSchieben (df, dd) für Pfeiltasten
 */
export default function PaarKarte({ karte, punkte = karte.p, gewaehlt = [], treffer = null, neu = null, grenze = null, onWahl, onSetzen, onSchieben }) {
  const { x, y, f, d } = achsen(karte)
  const teiler = grenze ?? karte.teiler

  const klick = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) * B / r.width
    const py = (e.clientY - r.top) * H / r.height
    if (onSetzen) { onSetzen(f(px), d(py)); return }
    const wort = naechsterPunkt(karte, px, py)
    if (wort) onWahl(wort)
  }
  const pfeil = (e) => {
    const schritt = { ArrowRight: [1.12, 0], ArrowLeft: [1 / 1.12, 0], ArrowUp: [1, 0.3], ArrowDown: [1, -0.3] }[e.key]
    if (schritt) { e.preventDefault(); onSchieben(...schritt) }
  }
  const bedienbar = !!(onWahl || onSetzen)

  return (
    <svg
      className={`lek-karte${onSetzen ? ' ist-setzbar' : ''}${onWahl ? ' ist-waehlbar' : ''}`}
      viewBox={`0 0 ${B} ${H}`}
      role={bedienbar ? 'group' : 'img'}
      aria-label={`Karte: ${karte.name}, nach rechts häufiger, nach oben fester`}
      onClick={bedienbar ? klick : undefined}
      tabIndex={onSetzen ? 0 : undefined}
      onKeyDown={onSetzen ? pfeil : undefined}
    >
      {karte.ym.map((v) => (
        <g key={`y${v}`}>
          <line className="lek-raster" x1={L} x2={RECHTS} y1={y(v)} y2={y(v)} />
          <text x={L - 5} y={y(v) + 3.5} textAnchor="end">{v}</text>
        </g>
      ))}
      {karte.xm.map((v) => (
        <g key={`x${v}`}>
          <line className="lek-raster" y1={O} y2={UNTEN} x1={x(v)} x2={x(v)} />
          <text x={x(v)} y={UNTEN + 13} textAnchor="middle">{zahl(v)}</text>
        </g>
      ))}
      <line className="lek-achse" x1={L} x2={RECHTS} y1={UNTEN} y2={UNTEN} />
      <line className="lek-achse" x1={L} x2={L} y1={O} y2={UNTEN} />
      {teiler && (
        <>
          <line className="lek-teiler" x1={x(teiler[0])} x2={x(teiler[0])} y1={O} y2={UNTEN} />
          <line className="lek-teiler" x1={L} x2={RECHTS} y1={y(teiler[1])} y2={y(teiler[1])} />
        </>
      )}
      <text x={RECHTS} y={H - 5} textAnchor="end">wie oft zusammen (Belege) →</text>
      <text x={L} y={11}>↑ wie fest verbunden (logDice)</text>
      {karte.ecken && (
        <>
          <text className="lek-ecke" x={L + 5} y={O + 13}>selten, aber fest</text>
          <text className="lek-ecke" x={RECHTS - 3} y={O + 13} textAnchor="end">häufig und fest</text>
          <text className="lek-ecke" x={RECHTS - 3} y={UNTEN - 7} textAnchor="end">häufig, aber locker</text>
          <text className="lek-ecke" x={L + 5} y={UNTEN - 7}>selten und locker</text>
        </>
      )}
      {punkte.map((p) => (
        <Punkt
          key={p.w}
          p={p}
          x={x}
          y={y}
          onWahl={onWahl}
          zustand={{
            gewaehlt: gewaehlt.includes(p.w),
            treffer: !!treffer?.includes(p.w),
            blass: !!treffer && !treffer.includes(p.w),
            neu: neu === p.w,
          }}
        />
      ))}
    </svg>
  )
}
