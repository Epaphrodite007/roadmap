import { useEffect, useMemo, useRef } from 'react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { alive } from '@/db/repo/base'
import { todayLocal } from '@/domain/dates'
import { constellation, starField } from '@/shell/sky'

type Props = { database?: RoadmapDB; today?: string }

/**
 * Ciel de fond commun à toutes les pages : étoiles fixes et constellation des 6 phases,
 * la phase en cours brille. Purement décoratif, il suit doucement le pointeur.
 */
export default function Sky({ database = db, today = todayLocal() }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const stars = useMemo(() => starField(), [])
  const phases = useLive(async () => alive(await database.phases.toArray()), [database])
  const points = useMemo(() => constellation(phases ?? [], today), [phases, today])

  useEffect(() => {
    const el = ref.current
    if (!el || typeof window.matchMedia !== 'function') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--px', ((e.clientX / window.innerWidth) - 0.5).toFixed(3))
        el.style.setProperty('--py', ((e.clientY / window.innerHeight) - 0.5).toFixed(3))
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  const current = points.findIndex((p) => p.state === 'en-cours')
  const reached = current === -1 ? points.filter((p) => p.state === 'passee').length - 1 : current

  return (
    <div className="sky" ref={ref} aria-hidden="true">
      <div className="sky-glow" />
      <svg className="sky-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <g className="sky-far">
          {stars.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              opacity={s.o}
              className={s.twinkle ? 'sky-star is-twinkling' : 'sky-star'}
              style={s.twinkle ? { animationDelay: `${(i % 7) * 0.9}s` } : undefined}
            />
          ))}
        </g>
        <g className="sky-path">
          {points.slice(1).map((p, i) => {
            const a = points[i]
            return (
              <line
                key={p.number}
                x1={a.x}
                y1={a.y}
                x2={p.x}
                y2={p.y}
                className={i < reached ? 'sky-link is-done' : 'sky-link'}
              />
            )
          })}
          {points.map((p) => (
            <g key={p.number} className={`sky-phase is-${p.state}`} transform={`translate(${p.x} ${p.y})`}>
              {p.state === 'en-cours' ? <circle className="sky-halo" r={18} /> : null}
              <circle className="sky-dot" r={p.state === 'en-cours' ? 4.5 : 3} />
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}
