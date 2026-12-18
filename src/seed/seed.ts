import { db as defaultDb, type RoadmapDB } from '@/db/db'
import { stamp } from '@/db/repo/base'
import { addDays, maxDay, todayLocal, weekStart } from '@/domain/dates'
import { seedId } from '@/domain/ids'
import type {
  Application, CalendarEvent, Criterion, Exercise, Goal, Internship, InternshipStep, Interview,
  LearningModule, Lesson, Milestone, Phase, Profile, Project, ProjectSkill, Settings, Skill,
  SkillDependency, SlotTemplate, Task, WeeklyObjective,
} from '@/domain/types'
import { DEPENDENCIES } from './content/dependencies'
import { FIRST_WEEK_OBJECTIVES, FIRST_WEEK_TASKS } from './content/firstWeeks'
import { PHASES } from './content/phases'
import {
  INTERNSHIP, INTERNSHIP_STEPS, PRIORITY_GOAL, PROFILE, SECONDARY_GOALS, SETTINGS, SLOT_TEMPLATES,
} from './content/profile'
import { PROJECTS } from './content/projects'
import { SKILLS } from './content/skills'

export type SeedData = {
  profiles: Profile[]
  goals: Goal[]
  phases: Phase[]
  events: CalendarEvent[]
  skills: Skill[]
  skillDependencies: SkillDependency[]
  modules: LearningModule[]
  lessons: Lesson[]
  exercises: Exercise[]
  criteria: Criterion[]
  projects: Project[]
  projectSkills: ProjectSkill[]
  milestones: Milestone[]
  internships: Internship[]
  internshipSteps: InternshipStep[]
  slotTemplates: SlotTemplate[]
  tasks: Task[]
  weeklyObjectives: WeeklyObjective[]
  applications: Application[]
  interviews: Interview[]
}

/**
 * Horodatage (`createdAt` / `updatedAt`) de tous les enregistrements préchargés. Fixe et le plus ancien
 * possible : en synchronisation « dernière écriture gagnante », le préchargement d'un nouvel appareil
 * ne doit jamais écraser une vraie modification faite ailleurs.
 */
export const SEED_EPOCH = '1970-01-01T00:00:00.000Z'

const skillKey = (code: string) => seedId(`skill:${code}`)
const moduleKey = (code: string) => seedId(`module:${code}`)
const projectKey = (key: string) => seedId(`project:${key}`)

/**
 * Construit tous les enregistrements préchargés (fonction pure).
 * Les dates des tâches et des objectifs de semaine sont relatives à `now` ;
 * celles des phases, jalons et étapes de stage restent fixes. Tous les
 * enregistrements sont horodatés `SEED_EPOCH`.
 */
export function buildSeed(now: Date = new Date()): SeedData {
  const ts = SEED_EPOCH
  const today = todayLocal(now)
  const week0 = weekStart(today)
  const weekOf = (w: number) => addDays(week0, w * 7)

  const out: SeedData = {
    profiles: [stamp({ ...PROFILE, id: seedId('profile') }, 'fourni', ts)],
    goals: [PRIORITY_GOAL, ...SECONDARY_GOALS].map(({ key, origin, ...g }) => stamp({ ...g, id: seedId(key) }, origin, ts)),
    phases: [],
    events: [],
    skills: [],
    skillDependencies: [],
    modules: [],
    lessons: [],
    exercises: [],
    criteria: [],
    projects: [],
    projectSkills: [],
    milestones: [],
    internships: [stamp({ ...INTERNSHIP, id: seedId('internship') }, 'fourni', ts)],
    internshipSteps: INTERNSHIP_STEPS.map((s) => stamp({ ...s, id: seedId(`internshipStep:${s.order}`) }, 'propose', ts)),
    slotTemplates: SLOT_TEMPLATES.map(({ key, origin, ...s }) => stamp({ ...s, id: seedId(key) }, origin, ts)),
    tasks: [],
    weeklyObjectives: [],
    applications: [],
    interviews: [],
  }

  for (const p of PHASES) {
    const { milestones, ...phase } = p
    out.phases.push(stamp({ ...phase, id: seedId(`phase:${p.number}`) }, 'fourni', ts))
    for (const m of milestones) {
      out.events.push(stamp({
        id: seedId(m.key),
        title: m.title,
        category: m.category,
        start: m.date,
        end: m.date,
        allDay: true,
        type: 'jalon' as const,
        linkedTaskId: null,
      }, m.origin, ts))
    }
  }

  SKILLS.forEach((s, si) => {
    const skillId = skillKey(s.code)
    out.skills.push(stamp({
      id: skillId,
      code: s.code,
      title: s.title,
      priority: s.priority,
      objective: s.objective,
      level: 'A_EVALUER' as const,
      targetLevel: 'MAITRISE' as const,
      evaluationNote: s.evaluationNote,
      resources: s.resources,
      sortOrder: si,
    }, s.origin, ts))

    s.masteryCriteria.forEach((c, ci) => {
      out.criteria.push(stamp({
        id: seedId(`mastery:${s.code}:${ci + 1}`),
        moduleId: null,
        skillId,
        label: c.label,
        met: false,
        metAt: null,
        proof: null,
      }, c.origin, ts))
    })

    s.modules.forEach((m, mi) => {
      const moduleId = moduleKey(m.code)
      out.modules.push(stamp({
        id: moduleId,
        skillId,
        phaseNumbers: m.phases,
        code: m.code,
        title: m.title,
        objective: m.note ?? '',
        notions: m.notions,
        estimatedMinutes: m.minutes,
        miniProject: m.miniProject,
        sortOrder: mi,
        completedAt: null,
      }, 'propose', ts))
      m.notions.forEach((n, li) => {
        out.lessons.push(stamp({ id: seedId(`lesson:${m.code}:${li}`), moduleId, title: n, content: '', seen: false }, 'fourni', ts))
      })
      m.exercises.forEach((e, ei) => {
        out.exercises.push(stamp({
          id: seedId(`exercise:${m.code}:${ei}`),
          moduleId,
          statement: e.statement,
          difficulty: e.difficulty,
          codingStyle: e.codingStyle ?? false,
          proofUrl: null,
          state: 'A_FAIRE' as const,
          validatedAt: null,
        }, 'propose', ts))
      })
      m.criteria.forEach((label, ci) => {
        out.criteria.push(stamp({
          id: seedId(`criterion:${m.code}:${ci}`),
          moduleId,
          skillId: null,
          label,
          met: false,
          metAt: null,
          proof: null,
        }, 'propose', ts))
      })
    })
  })

  for (const [skill, requires] of DEPENDENCIES) {
    out.skillDependencies.push(stamp({
      id: seedId(`dependency:${skill}:${requires}`),
      skillId: skillKey(skill),
      requiresSkillId: skillKey(requires),
    }, 'propose', ts))
  }

  for (const p of PROJECTS) {
    const projectId = projectKey(p.key)
    out.projects.push(stamp({
      id: projectId,
      kind: p.kind,
      name: p.name,
      description: p.description,
      objective: p.objective,
      technologies: p.technologies,
      features: '',
      deliverables: '',
      githubUrl: null,
      status: p.status,
      progressManual: null,
      pedagogicalGoals: '',
      difficulties: '',
      tests: '',
      corrections: '',
    }, p.origin, ts))
    for (const code of p.skills) {
      out.projectSkills.push(stamp({
        id: seedId(`projectSkill:${p.key}:${code}`),
        projectId,
        skillId: skillKey(code),
      }, p.origin, ts))
    }
    p.milestones.forEach((m, i) => {
      out.milestones.push(stamp({
        id: seedId(`milestone:${p.key}:${i}`),
        projectId,
        title: m.title,
        dueDate: m.dueDate,
        done: false,
      }, m.origin, ts))
    })
  }

  for (const t of FIRST_WEEK_TASKS) {
    const ws = weekOf(t.week)
    const skillCode = t.links.skill ?? t.links.module?.charAt(0)
    out.tasks.push(stamp({
      id: seedId(t.key),
      title: t.title,
      description: t.description ?? '',
      category: t.category,
      priority: 'NORMALE' as const,
      status: 'A_FAIRE' as const,
      startDate: null,
      dueDate: maxDay(addDays(ws, t.dayOffset), today),
      estimatedMinutes: t.minutes,
      actualMinutes: null,
      goalId: null,
      skillId: skillCode ? skillKey(skillCode) : null,
      moduleId: t.links.module ? moduleKey(t.links.module) : null,
      exerciseId: null,
      projectId: t.links.project ? projectKey(t.links.project) : null,
      weekStart: ws,
      isFirmDeadline: false,
      kind: t.kind,
      completedAt: null,
      assessmentId: null,
    }, 'propose', ts))
  }

  for (const o of FIRST_WEEK_OBJECTIVES) {
    out.weeklyObjectives.push(stamp({
      id: seedId(o.key),
      weekStart: weekOf(o.week),
      label: o.label,
      skillId: o.skill ? skillKey(o.skill) : null,
      projectId: o.project ? projectKey(o.project) : null,
      done: false,
    }, 'propose', ts))
  }

  return out
}

/**
 * Précharge le parcours à la première ouverture. Tout se passe dans une seule
 * transaction `rw` : la vérification de `firstOpenAt`, les `bulkPut` et
 * l'écriture de `firstOpenAt`. Deux appels concurrents (rechargement, deux
 * onglets) sont donc sérialisés : le second voit `firstOpenAt` et s'arrête.
 * Les identifiants déterministes rendent de toute façon l'écriture idempotente.
 */
export async function seedIfEmpty(database: RoadmapDB = defaultDb, now: Date = new Date()): Promise<'seeded' | 'skipped'> {
  return database.transaction('rw', database.tables, async () => {
    const current = await database.settings.get('settings')
    if (current?.firstOpenAt) return 'skipped' as const

    const data = buildSeed(now)
    const firstOpenAt = now.toISOString()
    for (const [table, rows] of Object.entries(data)) {
      if (rows.length > 0) await database.table(table).bulkPut(rows)
    }
    // `firstOpenAt` est une donnée locale à l'appareil : son écriture ne touche pas `updatedAt`,
    // pour que la première ouverture d'un appareil ne l'emporte jamais en synchronisation.
    const settings: Settings = current
      ? { ...current, firstOpenAt }
      : stamp({ ...SETTINGS, id: 'settings' as const, firstOpenAt }, 'fourni', SEED_EPOCH)
    await database.settings.put(settings)
    return 'seeded' as const
  })
}
