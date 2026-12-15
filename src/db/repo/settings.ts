import { db, type RoadmapDB } from '@/db/db'
import { alive, patch, put, stamp } from '@/db/repo/base'
import { DEFAULT_SETTINGS } from '@/domain/defaults'
import type { Profile, Settings, SlotTemplate } from '@/domain/types'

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

export async function getProfile(database: RoadmapDB = db): Promise<Profile | null> {
  return alive(await database.profiles.toArray())[0] ?? null
}

export async function updateProfile(
  id: string,
  changes: Partial<Pick<Profile, 'firstName' | 'situation' | 'professionalGoal'>>,
  database: RoadmapDB = db,
): Promise<Profile> {
  return patch(database.profiles, id, changes)
}

export async function listSlotTemplates(database: RoadmapDB = db): Promise<SlotTemplate[]> {
  return alive(await database.slotTemplates.toArray()).sort((a, b) => a.start.localeCompare(b.start))
}

export async function updateSlotTemplate(
  id: string,
  changes: Partial<Pick<SlotTemplate, 'weekdays' | 'start' | 'end' | 'label'>>,
  database: RoadmapDB = db,
): Promise<SlotTemplate> {
  return patch(database.slotTemplates, id, changes)
}
