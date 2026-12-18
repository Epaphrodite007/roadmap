import { db, type RoadmapDB } from '@/db/db'
import { alive, defined, put, patch, softDelete, stamp } from '@/db/repo/base'
import { realSkillProgress } from '@/db/repo/dashboard'
import { DEFAULT_SETTINGS } from '@/domain/defaults'
import { newId } from '@/domain/ids'
import { buildReschedule, FirmDeadlineError } from '@/domain/tasks'
import { proposeWeek, type Proposal } from '@/domain/weekGenerator'
import type { Base, EpitechLoad, Origin, SubTask, Task, TaskReschedule, TaskStatus, WeekPlan } from '@/domain/types'

/* Convention des dépôts : le dernier paramètre, optionnel, est `database: RoadmapDB = db`. */

export type TaskInput = Partial<Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>> & { title: string }

export async function createTask(input: TaskInput, database: RoadmapDB = db): Promise<Task> {
  const { origin = 'utilisateur' as Origin, ...rest } = input
  const task = stamp<Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'origin'>>(
    {
      description: '',
      category: 'APPRENTISSAGE',
      priority: 'NORMALE',
      status: 'A_FAIRE',
      startDate: null,
      dueDate: null,
      estimatedMinutes: 45,
      actualMinutes: 0,
      goalId: null,
      skillId: null,
      moduleId: null,
      exerciseId: null,
      projectId: null,
      weekStart: null,
      isFirmDeadline: false,
      kind: 'libre',
      completedAt: null,
      assessmentId: null,
      // Une clé explicitement `undefined` n'écrase pas la valeur par défaut.
      ...defined(rest),
    },
    origin,
  )
  return put(database.tasks, task)
}

/**
 * Met à jour une tâche. Une échéance ferme ne change pas (date modifiée ou drapeau retiré) sans
 * `confirmFirm` : l'erreur est levée avant toute écriture. Un changement de date est historisé.
 */
export function updateTask(
  id: string,
  changes: Partial<Omit<Task, 'id' | 'createdAt'>>,
  options: { confirmFirm?: boolean } = {},
  database: RoadmapDB = db,
): Promise<Task> {
  return database.transaction('rw', database.tasks, database.taskReschedules, async () => {
    const task = await database.tasks.get(id)
    if (!task || task.deletedAt !== null) throw new Error(`Enregistrement introuvable : ${id}`)
    const now = new Date().toISOString()
    const dateChanged = changes.dueDate !== undefined && changes.dueDate !== task.dueDate
    if (task.isFirmDeadline && options.confirmFirm !== true && (dateChanged || changes.isFirmDeadline === false)) {
      throw new FirmDeadlineError()
    }
    let history: Omit<TaskReschedule, keyof Base> | null = null
    if (dateChanged && changes.dueDate) {
      history = buildReschedule(task, changes.dueDate, '', now, { confirmFirm: options.confirmFirm }).history
    }
    const next = { ...task, ...changes, id: task.id, createdAt: task.createdAt, updatedAt: now }
    await database.tasks.put(next)
    if (history) await database.taskReschedules.put(stamp(history, 'utilisateur', now) as TaskReschedule)
    return next
  })
}

export function deleteTask(id: string, database: RoadmapDB = db): Promise<void> {
  return softDelete(database.tasks, id)
}

export function setTaskStatus(
  id: string,
  status: TaskStatus,
  now: string = new Date().toISOString(),
  database: RoadmapDB = db,
): Promise<Task> {
  return patch(database.tasks, id, { status, completedAt: status === 'TERMINEE' ? now : null }, now)
}

export async function listTasks(database: RoadmapDB = db): Promise<Task[]> {
  return alive(await database.tasks.toArray())
}

/**
 * Reporte une tâche : une seule transaction (tâches + historique). `buildReschedule` est appelé avant
 * toute écriture, donc une échéance ferme non confirmée rejette sans rien écrire.
 */
export function rescheduleTask(
  id: string,
  toDate: string,
  reason: string,
  confirmFirm: boolean,
  now: string = new Date().toISOString(),
  database: RoadmapDB = db,
): Promise<Task> {
  return database.transaction('rw', database.tasks, database.taskReschedules, async () => {
    const task = await database.tasks.get(id)
    if (!task || task.deletedAt !== null) throw new Error(`Enregistrement introuvable : ${id}`)
    const { taskChanges, history } = buildReschedule(task, toDate, reason, now, { confirmFirm })
    const next = { ...task, ...taskChanges, updatedAt: now }
    await database.tasks.put(next)
    await database.taskReschedules.put(stamp<Omit<TaskReschedule, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'origin'>>(history, 'utilisateur', now) as TaskReschedule)
    return next
  })
}

export async function listReschedules(taskId: string, database: RoadmapDB = db): Promise<TaskReschedule[]> {
  const rows = alive(await database.taskReschedules.toArray()).filter((r) => r.taskId === taskId)
  return rows.sort((a, b) => b.at.localeCompare(a.at))
}

/** Crée les tâches des propositions acceptées ; une proposition déjà couverte par une tâche vivante est ignorée. */
export async function acceptProposals(
  proposals: Proposal[],
  weekStart: string,
  database: RoadmapDB = db,
): Promise<Task[]> {
  return database.transaction('rw', database.tasks, async () => {
    const live = alive(await database.tasks.toArray())
    const created: Task[] = []
    for (const p of proposals) {
      const dup = live.some(
        (t) =>
          (p.exerciseId !== undefined && t.exerciseId === p.exerciseId) ||
          (p.kind === 'revision' && p.moduleId !== undefined && t.kind === 'revision' && t.moduleId === p.moduleId && t.weekStart === weekStart) ||
          (p.kind === 'stage' && t.kind === 'stage' && t.title === p.title),
      )
      if (dup) continue
      // Pas de clé `undefined` : elle écraserait les valeurs par défaut de createTask.
      const task = await createTask(
        {
          title: p.title,
          dueDate: p.dueDate,
          estimatedMinutes: p.minutes,
          kind: p.kind,
          weekStart,
          category: p.kind === 'stage' ? 'CANDIDATURES' : 'APPRENTISSAGE',
          origin: 'propose',
          ...(p.skillId !== undefined ? { skillId: p.skillId } : {}),
          ...(p.moduleId !== undefined ? { moduleId: p.moduleId } : {}),
          ...(p.exerciseId !== undefined ? { exerciseId: p.exerciseId } : {}),
        },
        database,
      )
      live.push(task)
      created.push(task)
    }
    return created
  })
}

/** Plan de la semaine ; `NORMALE` si rien n'a été enregistré (lecture seule, sans écriture). */
export async function getWeekPlan(weekStart: string, database: RoadmapDB = db): Promise<WeekPlan> {
  const existing = await database.weekPlans.get(weekStart)
  if (existing && existing.deletedAt === null) return existing
  return stamp({ id: weekStart, weekStart, load: 'NORMALE' as EpitechLoad }, 'utilisateur') as WeekPlan
}

export async function setWeekLoad(weekStart: string, load: EpitechLoad, database: RoadmapDB = db): Promise<WeekPlan> {
  if (await database.weekPlans.get(weekStart)) return patch(database.weekPlans, weekStart, { load, deletedAt: null })
  return put(database.weekPlans, await getWeekPlan(weekStart, database).then((p) => ({ ...p, load })))
}

/** Propositions de la semaine, calculées depuis la base (lecture seule). */
export async function loadWeekProposals(
  weekStart: string,
  today: string,
  database: RoadmapDB = db,
): Promise<Proposal[]> {
  const [phases, skills, dependencies, modules, exercises, criteria, tasks, steps, settingsRow, plan] = await Promise.all([
    database.phases.toArray(), database.skills.toArray(), database.skillDependencies.toArray(),
    database.modules.toArray(), database.exercises.toArray(), database.criteria.toArray(),
    database.tasks.toArray(), database.internshipSteps.toArray(), database.settings.get('settings'),
    getWeekPlan(weekStart, database),
  ])
  const liveSkills = alive(skills)
  const liveModules = alive(modules)
  const liveExercises = alive(exercises)
  return proposeWeek({
    weekStart,
    today,
    load: plan.load,
    caps: settingsRow?.loadCaps ?? DEFAULT_SETTINGS.loadCaps,
    phases: alive(phases),
    skills: liveSkills,
    skillProgress: realSkillProgress(liveSkills, liveModules, liveExercises, alive(criteria)),
    dependencies: alive(dependencies),
    modules: liveModules,
    exercises: liveExercises,
    existingTasks: alive(tasks),
    internshipSteps: alive(steps),
  })
}

/* ---------- Sous-tâches ---------- */

export async function listSubTasks(taskId: string, database: RoadmapDB = db): Promise<SubTask[]> {
  const rows = alive(await database.subTasks.toArray()).filter((s) => s.taskId === taskId)
  return rows.sort((a, b) => a.sortOrder - b.sortOrder)
}

export type SubTaskDraft = { id?: string; title: string; done: boolean }

/**
 * Remplace les sous-tâches d'une tâche : conserve les existantes (réécrites seulement si titre, état ou ordre change),
 * crée les nouvelles, supprime (logiquement) les retirées.
 */
export function saveSubTasks(taskId: string, drafts: SubTaskDraft[], database: RoadmapDB = db): Promise<void> {
  return database.transaction('rw', database.subTasks, async () => {
    const now = new Date().toISOString()
    const existing = alive(await database.subTasks.toArray()).filter((s) => s.taskId === taskId)
    const keep = new Set(drafts.flatMap((d) => (d.id ? [d.id] : [])))
    for (const s of existing) {
      if (!keep.has(s.id)) await database.subTasks.put({ ...s, deletedAt: now, updatedAt: now })
    }
    for (const [i, d] of drafts.entries()) {
      const prev = d.id ? existing.find((s) => s.id === d.id) : undefined
      if (prev) {
        // Une sous-tâche inchangée n'est pas réécrite : son `updatedAt` reste celui de sa dernière vraie modification.
        if (prev.title !== d.title || prev.done !== d.done || prev.sortOrder !== i) {
          await database.subTasks.put({ ...prev, title: d.title, done: d.done, sortOrder: i, updatedAt: now })
        }
      } else
        await database.subTasks.put(
          stamp({ id: newId(), taskId, title: d.title, done: d.done, sortOrder: i }, 'utilisateur', now) as SubTask,
        )
    }
  })
}
