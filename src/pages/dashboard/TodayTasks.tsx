import { useState, type FormEvent } from 'react'
import { createTask, setTaskStatus } from '@/db/repo/tasks'
import type { RoadmapDB } from '@/db/db'
import { formatDayFr } from '@/domain/dates'
import { PRIORITY_LABELS, type Task } from '@/domain/types'
import Badge from '@/ui/Badge'
import Button from '@/ui/Button'
import Empty from '@/ui/Empty'

type Props = { tasks: Task[]; today: string; database: RoadmapDB }

export default function TodayTasks({ tasks, today, database }: Props) {
  const [title, setTitle] = useState('')

  async function add(e: FormEvent) {
    e.preventDefault()
    const clean = title.trim()
    if (!clean) return
    // Pas de clé `undefined` : elle écraserait les valeurs par défaut de createTask.
    await createTask({ title: clean, dueDate: today, origin: 'utilisateur' }, database)
    setTitle('')
  }

  return (
    <section className="panel" aria-labelledby="dash-today">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-today">Tâches du jour</h2>
      </div>
      {tasks.length === 0 ? (
        <Empty title="Rien à faire aujourd'hui" hint="Utilise l'ajout rapide ci-dessous." />
      ) : (
        <ul className="dash-list">
          {tasks.map((t) => (
            <li key={t.id} className="dash-row">
              <label>
                <input
                  type="checkbox"
                  aria-label={t.title}
                  checked={false}
                  onChange={() => void setTaskStatus(t.id, 'TERMINEE', undefined, database)}
                />
                <span>{t.title}</span>
              </label>
              <span className="dash-row-meta">
                {t.dueDate !== null && t.dueDate < today ? <Badge tone="alert">En retard</Badge> : null}{' '}
                {PRIORITY_LABELS[t.priority]}
                {t.dueDate ? ` · ${formatDayFr(t.dueDate)}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      <form className="dash-quick" onSubmit={(e) => void add(e)}>
        <input
          className="nova-input"
          aria-label="Ajout rapide"
          placeholder="Ajout rapide : une tâche pour aujourd'hui"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Button type="submit">Ajouter</Button>
      </form>
    </section>
  )
}
