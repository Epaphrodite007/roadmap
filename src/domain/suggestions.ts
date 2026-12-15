import { daysBetween } from './dates'
import { isOverdue } from './tasks'
import { availableSkillIds, orderSkills } from './weekGenerator'
import type { Exercise, LearningModule, Skill, SkillDependency, Task } from './types'

export type Suggestion = {
  /** `relance` : produit à l'étape 2 (candidatures), aucun producteur ici. */
  kind: 'retard' | 'relance' | 'exercice' | 'export'
  title: string
  detail: string
  /** Route de destination. */
  to: string
}

export type SuggestionsInput = {
  tasks: Task[]
  /** Jour local YYYY-MM-DD. */
  today: string
  skills: Skill[]
  skillProgress: Record<string, number>
  dependencies: SkillDependency[]
  modules: LearningModule[]
  exercises: Exercise[]
  /** Horodatage ISO du dernier export, ou null. */
  lastExportAt: string | null
  /** Défaut : 30. */
  exportReminderDays?: number
}

function dayOf(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function dashboardSuggestions(input: SuggestionsInput): Suggestion[] {
  const out: Suggestion[] = []

  const overdue = input.tasks.filter((t) => t.deletedAt == null && isOverdue(t, input.today)).length
  if (overdue > 0) {
    out.push({
      kind: 'retard',
      title: 'Tâches en retard',
      detail: overdue === 1 ? '1 tâche est en retard.' : `${overdue} tâches sont en retard.`,
      to: '/taches',
    })
  }

  // Prochain exercice de la première compétence disponible (priorité, puis sortOrder) qui en a un.
  const available = availableSkillIds(input.skills, input.dependencies, input.skillProgress)
  for (const s of orderSkills(input.skills)) {
    if (!available.has(s.id)) continue
    const mods = input.modules.filter((m) => m.skillId === s.id && m.deletedAt == null).sort((a, b) => a.sortOrder - b.sortOrder)
    for (const m of mods) {
      const next = input.exercises.find((e) => e.moduleId === m.id && e.deletedAt == null && e.state !== 'VALIDE')
      if (next) {
        out.push({ kind: 'exercice', title: `Prochain exercice : ${s.title}`, detail: next.statement, to: `/roadmap/${s.id}` })
        break
      }
    }
    if (out.some((x) => x.kind === 'exercice')) break
  }

  const limit = input.exportReminderDays ?? 30
  if (input.lastExportAt === null) {
    out.push({ kind: 'export', title: 'Exporter mes données', detail: "Aucun export n'a encore été fait.", to: '/parametres' })
  } else {
    const days = daysBetween(dayOf(input.lastExportAt), input.today)
    if (days > limit) {
      out.push({ kind: 'export', title: 'Exporter mes données', detail: `Dernier export il y a ${days} jours.`, to: '/parametres' })
    }
  }

  return out
}
