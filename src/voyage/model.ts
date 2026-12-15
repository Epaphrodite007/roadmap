import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { daysBetween } from '@/domain/dates'
import { moduleProgress } from '@/domain/progress'
import type { Criterion, Exercise, Goal, ItemState, LearningModule, Phase, Skill, SkillPriority } from '@/domain/types'

/** Couleur d'une compétence selon sa priorité, dans la scène du voyage. */
export const PRIORITY_COLORS: Record<SkillPriority, string> = {
  ELEVEE: '#7AA7FF',
  INTERMEDIAIRE: '#3FBF8F',
  COMPLEMENTAIRE: '#C9A0F5',
}

export type VoyageGoal = { title: string; due: string; state: ItemState }
export type VoyageSkill = { title: string; color: string; modules: number; pct: number }

export type VoyageStation = {
  number: number
  objective: string
  dates: string
  /** Progression réelle des modules de la phase, 0..100. */
  pct: number
  goals: VoyageGoal[]
  skills: VoyageSkill[]
}

export type VoyageData = {
  stations: VoyageStation[]
  /** Index de la phase en cours (0 = phase 1). */
  current: number
  /** « Préparation 2027 », 0..100. */
  globalPct: number
  countdown: string
}

export type VoyageWeekItem = { id: string; label: string; done: boolean }

const day = (d: string) => format(parseISO(d), 'd MMM', { locale: fr })

export function buildVoyage(input: {
  phases: Phase[]
  goals: Goal[]
  skills: Skill[]
  modules: LearningModule[]
  exercises: Exercise[]
  criteria: Criterion[]
  prepReal: number
  targetDate: string
  today: string
}): VoyageData {
  const phases = [...input.phases].sort((a, b) => a.number - b.number)
  const progress = new Map(
    input.modules.map((m) => [
      m.id,
      moduleProgress(
        input.exercises.filter((e) => e.moduleId === m.id),
        input.criteria.filter((c) => c.moduleId === m.id),
      ),
    ]),
  )
  const weighted = (mods: LearningModule[]) => {
    const total = mods.reduce((s, m) => s + m.estimatedMinutes, 0)
    if (total === 0) return 0
    return (mods.reduce((s, m) => s + m.estimatedMinutes * (progress.get(m.id) ?? 0), 0) / total) * 100
  }

  const stations = phases.map((p): VoyageStation => {
    const mods = input.modules.filter((m) => m.phaseNumbers.includes(p.number))
    const skills = input.skills
      .map((s) => ({ s, mods: mods.filter((m) => m.skillId === s.id) }))
      .filter((x) => x.mods.length > 0)
      .sort((a, b) => a.s.sortOrder - b.s.sortOrder)
      .map(({ s, mods: ms }) => ({ title: s.title, color: PRIORITY_COLORS[s.priority], modules: ms.length, pct: Math.round(weighted(ms)) }))
    const goals = input.goals
      .filter((g) => g.phaseNumber === p.number)
      .map((g) => ({ title: g.title, due: g.dueDate ? day(g.dueDate) : '', state: g.status }))
    return { number: p.number, objective: p.objective, dates: `${day(p.start)} → ${day(p.end)}`, pct: Math.round(weighted(mods)), goals, skills }
  })

  let current = phases.findIndex((p) => p.start <= input.today && input.today <= p.end)
  if (current < 0) current = phases.length > 0 && input.today > phases[phases.length - 1].end ? phases.length - 1 : 0

  const left = daysBetween(input.today, input.targetDate)
  const countdown = left > 0 ? `J-${left} avant le stage` : left === 0 ? 'Le stage commence' : 'Stage en cours'

  return {
    stations,
    current,
    globalPct: Math.round(Math.min(1, Math.max(0, input.prepReal)) * 100),
    countdown,
  }
}
