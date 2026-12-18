import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { listAssessments, listCompetencies } from '@/db/repo/evaluation'
import { listSkills } from '@/db/repo/learning'
import { alive } from '@/db/repo/base'
import type { Assessment } from '@/domain/types'
import Badge from '@/ui/Badge'
import Empty from '@/ui/Empty'
import Segmented from '@/ui/Segmented'
import { useRunnerAvailable } from './evaluators'
import { KIND_LABELS } from './format'

type Filter = 'toutes' | 'a-faire' | 'reussies' | 'echouees'
type AssessmentState = 'a-faire' | 'reussie' | 'echouee'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'toutes', label: 'Toutes' },
  { value: 'a-faire', label: 'À faire' },
  { value: 'reussies', label: 'Réussies' },
  { value: 'echouees', label: 'Échouées' },
]

interface Props { database?: RoadmapDB; fetchImpl?: typeof fetch }

export default function EvaluationsPage({ database = db, fetchImpl }: Props) {
  const [filter, setFilter] = useState<Filter>('toutes')
  const available = useRunnerAvailable(database, fetchImpl)
  const data = useLive(async () => {
    const [skills, competencies, assessments, runs] = await Promise.all([
      listSkills(database), listCompetencies(undefined, database), listAssessments(undefined, database),
      database.evaluationRuns.toArray().then(alive),
    ])
    return { skills, competencies, assessments, runs }
  }, [database])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  // État d'une épreuve : seules REUSSIE et ECHOUEE comptent ; une erreur moteur ou une soumission invalide ne changent rien.
  const stateOf = (a: Assessment): { state: AssessmentState; last: number | null } => {
    const evaluated = data.runs
      .filter((r) => r.assessmentId === a.id && (r.status === 'REUSSIE' || r.status === 'ECHOUEE'))
      .sort((x, y) => y.startedAt.localeCompare(x.startedAt))
    if (evaluated.length === 0) return { state: 'a-faire', last: null }
    const state = evaluated.some((r) => r.status === 'REUSSIE') ? 'reussie' : 'echouee'
    return { state, last: evaluated[0].score?.final ?? null }
  }
  const matches = (state: AssessmentState) =>
    filter === 'toutes' || (filter === 'a-faire' && state === 'a-faire') || (filter === 'reussies' && state === 'reussie') || (filter === 'echouees' && state === 'echouee')

  const competencyTitle = new Map(data.competencies.map((c) => [c.id, c.title]))
  const skillOf = new Map(data.competencies.map((c) => [c.id, c.skillId]))

  const availability = (a: Assessment) => {
    if (a.kind === 'theorie') return <Badge tone="ok">Disponible</Badge>
    if (available === null) return <Badge>Vérification…</Badge>
    return available ? <Badge tone="ok">Disponible</Badge> : <Badge tone="warn">Correcteur requis</Badge>
  }

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="nova-page-title">Évaluations</h1>
        <p className="roadmap-hint">
          Une compétence n’est validée que par ces épreuves, corrigées automatiquement. Le code est exécuté
          par le correcteur local, jamais dans le navigateur.
        </p>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} label="Filtrer les épreuves" />
      </header>

      {data.skills.map((skill) => {
        const own = data.assessments.filter((a) => skillOf.get(a.competencyId) === skill.id)
        const shown = own.filter((a) => matches(stateOf(a).state))
        const unavailable = own.length === 0
        if (unavailable && filter !== 'toutes') return null
        if (!unavailable && shown.length === 0) return null
        return (
          <section key={skill.id} className="panel" aria-label={`Domaine ${skill.code} : ${skill.title}`}>
            <div className="panel-header">
              <h2 className="panel-title">{skill.code} — {skill.title}</h2>
              {unavailable ? <Badge>Non disponible</Badge> : null}
            </div>
            {unavailable ? (
              <p className="roadmap-hint">Aucune épreuve automatique pour ce domaine pour l’instant.</p>
            ) : (
              <ul className="item-list">
                {shown.map((a) => {
                  const { state, last } = stateOf(a)
                  return (
                    <li key={a.id}>
                      <Link to={`/evaluations/${a.id}`} aria-label={`Ouvrir l’épreuve : ${a.title}`}>
                        <strong>{a.title}</strong>
                      </Link>{' '}
                      <Badge>{KIND_LABELS[a.kind]}</Badge> {availability(a)}{' '}
                      {state === 'reussie' ? <Badge tone="ok">Réussie</Badge> : null}
                      {state === 'echouee' ? <Badge tone="alert">Échouée</Badge> : null}
                      {last !== null ? <span className="roadmap-hint"> Dernière note : {last}/100</span> : null}
                      <p className="roadmap-hint">{competencyTitle.get(a.competencyId)}</p>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
      {data.assessments.length === 0 ? <Empty title="Aucune épreuve" hint="Le contenu d’évaluation n’est pas encore chargé." /> : null}
    </div>
  )
}
