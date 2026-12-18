import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { realSkillProgress } from '@/db/repo/dashboard'
import { skillDemonstrated } from '@/db/repo/evaluation'
import { listCriteria, listExercises, listModules, listSkills } from '@/db/repo/learning'
import { SKILL_PRIORITY_LABELS, type MasteryLevel, type SkillPriority } from '@/domain/types'
import Empty from '@/ui/Empty'
import Ring from '@/ui/Ring'
import SkillCard from './SkillCard'

const ORDER: SkillPriority[] = ['ELEVEE', 'INTERMEDIAIRE', 'COMPLEMENTAIRE']
const ON_THE_WAY: MasteryLevel[] = ['EN_APPRENTISSAGE', 'EN_PRATIQUE', 'A_CONSOLIDER']

export default function RoadmapPage({ database = db }: { database?: RoadmapDB }) {
  const data = useLive(async () => {
    const [skills, modules, exercises, criteria] = await Promise.all([
      listSkills(database), listModules(undefined, database), listExercises(database), listCriteria(database),
    ])
    // Un niveau « Maîtrisé » n'est présenté comme tel que si le moteur l'a démontré.
    const demonstrated = new Set<string>()
    for (const s of skills) if (s.level === 'MAITRISE' && (await skillDemonstrated(s.id, database))) demonstrated.add(s.id)
    return { skills, demonstrated, progress: realSkillProgress(skills, modules, exercises, criteria) }
  }, [database])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  const count = data.skills.length
  const average = count ? data.skills.reduce((sum, s) => sum + (data.progress[s.id] ?? 0), 0) / count : 0
  const mastered = data.skills.filter((s) => s.level === 'MAITRISE' && data.demonstrated.has(s.id)).length
  // « Maîtrisé » non démontré compte sous « En cours » : les trois compteurs s'additionnent.
  const onTheWay = data.skills.filter(
    (s) => ON_THE_WAY.includes(s.level) || (s.level === 'MAITRISE' && !data.demonstrated.has(s.id)),
  ).length
  const unrated = data.skills.filter((s) => s.level === 'A_EVALUER').length

  return (
    <div className="roadmap-page">
      <header style={{ marginBottom: 14 }}>
        <h1 className="nova-page-title">Roadmap</h1>
        <p className="nova-kicker">Ta progression réelle repose sur les exercices validés et les critères atteints.</p>
      </header>
      {count === 0 ? (
        <Empty title="Aucune compétence" />
      ) : (
        <>
          <section className="roadmap-summary" aria-label="Résumé de la Roadmap">
            <Ring value={average} label="Progression globale" size={112} showValue className="roadmap-summary-ring" />
            <div className="roadmap-summary-text">
              <p className="roadmap-summary-title">Progression globale</p>
              <p className="roadmap-summary-caption">Moyenne de tes {count} compétences</p>
              <dl className="roadmap-stats">
                <div>
                  <dt>Maîtrisées</dt>
                  <dd>{mastered}</dd>
                </div>
                <div>
                  <dt>En cours</dt>
                  <dd>{onTheWay}</dd>
                </div>
                <div>
                  <dt>Sans niveau</dt>
                  <dd>{unrated}</dd>
                </div>
              </dl>
            </div>
          </section>

          <div className="skill-groups">
            {ORDER.map((priority) => {
              const group = data.skills.filter((s) => s.priority === priority)
              if (group.length === 0) return null
              return (
                <section key={priority} aria-labelledby={`prio-${priority}`}>
                  <div className="skill-group-head">
                    <h2 className="panel-title" id={`prio-${priority}`}>
                      {SKILL_PRIORITY_LABELS[priority]}
                    </h2>
                    <span className="skill-group-count">
                      {group.length} {group.length > 1 ? 'compétences' : 'compétence'}
                    </span>
                  </div>
                  <div className="skill-grid">
                    {group.map((s) => (
                      <SkillCard key={s.id} skill={s} progress={data.progress[s.id] ?? 0} demonstrated={data.demonstrated.has(s.id)} />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
