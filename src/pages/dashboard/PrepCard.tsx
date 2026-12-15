import { daysBetween } from '@/domain/dates'
import type { Phase } from '@/domain/types'
import Badge from '@/ui/Badge'

const pct = (v: number) => `${Math.round(v * 100)} %`
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
const C = 170

/** Point du cercle à l'angle `deg` (0 = midi, sens horaire). */
function at(r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)]
}

function arc(r: number, from: number, to: number): string {
  const [x0, y0] = at(r, from)
  const [x1, y1] = at(r, to)
  const large = to - from > 180 ? 1 : 0
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

type Props = {
  real: number
  planned: number
  phases?: Pick<Phase, 'number' | 'start' | 'end'>[]
  today?: string
}

/**
 * Cadran « Préparation 2027 » : l'anneau extérieur montre les phases et le chemin parcouru
 * jusqu'à aujourd'hui, l'anneau intérieur la préparation réelle, avec le prévu en repère.
 */
export default function PrepCard({ real, planned, phases = [], today }: Props) {
  const late = planned - real > 0.1
  const sorted = [...phases].sort((a, b) => a.number - b.number)
  const start = sorted[0]?.start
  const end = sorted.at(-1)?.end
  const total = start && end ? Math.max(1, daysBetween(start, end)) : 0
  const angleOf = (day: string) => (total ? Math.min(360, Math.max(0, (daysBetween(start!, day) / total) * 360)) : 0)
  const elapsed = today && total ? angleOf(today) : 0
  const clampedReal = Math.min(1, Math.max(0, real))
  const clampedPlanned = Math.min(1, Math.max(0, planned))
  const [px, py] = at(118, clampedPlanned * 359.9)
  const [tx, ty] = at(140, elapsed)

  return (
    <div
      className="dial"
      role="progressbar"
      aria-label="Préparation 2027"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clampedReal * 100)}
    >
      <svg className="dial-svg" viewBox="0 0 340 340" aria-hidden="true">
        <circle className="dial-face" cx={C} cy={C} r={156} />
        {sorted.map((p) => {
          const a0 = angleOf(p.start) + 1.2
          const a1 = angleOf(p.end) - 1.2
          if (a1 <= a0) return null
          const [lx, ly] = at(158, (a0 + a1) / 2)
          return (
            <g key={p.number}>
              <path className="dial-phase" d={arc(140, a0, a1)} />
              <text className="dial-numeral" x={lx} y={ly} textAnchor="middle" dominantBaseline="central">
                {ROMAN[p.number - 1] ?? p.number}
              </text>
            </g>
          )
        })}
        {elapsed > 0.5 ? <path className="dial-elapsed" d={arc(140, 0, Math.min(elapsed, 359.9))} pathLength={1} /> : null}
        {total ? <circle className="dial-today" cx={tx} cy={ty} r={5} /> : null}
        <circle className="dial-track" cx={C} cy={C} r={118} />
        {clampedReal > 0.002 ? (
          <path className="dial-real" d={arc(118, 0, Math.min(clampedReal * 360, 359.9))} pathLength={1} />
        ) : null}
        <circle className="dial-planned" cx={px} cy={py} r={3.5} />
      </svg>
      <div className="dial-center">
        <span className="dial-label">Préparation 2027</span>
        <span className="dial-value">{pct(real)}</span>
        <span className="dial-meta">prévu : {pct(planned)}</span>
        {late ? <Badge tone="warn">En retard</Badge> : null}
      </div>
    </div>
  )
}
