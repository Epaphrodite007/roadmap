// Aides d'affichage partagées par les pages Évaluations.
import type { RunStatus, TestResult, VersionContent } from '@/engine/types'

export const KIND_LABELS = { c: 'C', python: 'Python', sql: 'SQL', theorie: 'Théorie' } as const

export const RUN_STATUS_LABELS: Record<RunStatus, string> = {
  EN_COURS: 'En cours',
  REUSSIE: 'Réussie',
  ECHOUEE: 'Échouée',
  SOUMISSION_INVALIDE: 'Soumission invalide',
  ERREUR_MOTEUR: 'Erreur du moteur — tentative non comptée',
}

export const STAGE_LABELS = {
  verification: 'Vérification…',
  envoi: 'Envoi au correcteur…',
  execution: 'Exécution des tests…',
  notation: 'Calcul de la note…',
} as const

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

/** Durée en texte court, ou « — » si l'exécution n'est pas terminée. */
export function formatDuration(startedAt: string, finishedAt: string | null): string {
  if (finishedAt === null) return '—'
  const s = Math.max(0, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000))
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}

/** Un test caché n'est jamais décrit : on ne le désigne que par son rang parmi les tests cachés. */
export function hiddenRank(content: VersionContent, testId: string): number | null {
  const test = content.tests.find((t) => t.id === testId)
  if (!test || test.public) return null
  return content.tests.filter((t) => !t.public).findIndex((t) => t.id === testId) + 1
}

/** Libellé affichable d'un résultat : celui du test s'il est public, « Test caché n » sinon. */
export function displayLabel(content: VersionContent, r: Pick<TestResult, 'testId' | 'label'>): string {
  const rank = hiddenRank(content, r.testId)
  return rank === null ? r.label : `Test caché ${rank}`
}

/** Aide affichée avec une erreur moteur, selon son code. */
export function engineHint(code: string): 'correcteur' | 'jeton' | null {
  if (code === 'correcteur-injoignable') return 'correcteur'
  if (code === 'jeton-refuse') return 'jeton'
  return null
}
