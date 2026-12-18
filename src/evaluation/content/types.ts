// Forme du contenu fourni, avant son écriture en base (références par slug).
import type { AssessmentKind, VersionContent } from '@/engine/types'

export interface CompetencyContent {
  slug: string
  /** Code du domaine A–J auquel la compétence se rattache. */
  skillCode: string
  title: string
  description: string
  objectives: string[]
  subCompetencies: { code: string; label: string }[]
  level: 1 | 2 | 3 | 4 | 5
  sortOrder: number
}

export interface PolicyContent {
  /** Slug de la compétence : une seule politique par compétence et par version. */
  competencySlug: string
  version: number
  requiredAssessmentSlugs: string[]
  minScorePerAssessment: number
  minPassedCount: number
  minAverage: number | null
  requireTransfer: boolean
  validityDays: number | null
}

export interface AssessmentContent {
  slug: string
  competencySlug: string
  kind: AssessmentKind
  title: string
  maxAttempts: number | null
  prerequisiteSlugs: string[]
  transfer: boolean
  sortOrder: number
}

/** Les versions sont rangées par numéro croissant (1, 2…). */
export interface AssessmentBundle {
  assessment: AssessmentContent
  versions: VersionContent[]
}

export interface EvaluationContent {
  competencies: CompetencyContent[]
  policies: PolicyContent[]
  assessments: AssessmentBundle[]
}
