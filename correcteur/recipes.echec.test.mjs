// Défaillance de la sandbox (R5) : une recette lève SandboxFailure, elle ne la
// transforme jamais en statuts de test. runSandboxed est simulé ici : ces tests
// vérifient la propagation de l'erreur, pas l'exécution.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const simulation = vi.hoisted(() => ({ mode: 'sandboxError' }))

vi.mock('./sandbox.mjs', async (importOriginal) => {
  const original = await importOriginal()
  return {
    ...original,
    runSandboxed: vi.fn(async () => {
      if (simulation.mode === 'rejet') throw new Error('Sandbox : lancement impossible (ENOENT)')
      if (simulation.mode === 'introuvable') {
        return {
          sandboxError: null,
          exitCode: 127, signal: null, stdout: '', stderr: 'sh: 1: exec: outil: not found\n', timedOut: false, truncated: false, durationMs: 1,
        }
      }
      return {
        sandboxError: 'Sandbox : démarrage impossible (bwrap: Creating new namespace failed)',
        exitCode: 1, signal: null, stdout: '', stderr: '', timedOut: false, truncated: false, durationMs: 1,
      }
    }),
  }
})

const { runRecipe: runC } = await import('./recipes/c.mjs')
const { runRecipe: runPython } = await import('./recipes/python.mjs')
const { runRecipe: runSql } = await import('./recipes/sql.mjs')
const { exigerOutil } = await import('./recipes/commun.mjs')

const test = { id: 't1', argv: [], stdin: '', expectStdout: '', expectExit: 0, memcheck: false }
const requetes = {
  c: () => runC({ recipe: { kind: 'c', cflags: [], support: [{ name: 'harness.c', content: 'int main(void){return 0;}' }] }, files: [], tests: [test] }),
  python: () => runPython({ recipe: { kind: 'python', support: [{ name: 'harness.py', content: '' }] }, files: [], tests: [test] }),
  sql: () => runSql({
    recipe: { kind: 'sql', schemaSql: '' },
    files: [{ name: 'requete.sql', content: 'SELECT 1' }],
    tests: [{ id: 't1', setupSql: '', check: { columns: ['1'], rows: [[1]], ordered: true, query: null } }],
  }),
}

describe('défaillance de la sandbox → SandboxFailure', () => {
  beforeEach(() => {
    simulation.mode = 'sandboxError'
  })

  for (const [nom, lancer] of Object.entries(requetes)) {
    it(`${nom} : sandboxError non nul → SandboxFailure`, async () => {
      await expect(lancer()).rejects.toMatchObject({
        name: 'SandboxFailure',
        message: expect.stringMatching(/^Sandbox : démarrage impossible/),
      })
    })

    it(`${nom} : outil de la recette introuvable (exit 127) → SandboxFailure`, async () => {
      simulation.mode = 'introuvable'
      await expect(lancer()).rejects.toMatchObject({ name: 'SandboxFailure', message: expect.stringMatching(/^Outil de la recette introuvable/) })
    })

    it(`${nom} : runSandboxed rejette → SandboxFailure`, async () => {
      simulation.mode = 'rejet'
      await expect(lancer()).rejects.toMatchObject({ name: 'SandboxFailure', message: expect.stringMatching(/lancement impossible/) })
    })
  }

  it('outil absent de la machine → SandboxFailure', async () => {
    await expect(exigerOutil('outil-roadmap-inexistant')).rejects.toMatchObject({
      name: 'SandboxFailure',
      message: 'Outil requis introuvable sur la machine : outil-roadmap-inexistant',
    })
  })
})
