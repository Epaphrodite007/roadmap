// Notation déterministe : centièmes entiers, NOT_APPLICABLE hors dénominateur.
import type { CategoryScore, ScoreOutcome, TestResult, TestStatus, VersionContent } from './types'

const STATUSES: TestStatus[] = ['PASS', 'FAIL', 'ERROR', 'TIMEOUT', 'SKIPPED', 'NOT_APPLICABLE']

export function scoreRun(content: VersionContent, results: TestResult[]): ScoreOutcome {
  const total = content.rubric.reduce((s, c) => s + c.points, 0)
  if (total !== 100) throw new Error(`Barème invalide : ${total} points au lieu de 100`)
  const known = new Set(content.rubric.map((c) => c.id))
  for (const r of results) {
    if (!known.has(r.categoryId)) {
      throw new Error(`Test « ${r.testId} » : catégorie inconnue « ${r.categoryId} »`)
    }
  }

  const categories: CategoryScore[] = content.rubric.map((cat) => {
    const own = results.filter((r) => r.categoryId === cat.id && r.status !== 'NOT_APPLICABLE')
    const tot = own.reduce((s, r) => s + r.weight, 0)
    if (tot === 0) {
      return { id: cat.id, label: cat.label, points: cat.points, earnedCenti: 0, applicable: false }
    }
    const passW = own.filter((r) => r.status === 'PASS').reduce((s, r) => s + r.weight, 0)
    return {
      id: cat.id,
      label: cat.label,
      points: cat.points,
      earnedCenti: Math.floor((cat.points * 100 * passW) / tot),
      applicable: true,
    }
  })

  const applicablePoints = categories.filter((c) => c.applicable).reduce((s, c) => s + c.points, 0)
  const earned = categories.reduce((s, c) => s + c.earnedCenti, 0)
  const rawCenti = applicablePoints === 0 ? 0 : Math.floor((earned * 100) / applicablePoints)
  const final = Math.floor((rawCenti + 50) / 100)

  const eliminatory = results
    .filter((r) => r.critical && r.status !== 'PASS' && r.status !== 'NOT_APPLICABLE')
    .map((r) => ({ testId: r.testId, label: r.label, status: r.status }))

  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<TestStatus, number>
  for (const r of results) counts[r.status]++

  return {
    rawCenti,
    final,
    passed: eliminatory.length === 0 && final >= content.threshold,
    eliminatory,
    categories,
    counts,
  }
}
