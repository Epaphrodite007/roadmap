import { NavLink } from 'react-router-dom'
import { CheckSquare, Gauge, Map, Orbit, Settings, type LucideIcon } from 'lucide-react'
import { routeTitles } from '@/shell/routeTitles'

const items: { to: string; icon: LucideIcon }[] = [
  { to: '/', icon: Gauge },
  { to: '/taches', icon: CheckSquare },
  { to: '/roadmap', icon: Map },
  { to: '/voyage', icon: Orbit },
  { to: '/parametres', icon: Settings },
]

interface Props {
  /** Conservés pour compatibilité : les onglets restent toujours visibles, il n'y a plus de menu à ouvrir. */
  open?: boolean
  onNavigate?: () => void
}

/**
 * Onglets de pouce, comme ceux d'un Code : en bas de l'écran sur téléphone,
 * sur le bord droit de la page sur grand écran. L'onglet ouvert est rouge et sort du bord.
 */
export default function Sidebar({ onNavigate }: Props) {
  return (
    <aside className="onglets">
      <nav className="onglets-nav" aria-label="Navigation principale">
        {items.map(({ to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            title={routeTitles[to]}
            className={({ isActive }) => `onglet${isActive ? ' is-active' : ''}`}
          >
            <Icon className="onglet-icon" aria-hidden="true" />
            <span className="onglet-label">{routeTitles[to]}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
