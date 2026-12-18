// Recette C : compilation dans la sandbox (fichiers élève + harness avec main),
// puis un ./prog par test, et valgrind pour les tests memcheck.
import { withTempDir } from '../sandbox.mjs'
import {
  LIMITE_SORTIE,
  SandboxFailure,
  LIMITES_TEST,
  classerExecution,
  ecrireFichiers,
  executer,
  exigerOutil,
  resultatExec,
  testsExecutables,
  tronquer,
  verifierOutils,
} from './commun.mjs'

const LIMITE_DIAGNOSTIC_GCC = 4096
const DIAGNOSTIC_MAIN = 'Ton fichier ne doit pas contenir de main'
// valgrind ralentit le programme de 20 à 50 fois : le contrôle de performance
// reste l'exécution native (5 s), valgrind reçoit 30 s de CPU comme d'horloge.
const LIMITES_VALGRIND = { cpuSeconds: 30, wallMs: 30000, memoryMo: 512 }

/** Compile tous les .c du répertoire (élève puis support) en ./prog. */
async function compiler(workdir, recipe, nomsC) {
  const r = await executer({
    workdir,
    // ./<nom> : un fichier nommé « -o.c » ou « -I.c » n'est jamais lu comme une option.
    argv: ['gcc', ...recipe.cflags, '-o', 'prog', ...nomsC.map((n) => `./${n}`)],
    cpuSeconds: 10,
    wallMs: 20000,
    outputLimit: LIMITE_SORTIE,
  })
  if (r.exitCode === 0 && !r.timedOut) {
    return { ok: true, diagnostic: tronquer(r.stderr, LIMITE_DIAGNOSTIC_GCC) }
  }
  if (/multiple definition of [`'‘]main['’]/.test(r.stderr)) {
    return { ok: false, diagnostic: DIAGNOSTIC_MAIN }
  }
  if (r.timedOut || r.signal !== null) {
    return { ok: false, diagnostic: `Compilation interrompue (${r.timedOut ? 'temps dépassé' : r.signal})` }
  }
  return { ok: false, diagnostic: tronquer(r.stderr.trim() || `gcc a échoué (code ${r.exitCode})`, LIMITE_DIAGNOSTIC_GCC) }
}

/** Les 2 premières lignes utiles de valgrind (préfixe ==pid== retiré). */
function lignesValgrind(stderr) {
  return stderr
    .split('\n')
    .filter((l) => /^==\d+==/.test(l))
    .map((l) => l.replace(/^==\d+==\s?/, '').trim())
    .filter((l) => l !== '')
    .slice(0, 2)
}

/**
 * Relance un test réussi sous valgrind ; renvoie le résultat final du test.
 * `optionsValgrind` : options ajoutées (paramètre réservé aux tests).
 */
async function verifierMemoire(workdir, test, resultat, optionsValgrind) {
  const r = await executer({
    workdir,
    argv: [
      'valgrind', '--leak-check=full', '--errors-for-leak-kinds=definite,indirect',
      '--error-exitcode=99', '-q', ...optionsValgrind, './prog', ...test.argv,
    ],
    stdin: test.stdin,
    cpuSeconds: LIMITES_VALGRIND.cpuSeconds,
    wallMs: LIMITES_VALGRIND.wallMs,
    memoryMax: '512M',
    outputLimit: LIMITE_SORTIE,
    readOnlyWorkdir: true,
  })
  if (r.exitCode === 99) {
    const lignes = lignesValgrind(r.stderr)
    return {
      ...resultat,
      status: 'FAIL',
      diagnostic: tronquer(['Fuite ou erreur mémoire', ...lignes].join('\n'), 1024),
    }
  }
  const classe = classerExecution(r, LIMITES_VALGRIND)
  if (classe && classe.status !== 'FAIL') {
    return { ...resultat, status: classe.status, diagnostic: `Sous valgrind : ${classe.diagnostic}` }
  }
  if (r.exitCode !== test.expectExit) {
    // Le programme a réussi en natif : un autre code sous valgrind veut dire que
    // valgrind lui-même n'a pas tourné correctement. Jamais de PASS sans contrôle.
    const detail = tronquer(r.stderr.trim(), 500) || 'aucun diagnostic'
    throw new SandboxFailure(`valgrind n'a pas pu contrôler la mémoire (code ${r.exitCode}) : ${detail}`)
  }
  return resultat
}

/** `optionsValgrind` : options valgrind ajoutées, réservé aux tests. */
export async function runRecipe(request, { optionsValgrind = [] } = {}) {
  const { recipe, files, tests } = request
  await exigerOutil('gcc')
  const aExecuter = testsExecutables(tests)
  if (aExecuter.some((t) => t.memcheck)) await exigerOutil('valgrind')

  return withTempDir(async (workdir) => {
    await verifierOutils(workdir, aExecuter.some((t) => t.memcheck) ? ['gcc', 'valgrind'] : ['gcc'])
    await ecrireFichiers(workdir, files)
    await ecrireFichiers(workdir, recipe.support)
    const nomsC = [...new Set([...files, ...recipe.support].map((f) => f.name))]
      .filter((n) => n.endsWith('.c'))
      .sort()

    const compile = await compiler(workdir, recipe, nomsC)
    if (!compile.ok) {
      return {
        compile,
        results: aExecuter.map((t) => ({
          testId: t.id, status: 'SKIPPED', obtained: null, durationMs: 0, diagnostic: compile.diagnostic,
        })),
      }
    }

    const results = []
    for (const test of aExecuter) {
      const r = await executer({
        workdir,
        argv: ['./prog', ...test.argv],
        stdin: test.stdin,
        ...LIMITES_TEST,
        outputLimit: LIMITE_SORTIE,
        readOnlyWorkdir: true,
      })
      let resultat = resultatExec(test, r)
      if (resultat.status === 'PASS' && test.memcheck) {
        resultat = await verifierMemoire(workdir, test, resultat, optionsValgrind)
      }
      results.push(resultat)
    }
    return { compile, results }
  })
}
