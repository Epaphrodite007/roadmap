import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale/fr'
import type { RoadmapDB } from '@/db/db'
import { addDays } from '@/domain/dates'
import type { Task } from '@/domain/types'
import TaskCard from './TaskCard'

type Props = {
  tasks: Task[]
  weekStart: string
  today: string
  database: RoadmapDB
  onEdit: (t: Task) => void
  onReschedule: (t: Task) => void
}

export default function TaskWeek({ tasks, weekStart, ...rest }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  return (
    <div className="task-cols" data-cols="7">
      {days.map((day) => (
        <section key={day} className="task-col" aria-label={format(parseISO(day), 'EEEE d MMMM', { locale: fr })}>
          <h3 className="task-col-title">{format(parseISO(day), 'EEE d', { locale: fr })}</h3>
          <ul className="dash-list">
            {tasks
              .filter((t) => t.dueDate === day)
              .map((t) => (
                <TaskCard key={t.id} task={t} {...rest} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
