import { Link, useParams } from 'react-router-dom'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { realSkillProgress } from '@/db/repo/dashboard'
import {
  confirmLevel, createCriterion, listCriteria, listDependencies, listExercises, listLessons, listModules, listSkills,
  updateSkill,
} from '@/db/repo/learning'
import { moduleProgress, suggestLevel } from '@/domain/progress'
import { SKILL_PRIORITY_LABELS, type Resource } from '@/domain/types'
import Badge from '@/ui/Badge'
import Empty from '@/ui/Empty'
import OriginMark from '@/ui/OriginMark'
import ProgressBar from '@/ui/ProgressBar'
import AddInline from './AddInline'
import Editable from './Editable'
import LevelConfirm from './LevelConfirm'
import ModuleBlock, { CriteriaList } from './ModuleBlock'

const formatResources = (rs: Resource[]) => rs.map((r) => (r.url ? `${r.title} | ${r.url}` : r.title)).join('\n')
const parseResources = (text: string): Resource[] =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [title, ...rest] = l.split('|')
      const url = rest.join('|').trim()
      return { title: title.trim(), url: url === '' ? null : url }
    })

export default function SkillDetail({ database = db }: { database?: RoadmapDB }) {
  const { skillId = '' } = useParams()
  const data = useLive(async () => {
    const [skills, deps, modules, lessons, exercises, criteria] = await Promise.all([
      listSkills(database), listDependencies(database), listModules(undefined, database), listLessons(database),
      listExercises(database), listCriteria(database),
    ])
    return { skills, deps, modules, lessons, exercises, criteria }
  }, [database, skillId])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  const skill = data.skills.find((s) => s.id === skillId)
  if (!skill) {
    return (
      <div>
        <Empty title="Compétence introuvable" />
        <Link to="/roadmap">Retour à la Roadmap</Link>
      </div>
    )
  }

  const modules = data.modules.filter((m) => m.skillId === skill.id)
  const moduleIds = new Set(modules.map((m) => m.id))
  const lessons = data.lessons.filter((l) => moduleIds.has(l.moduleId))
  const exercises = data.exercises.filter((e) => moduleIds.has(e.moduleId))
  const moduleCriteria = data.criteria.filter((c) => c.moduleId !== null && moduleIds.has(c.moduleId))
  const mastery = data.criteria.filter((c) => c.skillId === skill.id && c.moduleId === null)
  const progress = realSkillProgress([skill], modules, exercises, data.criteria)[skill.id] ?? 0
  const required = data.deps
    .filter((d) => d.skillId === skill.id)
    .map((d) => data.skills.find((s) => s.id === d.requiresSkillId))
    .filter((s) => s !== undefined)

  const suggested = suggestLevel({
    lessonsSeen: lessons.filter((l) => l.seen).length,
    exercisesStarted: exercises.filter((e) => e.state !== 'A_FAIRE').length,
    exercisesValidated: exercises.filter((e) => e.state === 'VALIDE').length,
    moduleCriteriaMet: moduleCriteria.filter((c) => c.met).length,
    moduleCriteriaTotal: moduleCriteria.length,
    masteryCriteria: mastery,
  })

  return (
    <div className="skill-detail">
      <header>
        <p className="nova-kicker"><Link to="/roadmap">Roadmap</Link></p>
        <h1 className="nova-page-title">
          {skill.code}. <Editable value={skill.title} label="le titre de la compétence" onSave={(title) => void updateSkill(skill.id, { title }, database)} />
        </h1>
        <div className="skill-meta">
          <Badge>{SKILL_PRIORITY_LABELS[skill.priority]}</Badge>
          <OriginMark origin={skill.origin} />
        </div>
        <p>
          <Editable
            value={skill.objective}
            label="l'objectif de la compétence"
            multiline
            allowEmpty
            onSave={(objective) => void updateSkill(skill.id, { objective }, database)}
          />
        </p>
        {required.length > 0 ? <p>Nécessite : {required.map((s) => s.title).join(', ')}</p> : null}
      </header>

      <section className="panel" aria-label="Niveau">
        <ProgressBar value={progress} label={`Progression ${skill.title}`} />
        <p className="roadmap-hint">{Math.round(progress * 100)} % de progression réelle</p>
        <LevelConfirm current={skill.level} suggested={suggested} onConfirm={async (level) => void (await confirmLevel(skill.id, level, database))} />
        <p>
          Note d’évaluation :{' '}
          <Editable
            value={skill.evaluationNote}
            label="la note d'évaluation"
            multiline
            allowEmpty
            onSave={(evaluationNote) => void updateSkill(skill.id, { evaluationNote }, database)}
          />
        </p>
      </section>

      <section className="panel" aria-label="Ressources">
        <h2 className="panel-title">Ressources</h2>
        <ul className="item-list">
          {skill.resources.map((r, i) => (
            <li key={`${r.title}-${i}`}>
              {r.url ? (
                <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
              ) : (
                <span>{r.title}</span>
              )}
            </li>
          ))}
        </ul>
        <Editable
          value={formatResources(skill.resources)}
          label="les ressources (une par ligne : titre | url)"
          hideValue
          multiline
          allowEmpty
          onSave={(text) => void updateSkill(skill.id, { resources: parseResources(text) }, database)}
        />
      </section>

      <section className="panel" aria-label="Critères de maîtrise">
        <h2 className="panel-title">Critères de maîtrise</h2>
        <CriteriaList criteria={mastery} database={database} mastery />
        <AddInline label="Ajouter un critère de maîtrise" onAdd={(label) => void createCriterion({ skillId: skill.id, label }, database)} />
      </section>

      <h2 className="panel-title">Modules</h2>
      {modules.map((m) => (
        <ModuleBlock
          key={m.id}
          module={m}
          lessons={lessons.filter((l) => l.moduleId === m.id)}
          exercises={exercises.filter((e) => e.moduleId === m.id)}
          criteria={moduleCriteria.filter((c) => c.moduleId === m.id)}
          progress={moduleProgress(exercises.filter((e) => e.moduleId === m.id), moduleCriteria.filter((c) => c.moduleId === m.id))}
          database={database}
        />
      ))}
    </div>
  )
}
