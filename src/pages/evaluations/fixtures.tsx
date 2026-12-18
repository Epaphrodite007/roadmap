// Aides de test communes : base préchargée, faux correcteur (seul le `fetch` est simulé) et routes.
import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { setCorrecteurConfig } from '@/db/repo/evaluation'
import { newId, seedId } from '@/domain/ids'
import { createRunnerEvaluator } from '@/engine/evaluators/runner'
import { theoryEvaluator } from '@/engine/evaluators/theory'
import type { AssessmentKind, Evaluator } from '@/engine/types'
import { seedEvaluationContent } from '@/evaluation/seedEvaluation'
import { seedIfEmpty } from '@/seed/seed'
import AssessmentPage from './AssessmentPage'
import AttemptCompare from './AttemptCompare'
import EvaluationsPage from './EvaluationsPage'
import RunReport from './RunReport'

export const assessmentId = (slug: string) => seedId(`eval:assessment:${slug}`)

export async function newDb(): Promise<RoadmapDB> {
  const database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  await seedEvaluationContent(database)
  await setCorrecteurConfig({ url: 'http://127.0.0.1:7357', token: 'jeton' }, database)
  return database
}

interface FakeOptions {
  /** Tests (par id) rendus en FAIL ; les autres sont PASS. */
  fail?: string[]
  /** Si fourni, la réponse de /executer attend cette promesse. */
  hold?: Promise<void>
  /** Statut HTTP + corps d'une réponse d'erreur à /executer. */
  error?: { status: number; body: unknown }
  /** Si vrai, le fetch échoue comme un correcteur arrêté. */
  down?: boolean
  isolation?: boolean
}

/** Faux correcteur : répond à /sante et /executer ; compte les appels à /executer. */
export function fakeCorrecteur(opts: FakeOptions = {}) {
  const executer = vi.fn()
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (opts.down) throw new TypeError('Failed to fetch')
    if (url.endsWith('/sante')) {
      return new Response(JSON.stringify({ correcteur: '1.0', isolation: opts.isolation ?? true, outils: { gcc: '15' } }), { status: 200 })
    }
    executer(url)
    if (opts.hold) await opts.hold
    if (opts.error) return new Response(JSON.stringify(opts.error.body), { status: opts.error.status })
    const body = JSON.parse(String(init?.body)) as { tests: { id: string }[] }
    const resultats = body.tests.map((t) => ({
      testId: t.id,
      status: opts.fail?.includes(t.id) ? 'FAIL' : 'PASS',
      obtained: 'sortie obtenue',
      durationMs: 7,
      diagnostic: opts.fail?.includes(t.id) ? 'diagnostic secret' : null,
    }))
    return new Response(JSON.stringify({ correcteur: '1.0', outils: { sqlite: '3' }, resultats }), { status: 200 })
  }) as typeof fetch
  return { fetchImpl, executer }
}

export function evaluatorsFor(fetchImpl: typeof fetch): Record<AssessmentKind, Evaluator> {
  const cfg = { url: 'http://127.0.0.1:7357', token: 'jeton', fetchImpl }
  return {
    c: createRunnerEvaluator('c', cfg),
    python: createRunnerEvaluator('python', cfg),
    sql: createRunnerEvaluator('sql', cfg),
    theorie: theoryEvaluator,
  }
}

export function renderApp(database: RoadmapDB, fetchImpl: typeof fetch, path: string) {
  const evaluators = evaluatorsFor(fetchImpl)
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/evaluations" element={<EvaluationsPage database={database} fetchImpl={fetchImpl} />} />
        <Route path="/evaluations/rapport/:runId" element={<RunReport database={database} />} />
        <Route path="/evaluations/comparer/:runA/:runB" element={<AttemptCompare database={database} />} />
        <Route path="/evaluations/:assessmentId" element={<AssessmentPage database={database} evaluators={evaluators} />} />
        <Route path="/roadmap/:skillId" element={<p>Page compétence</p>} />
        <Route path="/parametres" element={<p>Page paramètres</p>} />
      </Routes>
    </MemoryRouter>,
  )
}
