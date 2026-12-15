import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale/fr'
import { daysBetween } from '@/domain/dates'
import type { Phase } from '@/domain/types'
import { phaseState } from '@/shell/sky'
import Badge from '@/ui/Badge'

const pct = (v: number) => `${Math.round(v * 100)} %`
const shortDay = (day: string) => format(parseISO(day), 'd MMM', { locale: fr })
const longDay = (day: string) => format(parseISO(day), 'd MMMM yyyy', { locale: fr })
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const pos = (v: number) => `${(v * 100).toFixed(2)}%`

/* Anneau : rayon dans un repère de 120 × 120. */
const R = 50
const C = 2 * Math.PI * R

type Props = {
  real: number
  planned: number
  phases?: Pick<Phase, 'number' | 'start' | 'end'>[]
  today?: string
  /** Date visée (début de stage), marquée sur la frise. */
  target?: string
  /** Texte du compte à rebours, affiché en grand. */
  countdown?: string
}

/**
 * La carte principale de la vue d'ensemble, à la manière d'un widget Apple :
 * le compte à rebours en grand, un anneau pour la préparation (le point montre le prévu)
 * et la frise des 6 phases, avec un curseur à la date du jour et un repère au départ visé.
 */
export default function PrepCard({ real, planned, phases = [], today, target, countdown }: Props) {
  const late = planned - real > 0.1
  const sorted = [...phases].sort((a, b) => a.number - b.number)
  const start = sorted[0]?.start
  const end = sorted.at(-1)?.end
  const total = start && end ? Math.max(1, daysBetween(start, end)) : 0
  const at = (day: string) => (total ? clamp(daysBetween(start!, day) / total) : 0)
  const now = today && total ? at(today) : 0
  const goal = target && total ? at(target) : null
  const clampedReal = clamp(real)
  const clampedPlanned = clamp(planned)
  const planAngle = clampedPlanned * 2 * Math.PI // le SVG est déjà tourné d’un quart de tour

  return (
    <div className="hero-card">
      <div className="hero-top">
        <div className="hero-count">
          {countdown ? <strong className="countdown">{countdown}</strong> : null}
          <p className="hero-caption">
            {target ? `avant le départ visé, le ${longDay(target)}` : 'avant le départ visé'}
          </p>
        </div>

        <div
          className={late ? 'ring is-late' : 'ring'}
          role="progressbar"
          aria-label="Préparation 2027"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clampedReal * 100)}
        >
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="ring-track" cx="60" cy="60" r={R} />
            <circle
              className="ring-fill"
              cx="60"
              cy="60"
              r={R}
              strokeDasharray={C}
              strokeDashoffset={C * (1 - clampedReal)}
              style={{ ['--ring-c' as string]: C }}
            />
            <circle
              className="ring-plan"
              cx={(60 + R * Math.cos(planAngle)).toFixed(2)}
              cy={(60 + R * Math.sin(planAngle)).toFixed(2)}
              r="3.2"
            />
          </svg>
          <span className="ring-center" aria-hidden="true">
            <span className="ring-value">{pct(real)}</span>
          </span>
        </div>
      </div>

      {total ? (
        <div className="timeline" aria-hidden="true">
          <ol className="timeline-track">
            {sorted.map((p) => {
              const state = today ? phaseState(p, today) : 'a-venir'
              const length = Math.max(1, daysBetween(p.start, p.end))
              const inside = state === 'en-cours' && today ? clamp(daysBetween(p.start, today) / length) : 0
              return (
                <li
                  key={p.number}
                  className={`timeline-seg is-${state}`}
                  style={{ flexGrow: Math.max(1, daysBetween(p.start, p.end) + 1) }}
                >
                  <span className="timeline-num">{p.number}</span>
                  <span className="timeline-bar">
                    {state === 'en-cours' ? <span className="timeline-bar-fill" style={{ width: pos(inside) }} /> : null}
                  </span>
                </li>
              )
            })}
          </ol>
          {goal !== null ? <span className="timeline-target" style={{ left: pos(goal) }} /> : null}
          {today ? <span className="timeline-now" style={{ left: pos(now) }} /> : null}
          <div className="timeline-ends">
            <span>{shortDay(start!)}</span>
            {target && goal !== null && goal > 0.14 && goal < 0.86 ? (
              <span className="timeline-target-label" style={{ left: pos(goal) }}>
                départ le {shortDay(target)}
              </span>
            ) : null}
            <span>{shortDay(end!)}</span>
          </div>
        </div>
      ) : null}

      <div className="hero-foot">
        <span className="hero-foot-label">Préparation 2027</span>
        <span className="hero-foot-meta">
          {pct(real)} fait, {pct(planned)} prévu
        </span>
        {late ? <Badge tone="warn">En retard</Badge> : null}
      </div>
    </div>
  )
}
