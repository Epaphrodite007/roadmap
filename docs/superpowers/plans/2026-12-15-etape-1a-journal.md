# Journal d'exécution — étape 1a

Décisions (rulings) et points mineurs reportés, conservés pour l'étape 1b.

# SDD ledger — plan: docs/superpowers/plans/2026-12-15-etape-1a-socle.md
Branch: feat/site-web (repo scratch). NEVER push (repo still public).
Spec: docs/superpowers/specs/2026-12-15-roadmap-web-design.md (+ docs/contenu-initial.md)

## Pre-flight scan
| Tasks | Produces → consumes | Finding |
|---|---|---|
| T2→T9 | Topbar "+ Ajout" → TaskForm | OK, T9 wires it |
| T3→all | types/ids/dates | Project progress field undefined in T3 → Ruling R1 |
| T4→T6 | stamp/put/bulkPut | OK |
| T5→T8 | preparation(portfolioProjects) | needs project progress → R1 |
| T6→T7/T8 | seed weekly objectives dates | relative to first open → R2 |
| T7→T9 | buildReschedule/FirmDeadlineError, proposeWeek | OK |
| T10→T7 | module.completedAt | OK |
| T11 | Zod schemas vs T3 TS types | T11 writes Zod mirroring T3 types; OK |
| T12 | icons from git history 39982a1 | OK |
| T1 self | deletes public/ assets then T2 adds public/theme-init.js | OK |
| T5 self | test values 0.375 / 0.25 / 0.525 / 23/47 | consistent with formulas |
| T6 self | 47 modules, 17 tasks | consistent with contenu-initial |
| T8 self | "Bonjour, Epaphrodite", J-168 | needs profile firstName 'Epaphrodite' → R3 |

Ruling R1: Project gets `kind: 'epitech'|'portfolio'|'inventaire'`, `progressManual: number|null` (0..100); project progress = done milestones/milestones if any, else progressManual/100, else 0; portfolio = kind 'portfolio' — spec v1 rule kept — cost: small schema change.
Ruling R2: seeded weekly objectives use weekStart(today)+week*7 like tasks — spec §8 relative dates — cost: none.
Ruling R3: Profile.firstName = 'Epaphrodite' (origin fourni) — user name known from NOVA/conversation — cost: editable.

## Tasks
Task 1: complete (commits 27c5f01..167d896, review clean)
Note: system npm 9.2 crashes on install → use `npx npm@11 install ...`. jest-dom pinned 6.x (vitest 4).
Task 2: complete (commits 167d896..1ef00d6, review clean)
Deferred minors (T2): /roadmap/:skillId route → T10; no matchMedia listener for system theme; --font-display also swapped (deliberate, keep); mobile drawer tab-order + Modal focus trap; visual check not done → do in final verification with browser.
Task 3: complete (commits 1ef00d6..f19e499, review clean). DEFAULT_SETTINGS in src/domain/defaults.ts (Omit<Settings, Base|'id'>). SubTask: taskId,title,done,sortOrder. WeekPlan id=weekStart.
Task 4: complete (commits f19e499..467b71c, review clean). Repo pattern: last param `database: RoadmapDB = db`.
Deferred minors (T4): patch doesn't pin origin (docstring claims it); explicit undefined in createTask input overrides defaults (→ tell T9); updateTask/deleteTask no `now` param.
Task 5: complete (commits 467b71c..4fbeaa9, review clean)
Deferred minors (T5): plannedPreparation frac not clamped for bad phase data; empty projects/steps cap prep at 0.70 (product check on Dashboard).
Ruling R4: NOVA/QuiVote/ABYSS seeded with 0 ProjectSkill (content says "à préciser"); integrity test exempts kind 'inventaire' — faithful to validated content — cost: none, user fills after inventory.
Ruling R5: internship step 4 dueDate 2027-02-28 (content "du 01/02 au 28/02") — brief's date list incomplete — cost: trivial.
Ruling R6: SQL↔Backend cycle broken: keep skill-level dep Backend requires SQL; SQL side as note on D4 — a cycle would deadlock the week generator — cost: low.
Ruling R7: multi-skill tasks/objectives keep first link + rest in description — single FK columns by design — cost: low.
Task 6: complete (commits 4fbeaa9..e991062, review clean)
Deferred minors (T6): objective:w1:0 missing skill 'A' (R7) → fold into T7; seed error leaves empty app silently (useSeed); exercise difficulties inferred.
Task 7: review approved; fix round 1 (stage dueDate<=step dueDate, deleted skills, dayOf dedupe) sent to implementer (BASE 51438ca)
Task 7: complete (commits e991062..d94452f, review clean + fix round 1 checked by controller)
Deferred minors (T7): stage dedupe by title (no stepId); rule 6 stops at first overflow (literal spec); completed modules' unvalidated exercises never proposed.
Ruling R8: no seeded task due on first-open day — keep seed faithful to validated §7 dates; Dashboard test adds its own task-du-jour; dashboard must show an empty state — cost: none.
Task 8: complete (commits d94452f..d003948, review clean)
Deferred minors (T8): today stale past midnight (no day-change refresh); silent write failures on checkbox; visual check pending (final verification).
Task 9: review Needs fixes — Critical: TaskForm firm-deadline bypass; Important: updateTask unguarded. Fix round 1 sent (FIX_BASE 7f31518).
Task 9: minor (deferred): TaskForm task+subtasks two transactions; saveSubTasks rewrites updatedAt on unchanged rows (sync churn); TaskWeek ignores tasks w/o dueDate; reschedule accepts past/same date & completed tasks; AppShell test uses global db.
Task 9: fix round 1/5 (2 addressed, 0 open — firm-deadline guard in updateTask + TaskForm; commits 7f31518..98a40f6)
Task 9: complete (commits d003948..98a40f6, review clean after 1 fix round)
Task 9: minor (deferred): form reschedule rows have empty reason.
Task 10: review Needs fixes — Important: level writable via updateSkill/createSkill; completedAt stale on exercise/criterion CRUD. Fix round 1 sent (FIX_BASE fcbb09a).
Task 10: minor (deferred): Editable swallows write errors (void); CriteriaList proof save uses closure `met`; resources edited as "titre | url" textarea; no UI add/delete for modules.
Task 10: fix round 1/5 (3 addressed, 0 open — level stripped from updateSkill/createSkill; completedAt recomputed on CRUD; orphan criterion rejected; commits fcbb09a..cbe283f)
Task 10: complete (commits 98a40f6..cbe283f, review clean after 1 fix round)
Task 10: minor (deferred): moduleId change in updateExercise/updateCriterion leaves old module stale; updateCriterion can orphan; empty-string ids pass createCriterion check (all unreachable from UI).
Ruling R9: Android settings with a web equivalent (prénom, thème, modèle Ollama, créneaux, durée stage) are applied via settingsPatch; the 6 listed go to ignoredSettings; emulator URL/default name ignored — user's own data, more useful — cost: low if preview shows it.
Task 11: complete (commits cbe283f..91a5afb, review clean)
Task 11: minor (deferred): day-field test can't catch UTC regression (pin TZ or hardcode); orphan tests missing for milestone/interview/event/workSession; ImportPreview duplicate keys; onWipe no catch; preferredDurationMonths clamped silently; error msg overstates; re-import Android overwrites edits (note in preview); main chunk 626 kB.
Task 12: complete (commits 91a5afb..30e5240, review clean)
Task 12: minor (deferred): workbox-build/window not declared in package.json; offlineReady not surfaced.
Controller browser check (preview build): 4 pages render in dark + light, skill detail OK, SW active+controlling, manifest OK, offline reload with server stopped OK. persisted() false in preview (expected without install/engagement).
FINAL REVIEW: With fixes — Important: (1) week generator ignores existing week tasks (cap 480 → 1620+ after repeated proposals) and seed module tasks not covering exercises; (2) no task delete in UI (spec §9); (3) seed updatedAt=now will lose real edits under LWW sync; (4) 1b: composite key (user_id,id), hard-clear paths need remote reset.
Ruling R10: fix (1)(2)(3) + cheap pre-1b minors (saveSubTasks churn, patch pins origin, createTask defined()) + papercuts (seed error retry, onWipe catch, TaskForm submit errors) in ONE fix wave now — cost: none.
Ruling R11: (4) recorded for the 1b plan, no code now — server PK (user_id, id text); 'remplacer'/'Tout supprimer' need a remote-reset step — cost: 1b design must include it.
Ruling R12: seed rows use fixed SEED_EPOCH updatedAt so any real edit wins under LWW; 1b tie-break for untouched seed copies = remote wins — cost: low.
FINAL fix wave dispatched (FIX_BASE 30e5240).
FINAL fix wave: 10/10 addressed (commit 98d1c04, 184 tests). Residual minors: delete error uses unstyled .is-alert; nested modal Escape closes both; seeded weeks 0-1 already at NORMALE cap → "Rien à proposer" on first open.
