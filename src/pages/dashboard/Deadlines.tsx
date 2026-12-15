import { formatDayFr } from '@/domain/dates'
import type { Deadline } from '@/db/repo/dashboard'
import Empty from '@/ui/Empty'

export default function Deadlines({ deadlines }: { deadlines: Deadline[] }) {
  return (
    <section className="panel" aria-labelledby="dash-deadlines">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-deadlines">Prochaines échéances</h2>
      </div>
      {deadlines.length === 0 ? (
        <Empty title="Aucune échéance à venir" />
      ) : (
        <ul className="dash-list">
          {deadlines.map((d) => (
            <li key={`${d.kind}:${d.id}`} className="dash-row">
              <span>{d.title}</span>
              <span className="dash-row-meta">{formatDayFr(d.date)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
