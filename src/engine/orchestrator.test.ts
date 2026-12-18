import { describe, expect, it, vi } from 'vitest'
import { evaluate, type Stage } from './orchestrator'
import { SubmissionRejected } from './evaluators/runner'
import type { AssessmentKind, Evaluator, TestResult, VersionContent } from './types'

const content: VersionContent = {
  subject: '', objectives: [], instructions: '', allowedResources: [], forbiddenResources: [],
  expectedFiles: [], estimatedMinutes: 10, maxMinutes: null,
  rubric: [{ id: 'c', label: 'C', points: 100 }], threshold: 80,
  tests: [], recipe: { kind: 'theorie' },
}
const result: TestResult = {
  testId: 't', label: 'T', description: '', categoryId: 'c', weight: 1, critical: false, status: 'PASS',
  expected: null, obtained: null, comment: '', durationMs: 1, diagnostic: null,
}
const payload = { answers: { t: 'x' } }

function evaluators(over: Partial<Evaluator>): Record<AssessmentKind, Evaluator> {
  const base: Evaluator = {
    kind: 'theorie',
    checkSubmission: () => [],
    evaluate: async () => ({ ok: true, results: [result], tools: { moteur: 'm' } }),
    ...over,
  }
  return { c: base, python: base, sql: base, theorie: base }
}

describe('orchestrateur', () => {
  it('invalide ne déclenche pas evaluate', async () => {
    const spy = vi.fn()
    const out = await evaluate(content, payload, evaluators({ checkSubmission: () => ['Fichier manquant : x.c'], evaluate: spy }))
    expect(out).toEqual({ kind: 'invalide', problems: ['Fichier manquant : x.c'] })
    expect(spy).not.toHaveBeenCalled()
  })

  it('erreur moteur → kind erreur-moteur, pas de score', async () => {
    const error = { code: 'jeton-refuse' as const, message: 'Jeton refusé' }
    const out = await evaluate(content, payload, evaluators({ evaluate: async () => ({ ok: false, error }) }))
    expect(out).toEqual({ kind: 'erreur-moteur', error })
    expect('score' in out).toBe(false)
  })

  it('SubmissionRejected levé par l’évaluateur → invalide', async () => {
    const out = await evaluate(content, payload, evaluators({ evaluate: async () => { throw new SubmissionRejected(['Trop gros']) } }))
    expect(out).toEqual({ kind: 'invalide', problems: ['Trop gros'] })
  })

  it('exception inattendue → erreur moteur interne', async () => {
    const out = await evaluate(content, payload, evaluators({ evaluate: async () => { throw new Error('boum') } }))
    expect(out).toMatchObject({ kind: 'erreur-moteur', error: { code: 'interne' } })
  })

  it('étapes émises dans l’ordre verification, envoi, execution, notation', async () => {
    const stages: Stage[] = []
    const out = await evaluate(content, payload, evaluators({}), (s) => stages.push(s))
    expect(stages).toEqual(['verification', 'envoi', 'execution', 'notation'])
    expect(out.kind).toBe('evaluee')
    if (out.kind === 'evaluee') {
      expect(out.score.final).toBe(100)
      expect(out.tools).toEqual({ moteur: 'm' })
    }
  })
})
