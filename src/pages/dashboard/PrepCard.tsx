import Badge from '@/ui/Badge'
import ProgressBar from '@/ui/ProgressBar'

const pct = (v: number) => `${Math.round(v * 100)} %`

/** Carte sombre « Préparation 2027 » : réel en grand, prévu en dessous. */
export default function PrepCard({ real, planned }: { real: number; planned: number }) {
  const late = planned - real > 0.1
  return (
    <div className="kpi-cell">
      <span className="kpi-label">Préparation 2027</span>
      <span className="kpi-value">{pct(real)}</span>
      <ProgressBar value={real} label="Préparation 2027" />
      <span className="kpi-meta">prévu : {pct(planned)}</span>
      {late ? <Badge tone="warn">En retard</Badge> : null}
    </div>
  )
}
