type Props = {
  value: number
  /** Nom lu par les lecteurs d'écran. Sans nom, l'anneau est décoratif. */
  label?: string
  size?: number
  className?: string
  /** Affiche le pourcentage au centre. */
  showValue?: boolean
}

const R = 50
const C = 2 * Math.PI * R

/** Anneau de progression, à la manière de l'app Forme d'Apple. */
export default function Ring({ value, label, size = 44, className = '', showValue = false }: Props) {
  const v = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
  const pct = Math.round(v * 100)
  const a11y = label
    ? { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }
    : { 'aria-hidden': true }
  return (
    <span className={`mini-ring ${className}`} style={{ width: size, height: size }} {...a11y}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="mini-ring-track" cx="60" cy="60" r={R} />
        <circle
          className="mini-ring-fill"
          cx="60"
          cy="60"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C * (1 - v)}
          style={{ ['--ring-c' as string]: C, opacity: v === 0 ? 0 : 1 }}
        />
      </svg>
      {showValue ? (
        <span className="mini-ring-value" aria-hidden="true">
          {pct}
          <small>%</small>
        </span>
      ) : null}
    </span>
  )
}
