import type { RoadmapDB } from '@/db/db'
import type { Task } from '@/domain/types'
import Empty from '@/ui/Empty'
import TaskCard from './TaskCard'

type Props = { tasks: Task[]; today: string; database: RoadmapDB; onEdit: (t: Task) => void; onReschedule: (t: Task) => void }

const byDue = (a: Task, b: Task) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')

export default function TaskList({ tasks, ...rest }: Props) {
  if (tasks.length === 0) return <Empty title="Aucune tâche" hint="Ajoute une tâche ou propose ta semaine." />
  const open = tasks.filter((t) => t.status !== 'TERMINEE').sort(byDue)
  const done = tasks.filter((t) => t.status === 'TERMINEE').sort(byDue)
  return (
    <ul className="dash-list" style={{ gap: 8 }}>
      {[...open, ...done].map((t) => (
        <TaskCard key={t.id} task={t} {...rest} />
      ))}
    </ul>
  )
}
