// Strichzeichnungen für „Erste Wortpaare“ und die Bausteine, die sie zeigen.
// Schwarz zeichnet die Sache, Rot das, worauf es beim Paar ankommt. Neben jedem
// Bild steht das Wortpaar als Text, deshalb sind die Bilder für Screenreader still.
import { Text } from './Bausteine'

const BILDER = {
  zaehne: (
    <>
      <path d="M27 26C22 26 18 32 21 42 23 49 24 63 29 63 33 63 32 51 37 51 42 51 41 63 45 63 50 63 51 49 53 42 56 32 52 26 48 26 44 26 41 29 37 29 33 29 30 26 27 26Z" />
      <path d="M26 9H50Q53 9 53 12T50 15H26Q23 15 23 12T26 9ZM53 12H88" />
      <path className="lek-bild-rot" d="M27 16V22M32 16V22M37 16V22M42 16V22M47 16V22" />
    </>
  ),
  tisch: (
    <>
      <path className="lek-bild-rot" d="M10 6H86Q90 6 90 10V62Q90 66 86 66H10Q6 66 6 62V10Q6 6 10 6Z" />
      <circle cx="48" cy="36" r="18" /><circle cx="48" cy="36" r="11" />
      <path d="M20 16V56M15 16V25Q15 30 20 30T25 25V16M76 56V16Q83 23 82 37H76" />
    </>
  ),
  musik: (
    <>
      <path d="M24 46V36A24 24 0 0 1 72 36V46" />
      <path d="M22 42H28Q31 42 31 45V59Q31 62 28 62H22Q18 62 18 58V46Q18 42 22 42ZM68 42H74Q78 42 78 46V58Q78 62 74 62H68Q65 62 65 59V45Q65 42 68 42Z" />
      <path className="lek-bild-rot" d="M45 50V33L57 30V47" />
      <ellipse className="lek-bild-voll" cx="41.5" cy="50.5" rx="4" ry="3" /><ellipse className="lek-bild-voll" cx="53.5" cy="47.5" rx="4" ry="3" />
    </>
  ),
  sport: (
    <>
      <circle cx="58" cy="12" r="6.5" />
      <path d="M55 21 45 40M53 25 64 32 73 25M52 26 39 25 32 34M45 40 57 48 52 63M45 40 34 50 20 48" />
      <path className="lek-bild-rot" d="M12 66H84M10 18H26M6 28H20" />
    </>
  ),
  hausaufgaben: (
    <>
      <path d="M17 8H59Q62 8 62 11V61Q62 64 59 64H17Q14 64 14 61V11Q14 8 17 8ZM23 8V64M30 20H54M30 29H54M30 38H54M30 47H42" />
      <path className="lek-bild-rot" d="M52 58 55 49 78 17 85 22 62 54ZM55 49 62 54M74 22 81 27" />
    </>
  ),
  pause: (
    <>
      <circle cx="31" cy="36" r="22" />
      <path d="M31 36V21M31 36 41 41M31 14V17M31 55V58M9 36H12M50 36H53" />
      <path className="lek-bild-rot" d="M75 34C68 28 60 33 61 43 62 53 69 59 75 56 81 59 88 53 89 43 90 33 82 28 75 34ZM75 34C75 28 76 25 80 22" />
    </>
  ),
  fehler: (
    <>
      <path d="M12 8H84Q87 8 87 11V61Q87 64 84 64H12Q9 64 9 61V11Q9 8 12 8Z" />
      <text x="43" y="45" textAnchor="middle">2+2=</text>
      <text x="72" y="45" textAnchor="middle">5</text>
      <path className="lek-bild-rot" d="M61 52 83 22" />
    </>
  ),
  bescheid: (
    <>
      <circle cx="20" cy="43" r="8.5" /><circle cx="76" cy="43" r="8.5" />
      <path d="M5 66C5 52 35 52 35 66M61 66C61 52 91 52 91 66" />
      <path className="lek-bild-rot" d="M33 6H71Q75 6 75 10V23Q75 27 71 27H43L31 34 35 27H33Q29 27 29 23V10Q29 6 33 6ZM36 13H68M36 20H58" />
    </>
  ),
  hunger: (
    <>
      <circle cx="27" cy="47" r="18" />
      <path d="M20 43V45M34 43V45M20 56Q27 50 34 56" />
      <path className="lek-bild-rot" d="M50 5H88Q92 5 92 9V29Q92 33 88 33H54Q50 33 50 29Z" />
      <circle className="lek-bild-rot" cx="46" cy="37" r="2" />
      <path d="M59 27V17C55 13 59 9 64 10H78C83 9 87 13 83 17V27Z" />
    </>
  ),
  angst: (
    <>
      <circle cx="32" cy="42" r="20" />
      <circle cx="25" cy="38" r="4" /><circle cx="39" cy="38" r="4" />
      <path d="M23 53 27 50 31 53 35 50 39 53 42 50M22 22 19 13M32 20V10M42 22 45 13" />
      <path className="lek-bild-rot" d="M76 2V26M70 28 62 22 58 27M70 32H58M70 36 62 42 59 49M82 28 88 22 92 27M82 32H92M82 36 88 42 91 49" />
      <ellipse className="lek-bild-voll" cx="76" cy="32" rx="6.5" ry="7" />
    </>
  ),
  platz: (
    <>
      <circle cx="46" cy="13" r="7" />
      <path d="M44 21V43H62V63H68M44 28 56 36" />
      <path className="lek-bild-rot" d="M35 20V66M35 48H56M56 48V66" />
    </>
  ),
  foto: (
    <>
      <path d="M17 24H32L37 15H57L62 24H77Q81 24 81 28V60Q81 64 77 64H17Q13 64 13 60V28Q13 24 17 24Z" />
      <circle cx="47" cy="43" r="14" /><circle className="lek-bild-rot" cx="47" cy="43" r="7" />
      <path className="lek-bild-rot" d="M79 16 84 10M85 21 92 19M73 12 74 5" />
    </>
  ),
}

export const BILD_NAMEN = Object.keys(BILDER)

export function Bild({ name }) {
  return <svg className="lek-bild" viewBox="0 0 96 72" aria-hidden="true">{BILDER[name]}</svg>
}

/** Bilderseite am Anfang einer Runde: vier Paare, je mit Beispielsatz. */
export function Bilderseite({ zeigen, titelRef }) {
  return (
    <>
      <h3 className="lek-stichwort lek-stichwort--klein" ref={titelRef} tabIndex={-1}>{zeigen.titel}</h3>
      <p><Text>{zeigen.text}</Text></p>
      <ul className="lek-bilderseite">
        {zeigen.paare.map(([name, paar, satz]) => (
          <li key={name}>
            <Bild name={name} />
            <strong><Text>{paar}</Text></strong>
            <span><Text>{satz}</Text></span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Kleine Bilderleiste über einer Schreibaufgabe. */
export function Bilderleiste({ bilder }) {
  return (
    <ul className="lek-bilderleiste">
      {bilder.map(([name, paar]) => <li key={name}><Bild name={name} /><span>{paar}</span></li>)}
    </ul>
  )
}
