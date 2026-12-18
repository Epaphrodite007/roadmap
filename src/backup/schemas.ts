/* Schémas Zod des tables, pour valider une sauvegarde au format web avant toute écriture. */
import { z } from 'zod'

export const TABLE_NAMES = [
  'profiles', 'goals', 'phases', 'skills', 'skillDependencies', 'modules', 'lessons', 'exercises',
  'criteria', 'projects', 'projectSkills', 'milestones', 'tasks', 'taskReschedules', 'subTasks',
  'weeklyObjectives', 'weekPlans', 'events', 'slotTemplates', 'internships', 'internshipSteps',
  'applications', 'interviews', 'workSessions', 'weeklyReviews', 'skillJournal', 'aiMessages', 'settings',
  'competencies', 'assessments', 'assessmentVersions', 'submissions', 'evaluationRuns', 'competencyPolicies',
  'competencyEvidence', 'competencyHistory',
] as const
export type TableName = (typeof TABLE_NAMES)[number]

const str = z.string()
const id = z.string().min(1)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date « AAAA-MM-JJ » attendue')
const time = z.string().regex(/^\d{2}:\d{2}$/, 'heure « HH:mm » attendue')
const int = z.number().int()
const category = z.enum(['EPITECH', 'APPRENTISSAGE', 'PROJETS', 'CANDIDATURES', 'ENTRETIENS', 'PERSONNEL'])
const mastery = z.enum(['A_EVALUER', 'NON_COMMENCE', 'EN_APPRENTISSAGE', 'EN_PRATIQUE', 'A_CONSOLIDER', 'MAITRISE'])
const itemState = z.enum(['A_FAIRE', 'EN_COURS', 'VALIDE'])
const assessmentKind = z.enum(['c', 'python', 'sql', 'theorie'])
const runStatus = z.enum(['EN_COURS', 'REUSSIE', 'ECHOUEE', 'SOUMISSION_INVALIDE', 'ERREUR_MOTEUR'])
const competencyStatus = z.enum(['NON_EVALUEE', 'EN_APPRENTISSAGE', 'EN_PRATIQUE', 'A_CONSOLIDER', 'MAITRISEE'])
const skillPriority = z.enum(['ELEVEE', 'INTERMEDIAIRE', 'COMPLEMENTAIRE'])

/** Les champs inconnus sont conservés (compatibilité ascendante). */
const entity = <S extends z.ZodRawShape>(shape: S) =>
  z.looseObject({
    id,
    createdAt: str,
    updatedAt: str,
    deletedAt: str.nullable(),
    origin: z.enum(['fourni', 'propose', 'utilisateur']),
    ...shape,
  })

export const TABLE_SCHEMAS: Record<TableName, z.ZodType> = {
  profiles: entity({ firstName: str, situation: str, professionalGoal: str }),
  goals: entity({
    title: str, description: str, dueDate: day.nullable(), horizon: z.enum(['court', 'moyen', 'long']),
    isPriority: z.boolean(), phaseNumber: int.nullable(), status: itemState,
  }),
  phases: entity({
    number: int.min(1).max(6), start: str, end: str, objective: str,
    priorities: z.array(str), expectedResults: z.array(str),
  }),
  skills: entity({
    code: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']), title: str, priority: skillPriority,
    objective: str, level: mastery, targetLevel: mastery, evaluationNote: str,
    resources: z.array(z.object({ title: str, url: str.nullable() })), sortOrder: z.number(),
  }),
  skillDependencies: entity({ skillId: id, requiresSkillId: id }),
  modules: entity({
    skillId: id, phaseNumbers: z.array(int), code: str, title: str, objective: str, notions: z.array(str),
    estimatedMinutes: z.number(), miniProject: str.nullable(), sortOrder: z.number(), completedAt: str.nullable(),
  }),
  lessons: entity({ moduleId: id, title: str, content: str, seen: z.boolean() }),
  exercises: entity({
    moduleId: id, statement: str, difficulty: int.min(1).max(3), codingStyle: z.boolean(),
    proofUrl: str.nullable(), state: itemState, validatedAt: str.nullable(),
  }),
  criteria: entity({
    moduleId: id.nullable(), skillId: id.nullable(), label: str, met: z.boolean(),
    metAt: str.nullable(), proof: str.nullable(),
  }),
  projects: entity({
    kind: z.enum(['epitech', 'portfolio', 'inventaire']), name: str, description: str, objective: str,
    technologies: z.array(str), features: str, deliverables: str, githubUrl: str.nullable(),
    status: z.enum(['A_VERIFIER', 'A_INVENTORIER', 'IDEE', 'EN_COURS', 'EN_PAUSE', 'TERMINE', 'PUBLIE']),
    progressManual: z.number().min(0).max(100).nullable(),
    pedagogicalGoals: str, difficulties: str, tests: str, corrections: str,
  }),
  projectSkills: entity({ projectId: id, skillId: id }),
  milestones: entity({ projectId: id, title: str, dueDate: day.nullable(), done: z.boolean() }),
  tasks: entity({
    title: str, description: str, category, priority: z.enum(['BASSE', 'NORMALE', 'HAUTE', 'URGENTE']),
    status: z.enum(['A_FAIRE', 'EN_COURS', 'EN_REVISION', 'TERMINEE']),
    startDate: day.nullable(), dueDate: day.nullable(),
    estimatedMinutes: z.number().nullable(), actualMinutes: z.number().nullable(),
    goalId: id.nullable(), skillId: id.nullable(), moduleId: id.nullable(), exerciseId: id.nullable(),
    projectId: id.nullable(), weekStart: day.nullable(), isFirmDeadline: z.boolean(),
    kind: z.enum(['libre', 'exercice', 'revision', 'projet', 'stage']), completedAt: str.nullable(),
    assessmentId: id.nullable().optional().transform((v) => v ?? null),
  }),
  taskReschedules: entity({ taskId: id, fromDate: str.nullable(), toDate: str, reason: str, at: str }),
  subTasks: entity({ taskId: id, title: str, done: z.boolean(), sortOrder: z.number() }),
  weeklyObjectives: entity({
    weekStart: day, label: str, skillId: id.nullable(), projectId: id.nullable(), done: z.boolean(),
  }),
  weekPlans: entity({ weekStart: day, load: z.enum(['FAIBLE', 'NORMALE', 'FORTE']) }),
  events: entity({
    title: str, category, start: str, end: str, allDay: z.boolean(),
    type: z.enum(['jalon', 'echeance', 'session', 'autre']), linkedTaskId: id.nullable(),
  }),
  slotTemplates: entity({ label: str, category, weekdays: z.array(int.min(1).max(7)), start: time, end: time }),
  internships: entity({
    startDesired: str, minMonths: z.number(), preferredMonths: z.number(), endLatest: str,
    applicationsStart: str, country: str,
  }),
  internshipSteps: entity({ order: z.number(), title: str, periodLabel: str, dueDate: str.nullable(), status: itemState }),
  applications: entity({
    companyName: str, sector: str, location: str, roleTitle: str, offerUrl: str.nullable(),
    appliedDate: str.nullable(), contact: str,
    status: z.enum([
      'A_RECHERCHER', 'A_PREPARER', 'CANDIDATURE_ENVOYEE', 'RELANCE_NECESSAIRE', 'ENTRETIEN_PREVU',
      'EN_ATTENTE', 'ACCEPTEE', 'REFUSEE',
    ]),
    followUpDate: str.nullable(), notes: str, documents: str,
  }),
  interviews: entity({ applicationId: id, title: str, scheduledAt: str, type: str, notes: str, outcome: str }),
  workSessions: entity({
    date: str, durationMinutes: z.number(), category, skillId: id.nullable(), taskId: id.nullable(), notes: str,
  }),
  weeklyReviews: entity({ weekStart: str, highlights: str, blockers: str, nextWeekFocus: str, aiSummary: str.nullable() }),
  skillJournal: entity({ date: str, skillId: id, text: str }),
  aiMessages: entity({
    role: z.enum(['user', 'assistant']), content: str, provider: str, proposedAction: z.unknown(),
    actionStatus: z.enum(['NONE', 'PENDING', 'ACCEPTED', 'DISMISSED']), at: str,
  }),
  settings: entity({
    id: z.literal('settings'),
    loadCaps: z.object({ FAIBLE: z.number(), NORMALE: z.number(), FORTE: z.number() }),
    priorityWeights: z.object({ ELEVEE: z.number(), INTERMEDIAIRE: z.number(), COMPLEMENTAIRE: z.number() }),
    prepMix: z.object({ skills: z.number(), projects: z.number(), internship: z.number() }),
    targetDate: day, ollamaUrl: str, ollamaModel: str.nullable(),
    theme: z.enum(['light', 'dark', 'current', 'system']), exportReminderDays: z.number(),
    firstOpenAt: str.nullable(), lastExportAt: str.nullable(),
    correcteurUrl: str.optional().transform((v) => v ?? 'http://127.0.0.1:7357'),
    correcteurToken: str.nullable().optional().transform((v) => v ?? null),
  }),
  // Contenu du moteur d'évaluation : forme structurelle vérifiée, détail du contenu laissé au moteur.
  competencies: entity({
    skillId: id, moduleId: id.nullable(), title: str, description: str, objectives: z.array(str),
    subCompetencies: z.array(z.object({ code: str, label: str })),
    level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    policyId: id, sortOrder: z.number(),
  }),
  assessments: entity({
    competencyId: id, kind: assessmentKind, title: str, currentVersionId: id,
    maxAttempts: int.nullable(), prerequisiteAssessmentIds: z.array(id), transfer: z.boolean(), sortOrder: z.number(),
  }),
  assessmentVersions: entity({ assessmentId: id, number: int, content: z.looseObject({}), contentHash: str }),
  submissions: entity({
    assessmentId: id, versionId: id, payload: z.union([z.looseObject({ files: z.array(z.looseObject({ name: str, content: str })) }), z.looseObject({ answers: z.record(z.string(), z.unknown()) })]),
    startedAt: str, submittedAt: str,
  }),
  evaluationRuns: entity({
    submissionId: id, assessmentId: id, versionId: id, contentHash: str, status: runStatus,
    results: z.array(z.looseObject({})), score: z.looseObject({}).nullable(), problems: z.array(str),
    engineError: z.looseObject({ code: str, message: str }).nullable(), tools: z.record(z.string(), z.string()),
    startedAt: str, finishedAt: str.nullable(),
  }),
  competencyPolicies: entity({
    competencyId: id, version: int,
    rules: z.looseObject({
      requiredAssessmentIds: z.array(str), minScorePerAssessment: z.number(), minPassedCount: z.number(),
      minAverage: z.number().nullable(), requireTransfer: z.boolean(), validityDays: z.number().nullable(),
    }),
  }),
  competencyEvidence: entity({ competencyId: id, runId: id, assessmentId: id, final: z.number(), recordedAt: str }),
  competencyHistory: entity({
    competencyId: id, from: competencyStatus.nullable(), to: competencyStatus, reason: str,
    runId: id.nullable(), policyVersion: int, at: str,
  }),
}

/** Tables ajoutées par la version 2 : absentes d'une sauvegarde plus ancienne, lues alors comme vides. */
export const V2_TABLES: readonly TableName[] = [
  'competencies', 'assessments', 'assessmentVersions', 'submissions', 'evaluationRuns', 'competencyPolicies',
  'competencyEvidence', 'competencyHistory',
]

/** Décrit en français le premier problème d'une validation Zod. */
export function describeIssue(error: z.ZodError): string {
  const issue = error.issues[0]
  const field = issue.path.length ? `champ « ${issue.path.join('.')} »` : 'enregistrement'
  if (issue.code === 'invalid_type' && issue.input === undefined) return `${field} manquant`
  return `${field} invalide (${issue.message})`
}
