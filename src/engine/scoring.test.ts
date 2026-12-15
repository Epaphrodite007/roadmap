import { describe, expect, it } from 'vitest'
import { scoreRun } from './scoring'
import type { RubricCategory, TestResult, TestStatus, VersionContent } from './types'

const RUBRIC: RubricCategory[] = [
  { id: 'fonc', label: 'Fonctionnel', points: 40 },
  { id: 'limites', label: 'Limites', points: 20 },
  { id: 'erreurs', label: 'Erreurs', points: 15 },
  { id: 'norme', label: 'Norme', points: 15 },
  { id: 'robustesse', label: 'Robustesse', points: 10 },
]

function content(rubric = RUBRIC, threshold = 80): VersionContent {
  return {
    subject: '', objectives: [], instructions: '', allowedResources: [], forbiddenResources: [],
    expectedFiles: [], estimatedMinutes: 10, maxMinutes: null, rubric, threshold,
    tests: [], recipe: { kind: 'theorie' },
  }
}

function res(testId: string, categoryId: string, status: TestStatus, weight = 1, critical = false): TestResult {
  return {
    testId, label: testId, description: '', categoryId, weight, critical, status,
    expected: null, obtained: null, comment: '', durationMs: 0, diagnostic: null,
  }
}

// Un test par catégorie, tous au même statut.
function uniform(status: TestStatus): TestResult[] {
  return RUBRIC.map((c) => res(`t-${c.id}`, c.id, status))
}

describe('scoreRun', () => {
  it('tout PASS → final 100, passed', () => {
    const o = scoreRun(content(), uniform('PASS'))
    expect(o.rawCenti).toBe(10000)
    expect(o.final).toBe(100)
    expect(o.passed).toBe(true)
    expect(o.eliminatory).toEqual([])
  })

  it('fonc 2/4 poids PASS, reste PASS → rawCenti 8000, final 80', () => {
    const results = [
      res('f1', 'fonc', 'PASS'), res('f2', 'fonc', 'PASS'),
      res('f3', 'fonc', 'FAIL'), res('f4', 'fonc', 'FAIL'),
      ...uniform('PASS').filter((r) => r.categoryId !== 'fonc'),
    ]
    // fonc : 40 pts à moitié = 20 pts ; total 80 sur 100.
    const o = scoreRun(content(), results)
    expect(o.rawCenti).toBe(8000)
    expect(o.final).toBe(80)
  })

  it('1/3 PASS dans une catégorie de 40 points → earnedCenti 1333 (plancher)', () => {
    const results = [res('a', 'fonc', 'PASS'), res('b', 'fonc', 'FAIL'), res('c', 'fonc', 'FAIL')]
    const o = scoreRun(content(), results)
    expect(o.categories.find((c) => c.id === 'fonc')!.earnedCenti).toBe(1333)
  })

  it('critique FAIL avec note 82 → passed false, eliminatory contient le test', () => {
    // fonc 22/40 (55 %), reste PASS : 22 + 60 = 82
    const results = [
      res('f1', 'fonc', 'FAIL', 45, true),
      res('f2', 'fonc', 'PASS', 55),
      ...uniform('PASS').filter((r) => r.categoryId !== 'fonc'),
    ]
    const o = scoreRun(content(), results)
    expect(o.final).toBe(82)
    expect(o.passed).toBe(false)
    expect(o.eliminatory.map((e) => e.testId)).toEqual(['f1'])
  })

  it('catégorie norme tout NOT_APPLICABLE → ramené sur 85 points', () => {
    const results = [
      res('f', 'fonc', 'PASS'), res('l', 'limites', 'FAIL'),
      res('e', 'erreurs', 'PASS'), res('n', 'norme', 'NOT_APPLICABLE'), res('r', 'robustesse', 'PASS'),
    ]
    const o = scoreRun(content(), results)
    expect(o.rawCenti).toBe(Math.floor((6500 * 100) / 85))
    expect(o.rawCenti).toBe(7647)
    expect(o.final).toBe(76)
    expect(o.categories.find((c) => c.id === 'norme')).toMatchObject({ applicable: false, earnedCenti: 0 })
    expect(o.counts.NOT_APPLICABLE).toBe(1)
  })

  it('SKIPPED, TIMEOUT et ERROR valent 0', () => {
    for (const s of ['SKIPPED', 'TIMEOUT', 'ERROR'] as TestStatus[]) {
      const o = scoreRun(content(), uniform(s))
      expect(o.rawCenti).toBe(0)
      expect(o.final).toBe(0)
      expect(o.counts[s]).toBe(5)
    }
  })

  it('barème ≠ 100 → throw', () => {
    const bad = [{ id: 'a', label: 'A', points: 50 }]
    expect(() => scoreRun(content(bad), [res('t', 'a', 'PASS')])).toThrow()
  })

  it('test vers catégorie inconnue → throw', () => {
    expect(() => scoreRun(content(), [res('t', 'inconnue', 'PASS')])).toThrow()
  })

  it('seuil 80 et note 79.5 → final 80', () => {
    // Une seule catégorie de 100 points ; poids 159/200 PASS → floor(10000*159/200) = 7950.
    const rubric = [{ id: 'a', label: 'A', points: 100 }]
    const results = [res('p', 'a', 'PASS', 159), res('q', 'a', 'FAIL', 41)]
    const o = scoreRun(content(rubric, 80), results)
    expect(o.rawCenti).toBe(7950)
    expect(o.final).toBe(80)
    expect(o.passed).toBe(true)
  })

  it('mêmes entrées → même sortie', () => {
    const results = [res('a', 'fonc', 'PASS'), res('b', 'fonc', 'FAIL'), res('c', 'limites', 'PASS')]
    expect(scoreRun(content(), results)).toEqual(scoreRun(content(), results))
  })
})
