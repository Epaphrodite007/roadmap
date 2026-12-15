import { describe, expect, it } from 'vitest'
import { proposeWeek } from './weekGenerator'
import type { Exercise, InternshipStep, LearningModule, Phase, Skill, SkillDependency, Task } from './types'

const WEEK = '2026-12-14'
const CAPS = { FAIBLE: 720, NORMALE: 480, FORTE: 240 }

const phase = { number: 1, start: '2026-12-01', end: '2027-01-31' } as Phase
const skill = (id: string, priority: Skill['priority'], sortOrder: number) => ({ id, priority, sortOrder, title: id }) as Skill
const mod = (id: string, skillId: string, sortOrder: number, extra: Partial<LearningModule> = {}) =>
  ({ id, skillId, sortOrder, title: id, estimatedMinutes: 240, phaseNumbers: [1], completedAt: null, ...extra }) as LearningModule
const ex = (id: string, moduleId: string, state: Exercise['state'] = 'A_FAIRE') =>
  ({ id, moduleId, state, statement: id }) as Exercise

const base = {
  weekStart: WEEK,
  today: '2026-12-14',
  load: 'NORMALE' as const,
  caps: CAPS,
  phases: [phase],
  skills: [skill('A', 'ELEVEE', 1), skill('B', 'ELEVEE', 2), skill('C', 'INTERMEDIAIRE', 3)],
  skillProgress: { A: 0, B: 0.1, C: 0 } as Record<string, number>,
  dependencies: [{ skillId: 'C', requiresSkillId: 'B' }] as SkillDependency[],
  modules: [mod('mA', 'A', 1), mod('mB', 'B', 1), mod('mC', 'C', 1)],
  exercises: [ex('e1', 'mA'), ex('e2', 'mA'), ex('e3', 'mB'), ex('e4', 'mC')],
  existingTasks: [] as Task[],
  internshipSteps: [] as InternshipStep[],
}

describe('proposeWeek', () => {
  it('ne dépasse pas le plafond de la charge FORTE', () => {
    const p = proposeWeek({ ...base, load: 'FORTE' })
    const total = p.reduce((s, x) => s + x.minutes, 0)
    expect(p.length).toBeGreaterThan(0)
    expect(total).toBeLessThanOrEqual(240)
  })
  it("ne propose rien pour une compétence dont une dépendance est sous 0,30", () => {
    const p = proposeWeek(base)
    expect(p.some((x) => x.skillId === 'C')).toBe(false)
    expect(p.some((x) => x.exerciseId === 'e4')).toBe(false)
  })
  it('propose pour C quand la dépendance atteint 0,30', () => {
    const p = proposeWeek({ ...base, load: 'FAIBLE', skillProgress: { A: 0, B: 0.3, C: 0 } })
    expect(p.some((x) => x.exerciseId === 'e4')).toBe(true)
  })
  it('ne repropose pas un exercice déjà en tâche, sauf si terminée ou supprimée', () => {
    const t = (p: Partial<Task>) => ({ exerciseId: 'e1', status: 'A_FAIRE', deletedAt: null, kind: 'exercice', ...p }) as Task
    expect(proposeWeek({ ...base, existingTasks: [t({})] }).some((x) => x.exerciseId === 'e1')).toBe(false)
    expect(proposeWeek({ ...base, existingTasks: [t({ status: 'TERMINEE' })] }).some((x) => x.exerciseId === 'e1')).toBe(true)
    expect(proposeWeek({ ...base, existingTasks: [t({ deletedAt: 'x' })] }).some((x) => x.exerciseId === 'e1')).toBe(true)
  })
  it('ne propose pas les exercices validés', () => {
    const p = proposeWeek({ ...base, exercises: [ex('e1', 'mA', 'VALIDE'), ex('e2', 'mA')] })
    expect(p.some((x) => x.exerciseId === 'e1')).toBe(false)
    expect(p.some((x) => x.exerciseId === 'e2')).toBe(true)
  })
  it('durée = estimation / nb exercices, arrondie à 15, minimum 30', () => {
    const p = proposeWeek({ ...base, modules: [mod('mA', 'A', 1, { estimatedMinutes: 220 })], exercises: [ex('e1', 'mA'), ex('e2', 'mA'), ex('e3', 'mA')] })
    expect(p.map((x) => x.minutes)).toEqual([75, 75, 75])
    const q = proposeWeek({ ...base, modules: [mod('mA', 'A', 1, { estimatedMinutes: 60 })], exercises: [ex('e1', 'mA'), ex('e2', 'mA'), ex('e3', 'mA')] })
    expect(q.map((x) => x.minutes)).toEqual([30, 30, 30])
  })
  it('propose une révision J+3 pour un module terminé le 11/12', () => {
    const p = proposeWeek({ ...base, modules: [mod('mA', 'A', 1, { completedAt: '2026-12-11' })], exercises: [] })
    expect(p).toHaveLength(1)
    expect(p[0]).toMatchObject({ key: 'revision:mA:J3', kind: 'revision', minutes: 30, moduleId: 'mA', skillId: 'A', dueDate: '2026-12-14' })
  })
  it('propose une révision J+10 et ne double pas une révision existante', () => {
    const m = mod('mA', 'A', 1, { completedAt: '2026-12-08T09:00:00.000Z' })
    const p = proposeWeek({ ...base, modules: [m], exercises: [] })
    expect(p[0].key).toBe('revision:mA:J10')
    const existing = { moduleId: 'mA', kind: 'revision', status: 'A_FAIRE', deletedAt: null, weekStart: WEEK, dueDate: '2026-12-18' } as Task
    expect(proposeWeek({ ...base, modules: [m], exercises: [], existingTasks: [existing] })).toHaveLength(0)
  })
  it('propose les étapes de stage non validées échéant dans la semaine, 60 min', () => {
    const steps = [
      { id: 's1', title: 'CV', dueDate: '2026-12-16', status: 'A_FAIRE' },
      { id: 's2', title: 'Hors semaine', dueDate: '2026-12-30', status: 'A_FAIRE' },
      { id: 's3', title: 'Fait', dueDate: '2026-12-15', status: 'VALIDE' },
    ] as InternshipStep[]
    const p = proposeWeek({ ...base, exercises: [], internshipSteps: steps })
    expect(p.map((x) => x.key)).toEqual(['stage:s1'])
    expect(p[0]).toMatchObject({ kind: 'stage', minutes: 60, dueDate: '2026-12-14' })
  })
  it('ordre : révisions, stage, puis exercices par priorité et ordre', () => {
    const steps = [{ id: 's1', title: 'CV', dueDate: '2026-12-16', status: 'A_FAIRE' }] as InternshipStep[]
    const p = proposeWeek({
      ...base,
      load: 'FAIBLE',
      internshipSteps: steps,
      modules: [mod('mA', 'A', 1, { completedAt: '2026-12-11' }), mod('mB', 'B', 1)],
    })
    expect(p.map((x) => x.key)).toEqual(['revision:mA:J3', 'stage:s1', 'exercise:e3'])
  })
  it('répartit (tourniquet) du lundi au vendredi, jamais avant aujourd’hui', () => {
    const many = Array.from({ length: 6 }, (_, i) => ex(`x${i}`, 'mA'))
    const p = proposeWeek({ ...base, modules: [mod('mA', 'A', 1, { estimatedMinutes: 180 })], exercises: many })
    expect(p.map((x) => x.dueDate)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-14'])
    const late = proposeWeek({ ...base, today: '2026-12-16', modules: [mod('mA', 'A', 1, { estimatedMinutes: 180 })], exercises: many })
    expect(late.slice(0, 3).map((x) => x.dueDate)).toEqual(['2026-12-16', '2026-12-16', '2026-12-16'])
    const weekend = proposeWeek({ ...base, today: '2026-12-19' })
    expect(weekend.every((x) => x.dueDate === '2026-12-19')).toBe(true)
  })
  it("ignore les modules hors de la phase en cours", () => {
    const p = proposeWeek({ ...base, modules: [mod('mA', 'A', 1, { phaseNumbers: [2] })] })
    expect(p.some((x) => x.moduleId === 'mA')).toBe(false)
  })
  it("ne place jamais une étape de stage après sa propre échéance", () => {
    const mods = ['a', 'b', 'c'].map((id) => mod(id, 'A', 1, { completedAt: '2026-12-11' }))
    const steps = [{ id: 's1', title: 'CV', dueDate: '2026-12-15', status: 'A_FAIRE' }] as InternshipStep[]
    const p = proposeWeek({ ...base, modules: mods, exercises: [], internshipSteps: steps })
    const stage = p.find((x) => x.key === 'stage:s1')!
    expect(p.length).toBe(4)
    expect(stage.dueDate <= '2026-12-15').toBe(true)
  })
  it('ignore les compétences supprimées', () => {
    const skills = base.skills.map((s) => (s.id === 'A' ? { ...s, deletedAt: 'x' } : s))
    const p = proposeWeek({ ...base, skills })
    expect(p.some((x) => x.skillId === 'A')).toBe(false)
    expect(p.some((x) => x.skillId === 'B')).toBe(true)
  })
  it('compte la charge des tâches déjà prévues dans la semaine (une seule fois chacune)', () => {
    const t = (p: Partial<Task>) => ({ status: 'A_FAIRE', deletedAt: null, kind: 'libre', exerciseId: null, moduleId: null, ...p }) as Task
    const existing = [
      t({ weekStart: WEEK, dueDate: '2026-12-15', estimatedMinutes: 120 }),
      t({ weekStart: null, dueDate: '2026-12-17', estimatedMinutes: 60 }),
      t({ weekStart: '2026-12-21', dueDate: '2026-12-22', estimatedMinutes: 500 }),
      t({ weekStart: WEEK, estimatedMinutes: 500, status: 'TERMINEE' }),
      t({ weekStart: WEEK, estimatedMinutes: 500, deletedAt: 'x' }),
    ]
    const p = proposeWeek({ ...base, load: 'FORTE', existingTasks: existing })
    expect(p.reduce((n, x) => n + x.minutes, 0)).toBeLessThanOrEqual(240 - 180)
    expect(proposeWeek({ ...base, load: 'FORTE', existingTasks: [t({ weekStart: WEEK, estimatedMinutes: 240 })] })).toEqual([])
  })
  it('une tâche « exercice » du module sans exercice précis couvre ce module pour la semaine', () => {
    const t = { status: 'A_FAIRE', deletedAt: null, kind: 'exercice', moduleId: 'mA', exerciseId: null, weekStart: WEEK, estimatedMinutes: 0 } as Task
    const p = proposeWeek({ ...base, existingTasks: [t] })
    expect(p.some((x) => x.moduleId === 'mA')).toBe(false)
    expect(p.some((x) => x.moduleId === 'mB')).toBe(true)
    const otherWeek = proposeWeek({ ...base, existingTasks: [{ ...t, weekStart: '2026-12-21' }] })
    expect(otherWeek.some((x) => x.moduleId === 'mA')).toBe(true)
  })
})
