// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { iap, listeners } = vi.hoisted(() => {
  const listeners = {}
  const iap = {
    addListener: vi.fn((name, cb) => { listeners[name] = cb; return Promise.resolve({ remove: vi.fn() }) }),
    finishTransaction: vi.fn(() => Promise.resolve()),
    getUnfinishedTransactions: vi.fn(() => Promise.resolve({ transactions: [] })),
  }
  return { iap, listeners }
})

vi.mock('../plugins/iap.js', () => ({
  IAP: iap,
  USES_STORE_BILLING: true,
  USES_STOREKIT: false,
  verifyRequest: (tx) => ({ url: '/api/v1/iap/verify', body: { jwsRepresentation: tx.jwsRepresentation, productId: tx.productId } }),
}))
vi.mock('./apiFetch', () => ({ apiFetch: vi.fn() }))
vi.mock('./logError', () => ({ logError: vi.fn() }))

import { apiFetch } from './apiFetch'
import { initIapTransactionListener, ENTITLEMENTS_CHANGED_EVENT, ANGEMELDET_EVENT, gleicheOffeneKaeufeAb } from './iapTransactionListener'

const antwort = (body, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
const tx = { productId: 'de.signifikation.gesamtausgabe.korpus', transactionId: '42', jwsRepresentation: 'jws' }

initIapTransactionListener()

beforeEach(() => { vi.clearAllMocks() })

describe('iapTransactionListener', () => {
  it('schließt nach der Freischaltung ab und meldet die Änderung', async () => {
    apiFetch.mockReturnValue(antwort({ success: true, unlocked: true }))
    const geaendert = vi.fn()
    window.addEventListener(ENTITLEMENTS_CHANGED_EVENT, geaendert, { once: true })
    await listeners.transactionUpdate(tx)
    expect(iap.finishTransaction).toHaveBeenCalledWith({ transactionId: '42' })
    expect(geaendert).toHaveBeenCalled()
  })

  it('schließt endgültig abgelehnte Transaktionen ab, ohne etwas freizuschalten', async () => {
    apiFetch.mockReturnValue(antwort({ success: true, unlocked: false, abschliessen: true }))
    const geaendert = vi.fn()
    window.addEventListener(ENTITLEMENTS_CHANGED_EVENT, geaendert, { once: true })
    await listeners.transactionUpdate(tx)
    expect(iap.finishTransaction).toHaveBeenCalledWith({ transactionId: '42' })
    expect(geaendert).not.toHaveBeenCalled()
    window.removeEventListener(ENTITLEMENTS_CHANGED_EVENT, geaendert)
  })

  it('gleicht offene Käufe nach dem Login und bei Netz erneut ab', async () => {
    iap.getUnfinishedTransactions.mockResolvedValue({ transactions: [tx] })
    apiFetch.mockReturnValue(antwort({ success: true, unlocked: true }))

    window.dispatchEvent(new CustomEvent(ANGEMELDET_EVENT))
    await vi.waitFor(() => expect(iap.finishTransaction).toHaveBeenCalledTimes(1))
    window.dispatchEvent(new Event('online'))
    await vi.waitFor(() => expect(iap.finishTransaction).toHaveBeenCalledTimes(2))
    expect(iap.getUnfinishedTransactions).toHaveBeenCalledTimes(2)
  })

  it('bestätigt dieselbe Transaktion nicht doppelt, wenn Listener und Abgleich gleichzeitig liefern', async () => {
    iap.getUnfinishedTransactions.mockResolvedValue({ transactions: [tx] })
    let freigeben
    apiFetch.mockReturnValue(new Promise((r) => { freigeben = () => r({ ok: true, status: 200, json: () => Promise.resolve({ unlocked: true }) }) }))

    const listener = listeners.transactionUpdate(tx)
    const abgleich = gleicheOffeneKaeufeAb()
    freigeben()
    await Promise.all([listener, abgleich])
    expect(apiFetch).toHaveBeenCalledTimes(1)
    expect(iap.finishTransaction).toHaveBeenCalledTimes(1)
  })

  it('lässt Käufe eines anderen Kontos und Serverfehler offen', async () => {
    apiFetch.mockReturnValueOnce(antwort({ success: true, unlocked: false }))
    await listeners.transactionUpdate(tx)
    apiFetch.mockReturnValueOnce(antwort({ error: 'x' }, 400))
    await listeners.transactionUpdate(tx)
    expect(iap.finishTransaction).not.toHaveBeenCalled()
  })
})
