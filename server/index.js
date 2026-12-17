import './env.js'

import logger from './logger.js'

// Verhindert versehentliche Root-Starts (würden den Port für andere User blockieren)
if (process.getuid?.() === 0) {
  logger.error('Server darf nicht als root gestartet werden')
  process.exit(1)
}

import './config.js'
import express      from 'express'
import compression  from 'compression'
import helmet       from 'helmet'
import cors         from 'cors'
import cookieParser from 'cookie-parser'
import { Server }   from 'socket.io'
import { existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join }  from 'path'
import { randomUUID } from 'crypto'
import { toNodeHandler } from 'better-auth/node'
import { IS_PROD, csrfProtect } from './middleware/auth.js'
import { auth } from './auth/index.js'
import { loginLimiter, registerLimiter, lemmaApiLimiter, iapNotificationLimiter } from './middleware/rateLimiter.js'
import { requireLemmaApiKey } from './middleware/lemmaApiKey.js'
import { backupRestoreVorschaltung } from './middleware/backupRestoreVorschaltung.js'
import { initializeIndices } from './store.js'
import { errorHandler, AppError } from './error-handling.js'
import { waermeRegisterAuf } from './wortprofil.js'
// Kollokator-Korrekturen aus der DB über den Grundbestand legen (lädt beim Import)
import './kollokatorKorrekturStore.js'
import publicRouter from './routes/public.js'
import adminRouter  from './routes/admin.js'
import accountRouter from './routes/account.js'
import customLemmaRouter from './routes/custom-lemma.js'
import classroomRouter from './routes/classroom.js'
import courseRouter from './routes/course.js'
import { seedCourseContent } from './course/seed.js'
import paymentsRouter from './routes/payments.js'
import iapRouter, { IAP_NOTIFICATIONS_PFAD, IAP_NOTIFICATIONS_BODY_LIMIT } from './routes/iap.js'
import iapPlayRouter from './routes/iapPlay.js'
import pushRouter from './routes/push.js'
import archiveRouter from './routes/archive.js'
import lemmaApiRouter, { LEMMA_API_PFAD, LEMMA_API_BODY_LIMIT } from './routes/lemma-api.js'
import { startPushScheduler } from './notifications/scheduler.js'
import { startStreakSaverScheduler } from './notifications/streak.js'
import { setupClassroomSocket } from './realtime/classroomSocket.js'
import { startClassroomAutoEnd } from './jobs/classroomAutoEnd.js'
import { startClassroomRetention } from './jobs/classroomRetention.js'
import { startSqliteBackup } from './jobs/sqliteBackup.js'
import { startDataRetention } from './jobs/dataRetention.js'
import { startInactiveAccounts } from './jobs/inactiveAccounts.js'
import { startZeitenwendePrefetch } from './jobs/zeitenwendePrefetch.js'
import { startFundstueckVorbereiten } from './jobs/fundstueckVorbereiten.js'
import { startSocialCardDrafts } from './jobs/socialCardDrafts.js'
import { startSocialPosting } from './jobs/socialPosting.js'
import { ALLOWED_ORIGINS, CAPACITOR_ORIGINS, isAllowedOrigin, corsAusserAppleCallback } from './config/origins.js'
import { buildAssetLinks } from './appLinks.js'
import { startSessionCleanup } from './auth/session-cleanup.js'
import { startAlerting } from './alerting.js'
import { track5xx } from './metrics.js'
import { runMigrations } from './migrate-runner.js'
import { closeDb } from './db.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PORT      = process.env.PORT || 3001
// Produktion: nur nginx auf demselben Host spricht Node an. Auf allen Interfaces
// erreichbar könnte ein Client X-Forwarded-For und damit req.ip frei wählen.
// Entwicklung bleibt offen (Android-Emulator über 10.0.2.2, Vite-Proxy).
const HOST      = process.env.HOST || (IS_PROD ? '127.0.0.1' : undefined)

// ── Letzte Verteidigungslinie für unbehandelte Fehler ─────────
// Floating Promises (z.B. Fire-and-Forget-Mails) und Fehler ausserhalb von
// Request-Handlern landen sonst ohne strukturierten Kontext bei PM2.
// unhandledRejection: nur loggen — der Prozess ist weiter konsistent.
// uncaughtException: Prozesszustand ist undefiniert → kontrolliert beenden,
// PM2 startet neu (Review 2026-06-10).
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled Promise Rejection')
})
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught Exception – Prozess wird beendet')
  process.exit(1)
})

const app = express()

// ── Proxy-Trust (nginx als Reverse-Proxy vor Node) ────────────
// Ohne dies liefert req.ip immer die Proxy-IP → Rate Limiting unwirksam.
// 'loopback': X-Forwarded-For zählt nur, wenn die Verbindung vom lokalen nginx kommt.
app.set('trust proxy', 'loopback')

// ── Kompression (Gzip/Brotli) ─────────────────────────────────
app.use(compression())

// ── Security Headers ─────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:     ["'self'"],
      scriptSrc:      ["'self'"],
      // styleSrc strikt: nur eigene Stylesheets, kein injizierter <style>-Block.
      // styleSrcAttr erlaubt weiterhin inline style="..."-Attribute, die
      // in der App und im Admin-Panel dynamisch genutzt werden.
      styleSrc:       ["'self'"],
      styleSrcAttr:   ["'unsafe-inline'"],
      fontSrc:        ["'self'"],
      imgSrc:         ["'self'", "data:"],
      connectSrc:     ["'self'", ...ALLOWED_ORIGINS, ...CAPACITOR_ORIGINS],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}))

// ── CORS ─────────────────────────────────────────────────────
// Ausnahme: Apples Formular-POST an den Web-Login-Callback (config/origins.js)
app.use(corsAusserAppleCallback(cors({
      origin: IS_PROD
    ? (origin, cb) => {
        if (isAllowedOrigin(origin)) cb(null, true)
        // AppError(FORBIDDEN) → errorHandler antwortet 403 statt 500.
        // Bot-Traffic mit fremder Origin verfaelscht sonst die 5xx-Rate.
        else cb(new AppError('FORBIDDEN', `CORS: Unerlaubte Origin ${origin}`))
      }
    : true,
  credentials: true,
})))

app.use(cookieParser())
app.post('/api/v1/auth/sign-in/email', loginLimiter)
app.post('/api/v1/auth/sign-up/email', registerLimiter)
app.all('/api/v1/auth/*splat', toNodeHandler(auth))

// Backup-Restore (und Probelauf): Rate-Limit, Anmeldung und CSRF-Prüfung VOR dem 10-MB-JSON-Parser
// (middleware/backupRestoreVorschaltung.js). Ohne gültige Sitzung wird kein Body geparst.
app.use('/admin/backup/restore', ...backupRestoreVorschaltung)
// Vorschlags-API: Eine Woche JSON (~14 KB) passt nicht ins globale Limit.
// Rate-Limit und Schlüssel werden geprüft, bevor der größere Body geparst wird.
app.use(LEMMA_API_PFAD, lemmaApiLimiter, requireLemmaApiKey, express.json({ limit: LEMMA_API_BODY_LIMIT }))
// App-Store-Server-Benachrichtigungen: zwei verschachtelte JWS mit Zertifikatsketten, größer als 16 KB
app.use(IAP_NOTIFICATIONS_PFAD, iapNotificationLimiter, express.json({ limit: IAP_NOTIFICATIONS_BODY_LIMIT }))
app.use(express.json({ limit: '16kb' }))

// ── Correlation-ID ────────────────────────────────────────────
app.use((req, _res, next) => {
  req.id = req.headers['x-request-id'] || randomUUID()
  next()
})

// ── Request-Logging (API/Admin) ───────────────────────────────
// Korrelierbares Log pro Request (req.id) + 5xx-Zaehler fuers Alerting.
// /health bewusst ausgenommen (Probe-Rauschen).
app.use((req, res, next) => {
  const path = req.path
  if (path === '/health' || (!path.startsWith('/api') && !path.startsWith('/admin'))) {
    return next()
  }
  const start = process.hrtime.bigint()
  res.on('finish', () => {
    const durationMs = Math.round(Number(process.hrtime.bigint() - start) / 1e6)
    const entry = { id: req.id, method: req.method, path, status: res.statusCode, durationMs }
    if (res.statusCode >= 500) {
      track5xx()
      logger.error(entry, 'request')
    } else if (res.statusCode >= 400) {
      logger.warn(entry, 'request')
    } else {
      logger.info(entry, 'request')
    }
  })
  next()
})

// ── CSRF-Schutz ───────────────────────────────────────────────
// Admin- und API-Endpoints: nur application/json
app.use('/admin', csrfProtect)
app.use('/api', csrfProtect)

// ── Admin-Assets (CSS/JS für admin.html) ─────────────────────
app.use('/admin-assets', express.static(join(__dirname, 'public'), {
  setHeaders(res) {
    // Kein immutable/1 Jahr wie bei den Fonts: die Dateinamen enthalten
    // keinen Hash, ein Deploy würde sonst nicht durchschlagen. Eine Stunde
    // reicht, um die 304-Roundtrips innerhalb einer Sitzung zu sparen –
    // auf Mobilfunk sind das ~100 ms pro Datei bei jedem Seitenaufruf.
    res.setHeader('Cache-Control', 'public, max-age=3600')
  },
}))
app.use('/fonts', express.static(join(__dirname, '../public/fonts'), {
  setHeaders(res) {
    // Font-Dateinamen sind stabil → 1 Jahr immutable cachen, verhindert
    // Conditional-GET pro App-Start (~461 KB).
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  },
}))

// ── Apple Universal Links (Classroom-QR öffnet die iOS-App) ──
// Die AASA wird dynamisch aus APPLE_TEAM_ID gebaut (Team-ID ist kein Repo-
// Secret → kommt aus der Hetzner-.env). Fehlt die Variable, liefern wir 404 —
// iOS fällt dann sauber auf den Browser-Kiosk (/c/<code>) zurück. Apple
// verlangt application/json über HTTPS ohne Redirect; nginx terminiert TLS
// und proxyt hierher. Pfad /c/* = Beitritts-Links.
app.get(
  ['/.well-known/apple-app-site-association', '/apple-app-site-association'],
  (_req, res) => {
    const teamId = process.env.APPLE_TEAM_ID
    if (!teamId) return res.status(404).json({ error: 'Not configured' })
    res.type('application/json')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    return res.json({
      applinks: {
        apps: [],
        details: [
          { appID: `${teamId}.de.signifikation.app`, paths: ['/c/*'] },
        ],
      },
    })
  },
)

// ── Android App Links (Classroom-QR öffnet die Android-App) ──
// Gleiches Muster wie die AASA: Fingerabdrücke aus der Server-.env
// (ANDROID_CERT_SHA256), ohne Konfiguration 404 → Browser-Kiosk.
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const links = buildAssetLinks(process.env.ANDROID_CERT_SHA256)
  if (!links) return res.status(404).json({ error: 'Not configured' })
  res.type('application/json')
  res.setHeader('Cache-Control', 'public, max-age=3600')
  return res.json(links)
})

// ── Routes ───────────────────────────────────────────────────
app.use('/', publicRouter)
app.use('/', adminRouter)
app.use('/', accountRouter)
app.use('/', customLemmaRouter)
app.use('/', classroomRouter)
app.use('/', courseRouter)
app.use('/', paymentsRouter)
app.use('/', iapRouter)
app.use('/', iapPlayRouter)
app.use('/', pushRouter)
app.use('/', lemmaApiRouter)

// SEO-Archiv: /archiv, /wort/:slug, /sitemap.xml. Bewusst VOR express.static
// und dem SPA-Fallback – die dynamische Sitemap hat damit Vorrang vor einer
// statischen dist/sitemap.xml, und /wort-Seiten werden nicht vom SPA-Catch-all
// (index.html) ueberschrieben.
app.use('/', archiveRouter)

// Lehrer-Landingpage unter sauberer URL /lehrer (Akquise; statische Datei aus
// public/). Bewusst VOR dem SPA-Fallback, sonst wuerde /lehrer als index.html
// ausgeliefert. Canonical der Seite zeigt auf /lehrer.
app.get('/lehrer', (_req, res) => {
  res.sendFile(join(__dirname, '../public/lehrer.html'))
})

// Rechtsseiten ohne Endung: In App Store Connect steht die Datenschutz-URL als
// /datenschutz. Ohne Weiterleitung lieferte der SPA-Fallback dort die
// Startseite aus – für die App-Prüfung (5.1.1) ein toter Datenschutz-Link.
for (const seite of ['datenschutz', 'impressum', 'nutzungsbedingungen', 'ueber']) {
  app.get(`/${seite}`, (_req, res) => res.redirect(301, `/${seite}.html`))
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint nicht gefunden' })
})

// ── Statisches Frontend (Produktions-Build) ──────────────────
const DIST = join(__dirname, '../dist')
if (existsSync(DIST)) {
  // Vite-Assets haben Content-Hashes im Dateinamen → 1 Jahr cachen (immutable)
  // index.html bleibt auf no-cache damit neue Deployments sofort wirken
  app.use(express.static(DIST, {
    setHeaders(res, filePath) {
      if (filePath.includes('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      } else if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache')
      }
    }
  }))
  app.use((_req, res) => res.sendFile(join(DIST, 'index.html')))
}

// ── Globaler Fehler-Handler (strukturiertes Error Handling) ────
app.use((err, req, res, next) => {
  errorHandler(err, req, res, next)
})

// ── Startup Initialization ──────────────────────────────────
// Hier lief bis 2026-08-10 ein ensureWortprofilDb() hinter einem
// Promise.race-Timeout: ein Auto-Download der Wortprofil-DB aus der
// Railway-Zeit. Auf Hetzner war der Aufruf ein sofortiger No-op (weder
// RAILWAY_PROJECT_ID noch WORTPROFIL_AUTODOWNLOAD gesetzt) und zeigte
// ausserdem auf die v1-DB, die es seit dem v2-Umstieg nicht mehr gibt.
// Railway wird nicht mehr genutzt — entfernt.

;(async () => {
  // Versionierte Migrationen aus server/migrations/ anwenden, bevor Caches
  // gebaut werden. Baseline-Migrationen aus db.js sind bereits gelaufen.
  await runMigrations().catch((err) => {
    logger.error({ err }, 'Migrations-Runner fehlgeschlagen – Server startet nicht')
    process.exit(1)
  })

  // Kurs-Content (kuratiert, Code = Single Source) idempotent einspielen.
  // Nicht fatal: scheitert das Seeding, startet der Server trotzdem (der
  // Kurs-Tab zeigt dann nur keine/alte Inhalte).
  try {
    seedCourseContent()
  } catch (err) {
    logger.error({ err }, 'Kurs-Content-Seeding fehlgeschlagen – Server startet trotzdem')
  }

  initializeIndices()

  // Registerprofil: die Korpus-Summen sind ein voller Index-Scan über 25,87 Mio.
  // Zeilen (~1,8 s) und ändern sich nie. Hier einmal ziehen, statt den ersten
  // Archiv-Aufruf damit zu belasten — better-sqlite3 ist synchron, das wären
  // sonst 1,8 s Stillstand für alle gleichzeitigen Anfragen. Nicht fatal.
  try {
    waermeRegisterAuf()
  } catch (err) {
    logger.warn({ err }, 'Registerprofil-Vorwärmung fehlgeschlagen – Profil bleibt leer')
  }

  startSessionCleanup()
  startPushScheduler()
  startStreakSaverScheduler()
  startAlerting()

  // ── Start ────────────────────────────────────────────────────
  const server = app.listen(PORT, HOST, () => {
    logger.info(`Signifikation-Server läuft auf http://localhost:${PORT}`)
    logger.info(`Admin: http://localhost:${PORT}/admin`)
  })

  const io = new Server(server, {
    path: '/socket.io',
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) callback(null, true)
        else callback(new Error(`Socket-CORS: Unerlaubte Origin ${origin}`))
      },
      credentials: true,
    },
  })
  setupClassroomSocket(io)
  // Auto-End nach Inaktivitaet (D8) — nach dem Socket-Setup, damit die
  // session:finished-Broadcasts greifen.
  startClassroomAutoEnd()
  // Retention/Aufraeumen (E1/D9): display_name nach 48 h anonymisieren,
  // beendete Sessions nach 30 Tagen hart loeschen. Daily-Sweep, neustart-fest.
  startClassroomRetention()
  // Taegliches Voll-Backup der signifikation.db (Online-Backup-API + gzip +
  // Rotation) — sichert auch user/payments/entitlements/classroom_*.
  startSqliteBackup()
  // Retention fuer wachsende Log-Tabellen: audit_log + classroom_telemetry
  // nach 24 Monaten aufraeumen (taeglicher Sweep).
  startDataRetention()
  // Konten nach 24 Monaten ohne Anmeldung loeschen, Warnmail 30 Tage vorher.
  startInactiveAccounts()
  // Wiktionary-Cache fuer das heutige Zeitenwende-Lemma vorwaermen, damit der
  // erste Tagesaufruf nicht auf den externen Fetch (bis ~6 s) blockiert.
  startZeitenwendePrefetch()
  // Fundstück des Tages (ein Literaturbeleg) fuer heute und morgen, alle 30 min.
  startFundstueckVorbereiten()
  // Social-Card-Entwürfe fuer die naechsten 7 Tage anlegen und zeichnen
  // (taeglich 04:20).
  startSocialCardDrafts()
  // Freigegebene Entwuerfe ab 18:30 auf Bluesky posten – nur mit
  // SOCIAL_POSTEN=on (test = nur loggen, Standard aus).
  startSocialPosting()

  // ── Graceful Shutdown (D-21) ──────────────────────────────────
  const shutdown = (signal) => {
    logger.info(`${signal} empfangen – fahre herunter …`)
    io.close()
    server.close(() => {
      logger.info('HTTP-Server geschlossen')
      // SQLite-Verbindung sauber schließen: PRAGMA optimize (finale
      // Planner-Statistiken) + close() (flusht WAL, gibt File-Handles frei)
      try {
        closeDb()
        logger.info('DB-Verbindung geschlossen')
      } catch (err) {
        logger.warn({ err }, 'closeDb() beim Shutdown fehlgeschlagen')
      }
      process.exit(0)
    })
    // Force-Exit nach 30 s falls offene Verbindungen hängen
    setTimeout(() => { logger.warn('Force-Exit nach Timeout'); process.exit(1) }, 30_000).unref()
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT',  () => shutdown('SIGINT'))
})().catch(err => {
  logger.error({ err }, 'Startup-Fehler')
  process.exit(1)
})
