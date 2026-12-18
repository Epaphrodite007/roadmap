import { Link } from 'react-router-dom'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { alive } from '@/db/repo/base'
import { competencyStatus, listAssessments, listCompetencies } from '@/db/repo/evaluation'
import { listSkills } from '@/db/repo/learning'
import { COMPETENCY_STATUS_LABELS, type CompetencyStatus } from '@/engine/types'
import Badge from '@/ui/Badge'
import Empty from '@/ui/Empty'
import { formatDate } from './format'

interface Props { database?: RoadmapDB }

/** Ordre d'affichage et intitulé de chaque groupe. */
const GROUPS: { status: CompetencyStatus; title: string }[] = [
  { status: 'MAITRISEE', title: 'Maîtrisées' },
  { status: 'EN_PRATIQUE', title: 'En pratique' },
  { status: 'A_CONSOLIDER', title: 'À consolider' },
  { status: 'EN_APPRENTISSAGE', title: 'En apprentissage' },
  { status: 'NON_EVALUEE', title: 'Non évaluées' },
]

const RECENT = 5

/**
 * Profil de compétences : lecture seule. Chaque statut vient du moteur (`competencyStatus`),
 * rien n'est modifiable ici.
 */
export default function CompetencyProfile({ database = db }: Props) {
  const data = useLive(async () => {
    const [skills, competencies, assessments, runs, evidence, history] = await Promise.all([
      listSkills(database), listCompetencies(undefined, database), listAssessments(undefined, database),
      database.evaluationRuns.toArray().then(alive),
      database.competencyEvidence.toArray().then(alive),
      database.competencyHistory.toArray().then(alive),
    ])
    const statuses = new Map(
      await Promise.all(competencies.map(async (c) => [c.id, await competencyStatus(c.id, database)] as const)),
    )
    return { skills, competencies, assessments, runs, evidence, history, statuses }
  }, [database])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  const { skills, competencies, assessments, runs, evidence, history, statuses } = data
  const titleOf = new Map(competencies.map((c) => [c.id, c.title]))
  const assessmentTitle = new Map(assessments.map((a) => [a.id, a.title]))
  const statusOf = (id: string): CompetencyStatus => statuses.get(id)?.status ?? 'NON_EVALUEE'

  const lastEvidence = (competencyId: string): string | null =>
    evidence.filter((e) => e.competencyId === competencyId).map((e) => e.recordedAt).sort().at(-1) ?? null

  // Seules REUSSIE et ECHOUEE sont des évaluations : une erreur moteur n'en est pas une.
  const recent = runs
    .filter((r) => r.status === 'REUSSIE' || r.status === 'ECHOUEE')
    .sort((a, b) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt))
    .slice(0, RECENT)
  const changes = [...history].sort((a, b) => b.at.localeCompare(a.at) || b.createdAt.localeCompare(a.createdAt))

  const domains = skills
    .map((s) => {
      const own = competencies.filter((c) => c.skillId === s.id)
      return { skill: s, total: own.length, mastered: own.filter((c) => statusOf(c.id) === 'MAITRISEE').length }
    })
    .filter((d) => d.total > 0)

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="nova-page-title">Profil de compétences</h1>
        <p className="roadmap-hint">
          Chaque statut est calculé par le moteur à partir des épreuves corrigées. Rien ici n’est modifiable :
          pour progresser, <Link to="/evaluations">passe une épreuve</Link>.
        </p>
      </header>

      <section className="panel" aria-label="Par domaine">
        <div className="panel-header"><h2 className="panel-title">Par domaine</h2></div>
        {domains.length === 0 ? (
          <Empty title="Aucune" />
        ) : (
          <ul className="item-list">
            {domains.map(({ skill, total, mastered }) => (
              <li key={skill.id}>
                <strong>{skill.code} — {skill.title}</strong>{' '}
                <span className="roadmap-hint">{mastered} / {total} maîtrisée{mastered > 1 ? 's' : ''}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {GROUPS.map(({ status, title }) => {
        const own = competencies.filter((c) => statusOf(c.id) === status)
        return (
          <section key={status} className="panel" aria-label={title}>
            <div className="panel-header"><h2 className="panel-title">{title}</h2></div>
            {own.length === 0 ? (
              <Empty title="Aucune" />
            ) : (
              <ul className="item-list">
                {own.map((c) => {
                  const last = lastEvidence(c.id)
                  const unmet = status === 'MAITRISEE' ? [] : (statuses.get(c.id)?.unmet ?? [])
                  return (
                    <li key={c.id}>
                      <strong>{c.title}</strong> <Badge>{COMPETENCY_STATUS_LABELS[status]}</Badge>
                      <p className="roadmap-hint">
                        {last ? `Dernière preuve : ${formatDate(last)}` : 'Aucune preuve enregistrée'}
                      </p>
                      {unmet.length > 0 ? (
                        <ul className="roadmap-hint" aria-label={`Conditions non remplies : ${c.title}`}>
                          {unmet.map((u) => <li key={u}>{u}</li>)}
                        </ul>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}

      <section className="panel" aria-label="Dernières évaluations">
        <div className="panel-header"><h2 className="panel-title">Dernières évaluations</h2></div>
        {recent.length === 0 ? (
          <Empty title="Aucune" />
        ) : (
          <ul className="item-list">
            {recent.map((r) => (
              <li key={r.id}>
                <Link to={`/evaluations/rapport/${r.id}`}>{assessmentTitle.get(r.assessmentId) ?? 'Épreuve'}</Link>{' '}
                <Badge tone={r.status === 'REUSSIE' ? 'ok' : 'alert'}>{r.status === 'REUSSIE' ? 'Réussie' : 'Échouée'}</Badge>
                <span className="roadmap-hint"> {r.score ? `${r.score.final}/100 · ` : ''}{formatDate(r.finishedAt ?? r.startedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel" aria-label="Historique des statuts">
        <div className="panel-header"><h2 className="panel-title">Historique des statuts</h2></div>
        {changes.length === 0 ? (
          <Empty title="Aucune" />
        ) : (
          <ul className="item-list">
            {changes.map((h) => (
              <li key={h.id}>
                <strong>{titleOf.get(h.competencyId) ?? 'Compétence'}</strong> :{' '}
                {h.from ? `${COMPETENCY_STATUS_LABELS[h.from]} → ` : ''}{COMPETENCY_STATUS_LABELS[h.to]}
                <span className="roadmap-hint"> {formatDate(h.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
