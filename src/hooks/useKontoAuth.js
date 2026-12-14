import { useCallback, useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { API, WEB_ORIGIN } from '../config'
import { apiFetch, setNativeBearerToken } from '../utils/apiFetch'
import { isAppleNativeAvailable, signInWithAppleNative } from '../utils/appleSignIn'
import { isGoogleNativeAvailable, signInWithGoogleNative } from '../utils/googleSignIn'

const EMPTY_FIELD_ERRORS = { name: '', email: '', password: '' }
const EMPTY_RESET_ERRORS = { email: '', token: '', password: '', confirm: '' }

const AUTH_FALLBACK_MESSAGES = {
  register: 'Registrierung fehlgeschlagen.',
  logout: 'Abmeldung fehlgeschlagen.',
  'reset-request': 'Zurücksetzen konnte nicht angefragt werden.',
  'reset-complete': 'Passwort konnte nicht geändert werden.',
}

function validateEmail(value) {
  const clean = value.trim().toLowerCase()
  if (!clean) return 'Bitte eine E-Mail eingeben.'
  if (!/^\S+@\S+\.\S+$/.test(clean)) return 'Bitte eine gültige E-Mail eingeben.'
  return null
}

function validatePassword(value) {
  if (!value) return 'Bitte ein Passwort eingeben.'
  if (value.length < 8) return 'Passwort muss mindestens 8 Zeichen haben.'
  return null
}

export function useKontoAuth({ onAuthStateChange = () => {} }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authOptions, setAuthOptions] = useState({
    googleEnabled: false,
    googleClientId: null,
    appleEnabled: false,
    passwordResetEnabled: false,
  })
  const [resetEmail, setResetEmail] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState(EMPTY_FIELD_ERRORS)
  const [resetErrors, setResetErrors] = useState(EMPTY_RESET_ERRORS)
  const [sessionData, setSessionData] = useState(null)
  const [accountData, setAccountData] = useState(null)
  const [isBusy, setIsBusy] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [notice, setNotice] = useState(null)

  const isLoggedIn = !!sessionData?.user?.email
  const showNameField = mode === 'register'
  const isResetMode = mode === 'reset-request' || mode === 'reset-complete'

  const readJsonSafe = useCallback(async (response) => {
    try {
      return await response.json()
    } catch {
      return null
    }
  }, [])

  const translateAuthError = useCallback((rawMessage, authMode) => {
    const fallback = AUTH_FALLBACK_MESSAGES[authMode] ?? 'Anmeldung fehlgeschlagen.'

    if (!rawMessage) return fallback

    const message = String(rawMessage).trim()
    const normalized = message.toLowerCase()

    if (
      normalized.includes('invalid email or password') ||
      normalized.includes('invalid credentials') ||
      normalized.includes('wrong password') ||
      normalized.includes('incorrect password')
    ) {
      return 'E-Mail oder Passwort ist falsch.'
    }

    if (
      normalized.includes('user already exists') ||
      normalized.includes('already registered') ||
      normalized.includes('email already in use') ||
      normalized.includes('email has already been taken')
    ) {
      return 'Diese E-Mail ist bereits registriert.'
    }

    if (
      normalized.includes('invalid email') ||
      normalized.includes('email is invalid')
    ) {
      return 'Bitte eine gueltige E-Mail-Adresse eingeben.'
    }

    if (
      normalized.includes('password must be at least') ||
      normalized.includes('password too short')
    ) {
      return 'Passwort muss mindestens 8 Zeichen haben.'
    }

    if (normalized.includes('too many requests') || normalized.includes('rate limit')) {
      return 'Zu viele Versuche. Bitte kurz warten und erneut probieren.'
    }

    if (normalized.includes('invalid token')) {
      return 'Der Reset-Token ist ungueltig oder abgelaufen.'
    }

    return fallback
  }, [])

  const getErrorMessage = useCallback(async (response, authMode) => {
    const payload = await readJsonSafe(response)
    if (payload?.error?.message) return translateAuthError(payload.error.message, authMode)
    if (payload?.error) return translateAuthError(payload.error, authMode)
    if (payload?.message) return translateAuthError(payload.message, authMode)
    if (payload?.details) return translateAuthError(payload.details, authMode)
    return translateAuthError('', authMode)
  }, [readJsonSafe, translateAuthError])

  const clearFieldError = useCallback((field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      return { ...prev, [field]: '' }
    })
  }, [])

  const clearResetError = useCallback((field) => {
    setResetErrors((prev) => {
      if (!prev[field]) return prev
      return { ...prev, [field]: '' }
    })
  }, [])

  const loadSession = useCallback(async () => {
    setIsChecking(true)
    try {
      const sessionRes = await apiFetch(`${API}/auth/get-session`, {
        credentials: 'include',
      })

      if (!sessionRes.ok) {
        setSessionData(null)
        setAccountData(null)
        return
      }

      const sessionPayload = await readJsonSafe(sessionRes)
      setSessionData(sessionPayload)

      if (!sessionPayload?.user?.id) {
        setAccountData(null)
        return
      }
      // Angemeldet: offene Store-Käufe erneut abgleichen, deren Bestätigung ohne
      // Anmeldung scheiterte (ANGEMELDET_EVENT in utils/iapTransactionListener.js;
      // als Text, damit dieser Hook das Kauf-Plugin nicht mitlädt).
      window.dispatchEvent(new CustomEvent('signifikation:angemeldet'))

      const accountRes = await apiFetch(`${API}/account/me`, {
        credentials: 'include',
      })

      if (!accountRes.ok) {
        setAccountData(null)
        return
      }

      const accountPayload = await readJsonSafe(accountRes)
      setAccountData(accountPayload)
    } catch {
      setSessionData(null)
      setAccountData(null)
      setNotice({ type: 'error', text: 'Konto konnte gerade nicht geladen werden.' })
    } finally {
      setIsChecking(false)
    }
  }, [readJsonSafe])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  useEffect(() => {
    let active = true

    // ?nativeGoogle=1: Nur dann meldet der Server Google an eine App – ältere
    // App-Versionen würden sonst den Web-Redirect im WebView anbieten.
    const query = isGoogleNativeAvailable() ? '?nativeGoogle=1' : ''
    fetch(`${API}/account/auth-options${query}`)
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        if (!active || !payload) return
        // Android: Apple bleibt aus – der liefe als Web-Redirect im WebView,
        // und der Rücksprung nach https://localhost kommt nie an.
        const appleAllowed = Capacitor.getPlatform() !== 'android'
        setAuthOptions({
          googleEnabled: !!payload.googleEnabled,
          googleClientId: payload.googleClientId || null,
          appleEnabled: appleAllowed && !!payload.appleEnabled,
          passwordResetEnabled: !!payload.passwordResetEnabled,
        })
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    const token = params.get('token')
    if (token) {
      setMode('reset-complete')
      setResetToken(token)
      setNotice({ type: 'success', text: 'Bitte neues Passwort setzen.' })
      // Sofort aus der Adresszeile: Sonst landet das Token in Verlauf, Lesezeichen und
      // den Fehlerberichten aus boot-debug.js (Security-Audit run-1). Es lebt nur im State.
      params.delete('token')
      const nextSearch = params.toString()
      window.history.replaceState(null, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`)
      return
    }

    // Rückkehr aus der E-Mail-Bestätigung. better-auth hängt bei Misserfolg
    // ein `error=` an dieselbe callbackURL (TOKEN_EXPIRED, INVALID_TOKEN …).
    if (!params.has('verified')) return

    const verifyError = params.get('error')
    setNotice(verifyError
      ? {
        type: 'error',
        text: verifyError === 'TOKEN_EXPIRED'
          ? 'Der Bestätigungslink ist abgelaufen. Dein Konto funktioniert trotzdem – melde dich einfach an.'
          : 'Der Bestätigungslink war ungültig. Dein Konto funktioniert trotzdem – melde dich einfach an.',
      }
      : { type: 'success', text: 'E-Mail-Adresse bestätigt.' })

    // Parameter aus der Adresszeile nehmen, damit ein Reload die Meldung nicht
    // wiederholt (gleiches Vorgehen wie nach dem Passwort-Reset).
    params.delete('verified')
    params.delete('error')
    const nextSearch = params.toString()
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`,
    )
  }, [])

  const handleAuthSubmit = useCallback(async (event) => {
    event.preventDefault()
    if (isBusy) return

    const cleanEmail = email.trim().toLowerCase()
    const nextErrors = { ...EMPTY_FIELD_ERRORS }

    if (showNameField && !name.trim()) {
      nextErrors.name = 'Bitte einen Namen eingeben.'
    }

    nextErrors.email = validateEmail(cleanEmail) ?? ''
    nextErrors.password = validatePassword(password) ?? ''

    if (nextErrors.name || nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors)
      setNotice(null)
      return
    }

    setIsBusy(true)
    setFieldErrors(EMPTY_FIELD_ERRORS)
    setNotice(null)

    try {
      const isRegister = mode === 'register'
      const endpoint = isRegister ? `${API}/auth/sign-up/email` : `${API}/auth/sign-in/email`
      const payload = isRegister
        // callbackURL landet im Bestätigungslink der Willkommensmail. Relativ
        // gehalten, damit better-auth ihn gegen die eigene baseURL auflöst –
        // in der nativen App gibt es keine sinnvolle absolute Web-Origin.
        ? { name: name.trim(), email: cleanEmail, password, callbackURL: '/?tab=konto&verified=1' }
        : { email: cleanEmail, password }

      const response = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const message = await getErrorMessage(response, mode)

        if (/e-?mail/i.test(message)) {
          setFieldErrors((prev) => ({ ...prev, email: message }))
        } else if (/passwort|password/i.test(message)) {
          setFieldErrors((prev) => ({ ...prev, password: message }))
        } else if (/name/i.test(message)) {
          setFieldErrors((prev) => ({ ...prev, name: message }))
        }

        setNotice({ type: 'error', text: message })
        return
      }

      const bearerToken = response.headers.get('set-auth-token')
      if (bearerToken) setNativeBearerToken(bearerToken)

      setPassword('')
      setShowPassword(false)
      if (isRegister) setName('')
      setNotice({ type: 'success', text: isRegister ? 'Konto erstellt und angemeldet.' : 'Erfolgreich angemeldet.' })
      await loadSession()
      onAuthStateChange()
    } catch {
      setNotice({ type: 'error', text: 'Netzwerkfehler. Bitte erneut versuchen.' })
    } finally {
      setIsBusy(false)
    }
  }, [email, getErrorMessage, isBusy, loadSession, mode, name, onAuthStateChange, password, showNameField])

  const handlePasswordResetRequest = useCallback(async (event) => {
    event.preventDefault()
    if (isBusy) return

    const cleanEmail = resetEmail.trim().toLowerCase()
    const nextErrors = { ...EMPTY_RESET_ERRORS }

    nextErrors.email = validateEmail(cleanEmail) ?? ''

    if (nextErrors.email) {
      setResetErrors(nextErrors)
      return
    }

    setIsBusy(true)
    setResetErrors(EMPTY_RESET_ERRORS)
    setNotice(null)

    try {
      // Bewusst WEB_ORIGIN statt window.location.origin: in der nativen App
      // wäre das capacitor://localhost, und der Mail-Link öffnet sich im
      // Systembrowser, der dorthin nicht zurückspringen kann. `tab=konto`
      // sorgt dafür, dass die Zielseite direkt die Konto-Karte zeigt —
      // better-auth hängt den Token per searchParams.set daran an.
      const redirectTo = `${WEB_ORIGIN}/?tab=konto`
      const response = await apiFetch(`${API}/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: cleanEmail,
          redirectTo,
        }),
      })

      if (!response.ok) {
        const message = await getErrorMessage(response, 'reset-request')
        setNotice({ type: 'error', text: message })
        return
      }

      setNotice({
        type: 'success',
        text: 'Wenn die E-Mail existiert, wurde ein Link zum Zuruecksetzen versendet.',
      })
    } catch {
      setNotice({ type: 'error', text: 'Netzwerkfehler. Bitte erneut versuchen.' })
    } finally {
      setIsBusy(false)
    }
  }, [getErrorMessage, isBusy, resetEmail])

  const handlePasswordResetComplete = useCallback(async (event) => {
    event.preventDefault()
    if (isBusy) return

    const token = resetToken.trim()
    const nextErrors = { ...EMPTY_RESET_ERRORS }

    if (!token) {
      nextErrors.token = 'Bitte einen Reset-Token eingeben.'
    }

    if (!resetPassword) {
      nextErrors.password = 'Bitte ein neues Passwort eingeben.'
    } else if (resetPassword.length < 8) {
      nextErrors.password = 'Passwort muss mindestens 8 Zeichen haben.'
    }

    if (!resetPasswordConfirm) {
      nextErrors.confirm = 'Bitte Passwort wiederholen.'
    } else if (resetPassword !== resetPasswordConfirm) {
      nextErrors.confirm = 'Die Passwoerter stimmen nicht ueberein.'
    }

    if (nextErrors.token || nextErrors.password || nextErrors.confirm) {
      setResetErrors(nextErrors)
      return
    }

    setIsBusy(true)
    setResetErrors(EMPTY_RESET_ERRORS)
    setNotice(null)

    try {
      const response = await apiFetch(`${API}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          token,
          newPassword: resetPassword,
        }),
      })

      if (!response.ok) {
        const message = await getErrorMessage(response, 'reset-complete')
        setNotice({ type: 'error', text: message || 'Zuruecksetzen fehlgeschlagen.' })
        return
      }

      setResetToken('')
      setResetPassword('')
      setResetPasswordConfirm('')
      setShowResetPassword(false)
      setMode('login')
      setNotice({ type: 'success', text: 'Passwort erfolgreich geaendert. Bitte anmelden.' })
    } catch {
      setNotice({ type: 'error', text: 'Netzwerkfehler. Bitte erneut versuchen.' })
    } finally {
      setIsBusy(false)
    }
  }, [getErrorMessage, isBusy, resetPassword, resetPasswordConfirm, resetToken])

  const handleSocialSignIn = useCallback(async (provider) => {
    if (isBusy) return

    setIsBusy(true)
    setNotice(null)

    try {
      // Native iOS: Apple-Login geht NICHT über den Web-Redirect (Apple lehnt Web-Views
      // im App-Store ab), sondern über das native ASAuthorization-Plugin. Wir bekommen
      // ein identityToken zurueck und uebergeben es an better-auth's idToken-Flow.
      if (provider === 'apple' && isAppleNativeAvailable()) {
        const { idToken, authorizationCode } = await signInWithAppleNative()
        const response = await apiFetch(`${API}/auth/sign-in/social`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            provider: 'apple',
            idToken,
          }),
        })

        if (!response.ok) {
          setNotice({ type: 'error', text: 'Apple-Anmeldung fehlgeschlagen.' })
          return
        }

        const bearerToken = response.headers.get('set-auth-token')
        if (bearerToken) setNativeBearerToken(bearerToken)

        // Für den Widerruf bei Kontolöschung (Guideline 5.1.1(v)). Ohne
        // Fehlerpfad: Scheitert der Tausch, bleibt die Anmeldung trotzdem gültig.
        if (authorizationCode) {
          apiFetch(`${API}/account/apple-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ authorizationCode }),
          }).catch(() => {})
        }

        setNotice({ type: 'success', text: 'Erfolgreich angemeldet.' })
        await loadSession()
        onAuthStateChange()
        return
      }

      // Native Android: Google über den Credential Manager statt Web-Redirect
      // (Google blockt OAuth im WebView). Gleicher idToken-Weg wie Apple oben.
      if (provider === 'google' && isGoogleNativeAvailable()) {
        const { idToken } = await signInWithGoogleNative(authOptions.googleClientId)
        const response = await apiFetch(`${API}/auth/sign-in/social`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ provider: 'google', idToken }),
        })

        if (!response.ok) {
          setNotice({ type: 'error', text: 'Google-Anmeldung fehlgeschlagen.' })
          return
        }

        const bearerToken = response.headers.get('set-auth-token')
        if (bearerToken) setNativeBearerToken(bearerToken)

        setNotice({ type: 'success', text: 'Erfolgreich angemeldet.' })
        await loadSession()
        onAuthStateChange()
        return
      }

      const callbackURL = `${window.location.origin}${window.location.pathname}`
      const response = await apiFetch(`${API}/auth/sign-in/social`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          provider,
          callbackURL,
          disableRedirect: true,
        }),
      })

      const payload = await readJsonSafe(response)

      if (!response.ok || !payload?.url) {
        setNotice({ type: 'error', text: 'Social-Login ist gerade nicht verfuegbar.' })
        return
      }

      window.location.assign(payload.url)
    } catch (err) {
      // Apple- und Google-Plugin (Capawesome) werfen bei User-Cancel ErrorCode SIGN_IN_CANCELED
      const code = String(err?.code || '').toUpperCase()
      const message = String(err?.message || '').toLowerCase()
      // Google meldet einen fehlenden/falschen Android-OAuth-Client (SHA-1) als
      // Abbruch mit „Account reauth failed“ – das ist ein Fehler, kein Abbruch.
      const reauthFailed = message.includes('reauth')
      if (
        !reauthFailed && (
          code === 'SIGN_IN_CANCELED' ||
          message.includes('canceled') ||
          message.includes('cancelled')
        )
      ) {
        // Stille Behandlung – User hat aktiv abgebrochen
        return
      }
      if (provider === 'google' && (reauthFailed || code === 'NO_CREDENTIAL_AVAILABLE' || code === 'PROVIDER_CONFIGURATION_ERROR')) {
        setNotice({ type: 'error', text: 'Google-Anmeldung fehlgeschlagen.' })
        return
      }
      setNotice({ type: 'error', text: 'Netzwerkfehler. Bitte erneut versuchen.' })
    } finally {
      setIsBusy(false)
    }
  }, [isBusy, loadSession, onAuthStateChange, readJsonSafe, authOptions.googleClientId])

  const handleSignOut = useCallback(async () => {
    if (isBusy) return
    setIsBusy(true)
    setNotice(null)

    try {
      const response = await apiFetch(`${API}/auth/sign-out`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) {
        const message = await getErrorMessage(response, 'logout')
        setNotice({ type: 'error', text: message })
        return
      }

      setNativeBearerToken(null)
      setSessionData(null)
      setAccountData(null)
      setPassword('')
      setShowPassword(false)
      setNotice({ type: 'success', text: 'Du wurdest abgemeldet.' })
      onAuthStateChange()
    } catch {
      setNotice({ type: 'error', text: 'Netzwerkfehler. Bitte erneut versuchen.' })
    } finally {
      setIsBusy(false)
    }
  }, [getErrorMessage, isBusy, onAuthStateChange])

  const handleDeleteAccount = useCallback(async () => {
    if (isBusy) return
    setIsBusy(true)
    setNotice(null)
    try {
      const response = await apiFetch(`${API}/account/me`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })
      if (!response.ok) {
        setNotice({ type: 'error', text: 'Konto konnte nicht gelöscht werden.' })
        return
      }
      setNativeBearerToken(null)
      setSessionData(null)
      setAccountData(null)
      setNotice({ type: 'success', text: 'Konto wurde gelöscht.' })
      onAuthStateChange()
    } catch {
      setNotice({ type: 'error', text: 'Netzwerkfehler. Bitte erneut versuchen.' })
    } finally {
      setIsBusy(false)
    }
  }, [isBusy, onAuthStateChange])

  const switchMode = useCallback((nextMode) => {
    if (isBusy || mode === nextMode) return
    setMode(nextMode)
    setNotice(null)
    setFieldErrors(EMPTY_FIELD_ERRORS)
    setResetErrors(EMPTY_RESET_ERRORS)
    setName('')
    setEmail('')
    setPassword('')
    setShowPassword(false)
    // Angemeldet gilt der Reset dem eigenen Konto: Adresse vorbelegen (bei Apple oft eine
    // Relay-Adresse, die niemand auswendig kennt). Ändern lässt sie sich weiterhin.
    setResetEmail(nextMode === 'reset-request' ? (sessionData?.user?.email ?? '') : '')
    setResetPassword('')
    setResetPasswordConfirm('')
    setShowResetPassword(false)
    if (nextMode !== 'reset-complete') setResetToken('')
  }, [isBusy, mode, sessionData])

  return {
    mode,
    name,
    email,
    password,
    showPassword,
    authOptions,
    resetEmail,
    resetToken,
    resetPassword,
    resetPasswordConfirm,
    showResetPassword,
    fieldErrors,
    resetErrors,
    sessionData,
    accountData,
    isBusy,
    isChecking,
    notice,
    isLoggedIn,
    showNameField,
    isResetMode,
    setName,
    setEmail,
    setPassword,
    setShowPassword,
    setResetEmail,
    setResetToken,
    setResetPassword,
    setResetPasswordConfirm,
    setShowResetPassword,
    clearFieldError,
    clearResetError,
    handleAuthSubmit,
    handlePasswordResetRequest,
    handlePasswordResetComplete,
    handleSocialSignIn,
    handleSignOut,
    handleDeleteAccount,
    switchMode,
    loadSession,
  }
}
