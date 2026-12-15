import type { RoadmapDB } from '@/db/db'
import { TASK_STATUS_LABELS, type Task, type TaskStatus } from '@/domain/types'
import TaskCard from './TaskCard'

type Props = { tasks: Task[]; today: string; database: RoadmapDB; onEdit: (t: Task) => void; onReschedule: (t: Task) => void }

const COLUMNS: TaskStatus[] = ['A_FAIRE', 'EN_COURS', 'EN_REVISION', 'TERMINEE']

export default function TaskKanban({ tasks, ...rest }: Props) {
  return (
    <div className="task-cols" data-cols="4">
      {COLUMNS.map((status) => (
        <section key={status} className="task-col" aria-label={TASK_STATUS_LABELS[status]}>
          <h3 className="task-col-title">{TASK_STATUS_LABELS[status]}</h3>
          <ul className="dash-list">
            {tasks
              .filter((t) => t.status === status)
              .map((t) => (
                <TaskCard key={t.id} task={t} statusSelect {...rest} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
