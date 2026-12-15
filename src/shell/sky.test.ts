import { describe, expect, it } from 'vitest'
import { constellation, phaseState, starField } from '@/shell/sky'

const phases: { number: 1 | 2 | 3; start: string; end: string }[] = [
  { number: 2, start: '2027-02-01', end: '2027-03-31' },
  { number: 1, start: '2026-12-15', end: '2027-01-31' },
  { number: 3, start: '2027-04-01', end: '2027-05-31' },
]

describe('ciel', () => {
  it('donne le même champ d’étoiles à chaque ouverture', () => {
    expect(starField(20)).toEqual(starField(20))
    expect(starField(20)).toHaveLength(20)
  })

  it('classe chaque phase par rapport à aujourd’hui', () => {
    expect(phaseState(phases[1], '2026-12-20')).toBe('en-cours')
    expect(phaseState(phases[1], '2027-02-10')).toBe('passee')
    expect(phaseState(phases[0], '2026-12-20')).toBe('a-venir')
  })

  it('place les phases dans l’ordre sur la constellation', () => {
    const pts = constellation(phases, '2027-02-10')
    expect(pts.map((p) => p.number)).toEqual([1, 2, 3])
    expect(pts.map((p) => p.state)).toEqual(['passee', 'en-cours', 'a-venir'])
  })
})
