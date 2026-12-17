// Die gezeichnete Klapptafel, das gemeinsame Bild aller Einträge im Klassenraum-Tab.
//
// `zeichnung` ist SVG im Raster 350 × 160 und für Screenreader still: Was sie zeigt,
// steht daneben als Text. `children` liegt als HTML auf der Mitteltafel (Code-Feld,
// laufender Code, Balken der Auswertung).
import './klassenraum-einstieg.css'

const RAHMEN = (
  <>
    <path d="M34 3 5 15V129L34 141M316 3 345 15V129L316 141" />
    <path className="kr-gold" d="M29 12 10 20V124L29 132M321 12 340 20V124L321 132" />
    <rect x="34" y="3" width="282" height="138" rx="1.5" />
    <rect className="kr-gold" x="40" y="9" width="270" height="126" />
    <path d="M46 141V151H304V141" />
    <path className="kr-kreide" d="M180 147.6H194" />
    <path className="kr-kreide kr-rot" d="M204 147.6H226" />
    <path className="kr-schwamm" d="M248 138H276Q278 138 278 140V148.5Q278 150.5 276 150.5H248Q246 150.5 246 148.5V140Q246 138 248 138Z" />
    <path d="M246 143H278" />
  </>
)

export default function Tafel({ zeichnung = null, children = null }) {
  return (
    <div className="kr-tafel">
      <svg viewBox="0 0 350 160" aria-hidden="true" focusable="false">
        {RAHMEN}
        {zeichnung}
      </svg>
      {children ? <div className="kr-tafel-innen">{children}</div> : null}
    </div>
  )
}

// Codes haben höchstens 20 Zeichen. Ab hier passen sie nur kleiner auf die Tafel.
export const istLang = (code) => code.length > 14

/** Ein feststehender Code auf der Tafel: laufende Sitzung oder die Sitzung, in der man noch ist. */
export function TafelCode({ label, code, zusatz }) {
  return (
    <Tafel>
      <span className="kr-tafel-label">{label}</span>
      <strong className={`kr-tafel-code${istLang(code) ? ' kr-tafel-code--lang' : ''}`}>{code.toUpperCase()}</strong>
      {zusatz ? <span className="kr-tafel-hinweis">{zusatz}</span> : null}
    </Tafel>
  )
}

// Ablauf einer Live-Sitzung: Wörter wählen, Code zeigen, auswerten.
export const ABLAUF = (
  <>
    <path d="M62 46H98M62 58H98M62 70H86" />
    <path className="kr-rot kr-punkt" d="M54 46h.1M54 58h.1M54 70h.1" />
    <rect x="150" y="40" width="50" height="34" rx="2" />
    <text className="kr-text-rot" x="175" y="62" textAnchor="middle">a-b</text>
    <path d="M246 76H290M252 76V62H260V76M264 76V50H272V76" />
    <path className="kr-rot" d="M276 76V40H284V76" />
    <path className="kr-gold kr-pfeil" d="M112 58H136M131 53 136 58 131 63M211 58H235M230 53 235 58 230 63" />
    <text x="77" y="106" textAnchor="middle">wählen</text>
    <text x="175" y="106" textAnchor="middle">zeigen</text>
    <text x="266" y="106" textAnchor="middle">auswerten</text>
  </>
)

// Drei Abläufe als Zeitleisten: 10, 20 und 45 Minuten im gleichen Maßstab, rot ist gespielt.
export const ZEITEN = [[10, 2, 3, 46], [20, 4, 7, 74], [45, 5, 13, 102]].map(([minuten, vorher, spiel, y]) => {
  const x = (m) => 98 + m * 4.4
  return (
    <g key={minuten}>
      <text className="kr-text-klein" x="88" y={y + 4.5} textAnchor="end">{minuten} Min.</text>
      <path d={`M${x(0)} ${y}H${x(minuten)}M${x(0)} ${y - 6}V${y + 6}M${x(minuten)} ${y - 6}V${y + 6}`} />
      <path className="kr-rot kr-dauer" d={`M${x(vorher) + 3} ${y}H${x(vorher + spiel) - 3}`} />
    </g>
  )
})

const BLAETTER = [[62, -3, 'Sek I'], [147, 1, 'Sek II'], [232, -1, 'Lösung']]

// Drei angeheftete Arbeitsblätter.
export const BLAETTER_BILD = BLAETTER.map(([x, grad, titel]) => (
  <g key={titel} transform={`rotate(${grad} ${x + 28} 70)`}>
    <rect x={x} y="34" width="56" height="74" rx="1.5" />
    <path className="kr-zeilen" d={`M${x + 9} 64H${x + 47}M${x + 9} 74H${x + 47}M${x + 9} 84H${x + 47}M${x + 9} 94H${x + 32}`} />
    <text className="kr-text-klein" x={x + 28} y="56" textAnchor="middle">{titel}</text>
    <circle className="kr-voll" cx={x + 28} cy="35" r="4" />
  </g>
))
