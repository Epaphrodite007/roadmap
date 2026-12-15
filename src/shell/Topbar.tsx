import { useLocation } from 'react-router-dom'
import { Palette, Plus } from 'lucide-react'
import { titleFor } from '@/shell/routeTitles'
import { THEME_LABELS, type ThemeMode } from '@/theme/theme'

interface Props {
  /** Conservé pour compatibilité : la navigation passe par les onglets. */
  onMenu?: () => void
  theme: ThemeMode
  onCycleTheme: () => void
  onAdd?: () => void
}

export default function Topbar({ theme, onCycleTheme, onAdd }: Props) {
  const { pathname } = useLocation()
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="breadcrumb">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-word">Roadmap 2027</span>
          <span className="breadcrumb-sep" aria-hidden="true">/</span>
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
        <button type="button" className="nova-btn-primary topbar-add" disabled={!onAdd} onClick={onAdd}>
          <Plus size={16} aria-hidden="true" /> Ajout
        </button>
      </div>
    </header>
  )
}
