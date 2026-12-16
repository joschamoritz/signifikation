import { useSyncExternalStore } from 'react'

function subscribe(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['aria-modal', 'data-theme'],
  })
  return () => observer.disconnect()
}

const isModalOpen = () => document.querySelector('[aria-modal="true"]') !== null
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark'

/** Liegt gerade ein Dialog über der App? (Sheet, QR-Scanner, Vorschau, Vollbild-Code) */
export function useModalOpen() {
  return useSyncExternalStore(subscribe, isModalOpen)
}

/** Ist das dunkle Theme aktiv – egal ob gewählt oder vom System übernommen? */
export function useDarkTheme() {
  return useSyncExternalStore(subscribe, isDark)
}
