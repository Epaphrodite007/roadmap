import { addDays, isoToLocalDay, maxDay, minDay } from './dates'
import type {
  EpitechLoad,
  Exercise,
  InternshipStep,
  LearningModule,
  Phase,
  Skill,
  SkillDependency,
  SkillPriority,
  Task,
} from './types'

/** Progression minimale d'une dépendance pour débloquer une compétence. */
export const DEPENDENCY_THRESHOLD = 0.3

export const REVISION_MINUTES = 30
export const STAGE_STEP_MINUTES = 60
const MIN_EXERCISE_MINUTES = 30

export type Proposal = {
  /** Clé déterministe, stable d'un appel à l'autre : `exercise:<id>`, `revision:<moduleId>:<J3|J10>`, `stage:<stepId>`. */
  key: string
  title: string
  kind: Task['kind']
  minutes: number
  dueDate: string
  skillId?: string
  moduleId?: string
  exerciseId?: string
  reason: string
}

export type WeekInput = {
  weekStart: string
  today: string
  load: EpitechLoad
  caps: Record<EpitechLoad, number>
  phases: Phase[]
  skills: Skill[]
  skillProgress: Record<string, number>
  dependencies: SkillDependency[]
  modules: LearningModule[]
  exercises: Exercise[]
  existingTasks: Task[]
  internshipSteps: InternshipStep[]
}

const PRIORITY_RANK: Record<SkillPriority, number> = { ELEVEE: 0, INTERMEDIAIRE: 1, COMPLEMENTAIRE: 2 }

/** Compétences triées : priorité (élevée d'abord), puis `sortOrder`. */
export function orderSkills(skills: Skill[]): Skill[] {
  return skills
    .filter((s) => s.deletedAt == null)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.sortOrder - b.sortOrder)
}

/** Une compétence est disponible si toutes ses dépendances sont à au moins 0,30 (sans dépendance : disponible). */
export function availableSkillIds(
  skills: Skill[],
  dependencies: SkillDependency[],
  skillProgress: Record<string, number>,
): Set<string> {
  const ok = new Set<string>()
  for (const s of skills) {
    if (s.deletedAt != null) continue
    const deps = dependencies.filter((d) => d.skillId === s.id && d.deletedAt == null)
    if (deps.every((d) => (skillProgress[d.requiresSkillId] ?? 0) >= DEPENDENCY_THRESHOLD)) ok.add(s.id)
  }
  return ok
}

function roundTo15(n: number): number {
  return Math.round(n / 15) * 15
}

export function proposeWeek(input: WeekInput): Proposal[] {
  const { weekStart, today } = input
  const weekEnd = addDays(weekStart, 6)
  const inWeek = (day: string | null) => day !== null && day >= weekStart && day <= weekEnd
  const cap = input.caps[input.load]
  const live = input.existingTasks.filter((t) => t.deletedAt == null && t.status !== 'TERMINEE')
  // Tâches vivantes déjà rattachées à la semaine (par `weekStart` ou par échéance), comptées une seule fois.
  const weekTasks = live.filter((t) => t.weekStart === weekStart || inWeek(t.dueDate))
  // Une tâche « exercice » liée à un module mais sans exercice précis couvre les exercices de ce module pour la semaine.
  const coveredModules = new Set(
    weekTasks.filter((t) => t.kind === 'exercice' && t.moduleId != null && t.exerciseId == null).map((t) => t.moduleId!),
  )

  type Raw = Omit<Proposal, 'dueDate'> & { latest?: string }
  const raw: Raw[] = []
  // La charge déclarée inclut le travail déjà prévu cette semaine.
  let total = weekTasks.reduce((n, t) => n + (t.estimatedMinutes ?? 0), 0)
  let stopped = false
  const push = (p: Raw) => {
    if (stopped) return
    if (total + p.minutes > cap) {
      stopped = true
      return
    }
    total += p.minutes
    raw.push(p)
  }

  const skillById = new Map(input.skills.filter((s) => s.deletedAt == null).map((s) => [s.id, s]))
  const mods = input.modules.filter((m) => m.deletedAt == null)

  // 3. Révisions J+3 / J+10
  for (const m of mods) {
    if (!m.completedAt) continue
    const done = isoToLocalDay(m.completedAt)
    const tag = inWeek(addDays(done, 3)) ? 'J3' : inWeek(addDays(done, 10)) ? 'J10' : null
    if (!tag) continue
    const covered = live.some(
      (t) => t.kind === 'revision' && t.moduleId === m.id && (t.weekStart === weekStart || inWeek(t.dueDate)),
    )
    if (covered) continue
    push({
      key: `revision:${m.id}:${tag}`,
      title: `Révision : ${m.title}`,
      kind: 'revision',
      minutes: REVISION_MINUTES,
      skillId: m.skillId,
      moduleId: m.id,
      reason: `Module terminé il y a ${tag === 'J3' ? '3' : '10'} jours : révision espacée.`,
    })
  }

  // 4. Étapes de stage
  const steps = input.internshipSteps
    .filter((s) => s.deletedAt == null && s.status !== 'VALIDE' && inWeek(s.dueDate))
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.order - b.order)
  for (const s of steps) {
    if (live.some((t) => t.kind === 'stage' && t.title === s.title)) continue
    push({
      key: `stage:${s.id}`,
      title: s.title,
      kind: 'stage',
      minutes: STAGE_STEP_MINUTES,
      latest: s.dueDate ?? undefined,
      reason: 'Étape de la recherche de stage à échéance cette semaine.',
    })
  }

  // 1 + 2 + 5. Exercices des modules de la phase en cours, compétences disponibles
  const phase =
    input.phases.find((p) => p.deletedAt == null && p.start <= weekStart && weekStart <= p.end) ??
    input.phases.find((p) => p.deletedAt == null && p.start <= weekEnd && weekStart <= p.end)
  if (phase) {
    const available = availableSkillIds(input.skills, input.dependencies, input.skillProgress)
    const rank = new Map(orderSkills(input.skills).map((s, i) => [s.id, i]))
    const phaseMods = mods
      .filter((m) => m.phaseNumbers.includes(phase.number) && !m.completedAt && available.has(m.skillId) && skillById.has(m.skillId))
      .sort((a, b) => rank.get(a.skillId)! - rank.get(b.skillId)! || a.sortOrder - b.sortOrder)
    for (const m of phaseMods) {
      if (coveredModules.has(m.id)) continue
      const exs = input.exercises.filter((e) => e.moduleId === m.id && e.deletedAt == null)
      if (exs.length === 0) continue
      const minutes = Math.max(MIN_EXERCISE_MINUTES, roundTo15(m.estimatedMinutes / exs.length))
      for (const e of exs) {
        if (e.state === 'VALIDE') continue
        if (live.some((t) => t.exerciseId === e.id)) continue
        push({
          key: `exercise:${e.id}`,
          title: e.statement,
          kind: 'exercice',
          minutes,
          skillId: m.skillId,
          moduleId: m.id,
          exerciseId: e.id,
          reason: `Module « ${m.title} » de la phase ${phase.number}, compétence ${skillById.get(m.skillId)!.title}.`,
        })
      }
    }
  }

  // 8. Répartition lundi → vendredi, jamais avant aujourd'hui
  return raw.map(({ latest, ...p }, i) => {
    const day = addDays(weekStart, i % 5)
    return { ...p, dueDate: maxDay(latest ? minDay(latest, day) : day, today) }
  })
}
