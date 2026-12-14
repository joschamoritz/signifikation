// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { iap, listeners } = vi.hoisted(() => {
  const listeners = {}
  const iap = {
    addListener: vi.fn((name, cb) => { listeners[name] = cb; return Promise.resolve({ remove: vi.fn() }) }),
    finishTransaction: vi.fn(() => Promise.resolve()),
  }
  return { iap, listeners }
})

vi.mock('../plugins/iap.js', () => ({
  IAP: iap,
  USES_STORE_BILLING: true,
  verifyRequest: (tx) => ({ url: '/api/v1/iap/verify', body: { jwsRepresentation: tx.jwsRepresentation, productId: tx.productId } }),
}))
vi.mock('./apiFetch', () => ({ apiFetch: vi.fn() }))
vi.mock('./logError', () => ({ logError: vi.fn() }))

import { apiFetch } from './apiFetch'
import { initIapTransactionListener, ENTITLEMENTS_CHANGED_EVENT } from './iapTransactionListener'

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

  it('lässt Käufe eines anderen Kontos und Serverfehler offen', async () => {
    apiFetch.mockReturnValueOnce(antwort({ success: true, unlocked: false }))
    await listeners.transactionUpdate(tx)
    apiFetch.mockReturnValueOnce(antwort({ error: 'x' }, 400))
    await listeners.transactionUpdate(tx)
    expect(iap.finishTransaction).not.toHaveBeenCalled()
  })
})
