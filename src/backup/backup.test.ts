import { describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { softDelete } from '@/db/repo/base'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import { exportData, importBackup, parseBackup, resetAll, TABLE_NAMES } from './backup'
import ANDROID from './fixtures/android-backup.json?raw'


async function setup(): Promise<RoadmapDB> {
  const database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  return database
}

async function counts(database: RoadmapDB): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const t of TABLE_NAMES) out[t] = await database.table(t).count()
  return out
}

async function snapshot(database: RoadmapDB): Promise<string> {
  const out: Record<string, unknown[]> = {}
  for (const t of TABLE_NAMES) out[t] = await database.table(t).toArray()
  return JSON.stringify(out)
}

describe('exportData', () => {
  it('TABLE_NAMES couvre exactement les tables de la base', () => {
    const database = createDb('test-' + newId())
    expect([...TABLE_NAMES].sort()).toEqual(database.tables.map((t) => t.name).sort())
  })

  it('exporte toutes les tables, y compris les enregistrements supprimés, et note lastExportAt', async () => {
    const database = await setup()
    const [task] = await database.tasks.toArray()
    await softDelete(database.tasks, task.id)
    const now = new Date(2026, 11, 20, 10)
    const file = await exportData(database, now)
    expect(file.app).toBe('Roadmap 2027 Web')
    expect(file.schemaVersion).toBe(1)
    expect(file.exportedAt).toBe(now.toISOString())
    expect(Object.keys(file.data).sort()).toEqual([...TABLE_NAMES].sort())
    expect(file.data.tasks).toHaveLength(await database.tasks.count())
    expect((file.data.tasks as { id: string; deletedAt: string | null }[]).find((t) => t.id === task.id)?.deletedAt).not.toBeNull()
    expect((await database.settings.get('settings'))?.lastExportAt).toBe(now.toISOString())
  })
})

describe('parseBackup — fichiers refusés (Review Focus 1)', () => {
  it('JSON invalide', async () => {
    const database = await setup()
    const before = await snapshot(database)
    const r = parseBackup('{oops')
    expect(r.kind).toBe('error')
    if (r.kind === 'error') expect(r.message).toMatch(/JSON/)
    expect(await snapshot(database)).toBe(before)
  })

  it('autre application', async () => {
    const database = await setup()
    const before = await snapshot(database)
    const r = parseBackup(JSON.stringify({ app: 'Autre' }))
    expect(r.kind).toBe('error')
    if (r.kind === 'error') expect(r.message).toMatch(/Roadmap 2027/)
    expect(await snapshot(database)).toBe(before)
  })

  it('tâche sans titre dans un fichier web : message nommant la table et le champ', async () => {
    const database = await setup()
    const file = await exportData(database, new Date(2026, 11, 20))
    const before = await snapshot(database)
    const beforeCounts = await counts(database)
    const tasks = file.data.tasks as Record<string, unknown>[]
    delete tasks[0].title
    const r = parseBackup(JSON.stringify(file))
    expect(r.kind).toBe('error')
    if (r.kind === 'error') {
      expect(r.message).toMatch(/tasks/)
      expect(r.message).toMatch(/title/)
    }
    expect(await counts(database)).toEqual(beforeCounts)
    expect(await snapshot(database)).toBe(before)
  })

  it('table manquante ou version inconnue', () => {
    const missing = { app: 'Roadmap 2027 Web', schemaVersion: 1, exportedAt: '2026-12-15T10:00:00.000Z', data: {} }
    const r1 = parseBackup(JSON.stringify(missing))
    expect(r1.kind).toBe('error')
    const r2 = parseBackup(JSON.stringify({ ...missing, schemaVersion: 2 }))
    expect(r2.kind).toBe('error')
    if (r2.kind === 'error') expect(r2.message).toMatch(/version/i)
  })

  it('importBackup refuse un résultat en erreur sans rien écrire', async () => {
    const database = await setup()
    const before = await snapshot(database)
    await expect(importBackup(database, parseBackup('{oops'), 'remplacer')).rejects.toThrow()
    expect(await snapshot(database)).toBe(before)
  })
})

describe('aller-retour export → import « remplacer »', () => {
  it('restitue les mêmes comptes et les mêmes identifiants', async () => {
    const source = await setup()
    const file = await exportData(source, new Date(2026, 11, 20))
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.kind).toBe('web')

    const target = createDb('test-' + newId())
    await target.tasks.put({ ...(file.data.tasks[0] as object), id: 'a-effacer', title: 'À effacer' } as never)
    await importBackup(target, parsed, 'remplacer')

    expect(await counts(target)).toEqual(await counts(source))
    for (const t of TABLE_NAMES) {
      const ids = (await target.table(t).toCollection().primaryKeys()).sort()
      const expected = (await source.table(t).toCollection().primaryKeys()).sort()
      expect(ids, t).toEqual(expected)
    }
    expect(await target.tasks.get('a-effacer')).toBeUndefined()
  })
})

describe('import Android', () => {
  it('parseBackup détecte le format Android et convertit', () => {
    const r = parseBackup(ANDROID)
    expect(r.kind).toBe('android')
    if (r.kind !== 'android') return
    expect(r.converted.app).toBe('Roadmap 2027 Web')
    expect(r.report.counts.tasks).toBe(2)
  })

  it('« ajouter » écrit les tâches sans toucher aux compétences et reste idempotent', async () => {
    const database = await setup()
    const skillsBefore = JSON.stringify(await database.skills.toArray())
    const modulesBefore = JSON.stringify(await database.modules.toArray())
    const exercisesBefore = JSON.stringify(await database.exercises.toArray())
    const criteriaBefore = JSON.stringify(await database.criteria.toArray())
    const tasksBefore = await database.tasks.count()

    const parsed = parseBackup(ANDROID)
    await importBackup(database, parsed, 'ajouter')
    expect(await database.tasks.count()).toBe(tasksBefore + 2)
    await importBackup(database, parseBackup(ANDROID), 'ajouter')
    expect(await database.tasks.count()).toBe(tasksBefore + 2)

    expect(JSON.stringify(await database.skills.toArray())).toBe(skillsBefore)
    expect(JSON.stringify(await database.modules.toArray())).toBe(modulesBefore)
    expect(JSON.stringify(await database.exercises.toArray())).toBe(exercisesBefore)
    expect(JSON.stringify(await database.criteria.toArray())).toBe(criteriaBefore)
    expect((await database.skills.toArray()).every((s) => s.level === 'A_EVALUER')).toBe(true)
  })

  it('applique les réglages repris (prénom, thème, modèle, créneau du soir, durée) mais pas l\'URL d\'émulateur', async () => {
    const database = await setup()
    const urlBefore = (await database.settings.get('settings'))?.ollamaUrl
    await importBackup(database, parseBackup(ANDROID), 'ajouter')
    const settings = await database.settings.get('settings')
    expect(settings?.theme).toBe('dark')
    expect(settings?.ollamaModel).toBe('modele-exemple')
    expect(settings?.ollamaUrl).toBe(urlBefore)
    expect((await database.profiles.toArray())[0].firstName).toBe('Candidat Test')
    const soir = (await database.slotTemplates.toArray()).find((s) => s.label === 'Soir perso')
    expect(soir?.start).toBe('19:00')
    expect(soir?.end).toBe('21:30')
    expect((await database.internships.toArray())[0].preferredMonths).toBe(6)
  })
})

describe('resetAll', () => {
  it('vide toutes les tables puis recharge le parcours', async () => {
    const database = await setup()
    await importBackup(database, parseBackup(ANDROID), 'ajouter')
    const seededTasks = (await database.tasks.toArray()).filter((t) => t.origin === 'propose').length
    await resetAll(database, new Date(2026, 11, 16))
    const tasks = await database.tasks.toArray()
    expect(tasks.some((t) => t.origin === 'utilisateur')).toBe(false)
    expect(tasks).toHaveLength(seededTasks)
    expect(await database.skills.count()).toBe(10)
    expect((await database.settings.get('settings'))?.firstOpenAt).not.toBeNull()
  })
})

describe('importBackup — garde du préchargement', () => {
  it('un fichier web sans paramètres ne relance pas le préchargement au démarrage suivant', async () => {
    const source = await setup()
    const file = await exportData(source, new Date(2026, 11, 20))
    file.data.settings = []
    const target = createDb('test-' + newId())
    await importBackup(target, parseBackup(JSON.stringify(file)), 'remplacer')
    expect((await target.settings.get('settings'))?.firstOpenAt).not.toBeNull()
    expect(await seedIfEmpty(target, new Date(2027, 1, 10))).toBe('skipped')
  })
})

describe('tables d\'évaluation (Dexie v2)', () => {
  it('une sauvegarde v1 sans les nouvelles tables reste valide (réglages et tâches par défaut)', async () => {
    const database = await setup()
    const file = await exportData(database, new Date(2026, 11, 20))
    const data = { ...file.data } as Record<string, unknown[]>
    for (const t of ['competencies', 'assessments', 'assessmentVersions', 'submissions', 'evaluationRuns',
      'competencyPolicies', 'competencyEvidence', 'competencyHistory']) delete data[t]
    data.settings = (data.settings as Record<string, unknown>[]).map(({ correcteurUrl: _u, ...rest }) => rest)
    data.tasks = (data.tasks as Record<string, unknown>[]).map(({ assessmentId: _a, ...rest }) => rest)
    const parsed = parseBackup(JSON.stringify({ ...file, data }))
    expect(parsed.kind).toBe('web')
    if (parsed.kind !== 'web') return
    expect((parsed.file.data.settings[0] as { correcteurUrl: string }).correcteurUrl).toBe('http://127.0.0.1:7357')
    expect((parsed.file.data.tasks[0] as { assessmentId: unknown }).assessmentId).toBeNull()
    const target = createDb('test-' + newId())
    await importBackup(target, parsed, 'remplacer')
    expect(await target.evaluationRuns.count()).toBe(0)
    expect(await target.tasks.count()).toBe(data.tasks.length)
  })

  it('le jeton du correcteur n\'apparaît nulle part dans l\'export', async () => {
    const database = await setup()
    await database.settings.update('settings', { correcteurToken: 'jeton-secret-123' })
    const file = await exportData(database, new Date(2026, 11, 20))
    expect(JSON.stringify(file)).not.toContain('jeton-secret-123')
    expect((file.data.settings[0] as { correcteurToken: unknown }).correcteurToken).toBeNull()
  })

  it.each(['remplacer', 'ajouter'] as const)('l\'import (%s) garde le jeton local, quel que soit le fichier', async (mode) => {
    const source = await setup()
    const file = await exportData(source, new Date(2026, 11, 20))
    ;(file.data.settings[0] as { correcteurToken: unknown }).correcteurToken = 'jeton-du-fichier'
    const target = await setup()
    await target.settings.update('settings', { correcteurToken: 'jeton-local' })
    await importBackup(target, parseBackup(JSON.stringify(file)), mode)
    expect((await target.settings.get('settings'))?.correcteurToken).toBe('jeton-local')
  })

  it('l\'import sans jeton local n\'en crée pas à partir du fichier', async () => {
    const source = await setup()
    const file = await exportData(source, new Date(2026, 11, 20))
    ;(file.data.settings[0] as { correcteurToken: unknown }).correcteurToken = 'jeton-du-fichier'
    const target = createDb('test-' + newId())
    await importBackup(target, parseBackup(JSON.stringify(file)), 'remplacer')
    expect((await target.settings.get('settings'))?.correcteurToken ?? null).toBeNull()
  })

  it('l\'export inclut evaluationRuns et l\'aller-retour les restitue', async () => {
    const database = await setup()
    const run = {
      id: 'run-1', createdAt: 'x', updatedAt: 'x', deletedAt: null, origin: 'utilisateur' as const,
      submissionId: 's', assessmentId: 'a', versionId: 'v', contentHash: 'h', status: 'ERREUR_MOTEUR' as const,
      results: [], score: null, problems: [], engineError: { code: 'interrompue' as const, message: 'interrompue' },
      tools: {}, startedAt: 'x', finishedAt: 'y',
    }
    await database.evaluationRuns.put(run)
    const file = await exportData(database, new Date(2026, 11, 20))
    expect(file.data.evaluationRuns).toEqual([run])
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.kind).toBe('web')
    const target = createDb('test-' + newId())
    await importBackup(target, parsed, 'remplacer')
    expect(await target.evaluationRuns.toArray()).toEqual([run])
  })
})
