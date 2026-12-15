export default function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="nova-empty">
      <strong>{title}</strong>
      {hint ? <span>{hint}</span> : null}
    </div>
  )
}
