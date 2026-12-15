import { db, type RoadmapDB } from '@/db/db'
import { alive } from '@/db/repo/base'
import type { Skill } from '@/domain/types'

export async function listSkills(database: RoadmapDB = db): Promise<Skill[]> {
  return alive(await database.skills.toArray()).sort((a, b) => a.sortOrder - b.sortOrder)
}
