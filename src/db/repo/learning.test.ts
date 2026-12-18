import { beforeEach, describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import {
  confirmLevel, createCriterion, createExercise, createLesson, createModule, createSkill, setCriterionMet,
  setExerciseState, softDeleteExercise, softDeleteCriterion, softDeleteSkill, toggleLessonSeen, updateExercise, updateSkill, markModuleCompletedIfDone,
} from '@/db/repo/learning'
import { put, stamp } from '@/db/repo/base'
import { newId } from '@/domain/ids'
import { seedId } from '@/domain/ids'
import type { CompetencyStatus } from '@/engine/types'
import { seedIfEmpty } from '@/seed/seed'

let database: RoadmapDB
beforeEach(async () => {
  database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
})

const skillA = () => database.skills.filter((s) => s.code === 'A').first().then((s) => s!)

const MESSAGE = 'Maîtrisé exige que toutes les compétences évaluables de ce domaine soient démontrées par le moteur.'

/** Ajoute une compétence évaluable au domaine, avec un historique injecté à `status`. */
async function addCompetency(skillId: string, id: string, status: CompetencyStatus) {
  const at = '2026-12-16T10:00:00.000Z'
  await put(database.competencyPolicies, stamp({
    id: `pol-${id}`, competencyId: id, version: 1,
    rules: { requiredAssessmentIds: [], minScorePerAssessment: 80, minPassedCount: 1, minAverage: null, requireTransfer: false, validityDays: null },
  }, 'fourni', at))
  await put(database.competencies, stamp({
    id, skillId, moduleId: null, title: id, description: '', objectives: [], subCompetencies: [],
    level: 1 as const, policyId: `pol-${id}`, sortOrder: 1,
  }, 'fourni', at))
  await put(database.competencyHistory, stamp({
    competencyId: id, from: null, to: status, reason: 'test', runId: null, policyVersion: 1, at,
  }, 'utilisateur', at))
}

describe('confirmLevel', () => {
  it('refuse MAITRISE même avec tous les critères cochés et prouvés, et n’écrit rien', async () => {
    const a = await skillA()
    const crits = await database.criteria.where('skillId').equals(a.id).filter((c) => c.moduleId === null).toArray()
    expect(crits.length).toBeGreaterThan(0)
    for (const c of crits) await setCriterionMet(c.id, true, 'https://github.com/x/preuve', database)
    await expect(confirmLevel(a.id, 'MAITRISE', database)).rejects.toThrow(MESSAGE)
    expect((await database.skills.get(a.id))!.level).toBe('A_EVALUER')
  })

  it('refuse MAITRISE quand une compétence du domaine n’est pas maîtrisée', async () => {
    const a = await skillA()
    await addCompetency(a.id, 'c1', 'MAITRISEE')
    await addCompetency(a.id, 'c2', 'EN_PRATIQUE')
    await expect(confirmLevel(a.id, 'MAITRISE', database)).rejects.toThrow(MESSAGE)
    expect((await database.skills.get(a.id))!.level).toBe('A_EVALUER')
  })

  it('accepte MAITRISE quand toutes les compétences du domaine sont MAITRISEE', async () => {
    const a = await skillA()
    await addCompetency(a.id, 'c1', 'MAITRISEE')
    await addCompetency(a.id, 'c2', 'MAITRISEE')
    await confirmLevel(a.id, 'MAITRISE', database)
    expect((await database.skills.get(a.id))!.level).toBe('MAITRISE')
  })

  it('accepte librement les autres niveaux', async () => {
    const a = await skillA()
    await confirmLevel(a.id, 'EN_PRATIQUE', database)
    expect((await database.skills.get(a.id))!.level).toBe('EN_PRATIQUE')
  })
})

describe('achèvement des modules', () => {
  it('renseigne completedAt quand tout est validé, le retire sinon', async () => {
    const m = (await database.modules.get(seedId('module:A1')))!
    const exs = await database.exercises.where('moduleId').equals(m.id).toArray()
    const crs = await database.criteria.where('moduleId').equals(m.id).toArray()
    expect(exs.length + crs.length).toBeGreaterThan(0)
    for (const e of exs) await setExerciseState(e.id, 'VALIDE', undefined, database)
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
    for (const c of crs) await setCriterionMet(c.id, true, undefined, database)
    expect((await database.modules.get(m.id))!.completedAt).not.toBeNull()
    await setCriterionMet(crs[0].id, false, undefined, database)
    const c0 = (await database.criteria.get(crs[0].id))!
    expect(c0.metAt).toBeNull()
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
    await setExerciseState(exs[0].id, 'EN_COURS', undefined, database)
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
  })

  it('un module sans exercice ni critère n’est pas terminé', async () => {
    const a = await skillA()
    const m = await createModule({ skillId: a.id, code: 'A9', title: 'Vide' }, database)
    await markModuleCompletedIfDone(m.id, database)
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
  })
})

describe('exercices, leçons, critères', () => {
  it('validation : date et preuve', async () => {
    const e = (await database.exercises.toArray())[0]
    const v = await setExerciseState(e.id, 'VALIDE', 'https://exemple.fr/p', database)
    expect(v.validatedAt).not.toBeNull()
    expect(v.proofUrl).toBe('https://exemple.fr/p')
    const back = await setExerciseState(e.id, 'A_FAIRE', undefined, database)
    expect(back.validatedAt).toBeNull()
  })

  it('bascule une leçon vue', async () => {
    const l = (await database.lessons.toArray())[0]
    expect((await toggleLessonSeen(l.id, database)).seen).toBe(true)
    expect((await toggleLessonSeen(l.id, database)).seen).toBe(false)
  })
})

describe('CRUD', () => {
  it('crée avec origine utilisateur, conserve l’origine proposé à l’édition, supprime logiquement', async () => {
    const m = (await database.modules.get(seedId('module:A1')))!
    const ex = await createExercise({ moduleId: m.id, statement: 'Mon exercice' }, database)
    expect(ex.origin).toBe('utilisateur')
    expect(ex.state).toBe('A_FAIRE')
    const l = await createLesson({ moduleId: m.id, title: 'L' }, database)
    expect(l.origin).toBe('utilisateur')
    const c = await createCriterion({ moduleId: m.id, label: 'C' }, database)
    expect(c.skillId).toBeNull()
    const seeded = (await database.exercises.where('moduleId').equals(m.id).toArray()).find((e) => e.origin === 'propose')!
    const upd = await updateExercise(seeded.id, { statement: 'Modifié', difficulty: undefined }, database)
    expect(upd.origin).toBe('propose')
    expect(upd.difficulty).toBe(seeded.difficulty)
    const s = await createSkill({ code: 'A', title: 'Test', priority: 'ELEVEE' }, database)
    expect(s.level).toBe('A_EVALUER')
    await updateSkill(s.id, { title: 'T2' }, database)
    await softDeleteSkill(s.id, database)
    expect((await database.skills.get(s.id))!.deletedAt).not.toBeNull()
  })
})

describe('protection du niveau', () => {
  it('updateSkill et createSkill n’écrivent jamais le niveau', async () => {
    const a = await skillA()
    await updateSkill(a.id, { level: 'MAITRISE', title: 'X' } as never, database)
    const after = (await database.skills.get(a.id))!
    expect(after.level).toBe('A_EVALUER')
    expect(after.title).toBe('X')
    const s = await createSkill({ code: 'B', title: 'N', priority: 'ELEVEE', level: 'MAITRISE' } as never, database)
    expect(s.level).toBe('A_EVALUER')
  })
})

describe('achèvement recalculé par le CRUD', () => {
  async function completeA1() {
    const m = (await database.modules.get(seedId('module:A1')))!
    for (const e of await database.exercises.where('moduleId').equals(m.id).toArray()) await setExerciseState(e.id, 'VALIDE', undefined, database)
    for (const c of await database.criteria.where('moduleId').equals(m.id).toArray()) await setCriterionMet(c.id, true, undefined, database)
    expect((await database.modules.get(m.id))!.completedAt).not.toBeNull()
    return m
  }

  it('ajouter un exercice ou un critère à un module terminé efface completedAt', async () => {
    const m = await completeA1()
    await createExercise({ moduleId: m.id, statement: 'Nouveau' }, database)
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
    const m2 = (await database.modules.get(seedId('module:A2')))!
    expect(m2.completedAt).toBeNull()
  })

  it('supprimer un exercice validé ou un critère atteint recalcule ; supprimer le dernier en attente termine', async () => {
    const m = await completeA1()
    const extra = await createExercise({ moduleId: m.id, statement: 'Dernier' }, database)
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
    await softDeleteExercise(extra.id, database)
    expect((await database.modules.get(m.id))!.completedAt).not.toBeNull()
    const crit = await createCriterion({ moduleId: m.id, label: 'Nouveau' }, database)
    expect((await database.modules.get(m.id))!.completedAt).toBeNull()
    await softDeleteCriterion(crit.id, database)
    expect((await database.modules.get(m.id))!.completedAt).not.toBeNull()
  })

  it('refuse un critère sans module ni compétence', async () => {
    await expect(createCriterion({ label: 'Orphelin' }, database)).rejects.toThrow()
  })
})
