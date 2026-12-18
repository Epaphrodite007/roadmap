/* Export, lecture et import des sauvegardes (format web et format Android). */
import type { RoadmapDB } from '@/db/db'
import { patch } from '@/db/repo/base'
import { updateSettings } from '@/db/repo/settings'
import { seedId } from '@/domain/ids'
import type { Settings } from '@/domain/types'
import { seedIfEmpty } from '@/seed/seed'
import { convertAndroidBackup, type AndroidReport, type AndroidSettingsPatch } from './android'
import { describeIssue, TABLE_NAMES, TABLE_SCHEMAS, V2_TABLES, type TableName } from './schemas'

export { TABLE_NAMES, type TableName }
export type { AndroidReport }

export const WEB_APP = 'Roadmap 2027 Web'
export const ANDROID_APP = 'Roadmap 2027'

export type BackupFile = {
  app: 'Roadmap 2027 Web'
  schemaVersion: 1
  exportedAt: string
  data: Record<TableName, unknown[]>
}

export type ParsedBackup =
  | { kind: 'web'; file: BackupFile }
  | { kind: 'android'; converted: BackupFile; report: AndroidReport }
  | { kind: 'error'; message: string }

export type ImportMode = 'remplacer' | 'ajouter'

/**
 * Exporte toutes les tables, enregistrements supprimés logiquement compris
 * (la synchronisation doit rester fidèle), et note `settings.lastExportAt`.
 */
export async function exportData(database: RoadmapDB, now: Date = new Date()): Promise<BackupFile> {
  const exportedAt = now.toISOString()
  return database.transaction('rw', database.tables, async () => {
    await updateSettings({ lastExportAt: exportedAt }, database)
    const data = {} as Record<TableName, unknown[]>
    for (const t of TABLE_NAMES) data[t] = await database.table(t).toArray()
    // Le jeton du correcteur est un secret local : il ne sort jamais dans une sauvegarde.
    data.settings = (data.settings as Settings[]).map((row) => ({ ...row, correcteurToken: null }))
    return { app: WEB_APP, schemaVersion: 1, exportedAt, data } as BackupFile
  })
}

/** Valide un fichier au format web ; en cas de problème, renvoie un message en français. */
function validateWeb(root: Record<string, unknown>): { file: BackupFile } | { error: string } {
  if (root.schemaVersion !== 1) {
    return { error: `Version de sauvegarde non prise en charge (${JSON.stringify(root.schemaVersion)}). Seule la version 1 est lue.` }
  }
  if (typeof root.exportedAt !== 'string') return { error: 'Sauvegarde refusée : date d\'export (« exportedAt ») manquante.' }
  const data = root.data
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { error: 'Sauvegarde refusée : le bloc « data » est manquant.' }
  }
  const tables = data as Record<string, unknown>
  const unknown = Object.keys(tables).filter((k) => !(TABLE_NAMES as readonly string[]).includes(k))
  if (unknown.length > 0) return { error: `Sauvegarde refusée : table inconnue « ${unknown[0]} ».` }

  const out = {} as Record<TableName, unknown[]>
  for (const t of TABLE_NAMES) {
    // Une sauvegarde antérieure à la version 2 n'a pas les tables d'évaluation : elles sont lues comme vides.
    const rows = tables[t] === undefined && V2_TABLES.includes(t) ? [] : tables[t]
    if (!Array.isArray(rows)) return { error: `Sauvegarde refusée : la table « ${t} » est absente ou n'est pas une liste.` }
    const parsed: unknown[] = []
    const ids = new Set<string>()
    for (let i = 0; i < rows.length; i++) {
      const r = TABLE_SCHEMAS[t].safeParse(rows[i], { reportInput: true })
      if (!r.success) {
        const rowId = (rows[i] as { id?: unknown } | null)?.id
        const where = typeof rowId === 'string' ? ` (id ${rowId})` : ''
        return { error: `Sauvegarde refusée : table « ${t} », enregistrement ${i + 1}${where} : ${describeIssue(r.error)}.` }
      }
      const id = (r.data as { id: string }).id
      if (ids.has(id)) return { error: `Sauvegarde refusée : table « ${t} », identifiant en double (${id}).` }
      ids.add(id)
      parsed.push(r.data)
    }
    out[t] = parsed
  }
  return { file: { app: WEB_APP, schemaVersion: 1, exportedAt: root.exportedAt, data: out } }
}

/** Lit un fichier de sauvegarde sans rien écrire. */
export function parseBackup(text: string): ParsedBackup {
  let root: unknown
  try {
    root = JSON.parse(text)
  } catch {
    return { kind: 'error', message: 'Ce fichier n\'est pas un JSON valide : il est peut-être corrompu ou incomplet.' }
  }
  if (typeof root !== 'object' || root === null || Array.isArray(root)) {
    return { kind: 'error', message: 'Ce fichier n\'est pas une sauvegarde Roadmap 2027.' }
  }
  const obj = root as Record<string, unknown>

  if (obj.app === ANDROID_APP && 'exportedAtMillis' in obj) {
    try {
      const { file, report } = convertAndroidBackup(obj)
      // Contrôle de cohérence : le résultat doit être un fichier web valide.
      const check = validateWeb(file as unknown as Record<string, unknown>)
      if ('error' in check) return { kind: 'error', message: `Conversion Android impossible. ${check.error}` }
      return { kind: 'android', converted: check.file, report }
    } catch (err) {
      return { kind: 'error', message: err instanceof Error ? err.message : 'Sauvegarde Android illisible.' }
    }
  }
  if (obj.app === WEB_APP) {
    const r = validateWeb(obj)
    return 'error' in r ? { kind: 'error', message: r.error } : { kind: 'web', file: r.file }
  }
  return { kind: 'error', message: 'Ce fichier n\'est pas une sauvegarde Roadmap 2027 (signature « app » absente ou inconnue).' }
}

async function applyAndroidSettings(database: RoadmapDB, p: AndroidSettingsPatch, now: string): Promise<void> {
  const settings: Partial<Settings> = {}
  if (p.theme) settings.theme = p.theme
  if (p.ollamaUrl) settings.ollamaUrl = p.ollamaUrl
  if (p.ollamaModel) settings.ollamaModel = p.ollamaModel
  if (Object.keys(settings).length > 0) await updateSettings(settings, database)

  if (p.firstName) {
    const profile = (await database.profiles.toArray()).find((r) => r.deletedAt === null)
    if (profile) await patch(database.profiles, profile.id, { firstName: p.firstName }, now)
  }
  const slots: [string, { start: string; end: string } | undefined][] = [
    [seedId('slot:matin'), p.morningSlot],
    [seedId('slot:soir'), p.eveningSlot],
  ]
  for (const [id, hours] of slots) {
    const slot = hours ? await database.slotTemplates.get(id) : undefined
    if (slot && hours && slot.deletedAt === null && (slot.start !== hours.start || slot.end !== hours.end)) {
      await patch(database.slotTemplates, id, hours, now)
    }
  }
  if (p.preferredMonths !== undefined) {
    const internship = await database.internships.get(seedId('internship'))
    if (internship && internship.deletedAt === null && internship.preferredMonths !== p.preferredMonths) {
      await patch(database.internships, internship.id, { preferredMonths: p.preferredMonths }, now)
    }
  }
}

/**
 * Écrit une sauvegarde déjà lue, dans une seule transaction.
 * « remplacer » vide toutes les tables avant d'écrire ; « ajouter » écrit par-dessus
 * (les identifiants Android étant déterministes, réimporter le même fichier ne crée pas de doublon).
 */
export async function importBackup(database: RoadmapDB, parsed: ParsedBackup, mode: ImportMode): Promise<void> {
  if (parsed.kind === 'error') throw new Error(parsed.message)
  const file = parsed.kind === 'web' ? parsed.file : parsed.converted
  const now = new Date().toISOString()
  await database.transaction('rw', database.tables, async () => {
    // Le jeton local survit à tout import : un fichier ne peut ni l'effacer ni le remplacer.
    const localToken = (await database.settings.get('settings'))?.correcteurToken ?? null
    if (mode === 'remplacer') for (const t of TABLE_NAMES) await database.table(t).clear()
    for (const t of TABLE_NAMES) {
      const rows = file.data[t]
      if (rows.length > 0) await database.table(t).bulkPut(rows)
    }
    const imported = await database.settings.get('settings')
    if (imported) await database.settings.put({ ...imported, correcteurToken: localToken })
    if (parsed.kind === 'android') await applyAndroidSettings(database, parsed.report.settingsPatch, now)
    // Sans `firstOpenAt`, le prochain démarrage relancerait le préchargement par-dessus les données importées.
    const settings = await database.settings.get('settings')
    if (!settings?.firstOpenAt) await updateSettings({ firstOpenAt: now }, database)
  })
}

/** Efface toutes les données locales puis recharge le parcours (action « Tout supprimer »). */
export async function resetAll(database: RoadmapDB, now: Date = new Date()): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const t of TABLE_NAMES) await database.table(t).clear()
    await seedIfEmpty(database, now)
  })
}
