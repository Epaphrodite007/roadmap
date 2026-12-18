// Orchestrateur : vérification de la soumission, évaluation, puis notation. Aucun statut inventé.
import { SubmissionRejected } from './evaluators/runner'
import { scoreRun } from './scoring'
import type {
  AssessmentKind, EngineError, Evaluator, ScoreOutcome, SubmissionPayload, TestResult, VersionContent,
} from './types'

export type Stage = 'verification' | 'envoi' | 'execution' | 'notation'

export type EvaluationOutcome =
  | { kind: 'invalide'; problems: string[] }
  | { kind: 'erreur-moteur'; error: EngineError }
  | { kind: 'evaluee'; results: TestResult[]; score: ScoreOutcome; tools: Record<string, string> }

export async function evaluate(
  content: VersionContent,
  payload: SubmissionPayload,
  evaluators: Record<AssessmentKind, Evaluator>,
  onStage?: (s: Stage) => void,
  signal?: AbortSignal,
): Promise<EvaluationOutcome> {
  const evaluator = evaluators[content.recipe.kind]
  onStage?.('verification')
  const problems = evaluator.checkSubmission(content, payload)
  if (problems.length > 0) return { kind: 'invalide', problems }

  onStage?.('envoi')
  onStage?.('execution')
  let run
  try {
    run = await evaluator.evaluate(content, payload, signal)
  } catch (e) {
    if (e instanceof SubmissionRejected) return { kind: 'invalide', problems: e.problems }
    return { kind: 'erreur-moteur', error: { code: 'interne', message: e instanceof Error ? e.message : String(e) } }
  }
  if (!run.ok) return { kind: 'erreur-moteur', error: run.error }

  onStage?.('notation')
  return { kind: 'evaluee', results: run.results, score: scoreRun(content, run.results), tools: run.tools }
}
