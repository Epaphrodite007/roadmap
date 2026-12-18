import { db, type RoadmapDB } from '@/db/db'
import { alive, patch, put, stamp } from '@/db/repo/base'
import { DEFAULT_SETTINGS } from '@/domain/defaults'
import type {
  Assessment, AssessmentVersion, Competency, CompetencyEvidence, CompetencyHistoryEntry, EvaluationRun,
} from '@/domain/types'
import { evaluate, type Stage } from '@/engine/orchestrator'
import type { AssessmentKind, CompetencyStatus, Evaluator, SubmissionPayload } from '@/engine/types'
import { computeCompetencyStatus, type RunFact } from '@/engine/validator'
import { getSettings, updateSettings } from './settings'

/* ---------- Lectures ---------- */

export async function listAssessments(competencyId?: string, database: RoadmapDB = db): Promise<Assessment[]> {
  const rows = alive(await database.assessments.toArray())
  return rows
    .filter((a) => competencyId === undefined || a.competencyId === competencyId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function getAssessmentWithVersion(
  assessmentId: string,
  database: RoadmapDB = db,
): Promise<{ assessment: Assessment; version: AssessmentVersion } | null> {
  const assessment = await database.assessments.get(assessmentId)
  if (!assessment || assessment.deletedAt !== null) return null
  const version = await database.assessmentVersions.get(assessment.currentVersionId)
  if (!version) return null
  return { assessment, version }
}

export async function listRuns(assessmentId: string, database: RoadmapDB = db): Promise<EvaluationRun[]> {
  const rows = await database.evaluationRuns.where('assessmentId').equals(assessmentId).toArray()
  return alive(rows).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

export async function getRun(runId: string, database: RoadmapDB = db): Promise<EvaluationRun | null> {
  const run = await database.evaluationRuns.get(runId)
  return run && run.deletedAt === null ? run : null
}

export async function listCompetencies(skillId?: string, database: RoadmapDB = db): Promise<Competency[]> {
  return alive(await database.competencies.toArray())
    .filter((c) => skillId === undefined || c.skillId === skillId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function getCorrecteurConfig(
  database: RoadmapDB = db,
): Promise<{ url: string; token: string | null }> {
  const s = await getSettings(database)
  return { url: s.correcteurUrl ?? DEFAULT_SETTINGS.correcteurUrl, token: s.correcteurToken ?? null }
}

export async function setCorrecteurConfig(
  config: { url: string; token: string | null },
  database: RoadmapDB = db,
): Promise<void> {
  await updateSettings({ correcteurUrl: config.url, correcteurToken: config.token }, database)
}

/* ---------- Tentatives ---------- */

/** Tentatives comptées : REUSSIE et ECHOUEE seulement. */
export async function attemptsUsed(assessmentId: string, database: RoadmapDB = db): Promise<number> {
  const runs = await listRuns(assessmentId, database)
  return runs.filter((r) => r.status === 'REUSSIE' || r.status === 'ECHOUEE').length
}

export async function runAttempt(
  assessmentId: string,
  payload: SubmissionPayload,
  evaluators: Record<AssessmentKind, Evaluator>,
  opts: { onStage?: (s: Stage) => void; now?: () => string } = {},
  database: RoadmapDB = db,
): Promise<EvaluationRun> {
  const now = opts.now ?? (() => new Date().toISOString())
  const found = await getAssessmentWithVersion(assessmentId, database)
  if (!found) throw new Error('Épreuve introuvable')
  const { assessment, version } = found

  // Contrôles avant toute écriture.
  if (assessment.maxAttempts !== null && (await attemptsUsed(assessmentId, database)) >= assessment.maxAttempts) {
    throw new Error('Nombre maximal de tentatives atteint')
  }
  for (const prereqId of assessment.prerequisiteAssessmentIds) {
    const runs = await listRuns(prereqId, database)
    if (!runs.some((r) => r.status === 'REUSSIE')) {
      const prereq = await database.assessments.get(prereqId)
      throw new Error(`Prérequis non réussi : ${prereq?.title ?? prereqId}`)
    }
  }

  const startedAt = now()
  const submission = await put(
    database.submissions,
    stamp({ assessmentId, versionId: version.id, payload, startedAt, submittedAt: startedAt }, 'utilisateur', startedAt),
  )
  const run = await put(
    database.evaluationRuns,
    stamp(
      {
        submissionId: submission.id, assessmentId, versionId: version.id, contentHash: version.contentHash,
        status: 'EN_COURS' as const, results: [], score: null, problems: [], engineError: null, tools: {},
        startedAt, finishedAt: null,
      },
      'utilisateur',
      startedAt,
    ),
  )

  let outcome
  try {
    outcome = await evaluate(version.content, payload, evaluators, opts.onStage)
  } catch (e) {
    // Jamais de run laissé EN_COURS : l'exception devient une erreur moteur.
    const message = e instanceof Error ? e.message : String(e)
    return patch(
      database.evaluationRuns,
      run.id,
      { status: 'ERREUR_MOTEUR', score: null, engineError: { code: 'interne', message }, finishedAt: now() },
      now(),
    )
  }

  const finishedAt = now()
  let finished: EvaluationRun
  if (outcome.kind === 'invalide') {
    finished = await patch(
      database.evaluationRuns, run.id, { status: 'SOUMISSION_INVALIDE', problems: outcome.problems, finishedAt }, finishedAt,
    )
  } else if (outcome.kind === 'erreur-moteur') {
    finished = await patch(
      database.evaluationRuns, run.id, { status: 'ERREUR_MOTEUR', engineError: outcome.error, score: null, finishedAt }, finishedAt,
    )
  } else {
    finished = await patch(
      database.evaluationRuns,
      run.id,
      {
        status: outcome.score.passed ? 'REUSSIE' : 'ECHOUEE',
        results: outcome.results, score: outcome.score, tools: outcome.tools, finishedAt,
      },
      finishedAt,
    )
    await recomputeCompetency(assessment.competencyId, finishedAt, database, finished.id)
  }
  return finished
}

/** Délai au-delà duquel un run EN_COURS est considéré abandonné (un run récent peut tourner dans un autre onglet). */
const INTERRUPTED_AFTER_MS = 10 * 60_000

/** Au démarrage : un run resté EN_COURS depuis plus de 10 minutes (onglet fermé) devient une erreur moteur, non comptée. */
export async function recoverInterruptedRuns(database: RoadmapDB = db): Promise<number> {
  const now = new Date().toISOString()
  const limit = Date.parse(now) - INTERRUPTED_AFTER_MS
  const stuck = alive(await database.evaluationRuns.where('status').equals('EN_COURS').toArray())
    .filter((r) => Date.parse(r.startedAt) < limit)
  for (const r of stuck) {
    await patch(
      database.evaluationRuns,
      r.id,
      {
        status: 'ERREUR_MOTEUR', score: null, finishedAt: now,
        engineError: { code: 'interrompue', message: 'Évaluation interrompue avant la fin (page fermée ou rechargée).' },
      },
      now,
    )
  }
  return stuck.length
}

/* ---------- Compétences ---------- */

function latestHistory(entries: CompetencyHistoryEntry[]): CompetencyHistoryEntry | undefined {
  return [...entries].sort((a, b) => a.at.localeCompare(b.at) || a.createdAt.localeCompare(b.createdAt)).at(-1)
}

export async function recomputeCompetency(
  competencyId: string,
  now: string,
  database: RoadmapDB = db,
  triggerRunId: string | null = null,
): Promise<CompetencyStatus> {
  return database.transaction(
    'rw',
    [
      database.competencies, database.competencyPolicies, database.assessments, database.evaluationRuns,
      database.competencyEvidence, database.competencyHistory, database.lessons, database.exercises,
    ],
    async () => {
      const competency = await database.competencies.get(competencyId)
      if (!competency) throw new Error(`Compétence introuvable : ${competencyId}`)
      const policy = await database.competencyPolicies.get(competency.policyId)
      if (!policy) throw new Error(`Politique introuvable : ${competency.policyId}`)

      const assessments = alive(await database.assessments.where('competencyId').equals(competencyId).toArray())
      const transferById = new Map(assessments.map((a) => [a.id, a.transfer]))
      const allRuns = alive(await database.evaluationRuns.toArray())
      const runs = allRuns.filter(
        (r) => transferById.has(r.assessmentId) && (r.status === 'REUSSIE' || r.status === 'ECHOUEE') && r.score !== null,
      )
      const facts: RunFact[] = runs.map((r) => ({
        assessmentId: r.assessmentId,
        status: r.status as 'REUSSIE' | 'ECHOUEE',
        final: r.score!.final,
        finishedAt: r.finishedAt ?? r.startedAt,
        transfer: transferById.get(r.assessmentId) === true,
      }))

      let moduleStarted = false
      if (competency.moduleId) {
        const lessons = alive(await database.lessons.where('moduleId').equals(competency.moduleId).toArray())
        const exercises = alive(await database.exercises.where('moduleId').equals(competency.moduleId).toArray())
        moduleStarted = lessons.some((l) => l.seen) || exercises.some((e) => e.state !== 'A_FAIRE')
      }

      const history = alive(await database.competencyHistory.where('competencyId').equals(competencyId).toArray())
      const everMastered = history.some((h) => h.to === 'MAITRISEE')
      const outcome = computeCompetencyStatus({ rules: policy.rules, runs: facts, moduleStarted, everMastered, now })

      const last = latestHistory(history)
      const from = last?.to ?? 'NON_EVALUEE'
      if (outcome.status !== from) {
        const triggering = triggerRunId ?? [...runs].sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))[0]?.id ?? null
        await put(
          database.competencyHistory,
          stamp(
            {
              competencyId, from: last?.to ?? null, to: outcome.status, reason: outcome.reason,
              runId: triggering, policyVersion: policy.version, at: now,
            },
            'utilisateur',
            now,
          ),
        )
      }

      const evidence = alive(await database.competencyEvidence.where('competencyId').equals(competencyId).toArray())
      const withEvidence = new Set(evidence.map((e) => e.runId))
      for (const r of runs) {
        if (r.status !== 'REUSSIE' || withEvidence.has(r.id)) continue
        const entry: Omit<CompetencyEvidence, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'origin'> = {
          competencyId, runId: r.id, assessmentId: r.assessmentId, final: r.score!.final,
          recordedAt: r.finishedAt ?? now,
        }
        await put(database.competencyEvidence, stamp(entry, 'utilisateur', now))
      }
      return outcome.status
    },
  )
}

export async function competencyStatus(
  competencyId: string,
  database: RoadmapDB = db,
): Promise<{ status: CompetencyStatus; unmet: string[] }> {
  const history = alive(await database.competencyHistory.where('competencyId').equals(competencyId).toArray())
  const status = latestHistory(history)?.to ?? 'NON_EVALUEE'
  const competency = await database.competencies.get(competencyId)
  const policy = competency ? await database.competencyPolicies.get(competency.policyId) : undefined
  if (!competency || !policy) return { status, unmet: [] }

  const assessments = alive(await database.assessments.where('competencyId').equals(competencyId).toArray())
  const transferById = new Map(assessments.map((a) => [a.id, a.transfer]))
  const runs = alive(await database.evaluationRuns.toArray()).filter(
    (r) => transferById.has(r.assessmentId) && (r.status === 'REUSSIE' || r.status === 'ECHOUEE') && r.score !== null,
  )
  const facts: RunFact[] = runs.map((r) => ({
    assessmentId: r.assessmentId, status: r.status as 'REUSSIE' | 'ECHOUEE', final: r.score!.final,
    finishedAt: r.finishedAt ?? r.startedAt, transfer: transferById.get(r.assessmentId) === true,
  }))
  const required = await database.assessments.bulkGet(policy.rules.requiredAssessmentIds)
  const assessmentTitles: Record<string, string> = {}
  for (const a of required) if (a) assessmentTitles[a.id] = a.title
  const { unmet } = computeCompetencyStatus({
    rules: policy.rules, runs: facts, moduleStarted: false, assessmentTitles,
    everMastered: history.some((h) => h.to === 'MAITRISEE'), now: new Date().toISOString(),
  })
  return { status, unmet }
}

export async function skillDemonstrated(skillId: string, database: RoadmapDB = db): Promise<boolean> {
  const competencies = await listCompetencies(skillId, database)
  if (competencies.length === 0) return false
  for (const c of competencies) {
    if ((await competencyStatus(c.id, database)).status !== 'MAITRISEE') return false
  }
  return true
}
