import { useState, useEffect, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications as _PushNotificationsPlugin } from '@capacitor/push-notifications';
import { API } from '../config';
import { apiFetch } from '../utils/apiFetch';

const STORAGE_KEY = 'sig-push-subscribed';

// Kanal für Android 8+ (Nutzer sieht ihn unter App-Info › Benachrichtigungen).
// Die ID muss zu ANDROID_CHANNEL_ID in server/notifications/fcm.js passen.
const ANDROID_CHANNEL = {
  id: 'erinnerungen',
  name: 'Erinnerungen',
  description: 'Tägliche Erinnerung zum Spielen',
  importance: 3,
};

function platform() {
  return Capacitor.isNativePlatform() ? Capacitor.getPlatform() : 'web';
}

function isNative() {
  // iOS über APNs, Android über FCM (server/notifications/fcm.js). Android
  // setzt android/app/google-services.json im Build voraus – ohne die Datei
  // stürzt register() ab.
  const p = platform();
  return p === 'ios' || p === 'android';
}

// Der Server unterscheidet die Token-Art am Feldnamen (routes/push.js).
function subscribeBody(tokenValue) {
  return platform() === 'android'
    ? { platform: 'android', fcm_token: tokenValue }
    : { platform: 'ios', apns_token: tokenValue };
}

function getPushNotifications() {
  if (!isNative()) return null;
  return _PushNotificationsPlugin;
}

// Gerät bei APNs bzw. FCM registrieren und das Token an den Server melden. Wird beim
// Einschalten UND bei jedem Öffnen der Einstellungen (still) aufgerufen: Nach
// einer Neuinstallation oder wenn Apple das Token erneuert, kennt der Server
// sonst nur das alte Token — der Schalter stünde auf „an", es käme aber keine
// Erinnerung mehr an. Der Server legt bekannte Tokens nicht doppelt an.
function registerDevice(PushNotifications) {
  return new Promise((resolve, reject) => {
    let regHandle;
    let errHandle;
    const timeout = setTimeout(() => reject(new Error('timeout')), 15000);

    async function cleanup() {
      clearTimeout(timeout);
      if (regHandle) await regHandle.remove();
      if (errHandle) await errHandle.remove();
    }

    PushNotifications.addListener('registration', async (token) => {
      await cleanup();
      try {
        const res = await apiFetch(`${API}/push/subscribe`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subscribeBody(token.value)),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          reject(new Error(err.error || 'subscribe-failed'));
          return;
        }
        resolve();
      } catch (e) {
        reject(e);
      }
    }).then((h) => { regHandle = h; });

    PushNotifications.addListener('registrationError', async (err) => {
      await cleanup();
      reject(new Error('registrationError: ' + (err.error?.message || JSON.stringify(err.error))));
    }).then((h) => { errHandle = h; });

    // Android: Kanal vor der ersten Erinnerung anlegen (idempotent), sonst
    // landet sie im Sammelkanal „Sonstiges“.
    const ready = platform() === 'android'
      ? PushNotifications.createChannel(ANDROID_CHANNEL).catch(() => {})
      : Promise.resolve();
    ready.then(() => PushNotifications.register());
  });
}

// Stiller Abgleich: Gilt die Erinnerung als eingeschaltet, wenn das Gerät es
// sich gemerkt hat ODER der Server ein Abo zum Konto kennt (nach einer
// Neuinstallation ist der lokale Wert weg)? Dann das Token still auffrischen –
// aber nur mit erteilter Berechtigung, ohne je zu fragen. Läuft beim App-Start
// (main.jsx) und beim Öffnen der Einstellungen: Apple empfiehlt die
// Registrierung bei jedem Start, weil sich das Token ändern kann; der Server
// löscht ein abgelaufenes Token, und ohne Abgleich fiele die Erinnerung still
// weg. Gleichzeitige Aufrufe teilen sich einen Lauf.
// Rückgabe: 'an', 'aus' (Berechtigung entzogen) oder null (kein Abo bekannt).
let laufenderAbgleich = null;

export function gleichePushAb() {
  if (!isNative()) return Promise.resolve(null);
  if (!laufenderAbgleich) {
    laufenderAbgleich = pushAbgleich().finally(() => { laufenderAbgleich = null; });
  }
  return laufenderAbgleich;
}

async function pushAbgleich() {
  let wanted = false;
  try { wanted = localStorage.getItem(STORAGE_KEY) === 'true'; } catch { /* ignore */ }
  try {
    const res = await apiFetch(`${API}/push/status`, { credentials: 'include' });
    if (res.ok) wanted = wanted || Boolean((await res.json()).subscribed);
  } catch { /* Netzwerkfehler – lokalen Wert behalten */ }
  if (!wanted) return null;

  const PushNotifications = getPushNotifications();
  if (!PushNotifications) return null;
  let perm = null;
  try { perm = (await PushNotifications.checkPermissions()).receive; } catch { /* Bridge-Fehler */ }
  if (perm && perm !== 'granted') {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    return 'aus';
  }
  try { localStorage.setItem(STORAGE_KEY, 'true'); } catch { /* ignore */ }
  if (perm === 'granted') registerDevice(PushNotifications).catch(() => {});
  return 'an';
}

const DENIED_TEXT_IOS = 'Mitteilungen sind für Signifikation ausgeschaltet. Du kannst sie in den iOS-Einstellungen unter Signifikation › Mitteilungen erlauben.';
const DENIED_TEXT_ANDROID = 'Benachrichtigungen sind für Signifikation ausgeschaltet. Du kannst sie in den Android-Einstellungen unter Apps › Signifikation › Benachrichtigungen erlauben.';
const deniedText = () => (platform() === 'android' ? DENIED_TEXT_ANDROID : DENIED_TEXT_IOS);
const FAILED_TEXT = 'Die Erinnerung ließ sich gerade nicht einschalten. Bitte versuche es später noch einmal.';

export function usePushNotifications() {
  const supported = isNative();

  const [subscribed, setSubscribed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState(null);
  const [permStatus, setPermStatus] = useState(null);


  // Permission-Status beim Mount abfragen
  useEffect(() => {
    if (!supported) return;
    const PushNotifications = getPushNotifications();
    if (!PushNotifications) { setPermStatus('plugin-missing'); return; }
    (async () => {
      try {
        const s = await Promise.race([
          PushNotifications.checkPermissions(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('bridge-timeout')), 5000)),
        ]);
        setPermStatus(s.receive);
      } catch (e) {
        setPermStatus('check-failed: ' + e?.message);
      }
    })();
  }, [supported]);

  // Status beim Mount abgleichen (nur auf Native, siehe gleichePushAb). Hat
  // jemand Mitteilungen in den System-Einstellungen abgeschaltet, zeigt der
  // Schalter das ehrlich an.
  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    gleichePushAb().then((stand) => {
      if (cancelled || stand == null) return;
      setSubscribed(stand === 'an');
    });
    return () => { cancelled = true; };
  }, [supported]);

  // Kein eigener Tap-Listener: Ein Tipp auf die Erinnerung öffnet die App
  // ohnehin. Bis 1.5.0 lud er die Seite neu (`location.href = '/'`), aber nur,
  // solange dieser Block gerade gemountet war; den neuen Tag lädt seitdem
  // useDayRollover nach.

  const subscribe = useCallback(async () => {
    if (!supported || requesting) return;
    setError(null);

    const PushNotifications = getPushNotifications();
    if (!PushNotifications) {
      setError(FAILED_TEXT);
      return;
    }

    setRequesting(true);

    try {
      // Permission-Status abfragen
      let permStatus = await PushNotifications.checkPermissions();

      if (permStatus.receive === 'prompt') {
        permStatus = await PushNotifications.requestPermissions();
      }

      if (permStatus.receive !== 'granted') {
        setError(deniedText());
        return;
      }

      await registerDevice(PushNotifications);
      setSubscribed(true);
      try { localStorage.setItem(STORAGE_KEY, 'true'); } catch { /* ignore */ }
    } catch {
      setError(FAILED_TEXT);
    } finally {
      setRequesting(false);
    }
  }, [supported, requesting]);

  const unsubscribe = useCallback(async () => {
    if (!supported) return;

    try {
      await apiFetch(`${API}/push/unsubscribe`, {
        method: 'DELETE',
        credentials: 'include',
      });
    } catch { /* Netzwerkfehler ignorieren */ }

    setSubscribed(false);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }

    // Native-seitige Registrierung aufheben
    const PushNotifications = getPushNotifications();
    if (PushNotifications) {
      try { await PushNotifications.unregister(); } catch { /* ignore */ }
    }
  }, [supported]);

  return { supported, subscribed, requesting, error, permStatus, subscribe, unsubscribe };
}
