import { Link } from 'react-router-dom'
import { MASTERY_LABELS, SKILL_PRIORITY_LABELS, type Skill } from '@/domain/types'
import Badge from '@/ui/Badge'
import OriginMark from '@/ui/OriginMark'
import ProgressBar from '@/ui/ProgressBar'

export default function SkillCard({ skill, progress }: { skill: Skill; progress: number }) {
  return (
    <Link to={`/roadmap/${skill.id}`} className="nova-card skill-card p-5">
      <div className="skill-card-head">
        <strong>
          {skill.code}. {skill.title}
        </strong>
        <OriginMark origin={skill.origin} />
      </div>
      <div className="skill-meta">
        <Badge tone={skill.level === 'MAITRISE' ? 'ok' : 'neutral'}>{MASTERY_LABELS[skill.level]}</Badge>
        <span className="roadmap-hint">{SKILL_PRIORITY_LABELS[skill.priority]}</span>
      </div>
      <ProgressBar value={progress} label={`Progression ${skill.title}`} />
      <span className="roadmap-hint">{Math.round(progress * 100)} %</span>
    </Link>
  )
}
