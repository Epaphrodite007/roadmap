/*
 * Conversion d'une sauvegarde de l'app Android (BackupManager.kt, schemaVersion 1)
 * vers le format web. Fonction pure : aucun accès à la base.
 *
 * Règle ferme : les compétences et les modules Android ne sont pas importés, et
 * aucun niveau n'est modifié (« Aucune compétence n'est marquée maîtrisée sans
 * évaluation »). Les exercices validés sont seulement listés pour être reportés
 * à la main.
 */
import { z } from 'zod'
import { toLocalDay, weekStart } from '@/domain/dates'
import { seedId } from '@/domain/ids'
import type {
  AiMessage, Application, Base, CalendarEvent, Goal, Interview, Milestone, Project, SubTask, Task,
  WeeklyReview, WorkSession,
} from '@/domain/types'
import type { ThemeMode } from '@/theme/theme'
import type { BackupFile } from './backup'
import { describeIssue, TABLE_NAMES, type TableName } from './schemas'

/** Réglages Android repris sur le web (appliqués par `importBackup`). */
export type AndroidSettingsPatch = {
  firstName?: string
  theme?: ThemeMode
  ollamaUrl?: string
  ollamaModel?: string
  morningSlot?: { start: string; end: string }
  eveningSlot?: { start: string; end: string }
  preferredMonths?: number
}

export type AndroidReport = {
  /** Nombre d'enregistrements convertis, par table web. */
  counts: Record<string, number>
  ignoredSettings: string[]
  validatedExercises: string[]
  droppedLinks: string[]
  settingsPatch: AndroidSettingsPatch
}

/* ---------- Schémas Android (mêmes valeurs par défaut que importFromJson côté Kotlin) ---------- */

/** Millisecondes Unix dans la plage des dates JavaScript. */
const ms = z.number().finite().min(-8.64e15).max(8.64e15)
const optMs = ms.nullable().optional().transform((v) => v ?? null)
const optId = z.number().int().nullable().optional().transform((v) => v ?? null)
const txt = (d = '') => z.string().nullable().optional().transform((v) => v ?? d)
const bool = (d = false) => z.boolean().nullable().optional().transform((v) => v ?? d)
const num = (d: number) => z.number().nullable().optional().transform((v) => v ?? d)
const androidId = z.number().int()
const anyEnum = <T extends string>(values: readonly T[], d: T) =>
  z.unknown().transform((v) => ((values as readonly unknown[]).includes(v) ? (v as T) : d))

const CATEGORIES = ['EPITECH', 'APPRENTISSAGE', 'PROJETS', 'CANDIDATURES', 'ENTRETIENS', 'PERSONNEL'] as const
const A = {
  goals: z.object({
    id: androidId, title: z.string(), description: txt(), targetDateMillis: ms, periodLabel: txt(),
    isWeeklyFocus: bool(), isCompleted: bool(), createdAtMillis: optMs,
  }),
  skills: z.object({ id: androidId, title: txt() }),
  learningModules: z.object({
    id: androidId, skillId: optId, title: txt(), exerciseTitle: txt(), exerciseValidated: bool(),
  }),
  projects: z.object({
    id: androidId, name: z.string(), description: txt(), objective: txt(), technologiesCsv: txt(),
    featuresSummary: txt(), deliverablesSummary: txt(), githubUrl: txt(),
    status: anyEnum(['IDEE', 'EN_COURS', 'EN_PAUSE', 'TERMINE', 'PUBLIE'] as const, 'IDEE'),
    progressPercent: num(0), domainTag: txt(), createdAtMillis: optMs,
  }),
  milestones: z.object({
    id: androidId, projectId: androidId, title: z.string(), dueDateMillis: optMs, isCompleted: bool(),
  }),
  tasks: z.object({
    id: androidId, title: z.string(), description: txt(),
    category: anyEnum(CATEGORIES, 'APPRENTISSAGE'),
    priority: anyEnum(['BASSE', 'NORMALE', 'HAUTE', 'URGENTE'] as const, 'NORMALE'),
    status: anyEnum(['A_FAIRE', 'EN_COURS', 'EN_REVISION', 'TERMINEE'] as const, 'A_FAIRE'),
    startDateMillis: optMs, dueDateMillis: optMs, estimatedMinutes: num(45), actualMinutes: num(0),
    goalId: optId, projectId: optId, skillId: optId, isMovable: bool(true),
    completedAtMillis: optMs, createdAtMillis: optMs,
  }),
  subTasks: z.object({ id: androidId, taskId: androidId, title: z.string(), isCompleted: bool() }),
  calendarEvents: z.object({
    id: androidId, title: z.string(), description: txt(), category: anyEnum(CATEGORIES, 'EPITECH'),
    startMillis: ms, endMillis: ms, isHardDeadline: bool(), linkedTaskId: optId, isCompleted: bool(),
  }),
  applications: z.object({
    id: androidId, companyName: z.string(), sector: txt(), location: txt(), roleTitle: z.string(),
    offerUrl: txt(), appliedDateMillis: optMs, contactInfo: txt(),
    status: anyEnum([
      'A_RECHERCHER', 'A_PREPARER', 'CANDIDATURE_ENVOYEE', 'RELANCE_NECESSAIRE', 'ENTRETIEN_PREVU',
      'EN_ATTENTE', 'ACCEPTEE', 'REFUSEE',
    ] as const, 'A_RECHERCHER'),
    followUpDateMillis: optMs, notes: txt(), documentsSummary: txt(), createdAtMillis: optMs,
  }),
  interviews: z.object({
    id: androidId, applicationId: androidId, title: z.string(), scheduledMillis: ms,
    interviewType: txt(), notes: txt(), outcome: txt(),
  }),
  workSessions: z.object({
    id: androidId, dateMillis: ms, durationMinutes: num(30), category: anyEnum(CATEGORIES, 'APPRENTISSAGE'),
    skillId: optId, taskId: optId, notes: txt(),
  }),
  weeklyReviews: z.object({
    id: androidId, weekLabel: z.string(), createdAtMillis: optMs, highlights: txt(), blockers: txt(),
    nextWeekFocus: txt(), aiSummary: txt(),
  }),
  aiConversations: z.object({
    id: androidId, role: z.string(), content: z.string(), providerUsed: txt(), proposedActionJson: txt(),
    actionStatus: anyEnum(['NONE', 'PENDING', 'ACCEPTED', 'DISMISSED'] as const, 'NONE'),
    timestampMillis: optMs,
  }),
}
type AndroidKey = keyof typeof A
type Rows<K extends AndroidKey> = z.output<(typeof A)[K]>[]

const ROOT = z.object({
  app: z.literal('Roadmap 2027'),
  exportedAtMillis: ms,
  settings: z.record(z.string(), z.unknown()).nullable().optional(),
})

/* ---------- Réglages ---------- */

/** Réglages Android sans équivalent sur le web (étape 1a). */
const IGNORED_SETTINGS: Record<string, string> = {
  targetRole: 'pas de champ équivalent',
  targetCity: 'pas de champ équivalent',
  notificationsEnabled: 'pas de notifications sur le site',
  aiProviderMode: 'seul Ollama local est prévu',
  cloudAiConsentGranted: 'pas d\'IA en ligne sur le site',
  defaultCalendarView: 'pas de calendrier à l\'étape 1a',
}
const ANDROID_DEFAULT_PROFILE_NAME = 'Candidat Epitech'
/** Adresse de l'hôte vue depuis l'émulateur Android : sans objet dans un navigateur. */
const EMULATOR_HOST = '10.0.2.2'
const THEMES: Record<string, ThemeMode> = { SYSTEM: 'system', LIGHT: 'light', DARK: 'dark' }

function parseSlot(v: unknown): { start: string; end: string } | null {
  if (typeof v !== 'string') return null
  const m = /^\s*(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})\s*$/.exec(v)
  if (!m) return null
  const hhmm = (h: string, min: string) => `${h.padStart(2, '0')}:${min}`
  return { start: hhmm(m[1], m[2]), end: hhmm(m[3], m[4]) }
}

function convertSettings(s: Record<string, unknown>): { patch: AndroidSettingsPatch; ignored: string[] } {
  const patch: AndroidSettingsPatch = {}
  const ignored: string[] = []
  const ignore = (key: string, why: string) => {
    if (key in s) ignored.push(`${key} = ${JSON.stringify(s[key])} (${why})`)
  }
  for (const [key, why] of Object.entries(IGNORED_SETTINGS)) ignore(key, why)

  const name = s.profileName
  if (typeof name === 'string' && name.trim() && name.trim() !== ANDROID_DEFAULT_PROFILE_NAME) patch.firstName = name.trim()
  else ignore('profileName', 'valeur par défaut de l\'app Android')

  const theme = typeof s.themeMode === 'string' ? THEMES[s.themeMode] : undefined
  if (theme) patch.theme = theme
  else ignore('themeMode', 'valeur inconnue')

  const url = s.ollamaBaseUrl
  if (typeof url === 'string' && url.trim() && !url.includes(EMULATOR_HOST)) patch.ollamaUrl = url.trim()
  else ignore('ollamaBaseUrl', 'adresse propre à l\'émulateur Android')

  const model = s.ollamaModel
  if (typeof model === 'string' && model.trim()) patch.ollamaModel = model.trim()

  const morning = parseSlot(s.epitechMorningSlot)
  if (morning) patch.morningSlot = morning
  else ignore('epitechMorningSlot', 'format d\'horaire non reconnu')
  const evening = parseSlot(s.personalEveningSlot)
  if (evening) patch.eveningSlot = evening
  else ignore('personalEveningSlot', 'format d\'horaire non reconnu')

  const months = s.preferredDurationMonths
  if (typeof months === 'number' && Number.isFinite(months)) patch.preferredMonths = Math.min(6, Math.max(4, Math.round(months)))
  else ignore('preferredDurationMonths', 'valeur invalide')

  return { patch, ignored }
}

/* ---------- Conversion ---------- */

function readRows<K extends AndroidKey>(root: Record<string, unknown>, key: K): Rows<K> {
  const raw = root[key]
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) throw new Error(`Sauvegarde Android refusée : « ${key} » n'est pas une liste.`)
  return raw.map((row, i) => {
    const r = A[key].safeParse(row, { reportInput: true })
    if (!r.success) {
      throw new Error(`Sauvegarde Android refusée : table « ${key} », enregistrement ${i + 1} : ${describeIssue(r.error)}.`)
    }
    return r.data
  }) as Rows<K>
}

const aid = (table: AndroidKey, id: number) => seedId(`android:${table}:${id}`)
const iso = (v: number) => new Date(v).toISOString()
const localDay = (v: number | null) => (v === null ? null : toLocalDay(new Date(v)))
const withNote = (text: string, label: string, value: string) =>
  value.trim() ? (text ? `${text}\n\n${label} : ${value.trim()}` : `${label} : ${value.trim()}`) : text

export function convertAndroidBackup(json: unknown): { file: BackupFile; report: AndroidReport } {
  const root = ROOT.safeParse(json, { reportInput: true })
  if (!root.success) throw new Error(`Sauvegarde Android refusée : ${describeIssue(root.error)}.`)
  const input = json as Record<string, unknown>
  const exportedAt = iso(root.data.exportedAtMillis)

  const goals = readRows(input, 'goals')
  const skills = readRows(input, 'skills')
  const modules = readRows(input, 'learningModules')
  const projects = readRows(input, 'projects')
  const milestones = readRows(input, 'milestones')
  const tasks = readRows(input, 'tasks')
  const subTasks = readRows(input, 'subTasks')
  const events = readRows(input, 'calendarEvents')
  const applications = readRows(input, 'applications')
  const interviews = readRows(input, 'interviews')
  const workSessions = readRows(input, 'workSessions')
  const reviews = readRows(input, 'weeklyReviews')
  const messages = readRows(input, 'aiConversations')

  const present = {
    goals: new Set(goals.map((r) => r.id)),
    projects: new Set(projects.map((r) => r.id)),
    tasks: new Set(tasks.map((r) => r.id)),
    applications: new Set(applications.map((r) => r.id)),
  }
  const droppedLinks: string[] = []
  /** Clé étrangère facultative : réécrite si la cible existe, sinon `null` et signalée. */
  const link = (
    target: keyof typeof present,
    ref: number | null,
    owner: string,
    what: string,
  ): string | null => {
    if (ref === null) return null
    if (present[target].has(ref)) return aid(target, ref)
    droppedLinks.push(`${owner} : lien vers ${what} #${ref} retiré (introuvable dans la sauvegarde).`)
    return null
  }
  const skillLink = (ref: number | null, owner: string): null => {
    if (ref !== null) droppedLinks.push(`${owner} : lien vers la compétence #${ref} retiré (les compétences Android ne sont pas importées).`)
    return null
  }

  const base = (table: AndroidKey, id: number, createdAtMillis: number | null = null): Base => ({
    id: aid(table, id),
    createdAt: createdAtMillis === null ? exportedAt : iso(createdAtMillis),
    updatedAt: exportedAt,
    deletedAt: null,
    origin: 'utilisateur',
  })

  const horizonOf = (due: number): Goal['horizon'] => {
    const days = (due - root.data.exportedAtMillis) / 86_400_000
    return days <= 90 ? 'court' : days <= 365 ? 'moyen' : 'long'
  }

  const outGoals: Goal[] = goals.map((g) => ({
    ...base('goals', g.id, g.createdAtMillis),
    title: g.title,
    description: withNote(g.description, 'Période', g.periodLabel),
    dueDate: localDay(g.targetDateMillis),
    horizon: horizonOf(g.targetDateMillis),
    isPriority: g.isWeeklyFocus,
    phaseNumber: null,
    status: g.isCompleted ? 'VALIDE' : 'A_FAIRE',
  }))

  const outProjects: Project[] = projects.map((p) => ({
    ...base('projects', p.id, p.createdAtMillis),
    kind: 'portfolio',
    name: p.name,
    description: withNote(p.description, 'Domaine', p.domainTag),
    objective: p.objective,
    technologies: p.technologiesCsv.split(',').map((t) => t.trim()).filter(Boolean),
    features: p.featuresSummary,
    deliverables: p.deliverablesSummary,
    githubUrl: p.githubUrl.trim() || null,
    status: p.status,
    progressManual: Math.min(100, Math.max(0, Math.round(p.progressPercent))),
    pedagogicalGoals: '',
    difficulties: '',
    tests: '',
    corrections: '',
  }))

  const outMilestones: Milestone[] = []
  for (const m of milestones) {
    if (!present.projects.has(m.projectId)) {
      droppedLinks.push(`Jalon « ${m.title} » écarté : projet #${m.projectId} introuvable.`)
      continue
    }
    outMilestones.push({
      ...base('milestones', m.id),
      projectId: aid('projects', m.projectId),
      title: m.title,
      dueDate: localDay(m.dueDateMillis),
      done: m.isCompleted,
    })
  }

  const outTasks: Task[] = tasks.map((t) => {
    const owner = `Tâche « ${t.title} »`
    return {
      ...base('tasks', t.id, t.createdAtMillis),
      title: t.title,
      description: t.description,
      category: t.category,
      priority: t.priority,
      status: t.status,
      startDate: localDay(t.startDateMillis),
      dueDate: localDay(t.dueDateMillis),
      estimatedMinutes: t.estimatedMinutes,
      actualMinutes: t.actualMinutes,
      goalId: link('goals', t.goalId, owner, 'l\'objectif'),
      skillId: skillLink(t.skillId, owner),
      moduleId: null,
      exerciseId: null,
      projectId: link('projects', t.projectId, owner, 'le projet'),
      weekStart: null,
      isFirmDeadline: t.isMovable === false,
      kind: 'libre',
      completedAt: t.completedAtMillis === null ? null : iso(t.completedAtMillis),
      assessmentId: null,
    }
  })

  const outSubTasks: SubTask[] = []
  const order = new Map<number, number>()
  for (const s of subTasks) {
    if (!present.tasks.has(s.taskId)) {
      droppedLinks.push(`Sous-tâche « ${s.title} » écartée : tâche #${s.taskId} introuvable.`)
      continue
    }
    const n = order.get(s.taskId) ?? 0
    order.set(s.taskId, n + 1)
    outSubTasks.push({
      ...base('subTasks', s.id),
      taskId: aid('tasks', s.taskId),
      title: s.title,
      done: s.isCompleted,
      sortOrder: n,
    })
  }

  const outEvents: CalendarEvent[] = events.map((e) => ({
    ...base('calendarEvents', e.id),
    title: e.title,
    category: e.category,
    start: iso(e.startMillis),
    end: iso(e.endMillis),
    allDay: false,
    type: e.isHardDeadline ? 'echeance' : 'autre',
    linkedTaskId: link('tasks', e.linkedTaskId, `Événement « ${e.title} »`, 'la tâche'),
  }))

  const outApplications: Application[] = applications.map((a) => ({
    ...base('applications', a.id, a.createdAtMillis),
    companyName: a.companyName,
    sector: a.sector,
    location: a.location,
    roleTitle: a.roleTitle,
    offerUrl: a.offerUrl.trim() || null,
    appliedDate: localDay(a.appliedDateMillis),
    contact: a.contactInfo,
    status: a.status,
    followUpDate: localDay(a.followUpDateMillis),
    notes: a.notes,
    documents: a.documentsSummary,
  }))

  const outInterviews: Interview[] = []
  for (const i of interviews) {
    if (!present.applications.has(i.applicationId)) {
      droppedLinks.push(`Entretien « ${i.title} » écarté : candidature #${i.applicationId} introuvable.`)
      continue
    }
    outInterviews.push({
      ...base('interviews', i.id),
      applicationId: aid('applications', i.applicationId),
      title: i.title,
      scheduledAt: iso(i.scheduledMillis),
      type: i.interviewType,
      notes: i.notes,
      outcome: i.outcome,
    })
  }

  const outSessions: WorkSession[] = workSessions.map((w) => {
    const owner = `Session de travail du ${localDay(w.dateMillis)}`
    return {
      ...base('workSessions', w.id),
      date: localDay(w.dateMillis) as string,
      durationMinutes: w.durationMinutes,
      category: w.category,
      skillId: skillLink(w.skillId, owner),
      taskId: link('tasks', w.taskId, owner, 'la tâche'),
      notes: w.notes,
    }
  })

  const outReviews: WeeklyReview[] = reviews.map((r) => {
    const created = r.createdAtMillis ?? root.data.exportedAtMillis
    return {
      ...base('weeklyReviews', r.id, r.createdAtMillis),
      weekStart: weekStart(toLocalDay(new Date(created))),
      highlights: withNote(r.highlights, 'Semaine', r.weekLabel),
      blockers: r.blockers,
      nextWeekFocus: r.nextWeekFocus,
      aiSummary: r.aiSummary.trim() || null,
    }
  })

  const outMessages: AiMessage[] = messages.map((m) => {
    let proposedAction: unknown = null
    if (m.proposedActionJson.trim()) {
      try {
        proposedAction = JSON.parse(m.proposedActionJson)
      } catch {
        proposedAction = m.proposedActionJson
      }
    }
    const at = m.timestampMillis === null ? exportedAt : iso(m.timestampMillis)
    return {
      ...base('aiConversations', m.id, m.timestampMillis),
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
      provider: m.providerUsed,
      proposedAction,
      actionStatus: m.actionStatus,
      at,
    }
  })

  const validatedExercises = modules
    .filter((m) => m.exerciseValidated)
    .map((m) => `${m.title || 'Module'} — ${m.exerciseTitle || 'exercice'}`)

  const data = Object.fromEntries(TABLE_NAMES.map((t) => [t, [] as unknown[]])) as Record<TableName, unknown[]>
  data.goals = outGoals
  data.projects = outProjects
  data.milestones = outMilestones
  data.tasks = outTasks
  data.subTasks = outSubTasks
  data.events = outEvents
  data.applications = outApplications
  data.interviews = outInterviews
  data.workSessions = outSessions
  data.weeklyReviews = outReviews
  data.aiMessages = outMessages

  const counts: Record<string, number> = {}
  for (const t of TABLE_NAMES) if (data[t].length > 0) counts[t] = data[t].length

  const { patch, ignored } = convertSettings(root.data.settings ?? {})
  if (skills.length > 0) {
    ignored.push(`compétences (${skills.length}) et modules (${modules.length}) non importés : les niveaux restent à évaluer sur le site`)
  }

  return {
    file: { app: 'Roadmap 2027 Web', schemaVersion: 1, exportedAt, data },
    report: { counts, ignoredSettings: ignored, validatedExercises, droppedLinks, settingsPatch: patch },
  }
}
