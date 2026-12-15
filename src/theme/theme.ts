export type ThemeMode = 'light' | 'dark' | 'current' | 'system'
export type ResolvedTheme = 'light' | 'dark' | 'current'

export const THEME_KEY = 'roadmap.theme'
export const THEME_CYCLE: ThemeMode[] = ['light', 'dark', 'current', 'system']
export const THEME_LABELS: Record<ThemeMode, string> = {
  light: 'Clair',
  dark: 'Sombre',
  current: 'Gris-bleu',
  system: 'Système',
}

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === 'system') return prefersDark ? 'dark' : 'light'
  return mode
}

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = resolveTheme(mode, systemPrefersDark())
}

export function getStoredTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' || v === 'current' || v === 'system' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function setStoredTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode)
  } catch {
    /* stockage indisponible : le thème reste appliqué pour la session */
  }
}

export function nextTheme(mode: ThemeMode): ThemeMode {
  return THEME_CYCLE[(THEME_CYCLE.indexOf(mode) + 1) % THEME_CYCLE.length]
}

/** Événement émis quand le thème change ailleurs que dans la barre du haut (Paramètres, import). */
export const THEME_EVENT = 'roadmap:theme'

/** Stocke, applique et annonce un thème choisi. */
export function chooseTheme(mode: ThemeMode): void {
  setStoredTheme(mode)
  applyTheme(mode)
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: mode }))
}
