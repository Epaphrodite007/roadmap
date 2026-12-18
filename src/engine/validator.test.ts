import { describe, expect, it } from 'vitest'
import { computeCompetencyStatus, type PolicyRules, type RunFact, type StatusInput } from './validator'

const NOW = '2027-03-01T12:00:00.000Z'

const rules = (over: Partial<PolicyRules> = {}): PolicyRules => ({
  requiredAssessmentIds: ['a', 'b'],
  minScorePerAssessment: 80,
  minPassedCount: 2,
  minAverage: null,
  requireTransfer: false,
  validityDays: null,
  ...over,
})

const run = (assessmentId: string, status: RunFact['status'], final: number, finishedAt: string, transfer = false): RunFact => ({
  assessmentId, status, final, finishedAt, transfer,
})

const input = (over: Partial<StatusInput> = {}): StatusInput => ({
  rules: rules(), runs: [], moduleStarted: false, everMastered: false, now: NOW, ...over,
})

describe('computeCompetencyStatus', () => {
  it('aucun run → NON_EVALUEE', () => {
    const out = computeCompetencyStatus(input())
    expect(out.status).toBe('NON_EVALUEE')
    expect(out.reason).not.toBe('')
  })

  it('titres fournis → l’épreuve manquante est nommée par son titre, sinon par son identifiant', () => {
    const out = computeCompetencyStatus(input({ assessmentTitles: { a: 'my_strdup et libération' } }))
    expect(out.unmet).toContain('Épreuve « my_strdup et libération » : aucune réussite ≥ 80')
    expect(out.unmet).toContain('Épreuve b : aucune réussite ≥ 80')
  })

  it('module commencé sans run → EN_APPRENTISSAGE', () => {
    expect(computeCompetencyStatus(input({ moduleStarted: true })).status).toBe('EN_APPRENTISSAGE')
  })

  it('un échec → EN_APPRENTISSAGE', () => {
    const out = computeCompetencyStatus(input({ runs: [run('a', 'ECHOUEE', 40, '2027-02-01T10:00:00.000Z')] }))
    expect(out.status).toBe('EN_APPRENTISSAGE')
  })

  it('une requise réussie sur deux → EN_PRATIQUE, unmet de longueur 1', () => {
    const out = computeCompetencyStatus(input({ runs: [run('a', 'REUSSIE', 90, '2027-02-01T10:00:00.000Z')] }))
    expect(out.status).toBe('EN_PRATIQUE')
    expect(out.unmet.length).toBe(1)
    expect(out.unmet[0]).toBe('Épreuve b : aucune réussite ≥ 80')
  })

  it('toutes réussies ≥ seuil → MAITRISEE, unmet vide', () => {
    const out = computeCompetencyStatus(input({
      runs: [run('a', 'REUSSIE', 90, '2027-02-01T10:00:00.000Z'), run('b', 'REUSSIE', 85, '2027-02-02T10:00:00.000Z')],
    }))
    expect(out.status).toBe('MAITRISEE')
    expect(out.unmet).toEqual([])
    expect(out.reason).toBe('Toutes les conditions de la politique sont remplies.')
  })

  it('réussite à 78 avec minScore 80 → pas comptée', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ requiredAssessmentIds: ['a'], minPassedCount: 1 }),
      runs: [run('a', 'REUSSIE', 78, '2027-02-01T10:00:00.000Z')],
    }))
    expect(out.status).toBe('EN_APPRENTISSAGE')
    expect(out.unmet).toContain('Épreuve a : aucune réussite ≥ 80')
  })

  it('moyenne insuffisante → pas MAITRISEE', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ minAverage: 90 }),
      runs: [run('a', 'REUSSIE', 82, '2027-02-01T10:00:00.000Z'), run('b', 'REUSSIE', 85, '2027-02-02T10:00:00.000Z')],
    }))
    expect(out.status).toBe('EN_PRATIQUE')
    expect(out.unmet.length).toBe(1)
    expect(out.unmet[0]).toContain('Moyenne')
  })

  it('la meilleure note par épreuve compte pour la moyenne', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ minAverage: 90 }),
      runs: [
        run('a', 'REUSSIE', 82, '2027-02-01T10:00:00.000Z'),
        run('a', 'REUSSIE', 95, '2027-02-03T10:00:00.000Z'),
        run('b', 'REUSSIE', 85, '2027-02-02T10:00:00.000Z'),
        run('b', 'REUSSIE', 90, '2027-02-04T10:00:00.000Z'),
      ],
    }))
    expect(out.status).toBe('MAITRISEE')
  })

  it('requireTransfer sans transfert → pas MAITRISEE', () => {
    const base = [run('a', 'REUSSIE', 90, '2027-02-01T10:00:00.000Z'), run('b', 'REUSSIE', 90, '2027-02-02T10:00:00.000Z')]
    const sans = computeCompetencyStatus(input({ rules: rules({ requireTransfer: true }), runs: base }))
    expect(sans.status).toBe('EN_PRATIQUE')
    expect(sans.unmet.length).toBe(1)
    const avec = computeCompetencyStatus(input({
      rules: rules({ requireTransfer: true }),
      runs: [base[0], run('b', 'REUSSIE', 90, '2027-02-02T10:00:00.000Z', true)],
    }))
    expect(avec.status).toBe('MAITRISEE')
  })

  it('deux derniers runs ECHOUEE sur une requise → A_CONSOLIDER (même si une autre est réussie)', () => {
    const out = computeCompetencyStatus(input({
      runs: [
        run('a', 'REUSSIE', 90, '2027-02-01T10:00:00.000Z'),
        run('b', 'ECHOUEE', 30, '2027-02-02T10:00:00.000Z'),
        run('b', 'ECHOUEE', 35, '2027-02-03T10:00:00.000Z'),
      ],
    }))
    expect(out.status).toBe('A_CONSOLIDER')
  })

  it('un seul échec sur une requise ne suffit pas à A_CONSOLIDER', () => {
    const out = computeCompetencyStatus(input({
      runs: [run('a', 'REUSSIE', 90, '2027-02-01T10:00:00.000Z'), run('b', 'ECHOUEE', 30, '2027-02-02T10:00:00.000Z')],
    }))
    expect(out.status).toBe('EN_PRATIQUE')
  })

  it('échec puis réussite → pas A_CONSOLIDER', () => {
    const out = computeCompetencyStatus(input({
      runs: [
        run('a', 'ECHOUEE', 30, '2027-02-01T10:00:00.000Z'),
        run('a', 'ECHOUEE', 35, '2027-02-02T10:00:00.000Z'),
        run('a', 'REUSSIE', 90, '2027-02-03T10:00:00.000Z'),
      ],
    }))
    expect(out.status).toBe('EN_PRATIQUE')
  })

  it('les runs sont triés par finishedAt, quel que soit l’ordre fourni', () => {
    const out = computeCompetencyStatus(input({
      runs: [
        run('a', 'REUSSIE', 90, '2027-02-03T10:00:00.000Z'),
        run('a', 'ECHOUEE', 30, '2027-02-02T10:00:00.000Z'),
        run('a', 'ECHOUEE', 35, '2027-02-01T10:00:00.000Z'),
      ],
    }))
    expect(out.status).toBe('EN_PRATIQUE')
  })

  it('everMastered et validité dépassée → A_CONSOLIDER', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ validityDays: 30 }),
      everMastered: true,
      runs: [run('a', 'REUSSIE', 90, '2026-12-01T10:00:00.000Z'), run('b', 'REUSSIE', 90, '2026-12-02T10:00:00.000Z')],
    }))
    expect(out.status).toBe('A_CONSOLIDER')
    expect(out.unmet.length).toBe(2)
  })

  it('réussite hors validité ignorée', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ validityDays: 30 }),
      runs: [run('a', 'REUSSIE', 90, '2027-02-20T10:00:00.000Z'), run('b', 'REUSSIE', 90, '2026-12-02T10:00:00.000Z')],
    }))
    expect(out.status).toBe('EN_PRATIQUE')
    expect(out.unmet).toEqual(['Épreuve b : aucune réussite ≥ 80'])
  })

  it('MAITRISEE l’emporte sur A_CONSOLIDER', () => {
    const out = computeCompetencyStatus(input({
      everMastered: true,
      runs: [
        run('a', 'ECHOUEE', 30, '2027-02-01T10:00:00.000Z'),
        run('a', 'ECHOUEE', 30, '2027-02-02T10:00:00.000Z'),
        run('a', 'REUSSIE', 90, '2027-02-03T10:00:00.000Z'),
        run('b', 'REUSSIE', 90, '2027-02-03T10:00:00.000Z'),
      ],
    }))
    expect(out.status).toBe('MAITRISEE')
  })

  it('minPassedCount supérieur au nombre d’épreuves réussies → pas MAITRISEE', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ requiredAssessmentIds: ['a'], minPassedCount: 2 }),
      runs: [run('a', 'REUSSIE', 90, '2027-02-01T10:00:00.000Z'), run('a', 'REUSSIE', 95, '2027-02-02T10:00:00.000Z')],
    }))
    expect(out.status).toBe('EN_PRATIQUE')
    expect(out.unmet.length).toBe(1)
  })

  it('politique sans épreuve requise et minPassedCount 0 → jamais MAITRISEE', () => {
    const out = computeCompetencyStatus(input({
      rules: rules({ requiredAssessmentIds: [], minPassedCount: 0 }),
      runs: [run('x', 'REUSSIE', 100, '2027-02-01T10:00:00.000Z')],
    }))
    expect(out.status).not.toBe('MAITRISEE')
    expect(out.unmet.some((m) => m.includes('Politique sans épreuve'))).toBe(true)
  })
})
