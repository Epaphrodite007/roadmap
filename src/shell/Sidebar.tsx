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
  /** Conservés pour compatibilité : le dock reste toujours visible, il n'y a plus de menu à ouvrir. */
  open?: boolean
  onNavigate?: () => void
}

/** Dock flottant en bas de l'écran : l'onglet actif s'élargit et affiche son nom. */
export default function Sidebar({ onNavigate }: Props) {
  return (
    <aside className="dock">
      <nav className="dock-nav" aria-label="Navigation principale">
        {items.map(({ to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            title={routeTitles[to]}
            className={({ isActive }) => `dock-item${isActive ? ' is-active' : ''}`}
          >
            <Icon className="dock-icon" aria-hidden="true" />
            <span className="dock-label">{routeTitles[to]}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
