// Recette Python : un processus `python3 -I -B harness.py <argv…>` par test.
// Le harness (support de l'épreuve) ajuste lui-même sys.path pour importer
// le module de l'élève depuis /work.
import { withTempDir } from '../sandbox.mjs'
import {
  LIMITE_SORTIE,
  LIMITES_TEST,
  RecetteInvalide,
  ecrireFichiers,
  executer,
  exigerOutil,
  resultatExec,
  testsExecutables,
  verifierOutils,
} from './commun.mjs'

export async function runRecipe(request) {
  const { recipe, files, tests } = request
  if (!recipe.support.some((f) => f.name === 'harness.py')) {
    throw new RecetteInvalide('Recette Python sans harness.py')
  }
  await exigerOutil('python3')
  const aExecuter = testsExecutables(tests)

  return withTempDir(async (workdir) => {
    await verifierOutils(workdir, ['python3'])
    await ecrireFichiers(workdir, files)
    await ecrireFichiers(workdir, recipe.support)
    const results = []
    for (const test of aExecuter) {
      const r = await executer({
        workdir,
        argv: ['python3', '-I', '-B', 'harness.py', ...test.argv],
        stdin: test.stdin,
        ...LIMITES_TEST,
        outputLimit: LIMITE_SORTIE,
        readOnlyWorkdir: true,
      })
      results.push(resultatExec(test, r, { python: true }))
    }
    return { compile: null, results }
  })
}
