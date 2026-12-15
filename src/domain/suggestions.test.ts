import { describe, expect, it } from 'vitest'
import { dashboardSuggestions } from './suggestions'
import type { Exercise, LearningModule, Skill, Task } from './types'

const skill = (id: string, priority: Skill['priority'], sortOrder: number) => ({ id, priority, sortOrder }) as Skill
const input = {
  tasks: [] as Task[],
  today: '2026-12-15',
  skills: [skill('A', 'ELEVEE', 1), skill('B', 'COMPLEMENTAIRE', 2)],
  skillProgress: { A: 0, B: 0 },
  dependencies: [],
  modules: [{ id: 'm1', skillId: 'A', sortOrder: 1 }] as LearningModule[],
  exercises: [{ id: 'e1', moduleId: 'm1', state: 'A_FAIRE', statement: 'Écrire strlen' }] as Exercise[],
  lastExportAt: '2026-12-10T10:00:00.000Z',
}
const t = (p: Partial<Task>) => ({ status: 'A_FAIRE', deletedAt: null, dueDate: null, ...p }) as Task

describe('dashboardSuggestions', () => {
  it('compte les tâches en retard en une suggestion', () => {
    const s = dashboardSuggestions({ ...input, tasks: [t({ dueDate: '2026-12-01' }), t({ dueDate: '2026-12-14' }), t({ dueDate: '2026-12-15' }), t({ dueDate: '2026-12-01', deletedAt: 'x' })] })
    const r = s.filter((x) => x.kind === 'retard')
    expect(r).toHaveLength(1)
    expect(r[0].detail).toContain('2')
    expect(r[0].to).toBe('/taches')
  })
  it('propose le prochain exercice de la première compétence disponible', () => {
    const s = dashboardSuggestions(input)
    const e = s.find((x) => x.kind === 'exercice')
    expect(e?.to).toBe('/roadmap/A')
  })
  it('saute une compétence non disponible', () => {
    const s = dashboardSuggestions({
      ...input,
      skills: [skill('A', 'ELEVEE', 1), skill('B', 'COMPLEMENTAIRE', 2)],
      dependencies: [{ skillId: 'A', requiresSkillId: 'B' }] as never,
      modules: [{ id: 'm1', skillId: 'A', sortOrder: 1 }, { id: 'm2', skillId: 'B', sortOrder: 1 }] as LearningModule[],
      exercises: [...input.exercises, { id: 'e2', moduleId: 'm2', state: 'A_FAIRE', statement: 'b' } as Exercise],
    })
    expect(s.find((x) => x.kind === 'exercice')?.to).toBe('/roadmap/B')
  })
  it("suggère l'export si jamais exporté ou ancien de plus de 30 jours", () => {
    expect(dashboardSuggestions(input).some((x) => x.kind === 'export')).toBe(false)
    expect(dashboardSuggestions({ ...input, lastExportAt: null }).some((x) => x.kind === 'export')).toBe(true)
    expect(dashboardSuggestions({ ...input, lastExportAt: '2026-11-10T10:00:00.000Z' }).some((x) => x.kind === 'export')).toBe(true)
    expect(dashboardSuggestions({ ...input, lastExportAt: '2026-11-15T10:00:00.000Z' }).some((x) => x.kind === 'export')).toBe(false)
  })
  it('ne produit aucun retard sans tâche en retard', () => {
    expect(dashboardSuggestions(input).some((x) => x.kind === 'retard')).toBe(false)
  })
})
