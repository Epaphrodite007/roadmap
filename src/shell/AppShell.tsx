import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '@/shell/Sidebar'
import Topbar from '@/shell/Topbar'
import TaskForm from '@/pages/tasks/TaskForm'
import Modal from '@/ui/Modal'
import UpdatePrompt from '@/shell/UpdatePrompt'
import { applyTheme, getStoredTheme, nextTheme, setStoredTheme, THEME_EVENT, type ThemeMode } from '@/theme/theme'

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme)

  useEffect(() => {
    const onTheme = (e: Event) => setTheme((e as CustomEvent<ThemeMode>).detail)
    window.addEventListener(THEME_EVENT, onTheme)
    return () => window.removeEventListener(THEME_EVENT, onTheme)
  }, [])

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
        <Topbar onMenu={() => setMenuOpen(true)} theme={theme} onCycleTheme={cycleTheme} onAdd={() => setAdding(true)} />
        <main className="main-viewport" data-page>
          <Outlet />
        </main>
        <Modal open={adding} onClose={() => setAdding(false)} title="Nouvelle tâche">
          <TaskForm onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} />
        </Modal>
      </div>
      <UpdatePrompt />
    </div>
  )
}
