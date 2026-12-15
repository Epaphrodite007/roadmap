import { useEffect, useState } from 'react'
import type { RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { acceptProposals, loadWeekProposals } from '@/db/repo/tasks'
import { formatDayFr } from '@/domain/dates'
import Button from '@/ui/Button'
import Empty from '@/ui/Empty'
import Modal from '@/ui/Modal'

type Props = { open: boolean; weekStart: string; today: string; database: RoadmapDB; onClose: () => void }

export default function WeekProposal({ open, weekStart, today, database, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Proposition de la semaine">
      <Body weekStart={weekStart} today={today} database={database} onClose={onClose} />
    </Modal>
  )
}

function Body({ weekStart, today, database, onClose }: Omit<Props, 'open'>) {
  const proposals = useLive(() => loadWeekProposals(weekStart, today, database), [weekStart, today, database])
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set())
  useEffect(() => setUnchecked(new Set()), [weekStart])

  if (!proposals) return <div role="status" className="nova-kicker">Calcul…</div>
  if (proposals.length === 0) {
    return (
      <>
        <Empty title="Rien à proposer" hint="Les tâches de cette semaine couvrent déjà ton parcours, ou la charge est atteinte." />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <Button variant="secondary" onClick={onClose}>Fermer</Button>
        </div>
      </>
    )
  }
  const selected = proposals.filter((p) => !unchecked.has(p.key))
  const total = selected.reduce((n, p) => n + p.minutes, 0)

  async function add() {
    await acceptProposals(selected, weekStart, database)
    onClose()
  }

  return (
    <div className="task-form">
      <p className="dash-row-meta" style={{ whiteSpace: 'normal' }}>
        Rien n'est créé sans ton accord : décoche ce que tu ne veux pas.
      </p>
      <ul className="dash-list">
        {proposals.map((p) => (
          <li key={p.key} className="dash-row" style={{ alignItems: 'flex-start' }}>
            <label style={{ alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                checked={!unchecked.has(p.key)}
                onChange={() =>
                  setUnchecked((prev) => {
                    const next = new Set(prev)
                    if (next.has(p.key)) next.delete(p.key)
                    else next.add(p.key)
                    return next
                  })
                }
                aria-label={p.title}
              />
              <span>
                {p.title}
                <br />
                <span className="dash-row-meta" style={{ whiteSpace: 'normal' }}>{p.reason}</span>
              </span>
            </label>
            <span className="dash-row-meta">
              {formatDayFr(p.dueDate)} · {p.minutes} min
            </span>
          </li>
        ))}
      </ul>
      <p className="dash-row-meta">{selected.length} sélectionnée(s) · {total} min</p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button disabled={selected.length === 0} onClick={() => void add()}>Ajouter la sélection</Button>
      </div>
    </div>
  )
}
