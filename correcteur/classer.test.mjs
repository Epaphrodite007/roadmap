// Tests purs du classement d'une exécution : jamais de sandbox.
import { describe, expect, it } from 'vitest'
import { classerExecution } from './recipes/commun.mjs'

const base = { exitCode: 0, signal: null, stdout: '', stderr: '', timedOut: false, truncated: false, durationMs: 50, oomKills: 0 }
const limites = { cpuSeconds: 5, wallMs: 10000 }

describe('classerExecution : cause d\'un arrêt', () => {
  it('OOM signalé par le scope → ERROR « Mémoire dépassée (256 Mo) »', () => {
    const r = { ...base, exitCode: 137, signal: 'SIGKILL', oomKills: 1, durationMs: 800 }
    expect(classerExecution(r, limites)).toEqual({ status: 'ERROR', diagnostic: 'Mémoire dépassée (256 Mo)' })
  })

  it('la limite mémoire annoncée suit celle de l\'exécution (valgrind : 512 Mo)', () => {
    const r = { ...base, exitCode: 137, signal: 'SIGKILL', oomKills: 2 }
    expect(classerExecution(r, { ...limites, memoryMo: 512 }).diagnostic).toBe('Mémoire dépassée (512 Mo)')
  })

  it('SIGKILL à la limite CPU, sans OOM → TIMEOUT « Temps CPU dépassé »', () => {
    const r = { ...base, exitCode: 137, signal: 'SIGKILL', durationMs: 5020 }
    expect(classerExecution(r, limites)).toEqual({ status: 'TIMEOUT', diagnostic: 'Temps CPU dépassé (5 s)' })
  })

  it('SIGXCPU → TIMEOUT CPU, même en moins de cpuSeconds d\'horloge', () => {
    const r = { ...base, exitCode: 152, signal: 'SIGXCPU', durationMs: 300 }
    expect(classerExecution(r, limites).diagnostic).toBe('Temps CPU dépassé (5 s)')
  })

  it('SIGKILL rapide sans OOM : cause inconnue, jamais présentée comme du CPU', () => {
    const r = { ...base, exitCode: 137, signal: 'SIGKILL', durationMs: 400 }
    expect(classerExecution(r, limites)).toEqual({
      status: 'ERROR',
      diagnostic: 'Arrêté : limite de temps ou de mémoire dépassée',
    })
  })

  it('l\'horloge reste prioritaire', () => {
    const r = { ...base, exitCode: null, signal: 'SIGKILL', timedOut: true, oomKills: 1, durationMs: 10010 }
    expect(classerExecution(r, limites).diagnostic).toBe('Temps dépassé (10 s d\'horloge)')
  })
})
