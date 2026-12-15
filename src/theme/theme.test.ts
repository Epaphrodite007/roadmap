import { beforeEach, describe, expect, it } from 'vitest'
import { applyTheme, getStoredTheme, resolveTheme, setStoredTheme } from '@/theme/theme'

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('résout system selon la préférence du système', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('garde les thèmes explicites', () => {
    expect(resolveTheme('current', false)).toBe('current')
    expect(resolveTheme('light', true)).toBe('light')
  })

  it('applyTheme pose data-theme', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('stocke le thème, system par défaut', () => {
    expect(getStoredTheme()).toBe('system')
    setStoredTheme('current')
    expect(localStorage.getItem('roadmap.theme')).toBe('current')
    expect(getStoredTheme()).toBe('current')
    localStorage.setItem('roadmap.theme', 'nimportequoi')
    expect(getStoredTheme()).toBe('system')
  })
})
