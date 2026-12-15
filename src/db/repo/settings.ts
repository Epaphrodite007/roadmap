import { db, type RoadmapDB } from '@/db/db'
import { patch, put, stamp } from '@/db/repo/base'
import { DEFAULT_SETTINGS } from '@/domain/defaults'
import type { Settings } from '@/domain/types'

export async function getSettings(database: RoadmapDB = db): Promise<Settings> {
  const existing = await database.settings.get('settings')
  if (existing) return existing
  return stamp({ ...DEFAULT_SETTINGS, id: 'settings' as const }, 'fourni') as Settings
}

/** Écrit les paramètres (création au premier appel). */
export async function updateSettings(
  changes: Partial<Omit<Settings, 'id' | 'createdAt'>>,
  database: RoadmapDB = db,
): Promise<Settings> {
  if (await database.settings.get('settings')) return patch(database.settings, 'settings', changes)
  const base = await getSettings(database)
  return put(database.settings, { ...base, ...changes })
}
