// Tests d'intégration réels des recettes : chaque test compile ou exécute du
// vrai code (fixtures/) dans bubblewrap.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { HAS_SANDBOX, withTempDir } from './sandbox.mjs'
import { verifierOutils } from './recipes/commun.mjs'
import { runRecipe as runC } from './recipes/c.mjs'
import { runRecipe as runPython } from './recipes/python.mjs'
import { runRecipe as runSql } from './recipes/sql.mjs'

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures')
const lire = (rel) => readFileSync(path.join(FIXTURES, rel), 'utf8')
const fichier = (name, rel) => ({ name, content: lire(rel) })

const sandboxOk = await HAS_SANDBOX
if (!sandboxOk) {
  const avertissement = '[correcteur] bubblewrap indisponible : tests des recettes IGNORÉS'
  console.warn(avertissement)
  process.stderr.write(`${avertissement}\n`)
}

const CFLAGS = ['-std=c11', '-Wall', '-Wextra', '-Werror']

function testExec(id, argv, expectStdout, extra = {}) {
  return {
    id,
    label: id,
    description: '',
    categoryId: 'fonction',
    weight: 1,
    critical: false,
    public: true,
    argv,
    stdin: '',
    expectStdout,
    expectExit: 0,
    memcheck: false,
    ...extra,
  }
}

const TESTS_STRLEN = [
  testExec('bonjour', ['bonjour'], '7\n'),
  testExec('vide', [''], '0\n'),
  testExec('espaces', ['a b c'], '5\n'),
  testExec('style:longueur-ligne', [], null),
]

function requeteStrlen(solution) {
  return {
    recipe: { kind: 'c', cflags: CFLAGS, support: [fichier('harness.c', 'c/harness_strlen.c')], style: true },
    files: [fichier('my_strlen.c', `c/${solution}`)],
    tests: TESTS_STRLEN,
  }
}

function requeteStrdup(solution) {
  return {
    recipe: { kind: 'c', cflags: CFLAGS, support: [fichier('harness.c', 'c/harness_strdup.c')], style: false },
    files: [fichier('my_strdup.c', `c/${solution}`)],
    tests: [testExec('memoire', ['Roadmap'], 'Roadmap\n', { memcheck: true })],
  }
}

const parId = (results) => Object.fromEntries(results.map((r) => [r.testId, r]))

describe.skipIf(!sandboxOk)('recette C', () => {
  it('my_strlen correct → tous PASS', async () => {
    const r = await runC(requeteStrlen('strlen_correct.c'))
    expect(r.compile.ok).toBe(true)
    // Les tests style: sont ignorés : ni exécutés, ni renvoyés.
    expect(r.results.map((t) => t.testId)).toEqual(['bonjour', 'vide', 'espaces'])
    for (const t of r.results) {
      expect(t.status, `${t.testId} : ${t.diagnostic}`).toBe('PASS')
      expect(t.diagnostic).toBeNull()
      expect(t.durationMs).toBeGreaterThanOrEqual(0)
    }
    expect(parId(r.results).bonjour.obtained).toBe('7\n')
  })

  it('my_strlen qui compte un de trop → FAIL', async () => {
    const r = await runC(requeteStrlen('strlen_un_de_trop.c'))
    expect(r.compile.ok).toBe(true)
    expect(r.results.map((t) => t.status)).toEqual(['FAIL', 'FAIL', 'FAIL'])
    expect(parId(r.results).bonjour.obtained).toBe('8\n')
  })

  it('chaîne vide ratée → FAIL sur le test vide seulement', async () => {
    const r = parId((await runC(requeteStrlen('strlen_vide_rate.c'))).results)
    expect(r.bonjour.status).toBe('PASS')
    expect(r.espaces.status).toBe('PASS')
    expect(r.vide.status).toBe('FAIL')
    expect(r.vide.obtained).toBe('1\n')
  })

  it('erreur de compilation → SKIPPED et diagnostic', async () => {
    const r = await runC(requeteStrlen('strlen_syntaxe.c'))
    expect(r.compile.ok).toBe(false)
    expect(r.compile.diagnostic).toMatch(/error/)
    expect(r.compile.diagnostic).toContain('my_strlen.c')
    expect(r.results).toHaveLength(3)
    for (const t of r.results) {
      expect(t.status).toBe('SKIPPED')
      expect(t.obtained).toBeNull()
      expect(t.diagnostic).toBe(r.compile.diagnostic)
    }
  })

  it('segfault → ERROR « Plantage »', async () => {
    const r = await runC(requeteStrlen('strlen_segfault.c'))
    for (const t of r.results) {
      expect(t.status).toBe('ERROR')
      expect(t.diagnostic).toBe('Plantage (SIGSEGV)')
    }
  })

  it('boucle infinie → TIMEOUT', async () => {
    const req = requeteStrlen('strlen_boucle.c')
    req.tests = [TESTS_STRLEN[0]]
    const r = await runC(req)
    expect(r.results).toHaveLength(1)
    expect(r.results[0].status).toBe('TIMEOUT')
    expect(r.results[0].diagnostic).toMatch(/Temps/)
  })

  it('main dans le fichier utilisateur → diagnostic dédié', async () => {
    const r = await runC(requeteStrlen('strlen_avec_main.c'))
    expect(r.compile.ok).toBe(false)
    expect(r.compile.diagnostic).toBe('Ton fichier ne doit pas contenir de main')
    expect(r.results.every((t) => t.status === 'SKIPPED')).toBe(true)
  })

  it('strdup sans free → FAIL mémoire', async () => {
    const r = await runC(requeteStrdup('strdup_fuite.c'))
    const [t] = r.results
    expect(t.status).toBe('FAIL')
    expect(t.obtained).toBe('Roadmap\n')
    expect(t.diagnostic).toMatch(/^Fuite ou erreur mémoire/)
    expect(t.diagnostic).toMatch(/definitely lost/)
  })

  it('strdup correct → PASS mémoire', async () => {
    const r = await runC(requeteStrdup('strdup_correct.c'))
    const [t] = r.results
    expect(t.status, t.diagnostic).toBe('PASS')
    expect(t.diagnostic).toBeNull()
  })

  it('valgrind qui ne tourne pas → SandboxFailure, jamais PASS', async () => {
    // Option invalide injectée (paramètre réservé aux tests) : valgrind sort en 1
    // sans avoir contrôlé la mémoire. Le PASS natif ne doit pas être conservé.
    await expect(
      runC(requeteStrdup('strdup_correct.c'), { optionsValgrind: ['--option-roadmap-inexistante'] }),
    ).rejects.toMatchObject({ name: 'SandboxFailure', message: expect.stringMatching(/^valgrind n'a pas pu contrôler la mémoire \(code 1\)/) })
  })

  it('code élève qui sort autrement sous valgrind → FAIL noté, jamais une erreur moteur', async () => {
    const r = await runC(requeteStrdup('strdup_valgrind_different.c'))
    const [t] = r.results
    expect(t.status).toBe('FAIL')
    expect(t.diagnostic).toMatch(/^Comportement différent sous valgrind \(code 42\)/)
  })

  it('fichier nommé comme une option de gcc → compilé comme un fichier', async () => {
    const req = requeteStrlen('strlen_correct.c')
    req.files[0].name = '-o.c'
    const r = await runC(req)
    expect(r.compile.ok, r.compile.diagnostic).toBe(true)
    expect(r.results.map((t) => t.status)).toEqual(['PASS', 'PASS', 'PASS'])
  })

  it('un test ne peut pas altérer le programme des tests suivants', async () => {
    // Chaque exécution tente de remplacer ./prog : /work est en lecture seule.
    const req = requeteStrlen('strlen_correct.c')
    req.recipe.support.push(fichier('saboteur.c', 'c/saboteur.c'))
    const r = await runC(req)
    expect(r.compile.ok, r.compile.diagnostic).toBe(true)
    expect(r.results.map((t) => t.status)).toEqual(['PASS', 'PASS', 'PASS'])
  })
})

const TESTS_SOMME = [testExec('deux-plus-trois', ['2', '3'], '5\n'), testExec('negatifs', ['-4', '1'], '-3\n')]

function requeteSomme(solution) {
  return {
    recipe: { kind: 'python', support: [fichier('harness.py', 'python/harness.py')] },
    files: [fichier('somme.py', `python/${solution}`)],
    tests: TESTS_SOMME,
  }
}

describe.skipIf(!sandboxOk)('recette Python', () => {
  it('correct → PASS', async () => {
    const r = await runPython(requeteSomme('somme_correct.py'))
    expect(r.compile).toBeNull()
    expect(r.results.map((t) => [t.testId, t.status])).toEqual([['deux-plus-trois', 'PASS'], ['negatifs', 'PASS']])
  })

  it('exception → ERROR', async () => {
    const r = await runPython(requeteSomme('somme_exception.py'))
    for (const t of r.results) {
      expect(t.status).toBe('ERROR')
      expect(t.diagnostic).toBe('ValueError: somme non implémentée')
    }
  })

  it('mauvais retour → FAIL', async () => {
    const r = parId((await runPython(requeteSomme('somme_fausse.py'))).results)
    expect(r['deux-plus-trois'].status).toBe('FAIL')
    expect(r['deux-plus-trois'].obtained).toBe('-1\n')
    expect(r.negatifs.status).toBe('FAIL')
  })
})

function testSql(id, check, setupSql = lire('sql/setup.sql')) {
  return {
    id,
    label: id,
    description: '',
    categoryId: 'requete',
    weight: 1,
    critical: false,
    public: true,
    setupSql,
    check,
  }
}

function requeteSql(solution, tests) {
  return {
    recipe: { kind: 'sql', schemaSql: lire('sql/schema.sql') },
    files: [fichier('requete.sql', `sql/${solution}`)],
    tests,
  }
}

const ATTENDU_SELECT = {
  columns: ['nom', 'note'],
  rows: [['Alice', 15], ['Chloé', 12]],
  query: null,
}

describe.skipIf(!sandboxOk)('recette SQL', () => {
  it('SELECT correct → PASS', async () => {
    const r = await runSql(requeteSql('select_correct.sql', [testSql('select', { ...ATTENDU_SELECT, ordered: true })]))
    expect(r.compile).toBeNull()
    expect(r.results[0].status, r.results[0].diagnostic).toBe('PASS')
  })

  it('ordre différent mais ordered false → PASS', async () => {
    const r = await runSql(requeteSql('select_autre_ordre.sql', [testSql('select', { ...ATTENDU_SELECT, ordered: false })]))
    expect(r.results[0].status, r.results[0].diagnostic).toBe('PASS')
  })

  it('ordered true → FAIL', async () => {
    const r = await runSql(requeteSql('select_autre_ordre.sql', [testSql('select', { ...ATTENDU_SELECT, ordered: true })]))
    expect(r.results[0].status).toBe('FAIL')
    expect(r.results[0].diagnostic).toMatch(/Ligne 1/)
    expect(JSON.parse(r.results[0].obtained).rows).toEqual([['Alice', 15], ['Chloé', 12]].reverse())
  })

  it('faute de syntaxe → ERROR', async () => {
    const r = await runSql(requeteSql('select_syntaxe.sql', [testSql('select', { ...ATTENDU_SELECT, ordered: false })]))
    expect(r.results[0].status).toBe('ERROR')
    expect(r.results[0].diagnostic).toMatch(/syntax error/)
  })

  it('flottant infini (1e999) → noté, pas d\'exception', async () => {
    const r = await runSql(requeteSql('select_infini.sql', [testSql('select', { ...ATTENDU_SELECT, ordered: true })]))
    expect(['FAIL', 'ERROR']).toContain(r.results[0].status)
    expect(r.results[0].status).not.toBe('PASS')
  })

  it('UPDATE vérifié par checkQuery → PASS', async () => {
    const check = {
      columns: ['nom', 'note'],
      rows: [['Alice', 15], ['Bob', 10], ['Chloé', 12]],
      ordered: true,
      query: 'SELECT nom, note FROM eleves ORDER BY id',
    }
    const r = await runSql(requeteSql('update_correct.sql', [testSql('update', check)]))
    expect(r.results[0].status, r.results[0].diagnostic).toBe('PASS')
    // Contre-épreuve : la même vérification sans l'UPDATE échoue.
    const sans = await runSql(requeteSql('select_correct.sql', [testSql('update', check)]))
    expect(sans.results[0].status).toBe('FAIL')
  })
})

describe.skipIf(!sandboxOk)('outil de recette introuvable dans la sandbox', () => {
  it('la sonde d\'un outil absent → SandboxFailure ; un outil présent passe', async () => {
    await withTempDir(async (workdir) => {
      await expect(verifierOutils(workdir, ['sh'])).resolves.toBeUndefined()
      await expect(verifierOutils(workdir, ['outil-roadmap-inexistant'])).rejects.toMatchObject({
        name: 'SandboxFailure',
        message: 'Outil de la recette introuvable dans la sandbox : outil-roadmap-inexistant',
      })
    })
  })

  it('code élève qui sort en 127 avec « not found » : résultat noté, jamais une erreur moteur', async () => {
    const requete = requeteSomme('somme_correct.py')
    requete.files = [{
      name: 'somme.py',
      content: "import sys\nsys.stderr.write('sh: 1: exec: outil: not found\\n')\nsys.exit(127)\n",
    }]
    const r = await runPython(requete)
    for (const t of r.results) {
      expect(t.status).toBe('FAIL')
      expect(t.diagnostic).toBe('Sortie différente de la sortie attendue')
    }
  })
})
