import { describe, expect, it } from 'vitest'
import { buildReschedule, FirmDeadlineError, isOverdue } from './tasks'
import type { Task } from './types'

const task = (p: Partial<Task>) =>
  ({ id: 't1', dueDate: '2026-12-15', status: 'A_FAIRE', isFirmDeadline: false, ...p }) as Task

describe('isOverdue', () => {
  it("n'est pas en retard le jour de l'échéance", () => {
    expect(isOverdue(task({}), '2026-12-15')).toBe(false)
  })
  it('est en retard le lendemain', () => {
    expect(isOverdue(task({}), '2026-12-16')).toBe(true)
  })
  it('ignore les tâches terminées et sans échéance', () => {
    expect(isOverdue(task({ status: 'TERMINEE' }), '2026-12-20')).toBe(false)
    expect(isOverdue(task({ dueDate: null }), '2026-12-20')).toBe(false)
  })
})

describe('buildReschedule', () => {
  const now = '2026-12-15T10:00:00.000Z'
  it('reporte une tâche ordinaire', () => {
    const r = buildReschedule(task({}), '2026-12-18', 'Trop chargé', now)
    expect(r.taskChanges).toEqual({ dueDate: '2026-12-18' })
    expect(r.history).toEqual({ taskId: 't1', fromDate: '2026-12-15', toDate: '2026-12-18', reason: 'Trop chargé', at: now })
  })
  it('exige une confirmation pour une échéance ferme', () => {
    const t = task({ isFirmDeadline: true })
    expect(() => buildReschedule(t, '2026-12-18', 'x', now)).toThrow(FirmDeadlineError)
    const r = buildReschedule(t, '2026-12-18', 'x', now, { confirmFirm: true })
    expect(r.history.fromDate).toBe('2026-12-15')
  })
})
