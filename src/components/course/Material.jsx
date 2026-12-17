// Arbeitsblätter, Lösungen, Entwürfe und Folien zum Herunterladen: im Kurs-Tab
// (#kurs/material) und im Klassenraum (classroom/einstieg/Arbeitsblaetter.jsx).
//
//
// Das Material gehört zu den archivierten Stationen s1 bis s5 und bleibt im Angebot,
// bis es Blätter zu den neuen Stationen gibt. Es ist Teil der Gesamtausgabe
// (requirePremium), das Üben selbst bleibt frei.
import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { API } from '../../config'
import { apiGet } from '../../api/client'
import { useUnterseite } from '../../hooks/useUnterseite'
import '../../styles/course.css'
import { downloadAuthenticatedPdf } from '../../utils/downloadPdf'
import NiveauSwitcher from './NiveauSwitcher'
import { NIVEAU_LABELS } from './useGlobalNiveau'

// Themen der Blätter: Titel und Nummer wie auf den Blättern selbst.
const THEMEN = [
  { id: 's1', nr: '①', titel: 'Wortpartner', ziel: 'Feste Wortpaare im Alltag und in eigenen Texten erkennen und belegen.' },
  { id: 's2', nr: '②', titel: 'Wortfunktionen', ziel: 'Wortarten bestimmen und sehen, aus welchen Bausteinen Wortpaare bestehen.' },
  { id: 's3', nr: '③', titel: 'Abhängigkeiten', ziel: 'Subjekt, Objekt und Attribut im Satz finden und mit Proben prüfen.' },
  { id: 's4', nr: '④', titel: 'Annotation', ziel: 'Verstehen, wie ein Korpus zählt: Frequenz, logDice und die Grenzen der Methode.' },
  { id: 's5', nr: '⑤', titel: 'Korpusbelege', ziel: 'Eine Vermutung über Sprache am Korpus prüfen und dazu Stellung nehmen.' },
]

export default function Material({ niveau, onNiveau, gesamtausgabe, onBack, onNavigateToKonto, backLabel = 'Zurück zum Lernpfad', aktiv = true }) {
  useUnterseite(onBack, aktiv)
  const [auf, setAuf] = useState(null)
  const titel = useRef(null)
  useEffect(() => { titel.current?.focus({ preventScroll: true }) }, [])

  return (
    <div className="test-page course-page">
      <div className="test-wrapper">
        <div className="course-detail">
          <header className="course-topbar">
            <button type="button" className="back-btn" onClick={onBack} aria-label={backLabel}>
              <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true"><path d="M8.5 1L1.5 8L8.5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <h2 className="course-topbar-title" ref={titel} tabIndex={-1}>Arbeitsblätter</h2>
          </header>
          <div className="kurs-material">
            <p>
              Fünf Themen zum Ausdrucken, in vier Stufen und mit Lösungen. Die Blätter stammen aus
              der ersten Fassung des Kurses: Sie üben dieselben Inhalte, folgen aber nicht genau den
              Stationen in der App.
            </p>
            {gesamtausgabe
              ? <NiveauSwitcher niveau={niveau} onChange={onNiveau} label="Stufe" />
              : <MaterialPremiumNotice onNavigateToKonto={onNavigateToKonto} />}
            <ul className="kurs-material-themen">
              {THEMEN.map((t) => (
                <li key={t.id}>
                  <h3>
                    {gesamtausgabe
                      ? (
                        <button type="button" aria-expanded={auf === t.id} onClick={() => setAuf(auf === t.id ? null : t.id)}>
                          <span><span aria-hidden="true">{t.nr} </span>{t.titel}</span>
                        </button>
                      )
                      : <><span aria-hidden="true">{t.nr} </span>{t.titel}</>}
                  </h3>
                  <p>{t.ziel}</p>
                  {auf === t.id && <MaterialPanel stationId={t.id} niveau={niveau} gesamtausgabe={gesamtausgabe} />}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

// Material-Arten → Klartext + Reihenfolge der Download-Karten (IA-Reihenfolge:
// Arbeitsblatt · Lösung · Unterrichtsentwurf · Beamer).
const KIND_META = {
  arbeitsblatt:      { label: 'Arbeitsblatt',              hint: 'Aufgabenblatt der gewählten Stufe' },
  loesung:           { label: 'Lösung / Erwartungshorizont', hint: 'Musterlösung und Bewertungshinweise' },
  unterrichtsentwurf:{ label: 'Unterrichtsentwurf',         hint: 'Dreiklang und Stundenverlauf' },
  beamer:            { label: 'Beamer-Folien',              hint: 'Präsentationsfolien im Querformat' },
}
const KIND_ORDER = ['arbeitsblatt', 'loesung', 'unterrichtsentwurf', 'beamer']

// PDF/DOCX-Geschwister derselben Art+Stufe (gleicher `kind`+`level`, unterscheidet
// sich nur über die Dateiendung in fileRef) zu EINER Karte mit mehreren Download-
// Chips zusammenfassen, statt sie als zwei eigenständige Karten zu listen.
const FORMAT_ORDER = ['pdf', 'docx']
function formatOf(material) {
  return material.fileRef?.toLowerCase().endsWith('.docx') ? 'docx' : 'pdf'
}

function groupMaterials(materials) {
  const groups = new Map()
  for (const material of materials) {
    const key = `${material.kind}__${material.level ?? ''}`
    if (!groups.has(key)) groups.set(key, { kind: material.kind, level: material.level, items: [] })
    groups.get(key).items.push(material)
  }
  return [...groups.values()]
    .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
    .map((group) => ({
      ...group,
      items: [...group.items].sort(
        (a, b) => FORMAT_ORDER.indexOf(formatOf(a)) - FORMAT_ORDER.indexOf(formatOf(b)),
      ),
    }))
}

// ── Bereich „Material“ — PDF-Download-Karten (Premium) ──────────────────
// Das Material (Arbeitsblätter/Lösungen/Entwürfe/Beamer) ist der Premium-Teil
// des Kurses; Üben bleibt frei. Ohne Gesamtausgabe → Upsell statt Laden.
export function MaterialPanel({ stationId, niveau, goal, gesamtausgabe = false, onNavigateToKonto }) {
  const [materials, setMaterials] = useState([])
  const [state, setState] = useState('loading')
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    if (!gesamtausgabe) return undefined // kein Premium → gar nicht erst laden
    let cancelled = false
    const controller = new AbortController()
    setState('loading')
    ;(async () => {
      try {
        const json = await apiGet(
          `${API}/course/stations/${stationId}/materials?level=${niveau}`,
          { signal: controller.signal },
        )
        if (cancelled) return
        setMaterials(json.materials ?? [])
        setState('ready')
      } catch (err) {
        if (cancelled || err?.name === 'AbortError') return
        setState('error')
      }
    })()
    return () => { cancelled = true; controller.abort() }
  }, [stationId, niveau, gesamtausgabe, retryToken])

  return (
    <section className="course-panel course-panel--material">
      {/* Lernziel der Station — bewusst nur hier im Lehrkraft-Bereich, nicht
          mehr über jeder Übungsseite (steht schon auf der Kurs-Startseite). */}
      {goal && <p className="course-panel-lead">{goal}</p>}

      {!gesamtausgabe && <MaterialPremiumNotice onNavigateToKonto={onNavigateToKonto} />}

      {gesamtausgabe && state === 'loading' && <p className="course-muted">Lädt …</p>}
      {state === 'error' && (
        <p className="course-detail-error" role="alert">
          Material konnte nicht geladen werden.
          <button
            type="button"
            className="course-detail-error-retry"
            onClick={() => setRetryToken((t) => t + 1)}
          >
            Erneut versuchen
          </button>
        </p>
      )}
      {state === 'ready' && materials.length === 0 && (
        <p className="course-muted">
          Die Materialien für <strong>{NIVEAU_LABELS[niveau]}</strong> werden
          gerade vorbereitet.
        </p>
      )}
      {state === 'ready' && materials.length > 0 && (
        <ul className="course-materials">
          {groupMaterials(materials).map((group) => (
            <MaterialCard
              key={`${group.kind}__${group.level ?? ''}`}
              stationId={stationId}
              group={group}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

// Eine Karte pro Art+Stufe (Arbeitsblatt/Lösung/…), mit einem Download-Chip je
// verfügbarem Format (PDF, ggf. DOCX) nebeneinander — statt zwei eigenständigen
// Karten für dieselbe Aufgabe.
function MaterialCard({ stationId, group }) {
  const meta = KIND_META[group.kind] ?? { label: group.kind, hint: '' }
  return (
    <li className="course-material">
      <div className="course-material-card">
        <div className="course-material-text">
          <span className="course-material-kind">{meta.label}</span>
          {group.level && (
            <span className="course-material-level">{NIVEAU_LABELS[group.level] ?? group.level}</span>
          )}
          {meta.hint && <span className="course-material-hint">{meta.hint}</span>}
        </div>
        <div className="course-material-formats">
          {group.items.map((material) => (
            <MaterialFormatLink
              key={material.id}
              stationId={stationId}
              material={material}
              kindLabel={meta.label}
            />
          ))}
        </div>
      </div>
    </li>
  )
}

function MaterialFormatLink({ stationId, material, kindLabel }) {
  const href = `${API}/course/stations/${stationId}/materials/${encodeURIComponent(material.id)}/download`
  const format = formatOf(material)
  const filename = `${material.kind}${material.level ? `-${material.level}` : ''}.${format}`
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  // In der nativen App trägt ein normaler <a href download> keinen Bearer-Header
  // (Cookies sind cross-origin) → 401. Dort den Klick abfangen und die Datei über
  // apiFetch (mit Bearer) holen + nativ teilen. Im Web bleibt der Anchor mit
  // Cookie-Auth unverändert.
  const onClick = async (e) => {
    if (!Capacitor.isNativePlatform()) return
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      await downloadAuthenticatedPdf(href, filename)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <a
      className={`course-material-format-link${failed ? ' course-material-format-link--failed' : ''}`}
      href={href}
      download
      onClick={onClick}
      aria-busy={busy || undefined}
    >
      <span className="course-material-format">{format.toUpperCase()}</span>
      <span className="course-material-arrow" aria-hidden="true">{busy ? '…' : failed ? '!' : '↓'}</span>
      <span className="sr-only">
        {kindLabel} als {format.toUpperCase()}
        {failed ? ' – Download fehlgeschlagen, erneut versuchen' : ' herunterladen'}
      </span>
    </a>
  )
}

// ── Premium-Upsell für den Material-Bereich (403) ───────────────────────
function MaterialPremiumNotice({ onNavigateToKonto }) {
  return (
    <div className="course-unlock">
      <p className="course-head-category">Gesamtausgabe</p>
      <h2 className="course-head-title">Unterrichtsmaterial ist Teil der Gesamtausgabe</h2>
      <p className="course-head-goal">
        Unterrichtsentwurf, Arbeitsblätter in vier Differenzierungsstufen,
        Erwartungshorizont und Beamer-Folien sind mit der Gesamtausgabe
        freigeschaltet. Das Üben bleibt für dich kostenlos.
      </p>
      {onNavigateToKonto && (
        <button type="button" className="test-cta" onClick={onNavigateToKonto}>
          Zur Gesamtausgabe <span className="test-cta-arrow" aria-hidden="true">›</span>
        </button>
      )}
    </div>
  )
}
