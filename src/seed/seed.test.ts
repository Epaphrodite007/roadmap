import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { newId, seedId } from '@/domain/ids'
import { createTask, updateTask } from '@/db/repo/tasks'
import { updateSettings } from '@/db/repo/settings'
import { buildSeed, SEED_EPOCH, seedIfEmpty } from '@/seed/seed'

const fresh = () => createDb('test-' + newId())

async function counts(db: RoadmapDB): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const t of db.tables) out[t.name] = await t.count()
  return out
}

describe('seedIfEmpty', () => {
  it('précharge puis ignore un second appel, sans doublon', async () => {
    const db = fresh()
    const now = new Date(2026, 11, 15, 9, 30)
    expect(await seedIfEmpty(db, now)).toBe('seeded')
    const first = await counts(db)
    expect(first.skills).toBe(10)
    expect(first.modules).toBe(47)
    expect(first.tasks).toBe(17)
    expect(first.weeklyObjectives).toBe(6)
    expect(first.applications).toBe(0)
    expect(first.interviews).toBe(0)
    const settings = await db.settings.get('settings')
    expect(settings?.firstOpenAt).toBe(now.toISOString())
    expect(settings?.loadCaps).toEqual({ FAIBLE: 720, NORMALE: 480, FORTE: 240 })

    expect(await seedIfEmpty(db, new Date(2026, 11, 16))).toBe('skipped')
    expect(await counts(db)).toEqual(first)
    expect((await db.settings.get('settings'))?.firstOpenAt).toBe(now.toISOString())
  })

  it('à l’ouverture du 15/12/2026, les échéances sont celles du contenu', async () => {
    const db = fresh()
    await seedIfEmpty(db, new Date(2026, 11, 15, 9, 30))
    const t = await db.tasks.get(seedId('task:w0:1'))
    expect(t?.dueDate).toBe('2026-12-16')
    expect(t?.weekStart).toBe('2026-12-14')
    expect((await db.tasks.get(seedId('task:w1:9')))?.dueDate).toBe('2026-12-27')
    const objectives = await db.weeklyObjectives.toArray()
    expect(objectives.filter((o) => o.weekStart === '2026-12-14')).toHaveLength(3)
    expect(objectives.filter((o) => o.weekStart === '2026-12-21')).toHaveLength(3)
    // Dates fixes
    expect((await db.phases.get(seedId('phase:1')))?.start).toBe('2026-12-15')
  })

  it('Review Focus 3 : première ouverture le mercredi 10/02/2027, aucune tâche en retard', async () => {
    const db = fresh()
    await seedIfEmpty(db, new Date(2027, 1, 10, 23, 59))
    const tasks = await db.tasks.toArray()
    expect(tasks).toHaveLength(17)
    for (const t of tasks) expect(t.dueDate! >= '2027-02-10', `${t.title} ${t.dueDate}`).toBe(true)
    const w0 = tasks.filter((t) => t.weekStart === '2027-02-08')
    expect(w0).toHaveLength(7)
    for (const t of w0) expect(t.dueDate! >= '2027-02-08' && t.dueDate! <= '2027-02-14').toBe(true)
    const w1 = tasks.filter((t) => t.weekStart === '2027-02-15')
    expect(w1).toHaveLength(10)
    for (const t of w1) expect(t.dueDate! >= '2027-02-15' && t.dueDate! <= '2027-02-21').toBe(true)
    const objectives = await db.weeklyObjectives.toArray()
    expect(objectives.filter((o) => o.weekStart === '2027-02-08')).toHaveLength(3)
    // Les phases, jalons et étapes de stage restent fixes
    expect((await db.phases.get(seedId('phase:2')))?.start).toBe('2027-02-01')
    expect((await db.internshipSteps.get(seedId('internshipStep:1')))?.dueDate).toBe('2027-01-15')
  })

  it('Review Focus 4 : deux appels en parallèle donnent les mêmes comptes qu’un seul', async () => {
    const single = fresh()
    await seedIfEmpty(single, new Date(2026, 11, 15))
    const expected = await counts(single)

    const db = fresh()
    const results = await Promise.all([
      seedIfEmpty(db, new Date(2026, 11, 15)),
      seedIfEmpty(db, new Date(2026, 11, 15)),
    ])
    expect(results.sort()).toEqual(['seeded', 'skipped'])
    expect(await counts(db)).toEqual(expected)
    expect(await db.tasks.count()).toBe(17)
  })

  it('deux bases indépendantes produisent les mêmes identifiants', async () => {
    const a = fresh()
    const b = fresh()
    await seedIfEmpty(a, new Date(2026, 11, 15))
    await seedIfEmpty(b, new Date(2026, 11, 20))
    const ids = async (db: RoadmapDB) => (await db.modules.toCollection().primaryKeys()).sort()
    expect(await ids(a)).toEqual(await ids(b))
  })

  it('tous les enregistrements préchargés sont horodatés SEED_EPOCH, réglages et profil compris', async () => {
    const db = fresh()
    const now = new Date(2026, 11, 15, 9, 30)
    await seedIfEmpty(db, now)
    let rows = 0
    for (const table of db.tables) {
      for (const r of (await table.toArray()) as { createdAt: string; updatedAt: string }[]) {
        expect(r.createdAt).toBe(SEED_EPOCH)
        expect(r.updatedAt).toBe(SEED_EPOCH)
        rows++
      }
    }
    expect(rows).toBeGreaterThan(100)
    const settings = await db.settings.get('settings')
    expect(settings?.firstOpenAt).toBe(now.toISOString())
    expect(settings?.updatedAt).toBe(SEED_EPOCH)
    expect((await db.profiles.toArray())[0].updatedAt).toBe(SEED_EPOCH)
    // buildSeed ne dépend pas de l'heure pour l'horodatage.
    expect(buildSeed(new Date(2027, 0, 3)).skills[0].updatedAt).toBe(SEED_EPOCH)
  })

  it('des réglages existants sans firstOpenAt gardent leur updatedAt au préchargement', async () => {
    const db = fresh()
    const edited = await updateSettings({ ollamaUrl: 'http://localhost:11434' }, db)
    await seedIfEmpty(db, new Date(2026, 11, 15))
    const settings = await db.settings.get('settings')
    expect(settings?.firstOpenAt).not.toBeNull()
    expect(settings?.updatedAt).toBe(edited.updatedAt)
  })

  it('une modification ultérieure a un updatedAt postérieur à SEED_EPOCH', async () => {
    const db = fresh()
    await seedIfEmpty(db, new Date(2026, 11, 15))
    const t = await updateTask(seedId('task:w0:1'), { title: 'Modifiée' }, {}, db)
    expect(t.createdAt).toBe(SEED_EPOCH)
    expect(t.updatedAt > SEED_EPOCH).toBe(true)
    const s = await updateSettings({ theme: 'current' }, db)
    expect(s.updatedAt > SEED_EPOCH).toBe(true)
    expect((await createTask({ title: 'Nouvelle' }, db)).updatedAt > SEED_EPOCH).toBe(true)
  })
})
