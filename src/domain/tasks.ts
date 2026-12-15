import type { Task, TaskReschedule, Base } from './types'

/** Une tâche dont l'échéance est strictement avant aujourd'hui (jour local) et non terminée. */
export function isOverdue(task: Task, today: string): boolean {
  return task.dueDate !== null && task.dueDate < today && task.status !== 'TERMINEE'
}

export class FirmDeadlineError extends Error {
  constructor() {
    super("Cette tâche a une échéance ferme : le report doit être confirmé.")
    this.name = 'FirmDeadlineError'
  }
}

/**
 * Prépare un report : changements à appliquer à la tâche et ligne d'historique.
 * `now` est un horodatage ISO. Les horodatages/ids de l'historique sont posés par le dépôt.
 */
export function buildReschedule(
  task: Task,
  toDate: string,
  reason: string,
  now: string,
  options: { confirmFirm?: boolean } = {},
): { taskChanges: Partial<Task>; history: Omit<TaskReschedule, keyof Base> } {
  if (task.isFirmDeadline && options.confirmFirm !== true) throw new FirmDeadlineError()
  return {
    taskChanges: { dueDate: toDate },
    history: { taskId: task.id, fromDate: task.dueDate, toDate, reason, at: now },
  }
}
