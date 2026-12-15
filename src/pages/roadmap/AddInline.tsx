import { useState, type FormEvent } from 'react'
import Button from '@/ui/Button'

export default function AddInline({ label, onAdd }: { label: string; onAdd: (text: string) => void | Promise<void> }) {
  const [text, setText] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    const clean = text.trim()
    if (!clean) return
    await onAdd(clean)
    setText('')
  }
  return (
    <form className="dash-quick" onSubmit={submit}>
      <input className="nova-input" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
      <Button variant="secondary" type="submit">Ajouter</Button>
    </form>
  )
}
