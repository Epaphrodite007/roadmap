import { describe, expect, it } from 'vitest'
import { createDb } from '@/db/db'
import { createTask, deleteTask, listTasks, setTaskStatus, updateTask } from '@/db/repo/tasks'
import { newId } from '@/domain/ids'

const fresh = () => createDb('test-' + newId())

describe('tasks repo', () => {
  it('createTask applique les valeurs par défaut', async () => {
    const db = fresh()
    const t = await createTask({ title: 'x' }, db)
    expect(t.status).toBe('A_FAIRE')
    expect(t.origin).toBe('utilisateur')
    expect(t.createdAt).toBe(t.updatedAt)
    expect(t.estimatedMinutes).toBe(45)
    expect(t.kind).toBe('libre')
    expect(await db.tasks.get(t.id)).toBeDefined()
  })

  it('updateTask change updatedAt seulement', async () => {
    const db = fresh()
    const t = await createTask({ title: 'x' }, db)
    const u = await updateTask(t.id, { title: 'y' }, {}, db)
    expect(u.title).toBe('y')
    expect(u.createdAt).toBe(t.createdAt)
    expect(u.updatedAt >= t.updatedAt).toBe(true)
  })

  it('deleteTask est logique et listTasks l’exclut', async () => {
    const db = fresh()
    const t = await createTask({ title: 'x' }, db)
    await deleteTask(t.id, db)
    expect(await listTasks(db)).toHaveLength(0)
    expect((await db.tasks.get(t.id))?.deletedAt).not.toBeNull()
  })

  it('setTaskStatus gère completedAt', async () => {
    const db = fresh()
    const t = await createTask({ title: 'x' }, db)
    const done = await setTaskStatus(t.id, 'TERMINEE', '2026-12-15T10:00:00.000Z', db)
    expect(done.completedAt).toBe('2026-12-15T10:00:00.000Z')
    const back = await setTaskStatus(t.id, 'EN_COURS', undefined, db)
    expect(back.completedAt).toBeNull()
    expect(back.status).toBe('EN_COURS')
  })
})
