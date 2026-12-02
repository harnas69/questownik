import { useState } from 'react'

export type ThemeChoice = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const KEY = 'questownik:theme'
const QUERY = '(prefers-color-scheme: dark)'

// Atrybut data-theme jest zawsze "light" albo "dark" (także w trybie "auto"),
// dzięki czemu CSS ma tylko jeden blok ciemnych tokenów.
export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): ResolvedTheme {
  if (choice === 'auto') return prefersDark ? 'dark' : 'light'
  return choice
}

export function readTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches
}

export function applyTheme(choice: ThemeChoice) {
  document.documentElement.setAttribute('data-theme', resolveTheme(choice, systemPrefersDark()))
}

// Wywoływane raz przy starcie. W trybie "auto" motyw podąża za ustawieniem systemu.
export function initTheme() {
  applyTheme(readTheme())
  if (typeof window.matchMedia !== 'function') return
  window.matchMedia(QUERY).addEventListener('change', () => {
    if (readTheme() === 'auto') applyTheme('auto')
  })
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeChoice>(readTheme)

  const set = (t: ThemeChoice) => {
    setTheme(t)
    applyTheme(t)
    try {
      if (t === 'auto') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, t)
    } catch {
      // brak dostępu do pamięci: motyw działa do końca sesji
    }
  }

  return { theme, set }
}