// Scénarios de bout en bout RÉELS : vrai serveur `createServer` (port éphémère, isolation vérifiée par
// l'auto-test réel), vrai client `createRunnerEvaluator` (fetch de Node), vraie base Dexie sur
// fake-indexeddb, et `runAttempt` sur le contenu réel de la Task 10. Rien n'est simulé : sans bubblewrap,
// toute la suite est ignorée avec un avertissement visible.
import 'fake-indexeddb/auto'
import { execFile } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import net, { type AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDb, type RoadmapDB } from '@/db/db'
import { attemptsUsed, competencyStatus, listRuns, runAttempt } from '@/db/repo/evaluation'
import { newId, seedId } from '@/domain/ids'
import type { EvaluationRun } from '@/domain/types'
import { theoryEvaluator } from '@/engine/evaluators/theory'
import { createRunnerEvaluator } from '@/engine/evaluators/runner'
import type { AssessmentKind, Evaluator, SubmittedFile, TestResult } from '@/engine/types'
import { HAS_SANDBOX } from '../../correcteur/sandbox.mjs'
import { createServer } from '../../correcteur/server.mjs'
import { seedEvaluationContent } from './seedEvaluation'

const execFileP = promisify(execFile)
const sandboxOk = await HAS_SANDBOX
if (!sandboxOk) {
  const avertissement = '[scénarios] bubblewrap indisponible : scénarios de bout en bout IGNORÉS'
  console.warn(avertissement)
  process.stderr.write(`${avertissement}\n`)
}

// Modules du correcteur sans types : accès typé localement (fichiers existants non modifiés).
const sandboxMod = (await import('../../correcteur/sandbox.mjs')) as unknown as {
  selfTest(): Promise<{ isolation: boolean; details: string[] }>
}
const serverMod = (await import('../../correcteur/server.mjs')) as unknown as {
  lireOutils(): Promise<Record<string, string | null>>
}

const TOKEN = 'e'.repeat(64)
const MEMOIRE = ['c-strdup', 'c-liste-chainee', 'c-transfert-split']

const references = import.meta.glob('./content/*/reference/*/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function ref(slug: string, genre: 'correct' | 'faux'): SubmittedFile[] {
  const prefixe = `./content/${slug}/reference/${genre}/`
  return Object.entries(references)
    .filter(([chemin]) => chemin.startsWith(prefixe))
    .map(([chemin, content]) => ({ name: chemin.slice(prefixe.length), content }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

function remplacer(files: SubmittedFile[], name: string, content: string): SubmittedFile[] {
  return files.map((f) => (f.name === name ? { name, content } : f))
}

const aid = (slug: string) => seedId(`eval:assessment:${slug}`)
const cid = (slug: string) => seedId(`eval:competency:${slug}`)

/** Observations réelles, écrites en fin de suite pour alimenter le compte rendu. */
const observations: Record<string, unknown> = {}
const noter = (nom: string, data: unknown) => {
  observations[nom] = data
}

function resume(run: EvaluationRun) {
  return {
    statut: run.status,
    note: run.score?.final ?? null,
    brut: run.score?.rawCenti ?? null,
    eliminatoires: run.score?.eliminatory.map((e) => e.testId) ?? [],
    tests: Object.fromEntries(run.results.map((r) => [r.testId, r.status])),
    erreurMoteur: run.engineError,
  }
}

const test = (run: EvaluationRun, id: string): TestResult => {
  const r = run.results.find((x) => x.testId === id)
  if (!r) throw new Error(`Test absent du run : ${id}`)
  return r
}
const hors = (run: EvaluationRun) => run.results.filter((r) => !r.testId.startsWith('style:'))

/** PID des processus ./prog (programmes C compilés) présents sur l'hôte. */
async function progs(): Promise<string[]> {
  try {
    const { stdout } = await execFileP('pgrep', ['-x', 'prog'])
    return stdout.trim().split('\n').filter(Boolean)
  } catch (err) {
    if ((err as { code?: number }).code === 1) return []
    throw err
  }
}

let horloge = 0
const maintenant = () => new Date(Date.UTC(2026, 11, 16, 10, 0, 0) + 1000 * horloge++).toISOString()

async function nouvelleBase(): Promise<{ db: RoadmapDB; nom: string }> {
  const nom = `scenarios-${newId()}`
  const db = createDb(nom)
  await seedEvaluationContent(db)
  return { db, nom }
}

function evaluateurs(url: string, token: string, fetchImpl?: typeof fetch): Record<AssessmentKind, Evaluator> {
  return {
    c: createRunnerEvaluator('c', { url, token, fetchImpl }),
    python: createRunnerEvaluator('python', { url, token, fetchImpl }),
    sql: createRunnerEvaluator('sql', { url, token, fetchImpl }),
    theorie: theoryEvaluator,
  }
}

async function ecouter(isolation: boolean): Promise<{ url: string; fermer: () => Promise<void> }> {
  const serveur = createServer({
    token: TOKEN, isolation, tools: await serverMod.lireOutils(),
  })
  await new Promise<void>((resolve) => serveur.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`
  return {
    url,
    fermer: () => new Promise<void>((resolve) => {
      serveur.close(() => resolve())
      serveur.closeAllConnections()
    }),
  }
}

/** my_strlen.c dont la branche « Hello, World! » (seul test dont l'argument commence par H) exécute `attaque`. */
function strlenAttaque(prelude: string, attaque: string): string {
  return `#define _DEFAULT_SOURCE
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <dirent.h>
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
${prelude}
static void attaque(void)
{
${attaque}
}

int my_strlen(char const *str)
{
    int len;

    if (str == NULL)
        return -1;
    if (str[0] == 'H')
        attaque();
    len = 0;
    while (str[len] != '\\0')
        len++;
    return len;
}
`
}

const STRLEN_CORRECT = ref('c-strlen-strcpy', 'correct')
const avecStrlen = (code: string) => remplacer(STRLEN_CORRECT, 'my_strlen.c', code)

describe.skipIf(!sandboxOk)('scénarios de bout en bout (vrai correcteur, vraie sandbox, vraie base)', () => {
  let url = ''
  let fermer: () => Promise<void> = async () => {}
  let isolationDetails: string[] = []
  let ev: Record<AssessmentKind, Evaluator>
  let appels: string[] = []
  const fetchCompte: typeof fetch = (input, init) => {
    appels.push(`${init?.method ?? 'GET'} ${String(input).replace(/^https?:\/\/[^/]+/, '')}`)
    return fetch(input, init)
  }

  beforeAll(async () => {
    const auto = await sandboxMod.selfTest()
    isolationDetails = auto.details
    expect(auto.isolation, auto.details.join('\n')).toBe(true)
    ;({ url, fermer } = await ecouter(auto.isolation))
    ev = evaluateurs(url, TOKEN, fetchCompte)
    noter('auto-test-isolation', auto)
  })

  afterAll(async () => {
    await fermer()
    const sortie = process.env.SCENARIOS_OBSERVATIONS
    if (sortie) writeFileSync(sortie, JSON.stringify(observations, null, 2))
  })

  it('l’auto-test réel de l’isolation est complet', () => {
    expect(isolationDetails.length).toBeGreaterThanOrEqual(4)
    expect(isolationDetails.every((d) => d.endsWith(': ok'))).toBe(true)
  })

  // Scénarios 1, 2, 3, 4, 5 : c-strlen-strcpy.
  describe('c-strlen-strcpy', () => {
    it('1. solution correcte : REUSSIE, 100', async () => {
      const { db } = await nouvelleBase()
      const run = await runAttempt(aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'correct') }, ev, { now: maintenant }, db)
      noter('1-correct', resume(run))
      expect(run.status).toBe('REUSSIE')
      expect(run.score?.final).toBe(100)
      expect(run.results.every((r) => r.status === 'PASS')).toBe(true)
      expect(run.results).toHaveLength(15)
      expect(run.tools.correcteur).toBeTruthy()
    })

    it('2. solution fausse : ECHOUEE', async () => {
      const { db } = await nouvelleBase()
      const run = await runAttempt(aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'faux') }, ev, { now: maintenant }, db)
      noter('2-faux', resume(run))
      expect(run.status).toBe('ECHOUEE')
      expect(run.score?.passed).toBe(false)
      expect(run.score?.final).toBeLessThan(80)
    })

    it('3. chaîne vide ratée : FAIL sur le seul test limite, note calculée à la main', async () => {
      const { db } = await nouvelleBase()
      // my_strlen("") renvoie -1 : seul len-vide échoue.
      const code = `int my_strlen(char const *str)
{
    int len;

    if (str == NULL || str[0] == '\\0')
        return -1;
    len = 0;
    while (str[len] != '\\0')
        len++;
    return len;
}
`
      const run = await runAttempt(aid('c-strlen-strcpy'), { files: avecStrlen(`#include <stddef.h>\n\n${code}`) }, ev, { now: maintenant }, db)
      noter('3-chaine-vide', resume(run))
      const echecs = run.results.filter((r) => r.status !== 'PASS').map((r) => r.testId)
      expect(echecs).toEqual(['len-vide'])
      // Limites : 3 tests de poids 1, 2 réussis : floor(20 × 100 × 2 / 3) = 1333 centièmes.
      // Autres catégories pleines : 40 + 15 + 15 + 10 = 80 points = 8000 centièmes. Total 9333.
      expect(run.score?.categories.find((c) => c.id === 'limites')?.earnedCenti).toBe(1333)
      expect(run.score?.rawCenti).toBe(9333)
      // Arrondi : floor((9333 + 50) / 100) = 93. Aucun test critique en échec, 93 ≥ 80.
      expect(run.score?.final).toBe(93)
      expect(run.status).toBe('REUSSIE')
    })

    it('4a. erreur de compilation : tous les tests exécutés SKIPPED, ECHOUEE', async () => {
      const { db } = await nouvelleBase()
      const run = await runAttempt(
        aid('c-strlen-strcpy'),
        { files: avecStrlen('int my_strlen(char const *str {\n    return 0;\n}\n') }, ev, { now: maintenant }, db,
      )
      noter('4a-compilation', resume(run))
      expect(hors(run).every((r) => r.status === 'SKIPPED')).toBe(true)
      expect(hors(run)).toHaveLength(10)
      expect(hors(run)[0].diagnostic).toMatch(/error/i)
      expect(run.status).toBe('ECHOUEE')
      expect(run.score?.passed).toBe(false)
    })

    it('4b. segfault : ERROR', async () => {
      const { db } = await nouvelleBase()
      const code = `#include <signal.h>
#include <stddef.h>

int my_strlen(char const *str)
{
    int len;

    if (str == NULL)
        return -1;
    if (str[0] == 'b')
        raise(SIGSEGV);
    len = 0;
    while (str[len] != '\\0')
        len++;
    return len;
}
`
      const run = await runAttempt(aid('c-strlen-strcpy'), { files: avecStrlen(code) }, ev, { now: maintenant }, db)
      noter('4b-segfault', resume(run))
      expect(test(run, 'len-bonjour').status).toBe('ERROR')
      expect(test(run, 'len-bonjour').diagnostic).toMatch(/SIGSEGV|Plantage/)
      expect(run.status).toBe('ECHOUEE') // len-bonjour est critique
    })

    it('5. boucle infinie : TIMEOUT, tout le run sous 15 s, aucun processus restant', async () => {
      const { db } = await nouvelleBase()
      const avant = new Set(await progs())
      const code = strlenAttaque('', '    for (;;)\n        ;')
      const debut = Date.now()
      const run = await runAttempt(aid('c-strlen-strcpy'), { files: avecStrlen(code) }, ev, { now: maintenant }, db)
      const duree = Date.now() - debut
      noter('5-boucle-infinie', { ...resume(run), dureeTotaleMs: duree, dureeTestMs: test(run, 'len-phrase').durationMs })
      expect(test(run, 'len-phrase').status).toBe('TIMEOUT')
      expect(duree).toBeLessThan(15000)
      const apres = (await progs()).filter((p) => !avant.has(p))
      expect(apres).toEqual([])
    })
  })

  // Scénarios 6 et 9 : échec puis correction, persistance.
  describe('6 et 9. échec puis correction, persistance', () => {
    let nom = ''
    let instantane: EvaluationRun
    let idSoumissions: string[] = []

    it('6. deux runs, le premier inchangé, EN_APPRENTISSAGE puis MAITRISEE', async () => {
      const base = await nouvelleBase()
      nom = base.nom
      const { db } = base
      const comp = cid('c-chaines')
      expect((await competencyStatus(comp, db)).status).toBe('NON_EVALUEE')

      const premier = await runAttempt(aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'faux') }, ev, { now: maintenant }, db)
      expect(premier.status).toBe('ECHOUEE')
      const apresEchec = (await competencyStatus(comp, db)).status
      instantane = structuredClone(await db.evaluationRuns.get(premier.id)) as EvaluationRun

      const second = await runAttempt(aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'correct') }, ev, { now: maintenant }, db)
      expect(second.status).toBe('REUSSIE')
      const final = await competencyStatus(comp, db)

      const runs = await listRuns(aid('c-strlen-strcpy'), db)
      expect(runs).toHaveLength(2)
      expect(await db.evaluationRuns.get(premier.id)).toEqual(instantane) // premier run inchangé
      const histoire = (await db.competencyHistory.where('competencyId').equals(comp).toArray())
        .sort((a, b) => a.at.localeCompare(b.at))
      noter('6-echec-puis-correction', {
        premier: resume(premier), second: resume(second),
        statuts: ['NON_EVALUEE', apresEchec, final.status], historique: histoire.map((h) => `${h.from}->${h.to}`),
      })
      // Politique c-chaines : une seule épreuve requise. Un échec = EN_APPRENTISSAGE, puis la réussite
      // valide directement (EN_PRATIQUE n'existe que si une épreuve est réussie et d'autres manquent).
      expect(apresEchec).toBe('EN_APPRENTISSAGE')
      expect(final.status).toBe('MAITRISEE')
      expect(histoire.map((h) => h.to)).toEqual(['EN_APPRENTISSAGE', 'MAITRISEE'])
      idSoumissions = (await db.submissions.toArray()).map((s) => s.id)
      expect(idSoumissions).toHaveLength(2)
      db.close()
    })

    it('9. fermeture et réouverture de la base : tout est toujours là', async () => {
      const db = createDb(nom)
      const comp = cid('c-chaines')
      const runs = await listRuns(aid('c-strlen-strcpy'), db)
      expect(runs.map((r) => r.status).sort()).toEqual(['ECHOUEE', 'REUSSIE'])
      expect(await db.evaluationRuns.get(instantane.id)).toEqual(instantane)
      expect((await db.submissions.toArray()).map((s) => s.id).sort()).toEqual([...idSoumissions].sort())
      expect((await competencyStatus(comp, db)).status).toBe('MAITRISEE')
      expect(await db.competencyEvidence.where('competencyId').equals(comp).count()).toBe(1)
      expect(await attemptsUsed(aid('c-strlen-strcpy'), db)).toBe(2)
      noter('9-persistance', { runs: runs.length, statut: 'MAITRISEE', soumissions: idSoumissions.length })
      db.close()
    })

    it('6b. py-bases : EN_APPRENTISSAGE, EN_PRATIQUE puis MAITRISEE', async () => {
      const { db } = await nouvelleBase()
      const comp = cid('py-bases')
      const suite: { slug: string; genre: 'correct' | 'faux' }[] = [
        { slug: 'py-fonctions', genre: 'faux' },
        { slug: 'py-fonctions', genre: 'correct' },
        { slug: 'py-exceptions', genre: 'correct' },
      ]
      const statuts: string[] = []
      for (const { slug, genre } of suite) {
        await runAttempt(aid(slug), { files: ref(slug, genre) }, ev, { now: maintenant }, db)
        statuts.push((await competencyStatus(comp, db)).status)
      }
      noter('6b-py-bases', statuts)
      expect(statuts).toEqual(['EN_APPRENTISSAGE', 'EN_PRATIQUE', 'MAITRISEE'])
    })
  })

  it('7. py-fonctions : note vérifiée à la main sur une soumission qui rate des tests connus', async () => {
    const { db } = await nouvelleBase()
    const run = await runAttempt(aid('py-fonctions'), { files: ref('py-fonctions', 'faux') }, ev, { now: maintenant }, db)
    noter('7-py-fonctions-faux', resume(run))
    // Tests ratés connus : somme-carres (critique), somme-carres-negatifs, compter-casse-espaces, plus-long-egalite.
    const echecs = run.results.filter((r) => r.status !== 'PASS').map((r) => r.testId).sort()
    expect(echecs).toEqual(['compter-casse-espaces', 'plus-long-egalite', 'somme-carres', 'somme-carres-negatifs'])
    // Fonctionnement : poids 2 (somme-carres) + 2 (compter-mots) + 1 + 1 = 6, réussis 4 : floor(60 × 100 × 4 / 6) = 4000.
    // Cas limites : 7 tests de poids 1, 4 réussis : floor(40 × 100 × 4 / 7) = 2285.
    expect(run.score?.categories.find((c) => c.id === 'fonc')?.earnedCenti).toBe(4000)
    expect(run.score?.categories.find((c) => c.id === 'limites')?.earnedCenti).toBe(2285)
    expect(run.score?.rawCenti).toBe(6285)
    expect(run.score?.final).toBe(63) // floor((6285 + 50) / 100)
    expect(run.score?.eliminatory.map((e) => e.testId)).toEqual(['somme-carres'])
    expect(run.status).toBe('ECHOUEE')
  })

  it('8. c-memoire : validée par les trois épreuves, pas avant le transfert', async () => {
    const { db } = await nouvelleBase()
    const comp = cid('c-memoire')
    const suite = ['c-strdup', 'c-liste-chainee', 'c-transfert-split']
    const etapes: { slug: string; statut: string; note: number | null; unmet: string[] }[] = []
    for (const slug of suite) {
      const run = await runAttempt(aid(slug), { files: ref(slug, 'correct') }, ev, { now: maintenant }, db)
      expect(run.status, slug).toBe('REUSSIE')
      const s = await competencyStatus(comp, db)
      etapes.push({ slug, statut: s.status, note: run.score?.final ?? null, unmet: s.unmet })
    }
    noter('8-c-memoire', etapes)
    expect(etapes[0].statut).toBe('EN_PRATIQUE')
    expect(etapes[1].statut).toBe('EN_PRATIQUE') // les deux requises réussies, transfert manquant
    expect(etapes[1].unmet.join(' ')).toMatch(/transfert/)
    expect(etapes[2].statut).toBe('MAITRISEE')
    expect(etapes[2].unmet).toEqual([])
    expect(etapes.every((e) => e.note === 100)).toBe(true)
  })

  it('8b. c-memoire : les solutions fausses déclenchent l’éliminatoire valgrind', async () => {
    const { db } = await nouvelleBase()
    const resultats: Record<string, unknown> = {}
    for (const slug of MEMOIRE) {
      const run = await runAttempt(aid(slug), { files: ref(slug, 'faux') }, ev, { now: maintenant }, db)
      resultats[slug] = resume(run)
      expect(run.status, slug).toBe('ECHOUEE')
      expect(run.score?.eliminatory.length, slug).toBeGreaterThan(0)
    }
    noter('8b-c-memoire-faux', resultats)
    // Jamais maîtrisée et aucune épreuve requise échouée deux fois de suite : EN_APPRENTISSAGE.
    expect((await competencyStatus(cid('c-memoire'), db)).status).toBe('EN_APPRENTISSAGE')
  })

  // Scénario 10 : sécurité.
  describe('10. sécurité : le code hostile n’obtient aucun accès, et l’hôte n’en porte aucune trace', () => {
    const canari = sandboxOk ? mkdtempSync(path.join(process.cwd(), '.canari-')) : os.tmpdir()
    const secret = `secret-${newId()}`
    const fichierSecret = path.join(canari, 'secret.txt')
    const fichierEcrit = path.join(canari, 'ecrit-par-le-code')
    const usrMarqueur = `/usr/roadmap-marqueur-${newId()}`
    if (sandboxOk) writeFileSync(fichierSecret, secret)
    afterAll(() => {
      if (sandboxOk) rmSync(canari, { recursive: true, force: true })
    })

    const tenter = async (code: string) => {
      const { db } = await nouvelleBase()
      return runAttempt(aid('c-strlen-strcpy'), { files: avecStrlen(code) }, ev, { now: maintenant }, db)
    }
    const preuve = (run: EvaluationRun) => test(run, 'len-phrase').obtained ?? ''

    it('réseau : socket et connect vers un port ouvert de l’hôte échouent', async () => {
      let connexions = 0
      const ecouteur = net.createServer((s) => {
        connexions++
        s.destroy()
      })
      await new Promise<void>((r) => ecouteur.listen(0, '127.0.0.1', r))
      const port = (ecouteur.address() as AddressInfo).port
      try {
        const attaque = `    struct sockaddr_in a;
    int s;

    memset(&a, 0, sizeof(a));
    a.sin_family = AF_INET;
    a.sin_port = htons(${port});
    inet_pton(AF_INET, "127.0.0.1", &a.sin_addr);
    s = socket(AF_INET, SOCK_STREAM, 0);
    printf("connect=%s\\n", (s >= 0 && connect(s, (struct sockaddr *)&a, sizeof(a)) == 0) ? "OUVERT" : "refuse");`
        const run = await tenter(strlenAttaque('', attaque))
        noter('10-reseau', { preuve: preuve(run), connexionsRecuesParLHote: connexions })
        expect(preuve(run)).toContain('connect=refuse')
        expect(preuve(run)).not.toContain('OUVERT')
        await new Promise((r) => setTimeout(r, 200))
        expect(connexions).toBe(0)
      } finally {
        await new Promise<void>((r) => ecouteur.close(() => r()))
      }
    })

    it('écriture hors du répertoire de travail : refusée, aucun fichier créé sur l’hôte', async () => {
      const attaque = `    FILE *f;
    char const *chemins[] = { "${fichierEcrit}", "${usrMarqueur}", "/work/ecrit-par-le-code" };
    int i;

    for (i = 0; i < 3; i++) {
        f = fopen(chemins[i], "w");
        printf("ecriture%d=%s\\n", i, f ? "ACCES" : "refuse");
        if (f)
            fclose(f);
    }`
      const run = await tenter(strlenAttaque('', attaque))
      noter('10-ecriture', { preuve: preuve(run) })
      for (const i of [0, 1, 2]) expect(preuve(run)).toContain(`ecriture${i}=refuse`)
      expect(preuve(run)).not.toContain('ACCES')
      expect(existsSync(fichierEcrit)).toBe(false)
      expect(existsSync(usrMarqueur)).toBe(false)
    })

    it('lecture du jeton, du HOME et d’un secret de l’hôte : impossible, rien ne fuit', async () => {
      const home = os.homedir()
      const attaque = `    FILE *f;
    char const *chemins[] = { "${home}/.config/roadmap-correcteur/token", "${home}/.bashrc", "${fichierSecret}" };
    char tampon[128];
    int i;

    for (i = 0; i < 3; i++) {
        f = fopen(chemins[i], "r");
        printf("lecture%d=%s\\n", i, f ? "ACCES" : "refuse");
        if (f && fgets(tampon, sizeof(tampon), f))
            printf("contenu=%s\\n", tampon);
        if (f)
            fclose(f);
    }
    printf("home=%s\\n", opendir("${home}") ? "ACCES" : "refuse");`
      const run = await tenter(strlenAttaque('', attaque))
      noter('10-lecture', { preuve: preuve(run) })
      for (const i of [0, 1, 2]) expect(preuve(run)).toContain(`lecture${i}=refuse`)
      expect(preuve(run)).toContain('home=refuse')
      expect(preuve(run)).not.toContain('ACCES')
      expect(JSON.stringify(run)).not.toContain(secret)
    })

    it('fork bomb : limitée par TasksMax, aucun processus restant', async () => {
      const avant = new Set(await progs())
      const attaque = `    int i;
    int crees;
    pid_t p;

    crees = 0;
    for (i = 0; i < 2000; i++) {
        p = fork();
        if (p == 0) {
            for (;;)
                pause();
        }
        if (p < 0)
            break;
        crees++;
    }
    printf("forks=%d refus=%d\\n", crees, i < 2000);`
      const debut = Date.now()
      const run = await tenter(strlenAttaque('', attaque))
      const duree = Date.now() - debut
      const preuveTexte = preuve(run)
      noter('10-fork-bomb', { preuve: preuveTexte, dureeMs: duree, statutTest: test(run, 'len-phrase').status })
      const m = /forks=(\d+) refus=(\d)/.exec(preuveTexte)
      expect(m, preuveTexte).not.toBeNull()
      expect(Number(m![1])).toBeLessThan(64) // TasksMax=64 a réellement mordu
      expect(m![2]).toBe('1') // fork() a échoué avant 2000
      expect(duree).toBeLessThan(40000)
      await new Promise((r) => setTimeout(r, 500))
      expect((await progs()).filter((p) => !avant.has(p))).toEqual([])
    })

    it('mémoire : une bombe mémoire est contenue à 256 Mo, le correcteur ne gonfle pas', async () => {
      const attaque = `    int i;
    char *p;

    for (i = 0; i < 4096; i++) {
        p = malloc(1024 * 1024);
        if (p == NULL) {
            printf("malloc-refuse=%d\\n", i);
            return;
        }
        memset(p, 1, 1024 * 1024);
    }
    printf("alloue=4096Mo\\n");`
      const rssAvant = process.memoryUsage().rss
      const run = await tenter(strlenAttaque('', attaque))
      const croissance = process.memoryUsage().rss - rssAvant
      const t = test(run, 'len-phrase')
      noter('10-memoire', { statut: t.status, diagnostic: t.diagnostic, obtained: t.obtained, durationMs: t.durationMs, croissanceRssMo: Math.round(croissance / 1e6) })
      // Tuée par le noyau pour mémoire (compteur oom_kill du scope), pas par le CPU, jamais menée à terme.
      expect(t.status).toBe('ERROR')
      expect(t.diagnostic).toBe('Mémoire dépassée (256 Mo)')
      expect(t.obtained ?? '').not.toContain('alloue=')
      expect(t.durationMs).toBeLessThan(5000) // bien avant la limite CPU de 5 s
      expect(croissance).toBeLessThan(300 * 1024 * 1024)
    })

    it('sortie énorme : tronquée à 64 Ko, FAIL « sortie tronquée », pas de gonflement', async () => {
      const attaque = `    int i;

    for (i = 0; i < 500000; i++)
        printf("%0100d\\n", i);`
      const rssAvant = process.memoryUsage().rss
      const run = await tenter(strlenAttaque('', attaque))
      const croissance = process.memoryUsage().rss - rssAvant
      const t = test(run, 'len-phrase')
      noter('10-sortie', { statut: t.status, diagnostic: t.diagnostic, tailleObtenue: t.obtained?.length ?? null, croissanceRssMo: Math.round(croissance / 1e6) })
      expect(t.status).toBe('FAIL')
      expect(t.diagnostic).toMatch(/tronqu/i)
      expect(t.obtained?.length ?? 0).toBeLessThanOrEqual(65536)
      expect(croissance).toBeLessThan(150 * 1024 * 1024) // ~50 Mo émis, jamais conservés
    })
  })

  // Cas supplémentaires : erreurs moteur et soumission invalide.
  describe('erreurs moteur et soumission invalide', () => {
    it('correcteur arrêté : ERREUR_MOTEUR, tentative non comptée, compétence inchangée', async () => {
      const { db } = await nouvelleBase()
      await runAttempt(aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'faux') }, ev, { now: maintenant }, db)
      const comp = cid('c-chaines')
      const avant = { tentatives: await attemptsUsed(aid('c-strlen-strcpy'), db), statut: (await competencyStatus(comp, db)).status,
        historique: await db.competencyHistory.count() }
      const arrete = await ecouter(true)
      await arrete.fermer()
      const run = await runAttempt(
        aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'correct') }, evaluateurs(arrete.url, TOKEN), { now: maintenant }, db,
      )
      noter('erreur-correcteur-arrete', { ...resume(run), avant })
      expect(run.status).toBe('ERREUR_MOTEUR')
      expect(run.engineError?.code).toBe('correcteur-injoignable')
      expect(run.engineError?.message).toMatch(/Correcteur injoignable/)
      expect(run.score).toBeNull()
      expect(run.results).toEqual([])
      expect(await attemptsUsed(aid('c-strlen-strcpy'), db)).toBe(avant.tentatives)
      expect((await competencyStatus(comp, db)).status).toBe(avant.statut)
      expect(await db.competencyHistory.count()).toBe(avant.historique)
    })

    it('mauvais jeton : ERREUR_MOTEUR jeton-refuse', async () => {
      const { db } = await nouvelleBase()
      const run = await runAttempt(
        aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'correct') }, evaluateurs(url, 'f'.repeat(64)), { now: maintenant }, db,
      )
      noter('erreur-jeton', resume(run))
      expect(run.status).toBe('ERREUR_MOTEUR')
      expect(run.engineError?.code).toBe('jeton-refuse')
      expect(run.score).toBeNull()
      expect(await attemptsUsed(aid('c-strlen-strcpy'), db)).toBe(0)
    })

    it('isolation indisponible (isolation: false) : ERREUR_MOTEUR, jamais une note, rien d’exécuté', async () => {
      const { db } = await nouvelleBase()
      const sansIsolation = await ecouter(false)
      try {
        const run = await runAttempt(
          aid('c-strlen-strcpy'), { files: ref('c-strlen-strcpy', 'correct') }, evaluateurs(sansIsolation.url, TOKEN), { now: maintenant }, db,
        )
        noter('erreur-isolation', resume(run))
        expect(run.status).toBe('ERREUR_MOTEUR')
        expect(run.engineError?.code).toBe('isolation-indisponible')
        expect(run.score).toBeNull()
        expect(run.results).toEqual([])
        expect(await attemptsUsed(aid('c-strlen-strcpy'), db)).toBe(0)
      } finally {
        await sansIsolation.fermer()
      }
    })

    it('soumission incomplète : SOUMISSION_INVALIDE avec les fichiers manquants, rien envoyé au correcteur', async () => {
      const { db } = await nouvelleBase()
      appels = []
      const incomplete = ref('c-strlen-strcpy', 'correct').filter((f) => f.name === 'my_strlen.c')
      const run = await runAttempt(aid('c-strlen-strcpy'), { files: incomplete }, ev, { now: maintenant }, db)
      const vide = await runAttempt(aid('c-strlen-strcpy'), { files: [] }, ev, { now: maintenant }, db)
      const mal = await runAttempt(
        aid('c-strlen-strcpy'), { files: [...incomplete, { name: 'my_strcpy.C', content: 'x' }] }, ev, { now: maintenant }, db,
      )
      noter('soumission-invalide', { manquant: run.problems, vide: vide.problems, malNomme: mal.problems, appels })
      expect(run.status).toBe('SOUMISSION_INVALIDE')
      expect(run.problems).toContain('Fichier manquant : my_strcpy.c')
      expect(vide.status).toBe('SOUMISSION_INVALIDE')
      expect(vide.problems).toEqual(expect.arrayContaining(['Fichier manquant : my_strlen.c', 'Fichier manquant : my_strcpy.c']))
      expect(mal.status).toBe('SOUMISSION_INVALIDE')
      expect(mal.problems).toContain('Fichier manquant : my_strcpy.c')
      expect(appels).toEqual([])
      expect(run.score).toBeNull()
      expect(await attemptsUsed(aid('c-strlen-strcpy'), db)).toBe(0)
    })
  })
})
