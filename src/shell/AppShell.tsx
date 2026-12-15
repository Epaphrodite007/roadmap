import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '@/shell/Sidebar'
import Topbar from '@/shell/Topbar'
import { applyTheme, getStoredTheme, nextTheme, setStoredTheme, type ThemeMode } from '@/theme/theme'

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme)

  const cycleTheme = () => {
    const next = nextTheme(theme)
    setTheme(next)
    setStoredTheme(next)
    applyTheme(next)
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      <div className="app-main">
        <Topbar onMenu={() => setMenuOpen(true)} theme={theme} onCycleTheme={cycleTheme} />
        <main className="main-viewport" data-page>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
