// @vitest-environment happy-dom
import { render, act, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Plugin-Attrappe: merkt sich update()-Aufrufe und die registrierten Listener.
const native = vi.hoisted(() => ({ calls: [], listeners: {}, height: 83, fail: false, ios: true }))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: () => (native.ios ? 'ios' : 'android'),
    isNativePlatform: () => true,
    isPluginAvailable: () => native.ios,
  },
  registerPlugin: () => ({
    update: (state) => {
      native.calls.push(structuredClone(state))
      return native.fail ? Promise.reject(new Error('weg')) : Promise.resolve({ height: native.height })
    },
    addListener: (name, fn) => { native.listeners[name] = fn },
  }),
}))

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
const last = () => native.calls.at(-1)
const reserve = () => document.documentElement.style.getPropertyValue('--tabbar-reserve')

async function load() {
  vi.resetModules()
  return (await import('./TabBar')).default
}

beforeEach(() => {
  Object.assign(native, { calls: [], listeners: {}, height: 83, fail: false, ios: true })
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-native-tabbar')
  document.documentElement.style.removeProperty('--tabbar-reserve')
})

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})

describe('TabBar – native iOS-Leiste', () => {
  it('blendet eine Leiste aus, die nach einem Neuladen noch steht', async () => {
    await load()
    expect(native.calls).toHaveLength(1)
    expect(native.calls[0].visible).toBe(false)
  })

  it('zeichnet nichts im DOM und schickt Tabs, Auswahl und Theme', async () => {
    document.documentElement.setAttribute('data-theme', 'dark')
    const TabBar = await load()
    render(<TabBar activeTab="kurs" onTabChange={() => {}} showClassroomTab />)
    await flush()

    expect(document.querySelector('.tab-bar')).toBeNull()
    expect(last()).toMatchObject({ active: 'kurs', visible: true, dark: true })
    expect(last().tabs.map((t) => t.id)).toEqual(['spielmodi', 'archiv', 'kurs', 'klassenraum', 'profil'])
    expect(last().tabs.every((t) => t.label && t.symbol)).toBe(true)
  })

  it('übernimmt die Höhe der Leiste in --tabbar-reserve, auch nach dem Drehen', async () => {
    const TabBar = await load()
    render(<TabBar activeTab="spielmodi" onTabChange={() => {}} />)
    await flush()
    expect(reserve()).toBe('83px')

    native.listeners.heightChange({ height: 70 })
    expect(reserve()).toBe('70px')
  })

  it('meldet einen Tipp weiter und schickt die schon gesetzte Auswahl nicht zurück', async () => {
    const TabBar = await load()
    const onTabChange = vi.fn()
    const { rerender } = render(<TabBar activeTab="spielmodi" onTabChange={onTabChange} />)
    await flush()
    const before = native.calls.length

    native.listeners.tabSelected({ id: 'archiv' })
    expect(onTabChange).toHaveBeenCalledWith('archiv')
    rerender(<TabBar activeTab="archiv" onTabChange={onTabChange} />)
    await flush()
    expect(native.calls).toHaveLength(before)
  })

  it('zieht die Auswahl nach, wenn die App selbst den Tab wechselt', async () => {
    const TabBar = await load()
    const { rerender } = render(<TabBar activeTab="kurs" onTabChange={() => {}} />)
    rerender(<TabBar activeTab="profil" onTabChange={() => {}} />)
    await flush()
    expect(last().active).toBe('profil')
  })

  it('weicht offenen Dialogen und kommt danach zurück', async () => {
    const TabBar = await load()
    render(<TabBar activeTab="spielmodi" onTabChange={() => {}} />)
    await flush()

    const dialog = document.createElement('div')
    dialog.setAttribute('aria-modal', 'true')
    document.body.appendChild(dialog)
    await flush()
    expect(last().visible).toBe(false)

    dialog.remove()
    await flush()
    expect(last().visible).toBe(true)
  })

  it('folgt einem Theme-Wechsel zur Laufzeit', async () => {
    const TabBar = await load()
    render(<TabBar activeTab="profil" onTabChange={() => {}} />)
    await flush()
    expect(last().dark).toBe(false)

    document.documentElement.setAttribute('data-theme', 'dark')
    await flush()
    expect(last().dark).toBe(true)
  })

  it('verschwindet, sobald ein Spiel läuft (Komponente ausgehängt)', async () => {
    const TabBar = await load()
    const { unmount } = render(<TabBar activeTab="spielmodi" onTabChange={() => {}} />)
    unmount()
    await flush()
    expect(last().visible).toBe(false)
  })

  it('sendet nach einem Fehler denselben Zustand beim nächsten Anlass erneut', async () => {
    const TabBar = await load()
    native.fail = true
    const { rerender } = render(<TabBar activeTab="spielmodi" onTabChange={() => {}} />)
    await flush()
    native.fail = false
    const before = native.calls.length
    rerender(<TabBar activeTab="spielmodi" onTabChange={() => {}} />)
    await flush()
    expect(native.calls).toHaveLength(before + 1)
  })
})

describe('TabBar – ohne das iOS-Plugin', () => {
  it('zeichnet auf Android weiter die eigene Leiste', async () => {
    native.ios = false
    const TabBar = await load()
    render(<TabBar activeTab="spielmodi" onTabChange={() => {}} />)
    expect(document.querySelector('.tab-bar')).not.toBeNull()
    expect(native.calls).toHaveLength(0)
    expect(document.documentElement.hasAttribute('data-native-tabbar')).toBe(false)
  })
})
