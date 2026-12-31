import { useCallback, useSyncExternalStore } from 'react'

const STORAGE_KEY = 'heatmap-platform-colors'
const CHANGE_EVENT = 'heatmap-platform-colors-change'

export type PlatformPalette = {
  dark: string[]
  light: string[]
  accentText: string
  swatch: string
}

const EMERALD_PALETTE: PlatformPalette = {
  dark: ['#23232a', '#0e4429', '#006d32', '#26a641', '#39d353'],
  light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
  accentText: 'text-emerald-600 dark:text-emerald-400',
  swatch: '#26a641',
}

const YELLOW_PALETTE: PlatformPalette = {
  dark: ['#23232a', '#423508', '#856a0e', '#eab308', '#fde047'],
  light: ['#ebedf0', '#fef08a', '#fde047', '#eab308', '#a16207'],
  accentText: 'text-yellow-600 dark:text-yellow-400',
  swatch: '#facc15',
}

const COBALT_PALETTE: PlatformPalette = {
  dark: ['#23232a', '#172554', '#1d4ed8', '#3b82f6', '#60a5fa'],
  light: ['#ebedf0', '#bfdbfe', '#60a5fa', '#2563eb', '#1e40af'],
  accentText: 'text-blue-600 dark:text-blue-400',
  swatch: '#3b82f6',
}

const VIOLET_PALETTE: PlatformPalette = {
  dark: ['#23232a', '#2e1065', '#6d28d9', '#8b5cf6', '#a78bfa'],
  light: ['#ebedf0', '#ddd6fe', '#a78bfa', '#7c3aed', '#5b21b6'],
  accentText: 'text-violet-600 dark:text-violet-400',
  swatch: '#8b5cf6',
}

export const PLATFORM_COLOR_PREVIEWS = [
  { name: 'GitHub', palette: EMERALD_PALETTE },
  { name: 'LeetCode', palette: YELLOW_PALETTE },
  { name: 'Codeforces', palette: COBALT_PALETTE },
]

export function getPlatformPalette(platform: string, usePlatformColors: boolean): PlatformPalette {
  if (!usePlatformColors) return EMERALD_PALETTE

  const key = platform.toLowerCase()
  if (key.includes('github')) return EMERALD_PALETTE
  if (key.includes('leetcode')) return YELLOW_PALETTE
  if (key.includes('codeforces')) return COBALT_PALETTE
  return VIOLET_PALETTE
}

function readPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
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

export function usePlatformColorsPreference() {
  const enabled = useSyncExternalStore(subscribe, readPreference, () => false)

  const setEnabled = useCallback((next: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, String(next))
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }, [])

  return [enabled, setEnabled] as const
}
