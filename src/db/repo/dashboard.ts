import { db, type RoadmapDB } from '@/db/db'
import { alive } from '@/db/repo/base'
import { DEFAULT_SETTINGS } from '@/domain/defaults'
import { addDays, daysBetween, isoToLocalDay, weekStart } from '@/domain/dates'
import { moduleProgress, plannedPreparation, preparation, skillProgress } from '@/domain/progress'
import { dashboardSuggestions, type Suggestion } from '@/domain/suggestions'
import { isOverdue } from '@/domain/tasks'
import { availableSkillIds, orderSkills } from '@/domain/weekGenerator'
import type {
  CalendarEvent, Criterion, Exercise, Goal, LearningModule, Phase, Profile, Project, Settings, Skill, Task, TaskPriority, WeeklyObjective,
} from '@/domain/types'

export type Deadline = { kind: 'tache' | 'evenement'; id: string; title: string; date: string }

export type ProjectCard = { project: Project; progress: number | null }

export type SkillToWork = { skill: Skill; real: number; planned: number; gap: number }

export type DashboardData = {
  today: string
  profile: Profile | null
  priorityGoal: Goal | null
  /** Jours restants jusqu'à la date cible (négatif si dépassée). */
  countdownDays: number
  targetDate: string
  phase: Phase | null
  /** Jours restants dans la phase en cours, ou null s'il n'y en a pas. */
  phaseDaysLeft: number | null
  /** Préparation réelle et prévue, 0..1. */
  prepReal: number
  prepPlanned: number
  weekStart: string
  weekObjectives: WeeklyObjective[]
  todayTasks: Task[]
  /** Tâches non terminées dont l'échéance tombe dans les 7 jours (aujourd'hui inclus). */
  planned7d: number
  activeTasks: number
  overdueTasks: number
  deadlines: Deadline[]
  projects: ProjectCard[]
  skillsToWork: SkillToWork[]
  suggestions: Suggestion[]
}

const PRIORITY_RANK: Record<TaskPriority, number> = { BASSE: 0, NORMALE: 1, HAUTE: 2, URGENTE: 3 }
const ACTIVE_PROJECT_STATUSES = new Set(['EN_COURS', 'A_VERIFIER', 'IDEE'])

/** Progression réelle (0..1) de chaque compétence : exercices et critères de ses modules, pondérés par leur durée. */
export function realSkillProgress(
  skills: Skill[],
  modules: LearningModule[],
  exercises: Exercise[],
  criteria: Criterion[],
): Record<string, number> {
  const progressByModule = new Map(
    modules.map((m) => [
      m.id,
      moduleProgress(
        exercises.filter((e) => e.moduleId === m.id),
        criteria.filter((c) => c.moduleId === m.id),
      ),
    ]),
  )
  const real: Record<string, number> = {}
  for (const s of skills) {
    real[s.id] = skillProgress(
      modules
        .filter((m) => m.skillId === s.id)
        .map((m) => ({ estimatedMinutes: m.estimatedMinutes, progress: progressByModule.get(m.id) ?? 0 })),
    )
  }
  return real
}

export async function loadDashboard(today: string, database: RoadmapDB = db): Promise<DashboardData> {
  const [
    profiles, goals, phases, skills, dependencies, modules, exercises, criteria, projects, milestones,
    tasks, objectives, events, steps, settingsRow,
  ] = await Promise.all([
    database.profiles.toArray(), database.goals.toArray(), database.phases.toArray(),
    database.skills.toArray(), database.skillDependencies.toArray(), database.modules.toArray(),
    database.exercises.toArray(), database.criteria.toArray(), database.projects.toArray(),
    database.milestones.toArray(), database.tasks.toArray(), database.weeklyObjectives.toArray(),
    database.events.toArray(), database.internshipSteps.toArray(), database.settings.get('settings'),
  ])
  const settings: Pick<Settings, 'priorityWeights' | 'prepMix' | 'targetDate' | 'exportReminderDays' | 'lastExportAt'> = {
    ...DEFAULT_SETTINGS,
    ...(settingsRow ?? {}),
  }

  const liveSkills = orderSkills(alive(skills))
  const liveModules = alive(modules)
  const liveExercises = alive(exercises)
  const liveCriteria = alive(criteria)
  const liveTasks = alive(tasks)
  const livePhases = alive(phases)

  const realBySkill = realSkillProgress(liveSkills, liveModules, liveExercises, liveCriteria)

  // Projets : portfolio = jalons réalisés, sinon progression manuelle.
  const liveMilestones = alive(milestones)
  const projectProgress = (p: Project): number | null => {
    if (p.kind === 'portfolio') {
      const ms = liveMilestones.filter((m) => m.projectId === p.id)
      if (ms.length > 0) return ms.filter((m) => m.done).length / ms.length
    }
    return p.progressManual === null ? null : p.progressManual / 100
  }
  const liveProjects = alive(projects)

  const prepReal = preparation(
    {
      skills: liveSkills.map((s) => ({ priority: s.priority, progress: realBySkill[s.id] })),
      portfolioProjects: liveProjects.filter((p) => p.kind === 'portfolio').map((p) => projectProgress(p) ?? 0),
      internshipSteps: alive(steps).map((s) => s.status),
    },
    settings.priorityWeights,
    settings.prepMix,
  )

  // Prévu : chaque module est attendu entre le début de sa première phase et la fin de sa dernière.
  const phaseByNumber = new Map(livePhases.map((p) => [p.number as number, p]))
  const planningOf = (ms: typeof liveModules) =>
    ms.flatMap((m) => {
      const ph = m.phaseNumbers.map((n) => phaseByNumber.get(n)).filter((p): p is Phase => p !== undefined)
      if (ph.length === 0) return []
      return [{
        estimatedMinutes: m.estimatedMinutes,
        phaseStart: ph.map((p) => p.start).sort()[0],
        phaseEnd: ph.map((p) => p.end).sort().at(-1)!,
      }]
    })
  const prepPlanned = plannedPreparation(planningOf(liveModules), today)

  const phase = livePhases.find((p) => p.start <= today && today <= p.end) ?? null

  // Compétences à travailler.
  const available = availableSkillIds(liveSkills, alive(dependencies), realBySkill)
  const skillsToWork: SkillToWork[] = []
  if (phase) {
    for (const s of liveSkills) {
      if (!available.has(s.id)) continue
      const own = liveModules.filter((m) => m.skillId === s.id)
      if (!own.some((m) => m.phaseNumbers.includes(phase.number))) continue
      const planned = plannedPreparation(planningOf(own), today)
      skillsToWork.push({ skill: s, real: realBySkill[s.id], planned, gap: planned - realBySkill[s.id] })
    }
    // Tri stable : à écart égal, l'ordre priorité/sortOrder est conservé.
    skillsToWork.sort((a, b) => b.gap - a.gap)
  }

  const open = liveTasks.filter((t) => t.status !== 'TERMINEE')
  const todayTasks = open
    .filter((t) => t.dueDate !== null && t.dueDate <= today)
    .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))

  const horizon = addDays(today, 6)
  const deadlines: Deadline[] = [
    ...open
      .filter((t) => t.dueDate !== null && t.dueDate >= today)
      .map((t): Deadline => ({ kind: 'tache', id: t.id, title: t.title, date: t.dueDate! })),
    ...alive<CalendarEvent>(events)
      .map((e): Deadline => ({ kind: 'evenement', id: e.id, title: e.title, date: isoToLocalDay(e.start) }))
      .filter((e) => e.date >= today),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)

  const goalsAlive = alive(goals)
  const wk = weekStart(today)

  return {
    today,
    profile: alive(profiles)[0] ?? null,
    priorityGoal: goalsAlive.find((g) => g.isPriority) ?? null,
    countdownDays: daysBetween(today, settings.targetDate),
    targetDate: settings.targetDate,
    phase,
    phaseDaysLeft: phase ? daysBetween(today, phase.end) : null,
    prepReal,
    prepPlanned,
    weekStart: wk,
    weekObjectives: alive(objectives).filter((o) => o.weekStart === wk),
    todayTasks,
    planned7d: open.filter((t) => t.dueDate !== null && t.dueDate >= today && t.dueDate <= horizon).length,
    activeTasks: open.length,
    overdueTasks: open.filter((t) => isOverdue(t, today)).length,
    deadlines,
    projects: liveProjects
      .filter((p) => ACTIVE_PROJECT_STATUSES.has(p.status))
      .map((p) => ({ project: p, progress: projectProgress(p) })),
    skillsToWork: skillsToWork.slice(0, 3),
    suggestions: dashboardSuggestions({
      tasks: liveTasks,
      today,
      skills: liveSkills,
      skillProgress: realBySkill,
      dependencies: alive(dependencies),
      modules: liveModules,
      exercises: liveExercises,
      lastExportAt: settings.lastExportAt,
      exportReminderDays: settings.exportReminderDays,
    }),
  }
}
