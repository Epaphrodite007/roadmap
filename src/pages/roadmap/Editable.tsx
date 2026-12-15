import { useState } from 'react'
import Button from '@/ui/Button'

type Props = {
  value: string
  label: string
  onSave: (value: string) => void | Promise<void>
  multiline?: boolean
  allowEmpty?: boolean
  className?: string
  /** N'affiche que le bouton (la valeur est déjà montrée ailleurs). */
  hideValue?: boolean
}

/** Texte modifiable sur place : bouton « Modifier », puis Enregistrer / Annuler. */
export default function Editable({ value, label, onSave, multiline = false, allowEmpty = false, className, hideValue = false }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  if (!editing) {
    return (
      <span className={className}>
        {hideValue ? null : <>{value || <em className="roadmap-hint">—</em>}{' '}</>}
        <button
          type="button"
          className="task-link"
          aria-label={`Modifier ${label}`}
          onClick={() => {
            setDraft(value)
            setEditing(true)
          }}
        >
          Modifier
        </button>
      </span>
    )
  }
  const clean = draft.trim()
  const common = {
    className: 'nova-input',
    value: draft,
    'aria-label': label,
    autoFocus: true,
    onChange: (e: { target: { value: string } }) => setDraft(e.target.value),
  }
  return (
    <span className="edit-inline">
      {multiline ? <textarea rows={3} {...common} /> : <input {...common} />}
      <Button
        disabled={!allowEmpty && clean === ''}
        onClick={async () => {
          await onSave(clean)
          setEditing(false)
        }}
      >
        Enregistrer
      </Button>
      <Button variant="secondary" onClick={() => setEditing(false)}>
        Annuler
      </Button>
    </span>
  )
}
