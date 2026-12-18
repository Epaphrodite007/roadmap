import { Link, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { alive } from '@/db/repo/base'
import { competencyStatus, getRun, listRuns } from '@/db/repo/evaluation'
import { COMPETENCY_STATUS_LABELS, TEST_STATUS_LABELS, type CategoryScore, type TestResult, type TestStatus } from '@/engine/types'
import Badge from '@/ui/Badge'
import Empty from '@/ui/Empty'
import { displayLabel, engineHint, formatDate, clipLong, formatDuration, isSecret, RUN_STATUS_LABELS } from './format'

const underFull = (c: CategoryScore) => c.applicable && c.earnedCenti < c.points * 100
const WRAP = 'max-w-[40ch] whitespace-pre-wrap [overflow-wrap:anywhere]'

/** Valeur attendue/obtenue : affichage tronqué à 300 caractères, valeur complète dans un <details>. */
function LongValue({ value }: { value: string | null }) {
  if (value === null) return <>—</>
  const { text, clipped } = clipLong(value)
  return (
    <>
      <pre className={WRAP}>{text}</pre>
      {clipped ? (
        <details>
          <summary>Valeur complète</summary>
          <pre className={WRAP}>{value}</pre>
        </details>
      ) : null}
    </>
  )
}
const points = (centi: number) => (centi / 100).toLocaleString('fr-FR')

export default function RunReport({ database = db }: { database?: RoadmapDB }) {
  const { runId = '' } = useParams()
  const data = useLive(async () => {
    const run = await getRun(runId, database)
    if (!run) return null
    const [version, assessment, runs] = await Promise.all([
      database.assessmentVersions.get(run.versionId), database.assessments.get(run.assessmentId), listRuns(run.assessmentId, database),
    ])
    if (!version || !assessment) return null
    const competency = (await database.competencies.get(assessment.competencyId)) ?? null
    const history = competency
      ? alive(await database.competencyHistory.where('competencyId').equals(competency.id).toArray()).find((h) => h.runId === run.id)
      : undefined
    const current = competency ? (await competencyStatus(competency.id, database)).status : null
    return { run, version, assessment, runs, competency, history, current }
  }, [database, runId])

  if (data === undefined) return <div role="status" className="nova-kicker">Chargement…</div>
  if (data === null) {
    return (
      <div>
        <Empty title="Rapport introuvable" />
        <Link to="/evaluations">Retour aux évaluations</Link>
      </div>
    )
  }
  const { run, version, assessment, runs, competency, history, current } = data
  const content = version.content
  const score = run.score
  const evaluated = run.status === 'REUSSIE' || run.status === 'ECHOUEE'
  const hint = run.engineError ? engineHint(run.engineError.code) : null

  // Lacune récurrente : même catégorie sous 100 % sur ce run et sur le run évalué précédent.
  const previous = runs.find((r) => (r.status === 'REUSSIE' || r.status === 'ECHOUEE') && r.score !== null && r.startedAt < run.startedAt)
  const toReview = score ? score.categories.filter(underFull) : []
  const recurrent = new Set(
    toReview
      .filter((c) => previous?.score?.categories.some((p) => p.id === c.id && underFull(p)))
      .map((c) => c.id),
  )
  const lessons = competency ? `/roadmap/${competency.skillId}${competency.moduleId ? `#mod-${competency.moduleId}` : ''}` : '/roadmap'

  const resultsOf = (categoryId: string): TestResult[] => run.results.filter((r) => r.categoryId === categoryId)
  const counts = score?.counts
  const statusTone = run.status === 'REUSSIE' ? 'ok' : run.status === 'ECHOUEE' ? 'alert' : run.status === 'EN_COURS' ? 'neutral' : 'warn'

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="back-link">
          <Link to={`/evaluations/${assessment.id}`}><ChevronLeft aria-hidden="true" />Retour à l’épreuve</Link>
        </p>
        <h1 className="nova-page-title">Rapport : {assessment.title}</h1>
        <p className="roadmap-hint">
          {competency ? `${competency.title} · ` : ''}{formatDate(run.startedAt)} · durée {formatDuration(run.startedAt, run.finishedAt)}
        </p>
        <p>
          <Badge tone={statusTone}>{RUN_STATUS_LABELS[run.status]}</Badge>
        </p>
        {evaluated && score ? <p className="nova-page-title">{score.final}/100</p> : null}
      </header>

      {run.status === 'SOUMISSION_INVALIDE' ? (
        <section className="panel" aria-label="Problèmes de soumission">
          <h2 className="panel-title">Problèmes de la soumission</h2>
          <p className="roadmap-hint">Rien n’a été noté : cette tentative ne compte pas.</p>
          <ul className="item-list">{run.problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      ) : null}

      {run.status === 'ERREUR_MOTEUR' && run.engineError ? (
        <section className="panel" aria-label="Erreur du moteur">
          <h2 className="panel-title">Aucune note</h2>
          <p role="alert">{run.engineError.message}</p>
          {hint === 'correcteur' && !run.engineError.message.includes('npm run correcteur') ? (
            <p className="roadmap-hint">Démarre le correcteur sur ton PC avec <code>npm run correcteur</code>.</p>
          ) : null}
          {hint === 'jeton' ? <p className="roadmap-hint">Vérifie le jeton dans <Link to="/parametres">Paramètres</Link>.</p> : null}
          <p className="roadmap-hint">Cette tentative n’est ni un échec ni une réussite : elle n’est pas comptée.</p>
        </section>
      ) : null}

      {run.status === 'ECHOUEE' && score ? (
        <section className="panel" aria-label="Motif d’échec">
          <h2 className="panel-title">Motif d’échec</h2>
          {score.eliminatory.length > 0 ? (
            <>
              <p>Test éliminatoire non réussi :</p>
              <ul className="item-list">
                {score.eliminatory.map((e) => (
                  <li key={e.testId}>{displayLabel(content, e)} — {TEST_STATUS_LABELS[e.status]}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>Note de {score.final} sur 100, sous le seuil de {content.threshold}.</p>
          )}
        </section>
      ) : null}

      {evaluated && score ? (
        <>
          {counts ? (
            <p className="roadmap-hint">
              {(Object.keys(counts) as TestStatus[]).filter((s) => counts[s] > 0 || s === 'PASS' || s === 'FAIL')
                .map((s) => `${TEST_STATUS_LABELS[s]} : ${counts[s]}`).join(' · ')}
            </p>
          ) : null}

          {score.categories.map((cat) => (
            <section key={cat.id} className="panel" aria-label={`Catégorie ${cat.label}`}>
              <div className="panel-header">
                <h2 className="panel-title">{cat.label}</h2>
                <span className="roadmap-hint">{cat.applicable ? `${points(cat.earnedCenti)} sur ${cat.points} points` : 'Non applicable'}</span>
              </div>
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr><th>Test</th><th>Statut</th><th>Attendu</th><th>Obtenu</th><th>Commentaire</th><th>Durée</th></tr>
                </thead>
                <tbody>
                  {resultsOf(cat.id).map((r) => {
                    const secret = isSecret(content, r.testId)
                    return (
                      <tr key={r.testId}>
                        <td>{displayLabel(content, r)}</td>
                        <td>{TEST_STATUS_LABELS[r.status]}</td>
                        {secret ? (
                          <td colSpan={3} className="roadmap-hint">Détail non communiqué</td>
                        ) : (
                          <>
                            <td><LongValue value={r.expected} /></td>
                            <td>
                              <LongValue value={r.obtained} />
                              {r.diagnostic ? (
                                <details>
                                  <summary>Diagnostic</summary>
                                  <pre className={WRAP}>{r.diagnostic}</pre>
                                </details>
                              ) : null}
                            </td>
                            <td>{r.comment !== TEST_STATUS_LABELS[r.status] ? r.comment : ''}</td>
                          </>
                        )}
                        <td>{r.durationMs} ms</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </section>
          ))}

          {toReview.length > 0 ? (
            <section className="panel" aria-label="Points à revoir">
              <h2 className="panel-title">Points à revoir</h2>
              <ul className="item-list">
                {toReview.map((c) => (
                  <li key={c.id}>
                    <Link to={lessons}>{c.label} — revoir les leçons du module</Link>
                    {recurrent.has(c.id) ? <p className="roadmap-hint">Lacune récurrente : reprends les leçons du module</p> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {current !== null ? (
            <p>
              {history ? 'Statut de la compétence après cette évaluation' : 'Statut de la compétence (actuel)'} :{' '}
              <Badge tone={(history?.to ?? current) === 'MAITRISEE' ? 'ok' : 'neutral'}>{COMPETENCY_STATUS_LABELS[history?.to ?? current]}</Badge>
            </p>
          ) : null}
        </>
      ) : null}

      <p className="roadmap-hint">
        Épreuve : version {version.number} (empreinte {run.contentHash.slice(0, 8)})
        {Object.keys(run.tools).length > 0
          ? ` · Outils : ${Object.entries(run.tools).map(([k, v]) => `${k} ${v}`).join(', ')}`
          : ''}
      </p>
    </div>
  )
}
