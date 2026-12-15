import {
  Briefcase, Container, Cpu, Database, FileCode, GitBranch, Network, Server, ShieldCheck, Terminal, type LucideIcon,
} from 'lucide-react'
import type { Skill } from '@/domain/types'

/* Une icône et une couleur par compétence, comme les icônes d'apps : on reconnaît une compétence d'un coup d'œil. */
const LOOK: Record<Skill['code'], { icon: LucideIcon; hue: string }> = {
  A: { icon: Cpu, hue: 'blue' },
  B: { icon: FileCode, hue: 'yellow' },
  C: { icon: Server, hue: 'indigo' },
  D: { icon: Database, hue: 'orange' },
  E: { icon: Terminal, hue: 'gray' },
  F: { icon: GitBranch, hue: 'red' },
  G: { icon: Network, hue: 'teal' },
  H: { icon: ShieldCheck, hue: 'green' },
  I: { icon: Container, hue: 'cyan' },
  J: { icon: Briefcase, hue: 'purple' },
}

export const skillHue = (code: Skill['code']) => LOOK[code]?.hue ?? 'blue'

export default function SkillIcon({ code, size = 'md' }: { code: Skill['code']; size?: 'sm' | 'md' | 'lg' }) {
  const look = LOOK[code] ?? LOOK.A
  const Icon = look.icon
  return (
    <span className={`skill-icon is-${size}`} data-hue={look.hue} aria-hidden="true">
      <Icon />
    </span>
  )
}
