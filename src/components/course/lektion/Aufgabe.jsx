// Eine Aufgabe einer Kursstation: Frage, Antwortbereich je Typ, Rückmeldung.
// Den Zustand hält Lektion.jsx; hier kommt nur der Durchgang `t` herein
// ({ x, a, st, msg }, siehe logik.js) und jede Eingabe geht über onAntwort.
import { useContext, useId, useRef, useState } from 'react'
import { Bild, Bilderleiste } from './Bilder'
import PaarKarte from './PaarKarte'
import { Balken, Beleg, Formel, HilfeKontext, Nachschlagen, Pfeil, Probe, Quotient, Tabelle, Text, Verben, VerdeckteBelege } from './Bausteine'
import { dez, offen, pruefeVerb, rangliste, reglerText, satzStimmt, schreibt, setzePunkt, zahl } from './logik'

const ohneMarken = (s) => s.replace(/[~*]/g, '')

function Wahl({ x, t, onAntwort }) {
  const zu = !offen(t)
  const gewaehlt = x.mehr ? t.a ?? [] : [t.a]
  const tippe = (i) => {
    if (!x.mehr) return onAntwort(i)
    return onAntwort(gewaehlt.includes(i) ? gewaehlt.filter((j) => j !== i) : [...gewaehlt, i])
  }
  return (
    <div className="lek-optionen" role="group" aria-label="Antworten">
      {x.opt.map((o, i) => {
        const gew = gewaehlt.includes(i)
        const klasse = zu && o.ok ? ' ist-richtig' : zu && gew ? ' ist-falsch' : ''
        return (
          <button key={o.t} type="button" className={`lek-opt${klasse}`} aria-pressed={gew} disabled={zu} onClick={() => tippe(i)}>
            <span><Text>{o.t}</Text></span>
            {zu && o.ok && <em>richtig</em>}
          </button>
        )
      })}
    </div>
  )
}

function Zuordnen({ x, t, onAntwort }) {
  const zu = !offen(t)
  const a = t.a ?? []
  const tippe = (i, ziel) => onAntwort(x.paare.map((_, k) => (k === i ? ziel : a[k])))
  return (
    <div className="lek-optionen">
      {x.paare.map(([wort, richtig, bild], i) => (
        <div className={`lek-zeile${x.breit ? ' lek-zeile--breit' : ''}${bild ? ' lek-zeile--bild' : ''}`} key={wort}>
          {bild && <Bild name={bild} />}
          {x.breit ? <span><Text>{wort}</Text></span> : <strong><Text>{wort}</Text></strong>}
          <div className="lek-ziele" role="group" aria-label={ohneMarken(wort).replace('___', 'Lücke')}>
            {x.ziele.map((name, ziel) => {
              const klasse = !zu ? '' : ziel === richtig ? 'ist-richtig' : a[i] === ziel ? 'ist-falsch' : ''
              return (
                <button key={name} type="button" className={klasse} aria-pressed={a[i] === ziel} disabled={zu} onClick={() => tippe(i, ziel)}>
                  {name}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

const Werte = ({ p }) => (
  <p className="lek-werte" aria-live="polite">
    {p
      ? <><strong>{p.w}</strong> {zahl(p.f)} Belege, logDice {dez(p.d)}</>
      : 'Tippe einen Punkt an, dann siehst du seine Werte.'}
  </p>
)

function KarteLesen({ x, t, onAntwort }) {
  if (!offen(t)) return <PaarKarte karte={x.karte} treffer={x.ziel} grenze={x.grenze} gewaehlt={t.a ?? []} />
  const a = t.a ?? []
  const tippe = (wort) => {
    const neu = a.includes(wort) ? a.filter((w) => w !== wort) : [...a, wort]
    onAntwort(x.anzahl ? neu.slice(-x.anzahl) : neu)
  }
  return (
    <>
      <PaarKarte karte={x.karte} gewaehlt={a} onWahl={tippe} />
      <Werte p={x.karte.p.find((q) => q.w === a.at(-1))} />
    </>
  )
}

/** Text, in dem das Unpassende angetippt wird; danach steht das Richtige daneben. */
function Finden({ x, t, onAntwort }) {
  const zu = !offen(t)
  const a = t.a ?? []
  const tippe = (i) => onAntwort(a.includes(i) ? a.filter((j) => j !== i) : [...a, i])
  return (
    <p className={`lek-text${x.zeilen ? ' lek-text--zeilen' : ''}`}>
      {x.saetze.map((s, i) => {
        // Das Satzzeichen bleibt am Wort, sonst steht es auf schmalen Geräten allein am Zeilenanfang.
        const [, zeichen, rest] = /^([.,!?]*)(.*)$/.exec(s.danach)
        return (
          <span key={s.davor}>
            <Text>{s.davor}</Text>{' '}
            {!x.zeilen && zu && s.falsch && <><del>{s.wort}</del>{' '}</>}
            <span className="lek-fest">
              {x.zeilen && <>{x.zeilen} {zu && s.falsch && <><del>{s.wort}</del>{' '}</>}</>}
              {!zu && <button type="button" aria-pressed={a.includes(i)} onClick={() => tippe(i)}>{s.wort}</button>}
              {zu && (s.falsch ? <ins>{s.gut}</ins> : s.wort)}
              {zeichen}
            </span>
            <Text>{rest}</Text>{' '}
          </span>
        )
      })}
    </p>
  )
}

/** Sätze, in denen ein schiefes Verb durch ein selbst getipptes ersetzt wird. */
function Ersetzen({ x, t, werk, onAntwort, onPruefen }) {
  const [auf, setAuf] = useState(null)
  const zu = !offen(t)
  const a = t.a ?? []
  const tippe = (i, wort) => onAntwort(x.saetze.map((_, k) => (k === i ? wort : a[k] ?? '')))
  return (
    <div className="lek-optionen">
      {x.saetze.map((s, i) => {
        const [davor, alt, danach, nomen, gut] = s
        // Ein Urteil gilt nur, solange das geprüfte Wort noch dasteht.
        const urteil = t.zuletzt && t.zuletzt[i] === a[i] ? pruefeVerb(s, a[i]) : null
        const loesung = urteil?.ok ? a[i].trim() : gut[0][0]
        const auch = gut.map(([w]) => w).filter((w) => w !== loesung)
        const hinweis = !zu && (urteil?.form ?? urteil?.hinweis)
        const [, zeichen, rest] = /^([.,:!?]*)(.*)$/.exec(danach)
        return (
          <div className="lek-ersatz" key={nomen}>
            <p>
              <Text>{davor}</Text> <del>{alt}</del>{' '}
              <span className="lek-fest">
                {zu
                  ? <ins>{loesung}</ins>
                  : (
                    <input
                      type="text"
                      lang="de"
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck="false"
                      aria-label={`Besseres Verb für „${nomen}“`}
                      aria-describedby={hinweis ? `hinweis-${i}` : undefined}
                      className={urteil?.ok ? 'ist-richtig' : undefined}
                      value={a[i] ?? ''}
                      onChange={(e) => tippe(i, e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') onPruefen() }}
                    />
                  )}
                {zeichen}
              </span>
              <Text>{rest}</Text>
            </p>
            {zu && auch.length > 0 && <p className="lek-klein">Auch möglich: {auch.join(', ')}</p>}
            {!zu && urteil?.ok && <p className="lek-ersatz-gut">Passt.</p>}
            {hinweis && <p className="lek-ersatz-hinweis" id={`hinweis-${i}`}><Text>{hinweis}</Text></p>}
            <button type="button" className="lek-auf" aria-expanded={auf === i} onClick={() => setAuf(auf === i ? null : i)}>„{nomen}“ nachschlagen</button>
            {auf === i && <Verben werk={werk} nomen={nomen} fest={x.nachschlagen.fest} />}
          </div>
        )
      })}
    </div>
  )
}

/** Satz aus Teilen: Antippen setzt ein Wort ans Ende, noch einmal antippen nimmt es heraus. */
function Bauen({ x, t, onAntwort }) {
  const zu = !offen(t)
  const a = t.a ?? []
  const tippe = (i, k) => {
    const folge = a[i] ?? []
    onAntwort(x.saetze.map((_, j) => (j !== i ? a[j] ?? [] : folge.includes(k) ? folge.filter((m) => m !== k) : [...folge, k])))
  }
  return (
    <div className="lek-optionen">
      {x.saetze.map((s, i) => {
        const folge = a[i] ?? []
        const richtig = zu && satzStimmt(s, folge)
        const worte = zu && !richtig ? s.teile : folge.map((k) => s.karten[k])
        return (
          <div className="lek-bau" key={s.vor} role="group" aria-label={`Satz ${i + 1}: ${s.vor}`}>
            <p aria-live="polite">
              {s.vor} <b className={zu ? 'ist-richtig' : undefined}>{worte.join(' ')}</b>
              {worte.length < s.teile.length ? <span className="lek-bau-rest"> {s.teile.slice(worte.length).map((_, n) => <i key={n} />)}</span> : '.'}
            </p>
            {!zu && (
              <div className="lek-bau-karten">
                {s.karten.map((k, n) => <button key={k} type="button" aria-pressed={folge.includes(n)} onClick={() => tippe(i, n)}>{k}</button>)}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function KarteSetzen({ x, t, onAntwort }) {
  const zu = !offen(t)
  const a = t.a ?? { o: {}, w: x.setz[0].w }
  const punkte = zu ? x.setz : x.setz.filter((q) => a.o[q.w]).map((q) => ({ w: q.w, lage: q.lage, ...a.o[q.w] }))
  const schieben = (mal, plus) => {
    const p = a.o[a.w] ?? { f: Math.sqrt(x.karte.x[0] * x.karte.x[1]), d: (x.karte.y[0] + x.karte.y[1]) / 2 }
    onAntwort(setzePunkt(x, a, p.f * mal, p.d + plus, true))
  }
  return (
    <>
      <div className="lek-optionen" role="group" aria-label="Paar auswählen">
        {x.setz.map((q) => (
          <button key={q.w} type="button" className="lek-opt" aria-pressed={!zu && a.w === q.w} disabled={zu} onClick={() => onAntwort({ ...a, w: q.w })}>
            <b>{q.t}</b>
            <span className="lek-klein">{zahl(q.f)} Belege, logDice {dez(q.d)}</span>
          </button>
        ))}
      </div>
      {zu
        ? <PaarKarte karte={x.karte} punkte={punkte} treffer={x.setz.map((q) => q.w)} />
        : (
          <>
            <PaarKarte karte={x.karte} punkte={punkte} gewaehlt={[a.w]} onSetzen={(f, d) => onAntwort(setzePunkt(x, a, f, d))} onSchieben={schieben} />
            <p className="lek-klein">
              Tippe auf die Karte, um „{x.setz.find((q) => q.w === a.w).t}“ zu setzen. Mit der Tastatur: Karte anwählen, dann die Pfeiltasten.
            </p>
          </>
        )}
    </>
  )
}

function Rechnen({ x, t, onAntwort, onPruefen }) {
  const id = useId()
  return (
    <>
      {x.formel ? <Quotient teile={x.formel} /> : <Formel />}
      <div className="lek-rechnung">
        <label htmlFor={id}>{x.label ?? 'logDice'} ≈</label>
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={t.a ?? ''}
          disabled={!offen(t)}
          onChange={(e) => onAntwort(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onPruefen() }}
        />
      </div>
    </>
  )
}

const ZWECKE = [['lw', 'Lernwörterbuch'], ['qz', 'Quiz']]

function Regler({ a, partner, onAntwort }) {
  const r = a.r ?? 5
  return (
    <>
      <div>
        <div className="lek-pole"><span>Frequenz</span><span>{reglerText(r)}</span><span>logDice</span></div>
        <input
          type="range"
          min="0"
          max="10"
          step="1"
          value={r}
          aria-label="Gewicht zwischen Frequenz und logDice"
          aria-valuetext={reglerText(r)}
          onChange={(e) => onAntwort({ ...a, r: Number(e.target.value) })}
        />
        <Tabelle tabelle={{
          k: ['Platz und Wort', 'Frequenz', 'logDice'],
          z: rangliste(partner, r).map((p, i) => [`${i + 1} ${p.w}`, zahl(p.f), dez(p.d.toFixed(1))]),
        }} />
      </div>
      <div>
        {ZWECKE.map(([k, name]) => (
          <div className="lek-zeile" key={k}>
            <span>{name}: <b>{a[k] == null ? 'noch offen' : reglerText(a[k])}</b></span>
            <button type="button" className="lek-cta" aria-label={`Einstellung für ${name} übernehmen`} onClick={() => onAntwort({ ...a, r, [k]: r })}>
              Übernehmen<Pfeil />
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

function Schreiben({ x, t, partner, rueckRef, onAntwort }) {
  const { hilfe } = useContext(HilfeKontext)
  const id = useId()
  const feld = useRef(null)
  // Der gewählte Kartenpunkt dient nur dem Nachsehen, er gehört nicht zur Antwort.
  const [punkt, setPunkt] = useState(null)
  const zu = !offen(t)
  const a = t.a ?? {}
  const text = a.text ?? ''
  const anfang = (s) => {
    onAntwort({ ...a, text: text + (text && !/\s$/.test(text) ? ' ' : '') + s })
    feld.current?.focus()
  }
  return (
    <>
      {x.lesen && (
        <>
          <PaarKarte karte={x.karte} gewaehlt={punkt ? [punkt] : []} onWahl={setPunkt} />
          <Werte p={x.karte.p.find((q) => q.w === punkt)} />
        </>
      )}
      {x.typ === 'regler' && <Regler a={a} partner={partner} onAntwort={onAntwort} />}
      {hilfe && !zu && (
        <div>
          <p className="lek-klein">Satzanfänge, zum Einfügen antippen:</p>
          <div className="lek-anfaenge">
            {x.anfang.map((s) => <button key={s} type="button" onClick={() => anfang(s)}>{s.trim()} …</button>)}
          </div>
        </div>
      )}
      <div>
        <label className="lek-feld" htmlFor={id}>Dein Text</label>
        <textarea id={id} ref={feld} lang="de" placeholder={x.platz} value={text} onChange={(e) => onAntwort({ ...a, text: e.target.value })} />
      </div>
      {zu && (
        <>
          <div ref={rueckRef} className="lek-rueck lek-rueck--loesung" role="status">
            <b>So könnte es aussehen</b>
            <p><Text>{x.muster}</Text></p>
            {x.belege?.map((b) => <Beleg key={b[0]} beleg={b} />)}
          </div>
          <div>
            <p className="lek-klein">Vergleiche und hake ab, was auf deinen Text zutrifft. Du kannst ihn oben noch ändern.</p>
            {x.punkte.map((p, i) => (
              <label className="lek-haken" key={p}>
                <input type="checkbox" checked={!!a.h?.[i]} onChange={(e) => onAntwort({ ...a, h: { ...a.h, [i]: e.target.checked } })} />
                <span>{p}</span>
              </label>
            ))}
          </div>
        </>
      )}
    </>
  )
}

const TYP = { wahl: Wahl, zuordnen: Zuordnen, karte: KarteLesen, finden: Finden, ersetzen: Ersetzen, bauen: Bauen, setzen: KarteSetzen, rechnen: Rechnen, text: Schreiben, regler: Schreiben }

function Rueckmeldung({ x, t, letzteRunde }) {
  if (t.msg) {
    const teil = t.msg.art === 'teil'
    const titel = teil ? 'Fast fertig'
      : x.milde ? 'Das geht auch. Schau noch einmal auf den Ton.'
        : 'Noch nicht. Du hast einen zweiten Versuch.'
    return (
      <div className={`lek-rueck${teil ? ' lek-rueck--gut' : ''}`}>
        <b>{titel}</b>
        <p><Text>{t.msg.text}</Text></p>
      </div>
    )
  }
  if (offen(t)) return null
  const gut = t.st === 'geloest'
  const titel = gut ? 'Richtig'
    : letzteRunde ? 'Die Lösung. Du kannst die Aufgabe am Ende wiederholen.'
      : 'Die Lösung. Die Aufgabe kommt am Ende noch einmal.'
  return (
    <div className={`lek-rueck ${gut ? 'lek-rueck--gut' : 'lek-rueck--loesung'}`}>
      <b>{titel}</b>
      <p><Text>{x.loesung}</Text></p>
      {x.balken && <Balken werte={x.balken} />}
      {x.belege?.map((b) => <Beleg key={b[0]} beleg={b} />)}
    </div>
  )
}

export default function Aufgabe({ t, partner, werk, letzteRunde, rueckRef, onAntwort, onPruefen }) {
  const { x } = t
  const Antwort = TYP[x.typ]
  return (
    <>
      {x.bilder && <Bilderleiste bilder={x.bilder} />}
      {x.kwic && <VerdeckteBelege gruppen={x.kwic} aufgedeckt={!offen(t)} />}
      {x.listen && (
        <div className="lek-listen">
          {x.listen.map(({ name, woerter }) => (
            <div key={name}>
              <h4>Liste {name}</h4>
              <ol>{woerter.map((w) => <li key={w}>{w}</li>)}</ol>
            </div>
          ))}
        </div>
      )}
      {x.probe && <Probe gruppen={x.probe} />}
      {x.tabelle && <Tabelle tabelle={x.tabelle} />}
      {x.tabelle2 && <Tabelle tabelle={x.tabelle2} links />}
      {x.nachschlagen?.nomen && <Nachschlagen werk={werk} {...x.nachschlagen} />}
      <Antwort x={x} t={t} partner={partner} werk={werk} rueckRef={rueckRef} onAntwort={onAntwort} onPruefen={onPruefen} />
      {/* Schreibaufgaben zeigen ihren Vergleichstext selbst und bekommen dort den Blick. */}
      {!schreibt(x) && (
        <div ref={rueckRef} className="lek-rueckplatz" aria-live="polite">
          <Rueckmeldung x={x} t={t} letzteRunde={letzteRunde} />
        </div>
      )}
    </>
  )
}
