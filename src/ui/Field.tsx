import { useId, type ReactElement, cloneElement } from 'react'

interface Props {
  label: string
  children: ReactElement<{ id?: string }>
}

export default function Field({ label, children }: Props) {
  const id = useId()
  return (
    <div className="nova-field">
      <label className="nova-field-label" htmlFor={id}>
        {label}
      </label>
      {cloneElement(children, { id })}
    </div>
  )
}
