import { describe, expect, it } from 'vitest'
import { createDb } from '@/db/db'
import {
  acceptProposals, createTask, getWeekPlan, listReschedules, listTasks, rescheduleTask, setWeekLoad,  updateTask,
} from '@/db/repo/tasks'
import { FirmDeadlineError } from '@/domain/tasks'
import { newId } from '@/domain/ids'
import type { Proposal } from '@/domain/weekGenerator'

const fresh = () => createDb('test-' + newId())

describe('rescheduleTask', () => {
  it('écrit la nouvelle date et ajoute une ligne d’historique', async () => {
    const database = fresh()
    const t = await createTask({ title: 'A', dueDate: '2026-12-16' }, database)
    const next = await rescheduleTask(t.id, '2026-12-18', 'Trop chargé', false, undefined, database)
    expect(next.dueDate).toBe('2026-12-18')
    const hist = await listReschedules(t.id, database)
    expect(hist).toHaveLength(1)
    expect(hist[0]).toMatchObject({ fromDate: '2026-12-16', toDate: '2026-12-18', reason: 'Trop chargé' })
  })

  it('rejette une échéance ferme non confirmée, sans aucune écriture', async () => {
    const database = fresh()
    const t = await createTask({ title: 'Ferme', dueDate: '2026-12-16', isFirmDeadline: true }, database)
    await expect(rescheduleTask(t.id, '2026-12-20', '', false, undefined, database)).rejects.toBeInstanceOf(FirmDeadlineError)
    expect((await database.tasks.get(t.id))!.dueDate).toBe('2026-12-16')
    expect(await database.taskReschedules.count()).toBe(0)
    await rescheduleTask(t.id, '2026-12-20', '', true, undefined, database)
    expect(await database.taskReschedules.count()).toBe(1)
  })
})

describe('acceptProposals', () => {
  const proposals: Proposal[] = [
    { key: 'exercise:e1', title: 'Ex 1', kind: 'exercice', minutes: 45, dueDate: '2026-12-16', skillId: 's1', moduleId: 'm1', exerciseId: 'e1', reason: '' },
    { key: 'revision:m1:J3', title: 'Révision : M1', kind: 'revision', minutes: 30, dueDate: '2026-12-17', skillId: 's1', moduleId: 'm1', reason: '' },
  ]

  it('crée les tâches liées avec origin propose, sans doublon au second appel', async () => {
    const database = fresh()
    const created = await acceptProposals(proposals, '2026-12-14', database)
    expect(created).toHaveLength(2)
    const tasks = await listTasks(database)
    expect(tasks).toHaveLength(2)
    const ex = tasks.find((t) => t.exerciseId === 'e1')!
    expect(ex).toMatchObject({ origin: 'propose', moduleId: 'm1', weekStart: '2026-12-14', estimatedMinutes: 45, dueDate: '2026-12-16', category: 'APPRENTISSAGE' })
    await acceptProposals(proposals, '2026-12-14', database)
    expect(await listTasks(database)).toHaveLength(2)
  })

  it('classe les étapes de stage en CANDIDATURES', async () => {
    const database = fresh()
    await acceptProposals(
      [{ key: 'stage:x', title: 'Rédiger le CV', kind: 'stage', minutes: 60, dueDate: '2026-12-18', reason: '' }],
      '2026-12-14',
      database,
    )
    expect((await listTasks(database))[0].category).toBe('CANDIDATURES')
  })
})

describe('plan de semaine', () => {
  it('NORMALE par défaut, puis la charge choisie', async () => {
    const database = fresh()
    expect((await getWeekPlan('2026-12-14', database)).load).toBe('NORMALE')
    await setWeekLoad('2026-12-14', 'FORTE', database)
    expect((await getWeekPlan('2026-12-14', database)).load).toBe('FORTE')
    expect(await database.weekPlans.count()).toBe(1)
  })
})

describe('updateTask et échéance ferme', () => {
  it('rejette un changement de date non confirmé, sans écriture', async () => {
    const database = fresh()
    const t = await createTask({ title: 'F', dueDate: '2026-12-16', isFirmDeadline: true }, database)
    await expect(updateTask(t.id, { dueDate: '2026-12-20' }, {}, database)).rejects.toBeInstanceOf(FirmDeadlineError)
    expect((await database.tasks.get(t.id))!.dueDate).toBe('2026-12-16')
    expect(await database.taskReschedules.count()).toBe(0)
  })

  it('rejette le retrait du drapeau ferme non confirmé', async () => {
    const database = fresh()
    const t = await createTask({ title: 'F', dueDate: '2026-12-16', isFirmDeadline: true }, database)
    await expect(updateTask(t.id, { isFirmDeadline: false, dueDate: '2026-12-20' }, {}, database)).rejects.toBeInstanceOf(FirmDeadlineError)
    await expect(updateTask(t.id, { isFirmDeadline: false }, {}, database)).rejects.toBeInstanceOf(FirmDeadlineError)
    expect((await database.tasks.get(t.id))!.isFirmDeadline).toBe(true)
    expect(await database.taskReschedules.count()).toBe(0)
  })

  it('avec confirmation : écrit et ajoute une ligne d’historique', async () => {
    const database = fresh()
    const t = await createTask({ title: 'F', dueDate: '2026-12-16', isFirmDeadline: true }, database)
    await updateTask(t.id, { dueDate: '2026-12-20' }, { confirmFirm: true }, database)
    expect((await database.tasks.get(t.id))!.dueDate).toBe('2026-12-20')
    expect(await listReschedules(t.id, database)).toHaveLength(1)
  })

  it('tâche non ferme : changement de date libre mais historisé', async () => {
    const database = fresh()
    const t = await createTask({ title: 'N', dueDate: '2026-12-16' }, database)
    await updateTask(t.id, { dueDate: '2026-12-17' }, {}, database)
    expect(await listReschedules(t.id, database)).toHaveLength(1)
    await updateTask(t.id, { title: 'M' }, {}, database)
    expect(await listReschedules(t.id, database)).toHaveLength(1)
  })
})
