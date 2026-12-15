import { useState } from 'react'
import { MASTERY_LABELS, type MasteryLevel } from '@/domain/types'
import Badge from '@/ui/Badge'
import Button from '@/ui/Button'

type Props = {
  current: MasteryLevel
  suggested: MasteryLevel
  onConfirm: (level: MasteryLevel) => Promise<void>
}

/** Niveau confirmé, niveau suggéré (jamais écrit tout seul) et confirmation explicite. */
export default function LevelConfirm({ current, suggested, onConfirm }: Props) {
  const [choice, setChoice] = useState<MasteryLevel>(suggested)
  const [error, setError] = useState('')

  async function confirm() {
    setError('')
    try {
      await onConfirm(choice)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Confirmation impossible.')
    }
  }

  return (
    <div>
      <div className="level-confirm">
        <span>
          Niveau confirmé : <Badge tone={current === 'MAITRISE' ? 'ok' : 'neutral'}>{MASTERY_LABELS[current]}</Badge>
        </span>
        <span>
          Niveau suggéré : <strong>{MASTERY_LABELS[suggested]}</strong>
        </span>
        <select
          className="nova-input"
          style={{ width: 'auto' }}
          aria-label="Niveau à confirmer"
          value={choice}
          onChange={(e) => setChoice(e.target.value as MasteryLevel)}
        >
          {(Object.keys(MASTERY_LABELS) as MasteryLevel[]).map((l) => (
            <option key={l} value={l}>{MASTERY_LABELS[l]}</option>
          ))}
        </select>
        <Button onClick={confirm}>Confirmer</Button>
      </div>
      <p className="roadmap-hint">
        Le niveau suggéré n’est jamais appliqué seul. « Maîtrisé » exige tous les critères de maîtrise atteints, chacun avec une preuve.
      </p>
      {error ? <p role="alert" style={{ color: 'var(--alert)' }}>{error}</p> : null}
    </div>
  )
}
