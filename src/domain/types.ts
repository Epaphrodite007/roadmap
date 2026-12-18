import type { ThemeMode } from '@/theme/theme'
import type {
  AssessmentKind, CompetencyStatus, EngineError, RunStatus, ScoreOutcome, SubmissionPayload, TestResult,
  VersionContent,
} from '@/engine/types'
import type { PolicyRules } from '@/engine/validator'

/* ---------- Énumérations (codes identiques à l'app Android) ---------- */

export type WorkCategory = 'EPITECH' | 'APPRENTISSAGE' | 'PROJETS' | 'CANDIDATURES' | 'ENTRETIENS' | 'PERSONNEL'
export const CATEGORY_LABELS: Record<WorkCategory, string> = {
  EPITECH: 'Epitech',
  APPRENTISSAGE: 'Apprentissage personnel',
  PROJETS: 'Projets',
  CANDIDATURES: 'Candidatures',
  ENTRETIENS: 'Entretiens',
  PERSONNEL: 'Personnel',
}

export type TaskPriority = 'BASSE' | 'NORMALE' | 'HAUTE' | 'URGENTE'
export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  BASSE: 'Basse',
  NORMALE: 'Normale',
  HAUTE: 'Haute',
  URGENTE: 'Urgente',
}

export type TaskStatus = 'A_FAIRE' | 'EN_COURS' | 'EN_REVISION' | 'TERMINEE'
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  A_FAIRE: 'À faire',
  EN_COURS: 'En cours',
  EN_REVISION: 'En révision',
  TERMINEE: 'Terminée',
}

export type ProjectStatus = 'A_VERIFIER' | 'A_INVENTORIER' | 'IDEE' | 'EN_COURS' | 'EN_PAUSE' | 'TERMINE' | 'PUBLIE'
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  A_VERIFIER: 'À vérifier',
  A_INVENTORIER: 'À inventorier',
  IDEE: 'Idée',
  EN_COURS: 'En cours',
  EN_PAUSE: 'En pause',
  TERMINE: 'Terminé',
  PUBLIE: 'Publié',
}

export type ApplicationStatus =
  | 'A_RECHERCHER'
  | 'A_PREPARER'
  | 'CANDIDATURE_ENVOYEE'
  | 'RELANCE_NECESSAIRE'
  | 'ENTRETIEN_PREVU'
  | 'EN_ATTENTE'
  | 'ACCEPTEE'
  | 'REFUSEE'
export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  A_RECHERCHER: 'À rechercher',
  A_PREPARER: 'À préparer',
  CANDIDATURE_ENVOYEE: 'Candidature envoyée',
  RELANCE_NECESSAIRE: 'Relance nécessaire',
  ENTRETIEN_PREVU: 'Entretien prévu',
  EN_ATTENTE: 'En attente',
  ACCEPTEE: 'Acceptée',
  REFUSEE: 'Refusée',
}

export type MasteryLevel =
  | 'A_EVALUER'
  | 'NON_COMMENCE'
  | 'EN_APPRENTISSAGE'
  | 'EN_PRATIQUE'
  | 'A_CONSOLIDER'
  | 'MAITRISE'
export const MASTERY_LABELS: Record<MasteryLevel, string> = {
  A_EVALUER: 'À évaluer',
  NON_COMMENCE: 'Non commencé',
  EN_APPRENTISSAGE: 'En apprentissage',
  EN_PRATIQUE: 'En pratique',
  A_CONSOLIDER: 'À consolider',
  MAITRISE: 'Maîtrisé',
}

export type SkillPriority = 'ELEVEE' | 'INTERMEDIAIRE' | 'COMPLEMENTAIRE'
export const SKILL_PRIORITY_LABELS: Record<SkillPriority, string> = {
  ELEVEE: 'Élevée',
  INTERMEDIAIRE: 'Intermédiaire',
  COMPLEMENTAIRE: 'Complémentaire',
}

export type ItemState = 'A_FAIRE' | 'EN_COURS' | 'VALIDE'
export const ITEM_STATE_LABELS: Record<ItemState, string> = {
  A_FAIRE: 'À faire',
  EN_COURS: 'En cours',
  VALIDE: 'Validé',
}

export type EpitechLoad = 'FAIBLE' | 'NORMALE' | 'FORTE'
export const LOAD_LABELS: Record<EpitechLoad, string> = {
  FAIBLE: 'Faible',
  NORMALE: 'Normale',
  FORTE: 'Forte',
}

export type Origin = 'fourni' | 'propose' | 'utilisateur'
export const ORIGIN_LABELS: Record<Origin, string> = {
  fourni: 'Fourni',
  propose: 'Proposé',
  utilisateur: 'Utilisateur',
}

/* ---------- Base commune ---------- */

export interface Base {
  id: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  origin: Origin
}

export type Resource = { title: string; url: string | null }

/* ---------- Entités ---------- */

export interface Profile extends Base {
  firstName: string
  situation: string
  professionalGoal: string
}

export interface Goal extends Base {
  title: string
  description: string
  dueDate: string | null
  horizon: 'court' | 'moyen' | 'long'
  isPriority: boolean
  phaseNumber: number | null
  status: ItemState
}

export interface Phase extends Base {
  number: 1 | 2 | 3 | 4 | 5 | 6
  start: string
  end: string
  objective: string
  priorities: string[]
  expectedResults: string[]
}

export interface Skill extends Base {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J'
  title: string
  priority: SkillPriority
  objective: string
  level: MasteryLevel
  targetLevel: MasteryLevel
  evaluationNote: string
  resources: Resource[]
  sortOrder: number
}

export interface SkillDependency extends Base {
  skillId: string
  requiresSkillId: string
}

export interface LearningModule extends Base {
  skillId: string
  phaseNumbers: number[]
  code: string
  title: string
  objective: string
  notions: string[]
  estimatedMinutes: number
  miniProject: string | null
  sortOrder: number
  completedAt: string | null
}

export interface Lesson extends Base {
  moduleId: string
  title: string
  content: string
  seen: boolean
}

export interface Exercise extends Base {
  moduleId: string
  statement: string
  difficulty: 1 | 2 | 3
  codingStyle: boolean
  proofUrl: string | null
  state: ItemState
  validatedAt: string | null
}

export interface Criterion extends Base {
  moduleId: string | null
  skillId: string | null
  label: string
  met: boolean
  metAt: string | null
  proof: string | null
}

export interface Project extends Base {
  kind: 'epitech' | 'portfolio' | 'inventaire'
  name: string
  description: string
  objective: string
  technologies: string[]
  features: string
  deliverables: string
  githubUrl: string | null
  status: ProjectStatus
  /** Progression saisie à la main, 0..100, ou null si calculée. */
  progressManual: number | null
  // Projets Epitech
  pedagogicalGoals: string
  difficulties: string
  tests: string
  corrections: string
}

export interface ProjectSkill extends Base {
  projectId: string
  skillId: string
}

export interface Milestone extends Base {
  projectId: string
  title: string
  dueDate: string | null
  done: boolean
}

export type TaskKind = 'libre' | 'exercice' | 'revision' | 'projet' | 'stage'

export interface Task extends Base {
  title: string
  description: string
  category: WorkCategory
  priority: TaskPriority
  status: TaskStatus
  startDate: string | null
  dueDate: string | null
  estimatedMinutes: number | null
  actualMinutes: number | null
  goalId: string | null
  skillId: string | null
  moduleId: string | null
  exerciseId: string | null
  projectId: string | null
  weekStart: string | null
  isFirmDeadline: boolean
  kind: TaskKind
  completedAt: string | null
  /** Épreuve liée (absent des anciennes lignes : lu comme null). */
  assessmentId: string | null
}

export interface TaskReschedule extends Base {
  taskId: string
  fromDate: string | null
  toDate: string
  reason: string
  at: string
}

export interface SubTask extends Base {
  taskId: string
  title: string
  done: boolean
  sortOrder: number
}

export interface WeeklyObjective extends Base {
  weekStart: string
  label: string
  skillId: string | null
  projectId: string | null
  done: boolean
}

/** `id` = `weekStart`. */
export interface WeekPlan extends Base {
  weekStart: string
  load: EpitechLoad
}

export interface CalendarEvent extends Base {
  title: string
  category: WorkCategory
  start: string
  end: string
  allDay: boolean
  type: 'jalon' | 'echeance' | 'session' | 'autre'
  linkedTaskId: string | null
}

export interface SlotTemplate extends Base {
  label: string
  category: WorkCategory
  /** 1 = lundi … 7 = dimanche. */
  weekdays: number[]
  start: string // HH:mm
  end: string // HH:mm
}

export interface Internship extends Base {
  startDesired: string
  minMonths: number
  preferredMonths: number
  endLatest: string
  applicationsStart: string
  country: string
}

export interface InternshipStep extends Base {
  order: number
  title: string
  periodLabel: string
  dueDate: string | null
  status: ItemState
}

export interface Application extends Base {
  companyName: string
  sector: string
  location: string
  roleTitle: string
  offerUrl: string | null
  appliedDate: string | null
  contact: string
  status: ApplicationStatus
  followUpDate: string | null
  notes: string
  documents: string
}

export interface Interview extends Base {
  applicationId: string
  title: string
  scheduledAt: string
  type: string
  notes: string
  outcome: string
}

export interface WorkSession extends Base {
  date: string
  durationMinutes: number
  category: WorkCategory
  skillId: string | null
  taskId: string | null
  notes: string
}

export interface WeeklyReview extends Base {
  weekStart: string
  highlights: string
  blockers: string
  nextWeekFocus: string
  aiSummary: string | null
}

export interface SkillJournalEntry extends Base {
  date: string
  skillId: string
  text: string
}

export interface AiMessage extends Base {
  role: 'user' | 'assistant'
  content: string
  provider: string
  proposedAction: unknown | null
  actionStatus: 'NONE' | 'PENDING' | 'ACCEPTED' | 'DISMISSED'
  at: string
}

export interface Settings extends Base {
  id: 'settings'
  loadCaps: Record<EpitechLoad, number>
  priorityWeights: Record<SkillPriority, number>
  prepMix: { skills: number; projects: number; internship: number }
  targetDate: string
  ollamaUrl: string
  ollamaModel: string | null
  theme: ThemeMode
  exportReminderDays: number
  firstOpenAt: string | null
  lastExportAt: string | null
  /** Correcteur local (absents des anciennes lignes : défauts appliqués à la lecture). */
  correcteurUrl: string
  correcteurToken: string | null
}

/* ---------- Moteur d'évaluation ---------- */

export interface Competency extends Base {
  skillId: string
  moduleId: string | null
  title: string
  description: string
  objectives: string[]
  subCompetencies: { code: string; label: string }[]
  level: 1 | 2 | 3 | 4 | 5
  policyId: string
  sortOrder: number
}

export interface Assessment extends Base {
  competencyId: string
  kind: AssessmentKind
  title: string
  currentVersionId: string
  maxAttempts: number | null
  prerequisiteAssessmentIds: string[]
  transfer: boolean
  sortOrder: number
}

/** Immuable après création. */
export interface AssessmentVersion extends Base {
  assessmentId: string
  number: number
  content: VersionContent
  contentHash: string
}

/** Immuable après création. */
export interface Submission extends Base {
  assessmentId: string
  versionId: string
  payload: SubmissionPayload
  startedAt: string
  submittedAt: string
}

export interface EvaluationRun extends Base {
  submissionId: string
  assessmentId: string
  versionId: string
  contentHash: string
  status: RunStatus
  results: TestResult[]
  score: ScoreOutcome | null
  problems: string[]
  engineError: EngineError | null
  tools: Record<string, string>
  startedAt: string
  finishedAt: string | null
}

export interface CompetencyPolicy extends Base {
  competencyId: string
  version: number
  rules: PolicyRules
}

export interface CompetencyEvidence extends Base {
  competencyId: string
  runId: string
  assessmentId: string
  final: number
  recordedAt: string
}

export interface CompetencyHistoryEntry extends Base {
  competencyId: string
  from: CompetencyStatus | null
  to: CompetencyStatus
  reason: string
  runId: string | null
  policyVersion: number
  at: string
}
