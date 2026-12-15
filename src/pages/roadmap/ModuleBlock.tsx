import type { RoadmapDB } from '@/db/db'
import {
  createCriterion, createExercise, createLesson, setCriterionMet, setExerciseState, softDeleteCriterion,
  softDeleteExercise, softDeleteLesson, toggleLessonSeen, updateCriterion, updateExercise, updateLesson, updateModule,
} from '@/db/repo/learning'
import {
  ITEM_STATE_LABELS, type Criterion, type Exercise, type ItemState, type LearningModule, type Lesson,
} from '@/domain/types'
import Badge from '@/ui/Badge'
import Button from '@/ui/Button'
import OriginMark from '@/ui/OriginMark'
import Ring from '@/ui/Ring'
import AddInline from './AddInline'
import Editable from './Editable'

type Props = {
  module: LearningModule
  lessons: Lesson[]
  exercises: Exercise[]
  criteria: Criterion[]
  progress: number
  database: RoadmapDB
}

export default function ModuleBlock({ module: m, lessons, exercises, criteria, progress, database }: Props) {
  return (
    <section className="module-block" aria-labelledby={`mod-${m.id}`}>
      <div className="module-head">
        <div className="module-head-text">
          <h3 className="panel-title" id={`mod-${m.id}`}>
            {m.code} · <Editable value={m.title} label={`le titre du module ${m.code}`} onSave={(title) => void updateModule(m.id, { title }, database)} />
          </h3>
          <p className="panel-subtitle">
            {m.estimatedMinutes} min estimées
            {m.completedAt ? ', module terminé' : ''}
          </p>
          <OriginMark origin={m.origin} />
        </div>
        <Ring value={progress} label={`Progression du module ${m.code}`} size={52} showValue />
      </div>
      <p className="roadmap-hint">Les exercices validés et les critères atteints comptent, les leçons vues non.</p>
      <Editable
        value={m.objective}
        label={`l'objectif du module ${m.code}`}
        multiline
        allowEmpty
        onSave={(objective) => void updateModule(m.id, { objective }, database)}
      />
      {m.miniProject ? <p><strong>Mini-projet :</strong> {m.miniProject}</p> : null}

      <h4 className="nova-kicker module-sub">
        Leçons <span className="module-sub-count">{lessons.filter((l) => l.seen).length} sur {lessons.length} vues</span>
      </h4>
      <ul className="item-list">
        {lessons.map((l) => (
          <li key={l.id} className="item-row">
            <span className="item-row-main">
              <input
                type="checkbox"
                aria-label={`Leçon vue : ${l.title}`}
                checked={l.seen}
                onChange={() => void toggleLessonSeen(l.id, database)}
              />
              <Editable value={l.title} label={`la leçon ${l.title}`} onSave={(title) => void updateLesson(l.id, { title }, database)} />
              <OriginMark origin={l.origin} />
            </span>
            <button type="button" className="task-link" aria-label={`Supprimer la leçon ${l.title}`} onClick={() => void softDeleteLesson(l.id, database)}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>
      <AddInline label="Ajouter une leçon" onAdd={(title) => void createLesson({ moduleId: m.id, title }, database)} />

      <h4 className="nova-kicker module-sub">
        Exercices{' '}
        <span className="module-sub-count">
          {exercises.filter((e) => e.state === 'VALIDE').length} sur {exercises.length} validés
        </span>
      </h4>
      <ul className="item-list">
        {exercises.map((e) => (
          <li key={e.id} className="item-row">
            <span className="item-row-main">
              <Editable value={e.statement} label={`l'énoncé ${e.statement}`} multiline onSave={(statement) => void updateExercise(e.id, { statement }, database)} />
              <OriginMark origin={e.origin} />
              <Badge tone={e.state === 'VALIDE' ? 'ok' : 'neutral'}>{ITEM_STATE_LABELS[e.state]}</Badge>
            </span>
            <select
              className="nova-input"
              style={{ width: 'auto' }}
              aria-label={`État de l'exercice : ${e.statement}`}
              value={e.state}
              onChange={(ev) => void setExerciseState(e.id, ev.target.value as ItemState, undefined, database)}
            >
              {(Object.keys(ITEM_STATE_LABELS) as ItemState[]).map((s) => (
                <option key={s} value={s}>{ITEM_STATE_LABELS[s]}</option>
              ))}
            </select>
            {e.state === 'VALIDE' ? (
              <span>
                Preuve (URL) :{' '}
                <Editable
                  value={e.proofUrl ?? ''}
                  label={`la preuve de l'exercice ${e.statement}`}
                  allowEmpty
                  onSave={(url) => void setExerciseState(e.id, 'VALIDE', url, database)}
                />
              </span>
            ) : null}
            <button type="button" className="task-link" aria-label={`Supprimer l'exercice ${e.statement}`} onClick={() => void softDeleteExercise(e.id, database)}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>
      <AddInline label="Ajouter un exercice" onAdd={(statement) => void createExercise({ moduleId: m.id, statement }, database)} />

      <h4 className="nova-kicker module-sub">
        Critères de validation{' '}
        <span className="module-sub-count">
          {criteria.filter((c) => c.met).length} sur {criteria.length} atteints
        </span>
      </h4>
      <CriteriaList criteria={criteria} database={database} />
      <AddInline label="Ajouter un critère" onAdd={(label) => void createCriterion({ moduleId: m.id, label }, database)} />
    </section>
  )
}

export function CriteriaList({ criteria, database, mastery = false }: { criteria: Criterion[]; database: RoadmapDB; mastery?: boolean }) {
  return (
    <ul className="item-list">
      {criteria.map((c) => (
        <li key={c.id} className="item-row">
          <span className="item-row-main">
            <input
              type="checkbox"
              aria-label={`Critère atteint : ${c.label}`}
              checked={c.met}
              onChange={(ev) => void setCriterionMet(c.id, ev.target.checked, undefined, database)}
            />
            <Editable value={c.label} label={`le critère ${c.label}`} multiline onSave={(label) => void updateCriterion(c.id, { label }, database)} />
            <OriginMark origin={c.origin} />
          </span>
          <span>
            Preuve :{' '}
            <Editable
              value={c.proof ?? ''}
              label={`la preuve du critère ${c.label}`}
              allowEmpty
              onSave={(proof) => void setCriterionMet(c.id, c.met, proof, database)}
            />
          </span>
          {mastery && c.met && !(c.proof ?? '').trim() ? <span className="roadmap-hint">Preuve requise pour la maîtrise</span> : null}
          <Button variant="secondary" aria-label={`Supprimer le critère ${c.label}`} onClick={() => void softDeleteCriterion(c.id, database)}>
            Supprimer
          </Button>
        </li>
      ))}
    </ul>
  )
}
