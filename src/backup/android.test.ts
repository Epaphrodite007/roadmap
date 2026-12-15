import { describe, expect, it } from 'vitest'
import { seedId } from '@/domain/ids'
import { toLocalDay } from '@/domain/dates'
import type {
  AiMessage, Application, CalendarEvent, Goal, Interview, Milestone, Project, SubTask, Task,
  WeeklyReview, WorkSession,
} from '@/domain/types'
import { convertAndroidBackup } from './android'
import RAW from './fixtures/android-backup.json?raw'

const json = () => JSON.parse(RAW) as Record<string, unknown>
const day = (ms: number) => toLocalDay(new Date(ms))

describe('convertAndroidBackup', () => {
  const { file, report } = convertAndroidBackup(json())
  const tasks = file.data.tasks as Task[]
  const byId = <T extends { id: string }>(rows: unknown[], id: string) => (rows as T[]).find((r) => r.id === id)

  it('produit un fichier au format web', () => {
    expect(file.app).toBe('Roadmap 2027 Web')
    expect(file.schemaVersion).toBe(1)
    expect(file.exportedAt).toBe(new Date(1797323400000).toISOString())
  })

  it('réécrit les identifiants avec seedId et tout reçoit origin « utilisateur »', () => {
    expect(tasks.map((t) => t.id).sort()).toEqual([seedId('android:tasks:10'), seedId('android:tasks:11')].sort())
    for (const rows of Object.values(file.data)) {
      for (const r of rows as { origin: string }[]) expect(r.origin).toBe('utilisateur')
    }
  })

  it('tâches : dates locales, clés étrangères réécrites, compétence retirée, échéance ferme', () => {
    const t = byId<Task>(tasks, seedId('android:tasks:10'))!
    expect(t.title).toBe('Tâche exemple liée')
    expect(t.category).toBe('APPRENTISSAGE')
    expect(t.priority).toBe('HAUTE')
    expect(t.status).toBe('EN_COURS')
    expect(t.startDate).toBe(day(1797249600000))
    expect(t.dueDate).toBe(day(1797768000000))
    expect(t.goalId).toBe(seedId('android:goals:1'))
    expect(t.projectId).toBe(seedId('android:projects:2'))
    expect(t.skillId).toBeNull()
    expect(t.isFirmDeadline).toBe(true)
    expect(t.estimatedMinutes).toBe(90)
    expect(t.actualMinutes).toBe(30)
    expect(t.createdAt).toBe(new Date(1796126400000).toISOString())
    expect(t.deletedAt).toBeNull()

    const done = byId<Task>(tasks, seedId('android:tasks:11'))!
    expect(done.isFirmDeadline).toBe(false)
    expect(done.completedAt).toBe(new Date(1797076800000).toISOString())
    expect(done.dueDate).toBeNull()
  })

  it('sous-tâche orpheline écartée et signalée ; lien vers compétence signalé (Review Focus 2)', () => {
    const subs = file.data.subTasks as SubTask[]
    expect(subs).toHaveLength(1)
    expect(subs[0]).toMatchObject({ id: seedId('android:subTasks:20'), taskId: seedId('android:tasks:10'), done: true })
    expect(report.droppedLinks.some((l) => l.includes('Sous-tâche orpheline') && l.includes('999'))).toBe(true)
    expect(report.droppedLinks.some((l) => l.includes('Tâche exemple liée') && l.includes('compétence'))).toBe(true)
    expect(report.droppedLinks.some((l) => l.includes('Session') && l.includes('compétence'))).toBe(true)
    expect(report.counts.subTasks).toBe(1)
  })

  it('compétences et modules non importés ; exercices validés listés', () => {
    expect(file.data.skills).toEqual([])
    expect(file.data.modules).toEqual([])
    expect(file.data.exercises).toEqual([])
    expect(file.data.criteria).toEqual([])
    expect(report.validatedExercises).toEqual(['Module exemple — Exercice validé exemple'])
  })

  it('réglages sans équivalent listés dans ignoredSettings', () => {
    for (const k of ['targetRole', 'targetCity', 'notificationsEnabled', 'aiProviderMode', 'cloudAiConsentGranted', 'defaultCalendarView']) {
      expect(report.ignoredSettings.some((s) => s.startsWith(k))).toBe(true)
    }
    // URL d'émulateur Android : sans objet sur le web
    expect(report.ignoredSettings.some((s) => s.startsWith('ollamaBaseUrl'))).toBe(true)
    expect(report.settingsPatch).toMatchObject({
      firstName: 'Candidat Test',
      theme: 'dark',
      ollamaModel: 'modele-exemple',
      preferredMonths: 6,
      eveningSlot: { start: '19:00', end: '21:30' },
      morningSlot: { start: '09:00', end: '12:30' },
    })
    expect(report.settingsPatch.ollamaUrl).toBeUndefined()
  })

  it('objectifs, projets, jalons', () => {
    const g = (file.data.goals as Goal[])[0]
    expect(g).toMatchObject({ id: seedId('android:goals:1'), dueDate: day(1800014400000), isPriority: true, status: 'A_FAIRE' })
    expect(g.description).toContain('Janvier 2027')
    const p = (file.data.projects as Project[])[0]
    expect(p.technologies).toEqual(['Python', 'FastAPI', 'PostgreSQL'])
    expect(p).toMatchObject({ name: 'Projet Exemple', status: 'EN_COURS', progressManual: 40, githubUrl: null, features: 'CRUD', deliverables: 'Dépôt + README' })
    const m = (file.data.milestones as Milestone[])[0]
    expect(m).toMatchObject({ projectId: seedId('android:projects:2'), dueDate: day(1797768000000), done: false })
  })

  it('événements, candidatures, entretiens, sessions, bilans, conversations', () => {
    const e = (file.data.events as CalendarEvent[])[0]
    expect(e).toMatchObject({
      start: new Date(1797264000000).toISOString(),
      end: new Date(1797267600000).toISOString(),
      type: 'echeance',
      allDay: false,
      linkedTaskId: seedId('android:tasks:10'),
    })
    const a = (file.data.applications as Application[])[0]
    expect(a).toMatchObject({
      companyName: 'Entreprise Exemple', appliedDate: day(1797249600000), followUpDate: day(1797768000000),
      contact: 'contact@exemple.test', documents: 'CV + Lettre', status: 'CANDIDATURE_ENVOYEE', offerUrl: 'https://exemple.test/offre',
    })
    const i = (file.data.interviews as Interview[])[0]
    expect(i).toMatchObject({ applicationId: seedId('android:applications:40'), scheduledAt: new Date(1797584400000).toISOString(), type: 'Technique' })
    const w = (file.data.workSessions as WorkSession[])[0]
    expect(w).toMatchObject({ date: day(1797076800000), skillId: null, taskId: seedId('android:tasks:11'), durationMinutes: 50 })
    const r = (file.data.weeklyReviews as WeeklyReview[])[0]
    expect(r.weekStart).toBe('2026-12-07')
    expect(r.aiSummary).toBeNull()
    const msgs = file.data.aiMessages as AiMessage[]
    expect(msgs).toHaveLength(2)
    expect(msgs.find((x) => x.role === 'assistant')?.proposedAction).toEqual({ type: 'ADD_TASK', title: 'Tâche proposée' })
    expect(msgs.find((x) => x.role === 'user')?.proposedAction).toBeNull()
  })

  it('tâche liée à un objectif absent : lien retiré et signalé', () => {
    const j = json()
    ;(j.goals as unknown[]).length = 0
    const { file: f, report: rep } = convertAndroidBackup(j)
    expect((f.data.tasks as Task[]).find((t) => t.id === seedId('android:tasks:10'))?.goalId).toBeNull()
    expect(rep.droppedLinks.some((l) => l.includes('objectif'))).toBe(true)
  })

  it('enregistrement Android invalide : erreur explicite', () => {
    const j = json()
    delete (j.tasks as Record<string, unknown>[])[0].title
    expect(() => convertAndroidBackup(j)).toThrow(/tasks/)
  })
})
