import { useState, type FormEvent } from 'react'
import type { RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { listReschedules, rescheduleTask } from '@/db/repo/tasks'
import { formatDayFr } from '@/domain/dates'
import { FirmDeadlineError } from '@/domain/tasks'
import type { Task } from '@/domain/types'
import Button from '@/ui/Button'
import Field from '@/ui/Field'
import Modal from '@/ui/Modal'

type Props = { task: Task | null; database: RoadmapDB; today: string; onClose: () => void }

export default function RescheduleDialog({ task, database, today, onClose }: Props) {
  return (
    <Modal open={task !== null} onClose={onClose} title="Reporter la tâche">
      {task ? <Body key={task.id} task={task} database={database} today={today} onClose={onClose} /> : null}
    </Modal>
  )
}

function Body({ task, database, today, onClose }: { task: Task; database: RoadmapDB; today: string; onClose: () => void }) {
  const [toDate, setToDate] = useState(task.dueDate && task.dueDate > today ? task.dueDate : today)
  const [reason, setReason] = useState('')
  const [confirmFirm, setConfirmFirm] = useState(false)
  const [error, setError] = useState('')
  const history = useLive(() => listReschedules(task.id, database), [task.id, database])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!toDate) {
      setError('Choisis une nouvelle date.')
      return
    }
    try {
      await rescheduleTask(task.id, toDate, reason.trim(), confirmFirm, undefined, database)
      onClose()
    } catch (err) {
      setError(err instanceof FirmDeadlineError ? err.message : 'Report impossible.')
    }
  }

  return (
    <form className="task-form" onSubmit={(e) => void submit(e)}>
      <p>{task.title}</p>
      <Field label="Nouvelle date">
        <input className="nova-input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
      </Field>
      <Field label="Raison (facultatif)">
        <input className="nova-input" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      {task.isFirmDeadline ? (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <input type="checkbox" checked={confirmFirm} onChange={(e) => setConfirmFirm(e.target.checked)} />
          Je confirme déplacer une échéance ferme
        </label>
      ) : null}
      {error ? <p role="alert" className="is-alert">{error}</p> : null}
      <div>
        <h3 className="nova-field-label">Historique des reports</h3>
        {history && history.length > 0 ? (
          <ul className="dash-list" style={{ marginTop: 6 }}>
            {history.map((h) => (
              <li key={h.id} className="dash-row">
                <span>
                  {h.fromDate ? formatDayFr(h.fromDate) : '—'} → {formatDayFr(h.toDate)}
                </span>
                <span className="dash-row-meta">{h.reason}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dash-row-meta">Aucun report.</p>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button type="submit">Reporter</Button>
      </div>
    </form>
  )
}
