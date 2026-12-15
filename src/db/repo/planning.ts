import { db, type RoadmapDB } from '@/db/db'
import { alive } from '@/db/repo/base'
import type { WeekPlan } from '@/domain/types'

export async function listWeekPlans(database: RoadmapDB = db): Promise<WeekPlan[]> {
  return alive(await database.weekPlans.toArray())
}
