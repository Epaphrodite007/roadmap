import { Link } from 'react-router-dom'
import type { SkillToWork } from '@/db/repo/dashboard'
import Empty from '@/ui/Empty'
import { useGlassNav } from '@/ui/glassNav'

const pct = (v: number) => `${Math.round(v * 100)} %`

export default function SkillsToWork({ items }: { items: SkillToWork[] }) {
  const go = useGlassNav()
  return (
    <section className="panel" aria-labelledby="dash-skills">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-skills">Compétences à travailler</h2>
      </div>
      {items.length === 0 ? (
        <Empty title="Aucune compétence à travailler" />
      ) : (
        <ul className="dash-list">
          {items.map(({ skill, real, planned }) => (
            <li key={skill.id}>
              <Link className="dash-row" to={`/roadmap/${skill.id}`} onClick={go(`/roadmap/${skill.id}`, 'push')}>
                <span>{skill.title}</span>
                <span className="dash-row-meta">
                  {pct(real)} · prévu {pct(planned)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
