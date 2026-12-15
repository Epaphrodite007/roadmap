export default function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
  return (
    <div
      className="nova-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <div style={{ width: `${v * 100}%` }} />
    </div>
  )
}
