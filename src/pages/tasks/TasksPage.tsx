import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { getWeekPlan, listTasks, setWeekLoad } from '@/db/repo/tasks'
import { addDays, formatDayFr, todayLocal, weekStart as weekStartOf } from '@/domain/dates'
import { CATEGORY_LABELS, LOAD_LABELS, type EpitechLoad, type Task, type WorkCategory } from '@/domain/types'
import Button from '@/ui/Button'
import Modal from '@/ui/Modal'
import Segmented from '@/ui/Segmented'
import RescheduleDialog from './RescheduleDialog'
import TaskForm from './TaskForm'
import TaskKanban from './TaskKanban'
import TaskList from './TaskList'
import TaskWeek from './TaskWeek'
import WeekProposal from './WeekProposal'

type Props = { database?: RoadmapDB; today?: string }
type View = 'liste' | 'kanban' | 'semaine'
type Filter = 'TOUTES' | WorkCategory

const VIEWS = [
  { value: 'liste' as const, label: 'Liste' },
  { value: 'kanban' as const, label: 'Kanban' },
  { value: 'semaine' as const, label: 'Semaine' },
]
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'TOUTES', label: 'Toutes' },
  ...(Object.keys(CATEGORY_LABELS) as WorkCategory[]).map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
]
const LOADS = (Object.keys(LOAD_LABELS) as EpitechLoad[]).map((l) => ({ value: l, label: LOAD_LABELS[l] }))

export default function TasksPage({ database = db, today = todayLocal() }: Props) {
  const [view, setView] = useState<View>('liste')
  const [filter, setFilter] = useState<Filter>('TOUTES')
  const [week, setWeek] = useState(() => weekStartOf(today))
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const [rescheduling, setRescheduling] = useState<Task | null>(null)
  const [proposing, setProposing] = useState(false)

  const tasks = useLive(() => listTasks(database), [database])
  const plan = useLive(() => getWeekPlan(week, database), [week, database])
  if (!tasks) return <div role="status" className="nova-kicker">Chargement…</div>

  const shown = filter === 'TOUTES' ? tasks : tasks.filter((t) => t.category === filter)
  const common = { today, database, onEdit: (t: Task) => setEditing(t), onReschedule: (t: Task) => setRescheduling(t) }

  return (
    <div>
      <header style={{ marginBottom: 14 }}>
        <h1 className="nova-page-title">Tâches</h1>
      </header>

      <div className="task-toolbar">
        <Segmented label="Vue" options={VIEWS} value={view} onChange={setView} />
        <span className="task-toolbar-spacer" />
        <Button variant="secondary" onClick={() => setProposing(true)}>Proposer ma semaine</Button>
        <Button onClick={() => setEditing('new')}>Nouvelle tâche</Button>
      </div>
      <div className="task-toolbar">
        <Segmented label="Catégorie" options={FILTERS} value={filter} onChange={setFilter} />
      </div>

      {view === 'semaine' ? (
        <div className="task-toolbar">
          <button type="button" className="icon-btn" aria-label="Semaine précédente" onClick={() => setWeek(addDays(week, -7))}>
            <ChevronLeft size={18} />
          </button>
          <strong>Semaine du {formatDayFr(week)}</strong>
          <button type="button" className="icon-btn" aria-label="Semaine suivante" onClick={() => setWeek(addDays(week, 7))}>
            <ChevronRight size={18} />
          </button>
          <span className="task-toolbar-spacer" />
          <span className="nova-field-label">Charge Epitech</span>
          <Segmented
            label="Charge de la semaine"
            options={LOADS}
            value={plan?.load ?? 'NORMALE'}
            onChange={(l) => void setWeekLoad(week, l, database)}
          />
        </div>
      ) : null}

      {view === 'liste' ? <TaskList tasks={shown} {...common} /> : null}
      {view === 'kanban' ? <TaskKanban tasks={shown} {...common} /> : null}
      {view === 'semaine' ? <TaskWeek tasks={shown} weekStart={week} {...common} /> : null}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nouvelle tâche' : 'Modifier la tâche'}>
        {editing !== null ? (
          <TaskForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            database={database}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
            onDeleted={() => setEditing(null)}
          />
        ) : null}
      </Modal>
      <RescheduleDialog task={rescheduling} database={database} today={today} onClose={() => setRescheduling(null)} />
      <WeekProposal
        open={proposing}
        weekStart={week}
        today={today}
        database={database}
        onClose={() => setProposing(false)}
      />
    </div>
  )
}
