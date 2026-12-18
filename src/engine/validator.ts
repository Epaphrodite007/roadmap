// Validateur de compétences : pur (ni Dexie ni React). Seul point de validation d'une compétence.
import type { CompetencyStatus } from './types'

export interface PolicyRules {
  requiredAssessmentIds: string[]
  minScorePerAssessment: number
  minPassedCount: number
  minAverage: number | null
  requireTransfer: boolean
  validityDays: number | null
}

export interface RunFact {
  assessmentId: string
  status: 'REUSSIE' | 'ECHOUEE'
  final: number
  finishedAt: string
  transfer: boolean
}

export interface StatusInput {
  rules: PolicyRules
  runs: RunFact[]
  moduleStarted: boolean
  everMastered: boolean
  now: string
  /** Titres des épreuves par identifiant, pour des motifs lisibles (repli : l'identifiant). */
  assessmentTitles?: Record<string, string>
}

export interface StatusOutcome {
  status: CompetencyStatus
  unmet: string[]
  reason: string
}

const DAY_MS = 86_400_000

export function computeCompetencyStatus(input: StatusInput): StatusOutcome {
  const { rules, runs, moduleStarted, everMastered } = input
  const nowMs = Date.parse(input.now)

  // Réussite valide : REUSSIE, note ≥ seuil, dans la durée de validité.
  const isValidSuccess = (r: RunFact): boolean => {
    if (r.status !== 'REUSSIE' || r.final < rules.minScorePerAssessment) return false
    if (rules.validityDays === null) return true
    return Date.parse(r.finishedAt) >= nowMs - rules.validityDays * DAY_MS
  }

  const validSuccesses = runs.filter(isValidSuccess)
  const bestByAssessment = new Map<string, number>()
  for (const r of validSuccesses) {
    const best = bestByAssessment.get(r.assessmentId)
    if (best === undefined || r.final > best) bestByAssessment.set(r.assessmentId, r.final)
  }

  const unmet: string[] = []

  const noPolicy = rules.requiredAssessmentIds.length === 0 && rules.minPassedCount === 0
  if (noPolicy) unmet.push('Politique sans épreuve requise : validation impossible')

  let missingRequired = 0
  for (const id of rules.requiredAssessmentIds) {
    if (!bestByAssessment.has(id)) {
      missingRequired++
      const title = input.assessmentTitles?.[id]
      unmet.push(`Épreuve ${title !== undefined ? `« ${title} »` : id} : aucune réussite ≥ ${rules.minScorePerAssessment}`)
    }
  }

  // Le décompte n'est signalé que s'il n'est pas déjà expliqué par une épreuve requise manquante.
  const passedCount = bestByAssessment.size
  if (missingRequired === 0 && passedCount < rules.minPassedCount) {
    unmet.push(`${passedCount} épreuve(s) réussie(s) sur ${rules.minPassedCount} requise(s)`)
  }

  if (rules.minAverage !== null && rules.requiredAssessmentIds.length > 0) {
    const bests = rules.requiredAssessmentIds
      .map((id) => bestByAssessment.get(id))
      .filter((n): n is number => n !== undefined)
    // Sans réussite sur une épreuve requise, le manque est déjà signalé ci-dessus.
    if (bests.length === rules.requiredAssessmentIds.length) {
      const average = bests.reduce((a, b) => a + b, 0) / bests.length
      if (average < rules.minAverage) {
        unmet.push(`Moyenne des meilleures notes ${Math.round(average * 100) / 100} < ${rules.minAverage}`)
      }
    }
  }

  if (rules.requireTransfer && !validSuccesses.some((r) => r.transfer)) {
    unmet.push('Aucune réussite avec exercice de transfert')
  }

  if (unmet.length === 0) {
    return { status: 'MAITRISEE', unmet, reason: 'Toutes les conditions de la politique sont remplies.' }
  }

  // Deux derniers runs (par finishedAt) en échec sur une épreuve requise.
  const twoLastFailed = rules.requiredAssessmentIds.some((id) => {
    const last = runs
      .filter((r) => r.assessmentId === id)
      .sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt))
      .slice(-2)
    return last.length === 2 && last.every((r) => r.status === 'ECHOUEE')
  })

  if (everMastered) {
    return { status: 'A_CONSOLIDER', unmet, reason: 'Compétence déjà maîtrisée, dont les conditions ne sont plus toutes remplies.' }
  }
  if (twoLastFailed) {
    return { status: 'A_CONSOLIDER', unmet, reason: 'Les deux derniers essais d’une épreuve requise ont échoué.' }
  }
  if (rules.requiredAssessmentIds.some((id) => bestByAssessment.has(id))) {
    return { status: 'EN_PRATIQUE', unmet, reason: 'Au moins une épreuve requise est réussie.' }
  }
  if (runs.length > 0 || moduleStarted) {
    return { status: 'EN_APPRENTISSAGE', unmet, reason: 'Apprentissage commencé, aucune épreuve requise réussie.' }
  }
  return { status: 'NON_EVALUEE', unmet, reason: 'Aucun essai ni module commencé.' }
}
