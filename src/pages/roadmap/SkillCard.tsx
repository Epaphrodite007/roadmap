import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { MASTERY_LABELS, type Skill } from '@/domain/types'
import Badge from '@/ui/Badge'
import OriginMark from '@/ui/OriginMark'
import Ring from '@/ui/Ring'
import SkillIcon, { skillHue } from './SkillIcon'
import { useGlassNav } from '@/ui/glassNav'

export default function SkillCard({ skill, progress }: { skill: Skill; progress: number }) {
  const go = useGlassNav()
  const to = `/roadmap/${skill.id}`
  return (
    <Link to={to} onClick={go(to, 'push')} className="skill-card" data-hue={skillHue(skill.code)}>
      <SkillIcon code={skill.code} />
      <span className="skill-card-body">
        <strong className="skill-card-title">{skill.title}</strong>
        <span className="skill-meta">
          <Badge tone={skill.level === 'MAITRISE' ? 'ok' : 'neutral'}>{MASTERY_LABELS[skill.level]}</Badge>
          <OriginMark origin={skill.origin} />
        </span>
      </span>
      <Ring value={progress} label={`Progression ${skill.title}`} size={46} showValue className="skill-card-ring" />
      <ChevronRight className="skill-card-chevron" aria-hidden="true" />
    </Link>
  )
}
