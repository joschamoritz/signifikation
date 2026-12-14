import { IAP, USES_STORE_BILLING, USES_STOREKIT, verifyRequest } from '../plugins/iap.js'
import { apiFetch } from './apiFetch'
import { logError } from './logError'

/**
 * Ereignis, das nach einer erfolgreichen Freischaltung gefeuert wird. Die
 * Konto-Ansicht laedt daraufhin die Sitzung neu, damit der Premium-Status
 * sofort sichtbar wird.
 */
export const ENTITLEMENTS_CHANGED_EVENT = 'signifikation:entitlements-changed'

/**
 * Ereignis nach dem Laden einer angemeldeten Sitzung (useKontoAuth). Offene
 * Kaeufe, deren Bestaetigung ohne Anmeldung scheiterte, werden dann erneut
 * abgeglichen.
 */
export const ANGEMELDET_EVENT = 'signifikation:angemeldet'

let started = false

// Transaktionen, deren Server-Bestaetigung gerade laeuft: Start-Listener und
// Abgleich koennen dieselbe Transaktion gleichzeitig liefern.
const inArbeit = new Set()

/**
 * Eine Transaktion beim Server bestaetigen und danach abschliessen.
 * Unfinished bleibt sie, wenn der Server sie nicht annimmt (Netz, keine
 * Anmeldung, anderes Konto) – dann holt der naechste Abgleich sie nach.
 */
async function verarbeite(data) {
  const id = data?.transactionId
  if (!id || inArbeit.has(id)) return
  inArbeit.add(id)
  try {
    const { url, body } = verifyRequest(data)
    const res = await apiFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (!res.ok) return

    // 200 allein genuegt nicht: Gehoert die Transaktion einem anderen Konto,
    // antwortet der Server `unlocked: false` und es wurde nichts
    // freigeschaltet. Dann unfinished lassen, damit Transaction.updates sie
    // nach einem Kontowechsel erneut liefert (Android: unbestaetigt lassen).
    const verifyResult = await res.json().catch(() => ({}))
    // Endgueltig abgelehnt (widerrufen, Familienfreigabe, Sandbox ohne
    // Freigabe): abschliessen, damit Apple sie nicht bei jedem Start erneut
    // liefert. Freigeschaltet ist dabei nichts.
    if (!verifyResult.unlocked && verifyResult.abschliessen) {
      await IAP.finishTransaction({ transactionId: id }).catch((err) => {
        logError('iapTransactionListener.finishTransaction', err)
      })
      return
    }
    if (!verifyResult.unlocked) return

    // Erst nach der Server-Bestaetigung abschliessen — sonst gilt der Kauf
    // bei Apple als erledigt, waehrend er bei uns nie ankam.
    await IAP.finishTransaction({ transactionId: id }).catch((err) => {
      logError('iapTransactionListener.finishTransaction', err)
    })
    window.dispatchEvent(new CustomEvent(ENTITLEMENTS_CHANGED_EVENT))
  } catch (err) {
    logError('iapTransactionListener.verify', err)
  } finally {
    inArbeit.delete(id)
  }
}

/**
 * Offene Kaeufe erneut beim Server bestaetigen. Transaction.updates liefert
 * unfertige Transaktionen nur einmal beim Start; scheitert die Bestaetigung
 * dort oder direkt nach dem Kauf (kein Netz, nicht angemeldet), haette sonst
 * erst der naechste Kaltstart oder der Restore-Knopf geholfen.
 */
export async function gleicheOffeneKaeufeAb() {
  if (!USES_STORE_BILLING) return
  try {
    const { transactions } = await IAP.getUnfinishedTransactions()
    for (const tx of transactions ?? []) await verarbeite(tx)
  } catch (err) {
    logError('iapTransactionListener.abgleich', err)
  }
}

/**
 * Registriert den `transactionUpdate`-Listener des Kauf-Plugins EINMAL beim App-Start.
 *
 * Vorher hing der Listener am Konto-Tab, der erst beim ersten Besuch lazy
 * geladen wird. `Transaction.updates` emittiert unfertige Transaktionen aber
 * direkt beim Kaltstart, und `notifyListeners` verwirft Ereignisse ohne
 * registrierten Empfaenger. Damit gingen genau die Faelle verloren, fuer die
 * der Listener existiert:
 *
 *   - Ask-to-Buy / Familienfreigabe: Eltern geben frei, die App bekommt es nie
 *     mit, der Kauf wird nie verifiziert und nie `finish()`ed.
 *   - Abbruch zwischen Apple-Belastung und Server-Bestaetigung.
 *
 * Dazu der Abgleich offener Kaeufe bei Netz, nach dem Login und (iOS) bei
 * jeder Rueckkehr in die App. Android (IAPPlugin.java) meldet bei Start und
 * Rueckkehr ohnehin alle bezahlten, unbestaetigten Play-Kaeufe – dort
 * zusaetzlich wichtig, weil Google unbestaetigte Kaeufe nach drei Tagen
 * erstattet.
 */
export function initIapTransactionListener() {
  if (!USES_STORE_BILLING || started) return
  started = true

  IAP.addListener('transactionUpdate', verarbeite).catch((err) => {
    logError('iapTransactionListener.addListener', err)
  })

  window.addEventListener('online', () => { gleicheOffeneKaeufeAb() })
  window.addEventListener(ANGEMELDET_EVENT, () => { gleicheOffeneKaeufeAb() })
  if (USES_STOREKIT) {
    import('@capacitor/app')
      .then(({ App }) => App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) gleicheOffeneKaeufeAb()
      }))
      .catch((err) => logError('iapTransactionListener.appStateChange', err))
  }
}
