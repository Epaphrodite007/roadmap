import { useEffect, useState, type FormEvent } from 'react'
import { db, type RoadmapDB } from '@/db/db'
import { useLive } from '@/db/hooks'
import { createTask, deleteTask, listSubTasks, saveSubTasks, updateTask, type SubTaskDraft } from '@/db/repo/tasks'
import { alive } from '@/db/repo/base'
import { listAssessments } from '@/db/repo/evaluation'
import { FirmDeadlineError } from '@/domain/tasks'
import {
  CATEGORY_LABELS, PRIORITY_LABELS, TASK_STATUS_LABELS,
  type Task, type TaskPriority, type TaskStatus, type WorkCategory,
} from '@/domain/types'
import Button from '@/ui/Button'
import Field from '@/ui/Field'
import Modal from '@/ui/Modal'

type Props = {
  initial?: Task
  onSaved: (task: Task) => void
  onCancel?: () => void
  /** Appelé après la suppression (logique) de la tâche modifiée. */
  onDeleted?: () => void
  database?: RoadmapDB
}

const errorText = (err: unknown) => (err instanceof Error && err.message ? err.message : 'erreur inconnue')

const opt = (entries: [string, string][]) =>
  entries.map(([v, l]) => (
    <option key={v} value={v}>{l}</option>
  ))

export default function TaskForm({ initial, onSaved, onCancel, onDeleted, database = db }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [category, setCategory] = useState<WorkCategory>(initial?.category ?? 'APPRENTISSAGE')
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? 'NORMALE')
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? 'A_FAIRE')
  const [startDate, setStartDate] = useState(initial?.startDate ?? '')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [firm, setFirm] = useState(initial?.isFirmDeadline ?? false)
  const [minutes, setMinutes] = useState(initial?.estimatedMinutes != null ? String(initial.estimatedMinutes) : '')
  const [goalId, setGoalId] = useState(initial?.goalId ?? '')
  const [skillId, setSkillId] = useState(initial?.skillId ?? '')
  const [moduleId, setModuleId] = useState(initial?.moduleId ?? '')
  const [projectId, setProjectId] = useState(initial?.projectId ?? '')
  // Les anciennes lignes n'ont pas le champ : undefined se lit comme null.
  const [assessmentId, setAssessmentId] = useState(initial?.assessmentId ?? '')
  const [subs, setSubs] = useState<SubTaskDraft[]>([])
  const [newSub, setNewSub] = useState('')
  const [error, setError] = useState('')
  const [confirmFirm, setConfirmFirm] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const firmChange = !!initial?.isFirmDeadline && ((dueDate || null) !== initial.dueDate || !firm)

  const links = useLive(async () => {
    const [goals, skills, modules, projects, assessments] = await Promise.all([
      database.goals.toArray(), database.skills.toArray(), database.modules.toArray(), database.projects.toArray(),
      listAssessments(undefined, database),
    ])
    return {
      goals: alive(goals),
      skills: alive(skills).sort((a, b) => a.sortOrder - b.sortOrder),
      modules: alive(modules).sort((a, b) => a.sortOrder - b.sortOrder),
      projects: alive(projects),
      assessments,
    }
  }, [database])

  useEffect(() => {
    if (!initial) return
    let active = true
    void listSubTasks(initial.id, database).then((rows) => {
      if (active) setSubs(rows.map((s) => ({ id: s.id, title: s.title, done: s.done })))
    })
    return () => {
      active = false
    }
  }, [initial, database])

  function addSub() {
    const clean = newSub.trim()
    if (!clean) return
    setSubs((s) => [...s, { title: clean, done: false }])
    setNewSub('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const clean = title.trim()
    if (!clean) {
      setError('Le titre est obligatoire.')
      return
    }
    const fields = {
      title: clean,
      description,
      category,
      priority,
      status,
      startDate: startDate || null,
      dueDate: dueDate || null,
      isFirmDeadline: firm,
      estimatedMinutes: minutes === '' ? null : Math.max(0, Number(minutes)),
      goalId: goalId || null,
      skillId: skillId || null,
      moduleId: moduleId || null,
      projectId: projectId || null,
      assessmentId: assessmentId || null,
    }
    let saved: Task
    try {
      setError('')
      saved = initial
      ? await updateTask(
          initial.id,
          { ...fields, completedAt: status === 'TERMINEE' ? (initial.completedAt ?? new Date().toISOString()) : null },
          { confirmFirm },
          database,
        )
      : await createTask(
          { ...fields, completedAt: status === 'TERMINEE' ? new Date().toISOString() : null, origin: 'utilisateur' },
          database,
        )
    } catch (err) {
      if (err instanceof FirmDeadlineError) {
        setError('Cette tâche a une échéance ferme : coche « Je confirme déplacer une échéance ferme » pour la modifier.')
        return
      }
      setError(`Enregistrement impossible : ${errorText(err)}.`)
      return
    }
    try {
      await saveSubTasks(saved.id, subs, database)
    } catch (err) {
      setError(`La tâche est enregistrée, mais pas ses sous-tâches : ${errorText(err)}.`)
      return
    }
    onSaved(saved)
  }

  async function remove() {
    if (!initial) return
    setDeleteError('')
    try {
      await deleteTask(initial.id, database)
    } catch (err) {
      setDeleteError(`Suppression impossible : ${errorText(err)}.`)
      return
    }
    setConfirmDelete(false)
    onDeleted?.()
  }

  const modulesOfSkill = (links?.modules ?? []).filter((m) => !skillId || m.skillId === skillId)

  return (
    <form className="task-form" onSubmit={(e) => void submit(e)}>
      <Field label="Titre">
        <input className="nova-input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      {error ? <p role="alert" className="is-alert">{error}</p> : null}
      <Field label="Description">
        <textarea className="nova-input task-textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <div className="task-form-row">
        <Field label="Catégorie">
          <select className="nova-input" value={category} onChange={(e) => setCategory(e.target.value as WorkCategory)}>
            {opt(Object.entries(CATEGORY_LABELS))}
          </select>
        </Field>
        <Field label="Priorité">
          <select className="nova-input" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
            {opt(Object.entries(PRIORITY_LABELS))}
          </select>
        </Field>
      </div>
      <div className="task-form-row">
        <Field label="Statut">
          <select className="nova-input" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
            {opt(Object.entries(TASK_STATUS_LABELS))}
          </select>
        </Field>
        <Field label="Durée estimée (min)">
          <input className="nova-input" type="number" min={0} step={5} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </Field>
      </div>
      <div className="task-form-row">
        <Field label="Début">
          <input className="nova-input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        <Field label="Échéance">
          <input className="nova-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
      </div>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <input type="checkbox" checked={firm} onChange={(e) => setFirm(e.target.checked)} /> Échéance ferme
      </label>
      {firmChange ? (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <input type="checkbox" checked={confirmFirm} onChange={(e) => setConfirmFirm(e.target.checked)} />
          Je confirme déplacer une échéance ferme
        </label>
      ) : null}
      <div className="task-form-row">
        <Field label="Objectif">
          <select className="nova-input" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">Aucun</option>
            {(links?.goals ?? []).map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </Field>
        <Field label="Projet">
          <select className="nova-input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Aucun</option>
            {(links?.projects ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="task-form-row">
        <Field label="Compétence">
          <select
            className="nova-input"
            value={skillId}
            onChange={(e) => {
              setSkillId(e.target.value)
              setModuleId('')
            }}
          >
            <option value="">Aucune</option>
            {(links?.skills ?? []).map((s) => <option key={s.id} value={s.id}>{s.code} · {s.title}</option>)}
          </select>
        </Field>
        <Field label="Module">
          <select className="nova-input" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
            <option value="">Aucun</option>
            {modulesOfSkill.map((m) => <option key={m.id} value={m.id}>{m.code} · {m.title}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Épreuve liée">
        <select className="nova-input" value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)}>
          <option value="">Aucune</option>
          {(links?.assessments ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
      </Field>

      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="nova-field-label">Sous-tâches</legend>
        <ul className="dash-list" style={{ margin: '8px 0' }}>
          {subs.map((s, i) => (
            <li key={s.id ?? `new-${i}`} className="dash-row">
              <label>
                <input
                  type="checkbox"
                  checked={s.done}
                  aria-label={`Sous-tâche faite : ${s.title}`}
                  onChange={() => setSubs((all) => all.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
                />
                <span>{s.title}</span>
              </label>
              <button
                type="button"
                className="task-link"
                aria-label={`Retirer la sous-tâche : ${s.title}`}
                onClick={() => setSubs((all) => all.filter((_, j) => j !== i))}
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
        <div className="dash-quick">
          <input
            className="nova-input"
            aria-label="Nouvelle sous-tâche"
            placeholder="Nouvelle sous-tâche"
            value={newSub}
            onChange={(e) => setNewSub(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addSub()
              }
            }}
          />
          <Button variant="secondary" aria-label="Ajouter la sous-tâche" onClick={addSub}>+</Button>
        </div>
      </fieldset>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        {initial ? (
          <Button variant="secondary" className="settings-danger" style={{ marginRight: 'auto' }} onClick={() => setConfirmDelete(true)}>
            Supprimer
          </Button>
        ) : null}
        {onCancel ? <Button variant="secondary" onClick={onCancel}>Annuler</Button> : null}
        <Button type="submit">Enregistrer</Button>
      </div>

      {initial ? (
        <Modal
          open={confirmDelete}
          onClose={() => {
            setConfirmDelete(false)
            setDeleteError('')
          }}
          title="Supprimer la tâche"
        >
          <div className="settings-stack">
            <p>Supprimer « {initial.title} » ? Elle disparaîtra de tes listes.</p>
            {deleteError ? <p role="alert" className="is-alert">{deleteError}</p> : null}
            <div className="dash-quick">
              <Button className="settings-danger" onClick={() => void remove()}>Supprimer la tâche</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setConfirmDelete(false)
                  setDeleteError('')
                }}
              >
                Annuler
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </form>
  )
}
