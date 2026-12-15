import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import {
  acceptProposals, createTask, deleteTask, listSubTasks, loadWeekProposals, saveSubTasks, setWeekLoad, updateTask,
} from '@/db/repo/tasks'
import { addDays } from '@/domain/dates'
import { newId, seedId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'

const WEEK = '2026-12-14'
const TODAY = '2026-12-15'

async function seeded(): Promise<RoadmapDB> {
  const database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  return database
}

async function weekMinutes(database: RoadmapDB, weekStart: string): Promise<number> {
  const end = addDays(weekStart, 6)
  const tasks = (await database.tasks.toArray()).filter(
    (t) =>
      t.deletedAt === null &&
      t.status !== 'TERMINEE' &&
      (t.weekStart === weekStart || (t.dueDate !== null && t.dueDate >= weekStart && t.dueDate <= end)),
  )
  return tasks.reduce((n, t) => n + (t.estimatedMinutes ?? 0), 0)
}

describe('proposition de la semaine sur le préchargement réel', () => {
  it('« Proposer ma semaine » répété ne dépasse jamais la charge déclarée', async () => {
    const database = await seeded()
    for (const [weekStart, load, cap] of [[WEEK, 'FAIBLE', 720], [WEEK, 'NORMALE', 480], [addDays(WEEK, 14), 'NORMALE', 480]] as const) {
      await setWeekLoad(weekStart, load, database)
      const initial = await weekMinutes(database, weekStart)
      for (let round = 0; round < 4; round++) {
        const proposals = await loadWeekProposals(weekStart, TODAY, database)
        await acceptProposals(proposals, weekStart, database)
        const total = await weekMinutes(database, weekStart)
        // Le préchargement seul peut déjà atteindre la charge : on n'ajoute alors plus rien.
        expect(total).toBeLessThanOrEqual(Math.max(cap, initial))
        if (initial >= cap) expect(total).toBe(initial)
      }
    }
  })

  it('la semaine 1 préchargée (530 min) dépasse déjà NORMALE : aucune proposition', async () => {
    const database = await seeded()
    const week1 = addDays(WEEK, 7)
    expect(await weekMinutes(database, week1)).toBeGreaterThan(480)
    expect(await loadWeekProposals(week1, TODAY, database)).toEqual([])
  })

  it('une semaine déjà pleine (semaine 0, NORMALE) ne reçoit aucune proposition', async () => {
    const database = await seeded()
    expect(await weekMinutes(database, WEEK)).toBe(480)
    expect(await loadWeekProposals(WEEK, TODAY, database)).toEqual([])
  })

  it('ne repropose pas les exercices A1 tant que la tâche task:w0:2 est vivante', async () => {
    const database = await seeded()
    await setWeekLoad(WEEK, 'FAIBLE', database)
    const a1 = seedId('module:A1')
    const before = await loadWeekProposals(WEEK, TODAY, database)
    expect(before.length).toBeGreaterThan(0)
    expect(before.some((p) => p.moduleId === a1)).toBe(false)
    await deleteTask(seedId('task:w0:2'), database)
    const after = await loadWeekProposals(WEEK, TODAY, database)
    expect(after.some((p) => p.moduleId === a1)).toBe(true)
  })
})

describe('createTask', () => {
  it('une clé explicitement undefined ne remplace pas la valeur par défaut', async () => {
    const database = createDb('test-' + newId())
    const t = await createTask({ title: 'x', estimatedMinutes: undefined, kind: undefined, status: undefined }, database)
    expect(t.estimatedMinutes).toBe(45)
    expect(t.kind).toBe('libre')
    expect(t.status).toBe('A_FAIRE')
    expect(Object.values(t).includes(undefined)).toBe(false)
  })
})

describe('updateTask', () => {
  it('refuse une tâche supprimée', async () => {
    const database = createDb('test-' + newId())
    const t = await createTask({ title: 'x' }, database)
    await deleteTask(t.id, database)
    await expect(updateTask(t.id, { title: 'y' }, {}, database)).rejects.toThrow('introuvable')
    expect((await database.tasks.get(t.id))!.title).toBe('x')
  })
})

describe('saveSubTasks', () => {
  it("ne réécrit que les sous-tâches modifiées, ajoutées ou retirées", async () => {
    const database = createDb('test-' + newId())
    const t = await createTask({ title: 'x' }, database)
    await saveSubTasks(t.id, [{ title: 'a', done: false }, { title: 'b', done: false }, { title: 'c', done: false }], database)
    const [a, b, c] = await listSubTasks(t.id, database)
    // Horodatage ancien connu, pour détecter toute réécriture.
    const OLD = '2000-01-01T00:00:00.000Z'
    for (const s of [a, b, c]) await database.subTasks.put({ ...s, updatedAt: OLD })

    await saveSubTasks(
      t.id,
      [{ id: a.id, title: 'a', done: false }, { id: b.id, title: 'b', done: true }, { title: 'd', done: false }],
      database,
    )
    const rows = await database.subTasks.toArray()
    const byId = (id: string) => rows.find((r) => r.id === id)!
    expect(byId(a.id).updatedAt).toBe(OLD)
    expect(byId(b.id).updatedAt > OLD).toBe(true)
    expect(byId(b.id).done).toBe(true)
    expect(byId(c.id).deletedAt).not.toBeNull()
    expect(byId(c.id).updatedAt > OLD).toBe(true)
    expect((await listSubTasks(t.id, database)).map((s) => s.title)).toEqual(['a', 'b', 'd'])
  })
})
