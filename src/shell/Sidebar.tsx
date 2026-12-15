import { NavLink } from 'react-router-dom'
import { CheckSquare, Gauge, Map, Settings, type LucideIcon } from 'lucide-react'
import { routeTitles } from '@/shell/routeTitles'

const items: { to: string; icon: LucideIcon }[] = [
  { to: '/', icon: Gauge },
  { to: '/taches', icon: CheckSquare },
  { to: '/roadmap', icon: Map },
  { to: '/parametres', icon: Settings },
]

interface Props {
  open: boolean
  onNavigate: () => void
}

export default function Sidebar({ open, onNavigate }: Props) {
  return (
    <>
      <div className={`sidebar-backdrop${open ? ' is-visible' : ''}`} onClick={onNavigate} aria-hidden="true" />
      <aside className={`sidebar${open ? ' is-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-link">
            <span className="brand-name">Roadmap 2027</span>
          </span>
        </div>
        <nav className="sidebar-nav" aria-label="Navigation principale">
          <div className="nav-group">
            {items.map(({ to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={onNavigate}
                className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`}
              >
                <Icon className="nav-icon-svg" aria-hidden="true" />
                <span className="nav-label">{routeTitles[to]}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
    </>
  )
}
