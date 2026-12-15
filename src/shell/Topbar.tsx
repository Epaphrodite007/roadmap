import { useLocation } from 'react-router-dom'
import { Menu, Palette, Plus } from 'lucide-react'
import { titleFor } from '@/shell/routeTitles'
import { THEME_LABELS, type ThemeMode } from '@/theme/theme'

interface Props {
  onMenu: () => void
  theme: ThemeMode
  onCycleTheme: () => void
  onAdd?: () => void
}

export default function Topbar({ onMenu, theme, onCycleTheme, onAdd }: Props) {
  const { pathname } = useLocation()
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-btn mobile-menu-btn mobile-only" aria-label="Ouvrir le menu" onClick={onMenu}>
          <Menu size={20} />
        </button>
        <div className="breadcrumb">
          <span>ROADMAP</span>
          <span aria-hidden="true">/</span>
          <span className="breadcrumb-current">{titleFor(pathname)}</span>
        </div>
      </div>
      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={onCycleTheme}
          aria-label={`Thème : ${THEME_LABELS[theme]}. Changer de thème`}
          title={`Thème : ${THEME_LABELS[theme]}`}
        >
          <Palette size={18} />
        </button>
        <button
          type="button"
          className="nova-btn-primary"
          disabled={!onAdd}
          onClick={onAdd}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 16px' }}
        >
          <Plus size={16} aria-hidden="true" /> Ajout
        </button>
      </div>
    </header>
  )
}
