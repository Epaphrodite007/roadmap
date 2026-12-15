# Roadmap 2027 — Étape 1a (socle) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer l'app Android par un site React utilisable hors ligne. Il doit avoir le design NOVA, le parcours complet d'Epaphrodite préchargé, le Dashboard, la Learning Roadmap, les Tâches (reports et générateur de la semaine) et les Paramètres (export, import, import Android), et être prêt à publier sur Vercel en PWA.

**Architecture :**
- SPA Vite + React 19 + TypeScript.
- Les données vivent dans IndexedDB via Dexie. Les composants ne lisent qu'à travers des hooks `useLiveQuery` qui appellent la couche `src/db/repo/*`.
- La logique métier est pure, dans `src/domain/*`, et testée sans navigateur.
- Le préchargement est un ensemble de données TypeScript typées, avec des identifiants déterministes (UUID v5).
- La synchronisation (étape 1b) n'est pas codée ici. Chaque enregistrement porte déjà `createdAt`, `updatedAt` et `deletedAt`.

**Tech Stack :** Node 22, Vite 8, React 19, TypeScript 5.9 (version courante de la série 5, pas la 7), Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, Dexie 4 + `dexie-react-hooks`, Zod 4, date-fns 4 (locale `fr`), `uuid` (v5), lucide-react, `@fontsource-variable/inter`, `vite-plugin-pwa`, Vitest 4 + jsdom + Testing Library + `fake-indexeddb`.

**Spec :** `docs/superpowers/specs/2026-12-15-roadmap-web-design.md`, plus le contenu `docs/contenu-initial.md` (validé le 15/12/2026). Les exigences d'origine sont dans `docs/presentation-roadmap-2027.md` et `docs/parcours-precharge.md`.

## Global Constraints

- **Langue et dates :** l'interface est entièrement en français. Les dates sont affichées en français (`date-fns/locale/fr`), et la semaine commence le **lundi** (`weekStartsOn: 1`).
- **Formats de date :**
  - les identifiants sont des UUID (chaînes) ;
  - les horodatages sont en ISO 8601 complet (`new Date().toISOString()`) ;
  - les dates « jour » (échéance, début de tâche, semaine) sont des chaînes locales `YYYY-MM-DD`.
- **Champs communs :** chaque enregistrement porte `id`, `createdAt`, `updatedAt` et `deletedAt: string | null`.
  - Une suppression est toujours logique (elle renseigne `deletedAt`). Les lectures excluent les enregistrements supprimés.
  - Chaque enregistrement porte `origin: 'fourni' | 'propose' | 'utilisateur'`.
- **Préchargement :** aucune compétence n'est préchargée à `MAITRISE`, et aucune candidature ni aucun entretien n'est préchargé. Le niveau initial de toutes les compétences est `A_EVALUER`.
- **Écritures :** rien n'est écrit sans action explicite de l'utilisateur. Le générateur de la semaine ne crée que les propositions acceptées. Reporter une tâche à échéance ferme (`isFirmDeadline`) exige une confirmation dédiée.
- **Design :** les tokens NOVA sont copiés **tels quels** depuis `~/Project/nova/src/index.css` (lignes 1-330 : `@theme`, `@layer base`, `@layer components`, blocs `:root`/`[data-theme="light"]`, `[data-theme="dark"]`, `[data-theme="current"]`, `.app-shell`, `.sidebar*`, `.nav-*`).
  - Seule exception : `--font` et `--font-sans` deviennent `"Inter Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Aucune police n'est chargée depuis Google Fonts.
  - L'accent reste monochrome, et les presets de couleur de NOVA ne sont pas repris.
- **Thèmes :** `light`, `dark`, `current` (libellé « Gris-bleu ») et `system`, appliqués avant le rendu par `public/theme-init.js`. La clé localStorage est `roadmap.theme`.
- **Paramètres par défaut :**

  | Paramètre | Valeur |
  |---|---|
  | Créneau « Matin Epitech » | lun–ven 09:00–12:30 |
  | Créneau « Soir perso » | tous les jours 18:30–21:00 |
  | Plafonds de charge perso | `{ FAIBLE: 720, NORMALE: 480, FORTE: 240 }` minutes |
  | Poids de priorité | `{ ELEVEE: 3, INTERMEDIAIRE: 2, COMPLEMENTAIRE: 1 }` |
  | Mélange « Préparation 2027 » | `{ skills: 0.70, projects: 0.15, internship: 0.15 }` |
  | Date cible | `2027-06-01` |
  | URL Ollama | `http://localhost:11434` |
  | Rappel d'export | après 30 jours |

- **Routes :** `/`, `/taches`, `/roadmap`, `/roadmap/:skillId`, `/parametres`. Les modules des étapes 2 et 3 (calendrier, projets, stage, analytics, assistant) **n'apparaissent pas** dans la navigation, pour éviter tout écran factice.
- **Repo :** aucun `git push` tant que le repo `roadmap` n'est pas privé (spec §3). Les commits restent locaux sur `feat/site-web`.

## Review Focus

1. **Import d'un fichier corrompu ou d'un autre format** (JSON invalide, mauvais `app`, champ manquant) : il est refusé avec un message clair, et **aucune donnée n'est modifiée**. Test dans la tâche 11.
2. **Sauvegarde Android avec une clé étrangère orpheline** (tâche liée à un `skillId` inconnu, sous-tâche dont la tâche n'existe pas) : l'import réussit, le lien orphelin est retiré, et l'aperçu le signale. Test dans la tâche 11.
3. **Première ouverture après la date du préchargement** (par exemple le 10/02/2027) : aucune tâche préchargée n'est en retard à l'ouverture. Les échéances sont décalées à partir de la semaine d'ouverture, et jamais avant aujourd'hui. Test dans la tâche 6.
4. **Préchargement lancé deux fois** (rechargement pendant le préchargement, deux onglets) : aucun doublon, grâce aux identifiants déterministes et à un `bulkPut` dans une transaction. Test dans la tâche 6.
5. **Échéance « aujourd'hui »** : une tâche dont `dueDate` vaut la date locale du jour n'est **pas** en retard, même à 23 h 59 et quel que soit le fuseau. Elle passe en retard le lendemain. Test dans la tâche 7.

---

## Structure des fichiers

```
index.html                     page unique, charge public/theme-init.js avant le bundle
vercel.json                    réécriture SPA vers /index.html
vite.config.ts                 react, tailwind, pwa, alias @ → src
vitest.config.ts               jsdom, setup fake-indexeddb
public/theme-init.js           applique data-theme avant rendu
public/icons/*                 icônes PWA (192, 512, maskable), dérivées de ic_launcher Android
src/main.tsx                   montage + demande navigator.storage.persist()
src/App.tsx                    routes + AppShell + préchargement au démarrage
src/styles/nova.css            tokens et composants NOVA (copie) + utilitaires propres
src/theme/theme.ts             ThemeMode, applyTheme, getStoredTheme, setStoredTheme
src/domain/types.ts            toutes les entités et énumérations
src/domain/ids.ts              seedId(key), newId()
src/domain/dates.ts            todayLocal, toLocalDay, weekStart, addDays, formatFr…
src/domain/progress.ts         progression, niveaux suggérés, préparation réelle/prévue
src/domain/tasks.ts            isOverdue, buildReschedule
src/domain/weekGenerator.ts    proposeWeek
src/domain/suggestions.ts      suggestions locales du Dashboard
src/db/db.ts                   classe Dexie RoadmapDB, schéma v1
src/db/repo/base.ts            create/update/softDelete génériques (horodatages)
src/db/repo/*.ts               un fichier par agrégat (tasks, learning, settings, projects, planning)
src/seed/content/*.ts          contenu transcrit de contenu-initial.md
src/seed/seed.ts               seedIfEmpty(db, now)
src/backup/backup.ts           exportData, parseBackup, importBackup
src/backup/android.ts          convertAndroidBackup
src/ui/*.tsx                   composants NOVA (Card, Button, Segmented, Field, Badge, OriginMark, ProgressBar, Modal, Empty)
src/shell/*.tsx                AppShell, Sidebar, Topbar
src/pages/dashboard/*          Dashboard
src/pages/tasks/*              liste, kanban, semaine, formulaire, report, proposition de semaine
src/pages/roadmap/*            liste des compétences, détail
src/pages/settings/*           paramètres, sauvegarde
```

Les tests sont placés à côté du code (`*.test.ts` et `*.test.tsx`).

---

### Task 1 : Remplacer l'app Android par le squelette du site

**Files :**
- Delete : `app/`, `gradle/`, `build.gradle.kts`, `settings.gradle.kts`, `gradle.properties`, `gradlew`, `metadata.json`, `.env.example`, `public/assets/aistudio/`. Ne pas toucher `debug.keystore` et `local.properties`, qui ne sont pas suivis par Git : les supprimer du disque.
- Create : `package.json`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `src/main.tsx`, `src/App.tsx`, `src/test/setup.ts`, `.gitignore`, `README.md`.
- Test : `src/App.test.tsx`.

**Interfaces :**
- Produces : les scripts npm `dev`, `build`, `preview`, `test` (`vitest run`) et `lint` (`tsc --noEmit`) ; l'alias `@/` → `src/` ; `src/test/setup.ts`, qui importe `fake-indexeddb/auto` et `@testing-library/jest-dom/vitest`.

- [ ] **Step 1 :** supprimer les fichiers Android listés (`git rm -r`), puis créer le squelette Vite React TS à la main (pas `create-vite`, pour éviter les fichiers de démo). Installer exactement les dépendances du Tech Stack. Le `.gitignore` contient `node_modules`, `dist`, `.env*`, `*.local`, `debug.keystore` et `local.properties`.
- [ ] **Step 2 : écrire le test qui échoue.** `App.test.tsx` : `render(<App />)` affiche le texte « Roadmap 2027 ».
- [ ] **Step 3 :** `npm test`. Attendu : FAIL, car `App` n'existe pas.
- [ ] **Step 4 :** créer `App`, une page minimale avec le titre « Roadmap 2027 ».
- [ ] **Step 5 :** `npm test && npm run lint && npm run build`. Attendu : les trois commandes passent.
- [ ] **Step 6 :** créer un README de 15 lignes au plus : but, commandes, emplacement des docs.
- [ ] **Step 7 :** commit « Remplace l'app Android par le squelette du site web ».

### Task 2 : Design NOVA, thèmes et composants de base

**Files :**
- Create : `src/styles/nova.css`, `public/theme-init.js`, `src/theme/theme.ts`, `src/ui/{Card,Button,Segmented,Field,Badge,OriginMark,ProgressBar,Modal,Empty}.tsx`, `src/shell/{AppShell,Sidebar,Topbar}.tsx`.
- Test : `src/theme/theme.test.ts`, `src/shell/AppShell.test.tsx`.

**Interfaces :**
- Produces :
  - `type ThemeMode = 'light' | 'dark' | 'current' | 'system'`.
  - `resolveTheme(mode: ThemeMode, prefersDark: boolean): 'light' | 'dark' | 'current'`.
  - `applyTheme(mode: ThemeMode): void`, qui pose `document.documentElement.dataset.theme`.
  - `getStoredTheme(): ThemeMode` (par défaut `'system'`), `setStoredTheme(mode)`.
  - Les composants :
    - `<Card>` ;
    - `<Button variant="primary"|"secondary">` ;
    - `<Segmented options value onChange>` ;
    - `<Field label>` ;
    - `<Badge tone="neutral"|"ok"|"warn"|"alert">` ;
    - `<OriginMark origin>`, qui n'affiche « proposé » que pour `'propose'` ;
    - `<ProgressBar value={0..1}>` ;
    - `<Modal open onClose title>` ;
    - `<Empty title hint>`.
  - `<AppShell>` (barre latérale, barre du haut et `<Outlet/>`).
  - Le fil d'Ariane de `<Topbar>` vient d'une table `routeTitles` : `'/' → "Vue d'ensemble"`, `'/taches' → 'Tâches'`, `'/roadmap' → 'Roadmap'`, `'/parametres' → 'Paramètres'`.

- [ ] **Step 1 : tests.**
  - `resolveTheme('system', true) === 'dark'` ;
  - `resolveTheme('system', false) === 'light'` ;
  - `resolveTheme('current', false) === 'current'` ;
  - `applyTheme('dark')` pose `data-theme="dark"`.
  - `AppShell.test.tsx` : dans un `MemoryRouter` à `/taches`, on voit « ROADMAP », « Tâches », et les 4 liens de navigation (Vue d'ensemble, Tâches, Roadmap, Paramètres), sans lien « Calendrier ».
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** copier les tokens NOVA (voir Global Constraints) dans `nova.css`, importer `@fontsource-variable/inter`, et écrire `theme.ts` et `theme-init.js`.
  - `theme-init.js` lit `roadmap.theme` et la même logique de résolution, mais dupliquée en JS simple, parce qu'il s'exécute avant le bundle.
- [ ] **Step 4 :** écrire les composants avec les classes NOVA (`nova-card`, `nova-btn-primary`, `nav-item`, `is-active`…).
  - Sur mobile (`max-width: 900px`), la barre latérale devient un tiroir, ouvert par un bouton menu dans la barre du haut.
  - La barre du haut contient le fil d'Ariane « ROADMAP / <Page> », un bouton qui fait défiler `light → dark → current → system`, et le bouton « + Ajout ». Ce dernier ouvre le formulaire de tâche, branché en tâche 9 (avant cela, il est désactivé).
- [ ] **Step 5 :** lancer les tests. Attendu : PASS. Vérifier aussi `npm run dev` à l'œil, sur les 3 thèmes, en comparant avec les captures NOVA.
- [ ] **Step 6 :** commit « Design NOVA : tokens, thèmes, coquille et composants ».

### Task 3 : Types du domaine, identifiants et dates

**Files :**
- Create : `src/domain/types.ts`, `src/domain/ids.ts`, `src/domain/dates.ts`.
- Test : `src/domain/ids.test.ts`, `src/domain/dates.test.ts`.

**Interfaces :**
- Produces (`types.ts`) :
  - **Énumérations.** Leurs codes sont **identiques à ceux de l'app Android**, avec un objet de libellés français pour chacune :
    - `WorkCategory` : `EPITECH | APPRENTISSAGE | PROJETS | CANDIDATURES | ENTRETIENS | PERSONNEL` ;
    - `TaskPriority` : `BASSE | NORMALE | HAUTE | URGENTE` ;
    - `TaskStatus` : `A_FAIRE | EN_COURS | EN_REVISION | TERMINEE` ;
    - `ProjectStatus` : `A_VERIFIER | A_INVENTORIER | IDEE | EN_COURS | EN_PAUSE | TERMINE | PUBLIE` ;
    - `ApplicationStatus` : les 8 codes Android ;
    - `MasteryLevel` : `A_EVALUER | NON_COMMENCE | EN_APPRENTISSAGE | EN_PRATIQUE | A_CONSOLIDER | MAITRISE` ;
    - `SkillPriority` : `ELEVEE | INTERMEDIAIRE | COMPLEMENTAIRE` ;
    - `ItemState` : `A_FAIRE | EN_COURS | VALIDE` ;
    - `EpitechLoad` : `FAIBLE | NORMALE | FORTE` ;
    - `Origin` : `fourni | propose | utilisateur`.
  - **Base commune :** `interface Base { id: string; createdAt: string; updatedAt: string; deletedAt: string | null; origin: Origin }`.
  - **Entités**, en `extends Base`, avec les champs de la spec §7 :
    - `Profile`, `Goal`, `Phase` (`number` 1–6, `start`, `end`, `objective`, `priorities: string[]`, `expectedResults: string[]`) ;
    - `Skill` (`code: 'A'…'J'`, `title`, `priority`, `objective`, `level: MasteryLevel`, `targetLevel`, `evaluationNote`, `resources: Resource[]`, `sortOrder`) ;
    - `SkillDependency` (`skillId`, `requiresSkillId`) ;
    - `LearningModule` (`skillId`, `phaseNumbers: number[]`, `code` comme `'A3'`, `title`, `objective`, `notions: string[]`, `estimatedMinutes`, `miniProject: string | null`, `sortOrder`, `completedAt: string | null`) ;
    - `Lesson` (`moduleId`, `title`, `content`, `seen: boolean`) ;
    - `Exercise` (`moduleId`, `statement`, `difficulty: 1|2|3`, `codingStyle: boolean`, `proofUrl`, `state: ItemState`, `validatedAt`) ;
    - `Criterion` (`moduleId: string | null`, `skillId: string | null`, `label`, `met: boolean`, `metAt`, `proof`) ;
    - `Project`, `ProjectSkill`, `Milestone` ;
    - `Task` (`title`, `description`, `category`, `priority`, `status`, `startDate`, `dueDate`, `estimatedMinutes`, `actualMinutes`, `goalId`, `skillId`, `moduleId`, `exerciseId`, `projectId`, `weekStart`, `isFirmDeadline`, `kind: 'libre'|'exercice'|'revision'|'projet'|'stage'`, `completedAt`) ;
    - `TaskReschedule` (`taskId`, `fromDate`, `toDate`, `reason`, `at`), `SubTask` ;
    - `WeeklyObjective` (`weekStart`, `label`, `skillId`, `projectId`, `done`) ;
    - `WeekPlan` (`weekStart` sert d'`id`, `load: EpitechLoad`) ;
    - `CalendarEvent` (`title`, `category`, `start`, `end`, `allDay`, `type: 'jalon'|'echeance'|'session'|'autre'`, `linkedTaskId`) ;
    - `SlotTemplate` (`label`, `category`, `weekdays: number[]` avec 1 = lundi, `start: 'HH:mm'`, `end`) ;
    - `Internship` ;
    - `InternshipStep` (`order`, `title`, `periodLabel`, `dueDate`, `status: ItemState`) ;
    - `Application`, `Interview`, `WorkSession`, `WeeklyReview`, `SkillJournalEntry`, `AiMessage` ;
    - `Settings`, avec `id: 'settings'` et toutes les valeurs par défaut des Global Constraints, plus `firstOpenAt: string | null` et `lastExportAt: string | null`.
  - `type Resource = { title: string; url: string | null }`.
- Produces (`ids.ts`) :
  - `SEED_NAMESPACE = '6f1c2a40-2027-4e5b-9c1d-0a7e5e2d2027'` ;
  - `seedId(key: string): string` (UUID v5 de la clé) ;
  - `newId(): string` (`crypto.randomUUID()`).
- Produces (`dates.ts`) :
  - `toLocalDay(d: Date): string` ;
  - `todayLocal(now?: Date): string` ;
  - `weekStart(day: string): string`, qui renvoie le lundi ;
  - `addDays(day: string, n: number): string` ;
  - `maxDay(a, b): string` ;
  - `daysBetween(a, b): number` ;
  - `formatDayFr(day): string`, au format « mar. 15 déc. ».

- [ ] **Step 1 : tests.**
  - `seedId('skill:A') === seedId('skill:A')`, et `seedId('skill:A') !== seedId('skill:B')`. Le résultat respecte `/^[0-9a-f-]{36}$/`, avec un 5 en position 15.
  - `weekStart('2026-12-15') === '2026-12-14'` et `weekStart('2026-12-20') === '2026-12-14'` (un dimanche).
  - `addDays('2026-12-31', 1) === '2027-01-01'`.
  - `toLocalDay(new Date(2026, 11, 15, 23, 59)) === '2026-12-15'`.
  - `daysBetween('2026-12-15', '2027-06-01') === 168`.
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter avec date-fns (`startOfWeek` avec `weekStartsOn: 1`, `format`, `parseISO`) et `uuid` (`v5`).
- [ ] **Step 4 :** lancer les tests. Attendu : PASS. `npm run lint` passe.
- [ ] **Step 5 :** commit « Types du domaine, identifiants déterministes et dates ».

### Task 4 : Base Dexie et dépôts

**Files :**
- Create : `src/db/db.ts`, `src/db/repo/base.ts`, `src/db/repo/{tasks,learning,settings,projects,planning}.ts`, `src/db/hooks.ts`.
- Test : `src/db/repo/base.test.ts`, `src/db/repo/tasks.test.ts`.

**Interfaces :**
- Consumes : `types.ts`, `ids.ts`, `dates.ts`.
- Produces :
  - `class RoadmapDB extends Dexie`, avec une table par entité (noms au pluriel, en camelCase : `profiles`, `goals`, `phases`, `skills`, `skillDependencies`, `modules`, `lessons`, `exercises`, `criteria`, `projects`, `projectSkills`, `milestones`, `tasks`, `taskReschedules`, `subTasks`, `weeklyObjectives`, `weekPlans`, `events`, `slotTemplates`, `internships`, `internshipSteps`, `applications`, `interviews`, `workSessions`, `weeklyReviews`, `skillJournal`, `aiMessages`, `settings`).
  - Les index indispensables : `tasks: 'id, status, dueDate, weekStart, skillId, moduleId, exerciseId, projectId, updatedAt'`, `modules: 'id, skillId'`, `lessons: 'id, moduleId'`, `exercises: 'id, moduleId'`, `criteria: 'id, moduleId, skillId'`, et `'id, updatedAt'` pour toutes les autres tables.
  - `createDb(name = 'roadmap2027'): RoadmapDB` et l'export `db`.
  - `base.ts` :
    - `stamp<T>(data, origin, now?)` remplit `id`, `createdAt`, `updatedAt`, `deletedAt: null` et `origin` ;
    - `put(table, entity)` ;
    - `patch(table, id, changes, now?)` met à jour `updatedAt` ;
    - `softDelete(table, id, now?)` ;
    - `alive<T>(rows: T[]): T[]` filtre `deletedAt === null`.
  - `repo/tasks.ts` : `createTask(input): Promise<Task>`, `updateTask(id, changes)`, `deleteTask(id)`, `setTaskStatus(id, status, now?)` (renseigne ou vide `completedAt`), `listTasks(): Promise<Task[]>`.
  - Les autres dépôts exposent les lectures et écritures utilisées par les tâches 8 à 10 ; chaque tâche y ajoute ce dont elle a besoin.
  - `hooks.ts` : `useLive<T>(fn, deps)`, une simple enveloppe de `useLiveQuery`.

- [ ] **Step 1 : tests** (avec `createDb('test-'+newId())` dans chaque test).
  - `createTask({title:'x'})` produit `status: 'A_FAIRE'`, `origin: 'utilisateur'`, et `createdAt === updatedAt`.
  - `patch` change `updatedAt` mais pas `createdAt`.
  - Après `deleteTask(id)`, `listTasks()` ne renvoie plus la tâche, mais `db.tasks.get(id)` existe toujours avec `deletedAt` renseigné.
  - `setTaskStatus(id,'TERMINEE')` renseigne `completedAt`, et un retour à `'EN_COURS'` le remet à `null`.
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** lancer les tests. Attendu : PASS.
- [ ] **Step 5 :** commit « Base Dexie et dépôts avec suppression logique ».

### Task 5 : Règles de progression et de niveau

**Files :**
- Create : `src/domain/progress.ts`.
- Test : `src/domain/progress.test.ts`.

**Interfaces :**
- Consumes : les types.
- Produces :
  - `moduleProgress(exercises: Exercise[], criteria: Criterion[]): number`, entre 0 et 1.
    - S'il y a des exercices et des critères : `0.5 × (exercices VALIDE / total) + 0.5 × (critères atteints / total)`.
    - S'il n'y a que l'un des deux, son ratio seul. S'il n'y a ni l'un ni l'autre, 0.
    - Les leçons vues ne comptent **jamais**.
  - `skillProgress(modules: {estimatedMinutes:number; progress:number}[]): number` : moyenne pondérée par `estimatedMinutes` (0 si vide).
  - `suggestLevel(input: { lessonsSeen: number; exercisesStarted: number; exercisesValidated: number; moduleCriteriaMet: number; moduleCriteriaTotal: number; masteryCriteria: Criterion[] }): MasteryLevel`, appliquée dans cet ordre :
    1. si tous les critères de maîtrise (au moins 1) sont `met` **et** ont une `proof` non vide → `MAITRISE` ;
    2. si au moins 60 % des critères de modules sont atteints → `A_CONSOLIDER` ;
    3. si au moins 1 exercice est validé → `EN_PRATIQUE` ;
    4. si au moins 1 leçon est vue ou 1 exercice commencé → `EN_APPRENTISSAGE` ;
    5. sinon → `NON_COMMENCE`.
  - `canConfirmMastery(masteryCriteria): boolean`, la même règle que le point 1.
  - `preparation(input: { skills: {priority: SkillPriority; progress: number}[]; portfolioProjects: number[] /* 0..1 */; internshipSteps: ItemState[] }, weights, mix): number`.
    - Les compétences sont pondérées par `weights[priority]`.
    - Les projets et les étapes de stage sont des moyennes simples (étape `VALIDE` = 1, `EN_COURS` = 0,5).
    - Résultat : `mix.skills × S + mix.projects × P + mix.internship × I`.
  - `plannedPreparation(modules: {estimatedMinutes:number; phaseEnd: string; phaseStart: string}[], today: string): number` : la part des minutes dont la phase est terminée, plus la part au prorata linéaire des jours écoulés de la phase en cours.

- [ ] **Step 1 : tests**, avec les valeurs exactes :
  - `moduleProgress([V, A], [met, notMet, notMet, notMet]) === 0.5*0.5 + 0.5*0.25 === 0.375` ;
  - `moduleProgress([], []) === 0` ;
  - `skillProgress([{60,1},{180,0}]) === 0.25` ;
  - `suggestLevel` avec 3 leçons vues et rien d'autre donne `EN_APPRENTISSAGE` (et jamais plus) ;
  - avec 1 exercice validé → `EN_PRATIQUE` ;
  - 6 critères de modules sur 10 → `A_CONSOLIDER` ;
  - tous les critères de maîtrise atteints mais l'un sans preuve → pas `MAITRISE` ;
  - `preparation` avec une compétence ELEVEE à 1 et une COMPLEMENTAIRE à 0, sans projets ni stage, et le mélange par défaut → `0.7 × 0.75 = 0.525` ;
  - `plannedPreparation` : un module de 60 min en phase 15/12–31/01 au 07/01 vaut environ `23/47` (tolérance 0,01).
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** lancer les tests. Attendu : PASS.
- [ ] **Step 5 :** commit « Règles de progression et niveaux de maîtrise ».

### Task 6 : Préchargement du parcours

**Files :**
- Create :
  - `src/seed/content/profile.ts` (profil, objectifs, stage et étapes, paramètres) ;
  - `src/seed/content/phases.ts` (phases et événements jalons) ;
  - `src/seed/content/skills/{A,B,C,D,E,F,G,H,I,J}.ts` ;
  - `src/seed/content/dependencies.ts`, `src/seed/content/projects.ts` ;
  - `src/seed/content/firstWeeks.ts` (tâches et objectifs des 2 premières semaines) ;
  - `src/seed/seed.ts`.
- Test : `src/seed/integrity.test.ts`, `src/seed/seed.test.ts`.

**Interfaces :**
- Consumes : `seedId`, `stamp`, `RoadmapDB`, `weekStart`, `addDays`, `maxDay`.
- Produces :
  - **Format du contenu :** chaque fichier de compétence exporte un `SkillSeed`.
    ```ts
    type SkillSeed = {
      code; title; priority; objective; origin; evaluationNote; resources: Resource[];
      masteryCriteria: {label; origin}[];
      modules: {
        code; title; phases: number[]; minutes; notions: string[]; miniProject: string|null;
        exercises: {statement; difficulty; codingStyle?: boolean}[];
        criteria: string[];
      }[];
    }
    ```
  - **Identifiants :** `seedId('skill:A')`, `seedId('module:A3')`, `seedId('lesson:A3:2')`, `seedId('exercise:A3:1')`, `seedId('criterion:A3:0')`, `seedId('mastery:A:1')`, `seedId('phase:1')`, `seedId('project:organized')`, `seedId('task:w0:3')`, etc.
  - **Leçons :** une leçon par notion du module (titre = la notion, contenu vide). Les ressources sont portées par la compétence.
  - **Tâches de départ :** `firstWeeks.ts` exporte `SeedTask = { key; title; links: {skill?: 'A'; module?: 'A1'; project?: 'organized'}; minutes; week: 0|1; dayOffset: number /* 0 = lundi */; category; kind }`.
  - `seedIfEmpty(db, now: Date = new Date()): Promise<'seeded'|'skipped'>`.
    - Si `settings.firstOpenAt` est déjà renseigné → `'skipped'`.
    - Sinon, une seule transaction `rw` qui fait des `bulkPut` sur toutes les tables, puis renseigne `firstOpenAt = now`.
    - Les dates des tâches : `due = maxDay(addDays(weekStart(today), week*7 + dayOffset), today)`.
    - Les dates des phases, jalons et étapes de stage restent fixes.

- [ ] **Step 1 :** transcrire `docs/contenu-initial.md` **fidèlement**.
  - Profil, objectif prioritaire et contraintes : `origin: 'fourni'`.
  - Les 8 objectifs du tableau §1, en gardant leur origine [F] ou [P].
  - Les 6 phases et les jalons §2 sous forme d'`events` de type `jalon` : fins de phase, `2027-01-03`, `2027-02-01`, `2027-02-28`, `2027-03-31`, `2027-04-30`, `2027-05-15`, `2027-06-01`, `2027-12-31`.
  - Les 10 compétences, avec leurs modules (codes A1–J4, durées et phases du tableau), exercices, critères et ressources (URL exactes).
  - J1 vaut 1 h/semaine sur les phases 1 à 5 : le saisir comme `minutes: 60` par semaine, soit `1200` au total, avec une note.
  - Les dépendances du §3.
  - Les 7 projets du §4, avec leurs statuts (`A_VERIFIER`, `IDEE`, `A_INVENTORIER`), leurs compétences, et les jalons du projet backend (07/03, 14/03, 21/03, 31/03, 30/04). Les sujets et idées proposés vont dans `description`.
  - Le stage et ses 10 étapes du §5, avec les dates `2027-01-15`, `2027-01-25`, `2027-01-31` et `2027-02-01`. Les étapes sans date fixe ont `dueDate: null`.
  - Les 2 créneaux du §6.
  - Les 17 tâches du §7 : l'inventaire NOVA, QuiVote, ABYSS compte pour 3 tâches. Les 6 objectifs hebdomadaires.
  - Les niveaux sont tous à `A_EVALUER`. `evaluationNote` vaut « Exposé via Epitech » pour A, « Travaille sous Ubuntu » pour E, et `''` sinon.
- [ ] **Step 2 : tests d'intégrité**, qui échouent tant que le contenu n'est pas branché :
  - 10 compétences, de codes `A` à `J` ;
  - tout module a un `skillId` existant et des `phases` dans 1–6 ;
  - tout projet a au moins 1 `ProjectSkill` ;
  - toute tâche a au moins un lien (`skill`, `module` ou `project`), **sauf** la tâche « Bilan hebdomadaire », qui est explicitement exemptée ;
  - aucune compétence au niveau `MAITRISE` ;
  - 0 candidature et 0 entretien ;
  - chaque jalon de phase tombe entre le `start` et le `end` de sa phase ;
  - tous les `id` sont uniques ;
  - toute URL de ressource commence par `https://` ;
  - le nombre de modules vaut 47 (6+6+5+4+5+4+5+5+3+4), soit le total des modules de §3 ;
  - le nombre de tâches de départ vaut 17 (7 en semaine 0, 10 en semaine 1).
- [ ] **Step 3 : tests de `seedIfEmpty`** :
  - `seedIfEmpty(db, new Date(2026,11,15))` renvoie `'seeded'`, et un second appel renvoie `'skipped'` sans doublon (les comptes ne changent pas).
  - **Review Focus 3 :** avec `now = new Date(2027,1,10)` (un mercredi), toutes les tâches de départ ont `dueDate >= '2027-02-10'`, et les tâches de la semaine 0 sont dans la semaine du `2027-02-08`.
  - **Review Focus 4 :** deux appels `seedIfEmpty` lancés en parallèle (`Promise.all`) donnent le même nombre de tâches qu'un seul appel.
- [ ] **Step 4 :** lancer les tests. Attendu : FAIL, puis implémenter `seed.ts` et rendre les tests verts.
- [ ] **Step 5 :** appeler `seedIfEmpty(db)` au démarrage dans `App`, avec un écran « Préparation de ton parcours… » pendant le préchargement.
- [ ] **Step 6 :** commit « Préchargement complet du parcours avec identifiants fixes ».

### Task 7 : Logique des tâches et générateur de la semaine

**Files :**
- Create : `src/domain/tasks.ts`, `src/domain/weekGenerator.ts`, `src/domain/suggestions.ts`.
- Test : `src/domain/tasks.test.ts`, `src/domain/weekGenerator.test.ts`, `src/domain/suggestions.test.ts`.

**Interfaces :**
- Produces :
  - `isOverdue(task: Task, today: string): boolean`, qui vaut `task.dueDate !== null && task.dueDate < today && task.status !== 'TERMINEE'`.
  - `buildReschedule(task, toDate, reason, now): { taskChanges: Partial<Task>; history: Omit<TaskReschedule, keyof Base> }`. Elle lève une `FirmDeadlineError` si `task.isFirmDeadline` et que l'option `confirmFirm` n'est pas à `true`.
  - `proposeWeek(input: { weekStart: string; today: string; load: EpitechLoad; caps: Record<EpitechLoad, number>; phases: Phase[]; skills: Skill[]; skillProgress: Record<string, number>; dependencies: SkillDependency[]; modules: LearningModule[]; exercises: Exercise[]; existingTasks: Task[]; internshipSteps: InternshipStep[] }): Proposal[]`, avec `Proposal = { key: string; title: string; kind: Task['kind']; minutes: number; dueDate: string; skillId?; moduleId?; exerciseId?; reason: string }`. Les règles :
    1. La phase en cours est celle qui contient `weekStart`. Ce sont ses modules qui comptent, dans l'ordre (priorité de la compétence ELEVEE > INTERMEDIAIRE > COMPLEMENTAIRE, puis `sortOrder` de la compétence, puis `sortOrder` du module).
    2. Une compétence est **disponible** si chacune de ses dépendances a une progression d'au moins 0,30.
    3. On propose d'abord les **révisions** : pour chaque module dont `completedAt + 3` ou `completedAt + 10` jours tombe dans la semaine, une révision de 30 min.
    4. Puis les **étapes de stage** non validées dont `dueDate` tombe dans la semaine, à 60 min chacune.
    5. Puis les **exercices** non `VALIDE` des modules disponibles. La durée vaut `module.estimatedMinutes / nombre d'exercices`, arrondie à 15 min avec un minimum de 30.
    6. On s'arrête dès que le total dépasserait `caps[load]`.
    7. On ne propose jamais un exercice ou une révision déjà couvert par une tâche non supprimée et non terminée (même `exerciseId`, ou même `moduleId` avec `kind: 'revision'` dans la semaine).
    8. Les échéances sont réparties du lundi au vendredi, jamais avant `today`.
  - `dashboardSuggestions(input): Suggestion[]`, avec `Suggestion = { kind: 'retard'|'relance'|'exercice'|'export'; title; detail; to: string /* route */ }`. Elle produit :
    - les tâches en retard (1 suggestion avec leur nombre) ;
    - le prochain exercice de la première compétence disponible ;
    - l'export si `lastExportAt` est nul ou date de plus de 30 jours.
    - Les relances arriveront à l'étape 2 : laisser le type, sans producteur.

- [ ] **Step 1 : tests.**
  - **Review Focus 5 :** `isOverdue({dueDate:'2026-12-15', status:'A_FAIRE'}, '2026-12-15') === false`, et la même tâche avec `'2026-12-16'` donne `true`. Une tâche `TERMINEE` n'est jamais en retard.
  - `buildReschedule` sur une échéance ferme sans `confirmFirm` lève `FirmDeadlineError`. Avec `confirmFirm`, le résultat contient `history.fromDate === ancienne dueDate`.
  - `proposeWeek` en charge `FORTE` (240 min) : le total est au plus 240.
  - Une compétence C (qui dépend de B à 0,1) ne reçoit aucun exercice.
  - Un exercice déjà en tâche n'est pas reproposé.
  - Un module terminé le `2026-12-11` donne une révision dans la semaine du `2026-12-14` (J+3 = 14/12).
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** lancer les tests. Attendu : PASS.
- [ ] **Step 5 :** commit « Retards, reports et générateur de la semaine ».

### Task 8 : Dashboard

**Files :**
- Create : `src/pages/dashboard/Dashboard.tsx` et ses sous-composants (`PrepCard`, `WeekObjectives`, `TodayTasks`, `Deadlines`, `ActiveProjects`, `SkillsToWork`, `Suggestions`), `src/db/repo/dashboard.ts` (`loadDashboard(today)`).
- Test : `src/pages/dashboard/Dashboard.test.tsx`.

**Interfaces :**
- Consumes : `progress.ts`, `suggestions.ts`, `isOverdue`, `setTaskStatus`, `createTask`.
- Produces : `loadDashboard(today: string): Promise<DashboardData>`. Elle agrège :
  - le profil et l'objectif prioritaire ;
  - le compte à rebours (`daysBetween(today, settings.targetDate)`) ;
  - la phase en cours ;
  - la préparation réelle (`preparation`) et prévue (`plannedPreparation`) ;
  - les objectifs de la semaine ;
  - les tâches du jour (`dueDate <= today` et non terminées, triées par priorité décroissante puis par date) ;
  - les 5 prochaines échéances (tâches et événements) ;
  - les projets dont le statut est `EN_COURS`, `A_VERIFIER` ou `IDEE` ;
  - les 3 « compétences à travailler » : disponibles, dans la phase, plus grand écart entre prévu et réel ;
  - les suggestions.

- [ ] **Step 1 : test** sur une base préchargée au 15/12/2026, avec `today = '2026-12-15'`. On voit :
  - « Bonjour, Epaphrodite » ;
  - « J-168 » ;
  - « Phase 1 » ;
  - « Consolider les fondamentaux » ;
  - « Obtenir un stage informatique en France » ;
  - au moins 1 tâche du jour ;
  - 3 compétences à travailler ;
  - la suggestion d'export.

  Cocher une tâche la fait disparaître des tâches du jour. L'ajout rapide crée une tâche du jour avec `origin: 'utilisateur'`.
- [ ] **Step 2 :** lancer le test. Attendu : FAIL.
- [ ] **Step 3 :** implémenter dans le style NOVA.
  - La carte « Préparation 2027 » est sombre (`--accent-action`), avec le pourcentage réel en grand et la ligne « prévu : X % ». Elle affiche le badge `warn` « En retard » si le réel est inférieur de plus de 10 points au prévu.
  - Une carte « Planning 7 j », une carte « Tâches actives » (avec leur nombre en retard), et une carte « Phase » (avec le nombre de jours restants).
- [ ] **Step 4 :** lancer le test. Attendu : PASS. Vérifier aussi à l'œil sur les 3 thèmes, sur mobile et sur ordinateur.
- [ ] **Step 5 :** commit « Dashboard ».

### Task 9 : Tâches (liste, kanban, semaine, formulaire, report, proposition)

**Files :**
- Create : `src/pages/tasks/{TasksPage,TaskList,TaskKanban,TaskWeek,TaskForm,RescheduleDialog,WeekProposal}.tsx`, et les ajouts nécessaires dans `src/db/repo/tasks.ts` : `rescheduleTask(id, toDate, reason, confirmFirm)`, `listReschedules(taskId)`, `acceptProposals(proposals: Proposal[])`, `getWeekPlan(weekStart)` et `setWeekLoad(weekStart, load)`.
- Test : `src/pages/tasks/TasksPage.test.tsx`, `src/db/repo/tasks.reschedule.test.ts`.

**Interfaces :**
- Consumes : `buildReschedule`, `proposeWeek`, `isOverdue`.
- Produces : `<TaskForm initial? onSaved>`, réutilisé par le bouton « + Ajout » de la barre du haut (à brancher ici).

- [ ] **Step 1 : tests.**
  - `rescheduleTask` écrit la nouvelle date et ajoute 1 `TaskReschedule`. L'appeler sans confirmation sur une échéance ferme rejette la promesse, sans aucune écriture.
  - `acceptProposals` sur 2 propositions crée 2 tâches liées (`exerciseId`, `moduleId`, `weekStart`) avec `origin: 'propose'`.
  - Dans `TasksPage` :
    - le filtre « Epitech » masque les tâches d'autres catégories ;
    - le passage en vue kanban affiche les 4 colonnes « À faire », « En cours », « En révision » et « Terminée » ;
    - le bouton « Proposer ma semaine » ouvre la proposition avec ses cases à cocher, et « Ajouter la sélection » crée seulement les éléments cochés.
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter.
  - Le formulaire contient : titre, description, catégorie, priorité, statut, début, échéance, échéance ferme, durée estimée, liens (objectif, compétence, module, projet) et sous-tâches.
  - Le dialogue de report contient la nouvelle date, une raison facultative, l'historique des reports et, pour une échéance ferme, une case « Je confirme déplacer une échéance ferme ».
  - Le sélecteur de charge de la semaine (Faible, Normale, Forte) est en `Segmented`.
  - Une tâche en retard porte le badge `alert` « En retard ».
- [ ] **Step 4 :** lancer les tests. Attendu : PASS.
- [ ] **Step 5 :** commit « Tâches : vues, formulaire, reports et proposition de semaine ».

### Task 10 : Learning Roadmap

**Files :**
- Create : `src/pages/roadmap/{RoadmapPage,SkillCard,SkillDetail,ModuleBlock,LevelConfirm}.tsx`, et dans `src/db/repo/learning.ts` : `toggleLessonSeen`, `setExerciseState(id, state, proofUrl?)`, `setCriterionMet(id, met, proof?)`, `confirmLevel(skillId, level)`, `markModuleCompletedIfDone(moduleId)`, et le CRUD des compétences, modules, leçons, exercices et critères.
- Test : `src/pages/roadmap/Roadmap.test.tsx`, `src/db/repo/learning.test.ts`.

**Interfaces :**
- Consumes : `moduleProgress`, `skillProgress`, `suggestLevel`, `canConfirmMastery`.
- Produces : `markModuleCompletedIfDone` renseigne `module.completedAt` quand tous les exercices sont `VALIDE` et tous les critères atteints. Elle remet `completedAt` à `null` si l'un d'eux redevient incomplet. Le générateur s'en sert pour les révisions.

- [ ] **Step 1 : tests.**
  - `confirmLevel(skill, 'MAITRISE')` est rejeté si `canConfirmMastery` est faux.
  - Valider tous les exercices et critères de A1 renseigne `completedAt`.
  - Dans l'interface :
    - la page liste les 10 compétences groupées par priorité, avec le niveau « À évaluer » ;
    - le détail de A montre les modules A1 à A6, les dépendances (« Nécessite : … ») et les ressources cliquables ;
    - cocher une leçon ne change pas le pourcentage ;
    - valider un exercice le change ;
    - la marque « proposé » est visible sur un exercice préchargé.
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter.
  - Le niveau suggéré s'affiche à côté du niveau confirmé, avec un bouton « Confirmer ».
  - Un exercice validé peut recevoir une preuve (une URL).
  - Tous les champs préchargés sont modifiables (édition en ligne ou modale).
- [ ] **Step 4 :** lancer les tests. Attendu : PASS.
- [ ] **Step 5 :** commit « Learning Roadmap ».

### Task 11 : Paramètres, export, import et import Android

**Files :**
- Create : `src/backup/backup.ts`, `src/backup/android.ts`, `src/backup/fixtures/android-backup.json` (fabriqué selon les clés de `BackupManager.kt` listées ci-dessous), `src/pages/settings/{SettingsPage,BackupSection,ImportPreview}.tsx`.
- Test : `src/backup/backup.test.ts`, `src/backup/android.test.ts`, `src/pages/settings/Settings.test.tsx`.

**Interfaces :**
- Produces :
  - `exportData(db, now): Promise<BackupFile>`, avec `BackupFile = { app: 'Roadmap 2027 Web'; schemaVersion: 1; exportedAt: string; data: Record<TableName, unknown[]> }`. Les enregistrements supprimés logiquement sont inclus, pour que la synchronisation reste fidèle. Elle met à jour `settings.lastExportAt`.
  - `parseBackup(text: string): { kind: 'web'; file: BackupFile } | { kind: 'android'; converted: BackupFile; report: AndroidReport } | { kind: 'error'; message: string }`. La détection Android se fait sur `app === 'Roadmap 2027'` avec `exportedAtMillis` présent.
  - `importBackup(db, parsed, mode: 'remplacer' | 'ajouter'): Promise<void>`. Le format web utilise `remplacer`, le format Android utilise `ajouter`. Tout se fait dans une seule transaction.
  - `convertAndroidBackup(json): { file: BackupFile; report: AndroidReport }`, avec `AndroidReport = { counts: Record<string, number>; ignoredSettings: string[]; validatedExercises: string[]; droppedLinks: string[] }`. Les correspondances :
    - les clés Android `goals`, `projects`, `milestones`, `tasks`, `subTasks`, `calendarEvents`, `applications`, `interviews`, `workSessions`, `weeklyReviews` et `aiConversations` vont vers les tables web correspondantes ;
    - chaque `id` numérique devient `seedId('android:<table>:<id>')`, et chaque clé étrangère est réécrite avec la même fonction ;
    - les champs `*Millis` deviennent des ISO, ou des jours locaux pour les échéances (`dueDateMillis`, `startDateMillis`, `targetDateMillis`, `appliedDateMillis`, `followUpDateMillis`) ;
    - `technologiesCsv` devient `string[]` ;
    - `isMovable === false` devient `isFirmDeadline: true` ;
    - `skills` et `learningModules` ne sont **pas** importés. `validatedExercises` reçoit `"<titre du module> — <exerciseTitle>"` pour chaque `exerciseValidated: true` ;
    - les `settings` `targetRole`, `targetCity`, `notificationsEnabled`, `aiProviderMode`, `cloudAiConsentGranted` et `defaultCalendarView` vont dans `ignoredSettings` ;
    - toute clé étrangère vers un enregistrement absent, y compris `skillId` (puisque les compétences ne sont pas importées), est mise à `null` et listée dans `droppedLinks` ;
    - tout reçoit `origin: 'utilisateur'`.

- [ ] **Step 1 : tests.**
  - **Review Focus 1 :**
    - `parseBackup('{oops')` donne `kind: 'error'` ;
    - `parseBackup(JSON.stringify({app:'Autre'}))` donne `kind: 'error'` ;
    - un fichier web dont une tâche n'a pas de `title` donne `kind: 'error'` ;
    - dans les trois cas, les comptes de la base sont identiques avant et après.
  - Un aller-retour export puis import `remplacer` restitue les mêmes comptes et les mêmes `id`.
  - **Review Focus 2 :** la fixture Android contient une tâche avec `skillId: 3`, une sous-tâche avec `taskId: 999` (orpheline) et un module `exerciseValidated: true`. On attend :
    - les tâches importées ;
    - `skillId: null` ;
    - la sous-tâche orpheline écartée et signalée ;
    - `validatedExercises` qui contient l'exercice ;
    - `ignoredSettings` qui contient `targetCity`.
  - Dans l'interface :
    - choisir un fichier affiche l'aperçu (comptes par type, et pour Android les réglages ignorés et les exercices à reporter) ;
    - rien n'est écrit avant « Confirmer l'import » ;
    - en mode `remplacer`, un export de l'état actuel est déclenché avant l'écriture ;
    - « Tout supprimer » exige deux confirmations, la seconde en tapant `SUPPRIMER`.
- [ ] **Step 2 :** lancer les tests. Attendu : FAIL.
- [ ] **Step 3 :** implémenter, avec les schémas Zod des tables pour la validation du format web.
  - Les Paramètres contiennent aussi : profil (prénom), thème (`Segmented` à 4 choix), date cible, créneaux (jours et heures), plafonds de charge, poids, URL Ollama (champ seul, le test de connexion vient à l'étape 3), sauvegarde, et la section « Compte et synchronisation », qui affiche « Disponible à l'étape suivante » sans aucun bouton actif.
- [ ] **Step 4 :** lancer les tests. Attendu : PASS.
- [ ] **Step 5 :** commit « Paramètres, sauvegarde et import Android ».

### Task 12 : PWA, persistance et préparation du déploiement Vercel

**Files :**
- Modify : `vite.config.ts` (plugin PWA), `src/main.tsx`.
- Create : `vercel.json`, `public/icons/icon-192.png`, `icon-512.png` et `icon-maskable-512.png` (générées depuis `ic_launcher` de xxxhdpi, récupéré dans l'historique Git), `src/shell/UpdatePrompt.tsx`.
- Test : `src/main.test.ts` (persistance), et une vérification du build.

**Interfaces :**
- Produces :
  - `requestPersistence(storage = navigator.storage): Promise<boolean>`. Elle ne fait rien et renvoie `false` si l'API est absente.
  - Le manifeste contient : `name: 'Roadmap 2027'`, `short_name: 'Roadmap'`, `lang: 'fr'`, `display: 'standalone'`, et `theme_color` / `background_color` égales à `--shell` du thème clair (`#efeff1`).
  - La stratégie de mise à jour est `registerType: 'prompt'` : `UpdatePrompt` affiche « Nouvelle version disponible » avec un bouton « Mettre à jour ».

- [ ] **Step 1 : test.** `requestPersistence({ persist: async () => true, persisted: async () => false })` renvoie `true`, et `requestPersistence(undefined)` renvoie `false` sans lever d'erreur.
- [ ] **Step 2 :** lancer le test. Attendu : FAIL. Implémenter, puis le test passe.
- [ ] **Step 3 :** `vercel.json` contient `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`, en prenant soin de ne pas réécrire les fichiers statiques existants : Vercel sert d'abord le système de fichiers.
- [ ] **Step 4 :** `npm run build && npm run preview`.
  - Ouvrir l'URL dans le navigateur intégré.
  - Vérifier : installation proposée (manifeste valide), fonctionnement hors ligne après un premier chargement (DevTools → Offline, rechargement), et préchargement visible.
  - Prendre des captures des pages Dashboard, Tâches, Roadmap et Paramètres en thème clair et sombre.
- [ ] **Step 5 :** `npm test && npm run lint && npm run build`. Attendu : tout passe.
- [ ] **Step 6 :** commit « PWA, persistance du stockage et configuration Vercel ».
- [ ] **Step 7 : ne pas déployer.** Le déploiement attend que le repo soit privé et qu'Epaphrodite ait connecté Vercel. Le signaler à la fin.
