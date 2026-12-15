import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '@/shell/Sidebar'
import Sky from '@/shell/Sky'
import Topbar from '@/shell/Topbar'
import TaskForm from '@/pages/tasks/TaskForm'
import Modal from '@/ui/Modal'
import UpdatePrompt from '@/shell/UpdatePrompt'
import { applyTheme, getStoredTheme, nextTheme, setStoredTheme, THEME_EVENT, type ThemeMode } from '@/theme/theme'

export default function AppShell() {
  const [adding, setAdding] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme)
  const { pathname } = useLocation()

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
      <Sky />
      <div className="app-main">
        <Topbar theme={theme} onCycleTheme={cycleTheme} onAdd={() => setAdding(true)} />
        {/* La clé relance l'entrée de page à chaque changement d'écran. */}
        <main className="main-viewport" data-page key={pathname.split('/')[1] ?? ''}>
          <Outlet />
        </main>
        <Modal open={adding} onClose={() => setAdding(false)} title="Nouvelle tâche">
          <TaskForm onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} />
        </Modal>
      </div>
      <Sidebar />
      <UpdatePrompt />
    </div>
  )
}
