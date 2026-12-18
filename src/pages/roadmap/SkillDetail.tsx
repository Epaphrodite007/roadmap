import { Link, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { realSkillProgress } from '@/db/repo/dashboard'
import {
  confirmLevel, createCriterion, listCriteria, listDependencies, listExercises, listLessons, listModules, listSkills,
  updateSkill,
} from '@/db/repo/learning'
import { competencyStatus, listAssessments, listCompetencies, skillDemonstrated } from '@/db/repo/evaluation'
import { COMPETENCY_STATUS_LABELS } from '@/engine/types'
import { moduleProgress, suggestLevel } from '@/domain/progress'
import { MASTERY_LABELS, SKILL_PRIORITY_LABELS, type MasteryLevel, type Resource } from '@/domain/types'
import Badge from '@/ui/Badge'
import Empty from '@/ui/Empty'
import { useGlassNav } from '@/ui/glassNav'
import OriginMark from '@/ui/OriginMark'
import Ring from '@/ui/Ring'
import AddInline from './AddInline'
import Editable from './Editable'
import LevelConfirm from './LevelConfirm'
import ModuleBlock, { CriteriaList } from './ModuleBlock'
import SkillIcon, { skillHue } from './SkillIcon'

/* L'échelle des niveaux, de « Non commencé » à « Maîtrisé » (« À évaluer » se place avant). */
const LADDER: MasteryLevel[] = ['NON_COMMENCE', 'EN_APPRENTISSAGE', 'EN_PRATIQUE', 'A_CONSOLIDER', 'MAITRISE']

function Ladder({ current, suggested }: { current: MasteryLevel; suggested: MasteryLevel }) {
  const reached = LADDER.indexOf(current)
  return (
    <ol className="ladder" aria-hidden="true">
      {LADDER.map((level, i) => {
        const cls = ['ladder-step']
        if (i <= reached) cls.push('is-reached')
        if (level === current) cls.push('is-current')
        if (level === suggested && suggested !== current) cls.push('is-suggested')
        return (
          <li key={level} className={cls.join(' ')}>
            <span className="ladder-dot" />
            <span className="ladder-label">{MASTERY_LABELS[level]}</span>
          </li>
        )
      })}
    </ol>
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`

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
  const go = useGlassNav()
  const data = useLive(async () => {
    const [skills, deps, modules, lessons, exercises, criteria] = await Promise.all([
      listSkills(database), listDependencies(database), listModules(undefined, database), listLessons(database),
      listExercises(database), listCriteria(database),
    ])
    const competencies = await listCompetencies(skillId, database)
    const evaluable = await Promise.all(
      competencies.map(async (competency) => ({
        competency,
        ...(await competencyStatus(competency.id, database)),
        assessments: await listAssessments(competency.id, database),
      })),
    )
    const demonstrated = await skillDemonstrated(skillId, database)
    return { skills, deps, modules, lessons, exercises, criteria, evaluable, demonstrated }
  }, [database, skillId])
  if (!data) return <div role="status" className="nova-kicker">Chargement…</div>

  const skill = data.skills.find((s) => s.id === skillId)
  if (!skill) {
    return (
      <div>
        <Empty title="Compétence introuvable" />
        <Link to="/roadmap" onClick={go('/roadmap', 'pop')}>Retour à la Roadmap</Link>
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
  })

  const validated = exercises.filter((e) => e.state === 'VALIDE').length
  const allCriteria = [...moduleCriteria, ...mastery]
  const metCount = allCriteria.filter((c) => c.met).length
  const moduleProgresses = modules.map((m) =>
    moduleProgress(exercises.filter((e) => e.moduleId === m.id), moduleCriteria.filter((c) => c.moduleId === m.id)),
  )
  const scrollToModule = (id: string) =>
    document.getElementById(`mod-${id}`)?.closest('section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="skill-detail" data-hue={skillHue(skill.code)}>
      <header className="skill-hero">
        <p className="back-link">
          <Link to="/roadmap" onClick={go('/roadmap', 'pop')}>
            <ChevronLeft aria-hidden="true" />
            Roadmap
          </Link>
        </p>
        <div className="skill-hero-top">
          <SkillIcon code={skill.code} size="lg" />
          <div className="skill-hero-text">
            <h1 className="nova-page-title">
              <Editable value={skill.title} label="le titre de la compétence" onSave={(title) => void updateSkill(skill.id, { title }, database)} />
            </h1>
            <div className="skill-meta">
              {skill.level === 'MAITRISE' && !data.demonstrated ? <Badge tone="warn">Maîtrisé (non démontré)</Badge> : null}
              <Badge>{`Priorité ${SKILL_PRIORITY_LABELS[skill.priority].toLowerCase()}`}</Badge>
              <span className="roadmap-hint">{plural(modules.length, 'module', 'modules')}</span>
              <OriginMark origin={skill.origin} />
            </div>
          </div>
        </div>
        <p className="skill-objective">
          <Editable
            value={skill.objective}
            label="l'objectif de la compétence"
            multiline
            allowEmpty
            onSave={(objective) => void updateSkill(skill.id, { objective }, database)}
          />
        </p>
        {required.length > 0 ? <p className="skill-requires">Nécessite : {required.map((s) => s.title).join(', ')}</p> : null}
      </header>

      <section className="panel skill-level" aria-label="Niveau">
        <div className="skill-level-top">
          <Ring value={progress} label={`Progression ${skill.title}`} size={116} showValue className="skill-level-ring" />
          <div>
            <p className="skill-level-title">Progression réelle</p>
            <p className="roadmap-hint">
              {validated} sur {plural(exercises.length, 'exercice validé', 'exercices validés')}, {metCount} sur{' '}
              {plural(allCriteria.length, 'critère atteint', 'critères atteints')}.
            </p>
          </div>
        </div>
        <Ladder current={skill.level} suggested={suggested} />
        <LevelConfirm current={skill.level} suggested={suggested} masteryAllowed={data.demonstrated} onConfirm={async (level) => void (await confirmLevel(skill.id, level, database))} />
        <p className="skill-note">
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

      <section className="panel" aria-label="Compétences évaluables">
        <h2 className="panel-title">Compétences évaluables</h2>
        {data.evaluable.length === 0 ? (
          <p className="roadmap-hint">
            Aucune épreuve pour ce domaine pour l’instant : il ne peut pas encore être déclaré Maîtrisé.
          </p>
        ) : (
          <ul className="item-list">
            {data.evaluable.map((e) => (
              <li key={e.competency.id}>
                <strong>{e.competency.title}</strong> <Badge tone={e.status === 'MAITRISEE' ? 'ok' : 'neutral'}>{COMPETENCY_STATUS_LABELS[e.status]}</Badge>
                {e.unmet.length > 0 ? (
                  <ul className="roadmap-hint">
                    {e.unmet.map((u) => <li key={u}>{u}</li>)}
                  </ul>
                ) : null}
                {e.assessments.length > 0 ? (
                  <p className="roadmap-hint">
                    Épreuves :{' '}
                    {e.assessments.map((a, i) => (
                      <span key={a.id}>
                        {i > 0 ? ', ' : ''}
                        <Link to={`/evaluations/${a.id}`}>{a.title}</Link>
                      </span>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel skill-resources" aria-label="Ressources">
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

      <div className="modules-head">
        <h2 className="panel-title">Modules</h2>
        {modules.length > 1 ? (
          <nav className="module-strip" aria-label="Aller à un module">
            {modules.map((m, i) => (
              <button key={m.id} type="button" className="module-chip" onClick={() => scrollToModule(m.id)}>
                <Ring value={moduleProgresses[i]} size={30} />
                <span className="module-chip-code">{m.code}</span>
                <span className="module-chip-title">{m.title}</span>
              </button>
            ))}
          </nav>
        ) : null}
      </div>
      {modules.map((m, i) => (
        <ModuleBlock
          key={m.id}
          module={m}
          lessons={lessons.filter((l) => l.moduleId === m.id)}
          exercises={exercises.filter((e) => e.moduleId === m.id)}
          criteria={moduleCriteria.filter((c) => c.moduleId === m.id)}
          progress={moduleProgresses[i]}
          database={database}
        />
      ))}
    </div>
  )
}
