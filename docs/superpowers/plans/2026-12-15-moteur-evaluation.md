# Moteur d'évaluation — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** une mini-Moulinette réelle dans Roadmap 2027.
- Elle couvre les épreuves versionnées, les soumissions et l'exécution isolée sur le PC (C, Python, SQL), ainsi que la théorie notée dans le navigateur.
- La note et la validation des compétences sont déterministes, et l'historique est complet.
- L'onglet Évaluations s'intègre au design actuel.

**Architecture :**
- Un noyau TypeScript pur (`src/engine/`) note et valide.
- Des évaluateurs branchés sur un contrat commun : la théorie dans le navigateur, les langages via HTTP vers un **correcteur local** Node sans dépendance (`correcteur/`). Le correcteur exécute chaque test dans bubblewrap, sous un scope systemd utilisateur limité.
- Dexie version 2 ajoute les tables, et `src/db/repo/evaluation.ts` orchestre une tentative de bout en bout.

**Tech Stack :**
- Application : Vite 8, React 19, TypeScript 5.9, Dexie 4, Zod 4, Vitest 4.
- Correcteur : Node 22 (`node:http`, `node:child_process`), bwrap, `systemd-run --user --scope`, gcc 15, Python 3.14 (`sqlite3` inclus), valgrind.

**Spec :** `docs/superpowers/specs/2026-12-15-moteur-evaluation-design.md`. La lire en entier, en particulier la §12, qui tranche les ambiguïtés.

## Global Constraints

### Règles absolues
- Ne jamais afficher de note, de PASS ou de statut sans exécution réelle.
- Une erreur moteur n'est ni un échec ni une réussite : run `ERREUR_MOTEUR`, sans note, non compté dans `maxAttempts` ni dans la règle des 2 échecs.
- Une compétence n'est validée que par `computeCompetencyStatus`. Ni une tâche, ni un module, ni un critère coché, ni l'IA ne valident quoi que ce soit.
- Le code soumis n'est jamais exécuté hors bubblewrap. Si l'auto-test d'isolation échoue, `/executer` répond `503 isolation-indisponible`.

### Données
- Ajout seulement : aucune table, aucun contenu, aucun objectif, aucune date, aucune tâche existante n'est modifié. Seule exception : la porte `MAITRISE` de `confirmLevel` (Task 9).
- Conventions du repo :
  - toute écriture passe par `stamp`, `patch` ou `softDelete` (`src/db/repo/base.ts`) ;
  - le dernier paramètre optionnel est `database: RoadmapDB = db` ;
  - les ids du contenu fourni viennent de `seedId('<clé>')` ;
  - les lignes fournies sont horodatées `SEED_EPOCH`.
- `assessmentVersions` et `submissions` sont immuables après création, et aucune fonction de repo ne les modifie.
- Une version porte `contentHash` = SHA-256 hexadécimal du JSON canonique de son contenu (clés triées), calculé avec `crypto.subtle`.

### Notation
- Les points du barème font 100.
- La note est calculée en centièmes entiers. `NOT_APPLICABLE` sort du dénominateur.
- Un test `critical` qui n'est pas PASS fait échouer l'épreuve.

### Limites du correcteur
- Écoute sur `127.0.0.1:7357`. Le jeton est dans `~/.config/roadmap-correcteur/token` (mode 600, 32 octets en hexadécimal).
- Origines CORS : `http://localhost:5173` et `http://localhost:4173`, plus chaque `--origin <url>`.
- Valeurs par test :
  - CPU 5 s ;
  - horloge 10 s ;
  - `MemoryMax=256M` et `MemorySwapMax=0` ;
  - `TasksMax=64` ;
  - fichier 10 Mo (`prlimit --fsize`) ;
  - sortie capturée 64 Ko.
- Valeurs par soumission : 200 Ko, 20 fichiers au plus, noms qui correspondent à `/^[A-Za-z0-9_.-]{1,64}$/`.

### Textes et interface
- Tous les textes visibles sont en français.
- Le design reste celui de `src/styles/design-2027.css` et des composants `src/ui/*`. Pas de nouvelle direction graphique.
- Aucune nouvelle dépendance npm.

### Statuts
- Statuts de compétence : `NON_EVALUEE`, `EN_APPRENTISSAGE`, `EN_PRATIQUE`, `A_CONSOLIDER`, `MAITRISEE`.
- Libellés : Non évaluée, En apprentissage, En pratique, À consolider, Maîtrisée.

## Review Focus

1. **Sortie avec ou sans saut de ligne final, ou fins de ligne `\r\n`.**
   - Attendu : la comparaison stdout normalise `\r\n` en `\n` et ignore **un seul** `\n` final, rien d'autre.
   - Test dans Task 5 : `compare normalise CRLF et un seul saut final`.
2. **Le correcteur est arrêté ou le jeton est faux au moment de soumettre.**
   - Attendu : un run `ERREUR_MOTEUR` avec le message « Correcteur injoignable » ou « Jeton refusé ». Ni note, ni tentative consommée.
   - Test dans Task 7.
3. **Une soumission vide, ou un fichier attendu manquant ou mal nommé.**
   - Attendu : `SOUMISSION_INVALIDE`, avec la liste des fichiers manquants. Rien n'est envoyé au correcteur.
   - Test dans Task 7.
4. **Le programme imprime énormément (boucle `printf`).**
   - Attendu : la sortie est tronquée à 64 Ko, le test est en FAIL avec le diagnostic « sortie tronquée », et le correcteur ne gonfle pas en mémoire.
   - Test dans Task 4.
5. **On ferme l'onglet pendant une exécution.**
   - Attendu : au démarrage suivant, le run `EN_COURS` devient `ERREUR_MOTEUR` avec la raison « interrompue ». Il n'est pas compté.
   - Test dans Task 8.

---

## Structure des fichiers

```
correcteur/
  server.mjs          HTTP : jeton, CORS, /sante, /executer, file d'attente, limites de soumission
  sandbox.mjs         runSandboxed(), selfTest() — bwrap + systemd-run + prlimit + minuteur
  compare.mjs         compareStdout(), compareRows()
  recipes/c.mjs       compile + tests (+ valgrind)
  recipes/python.mjs  harness par test
  recipes/sql.mjs     appelle sql_runner.py par test
  recipes/sql_runner.py
  *.test.mjs          tests d'intégration réels (vitest.correcteur.config.ts)
vitest.correcteur.config.ts
src/engine/
  types.ts            contrat commun (types ci-dessous)
  scoring.ts          scoreRun()
  validator.ts        computeCompetencyStatus()
  hash.ts             contentHash()
  cstyle.ts           checkCStyle() — norme partielle, statique
  evaluators/theory.ts
  evaluators/runner.ts   client HTTP du correcteur
  orchestrator.ts     evaluate()
src/domain/types.ts   (modif) entités Dexie des nouvelles tables + champs Settings/Task
src/db/db.ts          (modif) version(2)
src/db/repo/evaluation.ts
src/evaluation/content/…   compétences, politiques, épreuves, harness, solutions de référence
src/evaluation/seedEvaluation.ts
src/pages/evaluations/…    bibliothèque, épreuve, rapport, historique, profil
```

---

### Task 1 : Types du noyau, empreinte et notation

**Files :**
- Create : `src/engine/types.ts`, `src/engine/hash.ts`, `src/engine/scoring.ts`
- Test : `src/engine/scoring.test.ts`, `src/engine/hash.test.ts`

**Interfaces :**
- Produces (`src/engine/types.ts`) :

```ts
export type AssessmentKind = 'c' | 'python' | 'sql' | 'theorie'
export type TestStatus = 'PASS' | 'FAIL' | 'ERROR' | 'TIMEOUT' | 'SKIPPED' | 'NOT_APPLICABLE'
export type RunStatus = 'EN_COURS' | 'REUSSIE' | 'ECHOUEE' | 'SOUMISSION_INVALIDE' | 'ERREUR_MOTEUR'
export type CompetencyStatus = 'NON_EVALUEE' | 'EN_APPRENTISSAGE' | 'EN_PRATIQUE' | 'A_CONSOLIDER' | 'MAITRISEE'
export const COMPETENCY_STATUS_LABELS: Record<CompetencyStatus, string>
export const TEST_STATUS_LABELS: Record<TestStatus, string>   // Réussi, Échoué, Erreur, Temps dépassé, Non exécuté, Non applicable

export interface RubricCategory { id: string; label: string; points: number }
interface TestBase { id: string; label: string; description: string; categoryId: string; weight: number; critical: boolean; public: boolean }
export interface ExecTest extends TestBase { argv: string[]; stdin: string; expectStdout: string | null; expectExit: number; memcheck: boolean }
export type SqlCheck = { columns: string[]; rows: (string | number | null)[][]; ordered: boolean; query: string | null } // query null = résultat de la requête soumise ; sinon requête de contrôle exécutée après
export interface SqlTest extends TestBase { setupSql: string; check: SqlCheck }
export type TheoryAnswer =
  | { type: 'choix'; options: string[]; correct: number[] }     // ensemble exact ; un seul élément = choix unique
  | { type: 'texte'; accepted: string[] }
  | { type: 'ip'; value: string }
  | { type: 'nombre'; value: number }
export interface TheoryTest extends TestBase { prompt: string; answer: TheoryAnswer }
export type TestCase = ExecTest | SqlTest | TheoryTest

export type Recipe =
  | { kind: 'c'; cflags: string[]; support: SubmittedFile[]; style: boolean }
  | { kind: 'python'; support: SubmittedFile[] }
  | { kind: 'sql'; schemaSql: string }
  | { kind: 'theorie' }

export interface SubmittedFile { name: string; content: string }
export type SubmissionPayload = { files: SubmittedFile[] } | { answers: Record<string, string | number[]> }

export interface VersionContent {
  subject: string; objectives: string[]; instructions: string
  allowedResources: string[]; forbiddenResources: string[]
  expectedFiles: string[]            // vide pour la théorie
  estimatedMinutes: number; maxMinutes: number | null
  rubric: RubricCategory[]; threshold: number
  tests: TestCase[]; recipe: Recipe
}

export interface TestResult {
  testId: string; label: string; description: string; categoryId: string; weight: number; critical: boolean
  status: TestStatus; expected: string | null; obtained: string | null
  comment: string; durationMs: number; diagnostic: string | null
}
export interface EngineError { code: 'correcteur-injoignable' | 'jeton-refuse' | 'isolation-indisponible' | 'recette-invalide' | 'interne' | 'interrompue'; message: string }

export interface CategoryScore { id: string; label: string; points: number; earnedCenti: number; applicable: boolean }
export interface ScoreOutcome {
  rawCenti: number          // somme centièmes, ramenée sur 100 points applicables
  final: number             // entier 0–100
  passed: boolean
  eliminatory: { testId: string; label: string; status: TestStatus }[]
  categories: CategoryScore[]
  counts: Record<TestStatus, number>
}
export interface Evaluator {
  kind: AssessmentKind
  checkSubmission(content: VersionContent, payload: SubmissionPayload): string[]   // problèmes, en français ; [] = OK
  evaluate(content: VersionContent, payload: SubmissionPayload, signal?: AbortSignal):
    Promise<{ ok: true; results: TestResult[]; tools: Record<string, string> } | { ok: false; error: EngineError }>
}
```

- Produces : `contentHash(value: unknown): Promise<string>` (`hash.ts`), à partir du JSON canonique avec les clés triées récursivement.
- Produces : `scoreRun(content: VersionContent, results: TestResult[]): ScoreOutcome` (`scoring.ts`).

**Algorithme de `scoreRun`** (à suivre exactement) :
- Pour chaque catégorie :
  - `tot` = somme des poids de ses tests dont le statut ≠ `NOT_APPLICABLE` ;
  - si `tot = 0`, la catégorie est `applicable: false` et vaut 0 ;
  - sinon `earnedCenti = Math.floor(points * 100 * passW / tot)`, où `passW` = somme des poids des tests `PASS`.
- `applicablePoints` = somme des `points` des catégories applicables.
  - Si `applicablePoints` vaut 0 : `rawCenti = 0`.
  - Sinon : `rawCenti = Math.floor(Σ earnedCenti * 100 / applicablePoints)`.
- `final = Math.floor((rawCenti + 50) / 100)`.
- `eliminatory` = tests `critical` dont le statut n'est pas `PASS` ni `NOT_APPLICABLE`.
- `passed = eliminatory.length === 0 && final >= threshold`.
- Lève une erreur si la somme des points du barème ≠ 100, ou si un test pointe vers une catégorie inconnue.

- [ ] **Step 1 : Écrire les tests qui échouent** (`scoring.test.ts`). Barème C du spec : fonc 40, limites 20, erreurs 15, norme 15, robustesse 10.
  - `tout PASS → final 100, passed` ;
  - `fonc 2/4 poids PASS, reste PASS → rawCenti 8000, final 80` ;
  - `1/3 PASS dans une catégorie de 40 points → earnedCenti 1333` (plancher) ;
  - `critique FAIL avec note 82 → passed false, eliminatory contient le test` ;
  - `catégorie norme tout NOT_APPLICABLE → ramené sur 85 points` (fonc tout PASS, limites tout FAIL, erreurs et robustesse PASS → `rawCenti = Math.floor(6500*100/85) = 7647`, final 76) ;
  - `SKIPPED, TIMEOUT et ERROR valent 0` ;
  - `barème ≠ 100 → throw` ;
  - `seuil 80 et note 79.5 → final 80` : construire un rawCenti de 7950 et vérifier que l'arrondi donne 80 ;
  - `mêmes entrées → même sortie` (deux appels, deep equal).
- [ ] **Step 2 : `hash.test.ts`** : même objet avec des clés dans un autre ordre → même empreinte ; une valeur différente → empreinte différente ; longueur 64.
- [ ] **Step 3 :** `npx vitest run src/engine` doit ÉCHOUER (modules absents).
- [ ] **Step 4 :** implémenter `types.ts`, `hash.ts` et `scoring.ts`.
- [ ] **Step 5 :** `npx vitest run src/engine` doit PASSER.
- [ ] **Step 6 :** commit `moteur : types, empreinte et notation déterministe`.

### Task 2 : Validateur de compétences

**Files :** Create `src/engine/validator.ts` · Test `src/engine/validator.test.ts`

**Interfaces :**
- Consumes : `CompetencyStatus` (Task 1).
- Produces :

```ts
export interface PolicyRules {
  requiredAssessmentIds: string[]; minScorePerAssessment: number; minPassedCount: number
  minAverage: number | null; requireTransfer: boolean; validityDays: number | null
}
export interface RunFact { assessmentId: string; status: 'REUSSIE' | 'ECHOUEE'; final: number; finishedAt: string; transfer: boolean }
export interface StatusInput { rules: PolicyRules; runs: RunFact[]; moduleStarted: boolean; everMastered: boolean; now: string }
export interface StatusOutcome { status: CompetencyStatus; unmet: string[]; reason: string }
export function computeCompetencyStatus(input: StatusInput): StatusOutcome
```

- L'appelant (Task 8) ne passe que les runs `REUSSIE` et `ECHOUEE`. Les erreurs moteur et les soumissions invalides n'arrivent jamais ici.
- **Règles**, appliquées dans l'ordre de la spec §7 :
  - Une réussite valide est un run `REUSSIE`, avec `final ≥ minScorePerAssessment`, et `finishedAt` dans les `validityDays` avant `now` (null = toujours valide).
  - **MAITRISEE** si toutes ces conditions tiennent :
    - chaque épreuve requise a une réussite valide ;
    - le nombre d'épreuves distinctes avec réussite valide est ≥ `minPassedCount` ;
    - la moyenne des meilleures notes des épreuves requises est ≥ `minAverage` (si non null) ;
    - si `requireTransfer`, au moins une réussite valide porte `transfer`.
  - **A_CONSOLIDER** si `everMastered` est vrai et la compétence n'est pas maîtrisée, ou si une épreuve requise a ses 2 derniers runs (par `finishedAt`) en `ECHOUEE`.
  - **EN_PRATIQUE** si au moins une épreuve requise a une réussite valide.
  - **EN_APPRENTISSAGE** s'il y a au moins un run, ou si `moduleStarted` est vrai.
  - **NON_EVALUEE** sinon.
- `unmet` liste en français chaque condition non remplie. Exemple : `« Mémoire en C » : aucune réussite ≥ 80`.

- [ ] **Step 1 : Tests**
  - `aucun run → NON_EVALUEE` ;
  - `module commencé sans run → EN_APPRENTISSAGE` ;
  - `un échec → EN_APPRENTISSAGE` ;
  - `une requise réussie sur deux → EN_PRATIQUE, unmet de longueur 1` ;
  - `toutes réussies ≥ seuil → MAITRISEE, unmet vide` ;
  - `réussite à 78 avec minScore 80 → pas comptée` ;
  - `moyenne insuffisante → pas MAITRISEE` ;
  - `requireTransfer sans transfert → pas MAITRISEE` ;
  - `deux derniers runs ECHOUEE sur une requise → A_CONSOLIDER` (même si une autre est réussie) ;
  - `échec puis réussite → pas A_CONSOLIDER` ;
  - `everMastered et validité dépassée → A_CONSOLIDER` ;
  - `réussite hors validité ignorée` ;
  - `politique sans épreuve requise et minPassedCount 0 → jamais MAITRISEE` : garde-fou, `unmet` contient « Politique sans épreuve ».
- [ ] **Step 2 :** le test échoue · **Step 3 :** implémenter · **Step 4 :** `npx vitest run src/engine/validator.test.ts` passe · **Step 5 :** commit `moteur : validateur de compétences`.

### Task 3 : Évaluateur Théorie et norme C partielle

**Files :**
- Create : `src/engine/evaluators/theory.ts`, `src/engine/cstyle.ts`
- Test : `src/engine/evaluators/theory.test.ts`, `src/engine/cstyle.test.ts`

**Interfaces :**
- Produces : `theoryEvaluator: Evaluator` (kind `'theorie'`), `normalizeText(s: string): string`, `canonicalIp(s: string): string | null`.
- Produces : `checkCStyle(files: SubmittedFile[]): { rule: string; label: string; violations: string[] }[]`.

**Théorie :**
- `payload` = `{ answers }`, indexé par `test.id`.
  - Pour `choix`, la valeur est un `number[]`, comparée comme ensemble exact.
  - Pour `texte`, la réponse passe par `normalizeText` (trim, espaces multiples réduits à un, minuscules), puis elle est cherchée parmi `accepted` normalisés.
  - Pour `ip`, on compare les formes canoniques : quatre octets 0–255 sans zéros de tête, ou la notation `a.b.c.d/n` dont le préfixe est conservé. Une IP invalide donne FAIL.
  - Pour `nombre`, l'égalité stricte s'applique après `Number(trim)` ; une valeur NaN donne FAIL.
- Une réponse absente donne FAIL, avec le commentaire « Sans réponse ».
- `checkSubmission` renvoie `[« Aucune réponse »]` si aucune réponse n'est fournie.
- `expected` vaut `null` pour les tests `public: false`. Le rapport n'affiche jamais une clé de réponse cachée ; il montre la réponse obtenue.
- `evaluate` ne fait aucun appel réseau. `tools` vaut `{ moteur: 'theorie-1' }`.

**cstyle**, appliqué aux fichiers `.c` et `.h`. Les règles, dans cet ordre :
- `C-F3` : ligne > 80 colonnes ;
- `C-F4` : corps de fonction > 20 lignes ;
- `C-F5` : plus de 4 paramètres ;
- `C-O3` : plus de 5 fonctions par fichier `.c` ;
- `C-L3` : espace en fin de ligne.

Le libellé de chaque règle se termine par « (norme partielle) ». La détection de fonction est heuristique : une ligne de signature en colonne 0 terminée par `)`, puis `{` en colonne 0.

- [ ] **Step 1 : Tests théorie**
  - QCM multiple correct ou incorrect ;
  - texte `"  Couche  Transport "` accepté pour `["couche transport"]` ;
  - IP `192.168.001.1` → FAIL (forme non canonique refusée) ;
  - IP `192.168.1.0/26` correcte ;
  - nombre `"62"` vs 62 → PASS ;
  - réponse absente → FAIL « Sans réponse » ;
  - `expected` est null pour un test caché.
- [ ] **Step 2 : Tests cstyle** : une fonction de 21 lignes donne une violation `C-F4` ; 5 paramètres donnent `C-F5` ; un fichier propre donne 0 violation partout.
- [ ] **Step 3–4 :** échec, implémentation, puis `npx vitest run src/engine` passe.
- [ ] **Step 5 :** commit `moteur : évaluateur théorie et norme C partielle`.

### Task 4 : Correcteur — isolation (sandbox) et tests de sécurité

**Files :**
- Create : `correcteur/sandbox.mjs`, `correcteur/sandbox.test.mjs`, `vitest.correcteur.config.ts`
- Modify : `package.json` (scripts `"correcteur": "node correcteur/server.mjs"` et `"test:correcteur": "vitest run --config vitest.correcteur.config.ts"`)
- `vitest.config.ts` : la section `test.exclude` ajoute `correcteur/**` et `**/*.correcteur.test.ts`, en gardant les exclusions par défaut de Vitest.

**Interfaces :**
- Produces :

```js
// sandbox.mjs
export async function runSandboxed({ workdir, argv, stdin = '', cpuSeconds = 5, wallMs = 10000, memoryMax = '256M', tasksMax = 64, fsizeBytes = 10485760, outputLimit = 65536, readOnlyWorkdir = false })
  // → { exitCode: number|null, signal: string|null, stdout: string, stderr: string, timedOut: boolean, truncated: boolean, durationMs: number }
export async function selfTest() // → { isolation: boolean, details: string[] }
export async function withTempDir(fn) // mkdtemp sous os.tmpdir() préfixe 'roadmap-run-', rm -rf garanti (finally)
export const HAS_SANDBOX // Promise<boolean> : bwrap et systemd-run présents et selfTest().isolation
```

**Commande** (dans cet ordre) :
- `systemd-run --user --scope -q --collect -p TasksMax=<n> -p MemoryMax=<m> -p MemorySwapMax=0`
- puis `prlimit --cpu=<s> --fsize=<b> --core=0 --`
- puis `bwrap` avec ces options :
  - `--unshare-all --die-with-parent --new-session --clearenv` ;
  - `--setenv PATH /usr/bin:/bin --setenv HOME /work --setenv LANG C.UTF-8` ;
  - `--ro-bind /usr /usr --symlink usr/lib /lib --symlink usr/lib64 /lib64 --symlink usr/bin /bin` ;
  - `--proc /proc --dev /dev --tmpfs /tmp` ;
  - `--bind <workdir> /work` (ou `--ro-bind` si `readOnlyWorkdir`) ;
  - `--chdir /work`.
- `spawn` avec `detached: true`. Au dépassement de `wallMs`, `process.kill(-pid, 'SIGKILL')` puis `timedOut: true`.
- stdout et stderr sont accumulés jusqu'à `outputLimit` octets chacun ; l'excédent est jeté, avec `truncated: true`.

**`selfTest`** compile, puis lance dans la sandbox un petit script Python qui vérifie trois choses :
- (a) une connexion TCP vers `1.1.1.1:53` échoue ;
- (b) le chemin réel `$HOME` de l'hôte n'existe pas ;
- (c) `/etc/passwd` est absent.

`isolation` est vrai seulement si les trois sont vrais **et** si un `echo ok` sort bien « ok ».

**Tests** (`describe.skipIf(!(await HAS_SANDBOX))`) :
- quand la sandbox est absente, le test écrit `console.warn('[correcteur] bubblewrap indisponible : tests d'isolation IGNORÉS')`.
- Chaque test lance un vrai programme :
  - `selfTest isolation true` ;
  - `réseau coupé` : Python `socket.create_connection(('1.1.1.1',53),1)` lève une erreur, code ≠ 0 ;
  - `HOME hôte illisible` : `open('<os.homedir()>/.bashrc')` échoue ;
  - `jeton illisible` : `~/.config/roadmap-correcteur/token` est inaccessible ;
  - `écriture hors /work impossible` : écrire `/usr/x` échoue, alors qu'écrire `/work/ok` réussit ;
  - `environnement vidé` : `env` ne contient que PATH, HOME et LANG (plus PWD) ;
  - `fork bomb contenue` : `sh -c ':(){ :|:& };:'` se termine en moins de `wallMs + 2000` ms, et l'hôte reste réactif (`echo` relancé ensuite fonctionne) ;
  - `mémoire contenue` : Python `bytearray(512*1024*1024)` donne un exit ≠ 0 ;
  - `fichier géant coupé` : `head -c 20M /dev/zero > big` échoue, et la taille de big est ≤ 10 Mo ;
  - `boucle infinie → timedOut` : durée < `wallMs + 1500`, aucun processus `roadmap-run` restant (`pgrep -f` vide) ;
  - `CPU limité` : une boucle CPU avec `cpuSeconds: 1` et `wallMs: 10000` se termine par un signal en moins de 3 s ;
  - `sortie énorme tronquée` (Review Focus 4) : `yes` donne `truncated: true` et une longueur de stdout ≤ 65536 ;
  - `répertoire temporaire supprimé` : après `withTempDir`, le chemin n'existe plus, y compris quand `fn` lève une erreur.

**Steps :**
- [ ] **Step 1 :** écrire `vitest.correcteur.config.ts` (environnement `node`, `include: ['correcteur/**/*.test.mjs', 'src/**/*.correcteur.test.ts']`, `testTimeout: 60000`, même alias `@`), puis les tests.
- [ ] **Step 2 :** `npm run test:correcteur` doit échouer (module absent).
- [ ] **Step 3 :** implémenter `sandbox.mjs`.
- [ ] **Step 4 :** `npm run test:correcteur` passe, avec 13 tests exécutés et **aucun ignoré** sur ce PC ; `npm test` passe toujours.
- [ ] **Step 5 :** commit `correcteur : isolation bubblewrap et tests de sécurité`.

### Task 5 : Correcteur — recettes C, Python, SQL et comparaison

**Files :**
- Create : `correcteur/compare.mjs`, `correcteur/recipes/{c,python,sql}.mjs`, `correcteur/recipes/sql_runner.py`
- Test : `correcteur/recipes.test.mjs`, `correcteur/compare.test.mjs`

**Interfaces :**
- Consumes : `runSandboxed` et `withTempDir` (Task 4).
- Produces :

```js
// compare.mjs
export function normalizeOut(s) // \r\n→\n, retire UN seul \n final
export function compareStdout(expected, obtained) // → boolean (sur normalizeOut)
export function compareRows(check, got /* {columns, rows} */) // → { ok: boolean, detail: string } ; non ordonné = tri par JSON.stringify de chaque ligne ; nombres comparés strictement
// recipes/*.mjs — même signature
export async function runRecipe(request) // request = { recipe, files, tests } (cf. Task 6) → { compile: { ok: boolean, diagnostic: string } | null, results: RawResult[] }
// RawResult = { testId, status: 'PASS'|'FAIL'|'ERROR'|'TIMEOUT'|'SKIPPED', obtained: string|null, durationMs, diagnostic: string|null }
```

**C** :
- Copier `files` puis `recipe.support` (le harness contient `main`) dans le répertoire temporaire.
- Compiler **dans la sandbox** : `gcc <cflags> -o prog *.c` (CPU 10 s, horloge 20 s).
- En cas d'échec, tous les tests sont `SKIPPED` avec le diagnostic gcc (tronqué à 4 Ko). Une erreur de liaison `multiple definition of 'main'` reçoit le diagnostic « Ton fichier ne doit pas contenir de main ».
- Par test, `./prog <argv…>` avec `stdin` :
  - `timedOut` donne `TIMEOUT` ;
  - une fin par signal, ou un exit ≥ 128, donne `ERROR` avec le diagnostic « Plantage (SIGSEGV) » ou équivalent ;
  - sinon, si `expectStdout` n'est pas null et diffère, ou si l'exit diffère, on obtient `FAIL` ;
  - sinon `PASS`.
- Si `memcheck` vaut true, après un PASS on relance sous `valgrind --leak-check=full --errors-for-leak-kinds=definite,indirect --error-exitcode=99 -q ./prog …` (`wallMs` 30 s, `MemoryMax` 512M). Un exit 99 donne `FAIL` avec le diagnostic « Fuite ou erreur mémoire » et les 2 premières lignes de valgrind.

**Python** :
- `python3 -I -B harness.py <argv…>`. Le harness importe le module de l'utilisateur depuis `/work` ; `sys.path` est ajusté par le harness lui-même.
- Mêmes règles de statut. Une exception non capturée (exit 1 avec `Traceback` dans stderr) donne `ERROR` avec la dernière ligne du traceback.

**SQL** :
- Pour chaque test : `python3 -I -B sql_runner.py` (sandbox), qui reçoit sur stdin le JSON `{schemaSql, setupSql, userSql, checkQuery}`.
- Le script ouvre `sqlite3.connect(':memory:')`, exécute `schemaSql` puis `setupSql` par `executescript`, puis `userSql` par `executescript` si `checkQuery` est présent, sinon par `execute` pour récupérer le résultat. Il exécute ensuite `checkQuery` s'il y en a un.
- Il imprime le JSON `{columns, rows}`, ou `{error}`.
- Une erreur SQL de l'utilisateur donne `ERROR` avec le message sqlite. Sinon `compareRows`.

**Tests** :
- `compare.test.mjs` (purs, toujours exécutés) :
  - `compare normalise CRLF et un seul saut final` (Review Focus 1) : `"a\r\nb\n"` = `"a\nb"`, mais `"a\n\n"` ≠ `"a"` ;
  - `lignes non ordonnées égales` ;
  - `colonnes différentes → ok false`.
- `recipes.test.mjs` (`skipIf` comme Task 4) :
  - C :
    - `my_strlen correct → tous PASS` ;
    - `my_strlen qui compte un de trop → FAIL` ;
    - `chaîne vide ratée → FAIL sur le test vide seulement` ;
    - `erreur de compilation → SKIPPED et diagnostic` ;
    - `segfault → ERROR « Plantage »` ;
    - `boucle infinie → TIMEOUT` ;
    - `main dans le fichier utilisateur → diagnostic dédié` ;
    - `strdup sans free → FAIL mémoire` ;
    - `strdup correct → PASS mémoire`.
  - Python : `correct → PASS`, `exception → ERROR`, `mauvais retour → FAIL`.
  - SQL :
    - `SELECT correct → PASS` ;
    - `ordre différent mais ordered false → PASS` ;
    - `ordered true → FAIL` ;
    - `faute de syntaxe → ERROR` ;
    - `UPDATE vérifié par checkQuery → PASS`.
  - Les harness et les solutions de ces tests sont des fixtures dans `correcteur/fixtures/`.

**Steps :**
- [ ] **Step 1–2 :** écrire les tests, constater l'échec.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** `npm run test:correcteur` passe, sans test ignoré.
- [ ] **Step 5 :** commit `correcteur : recettes C, Python, SQL`.

### Task 6 : Correcteur — serveur HTTP

**Files :** Create `correcteur/server.mjs`, `correcteur/server.test.mjs`, `correcteur/README.md`

**Interfaces :**
- Produces :
  - `export function createServer({ token, origins, isolation, tools })`, qui renvoie un `http.Server` (on écoute avec `listen(port, '127.0.0.1')`) ;
  - `export function loadOrCreateToken(dir = ~/.config/roadmap-correcteur)` ;
  - un `main` exécuté seulement si le fichier est lancé directement. Il parse `--port` (7357 par défaut) et `--origin` (répétable), lance `selfTest`, imprime l'état de l'isolation et le jeton, puis écoute.
- **Protocole** (consommé par Task 7) :
  - `OPTIONS *` : CORS uniquement pour les origines autorisées. Il ajoute `Access-Control-Allow-Private-Network: true`, `Allow-Headers: authorization, content-type` et `Allow-Methods: GET, POST`.
  - `GET /sante`, avec jeton : renvoie `200 { correcteur: '1.0.0', isolation: boolean, details: string[], outils: { gcc, python3, sqlite, valgrind } }`. Les versions sont lues une fois au démarrage, par `--version` hors sandbox, sur des binaires système fixes.
  - `POST /executer`, avec jeton : le corps est `{ recipe: Recipe, files: SubmittedFile[], tests: (ExecTest|SqlTest)[] }`.
  - Les champs non utiles au correcteur (libellés, poids…) sont tolérés et ignorés.
- **Réponses de `/executer` :**

| Code | Corps |
|---|---|
| 200 | `{ correcteur, outils, compile, resultats: RawResult[] }` |
| 400 | `{ erreur: 'soumission-invalide', message }` : taille > 200 Ko, plus de 20 fichiers, nom invalide, JSON invalide ou corps > 1 Mo |
| 401 | `{ erreur: 'jeton-refuse' }` |
| 403 | origine non autorisée |
| 503 | `{ erreur: 'isolation-indisponible' }` |
| 500 | `{ erreur: 'interne', message }` |

- **File d'attente :** une seule exécution à la fois, via une promesse chaînée.
- La comparaison du jeton est à temps constant (`crypto.timingSafeEqual`).

**Tests** (le serveur écoute sur le port 0, et l'isolation est passée en paramètre) :
- toujours exécutés :
  - `sans jeton → 401` ;
  - `mauvais jeton → 401` ;
  - `origine inconnue → pas d'en-tête CORS, 403` ;
  - `préflight origine autorisée → en-tête Private-Network` ;
  - `isolation false → 503 sur /executer` ;
  - `nom de fichier "../x" → 400` ;
  - `soumission 300 Ko → 400` ;
  - `/sante renvoie isolation` ;
  - `jeton créé avec mode 600 et réutilisé au 2e appel`.
- avec `skipIf` sandbox :
  - `exécution C de bout en bout via HTTP → 200, résultats` ;
  - `deux requêtes simultanées → traitées l'une après l'autre` : les intervalles de temps ne se chevauchent pas.
- `README.md` contient : lancer, coller le jeton, `--origin`, la limite Safari, et ce qui est isolé (en français).

**Steps :**
- [ ] **Steps :** tests → échec → implémentation → `npm run test:correcteur` passe → commit `correcteur : serveur HTTP à jeton`.

### Task 7 : Client du correcteur et orchestrateur

**Files :**
- Create : `src/engine/evaluators/runner.ts`, `src/engine/orchestrator.ts`
- Test : `src/engine/evaluators/runner.test.ts`, `src/engine/orchestrator.test.ts`

**Interfaces :**
- Consumes : tout Task 1, `theoryEvaluator` et `checkCStyle` (Task 3), et le protocole de Task 6.
- Produces :

```ts
export interface RunnerConfig { url: string; token: string | null; fetchImpl?: typeof fetch }
export function createRunnerEvaluator(kind: 'c' | 'python' | 'sql', cfg: RunnerConfig): Evaluator
export async function pingRunner(cfg: RunnerConfig): Promise<{ ok: true; isolation: boolean; correcteur: string; outils: Record<string,string> } | { ok: false; error: EngineError }>
export type Stage = 'verification' | 'envoi' | 'execution' | 'notation'
export type EvaluationOutcome =
  | { kind: 'invalide'; problems: string[] }
  | { kind: 'erreur-moteur'; error: EngineError }
  | { kind: 'evaluee'; results: TestResult[]; score: ScoreOutcome; tools: Record<string, string> }
export async function evaluate(content: VersionContent, payload: SubmissionPayload, evaluators: Record<AssessmentKind, Evaluator>, onStage?: (s: Stage) => void, signal?: AbortSignal): Promise<EvaluationOutcome>
```

**Client du correcteur :**
- `checkSubmission` des langages, pour chaque nom de `expectedFiles` :
  - fichier présent ;
  - contenu non vide après trim ;
  - aucun fichier en trop dont le nom est invalide.
  - Le message pour un fichier absent est « Fichier manquant : my_strlen.c » (Review Focus 3).
- Correspondance des erreurs :
  - `fetch` rejeté → `correcteur-injoignable`, avec le message « Correcteur injoignable : lance `npm run correcteur` sur ton PC. » ;
  - 401 → `jeton-refuse` ;
  - 503 → `isolation-indisponible` ;
  - autres codes ou JSON inattendu → `interne` ;
  - un `token` null → `jeton-refuse`, sans aucun appel réseau.
- Un 400 `soumission-invalide` du correcteur est remonté comme problème de soumission (`EvaluationOutcome` `invalide`), et non comme erreur moteur.
- Construction de `TestResult` :
  - fusion des métadonnées du test (libellé, poids, `critical`) et du `RawResult` ;
  - `expected` vaut `null` si `public: false` ;
  - un test absent de la réponse du correcteur donne `ERROR` + `interne`. **Toute la réponse devient alors une erreur moteur** : l'app n'invente jamais de statut.
- Pour C avec `recipe.style`, `checkCStyle` produit des résultats dans la catégorie `norme`, à raison d'un test par règle : `PASS` sans violation, sinon `FAIL` avec les violations en diagnostic. Ces tests sont déclarés dans `tests` avec `id: 'style:<règle>'`. Le correcteur les ignore ; seul le client les remplit.

**Orchestrateur :** il enchaîne `checkSubmission`, puis `evaluate`, puis `scoreRun`.

**Tests** (avec un `fetchImpl` factice, sans réseau) :
- runner :
  - `fetch rejeté → erreur correcteur-injoignable` ;
  - `401 → jeton-refuse` ;
  - `token null → jeton-refuse sans fetch` (espion) ;
  - `réponse sans un des tests → erreur moteur, aucune note` ;
  - `test caché → expected null` ;
  - `fichier manquant → problème « Fichier manquant : x.c »`.
- orchestrateur :
  - `invalide ne déclenche pas evaluate` (espion) ;
  - `erreur moteur → kind erreur-moteur, pas de score` ;
  - `étapes émises dans l'ordre verification, envoi, execution, notation`.

**Steps :**
- [ ] **Steps :** tests → échec → implémentation → `npx vitest run src/engine` passe → commit `moteur : client du correcteur et orchestrateur`.

### Task 8 : Données (Dexie v2), dépôt d'évaluation et persistance

**Files :**
- Modify :
  - `src/domain/types.ts` : nouvelles entités ; `Settings` gagne `correcteurUrl: string` et `correcteurToken: string | null` ; `Task` gagne `assessmentId: string | null`.
  - `src/db/db.ts` ;
  - `src/domain/defaults.ts` : défaut `correcteurUrl: 'http://127.0.0.1:7357'`, `correcteurToken: null` ;
  - `src/backup/schemas.ts` : `TABLE_NAMES` reçoit les 8 nouvelles tables, avec leurs schémas Zod. Settings et Task acceptent l'absence des nouveaux champs via `.optional()` puis une valeur par défaut, pour que les anciennes sauvegardes restent valides.
  - `src/backup/android.ts` : aucune nouvelle table remplie.
- Create : `src/db/repo/evaluation.ts`
- Test : `src/db/repo/evaluation.test.ts`, et l'extension de `src/backup/backup.test.ts`

**Interfaces :**
- Produces (dans `types.ts`, toutes avec `extends Base`) :

```ts
Competency { skillId: string; moduleId: string | null; title: string; description: string; objectives: string[]; subCompetencies: { code: string; label: string }[]; level: 1|2|3|4|5; policyId: string; sortOrder: number }
Assessment { competencyId: string; kind: AssessmentKind; title: string; currentVersionId: string; maxAttempts: number | null; prerequisiteAssessmentIds: string[]; transfer: boolean; sortOrder: number }
AssessmentVersion { assessmentId: string; number: number; content: VersionContent; contentHash: string }
Submission { assessmentId: string; versionId: string; payload: SubmissionPayload; startedAt: string; submittedAt: string }
EvaluationRun { submissionId: string; assessmentId: string; versionId: string; contentHash: string; status: RunStatus; results: TestResult[]; score: ScoreOutcome | null; problems: string[]; engineError: EngineError | null; tools: Record<string,string>; startedAt: string; finishedAt: string | null }
CompetencyPolicy { competencyId: string; version: number; rules: PolicyRules }
CompetencyEvidence { competencyId: string; runId: string; assessmentId: string; final: number; recordedAt: string }
CompetencyHistoryEntry { competencyId: string; from: CompetencyStatus | null; to: CompetencyStatus; reason: string; runId: string | null; policyVersion: number; at: string }
```

- Produces : `this.version(2).stores({...v1, competencies: 'id, skillId, moduleId', assessments: 'id, competencyId', assessmentVersions: 'id, assessmentId', submissions: 'id, assessmentId', evaluationRuns: 'id, assessmentId, submissionId, status', competencyPolicies: 'id, competencyId', competencyEvidence: 'id, competencyId, runId', competencyHistory: 'id, competencyId, at', tasks: <index v1 inchangé>, ...})`. Aucun `upgrade()` ne réécrit de ligne : les champs absents sont lus avec une valeur par défaut par le repo.
- Produces (`evaluation.ts`, chaque fonction avec `database = db` en dernier) :

```ts
export async function runAttempt(assessmentId: string, payload: SubmissionPayload, evaluators: Record<AssessmentKind, Evaluator>, opts?: { onStage?: (s: Stage) => void; now?: () => string }, database?): Promise<EvaluationRun>
export async function recoverInterruptedRuns(database?): Promise<number>     // EN_COURS → ERREUR_MOTEUR 'interrompue'
export async function attemptsUsed(assessmentId: string, database?): Promise<number>   // REUSSIE + ECHOUEE
export async function recomputeCompetency(competencyId: string, now: string, database?): Promise<CompetencyStatus>
export async function competencyStatus(competencyId: string, database?): Promise<{ status: CompetencyStatus; unmet: string[] }>  // dernière entrée d'historique, NON_EVALUEE par défaut ; unmet recalculé
export async function skillDemonstrated(skillId: string, database?): Promise<boolean>   // ≥1 compétence et toutes MAITRISEE
export function listAssessments / getAssessmentWithVersion / listRuns(assessmentId) / getRun(runId) / listCompetencies(skillId?) / getCorrecteurConfig / setCorrecteurConfig
```

**`runAttempt`, dans l'ordre :**
1. Avant toute écriture : si `maxAttempts` est atteint, lever `Error('Nombre maximal de tentatives atteint')` ; si une épreuve de `prerequisiteAssessmentIds` n'a aucun run `REUSSIE`, lever `Error('Prérequis non réussi : <titre>')`.
2. Écrire `Submission`.
3. Écrire un run `EN_COURS`.
4. Appeler `evaluate`.
5. `patch` le run :
   - statut `SOUMISSION_INVALIDE`, `ERREUR_MOTEUR`, ou `REUSSIE`/`ECHOUEE` selon `score.passed` ;
   - `finishedAt` renseigné.
6. Si le run est évalué, appeler `recomputeCompetency`.

**`recomputeCompetency` :**
- Construire les `RunFact` (runs `REUSSIE`/`ECHOUEE` non supprimés des épreuves de la compétence, avec `transfer` tiré de l'épreuve).
- `moduleStarted` : une leçon `seen` ou un exercice ≠ `A_FAIRE` dans `competency.moduleId`.
- `everMastered` : l'historique contient `to: MAITRISEE`.
- Appeler `computeCompetencyStatus`.
- Si le statut diffère de la dernière entrée, écrire une entrée d'historique, avec une raison en français et le `runId` déclencheur.
- Pour chaque run `REUSSIE` sans preuve, écrire une `CompetencyEvidence`.
- Tout se fait dans **une transaction**.

**Tests** (fake-indexeddb, avec un évaluateur factice injecté qui renvoie des résultats fixés) :
- `tentative réussie → run REUSSIE, submission figée, preuve écrite, historique NON_EVALUEE→EN_PRATIQUE` ;
- `erreur moteur → run ERREUR_MOTEUR, score null, attemptsUsed inchangé, aucun historique` ;
- `invalide → SOUMISSION_INVALIDE, problems rempli` ;
- `maxAttempts 1 atteint → throw, aucune écriture` ;
- `prérequis non réussi → throw, aucune écriture` ;
- `nouvelle tentative après correction → 2 runs, le premier inchangé` (deep equal avant/après) ;
- `recoverInterruptedRuns → EN_COURS devient ERREUR_MOTEUR 'interrompue'` (Review Focus 5) ;
- `persistance : fermer puis rouvrir la base (db.close(); createDb(même nom).open()) → runs, historique et preuves intacts` ;
- `skillDemonstrated false sans compétence` ;
- `export puis import d'une sauvegarde v1 sans nouvelles tables → valide` ;
- `export inclut evaluationRuns`.

**Steps :**
- [ ] **Steps :** tests → échec → implémentation → `npm test` passe en entier (les 198 tests existants restent verts) → commit `données : tables d'évaluation et dépôt`.

### Task 9 : Porte « Maîtrisé » branchée sur le moteur

**Files :**
- Modify : `src/db/repo/learning.ts` (`confirmLevel`), `src/domain/progress.ts`, `src/pages/roadmap/SkillDetail.tsx`, `src/pages/roadmap/Roadmap.test.tsx`
- Test : extension de `Roadmap.test.tsx`, et `src/db/repo/learning.test.ts` s'il existe, sinon le test du repo de Task 8.

**Interfaces :**
- Consumes : `skillDemonstrated(skillId, database)` (Task 8).
- Changes :
  - `confirmLevel(skillId, 'MAITRISE')` ne regarde plus les critères ; il exige `skillDemonstrated`, dans la même transaction, avec les tables d'évaluation incluses. L'erreur, levée avant toute écriture, est : « Maîtrisé exige que toutes les compétences évaluables de ce domaine soient démontrées par le moteur. »
  - Dans `suggestLevel`, la branche `canConfirmMastery → 'MAITRISE'` est retirée : la suggestion maximale devient `A_CONSOLIDER`. `canConfirmMastery` est supprimé s'il n'est plus utilisé ; ses tests sont mis à jour.

**SkillDetail :**
- Une section « Compétences évaluables » liste les compétences du domaine : titre, statut (libellé), conditions non remplies (`unmet`) et lien vers ses épreuves.
- Domaine sans compétence : « Aucune épreuve pour ce domaine pour l'instant : il ne peut pas encore être déclaré Maîtrisé. »
- Si `skill.level === 'MAITRISE'` et `!skillDemonstrated`, le badge affiche « Maîtrisé (non démontré) ».
- L'option Maîtrisé de `LevelConfirm` est désactivée tant que `!skillDemonstrated`.

**Tests :**
- `confirmLevel MAITRISE refusé même avec tous les critères cochés et prouvés` ;
- `accepté quand toutes les compétences du domaine sont MAITRISEE` (historique injecté) ;
- `les autres niveaux restent confirmables` ;
- `SkillDetail affiche « Maîtrisé (non démontré) »` ;
- `le domaine Docker affiche le message sans épreuve`.

**Steps :**
- [ ] **Steps :** tests → échec → implémentation → `npm test` passe → commit `roadmap : Maîtrisé passe par le moteur`.

### Task 10 : Contenu des épreuves et vérification par solutions de référence

**Files :**
- Create :
  - `src/evaluation/content/index.ts` : exporte `EVALUATION_CONTENT: { competencies, policies, assessments: { assessment, versions: VersionContent[] }[] }` ;
  - un dossier par épreuve, `src/evaluation/content/<id>/`. Chacun contient `index.ts`, avec le `VersionContent` et les harness importés en `?raw`, `support/*`, ainsi que `reference/correct/*` et `reference/faux/*`. Les références ne sont **importées que par les tests**.
  - `src/evaluation/seedEvaluation.ts` ;
  - `src/evaluation/content.correcteur.test.ts` ;
  - `src/evaluation/seedEvaluation.test.ts`.
- Modify : `src/App.tsx`. Après `seedIfEmpty`, appeler `seedEvaluationContent(db)` puis `recoverInterruptedRuns(db)`. Ces appels sont faits à chaque démarrage, dans le même chemin d'erreur que la préparation du parcours.

**Interfaces :**
- Produces : `seedEvaluationContent(database = db, now = new Date()): Promise<{ added: number }>`.
  - Les ids sont `seedId('eval:competency:<slug>')`, `seedId('eval:assessment:<slug>')`, `seedId('eval:version:<slug>:<n>')` et `seedId('eval:policy:<slug>:<v>')`.
  - Les lignes sont horodatées `SEED_EPOCH`, avec l'origine `'fourni'`.
  - N'ajoute que les ids absents, dans une transaction. `currentVersionId` pointe vers la version la plus haute.
  - `contentHash` est calculé au moment du seed.

**Contenu minimal** (spec §8). Les slugs sont fixés ainsi :

| Domaine | Compétence (slug) | Épreuves (slug, type) | Politique |
|---|---|---|---|
| A (C) | `c-chaines` « Manipuler des chaînes en C » | `c-strlen-strcpy` (c) | requise `c-strlen-strcpy`, min 80, minPassed 1 |
| A (C) | `c-memoire` « Gérer la mémoire en C » | `c-strdup` (c, critique mémoire), `c-liste-chainee` (c), `c-transfert-split` (c, transfer : découper une chaîne en tableau alloué) | requises les deux premières, min 80, requireTransfer, minPassed 3 |
| B (Python) | `py-bases` « Fonctions et structures » | `py-fonctions` (python), `py-exceptions` (python) | les deux, min 80 |
| B (Python) | `py-objet` « Classe simple » | `py-classe-compte` (python) | min 80 |
| D (SQL) | `sql-requetes` « Interroger une base » | `sql-select` (sql), `sql-jointures` (sql), `sql-agregations` (sql) | les trois, min 80 |
| G (Réseaux) | `reseau-fondamentaux` « Modèles et adressage » | `reseau-osi` (theorie), `reseau-subnetting` (theorie, réponses IP et nombre) | les deux, min 80 |
| J (Pro) | `anglais-technique` « Anglais technique écrit » | `anglais-grammaire-vocab` (theorie) | min 80 |

**Exigences pour chaque épreuve :**
- Un barème qui fait 100.
- Un seuil, 80 sauf justification écrite dans `subject`.
- Au moins 4 tests, dont au moins 1 caché.
- Pour C : catégories fonc, limites, erreurs, norme et robustesse, avec `style: true` et les `cflags` `['-std=c11','-Wall','-Wextra','-Werror']`. Les épreuves mémoire ont des tests `memcheck` `critical`.
- Les consignes donnent les prototypes et noms de fichiers exacts, par exemple `my_strlen.c` qui définit `int my_strlen(char const *str);`.
- Tous les textes sont en français, sauf le contenu de l'épreuve d'anglais.
- Tests et solutions sont écrits par l'implémenteur. Ce sont de vrais programmes : pas de faux attendus.

**Tests :**
- `content.correcteur.test.ts` (configuration correcteur, `skipIf` sandbox) :
  - les recettes sont appelées directement, comme le fait `/executer` ;
  - pour **chaque** épreuve non théorique, `reference/correct` → `scoreRun(...).passed === true` et note 100 ;
  - `reference/faux` → `passed === false` ;
  - chaque épreuve est un cas `it` séparé, nommé par son slug.
- Pour la théorie, dans `seedEvaluation.test.ts` (vitest normal) : des réponses correctes donnent 100 et `passed` ; des réponses fausses donnent `!passed`.
- `seedEvaluation.test.ts` vérifie aussi :
  - `seed deux fois → added 0 la 2e fois, rien réécrit (updatedAt identique)` ;
  - `chaque barème = 100, chaque épreuve a ≥1 test caché, chaque politique référence des épreuves existantes` ;
  - `contentHash stable entre deux seeds`.

**Steps :**
- [ ] **Steps :** tests → échec → contenu et seed → `npm test` et `npm run test:correcteur` passent, sans aucun ignoré → commit `contenu : premières épreuves C, Python, SQL et théorie`.

### Task 11 : Interface — bibliothèque, épreuve, exécution, rapport, historique

**Files :**
- Create : `src/pages/evaluations/{EvaluationsPage,AssessmentPage,RunReport,AttemptCompare,CodeEditor,TheoryForm,evaluators}.tsx` et leurs tests
- Modify :
  - `src/App.tsx` : routes `/evaluations`, `/evaluations/:assessmentId`, `/evaluations/rapport/:runId`, `/evaluations/comparer/:runA/:runB` ;
  - `src/shell/Sidebar.tsx` : un élément `{ to: '/evaluations', icon: ClipboardCheck }`, placé après `/roadmap` ;
  - `src/shell/routeTitles.ts` : `'/evaluations': 'Évaluations'`.

**Interfaces :**
- Consumes : `runAttempt`, `listAssessments`, `getAssessmentWithVersion`, `listRuns`, `getRun`, `getCorrecteurConfig`, `pingRunner`, `createRunnerEvaluator` et `theoryEvaluator`.
- Produces : `useEvaluators(): Record<AssessmentKind, Evaluator>` dans `evaluators.tsx`. Il est construit à partir de la configuration du correcteur. Les pages prennent les props optionnelles `database` et `evaluators` pour les tests.

**Comportement :**
- **Bibliothèque :**
  - Les épreuves sont groupées par domaine (code et titre du skill).
  - Badge « Disponible » pour la théorie. Pour les langages : « Disponible » si `pingRunner` est ok avec isolation, sinon « Correcteur requis ».
  - Les domaines C (Backend), E, F, H et I sont listés avec « Non disponible ».
  - Filtres `Segmented` : Toutes / À faire / Réussies / Échouées. Un `ERREUR_MOTEUR` ne compte ni comme réussi ni comme échoué.
- **Épreuve :**
  - Affiche sujet, objectifs, consignes, ressources autorisées et interdites, durée, barème (catégories et points) et seuil.
  - Liste les tests **publics** uniquement, suivis de « + N tests cachés ».
  - Langages : `CodeEditor`, un `textarea` monospace avec numéros de ligne et un onglet par `expectedFiles`, plus l'import de fichiers (`input type=file`, lu en texte). Théorie : `TheoryForm`.
  - Le bouton « Soumettre » est désactivé pendant l'exécution.
  - Les étapes réelles (`onStage`) s'affichent : « Vérification… / Envoi au correcteur… / Exécution des tests… / Calcul de la note… ». À la fin, on navigue vers le rapport.
  - Les tentatives restantes sont affichées si `maxAttempts` n'est pas null. Si un prérequis n'est pas réussi : « Prérequis : réussir <titre> », et Soumettre est désactivé.
  - Le brouillon est gardé dans `sessionStorage` par épreuve.
- **Rapport :**
  - En-tête : épreuve, compétence, date, durée et note `final/100`. Statut : Réussie, Échouée, Soumission invalide (avec les problèmes) ou « Erreur du moteur — cette tentative ne compte pas » (avec le message).
  - Motif d'échec, qui liste les éliminatoires par libellé de test.
  - Tableau par catégorie, puis par test : statut, attendu (si public), obtenu, commentaire, diagnostic dans un `<pre>` repliable, et durée.
  - Compteurs PASS, FAIL, SKIPPED…
  - Versions de l'épreuve (`number`, 8 premiers caractères de `contentHash`) et des outils.
  - « Points à revoir » : les catégories dont la note est inférieure à 100 %, chacune avec un lien vers les leçons du module de la compétence. Si une même catégorie est sous 100 % sur les 2 derniers runs évalués, on ajoute « Lacune récurrente : reprends les leçons du module ».
  - Statut de la compétence après l'évaluation.
- **Historique** (dans la page épreuve) :
  - Toutes les tentatives, de la plus récente à la plus ancienne, avec statut et note.
  - On coche deux tentatives pour ouvrir la comparaison : notes, statut par test côte à côte, tests passés de FAIL à PASS, et inversement.

**Tests** (React Testing Library, fake-indexeddb, évaluateurs factices) :
- `bibliothèque liste les 13 épreuves et « Non disponible » pour Docker` ;
- `tests cachés non affichés avant soumission` ;
- `soumission → étapes affichées → rapport avec la note calculée` ;
- `correcteur arrêté → rapport « ne compte pas », aucune note affichée` ;
- `fichier manquant → problème affiché, pas d'appel evaluate` ;
- `comparaison montre un test passé de FAIL à PASS` ;
- `onglet Évaluations présent dans la navigation`.

**Steps :**
- [ ] **Steps :** tests → échec → implémentation → `npm test` passe → commit `interface : onglet Évaluations`.

### Task 12 : Profil de compétences, Paramètres, vue d'ensemble et tâches

**Files :**
- Create : `src/pages/evaluations/CompetencyProfile.tsx` et son test ; `src/pages/settings/CorrecteurSection.tsx` et son test
- Modify :
  - `src/App.tsx` : route `/evaluations/competences` ;
  - `src/pages/settings/SettingsPage.tsx` ;
  - `src/pages/dashboard/Dashboard.tsx` ;
  - `src/pages/tasks/*` : formulaire et liste de tâches, pour le champ `assessmentId`.

**Comportement :**
- **Profil :**
  - Les compétences sont groupées par statut : Maîtrisées, En pratique, À consolider, En apprentissage, Non évaluées.
  - Par domaine : le nombre de compétences maîtrisées sur le total.
  - Les 5 dernières évaluations, hors erreurs moteur.
  - Chaque changement de statut de l'historique est daté.
  - Tout est calculé depuis la base ; si une liste est vide, `Empty` dit « Aucune » ; **aucun chiffre inventé**.
- **Paramètres → Correcteur :**
  - Champs adresse et jeton, avec un bouton « Enregistrer ».
  - « Tester la connexion » appelle `pingRunner` et affiche le résultat : Connecté, l'isolation (Active / **Inactive — l'exécution de code est bloquée**) et les versions des outils ; ou bien l'erreur, en français.
  - Aide : `npm run correcteur`.
- **Vue d'ensemble :** une carte affiche « Compétences démontrées : X / Y », où Y est le nombre total de compétences évaluables. Elle renvoie vers le profil.
- **Tâches :**
  - Le formulaire propose un sélecteur optionnel « Épreuve liée ».
  - Une tâche liée affiche un lien « Passer l'épreuve ».
  - Terminer la tâche ne change **aucun** statut de compétence (test).

**Tests :**
- `profil vide → tout en Non évaluées, aucun chiffre hors données` ;
- `après une réussite injectée → compétence en En pratique` ;
- `Tester la connexion : isolation false → message « exécution de code bloquée »` ;
- `terminer une tâche liée ne modifie pas competencyHistory` ;
- `vue d'ensemble affiche 0 / 7`.

**Steps :**
- [ ] **Steps :** tests → échec → implémentation → `npm test` passe → commit `interface : profil, correcteur, vue d'ensemble, tâches`.

### Task 13 : Scénarios de bout en bout réels, vérification navigateur et compte rendu

**Files :**
- Create : `src/evaluation/scenarios.correcteur.test.ts`, `docs/superpowers/plans/2026-12-15-moteur-evaluation-compte-rendu.md`
- Modify : `README.md`, avec une section « Évaluations et correcteur ».

**Scénarios** (le vrai serveur `createServer` démarre sur le port 0 avec la vraie isolation, le vrai `createRunnerEvaluator` utilise le `fetch` de Node et `fake-indexeddb`, et `runAttempt` est appelé sur le **contenu réel** de Task 10) :
1. `c-strlen-strcpy` correct → `REUSSIE`, 100.
2. Faux → `ECHOUEE`.
3. Chaîne vide ratée → FAIL sur le seul test limite, note calculée à la main dans le test.
4. Erreur de compilation → tous SKIPPED, `ECHOUEE`. Puis un segfault → `ERROR`.
5. Boucle infinie → `TIMEOUT` sous 15 s.
6. Échec puis correction → 2 runs, le premier inchangé, la compétence passe en `EN_PRATIQUE` puis `MAITRISEE`.
7. Note vérifiée à la main sur `py-fonctions`, avec une soumission qui rate des tests connus.
8. `c-memoire` validée (les trois épreuves réussies), puis non validée tant que le transfert manque.
9. Persistance : fermeture et réouverture de la base après le scénario 6.
10. Sécurité via l'épreuve C : une soumission qui tente `socket`, ou `fopen` sur le HOME de l'hôte, n'obtient pas l'accès. Le test lit la sortie et vérifie l'échec de l'accès.

Cas supplémentaires :
- serveur arrêté → `ERREUR_MOTEUR`, `attemptsUsed` inchangé ;
- mauvais jeton → `ERREUR_MOTEUR jeton-refuse` ;
- serveur avec `isolation: false` → `ERREUR_MOTEUR isolation-indisponible`, jamais une note ;
- soumission incomplète → `SOUMISSION_INVALIDE`.

**Steps :**
- [ ] **Step 1 :** écrire les scénarios et lancer `npm run test:correcteur`. Tous passent, sans aucun ignoré ; noter les nombres exacts.
- [ ] **Step 2 :** lancer `npm test`, `npm run lint` et `npm run build`, qui doivent tous réussir.
- [ ] **Step 3 : vérification navigateur réelle** (`npm run correcteur` + `npm run preview`) :
  - coller le jeton ;
  - « Tester la connexion » affiche l'isolation Active ;
  - soumettre `c-strlen-strcpy` faux puis correct ;
  - ouvrir le rapport puis la comparaison ;
  - recharger la page : l'historique est toujours là ;
  - arrêter le correcteur et soumettre : « ne compte pas ».
  - Prendre des captures dans `captures/evaluations/`.
- [ ] **Step 4 :** écrire le compte rendu. Il suit la §13 de la spec et le cahier des charges §10 en 7 points : fonctionnalités, évaluateurs opérationnels, évaluateurs non disponibles, tests réellement exécutés avec leurs nombres, problèmes corrigés, limites restantes, étapes pour aller plus loin (Linux/Bash, correcteur cloud, Safari).
- [ ] **Step 5 :** commit `évaluations : scénarios réels et compte rendu`.
