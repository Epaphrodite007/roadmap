import type { Table } from 'dexie'
import { db, type RoadmapDB } from '@/db/db'
import { alive, patch, put, softDelete, stamp } from '@/db/repo/base'
import { canConfirmMastery } from '@/domain/progress'
import type {
  Base, Criterion, Exercise, ItemState, LearningModule, Lesson, MasteryLevel, Origin, Skill, SkillDependency,
} from '@/domain/types'

/* Convention des dépôts : le dernier paramètre, optionnel, est `database: RoadmapDB = db`. */

const bySort = <T extends { sortOrder: number }>(rows: T[]) => rows.sort((a, b) => a.sortOrder - b.sortOrder)

/** Retire les clés explicitement `undefined` pour ne jamais écraser une valeur existante. */
function defined<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T
}

type Fields<T> = Omit<T, keyof Base>
type Input<T, Required extends keyof T> = Pick<T, Required> & Partial<Fields<T>> & { origin?: Origin }
type Changes<T> = Partial<Fields<T>>

/* ---------- Lectures ---------- */

export async function listSkills(database: RoadmapDB = db): Promise<Skill[]> {
  return bySort(alive(await database.skills.toArray()))
}

export async function listDependencies(database: RoadmapDB = db): Promise<SkillDependency[]> {
  return alive(await database.skillDependencies.toArray())
}

export async function listModules(skillId?: string, database: RoadmapDB = db): Promise<LearningModule[]> {
  const rows = await database.modules.toArray()
  return bySort(alive(rows).filter((m) => skillId === undefined || m.skillId === skillId))
}

export async function listLessons(database: RoadmapDB = db): Promise<Lesson[]> {
  return alive(await database.lessons.toArray())
}

export async function listExercises(database: RoadmapDB = db): Promise<Exercise[]> {
  return alive(await database.exercises.toArray())
}

export async function listCriteria(database: RoadmapDB = db): Promise<Criterion[]> {
  return alive(await database.criteria.toArray())
}

/* ---------- Achèvement des modules ---------- */

/**
 * Renseigne `completedAt` quand tous les exercices sont validés et tous les critères atteints (au moins un des deux
 * doit exister), le remet à `null` sinon. À appeler dans la transaction qui a modifié l'exercice ou le critère.
 */
export function markModuleCompletedIfDone(moduleId: string, database: RoadmapDB = db): Promise<LearningModule | undefined> {
  return database.transaction('rw', database.modules, database.exercises, database.criteria, async () => {
    const mod = await database.modules.get(moduleId)
    if (!mod) return undefined
    const [exs, crs] = await Promise.all([
      database.exercises.where('moduleId').equals(moduleId).toArray(),
      database.criteria.where('moduleId').equals(moduleId).toArray(),
    ])
    const exercises = alive(exs)
    const criteria = alive(crs)
    const done =
      exercises.length + criteria.length > 0 &&
      exercises.every((e) => e.state === 'VALIDE') &&
      criteria.every((c) => c.met)
    if (done === (mod.completedAt !== null)) return mod
    return patch(database.modules, moduleId, { completedAt: done ? new Date().toISOString() : null })
  })
}

/* ---------- Actions de suivi ---------- */

export function toggleLessonSeen(id: string, database: RoadmapDB = db): Promise<Lesson> {
  return database.transaction('rw', database.lessons, async () => {
    const lesson = await database.lessons.get(id)
    if (!lesson) throw new Error(`Enregistrement introuvable : ${id}`)
    return patch(database.lessons, id, { seen: !lesson.seen })
  })
}

export function setExerciseState(
  id: string,
  state: ItemState,
  proofUrl?: string | null,
  database: RoadmapDB = db,
): Promise<Exercise> {
  return database.transaction('rw', database.exercises, database.modules, database.criteria, async () => {
    const now = new Date().toISOString()
    const current = await database.exercises.get(id)
    if (!current) throw new Error(`Enregistrement introuvable : ${id}`)
    const next = await patch(
      database.exercises,
      id,
      {
        state,
        validatedAt: state === 'VALIDE' ? (current.validatedAt ?? now) : null,
        ...(proofUrl !== undefined ? { proofUrl: proofUrl === null || proofUrl.trim() === '' ? null : proofUrl.trim() } : {}),
      },
      now,
    )
    await markModuleCompletedIfDone(next.moduleId, database)
    return next
  })
}

export function setCriterionMet(
  id: string,
  met: boolean,
  proof?: string | null,
  database: RoadmapDB = db,
): Promise<Criterion> {
  return database.transaction('rw', database.criteria, database.modules, database.exercises, async () => {
    const now = new Date().toISOString()
    const current = await database.criteria.get(id)
    if (!current) throw new Error(`Enregistrement introuvable : ${id}`)
    const next = await patch(
      database.criteria,
      id,
      {
        met,
        metAt: met ? (current.metAt ?? now) : null,
        ...(proof !== undefined ? { proof: proof === null || proof.trim() === '' ? null : proof.trim() } : {}),
      },
      now,
    )
    if (next.moduleId) await markModuleCompletedIfDone(next.moduleId, database)
    return next
  })
}

/**
 * Confirme le niveau d'une compétence. « Maîtrisé » n'est accepté qu'après évaluation : tous les critères de maîtrise
 * atteints, preuve à l'appui. Sinon l'erreur est levée avant toute écriture.
 */
export function confirmLevel(skillId: string, level: MasteryLevel, database: RoadmapDB = db): Promise<Skill> {
  return database.transaction('rw', database.skills, database.criteria, async () => {
    if (level === 'MAITRISE') {
      const mastery = alive(await database.criteria.where('skillId').equals(skillId).toArray()).filter(
        (c) => c.moduleId === null,
      )
      if (!canConfirmMastery(mastery)) {
        throw new Error("Aucune compétence n'est marquée maîtrisée sans évaluation.")
      }
    }
    return patch(database.skills, skillId, { level })
  })
}

/* ---------- CRUD ---------- */

async function create<T extends Base>(table: Table<T, string>, data: object, origin: Origin = 'utilisateur'): Promise<T> {
  return put(table, stamp(defined(data), origin) as T)
}

function update<T extends Base>(table: Table<T, string>, id: string, changes: Changes<T>): Promise<T> {
  return patch(table, id, defined(changes) as Partial<Omit<T, 'id' | 'createdAt'>>)
}

export function createSkill(
  input: Omit<Input<Skill, 'code' | 'title' | 'priority'>, 'level'>,
  database: RoadmapDB = db,
): Promise<Skill> {
  // `level` n'est écrit que par `confirmLevel` : toute valeur fournie ici est ignorée.
  const { origin, level: _ignored, ...rest } = input as typeof input & { level?: unknown }
  void _ignored
  return create(
    database.skills,
    {
      objective: '', targetLevel: 'MAITRISE', evaluationNote: '', resources: [], sortOrder: 999,
      ...defined(rest),
      level: 'A_EVALUER',
    },
    origin,
  )
}
export function updateSkill(id: string, changes: Omit<Changes<Skill>, 'level'>, database: RoadmapDB = db) {
  // `level` n'est écrit que par `confirmLevel`.
  const { level: _ignored, ...safe } = changes as typeof changes & { level?: unknown }
  void _ignored
  return update(database.skills, id, safe)
}
export const softDeleteSkill = (id: string, database: RoadmapDB = db) => softDelete(database.skills, id)

export function createModule(
  input: Input<LearningModule, 'skillId' | 'code' | 'title'>,
  database: RoadmapDB = db,
): Promise<LearningModule> {
  const { origin, ...rest } = input
  return create(
    database.modules,
    {
      phaseNumbers: [], objective: '', notions: [], estimatedMinutes: 0, miniProject: null, sortOrder: 999, completedAt: null,
      ...defined(rest),
    },
    origin,
  )
}
export const updateModule = (id: string, changes: Changes<LearningModule>, database: RoadmapDB = db) =>
  update(database.modules, id, changes)
export const softDeleteModule = (id: string, database: RoadmapDB = db) => softDelete(database.modules, id)

export function createLesson(input: Input<Lesson, 'moduleId' | 'title'>, database: RoadmapDB = db): Promise<Lesson> {
  const { origin, ...rest } = input
  return create(database.lessons, { content: '', seen: false, ...defined(rest) }, origin)
}
export const updateLesson = (id: string, changes: Changes<Lesson>, database: RoadmapDB = db) =>
  update(database.lessons, id, changes)
export const softDeleteLesson = (id: string, database: RoadmapDB = db) => softDelete(database.lessons, id)

/** Exécute `fn` puis recalcule l'achèvement du module concerné, dans la même transaction. */
function withCompletion<T>(
  database: RoadmapDB,
  fn: () => Promise<T>,
  moduleOf: (result: T) => string | null | Promise<string | null>,
): Promise<T> {
  return database.transaction('rw', database.exercises, database.criteria, database.modules, async () => {
    const result = await fn()
    const moduleId = await moduleOf(result)
    if (moduleId) await markModuleCompletedIfDone(moduleId, database)
    return result
  })
}

export function createExercise(
  input: Input<Exercise, 'moduleId' | 'statement'>,
  database: RoadmapDB = db,
): Promise<Exercise> {
  const { origin, ...rest } = input
  return withCompletion(
    database,
    () =>
      create(
        database.exercises,
        { difficulty: 1, codingStyle: false, proofUrl: null, state: 'A_FAIRE', validatedAt: null, ...defined(rest) },
        origin,
      ),
    (e) => e.moduleId,
  )
}
export const updateExercise = (id: string, changes: Changes<Exercise>, database: RoadmapDB = db) =>
  withCompletion(database, () => update(database.exercises, id, changes), (e) => e.moduleId)
export const softDeleteExercise = (id: string, database: RoadmapDB = db) =>
  withCompletion(
    database,
    async () => {
      const e = await database.exercises.get(id)
      await softDelete(database.exercises, id)
      return e
    },
    (e) => e?.moduleId ?? null,
  ).then(() => undefined)

export function createCriterion(
  input: Input<Criterion, 'label'>,
  database: RoadmapDB = db,
): Promise<Criterion> {
  const { origin, ...rest } = input
  if ((rest.moduleId ?? null) === null && (rest.skillId ?? null) === null) {
    return Promise.reject(new Error('Un critère doit être rattaché à un module ou à une compétence.'))
  }
  return withCompletion(
    database,
    () =>
      create(
        database.criteria,
        { moduleId: null, skillId: null, met: false, metAt: null, proof: null, ...defined(rest) },
        origin,
      ),
    (c) => c.moduleId,
  )
}
export const updateCriterion = (id: string, changes: Changes<Criterion>, database: RoadmapDB = db) =>
  withCompletion(database, () => update(database.criteria, id, changes), (c) => c.moduleId)
export const softDeleteCriterion = (id: string, database: RoadmapDB = db) =>
  withCompletion(
    database,
    async () => {
      const c = await database.criteria.get(id)
      await softDelete(database.criteria, id)
      return c
    },
    (c) => c?.moduleId ?? null,
  ).then(() => undefined)
