/**
 * shared/archivKwic.js
 *
 * Belegzeilen des Archiv-Eintrags als Keyword-in-Context: die Basis in der
 * Mitte, der Satz links und rechts davon, Kollokatoren hervorgehoben.
 *
 * Eingang sind die Tokens aus server/belege.js ({ w, ws, hl }). `hl` setzt der
 * Server für Basis und (bei Belegen zu einem Paar) Kollokator; diese Datei
 * entscheidet nur noch, welches markierte Token die Mitte ist und welche Wörter
 * als Kollokator unterstrichen werden. Reine Funktionen ohne DOM, damit Server-
 * und App-Seite dieselbe Zerlegung nutzen können.
 */

const SATZZEICHEN = /[.,;:!?"„“”‚‘’'()[\]«»–—]/g
const nackt = (w) => String(w ?? '').replace(SATZZEICHEN, '').toLowerCase()

const ENDUNGEN_NOMINAL = ['', 'e', 'er', 'es', 'en', 'em', 'n', 's', 'ern', 'ere', 'eren', 'erer', 'eres', 'ste', 'sten']
const ENDUNGEN_VERB = ['en', 'n', 'e', 'st', 't', 'et', 'est', 'te', 'ten', 'test', 'tet', 'end', 'ende', 'enden']

/**
 * Ist `wort` eine Flexionsform von `kollokator`? Bewusst eng: lieber eine
 * unregelmäßige Form übersehen („rief“ zu „rufen“) als ein fremdes Wort
 * unterstreichen („Altar“ zu „alt“).
 */
export function istFormVon(wort, kollokator, pos) {
  const w = nackt(wort)
  const k = String(kollokator ?? '').toLowerCase()
  if (!w || !k) return false
  if (w === k) return true
  if (pos === 'Verb') {
    const stamm = k.endsWith('en') ? k.slice(0, -2) : k.endsWith('n') ? k.slice(0, -1) : k
    if (stamm.length < 2) return false
    if (ENDUNGEN_VERB.some((e) => w === stamm + e)) return true
    return w === `ge${stamm}t` || w === `ge${stamm}et` || w === `ge${stamm}en`
  }
  return w.startsWith(k) && ENDUNGEN_NOMINAL.includes(w.slice(k.length))
}

/** Beginnt das Token mit dem Stamm der Basis? („Erinnerungen“ zu „Erinnerung“) */
function istBasis(token, lemma) {
  const l = String(lemma).toLowerCase()
  const stamm = l.length > 5 ? l.slice(0, l.length - 2) : l
  return nackt(token.w).startsWith(stamm)
}

/** Fügt Tokens zu Abschnitten { t, k } zusammen; `k` = Kollokator. */
function abschnitte(tokens, von, bis, istKollokator) {
  const out = []
  for (let j = von; j <= bis; j++) {
    const k = istKollokator(j)
    const text = (j > von && tokens[j].ws ? ' ' : '') + tokens[j].w
    const letzter = out[out.length - 1]
    if (letzter && !letzter.k && !k) letzter.t += text
    else if (k && text.startsWith(' ')) {
      // Das Leerzeichen gehört nicht in die Unterstreichung.
      if (letzter && !letzter.k) letzter.t += ' '
      else out.push({ t: ' ', k: false })
      out.push({ t: text.slice(1), k: true })
    } else out.push({ t: text, k })
  }
  return out
}

/**
 * Zerlegt einen Beleg in eine KWIC-Zeile.
 *
 * @param {Array<{w:string, ws:boolean, hl:boolean}>} tokens
 * @param {string} lemma  Basis des Eintrags
 * @param {{ kollokatoren?: Array<{kollokator:string, pos:string}>, paar?: boolean, kontext?: number }} [opts]
 *   `kollokatoren`: Wörter, deren Formen unterstrichen werden.
 *   `paar`: Beleg zu einer Verbindung – jedes vom Server markierte Token, das
 *   nicht die Basis ist, gilt als Kollokator.
 *   `kontext`: höchstens so viele Wörter je Seite in der Zeile.
 * @returns {{ links: Array, wort: string, rechts: Array, ganz: Array } | { ganz: Array } | null}
 *   Abschnitte sind { t, k?, b? }; `b` = Basis (nur in `ganz`). Ohne erkennbare
 *   Basis nur `ganz`.
 */
export function kwicZeile(tokens, lemma, { kollokatoren = [], paar = false, kontext = 10 } = {}) {
  if (!Array.isArray(tokens) || !tokens.length) return null
  let i = tokens.findIndex((t) => t.hl && istBasis(t, lemma))
  if (i < 0) i = tokens.findIndex((t) => istBasis(t, lemma))

  const istKollokator = (j) => {
    if (j === i) return false
    const t = tokens[j]
    if (paar && t.hl && !istBasis(t, lemma)) return true
    return kollokatoren.some((k) => istFormVon(t.w, k.kollokator, k.pos))
  }
  const letzte = tokens.length - 1
  if (i < 0) return { ganz: abschnitte(tokens, 0, letzte, istKollokator) }

  const von = Math.max(0, i - kontext)
  const bis = Math.min(letzte, i + kontext)
  const links = i > 0 ? abschnitte(tokens, von, i - 1, istKollokator) : []
  const rechts = i < letzte ? abschnitte(tokens, i + 1, bis, istKollokator) : []
  if (von > 0) links.unshift({ t: '… ', k: false })
  if (bis < letzte) rechts.push({ t: ' …', k: false })

  const ganz = [
    ...(i > 0 ? [...abschnitte(tokens, 0, i - 1, istKollokator), { t: ' ', k: false }] : []),
    { t: tokens[i].w, b: true },
    ...(i < letzte ? [{ t: ' ', k: false }, ...abschnitte(tokens, i + 1, letzte, istKollokator)] : []),
  ]
  return { links, wort: tokens[i].w, rechts, ganz }
}
