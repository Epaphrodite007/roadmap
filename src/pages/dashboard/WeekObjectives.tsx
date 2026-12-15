import type { WeeklyObjective } from '@/domain/types'
import Empty from '@/ui/Empty'

export default function WeekObjectives({ objectives }: { objectives: WeeklyObjective[] }) {
  return (
    <section className="panel" aria-labelledby="dash-week">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-week">Objectifs de la semaine</h2>
      </div>
      {objectives.length === 0 ? (
        <Empty title="Aucun objectif cette semaine" />
      ) : (
        <ul className="dash-list">
          {objectives.map((o) => (
            <li key={o.id} className="dash-row">
              <span>{o.label}</span>
              <span className="dash-row-meta">{o.done ? 'Fait' : 'À faire'}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
