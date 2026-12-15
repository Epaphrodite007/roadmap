import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale/fr'
import { daysBetween } from '@/domain/dates'
import type { Phase } from '@/domain/types'
import { phaseState } from '@/shell/sky'
import Badge from '@/ui/Badge'

const pct = (v: number) => `${Math.round(v * 100)} %`
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
const longDay = (day: string) => format(parseISO(day), 'd MMM yyyy', { locale: fr })
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const pos = (v: number) => `${(v * 100).toFixed(2)}%`

type Props = {
  real: number
  planned: number
  phases?: Pick<Phase, 'number' | 'start' | 'end'>[]
  today?: string
  /** Date visée (début de stage), marquée sur la tranche. */
  target?: string
  /** Texte du compte à rebours, posé entre le signet et la date visée. */
  countdown?: string
}

/**
 * La tranche de l'année, vue comme le bord d'un Code : les phases en onglets, la part déjà vécue
 * encrée, un signet rouge à la date du jour et l'écart jusqu'au départ visé.
 * En dessous, la préparation réelle face au prévu.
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
  const bracket = countdown && goal !== null && goal > now

  const gap = countdown ? (
    <p
      className={bracket ? 'tranche-gap' : 'tranche-gap is-bare'}
      style={bracket ? { left: pos(now), width: pos(goal! - now) } : undefined}
    >
      <strong className="countdown">{countdown}</strong>
      <span className="sr-only"> avant le départ visé</span>
    </p>
  ) : null

  return (
    <div className="tranche">
      {total ? (
        <div className="tranche-book">
          {gap}
          <ol className="tranche-edge" aria-hidden="true">
            {sorted.map((p) => {
              const state = today ? phaseState(p, today) : 'a-venir'
              return (
                <li
                  key={p.number}
                  className={`tranche-phase is-${state}`}
                  style={{ flexGrow: Math.max(1, daysBetween(p.start, p.end) + 1) }}
                >
                  <span className="tranche-tab">{ROMAN[p.number - 1] ?? p.number}</span>
                </li>
              )
            })}
          </ol>
          <span className="tranche-ink" style={{ width: pos(now) }} aria-hidden="true" />
          {goal !== null ? <span className="tranche-target" style={{ left: pos(goal) }} aria-hidden="true" /> : null}
          {today ? <span className="signet" style={{ left: pos(now) }} aria-hidden="true" /> : null}
          <div className="tranche-ends" aria-hidden="true">
            <span>{longDay(start!)}</span>
            {target && goal !== null && goal > 0 && goal < 1 ? (
              <span className="tranche-target-label" style={{ left: pos(goal) }}>
                départ, {format(parseISO(target), 'd MMM', { locale: fr })}
              </span>
            ) : null}
            <span>{longDay(end!)}</span>
          </div>
        </div>
      ) : (
        gap
      )}

      <div className="tranche-prep">
        <p className="tranche-prep-text">
          <span className="tranche-prep-label">Préparation 2027</span>
          <span className="tranche-prep-value">{pct(real)}</span>
          <span className="tranche-prep-meta">prévu {pct(planned)}</span>
          {late ? <Badge tone="warn">En retard</Badge> : null}
        </p>
        <div
          className="tranche-rule"
          role="progressbar"
          aria-label="Préparation 2027"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clampedReal * 100)}
        >
          <span className="tranche-rule-fill" style={{ width: pos(clampedReal) }} />
          <span className="tranche-rule-plan" style={{ left: pos(clampedPlanned) }} />
        </div>
      </div>
    </div>
  )
}
