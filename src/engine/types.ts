// Contrat commun du moteur d'évaluation : types purs, sans React ni Dexie.

export type AssessmentKind = 'c' | 'python' | 'sql' | 'theorie'
export type TestStatus = 'PASS' | 'FAIL' | 'ERROR' | 'TIMEOUT' | 'SKIPPED' | 'NOT_APPLICABLE'
export type RunStatus = 'EN_COURS' | 'REUSSIE' | 'ECHOUEE' | 'SOUMISSION_INVALIDE' | 'ERREUR_MOTEUR'
export type CompetencyStatus =
  | 'NON_EVALUEE'
  | 'EN_APPRENTISSAGE'
  | 'EN_PRATIQUE'
  | 'A_CONSOLIDER'
  | 'MAITRISEE'

export const COMPETENCY_STATUS_LABELS: Record<CompetencyStatus, string> = {
  NON_EVALUEE: 'Non évaluée',
  EN_APPRENTISSAGE: 'En apprentissage',
  EN_PRATIQUE: 'En pratique',
  A_CONSOLIDER: 'À consolider',
  MAITRISEE: 'Maîtrisée',
}

export const TEST_STATUS_LABELS: Record<TestStatus, string> = {
  PASS: 'Réussi',
  FAIL: 'Échoué',
  ERROR: 'Erreur',
  TIMEOUT: 'Temps dépassé',
  SKIPPED: 'Non exécuté',
  NOT_APPLICABLE: 'Non applicable',
}

export interface RubricCategory { id: string; label: string; points: number }

interface TestBase {
  id: string
  label: string
  description: string
  categoryId: string
  weight: number
  critical: boolean
  public: boolean
}

export interface ExecTest extends TestBase {
  argv: string[]
  stdin: string
  expectStdout: string | null
  expectExit: number
  memcheck: boolean
}

// query null = résultat de la requête soumise ; sinon requête de contrôle exécutée après.
export type SqlCheck = {
  columns: string[]
  rows: (string | number | null)[][]
  ordered: boolean
  query: string | null
}
export interface SqlTest extends TestBase { setupSql: string; check: SqlCheck }

export type TheoryAnswer =
  | { type: 'choix'; options: string[]; correct: number[] } // ensemble exact ; un seul élément = choix unique
  | { type: 'texte'; accepted: string[] }
  | { type: 'ip'; value: string }
  | { type: 'nombre'; value: number }
export interface TheoryTest extends TestBase { prompt: string; answer: TheoryAnswer }

export type TestCase = ExecTest | SqlTest | TheoryTest

export interface SubmittedFile { name: string; content: string }

export type Recipe =
  | { kind: 'c'; cflags: string[]; support: SubmittedFile[]; style: boolean }
  | { kind: 'python'; support: SubmittedFile[] }
  | { kind: 'sql'; schemaSql: string }
  | { kind: 'theorie' }

export type SubmissionPayload =
  | { files: SubmittedFile[] }
  | { answers: Record<string, string | number[]> }

export interface VersionContent {
  subject: string
  objectives: string[]
  instructions: string
  allowedResources: string[]
  forbiddenResources: string[]
  expectedFiles: string[] // vide pour la théorie
  estimatedMinutes: number
  maxMinutes: number | null
  rubric: RubricCategory[]
  threshold: number
  tests: TestCase[]
  recipe: Recipe
}

export interface TestResult {
  testId: string
  label: string
  description: string
  categoryId: string
  weight: number
  critical: boolean
  status: TestStatus
  expected: string | null
  obtained: string | null
  comment: string
  durationMs: number
  diagnostic: string | null
}

export interface EngineError {
  code:
    | 'correcteur-injoignable'
    | 'jeton-refuse'
    | 'isolation-indisponible'
    | 'recette-invalide'
    | 'interne'
    | 'interrompue'
  message: string
}

export interface CategoryScore {
  id: string
  label: string
  points: number
  earnedCenti: number
  applicable: boolean
}

export interface ScoreOutcome {
  rawCenti: number // somme centièmes, ramenée sur 100 points applicables
  final: number // entier 0–100
  passed: boolean
  eliminatory: { testId: string; label: string; status: TestStatus }[]
  categories: CategoryScore[]
  counts: Record<TestStatus, number>
}

export interface Evaluator {
  kind: AssessmentKind
  /** Problèmes de soumission, en français ; [] = OK. */
  checkSubmission(content: VersionContent, payload: SubmissionPayload): string[]
  evaluate(
    content: VersionContent,
    payload: SubmissionPayload,
    signal?: AbortSignal,
  ): Promise<
    | { ok: true; results: TestResult[]; tools: Record<string, string> }
    | { ok: false; error: EngineError }
  >
}
