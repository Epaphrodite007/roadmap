import { db, type RoadmapDB } from '@/db/db'
import { alive } from '@/db/repo/base'
import type { Project } from '@/domain/types'

export async function listProjects(database: RoadmapDB = db): Promise<Project[]> {
  return alive(await database.projects.toArray())
}
