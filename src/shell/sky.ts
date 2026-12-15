import type { Phase } from '@/domain/types'

export type SkyStar = { x: number; y: number; r: number; o: number; twinkle: boolean }
export type PhaseState = 'passee' | 'en-cours' | 'a-venir'
export type ConstellationPoint = { x: number; y: number; number: number; state: PhaseState }

/** Générateur pseudo-aléatoire déterministe : le ciel est le même à chaque ouverture. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Champ d'étoiles dans un repère 1440 × 900. */
export function starField(count = 150, seed = 2027): SkyStar[] {
  const rand = mulberry32(seed)
  return Array.from({ length: count }, (_, i) => {
    const big = rand() > 0.92
    return {
      x: Math.round(rand() * 1440),
      y: Math.round(rand() * 900),
      r: big ? 1.1 + rand() * 0.7 : 0.35 + rand() * 0.6,
      o: 0.25 + rand() * 0.65,
      twinkle: i % 11 === 0,
    }
  })
}

/** Trajet ascendant des 6 phases, de bas à gauche vers haut à droite. */
const PATH: [number, number][] = [
  [170, 700],
  [400, 590],
  [640, 520],
  [860, 410],
  [1080, 330],
  [1300, 190],
]

export function phaseState(phase: Pick<Phase, 'start' | 'end'>, today: string): PhaseState {
  if (today > phase.end) return 'passee'
  if (today < phase.start) return 'a-venir'
  return 'en-cours'
}

/** Place les phases (triées par numéro) sur la constellation. */
export function constellation(phases: Pick<Phase, 'number' | 'start' | 'end'>[], today: string): ConstellationPoint[] {
  return [...phases]
    .sort((a, b) => a.number - b.number)
    .slice(0, PATH.length)
    .map((p, i) => ({ x: PATH[i][0], y: PATH[i][1], number: p.number, state: phaseState(p, today) }))
}
