import type {
  Origin, ProjectStatus, Project, Resource, Skill, SkillPriority, TaskKind, WorkCategory,
} from '@/domain/types'

export type SkillCode = Skill['code']

export type ModuleSeed = {
  code: string
  title: string
  phases: number[]
  minutes: number
  /** Notions [F], une leçon par notion. */
  notions: string[]
  miniProject: string | null
  exercises: { statement: string; difficulty: 1 | 2 | 3; codingStyle?: boolean }[]
  criteria: string[]
  /** Précision portée par `LearningModule.objective` (ex. J1 : 1 h par semaine). */
  note?: string
}

export type SkillSeed = {
  code: SkillCode
  title: string
  priority: SkillPriority
  objective: string
  origin: Origin
  evaluationNote: string
  resources: Resource[]
  masteryCriteria: { label: string; origin: Origin }[]
  modules: ModuleSeed[]
}

export type PhaseSeed = {
  number: 1 | 2 | 3 | 4 | 5 | 6
  start: string
  end: string
  objective: string
  priorities: string[]
  expectedResults: string[]
  /** Jalons de calendrier (événements `jalon`), datés dans la phase. */
  milestones: { key: string; title: string; date: string; category: WorkCategory; origin: Origin }[]
}

export type ProjectKey = 'organized' | '104neutrinos' | 'backend' | 'systemes' | 'nova' | 'quivote' | 'abyss'

export type ProjectSeed = {
  key: ProjectKey
  kind: Project['kind']
  name: string
  description: string
  objective: string
  technologies: string[]
  status: ProjectStatus
  skills: SkillCode[]
  origin: Origin
  milestones: { title: string; dueDate: string; origin: Origin }[]
}

export type SeedTask = {
  key: string
  title: string
  description?: string
  links: { skill?: SkillCode; module?: string; project?: ProjectKey }
  minutes: number
  week: 0 | 1
  /** 0 = lundi … 6 = dimanche. */
  dayOffset: number
  category: WorkCategory
  kind: TaskKind
}

export type SeedWeeklyObjective = {
  key: string
  label: string
  week: 0 | 1
  skill?: SkillCode
  project?: ProjectKey
}
