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
  /** Conservés pour compatibilité : la navigation reste toujours visible, il n'y a plus de menu à ouvrir. */
  open?: boolean
  onNavigate?: () => void
}

/**
 * Navigation à la manière d'Apple : une barre d'onglets translucide en bas de l'écran sur téléphone,
 * une barre latérale sur grand écran. L'onglet ouvert prend la couleur d'accent.
 */
export default function Sidebar({ onNavigate }: Props) {
  return (
    <aside className="tabbar">
      <nav className="tabbar-nav" aria-label="Navigation principale">
        {items.map(({ to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            title={routeTitles[to]}
            className={({ isActive }) => `tab${isActive ? ' is-active' : ''}`}
          >
            <Icon className="tab-icon" aria-hidden="true" />
            <span className="tab-label">{routeTitles[to]}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
