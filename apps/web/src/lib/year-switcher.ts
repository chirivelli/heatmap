import { useCallback, useSyncExternalStore } from 'react'

export type YearSwitcherMode = 'global' | 'per-platform'

const STORAGE_KEY = 'heatmap-year-mode'
const CHANGE_EVENT = 'heatmap-year-mode-change'

function readPreference(): YearSwitcherMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'per-platform' ? 'per-platform' : 'global'
  } catch {
    return 'global'
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

export function useYearSwitcherMode() {
  const mode = useSyncExternalStore(subscribe, readPreference, () => 'global' as const)

  const setMode = useCallback((next: YearSwitcherMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }, [])

  return [mode, setMode] as const
}
