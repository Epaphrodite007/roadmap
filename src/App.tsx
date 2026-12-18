import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { db } from '@/db/db'
import { recoverInterruptedRuns } from '@/db/repo/evaluation'
import { seedEvaluationContent } from '@/evaluation/seedEvaluation'
import { seedIfEmpty } from '@/seed/seed'
import AppShell from '@/shell/AppShell'
import AssessmentPage from '@/pages/evaluations/AssessmentPage'
import AttemptCompare from '@/pages/evaluations/AttemptCompare'
import CompetencyProfile from '@/pages/evaluations/CompetencyProfile'
import EvaluationsPage from '@/pages/evaluations/EvaluationsPage'
import RunReport from '@/pages/evaluations/RunReport'
import Dashboard from '@/pages/dashboard/Dashboard'
import RoadmapPage from '@/pages/roadmap/RoadmapPage'
import SettingsPage from '@/pages/settings/SettingsPage'
import SkillDetail from '@/pages/roadmap/SkillDetail'
import TasksPage from '@/pages/tasks/TasksPage'
import VoyagePage from '@/pages/voyage/VoyagePage'
import Button from '@/ui/Button'

type SeedState = 'chargement' | 'pret' | 'erreur'

/**
 * Précharge le parcours à la première ouverture, puis, à chaque démarrage, ajoute le contenu
 * d'évaluation manquant et clôt les évaluations interrompues. Affiche ensuite l'app ;
 * `retry` relance après un échec.
 */
function useSeed(): { state: SeedState; retry: () => void } {
  const [state, setState] = useState<SeedState>('chargement')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    seedIfEmpty(db)
      .then(async () => {
        // Le contenu d'évaluation est facultatif : son échec ne doit pas empêcher d'ouvrir l'app.
        try {
          await seedEvaluationContent(db)
          await recoverInterruptedRuns(db)
        } catch (err) {
          console.error('Contenu d’évaluation indisponible', err)
        }
      })
      .then(
        () => {
          if (active) setState('pret')
        },
        (err: unknown) => {
          console.error('Préchargement impossible', err)
          if (active) setState('erreur')
        },
      )
    return () => {
      active = false
    }
  }, [attempt])
  const retry = useCallback(() => {
    setState('chargement')
    setAttempt((n) => n + 1)
  }, [])
  return { state, retry }
}

export default function App() {
  const { state, retry } = useSeed()
  if (state === 'erreur') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p role="alert" className="nova-kicker">Impossible de préparer ton parcours.</p>
        <Button onClick={retry}>Réessayer</Button>
      </div>
    )
  }
  if (state === 'chargement') {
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
          <Route path="/voyage" element={<VoyagePage />} />
          <Route path="/" element={<Dashboard />} />
          <Route path="/taches" element={<TasksPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/roadmap/:skillId" element={<SkillDetail />} />
          <Route path="/evaluations" element={<EvaluationsPage />} />
          <Route path="/evaluations/rapport/:runId" element={<RunReport />} />
          <Route path="/evaluations/comparer/:runA/:runB" element={<AttemptCompare />} />
          <Route path="/evaluations/competences" element={<CompetencyProfile />} />
          <Route path="/evaluations/:assessmentId" element={<AssessmentPage />} />
          <Route path="/parametres" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
