import { Link } from 'react-router-dom'
import type { RoadmapDB } from '@/db/db'
import { setTaskStatus } from '@/db/repo/tasks'
import { formatDayFr } from '@/domain/dates'
import { isOverdue } from '@/domain/tasks'
import { CATEGORY_LABELS, PRIORITY_LABELS, TASK_STATUS_LABELS, type Task, type TaskStatus } from '@/domain/types'
import Badge from '@/ui/Badge'
import OriginMark from '@/ui/OriginMark'

type Props = {
  task: Task
  today: string
  database: RoadmapDB
  onEdit: (t: Task) => void
  onReschedule: (t: Task) => void
  /** Affiche un sélecteur de statut (kanban). */
  statusSelect?: boolean
}

export default function TaskCard({ task, today, database, onEdit, onReschedule, statusSelect }: Props) {
  const done = task.status === 'TERMINEE'
  return (
    <li className="task-card">
      <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <input
          type="checkbox"
          aria-label={`Terminer : ${task.title}`}
          checked={done}
          onChange={() => void setTaskStatus(task.id, done ? 'A_FAIRE' : 'TERMINEE', undefined, database)}
        />
        <span style={done ? { textDecoration: 'line-through', color: 'var(--ink-3)' } : undefined}>
          {task.title} <OriginMark origin={task.origin} />
        </span>
      </label>
      <div className="dash-row-meta" style={{ whiteSpace: 'normal' }}>
        {isOverdue(task, today) ? <Badge tone="alert">En retard</Badge> : null}{' '}
        {task.isFirmDeadline ? <Badge tone="warn">Échéance ferme</Badge> : null} {CATEGORY_LABELS[task.category]} ·{' '}
        {PRIORITY_LABELS[task.priority]}
        {task.dueDate ? ` · ${formatDayFr(task.dueDate)}` : ''}
        {task.estimatedMinutes ? ` · ${task.estimatedMinutes} min` : ''}
      </div>
      <div className="task-card-actions">
        <button type="button" className="task-link" onClick={() => onEdit(task)} aria-label={`Modifier : ${task.title}`}>
          Modifier
        </button>
        <button type="button" className="task-link" onClick={() => onReschedule(task)} aria-label={`Reporter : ${task.title}`}>
          Reporter
        </button>
        {task.assessmentId ? (
          <Link className="task-link" to={`/evaluations/${task.assessmentId}`} aria-label={`Passer l’épreuve : ${task.title}`}>
            Passer l’épreuve
          </Link>
        ) : null}
        {statusSelect ? (
          <select
            className="nova-input"
            style={{ width: 'auto', padding: '4px 10px', fontSize: 12 }}
            aria-label={`Statut : ${task.title}`}
            value={task.status}
            onChange={(e) => void setTaskStatus(task.id, e.target.value as TaskStatus, undefined, database)}
          >
            {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((s) => (
              <option key={s} value={s}>{TASK_STATUS_LABELS[s]}</option>
            ))}
          </select>
        ) : null}
      </div>
    </li>
  )
}
