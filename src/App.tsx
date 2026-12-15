import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { db } from '@/db/db'
import { seedIfEmpty } from '@/seed/seed'
import AppShell from '@/shell/AppShell'
import Dashboard from '@/pages/dashboard/Dashboard'
import RoadmapPage from '@/pages/roadmap/RoadmapPage'
import SkillDetail from '@/pages/roadmap/SkillDetail'
import TasksPage from '@/pages/tasks/TasksPage'

function Placeholder({ title }: { title: string }) {
  return <h1 className="nova-page-title">{title}</h1>
}

/** Précharge le parcours à la première ouverture, puis affiche l'app. */
function useSeed(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let active = true
    seedIfEmpty(db)
      .catch((err: unknown) => console.error('Préchargement impossible', err))
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [])
  return ready
}

export default function App() {
  const ready = useSeed()
  if (!ready) {
    return (
      <div role="status" className="nova-kicker flex min-h-screen items-center justify-center">
        Préparation de ton parcours…
      </div>
    )
  }
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/taches" element={<TasksPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/roadmap/:skillId" element={<SkillDetail />} />
          <Route path="/parametres" element={<Placeholder title="Paramètres" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
