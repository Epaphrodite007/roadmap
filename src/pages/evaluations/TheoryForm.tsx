import { useId } from 'react'
import type { TheoryTest } from '@/engine/types'

type Answers = Record<string, string | number[]>

interface Props {
  questions: TheoryTest[]
  answers: Answers
  onChange: (answers: Answers) => void
  disabled?: boolean
}

function Question({ q, value, onChange, disabled }: { q: TheoryTest; value: string | number[] | undefined; onChange: (v: string | number[]) => void; disabled: boolean }) {
  const name = useId()
  const a = q.answer
  if (a.type === 'choix') {
    const chosen = Array.isArray(value) ? value : []
    const multiple = a.correct.length > 1
    return (
      <fieldset aria-label={q.prompt} className="space-y-1" disabled={disabled}>
        <legend className="font-semibold">{q.prompt}</legend>
        {a.options.map((opt, i) => (
          <label key={opt} className="flex items-center gap-2">
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              checked={chosen.includes(i)}
              onChange={() =>
                onChange(multiple ? (chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i].sort((x, y) => x - y)) : [i])
              }
            />
            {opt}
          </label>
        ))}
      </fieldset>
    )
  }
  return (
    <div className="space-y-1">
      <label className="block font-semibold" htmlFor={name}>{q.prompt}</label>
      <input
        id={name}
        className="nova-input"
        inputMode={a.type === 'nombre' ? 'numeric' : 'text'}
        value={typeof value === 'string' ? value : ''}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/** Questions de théorie : choix unique (radio), choix multiple (cases), ou saisie libre. Jamais la réponse attendue. */
export default function TheoryForm({ questions, answers, onChange, disabled = false }: Props) {
  return (
    <div className="space-y-4">
      {questions.map((q) => (
        <Question key={q.id} q={q} value={answers[q.id]} disabled={disabled} onChange={(v) => onChange({ ...answers, [q.id]: v })} />
      ))}
    </div>
  )
}
