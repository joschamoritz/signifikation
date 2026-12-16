import { Capacitor, registerPlugin } from '@capacitor/core'

// Native Tab-Leiste der iOS-App (ios/App/App/NativeTabBarPlugin.swift): eine
// echte UITabBar, die über der WebView liegt. React liefert den Soll-Zustand,
// die Leiste meldet Tipps zurück. Im Web und auf Android gibt es das Plugin
// nicht, dort zeichnet TabBar.jsx die eigene Leiste.
const PLUGIN = 'NativeTabBar'
const NativeTabBar = registerPlugin(PLUGIN)

const USES_NATIVE_TAB_BAR = Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable(PLUGIN)

// Zuletzt gesendeter bzw. nativ schon erreichter Zustand. Nach einem Tipp steht
// die Auswahl in der Leiste bereits; den Tab dann nicht noch einmal schicken –
// bei schnellem Tippen spränge die Auswahl sonst kurz zurück.
let state = { tabs: [], active: null, visible: false, dark: false }
let lastSent = ''
let onSelect = null

// Alle Abstände im CSS hängen an --tabbar-reserve (globals.css). Die Höhe der
// nativen Leiste unterscheidet sich je nach Gerät und iOS-Version.
function applyHeight(result) {
  if (!(result?.height > 0)) return
  document.documentElement.style.setProperty('--tabbar-reserve', `${result.height}px`)
}

function syncNativeTabBar(patch) {
  state = { ...state, ...patch }
  const next = JSON.stringify(state)
  if (next === lastSent) return
  lastSent = next
  NativeTabBar.update(state).then(applyHeight, () => { lastSent = '' })
}

function setNativeTabHandler(fn) {
  onSelect = fn
}

if (USES_NATIVE_TAB_BAR) {
  document.documentElement.setAttribute('data-native-tabbar', '')
  NativeTabBar.addListener('heightChange', applyHeight)
  NativeTabBar.addListener('tabSelected', ({ id }) => {
    state = { ...state, active: id }
    lastSent = JSON.stringify(state)
    onSelect?.(id)
  })
  // Nach einem Neuladen der Seite steht die Leiste nativ noch da, auch wenn
  // jetzt eine Ansicht ohne Leiste kommt (Schüler-Kiosk unter /c).
  syncNativeTabBar({ visible: false })
}

export { USES_NATIVE_TAB_BAR, syncNativeTabBar, setNativeTabHandler }
