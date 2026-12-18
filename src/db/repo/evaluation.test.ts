import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { put, stamp } from '@/db/repo/base'
import { newId } from '@/domain/ids'
import type { AssessmentKind, Evaluator, TestResult, TestStatus, VersionContent } from '@/engine/types'
import {
  attemptsUsed, competencyStatus, getCorrecteurConfig, listRuns, recomputeCompetency, recoverInterruptedRuns,
  runAttempt, setCorrecteurConfig, skillDemonstrated,
} from './evaluation'

const NOW = '2026-12-16T10:00:00.000Z'
const content: VersionContent = {
  subject: '', objectives: [], instructions: '', allowedResources: [], forbiddenResources: [],
  expectedFiles: [], estimatedMinutes: 10, maxMinutes: null,
  rubric: [{ id: 'c', label: 'C', points: 100 }], threshold: 80, tests: [], recipe: { kind: 'theorie' },
}
const payload = { answers: { t: 'x' } }

function result(status: TestStatus): TestResult {
  return {
    testId: 't', label: 'T', description: '', categoryId: 'c', weight: 1, critical: false, status,
    expected: null, obtained: null, comment: '', durationMs: 1, diagnostic: null,
  }
}

type Behaviour = 'PASS' | 'FAIL' | 'MOTEUR' | 'INVALIDE' | 'THROW'
function fake(behaviour: () => Behaviour): Record<AssessmentKind, Evaluator> {
  const e: Evaluator = {
    kind: 'theorie',
    checkSubmission: () => (behaviour() === 'INVALIDE' ? ['Réponse manquante : t'] : []),
    evaluate: async () => {
      const b = behaviour()
      if (b === 'THROW') throw new Error('Barème mal formé')
      if (b === 'MOTEUR') return { ok: false, error: { code: 'correcteur-injoignable', message: 'Correcteur injoignable' } }
      return { ok: true, results: [result(b === 'PASS' ? 'PASS' : 'FAIL')], tools: { moteur: 'test' } }
    },
  }
  return { c: e, python: e, sql: e, theorie: e }
}

let clock = 0
const opts = { now: () => new Date(Date.parse(NOW) + clock++ * 1000).toISOString() }

async function setup(extra: { maxAttempts?: number | null; prereq?: boolean; requireBoth?: boolean } = {}) {
  const database = createDb('test-' + newId())
  const ids = { competency: 'comp', policy: 'pol', a: 'ass-a', b: 'ass-b', va: 'ver-a', vb: 'ver-b' }
  await put(database.competencyPolicies, stamp({
    id: ids.policy, competencyId: ids.competency, version: 1,
    rules: {
      requiredAssessmentIds: extra.requireBoth ? [ids.a, ids.b] : [ids.a], minScorePerAssessment: 80, minPassedCount: 1, minAverage: null,
      requireTransfer: false, validityDays: null,
    },
  }, 'fourni', NOW))
  await put(database.competencies, stamp({
    id: ids.competency, skillId: 'skill-1', moduleId: null, title: 'Comp', description: '', objectives: [],
    subCompetencies: [], level: 1 as const, policyId: ids.policy, sortOrder: 1,
  }, 'fourni', NOW))
  await put(database.assessments, stamp({
    id: ids.a, competencyId: ids.competency, kind: 'theorie' as const, title: 'Épreuve A', currentVersionId: ids.va,
    maxAttempts: extra.maxAttempts ?? null, prerequisiteAssessmentIds: extra.prereq ? [ids.b] : [], transfer: false, sortOrder: 1,
  }, 'fourni', NOW))
  await put(database.assessmentVersions, stamp({ id: ids.va, assessmentId: ids.a, number: 1, content, contentHash: 'h-a' }, 'fourni', NOW))
  await put(database.assessments, stamp({
    id: ids.b, competencyId: ids.competency, kind: 'theorie' as const, title: 'Épreuve B', currentVersionId: ids.vb,
    maxAttempts: null, prerequisiteAssessmentIds: [], transfer: false, sortOrder: 2,
  }, 'fourni', NOW))
  await put(database.assessmentVersions, stamp({ id: ids.vb, assessmentId: ids.b, number: 1, content, contentHash: 'h-b' }, 'fourni', NOW))
  return { database, ids }
}

async function counts(database: RoadmapDB) {
  return {
    submissions: await database.submissions.count(),
    runs: await database.evaluationRuns.count(),
    history: await database.competencyHistory.count(),
    evidence: await database.competencyEvidence.count(),
  }
}

describe('runAttempt', () => {
  it('tentative réussie → run REUSSIE, submission figée, preuve écrite, historique NON_EVALUEE→EN_PRATIQUE', async () => {
    const { database, ids } = await setup({ requireBoth: true })
    const run = await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    expect(run.status).toBe('REUSSIE')
    expect(run.score?.final).toBe(100)
    expect(run.finishedAt).not.toBeNull()
    expect(run.contentHash).toBe('h-a')
    const sub = await database.submissions.get(run.submissionId)
    expect(sub?.payload).toEqual(payload)
    expect(sub?.versionId).toBe(ids.va)
    const evidence = await database.competencyEvidence.toArray()
    expect(evidence).toHaveLength(1)
    expect(evidence[0]).toMatchObject({ runId: run.id, assessmentId: ids.a, final: 100 })
    const history = await database.competencyHistory.toArray()
    expect(history).toHaveLength(1)
    expect(history[0]).toMatchObject({ from: null, to: 'EN_PRATIQUE', runId: run.id, policyVersion: 1 })
  })

  it('erreur moteur → run ERREUR_MOTEUR, score null, attemptsUsed inchangé, aucun historique', async () => {
    const { database, ids } = await setup()
    const run = await runAttempt(ids.a, payload, fake(() => 'MOTEUR'), opts, database)
    expect(run.status).toBe('ERREUR_MOTEUR')
    expect(run.score).toBeNull()
    expect(run.engineError?.message).toBe('Correcteur injoignable')
    expect(await attemptsUsed(ids.a, database)).toBe(0)
    expect((await counts(database)).history).toBe(0)
  })

  it('exception de evaluate → run ERREUR_MOTEUR interne, jamais EN_COURS, pas de relance', async () => {
    const { database, ids } = await setup()
    const run = await runAttempt(ids.a, payload, fake(() => 'THROW'), opts, database)
    expect(run.status).toBe('ERREUR_MOTEUR')
    expect(run.engineError).toEqual({ code: 'interne', message: 'Barème mal formé' })
    expect(run.score).toBeNull()
    expect(run.finishedAt).not.toBeNull()
    expect((await database.evaluationRuns.toArray()).some((r) => r.status === 'EN_COURS')).toBe(false)
    expect((await counts(database)).history).toBe(0)
  })

  it('invalide → SOUMISSION_INVALIDE, problems rempli, non compté', async () => {
    const { database, ids } = await setup()
    const run = await runAttempt(ids.a, payload, fake(() => 'INVALIDE'), opts, database)
    expect(run.status).toBe('SOUMISSION_INVALIDE')
    expect(run.problems).toEqual(['Réponse manquante : t'])
    expect(await attemptsUsed(ids.a, database)).toBe(0)
  })

  it('maxAttempts 1 atteint → throw, aucune écriture', async () => {
    const { database, ids } = await setup({ maxAttempts: 1 })
    await runAttempt(ids.a, payload, fake(() => 'FAIL'), opts, database)
    const before = await counts(database)
    await expect(runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)).rejects.toThrow('Nombre maximal de tentatives atteint')
    expect(await counts(database)).toEqual(before)
  })

  it('prérequis non réussi → throw, aucune écriture ; réussi → autorisé', async () => {
    const { database, ids } = await setup({ prereq: true })
    const before = await counts(database)
    await expect(runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)).rejects.toThrow('Prérequis non réussi : Épreuve B')
    expect(await counts(database)).toEqual(before)
    await runAttempt(ids.b, payload, fake(() => 'PASS'), opts, database)
    const run = await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    expect(run.status).toBe('REUSSIE')
  })

  it('nouvelle tentative après correction → 2 runs, le premier inchangé', async () => {
    const { database, ids } = await setup()
    const first = await runAttempt(ids.a, payload, fake(() => 'FAIL'), opts, database)
    expect(first.status).toBe('ECHOUEE')
    const snapshot = structuredClone(await database.evaluationRuns.get(first.id))
    const second = await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    expect(second.id).not.toBe(first.id)
    expect(await database.evaluationRuns.count()).toBe(2)
    expect(await database.evaluationRuns.get(first.id)).toEqual(snapshot)
    expect(await attemptsUsed(ids.a, database)).toBe(2)
  })

  it('l\'historique n\'a une entrée que si le statut change ; la preuve n\'est écrite qu\'une fois', async () => {
    const { database, ids } = await setup()
    await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    await recomputeCompetency(ids.competency, '2026-12-17T10:00:00.000Z', database)
    await recomputeCompetency(ids.competency, '2026-12-17T11:00:00.000Z', database)
    const c = await counts(database)
    expect(c.history).toBe(1)
    expect(c.evidence).toBe(1)
  })
})

describe('recoverInterruptedRuns', () => {
  it('EN_COURS devient ERREUR_MOTEUR « interrompue », non compté', async () => {
    const { database, ids } = await setup()
    await put(database.evaluationRuns, stamp({
      submissionId: 's', assessmentId: ids.a, versionId: ids.va, contentHash: 'h-a', status: 'EN_COURS' as const,
      results: [], score: null, problems: [], engineError: null, tools: {}, startedAt: NOW, finishedAt: null,
    }, 'utilisateur', NOW))
    expect(await recoverInterruptedRuns(database)).toBe(1)
    const [run] = await listRuns(ids.a, database)
    expect(run.status).toBe('ERREUR_MOTEUR')
    expect(run.engineError?.code).toBe('interrompue')
    expect(run.finishedAt).not.toBeNull()
    expect(await attemptsUsed(ids.a, database)).toBe(0)
    expect(await recoverInterruptedRuns(database)).toBe(0)
  })

  it('un run démarré il y a moins de 10 minutes (autre onglet) reste EN_COURS', async () => {
    const { database, ids } = await setup()
    const recent = new Date(Date.now() - 2 * 60_000).toISOString()
    await put(database.evaluationRuns, stamp({
      submissionId: 's2', assessmentId: ids.a, versionId: ids.va, contentHash: 'h-a', status: 'EN_COURS' as const,
      results: [], score: null, problems: [], engineError: null, tools: {}, startedAt: recent, finishedAt: null,
    }, 'utilisateur', recent))
    expect(await recoverInterruptedRuns(database)).toBe(0)
    const [run] = await listRuns(ids.a, database)
    expect(run.status).toBe('EN_COURS')
    expect(run.finishedAt).toBeNull()
  })
})

describe('persistance', () => {
  it('fermer puis rouvrir la base → runs, historique et preuves intacts', async () => {
    const { database, ids } = await setup()
    const name = database.name
    await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    const before = await counts(database)
    database.close()
    const reopened = createDb(name)
    await reopened.open()
    expect(await counts(reopened)).toEqual(before)
    expect((await competencyStatus(ids.competency, reopened)).status).toBe('MAITRISEE')
  })
})

describe('statut et compétences', () => {
  it('competencyStatus : NON_EVALUEE par défaut, unmet recalculé', async () => {
    const { database, ids } = await setup()
    const s = await competencyStatus(ids.competency, database)
    expect(s.status).toBe('NON_EVALUEE')
    expect(s.unmet.length).toBeGreaterThan(0)
    expect(s.unmet.join('\n')).toMatch(/Épreuve « Épreuve [AB] »/)
    expect(s.unmet.join('\n')).not.toContain(ids.a)
    await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    expect(await competencyStatus(ids.competency, database)).toEqual({ status: 'MAITRISEE', unmet: [] })
  })

  it('skillDemonstrated false sans compétence, true quand toutes MAITRISEE', async () => {
    const { database, ids } = await setup()
    expect(await skillDemonstrated('inconnue', database)).toBe(false)
    expect(await skillDemonstrated('skill-1', database)).toBe(false)
    await runAttempt(ids.a, payload, fake(() => 'PASS'), opts, database)
    expect(await skillDemonstrated('skill-1', database)).toBe(true)
  })
})

describe('configuration du correcteur', () => {
  it('défauts à la lecture, puis valeurs écrites', async () => {
    const database = createDb('test-' + newId())
    expect(await getCorrecteurConfig(database)).toEqual({ url: 'http://127.0.0.1:7357', token: null })
    await setCorrecteurConfig({ url: 'http://127.0.0.1:9999', token: 'abc' }, database)
    expect(await getCorrecteurConfig(database)).toEqual({ url: 'http://127.0.0.1:9999', token: 'abc' })
  })
})
