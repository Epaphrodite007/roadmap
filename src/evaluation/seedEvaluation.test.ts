import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { patch } from '@/db/repo/base'
import { newId, seedId } from '@/domain/ids'
import { theoryEvaluator } from '@/engine/evaluators/theory'
import { contentHash } from '@/engine/hash'
import { scoreRun } from '@/engine/scoring'
import type { TheoryAnswer, TheoryTest } from '@/engine/types'
import { seedIfEmpty, SEED_EPOCH } from '@/seed/seed'
import { EVALUATION_CONTENT } from './content'
import { seedEvaluationContent } from './seedEvaluation'

const fresh = () => createDb('test-' + newId())

const NB_COMPETENCES = 7
const NB_EPREUVES = 13
const NB_LIGNES = NB_COMPETENCES + NB_COMPETENCES /* politiques */ + NB_EPREUVES + NB_EPREUVES /* versions */

async function toutesLesLignes(db: RoadmapDB) {
  return {
    competencies: await db.competencies.toArray(),
    competencyPolicies: await db.competencyPolicies.toArray(),
    assessments: await db.assessments.toArray(),
    assessmentVersions: await db.assessmentVersions.toArray(),
  }
}

describe('seedEvaluationContent', () => {
  it('ajoute le contenu fourni, horodaté SEED_EPOCH, avec les ids attendus', async () => {
    const db = fresh()
    const { added } = await seedEvaluationContent(db)
    expect(added).toBe(NB_LIGNES)
    const rows = await toutesLesLignes(db)
    expect(rows.competencies).toHaveLength(NB_COMPETENCES)
    expect(rows.assessments).toHaveLength(NB_EPREUVES)
    expect(rows.assessmentVersions).toHaveLength(NB_EPREUVES)
    expect(rows.competencyPolicies).toHaveLength(NB_COMPETENCES)
    for (const r of Object.values(rows).flat()) {
      expect(r.createdAt).toBe(SEED_EPOCH)
      expect(r.updatedAt).toBe(SEED_EPOCH)
      expect(r.origin).toBe('fourni')
      expect(r.deletedAt).toBeNull()
    }
    const strlen = await db.assessments.get(seedId('eval:assessment:c-strlen-strcpy'))
    expect(strlen?.currentVersionId).toBe(seedId('eval:version:c-strlen-strcpy:1'))
    const memoire = await db.competencies.get(seedId('eval:competency:c-memoire'))
    expect(memoire?.skillId).toBe(seedId('skill:A'))
    expect(memoire?.policyId).toBe(seedId('eval:policy:c-memoire:1'))
    const politique = await db.competencyPolicies.get(seedId('eval:policy:c-memoire:1'))
    expect(politique?.rules).toEqual({
      requiredAssessmentIds: [seedId('eval:assessment:c-strdup'), seedId('eval:assessment:c-liste-chainee')],
      minScorePerAssessment: 80,
      minPassedCount: 3,
      minAverage: null,
      requireTransfer: true,
      validityDays: null,
    })
    const transfert = await db.assessments.get(seedId('eval:assessment:c-transfert-split'))
    expect(transfert?.transfer).toBe(true)
  })

  it('seed deux fois → added 0 la 2e fois, rien réécrit (updatedAt identique)', async () => {
    const db = fresh()
    await seedEvaluationContent(db)
    const avant = await toutesLesLignes(db)
    expect((await seedEvaluationContent(db)).added).toBe(0)
    expect(await toutesLesLignes(db)).toEqual(avant)
  })

  it('un utilisateur v1 déjà préchargé reçoit le contenu, indépendamment de seedIfEmpty', async () => {
    const db = fresh()
    expect(await seedIfEmpty(db, new Date(2026, 11, 15))).toBe('seeded')
    expect(await db.competencies.count()).toBe(0)
    expect(await seedIfEmpty(db, new Date(2026, 11, 16))).toBe('skipped')
    expect((await seedEvaluationContent(db)).added).toBe(NB_LIGNES)
    expect(await db.assessments.count()).toBe(NB_EPREUVES)
  })

  it('ne modifie ni ne supprime une ligne existante, et n’ajoute que ce qui manque', async () => {
    const db = fresh()
    await seedEvaluationContent(db)
    const id = seedId('eval:competency:py-objet')
    await patch(db.competencies, id, { title: 'Titre modifié par l’utilisateur' }, '2027-01-01T00:00:00.000Z')
    await db.assessments.delete(seedId('eval:assessment:sql-select'))
    const { added } = await seedEvaluationContent(db)
    expect(added).toBe(1)
    expect((await db.competencies.get(id))?.title).toBe('Titre modifié par l’utilisateur')
    expect((await db.competencies.get(id))?.updatedAt).toBe('2027-01-01T00:00:00.000Z')
    expect(await db.assessments.get(seedId('eval:assessment:sql-select'))).toBeDefined()
  })

  it('chaque barème = 100, chaque épreuve a ≥1 test caché, chaque politique référence des épreuves existantes', async () => {
    const db = fresh()
    await seedEvaluationContent(db)
    const versions = await db.assessmentVersions.toArray()
    for (const v of versions) {
      expect(v.content.rubric.reduce((s, c) => s + c.points, 0), v.id).toBe(100)
      expect(v.content.tests.some((t) => !t.public), v.id).toBe(true)
      expect(v.content.tests.length, v.id).toBeGreaterThanOrEqual(4)
    }
    const assessmentIds = new Set((await db.assessments.toArray()).map((a) => a.id))
    for (const p of await db.competencyPolicies.toArray()) {
      expect(p.rules.requiredAssessmentIds.length).toBeGreaterThan(0)
      for (const id of p.rules.requiredAssessmentIds) expect(assessmentIds.has(id), id).toBe(true)
    }
    for (const a of await db.assessments.toArray()) {
      const comp = await db.competencies.get(a.competencyId)
      expect(comp, a.id).toBeDefined()
    }
  })

  it('contentHash stable entre deux seeds, et égal au hash du contenu stocké', async () => {
    const a = fresh()
    const b = fresh()
    await seedEvaluationContent(a)
    await seedEvaluationContent(b)
    const va = (await a.assessmentVersions.toArray()).sort((x, y) => x.id.localeCompare(y.id))
    const vb = (await b.assessmentVersions.toArray()).sort((x, y) => x.id.localeCompare(y.id))
    expect(va.map((v) => v.contentHash)).toEqual(vb.map((v) => v.contentHash))
    for (const v of va) {
      expect(v.contentHash).toMatch(/^[0-9a-f]{64}$/)
      expect(v.contentHash).toBe(await contentHash(v.content))
    }
    expect(new Set(va.map((v) => v.contentHash)).size).toBe(va.length)
  })
})

/* ---------- Théorie : notée dans le navigateur, sans correcteur ---------- */

const theoryBundles = EVALUATION_CONTENT.assessments.filter((b) => b.assessment.kind === 'theorie')

function bonneReponse(a: TheoryAnswer): string | number[] {
  switch (a.type) {
    case 'choix': return [...a.correct]
    case 'texte': return a.accepted[0]
    case 'ip': return a.value
    case 'nombre': return String(a.value)
  }
}

function mauvaiseReponse(a: TheoryAnswer): string | number[] {
  switch (a.type) {
    case 'choix': return a.options.map((_, i) => i).filter((i) => !a.correct.includes(i))
    case 'texte': return 'zzz'
    case 'ip': return '0.0.0.0'
    case 'nombre': return '-1'
  }
}

describe('épreuves de théorie', () => {
  it('il y a trois épreuves de théorie', () => {
    expect(theoryBundles.map((b) => b.assessment.slug).sort()).toEqual([
      'anglais-grammaire-vocab', 'reseau-osi', 'reseau-subnetting',
    ])
  })

  for (const bundle of theoryBundles) {
    const content = bundle.versions[0]
    const tests = content.tests as TheoryTest[]

    it(`${bundle.assessment.slug} : de bonnes réponses donnent 100 et réussissent`, async () => {
      const answers = Object.fromEntries(tests.map((t) => [t.id, bonneReponse(t.answer)]))
      const run = await theoryEvaluator.evaluate(content, { answers })
      if (!run.ok) throw new Error('évaluation théorie impossible')
      const score = scoreRun(content, run.results)
      expect(score.final).toBe(100)
      expect(score.passed).toBe(true)
      expect(score.eliminatory).toEqual([])
    })

    it(`${bundle.assessment.slug} : de fausses réponses échouent`, async () => {
      const answers = Object.fromEntries(tests.map((t) => [t.id, mauvaiseReponse(t.answer)]))
      const run = await theoryEvaluator.evaluate(content, { answers })
      if (!run.ok) throw new Error('évaluation théorie impossible')
      const score = scoreRun(content, run.results)
      expect(score.passed).toBe(false)
      expect(score.final).toBe(0)
    })

    it(`${bundle.assessment.slug} : une seule mauvaise réponse sur une question critique fait échouer`, async () => {
      const critique = tests.find((t) => t.critical)!
      const answers = Object.fromEntries(tests.map((t) => [t.id, bonneReponse(t.answer)]))
      answers[critique.id] = mauvaiseReponse(critique.answer)
      const run = await theoryEvaluator.evaluate(content, { answers })
      if (!run.ok) throw new Error('évaluation théorie impossible')
      const score = scoreRun(content, run.results)
      expect(score.passed).toBe(false)
      expect(score.eliminatory.map((e) => e.testId)).toEqual([critique.id])
    })
  }
})
