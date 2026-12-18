import { useId, useState, type ChangeEvent } from 'react'
import type { SubmittedFile } from '@/engine/types'

interface Props {
  files: SubmittedFile[]
  onChange: (files: SubmittedFile[]) => void
  disabled?: boolean
}

/** Éditeur minimal : un onglet par fichier, un `textarea` monospace avec numéros de ligne, import de fichiers. */
export default function CodeEditor({ files, onChange, disabled = false }: Props) {
  const [active, setActive] = useState(0)
  const inputId = useId()
  const current = files[Math.min(active, files.length - 1)]
  const lines = Math.max(1, current.content.split('\n').length)

  const edit = (content: string) => onChange(files.map((f) => (f === current ? { ...f, content } : f)))

  // Un fichier importé remplace l'onglet du même nom, sinon il est ajouté : le moteur signalera un nom invalide.
  const importFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? [])
    e.target.value = ''
    let next = files
    for (const file of picked) {
      const content = await file.text()
      next = next.some((f) => f.name === file.name)
        ? next.map((f) => (f.name === file.name ? { ...f, content } : f))
        : [...next, { name: file.name, content }]
    }
    onChange(next)
    const first = picked[0]
    if (first) setActive(next.findIndex((f) => f.name === first.name))
  }

  return (
    <div className="space-y-2">
      <div role="tablist" aria-label="Fichiers" className="flex flex-wrap gap-1">
        {files.map((f, i) => (
          <button
            key={f.name}
            type="button"
            role="tab"
            aria-selected={f === current}
            onClick={() => setActive(i)}
            className="rounded-full px-3 py-1 font-mono text-[13px] font-semibold"
            style={f === current ? { background: 'var(--accent-action)', color: 'var(--accent-action-fg)' } : { color: 'var(--ink-2)' }}
          >
            {f.name}
          </button>
        ))}
      </div>
      <div className="nova-card flex overflow-hidden p-0 font-mono text-[13px] leading-6">
        <pre aria-hidden="true" className="m-0 select-none px-3 py-2 text-right" style={{ color: 'var(--ink-3)', background: 'var(--surface-2)' }}>
          {Array.from({ length: lines }, (_, i) => i + 1).join('\n')}
        </pre>
        <textarea
          aria-label={`Contenu de ${current.name}`}
          value={current.content}
          disabled={disabled}
          spellCheck={false}
          wrap="off"
          rows={Math.max(12, lines)}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            // Tabulation : quatre espaces, sans quitter le champ.
            if (e.key !== 'Tab' || e.shiftKey) return
            e.preventDefault()
            const el = e.currentTarget
            const { selectionStart: s, selectionEnd: end } = el
            edit(`${current.content.slice(0, s)}    ${current.content.slice(end)}`)
            requestAnimationFrame(() => el.setSelectionRange(s + 4, s + 4))
          }}
          className="min-w-0 flex-1 resize-y border-0 bg-transparent px-3 py-2 outline-none"
          style={{ color: 'var(--ink)', fontFamily: 'inherit' }}
        />
      </div>
      <div>
        <label htmlFor={inputId} className="roadmap-hint">Importer un fichier</label>{' '}
        <input id={inputId} type="file" multiple disabled={disabled} onChange={(e) => void importFiles(e)} />
      </div>
    </div>
  )
}
