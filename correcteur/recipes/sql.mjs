// Recette SQL : pour chaque test, sql_runner.py (fixe) crée une base SQLite
// en mémoire dans la sandbox, applique schéma, données, requête de l'élève et
// requête de contrôle, puis renvoie le résultat en JSON sur stdout.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareRows } from '../compare.mjs'
import { withTempDir } from '../sandbox.mjs'
import {
  LIMITE_SORTIE,
  LIMITES_TEST,
  RecetteInvalide,
  classerExecution,
  ecrireFichiers,
  executer,
  exigerOutil,
  testsExecutables,
  tronquer,
  verifierOutils,
} from './commun.mjs'

const FICHIER_REQUETE = 'requete.sql'
const CHEMIN_RUNNER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sql_runner.py')

/** Exécute un test SQL et le classe (PASS, FAIL, ERROR, TIMEOUT). */
async function executerTest(workdir, recipe, userSql, test) {
  const entree = JSON.stringify({
    schemaSql: recipe.schemaSql,
    setupSql: test.setupSql,
    userSql,
    checkQuery: test.check.query,
  })
  const r = await executer({
    workdir,
    argv: ['python3', '-I', '-B', 'sql_runner.py'],
    stdin: entree,
    ...LIMITES_TEST,
    outputLimit: LIMITE_SORTIE,
    readOnlyWorkdir: true,
  })
  const base = { testId: test.id, obtained: r.stdout, durationMs: r.durationMs }
  const classe = classerExecution(r, { ...LIMITES_TEST, python: true })
  if (classe) return { ...base, ...classe }

  let sortie
  try {
    sortie = JSON.parse(r.stdout)
  } catch {
    // Sortie non tronquée mais illisible : résultat que le JSON ne sait pas porter.
    return { ...base, obtained: null, status: 'ERROR', diagnostic: 'Résultat non représentable' }
  }
  if (sortie.error !== undefined) {
    if (sortie.phase === 'schema' || sortie.phase === 'setup') {
      throw new RecetteInvalide(`Erreur SQL dans les données de l'épreuve (${sortie.phase}, test ${test.id}) : ${sortie.error}`)
    }
    return { ...base, obtained: null, status: 'ERROR', diagnostic: `Erreur SQL : ${tronquer(sortie.error, 1024)}` }
  }
  const { ok, detail } = compareRows(test.check, sortie)
  return { ...base, status: ok ? 'PASS' : 'FAIL', diagnostic: ok ? null : tronquer(detail, 1024) }
}

export async function runRecipe(request) {
  const { recipe, files, tests } = request
  const requete = files.find((f) => f.name === FICHIER_REQUETE)
  if (!requete) throw new RecetteInvalide(`Fichier ${FICHIER_REQUETE} absent de la soumission`)
  await exigerOutil('python3')
  const runner = await readFile(CHEMIN_RUNNER, 'utf8')
  const aExecuter = testsExecutables(tests)

  return withTempDir(async (workdir) => {
    await verifierOutils(workdir, ['python3'])
    // Seul le script fixe est monté : la requête passe par stdin, jamais par le disque.
    await ecrireFichiers(workdir, [{ name: 'sql_runner.py', content: runner }])
    const results = []
    for (const test of aExecuter) {
      results.push(await executerTest(workdir, recipe, requete.content, test))
    }
    return { compile: null, results }
  })
}
