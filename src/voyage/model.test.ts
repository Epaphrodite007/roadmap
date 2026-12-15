import { describe, expect, it } from 'vitest'
import { createDb } from '@/db/db'
import { alive } from '@/db/repo/base'
import { newId } from '@/domain/ids'
import { seedIfEmpty } from '@/seed/seed'
import { buildVoyage } from './model'

async function load(today: string, prepReal = 0.37) {
  const database = createDb('test-' + newId())
  await seedIfEmpty(database, new Date(2026, 11, 15))
  const [phases, goals, skills, modules, exercises, criteria] = await Promise.all([
    database.phases.toArray(), database.goals.toArray(), database.skills.toArray(),
    database.modules.toArray(), database.exercises.toArray(), database.criteria.toArray(),
  ])
  return buildVoyage({
    phases: alive(phases), goals: alive(goals), skills: alive(skills), modules: alive(modules),
    exercises: alive(exercises), criteria: alive(criteria), prepReal, targetDate: '2027-06-01', today,
  })
}

describe('buildVoyage', () => {
  it('fait une étape par phase, dans l’ordre, avec ses objectifs et ses compétences', async () => {
    const v = await load('2026-12-15')
    expect(v.stations.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6])
    expect(v.stations[0].objective).toBe('Consolider les fondamentaux')
    expect(v.stations[1].goals.map((g) => g.title)).toContain('Lancer les candidatures de stage')
    expect(v.stations[0].skills.length).toBeGreaterThan(0)
    expect(v.stations.every((s) => s.pct >= 0 && s.pct <= 100)).toBe(true)
  })

  it('situe la phase en cours et la préparation', async () => {
    expect((await load('2026-12-15')).current).toBe(0)
    expect((await load('2027-03-10')).current).toBe(2)
    expect((await load('2028-02-01')).current).toBe(5)
    const v = await load('2026-12-15', 0.374)
    expect(v.globalPct).toBe(37)
    expect(v.countdown).toBe('J-168 avant le stage')
  })
})
