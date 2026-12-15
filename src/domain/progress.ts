import { daysBetween } from './dates'
import type { Criterion, Exercise, ItemState, MasteryLevel, Settings, SkillPriority } from './types'

const ratio = (n: number, total: number) => (total === 0 ? 0 : n / total)

/** Progression d'un module (0..1). Les leçons vues ne comptent jamais. */
export function moduleProgress(exercises: Exercise[], criteria: Criterion[]): number {
  const hasEx = exercises.length > 0
  const hasCr = criteria.length > 0
  const exRatio = ratio(exercises.filter((e) => e.state === 'VALIDE').length, exercises.length)
  const crRatio = ratio(criteria.filter((c) => c.met).length, criteria.length)
  if (hasEx && hasCr) return 0.5 * exRatio + 0.5 * crRatio
  if (hasEx) return exRatio
  if (hasCr) return crRatio
  return 0
}

/** Moyenne des modules pondérée par `estimatedMinutes`. */
export function skillProgress(modules: { estimatedMinutes: number; progress: number }[]): number {
  const total = modules.reduce((s, m) => s + m.estimatedMinutes, 0)
  if (total === 0) return 0
  return modules.reduce((s, m) => s + m.estimatedMinutes * m.progress, 0) / total
}

export function canConfirmMastery(masteryCriteria: Criterion[]): boolean {
  return (
    masteryCriteria.length > 0 &&
    masteryCriteria.every((c) => c.met && c.proof !== null && c.proof.trim() !== '')
  )
}

export function suggestLevel(input: {
  lessonsSeen: number
  exercisesStarted: number
  exercisesValidated: number
  moduleCriteriaMet: number
  moduleCriteriaTotal: number
  masteryCriteria: Criterion[]
}): MasteryLevel {
  if (canConfirmMastery(input.masteryCriteria)) return 'MAITRISE'
  if (input.moduleCriteriaTotal > 0 && input.moduleCriteriaMet / input.moduleCriteriaTotal >= 0.6) return 'A_CONSOLIDER'
  if (input.exercisesValidated >= 1) return 'EN_PRATIQUE'
  if (input.lessonsSeen >= 1 || input.exercisesStarted >= 1) return 'EN_APPRENTISSAGE'
  return 'NON_COMMENCE'
}

const average = (xs: number[]) => (xs.length === 0 ? 0 : xs.reduce((s, x) => s + x, 0) / xs.length)
const stepValue = (s: ItemState) => (s === 'VALIDE' ? 1 : s === 'EN_COURS' ? 0.5 : 0)

export function preparation(
  input: {
    skills: { priority: SkillPriority; progress: number }[]
    portfolioProjects: number[]
    internshipSteps: ItemState[]
  },
  weights: Settings['priorityWeights'],
  mix: Settings['prepMix'],
): number {
  const totalWeight = input.skills.reduce((s, k) => s + weights[k.priority], 0)
  const S =
    totalWeight === 0 ? 0 : input.skills.reduce((s, k) => s + weights[k.priority] * k.progress, 0) / totalWeight
  const P = average(input.portfolioProjects)
  const I = average(input.internshipSteps.map(stepValue))
  return mix.skills * S + mix.projects * P + mix.internship * I
}

/** Part des minutes prévues à `today` : phases terminées + prorata de la phase en cours. */
export function plannedPreparation(
  modules: { estimatedMinutes: number; phaseEnd: string; phaseStart: string }[],
  today: string,
): number {
  const total = modules.reduce((s, m) => s + m.estimatedMinutes, 0)
  if (total === 0) return 0
  let done = 0
  for (const m of modules) {
    if (m.phaseEnd < today) done += m.estimatedMinutes
    else if (m.phaseStart <= today) {
      const span = daysBetween(m.phaseStart, m.phaseEnd)
      const frac = span === 0 ? 1 : daysBetween(m.phaseStart, today) / span
      done += m.estimatedMinutes * frac
    }
  }
  return done / total
}
