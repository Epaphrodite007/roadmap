import { describe, expect, it } from 'vitest'
import {
  canConfirmMastery,
  moduleProgress,
  plannedPreparation,
  preparation,
  skillProgress,
  suggestLevel,
} from './progress'
import type { Criterion, Exercise, ItemState } from './types'

const ex = (state: ItemState) => ({ state }) as Exercise
const crit = (met: boolean, proof: string | null = null) => ({ met, proof }) as Criterion

const NONE = {
  lessonsSeen: 0,
  exercisesStarted: 0,
  exercisesValidated: 0,
  moduleCriteriaMet: 0,
  moduleCriteriaTotal: 0,
  masteryCriteria: [] as Criterion[],
}
const WEIGHTS = { ELEVEE: 3, INTERMEDIAIRE: 2, COMPLEMENTAIRE: 1 }
const MIX = { skills: 0.7, projects: 0.15, internship: 0.15 }

describe('moduleProgress', () => {
  it('mélange exercices et critères à 50/50', () => {
    const p = moduleProgress([ex('VALIDE'), ex('A_FAIRE')], [crit(true), crit(false), crit(false), crit(false)])
    expect(p).toBeCloseTo(0.375, 10)
  })
  it('vaut 0 sans exercice ni critère', () => {
    expect(moduleProgress([], [])).toBe(0)
  })
  it('utilise le seul ratio disponible', () => {
    expect(moduleProgress([ex('VALIDE'), ex('A_FAIRE')], [])).toBe(0.5)
    expect(moduleProgress([], [crit(true), crit(true), crit(true), crit(false)])).toBe(0.75)
  })
})

describe('skillProgress', () => {
  it('moyenne pondérée par les minutes', () => {
    expect(
      skillProgress([
        { estimatedMinutes: 60, progress: 1 },
        { estimatedMinutes: 180, progress: 0 },
      ]),
    ).toBe(0.25)
  })
  it('vaut 0 si vide ou sans minutes', () => {
    expect(skillProgress([])).toBe(0)
    expect(skillProgress([{ estimatedMinutes: 0, progress: 1 }])).toBe(0)
  })
})

describe('suggestLevel', () => {
  it('3 leçons vues seulement : EN_APPRENTISSAGE', () => {
    expect(suggestLevel({ ...NONE, lessonsSeen: 3 })).toBe('EN_APPRENTISSAGE')
  })
  it('1 exercice validé : EN_PRATIQUE', () => {
    expect(suggestLevel({ ...NONE, exercisesValidated: 1 })).toBe('EN_PRATIQUE')
  })
  it('6 critères sur 10 : A_CONSOLIDER', () => {
    expect(suggestLevel({ ...NONE, moduleCriteriaMet: 6, moduleCriteriaTotal: 10 })).toBe('A_CONSOLIDER')
  })
  it('5 critères sur 10 : pas A_CONSOLIDER', () => {
    expect(suggestLevel({ ...NONE, moduleCriteriaMet: 5, moduleCriteriaTotal: 10 })).toBe('NON_COMMENCE')
  })
  it('exercice commencé : EN_APPRENTISSAGE', () => {
    expect(suggestLevel({ ...NONE, exercisesStarted: 1 })).toBe('EN_APPRENTISSAGE')
  })
  it('rien : NON_COMMENCE', () => {
    expect(suggestLevel(NONE)).toBe('NON_COMMENCE')
  })
  it('maîtrise complète avec preuves : MAITRISE', () => {
    expect(suggestLevel({ ...NONE, masteryCriteria: [crit(true, 'url'), crit(true, 'repo')] })).toBe('MAITRISE')
  })
  it('un critère de maîtrise sans preuve : pas MAITRISE', () => {
    const level = suggestLevel({ ...NONE, masteryCriteria: [crit(true, 'url'), crit(true, null)] })
    expect(level).not.toBe('MAITRISE')
  })
})

describe('canConfirmMastery', () => {
  it('exige au moins un critère, tous atteints avec preuve non vide', () => {
    expect(canConfirmMastery([])).toBe(false)
    expect(canConfirmMastery([crit(true, 'x')])).toBe(true)
    expect(canConfirmMastery([crit(true, '  ')])).toBe(false)
    expect(canConfirmMastery([crit(true, 'x'), crit(false, 'y')])).toBe(false)
  })
})

describe('preparation', () => {
  it('compétences seules avec le mélange par défaut : 0,525', () => {
    const r = preparation(
      {
        skills: [
          { priority: 'ELEVEE', progress: 1 },
          { priority: 'COMPLEMENTAIRE', progress: 0 },
        ],
        portfolioProjects: [],
        internshipSteps: [],
      },
      WEIGHTS,
      MIX,
    )
    expect(r).toBeCloseTo(0.525, 10)
  })
  it('combine projets et étapes de stage', () => {
    const r = preparation(
      { skills: [], portfolioProjects: [1, 0], internshipSteps: ['VALIDE', 'EN_COURS', 'A_FAIRE'] },
      WEIGHTS,
      MIX,
    )
    expect(r).toBeCloseTo(0.15 * 0.5 + 0.15 * 0.5, 10)
  })
})

describe('plannedPreparation', () => {
  it('prorata linéaire de la phase en cours', () => {
    const r = plannedPreparation([{ estimatedMinutes: 60, phaseStart: '2026-12-15', phaseEnd: '2027-01-31' }], '2027-01-07')
    expect(Math.abs(r - 23 / 47)).toBeLessThan(0.01)
  })
  it('phase terminée = 1, future = 0, pondéré par les minutes', () => {
    const mods = [
      { estimatedMinutes: 60, phaseStart: '2026-12-01', phaseEnd: '2026-12-10' },
      { estimatedMinutes: 180, phaseStart: '2027-03-01', phaseEnd: '2027-03-31' },
    ]
    expect(plannedPreparation(mods, '2027-01-07')).toBe(0.25)
  })
  it('vaut 0 sans minutes', () => {
    expect(plannedPreparation([], '2027-01-07')).toBe(0)
  })
})
