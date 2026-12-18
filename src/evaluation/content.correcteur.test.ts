// Vérification du contenu par exécution réelle : chaque épreuve non théorique est soumise
// au vrai correcteur HTTP (sandbox bubblewrap réelle) avec sa solution de référence, qui doit
// réussir avec 100, puis avec une solution fausse, qui doit échouer. Rien n'est simulé :
// sans sandbox, la suite est ignorée avec un avertissement visible.
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createRunnerEvaluator } from '@/engine/evaluators/runner'
import { scoreRun } from '@/engine/scoring'
import type { SubmittedFile } from '@/engine/types'
import { HAS_SANDBOX } from '../../correcteur/sandbox.mjs'
import { createServer } from '../../correcteur/server.mjs'
import { EVALUATION_CONTENT } from './content'

const sandboxOk = await HAS_SANDBOX
if (!sandboxOk) {
  const avertissement = '[contenu] bubblewrap indisponible : vérification des solutions de référence IGNORÉE'
  console.warn(avertissement)
  process.stderr.write(`${avertissement}\n`)
}

const TOKEN = 'c'.repeat(64)
const MEMOIRE = ['c-strdup', 'c-liste-chainee', 'c-transfert-split']

// Solutions de référence : jamais importées par l'application, seulement ici.
const references = import.meta.glob('./content/*/reference/*/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function fichiers(slug: string, genre: 'correct' | 'faux'): SubmittedFile[] {
  const prefixe = `./content/${slug}/reference/${genre}/`
  return Object.entries(references)
    .filter(([chemin]) => chemin.startsWith(prefixe))
    .map(([chemin, content]) => ({ name: chemin.slice(prefixe.length), content }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

const nonTheorie = EVALUATION_CONTENT.assessments.filter((b) => b.assessment.kind !== 'theorie')

describe.skipIf(!sandboxOk)('contenu : solutions de référence dans la vraie sandbox', () => {
  const serveur = createServer({
    token: TOKEN,
    isolation: true,
    tools: { gcc: null, python3: null, sqlite: null, valgrind: null },
  })
  let url = ''

  beforeAll(async () => {
    await new Promise<void>((resolve) => serveur.listen(0, '127.0.0.1', resolve))
    url = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`
  })
  afterAll(async () => {
    await new Promise<void>((resolve) => {
      serveur.close(() => resolve())
      serveur.closeAllConnections()
    })
  })

  it('les 10 épreuves exécutables ont chacune une référence correcte et une fausse', () => {
    expect(nonTheorie).toHaveLength(10)
    for (const b of nonTheorie) {
      expect(fichiers(b.assessment.slug, 'correct').length, b.assessment.slug).toBeGreaterThan(0)
      expect(fichiers(b.assessment.slug, 'faux').length, b.assessment.slug).toBeGreaterThan(0)
    }
  })

  for (const b of nonTheorie) {
    const slug = b.assessment.slug
    const content = b.versions[0]
    const kind = b.assessment.kind as 'c' | 'python' | 'sql'

    it(slug, async () => {
      const evaluateur = createRunnerEvaluator(kind, { url, token: TOKEN })
      const soumettre = async (genre: 'correct' | 'faux') => {
        const payload = { files: fichiers(slug, genre) }
        expect(evaluateur.checkSubmission(content, payload), `${slug}/${genre}`).toEqual([])
        const run = await evaluateur.evaluate(content, payload)
        if (!run.ok) throw new Error(`${slug}/${genre} : erreur moteur ${run.error.code} — ${run.error.message}`)
        return { results: run.results, score: scoreRun(content, run.results) }
      }

      // Les fichiers de référence portent exactement les noms attendus.
      expect(fichiers(slug, 'correct').map((f) => f.name)).toEqual([...content.expectedFiles].sort())

      const bon = await soumettre('correct')
      const echecs = bon.results.filter((r) => r.status !== 'PASS').map((r) => `${r.testId} : ${r.status} ${r.diagnostic ?? ''}`)
      expect(echecs, `${slug} : tests non réussis par la solution correcte`).toEqual([])
      expect(bon.score.final).toBe(100)
      expect(bon.score.passed).toBe(true)
      expect(bon.score.eliminatory).toEqual([])
      expect(bon.results).toHaveLength(content.tests.length)

      const faux = await soumettre('faux')
      expect(faux.score.passed, `${slug} : la solution fausse ne doit pas réussir`).toBe(false)
      expect(faux.score.final).toBeLessThan(100)
      if (MEMOIRE.includes(slug)) {
        // Faute de mémoire : éliminatoire, déclenché par un test valgrind critique.
        expect(faux.score.eliminatory.length).toBeGreaterThan(0)
      }
    })
  }
})
