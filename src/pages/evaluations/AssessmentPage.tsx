import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { attemptsUsed, getAssessmentWithVersion, listRuns, runAttempt } from '@/db/repo/evaluation'
import type { Assessment, AssessmentVersion, EvaluationRun } from '@/domain/types'
import type { AssessmentKind, Evaluator, SubmissionPayload, SubmittedFile, TheoryTest } from '@/engine/types'
import type { Stage } from '@/engine/orchestrator'
import Badge from '@/ui/Badge'
import Button from '@/ui/Button'
import Empty from '@/ui/Empty'
import CodeEditor from './CodeEditor'
import { useEvaluators } from './evaluators'
import { formatDate, KIND_LABELS, RUN_STATUS_LABELS, STAGE_LABELS } from './format'
import TheoryForm from './TheoryForm'

type Answers = Record<string, string | number[]>
interface Draft { files?: SubmittedFile[]; answers?: Answers }

const draftKey = (assessmentId: string) => `evaluation-brouillon:${assessmentId}`

function readDraft(assessmentId: string): Draft {
  try {
    return JSON.parse(sessionStorage.getItem(draftKey(assessmentId)) ?? '{}') as Draft
  } catch {
    return {}
  }
}

const isTheory = (t: unknown): t is TheoryTest => typeof t === 'object' && t !== null && 'prompt' in t && 'answer' in t

interface Props { database?: RoadmapDB; evaluators?: Record<AssessmentKind, Evaluator> }

export default function AssessmentPage({ database = db, evaluators }: Props) {
  const { assessmentId = '' } = useParams()
  const own = useEvaluators(database)
  const data = useLive(async () => {
    const found = await getAssessmentWithVersion(assessmentId, database)
    if (!found) return null
    const runs = await listRuns(assessmentId, database)
    const used = await attemptsUsed(assessmentId, database)
    const unmet: string[] = []
    for (const id of found.assessment.prerequisiteAssessmentIds) {
      if (!(await listRuns(id, database)).some((r) => r.status === 'REUSSIE')) {
        unmet.push((await database.assessments.get(id))?.title ?? id)
      }
    }
    return { ...found, runs, used, unmet }
  }, [database, assessmentId])

  if (data === undefined) return <div role="status" className="nova-kicker">Chargement…</div>
  if (data === null) {
    return (
      <div>
        <Empty title="Épreuve introuvable" />
        <Link to="/evaluations">Retour aux évaluations</Link>
      </div>
    )
  }
  return <Epreuve key={assessmentId} data={data} database={database} evaluators={evaluators ?? own} />
}

interface PageData { assessment: Assessment; version: AssessmentVersion; runs: EvaluationRun[]; used: number; unmet: string[] }

function Epreuve({ data, database, evaluators }: { data: PageData; database: RoadmapDB; evaluators: Record<AssessmentKind, Evaluator> }) {
  const { assessment, version, runs, used, unmet } = data
  const { content } = version
  const navigate = useNavigate()
  const theory = content.recipe.kind === 'theorie'
  const questions = content.tests.filter(isTheory)
  const hidden = content.tests.filter((t) => !t.public).length
  const publicTests = content.tests.filter((t) => t.public)

  const [files, setFiles] = useState<SubmittedFile[]>(() => {
    const saved = readDraft(assessment.id).files ?? []
    const base = content.expectedFiles.map((name) => ({ name, content: saved.find((f) => f.name === name)?.content ?? '' }))
    return [...base, ...saved.filter((f) => !content.expectedFiles.includes(f.name))]
  })
  const [answers, setAnswers] = useState<Answers>(() => readDraft(assessment.id).answers ?? {})
  const [running, setRunning] = useState(false)
  const [stage, setStage] = useState<Stage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)
  const [selected, setSelected] = useState<string[]>([])

  const save = (draft: Draft) => sessionStorage.setItem(draftKey(assessment.id), JSON.stringify(draft))
  const changeFiles = (next: SubmittedFile[]) => { setFiles(next); save({ files: next }) }
  const changeAnswers = (next: Answers) => { setAnswers(next); save({ answers: next }) }

  const max = assessment.maxAttempts
  const left = max === null ? null : Math.max(0, max - used)
  const blocked = left === 0 ? 'Nombre maximal de tentatives atteint : plus de soumission possible.' : null
  const prereq = unmet.length > 0

  async function submit() {
    // Garde synchrone : deux clics dans le même tick ne lancent qu'une exécution.
    if (inFlight.current) return
    inFlight.current = true
    setRunning(true)
    setError(null)
    // Un fichier vide est un fichier manquant : le moteur le signalera.
    const payload: SubmissionPayload = theory
      ? { answers: Object.fromEntries(Object.entries(answers).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v.trim() !== ''))) }
      : { files: files.filter((f) => f.content.trim() !== '') }
    try {
      const run = await runAttempt(assessment.id, payload, evaluators, { onStage: setStage }, database)
      navigate(`/evaluations/rapport/${run.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      inFlight.current = false
      setRunning(false)
      setStage(null)
    }
  }

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 2 ? s : [...s, id]))
  const ordered = [...selected].map((id) => runs.find((r) => r.id === id)!).sort((a, b) => a.startedAt.localeCompare(b.startedAt))

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="back-link">
          <Link to="/evaluations"><ChevronLeft aria-hidden="true" />Évaluations</Link>
        </p>
        <h1 className="nova-page-title">{assessment.title}</h1>
        <p><Badge>{KIND_LABELS[assessment.kind]}</Badge> <span className="roadmap-hint">Version {version.number}</span></p>
      </header>

      <section className="panel" aria-label="Sujet">
        <h2 className="panel-title">Sujet</h2>
        <p style={{ whiteSpace: 'pre-wrap' }}>{content.subject}</p>
        <h3 className="nova-section-title">Objectifs</h3>
        <ul className="item-list">{content.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className="nova-section-title">Consignes</h3>
        <p style={{ whiteSpace: 'pre-wrap' }}>{content.instructions}</p>
        <h3 className="nova-section-title">Ressources autorisées</h3>
        <ul className="item-list">{content.allowedResources.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className="nova-section-title">Ressources interdites</h3>
        <ul className="item-list">{content.forbiddenResources.map((o) => <li key={o}>{o}</li>)}</ul>
        <p className="roadmap-hint">
          Durée estimée : {content.estimatedMinutes} min
          {content.maxMinutes !== null ? ` (limite ${content.maxMinutes} min)` : ''}. Seuil : {content.threshold} sur 100, sans test éliminatoire en échec.
        </p>
      </section>

      <section className="panel" aria-label="Barème">
        <h2 className="panel-title">Barème</h2>
        <ul className="item-list">{content.rubric.map((c) => <li key={c.id}>{c.label} — {c.points} points</li>)}</ul>
      </section>

      {!theory ? (
        <section className="panel" aria-label="Tests">
          <h2 className="panel-title">Tests publics</h2>
          <ul className="item-list">
            {publicTests.map((t) => (
              <li key={t.id}>
                <strong>{t.label}</strong>
                {t.critical ? <> <Badge tone="warn">Éliminatoire</Badge></> : null}
                <p className="roadmap-hint">{t.description}</p>
              </li>
            ))}
          </ul>
          {hidden > 0 ? <p className="roadmap-hint">{`+ ${hidden} test${hidden > 1 ? 's' : ''} caché${hidden > 1 ? 's' : ''}`}</p> : null}
        </section>
      ) : null}

      <section className="panel" aria-label="Ta réponse">
        <h2 className="panel-title">{theory ? 'Tes réponses' : 'Ton code'}</h2>
        {theory ? (
          <TheoryForm questions={questions} answers={answers} onChange={changeAnswers} disabled={running} />
        ) : (
          <CodeEditor files={files} onChange={changeFiles} disabled={running} />
        )}
        {left !== null ? <p className="roadmap-hint">{`Tentatives restantes : ${left} sur ${max}`}</p> : null}
        {blocked ? <p role="status">{blocked}</p> : null}
        {prereq ? <ul className="item-list">{unmet.map((t) => <li key={t}>Prérequis : réussir {t}</li>)}</ul> : null}
        {error ? <p role="alert">{error}</p> : null}
        <div className="flex items-center gap-3">
          <Button onClick={() => void submit()} disabled={running || left === 0 || prereq}>
            {running ? 'Évaluation en cours…' : 'Soumettre'}
          </Button>
          {stage ? <span role="status" className="roadmap-hint">{STAGE_LABELS[stage]}</span> : null}
        </div>
      </section>

      <section className="panel" aria-label="Historique">
        <h2 className="panel-title">Historique des tentatives</h2>
        {runs.length === 0 ? (
          <p className="roadmap-hint">Aucune tentative pour l’instant.</p>
        ) : (
          <>
            <ul className="item-list">
              {runs.map((r) => (
                <li key={r.id}>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Comparer la tentative du ${formatDate(r.startedAt)}`}
                      checked={selected.includes(r.id)}
                      onChange={() => toggle(r.id)}
                    />{' '}
                    {formatDate(r.startedAt)}
                  </label>{' '}
                  <Badge tone={r.status === 'REUSSIE' ? 'ok' : r.status === 'ECHOUEE' ? 'alert' : 'neutral'}>{RUN_STATUS_LABELS[r.status]}</Badge>
                  {r.score ? <span> {r.score.final}/100</span> : null}{' '}
                  <Link to={`/evaluations/rapport/${r.id}`}>Rapport</Link>
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              disabled={ordered.length !== 2}
              onClick={() => navigate(`/evaluations/comparer/${ordered[0].id}/${ordered[1].id}`)}
            >
              Comparer
            </Button>
          </>
        )}
      </section>
    </div>
  )
}
