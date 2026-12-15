interface Option<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  label?: string
}

export default function Segmented<T extends string>({ options, value, onChange, label }: Props<T>) {
  return (
    <div className="nova-segmented" role="group" aria-label={label}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className="rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors"
            style={
              active
                ? { background: 'var(--accent-action)', color: 'var(--accent-action-fg)' }
                : { color: 'var(--ink-2)' }
            }
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
