import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { CheckSquare, ClipboardCheck, Gauge, Map, Orbit, Settings, type LucideIcon } from 'lucide-react'
import { routeTitles } from '@/shell/routeTitles'
import { useGlassNav } from '@/ui/glassNav'

const items: { to: string; icon: LucideIcon }[] = [
  { to: '/', icon: Gauge },
  { to: '/taches', icon: CheckSquare },
  { to: '/roadmap', icon: Map },
  { to: '/evaluations', icon: ClipboardCheck },
  { to: '/voyage', icon: Orbit },
  { to: '/parametres', icon: Settings },
]

interface Props {
  /** Conservés pour compatibilité : la navigation reste toujours visible, il n'y a plus de menu à ouvrir. */
  open?: boolean
  onNavigate?: () => void
}

/** Sur téléphone, la barre se fait plus petite quand on fait défiler vers le bas, comme sur iOS 26. */
function useCompactOnScroll() {
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    // On lit la position de défilement de la page, quel que soit l'élément qui défile.
    const read = () => window.scrollY || document.scrollingElement?.scrollTop || 0
    let last = read()
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const y = read()
        if (y < 60) setCompact(false)
        else if (y > last + 6) setCompact(true)
        else if (y < last - 6) setCompact(false)
        last = y
      })
    }
    document.addEventListener('scroll', onScroll, { passive: true, capture: true })
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true })
      cancelAnimationFrame(frame)
    }
  }, [])
  return compact
}

/**
 * Navigation en Liquid Glass : une capsule de verre qui flotte en bas de l'écran sur téléphone, avec
 * une lentille qui glisse jusqu'à l'onglet ouvert ; un panneau de verre à gauche sur grand écran.
 */
export default function Sidebar({ onNavigate }: Props) {
  const compact = useCompactOnScroll()
  const go = useGlassNav()
  return (
    <aside className={`tabbar${compact ? ' is-compact' : ''}`}>
      <nav className="tabbar-nav" aria-label="Navigation principale">
        {items.map(({ to, icon: Icon }) => {
          const glide = go(to, to === '/voyage' ? 'voyage' : 'tab')
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={(e) => {
                onNavigate?.()
                glide(e)
              }}
              title={routeTitles[to]}
              className={({ isActive }) => `tab${isActive ? ' is-active' : ''}`}
            >
              <Icon className="tab-icon" aria-hidden="true" />
              <span className="tab-label">{routeTitles[to]}</span>
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
