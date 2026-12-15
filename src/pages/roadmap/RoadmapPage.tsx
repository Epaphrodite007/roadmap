import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { realSkillProgress } from '@/db/repo/dashboard'
import { listCriteria, listExercises, listModules, listSkills } from '@/db/repo/learning'
import { SKILL_PRIORITY_LABELS, type SkillPriority } from '@/domain/types'
import Empty from '@/ui/Empty'
import SkillCard from './SkillCard'

const ORDER: SkillPriority[] = ['ELEVEE', 'INTERMEDIAIRE', 'COMPLEMENTAIRE']

export default function RoadmapPage({ database = db }: { database?: RoadmapDB }) {
  const data = useLive(async () => {
    const [skills, modules, exercises, criteria] = await Promise.all([
      listSkills(database), listModules(undefined, database), listExercises(database), listCriteria(database),
    ])
    return { skills, progress: realSkillProgress(skills, modules, exercises, criteria) }
  }, [database])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  return (
    <div>
      <header style={{ marginBottom: 14 }}>
        <h1 className="nova-page-title">Roadmap</h1>
        <p className="nova-kicker">Ta progression réelle repose sur les exercices validés et les critères atteints.</p>
      </header>
      {data.skills.length === 0 ? (
        <Empty title="Aucune compétence" />
      ) : (
        <div className="skill-groups">
          {ORDER.map((priority) => {
            const group = data.skills.filter((s) => s.priority === priority)
            if (group.length === 0) return null
            return (
              <section key={priority} aria-labelledby={`prio-${priority}`}>
                <h2 className="panel-title" id={`prio-${priority}`} style={{ marginBottom: 10 }}>
                  {SKILL_PRIORITY_LABELS[priority]}
                </h2>
                <div className="skill-grid">
                  {group.map((s) => (
                    <SkillCard key={s.id} skill={s} progress={data.progress[s.id] ?? 0} />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
