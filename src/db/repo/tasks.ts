import { db, type RoadmapDB } from '@/db/db'
import { alive, patch, put, softDelete, stamp } from '@/db/repo/base'
import type { Origin, Task, TaskStatus } from '@/domain/types'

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
      ...rest,
    },
    origin,
  )
  return put(database.tasks, task)
}

export function updateTask(
  id: string,
  changes: Partial<Omit<Task, 'id' | 'createdAt'>>,
  database: RoadmapDB = db,
): Promise<Task> {
  return patch(database.tasks, id, changes)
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
