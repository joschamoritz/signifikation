import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { createHash } from 'node:crypto'
import logger from '../logger.js'
import { findParticipantByToken } from '../classroom/store.js'

// Custom Store mit auto-cleanup für Memory-Leak-Prävention
class CleanupStore {
  constructor(windowMs = 60_000) {
    this.hits = new Map()
    this.windowMs = windowMs
    // Cleanup alle 10 Minuten: entferne Einträge älter als 2x windowMs
    this.cleanupInterval = setInterval(() => this._cleanup(), 10 * 60_000)
    this.cleanupInterval.unref() // dont keep process alive
  }

  _cleanup() {
    const now = Date.now()
    let cleaned = 0
    for (const [key, data] of this.hits.entries()) {
      if (now - data.resetTime.getTime() > this.windowMs * 2) {
        this.hits.delete(key)
        cleaned++
      }
    }
    if (cleaned > 0) {
      logger.debug({ cleaned }, 'Rate-limiter store cleanup')
    }
  }

  increment(key) {
    const now = Date.now()
    const data = this.hits.get(key)
    if (!data || now - data.resetTime.getTime() > this.windowMs) {
      // Neues Fenster oder erster Zugriff
      this.hits.set(key, { totalHits: 1, resetTime: new Date() })
      return { totalHits: 1, resetTime: new Date() }
    }
    data.totalHits++
    return data
  }

  decrement(key) {
    const data = this.hits.get(key)
    if (data) data.totalHits = Math.max(0, data.totalHits - 1)
  }

  resetKey(key) {
    this.hits.delete(key)
  }

  resetAll() {
    this.hits.clear()
  }
}

// Hilfsfunktion für korrekte IP-Erkennung hinter nginx-Proxy (IPv6-compatible).
// req.ip wird durch `app.set('trust proxy', 'loopback')` (server/index.js) korrekt aus
// dem X-Forwarded-For-Header gewählt – kein manuelles Parsing nötig.
// express-rate-limit erwartet für IPv6 explizit ipKeyGenerator(), damit nicht
// durch IP-Rotation innerhalb eines /56-Präfixes umgangen wird.
function getClientIp(req) {
  return ipKeyGenerator(req.ip)
}

// Klassenraum-Limiter keyen nach Akteur statt IP: hinter Schul-NAT teilen
// sich ~30 Schüler eine öffentliche IP und würden sich gegenseitig ins
// Limit drängen (Security-Review N4). Bearer-Token (Participant- bzw.
// Auth-Token) ist der präzisere Schlüssel; ohne Token fällt der Key auf
// die IP zurück. Gehasht, damit keine Roh-Tokens im Limiter-Store liegen.
// Nur ein gültiges Teilnehmer-Token zählt als eigener Schlüssel: Ein erfundener Bearer-Header bekäme
// sonst bei jeder Anfrage einen frischen Topf, während das Cookie weiter anmeldet (Security-Audit run-2).
function getBearerOrIp(req) {
  const auth = req.headers?.authorization
  if (typeof auth === 'string' && auth.startsWith('Bearer ') && auth.length > 15
      && findParticipantByToken(auth.slice(7))) {
    return 'tok:' + createHash('sha256').update(auth.slice(7)).digest('base64url').slice(0, 24)
  }
  return getClientIp(req)
}

// Globale Store-Instanzen (teilen sich den Cleanup-Timer)
const belegeStore = new CleanupStore(60_000)
const adminStore = new CleanupStore(60_000)
const adminBildStore = new CleanupStore(60_000)
const statsStore = new CleanupStore(60_000)
const classroomJoinStore = new CleanupStore(5 * 60_000)
const classroomJoinGueltigStore = new CleanupStore(5 * 60_000)
const classroomHeartbeatStore = new CleanupStore(60_000)
const classroomWriteStore = new CleanupStore(60_000)
const classroomReadStore = new CleanupStore(60_000)
const registerStore = new CleanupStore(15 * 60_000)
const pushSubscribeStore = new CleanupStore(60_000)
const iapVerifyStore = new CleanupStore(60_000)
const iapNotificationStore = new CleanupStore(60_000)
const debugLogStore = new CleanupStore(60_000)
const customLemmaStore = new CleanupStore(60_000)
const lemmaApiStore = new CleanupStore(15 * 60_000)

// Nur für den E2E-Lauf (playwright.config.js setzt den Schalter): Jeder Test meldet sich neu an und lädt eine
// Admin-Seite mit mehreren Anfragen, ein serieller Lauf überschreitet 60 pro Minute nach wenigen Tests.
// In Produktion wirkt der Schalter nie.
const E2E_LOCKERE_LIMITS = process.env.NODE_ENV !== 'production' && process.env.E2E_LOCKERE_LIMITS === '1'

export const belegeLimiter = rateLimit({
  windowMs: 60_000, max: E2E_LOCKERE_LIMITS ? 6000 : 30,
  store: belegeStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anfragen, bitte kurz warten.' },
})

export const adminLimiter = rateLimit({
  windowMs: 60_000, max: E2E_LOCKERE_LIMITS ? 6000 : 60,
  store: adminStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Admin-Anfragen, bitte kurz warten.' },
})

// Bildabrufe der Social-Card-Entwürfe: Eine Liste lädt bis zu ~15 Vorschauen auf einmal. Sie zählen deshalb
// nicht gegen adminLimiter (60/min), sondern haben ein eigenes, weiteres Limit. Es sind gecachte Dateien
// ohne Rechenlast (nur ein fehlendes Bild wird einmalig nachgezeichnet, serialisiert).
export const adminBildLimiter = rateLimit({
  windowMs: 60_000, max: E2E_LOCKERE_LIMITS ? 6000 : 300,
  store: adminBildStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Bildabrufe, bitte kurz warten.' },
})

export const statsLimiter = rateLimit({
  windowMs: 60_000, max: 10,
  store: statsStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anfragen.' },
})


// Striktes Limit nur für Login-Endpunkt: 10 Versuche / 15 Minuten
const loginStore = new CleanupStore(15 * 60_000)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000, max: E2E_LOCKERE_LIMITS ? 1000 : 10,
  store: loginStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anmeldeversuche. Bitte 15 Minuten warten.' },
  skipSuccessfulRequests: true,
})

export const registerLimiter = rateLimit({
  windowMs: 15 * 60_000, max: 8,
  store: registerStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Registrierungsversuche. Bitte 15 Minuten warten.' },
  skipSuccessfulRequests: true,
})

// Beitritt: Eine ganze Klasse sitzt oft hinter EINER Schul-IP (Security-Audit run-2).
// Das strenge Limit zählt deshalb nur Versuche mit einem Code, der gerade keiner aktiven
// Session gehört (Raten); req.joinCodeGueltig setzt die Join-Route vorher. Alle Versuche
// zusammen begrenzt das großzügige Limit darunter (Klassengröße mit Reserve).
export const classroomJoinLimiter = rateLimit({
  windowMs: 5 * 60_000, max: 10,
  store: classroomJoinStore,
  keyGenerator: getClientIp,
  skip: (req) => req.joinCodeGueltig === true,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Versuche. Bitte warte 5 Minuten.' },
})

export const classroomJoinGesamtLimiter = rateLimit({
  windowMs: 5 * 60_000, max: 120,
  store: classroomJoinGueltigStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Versuche. Bitte warte 5 Minuten.' },
})

export const classroomHeartbeatLimiter = rateLimit({
  windowMs: 60_000, max: 180,
  store: classroomHeartbeatStore,
  keyGenerator: getBearerOrIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Heartbeats. Bitte kurz warten.' },
})

export const classroomWriteLimiter = rateLimit({
  windowMs: 60_000, max: 80,
  store: classroomWriteStore,
  keyGenerator: getBearerOrIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Klassenraum-Aktionen. Bitte kurz warten.' },
})

// Lese-Endpunkte (/me/view, /me/reveal): grosszuegig, aber gedeckelt, damit ein
// gueltiger Participant-Token nicht ungedrosselt teure Views pollt (Security N3).
export const classroomReadLimiter = rateLimit({
  windowMs: 60_000, max: 120,
  store: classroomReadStore,
  keyGenerator: getBearerOrIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anfragen. Bitte kurz warten.' },
})

// Push-Subscribe/Unsubscribe: 20 Versuche / Minute pro IP
export const pushSubscribeLimiter = rateLimit({
  windowMs: 60_000, max: 20,
  store: pushSubscribeStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Push-Anfragen. Bitte kurz warten.' },
})

// IAP-Verify: 30 Versuche / Minute pro IP. Begrenzt JWS-Spam und
// CPU-Verbrauch durch Brute-Force-Versuche.
export const iapVerifyLimiter = rateLimit({
  windowMs: 60_000, max: 30,
  store: iapVerifyStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Verifikations-Anfragen. Bitte kurz warten.' },
})

// App-Store-Server-Benachrichtigungen: Apple meldet einzeln (Erstattungen sind selten). Großzügig genug für
// Apples Wiederholungen, eng genug, dass fremde Aufrufer die Signaturprüfung nicht als Last missbrauchen.
export const iapNotificationLimiter = rateLimit({
  windowMs: 60_000, max: 60,
  store: iapNotificationStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Benachrichtigungen. Bitte kurz warten.' },
})

// Debug-Log-Endpoint: 60 Posts / Minute pro IP. Reicht, um den Bootstrap einer
// crashenden TestFlight-App zu protokollieren, ohne dass böswillige Aufrufer
// das Server-Log fluten können.
export const debugLogLimiter = rateLimit({
  windowMs: 60_000, max: 60,
  store: debugLogStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Debug-Logs. Bitte kurz warten.' },
})

// Archiv-Detail (SSR /wort/:slug + JSON /api/v1/woerter/:slug): buildWortDetail
// aggregiert mehrere synchrone DB-Queries (inkl. FTS5 auf belege.db) und
// blockiert die Event-Loop. Das Ergebnis ist zwar 1h memoisiert (query-cache),
// aber ein Scan über viele VERSCHIEDENE Slugs erzeugt lauter Cache-Misses →
// deckeln. 60/min lässt normales Blättern und Crawler locker durch.
const archiveDetailStore = new CleanupStore(60_000)
export const archiveDetailLimiter = rateLimit({
  windowMs: 60_000, max: 60,
  store: archiveDetailStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anfragen, bitte kurz warten.' },
})

// Eigenes-Lemma (validate/play): Korpus-Queries; für Basic-Nutzer offen.
// 40/Minute reicht für die debounced Live-Prüfung, deckelt aber Spam.
export const customLemmaLimiter = rateLimit({
  windowMs: 60_000, max: 40,
  store: customLemmaStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anfragen. Bitte kurz warten.' },
})

// Vorschlags-API (Entwurfs-Postfach): Ein paar Pushes pro Woche reichen. Das enge
// Fenster bremst zugleich das Durchprobieren von Schlüsseln.
export const lemmaApiLimiter = rateLimit({
  windowMs: 15 * 60_000, max: 20,
  store: lemmaApiStore,
  keyGenerator: getClientIp,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Zu viele Anfragen an die Vorschlags-API, bitte später erneut versuchen.' },
})
