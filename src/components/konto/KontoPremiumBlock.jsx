import { useState, useEffect, useCallback } from 'react'
import { IAP, USES_STORE_BILLING } from '../../plugins/iap.js'
import { restoreIapPurchases } from '../../utils/iapRestore'
import { ENTITLEMENTS_CHANGED_EVENT } from '../../utils/iapTransactionListener'
import CheckoutModal, { PRICE_OPTIONS } from './CheckoutModal'

// Name historisch: gemeint ist „Kauf über den Store der App“ (StoreKit oder Google Play).
const IS_NATIVE = USES_STORE_BILLING

// Stärkstes Kaufargument (Lehrkräfte-Paket) zuerst.
const FEATURES = [
  { label: 'Unterrichtsmaterial',  desc: 'Kompletter Unterrichtsentwurf, Arbeitsblätter in 4 Differenzierungsstufen, Erwartungshorizont & Beamer-Folien – zu jeder Station' },
  { label: 'Klassenraum',          desc: 'Live-Quiz mit der ganzen Klasse – Beitritt per QR-Code, ohne Konto für die Klasse' },
  // „Unbegrenzte Lemmata" beschreibt hier die gekaufte LEISTUNG. Der
  // Feature-Name bleibt „Eigenes Lemma" — Basic hat das Feature ebenfalls,
  // nur auf ein Spiel pro Tag begrenzt.
  { label: 'Unbegrenzte Lemmata',  desc: 'Jeden Modus – auch im Kurs – mit selbst gewählten Wörtern, ohne Tageslimit' },
]

export default function KontoPremiumBlock({ auth, gesamtausgabePermanent, onEntitlementsChanged }) {
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [loginHint, setLoginHint] = useState(false)
  const [restoreStatus, setRestoreStatus] = useState(null) // 'busy' | 'none' | 'not-found' | 'error' | null
  const [restoreMessage, setRestoreMessage] = useState(null)
  const [teaserPrice, setTeaserPrice] = useState(null)

  // Teaser-Preis in der App aus dem Store (Währung des Nutzers) statt
  // hardcoded EUR – auf Nicht-Euro-Storefronts (z. B. CH) stimmt „6,99 €“
  // sonst nicht mit dem Preis im Kauf-Sheet überein.
  useEffect(() => {
    if (!IS_NATIVE || gesamtausgabePermanent) return
    let cancelled = false
    IAP.getProducts({ productIds: PRICE_OPTIONS.map(o => o.productId) })
      .then(({ products }) => {
        if (cancelled) return
        const cheapest = products.find(p => p.id === PRICE_OPTIONS[0].productId)
        if (cheapest?.price) setTeaserPrice(cheapest.price)
      })
      .catch(() => {}) // Fallback bleibt der EUR-Preis
    return () => { cancelled = true }
  }, [gesamtausgabePermanent])

  function handleBuyClick() {
    if (!auth.isLoggedIn) {
      setLoginHint(true)
      return
    }
    setLoginHint(false)
    setCheckoutOpen(true)
  }

  // Permanent zugänglich – Apple verlangt einen sichtbaren Restore-Pfad, ohne
  // dass der Nutzer erst den Kauf-Dialog öffnen muss.
  async function handleRestoreClick() {
    if (restoreStatus === 'busy') return
    // Ohne Session antwortet /iap/restore mit 401, und der Servertext
    // ("Nicht autorisiert") landete wortwoertlich beim Nutzer — genau im
    // Szenario "App geloescht, neu installiert, Kauf wiederherstellen".
    if (!auth.isLoggedIn) {
      setLoginHint(true)
      setRestoreStatus('error')
      setRestoreMessage('Bitte melde dich zuerst an, um deinen Kauf wiederherzustellen.')
      return
    }
    setRestoreStatus('busy')
    setRestoreMessage(null)
    const result = await restoreIapPurchases()
    if (result.ok) {
      await Promise.all([auth.loadSession?.(), onEntitlementsChanged?.()])
      setRestoreStatus(null)
      return
    }
    if (result.reason === 'none')           { setRestoreStatus('none');      setRestoreMessage('Keine früheren Käufe gefunden.') }
    else if (result.reason === 'not-found') { setRestoreStatus('not-found'); setRestoreMessage('Kein gültiger Kauf gefunden.') }
    else                                    { setRestoreStatus('error');     setRestoreMessage(result.message || 'Netzwerkfehler.') }
  }

  const { loadSession } = auth
  // Nach Kauf oder Wiederherstellung beides neu laden: Die Sitzung (/account/me)
  // trägt die Rolle für Karte ①, diese Karte hängt aber am Freischaltstatus aus
  // /account/entitlements (gesamtausgabePermanent) – ohne den zweiten Abruf
  // zeigte sie bis zum nächsten App-Start weiter das Kaufangebot.
  const handleUnlocked = useCallback(() => {
    loadSession?.()
    onEntitlementsChanged?.()
  }, [loadSession, onEntitlementsChanged])
  // Der Store-Listener selbst haengt seit August 2026 global am App-Start
  // (src/utils/iapTransactionListener.js) — hier wird nur noch die Anzeige
  // aktualisiert, wenn dort etwas freigeschaltet wurde.
  useEffect(() => {
    if (!IS_NATIVE) return undefined
    const onChanged = () => { handleUnlocked() }
    window.addEventListener(ENTITLEMENTS_CHANGED_EVENT, onChanged)
    return () => window.removeEventListener(ENTITLEMENTS_CHANGED_EVENT, onChanged)
  }, [handleUnlocked])

  return (
    <li className="test-entry">
      <div className="test-entry-number" aria-hidden="true">
        <span className="test-entry-num-glyph">②</span>
        <span className="test-entry-marginalia">PREMIUM</span>
      </div>
      <div className="test-entry-body">
        <div className="test-entry-head">
          <h2 className="test-headword">Gesamtausgabe</h2>
          <span className="test-ipa">[ɡəˈzamtˌʔaʊ̯sɡaːbə]</span>
        </div>
        <div className="test-entry-grammar">
          <span className="test-pos">Lizenz</span>
          <span className="test-pos-rule" />
          {/* Kategorie analog zu „täglich" bei den Spielmodi – und sachlich
              richtig: Einmalkauf, kein Abo. Nicht „dauerhaft": Die
              Nutzungsbedingungen versprechen Zugang, solange die App läuft.
              „Premium" waere die einzige Stelle, an der das Produkt nicht
              „Gesamtausgabe" heisst. */}
          <span className="test-entry-category">einmalig</span>
        </div>

        {gesamtausgabePermanent ? (
          <>
            <p className="test-definition">
              Unterrichtsmaterial, Klassenraum und unbegrenzt eigene Lemmata.
            </p>
            <ul className="konto-premium-features konto-premium-features--active" aria-label="Enthaltene Funktionen">
              {FEATURES.map(f => (
                <li key={f.label} className="konto-premium-feature">
                  <span className="konto-premium-feature-marker" aria-hidden="true">✓</span>
                  <div className="konto-premium-feature-content">
                    <span className="konto-premium-feature-label">{f.label}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="konto-teacher-note" role="status">
              <p className="konto-teacher-note-title">
                <span className="konto-teacher-note-symbol" aria-hidden="true">§</span>
                Klassenraum aktiv
              </p>
              <p className="konto-teacher-note-text">
                Sitzungen erstellen, starten und live verfolgen.
              </p>
            </div>
          </>
        ) : (
          <>
            <p className="test-definition">
              Alle vier Spielmodi sind frei. Mit der Gesamtausgabe spielst du
              jeden Modus mit selbst gewählten Wörtern – unbegrenzt – plus Klassenraum &amp; Unterrichtsmaterial.
            </p>

            <ul className="konto-premium-features" aria-label="Enthaltene Funktionen">
              {FEATURES.map(f => (
                <li key={f.label} className="konto-premium-feature">
                  <span className="konto-premium-feature-marker" aria-hidden="true">—</span>
                  <div className="konto-premium-feature-content">
                    <span className="konto-premium-feature-label">{f.label}</span>
                    <span className="konto-premium-feature-desc">{f.desc}</span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="konto-subscription-unlock">
              <button className="konto-iap-cta" type="button" onClick={handleBuyClick}>
                <span>Gesamtausgabe freischalten</span>
                <span className="konto-iap-cta-price">ab {teaserPrice || '6,99 €'}</span>
              </button>
              {loginHint && (
                <p className="konto-login-hint" role="alert">
                  Bitte oben anmelden – die Gesamtausgabe wird deinem Konto zugeordnet und gilt dann auf all deinen Geräten.
                </p>
              )}
              {IS_NATIVE && (
                <>
                  <button
                    className="konto-restore-link"
                    type="button"
                    onClick={handleRestoreClick}
                    disabled={restoreStatus === 'busy'}
                  >
                    {restoreStatus === 'busy' ? 'Wird geprüft …' : 'Bereits gekauft? Kauf wiederherstellen'}
                  </button>
                  {restoreMessage && (
                    <p className="konto-restore-note" role="status">{restoreMessage}</p>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={handleUnlocked}
      />
    </li>
  )
}
