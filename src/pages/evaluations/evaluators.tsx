// Évaluateurs de l'interface : le correcteur est configuré dans Paramètres, relu à chaque exécution.
import { useEffect, useMemo, useState } from 'react'
import { db, type RoadmapDB } from '@/db/db'
import { getCorrecteurConfig } from '@/db/repo/evaluation'
import { createRunnerEvaluator, pingRunner } from '@/engine/evaluators/runner'
import { theoryEvaluator } from '@/engine/evaluators/theory'
import type { AssessmentKind, Evaluator } from '@/engine/types'

type RunnerKind = 'c' | 'python' | 'sql'

/**
 * Évaluateur de langage dont l'URL et le jeton sont lus au moment d'exécuter : un changement dans
 * Paramètres s'applique sans recharger. `fetchImpl` est la couture d'injection des tests.
 */
function lazyRunner(kind: RunnerKind, database: RoadmapDB, fetchImpl?: typeof fetch): Evaluator {
  const statique = createRunnerEvaluator(kind, { url: '', token: null, fetchImpl })
  return {
    kind,
    checkSubmission: (content, payload) => statique.checkSubmission(content, payload),
    async evaluate(content, payload, signal) {
      const cfg = await getCorrecteurConfig(database)
      return createRunnerEvaluator(kind, { ...cfg, fetchImpl }).evaluate(content, payload, signal)
    },
  }
}

export function useEvaluators(database: RoadmapDB = db, fetchImpl?: typeof fetch): Record<AssessmentKind, Evaluator> {
  return useMemo(
    () => ({
      c: lazyRunner('c', database, fetchImpl),
      python: lazyRunner('python', database, fetchImpl),
      sql: lazyRunner('sql', database, fetchImpl),
      theorie: theoryEvaluator,
    }),
    [database, fetchImpl],
  )
}

/** État du correcteur : `null` tant que la vérification n'a pas répondu. */
export function useRunnerAvailable(database: RoadmapDB = db, fetchImpl?: typeof fetch): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null)
  useEffect(() => {
    let active = true
    void (async () => {
      const cfg = await getCorrecteurConfig(database)
      const r = await pingRunner({ ...cfg, fetchImpl })
      if (active) setAvailable(r.ok && r.isolation)
    })()
    return () => {
      active = false
    }
  }, [database, fetchImpl])
  return available
}
